const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const scope={window:{}};vm.runInNewContext(fs.readFileSync('js/emma-film.js','utf8'),scope);
const F=scope.window.EmmaFilm,m={id:123,title:'Film di prova',year:'2024',poster:'/poster.jpg',backdrop:'/backdrop.jpg',overview:'Trama',runtime:100,trailer:'abcd1234_-X'};
test('Our Film: real catalog id, artwork validation, independent comments, shared status',()=>{
 const first=F.filmData(m,'planned','Emma',{},'Vorrei vederlo',10);assert.equal(first.noteEmma,'Vorrei vederlo');assert.equal(first.noteAndrea,'');
 const next=F.filmData(m,'watched','Andrea',first,'Bello',11);assert.equal(next.author,'Emma');assert.equal(next.noteAndrea,'Bello');assert.equal(next.noteEmma,first.noteEmma);assert.equal(next.status,'watched');
 assert.throws(()=>F.filmData({...m,id:0},'planned','Emma'),/non valido/);
 assert.equal(F.imageUrl('https://bad.example/x.jpg'),'');assert.equal(F.imageUrl('/poster.jpg'),'https://image.tmdb.org/t/p/w342/poster.jpg');
 assert.equal(F.trailerKey('x?bad'),'');
});
test('Our Film: new private collection and cache-busted scripts',()=>{
 const rules=fs.readFileSync('firestore.rules','utf8'),home=fs.readFileSync('home.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
 assert.match(rules,/match \/emmaFilmMovies_v1\/\{movieId\} \{\s*allow read: if widgetCouple\(\)/);
 assert.match(rules,/request.resource.data.noteAndrea == resource.data.noteAndrea/);assert.match(rules,/request.resource.data.noteEmma == resource.data.noteEmma/);
 for(const f of [home,sw]){assert.match(f,/emma-film\.js\?v=3/);assert.match(f,/emma-film\.css\?v=2/)}
});

test('Our Film: prepares one player before Play and shares pending metadata requests',async()=>{
 const source=fs.readFileSync('js/emma-film.js','utf8').replace('return {connect,open,close,renderPreview};','return {connect,open,close,renderPreview,details,trailerArea};');
 let requests=0,resolveFetch;const timers=new Map();let timerId=0;
 function element(tag){return {tag,children:[],isConnected:true,hidden:false,classList:{add(){}},setAttribute(){},addEventListener(){},append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},remove(){this.removed=true}}}
 const context={window:{LoveAuth:{auth:{currentUser:{getIdToken:async()=> 'test'}}}},document:{createElement:element,createTextNode:t=>t,head:element('head')},AbortSignal,fetch(){requests++;return new Promise(r=>resolveFetch=r)},setTimeout(fn){const id=++timerId;timers.set(id,fn);return id},clearTimeout(id){timers.delete(id)}};
 vm.runInNewContext(source,context);const widget=context.window.EmmaFilm.create({node:element,button:element,role:()=> 'Andrea',setStatus(){}});
 const root=element('div');root.parentNode={scrollTop:0};widget.open(root);
 const movie={id:123,title:'Film di prova'};
 const first=widget.details(movie),second=widget.details(movie);assert.equal(first,second);
 await new Promise(setImmediate);assert.equal(requests,1);
 const area=widget.trailerArea(movie);assert.equal(area.children[0].children.length,1);
 resolveFetch({ok:true,json:async()=>({success:true,movie:{...movie,trailer:'abcd1234_-X'}})});
 await first;await new Promise(setImmediate);
 const player=area.children[0].children[1];assert.equal(player.tag,'iframe');assert.match(player.src,/autoplay=0/);assert.equal(player.loading,'eager');assert.equal(requests,1);
 const next=widget.trailerArea(movie,true);await new Promise(setImmediate);assert.equal(player.removed,true);assert.equal(next.children[0].children[1].tag,'iframe');assert.match(next.children[0].children[1].src,/autoplay=1&mute=1/);assert.match(next.children[0].children[1].src,/playsinline=1/);assert.equal(requests,1);
 widget.close();assert.equal(next.children[0].children[1].removed,true);assert.equal(timers.size,0);
});
