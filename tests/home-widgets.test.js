const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const test=require('node:test');
const src=fs.readFileSync(require('node:path').join(__dirname,'..','js','emma-home-widgets.js'),'utf8');
// An isolated DOM, Firestore and media double; no network, microphone or camera is used.
class E {
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.parentNode=null;this.className='';this.id='';this.hidden=false;this.dataset={};this.attributes={};this.events={};this.style={setProperty(k,v){this[k]=v}};this._text='';this.scrollTop=0;this.clientHeight=800;this.scrollCalls=[];this.animationCalls=[];this.offsetLeft=0;this.offsetTop=0;this.offsetWidth=150;this.offsetHeight=150;this.videoWidth=640;this.videoHeight=480;this.classList={contains:c=>this.className.split(' ').includes(c),add:(...cs)=>this.className=[...new Set([...this.className.split(' ').filter(Boolean),...cs])].join(' '),remove:(...cs)=>this.className=this.className.split(' ').filter(c=>!cs.includes(c)).join(' '),toggle:(c,v)=>{if(v===undefined)v=!this.classList.contains(c);this.classList[v?'add':'remove'](c);return v}};if(tag==='template')this.content={firstElementChild:new E('svg')};}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('')}set textContent(v){this.replaceChildren();this._text=String(v)}
 get firstElementChild(){return this.children[0]||null}get lastElementChild(){return this.children.at(-1)||null}get nextElementSibling(){return this.parentNode?.children[this.parentNode.children.indexOf(this)+1]||null}
 append(...items){for(const x of items){x.remove();this.children.push(x);x.parentNode=this}}prepend(x){this.insertBefore(x,this.children[0]||null)}
 before(x){this.parentNode.insertBefore(x,this)}insertBefore(x,b){if(x===b)return;x.remove();const i=b?this.children.indexOf(b):this.children.length;this.children.splice(i<0?this.children.length:i,0,x);x.parentNode=this}after(x){this.parentNode.insertBefore(x,this.nextElementSibling)}remove(){if(this.parentNode){const siblings=this.parentNode.children;siblings.splice(siblings.indexOf(this),1);this.parentNode=null}}
 replaceChildren(...items){for(const c of this.children)c.parentNode=null;this.children=[];this._text='';this.append(...items)}
 setAttribute(k,v){this.attributes[k]=String(v);if(k==='id')this.id=v}removeAttribute(k){delete this.attributes[k];if(k==='id')this.id=''}
 addEventListener(k,f){(this.events[k]||=[]).push(f)}dispatch(k,e={}){for(const f of this.events[k]||[])f({target:this,preventDefault(){},stopPropagation(){},...e});}focus(){}showModal(){this.open=true}close(){this.open=false;this.dispatch('close')}
 getClientRects(){return this.hidden||this.classList.contains('emma-layout-hidden')?[]:[this.getBoundingClientRect()]}getBoundingClientRect(){const x=this.offsetLeft,y=this.offsetTop,w=this.offsetWidth,h=this.offsetHeight;return{left:x,top:y,width:w,height:h,right:x+w,bottom:y+h}}
 getAnimations(){return []}animate(frames,options){this.animationCalls.push({frames,options});let a={cancel(){},onfinish:null};queueMicrotask(()=>a.onfinish?.());return a}setPointerCapture(){}hasPointerCapture(){return true}releasePointerCapture(){}scrollBy(){}scrollTo(options){this.scrollCalls.push(options)}
 closest(q){for(let e=this;e;e=e.parentNode)if(q.startsWith('.')&&e.classList.contains(q.slice(1)))return e;return null}
 querySelectorAll(q){const all=[];const match=e=>q==='[id]'?!!e.id:q==='[data-emma-layout-control]'?!!e.dataset.emmaLayoutControl:q.startsWith('.')?e.classList.contains(q.slice(1)):e.tagName===q.toUpperCase();function walk(e){for(const c of e.children){if(match(c))all.push(c);walk(c)}}walk(this);return all}querySelector(q){return this.querySelectorAll(q)[0]||null}
 cloneNode(deep){const e=new E(this.tagName.toLowerCase());e.id=this.id;e.className=this.className;e._text=this._text;e.dataset={...this.dataset};e.hidden=this.hidden;if(deep)e.append(...this.children.map(c=>c.cloneNode(true)));return e}
 getContext(){return{drawImage(){}}}toDataURL(){return 'data:image/jpeg;base64,abc'}async play(){this.paused=false;this.dispatch('play');this.dispatch('playing')}pause(){this.paused=true;this.dispatch('pause')}load(){this.loadCalls=(this.loadCalls||0)+1}
}
const body=new E('body'),page=new E('section');page.id='appPage0';body.append(page);const ann=new E('button');ann.id='anniversaryBtn';page.append(ann);for(const [id,cls] of [['','couple-stage-wrap'],['dailySparkSection',''],['notesSparkSection',''],['widgetsHomeSection','']]){const e=new E('section');e.id=id;e.className=cls;page.append(e)}
const storage=new Map([['emma.home.layout.v1.Andrea',JSON.stringify({order:['spark','thoughts','notes','widgets','mood','photo','wishlist','voice','message'],hidden:[]})]]);const doc={body,readyState:'complete',createElement:t=>new E(t),getElementById:id=>body.id===id?body:body.querySelectorAll('[id]').find(x=>x.id===id)||null,addEventListener(){}};
const db={},calls=[],streams=[];function stream(){const track={stopped:false,stop(){this.stopped=true}};const s={track,getTracks:()=>[track]};streams.push(s);return s}
const role='Andrea',auth={currentUser:{uid:'a',isAnonymous:false},onAuthStateChanged:f=>f()};const database={collection:c=>({doc:id=>({onSnapshot(options,fn){fn({exists:false,metadata:{hasPendingWrites:false,fromCache:false}});return()=>{}},async set(v){db[id]=v},async delete(){delete db[id]}})})};
class Recorder{static isTypeSupported(){return true}constructor(s,opts){calls.push(opts);this.mimeType='audio/mp4';this.state='inactive'}start(){this.state='recording'}stop(){this.state='inactive';this.ondataavailable({data:new Blob(['fakeaudio'],{type:'audio/mp4'})});this.onstop()}}
class Reader{readAsDataURL(blob){this.result='data:audio/mp4;base64,ZmFrZQ==';this.onload()}}
const win={LoveAuth:{role,uidByRole:{Andrea:'a'},auth,db:database},addEventListener(){},MediaRecorder:Recorder};let frames=[],reduceMotion=true,holdTimers=false,timers=[];const scope={atob,document:doc,window:win,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},matchMedia:()=>({matches:reduceMotion}),requestAnimationFrame:f=>{frames.push(f);return frames.length},cancelAnimationFrame(){},performance:{now:()=>2000},setTimeout:(f,ms)=>{if(holdTimers){timers.push({f,ms});return timers.length}f();return 1},clearTimeout(){},setInterval:()=>1,clearInterval(){},navigator:{mediaDevices:{async getUserMedia(opts){calls.push(opts);return stream()}}},MediaRecorder:Recorder,Blob,FileReader:Reader,URL:{createObjectURL:()=> 'blob:fake',revokeObjectURL(){}},console,Date,Map,Set,Math,crypto:require('node:crypto').webcrypto,confirm:()=>true};scope.globalThis=scope;
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'..','js','emma-extra-widgets.js'),'utf8'),scope);
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'..','js','emma-kitchen.js'),'utf8'),scope);
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'..','js','emma-film.js'),'utf8'),scope);
vm.runInNewContext(src.replace(" load();mode(false);renderPreviews();", " globalThis.expose={voiceEnvelope,voiceWaveLevel,customMood,moodValue,moodPreview,renderPreviews,data,by,load,mode,openWidget,openModal,closeModal,catalog,detail,getState:()=>state,beginDrag,dragMove,dragFrame,endDrag,moveTo,openCamera,capturePhoto,getCamera:()=>camera,beginRecording,stopRecording,getRecording:()=>rec};load();mode(false);renderPreviews();"),scope);
const t=scope.expose,ids=['mood','photo','wishlist','voice','garden','date','kitchen','film'];const get=id=>doc.getElementById(id);function flushFrame(){const f=frames;frames=[];for(const cb of f)cb(2000)}
test('Home widgets: migration, modal dismissal, live photo, recording and continuous drag',async()=>{assert.deepEqual([...t.getState().hidden],ids);assert.equal(t.getState().order[0],'spark');assert.equal(t.getState().order.includes('message'),false);t.mode(true);get('emmaAddWidget').onclick();flushFrame();assert.equal(t.catalog.modal.hidden,false);const action=t.catalog.body.querySelectorAll('button').find(x=>x.attributes['aria-label']==='Aggiungi Photo Drop');action.onclick();assert.equal(t.getState().hidden.includes('photo'),false);assert.equal(t.catalog.modal.hidden,true);assert.equal(page.scrollCalls.at(-1).behavior,'instant');t.mode(false);t.openWidget('photo');flushFrame();assert.equal(t.detail.modal.hidden,false);await t.openCamera();assert.equal(calls.at(-1).video.facingMode.ideal,'environment');t.capturePhoto(t.getCamera());assert.equal(streams.at(-1).track.stopped,true);const send=t.detail.body.querySelectorAll('button').find(x=>x.textContent==='Invia scatto');await send.onclick();assert.equal(db.emmaWidget_v1_photo_Andrea.url,'data:image/jpeg;base64,abc');const handle=t.detail.sheet.querySelector('.emma-sheet-handle');handle.dispatch('pointerdown',{button:0,pointerId:2,clientY:100});handle.dispatch('pointermove',{pointerId:2,clientY:220});assert.equal(t.detail.sheet.style.transform,'translate3d(0,120px,0)');handle.dispatch('pointerup',{pointerId:2,type:'pointerup',clientY:220});assert.equal(t.detail.modal.hidden,true);t.openWidget('voice');flushFrame();await t.beginRecording();assert.equal(calls.at(-1).audioBitsPerSecond,128000);t.stopRecording();assert.equal(streams.at(-1).track.stopped,true);const voiceSend=t.detail.body.querySelectorAll('button').find(x=>x.textContent==='Invia vocale');await voiceSend.onclick();assert.ok(db.emmaWidget_v1_voice_Andrea.url.startsWith('data:audio/mp4'));t.detail.close.onclick();assert.equal(t.detail.modal.hidden,true);t.mode(true);const el=t.by('photo');el.offsetLeft=20;el.offsetTop=200;t.beginDrag({button:0,pointerId:1,clientX:150,clientY:200,preventDefault(){},stopPropagation(){}},'photo');const proxy=body.querySelector('.emma-drag-proxy');assert.ok(proxy);t.dragMove({pointerId:1,clientX:185,clientY:260,preventDefault(){}});t.dragFrame(2200);assert.equal(proxy.style.transform,'translate3d(55px,260px,0)');t.endDrag();assert.equal(body.querySelector('.emma-drag-proxy'),null);});

