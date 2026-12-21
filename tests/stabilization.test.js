const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('regole: nessun accesso anonimo alle collezioni private', () => {
    const rules = read('firestore.rules');
    assert.match(rules, /sign_in_provider != 'anonymous'/);
    assert.match(rules, /request\.auth\.uid in \[/);
    for (const name of ['loveAppShared','loveGiftShared']) {
        assert.match(rules, new RegExp('match /'+name+'/\\{docId\\}\\s*\\{\\s*allow read, write: if signedIn\\(\\);'));
    }
    assert.doesNotMatch(read('js/app-part-1.js'), /signInAnonymously\s*\(/);
});

test('la pagina regalo non sincronizza senza sessione verificata', () => {
    const src = read('js/index-part-1.js');
    assert.match(src, /LoveAuth\.validateCurrentSession\(\)\.catch\(\(\) => false\)/);
    assert.match(src, /firebaseCloudReady = !!firestoreDb && allowed/);
});

test('tutti i CSS e JS locali versionati sono precaricati con URL esatto', () => {
    const sw = read('sw.js');
    const shell = sw.match(/const APP_SHELL = \[([\s\S]*?)\];/)[1];
    const urls = new Set([...shell.matchAll(/'([^']+)'/g)].map(m=>m[1]));
    for (const file of ['index.html','app.html','home.html','carteapp.html','cuoreapp.html','giochiapp.html']) {
        for (const match of read(file).matchAll(/(?:src|href)="(\.\/[^"]+\.(?:js|css)\?[^"]+)"/g)) {
            assert.ok(urls.has(match[1]), file+' -> '+match[1]);
        }
    }
});

test('installazione cache locale riesce anche quando gli SDK esterni non rispondono', async () => {
    const handlers = {};
    let skip = false, local = false, pending;
    const cache = {
        addAll: async urls => { assert.ok(urls.every(u=>!u.startsWith('https://'))); local=true; },
        add: async () => { throw Error('offline'); }
    };
    vm.runInNewContext(read('sw.js'),{
        self: { addEventListener:(name, fn)=>handlers[name]=fn, skipWaiting:()=>{skip=true;} },
        caches:{open:async()=>cache}
    });
    handlers.install({waitUntil:p=>{pending=p;}});
    await pending;
    assert.equal(local,true);
    assert.equal(skip,true);
});

test('album attende lo snapshot del server prima di inizializzare il cloud', () => {
    const src = read('js/album-pages.js');
    assert.match(src, /includeMetadataChanges:true/);
    const guard = src.indexOf('if(snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites)return;');
    assert.ok(guard>=0 && guard<src.indexOf('if(!cloudInitialised)'));
    assert.match(src, /if\(pagesChanged\)\{lastSavedPages=/);
});

test('ripristino autenticazione gestisce anche callback sincrona', async () => {
    let unsubscribed = 0;
    const storage = new Map([['loveApp_authenticatedRole_v2','Andrea']]);
    const src = read('auth.js');
    const uid = /UID_BY_ROLE = \{ Andrea: '([^']+)'/.exec(src)[1];
    const auth = { currentUser: null, onAuthStateChanged(callback){callback({uid,isAnonymous:false}); return ()=>unsubscribed++;} };
    const firebase = {apps:[{}],auth:()=>auth,firestore:()=>({})};
    const window = {firebase}; window.parent=window;
    vm.runInNewContext(src, {window, firebase, location:{pathname:'/home.html'}, localStorage:{getItem:k=>storage.get(k)},setTimeout,clearTimeout,console});
    assert.equal(await window.LoveAuth.validateCurrentSession(),true);
    assert.equal(unsubscribed,1);
});
