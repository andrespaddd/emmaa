/* Emma Co-op: two-device rooms, shared state and mobile controls. */
(()=>{
'use strict';
const E=window.EmmaCoopEngine,P=window.EmmaCoopPeer, colors=['#ff8ab9','#80dcff'], names=E.roles, labels={ 'rimbalzo-duo':'Trascina per muovere la tua racchetta. Distruggete tutti i blocchi.', 'labirinto-duo':'Emma muove in orizzontale, Andrea in verticale. Raggiungete la stella.', 'frecce-duo':'Tocca solo le frecce del tuo colore. Tre errori totali.', 'doppio-salto':'Attivate entrambi gli interruttori del vostro colore, poi raggiungete il portale.'};
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const button=(txt,fn,cls='coop-btn')=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b};
const isPuzzle=id=>id===E.ids[1]||id===E.ids[2];
const canvas=(cls,square=false)=>{const c=el('canvas',cls+(square?' coop-field-square':''));c.width=square?480:800;c.height=480;return c};
const fieldX=(ratio,square)=>ratio*(square?240:400)+(square?80:0);
function rect(ctx,x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function dot(ctx,x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function draw(c,s,preview=false,fx=null){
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
 const glossy=(px,py,w,h,r,tone)=>{if(!preview){rect(x,px,py+2,w,h,r,dark?'#00000030':'#42355c28');const g=x.createLinearGradient(px,py,px,py+h);g.addColorStop(0,tone);g.addColorStop(1,tone);rect(x,px,py,w,h,r,g);rect(x,px+2,py+2,w-4,Math.min(3,h*.25),r,'#ffffff85');rect(x,px+2,py+h-3,w-4,1.5,2,'#30304b20')}else rect(x,px,py,w,h,r,tone)};
 const orb=(px,py,r,tone)=>{if(preview){dot(x,px,py,r,tone);return}dot(x,px,py+2,r+1,'#24365b28');const g=x.createRadialGradient(px-r*.3,py-r*.35,0,px,py,r);g.addColorStop(0,'#fff');g.addColorStop(.28,tone);g.addColorStop(1,tone);dot(x,px,py,r,g);dot(x,px-r*.28,py-r*.34,r*.17,'#ffffffb5')};
 const arrowTile=(px,py,a,v,alpha=1)=>{x.save();x.globalAlpha=alpha;glossy(px+2,py+2,a-4,a-4,Math.min(7,a*.13),colors[Math.floor((v-1)/4)]);x.translate(px+a/2,py+a/2);x.rotate((v-1)%4*Math.PI/2);x.strokeStyle='#263045';x.lineWidth=Math.max(2,a*.065);x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(-a*.23,0);x.lineTo(a*.23,0);x.moveTo(a*.07,-a*.15);x.lineTo(a*.23,0);x.lineTo(a*.07,a*.15);x.stroke();x.restore()};

 if(s.id===E.ids[0]){
  if(!preview){rect(x,7,5,386,230,18,dark?'#ffffff08':'#ffffff41');x.strokeStyle=dark?'#ffffff25':'#496c9b32';x.lineWidth=1;x.setLineDash([4,6]);x.beginPath();x.moveTo(12,120);x.lineTo(388,120);x.stroke();x.setLineDash([])}
  s.bricks.forEach((v,i)=>{if(v){const b=E.brickRect(i);glossy(b.x,b.y,b.w,b.h,b.corner,tones[v-1])}});
  s.paddles.forEach((p,i)=>{const b=E.paddleRect(p,i);glossy(b.x,b.y,b.w,b.h,b.corner,preview?colors[i]:['#e74f9a','#2699d9'][i])});
  if(!preview&&fx){fx.trail.forEach((p,i)=>{x.globalAlpha=(i+1)/fx.trail.length*.2;dot(x,p.x,p.y,3+i*.55,dark?'#beebff':'#639be8')});x.globalAlpha=1}if(!preview)dot(x,s.ball.x,s.ball.y,10,dark?'#a1d6ff44':'#3466b633');orb(s.ball.x,s.ball.y,E.brickPhysics.radius,preview||dark?'#fff':'#466bc9');
 }
 if(s.id===E.ids[1]){
  const n=s.n,a=216/n,ox=92,oy=12;rect(x,ox-3,oy-3,222,222,8,preview?'#252d4a':dark?'#241d38':'#bfa8e7');
  s.cells.forEach((v,i)=>{const px=ox+i%n*a+1,py=oy+Math.floor(i/n)*a+1;rect(x,px,py,a-2,a-2,Math.min(4,a*.16),v?(preview?'#6c68b1':dark?'#8f79c7':'#9f82d8'):(preview?'#303e5a':dark?'#4c406d':'#fff8ff'));if(v&&!preview)rect(x,px+1,py+1,a-4,Math.min(2,a*.12),2,'#ffffff44')});
  const gx=ox+(s.goal%n+.5)*a,gy=oy+(Math.floor(s.goal/n)+.5)*a;
  if(preview)dot(x,gx,gy,a*.31,'#ffde84');else{x.fillStyle='#ffcb54';x.beginPath();for(let i=0;i<10;i++){const t=-Math.PI/2+i*Math.PI/5,r=i%2?a*.14:a*.37;x.lineTo(gx+Math.cos(t)*r,gy+Math.sin(t)*r)}x.closePath();x.fill()}
  const px=ox+((fx?.mazeX??s.pos%n)+.5)*a,py=oy+((fx?.mazeY??Math.floor(s.pos/n))+.5)*a;orb(px,py,a*.34,preview?'#fef4ff':'#e65ca6');
 }
 if(s.id===E.ids[2]){
  const n=s.n,a=216/n,ox=92,oy=12;
  s.cells.forEach((v,i)=>{const px=ox+i%n*a,py=oy+Math.floor(i/n)*a;if(!v){if(!preview)rect(x,px+2,py+2,a-4,a-4,6,dark?'#ffffff0d':'#ffffff65');return}
   arrowTile(px,py,a,v)});
  if(fx)fx.exits.forEach(e=>{const f=1-e.life/e.max,dx=[1,0,-1,0][(e.v-1)%4],dy=[0,1,0,-1][(e.v-1)%4],travel=260*f*f;arrowTile(ox+e.i%n*a+dx*travel,oy+Math.floor(e.i/n)*a+dy*travel,a,e.v,Math.max(0,1-f))});
 }
 if(s.id===E.ids[3]){
  if(!preview){dot(x,324,49,22,dark?'#ffcb7666':'#ffce87');x.fillStyle=dark?'#ffffff12':'#fff6e3';x.beginPath();x.moveTo(0,190);x.quadraticCurveTo(55,121,120,190);x.quadraticCurveTo(200,114,267,190);x.quadraticCurveTo(336,118,400,190);x.lineTo(400,240);x.lineTo(0,240);x.fill()}
  if(!preview){const cloud=dark?'#ffffff14':'#fff9e9';for(const [cx,cy] of [[54,42],[156,69],[252,24]]){dot(x,cx,cy,12,cloud);dot(x,cx+14,cy+3,9,cloud);dot(x,cx-12,cy+4,8,cloud);rect(x,cx-18,cy+4,42,7,5,cloud)}}
  E.platforms(s.level).forEach(g=>{const h=g.y>=210?240-g.y+5:13;rect(x,g.x,g.y,g.w,h,4,preview?'#586b9b':dark?'#80564e':'#c88a5c');rect(x,g.x,g.y,g.w,5,2,preview?'#a2bbdc':dark?'#bacd85':'#8bd29b');if(!preview)for(let i=8;i<g.w-4;i+=18)rect(x,g.x+i,g.y+8,10,2,1,'#ffffff29')});
  glossy(84,202,16,8,3,s.switchE?'#d8ffb0':colors[0]);glossy(227,202,16,8,3,s.switchA?'#d8ffb0':colors[1]);rect(x,298,140,8,70,3,s.switchE&&s.switchA?'#76d4b0':'#e4889e');rect(x,370,172,23,38,10,'#b68ced');if(!preview){rect(x,375,177,13,31,7,'#efe0ff');rect(x,379,181,5,23,3,s.switchE&&s.switchA?'#8beac6':'#b59bfd')}
  s.players.forEach((p,i)=>{if(!preview&&p.ground)rect(x,p.x-8,p.y+13,16,3,2,'#33243c26');glossy(p.x-8,p.y,16,14,5,colors[i]);dot(x,p.x-3,p.y+5,1.4,'#28334b');dot(x,p.x+3,p.y+5,1.4,'#28334b');if(!preview){dot(x,p.x-5,p.y+8,1.5,'#ffb1b8');dot(x,p.x+5,p.y+8,1.5,'#ffb1b8');rect(x,p.x-2,p.y+9,4,1.5,1,'#684c6e')}});
 }
 if(fx&&!preview){for(const p of fx.particles){x.globalAlpha=Math.max(0,p.life/p.max);dot(x,p.x,p.y,p.r,p.color)}x.globalAlpha=1;if(fx.flash>0){x.globalAlpha=fx.flash*.12;rect(x,0,0,400,240,0,'#ef4e82');x.globalAlpha=1}}
}
function makeEffects(){return {level:0,lives:0,cells:[],bricks:[],trail:[],particles:[],exits:[],mazeX:null,mazeY:null,flash:0,players:[]}}
function animateEffects(f,s,dt,reduced){
 const reset=f.level!==s.level;if(reset){f.level=s.level;f.cells=[];f.bricks=[];f.trail=[];f.exits=[];f.mazeX=null;f.mazeY=null;f.players=[]}
 function burst(px,py,color,n=8){if(reduced)return;for(let i=0;i<n;i++){const angle=i/n*Math.PI*2,v=25+Math.random()*40;f.particles.push({x:px,y:py,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,r:1.5+Math.random()*1.7,color,life:.36,max:.36})}}
 if(s.id===E.ids[0]){if(!reduced){f.trail.push({x:s.ball.x,y:s.ball.y});if(f.trail.length>9)f.trail.shift();s.bricks.forEach((v,i)=>{if(!v&&f.bricks[i])burst(66+i%6*53,93+Math.floor(i/6)*20,['#f6ce66','#c88df8','#68dcb3'][f.bricks[i]-1])})}f.bricks=[...s.bricks]}
 if(s.id===E.ids[1]){const xx=s.pos%s.n,yy=Math.floor(s.pos/s.n),k=reduced?1:1-Math.exp(-dt*22);f.mazeX=f.mazeX==null?xx:f.mazeX+(xx-f.mazeX)*k;f.mazeY=f.mazeY==null?yy:f.mazeY+(yy-f.mazeY)*k}
 if(s.id===E.ids[2]){if(!reduced)s.cells.forEach((v,i)=>{if(!v&&f.cells[i])f.exits.push({i,v:f.cells[i],life:.28,max:.28})});f.cells=[...s.cells]}
 if(s.id===E.ids[3]){s.players.forEach((p,i)=>{if(p.ground&&f.players[i]&&!f.players[i].ground)burst(p.x,p.y+13,colors[i],5)});f.players=s.players.map(p=>({ground:p.ground}))}
 if(f.lives>s.lives){f.trail=[];if(!reduced)f.flash=1;}f.lives=s.lives;f.flash=Math.max(0,f.flash-dt*3);
 if(reduced){f.trail=[];f.particles=[];f.exits=[];f.flash=0}
 f.particles=f.particles.slice(-80).filter(p=>(p.life-=dt)>0);f.particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=50*dt});f.exits=f.exits.slice(-18).filter(e=>(e.life-=dt)>0);
}

function widgetPreview(game){const c=canvas('coop-mini-canvas'),s=E.initial(game.id);if(game.id===E.ids[2])s.cells[2]=s.cells[6]=0;if(game.id===E.ids[3]){s.players[1].x=188;s.players[1].y=152;s.switchE=true}draw(c,s,true);return c}
function mount(root,game){
 const shell=el('section','coop-play coop-play-'+game.id), summary=el('div','coop-summary'), presence=el('div','coop-presence'), status=el('p','coop-status','Per giocare dovete entrare entrambi.'), c=canvas('coop-field',isPuzzle(game.id)), controls=el('div','coop-controls'), record=el('p','coop-record','Record di coppia: —'), info=el('p','coop-help',labels[game.id]), entry=button('Entra in partita',join,'coop-btn coop-primary');
 status.setAttribute('aria-live','polite');c.setAttribute('aria-label','Campo di gioco '+game.title);const stat=(label)=>{const card=el('div','coop-stat');const value=el('strong','','—');card.append(el('span','',label),value);summary.append(card);return value};const levelStat=stat('Livello'),scoreStat=stat('Punti'),lifeStat=game.id===E.ids[1]?null:stat('Vite');shell.append(presence,summary,c,controls,status,entry,info,record);root.append(shell);
 const auth=window.LoveAuth,fx=makeEffects();let peer=null,peerKey='',peerRemote='',lastPeerTry=0,lastDirectInput=0,lastDirectState=0,lastReceivedRev=0,stateRev=Date.now()*1000,lastRemoteStateAt=0,accumulator=0;
 const newInput=()=>({seq:Date.now()*1000,action:null,dir:0,target:200,at:0,active:true,peerToken:P?.token()||'legacy_'+Date.now(),wire:0});
 let role=null,db=null,ptr=null,roomRef=null,room=null,roomId=null,state=E.initial(game.id),inputs={},stopped=false,joined=false,subs=[],roomSubs=[],timer=0,raf=0,hostWrite=false,inputWrite=false,dirty=false,onlineSnap=false,serverReady=false,lastStateSend=0,lastInputSend=0,lastFrame=0,lastRecord=0,recordValue=0,recordPending=false,statePending=false;
 let input=newInput(),queuedActions=[];
 let statusText='', lastHud='', lastPlayers='', lastEntry='', lastVisual=null, prevRoomAt=0,pointerListening=false,lastRenderKey='';
 const meKey=()=>role==='Emma'?'seqE':'seqA';
 const isHost=()=>!!room&&room.host===role;
 const active=()=>!stopped&&role&&auth.auth.currentUser?.uid===auth.uidByRole[role]&&!auth.auth.currentUser.isAnonymous;
 const live=r=>{const v=inputs[r];return v?.active===true&&Date.now()-v.at<13000&&Date.now()-v.at>-15000};
 const direct=()=>!!peer?.ready;
 const together=()=>active()&&navigator.onLine&&(direct()||onlineSnap&&serverReady)&&names.every(live);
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
  if(!navigator.onLine||!direct()&&(!onlineSnap||!serverReady)){say('Connessione in attesa… la partita è in pausa.');return}
  if(state.over){say('Partita conclusa! Punteggio di coppia: '+state.score);showEntry('Nuova partita');return}
  showEntry('');
  if(!names.every(live)){say('In attesa dell’altro giocatore…');if(!isHost()&&Date.now()-prevRoomAt>60000)showEntry('Riapri la stanza');}
  else if(!room?.started)say('Entrambi presenti. Avvio della partita…');
  else say((direct()?'Diretto'+(Number.isFinite(peer.latency)?' · '+Math.round(peer.latency)+' ms':''):'Collegamento cloud')+' · '+(role==='Emma'?'Rosa':'Azzurro'));
 }
 const otherRole=()=>names.find(r=>r!==role);
 function localPacket(){return {...input,wire:++input.wire,at:Date.now(),active:true}}
 function updateLocal(){if(role)inputs[role]={...input,at:Date.now(),active:true}}
 function acceptInput(name,v,viaPeer=false){
  if(name===role||!v||typeof v!=='object')return;
  if(viaPeer&&v.peerToken!==peerRemote)return;
  if(P?.safeToken(v.peerToken)){
   if(!viaPeer&&peerRemote&&v.peerToken!==peerRemote&&inputs[name]?.peerToken!==v.peerToken){peer?.close();peer=null;peerKey='';peerRemote=''}
   if(!P.newer(v,inputs[name]))return;
  }else if(viaPeer||inputs[name]?.at>v.at)return;
  if(!viaPeer&&Math.abs(Date.now()-Number(v.at))>20000&&v.active)return;
  inputs[name]={...v,at:viaPeer?Date.now():Number(v.at)||0};
 }
 function acceptState(msg){
  if(isHost()||msg?.state?.id!==game.id||!Number.isSafeInteger(msg.rev)||msg.rev<=lastReceivedRev)return;
  lastReceivedRev=msg.rev;lastRemoteStateAt=performance.now();state=msg.state;if(room)room.started=!!msg.started;
 }
 function ensurePeer(){
  if(!P||!active()||!room||!roomId||!navigator.onLine)return;const remote=otherRole(),rt=inputs[remote]?.peerToken;
  if(!P.safeToken(rt)||!live(remote))return;const key=input.peerToken+'_'+rt;
  if(peerKey===key){if(peer?.failed&&isHost()&&Date.now()-lastPeerTry>23000){input.peerToken=P.token();input.wire=0;peerKey='';peerRemote='';queue()}return}
  peer?.close();peer=null;peerKey=key;peerRemote=rt;lastPeerTry=Date.now();lastDirectInput=0;lastDirectState=0;
  peer=P.create({db,id:roomId,role,host:room.host,localToken:input.peerToken,remoteToken:rt,onMessage:m=>{if(stopped||peerKey!==key)return;if(m.type==='input')acceptInput(remote,m.data,true);if(m.type==='state')acceptState(m)},onStatus:st=>{if(stopped||peerKey!==key)return;if(st==='direct'){dirty=true;sendInput(true);if(isHost())sendDirectState(true)}hud()}});
 }
 function queue(){dirty=true;updateLocal();sendInput(true)}
 async function sendInput(force=false){
  if(!joined||!roomId||!active()||!navigator.onLine)return;
  const now=Date.now(),fast=direct();let data=null;
  if(fast&&(force||now-lastDirectInput>=(input.action!==null||input.dir!==0||dirty?P.INPUT_PERIOD:220))){
   data=localPacket();inputs[role]=data;if(peer.send({type:'input',data}))lastDirectInput=now;
  }
  const elapsed=now-lastInputSend;
  if(inputWrite||!dirty&&elapsed<1800||!force&&elapsed<(fast?850:P?.INPUT_FALLBACK||95))return;
  inputWrite=true;dirty=false;lastInputSend=now;data=data||localPacket();inputs[role]=data;const id=roomId;
  try{await inputRef(role).set(data)}catch(_){if(roomId===id){dirty=true;if(!direct())fail()}}finally{if(roomId===id)inputWrite=false}
 }
 function action(v){if(!canPlay())return;if(input.seq>state[meKey()]&&input.action!==null){if(isPuzzle(game.id)&&queuedActions.length<3)queuedActions.push({v,level:state.level});return}input.seq++;input.action=v;queue()}
 function direction(v){if(!canPlay()&&v!==0)return;input.dir=v;queue()}
 function setControls(){controls.replaceChildren();if(game.id===E.ids[1]){controls.append(button(role==='Emma'?'←':'↑',()=>action(-1)),button(role==='Emma'?'→':'↓',()=>action(1)))}
  if(game.id===E.ids[3]){for(const [v,label] of [[-1,'←'],[1,'→']]){const b=button(label,()=>{});b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);direction(v)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>direction(0));b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();direction(v)}});b.addEventListener('keyup',()=>direction(0));controls.append(b)}controls.append(button('Salta',()=>action('jump'),'coop-btn coop-primary'))}
 }
 function fieldInput(e){if(!canPlay())return;const b=c.getBoundingClientRect(),px=fieldX((e.clientX-b.left)/b.width,isPuzzle(game.id)),py=(e.clientY-b.top)/b.height*240;
  if(game.id===E.ids[0]){input.target=Math.max(38,Math.min(362,px));dirty=true;updateLocal();sendInput()}
  if(game.id===E.ids[2]&&e.type==='pointerdown'){const a=216/state.n,x=Math.floor((px-92)/a),y=Math.floor((py-12)/a);if(x>=0&&y>=0&&x<state.n&&y<state.n)action(y*state.n+x)}
 }
 c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);fieldInput(e)});c.addEventListener('pointermove',e=>{if(game.id===E.ids[0]&&c.hasPointerCapture(e.pointerId))fieldInput(e)});
 function detachRoom(){peer?.close();peer=null;peerKey='';peerRemote='';lastReceivedRev=0;lastRemoteStateAt=0;lastDirectInput=0;lastDirectState=0;accumulator=0;inputWrite=false;roomSubs.forEach(fn=>fn());roomSubs=[];room=null;roomId=null;roomRef=null;inputs={};onlineSnap=false;serverReady=false;hostWrite=false;prevRoomAt=0;lastVisual=null;lastRenderKey='';Object.assign(fx,makeEffects())}
 function attach(id){if(stopped||roomId===id)return;detachRoom();roomId=id;roomRef=matchRef(id);state=E.initial(game.id);input=newInput();queuedActions=[];lastRecord=0;recordPending=false;statePending=false;lastStateSend=0;
  roomSubs.push(roomRef.onSnapshot({includeMetadataChanges:true},snap=>{if(stopped||id!==roomId)return;const d=snap.data();if(!d||d.game!==game.id||!names.includes(d.host))return;const wasHost=isHost(),started=room?.started;room={...d,started:!!(d.started||started)};onlineSnap=!snap.metadata.fromCache;serverReady=onlineSnap;if(isHost()){if(!wasHost){state=d.state;stateRev=Math.max(Date.now()*1000,Number(d.rev)||0)}}else if(!d.rev&&!direct()||Number(d.rev)>lastReceivedRev){lastReceivedRev=Number(d.rev)||0;state=d.state;lastRemoteStateAt=performance.now()}prevRoomAt=d.updatedAt||0;hud()},fail));
  for(const name of names)roomSubs.push(inputRef(name).onSnapshot({includeMetadataChanges:true},snap=>{if(stopped||id!==roomId)return;const v=snap.data();if(v&&!snap.metadata.fromCache&&name!==role)acceptInput(name,v);hud()},fail));
  queue();
 }
 async function createOrJoin(){const id=await db.runTransaction(async tx=>{const p=await tx.get(ptr),old=p.data()?.id;if(old){const r=await tx.get(matchRef(old)),d=r.data();if(d&&d.game===game.id&&!d.state?.over&&Date.now()-d.updatedAt<60000)return old}const newId=crypto.randomUUID?.()||Date.now()+'_'+Math.random().toString(36).slice(2);tx.set(matchRef(newId),{game:game.id,host:role,state:E.initial(game.id),started:false,updatedAt:Date.now()});tx.set(ptr,{id:newId});return newId});if(!stopped)attach(id)}
 async function join(){
  if(stopped||entry.disabled)return;entry.disabled=true;
  try{if(!auth||stopped)return;role=auth.role;db=auth.db;if(!active()){if(!(await auth.ensurePageAccess())||stopped)return;role=auth.role;db=auth.db;}if(!names.includes(role)||!active())throw Error('Profilo non valido');if(!navigator.onLine)throw Error('Offline');
   if(!joined){joined=true;ptr=col().doc('emmaCoopRoom_v1_'+game.id);setControls();subs.push(recordRef().onSnapshot(snap=>{recordValue=Number(snap.data()?.score)||0;record.textContent='Record di coppia: '+(recordValue||'—')},()=>{}))}
   say('Collegamento alla stanza…');await createOrJoin();if(!pointerListening&&!stopped){pointerListening=true;subs.push(ptr.onSnapshot(snap=>{if(joined&&!snap.metadata?.fromCache&&snap.data()?.id)attach(snap.data().id)},fail))}showEntry('');

  }catch(_){say('Impossibile collegarsi. Controlla la rete e riprova.');showEntry('Riprova')}
  finally{entry.disabled=false}
 }
 async function saveRecord(){const score=state.score;if(score<=Math.max(recordValue,lastRecord))return;lastRecord=score;try{await db.runTransaction(async tx=>{const r=await tx.get(recordRef());if(score>(r.data()?.score||0))tx.set(recordRef(),{score,updatedAt:Date.now()})})}catch(_){lastRecord=0}}
 function sendDirectState(force=false){
  if(!isHost()||!direct()||!active())return;const now=Date.now();if(now-lastDirectState<(force?20:P.STATE_PERIOD))return;
  const msg={type:'state',state,started:room.started,rev:++stateRev};if(peer.send(msg))lastDirectState=now;
 }
 async function publish(force=false){
  if(!isHost()||!active()||!navigator.onLine||!onlineSnap||hostWrite||!roomRef)return;
  const now=Date.now(),motion=state.id===E.ids[0]||state.id===E.ids[3],interval=direct()?1800:motion?(P?.STATE_FALLBACK||150):1000;
  if(!force&&now-lastStateSend<interval)return;
  hostWrite=true;statePending=false;lastStateSend=now;const ref=roomRef,id=roomId,payload={state:JSON.parse(JSON.stringify(state)),started:room.started,updatedAt:now,rev:++stateRev};
  try{await ref.update(payload);if(roomId===id&&recordPending){recordPending=false;saveRecord()}}catch(_){if(!direct())fail()}finally{if(roomId===id)hostWrite=false}
 }
 function frame(t){
  if(stopped)return;const dt=Math.min(.075,Math.max(0,(t-(lastFrame||t))/1000));lastFrame=t;
  if(joined&&roomId){ensurePeer();sendInput()}
  if(isHost()&&room&&active()&&(onlineSnap||direct())){
   if(together()&&!room.started&&!state.over){room.started=true;sendDirectState(true);publish(true)}
   if(canPlay()){
    const oldLevel=state.level,wasOver=state.over,oldSeq=state.seqE+state.seqA,motion=state.id===E.ids[0]||state.id===E.ids[3];
    if(motion){accumulator=Math.min(.1,accumulator+dt);while(accumulator>=1/60){state=E.step(state,inputs,1/60);accumulator-=1/60}}else state=E.step(state,inputs,dt);
    const changed=state.level!==oldLevel||state.over!==wasOver||state.seqE+state.seqA!==oldSeq;
    if(state.level!==oldLevel||state.over!==wasOver)recordPending=true;
    if(changed)statePending=true;
    if(motion||changed||Date.now()-lastDirectState>300)sendDirectState(changed);
    if(statePending||motion)publish(statePending)
   }else{accumulator=0;if(state.over||room.started)sendDirectState(false)}
   if(statePending||Date.now()-lastStateSend>5000)publish(true);
  }
  if(input.action!==null&&state[meKey()]>=input.seq){input.action=null;const next=queuedActions.shift();if(next?.level===state.level)action(next.v);else queuedActions=[]}
  let visual=state;
  if(!isHost()&&(state.id===E.ids[0]||state.id===E.ids[3])){
   if(!lastVisual||lastVisual.level!==state.level||lastVisual.lives!==state.lives)lastVisual=JSON.parse(JSON.stringify(state));
   else{const k=1-Math.exp(-dt*(direct()?24:15)),age=Math.min(direct()?.09:.16,Math.max(0,(t-lastRemoteStateAt)/1000));
    if(state.id===E.ids[0]){
     // Predict with the same collision engine as the host; linear extrapolation
     // used to show the ball crossing a brick or a paddle before reversing.
     const estimate=canPlay()?E.predictBricks(state,inputs,age):state;
     const valid=estimate.level===state.level&&estimate.lives===state.lives;
     lastVisual.ball={...(valid?estimate.ball:state.ball)};
     lastVisual.paddles=(valid?estimate.paddles:state.paddles).slice()
    }else state.players.forEach((p,i)=>{const dir=canPlay()&&names[i]===role?input.dir:0,target=Math.max(8,Math.min(state.switchE&&state.switchA?392:298,p.x+dir*110*age));lastVisual.players[i].x+=(target-lastVisual.players[i].x)*k;lastVisual.players[i].y+=(p.y-lastVisual.players[i].y)*k});
   }
   visual={...state,...(state.id===E.ids[0]?{ball:lastVisual.ball,paddles:lastVisual.paddles}:{players:lastVisual.players})}
  }
  const reduced=document.body.classList.contains('games-reduce-motion')||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;const moving=canPlay()&&(state.id===E.ids[0]||state.id===E.ids[3]),key=[state.level,state.score,state.lives,state.seqE,state.seqA,state.pos,document.documentElement.dataset.emmaTheme,state.over].join(':');const animating=fx.particles.length||fx.exits.length||fx.flash>0||state.id===E.ids[1]&&(Math.abs((fx.mazeX??0)-state.pos%state.n)>.008||Math.abs((fx.mazeY??0)-Math.floor(state.pos/state.n))>.008);if(moving||key!==lastRenderKey||animating){animateEffects(fx,visual,dt,reduced);draw(c,visual,false,fx);lastRenderKey=key}hud();raf=requestAnimationFrame(frame)
 }

 function leave(){if(stopped)return;if(joined&&roomId&&active()&&navigator.onLine){const v={...input,wire:++input.wire,dir:0,active:false,at:Date.now()};peer?.send({type:'input',data:v});inputRef(role).set(v).catch(()=>{})}stopped=true;peer?.close();peer=null;clearInterval(timer);cancelAnimationFrame(raf);subs.forEach(f=>f());roomSubs.forEach(f=>f());window.removeEventListener('pagehide',leave);window.removeEventListener('blur',releaseControls)}
 function releaseControls(){if(input.dir!==0){input.dir=0;queue()}}
 timer=setInterval(()=>{if(joined&&roomId){dirty=true;sendInput();if(!navigator.onLine)hud()}},1800);
 window.addEventListener('pagehide',leave);window.addEventListener('blur',releaseControls);raf=requestAnimationFrame(frame);
 return {destroy:leave,refreshRecord(){}};
}
window.EmmaCoop={mount,widgetPreview,drawFrame:draw};
})();
