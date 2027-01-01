// Sample the actual meshes in their local coordinates. Each little height map
// travels with its island when the sea scrolls in either direction.
function surveyJob(T,root,cell,bankOnly=false){
 const inverse=root.matrixWorld.clone().invert(),m=new T.Matrix4();
 const bounds=new T.Box3(),parts=[];
 root.traverse(obj=>{
  const geo=obj.geometry;
  if(!geo||bankOnly&&!obj.userData.banks||obj.userData.fabric||obj.material.transparent&&!geo.attributes.sizeType)return;
  if(!geo.boundingBox)geo.computeBoundingBox();
  const transform=m.multiplyMatrices(inverse,obj.matrixWorld).clone();
  bounds.union(geo.boundingBox.clone().applyMatrix4(transform));
  const a=geo.attributes;
  if(bankOnly){
   const pos=a.position.array,ix=geo.index?.array;
   for(const [lo,hi] of obj.userData.banks){
    parts.push({t:transform.elements,pos:ix?pos:pos.subarray(lo*3,hi*3),ix:ix?.subarray(lo,hi)});
   }
   return;
  }
  parts.push({t:transform.elements,pos:a.position.array,ix:geo.index?.array,
   size:a.sizeType?.array,uv:a.sizeType&&a.uv.array,masonry:a.masonry?.array});
 });
 if(bankOnly&&!parts.length)return null;
 const x0=bounds.min.x-11,z0=bounds.min.z-11;
 const nx=Math.ceil((bounds.max.x-x0+11)/cell),nz=Math.ceil((bounds.max.z-z0+11)/cell);
 const radius=bankOnly?hypot(max(-bounds.min.x,bounds.max.x),max(-bounds.min.z,bounds.max.z)):0;
 return {parts,x0,z0,nx,nz,cell,bankOnly,radius};
}
// Pure, bounded pieces of work. The worker and the inline fallback run the
// same code, including subdivision around small openings.
function* rasterSurvey({parts,x0,z0,nx,nz,cell,bankOnly}){
 const {abs,min,max,floor}=Math;
 const vec=()=>({x:0,y:0,z:0});
 function mid(v,a,b){
  v.x=a.x+(b.x-a.x)*.5;v.y=a.y+(b.y-a.y)*.5;v.z=a.z+(b.z-a.z)*.5;
 }
 const map=new Float32Array(bankOnly?0:nx*nz);
 // Index shoreline triangles from island stone or explicit banks. No tree,
 // roof or tower can become a phantom hill in the free-flight mesh.
 const shore=new Map();
 function coastFace(a,b,c){
  const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z;
  const det=ux*vz-uz*vx;
  if(abs(det)<1e-6)return;
  const tri=[a.x,a.z,a.y,ux/det,uz/det,vx/det,vz/det,b.y-a.y,c.y-a.y];
  for(let z=floor(min(a.z,b.z,c.z));z<=max(a.z,b.z,c.z);z++)
   for(let x=floor(min(a.x,b.x,c.x));x<=max(a.x,b.x,c.x);x++){
    const key=z*nx+x;
    if(!shore.has(key))shore.set(key,[]);
    shore.get(key).push(tri);
   }
 }
 // Fill a conservative footprint, subdividing long faces (the arches, rigging
 // and distant slopes) so their empty corners remain navigable.
 function stamp(x,z,X,Z,y){
  if(y<.03)return;
  const lo=max(0,floor(x)),hi=min(nx-1,floor(X));
  for(let k=max(0,floor(z)),end=min(nz-1,floor(Z));k<=end;k++){
   for(let i=k*nx+lo,j=k*nx+hi;i<=j;i++)if(map[i]<y)map[i]=y;
  }
 }
 // Siblings share the next recursion level after each call returns.
 const midpoints=Array.from({length:5},()=>[vec(),vec(),vec()]);
 function face(a,b,d,n){
  const x=min(a.x,b.x,d.x),X=max(a.x,b.x,d.x),z=min(a.z,b.z,d.z),Z=max(a.z,b.z,d.z);
  if(n&&(X-x>3||Z-z>3)){
   const [p,q,r]=midpoints[n];mid(p,a,b);mid(q,b,d);mid(r,d,a);
   face(a,p,r,n-1);face(b,q,p,n-1);face(d,r,q,n-1);face(p,q,r,n-1);
  }else stamp(x,z,X,Z,max(a.y,b.y,d.y));
 }
 const A=vec(),B=vec(),C=vec();
 let remaining=3072;
 for(const {pos,ix,t,size,uv,masonry} of parts){
  function point(v,i){
   const j=(ix&&!size?ix[i]:i)*3,x=pos[j],y=pos[j+1],z=pos[j+2];
   v.x=(t[0]*x+t[4]*y+t[8]*z+t[12]-x0)/cell;
   v.y=t[1]*x+t[5]*y+t[9]*z+t[13];
   v.z=(t[2]*x+t[6]*y+t[10]*z+t[14]-z0)/cell;
   return v;
  }
  if(size){
   for(let i=0;i<pos.length/3;i++){
    if(uv[2*i]||uv[2*i+1])continue;
    if(!--remaining){remaining=3072;yield}
    point(A,i);
    const r=size[i*4]*.24/cell;
    stamp(A.x-r,A.z-r,A.x+r,A.z+r,A.y+size[i*4+1]*.42);
   }
  }else for(let i=0,end=ix?ix.length:pos.length/3;i<end;i+=3){
   if(!--remaining){remaining=3072;yield}
   point(A,i);point(B,i+1);point(C,i+2);
   if(!bankOnly)face(A,B,C,4);
   if(bankOnly||masonry?.[ix?ix[i]:i]===3)coastFace(A,B,C);
  }
 }
 if(bankOnly)return {map,shore};
 // Spread each summit into an approach slope. A turning wing can enter
 // this slope from any direction without stepping instantly up a wall.
 const fall=cell*1.61;
 for(const d of [1,-1]){
  for(let z=d>0?1:nz-2;z>0&&z<nz-1;z+=d){
   if(z%48===0)yield;
   for(let x=d>0?1:nx-2;x>0&&x<nx-1;x+=d){
    const i=z*nx+x,j=i-d*nx;
    map[i]=max(map[i],map[i-d]-fall,map[j]-fall,max(map[j+1],map[j-1])-fall*1.414);
   }
  }
 }
 return {map,shore};
}
function readSurvey({x0,z0,nx,nz,cell,bankOnly},{map,shore}){
 // A landmark's origin can be metres above the sea. Missing triangles
 // must contribute nothing, and slopes below the origin still count.
 const empty=bankOnly?-Infinity:0;
 return (x,z,free=false)=>{
  const X=(x-x0)/cell,Z=(z-z0)/cell,i=floor(X),j=floor(Z);
  if(free){
   if(i<0||j<0||i>=nx||j>=nz)return empty;
   let h=empty;
   const list=shore.get(j*nx+i);
   if(list)for(const t of list){
    const u=(X-t[0])*t[6]-(Z-t[1])*t[5],v=(Z-t[1])*t[3]-(X-t[0])*t[4];
    if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)h=max(h,t[2]+u*t[7]+v*t[8]);
   }
   return h;
  }
  return i<0||j<0||i>=nx||j>=nz?0:map[j*nx+i];
 };
}

