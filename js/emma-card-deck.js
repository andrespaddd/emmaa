/* Each row has one theme and seven independently written prompts. */
(function(root){
'use strict';
const kinds=['dolci','divertenti','profonde','piccanti','chi','si','flag'];
const rows=`musica|Quale canzone metteresti in sottofondo al nostro primo incontro?|Quale sigla canteresti a squarciagola al karaoke?|Quale verso di una canzone racconta qualcosa che fai fatica a spiegare?|Quale pezzo ascolti in segreto per paura che ti prendano in giro?|inventerebbe le parole di una canzone pur di continuare a cantare|Hai mai imparato un brano a memoria solo per dedicarlo a qualcuno|ti manda una canzone dopo ogni discussione invece di parlarne
cucina|Che cosa mi prepareresti per colazione in una giornata importante?|Che nome daresti al disastro peggiore che hai combinato ai fornelli?|Quale piatto racconta meglio la storia della tua famiglia?|Quale cosa che cucino faresti fatica a finire per educazione?|improvviserebbe una cena con tre ingredienti rimasti in frigo|Ti fideresti di me per ordinare al ristorante anche per te|si ricorda di un ingrediente che detesti e cambia la ricetta per te
viaggi|In quale angolo del mondo vorresti guardare l’alba insieme a me?|Quale oggetto totalmente inutile finirebbe nella tua valigia?|Cosa ti mancherebbe di casa se partissi per un anno?|Quale mia abitudine ti farebbe perdere la pazienza in vacanza?|perderebbe il treno per comprare uno spuntino|Ti piacerebbe partire domani senza conoscere la destinazione|prenota un fine settimana per due senza chiederti se hai impegni
amicizia|Come mi presenteresti a una persona a cui tieni molto?|Chi del tuo gruppo sopravviverebbe meglio su un’isola deserta?|Da cosa riconosci che un’amicizia merita una seconda possibilità?|Qual è la prima cosa che hai pensato dei miei amici e non mi hai detto?|farebbe amicizia con tutta la fila in attesa di un concerto|Hai mai difeso un amico anche sapendo che aveva torto|ti chiede di scegliere tra la relazione e il tuo gruppo di amici
cinema|Quale scena di un film vorresti ricreare insieme?|Se la tua vita fosse una commedia, quale sarebbe la scena iniziale?|Quale personaggio ti ha fatto cambiare idea su qualcuno nella vita reale?|Quale film hai finto di apprezzare per fare bella figura?|indovinerebbe il colpevole nei primi dieci minuti di un giallo|Ti è mai capitato di piangere davanti a un cartone animato|guarda da sola il finale della serie che avevate iniziato insieme
messaggi|Quale mio messaggio rileggeresti dopo una giornata storta?|Quale emoji useresti per descrivere il tuo lunedì mattina?|Cosa trovi più facile dire per iscritto che a voce?|Quale domanda hai digitato e poi cancellato prima di inviarmela?|manderebbe un vocale di cinque minuti per dire una cosa sola|Hai mai silenziato una chat per goderti un momento con me|pretende una risposta immediata ogni volta che ti vede online
infanzia|Quale gioco della tua infanzia mi avresti insegnato?|A quale bugia degli adulti hai creduto per troppo tempo?|Quale regola della tua infanzia oggi capisci meglio?|Quale soprannome d’infanzia speravi di non sentire mai più?|tirerebbe fuori le foto dell’asilo per raccontare una storia buffa|Hai ancora un peluche a cui tieni|racconta un tuo episodio imbarazzante di infanzia dopo che le hai chiesto di tenerlo per sé
sport|In quale sfida ti piacerebbe avermi a fare il tifo per te?|Quale disciplina assurda aggiungeresti alle Olimpiadi?|Come reagisci quando ti alleni tanto e il risultato non arriva?|In cosa ti darebbe fastidio perdere contro di me?|trasformerebbe una passeggiata in una gara di velocità|Ti piacerebbe provare uno sport in cui sai già di essere una frana|rinuncia a un allenamento importante ogni volta che proponi di uscire
regali|Quale regalino fatto a mano conserveresti per sempre?|Cosa impacchetteresti per far ridere qualcuno senza spendere un euro?|Qual è la cosa più preziosa che hai ricevuto senza poterla comprare?|Quale regalo hai finto di adorare appena aperto?|rovinerebbe una sorpresa lasciando in giro lo scontrino|Preferisci sapere in anticipo cosa riceverai per il compleanno|ti ricorda quanto ha speso per te durante un litigio
natura|Quale paesaggio ti piacerebbe farmi vedere per la prima volta?|Se gli animali potessero parlare, quale sarebbe il più maleducato?|Dove vai quando hai bisogno di ritrovare un po’ di calma?|Quale insetto ti farebbe scappare anche davanti a me?|si fermerebbe a salutare ogni cane lungo il sentiero|Ti piacerebbe dormire in tenda sotto le stelle senza connessione|si ferma a raccogliere i rifiuti lasciati da altri dopo un picnic
scuola|Quale bigliettino mi passeresti se fossimo vicini di banco?|Quale materia inventeresti per rendere il venerdì più divertente?|Quale insegnamento ti è rimasto da una persona che non era un professore?|Per quale interrogazione hai inventato la scusa peggiore?|riuscirebbe a far ridere tutta la classe in pieno silenzio|Hai mai cambiato opinione su una materia grazie a un insegnante|si offre di aiutarti a ripassare prima di una verifica difficile
tempo libero|Come passeresti mezz’ora tutta per noi prima di salutarci?|Se avessi un’ora in più ogni giorno solo per fare sciocchezze, come la useresti?|Quale impegno vorresti eliminare per fare spazio a qualcosa che conta?|Quando hai sperato che un nostro programma saltasse per restare a casa?|inizierebbe tre hobby diversi nello stesso pomeriggio|Ti piace passare una domenica intera senza fare programmi|riserva una sera alla settimana per stare da sola
fotografia|Quale nostra foto sceglieresti per la copertina di un album?|Cosa ci sarebbe sullo sfondo del tuo selfie più imbarazzante?|Quale momento vorresti ricordare anche se non ne hai una foto?|Che cosa vorresti che notassi di più quando ti guardo?|scatterebbe cinquanta foto per poi scegliere la prima|Hai mai stampato una foto per tenerla nel portafoglio|pubblica una foto in cui compari anche tu senza chiederti il permesso
soldi|Come organizzeresti un appuntamento speciale con cinque euro?|Qual è l’acquisto più ridicolo che difenderesti a ogni costo?|Per quale obiettivo vale la pena rinunciare a qualche comodità oggi?|Quale spesa ti imbarazzerebbe ammettere davanti a me?|risparmierebbe per mesi per poi spendere tutto in un giorno|Ti sentiresti a tuo agio a dividere sempre il conto a metà|propone un posto meno costoso quando dici che stai risparmiando
futuro|Quale abitudine di oggi speri di ritrovare tra noi fra dieci anni?|Quale invenzione del futuro useresti solo per pigrizia?|Quale sogno sceglieresti se nessuno potesse giudicarti?|Quale aspettativa sul nostro futuro ti mette più pressione?|cambierebbe completamente progetto di vita dopo un documentario|Vorresti conoscere in anticipo una sola giornata del tuo futuro|decide in quale città vivrete senza averti chiesto cosa ne pensi
risate|Quale nostra battuta ti fa sorridere anche quando siamo lontani?|Quale imitazione ti riesce sorprendentemente bene?|Quando una battuta smette di essere divertente per te?|In quale momento serissimo hai dovuto trattenere una risata?|scoppierebbe a ridere prima ancora di finire una barzelletta|Hai mai finto di capire una battuta per non chiedere spiegazioni|smette subito di scherzare su un argomento quando dici che ti ferisce
casa|Quale angolino di casa renderesti speciale per le nostre serate?|Quale oggetto di casa avrebbe più storie da raccontare su di te?|Che cosa rende un posto davvero casa per te?|Cosa nasconderesti in fretta se arrivassi alla tua porta fra due minuti?|monterebbe un mobile senza leggere le istruzioni|Ti piacerebbe vivere in una casa piccolissima sul mare|sposta le tue cose per fare ordine senza dirti dove le ha messe
coraggio|Quando ti ha fatto bene avermi accanto prima di affrontare qualcosa di difficile?|Quale paura buffa affronteresti in cambio di una pizza?|Qual è la volta in cui dire di no ti ha richiesto più coraggio?|Che cosa temi che io possa fraintendere di te?|entrerebbe per primo in una casa degli orrori|Hai mai preso la parola per difendere qualcuno che non conoscevi|insiste perché tu salga su una giostra anche dopo che hai detto di avere paura
sonno|Quale frase vorresti sentire da me prima di addormentarti?|Qual è il sogno più assurdo che ricordi nei dettagli?|Quale pensiero torna più spesso quando finalmente si spegne tutto?|Quale mia abitudine mattutina cambieresti senza pensarci due volte?|metterebbe dieci sveglie per poi ignorarle tutte|Ti è mai capitato di continuare un sogno dopo esserti svegliato|abbassa la voce quando si accorge che stai cercando di dormire
creatività|Quale simbolo disegneresti per raccontare la nostra storia?|Quale titolo daresti a un ritratto di me disegnato a occhi chiusi?|Che cosa vorresti creare se non avessi paura di sbagliare?|Quale tuo talento ti mette in imbarazzo mostrare agli altri?|scriverebbe una poesia improvvisata su un tovagliolo|Ti piacerebbe imparare a dipingere insieme|condivide con altre persone una tua bozza prima che sia pronta`
.split('\n').map(line=>line.split('|'));
// Four scenarios per family. Space related scenarios apart across all modes.
const families=`spettacoli|a un concerto rock;a teatro;a una serata di stand-up;all’opera|Come mi faresti capire senza parlare che ti stai divertendo @?|Cosa succederebbe se @ ti chiamassero sul palco per errore?|Quale emozione ti sorprenderebbe provare @?|Che cosa ti darebbe fastidio se lo facessi @ davanti a tutti?|cercherebbe di entrare nel backstage @|Ti piacerebbe andare @ senza sapere chi si esibisce|passa metà della serata @ a riprendere lo spettacolo col telefono
laboratori|fare il pane;modellare la ceramica;costruire un aquilone;ricamare|Cosa creeresti per me se imparassi a @?|Quale sarebbe il tuo primo errore provando a @ senza istruzioni?|Da chi ti piacerebbe imparare a @ e perché?|Cosa penseresti davvero se mi vedessi fallire mentre provo a @?|si appassionerebbe a @ fino a perdere la cognizione del tempo|Saresti capace di insegnarmi a @ con pazienza|si iscrive a un corso per imparare a @ solo perché piace a te
imprevisti|perdiamo l’ultimo autobus;salta la corrente;si rompe la chiave nella serratura;buchiamo una gomma|Se @, quale piccola cosa potrebbe farti sorridere mentre aspettiamo aiuto?|Se @, quale scusa poco credibile racconteresti per il ritardo?|Se @, come vorresti che ci dividessimo le responsabilità?|Se @, qual è la prima cosa che potresti rimproverarmi?|troverebbe una soluzione più in fretta se @|Pensi di riuscire a mantenere la calma se @|si mette a cercare un colpevole se, durante una nostra uscita, @
mercatini|di libri usati;di antiquariato;di Natale;di artigianato|Quale oggetto cercheresti per me a un mercatino @?|Che cosa proveresti a vendere di assurdo a un mercatino @?|Come decidi se vale la pena comprare qualcosa a un mercatino @?|Qual è la cifra massima che spenderesti di nascosto a un mercatino @?|inizierebbe a contrattare sul primo prezzo a un mercatino @|Ti piacerebbe gestire per un giorno un banco a un mercatino @|compra due oggetti uguali a un mercatino @ per tenerne uno a testa
paesaggi|davanti a una cascata;in un campo di girasoli;su una scogliera;in mezzo a un bosco innevato|Quale promessa vorresti che ci scambiassimo @?|Cosa urleresti @ se potessi sentire l’eco della mia voce?|Quale pensiero lasceresti andare dopo un’ora di silenzio @?|Quale confidenza riusciresti a farmi più facilmente @ che a casa?|proporrebbe un picnic improvvisato @|Ti piacerebbe svegliarti @ il giorno del tuo compleanno|insiste per fare una foto rischiosa @ anche quando dici di avere paura
feste|a un matrimonio;a una festa in maschera;a una cena di famiglia;a una rimpatriata|Che segnale potremmo usare @ per dirci che vogliamo stare un po’ da soli?|Quale personaggio inventeresti per presentarti @ sotto falsa identità?|Quando ti senti davvero a tuo agio @ anche se conosci poche persone?|Quale domanda indiscreta speri di evitare @?|farebbe partire un trenino @|Ti sentiresti a tuo agio a ballare con me @ davanti a tutti|ti lascia da parte per tutta la sera @ dopo averti chiesto di accompagnarla
mestieri|un fiorista;un doppiatore;un detective;un pasticciere|Quale sorpresa potremmo organizzare insieme con l’aiuto di @?|Quale sarebbe il cliente più difficile per @ in un mondo di animali parlanti?|Quale qualità di @ ti sarebbe utile nella vita di tutti i giorni?|Quale lato del tuo carattere ti impedirebbe di fare il lavoro di @?|convincerebbe @ a raccontare il suo segreto del mestiere|Ti piacerebbe passare una giornata al fianco di @|sminuisce davanti agli altri il lavoro di @ sapendo che è il lavoro dei tuoi sogni
giochi|a scacchi;a nascondino;a biliardo;a bowling|Come festeggeresti la nostra prima vittoria in squadra @?|Quale regola aggiungeresti @ per rendere tutto più caotico?|Cosa si capisce di una persona guardandola perdere @?|Quanto ti darebbe fastidio scoprire che ti ho lasciato vincere @?|studierebbe una strategia per vincere @|Hai mai fatto finta di non sapere giocare @|cambia le regole a metà partita @ per recuperare lo svantaggio
incontri|in biblioteca;in ascensore;alla fermata del tram;in una lavanderia a gettoni|Se ci incontrassimo oggi @ per la prima volta, come mi saluteresti?|Quale frase da film sarebbe fuori luogo @?|Quale gesto gentile di uno sconosciuto @ ti resterebbe impresso?|Cosa noteresti subito di me se mi vedessi @ senza conoscermi?|inizierebbe a raccontare la propria vita a uno sconosciuto @|Ti è mai capitato di incontrare @ qualcuno che non vedevi da anni|legge di nascosto i messaggi sul tuo schermo mentre siete @
sogni|aprire una libreria;vivere su una barca;fondare una band;girare un cortometraggio|Se volessi @, quale sarebbe il modo migliore per sostenerti?|Quale nome assurdo sceglieresti per il progetto se decidessimo di @?|A cosa non rinunceresti mai pur di @?|Qual è il dubbio che avresti su di me se ti proponessi di @?|farebbe un piano dettagliato per @ nel giro di una notte|Ti trasferiresti per @|inizia a risparmiare per @ senza dirlo a nessuno
sapori|il cioccolato fondente;il peperoncino;il limone;il pistacchio|Quale dolce inventeresti per il nostro anniversario usando @?|Qual è l’abbinamento più improbabile che proveresti con @?|Quale ricordo ti torna in mente quando senti il profumo di un piatto con @?|Come mi diresti che ho esagerato con @ senza offendermi?|riconoscerebbe @ in un assaggio al buio|Ti piacerebbe provare un intero menù a base di piatti con @|ordina per entrambi un piatto con @ pur sapendo che a te non piace
ricorrenze|il primo giorno di primavera;la notte di San Lorenzo;il primo giorno dell’anno;la vigilia di Natale|Quale piccola tradizione vorresti iniziare con me per celebrare @?|Che costume indosseresti per festeggiare @ se fosse obbligatorio travestirsi?|Che significato ha per te @ rispetto a quando eri più giovane?|Come reagiresti se preferissi passare @ per conto mio?|farebbe il conto alla rovescia per @ con settimane di anticipo|Hai mai passato @ lontano dalla tua famiglia|organizza ogni dettaglio per @ senza lasciarti spazio per proporre qualcosa
trasporti|in treno;in traghetto;in camper;in aereo|Che cosa porteresti per rendere più comodo il nostro primo viaggio @?|Quale sarebbe il vicino di posto più divertente durante un viaggio @?|Quale parte di un lungo viaggio @ ti fa sentire più libero?|Cosa ti vergogneresti di chiedermi durante un viaggio @?|si addormenterebbe nei primi cinque minuti di viaggio @|Ti andrebbe di fare un viaggio @ senza usare il telefono|ti cede il posto migliore durante un viaggio @ senza che tu lo chieda
collezioni|di francobolli;di vinili;di monete;di fumetti|Quale pezzo speciale cercheresti per completare una mia collezione @?|Quale scusa inventeresti per giustificare una collezione @ grande quanto una stanza?|Che cosa può raccontare una collezione @ di chi la conserva?|Quanto spazio in casa accetteresti di lasciare a una mia collezione @?|passerebbe ore a riordinare una collezione @ per anno|Hai mai pensato di iniziare una collezione @|regala parte della tua collezione @ senza chiederti il permesso
animali|un pappagallo;un gatto;un criceto;un coniglio|Quale nome della nostra storia sceglieresti per @?|Se @ potesse imitarmi, quale mio vizio copierebbe?|Come capiresti se è il momento giusto per adottare @?|Quale compito lasceresti volentieri a me se adottassimo @?|creerebbe un profilo social per @|Ti piacerebbe prenderti cura di @ per un mese|porta a casa @ come sorpresa senza sapere se puoi occupartene
talenti|parlare tutte le lingue;leggere nel pensiero;fermare il tempo;diventare invisibile|Se potessi @, come useresti questo potere per farmi una sorpresa?|Qual è la cosa più inutile che faresti se potessi @?|Quale limite ti daresti se avessi il potere di @?|Quale segreto avresti paura di farmi scoprire se potessi @?|si metterebbe nei guai dopo cinque minuti se potesse @|Vorresti poter @ anche se nessuno dovesse crederti|dice che userebbe il potere di @ per controllarti
prime volte|una lezione di danza;una gara di cucina;una prova di arrampicata;una partita di paintball|Come vorresti che ti incoraggiassi prima di @?|Quale accessorio buffo porteresti per distinguerti durante @?|Cosa ti convincerebbe a riprovare dopo una brutta esperienza durante @?|Quale figura vorresti evitare a tutti i costi durante @?|prenderebbe troppo sul serio @ tra principianti|Ti iscriveresti a @ senza conoscere nessuno|ti filma durante @ dopo aver promesso di tenere il telefono in tasca
oggetti smarriti|una lettera senza firma;una chiave misteriosa;una vecchia cartolina;una foto strappata|Se trovassi @ tra le nostre cose, quale storia spereresti di riscoprire?|Come inizierebbe il tuo romanzo giallo se il primo indizio fosse @?|Quanto ti incuriosisce la vita di chi ha perso @?|Se trovassi @ nella mia tasca, che cosa penseresti senza dirmelo?|attraverserebbe la città per restituire @|Hai mai conservato @ per anni senza sapere perché|trova @ tra le tue cose e chiede spiegazioni davanti a tutti
stile|un cappello vistoso;un paio di occhiali colorati;un maglione fatto a mano;un braccialetto luminoso|Di che colore sceglieresti @ per me?|Quale personaggio potresti interpretare indossando solo abiti neri e @?|Quando ti sentiresti abbastanza a tuo agio da indossare @ in pubblico?|Che voto daresti al mio stile se mi presentassi al primo appuntamento con @?|riuscirebbe a far tornare di moda @|Ti piacerebbe indossare @ uguale al mio per una foto|critica il tuo aspetto ogni volta che indossi @
piccole vittorie|superi un esame;concludi un progetto;vinci una gara;raggiungi un obiettivo di risparmio|Come vorresti festeggiare insieme quando @?|Quale colonna sonora dovrebbe partire automaticamente ogni volta che @?|A chi pensi per prima cosa quando @?|Quanto conta per te ricevere più complimenti degli altri quando @?|preparerebbe uno striscione di congratulazioni quando @|Ti capita di minimizzare il risultato quando @|si prende tutto il merito quando @
giornate difficili|ti senti fuori posto;ricevi una critica;litighi con un amico;fai un errore davanti a tutti|Quale frase vorresti sentire da me quando @?|Quale meme descrive meglio la tua faccia quando @?|Cosa ti aiuta a rimettere le cose in prospettiva quando @?|Quale mio tentativo di aiutarti ti dà sui nervi quando @?|proporrebbe subito di uscire per distrarti quando @|Preferisci restare per conto tuo quando @|aspetta che sia tu a chiedere un consiglio quando @
quartiere|una piazza vuota;un cortile interno;una terrazza panoramica;una strada pedonale|Come trasformeresti @ nel luogo perfetto per un appuntamento?|Che evento surreale organizzeresti se avessi a disposizione @ per un pomeriggio?|Cosa rende @ un posto in cui le persone si sentono accolte?|Quale gesto romantico ti metterebbe in imbarazzo nel bel mezzo di un appuntamento in uno spazio come @?|troverebbe il modo di trasformare @ in una pista da ballo|Ti piacerebbe vedere @ dalla finestra di casa|sceglie @ per parlare con te di un problema privato
tecnologia|un assistente vocale;un drone;un robot domestico;un visore per la realtà virtuale|Come useresti @ per farmi compagnia a distanza?|Qual è il compito più assurdo che proveresti a svolgere con @?|Quale parte della tua vita vorresti tenere lontana da dispositivi come @?|Quale uso di @ troveresti invadente?|leggerebbe tutto il manuale prima di accendere @|Ti fideresti di @ appena uscito sul mercato|spende il budget di una vacanza per comprare @ senza parlarne con te
scrittura|una favola;una poesia;una sceneggiatura;una canzone|Quale momento tra noi trasformeresti in @?|Che titolo daresti a @ sulla tua peggiore giornata di sempre?|Quale verità riusciresti a raccontare meglio attraverso @?|Come reagiresti se pubblicassi @ ispirata a una nostra discussione?|troverebbe il finale perfetto per @ all’ultimo minuto|Hai mai scritto @ senza farla leggere a nessuno|ti dedica @ e poi la usa per chiederti un favore
volontariato|in un canile;in una mensa solidale;in un centro anziani;in un orto comunitario|Quale attività ti piacerebbe condividere con me @?|Cosa succederebbe se dovessimo improvvisare uno spettacolo di magia @?|Cosa pensi di poter imparare dopo un mese di volontariato @?|Quale tua abitudine faresti fatica a cambiare lavorando @?|convincerebbe tutto il gruppo a dare una mano @|Ti andrebbe di dedicare un sabato al mese al volontariato @|fa volontariato @ senza raccontarlo sui social
memoria|ci siamo salutati per la prima volta;ci siamo abbracciati per la prima volta;abbiamo fatto il primo viaggio insieme;abbiamo litigato per la prima volta|Quale piccolo gesto ricordi di quando @?|Quale effetto sonoro metteresti nel momento in cui @?|Come è cambiato il tuo modo di vedermi da quando @?|Cosa avresti voluto dirmi quando @?|ricorderebbe perfino il tempo che faceva quando @|Ti piacerebbe rivedere il momento in cui @|esagera per far ridere gli amici mentre racconta di quando @
viaggi nel tempo|nell’antica Roma;nel Medioevo;negli anni Ottanta;nel prossimo secolo|Dove mi porteresti al primo appuntamento se vivessimo @?|Quale tua abitudine sembrerebbe più strana a chi vive @?|Cosa vorresti scoprire sulla vita quotidiana delle persone @?|Quale comodità di oggi ti mancherebbe di più vivendo @?|riuscirebbe a diventare famoso partendo da zero @|Vorresti passare una settimana @ senza poter portare nulla con te|dice che preferirebbe vivere @ perché le relazioni di oggi sono troppo complicate
spazi personali|stai leggendo;ti alleni;ascolti un podcast;ti prepari per uscire|Quale piccola attenzione ti fa piacere ricevere mentre @?|Quale interruzione assurda ti farebbe scoppiare a ridere mentre @?|Perché è importante per te avere tempo senza distrazioni mentre @?|Cosa faccio senza accorgermene che ti distrae mentre @?|si accorgerebbe subito che vuoi silenzio mentre @|Ti dà fastidio ricevere chiamate mentre @|si arrabbia se non rispondi subito mentre @
decisioni|cambiare scuola;accettare un lavoro lontano;trasferirti in centro;prenderti un anno di pausa|Come potrei farti sentire il mio sostegno se decidessi di @?|Quale sarebbe il motivo più buffo per @?|Quale domanda ti faresti prima di @?|Quale mio parere avresti paura di sentire se stessi pensando di @?|farebbe una lista di pro e contro per aiutarti a decidere se @|Ti è mai venuta voglia di @ senza dirlo a nessuno|ti fa sentire in colpa quando dici che vorresti @
piccoli rituali|prima di una partenza;al rientro a casa;durante la pausa pranzo;alla fine di una lunga telefonata|Quale gesto vorresti che diventasse una nostra abitudine @?|Quale rito scaramantico inventeresti per noi @?|Che pensiero ti fa stare meglio @?|Qual è una cosa che non hai mai avuto il coraggio di chiedermi @?|si ricorderebbe di mandare un messaggio affettuoso @|Ti capita di aver bisogno di qualche minuto di silenzio @|ti chiede sempre di raccontare qualcosa di bello @`
.split('\n').map(line=>line.split('|'));
const extra=[
 ['dolci','Quale piccola gentilezza tra noi vorresti che diventasse contagiosa?'],
 ['dolci','Se dovessi lasciare un biglietto nella mia tasca per una giornata difficile, cosa ci scriveresti?'],
 ['dolci','Da cosa capisci che sto per abbracciarti?'],
 ['divertenti','Che cosa direbbe il tuo frigorifero se potesse lasciare una recensione su di te?'],
 ['divertenti','Quale suono useresti al posto del tuo nome per presentarti agli alieni?'],
 ['divertenti','Quale oggetto salveresti per primo da una pioggia di marmellata?'],
 ['profonde','Quando hai capito che cambiare idea può essere un segno di forza?'],
 ['profonde','Che cosa ti fa sentire ascoltato anche senza ricevere consigli?'],
 ['profonde','Quale scelta rifaresti pur sapendo che è stata difficile?'],
 ['piccanti','Quale complimento vorresti ricevere ma non chiederesti mai?'],
 ['piccanti','Quando ti capita di fingere indifferenza per nascondere la gelosia?'],
 ['piccanti','Quale mia espressione ti fa perdere il filo del discorso?'],
 ['chi','Chi dei due si farebbe riconoscere solo dal rumore dei passi?'],
 ['chi','Chi dei due riuscirebbe a spiegare una regola complicata con un solo disegno?'],
 ['chi','Chi dei due si accorgerebbe per primo di un orologio fermo?'],
 ['si','Hai mai riso così tanto da dimenticare il motivo?'],
 ['si','Ti piacerebbe avere un giorno senza orari ogni settimana?'],
 ['si','Hai mai indovinato una sorpresa da un solo indizio?'],
 ['flag','Se una persona si scusa in privato per averti preso in giro in pubblico, per te è Red Flag, Green Flag o Neutrale?'],
 ['flag','Se una persona restituisce il resto ricevuto in più alla cassa, per te è Red Flag, Green Flag o Neutrale?']
];
for(const [theme,cases,...templates] of families){
 for(const scenario of cases.split(';'))rows.push([theme,...templates.map(q=>q.replace('@',scenario))]);
}
const fullRows=rows.length;
for(const [k,q] of extra){
 const row=['curiosità'];row[1+kinds.indexOf(k)]=q;rows.push(row);
}
const topicFor=i=>i<20||i>=fullRows?i:20+Math.floor((i-20)/4);
function card(i,k){
 if(i>=fullRows)return rows[i]?.[1+kinds.indexOf(k)]||'';
 const q=rows[i][kinds.indexOf(k)+1];
 if(k==='chi')return 'Chi dei due '+q+'?';
 if(k==='si')return q+'?';
 if(k==='flag')return 'Se una persona '+q+', per te è Red Flag, Green Flag o Neutrale?';
 return q;
}
const norm=q=>q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
 .replace(/^(chi (tra i|dei|tra noi) due |se una persona |quando una persona )/,'').replace(/\bsecondo te\b/g,'').replace(/(per te )?(e )?(una )?red flag .*neutrale$/,'').trim();
const ignore=new Set('quale quali cosa come quando dove perche ancora quella quello della delle dalla degli dello nella nella prima volta persona partner qualcuno insieme sempre molto davvero anche vorresti potresti piacerebbe preferisci pensi riesci saresti avresti fatto stata stato nostro nostra nostri questa questo senza qualcosa sarebbe meglio giorno fare momento primo prima nuova nuovo mesi prossimi'.split(' '));
const topics=[/music|canzon|brano|concert|cantar|karaoke/,/cucin|mang|piatt|cibo|ristorant|cenare|ricett/,/viagg|vacanz|partir|valigi|aereo|destinazione|paese|visitare|citta/,/amic/,/cinema|film|serie tv/,/messagg|chat|telefon|social|vocal/,/infanzia|bambin|piccol/,/sport|allenament|gara/,/regal|sorpres|compleann/,/animal|montagn|natura|bosco/,/scuola|class[e]|insegnant|lezion/,/tempo libero|hobby|passatemp/,/foto|selfie/,/soldi|spes[ae]|risparmi|euro/,/futur|dieci anni/,/ridere|risat|battut|sorrid/,/casa|abitazion/,/coraggio|paur|timor/,/dormir|sonno|svegli/,/disegn|dipinger|creativ/];
async function digest(s){
 const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
 return Array.from(new Uint8Array(buf,0,16),n=>n.toString(16).padStart(2,'0')).join('');
}
async function describe(q,seed=-1){
 const s=norm(q),words=[...new Set(s.split(' ').filter(w=>w.length>3&&!ignore.has(w)).map(w=>w.slice(0,5)))];
 return {id:await digest(s),seed,topic:topics.findIndex(re=>re.test(s)),words:(await Promise.all(words.map(digest))).map(x=>x.slice(0,10))};
}
function clashes(a,recent){
 return recent.some((b,i)=>{
  if(a.id===b.id)return true;
  if(a.topic>=20&&a.topic===b.topic)return i<24;
  if(i<8&&((a.topic>=0&&a.topic===b.topic)||(a.seed>=0&&a.seed===b.seed)))return true;
  const n=a.words.filter(w=>b.words.includes(w)).length;
  return n>=2&&2*n/(a.words.length+b.words.length)>=(i<12?.44:.68);
 });
}
function valid(q,k){
 if(typeof q!=='string'||q.length>260||q.length<18||!/^([^?\n<>]+)\?$/.test(q)||/\b(andrea|emma|poker|giocatori|mazzo|coniugi|marito|moglie|sposi|voi|vostr[oaie]|fidanzat[oaie])\b/i.test(q))return false;
 if(k==='chi')return /^chi (tra i due|dei due)\b/i.test(q);
 if(k==='si')return /^(ti|hai|sei|sai|conosci|preferisci|vorresti|pensi|credi|saresti|avresti|è) /i.test(q)&&!(/\b(o|oppure)\b/i.test(q));
 if(k==='flag')return /^(se|quando) .+red flag.+green flag.+neutrale\?$/i.test(q);
 return !/^chi (tra i due|dei due)|red flag/i.test(q);
}
const savedMarks=new Map();
async function editorialMark(q,i){
 if(!savedMarks.has(q))savedMarks.set(q,describe(q,i).then(mark=>({...mark,topic:topicFor(i)})));
 return savedMarks.get(q);
}
const modes={chi:'domanda di confronto Chi tra i due, secondo te',si:'domanda chiusa Sì o No',flag:'Red Flag Green Flag Neutrale',piccanti:'categoria senza filtri'};
function create(db,ask){
 const collection=db.collection('loveAppShared'),recentRef=collection.doc('cardRecent_v2');
 const ref=id=>collection.doc('cardSeen_v2_'+id);
 // Import prior draws only once per device. Never upload answers, notes or raw questions.
 let importing;
 function migrate(history){
  return importing ||= importHistory(history).catch(e=>{importing=null;throw e;});
 }
 async function importHistory(history){
  const key='emmaCardImport_v2';
  if(localStorage.getItem(key))return;
  const marks=[];
  for(let i=0;i<history.length;i+=200){
   const batch=db.batch();
   for(const q of history.slice(i,i+200)){
    const id=await digest(norm(q));
    batch.set(ref(id),{seen:true});
    if(marks.length<48)marks.push(await describe(q));
   }
   await batch.commit();
  }
  if(marks.length)await db.runTransaction(async tx=>{
   const old=(await tx.get(recentRef)).data()?.items||[];
   tx.set(recentRef,{items:old.concat(marks.filter(m=>!old.some(o=>o.id===m.id))).slice(0,48)},{merge:true});
  });
  localStorage.setItem(key,'1');
 }
 async function draw(kind,history){
  await migrate(history);
  const state=(await recentRef.get({source:'server'})).data()||{};
  let recent=state.items||[];
  const usedReserve=new Set(state.reserve||[]);
  const known=new Set(history.map(norm));
  const order=rows.map((_,i)=>i);
  for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  const choices=kind==='all'?kinds.slice(0,4):[kind];
  const offset=Math.floor(Math.random()*choices.length);
  const options=choices.flatMap((_,j)=>order.map(i=>({i,k:choices[(j+offset)%choices.length]})).filter(({i,k})=>card(i,k)));
  const rejected=[];
  async function accept(q,k,i,source){
   if(!valid(q,k)||known.has(norm(q)))return;
   const mark=source==='editorial'?await editorialMark(q,i):await describe(q,i);
   if(usedReserve.has(mark.id))return;
   if(clashes(mark,recent))return;
   const ok=await db.runTransaction(async tx=>{
    const data=(await tx.get(recentRef)).data()||{};
    const current=data.items||[],reserve=[...(data.reserve||[])];
    if(clashes(mark,current)||(await tx.get(ref(mark.id))).exists)return false;
    tx.set(ref(mark.id),{seen:true});
    if(source==='editorial')reserve.push(mark.id);
    tx.set(recentRef,{items:[mark,...current].slice(0,48),reserve});
    return true;
   });
   if(ok)return {q,source};
   recent=(await recentRef.get()).data()?.items||[];
  }
  let attempts=0;
  for(const {i,k} of options){
   if(i>=fullRows||recent.slice(0,8).some(b=>b.seed===i||b.topic===topicFor(i)))continue;
   if(attempts++>=2)break;
   const mode=(modes[k]||'categoria '+k)+'. Tema: '+rows[i][0]+'. Una scena concreta e originale.';
   let q;
   try{q=await ask(['chi','si','flag'].includes(k)?'party':'carte',history.slice(0,32).reverse().concat(rejected),mode);}
   catch(e){if(!e.status||e.status===429||e.status===401)break;continue;}
   const result=await accept(q,k,i,'cloudflare-ai');
   if(result)return result;
   if(typeof q==='string')rejected.push(q);
  }
  // Prefer families with the most unseen situations, to avoid a run of siblings at the end.
  const available=[],weights=new Map();
  for(const opt of options){
   const {i,k}=opt,q=card(i,k);
   if(known.has(norm(q)))continue;
   const mark=await editorialMark(q,i);
   if(usedReserve.has(mark.id))continue;
   available.push(opt);
   const key=k+mark.topic;
   weights.set(key,(weights.get(key)||0)+1);
  }
  const weight=({i,k})=>weights.get(k+topicFor(i));
  const age=new Map(recent.map((m,i)=>[m.topic,i]).reverse());
  const gap=opt=>age.get(topicFor(opt.i))??48;
  available.sort((a,b)=>weight(b)-weight(a)||gap(b)-gap(a));
  for(const {i,k} of available){
   const result=await accept(card(i,k),k,i,'editorial');
   if(result)return result;
  }
  throw Error('Nessuna domanda nuova disponibile adesso. Riprova tra poco o cambia categoria.');
 }
 return {draw,migrate};
}
const api={create,valid,norm,describe,clashes,kinds,card,count:rows.length};
if(typeof module==='object')module.exports=api;else root.EmmaCardDeck=api;
})(globalThis);
