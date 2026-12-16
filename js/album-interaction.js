/* Album — Fase 2: trascinamento chiave e conferma apertura. Isolato da Ricordi/Firebase. */
(() => {
  const key=document.getElementById('albumDraggableKey');
  const lock=document.getElementById('albumLockTarget');
  const art=document.querySelector('.album-cover-art');
  const dialog=document.getElementById('albumUnlockDialog');
  const yes=document.getElementById('albumUnlockYes');
  const no=document.getElementById('albumUnlockNo');
  if(!key||!lock||!art||!dialog||!yes||!no)return;
  let dragging=false,pointerId=null,startX=0,startY=0,dx=0,dy=0,origin={x:0,y:0};
  const threshold=78;
  const setOffset=()=>{key.style.translate=dx+'px '+dy+'px';};
  const reset=()=>{dragging=false;pointerId=null;dx=0;dy=0;key.classList.remove('is-dragging');art.classList.remove('is-near-lock');key.style.transition='translate .28s cubic-bezier(.2,.8,.2,1)';setOffset();window.setTimeout(()=>{key.style.transition='';},320);};
  const center=el=>{const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};};
  const near=()=>{const a=center(key),b=center(lock);return Math.hypot(a.x-b.x,a.y-b.y)<threshold;};
  const down=e=>{if(dialog.classList.contains('is-open'))return;e.preventDefault();dragging=true;pointerId=e.pointerId;startX=e.clientX;startY=e.clientY;key.classList.add('is-dragging');key.style.transition='none';key.setPointerCapture?.(pointerId);};
  const move=e=>{if(!dragging||e.pointerId!==pointerId)return;e.preventDefault();dx+=e.clientX-startX;dy+=e.clientY-startY;startX=e.clientX;startY=e.clientY;setOffset();art.classList.toggle('is-near-lock',near());};
  const up=e=>{if(!dragging||e.pointerId!==pointerId)return;const snapped=near();dragging=false;pointerId=null;key.classList.remove('is-dragging');if(snapped){art.classList.remove('is-near-lock');key.style.transition='translate .24s ease';dx=0;dy=0;setOffset();dialog.classList.add('is-open');dialog.setAttribute('aria-hidden','false');no.focus();}else{art.classList.remove('is-near-lock');key.style.transition='';}};
  key.addEventListener('pointerdown',down);key.addEventListener('pointermove',move);key.addEventListener('pointerup',up);key.addEventListener('pointercancel',reset);
  key.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();dialog.classList.add('is-open');dialog.setAttribute('aria-hidden','false');no.focus();}});
  const close=()=>{dialog.classList.remove('is-open');dialog.setAttribute('aria-hidden','true');reset();key.focus();};
  no.addEventListener('click',close);
  yes.addEventListener('click',()=>{close();document.dispatchEvent(new CustomEvent('album:unlock-confirmed'));});
  dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog.classList.contains('is-open'))close();});
})();
