/* Album dei ricordi: copertina con chiave e libro in doppia pagina */
(function(){
 const root=document.getElementById('memoryAlbum');if(!root)return;
 const $=id=>document.getElementById(id);
 const cover=$('albumCoverStage'),key=$('albumKey'),lock=$('albumLock'),confirmBox=$('albumConfirm'),book=$('albumOpenBook');
 const STORAGE_KEY='loveApp.album.open.v1';
 let db=null,pages=[],spread=0,unsubscribe=null,animating=false,activeSide='left',drag=null;
 const pageId=n=>'album_page_'+n;
 const getPage=n=>pages.find(p=>p.pageIndex===n)||{id:pageId(n),pageIndex:n,photos:[]};
 function isLandscapeRequired(){return window.matchMedia('(max-width: 900px) and (orientation: portrait)').matches;}
 function setOpened(open){
  localStorage.setItem(STORAGE_KEY,open?'1':'0');
  if(open){cover.classList.add('is-hidden');book.classList.add('is-open');book.setAttribute('aria-hidden','false');}
  else{book.classList.remove('is-open');book.setAttribute('aria-hidden','true');setTimeout(()=>cover.classList.remove('is-hidden'),450);}
 }
 function syncOrientation(){const blocked=isLandscapeRequired();$('albumRotateOverlay').classList.toggle('is-visible',blocked);if(blocked){cover.style.pointerEvents='none';book.style.pointerEvents='none';}else{cover.style.pointerEvents='';book.style.pointerEvents='';if(localStorage.getItem(STORAGE_KEY)==='1'&&!book.classList.contains('is-open'))setOpened(true);}}
 function connect(){
  if(!window.firebase||!firebase.firestore)return;
  const cfg={apiKey:'AIzaSyDGJJmtg1_k-_0ujE37oYqSTRPf_qhkmLo',authDomain:'emmaa-b13f5.firebaseapp.com',projectId:'emmaa-b13f5',storageBucket:'emmaa-b13f5.firebasestorage.app',messagingSenderId:'382176543301',appId:'1:382176543301:web:ff13e15f8e680c4016592c'};
  try{if(!firebase.apps.length)firebase.initializeApp(cfg);db=firebase.firestore();}catch(e){console.warn('Firebase album:',e);}
  if(!db)return;
  const start=()=>{if(unsubscribe)return;unsubscribe=db.collection('loveAppShared').where('type','==','albumPage').onSnapshot(s=>{
   pages=s.docs.map(d=>d.data()).filter(p=>Number.isInteger(p.pageIndex)&&p.pageIndex>=0).sort((a,b)=>a.pageIndex-b.pageIndex);
   if(!pages.length)pages=[{id:pageId(0),pageIndex:0,photos:[]}];
   const maxSpread=Math.max(0,Math.floor((Math.max(...pages.map(p=>p.pageIndex))+1)/2)-1);
   if(spread>Math.floor(Math.max(...pages.map(p=>p.pageIndex))/2))spread=Math.floor(Math.max(...pages.map(p=>p.pageIndex))/2);
   render();
  },e=>console.warn('Sincronizzazione album:',e));};
  if(window.LoveAuth&&typeof window.LoveAuth.ensurePageAccess==='function')window.LoveAuth.ensurePageAccess().then(ok=>{if(ok)start();});else start();
 }
 function drawFace(side,index){
  const photos=$('album'+(side==='left'?'Left':'Right')+'Photos'),count=$('album'+(side==='left'?'Left':'Right')+'Count'),number=$('album'+(side==='left'?'Left':'Right')+'Number');
  const p=getPage(index),arr=Array.isArray(p.photos)?p.photos:[];
  count.textContent='('+arr.length+'/4)';number.textContent=String(index+1);photos.innerHTML='';
  if(!arr.length){const empty=document.createElement('div');empty.className='album-photo-empty';empty.innerHTML='<i class="fa-regular fa-image"></i><strong>Un posto per i vostri momenti</strong><span>Questa pagina aspetta le vostre fotografie.</span>';photos.appendChild(empty);}
  else arr.slice(0,4).forEach((photo,i)=>{const b=document.createElement('button');b.type='button';b.className='album-photo-slot';b.setAttribute('aria-label','Ingrandisci fotografia '+(i+1));const im=document.createElement('img');im.src=photo;im.alt='Fotografia '+(i+1)+' della pagina '+(index+1);b.appendChild(im);const n=document.createElement('span');n.textContent=String(i+1).padStart(2,'0');n.className='album-photo-index';b.appendChild(n);b.addEventListener('click',()=>zoomPhoto(photo));photos.appendChild(b);});
 }
 function render(){
  const left=spread*2,right=left+1;drawFace('left',left);drawFace('right',right);
  $('albumPageCounter').textContent=(left+1)+'–'+(right+1);
  $('albumPrevPage').disabled=spread===0;
  $('albumNextPage').disabled=right>=Math.max(1,...pages.map(p=>p.pageIndex+1));
  $('albumAddPhotosLeft').disabled=(getPage(left).photos||[]).length>=4;
  $('albumAddPhotosRight').disabled=(getPage(right).photos||[]).length>=4;
 }
 function flip(direction){
  if(animating)return;
  const next=spread+(direction==='next'?1:-1),max=Math.floor(Math.max(0,...pages.map(p=>p.pageIndex))/2)+1;
  if(next<0||next>=max)return;
  animating=true;const sheet=$('albumTurnSheet');sheet.className='album-turn-sheet '+(direction==='next'?'is-turning-next':'is-turning-prev');
  setTimeout(()=>{spread=next;render();sheet.className='album-turn-sheet';animating=false;},790);
 }
 $('albumPrevPage').addEventListener('click',()=>flip('prev'));
 $('albumNextPage').addEventListener('click',()=>flip('next'));
 function compress(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>{const image=new Image();image.onerror=reject;image.onload=()=>{const canvas=document.createElement('canvas'),scale=Math.min(1,900/Math.max(image.width,image.height));canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);let quality=.62,data=canvas.toDataURL('image/jpeg',quality);while(data.length>115000&&quality>.24){quality-=.07;data=canvas.toDataURL('image/jpeg',quality);}if(data.length>145000){const small=document.createElement('canvas');small.width=Math.round(canvas.width*.72);small.height=Math.round(canvas.height*.72);small.getContext('2d').drawImage(canvas,0,0,small.width,small.height);data=small.toDataURL('image/jpeg',.32);}resolve(data);};image.src=reader.result;};reader.readAsDataURL(file);});}
 async function addPhotos(side){
  activeSide=side;const index=spread*2+(side==='right'?1:0),existing=getPage(index).photos||[],room=4-existing.length;
  if(room<=0)return;
  const input=$('albumPhotoInput');input.dataset.pageIndex=String(index);input.click();
 }
 $('albumAddPhotosLeft').addEventListener('click',()=>addPhotos('left'));
 $('albumAddPhotosRight').addEventListener('click',()=>addPhotos('right'));
 $('albumPhotoInput').addEventListener('change',async e=>{
  const files=Array.from(e.target.files||[]);e.target.value='';if(!files.length)return;
  const index=Number(e.target.dataset.pageIndex),existing=getPage(index).photos||[],room=4-existing.length;
  if(room<=0)return;
  const button=$(index%2===0?'albumAddPhotosLeft':'albumAddPhotosRight');button.disabled=true;
  try{const encoded=await Promise.all(files.slice(0,room).map(compress));const updated={id:pageId(index),type:'albumPage',pageIndex:index,photos:existing.concat(encoded),updatedAt:Date.now()};if(!db)connect();if(!db)throw Error('Database non disponibile');await db.collection('loveAppShared').doc(updated.id).set(updated,{merge:true});}
  catch(err){console.error(err);alert('Non è stato possibile salvare le foto. Controllate la connessione e riprovate.');}
  finally{render();}
 });
 $('albumAddPage').addEventListener('click',async()=>{
  if(!db)connect();if(!db){alert('Connessione non disponibile: impossibile creare una pagina.');return;}
  const next=pages.length?Math.max(...pages.map(p=>p.pageIndex))+1:0,button=$('albumAddPage');button.disabled=true;button.textContent='Creazione…';
  try{await db.collection('loveAppShared').doc(pageId(next)).set({id:pageId(next),type:'albumPage',pageIndex:next,photos:[],createdAt:Date.now()},{merge:true});spread=Math.floor(next/2);render();}
  catch(err){console.error(err);alert('Non è stato possibile creare la pagina. Riprova.');}
  finally{button.disabled=false;button.innerHTML='<i class="fa-solid fa-plus"></i> Nuova pagina';}
 });
 function showConfirm(){if(isLandscapeRequired())return;confirmBox.classList.add('is-open');confirmBox.setAttribute('aria-hidden','false');}
 function hideConfirm(){confirmBox.classList.remove('is-open');confirmBox.setAttribute('aria-hidden','true');}
 function resetKey(){key.classList.remove('is-dragging','is-near');lock.classList.remove('is-near');key.style.position='';key.style.transform='';key.style.left='';key.style.top='';key.style.right='';key.style.bottom='';}
 function nearLock(){
  const a=key.getBoundingClientRect(),b=lock.getBoundingClientRect();
  return !(a.right<b.left-25||a.left>b.right+25||a.bottom<b.top-25||a.top>b.bottom+25);
 }
 key.addEventListener('pointerdown',e=>{
  if(isLandscapeRequired()||localStorage.getItem(STORAGE_KEY)==='1')return;
  e.preventDefault();const r=key.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top};key.classList.add('is-dragging');key.setPointerCapture(e.pointerId);
 });
 key.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  key.style.position='fixed';key.style.left=(drag.left+e.clientX-drag.x)+'px';key.style.top=(drag.top+e.clientY-drag.y)+'px';key.style.right='auto';key.style.bottom='auto';key.style.transform='none';
  const near=nearLock();key.classList.toggle('is-near',near);lock.classList.toggle('is-near',near);
 });
 key.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;const near=nearLock();drag=null;
  if(near){key.classList.remove('is-dragging');showConfirm();}
  else resetKey();
 });
 key.addEventListener('pointercancel',()=>{drag=null;resetKey();});
 key.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showConfirm();}});
 $('albumConfirmNo').addEventListener('click',()=>{hideConfirm();setTimeout(resetKey,120);});
 $('albumConfirmYes').addEventListener('click',()=>{
  hideConfirm();key.classList.add('is-unlocking');lock.classList.add('is-unlocking');
  setTimeout(()=>{setOpened(true);key.classList.remove('is-unlocking');},700);
 });
 $('albumCloseBook').addEventListener('click',()=>{setOpened(false);resetKey();lock.classList.remove('is-unlocking');});
 const viewer=document.createElement('div');viewer.className='album-photo-lightbox';viewer.setAttribute('aria-hidden','true');viewer.innerHTML='<button type="button" aria-label="Chiudi foto">×</button><img alt="Fotografia ingrandita">';document.body.appendChild(viewer);
 function zoomPhoto(src){viewer.querySelector('img').src=src;viewer.classList.add('is-open');viewer.setAttribute('aria-hidden','false');}
 function closeZoom(){viewer.classList.remove('is-open');viewer.setAttribute('aria-hidden','true');}
 viewer.addEventListener('click',e=>{if(e.target===viewer||e.target.closest('button'))closeZoom();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeZoom();if(confirmBox.classList.contains('is-open'))hideConfirm();}});
 render();syncOrientation();window.addEventListener('resize',syncOrientation);window.addEventListener('orientationchange',syncOrientation);
 if(localStorage.getItem(STORAGE_KEY)==='1'&&!isLandscapeRequired())setOpened(true);
 connect();
})();