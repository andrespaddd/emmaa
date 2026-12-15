const STORAGE_KEYS = {
            selectedUser: 'loveApp_selectedUser_v1',
            primaryColor: 'loveApp_primaryColor_v1',
            secondaryColor: 'loveApp_secondaryColor_v1',
            inkMode: 'loveApp_inkMode_v1',
            answeredCards: 'loveApp_answeredCards_v1',
            mltScores: 'loveApp_mltScores_v1',
            partyState: 'loveApp_carteParty_v1'
        };

        const PAGE_ROUTES = ['app.html', 'carteapp.html', 'cuoreapp.html', 'giochiapp.html'];

        // Identifica chi sta usando questo telefono (Andrea o Emma)
        function getCurrentPlayerKey() {
            const raw = (localStorage.getItem('loveApp_authenticatedRole_v2') || '').toLowerCase();
            return raw === 'emma' ? 'emma' : 'andrea';
        }

        function getPlayerDisplayName(key) {
            return key === 'emma' ? 'Emma' : 'Andrea';
        }

        // =========================================================
        // MAZZO 1: DOMANDE (Curate + Generative)
        // =========================================================
        const CURATED_QUESTIONS = [
            { mood: 'dolci', cat: 'Dolci', q: 'Qual è stato il momento esatto in cui hai capito che tra noi stava nascendo qualcosa di speciale?' },
            { mood: 'dolci', cat: 'Dolci', q: 'Qual è il gesto più semplice che faccio e che ti fa sentire davvero amato/a?' },
            { mood: 'dolci', cat: 'Dolci', q: 'Qual è il complimento più bello che ti ho fatto e che porti ancora nel cuore?' },
            { mood: 'dolci', cat: 'Dolci', q: 'Qual è la foto che abbiamo insieme che preferisci in assoluto e perché?' },
            { mood: 'dolci', cat: 'Dolci', q: 'In quale momento della tua giornata senti più forte la mia mancanza?' },
            { mood: 'dolci', cat: 'Dolci', q: 'Qual è la canzone, il film o il posto che ormai associ automaticamente a noi due?' },
            { mood: 'dolci', cat: 'Dolci', q: 'Se potessimo rivivere un solo giorno passato insieme dall’inizio alla fine, quale sceglieresti?' },
            { mood: 'dolci', cat: 'Dolci', q: 'Qual è una tradizione tutta nostra che vorresti mantenere per sempre?' },

            { mood: 'divertenti', cat: 'Divertenti', q: 'Qual è il ricordo più buffo o imbarazzante che abbiamo insieme e che ti fa ancora ridere?' },
            { mood: 'divertenti', cat: 'Divertenti', q: 'Qual è una piccola abitudine che ho io e che ti fa sorridere senza che io me ne accorga?' },
            { mood: 'divertenti', cat: 'Divertenti', q: 'Se fossimo i protagonisti di un film, che genere sarebbe e chi ci interpreterebbe?' },
            { mood: 'divertenti', cat: 'Divertenti', q: 'Qual è stata la tua primissima impressione su di me la prima volta che ci siamo visti?' },
            { mood: 'divertenti', cat: 'Divertenti', q: 'Chi di noi due sopravviverebbe più a lungo in un’isola deserta e perché?' },
            { mood: 'divertenti', cat: 'Divertenti', q: 'Qual è la scusa più assurda che useresti per farci saltare un impegno e restare insieme?' },
            { mood: 'divertenti', cat: 'Divertenti', q: 'Qual è il mio tic o modo di dire che ormai hai iniziato a copiare anche tu?' },
            { mood: 'divertenti', cat: 'Divertenti', q: 'Se dovessimo aprire un’attività insieme domani, che cosa sarebbe?' },

            { mood: 'profonde', cat: 'Profonde', q: 'Dove ci immagini tra cinque anni in una domenica mattina qualunque?' },
            { mood: 'profonde', cat: 'Profonde', q: 'Qual è una cosa che hai imparato sull’amore stando insieme a me?' },
            { mood: 'profonde', cat: 'Profonde', q: 'Cosa ti fa sentire completamente al sicuro quando sei con me?' },
            { mood: 'profonde', cat: 'Profonde', q: 'C’è qualcosa che non mi hai mai raccontato della tua infanzia e che vorresti farmi conoscere?' },
            { mood: 'profonde', cat: 'Profonde', q: 'In cosa pensi che ci assomigliamo di più, e in cosa invece ci completiamo?' },
            { mood: 'profonde', cat: 'Profonde', q: 'Qual è la qualità mia che ammiri di più quando siamo in mezzo ad altre persone?' },
            { mood: 'profonde', cat: 'Profonde', q: 'Se dovessi descrivere la nostra storia con tre sole parole, quali useresti?' },
            { mood: 'profonde', cat: 'Profonde', q: 'Qual è un sogno nel cassetto che non hai ancora realizzato ma che vorresti condividere con me?' },

            { mood: 'piccanti', cat: 'Senza filtri', q: 'Qual è la cosa più folle o spontanea che vorresti fare insieme almeno una volta nella vita?' },
            { mood: 'piccanti', cat: 'Senza filtri', q: 'Qual è il dettaglio fisico o il modo di guardarti che ti fa perdere la testa?' },
            { mood: 'piccanti', cat: 'Senza filtri', q: 'C’è una domanda che avresti sempre voluto farmi ma non hai mai trovato il momento giusto?' },
            { mood: 'piccanti', cat: 'Senza filtri', q: 'Qual è stato il momento in cui hai provato più attrazione per me in assoluto?' },
            { mood: 'piccanti', cat: 'Senza filtri', q: 'Se avessimo una notte intera senza regole né orari, come vorresti che iniziasse?' },
            { mood: 'piccanti', cat: 'Senza filtri', q: 'Qual è un segreto o una curiosità su di me che vorresti scoprire proprio adesso?' },
            { mood: 'piccanti', cat: 'Senza filtri', q: 'Qual è il posto più insolito in cui vorresti scappare con me all’improvviso?' },
            { mood: 'piccanti', cat: 'Senza filtri', q: 'Prova a indovinare qual è in questo momento il mio pensiero fisso su di noi.' }
        ];

        const GENERATIVE_POOLS = {
            dolci: {
                cat: 'Dolci',
                templates: [
                    'Se potessimo fermare il tempo durante {situazione}, cosa vorresti dirmi in quell’istante?',
                    'Qual è il dettaglio di {momento} che ti fa pensare subito a me?',
                    'Che cosa ti piacerebbe ricordare tra dieci anni di {situazione}?',
                    'Qual è il modo più dolce in cui potremmo trascorrere {momento} insieme?'
                ],
                slots: {
                    situazione: [
                        'un tramonto in riva al mare solo noi due',
                        'un abbraccio lungo dopo una giornata pesante',
                        'un viaggio improvvisato senza meta',
                        'una serata di pioggia sotto le coperte',
                        'il nostro prossimo anniversario',
                        'una passeggiata notturna mano nella mano'
                    ],
                    momento: [
                        'una domenica mattina lenta',
                        'il momento prima di addormentarci',
                        'quando ci salutiamo dopo esserci visti',
                        'una cena preparata insieme',
                        'un pomeriggio libero senza telefoni'
                    ]
                }
            },
            divertenti: {
                cat: 'Divertenti',
                templates: [
                    'Se dovessimo partecipare insieme a {sfida}, quale sarebbe il nostro punto debole?',
                    'Chi di noi due farebbe prima a {azione} e perché?',
                    'Immagina di dovermi descrivere a uno sconosciuto usando solo {vincolo}: cosa diresti?'
                ],
                slots: {
                    sfida: [
                        'un reality show di sopravvivenza',
                        'una gara di cucina al buio',
                        'un viaggio in camper di un mese',
                        'una gara di ballo improvvisata'
                    ],
                    azione: [
                        'perdersi in una città straniera senza mappa',
                        'adottare un animale randagio per strada',
                        'ridere in un momento in cui bisognerebbe restare seri',
                        'cambiare completamente programma all’ultimo secondo'
                    ],
                    vincolo: [
                        'tre aggettivi esagerati',
                        'il titolo di un film famoso',
                        'un piatto tipico o un dolce',
                        'una canzone che conosciamo entrambi'
                    ]
                }
            },
            profonde: {
                cat: 'Profonde',
                templates: [
                    'In che modo pensi che siamo cambiati da quando abbiamo iniziato a condividere {esperienza}?',
                    'Qual è la cosa più importante che vorresti proteggere nel nostro rapporto quando affrontiamo {esperienza}?',
                    'Cosa significa per te sentirti davvero capito/a da me durante {esperienza}?'
                ],
                slots: {
                    esperienza: [
                        'le scelte importanti del futuro',
                        'i momenti di silenzio e di calma',
                        'le giornate più frenetiche e piene di impegni',
                        'i nostri progetti più ambiziosi',
                        'le piccole sfide di ogni giorno'
                    ]
                }
            },
            piccanti: {
                cat: 'Senza filtri',
                templates: [
                    'Senza pensarci troppo: qual è la prima cosa che ti viene in mente se ti dico "{spunto}"?',
                    'Se potessi chiedermi di fare qualsiasi cosa insieme {contesto}, cosa sceglieresti?',
                    'Qual è una cosa che non hai ancora osato propormi per {contesto}?'
                ],
                slots: {
                    spunto: [
                        'stanotte solo io e te',
                        'nessun limite per 24 ore',
                        'una fuga segreta questo weekend',
                        'dimmi tutta la verità'
                    ],
                    contesto: [
                        'stasera stessa',
                        'durante la nostra prossima vacanza',
                        'in una notte d’estate senza orari',
                        'lontano da tutti e da tutto'
                    ]
                }
            }
        };

        // =========================================================
        // MAZZO 2: CHI TRA NOI DUE? (Andrea vs Emma)
        // =========================================================
        const MLT_CARDS = [
            'Chi tra noi due piange per primo guardando un film commovente?',
            'Chi tra noi due ci mette più tempo a prepararsi prima di uscire?',
            'Chi tra noi due farebbe prima a perdersi anche con il navigatore acceso?',
            'Chi tra noi due si addormenta per primo durante un film la sera?',
            'Chi tra noi due è più geloso/a anche se cerca di non darlo a vedere?',
            'Chi tra noi due chiederebbe subito scusa dopo una piccola discussione?',
            'Chi tra noi due spenderebbe tutto lo stipendio in viaggi improvvisati?',
            'Chi tra noi due riderebbe in una situazione in cui bisogna restare serissimi?',
            'Chi tra noi due è più romantico/a nei piccoli gesti quotidiani?',
            'Chi tra noi due sopravviverebbe meno giorni su un’isola deserta?',
            'Chi tra noi due lascia sempre il telefono scarico all’1%?',
            'Chi tra noi due ha avuto per primo un debole per l’altro?',
            'Chi tra noi due cucina meglio quando bisogna improvvisare con quello che c’è in frigo?',
            'Chi tra noi due è più testardo/a quando è convinto/a di avere ragione?',
            'Chi tra noi due farebbe amicizia con tutti in una festa in cui non conosce nessuno?',
            'Chi tra noi due guarda più volte le nostre foto insieme durante la giornata?',
            'Chi tra noi due è più disordinato/a in camera o in macchina?',
            'Chi tra noi due pianifica tutto nei minimi dettagli prima di partire?',
            'Chi tra noi due si emoziona di più per una sorpresa inaspettata?',
            'Chi tra noi due vince più spesso quando discutiamo su cosa mangiare?'
        ];

        const MLT_GENERATIVE_TEMPLATES = [
            'Chi tra noi due farebbe prima a {azione}?',
            'Chi tra noi due è più probabile che {situazione}?'
        ];
        const MLT_GENERATIVE_SLOTS = {
            azione: [
                'adottare un cagnolino o un gattino senza avvisare',
                'organizzare una fuga romantica all’ultimo minuto',
                'dimenticare dove ha parcheggiato la macchina',
                'mangiare l’ultimo pezzo di dolce rimasto in frigo',
                'addormentarsi sul divano alle dieci di sera'
            ],
            situazione: [
                'si commuova rivedendo i nostri primi messaggi',
                'cambi programma cinque minuti prima di uscire',
                'faccia una figuraccia epica davanti a degli sconosciuti',
                'mandi un messaggio dolce nel bel mezzo della notte'
            ]
        };

        // =========================================================
        // MAZZO 3: SÌ O NO?
        // =========================================================
        const YES_NO_CARDS = [
            'Ti sei innamorato/a di me molto prima di dirmelo ad alta voce?',
            'C’è una mia piccola abitudine che all’inizio ti straniva e adesso invece adori?',
            'Hai mai riletto le nostre prime chat sorridendo da solo/a?',
            'Partiresti con me domani mattina senza sapere dove stiamo andando?',
            'Ti ricordi esattamente com’ero vestito/a la prima volta che siamo usciti insieme?',
            'C’è una canzone che ascolti spesso solo perché ti ricorda me?',
            'Hai mai finto di essere d’accordo con me solo per farmi contento/a?',
            'Tra cinque anni ci vedi già a vivere nella nostra casa ideale?',
            'Hai almeno una mia foto preferita nel telefono che guardi quando ti manco?',
            'Sei mai stato/a un po’ geloso/a senza mai farmelo capire?',
            'Rifaresti esattamente tutto quello che ci ha portato fino a qui oggi?',
            'C’è qualcosa che non hai ancora avuto il coraggio di chiedermi?',
            'Ti accorgi subito dal mio tono di voce se ho avuto una giornata storta?',
            'Secondo te siamo molto più simili di quanto pensassimo all’inizio?',
            'Hai già immaginato almeno una volta come sarà un nostro viaggio futuro insieme?',
            'Ti basta un mio abbraccio per farti passare il nervoso?',
            'C’è un momento nostro che vorresti poter mettere in pausa per sempre?',
            'Hai mai raccontato di noi a qualcuno con gli occhi che brillavano?'
        ];

        const YN_GENERATIVE_TEMPLATES = [
            'Quando siamo lontani, controlli spesso se ti ho scritto un messaggio?',
            'Hai un ricordo preciso di un nostro bacio che non dimenticherai mai?',
            'Ti piace più ascoltarmi parlare che parlare tu?',
            'Hai già pensato a un posto speciale dove portarmi presto?',
            'Ti senti completamente te stesso/a quando sei con me?',
            'Hai salvato almeno un mio messaggio speciale tra i preferiti?',
            'Diresti subito di sì se ti proponessi una fuga improvvisata questo weekend?',
            'Pensi che la nostra complicità sia cresciuta tantissimo negli ultimi mesi?',
            'C’è un film o una serie che vuoi assolutamente guardare abbracciati sul divano?',
            'Hai mai sorriso guardando lo schermo del telefono appena hai visto il mio nome?'
        ];

        const FLAG_QUESTION_TEMPLATES = [
'La persona con cui stai frequentando mantiene un rapporto molto stretto con un ex: come la valuti?',
'Ti presenta spontaneamente ai suoi amici più importanti dopo poco tempo: che segnale è?',
'Durante una discussione preferisce prendersi una pausa e parlarne quando siete più tranquilli: come la interpreti?',
'Controlla spesso il tuo telefono o ti chiede di mostrargli le chat: che segnale ti dà?',
'Ricorda piccoli dettagli che gli racconti e li riprende giorni dopo: come la consideri?',
'Anche quando è arrabbiato/a evita insulti e cerca di ascoltare il tuo punto di vista: che ne pensi?',
'Vuole sapere sempre dove sei e con chi, anche quando non rispondi subito: come la valuti?',
'Ti incoraggia a coltivare amicizie, passioni e momenti tutti tuoi: che segnale è?',
'Fa battute su di te davanti agli altri anche dopo che gli hai detto che ti danno fastidio: come la interpreti?',
'Ammette di aver sbagliato e si scusa senza cercare scuse: che valore dai a questo comportamento?',
'Cambia atteggiamento quando siete soli rispetto a quando siete in compagnia: come la leggi?',
'Parla apertamente dei propri limiti e di ciò che si aspetta dalla relazione: che segnale ti sembra?',
'Si aspetta che tu sia sempre disponibile e si offende se hai altri impegni: come la valuti?',
'Rispetta un tuo no senza insistere e senza farti sentire in colpa: che segnale è?',
'Pubblica spesso contenuti della vostra relazione, ma nella vita privata è poco presente: come la interpreti?',
'Quando qualcosa lo/la infastidisce te lo dice con calma invece di sparire: come la valuti?',
'Fa complimenti agli altri per provocare gelosia: come consideri questo comportamento?',
'È felice dei tuoi successi anche quando non lo/la riguardano direttamente: che segnale è?',
'Vuole decidere da solo/a come dovreste gestire il tempo libero di coppia: come la valuti?',
'Ti chiede scusa, ma poi ripete più volte lo stesso comportamento: come la interpreti?'
];
        let activeTab = 1;
        let pillStretchTimeout = null;
        let selectedMood = 'tutte';
        let currentDisplayedCardId = null;
        let currentMltCardId = null;
        let currentTfCardId = null;
        let currentFlagsCardId = null;
        let savedFilterMode = 'all';

        let clearConfirmArmed = false;
        let clearConfirmResetTimer = null;

        let mltScores = loadMltScores();
        let mltCurrentVote = 0;

        // =========================================================
        // STATO PARTY REAL-TIME (Sincronizzato con Firestore + Fallback Locale)
        // =========================================================
        let partyDocRef = null;
        let currentPartyState = null;
        let partyFirestore = null;
        let partySyncReady = Promise.resolve();

        function applyLocalPartyState(state) {
            currentPartyState = state || null;
            try {
                if (currentPartyState) {
                    localStorage.setItem(STORAGE_KEYS.partyState, JSON.stringify(currentPartyState));
                } else {
                    localStorage.removeItem(STORAGE_KEYS.partyState);
                }
            } catch (e) {}
            renderPartyUI();
        }

        function initFirebasePartySync() {
            return new Promise((resolve) => {
                // Recupera subito lo stato locale: il primo snapshot remoto non deve
                // cancellarlo se il documento condiviso è ancora vuoto.
                try {
                    const localRaw = localStorage.getItem(STORAGE_KEYS.partyState);
                    if (localRaw) currentPartyState = JSON.parse(localRaw);
                } catch (e) {}

                try {
                    const firebaseConfig = {
                        apiKey: "AIzaSyDGJJmtg_1k-_0ujE37yqSTRPf_qhkmLo",
                        authDomain: "emmaa-b13f5.firebaseapp.com",
                        projectId: "emmaa-b13f5",
                        storageBucket: "emmaa-b13f5.firebasestorage.app",
                        messagingSenderId: "382176543301",
                        appId: "1:382176543301:web:ff13e15f8e680c4016592c"
                    };
                    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
                    partyFirestore = firebase.firestore();
                    partyDocRef = partyFirestore.collection('loveAppShared').doc('coupleState_v1');

                    let firstSnapshot = true;
                    partyDocRef.onSnapshot((snap) => {
                        const sharedData = snap.exists ? (snap.data() || {}) : {};
                        const remoteParty = sharedData.carteParty || null;

                        if (remoteParty) {
                            applyLocalPartyState(remoteParty);
                        } else if (firstSnapshot && currentPartyState) {
                            // Mantiene e pubblica il fallback locale solo se Firestore
                            // non contiene ancora un Party condiviso.
                            const localState = currentPartyState;
                            applyLocalPartyState(localState);
                            partyDocRef.set({
                                carteParty: localState,
                                cartePartyUpdatedAt: Date.now()
                            }, { merge: true }).catch((error) => {
                                console.error("Errore ripristino Party locale su Firestore:", error);
                            });
                        } else {
                            applyLocalPartyState(null);
                        }

                        if (firstSnapshot) {
                            firstSnapshot = false;
                            resolve(true);
                        }
                    }, (error) => {
                        console.error("Errore sincronizzazione Party Firestore:", error);
                        partyDocRef = null;
                        partyFirestore = null;
                        resolve(false);
                    });
                } catch (error) {
                    console.error("Impossibile inizializzare la sincronizzazione Party:", error);
                    partyDocRef = null;
                    partyFirestore = null;
                    resolve(false);
                }
            });
        }

        function savePartyState(newState) {
            applyLocalPartyState(newState);
            if (!partyDocRef) {
                console.warn("Party salvato solo su questo dispositivo: Firestore non disponibile.");
                return;
            }

            partyDocRef.set({
                carteParty: newState || null,
                cartePartyUpdatedAt: Date.now()
            }, { merge: true }).catch((error) => {
                console.error("Errore salvataggio Party su Firestore:", error);
            });
        }

        async function buildRandomPartyCard(indexNumber, usedTexts = []) {
            const usedSet = new Set(usedTexts);
            const modes = ['domande', 'chitranoi', 'siono', 'flags'];
            const chosenMode = modes[(indexNumber - 1) % modes.length];
            const modePrompt = {domande:'domanda generica e naturale, senza nomi propri, a cui entrambi possano rispondere; alterna relazione e curiosità su interessi, viaggi, musica, cinema, cibo, sport, scuola, tecnologia e vita quotidiana',chitranoi:'domanda di confronto che inizi obbligatoriamente con Chi tra i due... oppure Chi dei due..., così la risposta è Andrea o Emma; senza nomi propri nel testo',siono:'domanda chiusa che inizi con Ti..., Hai..., Sei..., Preferisci..., Vorresti..., Pensi... o Sai..., e a cui si possa rispondere soltanto Sì oppure No; non iniziare con quale, come, dove, quando o perché',flags:'descrivi una situazione concreta iniziando con Se... o Quando..., senza nomi propri, da valutare con Red Flag, Green Flag o Neutrale; termina con Per te è Red Flag, Green Flag o Neutrale?'}[chosenMode];
            const question = await pickAiCardQuestion('party', usedSet, modePrompt);
            if (!question) throw new Error('Cloudflare AI non disponibile: impossibile creare/avanzare il Party.');
            return {index:indexNumber,mode:chosenMode,modeLabel:{domande:'Domanda',chitranoi:'Chi tra noi due?',siono:'Sì o No?',flags:'Red flag · Green flag · Neutrale'}[chosenMode],question,generatedBy:'cloudflare-ai'};
        }

        // Elementi DOM
        const tabBtns = document.querySelectorAll('.dock-item-btn');
        const liquidPill = document.getElementById('liquidPill');

        const partyHeaderBtn = document.getElementById('partyHeaderBtn');
        const partyHeaderBtnLabel = document.getElementById('partyHeaderBtnLabel');
        const partyVignetteWrap = document.getElementById('partyVignetteWrap');
        const partyTopBadge = document.getElementById('partyTopBadge');
        const partyStopBtn = document.getElementById('partyStopBtn');
        const partyWaitingState = document.getElementById('partyWaitingState');
        const partyWaitingTitle = document.getElementById('partyWaitingTitle');
        const partyWaitingSub = document.getElementById('partyWaitingSub');
        const partyActiveGameState = document.getElementById('partyActiveGameState');
        const partyCardModeLabel = document.getElementById('partyCardModeLabel');
        const partyCardIndexLabel = document.getElementById('partyCardIndexLabel');
        const partyCardQuestionText = document.getElementById('partyCardQuestionText');
        const partySecretHint = document.getElementById('partySecretHint');

        const partyMltChoices = document.getElementById('partyMltChoices');
        const partyChoiceAndrea = document.getElementById('partyChoiceAndrea');
        const partyChoiceEmma = document.getElementById('partyChoiceEmma');

        const partyYnChoices = document.getElementById('partyYnChoices');
        const partyFlagsChoices = document.getElementById('partyFlagsChoices');
        const partyChoiceSi = document.getElementById('partyChoiceSi');
        const partyChoiceNo = document.getElementById('partyChoiceNo');

        const partyOpenChoiceBox = document.getElementById('partyOpenChoiceBox');
        const partyOpenInput = document.getElementById('partyOpenInput');
        const partyConfirmOpenBtn = document.getElementById('partyConfirmOpenBtn');

        const partyRevealGrid = document.getElementById('partyRevealGrid');
        const partyRevealAndrea = document.getElementById('partyRevealAndrea');
        const partyRevealEmma = document.getElementById('partyRevealEmma');

        const partyPartnerStatusText = document.getElementById('partyPartnerStatusText');
        const partyNextCounterText = document.getElementById('partyNextCounterText');
        const partyNextBtn = document.getElementById('partyNextBtn');
        const partyUndoNextBtn = document.getElementById('partyUndoNextBtn');

        const stopPartyModalBackdrop = document.getElementById('stopPartyModalBackdrop');
        const cancelStopPartyBtn = document.getElementById('cancelStopPartyBtn');
        const confirmStopPartyBtn = document.getElementById('confirmStopPartyBtn');
        const partySummaryBackdrop = document.getElementById('partySummaryBackdrop');
        const partySummaryStats = document.getElementById('partySummaryStats');
        const partySummaryLastCard = document.getElementById('partySummaryLastCard');
        const partySummaryClose = document.getElementById('partySummaryClose');
        const partySummaryAllCards = document.getElementById('partySummaryAllCards');
        const partySummaryOpenBtn = document.getElementById('partySummaryOpenBtn');
        const partyFlagRedBtn = document.getElementById('partyFlagRedBtn');
        const partyFlagGreenBtn = document.getElementById('partyFlagGreenBtn');
        const partyFlagNeutralBtn = document.getElementById('partyFlagNeutralBtn');
        const partyVignetteDismissBtn = document.getElementById('partyVignetteDismissBtn');

        const segPill = document.getElementById('segPill');
        const segBtnAll = document.getElementById('segBtnAll');
        const segBtnAnswered = document.getElementById('segBtnAnswered');
        const panelAll = document.getElementById('panelAll');
        const panelAnswered = document.getElementById('panelAnswered');
        const answeredCountBadge = document.getElementById('answeredCountBadge');

        // Elementi Domande
        const moodChips = document.querySelectorAll('.filter-mini-vignette .mood-chip');
        const drawCardBanner = document.getElementById('drawCardBanner');
        const questionVignetteWrap = document.getElementById('questionVignetteWrap');
        const vignetteCategory = document.getElementById('vignetteCategory');
        const vignetteNumber = document.getElementById('vignetteNumber');
        const vignetteQuestionText = document.getElementById('vignetteQuestionText');
        const currentFavBtn = document.getElementById('currentFavBtn');

        // Elementi Chi tra noi due
        const mltScore1 = document.getElementById('mltScore1');
        const mltScore2 = document.getElementById('mltScore2');
        const mltResetBtn = document.getElementById('mltResetBtn');
        const drawMltBanner = document.getElementById('drawMltBanner');
        const mltVignetteWrap = document.getElementById('mltVignetteWrap');
        const mltCardCount = document.getElementById('mltCardCount');
        const mltQuestionText = document.getElementById('mltQuestionText');
        const mltVoteBtn1 = document.getElementById('mltVoteBtn1');
        const mltVoteBtn2 = document.getElementById('mltVoteBtn2');
        const mltVoteUndoRow = document.getElementById('mltVoteUndoRow');
        const mltVoteStatusText = document.getElementById('mltVoteStatusText');
        const mltUndoVoteBtn = document.getElementById('mltUndoVoteBtn');
        const mltFavBtn = document.getElementById('mltFavBtn');

        // Elementi Sì o No
        const drawTfBanner = document.getElementById('drawTfBanner');
        const tfVignetteWrap = document.getElementById('tfVignetteWrap');
        const tfCardCount = document.getElementById('tfCardCount');
        const tfQuestionText = document.getElementById('tfQuestionText');
        const tfBtnSi = document.getElementById('tfBtnSi');
        const tfBtnNo = document.getElementById('tfBtnNo');
        const tfVerdictBanner = document.getElementById('tfVerdictBanner');
        const tfFavBtn = document.getElementById('tfFavBtn');
        const drawFlagsBanner=document.getElementById('drawFlagsBanner'), flagsVignetteWrap=document.getElementById('flagsVignetteWrap'), flagsCardCount=document.getElementById('flagsCardCount'), flagsQuestionText=document.getElementById('flagsQuestionText'), flagRedBtn=document.getElementById('flagRedBtn'), flagGreenBtn=document.getElementById('flagGreenBtn'), flagNeutralBtn=document.getElementById('flagNeutralBtn'), flagsVerdictBanner=document.getElementById('flagsVerdictBanner'), flagsFavBtn=document.getElementById('flagsFavBtn');

        // Elementi Answered
        const answeredToolbar = document.getElementById('answeredToolbar');
        const answeredSearchInput = document.getElementById('answeredSearchInput');
        const answeredSearchClear = document.getElementById('answeredSearchClear');
        const filterAllSavedBtn = document.getElementById('filterAllSavedBtn');
        const filterFavSavedBtn = document.getElementById('filterFavSavedBtn');
        const clearHistoryBtn = document.getElementById('clearHistoryBtn');
        const answeredGroupsContainer = document.getElementById('answeredGroupsContainer');

        // Elementi Modale Nota
        const reviewModalBackdrop = document.getElementById('reviewModalBackdrop');
        const reviewModalCategory = document.getElementById('reviewModalCategory');
        const reviewModalDate = document.getElementById('reviewModalDate');
        const reviewModalQuestion = document.getElementById('reviewModalQuestion');
        const reviewModalOutcome = document.getElementById('reviewModalOutcome');
        const reviewModalNoteInput = document.getElementById('reviewModalNoteInput');
        const reviewNoteStatus = document.getElementById('reviewNoteStatus');
        const reviewModalFavBtn = document.getElementById('reviewModalFavBtn');
        const reviewModalSaveNote = document.getElementById('reviewModalSaveNote');
        const reviewModalClose = document.getElementById('reviewModalClose');
        let reviewingCardId = null;

        function softVibrate(ms = 15) {
            try {
                if (navigator.vibrate) navigator.vibrate(ms);
            } catch (e) {}
        }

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

        // =========================================================
        // LOGICA INTERATTIVA PARTY
        // =========================================================
        async function handlePartyHeaderAction() {
            softVibrate(16);
            try {
                // Attende il controllo sessione e il primo snapshot Firestore:
                // evita di creare un Party locale che venga subito sovrascritto.
                await partySyncReady;
            } catch (error) {
                console.error("Preparazione Party non riuscita:", error);
            }
            const me = getCurrentPlayerKey();
            const partner = me === 'andrea' ? 'emma' : 'andrea';

            // Nessun party attivo -> Crea un nuovo Party
            if (!currentPartyState || currentPartyState.status === 'closed' || currentPartyState.status === 'finished') {
                const firstCard = await buildRandomPartyCard(1, []);
                const newParty = {
                    partyId: 'party_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
                    createdAt: Date.now(),
                    partyHistory: Array.isArray(currentPartyState?.partyHistory) ? currentPartyState.partyHistory : (currentPartyState?.summary ? [currentPartyState.summary] : (currentPartyState?.lastPartySummary ? [currentPartyState.lastPartySummary] : [])),
                    lastPartySummary: currentPartyState?.summary || currentPartyState?.lastPartySummary || null,
                    // Ogni Party parte con il proprio elenco vuoto: lo storico resta separato.
                    completedCards: [],
                    status: 'waiting',
                    creator: me,
                    joined: { andrea: me === 'andrea', emma: me === 'emma' },
                    cardIndex: 1,
                    card: firstCard,
                    usedQuestions: [firstCard.question],
                    answers: { andrea: '', emma: '' },
                    nextReady: { andrea: false, emma: false },
                    updatedAt: Date.now()
                };
                savePartyState(newParty);
                return;
            }

            // Party aperto in attesa dell'altro -> Aggiungiti al Party!
            if (currentPartyState.status === 'waiting' && currentPartyState.creator !== me) {
                const updatedParty = {
                    ...currentPartyState,
                    status: 'playing',
                    joined: {
                        ...currentPartyState.joined,
                        [me]: true
                    },
                    updatedAt: Date.now()
                };
                savePartyState(updatedParty);
                return;
            }

            // Se il Party esiste già (creato da questo dispositivo o in corso),
            // il pulsante deve comunque riportare in vista la vignetta.
            if (currentPartyState.status === 'waiting' || currentPartyState.status === 'playing') {
                partyVignetteWrap.classList.add('is-open');
                renderPartyUI();
            }
        }

        function submitPartyAnswer(answerValue) {
            if (!currentPartyState || currentPartyState.status !== 'playing') return;
            const cleanVal = (answerValue || '').trim();
            if (!cleanVal) return;

            softVibrate(16);
            const me = getCurrentPlayerKey();
            const nextAnswers = {
                ...(currentPartyState.answers || {}),
                [me]: cleanVal
            };

            const updatedParty = {
                ...currentPartyState,
                answers: nextAnswers,
                updatedAt: Date.now()
            };
            savePartyState(updatedParty);
        }

        async function togglePartyNextReady(readyValue) {
            if (!currentPartyState || currentPartyState.status !== 'playing') return;
            softVibrate(16);
            const me = getCurrentPlayerKey();
            const partner = me === 'andrea' ? 'emma' : 'andrea';
            const updatedNext = {
                ...(currentPartyState.nextReady || {}),
                [me]: readyValue
            };

            // Se entrambi hanno premuto Next -> avanza subito alla carta successiva e salva in Answered
            if (updatedNext.andrea && updatedNext.emma) {
                archiveCompletedPartyCard(currentPartyState);
                const completedCards = [...(currentPartyState.completedCards || []), { question: currentPartyState.card.question, answers: { ...(currentPartyState.answers || {}) } }];

                const nextIdx = (currentPartyState.cardIndex || 1) + 1;
                const used = Array.isArray(currentPartyState.usedQuestions) ? currentPartyState.usedQuestions : [];
                const nextCard = await buildRandomPartyCard(nextIdx, used);

                const advancedParty = {
                    ...currentPartyState,
                    completedCards: [...(currentPartyState.completedCards || []), { question: currentPartyState.card.question, mode: currentPartyState.card.mode, modeLabel: currentPartyState.card.modeLabel, answers: { ...(currentPartyState.answers || {}) } }],
                    cardIndex: nextIdx,
                    card: nextCard,
                    usedQuestions: [...used, nextCard.question],
                    answers: { andrea: '', emma: '' },
                    nextReady: { andrea: false, emma: false },
                    updatedAt: Date.now()
                };
                savePartyState(advancedParty);
            } else {
                savePartyState({
                    ...currentPartyState,
                    nextReady: updatedNext,
                    updatedAt: Date.now()
                });
            }
        }

        function archiveCompletedPartyCard(partyObj) {
            if (!partyObj || !partyObj.card) return;
            const c = partyObj.card;
            const ansA = (partyObj.answers && partyObj.answers.andrea) || '—';
            const ansE = (partyObj.answers && partyObj.answers.emma) || '—';
            const mappedGameType = c.mode === 'chitranoi' ? 'chitranoi' : (c.mode === 'siono' ? 'verofalso' : (c.mode === 'flags' ? 'flags' : 'domande'));

            const entry = {
                id: 'party_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                gameType: mappedGameType,
                cat: `Party · ${c.modeLabel}`,
                q: c.question,
                outcome: `Andrea: ${ansA} · Emma: ${ansE}`,
                note: '',
                fav: false,
                createdAt: Date.now()
            };

            const saved = getSavedCards();
            saveCardsList([entry, ...saved]);
            renderAnsweredList();
        }

        function renderPartySummary(summary) {
            if (!summary) return;
            // Il riepilogo visualizza esclusivamente le carte archiviate nella sessione
            // rappresentata da questo summary, mai l'intero partyHistory.
            const cards = Array.isArray(summary.cards) ? summary.cards : (summary.lastCard ? [summary.lastCard] : []);
            const history = Array.isArray(currentPartyState?.partyHistory) ? currentPartyState.partyHistory : [];
            const allTimeTotal = history.reduce((sum, party) => sum + (Array.isArray(party.cards) ? party.cards.length : Number(party.totalCards) || 0), 0);
            const partyCount = history.length || 1;
            partySummaryStats.textContent = `Ultimo Party: ${cards.length} ${cards.length === 1 ? 'carta' : 'carte'} · Totale: ${allTimeTotal || cards.length} ${((allTimeTotal || cards.length) === 1) ? 'carta' : 'carte'} in ${partyCount} Party`;
            partySummaryAllCards.innerHTML = '';
            if (!cards.length) {
                const empty = document.createElement('p');
                empty.className = 'party-summary-question';
                empty.textContent = 'Non ci sono ancora domande completate in questo Party.';
                partySummaryAllCards.appendChild(empty);
            }
            cards.forEach((card, index) => {
                const item = document.createElement('article');
                item.className = 'party-summary-entry';
                const question = document.createElement('p');
                question.className = 'party-summary-question';
                question.textContent = `${index + 1}. ${card.question || 'Domanda'}`;
                if (card.modeLabel) {
                    const mode = document.createElement('span');
                    mode.className = 'party-summary-difference';
                    mode.textContent = card.modeLabel;
                    item.appendChild(mode);
                }
                const answers = document.createElement('div');
                answers.className = 'party-summary-answers';
                const a = String(card.answers?.andrea || 'Non ha risposto').trim();
                const e = String(card.answers?.emma || 'Non ha risposto').trim();
                const different = a.toLocaleLowerCase('it-IT') !== e.toLocaleLowerCase('it-IT');
                [['Andrea', a], ['Emma', e]].forEach(([name, value]) => {
                    const box = document.createElement('div');
                    box.className = 'party-summary-answer';
                    const label = document.createElement('strong');
                    label.textContent = name;
                    const answer = document.createElement('span');
                    answer.textContent = value;
                    box.append(label, answer);
                    answers.appendChild(box);
                });
                item.classList.add(different ? 'has-different-answers' : 'has-matching-answers');
                const verdict = document.createElement('span');
                verdict.className = 'party-summary-difference';
                verdict.textContent = different ? '↔ Risposte diverse' : '✓ Stessa risposta';
                verdict.classList.add(different ? 'is-different' : 'is-matching');
                item.append(question, answers, verdict);
                partySummaryAllCards.appendChild(item);
            });
            partySummaryBackdrop.classList.add('is-open');
        }

        function getLatestPartySummary() {
            if (!currentPartyState) return null;
            if (currentPartyState.status === 'finished' && currentPartyState.summary) return currentPartyState.summary;
            if (currentPartyState.lastPartySummary) return currentPartyState.lastPartySummary;
            const history = Array.isArray(currentPartyState.partyHistory) ? currentPartyState.partyHistory : [];
            if (history.length) {
                return [...history].sort((a, b) => (Number(b.finishedAt) || 0) - (Number(a.finishedAt) || 0))[0];
            }
            if (Array.isArray(currentPartyState.completedCards) && currentPartyState.completedCards.length) {
                return {
                    partyId: currentPartyState.partyId || null,
                    cards: currentPartyState.completedCards,
                    totalCards: currentPartyState.completedCards.length,
                    finishedAt: currentPartyState.updatedAt || Date.now()
                };
            }
            return null;
        }

        function renderPartyUI() {
            const me = getCurrentPlayerKey();
            const partner = me === 'andrea' ? 'emma' : 'andrea';
            const partnerName = getPlayerDisplayName(partner);

            partyHeaderBtn.classList.remove('is-join', 'is-live');
            partyTopBadge.style.display = 'inline-flex';
            const previousSummary = getLatestPartySummary();
            partySummaryOpenBtn.style.display = previousSummary ? 'inline-flex' : 'none';
            partyVignetteDismissBtn.style.display = 'none';
            if (currentPartyState && currentPartyState.status === 'finished') {
                partyHeaderBtn.classList.add('is-live');
                partyHeaderBtnLabel.textContent = 'Nuovo Party';
                const dismissedForParty = localStorage.getItem('loveApp_partySummaryDismissed_' + getCurrentPlayerKey());
                const currentSummaryId = String(previousSummary?.partyId || currentPartyState.partyId || currentPartyState.updatedAt || 'latest');
                if (dismissedForParty === currentSummaryId) partyVignetteWrap.classList.remove('is-open');
                else partyVignetteWrap.classList.add('is-open');
                partyTopBadge.style.display = 'none';
                partySummaryOpenBtn.style.display = 'inline-flex';
                partyVignetteDismissBtn.style.display = 'inline-flex';
                partyStopBtn.style.display = 'none';
                partyWaitingState.style.display = 'none';
                partyActiveGameState.style.display = 'none';
                partySummaryOpenBtn.textContent = 'Riepilogo scorso party';
                return;
            }

            // 1. Nessun party aperto
            if (!currentPartyState || currentPartyState.status === 'closed') {
                partyHeaderBtnLabel.textContent = 'Crea Party';
                partyVignetteWrap.classList.remove('is-open');
                return;
            }

            const isCreator = currentPartyState.creator === me;

            // 2. Party aperto in attesa dell'altro giocatore
            if (currentPartyState.status === 'waiting') {
                if (isCreator) {
                    partyHeaderBtn.classList.add('is-live');
                    partyHeaderBtnLabel.textContent = 'Party in attesa';
                    partyVignetteWrap.classList.add('is-open');
                    partyTopBadge.textContent = 'Party creato';
                    partyStopBtn.style.display = 'inline-block';
                    partyWaitingState.style.display = 'flex';
                    partyActiveGameState.style.display = 'none';
                    partyWaitingTitle.textContent = `Aspettando ${partnerName}...`;
                    partyWaitingSub.textContent = `Appena ${partnerName} apre Carte e preme “Aggiungiti al Party”, la carta apparirà a entrambi nello stesso momento.`;
                } else {
                    // All'altro utente compare "Aggiungiti al Party" al posto di "Crea Party"
                    partyHeaderBtn.classList.add('is-join');
                    partyHeaderBtnLabel.textContent = 'Aggiungiti al Party';
                    partyVignetteWrap.classList.add('is-open');
                    partyTopBadge.textContent = `Invito da ${getPlayerDisplayName(currentPartyState.creator)}`;
                    partyStopBtn.style.display = 'none';
                    partyWaitingState.style.display = 'flex';
                    partyActiveGameState.style.display = 'none';
                    partyWaitingTitle.textContent = `${getPlayerDisplayName(currentPartyState.creator)} ha aperto un Party!`;
                    partyWaitingSub.textContent = 'Tocca il tasto “Aggiungiti al Party” qui in alto per iniziare subito insieme.';
                }
                return;
            }

            // 3. Party attivo: entrambi uniti, carta simultanea
            if (currentPartyState.status === 'playing' && currentPartyState.card) {
                partyHeaderBtn.classList.add('is-live');
                partyHeaderBtnLabel.textContent = 'Party Live';
                partyVignetteWrap.classList.add('is-open');
                partyTopBadge.textContent = 'Party Live · Andrea & Emma';

                // Il gioco lo può fermare solo il creatore del party
                partyStopBtn.style.display = isCreator ? 'inline-block' : 'none';

                partyWaitingState.style.display = 'none';
                partyActiveGameState.style.display = 'flex';

                const card = currentPartyState.card;
                const myAnswer = (currentPartyState.answers && currentPartyState.answers[me]) || '';
                const partnerAnswer = (currentPartyState.answers && currentPartyState.answers[partner]) || '';
                const bothAnswered = myAnswer.length > 0 && partnerAnswer.length > 0;

                partyCardModeLabel.textContent = card.modeLabel;
                partyCardIndexLabel.textContent = `Carta #${card.index}`;
                partyCardQuestionText.textContent = card.question;
                if (card.generatedBy === 'cloudflare-ai') markGeminiCloud(partyCardQuestionText);

                // Mostra il controllo di risposta giusto in base al tipo di carta
                partyMltChoices.style.display = card.mode === 'chitranoi' ? 'grid' : 'none';
                partyYnChoices.style.display = card.mode === 'siono' ? 'grid' : 'none';
                partyFlagsChoices.style.display = card.mode === 'flags' ? 'grid' : 'none';
                partyOpenChoiceBox.style.display = card.mode === 'domande' ? 'flex' : 'none';

                if (card.mode === 'chitranoi') {
                    partyChoiceAndrea.classList.toggle('is-voted', myAnswer === 'Andrea');
                    partyChoiceEmma.classList.toggle('is-voted', myAnswer === 'Emma');
                } else if (card.mode === 'siono') {
                    partyChoiceSi.classList.toggle('is-selected', myAnswer === 'Sì');
                    partyChoiceNo.classList.toggle('is-selected', myAnswer === 'No');
                } else if (card.mode === 'flags') {
                    partyFlagRedBtn.classList.toggle('is-selected', myAnswer === '🚩 Red flag');
                    partyFlagGreenBtn.classList.toggle('is-selected', myAnswer === '💚 Green flag');
                    partyFlagNeutralBtn.classList.toggle('is-selected', myAnswer === '⚪ Neutrale');
                } else if (card.mode === 'domande') {
                    if (document.activeElement !== partyOpenInput) {
                        partyOpenInput.value = myAnswer;
                    }
                    partyConfirmOpenBtn.textContent = myAnswer ? 'Risposta salvata ✓ (Aggiorna)' : 'Conferma risposta ✓';
                }

                // Segretezza finché entrambi non rispondono
                if (bothAnswered) {
                    partySecretHint.textContent = '✨ Entrambi avete risposto! Ecco il confronto:';
                    partyRevealGrid.style.display = 'grid';
                    partyRevealAndrea.textContent = currentPartyState.answers.andrea;
                    partyRevealEmma.textContent = currentPartyState.answers.emma;
                } else {
                    partyRevealGrid.style.display = 'none';
                    if (!myAnswer && !partnerAnswer) {
                        partySecretHint.textContent = '🔒 Rispondete entrambi: le risposte restano segrete fino alla fine';
                    } else if (myAnswer && !partnerAnswer) {
                        partySecretHint.textContent = `🔒 Hai risposto! In attesa della risposta segreta di ${partnerName}...`;
                    } else {
                        partySecretHint.textContent = `🔒 ${partnerName} ha già risposto! Tocca a te svelare il confronto`;
                    }
                }

                // Gestione stato Next (si va avanti solo quando tutti e due lo schiacciano, con possibilità di tornare indietro)
                const myNext = !!(currentPartyState.nextReady && currentPartyState.nextReady[me]);
                const partnerNext = !!(currentPartyState.nextReady && currentPartyState.nextReady[partner]);
                const nextCount = (myNext ? 1 : 0) + (partnerNext ? 1 : 0);

                partyNextCounterText.textContent = `Next: ${nextCount}/2`;
                partyNextBtn.disabled = !bothAnswered || myNext;
                partyNextBtn.textContent = myNext ? `In attesa di ${partnerName}...` : 'Next ➔';
                partyUndoNextBtn.style.display = myNext ? 'inline-block' : 'none';

                if (!bothAnswered) {
                    partyPartnerStatusText.textContent = 'Rispondete entrambi per abilitare Next';
                } else if (myNext && !partnerNext) {
                    partyPartnerStatusText.textContent = `Hai premuto Next · Aspettando ${partnerName}`;
                } else if (!myNext && partnerNext) {
                    partyPartnerStatusText.textContent = `${partnerName} è pronto/a · Premi Next`;
                } else {
                    partyPartnerStatusText.textContent = 'Pronti per la prossima carta!';
                }
            }
        }

        // =========================================================
        // STORAGE UNIFICATO PER TUTTE E 3 LE SEZIONI
        // =========================================================
        const EMMA_AI_ENDPOINT='https://emma-ai.qyrorivolution.workers.dev';
