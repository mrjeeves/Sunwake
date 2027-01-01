// The line on the water, the two maps and the crossing cue all use the
// same signed distance. It never contributes a force to the plane.
const rimRadius=38;
function edgeDistance(x,s){
 const a=abs(x-seaExtent.x)-seaExtent.halfWidth+rimRadius;
 const b=abs(s-seaExtent.s)-seaExtent.halfLength+rimRadius;
 return hypot(max(0,a),max(0,b))+min(max(a,b),0)-rimRadius;
}
const wildHome=$('#wildHome');
wildHome.textContent='↶  Return to dock';
wildHome.onclick=()=>{if(g.bay&&mode==='fly')bayStart(true,region.id)};
function syncWilds(e){
 const v=g.bay;
 v.outside=edgeDistance(e.x,e.s)>0;
 v.nearRim=false;v.rimAt=-10;
 wildHome.hidden=!v.outside;
}
function crossRim(e){
 const v=g.bay,d=edgeDistance(e.x,e.s);
 if(v.outside?d<-1:d>1){
  v.outside=!v.outside;wildHome.hidden=!v.outside;
  v.rimAt=e.age;
  const next=v.course??passageName(e);
  if(!v.outside&&v.course===region.id)v.course=null;
  const p=surveyPosition(e),kind=passageAt(p.x,p.s);
  const trail=kind===4?'Dune sea':kind===6?'Open meadows':kind?'Wild mountains':'Open sea';
  const leave=next==null?trail+'  ·  Beyond the chart':trail+'  ·  '+seas[next].short+' ahead';
  baySay('star',v.outside?leave:v.approach!=null?'Welcome to '+region.name:'Back in '+region.name,2.65,v.outside?zoneMarker(next):null);
  v.approach=null;
  tone(v.outside?5:8,.057,1.2);
 }else if(d < -26)v.nearRim=false;
 else if(!v.outside&&!v.nearRim&&d>-20&&e.age-v.rimAt>5&&
  edgeDistance(e.x+9*sin(e.heading),e.s+9*cos(e.heading))>d+4){
  v.nearRim=true;
  const id=outbound(e);
  baySay('star',id!=null?'Beyond the lights · '+seas[id].short+' '+round(seaBearing(e).distance)+' m':'Past the lights · Open country',2.65,zoneMarker(id));
 }
}
// Lantern floats follow the straight reaches and the circular corners.
// Each is low enough to skim over. No invisible wall or collision penalty.
function rimLights(T,sky,group,id){
 const b=facets(T),{x,s,halfWidth:w,halfLength:h}=seaExtent;
 function floatAt(x,s){
  const z=-s,ground=max(0,localGround(id,x,s)),y=ground>0?ground+1.68:0;
  if(ground>0)b.drum(x,ground-1,z,.14,.088,2.75,'#803e31',6);
  b.post(x,y-.14,z,.26,.38,.31,'#804450',8);
  b.brass(x,y+.17,z,.38,.35,.084,'#ffc24d',8);
  b.brass(x,y+.25,z,.29,.17,.16,'#9e363b',8);
  b.glass(x,y+.41,z,.126,.128,.42,'#ffe181',8);
  b.hood(x,y+.83,z,.25,.043,.22,'#fa7241',8);
  b.brass(x,y+1.05,z,.049,0,.19,'#ffe182',6);
 }
 const a=w-rimRadius,bay=h-rimRadius;
 for(const i of [-1,1]){
  for(let j=-16;j<=16;j++)floatAt(x+j*a/16,s+i*h);
  for(let j=-20;j<=20;j++)floatAt(x+i*w,s+j*bay/20);
  for(const k of [-1,1])for(const t of [PI/6,PI/3])
   floatAt(x+i*(a+rimRadius*cos(t)),s+k*(bay+rimRadius*sin(t)));
 }
 const mesh=b.mesh(sky.bright);group.add(mesh);return mesh;
}
// Seamless, sea-specific ridges. Tile vertices are sampled in world space,
// so the same valley returns after a turn, a crossing or a saved flight.
// Thin seams of leaves cling to the surveyed surface. The same wet fold
// can cross tile boundaries, but each root stays on its own triangle.
function cliffPlants(grove,id,x,s,stride,h,east,north,far,nx,nz,dx,ds,seed,wet){
 const angle=atan2(nx,nz),c=cos(angle),a=sin(angle);
 const slope=hypot(nx,nz)/(2*stride);
 const ink=underwood[id][0],size=(.46+.43*seed)*(.65+.54*wet);
 const root=(along,down)=>{
  const u=dx+(c*along+a*down)/stride,v=ds+(a*along-c*down)/stride;
  if(u<0||v<0||u>1||v>1)return;
  const y=landHeight(h,east,north,far,u,v);
  if(y>.36)return [x+u*stride,y,-s-v*stride];
 };
 const foot=root(0,0);
 if(!foot)return false;
 const hanging=slope>1.22&&wet>.52;
 const direction=dx>.5?-1:1;
 for(let j=0;j<(hanging?3:2);j++){
  const p=j?root(direction*j*size*.55,(ds-.5)*j*.24):foot;
  if(!p)continue;
  const span=size*(1-.27*j);
  const [X,Y,Z]=p;
  // A shallow fringe of shaded leaves follows the contour. Only the
  // steeper wet seams have room for ivy to spill below their roots.
  grove.spray(X,Y+.037,Z,span*1.56,span*.41,j?ink:'#427454',1,true,angle);
  if(hanging){
   const drop=min(Y-.19,span*(1.05+1.73*seed)*min(1,slope*.46));
   const out=min(.24,.19*drop/slope);
   grove.spray(X+a*out,Y+.06-drop*.5,Z+c*out,span*.9,drop,ink,6,false,angle);
  }
 }
 return true;
}
const logBank=16;
function highlands(T,sky,group,id){
 const bark=sky.bark??=heartwood(T,sky);
 const tiles=new Map(),distant=new Map(),stride=landStep,n=60/stride,size=n*stride,side=n+1;
 let lights=rimLights(T,sky,group,id);
 const fleet=mailFleet(T,sky,group);
 let origin=origins[id];
 const tileKey=(i,j)=>(i+origin.x/size)+','+(j+origin.s/size);
 function rebase(next){
  if(next===origin.id)return;
  const o=origins[next];
  for(const tile of tiles.values()){
   tile.i+=(origin.x-o.x)/size;tile.j+=(origin.s-o.s)/size;
  }
  for(const {mesh} of [...tiles.values(),...distant.values()]){
   mesh.position.x+=origin.x-o.x;mesh.position.z+=o.s-origin.s;
  }
  group.remove(lights);lights.geometry.dispose();lights=rimLights(T,sky,group,next);
  origin=o;lastX=Infinity;relief=null;
 }
 const bed=terrainPigment(T);
 const hills=railway.hills;
 function top(x,s){
  return worldGround(x+origin.x-6,s+origin.s-35);
 }
 // One survey per 60-unit plot, on the actual two-unit planting grid.
 // Only the small planting records and ground samples survive. Both levels
 // read them, including during a chart rebase or a change in draw distance.
 const plots=new Map();
 const grassOnly=1,verge=2,wooded=4,aisle=8;
 function* planting(i,j,origin,top){
  const key=(i+origin.x/size)+','+(j+origin.s/size);
  if(plots.has(key))return plots.get(key);
  const floorGrid=new Float32Array(side*side),mask=new Uint8Array(n*n),sites=new Array(n*n);
  // Keep the rail floor for flight beneath the vault. Roots, fallen
  // trunks and both levels of foliage follow the visible hillside.
  let heights=floorGrid;
  const roots=[],standing=[],candidates=[];
  for(let t=0;t<=n;t++){
   if(t%6===0)yield;
   for(let r=0;r<=n;r++){
    const k=t*side+r,x=i*size+r*stride,s=j*size+t*stride+1;
    floorGrid[k]=top(x,s);
    const h=hills.surface(x+origin.x-6,s+origin.s-35,floorGrid[k]);
    if(h!==floorGrid[k]&&heights===floorGrid)heights=floorGrid.slice();
    heights[k]=h;
   }
  }
  for(let t=0;t<n;t++)for(let r=0;r<n;r++){
   if(!r&&t%6===0)yield;
   const cell=t*n+r;
   const x=i*size+r*stride,s=j*size+t*stride+1,k=t*side+r;
   const X=x+origin.x-6,S=s+origin.s-35,u=X/stride,v=S/stride;
   const h=heights[k],m=landHash(u,v);
   const east=heights[k+1],north=heights[k+side],far=heights[k+side+1];
   // The cut cells have two ground levels. Only the portal gardener
   // plants there, with the same clearing in the near and distant plots.
   if(hills.mouth(X,S))continue;
   if(max(h,east,north,far)<.09||h>40)continue;
   // Trains need a clear canopy. The low meadow can still grow under
   // trestles and along the cutting, away from the ballast and portals.
   const trackClear=railway.railBed(X,S)<h+11;
   if(trackClear){
    const track=railway.trackside(X+1,S+1);
    if(track&&(track.tunnel||track.d<3.25&&track.y-max(h,east,north,far)<3.72))continue;
   }
   // Leave the streets, bridge throats and the opening sightline clear.
   const o=zoneAt(X,S);
   let roadside=false,cleared=false;
   if(o){
    const R=waters[o.id],lx=X-o.x+6,ls=S-o.s+35;
    if(!o.id&&bellsongPlot(lx+1,ls+1))continue;
    if(!o.id&&abs(lx-lanternQuay.x)<13&&abs(ls-lanternQuay.s)<13){
     const d=(lx+1-lanternQuay.x)**2+(ls+1-lanternQuay.s)**2;
     if(d<9.5**2)continue;
     if(d<12**2)cleared=true;
    }
    const key=roadKey(lx,ls),lane=roadBed(o.id).get(key);
    // Keep the surveyed setbacks for trees, building pads and abutments.
    // In mixed meadow/road cells let individual shoots meet the track.
    cleared=cleared||!!lane?.clear;
    roadside=lane?.bridge!==undefined&&lane.rank<7.5;
    if(cleared&&(!roadside||lane.rank<-2.83))continue;
    const walk=stationMargins(o.id).get(key);
    if(walk!==undefined){
     roadside=true;
     if(walk<4.8)cleared=true;
    }
    if(inWonder(R,lx,ls)||R.falls.some(([x,s])=>abs(x-lx)<12&&abs(s-ls)<14))continue;
    if(R.sources.some(p=>{
     const dx=lx-p.x,ds=ls-p.s;
     if(abs(dx)>58||abs(ds)>58)return false;
     const t=(dx*p.c-ds*p.n)*p.d;
     return t>=-6&&t<p.length+3&&abs(-dx*p.n-ds*p.c-brookZ(p,t))<p.width+3;
    }))continue;
    if(R.hollows.some(a=>a.style==='inn'?
      hypot(lx-a.x,ls-a.s)<33||abs((lx-a.x)*a.cs-(ls-a.s)*a.sn)<10&&abs((lx-a.x)*a.sn+(ls-a.s)*a.cs)<51:
      abs(lx-a.x)<24&&abs(ls-a.s)<24&&hypot(lx-a.x,ls-a.s)<20))continue;
    if(R.towns.some(a=>{
     if(abs(lx-a.x)>128||abs(ls-a.s)>128)return false;
     const X=((lx-a.x)*a.cs-(ls-a.s)*a.sn)/townScale,Z=(-(lx-a.x)*a.sn-(ls-a.s)*a.cs)/townScale;
     const reserved=abs(X)<15&&abs(Z)<54||a.lots.some(o=>(X-o.x)**2+(Z-o.z)**2<36);
     if(abs(X)>29||abs(Z)>59)return reserved;
     // A walk to a back row or a garden can cross open meadow beyond
     // the old plot clearance. Mark those cells for the root mask too.
     const u=X+(a.cs-a.sn)/townScale,v=Z-(a.sn+a.cs)/townScale;
     const verge=porchDistance(a,u,v);
     if(verge<2.06)return true;
     if(verge<3.65)roadside=cleared=true;
     if(!a.ground||!reserved||walk===undefined)return reserved;
     // Between the walk and the backs of shops, use the actual plinths
     // and stairs. Keep the broad setback for tree crowns and quays.
     cleared=true;
     if(abs(u)<7.5||abs(v)<7||abs(abs(v)-25)<2.5)return true;
     return a.lots.some(lot=>{
      const dx=u-lot.x,dz=v-lot.z;
      if(abs(dz)>8)return false;
      const c=cos(lot.angle),s=sin(lot.angle);
      // The lane atlas trims roots in cells straddling a foundation.
      return abs(dx*c+dz*s)<lot.depth*.5+.54&&abs(dz*c-dx*s)<lot.width*.5+.44;
     });
    }))continue;
    if(lanternSurvey(R).bed.get(roadKey(lx,ls))?.clear||
      R.spans.some(([a,b])=>abs(lx-a)<14&&abs(ls-b)<14))continue;
    if(R.islands.some(([a,b])=>abs(lx-a)<7&&abs(ls-b)<7))continue;
    // Leave the sill and stepping stones clear of knee-high meadow tufts.
    if(R.landingClearings?.some(p=>abs(lx+stride*.5-p.x)<3.45&&abs(ls+stride*.5-p.s)<3.45))continue;
   }
   const dx=landHash(5*v,u),ds=landHash(-u,v),xx=x+dx*stride,z=-s-ds*stride;
   const base=landHeight(h,east,north,far,dx,ds);
   mask[cell]=grassOnly|(roadside?verge:0);
   if(h<.09||base<.085||cleared||trackClear||h>32||m<.16)continue;
   // The scatter point can be two units nearer the viaduct than the
   // tile origin. Reserve space for the full crown along tall piers.
   if(railway.trackside(X+dx*stride,S+ds*stride)?.d<6.2)continue;
   // Keep meadow cover beneath landmarks. Test the actual root
   // position, including tile jitter, before planting a canopy.
   if(o){
    const tx=X-o.x+6+dx*stride,ts=S-o.s+35+ds*stride;
    if(waters[o.id].landmarkClearings?.some(p=>abs(tx-p.x)<p.radius&&
      (tx-p.x)**2+(ts-p.s)**2<p.radius*p.radius))continue;
   }
   const patch=detailHill(X+12,S,13),flow=woodlandFlow(X,S,patch);
   const id=o&&oceanDistance(X,S,o)<47?o.id:passageAt(X,S);
   const ice=id===2||id===9,sandstone=id===4;
   const walk=o&&o.id!==0&&woodWalks[o.id];
   if(walk){
    const d=S-o.s+35+ds*stride-walk.s;
    const across=abs(X-o.x+6+dx*stride-walk.x-.08*d-.73*sin(d*.19));
    if(d>-34&&d<53&&across<7.73&&!(id===5&&across>4.12&&m>.71)){
     mask[cell]|=aisle;continue;
    }
   }
   mask[cell]|=wooded;
   const west=r?heights[k-1]:hills.surface(X-stride,S,top(x-stride,s));
   const south=t?heights[k-side]:hills.surface(X,S-stride,top(x,s-stride));
   const grade=max(abs(west-h),abs(south-h),abs(east-h),abs(north-h));
   const jitter=landHash(v+13,u);
   let H,form,shape,twin=0;
   if(!ice&&!sandstone&&grade<1.5&&base>1.14&&base<22&&patch+.14*flow>.54&&m<.52){
    H=woodlandHeight(id,jitter);
    form=woodlot(id,base,(.87*patch+.26*jitter+.14*dx+.19*flow+.05)%1);
    shape='bough';
   }else if(sandstone){
    if(grade>=.81||base<=1.28||base>=7||patch<=.52||m<=.74||jitter<=.74)continue;
    H=3+3.4*dx;form='acacia';shape='bough';
   }else if(ice){
    if(grade>2.44||h>24)continue;
    const band=ramp(.39,1.82,base)*ramp(id===2?18:24,id===2?9:15,base);
    const seed=band*ramp(2.58,1.04,grade)*ramp(.18,.65,patch+.17*jitter);
    if(m<=1-.86*seed)continue;
    H=(1.19+3.68*jitter)*(.52+.48*seed);
    form='cedar';shape='fir';twin=m>.76&&seed>.69?.48*H:0;
   }else{
    if(grade>1.93||h>20||base<1.25||patch<.32||m<(id===1?.36:.52)||
       id===6&&(patch<.61||grade<1.4&&patch<.7))continue;
    H=min(4.9,(1.56+3.35*jitter)*ramp(.45,2.6,base));
    if(H<.6)continue;
    // Sporelight caps are scenery, never stand-in trees.
    shape=id===5?'cap':!id&&m>.78?'fir':'sapling';
    form=shape==='fir'?'cedar':woodlot(id,base,(patch+.11*flow+.24*jitter+1)%1);
   }
   const wet=soilWater(id,base,(east+west+north+south-4*h)*.065,patch);
   const age=shape==='cap'?.5:standAge(X,S,patch,ds);
   const young=shape==='bough'&&age<.29&&dx>.57+age&&jitter<.77;
   if(young){
    H=1.08+1.68*jitter+.66*wet;
    shape=form==='cedar'?'fir':'sapling';
   }else if(shape!=='cap'){
    const scale=1+.09*age-.19*(1-age)*(jitter<.88?1:0);
    H*=scale;twin*=scale;
   }
   sites[cell]={H,form,shape,twin,id,base,dx,ds,wet,age,young};
   if(shape==='cap')continue;
   standing.push(cell);
   if(H>3.4&&grade<.69&&landHash(u+317,v-91)>.973)candidates.push(cell);
  }
  // The tall and short planting rules can fill almost every adjacent
  // cell. Resolve competition once, before publishing either tree list.
  // Keep the larger crown and let light into the understory at its feet.
  for(const cell of standing){
   const a=sites[cell];
   if(!a)continue;
   const u=cell%n,v=floor(cell/n);
   const room=a.id===0?1.83:a.id===2||a.id===9?1.08:1.46;
   for(let j=max(0,v-1);j<=v&&sites[cell];j++)for(let i=max(0,u-1);i<=min(n-1,u+1);i++){
    const other=n*j+i;
    if(other>=cell)break;
    const b=sites[other];
    if(!b||b.shape==='cap')continue;
    const space=room*(.74+.26*min(1,(a.H+b.H)*.12));
    if(((u-i+a.dx-b.dx)**2+(v-j+a.ds-b.ds)**2)*stride*stride>=space*space)continue;
    if(a.H<=b.H){sites[cell]=null;break}
    sites[other]=null;
   }
  }
  const falls=windfalls(sites,candidates,heights,mask,wooded,n);
  for(const cell of standing){
   if(!sites[cell])continue;
   const site=sites[cell];
   const {id,form,shape,dx,ds,base,age}=site;
   const r=cell%n,t=floor(cell/n),k=t*side+r;
   const x=i*size+r*stride,s=j*size+t*stride+1,xx=x+dx*stride,z=-s-ds*stride;
   // Vary exposed trees after competition, before either silhouette is made.
   // Missing neighbours beyond the plot don't count as open ground.
   if(shape!=='cap'){
    let occupied=0,known=0;
    for(let v=max(0,t-2);v<=min(n-1,t+2);v++)for(let u=max(0,r-2);u<=min(n-1,r+2);u++){
     if(u===r&&v===t)continue;
     known++;if(sites[v*n+u])occupied++;
    }
    const edge=ramp(.39,.1,occupied/known);
    const scale=1+edge*(.235*landHash(x+origin.x+151,s+origin.s-273)-.13);
    site.H*=scale;site.twin*=scale;
   }
   const {H,twin}=site;
   sky.ridges.plant(roots,id,xx+origin.x,base,z-origin.s,H,form,dx,ds,shape,age);
   if(twin)sky.ridges.plant(roots,id,x+.28+origin.x,landHeight(heights[k],heights[k+1],heights[k+side],heights[k+side+1],.14,.36),
    -s-.72-origin.s,twin,form,dx,ds,shape,age*.37);
  }
  for(let id=1;id<origins.length;id++){
   const walk=woodWalks[id],other=origins[id];
   if(!walk||abs(walk.x+other.x-origin.x-i*size-30)>46||abs(walk.s+other.s-origin.s-j*size-30)>87)continue;
   for(const tree of treesOnWalk(id,walk,i*size+origin.x-other.x,j*size+1+origin.s-other.s)){
    const {X,S,height,h,r,side,j}=tree,fir=id===2||id===9;
    const seed=r(),habitat=(.28*side+.137*j+1.02+.14*r())%1;
    const form=fir?'cedar':treeForm(id,height,seed,habitat,true);
    sky.ridges.plant(roots,id,X+other.x,height,-S-other.s,h*(fir?id===9?.84:.93:1),form,seed,habitat,fir?'fir':'bough');
   }
  }
  const plot={heights:floorGrid,surface:heights,mask,sites,falls,roots:new Float32Array(roots)};
  plots.set(key,plot);
  // Bound the CPU cache even if a map preview is cancelled.
  if(plots.size>320)plots.delete(plots.keys().next().value);
  return plot;
 }
 function* populate(tile,i,j,origin){
  const top=(x,s)=>worldGround(x+origin.x-6,s+origin.s-35);
  const parts=[];
  for(let u=0;u<2;u++)for(let v=0;v<2;v++){
   const a=i*2+u-origin.x/size,b=j*2+v-origin.s/size;
   const plan=yield* planting(a,b,origin,top);
   parts.push(plan.roots);
   // The planting survey already has every two-unit height. Finish the
   // distant surface on that grid in the same incremental work queue.
   const patch=yield* make(a,b,origin,top,plan);
   tile.land.push(patch);
   tile.mesh.add(patch);
  }
  sky.ridges.seed(tile.mesh,parts);
  // Only the bounding sphere and tree data are needed from here on.
  // Release the temporary index buffers even if the pilot stays nearby.
  tile.mesh.layers.disable(0);
  tile.mask=0;tile.quarters=null;
  const geo=tile.mesh.geometry;
  geo.dispose();geo.setDrawRange(0,0);geo.setIndex(null);
  for(const name in geo.attributes)if(name!=='position')geo.deleteAttribute(name);
 }
 // A cold jump can put a whole valley on screen at once. Keep a light
 // survey underneath unfinished plots while the height cache fills.
 const farSize=2*size,coarse=3*stride,horizonRadius=()=>392-32*sky.quality;
 function skyline(i,j,origin,top){
  const hill=(x,s)=>hills.surface(x+origin.x-6,s+origin.s-35,top(x,s));
  const pos=[],col=[],meadow=[],climate=[],quarters=[[],[],[],[]],nx=farSize/coarse+1;
  const ids=[],rim=new Map();
  function vertex(x,s,h){
   const k=ids.length;
   ids.push(bed(col,meadow,climate,x+origin.x-6,s+origin.s-35,0,h));
   pos.push(x,h,-s);
   return k;
  }
  for(let v=0;v<nx;v++)for(let u=0;u<nx;u++){
   const x=i*farSize+coarse*u-origin.x,s=j*farSize+coarse*v+1-origin.s;
   vertex(x,s,hill(x,s));
  }
  // Stitch the temporary perimeter to the two-unit survey. Any one
  // quarter can finish first, even across the edge of a neighbouring tile.
  const steps=size/coarse;
  for(let v=0;v<nx-1;v++)for(let u=0;u<nx-1;u++){
   const k=v*nx+u,ix=quarters[(u>=steps?2:0)+(v>=steps?1:0)];
   const edges=[v%steps===0,(u+1)%steps===0,(v+1)%steps===0,u%steps===0];
   if(!edges.some(Boolean)){ix.push(k,k+1,k+nx+1,k,k+nx+1,k+nx);continue}
   const corners=[k,k+1,k+nx+1,k+nx];
   const mid=vertex(pos[k*3]+coarse*.5,-pos[k*3+2]+coarse*.5,(pos[k*3+1]+pos[(k+nx+1)*3+1])*.5);
   for(let side=0;side<4;side++){
    const a=corners[side],b=corners[(side+1)%4];
    let last=a;
    if(edges[side])for(let t=stride;t<coarse;t+=stride){
     const x=mix(pos[3*a],pos[3*b],t/coarse),s=-mix(pos[3*a+2],pos[3*b+2],t/coarse);
     const key=x+','+s;
     if(!rim.has(key))rim.set(key,vertex(x,s,hill(x,s)));
     const p=rim.get(key);ix.push(last,p,mid);last=p;
    }
    ix.push(last,b,mid);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geo.setIndex(quarters.flat());geo.computeVertexNormals();
  geo.setAttribute('climate',new T.Float32BufferAttribute(climate,3));
  geo.setAttribute('meadow',new T.Float32BufferAttribute(meadow,3));
  geo.setAttribute('garden',new T.BufferAttribute(new Uint8Array(ids),1));
  const mesh=new T.Mesh(geo,sky.terrain);
  // Water and sky are the backdrop for the distant fade. Keep both
  // surveys ahead of the blended ridge forest (.8).
  mesh.renderOrder=.75;
  const keys=quarters.map((_,q)=>(2*i+(q>>1))+','+(2*j+(q&1)));
  return {mesh,keys,quarters,land:[],mask:15};
 }
 // Exactly one mesh owns each quarter. The six-unit fallback only fills
 // cold, unsurveyed patches. A finished slope never moves with the camera.
 function selectGround(tile){
  const {land,keys,quarters,mesh}=tile;
  let mask=0;
  for(let q=0;q<4;q++){
   const show=!tiles.has(keys[q]);
   if(land[q])land[q].visible=show;
   else if(show)mask|=1<<q;
  }
  if(mask===tile.mask)return;
  tile.mask=mask;
  const geo=mesh.geometry;
  // Keep gathering the ridge trees even when the coarse draw is retired.
  if(mask)mesh.layers.enable(0);else mesh.layers.disable(0);
  let n=0;
  for(let q=0;q<4;q++)if(mask&(1<<q)){
   geo.index.array.set(quarters[q],n);n+=quarters[q].length;
  }
  geo.setDrawRange(0,n);
  if(n)geo.index.needsUpdate=true;
 }
 function* make(i,j,origin,top,survey){
  const landOnly=!!survey;
  const {heights:floorGrid,surface:heights,mask,sites,falls}=survey||(yield* planting(i,j,origin,top));
  const pos=[],normals=[],tints=[],meadow=[],climate=[],faces=[],wide=[];
  const trees=landOnly?null:facets(T,false,true);
  const branches=landOnly?null:branchWood(T,bark);
  if(trees)trees.limb=branches.limb;
  const grove=trees&&woodland(T,sky,books[0],trees,17329+(i+origin.x/size)*293+(j+origin.s/size)*2161,true);
  const seedBank=[],gardens=[];
  const moisture=[],thickets=[];
  function rootBed(x,z){
   const u=(x-i*size)/stride,v=(-z-j*size-1)/stride;
   const a=floor(u),b=floor(v),k=b*side+a;
   if(a<0||a>=n||b<0||b>=n||(mask[b*n+a]&(wooded|verge|logBank))!==wooded)return NaN;
   return landHeight(heights[k],heights[k+1],heights[k+side],heights[k+side+1],u-a,v-b);
  }
  let planted=false,leafy=false;
  for(let t=0;t<=n;t++)for(let r=0;r<=n;r++)pos.push(i*size+r*stride,heights[t*side+r],-j*size-t*stride-1);
  const centres=[],shore=[],portals=[];
  // Match the Float32 survey even on the first uncached neighbour read.
  const edge=(x,s)=>hills.surface(x+origin.x-6,s+origin.s-35,Math.fround(top(x,s)));
  for(let t=0;t<=n;t++)for(let r=0;r<=n;r++){
   const x=i*size+r*stride,s=j*size+t*stride+1,k=t*side+r;
   if(r===0&&t%5===0)yield;
   const X=x+origin.x-6,S=s+origin.s-35,u=X/stride,v=S/stride;
   const h=heights[k],m=landHash(u,v);
   const west=r?heights[k-1]:edge(x-stride,s),east=r<n?heights[k+1]:edge(x+stride,s);
   const south=t?heights[k-side]:edge(x,s-stride),north=t<n?heights[k+side]:edge(x,s+stride);
   const grade=max(abs(west-h),abs(south-h),abs(east-h),abs(north-h));
   const nx=west-east,nz=north-south,scale=1/hypot(nx,2*stride,nz);
   normals.push(nx*scale,2*stride*scale,nz*scale);
   const bowl=clamp((east+west+north+south-4*h)*.065,-.055,.27);
   // Wider derivatives describe the distant folds. The same samples on
   // either side of a tile boundary keep lighting continuous across it.
   const dx6=(r>=3?heights[k-3]:edge(x-coarse,s))-(r<=n-3?heights[k+3]:edge(x+coarse,s));
   const dz6=(t<=n-3?heights[k+3*side]:edge(x,s+coarse))-(t>=3?heights[k-3*side]:edge(x,s-coarse));
   const m6=1/hypot(dx6,2*coarse,dz6);
   wide.push(dx6*m6,2*coarse*m6,dz6*m6,bowl);
   const patch=detailHill(X+12,S,13);
   const id=bed(tints,meadow,climate,X,S,bowl,h,patch);
   gardens.push(id);
   if(r===n||t===n)continue;
   const gate=hills.mouth(X,S);
   if(gate){portals.push([k,gate]);continue}
   const far=heights[k+side+1];
   const lift=centreLift(h,east,north,far),mid=(h+far)*.5+lift;
   // Carry the lakebed beyond the depth fade so the reflected depth
   // doesn't run off a square cell edge while the shallows are visible.
   const peak=max(h,north,east,far,mid);
   if(peak>-.43){
    // Keep every shared edge and the Hermite shore. Out past the fade,
    // omit only interior fans whose diagonal misses by under .04 units.
    if(landOnly&&abs(lift)<.04&&min(h,north,east,far,mid)>.12){
     faces.push(k,k+1,k+side+1,k,k+side+1,k+side);
     continue;
    }
    const j=pos.length/3;
    pos.push(x+stride*.5,mid,-s-stride*.5);
    centres.push(k);
    const target=peak>0&&min(h,north,east,far,mid)<=0?shore:faces;
    target.push(k,k+1,j,k+1,k+side+1,j,k+side+1,k+side,j,k+side,k,j);
   }
   if(landOnly)continue;
   const cell=t*n+r,use=mask[cell],site=sites[cell];
   if(!use)continue;
   const roadside=!!(use&verge);
   const dx=landHash(5*v,u),ds=landHash(-u,v),xx=x+dx*stride,z=-s-ds*stride;
   const base=landHeight(h,east,north,far,dx,ds);
   const jitter=landHash(v+13,u),paint=biomePaint[id];
   // The rock face is the ridge itself. Scree collects on low slopes
   // under a cliff. No detached pinnacles on the vertical walls.
   const ice=id===2||id===9,sandstone=id===4;
   // Wind combs the grasses in bands. Follow the actual four triangles
   // under each patch, including the folded centre of a steep tile.
   const flow=woodlandFlow(X,S,patch);
   const shelter=patch+.14*flow;
   const tileSlope=max(abs(h-east),abs(h-north),abs(east-far),abs(north-far));
   const grassLine=ice?18:id===7?24:sandstone?27:37+3*shelter;
   if(tileSlope<2.58&&max(h,east,north,far)>.17&&base<grassLine&&(!sandstone||shelter>.55||base<2)){
    // Each patch keeps all four terrain heights. A vertex is rooted on
    // exactly the same folded surface used for the ground and collisions.
    const power=(id===2?.42:id===9?.93:sandstone?.59:id===3?1.16:id===6?1.08:1)*(.98+.248*flow+.12*jitter)*ramp(2.58,1.28,tileSlope);
    // Sign bit flags a possible shoulder without growing the instance buffer.
    // A negative seed identifies ground beside a log. Omit large
    // rosettes and flowers there without another instance attribute.
    const bank=use&logBank,ledge=tileSlope>1.45;
    seedBank.push(x,-s,bank||ledge?-m:m,(roadside?-power:power)*(bank?.64:1)*ramp(grassLine,grassLine-8,base),h,east,north,far,meadow[k*3],meadow[k*3+1],meadow[k*3+2],id);
    // Survey colonies once. A damp hollow can support several kinds of
    // undergrowth without giving every two-unit cell its own rosette.
    const wet=soilWater(id,base,bowl,patch),drift=detailHill(X-371,S+83,5);
    const pocket=.48*wet+.42*drift+.1*patch;
    moisture.push(round(255*pocket));
    // Low, spreading scrub below the tree line, with open ground between
    // runs. The woodland mask reserves rail cuts, buildings and paths.
    if(!site&&(use&wooded)&&!bank&&!roadside&&tileSlope<.94&&
       base>1.03&&base<(ice?9:sandstone?8:18)&&!(id===6&&abs(patch-.51)<.093)){
     const fringe=ramp(.13,.36,patch)*ramp(.78,.5,patch);
     const stand=ramp(.43,.76,drift+.16*(wet-.46));
     const odds=(.14+.49*fringe)*stand*(ice?.51:sandstone?.32:1);
     if(jitter<odds){
      const flora=underwood[id],kind=flora[2+floor(2.99*detailHill(X,S+161,9))];
      const size=(.61+.57*stand+.51*ds)*(ice||sandstone?.71:1);
      const a=.19+.62*dx,b=.19+.62*ds;
      thickets.push([x+2*a,landHeight(h,east,north,far,a,b),-s-2*b,size,flora[flow>.48?1:0],0,kind]);
      if(stand>.63&&m>.55){
       const u=1-a,v=b>.5?.1:.9;
       thickets.push([x+2*u,landHeight(h,east,north,far,u,v),-s-2*v,size*(.42+.27*dx),flora[0],0,kind]);
      }
     }
    }
   }
   if(use&aisle){
    const o=zoneAt(X,S),walk=woodWalks[o.id];
    const t=S-o.s+35+ds*stride-walk.s;
    const across=abs(X-o.x+6+dx*stride-walk.x-.08*t-.73*sin(t*.19));
    const vigour=sandstone?.57:ice?.68:1;
    if(across>1.77+.51*flow&&m>1-.68*vigour){
     const tint=underwood[id][jitter>.63?1:0];
     const variety=underwood[id][2+floor(2.99*((.78*patch+.22*jitter+flow*.14+1)%1))];
     grove.bush(xx,base,z,(.72+.94*jitter)*(.36+.64*vigour),tint,0,variety);
     if(m>.69&&vigour===1){
      const a=.17+dx*.48,b=.43+.38*ds;
      grove.bush(x+2*a,landHeight(h,east,north,far,a,b),-s-2*b,.46+.71*dx,tint,0,variety);
     }
     leafy=true;
    }
    if(m<.17+.17*vigour){
     grove.spray(xx,base+.287,z,1.14,.74,underwood[id][1],5);
     leafy=true;
    }
    continue;
   }
   if(!(use&wooded))continue;
   if(use&logBank&&!site)continue;
   if(!site&&!ice&&!sandstone&&grade>1.21&&base>1&&base<32){
    // Favour a sheltered hollow or a break in slope under a runoff seam.
    // Exposed spurs, dry summits and sheer faces keep only the rock's lichen.
    const wet=soilWater(id,base,bowl,patch);
    const pocket=.53*wet+.33*patch+.14*detailHill(X,S,5);
    const cover=ramp(.39,.77,pocket)*ramp(32,12,base)*ramp(6.8,2,grade);
    if(m<cover*.61&&cliffPlants(grove,id,x,s,stride,h,east,north,far,nx,nz,dx,ds,jitter,wet))leafy=true;
   }
   if(site?.young){
    const {H,form}=site;
    if(site.shape==='fir')grove.firTree(xx,base-.1,z,H,ice&&(id===2||h>14));
    else{
     const leaf=crownInks(id,form),lean=.21*H*(2*dx-1),rise=1.91*H;
     const bark=form==='birch'?'#d3c6a8':'#784951';
     grove.stem(xx,base-.16,z,xx+lean,base+rise,z,H*.061,H*.012);
     trees.limb(xx,base-.16,z,H*.061,H*.012,rise+.16,bark,5,lean,0,site.wet);
     for(let j=0;j<4;j++){
      const f=.48+.15*j,a=TAU*m+2.4*j,w=H*(.43-.11*j);
      const u=cos(a)*w,v=sin(a)*w;
      if(j<3)trees.limb(xx+lean*(f-.18),base+rise*(f-.18),z,H*.026,.008,
       rise*.18,bark,3,u+lean*.18,v);
      grove.spray(xx+lean*f+u,base+rise*f,z+v,H*(.92-.066*j),H*.65,
       leaf[j===0?0:j===3?2:1],form==='cherry'?7:j%2,false,null,leavesByName[form]);
     }
    }
    planted=leafy=true;
    continue;
   }
   if(!sandstone&&site?.shape==='bough'){
    const {H,form}=site;
    wildTree(trees,grove,id,xx,base,z,H,m,form,false,0,rootBed,null,site.wet,site.age);
    if(jitter>.63&&flow<-.08){
     const flora=underwood[id];
     grove.bush(xx,base-.05,z,.67+dx*.72,flora[0],0,flora[2+floor(2.99*ds)]);
    }
    // A cool fern skirt underneath the taller patches, away from paths.
    // Stay on the same surveyed triangle and leave the sunny gaps open.
    if(jitter>.79-.6*site.wet&&flow>.56-.84*site.wet){
     const a=.17+.61*ds,b=.14+.69*dx,Y=landHeight(h,east,north,far,a,b);
     const scale=.69+.56*site.wet;
     grove.spray(x+2*a,Y+.38*scale,-s-2*b,1.88*scale,1.27*scale,underwood[id][1],4);
    }
    planted=leafy=true;
    continue;
   }
   if(grade>.72&&grade<1.94&&base<9&&patch>.61&&m>.79){
    for(let a=0;a<3;a++){
     const r=(.29+.53*jitter)*(1-a*.28);
     trees.stone(xx+a*.33*sin(u),base-r*.87,z+a*.34*cos(v),r*1.31,r*1.19,paint[a===1?3:4],6);
    }
    planted=true;
   }
   if(grade>(ice?2.44:1.93)||sandstone||h>(ice?24:20)){
    // A few deep-rooted trees follow the washes, leaving the dunes open.
    if(site){
     wildTree(trees,grove,id,xx,base,z,site.H,m,site.form,false,0,rootBed,null,site.wet,site.age);
     planted=leafy=true;
    }else if(sandstone&&grade<1.7&&h<16&&patch>.49&&m>.78){
     const H=1.1+1.55*jitter;
     trees.drum(xx,base-.38,z,.195,.154,H+.38,'#508568',7);
     trees.stone(xx,base+H-.13,z,.159,.22,'#80a271',6);
     for(const a of [-1,1]){
      trees.drum(xx,base+H*.35,z,.127,.122,.27,'#528762',6,a*.41);
      trees.drum(xx+a*.41,base+H*.35+.26,z,.123,.112,.49*dx+.15,'#78a259',6);
     }
     if(jitter>.62)trees.stone(xx,base+H+.047,z,.139,.231,'#ff6756');
     planted=true;
    }
    continue;
   }
   if(ice){
    if(site){
     const {H,twin}=site;
     grove.firTree(xx,base-.1,z,H,id===2||h>13.5+jitter*4);
     if(twin)grove.firTree(x+.28,landHeight(h,east,north,far,.14,.36)-.1,-s-.72,twin,id===2||h>16);
     planted=leafy=true;
    }
    continue;
   }
   if(m<.31)continue;
   if(base<.69&&grade<1.62){
    if(m>.53){
     for(let j=0;j<3;j++){
      const D=.17+jitter*.46;
      trees.stone(xx+.34*sin(j*3),base-D*.98,z-.38*cos(j),D*(1.29-j*.25),D*(1.45-j*.16),paint[j?3:4],6);
     }
     planted=true;
    }
    if(id===3||id===8){grove.spray(xx,base+.33,z,1.91,1.44,paint[7],5);leafy=true}
    continue;
   }
   if(id===6&&grade<1.4&&patch<.7){
    // Open fields use the same bent stems as the meadow. Low hedges
    // and drifts of poppies gather along just one of the contour lines.
    if(m>.51&&abs(patch-.51)<.093){
     grove.bush(xx,base,z,.77+.77*jitter,flow>.2?'#638f3d':'#408958',0,
       flow<-.5?1:flow<.1?5:flow<.6?0:2);leafy=true;
    }else if(m>.69&&flow>.47){
     grove.spray(xx,base+.32,z,1.52,.95,'#ffd245',5);leafy=true;
    }
    continue;
   }
   if(base<1.25||patch<.32||id===6&&patch<.61){
    if(m>.77){
     if(id===3||id===6)grove.spray(xx,base+.29,z,1.77,1.09,id===3?'#66c6a3':'#f2c336',5);
     else grove.flowers(xx,base,z,.43+jitter*.61);
     leafy=true;
    }
    continue;
   }
   if(!site)continue;
   const {H,form:kind}=site,R=.21*H+.11;
   planted=true;leafy=true;
   if(site.shape==='fir'){grove.firTree(xx,base,z,H,false);continue}
   const lean=sin(u*.85+v*.38)*.154*H,twist=cos(jitter*13)*.142*H;
   const rootX=xx+lean*.64,rootZ=z+twist*.44;
   const raise=H*(.64+.44*treeHabits[kind][1]*treeHabits[kind][2]);
   if(id!==5){
    const trunk=jitter>.66?'#85594b':jitter>.24?'#684651':'#704c40';
    const fork=H*.38+raise;
    grove.stem(xx,base-.28,z,rootX,base+fork,rootZ,H*.061,H*.03);
    grove.stem(rootX,base+fork,rootZ,xx+lean,base+raise+H*.857,z+twist,.03*H,.008*H);
    trees.limb(xx,base-.28,z,H*.061,H*.03,fork+.28,trunk,6,rootX-xx,rootZ-z);
    trees.limb(rootX,base+fork,rootZ,.03*H,.008*H,.477*H,trunk,5,lean*.36,twist*.56);
    if(H>3.3)for(let j=0;j<3;j++){
     const theta=m*16+j*2.09,X=H*.084*sin(theta),Z=H*.084*cos(theta);
     trees.limb(xx+X,base-.106,z+Z,.037*H,.013*H,H*.216+.106,trunk,3,.33*lean-X,.24*twist-Z);
    }
   }
   if(id===5){
    // The wild relatives share the house caps' paint, at a tenth of
    // their mesh density. Keep this in the terrain tile's existing draw.
    const N=9,phase=dx*TAU,stem=H*(.56+.08*ds);
    grove.stem(xx,base-.34,z,xx+lean,base+stem,z+twist,H*.072,H*.039);
    const hue=jitter>.69?'#b6458c':m>.76?'#6954af':'#9a57b5';
    trees.drum(xx,base-.34,z,H*.072,H*.039,stem+.34,'#b98394',7,lean,twist);
    const row=(i,t)=>{
     const a=i*TAU/N+phase,A=PI*t*.5;
     const d=R*(1.46+.27*ds)*cos(A)*(1+.069*sin(3*a+phase));
     return [xx+lean+d*cos(a)+t*lean*.24,base+stem+H*(.043+.316*sin(A))+.092*d*sin(4*a),z+twist+d*sin(a)];
    };
    trees.shell(N,3);
    for(let k=0;k<3;k++)for(let a=0;a<N;a++){
     const u=k/3,v=(k+1)/3;
     trees.inlay(row(a,u),row(a,v),row(a+1,v),row(a+1,u),41,u,a/N,v,(a+1)/N,hue);
    }
    const heart=[xx+lean,base+stem-.042*H,z+twist];
    for(let a=0;a<N;a++)trees.inlay(heart,row(a,0),row(a+1,0),heart,42,0,a/N,1,(a+1)/N,hue);
    grove.spray(xx,base+.08*H,z,2*R,.24*H,'#c586dd',5);
   }else{
    // Saplings inherit the fork height and crown proportions of the
    // surrounding stand, with the same four limbs as the old seedling.
    const [arm,cap,tall,start,taper,wind]=treeHabits[kind];
    const leaf=crownInks(id,kind);
    const spread=(id===1?1.06:1)*(.86+.41*ds);
    for(let k=0;k<4;k++){
     const q=m*13+k*2.41,reach=arm*H*(.93-.29*k*taper)*(.93+.29*sin(q+v));
     const ox=cos(q)*reach+lean*.36+wind*H*k*.19,oz=sin(q)*reach+twist*.56;
     const Y=base+raise+H*(mix(start-.095,1.025,k/3)+.049*sin(q+v));
     if(k<3){
      const joint=raise+H*(.272+.098*k+.046*cos(q)),fork=raise+.38*H;
      const f=clamp((joint-fork)/(.477*H));
      const X=joint<fork?mix(xx,rootX,joint/fork):rootX+.36*f*lean;
      const Z=joint<fork?mix(z,rootZ,joint/fork):rootZ+.56*f*twist;
      trees.limb(X,base+joint,Z,H*(.021+.004*dx),.011,Y-base-joint,'#704952',4,rootX+ox-X,rootZ+oz-Z);
     }
     const width=H*cap*(1.16+.21*sin(u+q))*spread*1.16;
     const height=H*(cap*tall)*(1.22+.34*dx+.11*cos(q));
     const tone=leaf[k===0?0:k===3?2:1];
     grove.spray(rootX+ox,Y,rootZ+oz,width,height,tone,kind==='cherry'?7:k%2,false,null,leavesByName[kind]);
    }
    if(id===3)grove.ivy(xx,base+raise+H*.54,z,H*.69,H*.45);
   }
   if(m>.84){
    const a=dx*.65,b=ds*.79,flora=underwood[id];
    grove.bush(x+2*a,landHeight(h,east,north,far,a,b),-s-2*b,.73+.74*jitter,flora[jitter>.63?1:0],0,
     flora[2+floor(((patch+.11*flow+.21*dx+1)%1)*3)]);
   }
  }
  if(!landOnly)for(let id=1;id<origins.length;id++){
   const walk=woodWalks[id],other=origins[id];
   if(!walk||abs(walk.x+other.x-origin.x-i*size-30)>46||abs(walk.s+other.s-origin.s-j*size-30)>87)continue;
   const at={x:other.x-origin.x,s:other.s-origin.s};
   const left=i*size-at.x,bottom=j*size+1-at.s;
   if(walk.x<left-15||walk.x>left+size+15||walk.s<bottom-56||walk.s>bottom+size+36)continue;
   if(oldGrowth(trees,grove,id,walk,left,bottom,at))planted=leafy=true;
  }
  if(!landOnly)for(const fall of falls){
   fallenTree(trees,grove,fall,i*size,j*size+1,heights,n,mask,wooded);
   planted=leafy=true;
  }
  // Keep the seed sequence of the established trees and windfalls intact.
  for(const bush of thickets){grove.bush(...bush);leafy=true}
  for(const k of centres){
   gardens.push(gardens[k]);
   const a=k*3,b=(k+side)*3,y=heights[k],p=heights[k+1],q=heights[k+side],d=heights[k+side+1];
   const dx=y+q-p-d,dz=q+d-y-p,m=1/hypot(dx,2*stride,dz);
   normals.push(dx*m,2*stride*m,dz*m);
   for(let i=0;i<4;i++){
    const t=k*4+i,b=t+side*4;
    wide.push(.25*(wide[t]+wide[t+4]+wide[b]+wide[b+4]));
   }
   for(const arr of [tints,climate,meadow])for(let i=0;i<3;i++)
    arr.push((arr[a+i]+arr[a+3+i]+arr[b+i]+arr[b+3+i])*.25);
  }
  // A portal cuts a square into a high half above the vault and a low
  // half approaching the track. End both polygons exactly at the masonry.
  for(const [k,gate] of portals){
   const corners=[k,k+1,k+side+1,k+side],cuts=[];
   const depths=corners.map(a=>gate.depth(pos[3*a]+origin.x-6,-pos[3*a+2]+origin.s-35));
   for(let j=0;j<4;j++){
    const next=(j+1)%4;
    if((depths[j]>=0)===(depths[next]>=0))continue;
    const a=corners[j],b=corners[next],t=depths[j]/(depths[j]-depths[next]);
    const x=mix(pos[3*a],pos[3*b],t),z=mix(pos[3*a+2],pos[3*b+2],t);
    cuts.push({j,x,z,u:gate.side(x+origin.x-6,-z+origin.s-35),a,b,t,low:mix(floorGrid[a],floorGrid[b],t),hill:mix(heights[a],heights[b],t)});
   }
   if(!cuts.length){faces.push(k,k+1,k+side+1,k,k+side+1,k+side);continue}
   const [a,b]=cuts;
   function lip(u,above){
    const t=a.u===b.u?0:(u-a.u)/(b.u-a.u),x=mix(a.x,b.x,t),z=mix(a.z,b.z,t);
    const v=abs(u),base=mix(a.low,b.low,t);
    const high=mix(gate.y+tunnelLip(v),mix(a.hill,b.hill,t),ramp(5,6.5,v));
    const h=above?high:mix(base,high,ramp(3.3,5,v));
    const index=pos.length/3;
    pos.push(x,h,z);
    for(const arr of [normals,wide]){
     const count=arr===wide?4:3;
     for(let j=0;j<count;j++){
      const at=p=>mix(arr[p.a*count+j],arr[p.b*count+j],p.t);
      arr.push(mix(at(a),at(b),t));
     }
    }
    gardens.push(bed(tints,meadow,climate,x+origin.x-6,-z+origin.s-35,wide[4*index+3],h));
    return index;
   }
   for(const above of [false,true]){
    const loop=[];
    for(let j=0;j<4;j++){
     if((depths[j]>=0)===above)loop.push(corners[j]);
     if(j!==a.j&&j!==b.j)continue;
     const [p,q]=j===a.j?[a,b]:[b,a];
     loop.push(lip(p.u,above));
     if((depths[j]>=0)===above){
      const knots=[-5,-3.3,-2.7,2.7,3.3,5];
      if(p.u>q.u)knots.reverse();
      for(const u of knots)if((u-p.u)*(u-q.u)<0)loop.push(lip(u,above));
     }
    }
    // Fan from the deepest corner. A corner grazing the wall would
    // squeeze the whole change in slope into a paper-thin strip.
    const anchor=corners[depths.indexOf(above?max(...depths):min(...depths))];
    const start=loop.indexOf(anchor),count=loop.length;
    for(let j=2;j<count;j++)faces.push(anchor,loop[(start+j-1)%count],loop[(start+j)%count]);
   }
  }
  // Only split edges that cross the water. The endpoint slopes give
  // the Hermite midpoint on both sides of a shared edge, even between
  // streamed tiles. Keep the original survey everywhere on dry land.
  if(shore.length){
   const splits=new Map();
   function halve(a,b){
    const key=min(a,b)*65536+max(a,b);
    if(splits.has(key))return splits.get(key);
    const i=a*3,j=b*3,k=pos.length/3,dx=pos[j]-pos[i],dz=pos[j+2]-pos[i+2];
    const grade=u=>-(dx*normals[u]+dz*normals[u+2])/normals[u+1];
    const limit=min(.084,.37*abs(pos[i+1]-pos[j+1]));
    const curve=clamp((grade(i)-grade(j))*.125,-limit,limit);
    pos.push(pos[i]+dx*.5,(pos[i+1]+pos[j+1])*.5+curve,pos[i+2]+dz*.5);
    for(const arr of [normals,tints,meadow,climate])for(let q=0;q<3;q++)
     arr.push((arr[i+q]+arr[j+q])*.5);
    for(let q=0;q<4;q++)wide.push(.5*(wide[a*4+q]+wide[b*4+q]));
    gardens.push(gardens[pos[i+1]>0?a:b]);
    splits.set(key,k);
    return k;
   }
   for(let q=0;q<shore.length;q+=3){
    let a=shore[q],b=shore[q+1],c=shore[q+2];
    const A=pos[a*3+1]>0,B=pos[b*3+1]>0,C=pos[c*3+1]>0;
    if(A===B&&A===C){faces.push(a,b,c);continue}
    if(A===B)[a,b,c]=[c,a,b];
    else if(A===C)[a,b,c]=[b,c,a];
    const u=halve(a,b),v=halve(a,c);
    faces.push(a,u,v,u,b,c,u,c,v);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  geo.setIndex(faces);geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  const slopes=new Int8Array(wide.length);
  for(let i=0;i<wide.length;i++)slopes[i]=round(wide[i]*127);
  geo.setAttribute('wideSlope',new T.BufferAttribute(slopes,4,true));
  geo.setAttribute('climate',new T.Float32BufferAttribute(climate,3));
  geo.setAttribute('meadow',new T.Float32BufferAttribute(meadow,3));
  geo.setAttribute('garden',new T.BufferAttribute(new Uint8Array(gardens),1));
  const mesh=new T.Mesh(geo,sky.terrain);
  if(landOnly){mesh.renderOrder=.75;return mesh}
  if(seedBank.length)geo.sprouts={cells:new Float32Array(seedBank),moisture:new Uint8Array(moisture)};
  let wood=null,limbs=null,crowns=null;
  if(planted){
   yield;
   const rocks=trees.mesh(sky.alpine);
   if(rocks.geometry.attributes.position.count)mesh.add(wood=rocks);
   limbs=branches.mesh();
   if(limbs)mesh.add(limbs);
  }
  mesh.traverse(m=>m.layers.enable(1));
  // Keep the outer slopes in the main view. Water carries only the
  // nearest silhouettes, and trunks disappear into their crowns first.
  if(leafy)mesh.add(crowns=grove.mesh());
  return {heights:floorGrid,mesh,i,j,wood,limbs,crowns};
 }
 // During a map crossing, survey the landing area without changing the
 // live origin or adding foreign scenery to the current render graph.
 function* preview(next,cache){
  const origin=origins[next],saved=bayJournal(next).position;
  const {x,s}=saved&&[saved.x,saved.s].every(Number.isFinite)&&abs(saved.x)<10000&&abs(saved.s)<10000?saved:waters[next].dock;
  const top=(x,s)=>worldGround(x+origin.x-6,s+origin.s-35);
  const X=x+origin.x,S=s+origin.s,half=farSize*.5,range=horizonRadius();
  for(let i=floor((X-range)/farSize);i<=floor((X+range)/farSize);i++)
   for(let j=floor((S-range)/farSize);j<=floor((S+range)/farSize);j++){
    const dx=max(0,abs((i+.5)*farSize-X)-half),ds=max(0,abs((j+.5)*farSize-S)-half);
    if(dx*dx+ds*ds>range*range)continue;
    const tile=skyline(i,j,origin,top);
    yield* populate(tile,i,j,origin);
    cache.horizon.set(i+','+j,tile);yield;
   }
  const nearest=[];
  for(let i=floor((x-68)/size);i<=floor((x+68)/size);i++)
   for(let j=floor((s-68)/size);j<=floor((s+68)/size);j++){
    const a=max(0,abs((i+.5)*size-x)-size*.5),b=max(0,abs((j+.5)*size-s)-size*.5);
    if(a*a+b*b<=68*68)nearest.push({i,j,d:a*a+b*b});
   }
  for(const {i,j} of nearest.sort((a,b)=>a.d-b.d)){
   const tile=yield* make(i,j,origin,top);
   cache.tiles.set((i+origin.x/size)+','+(j+origin.s/size),tile);yield;
  }
 }
 function accept(cache){
  for(const [dest,src] of [[tiles,cache.tiles],[distant,cache.horizon]]){
   for(const [key,tile] of src)if(!dest.has(key)){
    dest.set(key,tile);group.add(tile.mesh);
   }
  }
 }
 function tileDetail(tile,x,s){
  const X=(tile.i+.5)*size,S=(tile.j+.5)*size+1;
  const dx=max(0,abs(x-X)-size*.5),dz=max(0,abs(s-S)-size*.5);
  const d=dx*dx+dz*dz;
  if(d<86*86)tile.mesh.layers.enable(2);else tile.mesh.layers.disable(2);
  // Match the alpine shader's 162-unit edge plus the streaming margin.
  if(tile.wood)tile.wood.visible=d<186**2;
  const {limbs,crowns}=tile;
  if(limbs){
   const {geometry:geo,userData:runs}=limbs;
   // The shader finishes each fade first. Allow for the 13 m streaming
   // step, camera setback and limbs extending outside their plot.
   const count=d>(branchEnd+24)**2?runs.trunk:d>(twigEnd+24)**2?runs.limbs:runs.full;
   geo.setDrawRange(0,count);limbs.visible=count>0&&d<198**2;
  }
  if(crowns)crowns.visible=d<195**2;
  return tile;
 }
 // Sample the same triangle diagonal and allow for the canopy. The
 // reserved lanes stay at street or water height, right to their exits.
 function sample(x,s,groundOnly=false){
  const X=x+origin.x-6,S=s+origin.s-35;
  const i=floor(x/size),j=floor((s-1)/size),tile=tiles.get(tileKey(i,j));
  let height;
  if(tile){
   const u=(x-i*size)/stride,v=(s-1-j*size)/stride,a=floor(u),b=floor(v),k=a+b*side,m=tile.heights;
   height=landHeight(m[k],m[k+1],m[k+side],m[k+side+1],u-a,v-b);
  }else height=groundAt(X,S);
  // A pilot taking the low route follows the stream surface above the bed.
  if(origin.id===0&&s>=351&&s<=467&&x> -60&&x< -19){
   const t=s-392;
   if(abs(x+44-bellBend(t))<bellWidth(t)+1.7)height=max(height,bellLevel(t));
  }
  return groundOnly?max(0,height):clearance(origin.id,x,s,height);
 }
 // Resolve the ground under the player immediately. The remaining
 // survey distance is also used by the distant tree silhouettes.
 // A recentre drops any unfinished generator before changing coordinates.
 let lastX=Infinity,lastS=Infinity,waiting=[],lastQuality=-1;
 const apron=sky.terrain.uniforms.apron;
 // Keep the tree fade inside the loaded ring, even between 13-unit
 // streaming updates. Load before fading in, fade out before unloading.
 const ridgeEnd=sky.ridges.ridgeEnd,margin=22;
 let lastRange=0,lastTime=time;
 function selectAll(){
  for(const tile of distant.values())selectGround(tile);
 }
 // Build exact distant plots incrementally. Leave a loaded buffer around
 // the visible woods and finish a partially surveyed plot before moving on.
 const queued=[];
 function extend(budget){
  if(!queued.length)return;
  const deadline=performance.now()+budget;
  do{
   const tile=queued[queued.length-1];
   const before=tile.land.length;
   if(tile.work.next().done){tile.work=null;queued.pop()}
   if(tile.land.length!==before)selectGround(tile);
  }while(queued.length&&performance.now()<deadline);
 }
 // Normally the queued trees are ready before their distance fade starts.
 // After a jump or slow load, ease in any that are already within view.
 // Keep their birth time through turns, queue rebuilds and field changes.
 const arriving=[];
 function stream(x,s){
  const now=sky.ridges.forestTime.value;
  for(let i=arriving.length-1;i>=0;i--){
   const tile=arriving[i],weight=ramp(0,2,now-tile.plantedAt);
   for(const part of tile.mesh.children)blendScenery(part,weight);
   if(weight===1)arriving.splice(i,1);
  }
  if(!waiting.length){apron.value=0;return}
  const deadline=performance.now()+3;
  do{
   const item=waiting[waiting.length-1];
   item.work??=make(item.i,item.j,origin,top);
   const result=item.work.next();
   if(result.done){
    const tile=tileDetail(result.value,x,s);
    if(tile.mesh.children.length&&sqrt(item.d)-hypot(x-lastX,s-lastS)<191){
     tile.plantedAt=now;
     for(const part of tile.mesh.children)blendScenery(part,0);
     arriving.push(tile);
    }
    group.add(tile.mesh);tiles.set(item.key,tile);waiting.pop();
   }
  }while(waiting.length&&performance.now()<deadline);
  let edge=187;
  if(waiting.length)edge=min(edge,sqrt(waiting[waiting.length-1].d)-hypot(x-lastX,s-lastS)-6);
  apron.value=max(0,187-edge,apron.value-8);
 }
 function update(x,s){
  fleet.draw(x,s);
  const rim=abs(edgeDistance(x,s));
  lights.visible=rim<133;
  if(lights.visible)blendScenery(lights,ramp(133,82,rim));
  const target=horizonRadius(),step=20*clamp(time-lastTime,0,.05);
  lastTime=time;
  ridgeEnd.value=lastRange?clamp(target-margin,ridgeEnd.value-step,ridgeEnd.value+step):target-margin;
  // Keep the camera boom, camera turns and the 13-unit update stride
  // out of the distance calculation. All quarters use the pilot's centre.
  sky.terrain.uniforms.horizon.value.set(x,-s,ridgeEnd.value);
  const range=ridgeEnd.value>target-margin?lastRange:target;
  if(hypot(x-lastX,s-lastS)<13&&lastQuality===sky.quality&&lastRange===range){
   const pending=waiting.length;
   stream(x,s);
   if(pending!==waiting.length)selectAll();
   extend(waiting.length?1.4:3.5);
   return;
  }
  lastX=x;lastS=s;waiting=[];lastQuality=sky.quality;lastRange=range;
  const wanted=new Set(),radius=202;
  for(let i=floor((x-radius)/size);i<=floor((x+radius)/size);i++)
   for(let j=floor((s-radius)/size);j<=floor((s+radius)/size);j++){
    const X=(i+.5)*size,S=(j+.5)*size;
    const a=max(0,abs(X-x)-size*.5),b=max(0,abs(S-s)-size*.5);
    if(a*a+b*b>radius*radius)continue;
    const key=tileKey(i,j);wanted.add(key);
    if(tiles.has(key))tileDetail(tiles.get(key),x,s);
    else{
     // Stream the outer strip over several frames before it enters view.
     if(a*a+b*b>68*68)waiting.push({key,i,j,d:a*a+b*b});
     else{
      const work=make(i,j,origin,top);let result;
      do{result=work.next()}while(!result.done);
      group.add(result.value.mesh);tiles.set(key,tileDetail(result.value,x,s));
     }
    }
   }
  // Bring the nearest parts of the extended ring in first.
  waiting.sort((a,b)=>b.d-a.d);
  stream(x,s);
  queued.length=0;
  const horizon=new Set(),half=farSize*.5,X=x+origin.x,S=s+origin.s;
  for(let i=floor((X-range)/farSize);i<=floor((X+range)/farSize);i++)
   for(let j=floor((S-range)/farSize);j<=floor((S+range)/farSize);j++){
    const dx=max(0,abs((i+.5)*farSize-X)-half),ds=max(0,abs((j+.5)*farSize-S)-half);
    if(dx*dx+ds*ds>range*range)continue;
    const key=i+','+j;horizon.add(key);
    if(!distant.has(key)){
     const tile=skyline(i,j,origin,top);
     tile.work=populate(tile,i,j,origin);
     distant.set(key,tile);group.add(tile.mesh);
    }
    const tile=distant.get(key);
    if(tile.work){tile.d=dx*dx+ds*ds;queued.push(tile)}
   }
  queued.sort((a,b)=>b.d-a.d);
  extend(3.5);
  for(const [key,tile] of distant)if(!horizon.has(key)){
   group.remove(tile.mesh);tile.mesh.traverse(m=>m.geometry.dispose());distant.delete(key);
  }
  for(const [key,tile] of tiles)if(!wanted.has(key)){
   group.remove(tile.mesh);tile.mesh.traverse(m=>m.geometry.dispose());tiles.delete(key);
  }
  selectAll();
 }
 // Cache a small swatch of relief under the compass. It follows the
 // world grid even when the pilot is flying far beyond the paper map.
 let relief;
 function contours(e,k){
  // A fixed texture budget at every range. Keep the samples anchored
  // to the ground grid as the radar turns and the plane moves.
  const step=2.52/k,half=26*step;
  if(!relief||relief.k!==k||max(abs(e.x-relief.x),abs(e.s-relief.s))>4*step){
   const x=round(e.x/step)*step,s=round(e.s/step)*step,el=relief?.el||document.createElement('canvas');
   el.width=el.height=52;
   const pen=el.getContext('2d');
   for(let j=0;j<52;j++)for(let i=0;i<52;i++){
    const X=x+(i-25.5)*step,S=s-(j-25.5)*step;
    const h=localGround(origin.id,X,S);
    if(h<=0)continue;
    const o=zoneAt(origin.x+X-6,origin.s+S-35);
    pen.fillStyle=o?biomePaint[o.id][h>23?5:h>16?3:h>10?4:h>5?2:h>1?1:0]:'#779588';
    pen.fillRect(i,j,1,1);
   }
   relief={x,s,k,el};
  }
  c.save();c.globalAlpha=.8;
  c.drawImage(relief.el,(relief.x-e.x-half)*k,(e.s-relief.s-half)*k,2*half*k,2*half*k);c.restore();
 }
 return {update,sample,contours,rebase,fleet,preview,accept};
}

function clearance(id,x,s,height){
 if(height<=0)return 0;
 if(onRoad(id,x,s))return height;
 if(height<22)for(const a of waters[id].towns){
  if(abs((x-a.x)*a.cs-(s-a.s)*a.sn)<29&&abs((x-a.x)*a.sn+(s-a.s)*a.cs)<108)return height;
 }
 return height+5.25*ramp(.24,2.42,height);
}

function terrainPigment(T){
 const colours=biomePaint.map(p=>p.map(s=>new T.Color(s)));
 // Interpolate pigment and snowline, never a discrete region id.
 function bed(pos,meadow,climate,X,S,bowl,h,patch=detailHill(X+12,S,13)){
  const o=zoneAt(X,S),w=passageAt(X,S),k=o?o.id:w,f=o?ramp(0,94,oceanDistance(X,S,o)):1;
  const a=colours[k],b=colours[w],v=detailHill(X-22,S,15);
  for(const c of ['r','g','b']){
   pos.push(mix(mix(a[3][c],a[4][c],v),mix(b[3][c],b[4][c],v),f));
   meadow.push(mix(mix(a[1][c],a[2][c],v),mix(b[1][c],b[2][c],v),f));
  }
  const wet=mix(soilWater(k,h,bowl,patch),soilWater(w,h,bowl,patch),f)-.48;
  const p=meadow.length-3;
  meadow[p]*=1-.31*wet;meadow[p+1]*=1-.11*wet;meadow[p+2]*=1+.24*wet;
  const frost=i=>i===2?4:i===9?18:i===7?25:54;
  // Carry the soft shadow under a stand through both ground meshes.
  const shade=(k===4||k===2?0:.155)*ramp(.4,.76,patch);
  climate.push(mix(frost(k),frost(w),f),mix(+(k===4),+(w===4),f),1-bowl-shade);
  return f<.5?k:w;
 }
 return bed;
}
