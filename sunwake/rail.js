// The timetable, flight tests and passenger coach meshes share the
// same dimensions. Coordinates are relative to the rolling stock.
// Keep the joint beyond the rear arch and its projecting tiled brow.
// The next half sleeper pitch completes the straight before the curve.
const express={head:14.952,gauge:.813,mouth:17.7,postBack:25.84,postEnd:26.7,bore:1.434,vault:4.529,
 pitch:5.01,spacing:1.45,sash:.88,centre:1.90,halfWidth:.598,halfHeight:.485,door:.365};
const expressHeight=express.head+express.centre;
const cabDeck=1.235;
function railLocal(a,e){
 const x=e.x-a.x,s=e.s-a.s;
 return {x:x*a.c+s*a.sn,z:s*a.c-x*a.sn};
}
function cabinFloor(p,x,z){
 if(!p.j||!p.stop)return .412;
 const platform=abs(x)<.418&&z*p.stop.side>-.14;
 const passage=(p.j===1?-1:1)*x>1.873&&abs(z)<=express.door-wingRadius-.022;
 return .412+((platform||passage) ? .411*p.stop.open:0);
}
// A passenger moves in carriage coordinates from the moment the fold
// clears a sash. Release to ride, aim out a window to leave.
function railApproach(e,dt){
 const v=g.bay;
 advanceRailway(e,dt);
 if(v.pilot)e.coach=null;
 if(e.coach){
  const seat=e.coach,p=coachPose(seat.index,seat.j);
  const station=railStops[region.id];
  const {station:next,delay}=rideTime(seat.index);
  if(delay>0&&delay<=7&&seat.arrival!==next.name){
   seat.arrival=next.name;
   baySay('rabbit',next.name+' ahead! The platform doors will open.',3.6);
  }
  if(!v.log.railStamp&&hypot(p.x-region.spans[0][0],p.s-region.spans[0][1])<5){
   v.log.railStamp=true;v.stampAt=e.age;
   flyReceipt(v,'✦  '+region.short+' postmark');
   baySay('rabbit',railLetters[station.id],4.2);
  }
  const turn=atan2(p.sn,p.c)-seat.angle;
  const delta=atan2(sin(turn),cos(turn));
  e.heading-=delta;
  if(e.attitude)e.attitude.view-=delta;
  seat.angle=atan2(p.sn,p.c);
  Object.assign(e,railFrame(p,seat.x,seat.z,seat.h));
  e.target=e.y;
  const level=e.y-seat.h;
  return {p,...railLocal(p,e),inside:true,detail:1,corridor:true,deck:level-cabinFloor(p,seat.x,seat.z),top:level+.412};
 }
 if(v.pilot)return null;
 const point=surveyPosition(e);
 let best=Infinity,frame;
 for(const service of trainsNear(point.x,point.s,23)){
  for(const j of [1,2,0]){
   const p=coachPose(service.index,j);
   const h=abs(e.y-p.y-express.centre);
   if(h>2.85)continue;
   const {x,z}=railLocal(p,e),d=x*x+z*z;
   if(abs(x)>4.6||abs(z)>9||d>=best)continue;
   best=d;
   frame={p,x,z,detail:0,corridor:h<1.41,deck:p.y+.62,top:Infinity};
   // From outside, hovering down onto a carriage cannot bypass its
   // windows. Follow the crown and the grade without snapping sideways.
   if(j&&abs(x)<2.38&&abs(z)<1){
    const base=p.y+x*Math.tan(p.grade);
    const roof=base+2.735+.331*sqrt(max(0,1-z*z));
    if(e.y>=roof-.12){frame.corridor=true;frame.deck=roof;frame.cover=true}
    else if(e.y<=base+.56){frame.corridor=true;frame.deck=.49;frame.top=base+.48;frame.cover=true}
   }
  }
 }
 return frame;
}
// Keep both halves of a coupler in rolling coordinates. The forward
// door leads to the cab, the back door of the last coach to open air.
function carriagePass(e,r,pt,dt){
 const seat=e.coach,p=r.p,{pitch,door,sash,spacing}=express;
 const end=pt.x<0?-1:1,limit=2.107,to=p.j-end;
 const along=end*pt.x,forward=end*(pt.x-r.x);
 const margin=wingRadius+.022,reach=door-margin;
 if(along>1.52&&forward>0&&abs(pt.z)<.57){
  const bias=ramp(1.52,limit,along)*(1-exp(-14*dt));
  pt.z=mix(pt.z,clamp(pt.z,-.14,.14),bias);
 }
 const passage=to>=0&&along>limit&&(abs(pt.z)<=reach||end*r.x>=limit-.001&&abs(r.z)<=reach);
 if(passage){
  pt.z=clamp(pt.z,-reach,reach);
  if(to===3){
   // The rear platform is outside the ticket crossing, even if the
   // plane first came in through a side window.
   r.exit=r.tail=along>2.386;
  }else if(along>=pitch*.5){
   const next=coachPose(p.index,to);
   const across=railLocal(next,railFrame(p,pt.x,pt.z)).z;
   pt.z=clamp(across,-reach,reach);pt.x=end*(along-pitch);
   seat.j=next.j;seat.angle=atan2(next.sn,next.c);
   r.p=next;r.changed=true;
  }
 }else pt.x=clamp(pt.x,-limit,p.j?limit:-.921);
 const q=r.p,level=q.y+express.centre+pt.x*Math.tan(q.grade);
 r.deck=level-cabinFloor(q,pt.x,pt.z);r.top=level+.412;
 if(abs(pt.x)>2.058){
  pt.z=clamp(pt.z,passage?-reach:-.735,passage?reach:.735);
 }else{
  const centre=q.j?spacing*clamp(round(pt.x/spacing),-1,1):-1.343;
  const open=abs(pt.x-centre)<=(q.j?express.halfWidth:.512)-margin;
  if(!open)pt.z=clamp(pt.z,-sash+.145,sash-.145);
  r.exit=open&&abs(pt.z)>sash;
 }
 const pos=railFrame(q,pt.x,pt.z);
 e.x=pos.x;e.s=pos.s;
}
function railPass(e,r,dt){
 if(!r.corridor||r.cover)return;
 const {p}=r,pt=railLocal(p,e);
 if(r.inside)return carriagePass(e,r,pt,dt);
 const {sash,spacing,halfWidth,halfHeight}=express;
 const side=Math.sign(r.z||1),inward=side*(r.z-pt.z);
 const gap=side*pt.z-sash,margin=wingRadius+.022;
 const clock=g.bay.trainView?.index===p.index;
 const height=p.y+express.centre;
 const h=e.target-height-pt.x*Math.tan(p.grade);
 if(gap>.38||abs(pt.x)>2.5)e.missed=null;
 // Approach the rear light from behind, including a low-rate overrun.
 if(p.j===2&&r.x<-2.326&&pt.x>=-2.326&&abs(pt.z)<sash&&abs(h)<.86){
  const clear=abs(pt.z)<express.door-margin&&abs(h)<.444;
  const q=railFrame(p,clear?pt.x:-2.36,pt.z);
  e.x=q.x;e.s=q.s;
  if(clear){r.enter=1;r.tail=true;r.deck=q.y-.412;r.top=q.y+.412}
  return;
 }
 if(p.j===2&&pt.x<-2.326)return;
 const doorway=p.j&&p.stop&&abs(pt.x)<.541;
 const platform=doorway&&p.stop.side===side&&p.stop.open>.96;
 // Approach a closed lower panel without being lifted through its window.
 if(doorway&&!platform&&h<-.47&&inward>0){
  if(side*pt.z<1.089){
   const pos=railFrame(p,pt.x,side*1.089);
   e.x=pos.x;e.s=pos.s;
   notice(g.bay,'platform',p.stop.side!==side?'Board on the platform side':p.stop.remaining<1.2?'Doors closing':'Doors opening');
  }
  return;
 }

 // Lead the moving sash by the remaining time to contact. Aiming at a
 // mullion eases toward one of its two openings. Passing beside the car
 // or sitting still never boards it.
 if(p.j&&!platform&&inward>dt*.18&&gap<1.53&&abs(h)<.88){
  const t=clamp(gap/inward,0,.55/dt);
  const delta=serviceAt(p.index,dt*t)-serviceAt(p.index);
  const travel=delta<-railway.length*.5?delta+railway.length:max(0,delta);
  const at=pt.x+(pt.x-r.x)*t-travel;
  const pane=spacing*clamp(round(at/spacing),-1,1);
  const dx=at-pane,edge=abs(dx);
  if(edge<(clock?1.04:.84)){
   const blend=ramp(1.53,.08,gap),part=blend*(1-exp(-10*dt));
   pt.x-=(dx-clamp(dx,-.37,.37))*part;
   e.target-=(h-clamp(h,-.286,.286))*part;
   const pos=railFrame(p,pt.x,pt.z);
   e.x=pos.x;e.s=pos.s;
  }
 }
 if(abs(pt.x)>express.pitch*.5||gap>.15)return;
 if(h>.89){r.deck=p.y+3.33;return}
 const centre=p.j?spacing*clamp(round(pt.x/spacing),-1,1):-1.343;
 const y=e.target-height-pt.x*Math.tan(p.grade);
 // Resolve the actual crossing, including a small low-frame-rate overrun.
 // Draw the paper through the clear part of the opening, never the frame.
 if(inward>dt*.07&&abs(r.z)>=sash-.06&&gap<=0&&
    abs(pt.x-centre)<(p.j ? .77 : .523)&&(platform?y>-.882&&y<.524:abs(y)<halfHeight+.219)){
  const w=(p.j?halfWidth:.512)-margin;
  const x=clamp(pt.x,centre-w,centre+w);
  const q=railFrame(p,x,side*max(.42,sash+gap));
  e.x=q.x;e.s=q.s;
  r.enter=side;e.missed=null;
  r.deck=q.y-(platform ? .823 : .412);r.top=q.y+.412;
  return;
 }
 if(gap<0&&inward>1e-8){
  // Hover just clear of the sill. Keep pushing inward to try the
  // following window as it passes, without backing away to re-arm.
  const q=railFrame(p,pt.x,side*(sash+.003));
  e.x=q.x;e.s=q.s;
  if(!e.missed||e.missed.index!==p.index){
   notice(g.bay,'window',h>.7?'Aim a little lower':h<-.7?'Aim a little higher':'Keep flying toward the next window');
   e.missed={index:p.index};
  }
 }
}
function checkRailCrossing(e,prev,r){
 const v=g.bay,{p}=r;
 if(r.enter){
  e.coach={index:p.index,j:p.j,d:r.tail?0:r.enter,zone:region.id,angle:atan2(p.sn,p.c),settle:.46};
  v.course=null;v.pin=null;v.trainView=null;v.launched=true;
  baySay('rabbit','Release to ride  ·  Fly through the door window to change cars',3.8);
 }
 if(!e.coach)return;
 const seat=e.coach,{x,z}=railLocal(p,e);
 Object.assign(seat,{x,z,h:e.y-p.y-express.centre-x*Math.tan(p.grade)});
 if(!r.exit){if(r.enter||r.changed)storeBay();return}
 e.coach=null;storeBay();
 if(r.tail||z*seat.d>=0)return;
 if(v.log.ticket){flyReceipt(v,'✓  Window crossing');return}
 if(!inProgress(v,v.byId.express)){notice(v,'ticket',visitHint(v,v.byId.express),v.byId.express);return}
 v.log.ticket=true;g.score=++v.log.spark;score();storeBay();
 const a=stage();scatter(a.x,a.y,'#ffcf64',20,u*.25);
 flyReceipt(v,'✓  Golden ticket  ·  +1');
 baySay('rabbit','A ticket from '+region.short+'!',2.32);
}
function railDuration(seconds){
 const s=Math.ceil(max(0,seconds-1e-7));
 return s<60?s+'s':floor(s/60)+'m '+String(s%60).padStart(2,'0')+'s';
}
function trainStatus(e){
 const seat=e.coach,v=g.bay;
 if(seat){
  const {station,delay,remaining}=rideTime(seat.index);
  return (seat.index===vellumExpress?'Vellum · ':'')+station.name+' · '+(delay>0?railDuration(delay):'Leaves in '+railDuration(remaining));
 }
 if(!v.trainView){
  // Let a free-flying visitor read the time without opening the map.
  const here=surveyPosition(e);
  for(const call of railCalls){
   if(call.id!==region.id||abs(here.x-call.x)>22||abs(here.s-call.s)>22)continue;
   const base=railway.at(call.berth-express.pitch*1.5);
   if(hypot(here.x-base.x,here.s-base.s,e.y-base.y-1.9)>13)continue;
   const {delay,remaining}=platformTime(call);
   return call.name+' · '+(delay>0?'In '+railDuration(delay):'Leaves in '+railDuration(remaining));
  }
  return '';
 }
 const {index,spot,station}=v.trainView;
 if(hypot(e.x-spot.x,e.s-spot.s)>14){v.trainView=null;return ''}
 if(station){
  const {delay,remaining,index:service}=platformTime(station);
  v.trainView.index=service;
  if(delay>0)return (delay>6?'Train in ':'Arriving in ')+railDuration(delay);
  const cue=delay>-.91?'Doors opening':remaining<=3?'Departing':e.speed>.7?'Fly through':compactFlight()?'Left stick ↑':'Hold W';
  return cue+' · '+railDuration(remaining)+' left';
 }
 const lead=v.trainView.go-railClock;
 if(lead>3)return 'Train in '+Math.ceil(lead+2.2)+'s';
 const p=coachPose(index,1);
 const diff=(spot.x-p.x)*p.c+(spot.s-p.s)*p.sn;
 if(diff<-9){
  if(!v.trainView.miss)v.trainView.miss=e.age;
  if(e.age-v.trainView.miss>8){v.trainView=null;return ''}
  return 'Try another train';
 }
 if(e.speed>.7)return diff>5?'On approach':'Aim through the opening';
 if(lead>.18)return 'Get ready  ·  '+lead.toFixed(1)+'s';
 if(lead>-.91)return controls.input==='touch'?'Left stick ↑ now!':'Hold W!';
 return 'Watch the windows';
}
const railLetters=[
 'Pip’s letter is damp around the edges.',
 'A maple leaf marks the next address.',
 'Tiny tracks cross the snow on the mailbag.',
 'The post is glowing. Fireflies!',
 'A kite is pulling at the mail van.',
 'A sleepy moth has folded itself into a letter.',
 'There’s honey on the return address.',
 'This envelope has a map of the stars.',
 'A pearl rolls out of the canvas bag.',
 'A blue feather points home to Pip.'
];
function interceptTrain(station){
 const v=g.bay,site=v.byId.express;
 const entry=station?platformApproach(station):trainApproach();
 if(!entry)return interceptTrain(localCalls(region.id)[0]);
 const {index,delay=3.7,...pose}=entry;
 startApproach(site,pose);
 const spot=coachPose(index,1,delay);
 v.launched=true;
 v.trainView={index,spot,station,go:railClock+delay-(station?0:2.2)};
 if(station){
  baySay('rabbit',delay>2?'Wait for the bell, then fly through the open door.':'All aboard! Release inside to ride.',3.4);
  return;
 }
 baySay('rabbit',controls.input==='touch'?'Push the left stick forward on the cue.':'Hold W on the cue. Release inside to ride.',3.4);
}
function stationBoard(site){
 const el=$('#stationBoard'),town=site.design==='castle'?24:site.way==='station'?Number(site.id.slice(4)):site.town;
 $('#logDetail').classList.toggle('railDetail',site.id==='express');
 el.replaceChildren();el.hidden=site.id!=='express'&&town==null;
 if(el.hidden)return;
 const stops=localCalls(region.id);
 if(town==null){
  const caption=document.createElement('div');
  caption.textContent='Town platforms · Every '+railway.interval/60+' minutes';
  el.append(caption);
 }
 for(const station of stops){
  if(town!=null&&station.town!==town)continue;
  const btn=document.createElement('button');
  const {index,delay,remaining}=platformTime(station,3.5);
  btn.dataset.platform=station.town;
  btn.textContent=town==null?station.name:'Meet train at '+station.name;
  const eta=document.createElement('small');
  eta.textContent=delay>0?'In '+railDuration(delay):'Board · '+railDuration(remaining);
  if(index===vellumExpress)eta.textContent='Vellum · '+eta.textContent;
  if(delay<=0)btn.classList.add('boarding');
  btn.append(eta);
  btn.onclick=()=>interceptTrain(station);el.append(btn);
 }
}
// The tea stays in carriage coordinates. Vellum, made in the same rig as
// the other residents, shares this pivot and tray motion with the enamel.
function teaService(b){
 const cream='#ffecd0',gold='#efac4c';
 const face=(x,y,z)=>[-1.54+.9659*x+.2588*z,y,.363+.9659*z-.2588*x];
 // Turn the foot, bowl, rolled lip and tea as one continuous profile.
 const goldBand='#ffc24c',blue='#28508e',white='#ffefd0';
 const profile=[
  [0,1.517,cream],[.051,1.517,cream],[.054,1.51,gold],[.063,1.512,gold],
  [.065,1.518,white],[.123,1.526,white],[.157,1.54,blue],[.161,1.548,goldBand],
  [.157,1.552,goldBand],[.151,1.55,blue],[.138,1.546,blue],[.136,1.545,gold],
  [.086,1.533,white],[.051,1.532,white],[.049,1.539,white],[.047,1.54,gold],
  [.04,1.545,white],[.052,1.554,white],[.063,1.575,white],[.069,1.602,white],
  [.07,1.609,goldBand],[.071,1.638,blue],[.072,1.641,goldBand],[.074,1.65,white],
  [.075,1.654,goldBand],[.072,1.655,goldBand],[.068,1.645,white],
  [.067,1.644,'#94321e'],[0,1.644,'#94321e']
 ];
 b.masonry(48);
 const ring=(i,j)=>face(.194+profile[j][0]*sin(i*TAU/44),profile[j][1],.382+profile[j][0]*cos(i*TAU/44));
 for(let j=1;j<profile.length;j++)for(let i=0;i<44;i++)
  b.quad(ring(i,j-1),ring(i+1,j-1),ring(i+1,j),ring(i,j),profile[j][2]);
 const handle=(i,j)=>{
  const a=i*PI/19-.12,r=.031+.006*cos(j*TAU/9);
  return face(.25+r*1.29*sin(a),1.6+r*cos(a),.382+.006*sin(j*TAU/9));
 };
 for(let i=0;i<21;i++)for(let j=0;j<9;j++)
  b.quad(handle(i,j),handle(i+1,j),handle(i+1,j+1),handle(i,j+1),j===0?goldBand:cream);
 b.masonry(0);
}
// The glass is an actual aperture. A single leaf slides on the outside
// of each coach, clearing the inboard curtain rails and the side mouldings.
function coachDoors(T,light,unit,j){
 const brass='#edb75c',wood='#754433',teal='#145359',red='#8c2538';
 {
  // A recessed half door drops below the floor when the gangway is in use.
  const d=j===1?-1:1,a=facets(T,2);
  a.masonry(40);a.box(d*2.255,.993,0,.145,.439,.722,wood);
  a.masonry(41);a.box(d*2.255,1.405,0,.172,.028,.725,brass);
  for(const sign of [-1,1]){
   const q=(u,h)=>[d*(2.255+sign*.077),h,u];
   a.inlay(q(-.312,1.368),q(.312,1.368),q(.312,1.036),q(-.312,1.036),0);
  }
  const gate=a.mesh(light.enamel);
  gate.name='Gangway sill';gate.userData.gate=true;unit.add(gate);
 }
 for(const d of [-1,1]){
  const a=facets(T,2);
  function block(k,x,y,t,w,h,l,c){
   a.masonry(k);a.box(x,y,d*t,w,h,l,c);a.masonry(0);
  }
  const motif=(n,x,y,t,w,h)=>{
   const q=(u,v)=>[x+u*w,y+v*h,d*t];
   a.inlay(q(-1,1),q(1,1),q(1,-1),q(-1,-1),n);
  };
  block(43,0,1.012,1.007,1.22,.389,.061,teal);
  for(const k of [-1,1]){
   block(41,0,1.041,1.007+k*.035,1.197,.016,.008,brass);
   block(41,0,1.361,1.007+k*.035,1.197,.014,.008,brass);
   motif(4,0,1.204,1.007+k*.034,.564,.137);
   motif(0,0,1.204,1.007+k*.039,.152,.126);
   for(const side of [-1,1]){
    const u=side*.405;
    block(41,u,1.199,1.007+k*.041,.302,.009,.007,brass);
    block(41,u,1.162,1.007+k*.041,.154,.007,.007,brass);
   }
  }
  block(41,0,1.4,1.007,1.227,.015,.084,brass);
  for(const s of [-1,1]){
   block(40,s*.59,1.401,1.007,.041,.999,.064,wood);
   block(41,s*.574,1.416,1.007,.013,.979,.072,brass);
   block(41,s*.59,1.547,1.007,.029,.209,.136,brass);
   block(44,s*.59,1.57,1.007,.032,.156,.139,red);
   block(41,s*.512,1.241,1.072,.041,.229,.035,brass);
   for(const h of [1.222,1.457])block(41,s*.512,h,1.059,.058,.036,.086,brass);
  }
  const door=a.mesh(light.enamel);
  door.name='Platform door';door.userData.leaf=d;unit.add(door);
  const b=facets(T,2);
  for(let i=0;i<3;i++){
   const y=.799-.177*i,z=d*(1.001+.261*i);
   b.masonry(40);b.box(0,y,z,.984,.033,.259,wood);
   b.masonry(41);b.box(0,y-.012,z+d*.133,.988,.037,.02,brass);
   for(const k of [-1,1]){
    b.masonry(43);b.box(k*.449,y-.074,z,.051,.069,.232,teal);
   }
  }
  b.masonry(43);
  for(const side of [-1,1]){
   const at=(y,t)=>[side*.443,y,d*t];
   timber(b,at(.86,.798),at(.357,1.581),.069,teal,.083);
   b.masonry(41);
   timber(b,at(.887,.815),at(.386,1.601),.079,brass,.012);
   b.masonry(43);
  }
  const step=b.mesh(light.enamel);
  step.name='Carriage steps';step.userData.tread=d;step.visible=false;unit.add(step);
 }
}
// All moving parts, travellers and flight clearances read this same stop.
function settleDoors(unit,j,stop){
 for(const o of unit.children){
  const {leaf,tread,gate}=o.userData;
  if(leaf)o.position.x=(j===1?1:-1)*express.spacing*(stop?.side===-leaf?stop.open:0);
  if(tread){
   const f=stop?.side===-tread?stop.steps:0;
   o.visible=f>.001;
   o.position.z=tread*(f-1)*.764;
  }
  if(gate)o.position.y=-.463*(stop?.open||0);
 }
}
function passengerCoach(car,j){
 // Local car coordinates are also the physics coordinates. Preserve the
 // full rectangular clearance and build the arch *above* its upper edge.
 const teal='#10434a',gold='#f2b354',oak='#804631',ink='#201e30',ruby='#882338';
 const white='#ffffff',pale='#ffdb9a';
 function box(k,x,y,z,w,h,l,c){
  car.masonry(k);car.box(x,y,z,w,h,l,c);car.masonry(0);
 }
 function disc(k,x,y,z,r,R,h,c,n=12){
  car.masonry(k);car.drum(x,y,z,r,R,h,c,n);car.masonry(0);
 }
 const applique=(pt,k,a,b,y,Y,z,u=0,v=0,U=1,V=1,tint=white)=>
  car.inlay(pt(a,Y,z),pt(b,Y,z),pt(b,y,z),pt(a,y,z),k,u,v,U,V,tint);
 function top(k,x,y,z,w,l){
  car.inlay([x-w,y,z-l],[x+w,y,z-l],[x+w,y,z+l],[x-w,y,z+l],k);
 }
 // Rolled silhouettes for furniture seen against a window or the floor.
 // Four quadrant arcs and a fillet profile, still in the coach's one batch.
 function rounded(k,x,y,z,w,h,l,r,col,back=false){
  r=min(r,.46*min(w,h,l));
  const n=16;
  const ring=(i,q)=>{
   const a=PI/2*floor(i/4),b=a+PI/6*(i%4),v=q<0?-1:1;
   const R=r*cos(q),u=(i<4||i>=12?1:-1)*(w*.5-r)+R*cos(b);
   const s=(i<8?1:-1)*(l*.5-r)+R*sin(b);
   const t=h*.5+v*(h*.5-r)+r*sin(q);
   return back===2?[x+u,y+s,z+t]:back?[x+t,y+u,z+s]:[x+u,y+t,z+s];
  };
  const stops=[-PI*.5,-PI*.288,-.001,.001,PI*.288,PI*.5];
  car.masonry(k);car.shell(n,stops.length-1);
  for(let m=1;m<stops.length;m++)for(let i=0;i<n;i++){
   const j=(i+1)%n,a=stops[m-1],b=stops[m];
   car.quad(ring(i,a),ring(i,b),ring(j,b),ring(j,a),col);
  }
  for(let i=0;i<n;i++)for(const q of [-PI*.5,PI*.5]){
   const c=back===2?[x,y,z+(q>0?h:0)]:back?[x+(q>0?h:0),y,z]:[x,y+(q>0?h:0),z];
   car.tri(c,ring(i,q),ring((i+1)%n,q),col);
  }
  car.masonry(0);
 }
 function writingNook(){
  const X=-1.54,Z=.363;
  // Cabriole feet, low horseshoe armchair with a rolled leather back.
  for(const d of [-1,1]){
   for(const q of [-1,1]){
    const x=X+d*.186,z=Z+.127*q;
    disc(41,x,1.012,z,.031,.025,.028,gold);
    disc(40,x,1.039,z,.024,.032,.131,oak);
   }
   const arm=X+d*.25;
   disc(40,arm,1.153,Z+.061,.021,.019,.157,oak);
   disc(41,arm,1.282,Z+.061,.024,.023,.022,gold);
   rounded(40,arm,1.301,Z-.024,.054,.041,.282,.019,oak);
   rounded(46,arm,1.341,Z-.02,.056,.036,.242,.017,ruby);
  }
  rounded(40,X,1.146,Z-.017,.472,.04,.333,.018,oak);
  rounded(41,X,1.182,Z-.017,.474,.012,.334,.005,gold);
  rounded(46,X,1.192,Z-.025,.464,.077,.334,.032,ruby);
  // A gap below the back rail clears the ermine’s tail.
  for(const d of [-1,1]){
   disc(40,X+d*.21,1.149,.169,.025,.023,.307,oak);
   disc(41,X+d*.21,1.454,.169,.031,.019,.042,gold);
  }
  rounded(40,X,1.419,.131,.45,.056,.145,.026,oak,2);
  rounded(47,X,1.419,.146,.413,.071,.133,.034,ruby,2);
  car.inlay([X+.183,1.468,.13],[X-.183,1.468,.13],[X-.183,1.373,.13],[X+.183,1.373,.13],13);
  for(const y of [1.367,1.472])box(41,X,y,.126,.379,.006,.006,gold);
  for(const d of [-1,1])box(41,X+.186*d,1.376,.126,.006,.093,.005,gold);
  car.inlay([X+.078,1.467,.126],[X-.078,1.467,.126],[X-.078,1.378,.126],[X+.078,1.378,.126],0);
  for(let i=-2;i<=2;i++)disc(41,X+.073*i,1.488,.17,.009,.01,.012,gold,8);
  // Sill-height writing table with a clear knee well, brass leather
  // corners, bottle, nib, notepaper, a folded envelope and a wax seal.
  for(const d of [-1,1]){
   const x=X+.364*d;
   for(const z of [.573,.766]){
    disc(40,x,1.019,z,.034,.026,.319,oak);
    for(const y of [1.031,1.27,1.302])disc(41,x,y,z,.037,.036,.014,gold);
   }
   rounded(40,x,1.232,.663,.147,.103,.25,.019,oak);
   box(41,x,1.251,.533,.124,.062,.007,gold);
   box(43,x,1.255,.531,.113,.054,.006,teal);
   disc(41,x,1.273,.523,.014,.014,.018,gold);
  }
  rounded(40,X,1.334,.678,.937,.056,.324,.024,oak);
  rounded(41,X,1.358,.678,.94,.009,.327,.0039,gold);
  rounded(43,X,1.389,.671,.688,.006,.236,.0023,teal);
  for(const d of [-1,1])box(41,X,1.395,.671+d*.109,.662,.001,.003,gold);
  // Open spread. Never overlay coplanar faces, even for the ruled ink.
  for(const d of [-1,1]){
   const x=X+.088*d;
   box(0,x,1.395,.673,.17,.0085,.181,'#ffedcb');
   for(let i=0;i<6;i++)box(0,x-.008,1.4042,.613+i*.015,.112-.021*cos(i*1.4),.0004,.002,ink);
  }
  box(0,X+.096,1.405,.728,.125,.002,.066,pale);
  disc(0,X+.096,1.407,.728,.017,.016,.004,ruby,13);
  disc(41,X+.096,1.411,.728,.006,.005,.001,gold,7);
  const x=X+.394;
  disc(43,x,1.39,.619,.043,.037,.057,teal,14);
  disc(41,x,1.446,.619,.031,.032,.013,gold,14);
  disc(0,x,1.459,.619,.022,.022,.002,ink,14);
  car.drum(x,1.451,.619,.003,.003,.182,gold,6,.067,-.02);
  for(let i=0;i<12;i++){
   const feather=(k,w)=>[x+.041+k*.005,1.561+k*.009+w*.61,.607-.0016*k+w*.031];
   for(const d of [-1,1]){
    const w=k=>d*.031*sin(PI*k/12);
    const pt=(k,W)=>{const p=feather(k,W);p[0]+=W;return p};
    car.quad(pt(i,0),pt(i,w(i)),pt(i+.93,w(i+1)),pt(i+1,0),d>0?'#ffedcb':pale);
   }
  }
 }
 box(43,0,.861,0,4.653,.097,1.726,teal);
 box(40,0,.947,0,4.517,.052,1.66,oak);
 for(let i=-2;i<=2;i++)top(6,i*.856,1.009,0,.426,.364);
 // Matching doors face each other across the coupler. Build a hollow
 // surround with a real reveal, even on the exterior side of each leaf.
 function sashDoor(d,end,passage){
  const w=express.door,low=1.432,high=2.357;
  const quad=(a,b,c,f,col,k)=>{car.masonry(k);car.quad(a,b,c,f,col);car.masonry(0)};
  const panel=(u,v,y,Y,t,c,k)=>quad(end(u,y,t),end(v,y,t),end(v,Y,t),end(u,Y,t),c,k);
  for(const t of [2.215,2.327]){
   const inner=t<2.3,T=t+(inner?-.058:.016);
   for(const side of [-1,1]){
    panel(side*w,side*.8605,.922,2.678,t,teal,43);
    panel(side*w,side*.409,1.018,high,T,oak,40);
    const f=side*w;
    if(!passage)quad(end(f,.99,t),end(f,.99,T),end(f,low,T),end(f,low,t),oak,40);
    const edge=side*(w+.012);
    panel(edge,side*(w+.032),low,high,T+(inner?-.014:.009),gold,41);
   }
   if(!passage){
    panel(-w,w,.922,low,t,teal,43);
    panel(-w,w,1.012,low,T,oak,40);
    applique(end,0,-.31,.31,1.049,1.368,T+(inner?-.008:.008));
   }
   // A shallow fanlight with three brass bands over the level flight slot.
   for(let k=0;k<20;k++){
    const rim=(i,r,t)=>end((w+r)*cos(i*PI/20),high+(.108+r)*sin(i*PI/20),t);
    const A=k,B=k+1;
    const cap=i=>end(w*cos(i*PI/20),2.678,t);
    quad(rim(A,0,t),rim(B,0,t),cap(B),cap(A),teal,43);
    quad(rim(A,0,T),rim(B,0,T),rim(B,.037,T),rim(A,.037,T),gold,41);
    quad(rim(A,0,T),rim(B,0,T),rim(B,0,2.273),rim(A,0,2.273),oak,40);
    quad(rim(A,.037,T),rim(B,.037,T),rim(B,.061,T),rim(A,.061,T),ruby,44);
   }
  }
  for(const s of [-1,1]){
   const u=s*w;
   const foot=passage ? .996 : low;
   quad(end(u,foot,2.157),end(u,high,2.157),end(u,high,2.343),end(u,foot,2.343),oak,40);
   box(41,d*2.137,low,s*(w+.017),.026,high-low,.033,gold);
   box(42,d*2.117,1.834,s*.384,.012,.162,.026,pale);
  }
  if(!passage){
   quad(end(-w,low,2.157),end(w,low,2.157),end(w,low,2.343),end(-w,low,2.343),oak,40);
   box(41,d*2.139,low-.038,0,.031,.049,2*w,gold);
   box(41,d*2.112,1.322,d*.341,.073,.036,.043,gold);
  }
  if(!passage){car.ember(d*2.081,2.461,0,.74,.59,0);return}
  box(40,d*2.397,.913,0,.163,.084,.968,oak);
  for(const s of [-1,1]){
   box(43,d*2.416,.994,s*.49,.147,1.682,.038,ink);
   box(41,d*2.411,2.632,s*.461,.138,.025,.018,gold);
  }
  box(43,d*2.413,2.686,0,.158,.053,1.033,ink);
  car.ember(d*2.081,2.461,0,.74,.59,0);
 }
 // Walnut end vestibules, inset locker fronts and two different libraries.
 for(const d of [-1,1]){
  const end=(u,y,t)=>[d*t,y,d*u];
  const passage=d===(j===1?-1:1);
  sashDoor(d,end,passage);
  for(const s of [-1,1]){
   if(!passage)box(41,d*2.142,1.085,s*.338,.022,1.314,.014,gold);
   box(40,d*2.17,1.023,s*.568,.083,1.537,.31,oak);
   const a=s*.568;
   for(let n=0;n<3;n++){
    const y=1.036+n*.498;
    const k=n===0?13:(j===1)===(s===d)?2:3;
    applique(end,k,a-.138,a+.138,y,y+.486,2.124,s===1?.334:0,0,s===1?1:.666,k===2?.665:1);
    box(41,d*2.119,y-.008,a,.025,.014,.285,gold);
   }
  }
  for(const s of [-1,1]){
   box(41,d*2.339,1.034,s*.628,.028,1.499,.042,gold);
   box(0,d*2.35,1.12,s*.756,.088,.226,.142,ink);
   box(42,d*2.401,1.138,s*.756,.033,.192,.094,'#ff5940');
  }
  const face=(u,y,t)=>[u,y,d*t];
  // Keep the centre bay clear right down to the carpet. The pull handles
  // sit outside the usable window even when the leaf is shut.
  for(const k of [-1,1]){
   const x=k*1.464;
   box(43,x,.967,d*.831,1.686,.433,.103,teal);
   box(40,k*1.437,1.333,d*.792,1.638,.071,.281,oak);
   for(const y of [.984,1.329,1.391])box(41,k*1.476,y,d*.902,1.696,.021,.09,gold);
   box(40,k*.651,1.005,d*.829,.052,.362,.189,oak);
   box(41,k*.631,1.008,d*.937,.018,.369,.018,gold);
   box(42,k*.69,2.256,d*.918,.038,.129,.047,pale);
  }
  box(43,0,2.566,d*.83,4.576,.113,.097,teal);
  box(41,0,2.619,d*.902,4.648,.021,.09,gold);
  box(41,0,.965,d*.906,1.224,.036,.082,gold);
  box(40,0,1.004,d*.695,1.14,.009,.252,oak);
  for(const i of [-1.5,-.5,.5,1.5]){
   const x=i*express.spacing;
   box(43,x,1.37,d*.832,.232,1.248,.106,teal);
   box(41,x,1.421,d*.894,.026,1.112,.019,gold);
   for(const y of [1.457,2.475])box(41,x,y,d*.918,.056,.05,.015,gold);
  }
  for(let i=-1;i<=1;i++){
   const x=i*express.spacing;
   if(i!==0){
    applique(face,13,x-.697,x+.697,1.023,1.314,.887);
    applique(face,0,x-.159,x+.159,1.027,1.31,.909,d>0?0:1,0,d>0?1:0,1);
   }
   for(const s of [-1,1]){
    const u=x+s*.617;
    box(41,u,1.407,d*.851,.032,.988,.206,gold);
    if(i!==0)for(let n=0;n<2;n++)box(41,x+s*.411,1.131+n*.067,d*.905,.417-.139*n,.012,.013,gold);
    if(i===0)continue;
    // Carved corner brackets and a tied-back silk curtain. Actual folds
    // catch the moving sun. The brocade and tassels cost no extra meshes.
    const silk=(f,t)=>face(x+s*(.724-(.142-.071*sin(t*PI))*(1-f)),
      2.432-t*(.993+.023*cos(f*8)),.724+.019*cos(f*PI*4)-.03*t);
    for(let r=0;r<4;r++)for(let k=0;k<6;k++){
     const l=k/6,h=(k+1)/6,t=r/4,v=(r+1)/4;
     car.inlay(silk(l,t),silk(h,t),silk(h,v),silk(l,v),8,l,t,h,v);
    }
    box(41,x+s*.668,1.873,d*.691,.085,.033,.086,gold);
    disc(41,x+s*.66,1.763,d*.648,.021,.008,.103,gold,7);
   }
   // Three bands of curved metal, the deep reveal and the spandrel.
   for(let k=0;k<16;k++){
    const curve=(l,r,t)=>face(x+(.601+r)*cos(PI*l/16),2.395+(.153+r)*sin(PI*l/16),t);
    const strip=(r,t,R,T,c)=>car.quad(curve(k,r,t),curve(k+1,r,t),curve(k+1,R,T),curve(k,R,T),c);
    car.masonry(41);
    strip(.0,.756,.0,.949,gold);strip(0,.949,.024,.96,gold);
    strip(.024,.96,.036,.917,gold);strip(.0,.756,.036,.744,gold);
    car.masonry(43);
    for(const [r,t] of [[.036,.897],[.036,.767]]){
     const cap=l=>face(x+.637*cos(PI*l/16),2.614,t);
     car.quad(curve(k,r,t),curve(k+1,r,t),cap(k+1),cap(k),teal);
    }
    car.masonry(0);
   }
   if(!i)continue;
   box(41,x,1.403,d*.835,1.199,.012,.238,gold);
   if(i===-d){
    if(j===1&&d>0){writingNook();continue}
    rounded(46,x,1.015,d*.469,.564,.208,.472,.045,ruby);
    box(41,x,1.148,d*.232,.557,.017,.015,gold);
    applique(face,13,x-.256,x+.256,1.02,1.132,.227,0,0,1,.33);
    continue;
   }
   // Shallow projecting desks remain below the sill flight envelope.
   rounded(40,x,1.305,d*.543,.541,.049,.413,.015,oak);
   top(9,x,1.355,d*.538,.251,.187);
   box(41,x,1.311,d*.336,.544,.013,.012,gold);
   disc(40,x,1.013,d*.516,.038,.062,.288,oak);
   disc(41,x,1.013,d*.516,.097,.062,.042,gold);
  }
  // Red banquettes, separate solid cushions and brass-piped backs.
  for(const n of [-1,1]){
   const x=n*.725;
   box(40,x,1.006,d*.533,.592,.146,.508,oak);
   rounded(46,x,1.158,d*.517,.565,.088,.49,.038,ruby);
   rounded(47,x-.04,1.318,d*.535,.174,.081,.49,.032,ruby,true);
   rounded(41,x,1.398,d*.534,.078,.016,.463,.006,gold);
   box(41,x,1.128,d*.273,.581,.022,.025,gold);
   applique(face,13,x-.263,x+.263,1.031,1.119,.272,0,0,1,.312);
   box(40,x,2.388,d*.578,.64,.028,.294,oak);
   box(41,x,2.392,d*.427,.662,.025,.017,gold);
   const bag=n===d?7:j===1?2:3;
   box(40,x,2.42,d*.582,.426,.203,.231,oak);
   applique(face,bag,x-.208,x+.208,2.424,2.619,.461,0,0,1,bag===7?1:.548);
   for(const s of [-1,1])disc(41,x+s*.279,2.411,d*.444,.009,.009,.299,gold,5);
  }
  box(41,0,2.648,d*.885,4.739,.033,.109,gold);
 }
 // Bent wood roof, dark exterior and an inner walnut lining.
 const arch=(x,k,r=1)=>[x,2.686+.331*r*cos(k*PI/16),r*sin(k*PI/16)];
 for(let k=-8;k<8;k++){
  car.quad(arch(-2.379,k),arch(2.379,k),arch(2.379,k+1),arch(-2.379,k+1),ink);
  car.inlay(arch(-2.328,k,.94),arch(2.328,k,.94),arch(2.328,k+1,.94),arch(-2.328,k+1,.94),9,0,(k+8)/16,1,(k+9)/16);
  for(const d of [-1,1])car.tri([d*2.379,2.683,0],arch(d*2.379,k),arch(d*2.379,k+1),teal);
 }
 for(let i=-2;i<=2;i++){
  const x=i*.917;
  for(let k=-8;k<8;k++){
   for(const r of [.89,1.034]){
    const p=(j,d)=>arch(x+d,j,r);
    car.masonry(r<1?41:0);
    car.quad(p(k,-.024),p(k,.024),p(k+1,.024),p(k+1,-.024),r<1?gold:'#465765');
    car.masonry(0);
   }
  }
 }
 for(const x of [-1.45,0,1.45]){
  disc(41,x,2.666,0,.018,.014,.321,gold);
  disc(41,x,2.661,0,.081,.032,.049,gold);
  disc(42,x,2.523,0,.149,.081,.138,pale,18);
  disc(41,x,2.512,0,.148,.154,.017,gold,18);
  disc(42,x,2.49,0,.11,.135,.02,pale,18);
  for(let k=0;k<12;k++){
   const w=PI*k/6;
   car.drum(x+.15*sin(w),2.489,.15*cos(w),.006,.006,.032,gold,4);
  }
  car.ember(x,2.478,0,1.61,.95,0);
 }
}
// All the railway geometry and motion use the viaduct's local coordinates.
// All of the fittings travel in the engine mesh. The paired forward lights
// look past the round boiler, with an instrument bridge between them.
function drivingStand(car){
 const brass='#efb350',teal='#114447',ink='#172135',oak='#914531',ruby='#b33435';
 function box(k,x,y,z,w,h,l,c){
  car.masonry(k);car.box(x,y,z,w,h,l,c,'both');
 }
 box(40,-1.388,1.042,0,1.733,cabDeck-1.042,1.659,oak);
 for(const s of [-1,1]){
  box(43,-1.388,cabDeck,s*.79,1.733,1.41-cabDeck,.079,teal);
  box(43,-2.191,cabDeck,s*.384,.108,1.41-cabDeck,.762,teal);
 }
 // Leave the centre of each opening empty, including the outside face.
 box(43,-.477,1.051,0,.109,.86,1.657,teal);
 box(43,-.477,2.457,0,.109,.195,1.657,teal);
 box(43,-.477,1.909,0,.109,.555,.131,teal);
 box(41,-.542,1.93,0,.027,.548,.033,brass);
 for(const s of [-1,1]){
  const centre=s*.419;
  box(43,-.477,1.908,s*.777,.109,.558,.104,teal);
  for(const y of [1.901,2.431])box(41,-.471,y,centre,.167,.035,.717,brass);
  for(const z of [.087,.714])box(41,-.478,1.934,s*z,.145,.502,.031,brass);
  box(40,-.586,1.876,centre,.127,.035,.744,oak);
  // Sun visor and piping on the forward face.
  box(43,-.371,2.464,centre,.236,.046,.811,teal);
  box(41,-.251,2.458,centre,.025,.053,.816,brass);
 }
 box(40,-.71,1.486,0,.368,.084,1.526,oak);
 box(41,-.894,1.492,0,.022,.026,1.531,brass);
 box(43,-.574,1.571,0,.086,.302,1.51,ink);
 // Enamel dial faces with recessed rims, redlines and individual needles.
 function dial(z,r,needle){
  const point=(a,l,x)=>[x,1.721+r*l*cos(a),z+r*l*sin(a)];
  for(let i=0;i<24;i++){
   const a=i*PI/12,b=(i+1)*PI/12;
   car.masonry(41);
   car.quad(point(a,1,-.61),point(b,1,-.61),point(b,.96,-.655),point(a,.96,-.655),brass);
   car.quad(point(a,.96,-.655),point(b,.96,-.655),point(b,.79,-.659),point(a,.79,-.659),brass);
   car.masonry(0);
   car.tri(point(a,.82,-.651),point(b,.82,-.651),point(0,0,-.651),'#ffedbc');
   if(i>8&&i<16)continue;
   car.quad(point(a-.035,.74,-.66),point(a+.035,.74,-.66),point(a+.045,i%2?.62:.5,-.66),
    point(a-.045,i%2?.62:.5,-.66),i>=6&&i<9?ruby:ink);
  }
  car.tri(point(needle,.73,-.666),point(needle+1.96,.13,-.666),point(needle-1.96,.13,-.666),ruby);
  box(41,-.67,1.711,z,.016,.021,.021,brass);
 }
 dial(0,.149,-.57);dial(-.358,.117,1.04);dial(.358,.117,.28);
 for(const s of [-1,1]){
  box(41,-.632,1.603,s*.635,.03,.25,.093,brass);
  box(0,-.657,1.632,s*.635,.029,.191,.061,ink);
  box(0,-.676,1.64,s*.635,.02,s<0?.086:.154,.034,s<0?'#fc6641':'#60f6c4');
 }
 for(let k=-2;k<=2;k++){
  const z=k*.273,height=k===-2?.184:k%2?.119:.137;
  car.masonry(41);car.drum(-.798,1.566,z,.064,.052,.029,brass,12);
  car.masonry(0);car.drum(-.798,1.593,z,.021,.013,height,ink,8,-.048,0);
  car.drum(-.846,1.58+height,z,.025,.031,.034,brass,8);
  car.stone(-.846,1.602+height,z,.044,.064,k%2?ruby:oak,10);
 }
 car.masonry(0);
}

