// Follow is a local aid. Never save steering state or advance another
// player's quest. A ride stays with the accepted job through its return.
const trailButton=$('#followTrail'),leaveButton=$('#leaveRide'),mothButton=$('#catchMoth');
const resumeTrail=$('#resumeTrail');
// Only an authored change in the scene earns a camera hold. A count,
// a receipt, or changing from one pickup to another never interrupts a ride.
function watchTrail(v,e,kind,p){
 const r=v.threadFlight;
 if(r){
  keepGame(r.moth);
  r.moth=r.gaze=null;r.speed=r.cruise=0;
  hideRideGame();
  e.speed=e.yaw=e.dy=e.vertical=e.look=e.bank=0;e.target=e.y;g.speed=0;
 }
 v.trailScene={kind,p,at:e.age,ride:r,task:v.quest,heading:e.heading};
}
function trailResult(v,e,last){
 const site=last.site;
 if(site.roost!=null&&v.rising?.index===site.roost)watchTrail(v,e,'flock',region.hollows[site.roost]);
 else if(site.id==='star')watchTrail(v,e,'aurora',last.p);
 else if(site.id==='horizon')watchTrail(v,e,'lanterns',riverTower(last.p,v.region.id));
 else if(!region.id&&site.id==='blossom')watchTrail(v,e,'spring',{x:-99,s:-103,y:10});
 else if(!region.id&&site.id==='home')watchTrail(v,e,'mama',site.points[0]);
}
function endTrailScene(v){
 const shot=v.trailScene;
 if(!shot)return;
 v.trailScene=null;resumeTrail.hidden=true;
 if(shot.view)v.trailReturn={...shot.view,kind:shot.kind,at:g.coast.age};
}
function sceneReady(v,e){
 const shot=v.trailScene;
 if(!shot||!shot.task||shot.task!==v.quest||!questRows.hidden||v.handoff||hasPrize(v,e))return false;
 const q=v.firefly;
 return q?.task===shot.task&&!q.near&&(shot.ride?shot.ride===v.threadFlight:eligibleTrail(v,e,q))&&
   e.age-shot.at>=(quiet?.35:shot.kind==='flock'||shot.kind==='aurora'?2:1.35);
}
function continueTrailScene(){
 const v=g.bay,e=g.coast;
 if(paused||mode!=='fly'||!v||!sceneReady(v,e))return;
 endTrailScene(v);
 if(!v.threadFlight)startTrail(v,e,v.firefly);
 canvas.focus({preventScroll:true});
}
resumeTrail.onclick=continueTrailScene;
// Both the camera and the paper follow the part of the scene that moves.
function trailFocus(v,e,shot){
 const {kind,p}=shot,t=e.age-shot.at;
 let x=p.x,s=p.s,y=p.y;
 if(kind==='flock'){
  const f=ramp(0,4.3,(quiet?1.2:min(3.52,v.rising.age))-.29);
  x+=p.sn*16.9*f*v.rising.direction;s+=p.cs*16.9*f*v.rising.direction;
  y=p.base+3.02+2.72*f+9*f**4;
 }else if(kind==='mama'){
  x+=.68*cos(time*.58);y=mamaSurface();
 }else if(kind==='festival')y=region.id?y+4+4*ramp(0,4,t):4+3*ramp(1,5,t);
 const d=hypot(x-e.x,s-e.s),ref=shot.yaw??shot.heading;
 const az=d<.17?ref:atan2(x-e.x,s-e.s);
 const up=kind==='mama'?.15:.075;
 const dip=kind==='aurora'?-.26:clamp(up-atan2(y-e.y,max(.25,d)),-1.2,1.05);
 return {az:ref+atan2(sin(az-ref),cos(az-ref)),dip};
}
function faceTrailScene(v,e,dt){
 const shot=v.trailScene,focus=trailFocus(v,e,shot);
 // Track even a wren crossing directly overhead without flipping 180°
 // in one frame. The landing heading becomes the next departure heading.
 const delta=atan2(sin(focus.az-e.heading),cos(focus.az-e.heading));
 const change=quiet?delta:clamp(delta*(1-exp(-9*dt)),-2.95*dt,2.95*dt);
 e.heading+=change;shot.yaw=e.heading;
 e.yaw=e.bank=0;
}
function trailView(v,e,angle,dip){
 const shot=v.trailScene;
 if(!shot){
  const back=v.trailReturn;
  if(!back)return null;
  const k=quiet?0:ramp(.65,0,e.age-back.at);
  if(!k){v.trailReturn=null;return null}
  const ref=back.to??back.angle;
  back.to=ref+atan2(sin(angle-ref),cos(angle-ref));
  return {angle:mix(back.to,back.angle,k),dip:mix(dip,back.dip,k),weight:k*back.weight};
 }
 const k=quiet?1:ramp(0,.64,e.age-shot.at);
 const error=atan2(sin(e.heading-angle),cos(e.heading-angle));
 return shot.view={angle:angle+error*k,dip:mix(dip,trailFocus(v,e,shot).dip,k),weight:k};
}
// The two introductory demonstrations pause. The small field guide stays
// with the game between opportunities and never pauses the flight.
const trailLesson=$('#trailLesson'),rideBrief=$('#rideBrief');
const rideGuide=$('#rideGuide'),dismissRideTip=$('#dismissRideTip');
let briefing=null;
// Fit between the HUD controls, or tuck under Leave ride on narrow phones.
// Measure only on layout changes. The moth card doubles as a thumb control.
function dockRideBrief(){
 if(rideBrief.hidden||rideBrief.classList.contains('catchMode'))return;
 const bounds=id=>$(id).getBoundingClientRect();
 const quest=bounds('#questHud'),take=bounds('#leaveRide'),zoom=bounds('#activeGame');
 const nav=bounds('header nav'),touch=compactFlight();
 let top=nav.top,left=Math.max(quest.right,bounds('#location').right,bounds('#stats').right)+6,right=nav.left-6;
 if(right-left<238){
  right=Math.min(zoom.left,bounds('#chart').left)-6;
  top=nav.bottom+5;
  if(right-left<238){
   top=Math.max(top,quest.bottom+5,take.bottom+5);
   // The AMS shell has its own retract and refresh tabs on the left.
   left=Math.max(touch&&window.ams?27:5,take.left+5);
   if(right-left<198){top=Math.max(top,zoom.bottom+5);right=innerWidth-6}
  }
 }
 const width=Math.min(touch?330:360,right-left);
 rideBrief.style.setProperty('--tip-x',Math.round(clamp((innerWidth-width)/2,left,right-width))+'px');
 rideBrief.style.setProperty('--tip-y',Math.ceil(top)+'px');
 rideBrief.style.setProperty('--tip-width',Math.floor(width)+'px');
}
const rideLayout=new ResizeObserver(dockRideBrief);
for(const el of [document.documentElement,$('#questHud'),leaveButton,$('#chart'),gameBadge,$('header nav'),$('#location'),$('#stats')])rideLayout.observe(el);
function hideRideBrief(){
 if(!briefing)return;
 briefing=null;rideBrief.hidden=true;
}
function setRideGuide(r,id){
 r.guide=id;
 const catchMode=briefing?.id==='sun-moth'&&!briefing.shift;
 rideBrief.classList.toggle('catchMode',catchMode);
 rideGuide.title=catchMode?'Catch when the ring turns gold':'Highlight the next move while you play';
 if(catchMode){
  rideGuide.removeAttribute('aria-pressed');
  $('#guideLabel').textContent=controls.input==='touch'?'Catch':'Catch · F';
  return;
 }
 rideGuide.setAttribute('aria-pressed',String(!!id));
 $('#guideLabel').textContent=id?'Guide on':'Guide me';
}
rideGuide.onclick=()=>{
 const r=g.bay?.threadFlight;
 if(!r||!briefing||paused)return;
 if(briefing.id==='sun-moth'&&!briefing.shift){
  if(briefing===r.moth&&!mothButton.hidden&&rideInput('f','card'))rideInput('f','card',true);
 }else setRideGuide(r,r.guide?null:briefing.id);
 canvas.focus({preventScroll:true});
};
dismissRideTip.onclick=()=>{
 const r=g.bay?.threadFlight;
 if(!r||!briefing||paused)return;
 const {id}=briefing;
 hiddenRideTips.add(id);save('rideTipHidden-'+id,1);
 r.guide=null;hideRideGhost();hideRideBrief();
 canvas.focus({preventScroll:true});
};
function previewRide(r){
 const m=r.moth??rideSet?.tip;
 if(!m||hiddenRideTips.has(m.id)||r.boarding||r.needsSwoop){
  hideRideBrief();return false;
 }
 if(briefing!==m){
  briefing=m;
  const [name]=trailGames[m.id];
  rideBrief.querySelector('strong').textContent=name;
  $('#rideRound').textContent=m.rank?'Lv '+m.rank:m.round+'/'+rideRounds;
  $('#rideInstructions').textContent=rideHint(m);
  dismissRideTip.setAttribute('aria-label','Hide '+name+' tip until reset in Settings');
  setRideGuide(r,r.guide===m.id?m.id:null);
  const ctx=rideBrief.querySelector('canvas').getContext('2d');
  ctx.clearRect(0,0,96,96);rideMedal(ctx,m.id,48,48,1.5);
  rideBrief.hidden=false;
  dockRideBrief();
 }
 return r.guide===m.id;
}
function teachTrail(m){
 const mechanic=m.id;
 if(m.introduced||paused||mode!=='fly'||hiddenRideTips.has(mechanic)||lessonsSeen(mechanic)>=2)return;
 if(document.querySelector('dialog[open]'))return;
 m.introduced=true;
 paused=true;controls.reset(true);volume(false);cancelAnimationFrame(frame);
 trailLesson.dataset.mechanic=mechanic;
 showRideLesson(m);
 trailLesson.showModal();
}
function continueTrail(){
 if(!trailLesson.open)return;
 const key=trailLesson.dataset.mechanic;
 const count=min(2,lessonsSeen(key)+1);
 rideKnown.add(key);rideLessons.set(key,count);rideTaught=rideCount;save('trailLesson-'+key,count);
 trailLesson.close();resume();
}
$('#rideContinue').onclick=continueTrail;
$('#rideScenic').onclick=()=>{
 setRideMode(0);trailLesson.close();resume();
 flyReceipt(g.bay,'Games off · Tap the medal by the map',true,true);
};
trailLesson.oncancel=event=>{event.preventDefault();continueTrail()};
trailLesson.onkeydown=event=>{
 event.stopPropagation();
 if(!event.ctrlKey&&!event.altKey&&!event.metaKey&&event.key.toLowerCase()==='f'){
  event.preventDefault();if(!event.repeat)continueTrail();
 }
};
function eligibleTrail(v,e,q){
 return q?.show&&!q.near&&!v.pilot&&!v.outside&&!v.trainView&&!e.coach&&!e.dodge;
}
// Hold a distance along the lit strip, independent of screen coordinates.
// The frame only pulls the pin along the trail once it leaves the inset.
let rideDock=null;
function hideRideAction(){
 rideDock=null;
 if(!trailButton.hidden)trailButton.hidden=true;
}
const ridePins=[],rideEnds=[{},{}],rideWorld={},rideBolt={};
function ridePin(v,e,strip,old){
 const {path,first,end,reveal,tip}=strip;
 const {way}=path;
 const fade=min(1.2,.16*(strip.span.y-strip.span.x));
 const from=strip.span.x+fade,to=min(reveal+1,strip.span.y-fade);
 let cx=old?.px??w*.5,cy=old?.py??h*.413;
 function project(i,b){
  const pt=way[i],k=path.length==null?0:ramp(9,0,path.length-pt.d);
  b.wx=rideWorld.x=pt.x+tip.x*k;b.wy=rideWorld.y=pt.y+tip.y*k;b.ws=rideWorld.s=pt.s-tip.z*k;
  world.locate(rideWorld,b);
 }
 const attached=old?.path===path&&old.index>first&&old.index<=end&&old.arc>=from&&old.arc<=to;
 if(attached){
  const i=old.index,a=rideEnds[0],b=rideEnds[1],pin=rideBolt;
  project(i-1,a);project(i,b);
  const t=clamp((old.arc-way[i-1].arc)/max(.000001,way[i].arc-way[i-1].arc));
  const depth=mix(a.depth,b.depth,t);
  if(depth>1.32&&depth<85){
   const px=mix(a.x*a.depth,b.x*b.depth,t)/depth,py=mix(a.y*a.depth,b.y*b.depth,t)/depth;
   // Keep room for the pill and its leader on either side in portrait.
   // The small extra margin on release prevents chatter along the edge.
   const side=min(.36*w,max(.21*w,old.half*2-old.tall+32));
   const tx=clamp(px,side,w-side),ty=clamp(py,h*.26,h*.67);
   const dx=b.x*b.depth-a.x*a.depth-px*(b.depth-a.depth);
   const dy=b.y*b.depth-a.y*a.depth-py*(b.depth-a.depth);
   if(abs(tx-px)<2&&abs(ty-py)<2&&dx*dx+dy*dy>.0001){
    pin.x=mix(a.wx,b.wx,t);pin.y=mix(a.wy,b.wy,t);pin.s=mix(a.ws,b.ws,t);
    if(rideVisible(v,e,pin,world.locate.eye)){
     pin.px=px;pin.py=py;pin.arc=old.arc;pin.index=i;pin.dx=dx;pin.dy=dy;
     return pin;
    }
   }
   // Use the nearest edge as a handle. Don't haul the pin back to centre
   // when a straight trail is moving sideways with the camera.
   const pull=quiet?1:1-exp(-16*clamp(e.age-old.age,0,.1));
   cx=mix(old.px,tx,pull);cy=mix(old.py,ty,pull);
  }
 }
 // Clip in homogeneous screen space. This also catches a segment crossing
 // the viewport even when both endpoints are outside it or one is behind.
 let lo,hi;
 function clip(a,b){
  if(a<0&&b<0)return false;
  if(a<0)lo=max(lo,a/(a-b));
  else if(b<0)hi=min(hi,a/(a-b));
  return lo<=hi;
 }
 const pad=old?9:17;
 // A pin above the top HUD or below the controls can leave the pill
 // nowhere to go. Clip to the reach of its leader before picking a bend.
 const ceiling=max(pad,min(98,h*.19)-46),base=h-max(pad,min(94,h*.21)-46);
 let count=0,lastBin=-1;
 for(let i=first;i<=end;i++){
  const pt=way[i],b=rideEnds[i&1],a=rideEnds[1-(i&1)];
  project(i,b);
  b.x*=b.depth;b.y*=b.depth;
  if(i===first)continue;
  const arc=way[i-1].arc,span=pt.arc-arc;
  if(arc>to)break;
  if(pt.arc<from)continue;
  lo=max(0,(from-arc)/max(.0001,span));hi=min(1,(to-arc)/max(.0001,span));
  if(lo>hi)continue;
  const u=a.depth,z=b.depth;
  if(!clip(u-1.32,z-1.32)||!clip(85-u,85-z)||
     !clip(a.x-pad*u,b.x-pad*z)||!clip((w-pad)*u-a.x,(w-pad)*z-b.x)||
     !clip(a.y-ceiling*u,b.y-ceiling*z)||!clip(base*u-a.y,base*z-b.y))continue;
  const near=mix(u,z,lo),far=mix(u,z,hi);
  const x=mix(a.x,b.x,lo)/near,y=mix(a.y,b.y,lo)/near;
  const dx=mix(a.x,b.x,hi)/far-x,dy=mix(a.y,b.y,hi)/far-y;
  const len=dx*dx+dy*dy;
  if(!(len>.001))continue;
  const along=clamp(((cx-x)*dx+(cy-y)*dy)/len);
  const px=x+dx*along,py=y+dy*along;
  const t=mix(lo,hi,along*near/mix(far,near,along));
  const at=arc+span*t;
  // At crossings stay on the same bend until another is clearly closer.
  const bias=old?.path===path?min(52,abs(at-old.arc)*2):0;
  const score=(px-cx)**2+(py-cy)**2+bias*bias;
  const bin=i>>3;
  if(bin!==lastBin){lastBin=bin;ridePins[count]??={};ridePins[count++].score=Infinity}
  const pin=ridePins[count-1];
  if(score>=pin.score)continue;
  pin.score=score;pin.px=px;pin.py=py;pin.arc=at;
  pin.dx=dx;pin.dy=dy;pin.index=i;
  pin.x=mix(a.wx,b.wx,t);pin.y=mix(a.wy,b.wy,t);pin.s=mix(a.ws,b.ws,t);
 }
 // Limit line-of-sight tests even when the whole path is behind a ridge.
 for(let n=0;n<min(6,count);n++){
  let best=null;
  for(let i=0;i<count;i++)if(!best||ridePins[i].score<best.score)best=ridePins[i];
  if(!best||!Number.isFinite(best.score))break;
  if(rideVisible(v,e,best,world.locate.eye))return best;
  best.score=Infinity;
 }
 return null;
}
function dockRideAction(v,e,a,caption){
 const q=v.firefly,strip=world?.locate.ribbon;
 if(!strip||strip.power<.09||v.threadFlight||v.trailScene||!eligibleTrail(v,e,q))return hideRideAction();
 const old=rideDock?.q===q&&rideDock.w===w&&rideDock.h===h?rideDock:null;
 const pin=ridePin(v,e,strip,old);
 if(!pin)return hideRideAction();
 if(trailButton.hidden)trailButton.hidden=false;
 const half=old?.half||trailButton.offsetWidth/2,tall=old?.tall||trailButton.offsetHeight/2;
 if(!half)return hideRideAction();
 const {px,py,dx,dy}=pin;
 const len=hypot(dx,dy),nx=-dy/len,ny=dx/len;
 const arm=half-tall,gap=tall+18;
 const margin=compactFlight()?9:14;
 const top=tall+min(98,h*.19),bottom=h-tall-min(94,h*.21);
 // Prefer the same side of the line. At tight bends the callout can
 // swing above or below the pin instead of jumping through the glider.
 let x,y,cost=Infinity;
 function offer(ux,uy){
  const tx=clamp(px+arm*clamp(ux*1.4,-1,1)+gap*ux,half+margin,w-half-margin);
  const ty=clamp(py+gap*uy,top,bottom);
  const distance=hypot(max(0,abs(px-tx)-arm),ty-py)-tall;
  if(distance>60||distance<5)return;
  const clear=abs((tx-px)*nx+(ty-py)*ny)-arm*abs(nx)-tall;
  const blocked=abs(tx-a.x)<half+a.s*.8+6&&abs(ty-a.y)<tall+a.s*.58+6;
  const text=caption&&tx-half<caption.right+4&&tx+half>caption.left-4&&ty+tall>caption.top-4&&ty-tall<caption.bottom+4;
  const score=(blocked||text?300:0)+max(0,12-clear)*2+abs(distance-18)
   +(old ? .96*hypot(tx-px-old.x+old.px,ty-py-old.y+old.py):.36*hypot(tx-w*.5,ty-h*.41));
  if(score<cost){x=tx;y=ty;cost=score}
 }
 offer(nx,ny);offer(-nx,-ny);offer(0,-1);offer(0,1);offer(1,0);offer(-1,0);
 if(!Number.isFinite(cost))return hideRideAction();
 if(old){
  // The pin stays exact. Let the short leader absorb fine vibration,
  // limiting its stretch even during a fast turn or a dropped frame.
  const dt=clamp(e.age-old.age,0,.1),mx=px-old.px,my=py-old.py;
  if(hypot(mx,my)>max(46,min(w,h)*.088,dt*w*1.9))return hideRideAction();
  const held=trailButton.matches(':active,:focus-visible')||(!compactFlight()&&trailButton.matches(':hover'));
  const move=hypot(x-old.x,y-old.y);
  if(move<.75||held&&move<16){
   x=old.x;y=old.y;
  }else if(!quiet){
   const f=1-exp(-dt*15);
   const lagX=old.lagX||0,lagY=old.lagY||0;
   old.lagX=clamp((lagX+mx)*(1-f),-13,13);
   old.lagY=clamp((lagY+my)*(1-f),-13,13);
   const ox=old.x-old.px+lagX,oy=old.y-old.py+lagY;
   if(ox*(x-px)<0&&abs(oy)<tall+9&&abs(y-py)<tall){
    const above=abs(oy)>4?oy<0:py<a.y;
    y=py+(above&&py-gap>=top||py+gap>bottom?-gap:gap);
   }
   const turn=min(1-exp(-dt*10),dt*580/max(1,hypot(x-px-ox,y-py-oy)));
   x=px+mix(ox,x-px,turn)-old.lagX;
   y=py+mix(oy,y-py,turn)-old.lagY;
  }
 }
 x=clamp(x,half+margin,w-half-margin);y=clamp(y,top,bottom);
 // When the available side changes, swing around the pin instead of
 // travelling straight through it. Keep space between the pin and rim.
 const side=max(0,abs(px-x)-arm),r=tall+9,radial=hypot(side,py-y);
 if(radial<r){
  // Follow the rounded endcap while changing sides. A vertical push
  // alone can snap several pixels on an almost horizontal tether.
  if(side>0){
   const nx=px+Math.sign(x-px)*(arm+r*side/radial);
   if(nx>=half+margin&&nx<=w-half-margin)x=nx;
  }
  const lift=sqrt(max(0,r*r-max(0,abs(px-x)-arm)**2));
  const above=abs(py-y)>2?py>y:py>h*.37;
  y=above&&py-lift>=top||py+lift>bottom?py-lift:py+lift;
 }
 if(y<top||y>bottom||hypot(max(0,abs(px-x)-arm),py-y)>tall+58)return hideRideAction();
 const d=old||{};
 d.q=q;d.w=w;d.h=h;d.half=half;d.tall=tall;d.path=strip.path;d.arc=pin.arc;
 d.age=e.age;d.px=px;d.py=py;d.index=pin.index;
 d.left=x-half;d.right=x+half;d.top=y-tall;d.bottom=y+tall;
 if(d.x!==x||d.y!==y)trailButton.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
 d.x=x;d.y=y;rideDock=d;
 c.save();
 c.lineCap='round';
 line(px,py,x,y,'#281736a3',4);
 line(px,py,x,y,'#ffebac',1.8);
 circle(px,py,4.1,'#fff5c4','#915732',1.3);
 c.restore();
}
function clearTrailStep(e,a,b){
 const hit={t:2},dx=b.x-a.x,ds=b.s-a.s,dy=b.y-a.y;
 airContact(flightCharts.get(region.id)?.cells,a.x,a.s,a.y,dx,ds,dy,hit);
 if(hit.t<=1)return false;
 groundContact(e.chart,a.x,a.s,a.y,dx,ds,dy,hit,true);
 return hit.t>1;
}
// A pickup can be underneath a pier, or the pilot can start on a roof.
// If the join would cut through a deck, slip out at the current height
// before laying the next stretch. Only search on obstructed joins.
function trailOpening(e,start){
 if(clearTrailStep(e,e,{x:e.x,s:e.s,y:start.y}))return null;
 for(const d of [3,6,10,16])for(let j=0;j<12;j++){
  const a=e.heading+(j%2?-1:1)*Math.ceil(j/2)*PI/6;
  const p={x:e.x+d*sin(a),s:e.s+d*cos(a),y:e.y};
  if(clearTrailStep(e,e,p)&&clearTrailStep(e,p,{...p,y:start.y}))return p;
 }
 return null;
}
// A new cue is created for every pickup and for the return to the giver.
// Keep the ride, speed, moth streak and camera alive across those changes.
function trailLeg(v,e,q,r){
 keepGame(r.moth);
 // Hold the original heading until the tail is clear of an arch, then
 // pick up the next leg. A turn at the centre can hit the underside.
 const last=r.q;
 if(last?.phase===WORK&&q.phase===RETURN&&last.task===q.task)trailResult(v,e,last);
 if(last&&!last.desk&&last.site.kind==='arches'&&last!==q){
  const t=last.p.angle,sn=sin(t),cs=cos(t);
  const d=(last.path.p.x-last.p.x)*sn+(last.path.p.s-last.p.s)*cs>0?7:-7;
  // Some spans back directly onto another structure. In that case
  // double back through the clear opening instead of climbing into it.
  for(const run of [d,-d]){
   const p={x:last.p.x+run*sn,s:last.p.s+run*cs,y:last.p.y};
   if(clearTrailStep(e,e,p)){r.exit=p;break}
  }
 }
 if(q.kind==='ticket'){
  const station=railStops[v.region.id],track=railway.at(station.berth-express.pitch);
  const pose={...track,...localPosition(track)};
  // Stand off on the platform side, already lined up with the first
  // coach. Board only during the real stop, without changing its clock.
  q.berth=railFrame(pose,0,station.side*7.8);
  q.window=railFrame(pose,0,-station.side*4.6);
  q.train=q.path=null;q.p=q.berth;
 }
 const prior=q.path,near=prior?.way[prior.index];
 if(!near||hypot(near.x-e.x,near.s-e.s)>.22||prior.index>=prior.last)
  q.path=layFireflyPath(v,e,q);
 const path=q.path,i=path.index,start=path.way[i],arc=start.arc;
 if(!r.exit&&abs(e.y-start.y)>.1)r.exit=trailOpening(e,start);
 Object.assign(r,{q,path,i,arc,entry:e.y-start.y,moth:null,finishAt:null,loop:false,boarding:false,needsSwoop:false,
  next:arc+min(22,max(10,(path.length-start.d)*.6))});
 hideRideGame();
}
function trailHud(v,e){
 const ride=v.threadFlight,q=v.firefly;
 if(v.trailArrival&&(!q?.near||v.trailArrival!==v.quest))v.trailArrival=null;
 if(ride){
  if(q?.near&&q.phase===RETURN&&q.task===ride.q.task&&q.task===v.byId.home)v.trailArrival=q.task;
  if(!q||ride.q.task!==q.task||v.pilot||v.trainView||v.outside||e.coach&&!ride.boarding||v.handoff||q.near)
   leaveTrail(v,e);
  else if(ride.q!==q)trailLeg(v,e,q,ride);
 }
 const shot=v.trailScene;
 if(shot){
  // After the final signature the festival can still play even if the
  // journal is empty or automatic tracking is switched off.
  const done=!shot.task?e.age-shot.at>=5:!q||q.task!==shot.task||q.near||
   !shot.ride&&!v.handoff&&questRows.hidden&&!eligibleTrail(v,e,q);
  if(done||shot.task!==v.quest||v.pilot||v.trainView||v.outside)endTrailScene(v);
 }
 const ready=sceneReady(v,e);
 if(resumeTrail.hidden===ready){
  resumeTrail.hidden=!ready;
  if(ready&&!quiet)resumeTrail.animate?.([{opacity:0,scale:'.94'},{opacity:1,scale:'1'}],{duration:225,easing:'ease-out'});
 }
 const active=!!v.threadFlight;
 $('#drift').classList.toggle('gateHelp',!!v.threadFlight?.needsSwoop);
 const hide=active||!!v.trailScene||!eligibleTrail(v,e,q);
 if(hide)hideRideAction();
 if(leaveButton.hidden===active)leaveButton.hidden=!active;
}
function leaveTrail(v,e,message){
 endTrailScene(v);
 if(!v.threadFlight)return;
 if(v.threadFlight.q.berth){
  const q=v.threadFlight.q;q.berth=q.path=null;
 }
 keepGame(v.threadFlight.moth);
 v.threadFlight=null;hideRideGame();refreshRideGear(e);paintGameBadge();
 e.target=e.y;e.aimPitch=0;e.vertical=0;e.speed=e.dy=0;
 if(message)flyReceipt(v,message,true,true);
}
function rideAction(leave){
 const v=g.bay,e=g.coast;
 if(!v||paused||mode!=='fly'||!questRows.hidden)return;
 canvas.focus({preventScroll:true});
 if(leave!==!!v.threadFlight)return;
 if(leave){leaveTrail(v,e);trailHud(v,e);return}
 if(v.trailScene)return;
 updateFirefly(v,e);
 const q=v.firefly;
 if(!eligibleTrail(v,e,q))return;
 startTrail(v,e,q);
}
function startTrail(v,e,q){
 endTrailScene(v);v.trailArrival=null;
 controls.reset();v.launched=true;
 // The tracker already names the destination. Clear that one duplicate
 // speech bubble so it cannot cover the first catch on a small screen.
 if(q.desk&&v.say?.text===visitHint(v,q.site))v.say=null;
 e.push=e.speed=e.yaw=e.dy=e.vertical=e.aimPitch=0;e.heldPitch=null;e.reverse=false;
 const ride={speed:0,chain:0,number:0};
 trailLeg(v,e,q,ride);
 v.threadFlight=ride;refreshRideGear(e);
 trailHud(v,e);
 bell(4);
}
function toggleTrail(){
 if(g.bay?.trailScene&&!g.bay.threadFlight){continueTrailScene();return}
 rideAction(!!g.bay?.threadFlight);
}
trailButton.onclick=()=>rideAction(false);
leaveButton.onclick=()=>rideAction(true);
function trailPoint(path,arc,i){
 const w=path.way;
 while(i>0&&arc<w[i].arc)i--;
 while(i<path.last-1&&w[i+1].arc<arc)i++;
 const a=w[i],b=w[i+1],lo=w[i-1]||a,hi=i+1<path.last?w[i+2]:b;
 const d=max(.0001,b.arc-a.arc),k=clamp((arc-a.arc)/d);
 // A shared tangent on either side of each light removes the little
 // hinges from the path. Limit departures from the surveyed segment to
 // well inside its clearance. clearPassage still sweeps every step.
 const l=d/max(.0001,b.arc-lo.arc),h=d/max(.0001,hi.arc-a.arc);
 const curve=key=>{
  const delta=b[key]-a[key];
  const into=l*(b[key]-lo[key])-delta,out=h*(hi[key]-a[key])-delta;
  return a[key]+k*delta+clamp(k*(1-k)*((1-k)*into-k*out),-.038,.038);
 };
 return {x:curve('x'),s:curve('s'),y:curve('y'),i};
}
// Keep the turn direction across the ±π seam. A noisy tangent just
// behind the tail must not reverse a bank on every simulation step.
function steerTrail(e,r,heading,dt){
 let delta=atan2(sin(heading-e.heading),cos(heading-e.heading));
 if(abs(delta)>2.81&&r.turnSide&&delta*r.turnSide<0)delta+=r.turnSide*TAU;
 r.turnSide=abs(delta)>.55?Math.sign(delta):0;
 const change=clamp(delta*(1-exp(-9*dt)),-2.08*dt,2.08*dt);
 e.heading+=change;
 e.yaw=mix(e.yaw,change/dt,1-exp(-7*dt));
 return abs(delta);
}
// Final metre corrections, hovering and companion circuits all move the
// real plane and go through the same contact and mission checks as steering.
function approachTrail(v,e,prev,r,dt,p,rate,rail){
 const x=p.x-e.x,s=p.s-e.s,d=hypot(x,s),a=d>.01?atan2(x,s):e.heading;
 const turn=steerTrail(e,r,a,dt);
 r.gaze={angle:a,pitch:clamp(atan2(p.y-e.y,max(2,d)),-.48,.48)};
 const k=min(1,dt*rate/max(.001,d))*ramp(1.57,.24,abs(turn));
 const here={x:e.x+x*k,s:e.s+s*k};
 r.cruise=rate*chartMetres;
 let height=e.y+clamp(p.y-e.y,-6*dt,6*dt);
 if(!r.q.desk&&r.q.site.kind==='flock'&&height<e.y){
  // The moving ray can dive under the viaduct after the last surveyed
  // point. Follow above the span until there's room to descend clear.
  const lead=min(1,1.2/max(.001,d));
  const down={x:e.x+x*lead,s:e.s+s*lead,y:max(p.y,e.y-.65)};
  if(!clearTrailStep(e,e,down)||!clearTrailStep(e,e,{...here,y:height}))height=e.y;
 }
 moveOnTrail(v,e,prev,r,here,height,dt,rail);
 r.speed=e.speed/chartMetres;
 return true;
}
function circleTrail(v,e,prev,r,dt){
 const q=r.q,p=q.p;
 keepGame(r.moth);r.loop=true;r.moth=null;
 if(q.kind==='clock'){
  const a=atan2(e.x-p.x,e.s-p.s),sign=(v.log.turns?.[q.task.id]||0)<0?-1:1;
  const angle=a+sign*.31;
  return approachTrail(v,e,prev,r,dt,{x:p.x+8.5*sin(angle),s:p.s+8.5*cos(angle),y:p.y-.96},e.slow||rideMode?3:7.5);
 }
 // Meet the ray just above the surface, then match its heading and pace.
 const next=flightPoint('ray',0,0,e.b,seaTime()+.68);
 const d=hypot(e.x-p.x,e.s-p.s),rate=hypot(next.x-p.x,next.s-p.s)/.68;
 // Follow a wing above the ray. The ray can slip beneath the lip of a
 // landing or a pier. Only climb when the entire approach is clear.
 const wing={...next,y:next.y+1.1};
 return approachTrail(v,e,prev,r,dt,clearTrailStep(e,e,wing)?wing:next,min(10.7,rate+d*.94));
}
function finishTrailLeg(v,e,prev,r,dt){
 const q=r.q;
 r.finishAt??=e.age;
 if(e.age-r.finishAt>12){
  q.path=null;leaveTrail(v,e,'Take the controls · Look for an opening');return true;
 }
 return approachTrail(v,e,prev,r,dt,q.p,3);
}
// Games borrow Relax for this ride only. The pilot’s saved gear stays intact.
const trailCruise=glideSpeed*.85,trailSlow=30;
function trailGear(e,r){
 if(e.slow||rideMode)return trailSlow;
 if(r.quietPass)return slowFlight;
 if(e.rush)return sprintSpeed;
 return trailCruise;
}
function flyTrail(e,prev,rail,drive,pace,dt){
 if(dt<=0)return true;
 const v=g.bay,r=v.threadFlight,{q}=r;
 if(drive||e.heave||e.strafe||e.turn||e.lift||e.dodge||e.heldPitch||v.pilot||
    v.firefly!==q||e.coach&&!r.boarding||v.trainView||v.outside||v.handoff){
  leaveTrail(v,e);return false;
 }
 if(v.trailScene)return true;
 if(r.exit){
  if(hypot(r.exit.x-e.x,r.exit.s-e.s)>.28)
   return approachTrail(v,e,prev,r,dt,r.exit,8);
  r.exit=null;q.path=null;
  trailLeg(v,e,q,r);
  return flyTrail(e,prev,rail,drive,pace,dt);
 }
 // Streamed timber can arrive after the previous frame's HUD pass.
 // Survey before the aircraft moves, even when the line is hidden.
 if(!r.loop&&trailObstructed(r.path,v.region.id))refreshThread(v,e,q,r);
 const path=r.path,w=path.way;
 if(path.last<path.count&&w[path.last].arc-r.arc<90)path.extend(w[r.i].d+156);
 const remaining=path.last===path.count?max(0,w[path.last].arc-r.arc):Infinity;
 const hover=!q.desk&&q.site.kind==='garden'&&q.index===1;
 const boost=!q.desk&&(q.site.kind==='swift'||q.site.kind==='garden'&&q.index===2);
 r.quietPass=!q.desk&&q.site.kind==='hush'&&remaining<16;
 if(q.near){leaveTrail(v,e);return true}
 if(r.loop||q.kind==='clock'&&q.distance<9.2)return circleTrail(v,e,prev,r,dt);
 if(!q.desk&&q.site.kind==='flock'&&(q.distance<12||remaining<4)){
  // A ray can be directly below a viaduct. Stay on the surveyed
  // descent until a pursuit can start clear of the deck and bank.
  const ray=flightPoint('ray',0,0,e.b,seaTime()+.68);
  if(abs(e.y-ray.y)<1.24&&clearTrailStep(e,e,ray))return circleTrail(v,e,prev,r,dt);
 }
 const train=q.berth&&platformTime(railStops[v.region.id],4);
 if(train&&(remaining<.12||r.boarding)){
  if(r.boarding||train.delay<-.46){
   keepGame(r.moth);r.boarding=true;r.moth=null;
   return approachTrail(v,e,prev,r,dt,q.window,5.9,rail);
  }
  return approachTrail(v,e,prev,r,dt,q.berth,4);
 }
 if(rail?.corridor&&!rail.cover&&abs(rail.z)<2.5&&abs(rail.x)<4){
  // Let a passing service clear the line without cancelling the ride.
  r.speed=e.speed=0;return true;
 }
 // Reaching the last sample isn't a pickup. Let the normal swept hit
 // tests decide, including the signed crossing of an arch or garden gate.
 // Stay on the approach to a required boost gate while Relax is on.
 // Leave enough runway to launch even if the last charge is cooling.
 const locked=e.slow&&!rideMode;
 r.needsSwoop=boost&&locked&&remaining<8.5;
 if(boost&&!locked&&!e.burst&&!e.recharge&&remaining<8.5)roamBurst(true);
 if(boost&&!e.burst&&(locked||e.recharge)&&remaining<=5){
  r.speed=r.cruise=e.speed=g.speed=0;return true;
 }
 if(remaining<.0001)return finishTrailLeg(v,e,prev,r,dt);

 // Anticipate bends. Follow arc length, so a climb costs time instead
 // of adding a vertical jolt. Turn on the spot before launching astern.
 const behind=trailPoint(path,r.arc-1,r.i),look=trailPoint(path,r.arc+2.2,r.i);
 const far=trailPoint(path,r.arc+6.5,r.i);
 const heading=atan2(look.x-behind.x,look.s-behind.s);
 const delta=steerTrail(e,r,heading,dt);
 const ahead=atan2(far.x-look.x,far.s-look.s);
 const bend=hypot(far.x-look.x,far.s-look.s)<.1?0:
  ramp(.18,1.84,abs(atan2(sin(ahead-heading),cos(ahead-heading))));
 r.gaze={angle:atan2(far.x-e.x,far.s-e.s),
  pitch:atan2(far.y-behind.y,hypot(far.x-behind.x,far.s-behind.s))};
 const dive=ramp(.56,1.52,e.y-look.y);
 const cruise=trailGear(e,r)/chartMetres;
 // Relax holds its speed along the curve, including in gusts. The
 // final docking, alignment and clearance checks below still apply.
 let speed=e.slow||rideMode?cruise:cruise*pace*(1-.29*bend)*(1-.32*dive);
 if(q.desk||q.parcel||hover)speed=min(speed,sqrt(20*max(.08,remaining-(q.desk?5.3:0))));
 // Ease into a boost gate as the existing Swoop charge comes back.
 if(train&&train.delay>0&&remaining<100)speed=min(speed,max(.1,remaining/(train.delay+.6)));
 if(r.needsSwoop)speed=min(speed,max(.2,(remaining-5)*1.6));
 if(boost&&e.recharge&&(!e.burst||remaining>e.burst*cruise*.74))
  speed=min(speed,max(.18,(remaining-3.5)/(e.recharge+e.burst)));
 const k=(e.slow||rideMode?1:1-.24*ramp(.21,1.17,delta))*ramp(1.63,.99,delta);
 const target=speed*k;
 r.cruise=target*chartMetres;
 r.speed=mix(r.speed,target,1-exp(-dt*(target>r.speed?3.2:5.4)));
 // Bleed off an initial height difference gently. Start climbing
 // before moving forward if the first lights are already on a ridge.
 // Slow the last metre of the merge to avoid a hard pitch change.
 const correction=clamp(r.entry*4,-6,7);
 r.entry-=correction*dt;
 if(abs(r.entry)<.003)r.entry=0;
 const join=ramp(-.14,-.02,r.entry)*ramp(7,2,r.entry);
 r.arc+=min(remaining,r.speed*dt*join);
 const p=trailPoint(path,r.arc,r.i);
 r.i=path.index=p.i;
 const y=p.y+r.entry;
 return moveOnTrail(v,e,prev,r,p,y,dt);
}
function moveOnTrail(v,e,prev,r,p,y,dt,rail){
 const q=r.q;
 e.x=p.x;e.s=p.s;e.blocked=false;
 e.chart.update(e);
 // Runtime sweep is independent of planning. Streaming a new building,
 // changing the route or meeting a train must never teleport the fold.
 if(rail){
  e.target=y;railPass(e,rail,dt);
  freeClearance(e,prev,rail,dt);
  if(rail.exit)r.exit=q.window;
 }else e.y=e.target=clearPassage(e,prev,clamp(y,.49,83),true);
 if(e.blocked&&e.contact==='tree'&&!r.loop&&!r.boarding&&e.age>=(r.retryTree??0)){
  r.retryTree=e.age+1;
  refreshThread(v,e,q,r);
  return true;
 }
 if(e.blocked||y>83){
  q.path=null;leaveTrail(v,e,'Take the controls · Look for an opening');return true;
 }
 e.speed=hypot(e.x-prev.x,e.s-prev.s,e.y-prev.y)*chartMetres/dt;
 e.dy=mix(e.dy,(e.y-prev.y)*chartMetres/dt,1-exp(-8*dt));
 e.bank=mix(e.bank,e.yaw*.36,1-exp(-7*dt));
 e.look=mix(e.look,clamp(e.dy/41,-.68,.68),1-exp(-7*dt));
 g.speed=e.speed/depthUnits;
 if(!r.loop)updateMoth(v,e,r,q.desk?talkRange:4.3,dt);
 return true;
}

