// Moonrise approach. Walked uphill from the lantern bridge's public
// footpath by qa/waypaths.cjs --moonrise. No search on the player's phone.
{
 const course=[-266,221,194,-266,225,185,-257,232,174,-252,240,161,-248,248,147,-242,256,133,-236,264,119,-228,272,107,-221,280,97,-215,288,91,-213,296,88,-211,304,88,-207,312,89,-200,320,91,-192,327,93,-184,332,93,-176,337,92,-168,344,91,-160,352,89,-152,360,87,-144,368,85,-136,376,84,-128,383,82,-120,387,81,-112,390,78,-104,396,76,-96,402,74,-88,404,71,-80,404,68,-72,404,66,-64,404,63,-56,404,60,-48,404,58,-38,402,55];
 const lane=[];
 for(let i=0;i<course.length;i+=3)lane.push([course[i],course[i+1],course[i+2]/10,2.14,i<9?80:22,0]);
 postRoads[7].paths.push(lane);
}
// End Moonrise
// Walk outwards from the post. At the marsh, the footpath from the
// lantern walk also meets this stone, from the *inside* of the court.
function bellApproach(id){
 const {x,s}=bellPosts[id];
 for(const path of postRoads[id].paths){
  for(const i of [0,path.length-1]){
   const p=path[i],q=path[i?i-1:1];
   if(p[0]===x&&abs(p[1]-s)===19&&abs(q[1]-s)>19)return i?path.slice().reverse():path;
  }
 }
}
// One survey feeds relief, verge clearance, the two charts, and the visible deck.
// Store the graded section only on 2m vertices touched by a road or a holding.
function postSection(id,send){
 const {paths,lots}=postRoads[id];
 for(const path of paths)for(let i=1;i<path.length;i++)send(path[i-1],path[i],false,path.trail);
 for(const [x,s,y,a,type,X,S,Y] of lots){
  const k=type==='estate'?2.34:1.58;
  send([X,S,Y,k,0,0],[x,s,y,k,type==='estate'?84:15,0],true);
 }
}
// The boardwalk has its own grade and may span water. Borrow just its
// footprint, with clearance for the posts on either side of the planks.
function walkSection(id,send){
 for(const call of localCalls(id)){
  let last;
  for(const p of stationWalk(call).points){
   const next=[p.x,-p.z,p.y,2.04,0,1];
   if(last)send(last,next,false);
   last=next;
  }
 }
}
function scanLanes(id,step,plot,survey=postSection){
 survey(id,(a,b,drive,trail)=>{
  const [x,s,y,w,c,bridge]=a,[X,S,Y,W,C]=b,dx=X-x,ds=S-s,L=dx*dx+ds*ds;
  if(L<.01)return;
  const R=max(w,W)+(step===2?9:4);
  const u=floor((min(x,X)-R)/step)*step,v=floor((min(s,S)-R-1)/step)*step+1;
  for(let j=v;j<=max(s,S)+R;j+=step)for(let i=u;i<=max(x,X)+R;i+=step){
   const t=clamp(((i-x)*dx+(j-s)*ds)/L);
   const A=i-x-dx*t,B=j-s-ds*t,D=A*A+B*B;
   if(D>R*R)continue;
   plot(i,j,sqrt(D),mix(w,W,t),mix(y,Y,t),mix(c,C,t),bridge,drive,trail);
  }
 });
}
const roadKey=(i,j)=>round(i*.5)+1024*round((j-1)*.5);
// Independent of roadBed, which is itself a source of deck heights.
// Include cells whose far corner reaches the planted verge.
function stationMargins(id){
 const survey=postRoads[id];
 if(survey.margins)return survey.margins;
 const margins=new Map();
 scanLanes(id,2,(x,s,d,w)=>{
  if(d>w+5.5)return;
  const key=roadKey(x,s);
  if(d<(margins.get(key)??Infinity))margins.set(key,d);
 },walkSection);
 return survey.margins=margins;
}
// A road/deck transition has a landward neighbour. The open ends at
// quays and Wren Post have none and must remain over water. Measure the
// landing square to the last pair of rails, even when the road bends.
function bridgeLanding(path,k){
 const p=path[k];
 if(!k||k===path.length-1||p[5]===path[k-1][5])return;
 const [x,s,h,w,,deck]=p,q=path[deck?k+1:k-1],road=path[deck?k-1:k+1];
 const L=hypot(x-q[0],s-q[1]),dx=(x-q[0])/L,ds=(s-q[1])/L;
 const along=(road[0]-x)*dx+(road[1]-s)*ds;
 const grade=(road[2]-h)*max(0,along)/((road[0]-x)**2+(road[1]-s)**2);
 // Span a whole terrain cell even when crossing its diagonal.
 return {x,s,h,dx,ds,grade,slope:(h-q[2])/L,width:w+.33,run:3};
}
function roadBed(id){
 const survey=postRoads[id];
 if(survey.bed)return survey.bed;
 const bed=survey.bed=new Map();
 scanLanes(id,2,(i,j,d,w,h,stone,bridge,drive,trail)=>{
  const k=roadKey(i,j),prev=bed.get(k),edge=d-w;
  if(edge>8.5)return;
  const strength=ramp(drive?4:trail?6+1.56*sin(j*.37+i*.43)+.86*cos(i*.73-j*.47):8.5,.56,edge);
  // Decks span the untouched stream. The bank recedes under the abutment.
  const rank=edge+(drive?1:0);
  if(prev&&prev.rank<rank)return;
  bed.set(k,{rank,h:bridge?h-.53:h-.064*min(1,d/w)**2,strength,bridge,clear:edge<2.55});
 });
 for(const [x,s,y,a,type] of survey.lots){
  const R=type==='estate'?16:11;
  for(let j=2*floor((s-R-10)/2)+1;j<s+R+11;j+=2)for(let i=2*floor((x-R-10)/2);i<x+R+11;i+=2){
   const d=hypot(i-x,j-s)-R;
   if(d>9)continue;
   const k=roadKey(i,j),p=bed.get(k),t=ramp(9,.24,d);
   if(p&&p.rank<.3&&d>3)continue;
   bed.set(k,{h:p?mix(p.h,y,t):y,strength:max(p?.strength||0,t),clear:d<2.7||p?.clear});
  }
 }
 // Grade the full threshold across the two-metre terrain grid. Feather
 // the shoulders into the original bank, never across the channel.
 for(const lane of survey.paths)for(let k=1;k<lane.length-1;k++){
  const sill=bridgeLanding(lane,k);
  if(!sill)continue;
  const {x,s,h,dx,ds,grade,slope,width,run}=sill;
  for(let j=2*floor((s-11)/2)+1;j<=s+10;j+=2)for(let i=2*floor((x-10)/2);i<=x+10;i+=2){
   const u=(i-x)*dx+(j-s)*ds,side=abs((j-s)*dx-(i-x)*ds)-width;
   const t=ramp(-6.5,-4.9,u)*ramp(run+4.5,run+1.6,u)*ramp(3.6,1.65,side);
   if(!t)continue;
   const p=bed.get(roadKey(i,j));
   if(!p)continue;
   // On an inside bend the road can climb through the outer rail.
   // Under the bridge only cut high spots, never lift the riverbed.
   p.landing=h+(u<0?u*slope:u*grade)-.065;
   p.blend=u<0?-t:t;
   if(side<.5)p.clear=true;
  }
 }
 return bed;
}
function gradeRoad(id,x,s,land,cut){
 const p=roadBed(id).get(roadKey(x,s));
 let graded=p?mix(land,p.bridge?min(land,p.h):p.h,p.strength):land;
 // Raised road ends predate the stone court. Join it flush, including
 // the path that runs right through the two gates in Lantern Marsh.
 const post=bellPosts[id];
 if(post&&abs(x-post.x)<=24&&abs(s-post.s)<=27){
  const court=max(abs(x-post.x)-16,abs(s-post.s)-20);
  graded=mix(graded,wonderRise(id,post.j)+1.16,ramp(6,0,court));
 }
 if(cut)graded=mix(graded,cut.foot?cut.h:min(graded,cut.h),cut.blend);
 if(p?.blend)graded=mix(graded,p.blend<0?min(graded,p.landing):p.landing,abs(p.blend));
 // The incoming country road must yield to the surveyed town grade.
 if(p&&!p.bridge&&!p.blend)for(const t of waters[id].towns){
  if(!t.ground||abs(x-t.x)>130||abs(s-t.s)>130)continue;
  const u=((x-t.x)*t.cs-(s-t.s)*t.sn)/townScale,v=-((x-t.x)*t.sn+(s-t.s)*t.cs)/townScale;
  graded=mix(graded,t.ground,ramp(5,2.75,porchDistance(t,u,v)));
 }
 return graded;
}
function onRoad(id,x,s){return !!roadBed(id).get(roadKey(x,s))?.clear}
function laneAtlas(T,id){
 // Linear, unmipped cross sections retain narrow wheel tracks. Distances
 // are normalized by local width so the same brush works on the Royal Road.
 const W=1120,H=1320,mask=new Uint8Array(W*H*4);
 scanLanes(id,1,(x,s,d,w,y,stone,deck,drive)=>{
  // Store metres from the edge independently of road width. The verge
  // extends past the gravel even on a narrow drive or beneath a deck.
  const k=4*(x+554+W*(s+625));
  mask[k+3]=max(mask[k+3],round(255*clamp((w+3.5-d)*.25)));
  if(deck||d>w*1.68)return;
  const strength=round(255-150*d/w);
  if(strength<=mask[k])return;
  mask[k]=strength;mask[k+1]=round(stone*2.55);mask[k+2]=drive?230:w<3?135:0;
 });
 function reserve(x,s,edge,verge){
  if(edge>=verge||x< -554||x>=W-554||s< -625||s>=H-625)return;
  const k=4*(x+554+W*(s+625))+3;
  mask[k]=max(mask[k],round(255*clamp(1-edge/verge)));
 }
 scanLanes(id,1,(x,s,d,w)=>reserve(x,s,d-w,1.47),walkSection);
 // Reserve the curved paving for individual roots too, without painting
 // a dirt track through it or widening the cleared strip along the road.
 scanLanes(id,1,(x,s,d,w)=>reserve(x,s,d-w,1.17),(zone,send)=>{
  for(const t of waters[zone].towns){
   const at=(x,z,w)=>{
    const p=townWorld(t,x,z);
    return [p.x,p.s,t.ground,w,0];
   };
   for(const lot of t.lots){
    let a;
    for(const p of lot.path){
     const b=at(p.x,p.z,t.ground?2.13:1.87);
     if(a)send(a,b);
     a=b;
    }
   }
   for(const z of [-25,25])send(at(-22,z,2.66),at(22,z,2.66));
  }
 });
 // Paint the other edge of narrow beds against the actual rotated
 // foundations. The same lookup keeps flowers out of the shop floor.
 const margins=stationMargins(id);
 for(const town of waters[id].towns){
  if(!town.ground||!town.walk)continue;
  for(const lot of town.lots){
   const at=townWorld(town,lot.x,lot.z),angle=lot.angle+town.angle;
   const c=cos(angle),s=sin(angle);
   const A=townScale*(lot.depth*.5+.65),B=townScale*(lot.width*.5+.55);
   const radius=hypot(A,B)+1.5;
   for(let j=floor(at.s-radius);j<=at.s+radius;j++)for(let i=floor(at.x-radius);i<=at.x+radius;i++){
    if(!margins.has(roadKey(i,j)))continue;
    const dx=i-at.x,dz=at.s-j;
    reserve(i,j,max(abs(dx*c+dz*s)-A,abs(dz*c-dx*s)-B),1.02);
   }
  }
 }
 const t=new T.DataTexture(mask,W,H,T.RGBAFormat);
 t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;
 return t;
}
// Larger flowers and shrubs use the centre of their actual planting spot.
// The shader samples the same channel with linear filtering for every root.
function laneWear(sheet,x,z){
 const {data,width,height}=sheet.image,i=round(x)+554,j=round(-z)+625;
 return i<0||j<0||i>=width||j>=height?0:data[(j*width+i)*4+3]/255;
}
// Trace the actual bridge landings as one line at any chart zoom.
function paintLanternTrail(index,x,s,zoom,radar=false){
 const pair=lanternSurvey(region).paths[index];
 const dot=p=>c.lineTo(x(p.east),s(p.north));
 c.beginPath();
 for(const {rows} of pair){
  const p=rows[0];
  c.moveTo(x(p.east),s(p.north));
  for(let i=3;i<rows.length;i+=5)dot(rows[i]);
  dot(rows.at(-1));
 }
 const a=pair[0].rows[0];
 c.moveTo(x(a.east),s(a.north));dot(pair[1].rows[0]);
 const width=clamp(2.85*zoom,radar?1.1:1.7,radar?3.5:8);
 stroke('#40274e',width+(radar?.75:1.5));stroke('#ffcc8a',width);
}
function paintPostRoads(x,s,zoom,e,radar=false){
 const plan=postRoads[region.id];
 c.save();c.lineCap=c.lineJoin='round';
 if(!radar){storyRim(x,s,zoom);c.clip()}
 c.beginPath();
 for(const path of plan.paths)for(let i=0;i<path.length;i++){
  const p=path[i];c[i?'lineTo':'moveTo'](x(p[0]),s(p[1]));
 }
 const width=clamp(6.2*zoom,radar?.88:1.66,radar?3.6:7);
 stroke('rgba(84,47,46,.68)',width+(radar?1:1.85));stroke('#ffe2a6',width);
 if(!radar&&zoom>.52)for(const [a,b,,,kind,X,S] of plan.lots){
  c.beginPath();c.moveTo(x(X),s(S));c.lineTo(x(a),s(b));stroke('#f4d394',width*.58);
  circle(x(a),s(b),clamp(5*zoom,2,5),kind==='estate'?'#ffda95':'#b65336','#61383b',1);
 }
 c.restore();
}
