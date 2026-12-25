import {createCredential,verifyPassword} from './password';
import {generateToken,hashToken,sessionCookie,clearSessionCookie,sameOrigin,SESSION_TTL} from './session';
interface Statement { bind(...args:string[]):Statement; first<T>():Promise<T|null>; run():Promise<unknown> }
export interface AuthDB {prepare(sql:string):Statement;batch(statements:Statement[]):Promise<unknown>}
type Credential={user_id:string;salt:string;password_hash:string;iterations:number};
export async function auth(db:AuthDB,request:Request):Promise<Response>{
 const reply=(data:unknown,status=200,cookie?:string)=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...(cookie?{'Set-Cookie':cookie}:{})}});
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);
 if(!sameOrigin(request))return reply({error:'Forbidden'},403);
 const path=new URL(request.url).pathname;
 if(path==='/api/auth/logout'){
 const token=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('__Host-inherentance='))?.slice('__Host-inherentance='.length);
 if(token&&/^[a-f0-9]{64}$/.test(token))await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await hashToken(token)).run();
 return reply({ok:true},200,clearSessionCookie());
 }
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Expected JSON'},415);
 let data:any;try{const raw=await request.text();if(raw.length>8192)return reply({error:'Too large'},413);data=JSON.parse(raw);}catch{return reply({error:'Invalid JSON'},400);}
 if(!data||typeof data.email!=='string'||typeof data.password!=='string'||data.email.length>254||data.password.length>128)return reply({error:'Invalid credentials'},400);
 const email=data.email.trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return reply({error:'Invalid email'},400);
 let userId:string;
 if(path==='/api/auth/register'){
 if(typeof data.name!=='string'||!data.name.trim()||data.name.length>100||data.password.length<15)return reply({error:'Invalid registration'},400);
 const credential=await createCredential(data.password);userId=crypto.randomUUID();
 try{await db.batch([db.prepare('INSERT INTO users(id,display_name) VALUES (?,?)').bind(userId,data.name.trim()),db.prepare('INSERT INTO credentials(user_id,email,salt,password_hash,iterations) VALUES (?,?,?,?,?)').bind(userId,email,credential.salt,credential.password_hash,String(credential.iterations))]);}catch{return reply({error:'Unable to register'},409);}
 }else if(path==='/api/auth/login'){
 const row=await db.prepare('SELECT user_id,salt,password_hash,iterations FROM credentials WHERE email=?').bind(email).first<Credential>();
 const valid=await verifyPassword(data.password,row??{salt:'00000000000000000000000000000000',password_hash:'0'.repeat(64),iterations:600000});
 if(!row||!valid)return reply({error:'Invalid credentials'},401);
 userId=row.user_id;
 }else return reply({error:'Not found'},404);
 const token=generateToken();
 await db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES (?,?,?)').bind(await hashToken(token),userId,String(Math.floor(Date.now()/1000)+SESSION_TTL)).run();
 return reply({ok:true},200,sessionCookie(token));
}
