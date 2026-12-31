// Kept in survey order. Names belong to the road, independently of which
// end the player arrives at, the active quest, and the rendered level of detail.
const postNames=[
 'Plover Post Road|Saltglass Road|Westwind Way|Bellsong Bend|Petrel Road|Pear Tree Cut|Wren Post Walk|Shell Path|Fig Tree Trail|Highwater Steps|Tern Hollow|Driftwood Path',
 'Copperleaf Road|Saffron Rise|Cider Mill Way|Foxfire Trail|Ember Walk|Maple Stair|Chestnut Path',
 'Frostbell Road|Puffin Pass|Snowglass Way|Hoarfrost Trail|Snowdrop Walk',
 'Reed Boat Road|Mirror Road|Inkflower Way|Kingfisher Bend|Glowfly Trail|Marshlight Walk',
 'Starling Road|Red Basket Way|Silk Road|Kite String Walk|Tea Leaf Trail|Sparrow Path|Ribbon Rise',
 'Velvet Road|Glowcap Way|Amethyst Pass|Mothlight Walk|Echo Path',
 'Marigold Road|Honeycomb Way|Amber Road|Sunflower Rise|Rainmaker Road|Pollen Path|Orchard Walk|Cornsilk Trail|Buttercup Hill',
 'Meridian Road|Moonglass Way|Silverleaf Rise|Little Dipper Walk|Starlight Trail|Moonrise Approach',
 'Glass River Road|Bellmouth Way|Pearl Road|Otter Crossing|Watercress Walk|Heron Path|Seafoam Trail|Pebble Steps',
 'Azure Road|Skygate Rise|Dove Road|Feather Trail|Updraft Walk|Skylark Path|Cloudbreak Way'
].map(s=>s.split('|'));
const crossingNames=[
 'Gullwing|Swallowtail|Beacon','Ember|Russet','Winter','Firefly','Silkworm|Vermilion',
 'Echo','Wild Honey|Sunbeam','Moonbeam','Pearl|Ripple','Cloud|Dovetail'
].map(s=>s.split('|'));
// Survey once, in town space. The chart, paving, planting and terrain
// share the same route from the inside of the curb to the porch boards.
function layPorches(t){
 const plots=t.lots.map(l=>({l,c:cos(l.angle),s:sin(l.angle)}));
 const water=!t.ground;
 function reserve(p){
  // Four-unit rows with a six-unit margin for the terrain blend.
  for(let j=floor((p.z-6+64)/4);j<=floor((p.z+6+64)/4);j++)(t.verges[j]??=[]).push(p);
 }
 function setTangents(path,dx,dz){
  for(let i=0;i<path.length-1;i++){
   const p=path[i],a=path[i-1]||p,b=path[i+1];
   const len=hypot(b.x-a.x,b.z-a.z);
   p.dx=(b.x-a.x)/len;p.dz=(b.z-a.z)/len;
  }
  path.at(-1).dx=dx;path.at(-1).dz=dz;
 }
 function clearanceCost(l,x,z){
  let cost=l.d===t.side?max(0,5.35-hypot(x-10.7*l.d,z))**2*24:0;
  if(!l.garden)cost+=max(0,2.62-abs(abs(z)-25))**2;
  for(const {l:b,c,s} of plots){
   if(l===b||l.d!==b.d||abs(z-b.z)>14)continue;
   if(b.path)for(const p of b.path){
    const dist=(p.x-x)**2+(p.z-z)**2;
    if(dist<5.76)cost+=(5.76-dist)*1.5;
   }
   if(abs(x-b.x)>8)continue;
   const dx=x-b.x,dz=z-b.z;
   const gap=max(abs(dx*c+dz*s)-b.depth*.5,abs(dz*c-dx*s)-b.width*.5);
   cost+=max(0,2.02-gap)**2*28;
  }
  return cost;
 }
 t.verges=[];
 for(const {l,c,s} of plots.sort((a,b)=>abs(a.l.x)-abs(b.l.x))){
  const {d,depth}=l,reach=d*(depth*.5+(t.ground?.5:1.35));
  const x=l.x-reach*c,z=l.z-reach*s;
  // Many canal porches already extend onto the quay. Drawing a pier
  // backwards from one of these puts its posts in the public way.
  const edge=v=>water?d*(quayLine(t,d,v)+.58):streetBend(t,v)+d*(streetHalf(v)-.79);
  const gap=d*(x-edge(z));
  if(water&&gap<.63){
   l.path=[{x,z,run:0}];
   reserve(l.path[0]);
   continue;
  }
  const span=max(1,gap);
  const aim=z-d*s*min(3.4,span*.56);
  let best=Infinity;
  // Try the natural approach first. Slide the mouth along the street
  // when another shop or the monument occupies the direct line.
  for(let k=0;k<=(l.garden?0:16);k++){
   const shift=Math.ceil(k/2)*.85*(k%2?1:-1);
   if(shift*shift*.035>=best)break;
   const v=l.garden?Math.sign(z)*24.2:clamp(aim+shift,-52,52);
   const u=l.garden?x-d*c*2:edge(v);
   const len=hypot(x-u,z-v),arm=min(4,len*.39),n=max(4,Math.ceil(len/(l.y?.64:1.2)));
   const bend=.09*arm*sin(t.phase+l.z);
   // The bow vanishes with zero slope at both ends of the cubic, so
   // even a long detour meets the boards squarely.
   for(let m=0;m<=(len>8?10:0);m++){
    const bow=Math.ceil(m/2)*.81*(m%2?1:-1);
    let cost=shift*shift*.035+bow*bow*.14;
    if(cost>=best)break;
    const path=[];
    for(let i=0;i<=n;i++){
     const f=i/n,g=1-f;
     const X=mix(u,x,smooth(f))+3*f*g*arm*d*((l.garden?c:1)*g-c*f);
     const Z=mix(v,z,smooth(f))+3*f*g*(l.garden?s*arm*d*(g-f):bend*g-s*arm*d*f)+16*f*f*g*g*bow;
     cost+=clearanceCost(l,X,Z);
     if(cost>=best)break;
     const last=path[i-1],run=last?last.run+hypot(X-last.x,Z-last.z):0;
     path.push({x:X,z:Z,run});
    }
    if(cost>=best)continue;
    // Penalise tight hairpins near the waterfront monuments. Both
    // edges must advance, even on the short inside of a turn.
    if(water){
     setTangents(path,d*c,d*s);
     for(let i=1;i<path.length;i++){
      const a=path[i-1],p=path[i],x=p.x-a.x,z=p.z-a.z;
      const turn=abs(a.dx*p.dz-a.dz*p.dx);
      const inner=min(x*a.dx+z*a.dz,x*p.dx+z*p.dz)-.935*turn;
      cost+=max(.09-inner,0)**2*12000+turn*turn*2;
     }
    }
    if(cost<best){best=cost;l.path=path}
   }
  }
  if(!water)setTangents(l.path,d*c,d*s);
  for(const p of l.path)reserve(p);
 }
}
function porchDistance(t,x,z){
 let dist=36;
 const row=t.verges[floor((z+64)/4)];
 if(row)for(const p of row)dist=min(dist,(p.x-x)**2+(p.z-z)**2);
 return min(sqrt(dist),max(abs(x)-22,abs(abs(z)-25)));
}
function streetDirectory(r){
 if(r.streetDirectory)return r.streetDirectory;
 const {id}=r,plan=postRoads[id],roads=[],cells=new Map();
 // Same [east,north,elevation,half width] samples as scanLanes. Index
 // detached pieces (porch steps, finger piers) under their parent street.
 function index(road,path){
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],dx=b[0]-a[0],ds=b[1]-a[1],len=hypot(dx,ds);
   if(len<.01)continue;
   const seg={road,a,b,dx,ds,len,at:null};
   if(path===road?.path){seg.at=road.length;road.segments.push(seg);road.length+=len}
   const pad=max(a[3],b[3])+1.5;
   for(let x=floor((min(a[0],b[0])-pad)/24);x<=floor((max(a[0],b[0])+pad)/24);x++)
    for(let s=floor((min(a[1],b[1])-pad)/24);s<=floor((max(a[1],b[1])+pad)/24);s++){
     const key=x+1024*s;
     if(!cells.has(key))cells.set(key,[]);
     cells.get(key).push(seg);
    }
  }
 }
 function add(name,kind,path){
  const road={name,kind,path,length:0,segments:[]};
  index(road,path);
  if(road.length)roads.push(road);
  return road;
 }
 plan.paths.forEach((path,i)=>add(postNames[id][i],path.trail?'trail':'road',path));
 // Private approaches reserve clearance, but have no public street address.
 for(const [x,s,y,,kind,X,S,Y] of plan.lots){
  const w=kind==='estate'?2.34:1.58;
  index(null,[[X,S,Y,w],[x,s,y,w]]);
 }
 if(!id){
  const [X,S]=wonderSurvey[0][0];
  function capital(name,x,z,u,v,w){
   const n=Math.ceil(hypot(x-u,z-v)/3);
   add(name,'crown',Array.from({length:n+1},(_,i)=>{
    const a=mix(x,u,i/n),b=mix(z,v,i/n);
    return [X+a,S-b,castleHill(a,b),w];
   }));
  }
  capital('Royal Road',0,115,0,-34,8.35);
  const {cross,lane,market,bells,parade,street}=crownPlan;
  capital('Station Parade',-86,parade,86,parade,4.1);
  for(const d of [-1,1])capital(street(d),d*lane,parade,d*lane,8,3.35);
  capital('Lantern Walk',-77,cross,77,cross,3.3);
  capital('Apricot Lane',market,parade,market,8,3.6);
  capital('Bell Lane',bells,parade,bells,7,3.5);
  capital('Crown Ward',-61,-10,-61,crownPlan.palace,3);
  capital('Palace Walk',-74,crownPlan.palace,74,crownPlan.palace,3.4);
 }
 for(const t of r.towns){
  const water=!t.ground,y=water?2.02:t.ground+.082;
  function point(x,z,w,h=y){
   const p=townWorld(t,x,z);
   return [p.x,p.s,h,w];
  }
  function approach(parent,lot){
   if(lot.path.length===1)return;
   const total=lot.path[lot.path.length-1].run;
   index(parent,lot.path.map(p=>point(p.x,p.z,2.13,y+(lot.y?lot.y*townScale*ramp(.14,1,p.run/total):0))));
  }
  for(const d of water?[-1,1]:[0]){
   const name=d?(d===t.side?t.landmark+' Quay':t.name.replace(/ Quay$/,'')+' Walk'):t.landmark+' Lane';
   const path=[];
   for(let z=-53;z<=53;z++)path.push(d?
    point(d*quayLine(t,d,z),z,2.41+.55*cos(.39*z+t.phase)):
    point(streetBend(t,z),z,townScale*streetHalf(z)));
   // Garden walks cross one continuous street. Resolve both ends together
   // so the same through-road name reaches every doorstep and corner post.
   const street=add(name,d?'quay':'town',path);
   for(const lot of t.lots)if(!lot.garden&&(!d||lot.d===d))approach(street,lot);
   if(d)for(const z of [-9,8])index(street,[point(d*4.32,z,2.31),point(d*quayLine(t,d,z),z,2.31)]);
  }
  const stem=t.name.split(' ')[0];
  for(const z of [-25,25]){
   const at=x=>point(x,z,2.66);
   if(!water){
    const walk=add(stem+(z<0?' Garden Walk':' Mews'),'walk',[at(-22),at(22)]);
    for(const lot of t.lots)if(lot.garden&&lot.z*z>0)approach(walk,lot);
   }
   else if(z<0){
    const l=-quayLine(t,-1,z)+.53,h=quayLine(t,1,z)-.53;
    const arch=Array.from({length:25},(_,i)=>point(mix(l,h,i/24),z,2.66,2.12+3.86*sin(PI*i/24)));
    const walk=add(stem+' Footbridge','walk',[at(-22),...arch,at(22)]);
    walk.overWater=true;
    for(const lot of t.lots)if(lot.garden&&lot.z<0)approach(walk,lot);
   }else for(const d of [-1,1]){
    const pier=add(stem+(d===t.side?' Ferry Steps':' Landing'),'pier',[at(d*22),at(d*quayLine(t,d,z))]);
    for(const lot of t.lots)if(lot.garden&&lot.z>0&&lot.d===d)approach(pier,lot);
   }
  }
 }
 for(const call of localCalls(id)){
  const {points}=stationWalk(call);
  add(call.name+' Station Walk','station',points.map(p=>[p.x,-p.z,p.y,1.84]));
 }
 lanternSurvey(r).paths.forEach(([a,b],j)=>{
  const [x,s,angle]=r.spans[j],p=t=>[t.east,t.north,t.y,1.43];
  const path=a.rows.map(p).reverse();
  for(let u=-20;u<=20;u+=2)path.push([x+cos(angle)*u,s-sin(angle)*u,11.1+.0087*u*u,1.43]);
  add(crossingNames[id][j>>1]+' Bridge','bridge',path.concat(b.rows.map(p)));
 });
 r.dockPaths?.forEach(({path,kind},i)=>{
  const place=(id&&r.names[i])||({2:{5:'Snowmelt'},3:{5:'Frog Bell',7:'Lotus'},7:{5:'Crescent'}})[id]?.[i]
   ||({0:'Beacon',1:'Mill',3:'Tern',4:'Wick',5:'Petal',7:'Sloop',9:'Tide',11:'Kestrel',15:'Lantern'})[i];
  add(place+({dock:' Pier',bridge:' Causeway',lookout:' Overlook'})[kind],'dock',path);
 });
 const dir={roads,cells,aliases:new Map()};
 dir.posts=streetPosts(dir,r);
 return r.streetDirectory=dir;
}
function streetPoint(road,f){
 const d=road.length*clamp(f);
 const {a,b,dx,ds,len,at}=road.segments.find(q=>q.at+q.len>=d)||road.segments.at(-1);
 const t=(d-at)/len;
 return {x:mix(a[0],b[0],t),s:mix(a[1],b[1],t),y:mix(a[2],b[2],t),
  w:mix(a[3],b[3],t),dx:dx/len,ds:ds/len,deck:a[5]};
}
function streetBelow(dir,x,s,y,previous,pin){
 const near=dir.cells.get(floor(x/24)+1024*floor(s/24));
 if(!near)return;
 let best,score=Infinity;
 for(const {a,b,dx,ds,len,road} of near){
  if(!road)continue;
  const u=x-a[0],v=s-a[1],t=clamp((u*dx+v*ds)/(len*len));
  const w=mix(a[3],b[3],t),d2=(u-t*dx)**2+(v-t*ds)**2;
  const held=road.name===previous?.name;
  if(d2>(w+(held?1.25:.35))**2||y<mix(a[2],b[2],t)-.48)continue;
  // Keep the through street across a junction, but allow a deliberate turn.
  // Where a trail meets the town street almost tangentially (Skygate),
  // resolve near-identical centreline hits in favour of the town street.
  const rank=d2/(w*w)-(held?1.2:0)-(road.kind==='town'?.001:0);
  if(rank<score){
   score=rank;best=road;
   if(pin){pin.x=a[0]+dx*t;pin.s=a[1]+ds*t;pin.y=mix(a[2],b[2],t)}
  }
 }
 return best;
}

