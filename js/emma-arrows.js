/* Emma — Frecce. Original seeded path puzzles, independent of the renderer. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EmmaArrows=api})(typeof globalThis==='object'?globalThis:this,()=>{
'use strict';
const ID='frecce-mici',MAX=1000,DIR=[[1,0],[0,1],[-1,0],[0,-1]],W=360,H=384;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const randomFor=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const int=(r,n)=>Math.floor(r()*n);
function difficulty(level){
 level=clamp(Math.floor(level)||1,1,MAX);const p=(level-1)/(MAX-1),count=6+Math.floor(p*144);
 return {level,count,size:Math.max(7,Math.ceil(Math.sqrt(count*(6.8+1.6*p))),Math.ceil(count*.28+5)),length:4+Math.floor(p*8),tier:level<=100?'Facile':level<=300?'Medio':level<=600?'Difficile':level<=850?'Esperto':'Maestro'};
}
function generate(level){
 const d=difficulty(level),r=randomFor((Math.imul(d.level,0x9e3779b1)^0x43f290ac)>>>0);
 // Insert paths with an unobstructed escape ray. In reverse insertion order every
 // puzzle is solvable; subsequent paths intentionally obstruct earlier ones.
 for(let expansion=0;expansion<24;expansion++){
  const n=d.size+expansion,owner=new Int16Array(n*n).fill(-1),rayWeight=new Uint16Array(n*n),paths=[];
  const inside=(x,y)=>x>=0&&y>=0&&x<n&&y<n,idx=(x,y)=>y*n+x;
  function candidate(x,y,di){
   const [dx,dy]=DIR[di],px=x-dx,py=y-dy;
   if(!inside(px,py)||owner[idx(x,y)]>=0||owner[idx(px,py)]>=0)return null;
   const ray=new Set();for(let xx=x+dx,yy=y+dy;inside(xx,yy);xx+=dx,yy+=dy){const k=idx(xx,yy);if(owner[k]>=0)return null;ray.add(k)}
   const pts=[[x,y],[px,py]],seen=new Set([idx(x,y),idx(px,py)]),target=2+int(r,d.length-1);
   let last=[-dx,-dy];
   while(pts.length<target){
    const [cx,cy]=pts.at(-1),opts=DIR.filter(([a,b])=>inside(cx+a,cy+b)&&owner[idx(cx+a,cy+b)]<0&&!seen.has(idx(cx+a,cy+b))&&!ray.has(idx(cx+a,cy+b)));
    if(!opts.length)break;
    const straight=opts.find(([a,b])=>a===last[0]&&b===last[1]);
    last=straight&&r()<.32?straight:opts[int(r,opts.length)];
    const nx=cx+last[0],ny=cy+last[1];pts.push([nx,ny]);seen.add(idx(nx,ny));
   }
   const weight=pts.reduce((a,[xx,yy])=>a+Math.min(5,rayWeight[idx(xx,yy)]),0);
   return {points:pts.reverse(),dir:di,ray,weight:pts.length*.32+weight*(.5+d.level/MAX)+r()*.7};
  }
  for(let id=0;id<d.count;id++){
   let best=null,found=0;
   for(let tries=0;tries<130&&found<5;tries++){const c=candidate(int(r,n),int(r,n),int(r,4));if(c){found++;if(!best||c.weight>best.weight)best=c}}
   if(!best){const start=int(r,n*n);outer:for(let j=0;j<n*n;j++){const k=(start+j)%(n*n);for(let di=0;di<4;di++){const c=candidate(k%n,Math.floor(k/n),di);if(c){best=c;break outer}}}}
   if(!best)break;
   best.points.forEach(([x,y])=>owner[idx(x,y)]=id);for(const k of best.ray)rayWeight[k]++;
   paths.push({id,points:best.points,dir:best.dir});
  }
  if(paths.length===d.count)return {level:d.level,size:n,paths,solution:paths.map(p=>p.id).reverse()};
 }
 throw Error('Could not generate arrow puzzle');
}
function newRound(level){const puzzle=generate(level);return {...puzzle,remaining:puzzle.paths.map(p=>p.id),lives:3}}
function blockers(s,id){
 const p=s.paths[id];if(!p||!s.remaining.includes(id))return [];
 const occupancy=new Int16Array(s.size*s.size).fill(-1);
 for(const other of s.remaining){if(other===id)continue;for(const [x,y] of s.paths[other].points)occupancy[y*s.size+x]=other}
 const [x,y]=p.points.at(-1),[dx,dy]=DIR[p.dir],hits=[];
 for(let a=x+dx,b=y+dy;a>=0&&b>=0&&a<s.size&&b<s.size;a+=dx,b+=dy){const v=occupancy[b*s.size+a];if(v>=0&&!hits.includes(v))hits.push(v)}
 return hits;
}
function move(s,id){
 if(s.lives<=0||!s.remaining.includes(id))return {type:'ignored'};
 const hits=blockers(s,id);
 if(hits.length){s.lives--;return {type:'blocked',blocker:hits[0],lost:!s.lives}}
 s.remaining=s.remaining.filter(v=>v!==id);return {type:s.remaining.length?'escape':'complete'};
}
function restore(raw){
 if(!raw||!Number.isInteger(raw.level)||raw.level<1||raw.level>MAX)return null;
 const s=newRound(raw.level);
 if(!Number.isInteger(raw.lives)||raw.lives<0||raw.lives>3||!Array.isArray(raw.remaining)||new Set(raw.remaining).size!==raw.remaining.length||raw.remaining.some(id=>!Number.isInteger(id)||id<0||id>=s.paths.length))return null;
 s.remaining=raw.remaining.slice();s.lives=raw.lives;return s;
}
const serialize=s=>({level:s.level,remaining:s.remaining.slice(),lives:s.lives});
function view(size,zoom=1,ox=0,oy=0,w=W,h=H){
 const fit=Math.min((w-32)/(size-1),(h-34)/(size-1)),scale=fit*zoom;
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
function hit(s,v,x,y){
 let chosen=-1,best=Infinity;
 const gx=(x-v.x)/v.scale,gy=(y-v.y)/v.scale,threshold=Math.min(.48,Math.max(.26,13/v.scale));
 for(const id of s.remaining){const pts=s.paths[id].points;for(let i=1;i<pts.length;i++){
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
 const n=path.points.length-1,tail=pointAt(path,shift),head=pointAt(path,n+shift),[dx,dy]=DIR[path.dir],a=v.scale,half=a*.24,tip=a*.34;
 const xy=([x,y])=>[v.x+x*a,v.y+y*a];
 q.save();q.globalAlpha=alpha;q.strokeStyle=color;q.fillStyle=color;q.lineCap='round';q.lineJoin='round';q.lineWidth=Math.max(1.35,a*.17);
 q.beginPath();q.moveTo(...xy(tail));
 for(let k=Math.floor(shift)+1;k<n+shift;k++)q.lineTo(...xy(pointAt(path,k)));
 q.lineTo(...xy(head));q.stroke();
 const [x,y]=xy(head);q.beginPath();q.moveTo(x+dx*tip,y+dy*tip);q.lineTo(x-dx*half-dy*half,y-dy*half+dx*half);q.lineTo(x-dx*half+dy*half,y-dy*half-dx*half);q.closePath();q.fill();q.restore();
}
function widgetPreview(canvas){
 canvas.width=480;canvas.height=300;const q=canvas.getContext('2d');q.scale(2,2);
 const bg=q.createLinearGradient(0,0,240,150);bg.addColorStop(0,'#e1eef0');bg.addColorStop(1,'#e8e4f2');q.fillStyle=bg;q.fillRect(0,0,240,150);
 const s=newRound(1),v=view(s.size,1,0,0,240,150);
 s.paths.forEach(p=>drawPath(q,p,v,0,p.id%3===0?'#69799a':'#315f66'));
}
function mount(c){
 const {board,controls,update,setMessage,listen,onCleanup}=c;
 const key='emmaArrowsRound_v1_'+(window.LoveAuth?.role||'anteprima');
 let raw;try{raw=JSON.parse(localStorage.getItem(key)||'null')}catch(_){}
 let best=clamp(Number.isInteger(raw?.best)?raw.best:0,0,MAX),s=restore(raw?.state)||newRound(1),parked=restore(raw?.parked),replay=!!raw?.replay,trial=null;
 let disposed=false,frame=0,timer=0,anim=null,zoom=1,ox=0,oy=0,selected=-1,page=0;
 const remote=()=>clamp(Number(c.getRecord?.(ID))||0,0,MAX),high=()=>Math.max(best,remote()),frontier=()=>Math.min(MAX,high()+1);
 const el=(tag,cls,label)=>{const a=document.createElement(tag);a.className=cls||'';if(label!=null)a.textContent=label;return a};
 const btn=(cls,label,fn)=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
 const bar=el('div','arc-level-bar'),label=el('span','arc-level-current'),levelBtn=btn('arc-level-open','Livelli',showPicker),exitBtn=btn('arc-level-exit','Esci dalla prova',exitTrial);
 bar.append(label,levelBtn,exitBtn);board.append(bar);
 const stage=el('div','arc-arrows-stage'),head=el('div','arc-arrows-head'),tier=el('span','arc-arrows-tier'),hearts=el('div','arc-arrows-hearts'),left=el('span','arc-arrows-left');head.append(tier,hearts,left);stage.append(head);
 const viewport=el('div','arc-arrows-viewport'),canvas=el('canvas','arc-arrows-canvas');canvas.width=W*2;canvas.height=H*2;canvas.tabIndex=0;
 canvas.setAttribute('aria-label','Puzzle di frecce. Tocca una freccia per farla uscire, usa due dita per ingrandire.');viewport.append(canvas);
 const tools=el('div','arc-arrows-zoom'),plus=btn('arc-arrows-zoom-btn','+',()=>setZoom(zoom*1.5)),reset=btn('arc-arrows-reset','↙',resetZoom);
 plus.setAttribute('aria-label','Ingrandisci');reset.setAttribute('aria-label','Ripristina visualizzazione');reset.title='Ripristina visualizzazione';tools.append(plus,reset);viewport.append(tools);
 const overlay=el('div','arc-arrows-overlay');overlay.hidden=true;viewport.append(overlay);stage.append(viewport);board.append(stage);
 const q=canvas.getContext('2d');q.scale(2,2);
 const retry=btn('arc-secondary','↻ Riprova livello',()=>load(newRound(s.level)));controls.append(retry);
 const panel=el('section','arc-level-panel arc-arrows-level-panel'),ph=el('div','arc-level-head'),heading=el('div','arc-level-heading'),summary=el('span','arc-level-summary'),close=btn('arc-level-close','×',hidePicker);close.setAttribute('aria-label','Chiudi livelli');heading.append(el('strong','','Scegli livello'),summary);ph.append(heading,close);
 const paging=el('div','arc-arrows-pages'),prev=btn('arc-secondary','‹',()=>showPage(page-1)),range=el('strong','arc-arrows-range'),next=btn('arc-secondary','›',()=>showPage(page+1));paging.append(prev,range,next);
 const scroll=el('div','arc-level-scroll'),grid=el('div','arc-level-grid');scroll.append(grid);
 const demos=el('div','arc-level-trials'),demoButtons=el('div','arc-level-trials-buttons');demos.append(el('span','arc-level-trials-title','Prove temporanee · senza record'),demoButtons);for(const n of [500,1000])demoButtons.append(btn('arc-level-trial','Prova '+n,()=>startTrial(n)));
 panel.append(ph,paging,scroll,demos);panel.hidden=true;board.append(panel);
 const reduce=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||document.body?.classList.contains('games-reduce-motion');
 const dark=()=>document.documentElement?.dataset.emmaTheme==='dark';
 function persist(){if(trial)return;try{localStorage.setItem(key,JSON.stringify({best,state:serialize(s),parked:parked?serialize(parked):null,replay}))}catch(_){}}
 function report(record=false){if(record&&!trial&&!replay&&s.level>best){best=s.level;c.saveBest?.(best,ID)}update(trial?s.level-1:Math.max(0,s.remaining.length?s.level-1:s.level),false,ID);persist()}
 c.localRecord?.(()=>best||null,()=>ID);if(best)c.saveBest?.(best,ID);
 function draw(){
  q.clearRect(0,0,W,H);const v=view(s.size,zoom,ox,oy),tone=dark()?'#bbdcd9':'#365c65',sub=dark()?'#aab4df':'#607595';
  if(v.scale>=20){
   q.fillStyle=dark()?'#9ccfc320':'#315f6517';for(let y=0;y<s.size;y++)for(let x=0;x<s.size;x++){const a=v.x+x*v.scale,b=v.y+y*v.scale;if(a<0||a>W||b<0||b>H)continue;q.beginPath();q.arc(a,b,Math.min(1.5,v.scale*.03),0,Math.PI*2);q.fill()}
  }
  for(const id of s.remaining){if(anim?.id===id)continue;const color=anim?.blocker===id?'#d26b79':selected===id?'#cf8c57':id%4===0?sub:tone;drawPath(q,s.paths[id],v,0,color)}
  if(anim){const p=s.paths[anim.id];drawPath(q,p,v,anim.shift,anim.blocked?'#dd5773':tone,anim.alpha)}
 }
 function sync(){
  label.textContent=trial?'Prova · Livello '+s.level:'Livello '+s.level+' / 1000';bar.classList.toggle('is-trial',!!trial);levelBtn.hidden=!!trial;exitBtn.hidden=!trial;
  tier.textContent=difficulty(s.level).tier;left.textContent=s.remaining.length+' / '+s.paths.length;
  hearts.replaceChildren();for(let i=0;i<3;i++)hearts.append(el('span','arc-arrows-heart'+(i<s.lives?'':' is-empty'),'♥'));hearts.setAttribute('aria-label',s.lives+' vite rimaste');
  plus.disabled=zoom>=8;reset.hidden=zoom===1;retry.disabled=!!anim;levelBtn.disabled=!!anim;exitBtn.disabled=!!anim;draw();
 }
 function resetZoom(){zoom=1;ox=oy=0;plus.disabled=false;reset.hidden=true;draw()}
 function setZoom(z,x=W/2,y=H/2){({zoom,ox,oy}=zoomAt(s.size,zoom,ox,oy,z,x,y));plus.disabled=zoom>=8;reset.hidden=zoom===1;draw()}
 function cancel(){cancelAnimationFrame(frame);clearTimeout(timer);frame=timer=0;anim=null}
 function load(nextRound){cancel();pointers.clear();origin=null;gesture=false;s=nextRound;selected=-1;overlay.hidden=true;zoom=1;ox=oy=0;sync();report();setMessage('Libera le frecce senza urtare le altre.');if(!s.lives||!s.remaining.length)finish(!s.lives?'lost':'complete')}
 function select(n){if(trial||n<1||n>frontier())return;hidePicker();if(n===s.level)return;if(!replay&&s.level===frontier())parked=s;best=Math.max(best,high());replay=n<=high();const use=!replay&&parked?.level===n?parked:newRound(n);if(!replay)parked=null;load(use)}
 function showPage(p){page=clamp(p,0,19);const start=page*50+1;summary.textContent=high()+' / 1000 completati';range.textContent=start+'–'+(start+49);prev.disabled=page===0;next.disabled=page===19;grid.replaceChildren();
  for(let n=start;n<start+50;n++){const done=n<=high(),available=n<=frontier(),b=btn('arc-level-tile',String(n),()=>select(n));b.disabled=!available;b.dataset.status=done?'done':available?'available':'locked';b.setAttribute('aria-label','Livello '+n+(done?', completato':available?', disponibile':', bloccato'));if(n===s.level){b.classList.add('is-current');b.setAttribute('aria-current','true')}b.append(el('span','arc-level-mark',done?'✓':available?'›':''));grid.append(b)}scroll.scrollTop=0;
 }
 function showPicker(){if(anim||trial)return;showPage(Math.floor((s.level-1)/50));panel.hidden=false;stage.hidden=true;controls.hidden=true;levelBtn.setAttribute('aria-expanded','true')}
 function hidePicker(){panel.hidden=true;stage.hidden=false;controls.hidden=false;levelBtn.setAttribute('aria-expanded','false')}
 function startTrial(n){if(trial||panel.hidden||![500,1000].includes(n))return;persist();trial={s,parked,replay};hidePicker();load(newRound(n))}
 function exitTrial(){if(!trial)return;const t=trial;trial=null;parked=t.parked;replay=t.replay;load(t.s)}
 function finish(kind){
  overlay.hidden=false;overlay.replaceChildren(el('strong','arc-arrows-result',kind==='lost'?'Vite esaurite':trial?'Prova completata':s.level===MAX?'1.000 livelli completati!':'Livello '+s.level+' completato!'));
  if(kind==='lost'){overlay.append(btn('arc-level-open','Riprova',()=>load(newRound(s.level))));if(trial)overlay.append(btn('arc-level-exit','Esci dalla prova',exitTrial));return}
  if(trial){overlay.append(btn('arc-level-open','Torna alla partita',exitTrial));return}
  if(s.level===MAX&&!replay){overlay.append(btn('arc-level-open','Rigioca',()=>load(newRound(MAX))));return}
  overlay.append(btn('arc-level-open',replay?'Torna al livello '+frontier():'Prossimo livello',()=>{if(replay){replay=false;const n=frontier(),r=parked?.level===n?parked:newRound(n);parked=null;load(r)}else load(newRound(s.level+1))}));
 }
 function activate(id){
  if(anim||!panel.hidden||!overlay.hidden||id<0)return;const result=move(s,id);if(result.type==='ignored')return;selected=-1;const blocked=result.type==='blocked';
  if(result.type==='complete')report(true);else persist();
  if(reduce()){sync();if(blocked)setMessage('Freccia bloccata. Hai perso una vita.');if(result.lost||result.type==='complete')finish(result.lost?'lost':'complete');return}
  const v=view(s.size,zoom,ox,oy),p=s.paths[id],end=p.points.at(-1),[dx,dy]=DIR[p.dir],travel=p.points.length-1+Math.max(s.size,Math.ceil((W+H)/v.scale/2));
  anim={id,blocker:result.blocker,blocked,shift:0,alpha:1};sync();let start=null;
  function tick(now){if(disposed||!anim)return;if(start===null)start=now;const t=clamp((now-start)/(blocked?300:440),0,1);anim.shift=blocked?Math.sin(t*Math.PI)*.24:travel*t*t;anim.alpha=blocked?1:1-Math.max(0,(t-.82)/.18);draw();
   if(t<1){frame=requestAnimationFrame(tick);return}anim=null;frame=0;sync();if(blocked)setMessage('Freccia bloccata. Hai perso una vita.');else setMessage('Libera le frecce senza urtare le altre.');if(result.lost||result.type==='complete')finish(result.lost?'lost':'complete');
  }frame=requestAnimationFrame(tick);
 }
 const pointers=new Map();let gesture=false,origin=null;
 const position=e=>{const b=canvas.getBoundingClientRect();return {x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height}};
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 listen(canvas,'pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault?.();const p=position(e);pointers.set(e.pointerId,p);try{canvas.setPointerCapture(e.pointerId)}catch(_){}if(pointers.size===1){origin=p;gesture=false}else{gesture=true;origin=null}});
 listen(canvas,'pointermove',e=>{if(!pointers.has(e.pointerId))return;e.preventDefault?.();const before=[...pointers.values()],old=pointers.get(e.pointerId),p=position(e);pointers.set(e.pointerId,p);const after=[...pointers.values()];
  if(after.length>=2){const a=before[0],b=before[1],x=after[0],y=after[1],d=distance(a,b);if(d>0){const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;setZoom(zoom*distance(x,y)/d,mx,my);({ox,oy}=clampPan(s.size,zoom,ox+(x.x+y.x)/2-mx,oy+(x.y+y.y)/2-my));draw()}gesture=true}
  else if(origin&&distance(origin,p)>5||gesture){gesture=true;if(zoom>1){({ox,oy}=clampPan(s.size,zoom,ox+p.x-old.x,oy+p.y-old.y));draw()}}
 });
 function release(e,cancelled=false){if(!pointers.has(e.pointerId))return;const p=position(e),tap=!cancelled&&!gesture&&pointers.size===1&&origin&&distance(p,origin)<7;pointers.delete(e.pointerId);if(tap)activate(hit(s,view(s.size,zoom,ox,oy),p.x,p.y));if(!pointers.size){gesture=false;origin=null}}
 listen(canvas,'pointerup',e=>release(e));listen(canvas,'pointercancel',e=>release(e,true));listen(canvas,'lostpointercapture',e=>release(e,true));
 listen(canvas,'wheel',e=>{e.preventDefault();const p=position(e);setZoom(zoom*Math.exp(-e.deltaY*.002),p.x,p.y)},{passive:false});
 listen(canvas,'keydown',e=>{if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(zoom*1.5)}else if(e.key==='-'){e.preventDefault();setZoom(zoom/1.5)}else if(e.key==='0'){e.preventDefault();resetZoom()}else if(e.key.startsWith('Arrow')){e.preventDefault();const i=s.remaining.indexOf(selected);selected=s.remaining[(i+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1)+s.remaining.length)%s.remaining.length]??-1;draw()}else if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(selected)}});
 onCleanup(()=>{disposed=true;cancel();persist()});
 if(s.remaining.length===0&&s.level<MAX&&!replay){best=Math.max(best,s.level);s=newRound(s.level+1)}
 load(s);
}
return {ID,MAX,difficulty,generate,newRound,blockers,move,restore,serialize,view,zoomAt,clampPan,hit,widgetPreview,mount};
});
