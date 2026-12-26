const STORAGE_KEYS = {
            selectedUser: 'loveApp_selectedUser_v1',
            anniversaryDate: 'loveApp_anniversaryDate_v1',
            streakActive: 'loveApp_streakActive_v1',
            streakCount: 'loveApp_streakCount_v1',
            streakLastLitDate: 'loveApp_streakLastLitDate_v2',
            profilePhotoPrefix: 'loveApp_profilePhoto_',
            thoughtTextPrefix: 'loveApp_thoughtText_v2_',
            thoughtDatePrefix: 'loveApp_thoughtDate_v2_',
            thoughtReactionsPrefix: 'loveApp_thoughtReactions_v1_',
            sparkMessagesPrefix: 'loveApp_sparkChat_v1_',
            savedNotesList: 'loveApp_savedNotes_v1',
            freezeCount: 'loveApp_freezeCount_v1',
            freezeProgressDays: 'loveApp_freezeProgressDays_v1',
            freezeLastProcessedDate: 'loveApp_freezeLastProcessedDate_v1',
            streakHistoryMap: 'loveApp_streakHistoryMap_v1',
            primaryColor: 'loveApp_primaryColor_v1',
            secondaryColor: 'loveApp_secondaryColor_v1',
            inkMode: 'loveApp_inkMode_v1',
            widgetLocationPrefix: 'loveApp_widgetLocation_v1_',
            widgetLocationPerm: 'loveApp_widgetLocationPerm_v1',
            widgetNotifPerm: 'loveApp_widgetNotifPerm_v1',
            widgetCanvasData: 'loveApp_widgetCanvasDoodle_v1'
        };

        const THOUGHT_PREVIEW_MAX_CHARS = 24;

        // =====================================================================
        // FIREBASE FIRESTORE CLOUD SYNC (SINCRONIZZAZIONE ISTANTANEA EMMA & ANDREA)
        // =====================================================================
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
        const cloudKeyTimestamps = {};

        try {
            if (window.firebase) {
                if (!firebase.apps || firebase.apps.length === 0) {
                    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
                }
                firestoreDb = firebase.firestore();
                firebaseCloudReady = true;
            }
        } catch (fbErr) {
            console.warn("Firebase init warning:", fbErr);
        }

        function isSharedCloudKey(key) {
            if (!key) return false;
            if (key === STORAGE_KEYS.primaryColor ||
                key === STORAGE_KEYS.secondaryColor ||
                key === STORAGE_KEYS.inkMode ||
                key === STORAGE_KEYS.selectedUser ||
                key === STORAGE_KEYS.widgetLocationPerm ||
                key === STORAGE_KEYS.widgetNotifPerm) {
                return false;
            }
            return (
                key === STORAGE_KEYS.anniversaryDate ||
                key === STORAGE_KEYS.streakActive ||
                key === STORAGE_KEYS.streakCount ||
                key === STORAGE_KEYS.streakLastLitDate ||
                key === STORAGE_KEYS.savedNotesList ||
                key === STORAGE_KEYS.freezeCount ||
                key === STORAGE_KEYS.freezeProgressDays ||
                key === STORAGE_KEYS.freezeLastProcessedDate ||
                key === STORAGE_KEYS.streakHistoryMap ||
                key.startsWith(STORAGE_KEYS.profilePhotoPrefix) ||
                key.startsWith(STORAGE_KEYS.thoughtReactionsPrefix) ||
                key.startsWith(STORAGE_KEYS.widgetLocationPrefix)
            );
        }

        function getCloudSharedDocRef() {
            if (!firestoreDb) return null;
            return firestoreDb.collection('loveAppShared').doc('coupleState_v1');
        }


        let cloudPushTimer = null;
        let pendingCloudEntries = {};

        // I pensieri hanno documenti dedicati: non passano più dal documento
        // aggregato, così uno snapshot vecchio non può cancellare un salvataggio recente.
        const pendingThoughtCloudWrites = {};
        const pendingNoteNotifications = new Set();
        const pendingReactionNotifications = new Map();
        function saveThoughtToCloud(authorName, text, date, notifyOnSave = false) {
            if (!firebaseCloudReady || !firestoreDb || !firebase.auth().currentUser ||
                !window.LoveAuth || !window.LoveAuth.role || !hasLoggedUser) return;
            const payload = { text: String(text || ''), date: String(date || ''), updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
            pendingThoughtCloudWrites[authorName] = { text: payload.text, date: payload.date };
            firestoreDb.collection('loveAppShared').doc('thought_' + authorName).set(payload, { merge: true })
                .then(() => { if (notifyOnSave && payload.text.trim() && window.LoveAuth?.role === authorName) window.EmmaNotifications?.notify('thought'); })
                .catch((err) => {
                    console.warn('Errore salvataggio pensiero ' + authorName + ' su Firebase:', err);
                    delete pendingThoughtCloudWrites[authorName];
                });
        }

        function queueCloudKeySync(key, value) {
            if (!firebaseCloudReady || !hasLoggedUser || !firebase.auth().currentUser ||
                !window.LoveAuth || !window.LoveAuth.role ||
                isApplyingRemoteCloudUpdate || !isSharedCloudKey(key)) return;

            // Le foto profilo hanno un documento dedicato, separato dallo stato
            // condiviso generale, per evitare di superare il limite Firestore.
            if (key.startsWith(STORAGE_KEYS.profilePhotoPrefix)) {
                const profile = key.slice(STORAGE_KEYS.profilePhotoPrefix.length);
                if (profile !== 'Andrea' && profile !== 'Emma') return;
                firestoreDb.collection('loveAppShared').doc('profilePhoto_' + profile).set({
                    value: value === undefined ? null : value,
                    updatedAt: Date.now()
                }, { merge: true }).catch((err) => {
                    console.warn('Errore sincronizzazione foto profilo ' + profile + ':', err);
                });
                return;
            }

            const nowTs = Date.now();
            cloudKeyTimestamps[key] = nowTs;
            pendingCloudEntries[key] = {
                v: value === undefined ? null : value,
                t: nowTs
            };
            clearTimeout(cloudPushTimer);
            cloudPushTimer = setTimeout(flushPendingCloudEntries, 180);
        }

        let cloudRetryAttempt = 0;

        async function flushPendingCloudEntries() {
            const ref = getCloudSharedDocRef();
            if (!ref || !hasLoggedUser || !firebase.auth().currentUser ||
                !window.LoveAuth || !window.LoveAuth.role) return;
            const batch = pendingCloudEntries;
            pendingCloudEntries = {};
            const keys = Object.keys(batch);
            if (keys.length === 0) return;
            try {
                await ref.set({
                    entries: batch,
                    updatedAt: Date.now()
                }, { merge: true });
                cloudRetryAttempt = 0;
                // Solo dopo la conferma Firebase, mai da una lettura o migrazione.
                if (batch[STORAGE_KEYS.savedNotesList]) {
                    try {
                        const notes = JSON.parse(batch[STORAGE_KEYS.savedNotesList].v || '[]');
                        for (const id of [...pendingNoteNotifications]) {
                            if (notes.some(n => n.id === id && n.author === window.LoveAuth?.role)) window.EmmaNotifications?.notify('note',id);
                            pendingNoteNotifications.delete(id);
                        }
                    } catch (_) {}
                }
                for (const [key, pending] of pendingReactionNotifications) {
                    if (!batch[key] || batch[key].v !== pending.value) continue;
                    if (pending.author === window.LoveAuth?.role) window.EmmaNotifications?.notify('reaction',pending.id);
                    pendingReactionNotifications.delete(key);
                }
            } catch (err) {
                // Re-queue failed entries without overwriting newer local edits.
                Object.entries(batch).forEach(([key, entry]) => {
                    const newerEntry = pendingCloudEntries[key];
                    if (!newerEntry || newerEntry.t < entry.t) {
                        pendingCloudEntries[key] = entry;
                    }
                });
                cloudRetryAttempt = Math.min(cloudRetryAttempt + 1, 5);
                console.warn("Errore salvataggio Firestore; nuovo tentativo pianificato:", err);
                clearTimeout(cloudPushTimer);
                const retryDelay = Math.min(30000, 1000 * (2 ** cloudRetryAttempt));
                cloudPushTimer = setTimeout(flushPendingCloudEntries, retryDelay);
            }
        }

        const _origSetItem = localStorage.setItem.bind(localStorage);
        const _origRemoveItem = localStorage.removeItem.bind(localStorage);

        localStorage.setItem = function(key, value) {
            _origSetItem(key, value);
            queueCloudKeySync(key, String(value));
        };

        localStorage.removeItem = function(key) {
            _origRemoveItem(key);
            queueCloudKeySync(key, null);
        };

        // Il vecchio sistema activeSessions_v1 è dismesso: il lock è gestito da auth.js.

        function refreshAllSharedUiFromLocal() {
            refreshAnniversaryUI();
            renderCoupleAvatars();
            renderThoughtsAndVisibility();
            renderNotesSection();
            if (notesArchiveModal && notesArchiveModal.classList.contains('is-open')) {
                renderNotesArchiveList();
            }
            if (fullThoughtModal && fullThoughtModal.classList.contains('is-open')) {
                renderModalThoughtReactions(activeReactionTargetAuthor);
            }
            if (sparkChatModal && sparkChatModal.classList.contains('is-open')) {
                renderSparkChatMessages();
            }
            renderWidgetsSection();
            evaluateStreakIntegrity(false);
        }

        let firebaseRealtimeSyncStarted = false;
        let firebaseRealtimeSyncUnsubs = [];
        function stopFirebaseRealtimeSync() {
            firebaseRealtimeSyncUnsubs.forEach((unsubscribe) => {
                try { if (typeof unsubscribe === 'function') unsubscribe(); } catch (e) {}
            });
            firebaseRealtimeSyncUnsubs = [];
            firebaseRealtimeSyncStarted = false;
            clearTimeout(cloudPushTimer);
            cloudPushTimer = null;
        }

        function startFirebaseRealtimeSync() {
            if (!firebaseCloudReady || !firestoreDb || !firebase.auth().currentUser ||
                !window.LoveAuth || !window.LoveAuth.role || !hasLoggedUser || firebaseRealtimeSyncStarted) return;
            firebaseRealtimeSyncStarted = true;

            const sharedRef = getCloudSharedDocRef();
            if (sharedRef) {
                const unsubscribe = sharedRef.onSnapshot((snap) => {
                    if (!snap.exists) {
                        for (let i = 0; i < localStorage.length; i++) {
                            const k = localStorage.key(i);
                            if (isSharedCloudKey(k)) {
                                queueCloudKeySync(k, localStorage.getItem(k));
                            }
                        }
                        return;
                    }
                    const data = snap.data() || {};
                    const entries = data.entries || {};
                    let hasRemoteChanges = false;

                    isApplyingRemoteCloudUpdate = true;
                    try {
                        Object.keys(entries).forEach((k) => {
                            if (!isSharedCloudKey(k)) return;
                            const item = entries[k];
                            if (!item || typeof item !== 'object') return;
                            const remoteTs = Number(item.t) || 0;
                            const localTs = Number(cloudKeyTimestamps[k]) || 0;
                            if (remoteTs < localTs) return;

                            cloudKeyTimestamps[k] = remoteTs;
                            const currentLocalVal = localStorage.getItem(k);
                            if (item.v === null || item.v === undefined) {
                                if (currentLocalVal !== null) {
                                    _origRemoveItem(k);
                                    hasRemoteChanges = true;
                                }
                            } else if (currentLocalVal !== String(item.v)) {
                                _origSetItem(k, String(item.v));
                                hasRemoteChanges = true;
                            }
                        });
                    } finally {
                        isApplyingRemoteCloudUpdate = false;
                    }

                    if (hasRemoteChanges) {
                        refreshAllSharedUiFromLocal();
                    }
                }, (err) => console.warn("Listener coupleState_v1:", err));
                firebaseRealtimeSyncUnsubs.push(unsubscribe);
            }

            // Pensieri personali sincronizzati in tempo reale, uno per profilo.
            ['Emma', 'Andrea'].forEach((authorName) => {
                const thoughtRef = firestoreDb.collection('loveAppShared').doc('thought_' + authorName);
                const unsubscribeThought = thoughtRef.onSnapshot((snap) => {
                    const textKey = STORAGE_KEYS.thoughtTextPrefix + authorName;
                    const dateKey = STORAGE_KEYS.thoughtDatePrefix + authorName;
                    if (!snap.exists) {
                        const localText = localStorage.getItem(textKey) || '';
                        const localDate = localStorage.getItem(dateKey) || '';
                        if (localText.trim() || localDate) saveThoughtToCloud(authorName, localText, localDate);
                        return;
                    }
                    const remote = snap.data() || {};
                    const remoteText = typeof remote.text === 'string' ? remote.text : '';
                    const remoteDate = typeof remote.date === 'string' ? remote.date : '';
                    const pending = pendingThoughtCloudWrites[authorName];
                    if (pending && (pending.text !== remoteText || pending.date !== remoteDate)) return;
                    if (pending) delete pendingThoughtCloudWrites[authorName];
                    const localText = localStorage.getItem(textKey) || '';
                    const localDate = localStorage.getItem(dateKey) || '';
                    if (localText === remoteText && localDate === remoteDate) return;
                    isApplyingRemoteCloudUpdate = true;
                    try {
                        if (remoteText.trim()) _origSetItem(textKey, remoteText);
                        else _origRemoveItem(textKey);
                        if (remoteDate) _origSetItem(dateKey, remoteDate);
                        else _origRemoveItem(dateKey);
                    } finally {
                        isApplyingRemoteCloudUpdate = false;
                    }
                    renderThoughtsAndVisibility();
                }, (err) => console.warn('Listener pensiero ' + authorName + ':', err));
                firebaseRealtimeSyncUnsubs.push(unsubscribeThought);
            });

            // Disegno salvato: documento Firebase dedicato, condiviso tra Andrea ed Emma.
            const savedDoodleRef = firestoreDb.collection('loveAppShared').doc('canvasSaved_v1');
            const unsubscribeSavedDoodle = savedDoodleRef.onSnapshot((snap) => {
                if (!snap.exists) return;
                const savedImage = (snap.data() || {}).image;
                if (typeof savedImage !== 'string' || !savedImage.startsWith('data:image/')) return;
                if (localStorage.getItem(STORAGE_KEYS.widgetCanvasData) !== savedImage) {
                    isApplyingRemoteCloudUpdate = true;
                    try { _origSetItem(STORAGE_KEYS.widgetCanvasData, savedImage); }
                    finally { isApplyingRemoteCloudUpdate = false; }
                    renderWidgetCanvasPreview();
                }
            }, (err) => console.warn('Lettura disegno salvato da Firebase:', err));
            firebaseRealtimeSyncUnsubs.push(unsubscribeSavedDoodle);

            // Daily Spark: conversazione del giorno in un documento Firebase dedicato,
            // indipendente dal documento generale coupleState_v1.
            const sparkCloudRef = firestoreDb.collection('loveAppShared').doc('dailySpark_' + getDateKeyOffset(0));
            const unsubscribeDailySpark = sparkCloudRef.onSnapshot((snap) => {
                if (!snap.exists) {
                    const localMessages = getTodaySparkMessages();
                    if (localMessages.length) {
                        sparkCloudRef.set({
                            messages: localMessages,
                            updatedAt: Date.now(),
                            migratedFromLocal: true
                        }, { merge: true }).catch((err) => console.warn('Migrazione Daily Spark su Firebase:', err));
                    }
                    return;
                }
                const remoteData = snap.data() || {};
                if (typeof remoteData.question === 'string' && remoteData.question.trim()) {
                    const questionKey = 'loveApp_dailySparkQuestion_' + getDateKeyOffset(0);
                    if (localStorage.getItem(questionKey) !== remoteData.question) {
                        localStorage.setItem(questionKey, remoteData.question);
                        if (sparkQuestionText) sparkQuestionText.textContent = remoteData.question;
                        if (sparkChatQuestionBanner) sparkChatQuestionBanner.textContent = remoteData.question;
                    }
                }
                const remoteMessages = remoteData.messages;
                if (!Array.isArray(remoteMessages)) return;
                const localKey = STORAGE_KEYS.sparkMessagesPrefix + getDateKeyOffset(0);
                const serialized = JSON.stringify(remoteMessages);
                if (localStorage.getItem(localKey) !== serialized) {
                    isApplyingRemoteCloudUpdate = true;
                    try { _origSetItem(localKey, serialized); }
                    finally { isApplyingRemoteCloudUpdate = false; }
                    renderDailySparkCard();
                    if (sparkChatModal && sparkChatModal.classList.contains('is-open')) renderSparkChatMessages();
                    evaluateStreakIntegrity(false);
                }
            }, (err) => console.warn('Lettura Daily Spark da Firebase:', err));
            firebaseRealtimeSyncUnsubs.push(unsubscribeDailySpark);

            // Lavagna condivisa: riceve in tempo reale gli aggiornamenti dell'altro profilo.
            const liveDoodleRef = firestoreDb.collection('loveAppShared').doc('canvasLive_v1');
            const unsubscribeLiveDoodle = liveDoodleRef.onSnapshot((snap) => {
                if (!snap.exists) return;
                const data = snap.data() || {};
                const ownUid = firebase.auth().currentUser && firebase.auth().currentUser.uid;
                if (!data.image || data.authorUid === ownUid || isDoodleDrawing || !widgetDoodleBoard) return;
                const liveImage = new Image();
                liveImage.onload = () => {
                    if (isDoodleDrawing) return;
                    const ctx = widgetDoodleBoard.getContext('2d');
                    if (!ctx) return;
                    ctx.clearRect(0, 0, widgetDoodleBoard.width, widgetDoodleBoard.height);
                    ctx.drawImage(liveImage, 0, 0, widgetDoodleBoard.width, widgetDoodleBoard.height);
                };
                liveImage.src = data.image;
            }, (err) => console.warn('Listener lavagna condivisa:', err));
            firebaseRealtimeSyncUnsubs.push(unsubscribeLiveDoodle);

            // Foto profilo ascoltate in documenti dedicati.
            ['Andrea', 'Emma'].forEach((profile) => {
                const photoRef = firestoreDb.collection('loveAppShared').doc('profilePhoto_' + profile);
                const unsubscribePhoto = photoRef.onSnapshot((snap) => {
                    const key = STORAGE_KEYS.profilePhotoPrefix + profile;
                    const localValue = localStorage.getItem(key);
                    if (!snap.exists) {
                        // Migra automaticamente le foto già presenti in localStorage
                        // al nuovo documento dedicato, senza cancellarle.
                        if (localValue) {
                            photoRef.set({ value: localValue, updatedAt: Date.now() }, { merge: true })
                                .catch((err) => console.warn('Migrazione foto profilo ' + profile + ':', err));
                        }
                        return;
                    }
                    const remoteValue = (snap.data() || {}).value;
                    if (remoteValue === localValue) return;
                    isApplyingRemoteCloudUpdate = true;
                    try {
                        if (remoteValue === null || remoteValue === undefined) _origRemoveItem(key);
                        else _origSetItem(key, String(remoteValue));
                    } finally {
                        isApplyingRemoteCloudUpdate = false;
                    }
                    refreshAllSharedUiFromLocal();
                }, (err) => console.warn('Listener foto profilo ' + profile + ':', err));
                firebaseRealtimeSyncUnsubs.push(unsubscribePhoto);
            });

            // Il lock del profilo viene gestito da profileLocks_v1 in auth.js.
            if (Object.keys(pendingCloudEntries).length) {
                clearTimeout(cloudPushTimer);
                cloudPushTimer = setTimeout(flushPendingCloudEntries, 150);
            }
        }

        const tabBtns = document.querySelectorAll('.dock-item-btn');
        const appPages = document.querySelectorAll('.app-screen-page');
        const liquidPill = document.getElementById('liquidPill');
        const orbA = document.getElementById('orbA');
        const orbB = document.getElementById('orbB');

        const welcomeGate = document.getElementById('welcomeGate');
        const whoChoiceBtns = document.querySelectorAll('.who-choice-btn');

        const openProfileBtn = document.getElementById('openProfileBtn');
        const closeProfileBtn = document.getElementById('closeProfileBtn');
        const profileDrawerBackdrop = document.getElementById('profileDrawerBackdrop');
        const profileDrawerPanel = document.getElementById('profileDrawerPanel');
        const profilePhotoInput = document.getElementById('profilePhotoInput');
        const profileAvatarImg = document.getElementById('profileAvatarImg');
        const profileAvatarPlaceholder = document.getElementById('profileAvatarPlaceholder');
        const profileDisplayName = document.getElementById('profileDisplayName');
        let profileRoleValue = document.getElementById('profileRoleValue');
        let resetAppColorsBtn = document.getElementById('resetAppColorsBtn');

        let openAppColorBtn = document.getElementById('openAppColorBtn');
        const appColorVignette = document.getElementById('appColorVignette');
        const closeAppColorBtn = document.getElementById('closeAppColorBtn');
        const doneAppColorBtn = document.getElementById('doneAppColorBtn');
        const tabPrimaryColor = document.getElementById('tabPrimaryColor');
        const tabSecondaryColor = document.getElementById('tabSecondaryColor');
        const tabPrimaryDot = document.getElementById('tabPrimaryDot');
        const tabSecondaryDot = document.getElementById('tabSecondaryDot');
        const pickerTargetDesc = document.getElementById('pickerTargetDesc');
        const svColorArea = document.getElementById('svColorArea');
        const svPickerThumb = document.getElementById('svPickerThumb');
        const hueSliderTrack = document.getElementById('hueSliderTrack');
        const hueSliderThumb = document.getElementById('hueSliderThumb');
        const pickerPreviewCircle = document.getElementById('pickerPreviewCircle');
        const pickerHexCode = document.getElementById('pickerHexCode');
        const textColorWhiteBtn = document.getElementById('textColorWhiteBtn');
        const textColorBlackBtn = document.getElementById('textColorBlackBtn');

        const anniversaryBtn = document.getElementById('anniversaryBtn');
        const anniversaryPopover = document.getElementById('anniversaryPopover');
        const anniversaryDateInput = document.getElementById('anniversaryDateInput');
        const saveAnniversaryBtn = document.getElementById('saveAnniversaryBtn');
        const anniversaryDaysCount = document.getElementById('anniversaryDaysCount');

        const streakBtn = document.getElementById('streakBtn');
        const streakCountValue = document.getElementById('streakCountValue');

        const coupleHeroGrid = document.getElementById('coupleHeroGrid');
        const coupleImgEmma = document.getElementById('coupleImgEmma');
        const coupleImgAndrea = document.getElementById('coupleImgAndrea');
        const coupleInitialEmma = document.getElementById('coupleInitialEmma');
        const coupleInitialAndrea = document.getElementById('coupleInitialAndrea');

        const thoughtBubbleEmma = document.getElementById('thoughtBubbleEmma');
        const thoughtBubbleAndrea = document.getElementById('thoughtBubbleAndrea');
        const thoughtTextEmma = document.getElementById('thoughtTextEmma');
        const thoughtTextAndrea = document.getElementById('thoughtTextAndrea');
        const thoughtReactionsEmma = document.getElementById('thoughtReactionsEmma');
        const thoughtReactionsAndrea = document.getElementById('thoughtReactionsAndrea');
        const thoughtMoreEmma = document.getElementById('thoughtMoreEmma');
        const thoughtMoreAndrea = document.getElementById('thoughtMoreAndrea');
        const thoughtEditorPopover = document.getElementById('thoughtEditorPopover');
        const thoughtTextInput = document.getElementById('thoughtTextInput');
        const saveThoughtBtn = document.getElementById('saveThoughtBtn');

        const fullThoughtModal = document.getElementById('fullThoughtModal');
        const fullThoughtAuthor = document.getElementById('fullThoughtAuthor');
        const fullThoughtBody = document.getElementById('fullThoughtBody');
        const closeFullThoughtBtn = document.getElementById('closeFullThoughtBtn');
        const thoughtReactActiveList = document.getElementById('thoughtReactActiveList');
        const toggleAllEmojisBtn = document.getElementById('toggleAllEmojisBtn');
        const allEmojisDrawer = document.getElementById('allEmojisDrawer');
        const customEmojiInput = document.getElementById('customEmojiInput');
        const sendCustomEmojiBtn = document.getElementById('sendCustomEmojiBtn');
        const emojiCatalogGrid = document.getElementById('emojiCatalogGrid');

        let activeTab = 0;
        let pillStretchTimeout = null;
        let hasLoggedUser = false;
        let currentUser = null;

        function softVibrate(ms = 15) {
            try {
                const prefs = JSON.parse(localStorage.getItem('loveMe_profilePreferences_v1') || '{}');
                if (prefs.vibration === false) return;
                if (navigator.vibrate) navigator.vibrate(ms);
            } catch (e) {}
        }

        function getDateKeyOffset(daysOffset = 0) {
            const now = new Date();
            now.setDate(now.getDate() + daysOffset);
            const y = now.getFullYear();
            const m = String(now.getMonth() + 1).padStart(2, '0');
            const d = String(now.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        }

        // =====================================================================
        // SELETTORE COLORI IN-APP DAVVERO FLUIDO (ZERO REPAINT PESANTI IN DRAG)
        // =====================================================================
        let activeColorTarget = 'primary'; // 'primary' | 'secondary'
        let primaryHsv = { h: 338, s: 0.31, v: 0.96 };
        let secondaryHsv = { h: 337, s: 0.53, v: 0.90 };
        let cachedSvRect = null;
        let cachedHueRect = null;
        let pickerRafId = null;

        function hsvToHex(h, s, v) {
            const c = v * s;
            const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
            const m = v - c;
            let r1 = 0, g1 = 0, b1 = 0;
            if (h >= 0 && h < 60) { r1 = c; g1 = x; b1 = 0; }
            else if (h >= 60 && h < 120) { r1 = x; g1 = c; b1 = 0; }
            else if (h >= 120 && h < 180) { r1 = 0; g1 = c; b1 = x; }
            else if (h >= 180 && h < 240) { r1 = 0; g1 = x; b1 = c; }
            else if (h >= 240 && h < 300) { r1 = x; g1 = 0; b1 = c; }
            else { r1 = c; g1 = 0; b1 = x; }

            const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0').toUpperCase();
            return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
        }

        function hexToHsv(hex) {
            const clean = (hex || '#F4A8C4').replace('#', '');
            if (clean.length !== 6) return { h: 338, s: 0.31, v: 0.96 };
            const r = parseInt(clean.slice(0, 2), 16) / 255;
            const g = parseInt(clean.slice(2, 4), 16) / 255;
            const b = parseInt(clean.slice(4, 6), 16) / 255;
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const d = max - min;
            let h = 0;
            if (d !== 0) {
                if (max === r) h = 60 * (((g - b) / d) % 6);
                else if (max === g) h = 60 * ((b - r) / d + 2);
                else h = 60 * ((r - g) / d + 4);
            }
            if (h < 0) h += 360;
            const s = max === 0 ? 0 : d / max;
            const v = max;
            return { h, s, v };
        }

        // Shared editable HEX field: incomplete drafts never replace a valid color.
        function normalizePickerHex(value) {
            const match = /^#?([0-9a-f]{6})$/i.exec(String(value).trim());
            return match ? '#' + match[1].toUpperCase() : null;
        }

        function bindPickerHex(input, error, applyColor) {
            let editing = false;
            const showValidity = (valid) => {
                input.setAttribute('aria-invalid', String(!valid));
                error.hidden = valid;
            };
            const validate = (focusInvalid = false) => {
                const hex = normalizePickerHex(input.value);
                showValidity(Boolean(hex));
                if (!hex) {
                    if (focusInvalid) input.focus();
                    return false;
                }
                if (editing) applyColor(hex);
                editing = false;
                input.value = hex;
                return true;
            };
            input.addEventListener('input', () => {
                editing = true;
                const hex = normalizePickerHex(input.value);
                showValidity(Boolean(hex));
                if (hex) applyColor(hex);
            });
            input.addEventListener('blur', () => validate());
            input.addEventListener('keydown', (event) => {
                if (event.key !== 'Enter' || event.isComposing) return;
                event.preventDefault();
                if (validate(true)) input.blur();
            });
            return {
                sync(hex) { if (!editing) { input.value = hex; showValidity(true); } },
                replace(hex) { editing = false; input.value = hex; showValidity(true); },
                valid() { return Boolean(normalizePickerHex(input.value)); },
                requireValid() { return validate(true); }
            };
        }

        const appHexEditor = bindPickerHex(pickerHexCode, document.getElementById('pickerHexCodeError'), hex => {
            if (activeColorTarget === 'primary') primaryHsv = hexToHsv(hex);
            else secondaryHsv = hexToHsv(hex);
            commitAppColors(false);
        });

        // Aggiorna SOLO la grafica leggera del picker (puntino, cerchio anteprima, HEX) senza ricalcolare tutti i blur dell'app
        function syncCustomPickerUiOnly() {
            const hsv = activeColorTarget === 'primary' ? primaryHsv : secondaryHsv;
            const currentHex = hsvToHex(hsv.h, hsv.s, hsv.v);
            const pureHueHex = hsvToHex(hsv.h, 1, 1);

            const svW = (cachedSvRect && cachedSvRect.width) || svColorArea.offsetWidth || 280;
            const svH = (cachedSvRect && cachedSvRect.height) || svColorArea.offsetHeight || 148;
            const hueW = (cachedHueRect && cachedHueRect.width) || hueSliderTrack.offsetWidth || 280;

            const thumbX = hsv.s * svW;
            const thumbY = (1 - hsv.v) * svH;
            const hueX = (hsv.h / 360) * hueW;

            svColorArea.style.backgroundColor = pureHueHex;
            svPickerThumb.style.transform = `translate3d(${thumbX - 11}px, ${thumbY - 11}px, 0)`;
            svPickerThumb.style.backgroundColor = currentHex;

            hueSliderThumb.style.transform = `translate3d(${hueX - 11}px, -50%, 0)`;
            hueSliderThumb.style.backgroundColor = pureHueHex;

            pickerPreviewCircle.style.backgroundColor = currentHex;
            appHexEditor.sync(currentHex);

            if (activeColorTarget === 'primary') {
                tabPrimaryDot.style.backgroundColor = currentHex;
            } else {
                tabSecondaryDot.style.backgroundColor = currentHex;
            }
        }

        function scheduleLightPickerFrame() {
            if (pickerRafId !== null) return;
            pickerRafId = requestAnimationFrame(() => {
                pickerRafId = null;
                syncCustomPickerUiOnly();
            });
        }

        // Applica i colori all'intera app e salva (chiamato al rilascio del dito, non 120 volte al secondo!)
        function commitAppColors(shouldSave = true) {
            if (shouldSave && !appHexEditor.valid()) return;
            const pHex = hsvToHex(primaryHsv.h, primaryHsv.s, primaryHsv.v);
            const sHex = hsvToHex(secondaryHsv.h, secondaryHsv.s, secondaryHsv.v);
            const rawMode = localStorage.getItem(STORAGE_KEYS.inkMode) || 'default';
            const mode = rawMode === 'white' ? 'white' : (rawMode === 'black' ? 'black' : 'default');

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

            textColorWhiteBtn.classList.toggle('is-selected', mode === 'white');
            textColorBlackBtn.classList.toggle('is-selected', mode === 'black');

            tabPrimaryDot.style.backgroundColor = pHex;
            tabSecondaryDot.style.backgroundColor = sHex;

            if (shouldSave) {
                localStorage.setItem(STORAGE_KEYS.primaryColor, pHex);
                localStorage.setItem(STORAGE_KEYS.secondaryColor, sHex);
                localStorage.setItem(STORAGE_KEYS.inkMode, mode);
                if (window.parent !== window) {
                    window.parent.postMessage({ type: 'emma:theme-change' }, location.origin);
                }
            }
            syncCustomPickerUiOnly();
        }

        function setPickerTarget(target) {
            if (!appHexEditor.requireValid()) return;
            activeColorTarget = target === 'secondary' ? 'secondary' : 'primary';
            tabPrimaryColor.classList.toggle('is-active', activeColorTarget === 'primary');
            tabSecondaryColor.classList.toggle('is-active', activeColorTarget === 'secondary');
            pickerTargetDesc.textContent = activeColorTarget === 'primary'
                ? "Colore predominante dello sfondo e delle superfici dell'app."
                : 'Contorno dei tasti, dettagli e sfumature.';
            syncCustomPickerUiOnly();
        }

        tabPrimaryColor.addEventListener('click', () => {
            setPickerTarget('primary');
            softVibrate(10);
        });

        tabSecondaryColor.addEventListener('click', () => {
            setPickerTarget('secondary');
            softVibrate(10);
        });

        function updateSvFromCoords(clientX, clientY) {
            const rect = cachedSvRect || svColorArea.getBoundingClientRect();
            const s = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
            const v = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
            if (activeColorTarget === 'primary') {
                primaryHsv.s = s;
                primaryHsv.v = v;
            } else {
                secondaryHsv.s = s;
                secondaryHsv.v = v;
            }
            scheduleLightPickerFrame();
        }

        function updateHueFromCoords(clientX) {
            const rect = cachedHueRect || hueSliderTrack.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
            const h = Math.round(ratio * 360) % 360;
            if (activeColorTarget === 'primary') {
                primaryHsv.h = h;
            } else {
                secondaryHsv.h = h;
            }
            scheduleLightPickerFrame();
        }

        let draggingSv = false;
        let draggingHue = false;

        svColorArea.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const hsv = activeColorTarget === 'primary' ? primaryHsv : secondaryHsv;
            appHexEditor.replace(hsvToHex(hsv.h, hsv.s, hsv.v));
            draggingSv = true;
            cachedSvRect = svColorArea.getBoundingClientRect();
            if (svColorArea.setPointerCapture) {
                try { svColorArea.setPointerCapture(e.pointerId); } catch (err) {}
            }
            updateSvFromCoords(e.clientX, e.clientY);
        });

        svColorArea.addEventListener('pointermove', (e) => {
            if (!draggingSv) return;
            e.preventDefault();
            updateSvFromCoords(e.clientX, e.clientY);
        });

        function finishSvDrag() {
            if (!draggingSv) return;
            draggingSv = false;
            syncCustomPickerUiOnly();
            cachedSvRect = null;
            commitAppColors(true);
        }

        svColorArea.addEventListener('pointerup', finishSvDrag);
        svColorArea.addEventListener('pointercancel', finishSvDrag);

        hueSliderTrack.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const hsv = activeColorTarget === 'primary' ? primaryHsv : secondaryHsv;
            appHexEditor.replace(hsvToHex(hsv.h, hsv.s, hsv.v));
            draggingHue = true;
            cachedHueRect = hueSliderTrack.getBoundingClientRect();
            if (hueSliderTrack.setPointerCapture) {
                try { hueSliderTrack.setPointerCapture(e.pointerId); } catch (err) {}
            }
            updateHueFromCoords(e.clientX);
        });

        hueSliderTrack.addEventListener('pointermove', (e) => {
            if (!draggingHue) return;
            e.preventDefault();
            updateHueFromCoords(e.clientX);
        });

        function finishHueDrag() {
            if (!draggingHue) return;
            draggingHue = false;
            syncCustomPickerUiOnly();
            cachedHueRect = null;
            commitAppColors(true);
        }

        hueSliderTrack.addEventListener('pointerup', finishHueDrag);
        hueSliderTrack.addEventListener('pointercancel', finishHueDrag);

        function initAppColors() {
            const savedP = localStorage.getItem(STORAGE_KEYS.primaryColor) || '#F4A8C4';
            const savedS = localStorage.getItem(STORAGE_KEYS.secondaryColor) || '#E56B9A';
            primaryHsv = hexToHsv(savedP);
            secondaryHsv = hexToHsv(savedS);
            commitAppColors(true);
            setPickerTarget('primary');
        }

        if (openAppColorBtn) openAppColorBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            appColorVignette.classList.add('is-open');
            requestAnimationFrame(() => {
                cachedSvRect = svColorArea.getBoundingClientRect();
                cachedHueRect = hueSliderTrack.getBoundingClientRect();
                syncCustomPickerUiOnly();
                cachedSvRect = null;
                cachedHueRect = null;
            });
            softVibrate(14);
        });

        function closeAppColorVignette() {
            if (!appHexEditor.requireValid()) return;
            commitAppColors(true);
            appColorVignette.classList.remove('is-open');
            softVibrate(12);
        }

        closeAppColorBtn.addEventListener('click', closeAppColorVignette);
        doneAppColorBtn.addEventListener('click', closeAppColorVignette);
        appColorVignette.addEventListener('click', (e) => {
            if (e.target === appColorVignette) closeAppColorVignette();
        });

        textColorWhiteBtn.addEventListener('click', () => {
            if (!appHexEditor.requireValid()) return;
            const current = localStorage.getItem(STORAGE_KEYS.inkMode);
            const next = current === 'white' ? 'default' : 'white';
            localStorage.setItem(STORAGE_KEYS.inkMode, next);
            commitAppColors(true);
            softVibrate(12);
        });

        textColorBlackBtn.addEventListener('click', () => {
            if (!appHexEditor.requireValid()) return;
            const current = localStorage.getItem(STORAGE_KEYS.inkMode);
            const next = current === 'black' ? 'default' : 'black';
            localStorage.setItem(STORAGE_KEYS.inkMode, next);
            commitAppColors(true);
            softVibrate(12);
        });

        // =====================================================================
        // NUVOLETTE PENSIERO MODIFICABILI + MODALE COMPLETO + REAZIONI EMOJI
        // =====================================================================
        const editFromFullThoughtBtn = document.getElementById('editFromFullThoughtBtn');
        let activeReactionTargetAuthor = 'Emma';

        const ALL_IMAGINABLE_EMOJIS = [
            '❤️', '🩷', '🧡', '💛', '💚', '🩵', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❤️‍🔥', '❤️‍🩹', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '🫶',
            '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '🥲', '😊', '😇', '🙂', '🙃', '😉', '😌', '🥹', '🥺', '😭', '😢', '😂', '🤣', '😅', '😆', '😁', '😄',
            '🤗', '🤭', '🫣', '🫢', '🤫', '🤔', '🫡', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '😮‍💨', '🤥', '😴', '🤤', '😪', '😵', '🤯', '🥳',
            '😎', '🤓', '🧐', '😕', '😟', '🙁', '😮', '😯', '😲', '😳', '😦', '😧', '😨', '😰', '😥', '😓', '😱', '😖', '😣', '😞', '😤', '😡', '😠', '🤬',
            '😈', '👿', '💀', '🤡', '👻', '👽', '🤖', '💋', '💌', '💐', '🌹', '🥀', '🌺', '🌸', '🌼', '🌻', '🌷', '✨', '💫', '⭐', '🌟', '🔥', '💥', '🌈',
            '☀️', '🌙', '☁️', '⛈️', '❄️', '🌊', '🍀', '🦋', '🐶', '🐱', '🐻', '🐼', '🐨', '🦊', '🐰', '🐥', '🐧', '🦄', '🐝', '🐞', '🍓', '🍒', '🍑', '🍉',
            '🍕', '🍝', '🍔', '🍟', '🍣', '🍩', '🍪', '🎂', '🍫', '🍿', '☕', '🥂', '🍷', '🍹', '🍾', '🎉', '🎊', '🎁', '🎈', '🎶', '🎵', '🎧', '📸', '✈️',
            '🚗', '🏖️', '⛰️', '🏠', '💍', '👑', '💎', '🧸', '🎯', '🏆', '🥇', '👍', '👎', '👏', '🙌', '🙏', '🤝', '💪', '🤞', '✌️', '🤟', '🤘', '👌', '🤌'
        ];

        function initEmojiCatalogGrid() {
            if (!emojiCatalogGrid) return;
            emojiCatalogGrid.innerHTML = ALL_IMAGINABLE_EMOJIS.map((em) =>
                `<button type="button" class="emoji-grid-item" data-emoji="${em}">${em}</button>`
            ).join('');
        }

        function getTodayThoughtReactions(authorName) {
            const today = getDateKeyOffset(0);
            try {
                const raw = localStorage.getItem(`${STORAGE_KEYS.thoughtReactionsPrefix}${authorName}_${today}`);
                const parsed = raw ? JSON.parse(raw) : {};
                return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
            } catch (e) {
                return {};
            }
        }

        function setTodayThoughtReactions(authorName, reactionsMap) {
            const today = getDateKeyOffset(0);
            try {
                localStorage.setItem(`${STORAGE_KEYS.thoughtReactionsPrefix}${authorName}_${today}`, JSON.stringify(reactionsMap));
            } catch (e) {}
        }

        function toggleReactionOnThought(authorName, rawEmoji) {
            if (!hasLoggedUser) return;
            const emoji = String(rawEmoji || '').trim();
            if (!emoji) return;

            const map = getTodayThoughtReactions(authorName);
            const users = Array.isArray(map[emoji]) ? map[emoji].slice() : [];
            const idx = users.indexOf(currentUser);
            if (idx >= 0) {
                users.splice(idx, 1);
            } else {
                users.push(currentUser);
            }

            if (users.length === 0) {
                delete map[emoji];
            } else {
                map[emoji] = users;
            }

            setTodayThoughtReactions(authorName, map);
            const reactionKey = STORAGE_KEYS.thoughtReactionsPrefix + authorName + '_' + getDateKeyOffset(0);
            if (idx < 0 && authorName !== currentUser) pendingReactionNotifications.set(reactionKey,{value:JSON.stringify(map),author:currentUser,id:crypto.randomUUID?.()||'reaction_'+Date.now()});
            else pendingReactionNotifications.delete(reactionKey);
            renderThoughtsAndVisibility();
            if (fullThoughtModal.classList.contains('is-open') && activeReactionTargetAuthor === authorName) {
                renderModalThoughtReactions(authorName);
            }
            softVibrate(14);
        }

        function renderBubbleReactionsStrip(authorName, stripEl) {
            if (!stripEl) return;
            const map = getTodayThoughtReactions(authorName);
            const entries = Object.entries(map).filter(([, arr]) => Array.isArray(arr) && arr.length > 0);
            if (entries.length === 0) {
                stripEl.innerHTML = '';
                stripEl.classList.remove('has-reactions');
                return;
            }
            stripEl.classList.add('has-reactions');
            stripEl.innerHTML = entries.map(([em, users]) => {
                const countText = users.length > 1 ? `<span>${users.length}</span>` : '';
                return `<span class="thought-reaction-chip">${escapeHtmlText(em)}${countText}</span>`;
            }).join('');
        }

        function renderModalThoughtReactions(authorName) {
            if (!thoughtReactActiveList) return;
            const map = getTodayThoughtReactions(authorName);
            const entries = Object.entries(map).filter(([, arr]) => Array.isArray(arr) && arr.length > 0);
            if (entries.length === 0) {
                thoughtReactActiveList.innerHTML = '';
                return;
            }
            thoughtReactActiveList.innerHTML = entries.map(([em, users]) => {
                const isMine = users.includes(currentUser);
                const namesLabel = users.join(' & ');
                return `<button type="button" class="thought-react-badge ${isMine ? 'is-mine' : ''}" data-react-emoji="${escapeHtmlText(em)}">${escapeHtmlText(em)} <span>${escapeHtmlText(namesLabel)}</span></button>`;
            }).join('');
        }

        function openFullThoughtModal(authorName, fullText) {
            activeReactionTargetAuthor = authorName;
            fullThoughtAuthor.textContent = `Pensiero di ${authorName}`;
            fullThoughtBody.textContent = fullText || 'Nessun pensiero scritto ancora.';
            if (allEmojisDrawer) allEmojisDrawer.classList.remove('is-open');
            if (customEmojiInput) customEmojiInput.value = '';
            renderModalThoughtReactions(authorName);

            if (hasLoggedUser && authorName === currentUser) {
                editFromFullThoughtBtn.style.display = 'inline-block';
                editFromFullThoughtBtn.onclick = () => {
                    fullThoughtModal.classList.remove('is-open');
                    openThoughtEditor();
                };
            } else {
                editFromFullThoughtBtn.style.display = 'none';
                editFromFullThoughtBtn.onclick = null;
            }
            fullThoughtModal.classList.add('is-open');
            softVibrate(12);
        }

        closeFullThoughtBtn.addEventListener('click', () => {
            fullThoughtModal.classList.remove('is-open');
        });
        fullThoughtModal.addEventListener('click', (e) => {
            if (e.target === fullThoughtModal) fullThoughtModal.classList.remove('is-open');
        });

        fullThoughtModal.addEventListener('click', (e) => {
            const quickBtn = e.target.closest('[data-emoji]');
            if (quickBtn) {
                e.stopPropagation();
                const em = quickBtn.getAttribute('data-emoji');
                toggleReactionOnThought(activeReactionTargetAuthor, em);
                return;
            }
            const activeBadge = e.target.closest('[data-react-emoji]');
            if (activeBadge) {
                e.stopPropagation();
                const em = activeBadge.getAttribute('data-react-emoji');
                toggleReactionOnThought(activeReactionTargetAuthor, em);
            }
        });

        if (toggleAllEmojisBtn && allEmojisDrawer) {
            toggleAllEmojisBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                allEmojisDrawer.classList.toggle('is-open');
                softVibrate(10);
            });
        }

        if (sendCustomEmojiBtn && customEmojiInput) {
            sendCustomEmojiBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const val = customEmojiInput.value.trim();
                if (!val) return;
                toggleReactionOnThought(activeReactionTargetAuthor, val);
                customEmojiInput.value = '';
            });
            customEmojiInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    sendCustomEmojiBtn.click();
                }
            });
        }

        function getActiveTodayThought(userName) {
            const today = getDateKeyOffset(0);
            const savedDate = localStorage.getItem(STORAGE_KEYS.thoughtDatePrefix + userName);
            const savedText = localStorage.getItem(STORAGE_KEYS.thoughtTextPrefix + userName) || '';
            if (savedDate === today && savedText.trim().length > 0) {
                return savedText.trim();
            }
            return '';
        }

        function renderSingleThoughtBubble(authorName, fullText, textEl, reactionsEl, moreBtnEl, placeholderText) {
            const isOwner = hasLoggedUser && authorName === currentUser;
            renderBubbleReactionsStrip(authorName, reactionsEl);

            if (!fullText) {
                textEl.textContent = placeholderText;
                moreBtnEl.textContent = '😊 +';
                moreBtnEl.style.display = 'inline-block';
                moreBtnEl.onclick = (e) => {
                    e.stopPropagation();
                    openFullThoughtModal(authorName, '');
                };
                return;
            }

            if (fullText.length > THOUGHT_PREVIEW_MAX_CHARS) {
                const cut = fullText.slice(0, THOUGHT_PREVIEW_MAX_CHARS).trimEnd() + '...';
                textEl.textContent = cut;
                moreBtnEl.textContent = 'altro';
                moreBtnEl.style.display = 'inline-block';
                moreBtnEl.onclick = (e) => {
                    e.stopPropagation();
                    openFullThoughtModal(authorName, fullText);
                };
            } else {
                textEl.textContent = fullText;
                if (isOwner) {
                    moreBtnEl.textContent = 'modifica';
                    moreBtnEl.style.display = 'inline-block';
                    moreBtnEl.onclick = (e) => {
                        e.stopPropagation();
                        openThoughtEditor();
                    };
                } else {
                    moreBtnEl.textContent = 'reagisci';
                    moreBtnEl.style.display = 'inline-block';
                    moreBtnEl.onclick = (e) => {
                        e.stopPropagation();
                        openFullThoughtModal(authorName, fullText);
                    };
                }
            }
        }

        // =====================================================================
        // INTELLIGENZA ARTIFICIALE DAILY SPARK (DOMANDA DIVERSA OGNI GIORNO)
        // =====================================================================
        const dailySparkSection = document.getElementById('dailySparkSection');
        const dailySparkCard = document.getElementById('dailySparkCard');
        const sparkCountdownText = document.getElementById('sparkCountdownText');
        const sparkQuestionText = document.getElementById('sparkQuestionText');
        const sparkAnswerBtn = document.getElementById('sparkAnswerBtn');
        const sparkMiniEmma = document.getElementById('sparkMiniEmma');
        const sparkMiniAndrea = document.getElementById('sparkMiniAndrea');
        const sparkMiniImgEmma = document.getElementById('sparkMiniImgEmma');
        const sparkMiniImgAndrea = document.getElementById('sparkMiniImgAndrea');
        const sparkMiniInitialEmma = document.getElementById('sparkMiniInitialEmma');
        const sparkMiniInitialAndrea = document.getElementById('sparkMiniInitialAndrea');

        const sparkChatModal = document.getElementById('sparkChatModal');
        const closeSparkChatBtn = document.getElementById('closeSparkChatBtn');
        const sparkChatQuestionBanner = document.getElementById('sparkChatQuestionBanner');
        const sparkChatStreakHint = document.getElementById('sparkChatStreakHint');
        const sparkChatTimerMini = document.getElementById('sparkChatTimerMini');
        const sparkChatMessages = document.getElementById('sparkChatMessages');
        const sparkChatForm = document.getElementById('sparkChatForm');
        const sparkChatInput = document.getElementById('sparkChatInput');

        const AI_DAILY_SPARK_QUESTIONS = [
            "Se dovessimo pianificare insieme un grande rischio nella vita, come decideremmo?",
            "Qual è una cosa su cui siamo diversi ma che secondo te ci rende una squadra più forte?",
            "Quando abbiamo un'opinione opposta su una scelta importante, qual è il modo migliore per venirci incontro?",
            "Se potessimo cambiare una piccola abitudine della nostra quotidianità da domani, quale sceglieresti e perché?",
            "In che momento ti senti più ascoltato/a e capito/a dall'altro?",
            "Se dovessimo scegliere tra stabilità totale e un'avventura improvvisa all'estero, da che parte penderesti?",
            "Qual è una paura sul futuro che raramente dici ad alta voce ma che vorresti condividere?",
            "Cosa significa per te 'sentirsi a casa' quando siamo insieme?",
            "Se tra cinque anni guardassimo indietro a oggi, di quale nostra scelta vorresti andare più fiero/a?",
            "Quando uno dei due ha una giornata storta, preferisci ricevere consigli pratici o solo presenza e ascolto?",
            "Qual è un compromesso che per te è facile fare per amore e uno su cui invece fai più fatica?",
            "Se avessimo un weekend completamente libero senza telefono né impegni, come lo organizzeresti?",
            "Qual è il ricordo più semplice ma più prezioso che abbiamo costruito finora?",
            "Cosa pensi che l'altro sottovaluti del proprio carattere e che invece tu ammiri tantissimo?",
            "Se dovessimo prendere una decisione difficile in 10 minuti, chi di noi seguirebbe l'istinto e chi la logica?",
            "Qual è una tradizione tutta nostra che vorresti mantenere per tutta la vita?",
            "In quale situazione ti sei accorto/a che il nostro modo di vedere le cose si completa a vicenda?",
            "Se potessimo teletrasportarci stasera in qualsiasi posto del mondo per parlare due ore, dove mi porteresti?",
            "Qual è la cosa più importante che hai imparato su te stesso/a da quando stiamo insieme?",
            "Quando immagini la nostra casa ideale, qual è il dettaglio a cui non rinunceresti mai?",
            "Come capisci subito che l'altro ha bisogno di affetto anche se non lo chiede?",
            "Se dovessimo scrivere una regola d'oro per superare qualsiasi discussione, quale sarebbe?",
            "Qual è un sogno nel cassetto che vorresti provare a realizzare insieme nei prossimi due anni?",
            "Preferisci pianificare ogni dettaglio di un viaggio o partire lasciando spazio all'improvvisazione?",
            "Qual è un gesto quotidiano dell'altro che ti fa pensare 'sono fortunato/a ad averti'?",
            "Se potessimo rivivere un solo giorno passato insieme esattamente com'è stato, quale sceglieresti?",
            "Cosa rende una conversazione tra noi davvero speciale rispetto a qualsiasi altra persona?",
            "Qual è una sfida che all'inizio ti spaventava e che insieme ti sembra più leggera?",
            "Se dovessimo creare una capsula del tempo di oggi da aprire tra 10 anni, cosa ci metteresti dentro?",
            "In che modo il nostro modo di amare è cresciuto rispetto all'inizio?"
        ];

        // Motore AI combinatorio secondario per generare domande sempre nuove anche oltre i 30 giorni
        const AI_SPARK_OPENERS = [
            "Se dovessimo affrontare insieme",
            "Immaginando il nostro futuro,",
            "Guardando ai nostri due punti di vista,",
            "Se potessimo scegliere oggi"
        ];
        const AI_SPARK_SCENARIOS = [
            "un cambiamento radicale di città o lavoro,",
            "un obiettivo ambizioso che richiede molti sacrifici,",
            "una decisione in cui uno è prudente e l'altro impulsivo,",
            "un progetto creativo da costruire da zero in due,",
            "un momento in cui abbiamo priorità diverse nella stessa settimana,"
        ];
        const AI_SPARK_CLOSERS = [
            "come troveremmo il nostro equilibrio ideale?",
            "quale compromesso renderebbe entrambi davvero felici?",
            "che ruolo naturale prenderebbe ognuno di noi due?",
            "cosa vorresti che l'altro tenesse sempre a mente?"
        ];

        function hashDateSeed(dateStr) {
            let h = 2166136261;
            for (let i = 0; i < dateStr.length; i++) {
                h ^= dateStr.charCodeAt(i);
                h = Math.imul(h, 16777619);
            }
            return h >>> 0;
        }

        function getAiQuestionForDate(dateStr) {
            const seed = hashDateSeed('DailySparkAI_' + dateStr);
            const totalCurated = AI_DAILY_SPARK_QUESTIONS.length;
            const totalGenerated = AI_SPARK_OPENERS.length * AI_SPARK_SCENARIOS.length * AI_SPARK_CLOSERS.length;
            const slot = seed % (totalCurated + totalGenerated);

            if (slot < totalCurated) {
                return AI_DAILY_SPARK_QUESTIONS[slot];
            }
            const g = slot - totalCurated;
            const oIdx = g % AI_SPARK_OPENERS.length;
            const sIdx = Math.floor(g / AI_SPARK_OPENERS.length) % AI_SPARK_SCENARIOS.length;
            const cIdx = Math.floor(g / (AI_SPARK_OPENERS.length * AI_SPARK_SCENARIOS.length)) % AI_SPARK_CLOSERS.length;
            return `${AI_SPARK_OPENERS[oIdx]} ${AI_SPARK_SCENARIOS[sIdx]} ${AI_SPARK_CLOSERS[cIdx]}`;
        }

        const EMMA_AI_ENDPOINT='https://emma-ai.qyrorivolution.workers.dev';
