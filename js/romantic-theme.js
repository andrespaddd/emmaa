/* Emma Romantic Glass — appearance only. Never writes to Firebase. */
(() => {
  'use strict';
  const KEY = 'emmaRomanticTheme_v1';
  const MODES = ['light', 'dark', 'system'];
  const root = document.documentElement;
  const preference = window.matchMedia('(prefers-color-scheme: dark)');
  let mode = 'system';

  function readMode() {
    try {
      const value = localStorage.getItem(KEY);
      return MODES.includes(value) ? value : 'system';
    } catch (_) { return 'system'; }
  }
  function apply(next) {
    mode = MODES.includes(next) ? next : 'system';
    const resolved = mode === 'system' ? (preference.matches ? 'dark' : 'light') : mode;
    root.dataset.emmaTheme = resolved;
    root.dataset.emmaThemeMode = mode;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#261924' : '#fff3f6');
    document.querySelectorAll('[data-emma-theme-choice]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.emmaThemeChoice === mode));
    });
  }
  function choose(next) {
    if (!MODES.includes(next)) return;
    try { localStorage.setItem(KEY, next); } catch (_) {}
    apply(next);
  }
  function onSystemChange() { if (mode === 'system') apply(mode); }
  apply(readMode());
  if (preference.addEventListener) preference.addEventListener('change', onSystemChange);
  else if (preference.addListener) preference.addListener(onSystemChange);
  window.addEventListener('storage', event => {
    if (event.key === KEY || event.key === null) apply(readMode());
  });
  window.addEventListener('pageshow', () => apply(readMode()));
  document.addEventListener('DOMContentLoaded', () => apply(mode), { once: true });
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-emma-theme-choice]');
    if (button) choose(button.dataset.emmaThemeChoice);
  });
})();
