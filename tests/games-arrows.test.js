const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../js/emma-arrows.js');

test('Frecce: mille puzzle deterministici, distinti, senza sovrapposizioni e con una soluzione garantita',()=>{
 const seen=new Set();let previous=0;
 for(let level=1;level<=1000;level++){
  const s=A.newRound(level),d=A.difficulty(level);
  assert.equal(s.paths.length,d.count);assert.ok(d.count>=previous);previous=d.count;
  const cells=new Set();for(const path of s.paths){
   assert.ok(path.points.length>=2);
   for(let i=0;i<path.points.length;i++){const [x,y]=path.points[i],key=x+','+y;
    assert.ok(x>=0&&y>=0&&x<s.size&&y<s.size);assert.ok(!cells.has(key),'overlap at '+level);cells.add(key);
    if(i){const [a,b]=path.points[i-1];assert.equal(Math.abs(x-a)+Math.abs(y-b),1)}
   }
   const [x,y]=path.points.at(-1),[a,b]=path.points.at(-2);
   assert.deepEqual([x-a,y-b],[[1,0],[0,1],[-1,0],[0,-1]][path.dir]);
  }
  const key=JSON.stringify(s.paths);assert.ok(!seen.has(key));seen.add(key);
  for(const id of s.solution)assert.ok(['escape','complete'].includes(A.move(s,id).type),'invalid solution '+level);
  assert.equal(s.remaining.length,0);assert.equal(s.lives,3);
 }
 assert.equal(seen.size,1000);assert.equal(previous,150);assert.deepEqual(A.generate(300),A.generate(300));
});
test('Frecce: errori costano vite, salvataggio, ripristino e hit test con zoom',()=>{
 const s=A.newRound(1),blocked=s.remaining.find(id=>A.blockers(s,id).length),free=s.solution[0];assert.notEqual(blocked,undefined);
 const original=s.remaining.slice();
 assert.equal(A.move(s,blocked).type,'blocked');assert.deepEqual(s.remaining,original);assert.equal(s.lives,2);
 assert.equal(A.move(s,blocked).type,'blocked');assert.equal(A.move(s,blocked).lost,true);assert.equal(A.move(s,free).type,'ignored');
 const t=A.newRound(500),save=A.serialize(t),restored=A.restore(save);assert.deepEqual(A.serialize(restored),save);assert.equal(A.restore({...save,remaining:[999]}),null);
 const p=t.paths[t.solution[0]].points,[x,y]=p[0],v=A.view(t.size);
 assert.equal(A.hit(t,v,v.x+x*v.scale,v.y+y*v.scale),t.solution[0]);
 const zoomed=A.zoomAt(t.size,1,0,0,4),vv=A.view(t.size,zoomed.zoom,zoomed.ox,zoomed.oy);
 assert.equal(A.hit(t,vv,vv.x+x*vv.scale,vv.y+y*vv.scale),t.solution[0]);
 assert.equal(A.zoomAt(t.size,4,0,0,99).zoom,8);assert.deepEqual(A.clampPan(t.size,1,999,-999),{ox:0,oy:0});
});
