/* Emma Co-op: two-device rooms, shared state and mobile controls. */
(()=>{
'use strict';
const E=window.EmmaCoopEngine, colors=['#ff8ab9','#80dcff'], names=E.roles, labels={ 'rimbalzo-duo':'Trascina per muovere la tua racchetta. Distruggete tutti i blocchi.', 'labirinto-duo':'Emma muove in orizzontale, Andrea in verticale. Raggiungete la stella.', 'frecce-duo':'Tocca solo le frecce del tuo colore. Tre errori totali.', 'doppio-salto':'Attivate entrambi gli interruttori del vostro colore, poi raggiungete il portale.'};
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const button=(txt,fn,cls='coop-btn')=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b};
const isPuzzle=id=>id===E.ids[1]||id===E.ids[2];
const canvas=(cls,square=false)=>{const c=el('canvas',cls+(square?' coop-field-square':''));c.width=square?480:800;c.height=480;return c};
const fieldX=(ratio,square)=>ratio*(square?240:400)+(square?80:0);
function rect(ctx,x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function dot(ctx,x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function draw(c,s,preview=false){
 const x=c.getContext('2d'),square=c.width===c.height,scale=c.width/(square?240:400),dark=document.documentElement.dataset.emmaTheme==='dark';
 x.setTransform(scale,0,0,c.height/240,square?-80*scale:0,0);
 const palettes={
  'rimbalzo-duo':['#e9f4ff','#c6ddfa','#284b80','#1c3353'],
  'labirinto-duo':['#f3edff','#e1d3fa','#3f365d','#28233f'],
  'frecce-duo':['#e4f9ef','#c6ede2','#245046','#193a36'],
  'doppio-salto':['#fff0d6','#f9d1b3','#62423e','#362c36']
 };
 const palette=palettes[s.id],bg=x.createLinearGradient(0,0,400,240);bg.addColorStop(0,preview?'#1c2948':palette[dark?2:0]);bg.addColorStop(1,preview?'#10162a':palette[dark?3:1]);x.fillStyle=bg;x.fillRect(0,0,400,240);
 const tones=['#f6ce66','#c88df8','#68dcb3'];
 const glossy=(px,py,w,h,r,tone)=>{rect(x,px,py,w,h,r,tone);if(!preview)rect(x,px+2,py+2,w-4,Math.min(3,h*.25),r,'#ffffff75')};
 if(s.id===E.ids[0]){
  if(!preview){x.strokeStyle=dark?'#ffffff22':'#496c9b32';x.lineWidth=1;x.setLineDash([4,6]);x.beginPath();x.moveTo(12,120);x.lineTo(388,120);x.stroke();x.setLineDash([])}
  s.bricks.forEach((v,i)=>{if(v)glossy(43+i%6*53,86+Math.floor(i/6)*20,46,14,4,tones[v-1])});
  s.paddles.forEach((p,i)=>glossy(p-38,i===0?12:216,76,12,6,preview?colors[i]:['#e74f9a','#2699d9'][i]));
  if(!preview)dot(x,s.ball.x,s.ball.y,9,dark?'#a1d6ff44':'#3466b633');dot(x,s.ball.x,s.ball.y,7,preview||dark?'#fff':'#315f9c');
 }
 if(s.id===E.ids[1]){
  const n=s.n,a=216/n,ox=92,oy=12;rect(x,ox-3,oy-3,222,222,8,preview?'#252d4a':dark?'#241d38':'#bfa8e7');
  s.cells.forEach((v,i)=>{const px=ox+i%n*a+1,py=oy+Math.floor(i/n)*a+1;rect(x,px,py,a-2,a-2,Math.min(4,a*.16),v?(preview?'#6c68b1':dark?'#8f79c7':'#9f82d8'):(preview?'#303e5a':dark?'#4c406d':'#fff8ff'));if(v&&!preview)rect(x,px+1,py+1,a-4,Math.min(2,a*.12),2,'#ffffff44')});
  const gx=ox+(s.goal%n+.5)*a,gy=oy+(Math.floor(s.goal/n)+.5)*a;
  if(preview)dot(x,gx,gy,a*.31,'#ffde84');else{x.fillStyle='#ffcb54';x.beginPath();for(let i=0;i<10;i++){const t=-Math.PI/2+i*Math.PI/5,r=i%2?a*.14:a*.37;x.lineTo(gx+Math.cos(t)*r,gy+Math.sin(t)*r)}x.closePath();x.fill()}
  const px=ox+(s.pos%n+.5)*a,py=oy+(Math.floor(s.pos/n)+.5)*a;dot(x,px,py,a*.34,preview?'#fef4ff':'#e65ca6');if(!preview)dot(x,px-a*.095,py-a*.1,a*.095,'#ffffffba');
 }
 if(s.id===E.ids[2]){
  const n=s.n,a=216/n,ox=92,oy=12;
  s.cells.forEach((v,i)=>{const px=ox+i%n*a,py=oy+Math.floor(i/n)*a;if(!v){if(!preview)rect(x,px+2,py+2,a-4,a-4,6,dark?'#ffffff0d':'#ffffff65');return}
   glossy(px+2,py+2,a-4,a-4,Math.min(7,a*.13),colors[Math.floor((v-1)/4)]);
   x.save();x.translate(px+a/2,py+a/2);x.rotate((v-1)%4*Math.PI/2);x.strokeStyle='#263045';x.lineWidth=Math.max(2,a*.065);x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(-a*.23,0);x.lineTo(a*.23,0);x.moveTo(a*.07,-a*.15);x.lineTo(a*.23,0);x.lineTo(a*.07,a*.15);x.stroke();x.restore()});
 }
 if(s.id===E.ids[3]){
  if(!preview){dot(x,324,49,22,dark?'#ffcb7666':'#ffce87');x.fillStyle=dark?'#ffffff12':'#fff6e3';x.beginPath();x.moveTo(0,190);x.quadraticCurveTo(55,121,120,190);x.quadraticCurveTo(200,114,267,190);x.quadraticCurveTo(336,118,400,190);x.lineTo(400,240);x.lineTo(0,240);x.fill()}
  E.platforms(s.level).forEach(g=>{rect(x,g.x,g.y,g.w,240-g.y+5,4,preview?'#586b9b':dark?'#7e5149':'#ca8959');rect(x,g.x,g.y,g.w,5,2,preview?'#a2bbdc':dark?'#c5bb79':'#9ad79b')});
  glossy(84,202,16,8,3,s.switchE?'#d8ffb0':colors[0]);glossy(227,202,16,8,3,s.switchA?'#d8ffb0':colors[1]);rect(x,298,140,8,70,3,s.switchE&&s.switchA?'#76d4b0':'#e4889e');rect(x,370,172,23,38,10,'#b68ced');if(!preview)rect(x,375,177,13,31,7,'#efe0ff');
  s.players.forEach((p,i)=>{glossy(p.x-8,p.y,16,14,5,colors[i]);dot(x,p.x-3,p.y+5,1.4,'#28334b');dot(x,p.x+3,p.y+5,1.4,'#28334b')});
 }
}

function widgetPreview(game){const c=canvas('coop-mini-canvas'),s=E.initial(game.id);if(game.id===E.ids[2])s.cells[2]=s.cells[6]=0;if(game.id===E.ids[3]){s.players[1].x=188;s.players[1].y=152;s.switchE=true}draw(c,s,true);return c}
function mount(root,game){
 const shell=el('section','coop-play coop-play-'+game.id), summary=el('div','coop-summary'), presence=el('div','coop-presence'), status=el('p','coop-status','Per giocare dovete entrare entrambi.'), c=canvas('coop-field',isPuzzle(game.id)), controls=el('div','coop-controls'), record=el('p','coop-record','Record di coppia: —'), info=el('p','coop-help',labels[game.id]), entry=button('Entra in partita',join,'coop-btn coop-primary');
 status.setAttribute('aria-live','polite');c.setAttribute('aria-label','Campo di gioco '+game.title);const stat=(label)=>{const card=el('div','coop-stat');const value=el('strong','','—');card.append(el('span','',label),value);summary.append(card);return value};const levelStat=stat('Livello'),scoreStat=stat('Punti'),lifeStat=game.id===E.ids[1]?null:stat('Vite');shell.append(presence,summary,c,controls,status,entry,info,record);root.append(shell);
 const auth=window.LoveAuth;let role=null,db=null,ptr=null,roomRef=null,room=null,roomId=null,state=E.initial(game.id),inputs={},stopped=false,joined=false,subs=[],roomSubs=[],timer=0,raf=0,hostWrite=false,inputWrite=false,dirty=false,onlineSnap=false,serverReady=false,lastStateSend=0,lastInputSend=0,lastFrame=0,lastRecord=0,recordValue=0,recordPending=false,statePending=false;
 let input={seq:Date.now()*1000,action:null,dir:0,target:200,at:0,active:true};
 let statusText='', lastHud='', lastPlayers='', lastEntry='', lastVisual=null, prevRoomAt=0;
 const meKey=()=>role==='Emma'?'seqE':'seqA';
 const isHost=()=>!!room&&room.host===role;
 const active=()=>!stopped&&role&&auth.auth.currentUser?.uid===auth.uidByRole[role]&&!auth.auth.currentUser.isAnonymous;
 const live=r=>{const v=inputs[r];return v?.active===true&&Date.now()-v.at<13000&&Date.now()-v.at>-15000};
 const together=()=>active()&&navigator.onLine&&onlineSnap&&serverReady&&names.every(live);
 const canPlay=()=>joined&&room?.started&&!state.over&&together();
 const col=()=>db.collection('loveAppShared');
 const inputRef=r=>col().doc('emmaCoopInput_v1_'+roomId+'_'+r);
 const matchRef=id=>col().doc('emmaCoopMatch_v1_'+id);
 const recordRef=()=>col().doc('emmaCoopRecord_v1_'+game.id);
 const fail=()=>{if(!stopped){onlineSnap=false;status.textContent='Connessione non disponibile. Riprova quando torna la rete.'}};
 function say(t){if(t!==statusText){statusText=t;status.textContent=t}}
 function showEntry(t){if(t!==lastEntry){lastEntry=t;entry.textContent=t||'';entry.hidden=!t}}
 function hud(){const v='Livello '+state.level+' · '+state.score+' punti'+(game.id===E.ids[1]?'':' · '+state.lives+' vite');if(v!==lastHud){lastHud=v;levelStat.textContent=state.level;scoreStat.textContent=state.score;if(lifeStat)lifeStat.textContent=state.lives}
  const p=names.map(r=>r+' '+(live(r)?'●':'○')).join('   ');if(p!==lastPlayers){lastPlayers=p;presence.replaceChildren(...names.map((r,i)=>{const item=el('span','coop-player',r+(r===role?' (tu)':'')+' '+(live(r)?'●':'○'));item.style.setProperty('--player',colors[i]);return item}))}
  if(!joined)return;
  if(!navigator.onLine||!onlineSnap||!serverReady){say('Connessione in attesa… la partita è in pausa.');return}
  if(state.over){say('Partita conclusa! Punteggio di coppia: '+state.score);showEntry('Nuova partita');return}
  showEntry('');
  if(!names.every(live)){say('In attesa dell’altro giocatore…');if(!isHost()&&Date.now()-prevRoomAt>60000)showEntry('Riapri la stanza');}
  else if(!room?.started)say('Entrambi presenti. Avvio della partita…');
  else say('In partita · '+(role==='Emma'?'Rosa':'Azzurro'));
 }
 function queue(){dirty=true;sendInput()}
 async function sendInput(){if(!joined||!roomId||!active()||!navigator.onLine||inputWrite||!dirty)return;inputWrite=true;dirty=false;lastInputSend=Date.now();const data={...input,at:lastInputSend,active:true};inputs[role]=data;
  try{await inputRef(role).set(data)}catch(_){dirty=true;fail()}finally{inputWrite=false}}
 function action(v){if(!canPlay()||input.seq>state[meKey()]&&input.action!==null)return;input.seq++;input.action=v;queue()}
 function direction(v){if(!canPlay()&&v!==0)return;input.dir=v;queue()}
 function setControls(){controls.replaceChildren();if(game.id===E.ids[1]){controls.append(button(role==='Emma'?'←':'↑',()=>action(-1)),button(role==='Emma'?'→':'↓',()=>action(1)))}
  if(game.id===E.ids[3]){for(const [v,label] of [[-1,'←'],[1,'→']]){const b=button(label,()=>{});b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);direction(v)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>direction(0));b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();direction(v)}});b.addEventListener('keyup',()=>direction(0));controls.append(b)}controls.append(button('Salta',()=>action('jump'),'coop-btn coop-primary'))}
 }
 function fieldInput(e){if(!canPlay())return;const b=c.getBoundingClientRect(),px=fieldX((e.clientX-b.left)/b.width,isPuzzle(game.id)),py=(e.clientY-b.top)/b.height*240;
  if(game.id===E.ids[0]){input.target=Math.max(38,Math.min(362,px));dirty=true;if(Date.now()-lastInputSend>130)sendInput()}
  if(game.id===E.ids[2]&&e.type==='pointerdown'){const a=216/state.n,x=Math.floor((px-92)/a),y=Math.floor((py-12)/a);if(x>=0&&y>=0&&x<state.n&&y<state.n)action(y*state.n+x)}
 }
 c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);fieldInput(e)});c.addEventListener('pointermove',e=>{if(game.id===E.ids[0]&&c.hasPointerCapture(e.pointerId))fieldInput(e)});
 function detachRoom(){roomSubs.forEach(fn=>fn());roomSubs=[];room=null;roomId=null;roomRef=null;inputs={};onlineSnap=false;serverReady=false;hostWrite=false;prevRoomAt=0;lastVisual=null}
 function attach(id){if(stopped||roomId===id)return;detachRoom();roomId=id;roomRef=matchRef(id);state=E.initial(game.id);input={seq:Date.now()*1000,action:null,dir:0,target:200,at:0,active:true};lastRecord=0;recordPending=false;statePending=false;lastStateSend=0;
  roomSubs.push(roomRef.onSnapshot({includeMetadataChanges:true},snap=>{if(stopped||id!==roomId)return;const d=snap.data();if(!d||d.game!==game.id||!names.includes(d.host))return;const wasHost=isHost();room=d;onlineSnap=!snap.metadata.fromCache;serverReady=onlineSnap;if(!wasHost||!isHost())state=d.state;prevRoomAt=d.updatedAt||0;hud()},fail));
  for(const name of names)roomSubs.push(inputRef(name).onSnapshot({includeMetadataChanges:true},snap=>{if(stopped||id!==roomId)return;const v=snap.data();if(v&&!snap.metadata.fromCache)inputs[name]=v;hud()},fail));
  queue();
 }
 async function createOrJoin(){const id=await db.runTransaction(async tx=>{const p=await tx.get(ptr),old=p.data()?.id;if(old){const r=await tx.get(matchRef(old)),d=r.data();if(d&&d.game===game.id&&!d.state?.over&&Date.now()-d.updatedAt<60000)return old}const newId=crypto.randomUUID?.()||Date.now()+'_'+Math.random().toString(36).slice(2);tx.set(matchRef(newId),{game:game.id,host:role,state:E.initial(game.id),started:false,updatedAt:Date.now()});tx.set(ptr,{id:newId});return newId});if(!stopped)attach(id)}
 async function join(){
  if(stopped||entry.disabled)return;entry.disabled=true;
  try{if(!auth||!(await auth.ensurePageAccess())||stopped)return;role=auth.role;db=auth.db;if(!names.includes(role)||!active())throw Error('Profilo non valido');if(!navigator.onLine)throw Error('Offline');
   if(!joined){joined=true;ptr=col().doc('emmaCoopRoom_v1_'+game.id);setControls();subs.push(ptr.onSnapshot(snap=>{if(joined&&snap.data()?.id)attach(snap.data().id)},fail));subs.push(recordRef().onSnapshot(snap=>{recordValue=Number(snap.data()?.score)||0;record.textContent='Record di coppia: '+(recordValue||'—')},()=>{}))}
   say('Collegamento alla stanza…');await createOrJoin();showEntry('');
  }catch(_){say('Impossibile collegarsi. Controlla la rete e riprova.');showEntry('Riprova')}
  finally{entry.disabled=false}
 }
 async function saveRecord(){const score=state.score;if(score<=Math.max(recordValue,lastRecord))return;lastRecord=score;try{await db.runTransaction(async tx=>{const r=await tx.get(recordRef());if(score>(r.data()?.score||0))tx.set(recordRef(),{score,updatedAt:Date.now()})})}catch(_){lastRecord=0}}
 async function publish(force=false){if(!isHost()||!active()||!navigator.onLine||!onlineSnap||hostWrite||!roomRef)return;const now=Date.now();if(!force&&now-lastStateSend<(state.id===E.ids[0]||state.id===E.ids[3]?260:1500))return;hostWrite=true;statePending=false;lastStateSend=now;const ref=roomRef,id=roomId;const payload={state:JSON.parse(JSON.stringify(state)),started:room.started,updatedAt:now};
  try{await ref.update(payload);if(roomId===id&&recordPending){recordPending=false;saveRecord()}}catch(_){fail()}finally{if(roomId===id)hostWrite=false}}
 function frame(t){if(stopped)return;const dt=Math.min(.05,Math.max(0,(t-(lastFrame||t))/1000));lastFrame=t;
  if(isHost()&&room&&active()&&onlineSnap){if(together()&&!room.started&&!state.over){room.started=true;publish(true)}
   if(canPlay()){const oldLevel=state.level,wasOver=state.over,oldSeq=state.seqE+state.seqA;state=E.step(state,inputs,dt);const changed=state.level!==oldLevel||state.over!==wasOver||state.seqE+state.seqA!==oldSeq;if(state.level!==oldLevel||state.over!==wasOver)recordPending=true;if(changed)statePending=true;if(statePending||state.id===E.ids[0]||state.id===E.ids[3])publish(statePending)}
   if(statePending||Date.now()-lastStateSend>5000)publish(true);
  }
  if(joined&&dirty&&Date.now()-lastInputSend>150)sendInput();
  if(input.action!==null&&state[meKey()]>=input.seq)input.action=null;
  let visual=state;
  if(!isHost()&&(state.id===E.ids[0]||state.id===E.ids[3])){if(!lastVisual||lastVisual.level!==state.level)lastVisual=JSON.parse(JSON.stringify(state));else{const k=Math.min(1,dt*12);if(state.id===E.ids[0]){lastVisual.ball.x+=(state.ball.x-lastVisual.ball.x)*k;lastVisual.ball.y+=(state.ball.y-lastVisual.ball.y)*k;lastVisual.paddles=state.paddles.map((v,i)=>lastVisual.paddles[i]+(v-lastVisual.paddles[i])*k)}else state.players.forEach((p,i)=>{lastVisual.players[i].x+=(p.x-lastVisual.players[i].x)*k;lastVisual.players[i].y+=(p.y-lastVisual.players[i].y)*k});}visual={...state,...(state.id===E.ids[0]?{ball:lastVisual.ball,paddles:lastVisual.paddles}:{players:lastVisual.players})}}
  draw(c,visual);hud();raf=requestAnimationFrame(frame)
 }
 function leave(){if(stopped)return;if(joined&&roomId&&active()&&navigator.onLine){const v={...input,dir:0,active:false,at:Date.now()};inputRef(role).set(v).catch(()=>{})}stopped=true;clearInterval(timer);cancelAnimationFrame(raf);subs.forEach(f=>f());roomSubs.forEach(f=>f());window.removeEventListener('pagehide',leave);window.removeEventListener('blur',releaseControls)}
 function releaseControls(){if(input.dir!==0){input.dir=0;queue()}}
 timer=setInterval(()=>{if(joined&&roomId){dirty=true;sendInput();if(!navigator.onLine)hud()}},3000);
 window.addEventListener('pagehide',leave);window.addEventListener('blur',releaseControls);raf=requestAnimationFrame(frame);
 return {destroy:leave,refreshRecord(){}};
}
window.EmmaCoop={mount,widgetPreview};
})();
