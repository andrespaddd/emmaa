const STORAGE_KEYS = {
            selectedUser: 'loveApp_selectedUser_v1',
            primaryColor: 'loveApp_primaryColor_v1',
            secondaryColor: 'loveApp_secondaryColor_v1',
            inkMode: 'loveApp_inkMode_v1'
        };

        const PAGE_ROUTES = ['app.html', 'carteapp.html', 'cuoreapp.html', 'giochiapp.html'];
        let activeTab = 2;
        let pillStretchTimeout = null;

        const tabBtns = document.querySelectorAll('.dock-item-btn');
        const liquidPill = document.getElementById('liquidPill');

        function softVibrate(ms = 15) {
            try {
                if (navigator.vibrate) navigator.vibrate(ms);
            } catch (e) {}
        }

        // Sincronizza automaticamente i colori scelti dall'utente nel profilo
        function syncThemeFromStorage() {
            const pHex = localStorage.getItem(STORAGE_KEYS.primaryColor) || '#F4A8C4';
            const sHex = localStorage.getItem(STORAGE_KEYS.secondaryColor) || '#E56B9A';
            const mode = localStorage.getItem(STORAGE_KEYS.inkMode) || 'default';

            const root = document.documentElement;
            root.style.setProperty('--primary-color', pHex);
            root.style.setProperty('--secondary-color', sHex);
            root.style.setProperty('--bg-pink', `color-mix(in srgb, ${pHex} 22%, #FFFFFF)`);
            root.style.setProperty('--orb-1', `color-mix(in srgb, ${pHex} 68%, #FFFFFF)`);
            root.style.setProperty('--orb-2', `color-mix(in srgb, ${sHex} 52%, ${pHex})`);
            root.style.setProperty('--memory-bg-top', `color-mix(in srgb, ${sHex} 42%, #24101c)`);
            root.style.setProperty('--memory-bg-mid', `color-mix(in srgb, ${pHex} 24%, #21131e)`);
            root.style.setProperty('--memory-bg-bottom', `color-mix(in srgb, ${sHex} 12%, #17151d)`);
            root.style.setProperty('--memory-accent', sHex);
            root.style.setProperty('--memory-accent-soft', pHex);

            if (mode === 'white') {
                root.style.setProperty('--ink-color', '#FFFFFF');
                root.style.setProperty('--ink-soft', 'rgba(255, 255, 255, 0.78)');
            } else if (mode === 'black') {
                root.style.setProperty('--ink-color', '#141416');
                root.style.setProperty('--ink-soft', 'rgba(20, 20, 22, 0.68)');
            } else {
                root.style.setProperty('--ink-color', '#6E1E3B');
                root.style.setProperty('--ink-soft', 'rgba(110, 30, 59, 0.68)');
            }
        }

        function goToAppPage(index) {
            if (index === activeTab) return;
            activeTab = index;

            liquidPill.classList.add('is-stretching');
            clearTimeout(pillStretchTimeout);
            pillStretchTimeout = setTimeout(() => {
                liquidPill.classList.remove('is-stretching');
            }, 230);

            liquidPill.style.transform = `translateX(${index * 100}%)`;

            tabBtns.forEach((btn, idx) => {
                const isSel = idx === index;
                btn.classList.toggle('is-active', isSel);
                btn.setAttribute('aria-selected', isSel ? 'true' : 'false');
            });

            softVibrate(15);
            const targetUrl = PAGE_ROUTES[index];
            if (targetUrl) {
                window.navigateAppPage(index);
            }
        }

        tabBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-tab'), 10);
                goToAppPage(idx);
            });
        });

        window.addEventListener('storage', syncThemeFromStorage);
        syncThemeFromStorage();

        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
            });
        }

