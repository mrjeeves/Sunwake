// Distances and speeds use the travel scale. The paper shares the
// artists' scale with the residents (about 2.1 tall) and their furniture.
const chartMetres=6.4,boardingSpeed=19.6,slowFlight=24,glideSpeed=81,sprintSpeed=130;
// Only the pilot's toggle writes this preference. A saved zero means cruise.
const prefersSlowFlight=()=>read('slowFlight',1)!==0;
const swoopDuration=3.5,swoopCooldown=10;
const rollDuration=.56,rollRest=.24,rollExtra=.6;
const wingRadius=.10,paperScale=wingRadius/1.081;
const metres=d=>round(d*chartMetres);
function roamAim(x,y){
 const dead=(v,k)=>Math.sign(v)*pow(clamp((abs(v)-k)/(1-k)),1.23);
 const r=g.coast;
 if(!g.bay){r.turn=dead(x,.105);r.lift=dead(y,.151);return}
 // Fine corrections near centre, with the full range still reachable.
 const trim=(v,k)=>{
  const q=clamp((abs(v)-k)/(1-k));
  return Math.sign(v)*q*(.94+.06*q);
 };
 r.turn=trim(x,.043);
 // Give pitch a much finer middle range while preserving a committed
 // dive at the rim. This curve acts on this frame's input, without lag.
 const pitch=trim(y,.085);
 r.lift=pitch*(.54+.46*pitch*pitch);
}
function roamBurst(gate=false){
 if(mode!=='fly'||paused)return;
 const r=prepareCoast();if(!r||g.bay&&(r.slow||rideRelaxed())&&gate!==true)return;
 if(canDash()&&!r.away)return fireDash();
 if(r.burst||r.recharge)return;
 if(r.guide)guideHome();
 // The four inputs all spend one charge. Only a launch from hover
 // supplies its own forward motion. A pilot already flying can brake.
 if(g.bay){
  if(controls.throttle<0)return;
  g.bay.pilot=null;
  if(!controls.throttle&&!g.bay.threadFlight)r.push=swoopDuration;
 }
 r.burst=swoopDuration;r.recharge=swoopCooldown;r.rush=1;
 controls.paintSwoop(r);whistle(0);
 if(g.bay)return;
 r.slow=false;$('#drift').setAttribute('aria-pressed','false');
 canvas.focus({preventScroll:true});
}
// Recheck live input when either lock clears. Relax never spends a
// charge, cancels cruise or queues a burst from a released stick.
function resumeSwoop(e){
 if(g.bay&&!e.slow&&!e.recharge&&!e.burst&&controls.repeatSwoop()&&controls.throttle>0)roamBurst();
}
function roamSlow(){
 const r=g.coast;if(!r)return;
 if(rideRelaxed()){
  if(paused||mode!=='fly'||bayDialog.open||windMap.open||!questRows.hidden||g.bay.trailScene)return;
  show('Ride','Turning off Relax will disable games while riding.','','Yes',()=>{
   setRideMode(0);
   setRelax(r,false);
   resume();
  },[['No',resume]]);
  $('#options button').id='keepRelax';
  return;
 }
 setRelax(r,!r.slow);
}
function setRelax(r,on){
 if(r.guide)guideHome();
 if(r.burst)r.push=0;
 r.slow=on;r.burst=0;
 r.rush=0;resumeSwoop(r);controls.paintSwoop(r);
 if(g.bay){save('slowFlight',Number(r.slow));slowSwitch(r)}
 $('#drift').setAttribute('aria-pressed',String(r.slow));tone(r.slow?3:6,.076,1.21);
 canvas.focus({preventScroll:true});
}
const coastNotes=[
 ['Saltwater hello','Brush the water with a wing.'],
 ['The lantern garden','Visit a golden island on the chart.'],
 ['Under the arch','Slip below a bridge near the water.'],
 ['A little cloud of your own','Climb up above the treetops.'],
 ['Rainbow spray','Fly close to a waterfall.'],
 ['All aboard','Fly over the railway bridge.'],
 ['Wing to wing','Fly beside a gull or skim above a manta.']
];
function coastMoment(i){
 const e=g.coast;if(e.cooldown[i]>e.age)return;
 e.cooldown[i]=e.age+12;
 const fresh=!(e.stamps&(1<<i));
 e.stamps|=1<<i;
 if(fresh&&!g.bay)save('coast-'+g.level.b,e.stamps);
 if(i===0){splash();e.friend=7.7;whaleCall()}
 if(i===1){chirp();e.flock=11}
 if(i===2){whistle(0);e.wake=2.6}
 if(i===3){e.cloud=7.25;phrase(3)}
 if(i===4){e.spray=4.2;splash();bell(4)}
 if(i===5){tone(-2,.16,1.28,0,1.123,.15);tone(1,.11,.84,.31,.98,.14)}
 if(i===6){chirp();tone(9,.083,1.17,.34)}
 if(fresh){
  e.pulse=2.85;e.note=i;
  if(g.bay?.say&&e.age-g.bay.say.at<g.bay.say.duration)flyReceipt(g.bay,'✦  '+coastNotes[i][0],true,true);
  bell(6);if(e.away)tip();
 }
}
function coastPlay(dt){
 const e=g.coast,{islands,spans,springs}=e.chart;
 const near=o=>hypot(e.x-o.x,e.s-o.s);
 for(const key of ['friend','flock','cloud','spray','pulse','wake'])e[key]=max(0,(e[key]||0)-dt);
 e.run=e.y<1.14&&e.speed>.1?e.run+dt:0;
 if(e.run>.32&&!e.skimming){coastMoment(0);e.skimming=true}
 if(e.y>1.88)e.skimming=false;
 if(e.y>22.5&&!e.soaring){coastMoment(3);e.soaring=true}
 if(e.y<18)e.soaring=false;
 for(const a of islands)if(coastLantern(a)&&near(a)<a.size+4.6&&e.y<22&&!e.flock){e.garden={x:a.x,s:a.s};coastMoment(1)}
 wingWatch(e,dt);
 escortStep(e,dt);
 for(const a of springs)if(near(a)<10&&e.y<16)coastMoment(4);
 for(const a of spans){
  const dx=e.x-a.x,ds=e.s-a.s;
  const x=abs(dx*a.c+ds*a.sn),z=abs(dx*a.sn-ds*a.c);
  if(z<1.42&&x<8&&e.y<8.9)coastMoment(2);
  if(!a.index&&z<5.2&&x<17&&e.y>14&&e.y<26)coastMoment(5);
 }
}
function coastLantern(a){
 if(g.bay)return region.lamps.includes(a.index);
 return a.index===0||a.index===11||books[g.level.b].landmark!=='beacon'&&(a.index===5||a.index===8);
}
// A single speed along the nose, shared by climbs and descents. Pitch
// controls direction only. Integrate both the launch and the short brake
// so tapping to nudge covers the same distance at different frame rates.
function mountMotion(e,drive,pace,dt){
 // Only longitudinal travel is signed. Speed stays a magnitude for the
 // weather, line-of-travel clearance, wing load and camera.
 const speed=e.reverse?-e.speed:e.speed;
 const gear=e.slow?slowFlight:e.rush?sprintSpeed:glideSpeed;
 const cruise=drive<0?min(14,gear*.56):gear;
 // A tap commits to one roll. A hold keeps the same side input through
 // the level interval, then starts the next roll on the flight clock.
 const side=e.walkSide?0:e.strafe||0;
 const direction=Math.sign(side);
 if(abs(side)<.44||e.rollHeld!==direction)e.rollHeld=0;
 e.rollDelay=max(0,(e.rollDelay||0)-dt);
 if(abs(side)>.8&&!e.dodge&&(!e.rollHeld||e.repeatRoll&&e.rollDelay<1e-7)){
  e.rollHeld=direction;e.rollDelay=rollDuration+rollRest;
  e.dodge={sign:direction,t:0};
 }
 // Standard strafing shares the forward speed budget on diagonals.
 const lateral=e.dodge?.sign||e.strafe||0;
 const scale=1/max(1,hypot(drive,lateral));
 const goal=drive*cruise*pace*scale;
 const rate=!drive?14:speed*goal<0?17:abs(speed)<abs(goal)?9.4:10.5;
 let velocity=goal+(speed-goal)*exp(-rate*dt);
 if(!drive&&abs(velocity)<.055)velocity=0;
 e.speed=abs(velocity);e.reverse=velocity<0;
 const pitch=e.aimPitch??0;
 const desired=e.heldPitch??e.lift*1.13;
 e.aimPitch=mix(pitch,desired,1-exp(-(abs(desired)<abs(pitch)?19:14)*dt));
 if(!desired&&abs(e.aimPitch)<.0005)e.aimPitch=0;
 const arc=(pitch+e.aimPitch)*.5;
 const distance=goal*dt+(speed-velocity)/rate;
 // Hover translates in world up, independent of where the nose points.
 const trim=e.slow&&!e.rush?.64:1;
 const lift=(e.heave||0)*(e.touchLift?5.1:11.8)*trim;
 e.vertical=velocity*sin(e.aimPitch)+lift;
 let shift=0;
 if(lateral||e.sideSpeed){
  const across=lateral*cruise*pace*scale,old=e.sideSpeed||0;
  const response=across?15:22;
  e.sideSpeed=across+(old-across)*exp(-response*dt);
  shift=across*dt+(old-e.sideSpeed)/response;
  if(!across&&abs(e.sideSpeed)<.025)e.sideSpeed=0;
  if(e.dodge){
   // Integrate the burst along the wing rotation. Its extra velocity
   // peaks halfway around and is zero at either end, even at low FPS.
   const roll=e.dodge,from=smooth(roll.t);
   roll.t=min(1,roll.t+dt/rollDuration);
   shift+=across*rollDuration*rollExtra*(smooth(roll.t)-from);
   if(roll.t===1)e.dodge=null;
  }
 }
 return {along:distance*cos(arc),shift,rise:distance*sin(arc)+lift*dt};
}
function roamStep(dt){
 const e=g.coast,chart=e.chart,unit=g.bay?chartMetres:1;
 const prev={x:e.x,y:e.y,s:e.s};
 const rail=g.bay?railApproach(e,dt):null;
 if(rail?.inside)Object.assign(prev,{x:e.x,s:e.s,y:e.y});
 else if(!rail)e.missed=null;
 const room=g.bay&&!rail?.inside?roomAt(e):null;
 // Move in smaller increments among the buildings. Keep the bank rate
 // independent of travel, including when the pilot only wants to look.
 // A house behind a platform must not slow a timed window approach.
 // Keep the doorway assist and collisions if the pilot turns into town.
 const platform=g.bay?.trainView&&room?.edge>2;
 const near=max(platform?0:room?.scale||0,rail?.detail||0);
 e.detail=near;
 const boarding=g.bay?.trainView&&!e.coach;
 // The timed approach is calibrated to 7.3 world units. Keep the
 // moving window reachable on the cue, with a short brake indoors.
 // Precision around a coach or inside a room, full speed on the street.
 const cabin=room?.low?ramp(3.9,.2,room.edge):0;
 // Coach lengths and sashes are unchanged. Preserve their tuned
 // aisle speeds even as the open-air gears get faster.
 const aisle=rail?.inside ? .23*(e.rush ? 81/sprintSpeed : e.slow ? boardingSpeed/slowFlight : 51/glideSpeed) : 1;
 const brake=platform?0:(e.rush?.2:e.slow?.47:.39)*cabin;
 // Briefly soften forward movement as the train takes up the paper.
 // Holding through still crosses the cabin for the golden ticket.
 const seat=e.coach;
 if(seat?.settle)seat.settle=max(0,seat.settle-dt);
 const welcome=seat?.settle?1-.52*ramp(0,.46,seat.settle):1;
 const stride=welcome*(g.bay&&!g.bay.pilot?(boarding&&!e.rush?boardingSpeed/(e.slow?slowFlight:glideSpeed):aisle*(1-brake)):1);
 const drive=g.bay?controls.throttle||(e.push>0?1:0):1;
 if(g.bay){
  if(drive||g.bay.pilot||e.heave||e.strafe||e.turn||e.lift)g.bay.launched=true;
  if(e.windowOrbit){
   // Settle sooner if the pilot takes over. Use the flight clock so
   // pausing at the sill also pauses the sweep.
   if(g.bay.launched||controls.look.active)e.orbitLead=(e.orbitLead||0)+2.4*dt;
   e.windowOrbit=quiet?0:1-ramp(.42,3.76,e.age+(e.orbitLead||0));
  }
  e.push=max(0,e.push-dt);
 }
 // Ease the camera and wind streaks independently of the actual gear.
 g.slip=e.rush*ramp(0,.24,e.burst)*ramp(swoopDuration,swoopDuration-.14,e.burst);
 let motion;
 const o=nextItem();
 const pace=g.bay?bayWeather(e,dt,room):1;
 if(g.bay?.beat)playKeepsake(g.bay,e,drive||e.heave||e.strafe||e.turn||e.lift||e.dodge||e.heldPitch||controls.look.active||g.bay.threadFlight||g.bay.pilot);
 if(g.bay?.trailScene&&!g.bay.threadFlight&&(drive||e.heave||e.strafe||e.turn||e.lift||e.dodge||e.heldPitch))
  endTrailScene(g.bay);
 if(g.bay?.trailScene)faceTrailScene(g.bay,e,dt);
 if(g.bay?.threadFlight&&flyTrail(e,prev,rail,drive,pace,dt)){
  finishRoam(e,dt,prev,Infinity);return;
 }
 if(!e.guide&&o?.moving&&freeGate(o))o.phase+=1.61*dt;
 const left=e.guide?homeStep(e,dt):Infinity;
 const ease=hz=>1-exp(-hz*dt);
 // Turn in place with exactly the same controls as in forward flight.
 if(!e.guide){
  const inland=-Math.sign(e.x);
  const edge=g.bay?0:ramp(98,140,abs(e.x)),bias=atan2(inland*cos(e.heading),inland*sin(e.heading));
  const assisted=g.bay?travelTurn(e):null;
  const manual=g.bay&&assisted==null;
  const keyed=manual&&e.keyTurn;
  const steering=assisted??mix(e.turn*(keyed?2.48:manual?1.95-.15*e.rush:1.59),clamp(bias*1.37,-1.18,1.18),edge);
  // Guide the turn rate. The same short glide carries through centre and
  // reversals. Integrate the easing over the frame for consistent arcs.
  const response=keyed?26:manual?16-1.35*e.rush:7.9,previous=e.yaw;
  e.yaw=mix(previous,steering,ease(response));
  e.heading+=manual?steering*dt+(previous-e.yaw)/response:e.yaw*dt;
  if(manual){
   motion=mountMotion(e,drive,pace,dt);
   g.slip*=ramp(6,16,e.speed);
  }else{
   // Keep the established inter-zone travel times on the wider chart.
   e.aimPitch=undefined;e.reverse=false;
   const cruise=assisted==null?(e.slow?2.36:15.35+e.rush*9.28-e.lift*1.54+e.wake*.88):
    mix(g.bay.pilot.id!=null?18.2:12,3.7,g.bay.pilot.corner)*unit/1.6;
   e.speed=g.bay?.pilot?.landing?0:mix(e.speed,cruise*pace,ease(3.4));
  }
  const advance=(manual?motion.along:dt*e.speed)*stride/unit;
  const shift=manual?motion.shift*stride/unit:0;
  e.x+=advance*sin(e.heading)+shift*cos(e.heading);
  e.s+=advance*cos(e.heading)-shift*sin(e.heading);
 }
 if(!g.bay)e.miles+=e.speed*dt;
 g.speed=e.speed/depthUnits;
 chart.update(e);
 // Look across the wing tips and along the predicted arc. Guided
 // trips also sample behind the paper to keep the camera clear.
 // Fly from the current height when taking control. A terrain climb can
 // leave the previous setpoint tens of metres below the paper.
 const manual=g.bay&&!g.bay.pilot&&!e.guide;
 // At rest there's no forward arc to clear. Hold the exact spot even
 // beside a cliff, while the sky, wildlife and map keep updating.
 if(manual&&e.speed===0&&!motion.shift&&!motion.rise&&!motion.along){
  e.blocked=false;e.target=e.y;e.dy=e.vertical=0;
  e.look=mix(e.look,e.lift,ease(12));e.bank=mix(e.bank,e.yaw*.21,ease(8));
  finishRoam(e,dt,prev,left);
  return;
 }
 if(manual){
  // Recenter at the height we actually reached, even on a slope. No
  // queued vertical velocity, no lift added when coming out of a dive.
  const floor=.49,ceiling=83,k=exp(-5.6*dt);
  e.target=clamp(e.y+motion.rise*stride/unit,floor+(e.y-floor)*k,ceiling-(ceiling-e.y)*k);
 }else{
  e.vertical=0;
  if(!e.guide)e.target=clamp(e.target+dt*e.lift*(e.slow?5.8:9.55),.49,g.bay?83:39);
 }
 if(manual){
  if(rail&&(motion.along||motion.shift))railPass(e,rail,dt);
  freeClearance(e,prev,rail,dt);
  finishRoam(e,dt,prev,left);
  return;
 }
 if(g.bay?.pilot){
  guidedClearance(e,prev,g.bay.pilot,dt);
  finishRoam(e,dt,prev,left);return;
 }
 let under=e.y<9.05&&e.target<9.35;
 for(const a of chart.spans){
  const dx=e.x-a.x,ds=e.s-a.s;
  if(abs(dx*a.c+ds*a.sn)<7.9&&abs(dx*a.sn-ds*a.c)<5.8){
   if(e.y<9.1){under=true;e.target=min(7.24,e.target)}
   else e.target=max(10,e.target);
  }
 }
 const track=e.heading;
 const cs=cos(track),sn=sin(track),look=g.bay?12.6:17;
 let deck=.49,close=.49;
 for(let j=-4;j<=19;j++){
  const d=j<0?j*1.62:j*look/19;
  const t=d*unit/max(3.8*stride,e.speed*stride),ang=j<0?0:clamp(e.yaw*t,-1.5,1.5)*.5;
  const x=e.x+d*sin(track+ang),s=e.s+d*cos(track+ang);
  const spread=(j<0?.38:j<5?1.02:1.36)/(g.bay?1.3:1);
  const floor=max(chart.floorAt(x,s,under,manual),chart.floorAt(x+cs*spread,s-sn*spread,under,manual),
   chart.floorAt(x-cs*spread,s+sn*spread,under,manual));
  if(!floor)continue;
  const weight=d<0?ramp(-10,-3,d):ramp(look,2.4,d);
  deck=max(deck,(floor+(1.32/unit))*weight);
  if(!j)close=floor+(.64/unit);
 }
 const home=ramp(20,2,left);
 let want=mix(max(deck,e.target),.51+heightUnits*e.routeAlt,home);
 const old=e.y;
 e.blocked=false;
 const rise=clamp((want-e.y)*(want>e.y?5.85:2.38),-10.9,13.65+6*g.slip);
 e.y=max(close*(1-home),e.y+dt*rise);
 if(left<7)e.y=mix(e.y,.51+heightUnits*e.routeAlt,ramp(7,0,left));
 if(g.bay)e.y=e.target=clearPassage(e,prev,e.y);
 e.dy=mix(e.dy,clamp((e.y-old)*unit/max(dt,.0001),-13,13),ease(4.85));
 e.bank=mix(e.bank,e.yaw*.4,ease(6.87));
 e.look=mix(e.look,clamp(e.dy/11,-1,1),ease(4.9));
 finishRoam(e,dt,prev,left);
}
// The survey provides the long arc. This short sweep follows the actual
// turn, including the space between fixed simulation ticks at high speed.
function guidedClearance(e,prev,trip,dt){
 e.blocked=false;
 const old=e.y,dx=e.x-prev.x,ds=e.s-prev.s,run=hypot(dx,ds);
 const margin=trip.landing ? .11 : .11+.64*ramp(1.33,6.7,e.target);
 let floor=.49;
 const steps=max(1,Math.ceil(run/.16));
 for(let j=0;j<=steps;j++)
  floor=max(floor,e.chart.floorAt(prev.x+dx*j/steps,prev.s+ds*j/steps,true,true)+margin);
 const landing=trip.landing;
 let target=landing?landing.y:e.target;
 if(!landing){
  const ahead=clamp(e.speed/chartMetres,2,12);
  for(let i=1;i<=8;i++){
   const t=ahead*i/8,angle=e.heading+.5*e.yaw*i/8;
   const high=e.chart.floorAt(e.x+sin(angle)*t,e.s+cos(angle)*t,true,true);
   target=max(target,high+margin+.57-t*.48);
  }
 }
 const rise=clamp((target-old)*2.65,-5.8,6.4);
 trip.rate=mix(trip.rate||0,rise,1-exp(-dt*6.6));
 let y=old+dt*trip.rate;
 if(floor>y){
  // If a sharp face enters the curve, ease off forward travel while we
  // climb. Never snap up to the top of a cliff or tunnel through a crest.
  if(floor>old+dt*6.4){
   e.x=prev.x;e.s=prev.s;e.speed*=exp(-10*dt);
   y=old+dt*6.4;
  }else y=floor;
  trip.rate=max(0,trip.rate);
 }
 e.y=e.target=clearPassage(e,prev,max(.49,y),true);
 const ease=hz=>1-exp(-hz*dt);
 e.dy=mix(e.dy,(e.y-old)*chartMetres/max(dt,.0001),ease(5));
 e.bank=mix(e.bank,e.yaw*.38,ease(7));
 e.look=mix(e.look,clamp(e.dy/31,-1,1),ease(4));
}
// Free flight only tests the ground we are actually crossing. A steep
// step deflects the sheet along the contour, never onto the summit.
function freeClearance(e,prev,rail,dt){
 const old=e.y;
 let y=e.target;
 e.blocked=false;
 if(rail?.corridor){
  y=clamp(y,rail.deck,rail.top);
 }else{
  // Follow a gentle slope within the normal climb rate. Let the swept
  // contact solver clip the remaining motion at steeper rock and walls.
  const h=e.chart.floorAt(e.x,e.s,true,true,false,old)+.052;
  y=max(y,min(h,old+dt*2.08));
 }
 if(!rail?.inside&&!rail?.enter)y=clearPassage(e,prev,y,true);
 e.y=e.target=max(.49,y);
 e.dy=mix(e.dy,(e.y-old)*chartMetres/max(dt,.0001),1-exp(-10*dt));
 e.bank=mix(e.bank,e.yaw*.4,1-exp(-8*dt));
 e.look=mix(e.look,clamp(e.dy/28,-1,1),1-exp(-10.3*dt));
 if(rail)checkRailCrossing(e,prev,rail);
}
function finishRoam(e,dt,prev,left){
 if(g.bay){
  // Measure the final displacement after all clearance corrections,
  // before changing local coordinates at a sea crossing.
  e.miles+=hypot(e.x-prev.x,e.s-prev.s);
  paperAttitude(e,dt,prev);
 }
 g.roll=e.bank;g.pitch=e.look;g.alt=clamp((e.y-.49)/heightUnits);
 coastPlay(dt);
 if(g.bay){bayStep(e,dt,prev);return}
 if(left===0)joinCurrent(e.guide.side,e.y);
 else checkReturn(prev);
}
// The plane owns its heading. The chase camera follows the new pose.
function paperAttitude(e,dt,prev){
 const a=e.attitude??={speed:e.speed,grade:0,lean:0,pitch:0,heading:e.heading,view:e.heading,bend:0,buffet:0,lag:0,lead:0,verticalLead:0};
 const chase=(key,value,hz)=>a[key]=mix(a[key],value,1-exp(-hz*dt));
 const spring=(key,to,k,drag)=>{
  const v=key+'Rate';
  a[v]=((a[v]||0)+k*(to-a[key])*dt)*exp(-drag*dt);
  a[key]+=a[v]*dt;
 };
 const flying=ramp(.18,2.16,e.speed);
 a.heading=e.heading;
 // Strafing, hover and carriage travel must never swing the nose.
 const along=(e.x-prev.x)*sin(e.heading)+(e.s-prev.s)*cos(e.heading);
 const slope=atan2(e.y-prev.y,max(.00001,along));
 if(e.reverse)chase('pitch',e.aimPitch||0,14);
 else if(e.blocked)chase('pitch',clamp(slope,-.68,.55),8);
 else if(e.heave||e.strafe||e.dodge||along<.00001)chase('pitch',e.aimPitch||0,14);
 else a.pitch=mix(mix(a.pitch,e.aimPitch||0,1-exp(-14*dt)),slope,flying);
 // Look a little way through a bend. Ease the camera independently of
 // the nose so neither a single segment nor a change in speed jerks it.
 const trail=g.bay.threadFlight;
 const lead=trail?.gaze;
 const offset=lead?clamp(atan2(sin(lead.angle-e.heading),cos(lead.angle-e.heading)),-.19,.19):0;
 const arc=e.heading+offset-a.view;
 const response=quiet?16:lead?4.6:e.keyTurn?11:mix(6.4,7.4,flying);
 const diff=atan2(sin(arc),cos(arc));
 if(lead)a.view+=clamp(diff*(1-exp(-response*dt)),-2.27*dt,2.27*dt);
 else a.view=e.heading+offset-clamp(diff,-.38,.38)*exp(-response*dt);
 // Vary pitch with forward airspeed, not vertical motion, strafing or
 // the brief catch slowdown. Keep manual aiming and Swoop independent.
 const forward=trail?trail.cruise||0:e.reverse?0:e.speed;
 const low=quiet?0:ramp(0,glideSpeed*.94,forward);
 a.cruise??=0;
 chase('cruise',low,low>a.cruise?4.6:3.2);
 const normal=mix(a.grade,a.pitch,.78);
 a.sight??=normal;
 chase('sight',lead?mix(a.pitch,lead.pitch,.65):normal,lead?4.8:10);
 a.trailBlend??=0;
 chase('trailBlend',lead?1:0,6);
 const climb=a.pitch,load=clamp(4*(climb-a.grade),-1,1);
 const rush=ramp(24,51,e.speed),cs=cos(e.heading);
 const wx=g.wind*cs,slow=1-ramp(2,6,e.speed);
 const t=e.age,m=e.miles;
 const weather=g.gale*.4+abs(g.wind)*.52;
 const shake=quiet?0:1;
 const air=shake*(.011+.024*slow+.072*weather+.016*rush);
 const gust=air*(sin(m*.47+t*1.7)+.54*sin(m*.7-t*2.1));
 const bump=g.bay.bump>1.42?g.bay.turn*sin(PI*(g.bay.bump-1.42)/1.04):0;
 const roll=atan2(e.speed*e.yaw,9.81);
 const accel=clamp((e.speed-a.speed)*.43,-1,1);
 chase('speed',e.speed,5);chase('grade',climb,5.2);
 // The paper leads the turn. The camera catches up separately. Compute
 // the wing load from the response instead of feeding it back into yaw.
 const previous=a.lean;
 const bank=trail&&!quiet?mix(.47*roll,Math.sign(e.yaw)*1.01,ramp(.64,2,abs(e.yaw))):.47*roll;
 const lean=clamp((e.mouseBank||0)+bank+(.14+.31*flying)*e.turn+.06*e.yaw+.36*(e.strafe||0)+.18*wx+.16*bump+gust,-1.06,1.06);
 e.mouseBank=(e.mouseBank||0)*exp(-9*dt);
 chase('lean',lean,21);
 a.leanRate=clamp((a.lean-previous)/max(.001,dt),-6,6);
 spring('bend',.045+.087*abs(roll)+.098*load+.052*accel+.047*rush+.043*weather,280,17);
 chase('buffet',gust,14);chase('lag',a.lean,6.3);
 // Only the model rolls. Keep the horizon still, including in a carriage.
 a.roll=e.dodge&&!quiet?TAU*e.dodge.sign*smooth(e.dodge.t):0;
 if(!quiet&&trail){
  if(trail.twirl)a.roll+=TAU*trail.twirl.d*smooth((e.age-trail.twirl.start)/.71);
  if(trail.moth?.id==='rail')a.roll+=(trail.moth.value-.5)*.84;
 }
 chase('verticalLead',.55*e.lift,16);
}
// Look along the nose even in a hover. Keep a little space above the
// crease on climbs, so a window at the current pitch stays in sight.
function flightDip(a,e){
 if(g.bay?.firstPost)return -.06;
 // Frame the skyline on arrival. Blend back to the usual chase camera
 // over the first few wingspans, without changing flight pitch or speed.
 const v=e.viewpoint;
 const reveal=v?ramp(27,1,hypot(e.x-v.x,e.y-v.y,e.s-v.s)):0;
 if(v&&!reveal)e.viewpoint=null;
 const hover=.125+.069*ramp(5,36,e.y)-.075*(e.detail||0);
 const rest=mix(mix(hover,min(hover,PI/60),a?.cruise||0),-(v?.tilt??.026),reveal);
 if(!a)return rest;
 const pitch=mix(mix(a.grade,a.pitch,.78),a.sight??a.pitch,a.trailBlend||0);
 return clamp(rest-pitch,-1.07,1.28);
}
// Follow the steepest sightline from the paper to the eye. Orbit up over
// rock first, preserving projected wingspan. An overhang (a sky garden)
// instead shortens the arm. Move out of danger immediately, ease back out.
function clearChase(e,frame,distance,dip,offset,gardens){
 // Preserve the upward view when skimming water. A low orbit alone
 // would bring the horizon back down every time the pilot looked up.
 const descent=-sin(dip)-offset*cos(dip);
 if(descent>0&&e.y>=.49)distance=min(distance,(e.y-.085)/descent);
 const bias=Math.atan(offset),length=distance*hypot(1,offset);
 const elapsed=time-(e.cameraTime??-1),keep=elapsed>=0&&elapsed<.3?exp(-9*elapsed):0;
 const wish=dip+bias,reverse=wish>PI/2?-1:1;
 const tilt=reverse<0?PI-wish:wish;
 let slope=min(PI/2,tilt+(e.cameraLift||0)*keep);
 const dx=-reverse*frame.sine,ds=-reverse*frame.c;
 // A rising arm gets shorter in plan. Stop probing at the new eye,
 // even on a sheer cliff. Use the same triangulated ground as flight.
 let end=length*cos(slope),grade=Math.tan(slope),step=.095;
 for(let run=0;run<end;){
  run=min(end,run+step);
  const floor=e.chart.floorAt(e.x+dx*run,e.s+ds*run,true,true,false,e.y);
  const rise=floor+.035+(floor>0?.105:.045)*min(1,run)-e.y;
  const gap=grade*run-rise;
  if(gap<0){
   slope=atan2(rise,run);grade=rise/run;
   // A downward view lengthens in plan as it levels out.
   end=slope<0?length:length*cos(slope);
  }
  step=gap<.34?.025:.095;
 }
 e.cameraLift=max(0,slope-tilt);e.cameraTime=time;
 const reach=length*cos(slope),hit={t:1};
 gardenContact(gardens,e.x,e.s,e.y,dx*reach,ds*reach,length*sin(slope),hit,.038);
 // The railway cuts the height field down to the tracks. Its rock
 // ceiling is a separate solid, with empty space under the arch.
 const cells=flightCharts.get(region.id)?.cells;
 if(cells&&e.chart===g.coast?.chart){
  for(let t=0;t<max(.001,reach);t+=1.2){
   const group=cells.get(roomCell(e.x+dx*t,e.s+ds*t));
   if(group)for(const p of group)if(p.kind==='rock')
    sweepSpace(p,e.x,e.s,e.y,dx*reach,ds*reach,length*sin(slope),hit);
  }
 }
 e.cameraPull=min(.992,max(1-hit.t,(e.cameraPull||0)*keep));
 return {dip:dip+reverse*e.cameraLift,D:distance*(1-e.cameraPull)};
}
// A clear eye-to-paper ray can still leave a wide near plane inside
// the bank. Fit the actual off-centre frustum, including the lower
// corners when looking down. Keep the depth buffer stable in open air.
function chaseClip(e,frame,boom,y,dip,horizon,aspect){
 const {c,sine:n}=frame,C=cos(dip),S=sin(dip);
 const x=e.x-n*boom,s=e.s-c*boom;
 const floor=(x,s)=>e.chart.floorAt(x,s,true,true,false,e.y);
 let near=.105;
 for(;near>.009;near*=.5){
  const half=near*.57735027;
  let clear=true;
  for(let j=0;j<=2&&clear;j++){
   const up=(2*horizon-j)*half,run=C*near+S*up;
   for(let i=-1;i<=1;i++){
    const side=aspect*i*half;
    if(y-S*near+C*up<=floor(x+n*run+c*side,s+c*run-n*side)+.006){
     clear=false;break;
    }
   }
  }
  if(clear)break;
 }
 return near;
}
function roamStage(){
 const e=g.coast,paper=g.bay&&e.attitude;
 if(g.bay?.talking||g.bay?.beat)return conversationView(g.bay,e);
 // Ride down the centre fold. A geometric move keeps the apparent growth
 // even, while the framing follows the change in *projected* wingspan.
 // Leave the horizon level through a roll and preserve the pilot's zoom.
 const ride=paper&&!quiet?smooth(e.swoopView||0):0;
 const orbit=e.windowOrbit||0;
 const yaw=(paper?mix(paper.view,e.heading,ride):e.heading)+(g.bay?controls.look.orbit:0)+PI*orbit;
 const chase=g.bay?max(16.3-1.05*(e.detail||0),9.7*h/w)*controls.look.zoom:0;
 const seat=mix(1.34,1.94,ramp(1.2,.53,w/h));
 const reach=ride?chase*pow(seat/chase,ride):chase;
 const close=ride?(chase/reach-1)/(chase/seat-1):0;
 const distance=g.bay?paperScale*reach*(1-.46*orbit):6.35+g.slip*.65;
 const bank=g.bay?0:e.bank*(quiet?.012:.107);
 const climb=e.look*(quiet?.49:1),high=e.y;
 const horizon=h*(g.bay?mix(.412+.033*climb,.468,ride):.399+.066*climb);
 const pitch=g.bay?clamp(mix(flightDip(paper,e),.012-(paper?.pitch||0),ride)-controls.look.tilt,-1.24,1.33):.485*ramp(4,32,e.y)+.21*ramp(1.8,10,e.y)*max(0,-climb);
 const shot=g.bay&&trailView(g.bay,e,yaw,pitch);
 const angle=shot?.angle??yaw;
 const frame={angle,c:cos(angle),sine:sin(angle),x:e.x,s:e.s};
 const chaseY=.568-climb*.036-(paper&&!quiet?.04*paper.verticalLead:0);
 // Rise a little above the inside wing in a hard bank. Use lean alone
 // here so a barrel roll never spins or pumps the camera.
 const seatY=1.17-.15*(seat-1.34)+(ride?.107*ramp(.41,1.01,abs(paper.lean)):0);
 const y=h*(g.bay?mix(mix(chaseY,seatY,close),.717,shot?.weight||0):.656-climb*.052);
 const viewX=0,x=w*.5;
 // When looking up at water level, retract the boom just enough
 // to keep the eye above the waves without moving the plane.
 const focal=.866025404*h;
 const desired=shot?.dip??(orbit?mix(pitch,.098,orbit)+.128*sin(PI*orbit):pitch);
 const {D,dip}=g.bay?clearChase(e,frame,distance,desired,(y-horizon)/focal,flightCharts.get(region.id)?.cells.gardens):
  {D:distance,dip:desired};
 const sx=focal/D,offset=(y-horizon)/sx;
 const boom=D*cos(dip)-offset*sin(dip),viewY=high+D*sin(dip)+offset*cos(dip);
 const near=g.bay?chaseClip(e,frame,boom,viewY,dip,horizon/h,w/h):Infinity;
 const s=g.bay?sx*paperScale:min(w*.122,h*.092)*(1-.09*g.slip);
 return {home:0,zoom:0,horizon,sx,cam:0,x,y,s,bank:paper?paper.lean+(paper.roll||0):e.bank+(quiet?0:.018*sin(time*1.6)),
  path:{close,near,horizon:horizon/h,b:g.level.b,road:e.s,frame,D,boom,dip,bank,cs:cos(bank),sn:sin(bank),viewX,viewY,high,px:0}};
}
function coastBook(){
 const e=g.coast;
 const rows=coastNotes.map(([name,hint],i)=>'<div class="'+(e.stamps&1<<i?'found':'')+'"><b>'+(e.stamps&1<<i?'✦ '+name:'◇ '+hint)+'</b></div>').join('');
 show(g.bay?region.name:books[g.level.b].name,'Field notes','<div class="notes">'+rows+'</div>','Keep flying',resume,g.bay?[['Map',()=>{panel.close();openBayMap()}],['Story atlas',openAtlas]]:[['Atlas',openAtlas]]);
}

