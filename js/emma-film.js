(() => {
'use strict';
const API='https://emma-ai.qyrorivolution.workers.dev', TABS=[['watched','Visti'],['planned','Da vedere'],['discover','Scopri']];
const text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const path=v=>typeof v==='string'&&/^\/[A-Za-z0-9._-]{1,140}\.(jpg|jpeg|png|webp)$/i.test(v)?v:'';
const trailerKey=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{11}$/.test(v)?v:'';
const imageUrl=(p,size='w342')=>path(p)?'https://image.tmdb.org/t/p/'+size+p:'';
const safeId=v=>Number.isSafeInteger(v)&&v>0;
const sortRows=rows=>[...rows].sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
// A discovery history is local to the signed-in profile and device.
// Only visible titles are remembered; fetched candidates remain eligible.
function readDiscoverHistory(storage,profile){
 try{const data=JSON.parse(storage?.getItem('emmaFilmSeen_v1:'+profile)||'{}');return {seen:new Set((Array.isArray(data.seen)?data.seen:[]).filter(safeId)),page:Number.isSafeInteger(data.page)?Math.max(1,Math.min(500,data.page)):1}}catch(_){return {seen:new Set(),page:1}}
}
function writeDiscoverHistory(storage,profile,history){
 if(!profile)return;
 try{for(const id of readDiscoverHistory(storage,profile).seen)history.seen.add(id);storage?.setItem('emmaFilmSeen_v1:'+profile,JSON.stringify({seen:[...history.seen],page:history.page}))}catch(_){}
}
function discoverCandidates(movies,seen,existing,isWatched){
 const ids=new Set(existing.map(m=>m.id));return (Array.isArray(movies)?movies:[]).filter(m=>{if(!safeId(m?.id)||seen.has(m.id)||ids.has(m.id)||isWatched(m.id))return false;ids.add(m.id);return true});
}
function filmData(movie,status,author,old={},note,now=Date.now()){
 if(!safeId(movie?.id)||!text(movie.title,200)||!['planned','watched'].includes(status)||!['Emma','Andrea'].includes(author))throw Error('Film non valido.');
 const data={title:text(movie.title,200),year:/^\d{4}$/.test(movie.year)?movie.year:'',poster:path(movie.poster),backdrop:path(movie.backdrop),overview:text(movie.overview,2000),runtime:Math.min(600,Math.max(0,Math.floor(Number(movie.runtime)||0))),trailer:trailerKey(movie.trailer)||trailerKey(old.trailer),status,author:old.author||author,noteEmma:text(old.noteEmma,1000),noteAndrea:text(old.noteAndrea,1000),updatedAt:now};
 if(note!==undefined)data['note'+author]=text(note,1000);
 return data;
}
function create(api){
 const {node,button,motion,role,write,active,setStatus}=api;
 let root=null,preview=null,label=null,rows=[],key='',unsub=null,loaded=false,syncError='',tab='watched',view='list',epoch=0,searchTimer=0,searchSeq=0,busy=false,feed=[],feedIndex=0,feedPage=1,feedPages=1,feedLoading=false,feedError='',current=null,searchOrigin='watched',video=null;
 const detailCache=new Map(),pendingDetails=new Map(),catalogCache=new Map();
 let session=0,playerTimer=0,warmed=false,prefetchAt=0;
 let discoveryHistory={seen:new Set(),page:1},feedMoving=false,feedAnimation=null,feedScanPaused=false;
 const historyStorage=()=>{try{return window.localStorage}catch(_){return null}};
 function rememberShown(id){if(!safeId(id)||discoveryHistory.seen.has(id))return;discoveryHistory.seen.add(id);writeDiscoverHistory(historyStorage(),key,discoveryHistory)}
 function cancelFeedMotion(){feedAnimation?.cancel();feedAnimation=null;feedMoving=false;}
 let feedReel=null,feedSurface=null,feedPlayer=null,feedReady=false,feedAudio=false,audioPoll=0,feedSwitching=false,playerApiPromise=null,audioOverrideUntil=0;
 function youtubeApi(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(!playerApiPromise)playerApiPromise=new Promise((resolve,reject)=>{
   const previous=window.onYouTubeIframeAPIReady,script=document.createElement('script');
   const timeout=setTimeout(()=>reject(Error('Player non disponibile')),10000);
   window.onYouTubeIframeAPIReady=()=>{try{previous?.()}finally{clearTimeout(timeout);resolve(window.YT)}};
   script.src='https://www.youtube.com/iframe_api';script.async=true;script.onerror=()=>{clearTimeout(timeout);reject(Error('Player non disponibile'))};document.head.append(script);
  });
  return playerApiPromise;
 }
 const collection=()=>window.LoveAuth.db.collection('emmaFilmMovies_v1');
 const btn=(s,fn,secondary=false)=>button(s,fn,'emma-action'+(secondary?' emma-secondary':''));
 const find=id=>rows.find(r=>r.id===id);
 const count=st=>rows.filter(r=>r.status===st).length;
 function connect(next){
  if(next===key)return;key=next;session++;epoch++;cancelFeedMotion();stopVideo();feedReel=feedSurface=null;feedAudio=false;audioOverrideUntil=0;pendingDetails.clear();prefetchAt=0;unsub?.();unsub=null;rows=[];loaded=false;syncError='';detailCache.clear();catalogCache.clear();feed=[];feedIndex=0;discoveryHistory=readDiscoverHistory(historyStorage(),key);feedPage=discoveryHistory.page;feedPages=500;feedLoading=false;feedScanPaused=false;feedError='';renderPreview();
  if(!key)return;
  try{unsub=collection().onSnapshot(s=>{if(key!==next)return;rows=s.docs.map(d=>({...d.data(),id:Number(d.id)})).filter(r=>safeId(r.id));loaded=true;syncError='';renderPreview();if(root&&view==='list'&&tab!=='discover')render();else if(root&&view==='list'&&tab==='discover')refreshFeedControls();},e=>{if(key!==next)return;loaded=false;syncError=e.code==='permission-denied'?'Attiva le nuove regole Firebase per salvare i film.':'Sincronizzazione non disponibile.';renderPreview();if(root&&view==='list'&&tab!=='discover')render();});}
  catch(_){syncError='Sincronizzazione non disponibile.';}
 }
 function poster(movie,cls='film-poster',size='w342'){
  const url=imageUrl(movie.poster,size),box=node('div',cls);
  if(url){const img=node('img');img.src=url;img.alt='Locandina di '+movie.title;img.loading='lazy';img.decoding='async';img.addEventListener('error',()=>{box.replaceChildren(node('span','film-no-poster','🎬'))},{once:true});box.append(img)}
  else box.append(node('span','film-no-poster','🎬'));
  return box;
 }
 function renderPreview(p,l){
  if(p){preview=p;label=l}if(!preview||!label)return;
  const movies=sortRows(rows).filter(r=>r.poster).slice(0,3),finger=movies.map(r=>r.id+':'+r.poster).join('|');
  if(preview.dataset.filmPosters!==finger){preview.dataset.filmPosters=finger;preview.replaceChildren();if(movies.length){const coll=node('div','film-cover-posters');for(const r of movies)coll.append(poster(r,'film-cover-poster','w185'));preview.append(coll)}else preview.append(node('span','film-preview-empty','🎬'))}
  label.classList.add('film-cover-counts');const counts=loaded?[count('watched'),count('planned')]:['—','—'];
  const sig=counts.join(':');if(label.dataset.filmCounts===sig)return;label.dataset.filmCounts=sig;label.replaceChildren(node('span','','✓ '+counts[0]+' Visti'),node('span','','♡ '+counts[1]+' Da vedere'));
 }
 async function catalog(action,args={}){
  const u=window.LoveAuth?.auth?.currentUser;if(!role()||!u)throw Error('Accedi al tuo profilo.');
  const cacheKey=JSON.stringify([action,args]),cached=catalogCache.get(cacheKey);
  if(cached&&Date.now()-cached.at<300000)return cached.data;
  const generation=session,token=await u.getIdToken(),res=await fetch(API,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({section:'film-catalog',action,...args}),signal:AbortSignal.timeout(15000)});
  const data=await res.json().catch(()=>({}));if(!res.ok||!data.success)throw Error(data.error||'Il catalogo non è ancora disponibile. Riprova.');
  if(generation===session){if(catalogCache.size>100)catalogCache.clear();catalogCache.set(cacheKey,{at:Date.now(),data})}return data;
 }
 function details(movie){
  if(trailerKey(movie.trailer))return Promise.resolve(movie);
  if(detailCache.has(movie.id))return Promise.resolve(detailCache.get(movie.id));
  if(pendingDetails.has(movie.id))return pendingDetails.get(movie.id);
  const generation=session;
  const task=catalog('details',{id:movie.id}).then(r=>{const result=r.movie;if(!result||result.id!==movie.id)throw Error('Film non disponibile.');
   if(generation===session){if(detailCache.size>=80)detailCache.clear();detailCache.set(movie.id,result)}return result;
  }).finally(()=>{if(pendingDetails.get(movie.id)===task)pendingDetails.delete(movie.id)});
  pendingDetails.set(movie.id,task);return task;
 }
 function warmConnections(){
  if(warmed)return;warmed=true;
  for(const origin of [API,'https://www.youtube-nocookie.com','https://www.youtube.com','https://i.ytimg.com']){
   const link=document.createElement('link');link.rel='preconnect';link.href=origin;link.crossOrigin='anonymous';document.head.append(link);
  }
 }
 function prefetch(movie){
  const connection=window.navigator?.connection;
  if(!movie||!safeId(movie.id)||trailerKey(movie.trailer)||detailCache.has(movie.id)||pendingDetails.has(movie.id)||connection?.saveData||/^(slow-)?2g$/.test(connection?.effectiveType||'')||pendingDetails.size||Date.now()-prefetchAt<3500)return;
  prefetchAt=Date.now();details(movie).catch(()=>{});
 }
 function syncAudio(){
  if(!feedReady||!feedPlayer||feedSwitching||Date.now()<audioOverrideUntil)return;
  try{const muted=feedPlayer.isMuted(),volume=feedPlayer.getVolume();if(typeof muted==='boolean'&&Number.isFinite(volume)){feedAudio=!muted&&volume>0;updateAudioButton(feedSurface)}}catch(_){}
 }
 function updateAudioButton(surface){if(surface?.sound){surface.sound.textContent=feedAudio?'🔊 Audio attivo':'🔇 Attiva audio';surface.sound.setAttribute('aria-pressed',String(feedAudio))}}
 function applyAudio(){if(!feedReady||!feedPlayer)return;audioOverrideUntil=Date.now()+900;try{if(feedAudio){if(feedPlayer.getVolume()===0)feedPlayer.setVolume(100);feedPlayer.unMute()}else feedPlayer.mute()}catch(_){}}
 function stopVideo(){syncAudio();clearTimeout(playerTimer);playerTimer=0;clearInterval(audioPoll);audioPoll=0;const old=feedPlayer;feedPlayer=null;feedReady=false;feedSwitching=false;if(old)try{old.destroy()}catch(_){}if(video){video.remove();video=null}}
 function pauseFeed(){syncAudio();if(feedReady&&feedPlayer){feedSwitching=true;try{feedPlayer.pauseVideo()}catch(_){stopVideo()}}else stopVideo()}
 function toggleFeedAudio(surface){
  syncAudio();feedAudio=!feedAudio;updateAudioButton(surface);
  if(feedReady){applyAudio();if(!surface.retry.hidden)try{feedPlayer.playVideo()}catch(_){}}
  else if(surface.movie&&trailerKey(surface.movie.trailer))mountTrailer(surface.movie,surface.stage,surface.status,true,surface);
 }
 function close(){epoch++;searchSeq++;clearTimeout(searchTimer);cancelFeedMotion();stopVideo();feedReel=feedSurface=null;root=null;view='list';current=null;busy=false;feedLoading=false;}
 function open(el){warmConnections();root=el;tab='watched';view='list';current=null;render()}
 function go(next){if(busy)return;feedLoading=false;epoch++;searchSeq++;clearTimeout(searchTimer);cancelFeedMotion();stopVideo();feedReel=feedSurface=null;view=next;render();if(root?.parentNode)root.parentNode.scrollTop=0;}
 function credit(){
  const p=node('p','film-credit'),a=node('a','','TMDB');a.href='https://www.themoviedb.org/';a.target='_blank';a.rel='noopener noreferrer';
  p.append(a,node('span','',' · This product uses the TMDB API but is not endorsed or certified by TMDB.'));return p;
 }
 function tabs(){
  const nav=node('div','film-tabs');nav.setAttribute('role','tablist');
  for(const [id,title] of TABS){const b=button(title,()=>{if(busy)return;tab=id;go('list')},'film-tab');b.setAttribute('role','tab');b.setAttribute('aria-selected',String(tab===id));nav.append(b)}return nav;
 }
 function back(title,fn){const h=node('div','film-subhead');h.append(btn('‹ Indietro',fn,true),node('h3','',title));return h;}
 function card(r,fn){
  const c=button('',fn,'film-card'),info=node('div','film-card-info');info.append(node('strong','',r.title),node('small','',[r.year,r.runtime?r.runtime+' min':'',r.status==='watched'?'Visto':r.status==='planned'?'Da vedere':''].filter(Boolean).join(' · ')));
  c.append(poster(r),info,node('span','film-chevron','›'));return c;
 }
 async function save(movie,status,note,after){
  if(busy)return;movie=detailCache.get(movie.id)||movie;busy=true;const e=epoch,k=key;
  const ok=await write('film',async author=>{
   if(k!==key||!author)throw Error('Profilo cambiato.');const doc=collection().doc(String(movie.id));
   await window.LoveAuth.db.runTransaction(async tx=>{const snap=await tx.get(doc),old=snap.exists?snap.data():{};
    // A feed like is idempotent and can never move an already watched title backwards.
    const dest=status==='planned'&&old.status==='watched'?'watched':status;
    tx.set(doc,filmData({...movie,runtime:movie.runtime||old.runtime,poster:movie.poster||old.poster,backdrop:movie.backdrop||old.backdrop,overview:movie.overview||old.overview},dest,author,old,note));
   });
  });if(e!==epoch)return;busy=false;if(ok){window.EmmaNotifications?.notify('film');after?.();}else if(view==='list'&&tab==='discover')refreshFeedControls();
 }
 async function remove(movie){
  if(busy)return;busy=true;const e=epoch,k=key;const ok=await write('film',async()=>{if(k!==key)throw Error('Profilo cambiato.');await collection().doc(String(movie.id)).delete()});
  if(e!==epoch)return;busy=false;if(ok){rows=rows.filter(r=>r.id!==movie.id);renderPreview();go('list')}
 }
 function openMovie(movie,fromSearch=false){current=movie;view=fromSearch?'add':'movie';go(view);}
 function noteEditor(movie,fromFeed=false){
  stopVideo();current=movie;view=fromFeed?'feed-note':'note';go(view);
 }
 function renderNote(movie,fromFeed){
  const saved=find(movie.id),myNote=saved?.['note'+role()]||'';
  root.append(back('La tua nota',()=>go(fromFeed?'list':'movie')),node('strong','',movie.title));
  const form=node('form','film-note-form'),input=node('textarea');input.rows=4;input.maxLength=1000;input.placeholder='Perché vuoi vederlo? Cosa ti ispira?';input.value=myNote;input.setAttribute('aria-label','La tua nota personale');
  const submit=btn(fromFeed?'Salva nei film da vedere':'Salva nota',()=>{});submit.type='submit';form.append(input,submit);
  form.onsubmit=e=>{e.preventDefault();submit.disabled=true;save(saved||movie,saved?.status||'planned',input.value,()=>go(fromFeed?'list':'movie')).finally(()=>submit.disabled=false)};root.append(form);
 }
 function mountTrailer(movie,stage,status,autoplay=false,surface=null){
  const trailer=trailerKey(movie.trailer);if(!trailer)return;
  if(autoplay&&surface&&feedReady&&feedPlayer&&video?.parentNode===stage){
   clearTimeout(playerTimer);feedSwitching=true;surface.retry.hidden=true;surface.movie=movie;
   try{
    video.title='Trailer di '+movie.title;applyAudio();feedPlayer.loadVideoById(trailer);updateAudioButton(surface);
    // The existing player retains browser activation and the chosen volume.
    video.classList.add('is-ready');status.hidden=true;return;
   }catch(_){stopVideo()}
  }else stopVideo();
  const iframe=node('iframe','film-video');iframe.title='Trailer di '+movie.title;iframe.loading='eager';iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';
  const sound=autoplay&&feedAudio;
  iframe.src='https://www.youtube-nocookie.com/embed/'+trailer+'?autoplay='+(autoplay?'1&mute='+(sound?'0':'1'):'0')+'&playsinline=1&rel=0'+(autoplay?'&enablejsapi=1&origin='+encodeURIComponent(window.location?.origin||''):'');
  iframe.addEventListener('load',()=>{if(video!==iframe)return;clearTimeout(playerTimer);playerTimer=0;iframe.classList.add('is-ready');status.hidden=true;}, {once:true});
  video=iframe;stage.append(iframe);playerTimer=setTimeout(()=>{if(video===iframe){iframe.classList.add('is-ready');status.hidden=true}},8000);
  if(!autoplay||!surface)return;
  surface.movie=movie;surface.retry.hidden=true;updateAudioButton(surface);
  youtubeApi().then(YT=>{if(video!==iframe||!surface.box.isConnected||!YT?.Player)return;
   feedPlayer=new YT.Player(iframe,{events:{
    onReady:e=>{if(video!==iframe)return;feedPlayer=e.target;feedReady=true;feedSwitching=false;
     // Respect a native unmute made while the API was loading, as well as an explicit preference.
     if(!feedAudio&&sound===false)try{if(!e.target.isMuted()&&e.target.getVolume()>0)feedAudio=true}catch(_){}
     applyAudio();updateAudioButton(surface);clearInterval(audioPoll);audioPoll=setInterval(syncAudio,350);
    },
    onStateChange:e=>{if(video!==iframe)return;if(e.data===1||e.data===3){if(feedSwitching)applyAudio();feedSwitching=false;surface.retry.hidden=true;syncAudio()}},
    onAutoplayBlocked:()=>{if(video!==iframe)return;feedSwitching=false;surface.retry.hidden=false;updateAudioButton(surface)},
    onError:()=>{if(video!==iframe)return;feedSwitching=false;surface.retry.hidden=true}
   }});
  }).catch(()=>{/* Native YouTube controls remain available if the API is unavailable. */});
 }
 function trailerArea(movie,compact=false,reuse=null){
  let surface=reuse;
  if(!surface){
   const stage=node('div','film-trailer-stage'),art=node('div','film-trailer-art'),status=node('div','film-trailer-status','Preparazione trailer…');status.setAttribute('role','status');stage.append(art);
   const box=node('div','film-trailer-box'),link=node('a','film-youtube-link','Apri su YouTube');link.target='_blank';link.rel='noopener noreferrer';link.hidden=true;box.append(stage,link);
   surface={box,stage,art,status,link,seq:0,movie:null};
   if(compact){
    const controls=node('div','film-audio-controls');surface.sound=button('',()=>toggleFeedAudio(surface),'film-audio-toggle');surface.retry=button('Riproduci',()=>{if(feedReady){applyAudio();try{feedPlayer.playVideo()}catch(_){}}else if(surface.movie)mountTrailer(surface.movie,stage,status,true,surface)},'film-audio-toggle');surface.retry.hidden=true;
    controls.append(surface.sound,surface.retry,link);box.append(controls);updateAudioButton(surface);
   }
  }else pauseFeed();
  const {box,stage,art,status,link}=surface;
  const seq=++surface.seq,e=epoch,generation=session;
  surface.movie=null;link.hidden=true;status.hidden=false;
  if(surface.retry)surface.retry.hidden=true;
  if(reuse&&video)video.classList.remove('is-ready');
  art.replaceChildren();const bg=imageUrl(movie.backdrop||movie.poster,'w780');if(bg){const img=node('img');img.src=bg;img.alt='';img.decoding='async';art.append(img)}else art.append(node('span','film-no-poster','🎬'));art.append(status);
  const visible=()=>e===epoch&&generation===session&&seq===surface.seq&&!!root&&box.isConnected;
  const prepare=async()=>{
   status.replaceChildren(document.createTextNode('Preparazione trailer…'));
   try{const full=await details(movie);if(!visible())return;
    if(trailerKey(full.trailer)){surface.movie=full;link.href='https://www.youtube.com/watch?v='+full.trailer;link.hidden=false;mountTrailer(full,stage,status,compact,compact?surface:null)}
    else{stopVideo();status.textContent='Trailer non disponibile'}
    if(compact)prefetch(feed[feedIndex+1]);
   }catch(err){if(!visible())return;stopVideo();status.replaceChildren(button('Riprova trailer',prepare,'film-play'));setStatus('film',err.message,true)}
  };
  if(compact&&reuse===null)feedSurface=surface;
  prepare();return box;
 }
 function renderMovie(movie,adding){
  const r=find(movie.id)||movie;root.append(back(r.title,()=>go(adding?'search':'list')));
  const heading=node('div','film-detail-heading'),meta=node('div');meta.append(node('h3','',r.title),node('p','',[r.year,r.runtime?r.runtime+' min':''].filter(Boolean).join(' · ')));
  heading.append(poster(r),meta);root.append(heading,trailerArea(r));
  if(r.overview){const plot=node('div','film-paper');plot.append(node('h3','','Trama'),node('p','',r.overview));root.append(plot)}
  if(adding&&!find(r.id)){
   const form=node('form','film-note-form'),input=node('textarea');input.rows=3;input.maxLength=1000;input.placeholder='Aggiungi una nota (facoltativa)';input.setAttribute('aria-label','Nota personale');
   const submit=btn(searchOrigin==='watched'?'Aggiungi ai film visti':'Aggiungi ai film da vedere',()=>{});submit.type='submit';form.append(input,submit);
   form.onsubmit=e=>{e.preventDefault();submit.disabled=true;save(r,searchOrigin,input.value,()=>{tab=searchOrigin;go('list')}).finally(()=>submit.disabled=false)};root.append(form);
   return;
  }
  const notes=node('div','film-paper');notes.append(node('h3','','I vostri commenti'));
  for(const name of ['Andrea','Emma']){const comment=node('div','film-comment');comment.append(node('strong','',name),node('p','',r['note'+name]||'Nessuna nota'));notes.append(comment)}notes.append(btn('Scrivi la tua nota',()=>noteEditor(r),true));root.append(notes);
  const actions=node('div','film-actions');
  if(r.status==='planned')actions.append(btn('✓ Abbiamo visto questo film',()=>save(r,'watched',undefined,()=>{tab='watched';go('list')})));
  actions.append(btn('Rimuovi dalla lista',()=>go('confirm'),true));root.append(actions);
 }
 function renderSearch(){
  root.append(back('Cerca un film',()=>go('list')));
  const input=node('input','film-search-input');input.type='text';input.placeholder='Titolo del film…';input.maxLength=120;input.setAttribute('aria-label','Cerca titolo del film');
  const list=node('div','film-list');list.append(node('p','','Scrivi almeno due lettere.'));root.append(input,list);
  const run=async()=>{const q=input.value.trim(),seq=++searchSeq,e=epoch;list.replaceChildren();if(q.length<2){list.append(node('p','','Scrivi almeno due lettere.'));return}
   list.append(node('p','','Ricerca…'));try{const r=await catalog('search',{query:q});if(seq!==searchSeq||e!==epoch)return;list.replaceChildren();
    if(!r.movies?.length){list.append(node('p','','Nessun film trovato. Prova il titolo originale o un’altra parola.'));return}
    for(const m of r.movies.slice(0,15))list.append(card({...m,status:find(m.id)?.status},()=>openMovie(m,true)));
    prefetch(r.movies[0]);
   }catch(err){if(seq===searchSeq&&e===epoch)list.replaceChildren(node('p','emma-widget-error',err.message))}};
  input.addEventListener('input',()=>{++searchSeq;clearTimeout(searchTimer);searchTimer=setTimeout(run,500)});input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(searchTimer);run()}});input.focus?.({preventScroll:true});
 }
 let feedControls=null;
 function refreshFeedControls(){
  if(!feedControls||!root||tab!=='discover'||view!=='list')return;
  const movie=feed[feedIndex];if(!movie)return;const saved=find(movie.id);
  feedControls.like.textContent=saved?.status==='watched'?'✓ Già visto':saved?'♥ Salvato':'♡ Mi piace';feedControls.like.disabled=busy||!!saved;feedControls.comment.disabled=busy;
 }
 async function loadFeed(renderAfter=true){
  if(feedLoading||!root)return;feedLoading=true;feedError='';feedScanPaused=false;const e=epoch,k=key;
  try{
   const oldLength=feed.length;
   // Skip fully explored pages without opening any of their players. Bound each
   // scan so the authenticated catalog rate limit is not exhausted.
   for(let scanned=0;scanned<5&&feedPage<=feedPages&&feed.length===oldLength;scanned++){
    const r=await catalog('discover',{page:feedPage});if(e!==epoch||k!==key)return;
    feedPages=Math.max(1,Math.min(500,Number(r.pages)||1));
    const fresh=discoverCandidates(r.movies,discoveryHistory.seen,feed,id=>find(id)?.status==='watched');feed.push(...fresh);feedPage++;
    if(!feed.length){discoveryHistory.page=feedPage<=feedPages?feedPage:1;writeDiscoverHistory(historyStorage(),key,discoveryHistory)}
   }
   if(feed.length===oldLength&&feedPage<=feedPages)feedScanPaused=true;
   if(feedPage>feedPages&&feed.length===oldLength){discoveryHistory.page=1;writeDiscoverHistory(historyStorage(),key,discoveryHistory)}
  }catch(err){if(e===epoch)feedError=err.message}finally{if(e===epoch){feedLoading=false;if(renderAfter&&root&&view==='list'&&tab==='discover')render()}}
 }
 async function slideFeed(index,direction,e){
  const reel=feedReel,animated=!!(reel?.animate&&typeof motion==='function'&&motion());
  if(animated){pauseFeed();feedAnimation=reel.animate([{transform:'translate3d(0,0,0)',opacity:1},{transform:'translate3d(0,'+(-direction*32)+'%,0)',opacity:0}],{duration:145,easing:'cubic-bezier(.4,0,.8,.25)',fill:'forwards'});try{await feedAnimation.finished}catch(_){};if(e!==epoch||!root)return;}
  if(e!==epoch||!root)return;const outgoing=feedAnimation;feedIndex=index;render();
  if(animated&&reel===feedReel){feedAnimation=reel.animate([{transform:'translate3d(0,'+(direction*32)+'%,0)',opacity:0},{transform:'translate3d(0,0,0)',opacity:1}],{duration:240,easing:'cubic-bezier(.18,.8,.22,1)',fill:'both'});outgoing?.cancel();try{await feedAnimation.finished}catch(_){};if(e===epoch){feedAnimation?.cancel();feedAnimation=null}}
  else{outgoing?.cancel();feedAnimation=null}
 }
 async function moveFeed(direction){
  if(busy||feedLoading||feedMoving||!root)return;const e=epoch;let target=feedIndex+direction;if(target<0)return;feedMoving=true;
  try{
   if(target>=feed.length&&feedPage<=feedPages){if(feedControls?.next)feedControls.next.disabled=true;await loadFeed(false)}
   if(e!==epoch||!root||tab!=='discover'||view!=='list')return;
   if(target>=feed.length){if(feedControls?.next)feedControls.next.disabled=feedPage>feedPages;if(feedControls?.message)feedControls.message.textContent=feedError||(feedScanPaused?'Scorri ancora per cercare altri film.':'Non ci sono altri film da scoprire.');return}
   await slideFeed(target,direction,e);
  }finally{if(e===epoch)feedMoving=false}
 }
 function renderFeed(){
  const m=feed[feedIndex];if(!m){
   if(feedError){root.append(node('p','emma-widget-error',feedError),btn('Riprova',()=>loadFeed(),true));return}
   if(feedPage>feedPages){root.append(node('p','','Non ci sono altri film da scoprire.'));return}
   if(feedScanPaused){root.append(node('p','','Cerchiamo nuovi titoli per te.'),btn('Cerca altri film',()=>loadFeed(),true));return}
   root.append(node('p','','Caricamento film…'));if(!feedLoading)loadFeed();return;
  }
  rememberShown(m.id);
  const reusing=!!(feedReel?.isConnected&&feedSurface?.box.isConnected),reel=reusing?feedReel:node('article','film-reel'),art=trailerArea(m,true,reusing?feedSurface:null),info=node('div','film-reel-info');info.append(node('h3','',m.title),node('small','',m.year),node('p','film-reel-plot',m.overview||'Trama non disponibile.'));
  if(reusing){while(reel.lastChild&&reel.lastChild!==art)reel.lastChild.remove();reel.append(info)}else reel.append(art,info);
  const like=btn('♡ Mi piace',()=>{like.disabled=true;save(m,'planned',undefined,()=>refreshFeedControls()).finally(()=>refreshFeedControls())}),comment=btn('✎ Commenta',()=>noteEditor(m,true),true);
  const actions=node('div','film-actions');actions.append(like,comment);reel.append(actions);feedControls={like,comment};refreshFeedControls();
  const nav=node('div','film-feed-nav'),prev=btn('↑ Precedente',()=>moveFeed(-1),true),next=btn('Successivo ↓',()=>moveFeed(1),true);prev.disabled=feedIndex===0;next.disabled=feedIndex+1>=feed.length&&feedPage>feedPages;nav.append(prev,node('small','','Scorri'),next);reel.append(nav);feedControls.next=next;const message=node('p','film-feed-message',feedError);message.setAttribute('role','status');reel.append(message);feedControls.message=message;
  let start=null;for(const surface of [info,...(reusing?[]:[art.querySelector('.film-trailer-art')])].filter(Boolean)){surface.addEventListener('pointerdown',e=>{if(e.target.closest?.('button,a,iframe'))return;start={x:e.clientX,y:e.clientY,id:e.pointerId};surface.setPointerCapture?.(e.pointerId)});surface.addEventListener('pointerup',e=>{if(start?.id!==e.pointerId)return;const dy=e.clientY-start.y,dx=e.clientX-start.x;start=null;if(Math.abs(dy)>44&&Math.abs(dy)>Math.abs(dx))moveFeed(dy<0?1:-1)});surface.addEventListener('pointercancel',()=>start=null)}
  if(!reusing){root.append(reel);feedReel=reel}
 }
 function render(){
  if(!root)return;
  if(role()&&view==='list'&&tab==='discover'&&feed[feedIndex]&&feedReel?.isConnected&&feedSurface?.box.isConnected){renderFeed();return}
  stopVideo();feedReel=feedSurface=null;root.replaceChildren();feedControls=null;
  if(!role()){root.append(node('p','','Accedi al tuo profilo per usare Our Film.'));return}
  if(view==='search'){renderSearch();root.append(credit());return}
  if(view==='add'||view==='movie'){if(current)renderMovie(current,view==='add');root.append(credit());return}
  if(view==='note'||view==='feed-note'){if(current)renderNote(current,view==='feed-note');return}
  if(view==='confirm'){root.append(back('Rimuovere il film?',()=>go('movie')),node('p','','«'+current.title+'» e i commenti saranno rimossi per entrambi.'),btn('Annulla',()=>go('movie'),true),btn('Rimuovi',()=>remove(current)));return}
  root.append(tabs());
  if(syncError)root.append(node('p','film-sync-error',syncError));
  if(tab==='discover'){renderFeed();root.append(credit());return}
  const head=node('div','film-list-head');head.append(node('span','',loaded?count(tab)+' film':'Film'),btn('＋ Aggiungi',()=>{searchOrigin=tab;go('search')}));root.append(head);
  const list=node('div','film-list');for(const r of sortRows(rows.filter(r=>r.status===tab)))list.append(card(r,()=>openMovie(r)));root.append(list);
  if(!count(tab)){const empty=node('div','film-empty');empty.append(node('span','','🎬'),node('strong','',tab==='watched'?'Il vostro cinema':'La prossima serata'),node('p','',tab==='watched'?'Aggiungete i film che avete già visto.':'Salvate i film da guardare insieme.'));root.append(empty)}root.append(credit());
 }
 return {connect,open,close,renderPreview};
}
window.EmmaFilm={create,filmData,sortRows,imageUrl,trailerKey,readDiscoverHistory,writeDiscoverHistory,discoverCandidates};
})();