// Resolve the public network once per region. Only real, at-grade choices
// get a post. Porches, driveways and raised walks still block placement.
function streetJunctions({roads,cells,aliases}){
 const land=roads.filter(r=>!r.overWater&&['road','trail','walk','town','crown'].includes(r.kind));
 const nodes=[];
 function meet(a,u,b,v){
  const x=a.a[0]+a.dx*u,s=a.a[1]+a.ds*u,y=mix(a.a[2],a.b[2],u);
  if(abs(y-mix(b.a[2],b.b[2],v))>.65)return;
  let node=nodes.find(p=>(x-p.x)**2+(s-p.s)**2<2.25&&abs(y-p.y)<.65);
  if(!node)nodes.push(node={x,s,y,links:new Map()});
  node.links.set(a.road,a.at+u*a.len);
  node.links.set(b.road,b.at+v*b.len);
 }
 const ground=new Set(land);
 for(const nearby of cells.values()){
  const row=nearby.filter(q=>q.at!==null&&ground.has(q.road)&&!q.a[5]);
  for(let i=0;i<row.length;i++)for(let j=0;j<i;j++){
   const a=row[i],b=row[j];
   if(a.road===b.road)continue;
   const det=a.dx*b.ds-b.dx*a.ds;
   if(abs(det)<.0001)continue;
   const x=b.a[0]-a.a[0],s=b.a[1]-a.a[1];
   const u=(x*b.ds-s*b.dx)/det,v=(x*a.ds-s*a.dx)/det;
   if(u>=0&&u<=1&&v>=0&&v<=1)meet(a,u,b,v);
  }
 }
 // Surveyed trail ends are rounded. The capital's side lanes also stop
 // at the curb, a little short of the other street's centre line.
 for(const road of land)for(const t of [0,1]){
  const a=t?road.segments.at(-1):road.segments[0],[x,s]=t?a.b:a.a;
  if(a.a[5])continue;
  for(const b of cells.get(floor(x/24)+1024*floor(s/24))){
   if(b.at===null||!ground.has(b.road)||road===b.road||b.a[5])continue;
   const dx=x-b.a[0],ds=s-b.a[1],v=clamp((dx*b.dx+ds*b.ds)/(b.len*b.len));
   const snap=road.kind==='crown'&&v>0&&v<1?2.1:.35;
   if(hypot(dx-v*b.dx,ds-v*b.ds)<snap)meet(b,v,a,t);
  }
 }
 const names=new Map(roads.map(road=>[road,road]));
 for(const node of nodes){
  const arms=node.arms=[];
  for(const [road,d] of node.links)for(const side of [-1,1]){
   const run=min(6,side<0?d:road.length-d);
   if(run<1.5)continue;
   const p=streetPoint(road,(d+side*run)/road.length);
   const angle=atan2(p.s-node.s,p.x-node.x);
   arms.push({road,angle,w:p.w,dx:cos(angle),ds:sin(angle)});
  }
  // Two exits make a bend, even when they came from different surveys.
  // Survey order puts the main road ahead of trails and town approaches.
  if(arms.length===2){
   const [a,b]=arms.map(q=>names.get(q.road));
   if(a===b)continue;
   const first=roads.indexOf(a)<roads.indexOf(b)?a:b;
   for(const [part,main] of names)if(main===a||main===b)names.set(part,first);
  }
 }
 for(const [part,main] of names)if(part.name!==main.name){
  // Saved street pins used the individual survey names in earlier versions.
  aliases?.set(part.name,main.name);
  part.name=main.name;
 }
 return nodes.filter(n=>n.arms.length>=3);
}
function streetPosts(dir,r){
 const posts=[],{id}=r;
 const capital=id?[]:crownLots();
 function openSite(x,s){
  if(nearRail(r,x,s,5)||postRoads[id].lots.some(([X,S])=>hypot(x-X,s-S)<12))return false;
  if(!id){
   const [X,S]=wonderSurvey[0][0];
   // Leave room for the market eaves, entrance arch and the dock towers,
   // including the ends of the sign boards on either side of a post.
   const u=x-X,z=S-s;
   if(abs(u-crownPlan.market)<11&&z>6&&z<81)return false;
   if(abs(u-61.5)<16&&abs(z-46)<7)return false;
   if(capital.some(l=>abs(x-X-l.x)<l.w/2+3&&abs(s-S+l.z)<l.depth/2+3))return false;
  }
  for(const t of r.towns){
   const u=((x-t.x)*t.cs-(s-t.s)*t.sn)/townScale,z=(-(x-t.x)*t.sn-(s-t.s)*t.cs)/townScale;
   if(abs(u)>30||abs(z)>62)continue;
   for(const l of t.lots){
    const dx=u-l.x,dz=z-l.z,c=cos(l.angle),n=sin(l.angle);
    if(abs(dx*c+dz*n)<l.depth/2+1.65&&abs(dz*c-dx*n)<l.width/2+1.65)return false;
   }
  }
  return true;
 }
 function clear(x,s,margin){
  for(const {a,b,dx,ds,len,road} of dir.cells.get(floor(x/24)+1024*floor(s/24))||[]){
   const u=x-a[0],v=s-a[1],t=clamp((u*dx+v*ds)/(len*len));
   const gap=road?.kind==='town'||road?.kind==='station'?max(margin,1.2):margin;
   if((u-t*dx)**2+(v-t*ds)**2<(mix(a[3],b[3],t)+gap)**2)return false;
  }
  return true;
 }
 for(const node of streetJunctions(dir)){
  // The capital fork already has a hand-built, illuminated fingerpost.
  if(!id&&hypot(node.x-crownForkSite.x,node.s-crownForkSite.s)<14)continue;
  const arms=node.arms.sort((a,b)=>a.angle-b.angle);
  const plates=[];
  for(const {road,angle} of arms){
   const through=plates.find(p=>p.name===road.name);
   if(through){through.tip=0;continue}
   const path=road.kind==='trail'||road.kind==='walk';
   plates.push({name:road.name,angle,w:clamp(2.3+road.name.length*.107,3.42,4.55),path,tip:.46});
  }
  if(plates.length<2)continue;
  plates.sort((a,b)=>Number(b.path)-Number(a.path));
  // Intersect the two offset verges in each open corner. Check the
  // whole board against the approaches and skip cramped sites entirely.
  let best;
  for(let i=0;i<arms.length;i++){
   const a=arms[i],b=arms[(i+1)%arms.length];
   const cross=a.dx*b.ds-a.ds*b.dx,dot=a.dx*b.dx+a.ds*b.ds;
   if(cross<.52)continue;
   for(const gap of [2.62,3.48]){
    const across=a.w+gap,along=(b.w+gap+across*dot)/cross;
    if(hypot(across,along)>12)continue;
    const x=node.x+a.dx*along-a.ds*across,s=node.s+a.ds*along+a.dx*across;
    if(!clear(x,s,1.45)||posts.some(p=>(x-p.x)**2+(s-p.s)**2<100))continue;
    if(plates.some(({angle,w,tip})=>[-w*.5,w*.5+tip].some(u=>!clear(x+u*cos(angle),s+u*sin(angle),.48))))continue;
    if(!openSite(x,s))continue;
    const base=localGround(id,x,s),slope=abs(base-node.y);
    if(base<.35||slope>1.35)continue;
    const score=slope+abs(dot)*.65+gap*.18;
    if(!best||score<best.score)best={x,s,base,plates,score};
   }
  }
  if(best)posts.push(best);
 }
 return posts;
}

