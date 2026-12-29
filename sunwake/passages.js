// Draw-time survey. One set of wall and floor spans per address, even
// after a mesh is streamed out and rebuilt. No triangle or furniture tests.
const flightCharts=new Map();
const roomCell=(x,s)=>floor(x/12)+65536*floor(s/12);
function flightShell(id,key,X,S,Y,angle=0,size=1){
 let chart=flightCharts.get(id);
 if(!chart)flightCharts.set(id,chart={done:new Set(),cells:new Map()});
 if(chart.done.has(key))return null;
 chart.done.add(key);
 const c=cos(angle),n=sin(angle);
 // w,l are the full spans. Sloping tops/bottoms are used by roof ridges
 // and stone vaults. Positive Z in the mesh points south on the chart.
 function block(x,z,w,l,low,high,kind='wall',top=0,bottom=0,alongZ=false,ux=1,uz=0){
  const cx=X+size*(c*x-n*z),cs=S-size*(n*x+c*z);
  const a=w*size*.5,b=l*size*.5;
  const C=c*ux-n*uz,N=n*ux+c*uz;
  const dx=abs(C)*a+abs(N)*b+1.3,ds=abs(N)*a+abs(C)*b+1.3;
  const reach=alongZ?b:a,lo=Y+size*low,hi=Y+size*high;
  const p={cx,cs,c:C,n:N,a,b,kind,lo,hi,top,bottom,alongZ,
   min:lo-abs(bottom)*reach-.08,max:hi+abs(top)*reach+.08};
  for(let i=floor((cx-dx)/12);i<=floor((cx+dx)/12);i++)
   for(let j=floor((cs-ds)/12);j<=floor((cs+ds)/12);j++){
    const k=i+65536*j;
    let group=chart.cells.get(k);
    if(!group)chart.cells.set(k,group=[]);
    group.push(p);
   }
  return p;
 }
 // The two bottom vertices come straight from the plaster mesh. The
 // bottom may slope along an arch, or the face may turn around a corner.
 // Town batches are translated to the centre of their lot after drawing.
 function panels(offsetX=0,offsetZ=0){
  const panel=(a,b,high,depth=.14,kind='wall')=>{
   const x=b[0]-a[0],z=b[2]-a[2],w=hypot(x,z);
   if(w<1e-6)return;
   return block(offsetX+(a[0]+b[0])*.5,offsetZ+(a[2]+b[2])*.5,w,depth,
    a[1],high,kind,0,0,false,x/w,z/w);
  };
  // One spatial entry for the whole lintel. Only unfold its evenly
  // spaced lower edge when a sweep actually reaches this window.
  panel.arch=(edge,high,drop=0)=>{
   const a=edge[0],b=edge[edge.length-1];
   const p=panel([a[0],a[1]-drop,a[2]],b,high);
   if(p&&edge.length>2)p.arch=edge.map(v=>Y+size*(v[1]-drop));
  };
  return panel;
 }
 function roof(x,z,a,b,y,profile,alongZ=false){
  const span=alongZ?b:a;
  for(let i=-3;i<3;i++){
   const h=profile(abs(i/3)),H=profile(abs((i+1)/3));
   const mid=span*(i+.5)/3;
   block(x+(alongZ?0:mid),z+(alongZ?mid:0),alongZ?2*a:a/3,alongZ?b/3:2*b,
    y-.07,y+(h+H)*.5,'roof',(H-h)*3/span,0,alongZ);
  }
 }
 // An open arch is a series of short sloped lintels. Leave the actual
 // skylights between arches open to the sky.
 function vault(x,z,w,l,lower,upper,steps=10){
  for(let i=0;i<steps;i++){
   const u=w*cos(PI*i/steps),v=w*cos(PI*(i+1)/steps);
   const depth=typeof l==='function'?l(i):l;
   const h=lower(i),H=lower(i+1),t=upper(i),T=upper(i+1);
   block(x+(u+v)*.5,z,u-v,depth,(h+H)*.5,(t+T)*.5,'vault',(t-T)/(u-v),(h-H)/(u-v));
  }
 }
 function column(x,z,r,lo,hi){
  block(x,z,2*r,1.04*r,lo,hi);
  block(x,z,1.04*r,2*r,lo,hi);
  block(x,z,1.51*r,1.51*r,lo,hi);
 }
 return {block,panels,roof,vault,column};
}
// Roads and railways both have air beneath their decks. A section
// follows the real grade, so a ravine remains navigable from below.
function deckSection(id,key,x,s,y,X,S,Y,width,low,high){
 const dx=X-x,ds=S-s,d=hypot(dx,ds);
 if(d<.001)return;
 const span=flightShell(id,key,(x+X)*.5,(s+S)*.5,(y+Y)*.5,atan2(-ds,dx));
 if(!span)return;
 const m=(Y-y)/d;
 span.block(0,0,d+.035,width,low,high,'floor',m,m);
 return span;
}
// Sweep the centre of the fold against convex spans expanded by a soft
// paper margin. Moving through a thin ceiling at boost speed still hits it.
function sweepSpace(p,X,S,Y,dx,ds,dy,hit){
 if(max(Y,Y+dy)<p.min||min(Y,Y+dy)>p.max)return;
 const {c,n}=p,x=c*(X-p.cx)-n*(S-p.cs),z=-n*(X-p.cx)-c*(S-p.cs);
 const u=c*dx-n*ds,v=-n*dx-c*ds;
 const a=p.a+.052,b=p.b+.052;
 if(abs(x)>a+abs(u)||abs(z)>b+abs(v))return;
 if(!p.arch)return sweepSlab(p,x,z,Y,u,v,dy,a,b,p.lo,p.bottom,hit);
 const heights=p.arch,count=heights.length-1,w=2*p.a/count;
 const first=max(0,floor((min(x,x+u)+p.a-.052)/w));
 const last=min(count-1,floor((max(x,x+u)+p.a+.052)/w));
 for(let i=first;i<=last;i++){
  const l=heights[i],r=heights[i+1];
  sweepSlab(p,x+p.a-(i+.5)*w,z,Y,u,v,dy,w*.5+.052,b,(l+r)*.5,(r-l)/w,hit);
 }
}
function sweepSlab(p,x,z,Y,u,v,dy,a,b,lo,bottom,hit){
 const {c,n}=p;
 let enter=-Infinity,exit=1,axis=0;
 // A shared interval keeps diagonal entries consistent at corners.
 const along=p.alongZ?z:x,velocity=p.alongZ?v:u;
 for(let i=0;i<6;i++){
  const d=i===0?x-a:i===1?-x-a:i===2?z-b:i===3?-z-b:
   i===4?Y-p.hi-p.top*along-.052:lo+bottom*along-Y-.052;
  const speed=i===0?u:i===1?-u:i===2?v:i===3?-v:i===4?dy-p.top*velocity:bottom*velocity-dy;
  if(abs(speed)<1e-10){if(d>0)return;continue}
  const t=-d/speed;
  if(speed<0){if(t>enter){enter=t;axis=i}}
  else exit=min(exit,t);
  if(enter>exit||enter>=hit.t||exit<0)return;
 }
 // Let old saves and fast-travel spawns already embedded in a surface
 // move out. Always start the next sweep just outside the contact plane.
 if(enter< -1e-7||enter>1)return;
 hit.t=max(0,enter);hit.kind=p.kind;
 const slope=axis===4?-p.top:axis===5?bottom:0;
 const fx=axis===0?1:axis===1?-1:p.alongZ?0:slope;
 const fz=axis===2?1:axis===3?-1:p.alongZ?slope:0;
 hit.x=c*fx-n*fz;hit.s=-n*fx-c*fz;hit.y=axis===4?1:axis===5?-1:0;
}
// Test the whole motion, including the remainder after sliding along
// a wall. A cliff never lends the plane its height in a single frame.
function groundContact(chart,x,s,y,dx,ds,dy,hit,survey=false){
 const n=max(1,Math.ceil(hypot(dx,ds)/.064));
 const ground=(x,s)=>max(.49,chart.floorAt(x,s,true,true,survey)+.052);
 let last=0,deficit=ground(x,s)-y;
 for(let j=1;j<=n;j++){
  const t=min(j/n,hit.t),X=x+t*dx,S=s+t*ds;
  const gap=ground(X,S)-(y+t*dy);
  if(gap>max(.00001,deficit+.000001)){
   let low=last,high=t;
   for(let k=0;k<7;k++){
    const r=(low+high)*.5;
    if(ground(x+r*dx,s+r*ds)-y-r*dy>max(.00001,deficit+.000001))high=r;
    else low=r;
   }
   const a=x+dx*high,b=s+ds*high;
   const gx=ground(a+.05,b)-ground(a-.05,b),gs=ground(a,b+.05)-ground(a,b-.05);
   const slope=hypot(gx,gs);
   hit.kind='rock';hit.t=low;
   // Slide horizontally around steep terrain, preserve deliberate lift.
   hit.x=-gx;hit.s=-gs;hit.y=slope>.12&&dx*gx+ds*gs>0?0:.1;
   if(dx*hit.x+ds*hit.s+dy*hit.y>=0){hit.x=-dx;hit.s=-ds;hit.y=-dy}
   return;
  }
  if(t>=hit.t)return;
  last=t;deficit=gap;
 }
}
function airContact(cells,x,s,y,dx,ds,dy,hit){
 // Each cell includes a 1.3-unit border. Longer moves may cross cells
 // during a low frame rate or while plotting a tight hairpin.
 const n=max(1,Math.ceil(max(abs(dx),abs(ds))/1.2));
 let key;
 for(let j=0;j<n;j++){
  const k=roomCell(x+dx*j/n,s+ds*j/n);
  if(k===key)continue;
  key=k;
  const group=cells?.get(k);
  if(group)for(const p of group)sweepSpace(p,x,s,y,dx,ds,dy,hit);
 }
}
function clearPassage(e,prev,y,checkGround=false){
 const cells=flightCharts.get(region.id)?.cells;
 let x=prev.x,s=prev.s,h=prev.y,dx=e.x-x,ds=e.s-s,dy=y-h;
 const hit={};
 for(let pass=0;pass<4;pass++){
  hit.t=2;
  airContact(cells,x,s,h,dx,ds,dy,hit);
  if(checkGround)groundContact(e.chart,x,s,h,dx,ds,dy,hit);
  if(hit.t>1)break;
  const t=max(0,hit.t-.0001);
  x+=dx*t;s+=ds*t;h+=dy*t;
  dx*=1-t;ds*=1-t;dy*=1-t;
  // Remove just the inward component. No bounce and no forced climb.
  const dot=(dx*hit.x+ds*hit.s+dy*hit.y)/(hit.x**2+hit.s**2+hit.y**2);
  dx-=dot*hit.x;ds-=dot*hit.s;dy-=dot*hit.y;
  if(!pass){
   e.blocked=true;
   if(hit.kind==='shutter')notice(g.bay,'shutter','Shutters latched · Try another side');
   if(g.bay.pilot&&hit.kind!=='rock'){
    g.bay.pilot=null;e.speed=0;
    notice(g.bay,'indoor','Take the controls · Look for an opening');
   }
  }
  if(hit.y)e.vertical=0;
  if(pass===3||abs(dx)+abs(ds)+abs(dy)<1e-7){dx=ds=dy=0;break}
 }
 e.x=x+dx;e.s=s+ds;
 return h+dy;
}
