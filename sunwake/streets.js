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
// Even two branches of the same shop get different addresses. The short
// lanes are in lot order, with names drawn from local trades and plants.
const holdingNames=[
 'Teapot Lane|Sea Holly Drive|Larkspur Drive|Kettle Lane|Briar End|Gull Close|Foxglove Lane|Orchard Drive|Primrose Row',
 'Copperleaf Drive|Baker’s Lane|Russet Close|Beech Row|Kettle Bend|Applewood Drive|Hazel Court|Foxglove Hill|Acorn Close|Wren Drive|Swallow Lane',
 'Outfitter’s Row|Snowberry Lane|Pine Close',
 'Kingfisher Drive|Fishmarket Row|Alder End|Sedge Lane|Steam Lane',
 'Spice Lane|Persimmon Row|Plum Close',
 'Velvet Drive|Bookbinder’s Row|Inkcap Close|Fern Hollow|Copper Pot Lane',
 'Honey Hall Drive|Farmshop Lane|Clover End|Finch Close|Teacup Lane|Peach Drive|Dahlia Row|Foxglove Rise|Poppy Close|Wren Hill|Swallow Field|Sorrel End|Linen Row|Basket Lane|Lavender Drive',
 'Moonrise Drive|Stargazer Lane|Violet Row|Comet Close|Kettle Court|Pear Blossom Drive|Iris End|Foxglove Row|Lily Close',
 'Otter Drive|Chandler’s Lane|Minnow Close|Watermint Row|Kettle Wharf|Crabapple Drive|Ivy End|Foxglove Bank|Brook Close',
 'Woolmarket Lane|Lark Close|Dove Row|Cloud Drive|Kettle Rise|Heather End'
].map(s=>s.split('|'));
const crossingNames=[
 'Gullwing|Swallowtail|Beacon','Ember|Russet','Winter','Firefly','Silkworm|Vermilion',
 'Echo','Wild Honey|Sunbeam','Moonbeam','Pearl|Ripple','Cloud|Dovetail'
].map(s=>s.split('|'));
function porchApproach(t,lot){
 const {x,z,d,depth,angle}=lot,reach=d*(depth*.5+1.35);
 const endX=x-reach*cos(angle),endZ=z-reach*sin(angle);
 const fromX=t.ground?streetBend(t,endZ)+d*2.1:d*(quayLine(t,d,endZ)+.86);
 return {endX,endZ,fromX};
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
   const seg={road,a,b,dx,ds,len,at:road.length};
   if(path===road.path){road.segments.push(seg);road.length+=len}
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
 plan.lots.forEach(([x,s,y,,kind,X,S,Y],i)=>{
  const w=kind==='estate'?2.34:1.58;
  add(holdingNames[id][i],'drive',[[X,S,Y,w],[x,s,y,w]]);
 });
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
  capital('Station Parade',-86,84,86,84,4.1);
  capital('Apricot Lane',-47,82,-47,8,4);
  capital('Bell Lane',61,84,61,7,3.5);
  capital('Crown Ward',-61,-10,-61,-66,3);
 }
 for(const t of r.towns){
  const water=!t.ground,y=water?2.02:t.ground+.082;
  function point(x,z,w,h=y){
   const p=townWorld(t,x,z);
   return [p.x,p.s,h,w];
  }
  for(const d of water?[-1,1]:[0]){
   const name=d?(d===t.side?t.landmark+' Quay':t.name.replace(/ Quay$/,'')+' Walk'):t.landmark+' Lane';
   const path=[];
   for(let z=-53;z<=53;z++)path.push(d?
    point(d*quayLine(t,d,z),z,2.41+.55*cos(.39*z+t.phase)):
    point(streetBend(t,z),z,townScale*streetHalf(z)));
   const road=add(name,d?'quay':'town',path);
   for(const lot of t.lots)if(!d||lot.d===d){
    const {fromX,endX,endZ}=porchApproach(t,lot);
    index(road,[point(fromX,endZ,2.13),point(endX,endZ,2.13,y+lot.y*townScale)]);
   }
   if(d)for(const z of [-9,8])index(road,[point(d*4.32,z,2.31),point(d*quayLine(t,d,z),z,2.31)]);
  }
  const stem=t.name.split(' ')[0];
  for(const z of [-25,25]){
   const at=x=>point(x,z,2.66);
   if(!water)add(stem+(z<0?' Garden Walk':' Mews'),'walk',[at(-22),at(22)]);
   else if(z<0){
    const l=-quayLine(t,-1,z)+.53,h=quayLine(t,1,z)-.53;
    const arch=Array.from({length:25},(_,i)=>point(mix(l,h,i/24),z,2.66,2.12+3.86*sin(PI*i/24)));
    add(stem+' Footbridge','walk',[at(-22),...arch,at(22)]).overWater=true;
   }else for(const d of [-1,1])add(stem+(d===t.side?' Ferry Steps':' Landing'),'pier',[at(d*22),at(d*quayLine(t,d,z))]);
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
 return r.streetDirectory={roads,cells};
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
  const u=x-a[0],v=s-a[1],t=clamp((u*dx+v*ds)/(len*len));
  const w=mix(a[3],b[3],t),d2=(u-t*dx)**2+(v-t*ds)**2;
  const held=road===previous;
  if(d2>(w+(held?1.25:.35))**2||y<mix(a[2],b[2],t)-.48)continue;
  // Keep the through street across a junction, but allow a deliberate turn.
  const rank=d2/(w*w)-(held?1.2:0);
  if(rank<score){
   score=rank;best=road;
   if(pin){pin.x=a[0]+dx*t;pin.s=a[1]+ds*t;pin.y=mix(a[2],b[2],t)}
  }
 }
 return best;
}

