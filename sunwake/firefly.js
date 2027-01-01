// The next-objective cue is local, transient and keyed to a change of task.
// It never writes to the journal or drives the aircraft, camera or autopilot.
const guideHues={letter:'#ffb878',bird:'#a4f4ff',bell:'#ffe287',water:'#72faff',wind:'#a8ffdf',
 flower:'#ffadce',ticket:'#ffcd7a',clock:'#caaaff',spark:'#ffda68',gate:'#ffdb76',home:'#9affcd'};
function guideMotif(v,site,job,p,desk){
 const a=job||site;
 if(desk)return [returning(v,a)?'home':'spark',(returning(v,a)?'Return to ':'Meet ')+giverName(v,a)];
 if(site.shop)return ['letter',(v.log.order.back?'Reply to ':'Deliver to ')+site.shop.keeper];
 if(a.town!=null)return ['letter','Deliver to '+site.name];
 if(a===v.host)return keepsakes[v.region.id].slice(1,3);
 if(a.roost!=null)return ['bird','Rescue the bird'];
 if(a.id==='express')return ['ticket','Meet the Express'];
 switch(a.kind){
  case 'chord':return ['bell','Ring bell '+(p.index+1)];
  case 'bloom':return ['flower','Catch a blossom'];
  case 'skim':return ['water','Skim the shell'];
  case 'home':return ['water','Skim beside Mama'];
  case 'flock':return ['bird','Fly alongside'];
  case 'feather':return ['bird','Catch a feather'];
  case 'hush':return [a.token==='egg'?'bird':'spark',a.token==='egg'?'Relax by the egg':'Use Relax'];
  case 'orbit':return ['clock',/clock/i.test(a.name)?'Circle the clock':'Circle the key'];
  case 'race':return ['gate','Through the hoop'];
  case 'arches':return ['gate','Under the arch'];
  case 'wind':return ['wind','Spin the pinwheel'];
  case 'swift':return ['wind','Boost through'];
  case 'amber':return ['spark','Gather amber'];
  case 'mail':return ['letter',p.index?'Red balloon':'Take the letter'];
  case 'relay':return ['letter',p.index?'Deliver to the star':'Take the letter'];
  case 'garden':return [['gate','bell','wind'][p.index],['Through the gate','Hover at the star','Boost through'][p.index]];
  case 'stars':return ['spark',a.id==='horizon'?'Under the tree':'Catch a star'];
  default:return ['spark','Follow the light'];
 }
}
// A passing coach takes over from the viaduct marker. Never hold or
// reposition a service. The timetable and the collision test share this pose.
function windowLight(q,e,bridge){
 const here=surveyPosition(e);
 locateTrains();
 let train,distance=Infinity;
 // While waiting at a platform the next service can already be in view.
 // Hand the trail over only when a window is in boarding range.
 const platform=hypot(e.x-bridge.x,e.s-bridge.s)<12;
 for(const car of runningTrains){
  const d=hypot(here.x-car.x+car.c*express.pitch,here.s-car.s+car.sn*express.pitch);
  const capture=platform?16:27;
  if(d<distance&&d<capture+(car.index===q.train?6:0)){distance=d;train=car}
 }
 if(train){
  if(q.train!==train.index){
   q.train=train.index;q.at=e.age;q.title='Through the window';
  }
  const coach=coachPose(train.index,1);
  return railFrame(coach,0,railLocal(coach,e).z<0?-express.sash:express.sash);
 }
 q.train=null;q.title='Meet the Express';
 return bridge;
}
function updateFirefly(v,e){
 if(e.coach&&v.threadFlight?.boarding)return;
 const site=localGuide(v),job=v.quest,parcel=site?.shop&&site===parcelStop(v);
 if(!site||(!parcel&&(!job||site!==questTarget(v)))||e.coach||v.trainView||v.outside){
  v.firefly=null;return;
 }
 const target=parcel?site:job,desk=visitTarget(v,site),phase=phaseOf(v,target);
 const mask=target.kind==='race'?v.race?.bits||0:v.log.found[target.id]||0;
 const old=v.firefly;
 const change=!old||old.site!==site||old.task!==target||old.phase!==phase||old.mask!==mask;
 if(change){
  const p=bayPoint(v,site);
  const [kind,title]=guideMotif(v,site,target,p,desk);
  // A flight back to the giver remembers what was just rescued.
  const send=kind==='home'&&old?.task===target?old.kind:kind;
  v.firefly={site,task:target,phase,mask,kind,title,send,index:p.index,at:e.age,
   hue:guideHues[kind]||guideHues.spark,wait:!!v.handoff};
 }
 const cue=v.firefly;
 const suppressed=e.windowOrbit||!questRows.hidden||hasPrize(v,e)||v.reunion&&e.age-v.reunion<4||v.handoff;
 if(cue.wait&&!suppressed){cue.wait=false;cue.at=e.age}
 const stop=bayPoint(v,site);
 const p=cue.p=cue.berth||(cue.kind==='ticket'?windowLight(cue,e,stop):stop);
 cue.age=e.age-cue.at;
 const d=cue.distance=hypot(p.x-e.x,p.s-e.s,p.y-e.y);
 cue.desk=!!desk;cue.parcel=!!parcel;
 cue.waiting=cue.kind==='ticket'&&cue.train==null&&d<10;
 cue.near=!!desk&&d<talkRange||parcel&&shopAt(v,e)?.site===site;
 cue.show=!suppressed&&!cue.near&&Number.isFinite(d)&&!!(phase>0||parcel||v.launched||v.pin||cue.age>2.8);
 if(!cue.show)return;
 const angle=atan2(p.x-e.x,p.s-e.s)-(e.attitude?.view??e.heading)-controls.look.orbit;
 cue.angle=atan2(sin(angle),cos(angle));
 // Directly astern, keep one side until the pilot commits to a turn.
 if(!cue.side||abs(cue.angle)<2.84)cue.side=cue.angle<0?-1:1;
 cue.bend??=cue.side;
 cue.t=quiet?1:ramp(.035,.83,cue.age);
 cue.bright=quiet?.36:ramp(3.2,1.38,cue.age);
}
// One survey per leg. Coordinates are in the local chart (s = -z).
// Keep the start and the distance along the thread independent of the
// aircraft, including when looking back or diving off the trail.
function layFireflyPath(v,e,q){
 const id=v.region.id,water=q.kind==='water',p={x:q.p.x,s:q.p.s,y:q.p.y};
 const chart=e.chart,roads=roadBed(id),cells=flightCharts.get(id)?.cells;
 function terrain(x,s){
  let y=chart.floorAt(x,s,true,true,true);
  const road=roads.get(roadKey(x,s));
  if(road?.bridge&&road.clear)y=max(y,road.h+.53);
  // Only climb onto low decks. The next storey is a ceiling.
  const spans=cells?.get(roomCell(x,s));
  if(spans)for(const b of spans){
   if(b.kind!=='floor'||b.hi<=y||b.lo>y+.66||b.hi>y+2.8)continue;
   const dx=x-b.cx,ds=s-b.cs;
   if(abs(dx*b.c-ds*b.n)<b.a&&abs(dx*b.n+ds*b.c)<b.b)y=b.hi;
  }
  return y;
 }
 const gate=!q.desk&&(q.site.kind==='arches'||q.site.kind==='garden'&&q.index!==1);
 if(gate){
  // End just beyond the plane of the opening so even the last fraction
  // of a step crosses the gate, independent of floating point rounding.
  const a=q.p.angle||0,u=sin(a),z=cos(a);
  const pass=(p.x-e.x)*u+(p.s-e.s)*z<0?-.6:.6;
  p.x+=pass*u;p.s+=pass*z;
 }else treeLanding(cells?.trees,e,p);
 const launch=v.threadFlight?e.y:0;
 const dx=p.x-e.x,ds=p.s-e.s;
 // For an indoor delivery, arrive along an aisle instead of cutting the
 // corner of the building. Pick the nearer end of a through passage.
 const shop=q.site.shop,hollow=!q.desk&&q.site.roost!=null;
 let door=0,hx=0,hs=0;
 const arch=q.site.kind==='arches'&&!q.desk,river=q.site.id==='horizon'&&!q.desk;
 if(shop||hollow||arch||river||gate){
  const heading=shop?shop.heading:q.p.angle||0;
  hx=sin(heading);hs=cos(heading);
  if(dx*hx+ds*hs<0){hx=-hx;hs=-hs}
  const depth=shop?shop.A+2.2:arch?18:gate?7:river?min(29,hypot(dx,ds)*.48):q.site.inn?15:18;
  const along=dx*hx+ds*hs,across=abs(dx*hs-ds*hx);
  if(along>depth||across>(shop?shop.B:4))door=depth;
 }
 const lead=woodlandLead(id,e,p.x-door*hx,p.s-door*hs);
 const x0=lead?.x??e.x,s0=lead?.s??e.s,offset=lead?.d||0;
 const X=p.x-door*hx-x0,S=p.s-door*hs-s0,run=hypot(X,S),length=max(.001,offset+run+door);
 const ux=X/max(run,.001),us=S/max(run,.001);
 const count=max(1,Math.ceil(length/.46)),step=length/count;
 const knots=max(1,round(run/9)),bend=run/knots;
 const track=(x,s)=>railway.trackside(x+origins[id].x-6,s+origins[id].s-35);
 const side=scenicLanes(id,x0,s0,ux,us,knots,bend,terrain,track,q);
 // Interpolate the lane choices with a uniform cubic B-spline. Mirrored
 // end controls pin the first and last lights without flattening each
 // individual bend. Survey the resulting curve, including the lead-in.
 function laneAt(t){
  const j=floor(t),f=t-j,u=1-f,a=side(j),b=side(j+1);
  const l=j?side(j-1):-b,r=j+1<knots?side(j+2):-a;
  return (l*u*u*u+a*(4-6*f*f+3*f*f*f)+b*(4-6*u*u+3*u*u*u)+r*f*f*f)/6;
 }
 const scenic=d=>laneAt(d/bend);
 const crossing=run>1&&treeBends(v,x0,s0,ux,us,run,scenic);
 const way=[],end=terrain(p.x,p.s),rise=max(0,p.y-end);
 // A conversation begins several metres short of the desk. Rise onto
 // its bank before entering talking range, even on a short return leg.
 const approach=door||min(length*(q.desk?1:.78),max(q.desk?16:5,2.75*rise));
 const air=!q.desk&&!hollow&&(q.site.kind==='garden'||['gate','wind','bird'].includes(q.kind));
 // A distant airborne target calls for a climb on approach, not a
 // climb out of the woods at departure. Preserve high gate-to-gate runs.
 const start=air&&e.y>terrain(e.x,e.s)+3?min(e.y,p.y):0;
 const stride=water?.54:.62;
 function position(distance){
  const d=distance-offset,left=length-distance;
  if(d<0)return lead.at(distance);
  let x,s;
  const rounding=door?min(arch||river?6:2.1,run*.42,door*.42):0;
  if(rounding&&abs(d-run)<rounding){
   // A curved lead-in is already straight when it reaches the door.
   const k=(d-run+rounding)/(2*rounding);
   x=x0+X+rounding*(k*k*hx-(1-k)**2*ux);
   s=s0+S+rounding*(k*k*hs-(1-k)**2*us);
  }else if(d>=run){
   x=p.x-hx*left;s=p.s-hs*left;
  }else{
   let l=crossing?crossing(d):scenic(d);
   if(door)l*=ramp(rounding,rounding+7,run-d);
   x=x0+ux*d+us*l;s=s0+us*d-ux*l;
  }
  return {x,s};
 }
 function plot(i){
  const d=i*step,left=length-d;
  let {x,s}=position(d);
  // Round the road joints and the handoff before testing terrain and
  // ceilings. Pin the launch and the final approach to their exact poses.
  if(lead&&d<offset+2){
   const span=min(2,d,max(0,left));
   const a=position(d-span),b=position(d+span),u=position(d-span*.5),w=position(d+span*.5);
   x=(a.x+2*u.x+3*x+2*w.x+b.x)/9;s=(a.s+2*u.s+3*s+2*w.s+b.s)/9;
  }
  return place(i,x,s);
 }
 function place(i,x,s){
  const d=i*step,left=length-d;
  const floor=terrain(x,s),above=stride+.24*ramp(0,1.5,floor);
  const rail=track(x,s);
  let y=floor+above;
  // Let the last lights leave the ground and lead up to the actual
  // pickup. Keep flying challenges aloft between successive gates.
  if(start)y=max(y,mix(start,p.y,smooth(i/count))-.55*sin(PI*i/count));
  // Carry the outgoing height off a pickup instead of diving to the
  // start of a new ground-level trail and then climbing straight back.
  if(launch)y=max(y,launch-d*.53);
  if(left<approach)y=mix(y,max(floor+.09,p.y),ramp(approach,0,left));
  // Leave a moving train its headroom. A high viaduct can still be
  // crossed underneath. Do not overfly the final boarding marker.
  if(rail&&rail.d<3.5&&left>5&&y>rail.y-2.8)y=max(y,rail.y+(rail.tunnel?7.6:4.85));
  return {x,s,floor,y,raw:max(.54,y,floor+.19),d};
 }
 // Reserve an unseen stretch beyond the illuminated line so a tall
 // ridge can influence the climb without moving any lights already laid.
 let sealed=-1;
 function extend(to){
  const last=min(count,Math.ceil(to/step));
  if(last<=sealed)return;
  const far=min(count,last+Math.ceil(85/step));
  const spans=flightCharts.get(id)?.cells;
  for(let i=way.length;i<=far;i++)way.push(plot(i));
  // Recheck the unlit reserve too. New forest tiles may have loaded
  // since the last extension. Leave all lit samples and arc lengths fixed.
  for(let pass=0;pass<3;pass++){
   for(let i=max(1,sealed+1);i<=far;i++){
    way[i].bands=null;
    surveyLeg(way[i-1],way[i],chart,spans);
   }
   gradeTrail(way,sealed+1,far,length,p.y);
   if(pass===2||!forestPass(way,max(0,sealed),far,spans?.trees,place,pass?.22:.38))break;
  }
  for(let i=sealed+1;i<=last;i++){
   const a=way[i],prev=way[i-1];
   a.arc=prev?prev.arc+hypot(a.x-prev.x,a.s-prev.s,a.y-prev.y):0;
  }
  sealed=last;
 }
 const path={p,way,count,step,length,extend,get last(){return sealed},index:0,since:e.age,
  revision:(cells?.planted||0)+(flightCharts.get(id)?.done.size||0)};
 extend(156);
 return path;
}
// Project onto the cached trail horizontally. Altitude, gaze, camera
// zoom and the passage of time cannot tug a route off the landscape.
function followFireflyPath(path,e,q){
 const {way,last,index,step}=path;
 let best=Infinity,nearest=index;
 const span=Math.ceil(25/step);
 for(let i=max(0,index-span);i<=min(last,index+span);i++){
  const a=way[i],d=(e.x-a.x)**2+(e.s-a.s)**2;
  if(d<best){nearest=i;best=d}
 }
 path.index=nearest;
 const along=way[nearest].d;
 if(last<path.count&&way[last].d-along<96)path.extend(along+156);
 // A real detour gets a new trail after a grace period. A sidestep,
 // orbit of the camera, or brief excursion leaves every glint in place.
 const limit=clamp(7+q.distance*.09,8,17);
 if(best>limit*limit)path.lost??=e.age;
 else if(best<(limit*.78)**2)path.lost=null;
 const delay=best>2500?0:.98;
 if(path.lost!=null&&e.age-path.lost>delay+(quiet?0:.27))return false;
 path.fade=path.lost==null||quiet?1:ramp(delay+.27,delay,e.age-path.lost);
 return true;
}
function refreshThread(v,e,q,r){
 const fresh=q.path=layFireflyPath(v,e,q);
 fresh.since=e.age-1;
 if(r&&r.q===q){
  r.path=fresh;r.next-=r.arc;r.arc=r.i=0;
  r.entry=e.y-fresh.way[0].y;
 }
}
// Both the thread and the wider wash under it use the same world-space
// distance. Only the travelling light advances. The camera-facing edge
// keeps the thread readable when the pilot is skimming along its length.
function lightThread(T,parent,lighting){
 const magic=trailMagic(T,parent,lighting);
 const steps=528,geo=new T.BufferGeometry(),indices=[];
 const attribute=(name,n)=>{
  const a=new T.BufferAttribute(new Float32Array((steps+1)*4*n),n).setUsage(T.DynamicDrawUsage);
  geo.setAttribute(name,a);return a;
 };
 const positions=attribute('position',3),axes=attribute('axis',3),coords=attribute('weave',4);
 for(let i=1;i<=steps;i++)for(const j of [4*i,4*i+2])indices.push(j-4,j-3,j,j-3,j+1,j);
 geo.setIndex(indices);
 const U={ink:{value:new T.Vector3()},clock:{value:0},reveal:{value:0},power:{value:0},style:{value:0},focus:{value:0},tip:{value:new T.Vector3()}};
 U.span={value:new T.Vector2()};
 const strip=new T.Mesh(geo,new T.ShaderMaterial({uniforms:U,depthWrite:false,side:T.DoubleSide,transparent:true,
  vertexShader:`
   attribute vec3 axis;
   attribute vec4 weave;
   varying vec4 st;
   uniform vec3 tip;
   void main(){
    st=weave;
    vec3 p=position;
    if(weave.z<0.)p+=tip*weave.w;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    if(weave.z<0.){
     vec3 tangent=mat3(modelViewMatrix)*axis;
     vec3 edge=cross(tangent,eye.xyz);
     eye.xyz+=edge/max(length(edge),.0001)*weave.x*.22;
    }
    gl_Position=projectionMatrix*eye;
   }
  `,fragmentShader:`
   varying vec4 st;
   uniform vec3 ink;
   uniform float clock,reveal,power,style,focus;
   uniform vec2 span;
   void main(){
    float s=st.y,x=st.x,z=1./gl_FragCoord.w;
    float alpha=power*smoothstep(.65,2.6,z)*(1.-smoothstep(58.,95.,z));
    // Give the courier the foreground while keeping the route ahead.
    alpha*=1.-focus*(1.-smoothstep(9.,24.,z));
    alpha*=1.-smoothstep(reveal,reveal+2.5,s);
    float taper=smoothstep(0.,min(2.4,max(.01,.32*(span.y-span.x))),min(s-span.x,span.y-s));
    alpha*=taper;
    x/=mix(.2,1.,taper);
    float pin=abs(fract(s/3.6+.5)-.5)*3.6;
    float wave=fract(s/8.4-clock*.84);
    float pulse=1.-smoothstep(.02,.26,abs(wave-.5));
    float dotLight=1.-smoothstep(.015,.14,pin);
    float shine=1.-smoothstep(.02,.64,pin);
    if(st.z>=0.){
     // Pools of light stay in contact with grass, steps and the sea.
     float r=length(vec2(x,pin*1.45));
     float pool=pow(max(0.,1.-r*r),3.);
     gl_FragColor=vec4(mix(ink,vec3(1.),.24),alpha*st.z*pool*(.32+.29*pulse));
     return;
    }
    float radius=abs(x);
    if(style==1.)radius=abs(x-.19*sin(2.8*s));
    if(style==2.)radius=abs(abs(x)-.21);
    float aa=min(.19,fwidth(x)*.45);
    float core=(1.-smoothstep(.028,.17+aa,radius))*.15/(.15+aa);
    if(style==3.)core*=.32+.68*smoothstep(.04,.15,abs(fract(s*.92)-.5));
    float glow=pow(max(0.,1.-abs(x)),2.);
    float seed=dotLight*(1.-smoothstep(.04,.46,abs(x)));
    float a=(.77+.23*pulse)*core+(.19+.39*pulse+.5*shine)*glow+.87*seed;
    vec3 col=mix(ink,vec3(1.,1.,.95),min(1.,.14+.53*pulse*core+.77*seed));
    gl_FragColor=vec4(col,min(.98,a*alpha));
   }`}));
 strip.frustumCulled=false;strip.visible=false;parent.add(strip);
 let drawn=null,first=0,end=0;
 function write(path,loop=false){
  const {way,index,last}=path;
  first=max(0,min(index-243,last-steps));end=min(last,first+steps);
  U.span.value.set(loop?-10:way[first].arc,loop?1e6:way[end].arc);
  for(let i=first;i<=end;i++){
   const a=way[i],l=way[max(0,i-1)],r=way[min(last,i+1)];
   const dx=r.x-l.x,ds=r.s-l.s,d=max(.001,hypot(dx,ds));
   const fall=a.y-a.floor,weight=loop?0:ramp(1.42,.23,fall);
   const k=4*(i-first);
   for(let j=0;j<4;j++){
    const side=j%2?1:-1,offset=j<2?0:side*.54;
    positions.setXYZ(k+j,a.x+ds*offset/d,j<2?a.y:a.floor+.035,-a.s+dx*offset/d);
    axes.setXYZ(k+j,dx,r.y-l.y,-ds);
    coords.setXYZW(k+j,side,a.arc,j<2?-1:weight,loop?0:ramp(9,0,path.length-a.d));
   }
  }
  for(const a of [positions,axes,coords])a.needsUpdate=true;
  geo.setDrawRange(0,12*(end-first));drawn=path;
 }
 function orbit(p,sign,flock){
  const way=[];
  for(let i=0;i<=96;i++){
   const a=sign*TAU*i/96;
   // Meet the manta on its actual circuit. The HUD tracks the animal,
   // while this path remains fixed for the entire formation flight.
   const point=flock?flightPoint('ray',0,0,g.level.b,a/rayTurnRate):{x:p.x+8.5*sin(a),s:p.s+8.5*cos(a),y:p.y-.96};
   if(flock&&i===96)point.y=way[0].y;
   way.push({...point,floor:0,arc:(flock?144:54)*i/96});
  }
  return {way,index:0,last:96,sign,x:(way[0].x+way[48].x)/2,s:(way[0].s+way[48].s)/2};
 }
 // Share the exact span submitted this frame with the Ride HUD, including
 // its animated reveal and the final few metres of a moving delivery.
 const ribbon={};
 function show(path){
  strip.visible=true;
  ribbon.path=path;ribbon.first=first;ribbon.end=end;
  ribbon.span=U.span.value;
  ribbon.reveal=U.reveal.value;ribbon.power=U.power.value;ribbon.tip=U.tip.value;
  return ribbon;
 }
 return ()=>{
  const v=g.bay,q=v?.firefly,e=g.coast;
  strip.visible=false;magic(v,e);
  if(!q?.show||q.waiting||v.pilot||v.trailScene)return;
  const p=q.p,range=hypot(p.x-e.x,p.s-e.s);
  const flock=!q.desk&&q.site.kind==='flock';
  if(flock){
   const ring=q.orbit??=orbit(p,1,true);
   q.circling=hypot(e.x-ring.x,e.s-ring.s)<(q.circling?50:40);
  }
  const loop=q.circling||q.kind==='clock'&&range<22&&abs(p.y-e.y)<7;
  if(!loop&&(range<.38||q.distance<2.2))return;
  const hue=parseInt(q.hue.slice(1),16);
  U.ink.value.set((hue>>16)/255,((hue>>8)&255)/255,(hue&255)/255);
  U.clock.value=quiet?0:q.age;U.tip.value.set(0,0,0);
  const ride=v.threadFlight,game=ride?.moth;
  U.focus.value=game
   ? (worldRide(game)?.95:.79)*ramp(19,15,ride.next-ride.arc)*(game.caught==null?1:ramp(.38,0,e.age-game.caught))
   : 0;
  if(loop){
   const sign=!flock&&(v.log.turns?.[q.task.id]||0)<0?-1:1;
   if(q.orbit?.sign!==sign)q.orbit=orbit(p,sign);
   if(drawn!==q.orbit)write(q.orbit,true);
   U.reveal.value=(flock?145:56)*q.t;U.power.value=flock?.81:1.11;U.style.value=flock?2:4;
   return show(q.orbit);
  }
  // When the train arrives the live sash is the cue. Its moving window
  // must never drag a line across the station or through another car.
  if(q.train!=null){q.path=null;return}
  if(!v.threadFlight&&(!q.path||!followFireflyPath(q.path,e,q)))q.path=layFireflyPath(v,e,q);
  if(trailObstructed(q.path,v.region.id))refreshThread(v,e,q,v.threadFlight);
  const path=q.path;
  if(path!==drawn||first>0&&path.index-first<208||end<path.last&&end-path.index<208)write(path);
  const dt=e.age-path.since,delta=path.p;
  if(q.site.kind==='mail'){
   // The final tassel alone follows the balloon's bob.
   U.tip.value.set(p.x-delta.x,p.y-delta.y,delta.s-p.s);
  }
  const reach=path.welcome??=min(64,path.way[path.last].arc);
  U.reveal.value=quiet||dt>.84?1e5:reach*ramp(0,.49,dt)+180*ramp(.43,.84,dt);
  U.power.value=(.93+.27*q.bright)*ramp(2.2,4.6,q.distance)*(path.fade??1)*(quiet?1:ramp(0,.19,dt));
  U.style.value=q.kind==='water'?1:['wind','gate','bird'].includes(q.kind)?2:['bell','flower','letter'].includes(q.kind)?3:0;
  return show(path);
 };
}
// Each little messenger has a different gesture and wake. Coordinates
// here are in a 24 px illustration, independent of the device pixel ratio.
function flightCharm(kind,k,hue){
 const ink='#542e46',cream='#fff9d4',gold='#ffbf52',flap=quiet?0:sin(15*k);
 c.lineJoin='round';c.lineCap='round';
 switch(kind){
  case 'letter':{
   const f=quiet?0:sin(PI*clamp(k*1.35));
   poly([-11,-6,0,-6-10*f,11,-6],cream,ink,1.6);
   shape('M-11 -7H11V8H-11Z',cream,ink,1.75);
   shape('M-11 7L0 -2 11 7',null,'#d48956',1);
   poly([-11,-7,0,1-f*8,11,-7],'#ffdb8c','#9d4b4e',1.1);
   circle(0,1,2.85,'#ee5645','#a44246',.86);star(0,1,1.86,cream);break;
  }
  case 'bird':{
   const h=-6-6*flap;
   poly([-1,6,-13,h,0,-2,13,h,5,4,0,7],cream,ink,1.41);
   poly([-1,6,-9,h+4,0,1,9,h+4,2,6],'#62d2ee');
   circle(.2,-1,4.6,'#fffbdf',ink,1.3);circle(-1.6,-2,.89,ink);circle(2,-2,.89,ink);
   poly([-1.7,.1,2,.1,.1,2.3],'#ff9036');break;
  }
  case 'bell':
   c.rotate(flap*.17);circle(0,-8,2.8,gold,ink,1.74);circle(0,7,3,'#ff8d39',ink,1.6);
   shape('M-10 5C-5 2 -10 -8 0 -8C10 -8 5 2 10 5V7H-10Z',gold,ink,1.74);
   shape('M-5 1Q-5 -4 -2 -5M-8 4H8',null,cream,2.2);break;
  case 'water':
   shape('M0 -12C-3 -6 -9 -2 -9 3A9 9 0 0 0 9 3C9 -2 3 -6 0 -12Z','#61ebfd','#203764',1.75);
   shape('M-6 2Q-6 7 -1 7',null,cream,2.5);star(3,-1,4,cream);break;
  case 'wind':
   for(const s of [-1,1]){
    c.save();c.scale(s,1);
    shape('M0 7C-7 6 -11 2 -13 -7L-2 -3Z',cream,ink,1.57);
    shape('M-9 -2L-2 2 -4 3Z','#5ecabf');c.restore();
   }
   star(0,0,8,gold,0,.56);break;
  case 'gate':
   circle(0,0,9,'#ad5838',ink,1.65);circle(0,0,7.4,'#ffda50',cream,1.55);
   circle(0,0,5,'#644061');star(7,-6,5,cream);break;
  case 'flower':
   c.rotate(k*1.78);
   for(let i=0;i<5;i++){c.rotate(TAU/5);circle(0,-6,5,'#ff96b8','#842e57',1.03)}
   circle(0,0,4.9,gold,cream,1.52);break;
  case 'ticket':
   c.rotate(-.33);shape('M-12 -7H12V-2Q8 0 12 2V7H-12V2Q-8 0 -12 -2Z',gold,ink,1.7);
   star(-2,0,6,cream);shape('M6 -6V-3M6 -1V1M6 3V6',null,ink,1.1);break;
  case 'clock':
   circle(0,0,10,cream,ink,1.82);circle(0,0,8,null,'#b57946',1.34);
   shape('M0 -6V0L4 3',null,ink,2.4);break;
  case 'home':
   shape('M0 10C-19 -2 -7 -14 0 -6C7 -14 19 -2 0 10Z','#ff6b72',ink,1.76);
   shape('M-7 -2Q-7 -6 -4 -5',null,'#ffedc7',2);break;
  default:
   shape('M0 -13L4 -4 12 0 4 4 0 13 -4 4 -12 0 -4 -4Z',gold,ink,1.72);
   star(0,0,8,cream,0,.36);
 }
}
function flyCharm(q,a,x,y,ceiling){
 if(quiet||q.age>=1.37)return;
 const elapsed=q.age,kind=q.send;
 const t=q.t,dx=x-a.x,dy=y-a.y;
 const bend=min(h*.21,52+hypot(dx,dy)*.18);
 const point=f=>{
  const arc=sin(f*PI),flutter=sin(f*TAU*1.5);
  let u=a.x+dx*f,v=a.y+dy*f;
  if(kind==='water'){v+=arc*(12+19*flutter);u-=14*arc}
  else if(kind==='bird'){u+=29*arc*flutter;v-=arc*bend*(.87+.21*flutter)}
  else if(kind==='wind'||kind==='gate'){u+=q.bend*arc*42;v-=arc*23}
  else if(kind==='bell'){u+=arc*18;v-=abs(sin(PI*f*2))*bend*.62}
  else if(kind==='flower'){u+=31*arc*cos(6*f);v-=arc*bend*.72}
  else{u+=arc*(kind==='letter'?25*flutter:10);v-=arc*bend}
  return [u,max(v,ceiling)];
 };
 c.save();
 const tail=ramp(1.17,.69,elapsed);
 for(let j=14;j>=0;j--){
  const f=t-j*.025;if(f<=0)continue;
  const [X,Y]=point(f),k=1-j/15;
  c.globalAlpha=k*tail;
  if(kind==='bird'&&j%3===0){
   place(X,Y+(1-k)*21,1,1,j*.86-elapsed*3);
   shape('M0 7Q-7 -2 2 -7Q6 2 0 7Z','#fff8dc','#71b8ca',.76);c.restore();
  }else if(kind==='flower'){
   oval(X+9*sin(j),Y+13*cos(j),3,6,j%2?'#ff89ae':'#ffe0dc',f*18);
  }else if(kind==='water'||kind==='bell'){
   if(j%4===0){c.beginPath();c.ellipse(X,Y,5+19*(1-k),(kind==='water'?.32:1)*(5+19*(1-k)),0,0,TAU);stroke(q.hue,2.26)}
  }else{
   const [X1,Y1]=point(max(0,f-.026));
   line(X,Y,X1,Y1,q.hue,1.2+2*k);
   if(!(j%3))star(X+8*cos(13*j),Y+12*sin(7*j),2+4*k,'#fff7c9',elapsed*4);
  }
 }
 if(t<1){
  const [X,Y]=point(t);
  c.globalAlpha=ramp(0,.087,elapsed);glow(X,Y,27,q.hue+'ac');
  place(X,Y,1.22,1.22,kind==='letter'?.32*sin(10*t):0);
  flightCharm(kind,elapsed,q.hue);c.restore();
 }else{
  const k=ramp(.82,1.37,elapsed);c.globalAlpha=1-k;
  circle(x,y,12+28*k,null,q.hue,2.8-1.76*k);
  if(kind==='bell')circle(x,y,11+45*k,null,'#ffedbd',1.4);
  for(let i=0;i<7;i++){
   const r=14+45*k,theta=i*TAU/7+k*.37;
   star(x+r*cos(theta),y+r*sin(theta),2+4*(1-k),i%2?q.hue:'#fffbe6',theta);
  }
 }
 c.restore();
}
// When the camera can't see the next stop the same charm lands on
// the edge. An explicit turn cue stays there until it comes into view.
// A marker pulses every frame. Reuse one soft halo instead of asking
// the browser to rasterise another gradient at each fractional radius.
let charmHalo,charmHue;
function glowCharm(x,y,r,hue){
 if(!charmHalo||hue!==charmHue){
  charmHalo??=document.createElement('canvas');
  charmHalo.width=charmHalo.height=144;
  const brush=charmHalo.getContext('2d',{willReadFrequently:true});
  const g=brush.createRadialGradient(72,72,0,72,72,72);
  g.addColorStop(0,hue+'9d');g.addColorStop(1,hue+'00');
  brush.fillStyle=g;brush.fillRect(0,0,144,144);
  charmHue=hue;
 }
 c.drawImage(charmHalo,x-r,y-r,2*r,2*r);
}
function drawFirefly(q,a,e,caption){
 if(q.desk&&!q.parcel&&questRows.hidden){
  const label=q.near?'Talk to '+giverName(g.bay,q.site):q.title;
  if(focusCard.line.textContent!==label)focusCard.line.textContent=label;
 }
 if(!q.show)return;
 const p=q.p,at=world.locate(p),mobile=compactFlight(),d=q.distance;
 const valid=Number.isFinite(at.x+at.y)&&at.depth>.15;
 const rising=p.y-e.y,km=shortDistance(metres(d)),t=quiet?0:q.age;
 if(q.waiting){
  const station=railStops[region.id];
  const arrival=railway.timeAt(station.distance+express.pitch);
  let seconds=Infinity;
  for(const train of runningTrains)seconds=min(seconds,railway.wrap(arrival-serviceClock(train.index),railway.period));
  const text=q.berth?'Express  ·  '+railDuration(platformTime(station,4).delay):'Watch the windows  ·  '+Math.ceil(seconds)+' s';
  if(mobile){
   if(focusCard.line.textContent!==text)focusCard.line.textContent=text;
  }else if(!caption)messageBand('rabbit',text,max(71,h*.139),'story',null,1);
  return;
 }
 const clock=q.kind==='clock'&&d<23&&abs(rising)<6;
 const pad=mobile?30:35,lo=max(mobile?62:80,h*.2),hi=h*.76;
 const vertical=hypot(p.x-e.x,p.s-e.s)<2.7&&abs(rising)>2.6;
 const behind=!vertical&&(!valid||abs(q.angle)>PI*.585);
 const horiz=!vertical&&(behind||at.x<pad||at.x>w-pad);
 const off=vertical||horiz||at.y<lo||at.y>hi;
 const above=vertical?rising>0:at.y<lo;
 let x=vertical?w*.5:behind?(q.side<0?pad:w-pad):clamp(at.x,pad,w-pad);
 let y=vertical?(above?lo:hi):behind?h*.465:clamp(at.y-(off?0:clamp(14+245/max(5,d),23,51)),lo,hi);
 const hue=q.hue,side=x>w*.5?-1:1;
 if(horiz)y=clamp(y,max(h*.345,min(111,h*.45)),h*.537);
 const direction=vertical?(above?0:PI):behind?PI*.5*q.side:off?atan2(at.x-x,y-at.y):0;
 const action=clock?'Circle here':q.title;
 const large=mobile?13:15;
 let nav=horiz?(behind?'Turn back':'Turn '+(side===1?'left':'right')):off?(above?'Climb':'Dive'):abs(rising)>max(2,d*.27)?(rising>0?'Climb':'Dive'):'';
 if(q.kind==='water'&&rising< -1.3&&!horiz)nav='Dive';
 if(clock)nav='';
 const short=mobile&&!q.parcel&&!clock&&(off||caption||d>9&&q.age>3.7)||q.kind==='home'&&caption&&off;
 const text=(short?'':action+'  ·  ')+(nav?nav+'  ':'')+km;
 if(mobile&&!q.parcel){
  const heading=courseTo(p,e);
  const label=action+' · '+heading.name+(action.length<14?' '+km:'');
  if(focusCard.line.textContent!==label)focusCard.line.textContent=label;
 }
 // Let the landscape and the moths take centre stage during a ride.
 // The tracker keeps its objective. Restore the near cue on approach.
 if(g.bay.threadFlight&&d>16)return;
 c.save();c.font='bold '+large+'px system-ui';
 const len=min(c.measureText(text).width+22,mobile?min(w*.53,207):298),r=mobile?13:15;
 const labelX=horiz?x+side*(len*.5+24):clamp(x,len*.5+7,w-7-len*.5);
 const labelY=()=>horiz?y:y+(off&&above?34:-32);
 const showLabel=off||clock||d>6&&(!mobile||!caption||nav);
 // When aimed squarely into a doorway the destination can be directly
 // behind the paper. Lift the tag above the wings but keep the reticle true.
 if(!off){
  const clear=a.y-a.s*.92-22;
  const width=max(a.s+26,showLabel?len/2+a.s:0);
  const lift=ramp(width+26,width,abs(a.x-labelX))*ramp(a.y+a.s+74,a.y+a.s+42,y);
  y=mix(y,max(lo,min(y,clear)),lift);
 }
 if(caption&&labelX-len/2<caption.right+16&&labelX+len/2>caption.left-16){
  const top=min(y-(off?27:18),showLabel?labelY()-15:y);
  const bottom=max(y+21,showLabel?labelY()+15:y);
  if(top<caption.bottom+4&&bottom>caption.top-4)y=min(hi,y+caption.bottom+5-top);
 }
 // The goal can pan behind the Ride action, especially in landscape.
 if(rideDock&&min(x-r,labelX-len/2)<rideDock.right+6&&max(x+r,labelX+len/2)>rideDock.left-6){
  const top=min(y-21,showLabel?labelY()-15:y),bottom=max(y+21,showLabel?labelY()+15:y);
  if(top<rideDock.bottom+5&&bottom>rideDock.top-5){
   const up=y+rideDock.top-6-bottom;
   y=up>=lo-10?up:min(hi,y+rideDock.bottom+6-top);
  }
 }
 // Keep the flight line and the subject visible through the centre.
 const fade=quiet?1:ramp(.23,.63,t);
 const power=fade*(off||d>5||clock?1:ramp(1.2,5,d));
 if(power>.15){
  markFlightTarget(q.site,x,y,off?23:r+2,off?23:r+2);
  if(showLabel)markFlightTarget(q.site,labelX,labelY(),len/2,13);
 }
 if(!off&&at.depth>0){
  if(at.y-y>62){c.globalAlpha=power*.6;line(x,y+22,at.x,at.y-15,hue,1.28)}
  c.globalAlpha=power*(.42+.52*q.bright);
  const rr=clamp(520/d,11,36);
  const radius=rr*(1+.08*sin(t*4));
  if(q.kind==='water'||q.kind==='bell'){
   // Surface skips and sound waves radiate at the true destination.
   const wet=q.kind==='water';
   for(let i=0;i<3;i++){
    const k=(i/3+t*(wet?.73:.92))%1;
    const r=radius*(.62+1.16*k);
    c.globalAlpha=power*(1-k)*.91;
    c.beginPath();c.ellipse(at.x,at.y+(wet?rr*.24:0),r,r*(wet?.31:1),0,0,TAU);
    stroke(i===1?'#fffbd5':hue,2.34-k);
   }
  }else if(q.kind==='flower'||q.kind==='bird'){
   const flower=q.kind==='flower';
   for(let i=0;i<6;i++){
    const a=TAU*i/6+t*(flower?1.3:.71);
    const r=radius*(1+.22*sin(2*a+t));
    const dx=at.x+r*cos(a),dy=at.y+r*sin(a);
    if(flower)oval(dx,dy,3,6,i%2?hue:'#fff6cc',a+.8);
    else{
     place(dx,dy,.74,.74,a*.8);
     shape('M0 8Q-9 -2 3 -9Q6 2 0 8Z','#fffbde','#63c9ee',1.25);c.restore();
    }
   }
  }else if(!q.desk){
   for(let i=0;i<4;i++){
    c.beginPath();const start=i*PI*.5+(clock?1.45:.56)*t;
    c.arc(at.x,at.y,radius,start,start+(clock?1.21:.58));stroke(hue,2.05);
    star(at.x+radius*cos(start),at.y+radius*sin(start),3.2,'#fff7d4',start);
   }
  }
 }
 c.globalAlpha=power;
 glowCharm(x,y,26+q.bright*9,hue);
 circle(x,y,r+1,'#18203bed',hue,1.95);
 const size=(mobile?.78:.913)*(1+.11*q.bright*sin(t*6));
 place(x,y,size,size);flightCharm(q.kind,t,hue);c.restore();
 if(off){
  place(x,y,1,1,direction);
  shape('M-7 -16L0 -25 7 -16 0 -18Z',hue,'#462740',1.46);c.restore();
 }else{
  poly([x-5,y+r,x,y+r+6,x+5,y+r],hue);
 }
 if(showLabel){
  const cy=labelY();
  c.beginPath();c.roundRect(labelX-len/2,cy-13,len,26,13);fill('#141f3aeb');stroke(hue+'cf',1.1);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff5dc';c.fillText(text,labelX,cy+.35,len-14);
 }
 c.restore();
 const ceiling=caption&&y>caption.bottom?min(y,caption.bottom+18):17;
 flyCharm(q,{x:a.x,y:a.y-a.s*.44},x,y,ceiling);
}