test('Home: posizione reale dei singoli quadratini e salvataggio senza ricomporre le coppie',()=>{
  t.mode(true);get('emmaAddWidget').onclick();flushFrame();
  t.catalog.body.querySelectorAll('button').find(x=>x.textContent==='Ripristina disposizione originale').onclick();
  for(const title of ['Mood Together','Photo Drop']){get('emmaAddWidget').onclick();flushFrame();t.catalog.body.querySelectorAll('button').find(x=>x.attributes['aria-label']==='Aggiungi '+title).onclick();}
  t.catalog.close.onclick();
  t.moveTo('photo',{kind:'insert',row:1,col:1});
  assert.equal(t.by('photo').style.gridRow,'2');assert.equal(t.by('photo').style.gridColumn,'1 / -1');assert.ok(t.by('photo').classList.contains('emma-square-solo'));
  assert.equal(t.by('thoughts').style.gridColumn,'1 / -1');
  const saved=JSON.parse(storage.get('emma.home.layout.v2.Andrea'));
  assert.deepEqual(saved.rows[1],[null,'photo']);
  assert.deepEqual(saved.rows.at(-1),['mood',null]);
  assert.equal(t.by('mood').style.gridColumn,'1 / -1');assert.ok(t.by('mood').classList.contains('emma-square-solo'));
  t.moveTo('photo',{kind:'slot',row:saved.rows.length-1,col:1});
  assert.deepEqual(JSON.parse(storage.get('emma.home.layout.v2.Andrea')).rows.at(-1),['mood','photo']);
  assert.equal(t.by('mood').style.gridColumn,'1');assert.equal(t.by('photo').style.gridColumn,'2');assert.equal(t.by('photo').classList.contains('emma-square-solo'),false);
  t.by('photo').querySelector('.emma-layout-remove').onclick({stopPropagation(){}});
  assert.equal(t.by('mood').style.gridColumn,'1 / -1');assert.ok(t.by('mood').classList.contains('emma-square-solo'));
  t.mode(false);
});

