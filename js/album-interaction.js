/* Apertura dell'album con chiave e lucchetto. Nessun controllo di orientamento globale. */
(()=>{
 const book=document.querySelector('.album-cover-book');
 const key=document.getElementById('albumDraggableKey');
 const lock=document.getElementById('albumLockTarget');
 const dialog=document.getElementById('albumUnlockDialog');
 const yes=document.getElementById('albumUnlockYes');
 const no=document.getElementById('albumUnlockNo');
 const exit=document.getElementById('albumExitButton');
 const home=document.getElementById('memoriesHome');
 if(!book||!key||!lock||!dialog||!yes||!no||!exit||book.dataset.interactionReady==='1')return;
 book.dataset.interactionReady='1';
 document.body.append(dialog,exit);
 let pointer=null;
 let moved=false;
 let opening=false;
 const albumActive=()=>home&&home.dataset.section==='album';
 const shellDocument=(()=>{try{return window.parent!==window?window.parent.document:document}catch(_){return document}})();
 const dock=shellDocument.querySelector('#emmaDock')||document.querySelector('.liquid-dock-container');
 const setDockHidden=hidden=>{
  [document,shellDocument].filter((doc,index,all)=>doc&&all.indexOf(doc)===index).forEach(doc=>{doc.documentElement.classList.toggle('album-reading-mode',hidden);doc.body.classList.toggle('album-reading-mode',hidden)});
  if(!dock)return;
  if(hidden){
   dock.setAttribute('hidden','');
   dock.setAttribute('aria-hidden','true');
   dock.style.setProperty('display','none','important');
   dock.style.setProperty('visibility','hidden','important');
   dock.style.setProperty('pointer-events','none','important');
  }else{
   dock.removeAttribute('hidden');
   dock.removeAttribute('aria-hidden');
   dock.style.removeProperty('display');
   dock.style.removeProperty('visibility');
   dock.style.removeProperty('pointer-events');
  }
 };
 const resetKey=()=>{
  key.style.setProperty('--key-drag-x','0px');
  key.style.setProperty('--key-drag-y','0px');
  key.classList.remove('is-dragging');
  lock.classList.remove('is-target');
 };
 const closeQuestion=(restoreKey=false)=>{
  dialog.classList.remove('is-visible');
  dialog.setAttribute('aria-hidden','true');
  document.body.classList.remove('album-unlock-pending');
  if(restoreKey){key.style.removeProperty('visibility');key.style.removeProperty('visibility');
  key.removeAttribute('aria-hidden');}
  resetKey();
 };
 const askToOpen=()=>{
  if(!albumActive()||opening||document.body.classList.contains('album-reading-mode'))return;
  key.style.setProperty('visibility','hidden','important');
  key.setAttribute('aria-hidden','true');
  dialog.classList.add('is-visible');
  dialog.setAttribute('aria-hidden','false');
  document.body.classList.add('album-unlock-pending');
  const first=dialog.querySelector('#albumUnlockYes');
  if(first)setTimeout(()=>first.focus(),30);
 };
 const openAlbum=()=>{
  if(opening||!albumActive())return;
  opening=true;
  closeQuestion(false);
  book.classList.add('is-opening');
  lock.classList.add('is-unlocking');
  setTimeout(()=>{
   setDockHidden(true);
   book.classList.remove('is-opening');
   book.classList.add('is-open');
   lock.classList.remove('is-unlocking');
   key.setAttribute('aria-hidden','true');
   document.dispatchEvent(new CustomEvent('album:unlock-confirmed'));
   opening=false;
  },360);
 };
 const closeAlbum=()=>{
  const wasOpen=document.body.classList.contains('album-reading-mode')||opening;
  opening=false;
  closeQuestion();
  if(!wasOpen)return;
  document.body.classList.remove('album-unlock-pending');
  setDockHidden(false);
  book.classList.remove('is-open','is-opening');
  lock.classList.remove('is-unlocking','is-target');
  key.style.removeProperty('visibility');
  key.removeAttribute('aria-hidden');
  resetKey();
  document.dispatchEvent(new CustomEvent('album:close'));
 };
 yes.addEventListener('click',openAlbum);
 no.addEventListener('click',()=>closeQuestion(true));
 exit.addEventListener('click',closeAlbum);
 lock.addEventListener('click',askToOpen);
 dialog.addEventListener('click',event=>{if(event.target===dialog)closeQuestion()});
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){
   if(dialog.classList.contains('is-visible'))closeQuestion();
   else if(document.body.classList.contains('album-reading-mode'))closeAlbum();
  }
  if((event.key==='Enter'||event.key===' ')&&event.target===key){
   event.preventDefault();
   askToOpen();
  }
 });
 key.addEventListener('pointerdown',event=>{
  if(!albumActive()||document.body.classList.contains('album-reading-mode'))return;
  event.preventDefault();
  pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
  moved=false;
  key.classList.add('is-dragging');
  try{key.setPointerCapture(event.pointerId)}catch(_){}
 });
 key.addEventListener('pointermove',event=>{
  if(!pointer||event.pointerId!==pointer.id)return;
  const dx=event.clientX-pointer.x;
  const dy=event.clientY-pointer.y;
  if(Math.abs(dx)+Math.abs(dy)>8)moved=true;
  key.style.setProperty('--key-drag-x',dx+'px');
  key.style.setProperty('--key-drag-y',dy+'px');
  const a=key.getBoundingClientRect(),b=lock.getBoundingClientRect();
  const near=Math.hypot((a.left+a.width/2)-(b.left+b.width/2),(a.top+a.height/2)-(b.top+b.height/2))<Math.max(b.width,b.height)*.72;
  lock.classList.toggle('is-target',near);
 });
 const finishDrag=event=>{
  if(!pointer||event.pointerId!==pointer.id)return;
  const wasMoved=moved;
  pointer=null;
  key.classList.remove('is-dragging');
  const a=key.getBoundingClientRect(),b=lock.getBoundingClientRect();
  const near=Math.hypot((a.left+a.width/2)-(b.left+b.width/2),(a.top+a.height/2)-(b.top+b.height/2))<Math.max(b.width,b.height)*.82;
  resetKey();
  if(near&&wasMoved)askToOpen();
  else if(!wasMoved)askToOpen();
 };
 key.addEventListener('pointerup',finishDrag);
 key.addEventListener('pointercancel',event=>{if(pointer&&event.pointerId===pointer.id){pointer=null;resetKey()}});
 home&&home.addEventListener('click',event=>{
  if(event.target.closest('#memoriesTab'))closeAlbum();
 });
 document.querySelectorAll('.dock-item-btn').forEach(button=>button.addEventListener('click',()=>{
  if(button.dataset.tab!=='2')closeAlbum();
 }));
 if(home){
  new MutationObserver(()=>{
   if(home.dataset.section!=='album')closeAlbum();
  }).observe(home,{attributes:true,attributeFilter:['data-section']});
 }
 document.addEventListener('album:close',()=>{
  book.classList.remove('is-open','is-opening');
  lock.classList.remove('is-unlocking','is-target');
  key.style.removeProperty('visibility');
  key.removeAttribute('aria-hidden');
  resetKey();
 });
})();