// At the ends, whole cars leave the scene inside the bore, behind the portal.
function* coastLine(T,light,g,b,grove,r,station){
 const train=new T.Group(),vehicles=[],coal='#162837',red='#174244',gilt='#edbc69',glass='#fff598';
 const {mouth:portal,postEnd:railEnd,head:railHead,gauge,pitch}=express;
 const stackX=1.73,stackY=3.23;
 const drive=.49;
 const wheel=facets(T);
 // One axle with a flanged tyre, painted spokes and an eccentric crank pin.
 for(const d of [-1,1]){
  const pt=(a,r,z)=>[r*cos(a),r*sin(a),d*z];
  for(let j=0;j<32;j++){
   const a=j*TAU/32,c=(j+1)*TAU/32;
   wheel.quad(pt(a,drive,.729),pt(c,drive,.729),pt(c,drive,.91),pt(a,drive,.91),coal);
   wheel.quad(pt(a,drive,.91),pt(c,drive,.91),pt(c,.401,.91),pt(a,.401,.91),'#57506a');
   wheel.tri(pt(0,0,.91),pt(a,.401,.91),pt(c,.401,.91),'#17182b');
   wheel.quad(pt(a,.396,.923),pt(c,.396,.923),pt(c,.369,.923),pt(a,.369,.923),'#c49159');
   wheel.tri(pt(0,0,.729),pt(a,drive,.729),pt(c,drive,.729),coal);
   if(!(j%2))wheel.quad(pt(a-.149,.097,.934),pt(a-.054,.396,.934),pt(a+.054,.396,.934),pt(a+.149,.097,.934),'#a13c2e');
   wheel.tri(pt(0,0,.942),pt(a,.114,.942),pt(c,.114,.942),gilt);
   wheel.tri([.232,0,d*1.014],pt(a,.064,1.014).map((u,i)=>i?u:u+.232),pt(c,.064,1.014).map((u,i)=>i?u:u+.232),gilt);
  }
 }
 const axle=wheel.mesh(light.enamel),link=facets(T);
 for(const d of [-1,1])link.box(0,-.047,d*.962,3.008,.094,.044,gilt);
 const rods=link.mesh(light.enamel);
 for(let j=0;j<3;j++){
  yield;
  const unit=new T.Group(),car=facets(T,2),wheels=[];
  unit.position.x=-j*pitch;
  car.box(0,.53,0,4.802,.276,1.404,coal);
  car.box(0,.798,0,4.839,.094,1.41,'#6b2632');
  if(j)car.box(2.503,.614,0,.268,.105,.343,coal);
  for(const pos of j?[-1.45,1.45]:[-1.46,0,1.46]){
   const pair=axle.clone();
   pair.position.set(pos,drive,0);wheels.push(pair);unit.add(pair);
  }
  if(!j){
   car.box(0,.839,0,4.78,.099,1.43,red);
   car.box(0,.989,0,4.79,.058,1.92,red);
   // An open driver's compartment behind the boiler. The rear window
   // faces the first coach and lines up with the flight corridor.
   drivingStand(car);
   car.masonry(43);
   car.box(-1.387,2.473,0,1.736,.178,1.659,red);
   for(const s of [-1,1]){
    car.box(-2.193,1.406,s*.599,.102,1.058,.448,red);
    for(const x of [-1.982,-.705])car.box(x,1.41,s*.813,.218,1.057,.071,red);
    car.masonry(41);
    car.box(-2.194,1.417,s*.383,.12,1.062,.025,gilt);
    car.box(-1.347,1.409,s*.816,1.077,.028,.092,gilt);
    car.masonry(43);
   }
   car.masonry(41);
   car.box(-2.201,1.409,0,.127,.026,1.628,gilt);
   car.box(-2.199,2.46,0,.121,.028,1.623,gilt);
   car.masonry(0);
   car.drum(-1.325,2.429,0,.143,.172,.048,gilt,12);
   car.drum(-1.325,2.384,0,.073,.122,.046,glass,12);
   car.ember(-1.325,2.381,0,1.93,.98,0);
   car.box(-1.328,1.133,0,1.59,.087,1.721,gilt);
   car.box(-1.328,2.709,0,2.195,.236,2.08,coal);
   car.box(-1.328,2.655,0,2.226,.091,2.126,gilt);
   // Raised clerestory and gold-edged teal roof, inside the portal gauge.
   car.masonry(43);
   car.box(-1.32,2.938,0,1.59,.165,.81,red);
   for(const d of [-1,1]){
    for(let i=0;i<5;i++)car.box(-1.9+.29*i,2.968,.41*d,.211,.091,.014,glass);
    car.masonry(41);
    car.box(-1.32,2.786,.986*d,2.168,.048,.083,gilt);
    car.masonry(0);
   }
   car.box(-1.32,3.097,0,1.72,.042,.94,gilt);
   car.box(-1.32,3.139,0,1.65,.066,.905,coal);
   // Keep a clear sightline over the shoulders of the boiler.
   const barrel=1.357,p=(x,k,w)=>[x,barrel+cos(k*PI/8)*w,sin(k*PI/8)*w];
   for(let k=0;k<16;k++){
    for(let h=0;h<4;h++){
     const a=-.411+h*.661;
     for(const [l,w,s,c] of [[a,.727,.661,'#85292c'],[a+.55,.76,.094,gilt]])
      car.quad(p(l,k,w),p(l+s,k,w),p(l+s,k+1,w),p(l,k+1,w),c);
    }
    car.tri(p(-.411,0,0),p(-.411,k+1,.727),p(-.411,k,.727),coal);
    car.tri(p(2.233,0,0),p(2.233,k,.727),p(2.233,k+1,.727),coal);
   }
   car.drum(stackX,2.019,0,.201,.198,.769,coal,12);
   car.drum(stackX,2.788,0,.225,.394,.317,coal,12);
   car.drum(stackX,3.105,0,.406,.413,stackY-3.105,gilt,12);
   car.drum(.37,1.957,0,.309,.278,.217,'#802436',16);
   for(let i=0;i<6;i++)car.drum(.37,2.174+i*.053,0,.278*sqrt(1-(i/6)**2),.278*sqrt(1-((i+1)/6)**2),.053,gilt,16);
   for(const d of [-1,1]){
    car.masonry(41);
    car.box(.904,1.461,d*.777,2.47,.052,.054,gilt);
    for(const y of [1.21,1.336]){
     car.box(.779,y,d*.74,2.013,.044,.047,'#b96538');
     for(const x of [-.113,1.006,1.69])car.box(x,y-.014,d*.737,.067,.073,.085,gilt);
    }
    car.masonry(0);
    car.inlay([-1.638,1.571,d*.872],[-1.018,1.571,d*.872],[-1.018,1.113,d*.872],[-1.638,1.113,d*.872],0);
    for(let i=0;i<4;i++)car.box(.015+.67*i,1.41,d*.737,.062,.158,.151,'#763440');
    for(let i=-1;i<2;i++)car.box(-1.328+.414*i,1.212,d*.846,.298,.31,.04,'#862534');
    car.box(-1.328,2.409,d*.886,1.49,.068,.17,gilt);
    car.box(-1.328,2.492,d*.856,1.58,.13,.047,'#88283b');
    car.box(-1.328,1.388,d*.874,1.214,.037,.042,gilt);
    car.box(2.21,.778,d*.71,.257,.206,.193,coal);
    for(let i=0;i<4;i++)car.box(2.35,.388+.15*i,d*(.214+i*.009),.118,.064,.356+i*.012,red);
    for(const x of [-2.134,-.524])car.box(x,1.051,d*.838,.043,1.565,.058,gilt);
   }
   for(let i=0;i<24;i++){
    const a=i*PI/12,c=a+PI/12;
    const end=(u,r,x)=>[x,barrel+cos(u)*r,sin(u)*r];
    car.quad(end(a,.675,2.259),end(c,.675,2.259),end(c,.585,2.279),end(a,.585,2.279),gilt);
    car.quad(end(a,.396,2.262),end(c,.396,2.262),end(c,.297,2.31),end(a,.297,2.31),'#a05940');
    car.tri(end(a,.301,2.294),end(c,.301,2.294),end(0,0,2.432),glass);
    if(i%2===0){
     const [,y,z]=end(a,.517,0);
     car.drum(2.253,y-.024,z,.028,.026,.05,gilt,6);
    }
   }
   car.ember(2.45,barrel,0,4.78,1.73,0);
   car.drum(stackX,2.43,0,.219,.219,.069,gilt,14);
   car.drum(-.151,barrel+.69,0,.06,.07,2.639-barrel-.69,gilt,8);
   car.drum(-.151,barrel+.706,0,.105,.089,.062,'#ae5b32',12);
   car.drum(-.151,2.639,0,.125,.084,.131,gilt,8);
   unit.add(rods);
  }else passengerCoach(car,j);
  unit.add(car.mesh(light.enamel));
  if(j===1){
   const tray=facets(T);
   teaService(tray);
   const tea=tray.mesh(light.enamel);
   tea.name='Bergamot service';unit.add(tea);
  }
  if(j)coachDoors(T,light,unit,j);
  train.add(unit);
  // Derive the removal point from the real extremities of this vehicle.
  const bounds=new T.Box3().setFromObject(unit);
  vehicles.push({unit,wheels,lo:bounds.min.x-unit.position.x,hi:bounds.max.x-unit.position.x});
 }
 train.position.y=railHead;g.add(train);g.userData.train=train;
 const steam=chimney(T,light,stackX,stackY,0,portal);
 train.add(steam);
 g.userData.driveTrain=(clock,gap)=>{
  // A common phase keeps the express rolling through Start and the
  // prologue. A small distance component times its passage with the flight.
  const distance=teaVisit?pitch+1.5+(quiet?0:9.1*sin(.31*(clock-teaVisit.at))):quiet?5.729-.369*(gap-30):((clock*3.171+.06*(67-gap)+16)%60)-25;
  train.position.x=distance;
  train.visible=false;
  for(const {unit,wheels,lo,hi} of vehicles){
   const x=distance+unit.position.x;
   unit.visible=x+hi<railEnd-.18&&x+lo>.18-railEnd;
   if(!unit.visible)continue;
   train.visible=true;
   for(const pair of wheels)pair.rotation.z=-x/drive;
  }
  const crank=-distance/drive;
  rods.position.set(.232*cos(crank),drive+.232*sin(crank),0);
  const chimneyX=distance+stackX;
  steam.visible=!quiet&&chimneyX>-portal&&chimneyX<portal+10.5;
  steam.material.uniforms.nozzle.value=chimneyX;
 };
 // Oak sleepers carry a pair of steel rails. The top of the rail is the
 // wheel contact plane, including the covered section of each approach.
 b.masonry(4);
 const ties=floor(railEnd/.6);
 for(let k=-ties;k<=ties;k++)b.box(k*.6,railHead-.281,0,.192,.17,2.342,k%3?'#714538':'#965a43');
 for(const d of [-1,1]){
  b.masonry(4);b.box(0,railHead-.114,d*gauge,2*railEnd,.114,.142,'#4e4760');
  b.masonry(0);
  railwayPortal(b,grove,r,d,portal,railEnd,railHead,station);
 }
 for(let j=-21;j<=21;j++){
  const x=j*.843;
  b.box(x,14.745,1.871,.121,.48,.132,coal);
  if(j%3===0){
   b.post(x,14.735,1.876,.08,.066,.893,coal,6);
   b.glass(x,15.599,1.876,.135,.154,.337,glass,6);
   b.ember(x,15.77,1.9,3.49,1.16);
   b.hood(x,15.93,1.876,.206,.025,.171,coal,6);
  }
  if(sin(j*.451)>.039){
   grove.bush(x,14.672,2.211,.767+.463*r());grove.flowers(x,14.74,2.366,.624);
   grove.ivy(x,14.641,2.48,1.336,1.089+1.815*r());
  }
 }
 b.box(0,15.14,1.883,35.54,.078,.088,coal);
}

