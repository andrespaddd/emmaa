(() => {
'use strict';
const $=id=>document.getElementById(id), node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const roles=['Emma','Andrea'], moods=[['happy','🥰','Felice'],['calm','😌','Sereno/a'],['tired','😴','Stanco/a'],['sad','🥺','Triste'],['stress','😣','Stressato/a'],['miss','🫶','Mi manchi']];
const moodEmojiGroups=[['Felice','😊 😄 🥰 😍 🤩 😁 😂 🥳 🥹 🫶'],['Calma','😌 😇 🙂 🫠 😎 🧘 ☀️ 🌈 🌷 💗'],['Momenti difficili','😴 🥱 🥺 😢 😭 😔 😤 😣 😵‍💫 🫥'],['Insieme','❤️ 💕 💞 💋 🫂 🤗 😘 🥺 💌 🦋']];
// Accept complete emoji graphemes (skin tones, ZWJ families, flags and keycaps).
const emojiGrapheme=/^(?:[0-9#*]\uFE0F?\u20E3|\p{Regional_Indicator}{2}|(?:\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:[\uFE0E\uFE0F]|\p{Emoji_Modifier}|[\u{E0020}-\u{E007F}])*(?:\u200D(?:\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:[\uFE0E\uFE0F]|\p{Emoji_Modifier}|[\u{E0020}-\u{E007F}])*)*)$/u;
function moodParts(value){return typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('it',{granularity:'grapheme'}).segment(value)].map(x=>x.segment):value.match(new RegExp(emojiGrapheme.source.slice(1,-1),'gu'))||[];}
function customMood(value){
 if(typeof value!=='string')return null;const clean=value.trim().replace(/\s+/gu,'');if(!clean||clean.length>128)return null;
 const parts=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('it',{granularity:'grapheme'}).segment(clean)].map(x=>x.segment):null;
 const emoji=emojiGrapheme;
 if(parts?(!parts.length||parts.some(part=>!emoji.test(part))):!new RegExp('^(?:'+emoji.source.slice(1,-1)+')+$','u').test(clean))return null;return 'emoji:'+clean;
}
function moodValue(value){const legacy=moods.find(m=>m[0]===value);if(legacy)return legacy;if(typeof value!=='string'||!value.startsWith('emoji:'))return null;const normalized=customMood(value.slice(6));return normalized?[normalized,normalized.slice(6),'']:null;}
function moodPreview(value){const parts=value?moodParts(value):[];return {emoji:parts[0]||'♡',more:Math.max(0,parts.length-1)};}
const voiceTime=seconds=>Number.isFinite(seconds)&&seconds>=0?Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0'):'—:—';
// Decode the original local voice once for playback and its real waveform.
const VOICE_WAVE_WINDOW=.012;
function voiceEnvelope(buffer){
 const rate=buffer.sampleRate,channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)),size=Math.max(1,Math.round(rate*VOICE_WAVE_WINDOW));
 const count=Math.ceil(Math.min(buffer.length,rate*26)/size),levels=new Float32Array(count);
 for(let i=0;i<count;i++){const start=i*size,end=Math.min(buffer.length,start+size);let power=0;
  for(const channel of channels)for(let j=start;j<end;j++)power+=channel[j]*channel[j];
  const rms=Math.sqrt(power/Math.max(1,(end-start)*channels.length));levels[i]=Math.min(1,Math.sqrt(Math.max(0,rms-.006))*1.65);
 }
 return {levels,window:size/rate};
}
function voiceWaveLevel(envelope,time,index,count){
 if(!envelope||!Number.isFinite(time))return 0;
 // Each bar uses a different, recent part of the actual signal.
 const sample=(time-(count-1-index)*envelope.window)/envelope.window;
 if(sample<0||sample>=envelope.levels.length)return 0;
 const i=Math.floor(sample),mix=sample-i,a=envelope.levels[i],b=envelope.levels[i+1]??0;
 return a+(b-a)*mix;
}
// A short, already downloaded voice message can be loaded once as a local
// media resource. This avoids re-parsing a long data URL on the first tap.
function voiceMediaSource(src){
 try{
  const match=/^data:(audio\/[^,]+);base64,([A-Za-z0-9+/=]+)$/.exec(src);
  if(match){const bytes=atob(match[2]),binary=new Uint8Array(bytes.length);for(let i=0;i<bytes.length;i++)binary[i]=bytes.charCodeAt(i);
   const url=URL.createObjectURL(new Blob([binary],{type:match[1]}));return {url,owned:true,bytes:binary.buffer};
  }
 }catch(_){}
 return {url:src,owned:false};
}
async function decodeVoiceBuffer(source){
 try{
  if(!/^(?:data:audio\/|blob:)/.test(source.url))return null;
  const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline)return null;
  const context=new Offline(1,1,44100),bytes=source.bytes||await (await fetch(source.url)).arrayBuffer();source.bytes=null;
  const buffer=await new Promise((resolve,reject)=>{const result=context.decodeAudioData(bytes,resolve,reject);if(result?.then)result.then(resolve,reject)});
  return {buffer,envelope:voiceEnvelope(buffer)};
 }catch(_){return null}
}
const MEDIA_LIFETIME_MS=24*60*60*1000;
const mediaExpiry=d=>Number.isSafeInteger(d?.updatedAt)&&d.updatedAt>0?d.updatedAt+MEDIA_LIFETIME_MS:0;
const mediaExpired=(d,now=Date.now())=>mediaExpiry(d)<=now;
function visibleMediaData(id,d,now=Date.now()){
 const valid=id==='photo'?/^data:image\/(jpeg|png|webp);base64,/:/^data:audio\/(webm|ogg|mp4|mpeg|wav|x-m4a|aac)(?:;[^,]*)?;base64,/;
 return typeof d?.url==='string'&&valid.test(d.url)&&d.url.length<900000&&!mediaExpired(d,now)?d:null;
}
// Read again inside a transaction: an old expiration must never delete a newer send.
async function deleteExpiredMedia(db,doc,expected,canDelete,now=()=>Date.now()){
 return db.runTransaction(async tx=>{
  const snap=await tx.get(doc),current=snap.exists?snap.data():null;
  if(!canDelete()||!current||current.updatedAt!==expected.updatedAt||current.url!==expected.url||!mediaExpired(current,now()))return false;
  tx.delete(doc);return true;
 });
}
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'});
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body?.classList.contains('profile-reduce-motion');
const button=(text,fn,cls='emma-action')=>{const b=node('button',cls,text);b.type='button';b.onclick=fn;return b;};
function makeIcon(name){
 const paths={mood:'<circle cx="12" cy="12" r="9"/><path d="M8 14c1.8 2.7 6.2 2.7 8 0M9 10h.01M15 10h.01"/>',camera:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="m8 6 1.5-2h5L16 6"/><circle cx="12" cy="13" r="3"/>',list:'<path d="m4 7 2 2 3-4m-5 9 2 2 3-4M12 7h8m-8 7h8m-8 6h8"/>',mic:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-3 0h6"/>',heart:'<path d="M20.8 8.6c0 4.2-8.8 9.7-8.8 9.7s-8.8-5.5-8.8-9.7a4.6 4.6 0 0 1 8.8-1.9 4.6 4.6 0 0 1 8.8 1.9z"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',flip:'<path d="M4 13a8 8 0 0 0 14 5l2-2M20 11A8 8 0 0 0 6 6L4 8M4 3v5h5m6 8h5v5"/>',play:'<path d="m9 5 11 7-11 7z"/>',pause:'<path d="M9 5v14m6-14v14"/>',volume:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',garden:'<path d="M5 15h14l-2 6H7l-2-6ZM12 15V8m0 4c-5 0-7-3-7-7 5 0 7 3 7 7Zm0-3c0-4 3-6 7-6 0 4-2 6-7 6Z"/>',film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16m10-16v16M3 9h4m-4 6h4m10-6h4m-4 6h4M7 12h10"/>',kitchen:'<path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18M19 3c-3 3-4 6-4 10h4m0-10v18"/>',roulette:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>'};
 const t=document.createElement('template');t.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.heart)+'</svg>';return t.content.firstElementChild;
}
// Explicit rows: a full-width row is [id], a compact row is [left,right].
 // A null cell is intentional and never auto-compacted into another row.
