/* Album personale: contenuti inseriti dall'utente, separato dai Ricordi. */
(()=>{
 const book=document.querySelector('.album-cover-book');
 if(!book||book.dataset.pagesReady==='1')return;
 book.dataset.pagesReady='1';
 const STORE='emma_album_pages_v1';
 const fresh=()=>({pages:[{title:'',photos:[]}],spreadIndex:0});
 let state;
 try{state=JSON.parse(localStorage.getItem(STORE))||fresh()}catch(e){state=fresh()}
 if(!state||!Array.isArray(state.pages)||!state.pages.length)state=fresh();
 if(!state.pages[0])state.pages.unshift({title:'',photos:[]});
 const save=()=>{try{localStorage.setItem(STORE,JSON.stringify(state));return true}catch(e){showMessage('Spazio di memoria esaurito. Riduci il numero o la dimensione delle foto.');return false}};
 const dialog=document.createElement('div');dialog.className='album-native-dialog';dialog.innerHTML='<div class="album-dialog-card" role="dialog" aria-modal="true"><h3 class="album-dialog-title"></h3><input class="album-dialog-input" type="text" maxlength="80" autocomplete="off"><p class="album-dialog-message"></p><div class="album-dialog-actions"><button type="button" class="album-dialog-cancel">Annulla</button><button type="button" class="album-dialog-ok">Conferma</button></div></div>';document.body.appendChild(dialog);
 const dialogTitle=dialog.querySelector('.album-dialog-title'),dialogInput=dialog.querySelector('.album-dialog-input'),dialogMessage=dialog.querySelector('.album-dialog-message'),dialogCancel=dialog.querySelector('.album-dialog-cancel'),dialogOk=dialog.querySelector('.album-dialog-ok');
 let dialogResolve=null;
 const closeDialog=value=>{dialog.classList.remove('is-visible');if(dialogResolve){dialogResolve(value);dialogResolve=null}};
 dialogCancel.addEventListener('click',()=>closeDialog(null));dialog.addEventListener('click',e=>{if(e.target===dialog)closeDialog(null)});
 dialogOk.addEventListener('click',()=>closeDialog(dialogInput.hidden?true:dialogInput.value));dialogInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();closeDialog(dialogInput.value)}});
 const askTitle=(value='')=>new Promise(resolve=>{dialogTitle.textContent='Titolo della pagina';dialogMessage.textContent='Scrivi il titolo che vuoi dare a questa pagina.';dialogInput.hidden=false;dialogInput.value=value;dialogOk.textContent='Salva';dialogResolve=resolve;dialog.classList.add('is-visible');setTimeout(()=>dialogInput.focus(),50)});
 const askConfirm=message=>new Promise(resolve=>{dialogTitle.textContent='Conferma';dialogMessage.textContent=message;dialogInput.hidden=true;dialogOk.textContent='Elimina';dialogResolve=resolve;dialog.classList.add('is-visible')});
 const showMessage=message=>{let toast=document.querySelector('.album-inline-message');if(!toast){toast=document.createElement('div');toast.className='album-inline-message';document.body.appendChild(toast)}toast.textContent=message;toast.classList.add('is-visible');clearTimeout(toast._hide);toast._hide=setTimeout(()=>toast.classList.remove('is-visible'),3200)};
 const interior=document.createElement('div');interior.className='album-book-interior';interior.setAttribute('aria-label','Pagine interne dell’album');
 const toolbar=document.createElement('div');toolbar.className='album-editor-toolbar';
 const icons={
  title:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10.8-10.8a2.1 2.1 0 0 0-4-4L4 16v4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m13.5 6.5 4 4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  photo:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="10" r="1.7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m4 18 5-5 3 3 3-4 5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M18 2v5m-2.5-2.5h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  page:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h8l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 20V5a1.5 1.5 0 0 1 2-1.5Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M14 3.5V8h4M12 11v6m-3-3h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  trash:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m3 3v7m6-7v7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
 };
 const makeButton=(label,cls,fn,icon)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',label);b.title=label;b.innerHTML=icons[icon]+'<span>'+label+'</span>';b.addEventListener('click',fn);toolbar.appendChild(b);return b};
 const pageView=document.createElement('div');pageView.className='album-book-spread';
 const nav=document.createElement('div');nav.className='album-book-controls';
 const prev=document.createElement('button');prev.type='button';prev.textContent='‹';prev.setAttribute('aria-label','Pagina precedente');
 const count=document.createElement('span');
 const next=document.createElement('button');next.type='button';next.textContent='›';next.setAttribute('aria-label','Pagina successiva');
 nav.append(prev,count,next);
 const photoInput=document.createElement('input');photoInput.type='file';photoInput.accept='image/*';photoInput.multiple=true;photoInput.hidden=true;
 const currentIndices=()=>state.spreadIndex===0?[0]:[1+((state.spreadIndex-1)*2),2+((state.spreadIndex-1)*2)];
 let selectedIndex=0;
 const currentPage=()=>state.pages[selectedIndex]||state.pages[currentIndices()[0]];
 const render=()=>{
  const ids=currentIndices();pageView.replaceChildren();
  ids.forEach((id,i)=>{const data=state.pages[id];if(!data)return;const page=document.createElement('section');page.className='album-book-page '+(ids.length===1?'single':i===0?'left':'right');
   const title=document.createElement('h3');title.className='album-page-heading';title.textContent=data.title;title.hidden=!data.title;
   const grid=document.createElement('div');grid.className='album-page-grid';
   data.photos.forEach((src,n)=>{const frame=document.createElement('figure');frame.className='album-photo-slot';const img=document.createElement('img');img.src=src;img.alt='Foto '+(n+1);const remove=document.createElement('button');remove.type='button';remove.className='album-photo-remove';remove.textContent='×';remove.setAttribute('aria-label','Rimuovi foto');remove.addEventListener('click',()=>{data.photos.splice(n,1);save();render()});frame.append(img,remove);grid.appendChild(frame)});
   page.append(title,grid);page.addEventListener('click',()=>{selectedIndex=id;pageView.querySelectorAll('.album-book-page').forEach(p=>p.classList.remove('is-selected'));page.classList.add('is-selected')});if(id===selectedIndex)page.classList.add('is-selected');pageView.appendChild(page);
  });
  count.textContent=state.spreadIndex===0?'Pagina 1':('Pagine '+(state.spreadIndex*2)+'–'+(state.spreadIndex*2+1));
  prev.disabled=state.spreadIndex===0;next.disabled=state.spreadIndex>=Math.ceil((state.pages.length-1)/2);
  deletePage.disabled=state.spreadIndex===0;
 };
 const editTitle=async data=>{const value=await askTitle(data.title||'');if(value===null)return;data.title=String(value).trim();save();render()};
 const addTitle=()=>editTitle(currentPage());
 const addPhoto=()=>photoInput.click();
 photoInput.addEventListener('change',async()=>{const files=Array.from(photoInput.files||[]);for(const file of files){if(!file.type.startsWith('image/'))continue;const dataUrl=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file)});currentPage().photos.push(dataUrl)}photoInput.value='';save();render()});
 makeButton('Aggiungi / modifica titolo','album-tool-button',addTitle,'title');
 makeButton('Aggiungi foto','album-tool-button',addPhoto,'photo');
 /* Il titolo si modifica toccando due volte la pagina. */
 const addPage=makeButton('Aggiungi pagina','album-tool-button',()=>{state.pages.push({title:'',photos:[]},{title:'',photos:[]});state.spreadIndex=Math.ceil((state.pages.length-1)/2);selectedIndex=state.pages.length-2;save();render()},'page');
 const deletePage=makeButton('Elimina doppia pagina','album-tool-button danger',async()=>{if(state.spreadIndex===0)return;if(!await askConfirm('Vuoi eliminare entrambe le pagine di questa apertura?'))return;const start=1+(state.spreadIndex-1)*2;state.pages.splice(start,2);state.spreadIndex=Math.max(0,state.spreadIndex-1);selectedIndex=currentIndices()[0];save();render()},'trash');
 interior.append(toolbar,pageView,nav,photoInput);book.appendChild(interior);
 const flip=dir=>{const target=state.spreadIndex+dir;if(target<0||target>Math.ceil((state.pages.length-1)/2))return;state.spreadIndex=target;selectedIndex=currentIndices()[0];save();pageView.classList.add('is-changing');setTimeout(()=>{render();pageView.classList.remove('is-changing')},180)};
 prev.addEventListener('click',()=>flip(-1));next.addEventListener('click',()=>flip(1));
 let start=null;interior.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;start={x:e.clientX}});
 interior.addEventListener('pointerup',e=>{if(start===null)return;const dx=e.clientX-start.x;start=null;if(Math.abs(dx)>55)flip(dx<0?1:-1)});
 render();

 /* Modalità telefono: rotazione grafica interna, senza API fullscreen o avvisi del browser. */
 const isPhone=()=>matchMedia('(pointer:coarse)').matches&&(matchMedia('(max-width:900px)').matches||Math.min(screen.width,screen.height)<=900);
 const panel=document.getElementById('albumPanel');
 const rotateNotice=document.createElement('div');
 rotateNotice.className='album-rotate-notice';
 rotateNotice.innerHTML='<div class="album-rotate-card"><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="19" y="5" width="26" height="48" rx="5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M27 12h10M29 46h6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M8 23a23 23 0 0 1 38-12M46 11l1-8m-1 8-8-1M56 41A23 23 0 0 1 18 53m0 0-1 8m1-8 8 1" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><strong>Apri il diario in orizzontale</strong><span>Premi il pulsante per provare a ruotare lo schermo. Se non funziona, gira il telefono di lato.</span><button type="button" class="album-rotate-action" aria-label="Attiva modalità orizzontale"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="10" rx="2"/><path d="M8 4 5 7l3 3M16 20l3-3-3-3"/></svg>Ruota telefono</button></div>';
 document.body.appendChild(rotateNotice);
 const rotateButton=rotateNotice.querySelector('.album-rotate-action');
 const syncOrientation=()=>{
  const opened=book.classList.contains('is-open');
  const portrait=matchMedia('(orientation:portrait)').matches;
  const forced=document.body.classList.contains('album-force-landscape');
  const show=isPhone()&&opened&&portrait&&!forced;
  rotateNotice.classList.toggle('is-visible',show);
  document.body.classList.toggle('album-reading-mode',isPhone()&&opened&&(!portrait||forced));
 };
 rotateButton.addEventListener('click',()=>{
  if(!isPhone())return;
  /* Fallback affidabile: ruota il piano del diario senza forzare fullscreen verticale. */
  document.body.classList.toggle('album-force-landscape');
  syncOrientation();
 });
 window.addEventListener('orientationchange',syncOrientation);
 window.addEventListener('resize',syncOrientation);
 const bookObserver=new MutationObserver(syncOrientation);
 bookObserver.observe(book,{attributes:true,attributeFilter:['class']});
 document.addEventListener('album:close',()=>{
  rotateNotice.classList.remove('is-visible');
  document.body.classList.remove('album-reading-mode','album-force-landscape');
 });
 syncOrientation();

})();