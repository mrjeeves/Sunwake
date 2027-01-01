// Tracking controls the compass. Only a conversation changes a commission.
// Jobs live in the local journal. Multiple requests can be in progress.
const WORK=1,RETURN=2,SIGNED=3;
const phaseOf=(v,a)=>v.log.jobs?.[a.id]||0;
const inProgress=(v,a)=>phaseOf(v,a)===WORK;
const questDone=(v,a)=>phaseOf(v,a)===SIGNED;
const availableToFly=(v,a)=>inProgress(v,a)||questDone(v,a);
const reporter=(v,a)=>v.desks?.get(a);
const patron=(v,a)=>reporter(v,a)?.who||a.who;
const giverName=(v,a)=>crew[patron(v,a)][0];
const returning=(v,a)=>phaseOf(v,a)===RETURN;
function visitTarget(v,a){
 if(!a||!v.desks?.has(a)||availableToFly(v,a)||a===v.byId.home&&!bayReady(v))return null;
 // Delivery points always stay reachable, even when the receiver also has work.
 if(v.log.parcel!=null&&parcelRoute(v)?.to===a&&!returning(v,a))return null;
 return reporter(v,a);
}
const swimmer=who=>['pip','seal','squid','turtle'].includes(who);
const onFoot=who=>['fox','rabbit','otter','cat','panda'].includes(who);
// Draw addresses from the same plans that build the scenery. Reserve the
// postmasters' spots before assigning the other errands in journal order.
function meetingPlaces(v,chart){
 const r=v.region,id=r.id,land=[],sea=[],air=[],posts=[];
 for(const t of r.towns){
  if(!t.ground){
   // Use the lateral piers. The long, narrow quay carries foot traffic
   // and sometimes runs right along the doors of the stilt houses.
   for(const side of [-1,1])for(const z of [25,-25]){
    const u=side*(quayLine(t,side,z)+4);
    const spot={...townWorld(t,u,z,townScale*.985),angle:t.angle+side*PI/2,place:t.name+' pier'};
    if(z===25&&side===-1)posts.push(spot);
    else land.push(spot);
   }
   for(const z of [-42,-12,9,29,45])sea.push({...townWorld(t,0,z),place:t.name+' canal'});
  }else for(const side of [-1,1])for(const z of [7,-7,18,-18,29,-34,39,44,-44]){
   const u=streetBend(t,z)+side*(streetHalf(z)-.32);
   const spot={...townWorld(t,u,z,t.ground+townScale*.041),angle:t.angle+(z>0?PI:0),place:t.name+' high street'};
   if(z===7&&side===-1)posts.push(spot);
   else land.push(spot);
  }
 }
 for(const [i,[X,S,,a,kind]] of postRoads[id].lots.entries()){
  const w=kind==='estate'?12:9.8;
  const x=X+sin(a)*w+1.4*cos(a),s=S-cos(a)*w+1.4*sin(a);
  const y=localGround(id,x,s);
  if(y<.2||chart.floorAt(x,s,true,true,true)>y+.35)continue;
  if([0,1,2,3].some(k=>abs(localGround(id,x+.65*sin(k*PI/2),s+.65*cos(k*PI/2))-y)>.2))continue;
  land.push({x,s,y,angle:-a,place:roadsideName(id,i),house:true});
 }
 const call=railStops[id];
 const platform={...railFrame(localPositionOnTrack(call),(call.offset||0)+2.8*call.side,
  call.side*2.18,.307-express.centre),angle:atan2(call.c*call.side,call.sn*call.side),place:'the Express platform'};
 for(const [i,[x,s,a]] of r.spans.entries()){
  for(const d of [-19,19])sea.push({x:x+d*sin(a),s:s+d*cos(a),place:'bridge '+(i+1)});
 }
 for(const site of v.sights){
  if(site.town!=null||site.roost!=null||site.way||site.id==='express')continue;
  const p=site.points[0],a=p.angle||0;
  for(const d of [-1,1]){
   const x=p.x+d*13*cos(a),s=p.s-d*13*sin(a);
   if(!shopAt(v,{x,s,y:p.y+2.25}))air.push({x,s,y:p.y,place:site.name});
   if(site.layer==='falls')sea.push({x,s,place:site.name});
  }
 }
 for(const d of [19,36,54])for(let j=0;j<8;j++)
  sea.push({x:r.dock.x+d*sin(j*PI/4),s:r.dock.s+d*cos(j*PI/4),place:'the harbour'});
 const distance=(a,b)=>hypot(a.x-b.x,a.s-b.s);
 const flying=air.concat(land),spots=flying.concat(sea);
 function reserve(p){
  for(const q of spots)q.gap=min(q.gap??Infinity,distance(q,p));
 }
 for(const p of [...posts,platform,v.host.points[0]])reserve(p);
 function choose(a,p,who){
  if(a===v.host)return {x:p.x,s:p.s,y:.48,place:'the mail dock',landing:onFoot(who)};
  if(a.town!=null)return posts[a.town];
  if(a.id==='express')return platform;
  if(a.roost!=null){
   const d=a.inn?34:18;
   return {x:p.x-d*sin(p.angle),s:p.s-d*cos(p.angle),y:p.y,place:a.name};
  }
  const swimming=swimmer(who),walking=onFoot(who);
  const candidates=swimming?sea:walking?land:flying;
  let best,cost=Infinity;
  for(const spot of candidates){
   const d=distance(spot,p),gap=spot.gap;
   const score=d+max(0,14-d)*5+max(0,17-gap)*120+(walking&&spot.house?-75:0);
   if(score>=cost||gap<1)continue;
   const {x,s}=spot;
   if(swimming){
    spot.safe??=localGround(id,x,s)<-.35&&seaRoom(chart,x,s,1.85);
    if(!spot.safe)continue;
   }
   best=spot;cost=score;
  }
  if(!best)throw Error('Missing meeting place for '+a.id);
  reserve(best);
  return best;
 }
 return (a,p,who)=>{
  const {x,s,y,place,landing,angle}=choose(a,p,who);
  const q={x,s,place,angle:angle??p.angle??0,who,site:a,index:0};
  if(onFoot(who)){
   q.landing=landing;q.floor=y;
   q.y=y+(postalSpecies[who] ? .685*2.41 : .976)*(a===v.host?1.1:.92);
  }else if(swimmer(who)){
   q.water=true;q.y=who==='pip'?p.y:.34;
  }else q.y=a===v.host?p.y:max(0,y,chart.floorAt(x,s,true,true,true))+2.25;
  return q;
 };
}
function arrangeVisits(v){
 const list=v.chains.flatMap(c=>c.steps);
 // Use permanent footprints. Render streaming and visit order must not
 // change the addresses two pilots see on the same coast.
 const roofs=roadsideRoofs(v.region.id);
 for(const town of v.region.towns)for(const lot of town.lots){
  roofs.push({...townWorld(town,lot.x,lot.z),radius:townScale*hypot(lot.width,lot.depth)*.5});
 }
 v.desks=new Map();
 v.contractList=list;
 const meet=meetingPlaces(v,g.coast.chart);
 const before=v.log.jobs==null;
 v.log.jobs??={};
 for(const a of list){
  if(before){
   if(objectiveMet(v,a))v.log.jobs[a.id]=SIGNED;
   else if(v.log.found[a.id]||v.log.turns?.[a.id]||a.town!=null&&v.log.parcel===a.town||a.kind==='race'&&v.race)v.log.jobs[a.id]=WORK;
  }
  const p=a.points[0],who=a.town!=null?['rabbit','otter','fox','cat'][a.town%4]:
    a!==v.host&&a.who==='pip'?'puffin':a.who;
  const q=meet(a,p,who);
  v.desks.set(a,q);
  if(a===v.host)v.firstLight={...firstLightLanding(v,a,p,roofs),site:a,index:0};
 }
}
function updateJobs(v){
 for(const a of v.contractList){
  if(!inProgress(v,a)||!objectiveMet(v,a))continue;
  v.log.jobs[a.id]=RETURN;
  if(v.quest===a){
   v.pilot=null;v.trainView=null;v.course=null;v.pin=a;
  }
  const action=(atGiver(v,g.coast,a)?'Talk to ':'Return to ')+giverName(v,a);
  const msg=action+'  ·  '+questName(v,a);
  rememberCall(v,patron(v,a),msg,a);
  if(v.quest!==a)flyReceipt(v,action);
  bell(6);
 }
}
function visitHint(v,a){
 if(!visitTarget(v,a))return '';
 const name=giverName(v,a);
 if(v===g.bay&&atGiver(v,g.coast,a))return 'Talk to '+name+(returning(v,a)?' to finish “'+questName(v,a)+'”.':' to hear the request.');
 const where=reporter(v,a).place;
 if(a.id==='pip'&&!phaseOf(v,a))return 'Tansy heard Pip calling. Check on him at '+where+'.';
 return (returning(v,a)?'Return to ':'Meet ')+name+' at '+where+'.'+(a===v.host?' Look for the gold !':'');
}
function errandHint(v,a){
 if(a===v.host)return keepsakes[v.region.id][4];
 if(a.town!=null)return 'Take the letter to '+parcelRoute(v,a.town).to.name+'.';
 if(a.id==='express')return 'Fly in one train window and out the opposite side.';
 if(a.roost!=null)return a.hint;
 return coastHints[v.region.id][a.id]||a.hint;
}
// Entries stay keyed by the original site, independent of quest order and save version.
function questLines(v,a){
 const lines=localVoices[v.region.id][a.id];
 if(lines)return lines;
 const route=a.town!=null&&parcelRoute(v,a.town);
 return [a.hint,'',route?route.thanks:a.done||'Thank you for coming back!'];
}
function conversation(v,a,turn,hint,button,act,choices,reading=false){
 const [opening,aside,ending]=questLines(v,a);
 const page=turn?(a===v.byId.home?beforeFinale[v.region.id]:ending):opening,who=patron(v,a);
 const title=giverName(v,a)+'  ·  '+(reading?'Field journal':turn?'Welcome back':'A request');
 const pages=reading?[opening,aside,...(turn?[ending]:[])].filter(Boolean):[page,aside].filter(Boolean);
 let index=0;
 function turnPage(){
  index=(index+1)%pages.length;
  const line=$('#details .request p');
  line.textContent=pages[index];
  if(!quiet)line.animate?.([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:160});
  $('#options button').textContent=pageLabel();
 }
 const pageLabel=()=>reading?(index===pages.length-1?'Read again':'Next page'):index?'The request':'Tell me more';
 if(pages.length>1&&(reading||!turn))choices.unshift([pageLabel(),turnPage]);
 show(title,questName(v,a),
  '<div class="request"><canvas aria-hidden="true" width="112" height="112"></canvas><div><p aria-live="polite"></p><strong></strong></div></div>',
  button,act,choices);
 const box=$('#details .request');
 box.querySelector('p').textContent=pages[0];
 box.querySelector('strong').textContent=hint;
 paintFace(box.querySelector('canvas'),who,turn);
}
// Rebuilt from the actual visible poses on each world draw. No scene
// objects live in the journal, save data or multiplayer messages.
const chatButton=$('#talk'),talkModels=new Map(),talkSigns=[];
const talkRange=6.6;
function talkDistance(v,e,a,p){
 if(abs(e.x-p.x)>talkRange||abs(e.s-p.s)>talkRange||!visitTarget(v,a))return Infinity;
 return hypot(e.x-p.x,e.s-p.s,e.y-p.y);
}
function atGiver(v,e,a){
 return !!a&&!!e&&!e.coach&&!v.trainView&&v.desks?.has(a)&&
  talkDistance(v,e,a,v.desks.get(a))<talkRange&&!shopAt(v,e);
}
function nearbyPatron(v,e,chosen=null){
 if(!v.desks||e.coach||v.trainView)return null;
 let near=null,rank=Infinity;
 for(const [a,p] of v.desks){
  if(chosen&&chosen!==a)continue;
  const d=talkDistance(v,e,a,p);
  if(d>=talkRange)continue;
  if(a===wisp.speaker)return a;
  const k=d-(a===v.quest?7:0)-(returning(v,a)?1:0);
  if(k<rank){near=a;rank=k}
 }
 if(near)return near;
 const post=v.bellPost;
 if((!chosen||chosen===post)&&post&&atBellCounter(v,e))return post;
 return null;
}
function atBellCounter(v,e){
 // The public counter stays put while its clerk sorts mail behind it.
 const p=v.bellPost?.post.counter;
 return p&&!e.coach&&!v.trainView&&e.x<p.x+.69&&abs(e.s-p.s)<3.81&&
  e.y>p.y-.29&&e.y<p.y+4.47&&hypot(e.x-p.x,e.s-p.s,e.y-p.y-1.36)<talkRange;
}
function canTalkTo(v,e,site,shop){
 if(shop)return shop.site===site;
 if(site===v.bellPost)return atBellCounter(v,e);
 const p=reporter(v,site);
 return p&&talkDistance(v,e,site,p)<talkRange;
}
function speakerAt(x,y,touch=false){
 const v=g?.bay,e=g?.coast;
 if(!v||!world||mode!=='fly'||paused||!questRows.hidden||chatButton.hidden||v.trainView||e.coach)return null;
 const shop=shopAt(v,e);
 for(const m of talkSigns){
  if(abs(x-m.x)<=m.w&&abs(y-m.y)<=m.h&&canTalkTo(v,e,m.site,shop))return m.site;
 }
 let near=null,depth=Infinity;
 world.locate.aim(x,y);
 for(const [site,actor] of talkModels){
  if(!canTalkTo(v,e,site,shop))continue;
  const hit=world.locate.hit(actor,touch?.12:0);
  if(hit<depth){depth=hit;near=site}
 }
 return near;
}
function showVisits(v,e,caption){
 const shop=shopAt(v,e),a=shop?null:nearbyPatron(v,e);
 chatButton.hidden=!a&&!shop;
 if(shop){
  const label=(parcelStop(v)?.id===shop.id?'Deliver to ':'Talk to ')+shop.keeper;
  if(chatButton.querySelector('span').textContent!==label)chatButton.querySelector('span').textContent=label;
 }
 if(a){
  const action='Talk to '+(a.post?a.post.name:giverName(v,a));
  if(chatButton.querySelector('span').textContent!==action)chatButton.querySelector('span').textContent=action;
 }
 // Local signals belong to their characters. Keep hints out of the
 // middle of the view, and never draw a second marker on top of a quest.
 if(!questRows.hidden||hasPrize(v,e))return;
 for(const [site,p] of v.desks){
  if(!visitTarget(v,site)||v.firefly?.show&&v.firefly.site===site)continue;
  const d=hypot(e.x-p.x,e.s-p.s,e.y-p.y);
  if(d>32||d<2||d>15&&site!==v.quest&& !returning(v,site))continue;
  const q=world.locate({...p,y:p.y+1.65});
  if(q.depth<0||q.x<20||q.x>w-20||q.y<45||q.y>h*.8)continue;
  if(caption&&q.x>caption.left-12&&q.x<caption.right+12&&q.y<caption.bottom+15&&q.y>caption.top-15){
   q.y=caption.bottom+16;q.x+=34;
  }
  const done=returning(v,site),y=q.y-(quiet?0:sin(time*3)*2);
  if(!shop&&d<talkRange)talkSigns.push({site,x:q.x,y,w:20,h:20});
  c.save();c.translate(q.x,y);
  circle(0,0,13,done?'#66ffc9':'#ffdb6c','#44264a',2);
  c.textAlign='center';c.textBaseline='middle';c.font='900 19px system-ui';c.fillStyle='#342444';c.fillText(done?'✓':'!',0,.5);c.restore();
 }
}
function talk(chosen=null){
 if(paused||!g.bay||mode!=='fly')return;
 const v=g.bay,shop=shopAt(v,g.coast),a=shop?null:nearbyPatron(v,g.coast,chosen);
 if(chosen&&(!questRows.hidden||chosen!==(shop?.site||a)))return;
 if(!shop&&!a)return;
 leaveTrail(v,g.coast);controls.beginTalk();
 if(shop){shopChat(v,shop);faceSpeaker(v,shop.site,shop.figure);return}
 if(a.post){
  const p=a.post,done=hasCard(v,a),e=g.coast;
  controls.stopFlight();e.speed=e.sideSpeed=0;e.reverse=false;
  show(p.name+' · '+a.name,done?'A reply from home':'The welcome mail',
   '<div class="request counterTalk"><canvas width="112" height="112"></canvas><div><p></p><strong></strong></div></div>',
   'Keep flying',resume,[]);
  const box=$('#details .counterTalk');
  box.querySelector('p').textContent=done?p.reply:p.request;
  box.querySelector('strong').textContent=done?'✓  Postcard collected':'Fly through the letter under the bell to send it.';
  paintKeeper(box.querySelector('canvas'),p);
  faceSpeaker(v,a,p.figure);
  return;
 }
 const turn=returning(v,a),who=patron(v,a),watchHome=v.trailArrival===a;
 const wait=a.town!=null&&!turn&&v.log.parcel!=null;
 const hint=turn?'✦  '+sealValue(v,a)+' sparks  ·  Quest seal':wait?'First, finish the letter you’re carrying.':errandHint(v,a);
 function answer(){
  if(g.bay!==v||nearbyPatron(v,g.coast,a)!==a||wait){resume();return}
  const e=g.coast;
  controls.stopFlight();e.speed=0;e.reverse=false;e.sideSpeed=0;
  v.pilot=null;v.course=null;v.handoff=false;
  v.quest=v.pin=a;v.log.quest=a.id;
  if(turn){
   v.log.jobs[a.id]=SIGNED;
   if(a===v.host){g.friend=true;e.friend=0;if(region.id)chirp();else whaleCall()}
   if(a.kind==='amber')g.coat=true;
   if(a.kind==='feather'||a.who==='owl')v.log.owl=g.owl=true;
   if(a.who==='turtle')v.log.turtle=g.turtle=true;
   if(a===v.byId.home){v.ready=true;v.reunion=e.age;v.send=true;v.explain=false;whaleCall()}
   sealQuest(v,a);v.say=null;
   startKeepsake(v,a,e);
  }else{
   v.log.jobs[a.id]=WORK;
   if(a.kind==='flock')e.alongside=0;
   if(a.town!=null){v.log.parcel=a.town;v.pin=parcelRoute(v).to}
   const p=reporter(v,a),to=bayPoint(v,questTarget(v));
   const az=atan2(to.x-e.x,to.s-e.s),side=(p.x-e.x)*cos(az)-(p.s-e.s)*sin(az)<0?-1:1;
   v.farewell=p.floor!=null||p.water?null:{a,at:e.age,x:side*cos(az),s:-side*sin(az)};
   bell(4);baySay(who,questHint(v,a),3.4,a);
  }
  storeBay();updateLights(v);
  if(turn&&a===v.byId.home&&watchHome)watchTrail(v,e,'festival',a.points[0]);
  resume();draw();
 }
 conversation(v,a,turn,hint,turn?'Finish quest':wait?'Keep flying':'Accept quest',answer,wait?[]:[['Later',resume]]);
 faceSpeaker(v,a);
}
chatButton.onclick=()=>talk();
// A physical press does exactly one thing. Holding F to talk cannot accept an
// unseen offer, and the shortcut never consumes text in the chart or a form.
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.key.toLowerCase()!=='f')return;
 if(e.target.isContentEditable||e.target.closest?.('input,textarea,select,[role="textbox"]'))return;
 const action=panel.open?panel.querySelector('.primary'):!paused&&g?.bay&&mode==='fly'?
  (g.bay.beat?skipBeat:g.bay.trailScene?resumeTrail:chatButton):null;
 if(!action||action.disabled||action.hidden||!action.getClientRects().length)return;
 if(!inTransit&&!paused){
  if(windMap.open)closeWinds();
  if(bayDialog.open)closeBayMap();
 }
 if(document.querySelector('dialog[open]:not(#panel)'))return;
 e.preventDefault();action.click();
});