// A single post per decision, with double-sided blades parallel to the
// streets they name. Keep all the timber and enamel in two draw calls.
function streetFurniture(T,sky,r){
 const {posts}=streetDirectory(r),group=new T.Group();
 if(!posts.length)return group;
 const count=posts.reduce((n,p)=>n+p.plates.length,0),b=facets(T);
 const boards=signPainter(T,group,min(6,count),Math.ceil(count/6),.75);
 const wood='#4f3034',brass='#efb55e';
 for(const {x,s,base,plates} of posts){
  let sill=base+2.23;
  b.drum(x,base-.12,-s,.185,.144,.44,'#224449',8);
  for(const {name,angle,w,path,tip} of plates){
   const h=signHalfHeight(w),y=sill+h;
   const c=cos(angle),n=sin(angle),end=w*.5+.035;
   const at=(u,v=0,z=0)=>[x+c*u+n*z,y+v,-s-n*u+c*z];
   b.drum(x,sill-.13,-s,.14,.14,.13,brass,8);
   for(const d of [-1,1])timber(b,at(0),at(d*end),.22,wood,2*h+.07,!tip||d<0);
   // Only point along a branch. A continuous street has two square ends.
   if(tip)for(const d of [-1,1]){
    const z=d*.11,v=d*(h+.035);
    b.tri(at(end,-v,z),at(end+tip,0,z),at(end,v,z),wood);
    b.tri(at(end+.04,-v*.73,z*1.08),at(end+tip*.83,0,z*1.08),at(end+.04,v*.73,z*1.08),brass);
    b.quad(at(end,v,z),at(end+tip,0,z),at(end+tip,0,-z),at(end,v,-z),wood);
   }
   boards.sign(name,x,y,-s,w,angle,path?'#396143':'#10534e',.123);
   sill=y+h+.34;
  }
  const top=sill-.34;
  b.drum(x,base-.32,-s,.106,.077,top-base+.32,wood,7);
  b.drum(x,top,-s,.154,.044,.22,brass,8);
 }
 group.add(b.mesh(sky.rock));boards.finish();
 return group;
}
const streetPlate=$('#streetSign');
function updateStreetSign(v,e,hidden){
 const blocked=hidden||v.trailScene||e.coach||v.trainView;
 const road=blocked?null:streetBelow(streetDirectory(region),e.x,e.s,e.y,v.street);
 if(road)v.streetUntil=e.age+.48;
 else if(!blocked&&e.age<v.streetUntil&&v.street)return;
 v.street=road;
 const name=road&&!shopAt(v,e)?road.name:'';
 if(streetPlate.textContent!==name){
  streetPlate.textContent=name;
  streetPlate.hidden=!name;
 }
}

