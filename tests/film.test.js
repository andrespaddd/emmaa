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
 for(const f of [home,sw]){assert.match(f,/emma-film\.js\?v=1/);assert.match(f,/emma-film\.css\?v=1/)}
});
