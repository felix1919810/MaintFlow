// Run only against a server with a real local model; this is not part of mocked CI.
const base='http://127.0.0.1:'+Number(process.env.PORT||4181);
const questions=['M-01发生运转杂音，资料要求如何核对？','异响记录交接时应保留什么资料？'];
for(const question of questions){
 const response=await fetch(base+'/api/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({device:'M-01',question})});
 const result=await response.json();
 if(!response.ok||result.mode!=='ollama'||!result.requestId||!result.citations?.length)throw Error('未获得真实模型适配器结果：'+JSON.stringify(result));
 console.log(JSON.stringify({question,...result},null,2));
}
console.log('请本人核对两次回答与服务端同requestId日志，再截图；程序成功不等于回答质量通过。');
