const test=require('node:test'),assert=require('node:assert/strict'),E=require('../js/emma-coop-engine.js');
const make=(ball,bricks=[])=>{const s=E.initial(E.ids[0]);s.ball={...ball};s.bricks=s.bricks.map((v,i)=>bricks.includes(i)||i===17?1:0);return s};
const close=(a,b,tol=.03)=>assert(Math.abs(a-b)<tol,`${a} vs ${b}`);
test('wall reflection retains speed and travels remaining time after impact',()=>{
 const s=make({x:390,y:55,vx:200,vy:0});E.step(s,{},.05);assert(s.ball.vx<0);close(s.ball.x,386);close(Math.hypot(s.ball.vx,s.ball.vy),200);
});
test('flat brick faces reflect only perpendicular component and count once',()=>{
 const s=make({x:65,y:65,vx:30,vy:200},[0]);E.step(s,{},.1);assert(s.ball.vy<0&&s.ball.vx>0);close(s.ball.vx/30,Math.abs(s.ball.vy)/200);assert.equal(s.score,10);assert.equal(s.bricks[0],0);
 const side=make({x:25,y:93,vx:200,vy:0},[0]);E.step(side,{},.1);assert(side.ball.vx<0);close(side.ball.vy,0);assert.equal(side.score,10);
});
test('rounded circle-corner hit reflects along diagonal rather than flipping a random axis',()=>{
 const s=make({x:30,y:73,vx:100,vy:100},[0]);E.step(s,{},.1);assert(s.ball.vx<0&&s.ball.vy<0);close(s.ball.vx,s.ball.vy);assert.equal(s.score,10);
});
test('grazing near a corner without actual contact does not remove a brick',()=>{
 const s=make({x:30,y:79.1,vx:100,vy:0},[0]);E.step(s,{},.09);assert.equal(s.bricks[0],1);assert.equal(s.score,0);
});
test('center and edges of both paddles produce controllable mirrored trajectories',()=>{
 for(const [i,y,vy] of [[0,37,-200],[1,203,200]])for(const offset of [-34,0,34]){
  const s=make({x:200+offset,y,vx:0,vy});E.step(s,{},.07);assert(i===0?s.ball.vy>0:s.ball.vy<0);
  assert(offset===0?Math.abs(s.ball.vx)<20:Math.sign(s.ball.vx)===Math.sign(offset)&&Math.abs(s.ball.vx)>100);assert.equal(s.score,1);assert.equal(s.lives,3);
 }
});
test('fast ball cannot tunnel through thin brick or paddle',()=>{
 const s=make({x:65,y:45,vx:0,vy:1800},[0]);E.step(s,{},.06);assert.equal(s.bricks[0],0);assert(s.ball.vy<0);
 const p=make({x:200,y:50,vx:0,vy:-1800});E.step(p,{},.035);assert(p.ball.vy>0);assert.equal(p.lives,3);
});
test('miss consumes one life only after the whole ball exits, serves on the missed side',()=>{
 const s=make({x:20,y:1,vx:0,vy:-200});E.step(s,{},.02);assert.equal(s.lives,3);E.step(s,{},.03);assert.equal(s.lives,2);assert.equal(s.ball.y,57);assert(s.ball.vy<0);
});
test('guest prediction uses real rebounds without mutating authoritative state',()=>{
 const s=make({x:65,y:65,vx:30,vy:200},[0]),snapshot=structuredClone(s);
 const result=E.predictBricks(s,{},.1);assert.deepEqual(s,snapshot);assert.deepEqual(result,E.step(structuredClone(s),{},.1));
});
test('moving paddle reaches the requested position without teleporting',()=>{
 const s=make({x:200,y:65,vx:0,vy:150});E.step(s,{Emma:{target:362}},1/120);assert(s.paddles[0]>200&&s.paddles[0]<362);for(let i=0;i<20;i++)E.step(s,{Emma:{target:362}},1/120);close(s.paddles[0],362);
});
test('stable simulations with variable inputs and levels over thousands of ticks',()=>{
 for(let level=1;level<=10;level++){
  let s=E.initial(E.ids[0],level);
  for(let i=0;i<1800;i++){
   s=E.step(s,{Emma:{target:s.ball.x},Andrea:{target:s.ball.x}},1/60);
   const b=s.ball;assert(Number.isFinite(b.x+b.y+b.vx+b.vy));assert(b.x>=7-.001&&b.x<=393+.001);assert(Math.hypot(b.vx,b.vy)<=310.01);assert(s.lives>=0&&s.lives<=3);
   if(s.over)break;
  }
  assert(s.score>0);
 }
});
test('simultaneous contacts on the gap between two bricks are deterministic',()=>{
 const s=make({x:92.5,y:65,vx:0,vy:200},[0,1]);E.step(s,{},.1);assert.equal(s.bricks[0],0);assert.equal(s.bricks[1],0);assert.equal(s.score,20);assert(s.ball.vy<0);close(s.ball.vx,0);
});
test('last brick advances level exactly once, preserving lives and score',()=>{
 const s=make({x:330,y:155,vx:0,vy:-200});s.lives=2;const result=E.step(s,{},.1);assert.equal(result.level,2);assert.equal(result.lives,2);assert.equal(result.score,110);assert(result.bricks.every(Boolean));
});
test('nearly horizontal wall rebound cannot remain trapped in a horizontal loop',()=>{
 const s=make({x:390,y:55,vx:200,vy:0});E.step(s,{},.05);assert(s.ball.vy>0);close(Math.hypot(s.ball.vx,s.ball.vy),200);
});