test('Home: hover reversibile, spostamenti non cumulativi e salvataggio solo al rilascio',()=>{
  t.mode(true);get('emmaAddWidget').onclick();flushFrame();
  t.catalog.body.querySelectorAll('button').find(x=>x.textContent==='Ripristina disposizione originale').onclick();
  t.catalog.close.onclick();
  const grid=get('emmaHomeGrid');Object.assign(grid,{offsetLeft:0,offsetTop:0,offsetWidth:320,offsetHeight:800});
  Object.assign(page,{offsetLeft:0,offsetTop:0,offsetWidth:320,offsetHeight:800});
  const names=['thoughts','spark','notes','widgets'];
  names.forEach((id,i)=>Object.assign(t.by(id),{offsetLeft:0,offsetTop:i*200,offsetWidth:320,offsetHeight:180}));
  const key='emma.home.layout.v2.Andrea',saved=storage.get(key),original=JSON.stringify(t.getState().rows);
  const event=(x,y,type='pointermove')=>({type,button:0,pointerId:8,clientX:x,clientY:y,preventDefault(){},stopPropagation(){}});
  const row=id=>t.by(id).style.gridRow;
  t.beginDrag(event(160,690,'pointerdown'),'widgets');
  t.dragMove(event(160,50));t.dragFrame(2200);
  assert.equal(row('widgets'),'1');assert.equal(row('thoughts'),'2');
  assert.equal(JSON.stringify(t.getState().rows),original);assert.equal(storage.get(key),saved);
  t.dragMove(event(160,450));t.dragFrame(2400);
  assert.equal(row('thoughts'),'1','previous hovered section returned to its original position');
  assert.equal(row('spark'),'2');assert.equal(row('widgets'),'3');assert.equal(row('notes'),'4');
  assert.equal(storage.get(key),saved);
  t.dragMove(event(400,450));t.dragFrame(2600);
  assert.equal(row('widgets'),'4');assert.equal(row('notes'),'3');
  t.dragMove(event(160,250));t.dragFrame(2800);assert.equal(row('widgets'),'2');
  t.endDrag(event(160,250,'pointercancel'));
  names.forEach((id,i)=>assert.equal(row(id),String(i+1)));
  assert.equal(storage.get(key),saved);assert.equal(JSON.stringify(t.getState().rows),original);
  // A fast release must use the final coordinates, not the last rendered hover.
  t.beginDrag(event(160,690,'pointerdown'),'widgets');
  t.dragMove(event(160,50));t.dragFrame(3000);assert.equal(row('widgets'),'1');
  t.endDrag(event(160,450,'pointerup'));
  assert.equal(row('thoughts'),'1');assert.equal(row('widgets'),'3');
  assert.deepEqual(JSON.parse(storage.get(key)).rows,[['thoughts'],['spark'],['widgets'],['notes']]);
  assert.equal(body.querySelector('.emma-drag-proxy'),null);
  t.mode(false);
});

