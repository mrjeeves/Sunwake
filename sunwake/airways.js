// Choose a series of linked bends, rather than chasing whichever piece
// of road is closest this frame. The route's character is stable per leg.
function scenicLanes(id,x,s,ux,us,n,step,terrain,track,q){
 const seed=id*71+q.p.x*.072+q.p.s*.113+(q.index||0)*1.97;
 const coast=q.kind==='water'?2.6:1.18+.83*cos(seed);
 const express=q.kind==='ticket'?4.4:2.5+.96*sin(seed);
 const upland=.55+.27*sin(seed*5);
 const rows=[[{l:0,cost:0}]],cells=flightCharts.get(id)?.cells;
 const lanes=new Float32Array(n+1);
 for(let i=1;i<=n;i++){
  const row=[],d=i*step,previous=rows[i-1],width=min(12,step*.8*min(i,n-i));
  const drift=2.7*sin(d*.057+seed)+1.81*sin(d*.091-seed);
  for(let k=-floor(width/2);k<=floor(width/2);k++){
   const l=k*2,a=x+ux*d+us*l,b=s+us*d-ux*l;
   const h=terrain(a,b),road=roadBed(id).get(roadKey(a,b)),rail=track(a,b);
   let score=pow(h,.83)*upland+.018*(l-drift)**2;
   if(road?.clear)score-=2.8*ramp(2.55,-.2,road.rank??1.8);
   if(h<.045)score-=coast;
   if(rail)score-=express*ramp(4,0,abs(rail.d-4.5));
   // Prefer the lane between houses but allow an occasional rooftop.
   const group=cells?.get(roomCell(a,b));
   if(group)for(const p of group){
    if(p.max<h+.4||p.min>h+3)continue;
    const X=a-p.cx,S=b-p.cs;
    if(abs(p.c*X-p.n*S)<p.a+.6&&abs(p.n*X+p.c*S)<p.b+.6){score+=3.65;break}
   }
   let cost=Infinity,from;
   for(const other of previous){
    const gap=abs(l-other.l);
    if(gap>6)continue;
    const next=other.cost+gap*gap*.082;
    if(next<cost){cost=next;from=other}
   }
   row.push({l,cost:cost+score,from});
  }
  rows.push(row);
 }
 for(let i=n,a=rows[n][0];i>0;i--,a=a.from)lanes[i]=a.l;
 return i=>i<=0||i>=n?0:.17*lanes[i-1]+.66*lanes[i]+.17*lanes[i+1];
}

// When the pilot is already on a woodland bend, use its actual arc
// length. A sideways offset from a straight line can't follow a switchback.
function woodlandLead(id,e,X,S){
 const plan=postRoads[id];
 if(!plan.bends||e.y>localGround(id,e.x,e.s)+9)return;
 for(const [index,lo,hi] of plan.bends){
  const lane=plan.paths[index];
  function nearest(x,s){
   let gap=Infinity,at;
   for(let j=lo;j<hi;j++){
    const a=lane[j],b=lane[j+1],dx=b[0]-a[0],ds=b[1]-a[1];
    const t=clamp(((x-a[0])*dx+(s-a[1])*ds)/(dx*dx+ds*ds));
    const d=hypot(x-a[0]-t*dx,s-a[1]-t*ds);
    if(d<gap){gap=d;at=j+t}
   }
   return {gap,at};
  }
  const start=nearest(e.x,e.s);
  if(start.gap>lane[round(start.at)][3]+.4)continue;
  const end=nearest(X,S),dir=end.at>start.at?1:-1;
  const points=[{x:e.x,s:e.s,d:0}];
  function add(x,s){
   const a=points.at(-1),gap=hypot(x-a.x,s-a.s);
   if(gap>.01)points.push({x,s,d:a.d+gap});
  }
  for(let i=round(start.at)+dir;i*dir<=end.at*dir;i+=dir)add(lane[i][0],lane[i][1]);
  if(end.gap<=lane[round(end.at)][3])add(X,S);
  const tail=points.at(-1);
  if(tail.d<4||hypot(X-e.x,S-e.s)-hypot(X-tail.x,S-tail.s)<.44*tail.d)continue;
  return {...tail,at(d){
   let i=1;
   while(i<points.length-1&&points[i].d<d)i++;
   const a=points[i-1],b=points[i],t=(d-a.d)/(b.d-a.d);
   return {x:mix(a.x,b.x,t),s:mix(a.s,b.s,t)};
  }};
 }
}

