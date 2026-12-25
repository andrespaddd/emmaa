/* Emma: numeric game records only, using the existing shared app collection. */
(()=>{
'use strict';
const E=window.EmmaArcadeEngine,ids=['blocchi-mici','blocchi-mici-v2','numeri-mici','pioggia-mici','riflessi'],roles=['Emma','Andrea'];
const prefix='emmaArcadeRecords_v1_';
function clean(data){const result={};for(const id of ids)if(E.validScore(id,data?.[id]))result[id]=data[id];return result}
function merge(a,b){const out=clean(a);for(const id of ids)if(E.better(id,b?.[id],out[id]))out[id]=b[id];return out}
function read(role){try{return clean(JSON.parse(localStorage.getItem(prefix+role)||'{}'))}catch(_){return {}}}
const records=Object.fromEntries(roles.map(role=>[role,read(role)]));
let role=null,db=null,ready=false,writing=false,timer=0,status='In attesa di connessione',unsub=[],remoteOwn={};
const listeners=new Set();
function notify(){for(const fn of listeners)fn()}
function store(r){try{localStorage.setItem(prefix+r,JSON.stringify(records[r]))}catch(_){}}
function active(){const a=window.LoveAuth;return role&&a?.auth.currentUser?.uid===a.uidByRole[role]&&!a.auth.currentUser.isAnonymous}
const ref=r=>db.collection('loveAppShared').doc(prefix+r);
function pending(){return role&&ids.some(id=>E.better(id,records[role][id],remoteOwn[id]))}
function schedule(){clearTimeout(timer);timer=setTimeout(flush,1500)}
async function flush(){
 clearTimeout(timer);
 if(!ready||!active()||writing||!pending())return;
 const r=role,local=clean(records[r]);writing=true;status='Sincronizzazione…';notify();
 try{
  const result=await db.runTransaction(async tx=>{
   const d=await tx.get(ref(r)),old=clean(d.data()?.scores),next=merge(old,local);
   if(ids.some(id=>E.better(id,next[id],old[id])))tx.set(ref(r),{scores:next});
   return next;
  });
  if(role===r){remoteOwn=merge(remoteOwn,result);records[r]=merge(records[r],result);store(r);status='Classifica sincronizzata'}
 }catch(error){status='Record salvato sul dispositivo. Sincronizzazione in attesa.'}
 finally{writing=false;notify();if(status==='Classifica sincronizzata'&&pending())schedule()}
}
const scoreKey=id=>id==='blocchi-mici'?'blocchi-mici-v2':id;
function save(id,value){
 id=scoreKey(id);
 if(!ids.includes(id)||!active()||!E.better(id,value,records[role][id]))return false;
 records[role][id]=value;store(role);status='Record salvato sul dispositivo';notify();schedule();return true;
}
async function connect(){
 const a=window.LoveAuth;if(!a||!(await a.ensurePageAccess()))return;
 const u=a.auth.currentUser,r=a.role;if(!roles.includes(r)||u?.uid!==a.uidByRole[r]||u.isAnonymous)return;
 role=r;db=a.db;ready=true;status='Connessione alla classifica…';notify();
 for(const name of roles)unsub.push(ref(name).onSnapshot(snap=>{
  if(!active())return;
  const data=clean(snap.data()?.scores);
  if(name===role){remoteOwn=data;records[name]=merge(records[name],data);if(pending())schedule()}
  else if(snap.exists||!snap.metadata?.fromCache)records[name]=data;
  store(name);status=pending()?'Record in attesa di sincronizzazione':snap.metadata?.fromCache?'Classifica salvata sul dispositivo':'Classifica sincronizzata';notify();
 },()=>{status='Classifica offline. I tuoi record restano sul dispositivo.';notify()}));
 schedule();
 a.auth.onAuthStateChanged(u=>{if(!u||u.uid!==a.uidByRole[role]){ready=false;role=null;unsub.forEach(fn=>fn());unsub=[];notify()}});
}
window.addEventListener('online',()=>{if(ready)schedule()});
window.addEventListener('storage',e=>{if(role&&e.key===prefix+role){records[role]=merge(records[role],read(role));schedule();notify()}});
window.EmmaArcadeRecords={
 get:(id,r)=>records[r]?.[scoreKey(id)]??null,mine:id=>role?records[role]?.[scoreKey(id)]??null:null,save,
 getStatus:()=>status,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},flush,
 connect
};
connect().catch(()=>{status='Classifica offline';notify()});
})();