test('Home: i quadratini non accumulano scambi durante il trascinamento',()=>{
  t.mode(true);get('emmaAddWidget').onclick();flushFrame();
  t.catalog.body.querySelectorAll('button').find(x=>x.textContent==='Ripristina disposizione originale').onclick();
  for(const title of ['Mood Together','Photo Drop','Our Wishlist','Voice Love']){get('emmaAddWidget').onclick();flushFrame();t.catalog.body.querySelectorAll('button').find(x=>x.attributes['aria-label']==='Aggiungi '+title).onclick();}
  t.catalog.close.onclick();
  Object.assign(get('emmaHomeGrid'),{offsetLeft:0,offsetTop:0,offsetWidth:320,offsetHeight:1200});
  Object.assign(page,{offsetLeft:0,offsetTop:0,offsetWidth:320,offsetHeight:1200});
  ['thoughts','spark','notes','widgets'].forEach((id,i)=>Object.assign(t.by(id),{offsetLeft:0,offsetTop:i*200,offsetWidth:320,offsetHeight:180}));
  ['mood','photo','wishlist','voice'].forEach((id,i)=>Object.assign(t.by(id),{offsetLeft:i%2*170,offsetTop:800+Math.floor(i/2)*200,offsetWidth:150,offsetHeight:150}));
  const key='emma.home.layout.v2.Andrea',saved=storage.get(key);
  const event=(x,y,type='pointermove')=>({type,button:0,pointerId:9,clientX:x,clientY:y,preventDefault(){},stopPropagation(){}});
  t.beginDrag(event(75,875,'pointerdown'),'mood');
  t.dragMove(event(75,1075));t.dragFrame(2200);
  assert.equal(t.by('wishlist').style.gridRow,'5');
  t.dragMove(event(245,1075));t.dragFrame(2400);
  assert.equal(t.by('wishlist').style.gridRow,'6');assert.equal(t.by('wishlist').style.gridColumn,'1');
  assert.equal(t.by('voice').style.gridRow,'5');
  assert.equal(t.by('mood').style.gridColumn,'2');
  assert.equal(storage.get(key),saved);
  t.endDrag(event(245,1075,'pointercancel'));
  assert.equal(t.by('mood').style.gridRow,'5');assert.equal(t.by('mood').style.gridColumn,'1');
  assert.equal(t.by('wishlist').style.gridRow,'6');assert.equal(t.by('voice').style.gridRow,'6');
  assert.equal(storage.get(key),saved);
  t.mode(false);
});

test('Cosa facciamo?: two screens, no early reads, live reveal, and mutual restart',async()=>{
 const api=scope.window.EmmaExtraWidgets;
 const roots={},players={},reads=[],store={dateRound:{}};
 // Emulated Firestore transport; only a server read of a revealed round can return
 // either answer. Actual Firebase rules must also be verified on an emulator.
 scope.window.firebase={firestore:{FieldValue:{serverTimestamp:()=>new Date()}}};
 let owner='';const dbRef=id=>({id,async get(options){
  assert.equal(options.source,'server');
  assert.equal(store.dateRound.Emma&&store.dateRound.Andrea,true,'no premature read');
  reads.push(id);return {exists:!!store[id],data:()=>store[id]};
 }});
 const savedDB=scope.window.LoveAuth.db;
 scope.window.LoveAuth.db={async runTransaction(fn){
  const writes={};
  await fn({get:async doc=>({exists:!!store[doc.id]?.round,data:()=>store[doc.id]}),set:(doc,data)=>writes[doc.id]=data});
  assert.ok(owner);Object.assign(store,writes);
  for(const x of Object.values(players))x.render('date');
 }};
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 for(const name of ['Emma','Andrea']){
  const root=new E('div');roots[name]=root;
  const oldAppend=root.append.bind(root);root.append=(...items)=>{for(const x of items)x.isConnected=true;oldAppend(...items)};
  const widget=api.create({node:(tag,cls='',str='')=>{const e=new E(tag);e.className=cls;e.textContent=str;return e},button:(str,fn,cls='emma-action')=>{const e=new E('button');e.textContent=str;e.onclick=fn;e.className=cls;return e},motion:()=>false,role:()=>name,ref:dbRef,write:async(id,fn)=>{owner=name;await fn(name);return true},getData:id=>store[id],active:()=> 'date',docError:()=>''});
  players[name]=widget;widget.build('date',root);widget.render('date');
 }
 const fill=(name,text)=>{const input=roots[name].querySelector('textarea');input.value=text;input.dispatch('input');return input};
 const submit=name=>roots[name].querySelector('form').onsubmit({preventDefault(){}});
 const pressNext=name=>roots[name].querySelectorAll('button').find(x=>x.textContent==='Nuovo giro').onclick();
 try{
  const draft=fill('Andrea','Cinema');
  fill('Emma','Picnic');submit('Emma');await flush();
  assert.equal(reads.length,0);assert.ok(roots.Emma.textContent.includes('Aspettando Andrea'));
  assert.equal(roots.Andrea.querySelector('textarea'),draft,'the partner status update preserves the input');
  assert.equal(draft.value,'Cinema');assert.ok(!roots.Andrea.textContent.includes('Picnic'));
  submit('Andrea');await flush();await flush();
  assert.equal(reads.length,4);
  for(const root of Object.values(roots)){assert.ok(root.textContent.includes('Picnic'));assert.ok(root.textContent.includes('Cinema'));}
  await pressNext('Emma');assert.ok(roots.Andrea.textContent.includes('Emma è pronto'));assert.ok(roots.Andrea.textContent.includes('Picnic'));
  await pressNext('Andrea');assert.equal(store.dateRound.round,2);
  for(const root of Object.values(roots)){assert.ok(root.querySelector('textarea'));assert.ok(!root.textContent.includes('Picnic'));assert.ok(!root.textContent.includes('Cinema'));}
  assert.equal(reads.length,4);
  fill('Emma','Passeggiata');submit('Emma');await flush();
  const reset=roots.Emma.querySelector('.emma-date-reset');
  reset.onclick();let dialog=roots.Emma.querySelector('dialog');assert.ok(dialog.open);
  dialog.querySelectorAll('button').find(x=>x.textContent==='Annulla').onclick();
  assert.equal(store.dateRound.round,2);assert.equal(store.dateRound.Emma,true);assert.equal(roots.Emma.querySelector('dialog'),null);
  reset.onclick();dialog=roots.Emma.querySelector('dialog');
  await dialog.querySelectorAll('button').find(x=>x.textContent==='Resetta entrambi').onclick();
  assert.equal(store.dateRound.round,3);assert.equal(store.dateRound.Emma,false);assert.equal(store.dateRound.Andrea,false);
  assert.equal(roots.Emma.querySelector('dialog'),null);assert.ok(roots.Andrea.querySelector('textarea'));
 }finally{scope.window.LoveAuth.db=savedDB;}
});

