// At the far side of a valley a whole stand occupies a few dozen pixels.
// Draw crowns from back to front over the land and sea. Every tree stays
// in this pass throughout its life, including at exactly 100% opacity.
function ridgeForest(T,sky,scene){
 const ridgeEnd={value:0},apron={value:0},forestTime={value:0};
 const material=new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,
  uniforms:{...sky.U,sprigs:sky.foliage.uniforms.sprigs,apron,ridgeEnd,forestTime},
  vertexShader:sky.common+`
   attribute vec4 stand,hue;
   attribute float plantedAt;
   uniform float apron,ridgeEnd,forestTime;
   uniform vec2 chartOffset;
   varying vec3 lowerInk,midInk,topInk,lightWash,ridgeMist;
   varying vec2 st,uvTree;
   varying float sun,bloom,opacity;
   vec3 leafInk(float rgb){
    return mod(floor(rgb/vec3(65536.,256.,1.)),256.)/255.;
   }
   void main(){
    vec3 hub=stand.xyz-vec3(chartOffset.x,0.,chartOffset.y);
    vec3 look=hub-cameraPosition;
    float range=length(look.xz),d=length(look);
    look/=max(.01,d);
    // Stagger the outer edge by world root, independent of which tile
    // or camera angle first brought this tree into view.
    float rank=fract(dot(stand.xz,vec2(.754878,.56984)));
    float entry=(ridgeEnd-24.*rank-d)/min(128.,ridgeEnd-204.);
    // If a cold start or a warp outruns streaming, ease each root in
    // once. Looking away and back must never restart that transition.
    float ready=smoothstep(0.,2.,forestTime-plantedAt-.29*rank);
    float veil=smoothstep(0.,1.,entry)*ready;
    opacity=smoothstep(70.,164.,range+apron+14.*(rank-.5))*veil;
    if(opacity<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
    float kind=mod(floor(hue.w),8.),fir=1.-step(.5,abs(3.-kind));
    // Only the outer horizon changes size. Use the same eased weight
    // for spread and coverage, including when a plot loads late.
    // Grow the silhouette inside a fixed footprint. Moving the edges of
    // the quad itself used to switch whole rows of texels on at once.
    // Extend the ridge painting down the stem to match the deeper forks.
    float h=stand.w*1.94,growth=mix(.78,1.,veil);
    vec2 right=normalize(vec2(-look.z,look.x)+.0001);
    float wide=.44+fract(hue.w);
    // Bury the stem at steep banks. Both terrain scales now share the root.
    // The crown keeps the same world height across the ground handoff.
    float stem=1.35*(1.-position.y);
    hub.y-=stem;
    hub.xz+=right*position.x*stand.w*wide*1.065;
    hub.y+=position.y*h;
    hub.xz+=look.xz*look.y*position.y*h*.84;
    // Grow from the crown centre. Raising a whole crown with the trunk
    // would slide tall silhouettes through several pixels during the fade.
    float crown=mix(1.27,1.32,fir);
    uvTree=vec2(position.x,(position.y-stem/h-1.)*1.94/crown+.5)/growth+vec2(0.,.5);
    st=vec2((mod(kind,4.)+.5+uvTree.x*.968)*.25,.51+uvTree.y*.48-.5*step(4.,kind));
    sun=pow(max(0.,dot(look,sunDir)),8.);
    vec4 sky=valleyAir(d,hub.y,sun);
    float side=position.x*dot(right,sunDir.xz);
    float bounce=.58+.45*position.y+.29*side;
    bloom=step(6.5,kind)*sky.w*(1.-night*.68);
    ridgeMist=sky.rgb;
    lightWash=sky.w*mix(vec3(1.),vec3(.39,.53,.79),night)*bounce;
    lowerInk=leafInk(hue.x)*vec3(.61,.76,.88)+vec3(.025,.052,.096);
    midInk=leafInk(hue.y)*vec3(.86,.97,.89)+vec3(.026,.055,.061);
    topInk=leafInk(hue.z)*vec3(1.,1.04,.88)+vec3(.098,.075,.025);
    gl_Position=projectionMatrix*viewMatrix*vec4(hub,1.);
   }`,
  fragmentShader:`
   uniform sampler2D sprigs;
   varying vec3 lowerInk,midInk,topInk,lightWash,ridgeMist;
   varying vec2 st,uvTree;
   varying float sun,bloom,opacity;
   void main(){
    vec4 ink=texture2D(sprigs,st);
    vec2 aa=clamp(fwidth(uvTree),vec2(.015),vec2(.21));
    vec2 border=.5-abs(uvTree-vec2(0.,.5));
    vec2 bounds=smoothstep(vec2(0.),aa*.68,border);
    float cover=bounds.x*bounds.y*smoothstep(.16,.42,ink.a);
    // Integrate the narrow stem over a pixel rather than switching
    // between a fully opaque trunk and a leaf at its centre.
    float below=clamp(uvTree.y,-.3,.49);
    float trunk=abs(uvTree.x-.048*(below+.28)),width=.029-.036*below;
    float bark=clamp((width-trunk)/aa.x+.5,0.,min(1.,2.*width/aa.x));
    bark*=(1.-smoothstep(.38,.49,uvTree.y))*(1.-cover);
    float alpha=cover+bark;
    if(alpha<.002)discard;
    ink.rgb/=max(.48,ink.a);
    vec3 flower=vec3(.49,.341,.33)*ink.b*bloom;
    // Follow the painted lobes so adjacent crowns never form horizontal bands.
    float lift=uvTree.y+.34*(ink.r-.52)+.12*ink.g;
    vec3 dye=mix(lowerInk,midInk,smoothstep(.16,.58,lift));
    dye=mix(dye,topInk,smoothstep(.63,1.04,lift));
    vec3 leaf=lightWash*dye*(.48+.87*ink.r+.22*sun+.23*ink.g)+flower;
    gl_FragColor=vec4(ridgeMist+mix(leaf,lightWash*vec3(.162,.097,.104),bark/alpha),opacity*alpha);
   }`});
 softenGrass(T,material);
 // Three exact RGB8 triplets fit in the original three highp floats.
 function rgb8(hex){
  const c=new T.Color(hex);
  return round(c.r*255)*65536+round(c.g*255)*256+round(c.b*255);
 }
 const firPaint=['#173f45','#245b54','#3a7564'].map(rgb8);
 const colours=woodlots.map((forms,id)=>{
  const inks={};
  for(const form of new Set([...forms,'willow','cedar'])){
   const paint=biomePaint[id];
   const palette=id===2||id===9?[paint[6],paint[7],id===2?'#dfedfe':'#9bc5c1']:crownInks(id,form);
   inks[form]=palette.map(rgb8);
  }
  return inks;
 });
 // Use the detailed plot's exact roots and tree habits. Keep the same
 // compact instancing layout for the ridge and its translucent edge.
 function plant(roots,id,x,y,z,H,form,dx,ds,shape,age=1){
  const fir=form==='cedar',kind=fir?3:form==='cherry'?7:ds>.41?1:0;
  const [arm,spread,tall]=treeHabits[form];
  const height=H*(shape==='fir'?1.06:shape==='sapling'?.87+.46*spread*tall:1+.32*spread*tall);
  const width=shape==='fir'?.64:clamp((1.85*arm+spread*1.09)*H/height,.61,1.28);
  const inks=shape==='fir'&&id!==2&&id!==9?firPaint:colours[id][form];
  // Eight age bands above the three atlas bits. Leave the fractional
  // width untouched so the two passes always agree on the crown edge.
  roots.push(x,y,z,height,inks[0],inks[1],inks[2],8*round(7*age)+kind+width*(.94+.12*ds)-.44);
 }
 function seed(mesh,parts){
  const count=parts.reduce((n,p)=>n+p.length,0);
  if(!count)return;
  const roots=new Float32Array(count);
  let at=0;
  for(const part of parts){roots.set(part,at);at+=part.length}
  mesh.geometry.computeBoundingSphere();
  roots.plantedAt=forestTime.value;
  mesh.geometry.ridge=roots;
 }
 function ridgeGeometry(){
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],3));
  geo.setIndex([0,1,2,2,1,3]);
  return geo;
 }
 const forest=new T.Mesh(ridgeGeometry(),material),sphere=new T.Sphere();
 forest.name='Garden ridge';forest.renderOrder=.8;
 forest.frustumCulled=false;forest.visible=false;scene.add(forest);
 let table,arrival,bins,count=0,dirty=false;
 // Counting sort avoids comparisons and per-tree allocations. Ordering by
 // radius also makes a pan in place stable. Refresh after a short flight
 // or a change of visible plots, and reuse the GPU buffer between updates.
 const ends=new Uint32Array(8192),centre=new T.Vector3(),sortedAt=new T.Vector3();
 let lastTime;
 const selected=[];
 function gather(mesh,eye,frustum){
  const {ridge,boundingSphere}=mesh.geometry;
  sphere.copy(boundingSphere).applyMatrix4(mesh.matrixWorld);sphere.radius+=36;
  if(!frustum.intersectsSphere(sphere))return;
  const d=(sphere.center.x-eye.x)**2+(sphere.center.z-eye.z)**2;
  if(d>(ridgeEnd.value+sphere.radius)**2)return;
  if(!count){
   const offset=sky.U.chartOffset.value;
   centre.set(eye.x+offset.x,eye.y,eye.z+offset.y);
   if(centre.distanceToSquared(sortedAt)>16)dirty=true;
  }
  if(selected[count]!==ridge){selected[count]=ridge;dirty=true}
  count++;
 }
 function flush(){
  // The relief can catch up by an entire tile in one frame. Let the
  // temporary woodland recede gradually even when the queue empties.
  const cover=min(45,sky.terrain.uniforms.apron.value);
  const dt=lastTime==null?0:clamp(time-lastTime,0,.05);
  forestTime.value+=dt;
  apron.value=lastTime==null?cover:clamp(cover,apron.value-dt*30,apron.value+dt*30);
  lastTime=time;
  forest.visible=count>0;
  if(count!==selected.length){selected.length=count;dirty=true}
  count=0;
  if(!dirty||!forest.visible)return;
  dirty=false;
  let size=0;
  for(const data of selected)size+=data.length;
  let geo=forest.geometry;
  if(!table||table.array.length<size){
   // Three caches uploads by geometry for the frame. A larger table
   // needs a new binding even if a second view draws in the same frame.
   if(table){
    geo.dispose();
    geo=forest.geometry=ridgeGeometry();
   }
   const floats=2**Math.ceil(Math.log2(max(8192,size)));
   bins=new Uint16Array(floats/8);
   table=new T.InstancedInterleavedBuffer(new Float32Array(floats),8,1).setUsage(T.DynamicDrawUsage);
   arrival=new T.InstancedBufferAttribute(new Float32Array(floats/8),1).setUsage(T.DynamicDrawUsage);
   geo.setAttribute('plantedAt',arrival);
   geo.setAttribute('stand',new T.InterleavedBufferAttribute(table,4,0));
   geo.setAttribute('hue',new T.InterleavedBufferAttribute(table,4,4));
  }
  sortedAt.copy(centre);
  const {x,y,z}=centre;
  ends.fill(0);
  let n=0;
  for(const data of selected)for(let j=0;j<data.length;j+=8){
   const dx=data[j]-x,dy=data[j+1]+1.49*data[j+3]-y,dz=data[j+2]-z;
   const bin=min(ends.length-1,floor(16*sqrt(dx*dx+dy*dy+dz*dz)));
   bins[n++]=bin;ends[bin]++;
  }
  let offset=0;
  for(let j=ends.length-1;j>=0;j--){
   const total=ends[j];ends[j]=offset;offset+=total;
  }
  n=0;
  const out=table.array;
  for(const data of selected)for(let j=0;j<data.length;j+=8){
   const i=ends[bins[n++]]++,k=8*i;
   arrival.array[i]=data.plantedAt;
   for(let a=0;a<8;a++)out[k+a]=data[j+a];
  }
  arrival.updateRange.offset=0;arrival.updateRange.count=n;arrival.needsUpdate=true;
  geo.instanceCount=n;
  table.updateRange.offset=0;table.updateRange.count=size;table.needsUpdate=true;
 }
 // One snapped two-channel page, independent of the view angle. The
 // red wash is overhead cover and the green wash follows the sunlight.
 // Reuse the sorted canopy upload and the short shadow refresh cadence.
 const resolution=phonePlants?768:1024,span=800;
 const page=new T.WebGLRenderTarget(resolution,resolution,{
  format:T.RGBAFormat,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter
 });
 const grid=sky.U.forestGrid.value,stage=new T.Scene(),lens=new T.Camera();
 sky.U.forestPage.value=page.texture;
 for(const direct of [false,true]){
  const stamp=new T.ShaderMaterial({
   uniforms:{...sky.U,forestTime,ridgeEnd},depthTest:false,depthWrite:false,
   blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
   vertexShader:`
    attribute vec4 stand,hue;
    attribute float plantedAt;
    uniform float forestTime,ridgeEnd;
    uniform vec3 forestGrid,sunDir;
    varying vec2 uvShade;
    varying float weight,shed;
    void main(){
     vec2 delta=stand.xz-forestGrid.xy;
     shed=.09+.53*floor(hue.w*.125)/7.;
     float rank=fract(dot(stand.xz,vec2(.754878,.56984)));
     float ready=smoothstep(0.,2.,forestTime-plantedAt-.29*rank);
     weight=ready*smoothstep(0.,min(128.,ridgeEnd-204.),ridgeEnd-24.*rank-length(delta));
     float radius=max(.68,stand.w*(.44+fract(hue.w))*.64);
     uvShade=vec2(position.x,position.y-.5)*2.;
     vec2 p=uvShade*radius;
     ${direct?`
      vec2 ray=sunDir.xz/max(.51,sunDir.y);
      float stretch=.43*stand.w;
      // Use orthogonal axes so the shadow cannot fold over itself at dusk.
      vec2 dir=normalize(sunDir.xz+vec2(.00001));
      p=vec2(dir.y,-dir.x)*uvShade.x*radius+dir*uvShade.y*(radius+length(ray)*stretch)-ray*stand.w*1.37;
     `:''}
     gl_Position=vec4((delta+p)*forestGrid.z*2.,0.,1.);
    }`,
   fragmentShader:`
    varying vec2 uvShade;
    varying float weight,shed;
    void main(){
     float density=weight*(1.-smoothstep(.025,1.,dot(uvShade,uvShade)));
     gl_FragColor=vec4(vec3(${direct?'0.,.68,0.':'.62,0.,shed'})*density,1.);
    }`
  });
  const imprint=new T.Mesh(forest.geometry,stamp);
  imprint.frustumCulled=false;stage.add(imprint);
 }
 const clear=new T.Color();
 function cast(renderer,x,z){
  if(!forest.visible){grid.z=0;return}
  const offset=sky.U.chartOffset.value,step=span/resolution;
  grid.set(round((x+offset.x)/step)*step,round((z+offset.y)/step)*step,1/span);
  for(const mesh of stage.children)mesh.geometry=forest.geometry;
  const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
  renderer.getClearColor(clear);
  renderer.setRenderTarget(page);renderer.setClearColor(0,0);
  renderer.render(stage,lens);
  renderer.setClearColor(clear,alpha);renderer.setRenderTarget(old);
 }
 return {plant,seed,gather,flush,ridgeEnd,cast,forestTime};
}

