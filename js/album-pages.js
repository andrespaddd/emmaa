/* Album personale: contenuti inseriti dall'utente, separato dai Ricordi. */
(()=>{
 // Rimuove eventuali classi residue della vecchia modalità landscape virtuale.
 document.body.classList.remove('album-reading-mode','album-virtual-landscape');
 const book=document.querySelector('.album-cover-book');
 if(!book||book.dataset.pagesReady==='1')return;
 book.dataset.pagesReady='1';
 document.addEventListener('album:close',()=>{document.body.classList.remove('album-virtual-landscape');setPageIndex(0);selectedIndex=0;save();render()});
 document.addEventListener('album:unlock-confirmed',()=>{setPageIndex(0);selectedIndex=0;save();render()});
 const STORE='emma_album_pages_v1';
 const fresh=()=>({pages:[{title:'',photos:[]}],spreadIndex:0,pageIndex:0});
 let state;
 try{state=JSON.parse(localStorage.getItem(STORE))||fresh()}catch(e){state=fresh()}
 if(!state||!Array.isArray(state.pages)||!state.pages.length)state=fresh();
 if(!state.pages[0])state.pages.unshift({title:'',photos:[]});
 if(!Number.isInteger(state.pageIndex))state.pageIndex=state.spreadIndex===0?0:1+((state.spreadIndex-1)*2);
 const setPageIndex=value=>{state.pageIndex=value;state.spreadIndex=value===0?0:Math.ceil(value/2)};
 setPageIndex(state.pageIndex);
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
  rotate:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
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
 const isLandscape=()=>document.body.classList.contains('album-virtual-landscape')||window.matchMedia('(orientation: landscape)').matches;
 const currentIndices=()=>{const page=Math.max(0,Math.min(state.pageIndex,state.pages.length-1));if(!isLandscape()||page===0)return[page];const first=page%2===0?page-1:page;return[first,first+1].filter(index=>index<state.pages.length)};
 let selectedIndex=0;
 const currentPage=()=>state.pages[selectedIndex]||state.pages[currentIndices()[0]];
 const render=()=>{
  const ids=currentIndices();pageView.classList.toggle('is-single-page',ids.length===1);pageView.replaceChildren();
  ids.forEach((id,i)=>{const data=state.pages[id];if(!data)return;const page=document.createElement('section');page.className='album-book-page '+(ids.length===1?'single':i===0?'left':'right');
   const title=document.createElement('h3');title.className='album-page-heading';title.textContent=data.title;title.hidden=!data.title;
   if(id===0){
    const engraved=document.createElement('div');engraved.className='album-engraved-intro';
    engraved.innerHTML='<span class="album-engraved-star" aria-hidden="true">✦</span><h2>Il nostro album</h2><p>Premi il pulsante per ruotare virtualmente il libro in orizzontale e vedere meglio tutte le pagine e le fotografie.</p><button type="button" class="album-engraved-turn">Ruota il libro <span aria-hidden="true">↻</span></button>';
    engraved.querySelector('.album-engraved-turn').addEventListener('click',e=>{e.stopPropagation();document.body.classList.add('album-reading-mode','album-virtual-landscape')});
    page.appendChild(engraved);
   }
   const grid=document.createElement('div');grid.className='album-page-grid';
   data.photos.forEach((src,n)=>{const frame=document.createElement('figure');frame.className='album-photo-slot';const img=document.createElement('img');img.src=src;img.alt='Foto '+(n+1);const remove=document.createElement('button');remove.type='button';remove.className='album-photo-remove';remove.textContent='×';remove.setAttribute('aria-label','Rimuovi foto');remove.addEventListener('click',()=>{data.photos.splice(n,1);save();render()});frame.append(img,remove);grid.appendChild(frame)});
   page.append(title,grid);page.addEventListener('click',()=>{selectedIndex=id;pageView.querySelectorAll('.album-book-page').forEach(p=>p.classList.remove('is-selected'));page.classList.add('is-selected')});if(id===selectedIndex)page.classList.add('is-selected');pageView.appendChild(page);
  });
  const first=ids[0];
  count.textContent=ids.length===2?('Pagine '+(ids[0]+1)+'–'+(ids[1]+1)):('Pagina '+(first+1));
  prev.disabled=isLandscape()?first===0||first===1:first===0;
  next.disabled=isLandscape()?(first===0?state.pages.length<=1:first+2>=state.pages.length):first>=state.pages.length-1;
  deletePage.disabled=first===0;
 };
 const editTitle=async data=>{const value=await askTitle(data.title||'');if(value===null)return;const previous=data.title||'';const next=String(value).trim();if(next===previous)return;data.title=next;if(!save())data.title=previous;render()};
 const addTitle=()=>editTitle(currentPage());
 const addPhoto=()=>photoInput.click();
 photoInput.addEventListener('change',async()=>{const files=Array.from(photoInput.files||[]);for(const file of files){if(!file.type.startsWith('image/'))continue;const dataUrl=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file)});currentPage().photos.push(dataUrl)}photoInput.value='';save();render()});
 makeButton('Aggiungi / modifica titolo','album-tool-button',addTitle,'title');
 makeButton('Aggiungi foto','album-tool-button',addPhoto,'photo');
 const addPage=makeButton('Aggiungi pagina','album-tool-button',()=>{state.pages.push({title:'',photos:[]},{title:'',photos:[]});setPageIndex(state.pages.length-2);selectedIndex=state.pageIndex;save();render()},'page');
 const deletePage=makeButton('Elimina doppia pagina','album-tool-button danger',async()=>{const start=currentIndices()[0];if(start===0)return;if(!await askConfirm('Vuoi eliminare le pagine di questa apertura?'))return;const count=isLandscape()?2:1;state.pages.splice(start,count);setPageIndex(Math.max(0,start-count));selectedIndex=state.pageIndex;save();render()},'trash');
 makeButton('Torna alla vista iniziale','album-tool-button album-rotate-back-button',()=>document.body.classList.remove('album-virtual-landscape'),'rotate');
 interior.append(toolbar,pageView,nav,photoInput);book.appendChild(interior);
 const flip=dir=>{const first=currentIndices()[0],landscape=isLandscape();const target=dir>0?(landscape?(first===0?1:first+2):first+1):(landscape?(first<=1?0:first-2):first-1);if(target<0||target>=state.pages.length)return;setPageIndex(target);selectedIndex=target;save();pageView.classList.add('is-changing');setTimeout(()=>{render();pageView.classList.remove('is-changing')},180)};
 prev.addEventListener('click',()=>flip(-1));next.addEventListener('click',()=>flip(1));
 let start=null;interior.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;start={x:e.clientX}});
 interior.addEventListener('pointerup',e=>{if(start===null)return;const dx=e.clientX-start.x;start=null;if(Math.abs(dx)>55)flip(dx<0?1:-1)});
 render();
 // Mantiene la paginazione coerente tra vista verticale e orizzontale.
 const albumLayoutObserver=new MutationObserver(()=>render());
 albumLayoutObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
 const orientationQuery=window.matchMedia('(orientation: landscape)');
 if(orientationQuery.addEventListener)orientationQuery.addEventListener('change',render);else orientationQuery.addListener(render);
 window.addEventListener('resize',render);
})();
