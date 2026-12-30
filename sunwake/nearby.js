// Record only what was painted in this view. The icon and caption can
// move independently to clear the wings, other controls and dialogue.
function markFlightTarget(site,x,y,halfWidth,halfHeight){
 g.bay.flightTargets.push({site,x,y,halfWidth,halfHeight});
}
function visibleFlightTargets(){
 const v=g?.bay;
 if(!v||mode!=='fly'||paused||v.trailScene||v.trainView||g.coast.coach||
    !questRows.hidden||bayDialog.open||windMap.open)return null;
 return v.flightTargets;
}
function flightTargetAt(x,y,touch=false){
 const targets=visibleFlightTargets();
 const pad=touch?22:0;
 // Test in reverse paint order when two labels crowd the same edge.
 for(let i=(targets?.length||0)-1;i>=0;i--){
  const m=targets[i];
  if(abs(x-m.x)<=max(pad,m.halfWidth+3)&&abs(y-m.y)<=max(pad,m.halfHeight+3))return m.site;
 }
 return null;
}
function focusFlightTarget(site){
 const v=g.bay,e=g.coast;
 if(!visibleFlightTargets()?.some(m=>m.site===site))return;
 // Like Track on the map, but pressing the current goal always recentres it.
 // Selecting a destination never starts a Ride or accepts a job.
 if(v.threadFlight)leaveTrail(v,e);
 v.launched=true;v.pilot=null;v.course=null;
 markQuest(v,site);
 storeBay();
 updateFirefly(v,e);
 const target=localGuide(v);
 if(target)controls.look.turnTo(target);
}
// One direction per activity. Use the actual next reachable object, so
// each marker follows the live balloon, race mask and carried mail.
function localHints(v,e){
 const job=parcelRoute(v),near=[];
 for(const a of v.places){
  if(a.way)continue;
  if(a.folio!=null&&(hasCard(v,a)||!layers.wonders))continue;
  if(a.roost!=null&&(!shownOnChart(v,a)||questDone(v,a)))continue;
  if(a===localGuide(v)||a===v.pin||a===v.byId.home&&!bayReady(v))continue;
  const mail=job?.to===a,kind=a.kind;
  const meet=visitTarget(v,a);
  if(!mail&&!meet){
   if(kind==='vista'){
    if(a.town!=null){
     if(v.log.postmarks&1<<a.town&&(job||v.log.sent&1<<a.town))continue;
    }else if(a.id==='express'){
     if(v.log.ticket||!shownOnChart(v,a)||e.y<10)continue;
    }else if(a.folio==null&&a.roost==null&&e.stamps&16)continue;
   }else if(kind==='race'?v.rematch>e.age||finishedSite(v,a)&&!v.race:finishedSite(v,a))continue;
  }
  if(layers.bySite[eyeKey(a)]?.on===false)continue;
  // Use the same stop as tracking, including the order of a multi-stop job.
  const p=meet||(a!==v.host&&kind!=='flock'&&a.points.length===1?a.points[0]:bayPoint(v,a));
  if(!p||!meet&&(kind==='race'?v.race?.bits&1<<p.index:!mail&&v.log.found[a.id]&1<<p.index))continue;
  const dx=p.x-e.x,ds=p.s-e.s,dist=chartMetres*hypot(dx,ds,p.y-e.y);
  if(dist>=115||dist<2.3)continue;
  const best={a,p,d:dist,angle:atan2(dx,ds)-e.heading-controls.look.orbit,mail:mail||kind==='mail'||kind==='relay'||a.town!=null};
  const last=v.hints?.find(m=>m.a===a);
  // A small margin stops two equally near targets swapping every frame.
  best.rank=dist-(last?1.35:0)-(mail?52:0);
  best.since=last?.since??e.age;
  near.push(best);
 }
 return near.sort((a,b)=>a.rank-b.rank).slice(0,compactFlight()?1:3);
}
// Find free intervals on all four edges, respecting the actual sizes of
// the minimap, captions and touch controls. Keep the arrow's true angle
// even when its portrait must move a few pixels to make room.
function edgeSlot(item,r,blocks){
 const dx=sin(item.angle),dy=-cos(item.angle),inset=2.15*r;
 const W=w*.5-inset,H=h*.5-inset;
 const k=1/max(abs(dx),abs(dy)),tx=w*.5+W*k*dx,ty=h*.5+H*k*dy;
 const right=dx<0;
 const left=right?1.92*r:4*r,end=right?4*r:1.92*r,top=1.92*r;
 let result,score=Infinity;
 function edge(vertical,value,desired,lo,hi){
  const ranges=[],above=!vertical&&dy>0?1.11*r:top,below=!vertical&&dy<0?1.11*r:top;
  for(const b of blocks){
   if(vertical?value+end<b.left||value-left>b.right:value+below<b.top||value-above>b.bottom)continue;
   ranges.push(vertical?[b.top-top-3,b.bottom+top+3]:[b.left-end-3,b.right+left+3]);
  }
  ranges.sort((a,b)=>a[0]-b[0]);
  function gap(a,b){
   if(a>b)return;
   const t=clamp(desired,a,b),x=vertical?value:t,y=vertical?t:value;
   const cost=((x-tx)/W)**2+((y-ty)/H)**2;
   if(cost>=score)return;
   score=cost;
   result={x,y,labelRight:right,left:x-left,right:x+end,top:y-above,bottom:y+below};
  }
  for(const [start,stop] of ranges){gap(lo,min(start,hi));lo=max(lo,stop)}
  gap(lo,hi);
 }
 edge(false,dy<0?inset:h-inset,tx,left+3,w-end-3);
 edge(true,dx<0?inset:w-inset,ty,top+3,h-top-3);
 return score<1.36?result:null;
}
const littleFaces=new Map();
function edgeMedallion(item,r){
 const {a,d,slot:{x,y,labelRight},angle,mail}=item;
 const ink=mail?'#ffdb83':markerInk(g.bay,a),side=labelRight?1:-1;
 c.save();c.translate(x,y);
 c.beginPath();c.roundRect(side>0?-r:-3.78*r,-r*.85,4.78*r,r*1.7,r*.86);
 fill('#101f40ec');stroke(ink,1.25);
 c.fillStyle='#fffbe7';c.textAlign='center';c.textBaseline='middle';
 c.font='bold '+max(12,r*.91)+'px system-ui';
 c.fillText(round(d)+'m',side*2.31*r,0,r*2.38);
 if(mail){
  circle(0,0,r,'#513551',ink,1.6);
  place(0,0,r*.71);
  shape('M-1 -.68H1V.68H-1Z','#fff4d1');
  shape('M-1 -.68L0 .08 1 -.68','#ffda86','#bb774c',.09);
  circle(0,.09,.22,'#f85265');c.restore();
 }else{
  if(!littleFaces.has(a.who)){
   const pic=document.createElement('canvas');pic.width=pic.height=112;
   paintFace(pic,a.who);littleFaces.set(a.who,pic);
  }
  c.drawImage(littleFaces.get(a.who),-r,-r,2*r,2*r);
  circle(0,0,r,null,ink,1.6);
 }
 place(0,0,r,r,angle);
 c.lineJoin='round';
 shape('M0 -1.96L.74 -1.03Q0 -1.41 -.74 -1.03Z',ink,'#172041',.105);
 c.restore();c.restore();
}
function drawLocalHints(v,e,caption,bearing){
 if(!layers.pointers||v.reunion&&e.age-v.reunion<4){v.hints=[];return}
 const items=localHints(v,e);
 v.hints=items;
 if(!items.length)return;
 const obstacles=[];
 for(const selector of ['#stats','header nav','#location','#questHud','#followTrail','#leaveRide','#rideBrief','#ridePlay','#miniZoom','#chart','#flightActions','#drift','#wingmates','#rollControls','#liftStick','#heightKeys','#tapCoach','#joystick','#stickTab']){
  const b=$(selector).getBoundingClientRect();
  if(b.width&&b.height)obstacles.push(b);
 }
 if(v.race&&v.localRace){
  const b=questHud.getBoundingClientRect();
  obstacles.push({left:b.left,top:b.bottom,right:b.right,bottom:b.bottom+36});
 }
 if(caption)obstacles.push(caption);
 if(bearing)obstacles.push(bearing);
 if(e.stick){
  const {x,y}=e.stick,span=dragRadius();
  obstacles.push({left:x-span,right:x+span,top:y-1.32*span,bottom:y+1.32*span});
 }
 const r=clamp(u*.032,13.5,18);
 for(const m of items){
  const slot=edgeSlot(m,r,obstacles);
  if(!slot)continue;
  m.slot=slot;
  obstacles.push(slot);
  c.save();c.globalAlpha=ramp(115,87,m.d)*ramp(2.3,5,m.d)*(quiet?1:ramp(0,.18,e.age-m.since));
  if(c.globalAlpha>.15){
   markFlightTarget(m.a,slot.x+(slot.labelRight?1:-1)*1.39*r,slot.y,2.39*r,r);
   markFlightTarget(m.a,slot.x+sin(m.angle)*r,slot.y-cos(m.angle)*r,r,r);
  }
  edgeMedallion(m,r);c.restore();
 }
}