// Static wood uses one indexed mesh per terrain tile. Keeping actual
// positions also lets the existing depth pass cast accurate branch shadows.
// Landmarks and streamed woods use the same bark. Each supplies a grain
// position anchored to the tree, even across a change of chart origin.
const barkGLSL=`
 vec3 barkPaint(vec3 bark,vec3 grainPoint,vec3 normal,float light,float damp,float d){
  vec3 col=bark;
  if(d<53.){
   // Scumbled lengthwise washes, cross scars on birches and moss
   // creeping up the cooler side. Anchor both projections in the chart.
   vec2 p=grainPoint.xz;
   float y=grainPoint.y;
   float drift=n(p*3.16+vec2(.56,1.07)*y);
   float ridge=n(vec2(p.x*.84+p.y,y*.19)*17.+drift*1.55);
   float flake=n(vec2(p.y-.62*p.x,y*.116)*32.+drift);
   float split=smoothstep(.54,.76,.49*ridge+.39*flake+.12*drift);
   vec3 dye=col*(.64+.47*ridge+.27*flake+.25*drift-.52*split);
   dye+=vec3(.144,.082,.041)*smoothstep(.51,.74,ridge-.35*split);
   if(bark.g>.51)dye*=1.-.67*smoothstep(.62,.78,n(p*5.+vec2(0.,y*39.))*.63+.37*drift);
   // A slanted projection alone made mirrored stripes on vertical
   // trunks. Warp it with the existing grain in the bark, keeping
   // separate patches of velvet moss and pale lichen at its edges.
   vec3 speck=texture2D(grain,(p*23.+y*vec2(14.,-17.)+vec2(drift,ridge)*3.6)/256.).rgb;
   float fleck=.58*speck.r+.42*speck.g;
   // Slender dry streaks turn around the trunk. The darker lip
   // sits just under the sunward edge of the same strip of bark.
   vec2 fibre=vec2(p.x-p.y*.63,.17*y)*58.+vec2(1.69*drift,flake);
   float furrow=n(fibre);
   float splitLip=smoothstep(.52,.78,.69*furrow+.31*ridge);
   dye+=((.077+.074*light)*smoothstep(.41,.58,furrow)-.193*splitLip)
        *vec3(1.,.79,.61)*(1.-smoothstep(5.,23.,d));
   // Break up the vertical wash on the root flare. Follow the bark at
   // large scale, and pick out the small cushions with a finer grain.
   float nap=n((p+vec2(.54,-.71)*y)*48.+drift*4.);
   float moss=smoothstep(.54,.76,.42*drift+.13*flake+.09*ridge+.22*fleck+.14*nap+.17*normal.y-.12*light+.19*damp);
   vec3 lichen=mix(vec3(.067,.235,.179),vec3(.548,.695,.249),smoothstep(.29,.86,.56*flake+.31*ridge+.29*speck.b));
   dye=mix(dye,lichen*(.29+.34*drift+.28*fleck+.57*nap),moss*(bark.g>.51?.47:.89));
   dye+=moss*vec3(.169,.186,.093)*smoothstep(.59,.83,speck.b+.16*ridge);
   col=mix(col,dye,1.-smoothstep(19.,53.,d));
  }
  return col;
 }
`;
function heartwood(T,sky){
 const material=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:sky.U,
  vertexShader:sky.common+`
   uniform vec2 chartOffset;
   uniform float canopyWeight;
   attribute float rootWet,branchTier;
   varying float damp,opacity;
   varying vec3 wp,bark,N,grainPoint;
   void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    float reach=distance(wp.xz,cameraPosition.xz);
    grainPoint=wp+vec3(chartOffset.x,0.,chartOffset.y);
    float tier=mod(branchTier,4.);
    float end=tier>1.5?${twigEnd}.:tier>.5?${branchEnd}.:174.;
    opacity=1.-smoothstep(tier>.5?.48*end:128.,end,reach);
    // Fill out the fine wood without shortening a fork away from its leaves.
    float radius=floor(branchTier*.25)/128.;
    wp-=normal*radius*.77*(1.-opacity)*(1.-opacity);
    opacity*=canopyWeight;
    N=normal;
    bark=color;damp=rootWet;
    // The negative half of the moisture byte is reserved for fallen
    // timber. Rotate the grain along its bearing once per vertex.
    if(rootWet<0.){
     float code=floor(-rootWet*127.+.5)-1.;
     float angle=floor(code/8.)*.20943951;
     vec2 axis=vec2(cos(angle),sin(angle));
     grainPoint=vec3(dot(grainPoint.xz,vec2(-axis.y,axis.x)),dot(grainPoint.xz,axis),grainPoint.y);
     damp=mod(code,8.)/7.;
    }
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:sky.common+barkGLSL+`
   varying vec3 wp,bark,N,grainPoint;
   varying float damp,opacity;
   void main(){
    if(opacity<.01)discard;
    if(hidesPilot(wp,gl_FragCoord.xy))discard;
    vec3 normal=normalize(N),eye=wp-cameraPosition;
    float d=length(eye);
    eye/=max(.001,d);
    float light=.49+.51*dot(sunDir,normal);
    float shade=occlusion(wp+normal*.042);
    float sun=(1.-shade)*smoothstep(.17,.91,light);
    vec3 col=barkPaint(bark,grainPoint,normal,light,damp,d);
    col=col*mix(vec3(.56,.6,.62),vec3(1.19,.95,.76),sun)+vec3(.043,.052,.094);
    float rim=1.-abs(dot(eye,normal));
    col+=solar()*(.035+.16*rim*rim)*sun;
    col*=mix(vec3(1.),vec3(.39,.52,.77),night);
    vec4 air=valleyAir(d,wp.y,pow(max(0.,dot(eye,sunDir)),8.));
    gl_FragColor=vec4(col*air.w+air.rgb,opacity);
   }`});
 softenGrass(T,material);
 return material;
}
function branchWood(T,material){
 const p=[],normal=[],tint=[],damp=[],level=[],tiers=[[],[],[]],colours=new Map(),rings=[];
 function limb(x,y,z,r,tip,h,ink,sides,dx=0,dz=0,wet=0,broken=0,frost=false){
  const radius=max(r,tip),main=sides>=5&&radius>.096&&(broken||h>radius*2.16);
  const count=sides>=9?9:main&&radius>.17?6:radius>.106?4:3;
  const tier=main?0:radius>.11&&sides!==3?1:2,ix=tiers[tier];
  const rim=rings[count]??=Array.from({length:count},(_,i)=>[cos(TAU*i/count),sin(TAU*i/count)]);
  if(!colours.has(ink))colours.set(ink,new T.Color(ink));
  const c=colours.get(ink),red=round(c.r*255),green=round(c.g*255),blue=round(c.b*255);
  const base=p.length/3;
  // Rotate the cross section onto leaning limbs. Upright trunks keep
  // level joints so that adjacent segments meet along the same ring.
  const length=sqrt(dx*dx+dz*dz+h*h)||1;
  const ax=dx/length,ay=h/length,az=dz/length;
  const tilt=ay<.81,inv=1/max(.001,1+ay);
  const grain=broken===3?-1-8*(round(30*atan2(dz,dx)/TAU)+15)%120-round(7*wet):0;
  // Two bits of tier, six of radius. Leave trunks and snapped wood fixed.
  const scale=tier&&!broken?128:0;
  const foot=tier+4*min(63,round(r*scale)),top=tier+4*min(63,round(tip*scale));
  for(let k=0;k<count;k++){
   const [u,v]=rim[k],lean=u*ax+v*az;
   const U=tilt?u-ax*lean*inv:u,V=tilt?v-az*lean*inv:v,W=tilt?-lean:0;
   const taper=(r-tip)/length;
   const ny=tilt?W+taper*ay:(taper-lean)/ay;
   const nx=tilt?U+taper*ax:U,nz=tilt?V+taper*az:V;
   const unit=127/sqrt(nx*nx+ny*ny+nz*nz);
   const a=base+2*k,b=base+2*((k+1)%count);
   // Give larger trunks an uneven, fluted cross section. The angular
   // phase stays fixed across the rings so adjoining lengths meet.
   const flute=count<6?1:1+.085*(u*u-v*v)+.064*v*(3*u*u-v*v);
   ix.push(a,a+1,b,b,a+1,b+1);
   // Vary the break along the grain. Keep the torn ends and their
   // corresponding bark edge on the same vertices.
   const split=broken?.34*sin(13*u+8*v+x*.74+z):0;
   const cut=broken&1?split*r:0,lip=broken&2?split*tip:0;
   p.push(x+U*r*flute+cut*ax,y+W*r*flute+cut*ay,z+V*r*flute+cut*az,
    x+dx+U*tip*flute+lip*ax,y+h+W*tip*flute+lip*ay,z+dz+V*tip*flute+lip*az);
   const X=round(unit*nx),Y=round(unit*ny),Z=round(unit*nz);
   normal.push(X,Y,Z,X,Y,Z);
   if(frost&&W>.14)tint.push(182,210,237,203,221,255);
   else tint.push(red,green,blue,red,green,blue);
   damp.push(grain||round(wet*127),grain||round(wet*(broken?106:39)));
   level.push(foot,top);
  }
  // Seal snapped ends with a dark rim, pale sapwood and recessed heart.
  // These faces share the bark buffer and leave with the fine branches.
  if(broken)for(let end=0;end<2;end++){
   if(!(broken&(1<<end)))continue;
   const X=x+end*dx,Y=y+end*h,Z=z+end*dz,sign=end?1:-1;
   const cut=tiers[1],first=p.length/3;
   for(let j=0;j<=2;j++){
    const scale=j===0?1:j===1?.83:.61;
    for(let k=0;k<count;k++){
     const v=(base+2*k+end)*3;
     const inset=sign*j*.012;
     p.push(mix(X,p[v],scale)-ax*inset,mix(Y,p[v+1],scale)-ay*inset,mix(Z,p[v+2],scale)-az*inset);
     normal.push(round(127*sign*ax),round(127*sign*ay),round(127*sign*az));
     if(frost&&end&&ay>.8)tint.push(192,211,244);
     else if(j===0)tint.push(75,43,37);
     else if(j===1)tint.push(242,192,121);
     else tint.push(183,112,68);
     damp.push(0);
     level.push(1);
     const a=first+j*count+k,b=first+j*count+(k+1)%count;
     if(j)cut.push(a-count,b-count,a,b-count,b,a);
     if(j===2&&k>0&&k<count-1)cut.push(first+2*count,a,b);
    }
   }
  }
 }
 function mesh(){
  if(!p.length)return null;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('normal',new T.Int8BufferAttribute(normal,3,true));
  geo.setAttribute('color',new T.Uint8BufferAttribute(tint,3,true));
  geo.setAttribute('rootWet',new T.Int8BufferAttribute(damp,1,true));
  geo.setAttribute('branchTier',new T.Uint8BufferAttribute(level,1));
  geo.setIndex(tiers[0].concat(tiers[1],tiers[2]));
  const tree=new T.Mesh(geo,material);
  tree.name='Garden bark';
  tree.renderOrder=.9;
  tree.userData.full=geo.index.count;
  tree.userData.trunk=tiers[0].length;tree.userData.limbs=tiers[0].length+tiers[1].length;
  return tree;
 }
 return {limb,mesh};
}

// From the air, the outline comes from the scaffold: reach, lobe width,
// lobe depth, first fork, taper, sweep in the prevailing wind and girth.
const treeHabits={
 oak:    [.37,.69,.77,.51,.54,.04,.054],
 cherry: [.34,.66,.63,.48,.65,.08,.044],
 maple:  [.34,.69,.52,.43,.73,.03,.042],
 birch:  [.15,.38,1.31,.47,.54,.06,.023],
 beech:  [.29,.68,.91,.46,.59,.02,.046],
 poplar: [.12,.31,1.78,.39,.59,.02,.022],
 cedar:  [.26,.65,.37,.38,.83,.13,.035],
 willow: [.32,.67,.68,.57,.59,.05,.055],
 ginkgo: [.25,.51,.88,.36,.41,.02,.033],
 acacia: [.42,.76,.44,.72,.29,.14,.051],
 laurel: [.19,.54,1.12,.41,.73,.05,.036],
 elder:  [.32,.57,.72,.37,.38,.07,.041]
};
// Patches of the same species share a skyline. Give each valley dominant
// species and a few companion trees along the boundary of a stand.
const woodlots=[
 ['cedar','cedar','acacia','laurel','cherry','beech','oak','birch'],
 ['maple','ginkgo','birch','cherry','maple','oak','cedar','ginkgo'],
 ['cedar'],['willow','elder','willow','acacia','laurel','oak'],
 ['acacia'],['elder','willow','laurel','willow','cherry'],
 ['poplar','birch','cherry','oak','acacia','beech','elder','laurel'],
 ['cherry','maple','cherry','elder','ginkgo','birch'],
 ['willow','beech','willow','poplar','oak','elder'],['cedar']
];
// Shade pigment, sun pigment, three coppice habits. These follow the
// planting coordinates even across a seam between two active charts.
const underwood=[
 ['#207456','#94c849',0,1,3], ['#924033','#f2a83e',8,7,6],
 ['#286069','#a9dae0',10,10,3], ['#177660','#98d359',3,2,1],
 ['#597954','#c4af62',4,4,0], ['#545394','#ac86dc',5,1,2],
 ['#4f8a3b','#d2c651',2,4,7], ['#5a6399','#b794dd',11,5,9],
 ['#16725e','#81b979',3,1,5], ['#286052','#6ba57a',10,0,9]
];
function woodlandFlow(X,S,patch){
 return sin(S*.139+X*.251+patch*13+.58*sin(X*.32));
}
function woodlandHeight(id,jitter){
 return (2.87+5.04*jitter)*(id===1||id===3||id===8?1.3:1);
}
// Age is a property of a stand, independent of the planting grid and
// camera. Preserve a scattering of older seed trees among young stems.
function standAge(X,S,patch,seed){
 const valley=detailHill(X+517.6,S-173.2,54);
 return ramp(.23,.77,.75*valley+.16*patch+.09*seed);
}
function woodlot(id,y,habitat){
 const stand=woodlots[id];
 if(y<2.7&&habitat<.65&&(id===0||id===3||id===8))return 'willow';
 return stand[min(stand.length-1,floor(habitat*stand.length))];
}
// The silhouettes on the far ridge and the full trees share a palette.
function crownInks(id,form){
 const paint=biomePaint[id],cherry=form==='cherry',pale=form==='birch',pine=form==='cedar',weeping=form==='willow';
 return id===4?['#415d49','#91a642','#d1c974']:cherry?(id===7?['#895bbc','#b58bd7','#caa3e9']:['#bf5462','#e87b87','#ffbcba']):
  id===7||id===5?[paint[6],paint[7],id===7?'#d8c5fb':'#ffb1d5']:
  pale?(id===1?['#bf6527','#f4ac2e','#ffcc53']:['#69903c','#9cb946','#cae26b']):
  form==='maple'?['#903340','#d84c28','#f78131']:
  form==='ginkgo'?['#b05419','#ea9823','#ffda58']:
  pine?['#184b50','#27665a','#568b63']:
  weeping?['#166659','#3b9e5c','#95cf57']:
  id===1?['#884032','#ca6124','#f49a28']:
  form==='oak'?['#15504b','#338450','#90c345']:
  form==='elder'?['#215d51','#49a566','#a2d36b']:
  form==='acacia'?['#365e42','#789834','#cccf52']:
  form==='laurel'?['#17495a','#247e62','#71b953']:
  [paint[6],form==='poplar'?'#629e39':'#479650','#a8d852'];
}
function treeForm(id,y,seed,habitat,hero){
 return hero&&id===3&&seed<.67?'willow':hero&&id===7&&seed<.61?'cherry':
  hero&&id===8&&seed<.58?'poplar':woodlot(id,y,habitat);
}
function wildTree(b,grove,id,x,y,z,H,seed,habitat,hero=false,inward=0,soil=null,aisle=null,damp=null,age=hero?1:.5){
 const r=random(56871+floor(seed*810515)),phase=TAU*r();
 const orchard=habitat==='fig';
 const form=orchard?'oak':typeof habitat==='string'?habitat:treeForm(id,y,seed,habitat,hero),style=leavesByName[form];
 const [reach,spread,tall,level,taper,sweep,girth]=treeHabits[form];
 const pale=form==='birch',spire=pale||form==='poplar',pine=form==='cedar',weeping=form==='willow';
 const cherry=form==='cherry';
 const spray=(x,y,z,w,h,col,kind=1)=>grove.spray(x,y,z,w,h,col,cherry?7:kind,false,null,style);
 const tones=crownInks(id,form);
 const bark=pale?'#dcccb4':weeping?'#574346':cherry?'#673947':pine?'#704542':r()>.52?'#704244':'#533946';
 // Keep the skyline, but let the lower limbs take up more of the height.
 // Flat-topped acacias keep their distinctive umbrella profile.
 const lift=H*(orchard?.38:1+.29*spread*tall);
 const depth=orchard?0:form==='acacia'?.19:spire?.48:hero?.33:.36+.12*age;
 const width=girth*H*(.99+.39*r())*(hero?1:.81+.39*age);
 const bend=(spire?.07:pine?.19:id===4?.32:.14)*H,turn=.55+r()*.84;
 const trunk=(t)=>{
  const swing=bend*(sin(4.8*t+turn)-sin(turn))*.35;
  return [x+t*bend*(inward+.48*cos(phase))+swing,y+t*H+lift*min(1,t/(.57+.62*depth)),z+t*bend*.79*sin(phase)-.64*swing];
 };
 const moisture=damp??(id===4?0:id===3||id===8||id===5?1:.79);
 const twig=(u,v,a,c,N=4,col=bark)=>b.limb(...u,a,c,v[1]-u[1],col,N,v[0]-u[0],v[2]-u[2],moisture*clamp(1-(u[1]-y)*.46));
 let last=trunk(0);last[1]-=max(.33,width*1.49);
 const segments=hero?8:H>6?4:3;
 for(let i=0;i<segments;i++){
  const p=i/segments,t=(i+1)/segments;
  const radius=u=>width*(1.01-.9*u+.59*max(0,1-u*segments));
  const next=trunk(t*.93);
  grove.stem(...last,...next,radius(p),radius(t));
  twig(last,next,radius(p),radius(t),hero?10:5);last=next;
 }
 if(hero||(!spire&&H>6)){
  const foot=trunk(.157/(1+lift/(H*.57)));
  for(let j=0;j<(hero?6:3);j++){
   const a=j*2.4+phase,reach=r(),c=cos(a),s=sin(a);
   const exposed=soil&&age>.6&&(hero||j===0||j===1&&age>.88);
   const l=min(hero?3.9:2.65,width*(exposed?4.65+1.84*reach:1.89+1.97*reach));
   if(!exposed){
    const h=soil?soil(x+l*c,z+l*s):y;
    if(abs(h-y)<1.1)twig([x+l*c,min(y,h)-.15,z+l*s],foot,.033,width*.51,4);
    continue;
   }
   // Two buttresses divide around a partly buried cobble, or follow a
   // sinuous bank. Sample every joint on the same triangles as the grass.
   const point=(t,side,lift)=>{
    const X=x+c*l*t-s*side*width,Z=z+s*l*t+c*side*width;
    if(aisle&&abs(X-aisle.x+.08*(Z-z))<2.01)return null;
    const h=soil(X,Z);
    return abs(h-y)<1.27&&h>.25?[X,h+lift*width,Z]:null;
   };
   const sense=j%2?1:-1,heel=point(.32,0,.32),knee=point(.61,.9*sense,.12);
   const end=point(1,-.27*sense,-.18);
   if(!heel||!knee||!end)continue;
   twig(heel,foot,width*.66,width*.45,5);
   twig(knee,heel,width*.33,width*.62,4);
   twig(end,knee,.022,width*.36,4);
   if(hero&&j%2||!hero&&age>.86&&j===0&&seed>.39){
    const fork=point(.64,-.87*sense,.04),tip=point(.89,-1.21*sense,-.19),rock=point(.62,0,-.49);
    if(fork&&tip&&rock&&abs(rock[1]+width*.49-knee[1])<width*.66){
     twig(fork,heel,width*.23,width*.41,4);twig(tip,fork,.022,width*.24,3);
     b.stone(...rock,.61*width,1.06*width,biomePaint[id][4],7);
    }
   }
   if(hero&&j%2===1){
    const [X,Y,Z]=knee,bed=Y-.12*width;
    grove.bush(X,bed-.08,Z,.5+.16*sin(phase+j),underwood[id][0],0,underwood[id][2+j%3]);
    grove.spray(X+.19*c,bed+.24,Z+.19*s,.83,.73,underwood[id][1],j===3||id===4?5:4);
   }
  }
 }
 // Arch the inner forks towards the light over a woodland path. Prune
 // at planting time, so the opening is the same from either direction.
 function arch(point,radius,drop){
  if(!aisle)return;
  const offset=abs(point[0]-aisle.x+.08*(point[2]-z));
  const lift=ramp(radius+1.98,radius+.37,offset);
  point[1]+=lift*max(0,aisle.y+drop-point[1]);
 }
 // Old side branches dip under the crown before turning back up.
 // Short curtains of leaves hang from the outer, low forks.
 if(hero){
  const angle=phase*5.31,fan=orchard?H*.19:clamp(H*.154,1,2.65);
  for(let k=0;k<3;k++){
   const t=.246+.082*k+.06*sin(phase),joint=trunk(t),a=angle+2.4*k;
   const reach=H*(orchard?.335+.062*cos(a):.169+.077*cos(a)),dz=sin(a)*reach;
   let dx=cos(a)*reach;
   if(aisle&&dx*inward>0)dx*=clamp((abs(joint[0]-aisle.x)-2.28)/max(.1,abs(dx)),.19,1);
   const elbow=[joint[0]+.379*dx,joint[1]+.11*H,joint[2]+.47*dz];
   const tip=[joint[0]+dx,elbow[1]+.039*H,joint[2]+dz];
   const split=[tip[0]+dz*.45,tip[1]+.058*H,tip[2]-.45*dx];
   const crook=[joint[0]+dx*.166,joint[1]+H*.073,joint[2]+dz*.18];
   const wrist=[elbow[0]+dx*.349,elbow[1]+H*.015,elbow[2]+dz*.29];
   twig(joint,crook,width*.49,width*.399,6);
   twig(crook,elbow,width*.41,width*.289,6);
   twig(elbow,wrist,width*.306,width*.223,6);
   twig(wrist,tip,width*.23,width*.126,6);
   const sprig=[wrist[0]+.194*dz,wrist[1]+.044*H,wrist[2]-.216*dx];
   twig(wrist,sprig,width*.127,.023,4);
   spray(...sprig,1.58*fan,.92*fan,tones[1]);
   twig(tip,split,width*.138,.019,5);
   spray(...split,2.89*fan,1.37*fan,tones[1]);
   spray(...tip,2.36*fan,1.32*fan,tones[0]);
   if(cos(a)*inward<.08&&!spire&&id!==4){
    grove.spray(tip[0],tip[1]-.69,tip[2],1.41,1.84,tones[1],6);
   }
  }
 }
 // Distinct silhouettes. Narrow vertical sails on the birch and poplar,
 // horizontal windswept tiers on cedar, radiating fans on maples.
 const arms=hero?8:spire?4:pine?6:age<.27?4:5;
 for(let j=0;j<arms;j++){
  const t=j/arms,a=j*2.4+phase+(r()-.5)*.53;
  const start=hero?max(.61,level):level+.13*(age-.5);
  const height=mix(start,.985,t);
  const joint=height-(hero?.248:.195)+.064*r();
  const p=trunk(joint),hub=trunk(height);
  const reachK=reach*(1-taper*t)*(.75+.48*r())*H*1.065;
  const X=reachK*cos(a)+sweep*t*H,Z=reachK*sin(a),h=H*(height+.065*(r()-.5));
  const end=[hub[0]+X,y+h+lift-H*depth*(1-t),hub[2]+Z];
  const d=H*spread*(.88+.31*r())*(1-.43*taper*t)*(hero?.84:1.065)*(1+depth*(spire?.54:.27));
  const fanHeight=d*tall*(1+depth*(spire?.31:.51));
  if(aisle)arch(end,d*.45,fanHeight*.46);
  const elbow=[mix(p[0],end[0],.53)+Z*.2,mix(p[1],end[1],pine?.83:.44),mix(p[2],end[2],.53)-X*.18];
  if(hero){
   twig(p,elbow,width*.52,width*.327,5);
   twig(elbow,end,width*.342,width*.078,4);
   if(j%2===0){
    const fork=[elbow[0]+.83*Z,elbow[1]+H*.094,elbow[2]-.83*X];
    arch(fork,H*.16,H*.09);
    twig(elbow,fork,width*.24,width*.066,4);
    spray(...fork,H*.498,H*.343,tones[1]);
   }
  }else if(j===0||j===2&&H>6||weeping&&H>6){
   // Long outside arms crook upwards from a shaded elbow. The lower
   // fan grows at that joint, shared by the near leaves and far paint.
   twig(p,elbow,width*.55,width*.32,5);
   twig(elbow,end,width*.34,width*.071,4);
   if(!j&&H>4.5)spray(...elbow,d*.6,d*tall*.53,tones[0]);
  }else twig(p,end,width*.51,width*.071,4);
  const shade=tones[t<.15+.2*age?0:t<.63+.17*age?1:2];
  spray(...end,d,fanHeight,shade,j%2);
  if(weeping&&j<(hero?8:3)){
   const fall=min(H*(id===3?.67:.48),(end[1]-y)*.86)*(.74+.37*r());
   grove.spray(end[0]+.26*X,end[1]-fall*.41,end[2]+.26*Z,d*.57,fall,shade,6,false,a);
   if(hero&&j%2===0)grove.spray(end[0]-.13*Z,end[1]-fall*.33,end[2]+.13*X,d*.38,fall*.76,tones[2],6,false,a+.62);
  }else if(hero&&j%3===1){
   spray(end[0]+X*.29,end[1]-.194*d,end[2]+Z*.29,d*.52,.36*d,tones[0],0);
  }
 }
}

// Low ground holds water. Convex ridges drain; shallow concave pockets
// gather runoff. All three readings come from the existing height survey.
const soilBias=[.34,.22,.12,.55,-.12,.48,.26,.33,.53,.19];
function soilWater(id,h,bowl,patch){
 return clamp(soilBias[id]+.37*ramp(8,.7,h)+.32*(patch-.42)+clamp(3.6*bowl,-.25,.31));
}

// A snapped tree opens an irregular window in an existing stand. Work in
// plot coordinates so revisiting, changing detail or rebasing the chart
// cannot change the cut. Never place a log across an unsurveyed boundary.
function windfalls(sites,candidates,heights,mask,wooded,n){
 const side=n+1,falls=[];
 const at=(x,s)=>floor(s/2)*n+floor(x/2);
 function bed(x,s){
  const u=floor(x/2),v=floor(s/2),k=v*side+u;
  return landHeight(heights[k],heights[k+1],heights[k+side],heights[k+side+1],x/2-u,s/2-v);
 }
 for(const cell of candidates){
  const tree=sites[cell];
  if(!tree||tree.young)continue;
  const {H,dx,ds,id,form,base}=tree;
  const x=2*(cell%n+dx),s=2*(floor(cell/n)+ds);
  if(falls.some(p=>(x-p.x)**2+(s-p.s)**2<225))continue;
  const r=clamp(H*.067,.23,.51),length=clamp(H*(.78+.27*ds),3.4,7.3);
  // Rotate the fall if the first bearing would float above a hollow,
  // cross an approach, or bury the butt in a slope.
  for(let j=0;j<5;j++){
   const a=TAU*dx+j*2.4,c=cos(a),d=sin(a);
   const X=x+length*c,S=s+length*d;
   if(min(x,s,X,S)<1||max(x,s,X,S)>2*n-1)continue;
   const end=bed(X,S);
   if(abs(end-base)>length*.33)continue;
   const steps=Math.ceil(length/.36);
   let fits=true;
   for(let k=0;k<=steps&&fits;k++){
    const t=k/steps,u=mix(x,X,t),v=mix(s,S,t);
    if(abs(bed(u,v)-mix(base,end,t))>r*.51){fits=false;break}
    for(const w of [-r-.12,0,r+.12]){
     const h=at(u-d*w,v+c*w);
     if(!(mask[h]&wooded)||sites[h]?.shape==='cap'){fits=false;break}
    }
   }
   if(!fits)continue;
   const fall={x,s,base,end,c,d,r,length,id,form,wet:tree.wet,seed:ds,age:(dx*31+ds*43)%1};
   falls.push(fall);
   // Younger trees inherit an existing root and species. Leave mature
   // trees in ragged bays at the edge, never a ring of identical shoots.
   const radius=2.05+1.45*ds+.68*fall.age;
   for(let v=max(0,floor((min(s,S)-8)/2));v<min(n,1+(max(s,S)+8)/2);v++)
    for(let u=max(0,floor((min(x,X)-8)/2));u<min(n,1+(max(x,X)+8)/2);u++){
     const k=v*n+u,b=sites[k];
     const du=2*u+1-x,dv=2*v+1-s;
     if(mask[k]&&abs(du*c+dv*d-length*.5)<length*.5+2&&abs(dv*c-du*d)<2.1)mask[k]|=logBank;
     if(!b||b.shape==='cap')continue;
     const px=2*(u+b.dx)-x,ps=2*(v+b.ds)-s;
     const along=px*c+ps*d,across=ps*c-px*d;
     const dist=hypot(across,along-clamp(along,0,length));
     if(dist<1.25||dist<radius*(.46+.36*b.ds)){
      sites[k]=null;
     }else if(dist<radius*(.99+.47*b.dx)&&b.ds<.34+.31*fall.age+.26*b.wet){
      b.H=.69+1.18*b.dx+.72*fall.age+.31*b.wet;
      b.young=true;b.twin=0;b.age=.13*fall.age;
      b.shape=b.form==='cedar'?'fir':'sapling';
     }
    }
   break;
  }
 }
 return falls;
}
function fallenTree(trees,grove,fall,left,bottom,heights,n,mask,wooded){
 const {x,s,base,end,c,d,r,length,id,form,wet,seed,age}=fall;
 const X=left+x,Z=-bottom-s,colour=form==='birch'?'#b4a288':age>.72?'#463135':wet>.6?'#54383c':'#79503e';
 const start=1.66*r,taper=.57+.16*seed;
 const height=t=>mix(base,end,t/length)+r*(.92-.38*age)*mix(1,taper,t/length);
 const frost=id===2||id===9&&base>14;
 const stump=r*(1.74+1.39*seed-.77*age),moss=clamp(wet*(.37+age));
 trees.limb(X,base-.31,Z,r*1.37,r,stump+.31,colour,9,0,0,moss,2,frost);
 grove.stem(X,base-.27,Z,X,base+stump,Z,r*1.22,r);
 trees.limb(X+c*start,height(start),Z-d*start,r,r*taper,height(length)-height(start),
  colour,9,c*(length-start),-d*(length-start),moss,3,frost);
 // A strip of overlapping short trunk sections lets the existing Ride
 // planner and swept wing tests share the same low obstacle.
 const steps=Math.ceil((length-start)/(1.25*r*taper));
 for(let k=0;k<=steps;k++){
  const t=mix(start,length,k/steps),u=X+c*t,v=Z-d*t,y=height(t),w=r*mix(1,taper,t/length);
  grove.stem(u,y-w,v,u,y+w,v,w,w);
 }
 for(let j=0;j<4;j++){
  const a=seed*TAU+j*2.4,u=cos(a),v=sin(a);
  trees.limb(X+u*r*.8,base+stump*.66,Z+v*r*.8,.26*r,.027,r*(1.02+.52*sin(a*3)),colour,4,u*r*.14,v*r*.14);
  trees.limb(X,base+r*.9,Z,r*.58,r*.13,-r*1.14,colour,4,u*r*2.1,v*r*2.1,wet);
  const t=length*(.25+.19*j+.08*sin(a)),side=(j%2?1:-1)*r*(1.67+seed);
  const reach=r*(.65+.69*seed),rise=r*(1.74+.65*cos(a)-.79*age),dx=d*side+c*reach,dz=c*side-d*reach;
  if(age<.69||j===1||j===3)trees.limb(X+t*c,height(t),Z-t*d,.38*r,.16*r,rise,colour,5,dx,dz,moss);
  if(age<.69&&(j===2||j===1&&seed>.55)){
   const ax=X+t*c+dx,ay=height(t)+rise,az=Z-t*d+dz;
   trees.limb(ax,ay,az,r*.16,.018,r*.64,colour,4,dx*.86+c*r,dz*.86-d*r,moss);
   if(age<.32){
    const tone=frost?'#aabcca':crownInks(id,form)[1],w=r*3.3;
    grove.spray(ax+dx*.43,ay+.42*r,az+dz*.43,w,.64*w,tone,1,false,a,leavesByName[form]);
   }
  }
  // Damp nurse logs shelter small fern colonies. Sample the actual
  // sloping floor. Keep dry, frozen and reserved ground clear.
  if(frost||id===4||wet+.19*age<.33+.11*j)continue;
  const px=x+t*c+d*side,ps=s+t*d-c*side;
  const i=floor(px/2),k=floor(ps/2),b=k*(n+1)+i;
  if(i<0||k<0||i>=n||k>=n||!(mask[k*n+i]&wooded))continue;
  const y=landHeight(heights[b],heights[b+1],heights[b+n+1],heights[b+n+2],px/2-i,ps/2-k);
  const width=(.57+.43*wet)*(.7+.41*cos(a));
  grove.spray(left+px,y+width*.23,-bottom-ps,width*1.38,width,underwood[id][1],4);
 }
}

// Long openings between two uneven banks. The corridor can be followed
// either way and goes back into normal woodland on every side.
function* treesOnWalk(id,walk,x,s){
 for(let side of [-1,1])for(let j=0;j<18;j++){
  const r=random(7823+id*571+j*53+side*19);
  const t=-31+4.65*j+r()*2.91;
  const dx=t*.08+.73*sin(.19*t)+side*((id===2||id===9?4.63:3.26)+2.75*r());
  const X=walk.x+dx,S=walk.s+t;
  if(x!=null&&(X<x||X>=x+60||S<s||S>=s+60))continue;
  const height=localGround(id,X,S);
  if(height<.62||height>walk.y+2.1)continue;
  const wind=id===9,ice=id===2,arid=id===4;
  if((arid&&j%3!==+(side===1))||((ice||wind)&&j%4===1))continue;
  // Terrain can change underneath the named walks as towns expand.
  const Q=surveyPosition({x:X,s:S},id),R=waters[id];
  if(onRoad(id,X,S)||inWonder(R,X,S)||railway.trackside(Q.x,Q.s)?.d<6.4||
     R.landmarkClearings?.some(p=>hypot(X-p.x,S-p.s)<p.radius))continue;
  const h=max(walk.y+3.51-height,(arid?4.61:7.93)+(arid?4.51:6.36)*r()+.34*(walk.y-height));
  if((id===3||id===7||id===8)&&j%5===(side>0?1:3))continue;
  if(id===5&&j%5===2)continue;
  yield {X,S,height,h,side,j,t,r};
 }
}
function oldGrowth(b,grove,id,walk,x,s,at){
 let planted=false;
 const ice=id===2,wind=id===9;
 for(const {X,S,height,h,side,j,t,r} of treesOnWalk(id,walk,x,s)){
  if(ice||wind){
   // Staggered spires and a second generation of young firs. Never
   // transplant broadleaf crowns, flowers or hanging vines onto snow.
   grove.firTree(X+at.x,height-.12,-S-at.s,h*(wind?.84:.93),ice||height>13,true);
   grove.bush(X+at.x,height,-S-at.s,.83+.64*r(),underwood[id][0],0,10);
   planted=true;continue;
  }
  wildTree(b,grove,id,X+at.x,height,-S-at.s,h,r(),(.28*side+.137*j+1.02+.14*r())%1,true,-.58*side,
   (x,z)=>localGround(id,x-at.x,-z-at.s),{x:walk.x+at.x+t*.08,y:walk.y+4.64});
  planted=true;
 }
 return planted;
}