function railLantern(b,center,k,id){
 const [x,y,z]=center;
 const part=(h,r,s,l,c,make=b.brass)=>make(x,y+h*k,z,r*k,s*k,l*k,c,k<.8?4:8);
 b.masonry(0);
 part(-.41,0,.17,.14,'#ac6435');
 part(-.27,.225,.198,.066,'#413445');
 part(-.204,.156,.184,.425,'#ffeb99',b.glass);
 part(.221,.208,.232,.053,'#f2ae52');
 part(.274,.27,.079,.156,'#254751',b.hood);
 part(.43,.07,0,.095,'#ffca6c');
 for(let i=0;i<4;i++){
  const a=(i+.5)*PI/2;
  // Each rail is a single brass strip on the outside of the glass.
  const radius=k<.8?.139:.19;
  const edge=(h,t)=>[x+k*(radius*cos(a)-t*sin(a)),y+h*k,z+k*(radius*sin(a)+t*cos(a))];
  b.quad(edge(-.208,-.019),edge(-.208,.019),edge(.226,.019),edge(.226,-.019),'#6d4332');
 }
 b.ember(x,y,z,k*4.8,1.23,id);
}
// All post-line portals share the same stonework. P maps projection out
// from the face, height over the track and distance across the opening.
function railGate(b,P,R,H,top,base,n,id){
 const compact=R<2,k=compact?.82:1;
 const trim=['#186566','#904333','#305979','#357064','#894533','#544569','#427464','#44487e','#256070','#623858'][id]||'#246069';
 const brass='#e6aa56',ink='#392e41',light='#ffe199';
 const arc=(i,r,d)=>P(d,H+r*sin(i*PI/n),r*cos(i*PI/n));
 // Only the back face of these mouldings is buried in the retaining wall.
 function course(z,y,w,h,depth,color,mat=38){
  const a=z-w*.5,c=z+w*.5;
  const section=d=>[P(d,y,a),P(d,y,c),P(d,y+h,c),P(d,y+h,a)];
  const A=section(depth),B=section(-.044);
  b.masonry(mat);b.quad(...A,color);
  for(let i=0;i<4;i++){const j=(i+1)%4;b.quad(A[i],B[i],B[j],A[j],color,.84)}
  b.masonry(0);
 }
 const outer=R+.434*k,depth=.31*k;
 // Recessed dark joints, then proud individual wedge stones, finished
 // with an inner rim and a narrow gilded archivolt.
 for(let i=0;i<n;i++){
  const a=i+.025,c=i+.975;
  const edge=(angle,d,r)=>arc(angle,r,d*k);
  const key=abs(i+.5-n/2)<.51;
  const front=key?.394:.31+.015*cos(i*7);
  const end=outer+(key?.075*k:0);
  b.masonry(83);
  b.quad(arc(i,R,0),arc(i+1,R,0),arc(i+1,R,.19*k),arc(i,R,.19*k),'#986047');
  b.quad(arc(i,R,.19*k),arc(i+1,R,.19*k),arc(i+1,outer,.19*k),arc(i,outer,.19*k),ink);
  const stone=['#ecc498','#deb28b','#c89071','#e6b789','#d6a47c'][i%5];
  b.quad(edge(a,front,R),edge(c,front,R),edge(c,front,end),edge(a,front,end),key?'#ffcd81':stone);
  for(const j of [a,c])b.quad(edge(j,.19,R),edge(j,front,R),edge(j,front,end),edge(j,.19,end),'#a37056');
  b.quad(edge(a,front,R),edge(c,front,R),edge(c,.19,R),edge(a,.19,R),'#b37c58');
  b.quad(edge(a,front,end),edge(c,front,end),edge(c,.19,end),edge(a,.19,end),'#b37c58');
  b.masonry(0);
  b.quad(edge(i,.203,outer),edge(i+1,.203,outer),edge(i+1,.203,outer+.062*k),edge(i,.203,outer+.062*k),brass);
  b.quad(edge(i,.203,outer+.062*k),edge(i+1,.203,outer+.062*k),edge(i+1,0,outer+.062*k),edge(i,0,outer+.062*k),'#714039');
 }
 const pillar=outer+.56*k,span=pillar+.66*k;
 for(const side of [-1,1]){
  const z=side*pillar,jamb=side*(R+.217*k);
  course(jamb,base,.434*k,H-base,depth,'#d9a57b');
  course(z,base,.76*k,top-base-.18,.39*k,'#905d55');
  course(z,base,.96*k,.34-base,.48*k,'#67515a');
  course(z,.34,.99*k,.13,.54*k,'#d7a276',83);
  course(z,.47,.87*k,.084,.465*k,trim,0);
  course(z,H-.115,.91*k,.23,.467*k,'#f3c68d',83);
  course(jamb,H-.154,.57*k,.154,.405*k,'#ffce93',83);
  course(z,top-.48,.86*k,.16,.47*k,trim,0);
  course(z,top-.32,1.01*k,.176,.57*k,'#d49e71',83);
  course(z,H-.85,.36*k,1.33,.432*k,ink,0);
  timber(b,P(.411*k,H+.31*k,z),P(.756*k,H+.31*k,z),.083,brass);
  railLantern(b,P(.752*k,H-.105,z),k,id);
  b.wash(...P(.65*k,H-.38,z),-2.68,.67,id);
 }
 // A shallow tiled brow projects from the cut. Gold edging curves up
 // at both ends and the railway's winged star marks the centre.
 course(0,top-.143,span*2,.157,.65*k,ink,19);
 course(0,top-.077,span*2+.045,.05,.674*k,brass,0);
 const rim=(i,d,t)=>P(d*k,top+t+.18*(i/8)**6,span*i/8);
 for(let i=-8;i<8;i++){
  const a=(i+8)%4;
  b.inlay(rim(i,-.19,.37),rim(i+1,-.19,.37),rim(i+1,.86,.06),rim(i,.86,.06),14,a/4,.15,(a+1)/4,.91,'#c2e4ec');
  b.quad(rim(i,.86,.06),rim(i+1,.86,.06),rim(i+1,.86,-.018),rim(i,.86,-.018),brass);
  b.quad(rim(i,.86,-.018),rim(i+1,.86,-.018),rim(i+1,-.19,-.018),rim(i,-.19,-.018),trim);
 }
 for(const i of [-8,8])b.quad(rim(i,-.19,.37),rim(i,.86,.06),rim(i,.86,-.018),rim(i,-.19,-.018),trim);
 const crest=(x,y,d=.9)=>P(d*k,top-.066+y*k,x*k);
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){
   const h=.196-i*.122;
   b.quad(crest(side*.28,h),crest(side*(1.17-.21*i),h+.137),crest(side*(1-.21*i),h+.026),crest(side*.28,h-.084),brass);
  }
 }
 for(let i=0;i<8;i++){
  const point=(t,r,d)=>crest(r*cos(t*PI/4),r*sin(t*PI/4),d);
  b.quad(point(i,.43,.916),point(i+1,.43,.916),point(i+1,.43,.36),point(i,.43,.36),ink);
  b.quad(point(i,.43,.916),point(i+1,.43,.916),point(i+1,.36,.938),point(i,.36,.938),brass);
  b.tri(point(i,.36,.938),point(i+1,.36,.938),crest(0,0,.938),trim);
  b.tri(point(i,i%2?.102:.314,.95),point(i+1,i%2?.314:.102,.95),crest(0,0,1.04),i%2?brass:light);
 }
}