// Street pins use the usual save format. A point on the road gives Fly
// there a precise destination even if the label was offset for legibility.
function streetPin(x,s){
 const p={},road=streetBelow(streetDirectory(region),x,s,Infinity,null,p);
 return road?namedStreetPin(road,p):waypoint(x,s);
}
function namedStreetPin(road,p){
 const a=waypoint(p.x,p.s);
 a.name=road.name;a.points[0].y=p.y+3;
 a.hint='The green line traces this street. The star marks your chosen spot.';
 return a;
}
function traceStreet(active){
 if(active?.kind!=='waypoint')return;
 const parts=streetDirectory(region).roads.filter(q=>q.name===active.name);
 if(!parts.length)return;
 c.beginPath();
 for(const road of parts)road.path.forEach(([x,s],i)=>c[i?'lineTo':'moveTo'](chartX(x),chartY(s)));
 stroke('#114542',13);stroke('#61f9c8',7);
}
// Street labels reserve space alongside the existing place pins. Anchor
// a little leader to the surveyed lane, so tapping the name pins that lane.
function paintStreetNames(v,occupied,free){
 const {roads}=streetDirectory(region);
 c.font='bold 32px Georgia';c.textAlign='center';c.textBaseline='middle';
 const levels={road:1,crown:1,town:1,quay:1,trail:2,bridge:2,station:2,walk:4,pier:4,dock:8};
 const labelled=new Set();
 for(const road of roads){
  if(localScale<levels[road.kind]||labelled.has(road.name))continue;
  const r=c.measureText(road.name).width/2+18;
  const steps=Math.ceil(road.length*mapScale/92);
  for(let j=0;j<=steps;j++){
   const p=streetPoint(road,.5+(j%2?1:-1)*Math.ceil(j/2)/(steps+1));
   const X=chartX(p.x),Y=chartY(p.s);
   if(X<8||X>992||Y<15||Y>920)continue;
   const x=clamp(X,r+12,988-r);
   if(occupied.some(a=>abs(a.x-X)<a.r+5&&abs(a.y-Y)<(a.h||34)))continue;
   const offset=[-49,49,-85,85].find(d=>Y+d>30&&Y+d<937&&free(x,Y+d,r));
   if(offset===undefined)continue;
   const y=Y+offset;
   line(X,Y,x,y,'#11504b',5);line(X,Y,x,y,'#ffedb9',2);
   circle(X,Y,6,'#fff1be','#104545',3);
   c.beginPath();c.roundRect(x-r,y-23,r*2,46,7);fill('#104642f5');stroke('#fbdb9f',2.5);
   c.fillStyle='#fff5d9';c.fillText(road.name,x,y);
   labelled.add(road.name);
   const a=namedStreetPin(road,p);
   v.names.push({a,x,y,r,h:25});occupied.push({x,y,r},{x:X,y:Y,r:6});
   break;
  }
 }
}