function* surveyBanks(T,groups){
 const banks=[];
 for(const obj of groups){
  obj.updateMatrixWorld(true);
  const job=surveyJob(T,obj,1,true);
  if(!job)continue;
  const sample=readSurvey(job,yield* rasterSurvey(job));
  banks.push({obj,kind:'bank',solid:true,radius:job.radius,sample});
  yield;
 }
 return banks;
}

function reliefMap(T,root,cell){
 const job=surveyJob(T,root,cell),steps=rasterSurvey(job);
 let result;
 do{result=steps.next()}while(!result.done);
 return readSurvey(job,result.value);
}
// Only warm crossings use a worker. Keep all live mesh buffers on this
// thread. A blocked worker or an early arrival simply uses the local path.
function surveyCrew(){
 let worker,url,closed=false;
 const tickets=[];
 function stop(){
  closed=true;worker?.terminate();
  if(url){URL.revokeObjectURL(url);url=null}
 }
 try{
  if(typeof Worker==='undefined')return;
  const source=rasterSurvey.toString()+'\nonmessage=({data:{id,job}})=>{const steps=rasterSurvey(job);let r;do{r=steps.next()}while(!r.done);postMessage({id,result:r.value},[r.value.map.buffer])}';
  url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
  worker=new Worker(url);
  worker.onerror=e=>{e.preventDefault();stop()};
  worker.onmessage=({data})=>{if(!closed)tickets[data.id].result=data.result};
  return {stop,submit(job){
   const ticket={job},id=tickets.push(ticket)-1;
   if(!closed)try{worker.postMessage({id,job})}catch{stop()}
   return ticket;
  }};
 }catch{stop()}
}

