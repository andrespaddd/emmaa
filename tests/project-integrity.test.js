const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const pages = ['index.html', 'app.html', 'home.html', 'carteapp.html', 'cuoreapp.html', 'giochiapp.html', 'album-fase-3.html'];

test('tutte le pagine principali esistono', () => {
  for (const page of pages) assert.ok(fs.existsSync(path.join(root, page)), page);
});

test('gli script JavaScript del progetto hanno sintassi valida', () => {
  const files = ['auth.js', 'sw.js', ...fs.readdirSync(path.join(root, 'js'))
    .filter((name) => name.endsWith('.js')).map((name) => 'js/' + name)];
  files.push('js/page-transitions.js');
  for (const file of files) {
    assert.doesNotThrow(() => new vm.Script(read(file), { filename: file }), file);
  }
});

test('ogni risorsa locale referenziata nelle pagine esiste', () => {
  for (const page of pages) {
    const html = read(page);
    const refs = [
      ...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"'#]+)["']/gi)
    ].map((match) => match[1]);
    for (const ref of refs) {
      if (/^(?:https?:|data:|mailto:|tel:|javascript:|\/\/)/i.test(ref)) continue;
      const clean = decodeURIComponent(ref.split('?')[0]);
      const target = path.resolve(root, path.dirname(page), clean);
      assert.ok(target.startsWith(root + path.sep) || target === root, page + ' -> ' + ref);
      assert.ok(fs.existsSync(target), page + ' -> risorsa mancante: ' + ref);
    }
  }
});

