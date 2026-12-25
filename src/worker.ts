import { journal, type JournalDB } from './lib/journal';
interface Env { DB: JournalDB; ASSETS: { fetch(request: Request): Promise<Response> } }
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname;
    let response: Response;
    try {
      if (path === '/api/journal') response = await journal(env.DB, request);
      else if (path === '/api/health' && request.method === 'GET') response = Response.json({status:'ok'});
      else if (path.startsWith('/api/')) response = Response.json({error:'Not found'}, {status:404});
      else response = await env.ASSETS.fetch(request);
    } catch {
      response = Response.json({error:'Request failed'}, {status:500});
    }
    const headers = new Headers(response.headers);
    headers.set('X-Content-Type-Options','nosniff');
    headers.set('Referrer-Policy','no-referrer');
    headers.set('X-Frame-Options','DENY');
    if (path.startsWith('/api/')) headers.set('Cache-Control','no-store');
    return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
  }
};
