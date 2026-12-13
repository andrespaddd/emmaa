(() => {
  'use strict';
  const PAGE_ORDER = ['home.html', 'carteapp.html', 'cuoreapp.html', 'giochiapp.html'];
  const currentFile = location.pathname.split('/').pop() || 'home.html';
  const currentIndex = Math.max(0, PAGE_ORDER.indexOf(currentFile));
  const embedded = window.parent !== window;

  // Nella modalità SPA il dock vive nella shell: quello delle pagine viene nascosto.
  if (embedded) {
    document.documentElement.classList.add('emma-embedded-page');
    const style = document.createElement('style');
    style.textContent = 'html.emma-embedded-page body > .liquid-dock-container{display:none!important} html.emma-embedded-page{view-transition-name:none!important}';
    (document.head || document.documentElement).appendChild(style);
  }

  window.navigateAppPage = function (target) {
    const index = Number(target);
    const targetUrl = PAGE_ORDER[index];
    if (!targetUrl || index === currentIndex) return;
    const direction = index > currentIndex ? 'forward' : 'backward';
    if (embedded) {
      window.parent.postMessage({ type: 'emma:navigate', target: index, direction }, location.origin);
      return;
    }
    location.assign('./' + targetUrl);
  };
})();
