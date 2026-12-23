const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const scope={window:{},Date,fetch:()=>{throw Error('Network disabled for tests')},AbortController};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-extra-widgets.js'),'utf8'),scope);
const G=scope.window.EmmaExtraWidgets;
const d0=Date.parse('2026-12-23T12:00:00Z'),d1=d0+86400000,t=m=>({toMillis:()=>m});
test('Our Garden: both profiles water once per day; shared growth and decorations',()=>{
 let data=G.waterGardenData({},'Emma',d0,t(d0));assert.equal(data.emmaCount,1);
 assert.throws(()=>G.waterGardenData(data,'Emma',d0,t(d0)),/già annaffiato/);
 data=G.waterGardenData(data,'Andrea',d0,t(d0));assert.equal(G.gardenStats(data,d0).progress,50);
 assert.throws(()=>G.decorateGardenData(data,'pot','rose',t(d0)),/sbloccare/);
 data=G.waterGardenData(data,'Emma',d1,t(d1));data=G.waterGardenData(data,'Andrea',d1,t(d1));
 assert.equal(G.gardenStats(data,d1).level,2);assert.equal(G.gardenStats(data,d1).stage,2);
 data=G.decorateGardenData(data,'pot','rose',t(d1));data=G.decorateGardenData(data,'decor','butterflies',t(d1));
 assert.equal(data.pot,'rose');assert.equal(data.decor,'butterflies');assert.equal(G.gardenStats(data,d1+86400000).watered.Emma,false);
 assert.equal(G.gardenStats(data,d1+86400000*10).level,2);assert.throws(()=>G.waterGardenData(data,'Other',d0,t(d0)));
});
test('Our Garden: untrusted counters and locked decorations are sanitized',()=>{
 const data=G.gardenState({emmaCount:-1,andreaCount:12.5,pot:'cream',decor:'stars'});
 assert.equal(data.emmaCount,0);assert.equal(data.andreaCount,0);assert.equal(data.pot,'terracotta');assert.equal(data.decor,'none');
 assert.equal(G.gardenStats({emmaCount:10,andreaCount:10}).stage,4);
});
test('Date Roulette: authenticated transport, filters, bounded history and strict response contract',async()=>{
 let request;
 const idea={title:'Picnic',description:'Preparate un cestino e passeggiate.',category:'outdoors'};
 const result=await G.requestDateIdea({user:{getIdToken:async()=> 'demo-token'},filters:{setting:'outside',destination:'nature',budget:'free',zone:'Milano'},history:Array.from({length:10},(_,i)=>'idea '+i),fetcher:async(url,options)=>{request={url,options,body:JSON.parse(options.body)};return{ok:true,json:async()=>({success:true,idea})}}});
 assert.equal(result.title,'Picnic');assert.equal(request.body.section,'date-roulette');assert.equal(request.body.filters.destination,'nature');assert.equal(request.body.filters.zone,'Milano');assert.equal(request.body.history.length,8);assert.equal(request.options.headers.Authorization,'Bearer demo-token');
 assert.equal(G.normalizeFilters({setting:'home',zone:'Milano',destination:'nature'}).zone,'');
 assert.equal(G.normalizeIdea({...idea,category:'bad'}),null);
 await assert.rejects(()=>G.requestDateIdea({user:{getIdToken:async()=> 'x'},filters:{},fetcher:async()=>({ok:false,json:async()=>({error:'AI non disponibile'})})}),/AI non disponibile/);
});
test('New widgets: private Firestore paths and images present, without public access',()=>{
 const root=path.join(__dirname,'..'),rules=fs.readFileSync(path.join(root,'firestore.rules'),'utf8');
 assert.match(rules,/match \/emmaPrivateWidgets\/emmaWidget_v1_garden\s*\{\s*allow read: if widgetCouple\(\)/);
 assert.match(rules,/match \/emmaPrivateWidgets\/emmaWidget_v1_date\s*\{\s*allow read: if widgetCouple\(\)/);
 assert.match(rules,/old\.emmaAt\.date\(\) != request\.time\.date\(\)/);
 assert.match(rules,/old\.andreaAt\.date\(\) != request\.time\.date\(\)/);
 for(const asset of ['emma-garden.webp','emma-dates.webp'])assert.equal(fs.readFileSync(path.join(root,'assets',asset)).subarray(8,12).toString(),'WEBP');
});
