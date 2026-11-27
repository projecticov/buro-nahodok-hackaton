// Cloudflare Worker API: catalog + privacy-minimized Gemini tutor. Store GEMINI_API_KEY as a Worker secret.
import {handleAi,MODEL,MODELS} from './ai-service.mjs';
const limited=new Map();
function limitedRequest(request){const ip=request.headers.get('CF-Connecting-IP')||'unknown',now=Date.now(),old=limited.get(ip)||[];const recent=old.filter(t=>now-t<60000);if(recent.length>=12)return true;recent.push(now);limited.set(ip,recent);return false}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  const origin=request.headers.get('Origin')||'',allowed=env.ALLOWED_ORIGIN||'*';
  const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','access-control-allow-origin':allowed,'access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'content-type','vary':'Origin'};
  if(env.ALLOWED_ORIGIN&&origin&&origin!==env.ALLOWED_ORIGIN)return Response.json({error:'origin_not_allowed'},{status:403,headers});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(url.pathname==='/api/health'&&request.method==='GET'){
   let db='unbound';try{if(env.DB){await env.DB.prepare('SELECT 1').first();db='connected'}}catch{db='error'}
   return Response.json({ok:true,service:'meaning-detective-api',db,aiConfigured:!!env.GEMINI_API_KEY,model:MODEL,modelFallbacks:MODELS,version:'0.3.0'},{headers});
  }
  if(url.pathname==='/api/ai/coach'){
   if(limitedRequest(request))return Response.json({error:'rate_limited'},{status:429,headers});
   const response=await handleAi(request,env.GEMINI_API_KEY),safe=new Response(response.body,response);safe.headers.set('access-control-allow-origin',allowed);safe.headers.set('vary','Origin');return safe;
  }
  if(url.pathname==='/api/packs'&&request.method==='GET'){
   if(!env.DB)return Response.json({error:'D1 binding is not configured'},{status:503,headers});
   const {results=[]}=await env.DB.prepare('SELECT pack_id,title,version,language,lesson_count,updated_at FROM content_packs WHERE published=1 ORDER BY pack_id').all();
   return Response.json({packs:results},{headers:{...headers,'cache-control':'public, max-age=60'}});
  }
  return Response.json({error:'not_found'},{status:404,headers});
 }
};
