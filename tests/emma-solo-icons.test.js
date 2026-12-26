const test=require('node:test');
const assert=require('node:assert/strict');
const Icons=require('../js/emma-solo-icons.js'),C=require('../js/emma-games.js');
const fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('each individual game has a distinct, original high-resolution icon',()=>{
 assert.deepEqual(Icons.ids,C.byMode('solo').map(g=>g.id));
 const signatures=new Set();
 for(const id of Icons.ids){
  const calls=[],grad={addColorStop(...args){calls.push(['stop',...args])}};
  const ctx=new Proxy({}, {get(o,k){if(k==='createLinearGradient'||k==='createRadialGradient')return (...a)=>{calls.push([k,...a]);return grad};return (...a)=>{calls.push([k,...a]);for(const v of a)if(typeof v==='number')assert(Number.isFinite(v))}},set(o,k,v){calls.push(['set',k,typeof v==='object'?'gradient':v]);o[k]=v;return true}});
  const cv={getContext:()=>ctx};assert(Icons.draw(cv,id));assert.equal(cv.width,128);assert.equal(cv.height,128);assert(calls.length>20);signatures.add(JSON.stringify(calls));
 }
 assert.equal(signatures.size,10);assert.equal(Icons.draw({},'unknown'),false);
});
test('new icon renderer is included in app shell and only mounted for solo widgets',()=>{
 const html=read('giochiapp.html'),sw=read('sw.js'),js=read('js/emma-games.js'),css=read('css/emma-coop.css');
 assert(html.includes('js/emma-solo-icons.js?v=1'));assert(sw.includes('js/emma-solo-icons.js?v=1'));assert(html.indexOf('emma-solo-icons.js')<html.indexOf('emma-games.js'));
 assert.match(js,/if\(ready\)\{[^]*?EmmaSoloIcons\.draw/);assert.match(css,/#gamesSoloGrid \.arc-widget-icon\.arc-icon-art/);
});
