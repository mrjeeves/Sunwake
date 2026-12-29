// The route has a progress coordinate and the plane has a world position.
// Steering out of the current only separates those two coordinates. All
// gates retain the same world transforms, even behind a circling pilot.
function offCourse(){return mode==='fly'&&!!g.coast?.away}
function prepareCoast(){
 if(!world||mode!=='fly')return null;
 const b=g.level.b;
 if(g.coast?.b===b)return g.coast;
 const e=g.coast={b,age:0,chart:world.draw.explore(b,g.road*depthUnits),
  away:false,turn:0,lift:0,yaw:0,dy:0,aimPitch:0,vertical:0,slow:!!g.bay&&prefersSlowFlight(),burst:0,recharge:0,rush:0,stick:null,miles:0,
  stamps:g.bay?(g.bay.log.notes||0):read('coast-'+b),pulse:0,friend:0,flock:0,run:0,bank:0,look:0,cooldown:[],wake:0};
 if(g.bay){
  Object.assign(e,g.bay.start,{away:true,speed:0,push:0,target:g.bay.start.y,routeAlt:0});
  e.chart.update(e);
 }else trackCoast(e);
 escortStep(e,0);flightTools();
 return e;
}
function trackCoast(e){
 const pos=station(g.road*depthUnits,g.x,e.b);
 e.x=pos.x;e.s=-pos.z;e.y=.51+heightUnits*g.alt;e.heading=pos.angle;
 e.speed=g.speed*depthUnits;e.chart.update(e);
}
function flightTools(){
 const flying=mode==='fly'&&world,away=offCourse();
 body.classList.toggle('twin',!!(flying&&g.bay&&(matchMedia('(any-pointer:coarse),(hover:none)').matches||$('#stickDock').classList.contains('touch'))));
 $('#roamTools').hidden=!flying;
 $('#guide').hidden=!away;
 $('#guide').setAttribute('aria-pressed',String(!!g.coast?.guide));
 $('#guide').setAttribute('aria-label',g.coast?.guide?'Cancel guidance':'Guide me to the route');
 $('#mapGuideLabel').textContent=g.bay?'Map':g.coast?.guide?'Cancel':'Guide';
 $('#guide').title=g.bay?'Open the chart (M)':'Follow the current (E)';
 if(g.bay)$('#guide').setAttribute('aria-label','Open the chart');
 $('#chart').title=g.bay?'Open map (M)':'Field notes';
 $('#chart').setAttribute('aria-label',$('#chart').title);
 slowSwitch(g.coast);
 $('.throttle').hidden=!away&&canDash();
 if(flying&&!away&&canDash()&&g.coast)g.coast.burst=0;
 controls.paintSwoop(g.coast);
 dashState();
}
function coastSpeed(dt){
 const e=g.coast;
 if(!e)return 1;
 e.age+=dt;
 e.blend=max(0,(e.blend||0)-dt/.59);
 // The recharge begins after the burst. Spend only the unused fraction
 // of the last frame on it. Both timers freeze with the game.
 const left=dt-min(dt,e.burst);
 // Only Swoop draws the view in. Free look, braking and reduced motion
 // leave the chase view available. Release on the simulation clock.
 if(g.bay){
  const riding=!quiet&&(e.push>0||controls.throttle>0||e.speed>10)&&
   abs(controls.look.orbit)+abs(controls.look.tilt)<.09;
  const advance=riding?dt-left:0;
  const progress=min(1,(e.swoopView||0)+advance/.49);
  e.swoopView=quiet?0:max(0,progress-(dt-advance)/.56);
 }
 e.burst=max(0,e.burst-dt);
 if(e.burst<1e-7)e.burst=0;
 e.rush=e.burst?1:0;
 if(e.recharge){
  e.recharge=max(0,e.recharge-left);
  if(e.recharge<1e-7){
   e.recharge=0;
   resumeSwoop(e);
  }
  controls.paintSwoop(e);
 }
 e.pace=mix(e.pace??1,e.slow ? .39 : 1+.89*e.rush,1-exp(-dt*5.2));
 return e.pace;
}
function leaveCurrent(turn,lift){
 const e=prepareCoast();
 if(!e||e.away)return;
 trackCoast(e);
 const a=stage(),p=a.path;
 e.from={D:p.D,horizon:a.horizon/h,dx:p.viewX-p.px,dy:p.viewY-p.high,size:a.s/a.sx,bank:p.bank};
 e.blend=1;e.away=true;e.depart=e.age;e.target=e.y;
 e.bank=g.roll;e.look=g.pitch;e.yaw=0;e.dy=0;e.speed=clamp(e.speed,3,13);
 e.courseTip=g.msg;e.tipUntil=g.tipUntil;
 e.routeAlt=g.alt;e.routeSpeed=g.speed;e.routeWind=g.wind;
 g.prevDX=null;g.pass=0;g.wind=0;g.slip=0;
 const o=nextItem();delete o.touched;delete o.closest;
 $('#journey').className='dim';tip();
 roamAim(turn,lift);
 flightTools();
}
function joinCurrent(x,y){
 const e=g.coast;
 e.from=roamStage().path;
 if(e.guide)e.pace=.28;
 e.blend=1;e.away=false;e.guide=null;e.stick=null;e.turn=e.lift=0;
 g.x=g.aim=clamp(x,-4.8,4.8);g.alt=g.lift=clamp((y-.51)/heightUnits);
 g.speed=e.routeSpeed;g.wind=e.routeWind;
 g.followAlt=g.alt;g.followX=g.x*.43;g.velocityAlt=g.velocityX=0;
 g.launch=false;g.prevDX=null;
 g.msg=e.courseTip;g.tipUntil=e.tipUntil;$('#tip').textContent=g.msg;
 controls.center();flightTools();
}
// During a handoff, move the camera relative to the glider. Never move
// the glider or the world to compensate for a change in camera distance.
function coastCamera(a){
 const e=g.coast;
 if(!e?.blend||mode!=='fly')return a;
 const p=a.path,f=e.from,k=smooth(e.blend),enter=e.away;
 const dx=enter?f.dx:0,dy=enter?f.dy:f.viewY-f.high;
 p.viewX=mix(p.viewX,p.px+dx,k);p.viewY=mix(p.viewY,p.high+dy,k);
 p.bank=mix(p.bank,f.bank,k);p.cs=cos(p.bank);p.sn=sin(p.bank);
 const size=mix(a.s/a.sx,enter?f.size:min(w*.122,h*.092)*f.D/(h*.866025404),k);
 p.D=mix(p.D,f.D,k);p.boom=mix(p.boom??p.D,f.boom??f.D,k);
 p.dip=mix(p.dip||0,f.dip||0,k);
 a.sx=h*.866025404/p.D;a.s=a.sx*size;
 a.horizon=mix(a.horizon,h*f.horizon,k);
 const x=p.px-p.viewX,y=p.high-p.viewY;
 a.x=w*.5+(p.cs*x+p.sn*y)*a.sx;
 a.y=a.horizon-(p.cs*y-p.sn*x)*a.sx;
 return a;
}
function routeLocation(x,s,road,b){
 const f=channel(road,b),dx=x-f.x,ds=s-road;
 return {side:dx*f.c-ds*f.sine,along:dx*f.sine+ds*f.c,angle:f.angle};
}
function resumePoint(){
 const p=station(g.road*depthUnits,g.x,g.level.b);
 return {x:p.x,s:-p.z,y:.51+heightUnits*(g.coast.routeAlt??g.alt)};
}
function freeGate(o){
 // The bird's timed games, a fork and sustained runs require the approach.
 return o&&!encounter(o)&&o.kind!=='fork'&&!g.level.duel;
}
function lightPoint(){
 const o=nextItem();
 if(!freeGate(o))return resumePoint();
 const q=target(o,g.t),p=gatePlace(null,q,o.kind==='twin'&&g.x*q.x<0?-1:1);
 return {x:p.x,s:-p.z,y:p.y};
}
function checkReturn(prev){
 const e=g.coast,o=nextItem(),base=g.road*depthUnits;
 if(!o)return;
 if(freeGate(o)){
  const road=base+(o.z-g.dist)*depthUnits;
  const first=routeLocation(prev.x,prev.s,road,e.b),last=routeLocation(e.x,e.s,road,e.b);
  // Sweep through the actual oriented plane, including a reverse pass.
  if(first.along*last.along<=0&&abs(last.along-first.along)>1e-7){
   const k=first.along/(first.along-last.along);
   const side=mix(first.side,last.side,k),alt=(mix(prev.y,e.y,k)-.51)/heightUnits;
   const goal=target(o,g.t);
   const dx=o.kind==='twin'?abs(side)-abs(goal.x):side-goal.x;
   if(inside(dx,alt-goal.alt)){
    g.x=clamp(side,-4.8,4.8);g.alt=clamp(alt);
    o.touched=true;o.closest=hypot(dx,(alt-goal.alt)*heightUnits);
    // Cross uses the same target sample as the rendered gate.
    const hitTime=g.t;
    g.road+=o.z-g.dist;g.dist=o.z;g.t=o.at;
    e.guide=null;e.routeAlt=g.alt;e.routeSpeed=o.speed;e.routeWind=0;e.courseTip='';
    const path=g.path;
    cross(o,hitTime);
    if(mode==='fly'&&g.path===path){
     e.depart=e.age-.65;flightTools();
     if(cos(e.heading-last.angle)>.922&&abs(e.turn)<.36)joinCurrent(side,e.y);
    }
    return;
   }
  }
 }
 if(e.guide||e.age-e.depart<.52||abs(e.turn)>.33||abs(e.lift)>.43)return;
 // A gentle, downstream approach anywhere between the departure and
 // the active gate picks up the route at exactly that point.
 let road=clamp(e.s,base-5,base+max(5,(o.z-g.dist)*depthUnits+5));
 for(let i=0;i<4;i++){
  const p=routeLocation(e.x,e.s,road,e.b);
  road+=p.along*cos(p.angle);
 }
 const local=routeLocation(e.x,e.s,road,e.b),ahead=(road-base)/depthUnits;
 if(abs(local.side)>3.75||cos(e.heading-local.angle)<.955||abs(local.along)>.06||e.y>7)return;
 if(!freeGate(o)){
  const prior=routeLocation(prev.x,prev.s,base,e.b);
  if(prior.along>0||ahead<0||abs(e.y-.51-heightUnits*e.routeAlt)>2.4)return;
 }else{
  if(ahead<0||g.dist+ahead>o.z-.32)return;
  const p=clamp(ahead/max(.01,o.z-g.dist));
  const y=mix(e.routeAlt,o.alt,p);
  if(abs(e.y-.51-heightUnits*y)>1.42)return;
  let lo=0,hi=1;
  for(let j=0;j<18;j++){
   const t=.5*(lo+hi);
   if(g.last.z+segmentDistance(g.last,o,t)<g.dist+ahead)lo=t;else hi=t;
  }
  g.t=mix(g.last.at,o.at,.5*(lo+hi));g.road+=ahead;g.dist+=ahead;
 }
 joinCurrent(local.side,e.y);
}

