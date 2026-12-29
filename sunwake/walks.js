// The rendered walkway is authoritative. Bake each neighbour's stroll
// once in world coordinates (including the doubled scale of a town).
// No frame integration, persistent crowd data or multiplayer packets.
const walkingRange=166;
// Each stop has a position and a task to look at. Build the rounds once.
// A paused game or a late arrival can sample them at any railway time.
function workRounds(seed,height,stops){
 const dice=random(seed),order=[0,1,2];
 if(dice()<.5)order.reverse();
 // Mix short hops and trips across the room, with no repeated stop
 // even where the schedule loops.
 for(let j=3;j<8;j++){
  const next=(order[j-1]+1+(dice()<.5?1:0))%3;
  order.push(j===7&&next===order[0]?3-order[0]-order[j-1]:next);
 }
 const blend=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t;
 let period=0;
 const legs=order.map((j,k)=>{
  const a=stops[j],b=stops[order[(k+1)%order.length]];
  const dx=b.x-a.x,ds=b.s-a.s,len=hypot(dx,ds);
  const steps=max(1,round(len/(height*.49)));
  const rest=2.3+dice()*4.6,travel=.53+max(.83,len/(height*(.44+dice()*.14)));
  const start=period;
  period+=rest+travel+1.16;
  return {a,b,steps,rest,travel,start,end:period,yaw:atan2(dx,-ds),pitch:len/steps/height};
 });
 const phase=period*dice();
 return clock=>{
  const t=quiet?0:((clock+phase)%period+period)%period;
  const {a,b,steps,rest,travel,start,yaw,pitch}=legs.find(l=>l.end>t);
  const age=t-start-rest-.58,dt=clamp(age,0,travel);
  const ease=.41,rate=1/(travel-ease),tail=travel-dt;
  const u=rate*(dt<ease?.5*dt*dt/ease:tail<ease?travel-ease-.5*tail*tail/ease:dt-ease*.5);
  const weight=min(1,dt/ease,tail/ease);
  const facing=age<0?blend(a.yaw,yaw,ramp(-.58,0,age)):blend(yaw,b.yaw,ramp(travel,travel+.58,age));
  const settled=ramp(0,.48,t-start)*ramp(-.58,-1.06,age);
  return {x:mix(a.x,b.x,u),s:mix(a.s,b.s,u),y:mix(a.y,b.y,u),yaw:facing,
   cycle:.25+u*steps,weight,pitch,grade:0,settled:quiet?1:settled,
   working:a.work&&!quiet?settled:0};
 };
}
function walkLeg(curve,h,dice,back){
 const nodes=[],dist=[0];
 let length=0;
 for(let i=0;i<=80;i++){
  const p=curve(back?1-i/80:i/80,back),a=nodes[i-1];
  if(a){
   length+=hypot(p.x-a.x,p.s-a.s);
   dist.push(length);
  }
  nodes.push(p);
 }
 function at(d){
  let low=0,high=80;
  while(high-low>1){
   const m=(low+high)>>1;
   if(dist[m]<d)low=m;else high=m;
  }
  const f=clamp((d-dist[low])/(dist[high]-dist[low])),a=nodes[low],b=nodes[high];
  return {x:mix(a.x,b.x,f),s:mix(a.s,b.s,f),y:mix(a.y,b.y,f)};
 }
 // Whole strides let both shoes settle together at either end. A short
 // ease at each end leaves the middle free for a comfortable even pace.
 const pitch=length/max(2,round(length/(h*(.54+dice()*.105))));
 const speed=pitch*(.87+.21*dice()),ease=.74;
 const duration=length/speed+ease;
 const rest=2.4+4*dice(),pivot=dice()>.5?1:-1;
 function sample(local){
  const age=clamp(local,0,duration),end=duration-age;
  const speedRatio=min(1,age/ease,end/ease);
  const moved=age<ease?speed*age*age/(2*ease):end<ease?length-speed*end*end/(2*ease):speed*(age-ease*.5);
  const d=moved,q=at(d);
  const a=at(d-.26*h),b=at(d+.26*h);
  const pause=max(0,local-duration);
  // One step to look into the shop, linger, then two steps to turn away.
  q.pivot=pivot*(ramp(.01,.74,pause)+2*ramp(rest-1.37,rest-.06,pause));
  q.yaw=atan2(b.x-a.x,a.s-b.s)+q.pivot*PI/3;
  q.grade=clamp((b.y-a.y)/max(.01,hypot(b.x-a.x,b.s-a.s)),-.42,.42);
  q.cycle=moved/pitch+.25;q.pitch=pitch/h;q.weight=speedRatio;
  return q;
 }
 return {sample,duration:duration+rest};
}
function stroll(seed,h,curve){
 const dice=random(seed*9371+19);
 const out=walkLeg(curve,h,dice,false),home=walkLeg(curve,h,dice,true);
 const period=out.duration+home.duration,start=period*dice();
 return clock=>{
  const t=(start+clock)%period;
  return t<out.duration?out.sample(t):home.sample(t-out.duration);
 };
}
function neighbourhood(r){
 const paths=[];
 function path(seed,h,coat,curve){
  const centre=curve(.5);
  paths.push({centre,seed,h,coat,pose:stroll(seed,h,curve)});
 }
 for(const [j,t] of r.towns.entries()){
  const water=!t.ground;
  for(const side of [-1,1])for(let i=0;i<4;i++){
   const seed=41+17*j+2*i+(side>0?3:0)+r.id*113;
   const k=seed*2.17,from=-47+24*i+.92*sin(k),to=-27+24*i+.8*cos(k);
   // Separate errands along each side of the street. Follow the same
   // bends as the paving stones, or stay between the ropes and the lamps.
   path(seed,1.88+.163*(seed%4),(seed+j)%4,(u,back)=>{
    const z=mix(from,to,u);
    const sway=.64*sin(k+u*7.1)+.36*sin(3*k-u*12.3)+(back?.44:-.44)*sin(PI*u)**2;
    const x=water?side*(quayLine(t,side,z)+.176*sway):
     streetBend(t,z)+side*(1.35+.68*sway);
    return townWorld(t,x,z,t.ground+townScale*(water?1.01:.041)+.007);
   });
  }
  // One traveller takes the arched crossing rather than following the canal.
  if(water){
   const left=-quayLine(t,-1,-25)+.53,right=quayLine(t,1,-25)-.53;
   path(501+j+71*r.id,1.86,(j+2)%4,u=>{
    const f=mix(.058,.942,u);
    return townWorld(t,mix(left,right,f),-25+.33*sin(6*u),townScale*(1.06+1.93*sin(PI*f)));
   });
  }
 }
 if(!r.id){
  const [X,S]=wonderSurvey[0][0];
  const royal=(x,z)=>({x:X+x,s:S-z,y:localGround(0,X+x,S-z)+.008});
  for(const d of [-1,1]){
   for(let i=0;i<4;i++){
    const seed=24+2*i+(d>0?1:0);
    path(seed,1.75+.16*(seed%4),seed%4,(u,back)=>{
     const z=11+i*24+20.6*u;
     return royal(d*(3.86+1.38*sin(z*.22+seed)+.89*cos(z*.41-seed)+(back?.84:-.84)*sin(PI*u)**2),z);
    });
   }
   for(let i=0;i<3;i++){
    const seed=80+i+(d>0?3:0);
    path(seed,1.93+.12*(seed%3),seed%4,u=>{
     const x=d*(9+21*i+17.9*u);
     return royal(x,84.65+1.45*sin(.28*x+i)+.63*sin(.62*x+i));
    });
   }
  }
 }
 const post=bellPosts[r.id];
 if(post){
  const y=wonderRise(r.id,post.j)+1.247;
  const court=(x,z)=>({x:post.x+x,s:post.s-z,y});
  // Leave the central fly-through clear. One runner collects letters at
  // the window, one tends the far gate, a visitor follows the public road.
  path(330+r.id*5,1.89,0,(u,back)=>court(2.86+5.48*u+.22*sin(u*PI),8.09+.44*cos(PI*u)*(back?1:-1)));
  path(441+r.id*5,2.16,1,(u,back)=>court(-3.29+.38*sin(u*8)+(back?.33:0),-16.28+25*u));
  // The carrier goes to meet the next mail run on the actual approach.
  // Sample the grade at bake time just like a farm lane. The flagstones
  // take over from the terrain at the lip of the court.
  const lane=bellApproach(r.id),side=Math.sign(lane[0][1]-post.s);
  const nodes=[[post.x+2.68,post.s-side*2,0],[post.x+2.19,post.s+side*13,15]];
  for(const [x,s] of lane){
   const [X,S,d]=nodes.at(-1);
   nodes.push([x,s,d+hypot(x-X,s-S)]);
   if(nodes.at(-1)[2]>48)break;
  }
  path(503+r.id*5,1.65,3,(u,back)=>{
   const d=u*nodes.at(-1)[2];
   let i=1;
   while(i<nodes.length-1&&d>nodes[i][2])i++;
   const [x,s,p]=nodes[i-1],[X,S,P]=nodes[i],k=(d-p)/(P-p);
   const east=mix(x,X,k)+.22*cos(u*14)+(back?.18:0),north=mix(s,S,k);
   const paved=abs(east-post.x)<5.27&&abs(north-post.s)<20.04;
   return {x:east,s:north,y:paved?y:localGround(r.id,east,north)+.01};
  });
 }
 const inn=r.hollows[1];
 if(inn?.style==='inn')for(const side of [-1,1]){
  path(214+side,2.03+.12*side,side+1,u=>{
   const x=side*(3.17+.54*sin(5.68*u+side)),z=mix(-7.6,7.3,u);
   return {x:inn.x+x*inn.cs-z*inn.sn,s:inn.s-x*inn.sn-z*inn.cs,y:inn.base+.74};
  });
 }
 for(const [i,[x,s,y,a,kind]] of postRoads[r.id].lots.entries()){
  if(kind==='shop'||kind==='estate')continue;
  path(191+i*53+r.id*137,1.86,i%4,u=>{
   const across=1.48+.58*sin(u*5.11+i),along=5.45+3.43*u;
   const X=x+cos(a)*across+sin(a)*along,S=s+sin(a)*across-cos(a)*along;
   return {x:X,s:S,y:localGround(r.id,X,S)+.008};
  });
 }
 return paths;
}
