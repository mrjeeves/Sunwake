// A town, its station, the painted map and the flying directions all use
// the same centreline. Streets are local to the town, north along -Z.
function townWorld(t,x,z,y=0){
 return {x:t.x+townScale*(t.cs*x-t.sn*z),s:t.s-townScale*(t.sn*x+t.cs*z),y};
}
function planConnection(t,stop){
 const local=localPosition(stop,stop.id),dx=local.x-t.x,ds=local.s-t.s;
 const X=(t.cs*dx-t.sn*ds)/townScale,Z=-(t.sn*dx+t.cs*ds)/townScale;
 const side=X<0?-1:1;
 // Walk out perpendicular to the track before turning toward town. This
 // keeps both edges on the platform even for an oblique valley crossing.
 const tx=stop.side*(-t.cs*stop.sn-t.sn*stop.c)/townScale;
 const tz=stop.side*(t.sn*stop.sn-t.cs*stop.c)/townScale;
 const px=X+tx*7.55,pz=Z+tz*7.55;
 // Route the complete width of the walk, including the lantern posts.
 // The same oriented foundation rectangles are used for every segment
 // during string pulling, so a bend can't cut back through an eave.
 const origin={x:px,z:pz},solids=t.lots.map(l=>({...l,c:cos(l.angle),s:sin(l.angle)}));
 const open=(x,z,pad=2.06)=>{
  // Stop on the outside of the network. Never cut back across a street
  // or use the front of a shop as a shortcut to the high street.
  if(abs(z)<54&&side*x<(t.ground?side*streetBend(t,z)+streetHalf(z):quayLine(t,side,z)+1.48)+1.1)return false;
  if(abs(x)<26&&abs(z)<55&&porchDistance(t,x,z)<2.24)return false;
  for(const a of solids){
   const u=x-a.x,v=z-a.z;
   if(abs(u)>9||abs(v)>9)continue;
   if(abs(u*a.c+v*a.s)<a.depth/2+pad&&abs(v*a.c-u*a.s)<a.width/2+pad)return false;
  }
  return true;
 };
 const clear=(a,b)=>{
  const n=Math.ceil(hypot(b.x-a.x,b.z-a.z)*3);
  for(let i=1;i<n;i++)if(!open(mix(a.x,b.x,i/n),mix(a.z,b.z,i/n),1.89))return false;
  return true;
 };
 const goals=[];
 // Each goal is a pair. The outer point lines up the final few boards
 // with the receiving curb. The inner point is the actual threshold.
 for(const sign of [-1,1]){
  const z=sign*25;
  goals.push({x:side*25,z,join:{x:side*21.94,z}});
  if(sign*Z<48)continue;
  if(t.ground&&abs(X)<11){
   // Land on the near lip of an incoming country road if one already
   // reaches the end of the high street. Keep the gate off the junction.
   const x=clamp(px,streetBend(t,53*sign)-1.72,streetBend(t,53*sign)+1.72);
   let lip=53.95;
   for(const path of postRoads[stop.id].paths)for(const [east,north,,width] of path){
    const u=((east-t.x)*t.cs-(north-t.s)*t.sn)/townScale;
    const v=-sign*((east-t.x)*t.sn+(north-t.s)*t.cs)/townScale;
    const r=width/townScale;
    if(v<52||v>abs(pz)-3||abs(u-x)>=r)continue;
    lip=max(lip,v+sqrt(r*r-(u-x)**2));
   }
   goals.unshift({x,z:sign*(lip+3),join:{x,z:sign*(lip-.18)}});
  }
 }
 // A bounded flood across the town plan. Search from the outside in.
 const queue=[origin],visited=new Set(),directions=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 let end;
 for(let i=0;i<queue.length&&!end;i++){
  const p=queue[i];
  for(const goal of goals){
   if(abs(p.x-goal.x)<2&&abs(p.z-goal.z)<2&&clear(p,goal)){end={...goal,prev:p};break}
  }
  if(end)break;
  for(const [u,v] of directions){
   const x=p.x+u,z=p.z+v,key=round(x)*512+round(z);
   if(abs(x)>76||abs(z)>77||visited.has(key))continue;
   visited.add(key);
   if((x-px)*tx+(z-pz)*tz<-.39||!open(x,z,2.03))continue;
   queue.push({x,z,prev:p});
  }
 }
 if(!end)throw Error('No station landing at '+t.name);
 const path=[];
 for(let p=end;p;p=p.prev)path.push(p);
 path.reverse();
 const turns=[{x:X,z:Z},origin];
 for(let i=0;i<path.length-1;){
  let j=path.length-1;
  while(j>i+1&&!clear(path[i],path[j]))j--;
  turns.push(path[j]);i=j;
 }
 turns.push(end.join);
 // Round the corners inside the reserved corridor. Leave the two
 // thresholds square so neither edge turns back across its own deck.
 const route=[turns[0]];
 for(let i=1;i<turns.length-1;i++){
  const a=turns[i-1],p=turns[i],b=turns[i+1];
  const step=q=>min(.44,2.15/(hypot(q.x-p.x,q.z-p.z)||1));
  const u=step(a),v=step(b);
  for(let j=0;j<=4;j++){
   const s=u*(1-j/4)**2,t=v*(j/4)**2;
   route.push({x:p.x+(a.x-p.x)*s+(b.x-p.x)*t,z:p.z+(a.z-p.z)*s+(b.z-p.z)*t});
  }
 }
 route.push(end.join);
 t.walk=[];
 for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],n=Math.ceil(hypot(b.x-a.x,b.z-a.z)/.94);
  for(let j=0;j<n;j++)t.walk.push({x:mix(a.x,b.x,j/n),z:mix(a.z,b.z,j/n)});
 }
 t.walk.push(end.join);
 const xs=t.walk.map(p=>p.x),zs=t.walk.map(p=>p.z);
 t.walkBounds={left:min(...xs)-10,right:max(...xs)+10,near:min(...zs)-10,far:max(...zs)+10};
}
function lanePoints(call){
 if(call.capital){
  const [x,s]=wonderSurvey[0][0];
  return [{x:x+105,s:s-crownPlan.parade},{x:x+85.85,s:s-crownPlan.parade}];
 }
 const t=waters[call.id].towns[call.town];
 return t.walk.map(p=>townWorld(t,p.x,p.z));
}
// Finish 81. Five UV byte steps per board put both ends exactly on a
// joint. Run the grain across the pier even when the rails turn.
function pierBoards(b,a,z,c,d,start,count){
 const row=start%37;
 b.inlay(a,z,c,d,61,0,row/51,1,(row+count)/51,'#dbbb9b');
}
function stationWalk(call,track=railway.at(call.distance)){
 if(call.approach)return call.approach;
 const line=lanePoints(call),points=[];
 // In world units the garden paving reaches street + .13, with inlaid
 // strips up to +.158. The quays reach 2.02. Keep a shallow wooden step
 // above both, even where the terrain drops away under the walk.
 const landing=call.capital?crownBase+1.55:(waters[call.id].towns[call.town].ground||1.90)+.24;
 // Resample by distance so closely spaced bend controls never make
 // sliver boards or put two lamp pairs on top of one another.
 let length=0;
 for(let i=1;i<line.length;i++){
  const a=line[i-1],p=line[i];
  a.along=length;
  length+=hypot(p.x-a.x,p.s-a.s);
 }
 line.at(-1).along=length;
 const start=4.53,steps=Math.ceil((length-start)/.96);
 for(let j=0,i=1;j<=steps;j++){
  const along=mix(start,length,j/steps);
  while(i<line.length-1&&line[i].along<along)i++;
  const a=line[i-1],b=line[i],f=(along-a.along)/(b.along-a.along);
  const x=mix(a.x,b.x,f),s=mix(a.s,b.s,f);
  points.push({x,z:-s,along,land:localGround(call.id,x,s)});
 }
 // Spread the turn across neighbouring planks so the inside rail
 // doesn't fold back on itself at a sharp bend. Extend the first
 // tangent back onto the platform to keep the joint square.
 const run=min(call.capital?22:36,points.at(-1).along);
 const edges=points.map((p,i)=>{
  const reach=min(3,i,steps-i);
  const a=i?points[i-(reach||1)]:{x:line[0].x,z:-line[0].s};
  const q=i===steps?points[i]:points[i+(reach||1)],angle=atan2(q.z-a.z,q.x-a.x);
  const dx=sin(angle),dz=-cos(angle);
  const bank=max(p.land,localGround(call.id,p.x+1.84*dx,-p.z-1.84*dz),
    localGround(call.id,p.x-1.84*dx,-p.z+1.84*dz));
  p.y=bank+.15;
  return (x,h=0)=>[p.x+x*dx,p.y+h,p.z+x*dz];
 });
 // Ease over bumps without cutting into either bank. The travellers
 // follow this same finished surface, including on short approaches.
 for(const dir of [1,-1]){
  for(let i=dir>0?1:points.length-2;i>=0&&i<points.length;i+=dir){
   const a=points[i-dir],p=points[i];
   p.y=max(p.y,a.y-.28*abs(p.along-a.along));
  }
 }
 for(const p of points)p.y=max(p.y,mix(track.y+.35,landing,ramp(5.6,run,p.along)));
 return call.approach={points,edges};
}
function stationLane(T,sky,call,track){
 const {points,edges}=stationWalk(call,track);
 const b=facets(T),wood='#784444',brass='#f4b75c',cream='#fff0b5',jade='#276a6a';
 const start=points.findIndex(p=>p.along>5.1);
 call.footpath=start<0?[]:points.slice(start);
 const entrance=call.capital?-1:edges.length-4;
 for(let i=1;i<edges.length;i++){
  const a=edges[i-1],q=edges[i],p=points[i];
  pierBoards(b,q(-1.84),q(1.84),a(1.84),a(-1.84),i*17,3);
  b.masonry(19);
  if(i===edges.length-1)b.quad(q(-1.84),q(-1.84,-.48),q(1.84,-.48),q(1.84),wood);
  for(const d of [-1,1]){
   const x=d*1.84;
   b.quad(a(x),q(x),q(x,-.48),a(x,-.48),wood);
   // A single continuous cap with matching seams at the lamp bases.
   const u=x-.105,v=x+.105;
   b.quad(a(u,.21),q(u,.21),q(v,.21),a(v,.21),wood);
   b.quad(a(u),q(u),q(u,.21),a(u,.21),wood);
   b.quad(a(v,.21),q(v,.21),q(v),a(v),wood);
   if(i===edges.length-1)b.quad(q(u,.21),q(u),q(v),q(v,.21),wood);
   if(i%4!==1||entrance>=0&&i>=entrance-2)continue;
   const h=max(.58,p.y-p.land+.68);
   b.post(...q(x,-h),.31,.19,h+1.14,wood,7);
   // A flared socket beneath the glass, with a narrow ferrule above
   // the rail. Both stay in the walkway's existing material batch.
   const band=.219+.12*(1.14-.245)/(h+1.14);
   b.brass(...q(x,.245),band,band-.005,.069,brass,7);
   b.hood(...q(x,.94),.207,.347,.204,jade,7);
   b.glass(...q(x,1.14),.31,.31,.61,cream,7);
   b.ember(...q(x,1.44),3.71,1.24,call.id);
   b.hood(...q(x,1.75),.49,.09,.38,jade,7);
   b.masonry(89);b.stone(...q(x,2.11),.114,.22,brass);b.masonry(19);
  }
  b.masonry(0);
 }
 // A single gateway straddles the actual platform walk, including on a
 // canal. The two feet replace rail posts. Both painted faces stay clear.
 if(entrance<1){const m=b.mesh(sky.rock);m.layers.enable(1);return m}
 const at=edges[entrance],centre=at(0),right=at(1);
 const angle=atan2(centre[2]-right[2],right[0]-centre[0]);
 const group=new T.Group(),signs=signPainter(T,group,1,2);
 const blue=call.id===7?'#372858':'#154453',black='#282339';
 const location=(x,y,d=0)=>{
  const p=at(x,y);p[0]+=sin(angle)*d;p[2]+=cos(angle)*d;return p;
 };
 function plank(label,y,w,dye){
  const h=signHalfHeight(w);
  signs.sign(label,...at(0,y),w,angle,dye,.127);
  for(const s of [-1,1]){
   b.masonry(19);
   timber(b,at(0,y),at(s*w/2,y),.21,black,h*2+.08);
   b.masonry(89);
   for(const d of [-1,1])timber(b,at(0,y+d*h),at(s*w*.51,y+d*h),.256,brass,.067);
  }
  b.masonry(0);
 }
 plank(call.name,5.22,6.12,blue);
 plank('Station',3.96,3.45,'#843241');
 for(const d of [-1,1]){
  const x=1.84*d;
  b.post(...at(x,-.39),.139,.112,4.92,blue,12);
  for(const y of [.21,.86,2.93,4.32])b.brass(...at(x,y),.181,.177,.117,brass,10);
  b.masonry(19);
  timber(b,at(x,3.2),at(2.92*d,4.58),.127,black);
  b.masonry(89);
  timber(b,at(1.15*d,4.29),at(1.15*d,4.61),.055,brass);
  b.glass(...at(2.68*d,5.92),.211,.24,.36,cream,8);
  b.ember(...at(2.68*d,6.1),2.21,.73,call.id);
  b.hood(...at(2.68*d,6.28),.3,.07,.22,blue,8);
  b.stone(...at(2.68*d,6.47),.076,.16,brass);
  b.masonry(19);
  for(let i=0;i<9;i++){
   const tip=j=>at(d*j*.29,5.93+.54*(1-j/9)**2);
   timber(b,tip(i),tip(i+1),.17,blue,.128);
  }
  b.masonry(89);
  for(let i=0;i<16;i++){
   const p=(k,r,z)=>location(r*cos(k*PI/8),6.19+r*sin(k*PI/8),z*d);
   b.tri(p(0,0,.171),p(i,.498,.171),p(i+1,.498,.171),blue);
   timber(b,p(i,.49,.16),p(i+1,.49,.16),.067,brass);
   const ray=k=>p(k,k%2?.129:k%4?.212:.39,.19);
   b.tri(ray(i),ray(i+1),p(0,0,.215),i%2?cream:brass);
  }
  b.masonry(0);
 }
 const m=b.mesh(sky.rock);m.layers.enable(1);group.add(m);signs.finish();
 group.userData.entrance={centre,angle,name:call.name};
 return group;
}

