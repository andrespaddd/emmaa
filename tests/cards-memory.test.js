const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../js/emma-card-deck');
function database(){
 const docs=new Map(),storage=new Map();
 Object.defineProperty(global,'localStorage',{configurable:true,value:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
 let lock=Promise.resolve();
 const read=k=>({exists:docs.has(k),data:()=>docs.get(k)});
 return {docs,collection:()=>({doc:key=>({key,get:async()=>read(key)})}),
 batch:()=>({set:(r,v)=>docs.set(r.key,v),commit:async()=>{}}),
 runTransaction(f){return lock=lock.then(()=>f({get:async r=>read(r.key),set:(r,v)=>docs.set(r.key,v)}));}};
}
test('1000 unique Italian reserve cards match their response types',()=>{
 const seen=new Set();
 for(const k of D.kinds)for(let i=0;i<D.count;i++){
 const q=D.card(i,k);if(!q)continue;assert.ok(D.valid(q,k),q);seen.add(D.norm(q));}
 assert.equal(seen.size,1000);
});
test('AI continuously repeats the same question, 15 consecutive draws per category, reload between draws',async()=>{
 for(const k of D.kinds){
 const db=database(),seen=new Set();
 for(let i=0;i<15;i++){
 const {q}=await D.create(db,async()=>D.card(0,k)).draw(k,[]);
 assert.ok(!seen.has(D.norm(q)),q);seen.add(D.norm(q));}
 assert.equal(seen.size,15);}
});
test('two phones submit the same candidate concurrently',async()=>{
 const db=database(),ask=async()=>D.card(0,'chi');
 const cards=await Promise.all([D.create(db,ask).draw('chi',[]),D.create(db,ask).draw('chi',[])]);
 assert.notEqual(cards[0].q,cards[1].q);
});
test('history older than 80, deletion, recent-first input, cross-mode persistence',async()=>{
 const db=database(),history=Array.from({length:105},(_,i)=>'Che cosa ricordi della giornata numero '+i+'?');
 const old=D.card(1,'profonde');history.push(old);
 const deck=D.create(db,async()=>old);await deck.migrate(history);
 let sent;
 const {q}=await D.create(db,async(_,h)=>{sent=h;return old;}).draw('all',history.slice(0,100));
 assert.ok(sent.includes(history[0])&&!sent.includes(history[99]));assert.notEqual(q,old);
 assert.notEqual((await deck.draw('profonde',[])).q,old);
 assert.ok(!JSON.stringify([...db.docs]).includes(old));
});
test('rewriting, common prefixes, same theme and wrong formats',async()=>{
 assert.equal(D.norm('Chi tra i due, secondo te, canta di più?'),D.norm('Chi dei due canta di piu?'));
 for(const [a,b] of [['Quale viaggio sogni di fare?','In quale città andresti in vacanza?'],['Quale talento assurdo vorresti avere?','Quale talento assurdo ti piacerebbe avere per un giorno?']]){
 assert.ok(D.clashes(await D.describe(a),[await D.describe(b)]));}
 for(const k of D.kinds)for(const q of ['Chi è Andrea secondo te?','Cosa faresti? E perché?',''])assert.ok(!D.valid(q,k));
 assert.ok(!D.valid('Preferisci mare o montagna?','si'));
});
test('AI offline: deck exhaustion never causes a recycle',async()=>{
 const db=database(),deck=D.create(db,async()=>{throw Error('offline')});
 const seen=new Set();
 for(const kind of D.kinds){for(let i=0;i<(kind==='flag'?142:143);i++){const {q}=await deck.draw(kind,[]);assert.ok(!seen.has(q));seen.add(q);}
 await assert.rejects(deck.draw(kind,[]),/Nessuna domanda/);}
 assert.equal(seen.size,1000);
});
test('Carte UI and Party share a deck, correct modes and name-only buttons',async()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
 const html=read('carteapp.html');
 assert.equal((html.match(/class="mlt-vote-btn">(Andrea|Emma)<\/button>/g)||[]).length,4);
 const db=database(),noop=()=>{},elements={},calls=[];
 function el(){return {classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{setProperty:noop},value:'',dataset:{},addEventListener:noop,append:noop,appendChild:noop,querySelector:el,querySelectorAll:()=>[],setAttribute:noop,insertAdjacentElement:noop};}
 const ctx={EmmaCardDeck:D,localStorage,document:{documentElement:el(),getElementById:id=>elements[id]||=el(),createElement:el,querySelectorAll:()=>[],addEventListener:noop},navigator:{},console,setTimeout,clearTimeout,AbortController,addEventListener:noop,LoveAuth:{ensurePageAccess:async()=>false},alert:assert.fail,
 firebase:{auth:()=>({currentUser:{getIdToken:async()=>'test'}})},
 fetch:async(_,opts)=>{const {mode}=JSON.parse(opts.body);calls.push(mode);return {ok:true,json:async()=>({success:true,question:'Quale film ti ha fatto cambiare idea sul finale?'})};}};
 ctx.window=ctx;
 vm.createContext(ctx);
 vm.runInContext(read('js/carteapp-part-1.js'),ctx);
 ctx.db=db;
 await vm.runInContext('partySyncReady',ctx);
 vm.runInContext('partyFirestore=db',ctx);
 for(const fn of ['drawNewQuestionCard','drawNewMltCard','drawNewTfCard','drawNewFlagsCard'])await ctx[fn]();
 const questions=ctx.getSavedCards().map(c=>c.q);
 assert.equal(questions.length,4);
 for(let i=1;i<=8;i++){
 const c=await ctx.buildRandomPartyCard(i,[]);
 assert.ok(D.valid(c.question,['dolci','chi','si','flag'][(i-1)%4]));
 questions.push(c.question);
 }
 assert.equal(new Set(questions).size,12);
 assert.ok(calls.some(m=>m.includes('domanda di confronto')));
 assert.ok(calls.some(m=>m.includes('domanda chiusa')));
});
