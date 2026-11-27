import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {handleAi} from './ai-service.mjs';
const root=path.dirname(fileURLToPath(import.meta.url)),port=Number(process.env.PORT||4177),key=process.env.GEMINI_API_KEY||'';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json'};
const buckets=new Map();
function allowed(ip){const now=Date.now(),a=(buckets.get(ip)||[]).filter(t=>now-t<60000);if(a.length>=12)return false;a.push(now);buckets.set(ip,a);return true}
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/api/health'){res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify({ok:true,aiConfigured:!!key,model:'gemini-flash-lite-latest'}));return}
 if(u.pathname==='/api/ai/coach'){if(!allowed(req.socket.remoteAddress||'local')){res.writeHead(429,{'content-type':'application/json'});res.end('{"error":"rate_limited"}');return}let body='';req.on('data',c=>{body+=c;if(body.length>15000)req.destroy()});req.on('end',async()=>{const request=new Request('http://local/api/ai/coach',{method:'POST',headers:{'content-type':'application/json'},body});const out=await handleAi(request,key);res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()))});return}
 const reqPath=decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname);let file=path.resolve(root,'.'+reqPath);if(!file.startsWith(root+path.sep)&&file!==path.join(root,'index.html')){res.writeHead(403);res.end('Forbidden');return}try{const s=await stat(file);if(s.isDirectory())file=path.join(file,'index.html');const data=await readFile(file);res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','x-content-type-options':'nosniff','cache-control':path.extname(file)==='.html'?'no-cache':'public, max-age=3600'});res.end(data)}catch{res.writeHead(404,{'content-type':'text/plain'});res.end('Not found')}});
server.listen(port,'0.0.0.0',()=>console.log(`Site + private Gemini proxy listening on ${port}; API key configured: ${!!key}`));