// The little moving chart shares its bearings with the paper plane. Gold
// lights mark the inhabited headlands, cyan streams the waterfall coves.
function coastCompass(e){
 const box=$('#chart').getBoundingClientRect(),r=box.width*.5;
 place(box.x+r,box.y+r,r/64,r/64);
 c.shadowColor='#180e3e70';c.shadowBlur=8;
 circle(0,0,62,linear(0,-60,0,60,'#203355df','#233459e6'),'#fff0ba',1.7);
 c.shadowBlur=0;
 c.save();circle(0,0,53);c.clip();
 c.rotate(-e.heading);
 const k=g.bay?compassSteps[compassStep]:.84;
 e.chart.contours?.(e,k);
 for(const [i,col] of [[25,'#a9dbe127'],[46,'#a9dbe12e']])circle(0,0,i,null,col,.82);
 if(!g.bay)for(const side of [-1,1]){
  const x=k*(side*37-e.x);
  const margin=x+side*18;
  if(side*margin<66)rect(side>0?margin:-66,-66,side>0?66-margin:66+margin,132,'#477376');
  for(let i=-6;i<7;i++){
   const j=Math.floor(e.s/12)+i;
   const y=k*(e.s-j*12);
   oval(x+side*(18+6*sin(j*2.21)),y,20,13,'#477376');
  }
 }
 if(!g.bay||layers.bridges)for(const p of e.chart.spans){
  const x=(p.x-e.x)*k,y=(e.s-p.s)*k;
  if(g.bay&&p.index%2){
   if(hypot(x,y)<60+k*76)paintLanternTrail(p.index,X=>(X-e.x)*k,S=>(e.s-S)*k,k,true);
   continue;
  }
  if(hypot(x,y)>95)continue;
  place(x,y,k/.84,k/.84,-Math.asin(p.sn));
  for(const z of [-1.7,1.7])line(-23,z,23,z,'#ffd995',1.26);
  for(let j=-20;j<=20;j+=5)line(j,-2.2,j,2.2,'#ffd995',1.26);
  c.restore();
 }
 for(const a of e.chart.islands){
  const x=k*(a.x-e.x),y=k*(e.s-a.s);
  if(hypot(x,y)>71)continue;
  const r=a.size*k/.84;
  if(!g.bay||!bayIslands[a.index].lift)oval(x,y,r*1.18,r*1.23,'#8accc7');
  oval(x,y,r,r*1.095,'#529789');
  oval(x-r*.23,y-r*.14,r*.7,r*.72,'#add887');
  if((!g.bay||layers.lights)&&coastLantern(a)){
   glow(x,y,12,'#ffa547da');star(x,y,7,'#493359',e.heading,.49);
   star(x,y,5.6,'#ffeb8d',e.heading,.43);
  }
 }
 if(!g.bay||layers.falls)for(const a of e.chart.springs){
  const x=k*(a.x-e.x),y=k*(e.s-a.s);
  if(hypot(x,y)>68)continue;
  place(x,y,1,1,e.heading);
  shape('M0 -6Q-9 5 0 6Q9 5 0 -6Z','#70f8ff','#e2ffff',1.2);c.restore();
 }
 // Small, directional silhouettes mark the actual leaders, even behind you.
 if(!g.bay||layers.wildlife)for(const kind of ['ray','gull','crest'])for(let offset=-1;offset<=1;offset++){
  const n=nearestFlight(kind,e.s,seaTime())+offset,p=flightPose(kind,n,0,e.b,seaTime());
  if(g.bay&&kind==='ray'&&n!==0)continue;
  const x=k*(p.x-e.x),y=k*(e.s-p.s);
  if(hypot(x,y)>62)continue;
  place(x,y,1,1,p.heading);
  if(kind==='ray')shape('M0 -4Q3 -1 7 0Q2 1 0 6Q-2 1 -7 0Q-3 -1 0 -4Z','#75f4ff','#194370',1.4);
  else shape('M-7 1Q-4 -4 0 -2Q4 -4 7 1Q3 -1 0 3Q-3 -1 -7 1Z','#fffae2','#333353',1.2);
  c.restore();
 }
 if(g.bay&&layers.roads)paintPostRoads(x=>(x-e.x)*k,s=>(e.s-s)*k,k,e,true);
 if(g.bay)paintRailway(x=>(x-e.x)*k,s=>(e.s-s)*k,k,e,true);
 if(g.bay){
  bayRadar(e,k);
  if(roomFlight.active)for(const peer of roomFlight.peers.values()){
   const q=localPosition(peer),dx=q.x-e.x,dy=e.s-q.s;
   const d=max(.001,hypot(dx,dy)),r=clamp(d*k,13,45);
   place(dx*r/d,dy*r/d,1,1,peer.heading);
   shape('M0 -8 6 6 0 3 -6 6Z',peer.ink,'#10243c',2);
   c.restore();
  }
 }else chartCourse(e,k);
 c.restore();
 drawCompassRose(e,r);
 c.lineJoin='round';
 shape('M0 -10 7 7 0 4 -7 7Z','#fff9df','#452642',2.2);
 shape('M0 -8 0 3 5 6Z','#ff7951');
 c.restore();
}
function coastEffects(e,a){
 const t=quiet?0:e.age;
 if(e.spray&&!quiet){
  const f=ramp(4.2,3.55,e.spray)*ramp(0,1,e.spray);
  c.save();c.globalAlpha=.45*f;
  for(const [i,col] of ['#ff9b8f','#ffdc84','#fff7a2','#8bf8d9','#99d8fc','#cca4ff'].entries()){
   c.beginPath();c.arc(w*.53,h*.92,u*(.666-.007*i),PI,TAU);stroke(col,u*.008);
  }
  c.restore();
 }
 if(!quiet&&e.speed>.1&&(e.spray||e.y<1.45||e.wake||e.cloud>5)){
  const power=max(ramp(1.45,.56,e.y),ramp(0,.84,max(e.wake,e.spray,e.cloud)));
  for(let i=0;i<36;i++){
   const life=(t*(.95+.33*sin(i*13))+i*.773)%1,sign=i%2?-1:1;
   const x=a.x+sign*(.51+life*(1.4+sin(i*9)))*a.s;
   const y=a.y+a.s*(.49+life*2.6-(1.35+.86*cos(i*7))*sin(PI*life));
   alpha(.88*power*sin(PI*life));
   if(e.cloud||e.wake)star(x,y,u*.008,'#fff1a7',life*2);
   else oval(x,y,u*.0026,u*.0061,i%3?'#caffff':'#fffcdc',sign*.6);
  }
  alpha(1);
 }
 if(e.pulse&&!g.bay?.threadFlight&&!g.msg&&!(g.bay?.say&&e.age-g.bay.say.at<g.bay.say.duration)&&(offCourse()||!encounter(nextItem())&&!g.level.duel)){
  c.save();
  alpha(ramp(2.85,2.57,e.pulse)*ramp(0,.58,e.pulse));
  const x=w/2,y=h*.26;
  c.textAlign='center';c.textBaseline='middle';c.shadowColor='#321d42';c.shadowBlur=7;c.shadowOffsetY=2;
  c.font='italic bold '+clamp(.039*u,20,36)+'px Georgia,serif';
  const name=coastNotes[e.note][0];c.fillStyle='#fff4c1';
  c.lineWidth=3;c.strokeStyle='#613c5891';c.strokeText(name,x,y);c.fillText(name,x,y);
  const r=c.measureText(name).width/2+17;
  for(const d of [-1,1])star(x+d*r,y,7+2*sin(t*4),'#ffdc82');
  c.restore();
 }
 if(e.stick){
  const {x,y,dx,dy}=e.stick;
  const rad=dragRadius();
  c.save();c.translate(x,y);c.scale(1,g.bay?1.32:1);
  circle(0,0,rad,'#24173a2d','#fff9dba6',1.4);c.restore();
  line(x,y,x+dx,y+dy,'#fff3c597',3);
  circle(x+dx,y+dy,rad*.36,'#fff1c67c','#fff5e4',1.8);
 }
}