// Give the toy the extra time, not the aircraft. It flies a few lights
// ahead during longer patterns, then lets the player overtake it.
function playWindow(m){
 const beat=m.id==='post'||m.id==='owlets'||m.id==='stars'?2.9:m.id==='seal'||m.id==='bells'?2.35:1.55;
 return max(8,3.5+beat*m.goal);
}
function carryMoth(e,r,stop){
 const m=r.moth;
 if(!m?.started||m.caught!=null||r.next-r.arc>9)return;
 const path=r.path,left=playWindow(m)-(m.elapsed||0);
 if(left<=0)return;
 const arc=min(path.way[path.last].arc-stop-1,r.arc+min(9,left*trailSlow/chartMetres));
 if(arc<=r.next)return;
 r.next=arc;
 const p=trailPoint(path,arc,r.i),q=trailPoint(path,arc+.54,p.i);
 m.angle=atan2(q.x-p.x,q.s-p.s);
 m.hub=p;
 m.origin=p.x+1.62*m.side*cos(m.angle);
 m.edge=p.s-1.62*m.side*sin(m.angle);
 m.bed=max(p.y+.46,e.chart.floorAt(m.origin,m.edge,true,true,true)+.52);
 if(m.bed>p.y+2){m.bed=p.y+.46;m.origin=p.x;m.edge=p.s}
}
function updateMoth(v,e,r,stop,dt){
 if(!rideMode||r.boarding||r.needsSwoop){keepGame(r.moth);r.moth=null;return}
 const {path}=r;
 stepRideGame(v,e,r,dt);
 carryMoth(e,r,stop);
 if(r.moth&&(r.moth.caught!=null?e.age-r.moth.caught>.45:r.arc>r.next+1)){
  if(r.moth.caught==null&&r.moth.started){
   settleRound(r.moth,false);
   r.chain=0;r.misses=min(3,(r.misses||0)+1);
  }
  r.moth=null;r.number++;
  r.next=max(r.arc+36,r.next+36+10*sin(r.number*35.2+path.p.x))+(r.misses||0)*15;
 }
 if(!r.moth&&r.speed>=1&&r.next-r.arc<=24&&r.entry<=2&&
    r.next+max(6,stop+1)<=path.way[path.last].arc)placeMoth(v,e,r);
 if(r.moth&&r.moth.caught==null){
  const m=r.moth;
  // Flutter in from the verge during the last few metres. Keep the
  // target within thumb reach even in portrait. Motion follows the
  // surveyed cross section, independent of where the camera looks.
  const t=clamp((r.next-r.arc)/8);
  const spread=(.09+.91*t*(2-t))*clamp(.72*w/h,.24,1);
  const drift=quiet?0:.14*sin(3.1*e.age+r.number);
  m.x=m.hub.x+(m.origin+drift-m.hub.x)*spread;
  m.s=m.hub.s+(m.edge-m.hub.s)*spread;
  m.y=m.hub.y+(m.bed-m.hub.y+(quiet?0:.105*sin(5.7*e.age+r.number)))*spread;
 }
}
function placeMoth(v,e,r){
 const {path}=r;
 const a=trailPoint(path,r.next,r.i),b=trailPoint(path,r.next+1,r.i);
 const angle=atan2(b.x-a.x,b.s-a.s);
 const side=sin(r.number*3.7+path.p.s)>0?1:-1;
 const x=a.x+side*1.62*cos(angle),s=a.s-side*1.62*sin(angle);
 const y=max(a.y+.46,e.chart.floorAt(x,s,true,true,true)+.52);
 if(y>a.y+2){r.next+=3;return}
 // A clear verge alone can still hide a catch behind a bend. Survey
 // from the playable approach as well as across the flight line.
 const p={x,s,y},from=trailPoint(path,max(r.arc,r.next-9),r.i);
 if(!clearTrailStep(e,a,p)||!clearTrailStep(e,from,p)){
  r.next+=3;return;
 }
 const id=gameOnTrail(v,r);
 // A short approach is scenery. Carry the pattern to the next leg
 // instead of switching games at the last moment.
 const available=path.way[path.last].arc-r.next;
 if(path.last===path.count&&available<3.8*trailSlow/chartMetres+stop+1){
  r.next=path.way[path.last].arc+1;return;
 }
 const game=practiceGame(id,round(r.next*13591)+v.region.id+rideCount*501);
 r.moth={...game,x,s,y,angle,side,bed:y,origin:x,edge:s,hub:a};
 paintGameBadge(id);
}
function mothReady(r){
 return r?.moth&&r.moth.caught==null&&r.next-r.arc<=15&&r.next-r.arc>=-.9;
}
ridePressButton(mothButton,'f');
for(const b of rideKeys)ridePressButton(b,b.dataset.key);
function drawMoth(v,e){
 const r=v.threadFlight,m=r?.moth;
 if(r?.prize){
  const {x,y,at,bonus,reveal}=r.prize,t=e.age-at;
  if(t>1.72)r.prize=null;
  else{
   c.save();c.globalAlpha=ramp(1.72,1.25,t);
   c.font='800 18px system-ui';c.textAlign='center';
   c.lineWidth=4;c.strokeStyle='#44253c';c.fillStyle='#ffe987';
   const msg='+'+bonus+'  \u2726',top=max(h*.27,y-(quiet?0:24*smooth(t*1.5)));
   c.strokeText(msg,x,top);c.fillText(msg,x,top);
   if(reveal){
    c.font='800 15px system-ui';c.fillStyle='#fff7dc';c.lineJoin='round';
    const half=min(w*.47,c.measureText(reveal).width*.5+9),left=clamp(x,half,w-half);
    c.strokeText(reveal,left,top+21,half*2);c.fillText(reveal,left,top+21,half*2);
   }
   c.restore();
  }
 }
 if(!r||!rideMode||v.trailScene||!questRows.hidden||paused||!chatButton.hidden){
  hideRideGame();releaseRide(m);
  return;
 }
 const guide=previewRide(r);
 if(!m||m.caught!=null){
  hideRideControls();return;
 }
 const ready=mothReady(r),game=m.id!=='sun-moth'||m.shift;
 if(!ready)hideRideGhost();
 if(ready&&game){
  recordRide(m);showRideKeys(m,guide);teachTrail(m);
 }else ridePlay.hidden=true;
 const hide=()=>{if(!mothButton.hidden)mothButton.hidden=true};
 if(m.dual||m.shift||worldRide(m))return hide();
 const point=m.beacon||m,p=world.locate(point);
 if(p.depth<.25||p.x<33||p.x>w-33||p.y<38||p.y>h-58)return hide();
 // Don't put a catch prompt on a wall when the wings are hidden behind it.
 if(!rideVisible(v,e,point))return hide();
 if(mothButton.hidden)mothButton.hidden=false;
 mothButton.classList.toggle('gold',ready);
 mothButton.classList.toggle('token',game);
 const label=trailGames[m.id][0];
 if(mothButton.getAttribute('aria-label')!==label)mothButton.setAttribute('aria-label',label);
 mothButton.style.transform='translate('+round(p.x)+'px,'+round(p.y)+'px) translate(-50%,-50%)';
 if(ready&&!game){recordRide(m);showRideGhost(m,mothButton);teachTrail(m)}
}
