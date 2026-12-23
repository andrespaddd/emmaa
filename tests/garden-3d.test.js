const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../js/emma-garden-3d.js'),'utf8'),ctx={window:{}};vm.runInNewContext(src,ctx);
const G=ctx.window.EmmaGarden3D;
const mask=(n,fn)=>Uint8Array.from({length:n*n},(_,i)=>fn((i%n+.5)/n,(Math.floor(i/n)+.5)/n)?255:0);
test('Level 12 reconstructs every original garden object as a textured front/back volume and edge caps',()=>{
 const n=40,alpha=mask(n,(x,y)=>((x-.5)/.37)**2+((y-.5)/.38)**2<1);
 for(const type of ['pot','plant','tree','fence','arch','path','pond','flower','lantern','butterfly','fruit','bouquet']){
  assert.ok(G.types.includes(type));
  const m=G.buildRelief(type,alpha,n);
  assert.ok(m.indices.length>0&&m.indices.length%3===0);
  assert.equal(m.vertices.length%9,0);
  assert.ok(m.vertices.every(Number.isFinite));
  assert.ok(m.indices.every(i=>i<m.vertices.length/9));
  assert.ok(m.front.some((v,i)=>v-m.back[i]>.025),type+' has real thickness');
  const sides=new Set();for(let i=6;i<m.vertices.length;i+=9)sides.add(m.vertices[i]);
  assert.ok(sides.has(0)&&sides.has(1)&&sides.has(2),type+' has front, back and side surfaces');
  for(let i=0;i<2*(n+1)**2*9;i+=9){
   assert.equal(m.vertices[i],m.vertices[i+7]);assert.equal(m.vertices[i+1],m.vertices[i+8]);
  }
 }
 const pot=G.buildRelief('pot',alpha,n);
 assert.ok(pot.front[20*(n+1)+20]>pot.front[20*(n+1)+7], 'curved ceramic body, not an extruded rectangle');
});
test('Relief geometry preserves the photographed arch opening and other transparent detail',()=>{
 const n=40,alpha=mask(n,(x,y)=>Math.hypot(x-.5,y-.5)<.44&&Math.hypot(x-.5,y-.5)>.22);
 const model=G.buildRelief('arch',alpha,n),center=20*(n+1)+20;
 assert.ok(!model.indices.includes(center),'the center of the arch is open');
 assert.ok(!model.indices.includes(center+(n+1)**2),'the rear preserves that opening too');
});
test('Perspective preserves the level 11 frontal composition exactly at every depth',()=>{
 const box={width:370,height:260},p=[112,173];
 for(const z of [-100,-20,0,30,85,110]){
  const q=G.projectPoint(p,z,box,0,0);
  assert.ok(Math.abs(q.x-p[0])<1e-8&&Math.abs(q.y-p[1])<1e-8);
 }
 const near=G.projectPoint(p,75,box,23,0),far=G.projectPoint(p,-50,box,23,0);
 assert.ok(Math.abs(near.x-far.x)>30,'different surfaces move according to their real depth');
 const left=G.projectPoint(p,75,box,-23,0),up=G.projectPoint(p,75,box,0,8);
 assert.ok(left.x>near.x);assert.ok(Math.abs(up.y-p[1])>5);
});
test('3D reuses the two original photographic atlases and respects local availability',()=>{
 assert.ok(src.includes('./assets/emma-garden-props.webp')&&src.includes('./assets/emma-plant-growth.webp'));
 assert.ok(src.includes('texture2D(uAtlas'));
 assert.ok(src.includes('root.style.opacity=String(1-weight)'));
 assert.equal(G.create({getContext:()=>null}),null);
 const m=G.colorMatrix('brightness(0.65) saturate(1)');
 assert.ok(Math.abs(m[0]-.65)<1e-8&&Math.abs(m[4]-.65)<1e-8&&Math.abs(m[8]-.65)<1e-8);
 const home=fs.readFileSync(path.join(__dirname,'../home.html'),'utf8'),sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
 assert.ok(home.indexOf('emma-garden-3d.js?v=2')<home.indexOf('emma-extra-widgets.js?v=20'));
 assert.ok(sw.includes('./js/emma-garden-3d.js?v=2')&&sw.includes('./assets/emma-plant-growth.webp'));
});
