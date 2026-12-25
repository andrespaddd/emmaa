const PROJECT_ID="emmaa-b13f5";
const JWKS_URL="https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let jwksCache={keys:null,expiresAt:0};
function decodeBase64Url(v){const p=v.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-v.length%4)%4);return Uint8Array.from(atob(p),c=>c.charCodeAt(0));}
function decodeJsonPart(v){return JSON.parse(new TextDecoder().decode(decodeBase64Url(v)));}
async function getJwks(){if(jwksCache.keys&&jwksCache.expiresAt>Date.now())return jwksCache.keys;const r=await fetch(JWKS_URL,{cf:{cacheTtl:3600,cacheEverything:true}});if(!r.ok)throw new Error("Firebase keys unavailable");const d=await r.json();jwksCache={keys:d.keys||[],expiresAt:Date.now()+50*60*1000};return jwksCache.keys;}
async function verifyFirebaseToken(token){const p=token.split(".");if(p.length!==3)return false;const h=decodeJsonPart(p[0]),c=decodeJsonPart(p[1]),now=Math.floor(Date.now()/1000);if(h.alg!=="RS256"||!h.kid||c.aud!==PROJECT_ID||c.iss!=="https://securetoken.google.com/"+PROJECT_ID||typeof c.sub!=="string"||!c.sub||c.sub.length>128||!c.exp||c.exp<=now||!c.iat||c.iat>now+60||!c.auth_time||c.auth_time>now+60)return false;const jwk=(await getJwks()).find(k=>k.kid===h.kid&&k.kty==="RSA");if(!jwk)return false;const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);return crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decodeBase64Url(p[2]),new TextEncoder().encode(p[0]+"."+p[1]));}

