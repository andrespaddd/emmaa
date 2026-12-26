const test=require('node:test');
const assert=require('node:assert/strict');
const X=require('../js/emma-arcade-extra.js');
test('Cinque giochi: regole base, collisioni, fusioni e soluzioni dei livelli',()=>{
 const m=X.newMemory(1,()=>.3),i=m.cards.findIndex((v,i)=>i>0&&v===m.cards[0]);
 assert.equal(X.memoryMatch(m,0,i),'match');assert.deepEqual(m.matched,[0,i]);assert.equal(X.memoryMatch(m,0,i),'invalid');

 const s=X.newSnake();s.food={x:7,y:7};assert.equal(X.snakeTurn(s,'left'),false);assert.ok(X.snakeStep(s));assert.equal(s.body.length,4);assert.equal(s.score,1);assert.ok(X.snakeTurn(s,'down'));X.snakeStep(s);assert.deepEqual(s.body[0],{x:7,y:8});s.body[0]={x:7,y:13};assert.equal(X.snakeStep(s),false);
 const f=X.newFruit(()=>0);assert.ok(X.fruitDrop(f,160,()=>0));assert.equal(X.fruitDrop(f,160,()=>0),false);for(let n=0;n<100;n++)X.fruitStep(f);assert.ok(X.fruitDrop(f,160,()=>0));for(let n=0;n<100;n++)X.fruitStep(f);assert.equal(f.balls.length,1);assert.equal(f.balls[0].kind,1);assert.ok(f.score>0);
 let seed=341;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
 for(const level of [1,4,10,20]){const c=X.newColors(level,random);assert.equal(X.colorsSolved(c),false);for(const move of c.solution)assert.ok(X.colorsMove(c,...move),'invalid reverse move '+JSON.stringify(move));assert.ok(X.colorsSolved(c));}
});

test('Torre 3D: due assi, tolleranza, taglio, crescita al decimo perfetto e salvataggio',()=>{
 const t=X.newTower(),place=delta=>{const p=t.stack.at(-1);t.pos=p[t.axis]+delta;return X.towerDrop(t)};
 const base=t.stack[0];assert.equal(t.axis,'x');assert.equal(place(4.5).perfect,true);assert.equal(t.streak,1);assert.deepEqual(t.stack.at(-1),base);assert.equal(t.axis,'z');
 const missZ=place(-12);assert.equal(missZ.perfect,false);assert.equal(missZ.fragment.d,12);assert.equal(missZ.fragment.z,base.z-12);assert.equal(t.stack.at(-1).d,108);assert.equal(t.streak,0);assert.equal(t.axis,'x');
 const missX=place(8);assert.equal(missX.fragment.w,8);assert.equal(t.stack.at(-1).w,112);
 const narrow={...t.stack.at(-1)};
 for(let i=1;i<=12;i++){const result=place(i%2?-1.4:2);assert.equal(result.perfect,true);assert.equal(result.grew,i>=10);assert.equal(t.streak,i);assert.equal(t.stack.at(-1).w,narrow.w+Math.max(0,i-9)*3.5);assert.equal(t.stack.at(-1).d,narrow.d+Math.max(0,i-9)*3.5)}
 const before={...t.stack.at(-1)},cutAxis=t.axis,delta=X.towerTolerance(before,cutAxis)+.15,cut=place(delta);
 assert.equal(cut.perfect,false);assert.equal(cut.grew,false);assert.equal(t.streak,0);assert.ok(Math.abs((cutAxis==='z'?cut.fragment.d:cut.fragment.w)-delta)<1e-8);const after={...t.stack.at(-1)};
 assert.equal(place(0).grew,false);assert.deepEqual(t.stack.at(-1),after);assert.equal(t.streak,1);
 const restored=X.restoreTower(JSON.parse(JSON.stringify(t)));assert.equal(restored.score,t.score);assert.deepEqual(restored.stack,t.stack);assert.equal(restored.streak,1);
 const edge=X.towerBounds(t);t.pos=edge.max-.1;t.dir=1;X.towerAdvance(t,16);assert.equal(t.dir,-1);assert.ok(t.pos<=edge.max);
 const moving=X.towerMoving(t),loss=place(500);assert.equal(loss.placed,false);assert.equal(t.ended,true);assert.equal(loss.fragment.w,moving.w);assert.equal(loss.fragment.d,moving.d);assert.equal(t.streak,0);
 const old=X.restoreTower({score:1,stack:[{x:78,w:164},{x:90,w:152}],x:45,dir:1,ended:false});assert.equal(old.score,1);assert.equal(old.stack[0].w,120);assert.ok(old.stack[1].w<120);assert.equal(old.stack[1].d,120);assert.equal(old.format,2);
});

