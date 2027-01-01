// A single continuous post line in survey space. The order of the
// stations is the order of the letters. The first arch in each region
// has a straight bore so the rails line up exactly on both sides.
const postOffset=id=>id%2?7.5:-7.5;
const railStops=waters.map((r,id)=>{
 const [x,s,a]=r.spans[0],direction=id===0||id>5?-1:1;
 return {...surveyPosition({x,s},id),id,side:direction,offset:direction*postOffset(id),name:seas[id].short+' Post',c:direction*cos(a),sn:-direction*sin(a)};
});
// Survey in each valley's own coordinates. Pairs are bends, triples are
// [village, bearing from east, platform side]. null is the existing viaduct.
// Place the railway outside the last houses, with the platform facing town.
const valleyRail=[
 [[380,-389],[1,127,-1],[192,-62],[304,84],[24,90,1],[320,433],[148,416],[30,248],null,[0,152,-1],[-310,235]],
 [[-331,-431],[-398,-267],[1,-21,1],[-45,-418],null,[244,-245],[195,-48],[0,115,-1],[20,282]],
 [[-224,-312],null,[240,-260],[255,-92],[80,-44],[0,158,-1],[-254,74],[1,29,-1],[220,234]],
 [[-366,195],[1,-10,1],[0,-46,1],[87,-57],[-93,-189],null,[165,-451],[2,62,1],[301,34]],
 [[-244,303],[1,-28,-1],[170,99],[124,-99],[0,-158,1],[-142,-156],[-300,-99],[-388,-228],[-248,-347],[-121,-211],null,[266,-381]],
 [[191,207],[0,-148,-1],[-133,-95],[-336,-68],[-408,-223],[-248,-198],null,[156,-372]],
 [[-282,317],[1,-39,-1],[0,5,1],[298,-23],[2,-167,-1],null,[-98,-434],[3,154,-1]],
 [[304,-354],null,[-106,-166],[0,103,-1],[-80,115],[1,28,1],[260,392],[55,496]],
 [[354,-437],null,[-10,-138],[0,110,-1],[1,128,-1],[-206,391],[45,505],[298,212],[2,-77,-1],[338,-271],[525,-154]],
 [[328,-401],null,[-92,-257],[1,117,1],[-226,35],[0,38,1],[141,316],[66,529]]
];
const railVia=[
 [[-267,448],[-217,782],[-314,975]],
 [[321,1995],[729,2100],[1088,2316]],
 [[1924,2843],[2193,2672]],
 [[3413,2534],[3903,2841]],
 [[5111,2248],[5690,2028],[5982,1866]],
 [[6002,866],[5828,679],[5318,432]],
 [[4840,-512],[4471,-1223]],
 [[3481,-652],[3103,-748],[2572,-973]],
 [[2468,-318],[3024,-294],[3431,-82]],
 [[2688,1214],[2027,1060],[1223,710],[723,217],[561,-290]]
];
const railCalls=[];
function surveyNodes(){
 const nodes=[];
 for(const r of waters){
  for(const mark of valleyRail[r.id]){
   if(mark?.length===2){nodes.push(surveyPosition({x:mark[0]*1.46,s:mark[1]*1.46},r.id));continue}
   let stop=railStops[r.id];
   if(mark){
    const [town,angle,side]=mark,c=cos(angle*PI/180),sn=sin(angle*PI/180);
    if(town===24){
     const [x,s]=wonderSurvey[0][0];
     stop={...surveyPosition({x:x+105,s:s-84},0),id:0,town,side,c,sn,capital:true,name:'Suncrown'};
    }else{
    const t=r.towns[town];
    const centre=surveyPosition(t,r.id);
    // An end-on platform needs room to descend outside the high street,
    // even when the last houses stop well short of the town boundary.
    const endOn=abs(t.cs*sn+t.sn*c)<.15;
    const reach=townScale*max(endOn?69:0,9.5+max(...t.lots.map(l=>abs((t.cs*l.x-t.sn*l.z)*sn+(t.sn*l.x+t.cs*l.z)*c))));
    stop={x:centre.x+side*sn*reach,s:centre.s-side*c*reach,c,sn,side,town,id:r.id,name:t.name};
    planConnection(t,stop);
    }
   }
   const run=mark?88:64;
   for(const d of [-run,0,run])nodes.push({x:stop.x+stop.c*d,s:stop.s+stop.sn*d,stop:d?null:stop});
  }
  for(const [x,s] of railVia[r.id])nodes.push({x:x*1.5,s:s*1.5});
 }
 const start=nodes.findIndex(a=>a.stop===railStops[0])-1;
 return [...nodes.slice(start),...nodes.slice(0,start)];
}
// Fit a low ruling grade to the *uncut* valleys. A summit can't haul
// the line uphill faster than 2.45%, in either direction. Fixed bridge
// decks and station clearances are lower constraints on the same slope.
function railwayProfile(points,length){
 const n=points.length-1,grade=.0245;
 const banks=new Float64Array(n),beds=new Float64Array(n);
 let call=0,hub=0;
 for(let i=0;i<n;i++){
  const p=points[i],d=p.distance;
  while(hub+1<railStops.length&&d>=railStops[hub+1].distance)hub++;
  while(call+1<railCalls.length&&d>=railCalls[call+1].distance)call++;
  const a=railCalls[call],b=railCalls[call+1]||railCalls[0];
  const behind=d-a.distance,ahead=(b.distance||length)-d,near=behind<ahead?a:b;
  p.stop=hub;p.call=call;p.gap=min(behind,ahead);
  p.hubGap=min(d-railStops[hub].distance,(railStops[hub+1]?.distance??length)-d);
  p.speed=mix(2.54,7.69,ramp(38,145,p.gap));
  p.land=uncutGround(p.x,p.s);
  beds[i]=clamp(p.land+1.6,4.5,express.head);
  const clearance=near.town==null?express.head:near.capital?crownBase+3.3:waters[near.id].towns[near.town].ground+5.2;
  banks[i]=max(clearance-grade*max(0,p.gap-43),express.head-grade*max(0,p.hubGap-81));
 }
 for(const dir of [1,-1]){
  for(let j=0;j<n*2;j++){
   const i=dir>0?j%n:n-1-j%n,k=(i-dir+n)%n;
   const delta=grade*(dir>0?points[k+1].distance-points[k].distance:points[i+1].distance-points[i].distance);
   beds[i]=min(beds[i],beds[k]+delta);banks[i]=max(banks[i],banks[k]-delta);
  }
 }
 // Symmetric smoothing rounds vertical transitions without changing the
 // pitch of a bridge or introducing a kink at the survey seam.
 const y=beds.map((v,i)=>max(v,banks[i]));
 for(let i=0;i<n;i++){
  let h=y[i]*16;
  // Work in actual distance, since points are spaced more closely on curves.
  for(const dir of [-1,1]){
   let k=i,start=0;
   for(let j=1;j<=15;j++){
    let next,span;
    for(;;){
     next=(k+n+dir)%n;
     span=dir===1?points[k+1].distance-points[k].distance:points[next+1].distance-points[next].distance;
     if(start+span>=2*j)break;
     start+=span;k=next;
    }
    h+=mix(y[k],y[next],(2*j-start)/span)*(16-j);
   }
  }
  const p=points[i],a=points[(i+n-1)%n],b=points[i+1];
  p.y=h/256;
  // Keep lateral acceleration low on the bends. Ease into those limits
  // from both directions before integrating the service timetable.
  const ux=p.x-a.x,us=p.s-a.s,vx=b.x-p.x,vs=b.s-p.s;
  const theta=abs(atan2(ux*vs-us*vx,ux*vx+us*vs));
  if(theta>.001)p.speed=min(p.speed,max(2.54,sqrt(.24*(hypot(ux,us)+hypot(vx,vs))/theta)));
 }
 for(const dir of [-1,1]){
  for(let j=0;j<n*2;j++){
   const i=dir>0?j%n:n-1-j%n,k=(i-dir+n)%n;
   const d=dir>0?points[k+1].distance-points[k].distance:points[i+1].distance-points[i].distance;
   points[i].speed=min(points[i].speed,sqrt(points[k].speed**2+.48*d));
  }
 }
 Object.assign(points[n],points[0],{distance:length});
 for(let i=0;i<=n;i++){
  const p=points[i],a=points[i-1];
  p.clock=i?a.clock+(p.distance-a.distance)*2/(p.speed+a.speed):0;
  if(p.distance===railCalls[p.call].distance)railCalls[p.call].clock=p.clock;
 }
 // Only cover sustained deep cuts. The station approaches, portals and
 // shallow saddles stay open to daylight.
 let start=0;
 for(let i=0;i<=n;i++){
  const p=points[i];
  if(p.land>p.y+6.1&&p.gap>59)continue;
  if(i>start+1&&points[i-1].distance-points[start].distance>=27){
   for(let k=start;k<i-1;k++)points[k].bore=true;
  }
  start=i+1;
 }
}
// Reserve the swept rail corridor before computing the grade.
function reserveRailway(points){
 for(const r of waters){
  const rail=r.railSamples=[];
  for(const p of points){
   const a=localPosition(p,r.id);
   if(abs(a.x-6)<620&&abs(a.s-35)<720)rail.push(a);
  }
  // The centreline is fixed now, but the terrain underneath it isn't.
  planBackwaters(r);
  const features=[...r.falls,...r.islands];
  for(const f of features){
   const index=r.falls.indexOf(f),clear=index>=0?20:15*(f[5]||1);
   const [x,s]=f;
   if(!nearRail(r,x,s,clear))continue;
   for(let j=1;j<320;j++){
    const a=j*2.399963,d=5*sqrt(j),X=x+d*cos(a),S=s+d*sin(a);
    if(nearRail(r,X,S,clear)||inWonder(r,X,S)||abs(X-6)>528||abs(S-35)>614)continue;
    if(r.towns.some(t=>onTownPlot(t,X,S,22))||r.hollows.some(t=>hypot(t.x-X,t.s-S)<34))continue;
    if(features.some(p=>p!==f&&hypot(X-p[0],S-p[1])<35)||r.spans.some(p=>hypot(X-p[0],S-p[1])<38))continue;
    f[0]=X;f[1]=S;
    // The spring also shapes the hill, channel and plunge pool. Rebuild
    // its profile here, before either the rails or terrain are graded.
    if(index>=0)r.sources[index]=springProfile(r.id,f,index);
    break;
   }
  }
  planIslandBanks(r);
 }
}
function nearRail(r,x,s,R){
 return r.railSamples.some(a=>abs(x-a.x)<R&&abs(s-a.s)<R&&(x-a.x)**2+(s-a.s)**2<R*R);
}
function onTownPlot(t,x,s,radius){
 const X=(x-t.x)*t.cs-(s-t.s)*t.sn,Z=-(x-t.x)*t.sn-(s-t.s)*t.cs;
 return abs(X)<52+radius&&abs(Z)<108+radius||t.walk?.some(p=>(X-p.x*townScale)**2+(Z-p.z*townScale)**2<radius*radius);
}
// Running time is measured by the original grade and curvature profile.
// A clock with fixed headways inserts smooth deceleration and departure
// around each platform. Two coaches straddle the platform centre.
function servicePlan(runLength,runTime,runDistance,wrap,interval=120,calls=railCalls){
 const ease=6;
 let extra=0;
 for(const call of calls){
  call.hold=call.capital?16:call.town==null?10:12;
  call.berth=call.distance+(call.offset||0)+express.pitch*1.5;
  call.run=runTime(call.berth);
  extra+=ease+call.hold;
 }
 // Round up to a whole number of trains. Share spare time across all
 // cruise sections, keeping a normal glider just faster than the Express.
 const count=Math.ceil((runLength/.97+extra)/interval),period=count*interval;
 const pace=runLength/(period-extra);
 let shift=0;
 for(const call of calls){
  call.arrive=call.run/pace+shift+ease/2;
  call.depart=call.arrive+call.hold;
  shift+=call.hold+ease;
 }
 // Integral of smoothstep. Both velocity and acceleration reach zero
 // at the platform. The braking curve is the reverse of departure.
 function motion(clock){
  const t=wrap(clock,period);
  let lo=0,hi=calls.length;
  while(lo<hi){
   const m=(lo+hi)>>1;
   if(t<calls[m].depart+ease)hi=m;else lo=m+1;
  }
  const call=calls[lo];
  if(!call||t<call.arrive-ease){
   const run=call?call.run+(t-call.arrive+ease/2)*pace:runLength+(t-period)*pace;
   return {distance:runDistance(max(0,run)),rate:pace};
  }
  const delta=t<call.arrive?t-call.arrive:max(0,t-call.depart);
  if(!delta){
   const age=t-call.arrive,remaining=call.depart-t;
   const open=ramp(.24,1.04,age)*ramp(.31,1.16,remaining);
   const steps=ramp(.06,.63,age)*ramp(.05,.72,remaining);
   return {distance:call.berth,rate:0,stop:{call,age,remaining,open,steps,side:call.side}};
  }
  const u=abs(delta)/ease;
  return {distance:runDistance(call.run+pace*delta*u*u*(1-u*.5)),rate:pace*smooth(u)};
 }
 // Invert only on bookings and save migration, with the first instant of
 // a stop as the canonical time for its exact position.
 function fromRun(seconds){
  let shift=0;
  for(const call of calls){
   const gap=seconds-call.run;
   if(abs(gap)<1e-9)return call.arrive;
   if(abs(gap)<pace*ease/2){
    let a=0,b=1;
    for(let k=0;k<33;k++){
     const u=(a+b)*.5;
     if(pace*ease*u*u*u*(1-u*.5)<abs(gap))a=u;else b=u;
    }
    return gap<0?call.arrive-ease*b:call.depart+ease*b;
   }
   if(gap<0)break;
   shift+=call.hold+ease;
  }
  return seconds/pace+shift;
 }
 for(const call of calls)call.clock=fromRun(runTime(call.distance));
 function legacyClock(time,index){
  const phase=wrap(time+index*runLength/round(runLength/52),runLength);
  return fromRun(phase)-index*interval;
 }
 // Restore a passenger by position on the loop, not by wall-clock time.
 // Old 45-second services outnumber the current fleet. Preserve dwell
 // progress at the platform and keep the same carriage on the new run.
 let previous;
 function restoreRide(ride){
  const old=ride?.seat?.index;
  if(!Number.isInteger(old)||old<0||!Number.isFinite(ride.clock)||![0,1,2].includes(ride.seat.j))return null;
  const index=old===0?0:1+(old-1)%(count-1);
  let clock;
  if(ride.line===4&&old<count)clock=ride.clock;
  else if(ride.line===3){
   previous??=servicePlan(runLength,runTime,runDistance,wrap,45,calls.map(c=>({...c})));
   if(old>=previous.count)return null;
   const before=previous.motion(ride.clock+old*previous.interval);
   const phase=before.stop?fromRun(before.stop.call.run)+before.stop.age:fromRun(runTime(before.distance));
   clock=phase-index*interval;
  }else if(ride.line===2&&old<round(runLength/52)){
   clock=legacyClock(ride.clock,old)+(old-index)*interval;
  }else return null;
  return {seat:{...ride.seat,index},clock};
 }
 return {period,count,interval,motion,legacyClock,restoreRide,distance:t=>motion(t).distance,timeAt:d=>fromRun(runTime(d))};
}
function makeRailSurvey(){
 const nodes=surveyNodes(),points=[],cells=new Map(),segments=[];
 const key=(x,s)=>floor(x/40)+512*floor(s/40);
 function put(x,s,stop){
  const a=points.at(-1),distance=a?a.distance+hypot(x-a.x,s-a.s):0;
  if(stop&&!railCalls.includes(stop)){stop.distance=distance;railCalls.push(stop)}
  points.push({x,s,distance});
 }
 const span=(a,b)=>hypot(b.x-a.x,b.s-a.s);
 const between=(a,b,t)=>({x:mix(a.x,b.x,t),s:mix(a.s,b.s,t)});
 // A post bridge owns a straight pair of rails through both portals.
 // Begin the easement beyond the rear arch and its projecting trim.
 const tangent=(a,b)=>a.stop?span(a,b)-(a.stop.town==null?express.postEnd+.3:12):span(a,b)*.48;
 function line(p,q){
  const n=Math.ceil(span(p,q)/2);
  for(let i=1;i<=n;i++)put(mix(p.x,q.x,i/n),mix(p.s,q.s,i/n),i===n?q.stop:null);
 }
 put(nodes[1].x,nodes[1].s,nodes[1].stop);
 for(let i=2;i<=nodes.length+1;i++){
  const a=nodes[(i-1)%nodes.length],b=nodes[i%nodes.length],c=nodes[(i+1)%nodes.length];
  if(b.stop){line(points.at(-1),b);continue}
  const dx=b.x-a.x,ds=b.s-a.s,ex=c.x-b.x,es=c.s-b.s;
  const turn=atan2(dx*es-ds*ex,dx*ex+ds*es);
  if(abs(turn)<.001){line(points.at(-1),b);continue}
  const k=Math.tan(abs(turn)/2);
  const L=min(158*k,tangent(a,b),tangent(c,b)),radius=L/k;
  const p=between(b,a,L/span(a,b)),sign=Math.sign(turn);
  line(points.at(-1),p);
  const angle=atan2(ds,dx)-sign*PI/2;
  const x=p.x-radius*cos(angle),s=p.s-radius*sin(angle);
  const count=Math.ceil(radius*abs(turn)/1.8);
  for(let j=1;j<=count;j++){
   const t=angle+turn*j/count;put(x+radius*cos(t),s+radius*sin(t));
  }
 }
 railStops[0].distance=0;
 const length=points.at(-1).distance;
 reserveRailway(points);
 railwayProfile(points,length);
 for(let i=0;i<points.length;i++){
  const p=points[i];
  if(i%2===0){
   const reach=p.gap<39?18:11;
   for(const dx of [-reach,reach])for(const ds of [-reach,reach]){
    const code=key(p.x+dx,p.s+ds);
    if(!cells.has(code))cells.set(code,new Set());
    cells.get(code).add(p);
   }
  }
 }
 const runLength=points.at(-1).clock;
 const wrap=(t,l)=>(t%l+l)%l;
 function locate(field,d){
  let l=0,r=points.length-1;
  while(r-l>1){const i=(l+r)>>1;if(points[i][field]>d)r=i;else l=i}
  const a=points[l],b=points[r],t=(d-a[field])/(b[field]-a[field]);
  return {a,b,t};
 }
 function at(d){
  const distance=wrap(d,length),{a,b,t}=locate('distance',distance);
  const dx=b.x-a.x,ds=b.s-a.s,L=hypot(dx,ds);
  return {x:mix(a.x,b.x,t),s:mix(a.s,b.s,t),y:mix(a.y,b.y,t),c:dx/L,sn:ds/L,
   grade:atan2(b.y-a.y,L),lineSpeed:L/(b.clock-a.clock),distance,from:a.stop,to:toNext(a.stop),call:a.call,bore:!!a.bore};
 }
 const hills=tunnelHills(points,at,key,cells);
 function runDistance(t){
  const v=locate('clock',wrap(t,runLength));return mix(v.a.distance,v.b.distance,v.t);
 }
 // Nearest track sample for scenic routing, in world coordinates.
 function trackside(x,s){
  const nearby=cells.get(key(x,s));
  if(!nearby)return null;
  let d2=100,track=null;
  for(const p of nearby){
   const d=(p.x-x)**2+(p.s-s)**2;
   if(d<d2){d2=d;track=p}
  }
  return track&&{d:sqrt(d2),y:track.y,tunnel:!!track.bore};
 }
 function railBed(x,s){
  const nearby=cells.get(key(x,s));if(!nearby)return Infinity;
  let high=Infinity;
  for(const p of nearby){
   const d=(x-p.x)**2+(s-p.s)**2;
   // Broaden station cuts so there is room for the platform, the
   // approach above the street and a clear exit on the opposite side.
   if(d>=324)continue;
   const apron=ramp(39,17,p.gap);
   high=min(high,p.y-1.85+44*ramp(20+88*apron,121+203*apron,d));
  }
  return high;
 }
 for(let i=0;i<points.length-1;i+=32)segments.push({start:i,end:min(i+32,points.length-1),mid:points[min(i+16,points.length-1)]});
 function runTime(d){
  const {a,b,t}=locate('distance',wrap(d,length));
  return mix(a.clock,b.clock,t);
 }
 return {points,segments,length,at,railBed,trackside,hills,wrap,...servicePlan(runLength,runTime,runDistance,wrap)};
}
const tunnelLip=u=>5.43-.55*clamp((u-2.7)/2.3);
// The railway still needs a low floor for the train and the glider. Restore
// the hill on the landscape's own survey, including its distant plots.
function tunnelHills(points,at,key,cells){
 const runs=new Map(),mouths=new Map(),crossings=new Map();
 const cell=(x,s)=>x+65536*s;
 function portal(p,sign){
  const {c,sn}=at(p.distance);
  const gate={x:p.x,s:p.s,y:p.y,c,sn,depth:(x,s)=>sign*((x-p.x)*c+(s-p.s)*sn),
   side:(x,s)=>(s-p.s)*c-(x-p.x)*sn};
  // Only squares pierced by the retaining wall need a split. Keep the
  // exact same plane on both sides of a tile boundary and through bends.
  const reach=landStep*(abs(c)+abs(sn))*.5;
  for(let x=floor(p.x/landStep)*landStep-14;x<p.x+14;x+=landStep)
   for(let s=floor(p.s/landStep)*landStep-14;s<p.s+14;s+=landStep){
    if(abs(gate.depth(x+1,s+1))<=reach&&abs(gate.side(x+1,s+1))<12)mouths.set(cell(x,s),gate);
   }
  return gate;
 }
 for(let i=0;i<points.length;i++){
  if(!points[i].bore)continue;
  const start=i;
  while(points[i].bore)i++;
  const enter=portal(points[start],1),exit=portal(points[i],-1);
  for(let j=start;j<=i;j+=2){
   const p=points[j],g=p.distance-points[start].distance<points[i].distance-p.distance?enter:exit;
   const sample={p,g,near:min(p.distance-points[start].distance,points[i].distance-p.distance)<16};
   for(const dx of [-16,16])for(const ds of [-16,16]){
    const id=key(p.x+dx,p.s+ds);
    if(!runs.has(id))runs.set(id,new Set());
    runs.get(id).add(sample);
   }
  }
 }
 // Preserve any separate stretch of open track running beside a bore.
 for(const [id,group] of runs){
  let lo=Infinity,hi=-Infinity;
  for(const {p} of group){lo=min(lo,p.distance);hi=max(hi,p.distance)}
  for(const p of cells.get(id)||[])if(!p.bore&&(p.distance>lo+48||p.distance<hi-48)){
   if(!crossings.has(id))crossings.set(id,[]);
   crossings.get(id).push(p);
  }
 }
 // At a stacked crossing the lower tunnel's rock ends under the upper
 // roadbed. Its clearance blocks must not fill the passage one level up.
 function overhead(p){
  let ceiling=Infinity;
  for(const a of runs.get(key(p.x,p.s))||[]){
   if(a.p.y>p.y+6.7&&(p.x-a.p.x)**2+(p.s-a.p.s)**2<16**2)
    ceiling=min(ceiling,a.p.y-1.2);
  }
  return ceiling;
 }
 function surface(x,s,base){
  const id=key(x,s),nearby=runs.get(id);
  if(!nearby)return base;
  let best=196,match,nearest=196,low=Infinity;
  for(const a of nearby){
   const d=(x-a.p.x)**2+(s-a.p.s)**2;
   if(d>=196)continue;
   nearest=min(nearest,d);
   low=min(low,a.p.y);
   // Honour the closer entrance even if another bore passes overhead.
   // Away from the portals only the higher route needs a surface.
   if(match&&abs(a.p.y-match.p.y)>6.7){
    const range=g=>min(49,(x-g.x)**2+(s-g.s)**2);
    const u=range(a.g),v=range(match.g);
    if(u>v||u===v&&a.p.y<match.p.y)continue;
   }else if(d>=best)continue;
   best=d;match=a;
  }
  if(!match)return base;
  const {p,g,near}=match,depth=near?g.depth(x,s):16;
  const side=near?abs(g.side(x,s)):sqrt(best);
  // Round the banks back towards the rails in front of the portal too.
  // The centre of the approach stays at track height.
  const amount=depth<0?ramp(-7,0,depth)*ramp(3.3,5,side):1;
  // A higher open track can still cross the roof of a lower tunnel.
  // Restore its own roadbed instead of exposing the cut down below.
  const stacked=depth<0&&p.y>low+6.7;
  if(!amount&&!stacked)return base;
  const lip=1-ramp(0,10,depth);
  const natural=uncutGround(x,s);
  // Ease the hillside down to the coping over several rows. At the
  // shoulders follow the slope, even if one side is much higher.
  const arch=mix(p.y,g.y,lip)+5.43;
  const cover=mix(natural,max(arch,natural),ramp(8,4,side));
  const h=mix(cover,g.y+tunnelLip(side),lip*ramp(10,5,side));
  let approach=stacked?natural:base,ceiling=Infinity;
  const open=crossings.get(id);
  if(open)for(const q of open){
   const d=(x-q.x)**2+(s-q.s)**2;
   if(d>=72)continue;
   const cut=q.y-1.85+44*ramp(20,72,d);
   if(abs(q.distance-p.distance)>48)ceiling=min(ceiling,cut);
   else if(stacked)approach=min(approach,cut);
  }
  const restored=min(ceiling,mix(approach,h,amount));
  return Math.fround(mix(base,restored,ramp(196,121,nearest)));
 }
 return {surface,overhead,portals:[...new Set(mouths.values())],mouth:(x,s)=>mouths.get(cell(x,s))};
}
const railway=makeRailSurvey();
let railClock=-10;
// No chase-dependent delays. A booked meeting, a passing train, the
// driver's wheels and a passenger in either coach keep the same clock.
const runningTrains=Array.from({length:railway.count},(_,index)=>({index}));
const serviceClock=index=>railClock+index*railway.interval;
const serviceAt=(index,dt=0)=>railway.distance(serviceClock(index)+dt);
let timetableAt;
function locateTrains(){
 if(timetableAt===railClock)return;
 timetableAt=railClock;
 for(const t of runningTrains){
  const {distance,rate}=railway.motion(serviceClock(t.index));
  Object.assign(t,railway.at(distance));
  t.lineSpeed*=rate;
 }
}
function advanceRailway(e,dt){
 if(!dt)return;
 railClock+=dt;
 // Only sound the platform bell and the last call within earshot.
 const here=surveyPosition(e);
 for(const call of railCalls){
  if(abs(call.x-here.x)>46||abs(call.s-here.s)>46)continue;
  const elapsed=railway.wrap(railClock-call.arrive,railway.interval);
  if(elapsed<dt)bell(6);
  if(elapsed>=call.hold-3&&elapsed<call.hold-3+dt)whistle(1);
 }
}
function trainsNear(x,s,range){
 const list=[];
 locateTrains();
 for(const car of runningTrains){
  if(abs(car.x-x)<range&&abs(car.s-s)<range)list.push(car);
 }
 return list;
}
function coachPose(index,j,dt=0){
 return coachAt(railway.motion(serviceClock(index)+dt),index,j);
}
function coachAt(pose,index,j){
 const d=pose.distance-j*express.pitch,p=railway.at(d);
 p.lineSpeed*=pose.rate;
 const fore=railway.at(d+1.47),aft=railway.at(d-1.47);
 const dx=fore.x-aft.x,ds=fore.s-aft.s,L=hypot(dx,ds);
 p.c=dx/L;p.sn=ds/L;p.grade=atan2(fore.y-aft.y,L);
 return {...p,...localPosition(p),index,j,stop:pose.stop};
}
function railFrame(a,x,z,y=0){
 return {x:a.x+a.c*x-a.sn*z,s:a.s+a.sn*x+a.c*z,y:a.y+express.centre+y+x*Math.tan(a.grade)};
}
function nearestStation(p){
 const a=railStops[p.stop],b=railStops[toNext(p.stop)];
 return railway.wrap(p.distance-a.distance,railway.length)<railway.wrap(b.distance-p.distance,railway.length)?a:b;
}
const townCalls=railCalls.filter(a=>a.town!=null);
const localCalls=id=>valleyRail[id].filter(m=>m?.length===3).map(([town])=>townCalls.find(a=>a.id===id&&a.town===town));
function comingTown(p){
 let i=p.call;
 do{i=(i+1)%railCalls.length}while(railCalls[i].town==null);
 return railCalls[i];
}
// Seconds until arrival. A negative value means the train is still
// alongside. Every platform uses this, including its waiting travellers.
function platformTime(call,minimum=0,clock=railClock){
 const {interval,wrap,count}=railway;
 const offset=call.arrive-clock;
 const slot=Math.ceil((offset+call.hold-minimum)/interval)-1;
 const delay=offset-slot*interval;
 return {index:wrap(slot,count),delay,remaining:delay+call.hold};
}
function rideTime(index){
 const clock=serviceClock(index);
 const {period,wrap}=railway;
 let station,wait=Infinity;
 for(const call of railCalls){
  const left=wrap(call.depart-clock,period);
  if(left>0&&left<wait){station=call;wait=left}
 }
 return {station,delay:wait-station.hold,remaining:wait};
}
function platformApproach(station){
 const {index,delay}=platformTime(station,3.5);
 // Start under the awning, facing the active door across the steps.
 const p=coachPose(index,1,max(0,delay)+.5);
 return {...railFrame(p,0,station.side*3.16,-.18),heading:atan2(p.sn,-p.c)+(station.side<0?PI:0),index,delay:max(0,delay)};
}
// Pick a visible approach ahead of a real train, without moving the
// train or touching its clock. Dodge the tunnel mouths themselves.
function trainApproach(){
 const station=railStops[region.id];
 let best=Infinity,entry;
 for(const {index} of runningTrains){
  const offset=railway.wrap(station.clock-serviceClock(index),railway.period);
  if(min(offset,railway.period-offset)>railway.interval*2.5)continue;
  for(const dir of [1,-1]){
   const p=coachPose(index,1,3.7),delta=hypot(p.x-region.spans[0][0],p.s-region.spans[0][1]);
   if(p.bore||p.lineSpeed<.35||delta>=best||delta>5.4&&delta<38)continue;
   if(railway.at(p.distance-7).bore||railway.at(p.distance+7).bore)continue;
   const pt=railFrame(p,0,-dir*7.3);
   if(localGround(region.id,pt.x,pt.s)>pt.y-1)continue;
   const entryAngle=atan2(-p.sn,p.c)+(dir===1?0:PI);
   entry={...pt,heading:entryAngle,index};best=delta;
  }
 }
 return entry;
}

