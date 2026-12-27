/* Emma Co-op transport: optional encrypted WebRTC data channel; Firestore remains the fallback. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EmmaCoopPeer=api})(typeof globalThis==='object'?globalThis:this,()=>{
'use strict';
const INPUT_PERIOD=40,STATE_PERIOD=50,INPUT_FALLBACK=95,STATE_FALLBACK=150;
const token=()=>typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'_'+Math.random().toString(36).slice(2);
const safeToken=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{8,90}$/.test(v);
function newer(next,previous){
 if(!next||typeof next!=='object'||!safeToken(next.peerToken)||!Number.isSafeInteger(next.wire)||next.wire<0)return false;
 return !previous||previous.peerToken!==next.peerToken||next.wire>previous.wire;
}
function create(options){
 const {db,id,role,host,localToken,remoteToken,onMessage,onStatus}=options;
 if(typeof RTCPeerConnection!=='function'||!safeToken(id)||!safeToken(localToken)||!safeToken(remoteToken))return null;
 const initiator=role===host,hostToken=initiator?localToken:remoteToken,guestToken=initiator?remoteToken:localToken;
 const base='emmaCoopSignal_v2_'+id+'_'+hostToken+'_'+guestToken,collection=db.collection('emmaCoopSignals_v2');
 const mine=collection.doc(base+'_'+(initiator?'offer':'answer')),other=collection.doc(base+'_'+(initiator?'answer':'offer'));
 let pc,channel,unsub=()=>{},closed=false,seen=false,ready=false,timeout=0,cleanupTimer=0,pingTimer=0,disconnectTimer=0,latency=null,failed=false;
 const status=(v)=>{if(!closed)onStatus?.(v)};
 function stopSignal(){try{unsub()}catch(_){};unsub=()=>{};mine.delete().catch(()=>{})}
 function close(){if(closed)return;closed=true;clearTimeout(timeout);clearTimeout(cleanupTimer);clearInterval(pingTimer);clearTimeout(disconnectTimer);stopSignal();if(channel)try{channel.close()}catch(_){};if(pc)try{pc.close()}catch(_){};ready=false}
 function fail(){if(closed||failed)return;failed=true;status('fallback');close()}
 function bind(ch){if(closed){ch.close();return}channel=ch;
  ch.onopen=()=>{if(closed)return;ready=true;clearTimeout(timeout);status('direct');const ping=()=>{if(channel?.readyState==='open'&&channel.bufferedAmount<65536)try{channel.send(JSON.stringify({type:'ping',t:performance.now()}))}catch(_){}};ping();pingTimer=setInterval(ping,2200);cleanupTimer=setTimeout(stopSignal,2500)};
  ch.onclose=()=>{if(!closed)fail()};ch.onerror=()=>{if(!closed)fail()};
  ch.onmessage=e=>{if(closed||typeof e.data!=='string'||e.data.length>60000)return;try{const data=JSON.parse(e.data);if(data?.type==='ping'&&Number.isFinite(data.t)&&channel?.readyState==='open'){channel.send(JSON.stringify({type:'pong',t:data.t}));return}if(data?.type==='pong'&&Number.isFinite(data.t)){const ms=performance.now()-data.t;if(ms>=0&&ms<10000)latency=latency==null?ms:latency*.7+ms*.3;return}if(data&&typeof data==='object'&&['input','state'].includes(data.type))onMessage?.(data)}catch(_){}};
 }
 function gather(){
  if(pc.iceGatheringState==='complete')return Promise.resolve();
  return new Promise(resolve=>{let timer;const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);resolve()};const check=()=>{if(pc.iceGatheringState==='complete'||closed)done()};pc.addEventListener('icegatheringstatechange',check);timer=setTimeout(done,3500);check()})
 }
 async function localDescription(desc){await pc.setLocalDescription(desc);await gather();if(closed)return;const d=pc.localDescription;if(d?.sdp)await mine.set({type:d.type,sdp:d.sdp,updatedAt:Date.now()})}
 try{
  pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}],iceCandidatePoolSize:1});
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'||pc.connectionState==='closed')fail();if(pc.connectionState==='disconnected'){status('fallback');clearTimeout(disconnectTimer);disconnectTimer=setTimeout(()=>{if(pc.connectionState==='disconnected')fail()},4500)}else clearTimeout(disconnectTimer)};
  if(initiator)bind(pc.createDataChannel('emma-coop-v2',{ordered:false,maxRetransmits:0}));else pc.ondatachannel=e=>{if(e.channel.label==='emma-coop-v2')bind(e.channel);else e.channel.close()};
  unsub=other.onSnapshot(snap=>{if(closed||seen||snap.metadata?.fromCache)return;const d=snap.data();if(!d||d.type!==(initiator?'answer':'offer')||typeof d.sdp!=='string'||d.sdp.length>50000)return;seen=true;(async()=>{await pc.setRemoteDescription({type:d.type,sdp:d.sdp});if(!initiator)await localDescription(await pc.createAnswer())})().catch(fail)},fail);
  if(initiator)(async()=>localDescription(await pc.createOffer()))().catch(fail);
  status('connecting');timeout=setTimeout(()=>{if(!ready)fail()},11000);
 }catch(_){fail();return null}
 return {get ready(){return ready&&!closed&&channel?.readyState==='open'&&pc.connectionState!=='disconnected'},get failed(){return failed},get latency(){return latency},send(data){if(!this.ready||channel.bufferedAmount>65536)return false;try{channel.send(JSON.stringify(data));return true}catch(_){return false}},close};
}
return {create,token,safeToken,newer,INPUT_PERIOD,STATE_PERIOD,INPUT_FALLBACK,STATE_FALLBACK};
});
