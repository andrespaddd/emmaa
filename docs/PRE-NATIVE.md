# Stabilizzazione prima del passaggio nativo

Ramo di verifica: pre-native-stabilization. Non distribuire le regole o unire in main automaticamente.

## Prima della pubblicazione
- Conservare copia della regola Firebase attiva e dei dati esistenti; non esportare dati privati nel repository pubblico.
- Verificare in Firebase Authentication che gli UID dei due account storici corrispondano ad auth.js e a firestore.rules.
- Verificare nel simulatore delle regole o nell'emulatore: accesso a loveAppShared e loveGiftShared consentito ai due UID non anonimi, negato a un utente terzo/anonimo/non autenticato; tutte le altre collezioni non previste negate.
- Verificare la UI su entrambi i dispositivi: login e ripristino sessione; Daily Spark; note; pensieri; carte; caricamento, modifica e cancellazione di foto di prova; album aperto/chiuso e modalità orizzontale; perdita di rete e ritorno online. Non usare dati reali per test distruttivi.
- Il sito regalo resta visibile senza login, ma i contenuti cloud richiedono un profilo autenticato: accedere da app.html e poi tornare sul sito. Non pubblicare ricordi privati come asset statici.
- Distribuire la nuova UI prima delle regole strette; testare e pubblicare le regole dalla console solo dopo aver verificato gli account. Tenere un piano di recupero senza riaprire accessi indiscriminati.
- Nessun documento Firestore è stato migrato né cancellato da questo intervento.

## Prossimo passaggio
Android: Capacitor con build web separata, SDK Android Studio, APK di test e widget Glance. iOS: sorgenti WidgetKit e compilazione su macOS; con budget zero, firma/distribuzione permanente e App Groups per widget non sono garantiti. Mantenere la PWA iOS per continuità. Non introdurre servizi a pagamento o richiedere carte di credito senza autorizzazione.

## Debiti tecnici aperti
- Il lock del profilo non è attivo nel client; decidere se l'esclusività sia davvero necessaria.
- La sincronizzazione Album scrive ancora una fotografia dello stato complessivo. Servono gestione dei conflitti, coda persistente delle modifiche, migrazione idempotente e prova su due dispositivi prima di cambiare schema.
- La separazione dei moduli, rimozione iframe, eventuale Firebase Storage (verificare piano e costi) e widget non sono parte di questa correzione.
- La cache di risorse remote resta best effort: il primo accesso offline richiede un precedente caricamento riuscito.
- I test Node non sostituiscono le verifiche di regole, browser e dispositivi reali.