// Unroll the stone atlas around the barrel so the courses turn with
// the track. Each half of the vault mirrors at the crown.
function railVault(b,A,B,r,h,n,u,v){
 const arc=(p,i)=>p(h+r*sin(i*PI/n),r*cos(i*PI/n));
 const uv=i=>abs(2*i/n-1);
 for(let i=0;i<n;i++){
  b.inlay(arc(A,i+1),arc(A,i),arc(B,i),arc(B,i+1),58,uv(i+1),u,uv(i),v,'#715661');
 }
}

// A masonry arch, a vaulted lining, and a recessed dark back wall. Both
// portals clear the widest part of the cab and the top of its chimney.
function railwayPortal(b,grove,r,d,mouth,end,y,station){
 const through=station!=null,id=station??-1;
 const back=express.postBack,depth=back-mouth,w=express.bore,base=y-1.016,spring=y+2.418;
 const face='#a26964',inside='#312336',top=spring+w+.677;
 const at=(x,h,z)=>[d*x,h,z];
 const arc=(x,a,radius)=>at(x,spring+sin(a)*radius,cos(a)*radius);
 for(const sign of [-1,1]){
  b.masonry(38);
  b.box(d*(mouth+depth*.5),base,sign*(w+1.19),depth,top-base,2.38,face);
  b.masonry(false);
  b.box(d*(mouth+depth*.5),spring-.13,sign*(w+.019),depth,.13,.166,'#ce905c','both');
  const hook=mouth+depth*.5;
  timber(b,at(hook,y+2.187,sign*(w+.01)),at(hook,y+2.187,sign*(w-.158)),.077,'#7a4432');
  railLantern(b,at(hook,y+1.87,sign*(w-.14)),.64,id);
  // Narrow stone pilasters and a lamp on the outer return.
  b.box(d*(mouth+.253),base,sign*3.801,.623,top-base-.039,.339,'#774557');
  b.glass(d*(mouth+.311),base+2.917,sign*4.106,.132,.179,.571,'#ffe38b',6);
  b.ember(d*(mouth+.311),base+3.206,sign*4.18,4.5,1.23);
  b.hood(d*(mouth+.311),base+3.478,sign*4.106,.247,.09,.143,inside,6);
 }
 const A=(h,z)=>at(mouth,y+h,z*d),B=(h,z)=>at(back,y+h,z*d);
 railVault(b,A,B,w,2.418,16,0,1);
 for(const endFace of through?[mouth,back]:[mouth]){
  const side=endFace===mouth?-1:1;
  b.masonry(38);
  const vertex=t=>at(endFace,top,w*cos(t));
  for(let j=0;j<16;j++){
   const a=j*PI/16,c=(j+1)*PI/16;
   b.quad(arc(endFace,a,w),arc(endFace,c,w),vertex(c),vertex(a),face);
  }
  b.masonry(0);
  railGate(b,(out,h,z)=>at(endFace+side*out,y+h,-side*d*z),w,2.418,top-y,base-y,16,id);
 }
 b.box(d*(mouth+depth*.5),top,0,depth+.16,.23,7.993,'#73555b');
 // Continue the existing bridge deck into the bore at the same height.
 const deck=19.5,floor=y-.23,stop=back-.033;
 b.masonry(4);
 b.box(d*(deck+end)*.5,y-.95,0,end-deck,.72,2.89,'#613946','both');
 b.masonry(0);
 if(!through)b.quad(at(stop,floor,-w),at(stop,floor,w),at(stop,top,w),at(stop,top,-w),'#1d172a');
 for(let k=0;k<13;k++){
  const X=(mouth+2.55+r()*(depth-5.1))*d,Z=4.98*r()-2.49;
  crag(b,X,top+.025,Z,2.841,1.2+2.4*r(),'#675467',r);
  grove.tree(X,top+.776,Z,2.4+4.1*r());
  grove.ivy(X,top+.204,3.887,1.89,1.849+2.039*r());
 }
}

