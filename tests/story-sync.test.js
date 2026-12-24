const test=require('node:test');
const assert=require('node:assert/strict');
const sync=require('../js/story-sync.js');
const copy=x=>JSON.parse(JSON.stringify(x));
const make=(id,title='',image='',description='')=>({id,title,image,description});
function fakeFirestore(initial={}){
  const values=new Map(Object.entries(initial).map(([k,v])=>[k,copy(v)]));
  const snapshot=(key,view=values)=>({exists:view.has(key),data:()=>view.has(key)?copy(view.get(key)):undefined,metadata:{hasPendingWrites:false,fromCache:false}});
  const ref=id=>({id,get:async()=>snapshot(id),onSnapshot:()=>()=>{}});
  return {
    values,offline:false,
    collection(name){assert.equal(name,'loveGiftShared');return {doc:ref}},
    async runTransaction(fn){
      if(this.offline)throw Error('offline');
      const staged=new Map([...values].map(([k,v])=>[k,copy(v)]));
      let wrote=false;
      const tx={
        async get(ref){assert.equal(wrote,false,'tutte le letture precedono le scritture');return snapshot(ref.id,staged)},
        set(ref,value){wrote=true;if(JSON.stringify(value).length>1048576)throw Error('limite Firestore');staged.set(ref.id,copy(value))},
        delete(ref){wrote=true;staged.delete(ref.id)}
      };
      const result=await fn(tx);
      values.clear();for(const [k,v] of staged)values.set(k,v);
      return result;
    }
  };
}
test('Ricordi: anche oltre il limite del vecchio documento, ogni foto e nuovo regalo si salvano separatamente',async()=>{
  const big='data:image/jpeg;base64,'+'A'.repeat(220000);
  const old=[make('a','Ricordo A',big),make('b','Ricordo B',big),make('c','Ricordo C',big),make('d','Ricordo D',big)];
  const db=fakeFirestore({storySections:{sections:old,updatedAt:123}});
  const cloud=sync.createCloudStore(db);
  assert.deepEqual((await cloud.read()).sections,old);
  assert.equal(db.values.has('storySections_v2'),false,'nessuna migrazione automatica in lettura');
  const next=old.concat(make('e','Nuovo regalo',big),make('f','Altro regalo',big));
  assert.ok(JSON.stringify(next).length>1048576);
  await cloud.commit(sync.diff(old,next));
  assert.deepEqual(db.values.get('storySections'),{sections:old,updatedAt:123},'la copia originale resta integra');
  assert.deepEqual((await cloud.read()).sections,next);
  assert.deepEqual(db.values.get('storySections_v2').ids,['a','b','c','d','e','f']);
  for(const s of next)assert.deepEqual(db.values.get('storySection_v2_'+s.id),s);
});
test('Ricordi: modifica e riordino non cancellano nuovi elementi creati da un altro dispositivo',async()=>{
  const old=[make('a','A'),make('b','B')];
  const db=fakeFirestore({storySections:{sections:old}});
  const cloud=sync.createCloudStore(db);
  await cloud.commit(sync.diff(old,old.concat(make('c','C'))));
  const local=[make('b','B modificato'),make('a','A')];
  const ops=sync.diff(old,local);
  await cloud.commit(ops);
  assert.deepEqual((await cloud.read()).sections,[make('b','B modificato'),make('a','A'),make('c','C')]);
  await cloud.commit(ops); // replay dopo riapertura, nessun duplicato
  assert.deepEqual((await cloud.read()).sections.map(s=>s.id),['b','a','c']);
  await cloud.commit([{kind:'patch',id:'a',values:{description:'Testo sul secondo dispositivo'}}]);
  await cloud.commit([{kind:'patch',id:'a',values:{title:'Titolo sul primo dispositivo'}}]);
  assert.deepEqual((await cloud.read()).sections[1],make('a','Titolo sul primo dispositivo','','Testo sul secondo dispositivo'));
});
test('Ricordi: diario offline, nuovo salvataggio, ripristino e replay idempotente',async()=>{
  const old=[make('a','A')],fresh=old.concat(make('new','Pensierino'));
  const db=fakeFirestore({storySections:{sections:old}});
  const cloud=sync.createCloudStore(db);
  const pending=sync.diff(old,fresh);
  const journal={format:2,sections:fresh,pending,savedAt:2};
  const stale={format:2,sections:old,pending:[],savedAt:1};
  assert.deepEqual(sync.chooseJournal(stale,journal),journal);
  assert.deepEqual(sync.chooseJournal(journal,stale),journal);
  assert.deepEqual(sync.apply(old,journal.pending),fresh);
  db.offline=true;
  await assert.rejects(cloud.commit(journal.pending),/offline/);
  assert.equal(db.values.has('storySections_v2'),false);
  db.offline=false;
  await cloud.commit(journal.pending);
  await cloud.commit(journal.pending);
  assert.deepEqual((await cloud.read()).sections,fresh);
});
test('Ricordi: cancellazione confermata e foto modificate sono atomiche, la copia originale resta',async()=>{
  const old=[make('first','Prima','A'),make('second','Seconda','B')];
  const db=fakeFirestore({storySections:{sections:old}});
  const cloud=sync.createCloudStore(db);
  await cloud.commit([{kind:'patch',id:'first',values:{image:'C'}}]);
  await cloud.commit([{kind:'remove',id:'second'}]);
  assert.deepEqual((await cloud.read()).sections,[make('first','Prima','C')]);
  assert.equal(db.values.has('storySection_v2_second'),false);
  assert.deepEqual(db.values.get('storySections').sections,old);
});
test('Ricordi: compattazione dei tasti non perde le modifiche della coda',()=>{
  const prev=[make('a','A')];
  const ops=[{kind:'patch',id:'a',values:{title:'Al'}},{kind:'patch',id:'a',values:{title:'Alfa',description:'D'}},{kind:'add',item:make('b','B')},{kind:'patch',id:'b',values:{title:'Beta'}}];
  assert.deepEqual(sync.apply(prev,sync.compact(ops)),sync.apply(prev,ops));
  assert.equal(sync.compact(ops).length,2);
});
test('Ricordi: indice mancante o documento incompleto non sovrascrive i dati',async()=>{
  const db=fakeFirestore({storySections_v2:{format:2,ids:['a'],revision:1}});
  const cloud=sync.createCloudStore(db);
  await assert.rejects(cloud.read(),/non è disponibile/);
  await assert.rejects(cloud.commit([{kind:'patch',id:'a',values:{title:'Non perdere'}}]),/non è disponibile/);
  assert.deepEqual(db.values.get('storySections_v2'),{format:2,ids:['a'],revision:1});
});
