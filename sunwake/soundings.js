// Whalesong Bay. North is +s (negative world Z). All the geography,
// discoveries, flight checks and paper chart use these same surveyed sites.
const inletIslands=[
 [1,14,-.38,'beacon'],[12.7,39,-.44],[ -21,33,.61],[41,28,-1.41,'balloon'],
 [-52,47,1.63,'pagoda'],[56,10,-.83,'flower'],[-28,86,.77,'spire'],[36,92,-.61],
 [-59,5,.15,'mushroom'],[-18,-27,1.62,'lily'],[32,-16,-.39],[65,83,-2.32,'orrery'],
 [-43,106,.56],[6,113,1.9,'ice'],[65,-29,-.67],[ -47,-34,1.2,'flower']
];
const inletSpans=[[16,75,-.09],[19,-37,-.3],[75,56,.13]];
const inletFalls=[[9,51,-.41,1],[-39,57,.49,-1],[-35,-9,.52,-1],[45,108,.1,1],[77,34,.09,1]];
const bayHome={x:17.33,s:0,y:2.72,heading:-.15};
const bayKey='sunwake-bay-1';
function islandSites(){
 const sites=[];
 function site(id,name,who,kind,hint,done,points){
  const site={id,name,who,kind,hint,done,points:[],index:sites.length};
  for(const [x,s,y,angle=0] of points)
   site.points.push({x,s,y,angle,site,index:site.points.length});
  sites.push(site);
 }
 site('pip','A little lost whale','pip','friend','Meet Pip in the shallows.','Pip swims beside you when you fly low over open water.',[[15,16,2.65]]);
 site('post','The balloon post','rabbit','mail','Pick up Clover’s letter. Bring it to the red post balloon.','A letter from the mainland!',[[30,18,4.9],[53,40,14]]);
 site('mill','Millpond dash','otter','race','Catch all five gold hoops in any order. Beat your own time.','Brook rings the mill bell!',[[27,27,4,.05],[29,39,5,.67],[40,43,6,1.51],[51,38,6,2.18],[55,27,5,3.01]]);
 site('spray','Amber Falls','seal','amber','Weave through three amber drops in the spray.','Pearl sealed your wings against the rain.',[[2,41,5],[-2,50,6],[-1,58,8.3]]);
 site('kites','Feathers in the wind','owl','feather','Catch the three loose feathers above the old castle.','Oona is free to fly again.',[[-18,76,15],[-31,83,19],[-39,94,21]]);
 site('moon','The moon pond','turtle','skim','Brush the water beneath three glowing shells.','Moss found the way to the reef.',[[-19,-8,1.1],[-6,-12,1.1],[6,-16,1.1]]);
 site('blossom','The last blossom','bee','bloom','Gather three pink blossoms for the sleeping grove.','Bee brought spring back to the grove.',[[-50,-24,5],[-37,-35,7],[-53,-43,6]]);
 site('squall','The sneezing cloud','cloud','wind','Spin the three pinwheels. Dodge the rosy gusts.','Nimbus takes a deep, quiet breath.',[[-45,36,8],[-56,28,9],[-64,40,11]]);
 site('bells','Starfall observatory','cat','chord','Play the three bells. Listen for Fig’s reply.','A song for the missing boats.',[[52,79,11],[61,73,10],[70,75,13]]);
 site('arch','Through the arches','puffin','arches','Fly under the centre of all three bridges.','Pebble knows every shortcut!',inletSpans.map(([x,s,a])=>[x,s,4,a]));
 site('sky','Wing to wing','kiri','flock','Match the gulls or skim above a swimming manta.','Kiri offers you a place in the flock.',[[20,29,15]]);
 site('star','The northern lights','moth','stars','Find the high stars circling the ice garden.','Luma woke the northern lights.',[[-10,103,23],[5,98,26],[20,108,24]]);
 site('home','Whalesong Cove','pip','home','Bring Pip back to Mama. Skim the water beside her.','Two voices sing across the bay.',[[-30,20,1.6]]);
 // Pip and the flock stay at the launch. The trial, the mail run
 // and the cove each have their own bay and a clear way in.
 const course=[[43,59],[51,80],[75,88],[91,72],[75,53]];
 for(const a of sites)for(const p of a.points){
  if(a.id==='pip'||a.id==='sky')continue;
  p.x=easting(p.x);p.s=northing(p.s);
  if(a.id==='post'){p.x=p.index?119:49;p.s=p.index?14:-6}
  if(a.id==='spray'&&!p.index)p.s+=6;
  if(a.id==='mill'){
   const i=p.index,[x,s]=course[i],b=course[(i+1)%5],c=course[(i+4)%5];
   Object.assign(p,{x,s,angle:atan2(b[0]-c[0],b[1]-c[1])});
  }
 }
 return sites;
}
// Version one saves used the smaller chart. Carry local offsets inside
// a town or at the dock. Other waypoints follow the enlarged watershed.
function expandJournal(v,id){
 if(v.chartScale===2)return v;
 const r=waters[id];
 const points=[v.position,v.landing,v.waypoint];
 for(const k of ['messages','savedPlaces'])if(Array.isArray(v[k]))points.push(...v[k]);
 for(const p of points){
  if(!p||p.id||!Number.isFinite(p.x)||!Number.isFinite(p.s))continue;
  const oldTown=r.towns.find(t=>hypot(p.x-(t.x+6)/2,p.s-(t.s+35)/2)<33);
  if(oldTown){
   p.x+=(oldTown.x-6)/2;p.s+=(oldTown.s-35)/2;
  }else if(hypot(p.x-15,p.s-12)>27){
   p.x=easting(p.x);p.s=northing(p.s);
  }
  if(p.name&&/^(Pin|Wilds) /.test(p.name))delete p.name;
 }
 v.chartScale=2;
 return v;
}
function bayJournal(id=region.id){
 try{
  const v=JSON.parse(localStorage.getItem(seaKey(id)));
  if(v&&v.found&&typeof v.found==='object'&&Number.isFinite(v.spark))return expandJournal(v,id);
 }catch{}
 return {found:{},spark:0,best:0,chartScale:2};
}
function storeBay(departing=false){
 const v=g?.bay,e=g?.coast;
 if(!v||!e||v.firstPost)return;
 v.log.phase=v.phase;
 v.log.skyHeld=v.skyHeld;
 syncQuest(v);
 const {x,s,y,heading}=e;
 if(edgeDistance(x,s)<-4)v.log.landing={x,s,y,heading};
 v.log.position=departing===true?(v.log.landing||v.region.dock):{x,s,y,heading};
 v.log.course=departing===true?null:v.course??null;
 v.log.waypoint=v.pin?.kind==='waypoint'?markerRef(v.pin):null;
 v.log.notes=e.stamps;v.log.race=v.race||null;v.log.pin=v.pin?.id||null;
 if(e.coach&&departing!==true)v.log.ride={seat:{...e.coach},clock:railClock,line:4};
 else delete v.log.ride;
 v.log.completed=v.sites.filter(a=>questDone(v,a)).length;
 v.log.ending=reunited(v);
 try{
  // A visiting pilot owns every personal change, but never moves their
  // saved plane, train seat or sky clock to a temporary rendezvous.
  const record=v.bookmark?{...v.log,...v.bookmark}:v.log;
  localStorage.setItem(seaKey(v.region.id),JSON.stringify(record));
  if(!v.bookmark&&localStorage.getItem(currentKey)!==String(v.region.id))localStorage.setItem(currentKey,v.region.id);
  if(departing!==true)roomFlight.drop?.remember(v);
  return true;
 }catch{return false}
}
const finishedSite=(v,site)=>v.log.found[site.id]===(1<<site.points.length)-1;
const siteCount=(v,site)=>site.points.filter(p=>v.log.found[site.id]&(1<<p.index)).length;
function bayLights(v){
 // Any combination of discoveries, games and rescues can bring Mama home.
 const visits=v.sites.filter(a=>questDone(v,a)).length-Number(helped(v));
 const stamps=(g.coast.stamps&63).toString(2).split('1').length-1;
 return min(3,max(0,visits+stamps));
}
function bayReady(v){return helped(v)&&bayLights(v)>=3}
function siteHint(v,site){
 if(site.way)return site.hint;
 if(site.folio!=null)return hasCard(v,site)?site.memory:site.hint+' Look for the gold envelope.';
 const meet=visitHint(v,site);
 if(meet){
  if(site.id==='express')return 'To '+seas[toNext(region.id)].short+'  ·  '+meet;
  if(site.town!=null)return region.towns[site.town].landmark+'  ·  '+meet;
  return meet;
 }
 if(site===v.host&&parcelRoute(v)?.to===site)return postHint(v,site);
 if(site===v.host&&inProgress(v,site))return errandHint(v,site);
 if(site.id==='express'){
  const stamps=waters.filter(r=>(r===region?v.log:bayJournal(r.id)).railStamp).length;
  return 'To '+seas[toNext(region.id)].short+'  ·  '+stamps+'/10 rail postmarks'+(v.log.ticket?'  ·  ✓ Ticket':'')+
   '\nRelease inside to ride. Use the door window to change cars. Fly out the opposite side for a ticket.';
 }
 if(site.roost!=null)return foundBird(v,site)?'Bird found  ·  '+birdCount(v)+' of 3 in '+region.short:site.hint;
 if(site.town!=null)return region.towns[site.town].landmark+' · '+(v.log.postmarks&1<<site.town?'✓ Postmark collected. ':'')+postHint(v,site);
 if(site===v.byId.home&&!bayReady(v)){
  if(!helped(v))return 'Meet '+crew[v.host.who][0]+' by the dock.';
  return 'Finish quests or visit landmarks to light the coast.  '+bayLights(v)+' / 3';
 }
 if(site.kind==='race'&&v.race)return 'Any order. The clock pauses outside the race area.';
 if(site.kind==='relay'&&v.log.found[site.id]===1)return 'Take the letter to the bright star on your map.';
 if(site.kind==='race'&&finishedSite(v,site))return 'Best time  '+v.log.best.toFixed(1)+'s. Visit a hoop to race again.';
 if(finishedSite(v,site))return site.kind==='chord'?'Fig answers every bell. Play your own song.':site.done;
 if(site.kind==='mail'&&v.log.found.post)return 'Take the letter to the striped balloon above the eastern shore.';
 if(site.kind==='garden')return skyClue(siteCount(v,site));
 if(site.kind==='chord')return 'Follow the chimes in order. Listen for the next higher bell.';
 if(site.kind==='friend')return errandHint(v,site);
 return site.hint;
}
function bayPoint(v,site){
 const meet=visitTarget(v,site);if(meet)return meet;
 if(site===v.host&&parcelRoute(v)?.to===site)return site.points[0];
 if(site===v.host&&inProgress(v,site))return v.firstLight;
 if(site.kind==='flock'){
  const p=flightPoint('ray',0,0,g.level.b,seaTime());
  return {...p,site,index:0};
 }
 const list=site.points.filter(p=>site.kind==='race'?!((v.race?.bits||0)&1<<p.index):!(v.log.found[site.id]&1<<p.index));
 if(site.kind==='mail'&&list[0]?.index===1)return pickupPose(list[0]);
 if(!list.length||site.kind==='chord'||site.kind==='garden'||site.kind==='mail'||site.kind==='relay')return list[0]||site.points[0];
 // Stay with the chosen light until a pickup changes the objective.
 // Free-order activities still accept every other remaining pickup.
 const lock=v.firefly;
 if(lock?.site===site&&lock.phase===phaseOf(v,site)&&
    lock.mask===(site.kind==='race'?v.race?.bits||0:v.log.found[site.id]||0)){
  const held=list.find(p=>p.index===lock.index);
  if(held)return held;
 }
 const e=g.coast,d=p=>hypot(p.x-e.x,p.s-e.s);
 return list.reduce((a,b)=>d(a)<d(b)?a:b);
}
function bayStart(returnToDock=false,id=lastSea(),pass=null,arrival=null,firstPost=null){
 if(world===undefined)openSky();
 const continuing=!g?.bay&&!pass&&!returnToDock;
 const phase=arrival?.phase??g?.bay?.phase;
 const held=arrival?arrival.skyHeld===true:g?.bay?.skyHeld;
 const recharge=g?.bay?g.coast?.recharge||0:0;
 if(g?.bay)storeBay(!!pass);
 if(!pass){controls.reset();listen();world.draw.prime()}
 g=fresh();useSea(id);
 const log=firstPost?{found:{},spark:0,chartScale:2,phase:182.75}:bayJournal(),story=legends[id];
 const v=g.bay={firstPost,log,region,story,pin:null,when:0,seen:{},bump:0,turn:0,grassTime:0,phase:phase??log.phase??region.phase};
 v.skyHeld=held??(log.skyHeld===true);
 const drop=roomFlight.drop;
 if(drop?.visiting)v.bookmark=drop.bookmark(log);
 const back=arrival?.back;
 const p=pass?{x:pass.x,s:pass.s,y:pass.y,heading:pass.heading}:back?back.position:returnToDock||v.bookmark?null:log.position;
 v.course=pass?pass.course:back?back.course??null:returnToDock||v.bookmark?null:log.course??null;
 v.start=arrival?.nursery?{...nurseryApproach(),heading:0}:firstPost?firstPost.start:p&&[p.x,p.s,p.y,p.heading].every(Number.isFinite)?p:region.dock;
 g.id='bay';g.level={b:region.book.index,hero:region.who,biome:region.book.day,name:region.name,night:0};
 g.blend=1;g.shimmer=0;
 g.score=log.spark;g.speed=0;g.N=seaDusk(v);g.fuel=1;g.back=0;g.charge=0;
 if(pass){v.approach=pass.from;v.pilot=pass.pilot}
 else setMode('fly');
 const e=prepareCoast();
 if(arrival?.nursery){
  // The window faces north. Start nose out, with space for the chase
  // camera to pass between the plane and the sill. Only the eye turns.
  if(!quiet)e.windowOrbit=1;
  e.soaring=true; // The cloud discovery is earned on the pilot's first climb.
 }
 else if(arrival){
  if(!back)Object.assign(e,joinAnchor(e,arrival.anchor,drop.seat));
  v.launched=true;
 }
 roomFlight.sync();
 e.recharge=recharge;
 if(recharge&&!pass)controls.paintSwoop(e);
 if(pass){
  // Carry through the turn, pitch and thumb or key inputs unchanged.
  const old=pass.flight;
  e.dodge=old.dodge;e.rollHeld=old.rollHeld;e.rollDelay=old.rollDelay;
  for(const key of ['age','speed','reverse','heldPitch','sideSpeed','push','dy','target','turn','lift','vertical','aimPitch','coach','yaw','bank','look','course','rush','burst','pace','slow','miles','stick','wake','attitude'])e[key]=old[key];
  e.previous={x:e.x,s:e.s};
  Object.assign(g,{N:pass.light,t:pass.age,roll:pass.roll,pitch:pass.pitch,slip:pass.slip,alt:pass.alt,speed:e.speed/depthUnits});
  flightTools();
 }
 v.sites=e.chart.sites;e.chart.update(e);
 const savedRide=back?railway.restoreRide(back.ride):continuing&&p&&railway.restoreRide(log.ride);
 if(savedRide){
  e.coach=savedRide.seat;if(!back)railClock=savedRide.clock;
  v.launched=true;railApproach(e,0);
 }else if(p&&!pass){
  const room=roomAt(e),rail=railApproach(e,0);
  const safe=rail?.corridor?rail.deck:room?.low&&room.inside?room.deck+.35:max(.49,e.chart.floorAt(e.x,e.s,e.y<9,true)+.23);
  if(e.y<safe)e.y=e.target=safe;
 }
 // Old seven-bridge stamps remain valid when a valley has fewer crossings.
 if(id&&log.found.arch)log.found.arch&=(1<<region.spans.length)-1;
 v.pages=wonderSites(region);
 v.bellPost=v.pages.find(a=>a.post);
 v.sights=scenicStops(region).concat(hiddenSights(region),v.pages);v.places=v.sites.concat(v.sights);
 v.byId=Object.fromEntries(v.places.map(a=>[a.id,a]));
 openShops(v,region);
 v.host=v.sites[0];v.rings=v.byId.mill.points;
 if(!id)moorWhales(v,e.chart);
 v.all=v.sites.flatMap(a=>a.points);
 v.race=log.race||null;v.pin=v.course!=null?null:log.waypoint?resolveMarker(v,log.waypoint):v.byId[log.pin]||null;
 syncWilds(e);restoreMarkers(v);buildQuests(v);
 // Mum sends the new pilot to Pip's actual meeting place. Pip gives
 // his own request in person, as usual. Replays never set a pin.
 if(arrival?.nursery&&!phaseOf(v,v.byId.pip)){
  v.quest=v.pin=v.byId.pip;
  resolveQuest(v);refreshQuestHud(v);
 }
 g.friend=helped(v);g.coat=v.sites.some(a=>a.kind==='amber'&&questDone(v,a));
 g.owl=!!log.owl||!id&&questDone(v,v.byId.kites);
 g.turtle=!!log.turtle||!id&&questDone(v,v.byId.moon);
 v.ready=!!bayReady(v);
 if(firstPost){v.launched=true;return}
 score();tip();if(!pass)unfreeze();updateLights(v);
 receivePost(v);
 const allMail=seas.every(r=>bayJournal(r.id).delivery);
 v.gilded=allMail&&goldWings();
 if(allMail&&v.letter){
  baySay('rabbit','All ten letters delivered! Gold wings unlocked.',4.8);
  [3,5,6,8,10,13].forEach((n,i)=>tone(n,.105,2.75,i*.22));
  g.joy=2;g.shimmer=1;
 }else if(v.letter)baySay(region.who,'✉  '+v.letter,3.3,v.host);
 else if(pass)baySay(region.who,region.name+' ahead',2.54);
 else if(arrival?.nursery)baySay('star','Tansy’s Window  ·  The old fig tree',4,v.byId.nursery);
 else if(!p&&!g.friend)baySay(region.who,story[0],4,v.host);
 else if(v.pin)baySay(patron(v,v.pin),siteHint(v,v.pin),3.5,v.pin);
 else if(v.ready&&!reunited(v))baySay(region.who,siteHint(v,v.byId.home),3.5,v.byId.home);
 else if(g.friend&&!v.ready)baySay(region.who,'Explore or help friends to light the coast.',3.5,beaconLead(v));
 else baySay('star',region.name,2.5);
 if(!pass)phrase((id*3)%5);storeBay();if(!pass)draw();
}
// Saves and the HUD keep their original units (degrees since noon).
// Only the sky advances at this rate. Trains, wind and quests use seconds.
const skyDaySeconds=3*60*60;
function advanceSky(phase,dt){return (phase+dt*(360/skyDaySeconds))%360}
function seaDusk(v){
 const light=.04+.92*ramp(-.22,.53,-cos(v.phase*TAU/360));
 return [3,5,7].includes(v.region.id)?.52+.46*light:light;
}
function updateLights(v){
 const n=bayLights(v),home=reunited(v);
 const label=home?'♥':'✦'.repeat(n)+'✧'.repeat(3-n);
 if(v.lights===label&&v.withPip===g.friend)return;
 const el=$('#lights');
 el.textContent=label;el.hidden=!g.friend&&!n;
 el.title=home?v.story[4]:n+' of 3 lights for '+crew[region.who][0];
 el.setAttribute('aria-label',el.title);
 if(!quiet&&v.lights&&v.lights!==label){
  el.animate?.([{transform:'scale(1.22)',color:'#fffcee'},{transform:'scale(1)'}],{duration:420});
  tone(6+n,.07,1.44,.2);
 }
 v.lights=label;v.withPip=g.friend;
}
function baySay(who,text,duration=3,destination=null){
 const v=g.bay;v.say={who,text,duration,at:g.coast.age};g.coast.pulse=0;
 if(destination)rememberCall(v,who,text,destination);
}
function bayPointActive(v,p){
 if(!availableToFly(v,p.site))return false;
 const a=p.site;
 if(a===v.byId.home&&!bayReady(v))return false;
 if(a.kind==='friend')return !helped(v);
 if(a.kind==='relay'&&p.index&&!v.log.found[a.id])return false;
 if(a.kind==='chord')return true;
 if(a.kind==='home'||a.kind==='flock'||a.kind==='arches')return false;
 if(a.kind==='mail'&&p.index===1&&!v.log.found.post)return false;
 if(a.kind==='race')return !((v.race?.bits||0)&1<<p.index)&&!(v.rematch>g.coast.age);
 return !(v.log.found[a.id]&1<<p.index);
}
function bayReward(v,p){
 if(!availableToFly(v,p.site))return false;
 const site=p.site,e=g.coast,bit=1<<p.index,log=v.log,kind=site.kind;
 let mask=log.found[site.id]||0;
 if(kind==='chord'){
  v.lastBell??={};const chime=site.id+'/'+p.index;
  // Hovering inside a bell is one visit, even if it lasts minutes.
  const samePass=e.age<(v.lastBell[chime]||0);
  v.lastBell[chime]=e.age+.42;
  if(samePass)return;
  if(!(mask&bit)&&p!==bayPoint(v,site)){
   notice(v,'next'+chime,'♪  Find bell '+(siteCount(v,site)+1)+' first',site);return;
  }
  if(mask&bit){
   bell(2+p.index*3);flyReceipt(v,'♪  Bell already rung');
   if(finishedSite(v,site))tone(7+p.index*3,.1,1.8,.48);
   return;
  }
 }
 if(kind==='race'){
  v.race??={bits:0,t:0};mask=v.race.bits;
  if(mask&bit)return;
  v.race.bits|=bit;
 }else if(mask&bit)return;
 const full=(1<<site.points.length)-1,done=(mask|bit)===full;
 if(kind!=='race'||!finishedSite(v,site))log.found[site.id]=mask|bit;
 g.score=++log.spark;g.joy=1;g.pass=1;score();
 const a=stage();scatter(a.x,a.y,kind==='skim'?'#91fff5':'#ffe68b',done?24:10,u*.29);
 const count=kind==='race'?v.race.bits.toString(2).split('1').length-1:siteCount(v,site);
 bell(kind==='chord'?2+p.index*3:count+2);
 let msg=done?'Bring the news back to '+giverName(v,site)+'.':site.name+'  ·  '+count+' / '+site.points.length;
 if(kind==='friend')msg='You found '+keepsakes[region.id][3]+'! Bring it back to '+giverName(v,site)+'.';
 if(kind==='garden'&&!done)msg=skyClue(count);
 if(kind==='relay'&&!done)msg='✉  Bring it to the bright star.';
 if(kind==='mail'&&!done)msg='✉  Fly up to the red balloon.';
 if(kind==='chord'&&done)[8,5,2,7].forEach((note,i)=>tone(note,.114,1.85,.76+i*.31));
 if(kind==='race')v.ringHit={p,at:e.age};
 flyReceipt(v,(kind==='mail'||kind==='relay')?(done?'✉  Delivered':'✉  Letter collected'):done?'✓  '+(site===v.host?keepsakes[region.id][3]:questName(v,site)):'✓  '+count+' / '+site.points.length+'   ·   +1');
 if(kind==='race'&&done){
  const lap=max(.1,v.race.t);log.best=log.best?min(log.best,lap):lap;
  msg='Five bells!  '+lap.toFixed(1)+'s  ·  Best '+log.best.toFixed(1)+'s';
  v.race=null;v.rematch=e.age+12;
 }
 if(done){
  phrase(kind==='chord'?4:2);
  if(v.pin===site&&v.quest!==site)v.pin=null;
 }
 v.seen[site.id]=true;
 // The tracker and pickup already show the count. Keep room for the next landmark.
 if(v.quest===site&&!done&&!['garden','relay','mail'].includes(kind)){
  v.say=null;rememberCall(v,site.who,msg,site);
 }else baySay(site.who,msg,kind==='friend'?2.6:done?3.6:2.1,site);
 storeBay();
}
// Pink thunderheads move across the water. Duck, climb or ride out the gust.
function puffPose(i,t){
 const [x,s,y,r]=region.clouds[i];
 return {x:x+r*sin(t*.62+i),s:s+2.6*cos(t*.74+i),y:max(y,localGround(region.id,x,s)+5)+1.6*sin(t*1.2+i)};
}
// Advect one weather field across coasts and the straits between them.
// The jittered cells have a clear margin, so the next front takes over
// only under clear skies. Pilots sharing a clock see the same weather.
function rainFront(q,p,r,t){
 const o=origins[r.id],span=580;
 const x=p.x+o.x-5.7*t,s=p.s+o.s-2.16*t;
 const i=round(x/span),j=round(s/span);
 const dx=x-i*span-86*(landHash(i,j)-.5),ds=s-j*span-86*(landHash(j+17,i)-.5);
 q.x=p.x-dx;q.z=ds-p.s;
 const phase=TAU*landHash(i-79,j+11)+t*.048;
 const distance=hypot(.84*dx,ds-.16*dx);
 const lee=ramp(7,34,hypot(p.x-r.dock.x,p.s-r.dock.s));
 const exposure=lee*ramp(121,61,p.y)*ramp(-1.04,.12,sin(phase));
 q.cover=ramp(200,42,distance)*exposure;
 q.rain=ramp(129,27,distance)*exposure;
 q.core=ramp(62,13,distance)*exposure;
 q.breaks=ramp(-.72,.89,sin(phase*2.64)+.32*sin(phase*5.29));
 return q;
}
function bayWeather(e,dt,room){
 const v=g.bay;
 v.bump=max(0,v.bump-dt);
 const d=hypot(e.x-region.gust.x,e.s-region.gust.s),gust=ramp(27,6,d);
 const force=gust*(finishedSite(v,v.byId.squall)?.18:.83)*sin(seaTime()*.76+.7);
 // Pinwheels and amber drops are permanent objectives. Only the moving
 // core of a shower slows an unprotected glider.
 const rain=rainFront(v.front??={},e,region,seaTime()).core;
 g.gale=rain*.83;g.wind=force;
 // Balconies and walls shelter the openings from wind and cloud bumps.
 const air=room?.low?ramp(1.6,8,room.edge):1;
 const airflow=e.coach?0:ramp(0,2.36,e.speed)*air;
 e.x+=force*dt*3.91*airflow/chartMetres;
 if(gust>.42&&!v.gust){v.gust=true;whistle(Math.sign(force)||1)}
 if(gust<.16)v.gust=false;
 if(airflow&&!v.bump)for(let i=0;i<region.clouds.length;i++){
  const p=puffPose(i,seaTime());
  if(hypot(p.x-e.x,p.s-e.s,p.y-e.y)>2.42)continue;
  v.puffHit=i;v.bump=2.46;v.turn=p.x>e.x?-1:1;
  whistle(v.turn);e.dy+=.7;baySay('cloud','Whoosh!  Bank around the pink clouds.',2.1);
  break;
 }
 if(v.bump>1.42)e.heading+=v.turn*dt*airflow*.33*sin((v.bump-1.42)/1.04*PI);
 g.N=mix(g.N,skyDarkness(v,e),1-exp(-dt*.72));
 return rain&&!g.coat?1-.32*rain:1;
}
function skyDarkness(v,e){
 const star=v.byId.star.points[0];
 const dusk=seaDusk(v);
 // The last star can be on the opposite side of the constellation.
 // Reveal its sky locally without changing the shared time of day.
 const lights=v.trailScene?.kind==='aurora'?1:ramp(65,21,hypot(e.x-star.x,e.s-star.s))*(finishedSite(v,v.byId.star)?.99:.43);
 return max(dusk,lights);
}
function bayStep(e,dt,previous){
 crossRim(e);
 if(pilotCrossing(e))return;
 const v=g.bay;
 const nearby=p=>hypot(p.x-e.x,p.s-e.s);
 fieldPost(v,e,previous);
 visitHollows(v,e,previous,dt);
 airContacts(v,e,previous);
 if(v.atPost!=null&&nearby(region.towns[v.atPost])>7)v.atPost=null;
 const parcel=parcelRoute(v);
 if(parcel?.to===v.host&&touched(e,previous,v.host.points[0],3.45))finishParcel(v,parcel);
 for(const [i,t] of region.towns.entries()){
  const dist=nearby(t);
  if(dist>109)continue;
  const marked=(v.log.postmarks||0)&1<<i;
  if(dist<5.32&&abs(e.y-t.ground-townScale*3.82)<4.65){
   if(v.atPost!==i){v.atPost=i;v.lastTown=t;townVisit(v,i,marked)}
  }else if(dist<3.5&&abs(e.y-t.ground-townScale*3.82)<9){
   notice(v,'lane'+i,'↓  Fly lower through the street',v.byId['town'+i]);
  }else if(layers.names&&dist<89&&v.lastTown!==t&&e.age-(v.townAt??-10)>5){
   v.lastTown=t;v.townAt=e.age;
   baySay(region.who,t.name+'  ·  '+t.landmark,2.58,v.byId['town'+i]);
  }
 }
 if((v.pin?.kind==='vista'&&v.pin.folio==null&&v.pin.town==null&&(v.pin.roost==null||foundBird(v,v.pin))||v.pin?.kind==='waypoint')&&nearby(v.pin.points[0])<6){
  const text=v.pin.kind==='vista'?v.pin.name:'You reached your marker.';
  v.pin=null;bell(5);baySay('star',text,1.88);storeBay();
 }
 v.localRace=availableToFly(v,v.byId.mill)&&v.rings.some(p=>nearby(p)<31);
 if(v.race&&v.localRace)v.race.t+=dt;
 const dx=e.x-previous.x,ds=e.s-previous.s,dy=e.y-previous.y;
 let near,range=Infinity;
 for(const p of v.all){
  const site=p.site,kind=site.kind;
  if(!availableToFly(v,site))continue;
  if(site===v.host){
   if(inProgress(v,site)&&touched(e,previous,v.firstLight,2.55))bayReward(v,p);
   continue;
  }
  if(kind==='flock'){
   if(e.alongside>=1.45&&!finishedSite(v,site))bayReward(v,p);
   continue;
  }
  const d=nearby(p);
  if(d>23)continue;
  if(site===v.byId.home&&!bayReady(v)){
   if(touched(e,previous,p,3.1))notice(v,'home',helped(v)?'Light 3 beacons first  ·  '+bayLights(v)+' / 3':'Meet '+crew[v.host.who][0]+' at the dock',helped(v)?beaconLead(v):v.host);
   continue;
  }
  if(kind==='home'){
   if(d<5.6&&e.y<6){
    if(finishedSite(v,site))notice(v,'mama','♥  Pip is home',site,true);
    else if(e.y<2.2)bayReward(v,p);
    else notice(v,'mama','↓  Skim the water by Mama',site);
   }
  }else if(kind==='arches'){
   const a=p.angle,q=(e.x-p.x)*sin(a)+(e.s-p.s)*cos(a);
   const old=q-dx*sin(a)-ds*cos(a);
   if(abs(q-old)>.00001&&old*q<=0&&d<9.5&&e.y<12){
    if(v.log.found[site.id]&1<<p.index)notice(v,site.id+p.index,'✓  Arch crossed',null,true);
    else if(d<7.8&&e.y<8.1)bayReward(v,p);
    else notice(v,site.id+p.index,'↓  Fly under the middle arch',site);
    continue;
   }
  }else{
   if(!bayPointActive(v,p))continue;
   const at=kind==='race'||kind==='friend'?p:pickupPose(p);
   let hit=touched(e,previous,at,kind==='friend'?5:kind==='mail'?3.9:2.67);
   if(kind==='skim'){
    hit=d<4.2&&e.y<2.24;
    if(!hit&&d<3.6&&e.y<5)notice(v,site.id+p.index,'↓  Skim below the shell',site);
   }else if(kind==='race'){
    if(!e.speed&&!e.heave&&!e.strafe&&!e.dodge)continue;
    // A grazing wing or a shallow, nearly parallel approach still counts.
    const sn=sin(p.angle),cs=cos(p.angle);
    const along=(p.x-previous.x)*sn+(p.s-previous.s)*cs;
    const travel=dx*sn+ds*cs;
    const f=abs(travel)>.00001?clamp(along/travel):1;
    const x=p.x-previous.x-dx*f,s=p.s-previous.s-ds*f,y=p.y-previous.y-dy*f;
    const radial=hypot(x*cs-s*sn,y);
    hit=abs(along-travel*f)<.64&&radial<2.64||touched(e,previous,p,1.68);
    if(!hit&&radial<3.8&&along*(along-travel)<=0)notice(v,'rim','Aim for the gold hoop',site);
   }
   if(signatureHit(v,p,e,hit,d,previous)){bayReward(v,p);continue}
  }
  const distance=hypot(d,p.y-e.y);
  if(distance<range&&(p.s-e.s)*cos(e.heading)+(p.x-e.x)*sin(e.heading)>0){
   near=p;range=distance;
  }
 }
 updateLights(v);
 if(!v.say||e.age-v.say.at>v.say.duration){
  if(v.handoff&&!v.beat&&!hasPrize(v,e)&&(!v.reunion||e.age-v.reunion>3.6)){
   v.handoff=false;v.explain=false;
   if(!v.quest)baySay(region.who,'Every quest in '+region.short+' is complete!',3.4);
   else if(localGuide(v)===questTarget(v))baySay(patron(v,v.quest),'Next · '+questHint(v,v.quest),3.4,questTarget(v));
  }else if(!v.ready&&bayReady(v)){
   v.ready=true;v.explain=false;whaleCall();
   const goal=v.byId.home;
   const news=v.quest!==goal?goal.name+' is open!':siteHint(v,goal);
   baySay(region.who,news,3.4,goal);
  }else if(v.explain){
   v.explain=false;baySay(region.who,'Explore or help friends to light 3 beacons.',3.75,beaconLead(v));
  }else if(near&&range<17&&!finishedSite(v,near.site)&&!v.seen[near.site.id]&&(!v.say||e.age-v.say.at>v.say.duration+1.1)){
   v.seen[near.site.id]=true;
   baySay(near.site.who,siteHint(v,near.site),3.25,near.site);
  }
 }
 if(v.log.notes!==e.stamps||v.when<e.age){
  v.log.notes=e.stamps;v.when=e.age+2.5;storeBay();
 }
}
