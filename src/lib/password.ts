const ITERATIONS = 600000;
const hex = (bytes: Uint8Array) => Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
async function derive(password:string,salt:string,iterations:number):Promise<string>{
 if(!/^[a-f0-9]{32}$/.test(salt)||!Number.isInteger(iterations)||iterations<ITERATIONS||iterations>2000000) throw new Error('Invalid credential parameters');
 const bytes=Uint8Array.from(salt.match(/../g)!,v=>parseInt(v,16));
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
 return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes,iterations},key,256)));
}
export async function createCredential(password:string){
 if(password.length<15||password.length>128)throw new Error('Password must contain 15 to 128 characters');
 const salt=hex(crypto.getRandomValues(new Uint8Array(16)));
 return {salt,password_hash:await derive(password,salt,ITERATIONS),iterations:ITERATIONS};
}
export async function verifyPassword(password:string,record:{salt:string;password_hash:string;iterations:number}):Promise<boolean>{
 if(password.length>128||!/^[a-f0-9]{64}$/.test(record.password_hash))return false;
 const actual=await derive(password,record.salt,record.iterations);
 let diff=0;for(let i=0;i<64;i++)diff|=actual.charCodeAt(i)^record.password_hash.charCodeAt(i);
 return diff===0;
}
