/* Emma Co-op: pure shared game rules. No network or DOM dependencies. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EmmaCoopEngine=api})(typeof globalThis==='object'?globalThis:this,()=>{
'use strict';
const roles=['Emma','Andrea'], ids=['rimbalzo-duo','labirinto-duo','frecce-duo','doppio-salto'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296};
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
function maze(level){
 const n=Math.min(15,7+2*Math.floor((level-1)/2)),cells=Array(n*n).fill(1),r=rng(level*6947+19),stack=[n+1];cells[n+1]=0;
 while(stack.length){const p=stack.at(-1),x=p%n,y=Math.floor(p/n),next=shuffle(dirs.slice(),r).map(([dx,dy])=>({x:x+2*dx,y:y+2*dy,mid:p+dx+dy*n})).filter(q=>q.x>0&&q.y>0&&q.x<n-1&&q.y<n-1&&cells[q.y*n+q.x]===1);
  if(!next.length){stack.pop();continue}const q=next[0],j=q.y*n+q.x;cells[q.mid]=cells[j]=0;stack.push(j);
 }
 return {n,cells,pos:n+1,goal:(n-2)*n+n-2};
}
function arrows(level){
 const n=Math.min(9,4+Math.floor((level-1)/2)),r=rng(level*9571+33),remaining=Array(n*n).fill(true),cells=Array(n*n).fill(0);
 function clear(i,d){const [dx,dy]=dirs[d];for(let x=i%n+dx,y=Math.floor(i/n)+dy;x>=0&&y>=0&&x<n&&y<n;x+=dx,y+=dy)if(remaining[y*n+x])return false;return true}
 for(let k=0;k<cells.length;k++){const options=[];remaining.forEach((v,i)=>{if(v)dirs.forEach((_,d)=>{if(clear(i,d))options.push({i,d})})});const {i,d}=options[Math.floor(r()*options.length)];cells[i]=1+d+4*(k%2);remaining[i]=false}
 return {n,cells};
}
function brickWave(level){return Array.from({length:18},(_,i)=>1+((i+level)%3))}
function initial(id,level=1){
 const base={id,level,score:0,lives:3,over:false,won:false,seqE:0,seqA:0};
 if(id===ids[0]){const speed=Math.min(1.45,1+(level-1)*.025);return {...base,ball:{x:200,y:65,vx:76*speed,vy:-94*speed},paddles:[200,200],bricks:brickWave(level)}};
 if(id===ids[1])return {...base,...maze(level)};
 if(id===ids[2])return {...base,...arrows(level)};
 if(id===ids[3])return {...base,players:[{x:30,y:196,vy:0,ground:true},{x:58,y:196,vy:0,ground:true}],switchE:false,switchA:false};
 throw Error('Gioco non valido');
}
function next(s){return {...initial(s.id,s.level+1),score:s.score+100,lives:s.lives,seqE:s.seqE,seqA:s.seqA}}
function lose(s){s.lives--;if(s.lives<=0)s.over=true;return s}
function applyAction(s,role,input){
 if(!input||s.over)return s;const key=role==='Emma'?'seqE':'seqA',seq=Number(input.seq)||0;if(seq<=s[key])return s;s[key]=seq;if(input.action===null||input.action===undefined)return s;
 if(s.id===ids[1]){const d=Number(input.action);if(![-1,1].includes(d))return s;const n=s.n,x=s.pos%n,y=Math.floor(s.pos/n),nx=x+(role==='Emma'?d:0),ny=y+(role==='Andrea'?d:0),p=ny*n+nx;if(nx>=0&&ny>=0&&nx<n&&ny<n&&!s.cells[p]){s.pos=p;s.score++;if(p===s.goal)return next(s)}}
 if(s.id===ids[2]){const i=Number(input.action);if(!Number.isInteger(i)||i<0||i>=s.cells.length)return s;const v=s.cells[i];if(!v||Math.floor((v-1)/4)!==roles.indexOf(role))return s;const[dx,dy]=dirs[(v-1)%4];for(let x=i%s.n+dx,y=Math.floor(i/s.n)+dy;x>=0&&y>=0&&x<s.n&&y<s.n;x+=dx,y+=dy)if(s.cells[y*s.n+x]){lose(s);return s}s.cells[i]=0;s.score+=10;if(s.cells.every(v=>!v))return next(s)}
 if(s.id===ids[3]&&input.action==='jump'){const p=s.players[roles.indexOf(role)];if(p.ground||p.coyote>0){p.vy=-255;p.ground=false;p.coyote=0;p.jumpBuffer=0}else p.jumpBuffer=.12}
 return s;
}
function platforms(level){const d=Math.min(14,(level-1)*3);return [{x:0,y:210,w:133-d},{x:158+d/2,y:210,w:122-d/2},{x:310,y:210,w:90},{x:166,y:166,w:46},{x:243,y:139,w:40}]}
function step(s,inputs={},dt=1/30){
 if(s.over)return s;for(const role of roles)s=applyAction(s,role,inputs[role]);if(s.over)return s;
 if(s.id===ids[0]){
  for(let i=0;i<2;i++){const target=Number(inputs[roles[i]]?.target);if(Number.isFinite(target))s.paddles[i]=clamp(target,38,362)}
  const b=s.ball,oldY=b.y,oldX=b.x;b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.x<7||b.x>393){b.x=clamp(b.x,7,393);b.vx*=-1}
  for(let i=0;i<2;i++){const y=i===0?18:222;if((i===0?b.vy<0&&oldY>=y+7&&b.y<=y+7:b.vy>0&&oldY<=y-7&&b.y>=y-7)&&Math.abs(b.x-s.paddles[i])<=45){b.y=i===0?y+7:y-7;b.vy=(i===0?1:-1)*Math.min(190,Math.abs(b.vy)*1.025);b.vx=clamp((b.x-s.paddles[i])*2.5,-150,150)||42;s.score++}}
  for(let i=0;i<s.bricks.length;i++){if(!s.bricks[i])continue;const x=43+(i%6)*53,y=86+Math.floor(i/6)*20;if(b.x+7>=x&&b.x-7<=x+46&&b.y+7>=y&&b.y-7<=y+14){s.bricks[i]=0;if(oldX+7<=x||oldX-7>=x+46){b.vx*=-1;b.x=oldX}else{b.vy*=-1;b.y=oldY}s.score+=10;break}}
  if(s.bricks.every(v=>!v))return next(s);
  if(b.y<0||b.y>240){lose(s);s.ball={x:200,y:65,vx:76,vy:94}}
 }
 if(s.id===ids[3]){
  const ground=platforms(s.level);
  for(let i=0;i<2;i++){const p=s.players[i],raw=inputs[roles[i]]?.dir,dir=raw===-1?-1:raw===1?1:0,oldY=p.y;p.x=clamp(p.x+dir*110*dt,8,392);if(!(s.switchE&&s.switchA))p.x=Math.min(p.x,298);
   p.coyote=p.ground?.09:Math.max(0,(p.coyote||0)-dt);p.jumpBuffer=Math.max(0,(p.jumpBuffer||0)-dt);p.vy+=620*dt;p.y+=p.vy*dt;p.ground=false;
   for(const g of ground){if(p.vy>=0&&p.x+7>g.x&&p.x-7<g.x+g.w&&oldY+14<=g.y+1&&p.y+14>=g.y){p.y=g.y-14;p.vy=0;p.ground=true;if(p.jumpBuffer>0){p.vy=-255;p.ground=false;p.coyote=0;p.jumpBuffer=0}break}}
   if(i===0&&Math.abs(p.x-92)<13&&p.ground)s.switchE=true;
   if(i===1&&Math.abs(p.x-235)<13&&p.ground)s.switchA=true;
   if(p.y>260){lose(s);s.players=initial(s.id,s.level).players;s.switchE=s.switchA=false;return s}
  }
  if(s.switchE&&s.switchA&&s.players.every(p=>p.x>360&&p.ground))return next(s);
 }
 return s;
}
return {ids,roles,initial,step,maze,arrows,platforms,applyAction};
});
