/* Album - pagine interne e sfogliatura, indipendente dai Ricordi */
(()=> {
 const book=document.querySelector('.album-cover-book');
 if(!book||book.dataset.pagesReady==='1')return;
 book.dataset.pagesReady='1';
 const interior=document.createElement('div');interior.className='album-book-interior';interior.setAttribute('aria-label','Pagine interne dell’album');
 const spreads=[
  ['I primi momenti','Ogni storia ha un inizio.'],
  ['Attimi da custodire','Piccole cose, ricordi immensi.'],
  ['Sempre noi','Le pagine più belle devono ancora arrivare.']
 ];
 let page=0,turning=false;
 const makePage=(side,index,title,subtitle)=>{
  const el=document.createElement('section');el.className='album-book-page '+side;
  el.innerHTML='<h3 class="album-page-heading"></h3><p class="album-page-subtitle"></p><div class="album-page-grid"></div><span class="album-page-number"></span>';
  el.querySelector('h3').textContent=title;el.querySelector('p').textContent=subtitle;
  const grid=el.querySelector('.album-page-grid');
  for(let i=0;i<4;i++){const slot=document.createElement('div');slot.className='album-photo-slot';const label=document.createElement('span');label.textContent='Un momento da ricordare';slot.appendChild(label);grid.appendChild(slot)}
  el.querySelector('.album-page-number').textContent=String(index+1);
  return el;
 };
 const spread=document.createElement('div');spread.className='album-book-spread';
 const left=makePage('left',0,...spreads[0]),right=makePage('right',1,...spreads[0]);
 spread.append(left,right);interior.appendChild(spread);
 const controls=document.createElement('div');controls.className='album-book-controls';
 const prev=document.createElement('button');prev.type='button';prev.setAttribute('aria-label','Pagina precedente');prev.textContent='‹';
 const count=document.createElement('span');const next=document.createElement('button');next.type='button';next.setAttribute('aria-label','Pagina successiva');next.textContent='›';
 controls.append(prev,count,next);interior.appendChild(controls);
 const hint=document.createElement('div');hint.className='album-book-hint';hint.textContent='Sfoglia con le frecce o trascina l’angolo della pagina';interior.appendChild(hint);
 book.appendChild(interior);
 const render=()=>{const pair=spreads[page];left.replaceWith(makePage('left',page*2,...pair));right.replaceWith(makePage('right',page*2+1,...pair));const pages=interior.querySelectorAll('.album-book-page');pages[0].classList.add('left');pages[1].classList.add('right');count.textContent=(page+1)+' / '+spreads.length;prev.disabled=page===0;next.disabled=page===spreads.length-1};
 const flip=dir=>{if(turning)return;const target=page+dir;if(target<0||target>=spreads.length)return;turning=true;const sheet=document.createElement('div');sheet.className='album-book-page-turn '+(dir>0?'next':'prev');sheet.innerHTML='<div class="turn-front"></div><div class="turn-back"></div>';interior.appendChild(sheet);requestAnimationFrame(()=>sheet.classList.add('is-turning'));setTimeout(()=>{page=target;sheet.remove();render();turning=false},880)};
 prev.addEventListener('click',()=>flip(-1));next.addEventListener('click',()=>flip(1));
 let start=null;interior.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=interior.getBoundingClientRect();if(e.clientX>r.left+r.width*.72||e.clientX<r.left+r.width*.28)start={x:e.clientX,y:e.clientY};});
 interior.addEventListener('pointerup',e=>{if(!start)return;const dx=e.clientX-start.x;start=null;if(Math.abs(dx)>55)flip(dx<0?1:-1)});
 render();
})();