test('Torre: velocità progressiva e panoramica completa anche con molti piani',()=>{
 const t=X.newTower(),initial=X.towerSpeed(t);
 assert.ok(initial<.1);
 let speed=initial;
 for(let i=0;i<100;i++){
  // Alternate small cuts with perfect placements to exercise both axes.
  t.pos=t.stack.at(-1)[t.axis]+(i%8===0?7:0);
  assert.ok(X.towerDrop(t).placed);
  const next=X.towerSpeed(t);assert.ok(next>=speed);assert.ok(next-speed<.004);speed=next;
 }
 assert.ok(speed>initial*2);
 for(const state of [X.newTower(),t]){
  const c=X.towerOverview(state);assert.ok(c.zoom<1);
  state.stack.forEach((p,i)=>{
   for(const x of [p.x,p.x+p.w])for(const z of [p.z,p.z+p.d])for(const y of [i*18,(i+1)*18]){
    const sx=160+((x-c.x)-(z-c.z))*.82*c.zoom,sy=292+((x-c.x+z-c.z)*.42-(y-c.y)*.95)*c.zoom;
    assert.ok(sx>=14&&sx<=306);assert.ok(sy>=151&&sy<=383);
   }
  });
 }
});

test('Torre: collezioni indipendenti, soglie record e blocco modifiche durante una partita',()=>{
 const t=X.newTower();assert.equal(X.towerCanCustomize(t),true);
 assert.deepEqual(X.towerUnlocked('material',11).map(o=>o.id),['classic']);
 assert.deepEqual(X.towerUnlocked('material',12).map(o=>o.id),['classic','wood']);
 assert.deepEqual(X.towerUnlocked('background',8).map(o=>o.id),['emma','lagoon']);
 assert.equal(X.towerUnlocked('material',150).length,6);
 assert.equal(X.towerUnlocked('background',125).length,6);
 t.begun=true;assert.equal(X.towerCanCustomize(t),false);
 assert.equal(X.towerCanCustomize(X.restoreTower(JSON.parse(JSON.stringify(t)))),false);
 t.begun=false;t.ended=true;assert.equal(X.towerCanCustomize(t),false);
});

test('Serpente: continuità del corpo e coda, svolte rapide in coda, inversione vietata',()=>{
 const s=X.newSnake(()=>0),queue=[];
 assert.equal(X.snakeQueueTurn(queue,'right','left'),false);
 assert.equal(X.snakeQueueTurn(queue,'right','up'),true);
 assert.equal(X.snakeQueueTurn(queue,'right','down'),false);
 assert.equal(X.snakeQueueTurn(queue,'right','left'),true);
 assert.deepEqual(queue,['up','left']);
 const start=X.snakeTrace(s,'right',0),end=X.snakeTrace(s,'right',1);
 assert.deepEqual(start,s.body);assert.deepEqual(X.snakeTrace(s,'right',.5)[0],{x:6.5,y:7});
 s.next='right';assert.ok(X.snakeStep(s));assert.deepEqual(end,X.snakeTrace(s,queue.shift(),0));
 s.food={x:7,y:6};const tail=s.body.at(-1),beforeEat=X.snakeTrace(s,'up',1);
 assert.deepEqual(beforeEat.at(-1),tail);s.next='up';assert.ok(X.snakeStep(s));assert.deepEqual(beforeEat,X.snakeTrace(s,queue.shift(),0));assert.equal(s.score,1);
});

test('Serpente: collezioni per record e miscuglio limitato ai frutti sbloccati',()=>{
 const s=X.newSnake();assert.equal(X.snakeCanCustomize(s),true);s.begun=true;assert.equal(X.snakeCanCustomize(s),false);
 assert.deepEqual(X.snakeUnlocked('skin',9).map(o=>o.id),['classic']);
 assert.deepEqual(X.snakeUnlocked('skin',10).map(o=>o.id),['classic','python']);
 assert.deepEqual(X.snakeUnlocked('scene',8).map(o=>o.id),['grass','sand']);
 assert.equal(X.snakeChooseFood('grapes',7), 'apple');
 assert.equal(X.snakeChooseFood('mix',6,()=>.99),'apple');
 assert.equal(X.snakeChooseFood('mix',7,()=>0),'apple');
 assert.equal(X.snakeChooseFood('mix',7,()=>.99),'strawberry');
 assert.equal(X.snakeChooseFood('mix',70,()=>.99),'grapes');
 assert.equal(X.snakeChooseFood('pear',19),'pear');
 assert.equal(X.snakeChooseFood('grapes',Infinity),'grapes');
 assert.equal(X.snakeChooseFood('mix',Infinity,()=>.99),'grapes');
 assert.equal(X.snakeChooseFood('mix',7,()=>.99),'strawberry');
});

