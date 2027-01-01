// The same rig serves every World Post employee, from shops to the Express.
// Batch by species and by silhouette detail. Texture and shader are shared.
const furs=[
 ['#cb8340','#ffdfa9'],['#fadfc0','#fff9e8'],['#d65b19','#fff1cf'],['#915a40','#ffc787'],['#b74b20','#ffe3a5'],['#fff1d6','#fff4e2']
];
function wardrobe(n,k){
 const species=n%5,[fur,bib]=furs[species];
 return {species,fur,bib,coat:livery[k]};
}
const postalQueue=[];
let teaVisit=null;
function postalFigure(who,site,p,size,yaw){
 const dress=postalSpecies[who];
 if(!dress)return false;
 const h=2.41*size,fig={x:p.x,s:p.s,y:p.floor,height:h};
 postalQueue.push({fig,dress,yaw});
 talkModels.set(site,fig);return true;
}
// A single itinerary runs from cushion to aisle, down the three treads,
// through the parcels and onto the surveyed path to town. Boarding plays
// it backwards. Distance along the walk drives the feet, not the train.
function passengerWalk(call,j,boarding,t){
 const d=call.side,lane=j===1?1:-1,X=lane*express.pitch*.5;
 const route=call.walks??=new Map();
 const key=j*2+Number(boarding);
 if(!route.has(key)){
  const path=[
   [0,1.45,.466*d],[.48,1.45,.466*d],[.97,1.32,.027*d],[1.79,.359,0],
   [2.09,.058,.129],[2.38,0,.439],[2.95,0,.895],[3.84,0,1.86],
   [4.52,boarding?-.72*lane:.34*lane,boarding?2.42:2.16],
   [5.1,-1.033*lane,2.887],[6.08,-1.99*lane,3.005],
   [6.54,-2.28*lane,3.39],[7.76,-2.28*lane,4.92]
  ];
  let distance=0;
  route.set(key,path.map(([time,x,z],i)=>{
   if(i)distance+=hypot(x-path[i-1][1],z-path[i-1][2]);
   return {time,x:X+x,z,distance};
  }));
 }
 const a=route.get(key),last=a.at(-1);
 t=max(0,t);
 let i=1;
 while(i<a.length-1&&a[i].time<t)i++;
 const lo=a[i-1],hi=a[i];
 // Round the bend onto the platform without sliding feet at every knot.
 const f=clamp((t-lo.time)/(hi.time-lo.time),0,1),u=smooth(f);
 const pos=k=>{
  const v=lo[k],w=hi[k],A=(w-a[max(0,i-2)][k])*.5,B=(a[min(i+1,a.length-1)][k]-v)*.5;
  if(i===1)return v;
  return mix(v,w,u)+f*(1-f)*((1-f)*A-f*B);
 };
 const x=pos('x'),z=pos('z'),distance=mix(lo.distance,hi.distance,f);
 const seat=1-ramp(.03,.49,t);
 let y=1.012;
 for(let k=0;k<4;k++)y-=.177*ramp(.738+.258*k,.962+.258*k,z);
 const p=railFrame(localPositionOnTrack(call),x+(call.offset||0),d*z,y-express.centre);
 const path=call.footpath;
 let walked=max(0,t-last.time)*1.23;
 if(!path||!path.length){
  // The walk is registered with the platform while its bank streams in.
  return {...p,distance,seat,gone:walked>0};
 }
 if(z<4.74)return {...p,distance,seat};
 let prev=p,limit=0;
 for(const q of path){
  if(limit>18)break;
  if(hypot(q.x-p.x,-q.z-p.s)<.32)continue;
  const dx=q.x-prev.x,ds=-q.z-prev.s,len=hypot(dx,ds)||1;
  if(walked<=len){
   const v=walked/len;
   return {x:prev.x+dx*v+.213*lane*ds/len*ramp(.4,1.4,limit+walked),
    s:prev.s+ds*v-.213*lane*dx/len*ramp(.4,1.4,limit+walked),
    y:mix(prev.y,q.y,v),distance:distance+limit+walked,seat,
    opacity:call.town==null?ramp(10.67,9.41,limit+walked):ramp(18,13,limit+walked)};
  }
  limit+=len;walked-=len;prev={x:q.x,s:-q.z,y:q.y};
 }
 return {...prev,gone:true};
}
function localPositionOnTrack(call){
 if(call.trackFrame)return call.trackFrame;
 const p=railway.at(call.distance);
 return call.trackFrame={...localPosition(call,call.id),y:p.y,c:call.c,sn:call.sn,grade:p.grade};
}
function passengerDress(call,j,index,boarding){
 // The person arriving at the next stop is the one who just took a seat.
 const stop=(railCalls.indexOf(call)+Number(boarding))%railCalls.length;
 const seed=13*stop+17*index+7*j;
 return {seed,coat:(seed+stop)%5};
}
function townLife(T,sky,scene,camera){
 const mat=tailor(T,sky),batches=new Map(),tones=livery.map(c=>new T.Color(c).toArray());
 const visible=new T.Frustum(),matrix=new T.Matrix4(),bounds=new T.Sphere();
 sky.residentPaint=mat;
 const stride=24;
 function cast(species,near,courier){
  const geo=fittedAnimal(T,species,near,courier),mesh=new T.Mesh(geo,mat);
  const stream=new T.InstancedInterleavedBuffer(new Float32Array(40*stride),stride,1).setUsage(T.DynamicDrawUsage);
  for(const [i,name] of ['foot','pose','act','pattern','trim','sole'].entries())geo.setAttribute(name,new T.InterleavedBufferAttribute(stream,4,i*4));
  mesh.name='Sunwake • '+['Dormouse','Hare','Fox','Otter','Squirrel','Vellum'][species];
  mesh.frustumCulled=false;scene.add(mesh);
  return {geo,mesh,stream,count:0};
 }
 let e,t,nearCount,total;
 function person(x,s,y,h,yaw,seed,k,motion=0,wave=false,seated=false,species=seed%5,curl=0,courier=false){
  const dx=e.x-x,ds=e.s-s,dist2=dx*dx+ds*ds+(e.y-y)**2;
  if(dist2>walkingRange**2||total>=54||h<.015)return;
  bounds.center.set(x,y+.58*h,-s);bounds.radius=h*.81;
  if(!visible.intersectsSphere(bounds))return;
  const d=sqrt(dist2);
  const near=(species===5?d<17*h:d<11*h)&&nearCount<13;
  const key=2*species+(near?1:0)+(courier?12:0);
  if(!batches.has(key))batches.set(key,cast(species,near,courier));
  const b=batches.get(key);
  if(b.count===40)return;
  if(near)nearCount++;
  total++;
  if(d<52&&species!==5&&!seated&&shadeCount<24){
   ground.setMatrixAt(shadeCount++,footprint.makeScale(h,.001,h).setPosition(x,y+.011,-s));
  }
  const q=b.count++*stride,out=b.stream.array;
  out[q]=x;out[q+1]=y;out[q+2]=-s;out[q+3]=yaw;
  out[q+4]=motion?motion.cycle%1:0;
  // Sorting and greeting are mutually exclusive. Share the gesture channel.
  out[q+5]=wave*ramp(10,4,d)-(motion?.working||0);out[q+6]=motion?motion.weight:0;
  const turn=atan2(dx,-ds)-yaw;
  out[q+7]=-clamp(atan2(sin(turn),cos(turn)),-.53,.53)*ramp(10,3,d);
  out[q+8]=k;out[q+9]=h;out[q+10]=Number(seated);out[q+11]=seed%17;
  const design=facePatterns[species];
  out[q+12]=species;out[q+13]=design[0];out[q+14]=design[5];out[q+15]=design[6];
  out[q+16]=curl;out.set(tones[k],q+17);
  // A standing gesture has no stride. NaN here clips the entire leg mesh.
  out[q+20]=motion?.pitch??0;out[q+21]=motion?.grade??0;
  out[q+22]=ramp(walkingRange,walkingRange-35,d)*(motion?.opacity??1);out[q+23]=motion?.pivot||0;
  return true;
 }
 // Cache the distances, not the poses. A flyby at speed sees the same
 // neighbourhood as a pilot stopping to watch it for a minute.
 const routes=new WeakMap(),duties=new WeakMap();
 function onDuty(address,seed,h,stops){
  let rounds=duties.get(address);
  if(!rounds)duties.set(address,rounds=new Map());
  if(!rounds.has(seed))rounds.set(seed,workRounds(seed,h,stops()));
  return rounds.get(seed)(railClock);
 }
 function attendant(site,staff){
  if(staff.id===vellumPost)return;
  const f=staff.figure,dialog=g.bay.talking?.a===site;
  const q=dialog?null:staff.rounds(railClock);
  if(q){f.x=q.x;f.s=q.s;f.y=q.y}
  // The interaction stays bound to the doorway. The portrait, pointer
  // and feet all use the exact position at which the keeper stopped.
  const face=-speakerBearing(f,e);
  const hello=dialog?1:q.settled*ramp(5.4,3.5,hypot(e.x-f.x,e.s-f.s,e.y-f.y-f.height*.7));
  const yaw=dialog?face:q.yaw+hello*atan2(sin(face-q.yaw),cos(face-q.yaw));
  if(q)q.working*=1-hello;
  if(person(f.x,f.s,f.y,f.height,yaw,staff.seed,staff.trade,q,hello))talkModels.set(site,f);
 }
 function walkers(){
  if(!routes.has(region))routes.set(region,neighbourhood(region));
  for(const {centre,seed,h,coat,pose} of routes.get(region)){
   if(abs(e.x-centre.x)>walkingRange+28||abs(e.s-centre.s)>walkingRange+28)continue;
   const q=pose(t);
   person(q.x,q.s,q.y,h,q.yaw,seed,coat,quiet?0:q,seed%3===0);
  }
  for(const [i,[x,s,y,a,kind]] of postRoads[region.id].lots.entries()){
   if(kind!=='estate'||abs(e.x-x)>walkingRange+16||abs(e.s-s)>walkingRange+16)continue;
   const seed=191+i*53+region.id*137;
   const gardener=onDuty(postRoads[region.id].lots[i],seed,2.48,()=>[-1,0,1].map(k=>{
    const u=-4.1+1.54*k,w=10.3-.31*k*k;
    const X=x+u*cos(a)+w*sin(a),S=s+u*sin(a)-w*cos(a);
    return {x:X,s:S,y:localGround(region.id,X,S)+.008,yaw:a+k*.74,work:k<0};
   }));
   person(gardener.x,gardener.s,gardener.y,2.48,gardener.yaw,seed,i%4,gardener,gardener.settled*(1-gardener.working));
  }
  const inn=region.hollows[1];
  if(inn?.style==='inn'&&hypot(e.x-inn.x,e.s-inn.s)<walkingRange+22){
   const place=(x,z,y,yaw)=>({x:inn.x+x*inn.cs-z*inn.sn,s:inn.s-x*inn.sn-z*inn.cs,y:inn.base+y,yaw:yaw-inn.angle});
   const host=onDuty(inn,210,2.47,()=>[-1,0,1].map(k=>({
    x:inn.x+7.17*inn.cs-1.58*k*inn.sn,s:inn.s-7.17*inn.sn-1.58*k*inn.cs,
    y:inn.base+.73,yaw:(k<0?PI/2:-PI/2)-inn.angle,work:!!k})));
   person(host.x,host.s,host.y,2.47,host.yaw,210,0,host,host.settled*(1-host.working));
   // The tea room has two low stools and the upstairs guests have
   // separate galleries. Give each a reason to pause by a window.
   for(const d of [-1,1]){
    const h=d>0?1.88:2.04,seed=d>0?211:212;
    const tea=place(-5.64,d>0?.28:-1.82,1.38-.267*h,d>0?0:PI);
    person(tea.x,tea.s,tea.y,h,tea.yaw,seed,seed-210,0,false,true);
    const key=d>0?218:219,height=d>0?2.14:2.02;
    const guest=onDuty(inn,key,height,()=>[-1,0,1].map(k=>place(15*d+k*2.37,9.83+1.36*d,6.29,.38*k)));
    person(guest.x,guest.s,guest.y,height,guest.yaw,key,(key-210)%4,guest,guest.settled);
   }
  }
 }
 function commute(){
  const seated=(a,seed,k)=>{
   const q=railFrame(a,1.45,.466,1.012-express.centre);
   person(q.x,q.s,q.y,.91,atan2(a.sn,a.c),seed,k,0,false,true);
  };
  for(const call of railCalls){
   if(call.id!==region.id)continue;
   const base=localPosition(call);
   if(hypot(base.x-e.x,base.s-e.s)>walkingRange+24)continue;
   const platform=localPositionOnTrack(call),d=call.side,yaw=atan2(d*call.sn,d*call.c);
   const staff=onDuty(call,117+railCalls.indexOf(call),1.23,()=>[-3.5,-2.68,-1.17].map((x,i)=>({
    ...railFrame(platform,(call.offset||0)+x*d,(i===2?2.91:2.55)*d,.307-express.centre),
    yaw:yaw+(i===2?PI:0),work:i===2})));
   person(staff.x,staff.s,staff.y,1.23,staff.yaw,65,0,staff,staff.settled*(1-staff.working));
   const {delay,index}=platformTime(call);
   for(const j of [1,2])for(const boarding of [false,true]){
    const service=boarding||delay<=0?index:railway.wrap(index+1,railway.count);
    const age=boarding||delay<=0?-delay:railway.interval-delay;
    const stagger=(j-1)*.263;
    // Let arriving travellers clear the stairs before the queue moves.
    const tick=boarding?(age<0?4.52+max(0,delay-2-stagger):min(4.52,call.hold-age-.87+stagger)):age-.62-stagger;
    if(tick>25)continue;
    const q=passengerWalk(call,j,boarding,tick);
    if(q.gone)continue;
    const sign=boarding?-1:1;
    const a=passengerWalk(call,j,boarding,tick-.12*sign),b=passengerWalk(call,j,boarding,tick+.12*sign);
    const walk=atan2(b.x-a.x,a.s-b.s),sit=atan2(call.sn,call.c);
    const wait=boarding&&abs(tick-4.52)<1e-6;
    const turn=ramp(.29,.76,tick);
    const angle=wait?yaw:sit+atan2(sin(walk-sit),cos(walk-sit))*turn;
    const stride=.56,weight=wait?0:ramp(.39,.8,tick);
    const motion={cycle:.25+sign*q.distance/stride,pitch:stride/.91,grade:0,weight,opacity:q.opacity};
    const {seed,coat}=passengerDress(call,j,service,boarding);
    person(q.x,q.s,q.y,.91,angle,seed,coat,motion,wait,q.seat);
   }
  }
  const point=surveyPosition(e);
  for(const train of trainsNear(point.x,point.s,54)){
   const {index}=train,{station}=rideTime(index);
   const first=coachPose(index,1),last=coachPose(index,2),cab=coachPose(index,0);
   for(const a of [first,last]){
    if(!a.stop){
     const {seed,coat}=passengerDress(station,a.j,index,false);
     seated(a,seed,coat);
    }
   }
   // A driver at the gauges, and a through passenger by the rear window.
   let q=railFrame(cab,-1.223,.435,cabDeck-express.centre);
   person(q.x,q.s,q.y,.966,atan2(cab.sn,cab.c)+PI/2,71,4,
    {cycle:0,pitch:0,weight:0,grade:Math.tan(cab.grade),working:.7});
   q=railFrame(last,-1.46,-.46,-.832);
   person(q.x,q.s,q.y,.852,atan2(last.sn,last.c)+PI,69,2,0,true,true);
   // The ticket collector crosses both lowered gangway sills on each stop,
   // checking tickets before returning to the rear saloon.
   const age=first.stop?.age??0,remaining=first.stop?.remaining??0;
   const progress=ramp(.91,4.06,age)*ramp(.91,4.06,remaining);
   const x=mix(1.084,express.pitch-1.033,progress),a=x>express.pitch*.5?first:last;
   q=railFrame(a,a===first?x-express.pitch:x,.028,1.01-express.centre);
   const turn=first.stop?ramp(-.52,.52,age-remaining)*ramp(.14,1.09,remaining):0;
   const gait={cycle:(x-1.084)/.61,pitch:.61,weight:ramp(0,.09,progress)*ramp(1,.91,progress),grade:0};
   person(q.x,q.s,q.y,.966,atan2(a.sn,a.c)+PI*(.5+turn),66,4,gait,progress>.99);
  }
 }
 // Soft contact beneath standing or walking residents only. One batch.
 const footprint=new T.Matrix4();
 const ground=new T.InstancedMesh(new T.PlaneGeometry(.62,.39).rotateX(-PI/2),
  new T.ShaderMaterial({depthWrite:false,transparent:true,
   vertexShader:`varying vec2 st;void main(){
    st=uv-.5;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
   }`,fragmentShader:`varying vec2 st;void main(){
    gl_FragColor=vec4(.088,.034,.128,.49*(1.-smoothstep(.07,.49,length(st))));
   }`}),24);
 ground.frustumCulled=false;ground.name='Footfalls';scene.add(ground);
 let shadeCount=0;
 const eye=new T.Vector3(),sill=new T.Vector3(),root=new T.Vector3(),axis=new T.Vector3();
 // A curling pair of backlit wisps on the nearest cup. The light motes
 // and steam rise from the rim even as the coach runs round a bend.
 const vapor=new T.Mesh(new T.PlaneGeometry(.285,.318),new T.ShaderMaterial({
  uniforms:{clock:sky.U.clock,salute:sky.U.salute},transparent:true,depthWrite:false,
  blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:`
  varying vec2 st;
  void main(){
   st=uv;
   vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
   p.xy+=position.xy+vec2(0.,.159);
   gl_Position=projectionMatrix*p;
  }`,fragmentShader:`
  uniform float clock,salute;
  varying vec2 st;
  void main(){
   float x=st.x-.5,h=st.y,t=clock*1.87,a=0.;
   for(int j=0;j<3;j++){
    float k=float(j),u=x+.086*(1.-k)+.087*h*sin(h*9.-t+k*2.)+.12*h*h;
    u+=.021*sin(14.*h+1.7*k-t*1.34);
    float width=.028+.09*h;
    a+=exp(-u*u/(width*width))*(.071+.056*sin(13.*h-t+k));
   }
   float steam=a*smoothstep(0.,.13,h)*(1.-smoothstep(.19,.92,h));
   float light=0.;
   for(int i=0;i<7;i++){
    float k=float(i),v=fract(k*.382+clock*.416);
    vec2 p=st-vec2(.5+.213*sin(k*33.4+v*3.),v);
    float r=1./(1.+9881.*dot(p,p));
    light+=r*r*sin(3.14*v);
   }
   gl_FragColor=vec4(1.,.8,.491,steam+light*(salute+.113));
  }`
 }));
 vapor.name='Bergamot';vapor.frustumCulled=false;scene.add(vapor);
 function serve(unit){
  const mx=unit.matrixWorld;
  sill.set(-1.45,1.88,.81).applyMatrix4(mx);
  if(sill.distanceToSquared(eye)>62**2)return;
  const bow=teaVisit?0:ramp(1.29,.48,sill.distanceTo(eye));
  root.set(-1.54,1.024,.363).applyMatrix4(mx);
  axis.set(.2588,0,.9659).transformDirection(mx);
  const yaw=atan2(axis.x,axis.z);
  const scale=unit.scale.x;
  if(!person(root.x,-root.z,root.y,.993*scale,yaw,5,5,0,false,false,5,bow))return;
  const post=g.bay?.byId?.[vellumPost];
  if(post)talkModels.set(post,post.shop.figure);
  if(unit.userData.service.visible&&!quiet&&sill.distanceToSquared(eye)<(6.5*scale)**2){
   const lift=(.5+.5*sin(sky.U.clock.value*1.83))*.31+sky.U.salute.value*1.65;
   vapor.position.set(-1.254-.195*bow,1.655+.078*lift,.682+.036*lift-.102*bow).applyMatrix4(mx);
   vapor.visible=true;vapor.updateMatrixWorld(true);
  }
 }
 return (lens=camera)=>{
  nearCount=total=shadeCount=0;vapor.visible=false;
  for(const b of batches.values())b.count=0;
  visible.setFromProjectionMatrix(matrix.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));
  t=quiet?0:time;eye.setFromMatrixPosition(lens.matrixWorld);
  e={x:eye.x,y:eye.y,s:-eye.z};
  if(sky.writingDesk)serve(sky.writingDesk);
  if(g.bay){
   e=g.coast;
   const guest=g.bay.ferryGuest;
   if(guest)person(guest.x,-guest.z,guest.y,guest.height,guest.yaw,region.id+1,1,0,true);
   for(const {fig,dress,yaw} of postalQueue){
    person(fig.x,fig.s,fig.y,fig.height,yaw,dress[0],dress[1],0,true,false,dress[0],0,true);
   }
   const desk=g.bay.bellPost;
   if(desk)attendant(desk,desk.post);
   // Reserve the current speaker's instance even on a crowded street.
   const here=shopAt(g.bay,e);
   if(here)attendant(here.site,here);
   for(const a of g.bay.stores){
    if(a===here||abs(e.x-a.p.x)>walkingRange+8||abs(e.s-a.p.s)>walkingRange+8)continue;
    attendant(a.site,a);
   }
   commute();walkers();
  }
  ground.count=shadeCount;ground.visible=shadeCount>0;
  if(shadeCount)ground.instanceMatrix.needsUpdate=true;
  for(const b of batches.values()){
   b.mesh.visible=b.count>0;b.geo.instanceCount=b.count;
   if(b.count){b.stream.updateRange.count=stride*b.count;b.stream.needsUpdate=true}
  }
 };
}
