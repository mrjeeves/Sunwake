// Small gestures trim the line. Sustained steering beyond it banks freely.
const dragRadius=()=>g?.bay?clamp(u*.098,36,76):clamp(u*.128,46,98);
// Free look orbits the paper. Steering changes the heading at the paper's
// position, independent of the camera boom and the cursor's starting point.
function mountLook(startDrive){
 let pointer=null,buttons=0,ignored=0,requested=false,locked=false;
 let orbit=0,tilt=0,zoom=1,zoomTarget=1;
 // Only the camera keeps a little of the last mouse movement in reserve.
 // Input still turns the paper immediately. A change from orbit to steer
 // transfers the same bearing, without adding the drag a second time.
 let followX=0,followY=0,swing=null;
 const wrap=x=>atan2(sin(x),cos(x));
 function face(dx,dy){
  const e=g.coast;
  g.bay.pilot=null;
  e.heading+=dx;e.yaw=0;
  e.mouseBank=clamp((e.mouseBank||0)+dx*1.8,-.54,.54);
  e.heldPitch=e.aimPitch=clamp((e.aimPitch||0)+dy,-1.20,1.20);
  if(e.attitude){
   e.attitude.view=e.heading;
   e.attitude.pitch=e.attitude.grade=e.aimPitch;
  }
 }
 function setButtons(mask){
  // A button first pressed on the dialog belongs to it until released.
  ignored&=mask;
  const last=buttons;buttons=mask&3&~ignored;
  if((buttons&2)&&!(last&2)){
   align();
  }
  if(buttons===3&&last!==3)startDrive();
 }
 function press(ev,onTarget){
  swing=null;
  pointer=ev.pointerId;
  canvas.setPointerCapture(pointer);
  canvas.classList.add('looking');
  if(onTarget)canvas.classList.add('offering');
  hideWisp();setButtons(ev.buttons);
 }
 // Talking releases capture so the dialog stays clickable. Resume the
 // original drag without treating it as a fresh click, turn or launch.
 function snapshot(){
  return pointer!=null&&buttons?{id:pointer,mask:buttons,down:buttons|ignored,orbit,tilt,pitch:g.coast.heldPitch}:null;
 }
 function restore(held){
  if(!held?.mask)return;
  try{
   canvas.setPointerCapture(held.id);
   if(!canvas.hasPointerCapture(held.id))return;
  }catch{return} // The pointer ended outside the game.
  pointer=held.id;buttons=held.mask;ignored=held.down&~held.mask;
  orbit=held.orbit;tilt=held.tilt;
  g.coast.heldPitch=held.pitch;canvas.classList.add('looking');hideWisp();
 }
 function release(){
  const id=pointer;
  pointer=null;buttons=ignored=0;
  canvas.classList.remove('looking','offering');
  if(id!=null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  if(document.pointerLockElement===canvas)document.exitPointerLock();
 }
 // Use ordinary captured drags until a turn reaches the screen edge.
 // In an embedded browser without pointer lock the drag still works.
 function extend(){
  if(requested||locked||!canvas.requestPointerLock)return;
  requested=true;
  try{canvas.requestPointerLock()?.catch(()=>{requested=false})}
  catch{requested=false}
 }
 document.addEventListener('pointerlockerror',()=>{requested=false});
 document.addEventListener('pointerlockchange',()=>{
  requested=false;
  const was=locked;locked=document.pointerLockElement===canvas;
  if(locked&&pointer==null)document.exitPointerLock();
  // A fast F, F can recapture the mouse before the old unlock arrives.
  if(was&&!locked&&pointer!=null&&!canvas.hasPointerCapture(pointer))release();
 });
 for(const name of ['pointerup','pointercancel','lostpointercapture']){
  document.addEventListener(name,ev=>{
   if(ev.pointerId!==pointer)return;
   if(name==='lostpointercapture'&&(requested||document.pointerLockElement===canvas||canvas.hasPointerCapture(pointer)))return;
   release();
  },true);
 }
 // Two contacts on the open sky own the camera until both lift. HUD
 // fingers never enter this set, so movement and steering stay independent.
 const fingers=new Map();
 let levelTap=false,viewAt=0;
 function align(){
  swing=null;
  face(orbit,tilt);orbit=tilt=0;
 }
 // A one-shot turn, independent of throttle. Start from the visible
 // bearing after free look, and take the short arc even across north.
 function turnTo(site){
  const v=g.bay,e=g.coast,q=v.firefly;
  const p=q?.site===site?q.p:bayPoint(v,site);
  const start=(e.attitude?.view??e.heading)+orbit-followX;
  const pitch=clamp((e.aimPitch||0)+tilt-followY,-1.2,1.2);
  if(tilt||followY){
   e.aimPitch=e.heldPitch=pitch;
   if(e.attitude)e.attitude.pitch=e.attitude.grade=pitch;
  }
  orbit=tilt=followX=followY=0;
  e.heading=start;e.yaw=0;
  if(e.attitude)e.attitude.view=start;
  const dx=p.x-e.x,ds=p.s-e.s;
  let arc=hypot(dx,ds)<.01?0:wrap(atan2(dx,ds)-start);
  // Directly astern, honour the side the arrow settled on.
  if(q?.site===site&&q.side&&abs(arc)>2.84&&arc*q.side<0)arc+=q.side*TAU;
  swing={site,start,pitch,arc,t:0,duration:.24+.16*abs(arc)};
 }
 function turnStep(e,dt){
  const v=g.bay;
  if(e.keyTurn||e.turn||v.pilot||v.threadFlight||v.trailScene||e.coach||
     localGuide(v)!==swing.site){swing=null;return}
  const q=v.firefly,p=q?.site===swing.site?q.p:bayPoint(v,swing.site);
  const dx=p.x-e.x,ds=p.s-e.s,d=hypot(dx,ds);
  const {start,pitch,duration}=swing;
  swing.t=quiet?1:min(1,swing.t+dt/duration);
  const f=smooth(swing.t);
  // Allow for drift during the turn without chasing a point we've passed.
  if(d>.5)swing.arc+=clamp(wrap(atan2(dx,ds)-start-swing.arc),-2*dt,2*dt);
  const angle=start+swing.arc*f;
  e.mouseBank=quiet?0:clamp((angle-e.heading)*.064/max(dt,.001),-.36,.36);
  e.heading=angle;e.yaw=0;
  e.heldPitch=mix(pitch,clamp(atan2(p.y-e.y,d),-1.2,1.2),f);
  if(e.attitude)e.attitude.view=angle;
  if(swing.t>=1)swing=null;
 }
 function pan(dx,dy){
  orbit=wrap(orbit+dx);
  const base=g.coast.aimPitch||0;
  tilt=clamp(tilt+dy,-1.20-base,1.20-base);
 }
 function touch(first,ev){
  ev.preventDefault();canvas.setPointerCapture(ev.pointerId);
  fingers.set(first.id,{x:first.lastX,y:first.lastY,startX:first.x0,startY:first.y0});
  fingers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY,startX:ev.clientX,startY:ev.clientY});
  viewAt=first.at;
  levelTap=!first.aimed&&!first.dragged;
 }
 function dragView(ev){
  const p=fingers.get(ev.pointerId);
  if(!p)return false;
  const x=ev.clientX,y=ev.clientY;
  if(hypot(x-p.startX,y-p.startY)>8)levelTap=false;
  if(fingers.size===2){
   const other=fingers.values();
   const first=other.next().value,q=first===p?other.next().value:first;
   const span=(a,b)=>max(18,hypot(a-q.x,b-q.y));
   zoomTarget=clamp(zoomTarget*span(p.x,p.y)/span(x,y),.69,2.25);
   const rate=1.65/clamp(min(w,h),340,760);
   pan((x-p.x)*rate,-(y-p.y)*rate*.37);
  }
  p.x=x;p.y=y;
  return true;
 }
 function liftView(ev){
  if(!fingers.delete(ev.pointerId))return;
  if(ev.type!=='pointerup'||ev.timeStamp-viewAt>320)levelTap=false;
  if(!fingers.size&&levelTap)reset(true);
 }
 function move(ev){
  if(pointer!==ev.pointerId)return;
  // Additional button presses and releases during a drag are pointermoves.
  setButtons(ev.buttons);
  if(!buttons){release();return}
  if(ev.button!==-1)return;
  const dx=ev.movementX*.0044,dy=-ev.movementY*.0029;
  if(abs(dx)+abs(dy)>.004)g.bay.launched=true;
  const before=(g.coast.aimPitch||0)+tilt;
  if(buttons&2)face(dx,dy);
  else pan(dx,dy);
  if(!quiet){
   followX=clamp(followX+dx,-.155,.155);
   followY=clamp(followY+((g.coast.aimPitch||0)+tilt-before),-.093,.093);
  }
  if(!locked&&min(ev.clientX,w-ev.clientX,ev.clientY,h-ev.clientY)<25)extend();
 }
 canvas.addEventListener('wheel',ev=>{
  if(!g.bay||paused||mode!=='fly'||ev.ctrlKey||ev.metaKey)return;
  ev.preventDefault();
  const lines=ev.deltaY*(ev.deltaMode===1?32:ev.deltaMode===2?h:1);
  zoomTarget=clamp(zoomTarget*exp(clamp(lines*.0016,-.43,.43)),.69,2.25);
 },{passive:false});
 function reset(level=false){
  swing=null;
  release();fingers.clear();levelTap=false;orbit=tilt=followX=followY=0;
  if(level){
   zoomTarget=1;
   if(g?.coast){g.coast.heldPitch=null;g.coast.mouseBank=0}
  }
 }
 function step(e,dt,moving){
  if(swing)turnStep(e,dt);
  if(followX||followY){
   const retain=quiet?0:exp(-21*dt);
   followX*=retain;followY*=retain;
   if(abs(followX)+abs(followY)<.00005)followX=followY=0;
  }
  zoom=mix(zoom,zoomTarget,1-exp(-14*dt));
  if(!buttons&&!fingers.size&&(moving||e.speed>.15||e.turn||e.strafe||e.heave)){
   orbit*=exp(-7.5*dt);tilt*=exp(-7.5*dt);
   if(abs(orbit)+abs(tilt)<.0005)orbit=tilt=0;
  }
 }
 return {press,move,touch,dragView,liftView,align,turnTo,reset,step,snapshot,restore,get viewing(){return fingers.size>0},get active(){return !!buttons||fingers.size>0},get steering(){return !!(buttons&2)},
  get running(){return buttons===3},get orbit(){return orbit-followX},get tilt(){return tilt-followY},get zoom(){return zoom}};
}
function createControls(){
 const keys=new Set();
 let autoFly=null;
 const look=mountLook(forward);
 // Only inputs held continuously across a conversation may come back.
 // Button changes in a mouse chord are pointermoves, even over a dialog.
 let talking=null;
 function beginTalk(){
  const coast=g.coast;
  talking={coast,speed:coast.speed,reverse:coast.reverse,mouse:look.snapshot(),keys:new Set(keys)};
 }
 function cancelTalk(){talking=null}
 function resumeTalk(){
  const saved=talking;cancelTalk();
  if(!saved||document.hidden||mode!=='fly'||!g.bay||g.coast!==saved.coast)return;
  for(const key of saved.keys)keys.add(key);
  look.restore(saved.mouse);showDrive();showRoll();
  // Accepting a quest normally stops the plane. Keep momentum only
  // when the pilot is still actively flying in the original direction.
  if(!autoFly&&throttle()===(saved.reverse?-1:1)){
   saved.coast.speed=saved.speed;saved.coast.reverse=saved.reverse;
  }
 }
 for(const name of ['pointermove','pointerup','pointercancel','pointerdown']){
  document.addEventListener(name,ev=>{
   const held=talking?.mouse;
   if(!held||ev.pointerId!==held.id)return;
   held.down=name==='pointermove'?ev.buttons&3:0;
   held.mask&=held.down;
  },true);
 }
 window.addEventListener('blur',cancelTalk);
 window.addEventListener('pagehide',cancelTalk);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelTalk()});
 let drivePad=null,flyButton=null,taps=null,clickStart=null,pitchMark=null;
 const flyPad=$('#holdFly'),liftStick=$('#liftStick'),liftKnob=$('#liftKnob');
 function boost(){return !!g?.coast?.burst}
 // Read current intent when the charge returns. Releasing the stick or
 // stopping cruise during cooldown must never leave a queued launch.
 function repeatSwoop(){return autoFly==='fast'||!!drivePad?.sprint}
 function showDrive(){
  flyPad.setAttribute('aria-pressed',String(!!autoFly||flyButton!=null));
  const suspended=autoFly==='fast'&&g.bay&&(g.coast?.slow||rideRelaxed());
  stick.dataset.drive=suspended?'normal':autoFly&&boost()?'fast':autoFly||'';
  status.textContent=suspended?'Auto Swoop paused':autoFly==='fast'?'Auto Swoop':'Cruise';
  if(drivePad)liftStick.dataset.motion=drivePad.sprint&&boost()?'sprint':drivePad.power<0?'reverse':drivePad.power>0?'ahead':drivePad.side?'strafe':'';
 }
 const status=$('#autoFly');
 function cruise(speed){
  autoFly=speed;
  status.hidden=!speed;
  status.title=style==='touch'?'Double-tap the sky or right stick to stop':'Double-click the sky or press R to stop';
  showDrive();
 }
 function setDrive(speed){
  cruise(speed);
  const e=g.coast;
  if(!autoFly)e.push=0;
  else g.bay.pilot=null;
 }
 function forward(){
  if(autoFly)setDrive(null);
  if(!keys.has('s'))launch();
 }
 let drag=null,intent=null,held=0,thumb=null,slide=null;
 function center(){intent=null;held=0;if(drag){drag.tx=g.aim;drag.ty=g.lift}}
 function bank(x,y){
  const path=g.coast.guide;
  if(path&&style==='mouse'&&!path.armed){
   if(abs(x)<.25&&abs(y)<.23)path.armed=true;
   return;
  }
  if(path&&(abs(x)>.27||abs(y)>.25))guideHome();
  roamAim(x,y);
 }
 function aim(value,lift,x,y){
  steer(value,lift);
  if(!world||mode!=='fly')return;
  intent=abs(value)>5.32||lift>1.36||lift<-.248?{x,y}:null;
  if(!intent)held=0;
 }
 const swoop=$('#swoop'),stick=$('#joystick'),knob=$('#stickKnob'),dock=$('#stickDock'),tab=$('#stickTab');
 const countdown=$('#swoopTime');
 let phase='',seconds=-1,fill=-1,playing=false;
 function paintSwoop(e){
  const games=rideRelaxed();
  const next=g.bay&&(e?.slow||games)?'slow':e?.burst?'burst':e?.recharge?'cooldown':'ready';
  const left=next==='cooldown'?Math.ceil(e.recharge-1e-7):0;
  const progress=round(360*(next==='burst'?e.burst/swoopDuration:next==='cooldown'?1-e.recharge/swoopCooldown:1));
  if(phase!==next){
   const restored=phase==='cooldown'&&next==='ready'&&e;
   phase=next;seconds=-1;swoop.dataset.state=next;
   swoop.disabled=next==='slow';
   swoop.setAttribute('aria-pressed',String(next==='burst'));
   swoop.setAttribute('aria-disabled',String(next!=='ready'));
   showDrive();
   if(restored&&!quiet)swoop.animate?.([{filter:'brightness(1.38)',transform:'scale(1.055)'},{filter:'brightness(1)',transform:'none'}],{duration:310,easing:'ease-out'});
  }
  if(seconds!==left||playing!==games){
   seconds=left;countdown.textContent=left?left+'s':'';
   playing=games;
   swoop.title=next==='slow'?(games?'Swoop pauses during Ride games':slowGateHint.text):left?'Swoop recharging · '+left+'s':'Swoop · '+swoopDuration+'s burst · '+swoopCooldown+'s recharge';
   swoop.setAttribute('aria-label',swoop.title);
  }
  if(fill!==progress){
   fill=progress;swoop.style.setProperty('--charge',fill+'deg');
  }
 }
 // Exploration starts at rest. Count a very short tap even when the
 // browser sends both edges of the press between simulation frames.
 function launch(){
  if(!g.bay||!g.coast)return;
  g.bay.pilot=null;
  // Guarantee one small nudge even between two animation frames.
  g.coast.push=.075;
 }
 function flying(){
  if(!g.bay)return !!(drag||thumb||keys.size||boost());
  return throttle()!==0;
 }
 function throttle(){
  if(drivePad?.power)return drivePad.power;
  const ahead=keys.has('w')||look.running;
  if(keys.has('s'))return ahead?0:-1;
  return autoFly||ahead||flyButton!=null||drag?1:0;
 }
 function pressSpeed(e){
  if((e.button!==0&&!(e.button===2&&e.currentTarget===canvas))||mode!=='fly'||paused)return;
  e.preventDefault();
  roamBurst();
 }
 swoop.addEventListener('pointerdown',pressSpeed);
 swoop.addEventListener('keydown',e=>{if(e.repeat&&e.key==='Enter')e.preventDefault()});
 swoop.addEventListener('click',e=>{if(!e.detail)roamBurst()});
 for(const name of ['pointerup','pointercancel','lostpointercapture']){
  document.addEventListener(name,e=>{
   if(e.pointerId===flyButton){
    flyButton=null;showDrive();
    if(g.bay&&name!=='pointerup')g.coast.push=0;
   }
  },true);
 }

 // Keys and HUD buttons share a signed axis. Keep a quick tap until
 // the next flight step, even if both edges arrive between frames.
 const rollLeft=$('#rollLeft'),rollRight=$('#rollRight'),rollPointers=new Map();
 let pendingRoll=0,sideTap=null,rollKey=null;
 // Never wait to move on the first press. Only a released tap followed
 // by the same key can transfer the second press to a roll button.
 function tapRoll(key,at){
  const button=key==='a'||key==='ArrowLeft'?rollLeft:key==='d'||key==='ArrowRight'?rollRight:null;
  if(!button)return false;
  if(sideTap?.key===key&&sideTap.released&&at-sideTap.at<=310){
   sideTap=null;rollKey={key,button};beginRoll();
   return true;
  }
  sideTap={key,at,released:false};
  return false;
 }
 function rolling(button){
  return rollKey?.button===button||rollPointers.has(button)||keys.has(button===rollLeft?'z':'c');
 }
 function rollAxis(){
  return Number(rolling(rollRight))-Number(rolling(rollLeft));
 }
 function showRoll(){
  rollLeft.setAttribute('aria-pressed',String(rolling(rollLeft)));
  rollRight.setAttribute('aria-pressed',String(rolling(rollRight)));
 }
 function beginRoll(){
  sideTap=null;g.bay.pilot=null;pendingRoll=rollAxis();showRoll();
 }
 for(const button of [rollLeft,rollRight]){
  const key=button===rollLeft?'z':'c';
  button.addEventListener('pointerdown',ev=>{
   if(ev.button===0&&rideInput(key,ev.pointerId)){
    ev.preventDefault();button.setPointerCapture(ev.pointerId);return;
   }
   if(!g.bay||mode!=='fly'||paused||!canSteer()||ev.button!==0||rollPointers.has(button))return;
   ev.preventDefault();button.setPointerCapture(ev.pointerId);canvas.focus({preventScroll:true});
   rollPointers.set(button,ev.pointerId);beginRoll();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture','pointermove']){
   button.addEventListener(name,ev=>{
    if(name!=='pointermove')rideInput(key,ev.pointerId,true,name!=='pointerup');
    if(rollPointers.get(button)!==ev.pointerId||name==='pointermove'&&(ev.buttons&1))return;
    rollPointers.delete(button);showRoll();
    if(name==='pointercancel'||name==='lostpointercapture')pendingRoll=0;
   });
  }
  button.addEventListener('click',ev=>{
   if(!ev.detail&&g.bay&&mode==='fly'&&!paused&&canSteer()){
    if(rideInput(key,'click')){rideInput(key,'click',true);return}
    g.bay.pilot=null;pendingRoll=button===rollLeft?-1:1;
   }
  });
 }

 // With the sticks folded, keep the single-finger Fly button available.
 flyPad.addEventListener('pointerdown',e=>{
  if(!g.bay||paused||e.button!==0||flyButton!=null)return;
  e.preventDefault();flyPad.setPointerCapture(e.pointerId);
  flyButton=e.pointerId;launch();showDrive();
 });
 // Every held button owns its pointer so lifting either thumb doesn't
 // release the other controls. Equal up/down pressure holds altitude.
 const up=$('#hoverUp'),down=$('#hoverDown'),heightKeys=new Map();
 function releaseHeight(button){
  heightKeys.delete(button);
  button.setAttribute('aria-pressed','false');
 }
 function clearHeight(){for(const button of heightKeys.keys())releaseHeight(button)}
 for(const button of [up,down]){
  button.addEventListener('pointerdown',ev=>{
   if(!g.bay||mode!=='fly'||paused||!canSteer()||ev.button!==0||heightKeys.has(button))return;
   ev.preventDefault();button.setPointerCapture(ev.pointerId);
   g.bay.pilot=null;heightKeys.set(button,ev.pointerId);
   button.setAttribute('aria-pressed','true');
  });
  // Slide from one height key to the other without re-gripping. Keep
  // capture on the original key so lifting outside still ends the hold.
  button.addEventListener('pointermove',ev=>{
   const from=heightKeys.get(up)===ev.pointerId?up:heightKeys.get(down)===ev.pointerId?down:null;
   if(!from)return;
   const to=from===up?down:up;
   if(heightKeys.has(to))return;
   const r=to.getBoundingClientRect();
   if(ev.clientY<r.top||ev.clientY>r.bottom||ev.clientX<r.left-10||ev.clientX>r.right+10)return;
   releaseHeight(from);
   heightKeys.set(to,ev.pointerId);to.setAttribute('aria-pressed','true');
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
   button.addEventListener(name,ev=>{
    for(const key of [up,down])if(heightKeys.get(key)===ev.pointerId)releaseHeight(key);
   });
  }
 }
 // Remap the stick radially, then straighten near-cardinal inputs.
 // At the rim a diagonal gets exactly as much travel as straight ahead.
 function axes(dx,dy,radius,dead,snap){
  const distance=hypot(dx,dy);
  if(distance<=radius*dead)return [0,0];
  const force=clamp((distance/radius-dead)/(1-dead));
  const cut=v=>Math.sign(v)*max(0,abs(v)/distance-snap);
  const x=cut(dx),y=cut(-dy),scale=force/hypot(x,y);
  return [x*scale,y*scale];
 }
 function restDrive(){
  drivePad=null;liftStick.dataset.motion='';liftStick.classList.remove('steering');liftKnob.style.transform='';
  showDrive();
 }
 function moveDrive(e){
  if(e.pointerId!==drivePad?.id)return;
  const d=drivePad,dx=e.clientX-d.cx,dy=e.clientY-d.cy,scale=max(d.radius,hypot(dx,dy));
  [d.side,d.power]=axes(dx,dy,d.radius,.12,.16);
  if(d.power){
   if(autoFly){
    setDrive(null);
    if(lesson==='stop')cue('done');
   }
   g.coast.push=0;
  }
  // Stretch past the rim to Swoop and hold there to repeat. Give the
  // thumb some slack on the way back down.
  const sprint=d.power>.68&&-dy>d.radius*(d.sprint?1.4:1.76);
  if(sprint&&!d.sprint)roamBurst();
  d.sprint=sprint;
  liftStick.dataset.motion=sprint&&boost()?'sprint':d.power<0?'reverse':d.power>0?'ahead':d.side?'strafe':'';
  liftKnob.style.transform='translate('+dx*d.radius/scale+'px,'+dy*d.radius/scale+'px)';
 }
 liftStick.addEventListener('pointerdown',e=>{
  if(!g.bay||paused||!canSteer()||e.button!==0||drivePad)return;
  e.preventDefault();liftStick.setPointerCapture(e.pointerId);
  const b=liftStick.getBoundingClientRect();
  drivePad={id:e.pointerId,cx:b.left+b.width/2,cy:b.top+b.height/2,radius:b.width*.32,
   at:e.timeStamp,x:e.clientX,y:e.clientY,sprint:false};
  g.bay.pilot=null;liftStick.classList.add('steering');moveDrive(e);
 });
 liftStick.addEventListener('pointermove',moveDrive);
 for(const name of ['pointerup','lostpointercapture','pointercancel']){
  liftStick.addEventListener(name,e=>{
   const d=drivePad;
   if(e.pointerId!==d?.id)return;
   // Only a short, deliberate centre-to-edge flick rolls. Full throw
   // can be held for a sideways pass without triggering an acrobatic.
   const dx=e.clientX-d.x,dy=e.clientY-d.y;
   if(name==='pointerup'&&e.timeStamp-d.at<215&&hypot(d.x-d.cx,d.y-d.cy)<d.radius*.65
      &&abs(dx)>.87*d.radius&&abs(dy)<abs(dx)*.44)pendingRoll=Math.sign(dx);
   restDrive();
  });
 }
 // Teach the existing gesture recognizer on the real control. The
 // lesson never synthesizes input, takes focus or delays a tap.
 const coach=$('#tapCoach'),beats=$('#tapBeats'),action=$('#coachAction');
 let introduced=!!read('tapLesson'),lesson='',elapsed=0,success=false,preview=false,replaying=false;
 function clearBeats(){beats.dataset.count=0}
 function endLesson(remember=false){
  if(remember)save('tapLesson',1);
  replaying=false;lesson='';coach.hidden=true;delete stick.dataset.demo;
 }
 function cue(next){
  if(next===lesson)return;
  lesson=next;elapsed=0;clearBeats();
  const count=next==='fast'?3:next==='done'?0:2;
  const text={fly:'Double-tap to fly',fast:'Triple-tap for Auto Swoop',stop:'Double-tap to stop',done:'Ready to explore!'};
  stick.dataset.demo=String(count);coach.dataset.goal=String(count);
  $('#coachLabel').textContent=count?'Sky or right stick':'Flight practice ✓';
  action.textContent=text[next];coach.hidden=false;
  if(!quiet)action.animate?.([{opacity:.4,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:180});
 }
 function trainer(replay=false){
  if(!g.bay||!body.classList.contains('twin'))return;
  if(dock.classList.contains('closed'))chooseStick(false);
  introduced=true;endLesson();replaying=replay;success=false;preview=!autoFly;taps=null;
  cue(autoFly==='fast'?'stop':autoFly?'fast':'fly');
 }
 function teach(dt){
  if(g.bay.trailScene||g.bay.trailArrival){if(lesson)endLesson();return}
  if(!introduced&&!g.bay.threadFlight&&!g.bay.outside&&!g.bay.pilot&&!g.bay.trainView&&!g.coast.coach&&body.classList.contains('twin')&&!dock.classList.contains('closed'))trainer();
  if(!lesson)return;
  if(dock.classList.contains('closed')||(!replaying&&(g.bay.pilot||g.bay.trainView||g.bay.outside))){endLesson();return}
  elapsed+=dt;
  if(preview&&lesson==='fly'&&elapsed>6&&!taps&&!thumb)cue('fast');
  if(elapsed>(lesson==='done'?2.1:preview?7:18))endLesson(lesson==='done');
 }
 $('#skipCoach').addEventListener('click',()=>{endLesson(true);canvas.focus({preventScroll:true})});
 function feedback(count){
  if(lesson==='done'||!lesson&&(count===1||read('tapLesson')||g.bay.trainView))return;
  if(count>1)preview=false;
  if(count===3){success=true;cue('stop')}
  else if(count===2){
   if(!autoFly&&(success||lesson==='stop')){save('tapLesson',1);cue('done')}
   else if(lesson==='fast'){beats.dataset.count=2;elapsed=0}
   else cue('fast');
  }else{
   beats.dataset.count=count;
   elapsed=0;
  }
 }
 // A third tap upgrades cruise even if the current charge is spent.
 function clearTaps(){taps=null;clearBeats()}
 function pickFlightPress(start,e,touch=false){
  const {clientX:x,clientY:y}=e;
  start.speaker=speakerAt(x,y,touch);
  if(!start.speaker)start.marker=flightTargetAt(x,y,touch);
  if(!start.speaker&&!start.marker)start.pal=companionAt(x,y,touch);
  start.hit=!!(start.speaker||start.marker||start.pal);
 }
 function countTap(e,start,source){
  if(!g.bay||!start)return;
  const mouse=source==='mouse';
  // An interaction can't arm a cruise gesture. Keep the target picked
  // on press, even when the marker slides slightly before release.
  if(start.hit){
   clearTaps();
   if(e.type==='pointerup'&&e.button===0&&!e.buttons&&!start.dragged&&!start.aimed&&
      e.timeStamp-start.at<520&&hypot(e.clientX-start.x0,e.clientY-start.y0)<=(mouse?6:13)){
    if(start.speaker){
     if(speakerAt(e.clientX,e.clientY,!mouse)===start.speaker)talk(start.speaker);
    }else if(start.marker)focusFlightTarget(start.marker);
    else if(visibleFlightTargets()&&companionModels.has(start.pal))speakCompanion(start.pal);
   }
   return;
  }
  if(e.type!=='pointerup'||paused||mode!=='fly'||e.timeStamp-start.at>285||g.coast.age-start.flightAt>.31||
    start.dragged||start.aimed||hypot(e.clientX-start.x0,e.clientY-start.y0)>(mouse?6:13)){
   clearTaps();return;
  }
  if(!taps||taps.source!==source||e.timeStamp-taps.at>390||g.coast.age-taps.age>.42||hypot(e.clientX-taps.x,e.clientY-taps.y)>(mouse?12:34)){
   taps={source,at:e.timeStamp,age:g.coast.age,x:e.clientX,y:e.clientY,n:1};
  }else if(++taps.n===2){
   taps.at=e.timeStamp;taps.age=g.coast.age;toggleFlight();
  }else{
   taps=null;setDrive('fast');roamBurst();
  }
  if(!mouse)feedback(taps?.n||3);
 }
 function stickTap(e){countTap(e,thumb,'touch')}
 function restStick(){
  if(!thumb)return;
  if(g.bay&&thumb.aimed){
   // Stop on the chosen heading. Let the paper and camera ease back
   // independently, without the plane continuing around a tight corner.
   const e=g.coast;
   e.yaw=0;
   if(thumb.pitched)e.heldPitch=abs(e.aimPitch)<.026?0:e.aimPitch;
  }
  if(thumb.free){
   clearTimeout(thumb.reveal);
   stick.classList.remove('floating');
   stick.style.transform='';
  }
  thumb=null;stick.classList.remove('steering');
  knob.style.transform='';center();
  if(offCourse())roamAim(0,0);
 }
 // Steer immediately, but keep the dial docked through quick taps. A drag
 // reveals it on the first steering event, even inside the tap window.
 function placeDial(){
  if(!thumb?.free||stick.classList.contains('floating'))return;
  clearTimeout(thumb.reveal);
  const box=stick.getBoundingClientRect();
  stick.classList.add('floating');
  stick.style.transform='translate('+(thumb.cx-box.left-box.width/2)+'px,'+(thumb.cy-box.top-box.height/2)+'px)';
 }
 function positionStick(e){
  if(e.pointerId!==thumb?.id)return;
  thumb.lastX=e.clientX;thumb.lastY=e.clientY;
  if(hypot(e.clientX-thumb.x0,e.clientY-thumb.y0)>13)thumb.dragged=true;
  const dx=e.clientX-thumb.cx,dy=e.clientY-thumb.cy;
  const dist=hypot(dx,dy),limit=max(dist,thumb.radius);
  if(g.bay){
   [thumb.x,thumb.y]=axes(dx,dy,thumb.radius,.17,.19);
   if((thumb.x||thumb.y)&&!thumb.aimed){
    // Pick up the current view just like pressing the right mouse button.
    if(thumb.free){placeDial();g.bay.pilot=null}
    if(!look.active)look.align();
    thumb.aimed=true;
   }
  }else{
   thumb.x=dx/limit;thumb.y=-dy/limit;
   if(offCourse())bank(thumb.x,thumb.y);
  }
  knob.style.transform='translate('+dx*thumb.radius/limit+'px,'+dy*thumb.radius/limit+'px)';
 }
 function takeStick(e,free){
  if(e.button!==0||drag||thumb||slide||paused||!canSteer()||look.viewing||(!free&&dock.classList.contains('closed')))return;
  e.preventDefault();(free?canvas:stick).setPointerCapture(e.pointerId);
  const box=stick.getBoundingClientRect();
  thumb={free,id:e.pointerId,at:e.timeStamp,flightAt:g.coast?.age,x0:e.clientX,y0:e.clientY,cx:box.left+box.width/2,cy:box.top+box.height/2,radius:box.width*(g.bay?.292:.33)};
  // Landing anywhere on the cap is neutral. A press on the outer
  // ring still turns immediately, even without a drag.
  if(free){
   pickFlightPress(thumb,e,true);
   if(!thumb.marker&&!thumb.pal)thumb.reveal=setTimeout(placeDial,90);
  }
  if(free||g.bay&&hypot(thumb.x0-thumb.cx,thumb.y0-thumb.cy)<=box.width*.215){
   thumb.cx=thumb.x0;thumb.cy=thumb.y0;
  }
  center();
  if(g.bay&&!free)g.bay.pilot=null;
  stick.classList.add('steering');
  canvas.focus({preventScroll:true});positionStick(e);
 }
 stick.addEventListener('pointerdown',e=>takeStick(e,false));
 stick.addEventListener('pointermove',positionStick);
 function fold(hide){
  restStick();restDrive();clearHeight();slide=null;taps=null;pendingRoll=0;
  if(g?.bay)look.reset();
  if(hide&&autoFly&&g?.bay)setDrive(null);
  if(hide)endLesson();
  dock.classList.toggle('closed',hide);
  dock.classList.remove('sliding');dock.style.transform='';
  tab.setAttribute('aria-expanded',String(!hide));
  tab.setAttribute('aria-label',hide?'Show joysticks':'Hide joysticks');
  stick.setAttribute('aria-hidden',String(hide));
  $('#liftDock').inert=hide;
 }
 fold(!!read('stickHidden'));
 function chooseStick(hide){
  fold(hide);save('stickHidden',Number(hide));
  canvas.focus({preventScroll:true});
 }
 tab.addEventListener('pointerdown',e=>{
  if(e.button!==0||paused||slide)return;
  e.preventDefault();tab.setPointerCapture(e.pointerId);
  restStick();
  slide={id:e.pointerId,x:e.clientX,hidden:dock.classList.contains('closed'),span:stick.offsetWidth+parseFloat(getComputedStyle(dock).right)};
  dock.classList.add('sliding');
 });
 tab.addEventListener('pointermove',e=>{
  if(e.pointerId!==slide?.id)return;
  const delta=e.clientX-slide.x;
  dock.style.transform='translateX('+clamp((slide.hidden?slide.span:0)+delta,0,slide.span)+'px)';
 });
 tab.addEventListener('click',e=>{if(!e.detail)chooseStick(!dock.classList.contains('closed'))});
 for(const name of ['pointerup','pointercancel','lostpointercapture']){
  stick.addEventListener(name,e=>{if(e.pointerId===thumb?.id){stickTap(e);restStick()}});
  tab.addEventListener(name,e=>{
   if(e.pointerId!==slide?.id)return;
   if(name!=='pointerup'){fold(slide.hidden);return}
   const dx=e.clientX-slide.x;
   chooseStick(abs(dx)<9?!slide.hidden:dx>0);
  });
 }
 function stopFlight(keepCruise=false){
  releaseRide(g?.bay?.threadFlight?.moth);
  flyButton=clickStart=null;clearTaps();keys.clear();restStick();look.reset(!keepCruise);
  cruise(keepCruise?autoFly:null);
  restDrive();clearHeight();rollPointers.clear();sideTap=rollKey=null;pendingRoll=0;showRoll();
  if(g.coast){g.coast.push=0;g.coast.heave=g.coast.strafe=g.coast.sideSpeed=0;g.coast.rollHeld=g.coast.rollDelay=0}
  if(slide)fold(slide.hidden);
 }

 let style=matchMedia('(hover: hover) and (pointer: fine)').matches?'mouse':'touch';
 const hints={
  mouse:{
   home:'Move your mouse to steer  ·  Space to start',
   fly:'Bank wide to explore  ·  Right-click to Swoop',
   help:'Move the mouse to fly. Aim high for clouds and low for the water.'
  },
  touch:{
   home:'Slide to steer  ·  Swipe wider to explore',
   fly:'Steer wide to explore  ·  Tap Swoop for a burst',
   help:'Slide anywhere to fly. Left and right, down to skim. Lift to hold your course.'
  },
  keyboard:{
   home:'Arrow keys  ·  Space to start',
   fly:'←  Steer  →   ·   Hold to explore',
   help:'Use <strong>arrow keys</strong> or <strong>WASD</strong> to steer. Press <strong>P</strong> to pause.'
  }
 };
 function select(next){
  if(style===next)return;
  style=next;
  if(mode==='home')updateBest();
 }
 // The active device is more informative than screen size on a hybrid.
 document.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'){
   dock.classList.add('touch');
   if(g.bay&&mode==='fly')body.classList.add('twin');
  }
  if(e.target!==canvas&&!stick.contains(e.target)&&!$('#liftDock').contains(e.target))clearTaps();
  if(!drag&&!thumb)select(e.pointerType==='mouse'?'mouse':'touch');
 },true);
 function toggleFlight(){
  setDrive(autoFly?null:'normal');
 }
 canvas.addEventListener('auxclick',e=>{if(g.bay&&e.button===1)e.preventDefault()});
 // Windows may send contextmenu on release over the HUD or quest dialog.
 document.addEventListener('contextmenu',e=>{
  if(mode!=='fly'||paused&&!(panel.open&&panel.querySelector('.request')))return;
  if(!e.target.isContentEditable&&!e.target.closest?.('input,textarea,select,[role="textbox"]'))e.preventDefault();
 },true);
 canvas.addEventListener('pointerdown',e=>{
  if(e.button===0&&!paused&&!drag&&!thumb&&mode==='fly'&&touchRideWorld(e.clientX,e.clientY,e.pointerId)){
   clearTaps();e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);return;
  }
  if(g.bay&&mode==='fly'&&!paused&&e.pointerType!=='mouse'){
   if(look.viewing)return;
   if(thumb?.free){
    look.touch(thumb,e);restStick();clearTaps();return;
   }
  }
  if(e.button===1&&g.bay&&mode==='fly'&&!paused&&e.pointerType==='mouse'){
   clearTaps();
   e.preventDefault();canvas.focus({preventScroll:true});toggleFlight();return;
  }
  if((e.button!==0&&!(e.button===2&&mode==='fly'&&e.pointerType==='mouse'))||paused||drag||thumb)return;
  if(mode==='home'){greet(e.clientX,e.clientY);return}
  if(inScene())skip();
  if(!canSteer())return;
  canvas.focus({preventScroll:true});
  if(mode==='fly')prepareCoast();
  if(e.pointerType==='mouse'){
   if(!g.bay){pressSpeed(e);return}
   // Record a possible primary click without delaying free look. A drag,
   // chord or long press uses the existing mouse controls exclusively.
   clickStart=e.button===0&&e.buttons===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey?
    {id:e.pointerId,at:e.timeStamp,flightAt:g.coast.age,x0:e.clientX,y0:e.clientY}:null;
   if(clickStart)pickFlightPress(clickStart,e);
   const hit=clickStart?.hit;
   if(!clickStart||hit)clearTaps();
   e.preventDefault();look.press(e,!!hit);
   return;
  }
  if(g.bay){
   takeStick(e,true);return;
  }
  launch();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,tx:g.aim,ty:g.lift};
  if(offCourse())g.coast.stick={x:e.clientX,y:e.clientY,dx:0,dy:0};
  canvas.setPointerCapture(e.pointerId);
 });
 const sensitivity=()=>17.43/min(w,h*1.83);
 // A tap that opened a conversation on pointerup can also produce a
 // compatibility click on a newly revealed button under the same finger.
 canvas.addEventListener('touchend',e=>{
  if(panel.open&&e.cancelable)e.preventDefault();
 },{passive:false});
 canvas.addEventListener('pointermove',e=>{
  if(paused||look.dragView(e))return;
  if(thumb){if(thumb.free)positionStick(e);return}
  if(e.pointerId===clickStart?.id&&(e.buttons!==1||e.button!==-1||hypot(e.clientX-clickStart.x0,e.clientY-clickStart.y0)>6)){
   canvas.classList.remove('offering');clickStart=null;clearTaps();
  }
  if(e.pointerId===clickStart?.id&&clickStart.hit)return;
  if(drag){
   if(e.pointerId!==drag.id)return;
   if(offCourse()){
    const s=g.coast.stick;if(!s)return;
    const radius=dragRadius();
    const dx=e.clientX-s.x,dy=e.clientY-s.y,reach=radius*(g.bay?1.32:1),k=max(1,hypot(dx/radius,dy/reach));
    s.dx=dx/k;s.dy=dy/k;s.x=e.clientX-s.dx;s.y=e.clientY-s.dy;
    drag.x=e.clientX;drag.y=e.clientY;
    bank(s.dx/radius,-s.dy/reach*(g.bay?.5:1));
    return;
   }
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   // Keep tracking a held thumb during a cutscene without banking the plane.
   drag.x=e.clientX;drag.y=e.clientY;
   if(canSteer()&&(dx||dy)){
    drag.tx=clamp(drag.tx+dx*sensitivity(),-7,7);
    drag.ty=clamp(drag.ty-dy/min(h*.48,w*.67),-.51,1.63);
    aim(drag.tx,drag.ty,drag.tx/6,(drag.ty-.48)*1.18);
   }
   return;
  }
  if(e.pointerType!=='mouse')return;
  select('mouse');
  if(g.bay){look.move(e);return}
  aimMouse(e);
 });
 function aimMouse(e){
  const x=(e.clientX-w*.5)/min(w*.37,h*.68),y=(.54*h-e.clientY)/(h*.365);
  if(offCourse()){
   bank(x,y);
   return;
  }
  // Absolute steering works even when the pointer enters from outside.
  if(canSteer())aim((e.clientX-w*.5)*sensitivity(),(.827-e.clientY/h)/.56,x,y);
 }
 for(const name of ['pointerup','lostpointercapture','pointercancel']){
  canvas.addEventListener(name,e=>{
   if(g.bay?.threadFlight?.moth?.contact===e.pointerId)rideInput('',e.pointerId,true,e.type!=='pointerup');
   look.liftView(e);
   if(e.pointerId===clickStart?.id){
    countTap(e,clickStart,'mouse');clickStart=null;
   }
   if(thumb?.free&&e.pointerId===thumb.id){const start=thumb;restStick();countTap(e,start,'touch')}
   if(e.pointerId===drag?.id){
    drag=null;center();
    if(offCourse()){g.coast.stick=null;roamAim(0,0)}
   }
  });
 }
 canvas.addEventListener('pointerleave',()=>{if(!drag&&!thumb&&!keys.size&&!look.active){center();if(offCourse())roamAim(0,0)}});
 const keyName=e=>e.key.length===1?e.key.toLowerCase():e.key;
 document.addEventListener('keydown',e=>{
  if(daybreak.active)return;
  if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.altKey||e.metaKey)return;
  const key=keyName(e);
  if(bayDialog.open||windMap.open){
   if(key==='Escape'||key==='g'&&windMap.open||['m','j'].includes(key)){
    e.preventDefault();if(!e.repeat)windMap.open?closeWinds():closeBayMap();return;
   }
   if(bayDialog.open&&['+','=','-','_'].includes(key)){e.preventDefault();zoomChart(key==='-'||key==='_'?-1:1);return}
   if(key==='g'){e.preventDefault();if(!e.repeat)openWinds();return}
   // Keep steering behind the map. A second dialog must never strand
   // the flight in a paused state behind an open chart.
   if(['h','?','p','l'].includes(key)){
    if(e.repeat)return;
    if(inTransit)return;
    if(windMap.open)closeWinds();
    if(bayDialog.open)closeBayMap();
   }
  }
  if(g.bay&&mode==='fly'&&!paused&&['Shift','Control',' ','x'].includes(key)){
   if(key===' '&&e.target.tagName==='BUTTON'&&!bayDialog.open&&!windMap.open)return;
   e.preventDefault();
   if(!e.repeat){
    keys.add(key);
    if(key==='Shift')roamBurst();else g.bay.pilot=null;
   }
   return;
  }
  if(e.ctrlKey&&(!keys.has('Control')||!['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','w','a','s','d'].includes(key)))return;
  if(g.bay&&!paused&&mode==='fly'){
   if(key==='t'&&!e.ctrlKey){
    e.preventDefault();if(!e.repeat)toggleTrail();return;
   }
   if(!e.ctrlKey&&!e.isComposing&&['f','z','c'].includes(key)&&
      (e.repeat&&g.bay.threadFlight||!e.repeat&&rideInput(key,key))){
    e.preventDefault();return;
   }
   if(key==='h'||key==='?'){e.preventDefault();if(!e.repeat)flightGuide();return}
   if(['NumLock','r','Home','/'].includes(key)){
    e.preventDefault();
    if(!e.repeat){
     if(key==='Home')look.reset(true);
     else if(key==='/')roamSlow();
     else toggleFlight();
    }
    return;
   }
   if(key==='l'||key==='Escape'&&!questRows.hidden){
    e.preventDefault();
    if(!e.repeat){
     toggleQuests();
     (questRows.hidden?canvas:questCurrent).focus({preventScroll:true});
    }
    return;
   }
   if(!questRows.hidden&&['p','j','m','g'].includes(key))foldQuests();
  }
  if(key==='j'&&g.bay&&!e.repeat&&mode==='fly'){
   e.preventDefault();
   if(bayDialog.open)closeBayMap();else if(!paused)openBayMap('markers');
   return;
  }
  if(paused){
   if((key==='h'||key==='?')&&!e.repeat&&panel.open&&panel.querySelector('.bindings')){e.preventDefault();resume();return}
   if(key==='p'&&!e.repeat&&mode!=='over')resume();
   return;
  }
  if(key==='g'&&world&&!e.repeat&&(mode==='home'||g.bay)){e.preventDefault();openWinds();return}
  if(key===(g.bay?'m':'e')&&!e.repeat&&offCourse()){guideHome();return}
  if(key===' '||key==='Enter'){
   if(e.target.tagName==='BUTTON')return;
   e.preventDefault();
   if(e.repeat)return;
   if(mode==='home'){select('keyboard');playSunwake()}
   else if(inScene())skip();
   else if(key===' ')roamBurst();
   return;
  }
  if(key==='p'||key==='Escape'){
   if(!e.repeat){e.preventDefault();pause()}
   return;
  }
  const movement=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','d','w','s'];
  if(drag||thumb||!(movement.includes(key)||g.bay&&['q','e','z','c'].includes(key)))return;
  e.preventDefault();
  if(e.repeat)return;
  select('keyboard');center();
  if(canSteer()){
   if(g.bay&&mode==='fly'&&!e.isComposing&&tapRoll(key,e.timeStamp))return;
   keys.add(key);
   if(g.bay){
    g.bay.pilot=null;
    if(key==='w')forward();
    if(key==='s')setDrive(null);
    if(key.startsWith('Arrow')&&!look.active&&(look.orbit||look.tilt))look.align();
    if(key==='z'||key==='c')beginRoll();
   }
  }
 });
 document.addEventListener('keyup',e=>{
  const key=keyName(e);
  rideInput(key,key,true);
  if(sideTap?.key===key)sideTap.released=keys.has(key)&&e.timeStamp-sideTap.at<=210;
  // As with lifting the right thumb, stop turning on the chosen heading.
  if(g.bay&&!thumb&&keys.has(key)&&(key==='ArrowLeft'||key==='ArrowRight'))g.coast.yaw=0;
  keys.delete(key);talking?.keys.delete(key);
  if(rollKey?.key===key){rollKey=null;showRoll()}
  else if(key==='z'||key==='c')showRoll();
 });
 function step(dt){
  // On the route, a nudge trims the current line. At the edge, holding
  // the same direction carries the gesture into a continuous bank.
  const axis=v=>Math.sign(v)*clamp((abs(v)-.11)/.89);
  if(g.bay&&offCourse()){
   const e=g.coast;
   teach(dt);
   if(taps&&performance.now()-taps.at>395){taps=null;clearBeats()}
   e.touchLift=heightKeys.size>0;
   const liftDir=Number(heightKeys.has(up)||keys.has(' '))-Number(heightKeys.has(down)||keys.has('x')||keys.has('Control'));
   e.heave=e.touchLift&&liftDir?mix(e.heave||0,liftDir,1-exp(-8*dt)):liftDir;
   // WASD mirrors the movement stick regardless of mouse buttons.
   const sideways=Number(keys.has('d')||keys.has('e'))-Number(keys.has('a')||keys.has('q'));
   const roll=rollAxis()||pendingRoll;
   e.walkSide=roll?0:drivePad?.side??sideways;
   e.strafe=roll||e.walkSide;
   e.repeatRoll=!!rollAxis();
   pendingRoll=0;
   // The arrows and right stick share turn and pitch rates. They can
   // aim from a hover or adjust the course without interrupting cruise.
   e.keyTurn=false;
   if(!drag){
    const x=thumb?thumb.x:Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
    const y=thumb?thumb.y:Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'));
    bank(x*(.7+.3*abs(x)),0);
    e.keyTurn=!!(thumb||x||y);
    if(y){
     if(thumb)thumb.pitched=true;
     g.bay.launched=true;
     const start=e.heldPitch??e.aimPitch??0;
     // Separate the pitch axis from banking. Only the outer third
     // builds up to the full 27°/s, with a forgiving level band.
     const t=clamp((abs(y)-.105)/.895);
     const delta=Math.sign(y)*t*(.117+.36*t*t)*dt;
     e.heldPitch=clamp(start+delta,-1.20,1.20);
    }
   }
   look.step(e,dt,flying());
   if(body.classList.contains('twin')){
    const mark=round((e.aimPitch||0)*50);
    if(pitchMark!==mark){
     pitchMark=mark;stick.style.setProperty('--pitch',mark+'deg');
    }
   }
   return;
  }
  const dir=thumb?axis(thumb.x):Number(keys.has('ArrowRight')||keys.has('d'))-Number(keys.has('ArrowLeft')||keys.has('a'));
  const lift=thumb?axis(thumb.y):Number(keys.has('ArrowUp')||keys.has('w'))-Number(keys.has('ArrowDown')||keys.has('s'));
  const direct=thumb||style==='keyboard'&&!drag;
  if(offCourse()){
   if(thumb)bank(thumb.x,thumb.y);
   else if(direct)bank(dir,lift);
   return;
  }
  if(direct){
   if(dir||lift)steer(g.aim+dt*dir*11.7,g.lift+dt*lift*.9);
   const pushing=abs(dir)>.28&&Math.sign(dir)*g.aim>=4.56||lift>.28&&g.lift>.998||lift<-.28&&g.lift<.002;
   intent=pushing?{x:dir,y:lift}:null;
  }
  if(!intent||!world||mode!=='fly'){held=0;return}
  held+=dt;
  const threshold=style==='keyboard' ? .19 : drag ? .055 : .12;
  if(held<threshold)return;
  const x=clamp(intent.x,-1,1),y=clamp(intent.y,-1,1);
  center();leaveCurrent(x,y);
  if(drag){
   const r=clamp(u*.128,46,98)/max(1,hypot(x,y));
   g.coast.stick={x:drag.x-x*r,y:drag.y+y*r,dx:x*r,dy:-y*r};
  }
 }
 function reset(keepCruise=false){if(!keepCruise)endLesson();stopFlight(keepCruise);keys.clear();drag=null;center();if(g?.coast){g.coast.stick=null;roamAim(0,0)}}
 return {step,reset,center,trainer,look,stopFlight,beginTalk,resumeTalk,paintSwoop,repeatSwoop,get flying(){return flying()},get throttle(){return throttle()},get swooping(){return boost()},get input(){return style},get hint(){return hints[style]}};
}
