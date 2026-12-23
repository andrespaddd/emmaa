/* Our Garden and Date Roulette — coupled state, artwork and optional Home sheets. */
(() => {
'use strict';
const ROLES=['Emma','Andrea'], DATE_ENDPOINT='https://emma-ai.qyrorivolution.workers.dev';
const POTS=[['terracotta','Terracotta',1],['rose','Rosa',2],['cream','Avorio',4]];
const DECORS=[['none','Nessuna',1],['butterflies','Farfalle',2],['flowers','Fiori',3],['lantern','Lanterna',4],['stars','Stelle',6]];
const CATEGORIES=['home','food','outdoors','culture','relax','surprise'];
const FILTERS={
 setting:[['home','In casa'],['outside','Fuori']],
 destination:[['city','In città'],['nature','Natura'],['any','Indifferente']],
 budget:[['free','Gratis'],['low','0–20 €'],['medium','20–50 €'],['high','50 €+']],
 duration:[['short','1 ora'],['medium','2 ore'],['evening','Tutta la sera']],
 mood:[['romantic','Romantica'],['relax','Relax'],['adventure','Avventura'],['fun','Divertimento'],['surprise','Sorpresa']]
};
const defaultFilters=()=>({setting:'outside',destination:'any',zone:'',budget:'low',duration:'medium',mood:'romantic'});
const labelFor=(key,value)=>FILTERS[key].find(x=>x[0]===value)?.[1]||'';
const utcDay=(ms=Date.now())=>new Date(ms).toISOString().slice(0,10);
function timestampMillis(v){try{const n=v?.toMillis?.()??(v instanceof Date?v.getTime():null);return Number.isFinite(n)?n:null}catch(_){return null}}
const count=v=>Number.isSafeInteger(v)&&v>=0&&v<=10000?v:0;
function gardenState(raw={}){
 raw=raw||{};
 const emmaCount=count(raw.emmaCount),andreaCount=count(raw.andreaCount),total=emmaCount+andreaCount,level=1+Math.floor(total/4);
 const allowed=(options,key)=>options.some(x=>x[0]===key&&level>=x[2]);
 return {emmaCount,andreaCount,emmaAt:raw.emmaAt||null,andreaAt:raw.andreaAt||null,pot:allowed(POTS,raw.pot)?raw.pot:'terracotta',decor:allowed(DECORS,raw.decor)?raw.decor:'none'};
}
function gardenStats(raw,now=Date.now()){
 const g=gardenState(raw),total=g.emmaCount+g.andreaCount,level=1+Math.floor(total/4),progress=(total%4)*25;
 const watered=r=>{const t=timestampMillis(r==='Emma'?g.emmaAt:g.andreaAt);return t!==null&&utcDay(t)===utcDay(now)};
 return {...g,level,progress,stage:Math.min(4,level),watered:{Emma:watered('Emma'),Andrea:watered('Andrea')}};
}
function waterGardenData(raw,role,now,stamp){
 if(!ROLES.includes(role))throw Error('Profilo non valido.');
 const g=gardenStats(raw,now);if(g.watered[role])throw Error('Hai già annaffiato oggi.');
 const next=gardenState(raw),key=role==='Emma'?'emma':'andrea';
 if(next[key+'Count']>=10000)throw Error('Il giardino ha raggiunto il limite di cure.');
 next[key+'Count']++;next[key+'At']=stamp;return {...next,updatedAt:stamp};
}
function decorateGardenData(raw,kind,value,stamp){
 const g=gardenStats(raw);const options=kind==='pot'?POTS:kind==='decor'?DECORS:null;
 if(!options?.some(x=>x[0]===value&&g.level>=x[2]))throw Error('Decorazione ancora da sbloccare.');
 return {...gardenState(raw),[kind]:value,updatedAt:stamp};
}
function normalizeFilters(raw={}){
 const out=defaultFilters();for(const key of Object.keys(FILTERS))if(FILTERS[key].some(x=>x[0]===raw[key]))out[key]=raw[key];
 out.zone=out.setting==='outside'?String(raw.zone||'').trim().slice(0,80):'';
 if(out.setting==='home')out.destination='any';return out;
}
function normalizeIdea(raw){
 if(!raw||typeof raw.title!=='string'||typeof raw.description!=='string'||!CATEGORIES.includes(raw.category))return null;
 const title=raw.title.trim(),description=raw.description.trim();if(!title||title.length>75||!description||description.length>350)return null;
 return {title,description,category:raw.category};
}
async function requestDateIdea({user,filters,history=[],signal,fetcher=fetch}){
 if(!user?.getIdToken)throw Error('Accedi prima di usare la roulette.');
 const token=await user.getIdToken();
 const response=await fetcher(DATE_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({section:'date-roulette',filters:normalizeFilters(filters),history:history.slice(-8)}),signal});
 const payload=await response.json().catch(()=>({})),idea=normalizeIdea(payload.idea);
 if(!response.ok||!payload.success||!idea)throw Error(payload.error||'L’AI non è disponibile. Riprova tra poco.');
 return idea;
}
function create(api){
 const {node,button,motion,role,ref,write,changeWish,setStatus,getData,active,renderDetail,docError}=api;
 let gardenPreviewLevel=0;
 let gardenBusy=false,gardenDecorOpen=false,gardenFx=false,gardenFxTimer=0,session=null,filters=defaultFilters(),lastDay=utcDay();
 const serverStamp=()=>window.firebase.firestore.FieldValue.serverTimestamp();
 function gardenArt(g,compact=false){
  const scene=node('div','emma-garden-scene'+(compact?' compact':'')+(gardenFx&&!compact?' is-watering':''));scene.dataset.pot=g.pot;
  const sprite=node('div','emma-garden-sprite');sprite.dataset.stage=String(g.stage);sprite.setAttribute('role','img');sprite.setAttribute('aria-label','Giardino al livello '+g.level);
  const tint=node('div','emma-garden-pot-tint');tint.dataset.stage=String(g.stage);tint.setAttribute('aria-hidden','true');
  scene.append(sprite,tint);
  if(g.decor!=='none'){
   const decor=node('div','emma-garden-decor '+g.decor,g.decor==='butterflies'?'🦋':g.decor==='flowers'?'🌼':g.decor==='lantern'?'🏮':'✦');decor.setAttribute('aria-hidden','true');scene.append(decor);
  }
  if(!compact&&gardenFx){const drops=node('div','emma-garden-water');for(let i=0;i<7;i++){const drop=node('i');drop.style.setProperty('--i',String(i));drops.append(drop)}scene.append(drops);}
  return scene;
 }
 function wheel(compact=false){
  const shell=node('div','emma-roulette-wheel'+(compact?' compact':'')),disc=node('div','emma-roulette-disc');
  for(const [i,symbol] of ['⌂','🍦','🧺','🎬','☕','♡'].entries()){
   const item=node('span','emma-roulette-symbol',symbol);item.style.setProperty('--angle',String(i*60+30)+'deg');disc.append(item);
  }
  disc.append(node('span','emma-roulette-hub'));shell.append(disc,node('span','emma-roulette-pointer'));shell.setAttribute('aria-hidden','true');return shell;
 }
 function renderPreview(id,preview,label){
  if(id==='garden'){
   const g=gardenStats(getData('garden')),key=[g.stage,g.pot,g.decor,g.level,g.progress].join(':');
   if(preview.dataset.renderKey!==key){preview.dataset.renderKey=key;preview.replaceChildren(gardenArt(g,true));}
   label.textContent='Livello '+g.level+' · Il vostro giardino';
  }else if(id==='date'){
   if(!preview.dataset.renderKey){preview.dataset.renderKey='wheel';preview.replaceChildren(wheel(true));}
   const latest=normalizeIdea(getData('date'));label.textContent=latest?latest.title:'Un’idea per voi';
  }
 }
 function updateGarden(){if(active()==='garden')renderDetail();}
 async function water(){
  if(gardenBusy)return;gardenBusy=true;gardenFx=true;updateGarden();
  const ok=await write('garden',async r=>{
   await window.LoveAuth.db.runTransaction(async tx=>{
    const doc=ref('garden'),snap=await tx.get(doc);if(role()!==r)throw Error('Il profilo è cambiato.');
    const next=waterGardenData(snap.exists?snap.data():{},r,Date.now(),serverStamp());tx.set(doc,next);
   });
  });
  gardenBusy=false;gardenFx=ok;updateGarden();clearTimeout(gardenFxTimer);
  gardenFxTimer=setTimeout(()=>{gardenFx=false;updateGarden()},ok?1800:0);
 }
 async function decorate(kind,value){
  if(gardenBusy)return;gardenBusy=true;updateGarden();
  await write('garden',async r=>window.LoveAuth.db.runTransaction(async tx=>{
   const doc=ref('garden'),snap=await tx.get(doc);if(role()!==r)throw Error('Il profilo è cambiato.');
   if(!snap.exists)throw Error('Annaffia il giardino prima di decorarlo.');
   tx.set(doc,decorateGardenData(snap.data(),kind,value,serverStamp()));
  }));gardenBusy=false;updateGarden();
 }
 function renderGarden(live){
  const g=gardenStats(getData('garden')),error=docError('garden');
  const preview=gardenPreviewLevel?gardenStats({emmaCount:(gardenPreviewLevel-1)*4,pot:gardenPreviewLevel>=4?'cream':gardenPreviewLevel>=2?'rose':'terracotta',decor:gardenPreviewLevel>=6?'stars':gardenPreviewLevel>=4?'lantern':gardenPreviewLevel>=3?'flowers':gardenPreviewLevel>=2?'butterflies':'none'}):g;
  live.append(gardenArt(preview));
  const demo=node('div','emma-garden-options');
  demo.append(node('h3','','Anteprima temporanea dei livelli'),node('p','emma-garden-note','Solo anteprima: non modifica il giardino condiviso. Dal livello 4 la pianta mantiene la stessa forma.'));
  const levels=node('div','emma-extra-chips');
  for(const n of [0,1,2,3,4,5,6]){
   const b=button(n?'Livello '+n:'Reale',()=>{gardenPreviewLevel=n;updateGarden()},'emma-extra-chip');
   b.setAttribute('aria-pressed',String(gardenPreviewLevel===n));levels.append(b);
  }
  demo.append(levels);live.append(demo);
  const stats=node('div','emma-garden-stats'),line=node('div','emma-garden-level'),progress=node('div','emma-garden-progress'),fill=node('span');line.append(node('strong','',(gardenPreviewLevel?'Anteprima · Livello ':'Livello ')+preview.level),node('small','',preview.progress+' / 100'));fill.style.width=preview.progress+'%';progress.append(fill);stats.append(line,progress);
  const people=node('div','emma-garden-people');for(const r of ROLES){const person=node('span','emma-garden-person'+(g.watered[r]?' done':''),r+(g.watered[r]?' ✓':' · da curare'));people.append(person)}stats.append(people);live.append(stats);
  const actions=node('div','emma-garden-actions'),waterBtn=button(g.watered[role()]?'Già annaffiato oggi':'💧 Annaffia',water),decorBtn=button('✿ Decora',()=>{gardenDecorOpen=!gardenDecorOpen;updateGarden()},'emma-action emma-secondary');
  waterBtn.disabled=!!gardenPreviewLevel||gardenBusy||!role()||!!error||g.watered[role()];decorBtn.disabled=!!gardenPreviewLevel;decorBtn.setAttribute('aria-expanded',String(gardenDecorOpen));actions.append(waterBtn,decorBtn);live.append(actions);
  if(error)live.append(node('p','emma-widget-error',error));
  if(gardenDecorOpen&&!gardenPreviewLevel){
   const area=node('div','emma-garden-options');for(const [kind,title,options] of [['pot','Vaso',POTS],['decor','Decorazioni',DECORS]]){
    area.append(node('h3','',title));const row=node('div','emma-extra-chips');
    for(const [value,name,unlock] of options){const locked=g.level<unlock,btn=button(locked?name+' · Lv '+unlock:name,()=>decorate(kind,value),'emma-extra-chip');btn.disabled=locked||gardenBusy||!role()||!!error||!getData('garden')?.updatedAt;btn.setAttribute('aria-pressed',String(g[kind]===value));row.append(btn)}area.append(row);
   }live.append(area);
  }
  live.append(node('p','emma-garden-note','Una cura al giorno per ciascuno, senza perdere i progressi.'));
 }
 function optionGroup(key,title,onChange){
  const group=node('div','emma-date-field'),heading=node('strong','',title),row=node('div','emma-extra-chips');group.append(heading,row);
  for(const [value,label] of FILTERS[key]){
   const btn=button(label,()=>{filters[key]=value;for(const child of row.children)child.setAttribute('aria-pressed',String(child.dataset.value===value));onChange?.()},'emma-extra-chip');
   btn.dataset.value=value;btn.setAttribute('aria-pressed',String(filters[key]===value));row.append(btn)
  }
  return group;
 }
 function buildDate(body){
  cancelDate();const s={history:[],busy:false,controller:null,body,result:null};session=s;
  const form=node('div','emma-date-form'),art=wheel();s.wheel=art;form.append(art);
  const outside=node('div','emma-date-outside'),change=()=>outside.hidden=filters.setting!=='outside';
  form.append(optionGroup('setting','Dove siete?',change));outside.append(optionGroup('destination','Dove vi va?'));
  const zoneLabel=node('label','emma-date-field'),zone=node('input');zone.type='text';zone.maxLength=80;zone.placeholder='Es. Milano (facoltativo)';zone.value=filters.zone;zone.setAttribute('aria-label','Zona o città');zone.addEventListener('input',()=>filters.zone=zone.value);zoneLabel.append(node('strong','','Zona o città'),zone);outside.append(zoneLabel);form.append(outside);change();
  form.append(optionGroup('budget','Budget totale'),optionGroup('duration','Quanto tempo?'),optionGroup('mood','Che atmosfera?'));
  const generate=button('✦ Gira la roulette',()=>spin(s),'emma-action emma-date-generate');s.generate=generate;form.append(generate);form.append(node('small','emma-date-ai-note','Idee generate con l’AI'));body.append(form);
  const result=node('div','emma-date-result');s.result=result;body.append(result);
 }
 function showDateResult(s,idea,chosen){
  const out=s.result;out.replaceChildren();out.classList.remove('is-revealed');
  const art=node('div','emma-date-illustration');art.dataset.category=idea.category;art.setAttribute('aria-hidden','true');
  const title=node('h3','emma-date-result-title',idea.title),desc=node('p','emma-date-result-copy',idea.description),meta=node('div','emma-date-meta');
  meta.append(node('span','',labelFor('duration',chosen.duration)),node('span','',labelFor('budget',chosen.budget)));
  const accept=button('Facciamolo!',async()=>{
   accept.disabled=true;
   const ok=await write('date',r=>ref('date').set({...idea,budget:chosen.budget,duration:chosen.duration,author:r,updatedAt:serverStamp()}));
   if(session===s){accept.disabled=false;if(ok){accept.textContent='✓ Idea scelta';accept.disabled=true}}
  },'emma-action emma-date-generate');
  const again=button('↻ Altra idea',()=>spin(s),'emma-action emma-secondary'),save=button('♡ Salva nella Wishlist',async()=>{
   save.disabled=true;
   const ok=await write('date',async r=>changeWish(items=>{
    if(items.some(x=>x.text===idea.title))return items;
    if(items.length>=60)throw Error('La lista può contenere al massimo 60 desideri.');
    return [...items,{id:crypto.randomUUID?.()||Date.now()+'-'+Math.random(),text:idea.title,done:false,author:r}];
   }));
   if(session===s){save.disabled=false;if(ok){save.textContent='✓ Salvata';save.disabled=true}}
  },'emma-action emma-secondary');
  const actions=node('div','emma-date-result-actions');actions.append(again,save);out.append(art,title,desc,meta,accept,actions);
  if(docError('date')){accept.disabled=true;out.append(node('p','emma-widget-error',docError('date')))}
  requestAnimationFrame(()=>{if(session===s){out.classList.add('is-revealed');out.scrollIntoView?.({behavior:motion()?'smooth':'auto',block:'nearest'})}});
 }
 async function spin(s){
  if(session!==s||s.busy)return;const r=role();if(!r){setStatus('date','Accedi per usare la roulette.',true);return;}
  s.busy=true;s.generate.disabled=true;s.generate.textContent='Cerco un’idea…';s.result.replaceChildren();s.wheel.classList.add('is-spinning');
  const chosen=normalizeFilters(filters),controller=new AbortController();s.controller=controller;const timeout=setTimeout(()=>controller.abort(),25000);
  setStatus('date','L’AI sta preparando la vostra idea…');
  try{
   const [idea]=await Promise.all([requestDateIdea({user:window.LoveAuth.auth.currentUser,filters:chosen,history:s.history,signal:controller.signal}),new Promise(resolve=>setTimeout(resolve,motion()?900:0))]);
   if(session!==s||role()!==r||controller.signal.aborted)return;
   s.history=[...s.history,idea.title].slice(-8);s.wheel.dataset.result=idea.category;
   const disc=s.wheel.querySelector('.emma-roulette-disc');let current=0;
   if(disc&&motion()){try{const matrix=new DOMMatrix(getComputedStyle(disc).transform);current=(Math.atan2(matrix.b,matrix.a)*180/Math.PI+360)%360}catch(_){}}
   s.wheel.classList.remove('is-spinning');
   if(disc&&motion()){
    const angle=(360-(CATEGORIES.indexOf(idea.category)*60+30))%360,end=current+720+(angle-current+360)%360;disc.style.transform='rotate('+angle+'deg)';disc.animate?.([{transform:'rotate('+current+'deg)'},{transform:'rotate('+end+'deg)'}],{duration:930,easing:'cubic-bezier(.15,.82,.16,1)'});
    await new Promise(resolve=>setTimeout(resolve,950));
   }else if(disc)disc.style.transform='rotate('+((360-(CATEGORIES.indexOf(idea.category)*60+30))%360)+'deg)';
   if(session!==s||role()!==r)return;
   showDateResult(s,idea,chosen);setStatus('date','Idea generata. Scegliete voi!');
  }catch(e){if(session===s)setStatus('date',e.name==='AbortError'?'La richiesta è scaduta. Riprova.':e.message||'AI non disponibile.',true);}
  finally{clearTimeout(timeout);if(session===s){s.busy=false;s.controller=null;s.wheel.classList.remove('is-spinning');s.generate.disabled=false;s.generate.textContent='✦ Gira la roulette';}}
 }
 function renderDate(live){
  const plan=normalizeIdea(getData('date'));if(!plan)return;
  const card=node('div','emma-date-plan');card.append(node('small','','Ultima idea scelta insieme'),node('strong','',plan.title),node('p','',plan.description));live.append(card);
 }
 function cancelDate(){if(session?.controller)session.controller.abort();session=null;}
 return {
  renderPreview,build(id,body){if(id==='date')buildDate(body);else if(id==='garden')gardenDecorOpen=false;},
  render(id,live){if(id==='garden')renderGarden(live);else if(id==='date')renderDate(live);},
  close(){cancelDate();gardenDecorOpen=false;gardenPreviewLevel=0;},
  tick(){const day=utcDay();if(day!==lastDay){lastDay=day;updateGarden();}}
 };
}
window.EmmaExtraWidgets={create,gardenState,gardenStats,waterGardenData,decorateGardenData,normalizeFilters,normalizeIdea,requestDateIdea,utcDay,FILTERS,POTS,DECORS};
})();
