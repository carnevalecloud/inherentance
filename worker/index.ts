import { authenticatedUser } from './auth';
import { listReadableEntries, createPrivateEntry } from './archive';
type DB = Parameters<typeof authenticatedUser>[1] & Parameters<typeof listReadableEntries>[0];
interface Env { ASSETS: { fetch(request: Request): Promise<Response> }; DB?: DB; ENABLE_PRIVATE_PREVIEW?: string }
const json = (data: unknown, status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default { async fetch(request: Request, env: Env): Promise<Response> {
 const url = new URL(request.url);
 if (url.pathname === '/api/health') return json({status:'ok',version:'0.1.0',mode:'preview',privateDataEnabled:env.ENABLE_PRIVATE_PREVIEW==='true' && !!env.DB});
 if (url.pathname === '/api/entries') {
  if(env.ENABLE_PRIVATE_PREVIEW!=='true'||!env.DB) return json({error:'Private preview disabled'},503);
  try {
   const user = await authenticatedUser(request,env.DB);
   if(!user) return json({error:'Unauthorized'},401);
   if(request.method==='GET') return json({entries:await listReadableEntries(env.DB,user)});
   if(request.method!=='POST') return json({error:'Method not allowed'},405);
   if(request.headers.get('Origin')!==url.origin) return json({error:'Forbidden'},403);
   if(!request.headers.get('Content-Type')?.startsWith('application/json')) return json({error:'Unsupported media type'},415);
   if(Number(request.headers.get('Content-Length')||0)>250000) return json({error:'Too large'},413);
   const reader=request.body?.getReader(); if(!reader) return json({error:'Missing body'},400);
   let size=0; const decoder=new TextDecoder(); let raw='';
   while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>250000){await reader.cancel();return json({error:'Too large'},413)}raw+=decoder.decode(chunk.value,{stream:true})}
   raw+=decoder.decode();
   let data;try{data=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
   if(!data||typeof data.title!=='string'||typeof data.body!=='string'||!data.title.trim()||!data.body.trim()||data.title.length>200||data.body.length>50000)return json({error:'Invalid entry'},400);
   return json({id:await createPrivateEntry(env.DB,user,data.title,data.body)},201);
  } catch { return json({error:'Request failed'},500); }
 }
 if(url.pathname.startsWith('/api/')) return json({error:'Not implemented'},501);
 const response=await env.ASSETS.fetch(request); const headers=new Headers(response.headers);
 headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','no-referrer');headers.set('X-Frame-Options','DENY');
 return new Response(response.body,{status:response.status,headers});
}};
