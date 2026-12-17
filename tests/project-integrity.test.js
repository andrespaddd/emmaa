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



test('Album: editor senza API native, fullscreen o rotazione forzata', () => {
  const editor = read('js/album-pages.js');
  const interaction = read('js/album-interaction.js');
  const html = read('cuoreapp.html');
  const manifest = JSON.parse(read('manifest.json'));
  for (const source of [editor, interaction]) {
    assert.doesNotMatch(source, /\b(?:prompt|alert|confirm)\s*\(/i);
    assert.doesNotMatch(source, /requestFullscreen|webkitRequestFullscreen|orientation\.lock|lockOrientation|screen\.orientation|orientationchange|album-force-landscape|album-rotate-notice/i);
  }
  assert.equal((editor.match(/makeButton\('Aggiungi \/ modifica titolo'/g) || []).length, 1);
  assert.doesNotMatch(editor, /dblclick|double.?click/i);
  assert.match(html, /album-pages\.js\?v=album-pages-22/);
  assert.doesNotMatch(html, /requestFullscreen|webkitRequestFullscreen|screen\.orientation\.lock/);
  assert.equal(manifest.orientation, undefined, 'La PWA non deve imporre l’orientamento a tutte le sezioni');
  assert.match(interaction, /document\.body\.classList\.add\('album-reading-mode'\)/);
  assert.match(interaction, /const restoreKeyAfterNo=\(\)=>\{if\(!opening&&active\(\)\)/);
  assert.match(editor, /className='album-native-dialog'/);
  assert.match(editor, /dialogOk\.textContent='Salva'/);
});

test('Album: rotazione virtuale del libro e pagina introduttiva immediata', () => {
  const html = read('cuoreapp.html');
  const cover = read('css/album-cover.css');
  const pages = read('css/album-pages.css');
  const editor = read('js/album-pages.js');
  const interaction = read('js/album-interaction.js');
  assert.doesNotMatch(html, /album-turn-phone-notice|Ruota il telefono/);
  assert.doesNotMatch(editor, /album-book-intro|albumRotateBookBtn|stage\.appendChild\(intro\)/);
  assert.match(editor, /className='album-engraved-intro'/);
  assert.match(editor, /Premi il pulsante per ruotare virtualmente il libro in orizzontale/);
  assert.match(editor, /Visualizza in orizzontale/);
  assert.match(pages, /#albumPanel \.album-book-page\.single\{\s*background:#fff!important/);
  assert.match(editor, /class="album-engraved-turn"/);
  assert.match(pages, /\.album-book-page\.single\{grid-column:1 \/ -1!important;border-radius:8px!important;background:#fff!important/);
  assert.match(pages, /\.album-cover-book\.is-open::before,[\s\S]*?background:#fff!important/);
  assert.match(editor, /Premi il pulsante per ruotare virtualmente il libro in orizzontale/);
  assert.match(editor, /Ruota il libro/);
  assert.match(editor, /page\.appendChild\(engraved\)/);
  assert.match(editor, /album-virtual-landscape/);
  assert.match(editor, /Torna alla vista iniziale/);
  assert.match(cover, /\.album-book-intro\{display:none!important\}/);
  assert.match(pages, /body\.album-virtual-landscape #albumPanel \.album-editor-toolbar\{display:none!important\}/);
  assert.match(pages, /body\.album-virtual-landscape #albumPanel \.album-cover-book\{left:50%!important;top:50%!important/);
  assert.match(pages, /rotate\(90deg\)/);
  assert.match(pages, /body\.album-virtual-landscape/);
  assert.ok(interaction.includes('album-virtual-landscape'));
  for (const source of [cover, pages, editor, interaction]) {
    assert.doesNotMatch(source, /requestFullscreen|orientation\.lock|screen\.orientation\.lock/);
  }
});
