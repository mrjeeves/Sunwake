// Ride encounters fly in chart coordinates. Only the tutorial and controls use
// screen coordinates. A dropped star, its tail and the moving net all
// share the same flight plane, projected by the normal world camera.
function worldRide(m){return m.id!=='sun-moth'}
function starLane(m){return m.lanes[max(0,m.step)%m.lanes.length]}
function rideFrame(e,r){
 const yaw=e.heading,grade=e.attitude?.sight??r.gaze?.pitch??0;
 const dx=sin(yaw),ds=cos(yaw),rise=sin(grade),flat=cos(grade);
 // The rig swims along the actual route. Pull it close around a corner
 // or under a low eave rather than drawing over the wall of a building.
 const near=trailPoint(r.path,r.arc+3.3,r.i);
 const lateral=(near.x-e.x)*ds-(near.s-e.s)*dx;
 const reach=clamp(3.3-abs(lateral)*1.6,1.35,3.3);
 const lead=reach===3.3?near:trailPoint(r.path,r.arc+reach,r.i);
 const bias=clamp(lateral/reach,-.07,.07);
 const lift=clamp((lead.y-e.y)/reach-rise,-.045,.06);
 const span=clamp(w/h,.44,1.26);
 const size=clamp(.68+.37*span,.84,1.15);
 const lane=.279*span;
 function at(x,y,z=0){
  x+=bias;y+=lift;
  const f=(1+z)*reach,run=flat*f-rise*y*reach;
  return {x:e.x+dx*run+ds*x*reach,s:e.s+ds*run-dx*x*reach,y:e.y+rise*f+flat*y*reach};
 }
 return {at,size,lane,reach,yaw,grade};
}
function wishMix(a,b,t,up=0){
 return {x:mix(a.x,b.x,t),s:mix(a.s,b.s,t),y:mix(a.y,b.y,t)+4*t*(1-t)*up};
}
// Look along this stretch of the journey for a bank, a patch of water
// or a hillside. The chosen point stays still after the plane passes it.
function rideVerge(e,r,side,delay=.8,stayOnSide=false){
 const span=clamp(w/h,.44,1.36);
 const arc=r.arc+delay*r.speed;
 const eye=trailPoint(r.path,arc,r.i),a=trailPoint(r.path,arc+7,eye.i);
 const yaw=atan2(a.x-eye.x,a.s-eye.s);
 const rise=clamp((a.y-eye.y)/7,-.55,.55);
 const width=span*1.95;
 const cells=flightCharts.get(region.id)?.cells;
 // Trace outward from where we will be when the light lands. A hillside
 // is often right beside an ascending flight even with the sea far below.
 for(const k of stayOnSide?[1,.65]:[1,-.92,.47]){
  const dir=yaw+side*k*span*.321,dx=sin(dir),ds=cos(dir);
  const sample=t=>max(0,e.chart.floorAt(eye.x+dx*t,eye.s+ds*t,true,true,true));
  const slope=rise-clamp(eye.y/8,.065,.31);
  let lo=0;
  for(let hi=2;hi<27;hi+=1.6){
   if(sample(hi)<eye.y+slope*hi){lo=hi;continue}
   for(let j=0;j<6;j++){
    const mid=(lo+hi)*.5;
    if(sample(mid)<eye.y+slope*mid)lo=mid;else hi=mid;
   }
   if(lo<3.4)break;
   const x=eye.x+dx*lo,s=eye.s+ds*lo,floor=sample(lo),y=floor+.075,hit={t:2};
   airContact(cells,eye.x,eye.s,eye.y,x-eye.x,s-eye.s,y-eye.y,hit);
   if(hit.t<.98)break;
   return {x,s,y,kind:floor<.025?'sea':'bank'};
  }
 }
 // High passes have no ground close enough to touch. Leave a small
 // constellation in the air beside the trail instead.
 return {x:a.x+side*width*.66*cos(yaw),s:a.s-side*width*.66*sin(yaw),y:a.y+.26,kind:'sky'};
}
function wishTarget(m){
 if(m.id==='stars')return starLane(m);
 if(m.id==='post')return m.seq[m.n]||m.dir;
 if(m.id==='gust')return m.dir;
 return m.shift?m.pattern[m.n]:m.side;
}
function lightVerge(m){
 const v=g.bay,r=v?.threadFlight,e=g.coast;
 if(!r||r.moth!==m||m.demo||m.litAt===m.t||m.id==='owlets')return;
 m.litAt=m.t;
 const side=wishTarget(m)||m.side;
 const source=(m.id==='stars'?m.mouth:m.beacon)||{x:m.x,y:m.y,s:m.s};
 const land=m.sprout?.p||m.roosts?.[side]?.p||rideVerge(e,r,side,.8,m.id==='gust');
 const wishes=r.wishes??=[];
 if(wishes.length===3)wishes.shift();
 wishes.push({source,land,side,at:e.age,id:m.id});
}
function rideVisible(v,e,point,eye=e){
 const dx=point.x-eye.x,ds=point.s-eye.s,dy=point.y-eye.y,hit={t:2};
 airContact(flightCharts.get(v.region.id)?.cells,eye.x,eye.s,eye.y,dx,ds,dy,hit);
 if(hit.t<1)return false;
 const steps=clamp(Math.ceil(hypot(dx,ds)*2),8,56);
 for(let i=1;i<=steps;i++){
  const u=i/steps;
  if(e.chart.floorAt(eye.x+dx*u,eye.s+ds*u,true,true,true)>eye.y+dy*u)return false;
 }
 return true;
}
function touchRideWorld(x,y,token){
 const r=g.bay?.threadFlight,m=r?.moth;
 if(!m?.targets||!mothReady(r)||(ridePlay.hidden&&mothButton.hidden)||!m.started||m.contact!=null||
    !questRows.hidden||!chatButton.hidden)return false;
 let pick=null,dist=Infinity;
 for(const hit of m.targets){
  const p=world.locate(hit.at),d=hypot(p.x-x,p.y-y);
  if(p.depth>.1&&d<max(26,hit.radius*h)&&d<dist&&rideVisible(g.bay,g.coast,hit.at)){
   pick=hit;dist=d;
  }
 }
 if(!pick)return false;
 if(m.id==='stars'){
  // A direct tap selects the mouth of the stream in one gesture.
  if(pick.at===m.spring)m.plucked=m.t;
  m.tried=true;hideRideGhost();m.lane=pick.d;return true;
 }
 const d=pick.d;
 if(m.rest>0)return true;
 m.direct=true;
 return rideInput(d<0?'z':d>0?'c':'f',token);
}
// A depth-tested batch carries only the trails, rings and glints. The
// material objects have volume and write depth in the main scene.
function trailMagic(T,parent,U){
 const craft=rideWorkshop(T,parent,U);
 const geo=new T.BufferGeometry();
 const capacity=16384;
 const attr=n=>new T.BufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage);
 const xyz=attr(3),rgba=attr(4);
 geo.setAttribute('position',xyz);geo.setAttribute('tint',rgba);
 const paint=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'attribute vec4 tint; varying vec4 dye; void main(){dye=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec4 dye; void main(){gl_FragColor=dye;}'
 });
 paint.forceSinglePass=true;
 const mesh=new T.Mesh(geo,paint);
 mesh.name='Ride · wishes';mesh.frustumCulled=false;mesh.renderOrder=7;parent.add(mesh);
 const cream=0xfff9d0,gold=0xffc342,night=0x39224f,ink=0x1b264b,teal=0x13868f,ice=0x87fff0,rose=0xff7b86;
 const palette={};
 for(const id of rideBag)palette[id]=parseInt(trailGames[id][5].slice(1),16);
 let count=0,alpha=1,dx,ds,flat,rise,frame,at,S,L;
 function model(id,p,r,roll=0,tint=0xffffff,t=0,charge=0,turn=0,pitch=0){
  craft.place(id,p,r*alpha,frame.yaw+turn,frame.grade+pitch,roll,tint,t,charge);
 }
 function put(p,color,a){
  xyz.setXYZ(count,p.x,p.y,-p.s);
  rgba.setXYZW(count++,(color>>16)/255,(color>>8&255)/255,(color&255)/255,a*alpha);
 }
 function tri(a,b,c,color,f=1,g=f,j=f){
  if(count>capacity-3)return;
  put(a,color,f);put(b,color,g);put(c,color,j);
 }
 function quad(a,b,c,d,color,f=1,g=f){
  tri(a,b,c,color,f,f,g);tri(a,c,d,color,f,g,g);
 }
 function offset(p,x,y,z=0){
  const run=flat*z-rise*y;
  return {x:p.x+ds*x+dx*run,y:p.y+flat*y+rise*z,s:p.s-dx*x+ds*run};
 }
 function oval(p,rx,ry,color,a=1,fade=false,n=24){
  let prev=offset(p,rx,0);
  for(let i=1;i<=n;i++){
   const b=i*TAU/n,next=offset(p,rx*cos(b),ry*sin(b));
   tri(p,prev,next,color,a,fade?0:a,fade?0:a);prev=next;
  }
 }
 function halo(p,r,col,power=1){
  oval(p,r,r,col,power*.48,true);
  oval(p,r*.52,r*.52,col,power*.52,true);
 }
 function thread(fn,thick,color,f=1,n=18,taper=false){
  let a,b;
  for(let i=0;i<=n;i++){
   const t=i/n,p=fn(t),u=fn(i===n?t-.001:t+.001);
   const vx=(u.x-p.x)*ds-(u.s-p.s)*dx;
   const vy=(u.y-p.y)*flat-((u.s-p.s)*ds+(u.x-p.x)*dx)*rise;
   const k=(i===n?-1:1)*thick*(taper?1-t:1)/max(.0000001,hypot(vx,vy));
   const c=offset(p,vy*k,-vx*k),d=offset(p,-vy*k,vx*k);
   if(i)quad(a,b,d,c,color,taper?f*(1-(i-1)/n):f,taper?f*(1-t):f);
   a=c;b=d;
  }
 }
 function ring(p,r,thick,col,f=1,from=0,to=TAU){
  thread(t=>offset(p,r*cos(mix(from,to,t)),r*sin(mix(from,to,t))),thick,col,f,32);
 }
 function sparkle(p,r,col,a=1,theta=0){
  for(let j=0;j<4;j++){
   const u=theta+j*PI*.5,x=cos(u)*r,y=sin(u)*r;
   tri(offset(p,x,y),offset(p,-.17*y,.17*x),offset(p,.17*y,-.17*x),col,a);
  }
 }
 function star(p,r,theta=0){
  halo(p,r*2.1,gold,.86);
  model('star',p,r,quiet?0:theta,cream,0,0,quiet?0:.28*sin(theta*2));
 }
 function stream(curve,size,col,a=1){
  thread(curve,size*3,col,a*.18,16,true);
  thread(curve,size,col,a*.68,16,true);
  thread(curve,size*.31,cream,a*.97,16,true);
 }
 // Land the reward on both banks of the actual flight corridor. Reuse
 // the instanced actors and keep the two terrain probes off the frame loop.
 function finale(f,e){
  const t=(e.age-f.at)/3.4;
  const glow=ramp(0,.16,t)*ramp(1,.58,t);
  for(let i=0;i<f.count;i++){
   const k=i%2?1:-1,base=f.points[i%2];
   const rise=quiet?.7:2.8*smooth(t)+.14*sin(5*t+i);
   const p=offset(base,k*(.36+.39*i),.45+rise+.32*(i%3),-.24*i);
   if(f.id==='bloom'||f.id==='owlets'||f.id==='sun-moth')butterfly(p,.34,glow,i+15*t);
   else if(f.id==='stars'||f.id==='dew'||f.id==='rail'){
    halo(p,1.27,ice,glow*.75);sparkle(p,.51,cream,glow);
   }else lantern(p,.37,glow);
  }
 }
 function rainGarden(r,e){
  if(!r.wishes)return;
  for(const wish of r.wishes){
   const {source,land,side,id}=wish,t=e.age-wish.at;
   if(t<0||t>2.14)continue;
   const sea=land.kind==='sea',sky=land.kind==='sky';
   const hue=id==='lantern'?gold:sea?ice:sky?gold:palette[id];
   const arc=clamp(t/.42),k=clamp((t-.38)/1.55);
   const fly=u=>wishMix(source,land,clamp(u),quiet?.16:1.05);
   if(t<.66){
    const a=ramp(.66,.42,t),p=fly(arc);
    stream(u=>fly(arc-u*min(.67,t*2.4)),.073,hue,a);
    halo(p,.55,gold,a);
    if(id==='post'&&t<.42)letter(p,.23+.17*arc,side,a);
    else sparkle(p,.247,cream,a,t*2);
   }
   if(k<=0||k>=1)continue;
   U.wish.value.set(land.x,land.y,-land.s,k);
   U.wishInk.value.set((hue>>16)/255,(hue>>8&255)/255,(hue&255)/255).multiplyScalar(quiet?.34:.88);
   const bloom=ramp(0,.19,k),fade=ramp(1,.45,k);
   if(id==='lantern'){
    for(let j=-1;j<=1;j++){
     const p=offset(land,j*(.3+k),(.42+2*k)*(1-.3*abs(j)));
     lantern(p,.29*bloom,fade);
    }
   }else if(!sky){
    // The reward blooms on the actual bank or water surface.
    craft.place('bloom',land,2.1*bloom*fade,frame.yaw,sea?-1.45:-.91,side*.39,hue,t,bloom);
   }
   for(let j=0;j<13;j++){
    const a=j*2.4+side*.36,reach=(quiet?.7:1.6)*sqrt(k)*(1+sin(j*7)*.63);
    const p={x:land.x+cos(a)*reach,s:land.s+sin(a)*reach,y:land.y+.15+(quiet?.4:sky?1.1:1.75)*sin(k*2.7)*(.82+.51*sin(6.9*j))};
    if(id==='bloom'&&j%2===0)butterfly(p,.22*bloom,fade,j+k*31);
    else sparkle(p,.117*(1+.4*sin(j+13*k))*bloom,j%2?cream:hue,fade,a*.3);
    halo(p,.24,hue,fade*.64);
   }
  }
 }
 function target(m,p,d,r=.052){
  m.targets.push({at:p,d,radius:r});
 }
 function butterfly(p,r,a,t){
  model('butterfly',p,r*a,quiet?0:.33*sin(t*.41),rose,t/14.6,.48);
 }
 function lantern(p,r,a){
  halo(p,2.8*r,gold,a);
  model('lantern',p,1.74*r*a,0,gold,0,1);
 }
 function socket(p,r,col,lit=false){
  if(lit)halo(p,r*1.97,col,.78);
  ring(p,r,r*.052,ink,.63);
  ring(p,r,r*.028,col,lit?.91:.54);
  ring(p,r*1.066,r*.01,cream,.51);
  for(let j=0;j<4;j++)sparkle(offset(p,r*cos(j*PI/2),r*sin(j*PI/2)),r*(lit?.2:.13),cream,.92);
 }
 function crescent(p,r,angle,aligned){
  halo(p,r*1.77,ice,aligned?.68:.32);
  model('crescent',p,r,angle);
  for(const d of [-1,1])sparkle(offset(p,d*r*cos(angle)-.36*r*sin(angle),.36*r*cos(angle)+d*r*sin(angle)),r*.244,cream);
 }
 function stars(m,r,e){
  const dir=starLane(m),t=m.value,match=m.lane===dir;
  if(m.spawnStep!==max(0,m.step)||!m.spring){
   m.spawnStep=max(0,m.step);m.plucked=null;
   m.spring=rideVerge(e,r,dir||m.side,m.hard?.66:1.07);
  }
  const current=m.net??0,rx=min(S*.066,L*.4),y=-.068;
  const lane=d=>at(d*L,y,.24*d*d);
  const mouth=lane(current);
  const sun=starPath(t);
  // Draw a thread from the actual bank, not a grid of screen lanes.
  // Its end is swept forward by the flight while its source stays put.
  function starPath(f){
   const k=quiet?1:smooth(f/.46);
   const fall=smooth((f-.27)/.73);
   const high=at(dir*L*(1+.58*(1-fall)),y+.29*(1-fall),.24*dir*dir+.82*(1-fall));
   return wishMix(m.spring,high,k,.59);
  }
  stream(u=>starPath(max(0,t-u*.54)),S*.022,gold,.94);
  if(t<.88){
   const a=ramp(.88,.65,t),wave=m.plucked==null?0:clamp((m.t-m.plucked)/.36);
   const pulse=quiet?0:sin(PI*wave);
   const hue=m.plucked==null?gold:ice;
   halo(m.spring,1.34+pulse,hue,a);sparkle(m.spring,.34+pulse*.23,cream,a);
   if(a>.25)target(m,m.spring,dir,.052);
   if(!quiet)for(let j=0;j<8;j++){
    const b=t*1.6+j*PI/4,rad=.88*t+wave*.68;
    sparkle(offset(m.spring,rad*cos(b),rad*(1+sin(b))),.106,hue,a);
   }
  }
  if(!quiet)for(let j=0;j<12;j++){
   const u=(j*.33+t*.68)%1;
   const b=starPath(max(0,t-u*.44));
   sparkle(offset(b,u*.139*sin(77*j),u*.074*cos(53*j)),S*.011*(1-u),j%2?cream:gold,.88,2*t+j);
  }
  const cord=t=>{const i=t*2-1;return at(i*L,y-.031-.017*(1-i*i),.24*i*i)};
  thread(cord,.007*S,ink,.45);thread(cord,.0032*S,ice,.84);
  for(let d=-1;d<=1;d++){
   const p=lane(d),focus=d===dir;
   const a=rx*frame.reach;
   target(m,p,d,max(.048,rx*1.12));
   if(abs(current-d)>.28){
    const side=t=>offset(p,a*(t-.5)*1.3,-a*(.18+.26*sin(t*PI)));
    thread(side,.011*S,ink,.72);
    thread(side,.006*S,focus?gold:ice,focus?1:.83);
    sparkle(p,a*(focus?.36:.19),focus?gold:cream);
   }
   if(focus){
    m.mouth=p;
    halo(p,a*1.4,match?ice:gold,.46);
    if(!match)ring(p,a*.75,.006*S,gold,.87,PI*.89,PI*2.11);
   }
  }
  const top=offset(mouth,0,.023);
  crescent(mouth,rx*frame.reach,(m.lane-current)*-.23,match);
  const radius=frame.reach*min(S*.05,L*.347);
  if(m.caught==null){
   star(sun,radius*(1+1.1*(1-t)),.131*sin(t*TAU));
   target(m,sun,dir,.066);
  }
  m.beacon=top;
  if(m.feedback>0)ring(mouth,rx*frame.reach*(2-5*m.feedback),.012*S,ice,4*m.feedback);
 }
 function sign(p,d,r,col,lit){
  if(lit)halo(p,r*2.34,col,.93);
  model('arrow',p,r,d===1?0:PI,lit?teal:night);
 }
 function letter(p,r,d,a=1){
  halo(p,r*2.1,gold,a*.72);
  model(d<0?'moonLetter':'letter',p,r*a,0,d<0?0x124f96:0xb42043);
 }
 // Each post is tied to a point on this bank. Shorten its tether as we
 // approach. Ease it back onto the flight line if we turn away so the
 // pilot can still reach both seals on a narrow phone.
 function roost(m,e,r,d,hue){
  m.roosts??={};
  let perch=m.roosts[d];
  if(!perch||r.arc>=perch.end){
   const span=max(4,r.speed*2.9);
   perch=m.roosts[d]={p:rideVerge(e,r,d,3.4,true),start:r.arc,end:r.arc+span};
  }
  const p=perch.p,x=p.x-e.x,s=p.s-e.s,y=p.y-e.y;
  const run=x*dx+s*ds,depth=run*flat+rise*y;
  const k=(r.arc-perch.start)/(perch.end-perch.start);
  const f=smooth(k*6)*smooth((1-k)*5)*smooth((depth-1)/4);
  const reach=max(1,depth);
  const wide=clamp(d*(x*ds-s*dx)/reach,L*.8,L*1.68);
  const height=clamp((flat*y-rise*run+.88)/reach,-.152,.026);
  const z=mix(.16,.86,f);
  const b=at(d*mix(L,wide,f)*(1+z),mix(0,height,f)*(1+z),z);
  if(f>0){
   const cord=t=>wishMix(b,p,t,-.17);
   thread(cord,.017,hue,.78*f);
   halo(p,.92,hue,.72*f);
   for(let i=0;i<5;i++)sparkle(cord((.2*i+m.t*.8)%1),.086,hue,.85*f);
   if(f>.65)target(m,p,d,.048);
  }
  return {b,size:(1+z)*.143*S};
 }
 function post(m,e,r){
  const p=at(0,.04,.32),d=m.rest?0:m.seq[m.n];
  for(const side of [-1,1]){
   const hue=side<0?ice:rose;
   const {b,size}=roost(m,e,r,side,hue);
   const wave=t=>wishMix(p,b,t,-.19);
   if(side===d&&matchLit(m)){
    thread(wave,.017*S,gold,.92);
    halo(b,size*2.5,gold,.81);
    const k=quiet?.7:(m.t*.88)%1;
    sparkle(wave(k),.073*S,cream);
    sparkle(wave((k+.91)%1),.047*S,gold);
   }else thread(wave,.007*S,hue,.37);
   model(side<0?'moonPost':'roost',b,size,0,side<0?0x124f96:0xb42043,0,0,side*.14);
   sparkle(offset(b,0,1.47*size),.39*size,cream);
   target(m,b,side,.084);
   if(m.feedback>0&&m.seq[m.n-1]===side)halo(b,.64*S,hue,m.feedback*4);
  }
  if(d)letter(p,.246*S,d);
  m.beacon=p;
 }
 function gust(m,e){
  const p=at(0,.038,.62);
  m.charm={p,size:.45*S,roll:0};
  for(const d of [-1,1]){
   const lit=d===m.dir&&!m.rest;
   const b=at(L*d,-.012,.17);
   for(let j=0;j<3;j++){
    const line=t=>at(d*L*t,.075+.028*j+.033*sin(j+t*4+e.age*3),.68-.49*t);
    stream(line,.008*S,ice,lit?.85:.18);
   }
   target(m,b,d,.062);
   sign(b,d,.153*S,ice,lit);
   if(lit)ring(b,(.185+.092*(m.t*2%1))*S,.008*S,ice,.79*(1-m.t*2%1));
  }
  m.beacon=p;
 }
 // Keep each bird's plumage as it turns to join the plane.
 function owlet(p,r,t,tint,turn,join=0){
  model('owlet',p,r*1.13,turn,tint,t,0,PI*join+.08*sin(quiet?0:3*t),-.07);
 }
 function flushing(perch,t,tint){
  const k=clamp(t/.94),fade=1-k;
  if(!fade)return;
  const water=perch.kind==='sea';
  if(water)for(const r of [k*1.62,k*.88]){
   thread(u=>({x:perch.x+cos(u*TAU)*r,s:perch.s+sin(u*TAU)*r,y:perch.y}),.033,ice,fade,20);
  }
  if(!quiet)for(let j=0;j<8;j++){
   const a=j*2.4,r=(.19+k)*(1+.26*cos(j*3));
   const q={x:perch.x+r*cos(a),s:perch.s+r*sin(a),y:perch.y+(.52+.35*sin(j*7))*sin(PI*k)};
   if(perch.kind==='bank')butterfly(q,.15,fade,a+t*19);
   else sparkle(q,.12,j%2?cream:tint,fade,a+t);
  }
 }
 function owlets(m,e,r){
  if(m.caught!=null)return;
  m.visitors??={};
  const saved=alpha;
  for(const d of [-1,1]){
   if(!owlReady(m,d))continue;
   let bird=m.visitors[d];
   if(!bird||r.arc>=bird.end){
    const p=rideVerge(e,r,d,3.25,true);
    const warm=sin(p.s*1.67+p.x*3.2)>0;
    const tint=p.kind==='sea'?warm?0x419cb6:0x72cbb8:p.kind==='bank'?warm?0xc77552:0xd89151:warm?0x9673cd:0x7984cc;
    const start=r.arc,end=start+max(6,r.speed*(d===m.dir?4.4:3.95));
    bird=m.visitors[d]={p,tint,start,end};
   }
   // Keep the invitation in reach on steep grades and narrow screens.
   // The perch itself stays put and can be tapped as we pass it.
   const {p,tint}=bird,k=clamp((r.arc-bird.start)/(bird.end-bird.start));
   const run=(p.x-e.x)*dx+(p.s-e.s)*ds,depth=run*flat+(p.y-e.y)*rise;
   const side=d*((p.x-e.x)*ds-(p.s-e.s)*dx);
   const height=(p.y-e.y)*flat-run*rise;
   const near=ramp(0,.77,k),z=mix(1.28,.16,near);
   const x=clamp(mix(side/max(depth,1),L*(.86+.39*k),near),L*.8,L*1.29);
   const y=-.042+.127*k+(quiet?0:.02*sin(4*e.age+d));
   const landing=at(d*x*(1+z),y*(1+z),z);
   // Rise out of the bank, approaching at the speed of the plane. A sharp
   // corner can put a bank behind us. In that case start over the trail.
   const open=depth>2&&side>0&&side/depth<L*1.47&&abs(height/depth)<.37;
   if(bird.launch==null)bird.launch=open&&rideVisible(g.bay,e,p);
   const lift=quiet||!bird.launch?1:max(ramp(-.08,.58,k),ramp(4,1,depth));
   const rad=mix(min(1.04,.054*max(1,depth)),frame.reach*(1+z)*min(.058*S,L*.34),lift);
   // Clear a steep bank with the full span of the first wingbeat. Keep
   // the sparkle on the original perch, with both wings out in the air.
   const launch=offset(p,0,.66,-1.62*rad);
   let b=wishMix(launch,landing,lift,1.21);
   // A bank can be quite far outside the portrait frustum. Ease the
   // flight inward by the span of the wings, leaving the actual perch put.
   const eye=world.locate(b);
   if(eye.depth>.1){
    const scale=h*.866/eye.depth,margin=min(w*.23,rad*scale*1.96+6);
    const tx=clamp(d*(eye.x-w*.5),min(w*.14,h*.12),w*.5-margin);
    const ty=clamp(eye.y,h*(w<h?.26:.24),h*.54);
    b=offset(b,(w*.5+d*tx-eye.x)/scale,(eye.y-ty)/scale);
   }
   bird.pos=b;bird.size=rad;
   const f=quiet?1:ramp(1,.83,k);
   alpha=saved*(.38+.62*f);
   if(depth>1&&lift<1){
    const line=u=>wishMix(b,p,u,.27);
    halo(p,1.06,tint,.76);
    thread(line,.016,cream,.49*(1-lift),18,true);
    for(let j=0;j<5;j++)sparkle(line((.2*j+(quiet?0:1-m.t*.49%1))%1),.083,cream);
    target(m,p,d,.061);
   }
   if(!m.rest&&d===owlGold(m)){
    const glint=offset(b,0,rad*(1.54+(quiet?0:.13*sin(4*m.t))));
    halo(b,rad*3.2,gold,.91);
    halo(glint,rad*.86,gold,.83);
    sparkle(glint,rad*.61,gold);
    ring(b,rad*1.47,rad*.04,gold,.86);
   }else halo(b,rad*2.35,ice,.45);
   owlet(b,rad,e.age+d,tint,quiet?0:d*.27*(1-lift)+.12*sin(3*e.age+d));
   sparkle(offset(b,rad*.98,rad*.9),rad*.42,cream);
   target(m,b,d,.094);
  }
  alpha=saved;
 }
 function escort(r,e){
  const flock=r.flock;
  if(!flock)return;
  if(r.moth?.id!=='owlets'||r.moth.caught!=null)flock.leave??=e.age+1.6;
  if(flock.leave!=null&&e.age>flock.leave+1.94){r.flock=null;return}
  flock.birds.forEach(({d,from,perch,size,at:called,tint},i)=>{
   const age=e.age-called,join=smooth(age/(quiet?.25:.69));
   const away=flock.leave==null?0:ramp(0,1.27,e.age-flock.leave-i*.15);
   if(away===1)return;
   const row=floor(i/2),side=i%2?-flock.side:flock.side;
   const bob=quiet?0:.012*sin(i+e.age*5.1);
   const end=at(side*L*(.58+.34*row+away*2.7),-.149+.046*row+bob+away*.45,-.19+row*.17+away*1.38);
   // Bring the bird along as the plane passes its perch, so its first
   // wingbeat cannot sweep through the chase camera on a fast ride.
   const here=offset(from,0,0,max(0,age*r.speed)*.92);
   const b=wishMix(here,end,join,quiet?0:.32);
   const rad=mix(size,frame.reach*min(L*.16,.031*S),join);
   alpha=1-away;
   flushing(perch,age,tint);
   if(join<1&&!quiet){
    const ribbon=t=>wishMix(here,end,join*(1-t),.32);
    stream(ribbon,.024,tint,1-join);
    sparkle(offset(b,0,rad*1.18),rad*.65,gold);
   }
   owlet(b,rad,e.age+1.76*i,tint,quiet?0:d*.36*(1-join)-side*.41*away,join);
  });
  alpha=1;
 }
 function crossing(m,e,r){
  const rail=m.id==='rail',dew=m.id==='dew',balance=rail||dew;
  const bells=m.id==='bells',kite=m.id==='kite';
  const k=m.value,lit=insideRide(m),a=m.center-m.width,b=m.center+m.width;
  const n=clamp(w/h,.44,1.26),span=n*.32;
  // A bow strung across the route. The glider flies through its tail.
  const wire=t=>at((2*t-1)*span,.006+.07*sin(t*PI),.12+.32*sin(t*PI));
  const goldBow=t=>wire(mix(a,b,t)),col=lit?ice:gold;
  if(balance){
   for(let d of [-1,1]){
    const end=wire(m.center+m.width*d);
    const sweep=t=>wishMix(end,offset(e,d*.014,.002,0),1-(1-t)**2,-.104);
    thread(sweep,.027*S,col,.52,24,true);
    thread(sweep,.01*S,cream,.96,24,true);
    // Continue the band around the next bend, with glints moving at
    // the speed of the road beneath the plane.
    const along=t=>{
     const q=trailPoint(r.path,r.arc+frame.reach*1.44+t*18,r.i);
     return wishMix(offset(end,0,0,t*18),offset(q,d*span*m.width*8,.34),smooth(t*4));
    };
    thread(along,.032*S,col,.52,28,true);
    thread(along,.011*S,cream,.93,28,true);
    for(let j=0;j<6;j++){
     const u=(j+1-(r.arc/3%1))/6;
     sparkle(along(u),.067*S,cream,sin(PI*u));
    }
   }
  }
  thread(wire,.021*S,ink,.91,36);thread(wire,.009*S,cream,.93,36);
  thread(goldBow,.076*S,col,.24,20);
  thread(goldBow,.032*S,col,.95,20);
  for(const v of [0,a,b,1]){
   const p=wire(v),r=(v===0||v===1?.046:.071)*S;
   halo(p,r*2.65,gold,.62);sparkle(p,r*1.28,night);sparkle(p,r,cream);
  }
  const p=wire(k);
  const action=m.shift?m.pattern[m.n]:0;
  if(kite){
   const line=u=>wishMix(p,e,u,-.12);
   thread(line,.006*S,cream,.96,30,true);
   for(const t of [.13,.21,.29])sparkle(line(t),.064*S,rose,.97,.8);
  }
  if(rail||bells){
   if(bells){
    m.charm={p:at((m.center*2-1)*span,.187,.46),size:S*.39,roll:sin(m.t*14)*m.feedback*2};
    target(m,m.charm.p,action,.065);
    halo(p,.31*S,gold,.9);
    model('note',p,.147*S,-.14);
   }else star(p,.124*S,m.t);
  }else m.charm={p,size:.354*S,roll:dew?0:(k-.5)*-.44};
  if(balance){
   ring(p,.208*S,.018*S,ink,.75);
   ring(p,.208*S,.012*S,ice,1,PI*.5,PI*.5+TAU*clamp(m.p));
  }
  if(rail){
   for(const d of [-1,1])for(const n of [.26,.5])target(m,wire(.5+n*d),d,.082);
  }else{
   target(m,p,action,.07);
   target(m,wire(m.center),action,.063);
  }
  m.beacon=p;
 }
 function blossom(m,e,r){
  const lamp=m.id==='lantern',f=lamp?m.p:m.n/m.goal;
  const p=at(m.side*L*.44,.035+.044*f,.37);
  const color=lamp?gold:rose;
  const d=m.shift?m.pattern[m.n]:0;
  // A little garden in the bank (or on the water) for every beat.
  // It stands still as the pilot passes. Reseed only for a new bud or
  // when the current one is slipping behind us.
  if(m.caught==null&&(!m.sprout||m.sprout.beat!==m.n||r.arc>=m.sprout.until)){
   const side=m.n%2?-m.side:m.side;
   const delay=lamp?2.45:1.92;
   m.sprout={p:rideVerge(e,r,side,delay),beat:m.n,until:r.arc+max(3,r.speed*delay)};
  }
  if(m.sprout&&m.caught==null){
   const seed=m.sprout.p;
   const line=t=>wishMix(seed,p,t,.33);
   thread(line,.018*S,color,.69,22,true);
   halo(seed,1.53,color,.9);
   target(m,seed,d,.063);
   for(let j=-1;j<=1;j++){
    const b=offset(seed,j*.56,.52+(quiet?0:.12*sin(j*5+m.t*4)));
    if(lamp)lantern(b,.29,1);
    else butterfly(b,.35,1,j+17*m.t);
   }
   for(let j=0;j<5;j++)sparkle(line((.2*j+m.t*.53)%1),.083,cream);
  }
  m.charm={p,size:(.49+.16*f)*S,roll:.11*sin(m.t*2)};
  halo(p,S*(.55+.41*f),color,.4+.6*f);
  socket(p,S*.385,color,true);
  ring(p,S*.384,S*.023,cream,.94,PI*.5,PI*.5+TAU*f);
  target(m,p,d,.11);m.beacon=p;
 }
 return (v,e)=>{
  craft.begin();mesh.visible=false;U.wish.value.w=-1;
  const r=v?.threadFlight;
  if(!r||v.trailScene||r.needsSwoop||r.boarding)return;
  if(r.wishes&&e.age-r.wishes.at(-1).at>2.14)r.wishes=null;
  const m=r.moth;
  if(r.finale&&e.age-r.finale.at>3.4)r.finale=null;
  if(!m&&!r.wishes?.length&&!r.flock&&!r.finale)return;
  frame=rideFrame(e,r);at=frame.at;S=frame.size;L=frame.lane;
  dx=sin(frame.yaw);ds=cos(frame.yaw);flat=cos(frame.grade);rise=sin(frame.grade);
  count=0;alpha=1;
  rainGarden(r,e);
  if(r.finale)finale(r.finale,e);
  escort(r,e);
  if(m?.id==='sun-moth'){
   // On steep climbs the approach can run straight behind the guide.
   // Bend the moth's last few wingbeats into the clear. The physical
   // wings, touch target, prize and catch ring share this one point.
   const view=world.locate(m),top=max(88,h*.26);
   const tuck=ramp(top+28,top-28,view.y)*ramp(21,15,r.next-r.arc);
   const b=tuck?wishMix(m,at(L*m.side*.72,-.05,.34),tuck):{x:m.x,y:m.y,s:m.s};
   m.beacon=b;
   const age=m.caught==null?0:clamp((e.age-m.caught)/.45),gap=r.next-r.arc;
   const size=(1-age)*ramp(24,19,gap)*ramp(-2,5,gap)*clamp(w/h,.52,1);
   const point=offset(b,0,.83*age);
   halo(point,size*.97,gold,.67);
   model('moth',point,size*.89,m.side*.16,gold,e.age,Number(mothReady(r)),.22*sin(m.angle-frame.yaw),-.12);
   if(m.caught==null){
    // The wingtips can extend well beyond the keyboard prompt's ring.
    const depth=(tuck?world.locate(b):view).depth;
    m.targets=[];
    target(m,b,m.shift?m.pattern[m.n]:0,clamp(.56*size/max(.1,depth),m.shift?.073:.036,.13));
   }
  }
  if(m&&worldRide(m)){
   m.targets=[];m.charm=null;
   const fade=m.caught==null?1:ramp(.38,0,e.age-m.caught);
   alpha=fade*ramp(19,15,r.next-r.arc)*ramp(-.97,.01,r.next-r.arc);
   if(alpha>0){
    if(m.id==='stars')stars(m,r,e);
    else if(m.id==='post')post(m,e,r);
    else if(m.id==='owlets')owlets(m,e,r);
    else if(m.id==='gust')gust(m,e);
    else if(m.id==='lantern'||m.id==='bloom')blossom(m,e,r);
    else crossing(m,e,r);
    if(m.charm){
     const {p,size,roll}=m.charm;
     const t=quiet?0:e.age;
     if(m.id==='seal')letter(p,size*.54,1);
     else{
      const twist=m.id==='gust'?t*1.57:m.id==='bloom'?m.n*.18+.25*t:0;
      const charge=m.id==='bloom'?m.n/m.goal:m.p;
      model(m.id,p,size*(m.id==='bloom'?1.17:1.13),twist+roll,cream,t,charge,.19*sin(t*2));
     }
    }
   }
  }
  craft.show();
  if(!count)return;
  geo.setDrawRange(0,count);
  for(const a of [xyz,rgba]){
   a.updateRange.offset=0;a.updateRange.count=count*a.itemSize;a.needsUpdate=true;
  }
  mesh.visible=true;
 };
}
