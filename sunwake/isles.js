// Static scenery is batched by island. Every structure starts at the height
// of a specific terrace. A single transform carries its footings and shore.
const rimAngles=new Map();
// Recycle only builder scratch. A published mesh owns its own attributes.
// Two arrays per size, bounded to <4 MiB even after the capital is built.
const facetBins=new Map();
function facetArray(n){return facetBins.get(n)?.pop()||new Float32Array(n)}
let facetNormals=new Float32Array(0);
function triangleNormals(p,n,packed){
 if(packed&&facetNormals.length<n&&n<=786432)facetNormals=new Float32Array(2**Math.ceil(Math.log2(n)));
 const out=packed&&facetNormals.length>=n?facetNormals:new Float32Array(n);
 for(let i=0;i<n;i+=9){
  const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2];
  const bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
  const l=1/(sqrt(x*x+y*y+z*z)||1);
  out[i]=out[i+3]=out[i+6]=x*l;
  out[i+1]=out[i+4]=out[i+7]=y*l;
  out[i+2]=out[i+5]=out[i+8]=z*l;
 }
 return out;
}
// The high bits describe the site, the low five the age of this address.
// Freeze, blowing dust, salt spray and inland damp leave different marks.
// Even a newly repainted house has some exposed footing. Zero is untagged.
function siteWear(id,seed,water=false){
 const site=id===2||id===9?4:id===4?3:id===3||id===5?1:water?2:id===8?1:0;
 return site*32+1+floor(31*landHash(seed,id+37));
}
function facets(T,soft=false,packed=soft){
 const fires=[];
 function ember(x,y,z,r,power=1,id=-1,accent=0){fires.push(x,y,z,r,power,id,accent)}
 // The sign of the throw picks up or down. Store the centre of the
 // light volume, so rotated buildings use the same culling as lanterns.
 // Bit 0 selects the local glaze, bits 1 and 2 mark the two directions.
 function wash(x,y,z,reach,power,id=-1,accent=0){
  ember(x,y+.5*reach,z,abs(reach),power,id,(reach>0?2:4)|accent);
 }
 let bevel;
 let wall=0;
 const rings=[],shells=[],ovals=[];
 // Keep analytic ellipsoid normals for faces, ears and cloth. The world
 // uses hard creases elsewhere, even where triangles share a position.
 function polish(center,u,v,w){
  const begin=used;
  return ()=>ovals.push([begin,used,center,u,v,w]);
 }
 const shell=(n,rows)=>shells.push(used,n,rows);
 // A landmark often shares a draw with its foundations. Keep the exact
 // runs of ground triangles independent of the materials on those faces.
 let banks;
 function bank(){
  const start=used;
  return ()=>{if(used>start)(banks??=[]).push([start/3,used/3])};
 }
 let uv;
 const masonry=i=>wall=Number(i);
 const cache=new Map();
 let used=0,vertices=facetArray(1152),colors=facetArray(1152),surfaces;
 // Keep the house and its roof in their ordinary shared batches. Record
 // boundaries here, and measure the finished vertices after plot rotations.
 let sites;
 function expose(key,base=0){
  (sites??=[]).push([used/3,key,base]);
 }
 function shelter(){
  const last=sites?.[sites.length-1];
  if(!last)return;
  expose(0);
  return ()=>expose(last[1],last[2]);
 }
 function grow(buf){
  if(!(buf instanceof Float32Array)){const next=new buf.constructor(buf.length*2);next.set(buf);return next}
  const n=buf.length,next=facetArray(n*2);next.set(buf);
  if(n<=147456){
   if(!facetBins.has(n))facetBins.set(n,[]);
   const bin=facetBins.get(n);
   if(bin.length<2)bin.push(buf);
  }
  return next;
 }
 function rgb(col){
  if(!cache.has(col))cache.set(col,new T.Color(col));
  return cache.get(col);
 }
 function tri(a,b,d,col,f=1){
  const v=rgb(col);
  // Write straight to the float format Three.js will upload. Flat faces
  // keep independent normals and colours along their shared edges.
  if(used===vertices.length){
   vertices=grow(vertices);colors=grow(colors);if(surfaces)surfaces=grow(surfaces);if(bevel)bevel=grow(bevel);
  }
  const k=used;
  vertices[k]=a[0];vertices[k+1]=a[1];vertices[k+2]=a[2];
  vertices[k+3]=b[0];vertices[k+4]=b[1];vertices[k+5]=b[2];
  vertices[k+6]=d[0];vertices[k+7]=d[1];vertices[k+8]=d[2];
  if(wall){
   surfaces??=new Uint8Array(vertices.length/3);
   surfaces[k/3]=surfaces[k/3+1]=surfaces[k/3+2]=wall;
  }
  for(let i=k;i<k+9;i+=3){colors[i]=v.r*f;colors[i+1]=v.g*f;colors[i+2]=v.b*f}
  used+=9;
 }
 function quad(a,b,d,e,col,f=1){tri(a,b,d,col,f);tri(d,e,a,col,f)}
 // The first two detail bytes follow the cut piece through a plot rotation.
 // A bolt shares one exposure and print offset, even across curved panels.
 function cloth(kind,a,b,c,d,col,bolt,u=0,U=1,v=0,V=1){
  const previous=wall;
  let j=used/3*4;
  wall=kind;
  if(d)quad(a,b,c,d,col);else tri(a,b,c,col);
  wall=previous;
  bevel??=new Uint8Array(vertices.length/3*4);
  const age=round(255*bolt),phase=(age*73+41)%256;
  for(const k of d?[0,1,2,2,3,0]:[0,1,2]){
   bevel[j++]=round(255*(!d&&k===2?.5:k===1||k===2?U:u));
   bevel[j++]=round(255*(k>=2?V:v));
   bevel[j++]=age;bevel[j++]=phase;
  }
 }
 // Pack each corner's offset from the centreline into the existing
 // detail bytes. Width is in millimetres. No separate cable draw.
 function cable(a,c,w,col){
  const [A,B]=beamSection(a,c,w,w),previous=wall;
  wall=92;
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   let k=used/3*4;
   quad(A[i],B[i],B[j],A[j],col);
   bevel??=new Uint8Array(vertices.length/3*4);
   for(const corner of [i,i,j,j,j,i]){
    for(let axis=0;axis<3;axis++)
     bevel[k++]=round(128+170*(A[corner][axis]-a[axis])/w);
    bevel[k++]=round(1000*w);
   }
  }
  wall=previous;
 }
 // Illustrated batches are separate so plain geometry pays nothing for UVs.
 function panel(a,b,c,d,cell,tint='#ffffff',top=0,bottom=1){
  const left=cell<8?(cell%4)*.25+.004:.003,right=left+(cell<8?.242:.994);
  const v=k=>1-(cell<8?floor(cell/4)*.25+.004+.242*k:.504+.492*k);
  const h=v(top),l=v(bottom);
  uv??=[];uv.push(left,h,right,h,right,l,right,l,left,l,left,h);
  quad(a,b,c,d,tint);
 }
 function drum(x,y,z,r,top,height,col,count=9,dx=0,dz=0,stretch=1){
  const start=used/3;
  let rim=rimAngles.get(count);
  if(!rim){
   rim=Array.from({length:count+1},(_,i)=>[cos(TAU*i/count),sin(TAU*i/count)]);
   rimAngles.set(count,rim);
  }
  const cap=[x+dx,y+height,z+dz];
  if(r&&top&&(wall===9||count>=7||wall===10))rings.push(used/3,count,wall===9?6:9,wall===9?.96:wall===10?.894:.97);
  let a=[x+r,y,z],e=[x+top+dx,y+height,z+dz];
  for(let i=0;i<count;i++){
   const q=rim[i+1],b=[x+q[0]*r,y,z+q[1]*r*stretch];
   const d=[x+q[0]*top+dx,y+height,z+q[1]*top*stretch+dz];
   if(r)tri(a,e,b,col,1-(wall===9?.006:.022)*(i%3));
   if(top){tri(b,e,d,col);if(wall!==9)tri(cap,d,e,col)}
   a=b;e=d;
  }
  // Rounded posts share lighting normals. Projecting the grain by
  // dominant normal would switch axes inside a triangle. Wrap a whole
  // number of courses around the sides and leave the cap planar.
  if(r&&top&&count>=7&&(wall===38||wall===39||wall===19)){
   const turns=clamp(round(PI*(r+top)*(1+stretch)*.5*(wall===19?.53:.224)),1,255);
   bevel??=new Uint8Array(vertices.length/3*4);
   for(let i=0;i<count;i++){
    const a=round(255*i/count),b=round(255*(i+1)/count);
    for(let j=0;j<6;j++){
     const at=(start+9*i+j)*4;
     bevel[at]=j<2||j===4?a:b;
     bevel[at+1]=turns;
    }
   }
  }
 }
 // Turn a painted sleeve around the drum. Each face owns its two ends
 // so the pattern meets itself at the seam, even after a town is rotated.
 function turned(kind,x,y,z,r,top,h,col,count=8,v=0,V=1){
  let j=used/3*4;
  const previous=wall;
  wall=kind;drum(x,y,z,r,top,h,col,count);wall=previous;
  bevel??=new Uint8Array(vertices.length/3*4);
  // The rim radii let the shader undo taper across each triangle diagonal.
  const panels=kind===87||count%2||count<8?count:count/2;
  const uv=(u,t)=>{
   bevel[j]=round(255*u);bevel[j+1]=round(255*t);
   bevel[j+2]=round(255*(t===v?r:top)/max(r,top));bevel[j+3]=panels;
   j+=4;
  };
  for(let i=0;i<count;i++){
   const u=i/count,U=(i+1)/count;
   if(r){uv(u,v);uv(u,V);uv(U,v)}
   if(top){
    uv(U,v);uv(u,V);uv(U,V);
    uv((u+U)*.5,V);uv(U,V);uv(u,V);
   }
  }
 }
 function fitting(kind,...args){
  const previous=wall;
  wall=kind;drum(...args);wall=previous;
 }
 // An isolated piece of joinery should neither inherit the previous
 // surface nor change the finish of the next wall, window or prop.
 function block(kind,...args){
  const previous=wall;
  wall=kind;box(...args);wall=previous;
 }
 // For architectural boxes, encode local distances to the four edges
 // in four normalised bytes. No extra vertices or bevels on the far LOD.
 function chamfer(i,w,h,r){
  const u=min(127,round(255*r/w)),v=min(127,round(255*r/h));
  for(const k of [0,1,2,2,3,0]){
   bevel[i++]=(k===1||k===2)?255:0;bevel[i++]=k>=2?255:0;
   bevel[i++]=u;bevel[i++]=v;
  }
 }
 // a,b,c,d run clockwise from the painted upper left. Split an
 // illustration into curved strips without allocating a second mesh.
 function inlay(a,b,c,d,layer,u=0,v=0,U=1,V=1,tint='#ffffff'){
  const start=used/3*4,previous=wall;
  wall=20+layer;quad(a,b,c,d,tint);wall=previous;
  bevel??=new Uint8Array(vertices.length/3*4);
  let j=start;
  for(const i of [0,1,2,2,3,0]){
   bevel[j]=round(255*(i===1||i===2?U:u));bevel[j+1]=round(255*(i>=2?V:v));j+=4;
  }
 }
 // Boxes normally rest on another surface. For a suspended beam or
 // floor surround, close the underside or let the adjoining slab cap it.
 function box(x,y,z,dx,dy,dz,col,cap='top'){
  const start=used/3*4;
  const a=x-dx/2,b=x+dx/2,k=z-dz/2,l=z+dz/2,v=y+dy;
  quad([a,y,l],[b,y,l],[b,v,l],[a,v,l],col);
  quad([b,y,k],[a,y,k],[a,v,k],[b,v,k],col);
  quad([a,y,k],[a,y,l],[a,v,l],[a,v,k],col,.91);
  quad([b,y,l],[b,y,k],[b,v,k],[b,v,l],col,.91);
  if(cap==='bottom'||cap==='both')quad([a,y,k],[b,y,k],[b,y,l],[a,y,l],col);
  if(cap!=='open'&&cap!=='bottom')quad([a,v,l],[b,v,l],[b,v,k],[a,v,k],col);
  if(soft&&min(dx,dz,dy)>(soft===2?.007:.021)){
   bevel??=new Uint8Array(vertices.length/3*4);
   const r=min(.176,(wall===44?.423:soft===2?.256:.267)*min(dx,dy,dz));
   for(const i of [0,24,48,72])chamfer(start+i,i<48?dx:dz,dy,r);
   if(cap!=='open')chamfer(start+96,dx,dz,r);
   if(cap==='both')chamfer(start+120,dx,dz,r);
  }
 }
 function stone(x,y,z,r,dy,col,n=6){
  const restore=wall;if(!wall)wall=10;
  drum(x,y,z,r*.73,r,dy*.57,col,n);
  drum(x,y+dy*.57,z,r,r*.544,dy*.43,col,n,r*.13);
  wall=restore;
 }
 // A cut coping with a few real, unequal knocks along its upper lip.
 // Its footprint, centre height and bearing surface remain unchanged.
 function coping(x,y,z,w,h,l,col){
  const previous=wall,r=min(.17,w*.12,l*.12,h*.48);
  wall=38;
  const outer=[],inner=[];
  for(let i=0;i<4;i++){
   const u=i===0||i===3?1:-1,v=i<2?1:-1;
   const k=landHash(round(x*31)+i,round(z*23)+round(y*13));
   const bite=r*(.18+.81*k);
   for(let j=0;j<2;j++){
    const a=x+u*(w*.5-(j===i%2?0:bite)),c=z+v*(l*.5-(j===i%2?bite:0));
    const cut=r*(.12+.42*k);
    outer.push([a,y+h-cut,c]);inner.push([a-u*cut,y+h,c-v*cut]);
   }
  }
  for(let i=0;i<8;i++){
   const k=(i+1)%8,a=outer[i],c=outer[k];
   quad([a[0],y,a[2]],a,c,[c[0],y,c[2]],col);
   quad(a,inner[i],inner[k],c,col,1.05);
   tri([x,y+h,z],inner[k],inner[i],col);
   tri([x,y,z],[a[0],y,a[2]],[c[0],y,c[2]],col,.85);
  }
  wall=previous;
 }
 function mesh(mat){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(vertices.slice(0,used),3));
  if(!packed)geo.setAttribute('color',new T.BufferAttribute(colors.slice(0,used),3));
  if(uv)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(surfaces)geo.setAttribute('masonry',new T.BufferAttribute(surfaces.slice(0,used/3),1));
  if(sites){
   const site=new Uint8Array(used/3*2);
   for(let i=0;i<sites.length;i++){
    const [start,key,base]=sites[i],end=sites[i+1]?.[0]??used/3;
    if(!key)continue;
    for(let j=start;j<end;j++){
     site[2*j]=key;
     site[2*j+1]=clamp(round((vertices[3*j+1]-base)*8)+16,0,255);
    }
   }
   geo.setAttribute('site',new T.BufferAttribute(site,2));
  }
  const normals=triangleNormals(vertices,used,packed);
  if(!packed)geo.setAttribute('normal',new T.BufferAttribute(normals,3));
  // Blend only the seams around rounded solids, after any town rotation.
  // Leave their top rims and the edges of joinery alone.

  for(let j=0;j<rings.length;j+=4){
   const start=rings[j]*3,n=rings[j+1],step=rings[j+2]*3,w=.5*rings[j+3];
   for(let k=0;k<3;k++){
    let prev=normals[start+(n-1)*step+k],first=normals[start+k];
    for(let i=0;i<n;i++){
     const a=start+i*step+k,f=normals[a],next=i+1===n?first:normals[a+step];
     normals[a]=normals[a+3]=normals[a+12]=mix(f,prev,w);
     normals[a+6]=normals[a+9]=normals[a+15]=mix(f,next,w);
     prev=f;
    }
   }
  }
  // Wrap the normals around eroded outcrops only. The rock lip and the
  // sod cap should retain a crease. A row of quads is six vertices per edge.
  for(let j=0;j<shells.length;j+=3){
   const first=shells[j],n=shells[j+1],rows=shells[j+2];
   const sum=new Float32Array((rows+1)*n*3);
   for(let pass=0;pass<2;pass++){
    let i=first;
    for(let h=0;h<rows;h++)for(let u=0;u<n;u++)for(let k=0;k<6;k++){
     const v=h+(k>=1&&k<=3?1:0),col=k>=2&&k<=4?(u+1)%n:u;
     let p=(v*n+col)*3;
     for(let a=0;a<3;a++,p++,i++){
      if(!pass)sum[p]+=normals[i];
      else normals[i]=normals[i]*.28+sum[p]*(v===0||v===rows?.24:.12);
     }
    }
   }
  }
  for(const [begin,end,center,u,v,w] of ovals){
   for(let i=begin;i<end;i+=3){
    const x=vertices[i]-center[0],y=vertices[i+1]-center[1],z=vertices[i+2]-center[2];
    const a=x*u[0]+y*u[1]+z*u[2],b=x*v[0]+y*v[1]+z*v[2],c=x*w[0]+y*w[1]+z*w[2];
    let length=0;
    for(let j=0;j<3;j++){
     const value=a*u[j]+b*v[j]+c*w[j];
     normals[i+j]=value;length+=value*value;
    }
    const scale=1/sqrt(max(1e-15,length));
    for(let j=0;j<3;j++)normals[i+j]*=scale;
   }
  }
  // Static batches only. Pack normals and albedo after the lighting seams
  // have been resolved, keeping positions in full precision for flight.
  if(packed){
   const N=new Int8Array(used),C=new Uint8Array(used);
   for(let k=0;k<used;k++){
    N[k]=round(clamp(normals[k],-1,1)*127);C[k]=clamp(round(colors[k]*255),0,255);
   }
   geo.setAttribute('normal',new T.BufferAttribute(N,3,true));
   geo.setAttribute('color',new T.BufferAttribute(C,3,true));
  }
  if(bevel)geo.setAttribute('bevel',new T.BufferAttribute(bevel.slice(0,used/3*4),4,true));
  const mesh=new T.Mesh(geo,mat);
  if(banks)mesh.userData.banks=banks;
  if(fires.length)mesh.userData.fires=new Float32Array(fires);
  return mesh;
 }
 // Transform one batch of a village without adding a draw per house.
 function plot(){
  const first=used,at=fires.length;
  return transform=>{
   for(let k=first;k<used;k+=3)transform(vertices,k);
   for(let k=at;k<fires.length;k+=7)transform(fires,k);
  };
 }
 // The tips are embedded in crowns or meet another fork.
 function limb(...args){
  const previous=wall;
  wall=9;drum(...args);wall=previous;
 }
 return {shell,polish,bank,ember,wash,tri,quad,cable,inlay,box,block,drum,limb,stone,coping,expose,shelter,mesh,masonry,plot,panel,
  canvas:(...p)=>cloth(96,...p),hem:(...p)=>cloth(98,...p),
  pennant:(a,b,c,col,bolt)=>cloth(97,a,b,c,null,col,bolt),
  post:(...p)=>fitting(19,...p),brass:(...p)=>fitting(89,...p),satin:(...p)=>fitting(90,...p),
  glass:(...p)=>turned(86,...p),hood:(...p)=>turned(87,...p),ceramic:(...p)=>turned(88,...p)};
}
// Broken boulders with a tilted cap, a worn edge and asymmetrical foot.
function crag(b,x,y,z,r,h,color,rnd){
 const n=6+floor(rnd()*3),angle=rnd()*6.2,slope=rnd()*.42-.21;
 const rolls=[],lean=(rnd()-.5)*r*.76,stretch=.774+.48*rnd();
 for(let i=0;i<n;i++){
  const a=angle+(i+rnd()*.29)*TAU/n,d=.728+.343*rnd(),u=d*cos(a),v=d*sin(a)*stretch;
  const p=(s,H)=>[x+u*r*s+lean*H,y+h*H,z+v*r*s];
  const t=1+u*slope-.061*rnd();
  rolls.push([p(.966,0),p(1.05,.313+.247*rnd()),p(.692+rnd()*.184,t-.172),p(.529,t)]);
 }
 b.masonry(3);
 // Wrap the wash across adjacent planes, leaving a crisp cap where the
 // sunlight catches it. Keep the layout seed stream independent of the mesh.
 b.shell(n,3);
 for(let j=0;j<3;j++)for(let i=0;i<n;i++){
  const a=rolls[i],d=rolls[(i+1)%n];
  b.quad(a[j],a[j+1],d[j+1],d[j],color,.799+.106*j+.09*rnd());
 }
 for(let i=0;i<n;i++)b.tri(rolls[i][3],[x+lean,y+h,z],rolls[(i+1)%n][3],color,1.23);
 b.masonry(0);
}
function* archipelago(T,light,book,bay=false,coast=region,background=false,progress){
 const bayIslands=coast.islands;
 const isles=[],landings=[],dockPaths=[],seeds=random(28081+book.index*185);
 const type=book.landmark,ice=type==='ice',tropical=['lily','flower','mushroom'].includes(type);
 const slate='#383752';
 const lawn=ice?'#bde7ea':tropical?'#57af96':type==='pagoda'?'#bc8072':'#709973';
 const face=ice?['#3b678e','#449db9','#4fbabb']:['#363553','#4c4867','#67516b'];
 for(let i=0;i<(bay?bayIslands.length:16);i++){
  progress?.(.25+.1*i/bayIslands.length);
  yield;
  const type=bay?bayIslands[i][3]||'harbor':book.landmark;
  const side=i%2?1:-1,n=i>>1;
  const rnd=random(floor(seeds()*1e7)),b=facets(T,true),{drum,tri}=b;
  const trimShore=b.plot();
  const group=new T.Group(),spin=[];
  let R=4.5+2.74*rnd();
  const H=i===0?2.37:i===1?1.91:1.15+rnd()*5.41;
  const landmark=bay?!!bayIslands[i][3]:i===0||i===11||type!=='beacon'&&(i===5||i===8);
  const detail=random(3715+i*571+book.index*631);
  const grove=woodland(T,light,book,b,5981+i*371+book.index*411);
  const tree=(x,z,y,h)=>grove.tree(x,y,z,h);
  const villages=n%3===1||i===1;
  const reed=tropical||type==='pagoda'||type==='bridge';
  const windmill=!landmark&&villages&&i%4===1&&(!ice||i>1)&&type!=='spire'&&type!=='orrery'&&!(i===1&&reed);
  const millX=-1.84,millZ=-3.63;
  const homes= !bay ? [] : type==='beacon' ? [[-2.97*side,.55,H,2.2,true]]
   : type==='balloon' ? [[0,0,H,3.148]]
   : !landmark&&villages&&!(i===1&&reed) ? [[-1.82,1.53,H,2.556,true],[2.51,-.76,H,2.23]] : [];
  const built=(x,z,margin)=>bay&&windmill&&(
   hypot(x-millX,z-millZ)<1.16+margin||
   abs(x-millX)<2.64+margin&&abs(z-millZ+1.18)<.46+margin
  )||homes.some(([u,w,,s])=>
   abs(x-u)<s*.73+margin&&abs(z-w)<s*.68+margin ||
   abs(x-u)<s*.52+margin&&z>w&&z<w+1.69*s+margin);
  const [ix,is,angle,,,scale]=bay?bayIslands[i]:[],k=scale||1;
  const lift=bay&&bayIslands[i].lift||0;
  const shell=homes.length&&flightShell(coast.id,'islet'+i,ix,is,lift,angle);
  // Chart the same non-uniform horizontal scale applied to the island mesh.
  const survey=shell?{block(x,z,w,l,lo,hi,kind,top=0,bottom=0){
   shell.block(x*k,z*k,w*k,l*k,lo,hi,kind,top/k,bottom/k);
  }}:null;
  if(shell&&type==='beacon'){
   shell.column(0,0,.99*k,H,H+1.76);
   shell.column(0,0,.81*k,H+1.76,H+4.18);
   shell.column(0,0,.64*k,H+4.18,H+5.66);
  }
  const town=hamlet(T,b,light,group,spin,grove,book,side,173+i*167,survey);
  const {house}=town;
  // The lip of each island overhangs a succession of sloping shelves.
  // Adjacent sections share their rock profile all the way to the sea.
  if(bay){
   if(landmark&&type==='beacon')R=max(7.86,R);
   if(!landmark&&villages&&!(i===1&&reed))R=max(8.46,R);
   if(windmill)R=max(R,9.77);
   if(landmark&&type==='balloon')R=max(6.91,R);
  }
  const walk=bay&&islandWalk(coast,i,R,H,built);
  if(walk&&!coast.dockPaths){
   const a=angle+walk.angle;
   const path=[walk.start,walk.knee,walk.end].map(d=>[ix-sin(a)*d*k,is-cos(a)*d*k,lift+walk.level(d),.84*k]);
   dockPaths[i]={path,kind:walk.kind};
  }
  if(walk?.kind==='bridge'){
   const a=angle+walk.angle,d=(walk.end+1.23)*k;
   landings.push({x:ix-sin(a)*d,s:is-cos(a)*d,radius:5.1});
  }
  const onWalk=(x,z,d)=>walk&&z*walk.c-x*walk.n>walk.start-d&&abs(x*walk.c+z*walk.n)<.88+d;
  const planted=(x,z,d)=>built(x,z,d)||onWalk(x,z,d);
  const count=36,shore=[],cliffs=[];
  const relief=detail()*TAU;
  for(let k=0;k<count;k++){
   const t=k*TAU/count,cs=cos(t),sn=sin(t);
   const wav=.073*sin(3*t+relief)+.029*sin(8*t)+.044*detail();
   const radius=R*(.977+wav),v=H*(.52+.16*sin(3*t)+.22*detail());
   const rows=[[radius*1.067,-.64],[radius,.106+.284*detail()],
    [radius*(.93+.098*detail()),v*.699],[radius*.899,v],[radius*.788,v+.135],
    [R*(.718+.051*detail()),H*.938],[R*(.693+.051*detail()),H+.016],[R*.64,H]];
   rows[1][1]=min(rows[1][1],v*.544);
   rows[6][0]=min(rows[6][0],rows[5][0]-.012*R);
   rows[4][0]=max(rows[4][0],rows[5][0]+.008*R);
   rows[3][0]=max(rows[3][0],rows[4][0]+.018*R);
   rows[4][1]=min(rows[4][1],H*.917);
   const points=rows.map(([r,y])=>[r*cs,y,r*sn]);
   shore.push(points);cliffs.push(.925+detail()*.093);
   const cap=points[6],shelf=points[3];
   const lush=detail();
   const shrub=.43+.557*detail();
   const cover=.5+.32*sin(4*t+relief)+.18*sin(9*t);
   if(cover>.29&&!planted(cap[0],cap[2],shrub))grove.bush(cap[0],cap[1]-.107,cap[2],shrub*(.64+.71*cover));
   if(k%3===1){
    const width=.78+detail(),len=.58+detail()*min(1.771,H*.64);
    if(cover>.57&&!onWalk(cap[0],cap[2],width*.5))grove.ivy(cap[0]*1.025,cap[1],cap[2]*1.025,width*.79,len);
   }
   // A shelf can carry ivy only where it breaks sharply over a wet face.
   if(bay&&!ice&&shelf[1]>1.08&&cover+.32*lush>.89&&!onWalk(shelf[0],shelf[2],1.25)){
    const len=min(shelf[1]-.19,.58+1.77*lush);
    grove.spray(shelf[0],shelf[1]-.47*len,shelf[2],.57+.51*cover,len,'#367555',6,false,atan2(cs,sn));
   }
   const blossom=.259+detail()*.496;
   if(!planted(cap[0]*.877,cap[2]*.877,.47))grove.flowers(cap[0]*.877,H-.004,cap[2]*.877,blossom);
   if(lush<.689){
    const width=.49+.602*detail();
    if(cover>.49&&!onWalk(shelf[0],shelf[2],width))grove.bush(shelf[0]*.963,shelf[1]-.037,shelf[2]*.963,width*.82);
   }
   // Group trees on the windward banks and leave a view of the village.
   const clear=sn>-.15&&cs*side<.459;
   if(k%3===0&&(!clear||!(landmark||villages))&&detail()<.824)
   {
    const h=1.09+3.81*detail();
    if(!planted(cap[0]*.947,cap[2]*.947,h*.45))tree(cap[0]*.947,cap[2]*.947,H-.054,h);
   }
   if(k%2===1&&!onWalk(radius*cs,radius*sn,1.39)){
    const r=.281+.899*detail();
    crag(b,radius*cs,-.397,radius*sn,r,.519+r*(.56+detail()),face[k%3],detail);
    if(detail()<.621)crag(b,(radius+.57)*cs,-.166,(radius+.57)*sn,r*.632,.341+r*.318,face[1],detail);
   }
   if(k%4===1&&!onWalk(shelf[0],shelf[2],1.6))crag(b,shelf[0]*.98,-.312,shelf[2]*.98,1.214,v*1.17+.42,face[k%3],detail);
  }
  if(bay&&!ice){
   const seeds=random(36261+i*31+book.index*177);
   for(let j=0;j<73;j++){
    const a=TAU*seeds(),d=R*(.59+.096*seeds()),X=d*sin(a),Z=d*cos(a);
    if(planted(X,Z,1.06))continue;
    grove.flowers(X,H+.03,Z,.34+.44*seeds());
    if(j%3===0)grove.bush(X,H-.06,Z,.53+.87*seeds(),seeds()<.37?'#ff8b86':'#69a53c',j%2?7:0);
   }
  }
  // The same rounded normals as the outcrops. Keep the survey vertices
  // intact and grow the sod across the rim instead of colouring wedges.
  b.masonry(3);b.shell(count,7);
  for(let l=1;l<=7;l++)for(let k=0;k<count;k++){
   const P=shore[k],Q=shore[(k+1)%count];
   b.quad(P[l-1],P[l],Q[l],Q[l-1],l===7?lawn:face[l===2?1:2],cliffs[k]);
  }
  for(let k=0;k<count;k++)tri([0,H,0],shore[(k+1)%count][7],shore[k][7],lawn);
  b.masonry(0);
  for(let j=0;j<55;j++){
   const theta=j*2.4,f=R*(.38+.223*rnd()),x=cos(theta)*f,z=sin(theta)*f;
   if((abs(x)<1.93&&abs(z)<1.3)||planted(x,z,j<8?1.8:.53))continue;
   if(j<8&&z<-.64)tree(x,z,H,1.87+2.41*rnd());
   else if(j%5===0)crag(b,x,H-.113,z,.428,.311,face[2],detail);
   else grove.flowers(x,H,z,.213+.392*rnd());
  }
  if(landmark){
   drum(0,H,0,1.57,1.49,.135,slate,12);
   const y=H+.135;
   if(type==='spire'){
    town.palace(y);town.garden(H,R,planted);
   }else if(type==='beacon'){
    town.beacon(y);town.garden(H,R,planted,!bay);
    // Soft-particle lamp. The depth buffer hides the glow behind headlands.
    const lamp=new T.Mesh(new T.PlaneGeometry(4.54,4.54),new T.ShaderMaterial({
     transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:light.U,
     vertexShader:`
      varying vec2 delta;varying float dist;
      void main(){
       delta=uv-.5;
       vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
       dist=-p.z;
       p.xy+=position.xy;
       gl_Position=projectionMatrix*p;
      }`,
     fragmentShader:`
      varying vec2 delta;varying float dist;uniform float clock,canopyWeight;
      void main(){
       float r=length(delta);
       float pulse=.81+.16*sin(clock*2.39);
       float streak=exp(-min(abs(delta.x),abs(delta.y))*168.)*exp(-r*12.);
       float bloom=(1.-smoothstep(.02,.5,r))*exp(-r*5.);
       vec3 a=vec3(1.,.603,.227)*bloom*pulse+vec3(1.,.95,.66)*streak*1.71;
       gl_FragColor=vec4(a,canopyWeight*(1.-smoothstep(61.,125.,dist)));
      }`}));
    lamp.position.set(0,y+4.55,.74);group.add(lamp);
    b.ember(0,y+4.55,.78,6.12,1.37);
    if(bay)house(...homes[0],true);
    else house(-1.57*side,.514,H,1.1,true);
   }else if(type==='pagoda'){
    town.pagoda(y);
   }else wonders(T,b,light,group,spin,town,grove,bay?{...book,landmark:type}:book,y,detail,onWalk);
  }else if(i===1&&reed){
   tree(.963,-.413,H,5.373);tree(-1.238,-.68,H,3.588);
   // A grove of stone lanterns marks the opposite bank.
   for(let j=0;j<4;j++){
    const x=j*1.042-1.68,z=1.144+.314*sin(2*j),h=H+.763+.243*sin(j*1.39);
    drum(x,H,z,.247,.134,h-H,slate,8);drum(x,h,z,.362,.416,.127,slate,8);
    drum(x,h+.12,z,.261,.249,.519,'#ffdb87',8);
    b.ember(x,h+.38,z,3.8,.88,coast?.id??0,1);
    drum(x,h+.619,z,.477,.049,.331,slate,8);
    b.stone(x,h+.923,z,.089,.19,'#e79144');
    grove.flowers(x,H,z+.326,.631);
   }
  }else if(villages){
   if(bay){
    for(const home of homes)house(...home);
   }else{house(.187,.125,H,1.278,true);house(1.724,-.893,H,1.115)}
   town.garden(H,R,planted);
   if(windmill)town.mill(bay?millX:-1.623,H,bay?millZ:0,bay);
   else tree(-1.672,bay?-2.48:-.914,H,3.016+detail()*2.411);
  }else for(let j=0;j<9;j++)tree(3.12*rnd()-1.56,2.51*rnd()-1.25,H,1.8+rnd()*4.739);
  if(walk?.kind==='dock'){
   const d=walk.end+.83;
   town.skiff(-walk.n*d,walk.c*d,-walk.angle);
  }else if(!lift&&!walk&&(i+book.index)%5===0&&!ice&&!tropical)town.skiff(-side*(R+.84),6.18);
  // Patches of lily pads around the low banks.
  if(!lift&&tropical&&i%2===0)for(let k=0;k<26;k++){
   const a=.18+k*.092,d=R+1.532+detail()*.953;
   const x=-side*d*cos(a),z=d*sin(a),m=.209+.387*detail();
   if(onWalk(x,z,m))continue;
   drum(x,-.033,z,m,m,.089,'#359780',9,0,0,.83);
   if(k%3===0){
    for(let j=0;j<7;j++)b.stone(x+.101*cos(j*.9),.055,z+.101*sin(j*.9),.079,.197,'#f58da8');
    b.stone(x,.068,z,.089,.26,'#ffdd69');
   }
  }
  if(bay)festoon(T,light,group,i,R,H,grove,planted,walk);
  // Round off the seaward shoulders. Outlier rocks can otherwise catch a
  // wingtip on a full-bank skim. Leave the summit and village undisturbed.
  // Bend the outline before baking normals. Recomputing them on the
  // finished mesh used to flatten every rounded stem, chimney and arch.
  trimShore((p,i)=>{
   const x=-side*p[i],edge=R-.347;
   if(x>edge)p[i]=-side*(edge+.888*Math.tanh((x-edge)/.888));
  });
  const island=b.mesh(light.rock);
  group.add(island,grove.mesh());
  isles.push({group,spin,side,R,offset:i*16.8+(i===0?1.663:i===1?0:5*sin(52*i))+(book.index&&i?3.771*sin(i*7+book.index*4):0),shore:R+(i===0?6.827:7.114)+(i<2?0:rnd()*5.7)});
 }
 if(bay&&!coast.dockPaths){coast.dockPaths=dockPaths;coast.streetDirectory=null}
 const peaks=bay?[]:ridges(T,light,book);
 const crossings=yield* spans(T,light,book,bay?coast.id:null),falls=yield* cataracts(T,light,book,bay?coast:null,isles);
 const family={isles,peaks,crossings,falls,bay,towns:[],retreats:[],gardens:[],place:setShores(isles,peaks,crossings,falls,book)};
 if(bay){
  progress?.(.39,'Building the villages…');
  yield;
  for(const [index,town] of coast.towns.entries()){
   family.towns.push(yield* buildTown(T,light,coast,town,index));
   progress?.(.39+.19*(index+1)/coast.towns.length);yield;
  }
  yield* soundRiver(coast);
  family.id=coast.id;placeBay(family,coast);family.place=()=>{};
  // Survey each unique base model once before its copies need clearance.
  const samples=family.samples=new Map();
  progress?.(.61,'Charting the coastline…');
  const crew=background&&surveyCrew(),townJobs=[];
  try{
   if(crew)for(const town of family.towns){
    town.updateMatrixWorld(true);
    townJobs.push(crew.submit(surveyJob(T,town,.35)));
    yield;
   }
   const batches=[['isle',.53,isles.map(o=>o.group)],['bridge',.55,crossings],['falls',.65,falls],['town',.35,family.towns]];
   for(const [j,[kind,cell,parts]] of batches.entries()){
    for(const [i,obj] of parts.entries()){
     if(obj.userData.source!=null)continue;
     yield;
     const ticket=kind==='town'&&townJobs[i];
     if(!ticket)obj.updateMatrixWorld(true);
     const job=ticket?.job||surveyJob(T,obj,cell);
     const result=ticket?.result||(yield* rasterSurvey(job));
     samples.set(kind+'-'+i,readSurvey(job,result));
     progress?.(.61+.18*(j+(i+1)/parts.length)/batches.length);
    }
   }
  }finally{if(crew)crew.stop()}
  // Prepare all approaches on the incoming chart while the player is
  // still crossing the wilds. No global region swap or flight reset.
  progress?.(.8);
  family.sites=yield* exploreSites(coast,chartSea(T,family));
  for(const mark of trailLandmarks(T,light,coast,family.sites)){family.gardens.push(mark);yield}
  coast.landmarkClearings.push(...landings);
  // Leave sightlines to the enamel blades. Ground flowers can still
  // grow around the foot of the post.
  for(const {x,s} of streetDirectory(coast).posts)coast.landmarkClearings.push({x,s,radius:4.5});
  // Give the view down a signed drive enough width for the whole board.
  // Keep the planted garden trees and low cover on either side.
  for(const [x,s,,,kind,X,S] of postRoads[coast.id].lots){
   if(kind==='shop'||kind==='estate')
    coast.landmarkClearings.push({x:mix(x,X,.69),s:mix(s,S,.69),radius:7.4});
  }
  coast.landingClearings=landings;
  for(const plot of lanternBanks(T,light,coast,family.sites)){family.gardens.push(plot);yield}
  for(const a of coast.hollows){
   yield;family.retreats.push(buildHollow(T,light,coast,a));
  }
  // These shores only exist once the quest sites have been placed.
  family.banks=yield* surveyBanks(T,[...family.gardens,...family.retreats]);
 }
 return family;
}