// Project the trees into the same along/across frame as the flight. Do
// this before streaming, so a fast approach can't move an existing line.
function treeBends(v,x,s,ux,us,run,base){
 const id=v.region.id,trees=[];
 let first=run,last=0;
 function tree(X,S,r){
  const d=(X-x)*ux+(S-s)*us,l=(X-x)*us-(S-s)*ux;
  if(d< -r||d>run+r||abs(l)>17+r)return;
  // Someone starting beside a root can already be inside its buffer.
  // Allow a direct exit instead of snapping sideways to clear the ring.
  if((d<=0||d>=run)&&hypot(d<=0?d:d-run,l)<r+.81)return;
  trees.push({d,l,r});
  if(abs(base(clamp(d,0,run))-l)>1.42*r+.7)return;
  first=min(first,d-12-1.6*r);last=max(last,d+12+1.6*r);
 }
 // The root fans reach well beyond the trunk of a river elder. Never
 // treat the open space between it and the lantern tower as a wall.
 for(const p of v.byId.horizon.points){
  const {X,S}=riverBank(p,id,p.index%2?-1:1),H=elderHeight(id,p.index);
  tree(X,S,min(10,H*.28)+.62);
 }
 const wood=woodWalks[id];
 if(wood&&abs((wood.x-x)*us-(wood.s-s)*ux)<100){
  if(id){
   for(const {X,S,h} of treesOnWalk(id,wood))tree(X,S,.39+.092*h);
  }else{
   for(let i=0;i<bellTrunks.length;i+=3)
    tree(bellTrunks[i]*.1,392-bellTrunks[i+1]*.1,bellTrunks[i+2]*.1);
  }
 }
 if(first>=last)return;
 const from=max(0,first),to=min(run,last),n=Math.ceil(to-from);
 if(n<2)return;
 // The broad scenic survey has nine-unit spacing. Resolve only the
 // threatened reach more finely. Penalise the whole root disc, not
 // just the knot nearest the trunk. Both ends join the existing curve.
 const step=(to-from)/n,bed=roadBed(id),width=65,mid=32;
 const cost=new Float32Array(width),prev=new Float32Array(width);
 const back=new Uint8Array((n+1)*width),roots=new Float32Array(width);
 const start=base(from),end=base(to);
 prev.fill(Infinity);prev[round(start*2)+mid]=0;
 for(let i=1;i<=n;i++){
  const d=from+i*step,lane=base(d);
  roots.fill(0);
  for(const t of trees){
   const gap=abs(d-t.d),radius=t.r+.81;
   if(gap>radius)continue;
   const reach=sqrt(radius*radius-gap*gap);
   const lo=max(0,Math.ceil((t.l-reach)*2)+mid),hi=min(width-1,floor((t.l+reach)*2)+mid);
   for(let k=lo;k<=hi;k++){
    const u=(k-mid)*.5-t.l,margin=sqrt(gap*gap+u*u)-t.r;
    roots[k]+=margin<.31?1000+100*(.31-margin):6*(.81-margin);
   }
  }
  for(let k=0;k<width;k++){
   const l=(k-mid)*.5;
   let best=Infinity,link=k;
   for(let j=max(0,k-4);j<=min(width-1,k+4);j++){
    const score=prev[j]+.32*(j-k)**2;
    if(score<best){best=score;link=j}
   }
   back[i*width+k]=link;
   if(!Number.isFinite(best)){cost[k]=Infinity;continue}
   const a=x+ux*d+us*l,b=s+us*d-ux*l,road=bed.get(roadKey(a,b));
   // A graded road or a deck is the natural opening under the canopy.
   // Keep the scenic line's character when there isn't one nearby.
   const path=road?.clear?ramp(1.15,-2.4,road.rank??0):0;
   cost[k]=best+roots[k]+.036*(l-lane)**2-2.82*path;
  }
  prev.set(cost);
 }
 const bends=new Float32Array(n+1);
 for(let i=n,k=round(end*2)+mid;i>=0;i--){
  bends[i]=(k-mid)*.5;k=back[i*width+k];
 }
 bends[0]=start;bends[n]=end;
 // Ease the lateral shifts, preserving the free side of each root.
 for(let pass=0;pass<5;pass++)for(let i=1;i<n;i++){
  const d=from+i*step,l=.25*(bends[i-1]+2*bends[i]+bends[i+1]);
  if(!trees.some(t=>abs(d-t.d)<t.r+.22&&(t.d-d)**2+(t.l-l)**2<(t.r+.22)**2))bends[i]=l;
 }
 return d=>{
  if(d<=from||d>=to)return base(d);
  const t=(d-from)/step,i=min(n-1,floor(t)),f=t-i;
  const a=bends[i],b=bends[i+1],delta=b-a;
  const u=i?.5*(b-bends[i-1])-delta:0;
  const w=i+1<n?.5*(bends[i+2]-a)-delta:0;
  const l=mix(a,b,f)+clamp(f*(1-f)*((1-f)*u-f*w),-.07,.07);
  // Fade only the ends that rejoin a scenic curve, well outside the
  // root fan. Never soften the pilot's own launch or arrival clearance.
  const fade=min(from>0?(d-from)/7:1,to<run?(to-d)/7:1);
  return fade<1?mix(base(d),l,smooth(fade)):l;
 };
}

