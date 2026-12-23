const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-garden-3d.js'),'utf8'),ctx);
const G=ctx.window.EmmaGarden3D;
test('Level 12 uses volumetric mesh geometry and a moving perspective camera',()=>{
 const groups=G.buildGarden({pot:'rose',equipped:['flowers','lantern','stars','butterflies']});
 for(const name of ['pot','plant','tree','fence','arch','path','pond','flower','lantern','butterfly']){
  const model=groups.find(g=>g.name===name);assert.ok(model,name);assert.ok(model.data.length>=30);assert.equal(model.data.length%30,0);
  assert.ok(model.data.every(Number.isFinite));
  const zs=[];for(let i=2;i<model.data.length;i+=10)zs.push(model.data[i]);
  assert.ok(zs.some(z=>z<model.pivot[2])&&zs.some(z=>z>model.pivot[2])||new Set(zs).size>2,name+' has front/back geometry');
 }
 const cam0=G.camera(0,0,1.4),cam1=G.camera(23,0,1.4),cam2=G.camera(-23,0,1.4);
 const front=[0,.65,1.1],back=[0,.65,.14];
 const p=(m,v)=>G.project(m,v,350,250);
 assert.ok(Math.abs(p(cam0,front).x-p(cam0,back).x)<1);
 assert.ok(Math.abs(p(cam1,front).x-p(cam1,back).x)>15);
 assert.ok((p(cam1,front).x-p(cam1,back).x)*(p(cam2,front).x-p(cam2,back).x)<0);
});
test('3D is optional and does not require network or change the shared garden',()=>{
 const g=G.buildGarden({pot:'terracotta',equipped:[]});
 assert.ok(!g.some(m=>m.name==='lantern'||m.name==='butterfly'));
 assert.equal(G.create({getContext:()=>null}),null);
 const home=fs.readFileSync(path.join(__dirname,'../home.html'),'utf8'),sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
 assert.ok(home.indexOf('emma-garden-3d.js?v=1')<home.indexOf('emma-extra-widgets.js?v=19'));
 assert.ok(sw.includes('./js/emma-garden-3d.js?v=1'));
});