// Keep the stopping mark but carry the platform all the way onto the
// abutment. The sorting room has an open threshold facing the gallery.
function postHouse(b,id,roof){
 const d=Math.sign(postOffset(id)),call=railStops[id];
 const stone='#a0786a',wood='#70332c',blue='#26384c',gold='#e2a343',mint='#266066';
 const P=(x,y,z=-5.97)=>[d*x,15.259+y,z];
 const box=(x,y,z,w,h,l,c)=>b.box(...P(x,y,z),w,h,l,c,'both');
 const bar=(a,c,w,col)=>timber(b,P(...a),P(...c),w,col);
 // The path starts beyond the last step off the coach. Use the same
 // centreline for arrivals, departures and both directions of the route.
 call.footpath=[[7.5,-5.48],[7.73,-5.86],[8.28,-5.97],[13,-5.97],[16.37,-5.97],[17.68,-5.97]]
  .map(([x,z])=>{
   const q=railFrame(localPositionOnTrack(call),call.side*d*x,-call.side*z,.307-express.centre);
   return {x:q.x,y:q.y,z:-q.s};
  });
 b.masonry(38);
 box(16.96,-16.34,-5.68,4.56,16.09,4.67,stone);
 box(16.96,-1.12,-5.68,4.84,.67,4.92,'#ce996f');
 box(16.96,-.45,-5.68,4.94,.39,5.01,blue);
 box(16.96,-.06,-5.68,4.78,.06,4.9,'#dbac7a');
 // Stepped stone corbels spring from the solid arch. A timber truss
 // ties each bearer to the next without filling the opening below.
 for(const x of [3.03,5.59,8.39,11.42,14.21]){
  const end=x<6?-4.89:-6.92;
  const foot=-1.87-min(4.7,x*x*.034);
  b.masonry(38);
  box(x,foot,-2.21,.61,-foot-.63,.69,stone);
  b.masonry(19);
  bar([x,foot,-2.04],[x,-.79,end+.14],.348,wood);
  bar([x,-.89,-1.98],[x,-.89,end],.286,blue);
  b.masonry(89);
  box(x,-.956,end,.386,.181,.28,gold);
 }
 b.masonry(19);
 box(10.54,-.77,-5.964,7.76,.61,1.996,wood);
 box(13.46,-.727,-4.03,1.92,.592,1.92,wood);
 box(10.54,-.24,-5.964,7.79,.16,2.04,mint);
 for(let i=0;i<26;i++)box(6.8+.3*i,-.084,-5.964,.285,.084,1.971,i%2?'#ae6843':'#c37d53');
 box(14.51,-.233,-5.964,.19,.245,1.978,gold);
 for(let i=0;i<6;i++)box(12.66+.32*i,-.145,-4,.301,.145,1.879,'#b3734d');
 bar([6.71,.79,-6.923],[14.61,.79,-6.923],.096,wood);
 for(let i=0;i<=8;i++){
  const x=6.71+.976*i;
  box(x,-.04,-6.923,.091,.93,.106,blue);
  if(!(i%4))harbourLamp(b,...P(x,1.094,-6.923),.69);
  if(i<8)bar([x,.14,-6.923],[x+.976,.71,-6.923],.046,gold);
 }
 bar([6.715,.78,-6.91],[6.715,.78,-4.9],.076,wood);
 for(const end of [6.73,8.36]){
  const x=end<7?2.53:12.39;
  bar([x,.73,-4.892],[end,.73,-4.892],.108,blue);
  for(const u of [x,end,(x+end)*.5])box(u,0,-4.892,.126,.78,.126,wood);
 }
 // Postal stonework, glowing sorting windows, counter and brass envelope.
 b.masonry(38);
 box(18.97,0,-6,.33,3.24,4.09,stone);
 for(const z of [-4.036,-7.91]){
  box(16.83,0,z,4.46,3.23,.187,stone);
  box(14.75,0,z< -6?-7.42:-4.56,.335,3.18,1.16,stone);
 }
 b.masonry(19);
 box(14.75,2.47,-6,.39,.695,2.02,wood);
 box(18.34,0,-6,.77,.87,3.4,wood);
 b.masonry(89);
 box(18.34,.85,-6,.94,.09,3.45,gold);
 // Letter pigeonholes and tied bundles behind the counter.
 b.masonry(19);
 const cubby=(u,y,v)=>P(18.54-d*v,y,u);
 box(18.76,.955,-6,.12,1.62,3.28,blue);
 for(let i=0;i<=3;i++)box(18.56,.95+.526*i,-6,.47,.064,3.32,wood);
 for(let i=0;i<=5;i++){
  const z=-7.6+.64*i;
  box(18.55,1,z,.39,1.54,.052,mint);
  if(i===5)break;
  for(let j=0;j<3;j++){
   const n=i+3*j+id;
   if(n%4===1)continue;
   const y=1.014+.526*j,h=.151+.063*(n%4);
   stationParcel(b,cubby,z+.32,y,0,.487,h,.359,n%2);
  }
 }
 for(let k=0;k<4;k++){
  const x=15.36+.94*k;
  box(x,.91,-8.025,.77,1.48,.089,blue);
  b.masonry(17);box(x,1.032,-8.081,.608,1.256,.062,'#ffbe67');b.masonry(19);
  box(x,1.07,-8.134,.057,1.2,.062,wood);
  box(x,1.72,-8.128,.65,.048,.064,wood);
  box(x,.84,-8.147,.9,.106,.348,mint);
 }
 for(const z of [-4.29,-7.65]){
  box(14.49,0,z,.224,3.12,.21,wood);
  harbourLamp(b,...P(14.31,1.95,z),.83);
 }
 for(const x of [15.03,18.51])harbourLamp(b,...P(x,2.61),1.07);
 box(16.81,3.077,-5.958,5.17,.196,4.75,wood);
 b.masonry(0);
 shrineCap(b,d*16.81,18.65,-5.958,3.54,2.189,id%3===1);
 b.masonry(89);
 box(14.51,2.542,-6,.12,.502,.932,gold);
 b.masonry(90);
 box(14.44,2.58,-6,.04,.428,.859,'#ffebb2');
 for(const s of [-1,1])bar([14.418,2.988,-6+s*.414],[14.418,2.742,-6],.027,wood);
 box(14.394,2.696,-6,.073,.115,.115,'#b62624');
 b.masonry(0);
}
// Local canopy dimensions, shared by both platform types and the flight shell.
const stationRoof={end:5.304,half:2.28,z:-3.13,base:2.84,eave:2.92,rise:1.12,deck:.248};
function platformCanopy(b,pt,id){
 const {end,half,z,base,eave,rise}=stationRoof;
 const oak='#703a36',brass='#ffd472';
 const edge=(u,t)=>pt(u,eave+rise*(1-abs(t)),z+half*t);
 const box=(u,h,v,w,H,l,col,cap='both')=>b.box(...pt(u,h,z+v),w,H,l,col,cap);
 // The soffit, gable and tile edges share an exact seam all the way round.
 b.masonry(19);
 box(0,base,0,2*end,eave-base,2*half,'#bc805a','bottom');
 for(const u of [-4,-1.5,1.5,4])box(u,base-.086,0,.123,.1,4.43,oak);
 box(0,base-.064,1.49,10.45,.08,.116,oak);
 b.masonry(0);
 for(const d of [-1,1]){
  for(let k=0;k<12;k++){
   const a=end*(k-6)/6,c=end*(k-5)/6;
   b.inlay(edge(a,0),edge(c,0),edge(c,d),edge(a,d),id%3===1?10:14,k%3/3,0,(k%3+1)/3,1);
  }
  b.masonry(19);
  box(0,base-.038,d*half,2*end,.143,.088,oak);
  b.masonry(89);
  box(0,eave-.018,d*half,2*end,.052,.11,brass);
  // Mitred verge boards frame the recessed sunburst on each end.
  const face=end*d,rake=[-1,0,1].map(t=>edge(face,t));
  b.masonry(19);
  b.tri(rake[0],rake[1],rake[2],'#bd7354');
  moulding(b,rake,0,.144,oak);
  box(face,base-.052,0,.164,.185,4.68,oak);
  b.masonry(89);
  moulding(b,[-1,0,1].map(t=>edge(face+.08*d,t)),0,.035,brass);
  box(face+.087*d,base+.021,0,.026,.034,4.66,brass);
  // A folded brass cap covers the end grain where all three boards meet.
  const cap=(i,r,out)=>pt(face+d*out,eave+rise+r*cos(i*PI/2),z+r*sin(i*PI/2));
  for(let i=0;i<4;i++){
   b.tri(cap(i+1,.193,.046),cap(i,.193,.046),cap(0,0,.046),'#895333');
   b.quad(cap(i,.193,.046),cap(i+1,.193,.046),cap(i+1,.14,.132),cap(i,.14,.132),'#bc773b');
   b.quad(cap(i,.14,.132),cap(i+1,.14,.132),cap(i+1,.105,.133),cap(i,.105,.133),brass);
   b.tri(cap(i,.105,.133),cap(i+1,.105,.133),cap(i,0,.17),'#206173');
  }
  b.masonry(19);
  for(const s of [-1,1]){
   const p=(v,h)=>pt(face+d*.025,h,z+s*v);
   timber(b,p(1.06,2.99),p(1.06,3.5),.08,oak);
   timber(b,p(1.1,3.39),p(1.72,2.97),.074,oak);
  }
 }
 b.masonry(89);
 box(0,eave+rise-.061,0,2*end+.14,.156,.15,brass);
 b.masonry(0);
}
// Wrap the faces themselves. The ribbon runs from one folded end to
// the other and the address is readable from either side of the counter.
function stationParcel(b,pt,x,y,z,w,h,l,style){
 const p=(u,v,t)=>pt(x+u*w*.5,y+v*h,z+t*l*.5);
 const u=style*.5+.009,U=u+.482;
 b.inlay(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),27,u,.008,U,.409);
 for(const d of [-1,1]){
  b.inlay(p(-d,0,d),p(d,0,d),p(d,1,d),p(-d,1,d),27,u,.701,U,.425);
  b.inlay(p(d,0,d),p(d,0,-d),p(d,1,-d),p(d,1,d),27,u,.992,U,.717);
 }
}
function stationCounter(b,pt,d,id){
 const z=-3.81,centre=2*d,oak='#a55a39',brass='#d69d48';
 const box=(h,w,H,l,col)=>b.box(...pt(centre,h,z),w,H,l,col,'both');
 // A continuous worktop, rebated cabinet and plinth for each bank.
 b.masonry(19);
 box(.059,2.83,.059,.795,'#512635');
 box(.118,2.9,.362,.848,'#743435');
 box(.48,2.96,.094,.91,oak);
 b.masonry(89);
 box(.461,2.928,.025,.872,brass);
 for(const side of [-1,1]){
  const stile=(u,v)=>pt(centre+side*u,v,z+side*.432);
  for(let j=0;j<6;j++){
   const u=(j-2.5)*.466;
   cabinetDoor(b,stile(u+.226,.467),stile(u-.226,.467),stile(u-.226,.132),stile(u+.226,.132),id%4);
   b.box(...stile(u+(j%2?-.164:.164),.304),.041,.057,.054,brass,'both');
  }
  const end=(u,v)=>pt(centre+side*1.458,v,z-side*u);
  cabinetDoor(b,end(.365,.467),end(-.365,.467),end(-.365,.132),end(.365,.132),id%4);
 }
 b.masonry(0);
 // Keep successively smaller parcels fully supported on the one below.
 for(let i=1;i<=3;i++){
  const a=.135*sin(2*i+id+d),c=cos(a),s=sin(a);
  const offset=.064*sin(3*i+id+d);
  const stack=(u,v,t)=>pt(d*i+c*u-s*t,v,z+offset+s*u+c*t);
  let h=.574;
  for(let j=0;j<i;j++){
   const seed=id+i*3+j+(d<0?1:0),height=.208+.043*(seed%4);
   stationParcel(b,stack,.032*j*d,h,-.028*j,.74-.114*j,height,.59-.09*j,seed%2);
   h+=height;
  }
 }
}
// Town stops and viaducts share the same platform and station colours.
function postalPlatform(T,b,call){
 const {id}=call,local=call.town!=null;
 const roof=['#2e8291','#bd392c','#4e7eaa','#25745a','#bd5722','#7658a1','#c47b18','#4a539e','#297283','#a53354'][id];
 const brass='#ffd472',paint='#ffebb2',wood='#653340',slate='#343450';
 const x=local?0:postOffset(id),y=stationRoof.deck+(local?0:express.head);
 const block=(u,h,z,w,H,d,color)=>b.box(x+u,y+h,z,w,H,d,color,'both');
 const pt=(u,h,z)=>[x+u,y+h,z];
 const beam=(a,c,w,color)=>timber(b,pt(...a),pt(...c),w,color);
 b.masonry(38);block(0,-.77,-3.07,10,.7,3.78,wood);
 b.masonry(19);
 block(0,-.07,-3.07,10,.09,3.78,paint);
 block(0,.02,-3.08,9.99,.012,3.61,'#482734');
 for(let i=-5;i<=5;i++)block(0,.032,-3.08+i*.328,9.99,.027,.323,i%2?'#c37a44':'#9f6045');
 for(const d of [-1,1]){
  b.masonry(19);
  beam([4*d,-.74,-4.82],[4*d,-3.39,-2],.41,wood);
  b.masonry(89);
  block(4*d,-.72,-3.3,.44,.25,3.92,brass);
  for(const z of [-4.68,-1.62]){
   const foot=(h,w,H,col)=>block(4*d,h,z,w,H,w,col);
   b.masonry(19);
   foot(.059,.324,.083,wood);
   foot(.142,.266,.327,roof);
   b.post(x+4*d,y+.469,z,.111,.102,2.295,'#904637',8);
   beam([4*d,2.051,z],[3.21*d,2.799,z],.131,'#99513a');
   beam([4*d,2.155,z],[4*d,2.789,z+(z< -3?.71:-.71)],.112,'#99513a');
   b.masonry(89);
   foot(.136,.288,.037,'#bc793a');
   foot(.421,.29,.058,'#d09448');
   foot(.514,.233,.024,brass);
   foot(1.978,.242,.046,'#d09448');
   foot(2.687,.241,.07,'#d09448');
  }
  stationCounter(b,pt,d,id);
 }
 platformCanopy(b,pt,id);
 for(let i=-4;i<=4;i++){
  // Hang the end lamps beyond the upright instead of inside the timber.
  const u=x+i*(abs(i)===4?1.136:1),z=-1.64;
  b.post(u,2.65+y,z,.028,.027,.16,wood,5);
  b.ember(u,2.47+y,z,i%2?2.43:3.61,i%2?.72:.86,id,i===0?1:0);
  b.glass(u,2.31+y,z,.128,.157,.343,i%2?brass:paint,8);
 }
 if(!local)postHouse(b,id,roof);
 // Seat the case on the eave, keeping its rear plate clear of the braces.
 for(const d of [-1,1]){
  const Z=r=>stationRoof.z+d*r;
  b.masonry(19);
  block(0,2.95,Z(2.25),.72,.18,.31,wood);
  for(const u of [-2.83,2.83])block(u,2.79,Z(2.24),.14,.14,.49,wood);
  b.masonry(89);
  block(0,3.083,Z(2.25),.76,.061,.34,'#c38642');
  for(const s of [-1,1])beam([s*.49,3.09,Z(1.83)],[s*.49,3.38,Z(2.16)],.087,brass);
  b.masonry(19);
  block(0,2.06,Z(2.42),6.49,.96,.16,slate);
  for(const u of [-3.14,-1.57,0,1.57,3.14])block(u,2.09,Z(2.332),.052,.896,.046,wood);
  b.masonry(89);
  for(const h of [2.05,2.98])block(0,h,Z(2.42),6.54,.05,.19,'#cb8d48');
  const point=(i,r,k)=>pt(d*sin(i*TAU/40)*r,3.86+cos(i*TAU/40)*r,Z(k));
  for(let i=0;i<40;i++){
   const rim=(r,z,R,h,col)=>b.quad(point(i,r,z),point(i+1,r,z),point(i+1,R,h),point(i,R,h),col);
   rim(.72,2.12,.76,2.1,brass);
   rim(.76,2.1,.82,2.12,'#a66933');
   rim(.82,2.12,.82,2.36,'#283648');
   rim(.82,2.36,.85,2.39,'#b47735');
   rim(.85,2.39,.85,2.46,brass);
   rim(.85,2.46,.787,2.5,'#d39044');
  }
 }
 b.masonry(0);
 const instruments=stationInstruments(T,call);
 instruments.position.set(x,y,stationRoof.z);
 return instruments;
}

