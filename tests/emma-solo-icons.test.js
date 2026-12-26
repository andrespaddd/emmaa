const test=require('node:test');
const assert=require('node:assert/strict');
const Icons=require('../js/emma-solo-icons.js'),C=require('../js/emma-games.js');
const fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('every solo and cooperative game has a distinct, original high-resolution icon',()=>{
 assert.deepEqual(Icons.ids,C.byMode('solo').map(g=>g.id));
 assert.deepEqual(Icons.coopIds,C.byMode('coop').map(g=>g.id));
 const signatures=new Set();
 for(const id of [...Icons.ids,...Icons.coopIds]){
  const calls=[],grad={addColorStop(...args){calls.push(['stop',...args])}};
  const ctx=new Proxy({}, {get(o,k){if(k==='createLinearGradient'||k==='createRadialGradient')return (...a)=>{calls.push([k,...a]);return grad};return (...a)=>{calls.push([k,...a]);for(const v of a)if(typeof v==='number')assert(Number.isFinite(v))}},set(o,k,v){calls.push(['set',k,typeof v==='object'?'gradient':v]);o[k]=v;return true}});
  const cv={getContext:()=>ctx};assert(Icons.draw(cv,id));assert.equal(cv.width,128);assert.equal(cv.height,128);assert(calls.length>20);signatures.add(JSON.stringify(calls));
 }
 assert.equal(signatures.size,14);assert.equal(Icons.draw({},'unknown'),false);
});
test('new icon renderer is included in app shell and mounted for both arcade catalogs',()=>{
 const html=read('giochiapp.html'),sw=read('sw.js'),js=read('js/emma-games.js'),css=read('css/emma-coop.css');
 assert(html.includes('js/emma-solo-icons.js?v=2'));assert(sw.includes('js/emma-solo-icons.js?v=2'));assert(html.indexOf('emma-solo-icons.js')<html.indexOf('emma-games.js'));
 assert.match(js,/if\(ready\)\{[^]*?EmmaSoloIcons\.draw/);assert.match(js,/if\(ready&&game.mode==='coop'\)\{[^]*?EmmaSoloIcons\.draw/);assert.match(css,/#gamesSoloGrid \.arc-widget-icon\.arc-icon-art/);
});

test('new display names preserve all existing game identifiers',()=>{assert.deepEqual(C.byMode('solo').map(g=>g.title),['Block Puzzle','2048','Falling Blocks','Reaction Time','Memory','Stack Tower','Snake','Fruit Merge','Water Sort','Arrow Puzzle']);assert.deepEqual(C.byMode('coop').map(g=>g.title),['Brick Bounce','Co-op Maze','Arrow Duo','Platform Duo']);assert.deepEqual(C.byMode('solo').map(g=>g.id),['blocchi-mici','numeri-mici','pioggia-mici','riflessi','memory-mici','torre-mici','serpente-mici','frutti-mici','colori-mici','frecce-mici']);assert.deepEqual(C.byMode('coop').map(g=>g.id),['rimbalzo-duo','labirinto-duo','frecce-duo','doppio-salto'])});
