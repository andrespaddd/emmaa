/* Our Garden and Cosa facciamo? — coupled state, artwork and optional Home sheets. */
(() => {
'use strict';
const ROLES=['Emma','Andrea'];
const POTS=[['terracotta','Terracotta',1],['rose','Rosa',2],['cream','Avorio',4]];
const DECORS=[['none','Nessuna',1],['butterflies','Farfalle',2],['flowers','Fiori',3],['lantern','Lanterna',4],['stars','Stelle',6]];
// The existing shared decor value represents a cumulative set. No database migration.
const GARDEN_UPGRADES=[[2,'Sentiero di pietra'],[3,'Aiuole fiorite'],[4,'Staccionata'],[5,'Alberelli'],[6,'Fioritura della pianta'],[7,'Laghetto'],[8,'Arco di rose'],[9,'Frutti della pianta'],[10,'Chioma rigogliosa'],[11,'Giardino in piena fioritura'],[12,'Giardino interattivo']];
// The shared counters are the source of truth. These are costs per level,
 // not cumulative targets; the final stage is unlocked at 121 total cares.
const GARDEN_LEVEL_COSTS=Object.freeze([6,7,8,9,10,11,12,13,14,15,16]);
const GARDEN_LEVEL_STARTS=Object.freeze(GARDEN_LEVEL_COSTS.reduce((a,cost)=>[...a,a.at(-1)+cost],[0]));
const GARDEN_MAX_CARES=GARDEN_LEVEL_STARTS.at(-1);
function gardenGrowth(total){
 total=Math.max(0,Number.isSafeInteger(total)?total:0);
 let level=1;
 while(level<=GARDEN_LEVEL_COSTS.length&&total>=GARDEN_LEVEL_STARTS[level])level++;
 const required=GARDEN_LEVEL_COSTS[level-1]??0,caresInLevel=required?total-GARDEN_LEVEL_STARTS[level-1]:0;
 return {level,totalCares:total,caresInLevel,caresRequired:required,caresRemaining:Math.max(0,required-caresInLevel),progress:required?caresInLevel/required*100:100};
}
const utcDay=(ms=Date.now())=>new Date(ms).toISOString().slice(0,10);
function timestampMillis(v){try{const n=v?.toMillis?.()??(v instanceof Date?v.getTime():null);return Number.isFinite(n)?n:null}catch(_){return null}}
const count=v=>Number.isSafeInteger(v)&&v>=0&&v<=10000?v:0;
// Shared Italian local clock, with a seasonal solar arc (no location permissions).
const gardenClockFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'});
const clamp01=v=>Math.min(1,Math.max(0,v));
const smooth01=v=>{v=clamp01(v);return v*v*(3-2*v)};
const GARDEN_PERIODS=[['mattina','Mattina'],['pomeriggio','Pomeriggio'],['tramonto','Tramonto'],['notte','Notte'],['real','Ora reale']];
const GARDEN_SEASONS=[['primavera','Primavera'],['estate','Estate'],['autunno','Autunno'],['inverno','Inverno'],['real','Stagione reale']];
const GARDEN_SEASON_MONTH={primavera:4,estate:7,autunno:10,inverno:1};
function gardenSeason(month,day){
 const md=month*100+day;
 return md>=320&&md<621?'primavera':md>=621&&md<922?'estate':md>=922&&md<1221?'autunno':'inverno';
}
const gardenLocalParts=now=>Object.fromEntries(gardenClockFormat.formatToParts(new Date(now)).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));
function gardenItalianDay(now=Date.now()){
 const {year,month,day}=gardenLocalParts(now);return year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');
}
function gardenClock(now=Date.now(),previewPeriod='real',previewSeason='real'){
 const local=gardenLocalParts(now),{year,hour,minute,second}=local;
 const simulated=Object.prototype.hasOwnProperty.call(GARDEN_SEASON_MONTH,previewSeason);
 const seasonDate=simulated?Date.UTC(year,GARDEN_SEASON_MONTH[previewSeason]-1,15,12):now;
 const parts=gardenLocalParts(seasonDate),{month,day}=parts;
 const localUtc=Date.UTC(parts.year,month-1,day,parts.hour,parts.minute,parts.second);
 const offset=(localUtc-Math.floor(seasonDate/1000)*1000)/60000;
 const dayOfYear=1+(Date.UTC(parts.year,month-1,day)-Date.UTC(parts.year,0,1))/86400000;
 const seasonName=simulated?previewSeason:gardenSeason(local.month,local.day);
 const rad=Math.PI/180,season=2*Math.PI*(dayOfYear-81)/365;
 const decl=23.44*rad*Math.sin(season),equation=9.87*Math.sin(2*season)-7.53*Math.cos(season)-1.5*Math.sin(season);
 const latitude=42.5*rad,longitude=12.5;
 const noon=720-4*longitude-equation+offset;
 const halfDay=Math.acos(Math.max(-1,Math.min(1,(Math.sin(-.833*rad)-Math.sin(latitude)*Math.sin(decl))/(Math.cos(latitude)*Math.cos(decl)))))/rad*4;
 const sunrise=noon-halfDay,sunset=noon+halfDay;
 let t=hour*60+minute+second/60;
 if(previewPeriod==='mattina')t=sunrise+(sunset-sunrise)*.17;
 else if(previewPeriod==='pomeriggio')t=noon+(sunset-noon)*.32;
 else if(previewPeriod==='tramonto')t=sunset-6;
 else if(previewPeriod==='notte')t=(sunset+(sunrise+1440-sunset)*.5)%1440;
 const sunProgress=clamp01((t-sunrise)/(sunset-sunrise)),sunHeight=Math.sin(Math.PI*sunProgress);
 const dawn=smooth01((t-(sunrise-48))/70),dusk=smooth01((sunset+48-t)/70);
 const daylight=Math.min(dawn,dusk),night=1-daylight;
 const sunOpacity=smooth01((t-sunrise+22)/34)*smooth01((sunset+22-t)/34);
 const nightStart=sunset,nightEnd=sunrise+1440,nightTime=t<noon?t+1440:t;
 const moonProgress=clamp01((nightTime-nightStart)/(nightEnd-nightStart));
 const warm=1-smooth01(sunHeight*1.65);
 const phase=night>.72?'notte':t<sunrise+90?'mattina':t<noon?'mattina':t<sunset-65?'pomeriggio':'tramonto';
 return {phase,season:seasonName,sunrise,sunset,daylight,night,sunOpacity,sunX:8+76*sunProgress,sunY:23-21*sunHeight,moonX:8+76*moonProgress,moonY:18-18*Math.sin(Math.PI*moonProgress),warm,lean:(sunProgress-.5)*16*sunOpacity,landBright:.37+daylight*(.63+.12*(1-warm)),propBright:.46+daylight*.54};
}
// Device location is opt-in. Coordinates are rounded and held in memory only.
const GARDEN_WEATHER=[['sereno','Sereno'],['variabile','Parzialmente nuvoloso'],['nuvoloso','Nuvoloso'],['pioggia','Pioggia'],['neve','Neve'],['temporale','Temporale'],['nebbia','Nebbia'],['vento','Vento'],['real','Meteo reale']];
const WEATHER_PRESETS={sereno:[0,0,8],variabile:[2,45,12],nuvoloso:[3,100,12],pioggia:[63,100,18],neve:[73,100,10],temporale:[95,100,35],nebbia:[45,85,5],vento:[1,25,48]};
function gardenWeather(raw={}){
 const code=raw.weather_code,cloud=raw.cloud_cover,wind=raw.wind_speed_10m;
 if(!Number.isInteger(code)||!Number.isFinite(cloud)||!Number.isFinite(wind))return null;
 const cloudiness=clamp01(cloud/100),speed=Math.max(0,wind);
 let kind=code>=95?'temporale':[71,73,75,77,85,86].includes(code)||raw.snowfall>0?'neve':[51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)||raw.rain>0?'pioggia':[45,48].includes(code)?'nebbia':speed>=35?'vento':code===3?'nuvoloso':code===2?'variabile':'sereno';
 if(![0,1,2,3,45,48,51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,97,99].includes(code))return null;
 const rain=kind==='pioggia'||kind==='temporale',snow=kind==='neve',fog=kind==='nebbia';
 const cover=rain||snow?Math.max(.82,cloudiness):fog?Math.max(.7,cloudiness):cloudiness;
 return {kind,cover,wind:clamp01(speed/60),rain,snow,fog,storm:kind==='temporale',light:1-cover*.28,sky:Math.max(.04,1-cover*.96)};
}
function gardenWeatherPreview(kind){
 const preset=WEATHER_PRESETS[kind];
 return preset?gardenWeather({weather_code:preset[0],cloud_cover:preset[1],wind_speed_10m:preset[2]}):null;
}
const WEATHER_OPT_IN='emmaGardenWeatherLocalEnabled';
function gardenWeatherLocation(coords){
 if(!coords||!Number.isFinite(coords.latitude)||!Number.isFinite(coords.longitude)||Math.abs(coords.latitude)>90||Math.abs(coords.longitude)>180)return null;
 return {latitude:Math.round(coords.latitude*100)/100,longitude:Math.round(coords.longitude*100)/100};
}
const weatherUrl=loc=>'https://api.open-meteo.com/v1/forecast?latitude='+loc.latitude+'&longitude='+loc.longitude+'&current=weather_code,cloud_cover,wind_speed_10m,rain,snowfall&timezone=Europe%2FRome';
function gardenState(raw={}){
 raw=raw||{};
 const emmaCount=count(raw.emmaCount),andreaCount=count(raw.andreaCount),total=emmaCount+andreaCount;
 // Preserve previously saved, valid decorations from the old four-care
 // system; otherwise the next watering would change unrelated fields and
 // be rejected by the existing Firestore rules. New choices use new levels.
 const allowed=(options,key)=>options.some(x=>x[0]===key&&total>=4*(x[2]-1));
 return {emmaCount,andreaCount,emmaAt:raw.emmaAt||null,andreaAt:raw.andreaAt||null,pot:allowed(POTS,raw.pot)?raw.pot:'terracotta',decor:allowed(DECORS,raw.decor)?raw.decor:'none'};
}
// Water transport in scene pixels; gravity accelerates the fall from the rose to the soil.
function gardenWaterPoint(g,lane,t){
 const u=clamp01(t),spread=lane/4;
 return {x:g.x+spread*g.nozzle+(g.tx+spread*g.fan-g.x-spread*g.nozzle)*(1.32*u-.32*u*u),
  y:g.y-spread*g.nozzle*.45+(g.ty-g.y+spread*g.nozzle*.45)*(.23*u+.77*u*u)};
}
function drawGardenWater(ctx,g,time){
 const {width,height}=g;ctx.clearRect(0,0,width,height);
 const scale=Math.max(.65,Math.min(1.45,width/350));
 const hash=n=>((n*73+19)%101)/101;
 const stroke=(a,b,weight,color)=>{ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineWidth=weight;ctx.strokeStyle=color;ctx.stroke();};
 ctx.lineCap='round';
 // Nine closely-spaced jets with independent drops and a slightly irregular cadence.
 for(let lane=-4;lane<=4;lane++){
  const flight=.37+Math.abs(lane)*.014;
  for(let n=0;n<34;n++){
   const h=hash(n*13+(lane+4)*31),birth=.635+n*.027+hash(lane+4)*.018;
   if(birth>1.55)break;
   const age=time-birth;if(age<0||age>flight+.24)continue;
   if(age<=flight){
    const t=age/flight,tail=Math.max(0,t-(.03+h*.035));
    const a=gardenWaterPoint(g,lane,tail),b=gardenWaterPoint(g,lane,t);
    const alpha=(.44+h*.29)*Math.min(1,age/.025);
    // A refracted cool edge and a much finer, clear specular highlight.
    stroke(a,b,(1.15+h*.45)*scale,'rgba(91,150,167,'+(alpha*.68)+')');
    stroke({x:a.x-.22*scale,y:a.y},{x:b.x-.22*scale,y:b.y},(.55+h*.35)*scale,'rgba(239,254,255,'+alpha+')');
   }else if(n%3===0){
    const t=(age-flight)/.24,hit=gardenWaterPoint(g,lane,1),direction=(h-.5)*2;
    const x=hit.x+direction*14*scale*t,y=hit.y-(5+h*8)*scale*4*t*(1-t);
    ctx.beginPath();ctx.arc(x,y,(.55+h*.55)*scale*(1-.45*t),0,Math.PI*2);
    ctx.fillStyle='rgba(232,250,251,'+(.68*(1-t))+')';ctx.fill();
   }
  }
 }
}
// A restrained, reversible perspective: never a full rotation or a view of the backs of the sprites.
function gardenLook(dx,dy,width,height){
 const limit=v=>Math.max(-1,Math.min(1,v));
 const x=limit(dx/Math.max(1,width*.34)),y=limit(dy/Math.max(1,height*.36));
 return {x:x*18,y:y*12,yaw:x*9,pitch:-y*5,zoom:1+Math.max(Math.abs(x),Math.abs(y))*.09};
}
function gardenStats(raw,now=Date.now()){
 const g=gardenState(raw),growth=gardenGrowth(g.emmaCount+g.andreaCount),{level}=growth;
 const watered=r=>{const t=timestampMillis(r==='Emma'?g.emmaAt:g.andreaAt);return t!==null&&gardenItalianDay(t)===gardenItalianDay(now)};
 const equipped=DECORS.slice(1).filter(x=>x[2]<=DECORS.find(d=>d[0]===g.decor)[2]).map(x=>x[0]);
 const upgrades=GARDEN_UPGRADES.filter(x=>x[0]<=level);
 return {...g,...growth,stage:level,equipped,upgrades,watered:{Emma:watered('Emma'),Andrea:watered('Andrea')}};
}
// Preview is a synthetic, read-only view. No shared document is changed.
function gardenPracticeStats(cares){
 const total=Math.max(0,Math.min(GARDEN_MAX_CARES,Number.isInteger(cares)?cares:0)),{level}=gardenGrowth(total);
 const highest=options=>options.filter(x=>x[2]<=level).at(-1)[0];
 return gardenStats({emmaCount:total,pot:highest(POTS),decor:highest(DECORS)});
}
function gardenPreviewStats(level){
 if(!Number.isInteger(level)||level<1||level>12)throw Error('Livello di anteprima non valido.');
 return gardenPracticeStats(GARDEN_LEVEL_STARTS[level-1]);
}
function waterGardenData(raw,role,now,stamp){
 if(!ROLES.includes(role))throw Error('Profilo non valido.');
 const g=gardenStats(raw,now);if(g.watered[role])throw Error('Hai già annaffiato oggi.');
 const next=gardenState(raw),key=role==='Emma'?'emma':'andrea';
 if(next[key+'Count']>=10000)throw Error('Il giardino ha raggiunto il limite di cure.');
 next[key+'Count']++;next[key+'At']=stamp;return {...next,updatedAt:stamp};
}
function decorateGardenData(raw,kind,value,stamp){
 const g=gardenStats(raw);const options=kind==='pot'?POTS:kind==='decor'?DECORS:null;
 if(!options?.some(x=>x[0]===value&&g.level>=x[2]))throw Error('Decorazione ancora da sbloccare.');
 return {...gardenState(raw),[kind]:value,updatedAt:stamp};
}
const otherRole=r=>ROLES.find(x=>x!==r);
function dateRound(raw={}){
 raw=raw||{};
 return {round:Number.isSafeInteger(raw.round)&&raw.round>0?raw.round:1,Emma:raw.Emma===true,Andrea:raw.Andrea===true,nextEmma:raw.nextEmma===true,nextAndrea:raw.nextAndrea===true};
}
const dateExpired=(raw,now=Date.now())=>{const t=timestampMillis(raw?.firstAt||raw?.updatedAt);return !!(raw?.Emma||raw?.Andrea)&&t!==null&&now-t>=43200000;};
function dateResetData(raw,round,stamp){const d=dateRound(raw);if(d.round!==round||!(d.Emma||d.Andrea))throw Error('Il giro è cambiato.');return {...dateRound({round:round+1}),updatedAt:stamp};}
const dateRevealed=r=>r.Emma&&r.Andrea;
function dateAnswerData(raw,role,round,text,stamp){
 const state=dateRound(raw);
 if(!ROLES.includes(role)||state.round!==round)throw Error('Il giro è cambiato. Riprova.');
 if(state[role])throw Error('Hai già inviato la tua risposta.');
 text=typeof text==='string'?text.trim():'';
 if(!text||text.length>500)throw Error('Scrivi una risposta da 1 a 500 caratteri.');
 return {round:{...state,[role]:true,firstAt:raw?.firstAt||((state.Emma||state.Andrea)?raw?.updatedAt:stamp)||stamp,updatedAt:stamp},answer:{round,text,updatedAt:stamp}};
}
function dateNextData(raw,role,round,stamp){
 const state=dateRound(raw);
 if(!ROLES.includes(role)||state.round!==round||!dateRevealed(state)||state['next'+role])throw Error('Il giro è cambiato o sei già pronto.');
 if(state['next'+otherRole(role)])return {...dateRound({round:round+1}),updatedAt:stamp};
 return {...state,firstAt:raw.firstAt||raw.updatedAt,['next'+role]:true,updatedAt:stamp};
}
function dateAnswers(state,answers){
 if(!dateRevealed(state))return null;
 const result={};
 for(const r of ROLES){const a=answers[r];if(!a||a.round!==state.round||typeof a.text!=='string'||!a.text.trim()||a.text.length>500)return null;result[r]=a.text;}
 return result;
}
function create(api){
 const {node,button,motion,role,ref,write,changeWish,setStatus,getData,active,renderDetail,docError}=api;
 let gardenDetailScene=null,gardenCompactScene=null,gardenClockUpdated=0,gardenPreviewLevel=0,gardenPracticeCount=null,gardenPreviewOpen=false,gardenPreviewPeriod='real',gardenPreviewSeason='real',gardenPreviewWeather='real',dateResetBusy=false,dateRetryAt=0,datePreview=null;
 let gardenBusy=false,gardenDecorOpen=false,gardenFx=false,gardenPour=null,gardenWaterFrame=0,gardenWaterCanvas=null,session=null,lastDay=gardenItalianDay();
 const serverStamp=()=>window.firebase.firestore.FieldValue.serverTimestamp();
 let liveWeather=null,weatherFetchedAt=0,weatherAttemptAt=0,weatherPending=false,weatherStatus=null,weatherLocationButton=null;
 let weatherLocation=null,locationPending=false,locationAttemptAt=0,locationMessage='';
 const weatherLabel=kind=>GARDEN_WEATHER.find(x=>x[0]===kind)?.[1]||'Meteo non disponibile';
 function applyGardenWeather(scene,mode='real'){
  if(!scene)return;
  const w=mode==='real'?liveWeather:gardenWeatherPreview(mode);
  const weather=w||gardenWeatherPreview('sereno');
  const prior=scene.dataset.weatherMode;scene.dataset.weather=w?.kind||'unknown';scene.dataset.weatherMode=mode;
  if(mode!=='real'||(prior&&prior!==mode))scene.style.setProperty('--garden-clock-speed','1s');
  const set=(name,value)=>scene.style.setProperty('--garden-weather-'+name,String(value));
  set('cover',weather.cover);set('light',weather.light);set('sky',weather.sky);set('wind',weather.wind);
  scene._garden3dWeather=weather;syncGarden3DEnvironment(scene);
  set('rain',weather.rain?1:0);set('snow',weather.snow?1:0);set('fog',weather.fog?1:0);set('storm',weather.storm?1:0);
 }
 function updateWeatherStatus(){
  if(!weatherStatus)return;
  const mode=gardenPreviewLevel?gardenPreviewWeather:'real';
  weatherStatus.textContent=mode!=='real'?'Anteprima · '+weatherLabel(mode):liveWeather?'Meteo locale · '+weatherLabel(liveWeather.kind)+(Date.now()-weatherFetchedAt>1800000?' · ultimo dato disponibile':''):locationPending?'Posizione in corso…':weatherPending?'Meteo in aggiornamento…':locationMessage||'Attiva la posizione per il meteo locale';
  if(weatherLocationButton){weatherLocationButton.hidden=mode!=='real';weatherLocationButton.disabled=locationPending;weatherLocationButton.textContent=locationPending?'Attendi…':weatherLocation?'Aggiorna posizione':'Attiva posizione';}
 }
 function locationEnabled(){try{return localStorage.getItem(WEATHER_OPT_IN)==='1'}catch(_){return false}}
 function requestGardenLocation(manual=false){
  if(locationPending)return;
  if(!manual&&!locationEnabled())return;
  if(!navigator.geolocation){locationMessage='Posizione non disponibile su questo dispositivo';updateWeatherStatus();return;}
  locationPending=true;locationAttemptAt=Date.now();locationMessage='';updateWeatherStatus();
  const fail=error=>{if(error?.code===1){try{localStorage.removeItem(WEATHER_OPT_IN)}catch(_){}}locationPending=false;locationMessage='Posizione non disponibile · riprova';weatherLocation=null;liveWeather=null;weatherFetchedAt=0;weatherAttemptAt=0;applyGardenWeather(gardenCompactScene);applyGardenWeather(gardenDetailScene,gardenPreviewLevel?gardenPreviewWeather:'real');updateWeatherStatus();};
  const get=()=>navigator.geolocation.getCurrentPosition(pos=>{
   const loc=gardenWeatherLocation(pos.coords);
   if(!loc){fail();return;}
   locationPending=false;const changed=!weatherLocation||loc.latitude!==weatherLocation.latitude||loc.longitude!==weatherLocation.longitude;
   if(changed)weatherLocation=loc;try{localStorage.setItem(WEATHER_OPT_IN,'1')}catch(_){}
   if(changed){liveWeather=null;weatherAttemptAt=0;weatherFetchedAt=0;}
   locationMessage='Meteo locale in aggiornamento…';updateWeatherStatus();refreshGardenWeather();
  },fail,{enableHighAccuracy:false,timeout:10000,maximumAge:300000});
  if(!manual&&navigator.permissions?.query){
   navigator.permissions.query({name:'geolocation'}).then(p=>{if(p.state==='granted')get();else {locationPending=false;locationMessage='Autorizza la posizione per il meteo';updateWeatherStatus();}}).catch(get);
  }else get();
 }
 async function refreshGardenWeather(now=Date.now()){
  if((!weatherLocation||now-locationAttemptAt>=1800000)&&!locationPending&&now-locationAttemptAt>=1800000)requestGardenLocation();
  if(!weatherLocation||typeof fetch!=='function'||weatherPending||now-weatherAttemptAt<600000)return;
  const loc=weatherLocation;weatherAttemptAt=now;weatherPending=true;updateWeatherStatus();
  try{
   const controller=typeof AbortController==='function'?new AbortController():null;
   const timer=controller?setTimeout(()=>controller.abort(),9000):0;
   try{
    const response=await fetch(weatherUrl(loc),{cache:'no-store',...(controller?{signal:controller.signal}:{})});
    if(!response.ok)throw Error('Weather HTTP error');
    const json=await response.json(),next=gardenWeather(json.current);
    if(!next)throw Error('Invalid weather data');
    if(weatherLocation===loc){liveWeather=next;weatherFetchedAt=Date.now();locationMessage='';}
   }finally{if(timer)clearTimeout(timer)}
  }catch(_){if(Date.now()-weatherFetchedAt>7200000)liveWeather=null;locationMessage='Meteo locale non disponibile';}
  finally{
   weatherPending=false;applyGardenWeather(gardenCompactScene);applyGardenWeather(gardenDetailScene,gardenPreviewLevel?gardenPreviewWeather:'real');updateWeatherStatus();
   if(weatherLocation&&weatherLocation!==loc)refreshGardenWeather();
  }
 }
 function applyGardenClock(scene,clock,mode='real',seasonMode='real'){
  if(!scene)return;
  scene.dataset.period=clock.phase;scene.dataset.season=clock.season;scene.dataset.nightActive=String(clock.night>.005);
  const set=(name,value)=>scene.style.setProperty('--garden-'+name,String(value));
  set('clock-speed',mode!=='real'||seasonMode!=='real'||(scene.dataset.clockMode&&scene.dataset.clockMode!==mode)||(scene.dataset.seasonMode&&scene.dataset.seasonMode!==seasonMode)?'1s':'22s');scene.dataset.clockMode=mode;scene.dataset.seasonMode=seasonMode;
  set('sun-x',clock.sunX+'%');set('sun-y',clock.sunY+'%');set('sun-opacity',clock.sunOpacity);
  set('moon-x',clock.moonX+'%');set('moon-y',clock.moonY+'%');set('night',clock.night);
  set('daylight',clock.daylight);set('warm',clock.warm*clock.daylight);
  scene._garden3dClock=clock;syncGarden3DEnvironment(scene);
  set('land-bright',clock.landBright);set('prop-bright',clock.propBright);set('lean',clock.lean+'deg');
 }
 function refreshGardenClock(now=Date.now()){
  if(Math.abs(now-gardenClockUpdated)<20000)return;
  gardenClockUpdated=now;const clock=gardenClock(now);
  applyGardenClock(gardenCompactScene,clock);if(!gardenPreviewLevel)applyGardenClock(gardenDetailScene,clock);else if(gardenPreviewPeriod==='real'||gardenPreviewSeason==='real')applyGardenClock(gardenDetailScene,gardenClock(now,gardenPreviewPeriod,gardenPreviewSeason),gardenPreviewPeriod,gardenPreviewSeason);
 }
 function syncGarden3DEnvironment(scene){
  if(!scene?._garden3d)return;
  const c=scene._garden3dClock,w=scene._garden3dWeather;if(!c)return;
  scene._garden3d.setEnvironment({light:Math.max(.35,c.propBright*(w?.light??1)),warm:c.warm,night:c.night,
   sunX:c.sunX,sunY:c.sunY,sunOpacity:c.sunOpacity,moonX:c.moonX,moonY:c.moonY,daylight:c.daylight,landLight:c.landBright*(w?.light??1),cover:w?.cover??0,seasonName:c.season,lean:c.lean,wind:w?.wind??0,badWeather:!!(w?.rain||w?.snow||w?.storm)});
 }
 function stopGarden3D(scene){
  if(!scene)return;scene._garden3d?.dispose();scene._garden3d=null;
  scene.classList.remove('has-garden-3d');scene.querySelector('.garden-3d-canvas')?.remove();gardenCompactScene?.classList.remove('garden-suspended');
 }
 function updateGarden3D(scene,g,interactive){
  if(!interactive){if(scene._garden3d)stopGarden3D(scene);return;}
  if(!scene._garden3d&&window.EmmaGarden3D&&!scene._garden3dFailed){
   const canvas=node('canvas','garden-3d-canvas');canvas.setAttribute('aria-hidden','true');
   scene.querySelector('.garden-world').append(canvas);
   try{
    scene._garden3d=window.EmmaGarden3D.create(canvas,motion,()=>{scene._garden3dFailed=true;stopGarden3D(scene);if(scene===gardenDetailScene)updateGarden();});
    if(!scene._garden3d)throw Error('WebGL unavailable');
    scene.classList.add('has-garden-3d');gardenCompactScene?.classList.add('garden-suspended');
   }catch(_){scene._garden3dFailed=true;canvas.remove();return;}
  }
  try{scene._garden3d?.update(g);syncGarden3DEnvironment(scene);}
  catch(_){scene._garden3dFailed=true;stopGarden3D(scene);}
 }
 function setGardenLook(scene,dx=0,dy=0,dimensions=null){
  // The actual 3D camera does not use CSS parallax. Do not query layout
  // or invalidate hundreds of descendant styles on every pointer event.
  if(scene._garden3d&&dx===0&&dy===0){scene._garden3d.setView(0,0);return;}
  const box=dimensions||scene.getBoundingClientRect(),look=gardenLook(dx,dy,box.width,box.height);
  if(scene._garden3d){scene._garden3d.setView(look.yaw/9*28,look.pitch/5*6.5);return;}
  for(const [key,value] of Object.entries(look))scene.style.setProperty('--garden-look-'+key,String(value)+(key==='x'||key==='y'?'px':key==='yaw'||key==='pitch'?'deg':''));
 }
 function resetGardenLook(scene){if(!scene)return;scene.classList.remove('is-looking');setGardenLook(scene);}
 function gardenTouch(scene,target){
  const type=target?.dataset?.gardenTouch;if(!type)return;
  if(!motion())return;
  const item=type==='plant'?target.querySelector('.garden-canopy')||target:target;
  if(type==='pond'){
   const ripple=node('span','garden-touch-ripple');target.append(ripple);
   ripple.animate?.([{scale:'.2',opacity:.8},{scale:'1.2',opacity:0}],{duration:850,easing:'ease-out'});setTimeout(()=>ripple.remove(),850);return;
  }
  if(type==='lantern'||type==='star'){
   const glint=node('span','garden-touch-luminosity');target.append(glint);
   glint.animate?.([{scale:'.45',opacity:0},{scale:'1.1',opacity:.9},{scale:'1.5',opacity:0}],{duration:900,easing:'ease-out'});setTimeout(()=>glint.remove(),900);return;
  }
  const frames=type==='butterfly'?[{scale:'1',rotate:'0deg'},{scale:'1.22 .85',rotate:'-14deg'},{scale:'.9 1.15',rotate:'9deg'},{scale:'1',rotate:'0deg'}]:
   type==='fruit'?[{scale:'1'},{scale:'1.17',rotate:'-8deg'},{scale:'.95',rotate:'6deg'},{scale:'1',rotate:'0deg'}]:
   [{rotate:'0deg'},{rotate:'-4deg',scale:'1.04 1.025'},{rotate:'3deg',scale:'1.015 1.025'},{rotate:'0deg'}];
  item.animate?.(frames,{duration:type==='plant'?780:660,easing:'cubic-bezier(.18,.72,.28,1)'});
 }
 function bindGardenInteraction(scene){
  let drag=null;
  const enabled=()=>scene.classList.contains('is-interactive')&&!gardenPour;
  scene.addEventListener('pointerdown',e=>{
   if(!enabled()||drag||e.isPrimary===false||e.button!==0)return;
   let target=e.target;while(target&&target!==scene&&!target.dataset?.gardenTouch)target=target.parentNode;
   const box=scene.getBoundingClientRect();
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,target:target===scene?null:target,moved:false,width:box.width,height:box.height};
   scene._garden3d?.prepare?.();
   scene.setPointerCapture?.(e.pointerId);
  });
  scene.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId||!enabled())return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<7)return;
   if(!drag.moved){drag.moved=true;if(motion())scene.classList.add('is-looking');}
   if(!motion())return;setGardenLook(scene,dx,dy,drag);
  });
  const finish=(e,cancel=false)=>{
   if(!drag||drag.id!==e.pointerId)return;
   const d=drag;drag=null;resetGardenLook(scene);
   if(scene.hasPointerCapture?.(e.pointerId))scene.releasePointerCapture?.(e.pointerId);
   if(enabled()&&!cancel&&!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<7){
    if(scene._garden3d){const box=scene.getBoundingClientRect();const target=scene._garden3d.tap(e.clientX-box.left,e.clientY-box.top,d.target);gardenTouch(scene,target?.dataset?.gardenTouch?target:d.target);}
    else gardenTouch(scene,d.target);
   }
  };
  scene.addEventListener('pointerup',e=>finish(e));
  scene.addEventListener('pointercancel',e=>finish(e,true));
  scene.addEventListener('lostpointercapture',e=>finish(e,true));
  scene.addEventListener('keydown',e=>{
   if(!enabled())return;
   if(e.key==='Enter'||e.key===' '){e.preventDefault();scene._garden3d?.tapPlant();gardenTouch(scene,scene.querySelector('.garden-plant'));}
   else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&motion()){
    e.preventDefault();const delta={ArrowLeft:[-55,0],ArrowRight:[55,0],ArrowUp:[0,-40],ArrowDown:[0,40]}[e.key];setGardenLook(scene,...delta);
   }else if(e.key==='Escape')resetGardenLook(scene);
  });
  scene.addEventListener('keyup',e=>{if(e.key.startsWith('Arrow'))resetGardenLook(scene)});
  scene.addEventListener('blur',()=>resetGardenLook(scene));
 }
 function gardenArt(g,compact=false,scene=null){
  if(!scene){
   scene=node('div','emma-garden-scene'+(compact?' compact':''));
   scene.setAttribute('role','img');
   const add=(parent,cls,content)=>{const item=node('div',cls,content);parent.append(item);return item};
   for(const season of ['estate','primavera','autunno','inverno'])add(scene,'garden-landscape season-'+season);add(scene,'garden-night-light');add(scene,'garden-day-light');
   add(scene,'garden-sun');add(scene,'garden-moon');
   const sky=add(scene,'garden-night-sky');
   for(let i=0;i<20;i++){const star=add(sky,'garden-night-star');star.style.setProperty('--i',i);star.style.left=(5+(i*37)%91)+'%';star.style.top=(4+(i*11)%34)+'%';star.style.setProperty('--star-size',(i%5===0?3:2)+'px');}
   add(scene,'garden-cloud cloud-one');add(scene,'garden-cloud cloud-two');add(scene,'garden-weather-cover');
   add(scene,'garden-path');add(scene,'garden-fence fence-left');add(scene,'garden-fence fence-right');add(scene,'garden-tree tree-left');add(scene,'garden-tree tree-right');add(scene,'garden-pond');add(scene,'garden-arch');
   for(let i=0;i<6;i++)add(scene,'garden-bed-flower flower-bed-'+(i+1));
   add(scene,'garden-shadow');
   const plant=add(scene,'garden-plant'),canopy=add(plant,'garden-canopy');
   for(let art=1;art<=4;art++)add(canopy,'garden-foliage foliage-'+art);
   for(let i=0;i<3;i++){const fruit=add(canopy,'garden-fruit');fruit.style.left=[30,66,50][i]+'%';fruit.style.top=[43,55,67][i]+'%';}
   add(plant,'garden-pot');
   add(scene,'garden-butterfly butterfly-one');add(scene,'garden-butterfly butterfly-two');
   add(scene,'garden-bouquet bouquet-left');add(scene,'garden-bouquet bouquet-right');
   add(scene,'garden-lantern');for(let i=0;i<7;i++){const star=add(scene,'garden-star');star.style.setProperty('--i',i);star.style.left=[12,28,66,85,78,43,9][i]+'%';star.style.top=[30,18,14,39,66,12,57][i]+'%';}
   const particles=add(scene,'garden-season-particles');for(let i=0;i<12;i++){const flake=add(particles,'garden-season-particle');flake.style.setProperty('--i',i);flake.style.left=(5+(i*29)%90)+'%';}
   add(scene,'garden-weather-fog');add(scene,'garden-weather-flash');
   const rain=add(scene,'garden-weather-rain'),snow=add(scene,'garden-weather-snow');
   for(let i=0;i<(compact?16:30);i++){const drop=add(rain,'garden-rain-drop');drop.style.setProperty('--i',i);drop.style.left=((i*37+7)%105)+'%';drop.style.setProperty('--cycle-index',i%5);}
   for(let i=0;i<(compact?12:24);i++){const flake=add(snow,'garden-snow-flake');flake.style.setProperty('--i',i);flake.style.left=((i*29+3)%100)+'%';flake.style.setProperty('--cycle-index',i%5);flake.style.setProperty('--size-index',i%3);}
   const layers=[...scene.children],world=node('div','garden-world'),objects=node('div','garden-objects');
   const objectClasses=['garden-path','garden-fence','garden-tree','garden-pond','garden-arch','garden-bed-flower','garden-shadow','garden-plant','garden-butterfly','garden-bouquet','garden-lantern'];
   for(const el of layers){if(objectClasses.some(cls=>el.classList.contains(cls)))objects.append(el);else world.append(el);}
   world.append(objects);scene.append(world);
   if(!compact){
    const touchTypes={plant:'plant',tree:'tree',pond:'pond',arch:'arch','bed-flower':'flower',bouquet:'flower',butterfly:'butterfly',lantern:'lantern',fruit:'fruit',star:'star',fence:'fence',path:'path'};
    for(const [cls,type] of Object.entries(touchTypes))for(const item of scene.querySelectorAll('.garden-'+cls))item.dataset.gardenTouch=type;
    bindGardenInteraction(scene);
    const drops=add(scene,'emma-garden-water');drops.setAttribute('aria-hidden','true');
    const waterSurface=node('canvas','garden-pour-canvas');drops.append(waterSurface);
    add(drops,'garden-watering-can');
   }
  }
  const period=compact||!gardenPreviewLevel?'real':gardenPreviewPeriod;
  const season=compact||!gardenPreviewLevel?'real':gardenPreviewSeason;
  applyGardenClock(scene,gardenClock(Date.now(),period,season),period,season);
  applyGardenWeather(scene,compact||!gardenPreviewLevel?'real':gardenPreviewWeather);
  scene.dataset.pot=g.pot;scene.dataset.stage=String(g.stage);
  const interactive=!compact&&g.level>=12;
  if(!interactive&&scene.classList.contains('is-interactive'))resetGardenLook(scene);
  scene.classList.toggle('is-interactive',interactive);
  scene.setAttribute('role',interactive?'group':'img');
  scene.setAttribute('aria-label','Il vostro giardino, livello '+g.level+(interactive?' · Tocca gli elementi o trascina per esplorare':''));
  if(interactive)scene.tabIndex=0;else scene.removeAttribute('tabindex');
  scene.style.setProperty('--plant-growth',Math.min(1.11,.66+(g.level-1)*.045).toFixed(3));
  scene.style.setProperty('--bloom-hue',String((Math.max(0,g.level-12)*17)%85));
  const art=g.level>=6?4:g.level>=5?3:g.level>=3?2:1;
  scene.dataset.foliage=String(art);
  for(const [level] of GARDEN_UPGRADES)scene.classList.toggle('garden-lv-'+level,g.level>=level);
  for(const [key] of DECORS.slice(1))scene.classList.toggle('has-'+key,g.equipped.includes(key));
  scene.classList.toggle('is-watering',gardenFx&&!compact);
  scene.classList.toggle('is-watered-reaction',!compact&&!!gardenPour?.revealed&&gardenFx);
  if(!compact){
   if(g.level===11)window.EmmaGarden3D?.preload?.();
   updateGarden3D(scene,g,interactive);
  }
  return scene;
 }
 function renderPreview(id,preview,label){
  if(id==='garden'){
   const g=gardenStats(getData('garden')),key=[g.stage,g.pot,g.decor,g.level,g.progress].join(':');
   if(preview.dataset.renderKey!==key){preview.dataset.renderKey=key;const current=preview.querySelector('.emma-garden-scene');const scene=gardenArt(g,true,current);gardenCompactScene=scene;if(!current)preview.replaceChildren(scene);}
   label.textContent='Livello '+g.level+' · Il vostro giardino';
  }else if(id==='date'){
   datePreview={preview,label};
   const raw=getData('dateRound'),d=dateRound(raw),expired=dateExpired(raw),revealed=!expired&&dateRevealed(d),key=[expired,d.Emma,d.Andrea].join(':');
   if(preview.dataset.renderKey!==key){preview.dataset.renderKey=key;const art=node('div','emma-date-preview-art'+(revealed?' is-revealed':''));for(const person of ROLES){const sent=!expired&&d[person],card=node('div','emma-date-envelope-wrap'+(sent?' is-sent':'')),envelope=node('div','emma-date-envelope'),seal=node('span','emma-date-envelope-seal',sent?'✓':'♡');envelope.append(seal);card.append(envelope,node('small','',person));card.setAttribute('aria-label',person+(sent?' ha risposto':' deve ancora rispondere'));art.append(card)}preview.replaceChildren(art);}
   label.textContent=expired?'Giro scaduto':!raw?'Cosa vuoi fare?':revealed?'Risposte pronte!':d[role()]?'In attesa dell’altro':d[otherRole(role())]?'Tocca a te!':'Cosa vuoi fare?';
  }
 }
 function updateGarden(){if(active()==='garden')renderDetail();}
 function cancelGardenPour(){
  gardenPour=null;gardenFx=false;
  if(gardenWaterFrame)cancelAnimationFrame(gardenWaterFrame);gardenWaterFrame=0;
  if(gardenWaterCanvas){const ctx=gardenWaterCanvas.getContext('2d');ctx?.clearRect?.(0,0,gardenWaterCanvas.width,gardenWaterCanvas.height);gardenWaterCanvas=null;}
 }
 function focusGarden(){
  const scene=gardenDetailScene,sheet=scene?.closest('.emma-sheet-body');
  if(!scene||!sheet)return;
  // Scroll only the widget sheet, never the outer Home or its iframe.
  const sceneRect=scene.getBoundingClientRect(),sheetRect=sheet.getBoundingClientRect();
  const top=Math.max(0,sheet.scrollTop+sceneRect.top-sheetRect.top-10);
  sheet.scrollTo({top,behavior:motion()?'smooth':'auto'});
 }
 // The outlet is measured on the trimmed artwork, then rotated around the CSS pivot.
 function startGardenWater(pour){
  const scene=pour.scene,can=scene.querySelector('.garden-watering-can'),canvas=scene.querySelector('.garden-pour-canvas');
  const w=can?.offsetWidth,h=can?.offsetHeight,box=scene.getBoundingClientRect(),ctx=canvas?.getContext('2d');
  if(!w||!h||!box.width||!box.height||!ctx?.clearRect||!ctx?.setTransform)return;
  const width=canvas.clientWidth||box.width,height=canvas.clientHeight||box.height;
  const angle=-52*Math.PI/180,dx=(.068-.66)*w,dy=(.17-.56)*h;
  const growth=Math.min(1.11,.66+(pour.before.level-1)*.045);
  const g={width,height,x:can.offsetLeft+.66*w+dx*Math.cos(angle)-dy*Math.sin(angle),
   y:can.offsetTop+.56*h+dx*Math.sin(angle)+dy*Math.cos(angle),
   tx:width*.5,ty:height*(.88-.23*growth),nozzle:w*.038,fan:width*.046*growth/.66};
  if(scene._garden3d){const soil=scene._garden3d.projectSoil();if(Number.isFinite(soil.x)&&Number.isFinite(soil.y)){g.tx=soil.x;g.ty=soil.y;g.fan=width*.032;}}
  const ratio=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
  gardenWaterCanvas=canvas;
  if(!motion()){drawGardenWater(ctx,g,1.1);return;}
  const start=performance.now();
  const frame=now=>{
   if(gardenPour!==pour||gardenWaterCanvas!==canvas)return;
   const elapsed=(now-start)/1000;drawGardenWater(ctx,g,elapsed);
   if(elapsed<2.35)gardenWaterFrame=requestAnimationFrame(frame);else gardenWaterFrame=0;
  };
  gardenWaterFrame=requestAnimationFrame(frame);
 }
 const waitGarden=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 async function pourGarden(before,commit){
  if(gardenPour||!gardenDetailScene)return false;
  const pour={scene:gardenDetailScene,before,revealed:false};
  gardenPour=pour;resetGardenLook(pour.scene);updateGarden();focusGarden();
  try{
   const [ok]=await Promise.all([commit(),waitGarden(motion()?430:0)]);
   if(!ok||gardenPour!==pour||gardenDetailScene!==pour.scene)return false;
   gardenFx=true;updateGarden();startGardenWater(pour);
   await waitGarden(motion()?1270:0);
   if(gardenPour!==pour)return false;
   pour.revealed=true;updateGarden();pour.scene._garden3d?.tapPlant();
   await waitGarden(motion()?1130:120);
   return true;
  }finally{
   if(gardenPour===pour){cancelGardenPour();updateGarden();}
  }
 }
 async function water(){
  if(gardenBusy||gardenPreviewLevel||gardenPour)return;gardenBusy=true;
  try{
   await pourGarden(gardenStats(getData('garden')),()=>write('garden',async r=>{
    await window.LoveAuth.db.runTransaction(async tx=>{
     const doc=ref('garden'),snap=await tx.get(doc);if(role()!==r)throw Error('Il profilo è cambiato.');
     const next=waterGardenData(snap.exists?snap.data():{},r,Date.now(),serverStamp());tx.set(doc,next);
    });
    window.EmmaNotifications?.notify('garden');
   }));
  }finally{gardenBusy=false;updateGarden();}
 }
 async function practiceWater(){
  if(gardenPour||gardenBusy||gardenPracticeCount===null||gardenPracticeCount>=GARDEN_MAX_CARES)return;
  await pourGarden(gardenPracticeStats(gardenPracticeCount),async()=>{
   gardenPracticeCount++;gardenPreviewLevel=gardenPracticeStats(gardenPracticeCount).level;return true;
  });
 }
 async function decorate(kind,value){
  if(gardenBusy||gardenPreviewLevel)return;gardenBusy=true;updateGarden();
  await write('garden',async r=>window.LoveAuth.db.runTransaction(async tx=>{
   const doc=ref('garden'),snap=await tx.get(doc);if(role()!==r)throw Error('Il profilo è cambiato.');
   if(!snap.exists)throw Error('Annaffia il giardino prima di decorarlo.');
   tx.set(doc,decorateGardenData(snap.data(),kind,value,serverStamp()));
  }));gardenBusy=false;updateGarden();
 }
 function renderGarden(live){
  const g=gardenStats(getData('garden')),error=docError('garden');
  const shown=gardenPour&&!gardenPour.revealed?gardenPour.before:gardenPreviewLevel?(gardenPracticeCount===null?gardenPreviewStats(gardenPreviewLevel):gardenPracticeStats(gardenPracticeCount)):g;
  gardenDetailScene=gardenArt(shown,false,gardenDetailScene);
  gardenDetailScene.classList.toggle('is-preview',!!gardenPreviewLevel);
  if(shown.level>=12)live.append(node('p','garden-interaction-hint',gardenDetailScene._garden3d?'Tocca gli elementi · trascina per esplorare in 3D':'3D non disponibile su questo dispositivo · Vista illustrata'));
  const previewArea=node('div','garden-preview-panel'),previewHead=node('div','garden-preview-head');
  const toggle=button(gardenPreviewOpen?'Chiudi anteprima':'Esplora i livelli',()=>{gardenPreviewOpen=!gardenPreviewOpen;gardenPreviewLevel=gardenPreviewOpen?Math.min(12,g.level):0;gardenPreviewPeriod='real';gardenPreviewSeason='real';gardenPreviewWeather='real';gardenPracticeCount=null;cancelGardenPour();gardenDecorOpen=false;updateGarden()},'emma-action emma-secondary');
  toggle.disabled=gardenBusy||!!gardenPour;toggle.setAttribute('aria-expanded',String(gardenPreviewOpen));
  previewHead.append(node('strong','',gardenPreviewOpen?'Anteprima · Livello '+shown.level:'Crescita del giardino'),toggle);previewArea.append(previewHead);
  if(gardenPreviewOpen){
   previewArea.append(node('p','garden-preview-caption','Tutti i potenziamenti e le decorazioni sbloccati a ogni livello. I progressi reali non cambiano.'));
   const levels=node('div','garden-preview-levels');
   for(let level=1;level<=12;level++){const b=button(String(level),()=>{gardenPracticeCount=null;cancelGardenPour();gardenPreviewLevel=level;updateGarden()},'emma-extra-chip');b.disabled=!!gardenPour;b.setAttribute('aria-label','Anteprima livello '+level);b.setAttribute('aria-pressed',String(level===gardenPreviewLevel));levels.append(b);}
   previewArea.append(levels);
   const practice=node('div','garden-practice');
   const start=button(gardenPracticeCount===null?'Parti da zero':'Ricomincia da zero',()=>{gardenPracticeCount=0;cancelGardenPour();gardenPreviewLevel=1;updateGarden();focusGarden()},'emma-action emma-secondary');
   start.disabled=!!gardenPour;practice.append(start);
   if(gardenPracticeCount!==null){
    const max=gardenPracticeCount>=GARDEN_MAX_CARES;
    practice.append(node('p','garden-practice-count',max?'Giardino completamente cresciuto!':shown.emmaCount+' / '+GARDEN_MAX_CARES+' cure · '+shown.caresInLevel+' / '+shown.caresRequired+' per il prossimo livello'));
    const bar=node('div','emma-garden-progress');const fill=node('span');fill.style.width=(shown.emmaCount/GARDEN_MAX_CARES*100)+'%';bar.append(fill);practice.append(bar);
    const quick=node('div','garden-practice-quick');
    const testWater=button(gardenPour?'Annaffiatura in corso…':max?'Giardino al massimo':'💧 Annaffia in anteprima',practiceWater);
    testWater.disabled=max||!!gardenPour;quick.append(testWater,node('span','garden-practice-quick-count',shown.emmaCount+' / '+GARDEN_MAX_CARES+' cure · Livello '+shown.level));live.append(quick);
   }
   previewArea.append(practice);
   previewArea.append(node('h3','garden-preview-time-title','Momento della giornata'));
   const periods=node('div','garden-preview-times');
   for(const [period,name] of GARDEN_PERIODS){
    const b=button(name,()=>{gardenPreviewPeriod=period;updateGarden()},'emma-extra-chip'+(period==='real'?' garden-preview-real':''));
    b.setAttribute('aria-pressed',String(gardenPreviewPeriod===period));periods.append(b);
   }
   previewArea.append(periods);
   previewArea.append(node('h3','garden-preview-time-title','Stagione'));
   const seasons=node('div','garden-preview-times');
   for(const [season,name] of GARDEN_SEASONS){
    const b=button(name,()=>{gardenPreviewSeason=season;updateGarden()},'emma-extra-chip'+(season==='real'?' garden-preview-real':''));
    b.setAttribute('aria-pressed',String(gardenPreviewSeason===season));seasons.append(b);
   }
   previewArea.append(seasons);
   previewArea.append(node('h3','garden-preview-time-title','Meteo'));
   const weathers=node('div','garden-preview-times');
   for(const [weather,name] of GARDEN_WEATHER){
    const b=button(name,()=>{gardenPreviewWeather=weather;updateGarden()},'emma-extra-chip'+(weather==='real'?' garden-preview-real':''));
    b.setAttribute('aria-pressed',String(gardenPreviewWeather===weather));weathers.append(b);
   }
   previewArea.append(weathers);
   const unlocked=GARDEN_UPGRADES.find(x=>x[0]===shown.level);
   previewArea.append(node('p','garden-preview-milestone',unlocked?'Nuovo: '+unlocked[1]:'La prima piantina'));
   previewArea.append(node('p','garden-preview-caption',shown.upgrades.length+' potenziamenti · '+shown.equipped.length+' decorazioni attive'));
   const back=button('Torna al giardino reale · Lv '+g.level,()=>{gardenPreviewLevel=0;gardenPracticeCount=null;gardenPreviewOpen=false;cancelGardenPour();gardenPreviewPeriod='real';gardenPreviewSeason='real';gardenPreviewWeather='real';updateGarden()},'emma-action garden-return');back.disabled=!!gardenPour;previewArea.append(back);
  }
  const weatherInfo=node('div','garden-weather-info');weatherStatus=node('span','garden-weather-status');weatherStatus.setAttribute('role','status');
  const attribution=node('a','garden-weather-source','Open-Meteo');attribution.href='https://open-meteo.com/';attribution.target='_blank';attribution.rel='noopener noreferrer';
  weatherLocationButton=button('Attiva posizione',()=>requestGardenLocation(true),'emma-extra-chip garden-weather-location');weatherInfo.append(weatherStatus,weatherLocationButton,attribution);updateWeatherStatus();live.append(weatherInfo,previewArea);
  if(gardenPreviewLevel)return;
  const stats=node('div','emma-garden-stats'),line=node('div','emma-garden-level'),progress=node('div','emma-garden-progress'),fill=node('span');
  line.append(node('strong','','Livello '+g.level),node('small','',g.caresRequired?g.caresInLevel+' / '+g.caresRequired+' cure':'Livello massimo'));fill.style.width=g.progress+'%';progress.append(fill);stats.append(line,progress);
  const next=GARDEN_UPGRADES.find(x=>x[0]>g.level);
  stats.append(node('p','emma-garden-next',next?'Mancano '+g.caresRemaining+' '+(g.caresRemaining===1?'cura':'cure')+' · '+next[1]:'Giardino completo · '+g.totalCares+' cure insieme'));
  const people=node('div','emma-garden-people');for(const r of ROLES){const person=node('span','emma-garden-person'+(g.watered[r]?' done':''),r+(g.watered[r]?' ✓':' · da curare'));people.append(person)}stats.append(people);live.append(stats);
  const actions=node('div','emma-garden-actions'),waterBtn=button(gardenBusy?'Annaffiatura in corso…':g.watered[role()]?'Già annaffiato oggi':'💧 Annaffia',water),decorBtn=button('✿ Decora',()=>{gardenDecorOpen=!gardenDecorOpen;updateGarden()},'emma-action emma-secondary');
  waterBtn.disabled=gardenBusy||!role()||!!error||g.watered[role()];decorBtn.disabled=gardenBusy;decorBtn.setAttribute('aria-expanded',String(gardenDecorOpen));actions.append(waterBtn,decorBtn);live.append(actions);
  if(error)live.append(node('p','emma-widget-error',error));
  if(gardenDecorOpen){
   const area=node('div','emma-garden-options');
   const blocked=gardenBusy||!role()||!!error||!getData('garden')?.updatedAt;
   area.append(node('h3','','Vaso'));const pots=node('div','emma-extra-chips');
   for(const [value,name,unlock] of POTS){const locked=g.level<unlock,btn=button(locked?name+(g.pot===value?' · Già attivo':' · Lv '+unlock):name,()=>decorate('pot',value),'emma-extra-chip');btn.disabled=locked||blocked;btn.setAttribute('aria-pressed',String(g.pot===value));pots.append(btn)}area.append(pots);
   area.append(node('h3','','Decorazioni'));const row=node('div','emma-extra-chips'),available=DECORS.filter(x=>x[2]<=g.level),highest=available[available.length-1][0];
   const all=button('Tutte le decorazioni',()=>decorate('decor',highest),'emma-extra-chip');
   all.disabled=blocked||highest==='none';all.setAttribute('aria-pressed',String(g.decor===highest&&highest!=='none'));row.append(all);
   for(const [value,name,unlock] of DECORS){const locked=g.level<unlock,btn=button(locked?name+(g.decor===value?' · Già attivo':' · Lv '+unlock):value==='none'?'Nessuna':unlock===2?name:name+' e precedenti',()=>decorate('decor',value),'emma-extra-chip');btn.disabled=locked||blocked;btn.setAttribute('aria-pressed',String(g.decor===value));row.append(btn)}area.append(row);
   area.append(node('p','emma-garden-note',g.equipped.length?g.equipped.length+' decorazioni attive insieme':'Nessuna decorazione attiva'));
   area.append(node('h3','','Potenziamenti permanenti'));const upgrades=node('div','garden-upgrades');
   for(const [level,name] of GARDEN_UPGRADES){const item=node('span','garden-upgrade'+(g.level>=level?' unlocked':''),g.level>=level?'✓ '+name:'Lv '+level+' · '+name);upgrades.append(item)}area.append(upgrades);live.append(area);
  }
  live.append(node('p','emma-garden-note','Una cura a testa ogni giorno. Si sblocca a mezzanotte italiana.'));
 }
 function buildDate(body){
  cancelDate();
  const root=node('div','emma-date-party');
  const header=node('div','emma-date-question');header.append(node('h3','','Cosa vuoi fare?'));
  const reset=button('↻',requestDateReset,'emma-date-reset');reset.setAttribute('aria-label','Reimposta risposte');reset.title='Reimposta risposte';header.append(reset);const stage=node('div','emma-date-stage');root.append(header,stage);body.append(root);
  session={root,stage,reset,role:role(),key:'',round:0,draft:'',busy:false,loading:false,answers:null,error:''};
 }
 function dismissDateReset(s){
  const dialog=s?.resetDialog;if(!dialog)return;
  s.resetDialog=null;if(dialog.open)dialog.close();dialog.remove();
 }
 function requestDateReset(){
  const s=session,round=dateRound(getData('dateRound')).round,owner=role();
  if(!s||s.reset.disabled||s.resetDialog||!owner)return;
  const dialog=node('dialog','emma-date-confirm');
  dialog.setAttribute('role','alertdialog');dialog.setAttribute('aria-labelledby','emmaDateResetTitle');dialog.setAttribute('aria-describedby','emmaDateResetDescription');
  const icon=node('span','emma-date-confirm-icon','↻');icon.setAttribute('aria-hidden','true');
  const title=node('h3','','Resettiamo le risposte?');title.id='emmaDateResetTitle';
  const description=node('p','','Le risposte di entrambi verranno azzerate e inizierà un nuovo giro.');description.id='emmaDateResetDescription';
  const actions=node('div','emma-date-confirm-actions');
  const cancel=button('Annulla',()=>dismissDateReset(s),'emma-action emma-secondary');cancel.autofocus=true;
  const confirm=button('Resetta entrambi',()=>{
   const valid=session===s&&role()===owner&&dateRound(getData('dateRound')).round===round&&!s.reset.disabled;
   dismissDateReset(s);if(valid)return resetDate(false);
  },'emma-action emma-date-confirm-danger');
  actions.append(cancel,confirm);dialog.append(icon,title,description,actions);
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
  dialog.addEventListener('close',()=>{if(s.resetDialog===dialog)s.resetDialog=null;dialog.remove();});
  s.resetDialog=dialog;s.root.append(dialog);dialog.showModal();
 }
 function updateDate(){if(active()==='date')renderDate();}
 async function submitDate(s,round){
  if(session!==s||s.busy||role()!==s.role)return;
  const answer=s.draft.trim();if(!answer||answer.length>500)return;
  s.busy=true;updateDate();
  const ok=await write('date',async r=>{
   if(r!==s.role)throw Error('Il profilo è cambiato.');
   const doc=ref('dateRound');
   await window.LoveAuth.db.runTransaction(async tx=>{
    const snap=await tx.get(doc);if(role()!==r)throw Error('Il profilo è cambiato.');
    const old=snap.exists?snap.data():{};if(dateExpired(old))throw Error('Il giro è scaduto. Riprova.');
    const next=dateAnswerData(old,r,round,answer,serverStamp());
    tx.set(ref('dateAnswer_'+r),next.answer);tx.set(doc,next.round);
   });
   window.EmmaNotifications?.notify('date');
  });
  if(session===s){s.busy=false;if(ok)s.draft='';updateDate();}
 }
 async function resetDate(automatic){
  const raw=getData('dateRound'),r=role(),round=dateRound(raw).round;
  if(dateResetBusy||!r||!(raw?.Emma||raw?.Andrea)||automatic&&!dateExpired(raw))return;
  dateResetBusy=true;dateRetryAt=Date.now()+15000;updateDate();
  try{await write('date',async owner=>window.LoveAuth.db.runTransaction(async tx=>{
   const doc=ref('dateRound'),snap=await tx.get(doc),old=snap.exists?snap.data():{};
   if(owner!==r||role()!==r||dateRound(old).round!==round||automatic&&!dateExpired(old))return;
   tx.set(doc,dateResetData(old,round,serverStamp()));
  }));}finally{dateResetBusy=false;updateDate();}
 }
 async function nextDate(s,round){
  if(session!==s||s.busy||role()!==s.role)return;
  s.busy=true;updateDate();
  await write('date',async r=>{
   if(r!==s.role)throw Error('Il profilo è cambiato.');
   const doc=ref('dateRound');
   await window.LoveAuth.db.runTransaction(async tx=>{
    const snap=await tx.get(doc);if(role()!==r||!snap.exists)throw Error('Il giro è cambiato.');
    if(dateExpired(snap.data()))throw Error('Il giro è scaduto. Riprova.');
    tx.set(doc,dateNextData(snap.data(),r,round,serverStamp()));
   });
  });
  if(session===s){s.busy=false;updateDate();}
 }
 async function loadDateAnswers(s,d){
  if(s.loading||session!==s||!dateRevealed(d))return;
  s.loading=true;s.error='';
  try{
   // Do not subscribe to, cache-read or request the partner's answer before reveal.
   const snaps=await Promise.all(ROLES.map(r=>ref('dateAnswer_'+r).get({source:'server'})));
   if(session!==s||s.round!==d.round||role()!==s.role)return;
   const results=Object.fromEntries(ROLES.map((r,i)=>[r,snaps[i].exists?snaps[i].data():null]));
   s.answers=dateAnswers(d,results);
   if(!s.answers)throw Error('Risposte non ancora disponibili.');
  }catch(e){if(session===s&&s.round===d.round)s.error='Impossibile rivelare le risposte. Riprova.';}
  finally{if(session===s&&s.round===d.round){s.loading=false;updateDate();}}
 }
 function renderDate(){
  const s=session;if(!s||!s.root.isConnected)return;
  const r=role(),raw=getData('dateRound'),error=docError('dateRound'),d=dateRound(raw),revealed=dateRevealed(d),partner=otherRole(r);
  if(r!==s.role){dismissDateReset(s);s.role=r;s.round=0;s.draft='';s.answers=null;s.error='';s.loading=false;}
  if(s.round!==d.round){dismissDateReset(s);s.round=d.round;s.draft='';s.answers=null;s.error='';s.loading=false;}
  if(s.reset)s.reset.disabled=!r||!!error||s.busy||dateResetBusy||!(d.Emma||d.Andrea);const phase=dateExpired(raw)?'expired':error?'error':!r?'login':!raw?'loading':revealed?(s.answers?'revealed':s.error?'retry':'unlocking'):d[r]?'waiting':'answer';
  const key=[r,d.round,phase,d.Emma,d.Andrea,d.nextEmma,d.nextAndrea,s.busy,error].join(':');
  if(s.key===key)return;s.key=key;
  const stage=s.stage,oldPeople=stage.querySelector('.emma-date-people');
  const keepDraft=phase==='answer'&&s.phase==='answer'&&s.drawnRound===d.round&&s.drawnRole===r&&s.drawnBusy===s.busy&&!!oldPeople;
  Object.assign(s,{phase,drawnRound:d.round,drawnRole:r,drawnBusy:s.busy});
  if(!keepDraft)stage.replaceChildren();
  if(phase==='expired'){stage.append(node('p','emma-date-hint','Giro scaduto. Ripristino in corso…'));return;}
  if(phase==='error'||phase==='login'||phase==='loading'){
   stage.append(node('p','emma-date-hint',error||(!r?'Accedi con il tuo profilo per giocare.':'Connessione in corso…')));return;
  }
  const people=node('div','emma-date-people');
  for(const name of ROLES){const card=node('div','emma-date-person'+(d[name]?' answered':''));card.append(node('span','emma-date-person-icon',d[name]?'✓':'♡'),node('strong','',name),node('small','',d[name]?'Ha risposto':'Da rispondere'));people.append(card)}
  if(keepDraft){stage.insertBefore(people,oldPeople);oldPeople.remove();return;}
  stage.append(people);
  if(phase==='answer'){
   const form=node('form','emma-date-party-form'),input=node('textarea','emma-date-answer-input');input.maxLength=500;input.rows=3;input.placeholder='Scrivi quello che ti va di fare…';input.value=s.draft;input.disabled=s.busy;input.setAttribute('aria-label','La tua risposta');
   const send=button(s.busy?'Invio…':'Conferma la risposta',()=>{},'emma-action emma-date-generate');send.type='submit';send.disabled=s.busy||!s.draft.trim();
   input.addEventListener('input',()=>{s.draft=input.value;send.disabled=s.busy||!s.draft.trim()});
   form.onsubmit=e=>{e.preventDefault();submitDate(s,d.round)};
   form.append(input,send);stage.append(form,node('p','emma-date-hint','La risposta resterà segreta finché non avrete risposto entrambi.'));
  }else if(phase==='waiting'){
   const wait=node('div','emma-date-wait');wait.append(node('span','emma-date-wait-heart','♡'),node('strong','','Risposta inviata'),node('p','','Aspettando '+partner+'…'));stage.append(wait);
  }else if(phase==='unlocking'){
   stage.append(node('p','emma-date-hint','Entrambi avete risposto. Sto aprendo le risposte…'));loadDateAnswers(s,d);
  }else if(phase==='retry'){
   stage.append(node('p','emma-widget-error',s.error),button('Riprova',()=>{s.error='';s.key='';updateDate()}));
  }else if(phase==='revealed'){
   const grid=node('div','emma-date-reveal');
   for(const name of ROLES){const card=node('article','emma-date-answer-card');card.append(node('strong','',name),node('p','',s.answers[name]));grid.append(card)}
   stage.append(grid);
   const voted=d['next'+r],next=button(voted?'In attesa di '+partner:'Nuovo giro',()=>nextDate(s,d.round),'emma-action emma-date-generate emma-secondary');next.disabled=voted||s.busy;stage.append(next);
   if(d['next'+partner]&&!voted)stage.append(node('p','emma-date-hint',partner+' è pronto per un nuovo giro.'));
  }
 }
 function cancelDate(){dismissDateReset(session);session=null;}
 return {
  renderPreview,build(id,body){if(id==='date')buildDate(body);else if(id==='garden'){gardenDecorOpen=false;gardenPreviewLevel=0;gardenPracticeCount=null;gardenPreviewOpen=false;cancelGardenPour();gardenPreviewPeriod='real';gardenPreviewSeason='real';gardenPreviewWeather='real';gardenDetailScene=gardenArt(gardenStats(getData('garden')));body.append(gardenDetailScene);refreshGardenWeather();}},
  render(id,live){if(id==='garden')renderGarden(live);else if(id==='date')renderDate();},
  close(){cancelDate();stopGarden3D(gardenDetailScene);gardenDecorOpen=false;gardenPreviewLevel=0;gardenPracticeCount=null;gardenPreviewOpen=false;cancelGardenPour();gardenPreviewPeriod='real';gardenPreviewSeason='real';gardenPreviewWeather='real';gardenDetailScene=null;weatherStatus=null;weatherLocationButton=null;},
  tick(){refreshGardenClock();if(gardenDetailScene||gardenCompactScene?.getClientRects?.().length)refreshGardenWeather();if(dateExpired(getData('dateRound'))){if(datePreview?.preview.isConnected)renderPreview('date',datePreview.preview,datePreview.label);updateDate();if(Date.now()>=dateRetryAt)resetDate(true);}const day=gardenItalianDay();if(day!==lastDay){lastDay=day;updateGarden();}}
 };
}
window.EmmaExtraWidgets={create,gardenLook,gardenWaterPoint,drawGardenWater,gardenState,gardenGrowth,GARDEN_LEVEL_COSTS,GARDEN_LEVEL_STARTS,GARDEN_MAX_CARES,gardenStats,gardenPreviewStats,gardenPracticeStats,gardenItalianDay,gardenClock,gardenSeason,gardenWeather,gardenWeatherPreview,gardenWeatherLocation,waterGardenData,decorateGardenData,dateRound,dateRevealed,dateAnswerData,dateNextData,dateAnswers,dateExpired,dateResetData,utcDay,POTS,DECORS,GARDEN_UPGRADES};
})();
