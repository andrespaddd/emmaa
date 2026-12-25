(() => {
'use strict';
const MAX_PHOTOS=3, PHOTO_LIMIT=230000, ROTATE_MS=15000;
const SECTIONS=[['done','Ricettario'],['planned','Da provare'],['favorites','Preferiti']];
const isPhoto=s=>typeof s==='string'&&s.length<=PHOTO_LIMIT&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
const photosOf=r=>Array.isArray(r?.photos)?r.photos.filter(isPhoto).slice(0,MAX_PHOTOS):[];
const sorted=rows=>[...rows].sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)||a.id.localeCompare(b.id));
const sectionRows=(rows,tab)=>sorted(rows.filter(r=>tab==='favorites'?r.status==='done'&&r.favorite:r.status===tab));
const recipeCounts=rows=>rows.reduce((counts,r)=>{if(r.status==='done')counts.done++;else if(r.status==='planned')counts.planned++;return counts},{done:0,planned:0});
const slideRows=rows=>{const done=sorted(rows.filter(r=>r.status==='done'));return Array.from({length:MAX_PHOTOS},(_,i)=>done.flatMap(r=>{const src=photosOf(r)[i];return src?[{key:r.id+':'+i,src,title:r.title}]:[]})).flat()};
function recipePayload(d,author,now=Date.now()){
 const trim=(v,n)=>String(v??'').trim().slice(0,n), num=(v,max)=>Math.max(0,Math.min(max,Math.floor(Number(v)||0)));
 const ingredients=trim(d.ingredients,4000),steps=trim(d.steps,8000),title=trim(d.title,100);
 if(!title||!ingredients||!steps)throw Error('Inserisci nome, ingredienti e preparazione.');
 const status=d.status==='done'?'done':'planned';
 const date=/^\d{4}-\d{2}-\d{2}$/.test(d.date||'')?d.date:'';
 return {title,ingredients,steps,prep:num(d.prep,1440),cook:num(d.cook,1440),servings:num(d.servings,100)||2,notes:trim(d.notes,2000),date:status==='done'?date:'',status,favorite:status==='done'&&!!d.favorite,photos:photosOf(d),author,updatedAt:now};
}
async function compressPhoto(file){
 if(!file?.type?.startsWith('image/'))throw Error('Scegli un’immagine.');
 const url=URL.createObjectURL(file),img=new Image();
 try{
  await new Promise((ok,fail)=>{img.onload=ok;img.onerror=()=>fail(Error('Foto non leggibile.'));img.src=url});
  const canvas=document.createElement('canvas');
  for(let size=1100;size>=240;size=Math.floor(size*.76)){
   const scale=Math.min(1,size/Math.max(img.naturalWidth,img.naturalHeight));
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const result=canvas.toDataURL('image/jpeg',.78);
   if(isPhoto(result))return result;
  }
  throw Error('Foto troppo grande.');
 }finally{URL.revokeObjectURL(url)}
}
function create(api){
 const {node,button,motion,role,write,active}=api;
 let rows=[],connected='',unsubscribe=null,loaded=false,error='',tab='done',view='list',selected='',root=null,preview=null,label=null,slides=[],slideIndex=0,slideKey='',lastRotate=0,session=0,busy=false;
 const collection=()=>window.LoveAuth.db.collection('emmaKitchenRecipes_v1');
 const dateNow=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'});
 const btn=(s,fn,secondary=false)=>button(s,fn,'emma-action'+(secondary?' emma-secondary':''));
 function connect(key){
  if(key===connected)return;connected=key;session++;unsubscribe?.();unsubscribe=null;rows=[];loaded=false;error='';slideIndex=0;slideKey='';refreshPreview();
  if(!key)return;
  try{unsubscribe=collection().onSnapshot(s=>{
   if(connected!==key)return;rows=s.docs.map(d=>({...d.data(),id:d.id}));loaded=true;error='';refreshPreview();
   if(active()==='kitchen'&&view!=='edit'&&view!=='confirm'&&!busy)render();
  },e=>{if(connected!==key)return;loaded=false;paintCounters();error=e.code==='permission-denied'?'Our Kitchen: attiva le nuove regole Firebase per sincronizzare.':'Connessione non disponibile. Riprova.';if(active()==='kitchen'&&view!=='edit')render();});}
  catch(_){error='Connessione non disponibile.'}
 }
 function paintCounters(){
  if(!label)return;
  const counts=recipeCounts(rows),values=loaded?[counts.done,counts.planned]:['—','—'];
  const key=values.join(':');if(label.dataset.kitchenCounts===key)return;label.dataset.kitchenCounts=key;
  label.classList.add('kitchen-cover-counts');
  const icons=[
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><path d="m9.5 12 1.7 1.7 3.3-3.5"/></svg>',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 2v4m6-4v4M8 11h8m-8 4h5"/></svg>'
  ];
  label.replaceChildren();
  for(const [i,title] of ['Fatti','Da fare'].entries()){
   const item=node('span','kitchen-cover-count'),icon=node('span','kitchen-counter-icon'),num=node('strong','',String(values[i]));
   icon.innerHTML=icons[i];icon.setAttribute('aria-hidden','true');
   item.setAttribute('aria-label',(i===0?'Piatti cucinati: ':'Piatti da provare: ')+(loaded?values[i]:'non disponibili'));
   item.append(icon,num,node('span','kitchen-counter-caption',title));label.append(item);
  }
 }
 function refreshPreview(){
  paintCounters();
  const next=slideRows(rows),current=slides[slideIndex];slides=next;slideIndex=Math.max(0,slides.findIndex(s=>s.key===current?.key&&s.src===current?.src));paintSlide(false);
 }
 function paintSlide(animate){
  if(!preview||!label)return;
  const slide=slides[slideIndex],key=slide?slide.key+'|'+slide.src:'';
  if(key===slideKey&&preview.children.length)return;slideKey=key;lastRotate=Date.now();
  if(!slide){preview.replaceChildren();return;}
  const img=node('img','kitchen-cover-photo');img.src=slide.src;img.alt=slide.title;img.decoding='async';
  if(!animate||!motion()||!preview.children.length){preview.replaceChildren(img);return;}
  const old=preview.lastElementChild;preview.replaceChildren(old,img);
  img.classList.add('kitchen-cover-enter');img.addEventListener('animationend',()=>{if(img.parentNode===preview&&preview.lastElementChild===img){preview.replaceChildren(img);img.classList.remove('kitchen-cover-enter')}},{once:true});
 }
 function renderPreview(p,l){preview=p;label=l;refreshPreview();}
 function tick(){
  if(!preview||document.hidden||slides.length<2||Date.now()-lastRotate<ROTATE_MS)return;
  if(preview.closest('.emma-layout-hidden'))return;
  slideIndex=(slideIndex+1)%slides.length;paintSlide(true);
 }
 function close(){session++;root=null;view='list';selected='';busy=false;}
 function open(container){root=container;view='list';tab='done';selected='';render();}
 function go(next,id=''){if(busy)return;session++;view=next;selected=id;render();if(root?.parentNode)root.parentNode.scrollTop=0;}
 function tabs(){
  const nav=node('div','kitchen-tabs');nav.setAttribute('role','tablist');
  for(const [id,title] of SECTIONS){const b=button(title,()=>{tab=id;go('list')},'kitchen-tab');b.setAttribute('role','tab');b.setAttribute('aria-selected',String(tab===id));nav.append(b)}return nav;
 }
 function image(src,alt,cls=''){const im=node('img',cls);im.src=src;im.alt=alt;im.loading='lazy';return im;}
 function subhead(title){const h=node('div','kitchen-subhead');h.append(btn('‹ Indietro',()=>go('list'),true),node('h3','',title));return h;}
 function card(r){
  const c=button('',()=>go('recipe',r.id),'kitchen-card');const p=photosOf(r)[0];if(p)c.append(image(p,r.title,'kitchen-card-photo'));
  const info=node('div','kitchen-card-info');info.append(node('strong','',r.title),node('small','',[(r.prep+r.cook)?(r.prep+r.cook)+' min':'',r.servings+' porzioni',r.status==='done'&&r.favorite?'♥':''].filter(Boolean).join(' · ')));c.append(info,node('span','kitchen-chevron','›'));return c;
 }
 async function mutate(r,change,remove=false){
  if(busy)return false;busy=true;const token=session,key=connected;const ok=await write('kitchen',async current=>{
   if(key!==connected||!current)throw Error('Profilo cambiato.');
   const doc=collection().doc(r.id);
   await window.LoveAuth.db.runTransaction(async tx=>{const s=await tx.get(doc);if(!s.exists)throw Error('Ricetta non più disponibile.');if(remove)tx.delete(doc);else tx.update(doc,{...change(s.data()),updatedAt:Date.now()});});
  });if(token===session){busy=false;if(ok){if(remove)rows=rows.filter(x=>x.id!==r.id);go(remove?'list':'recipe',remove?'':r.id)}}return ok;
 }
 function renderRecipe(r){
  root.append(subhead(r.title));
  const images=photosOf(r);if(images.length){const gallery=node('div','kitchen-gallery');for(const src of images)gallery.append(image(src,r.title));root.append(gallery)}
  const meta=node('div','kitchen-meta');for(const [val,caption] of [[r.prep+' min','Preparazione'],[r.cook+' min','Cottura'],[r.servings,'Porzioni']]){const cell=node('div');cell.append(node('strong','',String(val)),node('small','',caption));meta.append(cell)}root.append(meta);
  root.append(node('p','kitchen-byline','Aggiunta da '+r.author+(r.date?' · '+r.date.split('-').reverse().join('/'):'')));
  const ing=node('div','kitchen-recipe-paper');ing.append(node('h3','','Ingredienti'));
  for(const line of r.ingredients.split('\n').filter(x=>x.trim())){const l=node('label','kitchen-ingredient'),check=node('input');check.type='checkbox';l.append(check,node('span','',line));ing.append(l)}root.append(ing);
  const steps=node('div','kitchen-recipe-paper');steps.append(node('h3','','Preparazione'));r.steps.split('\n').filter(x=>x.trim()).forEach((line,i)=>{const s=node('div','kitchen-step');s.append(node('span','',String(i+1)),node('p','',line));steps.append(s)});root.append(steps);
  if(r.notes){const note=node('div','kitchen-recipe-paper');note.append(node('h3','','Note'),node('p','kitchen-notes',r.notes));root.append(note)}
  const actions=node('div','kitchen-actions');if(r.status==='planned')actions.append(btn('Abbiamo cucinato!',()=>editor(r,true)));else actions.append(btn(r.favorite?'♥ Rimuovi dai preferiti':'♡ Aggiungi ai preferiti',()=>mutate(r,x=>({favorite:!x.favorite})),true));
  actions.append(btn('Modifica ricetta',()=>editor(r),true),btn('Elimina',()=>go('confirm',r.id),true));root.append(actions);
 }
 function editor(original,finish=false){
  if(busy)return;view='edit';selected=original?.id||'';const token=++session,key=connected;root.replaceChildren();const r=original||{status:tab==='planned'?'planned':'done',servings:2,photos:[]};let photos=finish?[]:photosOf(r).slice(),photoBusy=false;
  root.append(subhead(finish?'Com’è venuta?':original?'Modifica ricetta':'Nuova ricetta'));
  const form=node('form','kitchen-form'),fields={};
  function field(name,title,type,value,placeholder,max,required=false){
   const l=node('label','kitchen-field'),f=node(type==='textarea'?'textarea':'input');if(type!=='textarea')f.type=type;if(type==='textarea')f.rows=4;
   if(type==='text'||type==='textarea')f.maxLength=max;else if(type==='number'){f.min=name==='servings'?'1':'0';f.max=String(max);f.step='1'}
   f.required=required;f.value=value??'';f.placeholder=placeholder||'';l.append(node('span','',title),f);fields[name]=f;return l;
  }
  form.append(field('title','Nome del piatto','text',r.title,'Es. Pizza fatta in casa',100,true));
  const times=node('div','kitchen-form-times');times.append(field('prep','Preparazione (min)','number',r.prep??0,'',1440),field('cook','Cottura (min)','number',r.cook??0,'',1440),field('servings','Porzioni','number',r.servings??2,'',100,true));form.append(times);
  const status=finish?'done':r.status;
  if(status==='done')form.append(field('date','Data della preparazione','date',finish?dateNow():r.date||dateNow(),'',10));
  form.append(field('ingredients','Ingredienti e quantità','textarea',r.ingredients,'Es. 200 g di farina\n2 uova',4000,true),field('steps','Preparazione · un passaggio per riga','textarea',r.steps,'Es. Impasta gli ingredienti…',8000,true),field('notes','Note (facoltative)','textarea',r.notes,'Consigli, varianti, com’è venuta…',2000));
  const photoBox=node('div','kitchen-recipe-paper'),photoList=node('div','kitchen-editor-photos'),pick=node('input');pick.type='file';pick.accept='image/*';pick.multiple=true;pick.hidden=true;
  const add=btn('＋ Aggiungi foto',()=>pick.click(),true);
  function paintPhotos(){photoList.replaceChildren();for(const [i,src] of photos.entries()){const box=node('div','kitchen-photo-edit');box.append(image(src,'Foto '+(i+1)),button('×',()=>{photos.splice(i,1);paintPhotos()},'kitchen-photo-remove'));photoList.append(box)}add.disabled=photoBusy||photos.length>=MAX_PHOTOS;}
  pick.onchange=async()=>{if(photoBusy)return;photoBusy=true;paintPhotos();submit.disabled=true;try{for(const f of Array.from(pick.files||[]).slice(0,MAX_PHOTOS-photos.length)){const p=await compressPhoto(f);if(session!==token||view!=='edit')return;photos.push(p)}}catch(e){api.setStatus('kitchen',e.message,true)}finally{photoBusy=false;pick.value='';paintPhotos();submit.disabled=false}};
  photoBox.append(node('h3','',status==='done'?'Foto del risultato (facoltative)':'Foto di riferimento (facoltative)'),photoList,add,pick);form.append(photoBox);paintPhotos();
  const submit=btn('Salva ricetta',()=>{});submit.type='submit';form.append(submit);
  form.onsubmit=async e=>{e.preventDefault();if(busy||photoBusy||session!==token)return;let payload;try{payload=recipePayload({...Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value])),status,favorite:r.favorite,photos},original?.author||role())}catch(err){api.setStatus('kitchen',err.message,true);return;}
   busy=true;submit.disabled=true;const ok=await write('kitchen',async current=>{if(connected!==key||!current)throw Error('Profilo cambiato.');if(original){const doc=collection().doc(original.id);await window.LoveAuth.db.runTransaction(async tx=>{const s=await tx.get(doc);if(!s.exists)throw Error('Ricetta non più disponibile.');const old=s.data();if(old.updatedAt!==original.updatedAt)throw Error('La ricetta è stata modificata dall’altro telefono. Riaprila.');tx.set(doc,{...payload,author:old.author,favorite:status==='done'&&!!old.favorite});})}else await collection().add({...payload,author:current});});
   if(session!==token)return;busy=false;submit.disabled=false;if(ok){window.EmmaNotifications?.notify('kitchen');tab=status;go('list')}
  };root.append(form);
 }
 function render(){
  if(!root)return;root.replaceChildren();if(!role()){root.append(node('p','','Accedi al tuo profilo per usare Our Kitchen.'));return;}
  if(error){root.append(node('p','emma-widget-error',error));return;}
  if(!loaded){root.append(node('p','','Caricamento delle ricette…'));return;}
  const r=rows.find(x=>x.id===selected);
  if(view==='recipe'&&r){renderRecipe(r);return;}
  if(view==='confirm'&&r){root.append(subhead('Eliminare la ricetta?'),node('p','','La ricetta «'+r.title+'» verrà eliminata per entrambi.'),btn('Annulla',()=>go('recipe',r.id),true),btn('Elimina ricetta',()=>mutate(r,()=>({}),true)));return;}
  view='list';root.append(tabs());
  const list=sectionRows(rows,tab),head=node('div','kitchen-list-head');head.append(node('span','',list.length+' '+(list.length===1?'ricetta':'ricette')));
  if(tab!=='favorites')head.append(btn('＋ Aggiungi',()=>editor(null)));root.append(head);
  const cards=node('div','kitchen-list');for(const item of list)cards.append(card(item));root.append(cards);
  if(!list.length){const empty=node('div','kitchen-empty');empty.append(node('span','','♡'),node('strong','',tab==='done'?'Il vostro ricettario':tab==='planned'?'Cosa cuciniamo insieme?':'Le ricette del cuore'),node('p','',tab==='favorites'?'Tocca il cuore nelle ricette che avete cucinato.':tab==='done'?'Aggiungete il primo piatto che avete preparato insieme.':'Salvate i piatti che vorreste preparare.'));root.append(empty)}
 }
 return {connect,open,close,renderPreview,tick};
}
window.EmmaKitchen={create,recipePayload,sectionRows,slideRows,recipeCounts,photosOf,ROTATE_MS};
})();
