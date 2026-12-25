/* Emma — Preferenze di notifica per profilo/dispositivo e Web Push. */
(()=>{
'use strict';
const API='https://emma-notifications.qyrorivolution.workers.dev/';
const VAPID="BAxJ8EiYs47_Ypbiuh9tZG-qsJMk00ySfPEPua3pNvxjIXiwjrVwF4O5ATtLvzBF6OuwrHRPs_etRX57XNqJJsc";
const categories=[["thought","Pensieri","Quando l’altra persona salva un nuovo pensiero",true],["reaction","Reazioni","Quando reagisce a un tuo pensiero",true],["spark","Daily Spark","Quando ricevi un nuovo messaggio",true],["note","Note","Quando viene aggiunta una nota condivisa",true],["photo","Foto","Quando viene inviato uno scatto",true],["voice","Vocali","Quando viene inviato un vocale",true],["mood","Umore","Quando cambia l’umore condiviso",false],["drawing","Disegni","Quando viene salvato un disegno",true],["memory","Ricordi","Quando viene salvato o modificato un ricordo",true],["album","Album","Quando vengono salvate modifiche all’album",false],["wishlist","Desideri","Quando viene aggiunto un desiderio",false],["garden","Giardino","Quando viene annaffiato il giardino",false],["date","Appuntamenti","Quando arriva una nuova risposta a un appuntamento",false],["film","Cinema","Quando viene salvato o aggiornato un film",false],["kitchen","Cucina","Quando viene salvata o aggiornata una ricetta",false]];
const defaults=Object.fromEntries(categories.map(([id,,,enabled])=>[id,enabled]));

let activeRole=null,registration=null,syncing=null,deactivating=false;
// Serializza le iscrizioni: una sincronizzazione di riapertura non deve sovrascrivere una scelta più recente.
let subscriptionQueue=Promise.resolve();
function serializeSubscription(task){
 const result=subscriptionQueue.then(()=>navigator.locks?.request?navigator.locks.request('emma-push-subscription',task):task());
 subscriptionQueue=result.catch(()=>{});
 return result;
}
const role=()=>window.LoveAuth?.role||null;
const validRole=r=>r==='Andrea'||r==='Emma';
const prefKey=r=>'loveMe_pushPreferences_v1_'+r,activeKey=r=>'loveMe_pushActive_v1_'+r;
function getPrefs(r=role()){
 let raw={};try{raw=JSON.parse(localStorage.getItem(prefKey(r))||'{}')||{}}catch(_){}
 return Object.fromEntries(categories.map(([id])=>[id,typeof raw[id]==='boolean'?raw[id]:defaults[id]]));
}
function host(){try{return window.top.location.origin===window.location.origin?window.top:window}catch(_){return window}}
function permission(){
 const api=host().Notification;
 return !api||!('serviceWorker' in navigator)||!host().PushManager?'unsupported':api.permission||'default';
}
function enabled(){return validRole(role())&&activeRole===role()&&permission()==='granted'}
function state(){const p=permission();if(p!=='granted')return p;return enabled()?'active':'granted'}
function label(s=state()){return ({active:'Attive',granted:'Da collegare',denied:'Bloccate',default:'Non attive',unsupported:'Non disponibili'})[s]||'Non attive'}
function hint(s=state()){
 if(s==='unsupported')return 'Notifiche non disponibili in questo browser. Su iPhone aggiungi Emma alla schermata Home e aprila da lì.';
 if(s==='denied')return 'Notifiche bloccate: abilita il permesso dalle impostazioni del browser o del telefono.';
 if(s==='default')return 'Consenti le notifiche quando il browser te lo chiede.';
 if(s==='granted')return 'Tocca Attiva / gestisci notifiche per collegare questo dispositivo.';
 return '';
}
async function call(body,user=window.LoveAuth?.auth?.currentUser){
 if(!user||user.isAnonymous)throw Error('Accedi prima a Emma.');
 const token=await user.getIdToken();
 const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body),signal:AbortSignal.timeout?.(12000)});
 const result=await response.json().catch(()=>({}));if(!response.ok||!result.ok)throw Error(result.error||'Servizio notifiche non disponibile. Riprova.');return result;
}
async function getRegistration(){
 if(registration?.active)return registration;
 registration=await navigator.serviceWorker.getRegistration(new URL('./',window.location.href).href);
 if(!registration?.active)throw Error('Aggiorna Emma e riprova: il servizio non è ancora pronto.');
 return registration;
}
const publicBytes=()=>Uint8Array.from(atob(VAPID.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-VAPID.length%4)%4)),c=>c.charCodeAt(0));
async function subscribe({explicit=false,preferences=getPrefs()}={}){
 const r=role();if(!validRole(r))throw Error('Accedi prima a Emma.');
 if(permission()!=='granted')return false;
 const reg=await getRegistration();let subscription=await reg.pushManager.getSubscription();
 if(!subscription&&explicit)subscription=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicBytes()});
 if(!subscription){activeRole=null;localStorage.removeItem(activeKey(r));return false}
 const user=window.LoveAuth?.auth?.currentUser;
 if(role()!==r||!user)throw Error('Profilo cambiato. Riprova.');
 await call({action:'subscribe',subscription:subscription.toJSON(),preferences},user);
 if(role()!==r)return false;
 activeRole=r;localStorage.setItem(activeKey(r),'1');return true;
}
async function activate(){
 if(deactivating)throw Error('Disattivazione in corso. Riprova.');
 const p=permission();
 if(p==='default'){try{await host().Notification.requestPermission()}catch(_){}}
 if(permission()!=='granted')return state();
 return serializeSubscription(async()=>{
  if(deactivating)throw Error('Disattivazione in corso. Riprova.');
  if(await subscribe({explicit:true}))return 'active';
  return state();
 });
}
async function restore(){
 const r=role();if(deactivating||!validRole(r)||permission()!=='granted'||localStorage.getItem(activeKey(r))!=='1')return false;
 if(syncing)return syncing;
 syncing=serializeSubscription(()=>{
  if(deactivating||role()!==r||permission()!=='granted'||localStorage.getItem(activeKey(r))!=='1')return false;
  return subscribe();
 }).catch(()=>{activeRole=null;return false}).finally(()=>{syncing=null});
 return syncing;
}
async function setPreference(kind,value){
 if(!Object.hasOwn(defaults,kind))return false;
 const r=role();if(!validRole(r))return false;
 return serializeSubscription(async()=>{
  if(role()!==r||deactivating)throw Error('Profilo cambiato o disattivazione in corso. Riprova.');
  const next={...getPrefs(r),[kind]:Boolean(value)};
  // Non confermare una modifica di un dispositivo collegato senza conferma dal server.
  if((enabled()||localStorage.getItem(activeKey(r))==='1')&&!await subscribe({preferences:next}))
   throw Error('Collega Emma a Internet per sincronizzare questa preferenza.');
  if(role()!==r)throw Error('Profilo cambiato. Riprova.');
  localStorage.setItem(prefKey(r),JSON.stringify(next));return true;
 });
}
async function deactivate(){
 if(deactivating)return;deactivating=true;
 const r=role(),user=window.LoveAuth?.auth?.currentUser;
 await subscriptionQueue;
 activeRole=null;if(validRole(r))localStorage.removeItem(activeKey(r));
 if(!('serviceWorker' in navigator)){deactivating=false;return;}
 try{
  const reg=await getRegistration(),sub=await reg.pushManager.getSubscription();
  if(sub){
   // La disiscrizione dal browser funziona anche se il profilo cambia.
   const endpoint=sub.endpoint;
   await sub.unsubscribe().catch(()=>false);
   if(user)await call({action:'unsubscribe',endpoint},user).catch(()=>{});
  }
  for(const n of await reg.getNotifications().catch(()=>[]))n.close();
 }catch(_){}finally{deactivating=false;}
}
const id=()=>crypto.randomUUID?.()||'evt_'+Date.now()+'_'+Array.from(crypto.getRandomValues(new Uint32Array(2)),x=>x.toString(36)).join('');
function notify(kind,eventId){
 if(!Object.hasOwn(defaults,kind)||!validRole(role()))return;
 const event=typeof eventId==='string'&&/^[a-zA-Z0-9_-]{10,100}$/.test(eventId)?eventId:id();
 // Non inviare alcun contenuto privato, solo il tipo di attività e un ID opaco.
 call({action:'notify',kind,id:event}).catch(error=>console.warn('Invio notifica Emma non riuscito:',error.message));
}
async function test(){
 if(!enabled())await activate();if(!enabled())throw Error(hint()||'Attiva prima le notifiche.');
 const sub=await (await getRegistration()).pushManager.getSubscription();
 const result=await call({action:'test',id:id(),endpoint:sub?.endpoint});
 if(!result.accepted)throw Error('Il servizio non ha accettato la notifica di prova. Disattiva e riattiva le notifiche.');
 return true;
}
window.EmmaNotifications={categories,getPrefs,permission,state,label,hint,enabled,activate,restore,setPreference,deactivate,notify,test};
})();
