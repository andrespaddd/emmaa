# Our Film — attivazione del catalogo

Il widget usa il catalogo reale TMDB. Le liste e le note sono condivise tra i due profili Emma tramite Firestore; non sono richieste chiavi YouTube e i trailer sono aperti nel player ufficiale incorporato, senza scaricarli.

## Configurazione una tantum

1. Crea un account gratuito su [TMDB](https://www.themoviedb.org/signup). Conferma l'indirizzo e-mail.
2. Apri le [impostazioni API](https://www.themoviedb.org/settings/api). Richiedi una chiave per uso personale/non commerciale. Indica come applicazione Emma (URL: https://andrespaddd.github.io/emmaa/), un'app privata per catalogare i film guardati in coppia.
3. Copia il valore **API Read Access Token** (non serve condividerlo in chat).
4. Nel [dashboard Cloudflare](https://dash.cloudflare.com/), apri Workers & Pages → emma-ai → Settings → Variables and Secrets. Aggiungi un segreto di tipo **Secret** con nome `TMDB_READ_TOKEN` e incolla il token. Salva e distribuisci. In alternativa è supportata una chiave v3 con nome `TMDB_API_KEY`; non sono necessari entrambi.
5. Nella [console Firebase](https://console.firebase.google.com/project/emmaa-b13f5/firestore/rules), pubblica la versione di `firestore.rules` presente su main (contiene anche le regole Our Kitchen). Non sostituire le regole con una versione vecchia.
6. Apri Emma, aggiungi Our Film dal catalogo widget e prova una ricerca. L'attivazione è unica per entrambi i dispositivi.

## Funzionamento

- Visti e Da vedere: ricerca per titolo nel catalogo; stessa scheda, locandina, anno, trama, trailer e due note indipendenti.
- Scopri: titoli reali popolari, navigazione verticale, like per aggiunta a Da vedere, commento personale facoltativo. I film già visti non tornano in Da vedere.
- I trailer YouTube ufficiali sono cercati in italiano, con alternativa in inglese se presente. Se non c'è un trailer ufficiale incorporabile, non viene inventato alcun video.
- La chiave TMDB resta in un segreto del Worker. Il Worker verifica la sessione Firebase e autorizza esclusivamente i due profili. 
- I limiti dei servizi gratuiti possono cambiare; le richieste sono limitate e non richiedono un abbonamento obbligatorio per l'uso personale.
- Il catalogo non è disponibile fino a quando il segreto non è configurato. La sincronizzazione non è disponibile fino alla pubblicazione delle regole Firebase.
