import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{normalizeDateFilters,parseDateIdea,generateDateIdea} from './worker.mjs';
import {generateKeyPairSync,sign} from 'node:crypto';
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const kid='local-test';
const jwk={...publicKey.export({format:'jwk'}),kid};
const now=Math.floor(Date.now()/1000);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
function makeToken(sub){const unsigned=b64({alg:'RS256',kid})+'.'+b64({aud:'emmaa-b13f5',iss:'https://securetoken.google.com/emmaa-b13f5',sub,exp:now+3600,iat:now,auth_time:now});return unsigned+'.'+sign('RSA-SHA256',Buffer.from(unsigned),privateKey).toString('base64url');}
const token=makeToken('test-user');const coupleToken=makeToken('fB9YZ3R9JWeOBGJVLDsKenztLlC3');
globalThis.fetch=async()=>new Response(JSON.stringify({keys:[jwk]}),{status:200});
const mode='situazione Red Flag Green Flag Neutrale';
const suffix='Per te è Red Flag, Green Flag o Neutrale?';
const good='Se una persona rispetta il bisogno di silenzio del partner dopo una giornata difficile';
const other='Quando una persona ricorda e celebra i piccoli traguardi professionali del partner';
async function invoke(body,outputs,auth=true,authToken=token){
 const calls=[];
 const res=await worker.fetch(new Request('https://emma-ai.test/',{method:'POST',headers:{Origin:'https://andrespaddd.github.io',...(auth?{Authorization:'Bearer '+authToken}:{}),'Content-Type':'application/json'},body:JSON.stringify(body)}),{AI:{async run(model,input){calls.push(input);return {response:outputs[calls.length-1]||''}}}});
 return {status:res.status,data:await res.json(),calls};
}
test('Carte: scenario generato e finale aggiunto automaticamente',async()=>{
 const r=await invoke({section:'carte',mode,history:[]},[good]);assert.equal(r.status,200);assert.equal(r.data.question,good+'. '+suffix);assert.match(r.calls[0].messages[0].content,/situazioni di relazione/);assert.equal(r.calls.length,1);
});
test('Party: stesso formato, finale non duplicato',async()=>{
 const r=await invoke({section:'party',mode,history:[]},[other+', per te è Red Flag, Green Flag o Neutrale?']);assert.equal(r.status,200);assert.equal(r.data.question,other+'. '+suffix);
});
test('rifiuta duplicati e riprova con situazione diversa',async()=>{
 const r=await invoke({section:'carte',mode,history:[good+'. '+suffix]},[good,other]);assert.equal(r.status,200);assert.equal(r.calls.length,2);assert.equal(r.data.question,other+'. '+suffix);assert.ok(!r.calls[0].messages[1].content.includes(good+'. '+suffix));
});
test('risposte non valide riprovate, nessuna carta falsa',async()=>{
 const r=await invoke({section:'carte',mode,history:[]},['Qual è il tuo colore preferito?','Se Emma vuole andare al mare']);assert.equal(r.status,502);assert.equal(r.calls.length,2);
});
test('categorie ordinarie conservano prompt, modello e limite preesistenti',async()=>{
 const r=await invoke({section:'carte',mode:'categoria dolci',history:[]},['Quale gesto ti fa sentire apprezzato?']);assert.equal(r.status,200);assert.equal(r.calls.length,1);assert.equal(r.calls[0].max_tokens,72);assert.match(r.calls[0].messages[1].content,/Categoria DOLCI/);
});
test('autenticazione rimane necessaria',async()=>{
 const r=await invoke({section:'carte',mode,history:[]},[good],false);assert.equal(r.status,401);assert.equal(r.calls.length,0);
});

test('la classificazione suggerita dal modello viene rimossa prima di mostrare la carta',async()=>{const r=await invoke({section:'carte',mode,history:[]},[good+', Red Flag.']);assert.equal(r.status,200);assert.equal(r.data.question,good+'. '+suffix);});

