// A flight is identified by a route and a number. Only the choice of which
// flights to draw depends on the viewer. Coordinates are in channel space,
// with positive s pointing downriver (negative Z in the scene).
// The surface escort line is also the chart and quest target. The rays
// swim directly below it. Each harbour uses its own surveyed open water.
const mantaPools=[[19,10,6.2,10.5],[16,10,12,15],[16,10,11,16],[16,10,8.5,14],[16,10,12,16],
 [16,10,11,15],[21,10,10,13],[1,25,12,16],[16,10,11,16],[21,10,12,16]];
function swimTrack(n,i,b,t){
 const bay=g?.bay||mode==='home',id=bay?region.id:0;
 const [x,s,rx,rs]=mantaPools[id];
 const a=.81+t*rayTurnRate+n*2.14+id*.841-i*.72;
 const drift=i===1?1.3:i===2?-1.4:0;
 const center=bay?x:channel(31+n*164,b).x;
 return {x:center+(rx+drift)*cos(a)+.77*sin(2*a),s:s+n*164+(rs+drift)*sin(a),y:1.04+.115*sin(a*2)};
}
const rayTurnRate=.228;
const flyways={
 gull:{spacing:96,origin:t=>5.72*t+9,count:7},
 crest:{spacing:164,origin:()=>39,count:6},
 ray:{spacing:164,origin:()=>31,count:3}
};
// The same headlands repeat even outside the currently rendered reach.
// Take an updraft above a waterfall or railway before reaching its crest.
function updraft(a,b){
 const h=clamp(.5+.5*(b-a)/7);
 return mix(a,b,h)+7*h*(1-h);
}
function highRoute(x,s,y,b){
 let deck=y;
 if(g?.bay||mode==='home'){
  for(const [a,b,,,drop=1] of bayFalls)deck=updraft(deck,(17*drop+9)*ramp(36,10,hypot(x-a,s-b)));
  for(const t of region.hollows)deck=updraft(deck,(t.style==='inn'?46:t.base+24)*ramp(t.style==='inn'?59:40,t.style==='inn'?24:14,hypot(x-t.x,s-t.s)));
  for(const t of region.towns)deck=updraft(deck,(t.ground+41)*ramp(98,52,hypot(x-t.x,s-t.s)));
  for(const k of [-6,0,6])deck=updraft(deck,localGround(region.id,x,s+k)+7-abs(k)*.54);
  for(const [a,b,angle] of baySpans){
   const along=(x-a)*sin(angle)+(s-b)*cos(angle),side=(x-a)*cos(angle)-(s-b)*sin(angle);
   const height=19+10*ramp(5,16,abs(side));
   deck=updraft(deck,height*ramp(30,7,abs(along))*ramp(42,25,abs(side)));
  }
  for(const site of bayIslands){
   const [a,b,,kind]=site;
   const d=hypot(a-x,b-s);
   if(d<26)deck=updraft(deck,((site.lift||0)+(kind?23:17))*ramp(26,6,d));
  }
  return {x,s,y:deck};
 }
 for(let i=0;i<fallSites.length;i++){
  const {base,side,shore}=fallAnchor(i,b),at=base+493*round((s-base)/493);
  if(abs(at-s)>40)continue;
  const pt=station(at,side*shore,b);
  deck=updraft(deck,26.7*ramp(36,7,hypot(x-pt.x,s+pt.z)));
 }
 for(const start of bridgeSites){
  const base=start+(b%4)*14,at=base+503*round((s-base)/503);
  if(abs(at-s)>45)continue;
  const d=routeLocation(x,s,at,b);
  const ceiling=20+10*ramp(5,17,abs(d.side));
  deck=updraft(deck,ceiling*ramp(36,7,abs(d.along))*ramp(45,25,abs(d.side)));
 }
 return {x,s,y:deck};
}
function flightPoint(kind,n,i,b,t){
 const lane=flyways[kind],base=n*lane.spacing+lane.origin(t);
 const row=Math.ceil(i/2),side=i%2?1:-1;
 const phase=i*2.37+n*3.128+b*.394;
 if(kind==='gull'){
  // The low V threads the open arches. The two arms breathe independently.
  const road=base-row*1.53+.27*sin(t*1.46+phase);
  const across=.62*sin(.098*road+b)+side*row*(1.33+.072*sin(t*.93+i));
  const pt=station(road,across,b);
  const y=4.19+.93*sin(.134*road+.3)+row*.17+.29*sin(t*2.86+phase)+.21*cos(phase);
  if(g?.bay||mode==='home'){
   // Low gulls share the central inlet, then turn west through the arch.
   const entry=clamp(-.309*(road+37),-5,5);
   let x=16.2+across-23*ramp(18,57,road)+9*ramp(87,111,road)
    +(2.8+entry)*ramp(-3,-25,road);
   const crest=(s,w)=>.5+.5*cos(PI*clamp((road-s)/w,-1,1));
   // Long cosine climbs keep individual birds from pitching sharply as
   // they cross overlapping treetops, with a low glide under each bridge.
   let h=y+17*crest(41,25)+17.5*crest(110,31);
   if(region.id||road>119||road< -56)return highRoute(x,road,y,b);
   // On the cover the paper hovers in the inlet. Peel into two files
   // upstream, then climb clear of the nose before folding back into a V.
   // Shape the route itself so flightPose banks through both turns.
   if(mode==='home'&&!teaVisit&&road> -23&&road<35){
    const split=ramp(-23,-6,road)*ramp(32,13,road);
    const flank=i?side:1;
    const span=(flank<0?5.45:4.55)+1.22*row+1.76*ramp(-6,9,road);
    const drift=.23*sin(t*.93+i)+.24*sin(.15*road+.4);
    x=mix(x,bayHome.x-.32+flank*span+drift,split);
    h+=5.6*ramp(-3,15,road)*ramp(35,19,road);
   }
   return {x,s:road,y:max(h,localGround(region.id,x,road)+4)};
  }
  return {x:pt.x,s:-pt.z,y};
 }
 const center=channel(base,b).x;
 if(kind==='crest'){
  // Soar across the headland, bank and come back over the same cove.
  const a=.94+t*.217+n*2.73+b-.09*row,r=27+side*row*1.84;
  return highRoute(center+r*cos(a),base+(18+side*row*1.53)*sin(a),
   17.2+2.5*cos(a*2)+.49*side*row+.31*sin(t*2.6+phase),b);
 }
 return swimTrack(n,i,b,t);
}
function flightPose(kind,n,i,b,t){
 const sample=dt=>flightPoint(kind,n,i,b,t+dt);
 const p=sample(0),a=sample(-.17),z=sample(.17);
 const dx=z.x-a.x,ds=z.s-a.s;
 const turn=atan2(z.x-p.x,z.s-p.s)-atan2(p.x-a.x,p.s-a.s);
 p.heading=atan2(dx,ds);
 p.pitch=atan2(z.y-a.y,hypot(dx,ds));
 p.bank=-clamp(2.5*sin(turn),-.4,.4);
 return p;
}
function nearestFlight(kind,s,t){
 const lane=flyways[kind];
 return round((s-lane.origin(t))/lane.spacing);
}
// Reuse three sets of meshes. At a boundary only the farthest, already
// hidden set is reused. Even wing phases stay with the same flight.
function flyPast(kind,sets,road,b,paint){
 const near=nearestFlight(kind,road,seaTime());
 for(let n=near-1;n<=near+1;n++){
  const set=sets[(n%3+3)%3];
  for(let i=0;i<set.length;i++){
   const rig=set[i],obj=rig.root,p=flightPose(kind,n,i,b,seaTime());
   const range=abs(p.s-road);
   obj.visible=range<127;
   if(kind==='ray'&&(g.bay||mode==='home')){
    const x=g.bay?g.coast.x:bayHome.x;
    obj.visible=n===0&&hypot(p.x-x,p.s-road)<103;
   }
   if(!obj.visible)continue;
   obj.position.set(p.x,p.y,-p.s);
   obj.rotation.set(p.pitch,-p.heading,p.bank,'YXZ');
   paint(rig,i,ramp(127,90,range));
  }
 }
}
// Bake small coloured details into a single indexed surface per animal.
function flightSculpt(T){
 const small=new T.SphereGeometry(1,16,10),large=new T.SphereGeometry(1,32,20),pos=[],colors=[],index=[];
 function dot(x,y,z,X,Y,Z,c,yaw=0){
  const dots=X>.18&&Z>.38?large:small;
  const tint=new T.Color(c),a=dots.attributes.position,start=pos.length/3;
  for(let j=0;j<a.count;j++){
   const dx=X*a.getX(j),dz=Z*a.getZ(j);
   pos.push(x+dx*cos(yaw)+dz*sin(yaw),y+Y*a.getY(j),z+dz*cos(yaw)-dx*sin(yaw));
   colors.push(tint.r,tint.g,tint.b);
  }
  for(const v of dots.index.array)index.push(start+v);
 }
 function finish(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(index);geo.computeVertexNormals();
  return geo;
 }
 return {dot,pos,colors,index,finish};
}
// Small local flocks wheel above each outlying port. Their headings
// are also used by the formation challenge and the chart.
function harbourBird(port,i,t){
 const {x,s}=region.centers[port],k=port*2.4+region.id,side=port%2?1:-1;
 const a=k+side*(.267*t-.14*i),r=22+(i%2?2:-2);
 // Survey the entire circuit, including the pilot's lead through a
 // turn. A high meadow gets one long lift, never a hop at each tree.
 const p=region.centers[port];
 if(p.ceiling==null){
  let top=18;
  for(let j=0;j<40;j++)for(const R of [16,20,24,29]){
   const t=j*TAU/40,dx=sin(t)*R,ds=cos(t)*R;
   top=max(top,localGround(region.id,x+dx,s+ds)+7.4);
  }
  for(const [u,v,,,drop=1] of region.falls)if(abs(hypot(x-u,s-v)-22)<20)top=max(top,16.8*drop+6);
  p.ceiling=min(39,top+.9);
 }
 const lift=max(22.5,p.ceiling),arc=min(4,40-lift);
 return {x:x+sin(a)*r,s:s+cos(a)*r,y:lift+arc*sin(a*2+k)+.36*i,
  heading:a+side*PI*.5,bank:side*.24,pitch:.083*arc*side*cos(a*2+k)};
}
function seabirds(T,scene,U){
 const {dot,pos,colors,index,finish}=flightSculpt(T);
 const cream=0xfff5dd,ink=0x2c2242;
 dot(0,.012,0,.178,.16,.379,cream);
 dot(0,.077,.068,.173,.12,.296,0x96a9ce);
 dot(0,.131,-.245,.182,.18,.174,cream);
 dot(0,.108,-.423,.078,.048,.115,0xff9636);
 for(const d of [-1,1]){
  dot(d*.131,.152,-.346,.038,.049,.041,ink);
  dot(d*.14,.171,-.377,.013,.016,.013,0xffffff);
  dot(d*.164,.098,-.294,.014,.021,.046,0xff928e);
  dot(d*.074,.017,.343,.085,.03,.223,0xe2eaff,d*.25);
  // A cambered leading edge, scalloped primaries and ink-dipped tips.
  const rows=[[.095,.04,-.138,.198],[.363,.162,-.186,.18],[.538,.202,-.178,.156],
   [.69,.19,-.147,.171],[.78,.155,-.093,.145],[.898,.105,-.049,.182],[1.074,.032,.11,.153]];
  const start=pos.length/3;
  const curve=sculpt(T).profile;
  for(let segment=0;segment<=24;segment++){
   const j=segment*.25,[x,y,lo,hi]=curve(rows,segment/24);
   const trailing=hi+.039*ramp(2,4,j)*pow(abs(sin(PI*j)),.67);
   for(let k=0;k<3;k++){
    const col=new T.Color(j>=5?0x39446c:k===2?cream:k===1?0x9db9da:0xfff6e9);
    pos.push(d*x,y+(k===1?.041:0),mix(lo,trailing,k*.5));colors.push(col.r,col.g,col.b);
    const v=start+3*segment+k;
    if(j&&k)index.push(v-4,v-3,v,v,v-1,v-4);
   }
  }
 }
 const geo=finish();
 function rig(_,i){
  const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,vertexColors:true,
   uniforms:{beat:{value:0},stroke:{value:0},fade:{value:1},sunDir:U.sunDir,grain:U.grain,night:U.night},
   vertexShader:`
    uniform float beat,stroke;
    varying vec3 paint,norm,rest,view;
    void main(){
     vec3 p=position;rest=p;
     float w=max(0.,abs(p.x)-.18);
     float k=beat-1.33*w;
     p.y+=w*(.065+stroke*sin(k));p.z+=w*w*stroke*.18*cos(beat);
     vec3 n=normal;
     if(w>0.)n.x-=sign(p.x)*((.065+stroke*(sin(k)-1.33*w*cos(k)))*n.y+.36*w*stroke*cos(beat)*n.z);
     norm=mat3(modelMatrix)*n;
     view=cameraPosition-(modelMatrix*vec4(p,1.)).xyz;
     paint=sqrt(color);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    uniform sampler2D grain;
    uniform float fade,night;
    uniform vec3 sunDir;
    varying vec3 paint,norm,rest,view;
   `+finishGLSL+`
    void main(){
     vec3 n=normalize(norm),v=normalize(view);
     if(dot(n,v)<0.)n=-n;
     vec2 u=vec2(abs(rest.x)+rest.z*.74,rest.z-.5*rest.y);
     float grainy=floss(u*vec2(46.,134.));
     float edge=abs(fract(12.*u.x+.08*grainy)-.5);
     float vein=1.-smoothstep(.017,.069,edge);
     float detail=1.-smoothstep(6.,34.,length(view));
     float wing=smoothstep(.19,.44,abs(rest.x));
     n=raised(n,-view,grainy*.0007+vein*wing*.002,detail);
     float key=smoothstep(-.899,.89,dot(n,normalize(sunDir+vec3(.03,.58,.1))));
     float rim=pow(1.-clamp(dot(v,n),0.,1.),2.421);
     vec3 c=mix(paint,vec3(.249,.423,.701),.33*wing*vein*detail);
     c=mix(c,vec3(.988,.654,.271),.75*wing*(1.-smoothstep(.005,.017,abs(u.x-.728))));
     c*=mix(vec3(.519,.478,.749),vec3(1.09,1.,.964),key);
     c+=.061*grainy*detail+.33*rim*vec3(1.,.786,.469);
     gl_FragColor=vec4(c*mix(vec3(1.),vec3(.667,.732,.901),night),fade);
    }`});
  mat.forceSinglePass=true;
  const root=new T.Mesh(geo,mat);
  root.scale.setScalar(i?.69+.064*sin(6.63*i):.812);
  scene.add(root);return {root,u:mat.uniforms};
 }
 const flock=kind=>Array.from({length:3},()=>Array.from({length:flyways[kind].count},rig));
 const low=flock('gull'),high=flock('crest');
 const portBirds=Array.from({length:8},()=>Array.from({length:4},rig));
 function flap({u},i,fade){
  u.fade.value=fade;
  u.beat.value=time*7.81-i*1.69;
  u.stroke.value=quiet?.075:.12+.58*ramp(-.35,.7,cos(time*1.33+i*.918));
 }
 return (road,b)=>{
  flyPast('gull',low,road,b,flap);
  flyPast('crest',high,road,b,flap);
  portBirds.forEach((group,k)=>group.forEach((rig,i)=>{
   const o=rig.root,e=g.coast;
   o.visible=false;if(!g.bay||!e)return;
   const p=harbourBird(k,i,seaTime()),d=hypot(e.x-p.x,e.s-p.s);
   if(d>78)return;
   o.visible=true;o.position.set(p.x,p.y,-p.s);o.rotation.set(p.pitch,-p.heading,p.bank,'YXZ');
   flap(rig,i,ramp(78,42,d));
  }));
 };
}

