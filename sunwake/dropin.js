// Birds, waves, cloud motion and their map symbols use one shared clock.
// Input, local animations and personal quest timers keep their own time.
function seaTime(){return g?.bay&&roomFlight.drop?roomFlight.drop.weather():time}

// Only AMS chooses seats, links and authority. Keep a private return point
// for the pilot, separate from solo progress. Never store a room code,
// another pilot's pose, the roster or a transport credential in the game.
function dropInFlight(api,peers,refresh,pose,receivePose,now){
 const linked=new Set(),requests=new Map(),waves=new Map();
 const number=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 const validId=s=>typeof s==='string'&&s.length>0&&s.length<=180;
 const owner=()=>room&&room.me===room.host;
 let room=null,latest=null,visit=null,joined=false,revision=0;
 let nextOffer=0,nextAsk=0,attempt=0,waiting=false,lastReceive=0,zone=-1;
 let windShift=0,signal=null,serial=0,lastError=-Infinity,nextWave=0;
 const weather=()=>time+windShift;
 const returnKey='sunwake-crew-return-1';
 let returning=null;
 function remember(v){
  if(!room||!joined)return;
  const {position,course,ride}=v.log;
  localStorage.setItem(returnKey,JSON.stringify({
   id:room.id,at:Date.now(),sea:v.region.id,position,course,ride,
   phase:v.phase,skyHeld:v.skyHeld,rail:railClock,wind:weather(),
   visiting:!!visit,flying:visit?.flying??true,soloRail:visit?.rail
  }));
 }
 function returnPoint(id){
  try{
   const p=JSON.parse(localStorage.getItem(returnKey));
   if(!p||p.id!==id||!number(Date.now()-p.at,-60000,3600000))return null;
   const {x,s,y,heading}=p.position;
   if(!Number.isFinite(heading)||!validFrame({...p,anchor:[x,s,y,atan2(sin(heading),cos(heading))]}))return null;
   p.position={x,s,y,heading};
   if(!count(p.course)||p.course>=seas.length)p.course=null;
   return p;
  }catch{return null}
 }
 // A visit can earn local stamps, deliveries and seals in any sea. Keep
 // each chart's navigation bookmark and the solo landing sea untouched.
 function bookmark(log){
  const {position,landing,phase,skyHeld,ride,course,waypoint,pin}=log;
  return {position,landing,phase,skyHeld,ride,course,waypoint,pin};
 }
 function closeMaps(){
  if(inTransit){
   inTransit=null;$('#traveller').hidden=true;windMap.classList.remove('travelling');
  }
  for(const d of [windMap,bayDialog,teaWindow])if(d.open)d.close();
  teaVisit=null;
 }
 function arrive(s,back=null){
  firstDelivery.dismiss();
  if(g.bay)storeBay();
  visit={sea:lastSea(),flying:back?.flying??!!g.bay,rail:number(back?.soloRail,-86400,1e9)?back.soloRail:railClock};
  closeMaps();
  // bayStart saves an outgoing bay. It has already been checkpointed
  // above, before the visit. Do not carry its route into the new chart.
  g=fresh();
  railClock=s.rail;
  bayStart(true,back?.sea??s.sea,null,back?{...s,back}:s);
  baySay('star','Flying together  ·  '+region.short,2.6);
 }
 function leave(){
  if(visit)storeBay();
  returning=null;
  try{localStorage.removeItem(returnKey)}catch{}
  const saved=visit;
  visit=room=signal=latest=null;joined=waiting=false;
  windShift=revision=serial=nextWave=nextOffer=0;zone=-1;
  linked.clear();waves.clear();requests.clear();peers.clear();
  if(saved){
   closeMaps();g=fresh();railClock=saved.rail;
   if(saved.flying)bayStart(false,saved.sea);
   else home();
  }
  refresh(true);
 }
 function error(){
  if(!room||now()-lastError<12)return;
  lastError=now();
  if(g.bay&&waiting)flyReceipt(g.bay,'Catching up with your crew…',false);
 }
 function packet(k,body){
  return {sw:2,k,room:room.id,epoch:room.epoch,...body};
 }
 function send(k,body,to){
  if(!room||!linked.size||(to&&!linked.has(to)))return;
  try{
   const msg=packet(k,body);
   if(to)api.sendTo(to,msg);else api.send(msg);
  }catch{error()}
 }
 function request(){
  if(!waiting||!linked.has(room.host)||attempt>=5||now()<nextAsk)return;
  nextAsk=now()+.5*2**attempt++;
  send('get',{rev:revision},room.host);
 }
 function catchUp(){
  if(!room||owner())return;
  waiting=true;attempt=nextAsk=0;request();
 }
 function lights(){
  if(signal&&signal.until>now())return signal;
  return null;
 }
 function lightState(){
  const t=lights();
  return t?{n:t.n,by:t.by,lit:t.lit,left:Math.ceil((t.until-now())*1000)}:null;
 }
 function snapshot(to){
  if(!owner()||!linked.size||!g.bay||!g.coast)return;
  const e=g.coast;
  zone=region.id;
  // Every heartbeat is also a keyframe. A lost offer, a private reply
  // to someone else or a suspended tab never requires a chain of deltas.
  const frame={rev:++revision,sea:zone,anchor:[e.x,e.s,e.y,atan2(sin(e.heading),cos(e.heading))],
   phase:g.bay.phase,skyHeld:g.bay.skyHeld,rail:railClock,wind:weather(),light:lightState()};
  latest=frame;
  send('world',frame,to);
 }
 function validLight(t){
  return t===null||!!t&&count(t.n)&&validId(t.by)&&typeof t.lit==='boolean'&&number(t.left,0,12000);
 }
 function validFrame(d){
  const a=d.anchor;
  if(!count(d.sea)||d.sea>=seas.length||!Array.isArray(a)||a.length!==4||
     !number(a[0],-12000,12000)||!number(a[1],-12000,12000)||
     !number(a[2],0,83)||!number(a[3],-PI,PI)||!number(d.phase,0,360)||
     (d.skyHeld!==undefined&&typeof d.skyHeld!=='boolean')||
     !number(d.rail,-86400,1e9)||!number(d.wind,0,1e9))return false;
  const p=surveyPosition({x:a[0],s:a[1]},d.sea);
  return abs(p.x)<=12000&&abs(p.s)<=12000;
 }
 function applyLight(t){
  const old=lights();
  signal=t?{n:t.n,by:t.by,lit:t.lit,until:now()+t.left*.001}:null;
  if(!t)return;
  serial=max(serial,t.n);
  if(t.lit&&(!old||old.n!==t.n)&&g.bay&&!paused){
   g.shimmer=max(g.shimmer,1.45);bell(8);
  }
 }
 function wave(from,n){
  if(!count(n)||n<1||n<=(waves.get(from)||0))return;
  waves.set(from,n);
  const prev=lights();
  if(prev&&(prev.by===from||prev.lit))return;
  // A second pilot answers the call. Everyone sees a shower of lights,
  // including pilots who arrive in the middle. No personal reward packet.
  applyLight({n:++serial,by:from,lit:!!prev,left:prev?8000:12000});
  send('light',{rev:++revision,light:lightState()});
 }
 function message({from,data:d}){
  if(!linked.has(from)||d?.sw!==2||d.room!==room.id||d.epoch!==room.epoch)return;
  if(d.k==='fly'){receivePose({from,data:d.pose});return}
  if(!count(d.rev))return;
  if(owner()){
   if(d.k==='get'&&now()>=(requests.get(from)||0)){
    requests.set(from,now()+.4);snapshot(from);
   }else if(d.k==='wave')wave(from,d.rev);
   return;
  }
  if(from!==room.host||d.rev<=revision||!validLight(d.light))return;
  if(d.k==='light'){
   if(!joined||d.rev!==revision+1){if(!waiting)catchUp();return}
   revision=d.rev;applyLight(d.light);
   latest={...latest,rev:revision,light:d.light};
   return;
  }
  if(d.k!=='world'||!validFrame(d)||!world)return;
  lastReceive=now();waiting=false;
  const first=!joined;
  // Copy only the wire schema. There is no path from a packet into a
  // journal, a quest decision or a local reward calculation.
  const {rev,sea,anchor,phase,skyHeld=false,rail,wind,light}=d;
  latest={rev,sea,anchor,phase,skyHeld,rail,wind,light};revision=rev;
  if(first){
   arrive(latest,returning);returning=null;joined=true;
  }
  if(g.bay){
   g.bay.phase=phase;g.bay.skyHeld=skyHeld;
   if(first)g.N=seaDusk(g.bay);
   if(abs(railClock-rail)>.08)railClock=rail;
   if(first||abs(weather()-wind)>.08)windShift=wind-time;
  }
  applyLight(light);
  if(first){storeBay();pose();refresh()}
 }
 function session(s){
  if(s?.phase==='solo'&&s.id===null){if(room)leave();return}
  if(!s||![s.id,s.me,s.host].every(validId)||!count(s.epoch)||
     !['waiting','live','reconnecting'].includes(s.phase)||!Array.isArray(s.players)||
     s.players.length>6||!s.players.every(p=>validId(p?.id)&&typeof p.connected==='boolean'))return;
  const roster=new Set(s.players.map(p=>p.id));
  if(roster.size!==s.players.length||!roster.has(s.me)||!roster.has(s.host))return;
  if(room&&(s.id!==room.id||s.me!==room.me))leave();
  if(room&&(s.epoch<room.epoch||s.epoch===room.epoch&&s.host!==room.host))return;
  const fresh=!room,change=fresh||s.epoch!==room.epoch;
  const before=new Set(linked);
  room={id:s.id,me:s.me,host:s.host,epoch:s.epoch,phase:s.phase,seat:[...roster].sort().indexOf(s.me)};
  if(fresh)returning=returnPoint(s.id);
  linked.clear();
  for(const p of s.players)if(p.id!==s.me&&p.connected)linked.add(p.id);
  for(const id of peers.keys())if(!linked.has(id))peers.delete(id);
  for(const map of [requests,waves])for(const id of map.keys())if(!roster.has(id))map.delete(id);
  if(change){
   requests.clear();waves.clear();waiting=false;
   // A reloaded host in the same epoch must overtake its old stream.
   revision=owner()?Date.now()*10:0;
   if(owner()){
    joined=true;
    // A guest who inherited the room can move as host. Their original
    // solo landing is still theirs when they eventually leave.
    if(returning&&world&&!g.bay&&mode==='home'){
     windShift=returning.wind-time;
     if(returning.visiting)arrive(returning,returning);
     else {railClock=returning.rail;bayStart()}
    }
    returning=null;
    if(latest&&g.bay&&lastReceive&&now()-lastReceive<3){
     g.bay.skyHeld=latest.skyHeld;
     g.bay.phase=latest.skyHeld?latest.phase:advanceSky(latest.phase,now()-lastReceive);
    }
   }
  }
  refresh(fresh);
  const newcomers=[...linked].filter(id=>change||!before.has(id));
  if(owner()){
   if(newcomers.length&&world&&!g.bay&&mode==='home'){closeMaps();bayStart()}
   for(const id of newcomers)snapshot(id);
   if(change)nextOffer=now()+2;
  }else if(change||!before.has(s.host)&&linked.has(s.host))catchUp();
  if(joined&&newcomers.length)pose();
 }
 function poll(){
  if(!room||!linked.size)return;
  if(owner()){
   if(now()>=nextOffer||g.bay&&zone!==region.id){nextOffer=now()+2;snapshot()}
  }else if(!waiting&&now()-lastReceive>6)catchUp();
  else if(waiting)request();
  if(paused&&joined)pose();
 }
 return {session,message,poll,error,bookmark,weather,lights,remember,
  publishTime(){snapshot()},
  get current(){return room},get seat(){return room.seat},get visiting(){return !!visit},get ready(){return joined&&linked.size>0},
  broadcast(data){send('fly',{pose:data})},
  wave(){
   if(!joined||!linked.size||now()<nextWave)return;
   nextWave=now()+1;
   const n=Date.now();
   if(owner())wave(room.me,n);else send('wave',{rev:n},room.host);
  }};
}
