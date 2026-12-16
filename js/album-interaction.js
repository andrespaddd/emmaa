/* Album — chiave guidata dall'utente, ritorno al portachiavi e lucchetto 3D. Isolato da Ricordi/Firebase. */
(() => {
 const key=document.getElementById('albumDraggableKey'),lock=document.getElementById('albumLockTarget'),art=document.querySelector('.album-cover-art');
 const dialog=document.getElementById('albumUnlockDialog'),yes=document.getElementById('albumUnlockYes'),no=document.getElementById('albumUnlockNo'),book=document.querySelector('.album-cover-book');
 if(!key||!lock||!art||!dialog||!yes||!no||!book||key.dataset.albumReady==='1')return;
 key.dataset.albumReady='1';
 const anchor=document.createElement('div');anchor.className='album-keychain-anchor';anchor.setAttribute('aria-hidden','true');anchor.innerHTML='<span class="album-keychain-ring"></span><span class="album-keychain-chain"></span>';document.body.appendChild(anchor);document.body.appendChild(key);
 let dragging=false,pointerId=null,lastX=0,lastY=0,keyX=0,keyY=0,opening=false;
 const threshold=112;
 const anchorPosition=()=>({x:Math.max(8,window.innerWidth-82),y:36});
 const place=(x,y)=>{keyX=x;keyY=y;key.style.left=x+'px';key.style.top=y+'px';key.style.right='auto';key.style.bottom='auto'};
 const center=el=>{const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}};
 const near=()=>{const a=center(key),b=center(lock);return Math.hypot(a.x-b.x)<threshold};
 const active=()=>document.getElementById('memoriesHome')?.dataset.section==='album';
 const straighten=()=>{key.style.transform='perspective(900px) rotateZ(90deg)'};
 const returnToKeychain=()=>{key.style.transition='left .48s cubic-bezier(.2,.8,.2,1),top .48s cubic-bezier(.2,.8,.2,1),transform .48s cubic-bezier(.2,.8,.2,1),filter .3s ease';const p=anchorPosition();place(p.x,p.y);straighten();key.classList.remove('is-dragging')};
 const down=e=>{if(opening||dialog.classList.contains('is-open')||!active())return;e.preventDefault();dragging=true;pointerId=e.pointerId;const r=key.getBoundingClientRect();keyX=r.left;keyY=r.top;lastX=e.clientX;lastY=e.clientY;key.classList.add('is-dragging');key.style.transition='none';try{key.setPointerCapture(e.pointerId)}catch(_){}};
 const move=e=>{if(!dragging||e.pointerId!==pointerId)return;e.preventDefault();const dx=e.clientX-lastX,dy=e.clientY-lastY;place(keyX+dx,keyY+dy);lastX=e.clientX;lastY=e.clientY;const lean=Math.max(-17,Math.min(17,dx*.32-dy*.12));key.style.transform='perspective(900px) rotateZ('+(90+lean)+'deg) rotateY('+Math.max(-12,Math.min(12,dx*.18))+'deg)';art.classList.toggle('is-near-lock',near())};
 const up=e=>{if(!dragging||e.pointerId!==pointerId)return;dragging=false;pointerId=null;key.classList.remove('is-dragging');art.classList.remove('is-near-lock');if(near()){key.style.transition='left .2s ease,top .2s ease,transform .2s ease';dialog.classList.add('is-open');dialog.setAttribute('aria-hidden','false');no.focus()}else returnToKeychain()};
 key.addEventListener('pointerdown',down);document.addEventListener('pointermove',move,{passive:false});document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
 key.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!opening&&active()){e.preventDefault();dialog.classList.add('is-open');dialog.setAttribute('aria-hidden','false');no.focus()}});
 const close=()=>{dialog.classList.remove('is-open');dialog.setAttribute('aria-hidden','true');returnToKeychain()};
 no.addEventListener('click',close);dialog.addEventListener('click',e=>{if(e.target===dialog)close()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog.classList.contains('is-open'))close()});
 const unlockAndOpen=()=>{if(opening)return;opening=true;dialog.classList.remove('is-open');dialog.setAttribute('aria-hidden','true');const target=center(lock),r=key.getBoundingClientRect();key.style.transition='left .5s cubic-bezier(.2,.8,.2,1),top .5s cubic-bezier(.2,.8,.2,1),transform .5s ease,opacity .45s ease';place(target.x-r.width/2,target.y-r.height/2);key.style.transform='perspective(900px) rotateZ(0deg) rotateY(0deg) rotateX(0deg)';window.setTimeout(()=>{art.classList.add('is-unlocked');key.style.transform='perspective(900px) translateZ(35px) rotateZ(-24deg) scale(.72)';key.style.opacity='0'},560);window.setTimeout(()=>{book.classList.add('is-opening');document.dispatchEvent(new CustomEvent('album:unlock-confirmed'))},1050);window.setTimeout(()=>{book.classList.remove('is-opening');book.classList.add('is-open');key.style.visibility='hidden'},3250)};
 yes.addEventListener('click',unlockAndOpen);
 document.addEventListener('album:close',()=>{book.classList.remove('is-open','is-opening');art.classList.remove('is-unlocked');key.style.opacity='1';key.style.visibility='';key.style.transition='';opening=false;returnToKeychain()});
 const sync=()=>{const show=active()&&!opening;key.style.visibility=show?'visible':'hidden';anchor.style.visibility=show?'visible':'hidden'};
 new MutationObserver(sync).observe(document.getElementById('memoriesHome'),{attributes:true,attributeFilter:['data-section']});window.addEventListener('resize',()=>{if(!dragging&&!opening)returnToKeychain()});sync();returnToKeychain();
})();