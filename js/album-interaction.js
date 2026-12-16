/* Album — trascinamento con pendolo fisico, chiave metallica e apertura 3D. Isolato da Ricordi/Firebase. */
(() => {
 const key=document.getElementById('albumDraggableKey'),lock=document.getElementById('albumLockTarget'),art=document.querySelector('.album-cover-art');
 const dialog=document.getElementById('albumUnlockDialog'),yes=document.getElementById('albumUnlockYes'),no=document.getElementById('albumUnlockNo'),book=document.querySelector('.album-cover-book');
 if(!key||!lock||!art||!dialog||!yes||!no||!book||key.dataset.albumReady==='1')return;
 key.dataset.albumReady='1';document.body.appendChild(key);
 let dragging=false,pointerId=null,lastX=0,lastY=0,keyX=0,keyY=0,vx=0,vy=0,raf=0,opening=false,angle=0,omega=0,lastTime=0;
 const threshold=94;
 const place=(x,y)=>{keyX=x;keyY=y;key.style.left=x+'px';key.style.top=y+'px';key.style.right='auto';key.style.bottom='auto';};
 const center=el=>{const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};};
 const near=()=>{const a=center(key),b=center(lock);return Math.hypot(a.x-b.x,a.y-b.y)<threshold;};
 const active=()=>document.getElementById('memoriesHome')?.dataset.section==='album';
 const paint=()=>{key.style.transform='perspective(900px) rotateZ('+(90+angle)+'deg) rotateY('+Math.max(-24,Math.min(24,vx*.22))+'deg) rotateX('+Math.max(-18,Math.min(18,-vy*.18))+'deg)';};
 const stopSwing=()=>{cancelAnimationFrame(raf);raf=0;};
 const swing=()=>{
   stopSwing();lastTime=performance.now();
   const tick=now=>{
     const dt=Math.min(.032,Math.max(.001,(now-lastTime)/1000));lastTime=now;
     // Pendolo smorzato: accelerazione angolare in gradi/s², senza salti di unità.
     const acceleration=-34*angle-8.2*omega;
     omega+=acceleration*dt;angle+=omega*dt;
     vx*=Math.exp(-5.5*dt);vy*=Math.exp(-5.5*dt);paint();
     if(Math.abs(angle)>.18||Math.abs(omega)>.8||Math.hypot(vx,vy)>.3)raf=requestAnimationFrame(tick);
     else{angle=0;omega=0;vx=vy=0;paint();raf=0;}
   };
   raf=requestAnimationFrame(tick);
 };
 const down=e=>{
   if(opening||dialog.classList.contains('is-open')||!active())return;
   e.preventDefault();stopSwing();dragging=true;pointerId=e.pointerId;const r=key.getBoundingClientRect();
   keyX=r.left;keyY=r.top;lastX=e.clientX;lastY=e.clientY;vx=vy=0;omega=0;
   key.classList.add('is-dragging');key.style.transition='none';
   try{key.setPointerCapture(e.pointerId)}catch(_){}
 };
 const move=e=>{
   if(!dragging||e.pointerId!==pointerId)return;e.preventDefault();
   const dx=e.clientX-lastX,dy=e.clientY-lastY;
   vx=dx*.65+vx*.35;vy=dy*.65+vy*.35;
   place(keyX+dx,keyY+dy);lastX=e.clientX;lastY=e.clientY;
   // Il colpo laterale imprime rotazione; l'oscillazione continua anche dopo il rilascio.
   omega=Math.max(-260,Math.min(260,omega+dx*2.8-dy*.35));
   angle=Math.max(-48,Math.min(48,angle+dx*.32-dy*.025));paint();
   art.classList.toggle('is-near-lock',near());
 };
 const up=e=>{
   if(!dragging||e.pointerId!==pointerId)return;dragging=false;pointerId=null;
   key.classList.remove('is-dragging');key.style.transition='';art.classList.remove('is-near-lock');
   const shouldUnlock=near();swing();
   if(shouldUnlock){dialog.classList.add('is-open');dialog.setAttribute('aria-hidden','false');no.focus();}
 };
 key.addEventListener('pointerdown',down);document.addEventListener('pointermove',move,{passive:false});
 document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
 key.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!opening&&active()){e.preventDefault();dialog.classList.add('is-open');dialog.setAttribute('aria-hidden','false');no.focus();}});
 const close=()=>{dialog.classList.remove('is-open');dialog.setAttribute('aria-hidden','true');};
 no.addEventListener('click',close);dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog.classList.contains('is-open'))close();});
 const unlockAndOpen=()=>{
   if(opening)return;opening=true;stopSwing();close();
   const target=center(lock),r=key.getBoundingClientRect();
   key.style.transition='left .55s cubic-bezier(.2,.8,.2,1),top .55s cubic-bezier(.2,.8,.2,1),transform .55s ease,filter .55s ease';
   place(target.x-r.width/2,target.y-r.height/2);
   key.style.transform='perspective(900px) rotateZ(0deg) rotateY(0deg) rotateX(0deg)';
   window.setTimeout(()=>{art.classList.add('is-unlocked');key.style.opacity='0';key.style.transform='perspective(900px) rotateZ(-24deg) translateZ(42px) scale(.65)';},600);
   window.setTimeout(()=>{book.classList.add('is-opening');document.dispatchEvent(new CustomEvent('album:unlock-confirmed'));},950);
   window.setTimeout(()=>{book.classList.remove('is-opening');book.classList.add('is-open');key.style.visibility='hidden';},3200);
 };
 yes.addEventListener('click',unlockAndOpen);
 document.addEventListener('album:close',()=>{
   book.classList.remove('is-open','is-opening');art.classList.remove('is-unlocked');
   key.style.opacity='1';key.style.visibility='';key.style.transition='';key.style.transform='';
   angle=0;omega=0;opening=false;place(Math.max(12,window.innerWidth-120),75);
 });
 const sync=()=>{key.style.visibility=active()&&!opening?'visible':'hidden';};
 new MutationObserver(sync).observe(document.getElementById('memoriesHome'),{attributes:true,attributeFilter:['data-section']});sync();
})();