function chartSea(T,family){
 const areas=[],solids=[],islands=[],spans=[],springs=[],maps=family.samples||new Map();
 function survey(obj,kind,cell,radius,index){
  const key=kind+'-'+(obj.userData.source??index);
  if(!maps.has(key))maps.set(key,reliefMap(T,obj,cell));
  const a={obj,kind,radius,index,sample:maps.get(key)};
  // Only bank stone belongs in the ground survey. The stone above
  // a natural arch is overhead cover, handled by the passage chart.
  a.solid=kind==='isle'||kind==='falls'||kind==='bridge'&&(!index||index%2===1);
  if(a.solid)solids.push(a);
  areas.push(a);return a;
 }
 family.isles.forEach(({group,R},i)=>{
  const a=survey(group,'isle',.53,15,i);a.size=R;islands.push(a);
 });
 family.crossings.forEach((obj,i)=>spans.push(survey(obj,'bridge',.55,family.bay&&i%2?76:38,i)));
 family.peaks.forEach((obj,i)=>survey(obj,'ridge',1.8,260,i));
 family.falls.forEach((obj,i)=>springs.push(survey(obj,'falls',.65,28,i)));
 family.towns.forEach((obj,i)=>survey(obj,'town',.35,138,i));
 if(family.banks){
  areas.push(...family.banks);
  solids.push(...family.banks);
 }
 let local=[];
 function update(e){
  family.outer?.fleet.survey(e);
  local.length=0;
  for(const a of areas){
   const {position,rotation,scale}=a.obj;
   a.x=position.x;a.s=-position.z;
   a.c=cos(rotation.y);a.sn=sin(rotation.y);a.sign=scale.x;a.length=scale.z;
   if(a.kind==='ridge'){
    if(abs(e.x)<13||e.s<a.s-26||e.s>a.s+140)continue;
   }else if(abs(e.x-a.x)>a.radius+25||abs(e.s-a.s)>a.radius+25)continue;
   local.push(a);
  }
 }
 function floorAt(x,s,under,free=false,survey=false,altitude=Infinity){
  let high=family.outer?max(family.outer.sample(x,s,free),free?0:family.outer.fleet.deck(x,s)):
   family.bay?clearance(family.id,x,s,localGround(family.id,x,s)):0;
  // A quest can lay down its lights beyond the pilot's collision neighbourhood.
  // All island transforms have already been sampled by update().
  for(const a of survey?(free?solids:areas):local){
   if(survey&&(abs(x-a.x)>a.radius+25||abs(s-a.s)>a.radius+25))continue;
   if(free?!a.solid:a.kind==='bank')continue;
   const dx=x-a.x,ds=s-a.s;
   const side=(dx*a.c+ds*a.sn)/a.sign,z=(dx*a.sn-ds*a.c)/a.length;
   if(!free&&under&&a.kind==='bridge'&&abs(side)<8.05)continue;
   // Upper storeys cast a long clearance slope. The actual porches and
   // stalls stop outside this surveyed lane, even for the tallest inn.
   if(a.kind==='town'&&(free||abs(side)<2.85))continue;
   // The rock cap on each postal tunnel is above the arch, not a
   // solid hill down to the tracks. The passage chart owns the vault,
   // side walls and deck. Retain the actual crag surface when flying over.
   if(free&&a.kind==='bridge'&&!a.index&&family.bay&&altitude<express.head+express.vault&&
      abs(z)<express.bore&&abs(side)>express.mouth-.6&&abs(side)<express.postBack+.6)continue;
   const height=a.sample(side,z,free);
   // A raised island's empty survey cells must never lift the flight floor.
   if(height||a.kind!=='isle')high=max(high,height*a.obj.scale.y+a.obj.position.y);
  }
  return high;
 }
 return {update,floorAt,islands,spans,springs,sites:family.sites,contours:family.outer?.contours};
}

