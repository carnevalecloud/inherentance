import { getActor, sameOrigin } from './session';
import type { Database } from './access';
const categories = ['lesson','story','skill','reflection','letter'] as const;
type Category = typeof categories[number];
export interface Entry { id: string; author_id: string; title: string; body: string; category: Category; created_at: string; updated_at: string }
export interface JournalDB extends Database {
  prepare(sql: string): { bind(...values: string[]): { first<T>(): Promise<T|null>; all<T>(): Promise<{results:T[]}> } };
}
export async function journal(db: JournalDB, request: Request): Promise<Response> {
  const reply = (data: unknown, status = 200) => Response.json(data, {status, headers:{'Cache-Control':'no-store'}});
  const actor = await getActor(db, request);
  if (!actor) return reply({error:'Unauthorized'},401);
  const id = new URL(request.url).searchParams.get('id');
  if (request.method === 'GET') {
    if (id) {
      const entry = await db.prepare('SELECT e.* FROM entries e WHERE e.id=? AND (e.author_id=? OR EXISTS (SELECT 1 FROM entry_grants g WHERE g.entry_id=e.id AND g.user_id=?))').bind(id,actor,actor).first<Entry>();
      return entry ? reply(entry) : reply({error:'Not found'},404);
    }
    const rows = await db.prepare('SELECT e.id,e.title,e.category,e.author_id,e.created_at,e.updated_at FROM entries e WHERE e.author_id=? OR EXISTS (SELECT 1 FROM entry_grants g WHERE g.entry_id=e.id AND g.user_id=?) ORDER BY e.updated_at DESC LIMIT 100').bind(actor,actor).all<Omit<Entry,'body'>>();
    return reply(rows.results);
  }
  if (!sameOrigin(request)) return reply({error:'Forbidden'},403);
  if (request.method !== 'POST' && request.method !== 'PATCH') return reply({error:'Method not allowed'},405);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return reply({error:'Expected JSON'},415);
  let data: any;
  try { const raw = await request.text(); if(raw.length>250000) return reply({error:'Too large'},413); data=JSON.parse(raw); } catch { return reply({error:'Invalid JSON'},400); }
  if (!data || typeof data.title !== 'string' || !data.title.trim() || data.title.length>200 || typeof data.body !== 'string' || !data.body.trim() || data.body.length>100000 || !categories.includes(data.category)) return reply({error:'Invalid entry'},400);
  if (request.method==='POST') {
    const entry=await db.prepare('INSERT INTO entries (id,author_id,title,body,category) VALUES (?,?,?,?,?) RETURNING *').bind(crypto.randomUUID(),actor,data.title.trim(),data.body,data.category).first<Entry>();
    return reply(entry,201);
  }
  if (!id) return reply({error:'Missing id'},400);
  const entry=await db.prepare('UPDATE entries SET title=?,body=?,category=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND author_id=? RETURNING *').bind(data.title.trim(),data.body,data.category,id,actor).first<Entry>();
  return entry ? reply(entry) : reply({error:'Not found'},404);
}
