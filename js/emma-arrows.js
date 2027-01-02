/* Emma — Frecce. Original seeded path puzzles, independent of the renderer. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EmmaArrows=api})(typeof globalThis==='object'?globalThis:this,()=>{
'use strict';
const ID='frecce-mici',MAX=1000,STROKE=.24,HEAD_HALF=.28,HEAD_TIP=.38,DIR=[[1,0],[0,1],[-1,0],[0,-1]],W=360,H=384;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const randomFor=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const int=(r,n)=>Math.floor(r()*n);
// Cosmetics are rewards for completed levels, independent of temporary trials.
const arrowColors=[
 {id:'black',name:'Nero',at:0,color:'#101216'},
 {id:'blue',name:'Blu oceano',at:10,color:'#225bb0'},
 {id:'red',name:'Rosso rubino',at:25,color:'#ad324b'},
 {id:'green',name:'Verde bosco',at:45,color:'#267851'},
 {id:'purple',name:'Viola ametista',at:75,color:'#7543a6'},
 {id:'orange',name:'Arancio rame',at:110,color:'#b35a20'},
 {id:'pink',name:'Rosa',at:160,color:'#bd4079'},
 {id:'teal',name:'Petrolio',at:220,color:'#167c85'},
 {id:'gold',name:'Oro',at:300,color:'#98701f'},
 {id:'indigo',name:'Indaco',at:400,color:'#4b4ba8'},
 {id:'wine',name:'Bordeaux',at:550,color:'#842d58'},
 {id:'plum',name:'Prugna',at:700,color:'#693580'},
 {id:'bronze',name:'Bronzo',at:850,color:'#80513b'}
];
const arrowMix={id:'mix',name:'Colori misti',at:10};
const arrowStyles=[...arrowColors,arrowMix].sort((a,b)=>a.at-b.at);
function arrowUnlocked(record){return arrowStyles.filter(o=>o.at<=record)}
function arrowStyle(id,record){return arrowUnlocked(record).find(o=>o.id===id)||arrowColors[0]}
function arrowPalette(id,record){const option=arrowStyle(id,record);return option.id==='mix'?arrowColors.filter(o=>o.at<=record).map(o=>o.color):[option.color]}
function arrowColor(id,level,palette){return palette[(id+level)%palette.length]}
// Peel contiguous paths from a fully occupied square. Every new head has a clear
// ray through previously peeled cells, so the removal order is a valid solution.
function difficulty(level){level=clamp(Math.floor(level)||1,1,MAX);const p=(level-1)/999;return {level,size:9+Math.floor(p*43),length:9+Math.floor(p*13),tier:level<=100?'Facile':level<=300?'Medio':level<=600?'Difficile':level<=850?'Esperto':'Maestro'}}
function generate(level){
 const d=difficulty(level);level=d.level;const n=d.size,r=randomFor((Math.imul(level,0x9e3779b1)^0x91e10da5)>>>0),N=n*n;
 const neighbor=Array.from({length:N},(_,k)=>DIR.map(([dx,dy])=>{const x=k%n+dx,y=Math.floor(k/n)+dy;return x>=0&&x<n&&y>=0&&y<n?y*n+x:-1}));
 const coord=k=>[k%n,Math.floor(k/n)];
 for(let attempt=0;attempt<80;attempt++){
  const occupied=new Uint8Array(N).fill(1),owner=new Int16Array(N).fill(-1),depths=[],paths=[];let remaining=N,failed=false;
  function candidate(head,di){
   const prev=neighbor[head][(di+2)%4];if(prev<0||!occupied[prev])return null;
   const pts=[head,prev],taken=new Set(pts),target=2+int(r,d.length-1);
   let last=(di+2)%4;
   const degree=k=>neighbor[k].reduce((a,v)=>a+Number(v>=0&&occupied[v]&&!taken.has(v)),0);
   while(pts.length<target){
    const tail=pts.at(-1),options=[];
    for(let k=0;k<4;k++){const next=neighbor[tail][k];if(next<0||!occupied[next]||taken.has(next))continue;const deg=degree(next);options.push({next,k,w:(deg<=1?4:1)+(k!==last?1.6:0)+r()*3})}
    if(!options.length)break;options.sort((a,b)=>b.w-a.w);const opt=options[0];pts.push(opt.next);taken.add(opt.next);last=opt.k;
   }
   // Any isolated leftover square must be attached at the tail if possible.
   for(let loop=0;loop<6;loop++){
    const isolated=new Set();for(const k of pts)for(const v of neighbor[k])if(v>=0&&occupied[v]&&!taken.has(v)&&degree(v)===0)isolated.add(v);
    if(!isolated.size)break;const tail=pts.at(-1),next=neighbor[tail].find(v=>isolated.has(v));if(next===undefined)return null;pts.push(next);taken.add(next);
    if(loop===5)return null;
   }
   const [x,y]=coord(head),depth=di===0?n-1-x:di===1?n-1-y:di===2?x:y;
   const deps=new Set();let chain=0;
   for(let k=neighbor[head][di];k>=0;k=neighbor[k][di]){const v=owner[k];if(v>=0){deps.add(v);chain=Math.max(chain,depths[v]||0)}}
   const hard=(level-1)/999;
   let turns=0;for(let i=2;i<pts.length;i++)if(pts[i]-pts[i-1]!==pts[i-1]-pts[i-2])turns++;
   return {pts,di,chain:chain+1,w:r()*5+depth*(.12+hard*.10)+turns*.45+pts.length*.10+deps.size*(.4+hard*2.7)+chain*(.3+hard*2.8)}
  }
  while(remaining>0){
   const heads=[];
   for(let row=0;row<n;row++){let first=-1,last=-1;for(let x=0;x<n;x++)if(occupied[row*n+x]){if(first<0)first=row*n+x;last=row*n+x}if(first>=0){heads.push([first,2],[last,0])}}
   for(let col=0;col<n;col++){let first=-1,last=-1;for(let y=0;y<n;y++)if(occupied[y*n+col]){if(first<0)first=y*n+col;last=y*n+col}if(first>=0){heads.push([first,3],[last,1])}}
   let best=null,tries=0;
   // Find a valid peel; prefer interior, curved paths, with varied lengths.
   for(let q=0;q<Math.min(44,heads.length*2);q++){const [h,di]=heads[int(r,heads.length)],c=candidate(h,di);if(c){tries++;if(!best||c.w>best.w)best=c;if(tries>=5+Math.floor(level/180))break}}
   if(!best){for(const [h,di] of heads){for(let q=0;q<3;q++){const c=candidate(h,di);if(c){best=c;break}}if(best)break}}
   if(!best){failed=true;break}
   for(const k of best.pts){occupied[k]=0;owner[k]=paths.length;remaining--}
   depths.push(best.chain);paths.push({id:paths.length,points:best.pts.reverse().map(coord),dir:best.di});
  }
  if(!failed)return {level,size:n,paths,solution:paths.map(p=>p.id)};
 }
 throw Error('failed '+level)
}
function newRound(level){const puzzle=generate(level);return {...puzzle,remaining:puzzle.paths.map(p=>p.id),lives:3}}
function traceEscape(s,id){
 const p=s.paths[id];if(!p||!s.remaining.includes(id))return {hits:[],contact:0};
 const occupancy=new Int16Array(s.size*s.size).fill(-1);
 for(const other of s.remaining){if(other===id)continue;for(const [x,y] of s.paths[other].points)occupancy[y*s.size+x]=other}
 const [x,y]=p.points.at(-1),[dx,dy]=DIR[p.dir],hits=[];let contact=0;
 for(let a=x+dx,b=y+dy,dist=1;a>=0&&b>=0&&a<s.size&&b<s.size;a+=dx,b+=dy,dist++){
  const v=occupancy[b*s.size+a];if(v<0)continue;
  if(!hits.length){
   // The moving tip extends HEAD_TIP cells. Stop at the visible edge of the
   // blocking stroke or arrowhead rather than passing into its center.
   const other=s.paths[v],[hx,hy]=other.points.at(-1),radius=hx===a&&hy===b?(other.dir===(p.dir+2)%4?HEAD_TIP:HEAD_HALF):STROKE/2;
   contact=Math.max(.12,dist-HEAD_TIP-radius);
  }
  if(!hits.includes(v))hits.push(v);
 }
 return {hits,contact};
}
function blockers(s,id){return traceEscape(s,id).hits}
function move(s,id){
 if(s.lives<=0||!s.remaining.includes(id))return {type:'ignored'};
 const {hits,contact}=traceEscape(s,id);
 if(hits.length){s.lives--;return {type:'blocked',blocker:hits[0],contact,lost:!s.lives}}
 s.remaining=s.remaining.filter(v=>v!==id);return {type:s.remaining.length?'escape':'complete'};
}
function collisionMotion(contact,scale){
 const forward=clamp(90+contact*scale*.72,140,720),back=clamp(100+contact*scale*.59,135,640),hold=95;
 return {duration:forward+hold+back,forward,back,hold,contact};
}
function collisionPose(m,elapsed){
 if(elapsed<m.forward){const t=clamp(elapsed/m.forward,0,1);return {shift:m.contact*t,red:false}}
 if(elapsed<m.forward+m.hold)return {shift:m.contact,red:true};
 const t=clamp((elapsed-m.forward-m.hold)/m.back,0,1);return {shift:m.contact*(1-t*t*(3-2*t)),red:true};
}
function restore(raw){
 if(!raw||!Number.isInteger(raw.level)||raw.level<1||raw.level>MAX)return null;
 const s=newRound(raw.level);
 if(raw.layoutVersion!==3){if(Array.isArray(raw.remaining)&&raw.remaining.length===0)s.remaining=[];return s}
 if(!Number.isInteger(raw.lives)||raw.lives<0||raw.lives>3||!Array.isArray(raw.remaining)||new Set(raw.remaining).size!==raw.remaining.length||raw.remaining.some(id=>!Number.isInteger(id)||id<0||id>=s.paths.length))return null;
 s.remaining=raw.remaining.slice();s.lives=raw.lives;return s;
}
const serialize=s=>({layoutVersion:3,level:s.level,remaining:s.remaining.slice(),lives:s.lives});
function view(size,zoom=1,ox=0,oy=0,w=W,h=H){
 const compact=.78+.22*clamp((size-9)/11,0,1),fit=Math.min((w-32)/(size-1),(h-34)/(size-1))*compact,scale=fit*zoom;
 return {scale,zoom,x:w/2-(size-1)*scale/2+ox,y:h/2-(size-1)*scale/2+oy};
}
function clampPan(size,zoom,ox,oy,w=W,h=H){
 if(zoom<=1)return {ox:0,oy:0};
 const {scale}=view(size,zoom,0,0,w,h),extent=(size-1)*scale;
 return {ox:clamp(ox,-Math.max(0,(extent-w+56)/2),Math.max(0,(extent-w+56)/2)),oy:clamp(oy,-Math.max(0,(extent-h+56)/2),Math.max(0,(extent-h+56)/2))};
}
function zoomAt(size,zoom,ox,oy,next,x=W/2,y=H/2,w=W,h=H){
 next=clamp(next,1,8);const ratio=next/zoom;
 return {zoom:next,...clampPan(size,next,x-w/2-(x-w/2-ox)*ratio,y-h/2-(y-h/2-oy)*ratio,w,h)};
}
function hit(s,v,x,y,excluded){
 let chosen=-1,best=Infinity;
 const gx=(x-v.x)/v.scale,gy=(y-v.y)/v.scale,threshold=Math.min(.48,Math.max(.26,13/v.scale));
 for(const id of s.remaining){if(excluded?.has(id))continue;const pts=s.paths[id].points;for(let i=1;i<pts.length;i++){
  const [a,b]=pts[i-1],[c,d]=pts[i],t=clamp((gx-a)*(c-a)+(gy-b)*(d-b),0,1),dist=Math.hypot(gx-a-t*(c-a),gy-b-t*(d-b));
  if(dist<threshold&&dist<best){best=dist;chosen=id}
 }}
 return chosen;
}
function pointAt(path,t){
 const pts=path.points,m=pts.length-1;
 if(t>=m){const [x,y]=pts[m],[dx,dy]=DIR[path.dir];return [x+dx*(t-m),y+dy*(t-m)]}
 t=Math.max(0,t);const i=Math.floor(t),f=t-i;return [pts[i][0]+(pts[i+1][0]-pts[i][0])*f,pts[i][1]+(pts[i+1][1]-pts[i][1])*f];
}
function drawPath(q,path,v,shift=0,color='#365866',alpha=1){
 const n=path.points.length-1,tail=pointAt(path,shift),head=pointAt(path,n+shift),[dx,dy]=DIR[path.dir],a=v.scale,half=a*HEAD_HALF,tip=a*HEAD_TIP;
 const xy=([x,y])=>[v.x+x*a,v.y+y*a];
 q.save();q.globalAlpha=alpha;q.strokeStyle=color;q.fillStyle=color;q.lineCap='round';q.lineJoin='round';q.lineWidth=Math.max(1.25,a*STROKE);
 q.beginPath();q.moveTo(...xy(tail));
 for(let k=Math.floor(shift)+1;k<n+shift;k++)q.lineTo(...xy(pointAt(path,k)));
 q.lineTo(...xy(head));q.stroke();
 const [x,y]=xy(head);q.beginPath();q.moveTo(x+dx*tip,y+dy*tip);q.lineTo(x-dx*half-dy*half,y-dy*half+dx*half);q.lineTo(x-dx*half+dy*half,y-dy*half-dx*half);q.closePath();q.fill();q.restore();
}
function widgetPreview(canvas){
 canvas.width=480;canvas.height=300;const q=canvas.getContext('2d');q.scale(2,2);
 const bg=q.createLinearGradient(0,0,240,150);bg.addColorStop(0,'#e1eef0');bg.addColorStop(1,'#e8e4f2');q.fillStyle=bg;q.fillRect(0,0,240,150);
 const s=newRound(1),v=view(s.size,1,0,0,240,150);
 s.paths.forEach(p=>drawPath(q,p,v,0,arrowColors[0].color));
}
function mount(c){
 const {board,controls,update,setMessage,listen,onCleanup}=c;
 const key='emmaArrowsRound_v1_'+(window.LoveAuth?.role||'anteprima');
 let raw;try{raw=JSON.parse(localStorage.getItem(key)||'null')}catch(_){}
 let best=clamp(Number.isInteger(raw?.best)?raw.best:0,0,MAX),s=restore(raw?.state)||newRound(1),parked=restore(raw?.parked),replay=!!raw?.replay,trial=null;
 let disposed=false,frame=0,zoom=1,ox=0,oy=0,selected=-1,page=0,dirty=false,bounds=[],lifeTimer=0,lossCount=0,reward=[];
 const animations=new Map();
 const remote=()=>clamp(Number(c.getRecord?.(ID))||0,0,MAX),high=()=>Math.max(best,remote()),frontier=()=>Math.min(MAX,high()+1);
 const styleKey=key+'_appearance';let preferred='black';try{preferred=JSON.parse(localStorage.getItem(styleKey)||'{}')?.color||'black'}catch(_){}
 let chosenStyle=arrowStyle(preferred,high()),palette=arrowPalette(chosenStyle.id,high()),lastStyleHigh=-1;
 const el=(tag,cls,label)=>{const a=document.createElement(tag);a.className=cls||'';if(label!=null)a.textContent=label;return a};
 const btn=(cls,label,fn)=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
 const bar=el('div','arc-level-bar'),label=el('span','arc-level-current'),levelBtn=btn('arc-level-open','Livelli',showPicker),exitBtn=btn('arc-level-exit','Esci dalla prova',exitTrial);
 bar.append(label,levelBtn,exitBtn);board.append(bar);
 const stage=el('div','arc-arrows-stage'),head=el('div','arc-arrows-head'),tier=el('span','arc-arrows-tier'),hearts=el('div','arc-arrows-hearts'),left=el('span','arc-arrows-left');head.append(tier,hearts,left);stage.append(head);
 const viewport=el('div','arc-arrows-viewport'),canvas=el('canvas','arc-arrows-canvas');canvas.width=W*2;canvas.height=H*2;canvas.tabIndex=0;
 canvas.setAttribute('aria-label','Puzzle di frecce. Tocca una freccia per farla uscire, usa due dita per ingrandire.');
 const stack=el('div','arc-arrows-canvas-stack'),motionCanvas=el('canvas','arc-arrows-motion-canvas');motionCanvas.width=canvas.width;motionCanvas.height=canvas.height;motionCanvas.setAttribute('aria-hidden','true');
 stack.append(canvas,motionCanvas);viewport.append(stack);
 const tools=el('div','arc-arrows-zoom'),plus=btn('arc-arrows-zoom-btn','+',()=>setZoom(zoom*1.5)),reset=btn('arc-arrows-reset','↙',resetZoom);
 plus.setAttribute('aria-label','Ingrandisci');reset.setAttribute('aria-label','Ripristina visualizzazione');reset.title='Ripristina visualizzazione';tools.append(plus,reset);viewport.append(tools);
 const lifeFx=el('div','arc-arrows-life-fx');lifeFx.hidden=true;lifeFx.setAttribute('aria-hidden','true');viewport.append(lifeFx);
 const overlay=el('div','arc-arrows-overlay');overlay.hidden=true;overlay.setAttribute('role','status');viewport.append(overlay);stage.append(viewport);board.append(stage);
 const q=canvas.getContext('2d'),mq=motionCanvas.getContext('2d');q.scale(2,2);mq.scale(2,2);
 const retry=btn('arc-secondary','↻ Riprova livello',()=>load(newRound(s.level)));controls.append(retry);
 // Same collection pattern as Emma's Tower and Snake games.
 const collection=el('section','arc-tower-collection arc-arrows-collection'),collectionRow=el('div','arc-tower-collection-row'),styleMenu=el('div','arc-tower-collection-menu'),styleTab=btn('arc-tower-collection-tab arc-arrows-style-open','',()=>{
  if(animations.size||!panel.hidden)return;styleMenu.hidden=!styleMenu.hidden;refreshCollection(true)
 });
 const sample=el('canvas','arc-arrows-style-sample'),info=el('span','arc-tower-tab-info'),styleName=el('span','arc-tower-tab-selected'),styleNext=el('small','arc-tower-tab-next');
 info.append(el('strong','','Colori frecce'),styleName,styleNext);styleTab.append(sample,info,el('span','arc-tower-tab-arrow','›'));styleTab.setAttribute('aria-expanded','false');
 styleMenu.hidden=true;collectionRow.append(styleTab);collection.append(collectionRow,styleMenu);controls.append(collection);

 const panel=el('section','arc-level-panel arc-arrows-level-panel'),ph=el('div','arc-level-head'),heading=el('div','arc-level-heading'),summary=el('span','arc-level-summary'),close=btn('arc-level-close','×',hidePicker);close.setAttribute('aria-label','Chiudi livelli');heading.append(el('strong','','Scegli livello'),summary);ph.append(heading,close);
 const paging=el('div','arc-arrows-pages'),prev=btn('arc-secondary','‹',()=>showPage(page-1)),range=el('strong','arc-arrows-range'),next=btn('arc-secondary','›',()=>showPage(page+1));paging.append(prev,range,next);
 const scroll=el('div','arc-level-scroll'),grid=el('div','arc-level-grid');scroll.append(grid);
 const demos=el('div','arc-level-trials'),demoButtons=el('div','arc-level-trials-buttons');demos.append(el('span','arc-level-trials-title','Prove temporanee · senza record'),demoButtons);for(const n of [500,1000])demoButtons.append(btn('arc-level-trial','Prova '+n,()=>startTrial(n)));
 panel.append(ph,paging,scroll,demos);panel.hidden=true;board.append(panel);
 const reduce=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||document.body?.classList.contains('games-reduce-motion');
 const dark=()=>document.documentElement?.dataset.emmaTheme==='dark';
 function persist(){if(trial)return;try{localStorage.setItem(key,JSON.stringify({best,state:serialize(s),parked:parked?serialize(parked):null,replay}))}catch(_){}}
 function report(record=false){if(record&&!trial&&!replay&&s.level>best){const previous=high();best=s.level;reward=arrowStyles.filter(o=>o.at>previous&&o.at<=best);c.saveBest?.(best,ID)}update(trial?s.level-1:Math.max(0,s.remaining.length?s.level-1:s.level),false,ID);persist()}

 // The static layer is rebuilt only when a tap changes the board, the camera
 // moves or selection changes. All active arrows share a single RAF loop.
 function paintSample(cv,option,record){
  cv.width=112;cv.height=70;const q=cv.getContext('2d'),colors=option.id==='mix'?arrowPalette('mix',Math.max(record,option.at)):[option.color];
  const paths=[{points:[[0,1],[0,0],[1,0],[2,0]],dir:0},{points:[[3,0],[3,1],[2,1],[1,1]],dir:2},{points:[[0,2],[1,2],[2,2],[3,2]],dir:0}],v={scale:24,x:19,y:11};
  paths.forEach((p,i)=>drawPath(q,p,v,0,colors[i%colors.length]));
 }
 function refreshCollection(force=false){
  const record=high(),nextStyle=arrowStyle(preferred,record),nextPalette=arrowPalette(nextStyle.id,record),changed=nextStyle.id!==chosenStyle.id||nextPalette.join()!==palette.join(),progressChanged=lastStyleHigh!==record;
  chosenStyle=nextStyle;palette=nextPalette;lastStyleHigh=record;
  if(changed)draw();
  const next=arrowStyles.find(o=>o.at>record);styleTab.disabled=animations.size>0;
  styleTab.setAttribute('aria-expanded',String(!styleMenu.hidden));
  if(!force&&!changed&&!progressChanged)return;
  paintSample(sample,chosenStyle,record);styleName.textContent=chosenStyle.name;styleNext.textContent=next?'Prossimo a livello '+next.at:'Tutti sbloccati';
  if(styleMenu.hidden)return;
  const title=el('div','arc-tower-menu-title'),titleText=el('strong','','Colori e stili'),actions=el('div','arc-tower-menu-actions');actions.append(el('span','','Livelli: '+record));title.append(titleText,actions);
  const list=el('div','arc-tower-choice-grid arc-arrows-style-grid');
  for(const option of arrowStyles){
   const locked=option.at>record,choice=btn('arc-tower-choice arc-arrows-style-choice','',()=>{
    if(animations.size||option.at>high()||styleMenu.hidden)return;
    preferred=option.id;try{localStorage.setItem(styleKey,JSON.stringify({color:preferred}))}catch(_){}
    styleMenu.hidden=true;refreshCollection(true);
   });
   choice.dataset.style=option.id;choice.dataset.locked=String(locked);choice.disabled=locked;choice.setAttribute('aria-pressed',String(chosenStyle.id===option.id));
   const preview=el('canvas','arc-arrows-style-sample');paintSample(preview,option,record);
   choice.append(preview,el('strong','',option.name),el('small','',locked?'🔒 Livello '+option.at:chosenStyle.id===option.id?'✓ Selezionato':'Sbloccato'));list.append(choice);
  }
  styleMenu.replaceChildren(title,list);
 }
 const pathColor=id=>arrowColor(id,s.level,palette);
 function drawStatic(){
  dirty=false;q.clearRect(0,0,W,H);const v=view(s.size,zoom,ox,oy),scale=v.scale;
  if(scale>=20){
   const x0=Math.max(0,Math.ceil(-v.x/scale)),x1=Math.min(s.size-1,Math.floor((W-v.x)/scale)),y0=Math.max(0,Math.ceil(-v.y/scale)),y1=Math.min(s.size-1,Math.floor((H-v.y)/scale)),radius=Math.min(1.5,scale*.03);
   q.fillStyle=dark()?'#9ccfc320':'#315f6517';q.beginPath();
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const a=v.x+x*scale,b=v.y+y*scale;q.moveTo(a+radius,b);q.arc(a,b,radius,0,Math.PI*2)}q.fill();
  }
  for(const id of s.remaining){
   if(animations.has(id))continue;
   const box=bounds[id],pad=scale*.5;
   if(box&&(v.x+box.maxX*scale<-pad||v.x+box.minX*scale>W+pad||v.y+box.maxY*scale<-pad||v.y+box.minY*scale>H+pad))continue;
   drawPath(q,s.paths[id],v,0,selected===id?'#cf8c57':pathColor(id));
  }
 }
 function drawMoving(){
  mq.clearRect(0,0,W,H);if(!animations.size)return;const v=view(s.size,zoom,ox,oy);
  for(const anim of animations.values())drawPath(mq,s.paths[anim.id],v,anim.shift,anim.red?'#d84962':pathColor(anim.id),anim.alpha);
 }
 function requestFrame(){if(!frame&&!disposed)frame=requestAnimationFrame(tick)}
 function draw(){dirty=true;if(reduce()&&!animations.size){drawStatic();drawMoving()}else requestFrame()}
 function drawNow(){drawStatic();drawMoving()}
 const heartNodes=Array.from({length:3},()=>el('span','arc-arrows-heart','♥'));hearts.append(...heartNodes);let shownLives=-1;
 function burst(cls,count=10){
  const ring=el('span',cls);ring.setAttribute('aria-hidden','true');
  for(let i=0;i<count;i++){const dot=el('i','arc-arrows-particle'),angle=i*Math.PI*2/count,r=32+(i%3)*10;dot.style.setProperty('--dx',Math.round(Math.cos(angle)*r)+'px');dot.style.setProperty('--dy',Math.round(Math.sin(angle)*r)+'px');dot.style.setProperty('--rot',(i%2?-1:1)*(50+i*29)+'deg');dot.style.setProperty('--delay',(i%4)*18+'ms');ring.append(dot)}
  return ring;
 }
 function clearLifeFx(){clearTimeout(lifeTimer);lifeTimer=0;lossCount=0;lifeFx.hidden=true;lifeFx.replaceChildren()}
 function showLifeLoss(amount){
  if(reduce())return;const total=lossCount+amount;clearLifeFx();lossCount=total;
  const toast=el('div','arc-arrows-life-toast'),heart=el('div','arc-arrows-life-heart'),orbit=el('i','arc-arrows-life-orbit');
  heart.append(orbit,el('span','arc-arrows-life-half arc-arrows-life-half-left','♥'),el('span','arc-arrows-life-half arc-arrows-life-half-right','♥'),burst('arc-arrows-life-burst',12));
  toast.append(heart,el('strong','arc-arrows-life-copy',total===1?'−1 vita':'−'+total+' vite'));lifeFx.append(toast);lifeFx.hidden=false;
  lifeTimer=setTimeout(clearLifeFx,1020);
 }
 function renderLives(){
  let pending=0;for(const anim of animations.values())if(anim.blocked&&!anim.red)pending++;
  const lives=Math.min(3,s.lives+pending);if(lives===shownLives)return;const previous=shownLives;shownLives=lives;
  heartNodes.forEach((heart,i)=>{heart.classList.toggle('is-empty',i>=lives);heart.classList.toggle('is-draining',previous>=0&&i>=lives&&i<previous)});
  hearts.setAttribute('aria-label',lives+' vite rimaste');if(previous>=0&&lives<previous)showLifeLoss(previous-lives);
 }
 function sync(redraw=true){
  label.textContent=trial?'Prova · Livello '+s.level:'Livello '+s.level+' / 1000';bar.classList.toggle('is-trial',!!trial);levelBtn.hidden=!!trial;exitBtn.hidden=!trial;
  tier.textContent=difficulty(s.level).tier;left.textContent=s.remaining.length+' / '+s.paths.length;renderLives();
  plus.disabled=zoom>=8;reset.hidden=zoom===1;retry.disabled=animations.size>0;levelBtn.disabled=animations.size>0;exitBtn.disabled=animations.size>0;
  refreshCollection();if(redraw)drawNow();
 }
 function tick(now){
  frame=0;if(disposed)return;let ended=false,blocked=false;
  for(const [id,anim] of animations){
   if(anim.start===null)anim.start=now;
   const elapsed=Math.max(0,now-anim.start),t=clamp(elapsed/anim.duration,0,1);
   if(anim.collision){Object.assign(anim,collisionPose(anim.collision,elapsed))}
   else{anim.shift=anim.travel*t*t;anim.alpha=1-Math.max(0,(t-.82)/.18)}
   if(t>=1){animations.delete(id);ended=true;if(anim.blocked){dirty=true;blocked=true}}
  }
  renderLives();if(dirty)drawStatic();drawMoving();
  if(ended){sync(false);if(blocked)setMessage('Freccia bloccata. Hai perso una vita.');else if(!animations.size)setMessage('Libera le frecce senza urtare le altre.')}
  if(animations.size||dirty)requestFrame();else if(!s.lives||!s.remaining.length){if(overlay.hidden)finish(!s.lives?'lost':'complete')}
 }
 function resetZoom(){zoom=1;ox=oy=0;plus.disabled=false;reset.hidden=true;draw()}
 function setZoom(z,x=W/2,y=H/2){({zoom,ox,oy}=zoomAt(s.size,zoom,ox,oy,z,x,y));plus.disabled=zoom>=8;reset.hidden=zoom===1;draw()}
 function cancel(){if(frame)cancelAnimationFrame(frame);frame=0;animations.clear();dirty=false;clearLifeFx()}
 function load(nextRound){
  cancel();pointers.clear();origin=null;gesture=false;s=nextRound;selected=-1;shownLives=-1;reward=[];styleMenu.hidden=true;overlay.hidden=true;delete overlay.dataset.result;zoom=1;ox=oy=0;
  bounds=s.paths.map(p=>{const xs=p.points.map(pt=>pt[0]),ys=p.points.map(pt=>pt[1]);return {minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys)}});
  sync();report();setMessage('Libera le frecce senza urtare le altre.');if(!s.lives||!s.remaining.length)finish(!s.lives?'lost':'complete')
 }
 function select(n){if(trial||n<1||n>frontier())return;hidePicker();if(n===s.level)return;if(!replay&&s.level===frontier())parked=s;best=Math.max(best,high());replay=n<=high();const use=!replay&&parked?.level===n?parked:newRound(n);if(!replay)parked=null;load(use)}
 function showPage(p){page=clamp(p,0,19);const start=page*50+1;summary.textContent=high()+' / 1000 completati';range.textContent=start+'–'+(start+49);prev.disabled=page===0;next.disabled=page===19;grid.replaceChildren();
  for(let n=start;n<start+50;n++){const done=n<=high(),available=n<=frontier(),b=btn('arc-level-tile',String(n),()=>select(n));b.disabled=!available;b.dataset.status=done?'done':available?'available':'locked';b.setAttribute('aria-label','Livello '+n+(done?', completato':available?', disponibile':', bloccato'));if(n===s.level){b.classList.add('is-current');b.setAttribute('aria-current','true')}b.append(el('span','arc-level-mark',done?'✓':available?'›':''));grid.append(b)}scroll.scrollTop=0;
 }
 function showPicker(){if(animations.size||trial)return;styleMenu.hidden=true;refreshCollection();showPage(Math.floor((s.level-1)/50));panel.hidden=false;stage.hidden=true;controls.hidden=true;levelBtn.setAttribute('aria-expanded','true')}
 function hidePicker(){panel.hidden=true;stage.hidden=false;controls.hidden=false;levelBtn.setAttribute('aria-expanded','false')}
 function startTrial(n){if(trial||panel.hidden||![500,1000].includes(n))return;persist();trial={s,parked,replay};hidePicker();load(newRound(n))}
 function exitTrial(){if(!trial)return;const t=trial;trial=null;parked=t.parked;replay=t.replay;load(t.s)}
 function finish(kind){
  clearLifeFx();const lost=kind==='lost';overlay.dataset.result=lost?'lost':'won';overlay.hidden=false;
  const badge=el('div','arc-arrows-result-medal'),symbol=el('span','arc-arrows-result-symbol',lost?'♥':'✓');badge.append(symbol,burst('arc-arrows-result-burst',12));
  overlay.replaceChildren(badge,el('strong','arc-arrows-result',lost?'Vite esaurite':trial?'Prova completata':s.level===MAX?'1.000 livelli completati!':'Livello '+s.level+' completato!'));
  if(lost)overlay.append(el('span','arc-arrows-result-sub','Riprova il livello '+s.level+'.'));
  else if(reward.length)overlay.append(el('span','arc-arrows-unlock-reward','Sbloccato: '+reward.map(o=>o.name).join(' · ')));
  if(kind==='lost'){overlay.append(btn('arc-level-open','Riprova',()=>load(newRound(s.level))));if(trial)overlay.append(btn('arc-level-exit','Esci dalla prova',exitTrial));return}
  if(trial){overlay.append(btn('arc-level-open','Torna alla partita',exitTrial));return}
  if(s.level===MAX&&!replay){overlay.append(btn('arc-level-open','Rigioca',()=>load(newRound(MAX))));return}
  overlay.append(btn('arc-level-open',replay?'Torna al livello '+frontier():'Prossimo livello',()=>{if(replay){replay=false;const n=frontier(),r=parked?.level===n?parked:newRound(n);parked=null;load(r)}else load(newRound(s.level+1))}));
 }
 function activate(id){
  // Commit a valid move at tap time, not when its visual animation completes.
  // Already-departing arrows no longer block a subsequent valid tap; an arrow
  // returning from an error stays in the puzzle and cannot charge a second life.
  if(animations.has(id)||!panel.hidden||!overlay.hidden||id<0)return;if(!styleMenu.hidden){styleMenu.hidden=true;refreshCollection()}
  const result=move(s,id);if(result.type==='ignored')return;selected=-1;const blocked=result.type==='blocked';
  if(result.type==='complete')report(true);else persist();
  if(reduce()){sync();if(blocked)setMessage('Freccia bloccata. Hai perso una vita.');if(!animations.size&&(result.lost||result.type==='complete'))finish(result.lost?'lost':'complete');return}
  const v=view(s.size,zoom,ox,oy),p=s.paths[id],travel=p.points.length-1+Math.max(s.size,Math.ceil((W+H)/v.scale/2));
  const collision=blocked?collisionMotion(result.contact,v.scale):null,duration=collision?collision.duration:440;
  animations.set(id,{id,blocked,red:false,shift:0,alpha:1,start:null,travel,collision,duration});dirty=true;sync(false);requestFrame();
 }
 const pointers=new Map();let gesture=false,origin=null;
 const position=e=>{const b=canvas.getBoundingClientRect();return {x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height}};
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 listen(canvas,'pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault?.();const p=position(e);pointers.set(e.pointerId,p);try{canvas.setPointerCapture(e.pointerId)}catch(_){}if(pointers.size===1){origin=p;gesture=false}else{gesture=true;origin=null}});
 listen(canvas,'pointermove',e=>{if(!pointers.has(e.pointerId))return;e.preventDefault?.();const before=[...pointers.values()],old=pointers.get(e.pointerId),p=position(e);pointers.set(e.pointerId,p);const after=[...pointers.values()];
  if(after.length>=2){const a=before[0],b=before[1],x=after[0],y=after[1],d=distance(a,b);if(d>0){const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;setZoom(zoom*distance(x,y)/d,mx,my);({ox,oy}=clampPan(s.size,zoom,ox+(x.x+y.x)/2-mx,oy+(x.y+y.y)/2-my));draw()}gesture=true}
  else if(origin&&distance(origin,p)>5||gesture){gesture=true;if(zoom>1){({ox,oy}=clampPan(s.size,zoom,ox+p.x-old.x,oy+p.y-old.y));draw()}}
 });
 function release(e,cancelled=false){if(!pointers.has(e.pointerId))return;const p=position(e),tap=!cancelled&&!gesture&&pointers.size===1&&origin&&distance(p,origin)<7;pointers.delete(e.pointerId);if(tap)activate(hit(s,view(s.size,zoom,ox,oy),p.x,p.y,animations));if(!pointers.size){gesture=false;origin=null}}
 listen(canvas,'pointerup',e=>release(e));listen(canvas,'pointercancel',e=>release(e,true));listen(canvas,'lostpointercapture',e=>release(e,true));
 listen(canvas,'wheel',e=>{e.preventDefault();const p=position(e);setZoom(zoom*Math.exp(-e.deltaY*.002),p.x,p.y)},{passive:false});
 listen(canvas,'keydown',e=>{if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(zoom*1.5)}else if(e.key==='-'){e.preventDefault();setZoom(zoom/1.5)}else if(e.key==='0'){e.preventDefault();resetZoom()}else if(e.key.startsWith('Arrow')){e.preventDefault();const i=s.remaining.indexOf(selected);selected=s.remaining[(i+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1)+s.remaining.length)%s.remaining.length]??-1;draw()}else if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(selected)}});
 onCleanup(()=>{disposed=true;cancel();persist()});
 if(s.remaining.length===0&&s.level<MAX&&!replay){best=Math.max(best,s.level);s=newRound(s.level+1)}
 c.localRecord?.(()=>{refreshCollection();return best||null},()=>ID);if(best)c.saveBest?.(best,ID);
 load(s);
}
return {ID,MAX,arrowColors,arrowStyles,arrowUnlocked,arrowStyle,arrowPalette,arrowColor,difficulty,generate,newRound,blockers,traceEscape,move,collisionMotion,collisionPose,restore,serialize,view,zoomAt,clampPan,hit,drawPath,widgetPreview,mount};
});
