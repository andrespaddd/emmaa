/* Emma Romantic Glass — appearance only. Never writes to Firebase. */
(() => {
  'use strict';
  const KEY = 'emmaRomanticTheme_v1';
  const MODES = ['light', 'dark', 'system'];
  const root = document.documentElement;
  const preference = window.matchMedia('(prefers-color-scheme: dark)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let mode = 'system', revision = 0, activeTransition = null;

  function readMode() {
    try {
      const value = localStorage.getItem(KEY);
      return MODES.includes(value) ? value : 'system';
    } catch (_) { return 'system'; }
  }
  function resolve(value) { return value === 'system' ? (preference.matches ? 'dark' : 'light') : value; }
  function apply(next) {
    mode = MODES.includes(next) ? next : 'system';
    const resolved = resolve(mode);
    root.dataset.emmaTheme = resolved;
    root.dataset.emmaThemeMode = mode;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#261924' : '#fff3f6');
    document.querySelectorAll('[data-emma-theme-choice]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.emmaThemeChoice === mode));
    });
  }
  function update(next, animate = false) {
    next = MODES.includes(next) ? next : 'system';
    const currentRevision = ++revision;
    const wasAnimating = !!activeTransition;
    if (activeTransition) {
      // Un tocco successivo vince, anche se il browser non ha ancora eseguito il callback precedente.
      try { activeTransition.skipTransition(); } catch (_) {}
      activeTransition = null;
      delete root.dataset.emmaThemeTransition;
    }
    mode = next;
    const reduced = reducedMotion.matches || document.body?.classList.contains('profile-reduce-motion');
    if (!animate || wasAnimating || reduced || document.hidden || !document.startViewTransition ||
        root.dataset.emmaTheme === resolve(next)) {
      apply(next);
      return;
    }
    // Cattura solo la vista attiva su un'azione esplicita, senza animare gli iframe in background.
    root.dataset.emmaThemeTransition = 'true';
    try {
      const transition = document.startViewTransition(() => {
        if (currentRevision === revision) apply(next);
      });
      activeTransition = transition;
      const finish = () => {
        if (currentRevision !== revision) return;
        if (root.dataset.emmaThemeMode !== next || root.dataset.emmaTheme !== resolve(next)) apply(next);
        activeTransition = null;
        delete root.dataset.emmaThemeTransition;
      };
      // ready può essere rifiutata se la transizione viene saltata: il tema va comunque applicato.
      transition.ready?.catch(() => {});
      transition.finished.then(finish, finish);
    } catch (_) {
      activeTransition = null;
      delete root.dataset.emmaThemeTransition;
      apply(next);
    }
  }
  function choose(next) {
    if (!MODES.includes(next)) return;
    try { localStorage.setItem(KEY, next); } catch (_) {}
    update(next, true);
  }
  function onSystemChange() { if (mode === 'system') update(mode); }
  apply(readMode());
  if (preference.addEventListener) preference.addEventListener('change', onSystemChange);
  else if (preference.addListener) preference.addListener(onSystemChange);
  window.addEventListener('storage', event => {
    if (event.key === KEY || event.key === null) update(readMode());
  });
  window.addEventListener('pageshow', () => update(readMode()));
  document.addEventListener('DOMContentLoaded', () => update(mode), { once: true });
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-emma-theme-choice]');
    if (button) choose(button.dataset.emmaThemeChoice);
  });
})();
