const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const {catalog,byMode,getGame}=require('../js/emma-games.js');
const E=require('../js/emma-arcade-engine.js');
const unitGarden=()=>{const s=E.newGarden(()=>0);s.tray=Array.from({length:3},()=>({cells:[[0,0]],color:1}));return s};
test('Catalogo: dieci individuali giocabili e quattro cooperativi giocabili',()=>{
 assert.equal(catalog.length,14);assert.equal(new Set(catalog.map(g=>g.id)).size,catalog.length);
 assert.deepEqual(byMode('solo').map(g=>g.id),['blocchi-mici','numeri-mici','pioggia-mici','riflessi','memory-mici','torre-mici','serpente-mici','frutti-mici','colori-mici','frecce-mici']);
 assert.deepEqual(byMode('coop').map(g=>g.id),['rimbalzo-duo','labirinto-duo','frecce-duo','doppio-salto']);
 for(const game of catalog){assert.equal(getGame(game.id),game);assert.equal(game.status,'ready');assert.ok(game.description.length>30);if(game.mode==='solo')assert.ok(fs.existsSync(path.join(root,'assets/love-meter',game.art+'.webp')));assert.equal(!!game.score,game.mode==='solo');}
 assert.equal(getGame('unknown'),undefined);
});
test('Giochi: sezioni accessibili, record autentici, cache sincronizzata',()=>{
 const html=read('giochiapp.html'),js=read('js/emma-games.js'),css=read('css/giochiapp.css'),sw=read('sw.js');
 assert.match(html,/id="gamesSoloTab"[^>]*aria-selected="true"[^>]*aria-controls="gamesSoloPanel"/);
 assert.match(html,/id="gamesCoopTab"[^>]*aria-selected="false"[^>]*aria-controls="gamesCoopPanel"/);
 assert.match(html,/id="gamesCoopPanel"[^>]*hidden/);
 assert.doesNotMatch(html,/id="gamesRankingBtn"/);assert.match(html,/id="gamesDetail"/);
 assert.match(js,/const emptyScore='—'/);
 assert.match(js,/\['Emma','Andrea'\]/);
 assert.match(js,/widget.append\(btn,rank\)/);
 assert.match(js,/showRankings\(game,rank\)/);
 assert.match(js,/content.replaceChildren\(\.\.\.rankingSections\(game\)/);
 assert.match(css,/\.games-panel\[hidden\]\{display:none\}/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 for(const resource of ['css/giochiapp.css?v=2','css/emma-arcade.css?v=49','js/emma-arcade-engine.js?v=14','js/emma-arcade-records.js?v=6','js/emma-arcade-extra.js?v=33','js/emma-arrows.js?v=5','js/emma-arcade-play.js?v=30','js/emma-solo-icons.js?v=2','js/emma-games.js?v=35','js/emma-coop-engine.js?v=10','js/emma-coop-peer.js?v=1','js/emma-coop.js?v=12','css/emma-coop.css?v=10']){assert.ok(html.includes(resource));assert.ok(sw.includes(resource));}
});
test('Blocchi: posizionamento valido, riga e colonna insieme, combo e pezzi utilizzati',()=>{
 const s=unitGarden();s.board[0].fill(1);s.board[0][0]=0;for(let y=1;y<8;y++)s.board[y][0]=2;
 assert.equal(E.gardenMove(s,0,-1,0),false);assert.equal(E.gardenMove(s,0,0,0,()=>0),true);
 assert.equal(s.board.flat().filter(Boolean).length,0);assert.equal(s.combo,1);assert.equal(s.score,41);assert.equal(s.tray[0],null);
 assert.equal(E.gardenMove(s,0,1,1),false);
});
test('Blocchi: riempimento del vassoio e rotazione',()=>{
 const s=unitGarden();for(let i=0;i<3;i++)assert.ok(E.gardenMove(s,i,i,0,()=>0));
 assert.ok(s.tray.every(Boolean));assert.deepEqual(E.rotate([[0,0],[1,0],[2,0]]),[[0,0],[0,1],[0,2]]);
});
test('Blocchi: termina solo quando nessuna forma entra nell’orientamento originale',()=>{
 const s=unitGarden();s.board=s.board.map(r=>r.map(()=>1));s.board[0][0]=0;s.board[1][1]=0;
 s.tray=[{cells:[[0,0]],color:2},{cells:[[0,0],[1,0]],color:3},null];
 // Full rows/columns would clear; verify actual fit helper on a checkerboard.
 const b=E.empty(8).map((r,y)=>r.map((v,x)=>(x+y)%2));
 assert.equal(E.available(b,[[0,0],[1,0]]),false);assert.equal(E.available(b,[[0,0],[0,1]]),false);assert.equal(E.available(b,[[0,0]]),true);
});
test('Numeri: fusioni singole, quattro direzioni, spawn solo su mossa valida',()=>{
 assert.deepEqual(E.compress([2,2,2,2,0]),[4,4,0,0,0]);assert.deepEqual(E.compress([2,2,4,0,0]),[4,4,0,0,0]);
 const s=E.newNumbers(()=>0);s.board=E.empty(5);s.board[0]=[2,2,0,0,0];assert.ok(E.numberMove(s,'left',()=>.99));
 assert.equal(s.board[0][0],4);assert.equal(s.board[4][4],2);assert.equal(s.highest,4);assert.equal(s.turns,1);
 s.board=E.empty(5);s.board[0][0]=2;assert.equal(E.numberMove(s,'left'),false);assert.equal(s.turns,1);
 for(const dir of ['right','up','down']){s.board=E.empty(5);s.board[2][2]=4;assert.ok(E.numberMove(s,dir,()=>0))}
});
test('Numeri: nuove tessere passano da 2 a 4 e 8, rilevazione della fine',()=>{
 assert.equal(E.scale(0),2);assert.equal(E.scale(19),2);assert.equal(E.scale(20),4);assert.equal(E.scale(39),4);assert.equal(E.scale(40),8);
 const s=E.newNumbers(()=>0);s.turns=19;s.board=E.empty(5);s.board[1][1]=2;assert.ok(E.numberMove(s,'left',()=>.99));assert.equal(s.board[4][4],4);
 const full=E.empty(5).map((r,y)=>r.map((_,x)=>(x+y)%2?2:4));assert.equal(E.numberCanMove(full),false);full[0][0]=2;assert.equal(E.numberCanMove(full),true);
});
test('Pioggia: luce di caduta, rotazione, righe e accelerazione',()=>{
 const s=E.newRain(()=>0);assert.equal(s.board.length,14);assert.equal(s.board[0].length,8);
 assert.ok(E.rainRotate(s));assert.ok(E.rainShift(s,-1,0));assert.ok(E.rainGhost(s)>0);assert.ok(E.rainDrop(s,()=>0));assert.ok(s.score>0);
 const b=E.empty(8,14);b[13].fill(2);b[12][0]=1;const c=E.clearLines(b);assert.equal(c.lines,1);assert.equal(c.board[13][0],1);s.lines=12;assert.ok(E.rainInterval(s)<780);
 const old=s.active.y;E.rainStep(s,()=>0);assert.equal(s.active.y,old+1);
});
test('Record: il tempo inferiore vince, i punteggi maggiori vincono, input malformati rifiutati',()=>{
 assert.equal(E.better('riflessi',190,250),true);assert.equal(E.better('riflessi',250,190),false);
 assert.equal(E.better('blocchi-mici',100,20),true);assert.equal(E.better('numeri-mici',8,8),false);
 for(const v of [0,-5,Infinity,NaN,null,'200',2.5])assert.equal(E.validScore('riflessi',v),false);
 assert.equal(E.validScore('riflessi',60001),false);
});
test('Record: accesso storico, cache locale, sincronizzazione atomica senza sovrascrivere record migliori',async()=>{
 const vm=require('node:vm'),data=new Map(),storage=new Map(),callbacks=new Map();
 data.set('emmaArcadeRecords_v1_Emma',{scores:{'blocchi-mici':9999,'blocchi-mici-v2':200,riflessi:200}});
 data.set('emmaArcadeRecords_v1_Andrea',{scores:{'blocchi-mici-v2':300,riflessi:250}});
 const doc=id=>({id,onSnapshot(fn){callbacks.set(id,fn);fn({exists:data.has(id),data:()=>data.get(id),metadata:{fromCache:false}});return ()=>callbacks.delete(id)}});
 const db={collection:name=>{assert.equal(name,'loveAppShared');return {doc}},runTransaction:async fn=>fn({get:async r=>({data:()=>data.get(r.id)}),set:(r,d)=>data.set(r.id,d)})};
 const window={EmmaArcadeEngine:E,addEventListener(){},LoveAuth:{role:'Emma',uidByRole:{Emma:'emma-test',Andrea:'andrea-test'},auth:{currentUser:{uid:'emma-test',isAnonymous:false},onAuthStateChanged(){}},db,ensurePageAccess:async()=>true}};
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 vm.runInNewContext(read('js/emma-arcade-records.js'),{window,localStorage,setTimeout:()=>0,clearTimeout(){}});
 await new Promise(resolve=>setImmediate(resolve));
 const R=window.EmmaArcadeRecords;
 assert.equal(R.mine('blocchi-mici'),200);assert.equal(R.get('blocchi-mici','Andrea'),300);
 assert.equal(R.save('blocchi-mici',100),false);assert.equal(R.save('blocchi-mici',400),true);assert.equal(R.save('riflessi',220),false);assert.equal(R.save('riflessi',160),true);assert.equal(R.save('memory-mici',3),true);assert.equal(R.save('memory-mici-time',5),true);assert.equal(R.save('frutti-mici',100),true);assert.equal(R.save('dolci-mici',200),true);assert.equal(R.save('animaletti-mici',300),true);assert.equal(R.save('universo-mici',400),true);assert.equal(R.save('frecce-mici',42),true);
 // Better remote score from another device appears before the transaction.
 data.set('emmaArcadeRecords_v1_Emma',{scores:{'blocchi-mici':9999,'blocchi-mici-v2':500,riflessi:200}});
 await R.flush();
 assert.equal(data.get('emmaArcadeRecords_v1_Emma').scores['blocchi-mici-v2'],500);assert.equal(data.get('emmaArcadeRecords_v1_Emma').scores.riflessi,160);
 assert.equal(data.get('emmaArcadeRecords_v1_Andrea').scores.riflessi,250);
 assert.equal(data.get('emmaArcadeExtraRecords_v1_Emma').scores['memory-mici'],3);assert.equal(data.get('emmaArcadeMemoryTimeRecords_v1_Emma').scores['memory-mici-time'],5);
 assert.equal(JSON.parse(storage.get('emmaArcadeRecords_v1_Emma')).riflessi,160);
 assert.equal(data.get('emmaArcadeExtraRecords_v1_Emma').scores['frutti-mici'],100);
 assert.deepEqual({...data.get('emmaArcadeFusionRecords_v1_Emma').scores},{'dolci-mici':200,'animaletti-mici':300,'universo-mici':400});
 assert.equal(R.mine('dolci-mici'),200);assert.equal(R.mine('animaletti-mici'),300);assert.equal(R.mine('universo-mici'),400);assert.equal(R.mine('frecce-mici'),42);assert.equal(data.get('emmaArcadeArrowRecords_v1_Emma').scores['frecce-mici'],42);
 window.LoveAuth.auth.currentUser={uid:'andrea-test',isAnonymous:false};
 assert.equal(R.save('blocchi-mici',999),false);
});

test('Arcade: le schede adottano i materiali e proporzioni dei widget Home',()=>{
 const css=read('css/emma-arcade.css'),js=read('js/emma-games.js');
 assert.match(css,/#gamesSoloGrid\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(css,/\.arc-catalog-card\{[^}]*aspect-ratio:1/);
 assert.match(css,/\.arc-catalog-card\{[^}]*var\(--emma-glass\)/);
 assert.match(css,/\.arc-catalog-card\{[^}]*var\(--emma-shadow\)/);
 for(const game of byMode('solo'))assert.ok(css.includes('.arc-icon-'+game.id));
 assert.doesNotMatch(js,/arc-cover-scene|arc-card-decor|emma-kawaii-covers/);
 assert.match(js,/function widgetPreview/);assert.match(read('js/emma-arcade-play.js'),/arc-beacon-lens/);
});
test('Trascinamento: il punto esatto del pezzo resta sotto il dito, anche con spazi e padding',()=>{
 const geometry={left:20,top:100,pitchX:45,pitchY:46,cellW:40,cellH:41,w:7,h:7};
 const grab={cx:2,cy:1,fx:.3,fy:.8};
 const result=E.dragPosition({x:20+45*3+45*2+.3*40,y:100+46*2+46+.8*41},geometry,grab);
 assert.equal(result.col,3);assert.equal(result.row,2);
 assert.equal(result.x,155);assert.ok(Math.abs(result.y-192)<1e-8);assert.equal(result.inBoard,true);
 const moved=E.dragPosition({x:45,y:200},geometry,grab);assert.equal(moved.x,45-90-12);assert.equal(moved.inBoard,true);
 assert.equal(E.dragPosition({x:12,y:200},geometry,grab).inBoard,false);
 const nearest=E.grabCell([[0,0],[1,0],[1,1]],.2,.7);assert.equal(nearest.cx,0);assert.equal(nearest.cy,0);assert.equal(nearest.fx,.2);assert.equal(nearest.fy,.7);
});
test('Blocchi: aggancio alla casella geometricamente più vicina senza deviazioni',()=>{
 const board=E.empty(8),geometry={left:20,top:100,pitchX:45,pitchY:45,cellW:40,cellH:40,w:8,h:8};
 const snap=(x,y,cells=[[0,0]])=>E.gardenDropTarget(board,cells,{x:20+x*45,y:100+y*45},geometry);
 board[2][2]=1;
 assert.equal(snap(2.35,2),null); // Clearly over a blocked slot: do not snap away.
 assert.equal(snap(2.46,2),null);
 assert.deepEqual(snap(2.51,2),{col:3,row:2});
 assert.deepEqual(snap(3.49,2),{col:3,row:2});
 assert.deepEqual(snap(3.51,2),{col:4,row:2});
 assert.deepEqual(snap(3.48,3.48),{col:3,row:3});
 assert.deepEqual(snap(3.53,3.53),{col:4,row:4});
 assert.equal(snap(-.85,0),null); // A sliver touching the edge is not enough.
 assert.equal(snap(2,2),null); // No jump by a whole cell from an occupied slot.
 assert.equal(snap(-.65,0),null);
 assert.deepEqual(snap(-.49,0),{col:0,row:0});
 assert.equal(snap(6.6,6,[[0,0],[1,0],[0,1],[1,1]]),null);
 assert.deepEqual(snap(6.49,6,[[0,0],[1,0],[0,1],[1,1]]),{col:6,row:6});
 assert.equal(snap(7.1,6,[[0,0],[1,0],[0,1],[1,1]]),null);
 assert.equal(snap(-1.1,0),null);
 assert.equal(snap(2,9),null);
 // Across every grid cell and all four near-boundary quadrants, verify
 // the nearest anchor both when it is free and when it is occupied.
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
  const free=E.empty(8),blocked=E.empty(8);blocked[row][col]=1;
  for(const dx of [-.49,.49])for(const dy of [-.49,.49]){
   const point={x:20+(col+dx)*45,y:100+(row+dy)*45};
   assert.deepEqual(E.gardenDropTarget(free,[[0,0]],point,geometry),{col,row});
   assert.equal(E.gardenDropTarget(blocked,[[0,0]],point,geometry),null);
  }
 }
});
test('Blocchi: qualsiasi slot in qualsiasi ordine, invalidi non consumati, refill dopo tre pezzi',()=>{
 const s=unitGarden();
 const first=s.tray[0],second=s.tray[1],third=s.tray[2];
 assert.equal(E.gardenMove(s,2,4,0,()=>0),true);assert.equal(s.tray[2],null);assert.equal(s.tray[0],first);assert.equal(s.tray[1],second);
 assert.equal(E.gardenMove(s,1,4,0),false);assert.equal(s.tray[1],second);
 assert.equal(E.gardenMove(s,0,0,0,()=>0),true);assert.equal(s.tray[1],second);
 assert.equal(E.gardenMove(s,1,1,0,()=>0),true);assert.equal(s.tray.every(Boolean),true);assert.notEqual(s.tray[2],third);
});
test('Blocchi: il piano visivo conserva anche i blocchi appena collocati che scompaiono',()=>{
 const s=unitGarden();s.board[0].fill(1);s.board[0][3]=0;assert.ok(E.gardenMove(s,2,3,0,()=>0));
 assert.equal(s.lastMove.placed.length,1);assert.equal(s.lastMove.vanished.length,8);
 assert.ok(s.lastMove.vanished.some(c=>c.x===3&&c.y===0));assert.equal(s.lastMove.lines,1);
});
test('Fusioni: animazione esatta delle due tessere che confluiscono e della nuova tessera',()=>{
 const board=E.empty(5);board[0]=[0,2,0,2,4];
 const plan=E.numberPlan(board,'left');assert.deepEqual(plan.board[0],[4,4,0,0,0]);
 assert.deepEqual(plan.motions,[{fromX:1,fromY:0,toX:0,toY:0,value:2},{fromX:3,fromY:0,toX:0,toY:0,value:2},{fromX:4,fromY:0,toX:1,toY:0,value:4}]);
 assert.deepEqual(plan.merges,[{x:0,y:0,value:4}]);
 const s=E.newNumbers(()=>0);s.board=board;assert.ok(E.numberMove(s,'left',()=>.99));
 assert.deepEqual(s.lastMove.spawn,{x:4,y:4,value:2});assert.deepEqual(s.lastMove.merges,plan.merges);
 // Verify mapping against existing line merge rules for every direction.
 for(let trial=0;trial<100;trial++){
  const b=E.empty(5).map(r=>r.map(()=>[0,0,2,4,8][Math.floor(Math.random()*5)]));
  for(const dir of ['left','right','up','down']){
   const vert=dir==='up'||dir==='down',rev=dir==='right'||dir==='down',p=E.numberPlan(b,dir);
   for(let i=0;i<5;i++){
    let line=Array.from({length:5},(_,j)=>vert?b[j][i]:b[i][j]);if(rev)line.reverse();line=E.compress(line);if(rev)line.reverse();
    assert.deepEqual(Array.from({length:5},(_,j)=>vert?p.board[j][i]:p.board[i][j]),line);
   }
   assert.equal(p.motions.length,b.flat().filter(Boolean).length);
  }
 }
});
test('Caduta: informazioni su righe eliminate e celle che scendono',()=>{
 const s=E.newRain(()=>0);s.board=E.empty(8,14);s.board[13].fill(1);s.board[13][0]=s.board[13][1]=0;s.board[10][4]=2;
 s.active={cells:[[0,0],[1,0]],color:3,x:0,y:0};assert.ok(E.rainDrop(s,()=>0));
 assert.equal(s.lastLock.lines,1);assert.equal(s.lastLock.vanished.length,8);assert.deepEqual(s.lastLock.shifted,[{x:4,y:10,toY:11,color:2}]);assert.equal(s.board[11][4],2);
});
test('UI: pointer capture, proxy senza ritardo, risultati animati e luce immediata',()=>{
 const js=read('js/emma-arcade-play.js'),css=read('css/emma-arcade.css');
 assert.match(js,/setPointerCapture\(ev.pointerId\)/);assert.match(js,/releasePointerCapture\(d.id\)/);
 assert.match(js,/drag\.proxy\.node\.style\.transform='translate3d/);
 assert.match(js,/listen\(window,'pointercancel'/);assert.match(js,/lostpointercapture/);
 assert.match(css,/\.arc-block-drag-sprite\{[^}]*transition:none!important/);
 assert.match(js,/move\.motions\.forEach/);assert.match(css,/\.arc-rain-active-cell\{[^}]*transition:transform/);
 assert.match(js,/setState\('go','TOCCA!','Ora!'\);greenAt=performance.now\(\)/);
});

test('Blocchi 8×8: un punto per cella, bonus simultaneo 10/40/90/160/250/360',()=>{
 for(let n=0;n<=6;n++){
  const s=unitGarden();
  assert.equal(s.board.length,8);assert.ok(s.board.every(r=>r.length===8));
  const rows=Math.min(3,n),cols=n-rows;
  // Three diagonal cells complete up to three rows and three columns at the same time.
  for(let y=0;y<rows;y++)s.board[y].fill(1);
  for(let x=0;x<cols;x++)for(let y=0;y<8;y++)s.board[y][x]=1;
  for(let i=0;i<3;i++)s.board[i][i]=0;
  s.tray[0]={cells:[[0,0],[1,1],[2,2]],color:2};
  assert.ok(E.gardenMove(s,0,0,0));
  assert.equal(s.lastMove.lines,n);assert.equal(s.score,3+10*n*n);
 }
});
test('Blocchi: salvataggio ripristina celle, punti, vassoio e verifica la versione',()=>{
 const s=unitGarden();assert.ok(E.gardenMove(s,2,4,4));
 const serialized=E.serializeGarden(s),restored=E.restoreGarden(JSON.parse(JSON.stringify(serialized)));
 assert.deepEqual(E.serializeGarden(restored),serialized);
 assert.equal(restored.ended,false);assert.equal(E.restoreGarden({...serialized,version:1}),null);
 assert.equal(E.restoreGarden({...serialized,board:E.empty(7)}),null);
 assert.equal(E.restoreGarden({...serialized,tray:[null,null,null]}),null);
});

test('Blocchi: moltiplicatore linee, una mossa di tolleranza, reset e ripristino',()=>{
 const s=unitGarden();
 const move=(x,y)=>{const i=s.tray.findIndex(Boolean);assert.ok(E.gardenMove(s,i,x,y,()=>0));if(s.tray.every(Boolean))s.tray=Array.from({length:3},()=>({cells:[[0,0]],color:1}));return s.lastMove};
 s.board[0].fill(1);s.board[0][0]=0;assert.equal(move(0,0).earned,11);assert.equal(s.combo,1);
 assert.equal(move(7,7).earned,1);assert.equal(s.combo,1);assert.equal(s.comboMisses,1);
 const restored=E.restoreGarden(E.serializeGarden(s));assert.equal(restored.combo,1);assert.equal(restored.comboMisses,1);
 // Clear one row and one column together at combo x2: 40*2 + one cell.
 s.board[1].fill(1);for(let y=0;y<8;y++)s.board[y][1]=1;s.board[1][1]=0;
 const m=move(1,1);assert.equal(m.lines,2);assert.equal(m.baseLineBonus,40);assert.equal(m.lineBonus,80);assert.equal(m.earned,81);assert.equal(s.combo,2);assert.equal(s.comboMisses,0);
 s.board[2].fill(1);s.board[2][2]=0;assert.equal(move(2,2).earned,31);assert.equal(s.combo,3);
 move(0,4);assert.equal(s.combo,3);assert.equal(s.comboMisses,1);
 // An invalid drop never consumes the allowed miss.
 assert.equal(E.gardenMove(s,s.tray.findIndex(Boolean),-1,0),false);assert.equal(s.comboMisses,1);
 move(0,5);assert.equal(s.combo,0);assert.equal(s.comboMisses,0);assert.equal(s.lastMove.comboLost,true);
 s.board[3].fill(1);s.board[3][3]=0;assert.equal(move(3,3).earned,11);assert.equal(s.combo,1);
 const old=E.serializeGarden(s);delete old.comboMisses;assert.equal(E.restoreGarden(old).comboMisses,0);
});
test('Blocchi: vignetta, stili con geometrie differenti e proxy senza ridisegno',()=>{
 const js=read('js/emma-arcade-play.js'),css=read('css/emma-arcade.css'),app=read('app.html');
 assert.match(css,/#gamesDetail\[data-arc-game="blocchi-mici"\]\.arc-game-dialog\{\s*width:min\(440px,calc\(100% - 24px\)\);height:auto/);
 for(const id of ['sorbet','jewel','pixel','titanium'])assert.ok(css.includes('data-block-skin="'+id+'"'));
 for(const at of [1000,3000,7500,15000])assert.ok(js.includes('at:'+at+','));
 assert.match(js,/arc-line-flash/);assert.match(js,/COMBO/);assert.match(css,/@keyframes arc-titanium-shine/);assert.match(css,/arc-combo-pop/);assert.match(css,/animation-play-state:paused/);assert.match(js,/pointerrawupdate/);
 assert.match(app,/changes\.every\(change=>change\.target\.closest/);
});

test('Blocchi: rettangoli 3×2 / 2×3, quadrati 3×3 e pezzi lunghi salvabili',()=>{
 const seen=new Set();
 for(let i=0;i<200;i++){
  const s=E.newGarden(()=>i/200);
  for(const piece of s.tray){const w=Math.max(...piece.cells.map(c=>c[0]))+1,h=Math.max(...piece.cells.map(c=>c[1]))+1;
   if(piece.cells.length===w*h)seen.add(w+'x'+h)}
  assert.deepEqual(E.serializeGarden(E.restoreGarden(E.serializeGarden(s))),E.serializeGarden(s));
 }
 for(const shape of ['3x2','2x3','3x3','5x1','1x5'])assert.ok(seen.has(shape),shape);
});
test('Blocchi: generazione adattiva suggerisce un quadrato 3×3 che chiude tre righe',()=>{
 const board=E.empty(8);for(let y=0;y<3;y++)for(let x=3;x<8;x++)board[y][x]=1;
 const original=E.copy(board);
 for(const random of [()=>0,()=>.5,()=>.99]){
  const tray=E.gardenTray(board,random);
  assert.equal(tray.length,3);assert.deepEqual(board,original);
  const square=tray.find(p=>p.cells.length===9);assert.ok(square);
  assert.ok(E.fits(board,square.cells,0,0));
  const s=unitGarden();s.board=E.copy(board);s.tray=tray;assert.ok(E.gardenMove(s,tray.indexOf(square),0,0,random));
  assert.equal(s.lastMove.lines,3);assert.equal(s.score,99);
 }
});
test('Blocchi: griglia quasi bloccata riceve almeno un pezzo utile e il trio ha un percorso fattibile',()=>{
 const board=E.empty(8).map((r,y)=>r.map((_,x)=>(x+y)%2));board[0].fill(1);board[0][0]=0;
 const tray=E.gardenTray(board,()=>.61);
 assert.ok(tray.some(p=>E.fits(board,p.cells,0,0)&&p.cells.length===1));
 const allFit=(b,remaining)=>{
  if(!remaining.length)return true;
  return remaining.some((p,i)=>b.some((r,y)=>r.some((_,x)=>{
   if(!E.fits(b,p.cells,x,y))return false;
   const next=E.copy(b);p.cells.forEach(([dx,dy])=>next[y+dy][x+dx]=1);
   return allFit(E.clearLines(next,true).board,remaining.filter((_,j)=>i!==j));
  })));
 };
 assert.ok(allFit(board,tray));
});
test('Blocchi: tutti e tre i pezzi sono pianificati con ruoli utili e rimangono giocabili',()=>{
 const board=E.empty(8);
 for(let y=0;y<3;y++)for(let x=3;x<8;x++)board[y][x]=1;
 for(let x=0;x<5;x++)board[5][x]=2;
 const original=E.copy(board),options=new Set();
 for(const r of [0,.16,.5,.75,.99]){
  let working=E.copy(board);const plan=E.gardenPlan(board,()=>r);
  assert.deepEqual(plan.map(p=>p.role),[0,1,2]);
  assert.equal(plan[0].lines,3);
  assert.ok(plan[1].lines>0||plan[1].gain>0);
  assert.ok(plan[2].lines>0||plan[2].gain>0||plan[2].touches>0);
  options.add(JSON.stringify(plan.map(p=>p.cells)));
  for(const p of plan){
   assert.ok(p.placements>0);assert.ok(E.fits(working,p.cells,p.x,p.y));
   p.cells.forEach(([dx,dy])=>working[p.y+dy][p.x+dx]=1);working=E.clearLines(working,true).board;
  }
  assert.deepEqual(board,original);
 }
 assert.ok(options.size>1,'varietà di terne utili');
 const opening=E.gardenPlan(E.empty(8),()=>.4);
 assert.ok(opening[1].gain>0||opening[1].touches>0);
 assert.ok(opening[2].gain>0||opening[2].touches>0);
});

test('Fusioni: ripristino sicuro e combo con una mossa di tolleranza',()=>{
 const s=E.newNumbers(()=>0);s.board=E.empty(5);s.board[0]=[2,2,0,0,0];assert.ok(E.numberMove(s,'left',()=>.99));assert.equal(s.combo,1);
 s.board=E.empty(5);s.board[1][1]=4;assert.ok(E.numberMove(s,'left',()=>.99));assert.equal(s.combo,1);assert.equal(s.comboMisses,1);
 let restored=E.restoreNumbers(E.serializeNumbers(s));assert.deepEqual(E.serializeNumbers(restored),E.serializeNumbers(s));
 restored.board=E.empty(5);restored.board[0]=[4,4,0,0,0];assert.ok(E.numberMove(restored,'left',()=>.99));assert.equal(restored.combo,2);assert.equal(restored.highest,8);
 restored.board=E.empty(5);restored.board[1][1]=8;assert.ok(E.numberMove(restored,'left',()=>.99));assert.ok(E.numberMove(restored,'up',()=>.99));assert.equal(restored.combo,0);
 const invalid=E.serializeNumbers(restored);invalid.board[0][0]=3;assert.equal(E.restoreNumbers(invalid),null);
});

test('Caduta: salva posizione e rotazione, combo con una tolleranza',()=>{
 const s=E.newRain(()=>0);s.board[13].fill(1);s.board[13][0]=s.board[13][1]=0;
 s.active={cells:[[0,0],[1,0]],color:2,x:0,y:0};assert.ok(E.rainDrop(s,()=>0));assert.equal(s.combo,1);assert.equal(s.lastLock.earned,106);
 s.board=E.empty(8,14);s.active={cells:[[0,0],[1,0]],color:2,x:0,y:0};assert.ok(E.rainDrop(s,()=>0));assert.equal(s.comboMisses,1);
 s.board=E.empty(8,14);s.board[13].fill(1);s.board[13][0]=s.board[13][1]=0;s.active={cells:[[0,0],[1,0]],color:2,x:0,y:0};
 assert.ok(E.rainDrop(s,()=>0));assert.equal(s.combo,2);assert.equal(s.lastLock.earned,206);
 assert.ok(E.rainRotate(s));assert.ok(E.rainStep(s,()=>0));
 const copy=E.restoreRain(E.serializeRain(s));assert.deepEqual(E.serializeRain(copy),E.serializeRain(s));
 const invalid=E.serializeRain(s);invalid.active.cells=[[0,0],[0,0]];assert.equal(E.restoreRain(invalid),null);
});

test('Fusioni: tutte le potenze sbloccate possono uscire e la prossima tessera non cambia al ripristino',()=>{
 assert.deepEqual(E.numberOptions(19),[2]);assert.deepEqual(E.numberOptions(20),[2,4]);assert.deepEqual(E.numberOptions(40),[2,4,8]);
 for(const [turn,values] of [[20,[2,4]],[40,[2,4,8]]]){
  for(let i=0;i<values.length;i++){
   const s=E.newNumbers(()=>0);s.turns=turn-1;s.board=E.empty(5);s.board[1][1]=2;
   const predicted=E.nextNumber(s,()=> (i+.5)/values.length);assert.equal(predicted,values[i]);
   const restored=E.restoreNumbers(E.serializeNumbers(s));assert.equal(E.nextNumber(restored,()=>.99),predicted);
   assert.ok(E.numberMove(restored,'left',()=>.99));assert.equal(restored.lastMove.spawn.value,predicted);
  }
 }
});

test('Fusioni: atlante grafico pre-renderizzato e disponibile offline',()=>{
 const atlas='assets/arcade/fusion-textures-v368.webp';
 assert.ok(fs.existsSync(path.join(__dirname,'..',atlas)));
 assert.ok(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8').includes(atlas));
 assert.ok(fs.readFileSync(path.join(__dirname,'../js/emma-arcade-extra.js'),'utf8').includes(atlas));
});

test('Frutti: copertina dei quattro mondi dedicata e disponibile offline',()=>{
 const cover='assets/arcade/fusion-cover-v372.webp';
 assert.ok(fs.existsSync(path.join(root,cover)));
 assert.ok(read('js/emma-games.js').includes(cover));
 assert.ok(read('sw.js').includes(cover));
 assert.match(read('css/emma-arcade.css'),/\.arc-fusion-cover\{[^}]*object-fit:cover/);
});

test('Colori: anteprima coordinata e renderer delle provette',()=>{
 assert.match(read('js/emma-games.js'),/colorsWidgetPreview\(canvas\)/);
 assert.match(read('js/emma-arcade-extra.js'),/function colorsWidgetPreview/);
 assert.match(read('css/emma-arcade.css'),/\.arc-colors-pour\[hidden\]/);
});