async function requestEmmaAiQuestion(section,history,mode=''){
 if(!window.firebase||!firebase.auth)throw Error('Firebase Auth non disponibile.');const auth=firebase.auth();
 if(typeof auth.authStateReady==='function'){try{await auth.authStateReady();}catch(_){}}
 if(!auth.currentUser&&window.LoveAuth?.ensurePageAccess)await window.LoveAuth.ensurePageAccess();
 if(!auth.currentUser)throw Error('Sessione Firebase non disponibile.');const token=await auth.currentUser.getIdToken();
 const r=await fetch(EMMA_AI_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({section,mode,history:(history||[]).slice(-100)})});
 const d=await r.json().catch(()=>({}));
 if(!r.ok||!d.success||typeof d.question!=='string'){const detail=typeof d.details==='string'?' — '+d.details:'';throw Error((d.error||'Generazione Cloudflare AI non disponibile.')+detail);}
 return d.question.trim();
}
function markCloudflareAiQuestion(element){
 if(!element||!element.parentElement)return;
 element.parentElement.querySelectorAll('.cloudflare-ai-check').forEach(n=>n.remove());
 const badge=document.createElement('span');badge.className='cloudflare-ai-check';badge.textContent='✓';badge.title='Generata da Cloudflare Workers AI';badge.setAttribute('aria-label','Generata da Cloudflare Workers AI');
 badge.style.cssText='display:inline-flex;align-items:center;justify-content:center;margin-left:6px;width:13px;height:13px;border-radius:50%;background:#20a464;color:#fff;font-size:9px;font-weight:900;line-height:1;vertical-align:middle;flex:0 0 auto;';
 element.insertAdjacentElement('afterend',badge);
}
        function getTodaySparkMessages() {
            const today = getDateKeyOffset(0);
            try {
                const raw = localStorage.getItem(STORAGE_KEYS.sparkMessagesPrefix + today);
                const parsed = raw ? JSON.parse(raw) : [];
                return Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                return [];
            }
        }

        async function saveTodaySparkMessages(messageOrMessages) {
            const today = getDateKeyOffset(0);
            const incoming = Array.isArray(messageOrMessages)
                ? messageOrMessages.filter(Boolean)
                : [messageOrMessages].filter(Boolean);
            if (!incoming.length) return;
            // Salvataggio locale immediato: la chat resta disponibile anche se la rete cade.
            const localKey = STORAGE_KEYS.sparkMessagesPrefix + today;
            const localMessages = getTodaySparkMessages();
            const localSeen = new Set(localMessages.map((item) =>
                String(item && item.sender || '') + '|' + String(item && item.ts || '') + '|' + String(item && item.text || '')
            ));
            incoming.forEach((item) => {
                const key = String(item.sender || '') + '|' + String(item.ts || '') + '|' + item.text;
                if (!localSeen.has(key)) { localSeen.add(key); localMessages.push(item); }
            });
            localMessages.sort((a, b) => (Number(a.ts) || 0) - (Number(b.ts) || 0));
            localStorage.setItem(localKey, JSON.stringify(localMessages));
            if (!firebaseCloudReady || !firestoreDb || !window.firebase || !window.LoveAuth || !window.LoveAuth.role) {
                throw new Error('Configurazione Firebase o profilo non disponibile su questo dispositivo.');
            }

            // Su iOS la persistenza Auth può ripristinarsi dopo il caricamento della schermata.
            // Attendi il ripristino e, se manca la sessione, crea una sessione anonima valida.
            const auth = firebase.auth();
            if (typeof auth.authStateReady === 'function') {
                try { await auth.authStateReady(); } catch (authReadyError) {
                    console.warn('Ripristino sessione Firebase Daily Spark:', authReadyError);
                }
            }
            if (!auth.currentUser) {
                try {
                    await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
                    await auth.signInAnonymously();
                } catch (authError) {
                    const code = authError && authError.code ? authError.code : 'auth/unknown';
                    const detail = authError && authError.message ? authError.message : String(authError);
                    throw new Error('Accesso Firebase non riuscito (' + code + '): ' + detail +
                        '. Verifica che il provider Accesso anonimo sia attivo in Firebase Authentication.');
                }
            }
            const activeUser = auth.currentUser;
            const expectedUid = window.LoveAuth.uidByRole && window.LoveAuth.uidByRole[window.LoveAuth.role];
            if (!activeUser || (!activeUser.isAnonymous && activeUser.uid !== expectedUid)) {
                throw new Error('Firebase non ha confermato l’account corretto per questo profilo.');
            }
            // La sincronizzazione non deve dipendere dal flag UI hasLoggedUser:
            // il profilo autenticato e la sessione Firebase sono i controlli effettivi.
            if (typeof startFirebaseRealtimeSync === 'function') startFirebaseRealtimeSync();

            const sparkRef = firestoreDb.collection('loveAppShared').doc('dailySpark_' + today);
            // Merge transazionale: due telefoni non possono sovrascriversi a vicenda
            // inviando liste locali non aggiornate.
            await firestoreDb.runTransaction(async (tx) => {
                const snap = await tx.get(sparkRef);
                const remote = snap.exists && Array.isArray((snap.data() || {}).messages)
                    ? (snap.data() || {}).messages : [];
                const merged = [];
                const seen = new Set();
                remote.concat(incoming).forEach((item) => {
                    if (!item || typeof item.text !== 'string') return;
                    const key = String(item.sender || '') + '|' + String(item.ts || '') + '|' + item.text;
                    if (seen.has(key)) return;
                    seen.add(key);
                    merged.push(item);
                });
                merged.sort((a, b) => (Number(a.ts) || 0) - (Number(b.ts) || 0));
                tx.set(sparkRef, {
                    messages: merged,
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    lastAuthor: window.LoveAuth.role
                }, { merge: true });
            });
            // Conserva localmente la versione completa risultante dalla transazione.
            const saved = await sparkRef.get({ source: 'server' });
            const confirmed = saved.exists && Array.isArray((saved.data() || {}).messages)
                ? saved.data().messages : incoming;
            const serialized = JSON.stringify(confirmed);
            isApplyingRemoteCloudUpdate = true;
            try { _origSetItem(STORAGE_KEYS.sparkMessagesPrefix + today, serialized); }
            finally { isApplyingRemoteCloudUpdate = false; }
            renderDailySparkCard();
            if (sparkChatModal && sparkChatModal.classList.contains('is-open')) renderSparkChatMessages();
        }

        function hasUserAnsweredSparkToday(userName) {
            const msgs = getTodaySparkMessages();
            return msgs.some((m) => m && m.sender === userName && typeof m.text === 'string' && m.text.trim().length > 0);
        }

        function updateSparkCountdown() {
            const now = new Date();
            const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
            const diffSec = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
            const hh = String(Math.floor(diffSec / 3600)).padStart(2, '0');
            const mm = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
            const ss = String(diffSec % 60).padStart(2, '0');
            const formatted = `${hh}:${mm}:${ss}`;
            if (sparkCountdownText) sparkCountdownText.textContent = `NEXT IN ${formatted}`;
            if (sparkChatTimerMini) sparkChatTimerMini.textContent = formatted;
        }

        let dailySparkAiRequestDate='';
        async function ensureDailySparkAiQuestion(dateKey){
            if(dailySparkAiRequestDate===dateKey)return;dailySparkAiRequestDate=dateKey;
            const key='loveApp_dailySparkQuestion_'+dateKey,cached=localStorage.getItem(key);
            if(cached){sparkQuestionText.textContent=cached;sparkChatQuestionBanner.textContent=cached;}
            else{sparkQuestionText.textContent='Sto preparando la domanda di oggi…';sparkChatQuestionBanner.textContent='Sto preparando la domanda di oggi…';}
            try{
                const auth=firebase.auth();if(typeof auth.authStateReady==='function')await auth.authStateReady();
                if(!auth.currentUser&&window.LoveAuth?.ensurePageAccess)await window.LoveAuth.ensurePageAccess();
                if(!auth.currentUser||!firestoreDb)throw Error('Firebase non pronto.');
                const ref=firestoreDb.collection('loveAppShared').doc('dailySpark_'+dateKey),snap=await ref.get();
                const remote=snap.exists&&snap.data()?.question;
                if(remote){localStorage.setItem(key,remote);sparkQuestionText.textContent=remote;sparkChatQuestionBanner.textContent=remote;return;}
                const question=await requestEmmaAiQuestion('daily-spark',[],'Domanda del giorno per una coppia: originale, breve e coinvolgente');let finalQuestion=question,generatedHere=true;
                await firestoreDb.runTransaction(async tx=>{const current=await tx.get(ref),existing=current.exists&&current.data()?.question;if(existing){finalQuestion=existing;generatedHere=false;}else tx.set(ref,{question,questionGeneratedAt:Date.now(),provider:'cloudflare-workers-ai'},{merge:true});});
                localStorage.setItem(key,finalQuestion);sparkQuestionText.textContent=finalQuestion;sparkChatQuestionBanner.textContent=finalQuestion;
                if(generatedHere)markCloudflareAiQuestion(sparkQuestionText);
            }catch(error){console.warn('Daily Spark Cloudflare AI non disponibile:',error);if(!cached){sparkQuestionText.textContent='Non riesco a caricare la domanda di oggi. Riprova tra poco.';sparkChatQuestionBanner.textContent='La domanda di oggi non è ancora disponibile.';}}
        }

        function renderDailySparkCard() {
            if (!dailySparkSection) return;
            if (!hasLoggedUser) {
                dailySparkSection.classList.add('is-hidden-spark');
                if (typeof renderNotesSection === 'function') renderNotesSection();
                if (typeof renderWidgetsSection === 'function') renderWidgetsSection();
                return;
            }
            dailySparkSection.classList.remove('is-hidden-spark');
            if (typeof renderNotesSection === 'function') renderNotesSection();
            if (typeof renderWidgetsSection === 'function') renderWidgetsSection();

            const today = getDateKeyOffset(0);
            const q = localStorage.getItem('loveApp_dailySparkQuestion_' + today) || 'Sto preparando la domanda di oggi…';
            ensureDailySparkAiQuestion(today);
            sparkQuestionText.textContent = q;
            sparkChatQuestionBanner.textContent = q;

            const emmaDone = hasUserAnsweredSparkToday('Emma');
            const andreaDone = hasUserAnsweredSparkToday('Andrea');

            sparkMiniEmma.classList.toggle('has-answered', emmaDone);
            sparkMiniAndrea.classList.toggle('has-answered', andreaDone);

            const myDone = hasUserAnsweredSparkToday(currentUser);
            const answerLabel = sparkAnswerBtn.querySelector('span');
            if (answerLabel) {
                answerLabel.textContent = myDone ? 'CHAT' : 'ANSWER';
            }

            if (emmaDone && andreaDone) {
                sparkChatStreakHint.textContent = 'Entrambi avete risposto! Continuate la conversazione';
            } else if (emmaDone) {
                sparkChatStreakHint.textContent = 'Emma ha risposto · In attesa di Andrea';
            } else if (andreaDone) {
                sparkChatStreakHint.textContent = 'Andrea ha risposto · In attesa di Emma';
            } else {
                sparkChatStreakHint.textContent = 'Rispondete entrambi per accendere la streak';
            }
        }

        function escapeHtmlText(str) {
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }

        function renderSparkChatMessages() {
            const msgs = getTodaySparkMessages();
            const photoEmma = localStorage.getItem(STORAGE_KEYS.profilePhotoPrefix + 'Emma');
            const photoAndrea = localStorage.getItem(STORAGE_KEYS.profilePhotoPrefix + 'Andrea');

            if (msgs.length === 0) {
                sparkChatMessages.innerHTML = `
                    <div class="spark-empty-state">
                        Condividi per primo il tuo punto di vista sulla domanda di oggi. Appena anche l'altro risponde, la conversazione continua qui e si accende la streak!
                    </div>
                `;
                return;
            }

            sparkChatMessages.innerHTML = msgs.map((m) => {
                const isMine = m.sender === currentUser;
                const photo = m.sender === 'Emma' ? photoEmma : photoAndrea;
                const initial = m.sender === 'Emma' ? 'E' : 'A';
                const avatarHtml = photo
                    ? `<img src="${photo}" alt="${m.sender}">`
                    : `<span>${initial}</span>`;

                return `
                    <div class="wa-msg-row ${isMine ? 'is-mine' : 'is-theirs'}">
                        <div class="wa-msg-avatar">${avatarHtml}</div>
                        <div class="wa-bubble">
                            ${!isMine ? `<span class="wa-sender-tag">${m.sender}</span>` : ''}
                            <div class="wa-msg-text">${escapeHtmlText(m.text)}</div>
                            <div class="wa-msg-meta">
                                <span>${escapeHtmlText(m.time || '')}</span>
                                ${isMine ? '<span>✓✓</span>' : ''}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            requestAnimationFrame(() => {
                sparkChatMessages.scrollTop = sparkChatMessages.scrollHeight;
            });
        }

        function openSparkChatModal() {
            if (!hasLoggedUser) return;
            renderDailySparkCard();
            renderSparkChatMessages();
            sparkChatModal.classList.add('is-open');
            softVibrate(14);
        }

        function closeSparkChatModal() {
            sparkChatModal.classList.remove('is-open');
            softVibrate(10);
        }

        dailySparkCard.addEventListener('click', openSparkChatModal);
        sparkAnswerBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openSparkChatModal();
        });
        closeSparkChatBtn.addEventListener('click', closeSparkChatModal);
        sparkChatModal.addEventListener('click', (e) => {
            if (e.target === sparkChatModal) closeSparkChatModal();
        });

        sparkChatForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!hasLoggedUser) return;
            const text = sparkChatInput.value.trim();
            if (!text) return;

            const now = new Date();
            const hh = String(now.getHours()).padStart(2, '0');
            const mm = String(now.getMinutes()).padStart(2, '0');

            const msgs = getTodaySparkMessages();
            msgs.push({
                sender: currentUser,
                text,
                time: `${hh}:${mm}`,
                ts: now.getTime()
            });
            sparkChatInput.value = '';
            renderDailySparkCard();
            renderSparkChatMessages();
            evaluateStreakIntegrity(true);
            softVibrate(18);

            try {
                await saveTodaySparkMessages(msgs[msgs.length - 1]);
                window.EmmaNotifications?.notify('spark','spark_'+currentUser+'_'+now.getTime());
            } catch (err) {
                console.error('Sincronizzazione Daily Spark non riuscita:', err);
                alert('Messaggio salvato solo su questo dispositivo: Firebase non è riuscito a sincronizzarlo. ' +
                    (err && err.code ? err.code : (err && err.message ? err.message : 'Controlla la connessione.')));
            }
        });

        function renderCoupleAvatars() {
            const photoEmma = localStorage.getItem(STORAGE_KEYS.profilePhotoPrefix + 'Emma');
            const photoAndrea = localStorage.getItem(STORAGE_KEYS.profilePhotoPrefix + 'Andrea');

            if (photoEmma) {
                coupleImgEmma.src = photoEmma;
                coupleImgEmma.classList.add('has-photo');
                coupleInitialEmma.style.display = 'none';

                sparkMiniImgEmma.src = photoEmma;
                sparkMiniImgEmma.classList.add('has-photo');
                sparkMiniInitialEmma.style.display = 'none';
            } else {
                coupleImgEmma.removeAttribute('src');
                coupleImgEmma.classList.remove('has-photo');
                coupleInitialEmma.style.display = '';

                sparkMiniImgEmma.removeAttribute('src');
                sparkMiniImgEmma.classList.remove('has-photo');
                sparkMiniInitialEmma.style.display = '';
            }

            if (photoAndrea) {
                coupleImgAndrea.src = photoAndrea;
                coupleImgAndrea.classList.add('has-photo');
                coupleInitialAndrea.style.display = 'none';

                sparkMiniImgAndrea.src = photoAndrea;
                sparkMiniImgAndrea.classList.add('has-photo');
                sparkMiniInitialAndrea.style.display = 'none';
            } else {
                coupleImgAndrea.removeAttribute('src');
                coupleImgAndrea.classList.remove('has-photo');
                coupleInitialAndrea.style.display = '';

                sparkMiniImgAndrea.removeAttribute('src');
                sparkMiniImgAndrea.classList.remove('has-photo');
                sparkMiniInitialAndrea.style.display = '';
            }

            if (typeof syncWidgetAvatars === 'function') {
                syncWidgetAvatars();
            }
        }

        // Streak unificata: basta che entrambi facciano ALMENO UNA azione oggi (pensiero O risposta al Daily Spark)
        function hasUserDoneAnyStreakActionToday(userName) {
            const hasThought = Boolean(getActiveTodayThought(userName));
            const hasSparkReply = hasUserAnsweredSparkToday(userName);
            return hasThought || hasSparkReply;
        }

        // =====================================================================
        // STREAK + FREEZE (MAX 2, 1 OGNI 5 GIORNI) + CALENDARIO DELLO SLANCIO
        // =====================================================================
        const FREEZE_MAX_CAPACITY = 2;
        const FREEZE_DAYS_PER_CHARGE = 5;

        const streakSlancioModal = document.getElementById('streakSlancioModal');
        const closeSlancioModalBtn = document.getElementById('closeSlancioModalBtn');
        const slancioDaysBig = document.getElementById('slancioDaysBig');
        const slancioDaysLabel = document.getElementById('slancioDaysLabel');
        const freezeSlot1 = document.getElementById('freezeSlot1');
        const freezeSlot2 = document.getElementById('freezeSlot2');
        const slancioFreezeDesc = document.getElementById('slancioFreezeDesc');
        const slancioFreezeProgressFill = document.getElementById('slancioFreezeProgressFill');
        const slancioPrevMonthBtn = document.getElementById('slancioPrevMonthBtn');
        const slancioNextMonthBtn = document.getElementById('slancioNextMonthBtn');
        const slancioCalMonthLabel = document.getElementById('slancioCalMonthLabel');
        const slancioCalGrid = document.getElementById('slancioCalGrid');

        let slancioViewYear = new Date().getFullYear();
        let slancioViewMonth = new Date().getMonth(); // 0-11

        function getFreezeCount() {
            const val = parseInt(localStorage.getItem(STORAGE_KEYS.freezeCount) || '0', 10);
            if (isNaN(val) || val < 0) return 0;
            return Math.min(FREEZE_MAX_CAPACITY, val);
        }

        function setFreezeCount(val) {
            const clamped = Math.max(0, Math.min(FREEZE_MAX_CAPACITY, parseInt(val, 10) || 0));
            localStorage.setItem(STORAGE_KEYS.freezeCount, String(clamped));
            return clamped;
        }

        function getFreezeProgressDays() {
            const val = parseInt(localStorage.getItem(STORAGE_KEYS.freezeProgressDays) || '0', 10);
            if (isNaN(val) || val < 0) return 0;
            return Math.min(FREEZE_DAYS_PER_CHARGE - 1, val);
        }

        function setFreezeProgressDays(val) {
            const clamped = Math.max(0, Math.min(FREEZE_DAYS_PER_CHARGE - 1, parseInt(val, 10) || 0));
            localStorage.setItem(STORAGE_KEYS.freezeProgressDays, String(clamped));
            return clamped;
        }

        function getStreakHistoryMap() {
            try {
                const raw = localStorage.getItem(STORAGE_KEYS.streakHistoryMap);
                const parsed = raw ? JSON.parse(raw) : {};
                return (parsed && typeof parsed === 'object') ? parsed : {};
            } catch (e) {
                return {};
            }
        }

        function saveStreakHistoryMap(mapObj) {
            try {
                localStorage.setItem(STORAGE_KEYS.streakHistoryMap, JSON.stringify(mapObj));
            } catch (e) {}
        }

        function markCalendarDayStatus(dateKey, status) {
            if (!dateKey || !status) return;
            const map = getStreakHistoryMap();
            map[dateKey] = status; // 'lit' | 'freeze'
            saveStreakHistoryMap(map);
        }

        function clearCalendarRange(startMsInclusive, endMsInclusive) {
            if (isNaN(startMsInclusive) || isNaN(endMsInclusive) || endMsInclusive < startMsInclusive) return;
            const map = getStreakHistoryMap();
            let changed = false;
            Object.keys(map).forEach((k) => {
                const ms = dateKeyToUtcMs(k);
                if (!isNaN(ms) && ms >= startMsInclusive && ms <= endMsInclusive) {
                    delete map[k];
                    changed = true;
                }
            });
            if (changed) saveStreakHistoryMap(map);
        }

        function advanceFreezeChargeByOneDay() {
            let freezes = getFreezeCount();
            let prog = getFreezeProgressDays() + 1;
            while (prog >= FREEZE_DAYS_PER_CHARGE) {
                prog -= FREEZE_DAYS_PER_CHARGE;
                if (freezes < FREEZE_MAX_CAPACITY) {
                    freezes += 1;
                }
            }
            setFreezeCount(freezes);
            setFreezeProgressDays(prog);
        }

        function dateKeyToUtcMs(dateStr) {
            const parts = String(dateStr || '').split('-');
            if (parts.length !== 3) return NaN;
            return Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        }

        function utcMsToDateKey(ms) {
            const d = new Date(ms);
            const y = d.getUTCFullYear();
            const m = String(d.getUTCMonth() + 1).padStart(2, '0');
            const day = String(d.getUTCDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        }

        // Aggiorna la streak mantenendo le regole esistenti:
        // - Serve almeno 1 azione oggi (pensiero o risposta Daily Spark) da Emma e da Andrea
        // - Se si salta uno o più giorni, i Freeze (max 2, 1 ogni 5 giorni) salvano la streak automaticamente
        // - Se i Freeze non bastano, la streak si azzera e riparte da 1 quando entrambi completano oggi
        function evaluateStreakIntegrity(triggerIgniteAnimation = false) {
            const today = getDateKeyOffset(0);
            const yesterday = getDateKeyOffset(-1);

            const emmaDoneToday = hasUserDoneAnyStreakActionToday('Emma');
            const andreaDoneToday = hasUserDoneAnyStreakActionToday('Andrea');
            const bothDoneToday = emmaDoneToday && andreaDoneToday;

            let freezes = getFreezeCount();
            let lastLitDate = localStorage.getItem(STORAGE_KEYS.streakLastLitDate) || '';
            let count = parseInt(localStorage.getItem(STORAGE_KEYS.streakCount) || '0', 10);
            if (isNaN(count) || count < 0) count = 0;

            const todayMs = dateKeyToUtcMs(today);
            const yesterdayMs = dateKeyToUtcMs(yesterday);

            // Se esiste una streak precedente e c'è un buco di giorni fino a ieri, applichiamo i Freeze disponibili
            if (count > 0 && lastLitDate) {
                const lastLitMs = dateKeyToUtcMs(lastLitDate);
                if (!isNaN(lastLitMs) && !isNaN(todayMs) && lastLitMs < yesterdayMs) {
                    const firstMissedMs = lastLitMs + 86400000;
                    const totalMissedDays = Math.floor((yesterdayMs - firstMissedMs) / 86400000) + 1;
                    let usedFreezes = 0;
                    let brokenAtStep = -1;

                    for (let step = 0; step < totalMissedDays; step++) {
                        const missMs = firstMissedMs + step * 86400000;
                        const missKey = utcMsToDateKey(missMs);
                        if (freezes > 0) {
                            freezes -= 1;
                            usedFreezes += 1;
                            markCalendarDayStatus(missKey, 'freeze');
                            lastLitDate = missKey;
                        } else {
                            brokenAtStep = step;
                            break;
                        }
                    }

                    if (usedFreezes > 0) {
                        setFreezeCount(freezes);
                        localStorage.setItem(STORAGE_KEYS.streakLastLitDate, lastLitDate);
                    }

                    if (brokenAtStep !== -1) {
                        const brokenFromMs = firstMissedMs + brokenAtStep * 86400000;
                        clearCalendarRange(brokenFromMs, yesterdayMs);
                        count = 0;
                        setFreezeProgressDays(0);
                        localStorage.setItem(STORAGE_KEYS.streakCount, '0');
                        localStorage.setItem(STORAGE_KEYS.streakActive, 'false');
                    }
                }
            }

            // Controllo finale di sicurezza se l'ultima data utile è più vecchia di ieri
            if (count > 0 && lastLitDate && lastLitDate !== today && lastLitDate !== yesterday) {
                const lastLitMs = dateKeyToUtcMs(lastLitDate);
                if (!isNaN(lastLitMs) && !isNaN(todayMs)) {
                    const daysDiff = Math.floor((todayMs - lastLitMs) / 86400000);
                    if (daysDiff > 1) {
                        clearCalendarRange(lastLitMs + 86400000, yesterdayMs);
                        count = 0;
                        setFreezeProgressDays(0);
                        localStorage.setItem(STORAGE_KEYS.streakCount, '0');
                        localStorage.setItem(STORAGE_KEYS.streakActive, 'false');
                    }
                }
            }

            // Aggiornamento della streak quando entrambi completano almeno un'azione oggi
            if (bothDoneToday) {
                if (lastLitDate !== today) {
                    count = (lastLitDate === yesterday) ? Math.max(1, count + 1) : 1;
                    localStorage.setItem(STORAGE_KEYS.streakCount, String(count));
                    localStorage.setItem(STORAGE_KEYS.streakLastLitDate, today);
                    localStorage.setItem(STORAGE_KEYS.streakActive, 'true');
                    markCalendarDayStatus(today, 'lit');
                    advanceFreezeChargeByOneDay();

                    if (triggerIgniteAnimation) {
                        streakBtn.classList.remove('is-igniting');
                        void streakBtn.offsetWidth;
                        streakBtn.classList.add('is-igniting');
                        softVibrate(35);
                    }
                } else {
                    if (count < 1) {
                        count = 1;
                        localStorage.setItem(STORAGE_KEYS.streakCount, '1');
                    }
                    localStorage.setItem(STORAGE_KEYS.streakActive, 'true');
                    markCalendarDayStatus(today, 'lit');
                }
            }

            localStorage.setItem(STORAGE_KEYS.freezeLastProcessedDate, today);

            const currentLastLit = localStorage.getItem(STORAGE_KEYS.streakLastLitDate) || '';
            const isLitToday = (currentLastLit === today) && bothDoneToday;
            const isCarriedFromYesterday = (currentLastLit === yesterday) && count > 0;
            const showLit = isLitToday || isCarriedFromYesterday;

            streakCountValue.textContent = String(showLit ? count : 0);
            streakBtn.classList.toggle('is-lit', showLit);

            if (streakSlancioModal && streakSlancioModal.classList.contains('is-open')) {
                renderSlancioModal();
            }
        }

        const ITALIAN_MONTHS = [
            'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
            'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'
        ];

        function renderSlancioModal() {
            const count = parseInt(localStorage.getItem(STORAGE_KEYS.streakCount) || '0', 10) || 0;
            const freezes = getFreezeCount();
            const prog = getFreezeProgressDays();
            const remainingForNext = FREEZE_DAYS_PER_CHARGE - prog;

            if (slancioDaysBig) slancioDaysBig.textContent = String(count);
            if (slancioDaysLabel) {
                slancioDaysLabel.textContent = count === 1 ? 'giorno di slancio!' : 'giorni di slancio!';
            }

            if (freezeSlot1) {
                freezeSlot1.classList.toggle('is-charged', freezes >= 1);
                freezeSlot1.textContent = freezes >= 1 ? '❄️ Freeze 1 pronto' : 'Freeze 1';
            }
            if (freezeSlot2) {
                freezeSlot2.classList.toggle('is-charged', freezes >= 2);
                freezeSlot2.textContent = freezes >= 2 ? '❄️ Freeze 2 pronto' : 'Freeze 2';
            }

            if (slancioFreezeDesc) {
                if (freezes >= FREEZE_MAX_CAPACITY) {
                    slancioFreezeDesc.textContent = 'Hai raggiunto il massimo di 2 Freeze accumulabili. Salvano automaticamente la streak se salti un giorno.';
                } else {
                    slancioFreezeDesc.textContent = `Mancano ${remainingForNext} ${remainingForNext === 1 ? 'giorno' : 'giorni'} di slancio per generare un nuovo Freeze (max 2).`;
                }
            }

            if (slancioFreezeProgressFill) {
                const pct = freezes >= FREEZE_MAX_CAPACITY
                    ? 100
                    : Math.round((prog / FREEZE_DAYS_PER_CHARGE) * 100);
                slancioFreezeProgressFill.style.width = `${pct}%`;
            }

            renderSlancioCalendarMonth(slancioViewYear, slancioViewMonth);
        }

        // Each calendar row is a Monday–Sunday week. Only seven real lit
        // days make a perfect week; a freeze keeps the streak but not perfection.
        function buildSlancioCalendarCells(year, month, historyMap, todayKey) {
            const dayMs = 86400000;
            const first = Date.UTC(year, month, 1);
            const startWeekday = (new Date(first).getUTCDay() + 6) % 7;
            const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
            const statusAt = ms => {
                const key = utcMsToDateKey(ms);
                return key <= todayKey && ['lit', 'freeze'].includes(historyMap[key]) ? historyMap[key] : '';
            };
            const activeAt = ms => Boolean(statusAt(ms));
            const perfectWeek = ms => Array.from({length: 7}, (_, i) => statusAt(ms + i * dayMs)).every(status => status === 'lit');
            const cells = Array.from({length: startWeekday}, () => null);
            for (let day = 1; day <= daysInMonth; day++) {
                const ms = first + (day - 1) * dayMs;
                const column = (startWeekday + day - 1) % 7;
                const key = utcMsToDateKey(ms), status = statusAt(ms);
                const active = Boolean(status), previous = activeAt(ms - dayMs), next = activeAt(ms + dayMs);
                cells.push({
                    day, key, status, today: key === todayKey, future: key > todayKey,
                    perfect: active && perfectWeek(ms - column * dayMs),
                    start: active && (column === 0 || day === 1 || !previous),
                    end: active && (column === 6 || day === daysInMonth || !next),
                    terminal: active && !next
                });
            }
            return cells;
        }

        function renderSlancioCalendarMonth(year, month) {
            if (!slancioCalGrid || !slancioCalMonthLabel) return;
            slancioCalMonthLabel.textContent = `${ITALIAN_MONTHS[month]} ${year}`;
            const cells = buildSlancioCalendarCells(year, month, getStreakHistoryMap(), getDateKeyOffset(0));
            slancioCalGrid.innerHTML = cells.map(cell => {
                if (!cell) return '<div class="slancio-day-cell is-empty" aria-hidden="true"></div>';
                const {day, key, status, today, future, perfect, start, end, terminal} = cell;
                const classes = ['slancio-day-cell'];
                if (status === 'lit') classes.push('is-lit-day');
                if (status === 'freeze') classes.push('is-freeze-day');
                if (today) classes.push('is-today-mark');
                if (future) classes.push('is-future-day');
                if (status) classes.push('is-streak-run');
                if (perfect) classes.push('is-perfect-week');
                if (start) classes.push('is-run-start');
                if (end) classes.push('is-run-end');
                if (terminal) classes.push('is-run-terminal');
                const label = `${day} ${ITALIAN_MONTHS[month]}: ${status === 'freeze' ? 'Slancio protetto dal Freeze' : status === 'lit' ? (perfect ? 'Slancio, settimana perfetta' : 'Slancio completato') : today ? 'Oggi, da completare' : future ? 'Giorno futuro' : 'Nessuno slancio'}`;
                return `<div class="${classes.join(' ')}" data-date="${key}" aria-label="${label}"><span class="slancio-day-num">${day}</span>${status === 'freeze' ? '<span class="slancio-freeze-mark" aria-hidden="true">❄</span>' : ''}</div>`;
            }).join('');
        }

        function openStreakSlancioModal() {
            if (!streakSlancioModal) return;
            const now = new Date();
            slancioViewYear = now.getFullYear();
            slancioViewMonth = now.getMonth();
            evaluateStreakIntegrity(false);
            renderSlancioModal();
            streakSlancioModal.classList.add('is-open');
            softVibrate(14);
        }

        function closeStreakSlancioModal() {
            if (!streakSlancioModal) return;
            streakSlancioModal.classList.remove('is-open');
            softVibrate(10);
        }

        if (streakBtn) {
            streakBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openStreakSlancioModal();
            });
        }
        if (closeSlancioModalBtn) {
            closeSlancioModalBtn.addEventListener('click', closeStreakSlancioModal);
        }
        if (streakSlancioModal) {
            streakSlancioModal.addEventListener('click', (e) => {
                if (e.target === streakSlancioModal) closeStreakSlancioModal();
            });
        }
        if (slancioPrevMonthBtn) {
            slancioPrevMonthBtn.addEventListener('click', () => {
                slancioViewMonth -= 1;
                if (slancioViewMonth < 0) {
                    slancioViewMonth = 11;
                    slancioViewYear -= 1;
                }
                renderSlancioCalendarMonth(slancioViewYear, slancioViewMonth);
                softVibrate(10);
            });
        }
        if (slancioNextMonthBtn) {
            slancioNextMonthBtn.addEventListener('click', () => {
                slancioViewMonth += 1;
                if (slancioViewMonth > 11) {
                    slancioViewMonth = 0;
                    slancioViewYear += 1;
                }
                renderSlancioCalendarMonth(slancioViewYear, slancioViewMonth);
                softVibrate(10);
            });
        }

        function scheduleMidnightStreakCheck() {
            const now = new Date();
            const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
            const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());
            setTimeout(() => {
                renderThoughtsAndVisibility();
                renderDailySparkCard();
                if (sparkChatModal.classList.contains('is-open')) {
                    renderSparkChatMessages();
                }
                evaluateStreakIntegrity(false);
                scheduleMidnightStreakCheck();
            }, msUntilMidnight);
        }

        function renderThoughtsAndVisibility() {
            if (!hasLoggedUser) {
                coupleHeroGrid.classList.add('is-hidden-grid');
                renderDailySparkCard();
                return;
            }
            coupleHeroGrid.classList.remove('is-hidden-grid');

            const emmaThought = getActiveTodayThought('Emma');
            const andreaThought = getActiveTodayThought('Andrea');

            renderSingleThoughtBubble(
                'Emma',
                emmaThought,
                thoughtTextEmma,
                thoughtReactionsEmma,
                thoughtMoreEmma,
                currentUser === 'Emma' ? 'Scrivi pensiero...' : 'Nessun pensiero'
            );

            renderSingleThoughtBubble(
                'Andrea',
                andreaThought,
                thoughtTextAndrea,
                thoughtReactionsAndrea,
                thoughtMoreAndrea,
                currentUser === 'Andrea' ? 'Scrivi pensiero...' : 'Nessun pensiero'
            );

            thoughtBubbleEmma.classList.toggle('is-editable', currentUser === 'Emma');
            thoughtBubbleAndrea.classList.toggle('is-editable', currentUser === 'Andrea');
            renderDailySparkCard();
        }

        function openThoughtEditor() {
            if (!hasLoggedUser) return;
            thoughtTextInput.value = getActiveTodayThought(currentUser);
            thoughtEditorPopover.classList.add('is-open');
            setTimeout(() => thoughtTextInput.focus(), 60);
            softVibrate(12);
        }

        thoughtBubbleEmma.addEventListener('click', (e) => {
            if (e.target === thoughtMoreEmma) return;
            e.stopPropagation();
            const fullEmma = getActiveTodayThought('Emma');
            if (currentUser === 'Emma') {
                if (fullEmma) {
                    openFullThoughtModal('Emma', fullEmma);
                } else {
                    openThoughtEditor();
                }
            } else {
                openFullThoughtModal('Emma', fullEmma);
            }
        });

        thoughtBubbleAndrea.addEventListener('click', (e) => {
            if (e.target === thoughtMoreAndrea) return;
            e.stopPropagation();
            const fullAndrea = getActiveTodayThought('Andrea');
            if (currentUser === 'Andrea') {
                if (fullAndrea) {
                    openFullThoughtModal('Andrea', fullAndrea);
                } else {
                    openThoughtEditor();
                }
            } else {
                openFullThoughtModal('Andrea', fullAndrea);
            }
        });

        function saveUserThought() {
            if (!hasLoggedUser) return;
            const cleanText = thoughtTextInput.value.trim();
            const today = getDateKeyOffset(0);

            if (cleanText.length > 0) {
                localStorage.setItem(STORAGE_KEYS.thoughtTextPrefix + currentUser, cleanText);
                localStorage.setItem(STORAGE_KEYS.thoughtDatePrefix + currentUser, today);
                saveThoughtToCloud(currentUser, cleanText, today, true);
            } else {
                localStorage.removeItem(STORAGE_KEYS.thoughtTextPrefix + currentUser);
                localStorage.removeItem(STORAGE_KEYS.thoughtDatePrefix + currentUser);
                saveThoughtToCloud(currentUser, '', '');
            }

            thoughtEditorPopover.classList.remove('is-open');
            renderThoughtsAndVisibility();
            evaluateStreakIntegrity(true);
            softVibrate(18);
        }

        saveThoughtBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            saveUserThought();
        });

        thoughtTextInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                saveUserThought();
            }
        });

        // =====================================================================
        // SEZIONE NOTE & PROMEMORIA + PAGINA ARCHIVIO NOTE SALVATE
        // =====================================================================
        const notesSparkSection = document.getElementById('notesSparkSection');
        const quickNoteInput = document.getElementById('quickNoteInput');
        const saveQuickNoteBtn = document.getElementById('saveQuickNoteBtn');
        const quickNoteFeedback = document.getElementById('quickNoteFeedback');
        const openNotesArchiveBtn = document.getElementById('openNotesArchiveBtn');
        const notesCountBadge = document.getElementById('notesCountBadge');

        const notesArchiveModal = document.getElementById('notesArchiveModal');
        const closeNotesArchiveBtn = document.getElementById('closeNotesArchiveBtn');
        const notesArchiveTotalPill = document.getElementById('notesArchiveTotalPill');
        const notesArchiveList = document.getElementById('notesArchiveList');
        const notesArchiveForm = document.getElementById('notesArchiveForm');
        const notesArchiveInput = document.getElementById('notesArchiveInput');

        let noteFeedbackResetTimer = null;

        function getSavedNotes() {
            try {
                const raw = localStorage.getItem(STORAGE_KEYS.savedNotesList);
                const parsed = raw ? JSON.parse(raw) : [];
                return Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                return [];
            }
        }

        function setSavedNotes(notesArr) {
            try {
                localStorage.setItem(STORAGE_KEYS.savedNotesList, JSON.stringify(notesArr));
            } catch (e) {}
        }

        function formatNoteDateLabel(ts) {
            const d = new Date(ts || Date.now());
            const dd = String(d.getDate()).padStart(2, '0');
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const hh = String(d.getHours()).padStart(2, '0');
            const min = String(d.getMinutes()).padStart(2, '0');
            return `${dd}/${mm} · ${hh}:${min}`;
        }

        function renderNotesSection() {
            if (!notesSparkSection) return;
            if (!hasLoggedUser) {
                notesSparkSection.classList.add('is-hidden-notes');
                return;
            }
            notesSparkSection.classList.remove('is-hidden-notes');

            const notes = getSavedNotes();
            if (notesCountBadge) {
                notesCountBadge.textContent = String(notes.length);
            }
            if (notesArchiveTotalPill) {
                notesArchiveTotalPill.textContent = `${notes.length} ${notes.length === 1 ? 'salvata' : 'salvate'}`;
            }
        }

        function renderNotesArchiveList() {
            if (!notesArchiveList) return;
            const notes = getSavedNotes();
            renderNotesSection();

            if (notes.length === 0) {
                notesArchiveList.innerHTML = `
                    <div class="spark-empty-state">
                        Nessuna nota salvata ancora. Appuntate qui film da vedere, posti in cui andare o cose da dirvi!
                    </div>
                `;
                return;
            }

            notesArchiveList.innerHTML = notes.map((n) => {
                const doneClass = n.done ? 'is-done' : '';
                const toggleLabel = n.done ? 'Riapri' : 'Fatto';
                return `
                    <article class="saved-note-item ${doneClass}" data-note-id="${escapeHtmlText(n.id)}">
                        <div class="saved-note-top">
                            <span class="saved-note-author-pill">♥ ${escapeHtmlText(n.author || 'Noi')}</span>
                            <div class="saved-note-actions">
                                <button type="button" class="saved-note-mini-btn" data-note-action="toggle">${toggleLabel}</button>
                                <button type="button" class="saved-note-mini-btn" data-note-action="delete" aria-label="Elimina nota">✕</button>
                            </div>
                        </div>
                        <div class="saved-note-text">${escapeHtmlText(n.text)}</div>
                        <span class="saved-note-date">${escapeHtmlText(formatNoteDateLabel(n.createdAt))}</span>
                    </article>
                `;
            }).join('');
        }

        function addNewSavedNote(rawText) {
            if (!hasLoggedUser) return false;
            const clean = String(rawText || '').trim();
            if (!clean) return false;

            const notes = getSavedNotes();
            notes.unshift({
                id: 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                author: currentUser,
                text: clean,
                done: false,
                createdAt: Date.now()
            });
            pendingNoteNotifications.add(notes[0].id);
            setSavedNotes(notes);
            
            renderNotesSection();
            if (notesArchiveModal && notesArchiveModal.classList.contains('is-open')) {
                renderNotesArchiveList();
            }
            return true;
        }

        if (saveQuickNoteBtn && quickNoteInput) {
            saveQuickNoteBtn.addEventListener('click', () => {
                if (!addNewSavedNote(quickNoteInput.value)) {
                    quickNoteInput.focus();
                    return;
                }
                quickNoteInput.value = '';
                if (quickNoteFeedback) {
                    quickNoteFeedback.textContent = 'Nota salvata nell’archivio!';
                    clearTimeout(noteFeedbackResetTimer);
                    noteFeedbackResetTimer = setTimeout(() => {
                        quickNoteFeedback.textContent = 'Salva per non dimenticarlo';
                    }, 2200);
                }
                softVibrate(18);
            });
        }

        function openNotesArchiveModal() {
            if (!hasLoggedUser || !notesArchiveModal) return;
            renderNotesArchiveList();
            notesArchiveModal.classList.add('is-open');
            softVibrate(14);
        }

        function closeNotesArchiveModal() {
            if (!notesArchiveModal) return;
            notesArchiveModal.classList.remove('is-open');
            softVibrate(10);
        }

        if (openNotesArchiveBtn) {
            openNotesArchiveBtn.addEventListener('click', openNotesArchiveModal);
        }
        if (closeNotesArchiveBtn) {
            closeNotesArchiveBtn.addEventListener('click', closeNotesArchiveModal);
        }
        if (notesArchiveModal) {
            notesArchiveModal.addEventListener('click', (e) => {
                if (e.target === notesArchiveModal) closeNotesArchiveModal();
            });
        }

        if (notesArchiveForm && notesArchiveInput) {
            notesArchiveForm.addEventListener('submit', (e) => {
                e.preventDefault();
                if (!addNewSavedNote(notesArchiveInput.value)) return;
                notesArchiveInput.value = '';
                softVibrate(16);
            });
        }

        if (notesArchiveList) {
            notesArchiveList.addEventListener('click', (e) => {
                const actionBtn = e.target.closest('[data-note-action]');
                if (!actionBtn) return;
                const itemEl = actionBtn.closest('[data-note-id]');
                if (!itemEl) return;

                const noteId = itemEl.getAttribute('data-note-id');
                const action = actionBtn.getAttribute('data-note-action');
                const notes = getSavedNotes();
                const idx = notes.findIndex((n) => n && n.id === noteId);
                if (idx === -1) return;

                if (action === 'toggle') {
                    notes[idx].done = !notes[idx].done;
                    setSavedNotes(notes);
                } else if (action === 'delete') {
                    const trash = readList(TRASH_NOTES_KEY);
                    trash.unshift({...notes[idx], deletedAt: Date.now()});
                    localStorage.setItem(TRASH_NOTES_KEY, JSON.stringify(trash.slice(0, 100)));
                    notes.splice(idx, 1);
                    setSavedNotes(notes);
                    
                }

                renderNotesArchiveList();
                softVibrate(12);
            });
        }

        // =====================================================================
        // SEZIONE WIDGETS NELLA HOME + PERMESSI IMPOSTAZIONI + CUSTOMIZE
        // =====================================================================
        const widgetsHomeSection = document.getElementById('widgetsHomeSection');
        const widgetsPermissionBar = document.getElementById('widgetsPermissionBar');
        const widgetsPermissionSub = document.getElementById('widgetsPermissionSub');
        const enableWidgetsPermissionsBtn = document.getElementById('enableWidgetsPermissionsBtn');

        const openWidgetsCustomizeBtn = document.getElementById('openWidgetsCustomizeBtn');
        const widgetCustomizeModal = document.getElementById('widgetCustomizeModal');
        const closeWidgetCustomizeBtn = document.getElementById('closeWidgetCustomizeBtn');
        const doneWidgetCustomizeBtn = document.getElementById('doneWidgetCustomizeBtn');

        const widgetCardDaysItem = document.getElementById('widgetCardDaysItem');
        const widgetCardDistanceItem = document.getElementById('widgetCardDistanceItem');
        const widgetCardCanvasItem = document.getElementById('widgetCardCanvasItem');

        const widgetDaysBgImg = document.getElementById('widgetDaysBgImg');
        const widgetDaysImgEmma = document.getElementById('widgetDaysImgEmma');
        const widgetDaysImgAndrea = document.getElementById('widgetDaysImgAndrea');
        const widgetDaysInitEmma = document.getElementById('widgetDaysInitEmma');
        const widgetDaysInitAndrea = document.getElementById('widgetDaysInitAndrea');
        const widgetDaysNumberText = document.getElementById('widgetDaysNumberText');

        const widgetDistancePill = document.getElementById('widgetDistancePill');
        const widgetDistImgEmma = document.getElementById('widgetDistImgEmma');
        const widgetDistImgAndrea = document.getElementById('widgetDistImgAndrea');
        const widgetDistInitEmma = document.getElementById('widgetDistInitEmma');
        const widgetDistInitAndrea = document.getElementById('widgetDistInitAndrea');

        const widgetCanvasPreview = document.getElementById('widgetCanvasPreview');
        const widgetDoodleModal = document.getElementById('widgetDoodleModal');
        const closeWidgetDoodleBtn = document.getElementById('closeWidgetDoodleBtn');
        const widgetDoodleBoard = document.getElementById('widgetDoodleBoard');
        const clearWidgetDoodleBtn = document.getElementById('clearWidgetDoodleBtn');
        const saveWidgetDoodleBtn = document.getElementById('saveWidgetDoodleBtn');

        const settingLocationStatus = document.getElementById('settingLocationStatus');
        const settingToggleLocationBtn = document.getElementById('settingToggleLocationBtn');
        const settingNotifStatus = document.getElementById('settingNotifStatus');
        const settingToggleNotifBtn = document.getElementById('settingToggleNotifBtn');

        let locationWatchId = null;
        let locationWatchUser = null;
        let locationRefreshTimer = null;
        let locationBurstTimer = null;
        let locationGeneration = 0;
        let locationPromptPending = false;
        let locationPageActive = true;
        let locationPermissionStatus = null;
        const LOCATION_REFRESH_MS = 60 * 1000;
        const LOCATION_RETRY_MS = 90 * 1000;
        const LOCATION_BURST_MS = 20 * 1000;

        function computeHaversineKm(lat1, lon1, lat2, lon2) {
            const toRad = (deg) => (deg * Math.PI) / 180;
            const R = 6371;
            const dLat = toRad(lat2 - lat1);
            const dLon = toRad(lon2 - lon1);
            const a =
                Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            return R * c;
        }

        function formatLiveDistanceText(km) {
            if (!isFinite(km) || km < 0) return 'In attesa...';
            if (km < 0.05) return 'Insieme ora ♥';
            if (km < 1) return `${Math.round(km * 1000)} m di distanza`;
            if (km < 10) return `${km.toFixed(1)} km di distanza`;
            return `${Math.round(km)} km di distanza`;
        }

        // Accettiamo solo fix GPS recenti e con un margine d'errore contenuto.
        const MAX_ACCEPTED_LOCATION_ACCURACY_METERS = 75;
        const MAX_LOCATION_AGE_MS = 5 * 60 * 1000;

        function getSavedUserCoords(userName) {
            try {
                const raw = localStorage.getItem(STORAGE_KEYS.widgetLocationPrefix + userName);
                const parsed = raw ? JSON.parse(raw) : null;
                if (!parsed || typeof parsed.lat !== 'number' || typeof parsed.lng !== 'number' ||
                    typeof parsed.accuracy !== 'number' || typeof parsed.updatedAt !== 'number') return null;
                if (!Number.isFinite(parsed.lat) || !Number.isFinite(parsed.lng) ||
                    parsed.lat < -90 || parsed.lat > 90 || parsed.lng < -180 || parsed.lng > 180) return null;
                const age = Date.now() - parsed.updatedAt;
                if (!Number.isFinite(age) || age < 0 || age > MAX_LOCATION_AGE_MS) return null;
                if (!Number.isFinite(parsed.accuracy) || parsed.accuracy <= 0 ||
                    parsed.accuracy > MAX_ACCEPTED_LOCATION_ACCURACY_METERS) return null;
                return parsed;
            } catch (e) { return null; }
        }

        function saveUserCoords(userName, position) {
            try {
                const { latitude: lat, longitude: lng, accuracy } = position.coords;
                if (!Number.isFinite(lat) || !Number.isFinite(lng) ||
                    lat < -90 || lat > 90 || lng < -180 || lng > 180 ||
                    !Number.isFinite(accuracy) || accuracy > MAX_ACCEPTED_LOCATION_ACCURACY_METERS) {
                    return false;
                }
                const previous = getSavedUserCoords(userName);
                // Non sostituire una posizione recente e più precisa con una stima GPS peggiore.
                if (previous && previous.updatedAt && Date.now() - previous.updatedAt < 2 * 60 * 1000 &&
                    typeof previous.accuracy === 'number' && previous.accuracy < accuracy) return false;
                localStorage.setItem(
                    STORAGE_KEYS.widgetLocationPrefix + userName,
                    JSON.stringify({ lat, lng, accuracy, updatedAt: Date.now() })
                );
                return true;
            } catch (e) { return false; }
        }

        function updateLiveDistanceWidgetUi() {
            const pill = document.getElementById('widgetDistancePill');
            if (!pill) return;
            const posEmma = getSavedUserCoords('Emma');
            const posAndrea = getSavedUserCoords('Andrea');

            if (posEmma && posAndrea) {
                const km = computeHaversineKm(posEmma.lat, posEmma.lng, posAndrea.lat, posAndrea.lng);
                pill.textContent = formatLiveDistanceText(km);
                pill.style.display = 'inline-block';
            } else {
                pill.textContent = '';
                pill.style.display = 'none';
            }
        }

        function handleLocationPosition(position, userName = currentUser) {
            localStorage.setItem(STORAGE_KEYS.widgetLocationPerm, 'granted');
            if (!hasLoggedUser || !userName || userName !== currentUser) return false;
            const saved = saveUserCoords(userName, position);
            updateLiveDistanceWidgetUi();
            if (!saved) {
                const subEl = document.getElementById('widgetsPermissionSub');
                if (subEl) subEl.textContent = 'Precisione GPS ancora insufficiente (serve un errore massimo di 75 m). Sto aspettando un rilevamento migliore: tieni attiva la Posizione e, se possibile, avvicinati a una finestra.';
            }
            return saved;
        }

        // Il browser considera visibili anche iframe nascosti via CSS: controlliamo
        // esplicitamente il pannello Home, oltre alla visibilità della scheda.
        function mayTrackLocation(requirePermission = true) {
            if (!navigator.geolocation || !hasLoggedUser || !currentUser ||
                !locationPageActive || document.hidden || navigator.onLine === false) return false;
            if (window.LoveAuth && window.LoveAuth.role !== currentUser) return false;
            try {
                const frame = window.frameElement;
                if (frame && frame.classList.contains('emma-frame') &&
                    !frame.classList.contains('active')) return false;
            } catch (e) { return false; }
            return !requirePermission || localStorage.getItem(STORAGE_KEYS.widgetLocationPerm) === 'granted';
        }

        function stopLocationWatcher() {
            locationGeneration++;
            clearTimeout(locationBurstTimer);
            clearTimeout(locationRefreshTimer);
            locationBurstTimer = locationRefreshTimer = null;
            locationPromptPending = false;
            if (locationWatchId !== null) {
                try { navigator.geolocation.clearWatch(locationWatchId); } catch (e) {}
            }
            locationWatchId = locationWatchUser = null;
        }

        function scheduleLocationRefresh(delay) {
            if (!mayTrackLocation()) return;
            clearTimeout(locationRefreshTimer);
            locationRefreshTimer = setTimeout(() => {
                locationRefreshTimer = null;
                ensureLocationWatcherStarted();
            }, Math.max(1000, delay));
        }

        function syncLocationLifecycle() {
            if (locationPromptPending && mayTrackLocation(false)) return;
            if (!mayTrackLocation()) stopLocationWatcher();
            else ensureLocationWatcherStarted();
            updateLiveDistanceWidgetUi();
        }

        function promptBrowserGeolocationNow(showBlockedHint = false) {
            return new Promise((resolve) => {
                if (!mayTrackLocation(false)) {
                    resolve(localStorage.getItem(STORAGE_KEYS.widgetLocationPerm) || 'prompt');
                    return;
                }
                stopLocationWatcher();
                locationPromptPending = true;
                const promptUser = currentUser, generation = locationGeneration;
                const isCurrent = () => generation === locationGeneration &&
                    currentUser === promptUser && mayTrackLocation(false);
                navigator.geolocation.getCurrentPosition(
                    (pos) => {
                        if (!isCurrent()) { resolve('prompt'); return; }
                        locationPromptPending = false;
                        handleLocationPosition(pos, promptUser);
                        ensureLocationWatcherStarted();
                        resolve('granted');
                    },
                    (err) => {
                        if (!isCurrent()) { resolve('prompt'); return; }
                        locationPromptPending = false;
                        const isDenied = err && err.code === 1;
                        if (isDenied) {
                            localStorage.setItem(STORAGE_KEYS.widgetLocationPerm, 'denied');
                            stopLocationWatcher();
                        } else if (localStorage.getItem(STORAGE_KEYS.widgetLocationPerm) === 'granted') {
                            scheduleLocationRefresh(LOCATION_RETRY_MS);
                        }
                        if (showBlockedHint) {
                            const subEl = document.getElementById('widgetsPermissionSub');
                            if (subEl) {
                                subEl.textContent = isDenied
                                    ? 'Posizione bloccata dal browser: consenti la Posizione dalle impostazioni del sito e riprova.'
                                    : 'Non riesco a ottenere una posizione precisa. Controlla GPS e connessione e riprova.';
                            }
                        }
                        updateLiveDistanceWidgetUi();
                        resolve(isDenied ? 'denied' : (localStorage.getItem(STORAGE_KEYS.widgetLocationPerm) || 'prompt'));
                    },
                    { enableHighAccuracy: true, timeout: 25000, maximumAge: 0 }
                );
            });
        }

        function ensureLocationWatcherStarted() {
            if (!mayTrackLocation()) { stopLocationWatcher(); return; }
            if (locationPromptPending || locationRefreshTimer !== null) return;
            if (locationWatchId !== null && locationWatchUser === currentUser) return;
            stopLocationWatcher();
            const savedCoords = getSavedUserCoords(currentUser);
            const age = savedCoords ? Date.now() - savedCoords.updatedAt : Infinity;
            if (age < LOCATION_REFRESH_MS) {
                scheduleLocationRefresh(LOCATION_REFRESH_MS - age);
                return;
            }
            const watchUser = currentUser, generation = locationGeneration;
            const isCurrent = () => generation === locationGeneration &&
                currentUser === watchUser && mayTrackLocation();
            const finish = (delay) => {
                stopLocationWatcher();
                updateLiveDistanceWidgetUi();
                if (delay) scheduleLocationRefresh(delay);
            };
            try {
                locationWatchUser = watchUser;
                locationWatchId = navigator.geolocation.watchPosition(
                    (pos) => {
                        if (!isCurrent()) return;
                        const saved = handleLocationPosition(pos, watchUser);
                        // Non serve GPS continuo: lo spegniamo appena otteniamo un
                        // fix sufficientemente preciso, anche se ne abbiamo uno migliore.
                        const accuracy = pos.coords.accuracy;
                        if (saved || (Number.isFinite(accuracy) && accuracy > 0 &&
                            accuracy <= MAX_ACCEPTED_LOCATION_ACCURACY_METERS && getSavedUserCoords(watchUser))) {
                            finish(LOCATION_REFRESH_MS);
                            syncWidgetPermissionsUi();
                        }
                    },
                    (err) => {
                        if (!isCurrent()) return;
                        if (err && err.code === 1) {
                            localStorage.setItem(STORAGE_KEYS.widgetLocationPerm, 'denied');
                            finish(0);
                            syncWidgetPermissionsUi();
                        } else finish(LOCATION_RETRY_MS);
                    },
                    { enableHighAccuracy: true, timeout: LOCATION_BURST_MS, maximumAge: 0 }
                );
                // watchPosition può continuare anche senza emettere un errore:
                // questo timer impone un limite reale alla ricerca GPS.
                locationBurstTimer = setTimeout(() => {
                    if (generation === locationGeneration) finish(LOCATION_RETRY_MS);
                }, LOCATION_BURST_MS);
            } catch (e) { finish(LOCATION_RETRY_MS); }
        }

        document.addEventListener('visibilitychange', syncLocationLifecycle);
        window.addEventListener('offline', syncLocationLifecycle);
        window.addEventListener('online', syncLocationLifecycle);
        window.addEventListener('pagehide', () => {
            locationPageActive = false;
            stopLocationWatcher();
        });
        window.addEventListener('pageshow', () => {
            locationPageActive = true;
            syncLocationLifecycle();
        });
        window.addEventListener('storage', (event) => {
            if (event.key === null || event.key === STORAGE_KEYS.widgetLocationPerm ||
                (window.LoveAuth && window.LoveAuth.role !== currentUser)) syncLocationLifecycle();
        });
        try {
            const frame = window.frameElement;
            if (frame && frame.classList.contains('emma-frame') && typeof MutationObserver !== 'undefined') {
                new MutationObserver(syncLocationLifecycle).observe(frame, {
                    attributes: true, attributeFilter: ['class']
                });
            }
        } catch (e) {}

        function notificationStateNow() { return window.EmmaNotifications?.state() || 'unsupported'; }
        async function promptBrowserNotificationsNow(showBlockedHint = false) {
            let status;
            try { status = await window.EmmaNotifications?.activate() || 'unsupported'; }
            catch(err) { status = notificationStateNow(); if(showBlockedHint) alert(err.message || 'Impossibile collegare le notifiche. Riprova.'); }
            localStorage.setItem(STORAGE_KEYS.widgetNotifPerm, status === 'active' ? 'granted' : status);
            await syncWidgetPermissionsUi();
            if(showBlockedHint && ['denied','unsupported'].includes(status)) alert(window.EmmaNotifications?.hint(status) || 'Notifiche non disponibili.');
            return status === 'active' ? 'granted' : status;
        }
        async function testEmmaNotification() {
            try { await window.EmmaNotifications?.test(); }
            catch(err) { alert(err.message || 'Non è stato possibile inviare la notifica di prova.'); }
            await syncWidgetPermissionsUi();
        }
        async function requestWidgetPermissionsFlow(fromSettings = false) {
            softVibrate(14);
            // Il permesso delle notifiche deve partire direttamente dal tocco.
            await promptBrowserNotificationsNow(true);
            const geoRes = await promptBrowserGeolocationNow(true);
            if (geoRes === 'granted') ensureLocationWatcherStarted();
            await syncWidgetPermissionsUi();
        }

        async function syncWidgetPermissionsUi() {
            if (navigator.permissions && navigator.permissions.query) {
                try {
                    const geoPerm = await navigator.permissions.query({ name: 'geolocation' });
                    localStorage.setItem(STORAGE_KEYS.widgetLocationPerm, geoPerm.state);
                    if (!locationPermissionStatus) {
                        locationPermissionStatus = geoPerm;
                        geoPerm.addEventListener?.('change', () => {
                            localStorage.setItem(STORAGE_KEYS.widgetLocationPerm, geoPerm.state);
                            syncLocationLifecycle();
                            syncWidgetPermissionsUi();
                        });
                    }
                } catch (e) {}
            }

            const locState = localStorage.getItem(STORAGE_KEYS.widgetLocationPerm) || 'prompt';
            if (locState !== 'granted') {
                // In fase di richiesta esplicita il permesso può essere ancora prompt.
                if (!locationPromptPending || locState === 'denied') stopLocationWatcher();
            } else if (!locationPromptPending) ensureLocationWatcherStarted();
            const notifBrowserState = notificationStateNow();
            const notifGranted = notifBrowserState === 'active';
            const storedNotif = notifGranted ? 'granted' : notifBrowserState;
            if(localStorage.getItem(STORAGE_KEYS.widgetNotifPerm)!==storedNotif) localStorage.setItem(STORAGE_KEYS.widgetNotifPerm,storedNotif);
            const locGranted = locState === 'granted';

            const locStatusEl = document.getElementById('settingLocationStatus');
            const locBtnEl = document.getElementById('settingToggleLocationBtn');
            if (locStatusEl && locBtnEl) {
                locStatusEl.textContent = locGranted
                    ? 'Attiva · Aggiornamento periodico'
                    : (locState === 'denied' ? 'Negata (tocca per riprovare)' : 'Non attiva');
                locBtnEl.textContent = locGranted ? 'Attiva ✓' : 'Abilita';
                locBtnEl.classList.toggle('is-enabled', locGranted);
            }

            const notifStatusEl = document.getElementById('settingNotifStatus');
            const notifBtnEl = document.getElementById('settingToggleNotifBtn');
            if (notifStatusEl && notifBtnEl) {
                notifStatusEl.textContent = window.EmmaNotifications?.label(notifBrowserState)||'Non disponibili';
                notifBtnEl.textContent = notifGranted ? 'Prova' : 'Abilita';
                notifBtnEl.classList.toggle('is-enabled', notifGranted);
            }

            const permBar = document.getElementById('widgetsPermissionBar');
            const permSub = document.getElementById('widgetsPermissionSub');
            if (permBar) {
                const bothGranted = locGranted && notifGranted;
                permBar.classList.toggle('is-hidden', bothGranted);
                if (!bothGranted && permSub) {
                    if (!notifGranted && ['denied','unsupported'].includes(notifBrowserState)) {
                        permSub.textContent = window.EmmaNotifications?.hint(notifBrowserState) || 'Notifiche non disponibili.';
                    } else if (!locGranted && !notifGranted) {
                        permSub.textContent = 'Attiva Posizione e Notifiche per far funzionare i widget.';
                    } else if (!locGranted) {
                        permSub.textContent = 'Attiva la Posizione per calcolare la distanza live.';
                    } else {
                        permSub.textContent = 'Attiva le Notifiche per aggiornamenti rapidi dei widget.';
                    }
                }
            }
        }

        

        function syncWidgetAvatars() {
            const photoEmma = localStorage.getItem(STORAGE_KEYS.profilePhotoPrefix + 'Emma');
            const photoAndrea = localStorage.getItem(STORAGE_KEYS.profilePhotoPrefix + 'Andrea');

            const applyPair = (imgEl, initEl, photo) => {
                if (!imgEl || !initEl) return;
                if (photo) {
                    imgEl.src = photo;
                    imgEl.classList.add('has-photo');
                    initEl.style.display = 'none';
                } else {
                    imgEl.removeAttribute('src');
                    imgEl.classList.remove('has-photo');
                    initEl.style.display = '';
                }
            };

            applyPair(widgetDaysImgEmma, widgetDaysInitEmma, photoEmma);
            applyPair(widgetDaysImgAndrea, widgetDaysInitAndrea, photoAndrea);
            applyPair(widgetDistImgEmma, widgetDistInitEmma, photoEmma);
            applyPair(widgetDistImgAndrea, widgetDistInitAndrea, photoAndrea);

            if (widgetDaysBgImg) {
                const bgSrc = photoEmma || photoAndrea || '';
                if (bgSrc) {
                    widgetDaysBgImg.src = bgSrc;
                    widgetDaysBgImg.style.display = 'block';
                } else {
                    widgetDaysBgImg.removeAttribute('src');
                    widgetDaysBgImg.style.display = 'none';
                }
            }
        }

        function drawDefaultWidgetHeart(canvasEl) {
            if (!canvasEl) return;
            const ctx = canvasEl.getContext('2d');
            if (!ctx) return;
            const w = canvasEl.width;
            const h = canvasEl.height;
            ctx.clearRect(0, 0, w, h);

            ctx.save();
            ctx.translate(w / 2, h / 2 + 6);
            ctx.strokeStyle = '#FF5C77';
            ctx.lineWidth = Math.max(8, w * 0.036);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            const scale = w / 260;
            ctx.beginPath();
            ctx.moveTo(0, -18 * scale);
            ctx.bezierCurveTo(-24 * scale, -56 * scale, -78 * scale, -44 * scale, -74 * scale, 2 * scale);
            ctx.bezierCurveTo(-70 * scale, 42 * scale, -22 * scale, 68 * scale, 0, 84 * scale);
            ctx.bezierCurveTo(22 * scale, 68 * scale, 70 * scale, 42 * scale, 74 * scale, 2 * scale);
            ctx.bezierCurveTo(78 * scale, -44 * scale, 24 * scale, -56 * scale, 0, -18 * scale);
            ctx.stroke();
            ctx.restore();
        }

        function renderWidgetCanvasPreview() {
            if (!widgetCanvasPreview) return;
            const savedDataUrl = localStorage.getItem(STORAGE_KEYS.widgetCanvasData);
            if (!savedDataUrl) {
                drawDefaultWidgetHeart(widgetCanvasPreview);
                return;
            }
            const img = new Image();
            img.onload = () => {
                const ctx = widgetCanvasPreview.getContext('2d');
                if (!ctx) return;
                ctx.clearRect(0, 0, widgetCanvasPreview.width, widgetCanvasPreview.height);
                ctx.drawImage(img, 0, 0, widgetCanvasPreview.width, widgetCanvasPreview.height);
            };
            img.onerror = () => drawDefaultWidgetHeart(widgetCanvasPreview);
            img.src = savedDataUrl;
        }

        function renderWidgetsSection() {
            if (!widgetsHomeSection) return;
            if (!hasLoggedUser) {
                widgetsHomeSection.classList.add('is-hidden-widgets');
                return;
            }
            widgetsHomeSection.classList.remove('is-hidden-widgets');

            const daysVal = anniversaryDaysCount ? anniversaryDaysCount.textContent : '0';
            if (widgetDaysNumberText) {
                widgetDaysNumberText.textContent = `${daysVal} ${daysVal === '1' ? 'day' : 'days'}`;
            }

            syncWidgetAvatars();
            syncWidgetPermissionsUi();
            updateLiveDistanceWidgetUi();
            renderWidgetCanvasPreview();
        }

        // Customize Widget modal (vignetta grande pronta per il prossimo step)
        function openWidgetCustomizeModal() {
            if (!widgetCustomizeModal) return;
            widgetCustomizeModal.classList.add('is-open');
            softVibrate(14);
        }

        function closeWidgetCustomizeModal() {
            if (!widgetCustomizeModal) return;
            widgetCustomizeModal.classList.remove('is-open');
            softVibrate(10);
        }

        if (openWidgetsCustomizeBtn) {
            openWidgetsCustomizeBtn.addEventListener('click', openWidgetCustomizeModal);
        }
        if (closeWidgetCustomizeBtn) {
            closeWidgetCustomizeBtn.addEventListener('click', closeWidgetCustomizeModal);
        }
        if (doneWidgetCustomizeBtn) {
            doneWidgetCustomizeBtn.addEventListener('click', closeWidgetCustomizeModal);
        }
        if (widgetCustomizeModal) {
            widgetCustomizeModal.addEventListener('click', (e) => {
                if (e.target === widgetCustomizeModal) closeWidgetCustomizeModal();
            });
        }

        // Interazioni dirette sui 3 widget
        if (widgetCardDaysItem) {
            widgetCardDaysItem.addEventListener('click', () => {
                if (anniversaryPopover) {
                    anniversaryPopover.classList.add('is-open');
                    anniversaryBtn.setAttribute('aria-expanded', 'true');
                }
                softVibrate(12);
            });
        }

        if (widgetCardDistanceItem) {
            widgetCardDistanceItem.addEventListener('click', () => {
                requestWidgetPermissionsFlow(false);
            });
        }

        if (enableWidgetsPermissionsBtn) {
            enableWidgetsPermissionsBtn.addEventListener('click', () => {
                requestWidgetPermissionsFlow(false);
            });
        }



        // Lavagnetta Doodle professionale: tipi di pennello + colori standard + matita sfumature SV/Hue
        const DOODLE_STANDARD_COLORS = [
            '#EF4444', '#F97316', '#FACC15', '#84CC16', '#22C55E', '#14B8A6',
            '#06B6D4', '#3B82F6', '#6366F1', '#A855F7', '#EC4899', '#F9A8D4',
            '#92400E', '#D6A06B', '#000000', '#6B7280', '#D1D5DB', '#FFFFFF'
        ];

        let doodleBrushType = 'pen'; // 'pen' | 'marker' | 'highlighter' | 'eraser'
        let doodleActiveColor = '#FF5C77';
        let doodleRainbowMode = false;
        let doodleHsv = hexToHsv(doodleActiveColor);
        let isDoodleDrawing = false;
        let lastDoodlePt = null;
        let lastDoodleCurveMidpoint = null;

        const doodleSwatchCollapse = document.getElementById('doodleSwatchCollapse');
        const doodleStandardSwatches = document.getElementById('doodleStandardSwatches');
        const doodleGradientCollapse = document.getElementById('doodleGradientCollapse');
        const doodleGradientPanel = document.getElementById('doodleGradientPanel');
        const doodleBackToSwatchesBtn = document.getElementById('doodleBackToSwatchesBtn');
        const doodleSvArea = document.getElementById('doodleSvArea');
        const doodleSvThumb = document.getElementById('doodleSvThumb');
        const doodleHueTrack = document.getElementById('doodleHueTrack');
        const doodleHueThumb = document.getElementById('doodleHueThumb');
        const doodlePickerPreview = document.getElementById('doodlePickerPreview');
        const doodlePickerHex = document.getElementById('doodlePickerHex');
        const doodleHexEditor = bindPickerHex(doodlePickerHex, document.getElementById('doodlePickerHexError'), hex => {
            doodleHsv = hexToHsv(hex);
            if (doodleBrushType === 'eraser') setDoodleBrush('pen');
            syncDoodleGradientPickerUi();
        });

        function setDoodleGradientMode(openGradient) {
            const isOpen = Boolean(openGradient);
            if (!isOpen) doodleHexEditor.replace(doodleActiveColor);
            if (doodleSwatchCollapse) {
                doodleSwatchCollapse.classList.toggle('is-collapsed', isOpen);
            }
            if (doodleGradientCollapse) {
                doodleGradientCollapse.classList.toggle('is-open', isOpen);
            }
            renderDoodleSwatchGrid();
            if (isOpen) {
                requestAnimationFrame(() => {
                    syncDoodleGradientPickerUi();
                    setTimeout(syncDoodleGradientPickerUi, 200);
                });
            }
        }

        function renderDoodleSwatchGrid() {
            if (!doodleStandardSwatches) return;
            const isGradOpen = Boolean(doodleGradientCollapse && doodleGradientCollapse.classList.contains('is-open'));
            const tilesHtml = DOODLE_STANDARD_COLORS.map((hex) => {
                const selected = !isGradOpen && doodleActiveColor.toUpperCase() === hex.toUpperCase();
                return `<button type="button" class="doodle-color-tile ${selected ? 'is-selected' : ''}" data-doodle-color="${hex}" style="background:${hex};" aria-label="Colore ${hex}"></button>`;
            }).join('');

            const rainbowBtnHtml = `<button type="button" id="doodleRainbowColorBtn" class="doodle-brush-btn doodle-rainbow-tile ${doodleRainbowMode ? 'is-selected' : ''}" aria-label="Colore RGB animato" title="Colore RGB"><span>RGB</span></button>`;
            if (!document.getElementById('doodleRgbLedStyle')) {
                const style = document.createElement('style');
                style.id = 'doodleRgbLedStyle';
                style.textContent = `
                    @keyframes doodleRgbLedCycle { 0%{filter:hue-rotate(0deg)} 100%{filter:hue-rotate(360deg)} }
                    #doodleRainbowColorBtn { position:relative; overflow:hidden; isolation:isolate; }
                    #doodleRainbowColorBtn::before { content:""; position:absolute; inset:2px; border-radius:inherit; background:linear-gradient(90deg,#ff1744,#ff9100,#ffea00,#00e676,#00b0ff,#651fff,#f500a8,#ff1744); background-size:300% 100%; animation:doodleRgbLedCycle 2.4s linear infinite; z-index:-1; }
                    #doodleRainbowColorBtn span { position:relative; text-shadow:0 1px 3px rgba(0,0,0,.65); }
                    #doodleRainbowColorBtn.is-selected { box-shadow:0 0 0 2px rgba(255,255,255,.9),0 0 12px rgba(0,220,255,.55); }
                    @media (prefers-reduced-motion:reduce) { #doodleRainbowColorBtn::before { animation:none; } }
                `;
                document.head.appendChild(style);
            }
            const pencilBtnHtml = `
                <button type="button" id="doodleOpenGradientPencilBtn" class="doodle-pencil-picker-btn ${isGradOpen ? 'is-open' : ''}" aria-label="Sfumature colori esadecimali" title="Sfumature colori">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487z"/>
                    </svg>
                </button>
            `;
            doodleStandardSwatches.innerHTML = tilesHtml + rainbowBtnHtml + pencilBtnHtml;
        }

        function syncDoodleGradientPickerUi() {
            if (!doodleSvArea || !doodleHueTrack) return;
            const hex = hsvToHex(doodleHsv.h, doodleHsv.s, doodleHsv.v);
            const pureHue = hsvToHex(doodleHsv.h, 1, 1);
            doodleActiveColor = hex;
            doodleRainbowMode = false;

            const w = doodleSvArea.offsetWidth || 260;
            const h = doodleSvArea.offsetHeight || 108;
            const hueW = doodleHueTrack.offsetWidth || 260;

            if (doodleSvThumb) {
                doodleSvThumb.style.transform = `translate3d(${doodleHsv.s * w - 11}px, ${(1 - doodleHsv.v) * h - 11}px, 0)`;
                doodleSvThumb.style.backgroundColor = hex;
            }
            if (doodleHueThumb) {
                doodleHueThumb.style.transform = `translate3d(${(doodleHsv.h / 360) * hueW - 11}px, -50%, 0)`;
                doodleHueThumb.style.backgroundColor = pureHue;
            }
            doodleSvArea.style.backgroundColor = pureHue;
            if (doodlePickerPreview) doodlePickerPreview.style.backgroundColor = hex;
            doodleHexEditor.sync(hex);
        }

        function setDoodleBrush(brushName) {
            doodleBrushType = brushName;
            document.querySelectorAll('[data-brush]').forEach((btn) => {
                btn.classList.toggle('is-active', btn.getAttribute('data-brush') === brushName);
            });
            document.querySelectorAll('[data-brush-slot]').forEach((slot) => {
                slot.classList.toggle('is-active', slot.getAttribute('data-brush-slot') === brushName);
            });
            softVibrate(10);
        }

        document.querySelectorAll('[data-brush]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                setDoodleBrush(btn.getAttribute('data-brush'));
            });
        });

        if (doodleBackToSwatchesBtn) {
            doodleBackToSwatchesBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (!doodleHexEditor.requireValid()) return;
                setDoodleGradientMode(false);
            closeAllDoodleToolSizePanels();
                softVibrate(10);
            });
        }

        if (doodleStandardSwatches) {
            // Su iOS il click sintetico può perdersi nella griglia dentro
            // il pannello ruotato. Gestiamo direttamente il rilascio del dito.
            doodleStandardSwatches.addEventListener('pointerup', (e) => {
                // In workspace ruotato, recupera il vero elemento sotto il dito
                // dalle coordinate viewport, evitando target incoerenti su iOS.
                const hit = document.elementFromPoint(e.clientX, e.clientY);
                const target = hit && doodleStandardSwatches.contains(hit) ? hit : e.target;
                const pencilBtn = target.closest('#doodleOpenGradientPencilBtn');
                if (pencilBtn) {
                    e.preventDefault(); e.stopPropagation();
                    const willOpen = !(doodleGradientCollapse && doodleGradientCollapse.classList.contains('is-open'));
                    setDoodleGradientMode(willOpen);
                    softVibrate(12);
                    return;
                }
                const rainbowTile = target.closest('#doodleRainbowColorBtn');
                if (rainbowTile) {
                    e.preventDefault(); e.stopPropagation();
                    doodleRainbowMode = true;
                    setDoodleGradientMode(false);
                    renderDoodleSwatchGrid();
                    if (doodleBrushType === 'eraser') setDoodleBrush('pen');
                    softVibrate(12);
                    return;
                }
                const tile = target.closest('[data-doodle-color]');
                if (tile) {
                    e.preventDefault(); e.stopPropagation();
                    doodleRainbowMode = false;
                    const chosen = tile.getAttribute('data-doodle-color');
                    doodleActiveColor = chosen;
                    doodleHsv = hexToHsv(chosen);
                    if (doodleBrushType === 'eraser') setDoodleBrush('pen');
                    setDoodleGradientMode(false);
                    syncDoodleGradientPickerUi();
                    softVibrate(10);
                }
            }, { passive: false });
        }

        let draggingDoodleSv = false;
        let draggingDoodleHue = false;

        if (doodleSvArea) {
            const applyDoodleSv = (clientX, clientY) => {
                const rect = doodleSvArea.getBoundingClientRect();
                // Il pannello viene ruotato di 90° in portrait: il bounding rect
                // è già assiale, quindi occorre invertire gli assi per ricavare
                // le coordinate locali reali del selettore.
                const rotated = Boolean(widgetDoodleModal && widgetDoodleModal.classList.contains('is-expanded') && window.matchMedia('(orientation: portrait)').matches);
                const x = rotated ? (clientY - rect.top) / Math.max(1, rect.height) : (clientX - rect.left) / Math.max(1, rect.width);
                const y = rotated ? (rect.right - clientX) / Math.max(1, rect.width) : (clientY - rect.top) / Math.max(1, rect.height);
                doodleHsv.s = Math.max(0, Math.min(1, x));
                doodleHsv.v = Math.max(0, Math.min(1, 1 - y));
                syncDoodleGradientPickerUi();
            };
            doodleSvArea.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                doodleHexEditor.replace(doodleActiveColor);
                draggingDoodleSv = true;
                if (doodleSvArea.setPointerCapture) try { doodleSvArea.setPointerCapture(e.pointerId); } catch (err) {}
                applyDoodleSv(e.clientX, e.clientY);
            });
            doodleSvArea.addEventListener('pointermove', (e) => {
                if (!draggingDoodleSv) return;
                e.preventDefault();
                applyDoodleSv(e.clientX, e.clientY);
            });
            doodleSvArea.addEventListener('pointerup', () => { draggingDoodleSv = false; });
            doodleSvArea.addEventListener('pointercancel', () => { draggingDoodleSv = false; });
        }

        if (doodleHueTrack) {
            const applyDoodleHue = (clientX, clientY) => {
                const rect = doodleHueTrack.getBoundingClientRect();
                const rotated = Boolean(widgetDoodleModal && widgetDoodleModal.classList.contains('is-expanded') && window.matchMedia('(orientation: portrait)').matches);
                const ratio = rotated
                    ? (clientY - rect.top) / Math.max(1, rect.height)
                    : (clientX - rect.left) / Math.max(1, rect.width);
                doodleHsv.h = Math.round(Math.max(0, Math.min(1, ratio)) * 360) % 360;
                syncDoodleGradientPickerUi();
            };
            doodleHueTrack.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                doodleHexEditor.replace(doodleActiveColor);
                draggingDoodleHue = true;
                if (doodleHueTrack.setPointerCapture) try { doodleHueTrack.setPointerCapture(e.pointerId); } catch (err) {}
                applyDoodleHue(e.clientX, e.clientY);
            });
            doodleHueTrack.addEventListener('pointermove', (e) => {
                if (!draggingDoodleHue) return;
                e.preventDefault();
                applyDoodleHue(e.clientX);
            });
            doodleHueTrack.addEventListener('pointerup', () => { draggingDoodleHue = false; });
            doodleHueTrack.addEventListener('pointercancel', () => { draggingDoodleHue = false; });
        }

        let highlighterStrokePoints = [];
        let highlighterBaseSnapshot = null;
        let highlighterLiveLastMidpoint = null;
        let highlighterLiveRenderedCount = 0;
        let doodleLiveStrokePoints = [];
        let doodleLiveStrokeLastMidpoint = null;
        let doodleLiveStrokeRenderedCount = 0;

        function drawSmoothDoodlePath(ctx, points) {
            if (!points || points.length < 2) return;
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            if (points.length === 2) {
                ctx.lineTo(points[1].x, points[1].y);
                return;
            }
            // Curve quadratiche concatenate: ogni campione diventa un punto di controllo
            // e il tracciato passa per i punti medi, senza spigoli tra un tratto e l'altro.
            for (let i = 1; i < points.length - 1; i++) {
                const current = points[i];
                const next = points[i + 1];
                const midpoint = {
                    x: (current.x + next.x) / 2,
                    y: (current.y + next.y) / 2
                };
                ctx.quadraticCurveTo(current.x, current.y, midpoint.x, midpoint.y);
            }
            const last = points[points.length - 1];
            ctx.quadraticCurveTo(last.x, last.y, last.x, last.y);
        }

        let doodleLiveCanvasScale = 1;

        function drawLiveDoodleSegment(ctx, start, control, end) {
            const canvasScale = doodleLiveCanvasScale;
            const size = doodleBrushType === 'marker' ? doodleToolSizes.marker
                : doodleBrushType === 'highlighter' ? doodleToolSizes.highlighter
                : doodleBrushType === 'eraser' ? doodleToolSizes.eraser
                : doodleToolSizes.pen;

            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = size * canvasScale;
            ctx.globalAlpha = doodleBrushType === 'marker' ? 0.92
                : doodleBrushType === 'highlighter' ? 0.34 : 1;
            if (doodleBrushType === 'eraser') {
                ctx.globalCompositeOperation = 'destination-out';
                ctx.strokeStyle = '#000000';
            } else {
                ctx.globalCompositeOperation = 'source-over';
                ctx.strokeStyle = doodleRainbowMode
                    ? `hsl(${Math.floor((performance.now() / 18) % 360)} 100% 55%)`
                    : doodleActiveColor;
            }
            ctx.beginPath();
            ctx.moveTo(start.x, start.y);
            ctx.quadraticCurveTo(control.x, control.y, end.x, end.y);
            ctx.stroke();
            ctx.restore();
        }

        // Disegna solo il nuovo tratto arrivato: niente ripristino dell'intero
        // canvas e niente ridisegno di tutti i punti ad ogni movimento.
        function renderLiveSmoothDoodleStroke(ctx, finalize = false) {
            const points = doodleLiveStrokePoints;
            if (!points.length) return;

            if (points.length === 1 && doodleLiveStrokeRenderedCount === 0) {
                const rect = widgetDoodleBoard.getBoundingClientRect();
                const scale = (widgetDoodleBoard.width / Math.max(1, rect.width)
                    + widgetDoodleBoard.height / Math.max(1, rect.height)) / 2;
                const size = doodleBrushType === 'marker' ? doodleToolSizes.marker
                    : doodleBrushType === 'eraser' ? doodleToolSizes.eraser
                    : doodleToolSizes.pen;
                ctx.save();
                ctx.globalAlpha = doodleBrushType === 'marker' ? 0.92 : 1;
                ctx.globalCompositeOperation = doodleBrushType === 'eraser' ? 'destination-out' : 'source-over';
                ctx.fillStyle = doodleBrushType === 'eraser' ? '#000000' : doodleActiveColor;
                ctx.beginPath();
                ctx.arc(points[0].x, points[0].y, size * scale / 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                doodleLiveStrokeRenderedCount = 1;
            }

            // Elabora tutti i campioni accumulati in un'unica chiamata:
            // ogni curva viene disegnata una sola volta, senza misurare il canvas
            // o ridisegnare la cronologia a ogni singolo evento touch.
            for (let i = Math.max(2, doodleLiveStrokeRenderedCount); i < points.length; i++) {
                const previous = points[i - 1];
                const current = points[i];
                const midpoint = {
                    x: (previous.x + current.x) / 2,
                    y: (previous.y + current.y) / 2
                };
                const segmentStart = doodleLiveStrokeLastMidpoint || points[0];
                drawLiveDoodleSegment(ctx, segmentStart, previous, midpoint);
                doodleLiveStrokeLastMidpoint = midpoint;
            }
            doodleLiveStrokeRenderedCount = Math.max(doodleLiveStrokeRenderedCount, points.length);

            if (finalize && points.length >= 2) {
                if (points.length === 2) {
                    drawLiveDoodleSegment(ctx, points[0], points[0], points[1]);
                } else {
                    const last = points[points.length - 1];
                    drawLiveDoodleSegment(ctx, doodleLiveStrokeLastMidpoint || points[0], last, last);
                }
            }
        }

        function renderHighlighterStrokeSnapshot(ctx) {
            if (!highlighterBaseSnapshot || highlighterStrokePoints.length === 0) return;
            ctx.putImageData(highlighterBaseSnapshot, 0, 0);
            ctx.save();
            ctx.strokeStyle = doodleRainbowMode ? createDoodleRainbowGradient(ctx, highlighterStrokePoints[0], highlighterStrokePoints[highlighterStrokePoints.length - 1]) : doodleActiveColor;
            ctx.fillStyle = doodleActiveColor;
            ctx.globalAlpha = 0.34;
            ctx.globalCompositeOperation = 'source-over';
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            const rect = widgetDoodleBoard.getBoundingClientRect();
            const scaleX = widgetDoodleBoard.width / Math.max(1, rect.width);
            const scaleY = widgetDoodleBoard.height / Math.max(1, rect.height);
            const canvasScale = (scaleX + scaleY) / 2;
            ctx.lineWidth = doodleToolSizes.highlighter * canvasScale;

            if (highlighterStrokePoints.length === 1) {
                const p = highlighterStrokePoints[0];
                ctx.beginPath();
                ctx.arc(p.x, p.y, (doodleToolSizes.highlighter * canvasScale) / 2, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.moveTo(highlighterStrokePoints[0].x, highlighterStrokePoints[0].y);
                const first = highlighterStrokePoints[0];
                ctx.moveTo(first.x, first.y);
                if (highlighterStrokePoints.length === 2) {
                    const last = highlighterStrokePoints[1];
                    const mid = { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 };
                    ctx.quadraticCurveTo(first.x, first.y, mid.x, mid.y);
                    ctx.quadraticCurveTo(last.x, last.y, last.x, last.y);
                } else {
                    for (let i = 1; i < highlighterStrokePoints.length - 1; i++) {
                        const current = highlighterStrokePoints[i];
                        const next = highlighterStrokePoints[i + 1];
                        const mid = { x: (current.x + next.x) / 2, y: (current.y + next.y) / 2 };
                        ctx.quadraticCurveTo(current.x, current.y, mid.x, mid.y);
                    }
                    const last = highlighterStrokePoints[highlighterStrokePoints.length - 1];
                    ctx.quadraticCurveTo(last.x, last.y, last.x, last.y);
                }
                ctx.stroke();
            }
            ctx.restore();
        }

        function createDoodleRainbowGradient(ctx, fromPt, toPt) {
            const gradient = ctx.createLinearGradient(fromPt.x, fromPt.y, toPt.x, toPt.y);
            gradient.addColorStop(0, '#ff1744'); gradient.addColorStop(0.17, '#ff9100');
            gradient.addColorStop(0.34, '#ffea00'); gradient.addColorStop(0.51, '#00e676');
            gradient.addColorStop(0.68, '#00b0ff'); gradient.addColorStop(0.84, '#651fff');
            gradient.addColorStop(1, '#f500a8'); return gradient;
        }

        function drawStrokeWithActiveBrush(ctx, fromPt, toPt, curveStart = fromPt, curveEnd = toPt) {
            const boardRect = widgetDoodleBoard.getBoundingClientRect();
            const scaleX = widgetDoodleBoard.width / Math.max(1, boardRect.width);
            const scaleY = widgetDoodleBoard.height / Math.max(1, boardRect.height);
            const canvasScale = (scaleX + scaleY) / 2;
            ctx.save();
            ctx.strokeStyle = doodleRainbowMode && doodleBrushType !== 'eraser' ? createDoodleRainbowGradient(ctx, fromPt, toPt) : doodleActiveColor;
            ctx.fillStyle = doodleActiveColor;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            if (doodleBrushType === 'pen') {
                ctx.globalAlpha = 1;
                ctx.lineWidth = doodleToolSizes.pen * canvasScale;
                ctx.beginPath();
                ctx.moveTo(curveStart.x, curveStart.y);
                ctx.quadraticCurveTo(fromPt.x, fromPt.y, curveEnd.x, curveEnd.y);
                ctx.stroke();
            } else if (doodleBrushType === 'marker') {
                ctx.globalAlpha = 0.92;
                ctx.lineWidth = doodleToolSizes.marker * canvasScale;
                ctx.beginPath();
                ctx.moveTo(curveStart.x, curveStart.y);
                ctx.quadraticCurveTo(fromPt.x, fromPt.y, curveEnd.x, curveEnd.y);
                ctx.stroke();
            } else if (doodleBrushType === 'airbrush') {
                const dist = Math.hypot(toPt.x - fromPt.x, toPt.y - fromPt.y);
                const airbrushRadius = 14 * canvasScale;
                const steps = Math.max(1, Math.ceil(dist / (3 * canvasScale)));
                for (let i = 0; i <= steps; i++) {
                    const t = i / steps;
                    const cx = fromPt.x + (toPt.x - fromPt.x) * t;
                    const cy = fromPt.y + (toPt.y - fromPt.y) * t;
                    const grad = ctx.createRadialGradient(cx, cy, Math.max(1, canvasScale), cx, cy, airbrushRadius);
                    grad.addColorStop(0, doodleActiveColor);
                    grad.addColorStop(1, 'rgba(255,255,255,0)');
                    ctx.globalAlpha = 0.26;
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(cx, cy, airbrushRadius, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else if (doodleBrushType === 'highlighter') {
                highlighterStrokePoints.push(toPt);
                renderHighlighterStrokeSnapshot(ctx);
            } else if (doodleBrushType === 'eraser') {
                // La dimensione dello slider è espressa in pixel visivi CSS:
                // convertiamola nello spazio interno del canvas ad alta densità.
                const rect = widgetDoodleBoard.getBoundingClientRect();
                const scaleX = widgetDoodleBoard.width / Math.max(1, rect.width);
                const scaleY = widgetDoodleBoard.height / Math.max(1, rect.height);
                const canvasScale = (scaleX + scaleY) / 2;
                const eraserRadius = Math.max(1, (doodleToolSizes.eraser * canvasScale) / 2);
                ctx.globalCompositeOperation = 'destination-out';
                ctx.globalAlpha = 1;
                ctx.lineWidth = eraserRadius * 2;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.beginPath();
                ctx.moveTo(curveStart.x, curveStart.y);
                ctx.quadraticCurveTo(fromPt.x, fromPt.y, curveEnd.x, curveEnd.y);
                ctx.stroke();
                // Un cerchio esplicito rende affidabile anche il primo tocco
                // quando il dito è fermo e fromPt coincide con toPt.
                ctx.beginPath();
                ctx.arc(toPt.x, toPt.y, eraserRadius, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(0,0,0,1)';
                ctx.fill();
            }
            ctx.restore();
        }

        
        const DOODLE_TOOL_SIZE_CONFIG = {
          pen:{key:'loveApp_doodlePenSize_v1',min:1,max:16,initial:4,input:'doodlePenSizeRange'},
          marker:{key:'loveApp_doodleMarkerSize_v1',min:2,max:30,initial:11,input:'doodleMarkerSizeRange'},
          highlighter:{key:'loveApp_doodleHighlighterSize_v1',min:4,max:40,initial:16,input:'doodleHighlighterSizeRange'},
          eraser:{key:'loveApp_doodleEraserSize_v1',min:18,max:52,initial:18,input:'doodleEraserSizeRange'}
        };
        const doodleToolSizes={},doodleToolRanges={},doodleToolSlots={},openDoodleToolSlots=[];
        Object.entries(DOODLE_TOOL_SIZE_CONFIG).forEach(([tool,c])=>{
          const saved=parseInt(localStorage.getItem(c.key)||String(c.initial),10);
          doodleToolSizes[tool]=Number.isFinite(saved)?Math.max(c.min,Math.min(c.max,saved)):c.initial;
          doodleToolRanges[tool]=document.getElementById(c.input);
          doodleToolSlots[tool]=document.querySelector('[data-brush-slot="'+tool+'"]');
          const range=doodleToolRanges[tool];if(!range)return;
          range.value=String(doodleToolSizes[tool]);
          range.addEventListener('input',e=>{e.stopPropagation();const v=parseInt(range.value,10);if(Number.isFinite(v)){doodleToolSizes[tool]=Math.max(c.min,Math.min(c.max,v));localStorage.setItem(c.key,String(doodleToolSizes[tool]));}});
          ['pointerdown','pointerup','pointercancel','click','touchstart','touchend'].forEach(t=>range.addEventListener(t,e=>e.stopPropagation(),{passive:false}));
        });
        function closeAllDoodleToolSizePanels(){
          Object.values(doodleToolSlots).forEach(slot=>slot&&slot.classList.remove('is-size-open'));
          openDoodleToolSlots.length=0;
        }
        function setDoodleToolSizeOpen(tool,open){
          const slot=doodleToolSlots[tool];if(!slot)return;
          const index=openDoodleToolSlots.indexOf(tool);
          if(!open){slot.classList.remove('is-size-open');if(index>=0)openDoodleToolSlots.splice(index,1);return;}
          if(index<0){closeAllDoodleToolSizePanels();openDoodleToolSlots.push(tool);}
          slot.classList.add('is-size-open');if(doodleToolRanges[tool])doodleToolRanges[tool].value=String(doodleToolSizes[tool]);
          if(tool!=='eraser')setDoodleGradientMode(false);
        }
        document.querySelectorAll('[data-brush]').forEach(btn=>btn.addEventListener('click',e=>{
          e.preventDefault();e.stopPropagation();const tool=btn.getAttribute('data-brush');
          const wasOpen=Boolean(doodleToolSlots[tool]?.classList.contains('is-size-open'));
          setDoodleBrush(tool);setDoodleToolSizeOpen(tool,!wasOpen);softVibrate(12);
        }));
        Object.entries(DOODLE_TOOL_SIZE_CONFIG).forEach(([tool])=>{if(doodleToolRanges[tool])doodleToolRanges[tool].value=String(doodleToolSizes[tool]);});
        
        const expandWidgetDoodleBtn = document.getElementById('expandWidgetDoodleBtn');
        const doodleUndoBtns = [document.getElementById('doodleUndoBtn'), document.getElementById('doodleUndoExpandedBtn')].filter(Boolean);
        const DOODLE_UNDO_LIMIT = 18;
        const doodleUndoStack = [];
        let doodleStrokeBefore = null;
        let doodleExpanded = false;
        function resizeDoodleBoard(expanded) {
            if (!widgetDoodleBoard) return;
            // Canvas ad alta densità: 3 pixel reali per ogni pixel CSS.
            const w = expanded ? 2400 : 960, h = expanded ? 1200 : 780;
            if (widgetDoodleBoard.width === w && widgetDoodleBoard.height === h) return;
            const snapshot = document.createElement('canvas');
            snapshot.width = widgetDoodleBoard.width; snapshot.height = widgetDoodleBoard.height;
            snapshot.getContext('2d').drawImage(widgetDoodleBoard, 0, 0);
            widgetDoodleBoard.width = w; widgetDoodleBoard.height = h;
            const ctx = widgetDoodleBoard.getContext('2d');
            ctx.clearRect(0, 0, w, h); ctx.drawImage(snapshot, 0, 0, w, h);
            scheduleLiveDoodlePublish(true);
        }
        function toggleDoodleExpanded(force) {
            const next = typeof force === 'boolean' ? force : !doodleExpanded;
            if (next === doodleExpanded || !widgetDoodleModal) return;
            // Espansione interna all'app: non usare Fullscreen API o blocco orientamento,
            // così il browser non mostra il proprio avviso di uscita dallo schermo intero.
            doodleExpanded = next;
            // Le istantanee hanno dimensioni diverse tra area normale e larga.
            doodleUndoStack.length = 0;
            doodleStrokeBefore = null;
            updateDoodleUndoButtons();
            widgetDoodleModal.classList.toggle('is-expanded', next);
            resizeDoodleBoard(next);
            // In modalità espansa mostra subito il selettore completo a destra.
            setDoodleGradientMode(next);
            if (expandWidgetDoodleBtn) {
                expandWidgetDoodleBtn.setAttribute('aria-label', next ? 'Riduci area di disegno' : 'Espandi area di disegno');
                expandWidgetDoodleBtn.title = next ? 'Riduci area di disegno' : 'Espandi area di disegno';
            }
            requestAnimationFrame(() => {
                syncDoodleGradientPickerUi();
                if (widgetDoodleBoard) widgetDoodleBoard.getBoundingClientRect();
            });
            softVibrate(10);
        }

        function openWidgetDoodleModal() {
            if (!widgetDoodleModal || !widgetDoodleBoard) return;
            if (doodleExpanded) toggleDoodleExpanded(false);
            setDoodleGradientMode(false);
            const savedDataUrl = localStorage.getItem(STORAGE_KEYS.widgetCanvasData);
            if (savedDataUrl) {
                const img = new Image();
                img.onload = () => {
                    const ctx = widgetDoodleBoard.getContext('2d');
                    ctx.clearRect(0, 0, widgetDoodleBoard.width, widgetDoodleBoard.height);
                    ctx.drawImage(img, 0, 0, widgetDoodleBoard.width, widgetDoodleBoard.height);
                };
                img.src = savedDataUrl;
            } else {
                drawDefaultWidgetHeart(widgetDoodleBoard);
            }
            widgetDoodleModal.classList.add('is-open');
            requestAnimationFrame(syncDoodleGradientPickerUi);
            softVibrate(12);
        }

        function closeWidgetDoodleModal() {
            if (!widgetDoodleModal) return;
            if (doodleExpanded) toggleDoodleExpanded(false);
            widgetDoodleModal.classList.remove('is-open');
            widgetDoodleModal.classList.remove('is-editing-memory');
            widgetDoodleModal.querySelectorAll('.doodle-extra-btn').forEach(button => {
                button.hidden = false;
                button.removeAttribute('aria-hidden');
            });
            if (activeDoodleMemoryEditId) {
                activeDoodleMemoryEditId = null;
                if (saveWidgetDoodleBtn) {
                    saveWidgetDoodleBtn.textContent = 'Salva nel widget';
                    delete saveWidgetDoodleBtn.dataset.memoryEditId;
                }
            }
        }
        if (expandWidgetDoodleBtn) expandWidgetDoodleBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); toggleDoodleExpanded(); });
        const expandWidgetDoodleInlineBtn = document.getElementById('expandWidgetDoodleInlineBtn');
        if (expandWidgetDoodleInlineBtn) expandWidgetDoodleInlineBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); toggleDoodleExpanded(false); });

        if (widgetCardCanvasItem) {
            widgetCardCanvasItem.addEventListener('click', openWidgetDoodleModal);
        }
        if (closeWidgetDoodleBtn) {
            closeWidgetDoodleBtn.addEventListener('click', closeWidgetDoodleModal);
        }
        if (widgetDoodleModal) {
            widgetDoodleModal.addEventListener('click', (e) => {
                if (e.target === widgetDoodleModal) closeWidgetDoodleModal();
            });
        }

        let liveDoodlePublishTimer = null;
        function publishLiveDoodleNow() {
            if (!firestoreDb || !firebaseCloudReady || !hasLoggedUser ||
                !window.LoveAuth || !window.LoveAuth.role || !firebase.auth().currentUser ||
                !widgetDoodleBoard) return;
            try {
                const image = widgetDoodleBoard.toDataURL('image/png');
                firestoreDb.collection('loveAppShared').doc('canvasLive_v1').set({
                    image,
                    authorUid: firebase.auth().currentUser.uid,
                    authorRole: window.LoveAuth.role,
                    updatedAt: Date.now()
                }, { merge: true }).catch((err) => console.warn('Invio disegno in diretta non riuscito:', err));
            } catch (err) { console.warn('Impossibile preparare il disegno live:', err); }
        }
        function scheduleLiveDoodlePublish(immediate = false) {
            if (liveDoodlePublishTimer) clearTimeout(liveDoodlePublishTimer);
            liveDoodlePublishTimer = setTimeout(() => {
                liveDoodlePublishTimer = null;
                publishLiveDoodleNow();
            }, immediate ? 0 : 220);
        }

        if (widgetDoodleBoard) {
            let activeDoodlePointerId = null;
            const getBoardCoords = (e) => {
                const rect = widgetDoodleBoard.getBoundingClientRect();
                let localX, localY;
                // In portrait il contenitore ruota di 90°: il bounding rect è
                // scambiato rispetto alle coordinate reali del canvas. Invertiamo
                // la rotazione prima di convertire i pixel CSS nei pixel canvas.
                const rotatedPortrait = doodleExpanded && window.matchMedia('(orientation: portrait)').matches;
                if (rotatedPortrait) {
                    localX = (e.clientY - rect.top) / Math.max(1, rect.height) * widgetDoodleBoard.width;
                    localY = (rect.right - e.clientX) / Math.max(1, rect.width) * widgetDoodleBoard.height;
                } else {
                    localX = (e.clientX - rect.left) / Math.max(1, rect.width) * widgetDoodleBoard.width;
                    localY = (e.clientY - rect.top) / Math.max(1, rect.height) * widgetDoodleBoard.height;
                }
                return {
                    x: Math.max(0, Math.min(widgetDoodleBoard.width, localX)),
                    y: Math.max(0, Math.min(widgetDoodleBoard.height, localY))
                };
            };
            function updateDoodleUndoButtons() {
                const available = doodleUndoStack.length > 0 || Boolean(doodleStrokeBefore);
                doodleUndoBtns.forEach(btn => { btn.disabled = !available; });
            }
            function captureDoodleSnapshot() {
                const ctx = widgetDoodleBoard.getContext('2d');
                return ctx ? ctx.getImageData(0, 0, widgetDoodleBoard.width, widgetDoodleBoard.height) : null;
            }
            function restoreDoodleSnapshot(snapshot) {
                if (!snapshot) return;
                const ctx = widgetDoodleBoard.getContext('2d');
                if (ctx) { ctx.putImageData(snapshot, 0, 0); scheduleLiveDoodlePublish(true); }
            }
            function undoDoodleAction() {
                if (isDoodleDrawing && doodleStrokeBefore) {
                    restoreDoodleSnapshot(doodleStrokeBefore);
                    doodleStrokeBefore = captureDoodleSnapshot();
                } else {
                    const previous = doodleUndoStack.pop();
                    if (previous) restoreDoodleSnapshot(previous);
                }
                updateDoodleUndoButtons();
            }
            doodleUndoBtns.forEach(btn => btn.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); undoDoodleAction(); softVibrate(10); }));
            updateDoodleUndoButtons();
            const beginDoodleStroke = (e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                if (!doodleHexEditor.requireValid()) return;
                e.preventDefault();
                activeDoodlePointerId = e.pointerId;
                isDoodleDrawing = true;
                lastDoodlePt = getBoardCoords(e);
                lastDoodleCurveMidpoint = null;
                doodleLiveStrokePoints = [lastDoodlePt];
                doodleLiveStrokeLastMidpoint = null;
                doodleLiveStrokeRenderedCount = 0;
                const boardRect = widgetDoodleBoard.getBoundingClientRect();
                doodleLiveCanvasScale = (
                    widgetDoodleBoard.width / Math.max(1, boardRect.width) +
                    widgetDoodleBoard.height / Math.max(1, boardRect.height)
                ) / 2;
                doodleStrokeBefore = captureDoodleSnapshot();
                updateDoodleUndoButtons();
                try { widgetDoodleBoard.setPointerCapture(e.pointerId); } catch (err) {}
                const ctx = widgetDoodleBoard.getContext('2d');
                if (!ctx) { isDoodleDrawing = false; activeDoodlePointerId = null; return; }
                if (doodleBrushType === 'highlighter') {
                    highlighterBaseSnapshot = null;
                    highlighterStrokePoints = [lastDoodlePt];
                    highlighterLiveLastMidpoint = null;
                    highlighterLiveRenderedCount = 0;
                    doodleLiveStrokePoints = highlighterStrokePoints;
                    doodleLiveStrokeLastMidpoint = null;
                    doodleLiveStrokeRenderedCount = 0;
                    renderLiveSmoothDoodleStroke(ctx);
                    highlighterLiveLastMidpoint = doodleLiveStrokeLastMidpoint;
                    highlighterLiveRenderedCount = doodleLiveStrokeRenderedCount;
                    doodleLiveStrokePoints = [];
                } else if (doodleBrushType === 'pen' || doodleBrushType === 'marker' || doodleBrushType === 'eraser') {
                    renderLiveSmoothDoodleStroke(ctx);
                } else drawStrokeWithActiveBrush(ctx, lastDoodlePt, lastDoodlePt);
            };
            const moveDoodleStroke = (e) => {
                if (!isDoodleDrawing || !lastDoodlePt || e.pointerId !== activeDoodlePointerId) return;
                e.preventDefault();
                const ctx = widgetDoodleBoard.getContext('2d');
                if (!ctx) return;
                const samples = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
                for (const sample of (samples.length ? samples : [e])) {
                    const pt = getBoardCoords(sample);
                    if (doodleBrushType === 'pen' || doodleBrushType === 'marker' || doodleBrushType === 'eraser') {
                        const previous = doodleLiveStrokePoints[doodleLiveStrokePoints.length - 1];
                        if (!previous || Math.hypot(pt.x - previous.x, pt.y - previous.y) >= 0.5) {
                            doodleLiveStrokePoints.push(pt);
                        }
                    } else if (doodleBrushType === 'highlighter') {
                        const previous = highlighterStrokePoints[highlighterStrokePoints.length - 1];
                        if (!previous || Math.hypot(pt.x - previous.x, pt.y - previous.y) >= 0.5) {
                            highlighterStrokePoints.push(pt);
                        }
                    } else {
                        drawStrokeWithActiveBrush(ctx, lastDoodlePt, pt);
                    }
                    lastDoodlePt = pt;
                }
                if (doodleBrushType === 'pen' || doodleBrushType === 'marker' || doodleBrushType === 'eraser') {
                    renderLiveSmoothDoodleStroke(ctx);
                } else if (doodleBrushType === 'highlighter') {
                    doodleLiveStrokePoints = highlighterStrokePoints;
                    doodleLiveStrokeLastMidpoint = highlighterLiveLastMidpoint;
                    doodleLiveStrokeRenderedCount = highlighterLiveRenderedCount;
                    renderLiveSmoothDoodleStroke(ctx);
                    highlighterLiveLastMidpoint = doodleLiveStrokeLastMidpoint;
                    highlighterLiveRenderedCount = doodleLiveStrokeRenderedCount;
                    doodleLiveStrokePoints = [];
                    doodleLiveStrokeLastMidpoint = null;
                    doodleLiveStrokeRenderedCount = 0;
                }
                scheduleLiveDoodlePublish();
            };
            const stopDoodleStroke = (e) => {
                if (e && activeDoodlePointerId !== null && e.pointerId !== activeDoodlePointerId) return;
                if (isDoodleDrawing) {
                    const ctx = widgetDoodleBoard.getContext('2d');
                    if (ctx && (doodleBrushType === 'pen' || doodleBrushType === 'marker' || doodleBrushType === 'eraser' || doodleBrushType === 'highlighter')) {
                        if (doodleBrushType === 'highlighter') {
                            doodleLiveStrokePoints = highlighterStrokePoints;
                            doodleLiveStrokeLastMidpoint = highlighterLiveLastMidpoint;
                            doodleLiveStrokeRenderedCount = highlighterLiveRenderedCount;
                        }
                        renderLiveSmoothDoodleStroke(ctx, true);
                    }
                }
                isDoodleDrawing = false;
                activeDoodlePointerId = null;
                lastDoodlePt = null;
                lastDoodleCurveMidpoint = null;
                doodleLiveStrokePoints = [];
                doodleLiveStrokeLastMidpoint = null;
                doodleLiveStrokeRenderedCount = 0;
                highlighterStrokePoints = [];
                highlighterBaseSnapshot = null;
                highlighterLiveLastMidpoint = null;
                highlighterLiveRenderedCount = 0;
                doodleLiveStrokePoints = [];
                doodleLiveStrokeLastMidpoint = null;
                doodleLiveStrokeRenderedCount = 0;
                if (doodleStrokeBefore) { doodleUndoStack.push(doodleStrokeBefore); if (doodleUndoStack.length > DOODLE_UNDO_LIMIT) doodleUndoStack.shift(); }
                doodleStrokeBefore = null;
                updateDoodleUndoButtons();
                scheduleLiveDoodlePublish(true);
            };
            widgetDoodleBoard.style.touchAction = 'none';
            widgetDoodleBoard.addEventListener('pointerdown', beginDoodleStroke, { passive: false });
            widgetDoodleBoard.addEventListener('pointermove', moveDoodleStroke, { passive: false });
            widgetDoodleBoard.addEventListener('pointerup', stopDoodleStroke);
            widgetDoodleBoard.addEventListener('pointercancel', stopDoodleStroke);
            widgetDoodleBoard.addEventListener('lostpointercapture', stopDoodleStroke);
            widgetDoodleBoard.addEventListener('contextmenu', (e) => e.preventDefault());
        }

        if (clearWidgetDoodleBtn && widgetDoodleBoard) {
            clearWidgetDoodleBtn.addEventListener('click', () => {
                const ctx = widgetDoodleBoard.getContext('2d');
                ctx.clearRect(0, 0, widgetDoodleBoard.width, widgetDoodleBoard.height);
                doodleUndoStack.length = 0;
                doodleStrokeBefore = null;
                updateDoodleUndoButtons();
                scheduleLiveDoodlePublish(true);
                softVibrate(10);
            });
        }

        let activeDoodleMemoryEditId = null;
        if (saveWidgetDoodleBtn && widgetDoodleBoard) {
            saveWidgetDoodleBtn.addEventListener('click', async () => {
                if (!doodleHexEditor.requireValid()) return;
                const authUser = window.LoveAuth && window.LoveAuth.auth
                    ? window.LoveAuth.auth.currentUser
                    : (window.firebase && firebase.auth ? firebase.auth().currentUser : null);
                if (!firestoreDb || !firebaseCloudReady || !authUser ||
                    !window.LoveAuth || !window.LoveAuth.role || !hasLoggedUser) {
                    alert('Salvataggio non disponibile: la sessione Firebase non è attiva. Esci dal profilo, rientra e riprova.');
                    return;
                }
                saveWidgetDoodleBtn.disabled = true;
                const originalLabel = saveWidgetDoodleBtn.textContent;
                saveWidgetDoodleBtn.textContent = 'Salvataggio...';
                try {
                    // Mantieni la risoluzione originale del disegno: riduci solo se
                    // strettamente necessario per il limite di 1 MiB di Firestore.
                    // La soglia più alta evita la forte perdita di dettaglio dei vecchi salvataggi.
                    const compactCanvas = document.createElement('canvas');
                    const sourceWidth = widgetDoodleBoard.width || 320;
                    const sourceHeight = widgetDoodleBoard.height || 260;
                    let dataUrl = '';
                    for (const scale of [1, 0.96, 0.92, 0.88, 0.84, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5]) {
                        compactCanvas.width = Math.max(1, Math.round(sourceWidth * scale));
                        compactCanvas.height = Math.max(1, Math.round(sourceHeight * scale));
                        const compactCtx = compactCanvas.getContext('2d');
                        if (!compactCtx) throw new Error('Canvas non disponibile su questo dispositivo.');
                        compactCtx.clearRect(0, 0, compactCanvas.width, compactCanvas.height);
                        compactCtx.imageSmoothingEnabled = true;
                        compactCtx.imageSmoothingQuality = 'high';
                        compactCtx.drawImage(widgetDoodleBoard, 0, 0, compactCanvas.width, compactCanvas.height);
                        // WebP mantiene bordi molto più puliti con file leggeri, adatti al limite Firestore.
                        dataUrl = compactCanvas.toDataURL('image/webp', 0.96);
                        if (!dataUrl.startsWith('data:image/webp')) dataUrl = compactCanvas.toDataURL('image/png');
                        if (dataUrl.length < 900000) break;
                    }
                    if (!dataUrl || dataUrl.length >= 900000) {
                        throw new Error('Il disegno è ancora troppo grande per essere salvato. Riduci i dettagli e riprova.');
                    }

                    const editingMemoryId = (saveWidgetDoodleBtn && saveWidgetDoodleBtn.dataset.memoryEditId) || activeDoodleMemoryEditId;
                    if (editingMemoryId) {
                        const memoryRef = firestoreDb.collection('loveAppShared').doc(editingMemoryId);
                        await memoryRef.update({
                            image: dataUrl,
                            authorRole: window.LoveAuth.role,
                            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                        });
                        const confirmedMemory = await memoryRef.get({ source: 'server' });
                        if (!confirmedMemory.exists || (confirmedMemory.data() || {}).image !== dataUrl) {
                            throw new Error('Firebase non ha confermato l’aggiornamento del ricordo.');
                        }
                        // Mantiene aggiornato anche il disegno principale del widget, senza creare un nuovo ricordo.
                        const widgetSavedRef = firestoreDb.collection('loveAppShared').doc('canvasSaved_v1');
                        await widgetSavedRef.set({
                            image: dataUrl,
                            authorRole: window.LoveAuth.role,
                            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                        });
                        activeDoodleMemoryEditId = null;
                        if (saveWidgetDoodleBtn) delete saveWidgetDoodleBtn.dataset.memoryEditId;
                    } else {
                        const savedRef = firestoreDb.collection('loveAppShared').doc('canvasSaved_v1');
                        await savedRef.set({
                            image: dataUrl,
                            authorRole: window.LoveAuth.role,
                            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                        });
                        const confirmed = await savedRef.get({ source: 'server' });
                        if (!confirmed.exists || (confirmed.data() || {}).image !== dataUrl) {
                            throw new Error('Firebase non ha confermato il disegno salvato.');
                        }
                    }
                    isApplyingRemoteCloudUpdate = true;
                    try { _origSetItem(STORAGE_KEYS.widgetCanvasData, dataUrl); }
                    finally { isApplyingRemoteCloudUpdate = false; }
                    renderWidgetCanvasPreview();
                    window.EmmaNotifications?.notify('drawing');
                    scheduleLiveDoodlePublish(true);
                    closeWidgetDoodleModal();
                    softVibrate(16);
                } catch (err) {
                    console.error('Salvataggio del disegno su Firebase non riuscito:', err);
                    const code = err && err.code ? ' (' + err.code + ')' : '';
                    const detail = err && err.message ? err.message : 'Errore sconosciuto.';
                    alert('Il disegno NON è stato salvato. ' + detail + code);
                } finally {
                    saveWidgetDoodleBtn.disabled = false;
                    saveWidgetDoodleBtn.textContent = (activeDoodleMemoryEditId || saveWidgetDoodleBtn.dataset.memoryEditId) ? 'Salva modifiche' : 'Salva nel widget';
                }
            });
        }

        // Ricordi condivisi: un solo gestore, archivio in tempo reale su Firebase.
        const doodleMemoryModal = document.getElementById('doodleMemoryModal');
        const doodleMemoryName = document.getElementById('doodleMemoryName');
        const doodleMemoryDescription = document.getElementById('doodleMemoryDescription');
        const saveDoodleMemoryBtn = document.getElementById('saveDoodleMemoryBtn');
        const closeDoodleMemoryBtn = document.getElementById('closeDoodleMemoryBtn');
        const openDoodleMemoriesBtn = document.getElementById('openDoodleMemoriesBtn');
        const doodleMemoriesArchive = document.getElementById('doodleMemoriesArchive');
        const closeDoodleMemoriesArchiveBtn = document.getElementById('closeDoodleMemoriesArchiveBtn');
        const doodleMemoriesList = document.getElementById('doodleMemoriesList');

        const openDoodleMemory = (event) => {
            event.preventDefault(); event.stopPropagation();
            if (!doodleMemoryModal || activeDoodleMemoryEditId) return;
            if (!doodleHexEditor.requireValid()) return;
            // Una sola vignetta dei ricordi alla volta: chiudi sempre quella precedente.
            closeDoodleMemoriesArchive();
            closeDoodleMemoryLightbox();
            closeWidgetDoodleModal();
            doodleMemoryModal.classList.add('is-open');
            // Non mettere automaticamente a fuoco i campi: la tastiera si apre solo al tocco.
        };
        // Delegazione: entrambi i pulsanti "+" (barra normale e modalità espansa)
        // aprono sempre la vignetta per conservare il disegno corrente.
        document.addEventListener('click', (event) => {
            const trigger = event.target.closest('.doodle-extra-btn');
            if (!trigger) return;
            openDoodleMemory(event);
        });
        const closeDoodleMemory = () => { if (doodleMemoryModal) doodleMemoryModal.classList.remove('is-open'); };
        if (closeDoodleMemoryBtn) closeDoodleMemoryBtn.addEventListener('click', closeDoodleMemory);
        if (doodleMemoryModal) doodleMemoryModal.addEventListener('click', event => { if (event.target === doodleMemoryModal) closeDoodleMemory(); });

        function renderDoodleMemories(items) {
            if (!doodleMemoriesList) return;
            doodleMemoriesList.replaceChildren();
            if (!items.length) {
                const empty = document.createElement('div');
                empty.className = 'doodle-memories-empty';
                empty.textContent = 'Non avete ancora salvato disegni. Il prossimo ricordo può iniziare da qui.';
                doodleMemoriesList.appendChild(empty);
                return;
            }
            items.forEach((item, index) => {
                const card = document.createElement('article');
                // L'alternanza dipende dall'ordine attuale: dopo una cancellazione
                // tutte le schede si riallineano automaticamente senza lasciare buchi.
                const displayNumber = index + 1;
                card.className = 'doodle-memory-entry ' + (displayNumber % 2 === 1 ? 'is-photo-left' : 'is-photo-right');
                const photoWrap = document.createElement('div');
                photoWrap.className = 'doodle-memory-photo-wrap';
                const img = document.createElement('img');
                img.className = 'doodle-memory-entry-image';
                img.src = item.image;
                img.alt = item.title || 'Disegno salvato';
                img.tabIndex = 0;
                img.setAttribute('role', 'button');
                img.setAttribute('aria-label', 'Ingrandisci il disegno');
                const enlarge = () => openDoodleMemoryLightbox(item.image, item.title || 'Un nostro disegno');
                img.addEventListener('click', enlarge);
                img.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); enlarge(); } });
                photoWrap.appendChild(img);

                const content = document.createElement('div');
                content.className = 'doodle-memory-entry-content';
                const date = document.createElement('div');
                date.className = 'doodle-memory-date';
                date.textContent = item.stamp ? new Date(item.stamp).toLocaleDateString('it-IT', { day: '2-digit', month: 'long', year: 'numeric' }) : 'Data non disponibile';
                const title = document.createElement('h3');
                title.textContent = item.title || 'Un nostro disegno';
                const description = document.createElement('p');
                description.textContent = item.description || 'Un ricordo da conservare insieme.';
                const meta = document.createElement('span');
                meta.className = 'doodle-memory-entry-meta';
                meta.textContent = item.authorRole ? 'Salvato da ' + item.authorRole : 'Un vostro ricordo';

                const actions = document.createElement('div');
                actions.className = 'doodle-memory-actions';
                const makeIconButton = (className, label, icon) => {
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.className = 'doodle-memory-icon-btn liquid-glass-surface ' + className;
                    button.setAttribute('aria-label', label);
                    button.title = label;
                    button.innerHTML = icon;
                    return button;
                };
                const editDrawingBtn = makeIconButton('doodle-memory-edit-drawing-btn', 'Modifica disegno', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></svg>');
                editDrawingBtn.addEventListener('click', () => {
                    if (!widgetDoodleBoard || !widgetDoodleModal || !saveWidgetDoodleBtn) return;
                    // Chiude ogni vignetta dell'archivio e apre direttamente la lavagnetta.
                    if (doodleMemoryModal) doodleMemoryModal.classList.remove('is-open');
                    closeDoodleMemoriesArchive();
                    isApplyingRemoteCloudUpdate = true;
                    try { _origSetItem(STORAGE_KEYS.widgetCanvasData, item.image); }
                    finally { isApplyingRemoteCloudUpdate = false; }
                    openWidgetDoodleModal();
                    // Imposta l'ID dopo l'apertura: il salvataggio aggiornerà questo documento,
                    // senza creare un nuovo ricordo. Nasconde anche entrambi i pulsanti "+".
                    activeDoodleMemoryEditId = item.id;
                    saveWidgetDoodleBtn.dataset.memoryEditId = item.id;
                    saveWidgetDoodleBtn.textContent = 'Salva modifiche';
                    widgetDoodleModal.classList.add('is-editing-memory');
                    widgetDoodleModal.querySelectorAll('.doodle-extra-btn').forEach(button => {
                        button.hidden = true;
                        button.setAttribute('aria-hidden', 'true');
                    });
                });
                const removeBtn = makeIconButton('doodle-memory-delete-btn', 'Rimuovi dai ricordi', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" /></svg>');
                removeBtn.addEventListener('click', async () => {
                    if (!window.confirm('Sei sicuro di voler eliminare questo disegno dai ricordi? Questa azione non può essere annullata.')) return;
                    removeBtn.disabled = true;
                    removeBtn.setAttribute('aria-label', 'Eliminazione in corso');
                    removeBtn.title = 'Eliminazione in corso';
                    try {
                        await firestoreDb.collection('loveAppShared').doc(item.id).delete();
                        await loadDoodleMemories();
                        softVibrate(16);
                    } catch (err) {
                        console.error('Eliminazione ricordo non riuscita:', err);
                        alert('Non è stato possibile eliminare il disegno. Riprova tra poco.');
                        removeBtn.disabled = false;
                        removeBtn.setAttribute('aria-label', 'Rimuovi dai ricordi');
                        removeBtn.title = 'Rimuovi dai ricordi';
                    }
                });
                const makeInlineEditable = (element, field, fallback) => {
                    element.classList.add('doodle-memory-inline-editable');
                    element.contentEditable = 'true';
                    element.setAttribute('role', 'textbox');
                    element.setAttribute('aria-label', field === 'title' ? 'Modifica titolo' : 'Modifica descrizione');
                    element.setAttribute('spellcheck', 'true');
                    element.addEventListener('keydown', event => {
                        if (field === 'title' && event.key === 'Enter') {
                            event.preventDefault();
                            element.blur();
                        }
                    });
                    element.addEventListener('blur', async () => {
                        const nextValue = element.textContent.trim();
                        const normalized = nextValue || fallback;
                        const previous = field === 'title' ? (item.title || fallback) : (item.description || '');
                        if (normalized === previous) {
                            element.textContent = previous;
                            return;
                        }
                        element.classList.add('is-saving');
                        try {
                            await firestoreDb.collection('loveAppShared').doc(item.id).update({
                                [field]: normalized,
                                textUpdatedAt: firebase.firestore.FieldValue.serverTimestamp()
                            });
                            item[field] = normalized;
                            element.textContent = normalized;
                        } catch (err) {
                            console.error('Modifica testo ricordo non riuscita:', err);
                            element.textContent = previous;
                            alert('Non è stato possibile salvare la modifica. Riprova.');
                        } finally {
                            element.classList.remove('is-saving');
                        }
                    });
                };
                makeInlineEditable(title, 'title', 'Un nostro disegno');
                makeInlineEditable(description, 'description', '');
                actions.append(editDrawingBtn, removeBtn);
                content.append(date, title, description, meta, actions);
                card.append(photoWrap, content);
                doodleMemoriesList.appendChild(card);
            });
        }
        const doodleMemoryLightbox = document.getElementById('doodleMemoryLightbox');
        const doodleMemoryLightboxImage = document.getElementById('doodleMemoryLightboxImage');
        const doodleMemoryLightboxTitle = document.getElementById('doodleMemoryLightboxTitle');
        const closeDoodleMemoryLightboxBtn = document.getElementById('closeDoodleMemoryLightboxBtn');
        function openDoodleMemoryLightbox(image, title) {
            if (!doodleMemoryLightbox || !doodleMemoryLightboxImage) return;
            // L'immagine ingrandita sostituisce l'archivio: non deve restare sotto.
            closeDoodleMemoriesArchive();
            closeDoodleMemory();
            closeWidgetDoodleModal();
            doodleMemoryLightboxImage.src = image;
            doodleMemoryLightboxImage.alt = title;
            if (doodleMemoryLightboxTitle) doodleMemoryLightboxTitle.textContent = title;
            doodleMemoryLightbox.classList.add('is-open');
        }
        function closeDoodleMemoryLightbox() {
            if (doodleMemoryLightbox) doodleMemoryLightbox.classList.remove('is-open');
        }
        if (closeDoodleMemoryLightboxBtn) closeDoodleMemoryLightboxBtn.addEventListener('click', closeDoodleMemoryLightbox);
        if (doodleMemoryLightbox) doodleMemoryLightbox.addEventListener('click', event => { if (event.target === doodleMemoryLightbox) closeDoodleMemoryLightbox(); });

        async function loadDoodleMemories() {
            if (!doodleMemoriesList) return;
            doodleMemoriesList.innerHTML = '<div class="doodle-memories-empty">Caricamento dei vostri ricordi…</div>';
            if (!firestoreDb || !firebaseCloudReady || !window.LoveAuth || !window.LoveAuth.role || !hasLoggedUser) {
                doodleMemoriesList.innerHTML = '<div class="doodle-memories-empty">Accedi al profilo per vedere i disegni salvati.</div>';
                return;
            }
            try {
                const snap = await firestoreDb.collection('loveAppShared').where('type', '==', 'drawingMemory').get();
                const items = [];
                snap.forEach(doc => {
                    const data = doc.data() || {};
                    if (typeof data.image === 'string' && data.image.startsWith('data:image/')) {
                        const stamp = data.createdAt && typeof data.createdAt.toMillis === 'function' ? data.createdAt.toMillis() : Number(data.createdAt || 0);
                        items.push({ id: doc.id, image: data.image, title: data.title, description: data.description, authorRole: data.authorRole, memoryNumber: Number(data.memoryNumber) || 0, stamp, createdAt: data.createdAt });
                    }
                });
                // Assegna un numero permanente anche ai ricordi creati prima di questa modifica.
                let nextNumber = items.reduce((max, item) => Math.max(max, item.memoryNumber), 0) + 1;
                const legacyItems = items.filter(item => !item.memoryNumber).sort((a, b) => a.stamp - b.stamp);
                for (const item of legacyItems) {
                    item.memoryNumber = nextNumber++;
                    await firestoreDb.collection('loveAppShared').doc(item.id).update({ memoryNumber: item.memoryNumber });
                }
                items.sort((a,b) => b.stamp - a.stamp);
                renderDoodleMemories(items);
            } catch (err) {
                console.error('Lettura ricordi disegni non riuscita:', err);
                doodleMemoriesList.innerHTML = '<div class="doodle-memories-empty">Non è stato possibile caricare i ricordi. Riprova tra poco.</div>';
            }
        }
        if (openDoodleMemoriesBtn) openDoodleMemoriesBtn.addEventListener('click', async () => {
            if (!doodleMemoriesArchive) return;
            closeDoodleMemory();
            closeDoodleMemoryLightbox();
            closeWidgetDoodleModal();
            doodleMemoriesArchive.classList.add('is-open');
            await loadDoodleMemories();
        });
        const closeDoodleMemoriesArchive = () => { if (doodleMemoriesArchive) doodleMemoriesArchive.classList.remove('is-open'); };
        if (closeDoodleMemoriesArchiveBtn) closeDoodleMemoriesArchiveBtn.addEventListener('click', closeDoodleMemoriesArchive);
        if (doodleMemoriesArchive) doodleMemoriesArchive.addEventListener('click', event => { if (event.target === doodleMemoriesArchive) closeDoodleMemoriesArchive(); });

        if (saveDoodleMemoryBtn && widgetDoodleBoard) {
            saveDoodleMemoryBtn.addEventListener('click', async () => {
                if (!doodleHexEditor.requireValid()) return;
                const authUser = window.LoveAuth && window.LoveAuth.auth ? window.LoveAuth.auth.currentUser : (window.firebase && firebase.auth ? firebase.auth().currentUser : null);
                if (!firestoreDb || !firebaseCloudReady || !authUser || !window.LoveAuth || !window.LoveAuth.role || !hasLoggedUser) {
                    alert('Salvataggio non disponibile: la sessione Firebase non è attiva. Esci dal profilo, rientra e riprova.');
                    return;
                }
                saveDoodleMemoryBtn.disabled = true;
                const originalText = saveDoodleMemoryBtn.textContent;
                saveDoodleMemoryBtn.textContent = 'Salvataggio…';
                try {
                    const compactCanvas = document.createElement('canvas');
                    const sourceWidth = widgetDoodleBoard.width || 320, sourceHeight = widgetDoodleBoard.height || 260;
                    let image = '';
                    for (const scale of [1, 0.8, 0.65, 0.5, 0.4]) {
                        compactCanvas.width = Math.max(1, Math.round(sourceWidth * scale));
                        compactCanvas.height = Math.max(1, Math.round(sourceHeight * scale));
                        const ctx = compactCanvas.getContext('2d');
                        if (!ctx) throw new Error('Canvas non disponibile su questo dispositivo.');
                        ctx.clearRect(0, 0, compactCanvas.width, compactCanvas.height);
                        ctx.drawImage(widgetDoodleBoard, 0, 0, compactCanvas.width, compactCanvas.height);
                        image = compactCanvas.toDataURL('image/jpeg', 0.86);
                        if (image.length < 650000) break;
                    }
                    if (!image || image.length >= 700000) throw new Error('Il disegno è troppo grande. Riduci i dettagli e riprova.');
                    const existing = await firestoreDb.collection('loveAppShared').where('type', '==', 'drawingMemory').get();
                    let memoryNumber = 0;
                    existing.forEach(doc => { memoryNumber = Math.max(memoryNumber, Number((doc.data() || {}).memoryNumber) || 0); });
                    memoryNumber += 1;
                    const memoryRef = firestoreDb.collection('loveAppShared').doc();
                    await memoryRef.set({
                        type: 'drawingMemory', image, memoryNumber,
                        title: (doodleMemoryName && doodleMemoryName.value.trim()) || 'Un nostro disegno',
                        description: doodleMemoryDescription ? doodleMemoryDescription.value.trim() : '',
                        authorRole: window.LoveAuth.role,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                    const confirmed = await memoryRef.get({ source: 'server' });
                    if (!confirmed.exists || (confirmed.data() || {}).type !== 'drawingMemory' || Number((confirmed.data() || {}).memoryNumber) !== memoryNumber) throw new Error('Firebase non ha confermato il ricordo.');
                    closeDoodleMemory();
                    if (doodleMemoryName) doodleMemoryName.value = '';
                    if (doodleMemoryDescription) doodleMemoryDescription.value = '';
                    softVibrate(16);
                    window.EmmaNotifications?.notify('memory','memory_'+memoryRef.id);
                    alert('Disegno aggiunto ai vostri ricordi!');
                } catch (err) {
                    console.error('Salvataggio ricordo non riuscito:', err);
                    const code = err && err.code ? ' (' + err.code + ')' : '';
                    alert('Il disegno NON è stato salvato. ' + (err && err.message ? err.message : 'Errore sconosciuto.') + code);
                } finally {
                    saveDoodleMemoryBtn.disabled = false;
                    saveDoodleMemoryBtn.textContent = originalText;
                }
            });
        }
        const downloadWidgetDoodleBtn = document.getElementById('downloadWidgetDoodleBtn');
        if (downloadWidgetDoodleBtn && widgetDoodleBoard) {
            downloadWidgetDoodleBtn.addEventListener('click', () => {
                if (!doodleHexEditor.requireValid()) return;
                try {
                    const link = document.createElement('a');
                    link.href = widgetDoodleBoard.toDataURL('image/png');
                    link.download = 'love-me-disegno-' + new Date().toISOString().slice(0, 10) + '.png';
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    softVibrate(16);
                } catch (err) { alert('Non è stato possibile salvare il disegno. Riprova.'); }
            });
        }

        // =====================================================================
        // PROFILO UTENTE + GESTIONE STATO OCCUPATO EMMA / ANDREA
        // =====================================================================
        function syncWelcomeGateLocks() {
            whoChoiceBtns.forEach((btn) => {
                btn.classList.remove('is-taken');
                btn.disabled = false;
            });
        }

        function loadProfileForUser(userName) {
            currentUser = userName;
            profileDisplayName.textContent = localStorage.getItem('loveMe_displayName_' + userName) || userName;
            if (profileRoleValue) profileRoleValue.textContent = userName;
            const savedPhoto = localStorage.getItem(STORAGE_KEYS.profilePhotoPrefix + userName);
            if (savedPhoto) {
                profileAvatarImg.src = savedPhoto;
                profileAvatarImg.classList.add('has-photo');
                profileAvatarPlaceholder.classList.add('is-hidden');
            } else {
                profileAvatarImg.removeAttribute('src');
                profileAvatarImg.classList.remove('has-photo');
                profileAvatarPlaceholder.classList.remove('is-hidden');
            }
            renderCoupleAvatars();
            renderThoughtsAndVisibility();
            if (localStorage.getItem(STORAGE_KEYS.widgetLocationPerm) === 'granted') {
                ensureLocationWatcherStarted();
            }
        }

        function enterAppAsUser(userName, animateButton = true) {
            if (!window.LoveAuth || window.LoveAuth.role !== userName) {
                throw new Error("Accesso non autenticato per il profilo selezionato.");
            }
            hasLoggedUser = true;
            startFirebaseRealtimeSync();
            loadProfileForUser(userName);
            window.EmmaNotifications?.restore().then(()=>syncWidgetPermissionsUi());

            if (animateButton) {
                whoChoiceBtns.forEach((btn) => {
                    btn.classList.toggle('is-picked', btn.dataset.user === userName);
                });
                softVibrate(22);
                setTimeout(() => {
                    welcomeGate.classList.add('is-dismissed');
                    evaluateStreakIntegrity(false);
                }, 170);
            } else {
                welcomeGate.classList.add('is-dismissed');
                evaluateStreakIntegrity(false);
            }
        }

        // Ripristina l'autenticazione se il browser non ha caricato auth.js o gli SDK Firebase.
        let loveAuthLoadPromise = null;
        function loadLoginScript(src) {
            return new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = src;
                script.onload = resolve;
                script.onerror = () => reject(new Error('Impossibile caricare il componente di accesso: ' + src));
                document.head.appendChild(script);
            });
        }
        async function ensureLoveAuth() {
            if (window.LoveAuth && typeof window.LoveAuth.signIn === 'function') return window.LoveAuth;
            if (loveAuthLoadPromise) return loveAuthLoadPromise;
            loveAuthLoadPromise = (async () => {
                const firebaseBase = 'https://www.gstatic.com/firebasejs/10.14.1/';
                if (!window.firebase || !firebase.apps || !firebase.apps.length) {
                    await loadLoginScript(firebaseBase + 'firebase-app-compat.js');
                }
                if (!window.firebase.auth) await loadLoginScript(firebaseBase + 'firebase-auth-compat.js');
                if (!window.firebase.firestore) await loadLoginScript(firebaseBase + 'firebase-firestore-compat.js');
                if (!window.LoveAuth || typeof window.LoveAuth.signIn !== 'function') {
                    await loadLoginScript('./auth.js?v=login-recovery-1');
                }
                if (!window.LoveAuth || typeof window.LoveAuth.signIn !== 'function') {
                    throw new Error('Il sistema di accesso non si è inizializzato. Ricarica la pagina e riprova.');
                }
                return window.LoveAuth;
            })().catch(error => {
                loveAuthLoadPromise = null;
                throw error;
            });
            return loveAuthLoadPromise;
        }

        // Un solo tentativo di accesso alla volta: evita richieste Firebase
        // concorrenti se vengono toccati rapidamente più pulsanti su iPhone.
        let profileSignInInProgress = false;

        // Indicatore visibile mentre viene verificato e aperto il profilo.
        let profileLoadingIndicator = null;
        function showProfileLoading() {
            if (!profileLoadingIndicator) {
                profileLoadingIndicator = document.createElement('div');
                profileLoadingIndicator.className = 'profile-loading-indicator';
                profileLoadingIndicator.setAttribute('role', 'status');
                profileLoadingIndicator.setAttribute('aria-label', 'Accesso in corso');
                profileLoadingIndicator.innerHTML = '<span class="profile-loading-spinner"></span>';
                document.body.appendChild(profileLoadingIndicator);
            }
            profileLoadingIndicator.classList.add('is-visible');
        }
        function hideProfileLoading() {
            if (profileLoadingIndicator) profileLoadingIndicator.classList.remove('is-visible');
        }

        whoChoiceBtns.forEach((btn) => {
            btn.addEventListener('click', async () => {
                if (profileSignInInProgress || btn.classList.contains('is-taken') || btn.disabled) return;
                const role = btn.dataset.user;
                profileSignInInProgress = true;
                whoChoiceBtns.forEach(choice => { choice.disabled = true; });
                showProfileLoading();
                try {
                    const loveAuth = await ensureLoveAuth();
                    await loveAuth.signIn(role);
                    enterAppAsUser(role, true);
                } catch (error) {
                    console.error('Love Me profile entry error:', error);
                    const message = error && error.message ? error.message : 'Impossibile entrare. Controlla la connessione e riprova.';
                    alert(message);
                } finally {
                    hideProfileLoading();
                    profileSignInInProgress = false;
                    whoChoiceBtns.forEach(choice => { choice.disabled = false; });
                    syncWelcomeGateLocks();
                }
            });
        });

        const switchUserBtn = document.getElementById('switchUserBtn');
        if (switchUserBtn) {
            switchUserBtn.addEventListener('click', async () => {
                hasLoggedUser = false;
                stopLocationWatcher();
                stopFirebaseRealtimeSync();
                pendingNoteNotifications.clear();
                pendingReactionNotifications.clear();
                await window.EmmaNotifications?.deactivate();
                try {
                    await window.LoveAuth.release();
                    hasLoggedUser = false;
                    closeProfileDrawer();
                    syncWelcomeGateLocks();
                    whoChoiceBtns.forEach((btn) => btn.classList.remove('is-picked'));
                    document.documentElement.classList.remove('emma-session-restored');
                    welcomeGate.classList.remove('is-dismissed');
                    softVibrate(14);
                } catch (e) {
                    // Anche senza rete l'uscita locale avviene; il blocco remoto
                    // scadrà automaticamente entro 90 secondi.
                    closeProfileDrawer();
                    whoChoiceBtns.forEach((btn) => btn.classList.remove('is-picked'));
                    welcomeGate.classList.remove('is-dismissed');
                    alert("Sessione locale chiusa. Se il dispositivo era offline, il profilo potrebbe restare occupato fino a 90 secondi. " + (e.message || ""));
                }
            });
        }

        function notifyParentProfileOverlay(isOpen) {
            try {
                if (window.parent && window.parent !== window) {
                    window.parent.postMessage({ type: 'emma:profile-overlay', open: Boolean(isOpen) }, location.origin);
                }
            } catch (error) {}
        }

        function openProfileDrawer() {
            profileDrawerPanel.style.transform = '';
            profileDrawerBackdrop.style.opacity = '';
            profileDrawerBackdrop.classList.add('is-open');
            profileDrawerPanel.classList.add('is-open');
            notifyParentProfileOverlay(true);
            softVibrate(14);
        }

        function closeProfileDrawer() {
            profileDrawerPanel.classList.remove('is-dragging');
            profileDrawerBackdrop.classList.remove('is-dragging');
            profileDrawerPanel.style.transform = '';
            profileDrawerBackdrop.style.opacity = '';
            profileDrawerBackdrop.classList.remove('is-open');
            profileDrawerPanel.classList.remove('is-open');
            notifyParentProfileOverlay(false);
            const mainDock=document.querySelector('.liquid-dock-container');
            if(mainDock){mainDock.classList.remove('is-hidden','hidden');mainDock.style.removeProperty('display');mainDock.style.removeProperty('visibility');mainDock.style.removeProperty('opacity');mainDock.style.removeProperty('transform');}
            softVibrate(10);
        }

        const profileSettingsMenu = document.getElementById('profileSettingsMenu');
        const profileSettingsDetail = document.getElementById('profileSettingsDetail');
        const profileSettingsDetailTitle = document.getElementById('profileSettingsDetailTitle');
        const profileSettingsDetailBody = document.getElementById('profileSettingsDetailBody');
        const profileSettingsBack = document.getElementById('profileSettingsBack');
        const PROFILE_PREFS = 'loveMe_profilePreferences_v1';
        const SPECIAL_DATES_KEY = 'loveMe_specialDates_v1';
        const TRASH_NOTES_KEY = 'loveMe_deletedNotes_v1';
        const readProfilePrefs = () => { try { return JSON.parse(localStorage.getItem(PROFILE_PREFS) || '{}'); } catch(e) { return {}; } };
        const writeProfilePrefs = (patch) => { const p = {...readProfilePrefs(), ...patch}; localStorage.setItem(PROFILE_PREFS, JSON.stringify(p)); return p; };
        const readList = (key) => { try { const v=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(v)?v:[]; } catch(e){ return []; } };
        function profileSwitch(inputAttributes,checked){
          return `<span class="profile-switch"><input type="checkbox" role="switch" ${inputAttributes} ${checked?'checked':''}><span class="profile-switch-track" aria-hidden="true"></span></span>`;
        }
        function renderNotificationGroups(categories,prefs){
          const icons={thought:'💭',reaction:'💗',spark:'✨',note:'📝',photo:'📷',voice:'🎙️',mood:'😊',drawing:'🎨',memory:'🖼️',album:'📖',wishlist:'⭐',garden:'🌱',date:'📅',film:'🎬',kitchen:'🍳'};
          return [
            ['preset','Notifiche preimpostate','Attive inizialmente',true,'🔔'],
            ['optional','Notifiche facoltative','Widget e altre attività',false,'✨']
          ].map(([group,title,subtitle,defaultEnabled,icon])=>{
            const entries=categories.filter(([, , ,enabled])=>enabled===defaultEnabled);
            const count=entries.filter(([id])=>prefs[id]).length;
            const rows=entries.map(([id,name,description])=>`<label class="profile-permission-toggle profile-notification-row"><span class="profile-notification-icon" aria-hidden="true">${icons[id]||'🔔'}</span><span class="profile-notification-copy"><strong>${name}</strong><small>${description}</small></span>${profileSwitch('data-notification-kind="'+id+'"',prefs[id])}</label>`).join('');
            return `<div class="profile-notification-group"><button type="button" class="profile-notification-heading" data-notification-group="${group}" aria-expanded="false" aria-controls="notification-group-${group}"><span class="profile-notification-group-icon" aria-hidden="true">${icon}</span><span class="profile-notification-heading-text"><strong>${title}</strong><small>${subtitle}</small><span class="profile-notification-count" data-notification-count>${count}/${entries.length} attive</span></span><span class="profile-notification-chevron" aria-hidden="true"></span></button><div class="profile-notification-panel" id="notification-group-${group}" inert><div class="profile-notification-list">${rows}</div></div></div>`;
          }).join('');
        }
        function updateNotificationGroupCount(input){
          const group=input.closest('.profile-notification-group');
          if(!group)return;
          const all=Array.from(group.querySelectorAll('[data-notification-kind]'));
          group.querySelector('[data-notification-count]').textContent=all.filter(el=>el.checked).length+'/'+all.length+' attive';
        }
        const profileSections = {
          account: ['Il tuo profilo', () => {
            const authUser = window.firebase && firebase.auth ? firebase.auth().currentUser : null;
            const created = authUser && authUser.metadata && authUser.metadata.creationTime ? new Date(authUser.metadata.creationTime).toLocaleDateString('it-IT') : 'Non disponibile';
            const alias=localStorage.getItem('loveMe_displayName_'+currentUser)||currentUser||'';
            return `<label class="profile-setting-label">Nome visualizzato<input class="profile-setting-input" id="profileAliasInput" maxlength="28" value="${escapeHtmlText(alias)}"></label><button class="profile-setting-action" data-profile-action="save-alias">Salva nome</button><div class="profile-setting-row"><span>Profilo attivo</span><strong>${escapeHtmlText(currentUser||'—')}</strong></div><div class="profile-setting-row"><span>Account creato</span><strong>${created}</strong></div><p class="profile-setting-note">La foto si modifica toccando l'immagine in alto. Il nome visualizzato non cambia le credenziali di accesso.</p>`;
          }],
          appearance: ["Aspetto dell'app", () => {
            const p=readProfilePrefs(),ink=localStorage.getItem(STORAGE_KEYS.inkMode)||'default';
            const primary=localStorage.getItem(STORAGE_KEYS.primaryColor)||'#F4A8C4',secondary=localStorage.getItem(STORAGE_KEYS.secondaryColor)||'#E56B9A';
            return `<div class="profile-setting-color-pair"><div><span class="profile-setting-label">Colore primario</span><span class="profile-setting-color-dot" style="background:${primary}"></span><strong>${primary}</strong></div><div><span class="profile-setting-label">Colore secondario</span><span class="profile-setting-color-dot" style="background:${secondary}"></span><strong>${secondary}</strong></div></div><button type="button" class="profile-setting-action" data-profile-action="open-app-colors">🎨 Personalizza i colori dell'app</button><div><div class="profile-setting-label">Colore del testo</div><div class="profile-ink-options"><button type="button" data-profile-ink="white" class="${ink==='white'?'is-selected':''}">Testo bianco</button><button type="button" data-profile-ink="black" class="${ink==='black'?'is-selected':''}">Testo nero</button></div></div><label class="profile-setting-label">Dimensione del testo<select id="profileFontScale" class="profile-setting-select"><option value="0.9">Piccolo</option><option value="1">Normale</option><option value="1.1">Grande</option><option value="1.2">Molto grande</option></select></label><label class="profile-setting-label">Stile dei pulsanti<select id="profileButtonStyle" class="profile-setting-select"><option value="rounded">Arrotondati</option><option value="soft">Morbidi</option><option value="square">Squadrati</option></select></label><label class="profile-setting-row"><span>Riduci animazioni</span>${profileSwitch('id="profileReduceMotion"',!!p.reduceMotion)}</label><p class="profile-setting-note">Il colore primario modifica sfondo e superfici; quello secondario dettagli e contorni. Le modifiche vengono salvate su questo dispositivo.</p>`;
          }],
          permissions: ['Permessi', () => {
             const p=readProfilePrefs();
             const notificationState=window.EmmaNotifications?.label()||'Non disponibili';
             const notificationPrefs=window.EmmaNotifications?.getPrefs()||{};
             const notificationRows=renderNotificationGroups(window.EmmaNotifications?.categories||[],notificationPrefs);
             const locationState=localStorage.getItem(STORAGE_KEYS.widgetLocationPerm)||'non ancora richiesto';
             return `<div class="profile-permission-card"><div class="profile-permission-heading"><span>🔔</span><div><strong>Notifiche</strong><small>Avvisi anche quando Emma è chiusa</small></div><b>${notificationState}</b></div><button type="button" class="profile-setting-action" data-profile-action="enable-notifications">Attiva / gestisci notifiche</button><button type="button" class="profile-setting-action" data-profile-action="test-notifications">Invia notifica di prova</button><button type="button" class="profile-setting-action" data-profile-action="disable-notifications">Disattiva su questo dispositivo</button></div><div class="profile-notification-preferences"><div class="profile-notification-intro"><strong>Quali notifiche vuoi ricevere?</strong><small>Preferenze di questo dispositivo. Il testo dei messaggi rimane privato.</small></div>${notificationRows}</div><div class="profile-permission-card"><div class="profile-permission-heading"><span>📍</span><div><strong>Posizione</strong><small>Necessaria per la distanza in tempo reale</small></div><b>${locationState}</b></div><button type="button" class="profile-setting-action" data-profile-action="enable-location">Attiva / gestisci posizione</button></div><label class="profile-permission-toggle"><span><strong>Vibrazione</strong><small>Feedback quando tocchi i pulsanti</small></span>${profileSwitch('id="profileVibration"',p.vibration!==false)}</label><p class="profile-setting-note">Notifiche e posizione vengono autorizzate dal browser. Se le hai bloccate in precedenza, modifica il permesso dalle impostazioni del browser o del dispositivo.</p>`;
           }],

          management: ["Gestione dell'app", () => {
             let bytes=0; for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);const v=localStorage.getItem(k)||'';bytes+=(k.length+v.length)*2;}
             return `<div class="profile-setting-row"><span>Spazio locale stimato</span><strong>${(bytes/1024).toFixed(1)} KB</strong></div><button type="button" class="profile-setting-action profile-setting-action-primary" data-profile-action="clear-cache-and-refresh">↻ Svuota cache e ricarica l'app</button><button type="button" class="profile-setting-action" data-profile-action="backup">Crea backup locale</button><button type="button" class="profile-setting-action" data-profile-action="restore">Ripristina da backup</button><button type="button" class="profile-setting-action" data-profile-action="show-trash">Cestino note</button><p class="profile-setting-note">Un solo comando forza il controllo degli aggiornamenti, rimuove le copie obsolete delle risorse dell'app e ricarica la pagina con un indirizzo aggiornato. La cache generale di Chrome resta gestita dal browser.</p>`;
           }],

          dates: ['Date speciali', () => {
            const dates=readList(SPECIAL_DATES_KEY);
            const anniversary=localStorage.getItem(STORAGE_KEYS.anniversaryDate);
            const visibleDates=[...(anniversary?[{name:'Anniversario di fidanzamento',date:anniversary,isAnniversary:true}]:[]),...dates.map((d,index)=>({...d,index})).filter(d=>!(anniversary&&d.name.toLocaleLowerCase()==='anniversario di fidanzamento'&&d.date===anniversary))].sort((a,b)=>a.date.localeCompare(b.date));
            return `<label class="profile-setting-label">Nome della ricorrenza<input id="specialDateName" class="profile-setting-input" maxlength="40" placeholder="Es. Primo viaggio insieme"></label><input id="specialDateValue" type="hidden"><div class="profile-setting-label">Data<button type="button" id="specialDatePickerBtn" class="profile-setting-input emma-date-trigger">Scegli la data</button></div><button class="profile-setting-action" data-profile-action="add-special-date">＋ Aggiungi data speciale</button><div class="profile-setting-list">${visibleDates.length?visibleDates.map(d=>`<div class="profile-setting-item"><span><strong>${escapeHtmlText(d.name)}</strong><br>${escapeHtmlText(d.date)}</span>${d.isAnniversary?'<small>Data principale</small>':`<button data-profile-action="remove-special-date" data-index="${d.index}">Rimuovi</button>`}</div>`).join(''):'<p class="profile-setting-note">Non hai ancora aggiunto date speciali.</p>'}</div><p class="profile-setting-note">Puoi aggiungere tutte le ricorrenze che vuoi e rimuoverle quando preferisci.</p>`;
          }],
          info: ['Informazioni e attività', () => {
            return `<div class="profile-setting-row"><span>Applicazione</span><strong>Love Me</strong></div><div class="profile-setting-row"><span>Versione installata</span><strong>1.00.358</strong></div><div class="profile-setting-row"><span>Lingua</span><strong>Italiano</strong></div><button class="profile-setting-action" data-profile-action="check-updates">Controlla aggiornamenti</button><p class="profile-setting-note">Il controllo verifica se è disponibile una nuova versione dell'app installata.</p>`;
          }]
        };
        function applyProfileVisualPrefs(){
          const p=readProfilePrefs(), root=document.documentElement;
          root.style.setProperty('--profile-font-scale',p.fontScale||'1');
          root.style.setProperty('--profile-button-radius',p.buttonStyle==='square'?'7px':p.buttonStyle==='soft'?'15px':'999px');
          document.body.classList.toggle('profile-reduce-motion',!!p.reduceMotion);
        }
        function showProfileMenu(){profileSettingsDetail.hidden=true;profileSettingsMenu.hidden=false;profileSettingsDetailTitle.textContent='';}
        function renderProfileSection(key){
          const section=profileSections[key]; if(!section)return;
          profileSettingsDetailTitle.textContent=section[0];
          profileSettingsDetailBody.classList.toggle('profile-permissions-detail',key==='permissions');
          profileSettingsDetailBody.innerHTML=section[1]();
          profileSettingsMenu.hidden=true; profileSettingsDetail.hidden=false;
          const p=readProfilePrefs();
          const scale=document.getElementById('profileFontScale'); if(scale){scale.value=p.fontScale||'1';scale.onchange=()=>{writeProfilePrefs({fontScale:scale.value});applyProfileVisualPrefs();};}
          const style=document.getElementById('profileButtonStyle'); if(style){style.value=p.buttonStyle||'rounded';style.onchange=()=>{writeProfilePrefs({buttonStyle:style.value});applyProfileVisualPrefs();};}
          const motion=document.getElementById('profileReduceMotion'); if(motion)motion.onchange=()=>{writeProfilePrefs({reduceMotion:motion.checked});applyProfileVisualPrefs();};
          profileSettingsDetailBody.querySelectorAll('[data-profile-ink]').forEach(btn=>btn.onclick=()=>{localStorage.setItem(STORAGE_KEYS.inkMode,btn.dataset.profileInk);commitAppColors(true);profileSettingsDetailBody.querySelectorAll('[data-profile-ink]').forEach(x=>x.classList.toggle('is-selected',x===btn));});
          syncWidgetPermissionsUi();
          if(key==='dates'){
            const dateInput=document.getElementById('specialDateValue');
            const dateBtn=document.getElementById('specialDatePickerBtn');
            const formatDate=value=>{if(!value)return 'Scegli la data';const [y,m,d]=value.split('-').map(Number);return new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long',year:'numeric'}).format(new Date(y,m-1,d));};
            dateBtn?.addEventListener('click',()=>openEmmaDatePicker(dateInput.value,value=>{dateInput.value=value;dateBtn.textContent=formatDate(value);},true));
          }
        }
        function downloadLoveMeBackup(){
          const data={app:'Love Me',exportedAt:new Date().toISOString(),localStorage:Object.fromEntries(Array.from({length:localStorage.length},(_,i)=>{const k=localStorage.key(i);return [k,localStorage.getItem(k)];}))};
          const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
          const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='love-me-backup.json';a.click();URL.revokeObjectURL(url);
        }
        function exportLoveMeData(){downloadLoveMeBackup();}
        function downloadTextFile(name,textValue,type='application/json'){const blob=new Blob([textValue],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
         profileSettingsMenu.addEventListener('click',(event)=>{
           const btn=event.target.closest('[data-profile-section]');
           if(!btn || !profileSettingsMenu.contains(btn)) return;
           renderProfileSection(btn.dataset.profileSection);
         });
        profileSettingsBack.addEventListener('click',showProfileMenu);
        profileSettingsDetailBody.addEventListener('change',async(e)=>{
          const input=e.target.closest('[data-notification-kind]');if(!input)return;
          const previous=!input.checked;const all=[...profileSettingsDetailBody.querySelectorAll('[data-notification-kind]')];all.forEach(el=>el.disabled=true);
          updateNotificationGroupCount(input);
          try{if(!await window.EmmaNotifications?.setPreference(input.dataset.notificationKind,input.checked))throw Error('Preferenza non salvata.');}
          catch(error){input.checked=previous;alert(error.message||'Riprova con una connessione attiva.');}
          finally{all.forEach(el=>el.disabled=false);updateNotificationGroupCount(input);}
        });
        profileSettingsDetailBody.addEventListener('click',async(e)=>{
          const groupButton=e.target.closest('[data-notification-group]');
          if(groupButton){
            const open=groupButton.getAttribute('aria-expanded')!=='true';
            const panel=document.getElementById(groupButton.getAttribute('aria-controls'));
            if(panel){groupButton.setAttribute('aria-expanded',String(open));panel.inert=!open;}
            return;
          }
          const btn=e.target.closest('[data-profile-action]');if(!btn)return;
          const action=btn.dataset.profileAction;
          if(action==='open-app-colors'&&appColorVignette){
            appColorVignette.classList.add('is-open');
            requestAnimationFrame(()=>{if(svColorArea)cachedSvRect=svColorArea.getBoundingClientRect();if(hueSliderTrack)cachedHueRect=hueSliderTrack.getBoundingClientRect();syncCustomPickerUiOnly();cachedSvRect=null;cachedHueRect=null;});
            softVibrate(14);
          }
          if(action==='save-alias'){const v=(document.getElementById('profileAliasInput').value||'').trim();if(!v)return;localStorage.setItem('loveMe_displayName_'+currentUser,v);profileDisplayName.textContent=v;}
          if(action==='enable-notifications'){await promptBrowserNotificationsNow(true);renderProfileSection('permissions');}
          if(action==='test-notifications'){await testEmmaNotification();renderProfileSection('permissions');}
          if(action==='disable-notifications'){await window.EmmaNotifications?.deactivate();await syncWidgetPermissionsUi();renderProfileSection('permissions');}
          if(action==='enable-location'){const r=await promptBrowserGeolocationNow(true);if(r==='granted')ensureLocationWatcherStarted();await syncWidgetPermissionsUi();renderProfileSection('permissions');}
          if(action==='add-special-date'){const name=document.getElementById('specialDateName').value.trim(),date=document.getElementById('specialDateValue').value;if(!name||!date){alert('Inserisci il nome e scegli una data.');return;}if(name.toLocaleLowerCase()==='anniversario di fidanzamento'){alert('Questa data viene gestita automaticamente dalla data principale del fidanzamento.');return;}const list=readList(SPECIAL_DATES_KEY);list.push({name,date});list.sort((x,y)=>x.date.localeCompare(y.date));localStorage.setItem(SPECIAL_DATES_KEY,JSON.stringify(list));renderProfileSection('dates');}
          if(action==='remove-special-date'){const list=readList(SPECIAL_DATES_KEY);list.splice(Number(btn.dataset.index),1);localStorage.setItem(SPECIAL_DATES_KEY,JSON.stringify(list));renderProfileSection('dates');}
          if(action==='backup'||action==='export-data')downloadLoveMeBackup();
          if(action==='restore')document.getElementById('profileRestoreInput').click();
           if(action==='clear-cache-and-refresh'){
             if(!confirm('Aggiornare Love Me? Il browser controllerà e installerà la versione più recente dell’app, poi ricaricherà la pagina. Ricordi, impostazioni, accesso e dati Firebase resteranno invariati. La cache generale di Chrome non può essere cancellata da un sito.'))return;
             btn.disabled=true;btn.textContent='Aggiornamento in corso…';
             try{
               if('serviceWorker' in navigator){
                 let registration=await navigator.serviceWorker.getRegistration();
                 if(!registration){
                   registration=await navigator.serviceWorker.register('./sw.js');
                 }
                 const previousController=navigator.serviceWorker.controller;
                 let installingWorker=null;
                 const updateFound=new Promise(resolve=>{
                   const onFound=()=>{
                     installingWorker=registration.installing;
                     if(!installingWorker){resolve();return;}
                     installingWorker.addEventListener('statechange',()=>{
                       if(installingWorker.state==='activated'||installingWorker.state==='redundant')resolve();
                     });
                   };
                   registration.addEventListener('updatefound',onFound,{once:true});
                   setTimeout(resolve,8000);
                 });
                 await registration.update();
                 if(registration.installing){
                   installingWorker=registration.installing;
                   await Promise.race([
                     new Promise(resolve=>{
                       if(installingWorker.state==='activated'||installingWorker.state==='redundant'){resolve();return;}
                       installingWorker.addEventListener('statechange',()=>{
                         if(installingWorker.state==='activated'||installingWorker.state==='redundant')resolve();
                       });
                     }),
                     new Promise(resolve=>setTimeout(resolve,12000))
                   ]);
                 }else{
                   await Promise.race([updateFound,new Promise(resolve=>setTimeout(resolve,1500))]);
                 }
                 if(registration.waiting){
                   registration.waiting.postMessage({type:'SKIP_WAITING'});
                 }
                 if(previousController&&navigator.serviceWorker.controller!==previousController){
                   await Promise.race([
                     new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true})),
                     new Promise(resolve=>setTimeout(resolve,4000))
                   ]);
                 }
               }
             }catch(error){console.warn('Aggiornamento forzato:',error);}
             sessionStorage.setItem('loveMe_reopenProfileManagementAfterRefresh','1');
             const refreshUrl=new URL(location.href);
             refreshUrl.searchParams.set('app-refresh',String(Date.now()));
             location.replace(refreshUrl.href);
           }
          if(action==='show-trash'){const trash=readList(TRASH_NOTES_KEY);profileSettingsDetailTitle.textContent='Cestino note';profileSettingsDetailBody.innerHTML=trash.length?trash.map((n,i)=>`<div class="profile-setting-item"><span>${escapeHtmlText(n.text)}<br><small>${new Date(n.deletedAt).toLocaleString('it-IT')}</small></span><button data-profile-action="restore-note" data-index="${i}">Recupera</button></div>`).join(''):'<p class="profile-setting-note">Il cestino è vuoto.</p>';}
          if(action==='restore-note'){const trash=readList(TRASH_NOTES_KEY),item=trash.splice(Number(btn.dataset.index),1)[0];if(item){delete item.deletedAt;const notes=getSavedNotes();notes.unshift(item);setSavedNotes(notes);localStorage.setItem(TRASH_NOTES_KEY,JSON.stringify(trash));}renderProfileSection('management');}
          if(action==='clear-profile-data'){if(!confirm('Vuoi davvero cancellare i dati locali di Love Me? Prima crea un backup se vuoi conservarli.'))return;for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&(k.startsWith('loveApp_')||k.startsWith('loveMe_')))localStorage.removeItem(k);}alert('Dati locali Love Me cancellati. La pagina verrà ricaricata.');location.reload();}
        });
        document.getElementById('profileRestoreInput').addEventListener('change',async(e)=>{
          const file=e.target.files&&e.target.files[0];if(!file)return;
          try{const data=JSON.parse(await file.text());if(data.app!=='Love Me'||!data.localStorage||typeof data.localStorage!=='object')throw new Error('Backup non valido');if(!confirm('Il ripristino sovrascriverà i dati presenti nel backup; gli altri dati locali non inclusi nel file resteranno invariati. Continuare?'))return;Object.keys(data.localStorage).forEach(k=>{if(k.startsWith('loveApp_')||k.startsWith('loveMe_'))localStorage.setItem(k,data.localStorage[k]);});alert('Backup ripristinato. La pagina verrà ricaricata.');location.reload();}catch(err){alert('Impossibile leggere il backup: file non valido.');}finally{e.target.value='';}
        });
        applyProfileVisualPrefs();
        // Dopo l'aggiornamento manuale riapre il pannello nel punto in cui l'utente si trovava.
        if (sessionStorage.getItem('loveMe_reopenProfileManagementAfterRefresh') === '1') {
          sessionStorage.removeItem('loveMe_reopenProfileManagementAfterRefresh');
          requestAnimationFrame(() => {
            openProfileDrawer();
            renderProfileSection('management');
          });
        }
        if (resetAppColorsBtn) resetAppColorsBtn.addEventListener('click', () => {
            if (!window.confirm('Vuoi ripristinare i colori predefiniti dell’app?')) return;
            localStorage.removeItem(STORAGE_KEYS.primaryColor);
            localStorage.removeItem(STORAGE_KEYS.secondaryColor);
            localStorage.removeItem(STORAGE_KEYS.inkMode);
            window.location.reload();
        });
        openProfileBtn.addEventListener('click', openProfileDrawer);
        closeProfileBtn.addEventListener('click', closeProfileDrawer);
        profileDrawerBackdrop.addEventListener('click', closeProfileDrawer);

        // Chiusura fluida con trascinamento verso sinistra senza scatti
        let drawerStartX = 0;
        let drawerStartY = 0;
        let drawerDeltaX = 0;
        let isDraggingDrawer = false;
        let drawerAxisLocked = null;

        profileDrawerPanel.addEventListener('touchstart', (e) => {
            if (!profileDrawerPanel.classList.contains('is-open')) return;
            drawerStartX = e.touches[0].clientX;
            drawerStartY = e.touches[0].clientY;
            drawerDeltaX = 0;
            drawerAxisLocked = null;
            isDraggingDrawer = true;
        }, { passive: true });

        profileDrawerPanel.addEventListener('touchmove', (e) => {
            if (!isDraggingDrawer) return;
            const dx = e.touches[0].clientX - drawerStartX;
            const dy = e.touches[0].clientY - drawerStartY;

            if (!drawerAxisLocked) {
                if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
                drawerAxisLocked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
                if (drawerAxisLocked === 'x') {
                    profileDrawerPanel.classList.add('is-dragging');
                    profileDrawerBackdrop.classList.add('is-dragging');
                }
            }

            if (drawerAxisLocked === 'x') {
                drawerDeltaX = Math.min(0, dx);
                const panelWidth = profileDrawerPanel.offsetWidth || 320;
                const progress = Math.max(0, 1 + drawerDeltaX / panelWidth);
                profileDrawerPanel.style.transform = `translate3d(${drawerDeltaX}px, 0, 0)`;
                profileDrawerBackdrop.style.opacity = String(progress);
            }
        }, { passive: true });

        function endDrawerDrag() {
            if (!isDraggingDrawer) return;
            isDraggingDrawer = false;
            const wasHorizontal = drawerAxisLocked === 'x';
            drawerAxisLocked = null;

            if (!wasHorizontal) return;

            const panelWidth = profileDrawerPanel.offsetWidth || 320;
            const shouldClose = drawerDeltaX < -Math.min(72, panelWidth * 0.24);

            requestAnimationFrame(() => {
                profileDrawerPanel.classList.remove('is-dragging');
                profileDrawerBackdrop.classList.remove('is-dragging');
                if (shouldClose) {
                    closeProfileDrawer();
                } else {
                    profileDrawerPanel.style.transform = '';
                    profileDrawerBackdrop.style.opacity = '';
                }
            });
        }

        profileDrawerPanel.addEventListener('touchend', endDrawerDrag);
        profileDrawerPanel.addEventListener('touchcancel', endDrawerDrag);

        profilePhotoInput.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                const img = new Image();
                img.onload = () => {
                    const maxSide = 320;
                    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
                    const canvas = document.createElement('canvas');
                    canvas.width = Math.round(img.width * scale);
                    canvas.height = Math.round(img.height * scale);
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.72);

                    localStorage.setItem(STORAGE_KEYS.profilePhotoPrefix + currentUser, compressedDataUrl);
                    profileAvatarImg.src = compressedDataUrl;
                    profileAvatarImg.classList.add('has-photo');
                    profileAvatarPlaceholder.classList.add('is-hidden');
                    renderCoupleAvatars();
                    softVibrate(18);
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        });

        // =====================================================================
        // GIORNO DI FIDANZAMENTO + POPOVER
        // =====================================================================

        function openEmmaDatePicker(initialValue, onSelect, allowFuture = false) {
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const parse = value => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || ''); return m ? new Date(Number(m[1]), Number(m[2])-1, Number(m[3])) : new Date(today); };
            let shown = parse(initialValue), selected = initialValue || '';
            const overlay = document.createElement('div'); overlay.className = 'emma-date-picker-backdrop';
            overlay.innerHTML = '<section class="emma-date-picker" role="dialog" aria-modal="true" aria-label="Scegli una data"><div class="emma-date-picker-intro"><span class="emma-date-picker-heart">♥</span><p>Un giorno da ricordare</p><small>Scegli il giorno speciale per voi</small></div><header class="emma-date-picker-head"><button type="button" data-month="-1" aria-label="Mese precedente">‹</button><strong data-month-label></strong><button type="button" data-month="1" aria-label="Mese successivo">›</button></header><div class="emma-date-picker-weekdays"><span>Lun</span><span>Mar</span><span>Mer</span><span>Gio</span><span>Ven</span><span>Sab</span><span>Dom</span></div><div class="emma-date-picker-days"></div><div class="emma-date-picker-selection" data-selection-hint>Seleziona una data</div><footer><button type="button" data-cancel>Annulla</button><button type="button" data-confirm disabled>Conferma</button></footer></section>';
            const daysBox = overlay.querySelector('.emma-date-picker-days'), monthLabel = overlay.querySelector('[data-month-label]'), selectionHint = overlay.querySelector('[data-selection-hint]'), confirmBtn = overlay.querySelector('[data-confirm]');
            const close = () => { overlay.classList.add('is-closing'); overlay.querySelector('.emma-date-picker')?.classList.add('is-closing'); setTimeout(() => overlay.remove(), 220); };
            const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
            const format = value => { if (!value) return 'Seleziona una data'; const [y,m,d] = value.split('-').map(Number); return new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long',year:'numeric'}).format(new Date(y,m-1,d)); };
            const render = () => {
                monthLabel.textContent = new Intl.DateTimeFormat('it-IT',{month:'long',year:'numeric'}).format(shown); daysBox.innerHTML = '';
                const first = new Date(shown.getFullYear(),shown.getMonth(),1), offset = (first.getDay()+6)%7, count = new Date(shown.getFullYear(),shown.getMonth()+1,0).getDate();
                for(let i=0;i<offset;i++){const blank=document.createElement('span');blank.className='is-empty';daysBox.appendChild(blank);}
                for(let day=1;day<=count;day++){const d=new Date(shown.getFullYear(),shown.getMonth(),day),value=iso(d),button=document.createElement('button');button.type='button';button.textContent=String(day);button.dataset.date=value;if(value===selected)button.classList.add('is-selected');if(value===iso(today))button.classList.add('is-today');if(!allowFuture&&d>today)button.disabled=true;daysBox.appendChild(button);}
                selectionHint.textContent = format(selected); confirmBtn.disabled = !selected;
            };
            overlay.addEventListener('click',e=>{
                if(e.target===overlay||e.target.closest('[data-cancel]')){close();return;}
                const month=e.target.closest('[data-month]');if(month){shown=new Date(shown.getFullYear(),shown.getMonth()+Number(month.dataset.month),1);render();return;}
                const day=e.target.closest('[data-date]');if(day&&!day.disabled){selected=day.dataset.date;render();return;}
                if(e.target.closest('[data-confirm]')&&!confirmBtn.disabled){onSelect(selected);close();}
            });
            document.body.appendChild(overlay); requestAnimationFrame(()=>overlay.classList.add('is-visible')); render();
        }

        const anniversaryDatePickerBtn = document.getElementById("anniversaryDatePickerBtn");
        function syncAnniversaryDateLabel(value) {
            if (!anniversaryDatePickerBtn) return;
            if (!value) { anniversaryDatePickerBtn.textContent = "Scegli il giorno"; return; }
            const [y,m,d]=value.split("-").map(Number);
            anniversaryDatePickerBtn.textContent = new Intl.DateTimeFormat("it-IT",{day:"numeric",month:"long",year:"numeric"}).format(new Date(y,m-1,d));
        }
        anniversaryDatePickerBtn?.addEventListener("click",()=>openEmmaDatePicker(anniversaryDateInput.value || localStorage.getItem(STORAGE_KEYS.anniversaryDate) || '',value=>{anniversaryDateInput.value=value;syncAnniversaryDateLabel(value);}));

        function calculateDaysTogether(isoDateStr) {
            if (!isoDateStr) return 0;
            const parts = isoDateStr.split('-');
            if (parts.length !== 3) return 0;
            const start = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const diffMs = today.getTime() - start.getTime();
            const days = Math.floor(diffMs / 86400000);
            return days >= 0 ? days : 0;
        }

        function refreshAnniversaryUI() {
            const savedDate = localStorage.getItem(STORAGE_KEYS.anniversaryDate);
            if (savedDate) {
                anniversaryDateInput.value = savedDate;
                syncAnniversaryDateLabel(savedDate);
                anniversaryDaysCount.textContent = String(calculateDaysTogether(savedDate));
            } else {
                syncAnniversaryDateLabel('');
                anniversaryDaysCount.textContent = '0';
            }
            if (typeof renderWidgetsSection === 'function') {
                renderWidgetsSection();
            }
        }

        function toggleAnniversaryPopover(forceState) {
            const nextState = typeof forceState === 'boolean'
                ? forceState
                : !anniversaryPopover.classList.contains('is-open');
            anniversaryPopover.classList.toggle('is-open', nextState);
            anniversaryBtn.setAttribute('aria-expanded', String(nextState));
            softVibrate(12);
        }

        anniversaryBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const opening = !anniversaryPopover.classList.contains('is-open');
            if (opening) {
                const savedDate = localStorage.getItem(STORAGE_KEYS.anniversaryDate) || '';
                anniversaryDateInput.value = savedDate;
                syncAnniversaryDateLabel(savedDate);
                saveAnniversaryBtn.textContent = savedDate ? 'Aggiorna data' : 'Salva';
            }
            toggleAnniversaryPopover();
        });

        saveAnniversaryBtn.addEventListener('click', () => {
            const chosenDate = anniversaryDateInput.value;
            if (!chosenDate) {
                anniversaryDatePickerBtn?.focus();
                return;
            }
            localStorage.setItem(STORAGE_KEYS.anniversaryDate, chosenDate);
            refreshAnniversaryUI();
            saveAnniversaryBtn.textContent = 'Aggiornata';
            softVibrate(18);
            setTimeout(() => {
                toggleAnniversaryPopover(false);
                saveAnniversaryBtn.textContent = 'Aggiorna data';
            }, 350);
        });

        document.addEventListener('click', (e) => {
            if (anniversaryPopover.classList.contains('is-open') &&
                !anniversaryPopover.contains(e.target) &&
                !anniversaryBtn.contains(e.target) &&
                !e.target.closest('.emma-date-picker-backdrop')) {
                toggleAnniversaryPopover(false);
            }
            if (thoughtEditorPopover.classList.contains('is-open') &&
                !thoughtEditorPopover.contains(e.target) &&
                !thoughtBubbleEmma.contains(e.target) &&
                !thoughtBubbleAndrea.contains(e.target)) {
                thoughtEditorPopover.classList.remove('is-open');
            }
        });

        // =====================================================================
        // NAVIGAZIONE DEL MENÙ IN BASSO (4 SEZIONI)
        // =====================================================================
        function activateDockTab(index, withFeedback = true) {
            if (index < 0 || index > 3) return;
            const changed = index !== activeTab;
            activeTab = index;

            tabBtns.forEach((btn, i) => {
                const isSelected = i === index;
                btn.classList.toggle('is-active', isSelected);
                btn.setAttribute('aria-selected', String(isSelected));
            });

            appPages.forEach((page, i) => {
                page.classList.toggle('is-active', i === index);
            });

            liquidPill.style.transform = `translateX(${index * 100}%)`;

            const shiftX = (index - 1.5) * 14;
            orbA.style.transform = `translateX(${shiftX}px)`;
            orbB.style.transform = `translateX(${-shiftX}px)`;

            if (changed) {
                liquidPill.classList.add('is-stretching');
                clearTimeout(pillStretchTimeout);
                pillStretchTimeout = setTimeout(() => {
                    liquidPill.classList.remove('is-stretching');
                }, 220);

                if (withFeedback) softVibrate(14);
            }
        }

        tabBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                const tabIndex = Number(btn.dataset.tab);
                activateDockTab(tabIndex, true);
            });
        });
        const PWA_PAGE_LINKS = {
            0: './app.html',
            1: './carteapp.html',
            2: './cuoreapp.html',
            3: './giochiapp.html'
        };

        tabBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                const tabIndex = Number(btn.dataset.tab);
                activateDockTab(tabIndex, true);
                const dest = PWA_PAGE_LINKS[tabIndex];
                if (dest && tabIndex !== 0) {
                    window.navigateAppPage(tabIndex);
                }
            });
        });
        window.addEventListener('storage', (e) => {
            if (!e.key) return;
            if (e.key === STORAGE_KEYS.selectedUser) {
                syncWelcomeGateLocks();
            }
            if (e.key === STORAGE_KEYS.savedNotesList) {
                renderNotesSection();
                if (notesArchiveModal && notesArchiveModal.classList.contains('is-open')) {
                    renderNotesArchiveList();
                }
            }
            if (e.key.startsWith(STORAGE_KEYS.widgetLocationPrefix) ||
                e.key === STORAGE_KEYS.widgetLocationPerm ||
                e.key === STORAGE_KEYS.widgetNotifPerm ||
                e.key === STORAGE_KEYS.widgetCanvasData) {
                renderWidgetsSection();
            }
            if (e.key.startsWith(STORAGE_KEYS.thoughtTextPrefix) ||
                e.key.startsWith(STORAGE_KEYS.thoughtDatePrefix) ||
                e.key.startsWith(STORAGE_KEYS.thoughtReactionsPrefix) ||
                e.key.startsWith(STORAGE_KEYS.sparkMessagesPrefix) ||
                e.key === STORAGE_KEYS.streakCount ||
                e.key === STORAGE_KEYS.streakLastLitDate ||
                e.key === STORAGE_KEYS.freezeCount ||
                e.key === STORAGE_KEYS.freezeProgressDays ||
                e.key === STORAGE_KEYS.streakHistoryMap) {
                renderCoupleAvatars();
                renderThoughtsAndVisibility();
                if (fullThoughtModal.classList.contains('is-open')) {
                    renderModalThoughtReactions(activeReactionTargetAuthor);
                }
                if (sparkChatModal.classList.contains('is-open')) {
                    renderSparkChatMessages();
                }
                evaluateStreakIntegrity(true);
            }
        });

