export interface SessionDatabase { prepare(sql: string): { bind(...args: unknown[]): { first<T>(): Promise<T|null> } } }
export async function authenticatedUser(request: Request, db: SessionDatabase): Promise<string|null> {
 const cookie = request.headers.get('Cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('__Host-inherentance='));
 const token = cookie?.slice('__Host-inherentance='.length);
 if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
 const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
 const hash = Array.from(new Uint8Array(digest), b=>b.toString(16).padStart(2,'0')).join('');
 const session = await db.prepare('SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?').bind(hash,Math.floor(Date.now()/1000)).first<{user_id:string}>();
 return session?.user_id ?? null;
}
