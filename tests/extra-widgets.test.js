const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const scope={window:{},Date,fetch:()=>{throw Error('Network disabled for tests')},AbortController};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/emma-extra-widgets.js'),'utf8'),scope);
const G=scope.window.EmmaExtraWidgets;
const d0=Date.parse('2026-12-23T12:00:00Z'),d1=d0+86400000,t=m=>({toMillis:()=>m});
test('Our Garden: both profiles water once per day; shared growth and decorations',()=>{
 let data=G.waterGardenData({},'Emma',d0,t(d0));assert.equal(data.emmaCount,1);
 assert.throws(()=>G.waterGardenData(data,'Emma',d0,t(d0)),/già annaffiato/);
 data=G.waterGardenData(data,'Andrea',d0,t(d0));assert.equal(G.gardenStats(data,d0).progress,2/6*100);
 assert.throws(()=>G.decorateGardenData(data,'pot','rose',t(d0)),/sbloccare/);
 data=G.waterGardenData(data,'Emma',d1,t(d1));data=G.waterGardenData(data,'Andrea',d1,t(d1));
 assert.equal(G.gardenStats(data,d1).level,1);assert.throws(()=>G.decorateGardenData(data,'pot','rose',t(d1)),/sbloccare/);
 const d2=d1+86400000;data=G.waterGardenData(data,'Emma',d2,t(d2));data=G.waterGardenData(data,'Andrea',d2,t(d2));
 assert.equal(G.gardenStats(data,d2).level,2);assert.equal(G.gardenStats(data,d2).stage,2);
 data=G.decorateGardenData(data,'pot','rose',t(d2));data=G.decorateGardenData(data,'decor','butterflies',t(d2));
 assert.equal(data.pot,'rose');assert.equal(data.decor,'butterflies');assert.equal(G.gardenStats(data,d1+86400000*2).watered.Emma,false);
 assert.equal(G.gardenStats(data,d1+86400000*10).level,2);assert.throws(()=>G.waterGardenData(data,'Other',d0,t(d0)));
});
test('Our Garden: untrusted counters and locked decorations are sanitized',()=>{
 const data=G.gardenState({emmaCount:-1,andreaCount:12.5,pot:'cream',decor:'stars'});
 assert.equal(data.emmaCount,0);assert.equal(data.andreaCount,0);assert.equal(data.pot,'terracotta');assert.equal(data.decor,'none');
 assert.equal(G.gardenStats({emmaCount:10,andreaCount:10}).stage,3);
});
test('Cosa facciamo?: private separate answers, simultaneous submissions and reveal',()=>{
 const first=G.dateAnswerData({},'Emma',1,'  Picnic  ',t(d0));
 assert.equal(first.answer.text,'Picnic');assert.equal(first.round.Emma,true);assert.equal(first.round.Andrea,false);
 assert.equal(JSON.stringify(first.round).includes('Picnic'),false);
 assert.equal(G.dateAnswers(first.round,{Emma:first.answer}),null);
 assert.throws(()=>G.dateAnswerData(first.round,'Emma',1,'Seconda idea',t(d0)),/già inviato/);
 assert.throws(()=>G.dateAnswerData(first.round,'Andrea',1,'    ',t(d0)),/caratteri/);
 assert.throws(()=>G.dateAnswerData(first.round,'Andrea',1,'x'.repeat(501),t(d0)),/caratteri/);
 const second=G.dateAnswerData(first.round,'Andrea',1,'Cinema',t(d0));
 assert.equal(G.dateRevealed(second.round),true);
 assert.equal(G.dateAnswers(second.round,{Emma:first.answer,Andrea:second.answer}).Andrea,'Cinema');
 assert.equal(G.dateAnswers(second.round,{Emma:{...first.answer,round:0},Andrea:second.answer}),null);
 const vote=G.dateNextData(second.round,'Andrea',1,t(d0));assert.equal(vote.round,1);assert.equal(vote.nextAndrea,true);assert.equal(G.dateRevealed(vote),true);
 assert.throws(()=>G.dateNextData(vote,'Andrea',1,t(d0)));
 const reset=G.dateNextData(vote,'Emma',1,t(d0));assert.equal(reset.round,2);assert.equal(G.dateRevealed(reset),false);
 assert.throws(()=>G.dateAnswerData(reset,'Emma',1,'Vecchio giro',t(d0)),/cambiato/);
 assert.equal(G.dateAnswers(reset,{Emma:first.answer,Andrea:second.answer}),null);
 assert.equal(G.dateAnswerData(reset,'Emma',2,'Passeggiata',t(d0)).answer.round,2);
});
test('Cosa facciamo?: server-gated reveal and transaction boundaries',()=>{
 const root=path.join(__dirname,'..'),rules=fs.readFileSync(path.join(root,'firestore.rules'),'utf8'),js=fs.readFileSync(path.join(root,'js/emma-extra-widgets.js'),'utf8');
 assert.match(rules,/round\.round == d\.round && round\.Emma && round\.Andrea/);
 assert.match(rules,/getAfter\(dateAnswerPath\(profile\)\)/);
 assert.match(rules,/getAfter\(dateRoundPath\(\)\)/);
 assert.match(rules,/!old\[profile\] && d\[profile\]/);
 for(const name of ['Emma','Andrea'])assert.ok(rules.includes("allow get: if widgetCouple() && (newWidgetOwn('"+name+"') || dateCanReveal(resource.data));"));
 assert.match(js,/if\(s\.loading\|\|session!==s\|\|!dateRevealed\(d\)\)return/);
 assert.match(js,/get\(\{source:'server'\}\)/);
 assert.match(js,/tx\.set\(ref\('dateAnswer_'\+r\),next\.answer\);tx\.set\(doc,next\.round\)/);
 assert.doesNotMatch(js,/requestDateIdea|Gira la roulette|Idee generate con/);
});
test('New widgets: private Firestore paths and images present, without public access',()=>{
 const root=path.join(__dirname,'..'),rules=fs.readFileSync(path.join(root,'firestore.rules'),'utf8');
 assert.match(rules,/match \/emmaPrivateWidgets\/emmaWidget_v2_garden\s*\{\s*allow read: if widgetCouple\(\)/);
 assert.match(rules,/match \/emmaPrivateWidgets\/emmaWidget_v1_date\s*\{\s*allow read: if widgetCouple\(\)/);
 assert.match(rules,/gardenItalianDate\(old\.emmaAt\) != gardenItalianDate\(request\.time\)/);
 assert.match(rules,/gardenItalianDate\(old\.andreaAt\) != gardenItalianDate\(request\.time\)/);
 for(const asset of ['emma-garden.webp'])assert.equal(fs.readFileSync(path.join(root,'assets',asset)).subarray(8,12).toString(),'WEBP');
});

test('Cosa facciamo: reset e scadenza dopo dodici ore dalla prima risposta',()=>{const a=G.dateAnswerData({},'Emma',1,'Cinema',t(d0));const b=G.dateAnswerData(a.round,'Andrea',1,'Picnic',t(d0+3600000));assert.equal(G.dateExpired(b.round,d0+43199999),false);assert.equal(G.dateExpired(b.round,d0+43200000),true);const reset=G.dateResetData(b.round,1,t(d1));assert.equal(reset.round,2);assert.equal(G.dateRevealed(reset),false);});

test('Cosa facciamo: anche un voto su un giro precedente preserva l’inizio delle dodici ore',()=>{const old={round:1,Emma:true,Andrea:true,nextEmma:false,nextAndrea:false,updatedAt:t(d0)};const voted=G.dateNextData(old,'Emma',1,t(d0+3600000));assert.equal(G.dateExpired(voted,d0+43200000),true);});

test('Our Garden: all unlocked decor sets coexist and upgrades accumulate without new Firestore fields',()=>{
 const raw={emmaCount:20,andreaCount:20,pot:'cream',decor:'stars'};
 const g=G.gardenStats(raw);
 assert.deepEqual([...g.equipped],['butterflies','flowers','lantern','stars']);
 assert.equal(g.upgrades.length,5);
 assert.equal(G.gardenStats({emmaCount:4,decor:'stars'}).equipped.length,0);
 assert.equal(G.gardenStats({emmaCount:200}).stage,12);
 const next=G.decorateGardenData(raw,'decor','flowers',t(d0));
 assert.deepEqual([...G.gardenStats(next).equipped],['butterflies','flowers']);
 assert.deepEqual(Object.keys(next).sort(),['andreaAt','andreaCount','decor','emmaAt','emmaCount','pot','updatedAt']);
});

test('Our Garden: read-only preview shows every unlocked upgrade and decoration independently of saved data',()=>{
 const real={emmaCount:1,andreaCount:1,pot:'terracotta',decor:'none'};
 const untouched=JSON.stringify(real);
 for(let level=1;level<=12;level++){
  const p=G.gardenPreviewStats(level);assert.equal(p.level,level);
  assert.equal(p.upgrades.length,level-1);
  assert.equal(p.equipped.length,G.DECORS.filter(d=>d[0]!=='none'&&d[2]<=level).length);
 }
 assert.equal(G.gardenPreviewStats(12).equipped.length,4);
 assert.equal(JSON.stringify(real),untouched);
 assert.equal(G.gardenStats(real).level,1);
 assert.throws(()=>G.gardenPreviewStats(13));
});

test('Our Garden: botanical landscape, plant and twelve-prop atlas are local and precached',()=>{
 const root=path.join(__dirname,'..'),css=fs.readFileSync(path.join(root,'css/emma-home-widgets.css'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 for(const asset of ['emma-plant-growth.webp','emma-garden-landscape.webp','emma-garden-props.webp','emma-garden-moon.webp','emma-garden-spring.webp','emma-garden-autumn.webp','emma-garden-winter.webp','emma-garden-watering-can.webp']){
  assert.equal(fs.readFileSync(path.join(root,'assets',asset)).subarray(8,12).toString(),'WEBP');
  assert.ok(css.includes(asset));assert.ok(sw.includes('./assets/'+asset));
 }
 assert.match(css,/background-size:300% 400%/);
 assert.match(css,/garden-lv-8 \.garden-arch\{opacity:1\}/);
 assert.match(css,/has-butterflies \.garden-butterfly\{opacity:1\}/);
});

test('Our Garden: clock follows Italian local time, season and smooth twilight',()=>{
 const clock=x=>G.gardenClock(Date.parse(x));
 const winterMorning=clock('2026-12-23T09:00:00Z'),winterAfternoon=clock('2026-12-23T13:00:00Z'),winterSunset=clock('2026-12-23T16:00:00Z'),winterNight=clock('2026-12-23T17:00:00Z');
 assert.equal(winterMorning.phase,'mattina');assert.equal(winterAfternoon.phase,'pomeriggio');
 assert.equal(winterSunset.phase,'tramonto');assert.equal(winterNight.phase,'notte');
 assert.equal(winterNight.sunOpacity,0);assert.equal(winterNight.night,1);assert.equal(winterMorning.night,0);
 assert.ok(winterMorning.sunX<winterAfternoon.sunX);assert.ok(winterMorning.lean<0&&winterAfternoon.lean>0);
 assert.ok(winterSunset.night>0&&winterSunset.night<1);assert.ok(winterNight.landBright<winterSunset.landBright);
 const summer=clock('2026-06-21T17:00:00Z');assert.equal(summer.night,0);assert.ok(summer.sunset>winterNight.sunset+180);
 const a=clock('2026-12-23T15:40:00Z'),b=clock('2026-12-23T15:40:20Z');
 assert.ok(b.night>=a.night&&b.night-a.night<.02);
 const afterMidnight=clock('2026-12-24T00:00:00Z');assert.equal(afterMidnight.night,1);assert.ok(afterMidnight.moonX>winterNight.moonX);
});

test('Our Garden: all time previews are independent of current clock and respect the season',()=>{
 for(const instant of ['2026-12-23T18:00:00Z','2026-06-21T09:00:00Z']){
  const now=Date.parse(instant),real=G.gardenClock(now);
  const a=G.gardenClock(now,'mattina'),b=G.gardenClock(now,'pomeriggio'),c=G.gardenClock(now,'tramonto'),d=G.gardenClock(now,'notte');
  assert.equal(a.phase,'mattina');assert.equal(b.phase,'pomeriggio');assert.equal(c.phase,'tramonto');assert.equal(d.phase,'notte');
  assert.ok(a.sunX<b.sunX&&b.sunX<c.sunX);assert.ok(c.warm>b.warm);
  assert.equal(d.night,1);assert.equal(d.sunOpacity,0);assert.ok(c.sunOpacity>0);
  assert.equal(G.gardenClock(now,'real').phase,real.phase);
 }
});

test('Our Garden: seasons use Italy local calendar and preview solar times follow the chosen season',()=>{
 const clock=x=>G.gardenClock(Date.parse(x));
 assert.equal(clock('2026-03-19T22:59:00Z').season,'inverno');
 assert.equal(clock('2026-03-19T23:00:00Z').season,'primavera');
 assert.equal(clock('2026-06-20T22:00:00Z').season,'estate');
 assert.equal(clock('2026-09-21T22:00:00Z').season,'autunno');
 assert.equal(clock('2026-12-20T23:00:00Z').season,'inverno');
 const now=Date.parse('2026-12-23T17:00:00Z');
 const summer=G.gardenClock(now,'real','estate'),winter=G.gardenClock(now,'real','inverno');
 assert.equal(summer.season,'estate');assert.equal(winter.season,'inverno');
 assert.ok(summer.sunset>winter.sunset+180);assert.equal(summer.night,0);assert.equal(winter.night,1);
 for(const season of ['primavera','estate','autunno','inverno']){
  for(const period of ['mattina','pomeriggio','tramonto','notte']){
   const view=G.gardenClock(now,period,season);assert.equal(view.season,season);assert.equal(view.phase,period);
  }
 }
 assert.equal(G.gardenClock(now).season,'inverno');
});

test('Our Garden: current weather codes map to distinct weather layers',()=>{
 for(const [code,kind] of [[0,'sereno'],[2,'variabile'],[3,'nuvoloso'],[45,'nebbia'],[53,'pioggia'],[63,'pioggia'],[71,'neve'],[86,'neve'],[95,'temporale']]){
  const w=G.gardenWeather({weather_code:code,cloud_cover:80,wind_speed_10m:7});
  assert.equal(w.kind,kind);assert.equal(w.rain,kind==='pioggia'||kind==='temporale');assert.equal(w.snow,kind==='neve');
 }
 assert.equal(G.gardenWeather({weather_code:1,cloud_cover:20,wind_speed_10m:48}).kind,'vento');
 assert.equal(G.gardenWeather({weather_code:99,cloud_cover:100,wind_speed_10m:50}).storm,true);
 assert.equal(G.gardenWeather({weather_code:123,cloud_cover:0,wind_speed_10m:0}),null);
 assert.equal(G.gardenWeather({}),null);
 for(const kind of ['sereno','variabile','nuvoloso','pioggia','neve','temporale','nebbia','vento'])assert.equal(G.gardenWeatherPreview(kind).kind,kind);
});

test('Our Garden: location sent to the weather API is approximate and validated',()=>{
 const loc=G.gardenWeatherLocation({latitude:45.464987,longitude:9.190123});
 assert.equal(loc.latitude,45.46);assert.equal(loc.longitude,9.19);
 assert.equal(G.gardenWeatherLocation({latitude:123,longitude:9}),null);
 assert.equal(G.gardenWeatherLocation(null),null);
});

test('Our Garden: Italy midnight unlocks both profiles, including daylight saving time',()=>{
 for(const [before,after] of [['2026-12-23T22:59:59Z','2026-12-23T23:00:00Z'],['2026-07-14T21:59:59Z','2026-07-14T22:00:00Z'],['2026-03-29T21:59:59Z','2026-03-29T22:00:00Z'],['2026-10-25T22:59:59Z','2026-10-25T23:00:00Z']]){
  const a=Date.parse(before),b=Date.parse(after);
  let data=G.waterGardenData({},'Emma',a,t(a));data=G.waterGardenData(data,'Andrea',a,t(a));
  assert.equal(G.gardenStats(data,a).watered.Emma,true);assert.equal(G.gardenStats(data,b).watered.Emma,false);assert.equal(G.gardenStats(data,b).watered.Andrea,false);
  data=G.waterGardenData(data,'Emma',b,t(b));assert.equal(data.emmaCount,2);assert.throws(()=>G.waterGardenData(data,'Emma',b,t(b)),/già annaffiato/);
 }
});
test('Our Garden: practice starts at zero and grows to level 12 after 121 local-only cares',()=>{
 assert.equal(G.gardenPracticeStats(0).level,1);assert.equal(G.gardenPracticeStats(0).emmaCount,0);
 assert.equal(G.gardenPracticeStats(3).level,1);assert.equal(G.gardenPracticeStats(3).progress,50);
 assert.equal(G.gardenPracticeStats(6).level,2);assert.equal(G.gardenPracticeStats(121).level,12);
 assert.equal(G.gardenPracticeStats(122).emmaCount,121);
 const root=path.join(__dirname,'..'),rules=fs.readFileSync(path.join(root,'firestore.rules'),'utf8'),home=fs.readFileSync(path.join(root,'js/emma-home-widgets.js'),'utf8');
 assert.match(home,/id==='garden'\?'emmaWidget_v2_garden'/);assert.match(rules,/emmaWidget_v1_garden\s*\{\s*allow read: if widgetCouple\(\);\s*allow write: if false/);
});

test('Our Garden: water jets converge on the soil, accelerate downwards and stop after pouring',()=>{
 const g={width:350,height:250,x:215,y:92,tx:175,ty:178,nozzle:4,fan:18};
 const first=G.gardenWaterPoint(g,0,0),mid=G.gardenWaterPoint(g,0,.5),last=G.gardenWaterPoint(g,0,1);
 assert.equal(first.x,g.x);assert.equal(last.x,g.tx);assert.equal(last.y,g.ty);
 assert.ok(mid.y-first.y<last.y-mid.y);assert.ok(mid.x<first.x&&mid.x>last.x);
 assert.equal(G.gardenWaterPoint(g,-4,1).x,g.tx-g.fan);
 let strokes=0;const ctx={clearRect(){strokes=0},beginPath(){},moveTo(){},lineTo(){},stroke(){strokes++},arc(){},fill(){}};
 G.drawGardenWater(ctx,g,0);assert.equal(strokes,0);
 G.drawGardenWater(ctx,g,1.1);assert.ok(strokes>30);
 G.drawGardenWater(ctx,g,2.4);assert.equal(strokes,0);
});

test('Our Garden: final three levels and limited reversible perspective',()=>{
 assert.deepEqual(G.GARDEN_UPGRADES.slice(-3).map(x=>x[1]).join('|'),'Chioma rigogliosa|Giardino in piena fioritura|Giardino interattivo');
 assert.equal(G.gardenPreviewStats(11).upgrades.at(-1)[1],'Giardino in piena fioritura');
 const look=G.gardenLook(5000,-5000,350,240);
 assert.equal(look.yaw,9);assert.equal(look.pitch,5);assert.equal(look.x,18);assert.equal(look.y,-12);
 const center=G.gardenLook(0,0,350,240);assert.equal(center.yaw,0);assert.equal(center.zoom,1);
});

test('Our Garden: exactly 6 through 16 cares per transition in real and preview modes',()=>{
 const starts=[0,6,13,21,30,40,51,63,76,90,105,121];
 assert.equal(G.GARDEN_MAX_CARES,121);
 for(let level=1;level<=11;level++){
  const start=starts[level-1],end=starts[level],cost=level+5;
  assert.equal(G.gardenPreviewStats(level).totalCares,start);
  for(let total=start;total<end;total++){
   const real=G.gardenStats({emmaCount:Math.floor(total/2),andreaCount:Math.ceil(total/2)});
   const practice=G.gardenPracticeStats(total);
   for(const g of [real,practice]){
    assert.equal(g.level,level);assert.equal(g.caresRequired,cost);
    assert.equal(g.caresInLevel,total-start);assert.equal(g.caresRemaining,end-total);
   }
  }
  assert.equal(G.gardenPracticeStats(end).level,level+1);
 }
 assert.equal(G.gardenStats({emmaCount:130,andreaCount:40}).level,12);
 assert.equal(G.gardenStats({emmaCount:130,andreaCount:40}).progress,100);
});
test('Our Garden: selected legacy decorations stay active and watering never resets them',()=>{
 const legacy={emmaCount:2,andreaCount:2,pot:'rose',decor:'butterflies',emmaAt:t(d0),andreaAt:t(d0)};
 const before=G.gardenStats(legacy,d1);assert.equal(before.level,1);
 assert.equal(before.pot,'rose');assert.equal(before.decor,'butterflies');
 const next=G.waterGardenData(legacy,'Emma',d1,t(d1));
 assert.equal(next.pot,'rose');assert.equal(next.decor,'butterflies');assert.equal(next.emmaCount,3);
 assert.throws(()=>G.decorateGardenData(next,'pot','rose',t(d1)),/sbloccare/);
});