const emmaAiPendingRequests=new Map();
function getAiQuestionFallback(mode,history=[]){
 const m=String(mode||'').toLocaleLowerCase('it');
 let pool=null;
 if(/chi tra noi due|chi tra i due|chi dei due/.test(m))pool=[
  'Chi tra i due, secondo te, si orienterebbe meglio in una città sconosciuta?',
  'Chi tra i due, secondo te, proverebbe per primo un’attività completamente nuova?',
  'Chi tra i due, secondo te, sceglierebbe più facilmente la meta di un viaggio?',
  'Chi tra i due, secondo te, ricorderebbe meglio le indicazioni dopo averle ascoltate?',
  'Chi tra i due, secondo te, inizierebbe più facilmente una conversazione con uno sconosciuto?'
 ];
 else if(/sì o no|si o no/.test(m))pool=[
  'Ti piacerebbe vivere per un anno in un altro Paese?',
  'Hai mai provato uno sport completamente nuovo?',
  'Preferisci organizzare un viaggio nei minimi dettagli?',
  'Vorresti imparare una lingua nuova nei prossimi mesi?',
  'Pensi che riusciresti a stare una settimana senza social?'
 ];
 else if(/red flag|green flag|situazione red flag/.test(m))pool=[
  'Se una persona ascolta con attenzione il partner quando racconta una giornata difficile, per te è Red Flag, Green Flag o Neutrale?',
  'Se qualcuno controlla di nascosto il telefono del partner senza permesso, per te è Red Flag, Green Flag o Neutrale?',
  'Se una persona annulla spesso gli impegni all’ultimo momento senza avvisare, per te è Red Flag, Green Flag o Neutrale?',
  'Se qualcuno incoraggia il partner a coltivare i propri interessi e le proprie amicizie, per te è Red Flag, Green Flag o Neutrale?'
 ];
 if(!pool&&/categoria dolci/.test(m))pool=['Ti ricordi un piccolo gesto che ti ha fatto sentire davvero speciale?','Quale momento insieme ti piacerebbe rivivere con calma?','Che cosa ti fa sentire più apprezzato/a nella quotidianità?'];
 else if(!pool&&/categoria divertenti/.test(m))pool=['Quale talento assurdo ti piacerebbe avere per un giorno?','Quale posto vorresti visitare anche solo per un weekend?','Quale cibo potresti mangiare per un’intera settimana?'];
 else if(!pool&&/categoria profonde/.test(m))pool=['Quale scelta ti ha insegnato di più su te stesso/a?','Che cosa vorresti avere il coraggio di provare?','Quale aspetto di te vorresti migliorare nei prossimi mesi?'];
 else if(!pool&&/categoria senza filtri|categoria piccanti/.test(m))pool=['C’è qualcosa che vorresti confidare ma non hai ancora trovato il momento?','Quale dettaglio ti colpisce subito in una persona?','Quale desiderio ti piacerebbe condividere apertamente?'];
 else if(!pool&&/domande/.test(m))pool=['Ti è mai capitato di cambiare idea su qualcosa dopo averne parlato con qualcuno?','Quale esperienza nuova ti piacerebbe provare nei prossimi mesi?','Quale argomento ti incuriosisce sempre anche quando non lo conosci bene?','C’è una cosa che vorresti imparare solo per soddisfare una tua curiosità?'];
 if(!pool)return '';
 const used=new Set(Array.from(history||[]).map(x=>String(x).trim().toLocaleLowerCase('it')));
 return pool.find(q=>!used.has(q.toLocaleLowerCase('it')))||pool[Math.floor(Math.random()*pool.length)];
}
async function requestEmmaAiQuestion(section,history,mode='',signal){
 if(!window.firebase||!firebase.auth)throw Error('Firebase Auth non disponibile.');const auth=firebase.auth();
 if(typeof auth.authStateReady==='function'){try{await auth.authStateReady();}catch(_){}}
 if(!auth.currentUser&&window.LoveAuth?.ensurePageAccess)await window.LoveAuth.ensurePageAccess();
 if(!auth.currentUser)throw Error('Sessione Firebase non disponibile.');const token=await auth.currentUser.getIdToken();
 const r=await fetch(EMMA_AI_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({section,mode,askedTo:getPlayerDisplayName(getCurrentPlayerKey()),history:(history||[]).slice(-80)}),signal:signal});
 const d=await r.json().catch(()=>({}));
 if(!r.ok||!d.success||typeof d.question!=='string'){
  const detail=typeof d.details==='string'?d.details:'';
  const suffix=detail?(' — '+detail):'';
  const err=new Error((d.error||'Generazione Cloudflare AI non disponibile.')+suffix);err.status=r.status;err.retryAfter=r.headers.get('Retry-After');throw err;
 }
 const question=d.question.trim();
 const forbiddenQuestion=/(carte|carta|schede|mazz[oi]|giocator[ei]|poker|tavolo da gioco|marito|moglie|coniugi|spos[oi]|fidanzat[oaie]|vostro|vostra|(^|[^a-z])voi([^a-z]|$))/i;
 const hasNames=/(^|[^a-z])(andrea|emma)([^a-z]|$)/i.test(question);
 const m=String(mode||'').toLocaleLowerCase('it');
 const isMlt=/chi tra noi due|chi tra i due|chi dei due/.test(m);
 const isYesNo=/sì o no|si o no/.test(m);
 const isFlag=/red flag|green flag|situazione red flag/.test(m);
 const validMlt=/^chi (tra i due|dei due)\b/i.test(question);
 const validYesNo=/^(ti |hai |sei |sai |conosci |preferisci |vorresti |pensi |credi |saresti |avresti |è |e' |e\s)/i.test(question);
 const validFlag=/^(se |quando )/i.test(question)&&/red flag/i.test(question)&&/green flag/i.test(question)&&/neutrale/i.test(question);
 if(forbiddenQuestion.test(question)||!question.includes('?')||hasNames||(isMlt&&!validMlt)||(isYesNo&&!validYesNo)||(isFlag&&!validFlag)){const fallback=getAiQuestionFallback(mode,history);if(fallback)return fallback;throw new Error('La domanda generata non rispetta il tipo di risposta previsto. Riprova.');}
 return question;
}
async function pickAiCardQuestion(section,used,mode=''){
 const key=section+'|'+mode;
 if(emmaAiPendingRequests.has(key))return emmaAiPendingRequests.get(key);
 const pending=(async()=>{
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),2200);
  try{
   return await requestEmmaAiQuestion(section,Array.from(used||[]),mode,controller.signal);
  }catch(e){
   const fallback=getAiQuestionFallback(mode,used);
   if(fallback)return fallback;
   console.error('Generazione Cloudflare AI non riuscita:',e);
   const msg=e.status===429
    ?'Cloudflare AI ha raggiunto il limite gratuito giornaliero. '+(e.message||'')+'\\n\\nAttendi qualche minuto e riprova.'
    :'Cloudflare AI non è disponibile: '+(e.message||'Riprova tra poco.');
   alert(msg);return '';
  }finally{
   clearTimeout(timeout);
   emmaAiPendingRequests.delete(key);
  }
 })();
 emmaAiPendingRequests.set(key,pending);return pending;
}
function markGeminiCloud(element){
 if(!element||!element.parentElement)return;
 element.parentElement.querySelectorAll('.cloudflare-ai-check').forEach(n=>n.remove());
 const badge=document.createElement('span');badge.className='cloudflare-ai-check';badge.textContent='✓';badge.title='Generata da Cloudflare Workers AI';badge.setAttribute('aria-label','Generata da Cloudflare Workers AI');
 badge.style.cssText='display:inline-flex;align-items:center;justify-content:center;margin-left:6px;width:13px;height:13px;border-radius:50%;background:#20a464;color:#fff;font-size:9px;font-weight:900;line-height:1;vertical-align:middle;flex:0 0 auto;';
 element.insertAdjacentElement('afterend',badge);
}
function getSavedCards() {
            try {
                const raw = localStorage.getItem(STORAGE_KEYS.answeredCards);
                const parsed = raw ? JSON.parse(raw) : [];
                if (!Array.isArray(parsed)) return [];
                return parsed.map(item => ({
                    ...item,
                    gameType: item.gameType || 'domande',
                    note: typeof item.note === 'string' ? item.note : ''
                }));
            } catch (e) {
                return [];
            }
        }

        function saveCardsList(list) {
            try {
                localStorage.setItem(STORAGE_KEYS.answeredCards, JSON.stringify(list));
            } catch (e) {}
            updateAnsweredBadge(list.length);
        }

        function updateAnsweredBadge(count) {
            answeredCountBadge.textContent = count;
        }

        function formatTimestamp(ts) {
            try {
                const d = new Date(ts);
                return d.toLocaleDateString('it-IT', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                });
            } catch (e) {
                return '';
            }
        }

        function syncFavBtnElement(btnEl, cardId) {
            if (!btnEl) return;
            const item = cardId ? getSavedCards().find(c => c.id === cardId) : null;
            const isFav = !!(item && item.fav);
            btnEl.classList.toggle('is-fav', isFav);
            const svg = btnEl.querySelector('svg');
            if (svg) svg.setAttribute('fill', isFav ? 'currentColor' : 'none');
        }

        function syncAllCurrentFavButtons() {
            syncFavBtnElement(currentFavBtn, currentDisplayedCardId);
            syncFavBtnElement(mltFavBtn, currentMltCardId);
            syncFavBtnElement(tfFavBtn, currentTfCardId);
            syncFavBtnElement(flagsFavBtn, currentFlagsCardId);
        }

        function toggleFavoriteById(id) {
            if (!id) return;
            softVibrate(14);
            const list = getSavedCards();
            const updated = list.map(item => {
                if (item.id === id) {
                    return { ...item, fav: !item.fav };
                }
                return item;
            });
            saveCardsList(updated);
            syncAllCurrentFavButtons();
            if (reviewingCardId === id) {
                const target = updated.find(c => c.id === id);
                if (target) updateReviewModalFavUI(!!target.fav);
            }
            renderAnsweredList();
        }

        function updateCardOutcomeById(id, outcomeText) {
            if (!id) return;
            const list = getSavedCards();
            const updated = list.map(item => {
                if (item.id === id) {
                    return { ...item, outcome: outcomeText };
                }
                return item;
            });
            saveCardsList(updated);
            renderAnsweredList();
        }

        function updateCardNoteById(id, noteText) {
            if (!id) return;
            const cleanNote = (noteText || '').trim();
            const list = getSavedCards();
            const updated = list.map(item => {
                if (item.id === id) {
                    return { ...item, note: cleanNote };
                }
                return item;
            });
            saveCardsList(updated);
            renderAnsweredList();
        }

        // =========================================================
        // 1. LOGICA DOMANDE
        // =========================================================
        function generateFreshDynamicQuestion(moodKey) {
            const keys = moodKey === 'tutte' ? Object.keys(GENERATIVE_POOLS) : [moodKey];
            const chosenKey = keys[Math.floor(Math.random() * keys.length)];
            const pool = GENERATIVE_POOLS[chosenKey];
            const tpl = pool.templates[Math.floor(Math.random() * pool.templates.length)];

            const filled = tpl.replace(/\{(\w+)\}/g, (_, slotName) => {
                const options = pool.slots[slotName] || ['questo momento'];
                return options[Math.floor(Math.random() * options.length)];
            });

            return { mood: chosenKey, cat: pool.cat, q: filled };
        }

        function pickNeverRepeatedQuestion(moodKey, askedTexts) {
            const curatedPool = CURATED_QUESTIONS.filter(
                item => (moodKey === 'tutte' || item.mood === moodKey) && !askedTexts.has(item.q)
            );

            const useCurated = curatedPool.length > 0 && (Math.random() < 0.65 || curatedPool.length > 4);
            if (useCurated) {
                return curatedPool[Math.floor(Math.random() * curatedPool.length)];
            }

            for (let attempt = 0; attempt < 30; attempt++) {
                const candidate = generateFreshDynamicQuestion(moodKey);
                if (!askedTexts.has(candidate.q)) {
                    return candidate;
                }
            }

            const fallback = generateFreshDynamicQuestion(moodKey);
            return {
                ...fallback,
                q: `${fallback.q} (Round #${askedTexts.size + 1})`
            };
        }

        async function drawNewQuestionCard() {
            softVibrate(18);
            const saved = getSavedCards();
            const domandeSaved = saved.filter(c => c.gameType === 'domande');
            const askedTexts = new Set(saved.map(item => item.q).filter(Boolean));
            const categoryGuidance = {dolci:'categoria dolci: domande generiche e tenere su affetto, gesti e momenti della relazione, senza nomi propri e adatte a entrambi',divertenti:'categoria divertenti: domande generiche e leggere su hobby, viaggi, cibo, musica, film, sport, animali e curiosità; senza nomi propri e adatte a entrambi',profonde:'categoria profonde: domande generiche su pensieri, personalità, sogni, paure, scelte ed esperienze; senza nomi propri e adatte a entrambi',piccanti:'categoria senza filtri: domande generiche e dirette su attrazione e desideri, con linguaggio naturale e non volgare, senza nomi propri'}; const aiQuestion = await pickAiCardQuestion('carte', askedTexts, selectedMood === 'tutte' ? 'domande di tutte le categorie: alterna dolci, divertenti, profonde e senza filtri; includi anche argomenti generali come hobby, viaggi, musica, cinema, cibo, sport, scuola e tecnologia' : categoryGuidance[selectedMood] || ('categoria ' + selectedMood));
            if (!aiQuestion) return;
            const chosen = {mood:selectedMood,cat:selectedMood === 'tutte' ? 'Domande' : selectedMood,q:aiQuestion};

            const entry = {
                id: 'dom_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                gameType: 'domande',
                mood: chosen.mood,
                cat: chosen.cat,
                q: chosen.q,
                outcome: '',
                note: '',
                fav: false,
                createdAt: Date.now()
            };

            currentDisplayedCardId = entry.id;

            questionVignetteWrap.classList.remove('is-open');
            void questionVignetteWrap.offsetWidth;
            vignetteCategory.textContent = chosen.cat;
            vignetteNumber.textContent = `#${domandeSaved.length + 1}`;
            vignetteQuestionText.textContent = chosen.q;
            markGeminiCloud(vignetteQuestionText);
            questionVignetteWrap.classList.add('is-open');

            const updated = [entry, ...saved];
            saveCardsList(updated);
            syncAllCurrentFavButtons();
            renderAnsweredList();
        }

        // =========================================================
        // 2. LOGICA CHI TRA NOI DUE? (Andrea vs Emma) + Cambia/Annulla Voto
        // =========================================================
        function loadMltScores() {
            try {
                const raw = localStorage.getItem(STORAGE_KEYS.mltScores);
                const parsed = raw ? JSON.parse(raw) : null;
                if (parsed && typeof parsed.p1 === 'number' && typeof parsed.p2 === 'number') {
                    return parsed;
                }
            } catch (e) {}
            return { p1: 0, p2: 0 };
        }

        function saveMltScores() {
            try {
                localStorage.setItem(STORAGE_KEYS.mltScores, JSON.stringify(mltScores));
            } catch (e) {}
            mltScore1.textContent = mltScores.p1;
            mltScore2.textContent = mltScores.p2;
        }

        function updateMltVoteUI() {
            mltVoteBtn1.classList.toggle('is-voted', mltCurrentVote === 1);
            mltVoteBtn2.classList.toggle('is-voted', mltCurrentVote === 2);

            if (mltCurrentVote === 0) {
                mltVoteUndoRow.classList.remove('is-visible');
            } else {
                const votedName = mltCurrentVote === 1 ? 'Andrea' : 'Emma';
                mltVoteStatusText.textContent = `Punto assegnato a ${votedName}`;
                mltVoteUndoRow.classList.add('is-visible');
            }
        }

        function pickFreshMltCard(askedTexts) {
            const avail = MLT_CARDS.filter(q => !askedTexts.has(q));
            if (avail.length > 0 && Math.random() < 0.72) {
                return avail[Math.floor(Math.random() * avail.length)];
            }
            for (let i = 0; i < 25; i++) {
                const tpl = MLT_GENERATIVE_TEMPLATES[Math.floor(Math.random() * MLT_GENERATIVE_TEMPLATES.length)];
                const text = tpl.replace(/\{(\w+)\}/g, (_, key) => {
                    const arr = MLT_GENERATIVE_SLOTS[key] || [''];
                    return arr[Math.floor(Math.random() * arr.length)];
                });
                if (!askedTexts.has(text)) {
                    return text;
                }
            }
            return MLT_CARDS[Math.floor(Math.random() * MLT_CARDS.length)];
        }

        async function drawNewMltCard() {
            softVibrate(18);
            const saved = getSavedCards();
            const mltSaved = saved.filter(c => c.gameType === 'chitranoi');
            const askedTexts = new Set(saved.map(item => item.q).filter(Boolean));
            const text = await pickAiCardQuestion('carte', askedTexts, 'Chi tra noi due');
            if (!text) return;
            mltCurrentVote = 0;
            updateMltVoteUI();

            const entry = {
                id: 'mlt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                gameType: 'chitranoi',
                cat: 'Chi tra noi due?',
                q: text,
                outcome: '',
                note: '',
                fav: false,
                createdAt: Date.now()
            };

            currentMltCardId = entry.id;

            mltVignetteWrap.classList.remove('is-open');
            void mltVignetteWrap.offsetWidth;
            mltCardCount.textContent = `#${mltSaved.length + 1}`;
            mltQuestionText.textContent = text;
            markGeminiCloud(mltQuestionText);
            mltVignetteWrap.classList.add('is-open');

            const updated = [entry, ...saved];
            saveCardsList(updated);
            syncAllCurrentFavButtons();
            renderAnsweredList();
        }

        function voteMltPlayer(playerNum) {
            softVibrate(20);
            if (mltCurrentVote === playerNum) {
                undoMltVote();
                return;
            }

            if (mltCurrentVote === 1) {
                mltScores.p1 = Math.max(0, mltScores.p1 - 1);
            } else if (mltCurrentVote === 2) {
                mltScores.p2 = Math.max(0, mltScores.p2 - 1);
            }

            mltCurrentVote = playerNum;
            const chosenName = playerNum === 1 ? 'Andrea' : 'Emma';
            if (playerNum === 1) {
                mltScores.p1++;
            } else {
                mltScores.p2++;
            }

            saveMltScores();
            updateMltVoteUI();

            if (currentMltCardId) {
                updateCardOutcomeById(currentMltCardId, `Votato: ${chosenName}`);
            }
        }

        function undoMltVote() {
            if (mltCurrentVote === 0) return;
            softVibrate(14);
            if (mltCurrentVote === 1) {
                mltScores.p1 = Math.max(0, mltScores.p1 - 1);
            } else if (mltCurrentVote === 2) {
                mltScores.p2 = Math.max(0, mltScores.p2 - 1);
            }
            mltCurrentVote = 0;
            saveMltScores();
            updateMltVoteUI();

            if (currentMltCardId) {
                updateCardOutcomeById(currentMltCardId, '');
            }
        }

        // =========================================================
        // 3. LOGICA SÌ O NO?
        // =========================================================
        function pickFreshYnCard(askedTexts) {
            const avail = YES_NO_CARDS.filter(q => !askedTexts.has(q));
            if (avail.length > 0 && Math.random() < 0.72) {
                return avail[Math.floor(Math.random() * avail.length)];
            }
            const genAvail = YN_GENERATIVE_TEMPLATES.filter(q => !askedTexts.has(q));
            if (genAvail.length > 0) {
                return genAvail[Math.floor(Math.random() * genAvail.length)];
            }
            return YES_NO_CARDS[Math.floor(Math.random() * YES_NO_CARDS.length)];
        }

        async function drawNewTfCard() {
            softVibrate(18);
            const saved = getSavedCards();
            const tfSaved = saved.filter(c => c.gameType === 'verofalso');
            const askedTexts = new Set(saved.map(item => item.q).filter(Boolean));
            const text = await pickAiCardQuestion('carte', askedTexts, 'Sì o No');
            if (!text) return;

            tfBtnSi.classList.remove('is-selected');
            tfBtnNo.classList.remove('is-selected');
            tfVerdictBanner.classList.remove('is-visible');
            tfVerdictBanner.textContent = '';

            const entry = {
                id: 'yn_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                gameType: 'verofalso',
                cat: 'Sì o No?',
                q: text,
                outcome: '',
                note: '',
                fav: false,
                createdAt: Date.now()
            };

            currentTfCardId = entry.id;

            tfVignetteWrap.classList.remove('is-open');
            void tfVignetteWrap.offsetWidth;
            tfCardCount.textContent = `#${tfSaved.length + 1}`;
            tfQuestionText.textContent = text;
            markGeminiCloud(tfQuestionText);
            tfVignetteWrap.classList.add('is-open');

            const updated = [entry, ...saved];
            saveCardsList(updated);
            syncAllCurrentFavButtons();
            renderAnsweredList();
        }

        function answerYesNo(choice) {
            softVibrate(16);
            const isSi = choice === 'si';
            tfBtnSi.classList.toggle('is-selected', isSi);
            tfBtnNo.classList.toggle('is-selected', !isSi);
            tfVerdictBanner.textContent = isSi
                ? 'Risposta: ✓ SÌ! Adesso raccontate il dettaglio o il ricordo legato a questa risposta.'
                : 'Risposta: ✕ NO! Spiegatevi il perché (o confessate se qualcuno sta bluffando!).';
            tfVerdictBanner.classList.add('is-visible');

            if (currentTfCardId) {
                updateCardOutcomeById(currentTfCardId, isSi ? 'Risposta: ✓ Sì' : 'Risposta: ✕ No');
            }
        }

        // =========================================================
        async function drawNewFlagsCard(){
            softVibrate(18);const saved=getSavedCards(),old=saved.filter(c=>c.gameType==='flags'),used=new Set(saved.map(item=>item.q).filter(Boolean));
            const q=await pickAiCardQuestion('carte',used,'situazione Red Flag Green Flag Neutrale');
            if(!q)return;
            if(!/^(se |quando )/i.test(q)||/(^|[^a-z])(andrea|emma)([^a-z]|$)/i.test(q)||!/red flag/i.test(q)||!/green flag/i.test(q)||!/neutrale/i.test(q)){alert('La situazione generata non è adatta a queste risposte. Riprova.');return;}
            const entry={id:'flag_'+Date.now()+'_'+Math.random().toString(36).slice(2,7),gameType:'flags',cat:'Red flag / Green flag',q,outcome:'',note:'',fav:false,createdAt:Date.now()};
            currentFlagsCardId=entry.id;[flagRedBtn,flagGreenBtn,flagNeutralBtn].forEach(b=>b.classList.remove('is-selected'));flagsVerdictBanner.classList.remove('is-visible');flagsVerdictBanner.textContent='';
            flagsVignetteWrap.classList.remove('is-open');void flagsVignetteWrap.offsetWidth;flagsCardCount.textContent='#'+(old.length+1);flagsQuestionText.textContent=q;markGeminiCloud(flagsQuestionText);flagsVignetteWrap.classList.add('is-open');
            saveCardsList([entry,...saved]);syncAllCurrentFavButtons();renderAnsweredList();
        }
        function answerFlags(choice){
            if(!currentFlagsCardId)return;softVibrate(16);const labels={red:'🚩 Red flag',green:'💚 Green flag',neutral:'Neutrale'},label=labels[choice];if(!label)return;
            [flagRedBtn,flagGreenBtn,flagNeutralBtn].forEach(b=>b.classList.toggle('is-selected',b.dataset.flagChoice===choice));
            flagsVerdictBanner.textContent=label+' — confrontatevi sul motivo della vostra scelta.';flagsVerdictBanner.classList.add('is-visible');updateCardOutcomeById(currentFlagsCardId,label);
        }

        // MODALE CON NOTA PERSONALE E RENDER ANSWERED DIVISO IN 4 GRUPPI
        // =========================================================
        function updateReviewModalFavUI(isFav) {
            reviewModalFavBtn.classList.toggle('is-fav', isFav);
            const svg = reviewModalFavBtn.querySelector('svg');
            if (svg) svg.setAttribute('fill', isFav ? 'currentColor' : 'none');
        }

        function openReviewModal(item) {
            softVibrate(12);
            reviewingCardId = item.id;
            reviewModalCategory.textContent = item.cat || 'Carta salvata';
            reviewModalDate.textContent = formatTimestamp(item.createdAt);
            reviewModalQuestion.textContent = item.q;
            if (item.outcome) {
                reviewModalOutcome.textContent = item.outcome;
                reviewModalOutcome.style.display = 'inline-flex';
            } else {
                reviewModalOutcome.style.display = 'none';
            }
            reviewModalNoteInput.value = item.note || '';
            reviewNoteStatus.textContent = '';
            updateReviewModalFavUI(!!item.fav);
            reviewModalBackdrop.classList.add('is-open');
        }

        function closeReviewModal() {
            if (reviewingCardId) {
                updateCardNoteById(reviewingCardId, reviewModalNoteInput.value);
            }
            reviewingCardId = null;
            reviewModalBackdrop.classList.remove('is-open');
        }

        function deleteSavedCard(id) {
            softVibrate(14);
            const updated = getSavedCards().filter(item => item.id !== id);
            saveCardsList(updated);
            if (currentDisplayedCardId === id) {
                currentDisplayedCardId = null;
            }
            if (currentMltCardId === id) {
                currentMltCardId = null;
                mltCurrentVote = 0;
                updateMltVoteUI();
            }
            if (currentTfCardId === id) currentTfCardId = null;
            renderAnsweredList();
        }

        function resetClearHistoryButton() {
            clearConfirmArmed = false;
            clearTimeout(clearConfirmResetTimer);
            clearHistoryBtn.classList.remove('is-confirming');
            clearHistoryBtn.textContent = 'Svuota';
        }

        function handleClearHistoryClick() {
            softVibrate(16);
            if (!clearConfirmArmed) {
                clearConfirmArmed = true;
                clearHistoryBtn.classList.add('is-confirming');
                clearHistoryBtn.textContent = 'Sicuri? Tocca ora';
                clearTimeout(clearConfirmResetTimer);
                clearConfirmResetTimer = setTimeout(() => {
                    resetClearHistoryButton();
                }, 3200);
                return;
            }

            resetClearHistoryButton();
            saveCardsList([]);
            currentDisplayedCardId = null;
            currentMltCardId = null;
            currentTfCardId = null;
            mltCurrentVote = 0;
            updateMltVoteUI();
            questionVignetteWrap.classList.remove('is-open');
            mltVignetteWrap.classList.remove('is-open');
            tfVignetteWrap.classList.remove('is-open');
            renderAnsweredList();
        }

        function buildSavedCardElement(item) {
            const card = document.createElement('article');
            card.className = 'answered-item liquid-glass-surface';

            const topRow = document.createElement('div');
            topRow.className = 'answered-item-top';

            const textEl = document.createElement('p');
            textEl.className = 'answered-item-text';
            textEl.textContent = item.q;
            textEl.addEventListener('click', () => openReviewModal(item));

            const starBtn = document.createElement('button');
            starBtn.type = 'button';
            starBtn.className = 'star-icon-btn' + (item.fav ? ' is-fav' : '');
            starBtn.setAttribute('aria-label', item.fav ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti');
            starBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="${item.fav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
            `;
            starBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleFavoriteById(item.id);
            });

            topRow.appendChild(textEl);
            topRow.appendChild(starBtn);
            card.appendChild(topRow);

            if (item.outcome) {
                const outcomeBadge = document.createElement('span');
                outcomeBadge.className = 'answered-outcome-pill';
                outcomeBadge.textContent = item.outcome;
                card.appendChild(outcomeBadge);
            }

            if (item.note && item.note.trim().length > 0) {
                const noteBox = document.createElement('div');
                noteBox.className = 'answered-note-preview';
                noteBox.textContent = `“${item.note}”`;
                noteBox.addEventListener('click', () => openReviewModal(item));
                card.appendChild(noteBox);
            }

            const metaRow = document.createElement('div');
            metaRow.className = 'answered-item-meta';

            const dateEl = document.createElement('span');
            dateEl.className = 'answered-item-date';
            dateEl.textContent = `${item.cat} · ${formatTimestamp(item.createdAt)}`;

            const actionsEl = document.createElement('div');
            actionsEl.className = 'answered-item-actions';

            const viewBtn = document.createElement('button');
            viewBtn.type = 'button';
            viewBtn.className = 'mini-pill-btn';
            viewBtn.textContent = item.note ? 'Modifica nota' : '+ Nota';
            viewBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openReviewModal(item);
            });

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'mini-pill-btn is-delete';
            delBtn.textContent = 'Elimina';
            delBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteSavedCard(item.id);
            });

            actionsEl.appendChild(viewBtn);
            actionsEl.appendChild(delBtn);

            metaRow.appendChild(dateEl);
            metaRow.appendChild(actionsEl);
            card.appendChild(metaRow);

            return card;
        }

        function normalizeSearchText(v){return (v||'').toLocaleLowerCase('it-IT').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();}
        function editDistance(a,b){const row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let prev=row[0];row[0]=i;for(let k=1;k<=b.length;k++){const old=row[k];row[k]=Math.min(row[k]+1,row[k-1]+1,prev+(a[i-1]===b[k-1]?0:1));prev=old;}}return row[b.length];}
        function scoreSavedCard(item,q){if(!q)return 1;const text=normalizeSearchText([item.q,item.cat,item.outcome,item.note].join(' '));if(text.includes(q))return 100+q.length;const terms=q.split(' ').filter(Boolean);return terms.reduce((sum,term)=>{let best=0;for(const word of text.split(' ')){if(word.startsWith(term))best=Math.max(best,8+term.length);else if(term.length>=2&&word.includes(term))best=Math.max(best,5+term.length);else if(term.length>=3){const distance=editDistance(term,word.slice(0,term.length+1));const similarity=1-distance/Math.max(term.length,word.length,1);if(similarity>=.62)best=Math.max(best,similarity*8);}}return sum+best;},0)/Math.max(terms.length,1);}

        function renderAnsweredList() {
            const fullList = getSavedCards();
            updateAnsweredBadge(fullList.length);
            answeredToolbar.style.display = fullList.length > 0 ? 'flex' : 'none';
            if (fullList.length === 0) {
                resetClearHistoryButton();
            }

            const query = normalizeSearchText(answeredSearchInput.value);
            const base = savedFilterMode === 'fav' ? fullList.filter(item => !!item.fav) : fullList;
            const filtered = base.map(item => ({ item, score: scoreSavedCard(item, query) }))
                .filter(row => !query || row.score >= 3)
                .sort((a,b) => b.score-a.score || (b.item.createdAt||0)-(a.item.createdAt||0))
                .map(row => row.item);

            answeredGroupsContainer.innerHTML = '';

            if (fullList.length === 0) {
                const emptyBox = document.createElement('div');
                emptyBox.className = 'answered-empty liquid-glass-surface';
                emptyBox.innerHTML = `
                    <p class="answered-empty-title">Nessuna carta ancora salvata</p>
                    <p class="answered-empty-sub">Torna su <strong>All</strong> e pesca una carta da una delle sezioni per vederla raccolta qui.</p>
                `;
                answeredGroupsContainer.appendChild(emptyBox);
                return;
            }

            if (filtered.length === 0 && query) {
                const noMatch = document.createElement('div');
                noMatch.className = 'answered-empty liquid-glass-surface';
                noMatch.innerHTML = '<p class="answered-empty-title">Nessuna domanda simile trovata</p><p class="answered-empty-sub">Prova con meno lettere o con un’altra parola.</p>';
                answeredGroupsContainer.appendChild(noMatch);
                return;
            }

            if (filtered.length === 0 && query) {
                const empty=document.createElement('div'); empty.className='answered-empty liquid-glass-surface';
                empty.innerHTML='<p class="answered-empty-title">Nessuna domanda simile trovata</p><p class="answered-empty-sub">Prova con meno lettere o un’altra parola.</p>';
                answeredGroupsContainer.appendChild(empty); return;
            }
            if (filtered.length === 0 && savedFilterMode === 'fav') {
                const emptyFavBox = document.createElement('div');
                emptyFavBox.className = 'answered-empty liquid-glass-surface';
                emptyFavBox.innerHTML = `
                    <p class="answered-empty-title">Nessuna carta preferita</p>
                    <p class="answered-empty-sub">Tocca la stellina su una carta per salvarla tra le preferite di Andrea ed Emma.</p>
                `;
                answeredGroupsContainer.appendChild(emptyFavBox);
                return;
            }

            const groups = [
                { key: 'domande', title: '1 · Domande' },
                { key: 'chitranoi', title: '2 · Chi tra noi due?' },
                { key: 'verofalso', title: '3 · Sì o No?' },
                { key: 'flags', title: '4 · Red flag / Green flag' }
            ];

            groups.forEach((group) => {
                const items = filtered.filter(item => item.gameType === group.key);
                const sectionEl = document.createElement('section');
                sectionEl.className = 'answered-group-section';

                const headerEl = document.createElement('div');
                headerEl.className = 'answered-group-header';

                const titleEl = document.createElement('h3');
                titleEl.className = 'answered-group-title';
                titleEl.textContent = group.title;

                const countEl = document.createElement('span');
                countEl.className = 'answered-group-count';
                countEl.textContent = items.length;

                headerEl.appendChild(titleEl);
                headerEl.appendChild(countEl);
                sectionEl.appendChild(headerEl);

                if (items.length === 0) {
                    const emptyGroup = document.createElement('div');
                    emptyGroup.className = 'answered-group-empty liquid-glass-surface';
                    emptyGroup.textContent = savedFilterMode === 'fav'
                        ? 'Nessuna preferita in questa sezione.'
                        : 'Nessuna carta ancora pescata in questa sezione.';
                    sectionEl.appendChild(emptyGroup);
                } else {
                    items.forEach((item) => {
                        sectionEl.appendChild(buildSavedCardElement(item));
                    });
                }

                answeredGroupsContainer.appendChild(sectionEl);
            });
        }

        function switchSegment(view) {
            softVibrate(12);
            const isAnswered = view === 'answered';
            segPill.style.transform = isAnswered ? 'translateX(100%)' : 'translateX(0%)';

            segBtnAll.classList.toggle('is-active', !isAnswered);
            segBtnAll.setAttribute('aria-selected', !isAnswered ? 'true' : 'false');

            segBtnAnswered.classList.toggle('is-active', isAnswered);
            segBtnAnswered.setAttribute('aria-selected', isAnswered ? 'true' : 'false');

            panelAll.classList.toggle('is-visible', !isAnswered);
            panelAnswered.classList.toggle('is-visible', isAnswered);

            if (isAnswered) {
                resetClearHistoryButton();
                renderAnsweredList();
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
                window.navigateAppPage(index);
            }
        }

        // Event Listeners Party
        partyHeaderBtn.addEventListener('click', async () => {
            if (partyHeaderInProgress) return;
            partyHeaderInProgress = true;
            try { await handlePartyHeaderAction(); } finally { partyHeaderInProgress = false; }
        });

        partyChoiceAndrea.addEventListener('click', () => submitPartyAnswer('Andrea'));
        partyChoiceEmma.addEventListener('click', () => submitPartyAnswer('Emma'));
        partyChoiceSi.addEventListener('click', () => submitPartyAnswer('Sì'));
        partyChoiceNo.addEventListener('click', () => submitPartyAnswer('No'));
        partyFlagRedBtn.addEventListener('click', () => submitPartyAnswer('🚩 Red flag'));
        partyFlagGreenBtn.addEventListener('click', () => submitPartyAnswer('💚 Green flag'));
        partyFlagNeutralBtn.addEventListener('click', () => submitPartyAnswer('⚪ Neutrale'));

        partyConfirmOpenBtn.addEventListener('click', () => {
            submitPartyAnswer(partyOpenInput.value);
        });

        partyNextBtn.addEventListener('click', async () => {
            if (partyNextInProgress) return;
            partyNextInProgress = true;
            try { await togglePartyNextReady(true); } finally { partyNextInProgress = false; }
        });
        partyUndoNextBtn.addEventListener('click', async () => {
            if (partyNextInProgress) return;
            partyNextInProgress = true;
            try { await togglePartyNextReady(false); } finally { partyNextInProgress = false; }
        });

        partyStopBtn.addEventListener('click', () => {
            softVibrate(14);
            stopPartyModalBackdrop.classList.add('is-open');
        });

        cancelStopPartyBtn.addEventListener('click', () => {
            stopPartyModalBackdrop.classList.remove('is-open');
        });

        confirmStopPartyBtn.addEventListener('click', () => {
            softVibrate(18);
            stopPartyModalBackdrop.classList.remove('is-open');
            const completed=[...(currentPartyState.completedCards||[])], answers=currentPartyState.answers||{};
            if (currentPartyState.card && !completed.some(card => card.question === currentPartyState.card.question && card.mode === currentPartyState.card.mode)) {
                completed.push({question:currentPartyState.card.question,mode:currentPartyState.card.mode,modeLabel:currentPartyState.card.modeLabel,answers:{...answers}});
                if (answers.andrea || answers.emma) archiveCompletedPartyCard(currentPartyState);
            }
            const summary={partyId:currentPartyState.partyId || ('party_' + (currentPartyState.createdAt || currentPartyState.updatedAt || Date.now())),cards:completed,totalCards:completed.length,lastCard:completed.length?completed[completed.length-1]:null,finishedAt:Date.now()};
            const history=Array.isArray(currentPartyState.partyHistory)?currentPartyState.partyHistory:[];
            const nextHistory=history.filter(item => item.partyId !== summary.partyId).concat(summary);
            savePartyState({...currentPartyState,status:'finished',completedCards:completed,summary,lastPartySummary:summary,partyHistory:nextHistory,updatedAt:Date.now()});
        });

        stopPartyModalBackdrop.addEventListener('click', (e) => {
            if (e.target === stopPartyModalBackdrop) {
                stopPartyModalBackdrop.classList.remove('is-open');
            }
        });

        // Evita richieste duplicate: una sola generazione per ogni pressione del pulsante.
        const cardDrawInProgress = new Set();
        async function drawCardOnce(key, drawFn) {
            if (cardDrawInProgress.has(key)) return;
            cardDrawInProgress.add(key);
            try { await drawFn(); } finally { cardDrawInProgress.delete(key); }
        }
        let partyNextInProgress = false;
        let partyHeaderInProgress = false;

        // Event Listeners Domande & Modalità Singole
        moodChips.forEach((chip) => {
            chip.addEventListener('click', () => {
                softVibrate(10);
                moodChips.forEach(c => c.classList.remove('is-active'));
                chip.classList.add('is-active');
                selectedMood = chip.getAttribute('data-mood') || 'tutte';
            });
        });

        segBtnAll.addEventListener('click', () => switchSegment('all'));
        segBtnAnswered.addEventListener('click', () => switchSegment('answered'));

        drawCardBanner.addEventListener('click', () => drawCardOnce('domande', drawNewQuestionCard));
        drawMltBanner.addEventListener('click', () => drawCardOnce('chitranoi', drawNewMltCard));
        drawTfBanner.addEventListener('click', () => drawCardOnce('siono', drawNewTfCard));

        currentFavBtn.addEventListener('click', () => {
            if (currentDisplayedCardId) toggleFavoriteById(currentDisplayedCardId);
        });
        mltFavBtn.addEventListener('click', () => {
            if (currentMltCardId) toggleFavoriteById(currentMltCardId);
        });
        tfFavBtn.addEventListener('click', () => {
            if (currentTfCardId) toggleFavoriteById(currentTfCardId);
        });

        mltVoteBtn1.addEventListener('click', () => voteMltPlayer(1));
        mltVoteBtn2.addEventListener('click', () => voteMltPlayer(2));
        mltUndoVoteBtn.addEventListener('click', undoMltVote);
        mltResetBtn.addEventListener('click', () => {
            softVibrate(12);
            mltScores = { p1: 0, p2: 0 };
            mltCurrentVote = 0;
            updateMltVoteUI();
            saveMltScores();
            if (currentMltCardId) {
                updateCardOutcomeById(currentMltCardId, '');
            }
        });

        tfBtnSi.addEventListener('click', () => answerYesNo('si'));
        tfBtnNo.addEventListener('click', () => answerYesNo('no'));
        drawFlagsBanner.addEventListener('click', () => drawCardOnce('flags', drawNewFlagsCard));
        flagRedBtn.addEventListener('click',()=>answerFlags('red'));flagGreenBtn.addEventListener('click',()=>answerFlags('green'));flagNeutralBtn.addEventListener('click',()=>answerFlags('neutral'));
        flagsFavBtn.addEventListener('click',()=>{if(currentFlagsCardId)toggleFavoriteById(currentFlagsCardId);});

        filterAllSavedBtn.addEventListener('click', () => {
            softVibrate(10);
            savedFilterMode = 'all';
            filterAllSavedBtn.classList.add('is-active');
            filterFavSavedBtn.classList.remove('is-active');
            renderAnsweredList();
        });

        filterFavSavedBtn.addEventListener('click', () => {
            softVibrate(10);
            savedFilterMode = 'fav';
            filterFavSavedBtn.classList.add('is-active');
            filterAllSavedBtn.classList.remove('is-active');
            renderAnsweredList();
        });

        clearHistoryBtn.addEventListener('click', handleClearHistoryClick);
        answeredSearchInput.addEventListener('input', renderAnsweredList);
        answeredSearchClear.addEventListener('click', () => {
            answeredSearchInput.value = '';
            answeredSearchInput.focus();
            renderAnsweredList();
        });
        answeredSearchInput.addEventListener('input', () => {
            answeredSearchClear.hidden = !answeredSearchInput.value;
        });
        partySummaryClose.addEventListener('click', () => partySummaryBackdrop.classList.remove('is-open'));
        partySummaryOpenBtn.addEventListener('click', () => renderPartySummary(getLatestPartySummary()));
        partyVignetteDismissBtn.addEventListener('click', () => {
            partyVignetteWrap.classList.remove('is-open');
            const summaryId = String(getLatestPartySummary()?.partyId || currentPartyState?.partyId || currentPartyState?.updatedAt || 'latest');
            localStorage.setItem('loveApp_partySummaryDismissed_' + getCurrentPlayerKey(), summaryId);
        });
        partySummaryBackdrop.addEventListener('click', (event) => {
            if (event.target === partySummaryBackdrop) partySummaryBackdrop.classList.remove('is-open');
        });

        reviewModalFavBtn.addEventListener('click', () => {
            if (reviewingCardId) toggleFavoriteById(reviewingCardId);
        });

        reviewModalSaveNote.addEventListener('click', () => {
            if (!reviewingCardId) return;
            softVibrate(14);
            updateCardNoteById(reviewingCardId, reviewModalNoteInput.value);
            reviewNoteStatus.textContent = 'Nota salvata nel diario di coppia ✓';
        });

        reviewModalClose.addEventListener('click', closeReviewModal);
        reviewModalBackdrop.addEventListener('click', (e) => {
            if (e.target === reviewModalBackdrop) closeReviewModal();
        });

        tabBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-tab'), 10);
                goToAppPage(idx);
            });
        });

        window.addEventListener('storage', (e) => {
            syncThemeFromStorage();
            if (e.key === STORAGE_KEYS.partyState) {
                try {
                    currentPartyState = e.newValue ? JSON.parse(e.newValue) : null;
                } catch (err) {}
                renderPartyUI();
            }
            renderAnsweredList();
        });

        syncThemeFromStorage();
        // Rileggi i colori salvati quando si torna alla pagina Carte:
        // evita che la schermata mantenga una palette precedente dopo la navigazione.
        window.addEventListener('pageshow', syncThemeFromStorage);
        window.addEventListener('focus', syncThemeFromStorage);
        window.addEventListener('message', (event) => {
            if (event.origin === location.origin && event.data?.type === 'emma:theme-change') {
                syncThemeFromStorage();
            }
        });
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) syncThemeFromStorage();
        });
        partySyncReady = window.LoveAuth.ensurePageAccess()
            .then((allowed) => allowed ? initFirebasePartySync() : false)
            .catch((error) => {
                console.error("Accesso/sincronizzazione Party non riusciti:", error);
                return false;
            });
        renderPartyUI();
        saveMltScores();
        updateMltVoteUI();
        renderAnsweredList();

        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
            });
        }
