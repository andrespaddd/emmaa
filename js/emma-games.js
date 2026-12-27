/* Emma — arcade catalog and game lifecycle. */
(()=>{
'use strict';
const catalog=Object.freeze([
 {id:'blocchi-mici',mode:'solo',title:'Block Puzzle',subtitle:'Incastra i pezzi',art:'cat-4-still',tint:'candy',skill:'Puzzle',score:'Punti',description:'Disponi i pezzi nella griglia 8×8: il gioco sceglie tutti e tre i pezzi in base agli spazi disponibili, per completare o preparare le linee. Ogni quadratino vale 1 punto; le linee completate insieme valgono 10, 40, 90, 160, 250 o 360 punti. Completa un’altra linea entro due mosse per mantenere la combo che moltiplica i punti delle linee. La partita si salva automaticamente.'},
 {id:'numeri-mici',mode:'solo',title:'2048',subtitle:'Unisci i numeri',art:'cat-3-still',tint:'mango',skill:'Logica',score:'Numero più alto',description:'Scorri in qualsiasi direzione nella griglia 5×5: due tessere dello stesso numero si fondono. Ogni mossa valida aggiunge una tessera. Dopo 20 mosse può uscire anche il 4, dopo 40 anche l’8, e così via fino al 1024. I numeri sbloccati si alternano casualmente. La partita si salva automaticamente.'},
 {id:'pioggia-mici',mode:'solo',title:'Falling Blocks',subtitle:'Completa le righe',art:'cat-5-still',tint:'aqua',skill:'Precisione',score:'Punti',description:'Mentre cadono i blocchi, spostali e ruotali per completare le righe. Le forme sono diverse per grandezza; più righe elimini, più velocemente cadono. Usa i tasti o scorri sulla griglia. Le combo moltiplicano i punti delle righe; la partita si salva automaticamente.'},
 {id:'riflessi',mode:'solo',title:'Reaction Time',subtitle:'Tocca al verde',art:'cat-3-still',tint:'grape',skill:'Riflessi',score:'Tempo migliore (ms)',description:'Tocca per iniziare e aspetta che la luce rossa diventi verde. Appena cambia colore, tocca più velocemente possibile! Se anticipi il verde, il tentativo non conta. Vince il tempo più basso.'},
 {id:'memory-mici',mode:'solo',title:'Memory',subtitle:'Trova le coppie',art:'cat-2-still',tint:'memory',skill:'Memoria',score:'Livelli',description:'Memorizza le carte illustrate prima che si coprano, poi trova le coppie uguali. Scegli tra Errori limitati e Tempo: livelli, partite e record separati. La difficoltà cresce per 300 livelli, con partite sempre nuove anche oltre il livello 300.'},
 {id:'torre-mici',mode:'solo',title:'Stack Tower',subtitle:'Impila i blocchi',art:'cat-4-still',tint:'tower',skill:'Precisione',score:'Altezza',description:'Impila blocchi tridimensionali alternando le due direzioni. Le parti sporgenti cadono; dopo 10 perfetti consecutivi la piattaforma cresce a ogni nuovo perfetto. Arriva più in alto possibile.'},
 {id:'serpente-mici',mode:'solo',title:'Snake',subtitle:'Raccogli il cibo',art:'cat-5-still',tint:'snake',skill:'Agilità',score:'Lunghezza',description:'Scorri sul campo per cambiare direzione e raccogliere il cibo. Evita le pareti e il corpo del serpente.'},
 {id:'frutti-mici',mode:'solo',title:'Fruit Merge',subtitle:'Fondi i frutti',art:'cat-3-still',tint:'fruit',skill:'Puzzle',score:'Punti',description:'Quattro modalità: Frutti, Dolci, Animaletti e Universo. Unisci due oggetti uguali fino a ottenere il decimo oggetto: il record viene salvato e la partita ricomincia da zero. Ogni modalità mantiene la propria partita e classifica.'},
 {id:'colori-mici',mode:'solo',title:'Water Sort',subtitle:'Ordina le provette',art:'cat-1-still',tint:'colors',skill:'Logica',score:'Livelli',description:'Tocca una provetta poi un’altra per versare il liquido. Raggruppa ogni colore in una provetta. Affronta 300 livelli progressivi, da 3 a 10 colori, e prosegui con nuovi puzzle esperti.'},
 {id:'frecce-mici',mode:'solo',title:'Arrow Puzzle',subtitle:'Libera i percorsi',art:'cat-2-still',tint:'arrows',skill:'Logica',score:'Livelli',description:'Tocca una freccia per farla scorrere fuori nella direzione della punta. Se il percorso è bloccato perdi una delle tre vite. Libera tutte le frecce in 1.000 livelli: ingrandisci con due dita o con il pulsante +, spostati trascinando e ripristina la vista con il tasto in alto a destra.'},
 {id:'rimbalzo-duo',mode:'coop',title:'Brick Bounce',subtitle:'Racchette e blocchi',tint:'coop-blue',skill:'Arcade',description:'Una mappa casuale, tre vite a testa. Elimina il tuo avversario! Quando finiscono i blocchi, le zone turbo crescono ogni secondo fino alla vittoria di un solo giocatore.'},
 {id:'labirinto-duo',mode:'coop',title:'Co-op Maze',subtitle:'Due assi, una strada',tint:'coop-purple',skill:'Logica',description:'500 labirinti in cinque mondi animati, con chiavi, interruttori e cancelli mobili introdotti gradualmente. Emma controlla sinistra e destra, Andrea su e giù. Raggiungete insieme la stella.'},
 {id:'frecce-duo',mode:'coop',title:'Arrow Duo',subtitle:'Liberate i percorsi',tint:'coop-mint',skill:'Puzzle',description:'Liberate le frecce del vostro colore nell’ordine corretto. Avete tre vite in comune.'},
 {id:'doppio-salto',mode:'coop',title:'Platform Duo',subtitle:'Avventura insieme',tint:'coop-orange',skill:'Platform',description:'Controllate due personaggi, attivate gli interruttori e raggiungete insieme l’uscita.'}
].map(game=>Object.freeze({...game,status:'ready'})));
const byMode=mode=>catalog.filter(game=>game.mode===mode);
const getGame=id=>catalog.find(game=>game.id===id);
if(typeof module==='object'&&module.exports){module.exports={catalog,byMode,getGame};return;}
const $=id=>document.getElementById(id);
const solo=$('gamesSoloGrid'),coop=$('gamesCoopGrid'),detail=$('gamesDetail');
if(!solo||!coop||!detail)return;
const records=window.EmmaArcadeRecords,engine=window.EmmaArcadeEngine;
const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
const image=(game,cls)=>{const el=make('img',cls);el.src='./assets/love-meter/'+game.art+'.webp';el.alt='';el.width=112;el.height=112;el.decoding='async';el.draggable=false;return el};
const emptyScore='—';
const format=(game,n)=>n==null?emptyScore:n.toLocaleString('it-IT')+(game.id==='riflessi'?' ms':'');
const fusionRankings=[['frutti-mici','Frutti'],['dolci-mici','Dolci'],['animaletti-mici','Animaletti'],['universo-mici','Universo']];
const recordText=game=>game.id==='frutti-mici'?'4 modalità · Record '+format(game,records?.mine(game.id)):game.id==='memory-mici'?'Errori '+format(game,records?.mine(game.id))+' · Tempo '+format(game,records?.mine('memory-mici-time')):'Record '+format(game,records?.mine(game.id));
// The arcade uses the same compact glass-card visual language as Emma's Home widgets.
const miniLayouts={
 'blocchi-mici':{cols:5,cells:[0,0,2,2,0,1,1,0,2,0,1,0,3,3,3,0,0,3,0,0,4,4,0,0,0]},
 'numeri-mici':{cols:3,cells:[2,0,8,4,16,0,0,32,64]},
 'pioggia-mici':{cols:5,cells:[0,0,0,0,0,0,3,3,0,0,0,0,3,0,0,2,0,0,0,4,2,2,1,4,4]},
 'memory-mici':{cols:3,cells:[1,0,2,0,3,1,2,0,3]},
 'torre-mici':{cols:5,cells:[0,0,4,4,0,0,0,0,0,0,0,3,3,0,0,0,2,2,2,0,1,1,1,1,0]},
 'serpente-mici':{cols:5,cells:[0,0,0,0,1,0,0,0,0,0,0,3,3,2,0,0,3,0,0,0,0,3,3,0,0]},
 'frutti-mici':{cols:3,cells:[0,1,0,0,2,0,3,4,5],symbols:['🍒','🍓','🍑','🍋','🥥']},
 'colori-mici':{cols:3,cells:[1,3,2,2,1,3,3,2,1]},
 'frecce-mici':{cols:3,cells:[1,0,2,2,3,0,0,1,3]},

};
function widgetPreview(game){
 const preview=make('span','arc-widget-preview arc-preview-'+game.id);preview.setAttribute('aria-hidden','true');
 if(game.id==='riflessi'){
  const lamps=make('span','arc-preview-lamps');lamps.append(make('i','arc-preview-lamp arc-preview-red'),make('i','arc-preview-lamp arc-preview-green'));
  preview.append(lamps);
 }else if(game.id==='torre-mici'){
  const tower=make('span','arc-tower-mini');
  const levels=[['#f4779d',92,4,0],['#f3a36c',82,8,18],['#f2c85d',71,16,36],['#5ac9a6',64,19,54],['#59a9e3',62,25,72]];
  levels.forEach(([tone,width,left,bottom])=>{const layer=make('span','arc-tower-mini-block');layer.style.setProperty('--tone',tone);layer.style.setProperty('--width',width+'%');layer.style.setProperty('--left',left+'%');layer.style.setProperty('--bottom',bottom+'%');layer.append(make('i','arc-tower-mini-top'),make('i','arc-tower-mini-left'),make('i','arc-tower-mini-right'));tower.append(layer)});preview.append(tower);
 }else if(game.id==='serpente-mici'&&window.EmmaArcadeExtra?.snakeWidgetPreview){
  const canvas=make('canvas','arc-snake-widget-canvas');window.EmmaArcadeExtra.snakeWidgetPreview(canvas);preview.append(canvas);
 }else if(game.id==='frutti-mici'){
  const cover=make('img','arc-fusion-cover');cover.src='./assets/arcade/fusion-cover-v372.webp';cover.alt='';cover.decoding='async';cover.draggable=false;
  cover.addEventListener('error',()=>{if(window.EmmaArcadeExtra?.fruitWidgetPreview){const canvas=make('canvas','arc-fruit-widget-canvas');window.EmmaArcadeExtra.fruitWidgetPreview(canvas);preview.replaceChildren(canvas)}},{once:true});
  preview.append(cover);
 }else if(game.id==='frecce-mici'&&window.EmmaArrows?.widgetPreview){
  const canvas=make('canvas','arc-arrows-widget-canvas');window.EmmaArrows.widgetPreview(canvas);preview.append(canvas);
 }else if(game.id==='colori-mici'&&window.EmmaArcadeExtra?.colorsWidgetPreview){
  const canvas=make('canvas','arc-colors-widget-canvas');window.EmmaArcadeExtra.colorsWidgetPreview(canvas);preview.append(canvas);
 }else{
  const {cols,cells,symbols}=miniLayouts[game.id],board=make('span','arc-preview-board');board.style.setProperty('--mini-cols',cols);
  cells.forEach(value=>{
   const tile=make('span','arc-preview-cell'+(value?' filled':''));
   if(value){
    const hue=game.id==='numeri-mici'?Math.min(4,Math.log2(value)-1):value-1;
    tile.dataset.hue=String(hue);
    if(game.id==='numeri-mici')tile.textContent=String(value);else if(symbols)tile.textContent=symbols[value-1]||'';
   }
   if(game.id==='memory-mici'){
    if(value){const index=value-1,art=make('span','arc-memory-art arc-memory-art-2');art.style.setProperty('--art-x',((index%4)*100/3)+'%');art.style.setProperty('--art-y',(Math.floor(index/4)*100/3)+'%');tile.append(art)}tile.classList.toggle('arc-memory-mini-back',!value);
   }
   board.append(tile);
  });preview.append(board);
 }
 return preview;
}
function gameCard(game){
 const ready=game.status==='ready',btn=make('button','games-card games-tint-'+game.tint+(ready?' arc-catalog-card':''));
 btn.type='button';btn.dataset.gameId=game.id;
 btn.setAttribute('aria-label',game.title+(ready?', gioca':', in arrivo, dettagli'));
 if(ready&&game.mode==='coop'){
  const head=make('span','arc-widget-head'),icon=make('span','arc-widget-icon arc-icon-'+game.id);icon.setAttribute('aria-hidden','true');
  if(window.EmmaSoloIcons){const picture=make('canvas','arc-solo-icon-canvas');if(window.EmmaSoloIcons.draw(picture,game.id)){icon.classList.add('arc-icon-art');icon.append(picture)}}
  head.append(icon,make('strong','games-card-name',game.title));
  const preview=make('span','arc-widget-preview coop-widget-preview');if(window.EmmaCoop)preview.append(window.EmmaCoop.widgetPreview(game));
  btn.append(head,make('span','games-card-record','2 giocatori'),preview);return btn;
 }
 if(ready){
  const head=make('span','arc-widget-head'),icon=make('span','arc-widget-icon arc-icon-'+game.id);icon.setAttribute('aria-hidden','true');
  if(window.EmmaSoloIcons){const picture=make('canvas','arc-solo-icon-canvas');if(window.EmmaSoloIcons.draw(picture,game.id)){icon.classList.add('arc-icon-art');icon.append(picture)}}
  head.append(icon,make('strong','games-card-name',game.title));
  const value=make('span','games-card-record',recordText(game));value.dataset.arcRecord=game.id;
  btn.append(head,value,widgetPreview(game));
  // Separate sibling buttons: tapping the trophy never launches a game.
  const widget=make('div','arc-catalog-widget games-tint-'+game.tint);
  const rank=make('button','arc-widget-rank');rank.type='button';rank.dataset.rankGameId=game.id;
  rank.setAttribute('aria-label','Classifica '+game.title);rank.setAttribute('aria-haspopup','dialog');
  rank.addEventListener('click',()=>showRankings(game,rank));
  widget.append(btn,rank);return widget;
 }
 const visual=make('span','games-card-visual');visual.append(make('span','games-card-skill',game.skill),image(game,'games-card-art'));
 const text=make('span','games-card-copy');text.append(make('strong','games-card-name',game.title),make('span','games-card-description',game.subtitle));
 const meta=make('span','games-card-meta');meta.append(make('span','games-card-status','In arrivo'),make('span','games-card-record','2 giocatori'));text.append(meta);
 btn.append(visual,text);return btn;
}
function render(){
 solo.replaceChildren(...byMode('solo').map(gameCard));
 coop.replaceChildren(...byMode('coop').map(gameCard));
}
const modeSwitch=document.querySelector('.games-mode-switch'),tabs=Array.from(modeSwitch.querySelectorAll('[data-game-mode]'));
function selectMode(mode,focus=false){
 if(!['solo','coop'].includes(mode))return;
 modeSwitch.dataset.mode=mode;
 tabs.forEach(tab=>{const selected=tab.dataset.gameMode===mode;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;if(selected&&focus)tab.focus()});
 $('gamesSoloPanel').hidden=mode!=='solo';$('gamesCoopPanel').hidden=mode!=='coop';
}
tabs.forEach(tab=>{tab.addEventListener('click',()=>selectMode(tab.dataset.gameMode));tab.addEventListener('keydown',event=>{
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();
 const mode=event.key==='Home'?'solo':event.key==='End'?'coop':tab.dataset.gameMode==='solo'?'coop':'solo';selectMode(mode,true);
})});
function ranking(game,id=game.id,label=game.score){
 const section=make('section','games-score-card arc-game-ranking');
 section.append(make('h3','games-score-title',label));
 const entries=['Emma','Andrea'].map(name=>({name,value:records?.get(id,name)??null})).sort((a,b)=>engine.better(id,a.value,b.value)?-1:engine.better(id,b.value,a.value)?1:0);
 entries.forEach(({name,value},i)=>{
  const row=make('div','games-score-row'),player=make('span','games-score-player');
  player.append(make('span','games-score-avatar',name[0]),make('strong','',name));
  const result=make('span','games-score-value',format(game,value));if(value==null)result.setAttribute('aria-label','Nessun punteggio');
  if(i===0&&value!=null&&engine.better(id,value,entries[1].value))player.append(make('span','arc-crown','🏆'));
  row.append(player,result);section.append(row);
 });
 return section;
}
const rankingSections=game=>game.id==='memory-mici'?[ranking(game,game.id,'Errori · Livelli'),ranking(game,'memory-mici-time','Tempo · Livelli')]:game.id==='frutti-mici'?fusionRankings.map(([id,label])=>ranking(game,id,label+' · Punti')):[ranking(game)];
const content=$('gamesDetailContent'),title=$('gamesDetailTitle');let opener=null,playing=null,view=null;
function openDialog(label,source,play=false){
 opener=source;title.textContent=label;detail.classList.toggle('arc-game-dialog',play);detail.setAttribute('aria-hidden','false');detail.showModal();$('gamesDetailClose').focus();
}
function mountSolo(game){
 content.replaceChildren();detail.classList.add('arc-game-dialog');
 detail.dataset.arcGame=game.id;
 playing=window.EmmaArcadePlay.mount(content,game,(n,id=game.id)=>records?.save(id,n),(id=game.id)=>records?.mine(id));

}
function showGame(game,source){
 content.replaceChildren();view=game;
 if(game.mode==='solo'){
  openDialog(game.title,source,true);mountSolo(game);
 }else{
  openDialog(game.title,source,true);detail.dataset.arcGame=game.id;
  if(window.EmmaCoop)playing=window.EmmaCoop.mount(content,game);else content.append(make('p','','Aggiorna l’app per giocare in due.'));

 }
}
function showRankings(game,source){
 view=game;
 content.replaceChildren(...rankingSections(game),make('p','games-detail-note',records?.getStatus()||'Nessuna partita ancora registrata'));
 openDialog('Classifica '+game.title,source);
 records?.flush();
}
function refresh(){
 solo.querySelectorAll('[data-arc-record]').forEach(node=>{const g=getGame(node.dataset.arcRecord);node.textContent=recordText(g)});
 playing?.refreshRecord();
 if(detail.open&&!playing&&view?.mode==='solo'){
  content.replaceChildren(...rankingSections(view),make('p','games-detail-note',records?.getStatus()||'Nessuna partita ancora registrata'));
 }
}
document.querySelector('.games-shell').addEventListener('click',event=>{const btn=event.target.closest('[data-game-id]');if(btn){const game=getGame(btn.dataset.gameId);if(game)showGame(game,btn)}});
$('gamesDetailClose').addEventListener('click',()=>detail.close());
detail.addEventListener('click',event=>{if(event.target!==detail||playing)return;const rect=detail.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)detail.close()});
detail.addEventListener('close',()=>{playing?.destroy();playing=null;view=null;records?.flush();detail.classList.remove('arc-game-dialog');delete detail.dataset.arcGame;detail.setAttribute('aria-hidden','true');if(opener?.isConnected)opener.focus();opener=null;});
function syncMotion(){try{const p=JSON.parse(localStorage.getItem('loveMe_profilePreferences_v1')||'{}');document.body.classList.toggle('games-reduce-motion',!!p.reduceMotion)}catch(_){}}
window.addEventListener('storage',event=>{if(event.key==='loveMe_profilePreferences_v1'||event.key===null)syncMotion()});
detail.addEventListener('pointerdown',()=>{for(const a of detail.getAnimations?.()||[])if(a.animationName==='arc-screen-open')a.finish()},true);
render();syncMotion();records?.subscribe(refresh);
})();