function ensureEmojiCatalogPopulated() {
            const grid = document.getElementById('emojiCatalogGrid');
            if (!grid) return;
            if (!grid.innerHTML.trim() && typeof ALL_IMAGINABLE_EMOJIS !== 'undefined') {
                grid.innerHTML = ALL_IMAGINABLE_EMOJIS.map((em) =>
                    `<button type="button" class="emoji-grid-item" data-emoji="${em}">${em}</button>`
                ).join('');
            }
        }

        function handleEmojiReactionSelection(rawEmoji) {
            const emoji = String(rawEmoji || '').trim();
            if (!emoji) return;
            if (!hasLoggedUser || !currentUser) return;
            const targetAuthor = activeReactionTargetAuthor || 'Emma';
            if (typeof toggleReactionOnThought === 'function') {
                toggleReactionOnThought(targetAuthor, emoji);
            }
            if (typeof renderModalThoughtReactions === 'function') {
                renderModalThoughtReactions(targetAuthor);
            }
            if (typeof renderThoughtsAndVisibility === 'function') {
                renderThoughtsAndVisibility();
            }
        }

        document.addEventListener('click', (e) => {
            const moreBtn = e.target.closest('#toggleAllEmojisBtn');
            if (moreBtn) {
                e.preventDefault();
                e.stopPropagation();
                ensureEmojiCatalogPopulated();
                const drawer = document.getElementById('allEmojisDrawer');
                if (drawer) drawer.classList.toggle('is-open');
                softVibrate(10);
                return;
            }

            const emojiBtn = e.target.closest('#fullThoughtModal [data-emoji], .thought-quick-emojis [data-emoji], #emojiCatalogGrid [data-emoji]');
            if (emojiBtn) {
                e.preventDefault();
                e.stopPropagation();
                const em = emojiBtn.getAttribute('data-emoji') || emojiBtn.textContent.trim();
                handleEmojiReactionSelection(em);
                return;
            }

            const activeReactBadge = e.target.closest('#thoughtReactActiveList [data-react-emoji]');
            if (activeReactBadge) {
                e.preventDefault();
                e.stopPropagation();
                const em = activeReactBadge.getAttribute('data-react-emoji');
                handleEmojiReactionSelection(em);
                return;
            }

            const customSend = e.target.closest('#sendCustomEmojiBtn');
            if (customSend) {
                e.preventDefault();
                e.stopPropagation();
                const inp = document.getElementById('customEmojiInput');
                if (inp && inp.value.trim()) {
                    handleEmojiReactionSelection(inp.value.trim());
                    inp.value = '';
                }
            }
        }, true);

        const directEnableBtn = document.getElementById('enableWidgetsPermissionsBtn');
        if (directEnableBtn) {
            directEnableBtn.onclick = (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                requestWidgetPermissionsFlow(false);
            };
        }
        const directLocBtn = document.getElementById('settingToggleLocationBtn');
        if (directLocBtn) {
            directLocBtn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                softVibrate(12);
                const r = await promptBrowserGeolocationNow(true);
                if (r === 'granted') ensureLocationWatcherStarted();
                await syncWidgetPermissionsUi();
            };
        }
        const directNotifBtn = document.getElementById('settingToggleNotifBtn');
        if (directNotifBtn) {
            directNotifBtn.onclick = async (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                softVibrate(12);
                if(window.EmmaNotifications?.enabled()) await testEmmaNotification();
                else await promptBrowserNotificationsNow(true);
                await syncWidgetPermissionsUi();
            };
        }
        window.addEventListener('online',()=>window.EmmaNotifications?.restore().then(()=>syncWidgetPermissionsUi()));
        document.addEventListener('visibilitychange',()=>{if(!document.hidden){window.EmmaNotifications?.restore().then(()=>syncWidgetPermissionsUi())}});
        ensureEmojiCatalogPopulated();
        syncWidgetPermissionsUi();

        // Inizializzazione
        initAppColors();
        initEmojiCatalogGrid();
        refreshAnniversaryUI();
        activateDockTab(0, false);
        updateSparkCountdown();
        setInterval(updateSparkCountdown, 1000);

        // La sessione Firebase resta valida tra le pagine e tra i riavvii del browser.
        // La vecchia selezione locale non viene più usata come prova di identità.
        localStorage.removeItem(STORAGE_KEYS.selectedUser);
        syncWelcomeGateLocks();
        // Nessun contenuto personale viene renderizzato finché l'identità
        // non è stata verificata da Firebase.
        (async () => {
            try {
                const valid = await window.LoveAuth.validateCurrentSession();
                if (valid) enterAppAsUser(window.LoveAuth.role, false);
                else { document.documentElement.classList.remove("emma-session-restored"); window.dispatchEvent(new Event("emma:session-invalid")); }
            } catch (e) {
                document.documentElement.classList.remove("emma-session-restored");
                window.dispatchEvent(new Event("emma:session-invalid"));
                console.warn("Sessione precedente non ripristinata:", e);
            }
        })();
        // La sincronizzazione cloud viene avviata solo da enterAppAsUser(),
        // dopo che il profilo e il relativo lock sono stati verificati.
        scheduleMidnightStreakCheck();


// Registra il service worker anche sulla pagina iniziale.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((error) => {
      console.warn('Service worker non disponibile:', error);
    });
  });
}