// One small atlas per stop. The station name never moves. Two banks of
// preprinted leaves let the timer change without uploading a new bitmap.
function stationEnamel(k,name){
 const metal=k.createLinearGradient(0,0,0,144);
 for(const [t,col] of [[0,'#8c502a'],[.11,'#fff4af'],[.41,'#d59a4b'],[.63,'#93542e'],[.88,'#ffda80'],[1,'#733a27']])metal.addColorStop(t,col);
 const panel=(x,y,w,h,r,col)=>{
  k.fillStyle=col;k.beginPath();k.roundRect(x,y,w,h,r);k.fill();
 };
 k.fillStyle='#311c2d';k.fillRect(0,0,1024,144);
 panel(1,1,1022,142,7,metal);
 const glaze=k.createLinearGradient(0,6,0,138);
 glaze.addColorStop(0,'#321b30');glaze.addColorStop(.35,'#693247');glaze.addColorStop(1,'#311930');
 panel(7,7,1010,130,4,glaze);
 panel(16,15,592,114,22,metal);
 panel(19,18,586,108,20,glaze);
 k.textAlign='center';k.textBaseline='middle';k.font='bold 75px Georgia';
 k.fillStyle='#220e24';k.fillText(name,312,80,494);
 k.fillStyle='#fff0c1';k.fillText(name,312,76,494);
 for(const x of [43,581]){
  k.fillStyle=metal;k.beginPath();
  for(let j=0;j<8;j++){
   const a=j*PI/4;k.lineTo(x+cos(a)*(j%2?5:15),72+sin(a)*(j%2?5:24));
  }
  k.closePath();k.fill();
  for(const y of [37,107])panel(x-2,y-2,4,4,2,'#f2bf62');
 }
 // Recessed timepiece, with turned fasteners and a fixed separator.
 panel(616,10,396,125,14,'#170f21');
 panel(617,9,394,123,13,metal);
 panel(624,15,380,111,9,'#2e1820');
 panel(628,20,372,103,7,'#0a101b');
 for(const x of [633,995])for(const y of [24,120]){
  panel(x-4,y-4,8,8,4,metal);panel(x-2,y,5,1,0,'#764621');
 }
 for(const y of [56,88])panel(847,y-5,10,10,5,'#fff3cf');
 const flap=(x,y,w,h,col,text,size)=>{
  const dark=k.createLinearGradient(0,y,0,y+h);
  dark.addColorStop(0,'#4f5562');dark.addColorStop(.48,'#192233');
  dark.addColorStop(.5,'#0e1420');dark.addColorStop(1,'#2f3745');
  panel(x,y,w,h,6,dark);
  k.font='900 '+size+'px system-ui';k.fillStyle=col;
  k.fillText(text,x+w/2,y+h*.48,w-9);
  const mid=y+h/2;
  k.fillStyle='#090d16';k.fillRect(x,mid-1,w,2);
  k.fillStyle='#ffffff40';k.fillRect(x,mid+1,w,1);
  for(const u of [x,x+w-4]){
   k.fillStyle='#c9975d';k.fillRect(u,mid-4,4,8);
  }
 };
 for(let row=0;row<2;row++){
  const col=row?'#90ffdb':'#ffdc83';
  for(let n=0;n<10;n++)flap(264+n*64,152+96*row,60,88,col,String(n),76);
  flap(264+row*140,344,134,68,col,row?'LEAVES':'IN',row?34:48);
 }
 // The two unused corners of the flap sheet hold the fanlight and case back.
 k.save();k.translate(662,410);
 const sun=k.createRadialGradient(0,0,8,0,0,83);
 sun.addColorStop(0,'#fff8b8');sun.addColorStop(.55,'#ffbd56');sun.addColorStop(1,'#c45130');
 for(const [r,col] of [[1.04,'#381c29'],[.96,'#f4c46c'],[.91,'#442439'],[.83,sun],[.36,'#623133'],[.3,'#fff8c3']]){
  k.beginPath();k.ellipse(0,0,96*r,64*r,0,PI,TAU);
  k.fillStyle=col;k.fill();
 }
 k.lineWidth=3.5;k.strokeStyle='#703839';
 for(let i=1;i<9;i++){
  const u=96*cos(i*PI/9),v=-64*sin(i*PI/9);
  k.beginPath();k.moveTo(.33*u,.33*v);k.lineTo(.86*u,.86*v);k.stroke();
 }
 k.fillStyle='#4a2631';k.fillRect(-97,-3,194,4);k.restore();
 k.save();k.translate(962,214);
 const patina=k.createRadialGradient(-5,-24,0,0,0,51);
 patina.addColorStop(0,'#436269');patina.addColorStop(1,'#15263b');
 k.fillStyle=patina;k.fillRect(-56,-56,112,112);
 k.strokeStyle='#c18a49';k.lineWidth=2;
 k.beginPath();k.arc(0,0,40,0,TAU);k.stroke();
 k.fillStyle='#f1ba68';
 for(let i=0;i<8;i++){
  k.rotate(PI/4);k.beginPath();k.arc(0,47,2.25,0,TAU);k.fill();
  k.beginPath();k.moveTo(-5,0);k.lineTo(0,i%2?31:17);k.lineTo(5,0);k.fill();
 }
 k.restore();
}
function stationDial(k,minute){
 k.save();k.translate(128,280);
 function disc(r,col){
  k.fillStyle=col;k.beginPath();k.arc(0,0,r,0,TAU);k.fill();
 }
 const gold=k.createLinearGradient(-92,-83,92,83);
 for(const [t,col] of [[0,'#ffedaa'],[.31,'#d89038'],[.58,'#784024'],[.83,'#ffd071'],[1,'#ac612c']])gold.addColorStop(t,col);
 const ivory=k.createRadialGradient(-12,-24,12,0,0,109);
 ivory.addColorStop(0,'#fff9e7');ivory.addColorStop(.86,'#ffedba');ivory.addColorStop(1,'#cd955c');
 disc(127,'#331f2c');disc(121,gold);disc(115,'#283045');disc(109,ivory);
 disc(66,'#c59459');disc(64,'#fae7bb');
 k.textAlign='center';k.textBaseline='middle';
 for(let i=0;i<60;i++){
  const a=i*TAU/60;
  k.save();k.rotate(a);k.fillStyle='#392a37';
  if(i%5)k.fillRect(-1,-104,2,5);
  else{
   k.fillRect(-2.5,-105,5,10);
   k.fillStyle='#d6ae71';k.beginPath();
   k.moveTo(-4,-20);k.lineTo(0,i%15?-47:-59);k.lineTo(4,-20);k.fill();
   k.rotate(-a);
   k.font='bold '+(i%15?24:28)+'px Georgia';k.fillStyle='#211d30';
   k.fillText(String(i/5||12),sin(a)*81,1-cos(a)*81);
  }
  k.restore();
 }
 function hand(turn,length,w,col){
  k.save();k.rotate(TAU*turn);
  k.fillStyle=col;k.shadowColor='#57251377';k.shadowOffsetY=2;k.shadowBlur=2;
  k.beginPath();k.moveTo(0,-length);
  k.lineTo(w,-length*.71);k.lineTo(w*.44,16);k.lineTo(0,22);
  k.lineTo(-w*.44,16);k.lineTo(-w,-length*.71);
  k.closePath();k.fill();k.restore();
 }
 hand(minute/720,49,8,'#172239');hand(minute/60,68,5,'#892934');
 disc(10,'#292032');disc(7,gold);disc(3,'#fff4bc');k.restore();
}

