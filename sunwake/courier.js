// Each community has one outgoing delivery. Keep the bag with its home
// chart so another zone can be explored without abandoning an errand.
const townMail={
 'Saltglass Quay':['A spare sail','The mill turns again. The swallows are home!'],
 'Plover Point':['A tide table','The ferry can make the last crossing.'],
 Copperleaf:['A maple clapper','The saffron bell calls the foxes home.'],
 'Saffron Stair':['A packet of seeds','Fern plants a garden beneath the shrine.'],
 Snowglass:['A lantern wick','The puffin chicks can see the light again.'],
 'Puffin Shelf':['A brass spring','The frost clock ticks. The fishing boats set out.'],
 'Reed Boats':['A frog’s invitation','The frogs gather under the willow.'],
 'Willow Mirror':['A jar of fireflies','The lotus lantern shines across the marsh.'],
 Inkflower:['A painted river map','The first night ferry reaches the lagoon.'],
 'Silk Road':['A spool of silk','The little red kite takes flight!'],
 'Red Basket':['A letter from the clouds','A caravan follows the kites into the bazaar.'],
 Glowcap:['A lost lullaby','Echo remembers the last verse.'],
 Honeycomb:['A pot of honey','The sleepy wheelwright has breakfast at last.'],
 'Amber Run':['A little mill gear','The sunflower mill is turning!'],
 'Sunflower Bank':['A sunflower for rain','A soft shower wakes the hillside.'],
 Rainmaker:['A drop of rain','Clover flowers open for the bees.'],
 'Moon Gardens':['A moon chart','Fig sets the clock by the crescent moon.'],
 Meridian:['A stargazing invitation','The kittens lie down to count the stars.'],
 'Pearl Sluice':['A pearl for the lamp','The lighthouse casts a silver path.'],
 Bellmouth:['A knot of blue ribbon','The otter pups fly their first kite.'],
 'Otter Keys':['A tide gate key','Pearl divers swim out to the reef.'],
 Skygate:['A feather for the nest','The little doves settle in for the night.'],
 'Dove Nest':['A note for the flock','Kiri leads the young birds over the pass.']
};
function parcelRoute(v,i=v.log.parcel){
 const towns=v.region.towns;
 if(!Number.isInteger(i)||!towns[i])return null;
 const from=v.byId['town'+i],to=towns.length===1?v.host:v.byId['town'+((i+1)%towns.length)];
 const [item,thanks]=townMail[from.name];
 return {from,to,item,thanks,done:!!(v.log.sent&1<<i)};
}
function postHint(v,a){
 if(visitTarget(v,a))return visitHint(v,a);
 const job=parcelRoute(v);
 if(job?.to===a)return '✉ '+job.item+' from '+job.from.name+'. Fly through the '+(a===v.host||v.log.postmarks&1<<a.town?'envelope.':'postmark.');
 if(a.town==null)return '';
 const route=parcelRoute(v,a.town);
 if(route.done)return '✓ Delivered to '+route.to.name+'. '+route.thanks;
 if(job)return job.from===a?'In your bag. Fly to '+job.to.name+'.':'Deliver to '+job.to.name+' first, then return here for mail.';
 return '✉ '+route.item+' for '+route.to.name+'. Speak to the postmaster.';
}
// Feedback is independent of the speech queue. A second nearby story
// cannot erase the reason an object stayed behind.
function flyReceipt(v,text,ok=true,ambient=false){
 v.receipt={text,ok,ambient,at:g.coast.age};
}
function notice(v,key,text,a=null,good=false){
 const e=g.coast,delays=v.responseTimes??={};
 if(delays[key]>e.age||!e.speed&&delays[key]!=null)return;
 if(v.receipt?.ok&&e.age-v.receipt.at<.48&&!v.receipt.ambient)return;
 delays[key]=e.age+3.2;
 flyReceipt(v,text,good);
 if(a)rememberCall(v,a.who,text,a);
}
const slowGateHint={get text(){return controls.input==='touch'?'Turn off Relax to Swoop':'Press / to turn off Relax'},ok:false};
function drawReceipt(v,e,a){
 const waiting=e.slow&&v.threadFlight?.needsSwoop;
 const note=waiting?slowGateHint:v.receipt;
 if(!note)return;
 const t=waiting?.5:e.age-note.at,duration=note.ok?1.28:1.85;
 if(t>=duration)return;
 const ink=note.ok?'#99ffe0':'#ffda85',y=a.y+a.s*1.48+(quiet?0:5*ramp(.2,0,t));
 c.save();alpha(ramp(duration,duration-.28,t));
 c.font='bold '+clamp(u*.027,14,18)+'px system-ui';
 c.textBaseline='middle';c.textAlign='center';
 const width=min(c.measureText(note.text).width+26,w*.61,292);
 const x=clamp(a.x,width*.5+8,w-width*.5-8);
 if(!quiet&&t<.44){
  c.save();alpha(.75*(1-t/.44));circle(a.x,a.y,a.s*(.95+1.37*smooth(t/.44)),null,ink,2.2);c.restore();
 }
 c.beginPath();c.roundRect(x-width*.5,y-15,width,31,16);fill('#131e40ef');stroke(ink,1.2);
 c.fillStyle=ink;c.fillText(note.text,x,y,width-18);c.restore();
}
function finishParcel(v,job){
 const log=v.log;
 log.sent=(log.sent||0)|1<<log.parcel;delete log.parcel;
 if(v.pin===job.to)v.pin=null;
 log.spark+=5;g.score=log.spark;score();g.shimmer=1;g.joy=1.5;
 v.stampAt=g.coast.age;storeBay();
 flyReceipt(v,'✉  Delivered  ·  +5');
 baySay(job.to.who,job.thanks,3.7,job.to);
}
function townVisit(v,i,marked){
 const e=g.coast,t=v.region.towns[i],a=v.byId['town'+i],job=parcelRoute(v);
 if(v.pin===a)v.pin=null;
 if(!marked){
  v.log.postmarks=(v.log.postmarks||0)|1<<i;
  v.log.spark+=3;g.score=v.log.spark;score();g.joy=1.38;g.shimmer=.65;
  v.stampAt=e.age;
  const total=waters.reduce((sum,r)=>sum+((r.id===region.id?v.log:bayJournal(r.id)).postmarks||0).toString(2).split('1').length-1,0);
  flyReceipt(v,'★  Postmark '+total+' / 23  ·  +3');
  rememberCall(v,'star',t.landmark+'  ·  '+total+' / 23 postmarks',a);
 }
 if(job?.to===a){
  finishParcel(v,job);
  if(!marked)flyReceipt(v,'★  Postmark  +  delivery  ·  +8');
 }else if(!job&&!(v.log.sent&1<<i)){
  baySay(patron(v,a),visitHint(v,a),2.6,a);
 }else if(!marked||!v.receipt||e.age-v.receipt.at>1.5){
  if(marked)flyReceipt(v,job?'✉  Next stop · '+job.to.name:'✓  Post delivered');
  baySay(region.who,postHint(v,a),2.8,a);
 }
 if(!marked||!job||job.to===a)bell(5);
 storeBay();
}
function listPost(v,add){
 const job=parcelRoute(v);
 if(job)add(job.to,job.item+' from '+job.from.name,'Deliver');
 const tasks=v.sites.filter(a=>a.kind==='mail'||a.kind==='relay');
 for(const a of tasks)if(v.log.found[a.id]===1)add(a,siteHint(v,a),'Deliver');
 for(let i=0;i<v.region.towns.length;i++){
  const r=parcelRoute(v,i);
  if(!r.done&&job?.from!==r.from&&job?.to!==r.from)add(r.from,r.item+' → '+r.to.name,job?'Waiting':'Pick up');
 }
 for(const a of tasks)if(!v.log.found[a.id])add(a,siteHint(v,a),'Letter');
 for(let i=0;i<v.region.towns.length;i++){
  const r=parcelRoute(v,i);
  if(returning(v,r.from))add(r.from,visitHint(v,r.from),'Return');
  else if(r.done)add(r.from,r.thanks,'✓');
 }
 for(const a of tasks)if(returning(v,a))add(a,visitHint(v,a),'Return');else if(questDone(v,a))add(a,a.done,'✓');
}

