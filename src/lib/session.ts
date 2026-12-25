import type { Database } from './access';
const COOKIE = '__Host-inherentance';
export const SESSION_TTL = 604800;
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}
export function generateToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
}
export function sessionCookie(token: string): string {
  if (!/^[a-f0-9]{64}$/.test(token)) throw new Error('Invalid token');
  return COOKIE + '=' + token + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + SESSION_TTL;
}
export function clearSessionCookie(): string {
  return COOKIE + '=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0';
}
export async function getActor(db: Database, request: Request): Promise<string | null> {
  const matches = (request.headers.get('Cookie') || '').split(';').map(c => c.trim()).filter(c => c.startsWith(COOKIE + '='));
  if (matches.length !== 1) return null;
  const token = matches[0].slice(COOKIE.length + 1);
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const row = await db.prepare('SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > unixepoch()').bind(await hashToken(token)).first<{ user_id: string }>();
  return row?.user_id ?? null;
}
export function sameOrigin(request: Request): boolean {
  return request.headers.get('Origin') === new URL(request.url).origin;
}
