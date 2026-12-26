const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../js/emma-arrows.js');

test('Frecce: mille puzzle deterministici, distinti, senza sovrapposizioni e con una soluzione garantita',()=>{
 const seen=new Set();let previous=0;const bands=Array(5).fill(0);
 for(let level=1;level<=1000;level++){
  const s=A.newRound(level),d=A.difficulty(level);
  assert.equal(s.size,d.size);assert.ok(s.size>=previous);previous=s.size;assert.ok(new Set(s.paths.map(p=>p.points.length)).size>1);
  const cells=new Set();for(const path of s.paths){
   assert.ok(path.points.length>=2);
   for(let i=0;i<path.points.length;i++){const [x,y]=path.points[i],key=x+','+y;
    assert.ok(x>=0&&y>=0&&x<s.size&&y<s.size);assert.ok(!cells.has(key),'overlap at '+level);cells.add(key);
    if(i){const [a,b]=path.points[i-1];assert.equal(Math.abs(x-a)+Math.abs(y-b),1)}
   }
   const [x,y]=path.points.at(-1),[a,b]=path.points.at(-2);
   assert.deepEqual([x-a,y-b],[[1,0],[0,1],[-1,0],[0,-1]][path.dir]);
  }
  assert.equal(cells.size,s.size*s.size,'square is not filled at '+level);
  bands[Math.floor((level-1)/200)]+=s.paths.reduce((sum,p)=>sum+A.blockers(s,p.id).length,0)/s.paths.length;
  const key=JSON.stringify(s.paths);assert.ok(!seen.has(key));seen.add(key);
  for(const id of s.solution)assert.ok(['escape','complete'].includes(A.move(s,id).type),'invalid solution '+level);
  assert.equal(s.remaining.length,0);assert.equal(s.lives,3);
 }
 assert.equal(seen.size,1000);assert.equal(previous,52);for(let i=1;i<bands.length;i++)assert.ok(bands[i]>bands[i-1],'blocking dependencies should increase by band');assert.deepEqual(A.generate(300),A.generate(300));
});
test('Frecce: errori costano vite, salvataggio, ripristino e hit test con zoom',()=>{
 const s=A.newRound(1),blocked=s.remaining.find(id=>A.blockers(s,id).length),free=s.solution[0];assert.notEqual(blocked,undefined);
 const original=s.remaining.slice();
 const res=A.move(s,blocked);assert.equal(res.type,'blocked');assert.ok(res.contact>0);assert.deepEqual(s.remaining,original);assert.equal(s.lives,2);
 assert.equal(A.move(s,blocked).type,'blocked');assert.equal(A.move(s,blocked).lost,true);assert.equal(A.move(s,free).type,'ignored');
 const t=A.newRound(500),save=A.serialize(t),restored=A.restore(save);assert.deepEqual(A.serialize(restored),save);assert.equal(A.restore({...save,remaining:[999]}),null);
 const p=t.paths[t.solution[0]].points,[x,y]=p[0],v=A.view(t.size);
 assert.equal(A.hit(t,v,v.x+x*v.scale,v.y+y*v.scale),t.solution[0]);
 const zoomed=A.zoomAt(t.size,1,0,0,4),vv=A.view(t.size,zoomed.zoom,zoomed.ox,zoomed.oy);
 assert.equal(A.hit(t,vv,vv.x+x*vv.scale,vv.y+y*vv.scale),t.solution[0]);
 assert.equal(A.zoomAt(t.size,4,0,0,99).zoom,8);assert.deepEqual(A.clampPan(t.size,1,999,-999),{ox:0,oy:0});
});

test('Frecce: l’urto raggiunge il primo ostacolo con la tinta normale, poi ritorna rosso',()=>{
 const s=A.newRound(1000);let id;for(const solved of s.solution){id=s.remaining.find(i=>A.traceEscape(s,i).contact>3);if(id!==undefined)break;A.move(s,solved)}assert.notEqual(id,undefined);
 const {contact,hits}=A.traceEscape(s,id),m=A.collisionMotion(contact,15);
 assert.ok(hits.length);assert.equal(A.collisionPose(m,0).shift,0);assert.equal(A.collisionPose(m,0).red,false);
 const midway=A.collisionPose(m,m.forward/2);assert.equal(midway.shift,contact/2);assert.equal(midway.red,false);
 assert.deepEqual(A.collisionPose(m,m.forward),{shift:contact,red:true});
 const returning=A.collisionPose(m,m.forward+m.hold+m.back/2);assert.ok(returning.shift>0&&returning.shift<contact);assert.equal(returning.red,true);
 assert.deepEqual(A.collisionPose(m,m.duration),{shift:0,red:true});
 const legacy=A.restore({level:42,lives:1,remaining:[0,1]});assert.equal(legacy.level,42);assert.equal(legacy.lives,3);assert.equal(legacy.remaining.length,legacy.paths.length);
 assert.equal(A.restore({level:42,lives:3,remaining:[]}).remaining.length,0);
});

test('Frecce: l’ultimo quadrato è più fitto e ha dipendenze profonde',()=>{
 const first=A.newRound(1),last=A.newRound(1000),depth=[];
 assert.equal(first.size,9);assert.equal(last.size,52);assert.ok(last.paths.length>280);
 let free=0,edges=0;for(const p of last.paths){const hits=A.blockers(last,p.id);if(!hits.length)free++;edges+=hits.length;depth[p.id]=1+Math.max(0,...hits.map(i=>depth[i]||0))}
 assert.ok(free/last.paths.length<.08);assert.ok(Math.max(...depth)>=25);assert.ok(edges/last.paths.length>=7);
 assert.ok(A.view(first.size).scale*(first.size-1)<280);
 const old=A.restore({layoutVersion:2,level:100,lives:1,remaining:[1,2]});assert.equal(old.level,100);assert.equal(old.lives,3);assert.equal(old.remaining.length,old.paths.length);
});

test('Frecce: colori sbloccati solo dai livelli completati, mix e assegnazione stabile',()=>{
 assert.deepEqual(A.arrowUnlocked(0).map(o=>o.id),['black']);
 assert.equal(A.arrowStyle('blue',9).id,'black');
 assert.deepEqual(A.arrowPalette('black',1000),['#101216']);
 assert.deepEqual(A.arrowPalette('mix',9),['#101216']);
 assert.deepEqual(A.arrowPalette('mix',10),['#101216','#225bb0']);
 assert.deepEqual(A.arrowPalette('mix',25),['#101216','#225bb0','#ad324b']);
 assert.equal(A.arrowStyle('bronze',849).id,'black');
 assert.equal(A.arrowStyle('bronze',850).id,'bronze');
 const palette=A.arrowPalette('mix',1000),colors=Array.from({length:26},(_,id)=>A.arrowColor(id,1000,palette));
 assert.equal(palette.length,13);assert.deepEqual(new Set(colors),new Set(palette));assert.equal(A.arrowColor(2,1000,palette),colors[2]);
});
