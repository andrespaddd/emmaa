(() => {
  'use strict';
  const PAGE_ORDER = ['app.html', 'carteapp.html', 'cuoreapp.html', 'giochiapp.html'];
  const currentFile = location.pathname.split('/').pop() || 'app.html';
  const currentIndex = Math.max(0, PAGE_ORDER.indexOf(currentFile));
  const savedDirection = sessionStorage.getItem('emma-page-direction');
  if (savedDirection) {
    document.documentElement.dataset.pageDirection = savedDirection;
    sessionStorage.removeItem('emma-page-direction');
  }
  window.navigateAppPage = function (target) {
    const targetUrl = PAGE_ORDER[Number(target)];
    if (!targetUrl || Number(target) === currentIndex) return;
    const direction = Number(target) > currentIndex ? 'forward' : 'backward';
    // Imposta la direzione anche sul documento in uscita: serve per animare
    // correttamente sia la pagina che lascia lo schermo sia quella in arrivo.
    document.documentElement.dataset.pageDirection = direction;
    sessionStorage.setItem('emma-page-direction', direction);
    location.assign('./' + targetUrl);
  };
  // Scalda in background le pagine vicine: il click non deve aspettare il primo download.
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => PAGE_ORDER.forEach((file) => {
      if (file !== currentFile) {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = './' + file;
        link.as = 'document';
        document.head.appendChild(link);
      }
    }), { timeout: 1200 });
  } else {
    setTimeout(() => PAGE_ORDER.forEach((file) => {
      if (file !== currentFile) {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = './' + file;
        link.as = 'document';
        document.head.appendChild(link);
      }
    }), 700);
  }
})();