test('Home: il catalogo si chiude prima della comparsa e scorre verso il nuovo widget',()=>{
  t.mode(true);get('emmaAddWidget').onclick();flushFrame();
  t.catalog.body.querySelectorAll('button').find(x=>x.textContent==='Ripristina disposizione originale').onclick();
  const el=t.by('photo');el.offsetTop=900;el.offsetHeight=160;
  page.offsetTop=0;page.clientHeight=800;page.scrollTop=500;page.scrollCalls=[];el.animationCalls=[];
  reduceMotion=false;holdTimers=true;timers=[];
  try {
    const action=t.catalog.body.querySelectorAll('button').find(x=>x.attributes['aria-label']==='Aggiungi Photo Drop');
    action.onclick();action.onclick();
    assert.equal(t.catalog.opened,false);
    assert.equal(t.catalog.modal.hidden,false);
    assert.ok(t.getState().hidden.includes('photo'));
    assert.equal(el.animationCalls.length,0);
    assert.equal(page.scrollCalls.length,0);
    assert.equal(timers.length,1);
    assert.ok(timers[0].ms>=360);
    timers.shift().f();
    assert.equal(t.catalog.modal.hidden,true);
    assert.equal(t.getState().hidden.includes('photo'),false);
    assert.equal(page.scrollCalls.length,1);
    assert.equal(page.scrollCalls[0].behavior,'smooth');
    assert.equal(page.scrollCalls[0].top,1080);
    assert.equal(el.animationCalls.length,1);
    assert.equal(el.animationCalls[0].frames[0].opacity,0);
    assert.equal(el.animationCalls[0].frames.at(-1).opacity,1);
    assert.equal(JSON.parse(storage.get('emma.home.layout.v2.Andrea')).hidden.includes('photo'),false);
  } finally {reduceMotion=true;holdTimers=false;t.mode(false);}
});

