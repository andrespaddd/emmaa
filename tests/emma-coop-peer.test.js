const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../js/emma-coop-peer.js'),E=require('../js/emma-coop-engine.js');
test('low-latency transport rejects duplicates and stale packets from one generation',()=>{
 const old={peerToken:'player_token_1',wire:15};assert.equal(P.newer({...old,wire:14},old),false);assert.equal(P.newer(old,old),false);assert(P.newer({...old,wire:16},old));assert(P.newer({peerToken:'player_token_2',wire:0},old));assert(!P.newer({peerToken:'bad',wire:100},old));assert(P.INPUT_PERIOD<50);assert(P.STATE_PERIOD<=50);assert(P.STATE_FALLBACK<260);
});
test('direct peer negotiation and bidirectional encrypted-channel protocol with simulated signaling',async()=>{
 const data=new Map(), listeners=new Map();
 const doc=id=>({set:async d=>{data.set(id,d);for(const cb of listeners.get(id)||[])queueMicrotask(()=>cb({metadata:{fromCache:false},data:()=>data.get(id)}))},delete:async()=>data.delete(id),onSnapshot(cb){if(!listeners.has(id))listeners.set(id,new Set());listeners.get(id).add(cb);queueMicrotask(()=>cb({metadata:{fromCache:false},data:()=>data.get(id)}));return()=>listeners.get(id)?.delete(cb)}});
 const db={collection:name=>{assert.equal(name,'emmaCoopSignals_v2');return {doc}}};let hostChannel,guestChannel;
 function makeChannel(){return {label:'emma-coop-v2',readyState:'connecting',bufferedAmount:0,send(v){queueMicrotask(()=>this.other.onmessage?.({data:v}))},close(){this.readyState='closed'}}}
 class FakePC{constructor(){this.iceGatheringState='complete';this.connectionState='new'}createDataChannel(){hostChannel=makeChannel();guestChannel=makeChannel();hostChannel.other=guestChannel;guestChannel.other=hostChannel;return hostChannel}async createOffer(){return {type:'offer',sdp:'offer'}}async createAnswer(){return {type:'answer',sdp:'answer'}}async setLocalDescription(d){this.localDescription=d}async setRemoteDescription(d){if(d.type==='offer')this.ondatachannel?.({channel:guestChannel});else{hostChannel.readyState=guestChannel.readyState='open';hostChannel.onopen?.();guestChannel.onopen?.()}}close(){}}
 const previous=global.RTCPeerConnection;global.RTCPeerConnection=FakePC;
 const recA=[],recB=[],statusA=[],statusB=[];
 const a=P.create({db,id:'session_1',role:'Emma',host:'Emma',localToken:'emma_token_1',remoteToken:'andrea_token_1',onMessage:m=>recA.push(m),onStatus:s=>statusA.push(s)});
 const b=P.create({db,id:'session_1',role:'Andrea',host:'Emma',localToken:'andrea_token_1',remoteToken:'emma_token_1',onMessage:m=>recB.push(m),onStatus:s=>statusB.push(s)});
 try{await new Promise(r=>setTimeout(r,20));assert(a.ready&&b.ready);assert(statusA.includes('direct')&&statusB.includes('direct'));assert(b.send({type:'input',data:{seq:1,action:1}}));assert(a.send({type:'state',state:E.initial(E.ids[1]),rev:1}));await new Promise(r=>setTimeout(r,10));assert.equal(recA[0].type,'input');assert.equal(recB[0].type,'state');assert(Number.isFinite(a.latency)||Number.isFinite(b.latency));}
 finally{a?.close();b?.close();global.RTCPeerConnection=previous}
});
test('platform side collisions and buffered jump tolerate a fixed step',()=>{
 let s=E.initial(E.ids[3]);const p=s.players[0];p.x=50;p.y=193;p.vy=160;p.ground=false;E.applyAction(s,'Emma',{seq:1,action:'jump'});assert(p.jumpBuffer>0);for(let i=0;i<5;i++)s=E.step(s,{},1/60);assert(p.vy<0);assert(!p.ground);
});
