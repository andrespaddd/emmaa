/* La UI di Cuore e il dock della SPA seguono l'apertura del medesimo libro. */
(()=>{
 'use strict';
 window.EmmaAlbumTransition={
  set(open){
   document.body.classList.toggle('album-reading-mode',open);
   document.querySelectorAll('.memories-header,.memory-section-switch').forEach(el=>el.inert=open);
   try{if(window.parent!==window)window.parent.document.body.classList.toggle('album-reading-mode',open)}catch(_){}
  }
 };
 window.addEventListener('pagehide',()=>window.EmmaAlbumTransition.set(false));
})();