const dateExample={title:'Cinema in salotto',description:'Preparate i popcorn e scegliete un film da vedere insieme.',category:'home'};
test('Date Roulette: autentica i due profili, non gli altri utenti',async()=>{
 const denied=await invoke({section:'date-roulette'},[JSON.stringify(dateExample)]);assert.equal(denied.status,403);assert.equal(denied.calls.length,0);
 const accepted=await invoke({section:'date-roulette',filters:{setting:'home',budget:'free'}},[JSON.stringify(dateExample)],true,coupleToken);
 assert.equal(accepted.status,200);assert.deepEqual(accepted.data.idea,dateExample);assert.match(accepted.calls[0].messages[1].content,/gratis/);assert.match(accepted.calls[0].messages[1].content,/Solo a casa/);
});
test('Date Roulette: valida filtri, cronologia e JSON, riprova dopo duplicato',async()=>{
 assert.deepEqual(normalizeDateFilters({setting:'home',zone:'Milano',destination:'nature',budget:'oops'}),{setting:'home',destination:'any',budget:'low',duration:'medium',mood:'romantic',zone:''});
 assert.equal(parseDateIdea(JSON.stringify(dateExample),{setting:'outside'}),null);
 assert.equal(parseDateIdea(JSON.stringify(dateExample),{setting:'home'},[dateExample.title]),null);
 const next={title:'Picnic sul tappeto',description:'Sistemate una coperta e preparate uno spuntino.',category:'food'};
 const r=await invoke({section:'date-roulette',filters:{setting:'home'},history:[dateExample.title]},[JSON.stringify(dateExample),'```json\n'+JSON.stringify(next)+'\n```'],true,coupleToken);
 assert.equal(r.status,200);assert.equal(r.calls.length,2);assert.deepEqual(r.data.idea,next);
});
test('Date Roulette: non inventa un risultato se la risposta AI non è valida',async()=>{
 const r=await invoke({section:'date-roulette',filters:{setting:'home'}},['not json','{}'],true,coupleToken);assert.equal(r.status,502);assert.equal(r.calls.length,2);
});

test('Our Film: catalog is restricted to the couple and explicitly reports a missing TMDB secret',async()=>{
 const denied=await invoke({section:'film-catalog',action:'discover'},[]);assert.equal(denied.status,403);
 const missing=await invoke({section:'film-catalog',action:'discover'},[],true,coupleToken);assert.equal(missing.status,503);assert.equal(missing.data.code,'FILM_NOT_CONFIGURED');
});
test('Our Film: normalizes Italian catalog data and prefers real official Italian trailers',async()=>{
 const {filmMovie,filmTrailer,filmCatalog}=await import('./worker.mjs');
 const raw={id:123,title:'Un film',overview:'Trama',poster_path:'/poster.jpg',release_date:'2024-04-04',runtime:99};
 assert.equal(filmMovie(raw).year,'2024');assert.equal(filmMovie({...raw,adult:true}),null);
 assert.equal(filmMovie({...raw,poster_path:'https://example.com/a.jpg'}).poster,'');
 const it={site:'YouTube',type:'Trailer',official:true,key:'abcd1234_-X',iso_639_1:'it'},en={...it,key:'xyz12345678',iso_639_1:'en'};
 assert.equal(filmTrailer([{...it,official:false},en,it]),it.key);
 const old=globalThis.fetch;
 try{let requested=[];globalThis.fetch=async(url,opts)=>{requested.push([String(url),opts]);return new Response(JSON.stringify({results:[raw,{...raw,id:124,adult:true}],total_pages:2}))};
 const response=await filmCatalog({action:'search',query:'Film'},{TMDB_READ_TOKEN:'test-token'},'https://andrespaddd.github.io'),data=await response.json();
 assert.equal(data.movies.length,1);assert.match(requested[0][0],/search\/movie\?/);assert.match(requested[0][0],/language=it-IT/);assert.equal(requested[0][1].headers.Authorization,'Bearer test-token');
 }finally{globalThis.fetch=old}
});