test('Our Garden: switching preview levels preserves the real view and performs no writes',async()=>{
 t.openWidget('garden');flushFrame();
 const b=t.detail.body,find=text=>b.querySelectorAll('button').find(x=>x.textContent===text);
 const scene=b.querySelector('.emma-garden-scene');assert.equal(scene.dataset.stage,'1');
 find('Esplora i livelli').onclick();
 find('Parti da zero').onclick();assert.equal(scene.dataset.stage,'1');
 b.scrollCalls=[];scene.offsetTop=50;b.offsetTop=10;b.scrollTop=100;
 for(let i=0;i<5;i++)await find('💧 Annaffia in anteprima').onclick();
 // Sixth care reveals the next level only after the watering action begins.
 holdTimers=true;reduceMotion=false;timers=[];
 try{
  const action=find('💧 Annaffia in anteprima'),done=action.onclick();
  assert.equal(scene.dataset.stage,'1');assert.equal(b.scrollCalls.at(-1).behavior,'smooth');assert.equal(b.scrollCalls.at(-1).top,130);
  assert.ok(find('Annaffiatura in corso…').disabled);
  assert.ok(scene.querySelector('.garden-pour-canvas'));assert.equal(scene.querySelectorAll('.garden-pour-drop').length,0);
  assert.ok(scene.querySelector('.garden-watering-can'));
  timers.shift().f();await Promise.resolve();await Promise.resolve();await Promise.resolve();
  assert.ok(scene.classList.contains('is-watering'));assert.equal(scene.dataset.stage,'1');
  timers.shift().f();await Promise.resolve();await Promise.resolve();
  assert.equal(scene.dataset.stage,'2');assert.ok(scene.classList.contains('is-watered-reaction'));
  timers.shift().f();await done;assert.equal(scene.classList.contains('is-watering'),false);
 }finally{holdTimers=false;reduceMotion=true;}
 for(let i=6;i<121;i++)await find('💧 Annaffia in anteprima').onclick();
 assert.equal(scene.dataset.stage,'12');assert.ok(find('Giardino al massimo').disabled);
 find('Ricomincia da zero').onclick();assert.equal(scene.dataset.stage,'1');
 const lv=b.querySelectorAll('button').find(x=>x.attributes['aria-label']==='Anteprima livello 12');
 lv.onclick();assert.equal(scene.dataset.stage,'12');
 assert.ok(scene.classList.contains('has-stars'));assert.ok(scene.classList.contains('garden-lv-12'));
 assert.ok(scene.classList.contains('is-interactive'));assert.ok(scene.querySelector('.garden-world'));
 const plant=scene.querySelector('.garden-plant'),canopy=scene.querySelector('.garden-canopy'),tree=scene.querySelector('.garden-tree');
 const pointer=(target,x,y)=>({target,button:0,pointerId:41,clientX:x,clientY:y,isPrimary:true});
 reduceMotion=false;
 try{
  scene.dispatch('pointerdown',pointer(plant,75,80));scene.dispatch('pointerup',pointer(plant,75,80));
  assert.equal(canopy.animationCalls.length,1);
  scene.dispatch('pointerdown',pointer(tree,35,80));scene.dispatch('pointerup',pointer(tree,35,80));
  assert.equal(tree.animationCalls.length,1);
  scene.dispatch('pointerdown',pointer(plant,75,80));scene.dispatch('pointermove',pointer(plant,180,120));
  assert.ok(scene.classList.contains('is-looking'));assert.equal(scene.style['--garden-look-yaw'],'9deg');
  scene.dispatch('pointerup',pointer(plant,180,120));
  assert.equal(scene.classList.contains('is-looking'),false);assert.equal(scene.style['--garden-look-yaw'],'0deg');assert.equal(canopy.animationCalls.length,1);
 }finally{reduceMotion=true;}
 const eleven=b.querySelectorAll('button').find(x=>x.attributes['aria-label']==='Anteprima livello 11');
 eleven.onclick();assert.equal(scene.classList.contains('is-interactive'),false);assert.ok(scene.classList.contains('garden-lv-11'));
 const art11=scene.querySelector('.garden-objects'),growth11=scene.style['--plant-growth'],hue11=scene.style['--bloom-hue'];
 lv.onclick();assert.ok(scene.classList.contains('is-interactive'));assert.equal(scene.querySelector('.garden-objects'),art11);
 assert.equal(scene.style['--plant-growth'],growth11);assert.equal(scene.style['--bloom-hue'],hue11);

 assert.equal(find('💧 Annaffia'),undefined);
 for(const [label,period] of [['Mattina','mattina'],['Pomeriggio','pomeriggio'],['Tramonto','tramonto'],['Notte','notte']]){
  find(label).onclick();assert.equal(scene.dataset.period,period);assert.equal(scene.dataset.clockMode,period);assert.equal(scene.dataset.stage,'12');
 }
 const lower=b.querySelectorAll('button').find(x=>x.attributes['aria-label']==='Anteprima livello 3');
 lower.onclick();assert.equal(scene.dataset.stage,'3');assert.equal(scene.dataset.period,'notte');
 for(const [label,season] of [['Primavera','primavera'],['Estate','estate'],['Autunno','autunno'],['Inverno','inverno']]){
  find(label).onclick();assert.equal(scene.dataset.season,season);assert.equal(scene.dataset.period,'notte');assert.equal(scene.dataset.stage,'3');
 }
 find('Estate').onclick();find('Mattina').onclick();assert.equal(scene.dataset.season,'estate');assert.equal(scene.dataset.period,'mattina');
 for(const [label,kind] of [['Sereno','sereno'],['Nuvoloso','nuvoloso'],['Pioggia','pioggia'],['Neve','neve'],['Temporale','temporale'],['Nebbia','nebbia'],['Vento','vento']]){
  find(label).onclick();assert.equal(scene.dataset.weather,kind);assert.equal(scene.dataset.season,'estate');assert.equal(scene.dataset.period,'mattina');
 }
 find('Meteo reale').onclick();assert.equal(scene.dataset.weatherMode,'real');find('Neve').onclick();
 assert.equal(scene.querySelectorAll('.garden-night-star').length,20);assert.equal(scene.querySelectorAll('.garden-snow-flake').length,24);
 find('Stagione reale').onclick();assert.equal(scene.dataset.seasonMode,'real');
 find('Ora reale').onclick();assert.equal(scene.dataset.clockMode,'real');
 find('Mattina').onclick();find('Autunno').onclick();
 find('Torna al giardino reale · Lv 1').onclick();assert.equal(scene.dataset.stage,'1');assert.equal(scene.dataset.clockMode,'real');assert.equal(scene.dataset.seasonMode,'real');assert.equal(scene.dataset.weatherMode,'real');
 assert.equal(scene.classList.contains('has-stars'),false);assert.ok(find('💧 Annaffia'));
 assert.equal(db.emmaWidget_v2_garden,undefined);
 t.detail.close.onclick();
});

test('Our Garden: local weather requires explicit device permission and does not store coordinates',async()=>{
 let url='',asks=0;
 scope.navigator.geolocation={getCurrentPosition(ok){asks++;ok({coords:{latitude:45.464987,longitude:9.190123}})}};
 scope.fetch=async input=>{url=input;return {ok:true,json:async()=>({current:{weather_code:63,cloud_cover:100,wind_speed_10m:12,rain:1,snowfall:0}})}};
 t.openWidget('garden');flushFrame();
 const b=t.detail.body,find=text=>b.querySelectorAll('button').find(x=>x.textContent===text),scene=b.querySelector('.emma-garden-scene');
 assert.equal(asks,0);
 find('Attiva posizione').onclick();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(asks,1);assert.match(url,/latitude=45.46&longitude=9.19&current=/);
 assert.equal(scene.dataset.weather,'pioggia');assert.equal(storage.get('emmaGardenWeatherLocalEnabled'),'1');
 assert.equal([...storage.values()].some(x=>String(x).includes('45.464987')),false);
 find('Esplora i livelli').onclick();find('Neve').onclick();
 assert.equal(scene.dataset.weather,'neve');
 find('Torna al giardino reale · Lv 1').onclick();assert.equal(scene.dataset.weather,'pioggia');
 assert.equal(db.emmaWidget_v2_garden,undefined);t.detail.close.onclick();delete scope.fetch;delete scope.navigator.geolocation;
});

