interface Env { ASSETS: { fetch(request: Request): Promise<Response> } }
export default { async fetch(request: Request, env: Env): Promise<Response> {
 const url = new URL(request.url);
 if (url.pathname === '/api/health') return Response.json({status:'ok',version:'0.1.0',mode:'preview',privateDataEnabled:false},{headers:{'Cache-Control':'no-store'}});
 if (url.pathname.startsWith('/api/')) return Response.json({error:'Not implemented'},{status:501,headers:{'Cache-Control':'no-store'}});
 const response = await env.ASSETS.fetch(request);
 const headers = new Headers(response.headers);
 headers.set('X-Content-Type-Options','nosniff'); headers.set('Referrer-Policy','no-referrer'); headers.set('X-Frame-Options','DENY');
 return new Response(response.body,{status:response.status,headers});
}};
