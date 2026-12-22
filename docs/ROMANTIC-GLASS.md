# Emma — Romantic Liquid Glass
## Fase 1: fondazione visiva
- Due palette: rosa perla, cipria, prugna e lampone; di notte prugna scura e rosa luminoso.
- Materiali semi-trasparenti, riflessi delicati, contorni e ombre coerenti. La sfocatura si concentra sulle superfici flottanti.
- Accesso e profilo: Chiaro, Scuro, Sistema. La preferenza è locale al dispositivo, non viene scritta su Firebase. Le pagine dell'app condividono la scelta; i colori personali esistenti continuano a influire sugli accenti.
- Home, Carte e Ricordi conservano azioni, dati e struttura; la navigazione condivisa cambia materiale, non funzionamento.
- Sito regalo, schermata Giochi e file dell'Album non modificati. Lo sfondo e la navigazione comuni del contenitore Ricordi/Album possono comunque cambiare.
- Supporto per focus visibile, preferenza di movimento ridotto dei nuovi controlli, fallback per assenza del filtro di sfocatura.
- Gli asset del tema sono inclusi nella cache offline. Servono verifiche visive reali su Safari iPhone e Chrome Android prima della pubblicazione.
## Prossime fasi
2. Home personalizzabile separatamente da André ed Emma.
3. Rifinitura Ricordi e nuovo Album digitale con copertina personalizzabile, posizionamento libero delle foto, adesivi, dediche, cornici e sfondi.
4. Verifica funzionale, estetica e prestazioni prima della pubblicazione.
La conversione in app nativa non fa parte di questo lavoro. Questo ramo parte da main; la precedente proposta di stabilizzazione pre-native rimane separata e dovrà essere integrata e verificata a parte.



## Fase 3 — Album
- Il libro approvato viene aperto dall'album esistente, mantenendo la chiave e il lucchetto. Un foglio in verticale, due in orizzontale (modifica solo in verticale); copertina, foto, adesivi, cornici, sfondi e titoli personalizzabili. Il tema segue la preferenza globale di Emma.
- L'editor non contiene contenuti dimostrativi. La migrazione legge i documenti originali `album_page_v1_*` (fallback: archivio locale v1 se il cloud non contiene pagine). Le foto della vecchia copertina diventano pagine interne, senza eliminare le dediche. I documenti v1 rimangono intatti.
- I documenti `album_phase3_page_v2_*` e `album_phase3_meta_v2` usano la collezione già condivisa `loveAppShared`; nessuna modifica alle regole. Una transazione con revisione impedisce a un dispositivo di sovrascrivere inconsapevolmente le modifiche successive dell'altro.
- Il salvataggio è online e richiede una sessione valida. Se fallisce, l'editor tiene le modifiche in memoria e propone un nuovo tentativo; in caso di conflitto chiede esplicitamente di ricaricare. Nessun ripristino dimostrativo o selettore del tema all'interno dell'album.

### Fase 3 — apertura unificata (v240)

- Cuore mostra la copertina reale condivisa, senza seconda copertina o conferma. L’editor viene precaricato e mantenuto montato; i controlli dell’app e dell’album entrano ed escono con una transizione, e il libro si apre sulla prima pagina.
- Orizzontale: con il telefono ancora verticale, viene ruotata solamente la scena del lettore, scambiando larghezza e altezza logiche e mantenendo i comandi laterali. Quando il telefono è realmente orizzontale non viene applicata alcuna rotazione supplementare. Nessuna richiesta nativa né modifica all’orientamento di tutta la PWA.
- Nessun cambiamento del formato dei dati o delle regole Firebase.
