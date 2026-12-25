const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const {catalog,byMode,getGame}=require('../js/emma-games.js');
test('Catalogo giochi: tre individuali e tre cooperativi, identificativi stabili e risorse originali',()=>{
 assert.equal(catalog.length,6);assert.equal(new Set(catalog.map(g=>g.id)).size,catalog.length);
 assert.equal(byMode('solo').length,3);assert.equal(byMode('coop').length,3);
 for(const game of catalog){assert.equal(getGame(game.id),game);assert.equal(game.status,'planned');assert.ok(game.description.length>30);assert.ok(fs.existsSync(path.join(root,'assets/love-meter',game.art+'.webp')));assert.equal(!!game.score,game.mode==='solo');}
 assert.equal(getGame('unknown'),undefined);
});
test('Giochi: sezioni accessibili e classifiche inizialmente senza punteggi fittizi',()=>{
 const html=read('giochiapp.html'),js=read('js/emma-games.js'),css=read('css/giochiapp.css');
 assert.match(html,/id="gamesSoloTab"[^>]*aria-selected="true"[^>]*aria-controls="gamesSoloPanel"/);
 assert.match(html,/id="gamesCoopTab"[^>]*aria-selected="false"[^>]*aria-controls="gamesCoopPanel"/);
 assert.match(html,/id="gamesCoopPanel"[^>]*hidden/);
 assert.match(html,/id="gamesRankingBtn"/);assert.match(html,/id="gamesDetail"/);
 assert.doesNotMatch(html,/>funziona<\/p>/);
 assert.match(js,/const emptyScore='—'/);
 assert.match(js,/Nessuna partita ancora registrata/);
 assert.match(js,/\['Emma','Andrea'\]/);
 assert.doesNotMatch(js,/firebase|firestore|fetch\(|\.setItem\(/i);
 assert.match(css,/\.games-panel\[hidden\]\{display:none\}/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});
test('Giochi: cache offline sincronizzata con versione CSS e catalogo',()=>{
 const html=read('giochiapp.html'),sw=read('sw.js');
 for(const resource of ['css/giochiapp.css?v=1','js/emma-games.js?v=1']){assert.ok(html.includes(resource));assert.ok(sw.includes(resource));}
});
