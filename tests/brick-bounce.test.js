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
   const b=s.ball;assert(Number.isFinite(b.x+b.y+b.vx+b.vy));assert(b.x>=7-.001&&b.x<=393+.001);assert(Math.hypot(b.vx,b.vy)<=380.01);assert(s.lives>=0&&s.lives<=3);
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
test('six distinct maps are repeatable, have valid destructible objects and propulsors',()=>{
 const seen=new Set();
 for(let level=1;level<=6;level++){
  const s=E.initial(E.ids[0],level),m=E.brickMap(s);seen.add(m.name);assert.equal(s.bricks.length,m.objects.length);assert(m.boosters.length>=2);
  assert(m.objects.every(o=>o.x>=7&&o.x+o.w<=393&&o.y>=70&&o.y+o.h<=176));
  assert(m.boosters.every(z=>z.x-z.r>=0&&z.x+z.r<=400&&z.y-z.r>31&&z.y+z.r<209));
  assert.deepEqual(E.brickMap(E.initial(E.ids[0],level+6)),m);
 }
 assert.equal(seen.size,6);
});
test('reinforced object cracks on first contact then breaks; crystal and sphere grant bonuses',()=>{
 for(const [kind,points] of [[4,5],[6,25],[7,15]]){
  const s=E.initial(E.ids[0],3),m=E.brickMap(s),i=s.bricks.indexOf(kind);assert(i>=0);
  s.bricks=s.bricks.map((_,j)=>j===i?kind:j===(i+1)%s.bricks.length?1:0);
  const o=m.objects[i];s.ball={x:o.x+o.w/2,y:o.y-9,vx:0,vy:130};
  E.step(s,{},.025);assert.equal(s.score,points);assert.equal(s.bricks[i],kind===4?5:0);assert(s.ball.vy<0);
  if(kind===4){s.ball={x:o.x+o.w/2,y:o.y-9,vx:0,vy:130};E.step(s,{},.025);assert.equal(s.bricks[i],0);assert.equal(s.score,25)}
 }
});
test('turbo triggers only once on entry, keeps direction, accelerates and expires',()=>{
 const s=E.initial(E.ids[0]);s.ball={x:20,y:95,vx:0,vy:140};
 E.step(s,{},.1);assert.equal(s.boostEvent,1);assert(s.ball.vy>140);assert.equal(s.ball.vx,0);
 const start=s.boostEvent;E.step(s,{},.09);assert.equal(s.boostEvent,start);assert(s.boostTime>0);
 // Move clear of the zone; ticking down does not repeatedly add speed.
 s.ball={x:30,y:55,vx:180,vy:0};for(let i=0;i<80;i++)E.step(s,{},1/60);
 assert.equal(s.boostTime,0);
});
test('legacy saved room retains the original geometry and can advance to new maps',()=>{
 const s=E.initial(E.ids[0],2);delete s.mapV;s.bricks=Array(18).fill(1);assert.equal(E.brickMap(s).name,'Classica');assert.equal(E.brickMap(s).boosters.length,0);assert.equal(E.brickRect(0,s).x,43);
});
test('bot follows projected impacts with limited movement and plays for either player',()=>{
 for(const i of [0,1]){
  let s=E.initial(E.ids[0],1),brain={};s.ball={x:310,y:i===0?62:178,vx:-10,vy:i===0?-140:140};
  const inp=E.botInput(s,i,brain,1/60);assert(inp.target>200&&inp.target<211);
  for(let tick=0;tick<600;tick++){const bot=E.botInput(s,i,brain,1/60);s=E.step(s,{[E.roles[i]]:bot,[E.roles[1-i]]:{target:s.ball.x}},1/60);if(s.over)break}
  assert(s.score>0);assert(Number.isFinite(s.ball.x));
 }
});
test('practice UI starts offline, switches maps, draws frames, restarts and returns to co-op without touching Firebase',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 let frame=null,steps=0,dbAccess=0;
 const gradient={addColorStop(){}},ctx=new Proxy({}, {get:(o,k)=>k in o?o[k]:String(k).includes('Gradient')?()=>gradient:()=>{}});
 class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.events={};this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.style={setProperty(){}};this.classList={toggle(){},contains(){return false}}}
  append(...els){for(const e of els){e.parentElement=this;this.children.push(e)}}
  insertBefore(el,anchor){el.parentElement=this;this.children.splice(this.children.indexOf(anchor),0,el)}
  replaceChildren(...els){this.children=[];this.append(...els)}
  setAttribute(){}
  addEventListener(type,fn){this.events[type]=fn}
  getContext(){return ctx}
  getBoundingClientRect(){return {left:0,top:0,width:400,height:240}}
  setPointerCapture(){} hasPointerCapture(){return true}
  emit(k,event={}){this.events[k]?.(event)}
 }
 const root=new Element('root'),document={createElement:t=>new Element(t),documentElement:{dataset:{}},body:new Element('body')};
 const window={EmmaCoopEngine:{...E,step(...args){steps++;return E.step(...args)}},LoveAuth:{role:'Andrea',get db(){dbAccess++;throw Error('offline')}},addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false})};
 const sandbox={window,document,navigator:{onLine:false},setInterval:()=>1,clearInterval(){},requestAnimationFrame:fn=>{frame=fn;return 1},cancelAnimationFrame(){},performance:{now:()=>0},Date,Math,Number,JSON};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-coop.js'),'utf8'),sandbox);
 const mounted=window.EmmaCoop.mount(root,{id:E.ids[0],title:'Brick Bounce'});
 const find=(cls,el=root)=>el.className?.split(' ').includes(cls)?el:el.children.map(e=>find(cls,e)).find(Boolean);
 let time=0;function advance(n=1){while(n--)frame(time+=1000/60)}
 advance(2);const btn=find('brick-practice-btn'),select=find('brick-practice-select'),status=find('coop-status');assert.equal(btn.textContent,'Gioca con il bot');assert(select.hidden);
 btn.emit('click');advance(30);assert(steps>0);assert.match(status.textContent,/Allenamento con il bot/);assert.match(find('coop-record').textContent,/non modifica il record/);assert(!select.hidden);
 for(let i=1;i<=6;i++){select.value=String(i);select.emit('change');advance(2);assert.match(find('brick-map-name').textContent,new RegExp(E.brickMap(E.initial(E.ids[0],i)).name))}
 find('coop-field').emit('pointerdown',{clientX:240,clientY:120,pointerId:1,type:'pointerdown'});
 advance(30);assert.equal(dbAccess,0);
 btn.emit('click');advance(2);assert.equal(btn.textContent,'Gioca con il bot');assert.equal(status.textContent,'Per giocare dovete entrare entrambi.');assert(select.hidden);assert.equal(dbAccess,0);mounted.destroy();
});