// An optional homing flight. Compare left and right turning circles,
// fly their common tangent, then follow the river for the final approach.
function homeArc(e,dir){
 const radius=6.25,run=20,end=g.road*depthUnits,at=channel(end-run,e.b);
 const heading=e.heading,o=nextItem();
 const side=freeGate(o)?target(o,o.at).x:g.x;
 const point=(x,s,a)=>({x:x+dir*radius*cos(a),s:s-dir*radius*sin(a)});
 const A=point(e.x,e.s,e.heading),B=point(at.x,at.s,at.angle);
 const a=atan2(B.x-A.x,B.s-A.s);
 const turn=(from,to)=>((dir*(to-from)%TAU+TAU)%TAU)*radius;
 const arc1=turn(heading,a),line=hypot(A.x-B.x,A.s-B.s),arc2=turn(a,at.angle);
 const length=arc1+line+arc2+run;
 function sample(d){
  if(d>=length-run){
   const left=length-d,f=smooth(1-left/run);
   const pt=station(end-left,side*f,e.b);
   return {x:pt.x,s:-pt.z,angle:pt.angle,left};
  }
  const straight=clamp(d-arc1,0,line);
  const angle=heading+dir*(d-straight)/radius;
  return {x:A.x+sin(a)*straight-dir*radius*cos(angle),s:A.s+cos(a)*straight+dir*radius*sin(angle),angle,left:length-d};
 }
 return {sample,length,d:0,side};
}
function guideHome(){
 if(g.bay){openBayMap();return}
 if(!offCourse())return;
 const e=g.coast;
 if(e.guide)e.guide=null;
 else{
  controls.reset();
  const l=homeArc(e,-1),r=homeArc(e,1);
  e.guide=l.length<r.length?l:r;
  e.burst=0;e.slow=false;chirp();
 }
 flightTools();canvas.focus({preventScroll:true});
}
function homeStep(e,dt){
 const plan=e.guide,remaining=plan.length-plan.d;
 const speed=remaining<20?mix(max(e.routeSpeed*depthUnits*.6,4.4),9,ramp(0,17,remaining)):
  min(20,9+max(0,remaining-30)*.2);
 e.speed=mix(e.speed,speed,1-exp(-dt*4));
 plan.d=min(plan.length,plan.d+dt*e.speed);
 const p=plan.sample(plan.d);
 e.x=p.x;e.s=p.s;
 const change=e.heading-p.angle;
 e.yaw=clamp(-atan2(sin(change),cos(change))/max(dt,.001),-1.55,1.55);
 e.heading=p.angle;
 e.target=.51+heightUnits*e.routeAlt;
 return p.left;
}
// A gold bearing on the map points to a playable ring. Mint marks
// the exact place where a timed challenge is waiting.
function chartCourse(e,k){
 const ink=freeGate(nextItem())?'#ffce53':'#76fff0';
 const aim=lightPoint(),x=k*(aim.x-e.x),y=k*(e.s-aim.s);
 const d=hypot(x,y);
 c.save();c.setLineDash([2,3]);line(0,0,x,y,ink,1.7);c.restore();
 const f=min(1,51/max(.01,d));
 place(x*f,y*f,1,1,atan2(y,x));
 if(d>52){
  shape('M6 0 -4 -5 -2 0 -4 5Z',ink,'#403151',1.5);
 }else{
  circle(0,0,5,'#2d1949',ink,2);circle(0,0,1.35,'#fffacc');
 }
 c.restore();
}
function coastBearing(a){
 const e=g.coast,pt=lightPoint(),dx=pt.x-e.x,ds=pt.s-e.s;
 const along=dx*sin(e.heading)+ds*cos(e.heading);
 const across=dx*cos(e.heading)-ds*sin(e.heading);
 const goal=freeGate(nextItem()),color=goal?'#ffe389':'#8affeb';
 const relative=atan2(across,along);
 const dy=e.y-pt.y,dist=hypot(dx,ds,dy);
 if(!e.guide&&goal&&abs(relative)<min(.55,.4*w/h)&&abs(dy)<.32*(along+5)&&dist<61)return;
 const r=clamp(u*.028,13,21),l=clamp(2*relative,-1,1);
 const x=w*(.5+.42*l),y=h*(.41+clamp(.42*dy/max(1,dist),-.12,.19));
 place(x,y,r,r);circle(0,0,1.1,'#281f48d4',color,.087);
 c.rotate(relative-PI*.5);
 shape('M.72 0 -.5 -.57 -.26 0 -.5 .57Z',color);
 c.restore();
}