// A marker can sit inside a bole. End on its accessible side within
// reach, without moving the item, desk, or signed crossing of a gate.
function treeLanding(trees,e,p){
 if(!trees)return;
 function clear(x,s){
  const group=trees.get(roomCell(x,s));
  if(group)for(const a of group){
   if(p.y<a.lo-.16||p.y>a.hi+.16)continue;
   const h=clamp(p.y,a.lo,a.hi)-a.lo;
   if((x-a.x-a.dx*h)**2+(s-a.s-a.ds*h)**2<(a.r+a.dr*h+.18)**2)return false;
  }
  return true;
 }
 if(clear(p.x,p.s))return;
 const heading=atan2(e.x-p.x,e.s-p.s);
 for(let i=1;i<=9;i++)for(let j=0;j<12;j++){
  const a=heading+(j%2?-1:1)*Math.ceil(j*.5)*PI/6;
  const x=p.x+.16*i*sin(a),s=p.s+.16*i*cos(a);
  if(clear(x,s)){p.x=x;p.s=s;return}
 }
}
// The broad survey knows the landmark trees ahead of streaming. Check
// the actual flight height against every planted trunk as tiles arrive.
// Change only obstructed stretches, favouring the smallest lateral move.
// Never feed trees into the roof solver, which would climb over them.
function forestPass(way,start,end,trees,place,margin){
 if(!trees?.size||end-start<2)return false;
 const hit={t:2},runs=[];
 for(let i=start+1;i<=end;i++){
  const a=way[i-1],b=way[i],group=trees.get(roomCell(a.x,a.s));
  if(!group)continue;
  hit.t=2;
  for(const p of group){
   sweepStem(p,a.x,a.s,a.y,b.x-a.x,b.s-a.s,b.y-a.y,hit,margin);
   if(hit.t<=1)break;
  }
  if(hit.t>1)continue;
  const from=max(start,i-16),to=min(end,i+15),last=runs.at(-1);
  if(last&&last.to>=from)last.to=to;
  else runs.push({from,to});
 }
 if(!runs.length)return false;
 // Solve a narrow ribbon around the existing line, including curved
 // road approaches. Each row costs one lookup per candidate gap. The
 // centre is always cheapest in open ground, including at the exit.
 const mid=14,width=mid*2+1,step=.26;
 const row=new Float32Array(width),prev=new Float32Array(width);
 for(const {from,to} of runs){
  const n=to-from,back=new Uint8Array((n+1)*width);
  const side=new Float32Array(n+1),axes=[];
  prev.fill(Infinity);prev[mid]=0;
  for(let i=1;i<=n;i++){
   const j=from+i,a=way[j],l=way[max(from,j-3)],r=way[min(to,j+3)];
   const length=max(.001,hypot(r.x-l.x,r.s-l.s)),ux=(r.s-l.s)/length,us=(l.x-r.x)/length;
   axes[i]={ux,us};
   for(let k=0;k<width;k++){
    const d=(k-mid)*step;
    let best=Infinity,parent=mid;
    for(let z=max(0,k-2);z<=min(width-1,k+2);z++){
     const cost=prev[z]+(k-z)**2;
     if(cost<best){best=cost;parent=z}
    }
    back[i*width+k]=parent;
    const x=a.x+ux*d,s=a.s+us*d;
    const group=trees.get(roomCell(x,s));
    let pressure=0;
    if(group)for(const p of group){
     if(a.y<p.lo-.48||a.y>p.hi+.48)continue;
     const h=clamp(a.y,p.lo,p.hi)-p.lo;
     const X=x-p.x-p.dx*h,S=s-p.s-p.ds*h,R=p.r+p.dr*h;
     if(abs(X)>R+1||abs(S)>R+1)continue;
     const gap=sqrt(X*X+S*S)-R;
     pressure=max(pressure,gap<margin?500+500*(margin-gap):max(0,.72-gap)*4);
    }
    row[k]=best+.32*d*d+pressure;
   }
   prev.set(row);
  }
  for(let i=n,k=mid;i>0;i--){side[i]=(k-mid)*step;k=back[i*width+k]}
  for(let i=1;i<n;i++){
   const d=(side[i-1]+2*side[i]+side[i+1])*.25;
   if(d){
    const j=from+i,a=way[j],{ux,us}=axes[i];
    way[j]=place(j,a.x+ux*d,a.s+us*d);
   }
  }
 }
 return true;
}