test('tutte le risorse locali della cache iniziale del service worker esistono', () => {
  const sw = read('sw.js');
  const match = sw.match(/const\s+APP_SHELL\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(match, 'APP_SHELL non trovato');
  const refs = [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map((item) => item[1]);
  for (const ref of refs) {
    if (/^https?:\/\//i.test(ref)) continue;
    const clean = decodeURIComponent(ref.replace(/^\.\//, '').split('?')[0].split('#')[0]);
    const target = path.resolve(root, clean);
    assert.ok(fs.existsSync(target), 'Risorsa APP_SHELL mancante: ' + ref);
  }
});

test('i contratti dati e le regole di accesso attesi sono documentati', () => {
  const docs = read('docs/DATI-E-MANUTENZIONE.md');
  const rules = read('firestore.rules');
  for (const collection of ['profileLocks_v1', 'loveAppShared', 'loveGiftShared']) {
    assert.ok(docs.includes(collection), 'Documentazione mancante: ' + collection);
    assert.ok(rules.includes(collection), 'Regole Firestore mancanti: ' + collection);
  }
  assert.match(docs, /non eseguire migrazioni automatiche/i);
});


test('la shell SPA mantiene le quattro sezioni e sincronizza il tema senza polling continuo', () => {
  const shell = read('app.html');
  const router = read('js/page-transitions.js');
  for (const page of ['home.html', 'carteapp.html', 'cuoreapp.html', 'giochiapp.html']) {
    assert.ok(shell.includes(page), 'Sezione SPA mancante: ' + page);
    assert.ok(router.includes(page), 'Rotta SPA mancante: ' + page);
  }
  assert.match(shell, /emma:theme-change/);
  assert.match(shell, /addEventListener\(['"]storage['"]/);
  assert.doesNotMatch(shell, /setInterval\(applyDockTheme/);
});

test('la sezione Red/Green Flag è nella vista All e ha un gruppo Answered dedicato', () => {
  const html = read('carteapp.html');
  const logic = read('js/carteapp-part-1.js');
  const panelAllStart = html.indexOf('id="panelAll"');
  const panelAnsweredStart = html.indexOf('id="panelAnswered"');
  const flagsStart = html.indexOf('id="drawFlagsBanner"');
  assert.ok(panelAllStart >= 0 && panelAnsweredStart > panelAllStart);
  assert.ok(flagsStart > panelAllStart && flagsStart < panelAnsweredStart);
  assert.match(logic, /key:\s*['"]flags['"]/);
});



test('Album fase 3: copertina unica e compatibilità documenti esistenti', () => {
  const bridge = read('js/album-pages.js');
  const interaction = read('js/album-interaction.js');
  const editor = read('album-fase-3.html');
  const html = read('cuoreapp.html');
  const manifest = JSON.parse(read('manifest.json'));
  for (const source of [bridge, interaction, editor]) {
    assert.doesNotMatch(source, /\b(?:prompt|alert|confirm)\s*\(/i);
    assert.doesNotMatch(source, /requestFullscreen|webkitRequestFullscreen|orientation\.lock|lockOrientation|screen\.orientation|album-force-landscape/i);
  }
  assert.match(bridge, /emma_album_pages_v1/);
  assert.match(bridge, /dataURL/);
  assert.match(bridge, /album_phase3_page_v2_/);
  assert.match(bridge, /album_phase3_meta_v2/);
  assert.match(editor, /Gira foto e leggi dedica/);
  assert.match(editor, /makePageText/);
  assert.match(editor, /Aggiungi '\+label/);
  assert.doesNotMatch(editor, /demo:lake|Ripristina solo la demo|id="theme"/);
  assert.doesNotMatch(html, /albumDraggableKey|albumUnlockYes/);
  assert.match(html, /albumPreviewStage/);
  assert.match(interaction, /album-reading-mode/);
  assert.match(interaction, /window\.parent/);
  assert.match(html, /album-cover\.css\?v=album-28/);
  assert.match(html, /album-pages\.css\?v=album-pages-32/);
  assert.match(html, /album-interaction\.js\?v=album-23/);
  assert.match(html, /album-pages\.js\?v=album-pages-34/);
  assert.equal(manifest.orientation, undefined, 'La PWA non deve imporre l’orientamento a tutte le sezioni');
});

test('Album fase 3: orientamento, uscita e cache', () => {
  const html = read('cuoreapp.html');
  const cover = read('css/album-cover.css');
  const pages = read('css/album-pages.css');
  const editor = read('album-fase-3.html');
  const bridge = read('js/album-pages.js');
  const sw = read('sw.js');
  assert.match(editor, /preview-stage/);
  assert.match(editor, /rotate\(90deg\)/);
  assert.match(editor, /--logical-h/);
  assert.match(editor, /orientationHost/);
  assert.match(editor, /host.addEventListener\('orientationchange'/);
  assert.match(bridge, /function morph\(/);
  assert.doesNotMatch(pages, /transition:top \./);
  assert.match(editor, /Aggiungi foto/);
  assert.match(editor, /is-spread/);
  assert.match(editor, /matchMedia\('\(orientation: landscape\)'\)/);
  assert.match(editor, /emmaRomanticTheme_v1/);
  assert.match(editor, /Esci dall’album/);
  assert.match(bridge, /event.source!==frame.contentWindow/);
  assert.match(bridge, /emma:album:open/);
  assert.match(bridge, /function mount\(/);
  assert.doesNotMatch(bridge, /frame\?\.remove\(/);
  assert.match(bridge, /emma:album:exit/);
  assert.match(bridge, /send\('closing'\)/);
  assert.match(pages, /emma-album-phase3-frame/);
  assert.match(cover, /body\.album-reading-mode \.liquid-dock-container/);
  assert.match(sw, /love-app-v243/);
  assert.match(sw, /album-fase-3\.html\?v=7/);
  const inline = editor.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(inline);
  assert.doesNotThrow(()=>new vm.Script(inline[1]));
});

test('Album fase 3: migrazione non distruttiva e transazioni condivise', () => {
  const bridge = read('js/album-pages.js');
  const editor = read('album-fase-3.html');
  const sw = read('sw.js');
  assert.match(bridge, /where\('type','==','albumPage'\)/);
  assert.match(bridge, /onSnapshot/);
  assert.match(bridge, /runTransaction/);
  assert.match(bridge, /m.data\(\).revision!==revision/);
  assert.doesNotMatch(bridge, /tx\.delete|batch\.delete/);
  assert.match(editor, /p\.photos\.length>=4/);
  assert.match(editor, /175000/);
  assert.match(sw, /album-pages\.js/);
  // Isola e verifica la migrazione senza connettersi a Firebase.
  const source = bridge.replace('let frame=null,', 'globalThis.migrateForTest=migrate;let frame=null,');
  const stub={style:{setProperty(){}}};
  const context={document:{getElementById:()=>stub,body:{dataset:{}},addEventListener(){}},window:{addEventListener(){}},TextEncoder,crypto:require('node:crypto').webcrypto};
  vm.createContext(context);vm.runInContext(source,context);
  const original={pages:[{title:'Copertina',photos:[{src:'data:image/jpeg;base64,abc',title:'Foto copertina',dedication:'Per te'}]},{title:'Prima',photos:['data:image/jpeg;base64,def']},{title:'Seconda',photos:[]}]};
  const before=JSON.stringify(original),result=context.migrateForTest(original);
  assert.equal(JSON.stringify(original),before);
  assert.equal(result.cover.title,'Copertina');
  assert.equal(result.pages[1].photos[0].dedication,'Per te');
  assert.equal(result.pages[2].photos[0].src,'data:image/jpeg;base64,def');
  assert.equal((result.pages.length-1)%2,0);
});