test('Our Garden: level 12 activates the true camera and releases the renderer upon exit',()=>{
 const calls=[];scope.window.EmmaGarden3D={create(){return {update:g=>calls.push(['update',g.level]),setView:(y,p)=>calls.push(['view',y,p]),setEnvironment(){},tap:(x,y)=>calls.push(['tap',x,y]),tapPlant(){},dispose:()=>calls.push(['dispose'])}}};
 t.openWidget('garden');flushFrame();const b=t.detail.body,find=x=>b.querySelectorAll('button').find(v=>v.textContent===x),scene=b.querySelector('.emma-garden-scene');
 find('Esplora i livelli').onclick();b.querySelectorAll('button').find(x=>x.attributes['aria-label']==='Anteprima livello 12').onclick();
 assert.ok(scene.classList.contains('has-garden-3d'));assert.ok(scene.querySelector('.garden-3d-canvas'));assert.ok(calls.some(c=>c[0]==='update'&&c[1]===12));
 reduceMotion=false;
 try{
  const pointer=(x,y)=>({target:scene,button:0,pointerId:51,clientX:x,clientY:y,isPrimary:true});
  const box=scene.getBoundingClientRect.bind(scene),css=scene.style.setProperty.bind(scene.style);let reads=0,parallaxWrites=0;
  scene.getBoundingClientRect=()=>{reads++;return box();};
  scene.style.setProperty=(k,v)=>{if(k.startsWith('--garden-look-'))parallaxWrites++;css(k,v);};
  scene.dispatch('pointerdown',pointer(70,80));
  for(let n=0;n<12;n++)scene.dispatch('pointermove',pointer(100+n*10,100));
  scene.dispatch('pointerup',pointer(210,100));
  assert.equal(reads,1,'layout measured only once for the real camera');
  assert.equal(parallaxWrites,0,'no CSS parallax invalidation per frame');
  scene.getBoundingClientRect=box;scene.style.setProperty=css;
  assert.ok(calls.some(c=>c[0]==='view'&&c[1]===28));assert.equal(calls.at(-1)[1],0);
  scene.dispatch('pointerdown',pointer(70,80));scene.dispatch('pointerup',pointer(70,80));assert.ok(calls.some(c=>c[0]==='tap'));
 }finally{reduceMotion=true;}
 b.querySelectorAll('button').find(x=>x.attributes['aria-label']==='Anteprima livello 11').onclick();
 assert.ok(!scene.classList.contains('has-garden-3d'));assert.equal(scene.querySelector('.garden-3d-canvas'),null);assert.ok(calls.some(c=>c[0]==='dispose'));
 t.detail.close.onclick();delete scope.window.EmmaGarden3D;
});

test('Mood: emoji Unicode libere, combinazioni e compatibilità',()=>{
 for(const value of ['👨‍👩‍👧‍👦','🇮🇹','👍🏽','1️⃣','🥰 🌈','❤️'])assert.equal(t.customMood(value),'emoji:'+value.replace(/\s/g,''));
 assert.equal(t.customMood('ciao'),null);assert.equal(t.customMood('😊abc'),null);assert.equal(t.moodValue('happy')[1],'🥰');assert.equal(t.moodPreview('😀😄😁😂🙂').emoji,'😀');assert.equal(t.moodPreview('😀😄😁😂🙂').more,4);assert.equal(t.moodPreview('👨‍👩‍👧‍👦').more,0);
});
test('Voice: player Home personalizzato, riproduzione, pausa e rimozione',async()=>{
 t.mode(false);t.data.voice_Emma={url:'data:audio/mp4;base64,abc',updatedAt:Date.now(),durationMs:5000};t.renderPreviews();
 const wrap=t.by('voice').querySelector('.emma-voice-home-player'),player=wrap.firstElementChild,audio=player.querySelector('audio'),play=player.querySelector('.emma-voice-play');
 assert.equal(wrap.hidden,false);assert.equal(audio.preload,'auto');assert.equal(audio.loadCalls,1);assert.equal(audio.src,'blob:fake');assert.equal(player.querySelector('.emma-voice-times').textContent,'0:000:05');audio.paused=true;await play.onclick();assert.equal(audio.paused,false);const seek=player.querySelector('.emma-voice-seek');assert.equal(seek.step,'any');audio.currentTime=1.125;flushFrame();assert.equal(seek.value,'1.125');audio.currentTime=1.25;flushFrame();assert.equal(seek.style['--played'],'25%');t.renderPreviews();assert.equal(wrap.firstElementChild,player);await play.onclick();assert.equal(audio.paused,true);audio.currentTime=2;flushFrame();assert.equal(seek.value,'1.25');seek.value='3.125';seek.oninput();assert.equal(audio.currentTime,3.125);
 delete t.data.voice_Emma;t.renderPreviews();assert.equal(wrap.hidden,true);assert.equal(wrap.firstElementChild,null);
});