// Reward sustained parallel flight, not a momentary crossing of paths.
function wingWatch(e,dt){
 let together=false;e.byWing=false;
 for(const kind of ['gull','crest','ray']){
  const n=nearestFlight(kind,e.s,seaTime());
  if(g.bay&&kind==='ray'&&n!==0)continue;
  for(let i=0;i<flyways[kind].count;i++){
   const p=flightPoint(kind,n,i,e.b,seaTime()),isRay=kind==='ray';
   if(abs(p.y-e.y)>(isRay?3:2.1)||hypot(p.x-e.x,p.s-e.s)>(isRay?7.4:4.6))continue;
   if(hypot(p.x-e.x,p.s-e.s,p.y-e.y)<(isRay?3.5:2))e.byWing=true;
   const dir=flightPose(kind,n,i,e.b,seaTime()).heading;
   if(cos(dir-e.heading)>.82){together=true;break}
  }
  if(together)break;
 }
 if(!together&&g.bay)for(let n=0;n<8&&!together;n++)for(let i=0;i<4;i++){
  const p=harbourBird(n,i,seaTime());
  if(hypot(p.x-e.x,p.s-e.s,p.y-e.y)<1.6)e.byWing=true;
  if(abs(p.y-e.y)<3&&hypot(e.x-p.x,e.s-p.s)<6&&cos(p.heading-e.heading)>.8){together=true;break}
 }
 const last=e.alongside||0;
 e.alongside=clamp(last+(together?dt:-dt*3),0,2);
 if(last<1.45&&e.alongside>=1.45)coastMoment(6);
}