const ORIGIN='https://andrespaddd.github.io';
const USERS={Andrea:'fB9YZ3R9JWeOBGJVLDsKenztLlC3',Emma:'NyahwFc5KlYothMZw0w020SAvlC2'};
export const KINDS=['thought','reaction','spark','note','photo','voice','mood','drawing','memory','album','wishlist','garden','date','film','kitchen'];
const enc=new TextEncoder(),b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const concat=(...items)=>{const a=items.map(x=>typeof x==='string'?enc.encode(x):new Uint8Array(x)),out=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let at=0;for(const x of a){out.set(x,at);at+=x.length}return out};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'}});
const roleOf=uid=>Object.keys(USERS).find(r=>USERS[r]===uid);
export function validEndpoint(value){
 if(typeof value!=='string'||value.length>2048)return false;
 try{const u=new URL(value);const h=u.hostname;return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&u.pathname.length>1&&(h==='fcm.googleapis.com'||h==='updates.push.services.mozilla.com'||h==='push.services.mozilla.com'||h.endsWith('.push.apple.com')||h==='push.apple.com'||h.endsWith('.notify.windows.com'))}catch(_){return false}
}
export function normalizePrefs(value){return Object.fromEntries(KINDS.map(kind=>[kind,value?.[kind]===true]))}
function validSub(s){
 try{return validEndpoint(s?.endpoint)&&typeof s.keys?.p256dh==='string'&&typeof s.keys?.auth==='string'&&decodeBase64Url(s.keys.p256dh).length===65&&decodeBase64Url(s.keys.p256dh)[0]===4&&decodeBase64Url(s.keys.auth).length===16}catch(_){return false}
}
const hmac=async(key,data)=>new Uint8Array(await crypto.subtle.sign('HMAC',await crypto.subtle.importKey('raw',key,{name:'HMAC',hash:'SHA-256'},false,['sign']),data));
export async function encryptPush(sub,payload){
 const ua=decodeBase64Url(sub.p256dh),auth=decodeBase64Url(sub.auth);
 const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const as=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
 const recipient=await crypto.subtle.importKey('raw',ua,{name:'ECDH',namedCurve:'P-256'},false,[]);
 const secret=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:recipient},pair.privateKey,256));
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const ikm=await hmac(await hmac(auth,secret),concat('WebPush: info',new Uint8Array([0]),ua,as,new Uint8Array([1])));
 const prk=await hmac(salt,ikm);
 const cek=(await hmac(prk,concat('Content-Encoding: aes128gcm',new Uint8Array([0,1])))).slice(0,16);
 const nonce=(await hmac(prk,concat('Content-Encoding: nonce',new Uint8Array([0,1])))).slice(0,12);
 const key=await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']);
 const plain=concat(JSON.stringify(payload),new Uint8Array([2]));
 const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce},key,plain));
 const record=new Uint8Array(4);new DataView(record.buffer).setUint32(0,4096);
 return concat(salt,record,new Uint8Array([as.length]),as,ciphertext);
}
function publicKey(jwk){return b64(concat(new Uint8Array([4]),decodeBase64Url(jwk.x),decodeBase64Url(jwk.y)))}
async function vapid(jwk,endpoint){
 const header=b64(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'})));
 const claims=b64(enc.encode(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+3600,sub:ORIGIN+'/emmaa/'})));
 const key=await crypto.subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 const token=header+'.'+claims,signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(token));
 return 'vapid t='+token+'.'+b64(signature)+', k='+publicKey(jwk);
}
async function sendPush(db,jwk,sub,data){
 if(!validEndpoint(sub.endpoint))return false;
 try{
  const [body,authorization]=await Promise.all([encryptPush(sub,data),vapid(jwk,sub.endpoint)]);
  const result=await fetch(sub.endpoint,{method:'POST',redirect:'error',headers:{Authorization:authorization,TTL:'86400',Urgency:'normal','Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream'},body,signal:AbortSignal.timeout(8000)});
  if(result.status===404||result.status===410)await db.prepare('DELETE FROM subscriptions WHERE endpoint=? AND uid=?').bind(sub.endpoint,sub.uid).run();
  return result.ok;
 }catch(_){return false}
}
async function auth(request){
 const match=(request.headers.get('Authorization')||'').match(/^Bearer ([A-Za-z0-9._-]{10,8192})$/);
 if(!match)return null;try{if(!await verifyFirebaseToken(match[1]))return null;const claims=decodeJsonPart(match[1].split('.')[1]);return roleOf(claims.sub)?claims.sub:null}catch(_){return null}
}
export default {async fetch(request,env){
 const origin=request.headers.get('Origin');
 if(origin&&origin!==ORIGIN)return json({error:'Origine non autorizzata'},403);
 if(request.method==='OPTIONS')return json({ok:true});
 const path=new URL(request.url).pathname;
 if(path==='/health'&&request.method==='GET')return json({ok:true,push:!!env.VAPID_JWK,database:!!env.DB});
 if(request.method!=='POST')return json({error:'Metodo non consentito'},405);
 const uid=await auth(request);if(!uid)return json({error:'Accesso non autorizzato'},401);
 let body;try{const raw=await request.text();if(raw.length>10000)return json({error:'Richiesta troppo grande'},413);body=JSON.parse(raw)}catch(_){return json({error:'Richiesta non valida'},400)}
 const db=env.DB;
 try{
  const jwk=JSON.parse(env.VAPID_JWK);
  if(body.action==='key')return json({ok:true,publicKey:publicKey(jwk)});
  if(body.action==='subscribe'){
   const sub=body.subscription;if(!validSub(sub))return json({error:'Iscrizione non valida'},400);
   const count=await db.prepare('SELECT COUNT(*) AS n FROM subscriptions WHERE uid=? AND endpoint<>?').bind(uid,sub.endpoint).first();
   if(Number(count?.n)>=10)return json({error:'Limite dispositivi raggiunto'},409);
   await db.prepare('INSERT INTO subscriptions(endpoint,uid,p256dh,auth,preferences,updated) VALUES(?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET uid=excluded.uid,p256dh=excluded.p256dh,auth=excluded.auth,preferences=excluded.preferences,updated=excluded.updated').bind(sub.endpoint,uid,sub.keys.p256dh,sub.keys.auth,JSON.stringify(normalizePrefs(body.preferences)),Date.now()).run();
   return json({ok:true});
  }
  if(body.action==='unsubscribe'){
   if(!validEndpoint(body.endpoint))return json({error:'Iscrizione non valida'},400);
   await db.prepare('DELETE FROM subscriptions WHERE endpoint=? AND uid=?').bind(body.endpoint,uid).run();return json({ok:true});
  }
  const test=body.action==='test',kind=test?'test':body.kind;
  if((!test&&body.action!=='notify')||(!test&&!KINDS.includes(kind))||typeof body.id!=='string'||!/^[a-zA-Z0-9_-]{10,100}$/.test(body.id))return json({error:'Evento non valido'},400);
  const recent=await db.prepare('SELECT COUNT(*) AS n FROM events WHERE uid=? AND created>?').bind(uid,Date.now()-60000).first();
  if(Number(recent?.n)>=40)return json({error:'Troppi avvisi ravvicinati'},429);
  await db.prepare('DELETE FROM events WHERE uid=? AND created<?').bind(uid,Date.now()-86400000).run();
  const inserted=await db.prepare('INSERT OR IGNORE INTO events(uid,event,created) VALUES(?,?,?)').bind(uid,body.id,Date.now()).run();
  if(!inserted.meta.changes)return json({ok:true,duplicate:true});
  const sender=roleOf(uid),recipient=USERS[sender==='Emma'?'Andrea':'Emma'];
  let rows;
  if(test){
   if(!validEndpoint(body.endpoint))return json({error:'Iscrizione non valida'},400);
   rows=(await db.prepare('SELECT * FROM subscriptions WHERE uid=? AND endpoint=?').bind(uid,body.endpoint).all()).results;
  }else rows=(await db.prepare('SELECT * FROM subscriptions WHERE uid=? LIMIT 10').bind(recipient).all()).results.filter(row=>{try{return JSON.parse(row.preferences)[kind]===true}catch(_){return false}});
  const outcomes=await Promise.all(rows.map(row=>sendPush(db,jwk,row,{kind,sender,id:body.id})));
  return json({ok:true,accepted:outcomes.filter(Boolean).length,attempted:rows.length});
 }catch(error){console.warn('Emma push request failed',error?.name||'Error');return json({error:'Servizio notifiche temporaneamente non disponibile'},503)}
 }};