/* Memories: creazione, dettagli e sincronizzazione */
(function(){
 const $=id=>document.getElementById(id),home=$('memoriesHome'),editor=$('memoryEditor'),form=$('memoryForm');if(!home||!editor||!form)return;
 const addButton=$('addMemoryBtn');document.body.appendChild(addButton);
 const title=$('memoryTitle'),body=$('memoryText'),dateInput=$('memoryDateInput'),dateLabel=$('memoryDateLabel'),photoInput=$('memoryPhotoInput'),photoPreview=$('memoryPhotoPreview'),placeInput=$('memoryPlaceInput'),gpsStatus=$('memoryGpsStatus'),detailModal=$('memoryDetailModal');
 let selectedPhotos=[],selectedLocation=null,memories=[],unsubscribe=null,db=null,editingMemoryId=null,currentDetailMemory=null,coverPhoto='';

        function openEmmaDatePicker(initialValue, onSelect) {
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const parse = (value) => {
                const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
                return m ? new Date(Number(m[1]), Number(m[2])-1, Number(m[3])) : new Date(today);
            };
            let shown = parse(initialValue);
            let selected = initialValue || '';
            const overlay = document.createElement('div');
            overlay.className = 'emma-date-picker-backdrop';
            overlay.innerHTML = '<section class="emma-date-picker" role="dialog" aria-modal="true" aria-label="Scegli una data"><header class="emma-date-picker-head"><button type="button" data-month="-1" aria-label="Mese precedente">‹</button><strong data-month-label></strong><button type="button" data-month="1" aria-label="Mese successivo">›</button></header><div class="emma-date-picker-weekdays"><span>Lun</span><span>Mar</span><span>Mer</span><span>Gio</span><span>Ven</span><span>Sab</span><span>Dom</span></div><div class="emma-date-picker-days"></div><footer><button type="button" data-cancel>Annulla</button><button type="button" data-today>Oggi</button></footer></section>';
            const daysBox = overlay.querySelector('.emma-date-picker-days');
            const monthLabel = overlay.querySelector('[data-month-label]');
            const close = () => overlay.remove();
            const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
            const render = () => {
                monthLabel.textContent = new Intl.DateTimeFormat('it-IT',{month:'long',year:'numeric'}).format(shown);
                daysBox.innerHTML = '';
                const first = new Date(shown.getFullYear(),shown.getMonth(),1);
                const offset = (first.getDay()+6)%7;
                const count = new Date(shown.getFullYear(),shown.getMonth()+1,0).getDate();
                for(let i=0;i<offset;i++){const blank=document.createElement('span');blank.className='is-empty';daysBox.appendChild(blank);}
                for(let day=1;day<=count;day++){
                    const d=new Date(shown.getFullYear(),shown.getMonth(),day), value=iso(d), b=document.createElement('button');
                    b.type='button';b.textContent=String(day);b.dataset.date=value;
                    if(value===selected)b.classList.add('is-selected');
                    if(value===iso(today))b.classList.add('is-today');
                    if(d>today)b.disabled=true;
                    daysBox.appendChild(b);
                }
            };
            overlay.addEventListener('click',e=>{
                if(e.target===overlay||e.target.closest('[data-cancel]')){close();return;}
                const month=e.target.closest('[data-month]');
                if(month){shown=new Date(shown.getFullYear(),shown.getMonth()+Number(month.dataset.month),1);render();return;}
                const day=e.target.closest('[data-date]');
                if(day&&!day.disabled){selected=day.dataset.date;onSelect(selected);close();}
                if(e.target.closest('[data-today]')){selected=iso(today);onSelect(selected);close();}
            });
            document.body.appendChild(overlay);render();
        }

 const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');},formatDate=v=>{if(!v)return '';const [y,m,d]=v.split('-').map(Number);return new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long',year:'numeric'}).format(new Date(y,m-1,d));};
 function setDate(v){dateInput.value=v;dateLabel.textContent=formatDate(v);}
 function openEditor(memory=null){addButton.classList.add('is-hidden');form.reset();editingMemoryId=memory?memory.id:null;selectedPhotos=memory?photos(memory).slice():[];coverPhoto=memory?(memory.coverPhoto||memory.photo||selectedPhotos[0]||''):'';selectedLocation=memory?memory.location||null:null;title.value=memory?memory.title||'':'';body.value=memory?memory.text||'':'';placeInput.value=memory?memory.place||'':'';gpsStatus.textContent='';setDate(memory?memory.date||today():today());renderPhotoChoices();$('memorySaveBtn').textContent=memory?'Salva modifiche':'Salva';editor.querySelector('.memory-editor-header h2').textContent=memory?'Modifica ricordo':'Salva un ricordo';home.classList.add('is-editing');editor.classList.add('is-open');editor.setAttribute('aria-hidden','false');setTimeout(()=>title.focus(),250);}
 function closeEditor(){addButton.classList.remove('is-hidden');editor.classList.remove('is-open');editor.setAttribute('aria-hidden','true');home.classList.remove('is-editing');}
 $('addMemoryBtn').addEventListener('click',openEditor);$('memoryBackBtn').addEventListener('click',closeEditor);
 const memoriesTab=$('memoriesTab'),albumTab=$('albumTab'),memoriesPanel=$('memoriesPanel'),albumPanel=$('albumPanel');
 function switchMemorySection(s){const a=s==='album';home.dataset.section=a?'album':'memories';memoriesTab.classList.toggle('is-active',!a);albumTab.classList.toggle('is-active',a);memoriesTab.setAttribute('aria-selected',String(!a));albumTab.setAttribute('aria-selected',String(a));memoriesPanel.classList.toggle('is-active',!a);albumPanel.classList.toggle('is-active',a);albumPanel.setAttribute('aria-hidden',String(!a));memoriesPanel.setAttribute('aria-hidden',String(a));}
 memoriesTab.addEventListener('click',()=>switchMemorySection('memories'));albumTab.addEventListener('click',()=>switchMemorySection('album'));
 const chooseMemoryDate=()=>openEmmaDatePicker(dateInput.value,value=>setDate(value));$('memoryDateBtn').addEventListener('click',chooseMemoryDate);$('memoryDateShortcut').addEventListener('click',chooseMemoryDate);
 function compressImage(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onerror=reject;r.onload=()=>{const im=new Image();im.onerror=reject;im.onload=()=>{const c=document.createElement('canvas'),s=Math.min(1,1000/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));c.getContext('2d').drawImage(im,0,0,c.width,c.height);let q=.68,d=c.toDataURL('image/jpeg',q);while(d.length>125000&&q>.24){q-=.08;d=c.toDataURL('image/jpeg',q);}if(d.length>155000){const sm=document.createElement('canvas');sm.width=Math.round(c.width*.72);sm.height=Math.round(c.height*.72);sm.getContext('2d').drawImage(c,0,0,sm.width,sm.height);d=sm.toDataURL('image/jpeg',.35);}resolve(d);};im.src=r.result;};r.readAsDataURL(file);});}
 function renderPhotoChoices(){photoPreview.innerHTML=selectedPhotos.map((p,i)=>'<div class="memory-photo-choice '+(p===coverPhoto?'is-cover':'')+'"><img alt="Foto '+(i+1)+' del ricordo" src="'+p+'"><button type="button" class="memory-photo-cover" data-cover-photo="'+i+'">'+(p===coverPhoto?'Copertina ✓':'Scegli copertina')+'</button><button type="button" class="memory-photo-remove" data-remove-photo="'+i+'" aria-label="Rimuovi foto">×</button></div>').join('');photoPreview.hidden=!selectedPhotos.length;photoPreview.querySelectorAll('[data-cover-photo]').forEach(b=>b.addEventListener('click',()=>{coverPhoto=selectedPhotos[Number(b.dataset.coverPhoto)]||'';renderPhotoChoices();}));photoPreview.querySelectorAll('[data-remove-photo]').forEach(b=>b.addEventListener('click',()=>{const removed=selectedPhotos.splice(Number(b.dataset.removePhoto),1)[0];if(removed===coverPhoto)coverPhoto=selectedPhotos[0]||'';renderPhotoChoices();}));}
 $('memoryPhotoBtn').addEventListener('click',()=>photoInput.click());photoInput.addEventListener('change',async()=>{const fs=Array.from(photoInput.files||[]);if(!fs.length)return;const room=5-selectedPhotos.length;if(fs.length>room)alert('Puoi aggiungere fino a 5 foto per ogni ricordo.');try{selectedPhotos.push(...await Promise.all(fs.slice(0,room).map(compressImage)));if(!coverPhoto&&selectedPhotos.length)coverPhoto=selectedPhotos[0];renderPhotoChoices();}catch(e){alert('Una foto non è stata caricata. Riprova.');}photoInput.value='';});
 $('memoryLocationBtn').addEventListener('click',()=>{placeInput.focus();gpsStatus.textContent='Ricerca posizione…';if(!navigator.geolocation){gpsStatus.textContent='GPS non disponibile: puoi scrivere il luogo.';return;}navigator.geolocation.getCurrentPosition(p=>{selectedLocation={latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy:p.coords.accuracy};gpsStatus.textContent='Posizione rilevata ✓ Scrivi il nome del luogo.';placeInput.focus();},e=>{selectedLocation=null;gpsStatus.textContent=e&&e.code===1?'Permesso negato. Puoi scrivere il luogo manualmente.':'Posizione non rilevata. Puoi scrivere il luogo manualmente.';placeInput.focus();},{enableHighAccuracy:true,timeout:30000,maximumAge:0});});
 function esc(v){return String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 function photos(m){return Array.isArray(m.photos)?m.photos:(m.photo?[m.photo]:[]);}
 function openDetails(m){currentDetailMemory=m;$('memoryDetailTitle').textContent=m.title||'Momento senza titolo';$('memoryDetailDate').textContent=formatDate(m.date);$('memoryDetailPlace').textContent=m.place||'';$('memoryDetailPlace').hidden=!m.place;$('memoryDetailText').textContent=m.text||'';$('memoryDetailText').hidden=!m.text;$('memoryDetailPhotos').innerHTML=photos(m).map((p,i)=>'<button type="button" class="memory-detail-photo-button" data-zoom-photo="'+i+'" aria-label="Ingrandisci foto '+(i+1)+'"><img src="'+p+'" alt="Foto '+(i+1)+' del ricordo"></button>').join('');detailModal.classList.add('is-open');detailModal.setAttribute('aria-hidden','false');document.body.classList.add('memory-detail-open');}
 function closeDetails(){detailModal.classList.remove('is-open');detailModal.setAttribute('aria-hidden','true');document.body.classList.remove('memory-detail-open');}
 const photoViewer=document.createElement('div');photoViewer.className='memory-photo-viewer';photoViewer.setAttribute('aria-hidden','true');photoViewer.innerHTML='<button type="button" class="memory-photo-viewer-close" aria-label="Chiudi foto">×</button><img alt="Foto ingrandita">';document.body.appendChild(photoViewer);
 function closePhotoViewer(){photoViewer.classList.remove('is-open');photoViewer.setAttribute('aria-hidden','true');}
 $('memoryDetailPhotos').addEventListener('click',e=>{const btn=e.target.closest('[data-zoom-photo]');if(!btn)return;const p=photos(currentDetailMemory)[Number(btn.dataset.zoomPhoto)];if(!p)return;photoViewer.querySelector('img').src=p;photoViewer.classList.add('is-open');photoViewer.setAttribute('aria-hidden','false');});
 photoViewer.addEventListener('click',e=>{if(e.target===photoViewer||e.target.closest('.memory-photo-viewer-close'))closePhotoViewer();});
 detailModal.querySelectorAll('[data-close-memory-detail]').forEach(b=>b.addEventListener('click',closeDetails));$('memoryEditBtn').addEventListener('click',()=>{if(!currentDetailMemory)return;const m=currentDetailMemory;closeDetails();openEditor(m);});
 $('memoryDeleteBtn').addEventListener('click',async()=>{if(!currentDetailMemory)return;const m=currentDetailMemory;if(!window.confirm('Vuoi eliminare definitivamente il ricordo "'+(m.title||'Momento senza titolo')+'"?'))return;const btn=$('memoryDeleteBtn');btn.disabled=true;btn.textContent='Eliminazione…';try{if(!db)connect();if(!db)throw Error('Cloud non disponibile.');await db.collection('loveAppShared').doc(m.id).delete();memories=memories.filter(item=>item.id!==m.id);render();closeDetails();currentDetailMemory=null;}catch(err){console.error(err);alert('Non è stato possibile eliminare il ricordo. Controlla la connessione e riprova.');}finally{btn.disabled=false;btn.innerHTML='<i class="fa-regular fa-trash-can"></i> Elimina ricordo';}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(photoViewer.classList.contains('is-open'))closePhotoViewer();else if(detailModal.classList.contains('is-open'))closeDetails();}});
 function render(){const list=$('memoriesList');if(!memories.length){list.innerHTML='<div class="memories-empty"><div class="memories-empty-icon"><i class="fa-regular fa-images"></i></div><h2>Un momento da custodire?</h2><p>Salva il vostro primo ricordo insieme.</p></div>';return;}list.innerHTML=memories.map((m,i)=>'<button type="button" class="memory-card memory-card-compact" data-memory-index="'+i+'"><span class="memory-card-square">'+((m.coverPhoto||m.photo||photos(m)[0])?'<img alt="" src="'+(m.coverPhoto||m.photo||photos(m)[0])+'">':'<i class="fa-regular fa-heart"></i>')+'</span><span class="memory-card-copy"><strong>'+esc(m.title||'Momento senza titolo')+'</strong><small>'+formatDate(m.date)+'</small><span class="memory-card-snippet">'+esc((m.text||m.place||'Apri per vedere il ricordo completo').trim().slice(0,72))+'…</span></span></button>').join('');list.querySelectorAll('[data-memory-index]').forEach(b=>b.addEventListener('click',()=>openDetails(memories[Number(b.dataset.memoryIndex)])));}
 function connect(){if(!window.firebase||!firebase.firestore)return;const cfg={apiKey:'AIzaSyDGJJmtg_1k-_0ujE37oYqSTRPf_qhkmLo',authDomain:'emmaa-b13f5.firebaseapp.com',projectId:'emmaa-b13f5',storageBucket:'emmaa-b13f5.firebasestorage.app',messagingSenderId:'382176543301',appId:'1:382176543301:web:ff13e15f8e680c4016592c'};try{if(!firebase.apps.length)firebase.initializeApp(cfg);db=firebase.firestore();}catch(e){console.warn('Firebase Cuore:',e);}if(!db)return;const start=()=>{if(unsubscribe)return;unsubscribe=db.collection('loveAppShared').where('type','==','memory').onSnapshot(s=>{memories=s.docs.map(d=>d.data());memories.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));render();},e=>console.warn('Sincronizzazione ricordi:',e));};if(window.LoveAuth&&typeof window.LoveAuth.ensurePageAccess==='function')window.LoveAuth.ensurePageAccess().then(ok=>{if(ok)start();});else start();}
 form.addEventListener('submit',async e=>{e.preventDefault();const t=title.value.trim(),txt=body.value.trim();if(!t){title.focus();return;}const save=$('memorySaveBtn');save.disabled=true;save.textContent='Salvataggio…';const previous=memories.find(m=>m.id===editingMemoryId);const item={...(previous||{}),id:editingMemoryId||('memory_'+Date.now()+'_'+Math.random().toString(36).slice(2,7)),title:t,text:txt,date:dateInput.value||today(),photos:selectedPhotos.slice(0,5),photo:coverPhoto||selectedPhotos[0]||'',coverPhoto:coverPhoto||selectedPhotos[0]||'',location:selectedLocation,place:placeInput.value.trim(),createdAt:previous?previous.createdAt||Date.now():Date.now()};try{if(!db)connect();if(!db)throw Error('Cloud non disponibile. Riprova tra poco.');await db.collection('loveAppShared').doc(item.id).set({...item,type:'memory',updatedAt:firebase.firestore.FieldValue.serverTimestamp()});memories=[item,...memories.filter(m=>m.id!==item.id)];memories.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));render();closeEditor();closeDetails();form.reset();selectedPhotos=[];selectedLocation=null;coverPhoto='';editingMemoryId=null;placeInput.value='';gpsStatus.textContent='';}catch(err){console.error(err);alert('Non è stato possibile salvare il ricordo. Controlla la connessione e riprova.');}finally{save.disabled=false;save.textContent=editingMemoryId?'Salva modifiche':'Salva';}});
 setDate(today());renderPhotoChoices();render();connect();
})();