// Follow the ground under the paws, never a spring aimed at the plane.
// Stop at the last foothold when the player leaves a trail or outflies us.
function walkBeside(e,dt,id,key){
 const checks=e.habitatChecks??={},v=g.bay,zone=v.region.id;
 const a=e.course,x=e.x+1.84*cos(a),s=e.s-1.84*sin(a);
 let p=e.pals[key];
 if(!p&&e.age<(checks[key]||0))return;
 const dx=p?x-p.x:0,ds=p?s-p.s:0,d=hypot(dx,ds);
 const step=min(1-exp(-7*dt),dt*9/max(.001,d));
 const X=p?p.x+step*dx:x,S=p?p.s+step*ds:s;
 const h=localGround(zone,X,S);
 const safe=d<7&&h>.15&&e.y>=h-.1&&e.y<h+6&&(!p||abs(h-p.floor)<.06+d*step*.6)&&
  !e.coach&&!shopAt(v,{x:X,s:S,y:h+.48})&&e.chart.floorAt(X,S,true,true)<h+.42;
 if(!p){
  checks[key]=e.age+.32;
  if(!safe)return;
  p=e.pals[key]={id,key,x:X,s:S,heading:a,floor:h,bank:0,pitch:0,level:0,stride:0};
 }
 if(safe){
  p.x=X;p.s=S;p.floor=h;p.stride+=d*step*6;
  const turn=(d>.15?atan2(dx,ds):a)-p.heading;
  p.heading+=atan2(sin(turn),cos(turn))*(1-exp(-7*dt));
 }
 p.level=clamp(p.level+dt*(safe?2.4:-3.2));
 if(!p.level){delete e.pals[key];return}
 p.size=.54*smooth(p.level);p.joy=g.joy;p.glance=-.14;
 p.y=p.floor+footHeight(p.size,p.joy);
 p.pace=safe?clamp(d*step/max(.001,dt)*.42):0;
}
// Friends follow the direction of travel. Turning the camera in place
// must not drag them through the world.
function escortStep(e,dt){
 const speed=e.speed/(g.bay?chartMetres:1);
 const l=g.level,prev=e.previous||e,dx=e.x-prev.x,ds=e.s-prev.s;
 const smooth=(rate)=>1-exp(-dt*rate);
 const travel=hypot(dx,ds)>.0001?atan2(dx,ds):e.course??e.heading;
 const last=e.course??travel;
 e.course=last+atan2(sin(travel-last),cos(travel-last))*smooth(4.1);
 e.previous={x:e.x,s:e.s};
 const sn=sin(e.course),cs=cos(e.course),pals=e.pals??={};
 function follow(id,key,side,high,size,guide=false){
  if(g.bay){side*=.87;size*=.86}
  const phase=side*1.68,beat=time*1.34+phase;
  const flank=side+.24*sin(beat),lead=.27+.94*cos(beat*.78);
  let x=e.x+flank*cs+lead*sn,s=e.s-flank*sn+lead*cs;
  let y=max(.72,e.y+high+.22*sin(time*2.71+phase));
  if(guide&&!e.away){
   // On teaching runs point out the first spark or safe side of a hazard.
   const q=starGuide(),o=nextItem();
   if(q){
    const a=gatePlace(null,q.first),b=gatePlace(null,q.second);
    x=mix(x,mix(a.x,b.x,q.t)+.94*cs,q.fade);
    s=mix(s,-mix(a.z,b.z,q.t)-.94*sn,q.fade);
    y=mix(y,mix(a.y,b.y,q.t)+.96,q.fade);
   }else if(isDodge(o)||isDodge(g.last)){
    const gate=isDodge(o)?o:g.last,aim=station(g.road*depthUnits+1.7,gate.x,e.b);
    const f=ramp(0,.84,g.t-gate.begin)*ramp(.83,0,g.t-gate.at);
    x=mix(x,aim.x,f);s=mix(s,-aim.z,f);y+=2*f;
   }else if(o)y+=clamp((o.alt-g.alt)*2,-.54,.89);
  }
  const p=pals[key]??={id,key,x,y,s,size,vx:sn*speed,vs:cs*speed,vy:0,heading:e.course,bank:0,pitch:0};
  const vx=(x-p.x)*3.65+speed*sn,vs=(s-p.s)*3.65+speed*cs;
  const limit=min(1,(speed+7)/max(.01,hypot(vx,vs)));
  p.vx=mix(p.vx,vx*limit,smooth(7));p.vs=mix(p.vs,vs*limit,smooth(7));
  p.vy=mix(p.vy,clamp((y-p.y)*5,-13,15),smooth(9));
  p.x+=p.vx*dt;p.s+=p.vs*dt;p.y=max(.55,p.y+p.vy*dt);
  const vxDir=atan2(p.vx,p.vs)-p.heading;
  const turn=atan2(sin(vxDir),cos(vxDir));
  p.heading+=turn*smooth(5.3);
  p.bank=mix(p.bank,clamp(-turn,-.48,.48),smooth(4.6));
  p.pitch=mix(p.pitch,clamp(atan2(p.vy,hypot(p.vx,p.vs)),-.59,.59),smooth(6));
  p.joy=g.joy;
  p.glance=-Math.sign(side)*(.37+.21*sin(beat)+1.76*ramp(.43,1,cos(beat*.71))+.65*g.joy);
 }
 for(const key of companionKeys){
  const id=companionId(key);
  if(!id||g.bay?.log.resting?.[key]){
   if(pals[key])delete pals[key];
   continue;
  }
  if(id==='pip'||g.bay&&swimmer(id))swimBeside(e,dt,id,key);
  else if(g.bay&&onFoot(id))walkBeside(e,dt,id,key);
  else if(key==='guide')follow(id,key,1.98,.18,.448,true);
  else if(id==='owl')follow(id,key,-1.98,.41,.356);
  else follow(id,key,-1.24,-.49,.329);
 }

 // A passing visitor picks a heading once at the splash or cloud break.
 // It can be overtaken or left behind, even on a tight U-turn.
 function visitor(id,key,t,span,side,size){
  if(!t){delete pals[key];return}
  const p=pals[key]??={id,key,from:{x:e.x,s:e.s,y:e.y,h:e.course,speed:clamp(speed,3,8)}};
  const a=span-t,start=p.from,f=ramp(0,.96,a)*ramp(0,1.28,t);
  const forward=start.speed*a-.88+.87*sin(a*1.24);
  const flank=side*(1.89+.38*cos(a*1.61)+2.3*(1-f)+(id==='cloud'?1.28:0));
  p.x=start.x+sin(start.h)*forward+cos(start.h)*flank;
  p.s=start.s+cos(start.h)*forward-sin(start.h)*flank;
  if(id==='pip'&&!seaRoom(e.chart,p.x,p.s,1.23)){p.size=0;return}
  p.y=id==='pip'?mix(-.82,.09+.03*sin(2.67*a),f):start.y+1.47+.51*sin(2.4*a)+3*(1-f);
  p.bank=side*.18*sin(1.71*a);p.heading=start.h+.12*cos(1.7*a);
  p.glance=-side*(.43+1.73*ramp(.26,.96,cos(a*1.63-2.6)));
  p.size=size*(id==='pip'?1:f);p.pitch=.14*cos(a*2.67);
  p.joy=.74*f;
 }
 visitor('pip','splash',g.bay||g.friend?0:e.friend,7.7,1,.47);
 visitor('cloud','cloud',l.hero==='cloud'&&g.friend?0:e.cloud,7.25,-1,.45);
}

