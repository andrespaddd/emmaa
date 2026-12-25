const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const repo = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(repo,'js/romantic-theme.js'),'utf8');
const KEY = 'emmaRomanticTheme_v1';
function setup(initial, isDark=false, blocked=false, animated=false, reduced=false) {
  let saved = initial;
  const root = {dataset:{}};
  const media = {matches:isDark,addEventListener(_,fn){this.change=fn;}};
  const doc = {}, win = {}, transitions = [];
  const motion = {matches:reduced};
  const meta = {setAttribute(_,v){this.content=v;}};
  const buttons = ['light','dark','system'].map(mode=>({dataset:{emmaThemeChoice:mode},setAttribute(_,v){this.pressed=v;}}));
  const document = {documentElement:root,querySelector:()=>meta,querySelectorAll:()=>buttons,addEventListener:(name,fn)=>doc[name]=fn};
  if(animated)document.startViewTransition=callback=>{let done;const finished=new Promise(r=>done=r);const transition={callback,finished,ready:Promise.resolve(),skipped:false,skipTransition(){this.skipped=true;},finish(){callback();done();}};transitions.push(transition);return transition;};
  const window = {matchMedia:q=>q.includes('reduced-motion')?motion:media,addEventListener:(name,fn)=>win[name]=fn};
  const localStorage = {getItem(key){assert.equal(key,KEY);if(blocked) throw Error();return saved;},setItem(key,value){assert.equal(key,KEY);if(blocked)throw Error();saved=value;}};
  vm.runInNewContext(source,{window,document,localStorage});
  return {root,meta,buttons,media,doc,win,transitions,document,saved:()=>saved,external(v){saved=v;win.storage({key:KEY});},
    choose(mode){doc.click({target:{closest:()=>({dataset:{emmaThemeChoice:mode}})}});}};
}
test('system theme follows preference and updates status',()=>{
  const s=setup(null,true);
  assert.equal(s.root.dataset.emmaTheme,'dark');
  assert.equal(s.buttons[2].pressed,'true');
  s.media.matches=false;s.media.change();
  assert.equal(s.root.dataset.emmaTheme,'light');
  assert.equal(s.meta.content,'#fff3f6');
});
test('explicit theme persists and ignores OS changes',()=>{
  const s=setup(null,false);
  s.choose('dark');
  assert.equal(s.saved(),'dark');
  assert.equal(s.root.dataset.emmaTheme,'dark');
  assert.equal(s.buttons[1].pressed,'true');
  s.media.change();
  assert.equal(s.root.dataset.emmaTheme,'dark');
  s.choose('system');
  assert.equal(s.root.dataset.emmaTheme,'light');
});
test('saved, invalid and cross-frame preferences resolve correctly',()=>{
  const s=setup('invalid',false);
  assert.equal(s.root.dataset.emmaThemeMode,'system');
  s.external('dark');
  assert.equal(s.root.dataset.emmaTheme,'dark');
  s.external(null);
  assert.equal(s.root.dataset.emmaTheme,'light');
  const reload=setup('light',true);
  assert.equal(reload.root.dataset.emmaTheme,'light');
});
test('appearance works even if storage is blocked',()=>{
  const s=setup(null,false,true);
  s.choose('dark');
  assert.equal(s.root.dataset.emmaTheme,'dark');
});
test('theme loads on app pages and stays out of gift and games',()=>{
  for (const name of ['app.html','home.html','carteapp.html','cuoreapp.html']) {
    const html=fs.readFileSync(path.join(repo,name),'utf8');
    assert.match(html,/js\/romantic-theme\.js/);
    assert.match(html,/css\/romantic-glass\.css/);
  }
  for(const name of ['index.html','giochiapp.html']) {
    assert.doesNotMatch(fs.readFileSync(path.join(repo,name),'utf8'),/romantic-(theme|glass)/);
  }
  const sw=fs.readFileSync(path.join(repo,'sw.js'),'utf8');
  assert.match(sw,/romantic-theme\.js/);
  assert.match(sw,/romantic-glass\.css/);
});

test('Il selettore usa una sola pillola scorrevole e non tre sfondi indipendenti',()=>{
 const css=fs.readFileSync(path.join(repo,'css/romantic-glass.css'),'utf8');
 assert.match(css,/\.emma-theme-options::before\s*\{[^}]*transform:translate3d\(var\(--theme-pill-offset\),0,0\)/);
 assert.match(css,/data-emma-theme-mode="dark"[^\n]*--theme-pill-offset:calc\(100% \+ 4px\)/);
 assert.match(css,/data-emma-theme-mode="system"[^\n]*--theme-pill-offset:calc\(200% \+ 8px\)/);
 assert.match(css,/button\[aria-pressed="true"\][^\n]*background:transparent/);
});
test('Il cambio di palette anima soltanto la scelta esplicita e non la sincronizzazione da un altro frame',async()=>{
 const s=setup('light',false,false,true);
 s.choose('system');assert.equal(s.transitions.length,0);assert.equal(s.root.dataset.emmaThemeMode,'system');
 s.choose('dark');assert.equal(s.transitions.length,1);assert.equal(s.saved(),'dark');assert.equal(s.root.dataset.emmaThemeTransition,'true');
 s.transitions[0].finish();await Promise.resolve();assert.equal(s.root.dataset.emmaTheme,'dark');assert.equal(s.root.dataset.emmaThemeTransition,undefined);
 s.external('light');assert.equal(s.transitions.length,1);assert.equal(s.root.dataset.emmaTheme,'light');
});
test('Tocchi rapidi e movimento ridotto: ultimo tema applicato, niente snapshot obsoleti',async()=>{
 const s=setup('light',false,false,true);s.choose('dark');s.choose('system');
 assert.equal(s.transitions[0].skipped,true);assert.equal(s.root.dataset.emmaThemeMode,'system');
 s.transitions[0].finish();await Promise.resolve();assert.equal(s.root.dataset.emmaTheme,'light');assert.equal(s.root.dataset.emmaThemeMode,'system');
 const reduced=setup('light',false,false,true,true);reduced.choose('dark');assert.equal(reduced.transitions.length,0);assert.equal(reduced.root.dataset.emmaTheme,'dark');
 const hidden=setup('light',false,false,true);hidden.document.hidden=true;hidden.choose('dark');assert.equal(hidden.transitions.length,0);assert.equal(hidden.root.dataset.emmaTheme,'dark');
});