const trades=['Post','Teahouse','Bakery','Books'];
const signs=['Swallow','Marigold','Kingfisher','Foxglove','Thimble','Golden Pear','Starling','Honeybee','Cloudberry','Bluebird','Apricot','Sparrow','Wild Rose','Poppy','Firefly','Lark'];
// The first Royal Road lot also opens onto Foxglove Lane, outside Lion Gate.
const vellumPost='crownDoor0';
// Local to Suncrown. The nursery looks north, back up Royal Road.
const oldFig={x:-10,z:155,y:22,r:3.6};
function nurseryApproach(){
 const sill=nurserySill();
 return {...sill,s:sill.s+6.8};
}
function nurserySill(){
 const [x,s]=wonderSurvey[0][0],a=oldFig;
 return {x:x+a.x,s:s-a.z+a.r+1.2,y:crownBase+a.y,heading:PI};
}
const tradeName=i=>i===0?'Vellum’s Post':signs[floor(i/4)%signs.length]+' '+trades[i%4];
function crownLots(){
 const lots=[],{rows,lane}=crownPlan;
 for(const d of [-1,1]){
  // Keep the old enumeration. Addresses, keepers and errands use this index.
  const lot=(x,z,w,depth,rich,h,n,street='Crown Ward',end=0)=>lots.push({
   x:d*x,z,d,w,depth,rich,h,n,street,end,index:lots.length,name:tradeName(lots.length)
  });
  const parade=i=>lot(19.6+13.2*i,crownPlan.parade+11.15,10.1,10.3,false,1,3,'Station Parade',-1);
  // Step the frontages back at the crossing and reserve the entire space
  // between them, including room for awnings on the shop side.
  for(const [i,z] of rows.entries())
   lot(lane-9.8+.38*cos(1.87*i),z,9.8,10.3,true,1,3,'Royal Road');
  parade(0);
  for(let i=0;i<7;i++){
   if(i===2||i===6){
    const slot=i===2?1:3;
    parade(slot);parade(slot+1);continue;
   }
   const z=rows[i<2?i:i-1];
   lot(lane+11.1+.56*sin(i),z,10.78,9.6,i%2===0,2,3,crownPlan.street(d));
   const pier=d>0&&i===3;
   lot(pier?86.3:83.7+.55*sin(i),z,11.4,9.9,false,1,2,d<0?'Apricot Lane':'Bell Lane');
  }
  // Leave a passage between the shop doors and the flared palace towers.
  for(let i=0;i<8;i++)lot(20.6+i*7.15,crownPlan.palace-9.5,6.08,9,false,1,3,'Palace Walk',1);
  for(let i=0;i<4;i++)lot(44,-17-i*13,10.5,10.7,true,2,2);
 }
 return lots;
}
function crownAddress(l){
 const [x,s]=wonderSurvey[0][0],deck=castleHill(l.x,l.z);
 const alley=l.street==='Royal Road'&&l.z<30;
 const heading=l.end?(l.end>0?0:PI):l.d*(alley?-1:1)*PI/2;
 return {deck,alley,heading,p:{x:x+l.x,s:s-l.z,y:deck+2.69,angle:heading}};
}
function gazetteer(r,stops,add){
 const site=(id,title,label,p,hint,entry,kind)=>{
  add(id,title,label,'addresses',hint,p.x,p.s,p.y,p.angle||0);
  const a=stops.at(-1);a.way=kind;a.entry=entry;a.who='star';
 };
 if(!r.id){
  const [x,s]=wonderSurvey[0][0];
  for(const l of crownLots()){
   const {alley,p}=crownAddress(l);
   const street=alley?crownPlan.street(l.d):l.street;
   const approach=street===crownPlan.street(l.d)?l.d*crownPlan.lane:
    l.end?l.x:l.x-l.d*(l.w/2+(l.z<0?2.5:3.2));
   const arrival=l.end<0?crownPlan.parade:l.end>0?crownPlan.palace:l.z;
   site('crownDoor'+l.index,l.name,street,p,'A shop on '+street+', Suncrown. Fly through the signed arch beneath the upstairs windows.',
    {x:x+approach,y:p.y,s:s-arrival,heading:p.angle},'shop');
   if(alley)stops.at(-1).bothFaces=true;
  }
  const sill=nurserySill();
  site('nursery','Tansy’s Window','The old fig tree',sill,'Your first delivery. A little flying squirrel sleeps behind the round window above the fork.',
   nurseryApproach(),'nursery');
  site('crownFork','Royal Road Fork','Suncrown',{x:374,s:354,y:17},'Follow the river to Plover Point, or take the inn road west to Saltglass Quay.',
   {x:374,s:379,y:18.7,heading:PI},'district');
  for(const [i,[title,X,Z,Y]] of [['Royal Road',0,60,5],['Lion Gate',0,6,16],['Sun Court',0,-22,15],['Throne Room',0,-58,15],['Bell Lane',crownPlan.bells,crownPlan.parade-11,5],['Rose Gate',-57,0,12]].entries()){
   const p={x:x+X,s:s-Z,y:crownBase+Y};
   site('crownWalk'+i,title,'Suncrown',p,'Follow the street signs in the royal capital.',{...p,s:p.s-11,heading:0},'district');
  }
 }
 for(const [i,t] of r.towns.entries()){
  const wheel=t.landmark.endsWith('wheel'),heading=t.angle+t.side*PI/2;
  // Approach the painted axle from the open side of the race.
  const p=wheel?townWorld(t,t.side*(t.ground?5.38:1.58),0,t.ground+(t.ground?6.74:5.78)):
   townWorld(t,t.side*10.7,0,t.ground+8.5);
  const entry=(p,h,n)=>({x:p.x-n*sin(h),s:p.s-n*cos(h),y:p.y,heading:h});
  site('localSpot'+i,t.landmark,t.name,p,t.name+'’s landmark on the '+(t.side>0?'right':'left')+' bank as you fly up the main street.',entry(p,heading,22),'landmark');
  const lot=t.lots[0],q=townWorld(t,lot.x,lot.z,hallDeck(t,lot)+3.3),angle=t.angle+lot.angle+lot.d*PI/2;
  site('localDoor'+i,t.name+' '+trades[(i+r.id)%4],t.name,q,'Fly in under the striped awning and through the room to the other side.',entry(q,angle,townScale*lot.depth*.5+3.9),'shop');
 }
 for(const [i,[x,s,y,angle,kind,X,S,Y]] of postRoads[r.id].lots.entries()){
  if(kind==='home')continue;
  const p={x,s,y:y+2.64,angle:-angle},entry={x:X,s:S,y:Y+3.56,heading:atan2(x-X,s-S)};
  site('countryLot'+i,roadsideName(r.id,i),kind==='shop'?'Roadside shop':'Country estate',p,
   kind==='shop'?'Look for the striped canopy beside the road. The aisle runs straight through.':'Follow the carriage drive between the lamps to the open hall.',entry,'shop');
 }
 for(const a of localCalls(r.id)){
  const q=localPosition(a,r.id),track=railway.at(a.distance),h=atan2(a.sn,-a.c)+(a.side<0?PI:0);
  site('stop'+a.town,a.name+' Station','Sunwake Express',{...q,y:track.y+2.9},'Follow the lantern path into town or meet the next train from the platform.',
   {x:q.x-17*sin(h),s:q.s-17*cos(h),heading:h,y:track.y+4.4},'station');
 }
}
// Lay out the frontage from the lintel down. The enamel face uses the
// same aspect ratio as the painted atlas, including on rotated lots.
const signHalfHeight=width=>width*.112;
function shopFront(top,width,slope,fringe=0){
 const half=signHalfHeight(width),centre=top-half;
 const seam=centre-half-(width?.16:0),edge=seam-slope;
 return {width,height:2*half,centre,seam,edge,hem:edge-fringe};
}
// Hand-lettered double-sided plaques. A whole district uses one type atlas,
// one draw call and the same spelling as the map and arrival titles.
function signPainter(T,group,cols=2,rows=4,resolution=1){
 const page=document.createElement('canvas');page.width=cols*384*resolution;page.height=rows*86*resolution;
 const ctx=page.getContext('2d'),verts=[],uv=[];
 ctx.scale(resolution,resolution);
 const slots=new Map();
 function paint(name,tint,u,v){
  ctx.save();ctx.translate(u*384,v*86);
  // Fired enamel, scalloped brass inlay and two small compass roses.
  // Paint once into the existing atlas, including the bevel on the type.
  const gold=ctx.createLinearGradient(0,6,0,79);
  ['#9e5937','#ffeab3','#e8aa54','#ffd988','#894023'].forEach((c,i)=>gold.addColorStop(i/4,c));
  ctx.fillStyle='#352035';ctx.fillRect(0,0,384,86);
  ctx.fillStyle=gold;ctx.fillRect(4,4,376,78);
  ctx.fillStyle=tint;ctx.fillRect(7,7,370,72);
  const glass=ctx.createLinearGradient(0,7,0,79);
  ['#180b225c','#fff2ce2e','#fff7e20d','#190e2938','#100d2059'].forEach((c,i)=>glass.addColorStop(i/4,c));
  ctx.fillStyle=glass;ctx.fillRect(7,7,370,72);
  ctx.strokeStyle='#ffdb8f';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(23,11);ctx.lineTo(361,11);ctx.quadraticCurveTo(361,22,373,22);
  ctx.lineTo(373,64);ctx.quadraticCurveTo(361,64,361,75);ctx.lineTo(23,75);
  ctx.quadraticCurveTo(23,64,11,64);ctx.lineTo(11,22);ctx.quadraticCurveTo(23,22,23,11);ctx.stroke();
  for(const X of [28,356]){
   ctx.fillStyle=gold;
   for(const y of [24,62]){ctx.beginPath();ctx.arc(X,y,1.95,0,TAU);ctx.fill()}
   ctx.beginPath();
   for(let i=0;i<16;i++){
    const a=i*PI/8,r=i%2?.27:i%4?.55:1;
    ctx.lineTo(X+11*r*cos(a),43+15*r*sin(a));
   }
   ctx.closePath();ctx.fill();
  }
  ctx.textAlign='center';ctx.font='bold 43px Georgia';
  const label=name==='Station'?'S T A T I O N':name;
  ctx.fillStyle='#26142b';ctx.fillText(label,192,59,297);
  ctx.fillStyle='#fff2ce';ctx.fillText(label,192,56,297);
  ctx.restore();
 }
 function sign(name,x,y,z,w,angle=0,tint='#204355',depth=0){
  const key=tint+'|'+name,slot=slots.get(key)??slots.size,u=slot%cols,v=floor(slot/cols);
  if(!slots.has(key)){slots.set(key,slot);paint(name,tint,u,v)}
  for(const side of [-1,1])for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   const L=dx*side*w*.5;
   verts.push(x+cos(angle)*L+side*depth*sin(angle),y+dy*signHalfHeight(w),z-sin(angle)*L+side*depth*cos(angle));
   uv.push((u+.5+.496*dx)/cols,1-(v+.5-.48*dy)/rows);
  }
 }
 function finish(){
  if(!slots.size)return;
  const geo=new T.BufferGeometry(),map=new T.CanvasTexture(page);
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mat=new T.MeshBasicMaterial({map});mat.userData.placards=true;
  const m=new T.Mesh(geo,mat);m.userData.letters=true;group.add(m);
 }
 return {sign,finish};
}
function streetNames(v,e){
 if(!layers.names||v.trainView||hasPrize(v,e)||!questRows.hidden)return;
 // Side-street addresses need not be map landmarks. Once inside, let the
 // actual room own the nameplate, including when entering via a window.
 const room=shopAt(v,e);
 if(room&&e.swoopView>.1)return;
 let best=Infinity,place=room?.site,point;
 if(!room)for(const a of v.sights){
  if(a.way==='district'&&a.name===v.street?.name)continue;
  if(!a.way&&a.folio==null&&a.roost==null&&a.layer!=='falls'&&a.town==null&&a.id!=='wren-pier')continue;
  const p=a.points[0],dx=p.x-e.x,ds=p.s-e.s;
  if(abs(dx)>84||abs(ds)>84)continue;
  const range=hypot(dx,ds,p.y-e.y),shop=a.way==='shop';
  if(a.inn&&range>8)continue; // Let the painted sign take over.
  if(range>(shop?17:a.way==='district'?24:80))continue;
  const q=world.locate({...p,y:p.y+(shop?2.16:a.way?3:4)});
  const inside=range<(shop?5.1:7.5);
  if(!inside&&(q.depth<1||q.x<w*.12||q.x>w*.88||q.y<h*.04||q.y>h*.7))continue;
  const score=inside?range-10:range+.039*abs(q.x-w*.5)+(a===v.pin?-3:0);
  if(score<best){best=score;place=a;point=inside?null:q}
 }
 if(!place||v.pin===place||v.say&&e.age-v.say.at<(compactFlight()?min(v.say.duration,3):v.say.duration))return;
 // Leave the painted name unobstructed from the street. Retain the
 // clickable indoor label and directions on approaches from the side.
 if(point&&place.shop){
  const {p,heading,A,B}=place.shop,dx=p.x-e.x,ds=p.s-e.s;
  const depth=dx*sin(heading)+ds*cos(heading),side=dx*cos(heading)-ds*sin(heading);
  const outside=(place.bothFaces?abs(depth):depth)-A;
  if(outside>=0&&abs(side)<B+outside*.65)return;
 }
 const text=place.name;
 c.save();
 const size=clamp(h*.023,14,21);c.font='bold '+size+'px Georgia';c.textBaseline='middle';c.textAlign='center';
 const width=min(w*.47,c.measureText(text).width+34);
 const X=clamp(point?.x??w/2,width*.5+9,w-width*.5-9);
 const Y=clamp((point?.y??0)-13,max(68,h*.18),h*.41);
 if(X-width*.5<questHud.getBoundingClientRect().right+3&&Y<questHud.getBoundingClientRect().bottom+16||X+width*.5>w-115&&Y<122){c.restore();return}
 c.beginPath();c.roundRect(X-width*.5,Y-size*.94,width,size*1.88,12);
 if(room)talkSigns.push({site:place,x:X,y:Y,w:width*.5,h:size*.94});
 fill('#17243dd9');stroke('#f8d490b8',1.12);
 c.fillStyle='#fff3cf';c.fillText(text,X,Y+1,width-18);
 if(point){c.beginPath();c.moveTo(X-4,Y+size*.94);c.lineTo(X,Y+size*1.28);c.lineTo(X+4,Y+size*.94);fill('#ffce84')}
 c.restore();
}

