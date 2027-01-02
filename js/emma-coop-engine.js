/* Emma Co-op: pure shared game rules. No network or DOM dependencies. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EmmaCoopEngine=api})(typeof globalThis==='object'?globalThis:this,()=>{
'use strict';
const roles=['Emma','Andrea'], ids=['rimbalzo-duo','labirinto-duo','frecce-duo','doppio-salto'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296};
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
// A seeded perfect maze: every passage is connected, every wall is solid,
// and there is exactly one route between the entrance and the exit.
const MAZE_MAX=500;
function maze(level){
 level=clamp(Math.floor(Number(level)||1),1,MAZE_MAX);
 const n=15+2*Math.floor((level-1)/14),start=n+1,target=12+level-1;
 let best=null,bestBalanced=null;
 for(let attempt=0;attempt<24;attempt++){
  let seed=(Math.imul(level,0x9e3779b9)^Math.imul(attempt+1,0x85ebca6b))>>>0;
  const r=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296};
  const cells=Array(n*n).fill(1),depth=new Int32Array(n*n),stack=[start];
  cells[start]=0;let goal=start,maxDepth=0,goalSpread=-1;
  while(stack.length){
   const p=stack.at(-1),x=p%n,y=Math.floor(p/n),options=[];
   for(const [dx,dy] of dirs){
    const nx=x+2*dx,ny=y+2*dy,q=ny*n+nx;
    if(nx>0&&ny>0&&nx<n-1&&ny<n-1&&cells[q])options.push([q,p+dy*n+dx]);
   }
   if(!options.length){stack.pop();continue}
   const [q,wall]=options[Math.floor(r()*options.length)];
   cells[q]=cells[wall]=0;depth[q]=depth[p]+1;stack.push(q);
   const d=depth[q],spread=(q%n-1)+Math.floor(q/n)-1;
   if(d>maxDepth){maxDepth=d;if(goalSpread<0)goal=q}
   if(d===target&&spread>goalSpread){goal=q;goalSpread=spread}
  }
  const candidate={mazeV:3,n,cells,start,pos:start,goal,routeLength:2*Math.min(target,maxDepth),moves:0};
  if(!best||maxDepth>best.maxDepth)best={candidate,maxDepth};
  if(goalSpread>=0){
   const decorated=decorateMaze(candidate,level),locks=decorated.mazeFeatures.filter(f=>f.trigger>=0),branches=locks.filter(f=>f.detour>0).length;
   if(level<20||branches===locks.length)return decorated;
   const quality=branches*100+locks.reduce((n,f)=>n+f.detour,0);
   if(!bestBalanced||quality>bestBalanced.quality)bestBalanced={quality,decorated};
  }
 }
 return bestBalanced?.decorated||decorateMaze(best.candidate,level);
}
// Mechanics are deliberately placed in order along the unique route. Each key
// or switch is reachable on the entrance side of its own gate; no random
// lock/key dependencies or permanently trapping moving doors are possible.
function mazeNeighbours(s,p){
 const n=s.n,x=p%n,y=Math.floor(p/n),out=[];
 for(const [dx,dy] of dirs){const nx=x+dx,ny=y+dy,v=ny*n+nx;if(nx>=0&&ny>=0&&nx<n&&ny<n&&!s.cells[v])out.push(v)}
 return out;
}
function mazeRoute(s,from,to){
 const parents=new Int32Array(s.cells.length).fill(-1),q=[from];parents[from]=from;
 for(let k=0;k<q.length&&parents[to]===-1;k++)for(const p of mazeNeighbours(s,q[k]))if(parents[p]===-1){parents[p]=q[k];q.push(p)}
 if(parents[to]===-1)return [];
 const path=[to];for(let p=to;p!==from;){p=parents[p];path.push(p)}return path.reverse();
}
function decorateMaze(s,level){
 // New mechanics arrive one at a time, then combine in larger arenas.
 const kinds=[];
 if(level>=8)kinds.push('key');
 if(level>=20)kinds.push('switch');
 if(level>=40)kinds.push('moving');
 if(level>=100)kinds.push('key');
 if(level>=180)kinds.push('switch');
 if(level>=260)kinds.push('moving');
 if(level>=340)kinds.push('key');
 if(level>=420)kinds.push('switch');
 if(level>=460)kinds.push('moving');
 s.mazeFeatures=[];s.mazeOpened=0;s.mazeTurn=0;s.requiredMoves=s.routeLength;
 if(!kinds.length)return s;
 const path=mazeRoute(s,s.start,s.goal),n=s.n;
 let previous=0;
 for(let i=0;i<kinds.length;i++){
  const kind=kinds[i],step=2*Math.floor(((i+1)*(path.length-1)/(kinds.length+1))/2)+1,gate=path[step];
  const feature={kind,gate,trigger:-1,detour:0,phase:(level+i*3)%6,period:6,openTurns:level<100?4:3};
  if(kind!=='moving'){
   const limit=2+2*Math.min(4,Math.floor(level/100)),candidates=[],seen=new Set(path);
   // Multi-source traversal of branches within this unlocked route segment.
   const q=[];for(let j=previous+1;j<step-1;j++)if(j%2===0)q.push([path[j],0,j]);
   for(let k=0;k<q.length;k++){
    const [p,d,anchor]=q[k];if(d>=limit)continue;
    for(const v of mazeNeighbours(s,p))if(!seen.has(v)){
     seen.add(v);q.push([v,d+1,anchor]);if(v%n%2===1&&Math.floor(v/n)%2===1)candidates.push({v,d:d+1,anchor});
    }
   }
   candidates.sort((a,b)=>b.d-a.d||Math.abs(a.anchor-(previous+step)/2)-Math.abs(b.anchor-(previous+step)/2)||a.v-b.v);
   if(candidates.length){feature.trigger=candidates[0].v;feature.detour=candidates[0].d}
   else{const j=Math.max(previous+1,step-3);feature.trigger=path[j]}
   s.requiredMoves+=2*feature.detour;
  }
  s.mazeFeatures.push(feature);previous=step;
 }
 return s;
}
function mazeFeatureOpen(s,f,i){
 return f.kind==='moving'?((s.mazeTurn||0)+f.phase)%f.period<f.openTurns:!!((s.mazeOpened||0)&(1<<i));
}
function mazeCanEnter(s,p){
 if(!Number.isInteger(p)||p<0||p>=s.cells.length||s.cells[p])return false;
 const features=s.mazeFeatures||[];
 return features.every((f,i)=>f.gate!==p||mazeFeatureOpen(s,f,i));
}
function mazeVisit(s,p){
 s.mazeTurn=(s.mazeTurn||0)+1;
 for(const [i,f] of (s.mazeFeatures||[]).entries())if(f.trigger===p)s.mazeOpened=(s.mazeOpened||0)|(1<<i);
}
const A=typeof module==='object'&&module.exports?require('./emma-arrows.js'):globalThis.EmmaArrows;
const ARROW_MAX=500,layouts=new Map();
function arrows(level){
 if(!layouts.has(level)){
  if(layouts.size>=3)layouts.delete(layouts.keys().next().value);
  layouts.set(level,A.generate(level));
 }
 return layouts.get(level);
}
function arrowBoard(s){return {...arrows(s.level),remaining:s.remaining,lives:s.lives}}
function arrowOwner(level,id){return roles[(id+level-1)%2]}
function arrowMove(s,role,input){
 const id=input.action;
 if(input.actionLevel!==s.level||!Number.isInteger(id)||arrowOwner(s.level,id)!==role||!s.remaining.includes(id))return s;
 const board=arrowBoard(s),result=A.move(board,id);
 s.lives=board.lives;s.remaining=board.remaining;s.over=!s.lives;
 s.events=[...s.events,{rev:++s.rev,id,contact:result.contact??null}].slice(-8);
 if(result.type==='complete'){
  if(s.level===ARROW_MAX){s.won=s.over=true;return s}
  return {...initial(s.id,s.level+1),seqE:s.seqE,seqA:s.seqA};
 }
 return s;
}
// Logical field units match the canvas; velocities are units/second.
const brickPhysics=Object.freeze({width:400,height:240,radius:7,paddleWidth:76,paddleHeight:12,paddleY:Object.freeze([12,216]),paddleSpeed:1200});
const R=brickPhysics.radius,EPS=1e-7,SKIN=.001;
// Each level has its own layout. Old saved rooms keep their original grid
// until the next level, so a deployed update never moves existing objects.
const classic=Object.freeze(Array.from({length:18},(_,i)=>Object.freeze({x:43+i%6*53,y:86+Math.floor(i/6)*20,w:46,h:14,corner:4,type:1+i%3})));
const tile=(cx,cy,w,h,type,corner=4)=>({x:cx-w/2,y:cy-h/2,w,h,type,corner});
const row=(y,xs,types,w=42,h=15)=>xs.map((x,i)=>tile(x,y,w,h,types[i%types.length],Math.min(5,h/2)));
const ring=(cx,cy,type,r=11)=>tile(cx,cy,r*2,r*2,type,r);
const boost=(x,y)=>({x,y,r:12});
const maps=[
 {name:'Arcobaleno',accent:'#467dd8',objects:classic,boosters:[boost(20,120),boost(380,120)]},
 {name:'Diamante',accent:'#8b5ed9',objects:[...row(82,[200],[6],56,18),...row(108,[134,200,266],[4,2,4]),...row(134,[68,134,200,266,332],[3,6,4,6,3]),...row(160,[134,200,266],[2,4,2])],boosters:[boost(30,90),boost(370,150)]},
 {name:'Orbita',accent:'#0eaaa7',objects:[ring(200,120,7,18),...row(82,[115,200,285],[6,4,6],46,15),...row(158,[115,200,285],[4,6,4],46,15),ring(70,120,7,13),ring(330,120,7,13),ring(138,120,3,12),ring(262,120,2,12)],boosters:[boost(29,120),boost(371,120)]},
 {name:'Fortezza',accent:'#ce784c',objects:[...row(84,[65,119,173,227,281,335],[4,1,4,4,2,4],43,16),...row(120,[65,173,227,335],[4,6,6,4],43,16),...row(156,[65,119,173,227,281,335],[4,3,4,4,1,4],43,16)],boosters:[boost(118,120),boost(282,120)]},
 {name:'Nebulosa',accent:'#d15c9b',objects:[ring(62,90,7,13),ring(112,111,6,11),ring(162,132,7,13),ring(212,153,6,11),ring(338,90,7,13),ring(288,111,6,11),ring(238,132,7,13),ring(188,88,4,11),ring(262,163,3,10),ring(112,163,4,10)],boosters:[boost(35,150),boost(365,150),boost(200,119)]},
 {name:'Circuito',accent:'#267cd0',objects:[...row(82,[80,140,200,260,320],[4,6,4,6,4],44,15),...row(158,[80,140,200,260,320],[6,4,6,4,6],44,15),ring(48,120,7,12),ring(352,120,7,12),ring(200,120,7,15)],boosters:[boost(115,120),boost(285,120)]}
];
// Five rows on a 9-column lattice. Each arena has 25 targets, three
// double-hit plates and three explicitly marked single-use bonuses.
function arena(name,theme,rows,colors,sky,offset=0){
 const objects=[];
 rows.forEach((cols,r)=>{for(const col of cols){
  const c=Number(col),i=objects.length;
  const power=[3,12,21].indexOf(i);
  objects.push({...tile(200+(c-4)*36,80+r*20,33,16,[6,11,18].includes(i)?4:1+(r+offset)%3,2),power});
 }});
 const boosters=[-1,1].map(side=>({x:200+side*182,y:120+side*offset*5,w:15,h:40,corner:2}));
 return {name,theme,objects,boosters,colors,accent:colors[1],palette:sky};
}
const themedMaps=[
 arena('Aurora','rainbow',['02468','123567','345','123567','02468'],['#ff769e','#ffbd62','#4fe3c7'],['#213957','#19213f','#182a46','#0f172e']),
 arena('Prisma','diamond',['345','23456','012345678','23456','345'],['#ba8bff','#f780c4','#59dafa'],['#432864','#201c45','#321d51','#15132f'],1),
 arena('Vettore','space',['01478','123567','345','123567','01478'],['#73daff','#6f94ff','#fda175'],['#112e50','#101833','#10203c','#090f26'],2),
 arena('Bastione','castle',['02468','012568','048','023678','02468'],['#ffa05c','#ffda7c','#e87065'],['#532f3c','#251c30','#3a2231','#1c1729'],3),
 arena('Onda','nebula',['01267','12378','23456','01567','12678'],['#ff87bd','#ac86ff','#62e9dd'],['#442355','#261843','#311b46','#19122e'],1),
 arena('Circuito','circuit',['0125678','048','23456','048','0123678'],['#52e4c4','#6fbaff','#b5ed78'],['#103c47','#112737','#0d3036','#0a1c2a'],2)
];
function brickMap(s){if(s?.mapV>=5)return themedMaps[s.mapIndex]||themedMaps[0];if(s?.mapV===3)return maps[s.mapIndex]||maps[0];return s?.mapV===2?maps[(Math.max(1,s.level)-1)%maps.length]:{name:'Classica',accent:'#467dd8',objects:classic,boosters:[]}}
// In the final duel the two strips grow inward, symmetrically, once per second.
function brickBoosters(s){
 const zones=brickMap(s).boosters;
 if(s.mapV<6||!s.duel)return zones;
 const seconds=Math.max(0,Math.floor((s.duelTime||0)+1e-7));
 return zones.map((z,i)=>{
  const w=Math.min(200,z.w+10*seconds),h=Math.min(240,z.h+8*seconds);
  return {...z,w,h,x:i?Math.max(300,Math.min(z.x+z.w/2,400)-w/2):Math.min(100,z.x-z.w/2+w/2),y:clamp(z.y,h/2,240-h/2)}
 });
}
function brickRect(i,s){return brickMap(s).objects[i]||classic[i]}
function paddleHalf(s,i){return s?.mapV>=3&&s.wideTime[i]>0?49:38}
function paddleRect(center,i,s){const half=paddleHalf(s,i);return {x:center-half,y:brickPhysics.paddleY[i],w:half*2,h:12,corner:6}}
function brickWave(level){return brickMap({level,mapV:2}).objects.map((o,i)=>level===1?1+((i+level)%3):o.type)}
function normalMax(level){return Math.min(310,260+level*5)}
function duelFloor(s){return s.mapV>=6&&s.duel?Math.min(850,180+15*(s.duelTime||0)):142}
function turboMax(s){return s.mapV>=6&&s.duel?Math.min(950,380+15*(s.duelTime||0)):380}
function speedMax(s,b){return (s.mapV>=3?b?.boostTime:s.boostTime)>0?turboMax(s):Math.max(duelFloor(s),normalMax(s.level||1))}
function boostHit(b,z,maxTime){
 if(z.w){
  const rect={...z,x:z.x-z.w/2,y:z.y-z.h/2};
  // A growing zone may envelop a moving ball without an entry-face collision.
  const corner=z.corner||0,dx=Math.max(0,Math.abs(b.x-z.x)-(z.w/2-corner)),dy=Math.max(0,Math.abs(b.y-z.y)-(z.h/2-corner));
  if(Math.hypot(dx,dy)<=R+corner)return {t:0,nx:0,ny:0};
  return sweepCircleRect(b,rect,maxTime);
 }
 const dx=b.x-z.x,dy=b.y-z.y,r=R+z.r,a=b.vx*b.vx+b.vy*b.vy,c=dx*dx+dy*dy-r*r;
 if(c<=0)return {t:0,nx:0,ny:0};if(a<EPS)return null;
 const h=dx*b.vx+dy*b.vy,d=h*h-a*c;if(h>=0||d<0)return null;
 const t=(-h-Math.sqrt(d))/a;return t>=0&&t<=maxTime?{t,nx:0,ny:0}:null
}
function botInput(s,botIndex,brain,dt){
 const b=s.extraBall&&s.extraBall.vy*(botIndex===0?1:-1)<0&&((s.ball.vy*(botIndex===0?1:-1)>=0)||Math.abs(s.extraBall.y-(botIndex===0?31:209))/Math.abs(s.extraBall.vy)<Math.abs(s.ball.y-(botIndex===0?31:209))/Math.abs(s.ball.vy))?s.extraBall:s.ball,p=s.paddles[botIndex],inward=botIndex===0?1:-1,face=botIndex===0?31:209;
 brain.wait=(brain.wait||0)-dt;
 if(brain.wait<=0||brain.level!==s.level||brain.lives!==s.lives){
  brain.wait=.085;brain.level=s.level;brain.lives=s.lives;
  let target=200;
  if(b.vy*inward<0){
   const t=Math.max(0,Math.min(1.1,(face-b.y)/b.vy)),w=386,phase=((b.x-7+b.vx*t)%(2*w)+2*w)%(2*w);
   const intercept=7+(phase>w?2*w-phase:phase);
   const objects=brickMap(s).objects,remaining=objects.filter((_,i)=>s.bricks[i]);
   if(s.mapV>=5&&remaining.length){
    const choices=remaining.map(o=>({angle:Math.atan2(o.x+o.w/2-intercept,Math.max(20,Math.abs(o.y+o.h/2-face))),o})).sort((a,b)=>Math.abs(a.angle)-Math.abs(b.angle));
    const choice=choices[Math.min(choices.length-1,Math.floor((s.rallyHits||0)/5)%3)];
    target=intercept-clamp(choice.angle/1.04*paddleHalf(s,botIndex),-30,30)+Math.sin(s.destroyed*.63+s.rallyHits*.27)*3.2;
   }else if(s.mapV>=6&&s.duel){
    const opponent=s.paddles[1-botIndex],aim=opponent>200?32:368;
    const angle=Math.atan2(aim-intercept,178);
    target=intercept-clamp(angle/1.04*paddleHalf(s,botIndex),-30,30)+Math.sin(s.rallyHits*.7)*3;
   }else{
    const aim=remaining.length?remaining.reduce((best,o)=>Math.abs(o.x+o.w/2-intercept)<Math.abs(best.x+best.w/2-intercept)?o:best).x:200;
    target=intercept-clamp((aim-intercept)*.13,-21,21)+Math.sin((s.mapV>=3?s.destroyed:s.score)*.7+s.level)*7;
   }
  }else target=200+(b.x-200)*.35;
  brain.target=clamp(target,38,362);
 }
 const limit=Math.min(480,290+s.level*13)*dt;
 return {target:clamp(p+clamp(brain.target-p,-limit,limit),38,362)}
}
function serve(level,side=0){const speed=Math.min(220,142+(level-1)*4),angle=Math.PI/7*(level%2?1:-1);return {x:200,y:side===0?57:183,vx:speed*Math.sin(angle),vy:(side===0?-1:1)*speed*Math.cos(angle)}}
// Sweep a circle against the real rectangle: flat faces and circular corners.
// The earliest entering contact wins, rather than an arbitrary overlap axis.
function sweepCircleRect(b,rect,maxTime,relativeVX=b.vx){
 const round=rect.corner||0,x=rect.x+round,y=rect.y+round,w=rect.w-2*round,h=rect.h-2*round,r=R+round,vx=relativeVX,vy=b.vy,px=b.x,py=b.y;
 let best=null;
 function hit(t,nx,ny){
  if(t < -EPS||t>maxTime+EPS||vx*nx+vy*ny>=-EPS)return;
  t=Math.max(0,t);if(!best||t<best.t-EPS)best={t,nx,ny};
 }
 // Recover safely from a persisted state created by an older collision engine.
 const qx=clamp(px,x,x+w),qy=clamp(py,y,y+h),dx=px-qx,dy=py-qy,d=Math.hypot(dx,dy);
 if(d<r-EPS){
  if(d>EPS){hit(0,dx/d,dy/d);if(best)best.penetration=r-d}
  else {const faces=[[px-x+r,-1,0],[x+w-px+r,1,0],[py-y+r,0,-1],[y+h-py+r,0,1]].sort((a,b)=>a[0]-b[0]);const [depth,nx,ny]=faces[0];hit(0,nx,ny);if(best)best.penetration=depth}
  if(best)return best;
 }
 if(Math.abs(vx)>EPS)for(const [face,nx] of [[x-r,-1],[x+w+r,1]]){const t=(face-px)/vx,cy=py+vy*t;if(cy>=y-EPS&&cy<=y+h+EPS)hit(t,nx,0)}
 if(Math.abs(vy)>EPS)for(const [face,ny] of [[y-r,-1],[y+h+r,1]]){const t=(face-py)/vy,cx=px+vx*t;if(cx>=x-EPS&&cx<=x+w+EPS)hit(t,0,ny)}
 const a=vx*vx+vy*vy;
 if(a>EPS)for(const [cx,sx] of [[x,-1],[x+w,1]])for(const [cy,sy] of [[y,-1],[y+h,1]]){
  const ox=px-cx,oy=py-cy,half=ox*vx+oy*vy,disc=half*half-a*(ox*ox+oy*oy-r*r);
  if(disc<0)continue;const t=(-half-Math.sqrt(disc))/a,hx=ox+vx*t,hy=oy+vy*t;
  if(hx*sx>=-EPS&&hy*sy>=-EPS)hit(t,hx/r,hy/r)
 }
 return best;
}
function reflect(b,nx,ny){const d=b.vx*nx+b.vy*ny;if(d<0){b.vx-=2*d*nx;b.vy-=2*d*ny}}
function capSpeed(b,speed){const n=Math.hypot(b.vx,b.vy);if(n>EPS){b.vx*=speed/n;b.vy*=speed/n}}
function paddleBounce(b,center,i,velocity,hit,s){
 const inward=i===0?1:-1,max=speedMax(s,b),speed=clamp(Math.hypot(b.vx,b.vy)*1.025,142,max);
 if(hit.ny*inward>.05){
  // The contact position aims the ball; paddle movement adds a small, bounded spin.
  const offset=clamp((b.x-center)/paddleHalf(s,i),-1,1);
  let angle=clamp(offset*1.04+clamp(velocity/1200,-1,1)*.18,-1.13,1.13);
  if(s.mapV>=5&&Math.abs(angle)<.095)angle=(angle||b.vx||1)<0?-.095:.095;
  if(Math.abs(angle)<.065)angle=(angle||b.vx||1)<0?-.065:.065;
  b.vx=speed*Math.sin(angle);b.vy=inward*speed*Math.cos(angle);
  if(b.vx*hit.nx+b.vy*hit.ny<0)reflect(b,hit.nx,hit.ny);
 }else{
  b.vx-=velocity;reflect(b,hit.nx,hit.ny);b.vx+=velocity;
  capSpeed(b,speed);
 }
}
const powerNames=['Racchetta XL','Scudo','Doppia pallina'];
function newBrickMatch(random=Math.random,previous=-1){
 const choices=themedMaps.map((_,i)=>i).filter(i=>i!==previous),index=choices[Math.min(choices.length-1,Math.max(0,Math.floor(random()*choices.length)))];
 const layout=themedMaps[index],ball=serve(1,index%2);ball.boostTime=0;ball.boostLock=0;ball.lastHit=index%2;
 return {id:ids[0],mapV:6,duel:false,duelTime:0,winner:-1,mapIndex:index,level:1,score:0,lives:6,playerLives:[3,3],over:false,won:false,seqE:0,seqA:0,ball,extraBall:null,extraTime:0,paddles:[200,200],bricks:layout.objects.map(o=>o.type),destroyed:0,rallyHits:0,wideTime:[0,0],shieldTime:[0,0],powerIndex:0,powerEvent:0,powerKind:-1,powerPlayer:-1,powerX:200,powerY:120,boostEvent:0,boostIndex:-1,boostTime:0,lastHit:index%2,missEvent:0,missPlayer:-1,shieldEvent:0,serveTime:0};
}
function givePower(s,o,b){
 if(s.mapV<3||s.powerIndex>=3)return;
 const explicit=s.mapV>=5;
 if(explicit?o.power<0:s.destroyed<Math.ceil(s.bricks.length*(s.powerIndex+1)/4))return;
 const kind=explicit?o.power:(s.mapIndex+s.powerIndex)%3,hitter=b.lastHit??s.lastHit;
 // In competitive matches, XL and shield reward the hitter; double ball stays shared.
 const player=(s.mapV>=6||explicit&&kind===0)?hitter:s.playerLives[0]===s.playerLives[1]?hitter:s.playerLives[0]<s.playerLives[1]?0:1;
 const x=o.x+o.w/2,y=o.y+o.h/2;
 s.powerIndex++;s.powerEvent++;s.powerKind=kind;s.powerPlayer=kind===2?-1:player;s.powerX=x;s.powerY=y;
 if(kind===0)s.wideTime[player]=9;
 if(kind===1)s.shieldTime[player]=12;
 if(kind===2&&!s.extraBall){
  const side=player===0?1:0,angle=(s.mapIndex%2?1:-1)*.52,speed=164;
  s.extraBall={x:200,y:side===0?55:185,vx:Math.sin(angle)*speed,vy:(side===0?1:-1)*Math.cos(angle)*speed,boostTime:0,boostLock:0,lastHit:hitter};
  s.extraTime=8;
 }
}
function loseBrickLife(s,side){
 s.playerLives[side]=Math.max(0,s.playerLives[side]-1);s.lives=s.playerLives[0]+s.playerLives[1];s.missPlayer=side;s.missEvent++;s.rallyHits=0;
 if(!s.playerLives[side]){s.over=true;s.won=false;if(s.mapV>=6)s.winner=1-side;return}
 // Brief recovery, and a serve toward the player that still has the most lives.
 const nextSide=s.playerLives[0]===s.playerLives[1]?1-side:s.playerLives[0]>s.playerLives[1]?0:1;
 s.ball={...serve(1,nextSide),boostTime:0,boostLock:0,lastHit:nextSide};s.extraBall=null;s.extraTime=0;s.boostTime=0;s.serveTime=.6;
}
function stepBricks(s,inputs,dt){
 if(!Number.isFinite(dt)||dt<=0||s.over)return s;
 let total=Math.min(dt,.25);const layout=brickMap(s),modern=s.mapV>=3;
 while(total>EPS&&!s.over){
  const slice=Math.min(total,1/120);total-=slice;
  if(modern){
   for(let i=0;i<2;i++){s.wideTime[i]=Math.max(0,s.wideTime[i]-slice);s.shieldTime[i]=Math.max(0,s.shieldTime[i]-slice)}
   s.extraTime=Math.max(0,s.extraTime-slice);if(!s.extraTime)s.extraBall=null;
   s.serveTime=Math.max(0,s.serveTime-slice);
  }
  const start=s.paddles.map((p,i)=>clamp(p,paddleHalf(s,i),400-paddleHalf(s,i))),vel=start.map((p,i)=>{
   const raw=inputs[roles[i]]?.target,half=paddleHalf(s,i),t=typeof raw==='number'&&Number.isFinite(raw)?clamp(raw,half,400-half):p;
   return clamp((t-p)/slice,-brickPhysics.paddleSpeed,brickPhysics.paddleSpeed);
  });
  const finishPaddles=()=>{s.paddles=start.map((p,i)=>clamp(p+vel[i]*slice,paddleHalf(s,i),400-paddleHalf(s,i)))};
  if(modern&&s.serveTime>0){finishPaddles();continue}
  if(s.mapV>=6){
   if(!s.duel&&s.bricks.every(v=>!v)){s.duel=true;s.duelTime=0}
   if(s.duel)s.duelTime+=slice;
  }
  const zones=brickBoosters(s);
  function advanceBall(b){
   const boostState=modern?b:s;
   if(boostState.boostTime>0)boostState.boostTime=Math.max(0,boostState.boostTime-slice);
   if(s.mapV>=5&&boostState.boostTime<=0&&b.cruise>0){
    const speed=Math.hypot(b.vx,b.vy);
    if(speed>b.cruise)capSpeed(b,Math.max(duelFloor(s),b.cruise,speed-420*slice));
    if(speed<=b.cruise+EPS)b.cruise=0;
   }
   const max=speedMax(s,b),current=Math.hypot(b.vx,b.vy);
   if(current>max)capSpeed(b,Math.max(max,current-150*slice));
   if(s.mapV>=6&&s.duel&&current<duelFloor(s))capSpeed(b,Math.min(duelFloor(s),current+260*slice));
   if(boostState.boostLock){const z=zones[boostState.boostLock-1];if(!z||(z.w?Math.abs(b.x-z.x)>z.w/2+R+2||Math.abs(b.y-z.y)>z.h/2+R+2:Math.hypot(b.x-z.x,b.y-z.y)>R+z.r+2))boostState.boostLock=0}
   let elapsed=0,remaining=slice;
   for(let n=0;n<16&&remaining>EPS;n++){
    let hits=[],first=remaining+1;
    function add(h,type,i=0){if(!h||h.t<-EPS||h.t>remaining+EPS)return;h={...h,t:Math.max(0,h.t),type,i};if(h.t<first-EPS){first=h.t;hits=[h]}else if(Math.abs(h.t-first)<=EPS)hits.push(h)}
    if(b.vx<0)add({t:(R-b.x)/b.vx,nx:1,ny:0},'wall');
    if(b.vx>0)add({t:(400-R-b.x)/b.vx,nx:-1,ny:0},'wall');
    if(b.vy<0){const edge=modern&&s.shieldTime[0]>0?R:-R;add({t:b.y<=edge?0:(edge-b.y)/b.vy,nx:0,ny:1},edge===R?'shield':'miss',0)}
    if(b.vy>0){const edge=modern&&s.shieldTime[1]>0?240-R:240+R;add({t:b.y>=edge?0:(edge-b.y)/b.vy,nx:0,ny:-1},edge===240-R?'shield':'miss',1)}
    for(let i=0;i<2;i++){const center=start[i]+vel[i]*elapsed;add(sweepCircleRect(b,paddleRect(center,i,s),remaining,b.vx-vel[i]),'paddle',i)}
    for(let i=0;i<s.bricks.length;i++)if(s.bricks[i]){
     const o=layout.objects[i];if(!o||b.x+R+Math.max(0,b.vx*remaining)<o.x-EPS||b.x-R+Math.min(0,b.vx*remaining)>o.x+o.w+EPS||b.y+R+Math.max(0,b.vy*remaining)<o.y-EPS||b.y-R+Math.min(0,b.vy*remaining)>o.y+o.h+EPS)continue;
     add(sweepCircleRect(b,o,remaining),'brick',i);
    }
    for(let i=0;i<zones.length;i++)if(!boostState.boostLock)add(boostHit(b,zones[i],remaining),'boost',i);
    if(!hits.length){b.x+=b.vx*remaining;b.y+=b.vy*remaining;break}
    const t=Math.min(first,remaining);b.x+=b.vx*t;b.y+=b.vy*t;elapsed+=t;remaining-=t;
    const miss=hits.find(h=>h.type==='miss');if(miss)return miss.i;
    const speed=Math.hypot(b.vx,b.vy),solids=hits.filter(h=>['wall','brick','shield'].includes(h.type));
    for(const h of solids){
     if(h.type==='shield'){s.shieldTime[h.i]=0;s.shieldEvent++;b.lastHit=h.i;s.lastHit=h.i;b.y=h.i===0?R+SKIN:240-R-SKIN}
     if(h.type==='brick'&&s.bricks[h.i]){
      const kind=s.bricks[h.i];
      if(modern)s.rallyHits=0;
      if(kind===4){s.bricks[h.i]=5;if(!modern)s.score+=5}
      else{s.bricks[h.i]=0;if(modern){s.destroyed++;const o=layout.objects[h.i];givePower(s,o,b)}else s.score+=kind===6?25:kind===7?15:kind===5?20:10}
     }
    }
    if(solids.length){
     const nx=solids.reduce((v,h)=>v+h.nx,0),ny=solids.reduce((v,h)=>v+h.ny,0),len=Math.hypot(nx,ny);
     if(len>EPS)reflect(b,nx/len,ny/len);for(const h of solids)reflect(b,h.nx,h.ny);
     if(solids.some(h=>h.type==='brick'))capSpeed(b,Math.min(speedMax(s,b),speed*1.012));
     if(solids.some(h=>h.type==='wall')&&Math.abs(b.vy)<speed*.035&&speed>EPS){
      const rows=s.bricks.flatMap((v,i)=>v?[layout.objects[i].y+layout.objects[i].h/2]:[]),aim=rows.length?rows.reduce((sum,y)=>sum+y,0)/rows.length:120;
      b.vy=(Math.sign(aim-b.y)||1)*speed*.035;b.vx=Math.sign(b.vx)*Math.sqrt(speed*speed-b.vy*b.vy);
     }
    }
    for(const h of hits.filter(h=>h.type==='paddle')){
     const center=start[h.i]+vel[h.i]*elapsed;paddleBounce(b,center,h.i,vel[h.i],h,s);
     if(h.ny*(h.i===0?1:-1)>.05){if(modern){s.lastHit=h.i;b.lastHit=h.i;s.rallyHits=(s.rallyHits||0)+1}else s.score++}
    }
    for(const h of hits.filter(h=>h.type==='boost')){
     if(s.mapV>=5&&!b.cruise)b.cruise=Math.hypot(b.vx,b.vy);
     boostState.boostLock=h.i+1;boostState.boostTime=1.15;s.boostEvent=(s.boostEvent||0)+1;s.boostIndex=h.i;
     capSpeed(b,Math.min(turboMax(s),Math.max(225,Math.hypot(b.vx,b.vy)*1.42)));
    }
    for(const h of hits.filter(h=>h.type!=='boost')){const push=(h.penetration||0)+SKIN;b.x+=h.nx*push;b.y+=h.ny*push}
    b.x=clamp(b.x,R,400-R);
    if(s.bricks.every(v=>!v)){
     if(s.mapV>=6){if(!s.duel){s.duel=true;s.duelTime=0}}
     else{if(modern){s.won=true;s.over=true}return -2}
    }
   }
   return -1;
  }
  const primary=advanceBall(s.ball);
  if(primary===-2){finishPaddles();return modern?s:next(s)}
  if(!modern){
   if(primary>=0){lose(s);s.ball=serve(s.level,primary);s.boostTime=0;s.boostLock=0;finishPaddles();return s}
  }else{
   const second=s.extraBall?advanceBall(s.extraBall):-1;
   if(second===-2){finishPaddles();return s}
   if(primary>=0&&s.extraBall&&second===-1){s.ball=s.extraBall;s.extraBall=null;s.extraTime=0}
   else if(primary>=0){loseBrickLife(s,second>=0?second:primary);finishPaddles();return s}
   else if(second>=0){s.extraBall=null;s.extraTime=0}
   s.boostTime=Math.max(s.ball.boostTime||0,s.extraBall?.boostTime||0);
  }
  finishPaddles();
 }
 return s;
}
// Guest prediction uses identical collisions and never changes the authoritative state.
function predictBricks(s,inputs,dt){return stepBricks({...s,ball:{...s.ball},paddles:[...s.paddles],bricks:[...s.bricks],...(s.mapV>=3?{extraBall:s.extraBall?{...s.extraBall}:null,playerLives:[...s.playerLives],wideTime:[...s.wideTime],shieldTime:[...s.shieldTime]}:{})},inputs,dt)}
function initial(id,level=1){
 if(id===ids[1])level=clamp(Math.floor(Number(level)||1),1,MAZE_MAX);
 const base={id,level,score:0,lives:3,over:false,won:false,seqE:0,seqA:0};
 if(id===ids[0])return {...base,ball:serve(level),paddles:[200,200],bricks:brickWave(level),mapV:2,boostTime:0,boostLock:0,boostEvent:0,boostIndex:-1};
 if(id===ids[1])return {...base,...maze(level)};
 if(id===ids[2]){
  level=clamp(Math.floor(Number(level)||1),1,ARROW_MAX);
  return {...base,level,arrowV:2,remaining:[...arrows(level).solution],events:[],rev:0};
 }
 if(id===ids[3])return platformState(base);
 throw Error('Gioco non valido');
}
function next(s){if(s.id===ids[1]&&s.level>=MAZE_MAX)return {...s,level:MAZE_MAX,score:0,won:true,over:true};return {...initial(s.id,s.level+1),score:s.id===ids[1]?0:s.score+100,lives:s.lives,seqE:s.seqE,seqA:s.seqA}}
function lose(s){s.lives--;if(s.lives<=0)s.over=true;return s}
function applyAction(s,role,input){
 if(s.id===ids[1])s.score=0; // keep the shared-state field, but Maze has no points
 if(!input||s.over)return s;const key=role==='Emma'?'seqE':'seqA',seq=Number(input.seq)||0;if(seq<=s[key])return s;s[key]=seq;if(input.action===null||input.action===undefined)return s;
 if(s.id===ids[1]){if(input.actionLevel!=null&&input.actionLevel!==s.level)return s;if(input.action==='wait'){if(s.mazeFeatures?.some(f=>f.kind==='moving'))s.mazeTurn=(s.mazeTurn||0)+1;return s}const d=Number(input.action);if(![-1,1].includes(d))return s;const n=s.n,x=s.pos%n,y=Math.floor(s.pos/n),nx=x+(role==='Emma'?d:0),ny=y+(role==='Andrea'?d:0),p=ny*n+nx;if(nx>=0&&ny>=0&&nx<n&&ny<n&&mazeCanEnter(s,p)){s.pos=p;s.moves=(s.moves||0)+1;mazeVisit(s,p);if(p===s.goal)return next(s)}}
 if(s.id===ids[2])return arrowMove(s,role,input);
 if(s.id===ids[3]&&input.action==='jump'&&(input.actionLevel==null||input.actionLevel===s.level)){
  if(s.chamber){s.chamber.actors[roles.indexOf(role)].ask=true;return s}
  const p=s.players[roles.indexOf(role)];if(p&&!p.finished){if(p.ground||p.coyote>0)platformJump(p);else p.jumpBuffer=.12}
 }
 return s;
}
const PLATFORM_MAX=500, courses=new Map();
const worlds=['Valle dei mulini','Isole sospese','Grotte di giada','Fiordi di cristallo','Rovine di rame','Città a vapore','Giardini prisma','Tempio dei venti','Cuore del vulcano','Orologio stellare'];
const puzzles=['Magazzino','Contrappeso','Chiave nascosta','Pista di ghiaccio','Pietre fragili','Montacarichi','Due colori','Corrente ascendente','Fuga dalla lava','Porta a tempo'];
// Room coordinates are independent of the scrolling course. Each climber
// uses the same jump, acceleration and one-way platform rules as outside.
function chamber(s,k,phase=0){
 const m=course(s.level),gate=m.gates[k],type=gate.rooms[phase],seed=s.level*31+phase*13+k*7;
 const pilot=(s.level+phase+k)%2,flip=seed%3===0,offset=(seed%5-2)*6;
 const x=a=>flip?400-a:a;
 const stages=[],goals={},start=[];
 const block=(cx,y,w,owner=-1,kind='stone')=>stages.push({x:x(cx),y,w,owner,kind});
 const target=(a,y)=>({x:x(a),y});
 const dual=type>=3&&type!==5;
 for(let i=0;i<2;i++){
  const left=i===pilot,base=left?98:302,sign=left?1:-1;
  start[i]=target(base-sign*36,209);
  goals[i]=[];
  if(!dual){
   if(left){
    block(108,209,176);
    if(type===0)goals[i].push(target(158+offset,209));
    if(type===1||type===5)goals[i].push(target(134+offset,type===1?237:209));
    if(type===2)goals[i].push(target(76+(seed%3)*49,209));
   }else{
    block(302,209,166);
    if(type===1||type===5){
     block(280+offset,209,72,-1,'car');
     goals[i].push(target(280+offset,209),target(280+offset,103));
    }else{
     block(270+offset,163,76);
     block(338,117,72);
     goals[i].push(target(270+offset,163),target(338,117));
     if(type===2)goals[i].push(target(244,209));
    }
   }
   continue;
  }
  block(base,209,164);
  const height=type===7?85:46,steps=type===7?2:type===3?1:3;
  for(let n=0;n<steps;n++){
   const cx=base+sign*((n%2?-1:1)*(33+offset/2));
   const y=209-height*(n+1);
   const kind=type===4&&n<steps-1?'fragile':type===6?'color':type===7?'fan':type===3?'ice':'stone';
   block(cx,y,kind==='ice'?88:74-(s.level%5)*3,type===6?i:-1,kind);
   goals[i].push(target(cx,y));
  }
  if(type===3)goals[i].push(target(base-sign*46,209));
 }
 if(type===1)stages.find(b=>b.x===x(108)).kind='scale';
 const actors=start.map(p=>({...p,vy:0,vx:0,ground:true,step:0,on:-1,done:false}));
 return {k,phase,type,pilot,flip,actors,goals,stages,box:x(98),power:0,age:0,armed:false,clock:0,win:0,delay:.32};
}
function roomFloor(q,b){
 return b.y+(b.kind==='car'?-106:b.kind==='scale'?28:0)*q.power;
}
function roomGoal(q,i){
 const a=q.actors[i],g=q.goals[i];
 return g[Math.min(g.length-1,a.step)];
}
function roomDrive(q,i){
 const a=q.actors[i],g=roomGoal(q,i);
 if(q.type===0&&i===q.pilot)return q.flip?-1:1;
 return Math.abs(a.x-g.x)<4?0:Math.sign(g.x-a.x);
}
function roomBot(s,i){
 const q=s.chamber,a=q.actors[i],g=roomGoal(q,i);
 if(q.type===0&&i!==q.pilot&&a.step===1&&!q.power)return {dir:0};
 if(q.type>=8&&s.practicePilot===i&&!q.actors[1-i].step&&a.step===0)return {dir:0};
 if(q.delay>0||a.done||q.win)return {dir:0};
 const waitCar=(q.type===1||q.type===5)&&q.pilot!==i;
 const dir=q.type===3?Math.sign(Math.round((g.x-a.x-a.vx*.14)/9)):roomDrive(q,i),jump=!waitCar&&a.ground&&g.y<a.y-14&&(a.y<205||Math.abs(a.x-g.x)<20);
 return jump?{dir:Math.sign(dir),held:true,seq:(i?s.seqA:s.seqE)+1,action:'jump',actionLevel:s.level}:{dir:Math.sign(dir),held:true};
}
function roomTick(s,inputs,dt){
 const q=s.chamber,m=course(s.level),gate=m.gates[q.k],i=q.pilot,j=1-i;
 const pilot=q.actors[i],rider=q.actors[j],type=q.type;
 const retry=()=>{s.chamber=chamber(s,q.k,q.phase);lose(s);return s};
 s.time+=dt;q.age+=dt;
 if(q.win){
  if(s.time-q.win<.48)return s;
  if(gate.rooms[q.phase+1]!=null)s.chamber=chamber(s,q.k,q.phase+1);
  else{s.secured[q.k]=true;s.opened[q.k]=s.time;s.chamber=null}
  return s;
 }
 if(q.delay>0){q.delay-=dt;return s}
 const lift=type===1||type===5,oldPower=q.power;
 const near=(a,g)=>Math.abs(a.x-g.x)<=18;
 if(lift){
  const down=pilot.ground&&near(pilot,roomGoal(q,i));
  const aboard=near(rider,roomGoal(q,j))&&rider.ground&&q.stages[rider.on]?.kind==='car';
  q.power=clamp(q.power+(down&&aboard?1:-1)*dt*(type===1?.9:.64),0,1);
  if(aboard)rider.step=1;
  if(q.power===1&&aboard&&down){pilot.done=rider.done=true}
 }
 for(const b of q.stages)if(b.kind==='fragile'&&b.hit&&q.age-b.hit>3)b.hit=0;
 for(let who=0;who<2;who++){
  const a=q.actors[who],u=inputs[roles[who]]||{},g=roomGoal(q,who);
  if(a.done)continue;
  const dir=u.dir===1||u.dir===-1?u.dir:0;
  if(a.ground&&a.on>=0)a.y+=roomFloor(q,q.stages[a.on])-roomFloor({power:oldPower},q.stages[a.on]);
  const ice=type===3&&a.ground,accel=(ice?(dir?380:160):dir?1040:1600)*dt;
  a.vx+=clamp(dir*112-a.vx,-accel,accel);
  const prev=a.x;
  a.x=clamp(a.x+a.vx*dt,12,388);
  if(type!==6){
   if((who===i)!==q.flip)a.x=Math.min(192,a.x);else a.x=Math.max(208,a.x);
  }
  if(type===0&&who===i&&a.ground){
   const sign=q.flip?-1:1;
   if((q.box-prev)*sign>=15&&(q.box-a.x)*sign<=19&&dir===sign){
    q.box+=sign*Math.min(79*dt,Math.abs(g.x-q.box));a.x=q.box-sign*18;
   }
   if((a.x-q.box)*sign>0)a.x=q.box-sign*18;
   if(Math.abs(q.box-g.x)<1){a.done=true;q.power=1}
  }
  if(a.ask&&a.ground){a.vy=-284;a.ground=false;a.on=-1}
  a.ask=false;
  const old=a.y;
  if(type===7&&a.vy<0&&a.vy>=-284&&Math.abs(a.x-(a.step?q.goals[who][0].x:g.x))<52&&g.y<a.y-42)a.vy=-373;
  a.vy+=640*dt;a.y+=a.vy*dt;a.ground=false;a.on=-1;
  for(let k=0;k<q.stages.length;k++){
   const b=q.stages[k],h=roomFloor(q,b);
   if((type===2&&a.step>=2&&b.y<209)||(type===0&&!q.power&&b.y===117))continue;
   if(b.owner>=0&&b.owner!==who||b.hit&&q.age-b.hit>1.18)continue;
   if(b.kind==='car'&&who!==j)continue;
   if(a.vy>=0&&Math.abs(a.x-b.x)<=b.w/2+5&&old<=h+.01&&a.y>=h){
    if(b.kind==='fragile'&&!b.hit)b.hit=q.age;
    if(a.vy>75)a.landed=q.age;
    a.ground=true;a.y=h;a.on=k;a.vy=0;
    if(b.kind==='car'||h<209)break;
   }
  }
  if(a.y>260)return retry();
  if(lift)continue;
  if(type===0&&who===i)continue;
  if(type===2&&who===i){q.power=a.ground&&near(a,g)?1:0;continue}
  if(type===2&&who===j&&a.step===1&&!q.power)continue;
  if(a.ground&&a.y>205&&a.step>0&&g.y<160)a.step=0;
  if(a.ground&&near(a,g)&&Math.abs(a.y-g.y)<2){
   a.step++;
   if(a.step===q.goals[who].length)a.done=true;
   if(type===2&&a.done)pilot.done=true;
  }
  if(type===9&&a.done&&!q.armed){q.armed=true;q.clock=4.5-(s.level%50)*.025}
  if(type===8&&a.step>0)q.armed=true;
 }
 if(type===8&&q.armed){
  q.clock+=dt;
  if(q.actors.some(a=>!a.done&&a.y>264-q.clock*17))return retry();
 }
 if(type===9&&q.armed&&!q.actors.every(a=>a.done)){
  q.clock-=dt;
  if(q.clock<=0){s.chamber=chamber(s,q.k,q.phase);return s}
 }
 if(q.actors.every(a=>a.done))q.win=s.time;
 return s;
}

function course(level){
 if(courses.has(level))return courses.get(level);
 // Each symbol is one stretch of the route. Introduce roles separately before combining them.
 const lessons=['','UH','SCU','UBU','LDU','URSU','TCHU','LJUU','WBLS','SCUHD',
 'BTUJS','DSWLC','HLSTH','UJBWC','TDSULH','WHCLJB','BSUTDC','JWLHSB','DCTJBLS','HSBDWJH'];
 const d=Math.sqrt((level-1)/499),r=rng(Math.imul(level,796237)+78);
 const world=Math.floor((level-1)/50),number=(level-1)%50+1,challenge=level%10===0;
 const n=level<=20?lessons[level-1].length:8+Math.floor((level-21)*22/479);
 let route=lessons[level-1]||'';
 const rooms=new Map();
 if(level>20){
  const pool=shuffle([...['HDCRBJ','JBRDHC','CRDHJB','BDJHRC','DHCBJR'][world%5]],r);
  const terrain=['USLTW','LSUWT','WULTS','UTLSW','SLWTU','LLUST','WSLTU','SSWUT','TSULW','TTLSW'][world];
  let at=0;
  for(let j=0;j<n;j++){
   const options=terrain.replaceAll(route.at(-1)||' ','');
   route+=j%3===level%3||j===n-1?pool[at++%pool.length]:options[Math.floor(r()*options.length)];
  }
 }
 if(level>=3&&![5,7,9,13,16,19].includes(level)){
  const slots=level<=20?[level===4||level===5||level===8?n-1:0]:
    [...route].map((c,i)=>'HBRDJC'.includes(c)?i:-1).filter(j=>j>=0);
  const count=level<=20?1:Math.min(slots.length,1+Math.floor(level/120));
  for(let k=0;k<count;k++){
   const j=slots[Math.floor((k+.5)*slots.length/count)];
   const cycle=[world,(world+9)%10,world,(world+1)%10,world,(world+2)%10,world,(world+3)%10,world,world];
   const chain=[k===0?cycle[(number-1)%10]:(level+3*k)%10];
   if(k===0&&challenge)chain.push(world?Math.floor(number/10-1)%world:1);
   if(k===0&&number===50)chain.push((world+2)%10);
   rooms.set(j,chain);
   route=route.slice(0,j)+'Q'+route.slice(j+1);
  }
 }
 const mode=(level-1)%10,moon=level===8||level>20&&level%9===0;
 const title=worlds[world]+' · '+(challenge?'★ ':'')+number;
 const ground=[{x:0,y:210,w:133}],plates=[],gates=[],traps=[];
 let owner=level%2;
 if(level===1){
  ground.push({x:158,y:210,w:122},{x:310,y:210,w:90});
  plates.push({index:0,x:92,owner:0},{index:1,x:235,owner:1});gates.push({index:1,k:1});
 }
 for(let index=0;index<route.length;index++){
  const g=ground[index],c=route[index],last=index===route.length-1;
  g.kind=c;
  if(c==='S')g.spring=true;
  if(c==='T')g.beam=true;
  if(c==='W')g.warp=true;
  if(c==='L'&&(!index||route[index-1]==='B'))g.beam=true;
  if(c==='L'&&index&&route[index-1]!=='B'){g.amp=7+Math.floor(6*d);g.phase=r()*6}
  const hold=c==='H'||c==='B';
  if(c==='Q')gates.push({index,rooms:rooms.get(index)});
  else if(hold){
   plates.push({index,x:g.x+Math.round(.42*g.w),owner,hold:true});
   gates.push({index,hold:true,owner,k:plates.length-1,bridge:c==='B'});owner=1-owner;
  }else if(c==='D'||c==='C'){
   for(let i=0;i<2;i++)plates.push({index,x:g.x+(i?g.w-35:32),owner:(owner+i)%2,gem:c==='C',dual:c==='D'});
   gates.push({index,k:plates.length-1,dual:c==='D'});
  }else if(c==='R'||c==='J')gates.push({index,meet:c==='R',jump:c==='J'});
  const gap=c==='B'?148+Math.round(30*d):g.spring?85+Math.floor(r()*14):Math.floor((moon?55:23)+d*18+r()*10);
  let y=clamp(g.y+Math.round(r()*44-24),125,210);
  if(c==='U')y=g.y<150?g.y+29:g.y-27;
  if(c==='B')y=g.y;
  if(g.spring)y=Math.max(151,g.y-18);
  if(moon)y=Math.max(151,y);
  const x=g.x+g.w+gap,w=last?104:'CD'.includes(route[index+1])?126:Math.round(117-34*d+r()*10);
  ground.push({x,y,w});
  if(level>=6&&!hold&&!g.spring&&!g.warp&&r()<.2+d*.62)traps.push({x:x-gap/2,y:Math.max(g.y,y)+4,moving:level>35&&r()<d});
 }
 // Spread the extra distance over the approaches without changing jump distances.
 if(level>1){
  const target=level<=20?500+(level-2)*66:1720+(level-21)*9;
  const extra=Math.max(0,target-ground.at(-1).x-ground.at(-1).w);
  const shift=j=>Math.round(extra*j/route.length);
  for(const trap of traps)trap.x+=shift(ground.findIndex(g=>g.x>trap.x));
  for(const b of plates)b.x+=shift(b.index)+(b.x-ground[b.index].x>ground[b.index].w*.5?shift(b.index+1)-shift(b.index):0);
  ground.forEach((g,j)=>{g.x+=shift(j);if(j<route.length)g.w+=shift(j+1)-shift(j)});
 }
 const end=ground.at(-1),exit=end.x+end.w-22;
 const map={route,ground,traps,plates,exit,gates,moon,mode,title,width:end.x+end.w,world,challenge,number};
 if(courses.size>5)courses.delete(courses.keys().next().value);
 courses.set(level,map);return map;
}
function platforms(level,t=0){return course(level).ground.map(g=>g.amp?{...g,y:g.y+g.amp*Math.sin(t*2.15+g.phase)}:g)}
function spikeY(trap,t){return trap.y-(trap.moving?7+7*Math.sin(t*3+trap.x):0)}
function spawn(g,i){return {x:g.x+(g.x?g.w*.36:30+i*28),y:g.y-14,vx:0,vy:0,ground:true,tile:0,checkpoint:0,falls:0,coyote:0,jumpBuffer:0}}
function platformState(base){
 const level=clamp(Math.floor(Number(base.level)||1),1,PLATFORM_MAX),map=course(level);
 return {...base,level,platformV:6,chamber:null,secured:map.gates.map(()=>false),closing:map.gates.map(()=>-1),opened:map.gates.map(()=>-1),picked:map.plates.map(()=>-1),players:[0,1].map(i=>spawn(map.ground[0],i)),time:0,lit:map.plates.map(()=>false),switchE:false,switchA:false};
}
function platformJump(p){p.vy=-284;p.ground=false;p.coyote=0;p.jumpBuffer=0}
const GATE_DURATION=.53;
function gateProgress(s,k){
 if(s.opened[k]<0)return s.closing[k]<0?0:clamp((s.closing[k]-s.time)/.32,0,1);
 const t=clamp((s.time-s.opened[k]-.08)/(GATE_DURATION-.08),0,1);
 return t*t*(3-2*t);
}
function lockedTile(s,player){
 const m=course(s.level);
 return m.gates.find((g,k)=>s.opened[k]<0||gateProgress(s,k)<1||g.hold&&!s.secured[k]&&player===g.owner)?.index??-1;
}
function beamOn(t,j){return (t+j*.37)%3.4<1.6}
function warpPlayer(p,target,j,time){
 p.warpX=p.x;p.warpY=p.y;p.x=target.x+target.w*.34;p.y=target.y-14;p.tile=j;p.vx=0;p.warped=time;
}
function platformStep(s,inputs,dt){
 if(s.chamber)return roomTick(s,inputs,dt);
 const map=course(s.level),old=platforms(s.level,s.time);s.time+=dt;
 const ground=platforms(s.level,s.time),last=ground.length-1;
 for(let i=0;i<2;i++){
  const p=s.players[i],input=inputs[roles[i]]||{},dir=input.dir===1||input.dir===-1?input.dir:0;
  if(p.finished)continue;
  if(p.ground)p.y+=ground[p.tile].y-old[p.tile].y;
  if(!p.ground&&p.vy<0&&dir===0&&map.gates.some((b,k)=>b.jump&&b.index===p.tile&&!s.secured[k]))p.syncJump=true;
  if(p.syncJump)p.vx=0;
  if(input.gemJump&&p.vy<0)p.gemJump=true;
  const oldY=p.y,accel=(dir?1100:1550)*dt;
  if(!p.syncJump)p.vx+=clamp(dir*120-p.vx,-accel,accel);p.x=clamp(p.x+p.vx*dt,8,map.width-8);
  const stop=lockedTile(s,i),gate=ground[stop],closed=!!gate;
  const span=map.gates.findIndex(b=>b.bridge&&p.x>=ground[b.index].x+ground[b.index].w&&p.x<ground[b.index+1].x);
  const bank=span>=0?map.gates[span].index:-1;
  if(closed&&p.x>gate.x+gate.w-8&&p.x-p.vx*dt<=gate.x+gate.w-8+.001){p.x=gate.x+gate.w-8;p.vx=0}
  p.coyote=p.ground?.09:Math.max(0,p.coyote-dt);p.jumpBuffer=Math.max(0,p.jumpBuffer-dt);
  if(input.held===false&&p.vy<-150&&!p.boost)p.vy=-150;
  const from=ground[p.tile];
  if(p.ground&&from.spring&&lockedTile(s)!==p.tile&&dir===1&&p.x>=from.x+from.w-18){
   platformJump(p);p.vy=-370;p.vx=120;p.boost=true;p.bounced=s.time;
  }
  if(from.beam&&beamOn(s.time,p.tile)&&p.x>=from.x+from.w-26&&p.x<from.x+from.w-18&&p.vx>0){
   p.x=from.x+from.w-26;p.vx=0;
  }
  p.vy+=(map.moon?435:640)*dt;p.y+=p.vy*dt;p.ground=false;
  if(span>=0&&p.x<=ground[bank].x+ground[bank].w+(ground[bank+1].x-ground[bank].x-ground[bank].w)*gateProgress(s,span)&&p.vy>=0&&oldY+14<=ground[bank].y+1&&p.y+14>=ground[bank].y){
   p.tile=bank;p.y=ground[bank].y-14;p.vy=0;p.ground=true;
  }
  map.plates.forEach((b,k)=>{
   if(!s.lit[k]&&b.gem&&b.owner===i&&Math.abs(p.x-b.x)<=18&&Math.abs(p.y+6-(ground[b.index].y-43))<16){s.lit[k]=true;s.picked[k]=s.time}
  });
  for(let j=0;j<ground.length;j++){
   const g=ground[j];
   if(p.vy>=0&&p.x+6>g.x&&p.x-6<g.x+g.w&&oldY+14<=Math.max(old[j].y,g.y)+1&&p.y+14>=g.y){
    if(!p.ground&&p.vy>75)p.landed=s.time;
    p.y=g.y-14;p.vy=0;p.ground=true;p.boost=false;p.gemJump=false;p.syncJump=false;p.tile=j;
    map.plates.forEach((plate,k)=>{
     if(!plate.hold&&!plate.dual&&!plate.gem&&!s.lit[k]&&plate.owner===i&&plate.index===j&&Math.abs(p.x-plate.x)<=14){s.lit[k]=true;s.picked[k]=s.time}
    });
    const first=map.plates.find((b,k)=>b.owner===i&&!s.lit[k]);
    if(j%3===0&&(!first||j<=first.index))p.checkpoint=j;
    if(g.warp&&dir>0&&p.x>=g.x+g.w-18&&(!closed||j<lockedTile(s))){
     warpPlayer(p,ground[j+1],j+1,s.time);break;
    }
    if(j===last&&!closed&&Math.abs(p.x-map.exit)<=14){p.finished=true;p.arrived=s.time;p.x=map.exit+(i?5:-5);p.vx=0}
    else if(p.jumpBuffer>0)platformJump(p);
    break;
   }
  }
  if(p.y>246||map.traps.some(h=>Math.abs(p.x-h.x)<10&&p.y+14>spikeY(h,s.time)-9&&p.y<spikeY(h,s.time)+5)){
   const j=p.checkpoint;s.players[i]={...spawn(ground[j],i),tile:j,checkpoint:j,falls:p.falls+1,reborn:s.time,fallX:p.x,fallY:Math.min(230,p.y)};lose(s);
   if(s.over)return s;
  }
 }
 for(let k=0;k<map.gates.length;k++){
  const g=map.gates[k];
  if(s.secured[k])continue;
  const onTile=p=>p.ground&&p.tile===g.index;
  const press=j=>{
   const b=map.plates[j],p=s.players[b.owner],down=onTile(p)&&Math.abs(p.x-b.x)<=14;
   if(down&&!s.lit[j])s.picked[j]=s.time;
   return s.lit[j]=down;
  };
  if(g.rooms){
   if(!s.chamber&&s.players.every(onTile)){
    s.chamber=chamber(s,k);
    for(const p of s.players){p.vx=0;p.jumpBuffer=0}
   }
   continue;
  }
  if(g.hold){
   const runner=s.players[1-g.owner];
   if(runner.ground&&runner.tile>g.index){
    s.secured[k]=true;s.lit[g.k]=true;s.opened[k]=s.time-GATE_DURATION-.01;continue;
   }
   if(press(g.k)){
    if(s.opened[k]<0)s.opened[k]=s.time;
   }else if(s.opened[k]>=0){
    // Close behind a committed jump. A bridge retracts from the far bank.
    s.closing[k]=s.time+.32*gateProgress(s,k);s.opened[k]=-1;
   }
   continue;
  }
  if(g.dual){press(g.k-1);press(g.k)}
  const ready=g.jump?s.players.every(p=>p.tile===g.index&&!p.ground&&p.y<ground[g.index].y-22):
   g.meet?s.players.every(onTile):s.lit[g.k-1]&&s.lit[g.k];
  if(ready){s.opened[k]=s.time;s.secured[k]=true}
 }
 for(let i=0;i<2;i++)s[i?'switchA':'switchE']=map.plates.every((b,k)=>b.owner!==i||s.lit[k]);
 if(s.players.every(p=>p.finished&&s.time-p.arrived>=.56)){
  if(s.level===PLATFORM_MAX){s.won=s.over=true;return s}
  return {...initial(s.id,s.level+1),seqE:s.seqE,seqA:s.seqA};
 }
 return s;
}
function platformBot(s,i){
 if(s.chamber)return roomBot(s,i);
 const p=s.players[i],map=course(s.level),j=p.tile,g=map.ground[j],next=map.ground[j+1];
 const stage=map.gates.findIndex(b=>b.index===j),task=map.gates[stage];
 const plate=map.plates.find((b,k)=>b.owner===i&&b.index===j&&(!s.lit[k]||((b.hold||b.dual)&&!s.secured[stage])));
 const seq=i?s.seqA:s.seqE,walk=x=>Math.abs(x-p.x)<3?0:Math.sign(x-p.x);
 if(p.finished)return {dir:0};
 if(!p.ground&&(p.gemJump||task?.jump&&p.syncJump))return {dir:0,held:true};
 if(!p.ground)return {dir:plate?walk(plate.x):next?walk(next.x+next.w*.34):0,held:true};
 if(plate?.gem&&Math.abs(p.x-plate.x)<4)return {gemJump:true,dir:0,held:true,seq:seq+1,action:'jump',actionLevel:s.level};
 if(plate)return {dir:walk(plate.x)};
 if(!next)return {dir:walk(map.exit)};
 // Wait on stable ground, close enough to stay visible but clear of the partner's landing.
 const partner=s.players[1-i];
 if(task?.jump&&!s.secured[stage]&&partner.tile===j&&(!partner.ground&&partner.vy<0||s.practicePilot==null&&i===0))return {dir:0,held:true,seq:seq+1,action:'jump',actionLevel:s.level};
 if(j===lockedTile(s,i))return {dir:walk(g.x+g.w-(i?23:41))};
 if(!partner.finished&&j>partner.tile+1&&!g.spring&&!g.warp&&!g.beam)return {dir:walk(g.x+g.w*.55)};
 if(task?.bridge||g.spring||g.warp)return {dir:1};
 if(g.beam&&p.x>=g.x+g.w-32&&beamOn(s.time,j))return {dir:0};
 if(p.x>=g.x+g.w-18)return {dir:1,held:true,seq:seq+1,action:'jump',actionLevel:s.level};
 return {dir:1};
}

function step(s,inputs={},dt=1/30){
 if(s.over)return s;for(const role of roles)s=applyAction(s,role,inputs[role]);if(s.over)return s;
 if(s.id===ids[0])return stepBricks(s,inputs,dt);
 if(s.id===ids[3])return platformStep(s,inputs,dt);
 return s;
}
return {worlds,puzzles,roomGoal,roomFloor,ids,roles,initial,step,maze,MAZE_MAX,mazeRoute,mazeFeatureOpen,mazeCanEnter,arrows,arrowOwner,arrowBoard,ARROW_MAX,platforms,course,lockedTile,gateProgress,beamOn,spikeY,platformBot,PLATFORM_MAX,applyAction,brickPhysics,brickRect,paddleRect,predictBricks,brickMap,brickBoosters,botInput,newBrickMatch,powerNames};
});
