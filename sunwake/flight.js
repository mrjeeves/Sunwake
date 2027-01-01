const panel=$('#panel'),body=document.body;
const now=new Date(),seed=now.getFullYear()*10000+(now.getMonth()+1)*100+now.getDate();
let best=read('best',0),mode='home',paused=false;
let g,time=0,prev=0,lastAir=0,frame,resizeToken;
const controls=createControls();
let world;
// Delay context creation until the postcard has had a chance to paint.
// An early room replay can also request the same renderer before that frame.
function openSky(){
 if(world!==undefined)return;
 try{world=makeWorld()}catch(err){world=null;console.warn('WebGL unavailable',err)}
 sizeSky();
 updateBest();setMode('home');
 daybreak.advance(.25,'Raising the islands…');
}
let heightPref=read('height',0);
const journalKey='sunwake-journey-v1';
const birdKey='sunwake-act-two-v1';
function readJournal(key=journalKey){
 try{
  const p=JSON.parse(localStorage.getItem(key));
  if(p&&Object.hasOwn(chapters,p.id)&&p.id!=='free'&&['x','alt','score','stars','dust','perfect'].every(k=>Number.isFinite(p[k])))return p;
 }catch{}
 return null;
}
let checkpoint=readJournal();
// Only a verified AMS takeover bypasses the title. Room replay can win
// the race with the first frame and must never start a second flight.
let takingControl=window.ams?.launchReason==='handoff';
function continueTransfer(){
 if(!takingControl)return;
 takingControl=false;
 if(mode!=='home'||g.bay||roomFlight.drop?.current)return;
 let target;
 try{target=localStorage.getItem('sunwake-handoff')}catch{return}
 if(target==='room'||target==='home')return;
 if(target==='act1'||target==='act2'){
  const p=target==='act1'?checkpoint:readJournal(birdKey);
  if(p)start(p);
 }else if(world){
  const p=bayJournal(lastSea()).position;
  if(p&&[p.x,p.s,p.y,p.heading].every(Number.isFinite))bayStart();
 }
}
function writeJournal(){
 try{localStorage.setItem(journalKey,JSON.stringify(checkpoint))}catch{}
}
function mark(){
 const {id,part,x,alt,score,stars,dust,perfect,owl,turtle,coat,road}=g;
 g.retry=snapshot(id,part);
 if(g.replay||id==='free')return;
 if(g.migration){
  g.retry.migration=true;
  try{localStorage.setItem(birdKey,JSON.stringify(g.retry))}catch{}
  return;
 }
 checkpoint=g.retry;writeJournal();
}
function fresh(){
 // A crossing carries the plane's pose into a new zone and draws it
 // immediately, before bayWeather gets its first simulation step.
 return {id:'harbor',x:0,aim:0,alt:.29,lift:.29,pitch:0,roll:0,dist:0,t:0,road:0,speed:0,N:0,
  lives:3,score:0,perfect:0,chain:0,dust:0,stars:0,friend:false,owl:false,turtle:false,coat:false,
  pass:0,hurt:0,visit:0,particles:[],tipUntil:0,msg:'',greeting:-5,drift:0,wind:0,gale:0,breeze:0,
  scene:'',charge:0,boost:0,slip:0,joy:0,sky:0,scarf:0,turn:0,flash:0};
}
g=fresh();
function canSteer(){return mode==='fly'||mode==='landing'}
function inScene(){return mode==='meet'||mode==='story'}
function homeAmount(){return mode==='home'?1:g.launch?1-ramp(0,quiet?.34:1.5,g.t):0}
function meeting(){return mode==='meet'?ramp(0,1.44,g.visit)*ramp(5.92,4.36,g.visit):0}
const flightY=alt=>h*(.735-.19*alt);
function stage(){
 if(offCourse())return coastCamera(roamStage());
 const home=homeAmount(),zoom=meeting();
 const horizon=h*mix(mix(.375+.052*g.alt,.465,zoom),.53,home);
 const sx=min(.121*h,.106*w);
 const cam=g.x*.62*sx,roll=g.roll*(quiet?.39:1);
 const bob=quiet?0:sin(2.47*time)*.007*u;
 const x=w/2+mix(g.x*sx*.38-home*u*.075,-u*.15,zoom);
 const y=mix(mix(flightY(g.alt),h*(w/h>1.5?.589:.613),home),h*.638,zoom)+bob;
 const s=mix(sx*.87,u*.139,home)+u*.055*zoom;
 const a={home,zoom,horizon,sx,cam,x,y,s,bank:roll+home*.258+zoom*.18+(quiet?0:cos(time*1.52)*.032)};
 const view=coastCamera(viewFrame(a));
 return mode==='home'&&!teaVisit?titleFlight(view):view;
}
function littleHeart(x,y,r){
 place(x,y,r);
 shape('M0 1C-2.6 -.79 -.64 -1.55 0 -.46C.64 -1.55 2.6 -.79 0 1Z','#ff8695','#fff3ce',.07);c.restore();
}
function draw(){
 if(world===undefined)openSky();
 const coast=prepareCoast(),away=offCourse();
 const a=stage();
 if(g.bay?.firstPost){firstDelivery.draw(a);return}
 if(g.bay){bayDraw(a,coast);if(daybreak.active)daybreak.finish();return}
 if(world){
  c.clearRect(0,0,w,h);
 }else{
  landscape(a,g.N,time,g.road);
  if(mode==='fly')dance(a,(who,x,y,s,bank)=>animal(who,x,y,s,time,0,bank));
 }
 if(mode!=='home'&&!away)biome(a);
 if(mode==='fly'||mode==='over')drawRoute(a);
 if(mode==='story'||mode==='won'&&g.scene)drawScene(a);
 else{
  if(mode==='landing')g.level.b?drawHandoff(a):drawLanding(a);
  if(g.alt<.2&&!a.home&&mode!=='meet')wake(a);
  if(!away&&(g.friend||mode==='meet')&&!(mode==='landing'&&g.level.b))drawFriend(a);
  else if(g.id==='free'&&!world)companions(a);
  if(!world)planeArt(a.x,a.y,a.s,a.bank,a.home);
 }
 if(mode==='fly'&&!away&&(g.level.pearl||g.savedPearl&&g.id==='rise'&&g.part===0))towPearl(a);
 if(world)world.draw(a);
 if(mode!=='home'){slipstream(a);if(!away)birdHUD(a);effects(a);if(!away){flightOverlay(a);storyArt(a)}}
 rect(0,h*.78,w,h*.22,linear(0,h*.78,0,h,'#10083200','#0f093c59'));
 if(coast){coastEffects(coast,a);coastCompass(coast);if(away)coastBearing(a)}
 drawWisp();
 if(daybreak.active)daybreak.finish();
}
function planeArt(x,y,s,bank,home=0,coat=g.coat){
 wingTrail(x,y,s,bank,time,g.roll,home,g.N);
 place(x,y,1,1,bank);
 c.scale(1,1+g.pitch*.18);
 plane(0,0,s,0,time,g.friend||g.id==='free'||(mode==='meet'&&g.visit>3.05),home);
 if(coat){
  c.scale(s,s);
  const q=sin(time*2.5);
  const shine=linear(-1,0,1,0,'#60efef70',[.35+.3*q,'#7fd6ff58'],[.5+.3*q,'#fcffffaa'],[.66+.3*q,'#cea8ff65'],'#9affff5b');
  shape('M0 -.68L-1 .12L-.33 .28L-.116 .17L0 .48L.116 .17L.33 .28L1 .12Z',shine,'#c9ffff',.022);
  star(q*.63,-.16+.22*abs(q),.071,'#ffffff');
 }
 c.restore();
}
function sizeSky(){
 if(world)world.resize();else{buildLandscape();buildClouds()}
}
function resize(){
 resizeView();
 if(world===undefined)return;
 sizeSky();
 if(!daybreak.active)draw();
}
function tick(ts){
 if(daybreak.active){
  // The first RAF runs before the browser's first paint. Give that
  // frame to the seal before requesting the graphics context.
  if(world===undefined){
   frame=requestAnimationFrame(t=>{openSky();tick(t)});return;
  }
  continueTransfer();
  if(daybreak.preparing()){
   frame=requestAnimationFrame(tick);return;
  }
 }
 // Cap the flight integration step without slowing the sky on lower frame rates.
 const elapsed=prev?max(0,(ts-prev)*.001):0,dt=min(elapsed,.05);prev=ts;
 if(mode==='fly')world?.draw.pace?.(elapsed);
 time+=dt;
 if(g.bay?.firstPost)firstDelivery.step(dt);
 else if(mode!=='home')step(dt,elapsed);
 if(!firstDelivery.open||firstDelivery.flying)draw();
 if(bayDialog.open||windMap.open)liveChart(ts);
 if(!paused)frame=requestAnimationFrame(tick);
}
function project(a,obj){
 return gateProjection(a,obj);
}
function nextItem(){return g.path?.line[g.idx]}
// Keep future gold rings out of a hazard or current. The next cue should
// never invite the player to fly through the dangerous half of the sky.
function visibleRouteEnd(){
 const path=g.path.line;
 let i=g.idx;
 if(offCourse()&&!freeGate(path[i]))return i;
 while(i<min(path.length,g.idx+6)&&!encounter(path[i]))i++;
 return i;
}
function gateLight(q,active){
 const {x,y,r}=q;
 if(!world){
  if(active)hoop(x,y,r,time,true,g.N);
  else{
   c.save();
   c.lineCap='round';
   for(let j=0;j<8;j++){
    const t=TAU*j/8;
    c.beginPath();c.arc(x,y,r,t-.21,t+.21);stroke('#ffde83',max(1.5,r*.11));
   }
   c.restore();
  }
 }else if(active){
  // The rim is a 3D mesh. A second screen-space circle peels away
  // from that mesh on bends, so only light the centre here.
  glow(x,y,r*.4,'#ffdd667b');
  star(x,y,clamp(r*.113,3,10),'#fff6b3',quiet?0:time*.42);
 }
}
function drawRoute(a){
 const path=g.path.line;
 const end=visibleRouteEnd();
 let prior;
 for(let i=end-1;i>=g.idx;i--){
  const item=target(path[i],g.t),z=item.z-g.dist;
  if(z>107||encounter(item))continue;
  if(item.kind==='fork'){
   if(i===g.idx&&!offCourse())drawFork(a,item);
   continue;
  }
  const q=project(a,item),{x,y,r}=q;
  if(offCourse()&&(q.depth< -a.path.D+2.3||q.depth>76))continue;
  if(item.kind!=='twin'&&(x< -r||x>w+r))continue;
  const active=i===g.idx;
  const fade=ramp(97,32,z)*(offCourse()?1:ramp(.1,g.launch?1.28:.72,g.t));
  alpha(fade*(active?1:.52));
  if(item.kind==='star'){
   if(prior)for(let j=1;j<6;j++)circle(mix(x,prior.x,j/6),mix(y,prior.y,j/6),max(1,r*.024),'#affff4');
   prior=q;glow(x,y,r*.76,'#71fff2b0');
   star(x,y,r*.44,'#61dedf',.08,.52,5);star(x,y,r*.36,'#fffed7',.08,.5,5);
   star(x-r*.3,y-r*.27,r*.092,'#fff9a4');
  }else{
   gateLight(q,active);
   if(item.kind==='twin'){
    const twin=project(a,{...item,x:-item.x});
    gateLight(twin,active);
    if(active){
     // Two doors to one point. Link only the open pair.
     const L=x<twin.x?q:twin,R=L===q?twin:q;
     const from=L.x+L.r*1.06,to=R.x-R.r*1.06;
     if(to>from+9){
      const size=clamp(r*.066,1.7,4);
      for(let j=1;j<6;j++){
       const k=j/6;
       circle(mix(from,to,k),mix(L.y,R.y,k)-sin(PI*k)*u*.015,size*.74,'#fff6c0','#74322f77',1);
      }
     }
    }
   }
   if(item.kind==='spark')star(x,y,r*.459,'#ffde66',time*.71,.48,5);
   else if(!['ring','twin','swoop'].includes(item.kind))token(item.kind,x,y,r,item.wind);
  }
  alpha(1);
  if(!offCourse()&&active&&!['star','twin'].includes(item.kind)&&z<38){
   const dx=x-a.x,dy=y-a.y,d=hypot(dx,dy);
   if(d>a.s*1.24+r){
    alpha(fade*ramp(a.s*1.24+r,a.s*1.85+r,d)*.84);
    place(a.x,a.y,1,1,atan2(dy,dx));
    const gap=d-a.s*1.08-r*1.16;
    for(let j=0;j<4;j++){
     const f=(j/4+(quiet?0:time*.68))%1;
     circle(a.s*1.08+gap*f,0,1.1+u*.002*sin(f*PI),'#fff2ba');
    }
    c.restore();alpha(1);
   }
  }
 }

}
function starGuide(){
 const p=g.path.line;
 let j=g.idx;
 while(j<p.length&&p[j].kind!=='star')j++;
 if(j>=p.length||p[j].at-g.t>3.4){if(g.last.kind!=='star')return null;j=g.idx-1}
 while(j>0&&p[j-1].kind==='star')j--;
 const first=p[j],last=p[j+4],lead=clamp((g.t-first.at+1.31)/(last.at-first.at)*4,0,4);
 const k=min(3,floor(lead));
 return {first:p[j+k],second:p[j+k+1],t:lead-k,
  fade:ramp(first.at-3.1,first.at-1.33,g.t)*ramp(last.at+.5,last.at-.67,g.t)};
}
function guide(a){
 const q=starGuide();
 if(!q)return null;
 const p=project(a,q.first),r=project(a,q.second);
 return {x:mix(p.x,r.x,q.t),y:mix(p.y,r.y,q.t),r:p.r,fade:q.fade};
}
function buddyPosition(a){
 const q=guide(a),lead=q?q.fade:0,goal=nextItem();
 const dx=min(w-u*.147,a.x+u*.208);
 const cue=goal?clamp((goal.alt-g.alt)*2,-1,1):0;
 const y=a.y+u*(.035+.009*sin(time*3)-cue*.11);
 const b={x:mix(dx,q?q.x+.097*u:0,lead),y:mix(y,q?q.y-q.r*.8:0,lead),s:u*(.044-.007*lead)};
 const gate=isDodge(goal)?goal:isDodge(g.last)?g.last:null;
 if(gate){
  const dir=Math.sign(gate.x),t=g.t-gate.begin;
  const move=ramp(0,.84,t)*ramp(.83,0,g.t-gate.at);
  const aim=atFlight(a,gate.x,g.alt);
  const X=clamp(aim.x,.111*u,w-.111*u);
  const Y=min(h*.67,a.y)-u*(.213+.012*sin(3.6*time));
  b.x=mix(dx,X,move);b.y=mix(y,Y,move)-sin(PI*move)*u*.085;
  b.s+=.009*u*move;b.bank=.31*dir*sin(PI*move);
  b.face=dir;
 }
 return b;
}
function drawFriend(a){
 const j=g.visit;
 const jump=sin(time*3.1);
 const buddyX=min(w-u*.107,a.x+u*.189);
 const next=mode==='fly'?nextItem():null;
 const signal=next&&['rise','shoals','home'].includes(g.id)?clamp((next.alt-g.alt)*3,-1,1):0;
 const buddyY=a.y+u*(.047+.013*jump-signal*.106);
 if(mode==='meet'){
  const entry=ramp(.39,1.78,j),exit=ramp(4.47,5.92,j);
  const touch=ramp(2.18,3.02,j)*ramp(3.76,3.05,j),joy=ramp(2.85,3.17,j)*ramp(4.48,4,j);
  const s=1.73*a.zoom+.77*(1-a.zoom);
  const nose=a.x+a.s*.68*sin(a.bank);
  const x=mix(mix(w/2+u*(.31-.158*entry),nose+u*.104,touch),buddyX,exit);
  const beside=a.y-a.s*.665-u*(.016+.052*joy)+.008*u*jump;
  const y=mix(mix(h*.82,beside,entry)-u*.074*sin(PI*entry),buddyY,exit);
  ripples(w/2+u*.25,h*.78,u*.16*(1-ramp(1.35,2.64,j)),time,g.N);
  alpha(ramp(.38,.89,j));
  if(world){
   const emerge=ramp(.35,.92,j);
   if(emerge>0)a.pup=[x,y,u*.067*s*emerge,.891+.138*touch,-.255+.26*entry-.157*joy+.064*jump,.161,joy,1.04,-1];
  }else pip(x,y,u*.001*s,time,-.38+.47*entry-.23*joy+.07*jump,joy);
  alpha(1);
  if(j>1.1&&j<2.95)memoryBubble(x,y-u*.16,u*.116,ramp(1.1,1.51,j)*ramp(2.95,2.47,j));
  if(j>3&&j<4.8){
   const f=(j-3)/1.8;
   littleHeart(x-u*.04,y-u*(.125+.091*f),u*.038*sin(PI*f)**.6);
  }
 }else{
  if(world&&mode==='fly'||a.pup)return;
  companions(a);
  if(mode==='fly'&&isDodge(nextItem())){
   const b=a.buddy=buddyPosition(a);
   animal(g.level.hero,b.x,b.y,b.s,time,g.joy,b.bank);
   return;
  }
  const q=mode==='fly'?guide(a):null;
  const lead=q?q.fade:0;
  const x=mix(buddyX,q?q.x+.098*u:0,lead),y=mix(buddyY,q?q.y-q.r*.81:0,lead);
  const actor=g.level.side&&g.level.b===0&&['tide','kite'].includes(g.id)?'pip':g.level.hero;
  animal(actor,x,y,u*(.051-.012*lead),time,g.joy>0?1:0,-.11+.077*jump);
 }
}
function scatter(x,y,color,n,scale){
 const a=quiet?3:n;
 for(let i=0;i<a;i++){
  const phi=TAU*i/a,spd=scale*(.5+.7*Math.random()),ttl=.42+.49*Math.random();
  g.particles.push({x,y,vx:cos(phi)*spd,vy:sin(phi)*spd,color,ttl,life:ttl});
 }
}
function effects(a){
 for(const p of g.particles){
  const v=p.ttl/p.life;
  alpha(v);star(p.x,p.y,(2+u*.0105)*v,p.color,2*v);
  if(!quiet&&v>.3)line(p.x,p.y,p.x-p.vx*.043,p.y-p.vy*.043,p.color,1.6*v);
 }
 alpha(1);
 if(g.hurt){
  alpha(g.hurt);
  rect(0,0,w,h,radial(w*.5,h*.58,max(w,h)*.62,'#ff406500','#ff477da0'));alpha(1);
 }
 if(g.praise&&g.pass>.05&&!encounter(nextItem())&&!g.msg&&!g.level.goal&&!g.level.duel&&mode==="fly"){
  alpha(ramp(.05,.56,g.pass));
  c.font='italic bold '+clamp(u*.046,18,38)+'px Georgia,serif';
  c.textAlign='center';c.textBaseline='middle';
  const y=g.turtle?min(h*.863,a.y+u*.097):min(h*.922,a.y+u*(.154+.053*g.pass));
  c.save();c.shadowColor='#28124e';c.shadowBlur=5;c.shadowOffsetY=2;
  c.fillStyle='#fff6c6';c.fillText(g.praise,a.x,y);c.restore();
  alpha(1);
 }
}
function tip(msg='',duration=0){
 g.msg=msg;g.tipUntil=g.t+duration;
 if($('#tip').textContent!==msg)$('#tip').textContent=msg;
}
function score(){
 $('#count').textContent=g.score;
 $('#hearts').setAttribute('aria-label',g.lives+' hearts');
 [...$('#hearts').children].forEach((el,i)=>el.classList.toggle('spent',i>=g.lives));
 $('#dust').hidden=!g.stars;
 $('#dust b').textContent=g.dust;
}
function heal(){
 if(g.lives<3){
  g.lives++;g.praise='+1 heart';phrase(3);
 }else{g.praise='✦';tone(10,.08,1)}
}
function enter(id,fromSave=false,part=0){
 const prior=g.level,previous=g.id;
 g.prevBiome=prior?.biome||'harbor';
 g.prevWeather=prior?.weather;
 g.id=id;
 const meta=chapters[id];
 g.part=clamp(floor(+part||0),0,(meta.count||1)-1);
 g.path=course(id,g.x,g.alt,seed,g.part,g.route);g.level=g.path.level;

 g.last=g.path.start;
 const leg=g.level,same=previous===id&&!fromSave;
 g.previous=fromSave?id:previous;g.blend=fromSave?1:0;
 g.beforeN=fromSave?leg.night:g.N;g.N=g.beforeN;
 g.launch=id==='harbor'&&g.part===0&&fromSave;
 g.friend=id!=='free'&&!(id==='harbor'&&!g.part);
 g.idx=0;g.t=0;g.dist=0;g.charge=0;g.turn=0;g.back=0;g.carry=false;g.slip=0;g.boost=0;
 g.wind=0;g.scene='';g.visit=0;g.pass=0;g.hurt=0;
 g.seal=g.coat&&(leg.biome==='rain'||leg.weather==='rain');g.shimmer=0;
 if(!same)g.lives=min(3,g.lives+1);
 g.roll=0;g.aim=g.x;g.lift=g.alt;g.forkSide=0;
 g.tookControl=false;g.intro=false;g.speed=6;g.manual=false;g.prevDX=null;
 g.shield=g.owl;g.skimGift=g.turtle;
 g.rescues=0;g.success=0;g.loss='';
 resetBird(leg);g.assist=allyPower(leg);g.aidReady=true;
 tip();score();mark();
 if(leg.in)beginScene(leg.in);else release();
}
function release(){
 setMode('fly');
 const title=$('#journey'),l=g.level;
 const prefix=l.side?'✧ ':l.serial?l.serial+'  ·  ':'';
 title.textContent=prefix+l.name;title.className='';title.hidden=!!g.part||g.launch||!!l.goal||encounter(nextItem());
 if(!g.part)phrase(g.N>.5?-2:0);else{tone(6,.057,1);tone(8,.054,1,.14)}
}
function beginScene(name){
 g.scene=name;g.visit=0;g.aim=g.x;g.lift=g.alt;g.wind=0;
 tip();setMode(name==='meet'?'meet':'story');phrase(1);
}
function endScene(){
 const name=g.scene;
 g.pass=0;g.particles.length=0;g.flash=.7;g.wind=0;
 if(name==='owl')g.owl=true;
 if(name==='turtle')g.turtle=true;
 if(name==='coat')g.coat=true;
 if(name==='invite'||name===g.level.in){g.scene='';g.visit=0;release()}
 else advance();
}
function advance(side=false){
 if(!g.level.last){
  enter(g.id,false,g.part+1);
  return;
 }
 const l=g.level;
 stamp(l);
 if(g.replay||l.ending){
  g.visit=sceneLength[g.scene]||0;
  setMode('won');finish(true);return;
 }
 enter(side?l.branch:l.next);
}
// The visible inner edge is 0.94 * radius. Count contact by the
// central fuselage and most of each wing, including a swept pass at speed.
function inside(dx,dy){
 const rx=max(0,abs(dx)-.631),ry=max(0,abs(dy)*heightUnits-.329);
 return hypot(rx,ry)<=radius*(g.assist==='guide'?1.12:1.027);
}
function contact(beat){
 const item=target(beat,g.t);
 const dx=item.kind==='twin'?abs(item.x)-abs(g.x):item.x-g.x;
 const dy=item.alt-g.alt;
 const d=hypot(dx,dy*heightUnits);
 if(inside(dx,dy))beat.touched=true;
 if(g.prevDX!==null){
  const xx=dx-g.prevDX,yy=dy-g.prevDY;
  const f=clamp(-(xx*g.prevDX+yy*g.prevDY*heightUnits**2)/(xx*xx+(yy*heightUnits)**2||1));
  if(inside(g.prevDX+xx*f,g.prevDY+yy*f))beat.touched=true;
 }
 beat.closest=min(d,beat.closest??100);
 g.prevDX=dx;g.prevDY=dy;
}
function cross(beat,sampleTime=g.t){
 const item=target(beat,sampleTime);
 const {kind}=item,level=g.level,a=stage();
 if(kind==='fork'){offerPaths();return}
 if(encounter(item)){
  resolveTrial(beat,a);
  if(mode!=='over'&&!nextItem())completeStretch(level);
  return;
 }
 if(kind==='twin'&&abs(g.x+item.x)<abs(g.x-item.x))item.x*=-1;
 const error=(beat.closest??hypot(g.x-item.x,(g.alt-item.alt)*heightUnits))/radius;
 const skim=['skim','shell','drop'].includes(kind);
 const collected=beat.touched||inside(item.x-g.x,item.alt-g.alt);
 const cleared=kind==='swoop'?!atRisk(item):collected;
 wingPass(kind,cleared,error);
 g.prevDX=null;
 g.last=item;g.idx++;g.praise='';g.ringHit=false;

 const supply=level.pickup===kind,goal=level.goal===kind;
 if(cleared){
  const bonus=kind==='star';
  g.pass=1;g.joy=.52;
  if(supply)g.carry=true;
  if(bonus){
   g.dust++;g.stars++;bell(8+g.stars%5);
   if(g.dust>=3){g.dust=0;heal()}
  }else{
   if(!collected){
    // Getting clear of Kiri saves a heart. Only a ring earns a point.
    g.chain=0;g.praise='Dodged!';
   }else{
    g.ringHit=true;g.score++;
    if(!quiet)$('#count').animate?.([{transform:'scale(1.32)',color:'#ffd469'},{transform:'scale(1)',color:'#fff8e2'}],{duration:290,easing:'ease-out'});
    if(error<.41){g.perfect++;g.chain++;g.praise='Perfect  +1'}else{g.chain=0;g.praise='+1'}
   }
   if(g.chain===3){
    heal();g.chain=0;
    if(!canDash()&&!quiet&&g.id!=='harbor'&&!g.boost&&!level.goal&&!level.boss){
     g.boost=3.31;whistle(0);
    }
   }
   if(collected)bell(kind==='note'?5+round(item.alt*6):[5,6,8,7,5,8,9,10,9,7,6,8][(g.score-1)%12]);
  }
  scatter(a.x,a.y,bonus||skim?'#bcfff9':'#fff3a3',bonus?17:24,u*.57);
  if(skim)splash();
  if(kind==='pin'){g.back=1;g.replyX=g.x;g.replyAlt=g.alt;whistle(-item.wind)}
  if(goal&&(!level.pickup||g.carry)){
   g.charge=min(level.need,g.charge+1);g.carry=false;g.praise='';tone(9+g.charge,.12,.85,.15);
  }
 }else if(kind!=='star'&&!goal&&!supply&&kind!=='pin'){
  g.chain=0;
  if(level.pickup==='egg'&&g.carry)g.carry=false;
  if(g.seal){g.seal=false;g.shimmer=1;bell(10);scatter(a.x,a.y,'#baf9ff',22,u*.46)}
  else if(g.shield||g.assist==='guard'&&g.aidReady){
   if(g.shield)g.shield=false;else g.aidReady=false;
   g.joy=.7;chirp();scatter(a.x,a.y,'#ffd9f0',16,u*.28);
  }else{
   g.lives--;g.hurt=1;tone(-1,.13,.64,0,.47);
   if(!g.lives){g.ending=.78;setMode('over');tip();score();return}
  }
 }else if(goal||supply){tone(0,.088,.67,0,.85)}
 score();
 if(checkLap())return;
 if(!nextItem())completeStretch(level);
}
function completeStretch(level){
  if(level.goal&&g.charge<level.need||g.id==='free'){
   g.path.line.splice(0,g.idx);g.idx=0;g.path.more();
  }else if(level.ending&&level.last&&vigils[level.b]){
   g.wind=0;g.turn=0;g.perch=0;
   g.land=0;g.slow=0;g.held=0;g.pass=0;g.summon=0;
   setMode('landing');tip();whaleCall();
  }else if(level.out)beginScene(level.out);
  else advance();
}
// Follow one continuous height curve through the gate centres. Match the
// slope on both sides of each gate, flattening only at an actual crest or
// trough. A moving ring's height is sampled at its arrival time.
function courseHeight(p){
 const {line,start}=g.path,idx=g.idx;
 const first=line[idx-1]||g.last,second=line[idx];
 const h=o=>o.moving?target(o,o.at).alt:o.alt;
 const from=h(first),to=h(second),span=second.at-first.at,delta=to-from;
 const prev=line[idx-2]||(first.begin===start.at?start:null),next=line[idx+1];
 const slope=delta/span;
 const join=v=>v*slope>0?2*v*slope/(v+slope):0;
 const left=prev?join((from-h(prev))/(first.at-prev.at)):0;
 const right=next?join((h(next)-to)/(next.at-second.at)):0;
 return from+delta*smooth(p)+span*p*(1-p)*((1-p)*left-p*right);
}
function movePlane(dt){
 if(mode!=='fly')controls.step(dt);
 const delta=clamp(g.aim+g.wind*(g.owl||g.assist==='wind'?1.27:1.68),-4.8,4.8)-g.x;
 let targetY=g.lift;
 if(mode==='fly'){
  const item=nextItem(),p=clamp((g.t-g.last.at)/(item.at-g.last.at));
  if(heightPref!==2){
   const ideal=courseHeight(p),lesson=learnHeight();
   targetY=ideal;
   if(heightPref===0&&lesson>0&&g.manual){
    // Keep the same amount of guidance throughout the turn. Releasing
    // it at the rim used to restore a stale pointer height for a frame.
    const allowed=lesson===1?.134:.285;
    targetY+=allowed*Math.tanh(.66*(g.lift-ideal)/allowed);
   }
  }
 }else if(mode==='landing'&&heightPref!==2){
  const y=roost()[2];
  targetY=heightPref===1?y:mix(g.lift,y,ramp(.15,1.76,g.land)*.92);
 }
 const rise=targetY-g.alt;
 g.x+=delta*(1-exp(-dt*14.7));
 g.alt+=rise*(1-exp(-dt*8.9));
 g.pitch=mix(g.pitch,clamp(rise*4,-.94,.94),1-exp(-dt*7));
 g.roll=mix(g.roll,clamp(delta*.584+g.wind*.229,-.669,.669),1-exp(-dt*11.4));
 chase(dt);
}
const berth=-2.48;
function landing(dt){
 movePlane(dt);
 g.land+=dt;
 // World time slows near the pod, steering stays fully responsive.
 const [,x,y]=roost();
 const near=ramp(3.35,.56,abs(g.x-x))*ramp(.5,.1,abs(g.alt-y));
 g.slow=mix(g.slow,.68+.32*near,1-exp(-dt*2));
 g.speed=mix(7,.45,g.slow);g.road+=dt*g.speed;
 g.summon+=dt*(1-.91*g.slow);
 const aligned=abs(g.x-x)<1.24&&(g.level.b?abs(g.alt-y)<.216:g.alt<.135);
 const past=g.held;
 g.held=clamp(g.held+dt*(aligned?.67:-.52));
 if(floor(4*g.held)>floor(4*past))bell(5+floor(4*g.held));
 if(g.held>=1)passGift();
}
function scene(dt){
 const was=g.visit;g.visit+=dt;
 const j=g.visit;
 if(g.scene==='bluster')g.wind=1.04*ramp(.53,1.97,j)*ramp(5.25,3.64,j);
 g.speed=4.7*exp(-j*1.1)+.54;g.road+=dt*g.speed;
 g.roll*=exp(-dt*5);g.pitch*=exp(-dt*5);chase(dt);
 if(mode==='meet'){
  g.N=.16+.84*ramp(.28,5.78,j);
  if(was<.92&&j>=.92){scatter(w*.5+u*.25,h*.757,'#ffedd2',28,u*.46);chirp()}
  if(was<1.66&&j>=1.66)whaleCall();
  if(was<3.05&&j>=3.05){
   const a=stage();scatter(a.x+a.s*.12,a.y-a.s*.67,'#fff6a6',31,u*.38);
   bell(10);phrase(2);
  }
  if(was<4.29&&j>=4.29)chirp();
 }else scoreScene(was,j);
 if(j>=sceneLength[g.scene])endScene();
}
function step(dt,elapsed=dt){
 // Only the sun and moon hold still. Motion, weather, jobs and the
 // railway continue on their own clocks, with no catch-up on release.
 if(g.bay){
  g.bay.grassTime+=elapsed;
  if(!g.bay.skyHeld)g.bay.phase=advanceSky(g.bay.phase,elapsed);
 }
 if(mode==='fly')controls.step(dt);
 const e=mode==='fly'?g.coast:null;
 const paceFactor=e?coastSpeed(dt):1;
 const ob=mode==='fly'?nextItem():null;
 const gathering=g.level?.lesson==='lightning'&&g.idx===2?ramp(0,2.2,g.t-g.last.at)*.69:0;
 const intensity=gathering|| (ob?.kind==='bolt'?.93:ob?.kind==='lee'?.82:isDodge(ob)?.53:g.scene==='adrift'?.59:0);
 g.gale=mix(g.gale||0,intensity,1-exp(-dt*(intensity?2.12:.94)));
 for(let j=g.particles.length-1;j>=0;j--){
  const p=g.particles[j];p.ttl-=dt;
  if(p.ttl<=0){g.particles.splice(j,1);continue}
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-dt*2;p.vy*=1-dt*2;
 }
 g.pass=max(0,g.pass-dt*1.64);g.hurt=max(0,g.hurt-dt*2);g.joy=max(0,g.joy-dt);
 g.shimmer=max(0,g.shimmer-dt);g.back=max(0,g.back-dt*1.13);g.flash=max(0,g.flash-dt*1.47);
 g.blend=min(1,g.blend+dt*.37);
 if(!g.bay&&mode!=='meet')g.N=mix(g.beforeN,g.level.night,smooth(g.blend));
 if(time-lastAir>.099){lastAir=time;windSound()}
 if(offCourse()){if(g.bay)g.t+=dt;roamStep(dt);if(g.bay)roomFlight.step(dt);return}
 if(inScene()){scene(dt);return}
 if(mode==='landing'){landing(dt);return}
 if(mode==='over'){
  g.ending-=dt;if(g.ending<=0)finish(false);
  return;
 }
 if(mode!=='fly')return;
 g.boost=max(0,g.boost-dt);
 g.slip=ramp(0,.849,g.boost)*ramp(canDash()?2.93:3.31,2.18,g.boost);
 if(g.slip===0&&canDash()&&g.boost===0&&dash.getAttribute('aria-disabled')==='true'&&g.fuel>=.44)dashState();
 const pace=approachRate(ob)*paceFactor*(1+(canDash()?.327:.163)*g.slip);
 g.t+=dt*pace;
 const item=nextItem(),q=clamp((g.t-g.last.at)/(item.at-g.last.at));
 const lastSpeed=g.speed;
 g.speed=mix(g.last.speed,item.speed,smooth(q))*pace;
 // Keep travelling during the late-contact grace period. Holding still
 // until a miss is confirmed would make the next frame jump forward.
 const late=g.t-item.at,next=g.path.line[g.idx+1];
 const dist=late<=0?g.last.z+segmentDistance(g.last,item,q):
  item.z+(next?segmentDistance(item,next,late/(next.at-item.at)):item.speed*late);
 g.road+=dist-g.dist;g.dist=dist;
 g.turn=mix(g.turn,item.wind||0,1-exp(-dt*4.3));
 const pressure=resistance(item,q);
 g.wind=mix(g.wind,pressure,1-exp(-dt*(abs(pressure)>abs(g.wind)?5.37:3.21)));
 g.success=max(0,g.success-dt);

 if(q>.08&&item.wind&&!item.blown){item.blown=true;whistle(item.wind)}
 if(lastSpeed<16&&g.speed>=16)whistle(0);
 movePlane(dt);
 if(e){
  trackCoast(e);e.miles+=g.speed*depthUnits*dt;
  coastPlay(dt);
 }
 trialStep(item,q,dt*paceFactor);
 wingStep(item,q,dt*paceFactor);
 if(item.kind==='fork'){
  if(g.forkSide===0)tip('A choice ahead  ·  Take your time',5.3);
  const side=g.x>1?1:-1;
  if(g.forkSide!==side){g.forkSide=side;tone(side>0?9:6,.09,.65)}
 }
 if((g.skimGift||g.assist==='wave'&&g.aidReady)&&g.lives<3&&g.alt<.095){
  if(!g.skimGift)g.aidReady=false;
  g.skimGift=false;g.lives++;score();splash();bell(7);
 }
 if(g.t>2.45)$('#journey').className='dim';
 if(g.t>g.tipUntil&&g.msg)tip();
 if(g.id==='shoals'&&g.part===2&&heightPref===0&&!g.intro&&g.t>.22){
  g.intro=true;tip('Follow Pip  ·  Down to skim, up to soar',4.1);chirp();
 }
 if(g.launch&&!g.tookControl&&g.t<2.2&&!g.msg)tip(controls.hint.fly,2.25);
 if(g.id==='rise'&&item.kind==='star'&&!g.intro){g.intro=true;chirp()}
 if(item.kind!=='fork'&&!encounter(item)&&g.t>=item.at-.19)contact(item);
 if(q>=1&&(encounter(item)||item.kind==='fork'||item.kind==='swoop'||item.touched||g.t>=item.at+.125))cross(item);
}
const full=()=>document.fullscreenElement||document.webkitFullscreenElement;
function tool(sel,name,label){
 const el=$(sel);el.querySelector('use').setAttribute('href','#'+name);
 el.title=label;el.setAttribute('aria-label',label);
}
function syncTools(){
 tool('#audio',sound?'sound':'muted',sound?'Mute':'Turn on sound');
 $('#full').hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
 tool('#full',full()?'shrink':'expand',full()?'Exit full screen':'Full screen');
}
function setMode(next){
 body.classList.remove('closeUp');skipBeat.hidden=true;
 if(next!=='fly')roomFlight.radio?.clear();
 if(next!=='fly')foldQuests();
 if(next!=='fly')controls.stopFlight();
 if(next!=='fly'&&g.coast){
  if(g.coast.away&&!g.ringHit)g.alt=g.coast.routeAlt;
  g.coast=null;
 }
 controls.center();
 mode=next;body.dataset.mode=mode;body.classList.toggle('bay',!!g.bay);flightTools();
 $('#welcome').inert=mode!=='home';
 $('#stats').hidden=mode!=='fly'&&mode!=='over';
 $('#skip').hidden=!inScene();
 $('#break').hidden=mode==='home'||mode==='over'||mode==='won';
 $('#worldTitle').hidden=mode!=='home'||!world;
 $('#worldFlight').hidden=!g.bay||mode!=='fly';
 wildHome.hidden=mode!=='fly'||!g.bay?.outside;
 $('#how').hidden=mode!=='home';$('#atlasButton').hidden=mode!=='home';
 $('#journey').hidden=true;
}
function unfreeze(){
 if(g?.bay)g.bay.talking=null;
 panel.classList.remove('speaking');
 if(trailLesson.open)trailLesson.close();
 if(pathDialog.open)pathDialog.close();
 if(panel.open)panel.close();
 if(atlas.open)atlas.close();
 if(paused){paused=false;prev=0;frame=requestAnimationFrame(tick)}
 canvas.focus({preventScroll:true});
 controls.resumeTalk();
}
function playSunwake(){
 if(!world)start();
 else if(roomFlight.drop?.current||bayJournal(lastSea()).position)bayStart();
 else firstDelivery.begin();
}
function start(from=checkpoint,replay=false){
 if(g?.bay)storeBay();
 if(replay&&!from?.visitTrail&&from!==g.retry)visitHistory=[];
 controls.reset();listen();g=fresh();
 if(from&&from.id&&Object.hasOwn(chapters,from.id))Object.assign(g,from);
 // Older saves put the selected harbour route immediately after the storm.
 if(g.id==='harbor'&&g.part===2&&g.route)g.part=5;
 g.road=Number.isFinite(from?.road)?from.road:g.id==='harbor'?0:40;
 g.followX=g.x*.43;g.followAlt=g.alt;
 g.replay=replay;enter(g.id,true,g.part);unfreeze();breeze(6,0);
}
function newJourney(){start(null)}
function home(){
 if(g.bay)storeBay();
 controls.reset();g=fresh();useSea(0);setMode('home');tip();updateBest();
 unfreeze();volume(false);
}
const desktopFlightHint='WASD to move  ·  Arrows to steer  ·  H for controls';
function updateBest(){
 $('#capital').hidden=!world;$('#tea').hidden=!world;
 if(world){
  const id=lastSea(),log=bayJournal(id);
  $('#go').lastChild.nodeValue=log.position?'Continue':'Start';
  $('#homeHint').textContent=log.position?seas[id].name+'  ·  '+log.spark+(log.spark===1?' spark':' sparks'):controls.input==='touch'?'Left stick to move  ·  Right to steer':desktopFlightHint;
  return;
 }
 const resume=checkpoint&&(checkpoint.id!=='harbor'||checkpoint.part>0);
 $('#go').lastChild.nodeValue=resume?'Continue':'Start';
 $('#homeHint').textContent=resume?chapters[checkpoint.id].name+'  ·  '+((checkpoint.part||0)+1)+'/'+chapters[checkpoint.id].count:best?'Best flight  ·  '+best+(best===1?' ring':' rings'):controls.hint.home;
}
function resume(){
 if(pathDialog.open)return;
 if(!paused||atlas.open||bayDialog.open||windMap.open||mode==='won'||mode==='over')return;
 if(mode!=='home')listen();
 unfreeze();
}
function show(kicker,title,html,primary,action,options){
 panel.classList.remove('speaking');
 if(g?.bay)g.bay.talking=null;
 panel.classList.remove('questPanel');
 paused=true;controls.reset(!!g.bay);cancelAnimationFrame(frame);volume(false);
 $('#heightMode').hidden=true;
 $('#kicker').textContent='✦  '+kicker+'  ✦';
 $('#heading').textContent=title;$('#details').innerHTML=html;
 $('.primary').textContent=primary;$('.primary').onclick=action;
 $('#options').replaceChildren();$('#share').replaceChildren();
 for(const [label,fn] of options){
  const btn=document.createElement('button');
  btn.textContent=label;btn.onclick=fn;$('#options').append(btn);
 }
 panel.showModal();$('.primary').focus({preventScroll:true});
}
function pause(){
 if(paused||mode==='over'||mode==='won')return;
 if(g.bay&&compactFlight()){questMenu();return}
 if(g.bay||world&&mode==='home'){bayPause();return}
 const help=mode==='home',l=g.level;
 const intro=heightPref===1||!heightPref&&(help||learnHeight()===0);
 const basics=nextItem()?.kind==='twin'&&!help?'Choose either solid ring for one point. The dashes show what comes next.':
  help||g.id==='harbor'?'Fly through solid gold. Dashes show the rings ahead. Three perfect passes restore a heart.':'Dodge red. Stay in blue to fill the heart. Three stars or perfect rings restore a heart.';
 let info='<p>'+(intro?'Steer left and right. Pip takes care of the height.':controls.hint.help)+'</p><p>'+basics+'</p>';
 if(!help&&nextItem()?.kind==='fork')info=g.id===azure.ids[1]?'<p>Gold follows the quiet coast. Turquoise joins Kiri’s formation. Both reach the nursery.</p>':'<p>Gold stays on course. Follow turquoise to answer a call for help.</p>';
 if(!help&&l.goal)info='<p>'+(intro?'Steer left and right. Follow the ring symbols.':controls.hint.help)+'</p><p>'+tasks[l.pattern][2]+'</p>';
 if(l?.duel&&nextItem()?.kind!=='fork'){
  const guide={dodge:'Dodge the red dive to stay safe. Fly through the gold ring for a point.',race:'Keep the feather gauge above the star. Fly through rings to refill Boost. Press Space, click or tap Boost.',formation:'Stay in the empty point of the V. Keep the heart gauge above the star.'};
  info='<p>'+guide[l.duel]+'</p>';
 }
 if(g.level?.crossing&&nextItem()?.kind==='fork')info='<p>Stay with Pip for a gentle flight or follow the blue trail to rescue Pearl. Pause and open Choices to try the other path.</p>';
 if(inScene())info='<p>Take your time. The rings can wait.</p>';
 if(!help&&mode==='fly'&&encounter(nextItem()))info='<p>'+trialHelp(nextItem())+'</p>';
 if(mode==='landing')info=g.level.b?'<p>Fly into the circle under each friend. Stay until it fills.</p>':'<p>Glide down to the glowing circle. Skim inside it until the heart fills.</p>';
 if(world&&(help||mode==='fly')){
  const move=controls.input==='touch'?'Steer with the stick or swipe. Hold the stick toward an edge to explore. Tap the chevron to hide it.':controls.input==='keyboard'?'Hold a direction to fly off the path. Use the arrows to turn or climb.':'Steer toward an edge to leave the path. Center the pointer to hold your heading.';
  const speed=canDash()&&!offCourse()?'':controls.input==='touch'?'Tap Swoop for a burst. ':controls.input==='keyboard'?'Press Space to Swoop. ':'Right-click to Swoop. ';
  const guide='<p>'+move+' '+speed+'Follow the gold marker back or tap Guide. Tap the map for field notes.</p>';
  info=offCourse()?guide+'<p>Glide to slow down. A mint marker leads back to a challenge.</p>':info+guide;
 }
 const label=l?.count?(l.side?'Quest ':'Flight ')+l.serial+'  ·  '+(g.part+1)+' / '+l.count:'Sunwake';
 show(label,help?'How to fly':l.name,info,help?$('#go').textContent:'Resume',help?()=>start():resume,
  help?[['Atlas',openAtlas],['Back',home]]:[['Retry',retry],['Atlas',openAtlas],...(offCourse()?[['Guide',()=>{resume();if(!g.coast.guide)guideHome()}]]:[]),...backOption(),['Home',home]]);
 const toggle=$('#heightMode');
 const heightLabel=()=>toggle.textContent='Height  ·  '+['Guided','Automatic','Manual'][heightPref];
 toggle.hidden=false;heightLabel();
 toggle.onclick=()=>{heightPref=(heightPref+1)%3;save('height',heightPref);g.lift=g.alt;g.manual=false;heightLabel()};
}
function retry(){start(g.retry,!!g.replay)}
function finish(won){
 const record=g.score>best;
 if(record){best=g.score;save('best',best)}
 const tally='<span><b>'+g.perfect+'</b>Perfect</span><span><b>'+g.stars+'</b>Stars</span><span><b>'+best+'</b>Best</span>';
 if(!won){
  show(record?'New best':g.level.name,g.score+(g.score===1?' ring':' rings'),(g.loss?'<p>'+g.loss+'</p>':'')+tally,'Try again',retry,[['Copy score',copyScore],...backOption(),['Home',home]]);
  return;
 }
 const l=g.level;
 if(g.replay){
  show(l.side?'Quest complete':'Flight complete',l.name,tally,'Atlas',openAtlas,[['Replay',()=>visitStop(l.id)],...backOption(),['Home',home]]);
  return;
 }
 const next=books[l.b+1];
 if(next){
  checkpoint={id:next.ids[0],part:0,x:0,alt:.35,owl:g.owl,turtle:g.turtle,coat:true,
   score:g.score,perfect:g.perfect,dust:g.dust,stars:g.stars};
  writeJournal();
 }else if(g.migration){
  try{localStorage.removeItem(birdKey)}catch{}
 }else{
  checkpoint=null;
  try{localStorage.removeItem(journalKey)}catch{}
 }
 const title=l.b===0?'Pip is home':!next?'One of the flock':books[l.b].name;
 show('Chapter '+(l.b+1)+' complete',title,tally,next?(next.index===actTwo?'Fly Act II':'Next chapter'):'Ring run',next?()=>start():freeFlight,
 [['Atlas',openAtlas],['Home',home]]);
}
function freeFlight(){start({id:'free',x:0,alt:.45,owl:album.has('kite'),turtle:album.has('tide'),coat:true},true)}
async function copyScore(e){
 const btn=e.currentTarget;
 const msg='Sunwake  ✦  '+g.score+' rings  ·  '+g.perfect+' perfect  ·  '+g.stars+' stars';
 try{await navigator.clipboard.writeText(msg);btn.textContent='Copied!'}
 catch{
  const box=document.createElement('input');box.value=msg;box.readOnly=true;
  $('#share').replaceChildren(box);box.select();
 }
}
function learnHeight(){
 if(g.level?.b!==0)return 2;
 if(g.level.s<2||g.level.s===2&&g.part<2)return 0;
 return g.level.s<4?1:2;
}
function steer(value,lift){
 if(abs(g.lift-lift)>.002)g.manual=true;
 g.lift=clamp(lift);
 if(!g.tookControl){g.tookControl=true;if(g.t<2.4)tip()}
 g.aim=clamp(value,-4.57,4.57);
}
function skip(){if(inScene()){endScene();canvas.focus({preventScroll:true})}}
$('#guide').onclick=guideHome;
$('#drift').onclick=roamSlow;
// The browser only synthesizes a click for the first finger. Allow the
// other thumb to toggle Relax while a stick still owns the first touch.
$('#drift').addEventListener('pointerup',e=>{
 if(e.pointerType==='touch'&&!e.isPrimary&&document.elementFromPoint(e.clientX,e.clientY)===e.currentTarget)roamSlow();
});
$('#chart').onclick=()=>g.bay?openBayMap():coastBook();
$('#flightKeys').onclick=flightGuide;
const teaWindow=$('#teaWindow');
$('#tea').onclick=()=>{
 if(!world||mode!=='home'||paused||teaVisit)return;
 teaVisit={at:time,toast:-10,aim:0,look:0};
 teaWindow.classList.remove('toasting');teaWindow.showModal();
 $('#teaGreet').focus({preventScroll:true});
};
teaWindow.onclose=()=>{teaVisit=null;if(!firstDelivery.open&&mode==='home')$('#tea').focus({preventScroll:true})};
$('#teaBack').onclick=()=>teaWindow.close();
$('#teaGreet').onpointermove=e=>{
 if(teaVisit)teaVisit.aim=clamp(2*e.clientX/w-1,-1,1);
};
$('#teaGreet').onclick=()=>{
 if(!teaVisit||time-teaVisit.toast<1.3)return;
 teaVisit.toast=time;teaWindow.classList.add('toasting');
 if(sound){listen();bell(5)}
};
teaWindow.onkeydown=e=>{
 if(e.key==='f'||e.key==='F'){e.preventDefault();if(!e.repeat)$('#teaGreet').click()}
 e.stopPropagation();
};
$('#go').onclick=playSunwake;$('#how').onclick=pause;
// A second thumb can pause or skip while the steering finger stays down.
// Browsers may suppress the synthetic click after a multi-touch gesture.
for(const [selector,action] of [['#break',pause],['#skip',skip]]){
 const btn=$(selector);
 btn.onclick=action;
 btn.addEventListener('touchend',e=>{
  const t=e.changedTouches[0],b=btn.getBoundingClientRect();
  e.preventDefault();
  if(t.clientX>=b.left&&t.clientX<=b.right&&t.clientY>=b.top&&t.clientY<=b.bottom)action();
 },{passive:false});
}
$('#audio').onclick=()=>{
 sound=!sound;save('sound',Number(sound));listen();volume(sound);syncTools();bell(7);
 if(mode==='home'&&wind)wind.gain.setTargetAtTime(0,ac.currentTime,.02);
 canvas.focus({preventScroll:true});
};
$('#full').onclick=async()=>{
 const doc=document.documentElement;
 try{
  if(full())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else await (doc.requestFullscreen||doc.webkitRequestFullscreen).call(doc);
 }catch{}
 syncTools();canvas.focus({preventScroll:true});
};
for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,syncTools);
panel.addEventListener('cancel',e=>{
 e.preventDefault();if(mode==='over'||mode==='won')home();else resume();
});
window.addEventListener('blur',()=>{
 if(firstDelivery.open){firstDelivery.release();return}
 controls.reset(!!g.bay);
 // Play together lives outside the iframe. Opening it must leave the
 // current flight in place, even before the first session event.
 if(roomFlight.drop&&g.bay&&!document.hidden)return;
 if(canSteer()||inScene())pause();
});
function checkpointFlight(strict=false){
 if(firstDelivery.open){if(strict)localStorage.setItem('sunwake-handoff','home');return}
 stashRide();
 if(g.bay&&storeBay()===false&&strict)throw Error('Sunwake could not save this flight.');
 if(strict){
  // AMS must receive a rejection on quota failure. Ordinary autosaves
  // stay playable even when the browser has disabled storage.
  if(g.bay)localStorage.setItem('sunwake-rideBook',rideRecord());
  const target=roomFlight.drop?.current?'room':g.bay?'bay':
   mode==='home'||mode==='won'||g.replay?'home':g.migration?'act2':'act1';
  localStorage.setItem('sunwake-handoff',target);
 }
}
if(typeof window.ams?.on==='function'){
 // Early AMS versions reject unknown event names.
 try{window.ams.on('checkpoint',()=>checkpointFlight(true))}catch{}
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){checkpointFlight();volume(false);if(canSteer()||inScene())pause()}
});
document.addEventListener('freeze',()=>checkpointFlight());
window.addEventListener('resize',()=>{
 cancelAnimationFrame(resizeToken);
 resizeToken=requestAnimationFrame(()=>{
  controls.reset(!!g.bay);resize();prev=0;
 });
});
window.addEventListener('pagehide',()=>checkpointFlight());
syncTools();
resize();frame=requestAnimationFrame(tick);