// The homecoming lights drift up in columns on both shores. Use one draw
// call for the whole procession, including each lantern's little paper cap.
function festivalLights(T,scene){
 const {dot,finish}=flightSculpt(T);
 dot(0,0,0,.148,.221,.148,0xffaf50);
 dot(0,.008,0,.16,.136,.16,0xfff299);
 dot(0,.193,0,.091,.033,.091,0xe56937);
 dot(0,-.193,0,.081,.035,.081,0xad4242);
 const mesh=new T.InstancedMesh(finish(),new T.MeshBasicMaterial({vertexColors:true}),68);
 const move=new T.Object3D();
 mesh.frustumCulled=false;scene.add(mesh);
 return road=>{
  const reunion=g.bay&&reunited(g.bay);
  mesh.visible=mode==='fly'&&(g.id==='home'||!!reunion);
  if(!mesh.visible)return;
  for(let i=0;i<mesh.count;i++){
   if(reunion){
    // An expanding festival around the family. The lanterns continue
    // rising from these moorings even after the player leaves the cove.
    const t=g.bay.reunion===undefined?g.bay.phase:g.coast.age-g.bay.reunion;
    const k=i*2.39996,r=6.3+(i%7)*1.04;
    const point=g.bay.byId.home.points[0];
    const x=point.x+r*sin(k)+.67*sin(time*.56+i),s=point.s+r*cos(k)+.43*cos(time*.48+i);
    const y=(i*8.473+time*(.74+.22*cos(i)))%22;
    const launch=g.bay.reunion===undefined?1:ramp(0,1.8,t-(i%15)*.08);
    move.position.set(x,y,-s);
    move.scale.setScalar((1.01+.25*sin(i*26))*launch*ramp(.4,2.7,y)*ramp(22,17,y)*ramp(76,50,abs(s-road)));
    move.rotation.z=.24*sin(i+time);
    move.updateMatrix();mesh.setMatrixAt(i,move.matrix);
    continue;
   }
   const base=i*2.3,s=base+156.4*round((road-base)/156.4);
   const p=station(s,(i%2===0?1:-1)*(4.1+7.51*(.5+.5*sin(i*1.73)))+sin(time*.57+i),0);
   const y=(i*8.473+time*(.58+.084*cos(i)))%23;
   move.position.set(p.x,y,p.z);
   move.scale.setScalar((1+.27*sin(i*26))*ramp(0,2.4,y)*ramp(23,20,y)*ramp(78,59,abs(s-road)));
   move.rotation.z=.22*sin(i+time);
   move.updateMatrix();mesh.setMatrixAt(i,move.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;
 };
}