function streetPlan(X,Y,k,e,radar=false){
 const z=region.id,ink='#95663e',paper='#fff2cf';
 const house=(x,s,w,h,angle=0)=>{
  place(X(x),Y(s),k,k,angle);
  rect(-w*.5,-h*.5,w,h,'#f2e3c2');rect(-w*.45,-h*.45,w*.9,h*.9,'#bb7856');
  rect(-w*.45,0,w*.9,h*.45,'#9c5346');c.restore();
 };
 c.save();
 for(const t of region.towns){
  if(radar&&hypot(e.x-t.x,e.s-t.s)>55/k+120)continue;
  if(radar&&k<.3){
   circle(X(t.x),Y(t.s),max(2,30*k),'#c48552','#ffe7b4',1.3);
   continue;
  }
  const a=townWorld(t,0,-53),b=townWorld(t,0,53);
  if(!t.ground)line(X(a.x),Y(a.s),X(b.x),Y(b.s),'#5fa6bc',k*18);
  for(const l of t.lots){
   const p=townWorld(t,l.x,l.z);house(p.x,p.s,l.depth*2,l.width*2,t.angle+l.angle);
  }
 }
 if(!z){
  const [x,s]=wonderSurvey[0][0];
  const back=Y(s+crownPlan.curtain);
  rect(X(x-82),back,k*164,k*crownPlan.curtain,'#dbc696');
  rect(X(x-30),Y(s+68),60*k,34*k,'#af6958');
  for(const d of [-1,1]){
   line(X(x+d*82),Y(s),X(x+d*82),back,ink,5*k);
   line(X(x),back,X(x+d*82),back,ink,5*k);
   line(X(x+9*d),Y(s),X(x+82*d),Y(s),ink,6*k);
   for(const n of [15,43,82])circle(X(x+n*d),Y(s),k*6.7,'#904942');
  }
  if(!radar||k>.3)for(const l of crownLots())house(x+l.x,s-l.z,l.w,l.depth);
 }
 c.lineCap=c.lineJoin='round';
 for(const {path,kind,length} of streetDirectory(region).roads){
  if(kind==='road'||kind==='trail'||kind==='bridge')continue;
  if(kind==='station'&&!layers.rail&&(radar||!layers.streets))continue;
  if(radar&&(k<.3&&kind!=='station'||hypot(e.x-path[0][0],e.s-path[0][1])>64/k+length))continue;
  if(kind==='dock'&&k<1)continue;
  c.beginPath();
  const stride=radar?4:1;
  for(let i=0;i<path.length-1;i+=stride)c.lineTo(X(path[i][0]),Y(path[i][1]));
  c.lineTo(X(path.at(-1)[0]),Y(path.at(-1)[1]));
  const width=max(radar?.68:1.8,2*path[0][3]*k);
  stroke('#955f48',width+(radar?.85:1.65));stroke(paper,width);
 }
 c.restore();
}
function chartScale(){
 const units=localScale>=8?100:localScale>=4?250:localScale>1?500:1000;
 const length=units*mapScale/chartMetres;
 c.save();rect(403,918,194,69,'#17344cef');
 c.font='bold 27px system-ui';c.fillStyle='#fff1cb';c.textAlign='center';c.textBaseline='middle';
 c.fillText(units===1000?'1 km':units+' m',500,941);
 const a=min(83,length*.5);
 line(500-a,969,500+a,969,'#fff5d9',4);
 for(const x of [500-a,500+a])line(x,960,x,976,'#fff5d9',4);c.restore();
}