/* Album fotografico: pagine condivise su Firestore */
(function(){
 const root=document.getElementById('memoryAlbum');if(!root)return;
 const $=id=>document.getElementById(id);
 const pageBox=$('memoryAlbumPage'),photosBox=$('memoryAlbumPhotos'),caption=$('memoryAlbumCaption');
 let db=null,pages=[],current=0,unsubscribe=null,animating=false;
 const pageId=n=>'album_page_'+n;
 function connect(){
  if(!window.firebase||!firebase.firestore)return;
  const cfg={apiKey:'AIzaSyDGJJmtg1_k-_0ujE37oYqSTRPf_qhkmLo',authDomain:'emmaa-b13f5.firebaseapp.com',projectId:'emmaa-b13f5',storageBucket:'emmaa-b13f5.firebasestorage.app',messagingSenderId:'382176543301',appId:'1:382176543301:web:ff13e15f8e680c4016592c'};
  try{if(!firebase.apps.length)firebase.initializeApp(cfg);db=firebase.firestore();}catch(e){console.warn('Firebase album:',e);}
  if(!db)return;
  const start=()=>{if(unsubscribe)return;unsubscribe=db.collection('loveAppShared').where('type','==','albumPage').onSnapshot(s=>{
   pages=s.docs.map(d=>d.data()).filter(p=>Number.isInteger(p.pageIndex)&&p.pageIndex>=0).sort((a,b)=>a.pageIndex-b.pageIndex);
   if(!pages.length)pages=[{id:pageId(0),pageIndex:0,photos:[]}];
   if(current>=pages.length)current=pages.length-1;
   render();
  },e=>{console.warn('Sincronizzazione album:',e);showStatus('Impossibile sincronizzare l’album. Riprova con la connessione.');});};
  if(window.LoveAuth&&typeof window.LoveAuth.ensurePageAccess==='function')window.LoveAuth.ensurePageAccess().then(ok=>{if(ok)start();});else start();
 }
 function showStatus(message){caption.textContent=message;}
 function page(){return pages[current]||{photos:[]};}
 function render(){
  const p=page(),arr=Array.isArray(p.photos)?p.photos:[];
  $('memoryAlbumPageNumber').textContent='Pagina '+(current+1);
  $('albumPageCounter').textContent=(current+1)+' / '+pages.length;
  $('albumPhotoCount').textContent='('+arr.length+'/4)';
  $('albumPrevPage').disabled=current===0;
  $('albumNextPage').disabled=current===pages.length-1;
  $('albumAddPhotos').disabled=arr.length>=4;
  photosBox.innerHTML='';
  if(!arr.length){
   const empty=document.createElement('div');empty.className='album-photo-empty';empty.innerHTML='<i class="fa-regular fa-image"></i><strong>Un posto per i vostri momenti</strong><span>Aggiungete qui fino a quattro fotografie.</span>';photosBox.appendChild(empty);
  }else{
   arr.slice(0,4).forEach((photo,i)=>{
    const b=document.createElement('button');b.type='button';b.className='album-photo-slot';b.setAttribute('aria-label','Ingrandisci fotografia '+(i+1));
    const im=document.createElement('img');im.src=photo;im.alt='Fotografia '+(i+1)+' della pagina '+(current+1);b.appendChild(im);
    const n=document.createElement('span');n.textContent=String(i+1).padStart(2,'0');n.className='album-photo-index';b.appendChild(n);
    b.addEventListener('click',()=>zoomPhoto(photo));photosBox.appendChild(b);
   });
  }
  caption.textContent=arr.length? 'Un ricordo alla volta, da sfogliare insieme.':'Questa pagina aspetta le vostre fotografie.';
 }
 function flip(next){
  if(animating||next<0||next>=pages.length||next===current)return;
  animating=true;const direction=next>current?'next':'prev';
  pageBox.classList.remove('flip-next','flip-prev');void pageBox.offsetWidth;pageBox.classList.add(direction==='next'?'flip-next':'flip-prev');
  setTimeout(()=>{current=next;render();pageBox.classList.remove('flip-next','flip-prev');animating=false;},430);
 }
 $('albumPrevPage').addEventListener('click',()=>flip(current-1));
 $('albumNextPage').addEventListener('click',()=>flip(current+1));
 function compress(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>{const image=new Image();image.onerror=reject;image.onload=()=>{const canvas=document.createElement('canvas'),scale=Math.min(1,900/Math.max(image.width,image.height));canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);let quality=.62,data=canvas.toDataURL('image/jpeg',quality);while(data.length>115000&&quality>.24){quality-=.07;data=canvas.toDataURL('image/jpeg',quality);}if(data.length>145000){const small=document.createElement('canvas');small.width=Math.round(canvas.width*.72);small.height=Math.round(canvas.height*.72);small.getContext('2d').drawImage(canvas,0,0,small.width,small.height);data=small.toDataURL('image/jpeg',.32);}resolve(data);};image.src=reader.result;};reader.readAsDataURL(file);});}
 $('albumAddPhotos').addEventListener('click',()=>{if(page().photos?.length>=4)return;$('albumPhotoInput').click();});
 $('albumPhotoInput').addEventListener('change',async e=>{
  const files=Array.from(e.target.files||[]);e.target.value='';if(!files.length)return;
  const existing=Array.isArray(page().photos)?page().photos:[],room=4-existing.length;
  if(files.length>room)showStatus('In questa pagina puoi aggiungere ancora '+room+' foto al massimo.');
  if(room<=0)return;
  const button=$('albumAddPhotos');button.disabled=true;button.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i> Preparazione…';
  try{
   const encoded=await Promise.all(files.slice(0,room).map(compress));
   const updated={id:pageId(current),type:'albumPage',pageIndex:current,photos:existing.concat(encoded),updatedAt:Date.now()};
   if(!db)connect();if(!db)throw Error('Database non disponibile');
   await db.collection('loveAppShared').doc(updated.id).set(updated,{merge:true});
  }catch(err){console.error(err);showStatus('Non è stato possibile salvare le foto. Controllate la connessione e riprovate.');}
  finally{button.innerHTML='<i class="fa-regular fa-images"></i> Aggiungi foto <span id="albumPhotoCount">('+((page().photos||[]).length)+'/4)</span>';button.disabled=(page().photos||[]).length>=4;}
 });
 $('albumAddPage').addEventListener('click',async()=>{
  if(!db)connect();if(!db){showStatus('Connessione non disponibile: impossibile creare una pagina.');return;}
  const next=pages.length?Math.max(...pages.map(p=>p.pageIndex))+1:0,button=$('albumAddPage');button.disabled=true;button.textContent='Creazione…';
  try{await db.collection('loveAppShared').doc(pageId(next)).set({id:pageId(next),type:'albumPage',pageIndex:next,photos:[],createdAt:Date.now()});current=next;render();}
  catch(err){console.error(err);showStatus('Non è stato possibile creare la pagina. Riprova.');}
  finally{button.disabled=false;button.innerHTML='<i class="fa-solid fa-plus"></i> Nuova pagina';}
 });
 const viewer=document.createElement('div');viewer.className='album-photo-lightbox';viewer.setAttribute('aria-hidden','true');viewer.innerHTML='<button type="button" aria-label="Chiudi foto">×</button><img alt="Fotografia ingrandita">';document.body.appendChild(viewer);
 function zoomPhoto(src){viewer.querySelector('img').src=src;viewer.classList.add('is-open');viewer.setAttribute('aria-hidden','false');}
 function closeZoom(){viewer.classList.remove('is-open');viewer.setAttribute('aria-hidden','true');}
 viewer.addEventListener('click',e=>{if(e.target===viewer||e.target.closest('button'))closeZoom();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeZoom();});
 render();connect();
})();

