import crypto from 'node:crypto';
const secret = process.env.ADMIN_SESSION_SECRET;
const cookieName = 'ka_admin_session';
const b64 = x => Buffer.from(x).toString('base64url');
export function sign(payload) { const body=b64(JSON.stringify(payload)); const sig=crypto.createHmac('sha256',secret).update(body).digest('base64url'); return `${body}.${sig}`; }
export function verify(event) { try { if(!secret) return false; const raw=(event.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1); if(!raw) return false; const [body,sig]=raw.split('.'); const expected=crypto.createHmac('sha256',secret).update(body).digest(); const actual=Buffer.from(sig,'base64url'); if(actual.length!==expected.length||!crypto.timingSafeEqual(actual,expected)) return false; const data=JSON.parse(Buffer.from(body,'base64url').toString()); return data.email==='sales@keriartistry.com.ng'&&data.exp>Date.now(); } catch { return false; } }
export const cookie = token => `${cookieName}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/.netlify/functions; Max-Age=28800`;
export const clearCookie = () => `${cookieName}=; HttpOnly; Secure; SameSite=Strict; Path=/.netlify/functions; Max-Age=0`;
export const json = (statusCode,body,headers={})=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers},body:JSON.stringify(body)});
export function passwordMatches(input,stored){ try { const [scheme,salt,hash]=stored.split('$'); if(scheme!=='scrypt'||!salt||!hash)return false; const actual=crypto.scryptSync(input,salt,64); const expected=Buffer.from(hash,'hex'); return actual.length===expected.length&&crypto.timingSafeEqual(actual,expected); } catch{return false;} }
