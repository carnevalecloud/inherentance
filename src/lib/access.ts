/** Authorization helpers. actorId must originate from a verified server session, never request input. */
export interface Database {
  prepare(sql: string): { bind(...values: string[]): { first<T>(): Promise<T | null> } };
}
export async function canReadEntry(db: Database, actorId: string | null, entryId: string): Promise<boolean> {
  if (!actorId || !entryId) return false;
  const row = await db.prepare(
    'SELECT e.id FROM entries e WHERE e.id = ? AND (e.author_id = ? OR EXISTS (SELECT 1 FROM entry_grants g WHERE g.entry_id = e.id AND g.user_id = ?))'
  ).bind(entryId, actorId, actorId).first<{ id: string }>();
  return row !== null;
}
export async function canManageEntry(db: Database, actorId: string | null, entryId: string): Promise<boolean> {
  if (!actorId || !entryId) return false;
  const row = await db.prepare('SELECT id FROM entries WHERE id = ? AND author_id = ?').bind(entryId, actorId).first<{ id: string }>();
  return row !== null;
}
