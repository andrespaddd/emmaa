const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const repo = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(repo,'js/romantic-theme.js'),'utf8');
const KEY = 'emmaRomanticTheme_v1';
function setup(initial, isDark=false, blocked=false) {
  let saved = initial;
  const root = {dataset:{}};
  const media = {matches:isDark,addEventListener(_,fn){this.change=fn;}};
  const doc = {}, win = {};
  const meta = {setAttribute(_,v){this.content=v;}};
  const buttons = ['light','dark','system'].map(mode=>({dataset:{emmaThemeChoice:mode},setAttribute(_,v){this.pressed=v;}}));
  const document = {documentElement:root,querySelector:()=>meta,querySelectorAll:()=>buttons,addEventListener:(name,fn)=>doc[name]=fn};
  const window = {matchMedia:()=>media,addEventListener:(name,fn)=>win[name]=fn};
  const localStorage = {getItem(key){assert.equal(key,KEY);if(blocked) throw Error();return saved;},setItem(key,value){assert.equal(key,KEY);if(blocked)throw Error();saved=value;}};
  vm.runInNewContext(source,{window,document,localStorage});
  return {root,meta,buttons,media,doc,win,saved:()=>saved,external(v){saved=v;win.storage({key:KEY});},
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