test('Fusione dei frutti: fisica 120 Hz, contatti stabili ed evento di fusione unico',()=>{
 const s=X.newFruit(()=>0);
 s.balls=[{kind:0,x:160,y:367,vx:0,vy:0,age:100},{kind:0,x:160,y:341,vx:0,vy:1,age:0}];
 let merges=[];for(let i=0;i<180;i++)X.fruitStep(s,.5,e=>merges.push(e));
 assert.equal(merges.length,1);assert.equal(merges[0].kind,1);assert.equal(merges[0].from.length,2);
 assert.equal(s.balls.length,1);assert.equal(s.score,20);assert.ok(Math.abs(s.balls[0].y+X.fruitBounds[1][3]-380)<.1);
 s.balls.push({kind:2,x:143,y:342,vx:1,vy:2,age:0});
 for(let i=0;i<300;i++)X.fruitStep(s,.5,e=>merges.push(e));
 assert.equal(merges.length,1);assert.equal(s.balls.length,2);
 for(const p of s.balls){assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.angle)&&Number.isFinite(p.spin));}
 assert.ok(!X.fruitContact(...s.balls)||X.fruitContact(...s.balls).overlap<.1);
});

test('Frutti: rotolano durante il movimento e mantengono l’angolo quando sono fermi',()=>{
 const s=X.newFruit(()=>0);
 const p={kind:3,x:100,y:340,vx:4,vy:1,age:0,angle:0,spin:0};s.balls=[p];
 let peak=0;for(let i=0;i<600;i++){X.fruitStep(s,.5);peak=Math.max(peak,Math.abs(p.spin))}
 assert.ok(peak>.02);assert.ok(Math.abs(p.angle)>.1);
 assert.equal(p.spin,0);assert.equal(p.vx,0);
 assert.ok(Math.abs(p.y+X.fruitGeometry(p).bounds[3]-380)<.06);
 const settled=p.angle;for(let i=0;i<240;i++)X.fruitStep(s,.5);
 assert.equal(p.angle,settled);assert.equal(p.spin,0);
 // A new hit wakes a settled fruit and its changed orientation still fits the floor.
 p.vx=-3;for(let i=0;i<120;i++)X.fruitStep(s,.5);
 assert.notEqual(p.angle,settled);
 assert.ok(Math.abs(p.y+X.fruitGeometry(p).bounds[3]-380)<.1);
});

test('Frutti: il contatto segue i limiti delle sagome e non il vecchio cerchio',()=>{
 const lemon={kind:4,x:150,y:100};
 assert.equal(X.fruitContact(lemon,{kind:4,x:150,y:155}),null);
 assert.ok(X.fruitContact(lemon,{kind:4,x:150,y:145}));
 const pineapple={kind:8,x:90,y:100};
 assert.equal(X.fruitContact(pineapple,{kind:8,x:180,y:100}),null);
 assert.ok(X.fruitContact(pineapple,{kind:8,x:170,y:100}));
 // A cherry above a peach must not be supported by its decorative leaf.
 const peach={kind:3,x:150,y:100};
 assert.equal(X.fruitContact(peach,{kind:0,x:150,y:65}),null);
 assert.ok(X.fruitContact(peach,{kind:0,x:150,y:70}));
 // Every illustration rests on its visible bottom, including narrow fruits.
 for(let kind=0;kind<X.fruitBounds.length;kind++){
  const s=X.newFruit(()=>0);
  s.balls=[{kind,x:160,y:170,vx:0,vy:0,age:0}];
  for(let n=0;n<240;n++)X.fruitStep(s,.5);
  const p=s.balls[0];assert.ok(Math.abs(p.y+X.fruitBounds[kind][3]-380)<.06);
  assert.equal(p.spin,0);
 }
});