// One enamel atlas and one batch of timber per active region. Both sides
// of a marker read left to right, including on the return trip.
function streetFurniture(T,sky,r){
 const dir=streetDirectory(r),group=new T.Group(),b=facets(T),used=[];
 const boards=signPainter(T,group,6,Math.ceil(dir.roads.length/6),.75);
 for(const road of dir.roads){
  const {kind,length}=road;
  const quayside=['quay','dock','bridge','station','pier'].includes(kind)||road.overWater;
  const large=kind==='road'||kind==='crown'||kind==='town';
  const w=large?5.55:kind==='dock'?2.46:3.92;
  const dye=quayside?'#16536a':kind==='trail'||kind==='walk'?'#396143':'#10534e';
  const n=length>390?3:length>105?2:1;
  const inset=min(.23,15/length);
  for(let i=0;i<n;i++){
   const f=n===1?(kind==='drive'?.33:.44):mix(inset,1-inset,i/(n-1));
   // Prefer a clear verge near a junction. Try both sides, then step
   // along the route to miss other lanes, steep banks and nearby signs.
   let best=null;
   for(const step of [0,1,-1,2,-2,3,-3]){
    const t=clamp(f+step*min(5/length,.08),.12,.88);
    const p=streetPoint(road,t);
    const deck=quayside||p.deck;
    for(const side of [i%2?-1:1,i%2?1:-1]){
     const offset=side*(p.w+(deck?-.16:.24));
     const x=p.x+p.ds*offset,s=p.s-p.dx*offset;
     const base=deck||kind==='walk'?p.y:localGround(r.id,x,s);
     const crossing=streetBelow(dir,x,s,base+.7);
     const near=used.some(a=>(x-a.x)**2+(s-a.s)**2<54);
     const score=abs(step)*.37+abs(base-p.y)+(crossing&&crossing!==road?8:0)+(near?10:0)+(p.deck?4:0);
     if(!best||score<best.score)best={x,s,base,score,angle:atan2(-p.dx,p.ds)};
    }
    if(best.score<.45)break;
   }
   const {x,s,base,angle}=best;
   used.push(best);
   const h=signHalfHeight(w),y=base+1.67+w*.34;
   const at=u=>[x+cos(angle)*u,y,-s-sin(angle)*u];
   const wood='#4f3034',brass='#efb55e';
   b.drum(x,base-.32,-s,.117,.085,y-base+.32,wood,7);
   b.drum(x,base-.12,-s,.185,.144,.44,'#224449',8);
   b.drum(x,y-h-.16,-s,.14,.14,.16,brass,8);
   b.drum(x,y+h,-s,.154,.044,.22,brass,8);
   for(const d of [-1,1])timber(b,at(0),at(d*(w*.5+.035)),.22,wood,2*h+.07);
   boards.sign(road.name,x,y,-s,w,angle,dye,.123);
  }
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
 const road=streetDirectory(region).roads.find(q=>q.name===active.name);
 if(!road)return;
 c.beginPath();
 for(const [x,s] of road.path)c.lineTo(chartX(x),chartY(s));
 stroke('#114542',13);stroke('#61f9c8',7);
}
// Street labels reserve space alongside the existing place pins. Anchor
// a little leader to the surveyed lane, so tapping the name pins that lane.
function paintStreetNames(v,occupied,free){
 const {roads}=streetDirectory(region);
 c.font='bold 32px Georgia';c.textAlign='center';c.textBaseline='middle';
 const levels={road:1,crown:1,town:1,quay:1,trail:2,bridge:2,station:2,walk:4,pier:4,drive:4,dock:8};
 for(const road of roads){
  if(localScale<levels[road.kind])continue;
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
   const a=namedStreetPin(road,p);
   v.names.push({a,x,y,r,h:25});occupied.push({x,y,r},{x:X,y:Y,r:6});
   break;
  }
 }
}