function appendHomeWidget(rows,id,isCompact){
 if(!isCompact(id)){rows.push([id]);return;}
 const last=rows.at(-1),empty=last?.length===2?last.indexOf(null):-1;
 if(empty>=0)last[empty]=id;else rows.push([id,null]);
}
function normalizeHomeRows(order,hidden,saved,isCompact){
 const available=new Set(order.filter(id=>!hidden.includes(id))),seen=new Set(),rows=[];
 const take=(id,small)=>{if(!available.has(id)||seen.has(id)||isCompact(id)!==small)return null;seen.add(id);return id;};
 if(Array.isArray(saved))for(const row of saved){
  if(!Array.isArray(row))continue;
  if(row.length===1){const id=take(row[0],false);if(id)rows.push([id]);}
  else if(row.length===2){const left=take(row[0],true),right=take(row[1],true);if(left||right)rows.push([left,right]);}
 }
 for(const id of order)if(available.has(id)&&!seen.has(id)){appendHomeWidget(rows,id,isCompact);seen.add(id);}
 return rows;
}
function relocateHomeWidget(rows,id,target,isCompact){
 const from=rows.findIndex(row=>row.includes(id));if(from<0||!target)return rows;
 const copy=rows.map(row=>row.slice()),col=copy[from].indexOf(id),small=isCompact(id);
 if(target.kind==='slot'){
  const dest=copy[target.row];if(!small||dest?.length!==2||![0,1].includes(target.col))return rows;
  if(dest[target.col]===id||from===target.row&&dest.filter(Boolean).length===1)return rows;
  // A centered solo card can be joined from either side without displacing it to another row.
  if(from!==target.row&&dest.filter(Boolean).length===1){
   const existing=dest.find(Boolean);copy[from][col]=null;dest[1-target.col]=existing;dest[target.col]=id;
  }else{
   const displaced=dest[target.col];copy[from][col]=displaced;dest[target.col]=id;
  }
 }else if(target.kind==='insert'){
  const index=Math.max(0,Math.min(copy.length,target.row));
  copy[from][col]=null;
  copy.splice(index,0,small?(target.col===1?[null,id]:[id,null]):[id]);
 }else return rows;
 return copy.filter(row=>row.some(Boolean));
}
function homeDropTarget(rows,rects,id,small,x,y,gridLeft,gridWidth){
 const col=x>=gridLeft+gridWidth/2?1:0;
 for(let i=0;i<rows.length;i++){
  const r=rects[i];if(!r)continue;
  if(y<r.top)return {kind:'insert',row:i,col};
  if(y>r.bottom)continue;
  const height=r.bottom-r.top,edge=Math.min(24,height*.16);
  if(small&&rows[i].length===2){
   if(y<r.top+edge)return {kind:'insert',row:i,col};
   if(y>r.bottom-edge)return {kind:'insert',row:i+1,col};
   return {kind:'slot',row:i,col};
  }
  if(rows[i].includes(id))return null;
  return {kind:'insert',row:i+(y>(r.top+r.bottom)/2?1:0),col};
 }
 return {kind:'insert',row:rows.length,col};
}
function start(){
 const page=$('appPage0'),ann=$('anniversaryBtn');if(!page||!ann||$('emmaHomeGrid'))return;
 const defs=[['thoughts','Pensieri','♡','Le vostre nuvolette',page.querySelector('.couple-stage-wrap')],['spark','Daily Spark','✦','La domanda del giorno',$('dailySparkSection')],['notes','Note e promemoria','▤','I vostri pensieri e impegni',$('notesSparkSection')],['widgets','Live Distance e Canvas','⌖','I widget originali',$('widgetsHomeSection')]];
 if(defs.some(d=>!d[4]||d[4].parentNode!==page))return;
 const grid=node('div');grid.id='emmaHomeGrid';defs[0][4].before(grid);
 const edit=button('',()=>{load();mode(!editing)},'liquid-glass-surface');edit.id='emmaHomeEdit';ann.after(edit);
 const previews={}, labels={}, data={}, statuses={},docErrors={};let homeVoicePlayer=null,homeVoiceData=null,playingVoice=null,voiceContext=null;let active='',userRole='',cloudKey='',unsubs=[],editing=false,drag=null,layoutKey='',state,cloudStatus='Connessione in corso…',rec=null,camera=null,landing=null;
 const specs=[['mood','Mood Together','mood','Come vi sentite oggi'],['photo','Photo Drop','camera','Uno scatto per l’altro'],['wishlist','Our Wishlist','list','I vostri desideri'],['voice','Voice Love','mic','Un vocale per l’altro'],['garden','Our Garden','garden','Il vostro giardino'],['date','Cosa facciamo?','heart','Cosa vuoi fare?'],['kitchen','Our Kitchen','kitchen','Le vostre ricette'],['film','Our Film','film','Il vostro cinema']];
 const optionalIds=specs.map(d=>d[0]);
 for(const [id,title,icon,desc] of specs){
   const card=node('section','emma-square emma-square-'+id+' liquid-glass-surface');card.dataset.widget=id;
   const main=button('',()=>openWidget(id),'emma-square-main');
   const head=node('div','emma-square-head'),ico=node('span','emma-square-icon'),heading=node('strong','',title),preview=node('div','emma-square-preview'),label=node('small','emma-square-label',desc);
   ico.append(makeIcon(icon));head.append(ico,heading);main.append(head,preview,label);card.append(main);if(id==='voice'){homeVoicePlayer=node('div','emma-voice-home-player');homeVoicePlayer.hidden=true;card.append(homeVoicePlayer)}previews[id]=preview;labels[id]=label;defs.push([id,title,icon,desc,card]);
 }
 const ids=defs.map(d=>d[0]),by=id=>defs.find(d=>d[0]===id)[4],isCompact=id=>optionalIds.includes(id),defaults=()=>({order:ids.slice(),hidden:optionalIds.slice(),rows:normalizeHomeRows(ids,optionalIds,null,isCompact)});
 const add=button('+ Aggiungi widget',()=>{if(drag)endDrag();renderCatalog();openModal(catalog,add)},'');add.id='emmaAddWidget';add.hidden=true;
 function makeModal(id,title){
   const modal=node('div','emma-modal');modal.id=id;modal.hidden=true;
   const sheet=node('section','emma-sheet');sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label',title);
   const m={modal,sheet,heading:null,body:null,close:null,timer:0,opened:false,gesture:null};
   const header=node('div','emma-sheet-header'),handle=button('',()=>{if(m.suppressHandleClick){m.suppressHandleClick=false;return;}closeModal(m)},'emma-sheet-handle');handle.setAttribute('aria-label','Scorri verso il basso o tocca per chiudere');handle.append(node('span'));
   const titleRow=node('div','emma-sheet-title-row'),heading=node('h2','',title),close=button('',()=>closeModal(m),'emma-sheet-close');close.append(makeIcon('close'));close.setAttribute('aria-label','Chiudi');
   const body=node('div','emma-sheet-body');titleRow.append(heading,close);header.append(handle,titleRow);sheet.append(header,body);modal.append(sheet);Object.assign(m,{heading,body,close});
   modal.addEventListener('click',e=>{if(e.target===modal)closeModal(m)});
   modal.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeModal(m)}if(e.key==='Tab'){const f=[...sheet.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),audio[controls]')].filter(x=>!x.hidden&&x.getClientRects().length);if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus()}}});
   handle.addEventListener('pointerdown',e=>{if(!m.opened||e.button!==0)return;m.suppressHandleClick=false;m.gesture={pointer:e.pointerId,y:e.clientY,t:performance.now(),delta:0};handle.setPointerCapture?.(e.pointerId)});
   handle.addEventListener('pointermove',e=>{const g=m.gesture;if(!g||g.pointer!==e.pointerId)return;g.delta=Math.max(0,e.clientY-g.y);if(g.delta>3){e.preventDefault();sheet.style.transition='none';sheet.style.transform=`translate3d(0,${g.delta}px,0)`;modal.style.backgroundColor=`rgba(35,15,30,${.46*(1-Math.min(.85,g.delta/350))})`}});
   const finish=e=>{const g=m.gesture;if(!g||g.pointer!==e.pointerId)return;m.gesture=null;m.suppressHandleClick=g.delta>7;const dismiss=e.type!=='pointercancel'&&(g.delta>75||(g.delta>26&&g.delta/Math.max(1,performance.now()-g.t)>.5));if(dismiss)closeModal(m);else{sheet.style.transition='';sheet.style.transform='';modal.style.backgroundColor=''}};
   handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',finish);document.body.append(modal);return m;
 }
 const catalog=makeModal('emmaWidgetCatalog','Aggiungi alla Home'),detail=makeModal('emmaWidgetDetail','Widget');
 function openModal(m,trigger){clearTimeout(m.timer);m.trigger=trigger;m.opened=true;m.sheet.inert=false;m.modal.hidden=false;m.sheet.style.transform='';m.sheet.style.transition='';m.modal.style.backgroundColor='';m.sheet.getBoundingClientRect();requestAnimationFrame(()=>{if(!m.opened)return;m.modal.classList.add('is-open');m.close.focus({preventScroll:true})});}
 function closeModal(m,onClosed){if(!m?.modal||!m.opened)return;m.opened=false;m.sheet.inert=true;m.gesture=null;if(m===detail){extra.close();kitchen.close();film.close();cancelCamera();cancelRecording();for(const audio of m.body.querySelectorAll('audio'))pauseVoice(audio);active='';}m.sheet.style.transition='';m.sheet.style.transform='';m.modal.style.backgroundColor='';m.modal.classList.remove('is-open');clearTimeout(m.timer);m.timer=setTimeout(()=>{if(!m.opened){m.modal.hidden=true;if(m===detail)releaseMedia(m.body);if(onClosed)onClosed();else m.trigger?.focus({preventScroll:true})}},motion()?(onClosed?370:330):0);}

 function snapshotRects(){const r=new Map();for(const id of ids){const el=by(id);if(el.getClientRects().length){r.set(id,el.getBoundingClientRect());if(!el.dataset.removing)el.getAnimations().forEach(a=>a.cancel())}}return r;}
 function animateLayout(prev,skipId){if(!prev||!motion())return;for(const id of ids){const el=by(id);if(id===skipId||!el.getClientRects().length||drag?.id===id||el.dataset.removing)continue;const r=el.getBoundingClientRect(),old=prev.get(id);if(old){const x=old.left-r.left,y=old.top-r.top;if(Math.abs(x)+Math.abs(y)>1)el.animate([{transform:`translate3d(${x}px,${y}px,0)`},{transform:'none'}],{duration:380,easing:'cubic-bezier(.16,1,.3,1)'});}else el.animate([{opacity:0,transform:'scale(.84) translateY(12px)'},{opacity:1,transform:'none'}],{duration:400,easing:'cubic-bezier(.16,1,.3,1)'});}}
 function apply(animate=false,layout=state,skipId){
   const prev=animate&&motion()?snapshotRects():null;
   layout.rows=normalizeHomeRows(layout.order,layout.hidden,layout.rows,isCompact);
   const visible=layout.rows.flat().filter(Boolean);layout.order=[...visible,...layout.order.filter(id=>!visible.includes(id))];
   let anchor=null;for(const id of layout.order){const el=by(id);if((anchor?anchor.nextElementSibling:grid.firstElementChild)!==el)grid.insertBefore(el,anchor?anchor.nextElementSibling:grid.firstElementChild);el.classList.toggle('emma-layout-hidden',layout.hidden.includes(id));anchor=el;}
   layout.rows.forEach((row,i)=>{
     const solo=row.length===2&&row.filter(Boolean).length===1;
     row.forEach((id,col)=>{
       if(!id)return;const el=by(id);
       el.classList.toggle('emma-square-solo',solo);
       el.style.gridRow=String(i+1);el.style.gridColumn=row.length===1||solo?'1 / -1':String(col+1);
     });
   });
   add.style.gridRow=String(layout.rows.length+1);if(grid.lastElementChild!==add)grid.append(add);animateLayout(prev,skipId);
 }
 function persist(){try{localStorage.setItem(layoutKey,JSON.stringify(state))}catch(_){}if(catalog.opened)renderCatalog();}
 function load(){const role=window.LoveAuth?.role||'',key='emma.home.layout.v2.'+role;if(key===layoutKey)return;layoutKey=key;state=defaults();try{const current=localStorage.getItem(key),old=JSON.parse(current||localStorage.getItem('emma.home.layout.v1.'+role)||'null');if(old&&Array.isArray(old.order)&&Array.isArray(old.hidden)){state.order=[...new Set(old.order.filter(x=>ids.includes(x)).concat(ids))];state.hidden=[...new Set(old.hidden.filter(x=>ids.includes(x)).concat(optionalIds.filter(id=>!current||!old.order.includes(id))))];}state.rows=normalizeHomeRows(state.order,state.hidden,old?.rows,isCompact);if(!current||!Array.isArray(old?.rows))localStorage.setItem(key,JSON.stringify(state));}catch(_){}apply();}
 function moveTo(id,target){
   const rows=relocateHomeWidget(state.rows,id,target,isCompact);
   if(JSON.stringify(rows)===JSON.stringify(state.rows))return false;
   state.rows=rows;apply(true);persist();return true;
 }
 function moveByKey(id,key){
   if(drag)endDrag();
   const row=state.rows.findIndex(r=>r.includes(id));if(row<0)return;
   const small=isCompact(id),col=state.rows[row].indexOf(id);
   if(small&&(key==='ArrowLeft'||key==='ArrowRight')){moveTo(id,{kind:'slot',row,col:key==='ArrowLeft'?0:1});return;}
   const up=key==='ArrowUp'||key==='ArrowLeft',other=row+(up?-1:1);if(other<0||other>=state.rows.length)return;
   if(small&&state.rows[other].length===2)moveTo(id,{kind:'slot',row:other,col});
   else moveTo(id,{kind:'insert',row:up?other:other+1,col});
 }
 function remove(id){if(drag)endDrag();const el=by(id);if(state.hidden.includes(id)||el.dataset.removing)return;finishLanding();el.dataset.removing='1';const commit=()=>{delete el.dataset.removing;state.hidden=[...new Set([...state.hidden,id])];apply(true);persist();};if(motion()){const a=el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(.82) translateY(8px)'}],{duration:220,easing:'cubic-bezier(.4,0,.8,.2)',fill:'forwards'});a.onfinish=()=>{commit();a.cancel()};a.oncancel=()=>{if(el.dataset.removing)commit()};}else commit();}
 function mode(on){if(!on)endDrag();const prev=state&&motion()?snapshotRects():null;editing=on;page.classList.toggle('emma-layout-editing',on);edit.setAttribute('aria-pressed',String(on));edit.setAttribute('aria-label',on?'Fine modifica':'Personalizza Home');edit.innerHTML=on?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 12 4 4L19 6"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m4 20 4-1 12-12-3-3L5 16z"/></svg>';grid.querySelectorAll('[data-emma-layout-control]').forEach(x=>x.hidden=!on);add.hidden=!on;animateLayout(prev);if(!on)closeModal(catalog);}
 for(const d of defs){const [id,title,,,el]=d;el.classList.add('emma-layout-block');const minus=button('−',e=>{e.stopPropagation();remove(id)},'emma-layout-tool emma-layout-remove'),grip=button('⠿',()=>{},'emma-layout-tool emma-layout-grip');for(const b of [minus,grip]){b.hidden=true;b.dataset.emmaLayoutControl='1';el.append(b)}minus.setAttribute('aria-label','Nascondi '+title);grip.setAttribute('aria-label','Sposta '+title+' con le frecce o trascina');grip.onkeydown=e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();moveByKey(id,e.key);grip.focus()};grip.onpointerdown=e=>beginDrag(e,id);}
 function finishLanding(){if(!landing)return;const l=landing;landing=null;l.proxy.remove();l.el.classList.remove('emma-layout-dragging');l.animation?.cancel();}
 function beginDrag(e,id){if(!editing||drag||e.button!==0||ids.some(key=>by(key).dataset.removing))return;e.preventDefault();e.stopPropagation();finishLanding();const el=by(id);el.getAnimations().forEach(a=>a.cancel());const r=el.getBoundingClientRect();const proxy=el.cloneNode(true);proxy.removeAttribute('id');proxy.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));proxy.setAttribute('aria-hidden','true');proxy.inert=true;proxy.classList.add('emma-drag-proxy');proxy.style.width=r.width+'px';proxy.style.height=r.height+'px';proxy.style.transform=`translate3d(${r.left}px,${r.top}px,0)`;
   const sourceCanvases=el.querySelectorAll('canvas');proxy.querySelectorAll('canvas').forEach((c,i)=>{try{c.getContext('2d').drawImage(sourceCanvases[i],0,0)}catch(_){}});document.body.append(proxy);el.classList.add('emma-layout-dragging');drag={id,pointer:e.pointerId,x:e.clientX,y:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,w:r.width,h:r.height,proxy,last:-Infinity,frame:0,
     base:{order:state.order.slice(),hidden:state.hidden.slice(),rows:state.rows.map(row=>row.slice())},baseHeight:grid.getBoundingClientRect().height,
     rects:state.rows.map(row=>{
       const items=row.filter(Boolean).map(by).filter(item=>item.offsetHeight>0);
       return items.length?{top:Math.min(...items.map(item=>item.offsetTop)),bottom:Math.max(...items.map(item=>item.offsetTop+item.offsetHeight))}:null;
     }),preview:null,shown:JSON.stringify(state.rows),overflowAnchor:grid.style.overflowAnchor};grid.style.overflowAnchor='none';try{page.setPointerCapture(e.pointerId)}catch(_){}drag.frame=requestAnimationFrame(dragFrame);}
 function dragMove(e){if(!drag||e.pointerId!==drag.pointer)return;e.preventDefault();drag.x=e.clientX;drag.y=e.clientY;}
 function dragFrame(t){const d=drag;if(!d)return;d.proxy.style.transform=`translate3d(${d.x-d.dx}px,${d.y-d.dy}px,0)`;const r=page.getBoundingClientRect(),top=r.top+78,bottom=r.bottom-100;let delta=0;if(d.y<top)delta=-Math.min(18,(top-d.y)*.25);else if(d.y>bottom)delta=Math.min(18,(d.y-bottom)*.25);if(delta)page.scrollBy(0,delta);reorderDrag(t);if(drag===d)d.frame=requestAnimationFrame(dragFrame);}
 function reorderDrag(t,force=false){
   const d=drag;if(!d||!force&&t-d.last<110)return;
   const cx=d.x-d.dx+d.w/2,cy=d.y-d.dy+d.h/2,g=grid.getBoundingClientRect(),p=page.getBoundingClientRect();
   // Hit-test the original rows, not their animated positions. This prevents a
   // temporary move from becoming the starting point of the next hover.
   const rects=d.rects.map(r=>r&&({top:g.top+r.top,bottom:g.top+r.bottom}));
   const inside=d.x>=g.left-20&&d.x<=g.right+20&&d.y>=p.top-12&&d.y<=p.bottom+12&&d.y>=g.top-24&&d.y<=g.top+d.baseHeight+24;
   const target=inside?homeDropTarget(d.base.rows,rects,d.id,isCompact(d.id),cx,cy,g.left,g.width):null;
   const rows=relocateHomeWidget(d.base.rows,d.id,target,isCompact),signature=JSON.stringify(rows);
   if(signature===d.shown)return;
   d.last=t;d.shown=signature;
   d.preview=signature===JSON.stringify(d.base.rows)?null:{order:d.base.order.slice(),hidden:d.base.hidden.slice(),rows:rows.map(row=>row.slice())};
   // Render a draft only; the saved state stays untouched until pointerup.
   apply(true,d.preview||{order:d.base.order.slice(),hidden:d.base.hidden.slice(),rows:d.base.rows.map(row=>row.slice())});
 }
 function endDrag(e){
   if(!drag||e&&e.pointerId!==drag.pointer)return;
   const d=drag,drop=e?.type==='pointerup';
   if(drop){
     d.x=e.clientX;d.y=e.clientY;d.proxy.style.transform=`translate3d(${d.x-d.dx}px,${d.y-d.dy}px,0)`;
     reorderDrag(performance.now(),true);
   }
   if(drop&&d.preview){state=d.preview;persist();}
   else if(d.preview){apply(true,state);}
   drag=null;grid.style.overflowAnchor=d.overflowAnchor||'';cancelAnimationFrame(d.frame);
   try{if(page.hasPointerCapture(d.pointer))page.releasePointerCapture(d.pointer)}catch(_){}
   const el=by(d.id);el.getAnimations().forEach(a=>a.cancel());const r=el.getBoundingClientRect(),current=d.proxy.getBoundingClientRect();
   d.proxy.style.transform=`translate3d(${r.left}px,${r.top}px,0)`;
   if(motion()&&r.width){
     const a=d.proxy.animate([{transform:`translate3d(${current.left}px,${current.top}px,0)`,opacity:1},{transform:`translate3d(${r.left}px,${r.top}px,0)`,opacity:.9}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)'});
     landing={proxy:d.proxy,el,animation:a};a.onfinish=()=>finishLanding();
   }else{d.proxy.remove();el.classList.remove('emma-layout-dragging')}
 }
 window.addEventListener('pointermove',dragMove,{passive:false});window.addEventListener('pointerup',endDrag);window.addEventListener('pointercancel',endDrag);window.addEventListener('blur',()=>endDrag());page.addEventListener('lostpointercapture',endDrag);window.addEventListener('keydown',e=>{if(drag&&e.key==='Escape'){e.preventDefault();endDrag();}});

 function addWidget(id){
   if(!catalog.opened||!state.hidden.includes(id))return;
   const layout=state;
   closeModal(catalog,()=>{
     if(state!==layout||!state.hidden.includes(id))return;
     state.hidden=state.hidden.filter(x=>x!==id);
     apply(true,state,id);persist();
     const el=by(id),r=el.getBoundingClientRect(),p=page.getBoundingClientRect(),animated=motion();
     // Scroll only the Home container, not the surrounding iframe or app shell.
     page.scrollTo({top:page.scrollTop+r.top-p.top+(r.height-page.clientHeight)/2,behavior:animated?'smooth':'instant'});
     (editing?el.querySelector('.emma-layout-grip'):el.querySelector('.emma-square-main'))?.focus({preventScroll:true});
     if(animated)el.animate([
       {opacity:0,transform:'translateY(16px) scale(.86)'},
       {opacity:1,transform:'translateY(-2px) scale(1.025)',offset:.72},
       {opacity:1,transform:'none'}
     ],{duration:570,easing:'cubic-bezier(.16,1,.3,1)'});
   });
 }
 function renderCatalog(){catalog.body.replaceChildren();for(const available of [true,false]){catalog.body.append(node('h3','',available?'Disponibili':'Già nella Home'));const items=defs.filter(d=>state.hidden.includes(d[0])===available);if(!items.length)catalog.body.append(node('p','','Nessun widget'));for(const d of items){const row=node('div','emma-catalog-row'),icon=node('span','emma-catalog-icon'),copy=node('div','emma-catalog-copy'),title=node('strong','',d[1]),sub=node('small','',d[3]),btn=button(available?'+':'✓',()=>addWidget(d[0]),'emma-catalog-action');btn.disabled=!available;btn.setAttribute('aria-label','Aggiungi '+d[1]);if(optionalIds.includes(d[0])){icon.dataset.widget=d[0];icon.append(makeIcon(d[2]))}else icon.textContent=d[2];copy.append(title,sub);row.append(icon,copy,btn);catalog.body.append(row)}}catalog.body.append(button('Ripristina disposizione originale',()=>{state=defaults();apply(true);persist()},'emma-action emma-secondary'));}
 // Use the existing authenticated couple database. Each media sender has a separate bounded document.
 function role(){const a=window.LoveAuth,u=a?.auth?.currentUser,r=a?.role;return roles.includes(r)&&u&&!u.isAnonymous&&a.uidByRole?.[r]===u.uid?r:'';}
 function ref(id){return window.LoveAuth.db.collection('emmaPrivateWidgets').doc(id==='garden'?'emmaWidget_v2_garden':'emmaWidget_v1_'+id)}
 const docIds=['mood_Emma','mood_Andrea','photo_Emma','photo_Andrea','voice_Emma','voice_Andrea','wishlist','garden','dateRound'];
 const extra=window.EmmaExtraWidgets.create({node,button,motion,role,ref,write,changeWish,setStatus,getData:id=>data[id],active:()=>active,renderDetail:()=>renderDetailData(),docError:id=>docErrors[id]||''});
 const kitchen=window.EmmaKitchen.create({node,button,motion,role,write,setStatus,active:()=>active});
 const film=window.EmmaFilm.create({node,button,motion,role,write,setStatus,active:()=>active});
 const mediaIds=docIds.filter(id=>/^(photo|voice)_/.test(id));
 let expiryTimer=0,visibleMediaKeys=new Set();
 const cleanupAttempts=new Map();
 function cleanupExpiredOwned(now=Date.now()){
   const owner=role();if(!owner||owner!==userRole)return;
   for(const kind of ['photo','voice']){
     const key=kind+'_'+owner,d=data[key];
     if(!d?.url||!mediaExpiry(d)||!mediaExpired(d,now))continue;
     const last=cleanupAttempts.get(key);
     if(last?.pending||(last?.stamp===d.updatedAt&&now-last.at<60000))continue;
     const attempt={stamp:d.updatedAt,at:now,pending:true};cleanupAttempts.set(key,attempt);
     deleteExpiredMedia(window.LoveAuth.db,ref(key),d,()=>role()===owner&&cloudKey===userRoleKey(owner))
       .catch(()=>{}).finally(()=>{attempt.pending=false});
   }
 }
 function userRoleKey(r){return window.LoveAuth?.auth?.currentUser?.uid+':'+r;}
 function refreshMediaExpiration(alreadyRendered=false,changed){
   clearTimeout(expiryTimer);expiryTimer=0;
   const now=Date.now(),next=new Set(mediaIds.filter(key=>visibleMediaData(key.split('_')[0],data[key],now)));
   const expired=[...visibleMediaKeys].filter(key=>!next.has(key));
   visibleMediaKeys=next;
   if(expired.length){
     // Stop playback and release the old media even if the sheet is closing.
     for(const entry of detail.body.querySelectorAll('[data-media-key]')){
       if(expired.includes(entry.dataset.mediaKey)){
         releaseMedia(entry);entry.replaceChildren(node('p','','Invio scaduto'));
       }
     }
     if(!alreadyRendered)renderPreviews();
     if(active&&expired.some(key=>key.startsWith(active+'_'))&&(!alreadyRendered||changed&&!changed.startsWith(active)))renderDetailData();
   }
   const deadlines=[...next].map(key=>mediaExpiry(data[key]));
   if(deadlines.length)expiryTimer=setTimeout(()=>refreshMediaExpiration(),Math.max(1,Math.min(...deadlines)-now));
   cleanupExpiredOwned(now);
 }
 function releaseMedia(container){
   for(const audio of container.querySelectorAll('audio')){audio.emmaStopProgress?.();pauseVoice(audio);if(playingVoice===audio)playingVoice=null;audio.removeAttribute('src');audio.load();}
   for(const img of container.querySelectorAll('img'))img.removeAttribute('src');
 }
 function connect(){const r=role(),key=r?(window.LoveAuth.auth.currentUser.uid+':'+r):'';if(key===cloudKey)return;if(active)closeModal(detail);cloudKey=key;userRole=r;kitchen.connect(key);film.connect(key);cleanupAttempts.clear();for(const id of Object.keys(statuses))delete statuses[id];for(const id of Object.keys(docErrors))delete docErrors[id];unsubs.forEach(u=>u());unsubs=[];for(const id of docIds)delete data[id];cloudStatus=r?'Connessione in corso…':'Accedi per sincronizzare i widget.';if(!r){cancelCamera();cancelRecording();if(active)closeModal(detail);update();return;}for(const id of docIds){try{const unsub=ref(id).onSnapshot({includeMetadataChanges:id==='dateRound'},s=>{if(cloudKey!==key)return;if(id==='dateRound'&&(s.metadata.hasPendingWrites||s.metadata.fromCache))return;data[id]=s.exists?s.data({serverTimestamps:'estimate'}):{};delete docErrors[id];cloudStatus='';update(id)},err=>{if(cloudKey!==key)return;const msg=err?.code==='permission-denied'?'Attiva le nuove regole Firebase per sincronizzare questo widget.':'Sincronizzazione non disponibile. Riprova tra poco.';if(id==='garden'||id==='dateRound')docErrors[id]=msg;else cloudStatus=msg;update(id)});unsubs.push(unsub)}catch(_){cloudStatus='Firebase non disponibile.'}}update();}
 function setStatus(id,msg,error=false){statuses[id]={msg,error};if(active===id){const el=$('emmaWidgetStatus');if(el){el.textContent=msg;el.classList.toggle('emma-widget-error',error)}}}
 function requireRole(){const r=role();if(!r)throw Error('Accedi prima di usare il widget.');return r;}
 async function write(id,fn){setStatus(id,'Salvataggio…');try{await fn(requireRole());setStatus(id,'Salvato e sincronizzato.');return true;}catch(e){setStatus(id,e.code==='permission-denied'?'Widget non ancora abilitato su Firebase. Verifica le regole di accesso.':(e.message||'Errore di sincronizzazione.'),true);return false;}}
 function getMood(r){const d=data['mood_'+r];return d?.day===today()?moodValue(d.mood):null;}
 function wishes(){return Array.isArray(data.wishlist?.items)?data.wishlist.items.filter(x=>x&&typeof x.id==='string'&&typeof x.text==='string'):[];}
 function other(){return roles.find(r=>r!==userRole)||'Emma';}
 function media(id,r){return visibleMediaData(id,data[id+'_'+r]);}
 function update(changed){renderPreviews();if(active&&(!changed||changed.startsWith(active))){renderDetailData();if(!statuses[active]){const el=$('emmaWidgetStatus');if(el)el.textContent=docErrors[active]||cloudStatus;}}refreshMediaExpiration(true,changed);}
 function wave(activeSound=false){const wave=node('div','emma-waveform'+(activeSound?' has-sound':''));for(const h of [15,30,48,25,66,92,55,34,72,48,21,35,13]){const bar=node('span');bar.style.setProperty('--level',h+'%');wave.append(bar)}return wave;}
 // The shared output context is unlocked only by a real play gesture.
 function getVoiceContext(){try{const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return null;if(!voiceContext||voiceContext.state==='closed')voiceContext=new Context({latencyHint:'interactive'});return voiceContext}catch(_){return null}}
 function pauseVoice(audio){if(audio?.emmaPause)audio.emmaPause();else audio?.pause()}
 function createVoicePlayer(src,{compact=false,durationMs=0}={}){
  const box=node('div','emma-voice-player'+(compact?' compact':'')),audio=node('audio','emma-voice-source'),source=voiceMediaSource(src);audio.preload='auto';audio.setAttribute('aria-hidden','true');audio.tabIndex=-1;
  let frame=null,running=false,decoded=null,envelope=null,disposed=false,analysisStarted=false,bufferMode=false,bufferSource=null,gain=null,offset=0,anchor=0,rate=1,muted=false,context=null;
  const duration=()=>decoded?.duration||((Number.isFinite(audio.duration)&&audio.duration>0)?audio.duration:durationMs>0?durationMs/1000:0);
  const position=()=>bufferMode?Math.min(duration(),Math.max(0,offset+(bufferSource?(context.currentTime-anchor)*rate:0))):(Number.isFinite(audio.currentTime)?Math.max(0,audio.currentTime):0);
  const isPlaying=()=>bufferMode?!!bufferSource:audio.paused===false&&!audio.ended;
  function detachBuffer(){const old=bufferSource;bufferSource=null;if(old){old.onended=null;try{old.stop()}catch(_){}try{old.disconnect()}catch(_){}}if(gain){try{gain.disconnect()}catch(_){}gain=null}}
  function pausePlayback(){if(bufferMode){offset=position();detachBuffer();stopProgress();sync()}else audio.pause()}
  audio.emmaPause=pausePlayback;
  function startBuffer(at){
   offset=Math.max(0,Math.min(duration(),at));if(offset>=duration())offset=0;
   const node=context.createBufferSource(),volume=context.createGain();node.buffer=decoded;node.playbackRate.value=rate;volume.gain.value=muted?0:1;node.connect(volume);volume.connect(context.destination);
   bufferSource=node;gain=volume;anchor=context.currentTime;node.onended=()=>{if(bufferSource!==node)return;offset=duration();detachBuffer();stopProgress();sync()};
   try{node.start(0,offset)}catch(e){detachBuffer();throw e}sync();startProgress();
  }
  const play=button('',async()=>{
   if(disposed)return;if(isPlaying()){pausePlayback();return}
   if(playingVoice&&playingVoice!==audio)pauseVoice(playingVoice);playingVoice=audio;error.hidden=true;
   // Do not wait for decode on a very early tap; the native preloaded media
   // remains available. Once decoded, start directly from memory.
   const prepared=decoded&&getVoiceContext();
   if(prepared){const at=position();context=prepared;bufferMode=true;let scheduled=null,wake=null;
    try{wake=context.state==='running'?Promise.resolve():context.resume();startBuffer(at);scheduled=bufferSource;await wake;return}
    catch(_){wake?.catch(()=>{});if(disposed||playingVoice!==audio||!bufferMode||(scheduled&&bufferSource!==scheduled))return;detachBuffer();bufferMode=false;try{audio.currentTime=at}catch(_){}stopProgress();sync()}
   }
   try{await audio.play()}catch(_){error.hidden=false}
  },'emma-voice-play');
  play.addEventListener('pointerdown',()=>{if(!decoded||isPlaying())return;const c=getVoiceContext();if(c&&c.state!=='running')try{c.resume()?.catch(()=>{})}catch(_){}});
  const track=node('div','emma-voice-track'),seek=node('input','emma-voice-seek'),times=node('div','emma-voice-times'),elapsed=node('span','','0:00'),total=node('span','','—:—'),bars=wave(true);bars.classList.add('emma-voice-reactive');bars.setAttribute('aria-hidden','true');seek.type='range';seek.min='0';seek.max='1';seek.step='any';seek.value='0';seek.setAttribute('aria-label','Posizione del vocale');seek.disabled=true;times.append(elapsed,total);track.append(bars,seek,times);box.append(audio,play,track);
  const error=node('small','emma-voice-player-error','Vocale non riproducibile');error.hidden=true;
  let volumeButton=null,speedButton=null;const speeds=[.75,1,1.25,1.5,2];
  if(!compact){const extras=node('div','emma-voice-extras');volumeButton=button('',()=>{muted=!muted;audio.muted=muted;if(gain)gain.gain.value=muted?0:1;sync()},'emma-voice-utility');speedButton=button('1×',()=>{const at=position();rate=speeds[(speeds.indexOf(rate)+1)%speeds.length];if(bufferSource){offset=at;anchor=context.currentTime;bufferSource.playbackRate.value=rate}audio.playbackRate=rate;sync()},'emma-voice-utility');speedButton.setAttribute('aria-label','Velocità riproduzione');extras.append(volumeButton,speedButton);box.append(extras)}box.append(error);
  const waveBars=Array.from(bars.children);
  function paintWave(active){const time=position();for(let i=0;i<waveBars.length;i++){const amplitude=active?voiceWaveLevel(envelope,time,i,waveBars.length):0;waveBars[i].style.setProperty('--level',String(6+amplitude*94)+'%')}}
  function prepareWave(){if(analysisStarted||disposed)return;analysisStarted=true;
   decodeVoiceBuffer(source).then(result=>{if(disposed||!result)return;decoded=result.buffer;envelope=result.envelope;paintProgress();paintWave(running)});
  }
  paintWave(false);
  function paintProgress(){const d=duration(),t=position(),percentage=(d?Math.min(100,t/d*100):0)+'%';
   seek.disabled=!d;if(seek.max!==String(d||1))seek.max=String(d||1);seek.value=String(Math.min(t,d||1));seek.style.setProperty('--played',percentage);
   const elapsedText=voiceTime(t),totalText=d?voiceTime(Math.ceil(d)):'—:—';if(elapsed.textContent!==elapsedText)elapsed.textContent=elapsedText;if(total.textContent!==totalText)total.textContent=totalText;
  }
  function stopProgress(){running=false;if(frame!==null){cancelAnimationFrame(frame);frame=null}paintWave(false)}
  audio.emmaStopProgress=()=>{if(disposed)return;disposed=true;detachBuffer();decoded=null;envelope=null;stopProgress();if(source.owned)URL.revokeObjectURL(source.url)};
  function drawProgress(){frame=null;if(!running||!isPlaying()||box.isConnected===false){stopProgress();return}paintProgress();paintWave(true);frame=requestAnimationFrame(drawProgress)}
  function startProgress(){if(!disposed&&!running&&isPlaying()){running=true;frame=requestAnimationFrame(drawProgress)}}
  let wasPlaying=null;
  function sync(){const playing=isPlaying();
   if(playing!==wasPlaying){wasPlaying=playing;play.replaceChildren(makeIcon(playing?'pause':'play'));play.setAttribute('aria-label',playing?'Metti in pausa':'Riproduci vocale');box.classList.toggle('is-playing',playing)}
   paintProgress();
   if(volumeButton){volumeButton.replaceChildren(makeIcon(muted?'mute':'volume'));volumeButton.setAttribute('aria-label',muted?'Attiva audio':'Disattiva audio');volumeButton.setAttribute('aria-pressed',String(muted));speedButton.textContent=rate+'×'}
  }
  seek.oninput=()=>{try{const value=Number(seek.value);if(bufferMode){const resume=!!bufferSource;detachBuffer();offset=value;if(resume&&value<duration())startBuffer(value);else{stopProgress();sync()}}else audio.currentTime=value;paintProgress()}catch(_){}};
  for(const event of ['loadedmetadata','durationchange','timeupdate','seeking','seeked'])audio.addEventListener(event,()=>{if(!bufferMode)paintProgress()});
  for(const event of ['ratechange','volumechange'])audio.addEventListener(event,()=>{if(!bufferMode)sync()});
  for(const event of ['pause','ended','emptied','abort','waiting'])audio.addEventListener(event,()=>{if(!bufferMode){stopProgress();sync()}});
  audio.addEventListener('play',()=>{if(disposed||bufferMode){audio.pause();return}if(playingVoice&&playingVoice!==audio)pauseVoice(playingVoice);playingVoice=audio;error.hidden=true;sync();startProgress()});
  audio.addEventListener('playing',()=>{if(!bufferMode){sync();startProgress()}});
  audio.addEventListener('error',()=>{if(!bufferMode&&!decoded){stopProgress();error.hidden=false;sync()}});sync();
  // Decode as soon as the shared voice arrives, even if Safari ignores preload.
  prepareWave();audio.src=source.url;audio.load();return box;
 }

 function renderPreviews(){
   const m=previews.mood;m.replaceChildren();let answered=0;
   for(const r of roles){const mood=getMood(r),preview=moodPreview(mood?.[1]),cell=node('div','emma-mood-person'+(mood?' has-mood':'')),face=node('span','emma-mood-face',preview.emoji);
    if(mood){answered++;face.setAttribute('aria-label',mood[1]);face.title=mood[1]}else face.setAttribute('aria-label','In attesa');
    if(preview.more){const badge=node('span','emma-mood-more','+'+preview.more);badge.setAttribute('aria-hidden','true');face.append(badge)}
    cell.append(face,node('small','',r));m.append(cell)}
   labels.mood.textContent=answered===2?'I vostri umori':answered===1?'Manca un umore':'Come vi sentite oggi';
   const p=media('photo',other()),v=media('voice',other());previews.photo.replaceChildren();if(p){const img=node('img');img.src=p.url;img.alt='Foto ricevuta';previews.photo.append(img)}else{const empty=node('div','emma-photo-empty');empty.append(makeIcon('camera'));previews.photo.append(empty)}labels.photo.textContent=p?'Da '+other():'Scatta una foto';
   if(v){if(!homeVoiceData||homeVoiceData.updatedAt!==v.updatedAt||homeVoiceData.url!==v.url){releaseMedia(homeVoicePlayer);homeVoicePlayer.replaceChildren(createVoicePlayer(v.url,{compact:true,durationMs:v.durationMs||0}));homeVoiceData=v}homeVoicePlayer.hidden=false;previews.voice.replaceChildren();}else{if(homeVoiceData){releaseMedia(homeVoicePlayer);homeVoicePlayer.replaceChildren();homeVoiceData=null}homeVoicePlayer.hidden=true;previews.voice.replaceChildren(wave(false));}labels.voice.textContent=v?'Vocale da '+other():'Registra un vocale';
   const list=wishes(),done=list.filter(x=>x.done).length,progress=node('div','emma-wish-preview'),count=node('strong','',String(done)+' / '+list.length),track=node('div','emma-wish-track'),fill=node('span');fill.style.width=(list.length?done/list.length*100:0)+'%';track.append(fill);progress.append(count,track);previews.wishlist.replaceChildren(progress);labels.wishlist.textContent=list.length?'Desideri realizzati':'Il vostro prossimo sogno';
   extra.renderPreview('garden',previews.garden,labels.garden);extra.renderPreview('date',previews.date,labels.date);kitchen.renderPreview(previews.kitchen,labels.kitchen);film.renderPreview(previews.film,labels.film);
 }

 function openWidget(id){if(editing)return;connect();active=id;detail.heading.textContent=defs.find(d=>d[0]===id)[1];detail.sheet.setAttribute('aria-label',detail.heading.textContent);buildDetail();openModal(detail,by(id).querySelector('button'));}
 function buildDetail(){const id=active,b=detail.body;b.replaceChildren();const desc=node('p','',({mood:'Scegli il tuo umore di oggi. Potrete vedere entrambi come state.',photo:'Scatta una foto al momento e condividila. L’ultimo scatto di ciascuno scompare per entrambi 24 ore dopo l’invio.',wishlist:'Aggiungete desideri e spuntateli insieme quando si avverano.',voice:'Registra un messaggio di massimo 25 secondi. L’ultimo vocale di ciascuno scompare per entrambi 24 ore dopo l’invio.',garden:'Fate crescere il vostro piccolo giardino insieme.',date:''})[id]);if(desc.textContent)b.append(desc);if(id==='mood'){
  const options=node('div','emma-moods');options.id='emmaMoodOptions';const choose=async value=>{if(await write(id,r=>ref('mood_'+r).set({mood:value,day:today(),updatedAt:Date.now()})))window.EmmaNotifications?.notify('mood')};for(const m of moods){const btn=button('',()=>choose(m[0]),'emma-mood-choice');btn.dataset.mood=m[0];btn.append(node('span','',m[1]),node('small','',m[2]));options.append(btn)}b.append(options);
  const custom=node('div','emma-mood-custom'),form=node('form','emma-mood-form'),input=node('input');input.type='text';input.id='emmaMoodEmoji';input.placeholder='😊  Scegli altre emoji';input.maxLength=128;input.setAttribute('aria-label','Le tue emoji');input.setAttribute('autocomplete','off');const send=button('Salva',()=>{});send.type='submit';form.append(input,send);custom.append(node('strong','','Le tue emoji'),form);form.onsubmit=e=>{e.preventDefault();const value=customMood(input.value);if(!value){setStatus(id,'Inserisci una o più emoji dalla tastiera.',true);return}send.disabled=true;choose(value).then(ok=>{if(ok)input.value=''}).finally(()=>send.disabled=false)};
  const palette=node('div','emma-mood-palette');for(const [title,emojis] of moodEmojiGroups){const group=node('div','emma-mood-group'),row=node('div','emma-mood-emoji-row');group.append(node('small','',title));for(const emoji of emojis.split(' ')){const chip=button(emoji,()=>{const next=(input.value||'')+emoji;if(next.length<=128){input.value=next}},'emma-mood-emoji');chip.setAttribute('aria-label','Aggiungi '+emoji);row.append(chip)}group.append(row);palette.append(group)}custom.append(palette);b.append(custom);
 }
 if(id==='wishlist'){const form=node('form','emma-form-row'),input=node('input');input.type='text';input.maxLength=120;input.placeholder='Es. Weekend al mare';input.setAttribute('aria-label','Nuovo desiderio');const submit=button('Aggiungi',()=>{});submit.type='submit';form.append(input,submit);form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text)return;submit.disabled=true;write(id,async r=>{await changeWish(items=>{if(items.length>=60)throw Error('La lista può contenere al massimo 60 desideri.');return [...items,{id:crypto.randomUUID?.()||Date.now()+'-'+Math.random(),text,done:false,author:r}]});if(input.value.trim()===text)input.value='';}).then(ok=>{if(ok)window.EmmaNotifications?.notify('wishlist')}).finally(()=>submit.disabled=false)};b.append(form);}
 if(id==='photo'){const stage=node('div','emma-camera-stage');stage.id='emmaCameraStage';const start=button('Apri fotocamera',()=>openCamera('environment'),'emma-action emma-camera-open');start.prepend(makeIcon('camera'));stage.append(start);b.append(stage);}
 if(id==='voice'){const studio=node('div','emma-voice-studio'),meter=wave(false),timer=node('span','emma-record-time','0:00'),row=node('div','emma-voice-controls'),record=button('Registra',()=>beginRecording(),'emma-action emma-record-button'),stop=button('Ferma',()=>stopRecording(),'emma-action emma-secondary');record.prepend(makeIcon('mic'));record.id='emmaVoiceRecord';stop.id='emmaVoiceStop';stop.disabled=true;timer.id='emmaVoiceTimer';meter.id='emmaVoiceMeter';row.append(record,stop);studio.append(meter,timer,row);b.append(studio);const draft=node('div','emma-voice-draft');draft.id='emmaVoiceDraft';b.append(draft);}

 if(id==='garden'||id==='date')extra.build(id,b);
 if(id==='kitchen'){const panel=node('div','kitchen-panel');b.append(panel);kitchen.open(panel);}
 if(id==='film'){const panel=node('div','film-panel');b.append(panel);film.open(panel);}
 const live=node('div');live.id='emmaWidgetLive';b.append(live);const status=node('p','emma-widget-status');status.id='emmaWidgetStatus';status.setAttribute('role','status');b.append(status);renderDetailData();const s=statuses[id];setStatus(id,s?.msg||docErrors[id]||cloudStatus,s?.error||!!docErrors[id]);}
 function renderDetailData(){const id=active,live=$('emmaWidgetLive');if(!live)return;releaseMedia(live);live.replaceChildren();if(id==='mood'){for(const b of $('emmaMoodOptions')?.children||[])b.setAttribute('aria-pressed',String(getMood(userRole)?.[0]===b.dataset.mood));const summary=node('div','emma-mood-summary');for(const r of roles){const m=getMood(r),person=node('div','emma-mood-summary-person');person.append(node('span','',m?.[1]||'♡'),node('strong','',r),node('small','',m?.[2]||(m?'Umore scelto':'Non ha ancora scelto')));summary.append(person)}live.append(summary)}
 if(id==='wishlist'){const items=wishes();if(!items.length)live.append(node('p','','Non ci sono ancora desideri.'));for(const item of items){const row=node('div','emma-wish-row'),label=node('label'),check=node('input');check.type='checkbox';check.checked=!!item.done;check.onchange=()=>{const done=check.checked;check.disabled=true;write(id,()=>changeWish(list=>list.map(x=>x.id===item.id?{...x,done}:x))).finally(()=>{check.disabled=false;renderDetailData()})};label.append(check,node('span','',item.text));const del=button('×',()=>{if(confirm('Eliminare questo desiderio?'))write(id,()=>changeWish(list=>list.filter(x=>x.id!==item.id)))},'emma-catalog-action');del.setAttribute('aria-label','Elimina '+item.text);row.append(label,del);live.append(row)}}
 if(id==='photo'||id==='voice'){for(const r of [other(),userRole].filter(Boolean)){const d=media(id,r),entry=node('div','emma-media-entry');entry.append(node('strong','',r===userRole?'Il tuo invio':'Da '+r));if(d){entry.dataset.mediaKey=id+'_'+r;if(id==='photo'){const img=node('img');img.src=d.url;img.alt='Foto di '+r;entry.append(img)}else entry.append(createVoicePlayer(d.url,{durationMs:d.durationMs||0}));if(r===userRole)entry.append(button('Elimina il mio invio',()=>{if(confirm('Eliminare anche per l’altro?'))write(id,name=>ref(id+'_'+name).delete())},'emma-action emma-secondary'))}else entry.append(node('p','','Nessun invio'));live.append(entry)}}
 if(id==='garden'||id==='date')extra.render(id,live);}
 async function changeWish(transform){await window.LoveAuth.db.runTransaction(async tx=>{requireRole();const doc=ref('wishlist'),snap=await tx.get(doc),raw=snap.exists?snap.data().items:[],items=Array.isArray(raw)?raw:[];tx.set(doc,{items:transform(items),updatedAt:Date.now()})});}
 function toData(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Impossibile leggere il file.'));r.readAsDataURL(blob)});}
 function stopTracks(stream){stream?.getTracks().forEach(t=>t.stop())}
 function cancelCamera(){if(!camera)return;const old=camera;camera=null;stopTracks(old.stream);if(old.video)old.video.srcObject=null;}
 function cameraStartUI(){const stage=$('emmaCameraStage');if(!stage)return;const start=button('Apri fotocamera',()=>openCamera('environment'),'emma-action emma-camera-open');start.prepend(makeIcon('camera'));stage.replaceChildren(start);}
 async function openCamera(facing='environment'){
   cancelCamera();const stage=$('emmaCameraStage');if(active!=='photo'||!stage)return;const session={role:'',facing};camera=session;
   stage.replaceChildren(node('p','emma-camera-loading','Apertura fotocamera…'));
   try{session.role=requireRole();if(!navigator.mediaDevices?.getUserMedia)throw Error('Fotocamera non supportata da questo browser.');const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:1280},height:{ideal:1600}},audio:false});if(camera!==session||active!=='photo'||role()!==session.role){stopTracks(stream);return;}session.stream=stream;const video=node('video','emma-camera-video');session.video=video;video.autoplay=true;video.muted=true;video.playsInline=true;video.setAttribute('playsinline','');video.srcObject=stream;const view=node('div','emma-camera-view'),controls=node('div','emma-camera-controls'),flip=button('',()=>openCamera(facing==='user'?'environment':'user'),'emma-camera-switch'),shutter=button('',()=>capturePhoto(session),'emma-camera-shutter');flip.append(makeIcon('flip'));flip.setAttribute('aria-label','Cambia fotocamera');shutter.setAttribute('aria-label','Scatta foto');shutter.disabled=true;shutter.append(node('span'));const cancel=button('Annulla',()=>{cancelCamera();cameraStartUI()},'emma-camera-cancel');view.append(video);controls.append(cancel,shutter,flip);stage.replaceChildren(view,controls);video.addEventListener('loadedmetadata',()=>{if(camera===session)shutter.disabled=!video.videoWidth},{once:true});await video.play();if(camera===session){shutter.disabled=!video.videoWidth;setStatus('photo','Inquadra e scatta.');}}
   catch(e){if(camera===session){cancelCamera();cameraStartUI();setStatus('photo',e.name==='NotAllowedError'?'Accesso alla fotocamera non autorizzato.':(e.message||'Fotocamera non disponibile.'),true)}}
 }
 function capturePhoto(session){if(camera!==session||active!=='photo'||!session.video?.videoWidth)return;try{const video=session.video,canvas=node('canvas');let max=1500,url='';for(let i=0;i<6;i++){const scale=Math.min(1,max/Math.max(video.videoWidth,video.videoHeight));canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);url=canvas.toDataURL('image/jpeg',.9-i*.07);if(url.length<750000)break;max*=.8;}if(!url||url.length>=750000)throw Error('La foto è troppo grande. Riprova.');stopTracks(session.stream);session.stream=null;video.srcObject=null;session.video=null;session.photo=url;const stage=$('emmaCameraStage'),view=node('div','emma-camera-view'),img=node('img','emma-camera-video');img.src=url;img.alt='Foto appena scattata';view.append(img);const row=node('div','emma-camera-review'),retry=button('Rifai',()=>openCamera(session.facing),'emma-action emma-secondary'),send=button('Invia scatto',async()=>{if(camera!==session)return;send.disabled=retry.disabled=true;const ok=await write('photo',async r=>{if(r!==session.role)throw Error('Il profilo è cambiato.');await ref('photo_'+r).set({url,updatedAt:Date.now()});});if(camera!==session)return;if(ok){window.EmmaNotifications?.notify('photo');cancelCamera();cameraStartUI()}else send.disabled=retry.disabled=false;});row.append(retry,send);stage.replaceChildren(view,row);setStatus('photo','Controlla lo scatto prima di inviarlo.');}catch(e){setStatus('photo',e.message,true)}}
 function stopMeter(session){if(session?.meterFrame)cancelAnimationFrame(session.meterFrame);if(session?.context){const c=session.context;session.context=null;c.close().catch(()=>{})}}
 function cancelRecording(){if(!rec)return;const draft=$('emmaVoiceDraft');if(draft)releaseMedia(draft);const old=rec;rec=null;clearInterval(old.timer);stopMeter(old);if(old.recorder?.state==='recording'){try{old.recorder.stop()}catch(_){}}stopTracks(old.stream);if(old.url)URL.revokeObjectURL(old.url);}
 function startMeter(session){try{const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;const context=new AudioContext(),source=context.createMediaStreamSource(session.stream),analyser=context.createAnalyser();analyser.fftSize=256;source.connect(analyser);session.context=context;context.resume().catch(()=>{});const samples=new Uint8Array(analyser.fftSize);function draw(){if(rec!==session||session.recorder?.state!=='recording')return;analyser.getByteTimeDomainData(samples);let energy=0;for(const n of samples)energy+=((n-128)/128)**2;const rms=Math.sqrt(energy/samples.length),meter=$('emmaVoiceMeter');if(meter)meter.style.setProperty('--amplitude',String(Math.min(1,.24+rms*5)));session.meterFrame=requestAnimationFrame(draw)}session.meterFrame=requestAnimationFrame(draw);}catch(_){}}
 async function beginRecording(){
   cancelRecording();let r;try{r=requireRole();if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Registrazione non supportata da questo browser.');const session={role:r};rec=session;$('emmaVoiceRecord').disabled=true;$('emmaVoiceDraft').replaceChildren();$('emmaVoiceTimer').textContent='0:00';setStatus('voice','Consenti l’accesso al microfono.');
   const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:{ideal:1},sampleRate:{ideal:48000},echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});if(rec!==session||active!=='voice'||role()!==r){stopTracks(stream);return;}session.stream=stream;
   // Request high-quality AAC or Opus; retain the existing Firestore size limit.
   const mime=['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported?.(t));let recorder;try{recorder=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),audioBitsPerSecond:128000})}catch(_){recorder=new MediaRecorder(stream,{audioBitsPerSecond:128000})}session.recorder=recorder;const chunks=[];
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   recorder.onerror=()=>{if(rec===session){cancelRecording();setStatus('voice','Registrazione non riuscita.',true);const btn=$('emmaVoiceRecord');if(btn)btn.disabled=false;const stop=$('emmaVoiceStop');if(stop)stop.disabled=true}};
   recorder.onstop=()=>{stopTracks(stream);stopMeter(session);clearInterval(session.timer);if(rec!==session||active!=='voice')return;const blob=new Blob(chunks,{type:recorder.mimeType||mime||chunks[0]?.type||'audio/webm'});$('emmaVoiceRecord').disabled=false;$('emmaVoiceStop').disabled=true;$('emmaVoiceMeter').classList.remove('is-recording');if(!blob.size||blob.size>620000){setStatus('voice','Vocale vuoto o troppo grande. Riprova con una registrazione più breve.',true);return;}session.url=URL.createObjectURL(blob);const draft=$('emmaVoiceDraft'),durationMs=Math.max(1,Math.min(25000,Date.now()-began)),audio=createVoicePlayer(session.url,{durationMs});const actions=node('div','emma-camera-review'),retry=button('Rifai',()=>beginRecording(),'emma-action emma-secondary'),send=button('Invia vocale',async()=>{send.disabled=retry.disabled=true;const ok=await write('voice',async name=>{if(name!==session.role)throw Error('Il profilo è cambiato.');const url=await toData(blob);if(url.length>850000)throw Error('Vocale troppo grande.');const updatedAt=Date.now();try{await ref('voice_'+name).set({url,durationMs,updatedAt})}catch(e){if(e.code!=='permission-denied')throw e;await ref('voice_'+name).set({url,updatedAt})}});if(rec!==session)return;if(ok){window.EmmaNotifications?.notify('voice');cancelRecording();draft.replaceChildren();$('emmaVoiceTimer').textContent='0:00'}else send.disabled=retry.disabled=false;});actions.append(retry,send);draft.replaceChildren(node('strong','','Anteprima del vocale'),audio,actions);setStatus('voice','Ascolta il vocale prima di inviarlo.');};
   recorder.start();const began=Date.now();$('emmaVoiceStop').disabled=false;$('emmaVoiceMeter').classList.add('is-recording');startMeter(session);setStatus('voice','Registrazione in corso…');session.timer=setInterval(()=>{const secs=Math.min(25,Math.floor((Date.now()-began)/1000));const t=$('emmaVoiceTimer');if(t)t.textContent='0:'+String(secs).padStart(2,'0');if(secs>=25)stopRecording()},100);
   }catch(e){cancelRecording();if(active==='voice'){const btn=$('emmaVoiceRecord');if(btn)btn.disabled=false;setStatus('voice',e.name==='NotAllowedError'?'Microfono non autorizzato.':e.message,true)}}
 }
 function stopRecording(){if(rec?.recorder?.state==='recording'){clearInterval(rec.timer);$('emmaVoiceStop').disabled=true;rec.recorder.stop()}}

 load();mode(false);renderPreviews();connect();if(window.LoveAuth?.auth)window.LoveAuth.auth.onAuthStateChanged(connect);window.addEventListener('storage',()=>{if(!drag)load();connect()});window.addEventListener('focus',()=>{if(!drag)load();connect();refreshMediaExpiration()});window.addEventListener('online',()=>{cleanupAttempts.clear();refreshMediaExpiration()});setInterval(()=>kitchen.tick(),1000);let lastDay=today();setInterval(()=>{if(!drag)load();connect();refreshMediaExpiration();extra.tick();const day=today();if(day!==lastDay){lastDay=day;renderPreviews();if(active==='mood')renderDetailData()}},3000);window.addEventListener('pagehide',()=>{pauseVoice(playingVoice);cancelCamera();cancelRecording();endDrag();});document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseVoice(playingVoice);endDrag();if(detail.opened&&active!=='kitchen')closeModal(detail);}if(!document.hidden){connect();refreshMediaExpiration()}});
}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
