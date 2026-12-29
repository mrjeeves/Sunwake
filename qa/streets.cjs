// Test the shipped road surveys, HUD and map routines without starting a flight.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
function audit(){
 function check(ok,why){if(!ok)throw Error(why)}
 let count=0,privatePaths=0,walks=0;
 for(const r of waters){
  const dir=streetDirectory(r),nodes=streetJunctions(dir);
  const mask=laneAtlas(window.THREE,r.id),margins=stationMargins(r.id);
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
 const [hill,rise]=signs[0].plates;
 check(hill.name==='Buttercup Hill'&&hill.tip&&cos(hill.angle)<-.9&&rise.name==='Sunflower Rise'&&!rise.tip,
  'Branch must point west while through street runs both ways');
 const v={names:[]};
 let age=0;
 for(const [x,s,name] of [[110,335,'Sunflower Rise'],[110,351,'Sunflower Rise'],[110,355,'Sunflower Rise'],
    [110,351,'Sunflower Rise'],[96,353,'Buttercup Hill'],[116,384,'']]){
  updateStreetSign(v,{age:++age,x,s,y:40},false);
  check(streetPlate.textContent===name,'HUD at '+x+','+s+' shows '+streetPlate.textContent);
 }
 check(streetPin(116,384).name!=='Basket Lane','Driveway pinned as a street');
 for(const name of ['Sunbeam Bridge','Sunflower Bank Station Walk']){
  const p=streetPoint(dir.roads.find(r=>r.name===name),.5);
  check(streetPin(p.x,p.s).name===name,'Lost map pin for '+name);
  check(!dir.posts.some(p=>p.plates.some(q=>q.name===name)),'Board on '+name);
 }
 c=document.createElement('canvas').getContext('2d');
 localScale=2;panChart();paintStreetNames(v,[],()=>true);
 const labels=v.names.map(n=>n.a.name);
 check(labels.includes('Sunflower Rise')&&!labels.includes('Basket Lane')&&new Set(labels).size===labels.length,'Bad street labels');
 let moves=0,lines=0;
 c.moveTo=()=>moves++;c.lineTo=()=>lines++;
 traceStreet(streetPin(110,335));
 check(moves===2&&lines>postRoads[6].paths[3].length,'Street trace should extend into town without a connecting chord');
 return {regions:waters.length,posts:count,privatePaths,walks};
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
