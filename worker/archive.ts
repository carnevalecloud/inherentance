interface Database { prepare(sql:string): {bind(...args:unknown[]): {all<T>():Promise<{results:T[]}>,run():Promise<unknown>}} }
export interface Entry {id:string;author_id:string;title:string;body:string;created_at:string;updated_at:string}
export async function listReadableEntries(db:Database,userId:string):Promise<Entry[]> {
 const result=await db.prepare('SELECT e.* FROM entries e WHERE e.author_id = ? OR EXISTS (SELECT 1 FROM entry_grants g WHERE g.entry_id = e.id AND g.user_id = ?) ORDER BY e.created_at DESC LIMIT 100').bind(userId,userId).all<Entry>();
 return result.results;
}
export async function createPrivateEntry(db:Database,userId:string,title:string,body:string):Promise<string> {
 if(typeof title!=='string'||typeof body!=='string'||!title.trim()||!body.trim()||title.length>200||body.length>50000) throw new Error('Invalid entry');
 const id=crypto.randomUUID();
 await db.prepare('INSERT INTO entries(id,author_id,title,body) VALUES(?,?,?,?)').bind(id,userId,title.trim(),body).run();
 return id;
}
