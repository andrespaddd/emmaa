/* Album fotografico personale. I dati esistenti in emma_album_pages_v1 vengono mantenuti e migrati in modo compatibile. */
(()=>{
 const panel=document.getElementById('albumPanel');
 if(!panel||document.body.dataset.albumPagesReady==='1')return;
 document.body.dataset.albumPagesReady='1';
 const STORE='emma_album_pages_v1';
 const blankPage=()=>({title:'',photos:[]});
 const fresh=()=>({pages:[{title:'Il nostro album',photos:[]},blankPage(),blankPage()],pageIndex:0,spreadIndex:0});
 let state;
 try{state=JSON.parse(localStorage.getItem(STORE))||fresh()}catch(_){state=fresh()}
 if(!state||!Array.isArray(state.pages))state=fresh();
 state.pages=state.pages.map(page=>{
  page=page&&typeof page==='object'?page:{};
  const photos=Array.isArray(page.photos)?page.photos:[];
  return {title:String(page.title||''),photos:photos.map(photo=>{
   if(typeof photo==='string')return {src:photo,title:'',dedication:''};
   photo=photo&&typeof photo==='object'?photo:{};
   return {src:String(photo.src||photo.dataURL||photo.dataUrl||photo.image||''),title:String(photo.title||''),dedication:String(photo.dedication||photo.caption||photo.back||'')};
  }).filter(photo=>photo.src)};
 });
 if(!state.pages.length)state=fresh().pages;
 if(!state.pages[0].title)state.pages[0].title='Il nostro album';
 while(state.pages.length<3)state.pages.push(blankPage());
 if((state.pages.length-1)%2)state.pages.push(blankPage());
 state.pageIndex=Number.isInteger(state.pageIndex)?Math.max(0,Math.min(state.pageIndex,state.pages.length-1)):Number.isInteger(state.spreadIndex)&&state.spreadIndex>0?Math.min(state.pages.length-1,1+((state.spreadIndex-1)*2)):0;

 // Sincronizzazione condivisa: una pagina per documento Firestore evita il limite
 // di 1 MiB del singolo documento quando l'album contiene molte fotografie.
 const CLOUD_COLLECTION='loveAppShared';
 const CLOUD_PREFIX='album_page_v1_';
 const CLOUD_META='album_meta_v1';
 let cloudDb=null,cloudReady=false,cloudInitialised=false,cloudWriteChain=Promise.resolve();
 let cloudPageIds=new Set(),cloudSaveTimer=0,applyingRemote=false;
 let lastSavedPages=JSON.stringify(state.pages);
 function connectAlbumCloud(){
  if(!window.firebase||!firebase.firestore||!window.LoveAuth)return;
  const start=()=>{
   if(cloudDb)return;
   try{
    if(!firebase.apps.length)firebase.initializeApp({apiKey:'AIzaSyDGJJmtg_1k-_0ujE37oYqSTRPf_qhkmLo',authDomain:'emmaa-b13f5.firebaseapp.com',projectId:'emmaa-b13f5',storageBucket:'emmaa-b13f5.firebasestorage.app',messagingSenderId:'382176543301',appId:'1:382176543301:web:ff13e15f8e680c4016592c'});
    cloudDb=firebase.firestore();
    cloudDb.collection(CLOUD_COLLECTION).where('type','==','albumPage').onSnapshot({includeMetadataChanges:true},async snapshot=>{
     // Una cache vuota non prova che il cloud sia vuoto. Attendi il server.
     if(snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites)return;
     const remote=snapshot.docs.map(doc=>({id:doc.id,...doc.data()})).filter(item=>Number.isInteger(item.index)&&item.index>=0);
     cloudPageIds=new Set(remote.map(item=>item.index));
     if(!cloudInitialised){
      cloudInitialised=true;
      if(remote.length){
       const meta=await cloudDb.collection(CLOUD_COLLECTION).doc(CLOUD_META).get();
       const remotePages=remote.sort((a,b)=>a.index-b.index);
       const nextPages=[];
       remotePages.forEach(item=>{nextPages[item.index]={title:String(item.title||''),photos:Array.isArray(item.photos)?item.photos:[]}});
       state.pages=nextPages.map(page=>page||blankPage());
       if(!state.pages.length)state.pages=fresh().pages;
       while(state.pages.length<3)state.pages.push(blankPage());
       if((state.pages.length-1)%2)state.pages.push(blankPage());
       state.pageIndex=meta.exists&&Number.isInteger(meta.data().pageIndex)?Math.max(0,Math.min(meta.data().pageIndex,state.pages.length-1)):0;
       selectedIndex=state.pageIndex;
       lastSavedPages=JSON.stringify(state.pages);
       try{localStorage.setItem(STORE,JSON.stringify(state))}catch(_){}
       render();
      }else{
       await writeCloudState();
      }
      cloudReady=true;
      return;
     }
     if(applyingRemote||!remote.length)return;
     const remotePages=[];
     remote.sort((a,b)=>a.index-b.index).forEach(item=>{remotePages[item.index]={title:String(item.title||''),photos:Array.isArray(item.photos)?item.photos:[]}});
     const previous=JSON.stringify(state.pages);
     state.pages=remotePages.map(page=>page||blankPage());
     while(state.pages.length<3)state.pages.push(blankPage());
     if((state.pages.length-1)%2)state.pages.push(blankPage());
     state.pageIndex=Math.max(0,Math.min(state.pageIndex,state.pages.length-1));
     selectedIndex=state.pageIndex;
     lastSavedPages=JSON.stringify(state.pages);
       try{localStorage.setItem(STORE,JSON.stringify(state))}catch(_){}
     if(previous!==JSON.stringify(state.pages))render();
    },error=>{console.warn('Sincronizzazione album Firebase:',error);notify('Sincronizzazione non disponibile: le modifiche restano salvate su questo dispositivo.')});
   }catch(error){console.warn('Avvio sincronizzazione album:',error)}
  };
  if(typeof window.LoveAuth.ensurePageAccess==='function')window.LoveAuth.ensurePageAccess().then(ok=>{if(ok&&firebase.auth().currentUser)start()}).catch(error=>console.warn('Accesso cloud album:',error));
  else if(firebase.auth&&firebase.auth().currentUser)start();
 }
 function writeCloudState(){
  if(!cloudDb||!firebase.auth().currentUser)return Promise.resolve();
  const snapshot=JSON.parse(JSON.stringify(state));
  if(snapshot.pages.some(page=>JSON.stringify(page).length>850000)){
   notify('Una pagina contiene troppe immagini per la sincronizzazione. Riduci il numero o la dimensione delle foto.');
   return Promise.resolve();
  }
  cloudWriteChain=cloudWriteChain.then(async()=>{
   const batch=cloudDb.batch();
   snapshot.pages.forEach((page,index)=>{
    const ref=cloudDb.collection(CLOUD_COLLECTION).doc(CLOUD_PREFIX+index);
    batch.set(ref,{type:'albumPage',index,title:String(page.title||''),photos:Array.isArray(page.photos)?page.photos:[],updatedAt:Date.now()});
   });
   cloudPageIds.forEach(index=>{if(index>=snapshot.pages.length)batch.delete(cloudDb.collection(CLOUD_COLLECTION).doc(CLOUD_PREFIX+index))});
   batch.set(cloudDb.collection(CLOUD_COLLECTION).doc(CLOUD_META),{type:'albumMeta',pageIndex:snapshot.pageIndex||0,pageCount:snapshot.pages.length,updatedAt:Date.now()},{merge:true});
   await batch.commit();
  }).catch(error=>{console.warn('Salvataggio album su Firebase:',error);notify('Non è stato possibile sincronizzare l’album. Riproveremo automaticamente.')});
  return cloudWriteChain;
 }
 function scheduleCloudSave(){
  if(!cloudReady||applyingRemote)return;
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer=setTimeout(()=>writeCloudState(),350);
 }
 connectAlbumCloud();

 const save=()=>{
  try{
   state.spreadIndex=state.pageIndex===0?0:Math.ceil(state.pageIndex/2);
   localStorage.setItem(STORE,JSON.stringify(state));
   const pagesChanged=JSON.stringify(state.pages)!==lastSavedPages;
   if(pagesChanged){lastSavedPages=JSON.stringify(state.pages);scheduleCloudSave();}
   return true;
  }catch(_){notify('Non c’è abbastanza spazio per salvare altre immagini. Prova con una foto più leggera.');return false}
 };
 let noticeTimer=0;
 const notify=message=>{
  let toast=document.querySelector('.album-inline-message');
  if(!toast){toast=document.createElement('div');toast.className='album-inline-message';toast.setAttribute('role','status');document.body.appendChild(toast)}
  toast.textContent=message;
  toast.classList.add('is-visible');
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>toast.classList.remove('is-visible'),3400);
 };
 const reader=document.createElement('section');
 reader.className='album-reading-room';
 reader.setAttribute('aria-label','Il nostro album fotografico');
 reader.setAttribute('aria-hidden','true');
 const orientationIntro=document.createElement('section');
 orientationIntro.className='album-orientation-intro';
 orientationIntro.setAttribute('aria-label','Indicazioni per visualizzare l’album');
 const introMessage=document.createElement('p');
 introMessage.textContent='Per vedere meglio il vostro album, ruotate il telefono in orizzontale.';
 const introButton=document.createElement('button');
 introButton.type='button';
 introButton.className='album-orientation-button';
 introButton.textContent='Visualizza in orizzontale';
 orientationIntro.append(introMessage,introButton);
 const header=document.createElement('header');
 header.className='album-reading-header';
 const chapter=document.createElement('div');
 chapter.className='album-reading-chapter';
 chapter.innerHTML='<span class="album-reading-eyebrow">LE NOSTRE PAGINE</span><strong>Un ricordo alla volta</strong>';
 const actions=document.createElement('div');
 actions.className='album-reading-actions';
 header.append(chapter,actions);
 const toolbar=document.createElement('div');
 toolbar.className='album-editor-toolbar';
 const spread=document.createElement('div');
 spread.className='album-book-spread';
 spread.setAttribute('aria-live','polite');
 const nav=document.createElement('nav');
 nav.className='album-book-controls';
 nav.setAttribute('aria-label','Sfoglia le pagine');
 const prev=document.createElement('button');
 prev.type='button';prev.className='album-page-arrow';prev.setAttribute('aria-label','Pagina precedente');prev.innerHTML='<span aria-hidden="true">‹</span>';
 const count=document.createElement('span');count.className='album-page-count';
 const next=document.createElement('button');
 next.type='button';next.className='album-page-arrow';next.setAttribute('aria-label','Pagina successiva');next.innerHTML='<span aria-hidden="true">›</span>';
 nav.append(prev,count,next);
 const fileInput=document.createElement('input');
 fileInput.type='file';fileInput.accept='image/*';fileInput.multiple=true;fileInput.hidden=true;fileInput.setAttribute('aria-label','Scegli le fotografie');
 const dialog=document.createElement('div');
 dialog.className='album-native-dialog';
 dialog.setAttribute('aria-hidden','true');
 dialog.innerHTML='<div class="album-dialog-card" role="dialog" aria-modal="true" aria-labelledby="albumDialogTitle"><span class="album-dialog-flower" aria-hidden="true">✦</span><h2 class="album-dialog-title" id="albumDialogTitle"></h2><p class="album-dialog-message"></p><input class="album-dialog-input" type="text" maxlength="70" autocomplete="off"><div class="album-dialog-actions"><button type="button" class="album-dialog-cancel">Annulla</button><button type="button" class="album-dialog-ok">Salva</button></div></div>';
 reader.append(orientationIntro,header,toolbar,spread,nav,fileInput);
 document.body.append(reader,dialog);
 const exit=document.getElementById('albumExitButton');
 if(exit)actions.appendChild(exit);
 const dialogTitle=dialog.querySelector('.album-dialog-title');
 const dialogMessage=dialog.querySelector('.album-dialog-message');
 const dialogInput=dialog.querySelector('.album-dialog-input');
 const dialogCancel=dialog.querySelector('.album-dialog-cancel');
 const dialogOk=dialog.querySelector('.album-dialog-ok');
 let dialogResolve=null;
 const finishDialog=value=>{
  dialog.classList.remove('is-visible');
  dialog.setAttribute('aria-hidden','true');
  if(dialogResolve){const resolve=dialogResolve;dialogResolve=null;resolve(value)}
 };
 const ask=(title,message,value,ok='Salva')=>new Promise(resolve=>{
  dialogTitle.textContent=title;dialogMessage.textContent=message;
  dialogInput.value=value||'';dialogInput.hidden=false;
  dialogOk.textContent=ok;dialogResolve=resolve;
  dialog.classList.add('is-visible');dialog.setAttribute('aria-hidden','false');
  setTimeout(()=>dialogInput.focus(),30);
 });
 const confirmDelete=message=>new Promise(resolve=>{
  dialogTitle.textContent='Vuoi continuare?';dialogMessage.textContent=message;
  dialogInput.hidden=true;dialogOk.textContent='Elimina';dialogResolve=resolve;
  dialog.classList.add('is-visible');dialog.setAttribute('aria-hidden','false');
 });
 dialogCancel.addEventListener('click',()=>finishDialog(null));
 dialog.addEventListener('click',event=>{if(event.target===dialog)finishDialog(null)});
 dialogOk.addEventListener('click',()=>finishDialog(dialogInput.hidden?true:dialogInput.value));
 dialogInput.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();finishDialog(dialogInput.value)}});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&dialog.classList.contains('is-visible'))finishDialog(null)});
 const icons={
  title:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2 2 0 0 0-4-4L4 16v4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m13.5 6.5 4 4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  photo:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="10" r="1.7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m4 18 5-5 3 3 3-4 5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  page:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h8l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 20V5a1.5 1.5 0 0 1 2-1.5Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M14 3.5V8h4m-9 5h6m-3-3v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  rotate:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trash:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m3 3v7m6-7v7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
 };
 const button=(label,cls,icon,handler)=>{
  const element=document.createElement('button');
  element.type='button';element.className=cls;element.setAttribute('aria-label',label);element.title=label;
  element.innerHTML=icons[icon]+'<span>'+label+'</span>';element.addEventListener('click',handler);toolbar.appendChild(element);
  return element;
 };
 let rotated=false;
 let introDismissed=false;
 let selectedIndex=state.pageIndex;
 const media=window.matchMedia('(orientation: landscape)');
 const landscape=()=>media.matches||rotated;
 const visible=()=>document.body.classList.contains('album-reading-mode');
 const currentIndices=()=>{
  const index=Math.max(0,Math.min(state.pageIndex,state.pages.length-1));
  if(!landscape())return[index];
  if(index===0)return[0,1].filter(value=>value<state.pages.length);
  const first=index%2===0?index-1:index;
  return[first,first+1].filter(value=>value<state.pages.length);
 };
 const currentPage=()=>{const ids=currentIndices();return state.pages[ids.includes(selectedIndex)?selectedIndex:ids[0]]||state.pages[0]};
 const setWide=()=>{
  reader.classList.toggle('is-wide',landscape());
  reader.classList.toggle('is-rotated',rotated&&!media.matches);
 };
 introButton.addEventListener('click',()=>{introDismissed=true;rotated=true;setWide();render()});
 const addPhoto=()=>fileInput.click();
 const addTitle=async()=>{
  const page=currentPage();
  const old=page.title||'';
  const value=await ask(page===state.pages[0]?'Titolo dell’album':'Titolo della pagina','Scegli un titolo breve da lasciare su questa pagina.',old);
  if(value===null)return;
  page.title=String(value).trim();
  if(!save()){page.title=old;return}
  render();
 };
 const addPages=()=>{
  const ids=currentIndices();
  const first=ids[0];
  const after=first===0?1:(first%2===0?first-1:first)+2;
  state.pages.splice(after,0,blankPage(),blankPage());
  state.pageIndex=after;selectedIndex=after;
  save();render();
  notify('Due nuove pagine pronte per i vostri ricordi.');
 };
 const deletePages=async()=>{
  const ids=currentIndices();
  if(ids[0]===0)return;
  if(!await confirmDelete(ids.length===2?'Verranno eliminate le due pagine aperte e le loro fotografie.':'Verrà eliminata questa pagina e le sue fotografie.'))return;
  const oldPages=state.pages.map(page=>({title:page.title,photos:page.photos.map(photo=>({...photo}))}));
  const start=ids[0],amount=ids.length;
  state.pages.splice(start,amount);
  while(state.pages.length<3)state.pages.push(blankPage());
  if((state.pages.length-1)%2)state.pages.push(blankPage());
  state.pageIndex=Math.max(0,Math.min(start,state.pages.length-1));
  selectedIndex=state.pageIndex;
  if(!save()){state.pages=oldPages;state.pageIndex=start;return}
  render();
 };
 const wideButton=button('Vista orizzontale','album-tool-button album-rotate-button','rotate',()=>{
  if(media.matches){notify('La vista a due pagine è già attiva.');return}
  rotated=!rotated;setWide();render();
 });
 button('Titolo','album-tool-button','title',addTitle);
 button('Aggiungi foto','album-tool-button album-primary-tool','photo',addPhoto);
 button('Nuove pagine','album-tool-button','page',addPages);
 button('Elimina pagina','album-tool-button album-danger-tool','trash',deletePages);
 const createPhoto=(photo,index,pageIndex)=>{
  const card=document.createElement('article');
  card.className='album-photo-flipper';
  const inner=document.createElement('div');inner.className='album-photo-inner';
  const front=document.createElement('div');front.className='album-photo-face album-photo-front';
  const image=document.createElement('img');image.src=photo.src;image.alt=photo.title||'Fotografia del ricordo';
  const photoTitle=document.createElement('input');photoTitle.className='album-photo-title';photoTitle.type='text';photoTitle.maxLength=60;photoTitle.placeholder='Titolo della foto';photoTitle.value=photo.title||'';photoTitle.setAttribute('aria-label','Titolo della foto');
  photoTitle.addEventListener('input',()=>{
   photo.title=photoTitle.value;
   image.alt=photo.title||'Fotografia del ricordo';
   save();
  });
  const frontActions=document.createElement('div');frontActions.className='album-photo-actions';
  const flip=document.createElement('button');flip.type='button';flip.className='album-photo-flip';flip.textContent='Leggi la dedica ↻';flip.addEventListener('click',()=>card.classList.toggle('is-flipped'));
  const remove=document.createElement('button');remove.type='button';remove.className='album-photo-delete';remove.textContent='Rimuovi';remove.setAttribute('aria-label','Rimuovi foto');
  remove.addEventListener('click',async()=>{
   if(!await confirmDelete('Vuoi rimuovere questa fotografia e la sua dedica?'))return;
   const page=state.pages[pageIndex];const removed=page.photos.splice(index,1);
   if(!save()){page.photos.splice(index,0,...removed);return}
   render();
  });
  frontActions.append(flip,remove);
  front.append(image,photoTitle,frontActions);
  const back=document.createElement('div');back.className='album-photo-face album-photo-back';
  const backLabel=document.createElement('label');backLabel.className='album-dedication-label';backLabel.textContent='Una piccola dedica';
  const dedication=document.createElement('textarea');dedication.maxLength=240;dedication.placeholder='Scrivi qui le parole da tenere dietro la foto…';dedication.value=photo.dedication||'';dedication.setAttribute('aria-label','Dedica sul retro della foto');
  backLabel.appendChild(dedication);
  const backActions=document.createElement('div');backActions.className='album-photo-actions';
  const saveDedication=document.createElement('button');saveDedication.type='button';saveDedication.className='album-photo-flip album-dedication-save';saveDedication.textContent='Salva dedica';
  saveDedication.addEventListener('click',()=>{
   const before=photo.dedication||'';
   photo.dedication=dedication.value.trim();
   if(!save()){photo.dedication=before;dedication.value=before;return}
   card.classList.remove('is-flipped');notify('Dedica custodita sul retro della foto.');
  });
  const backToPhoto=document.createElement('button');backToPhoto.type='button';backToPhoto.className='album-photo-flip album-photo-back-button';backToPhoto.textContent='↻ Torna alla foto';backToPhoto.addEventListener('click',()=>card.classList.remove('is-flipped'));
  backActions.append(saveDedication,backToPhoto);
  back.append(backLabel,backActions);
  inner.append(front,back);card.appendChild(inner);
  return card;
 };
 const createPage=(index,role,single)=>{
  const data=state.pages[index];
  const page=document.createElement('article');
  page.className='album-paper '+(single?'is-single':'')+' '+role;
  page.setAttribute('aria-label',index===0?'Pagina iniziale':'Pagina '+(index+1));
  const content=document.createElement('div');content.className='album-paper-content';
  if(index===0){
   const intro=document.createElement('div');intro.className='album-intro-content';
   intro.innerHTML='<span class="album-intro-star" aria-hidden="true">✦</span><p class="album-intro-kicker">EMMA &amp; ANDREA</p>';
   const heading=document.createElement('h1');heading.className='album-intro-title';heading.textContent=data.title||'Il nostro album';
   const message=document.createElement('p');message.className='album-intro-message';message.textContent=data.photos.length?'I nostri momenti, custoditi qui.':'Questo album è tutto vostro. Aggiungete la prima foto e una dedica da ritrovare nel tempo.';
   const firstPhoto=document.createElement('button');firstPhoto.type='button';firstPhoto.className='album-intro-add';firstPhoto.innerHTML='<span aria-hidden="true">＋</span> Aggiungi la prima foto';firstPhoto.addEventListener('click',addPhoto);
   intro.append(heading,message,firstPhoto);
   content.appendChild(intro);
  }else if(data.title){
   const heading=document.createElement('h2');heading.className='album-page-heading';heading.textContent=data.title;content.appendChild(heading);
  }else{
   const hint=document.createElement('p');hint.className='album-page-prompt';hint.textContent='Una pagina nuova, pronta per un vostro momento.';content.appendChild(hint);
  }
  const grid=document.createElement('div');grid.className='album-page-grid';
  data.photos.forEach((photo,photoIndex)=>grid.appendChild(createPhoto(photo,photoIndex,index)));
  if(data.photos.length===0&&index!==0){
   const addHint=document.createElement('button');addHint.type='button';addHint.className='album-page-add-hint';addHint.innerHTML='<span aria-hidden="true">＋</span><strong>Aggiungi una foto</strong><small>La dedica potrà aspettare sul retro.</small>';addHint.addEventListener('click',addPhoto);grid.appendChild(addHint);
  }
  content.appendChild(grid);
  const footer=document.createElement('span');footer.className='album-paper-number';footer.textContent=index===0?'♥':String(index+1);
  page.append(content,footer);
  page.addEventListener('click',event=>{if(event.target.closest('button,input,textarea'))return;selectedIndex=index});
  return page;
 };
 function render(){
  if(media.matches)introDismissed=true;
  const showIntro=!media.matches&&!rotated&&!introDismissed;
  reader.classList.toggle('is-intro',showIntro);
  const ids=currentIndices();
  setWide();
  spread.classList.toggle('is-single',ids.length===1);
  spread.replaceChildren();
  ids.forEach((index,position)=>spread.appendChild(createPage(index,ids.length===1?'only':position===0?'left':'right',ids.length===1)));
  const first=ids[0];
  count.textContent=first===0?'Pagina 1':ids.length===2?'Pagine '+(ids[0]+1)+'–'+(ids[1]+1):'Pagina '+(first+1);
  prev.disabled=first===0;
  next.disabled=landscape()?first===0?state.pages.length<=1:first+2>=state.pages.length:first>=state.pages.length-1;
  const rotate=toolbar.querySelector('.album-rotate-button');
  if(rotate){
   rotate.disabled=media.matches;
   rotate.setAttribute('aria-pressed',String(rotated));
   rotate.querySelector('span').textContent=media.matches?'Orizzontale':'Ruota il libro';
  }
  reader.setAttribute('aria-hidden',String(!visible()));
  reader.classList.toggle('is-visible',visible());
  if(exit)exit.setAttribute('aria-hidden',String(!visible()));
 }
 const turn=direction=>{
  const first=currentIndices()[0];
  if(direction>0){
   if(landscape())state.pageIndex=first===0?1:first+2;
   else state.pageIndex=first+1;
  }else{
   if(landscape())state.pageIndex=first<=1?0:first-2;
   else state.pageIndex=first-1;
  }
  selectedIndex=state.pageIndex;
  save();
  spread.classList.add('is-turning');
  setTimeout(()=>{render();spread.classList.remove('is-turning')},170);
 };
 prev.addEventListener('click',()=>turn(-1));
 next.addEventListener('click',()=>turn(1));
 reader.addEventListener('click',event=>{
  if(event.target.closest('button,input,textarea'))return;
 });
 let touchStart=null;
 spread.addEventListener('pointerdown',event=>{
  if(event.target.closest('button,input,textarea'))return;
  touchStart={x:event.clientX,y:event.clientY};
 });
 spread.addEventListener('pointerup',event=>{
  if(!touchStart)return;
  const dx=event.clientX-touchStart.x,dy=event.clientY-touchStart.y;touchStart=null;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy))turn(dx<0?1:-1);
 });
 fileInput.addEventListener('change',async()=>{
  const files=Array.from(fileInput.files||[]).filter(file=>file.type.startsWith('image/'));
  fileInput.value='';
  if(!files.length)return;
  const page=currentPage();
  if(page.photos.length>=4){notify('Questa pagina può contenere al massimo quattro foto.');return}
  for(const file of files.slice(0,4-page.photos.length)){
   try{
    const src=await compressImage(file);
    const item={src:src,title:file.name.replace(/\.[^.]+$/,'').slice(0,60),dedication:''};
    page.photos.push(item);
    if(!save()){page.photos.pop();break}
   }catch(_){notify('Non riesco ad aprire una delle immagini selezionate.')}
  }
  render();
 });
 function compressImage(file){
  return new Promise((resolve,reject)=>{
   const readerFile=new FileReader();
   readerFile.onerror=reject;
   readerFile.onload=()=>{
    const image=new Image();
    image.onerror=reject;
    image.onload=()=>{
     const scale=Math.min(1,760/Math.max(image.width,image.height));
     const canvas=document.createElement('canvas');
     canvas.width=Math.max(1,Math.round(image.width*scale));
     canvas.height=Math.max(1,Math.round(image.height*scale));
     const context=canvas.getContext('2d');
     if(!context){reject(new Error('Canvas non disponibile'));return}
     context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
     context.drawImage(image,0,0,canvas.width,canvas.height);
     try{resolve(canvas.toDataURL('image/jpeg',.58))}catch(error){reject(error)}
    };
    image.src=String(readerFile.result);
   };
   readerFile.readAsDataURL(file);
  });
 }
 document.addEventListener('album:unlock-confirmed',()=>{
  rotated=false;introDismissed=false;state.pageIndex=0;selectedIndex=0;save();render();
 });
 document.addEventListener('album:close',()=>{
  rotated=false;introDismissed=false;state.pageIndex=0;selectedIndex=0;save();setWide();render();
 });
 if(media.addEventListener)media.addEventListener('change',()=>{setWide();render()});
 else media.addListener(()=>{setWide();render()});
 window.addEventListener('resize',()=>{setWide();render()});
 render();
})();