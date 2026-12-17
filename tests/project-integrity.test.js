const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const pages = ['index.html', 'app.html', 'home.html', 'carteapp.html', 'cuoreapp.html', 'giochiapp.html'];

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



test('Album: chiave, prima pagina attiva e dediche sul retro', () => {
  const editor = read('js/album-pages.js');
  const interaction = read('js/album-interaction.js');
  const html = read('cuoreapp.html');
  const manifest = JSON.parse(read('manifest.json'));
  for (const source of [editor, interaction]) {
    assert.doesNotMatch(source, /\b(?:prompt|alert|confirm)\s*\(/i);
    assert.doesNotMatch(source, /requestFullscreen|webkitRequestFullscreen|orientation\.lock|lockOrientation|screen\.orientation|orientationchange|album-force-landscape|album-rotate-notice/i);
  }
  assert.match(editor, /emma_album_pages_v1/);
  assert.match(editor, /dataURL/);
  assert.match(editor, /photo\.dedication/);
  assert.match(editor, /album-photo-flip/);
  assert.match(editor, /album-intro-add/);
  assert.match(editor, /album-orientation-intro/);
  assert.match(editor, /if\(index===0\)return\[0,1\]/);
  assert.match(interaction, /albumDraggableKey/);
  assert.match(interaction, /albumUnlockYes/);
  assert.match(interaction, /album-reading-mode/);
  assert.match(interaction, /window\\.parent/);
  assert.match(html, /album-cover\.css\?v=album-27/);
  assert.match(html, /album-pages\.css\?v=album-pages-29/);
  assert.match(html, /album-interaction\.js\?v=album-22/);
  assert.match(html, /album-pages\.js\?v=album-pages-27/);
  assert.equal(manifest.orientation, undefined, 'La PWA non deve imporre l’orientamento a tutte le sezioni');
});

test('Album: prima pagina utilizzabile, pagine affiancate e uscita dall’album', () => {
  const html = read('cuoreapp.html');
  const cover = read('css/album-cover.css');
  const pages = read('css/album-pages.css');
  const editor = read('js/album-pages.js');
  const interaction = read('js/album-interaction.js');
  const sw = read('sw.js');
  assert.match(html, /album-cover-hint/);
  assert.match(editor, /Aggiungi la prima foto/);
  assert.match(editor, /Pagina iniziale/);
  assert.match(pages, /\.album-book-spread\.is-single/);
  assert.match(pages, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(pages, /album-reading-room\.is-rotated/);
  assert.match(editor, /window\.matchMedia\('\(orientation: landscape\)'\)/);
  assert.match(interaction, /albumExitButton/);
  assert.match(cover, /body\.album-reading-mode \.liquid-dock-container/);
  assert.match(sw, /love-app-v232/);
  for (const source of [cover, pages, editor, interaction]) {
    assert.doesNotMatch(source, /requestFullscreen|orientation\.lock|screen\.orientation\.lock/);
  }
});


test('Album: sincronizzazione Firebase condivisa e massimo quattro foto per pagina', () => {
  const editor = read('js/album-pages.js');
  const html = read('cuoreapp.html');
  const sw = read('sw.js');
  assert.match(editor, /album_page_v1_/);
  assert.match(editor, /album_meta_v1/);
  assert.match(editor, /onSnapshot/);
  assert.match(editor, /batch\.commit/);
  assert.match(editor, /page\.photos\.length>=4/);
  assert.match(editor, /760\/Math\.max/);
  assert.match(html, /album-pages\.js/);
  assert.match(sw, /album-pages\.js/);
});