// A span can be solid at only some heights. Clip the horizontal segment
// against its oriented footprint, then retain the slope at both cuts.
// The planner can pass UNDER the arch or above it without filling it in.
function surveyLeg(a,b,chart,cells){
 const dx=b.x-a.x,ds=b.s-a.s,len=hypot(dx,ds);
 const n=max(1,Math.ceil(len/.088));
 let high=max(a.floor,b.floor);
 for(let j=1;j<n;j++)high=max(high,chart.floorAt(a.x+dx*j/n,a.s+ds*j/n,true,true,true));
 b.ground=high+.18;
 const spans=cells?.get(roomCell((a.x+b.x)*.5,(a.s+b.s)*.5));
 if(!spans)return;
 for(const p of spans){
  if(p.max<high)continue;
  const X=a.x-p.cx,S=a.s-p.cs,x=p.c*X-p.n*S,z=-p.n*X-p.c*S;
  const u=p.c*dx-p.n*ds,v=-p.n*dx-p.c*ds,A=p.a+.16,B=p.b+.16;
  if(abs(x)>A+abs(u)||abs(z)>B+abs(v))continue;
  let t=0,r=1;
  if(abs(u)>1e-10){
   const side=u>0?A:-A;
   t=max(t,(-side-x)/u);r=min(r,(side-x)/u);
  }else if(abs(x)>A)continue;
  if(abs(v)>1e-10){
   const side=v>0?B:-B;
   t=max(t,(-side-z)/v);r=min(r,(side-z)/v);
  }else if(abs(z)>B)continue;
  if(t>r)continue;
  const f=p.alongZ?z+v*t:x+u*t,g=p.alongZ?z+v*r:x+u*r;
  let lower=p.lo+min(p.bottom*f,p.bottom*g);
  if(p.arch){
   // Every window arch rises to one central peak. The end of the
   // swept corridor farthest from the centre has the least headroom.
   const n=p.arch.length-1,k=n*.5*(1+min(1,(max(abs(f),abs(g))+.16)/p.a));
   const i=min(n-1,floor(k));
   lower=mix(p.arch[i],p.arch[i+1],k-i);
  }
  (b.bands??=[]).push(lower-.16,p.hi+max(p.top*f,p.top*g)+.26);
 }
}
// New addresses stream in as a district comes into view. Only replace
// a trail if a loaded solid actually crosses the upcoming line.
function trailObstructed(path,id){
 const chart=flightCharts.get(id),rev=(chart?.done.size||0)+(chart?.cells.planted||0);
 if(rev===path.revision)return false;
 path.revision=rev;
 const hit={t:2};
 for(let i=path.index+1;i<=path.last;i++){
  const a=path.way[i-1],b=path.way[i];
  airContact(chart?.cells,a.x,a.s,a.y,b.x-a.x,b.s-a.s,b.y-a.y,hit);
  if(hit.t<=1)return true;
 }
 return false;
}
function gradeTrail(way,start,end,length,target){
 // Lift both ends above a narrow spur even if it falls between lights.
 for(let i=start;i<=end;i++){
  const a=way[i],b=way[i+1];
  a.y=max(a.raw,a.ground||0,b?.ground||0);
 }
 // Propagate the climb in both directions. Crossing a protected ceiling
 // moves the entire approach above its roof. Low, clear aisles stay low.
 function grade(){
  for(let i=end-1;i>=start;i--){
   const a=way[i],b=way[i+1];
   a.y=max(a.y,b.y-.48*(b.d-a.d));
  }
  for(let i=max(start,1);i<=end;i++){
   const a=way[i-1],b=way[i];
   // A low valley destination may need a longer, steeper glide than
   // a saddle. Spend the available descent gradually. The final glide
   // eases off before reaching the pickup, never discarding the floor.
   const slope=clamp(1.19*(a.y-target)/max(.1,length-a.d),.48,1.65);
   b.y=max(b.y,a.y-slope*(b.d-a.d));
  }
 }
 function clear(){
  let changed=false;
  for(let i=max(1,start);i<=end;i++){
   const a=way[i-1],b=way[i],bands=b.bands;
   if(!bands)continue;
   for(let k=0;k<bands.length;k+=2){
    const lo=bands[k],hi=bands[k+1];
    if(max(a.y,b.y)<lo||min(a.y,b.y)>=hi)continue;
    if(i>start)a.y=max(a.y,hi);
    b.y=max(b.y,hi);changed=true;
   }
  }
  return changed;
 }
 grade();
 for(let pass=0;pass<2;pass++){
  for(let i=start;i<=end;i++){
   const a=way[i];
   let sum=0,total=0;
   for(let j=max(0,i-6);j<=min(i+6,end);j++){
    const w=7-abs(j-i);
    sum+=w*way[j].y;total+=w;
   }
   a.soft=sum/total;
  }
  // A plain average cuts through peaks. Clipping just that one point
  // instead leaves a sharp crest. Spread the missing clearance across
  // both shoulders before testing overhead structures again.
  for(let i=start;i<=end;i++){
   const a=way[i],lift=a.y-a.soft;
   if(lift<=0)continue;
   for(let j=max(start,i-8);j<=min(i+8,end);j++){
    const b=way[j];
    b.raise=max(b.raise||0,lift*ramp(9,0,abs(i-j)));
   }
  }
  for(let i=start;i<=end;i++){
   const a=way[i];a.y=max(a.y,a.soft+(a.raise||0));a.raise=0;
  }
  for(let j=0;j<16&&clear();j++)grade();
 }
}