// A small flock of folded butterflies rises from the lantern gardens. The
// front and hind wings share a hinge, but each pair beats at its own tempo.
function paperFlock(T,scene){
 const count=16,geo=new T.BufferGeometry(),colors=[],faces=[],shape=[];
 const wing=[[.02,-.4],[.32,-.69],[.92,-.82],[.87,-.16],[.52,.14],[.72,.49],[.36,.65],[.04,.28]];
 for(let i=0;i<count;i++){
  const hue=['#ff9952','#ffd174','#fc7280','#5ce3ed'][i%4];
  for(const side of [-1,1]){
   const start=shape.length;
   const add=(p,col)=>{shape.push([...p,side,i]);colors.push(...new T.Color(col).toArray())};
   add([.026,0],'#9f4963');
   for(let j=0;j<wing.length;j++){
    add(wing[j],[1,2,5].includes(j)?'#fff7ba':hue);
    faces.push(start,start+j+1,start+1+(j+1)%wing.length);
   }
  }
 }
 const pos=new T.BufferAttribute(new Float32Array(shape.length*3),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.setIndex(faces);
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const cloud=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 cloud.frustumCulled=false;scene.add(cloud);
 return e=>{
  cloud.visible=!!e?.flock;
  if(!cloud.visible)return;
  const elapsed=11-e.flock,start=e.garden;
  // Cross the bay in a loose spiral and follow the river downstream.
  // After takeoff the garden and the river are their only landmarks.
  for(let i=0;i<count;i++){
   const t=quiet?0:elapsed,a=i*2.39996+t*.83;
   const meet=ramp(.046*i,2.67+.05*i,elapsed),leave=ramp(2.63,.15,e.flock);
   const flank=(i%2?1:-1)*(1.14+.38*(i%5)+.81*sin(a)+leave*1.7);
   const ahead=4.65*(elapsed-1.53)+1.96*cos(a*.69)+.39*(i%7);
   const to=station(start.s+ahead,flank,e.b);
   const x=mix(start.x+3*cos(a),to.x,meet);
   const y=mix(7.8+2.6*sin(a),4.29+1.26*sin(a*1.3)+leave*3.5,meet)+3.6*sin(PI*meet);
   const z=mix(-start.s+3*sin(a),to.z,meet);
   const r=(.102+.084*(.5+.5*sin(i*6.13)))*ramp(0,.76,e.flock)*ramp(0,.27,elapsed);
   const beat=.38+.83*sin((13+i%6)*t+i*4);
   const d=mix(atan2(to.x-start.x,-to.z-start.s),to.angle,meet)+.56*cos(a),s=sin(d),c=cos(d);
   for(let j=i*18;j<i*18+18;j++){
    const [u,v,side]=shape[j],w=u*side*cos(beat);
    pos.setXYZ(j,x+r*(c*w-s*v),y+r*(sin(beat)*u-.38*v),z+r*(s*w+c*v));
   }
  }
  pos.needsUpdate=true;
 };
}
