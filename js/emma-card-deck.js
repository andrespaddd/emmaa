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
function card(i,k){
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
  const options=choices.flatMap((_,j)=>order.map(i=>({i,k:choices[(j+offset)%choices.length]})));
  const rejected=[];
  async function accept(q,k,i,source){
   if(!valid(q,k)||known.has(norm(q)))return;
   const mark=await describe(q,i);
   if(source==='editorial'){
    if(usedReserve.has(mark.id))return;
    mark.topic=i;
   }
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
   if(recent.slice(0,8).some(b=>b.seed===i||b.topic===i))continue;
   if(attempts++>=2)break;
   const mode=(modes[k]||'categoria '+k)+'. Tema: '+rows[i][0]+'. Una scena concreta e originale.';
   let q;
   try{q=await ask(['chi','si','flag'].includes(k)?'party':'carte',history.slice(0,32).reverse().concat(rejected),mode);}
   catch(e){if(!e.status||e.status===429||e.status===401)break;continue;}
   const result=await accept(q,k,i,'cloudflare-ai');
   if(result)return result;
   if(typeof q==='string')rejected.push(q);
  }
  for(const {i,k} of options){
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