// A slender strand in the water-side air. It belongs to the world, so
// trees and masonry occlude it and a turn can reveal it from either end.
function routeThread(T,parent){
 const geo=new T.BufferGeometry(),n=56,idx=[],uv=[];
 const pos=new T.BufferAttribute(new Float32Array((n+1)*6),3).setUsage(T.DynamicDrawUsage);
 for(let i=0;i<=n;i++){
  const j=i*2;
  if(i)idx.push(j-2,j-1,j,j,j-1,j+1);
  uv.push(-1,i/n,1,i/n);
 }
 geo.setIndex(idx);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('position',pos);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{clock:{value:0},mint:{value:0}},vertexShader:`
   varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,fragmentShader:`
   varying vec2 st;
   uniform float clock,mint;
   void main(){
    float v=st.y,x=abs(st.x),p=fract(8.*v-1.63*clock);
    float light=1.-smoothstep(.04,.39,abs(p-.5));
    float trail=1.-smoothstep(.04,.19,x);
    float a=smoothstep(.0,.17,v)*(1.-smoothstep(.92,1.,v));
    a*=1.-smoothstep(34.,72.,1./gl_FragCoord.w);
    vec3 col=mix(vec3(1.,.79,.31),vec3(.27,1.,.94),mint);
    gl_FragColor=vec4(mix(col,vec3(1.),.6*light),a*(.43*trail+(.12+.5*light)*pow(1.-x,2.)));
   }`});
 const strip=new T.Mesh(geo,mat);strip.frustumCulled=false;parent.add(strip);
 return ()=>{
  const e=g.coast;
  strip.visible=offCourse()&&!g.bay;
  if(!strip.visible)return;
  const o=nextItem(),goal=freeGate(o),p=goal?target(o,g.t):null;
  const plan=e.guide;
  const end=(g.road+(goal?o.z-g.dist:0))*depthUnits;
  mat.uniforms.clock.value=quiet?0:time;
  mat.uniforms.mint.value=goal?0:1;
  for(let i=0;i<=n;i++){
   const t=i/n;
   let x,z,y,angle;
   if(plan){
    const d=min(plan.length,plan.d+43*t),s=plan.sample(d);
    x=s.x;z=-s.s;angle=s.angle;
    y=mix(e.y,.51+heightUnits*e.routeAlt,ramp(0,19,d-plan.d));
   }else{
    const pt=station(end-16*(1-t),smooth(t)*(goal?p.x:g.x),e.b);
    x=pt.x;z=pt.z;angle=pt.angle;y=.51+heightUnits*mix(e.routeAlt,goal?p.alt:e.routeAlt,t);
   }
   for(const k of [0,1]){
    const width=(k-.5)*.51;
    pos.setXYZ(2*i+k,x+cos(angle)*width,max(.24,y-.36),z+sin(angle)*width);
   }
  }
  pos.needsUpdate=true;
 };
}
