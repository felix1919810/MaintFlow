import http from 'node:http';
import {advise} from './assistant.mjs';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const routes=new Map([['/',['index.html','text/html']],['/index.html',['index.html','text/html']],['/core.mjs',['core.mjs','text/javascript']]]);
export function createServer(){return http.createServer(async(req,res)=>{
 if(req.method==='POST'&&req.url==='/api/assist'){
  const reply=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
  const host=req.headers.host;
  if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host||''))return reply(403,{error:'仅允许本机Host'});
  if(req.headers.origin&&req.headers.origin!==`http://${host}`)return reply(403,{error:'跨站请求已拒绝'});
  if(!String(req.headers['content-type']||'').startsWith('application/json'))return reply(415,{error:'需要JSON输入'});
  try{let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>4096)return reply(413,{error:'请求过长'});}
   let input;try{input=JSON.parse(raw);}catch{return reply(400,{error:'JSON格式无效'});}
   return reply(200,await advise(input));
  }catch(e){return reply(400,{error:e.message});}
 }
 const route=routes.get(new URL(req.url,'http://localhost').pathname);
 if(req.method!=='GET'||!route){res.writeHead(404);return res.end('Not found');}
 try{const b=await readFile(new URL(route[0],import.meta.url));res.writeHead(200,{'Content-Type':route[1]+'; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});res.end(b);}catch{res.writeHead(500);res.end('File unavailable');}
});}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const server=createServer();server.listen(Number(process.env.PORT||4181),'127.0.0.1',()=>console.log('MaintFlow MVP: http://127.0.0.1:'+server.address().port));}
