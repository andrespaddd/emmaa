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

/* Memories: creazione e sincronizzazione dei ricordi */
(function(){
 const $=id=>document.getElementById(id);
 const home=$('memoriesHome'), editor=$('memoryEditor'), form=$('memoryForm');
 if(!home||!editor||!form) return;
 const title=$('memoryTitle'), body=$('memoryText'), dateInput=$('memoryDateInput'), dateLabel=$('memoryDateLabel');
 const photoInput=$('memoryPhotoInput'), photoPreview=$('memoryPhotoPreview'), locationLabel=$('memoryLocationLabel'), placeInput=$('memoryPlaceInput'), gpsStatus=$('memoryGpsStatus');
 let selectedPhoto='', selectedLocation=null, memories=[], unsubscribe=null, db=null;
 const today=()=>new Date().toISOString().slice(0,10);
 const formatDate=value=>{if(!value)return '';const d=new Date(value+'T12:00:00');return d.toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'});};
 function setDate(value){dateInput.value=value;dateLabel.textContent=formatDate(value);}
 function openEditor(){form.reset();selectedPhoto='';selectedLocation=null;photoPreview.hidden=true;photoPreview.innerHTML='';locationLabel.textContent='';placeInput.value='';gpsStatus.textContent='';setDate(today());home.classList.add('is-editing');editor.classList.add('is-open');editor.setAttribute('aria-hidden','false');setTimeout(()=>title.focus(),250);}
 function closeEditor(){editor.classList.remove('is-open');editor.setAttribute('aria-hidden','true');home.classList.remove('is-editing');}
 $('addMemoryBtn').addEventListener('click',openEditor);
 $('memoryBackBtn').addEventListener('click',closeEditor);
 const memoriesTab=$('memoriesTab'),albumTab=$('albumTab'),memoriesPanel=$('memoriesPanel'),albumPanel=$('albumPanel');
 function switchMemorySection(section){
   const showAlbum=section==='album';
   home.dataset.section=showAlbum?'album':'memories';
   memoriesTab.classList.toggle('is-active',!showAlbum);albumTab.classList.toggle('is-active',showAlbum);
   memoriesTab.setAttribute('aria-selected',String(!showAlbum));albumTab.setAttribute('aria-selected',String(showAlbum));
   memoriesPanel.classList.toggle('is-active',!showAlbum);albumPanel.classList.toggle('is-active',showAlbum);
   albumPanel.setAttribute('aria-hidden',String(!showAlbum));memoriesPanel.setAttribute('aria-hidden',String(showAlbum));
 }
 memoriesTab.addEventListener('click',()=>switchMemorySection('memories'));
 albumTab.addEventListener('click',()=>switchMemorySection('album'));

 $('memoryDateBtn').addEventListener('click',()=>{dateInput.showPicker?dateInput.showPicker():dateInput.click();});
 $('memoryDateShortcut').addEventListener('click',()=>{dateInput.showPicker?dateInput.showPicker():dateInput.click();});
 dateInput.addEventListener('change',()=>setDate(dateInput.value));
 $('memoryPhotoBtn').addEventListener('click',()=>photoInput.click());
 photoInput.addEventListener('change',()=>{
   const file=photoInput.files&&photoInput.files[0];if(!file)return;
   const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{
      const canvas=document.createElement('canvas');const scale=Math.min(1,1200/Math.max(img.width,img.height));canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);let quality=.72;selectedPhoto=canvas.toDataURL('image/jpeg',quality);while(selectedPhoto.length>650000&&quality>.35){quality-=.08;selectedPhoto=canvas.toDataURL('image/jpeg',quality);}
      photoPreview.innerHTML='<img alt="Anteprima del ricordo" src="'+selectedPhoto+'">';photoPreview.hidden=false;
   };img.src=reader.result;};reader.readAsDataURL(file);
 });
 $('memoryLocationBtn').addEventListener('click',()=>{
   placeInput.focus();
   gpsStatus.textContent='Ricerca posizione…';
   if(!navigator.geolocation){gpsStatus.textContent='GPS non disponibile: puoi comunque scrivere il luogo.';return;}
   navigator.geolocation.getCurrentPosition(pos=>{
     selectedLocation={latitude:pos.coords.latitude,longitude:pos.coords.longitude,accuracy:pos.coords.accuracy};
     gpsStatus.textContent='Posizione rilevata ✓ Scrivi il nome del luogo nel campo.';
     placeInput.focus();
   },err=>{
     selectedLocation=null;
     gpsStatus.textContent=err&&err.code===1?'Permesso posizione negato. Puoi scrivere il luogo manualmente.':'Posizione non rilevata. Puoi scrivere il luogo manualmente.';
     placeInput.focus();
   },{enableHighAccuracy:true,timeout:30000,maximumAge:0});
 });

 function render(){
   const list=$('memoriesList');
   if(!memories.length){list.innerHTML='<div class="memories-empty"><div class="memories-empty-icon"><i class="fa-regular fa-images"></i></div><h2>Un momento da custodire?</h2><p>Salva il vostro primo ricordo insieme.</p></div>';return;}
   list.innerHTML=memories.map(m=>'<article class="memory-card">'+(m.photo?'<div class="memory-photo-frame"><img alt="Foto del ricordo" src="'+m.photo+'"></div>':'')+'<div class="memory-card-copy"><strong>'+escapeText(m.title||'Momento senza titolo')+'</strong><small>'+formatDate(m.date)+'</small>'+(m.place?'<span class="memory-card-place">'+escapeText(m.place)+'</span>':'')+'<p>'+escapeText(m.text||'')+'</p></div></article>').join('');
 }
 function escapeText(value){return String(value||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 function connect(){
   if(!window.firebase||!firebase.firestore)return;
   const cfg={apiKey:'AIzaSyDGJJmtg_1k-_0ujE37oYqSTRPf_qhkmLo',authDomain:'emmaa-b13f5.firebaseapp.com',projectId:'emmaa-b13f5',storageBucket:'emmaa-b13f5.firebasestorage.app',messagingSenderId:'382176543301',appId:'1:382176543301:web:ff13e15f8e680c4016592c'};
   try{if(!firebase.apps.length)firebase.initializeApp(cfg);db=firebase.firestore();}catch(e){console.warn('Firebase Cuore:',e);}
   if(!db)return;
   const start=()=>{if(unsubscribe)return;unsubscribe=db.collection('loveAppShared').where('type','==','memory').onSnapshot(snap=>{
     memories=snap.docs.map(doc=>doc.data());
     memories.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));render();
   },err=>console.warn('Sincronizzazione ricordi:',err));};
   if(window.LoveAuth&&typeof window.LoveAuth.ensurePageAccess==='function')window.LoveAuth.ensurePageAccess().then(ok=>{if(ok)start();});else start();
 }
 form.addEventListener('submit',async e=>{
   e.preventDefault();const cleanTitle=title.value.trim(),cleanBody=body.value.trim();
   if(!cleanTitle){title.focus();return;}
   const save=$('memorySaveBtn');save.disabled=true;save.textContent='Salvataggio…';
   const item={id:'memory_'+Date.now()+'_'+Math.random().toString(36).slice(2,7),title:cleanTitle,text:cleanBody,date:dateInput.value||today(),photo:selectedPhoto,location:selectedLocation,place:placeInput.value.trim(),createdAt:Date.now()};
   try{
     if(!db)connect();
     if(!db)throw new Error('Cloud non disponibile. Riprova tra poco.');
     const ref=db.collection('loveAppShared').doc(item.id);
     await ref.set({...item,type:'memory',updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
     memories=[item,...memories.filter(memory=>memory.id!==item.id)];memories.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));render();
     closeEditor();form.reset();selectedPhoto='';selectedLocation=null;placeInput.value='';gpsStatus.textContent='';
   }catch(err){console.error(err);alert('Non è stato possibile salvare il ricordo. Controlla la connessione e riprova.');}
   finally{save.disabled=false;save.textContent='Salva';}
 });
 setDate(today());render();connect();
})();
