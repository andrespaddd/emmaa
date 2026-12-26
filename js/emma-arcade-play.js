/* Emma Arcade: mobile-first original minigames. */
(()=>{
'use strict';
const E=window.EmmaArcadeEngine;
const el=(tag,cls,label)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(label!==undefined)a.textContent=label;return a};
const button=(cls,label,fn)=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
const stat=(label)=>{const a=el('div','arc-stat');const value=el('strong','','—');a.append(el('span','',label),value);return {a,value}};
const pretty=n=>n.toLocaleString('it-IT');
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('games-reduce-motion');
// Each decimal place rolls independently, including carries (99 -> 100).
// Only the visual counter is animated; the real score and records stay immediate.
function scoreCounter(value,isTime){
 let last,tracks=new Map();
 const stop=()=>{for(const t of tracks.values())t.animation.cancel();tracks.clear()};
 function set(n){
  if(n===last)return;
  const previous=last===null&&!isTime?0:last;last=n;
  const label=n==null?'—':pretty(n)+(isTime?' ms':'');
  value.dataset.scoreLength=label.length>9?'long':label.length>6?'wide':'normal';
  if(isTime||!Number.isSafeInteger(previous)||!Number.isSafeInteger(n)||n<=previous||reduced()||!value.animate){
   stop();value.textContent=label;value.removeAttribute?.('role');value.removeAttribute?.('aria-label');
   if(isTime&&n!=null&&!reduced()&&value.animate)value.animate([{transform:'scale(.94)',opacity:.75},{transform:'scale(1)',opacity:1}],{duration:165,easing:'ease-out'});return;
  }
  const positions=new Map();
  for(const [place,t] of tracks){
   const progress=t.animation.effect?.getComputedTiming().progress??(t.animation.playState==='finished'?1:0);
   positions.set(place,t.base+t.from+(t.to-t.from)*progress);
  }
  stop();
  const visual=el('i','arc-score-reels');visual.setAttribute('aria-hidden','true');
  let place=String(n).length-1;
  const duration=Math.min(635,245+Math.log10(n-previous+1)*125);
  for(const ch of label){
   if(!/[0-9]/.test(ch)){visual.append(el('i','arc-score-separator',ch));continue}
   const power=10**place,old=Math.floor(previous/power),next=Math.floor(n/power),digit=Number(ch);
   const position=positions.get(place)??old%10,base=Math.floor(position),from=position-base;
   let to=(digit-base%10+10)%10;
   if(to<from)to+=10;
   if(next-old>=10)to+=10;
   const reel=el('i','arc-score-reel');
   if(to===from)reel.textContent=ch;
   else{
    const strip=el('i','arc-score-strip');
    for(let i=0;i<=to;i++)strip.append(el('i','arc-score-digit',String((base+i)%10)));
    const shift=step=>'translate3d(0,'+(-1.18*step)+'em,0)';
    strip.style.transform=shift(to);reel.append(strip);
    const animation=strip.animate([{transform:shift(from)},{transform:shift(to)}],{duration:duration+Math.min(place,4)*18,easing:'cubic-bezier(.18,.72,.19,1)',fill:'both'});
    const digitPlace=place;tracks.set(digitPlace,{animation,base,from,to});
    animation.onfinish=()=>{if(tracks.get(digitPlace)?.animation!==animation)return;tracks.delete(digitPlace);reel.textContent=ch;animation.cancel()};
   }
   visual.append(reel);place--;
  }
  value.setAttribute('role','img');value.setAttribute('aria-label',label);
  value.replaceChildren(visual);
 }
 return {set,stop};
}
const BLOCK_PALETTES=[
   {id:'classic',name:'Classico',at:0,colors:['#E95780','#F0B747','#4AA9DF','#39B99B','#9875E4','#F28557']},
   {id:'sorbet',name:'Sorbetto',at:1000,colors:['#FF70AF','#FFC84D','#46CDE8','#61D995','#B088F7','#FF916D']},
   {id:'jewel',name:'Cristallo',at:3000,colors:['#BE4B75','#D49E39','#367BB9','#2F9A83','#7652BE','#D17149']},
   {id:'pixel',name:'Pixel',at:7500,colors:['#F85F5A','#F9CD41','#429DEC','#63D06E','#AE78EE','#F58C42']},
   {id:'titanium',name:'Titanio',at:15000,colors:['#D8447F','#E9AB45','#418BCB','#2BAD91','#8567CC','#E57B52']}
  ];
function gameUI(container,game,save,getRecord){
 let alive=true,cleanup=()=>{},reset=()=>{},recordChanged=()=>getRecord();
 const wrap=el('div','arc-play arc-'+game.id);
 const arrows=game.id==='frecce-mici',extra=arrows||window.EmmaArcadeExtra?.ids.includes(game.id);
 const top=el('div','arc-stats'),score=stat(extra?game.score:game.id==='riflessi'?'Ultimo tempo':game.id==='numeri-mici'?'Tessera max':'Punti'),best=stat('Il tuo record');
 const msg=el('p','arc-message');msg.setAttribute('role','status');
 const board=el('div','arc-game-area'),controls=el('div','arc-controls');
 const bottom=el('div','arc-footer');
 const restart=button('arc-secondary','↻ Nuova partita',()=>reset());
 const help=el('details','arc-help');help.append(el('summary','','Come si gioca'),el('p','',game.description));
 const mascot=el('img','arc-score-mascot');mascot.src='./assets/love-meter/'+game.art+'.webp';mascot.alt='';mascot.draggable=false;
 const memoryPanel=game.id==='memory-mici'?el('div','arc-memory-panel'):null,memoryViewport=memoryPanel?el('div','arc-memory-pages'):null,memoryModeHost=memoryPanel?el('div','arc-memory-mode-host'):null;
 const memoryStatus=memoryPanel?stat('Errori rimasti'):null;
 if(memoryPanel){memoryStatus.a.classList.add('arc-memory-remaining');memoryStatus.a.firstElementChild.classList.add('arc-memory-remaining-label');memoryStatus.value.classList.add('arc-memory-remaining-value');top.append(score.a,best.a,memoryStatus.a);memoryPanel.append(top,msg,board,controls);memoryViewport.append(memoryPanel);wrap.append(memoryViewport,memoryModeHost)}
 else if(extra||['blocchi-mici','numeri-mici','pioggia-mici','riflessi'].includes(game.id)){top.append(score.a,best.a);wrap.append(top,msg,board,controls)}else{top.append(mascot,score.a,best.a);bottom.append(restart,help);wrap.append(top,msg,board,controls,bottom)}container.append(wrap);
 const scoreDisplay=scoreCounter(score.value,game.id==='riflessi'),bestDisplay=scoreCounter(best.value,game.id==='riflessi');
 const updateBest=()=>bestDisplay.set(recordChanged());
 const update=(n,record=true,recordId)=>{
  scoreDisplay.set(n);
  if(record&&n>0)save(n,recordId);updateBest()
 };
 function setMessage(t){if(msg.textContent!==t)msg.textContent=t}
 function listen(target,name,fn,opts){target.addEventListener(name,fn,opts);const prev=cleanup;cleanup=()=>{prev();target.removeEventListener(name,fn,opts)}}
 function start(factory){cleanup();cleanup=()=>{};board.replaceChildren();controls.replaceChildren();factory();updateBest()}
 function grid(w,h,click){
  const g=el('div','arc-grid');g.style.setProperty('--cols',w);g.dataset.grid=String(w)+'x'+h;
  const cells=Array.from({length:w*h},(_,i)=>{
   const c=el(click?'button':'div','arc-tile');if(click){c.type='button';c.setAttribute('aria-label','Riga '+(Math.floor(i/w)+1)+', colonna '+(i%w+1));c.addEventListener('click',ev=>click(i%w,Math.floor(i/w),ev))}
   g.append(c);return c;
  });
  board.append(g);return {g,cells,w,h};
 }
 function draw(grid,b,preview=[]){
  const p=new Map(preview.map(v=>[v[1]*grid.w+v[0],v[2]]));
  grid.cells.forEach((c,i)=>{
   const v=b[Math.floor(i/grid.w)][i%grid.w];const mark=p.get(i);
   const old=Number(c.dataset.value||0);
   if(grid.w===8&&grid.h===8&&c.dataset.value===String(v)&&c.dataset.preview===String(mark||0))return;
   if(grid.w===8&&grid.h===8)c.dataset.preview=String(mark||0);
   c.className='arc-tile'+(v?' arc-colored arc-color-'+v:'')+(mark?' arc-ghost arc-color-'+mark:'')+(v&&!old?' arc-tile-arrive':'')+(old&&!v?' arc-tile-cleared':'');
   c.dataset.value=String(v);
  });
 }
 function miniature(piece){
  const p=el('span','arc-mini');const w=Math.max(...piece.cells.map(c=>c[0]))+1,h=Math.max(...piece.cells.map(c=>c[1]))+1;
  p.dataset.rows=String(h);p.style.gridTemplateColumns='repeat('+w+', 1fr)';p.style.gridTemplateRows='repeat('+h+', 1fr)';
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const filled=piece.cells.some(c=>c[0]===x&&c[1]===y);
   p.append(el('span',filled?'arc-tile arc-colored arc-color-'+piece.color:'arc-mini-empty'));
  }
  return p;
 }
 // Read the grid's layout coordinates, never the animated tile rectangles.
 // The first cell may be scaling after a drop or a line clear.
 function geometry(grid){
  const area=grid.g.getBoundingClientRect(),first=grid.cells[0],
   lastCol=grid.cells[grid.w-1],lastRow=grid.cells[(grid.h-1)*grid.w];
  const pitchX=(lastCol.offsetLeft-first.offsetLeft)/(grid.w-1),
   pitchY=(lastRow.offsetTop-first.offsetTop)/(grid.h-1);
  const scaleX=area.width/grid.g.offsetWidth||1,scaleY=area.height/grid.g.offsetHeight||1;
  const originX=area.left+(grid.g.clientLeft||0)*scaleX,originY=area.top+(grid.g.clientTop||0)*scaleY;
  return {originX,originY,scaleX,scaleY,left:first.offsetLeft,top:first.offsetTop,
   pitchX,pitchY,cellW:first.offsetWidth,cellH:first.offsetHeight,w:grid.w,h:grid.h};
 }
 function cellBox(grid,x,y){
  const c=grid.cells[y*grid.w+x];
  return {left:c.offsetLeft,top:c.offsetTop,width:c.offsetWidth,height:c.offsetHeight};
 }
 function floatingTile(grid,x,y,cls,text='',pos=cellBox(grid,x,y)){
  const tile=el('span','arc-floating-tile '+cls,text);
  Object.assign(tile.style,{width:pos.width+'px',height:pos.height+'px',left:pos.left+'px',top:pos.top+'px'});
  tile.setAttribute('aria-hidden','true');return tile;
 }
 function effectLayer(grid){const layer=el('div','arc-effect-layer');layer.setAttribute('aria-hidden','true');grid.g.append(layer);return layer}
 function garden(){
  const palettes=BLOCK_PALETTES;
  const role=window.LoveAuth?.role||'anteprima',key='emmaBlocksRound_v2_'+role;
  let stored=null;try{stored=JSON.parse(localStorage.getItem(key)||'null')}catch(_){}
  let s=E.restoreGarden(stored?.round)||E.newGarden(),selected=s.tray.findIndex(p=>p&&E.available(s.board,p.cells)),drag=null,suppressUntil=0,suppressButton=null;
  const savedSkin=({night:'pixel',mono:'titanium'})[stored?.skin]||stored?.skin;
  let skin=palettes.find(p=>p.id===savedSkin)||palettes[0],previewSkin=null;
  const STYLE_PREVIEW_ENABLED=true; // Temporary visual QA; does not unlock or persist a style.
  const visualSkin=()=>previewSkin||skin;
  const highest=()=>Math.max(getRecord()||0,s.score,E.validScore("blocchi-mici",stored?.best)?stored.best:0);
  if(skin.at>highest())skin=palettes[0];
  const g=grid(8,8,(x,y,ev)=>{if(!drag&&(ev?.detail===0||performance.now()>=suppressUntil))place(selected,x,y)});g.g.classList.add('arc-garden-board');
  const tray=el('div','arc-tray'),slots=[];
  const nativeTouch='ontouchstart' in window;
  const dialog=container.closest('dialog')||wrap;
  const effects=new Set(),styleRow=el('div','arc-skin-row'),activeStyle=el('strong','arc-skin-active');
  styleRow.append(el('span','','Stile'),activeStyle);
  const skinCard=el('section','arc-skin-card'),skinHead=el('div','arc-skin-head'),skinInfo=el('div','arc-skin-info');
  const nextCaption=el('span','arc-skin-caption','Prossimo stile'),nextName=el('strong','arc-skin-next-name');
  skinInfo.append(nextCaption,nextName);
  const skinActions=el('div','arc-skin-actions'),lock=el('span','arc-skin-lock');
  lock.setAttribute('aria-hidden','true');
  const stylesButton=button('arc-skin-open','Stili',()=>toggleStyles(undefined,'owned'));
  stylesButton.setAttribute('aria-expanded','false');stylesButton.setAttribute('aria-controls','arcBlockStyles');
  stylesButton.setAttribute('aria-label','Mostra gli stili sbloccati');
  const previewButton=button('arc-skin-open arc-skin-test','Prova',()=>toggleStyles(undefined,'preview'));
  previewButton.hidden=!STYLE_PREVIEW_ENABLED;previewButton.setAttribute('aria-expanded','false');previewButton.setAttribute('aria-controls','arcBlockStyles');previewButton.setAttribute('aria-label','Prova tutti gli stili temporaneamente');
  skinActions.append(lock,stylesButton,previewButton);skinHead.append(skinInfo,skinActions);
  const nextPreview=el('div','arc-skin-preview'),track=el('div','arc-skin-track'),fill=el('span','arc-skin-fill');
  track.append(fill);track.setAttribute('role','progressbar');track.setAttribute('aria-label','Prossimo stile');
  const progressText=el('div','arc-skin-progress-text'),progressPoints=el('span',''),progressPercent=el('span','');
  progressText.append(progressPoints,progressPercent);
  const styleMenu=el('div','arc-skin-menu');styleMenu.id='arcBlockStyles';styleMenu.hidden=true;
  skinCard.append(skinHead,nextPreview,track,progressText,styleMenu);
  controls.append(tray,styleRow,skinCard);
  let previewId='',menuSignature='',menuMode='owned';
  function toggleStyles(force,mode=menuMode){
   const open=force??(styleMenu.hidden||mode!==menuMode);
   const trigger=mode==='preview'?previewButton:stylesButton;
   styleMenu.hidden=!open||trigger.hidden||trigger.disabled;
   if(!styleMenu.hidden)menuMode=mode;
   stylesButton.setAttribute('aria-expanded',String(!styleMenu.hidden&&menuMode==='owned'));
   previewButton.setAttribute('aria-expanded',String(!styleMenu.hidden&&menuMode==='preview'));
   if(!styleMenu.hidden)refreshStyles();
  }
  function swatches(target,p,limit=5){
   target.dataset.previewSkin=p.id;target.replaceChildren();
   for(const color of p.colors.slice(0,limit)){
    const swatch=el('span','arc-skin-swatch');swatch.style.setProperty('--swatch',color);target.append(swatch);
   }
   target.setAttribute('aria-hidden','true');
  }
  board.classList.add('arc-block-board-wrap');
  const endDelay=3000;
  let restartAt=s.ended&&Number.isFinite(stored?.restartAt)&&stored.restartAt>0?Math.min(stored.restartAt,Date.now()+endDelay):null;
  let endTimer=null,endPanel=null,endCount=null;
  function clearEnd(){
   if(endTimer!==null){clearTimeout(endTimer);endTimer=null}
   endPanel?.remove();endPanel=null;endCount=null;g.g.classList.remove('arc-round-ended');
  }
  function restartRound(){
   if(!alive||!s.ended)return;
   clearEnd();effects.forEach(n=>{n.getAnimations?.({subtree:true}).forEach(a=>a.cancel());n.remove()});effects.clear();
   s=E.newGarden();selected=s.tray.findIndex(p=>p&&E.available(s.board,p.cells));restartAt=null;
   persist();render();
  }
  function tickEnd(){
   if(endTimer!==null){clearTimeout(endTimer);endTimer=null}
   if(!alive||!s.ended)return;
   const remaining=restartAt-Date.now();
   if(remaining<=0){restartRound();return}
   const seconds=Math.ceil(remaining/1000);
   if(endCount)endCount.textContent='Nuova partita tra '+seconds+' s';
   endTimer=setTimeout(tickEnd,Math.min(remaining,remaining-(seconds-1)*1000));
  }
  function showEnd(){
   if(!s.ended)return;
   if(!restartAt){restartAt=Date.now()+endDelay;persist()}
   if(restartAt<=Date.now()){restartRound();return}
   if(!endPanel){
    g.g.classList.add('arc-round-ended');
    endPanel=el('div','arc-block-end');endPanel.setAttribute('aria-hidden','true');
    const card=el('div','arc-block-end-card');
    const points=el('strong','arc-block-end-score',pretty(s.score));
    const progress=el('div','arc-block-end-track'),bar=el('span','arc-block-end-progress');
    bar.style.setProperty('--end-time',Math.max(1,restartAt-Date.now())+'ms');progress.append(bar);
    endCount=el('span','arc-block-end-count');
    card.append(el('span','arc-block-end-title','Partita terminata'),points,el('span','arc-block-end-label','Punti'),endCount,progress);
    endPanel.append(card);board.append(endPanel);
   }
   tickEnd();
  }
  function persist(){
   if(s.ended&&!restartAt)restartAt=Date.now()+endDelay;
   stored={round:E.serializeGarden(s),skin:skin.id,best:highest(),restartAt:s.ended?restartAt:null};
   try{localStorage.setItem(key,JSON.stringify(stored))}catch(_){}
  }
  function applySkin(){const shown=visualSkin();wrap.dataset.blockSkin=shown.id;shown.colors.forEach((value,i)=>wrap.style.setProperty('--blocks-color-'+(i+1),value))}
  function refreshStyles(){
   const high=highest(),unlocked=palettes.filter(p=>high>=p.at),next=palettes.find(p=>p.at>high);
   activeStyle.textContent=visualSkin().name+(previewSkin?' · Anteprima':'');
   stylesButton.hidden=unlocked.length<2;
   stylesButton.disabled=previewButton.disabled=!!drag||s.ended;
   if(stylesButton.disabled||(!styleMenu.hidden&&menuMode==='owned'&&stylesButton.hidden))toggleStyles(false);
   lock.hidden=!next;
   nextCaption.textContent=next?'Prossimo stile':'Collezione completa';
   nextName.textContent=next?next.name:'Tutti gli stili sbloccati';
   const preview=next||visualSkin();
   if(previewId!==preview.id){previewId=preview.id;swatches(nextPreview,preview)}
   const pct=next?Math.min(100,Math.floor(high/next.at*100)):100;
   fill.style.width=pct+'%';
   track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(pct));
   progressPoints.textContent=next?pretty(high)+' / '+pretty(next.at)+' punti record':'5 / 5 stili';
   progressPercent.textContent=pct+'%';
   const testing=menuMode==='preview'&&STYLE_PREVIEW_ENABLED,options=testing?palettes:unlocked;
   const signature=menuMode+':'+unlocked.map(p=>p.id).join(',')+':'+skin.id+':'+(previewSkin?.id||'');
   if(menuSignature!==signature){
    menuSignature=signature;styleMenu.replaceChildren(el('strong','arc-skin-menu-title',testing?'Prova tutti gli stili':'I tuoi stili'));
    for(const p of options){
     const choice=button('arc-skin-choice','',()=>{
      if(drag||s.ended||(!testing&&highest()<p.at))return;
      if(testing){previewSkin=p===skin?null:p;applySkin()}
      else{previewSkin=null;skin=p;applySkin();persist()}
      refreshStyles();toggleStyles(false);(testing?previewButton:stylesButton).focus?.();
     });
     const isSelected=p.id===visualSkin().id;
     choice.dataset.skin=p.id;choice.setAttribute('aria-pressed',String(isSelected));
     const sample=el('span','arc-skin-menu-preview');swatches(sample,p,3);
     choice.append(sample,el('span','arc-skin-choice-name',p.name+(testing&&high<p.at?' · Bloccato':'')),el('span','arc-skin-choice-check',isSelected?'✓':''));
     styleMenu.append(choice);
    }
    if(testing&&previewSkin)styleMenu.append(button('arc-skin-reset','Torna allo stile scelto',()=>{previewSkin=null;applySkin();refreshStyles();toggleStyles(false);previewButton.focus?.()}));
   }
  }
  listen(document,'pointerdown',ev=>{if(!styleMenu.hidden&&!skinCard.contains(ev.target))toggleStyles(false)});
  listen(document,'keydown',ev=>{if(ev.key==='Escape'&&!styleMenu.hidden){ev.preventDefault();ev.stopPropagation();toggleStyles(false);(menuMode==='preview'?previewButton:stylesButton).focus?.()}});
  recordChanged=()=>{refreshStyles();return highest()||null};applySkin();refreshStyles();
  let ghostCells=new Map();
  function paint(x,y,index=selected,ghostOnly=false){
   const p=s.tray[index],next=new Map();
   if(p&&Number.isInteger(x)&&Number.isInteger(y)&&E.fits(s.board,p.cells,x,y))p.cells.forEach(([dx,dy])=>next.set((y+dy)*8+x+dx,p.color));
   if(!ghostOnly){draw(g,s.board,[...next].map(([i,c])=>[i%8,Math.floor(i/8),c]))}
   else{
    // Only the cells entering/leaving the preview are changed while dragging.
    for(const [i,c] of ghostCells)if(next.get(i)!==c){g.cells[i].classList.remove('arc-ghost','arc-color-'+c);g.cells[i].dataset.preview='0'}
    for(const [i,c] of next)if(ghostCells.get(i)!==c){g.cells[i].classList.add('arc-ghost','arc-color-'+c);g.cells[i].dataset.preview=String(c)}
   }
   ghostCells=next;
  }
  function animateClear(move){
   if(!move?.vanished?.length||reduced())return;
   for(const prior of effects){prior.getAnimations?.({subtree:true}).forEach(a=>a.cancel());prior.remove()}effects.clear();
   const boxes=g.cells.map((_,i)=>cellBox(g,i%8,Math.floor(i/8)));
   const boxAt=(x,y)=>boxes[y*8+x];
   const layer=effectLayer(g);effects.add(layer);const animations=[];
   const combo=move.combo>1,level=Math.min(move.combo,8),duration=combo?1050:650;
   function animate(node,frames,options){if(node.animate)animations.push(node.animate(frames,options))}
   for(const {x,y,color} of move.vanished){
    const t=floatingTile(g,x,y,'arc-tile arc-colored arc-color-'+color,'',boxAt(x,y));layer.append(t);
    const delay=(x+y)*8;
    animate(t,[{opacity:1,transform:'scale(1)'},{opacity:1,transform:'scale(1.09)',offset:.25},{opacity:0,transform:'scale(.16) rotate(12deg)'}],{duration:combo?380:280,delay,easing:'ease-out',fill:'both'});
   }
   for(const [vertical,indices] of [[false,move.rows],[true,move.cols]])for(const index of indices){
    const first=boxAt(vertical?index:0,vertical?0:index),last=boxAt(vertical?index:7,vertical?7:index);
    const streak=el('span','arc-line-flash'+(vertical?' arc-line-vertical':''));
    Object.assign(streak.style,{left:first.left+'px',top:first.top+'px',width:(last.left+last.width-first.left)+'px',height:(last.top+last.height-first.top)+'px'});
    layer.append(streak);animate(streak,[{opacity:0,transform:vertical?'scaleY(.04)':'scaleX(.04)'},{opacity:1,transform:'scale(1)',offset:.32},{opacity:0,transform:'scale(1.06)'}],{duration:340,easing:'ease-out',fill:'both'});
   }
   if(combo){
    layer.classList.add('arc-combo-layer');
    layer.dataset.combo=String(move.combo);
    const halo=el('span','arc-combo-halo');layer.append(halo);
    animate(halo,[{opacity:0,transform:'translate(-50%,-50%) scale(.25)'},{opacity:.8,transform:'translate(-50%,-50%) scale(.85)',offset:.22},{opacity:0,transform:'translate(-50%,-50%) scale(1.55)'}],{duration:680,easing:'ease-out',fill:'both'});
    // Bounded burst; fragments originate from the actual cleared cells.
    const count=Math.min(24,8+level*2,move.vanished.length*2);
    for(let i=0;i<count;i++){
     const cell=move.vanished[Math.floor(i*move.vanished.length/count)],pos=boxAt(cell.x,cell.y);
     const spark=el('span','arc-combo-spark arc-color-'+cell.color+(i%3===0?' arc-combo-star':''));
     const angle=i*2.399963,reach=25+level*4+i%4*7;
     Object.assign(spark.style,{left:(pos.left+pos.width/2)+'px',top:(pos.top+pos.height/2)+'px'});
     layer.append(spark);animate(spark,[{opacity:0,transform:'translate(-50%,-50%) scale(.4)'},{opacity:1,transform:'translate(-50%,-50%) scale(1.1)',offset:.15},{opacity:0,transform:'translate('+Math.round(Math.cos(angle)*reach)+'px,'+Math.round(Math.sin(angle)*reach-14)+'px) rotate('+((i%2?1:-1)*145)+'deg) scale(.2)'}],{duration:620+i%3*65,delay:i%5*18,easing:'cubic-bezier(.15,.7,.25,1)',fill:'both'});
    }
   }
   const label=el('span',combo?'arc-clear-pop arc-combo-pop':'arc-clear-pop');
   if(combo){
    label.append(el('span','arc-combo-kicker','COMBO'),el('strong','arc-combo-number','×'+pretty(move.combo)),el('span','arc-combo-points','+'+pretty(move.earned)+' punti'));
    label.dataset.tier=level>=5?'high':level>=3?'mid':'base';
   }else label.textContent='+'+pretty(move.earned);
   layer.append(label);animate(label,combo?[{opacity:0,transform:'translate(-50%,-45%) scale(.45) rotate(-8deg)'},{opacity:1,transform:'translate(-50%,-50%) scale(1.14) rotate(3deg)',offset:.18},{opacity:1,transform:'translate(-50%,-50%) scale(1) rotate(0deg)',offset:.34},{opacity:1,transform:'translate(-50%,-60%) scale(1)',offset:.7},{opacity:0,transform:'translate(-50%,-105%) scale(.9)'}]:[{opacity:0,transform:'translate(-50%,8px) scale(.8)'},{opacity:1,transform:'translate(-50%,-6px) scale(1.08)',offset:.2},{opacity:1,transform:'translate(-50%,-20px)',offset:.65},{opacity:0,transform:'translate(-50%,-44px)'}],{duration,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
   if(!animations.length){layer.remove();effects.delete(layer);return}
   Promise.allSettled(animations.map(a=>a.finished)).then(()=>{layer.remove();effects.delete(layer)});
  }
  function place(index,x,y){
   if(s.ended||index<0||!s.tray[index])return false;
   if(!E.gardenMove(s,index,x,y)){paint();setMessage('Qui non entra. Prova un altro spazio.');return false}
   selected=s.tray.findIndex(p=>p&&E.available(s.board,p.cells));persist();render();if(!s.ended)animateClear(s.lastMove);return true;
  }
  function select(index){
   if(s.ended||!s.tray[index]||slots[index]?.blocked)return;selected=index;refreshSlots(false);paint();
  }
  function refreshSlots(checkAvailability=true){
   slots.forEach((slot,i)=>{
    const p=s.tray[i],b=slot.button,changed=slot.piece!==p;
    const shape=p?JSON.stringify(p.cells):'';
    if(checkAvailability||changed)slot.blocked=!!p&&!E.available(s.board,p.cells);
    b.disabled=!p||s.ended||slot.blocked;b.classList.toggle('selected',i===selected&&!slot.blocked);
    b.classList.toggle('arc-piece-blocked',slot.blocked);
    b.setAttribute('aria-pressed',String(i===selected&&!slot.blocked));b.setAttribute('aria-label','Pezzo '+(i+1)+(p?(slot.blocked?' non posizionabile':' disponibile'):' utilizzato'));
    if(changed||slot.shape!==shape){
     slot.piece=p;slot.shape=shape;b.replaceChildren(p?miniature(p):el('span','arc-used','✓'));
     if(p&&!reduced()&&b.firstElementChild.animate)b.firstElementChild.animate([{transform:'scale(.84)',opacity:.65},{transform:'none',opacity:1}],{duration:180,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
   });
   stylesButton.disabled=previewButton.disabled=!!drag||s.ended;if(stylesButton.disabled)toggleStyles(false);
  }
  function render(){
   paint();update(s.score);refreshSlots();refreshStyles();
   const m=s.lastMove;setMessage(s.ended?'Partita terminata':m?.lines?'+'+pretty(m.earned)+' punti · '+m.lines+(m.lines===1?' linea':' linee')+(m.combo>1?' · Combo ×'+m.combo:''):s.combo>0?'Combo ×'+s.combo+(s.comboMisses?' · 1 mossa per salvarla':''):m?.comboLost?'Combo terminata':'Partita salvata automaticamente');
   if(s.ended)showEnd();
  }
  function grabbed(p,b,event){
   const mini=b.querySelector('.arc-mini'),nodes=[...mini.children],w=Math.max(...p.cells.map(c=>c[0]))+1;
   let nearest=null,distance=Infinity;
   for(const [cx,cy] of p.cells){
    const r=nodes[cy*w+cx].getBoundingClientRect();
    const fx=Math.max(0,Math.min(1,(event.clientX-r.left)/r.width)),fy=Math.max(0,Math.min(1,(event.clientY-r.top)/r.height));
    const dx=event.clientX-r.left-fx*r.width,dy=event.clientY-r.top-fy*r.height,d=dx*dx+dy*dy;
    if(d<distance){distance=d;nearest={cx,cy,fx:d ? .5 : fx,fy:d ? .5 : fy}}
   }
   return nearest;
  }
  // One small pre-rendered piece, moved by the compositor only. No drawing,
  // layout queries or animation duration in the pointer-move path.
  function buildProxy(p,geo){
   const node=el('div','arc-drag-piece arc-block-drag-sprite arc-blocchi-mici');node.setAttribute('aria-hidden','true');node.style.background='transparent';
   const shown=visualSkin();node.dataset.blockSkin=shown.id;shown.colors.forEach((value,i)=>node.style.setProperty('--blocks-color-'+(i+1),value));
   const width=Math.max(...p.cells.map(c=>c[0]))*geo.pitchX+geo.cellW,height=Math.max(...p.cells.map(c=>c[1]))*geo.pitchY+geo.cellH;
   Object.assign(node.style,{width:width+'px',height:height+'px'});
   for(const [x,y] of p.cells){const tile=el('span','arc-tile arc-colored arc-color-'+p.color);Object.assign(tile.style,{left:x*geo.pitchX+'px',top:y*geo.pitchY+'px',width:geo.cellW+'px',height:geo.cellH+'px',boxSizing:'border-box'});node.append(tile)}
   g.g.classList.add('arc-grid-dragging');g.g.append(node);return {node};
  }
  function previewDrag(d){
   if(drag!==d)return;
   const target=E.gardenDropTarget(s.board,d.piece.cells,d.pos,d.geo);
   d.target=target;
   const key=target?target.col+':'+target.row:'';
   if(key!==d.previewKey){d.previewKey=key;target?paint(target.col,target.row,d.index,true):paint(undefined,undefined,d.index,true)}
  }
  function moveDrag(ev){
   const d=drag;if(!d||ev.pointerId!==d.id||!!ev.nativeTouch!==d.nativeTouch)return;
   if(ev.cancelable&&ev.type!=='pointerrawupdate')ev.preventDefault();
   // A delayed pointermove must never override a newer raw touch sample.
   if(!d.nativeTouch&&Number.isFinite(ev.timeStamp)&&ev.timeStamp<d.lastStamp)return;
   if(!d.nativeTouch&&Number.isFinite(ev.timeStamp))d.lastStamp=ev.timeStamp;
   // Leave the piece clearly above-left of the fingertip. Taper the offset
   // near the screen's right/bottom edges so every board cell stays reachable.
   // On a phone the viewport may shift (browser bars, iframe, scrolling).
   // Resolve the touch against the board's current rectangle, in local pixels.
   if(d.nativeTouch){
    const area=g.g.getBoundingClientRect(),geo=d.geo;
    geo.scaleX=area.width/g.g.offsetWidth||1;geo.scaleY=area.height/g.g.offsetHeight||1;
    geo.originX=area.left+(g.g.clientLeft||0)*geo.scaleX;geo.originY=area.top+(g.g.clientTop||0)*geo.scaleY;
   }
   const geo=d.geo,offsetX=Math.min(d.offsetX,Math.max(0,((window.innerWidth||Infinity)-ev.clientX)*.8)),
    offsetY=Math.min(d.offsetY,Math.max(0,((window.innerHeight||Infinity)-ev.clientY)*.8));
   const pos=E.dragPosition({x:(ev.clientX-offsetX-geo.originX)/geo.scaleX,y:(ev.clientY-offsetY-geo.originY)/geo.scaleY},geo,d.grab);
   if(d.pos?.x===pos.x&&d.pos?.y===pos.y)return;
   d.pos=pos;
   if(Math.abs(ev.clientX-d.startX)>4||Math.abs(ev.clientY-d.startY)>4)d.moved=true;
   // Direct compositor transform, no easing or input delay.
   if(d.nativeTouch){
    // Use a single main-thread layout position for the mobile sprite and ghost,
    // instead of letting an independent GPU transform trail the touch preview.
    d.proxy.node.style.left=pos.x+'px';d.proxy.node.style.top=pos.y+'px';
   }else drag.proxy.node.style.transform='translate3d('+pos.x+'px,'+pos.y+'px,0)';
   // Resolve the nearest position from this exact touch sample. Only
   // mutate the grid when the destination actually changes.
   previewDrag(d);
  }
  function beginDrag(ev,index){
   const p=s.tray[index],b=slots[index].button;
   if(!p||s.ended||slots[index].blocked||drag||!ev.isPrimary||ev.button!==0||(nativeTouch&&ev.pointerType==='touch'&&!ev.nativeTouch))return;
   if(ev.cancelable)ev.preventDefault();
   // Settle the opening transform before measuring the grid-local sprite origin.
   dialog.getAnimations?.().forEach(a=>{if(a.playState==='running')a.finish()});
   b.firstElementChild?.getAnimations?.().forEach(a=>a.finish());
   const geo=geometry(g),grab=grabbed(p,b,ev);
   if(!grab||!geo.cellW||!(geo.pitchX>0&&geo.pitchY>0))return;
   selected=index;
   const mouse=ev.pointerType==='mouse',offsetX=mouse?0:Math.min(48,Math.max(30,Math.round(geo.cellW))),
    offsetY=mouse?0:Math.min(64,Math.max(42,Math.round(geo.cellH*1.4)));
   const proxy=buildProxy(p,geo);
   if(ev.nativeTouch)proxy.node.classList.add('arc-native-touch');
   drag={id:ev.pointerId,nativeTouch:!!ev.nativeTouch,index,piece:p,button:b,grab,proxy,geo,offsetX,offsetY,startX:ev.clientX,startY:ev.clientY,moved:false,previewKey:null,target:null,lastStamp:-Infinity};
   paint(undefined,undefined,index,true);
   b.classList.add('is-dragging');
   if(!ev.nativeTouch)try{b.setPointerCapture(ev.pointerId)}catch(_){}
   moveDrag(ev);refreshSlots(false);
  }
  function endDrag(ev,cancelled=false){
   if(!drag||(ev&&(ev.pointerId!==drag.id||!!ev.nativeTouch!==drag.nativeTouch)))return;
   // The final sample may be newer than the last pointermove (especially on
   // mobile). Resolve it with the same nearest-cell calculation before placing.
   if(ev&&!cancelled)moveDrag(ev);
   const d=drag;drag=null;
   d.button.classList.remove('is-dragging');
   if(!d.nativeTouch)try{if(d.button.hasPointerCapture(d.id))d.button.releasePointerCapture(d.id)}catch(_){}
   suppressUntil=performance.now()+240;suppressButton=d.button;
   const pos=d.pos;
   const target=!cancelled&&d.moved?d.target:null;
   d.proxy.node.remove();g.g.classList.remove('arc-grid-dragging');
   if(target&&place(d.index,target.col,target.row))return;
   paint();refreshSlots(false);
   if(d.moved&&!cancelled&&pos?.inBoard)setMessage('Qui non entra. Puoi provare lo stesso pezzo altrove.');

  }
  // Native TouchEvents are a single stream, keyed by the original finger;
  // ignore duplicate pointer/raw events generated by the same Android gesture.
  function touchSample(ev,touch){
   return {pointerId:touch.identifier,clientX:touch.clientX,clientY:touch.clientY,pointerType:'touch',nativeTouch:true,
    isPrimary:true,button:0,cancelable:ev.cancelable,preventDefault:()=>ev.preventDefault()};
  }
  function handleTouch(ev,end=false,cancel=false){
   if(!drag?.nativeTouch)return;
   const touch=Array.from(ev.changedTouches||[]).find(t=>t.identifier===drag.id);
   if(!touch)return;
   if(ev.cancelable)ev.preventDefault();
   const sample=touchSample(ev,touch);
   if(end)endDrag(sample,cancel);else moveDrag(sample);
  }
  for(let i=0;i<3;i++){
   const b=button('arc-piece','',ev=>{if(ev.detail===0||b!==suppressButton||performance.now()>=suppressUntil)select(i)});
   slots.push({button:b,piece:undefined,shape:''});
   b.addEventListener('pointerdown',ev=>beginDrag(ev,i));
   if(nativeTouch)b.addEventListener('touchstart',ev=>{
    if(drag||ev.touches.length!==1)return;
    const touch=ev.changedTouches[0];if(touch)beginDrag(touchSample(ev,touch),i);
   },{passive:false});
   b.addEventListener('lostpointercapture',ev=>{if(drag&&!drag.nativeTouch&&drag.id===ev.pointerId)endDrag(ev,true)});
   tray.append(b);
  }
  if(nativeTouch){
   listen(window,'touchmove',ev=>handleTouch(ev),{passive:false,capture:true});
   listen(window,'touchend',ev=>handleTouch(ev,true),{passive:false,capture:true});
   listen(window,'touchcancel',ev=>handleTouch(ev,true,true),{passive:false,capture:true});
  }
  listen(window,'pointermove',moveDrag,{passive:false});
  if('onpointerrawupdate' in window)listen(window,'pointerrawupdate',moveDrag,{passive:true});
  listen(window,'pointerup',ev=>endDrag(ev));
  listen(window,'pointercancel',ev=>endDrag(ev,true));
  listen(window,'blur',()=>endDrag(null,true));
  listen(window,'resize',()=>endDrag(null,true));
  listen(dialog,'scroll',()=>{if(drag)endDrag(null,true)});
  listen(document,'visibilitychange',()=>{if(document.hidden)endDrag(null,true);else if(s.ended)tickEnd()});
  g.cells.forEach((c,i)=>c.addEventListener('pointerenter',ev=>{if(ev.pointerType==='mouse'&&!drag)paint(i%8,Math.floor(i/8))}));
  g.g.addEventListener('pointerleave',()=>{if(!drag)paint()});
  const prev=cleanup;cleanup=()=>{clearEnd();endDrag(null,true);effects.forEach(n=>{n.getAnimations?.({subtree:true}).forEach(a=>a.cancel());n.remove()});effects.clear();prev()};
  persist();render();
 }
 function swipeTarget(target,fn){
  let origin=null;
  target.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;origin={id:e.pointerId,x:e.clientX,y:e.clientY};target.setPointerCapture(e.pointerId)});
  target.addEventListener('pointerup',e=>{if(!origin||origin.id!==e.pointerId)return;const dx=e.clientX-origin.x,dy=e.clientY-origin.y;origin=null;
   if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;
   fn(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));
  });target.addEventListener('pointercancel',()=>origin=null);target.addEventListener('lostpointercapture',()=>origin=null);
 }
 const dirs=[['left','←'],['up','↑'],['down','↓'],['right','→']];
 const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
 function arrowControls(fn){
  const group=el('div','arc-arrows');
  const names={left:'Sinistra',up:'Su',down:'Giù',right:'Destra'};
  dirs.forEach(([d,t])=>{const b=button('arc-key',t,()=>fn(d));b.setAttribute('aria-label',names[d]);group.append(b)});controls.append(group);return group;
 }
 function numbers(){
  const palettes=BLOCK_PALETTES.map((p,i)=>({...p,at:[0,128,512,2048,8192][i],colors:[...p.colors,...[i===1?'#F477D4':'#D66CB0',i===1?'#758DF9':'#708BE0']]}));
  const key='emmaNumbersRound_v1_'+(window.LoveAuth?.role||'anteprima');
  let stored=null;try{stored=JSON.parse(localStorage.getItem(key)||'null')}catch(_){}
  let s=E.restoreNumbers(stored?.round)||E.newNumbers(),skin=palettes.find(p=>p.id===stored?.skin)||palettes[0],preview=null;
  let running=null,celebration=null,endTimer=null,endPanel=null,endCount=null,restartAt=s.ended&&Number.isFinite(stored?.restartAt)?Math.min(stored.restartAt,Date.now()+3000):null;
  const high=()=>Math.max(getRecord()||0,s.highest,E.validScore('numeri-mici',stored?.best)?stored.best:0),shown=()=>preview||skin;
  if(skin.at>high())skin=palettes[0];
  const g=grid(5,5);g.g.classList.add('arc-number-board');board.classList.add('arc-block-board-wrap');
  const next=el('div','arc-next arc-number-next'),nextLabel=el('span','','Prossima tessera'),nextTile=el('strong','arc-next-number'),turns=el('span','arc-number-turns');
  next.append(nextLabel,nextTile,turns);controls.append(next);
  const styleRow=el('div','arc-skin-row'),activeStyle=el('strong','arc-skin-active');styleRow.append(el('span','','Stile'),activeStyle);
  const card=el('section','arc-skin-card'),head=el('div','arc-skin-head'),info=el('div','arc-skin-info'),caption=el('span','arc-skin-caption','Prossimo stile'),name=el('strong','arc-skin-next-name');
  info.append(caption,name);
  const actions=el('div','arc-skin-actions'),lock=el('span','arc-skin-lock'),ownedButton=button('arc-skin-open','Stili',()=>toggle('owned')),testButton=button('arc-skin-open arc-skin-test','Prova',()=>toggle('preview'));
  lock.setAttribute('aria-hidden','true');actions.append(lock,ownedButton,testButton);head.append(info,actions);
  const samples=el('div','arc-skin-preview'),track=el('div','arc-skin-track'),fill=el('span','arc-skin-fill'),pt=el('div','arc-skin-progress-text'),points=el('span'),percent=el('span');
  track.append(fill);track.setAttribute('role','progressbar');track.setAttribute('aria-label','Prossimo stile');pt.append(points,percent);
  const menu=el('div','arc-skin-menu');menu.id='arcNumberStyles';menu.hidden=true;card.append(head,samples,track,pt,menu);controls.append(styleRow,card);
  let mode='owned',signature='',sampleId='';
  for(const b of [ownedButton,testButton]){b.setAttribute('aria-controls',menu.id);b.setAttribute('aria-expanded','false')}
  function closeMenu(){menu.hidden=true;ownedButton.setAttribute('aria-expanded','false');testButton.setAttribute('aria-expanded','false')}
  function toggle(which){if(s.ended)return;if(!menu.hidden&&mode===which){closeMenu();return}mode=which;menu.hidden=false;ownedButton.setAttribute('aria-expanded',String(which==='owned'));testButton.setAttribute('aria-expanded',String(which==='preview'));refreshStyles()}
  function swatches(target,p,limit=5){target.dataset.previewSkin=p.id;target.replaceChildren();for(const color of p.colors.slice(0,limit)){const t=el('span','arc-skin-swatch');t.style.setProperty('--swatch',color);target.append(t)}target.setAttribute('aria-hidden','true')}
  function applySkin(){wrap.dataset.blockSkin=shown().id;shown().colors.forEach((v,i)=>wrap.style.setProperty('--number-color-'+(i+1),v))}
  function persist(){if(s.ended&&!restartAt)restartAt=Date.now()+3000;stored={round:E.serializeNumbers(s),skin:skin.id,best:high(),restartAt:s.ended?restartAt:null};try{localStorage.setItem(key,JSON.stringify(stored))}catch(_){}}
  function refreshStyles(){
   const bestNum=high(),unlocked=palettes.filter(p=>p.at<=bestNum),upcoming=palettes.find(p=>p.at>bestNum);
   activeStyle.textContent=shown().name+(preview?' · Anteprima':'');ownedButton.hidden=unlocked.length<2;ownedButton.disabled=testButton.disabled=s.ended;lock.hidden=!upcoming;
   if(s.ended||(!menu.hidden&&mode==='owned'&&ownedButton.hidden))closeMenu();
   caption.textContent=upcoming?'Prossimo stile':'Collezione completa';name.textContent=upcoming?upcoming.name:'Tutti gli stili sbloccati';
   const sample=upcoming||shown();if(sampleId!==sample.id){sampleId=sample.id;swatches(samples,sample)}
   const pct=upcoming?Math.min(100,Math.floor(bestNum/upcoming.at*100)):100;fill.style.width=pct+'%';track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(pct));
   points.textContent=upcoming?pretty(bestNum)+' / '+pretty(upcoming.at)+' tessera record':'5 / 5 stili';percent.textContent=pct+'%';
   const opts=mode==='preview'?palettes:unlocked,stamp=mode+':'+opts.map(p=>p.id+(p.at>bestNum?'l':'')).join(',')+':'+skin.id+':'+(preview?.id||'');
   if(stamp===signature)return;signature=stamp;menu.replaceChildren(el('strong','arc-skin-menu-title',mode==='preview'?'Prova tutti gli stili':'I tuoi stili'));
   for(const p of opts){const choice=button('arc-skin-choice','',()=>{if(s.ended||mode==='owned'&&p.at>high())return;if(mode==='preview')preview=p===skin?null:p;else{preview=null;skin=p;persist()}applySkin();refreshStyles();closeMenu()});choice.dataset.skin=p.id;choice.setAttribute('aria-pressed',String(shown()===p));const sample=el('span','arc-skin-menu-preview');swatches(sample,p,3);choice.append(sample,el('span','arc-skin-choice-name',p.name+(p.at>bestNum?' · Bloccato':'')),el('span','arc-skin-choice-check',shown()===p?'✓':''));menu.append(choice)}
   if(mode==='preview'&&preview)menu.append(button('arc-skin-reset','Torna allo stile scelto',()=>{preview=null;applySkin();refreshStyles();closeMenu()}));
  }
  recordChanged=()=>{refreshStyles();return high()};
  const colorClass=v=>'arc-number-'+((Math.log2(v)-1)%8+1);
  function paint(hidden=false,movement=null){
   const merged=new Set((movement?.merges||[]).map(p=>p.y*5+p.x)),spawn=movement?.spawn;
   g.cells.forEach((c,i)=>{
    const v=s.board[Math.floor(i/5)][i%5],effect=merged.has(i)?' arc-number-merge':spawn&&spawn.y*5+spawn.x===i?' arc-number-spawn':'';
    c.className='arc-tile arc-number'+(v&&!hidden?' arc-colored '+colorClass(v)+effect:'');c.dataset.digits=String(v).length;c.dataset.value=String(v);
    c.textContent=v&&!hidden?String(v):'';c.setAttribute('aria-label',v?String(v):'Vuoto');
   });
  }
  function clearCelebration(){if(!celebration)return;clearTimeout(celebration.timer);celebration.layer.getAnimations?.({subtree:true}).forEach(a=>a.cancel());celebration.layer.remove();celebration=null}
  function celebrate(move){
   if(!move.merges.length||reduced()||typeof g.g.animate!=='function')return;
   clearCelebration();const layer=effectLayer(g);layer.classList.add('arc-combo-layer');
   const count=Math.min(24,move.merges.length*4+Math.min(move.combo,6)*2);
   for(let i=0;i<count;i++){const m=move.merges[i%move.merges.length],pos=cellBox(g,m.x,m.y),spark=el('span','arc-combo-spark '+colorClass(m.value)+(i%3===0?' arc-combo-star':''));Object.assign(spark.style,{left:(pos.left+pos.width/2)+'px',top:(pos.top+pos.height/2)+'px'});layer.append(spark);const angle=i*2.399963,reach=25+i%5*7;spark.animate([{opacity:1,transform:'translate(-50%,-50%) scale(.6)'},{opacity:0,transform:'translate('+Math.round(Math.cos(angle)*reach)+'px,'+Math.round(Math.sin(angle)*reach)+'px) rotate(120deg) scale(.2)'}],{duration:480+i%3*70,easing:'ease-out',fill:'both'})}
   if(move.combo>1||move.merges.length>1){const pop=el('span','arc-clear-pop arc-combo-pop');pop.dataset.tier=move.combo>=5?'high':move.combo>=3?'mid':'base';pop.append(el('span','arc-combo-kicker',move.combo>1?'COMBO':'MULTIFUSIONE'),el('strong','arc-combo-number',move.combo>1?'×'+pretty(move.combo):pretty(move.merges.length)),el('span','arc-combo-points',move.merges.length+(move.merges.length===1?' fusione':' fusioni')));layer.append(pop);pop.animate([{opacity:0,transform:'translate(-50%,-45%) scale(.5)'},{opacity:1,transform:'translate(-50%,-50%) scale(1.13)',offset:.18},{opacity:1,transform:'translate(-50%,-50%) scale(1)',offset:.65},{opacity:0,transform:'translate(-50%,-100%) scale(.9)'}],{duration:800,easing:'ease-out',fill:'both'})}
   celebration={layer,timer:setTimeout(clearCelebration,850)};
  }
  function finish(showEffects=false){
   if(!running)return;const move=running.move;clearTimeout(running.timer);running.animations.forEach(a=>a.cancel());running.layer.remove();running=null;paint(false,showEffects?move:null);if(showEffects)celebrate(move);
  }
  function animateMove(move){
   if(reduced()||typeof g.g.animate!=='function'){paint();return}
   const layer=effectLayer(g),animations=[];
   move.motions.forEach(m=>{
    const from=cellBox(g,m.fromX,m.fromY),to=cellBox(g,m.toX,m.toY),tile=floatingTile(g,m.fromX,m.fromY,'arc-tile arc-number arc-colored '+colorClass(m.value),String(m.value));
    tile.dataset.digits=String(m.value).length;layer.append(tile);
    animations.push(tile.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d('+(to.left-from.left)+'px,'+(to.top-from.top)+'px,0)'}],{duration:105,easing:'cubic-bezier(.15,.75,.22,1)',fill:'forwards'}));
   });paint(true);running={layer,animations,move,timer:setTimeout(()=>finish(true),110)};
  }
  function status(record=false){
   const nextValue=E.nextNumber(s);update(s.highest,record);nextTile.textContent=pretty(nextValue);nextTile.className='arc-next-number arc-number arc-colored '+colorClass(nextValue);turns.textContent=pretty(s.turns)+' mosse';
   setMessage(s.ended?'Partita terminata':s.combo>1?'Combo ×'+s.combo+(s.comboMisses?' · 1 mossa per salvarla':''):'Scorri per unire i numeri uguali.');refreshStyles();
  }
  function clearEnd(){clearTimeout(endTimer);endTimer=null;endPanel?.remove();endPanel=null;endCount=null;g.g.classList.remove('arc-round-ended')}
  function tickEnd(){
   clearTimeout(endTimer);if(!alive||!s.ended)return;const left=restartAt-Date.now();
   if(left<=0){clearEnd();finish();clearCelebration();s=E.newNumbers();restartAt=null;persist();paint();status();return}
   if(endCount)endCount.textContent='Nuova partita tra '+Math.ceil(left/1000)+' s';endTimer=setTimeout(tickEnd,Math.min(left,250));
  }
  function showEnd(){
   if(!s.ended)return;if(!restartAt)restartAt=Date.now()+3000;
   if(!endPanel){finish();clearCelebration();g.g.classList.add('arc-round-ended');endPanel=el('div','arc-block-end');endPanel.setAttribute('aria-hidden','true');const panel=el('div','arc-block-end-card'),progress=el('div','arc-block-end-track'),bar=el('span','arc-block-end-progress');bar.style.setProperty('--end-time',Math.max(1,restartAt-Date.now())+'ms');progress.append(bar);endCount=el('span','arc-block-end-count');panel.append(el('span','arc-block-end-title','Partita terminata'),el('strong','arc-block-end-score',pretty(s.highest)),el('span','arc-block-end-label','Tessera più alta'),endCount,progress);endPanel.append(panel);board.append(endPanel)}
   tickEnd();
  }
  const move=d=>{if(s.ended)return;finish();clearCelebration();closeMenu();if(E.numberMove(s,d)){persist();animateMove(s.lastMove);status(true);if(s.ended)showEnd()}};
  // Respond as soon as the swipe crosses the threshold, once per gesture.
  let origin=null;
  listen(g.g,'pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;origin={id:e.pointerId,x:e.clientX,y:e.clientY,done:false};try{g.g.setPointerCapture(e.pointerId)}catch(_){}});
  function swipe(e){if(!origin||origin.done||e.pointerId!==origin.id)return;const x=e.clientX-origin.x,y=e.clientY-origin.y;if(Math.max(Math.abs(x),Math.abs(y))<20)return;origin.done=true;if(e.cancelable)e.preventDefault();move(Math.abs(x)>=Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up'))}
  listen(g.g,'pointermove',swipe,{passive:false});listen(g.g,'pointerup',e=>{swipe(e);origin=null});listen(g.g,'pointercancel',()=>origin=null);listen(g.g,'lostpointercapture',()=>origin=null);
  listen(document,'pointerdown',e=>{if(!menu.hidden&&!card.contains(e.target))closeMenu()});
  listen(document,'keydown',ev=>{if(ev.key==='Escape'&&!menu.hidden){ev.preventDefault();ev.stopPropagation();closeMenu();return}if(keys[ev.key]){ev.preventDefault();move(keys[ev.key])}});
  listen(window,'resize',()=>{origin=null;finish();clearCelebration()});
  listen(document,'visibilitychange',()=>{if(document.hidden){origin=null;finish();clearCelebration()}else if(s.ended)tickEnd()});
  const prev=cleanup;cleanup=()=>{finish();clearCelebration();clearEnd();prev()};applySkin();persist();paint();status(s.highest>2);if(s.ended)showEnd();
 }
 function rain(){
  const palettes=BLOCK_PALETTES,key='emmaRainRound_v1_'+(window.LoveAuth?.role||'anteprima');
  let stored=null;try{stored=JSON.parse(localStorage.getItem(key)||'null')}catch(_){}
  let s=E.restoreRain(stored?.round)||E.newRain(),skin=palettes.find(p=>p.id===stored?.skin)||palettes[0],preview=null;
  let restartAt=s.ended&&Number.isFinite(stored?.restartAt)?Math.min(stored.restartAt,Date.now()+3000):null,endTimer=null,endPanel=null,endCount=null,celebration=null;
  const high=()=>Math.max(getRecord()||0,s.score,E.validScore('pioggia-mici',stored?.best)?stored.best:0),shown=()=>preview||skin;
  if(skin.at>high())skin=palettes[0];
  const layout=el('div','arc-rain-layout');board.classList.add('arc-block-board-wrap');
  const g=grid(8,14);g.g.classList.add('arc-rain-board');
  const side=el('div','arc-rain-side'),next=el('div','arc-rain-next'),lines=el('strong','','0');
  side.append(el('small','','Prossimo'),next,el('small','','Righe'),lines);
  layout.append(g.g,side);board.append(layout);
  let paused=true,last=performance.now(),timer=0,activeObject=null,activeNodes=[],nextObject=null,fx=null;
  const moving=effectLayer(g);moving.classList.add('arc-rain-active-layer');
  const pause=button('arc-primary','Inizia',()=>{
   if(s.ended)return;closeMenu();paused=!paused;last=performance.now();persist();render();
  });
  controls.append(pause);
  function clearFx(){
   if(!fx)return;clearTimeout(fx.timer);fx.animations.forEach(a=>a.cancel());fx.layer.remove();
   fx.hidden.forEach(c=>c.classList.remove('arc-effect-hidden'));fx=null;
  }
  function animateLock(lock,dropPiece=null){
   clearFx();if(reduced()||typeof g.g.animate!=='function'||(!lock?.lines&&!dropPiece))return;
   const layer=effectLayer(g),animations=[],hidden=[];
   const hide=(x,y)=>{const c=g.cells[y*g.w+x];if(c){c.classList.add('arc-effect-hidden');hidden.push(c)}};
   const fly=(fromX,fromY,toX,toY,color,frames,duration)=>{
    const t=floatingTile(g,fromX,fromY,'arc-tile arc-colored arc-color-'+color),from=cellBox(g,fromX,fromY),to=cellBox(g,toX,toY);
    layer.append(t);animations.push(t.animate(frames(to.left-from.left,to.top-from.top),{duration,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'}));
   };
   if(lock?.lines){
    lock.vanished.forEach(({x,y,color})=>fly(x,y,x,y,color,()=>[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.35)'}],220));
    lock.shifted.forEach(({x,y,toY,color})=>{hide(x,toY);fly(x,y,x,toY,color,(dx,dy)=>[{transform:'translate3d(0,0,0)'},{transform:'translate3d('+dx+'px,'+dy+'px,0)'}],155)});
   }
   if(dropPiece&&dropPiece.targetY!==dropPiece.y){
    dropPiece.cells.forEach(([dx,dy])=>{
     const x=dropPiece.x+dx,y=dropPiece.y+dy,toY=dropPiece.targetY+dy;
     if(!lock?.lines)hide(x,toY);
     fly(x,y,x,toY,dropPiece.color,(xx,yy)=>[{transform:'translate3d(0,0,0)',opacity:1},{transform:'translate3d('+xx+'px,'+yy+'px,0)',opacity:lock?.lines?0:1}],95);
    });
   }
   fx={layer,animations,hidden,timer:setTimeout(clearFx,lock?.lines?225:100)};
  }
  function handle(d){
   if(paused||s.ended)return;
   clearFx();s.lastLock=null;let dropPiece=null;
   if(d==='left'||d==='right')E.rainShift(s,d==='left'?-1:1,0);
   else if(d==='up')E.rainRotate(s);
   else if(d==='down'){E.rainStep(s);last=performance.now()}
   else if(d==='drop'){
    const p=s.active;dropPiece={x:p.x,y:p.y,cells:p.cells.map(c=>c.slice()),color:p.color,targetY:E.rainGhost(s)};
    E.rainDrop(s);last=performance.now();
   }
   persist();render();if(!s.ended){animateLock(s.lastLock,dropPiece);celebrate(s.lastLock)}
  }
  const arrows=arrowControls(handle);arrows.children[1].textContent='⟳';arrows.children[1].setAttribute('aria-label','Ruota');
  const drop=button('arc-secondary','⬇ Caduta rapida',()=>handle('drop'));controls.append(drop);
  const styleRow=el('div','arc-skin-row'),activeStyle=el('strong','arc-skin-active');styleRow.append(el('span','','Stile'),activeStyle);
  const card=el('section','arc-skin-card'),head=el('div','arc-skin-head'),info=el('div','arc-skin-info'),caption=el('span','arc-skin-caption','Prossimo stile'),name=el('strong','arc-skin-next-name');
  info.append(caption,name);
  const actions=el('div','arc-skin-actions'),lock=el('span','arc-skin-lock'),ownedButton=button('arc-skin-open','Stili',()=>toggle('owned')),testButton=button('arc-skin-open arc-skin-test','Prova',()=>toggle('preview'));
  lock.setAttribute('aria-hidden','true');actions.append(lock,ownedButton,testButton);head.append(info,actions);
  const samples=el('div','arc-skin-preview'),track=el('div','arc-skin-track'),fill=el('span','arc-skin-fill'),pt=el('div','arc-skin-progress-text'),points=el('span'),percent=el('span');
  track.append(fill);track.setAttribute('role','progressbar');track.setAttribute('aria-label','Prossimo stile');pt.append(points,percent);
  const menu=el('div','arc-skin-menu');menu.id='arcRainStyles';menu.hidden=true;card.append(head,samples,track,pt,menu);controls.append(styleRow,card);
  let mode='owned',signature='',sampleId='';
  for(const b of [ownedButton,testButton]){b.setAttribute('aria-controls',menu.id);b.setAttribute('aria-expanded','false')}
  function closeMenu(){menu.hidden=true;ownedButton.setAttribute('aria-expanded','false');testButton.setAttribute('aria-expanded','false')}
  function toggle(which){if(s.ended)return;if(!menu.hidden&&mode===which){closeMenu();return}paused=true;persist();render();mode=which;menu.hidden=false;ownedButton.setAttribute('aria-expanded',String(which==='owned'));testButton.setAttribute('aria-expanded',String(which==='preview'));refreshStyles()}
  function swatches(target,p,limit=5){target.dataset.previewSkin=p.id;target.replaceChildren();for(const color of p.colors.slice(0,limit)){const t=el('span','arc-skin-swatch');t.style.setProperty('--swatch',color);target.append(t)}target.setAttribute('aria-hidden','true')}
  function applySkin(){wrap.dataset.blockSkin=shown().id;shown().colors.forEach((v,i)=>wrap.style.setProperty('--blocks-color-'+(i+1),v))}
  function persist(){if(s.ended&&!restartAt)restartAt=Date.now()+3000;stored={round:E.serializeRain(s),skin:skin.id,best:high(),restartAt:s.ended?restartAt:null};try{localStorage.setItem(key,JSON.stringify(stored))}catch(_){}}
  function refreshStyles(){
   const bestNum=high(),unlocked=palettes.filter(p=>p.at<=bestNum),upcoming=palettes.find(p=>p.at>bestNum);
   activeStyle.textContent=shown().name+(preview?' · Anteprima':'');ownedButton.hidden=unlocked.length<2;ownedButton.disabled=testButton.disabled=s.ended;lock.hidden=!upcoming;
   if(s.ended||(!menu.hidden&&mode==='owned'&&ownedButton.hidden))closeMenu();
   caption.textContent=upcoming?'Prossimo stile':'Collezione completa';name.textContent=upcoming?upcoming.name:'Tutti gli stili sbloccati';
   const sample=upcoming||shown();if(sampleId!==sample.id){sampleId=sample.id;swatches(samples,sample)}
   const pct=upcoming?Math.min(100,Math.floor(bestNum/upcoming.at*100)):100;fill.style.width=pct+'%';track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(pct));
   points.textContent=upcoming?pretty(bestNum)+' / '+pretty(upcoming.at)+' punti record':'5 / 5 stili';percent.textContent=pct+'%';
   const opts=mode==='preview'?palettes:unlocked,stamp=mode+':'+opts.map(p=>p.id+(p.at>bestNum?'l':'')).join(',')+':'+skin.id+':'+(preview?.id||'');
   if(stamp===signature)return;signature=stamp;menu.replaceChildren(el('strong','arc-skin-menu-title',mode==='preview'?'Prova tutti gli stili':'I tuoi stili'));
   for(const p of opts){const choice=button('arc-skin-choice','',()=>{if(s.ended||mode==='owned'&&p.at>high())return;if(mode==='preview')preview=p===skin?null:p;else{preview=null;skin=p;persist()}applySkin();refreshStyles();closeMenu()});choice.dataset.skin=p.id;choice.setAttribute('aria-pressed',String(shown()===p));const sample=el('span','arc-skin-menu-preview');swatches(sample,p,3);choice.append(sample,el('span','arc-skin-choice-name',p.name+(p.at>bestNum?' · Bloccato':'')),el('span','arc-skin-choice-check',shown()===p?'✓':''));menu.append(choice)}
   if(mode==='preview'&&preview)menu.append(button('arc-skin-reset','Torna allo stile scelto',()=>{preview=null;applySkin();refreshStyles();closeMenu()}));
  }
  recordChanged=()=>{refreshStyles();return high()};

  listen(document,'pointerdown',e=>{if(!menu.hidden&&!card.contains(e.target))closeMenu()});
  let gesture=null;
  listen(g.g,'pointerdown',e=>{if(!e.isPrimary||e.button!==0||paused||s.ended)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};try{g.g.setPointerCapture(e.pointerId)}catch(_){}});
  function swipe(e){if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.max(Math.abs(dx),Math.abs(dy))<20)return;if(e.cancelable)e.preventDefault();gesture.moved=true;if(Math.abs(dx)>=Math.abs(dy)){handle(dx>0?'right':'left');gesture.x=e.clientX;gesture.y=e.clientY}else{handle(dy>0?'down':'up');gesture.x=e.clientX;gesture.y=e.clientY}}
  listen(g.g,'pointermove',swipe,{passive:false});listen(g.g,'pointerup',e=>{if(gesture&&e.pointerId===gesture.id){swipe(e);if(!gesture.moved)handle('up')}gesture=null});listen(g.g,'pointercancel',()=>gesture=null);listen(g.g,'lostpointercapture',()=>gesture=null);

  listen(document,'keydown',ev=>{if(ev.key==='Escape'&&!menu.hidden){ev.preventDefault();ev.stopPropagation();closeMenu();return}if(keys[ev.key]||ev.code==='Space'){ev.preventDefault();handle(keys[ev.key]||'drop')}});
  listen(document,'visibilitychange',()=>{if(document.hidden){paused=true;gesture=null;clearFx();clearCelebration();persist();render()}else if(s.ended)tickEnd()});
  function clearCelebration(){if(!celebration)return;clearTimeout(celebration.timer);celebration.layer.getAnimations?.({subtree:true}).forEach(a=>a.cancel());celebration.layer.remove();celebration=null}
  function celebrate(lock){
   if(!lock?.lines||reduced()||typeof g.g.animate!=='function')return;clearCelebration();
   const layer=effectLayer(g);layer.classList.add('arc-combo-layer');
   const count=Math.min(24,lock.vanished.length,8+lock.combo*2);
   for(let i=0;i<count;i++){const m=lock.vanished[Math.floor(i*lock.vanished.length/count)],pos=cellBox(g,m.x,m.y),spark=el('span','arc-combo-spark arc-color-'+m.color+(i%3===0?' arc-combo-star':''));Object.assign(spark.style,{left:(pos.left+pos.width/2)+'px',top:(pos.top+pos.height/2)+'px'});layer.append(spark);const angle=i*2.399963,reach=25+i%5*7;spark.animate([{opacity:1,transform:'translate(-50%,-50%) scale(.6)'},{opacity:0,transform:'translate('+Math.round(Math.cos(angle)*reach)+'px,'+Math.round(Math.sin(angle)*reach-20)+'px) rotate(120deg) scale(.2)'}],{duration:500+i%3*70,easing:'ease-out',fill:'both'})}
   for(const row of lock.rows||[]){const first=cellBox(g,0,row),last=cellBox(g,7,row),stripe=el('span','arc-line-flash');Object.assign(stripe.style,{left:first.left+'px',top:first.top+'px',width:(last.left+last.width-first.left)+'px',height:first.height+'px'});layer.append(stripe);stripe.animate([{opacity:0,transform:'scaleX(.1)'},{opacity:1,transform:'scaleX(1)',offset:.3},{opacity:0,transform:'scaleX(1)'}],{duration:330,fill:'both'})}
   const pop=el('span','arc-clear-pop arc-combo-pop');pop.dataset.tier=lock.combo>=5?'high':lock.combo>=3?'mid':'base';pop.append(el('span','arc-combo-kicker',lock.combo>1?'COMBO':lock.lines===1?'RIGA':'RIGHE'),el('strong','arc-combo-number',lock.combo>1?'×'+pretty(lock.combo):pretty(lock.lines)),el('span','arc-combo-points','+'+pretty(lock.earned)+' punti'));layer.append(pop);
   pop.animate([{opacity:0,transform:'translate(-50%,-50%) scale(.55)'},{opacity:1,transform:'translate(-50%,-50%) scale(1.12)',offset:.2},{opacity:1,transform:'translate(-50%,-50%) scale(1)',offset:.65},{opacity:0,transform:'translate(-50%,-95%) scale(.9)'}],{duration:850,easing:'ease-out',fill:'both'});
   celebration={layer,timer:setTimeout(clearCelebration,900)};
  }
  function clearEnd(){clearTimeout(endTimer);endTimer=null;endPanel?.remove();endPanel=null;endCount=null;g.g.classList.remove('arc-round-ended')}
  function tickEnd(){clearTimeout(endTimer);if(!alive||!s.ended)return;const left=restartAt-Date.now();if(left<=0){clearEnd();clearFx();clearCelebration();s=E.newRain();restartAt=null;paused=true;last=performance.now();persist();render();return}if(endCount)endCount.textContent='Nuova partita tra '+Math.ceil(left/1000)+' s';endTimer=setTimeout(tickEnd,Math.min(left,250))}
  function showEnd(){if(!s.ended)return;if(!restartAt)restartAt=Date.now()+3000;if(!endPanel){clearFx();clearCelebration();paused=true;g.g.classList.add('arc-round-ended');endPanel=el('div','arc-block-end');endPanel.setAttribute('aria-hidden','true');const panel=el('div','arc-block-end-card'),progress=el('div','arc-block-end-track'),bar=el('span','arc-block-end-progress');bar.style.setProperty('--end-time',Math.max(1,restartAt-Date.now())+'ms');progress.append(bar);endCount=el('span','arc-block-end-count');panel.append(el('span','arc-block-end-title','Partita terminata'),el('strong','arc-block-end-score',pretty(s.score)),el('span','arc-block-end-label','Punti'),endCount,progress);endPanel.append(panel);board.append(endPanel)}tickEnd()}
  function renderActive(){
   if(s.ended){moving.replaceChildren();activeNodes=[];activeObject=null;return}
   const p=s.active,changed=activeObject!==p;
   if(changed){
    moving.replaceChildren();activeNodes=p.cells.map(()=>{
     const t=el('span','arc-floating-tile arc-tile arc-colored arc-color-'+p.color+' arc-rain-active-cell');moving.append(t);return t;
    });activeObject=p;
   }
   p.cells.forEach(([dx,dy],i)=>{
    const pos=cellBox(g,p.x+dx,p.y+dy),tile=activeNodes[i];
    tile.style.width=pos.width+'px';tile.style.height=pos.height+'px';
    tile.style.transform='translate3d('+pos.left+'px,'+pos.top+'px,0)';
   });
   if(changed&&!reduced()&&moving.animate)moving.animate([{opacity:.55},{opacity:1}],{duration:100,easing:'ease-out'});
  }
  function render(){
   const p=s.active,ghost=[];
   if(!s.ended){const y=E.rainGhost(s);p.cells.forEach(([dx,dy])=>ghost.push([p.x+dx,y+dy,p.color]))}
   draw(g,s.board,ghost);renderActive();
   if(nextObject!==s.next){next.replaceChildren(miniature(s.next));nextObject=s.next}
   lines.textContent=s.lines;
   update(s.score);refreshStyles();pause.textContent=s.ended?'Fine partita':paused?(s.score||s.active.y>0?'Riprendi':'Inizia'):'Ⅱ Pausa';
   pause.disabled=s.ended;drop.disabled=paused||s.ended;[...arrows.children].forEach(b=>b.disabled=paused||s.ended);
   setMessage(s.ended?'Partita terminata':paused?'Tocca Inizia o Riprendi.':s.combo>1?'Combo ×'+s.combo+(s.comboMisses?' · 1 pezzo per salvarla':''):'Sposta, ruota e completa le righe.');if(s.ended)showEnd();
  }
  function tick(now){if(!alive)return;if(!paused&&!s.ended&&now-last>=E.rainInterval(s)){clearFx();last=now;E.rainStep(s);persist();render();if(!s.ended){animateLock(s.lastLock);celebrate(s.lastLock)}}timer=requestAnimationFrame(tick)}
  listen(window,'resize',()=>{gesture=null;clearFx();clearCelebration();render()});
  timer=requestAnimationFrame(tick);const prev=cleanup;cleanup=()=>{cancelAnimationFrame(timer);clearFx();clearCelebration();clearEnd();persist();prev()};applySkin();persist();render();
 }
 function reflex(){
  const key='emmaReflex_v1_'+(window.LoveAuth?.role||'anteprima');
  let stored=null;try{stored=JSON.parse(localStorage.getItem(key)||'null')}catch(_){}
  const valid=v=>E.validScore('riflessi',v);
  let history=Array.isArray(stored?.history)?stored.history.filter(valid).slice(0,5):[],localBest=valid(stored?.best)?stored.best:null;
  let state='idle',timeout=0,frame=0,greenAt=0,finished=false;
  const bestTime=()=>{const values=[getRecord(),localBest].filter(valid);return values.length?Math.min(...values):null};
  const light=button('arc-reflex-light','',()=>{}),label=el('strong','arc-reflex-title','Tocca per iniziare'),sub=el('span','arc-reflex-sub','Aspetta il verde.');
  const beacon=el('span','arc-beacon');beacon.setAttribute('aria-hidden','true');beacon.append(el('span','arc-beacon-lens'));
  const medal=el('span','arc-reflex-medal');medal.hidden=true;light.append(beacon,label,sub,medal);board.append(light);
  const recent=el('section','arc-reflex-recent'),recentHead=el('div','arc-reflex-recent-head'),average=el('strong','arc-reflex-average','—'),recentList=el('div','arc-reflex-results');
  recentHead.append(el('span','','Ultimi tentativi'),average);recent.append(recentHead,recentList);controls.append(recent);
  function persist(){try{localStorage.setItem(key,JSON.stringify({history,best:localBest}))}catch(_){}}
  function renderHistory(){recentList.replaceChildren();if(!history.length)recentList.append(el('span','arc-reflex-empty','Nessun tentativo ancora'));else for(const v of history)recentList.append(el('span','arc-reflex-result',pretty(v)+' ms'));average.textContent=history.length?'Media '+pretty(Math.round(history.reduce((a,b)=>a+b,0)/history.length))+' ms':'—'}
  const busy=()=>state==='wait'||state==='go';
  recordChanged=bestTime;
  const cancel=()=>{clearTimeout(timeout);cancelAnimationFrame(frame)};
  function setState(s,t,h){state=s;light.dataset.light=s;label.textContent=t;sub.textContent=h;light.setAttribute('aria-label',t+'. '+h);medal.hidden=s!=='done'||!finished;if((s==='done'||s==='early')&&!reduced()&&label.animate)label.animate([{transform:'scale(.78)',opacity:.4},{transform:'scale(1.07)',opacity:1,offset:.55},{transform:'scale(1)',opacity:1}],{duration:280,easing:'ease-out'})}
  function begin(){
   cancel();finished=false;update(null,false);setState('wait','Aspetta…','Non toccare finché non è verde.');setMessage('Il tempo parte quando compare il verde.');
   timeout=setTimeout(()=>{if(document.hidden||!alive||state!=='wait'){if(alive)setState('idle','Riprova','Test interrotto.');return}frame=requestAnimationFrame(()=>{if(!alive||state!=='wait'||document.hidden)return;setState('go','TOCCA!','Ora!');greenAt=performance.now()})},1800+Math.random()*3500);
  }
  function press(){
   if(state==='idle'||state==='early'||state==='done'){begin();return}
   if(state==='wait'){cancel();setState('early','Troppo presto!','Tocca per riprovare.');setMessage('Aspetta il verde: il tentativo non conta.');return}
   if(state==='go'){
    const ms=Math.max(1,Math.round(performance.now()-greenAt));cancel();
    if(ms>60000){setState('idle','Riprova','Tentativo scaduto.');return}
    const previous=bestTime();finished=previous==null||ms<previous;localBest=localBest==null?ms:Math.min(localBest,ms);history.unshift(ms);history=history.slice(0,5);persist();renderHistory();update(ms);medal.textContent='Nuovo record!';setState('done',pretty(ms)+' ms','Tocca per riprovare.');setMessage(finished?'Nuovo record personale!':'Tempo registrato.');
   }
  }
  listen(light,'pointerdown',e=>{if(e.isPrimary&&e.button===0){e.preventDefault();press()}});
  listen(light,'keydown',e=>{if((e.key==='Enter'||e.code==='Space')&&!e.repeat){e.preventDefault();press()}});
  listen(light,'click',e=>{if(e.detail===0)press()});
  listen(document,'visibilitychange',()=>{if(document.hidden&&busy()){cancel();setState('idle','Riprova','Test interrotto.')}});
  const prev=cleanup;cleanup=()=>{cancel();prev()};renderHistory();update(history[0]??null,false);setState('idle','Tocca per iniziare','Aspetta che diventi verde.');setMessage('Misura il tuo tempo di reazione.');
 }
 const factories={'blocchi-mici':garden,'numeri-mici':numbers,'pioggia-mici':rain,riflessi:reflex};
 const extraFactory=()=>(arrows?window.EmmaArrows:window.EmmaArcadeExtra).mount({game,board,controls,update,setMessage,listen,getRecord,memoryPanel,memoryViewport,memoryModeHost,memoryStatus,
  onCleanup:fn=>{const prev=cleanup;cleanup=()=>{fn();prev()}},
  localRecord:(fn,recordId=()=>game.id)=>{recordChanged=()=>Math.max(getRecord(recordId())||0,fn()||0)||null},saveBest:(n,id)=>save(n,id)});
 reset=()=>start(extra?extraFactory:factories[game.id]);reset();
 return {destroy(){alive=false;scoreDisplay.stop();bestDisplay.stop();cleanup()},refreshRecord:updateBest};
}
window.EmmaArcadePlay={mount:gameUI};
})();