// Use the same world points for the models, route arrows and swept hits.
const mailBalloons=[[53,14,40,1,'#ef425b'],[-20,20,70,.72,'#4fc4da'],[6,19,-22,.63,'#ac79ef'],[28,15,86,.47,'#f3546e']];
function balloonPose(i){
 const [x,y,s,k]=mailBalloons[i],p=region.id?region.centers[i*2]:mode==='home'?{x,s}:i?{x:easting(x),s:northing(s)}:{x:119,s:14};
 return {x:p.x+1.28*sin(time*.33+i),y:max(y,localGround(region.id,p.x,p.s)+9)+.87*sin(.71*time+i),s:p.s,k};
}
function pickupPose(p){
 if(p.site.kind==='mail'&&p.index===1){
  const b=balloonPose(0);
  return {...p,x:b.x,s:b.s,y:b.y-1.26};
 }
 return {...p,y:p.y+.17*sin(time*2+p.x)};
}
function touched(e,prev,p,r){
 const x=p.x-prev.x,y=p.y-prev.y,s=p.s-prev.s;
 const dx=e.x-prev.x,dy=e.y-prev.y,ds=e.s-prev.s;
 const k=clamp((x*dx+y*dy+s*ds)/max(.000001,dx*dx+dy*dy+ds*ds));
 return (x-k*dx)**2+(y-k*dy)**2+(s-k*ds)**2<=r*r;
}
function lightPose(i){
 const site=bayIslands[region.lamps[i]],[x,s]=site;
 return {x,s,y:(site.lift||0)+[14.1,20.6,19.2][i]+.58*sin(i+time*1.44)};
}
function airContacts(v,e,prev){
 for(let i=0;i<bayLights(v);i++){
  if(touched(e,prev,lightPose(i),1.88))notice(v,'light'+i,'✓  Beacon lit  ·  '+bayLights(v)+' / 3',v.byId.home,true);
 }
 if([0,4,6,9].includes(region.id))for(let i=0;i<mailBalloons.length;i++){
  const b=balloonPose(i);
  const h=(e.y-b.y)/b.k;
  if(h< -1.5||h>11.5||hypot(e.x-b.x,e.s-b.s)>1.2+b.k*(h<2?1.2:3.55))continue;
  if(!i&&!region.id){
   const a=v.byId.post;
   if(visitTarget(v,a))notice(v,'post',visitHint(v,a),a);
   else if(v.log.found.post===1)bayReward(v,a.points[1]);
   else if(finishedSite(v,a))notice(v,'post','✓  Clover’s letter delivered',a,true);
   else notice(v,'post','✉  Pick up Clover’s letter first',a);
  }else{
   const a=parcelRoute(v)?.to||v.byId['town'+i%region.towns.length];
   notice(v,'balloon'+i,'✉  Village post  ·  '+a.name,a,true);
  }
 }
 const sky=v.byId.sky;
 if(e.byWing&&e.alongside<1.45){
  const done=questDone(v,sky);
  if(visitTarget(v,sky)){notice(v,'wing',visitHint(v,sky),sky);return}
  notice(v,'wing',done?'✓  Flying friends':'Fly alongside for a moment',sky,done);
 }
}
