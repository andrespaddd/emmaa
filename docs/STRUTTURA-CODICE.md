# Emma — struttura del codice

Questa fase introduce una separazione conservativa degli stili e degli script dalle pagine HTML, mantenendo invariati i contenuti applicativi e l'ordine di caricamento.

## Struttura

- `index.html`, `app.html`, `carteapp.html`, `cuoreapp.html`, `giochiapp.html`: struttura e contenuto delle pagine.
- `css/`: fogli di stile estratti, uno per pagina.
- `js/`: script estratti, suddivisi in parti per conservare l'ordine originale di esecuzione; le parti identiche condivise da Cuore e Giochi sono state consolidate in file comuni.
- `auth.js`: autenticazione e controllo sessione condivisi.
- `sw.js`: service worker; include in precache i nuovi CSS e JavaScript.
- `assets` esistenti: immagini, icone, audio e contenuti statici restano ai percorsi originali.

## Scelte di compatibilità

- Gli script inline sono stati trasformati in script esterni classici (non `type=module`), mantenendo la posizione di ciascun tag nel documento.
- Gli script JSON incorporati nei documenti HTML sono rimasti inline.
- Le librerie Firebase e gli altri script remoti mantengono URL e ordine.
- Non sono stati modificati schema Firestore, autenticazione, chiavi di storage, logica dati o contenuti UI.

## Verifiche ancora necessarie

Questa riorganizzazione è una modifica strutturale e richiede un test runtime nel browser: caricamento di ogni pagina, console senza errori, login, sincronizzazione Firebase, navigazione PWA e modalità offline. Non dichiarare la fase completata finché questi test non sono stati eseguiti.

## Evoluzione successiva

La separazione in moduli ES e l'estrazione di funzioni condivise devono essere eseguite solo dopo aver identificato dipendenze globali e ordine di inizializzazione, così da non rompere i collegamenti tra le pagine.
