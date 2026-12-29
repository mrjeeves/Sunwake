// All timing, input and rewards here belong to the local pilot. The route
// keeps advancing on its own clock even when an invitation goes unanswered.
const rideModes=[
 ['Scenic','Cruise along the trail without games.'],
 ['Relaxed','Catch moths, open flowers, light lanterns and invite owlets along.'],
 ['Mixed','Practice at 30 m/s. Rotate every five wins or choose a game by the minimap.'],
 ['Challenge','Practice at 30 m/s with longer patterns and finer timing.']
];
let rideMode=clamp(floor(read('rideMode',2)),0,3);
const ridePlay=$('#ridePlay'),rideCue=$('#rideCue'),rideGauge=$('#rideGauge');
const rideKeys=Array.from(ridePlay.querySelectorAll('button'));
const trailGames={
 'sun-moth':['Sun moths',1,0,'When the ring turns gold, tap the moth or this card.','✦','#ffc150'],
 lantern:['Lamp lighter',1,0,'Hold to fill the lantern with light. It floats away when full.','▥','#ff9943'],
 bloom:['First bloom',1,0,'Tap once for each bud to open the blossom.','✿','#ff819c'],
 seal:['The postmark',2,0,'Stamp the letter as it passes through the gold band.','✉','#fb8759'],
 gust:['Crosswind',2,1,'Roll away from the gust. Choose the glowing arrow before it passes.','➤','#66e3e0'],
 post:['Mail sorting',2,1,'Follow the glowing thread. Tap the moon post on the left or the star post on the right to deliver each letter.','✉','#ffa963'],
 kite:['Kite string',2,0,'Hold to wind the string. Let go while the kite is in gold.','♦','#ff8793'],
 dew:['Dewdrop',3,0,'Hold for right, release for left. Stay in gold to fill the bar.','♦','#76e6ff'],
 rail:['Ribbon rail',3,1,'Nudge the star left or right. Stay in gold to fill the bar.','⌁','#91e6ba'],
 owlets:['Owlet parade',1,1,'Tap an owl as it lifts off the water or trees. Follow the gold ring to gather a special flock.','◉','#e9aaff'],
 bells:['Bell time',3,0,'Ring as each note reaches the gold band. Good strikes wake the bells.','♫','#ffc766'],
 stars:['Starfall',3,1,'Steer the crescent under a star, or tap the star or its spark in the landscape. Each catch sends light back into the world.','✦','#89bcff']
};
const rideBag=Object.keys(trailGames),rideRecent=[],rideKnown=new Set();
// Tips are a pilot preference. They don't spend a lesson or a practice round.
const hiddenRideTips=new Set(rideBag.filter(id=>read('rideTipHidden-'+id)));
function resetRideTips(){
 for(const id of hiddenRideTips)save('rideTipHidden-'+id,0);
 hiddenRideTips.clear();
}
// A set belongs to this pilot, independent of where a quest leg ends.
// A set rotates after five wins. Flying past a game costs nothing.
const rideRounds=5;
let rideSet=null;
function rideLevel(id=rideSet?.id){
 if(!id||rideMode<2)return 0;
 const rank=rideRank(id);
 return rank>=19?2:rank>=7?1:0;
}
function settleRound(m,won){
 if(!m.started||m.settled||rideSet?.id!==m.id)return;
 m.settled=true;
 if(!won){keepGame(m);return}
 finishGame(m);
 if(++rideSet.done===rideRounds)rideSet=null;
 saveRideBook();
}
// A previous one-time lesson counts as the first demonstration. Retain
// the counter in memory too when the embedding host disables storage.
const rideLessons=new Map();
function lessonsSeen(id){
 if(!rideLessons.has(id))rideLessons.set(id,clamp(read('trailLesson-'+id),0,2));
 return rideLessons.get(id);
}
let rideWins=read('rideWins'),rideCount=read('rideCount'),rideTaught=-5;
function trailKnown(id){
 if(!rideKnown.has(id)&&(lessonsSeen(id)||hiddenRideTips.has(id)))rideKnown.add(id);
 return rideKnown.has(id);
}
function gameOnTrail(v,r){
 if(rideBook.focus)return rideBook.focus;
 if(rideSet)return rideSet.id;
 const q=r.q,theme=q.site.kind;
 const local=q.parcel||q.site.town!=null?'post':q.kind==='wind'?'gust':
  ({horizon:'lantern',blossom:'bloom',star:'stars',bells:'bells',mill:'gust',squall:'kite',train:'rail'})[q.site.id]||
  ({hush:'dew',arches:'seal',garden:'bloom',clock:'bells',flock:'owlets'})[theme]||
  ['dew','bells','stars','lantern','kite','owlets','bloom','stars','post','gust'][v.region.id];
 const level=rideMode===2?rideWins<2?1:rideWins<6?2:3:rideMode;
 if(!rideCount&&rideMode!==3)return 'sun-moth';
 // Space out new lessons. Keep revisiting familiar games and add longer
 // unbroken stretches of scenery when a passenger stops responding.
 const pool=rideBag.filter(id=>trailGames[id][1]<=level);
 const last=rideRecent.at(-1);
 const known=pool.filter(trailKnown);
 const canTeach=known.length<2||rideCount-rideTaught>=(rideMode===3?2:rideCount<3?1:3)&&!r.misses;
 const fresh=pool.filter(id=>!rideKnown.has(id));
 let list=canTeach&&fresh.length?fresh:known.length?known:pool;
 const variety=list.filter(id=>!rideRecent.slice(-min(5,pool.length-1)).includes(id));
 if(variety.length)list=variety;
 else if(list.length>1)list=list.filter(id=>id!==last);
 const rand=random(57319*rideCount+v.region.id*61+round(r.next*29));
 if(list.includes(local)&&rand()<.65)return local;
 return list[floor(rand()*list.length)];
}
function prepareGame(id,seed,hard=rideMode===3,level=0){
 const rng=random(seed),side=()=>rng()<.5?-1:1;
 const dual=!!trailGames[id][2],shift=!dual&&level>0;
 const count=(hard?4:3)+Number(level>0);
 const seq=id==='post'?Array.from({length:count},side):null;
 if(seq&&seq.every(d=>d===seq[0]))seq[1]*=-1;
 const dir=side();
 // A switch follows a successful beat, never a timer stealing a held key.
 // Start in the familiar middle slot. The next cue always moves.
 const pattern=[0,dir];
 while(pattern.length<6){
  const prev=pattern.at(-1);
  pattern.push(prev===0?side():rng()<.56?-prev:0);
 }
 const goal=({bloom:4,post:hard?4+Number(level>0):2+level,owlets:count,bells:3,
  gust:1+level,stars:2+Number(level===2)})[id]??1+level;
 return {id,hard,level,round:(rideSet?.done||0)+1,shift,pattern,seq,dir,dual,t:0,n:0,p:0,
  value:id==='rail'?.5+.27*dir:id==='dew'?.12:0,held:0,contact:null,tried:false,
  step:-1,feedback:0,lane:0,lanes:[dir,-dir,0,dir,0,-dir],
  center:id==='seal'?.32+.36*rng():id==='kite'?.66:.5,
  width:(hard?.79:1)*(1-.06*level)*(id==='bells'?.18:id==='rail'||id==='dew'?.225:.155),
  goal};
}
function setRideMode(n){
 const r=g.bay?.threadFlight;
 if(r)keepGame(r.moth);
 if(n)rideBook.pace=n;
 if(n===1&&!rideBook.focus&&rideSet&&trailGames[rideSet.id][1]>1)rideSet=null;
 rideMode=n;save('rideMode',n);
 if(r){
  releaseRide(r.moth);
  r.moth=r.flock=r.guide=r.wishes=r.finale=r.twirl=r.prize=null;
  r.next=r.arc+18;r.misses=0;
  refreshRideGear(g.coast);
 }
 saveRideBook();
 hideRideGame();
}
function recordRide(m){
 if(m.started)return;
 m.started=true;
 if(!rideSet||rideSet.id!==m.id){
  rideSet={id:m.id,done:0};
  rideRecent.push(m.id);if(rideRecent.length>6)rideRecent.shift();
 }
 rideSet.tip=m;
 keepGame(m);
 save('rideCount',++rideCount);
}
function insideRide(m){return abs(m.value-m.center)<=m.width}
function releaseRide(m){
 if(!m)return;
 m.held=0;m.contact=null;
}
function hideRideGame(){
 hideRideBrief();
 hideRideControls();
}
function hideRideControls(){
 hideRideGhost();
 if(!ridePlay.hidden)ridePlay.hidden=true;
 if(!mothButton.hidden)mothButton.hidden=true;
}
function rideWin(v,e,r){
 const m=r.moth;
 if(!m||m.caught!=null)return;
 lightVerge(m);
 m.caught=e.age;r.misses=0;releaseRide(m);
 settleRound(m,true);
 const tier=trailGames[m.id][1],extra=++r.chain%3===0?2:0;
 const bonus=tier+extra+Number(!!m.earned);
 save('rideWins',++rideWins);
 v.log.spark+=bonus;g.score=v.log.spark;score();storeBay();
 const p=world.locate(m.beacon||m);
 const x=p.depth>0?clamp(p.x,48,w-48):w*.5,y=p.depth>0?clamp(p.y,80,h*.68):h*.38;
 r.prize={x,y:y-22,at:e.age,bonus,reveal:m.reveal};
 scatter(x,y,trailGames[m.id][5],quiet?4:16,u*.17);
 bell(4+min(3,r.chain-1));hideRideControls();
 if(m.finale){
  const points=[];
  for(const d of [-1,1])points.push(rideVerge(e,r,d,1.5,true));
  r.finale={points,id:m.id,count:m.finale,at:e.age};
 }
 canvas.focus({preventScroll:true});
}
function rideBeat(m){
 if(!m.demo){lightVerge(m);tone(5+(m.n%4),.058,.31)}
 m.feedback=.19;
}
function rideBump(m){
 if(!m.demo)m.errors=(m.errors||0)+1;
 if(!m.demo)tone(1,.045,.21,0,.78);
 m.feedback=-.26;
}
// Each side can welcome another bird once its last one has taken off.
// There is no required order, missed beat or penalty for tapping early.
function owlReady(m,d){return m.t>=(m.called?.[d]??-1)+.7}
function inviteOwl(m,d){
 const r=g.bay.threadFlight,bird=m.visitors?.[d];
 if(!owlReady(m,d)||!bird||!bird.pos)return false;
 (m.called??={})[d]=m.t;
 const flock=r.flock??={birds:[]};
 if(!m.n||!flock.birds.length){flock.birds.length=0;flock.side=d;flock.leave=null}
 flock.birds.push({d,from:bird.pos,perch:bird.p,size:bird.size,at:g.coast.age,tint:bird.tint});
 m.beacon=bird.pos;
 delete m.visitors[d];
 if(m.n+1===m.goal)chirp();
 return rideHit(m);
}
function rideHit(m){
 rideBeat(m);
 noteTrick(m);
 const done=++m.n===m.goal;
 if(!done){spaceRideBeat(m);keepGame(m)}
 return done;
}
function gamePress(m,d){
 const i=m.n;
 switch(m.id){
  case 'sun-moth':return rideHit(m);
  case 'bloom':return rideHit(m);
  case 'seal':
   if(!insideRide(m)||m.strike===m.step){rideBump(m);break}
   m.strike=m.step;return rideHit(m);
  case 'post':
   if(d!==m.seq[i]){rideBump(m);break}
   return rideHit(m);
  case 'gust':
   if(d!==m.dir){rideBump(m);break}
   if(rideHit(m))return true;
   m.dir=m.flight?.[m.n]??-m.dir;break;
  case 'owlets':return inviteOwl(m,d);
  case 'rail':
   // A short tap should work even between frames. A hold keeps steering.
   m.value=clamp(m.value+d*.103);break;
  case 'bells':
   if(!insideRide(m)||m.strike===m.step){rideBump(m);break}
   m.strike=m.step;return rideHit(m);
  case 'stars':
   m.lane=clamp(m.lane+d,-1,1);break;
 }
 return false;
}
function gameRelease(m){
 if(m.id!=='kite')return false;
 if(insideRide(m)){const done=rideHit(m);m.value=0;return done}
 m.value=0;
 rideBump(m);return false;
}
// Elapsed flying time drives the puzzles. A lesson or pause freezes
// everything from the swinging stamp to an owlet taking off.
function gameStep(m,dt){
 m.elapsed=(m.elapsed||0)+dt;
 if(m.rest>0)m.rest=max(0,m.rest-dt);
 dt*=m.tempo||1;
 m.t+=dt;
 m.feedback-=clamp(m.feedback,-dt,dt);
 const {id,held,t,hard}=m;
 if(m.sway&&(id==='rail'||id==='dew'||id==='bells'))m.center=.5+m.sway*sin(t*1.24+m.dir);
 if(id==='lantern'){
  if(!m.tried)return false;
  m.p=clamp(m.p+dt*(held?1.08:-.48)/(m.rank?m.goal:1),m.n/m.goal,(m.n+1)/m.goal);
  if(m.p<(m.n+1)/m.goal)return false;
  if(rideHit(m))return true;
  releaseRide(m);return false;
 }
 if(id==='seal'){
  const angle=t*(hard?3.8:2.58);
  m.value=.5-.49*cos(angle);m.step=floor(angle/PI);
 }
 if(id==='kite'&&held){
  m.value+=dt*(hard?.94:.68);
  if(m.value>1){m.value=0;rideBump(m)}
 }
 if(id==='dew'||id==='rail'){
  const gust=(.23*sin(2.3*t)+.13*cos(4.8*t))*(1+.16*m.level);
  const rate=id==='rail'?held*.57+m.dir*gust:held?.51:-.29;
  m.value=clamp(m.value+dt*rate*(hard?1.14:1));
  if(m.tried&&insideRide(m)){
   m.p+=dt/(m.duration||((hard?1.56:1.17)+.14*m.level));
   m.balanced=(m.balanced||0)+dt/(m.tempo||1);
   if(m.balanced>=1)m.trick=true;
  }else m.balanced=0;
  if(id==='dew'&&m.n+1<m.goal&&m.p>=(m.n+1)/m.goal){
   m.n++;rideBeat(m);if(m.shift)releaseRide(m);keepGame(m);
  }
  return m.p>=1;
 }
 if(id==='bells'){
  const f=t/(hard?.81:1.04);
  m.step=floor(f);m.value=f-m.step;
 }
 if(id==='stars'){
  const f=t/((hard?.94:1.32)-m.level*.055),tick=floor(f);
  m.net=quiet?m.lane:(m.net||0)+clamp(m.lane-(m.net||0),-11*dt,11*dt);
  m.value=f-tick;
  if(m.step>=0&&tick!==m.step){
   if(m.tried&&m.lane===starLane(m)){
    m.net=m.lane;m.value=1;
    if(rideHit(m))return true;
    m.value=f-tick;
   }else if(m.tried)rideBump(m);
  }
  m.step=tick;
 }
 return false;
}
function stepRideGame(v,e,r,dt){
 const m=r.moth;
 if(!m?.started||!mothReady(r)||!questRows.hidden||!chatButton.hidden)return;
 if(gameStep(m,dt))rideWin(v,e,r);
}
function rideInput(key,token,up=false,cancel=false){
 const v=g?.bay,r=v?.threadFlight,m=r?.moth;
 if(!m||!m.started)return false;
 // Absorb a last tap on the lit arrow while the prize pops, before Z/C
 // return to steering. A quick double tap must not knock us off the trail.
 if(m.caught!=null)return !up&&(m.shift||m.dual)&&g.coast.age-m.caught<.24;
 if(up&&m.contact===token){
  if(!cancel&&m.id==='lantern'&&m.p>m.n/m.goal+.001)m.errors=(m.errors||0)+1;
  releaseRide(m);
  if(!cancel&&!paused&&mothReady(r)&&!ridePlay.hidden&&gameRelease(m))rideWin(v,g.coast,r);
  return true;
 }
 if(up||mode!=='fly'||paused||!questRows.hidden||!chatButton.hidden||!mothReady(r)||
    (ridePlay.hidden&&mothButton.hidden))return false;
 const d=key==='z'?-1:key==='c'?1:0;
 if(!m.shift&&(m.dual?!d:key!=='f'))return false;
 if(m.rest>0)return true;
 m.tried=true;hideRideGhost();
 if(m.shift&&d!==m.pattern[m.n]){
  if(m.contact==null)rideBump(m);
  return true;
 }
 if(m.contact!=null){
  if(!m.shift||m.id==='lantern'||m.id==='kite'||m.id==='dew')return true;
  releaseRide(m);
 }
 m.contact=token;m.pressed=d;m.held=m.dual?d:2;
 const gust=m.id==='gust'&&d===m.dir;
 const done=gamePress(m,d);
 if(gust)r.twirl={start:g.coast.age,d};
 if(done)rideWin(v,g.coast,r);
 return true;
}
function ridePressButton(button,key){
 button.addEventListener('pointerdown',ev=>{
  if(ev.button!==0)return;
  const m=g.bay?.threadFlight?.moth;
  if(m&&button===mothButton)m.direct=true;
  if(!rideInput(key,ev.pointerId))return;
  ev.preventDefault();
  if(!button.hidden&&(!ridePlay.hidden||!mothButton.hidden))button.setPointerCapture(ev.pointerId);
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])
  button.addEventListener(type,ev=>rideInput(key,ev.pointerId,true,type!=='pointerup'));
 button.addEventListener('click',ev=>{
  if(!ev.detail&&rideInput(key,'click'))rideInput(key,'click',true);
 });
}
