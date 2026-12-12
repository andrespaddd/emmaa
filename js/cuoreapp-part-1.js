const STORAGE_KEYS = {
            selectedUser: 'loveApp_selectedUser_v1',
            primaryColor: 'loveApp_primaryColor_v1',
            secondaryColor: 'loveApp_secondaryColor_v1',
            inkMode: 'loveApp_inkMode_v1'
        };

        const PAGE_ROUTES = ['app.html', 'carteapp.html', 'cuoreapp.html', 'giochiapp.html'];
        let activeTab = 2;
        let pillStretchTimeout = null;

        const tabBtns = document.querySelectorAll('.dock-item-btn');
        const liquidPill = document.getElementById('liquidPill');

        function softVibrate(ms = 15) {
            try {
                if (navigator.vibrate) navigator.vibrate(ms);
            } catch (e) {}
        }

        // Sincronizza automaticamente i colori scelti dall'utente nel profilo
        function syncThemeFromStorage() {
            const pHex = localStorage.getItem(STORAGE_KEYS.primaryColor) || '#F4A8C4';
            const sHex = localStorage.getItem(STORAGE_KEYS.secondaryColor) || '#E56B9A';
            const mode = localStorage.getItem(STORAGE_KEYS.inkMode) || 'default';

            const root = document.documentElement;
            root.style.setProperty('--primary-color', pHex);
            root.style.setProperty('--secondary-color', sHex);
            root.style.setProperty('--bg-pink', `color-mix(in srgb, ${pHex} 22%, #FFFFFF)`);
            root.style.setProperty('--orb-1', `color-mix(in srgb, ${pHex} 68%, #FFFFFF)`);
            root.style.setProperty('--orb-2', `color-mix(in srgb, ${sHex} 52%, ${pHex})`);

            if (mode === 'white') {
                root.style.setProperty('--ink-color', '#FFFFFF');
                root.style.setProperty('--ink-soft', 'rgba(255, 255, 255, 0.78)');
            } else if (mode === 'black') {
                root.style.setProperty('--ink-color', '#141416');
                root.style.setProperty('--ink-soft', 'rgba(20, 20, 22, 0.68)');
            } else {
                root.style.setProperty('--ink-color', '#6E1E3B');
                root.style.setProperty('--ink-soft', 'rgba(110, 30, 59, 0.68)');
            }
        }

        function goToAppPage(index) {
            if (index === activeTab) return;
            activeTab = index;

            liquidPill.classList.add('is-stretching');
            clearTimeout(pillStretchTimeout);
            pillStretchTimeout = setTimeout(() => {
                liquidPill.classList.remove('is-stretching');
            }, 230);

            liquidPill.style.transform = `translateX(${index * 100}%)`;

            tabBtns.forEach((btn, idx) => {
                const isSel = idx === index;
                btn.classList.toggle('is-active', isSel);
                btn.setAttribute('aria-selected', isSel ? 'true' : 'false');
            });

            softVibrate(15);
            const targetUrl = PAGE_ROUTES[index];
            if (targetUrl) {
                setTimeout(() => {
                    window.location.href = targetUrl;
                }, 170);
            }
        }

        tabBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-tab'), 10);
                goToAppPage(idx);
            });
        });

        window.addEventListener('storage', syncThemeFromStorage);
        syncThemeFromStorage();

        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
            });
        }
