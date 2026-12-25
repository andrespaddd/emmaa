const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const scope={window:{}};vm.runInNewContext(fs.readFileSync('js/emma-kitchen.js','utf8'),scope);
const K=scope.window.EmmaKitchen,base={title:'Pizza',ingredients:'200 g farina\nAcqua',steps:'Impasta\nCuoci',prep:10,cook:15,servings:2},a='data:image/jpeg;base64,YQ==',b='data:image/jpeg;base64,Yg==';
test('Kitchen: optional photos, required details, bounded values and independent planned state',()=>{
 const planned=K.recipePayload({...base,status:'planned',favorite:true,date:'2026-12-23',photos:[a]},'Emma',123);
 assert.equal(planned.status,'planned');assert.equal(planned.favorite,false);assert.equal(planned.date,'');
 assert.equal(planned.author,'Emma');assert.equal(planned.photos.length,1);
 const done=K.recipePayload({...base,status:'done',favorite:true,photos:[],date:'2026-12-23',cook:9999},'Andrea',456);
 assert.equal(done.favorite,true);assert.equal(done.cook,1440);assert.equal(done.photos.length,0);
 assert.throws(()=>K.recipePayload({...base,ingredients:''},'Emma'),/ingredienti/);
 assert.equal(K.photosOf({photos:['https://example.com',a,b,a,b]}).length,3);
});
test('Kitchen: favorites are a view of completed recipes; only actual photos rotate every 15 seconds',()=>{
 const rows=[{id:'p',title:'Pasta',status:'planned',favorite:true,photos:[a],updatedAt:10},{id:'r',title:'Risotto',status:'done',favorite:true,photos:[b],updatedAt:9},{id:'z',title:'Pizza',status:'done',favorite:false,photos:[a,b],updatedAt:8},{id:'n',title:'Torta',status:'done',photos:[],updatedAt:7}];
 assert.deepEqual(Array.from(K.sectionRows(rows,'favorites'),r=>r.id),['r']);
 assert.deepEqual(Array.from(K.sectionRows(rows,'planned'),r=>r.id),['p']);
 assert.equal(K.sectionRows(rows,'done').length,3);
 assert.equal(K.recipeCounts(rows).done,3);assert.equal(K.recipeCounts(rows).planned,1);
 const next=rows.map(r=>r.id==='p'?{...r,status:'done'}:r);assert.equal(K.recipeCounts(next).done,4);assert.equal(K.recipeCounts(next).planned,0);
 assert.deepEqual(Array.from(K.slideRows(rows),r=>r.key),['r:0','z:0','z:1']);assert.equal(K.ROTATE_MS,15000);
});
test('Kitchen: rules restrict collection and validate both creates and updates; assets versioned',()=>{
 const rules=fs.readFileSync('firestore.rules','utf8'),home=fs.readFileSync('home.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
 assert.match(rules,/match \/emmaKitchenRecipes_v1\/\{recipeId\} \{\s*allow read: if widgetCouple\(\)/);
 assert.match(rules,/allow create: if widgetCouple\(\) && kitchenShape\(request.resource.data\)/);
 assert.match(rules,/allow update: if widgetCouple\(\) && kitchenShape\(request.resource.data\)/);
 for(const file of [home,sw]){assert.match(file,/emma-kitchen\.js\?v=3/);assert.match(file,/emma-kitchen\.css\?v=2/);}
});
