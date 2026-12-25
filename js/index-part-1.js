/**
         * ============================================================================
         * 1. ILLUSTRAZIONI VETTORIALI DI DEFAULT
         * ============================================================================
         */
        const DEFAULT_CAT_SVGS = {
            0: `
            <svg viewBox="0 0 140 140" class="w-full h-full overflow-visible">
                <path d="M38 115 L38 82 C28 76 28 60 36 52 L34 32 L52 42 C62 39 78 39 88 42 L106 32 L104 52 C112 60 112 76 102 82 L102 115" 
                      fill="#FFFFFF" stroke="#2D2327" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M32 62 L25 60 M31 70 L24 71 M34 78 L27 81" stroke="#2D2327" stroke-width="3.5" stroke-linecap="round"/>
                <path d="M108 62 L115 60 M109 70 L116 71 M106 78 L113 81" stroke="#2D2327" stroke-width="3.5" stroke-linecap="round"/>
                <polygon points="39,46 38,37 47,43" fill="#FAD2DC"/>
                <polygon points="101,46 102,37 93,43" fill="#FAD2DC"/>
                <circle cx="52" cy="65" r="6.5" fill="#2D2327"/>
                <circle cx="50" cy="63" r="2" fill="#FFFFFF"/>
                <circle cx="88" cy="65" r="6.5" fill="#2D2327"/>
                <circle cx="86" cy="63" r="2" fill="#FFFFFF"/>
                <ellipse cx="42" cy="75" rx="6.5" ry="4" fill="#F8A5BA" opacity="0.85"/>
                <ellipse cx="98" cy="75" rx="6.5" ry="4" fill="#F8A5BA" opacity="0.85"/>
                <path d="M62 68 Q66 72 70 68 Q74 72 78 68" fill="none" stroke="#2D2327" stroke-width="3.2" stroke-linecap="round"/>
                <path d="M64 70 C64 82 76 82 76 70 Z" fill="#F06292" stroke="#2D2327" stroke-width="3" stroke-linejoin="round"/>
            </svg>`,

            1: `
            <svg viewBox="0 0 140 140" class="w-full h-full overflow-visible">
                <path d="M36 118 L36 82 C26 75 27 58 35 50 L36 32 L54 41 C64 38 76 38 86 41 L104 32 L105 50 C113 58 114 75 104 82 L104 118" 
                      fill="#FFFFFF" stroke="#2D2327" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M31 60 L24 58 M30 69 L23 70 M109 60 L116 58 M110 69 L117 70" stroke="#2D2327" stroke-width="3.5" stroke-linecap="round"/>
                <path d="M44 68 L41 118 L57 118 L57 68 Z" fill="#81D4FA" opacity="0.85"/>
                <path d="M83 68 L83 118 L99 118 L96 68 Z" fill="#81D4FA" opacity="0.85"/>
                <circle cx="51" cy="64" r="7.5" fill="#2D2327"/>
                <circle cx="89" cy="64" r="7.5" fill="#2D2327"/>
                <path d="M61 68 Q65.5 73 70 67 Q74.5 73 79 68" fill="none" stroke="#2D2327" stroke-width="3.4" stroke-linecap="round"/>
                <ellipse cx="38" cy="73" rx="5" ry="3.5" fill="#FAD2DC"/>
                <ellipse cx="102" cy="73" rx="5" ry="3.5" fill="#FAD2DC"/>
            </svg>`,

            2: `
            <svg viewBox="0 0 140 140" class="w-full h-full overflow-visible">
                <path d="M35 30 L32 18 M46 25 L45 13 M58 23 L58 11 M70 22 L70 10 M82 23 L82 11 M94 25 L95 13 M105 30 L108 18" 
                      stroke="#2D2327" stroke-width="3.2" stroke-linecap="round"/>
                <path d="M34 95 C26 85 26 62 35 50 L36 33 L54 42 C64 39 76 39 86 42 L104 33 L105 50 C114 62 114 85 106 95 C96 108 44 108 34 95 Z" 
                      fill="#FFFFFF" stroke="#2D2327" stroke-width="4.2" stroke-linejoin="round"/>
                <path d="M37 52 L38 37 L54 45 C64 42 76 42 86 45 L102 37 L103 52 C92 64 48 64 37 52 Z" fill="#C7C2C4"/>
                <path d="M42 66 L58 69" stroke="#2D2327" stroke-width="4" stroke-linecap="round"/>
                <circle cx="50" cy="71" r="4.5" fill="#2D2327"/>
                <path d="M98 66 L82 69" stroke="#2D2327" stroke-width="4" stroke-linecap="round"/>
                <circle cx="90" cy="71" r="4.5" fill="#2D2327"/>
                <path d="M61 74 Q65.5 78 70 73 Q74.5 78 79 74" fill="none" stroke="#2D2327" stroke-width="3.4" stroke-linecap="round"/>
                <ellipse cx="40" cy="80" rx="6" ry="4" fill="#FAD2DC"/>
                <ellipse cx="100" cy="80" rx="6" ry="4" fill="#FAD2DC"/>
            </svg>`,

            3: `
            <svg viewBox="0 0 140 140" class="w-full h-full overflow-visible">
                <path d="M42 112 C34 104 32 82 37 64 L36 36 L54 45 C64 42 76 42 86 45 L104 36 L103 64 C108 82 106 104 98 112 C90 118 82 116 78 110 C73 114 67 114 62 110 C58 116 50 118 42 112 Z" 
                      fill="#FFFFFF" stroke="#2D2327" stroke-width="4" stroke-linejoin="round"/>
                <ellipse cx="52" cy="66" rx="7.5" ry="6" fill="#FFFFFF" stroke="#2D2327" stroke-width="3"/>
                <circle cx="53" cy="66" r="4" fill="#2D2327"/>
                <circle cx="51" cy="64" r="1.8" fill="#FFFFFF"/>
                <ellipse cx="88" cy="66" rx="7.5" ry="6" fill="#FFFFFF" stroke="#2D2327" stroke-width="3"/>
                <circle cx="87" cy="66" r="4" fill="#2D2327"/>
                <circle cx="85" cy="64" r="1.8" fill="#FFFFFF"/>
                <path d="M43 69 Q36 74 42 78 Q46 75 43 69 Z" fill="#81D4FA" stroke="#2D2327" stroke-width="2"/>
                <path d="M97 69 Q104 74 98 78 Q94 75 97 69 Z" fill="#81D4FA" stroke="#2D2327" stroke-width="2"/>
                <path d="M62 72 L70 67 L78 72" fill="none" stroke="#2D2327" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M66 75 Q70 73 74 75" fill="none" stroke="#2D2327" stroke-width="2.5" stroke-linecap="round"/>
            </svg>`,

            4: `
            <svg viewBox="0 0 140 140" class="w-full h-full overflow-visible">
                <path d="M26 52 L20 48 M24 64 L17 64 M114 52 L120 48 M116 64 L123 64" stroke="#2D2327" stroke-width="3.2" stroke-linecap="round"/>
                <path d="M42 108 C30 96 30 66 38 50 L38 32 L56 41 C65 38 75 38 84 41 L102 32 L102 50 C110 66 110 96 98 108 C86 118 54 118 42 108 Z" 
                      fill="#FFFFFF" stroke="#2D2327" stroke-width="4.2" stroke-linejoin="round"/>
                <ellipse cx="46" cy="116" rx="8" ry="4.5" fill="#F06292" stroke="#AD1457" stroke-width="2" transform="rotate(-15 46 116)"/>
                <ellipse cx="94" cy="116" rx="8" ry="4.5" fill="#F06292" stroke="#AD1457" stroke-width="2" transform="rotate(15 94 116)"/>
                <path d="M44 58 L54 55" stroke="#2D2327" stroke-width="4" stroke-linecap="round"/>
                <path d="M96 58 L86 55" stroke="#2D2327" stroke-width="4" stroke-linecap="round"/>
                <path d="M63 54 C63 68 77 68 77 54 Z" fill="#F06292" stroke="#2D2327" stroke-width="3" stroke-linejoin="round"/>
                <path d="M48 76 C44 66 56 62 60 72 C62 78 54 84 48 76 Z" fill="#FFFFFF" stroke="#2D2327" stroke-width="3.5"/>
                <path d="M92 76 C96 66 84 62 80 72 C78 78 86 84 92 76 Z" fill="#FFFFFF" stroke="#2D2327" stroke-width="3.5"/>
                <ellipse cx="42" cy="65" rx="6" ry="3.5" fill="#F8A5BA"/>
                <ellipse cx="98" cy="65" rx="6" ry="3.5" fill="#F8A5BA"/>
            </svg>`
        };

        const CAT_LEVELS_META = [
            { id: 0, label: "0% — Iniziale", desc: "How much do you love me?" },
            { id: 1, label: "1% - 25% — Piange", desc: "Only that much?" },
            { id: 2, label: "26% - 49% — Arrabbiato", desc: "That hurts..." },
            { id: 3, label: "50% - 99% — Supplicante", desc: "Half? Seriously?" },
            { id: 4, label: "100%+ — Esultante", desc: "Correct answer!" }
        ];

        // ============================================================================
        // LETTURA EVENTUALI DATI INCORPORATI NELL'HTML (PER CONDIVISIONE UNIVERSALE)
        // ============================================================================
        let EMBEDDED_SNAPSHOT = null;
        try {
            const embEl = document.getElementById('embeddedGiftData');
            if (embEl && embEl.textContent && embEl.textContent.trim() !== 'null') {
                EMBEDDED_SNAPSHOT = JSON.parse(embEl.textContent);
            }
        } catch (e) {}

        // ============================================================================
        // DATABASE PERSISTENTE UNIFICATO (IndexedDB + localStorage di backup)
        // ============================================================================
        const UNIFIED_DB_NAME = 'LoveGiftPersistentDB_v1';
        const UNIFIED_DB_STORE = 'kvStore';

        function openUnifiedDB() {
            return new Promise((resolve, reject) => {
                if (!window.indexedDB) {
                    reject(new Error('IndexedDB non supportato'));
                    return;
                }
                const req = indexedDB.open(UNIFIED_DB_NAME, 1);
                req.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains(UNIFIED_DB_STORE)) {
                        db.createObjectStore(UNIFIED_DB_STORE);
                    }
                };
                req.onsuccess = (e) => resolve(e.target.result);
                req.onerror = (e) => reject(e.target.error);
            });
        }

        async function idbSet(key, val) {
            try {
                const db = await openUnifiedDB();
                await new Promise((resolve, reject) => {
                    const tx = db.transaction(UNIFIED_DB_STORE, 'readwrite');
                    tx.objectStore(UNIFIED_DB_STORE).put(JSON.parse(JSON.stringify(val)), key);
                    tx.oncomplete = () => resolve();
                    tx.onerror = (e) => reject(e.target.error);
                    tx.onabort = (e) => reject(e.target.error);
                });
                db.close();
                return true;
            } catch (e) { return false; }
        }

        async function idbGet(key) {
            try {
                const db = await openUnifiedDB();
                return await new Promise((resolve, reject) => {
                    const tx = db.transaction(UNIFIED_DB_STORE, 'readonly');
                    const req = tx.objectStore(UNIFIED_DB_STORE).get(key);
                    req.onsuccess = () => resolve(req.result ?? null);
                    req.onerror = (e) => reject(e.target.error);
                });
            } catch (e) {
                return null;
            }
        }

        if (navigator.storage && navigator.storage.persist) {
            navigator.storage.persist().catch(() => {});
        }

        // ============================================================================
        // FIREBASE FIRESTORE CLOUD SYNC (SINCRONIZZAZIONE ISTANTANEA SU TUTTI I DISPOSITIVI)
        // ============================================================================
        const FIREBASE_CONFIG = {
            apiKey: "AIzaSyDGJJmtg_1k-_0ujE37oYqSTRPf_qhkmLo",
            authDomain: "emmaa-b13f5.firebaseapp.com",
            projectId: "emmaa-b13f5",
            storageBucket: "emmaa-b13f5.firebasestorage.app",
            messagingSenderId: "382176543301",
            appId: "1:382176543301:web:ff13e15f8e680c4016592c"
        };

        let firestoreDb = null;
        let firebaseCloudReady = false;
        let isApplyingRemoteCloudUpdate = false;

        try {
            if (window.firebase) {
                if (!firebase.apps || firebase.apps.length === 0) {
                    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
                }
                firestoreDb = firebase.firestore();
                // Il cloud viene abilitato soltanto dopo la verifica della sessione.
            }
        } catch (fbErr) {
            console.warn("Firebase init warning:", fbErr);
        }

        function getCloudDocRef(docName) {
            if (!firestoreDb) return null;
            return firestoreDb.collection('loveGiftShared').doc(docName);
        }

        function getAlbumPageCloudRef(pageIdx) {
            if (!firestoreDb) return null;
            return firestoreDb.collection('loveGiftShared').doc('album_page_' + pageIdx);
        }

        async function pushCloudDoc(docName, payload) {
            const ref = getCloudDocRef(docName);
            if (!ref) return false;
            try {
                await ref.set({
                    ...payload,
                    updatedAt: Date.now()
                }, { merge: true });
                return true;
            } catch (e) {
                console.warn("Cloud write error (" + docName + "):", e);
                return false;
            }
        }

        let customCatImages = {};
        let currentCatState = -1;
        let celebrationRunning = false;
        let celebrationTimers = [];

        if (EMBEDDED_SNAPSHOT && EMBEDDED_SNAPSHOT.customCatImages) {
            customCatImages = { ...EMBEDDED_SNAPSHOT.customCatImages };
        }
        try {
            const saved = localStorage.getItem('loveMeterCustomCats_v1');
            if (saved) customCatImages = { ...customCatImages, ...JSON.parse(saved) };
        } catch (e) {}

        idbGet('customCatImages').then(res => {
            if (res && Object.keys(res).length > 0) {
                customCatImages = { ...customCatImages, ...res };
                if (currentCatState >= 0) renderCatVisual(currentCatState);
            }
        });

        // Elementi DOM
        const screen1 = document.getElementById('screen1');
        const screen2 = document.getElementById('screen2');
        const screen3 = document.getElementById('screen3');
        const screen4 = document.getElementById('screen4');
        const startBtn = document.getElementById('startBtn');
        const catContainer = document.getElementById('catContainer');
        const statusText = document.getElementById('statusText');
        const percentageDisplay = document.getElementById('percentageDisplay');
        const gaugeNeedle = document.getElementById('gaugeNeedle');
        const loveSlider = document.getElementById('loveSlider');
        const finalNextBtn = document.getElementById('finalNextBtn');
        const spatialWorld = document.getElementById('spatialWorld');
        const openCustomModalBtn = document.getElementById('openCustomModalBtn');

        let currentBookPage = 1;
        let currentGiftZone = 'hub';
        let isCameraMoving = false;

        /**
         * ============================================================================
         * 2. TRANSIZIONI A LIBRO 3D (PAGINA 1 -> PAGINA 2 -> PAGINA 3 -> PAGINA 4)
         * ============================================================================
         */
        function showBookPageImmediately(pageNum) {
            const pages = [
                { num: 1, el: screen1 },
                { num: 2, el: screen2 },
                { num: 3, el: screen3 },
                { num: 4, el: screen4 }
            ];
            pages.forEach(({ num, el }) => {
                if (!el) return;
                el.classList.remove('page-active', 'page-turned', 'page-underneath', 'page-hidden');
                if (num === pageNum) {
                    el.classList.add('page-active');
                } else {
                    el.classList.add('page-hidden');
                }
            });
            currentBookPage = pageNum;
            if (openCustomModalBtn) {
                openCustomModalBtn.classList.toggle('hidden', pageNum !== 2);
            }
        }

        function turnBookPage(fromEl, toEl, nextPageNum) {
            if (!fromEl || !toEl) {
                showBookPageImmediately(nextPageNum);
                return;
            }

            toEl.classList.remove('page-hidden', 'page-turned', 'page-active');
            toEl.classList.add('page-underneath');
            void toEl.offsetWidth;

            fromEl.classList.remove('page-active');
            fromEl.classList.add('page-turned');

            setTimeout(() => {
                toEl.classList.remove('page-underneath');
                toEl.classList.add('page-active');
            }, 120);

            setTimeout(() => {
                fromEl.classList.add('page-hidden');
                fromEl.classList.remove('page-turned');
                currentBookPage = nextPageNum;

                if (openCustomModalBtn) {
                    if (nextPageNum === 2) {
                        openCustomModalBtn.classList.remove('hidden');
                    } else {
                        openCustomModalBtn.classList.add('hidden');
                    }
                }
            }, 960);

            // Fallback di sicurezza per garantire il passaggio anche se un'animazione o listener viene interrotto
            setTimeout(() => {
                if (currentBookPage !== nextPageNum) {
                    showBookPageImmediately(nextPageNum);
                }
            }, 1050);
        }

        if (startBtn) {
            startBtn.addEventListener('click', (e) => {
                if (e) e.preventDefault();
                try {
                    if (loveSlider) loveSlider.value = 0;
                    if (typeof updateLoveMeter === 'function') updateLoveMeter(0);
                } catch (err) {
                    console.warn('Errore updateLoveMeter su startBtn:', err);
                }
                turnBookPage(screen1, screen2, 2);
            });
        }

        if (finalNextBtn) {
            finalNextBtn.addEventListener('click', () => {
                currentGiftZone = 'hub';
                turnBookPage(screen2, screen3, 3);
                requestAnimationFrame(() => syncSpatialPanelGeometry(false));
                setTimeout(() => syncSpatialPanelGeometry(false), 150);
                setTimeout(() => spawnHeartBurst(16), 450);
            });
        }

        /**
         * ============================================================================
         * 2B. NAVIGAZIONE SPAZIALE 2D DEI 3 REGALI
         * ============================================================================
         */
        function syncSpatialPanelGeometry(animate = false) {
            const vp = document.getElementById('bookViewport') || screen3;
            const w = Math.round(vp.clientWidth || window.innerWidth);
            const h = Math.round(vp.clientHeight || window.innerHeight);

            const pHub = document.getElementById('giftPanelHub');
            const pTop = document.getElementById('giftPanelTop');
            const pRight = document.getElementById('giftPanelRight');
            const pBottom = document.getElementById('giftPanelBottom');

            [pHub, pTop, pRight, pBottom].forEach(p => {
                if (!p) return;
                p.style.width = w + 'px';
                p.style.height = h + 'px';
            });
            if (pHub)    { pHub.style.top = '0px'; pHub.style.left = '0px'; }
            if (pTop)    { pTop.style.top = (-h) + 'px'; pTop.style.left = '0px'; }
            if (pRight)  { pRight.style.top = '0px'; pRight.style.left = w + 'px'; }
            if (pBottom) { pBottom.style.top = h + 'px'; pBottom.style.left = '0px'; }

            if (!spatialWorld) return;
            spatialWorld.dataset.giftZone = currentGiftZone;

            if (!animate) {
                spatialWorld.style.transition = 'none';
            } else {
                spatialWorld.style.transition = 'transform 0.8s cubic-bezier(0.22, 1, 0.36, 1)';
            }

            if (currentGiftZone === 'hub') {
                spatialWorld.style.transform = 'translate3d(0px, 0px, 0px)';
            } else if (currentGiftZone === 'top') {
                spatialWorld.style.transform = `translate3d(0px, ${h}px, 0px)`;
            } else if (currentGiftZone === 'right') {
                spatialWorld.style.transform = `translate3d(${-w}px, 0px, 0px)`;
            } else if (currentGiftZone === 'bottom') {
                spatialWorld.style.transform = `translate3d(0px, ${-h}px, 0px)`;
            }

            if (!animate) {
                void spatialWorld.offsetWidth;
                spatialWorld.style.transition = 'transform 0.8s cubic-bezier(0.22, 1, 0.36, 1)';
            }
        }

        window.addEventListener('resize', () => syncSpatialPanelGeometry(false), { passive: true });
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', () => syncSpatialPanelGeometry(false), { passive: true });
        }

        function panSpatialCamera(targetZone) {
            if (isCameraMoving || currentGiftZone === targetZone) return;
            isCameraMoving = true;
            currentGiftZone = targetZone;
            syncSpatialPanelGeometry(true);

            setTimeout(() => {
                isCameraMoving = false;
                syncSpatialPanelGeometry(false);
            }, 820);
        }

        const openedGiftsSet = new Set();
        const allGiftsNextContainer = document.getElementById('allGiftsNextContainer');
        const allGiftsNextBtn = document.getElementById('allGiftsNextBtn');

        function markGiftOpened(dir) {
            if (!dir) return;
            openedGiftsSet.add(dir);
            if (openedGiftsSet.size >= 3 && allGiftsNextContainer) {
                allGiftsNextContainer.classList.remove('hidden');
                allGiftsNextContainer.classList.add('screen-enter');
            }
        }

        document.querySelectorAll('[data-gift-dir]').forEach(btn => {
            btn.addEventListener('click', () => {
                const dir = btn.getAttribute('data-gift-dir');
                markGiftOpened(dir);
                panSpatialCamera(dir);
            });
        });

        if (allGiftsNextBtn) {
            allGiftsNextBtn.addEventListener('click', () => {
                triggerHapticFeedback('gift');
                turnBookPage(screen3, screen4, 4);
                setTimeout(() => spawnHeartBurst(14), 450);
            });
        }

        document.querySelectorAll('[data-return-hub]').forEach(btn => {
            btn.addEventListener('click', () => {
                panSpatialCamera('hub');
            });
        });

        let touchStartX = 0;
        let touchStartY = 0;
        let touchCanLeave = true;
        // Nelle sezioni si torna ai pacchi solo se lo scorrimento parte dal fondo.
        const canLeaveFrom = (target) => {
            if (!target || !target.closest) return true;
            if (target.closest('#storySectionsMenu, .story-section-drag-handle, textarea, input')) return false;
            const list = target.closest('#storySectionsContent');
            return !list || list.scrollTop + list.clientHeight >= list.scrollHeight - 2;
        };

        if (screen3) {
            screen3.addEventListener('touchstart', (e) => {
                if (e.touches.length === 1) {
                    touchStartX = e.touches[0].clientX;
                    touchStartY = e.touches[0].clientY;
                    touchCanLeave = canLeaveFrom(e.target);
                }
            }, { passive: true });

            screen3.addEventListener('touchend', (e) => {
                if (currentBookPage !== 3 || e.changedTouches.length === 0) return;
                // Gli swipe verticali dentro il contenuto delle sezioni devono scorrere, non cambiare pacco.
                if (!touchCanLeave) return;

                const dx = e.changedTouches[0].clientX - touchStartX;
                const dy = e.changedTouches[0].clientY - touchStartY;
                const minSwipe = 45;

                if (currentGiftZone === 'hub') {
                    if (dy > minSwipe && Math.abs(dy) > Math.abs(dx)) {
                        panSpatialCamera('top');
                    } else if (dy < -minSwipe && Math.abs(dy) > Math.abs(dx)) {
                        const ballStage = document.getElementById('paperBallStage');
                        const sheetStage = document.getElementById('letterSheetStage');
                        if (ballStage) ballStage.classList.remove('is-hidden-ball');
                        if (sheetStage) sheetStage.classList.remove('is-unfolded');
                        panSpatialCamera('bottom');
                    } else if (dx < -minSwipe && Math.abs(dx) > Math.abs(dy)) {
                        panSpatialCamera('right');
                    }
                    return;
                }

                if (currentGiftZone === 'top' && dy < -minSwipe && Math.abs(dy) > Math.abs(dx)) {
                    panSpatialCamera('hub');
                } else if (currentGiftZone === 'right' && dx > minSwipe && Math.abs(dx) > Math.abs(dy)) {
                    panSpatialCamera('hub');
                } else if (currentGiftZone === 'bottom' && dy > minSwipe && Math.abs(dy) > Math.abs(dx)) {
                    panSpatialCamera('hub');
                }
            }, { passive: true });

            screen3.addEventListener('wheel', (e) => {
                if (currentBookPage !== 3 || currentGiftZone === 'hub') return;
                // Lascia al contenitore delle sezioni lo scroll verticale del mouse/trackpad.
                if (!canLeaveFrom(e.target)) return;

                if (currentGiftZone === 'top' && e.deltaY > 28) {
                    panSpatialCamera('hub');
                } else if (currentGiftZone === 'right' && (e.deltaX < -28 || e.deltaY < -28)) {
                    panSpatialCamera('hub');
                } else if (currentGiftZone === 'bottom' && e.deltaY < -28) {
                    panSpatialCamera('hub');
                }
            }, { passive: true });

            document.addEventListener('keydown', (e) => {
                if (currentBookPage !== 3 || currentGiftZone === 'hub') return;
                if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
                if (e.key === 'Escape') {
                    panSpatialCamera('hub');
                } else if (currentGiftZone === 'top' && e.key === 'ArrowDown') {
                    panSpatialCamera('hub');
                } else if (currentGiftZone === 'right' && e.key === 'ArrowLeft') {
                    panSpatialCamera('hub');
                } else if (currentGiftZone === 'bottom' && e.key === 'ArrowUp') {
                    panSpatialCamera('hub');
                }
            });
        }


        /**
         * ============================================================================
         * MOTORE APTICO POTENZIATO (VIBRAZIONE FORTE ANDROID + iOS TAPTIC & SUB-BASS)
         * ============================================================================
         */
        const triggerHapticFeedback = (function createUniversalHapticEngine() {
            let iosSwitchLabel = null;
            let iosSwitchInput = null;
            let supportsNativeIosSwitch = false;
            try {
                iosSwitchInput = document.createElement('input');
                iosSwitchInput.type = 'checkbox';
                iosSwitchInput.setAttribute('switch', '');
                iosSwitchInput.id = 'iosTapticSwitchHelper';
                iosSwitchInput.setAttribute('aria-hidden', 'true');
                iosSwitchInput.tabIndex = -1;
                iosSwitchInput.style.cssText = 'position:fixed;left:0;top:0;opacity:0.005;pointer-events:none;width:4px;height:4px;z-index:-1;';

                iosSwitchLabel = document.createElement('label');
                iosSwitchLabel.htmlFor = 'iosTapticSwitchHelper';
                iosSwitchLabel.setAttribute('aria-hidden', 'true');
                iosSwitchLabel.style.cssText = 'position:fixed;left:0;top:0;opacity:0.005;pointer-events:none;width:4px;height:4px;z-index:-1;';

                document.body.appendChild(iosSwitchInput);
                document.body.appendChild(iosSwitchLabel);
                supportsNativeIosSwitch = ('switch' in iosSwitchInput);
            } catch (e) {}

            let tactileAudioCtx = null;
            function unlockTactileAudio() {
                try {
                    const AudioCtx = window.AudioContext || window.webkitAudioContext;
                    if (!AudioCtx) return;
                    if (!tactileAudioCtx) tactileAudioCtx = new AudioCtx();
                    if (tactileAudioCtx.state === 'suspended') {
                        tactileAudioCtx.resume().catch(() => {});
                    }
                } catch (e) {}
            }
            document.addEventListener('touchstart', unlockTactileAudio, { passive: true });
            document.addEventListener('pointerdown', unlockTactileAudio, { passive: true });

            function playHeavyTactileThump(intensity = 'medium') {
                try {
                    const AudioCtx = window.AudioContext || window.webkitAudioContext;
                    if (!AudioCtx) return;
                    if (!tactileAudioCtx) tactileAudioCtx = new AudioCtx();
                    if (tactileAudioCtx.state === 'suspended') {
                        tactileAudioCtx.resume().catch(() => {});
                    }
                    const now = tactileAudioCtx.currentTime;

                    const oscLow = tactileAudioCtx.createOscillator();
                    const oscMid = tactileAudioCtx.createOscillator();
                    const gain = tactileAudioCtx.createGain();

                    let duration = 0.075;
                    let peakGain = 0.72;
                    let startFreq = 115;
                    let endFreq = 42;

                    if (intensity === 'heavy') {
                        duration = 0.13;
                        peakGain = 0.95;
                        startFreq = 135;
                        endFreq = 38;
                    } else if (intensity === 'medium') {
                        duration = 0.09;
                        peakGain = 0.80;
                        startFreq = 120;
                        endFreq = 40;
                    } else {
                        duration = 0.06;
                        peakGain = 0.62;
                        startFreq = 105;
                        endFreq = 44;
                    }

                    oscLow.type = 'sine';
                    oscLow.frequency.setValueAtTime(startFreq, now);
                    oscLow.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

                    oscMid.type = 'triangle';
                    oscMid.frequency.setValueAtTime(startFreq * 1.4, now);
                    oscMid.frequency.exponentialRampToValueAtTime(endFreq * 1.3, now + duration);

                    gain.gain.setValueAtTime(0.01, now);
                    gain.gain.linearRampToValueAtTime(peakGain, now + 0.008);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

                    oscLow.connect(gain);
                    oscMid.connect(gain);
                    gain.connect(tactileAudioCtx.destination);

                    oscLow.start(now);
                    oscMid.start(now);
                    oscLow.stop(now + duration + 0.01);
                    oscMid.stop(now + duration + 0.01);
                } catch (e) {}
            }

            function triggerIosSwitchBurst(taps = 1) {
                if (!supportsNativeIosSwitch || !iosSwitchLabel) return;
                try {
                    iosSwitchLabel.click();
                    if (taps >= 2) {
                        setTimeout(() => { try { iosSwitchLabel.click(); } catch (e) {} }, 35);
                    }
                    if (taps >= 3) {
                        setTimeout(() => { try { iosSwitchLabel.click(); } catch (e) {} }, 70);
                    }
                } catch (e) {}
            }

            return function triggerHaptic(pattern = 'light') {
                let didAndroid = false;
                try {
                    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                        if (pattern === 'infinity') {
                            didAndroid = navigator.vibrate([90, 50, 140]);
                        } else if (pattern === 'gift') {
                            didAndroid = navigator.vibrate([75, 40, 60]);
                        } else if (pattern === 'step') {
                            didAndroid = navigator.vibrate(55);
                        } else {
                            didAndroid = navigator.vibrate(45);
                        }
                    }
                } catch (e) {}

                if (didAndroid) return;

                if (pattern === 'infinity') {
                    triggerIosSwitchBurst(3);
                    playHeavyTactileThump('heavy');
                    setTimeout(() => {
                        triggerIosSwitchBurst(3);
                        playHeavyTactileThump('heavy');
                    }, 135);
                } else if (pattern === 'gift') {
                    triggerIosSwitchBurst(2);
                    playHeavyTactileThump('heavy');
                    setTimeout(() => {
                        triggerIosSwitchBurst(2);
                        playHeavyTactileThump('medium');
                    }, 115);
                } else if (pattern === 'step') {
                    triggerIosSwitchBurst(2);
                    playHeavyTactileThump('medium');
                } else {
                    triggerIosSwitchBurst(1);
                    playHeavyTactileThump('light');
                }
            };
        })();

        let lastSliderHapticMilestone = -1;
        if (loveSlider) {
            loveSlider.addEventListener('input', (e) => {
                const val = parseInt(e.target.value, 10);
                const milestone = Math.floor(val / 25);
                if (milestone !== lastSliderHapticMilestone) {
                    lastSliderHapticMilestone = milestone;
                    if (val > 0 && val < 100) triggerHapticFeedback('light');
                }
                updateLoveMeter(val);
            });
        }

        function updateLoveMeter(val) {
            if (val < 100 && celebrationRunning) {
                stopCelebrationSequence();
            }

            const angle = (val / 100) * 180;
            if (gaugeNeedle) {
                gaugeNeedle.setAttribute('transform', `rotate(${angle}, 150, 145)`);
            }

            let nextState = 0;
            let text = "How much do you love me?";

            if (val === 0) {
                nextState = 0;
                text = "How much do you love me?";
            } else if (val >= 1 && val <= 25) {
                nextState = 1;
                text = "Only that much?";
            } else if (val >= 26 && val <= 49) {
                nextState = 2;
                text = "That hurts...";
            } else if (val >= 50 && val <= 75) {
                nextState = 3;
                text = "Half? Seriously?";
            } else if (val >= 76 && val <= 99) {
                nextState = 4;
                text = "Almost there, my love!";
            } else if (val >= 100) {
                nextState = 5;
                text = "Correct answer!";
            }

            if (statusText && statusText.textContent !== text) {
                statusText.textContent = text;
            }

            if (currentCatState !== nextState) {
                currentCatState = nextState;
                renderCatVisual(nextState);
            }

            if (val < 100) {
                if (finalNextBtn) finalNextBtn.classList.add('hidden');
                if (percentageDisplay) {
                    percentageDisplay.classList.remove('anim-infinity', 'text-4xl', 'sm:text-5xl');
                    percentageDisplay.textContent = `${val}%`;
                }
            } else if (!celebrationRunning) {
                startCelebrationSequence();
            }
        }

        const DEFAULT_CAT_IMAGES = Object.freeze(Array.from({ length: 6 }, (_, index) => `assets/love-meter/cat-${index}.webp`));
        const preloadCats = () => {
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            DEFAULT_CAT_IMAGES.forEach((src, index) => {
                const image = new Image();
                image.src = reduced ? `assets/love-meter/cat-${index}-still.webp` : src;
            });
        };
        if ('requestIdleCallback' in window) window.requestIdleCallback(preloadCats, { timeout: 1800 });
        else setTimeout(preloadCats, 500);
        const CAT_LABELS = ['Gattino curioso', 'Gattino triste', 'Gattino arrabbiato', 'Gattino supplichevole', 'Gattino emozionato', 'Gattino innamorato'];

        function renderCatVisual(stateIndex) {
            if (!catContainer || !DEFAULT_CAT_IMAGES[stateIndex]) return;
            if (catContainer.dataset.catState === String(stateIndex) && catContainer.firstElementChild) return;
            catContainer.className = 'cat-media-box w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center mb-3';
            catContainer.dataset.catState = String(stateIndex);
            const picture = document.createElement('picture');
            picture.className = 'w-full h-full block';
            const still = document.createElement('source');
            still.media = '(prefers-reduced-motion: reduce)';
            still.srcset = `assets/love-meter/cat-${stateIndex}-still.webp`;
            const image = new Image();
            image.alt = CAT_LABELS[stateIndex];
            image.className = 'w-full h-full object-contain';
            image.src = DEFAULT_CAT_IMAGES[stateIndex];
            image.onerror = () => {
                image.onerror = null;
                image.src = still.srcset;
            };
            picture.append(still, image);
            catContainer.replaceChildren(picture);
        }

        function startCelebrationSequence() {
            celebrationRunning = true;
            if (finalNextBtn) finalNextBtn.classList.add('hidden');

            const steps = [
                { label: "100%", delay: 0, isInfinity: false },
                { label: "200%", delay: 550, isInfinity: false },
                { label: "500%", delay: 1100, isInfinity: false },
                { label: "1000%", delay: 1650, isInfinity: false },
                { label: "∞", delay: 2250, isInfinity: true }
            ];

            steps.forEach((step) => {
                const timer = setTimeout(() => {
                    if (!celebrationRunning || !percentageDisplay) return;

                    percentageDisplay.classList.remove('anim-pop');
                    void percentageDisplay.offsetWidth;

                    percentageDisplay.textContent = step.label;
                    percentageDisplay.classList.add('anim-pop');

                    if (step.isInfinity) {
                        percentageDisplay.classList.add('anim-infinity', 'text-4xl', 'sm:text-5xl');
                        if (finalNextBtn) {
                            finalNextBtn.classList.remove('hidden');
                            finalNextBtn.classList.add('screen-enter');
                        }
                        triggerHapticFeedback('infinity');
                        spawnHeartBurst(22);
                    } else {
                        triggerHapticFeedback('step');
                        spawnHeartBurst(6);
                    }
                }, step.delay);

                celebrationTimers.push(timer);
            });
        }

        function stopCelebrationSequence() {
            celebrationRunning = false;
            celebrationTimers.forEach(t => clearTimeout(t));
            celebrationTimers = [];
            if (finalNextBtn) finalNextBtn.classList.add('hidden');
            if (percentageDisplay) {
                percentageDisplay.classList.remove('anim-infinity', 'text-4xl', 'sm:text-5xl');
            }
        }

        function spawnHeartBurst(count = 10) {
            const hearts = ['❤️', '💖', '💗', '💕', '💓'];
            for (let i = 0; i < count; i++) {
                const el = document.createElement('div');
                el.className = 'floating-heart';
                el.textContent = hearts[Math.floor(Math.random() * hearts.length)];
                el.style.left = `${15 + Math.random() * 70}vw`;
                el.style.top = `${45 + Math.random() * 35}vh`;
                el.style.fontSize = `${16 + Math.random() * 18}px`;
                el.style.animationDuration = `${1.3 + Math.random() * 0.9}s`;
                document.body.appendChild(el);

                setTimeout(() => {
                    el.remove();
                }, 2200);
            }
        }

        /**
         * ============================================================================
         * 3. RIMOZIONE AUTOMATICA SFONDO E UPLOAD GATTINI
         * ============================================================================
         */
        const customModal = document.getElementById('customModal');
        const closeCustomModalBtn = document.getElementById('closeCustomModalBtn');
        const saveAndCloseBtn = document.getElementById('saveAndCloseBtn');
        const resetAllCatsBtn = document.getElementById('resetAllCatsBtn');
        const customCatsList = document.getElementById('customCatsList');
        const bgToleranceSlider = document.getElementById('bgTolerance');
        const toleranceValueLabel = document.getElementById('toleranceValue');
        const toastMsg = document.getElementById('toastMsg');

        const rawUploadedDataUrls = {};

        if (openCustomModalBtn && customModal) {
            openCustomModalBtn.addEventListener('click', () => {
                renderModalList();
                customModal.classList.remove('hidden');
            });
        }

        const closeModal = () => { if (customModal) customModal.classList.add('hidden'); };
        if (closeCustomModalBtn) closeCustomModalBtn.addEventListener('click', closeModal);
        if (saveAndCloseBtn) saveAndCloseBtn.addEventListener('click', closeModal);

        if (bgToleranceSlider) {
            bgToleranceSlider.addEventListener('input', (e) => {
                const tol = parseInt(e.target.value, 10);
                if (toleranceValueLabel) toleranceValueLabel.textContent = tol;
                Object.keys(rawUploadedDataUrls).forEach((idx) => {
                    processAndSaveImage(parseInt(idx, 10), rawUploadedDataUrls[idx], tol, false);
                });
            });
        }

        if (resetAllCatsBtn) {
            resetAllCatsBtn.addEventListener('click', () => {
                customCatImages = {};
                try { localStorage.removeItem('loveMeterCustomCats_v1'); } catch (e) {}
                idbSet('customCatImages', {});
                if (firebaseCloudReady) pushCloudDoc('customCats', { images: {} });
                renderModalList();
                if (currentCatState >= 0) renderCatVisual(currentCatState);
                showToast("Gattini originali ripristinati!");
            });
        }

        function renderModalList() {
            if (!customCatsList) return;
            customCatsList.innerHTML = '';
            CAT_LEVELS_META.forEach((item) => {
                const hasCustom = Boolean(customCatImages[item.id]);
                const previewHtml = hasCustom
                    ? `<img src="${customCatImages[item.id]}" class="w-12 h-12 object-contain">`
                    : `<div class="w-12 h-12">${DEFAULT_CAT_SVGS[item.id]}</div>`;

                const row = document.createElement('div');
                row.className = "flex items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#EED5DA] shadow-sm";
                row.innerHTML = `
                    <div class="flex items-center gap-3">
                        <div class="w-14 h-14 rounded-xl bg-[#FDF0F2] border border-[#EED5DA] flex items-center justify-center overflow-hidden shrink-0">
                            ${previewHtml}
                        </div>
                        <div>
                            <div class="text-xs font-extrabold text-[#6E1E3B]">${item.label}</div>
                            <div class="text-[11px] text-[#8C4A60]">"${item.desc}"</div>
                        </div>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <label class="px-3 py-1.5 rounded-full bg-[#9E0B3D] hover:bg-[#b30d45] text-white text-[11px] font-bold cursor-pointer transition active:scale-95">
                            <i class="fa-solid fa-upload mr-1"></i> Foto
                            <input type="file" accept="image/*" class="hidden" data-cat-idx="${item.id}">
                        </label>
                        ${hasCustom ? `
                            <button type="button" data-remove-idx="${item.id}" title="Rimuovi foto"
                                class="w-7 h-7 rounded-full bg-[#FDF0F2] hover:bg-[#F6B9C8] text-[#9E0B3D] flex items-center justify-center text-xs transition">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        ` : ''}
                    </div>
                `;
                customCatsList.appendChild(row);
            });

            customCatsList.querySelectorAll('input[type="file"]').forEach(input => {
                input.addEventListener('change', (e) => {
                    const file = e.target.files[0];
                    const idx = parseInt(e.target.getAttribute('data-cat-idx'), 10);
                    if (!file) return;

                    const reader = new FileReader();
                    reader.onload = (ev) => {
                        rawUploadedDataUrls[idx] = ev.target.result;
                        const tol = bgToleranceSlider ? parseInt(bgToleranceSlider.value, 10) : 38;
                        processAndSaveImage(idx, ev.target.result, tol, true);
                    };
                    reader.readAsDataURL(file);
                });
            });

            customCatsList.querySelectorAll('button[data-remove-idx]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const idx = parseInt(btn.getAttribute('data-remove-idx'), 10);
                    delete customCatImages[idx];
                    delete rawUploadedDataUrls[idx];
                    saveCustomCatsToStorage();
                    renderModalList();
                    if (currentCatState === idx) renderCatVisual(idx);
                    showToast("Foto rimossa!");
                });
            });
        }

        function processAndSaveImage(catIndex, dataUrl, tolerance, notify = true) {
            const img = new Image();
            img.onload = () => {
                const maxDim = 360;
                let w = img.width;
                let h = img.height;
                if (w > maxDim || h > maxDim) {
                    if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
                    else { w = Math.round((w * maxDim) / h); h = maxDim; }
                }

                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);

                const imgData = ctx.getImageData(0, 0, w, h);
                const data = imgData.data;

                const corners = [
                    0,
                    (w - 1) * 4,
                    ((h - 1) * w) * 4,
                    ((h - 1) * w + (w - 1)) * 4
                ];

                let bgR = 0, bgG = 0, bgB = 0, validCorners = 0;
                corners.forEach(pos => {
                    if (data[pos + 3] > 200) {
                        bgR += data[pos];
                        bgG += data[pos + 1];
                        bgB += data[pos + 2];
                        validCorners++;
                    }
                });

                if (validCorners > 0) {
                    bgR /= validCorners;
                    bgG /= validCorners;
                    bgB /= validCorners;

                    const visited = new Uint8Array(w * h);
                    const queue = new Int32Array(w * h);
                    let head = 0, tail = 0;

                    const colorDist = (idx4) => {
                        const dr = data[idx4] - bgR;
                        const dg = data[idx4 + 1] - bgG;
                        const db = data[idx4 + 2] - bgB;
                        return Math.sqrt(dr * dr + dg * dg + db * db);
                    };

                    for (let x = 0; x < w; x++) {
                        const topIdx = x;
                        const botIdx = (h - 1) * w + x;
                        if (!visited[topIdx] && colorDist(topIdx * 4) <= tolerance * 1.4) {
                            visited[topIdx] = 1;
                            queue[tail++] = topIdx;
                        }
                        if (!visited[botIdx] && colorDist(botIdx * 4) <= tolerance * 1.4) {
                            visited[botIdx] = 1;
                            queue[tail++] = botIdx;
                        }
                    }
                    for (let y = 0; y < h; y++) {
                        const leftIdx = y * w;
                        const rightIdx = y * w + (w - 1);
                        if (!visited[leftIdx] && colorDist(leftIdx * 4) <= tolerance * 1.4) {
                            visited[leftIdx] = 1;
                            queue[tail++] = leftIdx;
                        }
                        if (!visited[rightIdx] && colorDist(rightIdx * 4) <= tolerance * 1.4) {
                            visited[rightIdx] = 1;
                            queue[tail++] = rightIdx;
                        }
                    }

                    while (head < tail) {
                        const curr = queue[head++];
                        const cx = curr % w;
                        const cy = (curr - cx) / w;
                        const c4 = curr * 4;
                        const dist = colorDist(c4);

                        if (dist <= tolerance) {
                            data[c4 + 3] = 0;
                        } else {
                            const alphaFactor = (dist - tolerance) / (tolerance * 0.4);
                            data[c4 + 3] = Math.min(data[c4 + 3], Math.round(255 * alphaFactor));
                        }

                        const neighbors = [];
                        if (cx > 0) neighbors.push(curr - 1);
                        if (cx < w - 1) neighbors.push(curr + 1);
                        if (cy > 0) neighbors.push(curr - w);
                        if (cy < h - 1) neighbors.push(curr + w);

                        for (let i = 0; i < neighbors.length; i++) {
                            const nIdx = neighbors[i];
                            if (!visited[nIdx]) {
                                const nDist = colorDist(nIdx * 4);
                                if (nDist <= tolerance * 1.35) {
                                    visited[nIdx] = 1;
                                    queue[tail++] = nIdx;
                                }
                            }
                        }
                    }

                    ctx.putImageData(imgData, 0, 0);
                }

                const trimmedDataUrl = trimTransparentCanvas(canvas);
                customCatImages[catIndex] = trimmedDataUrl;
                saveCustomCatsToStorage();
                renderModalList();

                if (currentCatState === catIndex) {
                    renderCatVisual(catIndex);
                }
                if (notify) {
                    showToast("Sfondo rimosso e gattino aggiornato!");
                }
            };
            img.src = dataUrl;
        }

        function trimTransparentCanvas(canvas) {
            const ctx = canvas.getContext('2d');
            const w = canvas.width;
            const h = canvas.height;
            const data = ctx.getImageData(0, 0, w, h).data;

            let minX = w, minY = h, maxX = 0, maxY = 0;
            let found = false;

            for (let y = 0; y < h; y++) {
                for (let x = 0; x < w; x++) {
                    const alpha = data[(y * w + x) * 4 + 3];
                    if (alpha > 20) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                        found = true;
                    }
                }
            }

            if (!found) return canvas.toDataURL('image/png');

            const pad = 4;
            minX = Math.max(0, minX - pad);
            minY = Math.max(0, minY - pad);
            maxX = Math.min(w - 1, maxX + pad);
            maxY = Math.min(h - 1, maxY + pad);

            const trimW = maxX - minX + 1;
            const trimH = maxY - minY + 1;

            const out = document.createElement('canvas');
            out.width = trimW;
            out.height = trimH;
            out.getContext('2d').drawImage(canvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
            return out.toDataURL('image/png');
        }

        function saveCustomCatsToStorage(syncCloud = true) {
            idbSet('customCatImages', customCatImages);
            try {
                localStorage.setItem('loveMeterCustomCats_v1', JSON.stringify(customCatImages));
            } catch (e) {}
            if (syncCloud && firebaseCloudReady && !isApplyingRemoteCloudUpdate) {
                pushCloudDoc('customCats', { images: customCatImages });
            }
        }

        let toastTimer = null;
        function showToast(msg) {
            if (!toastMsg) return;
            toastMsg.textContent = msg;
            toastMsg.style.opacity = '1';
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => {
                toastMsg.style.opacity = '0';
            }, 2600);
        }

        /**
         * ============================================================================
         * 4. LOGICA SCHERMATA REGALO CENTRALE: POLAROID + PLAYER MUSICALE LOCALE
         * ============================================================================
         */
        const openSongEditBtn = document.getElementById('openSongEditBtn');
        const songEditModal = document.getElementById('songEditModal');
        const closeSongEditModalBtn = document.getElementById('closeSongEditModalBtn');
        const saveSongEditBtn = document.getElementById('saveSongEditBtn');

        const songTitleInput = document.getElementById('songTitleInput');
        const songArtistInput = document.getElementById('songArtistInput');
        const songTitleDisplay = document.getElementById('songTitleDisplay');
        const songArtistDisplay = document.getElementById('songArtistDisplay');

        const polaroidPhotoInput = document.getElementById('polaroidPhotoInput');
        const modalPolaroidInput = document.getElementById('modalPolaroidInput');
        const polaroidPhotoImg = document.getElementById('polaroidPhotoImg');
        const polaroidEmptyOverlay = document.getElementById('polaroidEmptyOverlay');

        const songCoverInput = document.getElementById('songCoverInput');
        const modalCoverInput = document.getElementById('modalCoverInput');
        const songCoverImg = document.getElementById('songCoverImg');
        const defaultCoverArt = document.getElementById('defaultCoverArt');

        const audioFileInput = document.getElementById('audioFileInput');
        const audioFileNameLabel = document.getElementById('audioFileNameLabel');
        const localAudioPlayer = document.getElementById('localAudioPlayer');
        const songPlayPauseBtn = document.getElementById('songPlayPauseBtn');
        const songPlayIcon = document.getElementById('songPlayIcon');
        const songProgressSlider = document.getElementById('songProgressSlider');
        const songCurrentTime = document.getElementById('songCurrentTime');
        const songTotalTime = document.getElementById('songTotalTime');
        const songRepeatBtn = document.getElementById('songRepeatBtn');
        const songPrevBtn = document.getElementById('songPrevBtn');
        const songNextBtn = document.getElementById('songNextBtn');

        const DEFAULT_COVER_IMAGE = "copertina.jpg";
        const DEFAULT_AUDIO_FILE = "canzone.m4a";

        let hasLocalAudio = true;
        let simPlaying = false;
        let simTimer = null;
        let simElapsed = 0;
        const SIM_DURATION = 199;

        let audioEngineMode = 'html5';
        let webAudioCtx = null;
        let webAudioBuffer = null;
        let webAudioSource = null;
        let webAudioStartTime = 0;
        let webAudioOffset = 0;
        let webAudioPlaying = false;
        let webAudioTimer = null;
        let rawAudioArrayBuffer = null;
        let cachedBlobUrl = null;
        let isLoopEnabled = false;

        function formatSeconds(sec) {
            if (!isFinite(sec) || sec < 0) return "0:00";
            const m = Math.floor(sec / 60);
            const s = Math.floor(sec % 60);
            return `${m}:${s < 10 ? '0' : ''}${s}`;
        }

        function syncAudioDuration() {
            if (audioEngineMode === 'webaudio' && webAudioBuffer) {
                const dur = Math.floor(webAudioBuffer.duration);
                if (songProgressSlider) songProgressSlider.max = dur;
                if (songTotalTime) songTotalTime.textContent = formatSeconds(dur);
                return;
            }
            if (localAudioPlayer && localAudioPlayer.duration && isFinite(localAudioPlayer.duration) && localAudioPlayer.duration > 0) {
                const dur = Math.floor(localAudioPlayer.duration);
                if (songProgressSlider) songProgressSlider.max = dur;
                if (songTotalTime) songTotalTime.textContent = formatSeconds(dur);
            }
        }

        async function preloadM4AReliably() {
            const candidates = [DEFAULT_AUDIO_FILE, './' + DEFAULT_AUDIO_FILE, 'Canzone.m4a', 'CANZONE.M4A', 'canzone.mp3', 'song.m4a', 'audio.m4a'];
            for (const url of candidates) {
                try {
                    const resp = await fetch(url, { cache: 'force-cache' });
                    if (resp.ok) {
                        const buf = await resp.arrayBuffer();
                        if (buf && buf.byteLength > 1024) {
                            rawAudioArrayBuffer = buf;
                            if (audioFileNameLabel) audioFileNameLabel.textContent = url;
                            const blob = new Blob([buf], { type: 'audio/mp4' });
                            cachedBlobUrl = URL.createObjectURL(blob);
                            if (localAudioPlayer && (!localAudioPlayer.duration || !isFinite(localAudioPlayer.duration))) {
                                localAudioPlayer.innerHTML = '';
                                localAudioPlayer.src = cachedBlobUrl;
                                localAudioPlayer.load();
                            }
                            return;
                        }
                    }
                } catch (err) {}
            }
        }

        async function playWithWebAudioFallback() {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return false;
                if (!webAudioCtx) webAudioCtx = new AudioCtx();
                if (webAudioCtx.state === 'suspended') await webAudioCtx.resume();
                if (!webAudioBuffer) {
                    if (!rawAudioArrayBuffer) {
                        const resp = await fetch(DEFAULT_AUDIO_FILE);
                        if (!resp.ok) return false;
                        rawAudioArrayBuffer = await resp.arrayBuffer();
                    }
                    const copy = rawAudioArrayBuffer.slice(0);
                    webAudioBuffer = await new Promise((resolve, reject) => {
                        const p = webAudioCtx.decodeAudioData(copy, resolve, reject);
                        if (p && typeof p.then === 'function') p.then(resolve).catch(reject);
                    });
                }

                audioEngineMode = 'webaudio';
                syncAudioDuration();

                if (webAudioSource) {
                    try { webAudioSource.stop(); } catch (e) {}
                }
                webAudioSource = webAudioCtx.createBufferSource();
                webAudioSource.buffer = webAudioBuffer;
                webAudioSource.loop = isLoopEnabled;
                webAudioSource.connect(webAudioCtx.destination);

                const offset = Math.min(webAudioOffset, Math.max(0, webAudioBuffer.duration - 0.1));
                webAudioStartTime = webAudioCtx.currentTime - offset;
                webAudioSource.start(0, offset);
                webAudioPlaying = true;
                if (songPlayIcon) songPlayIcon.className = "fa-solid fa-pause text-xs";

                clearInterval(webAudioTimer);
                webAudioTimer = setInterval(() => {
                    if (!webAudioPlaying || !webAudioBuffer) return;
                    let elapsed = webAudioCtx.currentTime - webAudioStartTime;
                    if (elapsed >= webAudioBuffer.duration) {
                        if (isLoopEnabled) {
                            webAudioStartTime = webAudioCtx.currentTime;
                            elapsed = 0;
                        } else {
                            webAudioPlaying = false;
                            webAudioOffset = 0;
                            clearInterval(webAudioTimer);
                            if (songPlayIcon) songPlayIcon.className = "fa-solid fa-play text-xs ml-0.5";
                            if (songProgressSlider) songProgressSlider.value = 0;
                            if (songCurrentTime) songCurrentTime.textContent = "0:00";
                            return;
                        }
                    }
                    const sec = Math.floor(elapsed);
                    if (songProgressSlider) songProgressSlider.value = sec;
                    if (songCurrentTime) songCurrentTime.textContent = formatSeconds(sec);
                }, 250);

                return true;
            } catch (e) {
                return false;
            }
        }

        function pauseWebAudio() {
            if (webAudioPlaying && webAudioCtx) {
                webAudioOffset = Math.max(0, webAudioCtx.currentTime - webAudioStartTime);
                try { webAudioSource.stop(); } catch (e) {}
                webAudioPlaying = false;
                clearInterval(webAudioTimer);
                if (songPlayIcon) songPlayIcon.className = "fa-solid fa-play text-xs ml-0.5";
            }
        }

        if (localAudioPlayer) {
            localAudioPlayer.setAttribute('playsinline', '');
            localAudioPlayer.setAttribute('webkit-playsinline', '');
            localAudioPlayer.preload = 'auto';
            localAudioPlayer.load();
            if (audioFileNameLabel) audioFileNameLabel.textContent = DEFAULT_AUDIO_FILE;

            localAudioPlayer.addEventListener('loadedmetadata', syncAudioDuration);
            localAudioPlayer.addEventListener('durationchange', syncAudioDuration);
            localAudioPlayer.addEventListener('canplay', syncAudioDuration);
            localAudioPlayer.addEventListener('error', () => {
                if (cachedBlobUrl && localAudioPlayer.src !== cachedBlobUrl) {
                    localAudioPlayer.innerHTML = '';
                    localAudioPlayer.src = cachedBlobUrl;
                    localAudioPlayer.load();
                }
            });
        }

        preloadM4AReliably();

        document.addEventListener('pointerdown', function unlockAudioOnce() {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx && !webAudioCtx) webAudioCtx = new AudioCtx();
                if (webAudioCtx && webAudioCtx.state === 'suspended') webAudioCtx.resume();
            } catch (e) {}
            document.removeEventListener('pointerdown', unlockAudioOnce);
        }, { once: true });

        let songMetaState = {};
        if (EMBEDDED_SNAPSHOT && EMBEDDED_SNAPSHOT.songMeta) {
            songMetaState = { ...EMBEDDED_SNAPSHOT.songMeta };
        }

        function applySongMetaToUI(meta) {
            if (!meta) return;
            if (meta.title) {
                if (songTitleDisplay) songTitleDisplay.textContent = meta.title;
                if (songTitleInput) songTitleInput.value = meta.title;
            }
            if (meta.artist) {
                if (songArtistDisplay) songArtistDisplay.textContent = meta.artist;
                if (songArtistInput) songArtistInput.value = meta.artist;
            }
            if (meta.cover && songCoverImg) {
                songCoverImg.src = meta.cover;
                songCoverImg.classList.remove('hidden');
                if (defaultCoverArt) defaultCoverArt.classList.add('hidden');
            }
            if (meta.polaroid && polaroidPhotoImg) {
                polaroidPhotoImg.src = meta.polaroid;
                polaroidPhotoImg.classList.remove('hidden');
                if (polaroidEmptyOverlay) polaroidEmptyOverlay.classList.add('hidden');
            }
        }

        try {
            songMetaState = { ...songMetaState, ...JSON.parse(localStorage.getItem('loveGiftSongMeta_v1') || '{}') };
            applySongMetaToUI(songMetaState);
        } catch (e) {}

        async function loadSongMetaFromRemoteOrIDB() {
            const res = await idbGet('loveGiftSongMeta_v1');
            if (res) {
                songMetaState = { ...songMetaState, ...res };
                applySongMetaToUI(songMetaState);
            }

            try {
                const resp = await fetch('album/song_meta.json?t=' + Date.now(), { cache: 'no-store' });
                if (resp.ok) {
                    const remoteMeta = await resp.json();
                    if (remoteMeta) {
                        songMetaState = { ...remoteMeta, ...songMetaState };
                        applySongMetaToUI(songMetaState);
                        idbSet('loveGiftSongMeta_v1', songMetaState);
                    }
                }
            } catch (e) {}

            if (firebaseCloudReady && firestoreDb) {
                try {
                    const snap = await firestoreDb.collection('loveGiftShared').doc('songMeta').get();
                    if (snap.exists && snap.data() && snap.data().meta) {
                        isApplyingRemoteCloudUpdate = true;
                        songMetaState = { ...songMetaState, ...snap.data().meta };
                        applySongMetaToUI(songMetaState);
                        idbSet('loveGiftSongMeta_v1', songMetaState);
                        isApplyingRemoteCloudUpdate = false;
                    }
                } catch (e) { isApplyingRemoteCloudUpdate = false; }
            }

            if (!songMetaState.cover && DEFAULT_COVER_IMAGE && songCoverImg) {
                songCoverImg.src = DEFAULT_COVER_IMAGE;
                songCoverImg.classList.remove('hidden');
                if (defaultCoverArt) defaultCoverArt.classList.add('hidden');
                songCoverImg.onerror = () => {
                    songCoverImg.classList.add('hidden');
                    if (defaultCoverArt) defaultCoverArt.classList.remove('hidden');
                };
            }
        }
        loadSongMetaFromRemoteOrIDB();

        function persistSongMeta(patch, syncCloud = true) {
            songMetaState = { ...songMetaState, ...patch };
            idbSet('loveGiftSongMeta_v1', songMetaState);
            try {
                localStorage.setItem('loveGiftSongMeta_v1', JSON.stringify(songMetaState));
            } catch (e) {}
            if (syncCloud && firebaseCloudReady && !isApplyingRemoteCloudUpdate) {
                pushCloudDoc('songMeta', { meta: songMetaState });
            }
        }

        if (openSongEditBtn && songEditModal) {
            openSongEditBtn.addEventListener('click', () => songEditModal.classList.remove('hidden'));
        }
        const closeSongModal = () => { if (songEditModal) songEditModal.classList.add('hidden'); };
        if (closeSongEditModalBtn) closeSongEditModalBtn.addEventListener('click', closeSongModal);
        if (saveSongEditBtn) {
            saveSongEditBtn.addEventListener('click', () => {
                const t = (songTitleInput && songTitleInput.value.trim()) || "REGINA DEL BLOCK";
                const a = (songArtistInput && songArtistInput.value.trim()) || "Shiva";
                if (songTitleDisplay) songTitleDisplay.textContent = t;
                if (songArtistDisplay) songArtistDisplay.textContent = a;
                persistSongMeta({ title: t, artist: a });
                closeSongModal();
                showToast("Dettagli aggiornati!");
            });
        }

        function loadScaledImage(file, maxDim, callback) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                const img = new Image();
                img.onload = () => {
                    let w = img.width, h = img.height;
                    if (w > maxDim || h > maxDim) {
                        if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
                        else { w = Math.round((w * maxDim) / h); h = maxDim; }
                    }
                    const c = document.createElement('canvas');
                    c.width = w; c.height = h;
                    c.getContext('2d').drawImage(img, 0, 0, w, h);
                    callback(c.toDataURL('image/jpeg', 0.85));
                };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        }

        function handlePolaroidFile(file) {
            if (!file) return;
            loadScaledImage(file, 720, (dataUrl) => {
                if (polaroidPhotoImg) {
                    polaroidPhotoImg.src = dataUrl;
                    polaroidPhotoImg.classList.remove('hidden');
                }
                if (polaroidEmptyOverlay) polaroidEmptyOverlay.classList.add('hidden');
                persistSongMeta({ polaroid: dataUrl });
                showToast("Foto Polaroid salvata!");
            });
        }
        if (polaroidPhotoInput) polaroidPhotoInput.addEventListener('change', (e) => handlePolaroidFile(e.target.files[0]));
        if (modalPolaroidInput) modalPolaroidInput.addEventListener('change', (e) => handlePolaroidFile(e.target.files[0]));

        function handleCoverFile(file) {
            if (!file) return;
            loadScaledImage(file, 360, (dataUrl) => {
                if (songCoverImg) {
                    songCoverImg.src = dataUrl;
                    songCoverImg.classList.remove('hidden');
                }
                if (defaultCoverArt) defaultCoverArt.classList.add('hidden');
                persistSongMeta({ cover: dataUrl });
                showToast("Copertina salvata!");
            });
        }
        if (songCoverInput) songCoverInput.addEventListener('change', (e) => handleCoverFile(e.target.files[0]));
        if (modalCoverInput) modalCoverInput.addEventListener('change', (e) => handleCoverFile(e.target.files[0]));

        if (audioFileInput) {
            audioFileInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file || !localAudioPlayer) return;

                stopSimulatedPlayback();
                pauseWebAudio();
                audioEngineMode = 'html5';
                const objectUrl = URL.createObjectURL(file);
                localAudioPlayer.innerHTML = '';
                localAudioPlayer.src = objectUrl;
                hasLocalAudio = true;
                if (audioFileNameLabel) audioFileNameLabel.textContent = file.name;

                const cleanName = file.name.replace(/\.[^/.]+$/, "");
                if (songTitleInput && songTitleInput.value === "REGINA DEL BLOCK") {
                    songTitleInput.value = cleanName;
                    if (songTitleDisplay) songTitleDisplay.textContent = cleanName;
                }

                localAudioPlayer.onloadedmetadata = () => {
                    const dur = Math.floor(localAudioPlayer.duration) || SIM_DURATION;
                    if (songProgressSlider) {
                        songProgressSlider.max = dur;
                        songProgressSlider.value = 0;
                    }
                    if (songCurrentTime) songCurrentTime.textContent = "0:00";
                    if (songTotalTime) songTotalTime.textContent = formatSeconds(dur);
                };

                localAudioPlayer.play().then(() => {
                    if (songPlayIcon) songPlayIcon.className = "fa-solid fa-pause text-xs";
                }).catch(() => {
                    if (songPlayIcon) songPlayIcon.className = "fa-solid fa-play text-xs ml-0.5";
                });

                showToast("Canzone caricata e pronta!");
            });
        }

        if (localAudioPlayer) {
            localAudioPlayer.addEventListener('timeupdate', () => {
                if (audioEngineMode !== 'html5') return;
                const cur = Math.floor(localAudioPlayer.currentTime);
                if (songProgressSlider) songProgressSlider.value = cur;
                if (songCurrentTime) songCurrentTime.textContent = formatSeconds(cur);
            });

            localAudioPlayer.addEventListener('ended', () => {
                if (songPlayIcon) songPlayIcon.className = "fa-solid fa-play text-xs ml-0.5";
            });
        }

        function stopSimulatedPlayback() {
            simPlaying = false;
            clearInterval(simTimer);
            simTimer = null;
        }

        if (songPlayPauseBtn) {
            songPlayPauseBtn.addEventListener('click', async () => {
                if (audioEngineMode === 'webaudio') {
                    if (webAudioPlaying) pauseWebAudio();
                    else await playWithWebAudioFallback();
                    return;
                }

                if (audioEngineMode === 'sim') {
                    if (!simPlaying) {
                        simPlaying = true;
                        if (songPlayIcon) songPlayIcon.className = "fa-solid fa-pause text-xs";
                        simTimer = setInterval(() => {
                            simElapsed++;
                            if (simElapsed > SIM_DURATION) simElapsed = 0;
                            if (songProgressSlider) songProgressSlider.value = simElapsed;
                            if (songCurrentTime) songCurrentTime.textContent = formatSeconds(simElapsed);
                        }, 1000);
                    } else {
                        stopSimulatedPlayback();
                        if (songPlayIcon) songPlayIcon.className = "fa-solid fa-play text-xs ml-0.5";
                    }
                    return;
                }

                if (!localAudioPlayer) return;

                if (localAudioPlayer.paused) {
                    try {
                        if (localAudioPlayer.readyState === 0) {
                            if (cachedBlobUrl) {
                                localAudioPlayer.innerHTML = '';
                                localAudioPlayer.src = cachedBlobUrl;
                            }
                            localAudioPlayer.load();
                        }
                        await localAudioPlayer.play();
                        if (songPlayIcon) songPlayIcon.className = "fa-solid fa-pause text-xs";
                    } catch (err1) {
                        if (cachedBlobUrl && localAudioPlayer.src !== cachedBlobUrl) {
                            try {
                                localAudioPlayer.innerHTML = '';
                                localAudioPlayer.src = cachedBlobUrl;
                                localAudioPlayer.load();
                                await localAudioPlayer.play();
                                if (songPlayIcon) songPlayIcon.className = "fa-solid fa-pause text-xs";
                                return;
                            } catch (err2) {}
                        }
                        const okWebAudio = await playWithWebAudioFallback();
                        if (!okWebAudio) {
                            showToast("canzone.m4a non trovato: caricalo da Personalizza!");
                            if (songPlayIcon) songPlayIcon.className = "fa-solid fa-play text-xs ml-0.5";
                            return;
                        }
                    }
                } else {
                    localAudioPlayer.pause();
                    if (songPlayIcon) songPlayIcon.className = "fa-solid fa-play text-xs ml-0.5";
                }
            });
        }

        if (songProgressSlider) {
            songProgressSlider.addEventListener('input', async (e) => {
                const val = parseInt(e.target.value, 10);
                if (songCurrentTime) songCurrentTime.textContent = formatSeconds(val);
                if (audioEngineMode === 'webaudio') {
                    webAudioOffset = val;
                    if (webAudioPlaying) await playWithWebAudioFallback();
                } else if (audioEngineMode === 'html5' && localAudioPlayer) {
                    localAudioPlayer.currentTime = val;
                } else {
                    simElapsed = val;
                }
            });
        }

        if (songPrevBtn) {
            songPrevBtn.addEventListener('click', async () => {
                if (songProgressSlider) songProgressSlider.value = 0;
                if (songCurrentTime) songCurrentTime.textContent = "0:00";
                if (audioEngineMode === 'webaudio') {
                    webAudioOffset = 0;
                    if (webAudioPlaying) await playWithWebAudioFallback();
                } else if (audioEngineMode === 'html5' && localAudioPlayer) {
                    localAudioPlayer.currentTime = 0;
                } else {
                    simElapsed = 0;
                }
            });
        }

        if (songNextBtn) {
            songNextBtn.addEventListener('click', async () => {
                if (audioEngineMode === 'webaudio' && webAudioBuffer) {
                    const cur = webAudioPlaying ? (webAudioCtx.currentTime - webAudioStartTime) : webAudioOffset;
                    webAudioOffset = Math.min(webAudioBuffer.duration, cur + 10);
                    if (webAudioPlaying) await playWithWebAudioFallback();
                } else if (audioEngineMode === 'html5' && localAudioPlayer && localAudioPlayer.duration) {
                    localAudioPlayer.currentTime = Math.min(localAudioPlayer.duration, localAudioPlayer.currentTime + 10);
                } else {
                    simElapsed = Math.min(SIM_DURATION, simElapsed + 10);
                    if (songProgressSlider) songProgressSlider.value = simElapsed;
                    if (songCurrentTime) songCurrentTime.textContent = formatSeconds(simElapsed);
                }
            });
        }

        if (songRepeatBtn) {
            songRepeatBtn.addEventListener('click', () => {
                isLoopEnabled = !isLoopEnabled;
                if (localAudioPlayer) localAudioPlayer.loop = isLoopEnabled;
                if (webAudioSource) webAudioSource.loop = isLoopEnabled;
                songRepeatBtn.classList.toggle('text-[#D42F58]', isLoopEnabled);
                songRepeatBtn.classList.toggle('opacity-100', isLoopEnabled);
            });
        }

        /**
         * ============================================================================
         * 5. LOGICA SCHERMATA REGALO DESTRO: LETTERA DAL CUORE (PERSISTENTE OVUNQUE)
         * ============================================================================
         */
        const letterTextarea = document.getElementById('letterTextarea');
        const letterFontSelect = document.getElementById('letterFontSelect');
        const letterSizeDown = document.getElementById('letterSizeDown');
        const letterSizeUp = document.getElementById('letterSizeUp');
        const letterSizeLabel = document.getElementById('letterSizeLabel');

        let letterFontSize = 20;
        const FONT_CLASSES = ['font-caveat', 'font-script', 'font-quicksand', 'font-playfair', 'font-sans'];
        const LETTER_STORAGE_KEY = 'loveGiftLetter_v1';

        function encodeLetterToHash(payload) {
            try {
                const json = JSON.stringify(payload);
                const bytes = new TextEncoder().encode(json);
                let bin = '';
                for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
                return '#letter=' + encodeURIComponent(btoa(bin));
            } catch (e) {
                return '';
            }
        }

        function decodeLetterFromHash() {
            try {
                const h = window.location.hash || '';
                if (!h.startsWith('#letter=')) return null;
                const b64 = decodeURIComponent(h.slice('#letter='.length));
                const bin = atob(b64);
                const bytes = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                const json = new TextDecoder().decode(bytes);
                return JSON.parse(json);
            } catch (e) {
                return null;
            }
        }

        function readLocalFallbackLetterState() {
            try {
                const rawLocal = localStorage.getItem(LETTER_STORAGE_KEY);
                if (rawLocal) {
                    const parsed = JSON.parse(rawLocal);
                    if (parsed && typeof parsed.text === 'string') return parsed;
                }
            } catch (e) {}
            try {
                const rawSess = sessionStorage.getItem(LETTER_STORAGE_KEY);
                if (rawSess) {
                    const parsed = JSON.parse(rawSess);
                    if (parsed && typeof parsed.text === 'string') return parsed;
                }
            } catch (e) {}
            try {
                if (window.name && window.name.startsWith('LOVE_LETTER_V1:')) {
                    const parsed = JSON.parse(window.name.slice('LOVE_LETTER_V1:'.length));
                    if (parsed && typeof parsed.text === 'string') return parsed;
                }
            } catch (e) {}
            return null;
        }

        async function fetchGitHubLetterTxt() {
            const txtCandidates = ['lettera.txt', './lettera.txt', 'Lettera.txt', 'LETTERA.TXT'];
            for (const url of txtCandidates) {
                try {
                    const resp = await fetch(url + '?v=' + Date.now(), { cache: 'no-store' });
                    if (resp.ok) {
                        const txt = await resp.text();
                        const cleaned = txt.replace(/^﻿/, '');
                        const lower = cleaned.trim().toLowerCase();
                        if (
                            cleaned.trim().length > 0 &&
                            !lower.startsWith('<!doctype') &&
                            !lower.startsWith('<html')
                        ) {
                            return cleaned;
                        }
                    }
                } catch (e) {}
            }
            return null;
        }

        function applyStoredLetter(payload) {
            if (!payload) return;
            if (payload.font && FONT_CLASSES.includes(payload.font)) {
                letterFontSelect.value = payload.font;
                applyLetterFont(payload.font);
            }
            if (payload.size) {
                letterFontSize = payload.size;
                applyLetterSize(letterFontSize);
            }
            if (typeof payload.text === 'string' && payload.text.length > 0) {
                letterTextarea.value = payload.text;
            }
            letterTextarea.dispatchEvent(new Event('emma:letter-content'));
        }

        async function loadLetterFromGitHubOrStorage() {
            if (!letterTextarea || !letterFontSelect) return;
            // Una lettera condivisa è già nell'URL: non aspettare IndexedDB o la rete.
            const fromHash = decodeLetterFromHash();
            if (fromHash && typeof fromHash.text === 'string' && fromHash.text.trim()) {
                letterTextarea.value = fromHash.text;
                if (fromHash.font && FONT_CLASSES.includes(fromHash.font)) {
                    letterFontSelect.value = fromHash.font;
                    applyLetterFont(fromHash.font);
                }
                if (fromHash.size) {
                    letterFontSize = fromHash.size;
                    applyLetterSize(letterFontSize);
                }
                saveLetterState(false);
                return;
            }

            // Mostra subito la copia locale, mantenendo la precedenza delle fonti remote.
            const localSaved = readLocalFallbackLetterState();
            applyStoredLetter(localSaved);
            const idbSaved = await idbGet(LETTER_STORAGE_KEY);
            if (idbSaved) applyStoredLetter(idbSaved);

            const githubTxt = await fetchGitHubLetterTxt();
            if (githubTxt !== null) {
                letterTextarea.value = githubTxt;
                saveLetterState(false);
                return;
            }

            if (EMBEDDED_SNAPSHOT && EMBEDDED_SNAPSHOT.letter && typeof EMBEDDED_SNAPSHOT.letter.text === 'string' && EMBEDDED_SNAPSHOT.letter.text.trim()) {
                letterTextarea.value = EMBEDDED_SNAPSHOT.letter.text;
                if (EMBEDDED_SNAPSHOT.letter.font && FONT_CLASSES.includes(EMBEDDED_SNAPSHOT.letter.font)) {
                    letterFontSelect.value = EMBEDDED_SNAPSHOT.letter.font;
                    applyLetterFont(EMBEDDED_SNAPSHOT.letter.font);
                }
                if (EMBEDDED_SNAPSHOT.letter.size) {
                    letterFontSize = EMBEDDED_SNAPSHOT.letter.size;
                    applyLetterSize(letterFontSize);
                }
                saveLetterState(false);
                return;
            }

            try {
                const respJson = await fetch('album/lettera.json?v=' + Date.now(), { cache: 'no-store' });
                if (respJson.ok) {
                    const data = await respJson.json();
                    if (data && typeof data.text === 'string' && data.text.trim()) {
                        letterTextarea.value = data.text;
                        if (data.font && FONT_CLASSES.includes(data.font)) {
                            letterFontSelect.value = data.font;
                            applyLetterFont(data.font);
                        }
                        if (data.size) {
                            letterFontSize = data.size;
                            applyLetterSize(letterFontSize);
                        }
                        saveLetterState(false);
                        return;
                    }
                }
            } catch (e) {}

            if (firebaseCloudReady && firestoreDb) {
                try {
                    const snap = await firestoreDb.collection('loveGiftShared').doc('letter').get();
                    if (snap.exists) {
                        const d = snap.data();
                        if (d && typeof d.text === 'string' && d.text.trim()) {
                            isApplyingRemoteCloudUpdate = true;
                            letterTextarea.value = d.text;
                            if (d.font && FONT_CLASSES.includes(d.font)) {
                                letterFontSelect.value = d.font;
                                applyLetterFont(d.font);
                            }
                            if (d.size) {
                                letterFontSize = d.size;
                                applyLetterSize(letterFontSize);
                            }
                            saveLetterState(false);
                            isApplyingRemoteCloudUpdate = false;
                            return;
                        }
                    }
                } catch (e) { isApplyingRemoteCloudUpdate = false; }
            }
        }

        /**
         * ============================================================================
         * 6. ALBUM FOTOGRAFICO A LIBRO (PERSISTENZA GARANTITA IN LOCALE E SU CLOUD)
         * ============================================================================
         */
        const albumPageSheet = document.getElementById('albumPageSheet');
        const albumPageTitleInput = document.getElementById('albumPageTitleInput');
        const albumEditTitleBtn = document.getElementById('albumEditTitleBtn');
        const albumDeletePageBtn = document.getElementById('albumDeletePageBtn');
        const albumPageBadge = document.getElementById('albumPageBadge');
        const albumPhotosGrid = document.getElementById('albumPhotosGrid');
        const albumPageCounter = document.getElementById('albumPageCounter');
        const albumPageDots = document.getElementById('albumPageDots');
        const albumPhotoUploadInput = document.getElementById('albumPhotoUploadInput');
        const albumAddSlotBtn = document.getElementById('albumAddSlotBtn');
        const albumNewPageBtn = document.getElementById('albumNewPageBtn');
        const albumPrevPageBtn = document.getElementById('albumPrevPageBtn');
        const albumNextPageBtn = document.getElementById('albumNextPageBtn');
        const albumStatusDot = document.getElementById('albumStatusDot');
        const albumStatusText = document.getElementById('albumStatusText');

        const openAlbumGitHubModalBtn = document.getElementById('openAlbumGitHubModalBtn');
        const albumGitHubModal = document.getElementById('albumGitHubModal');
        const closeAlbumGitHubModalBtn = document.getElementById('closeAlbumGitHubModalBtn');
        const syncAlbumNowBtn = document.getElementById('syncAlbumNowBtn');
        const exportStandaloneHtmlBtn = document.getElementById('exportStandaloneHtmlBtn');

        const albumPhotoDetailModal = document.getElementById('albumPhotoDetailModal');
        const closeAlbumPhotoDetailBtn = document.getElementById('closeAlbumPhotoDetailBtn');
        const albumDetailImg = document.getElementById('albumDetailImg');
        const albumDetailCaptionInput = document.getElementById('albumDetailCaptionInput');
        const albumDeletePhotoBtn = document.getElementById('albumDeletePhotoBtn');
        const albumSaveCaptionBtn = document.getElementById('albumSaveCaptionBtn');

        const ALBUM_STORAGE_KEY = 'lovePhotoAlbumData_v10';
        const ALBUM_META_LS_KEY = 'lovePhotoAlbumMeta_v10';
        const ALBUM_DB_NAME = 'LovePhotoAlbumIndexedDB_v4';
        const ALBUM_DB_STORE = 'albumStore';

        if (albumPhotoUploadInput) {
            albumPhotoUploadInput.setAttribute('multiple', 'multiple');
        }

        const DEFAULT_PAGE_TITLES = [
            "I nostri inizi",
            "Momenti insieme",
            "Ricordi speciali",
            "Sorrisi",
            "Un attimo perfetto",
            "Noi due",
            "Giorni felici",
            "Per sempre"
        ];

        function getDefaultPageTitle(idx) {
            return `Pagina ${idx + 1} • ${DEFAULT_PAGE_TITLES[idx % DEFAULT_PAGE_TITLES.length]}`;
        }

        let albumData = {
            pages: [
                { title: getDefaultPageTitle(0), slots: [] }
            ]
        };
        let currentAlbumPageIdx = 0;
        let pendingUploadSlot = null;
        let selectedPhotoDetail = null;
        // Selezione temporanea per scambiare l'ordine di due ricordi nella stessa pagina.
        let selectedPhotoSwapIndex = null;

        let cloudSyncQueue = Promise.resolve();
        let pendingSyncCount = 0;

        function enqueueCloudTask(taskFn) {
            pendingSyncCount++;
            cloudSyncQueue = cloudSyncQueue
                .then(async () => {
                    try {
                        await taskFn();
                    } finally {
                        pendingSyncCount = Math.max(0, pendingSyncCount - 1);
                    }
                })
                .catch((err) => {
                    pendingSyncCount = Math.max(0, pendingSyncCount - 1);
                    console.error("Errore coda sync Cloud:", err);
                });
            return cloudSyncQueue;
        }

        function openAlbumIDB() {
            return new Promise((resolve, reject) => {
                if (!window.indexedDB) {
                    reject(new Error('IndexedDB non supportato'));
                    return;
                }
                const req = indexedDB.open(ALBUM_DB_NAME, 1);
                req.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains(ALBUM_DB_STORE)) {
                        db.createObjectStore(ALBUM_DB_STORE);
                    }
                };
                req.onsuccess = (e) => resolve(e.target.result);
                req.onerror = (e) => reject(e.target.error);
            });
        }

        async function saveAlbumToIDB(dataObj) {
            try {
                const db = await openAlbumIDB();
                await new Promise((resolve, reject) => {
                    const tx = db.transaction(ALBUM_DB_STORE, 'readwrite');
                    tx.objectStore(ALBUM_DB_STORE).put(JSON.parse(JSON.stringify(dataObj)), 'albumData');
                    tx.oncomplete = () => resolve();
                    tx.onerror = (e) => reject(e.target.error);
                });
            } catch (e) {}
            await idbSet('albumDataBackup', dataObj);
        }

        async function loadAlbumFromIDB() {
            try {
                const db = await openAlbumIDB();
                const res = await new Promise((resolve, reject) => {
                    const tx = db.transaction(ALBUM_DB_STORE, 'readonly');
                    const req = tx.objectStore(ALBUM_DB_STORE).get('albumData');
                    req.onsuccess = () => resolve(req.result || null);
                    req.onerror = (e) => reject(e.target.error);
                });
                if (res) return res;
            } catch (e) {}
            return await idbGet('albumDataBackup');
        }

        async function loadLegacyAlbumFromOlderIDBs() {
            const legacyNames = ['LovePhotoAlbumIndexedDB_v3', 'LovePhotoAlbumIndexedDB_v2'];
            for (const dbName of legacyNames) {
                try {
                    if (!window.indexedDB) continue;
                    const found = await new Promise((resolve) => {
                        const req = indexedDB.open(dbName, 1);
                        req.onupgradeneeded = () => resolve(null);
                        req.onsuccess = (e) => {
                            const db = e.target.result;
                            if (!db.objectStoreNames.contains('albumStore')) {
                                resolve(null);
                                return;
                            }
                            const tx = db.transaction('albumStore', 'readonly');
                            const getReq = tx.objectStore('albumStore').get('albumData');
                            getReq.onsuccess = () => resolve(getReq.result || null);
                            getReq.onerror = () => resolve(null);
                        };
                        req.onerror = () => resolve(null);
                    });
                    if (found) return found;
                } catch (e) {}
            }
            return null;
        }

        function saveAlbumLocalStorageBackup() {
            try {
                const compactMeta = {
                    pages: (albumData.pages || []).map(pg => ({
                        title: pg.title || '',
                        slots: (pg.slots || []).map(s => s ? ({
                            id: s.id,
                            caption: typeof s.caption === 'string' ? s.caption : ''
                        }) : null)
                    }))
                };
                localStorage.setItem(ALBUM_META_LS_KEY, JSON.stringify(compactMeta));
            } catch (e) {}
            try {
                localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(albumData));
            } catch (e) {}
        }

        function mergeLocalCaptionsIntoAlbum(targetAlbum) {
            try {
                const rawMeta = localStorage.getItem(ALBUM_META_LS_KEY);
                if (!rawMeta) return targetAlbum;
                const meta = JSON.parse(rawMeta);
                if (!meta || !Array.isArray(meta.pages)) return targetAlbum;
                const captionById = new Map();
                meta.pages.forEach(pg => {
                    (pg.slots || []).forEach(s => {
                        if (s && s.id && typeof s.caption === 'string' && s.caption.trim()) {
                            captionById.set(s.id, s.caption);
                        }
                    });
                });
                if (captionById.size === 0) return targetAlbum;
                (targetAlbum.pages || []).forEach(pg => {
                    (pg.slots || []).forEach(s => {
                        if (s && s.id && (!s.caption || !s.caption.trim()) && captionById.has(s.id)) {
                            s.caption = captionById.get(s.id);
                        }
                    });
                });
            } catch (e) {}
            return targetAlbum;
        }

        async function saveAlbumLocally() {
            saveAlbumLocalStorageBackup();
            await saveAlbumToIDB(albumData);
        }

        function countTotalPhotosAndCaptions(dataObj) {
            let photos = 0;
            let captions = 0;
            for (const pg of (dataObj?.pages || [])) {
                for (const sl of (pg.slots || [])) {
                    if (sl && sl.src) {
                        photos++;
                        if (sl.caption && sl.caption.trim()) captions++;
                    }
                }
            }
            return { photos, captions };
        }

        function updateAlbumStatusUI(state, text) {
            if (albumStatusText) albumStatusText.textContent = text;
            const diagEl = document.getElementById('firebaseCloudDiag');
            if (diagEl) diagEl.textContent = "Stato: " + text;
            if (!albumStatusDot) return;
            if (state === 'ok') {
                albumStatusDot.className = 'inline-block w-2 h-2 rounded-full bg-emerald-500 shrink-0';
            } else if (state === 'syncing') {
                albumStatusDot.className = 'inline-block w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0';
            } else if (state === 'warn') {
                albumStatusDot.className = 'inline-block w-2 h-2 rounded-full bg-amber-500 shrink-0';
            } else if (state === 'error') {
                albumStatusDot.className = 'inline-block w-2 h-2 rounded-full bg-rose-500 shrink-0';
            } else {
                albumStatusDot.className = 'inline-block w-2 h-2 rounded-full bg-emerald-500 shrink-0';
            }
        }

        function normalizeAlbumStructure(raw) {
            if (!raw || !Array.isArray(raw.pages) || raw.pages.length === 0) {
                return { pages: [{ title: getDefaultPageTitle(0), slots: [] }] };
            }
            const pages = raw.pages.map((pg, idx) => {
                const title = (typeof pg.title === 'string' && pg.title.trim()) ? pg.title : getDefaultPageTitle(idx);
                let slots = [];
                if (Array.isArray(pg.slots)) {
                    slots = pg.slots.map(s => {
                        if (!s) return null;
                        return {
                            id: s.id || ('p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
                            src: s.src || s.path || '',
                            path: s.path || s.src || '',
                            caption: typeof s.caption === 'string' ? s.caption : '',
                            synced: Boolean(s.synced)
                        };
                    });
                } else if (Array.isArray(pg.photos)) {
                    slots = pg.photos.map(ph => ({
                        id: ph.id || ('p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
                        src: ph.src || ph.path || '',
                        path: ph.path || ph.src || '',
                        caption: typeof ph.caption === 'string' ? ph.caption : '',
                        synced: Boolean(ph.synced)
                    }));
                }
                return { title, slots };
            });
            return { pages };
        }

        function refreshAlbumStatusBadge() {
            const stats = countTotalPhotosAndCaptions(albumData);
            if (firebaseCloudReady) {
                updateAlbumStatusUI('ok', `Cloud attivo ✓ (${stats.photos} foto, ${stats.captions} dediche)`);
            } else {
                updateAlbumStatusUI('warn', `Offline • Salvato sul dispositivo (${stats.photos} foto)`);
            }
        }

        async function syncAlbumToFirebaseCloud() {
            if (!firebaseCloudReady || !firestoreDb || isApplyingRemoteCloudUpdate) return;
            try {
                updateAlbumStatusUI('syncing', 'Sincronizzazione nel cloud...');
                const totalPages = albumData.pages.length;
                const nowTs = Date.now();

                for (let idx = 0; idx < totalPages; idx++) {
                    const pg = albumData.pages[idx];
                    let cleanSlots = (pg.slots || []).map(sl => {
                        if (!sl) return null;
                        sl.synced = true;
                        return {
                            id: sl.id,
                            src: sl.src || '',
                            caption: typeof sl.caption === 'string' ? sl.caption : '',
                            synced: true
                        };
                    });

                    if (JSON.stringify(cleanSlots).length > 800000) {
                        for (let s = 0; s < cleanSlots.length; s++) {
                            if (cleanSlots[s] && cleanSlots[s].src && cleanSlots[s].src.startsWith('data:image')) {
                                cleanSlots[s].src = await reencodeDataUrl(cleanSlots[s].src, 420, 0.48);
                                if (pg.slots[s]) pg.slots[s].src = cleanSlots[s].src;
                            }
                        }
                    }

                    await firestoreDb.collection('loveGiftShared').doc('album_page_' + idx).set({
                        index: idx,
                        title: pg.title || getDefaultPageTitle(idx),
                        slots: cleanSlots,
                        updatedAt: nowTs
                    });
                }

                await firestoreDb.collection('loveGiftShared').doc('album_meta').set({
                    pageCount: totalPages,
                    updatedAt: nowTs
                });

                await saveAlbumLocally();
                refreshAlbumStatusBadge();
            } catch (err) {
                console.error("Errore salvataggio album su Firebase:", err);
                updateAlbumStatusUI('error', 'Errore sync cloud: ' + (err && err.message ? err.message : 'riprova'));
            }
        }

        async function fetchAlbumFromFirebaseCloud() {
            if (!firebaseCloudReady || !firestoreDb) return null;
            try {
                const metaSnap = await firestoreDb.collection('loveGiftShared').doc('album_meta').get();
                if (!metaSnap.exists) return null;
                const meta = metaSnap.data();
                const pageCount = Math.max(1, Number(meta.pageCount) || 1);
                const pages = [];
                for (let idx = 0; idx < pageCount; idx++) {
                    const pgSnap = await firestoreDb.collection('loveGiftShared').doc('album_page_' + idx).get();
                    if (pgSnap.exists) {
                        const d = pgSnap.data();
                        pages.push({
                            title: d.title || getDefaultPageTitle(idx),
                            slots: Array.isArray(d.slots) ? d.slots : []
                        });
                    } else {
                        pages.push({ title: getDefaultPageTitle(idx), slots: [] });
                    }
                }
                return { pages };
            } catch (e) {
                console.warn("Errore lettura album da Firebase:", e);
                return null;
            }
        }

        function setupFirebaseRealtimeListeners() {
            if (!firebaseCloudReady || !firestoreDb) return;

            let remoteAlbumRefreshTimer = null;
            // Ascolta solo i documenti album, non tutte le foto dei singoli ricordi.
            const albumDocId = firebase.firestore.FieldPath.documentId();
            firestoreDb.collection('loveGiftShared').where(albumDocId, '>=', 'album_').where(albumDocId, '<=', 'album_\uf8ff').onSnapshot((querySnap) => {
                if (pendingSyncCount > 0) return;
                let albumChanged = false;
                querySnap.docChanges().forEach((change) => {
                    const docId = change.doc.id;
                    if (docId === 'album_meta' || docId.startsWith('album_page_')) {
                        albumChanged = true;
                    }
                });
                if (!albumChanged) return;
                clearTimeout(remoteAlbumRefreshTimer);
                remoteAlbumRefreshTimer = setTimeout(async () => {
                    if (pendingSyncCount > 0) return;
                    const remoteAlbumRaw = await fetchAlbumFromFirebaseCloud();
                    if (remoteAlbumRaw) {
                        isApplyingRemoteCloudUpdate = true;
                        try {
                            albumData = normalizeAlbumStructure(remoteAlbumRaw);
                            await saveAlbumLocally();
                            renderAlbumPage();
                            refreshAlbumStatusBadge();
                        } finally {
                            isApplyingRemoteCloudUpdate = false;
                        }
                    }
                }, 250);
            }, (err) => console.warn("Listener collezione loveGiftShared:", err));

            firestoreDb.collection('loveGiftShared').doc('letter').onSnapshot((snap) => {
                if (!snap.exists || !letterTextarea || !letterFontSelect) return;
                const data = snap.data();
                if (!data || typeof data.text !== 'string') return;
                if (document.activeElement === letterTextarea) return;
                isApplyingRemoteCloudUpdate = true;
                try {
                    if (letterTextarea.value !== data.text) {
                        letterTextarea.value = data.text;
                    }
                    if (data.font && FONT_CLASSES.includes(data.font)) {
                        letterFontSelect.value = data.font;
                        applyLetterFont(data.font);
                    }
                    if (data.size) {
                        letterFontSize = data.size;
                        applyLetterSize(letterFontSize);
                    }
                    saveLetterState(false);
                } finally {
                    isApplyingRemoteCloudUpdate = false;
                }
            }, (err) => console.warn("Listener letter:", err));

            firestoreDb.collection('loveGiftShared').doc('songMeta').onSnapshot((snap) => {
                if (!snap.exists) return;
                const data = snap.data();
                if (!data || !data.meta) return;
                isApplyingRemoteCloudUpdate = true;
                try {
                    songMetaState = { ...songMetaState, ...data.meta };
                    applySongMetaToUI(songMetaState);
                    persistSongMeta({}, false);
                } finally {
                    isApplyingRemoteCloudUpdate = false;
                }
            }, (err) => console.warn("Listener songMeta:", err));

            firestoreDb.collection('loveGiftShared').doc('customCats').onSnapshot((snap) => {
                if (!snap.exists) return;
                const data = snap.data();
                if (!data || !data.images) return;
                isApplyingRemoteCloudUpdate = true;
                try {
                    customCatImages = { ...data.images };
                    saveCustomCatsToStorage(false);
                    if (currentCatState >= 0) renderCatVisual(currentCatState);
                } finally {
                    isApplyingRemoteCloudUpdate = false;
                }
            }, (err) => console.warn("Listener customCats:", err));
        }

        function saveLetterState(syncCloud = true) {
            if (!letterTextarea || !letterFontSelect) return;
            const payload = {
                text: letterTextarea.value,
                font: letterFontSelect.value,
                size: letterFontSize
            };
            idbSet(LETTER_STORAGE_KEY, payload);
            try {
                localStorage.setItem(LETTER_STORAGE_KEY, JSON.stringify(payload));
            } catch (e) {}
            try {
                sessionStorage.setItem(LETTER_STORAGE_KEY, JSON.stringify(payload));
            } catch (e) {}
            try {
                window.name = 'LOVE_LETTER_V1:' + JSON.stringify(payload);
            } catch (e) {}
            try {
                const hashStr = encodeLetterToHash(payload);
                if (hashStr && hashStr.length < 32000) {
                    history.replaceState(null, '', hashStr);
                }
            } catch (e) {}
            if (syncCloud && firebaseCloudReady && !isApplyingRemoteCloudUpdate) {
                pushCloudDoc('letter', payload);
            }
            letterTextarea.dispatchEvent(new Event('emma:letter-content'));
        }

        function applyLetterFont(fontClass) {
            if (!letterTextarea) return;
            FONT_CLASSES.forEach(c => letterTextarea.classList.remove(c));
            letterTextarea.classList.add(fontClass);
        }

        function applyLetterSize(px) {
            if (!letterTextarea) return;
            letterTextarea.style.fontSize = `${px}px`;
            if (letterSizeLabel) letterSizeLabel.textContent = `${px}px`;
        }

        if (letterTextarea) {
            letterTextarea.addEventListener('input', () => saveLetterState(true));
            letterTextarea.addEventListener('change', () => saveLetterState(true));
        }
        if (letterFontSelect) {
            letterFontSelect.addEventListener('change', (e) => {
                applyLetterFont(e.target.value);
                saveLetterState(true);
            });
        }
        if (letterSizeDown) {
            letterSizeDown.addEventListener('click', () => {
                if (letterFontSize > 14) {
                    letterFontSize -= 2;
                    applyLetterSize(letterFontSize);
                    saveLetterState(true);
                }
            });
        }
        if (letterSizeUp) {
            letterSizeUp.addEventListener('click', () => {
                if (letterFontSize < 30) {
                    letterFontSize += 2;
                    applyLetterSize(letterFontSize);
                    saveLetterState(true);
                }
            });
        }

        window.addEventListener('pagehide', () => {
            saveLetterState(false);
            saveAlbumLocalStorageBackup();
        });
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                saveLetterState(false);
                saveAlbumLocalStorageBackup();
            }
        });

        async function persistAlbumChanges(syncCloud = true) {
            await saveAlbumLocally();
            if (syncCloud && firebaseCloudReady && !isApplyingRemoteCloudUpdate) {
                await enqueueCloudTask(() => syncAlbumToFirebaseCloud());
            } else {
                refreshAlbumStatusBadge();
            }
        }

        function captureAlbumMemoryPositions() {
            const positions = new Map();
            if (!albumPhotosGrid) return positions;
            albumPhotosGrid.querySelectorAll('.album-photo-frame[data-memory-key]').forEach((el) => {
                const rect = el.getBoundingClientRect();
                positions.set(el.dataset.memoryKey, { left: rect.left, top: rect.top });
            });
            return positions;
        }

        function animateAlbumMemoryReorder(previousPositions) {
            if (!albumPhotosGrid || !previousPositions) return;
            albumPhotosGrid.querySelectorAll('.album-photo-frame[data-memory-key]').forEach((el) => {
                const previous = previousPositions.get(el.dataset.memoryKey);
                if (!previous || typeof el.animate !== 'function') return;
                const rect = el.getBoundingClientRect();
                const dx = previous.left - rect.left;
                const dy = previous.top - rect.top;
                if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
                el.animate(
                    [{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }],
                    { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
                );
            });
        }

        async function moveAlbumPhotoPosition(fromIndex, toIndex) {
            if (fromIndex === toIndex) return;
            const pageToEdit = albumData.pages[currentAlbumPageIdx];
            if (!pageToEdit || !Array.isArray(pageToEdit.slots)) return;
            const occupied = pageToEdit.slots.map((slot, slotIndex) => ({ slot, slotIndex })).filter(item => item.slot && item.slot.src);
            if (!occupied[fromIndex] || !occupied[toIndex]) return;
            const previousPositions = captureAlbumMemoryPositions();
            const orderedPhotos = occupied.map(item => item.slot);
            const [movingPhoto] = orderedPhotos.splice(fromIndex, 1);
            orderedPhotos.splice(toIndex, 0, movingPhoto);
            occupied.forEach((item, index) => { pageToEdit.slots[item.slotIndex] = orderedPhotos[index]; });
            selectedPhotoSwapIndex = null;
            renderAlbumPage();
            animateAlbumMemoryReorder(previousPositions);
            await persistAlbumChanges(true);
            showToast('Ricordi riordinati e salvati.');
        }

        function bindAlbumMemoryDrag(handle, index) {
            let startX = 0, startY = 0, currentTarget = index, dragging = false;
            const clearDrag = () => {
                document.querySelectorAll('.album-photo-frame').forEach(el => {
                    el.style.removeProperty('opacity');
                    el.style.removeProperty('box-shadow');
                    el.style.removeProperty('outline');
                    el.style.removeProperty('transform');
                    el.style.removeProperty('z-index');
                });
            };
            handle.addEventListener('pointerdown', (event) => {
                event.preventDefault(); event.stopPropagation();
                startX = event.clientX; startY = event.clientY; currentTarget = index; dragging = true;
                handle.setPointerCapture?.(event.pointerId);
                const frame = handle.closest('.album-photo-frame');
                if (frame) { frame.style.opacity = '.72'; frame.style.transform = 'scale(.96) rotate(-2deg)'; frame.style.zIndex = '40'; frame.style.boxShadow = '0 18px 35px rgba(158,11,61,.28)'; }
            });
            handle.addEventListener('pointermove', (event) => {
                if (!dragging) return;
                event.preventDefault();
                if (Math.abs(event.clientX - startX) + Math.abs(event.clientY - startY) < 5) return;
                const under = document.elementFromPoint(event.clientX, event.clientY);
                const targetFrame = under?.closest?.('.album-photo-frame');
                const frames = Array.from(albumPhotosGrid.querySelectorAll('.album-photo-frame'));
                const nextIndex = targetFrame ? frames.indexOf(targetFrame) : -1;
                if (nextIndex >= 0) {
                    currentTarget = nextIndex;
                    frames.forEach((el, idx) => {
                        if (idx === nextIndex && idx !== index) { el.style.outline = '3px dashed #9E0B3D'; el.style.transform = 'scale(1.035)'; }
                        else if (el !== handle.closest('.album-photo-frame')) { el.style.removeProperty('outline'); el.style.removeProperty('transform'); }
                    });
                }
            });
            const finish = async (event) => {
                if (!dragging) return;
                dragging = false;
                const under = document.elementFromPoint(event.clientX, event.clientY);
                const targetFrame = under?.closest?.('.album-photo-frame');
                const frames = Array.from(albumPhotosGrid.querySelectorAll('.album-photo-frame'));
                const targetIndex = targetFrame ? frames.indexOf(targetFrame) : currentTarget;
                clearDrag();
                if (targetIndex >= 0 && targetIndex !== index) await moveAlbumPhotoPosition(index, targetIndex);
            };
            handle.addEventListener('pointerup', finish);
            handle.addEventListener('pointercancel', () => { dragging = false; clearDrag(); });
        }

        function renderAlbumPage() {
            if (!albumPhotosGrid) return;
            const totalPages = albumData.pages.length;
            if (currentAlbumPageIdx < 0) currentAlbumPageIdx = 0;
            if (currentAlbumPageIdx >= totalPages) currentAlbumPageIdx = totalPages - 1;

            const page = albumData.pages[currentAlbumPageIdx];
            if (albumPageTitleInput) {
                albumPageTitleInput.value = page.title || getDefaultPageTitle(currentAlbumPageIdx);
            }
            if (albumPageCounter) {
                albumPageCounter.textContent = `Pag. ${currentAlbumPageIdx + 1} / ${totalPages}`;
            }

            const activePhotos = (page.slots || []).filter(s => s && s.src);
            const photoCount = activePhotos.length;
            if (albumPageBadge) {
                albumPageBadge.textContent = `${photoCount} / 6 foto`;
            }

            if (albumAddSlotBtn) {
                if (photoCount >= 6) {
                    albumAddSlotBtn.classList.add('opacity-50');
                } else {
                    albumAddSlotBtn.classList.remove('opacity-50');
                }
            }

            if (albumPrevPageBtn) albumPrevPageBtn.disabled = currentAlbumPageIdx <= 0;
            if (albumNextPageBtn) albumNextPageBtn.disabled = currentAlbumPageIdx >= totalPages - 1;

            if (albumPageDots) {
                albumPageDots.innerHTML = '';
                for (let i = 0; i < Math.min(totalPages, 8); i++) {
                    const dot = document.createElement('button');
                    dot.type = 'button';
                    dot.className = i === currentAlbumPageIdx
                        ? 'w-3.5 h-1.5 rounded-full bg-[#9E0B3D] transition-all'
                        : 'w-1.5 h-1.5 rounded-full bg-[#E6B8C6] hover:bg-[#C87A92] transition-all';
                    dot.title = `Vai a pagina ${i + 1}`;
                    dot.addEventListener('click', () => {
                        if (i !== currentAlbumPageIdx) {
                            flipAlbumSheet(i > currentAlbumPageIdx ? 'next' : 'prev', i);
                        }
                    });
                    albumPageDots.appendChild(dot);
                }
            }

            albumPhotosGrid.innerHTML = '';

            if (photoCount === 0) {
                const emptyBox = document.createElement('div');
                emptyBox.className = 'w-full h-full flex flex-col items-center justify-center text-center p-4 select-none';
                emptyBox.innerHTML = `
                    <div class="w-14 h-14 rounded-2xl bg-[#FCE4EC] border border-[#F3C2D2] flex items-center justify-center text-[#9E0B3D] text-2xl mb-2.5 shadow-sm">
                        <i class="fa-solid fa-images"></i>
                    </div>
                    <p class="font-caveat text-xl font-bold text-[#9E0B3D] mb-1">Nessuna foto in questa pagina</p>
                    <p class="text-[11px] font-bold text-[#8C4A60] max-w-[230px] leading-snug mb-3">
                        Tocca <strong>"Aggiungi foto"</strong> qui sotto per inserire fino a 6 foto in questa pagina del quaderno.
                    </p>
                    <button type="button" id="emptyPageAddBtn"
                        class="px-4 py-2 rounded-full bg-[#9E0B3D] hover:bg-[#b30d45] text-white text-xs font-extrabold shadow transition active:scale-95">
                        <i class="fa-solid fa-plus mr-1"></i> Aggiungi la prima foto
                    </button>
                `;
                albumPhotosGrid.appendChild(emptyBox);
                const btn = emptyBox.querySelector('#emptyPageAddBtn');
                if (btn) {
                    btn.addEventListener('click', () => {
                        pendingUploadSlot = null;
                        if (albumPhotoUploadInput) albumPhotoUploadInput.click();
                    });
                }
                return;
            }

            const tilts = ['-rotate-1.5', 'rotate-1.5', 'rotate-1', '-rotate-1', '-rotate-1.5', 'rotate-1.5'];
            const gridContainer = document.createElement('div');

            if (photoCount === 1) {
                gridContainer.className = 'w-full h-full flex items-center justify-center p-2';
            } else if (photoCount === 2) {
                gridContainer.className = 'w-full h-full grid grid-cols-2 gap-2.5 items-center p-1.5';
            } else if (photoCount <= 4) {
                gridContainer.className = 'w-full h-full grid grid-cols-2 grid-rows-2 gap-2 p-1';
            } else {
                gridContainer.className = 'w-full h-full grid grid-cols-3 grid-rows-2 gap-1.5 p-0.5';
            }

            activePhotos.forEach((slotObj, i) => {
                const frame = document.createElement('div');
                const sizeClass = photoCount === 1
                    ? 'w-[74%] max-w-[225px] aspect-square'
                    : (photoCount === 2 ? 'w-full aspect-square max-h-[175px]' : 'w-full h-full min-h-0');

                frame.className = `album-photo-frame ${sizeClass} ${tilts[i % tilts.length]} flex flex-col cursor-pointer overflow-hidden relative`;
                frame.dataset.memoryKey = String(slotObj.id || slotObj.path || slotObj.src || `memory-${i}`);
                if (selectedPhotoSwapIndex === i) {
                    frame.style.outline = '3px solid #9E0B3D';
                    frame.style.outlineOffset = '2px';
                    frame.style.transform = 'scale(1.025)';
                }


                const imgWrap = document.createElement('div');
                imgWrap.className = 'relative w-full flex-1 min-h-0 overflow-hidden rounded-[2px] bg-[#FDF5F7]';

                const img = document.createElement('img');
                img.src = slotObj.src;
                img.alt = slotObj.caption || `Foto ${i + 1}`;
                img.className = 'w-full h-full object-cover';
                imgWrap.appendChild(img);

                const capBar = document.createElement('div');
                capBar.className = 'w-full min-h-9 px-1.5 flex items-center gap-1 shrink-0 bg-white relative z-10';
                const capText = document.createElement('span');
                capText.className = 'min-w-0 flex-1 text-center font-caveat text-sm sm:text-base font-bold text-[#6E1E3B] leading-none truncate';
                capText.textContent = slotObj.caption && slotObj.caption.trim() ? slotObj.caption : '♥';
                const dragHandle = document.createElement('button');
                dragHandle.type = 'button';
                dragHandle.className = 'album-memory-drag-handle shrink-0 w-8 h-8 min-w-[32px] rounded-lg border-2 border-[#9E0B3D] bg-[#FFF1F5] text-[#9E0B3D] shadow-md flex items-center justify-center text-lg font-black cursor-grab active:cursor-grabbing';
                dragHandle.innerHTML = '<i class="fa-solid fa-grip-lines" aria-hidden="true"></i>';
                dragHandle.title = 'Tieni premuto e trascina per riordinare i ricordi';
                dragHandle.setAttribute('aria-label', dragHandle.title);
                dragHandle.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); });
                bindAlbumMemoryDrag(dragHandle, i);
                capBar.appendChild(capText); capBar.appendChild(dragHandle);
                frame.appendChild(imgWrap); frame.appendChild(capBar);

                frame.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    if (selectedPhotoSwapIndex !== null) {
                        const firstIndex = selectedPhotoSwapIndex;
                        if (firstIndex === i) {
                            selectedPhotoSwapIndex = null;
                            renderAlbumPage();
                            showToast('Spostamento annullato.');
                        } else {
                            await swapAlbumPhotoPositions(firstIndex, i);
                        }
                        return;
                    }
                    openPhotoDetailModal(currentAlbumPageIdx, i);
                });

                gridContainer.appendChild(frame);
            });

            albumPhotosGrid.appendChild(gridContainer);
        }

        let isFlippingAlbumPage = false;
        function flipAlbumSheet(direction, targetIdx) {
            if (isFlippingAlbumPage) return;
            selectedPhotoSwapIndex = null;
            if (targetIdx < 0 || targetIdx >= albumData.pages.length) return;
            if (!albumPageSheet) {
                currentAlbumPageIdx = targetIdx;
                renderAlbumPage();
                return;
            }
            isFlippingAlbumPage = true;
            const animClass = direction === 'next' ? 'page-turn-next' : 'page-turn-prev';
            albumPageSheet.classList.remove('page-turn-next', 'page-turn-prev');
            void albumPageSheet.offsetWidth;
            albumPageSheet.classList.add(animClass);

            setTimeout(() => {
                currentAlbumPageIdx = targetIdx;
                renderAlbumPage();
            }, 340);

            setTimeout(() => {
                albumPageSheet.classList.remove(animClass);
                isFlippingAlbumPage = false;
            }, 740);
        }

        if (albumPrevPageBtn) {
            albumPrevPageBtn.addEventListener('click', () => {
                if (currentAlbumPageIdx > 0) {
                    flipAlbumSheet('prev', currentAlbumPageIdx - 1);
                }
            });
        }

        if (albumNextPageBtn) {
            albumNextPageBtn.addEventListener('click', () => {
                if (currentAlbumPageIdx < albumData.pages.length - 1) {
                    flipAlbumSheet('next', currentAlbumPageIdx + 1);
                }
            });
        }

        if (albumNewPageBtn) {
            albumNewPageBtn.addEventListener('click', async () => {
                const newIdx = albumData.pages.length;
                albumData.pages.push({
                    title: getDefaultPageTitle(newIdx),
                    slots: []
                });
                await persistAlbumChanges(true);
                flipAlbumSheet('next', newIdx);
                showToast(`Creata Pagina ${newIdx + 1}!`);
            });
        }

        if (albumDeletePageBtn) {
            albumDeletePageBtn.addEventListener('click', async () => {
                if (albumData.pages.length <= 1) {
                    albumData.pages[0] = { title: getDefaultPageTitle(0), slots: [] };
                    await persistAlbumChanges(true);
                    renderAlbumPage();
                    showToast("Pagina svuotata!");
                    return;
                }
                const removedIdx = currentAlbumPageIdx;
                albumData.pages.splice(removedIdx, 1);
                albumData.pages.forEach((pg, idx) => {
                    if (!pg.title || /^Pagina \d+/.test(pg.title)) {
                        pg.title = getDefaultPageTitle(idx);
                    }
                });
                currentAlbumPageIdx = Math.max(0, Math.min(removedIdx, albumData.pages.length - 1));
                await persistAlbumChanges(true);
                renderAlbumPage();
                showToast("Pagina eliminata!");
            });
        }

        let titleSaveTimeout = null;
        if (albumPageTitleInput) {
            albumPageTitleInput.addEventListener('input', (e) => {
                const page = albumData.pages[currentAlbumPageIdx];
                if (!page) return;
                page.title = e.target.value;
                saveAlbumLocalStorageBackup();
                clearTimeout(titleSaveTimeout);
                titleSaveTimeout = setTimeout(() => {
                    persistAlbumChanges(true);
                }, 450);
            });
            albumPageTitleInput.addEventListener('change', () => {
                persistAlbumChanges(true);
            });
        }

        if (albumEditTitleBtn && albumPageTitleInput) {
            albumEditTitleBtn.addEventListener('click', () => {
                albumPageTitleInput.focus();
                albumPageTitleInput.select();
            });
        }

        if (albumAddSlotBtn && albumPhotoUploadInput) {
            albumAddSlotBtn.addEventListener('click', () => {
                const page = albumData.pages[currentAlbumPageIdx];
                const currentCount = (page.slots || []).filter(s => s && s.src).length;
                if (currentCount >= 6) {
                    const nextIdx = albumData.pages.length;
                    albumData.pages.push({
                        title: getDefaultPageTitle(nextIdx),
                        slots: []
                    });
                    currentAlbumPageIdx = nextIdx;
                    renderAlbumPage();
                    showToast(`Pagina piena (6/6): aperta Pagina ${nextIdx + 1}!`);
                }
                pendingUploadSlot = null;
                albumPhotoUploadInput.click();
            });
        }

        function compressImageToDataUrl(file, maxSide = 760, quality = 0.72) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    const img = new Image();
                    img.onload = () => {
                        let w = img.width;
                        let h = img.height;
                        if (w > maxSide || h > maxSide) {
                            if (w > h) {
                                h = Math.round((h * maxSide) / w);
                                w = maxSide;
                            } else {
                                w = Math.round((w * maxSide) / h);
                                h = maxSide;
                            }
                        }
                        const canvas = document.createElement('canvas');
                        canvas.width = w;
                        canvas.height = h;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, w, h);
                        resolve(canvas.toDataURL('image/jpeg', quality));
                    };
                    img.onerror = reject;
                    img.src = ev.target.result;
                };
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        }

        async function reencodeDataUrl(dataUrl, maxSide = 600, quality = 0.62) {
            return new Promise((resolve) => {
                const img = new Image();
                img.onload = () => {
                    let w = img.width;
                    let h = img.height;
                    if (w > maxSide || h > maxSide) {
                        if (w > h) {
                            h = Math.round((h * maxSide) / w);
                            w = maxSide;
                        } else {
                            w = Math.round((w * maxSide) / h);
                            h = maxSide;
                        }
                    }
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                    resolve(canvas.toDataURL('image/jpeg', quality));
                };
                img.onerror = () => resolve(dataUrl);
                img.src = dataUrl;
            });
        }

        if (albumPhotoUploadInput) {
            albumPhotoUploadInput.addEventListener('change', async (e) => {
                const files = Array.from(e.target.files || []);
                if (files.length === 0) return;

                updateAlbumStatusUI('syncing', `Caricamento di ${files.length} foto...`);

                let addedCount = 0;
                for (const file of files) {
                    try {
                        const dataUrl = await compressImageToDataUrl(file, 760, 0.72);
                        let targetPage = albumData.pages[currentAlbumPageIdx];
                        if (!targetPage) {
                            targetPage = { title: getDefaultPageTitle(currentAlbumPageIdx), slots: [] };
                            albumData.pages[currentAlbumPageIdx] = targetPage;
                        }
                        if (!Array.isArray(targetPage.slots)) targetPage.slots = [];
                        targetPage.slots = targetPage.slots.filter(s => s && s.src);

                        if (targetPage.slots.length >= 6) {
                            const nextIdx = albumData.pages.length;
                            targetPage = { title: getDefaultPageTitle(nextIdx), slots: [] };
                            albumData.pages.push(targetPage);
                            currentAlbumPageIdx = nextIdx;
                        }

                        targetPage.slots.push({
                            id: 'photo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                            src: dataUrl,
                            path: dataUrl,
                            caption: '',
                            synced: false
                        });
                        addedCount++;
                    } catch (err) {
                        console.error("Errore elaborazione foto:", err);
                    }
                }

                pendingUploadSlot = null;
                albumPhotoUploadInput.value = '';

                if (addedCount > 0) {
                    renderAlbumPage();
                    await persistAlbumChanges(true);
                    showToast(addedCount === 1 ? "Foto aggiunta e salvata!" : `${addedCount} foto aggiunte e salvate!`);
                } else {
                    refreshAlbumStatusBadge();
                }
            });
        }

        function openPhotoDetailModal(pageIdx, photoIdx) {
            const page = albumData.pages[pageIdx];
            if (!page) return;
            const activePhotos = (page.slots || []).filter(s => s && s.src);
            const photoObj = activePhotos[photoIdx];
            if (!photoObj || !albumPhotoDetailModal) return;

            selectedPhotoDetail = { pageIdx, photoIdx, photoId: photoObj.id };
            if (albumDetailImg) albumDetailImg.src = photoObj.src;
            if (albumDetailCaptionInput) albumDetailCaptionInput.value = photoObj.caption || '';
            albumPhotoDetailModal.classList.remove('hidden');
        }

        function closePhotoDetailModal() {
            if (albumPhotoDetailModal) albumPhotoDetailModal.classList.add('hidden');
            selectedPhotoDetail = null;
        }

        if (closeAlbumPhotoDetailBtn) {
            closeAlbumPhotoDetailBtn.addEventListener('click', closePhotoDetailModal);
        }

        if (albumSaveCaptionBtn) {
            albumSaveCaptionBtn.addEventListener('click', async () => {
                if (!selectedPhotoDetail) return;
                const { pageIdx, photoIdx, photoId } = selectedPhotoDetail;
                const page = albumData.pages[pageIdx];
                if (!page) return;
                const activePhotos = (page.slots || []).filter(s => s && s.src);
                const target = activePhotos.find(p => p.id === photoId) || activePhotos[photoIdx];
                if (target) {
                    target.caption = albumDetailCaptionInput ? albumDetailCaptionInput.value.trim() : '';
                    renderAlbumPage();
                    await persistAlbumChanges(true);
                    showToast("Dedica salvata!");
                }
                closePhotoDetailModal();
            });
        }

        if (albumDeletePhotoBtn) {
            albumDeletePhotoBtn.addEventListener('click', async () => {
                if (!selectedPhotoDetail) return;
                const { pageIdx, photoIdx, photoId } = selectedPhotoDetail;
                const page = albumData.pages[pageIdx];
                if (!page) return;
                const activePhotos = (page.slots || []).filter(s => s && s.src);
                const target = activePhotos.find(p => p.id === photoId) || activePhotos[photoIdx];
                if (target) {
                    page.slots = (page.slots || []).filter(s => s && s !== target && s.id !== target.id);
                    renderAlbumPage();
                    await persistAlbumChanges(true);
                    showToast("Foto eliminata!");
                }
                closePhotoDetailModal();
            });
        }

        if (openAlbumGitHubModalBtn && albumGitHubModal) {
            openAlbumGitHubModalBtn.addEventListener('click', () => {
                refreshAlbumStatusBadge();
                albumGitHubModal.classList.remove('hidden');
            });
        }
        if (closeAlbumGitHubModalBtn && albumGitHubModal) {
            closeAlbumGitHubModalBtn.addEventListener('click', () => {
                albumGitHubModal.classList.add('hidden');
            });
        }

        if (syncAlbumNowBtn) {
            syncAlbumNowBtn.addEventListener('click', async () => {
                saveLetterState(true);
                persistSongMeta({}, true);
                saveCustomCatsToStorage(true);
                await persistAlbumChanges(true);
                showToast("Sincronizzazione cloud completata!");
            });
        }

        if (exportStandaloneHtmlBtn) {
            exportStandaloneHtmlBtn.addEventListener('click', async () => {
                saveLetterState(false);
                await saveAlbumLocally();

                const snapshot = {
                    exportedAt: new Date().toISOString(),
                    album: albumData,
                    letter: {
                        text: letterTextarea ? letterTextarea.value : '',
                        font: letterFontSelect ? letterFontSelect.value : 'font-caveat',
                        size: letterFontSize
                    },
                    songMeta: songMetaState,
                    customCatImages: customCatImages
                };

                const serialized = JSON.stringify(snapshot).replace(/<\/script>/gi, '<\/script>');
                let fullHtml = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
                fullHtml = fullHtml.replace(
                    /<script id="embeddedGiftData" type="application\/json">[\s\S]*?<\/script>/,
                    `<script id="embeddedGiftData" type="application/json">${serialized}<\/script>`
                );

                const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'index.html';
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 4000);
                showToast("Copia backup index.html scaricata!");
            });
        }

        async function initAlbumData() {
            updateAlbumStatusUI('syncing', 'Caricamento album...');

            let localAlbum = await loadAlbumFromIDB();
            if (!localAlbum) {
                localAlbum = await loadLegacyAlbumFromOlderIDBs();
            }
            if (!localAlbum) {
                try {
                    const lsRaw = localStorage.getItem(ALBUM_STORAGE_KEY);
                    if (lsRaw) localAlbum = JSON.parse(lsRaw);
                } catch (e) {}
            }

            if (localAlbum && Array.isArray(localAlbum.pages) && localAlbum.pages.length > 0) {
                albumData = normalizeAlbumStructure(localAlbum);
                albumData = mergeLocalCaptionsIntoAlbum(albumData);
                renderAlbumPage();
            } else if (EMBEDDED_SNAPSHOT && EMBEDDED_SNAPSHOT.album && Array.isArray(EMBEDDED_SNAPSHOT.album.pages)) {
                albumData = normalizeAlbumStructure(EMBEDDED_SNAPSHOT.album);
                albumData = mergeLocalCaptionsIntoAlbum(albumData);
                renderAlbumPage();
            } else {
                try {
                    const resp = await fetch('album/album.json?t=' + Date.now(), { cache: 'no-store' });
                    if (resp.ok) {
                        const remoteJson = await resp.json();
                        if (remoteJson && Array.isArray(remoteJson.pages) && remoteJson.pages.length > 0) {
                            albumData = normalizeAlbumStructure(remoteJson);
                            albumData = mergeLocalCaptionsIntoAlbum(albumData);
                            await saveAlbumLocally();
                            renderAlbumPage();
                        }
                    }
                } catch (e) {}
            }

            if (firebaseCloudReady && firestoreDb) {
                const cloudAlbum = await fetchAlbumFromFirebaseCloud();
                if (cloudAlbum && Array.isArray(cloudAlbum.pages) && cloudAlbum.pages.length > 0) {
                    const cloudNormalized = normalizeAlbumStructure(cloudAlbum);
                    const localStats = countTotalPhotosAndCaptions(albumData);
                    const cloudStats = countTotalPhotosAndCaptions(cloudNormalized);
                    if (
                        cloudStats.photos > localStats.photos ||
                        cloudStats.captions > localStats.captions ||
                        (cloudStats.photos === localStats.photos && cloudNormalized.pages.length >= albumData.pages.length && cloudStats.photos > 0)
                    ) {
                        isApplyingRemoteCloudUpdate = true;
                        albumData = mergeLocalCaptionsIntoAlbum(cloudNormalized);
                        await saveAlbumLocally();
                        renderAlbumPage();
                        isApplyingRemoteCloudUpdate = false;
                    } else if (localStats.photos > 0 || localStats.captions > 0) {
                        enqueueCloudTask(() => syncAlbumToFirebaseCloud());
                    }
                } else {
                    const localStats = countTotalPhotosAndCaptions(albumData);
                    if (localStats.photos > 0 || localStats.captions > 0) {
                        enqueueCloudTask(() => syncAlbumToFirebaseCloud());
                    }
                }
                setupFirebaseRealtimeListeners();
            }

            renderAlbumPage();
            refreshAlbumStatusBadge();
        }


        // ============================================================================
        // PRIMO PACCO: SEZIONI PERSONALIZZABILI CON FOTO, TITOLO E DESCRIZIONE
        // ============================================================================
        function initStorySections() {
            const panel = document.getElementById('giftPanelTop');
            const content = document.getElementById('storySectionsContent');
            const menuBtn = document.getElementById('storySectionsMenuBtn');
            const menu = document.getElementById('storySectionsMenu');
            const menuClose = document.getElementById('storySectionsMenuClose');
            const menuList = document.getElementById('storySectionsList');
            const countLabel = document.getElementById('storySectionsCount');
            const addBtn = document.getElementById('addStorySectionBtn');
            const statusLabel = document.getElementById('storySectionsSaveStatus');
            const restoreBtn = document.getElementById('restoreStorySectionsBtn');
            if (!panel || !content || !menuBtn || !menu || !menuList || !addBtn || !window.EmmaStorySync) return;

            const STORAGE_KEY = 'loveGiftStorySections_v1';
            const JOURNAL_KEY = 'loveGiftStorySections_sync_v2';
            const sync = window.EmmaStorySync;
            const cloud = firebaseCloudReady && firestoreDb ? sync.createCloudStore(firestoreDb) : null;
            let sections = [], recorded = [], pending = [], recoverable = [], legacyLocal = [];
            let saveTimer = null, retryTimer = null, refreshTimer = null;
            let inFlight = 0, syncing = false, loaded = false, cloudHydrated=false, refreshing=false, localRevision = 0, refreshGeneration = 0;
            let retryDelay=1500, writeChain=Promise.resolve(), unsubscribe=null;
            addBtn.disabled=true;

            function setStatus(message) { if(statusLabel)statusLabel.textContent=message; }
            function updateRestore(){
                if(!restoreBtn)return;
                restoreBtn.classList.toggle('hidden',!recoverable.length);
                restoreBtn.textContent='Recupera '+recoverable.length+' '+(recoverable.length===1?'ricordo locale':'ricordi locali');
            }
            const copy=value=>JSON.parse(JSON.stringify(value));
            function readLocal(key){
                try { return JSON.parse(localStorage.getItem(key)||'null'); } catch(error){return null;}
            }

            const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
            }[ch]));

            function openMenu() {
                menu.classList.remove('hidden');
                menuBtn.setAttribute('aria-expanded', 'true');
            }
            function closeMenu() {
                menu.classList.add('hidden');
                menuBtn.setAttribute('aria-expanded', 'false');
            }

            function renderMenu() {
                const total = sections.length;
                countLabel.textContent = total + (total === 1 ? ' sezione' : ' sezioni');
                if (!total) {
                    menuList.innerHTML = '<p class="story-menu-empty">Non hai ancora creato sezioni.</p>';
                    return;
                }
                menuList.innerHTML = sections.map((section, index) => {
                    const title = (section.title || '').trim() || 'Sezione ' + (index + 1);
                    return `<div class="story-menu-item">
                        <span class="story-menu-item-title"><span class="story-menu-number">${index + 1}</span>${escapeHtml(title)}</span>
                        <button type="button" class="story-remove-btn" data-remove-story="${index}" aria-label="Elimina sezione ${index + 1}" title="Elimina questa sezione">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>`;
                }).join('');
            }

            function reorderStorySections(fromIndex, toIndex) {
                if (fromIndex === toIndex || !sections[fromIndex] || !sections[toIndex]) return;
                const before = new Map();
                content.querySelectorAll('.story-section-card[data-story-id]').forEach(card => { const r = card.getBoundingClientRect(); before.set(card.dataset.storyId, {left:r.left, top:r.top}); });
                const moving = sections.splice(fromIndex, 1)[0]; sections.splice(toIndex, 0, moving);
                renderSections();
                content.querySelectorAll('.story-section-card[data-story-id]').forEach(card => {
                    const old = before.get(card.dataset.storyId); if (!old || !card.animate) return;
                    const rect = card.getBoundingClientRect(); const dx = old.left - rect.left; const dy = old.top - rect.top;
                    if (Math.abs(dx) + Math.abs(dy) > 1) card.animate([{transform:'translate('+dx+'px,'+dy+'px) scale(.98)'},{transform:'translate(0,0) scale(1)'}], {duration:720,easing:'cubic-bezier(.16,1,.3,1)'});
                });
                scheduleSave(); if (typeof showToast === 'function') showToast('Ricordi riordinati e salvati.');
            }
            function attachStoryDragHandles() {
                content.querySelectorAll('[data-story-drag]').forEach(handle => {
                    let dragging = false; let targetIndex = -1; let pointerX = 0; let pointerY = 0; let autoScrollFrame = 0;
                    const dragCard = () => handle.closest('.story-section-card');
                    const clearTargets = () => content.querySelectorAll('.story-section-card').forEach(card => card.classList.remove('story-section-dragging','story-section-drop-target'));
                    const updateDropTarget = () => {
                        const under = document.elementFromPoint(pointerX, pointerY);
                        const target = under && under.closest ? under.closest('.story-section-card[data-story-section]') : null;
                        if (!target) return;
                        targetIndex = Number(target.dataset.storySection);
                        content.querySelectorAll('.story-section-card').forEach(card => card.classList.toggle('story-section-drop-target', card === target && card !== dragCard()));
                    };
                    const autoScroll = () => {
                        if (!dragging) { autoScrollFrame = 0; return; }
                        const rect = content.getBoundingClientRect();
                        const edge = Math.min(110, Math.max(64, rect.height * 0.18));
                        let delta = 0;
                        if (pointerY < rect.top + edge) {
                            const intensity = Math.min(1, (rect.top + edge - pointerY) / edge);
                            delta = -Math.ceil(3 + intensity * 17);
                        } else if (pointerY > rect.bottom - edge) {
                            const intensity = Math.min(1, (pointerY - (rect.bottom - edge)) / edge);
                            delta = Math.ceil(3 + intensity * 17);
                        }
                        if (delta) {
                            const before = content.scrollTop;
                            content.scrollTop += delta;
                            if (content.scrollTop !== before) updateDropTarget();
                        }
                        autoScrollFrame = requestAnimationFrame(autoScroll);
                    };
                    handle.addEventListener('pointerdown', event => {
                        event.preventDefault(); event.stopPropagation();
                        dragging = true; pointerX = event.clientX; pointerY = event.clientY; targetIndex = Number(handle.dataset.storyDrag);
                        handle.setPointerCapture?.(event.pointerId);
                        const card = dragCard(); if (card) card.classList.add('story-section-dragging');
                        if (!autoScrollFrame) autoScrollFrame = requestAnimationFrame(autoScroll);
                    });
                    handle.addEventListener('pointermove', event => {
                        if (!dragging) return; event.preventDefault();
                        pointerX = event.clientX; pointerY = event.clientY; updateDropTarget();
                    });
                    const finish = event => {
                        if (!dragging) return; dragging = false;
                        pointerX = event.clientX; pointerY = event.clientY; updateDropTarget();
                        if (autoScrollFrame) { cancelAnimationFrame(autoScrollFrame); autoScrollFrame = 0; }
                        const fromIndex = Number(handle.dataset.storyDrag);
                        clearTargets();
                        if (Number.isInteger(targetIndex) && targetIndex >= 0 && targetIndex < sections.length && targetIndex !== fromIndex) reorderStorySections(fromIndex, targetIndex);
                    };
                    handle.addEventListener('pointerup', finish);
                    handle.addEventListener('pointercancel', () => {
                        dragging = false; if (autoScrollFrame) { cancelAnimationFrame(autoScrollFrame); autoScrollFrame = 0; } clearTargets();
                    });
                    handle.addEventListener('lostpointercapture', () => {
                        if (!dragging) return; dragging = false; if (autoScrollFrame) { cancelAnimationFrame(autoScrollFrame); autoScrollFrame = 0; } clearTargets();
                    });
                    handle.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); });
                });
            }
            function renderSections() {
                if (!sections.length) {
                    content.innerHTML = '<div class="story-empty-state"><div class="story-empty-icon"><i class="fa-regular fa-images"></i></div><h2>La vostra storia</h2><p>Apri il piccolo menu in alto a sinistra per aggiungere la prima sezione.</p></div>';
                    renderMenu();
                    return;
                }

                content.innerHTML = sections.map((section, index) => {
                    const imageSide = index % 2 === 0 ? 'left' : 'right';
                    const imageMarkup = section.image
                        ? `<img src="${escapeHtml(section.image)}" alt="Foto della sezione ${index + 1}" class="story-section-photo">`
                        : `<div class="story-photo-placeholder"><i class="fa-regular fa-image"></i><span>Aggiungi una foto</span></div>`;
                    const sectionId = escapeHtml(section.id || ('story-index-' + index));
                    return `<article class="story-section-card ${imageSide === 'right' ? 'story-section-reverse' : ''}" data-story-section="${index}" data-story-id="${sectionId}">
                        <div class="story-photo-wrap">
                            ${imageMarkup}
                            <button type="button" class="story-photo-edit" data-story-upload="${index}">
                                <i class="fa-solid fa-camera"></i><span>${section.image ? 'Cambia foto' : 'Scegli foto'}</span>
                            </button>
                            <input type="file" accept="image/*" class="hidden" data-story-file="${index}">
                        </div>
                        <div class="story-section-copy">
                            <div class="story-section-heading">
                                <span class="story-section-number">RICORDO ${String(index + 1).padStart(2, '0')}</span>
                                <button type="button" class="story-section-drag-handle" data-story-drag="${index}" aria-label="Tieni premuto e trascina per spostare questo ricordo" title="Tieni premuto e trascina per riordinare i ricordi"><i class="fa-solid fa-grip-lines" aria-hidden="true"></i></button>
                            </div>
                            <input type="text" class="story-title-input" data-story-title="${index}" maxlength="90"
                                placeholder="Scrivi un titolo..." aria-label="Titolo sezione ${index + 1}" value="${escapeHtml(section.title || '')}">
                            <textarea class="story-description-input" data-story-description="${index}" maxlength="1200"
                                placeholder="Racconta questo ricordo..." aria-label="Descrizione sezione ${index + 1}">${escapeHtml(section.description || '')}</textarea>
                        </div>
                    </article>`;
                }).join('');
                attachStoryDragHandles();
                renderMenu();
            }

            // Scriviamo prima il diario locale. La coda sopravvive a ricarica,
            // chiusura dell'app e assenza di rete; IndexedDB è la copia principale.
            function persistLocal() {
                const state = {format:2,sections:copy(sections),pending:copy(pending),recoverable:copy(recoverable),legacyLocal:copy(legacyLocal),savedAt:localRevision=Math.max(Date.now(),localRevision+1)};
                let backup=false;
                try { localStorage.setItem(JOURNAL_KEY,JSON.stringify(state)); backup=true; } catch(error) {}
                writeChain=writeChain.catch(()=>{}).then(async()=>{
                    const durable=await idbSet(JOURNAL_KEY,state);
                    if(!durable&&!backup){
                        setStatus('Memoria locale piena: non chiudere l’app prima della sincronizzazione.');
                        return false;
                    }
                    // Manteniamo il vecchio nome soltanto come copia di compatibilità.
                    await idbSet(STORAGE_KEY,state.sections);
                    try { localStorage.setItem(STORAGE_KEY,JSON.stringify(state.sections)); } catch(error) {}
                    return true;
                });
                return writeChain;
            }

            function appendOperations(ops){
                if(!ops.length)return false;
                pending=pending.slice(0,inFlight).concat(sync.compact(pending.slice(inFlight).concat(ops)));
                recorded=copy(sections);
                persistLocal();
                setStatus('Modifiche in attesa di sincronizzazione');
                return true;
            }

            function scheduleSave() {
                if(!loaded)return;
                if(!appendOperations(sync.diff(recorded,sections)))return;
                clearTimeout(saveTimer);clearTimeout(retryTimer);
                saveTimer=setTimeout(saveSections,300);
            }
            function scheduleRetry(){
                clearTimeout(retryTimer);
                if(!navigator.onLine || !cloud)return;
                retryTimer=setTimeout(saveSections,retryDelay);
                retryDelay=Math.min(retryDelay*2,30000);
            }
            async function saveSections() {
                clearTimeout(saveTimer);
                if(!loaded||syncing||!pending.length)return;
                if(!cloud||navigator.onLine===false){
                    setStatus('Sincronizzazione in attesa della connessione');
                    return;
                }
                if(!cloudHydrated){queueRefresh(0);return;}
                syncing=true;
                const batch=copy(pending);inFlight=batch.length;
                setStatus('Salvataggio nel cloud…');
                let success=false;
                try {
                    // Operazioni idempotenti in una transazione, un documento per ricordo.
                    await cloud.commit(batch);
                    pending=pending.slice(batch.length);
                    retryDelay=1500;success=true;
                    await persistLocal();
                    setStatus(pending.length?'Altre modifiche in attesa…':'Ricordi sincronizzati');
                } catch(error) {
                    console.warn('Salvataggio ricordi nel cloud non riuscito:',error);
                    setStatus('Copia locale conservata · sincronizzazione da riprovare');
                    scheduleRetry();
                } finally {
                    inFlight=0;syncing=false;
                    if(success){
                        if(pending.length)saveTimer=setTimeout(saveSections,0);
                        else queueRefresh(0);
                    }
                }
            }

            function queueRefresh(delay=120){
                clearTimeout(refreshTimer);refreshTimer=setTimeout(refreshCloud,delay);
            }
            async function refreshCloud(){
                if(!loaded||!cloud||syncing||refreshing)return;
                refreshing=true;
                const ticket=++refreshGeneration;
                try {
                    const remote=await cloud.read();
                    if(ticket!==refreshGeneration||syncing)return;
                    // I ricordi locali del vecchio formato non presenti nel cloud
                    // vengono conservati e recuperabili, senza resuscitare cancellazioni remote.
                    if(legacyLocal.length){
                        const ids=new Set(remote.sections.map(s=>s.id));
                        if(remote.exists){
                            const edited=new Set(pending.filter(o=>o.kind==='patch').map(o=>o.id));
                            const current=new Map(sections.map(s=>[s.id,s]));
                            const additions=[],backups=new Map(recoverable.map(s=>[s.id,s]));
                            for(const old of legacyLocal){
                                if(ids.has(old.id))continue;
                                // Aggiungi soltanto i ricordi locali che l'utente ha modificato
                                // esplicitamente; gli altri rimangono recuperabili dal menu.
                                if(edited.has(old.id)&&current.has(old.id)){
                                    additions.push({kind:'add',item:current.get(old.id)});
                                }else if(current.has(old.id)){
                                    backups.set(old.id,current.get(old.id));
                                }
                            }
                            recoverable=[...backups.values()];
                            pending=sync.compact(additions.concat(pending));
                        }else{
                            // Nessun dato remoto: il dispositivo è l'unica copia.
                            pending=sync.diff([],sections);
                        }
                        legacyLocal=[];
                    }
                    cloudHydrated=true;
                    const ids=new Set(remote.sections.map(s=>s.id));
                    recoverable=recoverable.filter(s=>!ids.has(s.id));
                    const next=sync.apply(remote.sections,pending);
                    const changed=JSON.stringify(next)!==JSON.stringify(sections);
                    sections=next;recorded=copy(next);
                    updateRestore();
                    await persistLocal();
                    if(changed)renderSections();
                    setStatus(pending.length?'Copia locale conservata · sincronizzazione in attesa':'Ricordi sincronizzati');
                    if(pending.length)saveSections();
                } catch(error){
                    if(ticket!==refreshGeneration)return;
                    console.warn('Lettura ricordi dal cloud non riuscita:',error);
                    setStatus('Ricordi disponibili sul dispositivo · cloud non raggiungibile');
                    if(pending.length)scheduleRetry();
                } finally {refreshing=false;}
            }
            if(restoreBtn)restoreBtn.addEventListener('click',()=>{
                if(!loaded)return;
                const ids=new Set(sections.map(s=>s.id));
                for(const item of recoverable)if(!ids.has(item.id)){sections.push(copy(item));ids.add(item.id);}
                recoverable=[];updateRestore();renderSections();scheduleSave();
                persistLocal();
            });

            async function compressStoryImage(file) {
                if (!file || !file.type.startsWith('image/')) throw new Error('Seleziona un file immagine.');
                const sourceUrl = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = () => reject(new Error('Impossibile leggere la foto.'));
                    reader.readAsDataURL(file);
                });
                const img = await new Promise((resolve, reject) => {
                    const image = new Image();
                    image.onload = () => resolve(image);
                    image.onerror = () => reject(new Error('Immagine non valida.'));
                    image.src = sourceUrl;
                });
                const maxSide = 760;
                const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
                canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
                canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                let quality = 0.76;
                let dataUrl = canvas.toDataURL('image/jpeg', quality);
                while (dataUrl.length > 230000 && (quality > .43 || Math.max(canvas.width,canvas.height)>320)) {
                    if(quality>.43)quality-=.08;
                    else {
                        canvas.width=Math.max(1,Math.round(canvas.width*.8));
                        canvas.height=Math.max(1,Math.round(canvas.height*.8));
                        canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
                        quality=.66;
                    }
                    dataUrl=canvas.toDataURL('image/jpeg',quality);
                }
                if(dataUrl.length>230000)throw Error('La foto è troppo grande. Prova un’immagine più piccola.');
                return dataUrl;
            }

            menuBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                if (menu.classList.contains('hidden')) openMenu();
                else closeMenu();
            });
            if (menuClose) menuClose.addEventListener('click', closeMenu);
            document.addEventListener('click', (event) => {
                if (!menu.contains(event.target) && !menuBtn.contains(event.target)) closeMenu();
            });
            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') closeMenu();
            });

            addBtn.addEventListener('click', () => {
                if(!loaded)return;
                sections.push({ id: 'story-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), image: '', title: '', description: '' });
                renderSections();
                closeMenu();
                scheduleSave();
                // Scorri soltanto il contenitore delle sezioni: scrollIntoView()
                // coinvolge anche gli elementi genitori e può spostare il pannello intero.
                requestAnimationFrame(() => {
                    content.scrollTo({
                        top: content.scrollHeight - content.clientHeight,
                        behavior: 'smooth'
                    });
                });
            });

            menuList.addEventListener('click', (event) => {
                const removeBtn = event.target.closest('[data-remove-story]');
                if (!removeBtn) {
                    menuList.querySelectorAll('[data-remove-story][data-confirm-delete="true"]').forEach(button => {
                        button.dataset.confirmDelete = 'false';
                        button.innerHTML = '<i class="fa-solid fa-trash-can" aria-hidden="true"></i>';
                        button.classList.remove('story-remove-confirm');
                        button.setAttribute('aria-label', 'Elimina ricordo');
                        button.title = 'Elimina questa sezione';
                    });
                    return;
                }
                event.preventDefault();
                event.stopPropagation();
                const index = Number(removeBtn.dataset.removeStory);
                if (!Number.isInteger(index) || index < 0 || index >= sections.length) return;
                if (removeBtn.dataset.confirmDelete !== 'true') {
                    menuList.querySelectorAll('[data-remove-story][data-confirm-delete="true"]').forEach(button => {
                        button.dataset.confirmDelete = 'false';
                        button.innerHTML = '<i class="fa-solid fa-trash-can" aria-hidden="true"></i>';
                        button.classList.remove('story-remove-confirm');
                        button.setAttribute('aria-label', 'Elimina ricordo');
                        button.title = 'Elimina questa sezione';
                    });
                    removeBtn.dataset.confirmDelete = 'true';
                    removeBtn.innerHTML = 'Sei sicuro?';
                    removeBtn.classList.add('story-remove-confirm');
                    removeBtn.setAttribute('aria-label', 'Conferma eliminazione del ricordo');
                    removeBtn.title = 'Premi di nuovo per eliminare definitivamente';
                    return;
                }
                sections.splice(index, 1);
                renderSections();
                scheduleSave();
            });

            content.addEventListener('input', (event) => {
                const titleInput = event.target.closest('[data-story-title]');
                const descriptionInput = event.target.closest('[data-story-description]');
                const field = titleInput || descriptionInput;
                if (!field) return;
                const index = Number(field.dataset.storyTitle ?? field.dataset.storyDescription);
                if (!sections[index]) return;
                if (titleInput) sections[index].title = titleInput.value;
                else sections[index].description = descriptionInput.value;
                renderMenu();
                scheduleSave();
            });

            content.addEventListener('click', (event) => {
                const uploadBtn = event.target.closest('[data-story-upload]');
                if (!uploadBtn) return;
                const input = content.querySelector('[data-story-file="' + uploadBtn.dataset.storyUpload + '"]');
                if (input) input.click();
            });

            content.addEventListener('change', async (event) => {
                const input = event.target.closest('[data-story-file]');
                if (!input || !input.files || !input.files[0]) return;
                const id = sections[Number(input.dataset.storyFile)]?.id;
                if(!id)return;
                try {
                    const imageData = await compressStoryImage(input.files[0]);
                    const section=sections.find(s=>s.id===id);
                    if(!section)return;
                    section.image = imageData;
                    renderSections();
                    scheduleSave();
                    if (typeof showToast === 'function') showToast('Foto aggiunta!');
                } catch (error) {
                    console.warn(error);
                    if (typeof showToast === 'function') showToast(error.message || 'Errore nel caricamento della foto.');
                }
            });

            async function loadSections() {
                setStatus('Caricamento dei ricordi…');
                const journal=sync.chooseJournal(readLocal(JOURNAL_KEY),await idbGet(JOURNAL_KEY));
                if(journal){
                    sections=sync.normalize(journal.sections);
                    pending=Array.isArray(journal.pending)?journal.pending:[];
                    recoverable=sync.normalize(journal.recoverable);
                    legacyLocal=sync.normalize(journal.legacyLocal);
                    localRevision=journal.savedAt;
                }else{
                    // IndexedDB contiene anche le foto che non entrano in localStorage.
                    const idb=await idbGet(STORAGE_KEY),backup=readLocal(STORAGE_KEY);
                    sections=sync.normalize(Array.isArray(idb)?idb:backup);
                    legacyLocal=copy(sections);
                }
                recorded=copy(sections);loaded=true;addBtn.disabled=false;
                renderSections();updateRestore();
                if(!cloud){setStatus('Ricordi disponibili sul dispositivo · cloud non connesso');return;}
                unsubscribe=cloud.subscribe(()=>queueRefresh(),error=>{
                    console.warn('Sincronizzazione ricordi non riuscita:',error);
                    setStatus('Copia locale conservata · cloud non raggiungibile');
                    if(pending.length)scheduleRetry();
                });
                await refreshCloud();
                if(pending.length)saveSections();
            }
            window.addEventListener('online',()=>{if(pending.length)saveSections();else queueRefresh(0);});
            document.addEventListener('visibilitychange',()=>{
                if(document.visibilityState==='hidden'&&pending.length){persistLocal();saveSections();}
                else if(document.visibilityState==='visible'){if(pending.length)saveSections();else queueRefresh(0);}
            });
            window.addEventListener('pagehide',()=>{
                if(pending.length){persistLocal();saveSections();}
            });
            renderSections();
            loadSections();
        }

        // Inizializzazione dopo il controllo della sessione: nessuna lettura
        // Firestore parte prima che il profilo autenticato sia stato verificato.
        window.LoveAuth.ensurePageAccess().then((allowed) => {
            if (!allowed) return;
            firebaseCloudReady = !!firestoreDb;
            showBookPageImmediately(1);
            updateLoveMeter(0);
            syncSpatialPanelGeometry(false);
            window.EmmaLetterContentReady = loadLetterFromGitHubOrStorage().catch(error => {
                console.warn('Caricamento lettera non riuscito:',error);
            });
            initAlbumData();
            initStorySections();
        });
    
        // =====================================================================
        // EFFETTI TATTILI 3D: APERTURA PACCHI, ROTAZIONE POLAROID, CARTA LETTERA
        // =====================================================================
        (function initInteractive3DGifts() {
            const giftButtons = Array.from(document.querySelectorAll('[data-gift-dir]'));
            let isGiftOpeningAnim = false;

            giftButtons.forEach((btn) => {
                const freshBtn = btn.cloneNode(true);
                btn.parentNode.replaceChild(freshBtn, btn);

                freshBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (isGiftOpeningAnim) return;
                    isGiftOpeningAnim = true;

                    const dir = freshBtn.getAttribute('data-gift-dir');
                    triggerHapticFeedback('gift');
                    freshBtn.classList.add('gift-opening-3d');

                    const rect = freshBtn.getBoundingClientRect();
                    const cx = rect.left + rect.width / 2;
                    const cy = rect.top + rect.height / 2;
                    const sparkles = ['✨', '💖', '🎀', '⭐', '💕'];
                    for (let i = 0; i < 10; i++) {
                        const sp = document.createElement('div');
                        sp.className = 'floating-heart';
                        sp.textContent = sparkles[i % sparkles.length];
                        sp.style.left = `${cx + (Math.random() - 0.5) * 70}px`;
                        sp.style.top = `${cy - 10 + (Math.random() - 0.5) * 30}px`;
                        sp.style.fontSize = `${14 + Math.random() * 10}px`;
                        sp.style.animationDuration = '1.05s';
                        document.body.appendChild(sp);
                        setTimeout(() => sp.remove(), 1100);
                    }

                    setTimeout(() => {
                        if (typeof markGiftOpened === 'function') {
                            markGiftOpened(dir);
                        }
                        if (dir === 'bottom') {
                            const ballStage = document.getElementById('paperBallStage');
                            const sheetStage = document.getElementById('letterSheetStage');
                            if (ballStage) ballStage.classList.remove('is-hidden-ball');
                            if (sheetStage) sheetStage.classList.remove('is-unfolded');
                        }
                        if (typeof panSpatialCamera === 'function') {
                            panSpatialCamera(dir);
                        }
                    }, 420);

                    setTimeout(() => {
                        freshBtn.classList.remove('gift-opening-3d');
                        isGiftOpeningAnim = false;
                    }, 920);
                });
            });

            // Polaroid 3D flip (pulsante esterno sempre accessibile + pulsante sul retro)
            const polaroidCard3D = document.getElementById('polaroidCard3D');
            const polaroidFlipBtn = document.getElementById('polaroidFlipBtn');
            const polaroidFlipFrontBtn = document.getElementById('polaroidFlipFrontBtn');
            const polaroidFlipBtnLabel = document.getElementById('polaroidFlipBtnLabel');

            function togglePolaroidFlip(e) {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                if (!polaroidCard3D) return;
                triggerHapticFeedback('light');
                const flipped = polaroidCard3D.classList.toggle('is-flipped');
                if (polaroidFlipBtnLabel) {
                    polaroidFlipBtnLabel.textContent = flipped ? 'Davanti' : 'Gira';
                }
            }

            if (polaroidFlipFrontBtn) {
                polaroidFlipFrontBtn.addEventListener('click', togglePolaroidFlip);
            }
            if (polaroidFlipBtn) {
                polaroidFlipBtn.addEventListener('click', togglePolaroidFlip);
            }

            // Foglio piegato a palla -> apertura fluida su lettera
            const openCrumpledPaperBtn = document.getElementById('openCrumpledPaperBtn');
            const paperBallStage = document.getElementById('paperBallStage');
            const letterSheetStage = document.getElementById('letterSheetStage');

            if (openCrumpledPaperBtn && paperBallStage && letterSheetStage) {
                openCrumpledPaperBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    // Apertura 3D del foglio; se non è disponibile resta quella semplice.
                    if (window.LetterUnfold && window.LetterUnfold.play()) return;
                    triggerHapticFeedback('gift');
                    paperBallStage.classList.add('is-hidden-ball');
                    setTimeout(() => {
                        letterSheetStage.classList.add('is-unfolded');
                    }, 180);
                });
            }

            // Parallasse leggero su sfondi decorativi
            const panelRight = document.getElementById('giftPanelRight');
            const panelBottom = document.getElementById('giftPanelBottom');
            const panelTop = document.getElementById('giftPanelTop');

            function bindParallax(panel) {
                if (!panel) return;
                const layer = panel.querySelector('.parallax-3d-layer');
                if (!layer) return;
                panel.addEventListener('pointermove', (ev) => {
                    if (ev.pointerType === 'touch') return;
                    const r = panel.getBoundingClientRect();
                    const nx = ((ev.clientX - r.left) / Math.max(1, r.width)) - 0.5;
                    const ny = ((ev.clientY - r.top) / Math.max(1, r.height)) - 0.5;
                    layer.style.transform = `translate3d(${(-nx * 14).toFixed(1)}px, ${(-ny * 14).toFixed(1)}px, 0)`;
                }, { passive: true });
                panel.addEventListener('pointerleave', () => {
                    layer.style.transform = 'translate3d(0px, 0px, 0px)';
                }, { passive: true });
            }

            bindParallax(panelTop);
            bindParallax(panelRight);
            bindParallax(panelBottom);
        })();

        // =====================================================================
        // PWA INSTALLER & INSTALLED-APP DETECTOR (PAGINA 4)
        // =====================================================================
        (function initPwaSmartInstaller() {
            const mainBtn = document.getElementById('pwaMainActionBtn');
            const openMiniBtn = document.getElementById('pwaOpenAppMiniBtn');
            const openMiniLabel = document.getElementById('pwaOpenAppMiniLabel');
            const statusBadge = document.getElementById('pwaStatusBadge');
            const statusSub = document.getElementById('pwaStatusSub');
            const guideBox = document.getElementById('pwaManualGuideBox');
            const guideText = document.getElementById('pwaManualGuideText');
            if (!mainBtn || !openMiniBtn) return;

            let deferredInstallPrompt = null;
            let knownInstalled = false;
            // Il vecchio flag veniva scritto anche cliccando un link, non dopo l'installazione.
            const INSTALLED_FLAG_KEY = 'loveGiftPwaInstalledFlag_v2';
            const ua = navigator.userAgent || '';
            const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
            const isAndroid = /Android/i.test(ua);
            // I WebView incorporati spesso non gestiscono intent://. Usano il link HTTPS.
            const androidChrome = isAndroid && /Chrome\//i.test(ua) && !/;\s*wv\b|Version\/4\.0|SamsungBrowser|EdgA|OPR\//i.test(ua);

            function isRunningAsStandalone() {
                return (
                    window.matchMedia('(display-mode: standalone)').matches ||
                    window.matchMedia('(display-mode: fullscreen)').matches ||
                    window.matchMedia('(display-mode: minimal-ui)').matches ||
                    window.navigator.standalone === true
                );
            }
            function markInstalledLocally() {
                try { localStorage.setItem(INSTALLED_FLAG_KEY, '1'); } catch (_) {}
            }
            function getAppLaunchUrl() {
                // Il punto d'ingresso della PWA è app.html, non la landing/lettera.
                return new URL('./app.html', window.location.href).href;
            }
            function getAppLaunchHref() {
                const target = getAppLaunchUrl();
                if (isRunningAsStandalone() || !androidChrome) return target;
                const url = new URL(target);
                if (url.protocol !== 'https:') return target;
                // Chrome sceglie il gestore installato. Se non può aprirlo, il
                // fallback nativo porta alla Home vera, senza timer che scavalcano l'app.
                return 'intent://' + url.host + url.pathname +
                    '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=' +
                    encodeURIComponent(target) + ';end';
            }
            function launchInstalledApp() {
                triggerHapticFeedback('gift');
                window.location.assign(getAppLaunchHref());
            }

            async function detectIfAlreadyInstalled() {
                if (isRunningAsStandalone()) return true;
                if (deferredInstallPrompt) return false;
                try {
                    if (typeof navigator.getInstalledRelatedApps === 'function') {
                        const apps = await navigator.getInstalledRelatedApps();
                        const manifestUrl = new URL('./manifest.json', window.location.href).href;
                        if (Array.isArray(apps)) return apps.some(app => app.platform === 'webapp' &&
                            (app.url === manifestUrl || app.id === getAppLaunchUrl()));
                    }
                } catch (_) {}
                try { return localStorage.getItem(INSTALLED_FLAG_KEY) === '1'; } catch (_) { return false; }
            }

            async function refreshPwaUi() {
                const standalone = isRunningAsStandalone();
                knownInstalled = standalone || await detectIfAlreadyInstalled();
                if (deferredInstallPrompt && !standalone) knownInstalled = false;
                if (standalone) {
                    markInstalledLocally();
                    statusBadge.textContent = "App aperta ✓";
                    statusSub.textContent = "Accedi alla tua Home";
                    mainBtn.textContent = "Apri";
                    openMiniLabel.textContent = "Apri la Home dell'app";
                    if (guideBox) guideBox.classList.add('hidden');
                } else if (knownInstalled) {
                    statusBadge.textContent = "App già installata ✓";
                    statusSub.textContent = "Apri la Home dell'app";
                    mainBtn.textContent = "Apri";
                    openMiniLabel.textContent = "Apri l'app installata";
                } else {
                    statusBadge.textContent = "Installa l'app";
                    statusSub.textContent = "Senza cercare nei tre puntini";
                    mainBtn.textContent = "Installa";
                    openMiniLabel.textContent = "Già installata? Apri l'app";
                }
            }

            // Il link resta utilizzabile anche senza JavaScript (href="./app.html").
            openMiniBtn.href = getAppLaunchHref();
            openMiniBtn.addEventListener('click', () => {
                triggerHapticFeedback('gift');
            });
            window.addEventListener('beforeinstallprompt', (e) => {
                e.preventDefault();
                deferredInstallPrompt = e;
                knownInstalled = false;
                refreshPwaUi();
            });
            window.addEventListener('appinstalled', () => {
                deferredInstallPrompt = null;
                knownInstalled = true;
                markInstalledLocally();
                statusBadge.textContent = "App installata ✓";
                statusSub.textContent = "Apri la Home dell'app";
                mainBtn.textContent = "Apri";
                openMiniLabel.textContent = "Apri l'app installata";
                spawnHeartBurst(16);
                showToast("App installata sulla home!");
            });
            mainBtn.addEventListener('click', async () => {
                // Non attendere verifiche asincrone prima dell'avvio: Android richiede
                // un tocco reale per poter aprire un'app esterna.
                if (isRunningAsStandalone() || knownInstalled) {
                    launchInstalledApp();
                    return;
                }
                triggerHapticFeedback('gift');
                if (deferredInstallPrompt) {
                    const prompt = deferredInstallPrompt;
                    try {
                        await prompt.prompt();
                        const choice = await prompt.userChoice;
                        deferredInstallPrompt = null;
                        if (choice?.outcome === 'accepted') showToast("Installazione avviata!");
                        else showToast("Puoi installarla quando vuoi!");
                        refreshPwaUi();
                    } catch (_) { deferredInstallPrompt = null; }
                    return;
                }
                if (guideBox && guideText) {
                    guideBox.classList.remove('hidden');
                    if (isIOS) {
                        guideText.innerHTML = 'Su iPhone/Safari tocca <i class="fa-solid fa-arrow-up-from-bracket text-[#9E0B3D]"></i> <strong>Condividi</strong> → <strong>Aggiungi a Home</strong>. Per aprire l’app installata, usa la sua icona sulla schermata Home.';
                    } else if (isAndroid) {
                        guideText.innerHTML = 'Tocca il menu in alto → <strong>Installa app</strong> oppure <strong>Aggiungi a schermata Home</strong>.';
                    } else {
                        guideText.innerHTML = 'Usa l’icona di installazione nella barra del browser per aggiungerla al dispositivo.';
                    }
                }
            });
            refreshPwaUi();
        })();


// Registra il service worker anche sulla pagina iniziale.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((error) => {
      console.warn('Service worker non disponibile:', error);
    });
  });
}
