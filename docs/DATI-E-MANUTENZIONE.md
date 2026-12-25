# Emma — manutenzione, test e dati

## Controlli automatici

Il progetto usa Node.js 20 e le API native di Node, senza dipendenze npm di runtime.

- `npm run check:syntax`: verifica la sintassi degli script JavaScript principali.
- `npm test`: controlla l'esistenza delle pagine, la sintassi di tutti gli script, i riferimenti locali HTML, le risorse locali precaricate dal service worker e la presenza dei contratti dati documentati.
- GitHub Actions esegue entrambi i controlli a ogni push su `main), sulle pull request e manualmente.

Questi controlli sono statici: non sostituiscono prove reali nel browser, l'autenticazione Firebase, la sincronizzazione tra dispositivi o il test offline.

## Contratti dati attualmente in uso

I nomi seguenti sono identificatori persistenti: non rinominarli senza una migrazione pianificata.

| Area | Identificatore | Uso noto |
|---|---|---|
| Blocco profili | Firestore `profileLocks_v1/{Andrea,Emma}` | Lock temporaneo per impedire l'uso simultaneo dello stesso profilo |
| Album condiviso v1 (archivio originale) | Firestore `loveAppShared/album_page_v1_{index}` e `album_meta_v1` | Dati originali preservati, letti dalla fase 3 al primo avvio |
| Album condiviso fase 3 | Firestore `loveAppShared/album_phase3_page_v2_{index}` e `album_phase3_meta_v2` | Nuovo libro, un documento per pagina, copertina e revisione transazionale |
| Stato condiviso principale | Firestore `loveAppShared/coupleState_v1` | Stato condiviso e sincronizzazione delle chiavi ammesse |
| Foto profili | Firestore `loveAppShared/profilePhoto_Andrea` e `profilePhoto_Emma` | Foto profilo condivise |
| Contenuti condivisi | Collezione Firestore `loveGiftShared` | Documenti usati dalle sezioni e dai contenuti condivisi |
| Cache PWA | Cache Storage con prefisso `love-app-` | Risorse statiche e pagine disponibili offline |
| Sessione locale | localStorage `loveApp_deviceSession_v2` e `loveApp_authenticatedRole_v2` | Identità locale del dispositivo e profilo ripristinabile |

## Regole per modificare i dati

1. Non rinominare collezioni, documenti o chiavi localStorage già in uso.
2. Non cancellare o sovrascrivere documenti Firestore per "ripulire" dati senza una copia di sicurezza e una verifica del contenuto.
3. Prima di introdurre un formato incompatibile, definire una versione esplicita, una migrazione idempotente e una strategia di ritorno alla versione precedente.
4. Una migrazione deve preservare i dati originali fino alla verifica del risultato; non eseguire migrazioni automatiche solo in base alla versione del codice. L'Album importa i dati locali solo quando non esistono ancora pagine cloud; se esistono pagine cloud, queste sono la fonte condivisa.
5. Le modifiche alle regole Firestore vanno pubblicate e verificate nella console Firebase: il commit nel repository, da solo, non le distribuisce.
6. Non memorizzare password, token o credenziali nei documenti condivisi o nel repository.

## Diagnosi e ripristino

- Errori di sintassi o riferimenti a file mancanti: eseguire i controlli npm in locale o consultare il job GitHub Actions.
- Problemi di autenticazione, lock o sincronizzazione: verificare prima la connessione, l'utente Firebase, il documento di lock e le regole Firestore; non cancellare i dati locali come primo tentativo.
- Problemi offline: verificare che la pagina e le risorse statiche siano presenti nella cache PWA e che gli SDK Firebase siano già stati caricati almeno una volta online.
- Prima di una modifica ai dati condivisi: esportare o copiare i documenti interessati e annotare i nomi delle chiavi coinvolte.

## Limiti noti

I test automatici non simulano Firebase, non verificano le regole nel simulatore Firestore e non eseguono un browser headless. Il comportamento di login, blocco multi-dispositivo, sincronizzazione, foto e modalità offline continua a richiedere test manuali sui dispositivi reali.


### Importazione Album fase 3
Dopo l’apertura con la chiave e controllo della sessione, se non esiste ancora il manifest v2, viene creata una copia dei ricordi v1 nel nuovo formato. Nessuna scrittura o eliminazione nei documenti originali. Se esiste già il manifest v2, viene letto senza ripetere l’importazione. Aggiornare entrambi i dispositivi prima di modificare il nuovo libro; i client v1 non vedono i nuovi dati.


### Ricordi del primo regalo (formato 2)
- Il documento originale `loveGiftShared/storySections` rimane intatto come archivio di recupero. Se non esiste ancora il manifest v2, viene letto normalmente; l'importazione avviene soltanto al primo salvataggio effettivo (oppure se esiste soltanto una copia locale da recuperare). Non viene avviata una migrazione in base alla versione dell’app.
- Il manifest `loveGiftShared/storySections_v2` conserva identificatori, ordine, revisione e versione. Ogni ricordo (foto compresa) è in `loveGiftShared/storySection_v2_{id}`, con ID codificato. Le scritture sono transazionali, idempotenti e preservano le modifiche concorrenti non correlate. I client v1 non vedono i nuovi dati: aggiornare entrambi i dispositivi prima di apportare nuove modifiche.
- Il diario locale `loveGiftStorySections_sync_v2` in IndexedDB (con backup localStorage quando possibile) conserva le modifiche ancora da sincronizzare. La chiave precedente `loveGiftStorySections_v1` viene mantenuta. I ricordi presenti solo nella vecchia copia locale sono recuperabili dal menu senza sovrascrivere o cancellare quelli condivisi. La copia legacy non viene cancellata automaticamente.
- In caso di problemi non cancellare le cache o il diario locale. Verificare lo stato di sincronizzazione nel menu. Non servono nuove regole Firestore: i documenti usano la collezione già esistente.


### Modalità offline e risparmio energetico (1.00.319)
- Dopo un primo accesso online e l'installazione della nuova cache, le pagine principali, i loro script con le versioni esatte, le immagini e le risorse della lettera sono disponibili offline. Le dipendenze esterne sono trattate separatamente; i font e le risorse opzionali non impediscono l'aggiornamento. Una pagina non disponibile non viene sostituita con una diversa.
- Restano necessari una sessione Firebase già valida sul dispositivo e Internet per il primo login, le transazioni cloud, la sincronizzazione remota e i servizi esterni (es. AI). Le copie locali dei ricordi e i relativi diari non vengono alterati. Nessuna risposta delle API Firebase viene memorizzata nella cache HTTP.
- La posizione si aggiorna soltanto nella Home visibile, con sessione attiva, permesso concesso e connessione. Ogni ricerca GPS dura al massimo 20 secondi e termina prima se ottiene un fix preciso (massimo 75 m); nuovo tentativo dopo circa un minuto, o 90 secondi in caso di errore. All'uscita dalla Home, alla sospensione, al logout o offline il watcher e i timer si fermano. La richiesta esplicita di permesso ha un limite di 25 secondi.


### Notifiche e album (1.00.320)
- Il servizio `emma-notifications` Cloudflare è separato da quello AI. Il database D1 contiene iscrizioni push e preferenze per dispositivo e ID degli eventi; l’autenticazione usa i due account Firebase già esistenti. La chiave privata VAPID è un segreto Cloudflare, non è nel repository. Gli avvisi contengono solo il tipo di attività e il nome del mittente, non il testo, le foto, le coordinate o il vocale.
- Attivare le notifiche su entrambi i dispositivi dalle impostazioni. Gli interruttori valgono per il dispositivo. Gli eventi partono dopo salvataggi confermati, non durante la lettura o la sincronizzazione iniziale. Il recapito dipende dai servizi push, dal permesso del sistema e dalla connessione; nessun avviso automatico per GPS, navigazione o timer.
- L’album può contenere un numero pari o dispari di pagine interne; conserva almeno una pagina e la copertina. Aggiunta/eliminazione agiscono sulla singola pagina selezionata (l’aggiunta crea una pagina in fondo), confermando il contenuto da eliminare. Aggiornare entrambi i dispositivi prima di apportare modifiche: i vecchi client non accettano il numero di pagine dispari.
