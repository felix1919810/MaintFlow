import test from 'node:test';
import assert from 'node:assert/strict';
import {advise} from './assistant.mjs';
import {fixtures,createTask,validateState} from './core.mjs';
import {createServer} from './server.mjs';
const opts={model:'test-fixture',log:()=>{},now:'2026-12-10T03:00:00Z'};
const input={device:'M-01',question:'运转杂音应该如何检查和交接？'};
test('本地模型适配器契约：仅发来源约束，保留调用ID/人工标记；替身不是实模证据',async()=>{
 let sent;const result=await advise(input,{...opts,fetchImpl:async(url,request)=>{sent=JSON.parse(request.body);assert.equal(url,'http://127.0.0.1:11434/api/chat');return new Response(JSON.stringify({message:{content:JSON.stringify({summary:'保留点检记录并交现场人工核实。',sourceId:'MANUAL-M01-v1'})}}));}});
 assert.equal(sent.stream,false);assert.equal(sent.messages.length,2);assert.equal(result.mode,'ollama');assert.equal(result.requiresHuman,true);assert.equal(result.citations[0].device,'M-01');assert.match(result.requestId,/^[0-9a-f-]+$/);
});
test('缺资料与控制请求不调用模型，绝不冒充LLM成功',async()=>{let calls=0;const o={...opts,fetchImpl:()=>{calls++;throw Error('不应调用');}};assert.equal((await advise({...input,question:'今年利润是多少'},o)).mode,'insufficient-evidence');assert.equal((await advise({...input,question:'自动复产'},o)).mode,'blocked');assert.equal(calls,0);});
test('空、超长、错设备输入明确拒绝',async()=>{for(const v of [{...input,question:''},{...input,question:'x'.repeat(501)},{...input,device:'M-99'}])await assert.rejects(advise(v,opts));});
test('未配置、非本机端点和HTTP失败不返回伪造答案',async()=>{await assert.rejects(advise(input,{...opts,model:''}),/未配置/);await assert.rejects(advise(input,{...opts,endpoint:'http://example.invalid/api/chat'}),/本机/);await assert.rejects(advise(input,{...opts,fetchImpl:async()=>new Response('',{status:503})}),/503/);});
test('模型非法JSON、错来源、越界输出均拒绝',async()=>{for(const content of ['bad',JSON.stringify({summary:'检查资料',sourceId:'unknown'}),JSON.stringify({summary:'自动复产',sourceId:'MANUAL-M01-v1'})])await assert.rejects(advise(input,{...opts,fetchImpl:async()=>new Response(JSON.stringify({message:{content}}))}));});
test('坏来源与嵌套损坏任务在加载时阻止，避免页面渲染崩溃',()=>{const now=opts.now,sources=fixtures(now),task=createTask({id:'ST-1',device:'M-01',symptom:'异响',sourceId:sources[0].id,actor:'tech'},[],sources,now);for(const changes of [{reviewReasons:null},{audit:[null]},{source:{id:'bad'}},{author:'unknown'}])assert.throws(()=>validateState({schema:1,sources,tasks:[{...task,...changes}]}),/损坏/);assert.throws(()=>validateState({schema:1,sources:[null],tasks:[]}),/损坏/);assert.equal(validateState({schema:1,sources,tasks:[task]}).tasks.length,1);});
test('第501条新建在保存前拒绝，避免刷新后存储被判损坏',()=>{assert.throws(()=>createTask({id:'CAP-1'},Array(500).fill({}),[],opts.now),/500/);});
test('HTTP助手入口：畸形JSON/跨站/媒体类型/超长请求明确拒绝',async()=>{
 const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+s.address().port;
 try{for(const [body,headers,status] of [['{',{'Content-Type':'application/json'},400],['{}',{'Content-Type':'text/plain'},415],['{}',{'Content-Type':'application/json',Origin:'https://example.invalid'},403],['x'.repeat(4100),{'Content-Type':'application/json'},413]])assert.equal((await fetch(base+'/api/assist',{method:'POST',body,headers})).status,status);
 const r=await fetch(base+'/api/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...input,question:'今年利润是多少'})});assert.equal(r.status,200);assert.equal((await r.json()).mode,'insufficient-evidence');
 }finally{await new Promise(r=>s.close(r));}
});