// The terrain owns the hillside. Survey it for flight here and build just
// the masonry and the planting at each mouth with the rails.
function tunnelSections(T,sky,b,at){
 const rows=new Map();
 let planting;
 function ridge(d,edge){
  if(rows.has(d))return rows.get(d);
  const p=railway.at(d),coords=[];
  for(const z of [-12,-8,-5,-2.7,0,2.7,5,8,12]){
   const X=p.x-p.sn*z,S=p.s+p.c*z;
   const [x,,s]=at(d,0,z),u=abs(z);
   const h=edge?mix(p.y+tunnelLip(u),groundAt(X,S),ramp(5,10,u)):
    railway.hills.surface(X,S,groundAt(X,S));
   coords.push([x,h,s]);
  }
  rows.set(d,coords);return coords;
 }
 function bore(j,p,q){
  const f=p.distance,t=q.distance;
  // A single clearance volume spans up to four visual sections.
  // Keep joins at chunk boundaries, where streaming can start or end.
  if(j%4===0||!railway.points[j-1]?.bore){
   let k=j+1;
   while(k%4&&railway.points[k]?.bore)k++;
   const to=railway.points[k],length=to.distance-f;
   const mid=railway.at(f+length*.5),pos=localPosition(mid);
   const tunnel=flightShell(region.id,'bore'+j,pos.x,pos.s,mid.y,atan2(to.x-p.x,to.s-p.s));
   if(tunnel){
    const L=length+.12;
    tunnel.vault(0,0,2.32,L,i=>2.53+2.32*sin(i*PI/6),()=>5.43,6);
    for(const d of [-1,1])tunnel.block(d*2.53,0,.42,L,-1.87,5.43);
    tunnel.block(0,0,4.64,L,-1.2,-.11,'floor',-Math.tan(mid.grade),-Math.tan(mid.grade),true);
   }
  }
  const start=!railway.points[j-1]?.bore,end=!q.bore;
  const A=ridge(f,start),B=ridge(t,end);
  // Keep a second flight level over the track, open below the crown.
  const dx=q.x-p.x,ds=q.s-p.s,L=hypot(dx,ds);
  const pos=localPosition({x:(p.x+q.x)/2,s:(p.s+q.s)/2});
  const ridgeShell=flightShell(region.id,'ridgeCap'+j,pos.x,pos.s,0,atan2(-ds,dx));
  // Project each vertex into this segment's frame. Adjacent cross
  // sections fan out through curves, so both ends matter at the seams.
  const along=r=>((r[0]-pos.x)*dx-(r[2]+pos.s)*ds)/L;
  const across=r=>((r[0]-pos.x)*ds+(r[2]+pos.s)*dx)/L;
  const limit=ridgeShell?railway.hills.overhead(p):Infinity;
  if(ridgeShell)for(let i=1;i<A.length;i++){
   const l=A[i-1],r=A[i],u=B[i-1],v=B[i];
   const left=min(across(r),across(v)),right=max(across(l),across(u)),z=(left+right)*.5;
   const from=min(along(l),along(r)),to=max(along(u),along(v));
   const slope=(max(l[1],u[1])-max(r[1],v[1]))/(right-left);
   const cap=k=>k[1]-slope*(across(k)-z);
   const top=max(cap(l),cap(r),cap(u),cap(v));
   const bottom=min(p.y,q.y)+(i===4||i===5?5.18:-3.1);
   const clipped=top+abs(slope)*(right-left)*.5>limit;
   ridgeShell.block((from+to)*.5,z,to-from+.015,right-left,bottom,clipped?limit:top,'rock',clipped?0:slope,0,true);
  }
  const arc=(d,i,r=2.32)=>at(d,2.53+r*sin(i*PI/12),r*cos(i*PI/12));
  // Keep the bond continuous across streaming boundaries. The same UV
  // sequence returns along the mirrored half of the painted stone plate.
  const u=i=>abs(i%4-2)*.5,a=u(j),c=u(j+1);
  railVault(b,(y,z)=>at(f,y,z),(y,z)=>at(t,y,z),2.32,2.53,12,a,c);
  const rib=j%5===0&&!start&&!end;
  if(rib){
   b.masonry(83);
   for(let i=0;i<12;i++){
    b.quad(arc(f-.18,i,2.225),arc(f-.18,i+1,2.225),arc(f+.18,i+1,2.225),arc(f+.18,i,2.225),i%2?'#bf8862':'#dba376');
    for(const d of [f-.18,f+.18])b.quad(arc(d,i,2.225),arc(d,i+1,2.225),arc(d,i+1,2.35),arc(d,i,2.35),'#a37161');
   }
   b.masonry(0);
  }
  for(const sign of [-1,1]){
   const point=(d,y,z=2.32)=>at(d,y,sign*z);
   b.inlay(point(f,2.53),point(f,-.26),point(t,-.26),point(t,2.53),58,1,a,0,c,'#88645a');
   b.masonry(38);
   b.quad(point(f,-.26),point(t,-.26),point(t,-2),point(f,-2),'#685057');
   // Stepped footing, service walk and a copper string course.
   const strip=(y,z,h,w,color)=>b.quad(point(f,y,z),point(t,y,z),point(t,h,w),point(f,h,w),color);
   strip(-1.92,1.37,-.26,1.37,'#685057');
   strip(-.26,1.37,-.26,2.32,'#ac866d');
   strip(-.26,2.18,.21,2.18,'#635561');
   b.masonry(0);
   strip(.21,2.18,.26,2.32,'#bc8854');
   strip(2.39,2.32,2.42,2.22,'#5c3740');
   strip(2.42,2.22,2.53,2.22,'#996043');
   strip(2.53,2.22,2.53,2.32,'#825444');
   if(rib){
    b.masonry(38);
    timber(b,point(f,.21,2.336),point(f,2.42,2.336),.36,'#ac7663',.276);
    b.masonry(0);
    timber(b,point(f,2.28,2.27),point(f,2.389,2.27),.46,'#ce9455',.38);
    timber(b,point(f,2.239,2.32),point(f,2.239,2.002),.078,'#84553b');
    railLantern(b,point(f,1.91,2.03),.79,region.id);
   }
  }
  for(const side of [-1,1]){
   if(side<0?!start:!end)continue;
   const d=side<0?f:t,coords=side<0?A:B;
   // Use the face's tangent even when the next rail section bends.
   const center=at(d,0),{c:cosine,sn}=railway.at(d);
   const P=(out,h,z)=>[center[0]+side*(cosine*out-sn*z),center[1]+h,center[2]-side*(sn*out+cosine*z)];
   b.masonry(38);
   const top=i=>at(d,5.43,2.32*cos(i*PI/12));
   for(let i=0;i<12;i++){
    b.quad(arc(d,i),arc(d,i+1),top(i+1),top(i),'#b5826d');
   }
   for(const sign of [-1,1]){
    const off=sign===1?5:3;
    // Close the reveal all the way to the surveyed hillside on both sides.
    b.quad(at(d,-4,sign*2.32),at(d,5.43,sign*2.32),coords[off],at(d,-4,sign*2.7),'#9b715e');
    const a=coords[off],w=coords[off+sign];
    b.quad(a,w,[w[0],center[1]-4,w[2]],[a[0],center[1]-4,a[2]],'#896455');
    b.quad(at(d,-1.92,sign*1.37),at(d,-.26,sign*1.37),at(d,-.26,sign*2.32),at(d,-1.92,sign*2.32),'#815b52');
   }
   b.masonry(0);
   railGate(b,P,2.32,2.53,5.43,-3.95,12,region.id);
   // Root each trailing patch on the actual sloping edge of the cut.
   // Only chunks with a mouth need a garden. The near leaves join the
   // same instanced batches as the rest of the hillside.
   planting??=woodland(T,sky,region.book,b,j+617);
   const rnd=random(1937+j*31+side),tones=underwood[region.id],angle=atan2(cosine*side,-sn*side);
   for(const sign of [-1,1]){
    for(const z of [4.18,4.74]){
     const h=tunnelLip(z);
     const size=.47+.49*rnd(),drop=min(h+.5,1.32+2.36*rnd());
     planting.bush(...P(.025,h-.12,z*sign*side),size,tones[1]);
     if(region.id===2)continue;
     planting.spray(...P(.144,h-drop*.46,z*sign*side),size*1.87,drop,tones[0],6,false,angle);
     if(rnd()<.54)planting.flowers(...P(.08,h+.21,z*sign*side),size*.8);
    }
   }
  }
 }
 function cap(m){
  if(planting)m.add(planting.mesh());
 }
 return {bore,cap};
}
function platformShell(call){
 const pos=localPosition(call,call.id),d=call.side;
 const shell=flightShell(call.id,'platform'+(call.town??'post'),pos.x,pos.s,railway.at(call.distance).y,atan2(-call.sn,call.c));
 if(!shell)return;
 const x=call.offset||0;
 shell.block(x,-3.07*d,10,3.78,-1.21,.289,'floor');
 const {end,half,z,base,eave,rise,deck}=stationRoof;
 for(const side of [-1,1]){
  shell.block(x,z*d+side*half/2,2*end,half,deck+base,deck+eave+rise/2,'roof',-side*rise/half,0,true);
 }
 if(call.town==null){
  const face=Math.sign(x);
  shell.block(face*10.635,-5.964*d,7.95,2,-.493,.307,'floor');
  shell.block(face*13.46,-4*d,1.92,1.91,-.48,.307,'floor');
  shell.block(face*16.96,-5.68*d,4.72,4.94,-16,.307,'floor');
  for(const z of [-4.036,-7.91])shell.block(face*16.83,z*d,4.46,.19,.307,3.54);
  shell.block(face*18.97,-6*d,.33,4.09,.307,3.54);
  shell.block(face*16.81,-5.958*d,5.14,4.76,3.36,3.61,'roof');
  shell.block(0,0,39,4.78,-.98,-.16,'floor');
  // The two post bridge portals are across the track. Leave the bore
  // open at both ends and catch the stone lining and the deck.
  const tunnel=flightShell(call.id,'postTunnel',pos.x,pos.s,express.head,atan2(call.c,call.sn));
  for(const side of [1,-1]){
   const z=side*(express.mouth+express.postBack)/2,depth=express.postBack-express.mouth;
   tunnel.vault(0,z,express.bore,depth,i=>2.418+express.bore*sin(i*PI/8),()=>express.vault,8);
   for(const k of [-1,1])tunnel.block(k*(express.bore+1.19),z,2.38,depth,-1.016,express.vault);
   tunnel.block(0,side*(19.5+express.postEnd)/2,2.89,express.postEnd-19.5,-.95,0,'floor');
  }
 }
}
// Each platform faces its own village. Centre the clock over the parcels
// and carry the deck down to the bank on pairs of braced posts.
function townPlatform(T,sky,call){
 const b=facets(T,true),p=railway.at(call.distance);
 b.expose(siteWear(call.id,call.distance,p.y<2));
 const instruments=postalPlatform(T,b,call);
 for(const d of [-1,1]){
  for(const z of [-1.73,-4.45]){
   const pt=railFrame(call,d*4*call.side,-z*call.side);
   const base=min(-1,groundAt(pt.x,pt.s)-p.y-1);
   b.post(d*4,base,z,.46,.29,-base,'#684549',8);
   b.masonry(38);
   b.drum(d*4,base,z,.59,.56,1.44,'#847078',8);
   b.masonry(19);
   timber(b,[d*4,-2.87,z],[d*1.8,-.42,z],.23,'#9c5743');
   b.masonry(0);
  }
 }
 const m=b.mesh(sky.rock),local=localPosition(call);
 m.position.set(local.x,p.y,-local.s);
 m.rotation.y=atan2(call.sn,call.c)+(call.side<0?PI:0);
 m.layers.enable(1);
 m.add(instruments);
 const g=new T.Group();g.add(m);
 g.userData.update=instruments.userData.update;
 if(region.id===call.id)g.add(stationLane(T,sky,call,p));
 return g;
}
// Stream only the trestles immediately around the pilot. Every beam,
// train axle and map sample is positioned on the same measured curve.
function makeRailway(T,scene,sky){
 const road=new T.Group(),live=new Map();
 scene.add(road);
 // Terrain retains the portal cut well beyond the detailed railway.
 // Keep a distant arch in shadow behind it, without adding to the
 // collision survey or covering a flyable opening at close range.
 const shade=facets(T);
 for(const side of [-1,1]){
  let x=0,h=4.85;
  for(const u of [1.16,2.01,2.32,2.7,5]){
   const y=u<2.32?2.53+sqrt(2.32**2-u*u):2.53;
   const pt=(v,r)=>[side*v,r,0];
   if(u<=2.32)shade.quad(pt(x,-2),pt(u,-2),pt(u,y),pt(x,h),'#312539');
   shade.quad(pt(x,u<=2.32?h:-2),pt(u,u<=2.32?y:-2),pt(u,tunnelLip(u)),pt(x,tunnelLip(x)),'#896656');
   x=u;h=y;
  }
 }
 const arch=shade.mesh(sky.rock),portals=[];
 let zone=-1,base=null,opening=false;
 const trains=[],stations=new Map();
 for(const call of railCalls)platformShell(call);
 function remove(m){
  road.remove(m);
  m.traverse(obj=>{obj.geometry?.dispose();if(obj.material?.map){obj.material.map.dispose();obj.material.dispose()}});
 }
 function piece(chunk){
  const b=facets(T),wood='#613946',brass='#ffbd57',iron='#4e4760',edge='#b48063';
  const loc=p=>{const q=localPosition(p);return [q.x,p.y,-q.s]};
  const at=(d,y,z=0)=>{
   const p=railway.at(d);
   return loc({x:p.x-p.sn*z,s:p.s+p.c*z,y:p.y+y});
  };
  const tunnels=tunnelSections(T,sky,b,at);
  // A through girder carries the rails over a lane. Keep both the
  // stone piers and the haunches of adjacent arches out of the opening.
  const spansRoad=p=>{
   const {x,s}=localPosition(p);
   return abs(x)<553&&abs(s)<641&&onRoad(region.id,x,s);
  };
  // Sweep the intrados and both decorated faces between neighbouring
  // piers on the track spline. The opening itself is empty flight space.
  // Decide from the graded terrain, including the sides of the bed.
  // Each pair of spans shares the same foot at the section boundary.
  const profile=new Map();
  function foundation(d){
   if(profile.has(d))return profile.get(d);
   const p=railway.at(d);
   const foot=side=>{
    const z=side*1.83,h=groundAt(p.x-p.sn*z,p.s+p.c*z);
    return at(d,min(-1.3,h-p.y-.89),z);
   };
   const pair=[foot(-1),foot(1)];
   pair.low=p.y-min(pair[0][1],pair[1][1])<4.67&&p.y-groundAt(p.x,p.s)<3.72;
   profile.set(d,pair);
   return pair;
  }
  function arcade(i,d){
   const pts=railway.points;
   if(!pts[i+7])return false;
   for(let k=i;k<=i+6;k++){
    const t=pts[k];
    if(spansRoad(t)||t.bore||t.y-groundAt(t.x,t.s)<5.55||t.gap<26.7)return false;
   }
   const end=(pts[i+6].distance+pts[i+7].distance)*.5;
   const R=(end-d)*.5;
   if(R<3.36||R>7.1)return false;
   const span=R-.795,H=min(5.68,span*.91),spring=-1.79-H;
   const sample=(k,f,side)=>at(d+R-(span+f)*cos(k*PI/16),spring+(H+f)*sin(k*PI/16),side);
   for(let k=0;k<16;k++){
    b.masonry(38);
    b.quad(sample(k,0,-1.13),sample(k,0,1.13),sample(k+1,0,1.13),sample(k+1,0,-1.13),'#6d4e5a');
    for(const side of [-1,1]){
     const rim=j=>sample(j,.524,side*1.13);
     const cap=j=>at(d+R-(span+.524)*cos(j*PI/16),-.927,side*1.13);
     b.quad(rim(k),cap(k),cap(k+1),rim(k+1),'#b98c81');
     const lip=(j,f)=>sample(j,f,side*1.185);
     b.masonry(0);
     b.quad(lip(k,0),lip(k+1,0),lip(k+1,.524),lip(k,.524),k%2?'#f2c498':'#deb283');
     b.quad(lip(k,.524),lip(k+1,.524),rim(k+1),rim(k),'#926558');
     b.quad(lip(k,0),lip(k+1,0),sample(k+1,0,side*1.13),sample(k,0,side*1.13),'#cf9871');
     b.masonry(38);
    }
   }
   b.masonry(0);
   return true;
  }
  for(let j=chunk.start;j<chunk.end;j++){
   const p=railway.points[j],q=railway.points[j+1],mid=(p.distance+q.distance)/2;
   const a=nearestStation(p);
   const delta=mid-a.distance;
   const dist=delta-round(delta/railway.length)*railway.length;
   const from=dist>0?max(p.distance,mid-dist+express.postEnd):p.distance;
   const to=dist<0?min(q.distance,mid-dist-express.postEnd):q.distance;
   if(to-from<.0001)continue;
   const [X,Y,Z]=at(from,0),[xx,yy,zz]=at(to,0);
   const railSpan=deckSection(region.id,'track'+j,X,-Z,Y,xx,-zz,yy,2.92,-.96,0);
   // Sweep each beam along a common cross section. Adjacent segments
   // meet along an edge even on tight curves, with no overlapping lids.
   const beam=(y,z,w,h,colour)=>{
    const ring=d=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,k])=>at(d,y+k*h*.5,z+i*w*.5));
    const A=ring(from),B=ring(to);
    for(let i=0;i<4;i++){
     const k=(i+1)%4;
     b.quad(A[i],B[i],B[k],A[k],colour);
    }
   };
   b.masonry(4);
   beam(-.59,0,2.89,.72,wood);
   for(const z of [-express.gauge,express.gauge]){
    beam(-.057,z,.142,.114,iron);
    beam(-.32,z*1.82,.109,.104,edge);
   }
   const ties=round((to-from)/.62);
   for(let i=0;i<ties;i++){
    const d=mix(from,to,(i+.5)/ties);
    timber(b,at(d,-.196,-1.171),at(d,-.196,1.171),.192,i===1?'#965a43':'#714538',.17);
   }
   b.masonry(0);
   if(!p.bore&&(spansRoad(p)||spansRoad(q))){
    for(const side of [-1,1]){
     beam(-.44,side*1.41,.16,.97,iron);
     beam(-.046,side*1.41,.23,.11,brass);
    }
    continue;
   }
   if(p.bore)tunnels.bore(j,p,q);
   const A=foundation(from),B=foundation(to);
   if(p.bore||A.low&&B.low){
    const lips=d=>[at(d,-.91,-1.399),at(d,-.91,1.399)];
    const U=lips(from),V=lips(to);
    b.masonry(38);
    for(let k=0;k<2;k++)b.quad(A[k],U[k],V[k],B[k],'#a57566');
    // Return masonry into the bank at each open end. Don't emit pairs
    // of touching caps at joints, even across streaming chunks.
    const filled=i=>{
     const a=railway.points[i],c=railway.points[i+1];
     return a&&c&&(a.bore||!spansRoad(a)&&!spansRoad(c)&&
       foundation(a.distance).low&&foundation(c.distance).low);
    };
    if(from!==p.distance||!filled(j-1))b.quad(A[0],A[1],U[1],U[0],'#8e635b');
    if(to!==q.distance||!filled(j+1))b.quad(B[0],V[0],V[1],B[1],'#8e635b');
    b.masonry(0);
    railSpan?.block(0,0,to-from,3.06,min(A[0][1],A[1][1],B[0][1],B[1][1])-(Y+yy)/2,-.9);
   }else if(j%6===0){
    const [x,y,z]=at(mid,-.86);
    const axis=railway.at(mid);
    const base=min(y-.71,groundAt(axis.x,axis.s)-1.38);
    const vault=arcade(j,mid);
    if(railSpan)railSpan.column(0,0,1.49,base-y-.86,-.86);
    b.masonry(38);
    b.drum(x,base,z,1.785,1.296,max(.5,y-base),vault?'#b58b82':'#83717a',10);
    b.drum(x,y-1.3,z,1.208,1.608,.74,edge,8);
    b.masonry(0);
    b.brass(x,y-.56,z,1.69,1.62,.52,iron,8);
    // A downlight on the visible face of each stone pier picks out the arch.
    if(vault)for(const side of [-1,1]){
     const [a,h,c]=at(mid,-2.47,side*1.56);
     b.glass(a,h,c,.17,.265,.46,'#ffde82',8);
     b.hood(a,h+.46,c,.32,.213,.19,iron,8);
     b.ember(a,h+.18,c,5.32,.91,region.id);
    }
    for(const sign of [-1,1]){
     if(!vault&&!spansRoad(railway.at(mid+sign*4.8))){
      b.masonry(19);
      timber(b,at(mid,max(base-axis.y+.21,-4.1)),at(mid+sign*4.8,-.79),.38,wood,.55);
      b.masonry(0);
     }
     const [X,Y,Z]=at(mid,-.35,1.34*sign);
     b.brass(X,Y,Z,.082,.065,1.15,iron,5);
     b.glass(X,Y+1.14,Z,.123,.141,.31,'#fff4a3',6);
     b.ember(X,Y+1.29,Z,4.72,1.24,region.id);
     b.drum(X,Y+1.39,Z,.214,.017,.19,brass,6);
    }
   }
  }
  const m=b.mesh(sky.track);m.layers.enable(1);tunnels.cap(m);road.add(m);return m;
 }
 function clear(){
  for(const m of live.values())remove(m);
  for(const m of stations.values())remove(m);
  stations.clear();
  live.clear();
  for(const m of trains)road.remove(m);
  trains.length=0;base=null;opening=false;
 }
 return (family,frame)=>{
  const title=mode==='home'&&family.bay&&!g.bay;
  road.visible=!!g.bay||title;
  if(!road.visible){if(base)clear();return}
  if(zone!==region.id||base!==family.crossings[0].userData.train){
   clear();zone=region.id;base=family.crossings[0].userData.train;
   for(const m of portals)road.remove(m);
   portals.length=0;
   for(const gate of railway.hills.portals){
    const p=localPosition(gate);
    if(abs(p.x)>seaExtent.halfWidth+450||abs(p.s)>seaExtent.halfLength+450)continue;
    const m=arch.clone();m.position.set(p.x,gate.y,-p.s);
    m.rotation.y=atan2(gate.c,-gate.sn);
    portals.push(m);road.add(m);
   }
  }
  // The opening inlet uses the real post bridge. Keep its connecting
  // spans with it, independent of the little drift of the title camera.
  const here=surveyPosition(title?bayHome:frame);
  sky.track.uniforms.trackPass.value=title?0:1;
  const centre=sky.U.horizon.value;
  for(const m of portals){
   const d=hypot(m.position.x-centre.x,m.position.z-centre.y);
   m.visible=!title&&d>102&&d<centre.z;
   if(m.visible)blendScenery(m,ramp(102,134,d)*ramp(centre.z,centre.z-88,d));
  }
  if(!title||!opening)for(const chunk of railway.segments){
   const mid=chunk.mid,near=title?min(mid.distance,railway.length-mid.distance)<222:
    (mid.x-here.x)**2+(mid.s-here.s)**2<252**2;
   const mesh=live.get(chunk);
   if(near&&!mesh)live.set(chunk,piece(chunk));
   if(!near&&mesh){remove(mesh);live.delete(chunk)}
  }
  if(title&&!opening){
   for(const m of stations.values())remove(m);
   stations.clear();
  }
  opening=title;
  base.visible=false;
  if(!title)for(const call of railCalls){
   if(call.town==null)continue;
   const d2=(call.x-here.x)**2+(call.s-here.s)**2,near=d2<211**2;
   const station=stations.get(call);
   if(near&&!station){
    const m=townPlatform(T,sky,call);road.add(m);stations.set(call,m);
   }else if(!near&&station){remove(station);stations.delete(call)}
   else if(station)station.userData.update();
   if(near)blendScenery(stations.get(call),ramp(211,145,sqrt(d2)));
  }
  // Run a single preview of the Whalesong approach, station stop and
  // departure. Both axles follow the surveyed bends past the portals.
  // Leave the player's timetable untouched, including during tea.
  const previewTime=title&&!teaVisit?(quiet?railStops[0].arrive+2:(time+36)%96-38):null;
  const preview=previewTime==null?null:railway.motion(previewTime);
  const post=family.crossings[0];
  if(post.visible)post.userData.updateBoard?.(previewTime??railClock);
  const services=preview?[{index:0,...railway.at(preview.distance)}]:
   title?[]:trainsNear(here.x,here.s,211);
  let closest=Infinity;
  if(!services.length)for(const o of sky.U.cars.value)o.x=1e5;
  for(let i=0;i<max(services.length,trains.length);i++){
   if(!services[i]){trains[i].visible=false;continue}
   const service=services[i],id=service.index;
   const dist=(service.x-here.x)**2+(service.s-here.s)**2;
   const shadow=dist<closest;
   if(shadow)closest=dist;
   if(!trains[i]){
    const train=base.clone();
    // Only permanent scenery belongs in the cached sunlight pass. A stale
    // carriage silhouette used to flash back across its own door panels.
    train.traverse(o=>o.layers.disable(1));
    train.position.set(0,0,0);
    train.children[0].add(train.children[3]);
    // Clones share one plume shader. Apply this engine's speed just
    // before its draw so an idling engine vents vertically at the stop.
    const plume=train.children[0].children.at(-1);
    plume.onBeforeRender=()=>{
     plume.material.uniforms.haul.value=plume.userData.haul;
     plume.material.uniformsNeedUpdate=true;
    };
    trains.push(train);road.add(train);
   }
   const train=trains[i];train.visible=true;
   blendScenery(train,title?1:ramp(211,145,sqrt(dist)));
   train.children.forEach((unit,j)=>{
    const p=preview?coachAt(preview,id,j):coachPose(id,j);
    if(shadow)sky.U.cars.value[j].set(p.x,-p.s,p.c,-p.sn);
    unit.visible=true;unit.position.set(p.x,p.y,-p.s);unit.rotation.set(0,atan2(p.sn,p.c),p.grade,'YXZ');
    if(j)settleDoors(unit,j,p.stop);
    const phase=-p.distance/.49;
    for(let k=0;k<(j?2:3);k++)unit.children[k].rotation.z=phase;
    if(j===0){
     unit.children[3].position.set(.232*cos(phase),.49+.232*sin(phase),0);
     const steam=unit.children.at(-1);
     steam.visible=!quiet;steam.material.uniforms.nozzle.value=0;
     steam.userData.haul=ramp(0,3.7,p.lineSpeed);
    }
   });
  }
  if(preview)return trains[0];
 };
}
function paintRailway(x,s,zoom,e,radar=false){
 if(!layers.rail)return;
 const origin=origins[region.id],plane=surveyPosition(e),limit=radar?55/zoom+51:650;
 const from=radar?plane:origin;
 const X=n=>x(n-origin.x+6),Y=n=>s(n-origin.s+35);
 c.save();
 if(!radar){storyRim(x,s,zoom);c.clip()}
 c.beginPath();
 for(const chunk of railway.segments){
  const p=chunk.mid;
  if(abs(p.x-from.x)>limit||abs(p.s-from.s)>limit)continue;
  for(let i=chunk.start;i<=chunk.end;i+=4){
   const v=railway.points[i];c[i===chunk.start?'moveTo':'lineTo'](X(v.x),Y(v.s));
  }
 }
 stroke('#3f2745',radar?2.75:6);c.setLineDash(radar?[2,2]:[5,5]);stroke('#ffd491',radar?1.5:3.5);c.setLineDash([]);
 for(const a of townCalls){
  if(abs(a.x-from.x)>limit||abs(a.s-from.s)>limit)continue;
  circle(X(a.x),Y(a.s),radar?3:8,'#ffe492','#442337',radar?1.4:3);
  if(!radar)circle(X(a.x),Y(a.s),4,'#c04e42');
 }
 for(const car of trainsNear(from.x,from.s,limit)){
  const x=X(car.x),y=Y(car.s),r=radar?4:8;
  place(x,y,r,r,-atan2(car.sn,car.c));
  shape('M-1 -.7H.55L1.32 0 .55 .7H-1Z','#ff6655','#fff5ca',.27);
  c.restore();
 }
 c.restore();
}
