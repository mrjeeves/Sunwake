// Each finale leaves a letter for the next coast. The ten can be flown
// independently, and the mail forms a circle so there's no prescribed start.
const legends=[
 ['A little voice by the lighthouse…','Pip lost Mama in the fog…','Whalesong Cove','Skim the western cove to find Mama.','Two voices sing across the bay.','skim','A scarf for Fern'],
 ['Follow the red tail in the leaves.','Fern lost the key to the aviary.','The open aviary','Circle the gold key above the cedars.','The cage opens. A hundred wings!','orbit','A copper chime for Pearl'],
 ['Pearl is humming just above the ice.','The ice choir has fallen silent.','Cathedral of ice','Ring the three bells under the aurora.','The ice choir remembers its song.','chord','A snowflake for Luma'],
 ['A green spark on the water…','Luma needs a light to lead the boats.','Moon ferry','Glide beside each of the three lanterns.','Every little boat finds its way home.','hush','A light for the night post'],
 ['Clover has a postcard for you.','The wind stole Clover’s last letter.','The upside-down post','Catch the red letter. Bring it to the high star.','The night post flies again!','relay','A letter for Echo'],
 ['Someone is calling in the caves.','Echo’s family is lost in the dark.','The wall of whispers','Sing back by touching four crystal bells.','Little voices answer in the caves.','chord','A lullaby for the hive'],
 ['Look for Bee’s little amber wings.','The queen fell asleep before spring.','The waking garden','Gather the five blossoms around the hive.','The whole valley blooms for Bee.','bloom','A honeycomb for Fig'],
 ['A tiny astronomer is waiting.','Fig’s moon clock has lost its hands.','A clock made of stars','Fly a circle around the golden clock.','The stars are moving again.','orbit','A tide table for Brook'],
 ['Brook has found a pearl!','The river forgot the way to the sea.','The pearl sluice','Skim all four shells to open the sluice.','The river carries Brook home.','skim','A river pearl for Kiri'],
 ['A flash of blue over the sea…','Kiri needs a pilot to test the updraft.','The first sky race','Boost through the five blue feathers.','Kiri leads the whole flock into the sky.','swift','A blue feather for Pip']
];
const errands={
 bloom:['bloom','Gather three blossoms.','A new patch of flowers!'],
 egg:['hush','Switch on Relax to settle beside each egg.','Three little beaks peek out.'],
 lamp:['hush','Glide close to the glowing lanterns.','A warm trail of light appears.'],
 feather:['swift','Boost to catch the blue feathers.','The feathers dance in your wake.'],
 amber:['amber','Gather three drops to seal your wings.','Your wings are ready for rain.'],
 shell:['skim','Skim the water at the three shells.','The shoal swims back together.'],
 note:['chord','Brush all three bells to play a tune.','A melody floats across the sea.'],
 cargo:['relay','Take the letter to the bright star.','A letter delivered safely!'],
 key:['orbit','Circle the key within 35 m at its height.','The lock swings open.'],
 pin:['wind','Spin three pinwheels in the breeze.','The wind settles to a whisper.']
};
function seaMissionCount(r){return (r.id?10:16)+5*r.chapters.length}
function newMission(sites,id,name,who,kind,hint,done,coords){
 const site={id,name,who,kind,hint,done,index:sites.length,points:[]};
 coords.forEach(([x,s,y,angle=0],index)=>site.points.push({x,s,y,angle,index,site}));
 sites.push(site);return site;
}
// Roadside roofs stream in after the race is laid out. Reserve a tube
// through the whole hoop, including a straight approach from either side.
// Use the permanent lot plan so a cold start and a return visit agree.
function roadsideRoofs(id){
 return postRoads[id].lots.map(([x,s,y,,type])=>({
  x,s,top:y+(type==='estate'?22:17.5),radius:type==='estate'?12:10.5
 }));
}
function surveyHoops(r,chart,sites,roofs){
 const race=sites.find(a=>a.kind==='race');
 const lots=roofs.slice();
 for(const t of r.towns)for(const p of t.lots){
  lots.push({...townWorld(t,p.x,p.z),
   top:Infinity,radius:townScale*(hypot(p.width,p.depth)*.5+2)});
 }
 for(const p of race.points){
  const n=sin(p.angle),c=cos(p.angle);
  const near=lots.filter(o=>hypot(o.x-p.x,o.s-p.s)<58);
  function ceiling(x,s){
   let high=0;
   for(const o of near){
    const dx=o.x-x,ds=o.s-s,along=clamp(dx*n+ds*c,-10,10);
    if(hypot(dx-along*n,ds-along*c)<o.radius+3)high=max(high,o.top);
   }
   return high;
  }
  if(ceiling(p.x,p.s)<p.y-3)continue;
  // Slide into a nearby open lane first. Keep the race index, bearing
  // and pickup state unchanged. Nothing consumes the quest RNG here.
  let best=Infinity,choice;
  for(let i=0;i<200;i++){
   const d=2*sqrt(i),a=i*2.39996323,x=p.x+d*cos(a),s=p.s+d*sin(a);
   if(d>=best)break;
   let y=max(p.y,ceiling(x,s)+3.4);
   if(y>75||d+2*(y-p.y)>=best||race.points.some(other=>other!==p&&hypot(other.x-x,other.s-s)<15))continue;
   chart.update({x,s});
   for(let u=-10;u<=10;u+=2)for(let k=-3;k<=3;k+=1.5)
    y=max(y,3.4+chart.floorAt(x+n*u+c*k,s+c*u-n*k,false));
   const cost=d+2*(y-p.y);
   if(cost<best&&y<76){best=cost;choice={x,s,y}}
  }
  if(choice)Object.assign(p,choice);
 }
}
// Find calm approaches in the actual terrain, including the chase camera's
// clearance, so shells are always on open water and hoops can be flown both ways.
function* exploreSites(r,chart){
 const {id,who,jobs}=r,sites=id?[]:islandSites();
 const rand=random(51261+id*813),taken=sites.flatMap(a=>a.points);
 const tale=legends[id],name=crew[who][0];
 const distance=(a,b)=>hypot(a.x-b.x,a.s-b.s);
 const add=(...args)=>{
  const a=newMission(sites,...args);taken.push(...a.points);return a;
 };
 function open(x,s,h){
  chart.update({x,s});
  let top=0;
  for(const d of [0,1,2,3,4,5,6,7,8]){
   const a=PI*d/4,k=d===8?0:h<2?7:4.6;
   top=max(top,chart.floorAt(x+k*sin(a),s+k*cos(a),false));
  }
  return top;
 }
 function spot(anchor,y,avoid=[],spacing=14){
  for(let i=0;i<450;i++){
   const a=i*2.39996,d=1.81*sqrt(i),x=anchor.x+d*sin(a),s=anchor.s+d*cos(a);
   if(abs(x-6)>seaExtent.halfWidth-16||abs(s-35)>seaExtent.halfLength-16)continue;
   const v={x,s};
   if(taken.some(p=>distance(p,v)<max(35,spacing))||avoid.some(([a,b])=>hypot(a-x,b-s)<spacing))continue;
   if(open(x,s,y)<(y<2?.01:y-1.7))return [x,s,y];
  }
  // A high rock can be visible from further than the loop above reaches.
  // Widen the water search without changing the intended pickup height.
  for(let i=0;i<600;i++){
   const x=anchor.x+rand()*100-50,s=anchor.s+rand()*100-50;
   if(abs(x-6)>seaExtent.halfWidth-20||abs(s-35)>seaExtent.halfLength-20||open(x,s,y)>max(0,y-1.8))continue;
   if(!taken.some(p=>distance(p,{x,s})<30)&&!avoid.some(([a,b])=>hypot(a-x,b-s)<8))return [x,s,y];
  }
  // Search the drainage rather than stranding a water pickup on a mesa.
  const options=[];
  for(let s=-385;s<=455;s+=5)for(const dx of [0,-6,6,-13,13,-22,22]){
   const x=watercourse(id,s)+dx;
   options.push({x,s,d:hypot(anchor.x-x,anchor.s-s)});
  }
  for(const {x,s} of options.sort((a,b)=>a.d-b.d)){
   if(taken.some(p=>distance(p,{x,s})<28)||avoid.some(([a,b])=>hypot(a-x,b-s)<8))continue;
   if(open(x,s,y)<(y<2?.01:y-1.7))return [x,s,y];
  }
  throw Error('No open approach in '+r.name);
 }
 function scatterAround(kind,center,count,far,alt){
  const coords=[],phase=rand()*TAU;
  for(let i=0;i<count;i++){
   const a=phase+TAU*i/count,d=count===1?0:14+7*rand();
   const p=kind==='relay'&&i?far:{x:center.x+d*sin(a),s:center.s+d*cos(a)};
   const h=kind==='skim'?1.07:kind==='orbit'?21:kind==='stars'?23+i*2:kind==='relay'&&i?18:
    alt||max(5,7+sin(a*2)*4+rand()*7);
   coords.push(spot(p,h,coords,14));
  }
  return coords;
 }
 const spans=r.spans.map(([x,s,a])=>[x,s,4,a]);
 if(!id){
  add('distant','Beyond the sound','puffin','arches','Fly under the four outer bridges.','The four shores are connected.',spans.slice(3));
 }else{
  add('host',crew[who][0]+' at the dock',who,'friend',tale[0],tale[1],[[15,16,r.dock.y]]);
  yield;
  const finish=jobs.home;
  const n={orbit:1,swift:5,skim:4,bloom:5,chord:id===5?4:3,relay:2,hush:3}[tale[5]];
  add('home',tale[2],who,tale[5],tale[3],tale[4],scatterAround(tale[5],finish,n,jobs.homeEnd));
  // A free-order aerial time trial. The high course winds around a headland.
  yield;
  const loc=jobs.mill,phase=rand()*TAU;
  const gates=[];
  for(let i=0;i<5;i++){
   const a=phase+i*TAU/5;
   const p=spot({x:loc.x+28*sin(a),s:loc.s+28*cos(a)},17+4.1*sin(a*2),gates);
   gates.push(p);
  }
  gates.forEach((p,i)=>{const a=gates[(i+4)%5],b=gates[(i+1)%5];p.push(atan2(b[0]-a[0],b[1]-a[1]))});
  add('mill',r.names[1]+' dash','otter','race','Fly through five hoops in any order.','Five chimes!',gates);
  add('arch','The crossings','puffin','arches','Fly through the central arches of all '+spans.length+' bridges.','Pebble marks the crossings on your chart.',spans);
  yield;
  add('sky','In good company','kiri','flock','Fly with the gulls or skim above a swimming manta.','Kiri tips a wing in greeting.',[[20,29,15]]);
  add('squall',r.names[3]+' squall','cloud','wind','Spin the pinwheels to calm the wind.','Nimbus drifts off to sleep.',scatterAround('wind',r.gust,3));
  add('star','The lost constellation','moth','stars','Collect the stars high above the valley.','The sky fills with ribbons of light.',scatterAround('stars',jobs.star,4));
  add('spray','The raincoat','seal','amber','Gather three drops for rainproof wings.','Pearl sealed your wings against the rain.',scatterAround('amber',r.rain,3));
 }
 // The friends and their problems belong to specific chapters of the atlas.
 // Here they are playable in any order, in the open landscape.
 for(const b of r.chapters)for(const [j,task] of books[b].tasks.entries()){
  yield;
  const [kind,hint,done]=errands[task.kind],key='call'+b+'_'+j;
  const coords=scatterAround(kind,jobs[key],kind==='orbit'?1:kind==='relay'?2:3,jobs[key+'End']);
  const site=add(key,task.title,task.who,kind,hint,done,coords);
  site.chapter=b;site.token=task.kind;
 }
 const roofs=roadsideRoofs(id);
 add('heights',gardenTitles[id],'kiri','garden',skyClue(0),'The sleeping wind remembers its way home.',gardenPath(id,chart,roofs));
 const bendNames=['Peachwater Bend','The copper wood','Snowbell Reach','Lantern Willows','The saffron oasis','The violet bell','Orchard of suns','Starfall Creek','Kingfisher Run','The sky pines'];
 add('horizon',bendNames[id],'moth','stars','Gather a spark under each of the three great river trees.',
  'The river lanterns are lit. The little boats can find their way home.',riverLights(r));
 surveyHoops(r,chart,sites,roofs);
 return sites;
}
const helped=v=>questDone(v,v.host);
const reunited=v=>questDone(v,v.byId.home);
function toNext(id){return (id+1)%waters.length}
function letterState(id){
 const previous=(id+9)%10;
 const sent=bayJournal(previous),here=bayJournal(id);
 return sent.ending?(here.delivery?'delivered':'waiting'):'';
}
function goldWings(){
 try{return localStorage.getItem('sunwake-gilded')!=='off'}catch{return true}
}
function receivePost(v){
 const i=v.region.id,previous=(i+9)%10;
 if(v.log.delivery||!bayJournal(previous).ending)return;
 v.log.delivery=true;
 v.letter=legends[previous][6];
 storeBay();
}
function seaProgress(r){
 const log=bayJournal(r.id);
 // Visiting friends can complete local quests without setting a solo spawn.
 if(!log.position&&!log.jobs)return {count:0,seen:false,ending:false};
 return {count:log.completed??Object.values(log.found).filter(Boolean).length,
  seen:true,ending:log.ending,mail:log.delivery};
}
// A circle counts the change in the pilot's bearing around the clock,
// not steering input. Bank either way and resume a partial circuit later.
function clockTurn(v,p,e,d,prev){
 if(d<3||d>22||abs(p.y-e.y)>6)return;
 const dx=e.x-p.x,ds=e.s-p.s,px=prev.x-p.x,ps=prev.s-p.s;
 const arc=atan2(dx*ps-ds*px,dx*px+ds*ps);
 const laps=v.log.turns??={},id=p.site.id;
 laps[id]=(laps[id]||0)+arc;
 const f=abs(laps[id])/TAU;
 v.orbit={id,f,at:e.age};
 if(f>=.94)bayReward(v,p);
 else updateOrbitCount(v,p.site);
}
function signatureHit(v,p,e,hit,d,prev){
 const a=p.site;
 if(a.kind==='garden')return gardenHit(v,p,e,d,prev);
 if(a.kind==='orbit'){
  if(d<3.15&&abs(p.y-e.y)<5)notice(v,a.id,'↻  Circle the key at its height',a);
  clockTurn(v,p,e,d,prev);return false;
 }
 if(!hit)return false;
 const quietPass=e.slow||rideRelaxed()||v.threadFlight?.quietPass&&v.threadFlight.q.site===a&&e.speed<=slowFlight+.05;
 if(a.kind==='hush'&&(!quietPass||e.rush)||a.kind==='swift'&&e.rush<.5){
  notice(v,a.id+p.index,a.kind==='hush'?'Switch on Relax for a quiet pass':e.slow?slowGateHint.text:'Boost through the light',a);
  return false;
 }
 return true;
}
