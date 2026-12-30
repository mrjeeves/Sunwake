// Test the shipped road surveys, HUD and map routines without starting a flight.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
function audit(){
 function check(ok,why){if(!ok)throw Error(why)}
 let count=0,privatePaths=0,walks=0,landings=0,piers=0,porches=0,gardens=0,towns=0;
 function checkThroughStreet(t){
  const at=z=>townWorld(t,streetBend(t,z),z);
  const mid=at(0),name=streetPin(mid.x,mid.s).name;
  for(const direction of [1,-1]){
   const v={};
   for(let i=0;i<=424;i++){
    const z=direction*(i/4-53),{x,s}=at(z);
    updateStreetSign(v,{age:i/10,x,s,y:100},false);
    check(v.street?.kind==='town'&&streetPlate.textContent===name,
     t.name+' HUD changed to '+streetPlate.textContent+' at '+z);
    if(direction===1)check(streetPin(x,s).name===name,t.name+' map pin changed at '+z);
   }
  }
  towns++;
 }
 function checkPorch(id,t,lot,mask){
  const tag=t.name+' plot '+t.lots.indexOf(lot),quads=[];
  pavePorch({inlay(...q){quads.push(q)},quad(){},masonry(){}},lot,t.ground,'');
  const up=(a,b,c)=>(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
  const [left,,,right]=quads[0];
  for(const [x,,z] of [left,right]){
   const inside=lot.garden?abs(abs(z)-25)<1.33:abs(x-streetBend(t,z))<streetHalf(z);
   check(inside,'Gap at curb '+tag);
  }
  const [,u,v]=quads.at(-1);
  for(const [x,y,z] of [u,v]){
   const front=lot.d*((lot.x-x)*cos(lot.angle)+(lot.z-z)*sin(lot.angle))-lot.depth/2;
   check(front>0&&front<.63&&abs(t.ground+.08+lot.y-y)<.02,'Gap at porch '+tag);
  }
  check(abs((u[0]+v[0]-2*lot.x)*sin(lot.angle)-(u[2]+v[2]-2*lot.z)*cos(lot.angle))<.001,'Off-centre '+tag);
  for(const [a,b,c,d,,start,,end] of quads){
   check(up(a,b,c)>0&&up(c,d,a)>0,'Inverted paving '+tag);
   check(start<end&&end<=1,'Broken stone courses '+tag);
   const mid=townWorld(t,(b[0]+c[0])/2,(b[2]+c[2])/2);
   check(laneWear(mask,mid.x,-mid.s)>.96,'Missing planting clearance '+tag);
   for(const [x,y,z] of [a,b,c,d]){
    const p=townWorld(t,x,z);
    check(localGround(id,p.x,p.s)<t.ground+townScale*(y-t.ground),'Buried path '+tag);
    check(hypot(x-t.side*10.7,z)>3.72,'Crossed monument '+tag);
    for(const o of t.lots)if(o!==lot&&o.d===lot.d){
     const dx=x-o.x,dz=z-o.z,C=cos(o.angle),S=sin(o.angle);
     check(abs(dx*C+dz*S)>o.depth/2+.63||abs(dz*C-dx*S)>o.width/2+.5,'Crossed another house '+tag);
    }
   }
  }
  porches++;
  if(lot.garden)gardens++;
 }
 const T=window.THREE,rock=new T.MeshBasicMaterial({side:T.DoubleSide});
 const ray=new T.Raycaster();ray.ray.direction.set(0,-1,0);
 function checkBridge(id,path,first,last){
  const group=packBridge(T,{rock,bright:rock},id,path,first,last);
  const [mesh]=group.children;
  for(const k of [first,last]){
   const [x,s,h]=path[k],tag=id+' at '+x+','+s;
   const chart=flightChart(id),key='abutment'+x+'/'+s;
   if(!k||k===path.length-1){
    check(!chart.done.has(key),'Solid fill under pier '+tag);piers++;continue;
   }
   const {dx,ds,run,width}=bridgeLanding(path,k);
   const X=x+dx*run/2,S=s+ds*run/2;
   const slab=chart.cells.get(roomCell(X,S))?.find(p=>p.kind==='floor'&&hypot(p.cx-X,p.cs-S)<.01);
   check(slab&&abs(slab.b-width)<.001,'Missing bank collision '+tag);
   // Check both sides of the last board, not just the centreline.
   // Sample the actual mesh and the same terrain triangles used in flight.
   for(let j=-5;j<=5;j++){
    const r=(width-.45)*j/5;
    for(const u of [-.08,.06,run*.5,run-.01]){
     const a=x+dx*u-ds*r,b=s+ds*u+dx*r;
     ray.ray.origin.set(a,h+2,-b);
     const y=ray.intersectObject(mesh,false)[0]?.point.y;
     const floor=slab.hi+slab.top*(u-run*.5);
     const gap=y-localGround(id,a,b);
     check(abs(y-floor)<.05&&gap>.005,'Break in threshold '+tag+' at '+[u,r,y,floor,gap]);
     if(u>run-.02)check(gap<.14,'Open seam at road '+tag+' gap '+gap);
    }
   }
   landings++;
  }
  for(const m of group.children)m.geometry.dispose();
 }
 for(const r of waters){
  for(const path of postRoads[r.id].paths)for(let i=0;i<path.length-1;i++)if(path[i][5]){
   const start=i;
   while(path[i][5])i++;
   checkBridge(r.id,path,start,i);
  }
  const dir=streetDirectory(r);
  const mask=laneAtlas(window.THREE,r.id),margins=stationMargins(r.id);
  useSea(r.id);
  for(const t of r.towns)if(t.ground){
   checkThroughStreet(t);
   for(const lot of t.lots)checkPorch(r.id,t,lot,mask);
  }
  for(const call of localCalls(r.id)){
   const {points,edges}=stationWalk(call);
   for(const [i,p] of points.entries()){
    check(margins.has(roadKey(p.x,-p.z)),'Missing walk clearance at '+call.name);
    for(const side of [-1.4,0,1.4]){
     const [x,,z]=edges[i](side);
     check(laneWear(mask,x,z)>.85,'Planting on '+call.name+' deck at '+i);
    }
   }
   walks++;
  }
  mask.dispose();
  check(dir.posts.length>0,'No junctions in '+r.name);
  const segments=new Set();
  for(const entries of dir.cells.values())for(const seg of entries)segments.add(seg);
  const drives=[...segments].filter(q=>!q.road);
  check(drives.length===postRoads[r.id].lots.length,'Property access missing in '+r.name);
  privatePaths+=drives.length;
  check(!dir.roads.some(q=>q.kind==='drive'||!q.name),'Unexpected street in '+r.name);
  const nodes=streetJunctions(dir);
  for(const {x,s,base,plates} of dir.posts){
   const names=plates.map(p=>p.name);
   if(!r.id)check(hypot(x-crownForkSite.x,s-crownForkSite.s)>14,'Duplicate sign at the Royal Road fork');
   check(base>.34&&names.length>=2&&new Set(names).size===names.length,'Bad post '+names);
   check(nodes.some(n=>hypot(x-n.x,s-n.s)<=12&&names.every(name=>n.arms.some(a=>a.road.name===name))),
    'No matching junction for '+names);
   for(const {angle,w,tip} of plates)for(let i=0;i<=8;i++){
    const d=mix(-w/2,w/2+tip,i/8),X=x+cos(angle)*d,S=s+sin(angle)*d;
    for(const {a,b,dx,ds,len,road} of segments){
     const u=X-a[0],v=S-a[1],t=clamp((u*dx+v*ds)/(len*len));
     check(hypot(u-t*dx,v-t*ds)>mix(a[3],b[3],t)+.3,
      names+' extends into '+(road?.name||'private access'));
    }
   }
   count++;
  }
 }
 // A crossing at different heights and the middle of a deck are not choices.
 function crossing(y,deck){
  const roads=['North','East'].map((name,i)=>{
   const road={name,kind:'road',length:16},a=i?[3,11,y,2,0,deck]:[11,3,1,2],b=i?[19,11,y,2]:[11,19,1,2];
   road.segments=[{road,a,b,dx:b[0]-a[0],ds:b[1]-a[1],len:16,at:0}];
   return road;
  });
  return streetJunctions({roads,cells:new Map([[0,roads.flatMap(r=>r.segments)]])}).length;
 }
 check(crossing(1,0)===1&&!crossing(6,0)&&!crossing(1,1),'Crossing height or deck ignored');
 for(const [id,first,second] of [[3,3,4],[7,1,3]]){
  const {roads}=streetDirectory(waters[id]);
  check(roads[first].name===roads[second].name,'Street name changed at a bend');
 }
 useSea(6);
 const dir=streetDirectory(region);
 const signs=dir.posts.filter(p=>hypot(p.x-110.1,p.s-351)<12);
 check(signs.length===1,'Expected one Marigold corner post');
 const [hill,through]=signs[0].plates;
 check(hill.name==='Buttercup Hill'&&hill.tip&&cos(hill.angle)<-.9&&through.name==='Marigold Road'&&!through.tip,
  'Branch must point west while through street runs both ways');
 const v={names:[]};
 let age=0;
 for(const [x,s,name] of [[110,335,'Marigold Road'],[110,351,'Marigold Road'],[110,355,'Marigold Road'],
    [110,351,'Marigold Road'],[96,353,'Buttercup Hill'],[116,384,'']]){
  updateStreetSign(v,{age:++age,x,s,y:40},false);
  check(streetPlate.textContent===name,'HUD at '+x+','+s+' shows '+streetPlate.textContent);
 }
 check(streetPin(116,384).name!=='Basket Lane','Driveway pinned as a street');
 const honeycomb=region.towns.find(t=>t.name==='Honeycomb');
 for(const [z,side] of [[-25,'Honeycomb Garden Walk'],[25,'Honeycomb Mews']]){
  const post=dir.posts.find(p=>p.plates.some(q=>q.name===side)&&p.plates.some(q=>q.name==='Marigold Road'&&!q.tip));
  check(post,'Missing through-road sign at '+side);
  for(const [x,name] of [[streetBend(honeycomb,z),'Marigold Road'],[9,side]]){
   const p=townWorld(honeycomb,x,z);
   updateStreetSign(v,{age:++age,x:p.x,s:p.s,y:40},false);
   check(streetPlate.textContent===name&&streetPin(p.x,p.s).name===name,'Turn at '+side);
  }
 }
 for(const [x,s,name] of [[110,335,'Sunflower Rise'],[honeycomb.x,honeycomb.s,'Honey Mill Lane']]){
  const a=resolveMarker(v,{x,s,y:7,name});
  check(a.name==='Marigold Road'&&a.points[0].x===x&&a.points[0].s===s&&a.points[0].y===7,'Stale pin for '+name);
 }
 for(const name of ['Sunbeam Bridge','Sunflower Bank Station Walk']){
  const p=streetPoint(dir.roads.find(r=>r.name===name),.5);
  check(streetPin(p.x,p.s).name===name,'Lost map pin for '+name);
  check(!dir.posts.some(p=>p.plates.some(q=>q.name===name)),'Board on '+name);
 }
 c=document.createElement('canvas').getContext('2d');
 localScale=2;panChart();paintStreetNames(v,[],()=>true);
 const labels=v.names.map(n=>n.a.name);
 check(labels.includes('Marigold Road')&&!labels.some(n=>['Sunflower Rise','Honey Mill Lane','Basket Lane'].includes(n))
  &&new Set(labels).size===labels.length,'Bad street labels');
 const traces=[];
 c.moveTo=(x,y)=>traces.push([[x,y]]);c.lineTo=(x,y)=>traces.at(-1).push([x,y]);
 traceStreet(streetPin(110,335));
 check(traces.length===3,'Trace both approaches and Honeycomb as separate paths');
 for(const path of [postRoads[6].paths[3],postRoads[6].paths[0],
    dir.roads.find(q=>q.kind==='town'&&q.name==='Marigold Road').path]){
  check(traces.some(line=>line.length===path.length&&path.every(([x,s],i)=>
   line[i][0]===chartX(x)&&line[i][1]===chartY(s))),'Incomplete Marigold Road trace');
 }
 rock.dispose();
 check(landings===88&&piers===14,'Incomplete bridge survey '+[landings,piers]);
 check(porches>350&&gardens>0,'Incomplete doorway survey');
 return {regions:waters.length,towns,posts:count,privatePaths,walks,landings,piers,porches,gardens};
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const body=require('../sunwake/build.cjs').replace('resize();frame=requestAnimationFrame(tick);',()=> 'window.audit='+audit.toString()+';');
  await page.route('https://streets.test/',r=>r.fulfill({contentType:'text/html',body}));
  await page.goto('https://streets.test/');
  const result=await page.evaluate(()=>window.audit());
  assert.equal(result.regions,10);assert.deepEqual(errors,[]);
  console.log('Street checks passed',result);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