test('Frutti: la sagoma di collisione ruota insieme al disegno',()=>{
 const a={kind:4,x:150,y:150,angle:0},b={kind:4,x:197,y:150,angle:0};
 assert.ok(X.fruitContact(a,b));
 const upright=X.fruitGeometry(a).bounds;
 a.angle=Math.PI/2;b.angle=Math.PI/2;
 assert.equal(X.fruitContact(a,b),null);
 const rotated=X.fruitGeometry(a).bounds;
 assert.ok(Math.abs((upright[3]-upright[1])-(rotated[2]-rotated[0]))<.01);
});

test('Frutti: un urto laterale produce un rotolamento che si arresta',()=>{
 const s=X.newFruit(()=>0);
 const lower={kind:5,x:160,y:380-X.fruitBounds[5][3],vx:0,vy:0,age:100};
 const upper={kind:2,x:143,y:220,vx:0,vy:0,age:0};s.balls=[lower,upper];
 let peak=0;for(let i=0;i<500;i++){X.fruitStep(s,.5);peak=Math.max(peak,Math.abs(upper.spin))}
 assert.ok(peak>.02);assert.ok(Math.abs(upper.angle)>.1);
 const angles=s.balls.map(p=>p.angle);for(let i=0;i<120;i++)X.fruitStep(s,.5);
 assert.deepEqual(s.balls.map(p=>p.angle),angles);
 assert.ok(s.balls.every(p=>p.spin===0));
});

test('Frutti: contatti in una partita affollata, punteggi e fusioni coerenti',()=>{
 const s=X.newFruit(()=>.2);let seed=1,events=0,total=0;const scoreMerge=e=>{events++;total+=e.points};
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 for(let i=0;i<42&&!s.ended;i++){
  assert.ok(X.fruitDrop(s,25+rand()*270,rand));
  for(let n=0;n<140;n++)X.fruitStep(s,.5,scoreMerge);
 }
 for(let i=0;i<360;i++)X.fruitStep(s,.5,scoreMerge);
 assert.equal(s.score,total);assert.equal(s.balls.length+events,42);assert.equal(s.score,930);assert.equal(s.balls.length,16);assert.equal(events,26);assert.equal(s.ended,false);
 assert.ok(s.balls.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.angle)));
});

test('Fusioni: quattro modalità, 10 evoluzioni ciascuna e vittoria all’ultimo oggetto',()=>{
 assert.deepEqual(X.fusionModes.map(m=>m.id),['fruit','sweets','animals','space']);
 for(const m of X.fusionModes){
  assert.equal(m.names.length,10);assert.equal(new Set(m.names).size,10);
  const s=X.newFruit(()=>.999,m.id);assert.equal(s.theme,m.id);assert.equal(s.next,m.offset+3);assert.ok(X.fruitDrop(s,160,()=>0));assert.equal(s.balls[0].kind,m.offset+3);
  assert.equal(s.queued,m.offset);
  for(let i=0;i<9;i++){
   const t=X.newFruit(()=>0,m.id);t.balls=[{kind:m.offset+i,x:150,y:240,vx:0,vy:0,age:0},{kind:m.offset+i,x:150,y:240,vx:0,vy:0,age:0}];let merged=[];
   X.fruitStep(t,.5,e=>merged.push(e));
   assert.equal(t.balls[0].kind,m.offset+i+1);assert.equal(t.score,10*(i+2));assert.equal(merged.length,1);assert.equal(t.ended,i===8);assert.equal(t.won,i===8);
  }
 }
});

test('Fusioni: pile ferme in tutti i mondi e risveglio al lancio',()=>{
 for(const mode of X.fusionModes){
  const s=X.newFruit(()=>.2,mode.id);let seed=1;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(let n=0;n<42;n++){assert.ok(X.fruitDrop(s,25+rand()*270,rand));for(let i=0;i<140;i++)X.fruitStep(s,.5)}
  for(let i=0;i<360;i++)X.fruitStep(s,.5);
  const pose=()=>s.balls.map(p=>[p.x,p.y,p.angle]),before=pose();
  for(let i=0;i<240;i++)X.fruitStep(s,.5);
  assert.deepEqual(pose(),before);
  for(const [i,p] of s.balls.entries())for(const q of s.balls.slice(i+1))assert.ok((X.fruitContact(p,q)?.overlap||0)<.1);
  assert.ok(X.fruitDrop(s,160,rand));const p=s.balls.at(-1),y=p.y;X.fruitStep(s,1);assert.ok(p.y>y);
 }
});

