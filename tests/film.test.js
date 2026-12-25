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
 for(const f of [home,sw]){assert.match(f,/emma-film\.js\?v=6/);assert.match(f,/emma-film\.css\?v=4/)}
});

test('Our Film: reuses one player, keeps Discover audio enabled and shares pending metadata',async()=>{
 const source=fs.readFileSync('js/emma-film.js','utf8').replace('return {connect,open,close,renderPreview};','return {connect,open,close,renderPreview,details,trailerArea,getSurface:()=>feedSurface};');
 let requests=0,resolveFetch;const timers=new Map();let timerId=0,now=Date.now();const players=[];
 function element(tag){return {tag,children:[],isConnected:true,hidden:false,classList:{add(){},remove(){}},setAttribute(){},addEventListener(){},append(...nodes){for(const n of nodes){if(n&&typeof n==='object'){if(n.parentNode)n.parentNode.children=n.parentNode.children.filter(c=>c!==n);n.parentNode=this}this.children.push(n)}},replaceChildren(...nodes){this.children=[];this.append(...nodes)},remove(){this.removed=true;if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this)}}}
 function Player(iframe,options){this.events=options.events;this.muted=true;this.ids=[];this.isMuted=()=>this.muted;this.getVolume=()=>100;this.mute=()=>this.muted=true;this.unMute=()=>this.muted=false;this.loadVideoById=id=>this.ids.push(id);this.pauseVideo=()=>{this.paused=true};this.destroy=()=>{this.destroyed=true};players.push(this)}
 const context={Date:{now:()=>now},window:{YT:{Player},location:{origin:'https://emma.test'},LoveAuth:{auth:{currentUser:{getIdToken:async()=> 'test'}}}},document:{createElement:element,createTextNode:t=>t,head:element('head')},AbortSignal,fetch(){requests++;return new Promise(r=>resolveFetch=r)},setTimeout(fn){const id=++timerId;timers.set(id,fn);return id},clearTimeout(id){timers.delete(id)},setInterval(fn){const id=++timerId;timers.set(id,fn);return id},clearInterval(id){timers.delete(id)}};
 vm.runInNewContext(source,context);const widget=context.window.EmmaFilm.create({node:element,button:(t,fn)=>Object.assign(element('button'),{textContent:t,click:fn}),role:()=> 'Andrea',setStatus(){}});
 const root=element('div');root.parentNode={scrollTop:0};widget.open(root);
 const movie={id:123,title:'Film di prova'};
 const first=widget.details(movie),second=widget.details(movie);assert.equal(first,second);
 await new Promise(setImmediate);assert.equal(requests,1);
 const area=widget.trailerArea(movie);assert.equal(area.children[0].children.length,1);
 resolveFetch({ok:true,json:async()=>({success:true,movie:{...movie,trailer:'abcd1234_-X'}})});
 await first;await new Promise(setImmediate);
 const manual=area.children[0].children[1];assert.equal(manual.tag,'iframe');assert.match(manual.src,/autoplay=0/);assert.equal(manual.loading,'eager');assert.equal(requests,1);
 const feed=widget.trailerArea(movie,true);await new Promise(setImmediate);assert.equal(manual.removed,true);const iframe=feed.children[0].children[1];assert.match(iframe.src,/autoplay=1&mute=1/);assert.match(iframe.src,/playsinline=1/);assert.equal(requests,1);
 const surface=widget.getSurface(),player=players[0];player.events.onReady({target:player});assert.equal(player.muted,true);surface.sound.click();assert.equal(player.muted,false);
 const other={id:124,title:'Altro film',trailer:'efgh5678_-Y'};const next=widget.trailerArea(other,true,surface);await new Promise(setImmediate);assert.equal(feed,next);assert.equal(iframe.removed,undefined);assert.equal(players.length,1);assert.deepEqual(player.ids,[other.trailer]);assert.equal(player.muted,false);assert.equal(player.paused,true);
 player.events.onStateChange({data:1});surface.sound.click();assert.equal(player.muted,true);
 const third={id:125,title:'Terzo film',trailer:'ijkl9012_-Z'};widget.trailerArea(third,true,surface);await new Promise(setImmediate);assert.deepEqual(player.ids,[other.trailer,third.trailer]);assert.equal(player.muted,true);
 player.events.onStateChange({data:1});now+=1000;player.muted=false;const fourth={id:126,title:'Quarto film',trailer:'mnop3456_-A'};widget.trailerArea(fourth,true,surface);await new Promise(setImmediate);assert.deepEqual(player.ids,[other.trailer,third.trailer,fourth.trailer]);assert.equal(player.muted,false,'native audio changes are retained on the following trailer');
 widget.close();assert.equal(player.destroyed,true);assert.equal(iframe.removed,true);assert.equal(timers.size,0);
});

test('Discover history survives a new session without removing already loaded session history',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const titles=[{id:1},{id:2},{id:2},{id:3},{id:4}],empty=F.readDiscoverHistory(storage,'Andrea');
 const session=F.discoverCandidates(titles,empty.seen,[],id=>id===4);
 assert.deepEqual(Array.from(session,m=>m.id),[1,2,3]);
 empty.seen.add(1);empty.seen.add(2);F.writeDiscoverHistory(storage,'Andrea',empty);
 assert.deepEqual(Array.from(session,m=>m.id),[1,2,3],'closing the widget need not remove earlier cards');
 const next=F.readDiscoverHistory(storage,'Andrea');assert.deepEqual(Array.from(next.seen),[1,2]);
 assert.deepEqual(Array.from(F.discoverCandidates(titles,next.seen,[],id=>id===4),m=>m.id),[3],'prefetched but unseen titles remain eligible');
 assert.deepEqual(Array.from(F.discoverCandidates(titles,F.readDiscoverHistory(storage,'Emma').seen,[],id=>id===4),m=>m.id),[1,2,3],'history is per profile');
 const source=fs.readFileSync('js/emma-film.js','utf8');const close=source.slice(source.indexOf('function close(){'),source.indexOf('function open(el)'));assert.doesNotMatch(close,/feed\s*=|feedIndex\s*=/);
});
test('Discover transitions are directional, retain the mounted reel and honor reduced motion',async()=>{
 const source=fs.readFileSync('js/emma-film.js','utf8'),frames=[];let rendered=0;
 const reel={animate(keyframes){frames.push(keyframes);return {finished:Promise.resolve(),cancel(){}}}};
 const ctx=vm.createContext({feedReel:reel,feedAnimation:null,feedIndex:0,motion:()=>true,pauseFeed(){},epoch:1,root:{},render(){rendered++}});
 vm.runInContext(source.slice(source.indexOf('async function slideFeed('),source.indexOf('async function moveFeed('))+';globalThis.slide=slideFeed',ctx);
 await ctx.slide(1,1,1);assert.equal(ctx.feedIndex,1);assert.equal(rendered,1);assert.match(frames[0][1].transform,/-32%/);assert.match(frames[1][0].transform,/,32%,/);
 await ctx.slide(0,-1,1);assert.equal(ctx.feedIndex,0);assert.match(frames[2][1].transform,/,32%,/);assert.match(frames[3][0].transform,/-32%/);
 ctx.motion=()=>false;await ctx.slide(1,1,1);assert.equal(frames.length,4);assert.equal(ctx.feedIndex,1);
});