function stationInstruments(T,call){
 const page=document.createElement('canvas');page.width=1024;page.height=416;
 const k=page.getContext('2d');stationEnamel(k,call.name);
 const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;
 const paint=new T.MeshBasicMaterial({map});paint.userData.placards=true;
 const geo=new T.BufferGeometry(),mesh=new T.Mesh(geo,paint);
 mesh.name='Station clock · '+call.name;
 mesh.userData.skipSunCast=true;
 const xyz=[],uv=[],indices=[],leaves=[];
 function vertex(x,y,z,u,v){
  xyz.push(x,y,z);uv.push(u/page.width,1-v/page.height);
  return xyz.length/3-1;
 }
 // Both faces share the same texture and train time. Mirror the mounting,
 // never the lettering or direction of the hands.
 for(const d of [-1,1]){
  const centre=vertex(0,3.86,d*2.5,128,280);
  for(let i=0;i<=40;i++){
   const a=i*TAU/40,c=cos(a),s=sin(a);
   const j=vertex(d*s*.787,3.86+c*.787,d*2.5,128+s*124,280-c*124);
   if(i)indices.push(centre,j,j-1);
  }
  const back=vertex(0,3.86,d*2.12,962,214);
  for(let i=0;i<=40;i++){
   const a=i*TAU/40,c=cos(a),s=sin(a);
   const j=vertex(d*s*.72,3.86+c*.72,d*2.12,962-s*54,214-c*54);
   if(i)indices.push(back,j-1,j);
  }
  const end=d*(stationRoof.end+.019);
  const sill=vertex(end,2.981,0,662,410);
  for(let i=0;i<=24;i++){
   const a=i*PI/24,c=cos(a),s=sin(a);
   const j=vertex(end,2.981+s*.713,-d*c*1.02,662+c*96,410-s*64);
   if(i)indices.push(sill,j-1,j);
  }
  function panel(x,w,y,h,z){
   const i=xyz.length/3;
   for(const v of [y,y+h])for(const u of [x,x+w])
    vertex(d*(u-512)/160,2.54+(72-v)/160,d*z,u,v);
   indices.push(i,i+2,i+1,i+1,i+2,i+3);
   return i;
  }
  panel(0,1024,0,144,2.52);
  for(const [n,x] of [639,780,863,928].entries()){
   const w=n?60:134;
   leaves.push({n,d,top:panel(x,w,28,44,2.538),bottom:panel(x,w,72,44,2.538),hinge:panel(x,w,28,44,2.55)});
  }
 }
 const pos=new T.Float32BufferAttribute(xyz,3),tex=new T.Float32BufferAttribute(uv,2);
 geo.setAttribute('position',pos);geo.setAttribute('uv',tex);geo.setIndex(indices);
 function half(i,n,which,lower){
  const row=floor(which/10),x=n?264+64*(which%10):264+row*140;
  const w=n?60:134,h=n?44:34,y=(n?152+row*96:344)+(lower?h:0);
  for(let j=0;j<4;j++)tex.setXY(i+j,(x+(j%2?w:0))/page.width,1-(y+(j>1?h:0))/page.height);
 }
 let minute=-1,last,start=0,previous,current,moving=false,tickAt;
 function update(clock=railClock){
  const now=daylightMinute(g.bay?.phase??0);
  if(now!==minute){
   minute=now;stationDial(k,minute);map.needsUpdate=true;
  }
  const {delay,remaining}=platformTime(call,0,clock);
  const seconds=Math.ceil(max(0,(delay>0?delay:remaining)-1e-7));
  const state=delay>0?seconds:-seconds;
  const elapsed=clock-tickAt;
  tickAt=clock;
  if(last!==state){
   const row=delay>0?0:10;
   previous=current;
   current=[row,row+floor(seconds/60),row+floor(seconds%60/10),row+seconds%10];
   moving=!!previous&&!quiet&&elapsed>0&&elapsed<.5;
   last=state;start=clock;
  }else if(!moving)return;
  const t=moving&&clock>=start?clamp((clock-start)/.21):1;
  moving=t<1;
  for(const {n,d,top,bottom,hinge} of leaves){
   const next=current[n],flip=moving&&previous[n]!==next;
   half(top,n,next,false);
   half(bottom,n,flip?previous[n]:next,true);
   // The outgoing top leaf tips forward, revealing the new bottom
   // on its reverse. Collapse the leaf into its hinge between ticks.
   const back=t>=.5,edge=flip?.275*cos(t*PI):0,depth=flip?.275*sin(t*PI):0;
   if(flip)half(hinge,n,back?next:previous[n],back);
   for(let j=0;j<4;j++){
    const free=(j>1)===back;
    pos.setY(hinge+j,2.54+(free?edge:0));
    pos.setZ(hinge+j,d*(2.548+(free?depth:0)));
   }
  }
  pos.needsUpdate=tex.needsUpdate=true;
 }
 mesh.userData.update=update;update();
 return mesh;
}
