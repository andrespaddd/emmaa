/* Album — trascinamento con inerzia, chiave 3D e apertura animata. Isolato da Ricordi/Firebase. */
(() => {
  const key=document.getElementById('albumDraggableKey');
  const lock=document.getElementById('albumLockTarget');
  const art=document.querySelector('.album-cover-art');
  const dialog=document.getElementById('albumUnlockDialog');
  const yes=document.getElementById('albumUnlockYes');
  const no=document.getElementById('albumUnlockNo');
  const book=document.querySelector('.album-cover-book');
  if(!key||!lock||!art||!dialog||!yes||!no||!book)return;
  if(key.dataset.albumReady==='1')return;
  key.dataset.albumReady='1';

  const anchor=document.createElement('div');
  anchor.className='album-keychain-anchor';
  anchor.setAttribute('aria-hidden','true');
  anchor.innerHTML='<span class="album-keychain-ring"></span><span class="album-keychain-chain"></span>';
  document.body.appendChild(anchor);
  document.body.appendChild(key);

  let dragging=false,pointerId=null,lastX=0,lastY=0,keyX=0,keyY=0,vx=0,vy=0,tiltRaf=0,opening=false,angle=0,angularVelocity=0,lastFrame=0;
  const threshold=88;
  const place=(x,y)=>{keyX=x;keyY=y;key.style.left=x+'px';key.style.top=y+'px';key.style.right='auto';key.style.bottom='auto';};
  const center=el=>{const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};};
  const near=()=>{const a=center(key),b=center(lock);return Math.hypot(a.x-b.x,a.y-b.y)<threshold;};
  const active=()=>document.getElementById('memoriesHome')?.dataset.section==='album';
  const setTilt=(x,y)=>{key.style.setProperty('--key-tilt-x',Math.max(-48,Math.min(48,x))+'deg');key.style.setProperty('--key-tilt-y',Math.max(-48,Math.min(48,y))+'deg');};
  const paintSwing=()=>{key.style.transform='perspective(720px) rotateZ('+(90+angle)+'deg) rotateX('+(-vy*.18)+'deg) rotateY('+(vx*.2)+'deg)';};
  const settle=()=>{
    cancelAnimationFrame(tiltRaf);lastFrame=performance.now();
    const tick=now=>{
      const dt=Math.min(.032,(now-lastFrame)/1000||.016);lastFrame=now;
      // Pendolo elastico: la velocità del gesto impartisce energia, poi gravità e attrito lo fermano gradualmente.
      const acceleration=(-34*Math.sin(angle*Math.PI/180)-7.2*angularVelocity);
      angularVelocity+=acceleration*dt;angle+=angularVelocity*dt*60;
      vx*=Math.pow(.86,dt*60);vy*=Math.pow(.86,dt*60);
      paintSwing();
      if(Math.abs(angle)>.12||Math.abs(angularVelocity)>.12||Math.hypot(vx,vy)>.15)tiltRaf=requestAnimationFrame(tick);
      else{angle=0;angularVelocity=0;vx=vy=0;paintSwing();tiltRaf=0;}
    };
    tiltRaf=requestAnimationFrame(tick);
  };
  const down=e=>{
    if(opening||dialog.classList.contains('is-open')||!active())return;
    e.preventDefault();cancelAnimationFrame(tiltRaf);dragging=true;pointerId=e.pointerId;angle=0;angularVelocity=0;
    const r=key.getBoundingClientRect();keyX=r.left;keyY=r.top;lastX=e.clientX;lastY=e.clientY;vx=vy=0;
    key.classList.add('is-dragging');key.style.transition='none';
    try{key.setPointerCapture(e.pointerId);}catch(_){}
  };
  const move=e=>{
    if(!dragging||e.pointerId!==pointerId)return;
    e.preventDefault();
    const dx=e.clientX-lastX,dy=e.clientY-lastY;
    vx=dx*.72+vx*.28;vy=dy*.72+vy*.28;
    place(keyX+dx,keyY+dy);lastX=e.clientX;lastY=e.clientY;
    // Il movimento laterale fa oscillare la chiave come un oggetto appeso; gli scatti più rapidi danno più slancio.
    angularVelocity=Math.max(-16,Math.min(16,angularVelocity+dx*.22-dy*.035));
    angle=Math.max(-52,Math.min(52,angle+dx*.12));paintSwing();art.classList.toggle('is-near-lock',near());
  };
  const up=e=>{
    if(!dragging||e.pointerId!==pointerId)return;
    dragging=false;pointerId=null;key.classList.remove('is-dragging');key.style.transition='';
    art.classList.remove('is-near-lock');
    const unlock=near();settle();
    if(unlock){dialog.classList.add('is-open');dialog.setAttribute('aria-hidden','false');no.focus();}
  };
  key.addEventListener('pointerdown',down);
  document.addEventListener('pointermove',move,{passive:false});
  document.addEventListener('pointerup',up);
  document.addEventListener('pointercancel',up);
  key.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!opening&&active()){e.preventDefault();dialog.classList.add('is-open');dialog.setAttribute('aria-hidden','false');no.focus();}});
  const close=()=>{dialog.classList.remove('is-open');dialog.setAttribute('aria-hidden','true');key.focus();};
  no.addEventListener('click',close);
  dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog.classList.contains('is-open'))close();});

  const unlockAndOpen=()=>{
    if(opening)return;opening=true;close();
    const target=center(lock),r=key.getBoundingClientRect();
    key.style.transition='left .48s cubic-bezier(.2,.8,.2,1),top .48s cubic-bezier(.2,.8,.2,1),transform .48s ease,filter .48s ease';
    place(target.x-r.width/2,target.y-r.height/2);
    key.style.setProperty('--key-tilt-x','0deg');key.style.setProperty('--key-tilt-y','0deg');
    key.style.transform='perspective(720px) rotateZ(0deg) rotateX(0deg) rotateY(0deg)';
    key.style.filter='drop-shadow(2px 3px 0 #76645d) drop-shadow(5px 8px 8px rgba(0,0,0,.4))';
    window.setTimeout(()=>{
      art.classList.add('is-unlocked');
      key.style.opacity='0';key.style.transform='perspective(520px) rotateZ(-18deg) translateZ(28px) scale(.72)';
    },520);
    window.setTimeout(()=>{
      book.classList.add('is-opening');
      document.dispatchEvent(new CustomEvent('album:unlock-confirmed'));
    },850);
    window.setTimeout(()=>{
      book.classList.remove('is-opening');book.classList.add('is-open');
      key.style.visibility='hidden';
    },2450);
  };
  yes.addEventListener('click',unlockAndOpen);
  document.addEventListener('album:close',()=>{
    book.classList.remove('is-open','is-opening');art.classList.remove('is-unlocked');
    key.style.opacity='1';key.style.visibility='';key.style.transition='';key.style.transform='';angle=0;angularVelocity=0;
    place(Math.max(12,window.innerWidth-120),75);opening=false;
  });
  const syncVisibility=()=>{const show=active()&&!opening;key.style.visibility=show?'visible':'hidden';anchor.style.visibility='hidden';};
  new MutationObserver(syncVisibility).observe(document.getElementById('memoriesHome'),{attributes:true,attributeFilter:['data-section']});
  syncVisibility();
})();