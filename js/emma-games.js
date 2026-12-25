/* Emma — catalogo giochi, fase iniziale. Nessun gioco o punteggio viene simulato. */
(()=>{
'use strict';
const catalog=Object.freeze([
 {id:'riflessi',mode:'solo',title:'Riflessi',subtitle:'Tocca più cuori possibile',art:'decor-heart',tint:'rose',skill:'Velocità',score:'Cuori colpiti',description:'I cuori compaiono in posizioni diverse. Tocca quelli giusti prima che spariscano e prova a battere il record.'},
 {id:'memoria-lampo',mode:'solo',title:'Memoria lampo',subtitle:'Ricorda la sequenza',art:'decor-photo',tint:'lilac',skill:'Memoria',score:'Livello raggiunto',description:'Osserva una sequenza di simboli e ripetila nell’ordine corretto. Ogni livello aggiunge un nuovo simbolo.'},
 {id:'volo-cuore',mode:'solo',title:'Volo del cuore',subtitle:'Vola tra gli ostacoli',art:'decor-plane',tint:'sky',skill:'Precisione',score:'Distanza raggiunta',description:'Guida un aeroplanino di carta tra le nuvole e gli ostacoli. Più vai lontano, più alto sarà il tuo risultato.'},
 {id:'due-meta',mode:'coop',title:'Due metà',subtitle:'Completate il percorso',art:'decor-birds',tint:'rose',skill:'Collaborazione',description:'Ognuno controlla una parte del percorso. Aiutatevi ad attraversare le porte e raggiungete insieme il traguardo.'},
 {id:'in-sintonia',mode:'coop',title:'In sintonia',subtitle:'Toccate allo stesso ritmo',art:'decor-note',tint:'lilac',skill:'Coordinazione',description:'Seguite una sequenza visiva di pulsazioni: dovete toccare i vostri schermi al momento giusto e trovare il ritmo comune.'},
 {id:'messaggio-segreto',mode:'coop',title:'Messaggio segreto',subtitle:'Unite gli indizi',art:'decor-envelope',tint:'peach',skill:'Logica',description:'Ognuno vede una parte degli indizi. Confrontate le informazioni e risolvete il piccolo enigma insieme.'}
].map(game=>Object.freeze({...game,status:'planned'})));
const byMode=mode=>catalog.filter(game=>game.mode===mode);
const getGame=id=>catalog.find(game=>game.id===id);
if(typeof module==='object'&&module.exports){module.exports={catalog,byMode,getGame};return;}
const $=id=>document.getElementById(id);
const solo=$('gamesSoloGrid'),coop=$('gamesCoopGrid'),detail=$('gamesDetail');
if(!solo||!coop||!detail)return;
const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
const image=(game,cls)=>{const el=make('img',cls);el.src='./assets/love-meter/'+game.art+'.webp';el.alt='';el.width=112;el.height=112;el.decoding='async';el.draggable=false;return el};
const emptyScore='—';
function gameCard(game){
 const btn=make('button','games-card games-tint-'+game.tint);btn.type='button';btn.dataset.gameId=game.id;
 btn.setAttribute('aria-label',game.title+', in arrivo, dettagli');
 const visual=make('span','games-card-visual');
 visual.append(make('span','games-card-skill',game.skill),image(game,'games-card-art'));
 const text=make('span','games-card-copy');
 text.append(make('strong','games-card-name',game.title),make('span','games-card-description',game.subtitle));
 const meta=make('span','games-card-meta');meta.append(make('span','games-card-status','In arrivo'));
 if(game.mode==='solo')meta.append(make('span','games-card-record','Record '+emptyScore));
 else meta.append(make('span','games-card-record','2 giocatori'));
 text.append(meta);btn.append(visual,text);return btn;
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
function ranking(game){
 const section=make('section','games-score-card');
 section.append(make('h3','games-score-title',game.title),make('p','games-score-subtitle',game.score));
 for(const name of ['Emma','Andrea']){
  const row=make('div','games-score-row'),player=make('span','games-score-player');
  player.append(make('span','games-score-avatar',name[0]),make('strong','',name));
  const result=make('span','games-score-value',emptyScore);result.setAttribute('aria-label','Nessun punteggio');
  row.append(player,result);section.append(row);
 }
 return section;
}
const content=$('gamesDetailContent'),title=$('gamesDetailTitle');let opener=null;
function openDialog(label,source){opener=source;title.textContent=label;detail.setAttribute('aria-hidden','false');detail.showModal();$('gamesDetailClose').focus()}
function showGame(game,source){
 content.replaceChildren();const intro=make('div','games-detail-intro games-tint-'+game.tint);intro.append(image(game,'games-detail-art'),make('span','games-card-status','In arrivo'));
 content.append(intro,make('p','games-detail-description',game.description));
 if(game.mode==='solo'){
  content.append(make('h3','games-detail-section-title','Classifica'),ranking(game),make('p','games-detail-note','I record compariranno dopo le prime partite reali.'));
 }else{
  const team=make('div','games-coop-info');team.append(make('strong','','2 giocatori'),make('p','','Per iniziare la partita dovrete essere entrambi presenti. L’obiettivo si completa insieme.'));content.append(team);
 }
 openDialog(game.title,source);
}
function showRankings(source){
 content.replaceChildren(make('p','games-detail-description','Il vostro miglior risultato per ciascun gioco.'));
 byMode('solo').forEach(game=>content.append(ranking(game)));
 content.append(make('p','games-detail-note','Nessuna partita ancora registrata. Le classifiche verranno attivate insieme ai giochi.'));
 openDialog('Classifiche',source);
}
document.querySelector('.games-shell').addEventListener('click',event=>{const btn=event.target.closest('[data-game-id]');if(btn){const game=getGame(btn.dataset.gameId);if(game)showGame(game,btn)}});
$('gamesRankingBtn').addEventListener('click',event=>showRankings(event.currentTarget));
$('gamesDetailClose').addEventListener('click',()=>detail.close());
detail.addEventListener('click',event=>{if(event.target!==detail)return;const rect=detail.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)detail.close()});
detail.addEventListener('close',()=>{detail.setAttribute('aria-hidden','true');if(opener?.isConnected)opener.focus();opener=null;});
function syncMotion(){try{const p=JSON.parse(localStorage.getItem('loveMe_profilePreferences_v1')||'{}');document.body.classList.toggle('games-reduce-motion',!!p.reduceMotion)}catch(_){}}
window.addEventListener('storage',event=>{if(event.key==='loveMe_profilePreferences_v1'||event.key===null)syncMotion()});
render();syncMotion();
})();