test('Fusioni: tocchi durante la caduta ignorati, anteprima stabile e meno doppioni',()=>{
 for(const mode of X.fusionModes){
  let seed=1;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  let repeats=0;
  for(let i=0;i<1000;i++){
   const s=X.newFruit(rand,mode.id),next=s.queued;
   if(s.next===next)repeats++;
   assert.ok(X.fruitDrop(s,160,rand));assert.equal(s.next,next);
   const preview=s.queued;
   for(let j=0;j<20;j++)assert.equal(X.fruitDrop(s,160,rand),false);
   assert.equal(s.queued,preview);assert.equal(s.score,0);
  }
  assert.ok(repeats<125&&repeats>0);
 }
});
test('Fusioni: ripetere il lancio centrale può riempire il campo prima della vittoria',()=>{
 let seed=1;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 const s=X.newFruit(rand);let drops=0;
 for(let i=0;i<320*32&&!s.ended;i++){
  if(X.fruitDrop(s,160,rand))drops++;
  X.fruitStep(s,1);
 }
 assert.ok(drops>10);assert.ok(s.ended&&!s.won);assert.ok(s.overflow>=54);
});

test('Colori: travasi di più strati, capienza e conservazione dei liquidi',()=>{
 const s={tubes:[[0,1,1,1],[0,1],[2,2,2,2],[],[0,0,1]],moves:0};
 assert.equal(X.colorPourAmount(s,0,1),2);assert.equal(X.colorsMove(s,0,1),true);
 assert.deepEqual(s.tubes[0],[0,1]);assert.deepEqual(s.tubes[1],[0,1,1,1]);assert.equal(s.moves,1);
 const before=JSON.stringify(s);assert.equal(X.colorsMove(s,0,2),false);assert.equal(X.colorsMove(s,0,1),false);assert.equal(X.colorsMove(s,0,0),false);assert.equal(JSON.stringify(s),before);
 assert.equal(X.colorPourAmount(s,1,3),3);assert.ok(X.colorsMove(s,1,3));assert.deepEqual(s.tubes[3],[1,1,1]);assert.equal(s.moves,2);
});

test('Colori: 300 puzzle distinti, sempre risolvibili, difficoltà progressiva e livelli extra',()=>{
 const stages=[[20,3],[50,4],[85,5],[125,6],[170,7],[220,8],[260,9],[300,10]],seen=new Set();
 let previous=0;
 for(let level=1;level<=300;level++){
  const c=X.newColors(level),difficulty=X.colorsDifficulty(c.tubes);
  const expected=stages.find(([end])=>level<=end)[1];
  assert.equal(difficulty.colors,expected);assert.equal(c.tubes.length,expected+2);
  assert.equal(c.score,level-1);assert.equal(c.moves,0);assert.equal(X.colorsSolved(c),false);
  assert.deepEqual(c.initial,c.tubes);assert.deepEqual(X.newColors(level).tubes,c.tubes);
  const signature=c.tubes.map(t=>t.join('')).sort().join('/');
  assert.equal(seen.has(signature),false,'duplicate puzzle '+level);seen.add(signature);
  assert.ok(difficulty.minimumMoves>=previous,'difficulty decreased at '+level);previous=difficulty.minimumMoves;
  const counts=Array(expected).fill(0);for(const t of c.tubes){assert.ok(t.length<=4);for(const v of t)counts[v]++}
  assert.ok(counts.every(n=>n===4));
  for(const move of c.solution)assert.ok(X.colorsMove(c,...move),'invalid level '+level);
  assert.ok(X.colorsSolved(c),'unsolved level '+level);assert.ok(c.moves>=difficulty.minimumMoves);
 }
 assert.equal(seen.size,300);assert.equal(previous,24);assert.equal(X.colorsDifficulty(X.newColors(1).tubes).minimumMoves,4);
 let seed=341;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 const extraLayouts=new Set();
 for(let level=301;level<=310;level++){
  const c=X.newColors(level,random),difficulty=X.colorsDifficulty(c.tubes);
  assert.equal(difficulty.colors,10);assert.ok(difficulty.minimumMoves>=24);assert.equal(c.score,level-1);
  extraLayouts.add(JSON.stringify(c.tubes));
  for(const move of c.solution)assert.ok(X.colorsMove(c,...move),'invalid expert level '+level);
  assert.ok(X.colorsSolved(c));
 }
 assert.ok(extraLayouts.size>1);
});
