/* Album — chiave libera con oscillazione sensibile allo spostamento. Isolato da Ricordi/Firebase. */
(() => {
 const key=document.getElementById('albumDraggableKey'),lock=document.getElementById('albumLockTarget'),art=document.querySelector('.album-cover-art');
 const dialog=document.getElementById('albumUnlockDialog'),yes=document.getElementById('albumUnlockYes'),no=document.getElementById('albumUnlockNo'),book=document.querySelector('.album-cover-book'),exitButton=document.getElementById('albumExitButton');
 if(!key||!lock||!art||!dialog||!yes||!no||!book||key.dataset.albumReady==='1')return;
 key.dataset.albumReady='1';
 const anchor=document.createElement('div');anchor.className='album-keychain-anchor';anchor.setAttribute('aria-hidden','true');anchor.innerHTML='<span class="album-keychain-ring"></span><span class="album-keychain-chain"></span>';document.body.appendChild(anchor);document.body.appendChild(key);
 let dragging=false,pointerId=null,lastX=0,lastY=0,keyX=0,keyY=0,opening=false,raf=0,swing=0,velocity=0,lastMoveTime=0;
 const threshold=112;
 // Normalizza la posizione iniziale dal rettangolo effettivo: la chiave è ruotata e gli offset CSS possono essere diversi.
 {const cs=getComputedStyle(key);keyX=parseFloat(cs.left);keyY=parseFloat(cs.top);key.style.left=keyX+'px';key.style.top=keyY+'px';key.style.right='auto';key.style.bottom='auto';}
 const anchorPosition=()=>({x:Math.max(8,window.innerWidth-82),y:36});
 const keyPivot=()=>{const r=key.querySelector('circle')?.getBoundingClientRect()||key.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}};
 const ringCenter=()=>{const r=anchor.querySelector('.album-keychain-ring').getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}};
 const keychainTarget=()=>{const a=keyPivot(),b=ringCenter();return{x:keyX+(b.x-a.x),y:keyY+(b.y-a.y)}};
 const nearKeychain=()=>{const a=keyPivot(),b=ringCenter();return Math.hypot(a.x-b.x,a.y-b.y)<82};
 const place=(x,y)=>{keyX=x;keyY=y;key.style.left=x+'px';key.style.top=y+'px';key.style.right='auto';key.style.bottom='auto'};
 const center=el=>{const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}};
 const near=()=>{const a=center(key),b=center(lock);return Math.hypot(a.x-b.x)<threshold};
 const active=()=>document.getElementById('memoriesHome')?.dataset.section==='album';
 const setSwing=value=>{swing=value;key.style.setProperty('--key-swing',value.toFixed(2)+'deg')};
 const hideKeyForQuestion=()=>{key.style.visibility='hidden';key.setAttribute('aria-hidden','true')};
 const restoreKeyAfterNo=()=>{if(!opening&&active()){const p=keychainTarget();key.style.transition='left .42s cubic-bezier(.2,.8,.2,1),top .42s cubic-bezier(.2,.8,.2,1)';place(p.x,p.y);key.style.visibility='visible';key.removeAttribute('aria-hidden');anchor.style.visibility='visible'}};
 const settleSwing=()=>{
   cancelAnimationFrame(raf);let previous=performance.now();
   const tick=now=>{const dt=Math.min(.032,(now-previous)/1000);previous=now;
     // Molla smorzata: reagisce al movimento e torna dritta senza oscillare da ferma.
     const acceleration=(-255*swing-27*velocity);
     velocity+=acceleration*dt;swing+=velocity*dt;
     if(Math.abs(swing)<.08&&Math.abs(velocity)<.8){setSwing(0);raf=0;return}
     setSwing(swing);raf=requestAnimationFrame(tick);
   };raf=requestAnimationFrame(tick);
 };
 const down=e=>{if(opening||dialog.classList.contains('is-open')||!active())return;e.preventDefault();dragging=true;pointerId=e.pointerId;keyX=Number.parseFloat(key.style.left);keyY=Number.parseFloat(key.style.top);if(!Number.isFinite(keyX)||!Number.isFinite(keyY)){const r=key.getBoundingClientRect();keyX=r.left;keyY=r.top;}lastX=e.clientX;lastY=e.clientY;lastMoveTime=performance.now();key.classList.add('is-dragging');key.style.transition='none';cancelAnimationFrame(raf);velocity=0;try{key.setPointerCapture(e.pointerId)}catch(_){}};
 const move=e=>{if(!dragging||e.pointerId!==pointerId)return;e.preventDefault();const now=performance.now(),dt=Math.max(.008,(now-lastMoveTime)/1000),dx=e.clientX-lastX,dy=e.clientY-lastY;place(keyX+dx,keyY+dy);lastX=e.clientX;lastY=e.clientY;lastMoveTime=now;
   const movement=Math.max(-68,Math.min(68,dx*1.65-dy*.75));setSwing(movement);
   velocity=Math.max(-260,Math.min(260,(movement-swing)/dt));art.classList.toggle('is-near-lock',near());anchor.classList.toggle('is-keychain-near',nearKeychain());
 };
 const up=e=>{if(!dragging||e.pointerId!==pointerId)return;dragging=false;pointerId=null;key.classList.remove('is-dragging');art.classList.remove('is-near-lock');anchor.classList.remove('is-keychain-near');settleSwing();if(near()){hideKeyForQuestion();dialog.classList.add('is-open');dialog.setAttribute('aria-hidden','false');no.focus()}else if(nearKeychain()){const p=keychainTarget();key.style.transition='left .48s cubic-bezier(.18,.85,.25,1.25),top .48s cubic-bezier(.18,.85,.25,1.25)';place(p.x,p.y);setSwing(0)}};
 key.addEventListener('pointerdown',down);document.addEventListener('pointermove',move,{passive:false});document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
 key.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!opening&&active()){e.preventDefault();hideKeyForQuestion();dialog.classList.add('is-open');dialog.setAttribute('aria-hidden','false');no.focus()}});
 const close=()=>{dialog.classList.remove('is-open');dialog.setAttribute('aria-hidden','true');restoreKeyAfterNo();settleSwing()};
 no.addEventListener('click',close);dialog.addEventListener('click',e=>{if(e.target===dialog)close()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog.classList.contains('is-open'))close()});
 const unlockAndOpen=()=>{if(opening)return;opening=true;hideKeyForQuestion();dialog.classList.remove('is-open');dialog.setAttribute('aria-hidden','true');art.classList.add('is-unlocked');art.classList.add('is-key-turned');
   let hearts=art.querySelector('.album-unlock-hearts');if(!hearts){hearts=document.createElement('div');hearts.className='album-unlock-hearts';hearts.setAttribute('aria-hidden','true');art.appendChild(hearts)}
   hearts.innerHTML='';for(let i=0;i<5;i++){const h=document.createElement('span');h.className='album-unlock-heart-pop';h.textContent='♥';h.style.setProperty('--heart-x',((i-2)*24)+'px');h.style.animationDelay=(i*.07)+'s';hearts.appendChild(h)}
   document.dispatchEvent(new CustomEvent('album:unlock-confirmed'));
   window.setTimeout(()=>{book.classList.add('is-opening')},1050);
   window.setTimeout(()=>{book.classList.remove('is-opening');book.classList.add('is-open');document.body.classList.add('album-reading-mode');key.style.visibility='hidden';anchor.style.visibility='hidden'},3300);
 };
 yes.addEventListener('click',unlockAndOpen);
 exitButton?.addEventListener('click',()=>{const memoriesTab=document.getElementById('memoriesTab');if(memoriesTab)memoriesTab.click();else document.dispatchEvent(new CustomEvent('album:close'))});
 document.addEventListener('album:close',()=>{document.body.classList.remove('album-reading-mode','album-virtual-landscape');book.classList.remove('is-open','is-opening');art.classList.remove('is-unlocked','is-key-turned');art.querySelector('.album-unlock-hearts')?.remove();key.classList.remove('is-inserting','is-turning');key.style.opacity='1';key.style.visibility='';key.removeAttribute('aria-hidden');key.style.transition='';anchor.style.visibility='';opening=false;setSwing(0);sync()});
 const sync=()=>{const isActive=active();if(!isActive){document.body.classList.remove('album-reading-mode','album-virtual-landscape');if(opening||book.classList.contains('is-open')||book.classList.contains('is-opening')){document.dispatchEvent(new CustomEvent('album:close'));return}}else if(book.classList.contains('is-open'))document.body.classList.add('album-reading-mode');const show=isActive&&!opening&&!dialog.classList.contains('is-open');key.style.visibility=show?'visible':'hidden';anchor.style.visibility=show?'visible':'hidden'};
 new MutationObserver(sync).observe(document.getElementById('memoriesHome'),{attributes:true,attributeFilter:['data-section']});
 window.addEventListener('resize',()=>{if(!dragging&&!opening){const r=key.getBoundingClientRect();if(r.left>window.innerWidth-4)place(Math.max(8,window.innerWidth-140),r.top)}});
 const p=anchorPosition();place(p.x,p.y);setSwing(0);sync();
})();