test('Voice: forma d’onda reale, silenzio, pausa e avanzamento',async()=>{
 const pcm=new Float32Array(5000);pcm.fill(.36,1000,2000);
 const buffer={sampleRate:1000,numberOfChannels:1,length:pcm.length,getChannelData:()=>pcm};
 const envelope=t.voiceEnvelope(buffer);
 assert.equal(t.voiceWaveLevel(envelope,.5,12,13),0);
 assert.ok(t.voiceWaveLevel(envelope,1.5,12,13)>.9);
 assert.equal(t.voiceWaveLevel(envelope,2.5,12,13),0);
 scope.window.OfflineAudioContext=class{decodeAudioData(_bytes,resolve){resolve(buffer)}};
 scope.fetch=async()=>({arrayBuffer:async()=>new ArrayBuffer(1)});
 t.data.voice_Emma={url:'data:audio/mp4;base64,abc',updatedAt:Date.now(),durationMs:5000};t.renderPreviews();
 const player=t.by('voice').querySelector('.emma-voice-home-player').firstElementChild,audio=player.querySelector('audio'),play=player.querySelector('.emma-voice-play'),bars=player.querySelector('.emma-voice-reactive').children;
 audio.paused=true;await play.onclick();await new Promise(setImmediate);
 audio.currentTime=1.5;flushFrame();assert.ok(parseFloat(bars[12].style['--level'])>90);
 audio.currentTime=2.5;flushFrame();assert.equal(bars[12].style['--level'],'6%');
 audio.currentTime=1.5;flushFrame();await play.onclick();assert.equal(bars[12].style['--level'],'6%');
 delete t.data.voice_Emma;t.renderPreviews();delete scope.fetch;delete scope.window.OfflineAudioContext;
});

test('Voice: il tap avvia il media senza aspettare la decodifica della forma d’onda',async()=>{
 let finish,decodeCount=0;scope.fetch=async()=>({arrayBuffer:async()=>new ArrayBuffer(1)});
 scope.window.OfflineAudioContext=class{decodeAudioData(_bytes,resolve){decodeCount++;finish=resolve}};
 t.data.voice_Emma={url:'data:audio/mp4;base64,abc',updatedAt:Date.now(),durationMs:5000};t.renderPreviews();
 const player=t.by('voice').querySelector('.emma-voice-home-player').firstElementChild,audio=player.querySelector('audio'),play=player.querySelector('.emma-voice-play');
 audio.dispatch('canplaythrough');await new Promise(setImmediate);assert.equal(decodeCount,1);
 audio.paused=true;await play.onclick();assert.equal(audio.paused,false);assert.equal(decodeCount,1);
 delete t.data.voice_Emma;t.renderPreviews();finish({sampleRate:1000,numberOfChannels:1,length:1000,getChannelData:()=>new Float32Array(1000)});await new Promise(setImmediate);
 assert.equal(audio.paused,true);delete scope.fetch;delete scope.window.OfflineAudioContext;
});

test('Voice: riproduzione immediata dalla memoria, pausa, seek e fine',async()=>{
 const pcm=new Float32Array(5000);pcm.fill(.36,1000,2000);
 const buffer={duration:5,sampleRate:1000,numberOfChannels:1,length:5000,getChannelData:()=>pcm};
 scope.window.OfflineAudioContext=class{decodeAudioData(_bytes,resolve){resolve(buffer)}};
 let ctx,sources=[];scope.window.AudioContext=class{
  constructor(){ctx=this;this.currentTime=0;this.state='suspended';this.destination={}}
  async resume(){this.state='running'}
  createGain(){return {gain:{value:1},connect(){},disconnect(){}}}
  createBufferSource(){let n={playbackRate:{value:1},connect(){},disconnect(){},start(_when,at){this.at=at},stop(){this.stopped=true}};sources.push(n);return n}
 };
 t.data.voice_Emma={url:'data:audio/mp4;base64,abc',updatedAt:Date.now(),durationMs:5000};t.renderPreviews();await new Promise(setImmediate);
 const player=t.by('voice').querySelector('.emma-voice-home-player').firstElementChild,audio=player.querySelector('audio'),play=player.querySelector('.emma-voice-play'),seek=player.querySelector('.emma-voice-seek'),bars=player.querySelector('.emma-voice-reactive').children;
 audio.paused=true;await play.onclick();assert.equal(sources.length,1);assert.equal(sources[0].at,0);assert.equal(audio.paused,true);
 ctx.currentTime=1.5;flushFrame();assert.equal(seek.value,'1.5');assert.ok(parseFloat(bars[12].style['--level'])>90);
 await play.onclick();assert.equal(sources[0].stopped,true);ctx.currentTime=2;flushFrame();assert.equal(seek.value,'1.5');
 seek.value='2.5';seek.oninput();await play.onclick();assert.equal(sources[1].at,2.5);ctx.currentTime=2.5;flushFrame();assert.equal(seek.value,'3');
 sources[1].onended();assert.equal(seek.value,'5');assert.equal(play.attributes['aria-label'],'Riproduci vocale');
 await play.onclick();assert.equal(sources[2].at,0);delete t.data.voice_Emma;t.renderPreviews();assert.equal(sources[2].stopped,true);
 delete scope.window.OfflineAudioContext;delete scope.window.AudioContext;
});