/* Apertura protetta della copertina album: stato solo locale al dispositivo */
(function(){
 const root=document.getElementById('memoryAlbum');
 if(!root)return;
 const cover=document.getElementById('albumCoverScreen');
 const key=document.getElementById('albumKey');
 const lock=document.getElementById('albumLock');
 const confirm=document.getElementById('albumOpenConfirm');
 const no=document.getElementById('albumConfirmNo');
 const yes=document.getElementById('albumConfirmYes');
 const close=document.getElementById('albumCloseLock');
 const stateKey='loveMe_album_open_local_v1';
 let startX=0,startY=0,originX=0,originY=0,dragging=false,confirmTimer=null;
 root.classList.add('is-locked');
 function setOpen(open){
  root.classList.toggle('is-open',open);
  root.classList.toggle('is-locked',!open);
  cover.classList.toggle('is-hidden',open);
  try{localStorage.setItem(stateKey,open?'1':'0');}catch(e){}
  if(!open){key.style.transform='rotate(-25deg)';key.style.left='calc(50% - 112px)';}
 }
 function showConfirm(){clearTimeout(confirmTimer);confirm.classList.add('is-open');confirm.setAttribute('aria-hidden','false');}
 function hideConfirm(){confirm.classList.remove('is-open');confirm.setAttribute('aria-hidden','true');}
 key.addEventListener('pointerdown',e=>{
  if(root.classList.contains('is-open'))return;
  dragging=true;key.setPointerCapture(e.pointerId);
  const r=key.getBoundingClientRect();startX=e.clientX;startY=e.clientY;
  originX=parseFloat(key.style.left)||r.left-cover.getBoundingClientRect().left;
  originY=parseFloat(key.style.top)||r.top-cover.getBoundingClientRect().top;
  key.style.left=(r.left-cover.getBoundingClientRect().left)+'px';
  key.style.top=(r.top-cover.getBoundingClientRect().top)+'px';
  key.style.bottom='auto';e.preventDefault();
 });
 key.addEventListener('pointermove',e=>{
  if(!dragging)return;
  const bounds=cover.getBoundingClientRect();
  const x=e.clientX-startX,y=e.clientY-startY;
  key.style.left=(originX+x)+'px';key.style.top=(originY+y)+'px';
  const kr=key.getBoundingClientRect(),lr=lock.getBoundingClientRect();
  const near=Math.hypot((kr.left+kr.width/2)-(lr.left+lr.width/2),(kr.top+kr.height/2)-(lr.top+lr.height/2))<92;
  lock.classList.toggle('is-highlighted',near);
 });
 function endDrag(){
  if(!dragging)return;dragging=false;
  const kr=key.getBoundingClientRect(),lr=lock.getBoundingClientRect();
  const near=Math.hypot((kr.left+kr.width/2)-(lr.left+lr.width/2),(kr.top+kr.height/2)-(lr.top+lr.height/2))<105;
  lock.classList.remove('is-highlighted');
  if(near){key.style.transition='transform .25s ease,left .25s ease,top .25s ease';key.style.transform='rotate(0deg) scale(.85)';key.style.left='50%';key.style.top=(lr.top-cover.getBoundingClientRect().top+8)+'px';confirmTimer=setTimeout(showConfirm,260);}
  else{key.style.transition='left .35s ease,top .35s ease,transform .35s ease';key.style.left='calc(50% - 112px)';key.style.top='';key.style.bottom='48px';key.style.transform='rotate(-25deg)';setTimeout(()=>key.style.transition='',380);}
 }
 key.addEventListener('pointerup',endDrag);key.addEventListener('pointercancel',endDrag);
 no.addEventListener('click',()=>{hideConfirm();key.style.transition='left .35s ease,top .35s ease,transform .35s ease';key.style.left='calc(50% - 112px)';key.style.top='';key.style.bottom='48px';key.style.transform='rotate(-25deg)';setTimeout(()=>key.style.transition='',380);});
 yes.addEventListener('click',()=>{hideConfirm();setOpen(true);});
 close.addEventListener('click',()=>setOpen(false));
 confirm.addEventListener('click',e=>{if(e.target===confirm)hideConfirm();});
 try{if(localStorage.getItem(stateKey)==='1')setOpen(true);}catch(e){}
 window.addEventListener('orientationchange',()=>{if(root.classList.contains('is-open'))root.classList.toggle('portrait-lock',window.matchMedia('(max-width:700px) and (orientation:portrait)').matches);});
})();
