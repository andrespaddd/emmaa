/* Emma — Album fase 3. Conserva v1; migrazione non distruttiva in documenti v2.
 * L'editor isolato usa la sessione Firebase già verificata di Cuore. */
(()=>{
'use strict';
const panel=document.getElementById('albumPanel'),stage=document.getElementById('albumPreviewStage');
if(!panel||!stage||document.body.dataset.albumPagesReady==='1')return;
document.body.dataset.albumPagesReady='1';
const collection='loveAppShared',metaId='album_phase3_meta_v2',prefix='album_phase3_page_v2_';
const maxBytes=950000, maxPages=240;
const bytes=value=>new TextEncoder().encode(JSON.stringify(value)).length;
const clone=x=>JSON.parse(JSON.stringify(x));
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const blank=()=>({title:'',subtitle:'',background:'ivory',photos:[],stickers:[]});
const text=x=>typeof x==='string'?x:'';
const uid=()=>globalThis.crypto?.randomUUID?.()||'p'+Date.now()+Math.random().toString(36).slice(2);
function normalizePhoto(raw){
 const p=typeof raw==='string'?{src:raw}:raw||{};
 return {id:uid(),src:text(p.src||p.dataURL||p.dataUrl||p.image),title:text(p.title),dedication:text(p.dedication||p.caption||p.back),x:.5,y:.5,w:.4,h:.25,rotation:0,frame:'polaroid'};
}
function tidy(p){
 const slots=p.photos.length===1?[[.5,.51,.77,.45]]:p.photos.length===2?[[.5,.34,.64,.31],[.5,.72,.64,.31]]:p.photos.length===3?[[.27,.35,.40,.25],[.73,.35,.40,.25],[.5,.71,.40,.25]]:[[.27,.35,.40,.25],[.73,.35,.40,.25],[.27,.71,.40,.25],[.73,.71,.40,.25]];
 p.photos.forEach((f,i)=>{const a=slots[i];Object.assign(f,{x:a[0],y:a[1],w:a[2],h:a[3]})});
}
function migrate(legacy){
 const old=Array.isArray(legacy?.pages)?legacy.pages:[];
 const cover={title:text(old[0]?.title)||'Il nostro album',subtitle:'Emma & Andrea',color:'rose',src:''};
 const pages=[blank()];
 function append(raw,title){
  let p={...blank(),title:text(title)};
  const photos=Array.isArray(raw?.photos)?raw.photos.map(normalizePhoto).filter(x=>x.src):[];
  for(const item of photos){
   if(p.photos.length>=4||bytes({...p,photos:[...p.photos,item]})>maxBytes-1000){if(!p.photos.length)throw Error('Una foto originale supera il limite di sincronizzazione. L’album originale è intatto.');tidy(p);pages.push(p);p=blank()}
   p.photos.push(item);
  }
  tidy(p);pages.push(p);
 }
 if(old[0]?.photos?.length)append(old[0],text(old[0].title));
 for(let i=1;i<old.length;i++)append(old[i],old[i]?.title);
 while(pages.length<3||(pages.length-1)%2)pages.push(blank());
 return {cover,pages};
}
function validate(s){
 if(!s||!s.cover||!Array.isArray(s.pages)||s.pages.length<2||s.pages.length>maxPages)throw Error('Numero di pagine non valido o limite raggiunto.');
 if(bytes({cover:s.cover,page:s.pages[0]})>maxBytes)throw Error('La foto di copertina è troppo grande.');
 for(const p of s.pages)if(!p||!Array.isArray(p.photos)||!Array.isArray(p.stickers)||bytes(p)>maxBytes)throw Error('Una pagina è troppo grande per la sincronizzazione: riduci la dimensione delle fotografie.');
}
let backdrop=null;
let frame=null,db=null,unsub=null,generation=0,reading=false,readAgain=false,opened=false,moving=false,started=false,missingManifest=false;
const metaRef=()=>db.collection(collection).doc(metaId),pageRef=i=>db.collection(collection).doc(prefix+i);
const send=(kind,data={})=>{if(frame?.contentWindow)frame.contentWindow.postMessage({type:'emma:album:'+kind,...data},location.origin)};
function ensureAuth(){if(!firebase.auth().currentUser)throw Error('Accedi di nuovo a Emma per sincronizzare l’album.')}
async function readState(){
 ensureAuth();
 return db.runTransaction(async tx=>{
  const m=await tx.get(metaRef());
  if(!m.exists)return null;
  const {revision,count}=m.data();
  if(!Number.isInteger(revision)||!Number.isInteger(count)||count<2||count>maxPages)throw Error('Metadati dell’album non validi.');
  const docs=await Promise.all(Array.from({length:count},(_,i)=>tx.get(pageRef(i))));
  if(docs.some(d=>!d.exists))throw Error('Album incompleto: nessun dato è stato sovrascritto.');
  const state={cover:docs[0].data().cover,pages:docs.map(d=>d.data().page)};
  validate(state);return {revision,state};
 });
}
async function initialize(){
 const current=await readState();if(current)return current;
 // Solo lettura dei documenti precedenti; vengono lasciati intatti.
 const snapshot=await db.collection(collection).where('type','==','albumPage').get({source:'server'});
 const old=[];
 snapshot.docs.forEach(d=>{const p=d.data();if(Number.isInteger(p.index)&&p.index>=0){if(p.index>=maxPages)throw Error('L’album originale supera il limite di pagine. Nessun dato è stato modificato.');old[p.index]=p}});
 let legacy={pages:old};
 if(!old.length){try{legacy=JSON.parse(localStorage.getItem('emma_album_pages_v1'))||legacy}catch(_){}}
 const state=migrate(legacy);validate(state);
 await db.runTransaction(async tx=>{
  const current=await tx.get(metaRef());if(current.exists)return;
  state.pages.forEach((page,i)=>tx.set(pageRef(i),{page,...(i===0?{cover:state.cover}:{}),updatedAt:Date.now()}));
  tx.set(metaRef(),{revision:1,count:state.pages.length,updatedAt:Date.now()});
 });
 return readState();
}
async function saveState(raw,revision){
 ensureAuth();const state=clone(raw);validate(state);
 const result=await db.runTransaction(async tx=>{
  const m=await tx.get(metaRef());if(!m.exists||m.data().revision!==revision)return null;
  const count=m.data().count;
  if(!Number.isInteger(count)||count<2||count>maxPages)throw Error('Metadati dell’album non validi.');
  // Legge tutti i documenti prima della prima scrittura; aggiorna solo quelli modificati.
  const refs=Array.from({length:Math.max(count,state.pages.length)},(_,i)=>pageRef(i));
  const existing=await Promise.all(refs.slice(0,count).map(r=>tx.get(r)));
  if(existing.some(d=>!d.exists))throw Error('Album incompleto: salvataggio sospeso.');
  const next=revision+1;
  state.pages.forEach((page,i)=>{
   const data={page,...(i===0?{cover:state.cover}:{})};
   const before=existing[i]?.data();
   if(!before||!same(before.page,page)||(i===0&&!same(before.cover,state.cover)))tx.set(refs[i],{...data,updatedAt:Date.now()});
  });
  // I documenti fuori dal manifest restano recuperabili; nessuna eliminazione fisica.
  tx.set(metaRef(),{revision:next,count:state.pages.length,updatedAt:Date.now()});
  return next;
 });
 if(result===null)return {conflict:await readState()};
 window.EmmaNotifications?.notify('album');
 return {revision:result};
}
// Remote snapshots are retained while the iframe is moving, not structured-
 // cloned across frames in the middle of the closing/opening animation.
let deferredRemote=null;
function flushRemote(){
 if(moving)return;
 if(deferredRemote){send('remote',deferredRemote);deferredRemote=null}
 if(readAgain&&!reading){readAgain=false;publishRemote(generation)}
}
async function publishRemote(g){
 if(moving||reading){readAgain=true;return}
 reading=true;
 try{const result=await readState();if(g===generation&&result){if(moving)deferredRemote=result;else send('remote',result)}}
 catch(e){if(g===generation)send('connection',{message:'Connessione all’album non disponibile. Riprova.'})}
 finally{reading=false;flushRemote()}
}
async function start(g){
 try{
  if(!window.LoveAuth||!window.firebase||!await LoveAuth.ensurePageAccess())throw Error('Accedi a Emma per aprire il tuo album.');
  ensureAuth();if(g!==generation)return;
  db=firebase.firestore();
  let result=await readState();if(g!==generation)return;
  if(!result&&!opened){missingManifest=true;return}
  if(!result)result=await initialize();if(g!==generation)return;
  missingManifest=false;
  send('initial',result);
  unsub?.();
  unsub=metaRef().onSnapshot(s=>{if(g===generation&&s.exists&&!s.metadata.hasPendingWrites)publishRemote(g)},()=>{if(g===generation)send('connection',{message:'Sincronizzazione momentaneamente non disponibile.'})});
 }catch(e){if(g===generation)send('error',{message:e.message||'Non è stato possibile aprire l’album. Riprova.'})}
}
window.addEventListener('message',async event=>{
 if(event.origin!==location.origin||!frame||event.source!==frame.contentWindow)return;
 const data=event.data;if(!data||typeof data.type!=='string')return;
 const g=generation;
 if(data.type==='emma:album:ready'){if(!started){started=true;await start(g)}return}
 if(data.type==='emma:album:retry'){await start(g);return}
 if(data.type==='emma:album:open'){openAlbum();return}
 if(data.type==='emma:album:save'){
  try{const result=await saveState(data.state,data.revision);if(g===generation)send('saved',{request:data.request,...result})}
  catch(e){if(g===generation)send('saved',{request:data.request,error:e.message||'Salvataggio non riuscito.'})}
 }
 if(data.type==='emma:album:exit')closeAlbum();
 if(data.type==='emma:album:closing-ready')finishAlbumClose?.();
});
const duration=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?0:390;
const active=()=>panel.classList.contains('is-active')&&panel.getAttribute('aria-hidden')!=='true';
function place(full=false){
 if(!frame)return;
 if(!full&&active()){
  const top=stage.getBoundingClientRect().top+(stage.closest('.memories-shell')?.scrollTop||0);
  const height=Math.max(180,Math.min(590,innerHeight-Math.max(0,top)-112));
  if(stage.style.height!==height+'px')stage.style.height=height+'px';
 }
 const box=full?{top:0,left:0,width:innerWidth,height:innerHeight}:stage.getBoundingClientRect();
 const bounds={top:box.top+'px',left:box.left+'px',width:Math.max(1,box.width)+'px',height:Math.max(1,box.height)+'px'};
 for(const [key,value] of Object.entries(bounds))if(frame.style[key]!==value)frame.style[key]=value;
}
function refresh(){
 if(!frame||moving)return;
 const show=opened||active();
 frame.classList.toggle('visible',show);frame.tabIndex=show?0:-1;frame.inert=!show;
 if(show)place(opened);
}
// FLIP: la finestra cambia dimensione una sola volta, poi si muove il compositore.
function measureBook(){
 const outer=frame.getBoundingClientRect();
 try{
  const b=frame.contentWindow.EmmaAlbumMotion?.measure();
  if(b&&b.width>1&&b.height>1)return {x:outer.left+b.left+b.width/2,y:outer.top+b.top+b.height/2,width:b.width,height:b.height};
 }catch(_){}
 return {x:outer.left+outer.width/2,y:outer.top+outer.height/2,width:outer.width,height:outer.height};
}
function morph(full,done){
 const from=measureBook();
 place(full);
 const to=measureBook(),ms=duration();
 const scale=Math.max(.1,Math.min(5,Math.min(from.width/to.width,from.height/to.height)));
 const dx=from.x-to.x,dy=from.y-to.y;
 // Origine al centro del libro, non al centro della finestra.
 const box=frame.getBoundingClientRect();
 frame.style.transformOrigin=(to.x-box.left)+'px '+(to.y-box.top)+'px';
 frame.classList.add('moving');
 let animation=null;
 if(ms&&typeof frame.animate==='function'){
  animation=frame.animate([{transform:'translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')'},{transform:'translate3d(0,0,0) scale(1)'}],{duration:ms,easing:'cubic-bezier(.22,.85,.25,1)',fill:'both'});
 }
 const finish=()=>{animation?.cancel();frame.style.removeProperty('transform-origin');frame.classList.remove('moving');done()};
 if(animation)animation.finished.then(finish,finish);else finish();
}
function openAlbum(){
 if(opened||moving||!active())return;
 opened=true;moving=true;place(false);
 frame.classList.add('visible','expanded');backdrop.classList.add('visible');
 window.EmmaAlbumTransition?.set(true);send('opening');
 morph(true,()=>{moving=false;place(true);send('opened');flushRemote()});
 if(missingManifest){missingManifest=false;start(generation)}
}
let finishAlbumClose=null;
function closeAlbum(){
 if(!opened||moving)return;
 moving=true;
 // Keep the frame composited before the final resize/morph, while the cover folds.
 frame.classList.add('moving');
 let timer;
 finishAlbumClose=()=>{
  clearTimeout(timer);finishAlbumClose=null;
  opened=false;frame.classList.remove('expanded');backdrop.classList.remove('visible');
  window.EmmaAlbumTransition?.set(false);
  morph(false,()=>{moving=false;refresh();send('closed');flushRemote()});
 };
 timer=setTimeout(()=>finishAlbumClose?.(),1800);send('closing');
}
function mount(){
 if(frame)return;generation++;
 backdrop=document.createElement('div');backdrop.className='emma-album-motion-backdrop';backdrop.setAttribute('aria-hidden','true');document.body.append(backdrop);
 frame=document.createElement('iframe');frame.title='Il nostro album';frame.className='emma-album-phase3-frame';frame.src='./album-fase-3.html?v=16';
 frame.setAttribute('loading','eager');frame.inert=true;frame.tabIndex=-1;
 document.body.append(frame);refresh();
 new MutationObserver(refresh).observe(panel,{attributes:true,attributeFilter:['class','aria-hidden']});
 new ResizeObserver(refresh).observe(stage);
 panel.addEventListener('animationend',refresh);
 window.addEventListener('resize',()=>{if(!moving)refresh()});
 window.addEventListener('scroll',refresh,true);
}
if(typeof document.createElement==='function')mount();
})();
