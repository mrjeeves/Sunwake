// Repeatable, offline moving-camera comparison. Results are per submitted frame
// including the shadow and reflection passes. No release output is touched.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const label=process.argv[2]||'woods',tablet=process.argv.includes('tablet'),portrait=process.argv.includes('portrait');
const phone=!tablet&&(portrait||process.argv.includes('phone')),touch=tablet||phone;
const src=process.env.BASE?fs.readFileSync(process.env.BASE,'utf8'):require('../sunwake/build.cjs');
function rig(){
 window.plantProfile=()=>[phonePlants,matchMedia('(pointer:coarse)').matches];
 const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>fn===tick?0:raf(fn);
 sound=false;resize();draw();
 const {renderer:r,sky,scene,U}=world,gl=r.getContext(),info=r.info;
 const debug=gl.getExtension('WEBGL_debug_renderer_info'),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 const wait=()=>new Promise(resolve=>raf(resolve));
 const names=new Map([[sky.alpine,'timber'],[sky.foliage,'billboards'],[sky.terrain,'terrain']]);
 let count=null;
 const orig=r.renderBufferDirect;
 r.renderBufferDirect=function(cam,s,geo,mat,obj){
  const before=info.render.triangles;
  orig.apply(this,arguments);
  if(Number.isFinite(before)&&!Number.isFinite(info.render.triangles))
   throw Error('Invalid draw '+[obj.name,geo.instanceCount,geo._maxInstanceCount,geo.attributes.stand?.count,geo.index?.count].join('/'));
  if(count){
   const key=obj.name.startsWith('Garden ')?obj.name.slice(7):
    /^Bellsong (grass|flowers|ferns|sorrel|boughs|cascades)/.test(obj.name)?obj.name:
    names.get(mat)||obj.name==='Crown shadows'&&'shadow'||'other';
   count[key]=(count[key]||0)+info.render.triangles-before;
  }
 };
 info.autoReset=false;
 window.inspectTrees=(evergreen=false)=>{
  const {camera,closePlants}=world,T=window.THREE;
  const saved=camera.matrixWorld.clone(),back=new T.Vector3().setFromMatrixColumn(saved,2).normalize();
  let checked=0,roots=0;
  const leaves=new Set(),shrubs=new Set();
  scene.traverseVisible(m=>{
   if(!m.material?.userData.foliage)return;
   const geo=m.geometry;
   if(geo.instanceCount!==geo.attributes.position.count||geo.index.count!==6)throw Error('Expanded foliage');
   if(geo.plantRoots&&geo.plantRoots.length!==geo.instanceCount)throw Error('Survey lost roots');
   if(geo.leafStyles?.length!==geo.instanceCount)throw Error('Missing leaf families');
   for(let j=0;j<geo.instanceCount;j++){
    const style=geo.leafStyles[j];
    if(style>15)throw Error('Leaf outside the atlas');
    (geo.attributes.sizeType.getW(j)<0?shrubs:leaves).add(style);
   }
   roots+=geo.instanceCount;
  });
  // Walk the camera in both directions through the transition. Always
  // keep a full-sized crown until the distant ink has taken over completely.
  for(const name of evergreen?['fir']:['bough','shrubs']){
   const geo=scene.getObjectByName('Garden '+name).geometry;
   const {root,dimensions}=geo.attributes;
   let point,span,angle,kind,rank;
   for(let i=0;i<geo.instanceCount;i++){
    if(dimensions.getX(i)<.75)continue;
    if(name==='bough'&&Math.max(dimensions.getX(i),dimensions.getY(i))<3)continue;
    point=new T.Vector3().fromBufferAttribute(root,i);
    span=Math.max(dimensions.getX(i),dimensions.getY(i));
    kind=dimensions.getZ(i);angle=root.getW(i);rank=dimensions.getW(i)%1;break;
   }
   if(!point)throw Error('Missing test '+name);
   const end=crownRange(kind,span),distances=[5,17,38,.76*end,.94*end,end-.1,end+.1];
   const bands=plantBands(matchMedia('(pointer:coarse)').matches);
   // Compare both render paths to the expected eased range. The body
   // and crown distance below must stay unchanged at minimum quality.
   const factor=1-.76*max(0,1-sky.fieldScale);
   const blade=scene.getObjectByName('Garden meadow5').material.uniforms;
   if(abs(blade.fineScale.value-factor)>.0001)throw Error('Blade and leaf ranges diverged');
   // Adaptive meadow density must not change leaf weights while hovering.
   const shrub=name==='shrubs';
   const layers=[[evergreen?'needles':shrub?'shoots':'tips',bands.fine,plantFineFloor],
                 [evergreen?'fans':shrub?'brush':'sprays',bands.body,plantBodyFloor]];
   const weight=(d,base,vertical)=>{
    if(d>=end)return 0;
    const dist=sqrt(max(meadowRange2(d*d*(1-back.y**2),d*back.y),(d*vertical)**2));
    const range=base*mix(plantRankMin,1,rank);
    const reach=phonePlants?4:4.25;
    const body=ramp(shrub?mix(2.45,reach,ramp(1.65,3.75,span)):reach,1.38,dist/range);
    return base===bands.body?crownSupport(body,d*d,span,rank,shrub):body;
   };
   if(name==='bough'&&span>=3&&weight(phonePlants?38:51,bands.body,plantBodyFloor)<.98)
    throw Error('Missing supporting branches at mid distance');
   // Measure the new partial weights on both sides of the former cutoff.
   // Keep the full-detail point and the compact shrub response fixed.
   const fine=bands.fine*mix(plantRankMin,1,rank);
   for(const factor of [1.38,1.56,1.69,1.85,2.02,2.16,2.32,2.42,2.55,2.8,3.1,3.4,3.7,4,4.25])distances.push(fine*factor);
   // Include the two half-open poses, even if the camera is pitched.
   const halfOpen=[];
   for(const [,base,vertical] of layers){
    let lo=0,hi=end;
    for(let j=0;j<18;j++){
     const d=(lo+hi)*.5;
     if(weight(d,base,vertical)>.5)lo=d;else hi=d;
    }
    halfOpen.push((lo+hi)*.5);
   }
   // Hover across the old cutoff and the midpoint, moving only a
   // fraction of a unit, then revisit exactly the same positions.
   for(const d of [fine*2.55,...halfOpen])distances.push(d-.02,d,d+.02);
   distances.sort((a,b)=>a-b);
   const tmp=new T.Vector3();
   function checkDetail(d){
    for(const [layer,base,vertical] of layers){
     const detail=scene.getObjectByName('Garden '+layer).geometry;
     const {root,tone}=detail.attributes;
     let value=0;
     const orientation=layer==='needles'?angle+2.51:angle;
     for(let j=0;j<detail.instanceCount;j++)if(abs(root.getW(j)-orientation)<.00004&&tmp.fromBufferAttribute(root,j).distanceTo(point)<.001)
      value+=tone.getW(j);
     const expected=weight(d,base,vertical);
     if(abs(value-expected)>.001)throw Error(layer+' at '+d+': '+value+' vs '+expected);
    }
   }
   try{
    for(const d of [...distances,...distances.reverse()]){
     camera.matrixWorld.setPosition(point.clone().addScaledVector(back,d));
     camera.matrixWorldInverse.copy(camera.matrixWorld).invert();closePlants();
     // The batch may have grown since the previous pose.
     const {root,tone}=geo.attributes;
     let found=0;
     for(let j=0;j<geo.instanceCount;j++)if(root.getW(j)===angle&&tmp.fromBufferAttribute(root,j).distanceTo(point)<.001){
      if(tone.getW(j)!==1)throw Error('Shrinking '+name);
      found++;
     }
     if(found!==Number(d<end))throw Error(name+' count '+found+' at '+d+' of '+end+' actual '+tmp.setFromMatrixPosition(camera.matrixWorld).distanceTo(point));
     checkDetail(d);
     checked++;
    }
    // The anchor can leave either side before the outside leaves do.
    // Cross both sides and turn back at each half-open pose as well.
    const half=Math.atan(1/camera.projectionMatrix.elements[0]);
    for(const d of [.72*end,...halfOpen]){
     const eye=point.clone().addScaledVector(back,d);
     for(const side of [-1,1])for(const f of [0,.5,1,.5,0]){
      camera.matrixWorld.copy(saved).multiply(new T.Matrix4().makeRotationY(side*(half+Math.asin(min(1,span*f/d))))).setPosition(eye);
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert();closePlants();
      const a=geo.attributes.root;
      let found=false;
      for(let j=0;j<geo.instanceCount;j++)if(a.getW(j)===angle&&tmp.fromBufferAttribute(a,j).distanceTo(point)<.001){found=true;break}
      if(!found)throw Error('Early cull on '+name+' at edge '+side+' extent '+f);
      checkDetail(d);
     }
    }
   }finally{
    camera.matrixWorld.copy(saved);camera.matrixWorldInverse.copy(saved).invert();closePlants();
   }
  }
  if(evergreen)return {checked,roots};
  // Track the same flowers from the middle of their fade into the near
  // field. The colour weight must change without lifting or scaling them.
  const flowers=scene.getObjectByName('Garden florets').geometry;
  const samples=[];
  const stem=(a,i)=>[a.root.getX(i),a.root.getZ(i),a.root.getW(i)].join(',');
  // In the glade the chase camera can be so close to the ground that
  // every flower in frame is fully open. Back up along the same sightline.
  const start=new T.Vector3().setFromMatrixPosition(saved);
  try{
   for(const offset of [0,30]){
    start.addScaledVector(back,offset);
    camera.matrixWorld.setPosition(start);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();closePlants();
    for(let i=0;i<flowers.instanceCount&&samples.length<12;i++){
     const a=flowers.attributes,w=a.tone.getW(i);
     if(w>.15&&w<.83)samples.push({key:stem(a,i),w,point:new T.Vector3().fromBufferAttribute(a.root,i),
      width:a.dimensions.getX(i),height:a.dimensions.getY(i)});
    }
    if(samples.length)break;
   }
   for(const sample of samples){
    camera.matrixWorld.setPosition(start.clone().lerp(sample.point,.55));
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();closePlants();
    const a=flowers.attributes;
    let j=0;
    while(j<flowers.instanceCount&&stem(a,j)!==sample.key)j++;
    if(j===flowers.instanceCount||a.tone.getW(j)<=sample.w)throw Error('Flower lost on approach');
    if(a.root.getY(j)!==sample.point.y||a.dimensions.getX(j)!==sample.width||a.dimensions.getY(j)!==sample.height)
     throw Error('Flower moved or resized on approach');
   }
  }finally{
   camera.matrixWorld.copy(saved);camera.matrixWorldInverse.copy(saved).invert();closePlants();
  }
  if(!samples.length)throw Error('No flowers in transition');
  if(leaves.size<6||shrubs.size<6)throw Error('Repetitive planting');
  // The survey now also includes old growth along the forest walks and
  // the small twin firs. These are intentionally off the jittered grid.
  const walks=new Set();
  for(const o of origins)if(o.id&&woodWalks[o.id]){
   for(const {X,S} of treesOnWalk(o.id,woodWalks[o.id]))
    walks.add(Math.fround(X+o.x)+','+Math.fround(-S-o.s));
  }
  const ridge=scene.getObjectByName('Garden ridge').geometry;
  const {stand,hue}=ridge.attributes,eye=new T.Vector3().setFromMatrixPosition(saved);
  const offset=U.chartOffset.value;
  let far=0,broad=0,narrow=0;
  const ages=new Set();
  for(let i=0;i<ridge.instanceCount;i++){
   const x=stand.getX(i),z=stand.getZ(i),h=stand.getW(i),kind=hue.getW(i);
   const span=.44+kind-floor(kind);
   if(!window.baseline){
    for(const ink of [hue.getX(i),hue.getY(i),hue.getZ(i)])
     if(!Number.isInteger(ink)||ink<1||ink>0xffffff)throw Error('Invalid distant leaf colour');
    const age=floor(kind/8);
    if(age<0||age>7||![0,1,3,7].includes(floor(kind)%8))throw Error('Corrupt species or age '+kind);
    ages.add(age);
   }
   const old=walks.has(x+','+z);
   if(!(h>0&&h<(old?28:14)&&span>.54&&span<1.43&&Number.isFinite(stand.getY(i))))throw Error('Bad skyline dimensions');
   const u=floor((x-6)*.5),v=floor((-z-35)*.5);
   // A float32 root on the last millimetre can round up to the next cell.
   const matches=(a,b)=>abs(2*(a+landHash(5*b,a))+6-x)<.002&&abs(2*(b+landHash(-a,b))+35+z)<.002;
   const twin=abs(2*u+6+.28-x)<.002&&abs(2*v+35+.72+z)<.002&&floor(kind)%8===3;
   if(!old&&!twin&&!matches(u,v)&&!matches(u-1,v)&&!matches(u,v-1)&&!matches(u-1,v-1))
    throw Error('Crown moved across planting grid '+[x,z]);
   if(railway.trackside(x-6,-z-35)?.d<6.198)throw Error('Skyline crosses railway');
   const distance=hypot(x-offset.x-eye.x,z-offset.y-eye.z);
   if(distance>210&&distance<320){
    far++;
    if(span>1)broad++;
    if(span<.85)narrow++;
   }
  }
  if(!broad||!narrow)throw Error('Missing stand variety on distant ridge');
  if(!window.baseline&&(!ages.has(0)||!ages.has(7)))throw Error('Missing young or mature stands');
  return {checked,flowers:samples.length,roots,leaves:leaves.size,shrubs:shrubs.size,far,broad,narrow};
 };
 window.device=()=>[debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),gl.drawingBufferWidth,gl.drawingBufferHeight];
 // Measure a single distant tree over black and white. Their difference
 // recovers coverage after the actual atlas, fog, depth and blend operations.
 window.checkTreeline=async()=>{
  const T=window.THREE,tree=scene.getObjectByName('Garden ridge'),tier=sky.quality;
  const view=new T.OrthographicCamera(-10,10,17,-3,.1,500),patch=new T.Scene();
  const geo=new T.InstancedBufferGeometry(),offset=U.chartOffset.value;
  geo.setAttribute('position',tree.geometry.attributes.position.clone());
  geo.setIndex(tree.geometry.index.clone());
  const root=new T.InstancedBufferAttribute(new Float32Array([offset.x,0,offset.y,8,offset.x,0,offset.y-58,8]),4);
  geo.setAttribute('stand',root);
  geo.setAttribute('plantedAt',new T.InstancedBufferAttribute(new Float32Array([-2,-2]),1));
  geo.setAttribute('hue',new T.InstancedBufferAttribute(new Float32Array([0x072619,0x145529,0x559235,1.62,0x183526,0x21724c,0x9ab852,1.62]),4));
  geo.instanceCount=1;
  const sample=new T.Mesh(geo,tree.material),target=new T.WebGLRenderTarget(80,80);
  sample.frustumCulled=false;patch.add(sample);patch.background=new T.Color();
  if(tree.material.depthWrite||tree.renderOrder<=sky.sea.renderOrder)throw Error('Unstable canopy compositing');
  const dark=new Uint8Array(80*80*4),light=dark.slice();
  function measure(d,x=0){
   root.setX(0,offset.x+x);root.needsUpdate=true;view.position.set(x,0,d);
   for(const bytes of [dark,light]){
    patch.background.setHex(bytes===dark?0:0xffffff);
    info.reset();r.setRenderTarget(target);r.render(patch,view);
    r.readRenderTargetPixels(target,0,0,80,80,bytes);
   }
   r.setRenderTarget(null);
   let peak=0,area=0,mass=0;
   for(let i=0;i<dark.length;i+=4){
    const alpha=255+dark[i]-light[i];
    peak=max(peak,alpha);if(alpha>2)area++;
    mass+=alpha;
   }
   return {peak,area,mass};
  }
  const edge=sky.ridges.ridgeEnd;
  let terrain;
  scene.traverseVisible(obj=>{if(obj.geometry?.ridge)terrain=obj.parent});
  const tiles=()=>new Set(terrain.children.map(m=>m.geometry?.ridge).filter(Boolean));
  let loaded=tiles(),changes=0;
  // After a warp, the distant survey can outlast the ground apron.
  // Late arrivals must start invisible. Then test budget changes in a
  // settled scene, where no visible plots may be swapped at all.
  for(let i=0;window.pendingForest();i++){
   if(i>=300)throw Error('Distant survey did not settle');
   const before=tree.material.uniforms.forestTime.value;
   await wait();time+=1/60;info.reset();draw();
   const next=tiles();
   for(const data of next)if(!loaded.has(data)&&data.plantedAt!==before)
    throw Error('A late tree arrived already visible');
   loaded=next;
  }
  // Rotate the actual batch culler, including both sides of the screen.
  // A tree visible at the edge must already be in the shared draw buffer.
  function sweep(){
   const {camera,closePlants}=world,saved=camera.matrixWorld.clone();
   const point=new T.Vector3(),eye=new T.Vector3().setFromMatrixPosition(saved);
   const clip=new T.Matrix4(),key=(x,z)=>x*65536+z;
   let left=0,right=0;
   try{
    for(let step=0;step<16;step++){
     camera.matrixWorld.makeRotationY(step*PI/8).setPosition(eye);
     camera.matrixWorldInverse.copy(camera.matrixWorld).invert();closePlants();
     clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
     const seen=new Set(),geo=tree.geometry,roots=geo.attributes.stand;
     for(let k=0;k<geo.instanceCount;k++)seen.add(key(roots.getX(k),roots.getZ(k)));
     for(const data of loaded)for(let i=0;i<data.length;i+=8){
      const x=data[i],z=data[i+2];
      point.set(x-offset.x,data[i+1]+data[i+3]*1.49-1.4,z-offset.y);
      const d=point.distanceToSquared(eye);
      if(d<156**2||d>(edge.value-24)**2)continue;
      point.applyMatrix4(clip);
      if(point.z>1||point.z< -1||abs(point.y)>1||abs(point.x)>1||abs(point.x)<.86)continue;
      if(!seen.has(key(x,z)))throw Error('Missing tree during pan '+[step,x,z]);
      if(point.x<0)left++;else right++;
     }
    }
   }finally{
    camera.matrixWorld.copy(saved);camera.matrixWorldInverse.copy(saved).invert();closePlants();
   }
   if(!left||!right)throw Error('No crowns tested along screen edges');
   return {left,right};
  }
  function checkBoundary(roots){
   changes++;
   for(let i=0;i<roots.length;i+=8){
    const dx=roots[i]-offset.x-g.coast.x,dz=roots[i+2]-offset.y+g.coast.s;
    if(hypot(dx,dz)<edge.value)throw Error('Streamed a visible stand');
   }
  }
  function settle(q){
   sky.quality=q;
   const goal=370-q*32;
   for(let n=0;n<70&&edge.value!==goal;n++){
    const before=edge.value;
    time+=.05;info.reset();draw();
    if(abs(edge.value-before)>1.001||abs(edge.value-goal)>=abs(before-goal))
     throw Error('Horizon jumped or stalled '+[before,edge.value,goal]);
    const next=tiles();
    for(const data of loaded)if(!next.has(data))checkBoundary(data);
    for(const data of next)if(!loaded.has(data))checkBoundary(data);
    loaded=next;
   }
   if(edge.value!==goal)throw Error('Horizon did not settle');
  }
  try{
   settle(tier);
   const full=measure(180);
   if(full.peak<254||!full.area||measure(146).area!==full.area)throw Error('Resized inner silhouette');
   let last=0,partialSteps=0;
   for(let d=62;d<=172;d+=2){
    const {peak}=measure(d);
    if(peak<last||peak-last>10)throw Error('Abrupt midrange crown fade at '+d);
    if(peak>5&&peak<250)partialSteps++;
    last=peak;
   }
   if(partialSteps<34||last<254)throw Error('Missing intermediate crown blend');
   // A plot that finishes after the camera has turned must still arrive gently.
   const arrivals=geo.attributes.plantedAt,now=tree.material.uniforms.forestTime.value;
   let previous=0;
   for(let step=0;step<=50;step++){
    arrivals.setX(0,now-step*.05);arrivals.needsUpdate=true;
    const {peak}=measure(180);
    if((!step&&peak)||peak<previous||peak-previous>12)throw Error('Abrupt late tree at step '+step);
    previous=peak;
   }
   if(previous!==full.peak)throw Error('Late tree never reached full coverage');
   arrivals.setX(0,-2);arrivals.needsUpdate=true;
   const poses=Array.from({length:40},(_,i)=>max(180,edge.value-4*i));
   const samples=poses.map(d=>measure(d)),weights=samples.map(m=>m.peak);
   for(const d of [93,130,163,edge.value-66,edge.value-22]){
    const a=measure(d),b=measure(d+.02),c=measure(d);
    if(a.peak!==c.peak||a.mass!==c.mass||abs(a.peak-b.peak)>2||abs(a.mass-b.mass)>full.mass*.005)
     throw Error('Unstable crown during tiny movement at '+d);
   }
   // Peak alpha alone misses a tree growing from a speck to full size.
   const widths=samples.map(m=>round(100*m.area/full.area));
   const cover=samples.map(m=>round(100*m.mass/full.mass));
   // Reproduce the back-to-front order of the live forest batch. The
   // horizon test separately verifies ordering for either arrival order.
   root.setZ(0,offset.y-58);root.setZ(1,offset.y);
   geo.instanceCount=2;
   const overlap=Array.from({length:51},(_,i)=>round(100*measure(111+i).mass/full.mass));
   root.setZ(0,offset.y);root.setZ(1,offset.y-58);
   geo.instanceCount=1;
   if(min(...overlap)<98)throw Error('Tree hidden behind a fading crown '+overlap);
   const partial=samples.findIndex(m=>m.peak>=74);
   if(widths[partial]>=84||widths[partial]<40||cover.some((v,i)=>i&&v-cover[i-1]>12))
    throw Error('Rapid crown growth '+widths+' cover '+cover);
   if(weights[0]||weights.at(-1)!==255||measure(poses.at(-1)).area!==full.area)
    throw Error('Incomplete horizon fade '+weights);
   if(Math.abs(measure(edge.value-42,1).peak-weights[10])<8)throw Error('Synchronous stand');
   for(let i=weights.length-1;i>=0;i--){
    if(measure(poses[i]).peak!==weights[i]||i&&(weights[i]<weights[i-1]||weights[i]-weights[i-1]>19))
     throw Error('Abrupt or directional horizon fade '+weights);
   }
   // Exercise a budget change while holding the camera still. An entire
   // quality tier must never appear or disappear in a single frame.
   const start=edge.value;
   settle(1);settle(tier?0:2);settle(tier);
   if(!changes||edge.value!==start||gl.getError())throw Error('Horizon failed to recover');
   return {tier,start,changes,weights,widths,cover,minimumOverlap:min(...overlap),edges:sweep()};
  }finally{sky.quality=tier;r.setRenderTarget(null);geo.dispose();target.dispose()}
 };
 // Project a patch of receivers through the game's actual visibility shader.
 // Keep this separate from timed frames. The readbacks stall the GPU.
 window.inspectWater=()=>{
  const {id,islands,dockPaths}=region,o=origins[id];
  let springs=0,hills=0,open=0;
  for(const [i,site] of islands.entries()){
   const [x,s]=site,where=id+'/'+i;
   const bed=(u,v)=>localGround(id,u,v);
   const lift=site.lift||0;
   if(g.coast.chart.islands[i].obj.position.y!==lift)throw Error('Island placement '+where);
   if(lift){
    hills++;
    if(dockPaths[i]?.kind==='dock')throw Error('Dry dock '+where);
    for(let j=0;j<24;j++){
     const y=bed(x+7*cos(j*PI/12),s+7*sin(j*PI/12));
     if(y<lift-.31||y>lift+.88)throw Error('Detached rock garden '+where);
    }
    const lamp=region.lamps.indexOf(i);
    if(lamp>=0&&(lightPose(lamp).y<lift+12||lightPose(lamp).y>82))throw Error('Beacon height '+where);
    continue;
   }
   if(site.brook){
    springs++;
    const {reaches}=region.brooks[springs-1];
    for(const p of reaches)for(let j=0;j<=8;j++){
     const u=p.x+j*p.dx/8,v=p.s+j*p.ds/8;
     if(bed(u,v)>-.4||onRoad(id,u,v))throw Error('Blocked brook '+where+' at '+[u,v]);
     if(region.hollows.some(h=>hypot(h.x-u,h.s-v)<17))throw Error('Brook at hideaway '+where);
     const rail=railway.trackside(o.x+u-6,o.s+v-35);
     if(rail&&rail.d<4&&(rail.y<2||rail.tunnel))throw Error('Rail conflict '+where);
    }
   }else open++;
   // Walk flooded grid edges, never jumping a diagonal or a dry sill.
   // A little circular excavation contains fewer than 200 wet vertices.
   const queue=[[round(x/2)*2,round((s-1)/2)*2+1]],seen=new Set();
   let water=0;
   for(let k=0;k<queue.length&&water<1000;k++){
    const [u,v]=queue[k],key=roadKey(u,v);
    if(seen.has(key))continue;
    seen.add(key);
    if(bed(u,v)>=-.08)continue;
    water++;queue.push([u+2,v],[u-2,v],[u,v+2],[u,v-2]);
   }
   if(water<1000)throw Error('Isolated island '+where);
  }
  if(id===6&&dockPaths[0]?.kind!=='bridge')throw Error('Lost flower footbridge');
  return {springs,hills,open};
 };
 window.landSurvey=()=>{
  // Opposite pairs cancel the grade of a long slope. Count sharp dips
  // separately from sustained steep terrain and preserve the peaks.
  const id=region.id;
  function scan(at,x0,x1,s0,s1,stride,ceiling=Infinity){
   let points=0,cuts=0,deep=0,steep=0,worst=0,peak=0;
   for(let s=s0;s<s1;s+=stride)for(let x=x0;x<x1;x+=stride){
    const h=at(x,s);
    if(h<3||h>ceiling)continue;
    const a=at(x+2,s),b=at(x-2,s),c=at(x,s+2),d=at(x,s-2);
    const cut=(a+b+c+d)*.25-h;
    if(!Number.isFinite(cut))throw Error('Invalid ground '+[id,x,s]);
    points++;if(cut>.7)cuts++;if(cut>1.5)deep++;
    if(max(abs(a-h),abs(b-h),abs(c-h),abs(d-h))>1.5)steep++;
    worst=max(cut,worst);peak=max(peak,h);
   }
   return {points,cuts,deep,steep,worst,peak};
  }
  // Measure native relief before engineered cuts. Then check the actual
  // ground under the Marigold pasture and Glass River's north rail approach.
  const terrain=scan((x,s)=>sculptCoast(region,x,s,'watershed'),-542,554,-611,681,10);
  const ground=(x,s)=>localGround(id,x,s);
  const pasture=id===6?scan(ground,80,316,-320,321,4,24):null;
  const north=id===8?scan(ground,-166,166,601,739,2):null;
  return {terrain,pasture,north};
 };
 // Render the actual flower vertices with a diagnostic petal colour.
 // Wind and time stay fixed while the sun crosses the sky.
 window.checkSunflowers=()=>{
  const T=window.THREE,patch=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.1,8);
  const sample=scene.getObjectByName('Garden florets').material;
  const geo=branchForm(T,11),sun=new T.Vector4(),target=new T.WebGLRenderTarget(192,192);
  const uniforms={...sample.uniforms,skySun:{value:sun},forestGrid:{value:new T.Vector3()}};
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader:sample.vertexShader,
   fragmentShader:'varying vec4 leafUV;void main(){if(leafUV.z!=3.)discard;gl_FragColor=vec4(1.);}'});
  for(const [name,values] of Object.entries({root:[0,0,0,0],dimensions:[1,1,5,11.6],tone:[1,1,1,1]}))
   geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(values),4));
  geo.instanceCount=1;
  const flower=new T.Mesh(geo,mat);
  flower.frustumCulled=false;patch.add(flower);patch.background=new T.Color(0);
  lens.position.z=3;
  function centre(x,day){
   sun.set(x,.32,0,day);
   const bytes=new Uint8Array(192*192*4);
   info.reset();r.setRenderTarget(target);r.render(patch,lens);
   r.readRenderTargetPixels(target,0,0,192,192,bytes);
   let total=0,n=0;
   for(let i=0;i<bytes.length;i+=4)if(bytes[i]){total+=(i/4)%192;n++}
   if(n<32)throw Error('Missing petals');
   return total/n;
  }
  try{
   const east=centre(.94,1),west=centre(-.94,1),rest=centre(.94,0);
   if(east<rest+4||west>rest-4||rest!==centre(-.94,0))throw Error('Flower orientation '+[east,rest,west]);
   return {east,rest,west};
  }finally{r.setRenderTarget(null);target.dispose();mat.dispose();geo.dispose()}
 };
 window.shallowBank=()=>{
  for(let s=240;s<1150;s+=4)for(let x=110;x<830;x+=4){
   const h=localGround(0,x,s);
   if(h>=-.07||h<-.63)continue;
   const a=localGround(0,x-9,s),b=localGround(0,x+9,s);
   if(min(a,b)>.11&&max(a,b)<1.85&&localGround(0,x,s+7)<2)return [x,s];
  }
  throw Error('No shallow bank found');
 };
 // Measure real riverbank geometry without the sky, nearby trees or the
 // 3D leaf batches masking a missing distant crown. Keep its size in pixels
 // constant so the silhouette can be compared through both old cutoffs.
 window.checkElders=()=>{
  const T=window.THREE,id=region.id,plots=[],patch=new T.Scene();
  scene.traverse(o=>{if(o.userData.river)plots.push(o)});
  const size=112,target=new T.WebGLRenderTarget(size,size),pixels=new Uint8Array(size*size*4);
  patch.background=new T.Color(0);
  const results=[];
  try{
   for(const p of g.bay.byId.horizon.points){
    const plot=plots.find(o=>hypot(o.position.x-p.x,o.position.z+p.s)<.01);
    const sign=p.index%2?-1:1,{x,bank,z}=riverBank(p,id,sign),H=elderHeight(id,p.index);
    const eye=new T.OrthographicCamera(-.82*H,.82*H,.47*H,-.47*H,.1,400);
    const centre=new T.Vector3(x-sign*.18*H,bank+.89*H,z);
    function count(material,d,above=false){
     const source=plot.children.find(m=>m.material===material);
     const sample=new T.Mesh(source.geometry,material);
     patch.add(sample);
     eye.position.copy(centre);
     if(above)eye.position.y+=d;
     else eye.position.z+=d;
     eye.lookAt(centre);
     info.reset();r.setRenderTarget(target);r.render(patch,eye);
     r.readRenderTargetPixels(target,0,0,size,size,pixels);
     patch.remove(sample);
     let n=0;
     for(let j=0;j<pixels.length;j+=4)if(pixels[j]+pixels[j+1]+pixels[j+2]>48)n++;
     return n;
    }
    const wood=count(sky.rock,230),over=count(sky.foliage,220,true);
    const canopy=[151,174,199,208,230].map(d=>count(sky.foliage,d));
    if(wood<30||min(...canopy)<max(wood,500)||min(...canopy)<.76*max(...canopy)||over<600)
     throw Error('Exposed elder '+[id,p.index]+' branches '+wood+' crown '+canopy+' overhead '+over);
    results.push(min(...canopy));
   }
   // Include the actual parent visibility switch. The isolated material
   // measurements above cannot detect a bare elder at its plot boundary.
   const stand=new T.Group(),source=plots[0];
   stand.userData.river=true;
   for(const mat of [sky.rock,sky.foliage]){
    const m=source.children.find(child=>child.material===mat);
    stand.add(new T.Mesh(m.geometry,mat));
   }
   const family={gardens:[stand],towns:[],isles:[],crossings:[],retreats:[],falls:[]};
   for(const d of [287,285.99,268,259,250,232,226,259,285.99,286.01]){
    visibleCoast(family,{x:0,s:d});
    if(stand.visible!==(d<286))throw Error('Early landmark cull');
    if(!stand.visible)continue;
    for(const m of stand.children){
     m.onBeforeRender();
     const weight=m.material.uniforms.canopyWeight.value;
     m.onAfterRender();
     if(abs(weight-ramp(286,232,d))>1e-6||U.canopyWeight.value!==1)
      throw Error('Mismatched elder at '+d+' with '+weight);
    }
   }
   if(results.length!==3||gl.getError())throw Error('Riverbank render failed in '+id);
   if(!id){
    // Look back from the Whalesong rail approach. Isolate the upper
    // branches above Shellsong's stone ribs and sample through its last LOD.
    const a=region.hollows[0];
    let patchwork;
    scene.traverse(o=>{
     if(o.position.x===a.x&&o.position.z===-a.s&&o.children.some(m=>m.material===sky.foliage))patchwork=o;
    });
    if(!patchwork)throw Error('Missing Shellsong');
    const eye=new T.OrthographicCamera(-24,24,10,-10,.1,300);
    const measure=d=>{
     const tree=patchwork.children.find(o=>o.material===sky.foliage);
     const sample=new T.Mesh(tree.geometry,tree.material);
     sample.rotation.y=-a.angle;patch.add(sample);
     eye.position.set(.6*d,20,-.8*d);eye.lookAt(0,20,0);
     info.reset();r.setRenderTarget(target);r.render(patch,eye);
     r.readRenderTargetPixels(target,0,0,size,size,pixels);patch.remove(sample);
     let lit=0;
     for(let j=0;j<pixels.length;j+=4)if(pixels[j]+pixels[j+1]+pixels[j+2]>210)lit++;
     return lit;
    };
    const shell=[146,162,184,210,231].map(measure);
    if(min(...shell)<max(180,.65*max(...shell)))throw Error('Bare Shellsong branches '+shell);
    results.push(min(...shell));
   }
   return results;
  }finally{r.setRenderTarget(null);target.dispose()}
 };
 window.checkMeridians=async()=>{
  const id=region.id;
  if(!gazette[id].some(o=>o[1]==='orbit'))return;
  const night=g.N;
  for(let i=0;i<120;i++){
   const view=pose(-27,15,.01,-.36,10,'orrery');
   if(view.gl)throw Error('WebGL at compass '+view.gl);
   if(!view.streaming&&scene.getObjectByName('Compass meridian'))break;
   await new Promise(requestAnimationFrame);
  }
  g.N=night;
  const bands=[];
  scene.traverse(o=>{
   if(o.name!=='Compass meridian')return;
   const {position:p,masonry:m,bevel:uv}=o.geometry.attributes;
   if(o.material!==sky.rock||!m||!uv)throw Error('Unpainted compass');
   let lo=Infinity,hi=0,glaze=0,metal=0;
   for(let i=0;i<p.count;i++){
    const radius=hypot(p.getX(i),p.getY(i),p.getZ(i));
    lo=min(lo,radius);hi=max(hi,radius);
    const k=m.getX(i);
    if(k===84)metal++;
    else if(k===75||k===76)glaze++;
    else throw Error('Unexpected compass finish '+k);
   }
   if(!glaze||!metal||!(hi<o.position.y-3.16))throw Error('Compass strikes base or lost finish '+hi);
   bands.push([lo,hi]);
  });
  bands.sort((a,b)=>a[0]-b[0]);
  if(bands.length!==4||bands.some(([r],i)=>i&&r<=bands[i-1][1]))
   throw Error('Missing or intersecting compass rings '+JSON.stringify(bands));
  const group=scene.getObjectByName('Compass meridian').parent,finishes=new Set();
  for(const m of group.children){
   if(m.name==='Compass meridian'||(m.material!==sky.rock&&m.material!==sky.bright))continue;
   const layer=m.geometry.attributes.masonry;
   if(!layer)throw Error('Missing dial or lantern finish');
   for(let i=0;i<layer.count;i++)finishes.add(layer.getX(i));
  }
  if(finishes.has(0)||![38,86,87,89,90].every(k=>finishes.has(k)))
   throw Error('Unpainted plinth or waylight '+[...finishes]);
  return bands.length;
 };
 window.checkCapital=()=>{
  const [X,S]=wonderSurvey[0][0],{lane,cross,market,street}=crownPlan;
  const lots=crownLots(),dir=streetDirectory(waters[0]),chart=flightChart(0);
  if(lots.length!==64||!chart.done.has('monument0'))throw Error('Missing capital');
  const blocked=[];
  function sweep(x,s,y,dx,ds,label){
   const hit={t:2};
   airContact(chart.cells,x,s,y,dx,ds,0,hit);
   if(hit.t<=1)blocked.push(label+' '+hit.kind);
  }
  for(const l of lots){
   const a=g.bay.byId['crownDoor'+l.index],{x,s,y,heading}=a.entry;
   const {p,A}=a.shop,dx=p.x-x,ds=p.s-s;
   if(a.name!==l.name||abs(p.x-X-l.x)+abs(p.s-S+l.z)>.001||
      abs(dx*cos(heading)-ds*sin(heading))>.001||dx*sin(heading)+ds*cos(heading)<A+2)
    throw Error('Misaligned shop '+l.name);
   sweep(x,s,y,dx,ds,l.name);
   sweep(p.x,p.s,y,-dx,-ds,l.name+' exit');
  }
  if(blocked.length)throw Error('Obstructions '+blocked.join(', '));
  const court=scene.children.find(o=>o.isGroup&&o.position.x===X&&o.position.z===-S&&o.position.y===crownBase);
  // Measure actual geometry including awnings and signs omitted from collision.
  let inside=0,outside=Infinity;
  for(const m of court.children){
   if(!m.userData.noMirror&&!m.userData.letters&&m.material!==sky.shop)continue;
   const p=m.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);
    if(y<1.6||y>6.25||z<9||z>79)continue;
    if(x<lane)inside=max(inside,x);else outside=min(outside,x);
   }
  }
  if(!(inside>23&&inside<lane-2.65&&outside>lane+2.65&&outside<36))
   throw Error('Pinched shopping street '+[inside,outside]);
  for(const d of [-1,1]){
   // Walk the lower shopfronts both ways, then sample the stair collision
   // surface and the clear headroom above it between the handrails.
   const x=X+12.05*d;
   sweep(x,S-8,crownBase+2.8,0,-28,'Shop walk');
   sweep(x,S-36,crownBase+2.8,0,28,'Shop walk return');
   for(let z=9;z<35;z+=.3){
    if(abs(localGround(0,x,S-z)-crownBase-1.34)>.13)throw Error('Uneven walk '+z);
    const hit={t:2},u=X+9.36*d,y=castleHill(8,z);
    airContact(chart.cells,u,S-z,y+1.6,0,0,-2.7,hit);
    if(!(hit.t<=1&&hit.t>.2))throw Error('Missing stair or blocked landing '+[d,z,hit.t]);
   }
   for(const z of [14,29,49,70])if(streetBelow(dir,X+d*lane,S-z,20)?.name!==street(d))throw Error('Missing '+street(d));
  }
  for(const offset of [-2.5,0,2.5]){
   for(const d of [-1,1])sweep(X+d*lane+offset,S-8,crownBase+4,0,-78,street(d));
   sweep(X+market+offset,S-8,crownBase+4,0,-78,'Apricot Lane');
   sweep(X-76,S-cross+offset,crownBase+5.5,152,0,'Lantern Walk');
   sweep(X-84,S-84+offset,crownBase+4,168,0,'Station Parade');
   sweep(X-73,S-crownPlan.palace+offset,crownBase+12,146,0,'Palace Walk');
  }
  if(blocked.length)throw Error('Blocked lanes '+blocked.join(', '));
  return {shops:lots.length,inside,outside,clear:outside-inside};
 };
 window.checkArcade=()=>{
  const [x,s]=wonderSurvey[0][0];
  const court=scene.children.find(o=>o.isGroup&&o.position.x===x&&o.position.z===-s&&o.position.y===crownBase);
  const stone=court?.children.find(o=>o.material===sky.rock&&o.userData.noMirror);
  if(!stone)throw Error('Missing Apricot Arcade');
  const {position:p,masonry:m,bevel:b}=stone.geometry.attributes,ages=new Set();
  let roofs=0,hems=0,flags=0,fruit=0;
  for(let i=0;i<p.count;i++){
   const kind=m.getX(i);
   if(kind<96)continue;
   const x=p.getX(i)-crownPlan.market,z=p.getZ(i);
   if(z<8||z>80||x< -10||x>8)continue;
   if(kind===97)flags++;
   if(kind===99)fruit++;
   if((kind===96||kind===98)&&p.getY(i)<7){
    if(x>7.5||abs(x)<3.65)throw Error('Stall across the lane or shop front');
    if(kind===96)roofs++;else hems++;
    ages.add(b.array[i*4+2]);
   }
  }
  if(roofs!==12*8*3*6||hems!==12*8*4*6||flags!==6*7*3||!fruit||ages.size<12)
   throw Error('Missing market finishes '+[roofs,hems,flags,fruit,ages.size]);
  const {width,height,depth,data}=sky.rock.uniforms.paintBook.value.image;
  if(width<256||depth<29)throw Error('Missing weather plate');
  let dark=255,light=0,rain=0,cracks=0;
  for(let i=width*height*4*28;i<width*height*4*29;i+=4){
   dark=min(dark,data[i]);light=max(light,data[i]);rain=max(rain,data[i+1]);cracks=max(cracks,data[i+2]);
  }
  if(light-dark<35||rain<128||cracks<64)throw Error('Empty wear channel '+[light-dark,rain,cracks]);
  return {roofs,hems,flags,fruit,ages:ages.size,width};
 };
 window.checkCourt=()=>{
  const [x,s]=wonderSurvey[0][0];
  const court=scene.children.find(o=>o.isGroup&&o.position.x===x&&o.position.z===-s&&o.position.y===crownBase);
  const stone=court?.children.find(o=>o.material===sky.rock&&o.userData.noMirror);
  const glass=court?.children.find(o=>o.material===sky.bright&&o.userData.noMirror);
  if(!stone||!glass)throw Error('Missing Suncrown geometry');
  const beds=new Set(),ledges=[35.8,51.91,54.07],closed=new Set();
  let boards=0,panes=0;
  for(const obj of [stone,glass]){
   const {position:p,masonry:m}=obj.geometry.attributes;
   for(let i=0;i<p.count;i++){
    const kind=m.getX(i),x=abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);
    if(kind===94)boards++;
    if(kind===95){
     panes++;
     if(x<9&&y<20&&abs(z)<4.4)throw Error('Glass piercing gate');
     if(x<16.2&&z>-68.08&&z< -33.92&&y>33&&y<55)throw Error('Glass piercing keep');
    }
    if(kind===90&&i%3===0&&abs(x-16.2)<.001&&abs(abs(z+51)-17.08)<.001){
     for(const bottom of ledges)if([i,i+1,i+2].every(k=>abs(p.getY(k)-bottom)<.001))closed.add(bottom);
    }
    if(kind===38&&abs(y-10.28)<.001&&x>11&&x<23&&z< -6&&z> -31){
     if(hypot(x-15.33,z)<6.52*1.16||hypot(x-16.96,z+35.88)<5.52*1.16)throw Error('Planter in tower');
     if(abs(x-17)<.01&&(abs(z+12.8)<.01||abs(z+24.25)<.01))beds.add(p.getX(i)+','+z);
    }
   }
  }
  if(boards!==18*30||panes<300||beds.size!==4)throw Error('Court joinery '+[boards,panes,beds.size]);
  if(closed.size!==ledges.length)throw Error('Missing underside below the noon bell');
  return {boards,panes,beds:beds.size,ledges:closed.size};
 };
 // Compare the same cobbles in sun and shade as the glider pulls back.
 // Read visibility through the game's shader, before haze or exposure.
 window.checkSky=()=>{
  const e=g.coast,points=g.bay.byId.heights.points;
  const hits=[];
  for(const p of points){
   pose(p.s-7,p.y,0,0,p.x,'shore');
   const gardens=flightChart(region.id).cells.gardens;
   const c=cos(p.angle),n=sin(p.angle);
   function sweep(x,y,z,dx,dy,dz,blocked){
    const hit={t:2};
    gardenContact(gardens,p.x+c*x-n*z,p.s-n*x-c*z,p.y+y,c*dx-n*dz,-n*dx-c*dz,dy,hit,.1);
    if((hit.t<=1)!==blocked)throw Error('Island '+p.index+' '+[x,y,z,dx,dy,dz,hit.t]);
    return hit;
   }
   const down=sweep(0,1,0,0,-20,0,true);
   const up=sweep(0,-19,0,0,19,0,true);
   if(down.y<.9||up.y>=0)throw Error('Bad support normals');
   for(const d of [-1,1]){
    sweep(0,-5,8*d,0,0,-16*d,true);
    sweep(0,0,8*d,0,0,-16*d,false);
    sweep(0,-21,11*d,0,0,-22*d,false);
   }
   const glider={x:p.x,s:p.s,chart:e.chart};
   const y=clearPassage(glider,{x:p.x,s:p.s,y:p.y},p.y-16,true);
   if(y<p.y-3.53||y>p.y-3.1||!glider.blocked)throw Error('Unprotected island '+y+' '+p.y);
   const pilot={x:p.x,s:p.s,y:y+.2,chart:e.chart};
   const arm=clearChase(pilot,{sine:n,c},2,-.85,.16,gardens);
   if(arm.D>=1||arm.D<=.15)throw Error('Camera entered floating island');
   sweep(0,pilot.y-p.y,0,0,arm.D*(sin(arm.dip)+.16*cos(arm.dip)),arm.D*(cos(arm.dip)-.16*sin(arm.dip)),true);
   hits.push(gardens[p.index].shelves.length);
  }
  return hits;
 };
 window.checkChase=()=>{
  // Walk the full sightline, including a ridge between two clear endpoints.
  let checks=0;
  function check(floorAt,y,dip,offset=.17){
   const e={x:0,s:0,y,chart:{floorAt}},frame={sine:0,c:1};
   const view=clearChase(e,frame,1.6,dip,offset);
   if(!Number.isFinite(view.dip)||!(view.D>0&&view.D<=1.6))throw Error('Lost chase framing');
   const run=view.D*(cos(view.dip)-offset*sin(view.dip));
   const rise=view.D*(sin(view.dip)+offset*cos(view.dip));
   for(let j=1;j<=100;j++){
    const t=j/100;
    if(y+rise*t<=floorAt(0,-run*t))throw Error('Clipped at '+[dip,y,j,view.dip,run,rise]);
   }
   checks++;
   return view;
  }
  for(const slope of [.3,1,3,9])for(const y of [.055,.31,.78,1.33])for(const pitch of [-1,-.4,.17,.56,1.1]){
   check((x,s)=>-s*slope,y,pitch);
   check((x,s)=>max(0,slope*(.32-abs(.61+s))),y,pitch);
  }
  if(check(()=>0,4,-.61).dip!==-.61)throw Error('Camera pushed in open sky');
  if(check(()=>0,.49,-.96).dip!==-.96)throw Error('Lost upward view above water');
  // Both endpoints and every point on the sightline clear these banks.
  // The old near plane still cut a diagonal hole across the viewport.
  for(const side of [-1,1])for(const aspect of [.6,1.8,3.2]){
   const pilot={x:0,s:0,y:.2,chart:{floorAt:x=>max(0,side*x*3)}};
   const near=chaseClip(pilot,{sine:0,c:1},1.5,.2,0,.4,aspect);
   if(!(near>0&&.2-1.2*near/sqrt(3)>near*aspect*3/sqrt(3)))throw Error('Bank in near plane '+[near,side,aspect]);
   checks++;
  }
  const e=g.coast;
  for(let k=0;k<32;k++){
   const a=k*TAU/32,c=cos(a),n=sin(a);
   const floor=(x,s)=>e.chart.floorAt(e.x+n*s,e.s+c*s,true,true,false,e.y);
   check(floor,floor(0,0)+.13,-.66);
  }
  // Cross actual banks at grazing angles and at full zoom-out. Sample
  // the interior too, independently of the renderer's corner probes.
  const height=(x,s)=>max(0,localGround(region.id,x,s));
  let crossed=0,best=0;
  window.bankPose=null;
  for(let j=0;j<144;j++){
   const x=e.x+17*sin(j*.73),s=e.s+28*cos(j*1.26),y=height(x,s)+.11;
   if(y<.5)continue;
   const heading=j*2.4,n=sin(heading),c=cos(heading),frame={sine:n,c};
   const pilot={x,s,y,chart:{floorAt:height}},pitch=j%3===0?-.44:j%3===1?.34:.89;
   const {D,dip}=clearChase(pilot,frame,j%2?1.54:3.44,pitch,.18);
   const C=cos(dip),S=sin(dip),boom=D*(C-.18*S),eye=y+D*(S+.18*C);
   const near=chaseClip(pilot,frame,boom,eye,dip,.41,w/h);
   function coverage(z){
    let nHit=0;
    for(let j=0;j<=6;j++)for(let i=-6;i<=6;i++){
     const up=z*(.82-j/3)/sqrt(3),right=z*i/6*w/h/sqrt(3);
     const ahead=z*C+up*S-boom;
     if(eye+up*C-z*S<=height(x+n*ahead+c*right,s+c*ahead-n*right))nHit++;
    }
    return nHit;
   }
   if(coverage(near))throw Error('Terrain inside projection '+[x,s,y,heading,dip,near,eye]);
   const clipped=coverage(.73*D);
   if(clipped)crossed++;
   const score=clipped*hypot(height(x+.5,s)-height(x-.5,s),height(x,s+.5)-height(x,s-.5));
   if(score>best&&j%2&&pitch>0){best=score;window.bankPose=[s,y,.16-pitch,heading,x,'shore']}
   checks++;
  }
  return {checks,crossed};
 };
 window.bankShots=()=>{
  const result=checkChase(),p=g.bay.byId.heights.points[0];
  const shots=[['garden',p.s-21*cos(p.angle),p.y+3,-.17,p.angle,p.x-21*sin(p.angle),'shore']];
  if(window.bankPose)shots.push(['bankClip',...window.bankPose]);
  const t=region.towns.find(o=>o.ground&&o.lots.some(l=>l.y>1));
  if(t){
   const l=t.lots.find(l=>l.y>1),a=townWorld(t,0,l.z+9),b=townWorld(t,l.x,l.z);
   shots.push(['stairs',a.s,t.ground+3.1,.08,atan2(b.x-a.x,b.s-a.s),a.x,'shore']);
  }
  const mills=[];
  scene.traverse(o=>{if(o.userData.mill)mills.push(o)});
  for(const [i,o] of mills.entries()){
   const a=o.rotation.y+.24;
   shots.push(['mill'+i,-o.position.z-17*cos(a),o.position.y+6.8,.08,-a,o.position.x+17*sin(a),'shore']);
  }
  return {result,shots};
 };
 window.checkWear=()=>{
  const id=region.id;
  const seen=new Set(),walls=new Set(),roofs=new Set();
  let bytes=0;
  scene.traverse(o=>{
   const a=o.geometry?.attributes.site;
   if(!a||seen.has(a))return;
   seen.add(a);
   if(!(a.array instanceof Uint8Array)||a.itemSize!==2||a.count!==o.geometry.attributes.position.count)
    throw Error('Invalid surface exposure attribute');
   bytes+=a.array.byteLength;
   const keys=o.material===sky.shop?roofs:walls;
   for(let i=0;i<a.count;i+=3){
    const key=a.getX(i);
    if(key!==a.getX(i+1)||key!==a.getX(i+2)||key>159||key&&!(key%32))
     throw Error('Mixed weather keys on a triangle');
    if(key)keys.add(key);
   }
  });
  const shared=[...roofs].filter(key=>walls.has(key));
  if(shared.length<10)throw Error('Missing roof or wall age variation '+shared);
  for(const [index,t] of region.towns.entries()){
   const expected=[t.ground?0:2,0,4,1,3,1,0,0,t.ground?1:2,4][id];
   for(let lot=0;lot<t.lots.length;lot++){
    const key=siteWear(id,addressSeed(id,832746+id*425+index*4359,lot),!t.ground);
    if(floor(key/32)!==expected||!shared.includes(key))throw Error('Incorrect local wear in '+t.name+' lot '+lot);
   }
  }
  return {bytes,shared:shared.length,climates:[...new Set(shared.map(key=>floor(key/32)))]};
 };
 window.checkTreeBeds=()=>{
  const id=region.id,point=new THREE.Vector3();
  let town=0,verge=0,planters=0;
  function check(group,x,y,z){
   point.set(x,y,z).applyMatrix4(group.matrixWorld);
   const s=-point.z,p=surveyPosition({x:point.x,s},id),track=railway.trackside(p.x,p.s);
   const gap=point.y-localGround(id,point.x,s);
   if(gap>.01||track?.d<6.2)throw Error('Unsupported tree or rail conflict '+[id,point.x,s,gap,track?.d]);
  }
  scene.traverse(node=>{
   const stems=node.geometry?.stems,group=node.parent;
   if(!stems||node.geometry.streamedPlot)return;
   const at=group.position;
   const village=region.towns.find(t=>hypot(t.x-at.x,t.s+at.z)<.01);
   if(!village&&!postRoads[id].lots.some(([x,s])=>hypot(x-at.x,s+at.z)<.01))return;
   node.updateWorldMatrix(true,false);
   for(let i=0;i<stems.length;i+=8){
    const x=stems[i],z=stems[i+2];
    if(stems[i+7]<.01)continue; // secondary leader atop a pine
    // Lagoon towns only have stone tubs raised above the pier.
    if(village&&abs(z)===25&&(abs(x)===18||abs(abs(x)-23.57)<.001)){
     const rim=village.ground?village.ground+.37:1.29;
     if(stems[i+1]>rim||stems[i+1]<rim-.6)throw Error('Detached planter tree in '+village.name);
     planters++;continue;
    }
    check(node,x,stems[i+1],z);
    if(village)town++;else verge++;
   }
  });
  if(!town&&!planters)throw Error('Missing town tree sample in zone '+id);
  return {town,verge,planters};
 };
 window.checkWhalesong=()=>{
  const phase=g.bay.phase,night=g.N;
  try{
   const phases=[0,15.75,175,180,282,359.9,40.25];
   for(const ph of phases){
    g.bay.phase=ph;time+=.2;
    pose(7,44,.12,0,0,ph===180?'bell':'day');
    const now=daylightMinute(ph)+(ph*4)%1;
    for(const [hand,period] of [['minute',60],['hour',720]]){
     const m=scene.getObjectByName('Suncrown '+hand);
     if(!m||!(abs(1-cos(m.rotation.z+TAU*now/period))<1e-9))
      throw Error('Suncrown '+hand+' out of time at '+ph);
    }
   }
   const court=scene.getObjectByName('Suncrown hour').parent;
   const [cx,cs]=wonderSurvey[0][0];
   const row=court.userData.orchard.filter(([x])=>abs(x)>93);
   for(const [x,y,z,h] of row){
    const site=surveyPosition({x:cx+x,s:cs-z},0);
    const track=railway.trackside(site.x,site.s);
    if(track&&(track.tunnel||track.d<6.2+.15*h))throw Error('Tree on Suncrown line '+[x,z,track.d]);
    for(let j=0;j<5;j++){
     const a=j*2.4+x+z;
     const soil=localGround(0,cx+x+cos(a)*h*.108,cs-z-sin(a)*h*.108);
     if(crownBase+y-.06>soil+.01)throw Error('Suspended orchard root '+[x,z,j]);
    }
   }
   if(row.filter(([x])=>x>0).length<12)throw Error('Lost the eastern grove');
   const trees=court.children.find(o=>o.geometry?.stems)?.geometry;
   let standards=0;
   for(let i=0;i<trees.stems.length;i+=8){
    const [x,y,z,,top]=trees.stems.subarray(i,i+8);
    if(top-y<8.8||crownPlan.rows.some(row=>abs(z-row)<4))
     throw Error('Tree in front of a sign '+[x,y,z,top]);
    if(abs(x-61)<11&&abs(z-46)<7)throw Error('Tree in a mooring tower');
    standards++;
   }
   if(standards<25)throw Error('Missing avenue trees');
   const p=riverTower(g.bay.byId.horizon.points[2],0),o=origins[0];
   let setback=Infinity,crossing=Infinity;
   for(const road of postRoads[0].paths)for(const [x,s,y,w] of road){
    const distance=hypot(p.x-x,p.s-s);
    if(distance>35)continue;
    setback=min(setback,distance-w);
    const rail=railway.trackside(x+o.x-6,s+o.s-35);
    if(rail?.d<w)crossing=min(crossing,rail.y-y);
   }
   if(!(setback>8&&setback<10&&crossing>6&&crossing<8))
    throw Error('Lantern quay or viaduct clearance '+[setback,crossing]);
   return {standards,orchard:row.length,phases:phases.length,setback,crossing};
  }finally{g.bay.phase=phase;g.N=night}
 };
 window.royalShade=()=>{
  const T=window.THREE,[X,S]=wonderSurvey[0][0],width=64,height=96;
  const ground=[],uv=[],quad=new T.BufferGeometry(),stage=new T.Scene(),lens=new T.Camera();
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
   const x=(i+.5)*12/width-6,z=10+(j+.5)*56/height;
   ground.push(X+x,castleHill(x,z)+.32,z-S);
   uv.push((i+.5)*2/width-1,(j+.5)*2/height-1);
  }
  quad.setAttribute('position',new T.Float32BufferAttribute(ground,3));
  quad.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mat=new T.ShaderMaterial({uniforms:U,
   vertexShader:'varying vec3 wp;void main(){wp=position;gl_Position=vec4(uv,0.,1.);gl_PointSize=1.;}',
   fragmentShader:sky.common+'\nvarying vec3 wp;void main(){gl_FragColor=vec4(vec3(occlusion(wp)),1.);}'});
  const points=new T.Points(quad,mat);points.frustumCulled=false;stage.add(points);
  const output=new T.WebGLRenderTarget(width,height),bytes=new Uint8Array(width*height*4);
  const result=[];
  let reference;
  try{
   for(const d of [42,70,105,145,162]){
    time+=1;pose(-d,9,-.07,-.16,0,'royal');
    info.reset();r.setRenderTarget(output);r.render(stage,lens);
    r.readRenderTargetPixels(output,0,0,width,height,bytes);r.setRenderTarget(null);
    reference??=bytes.slice();
    let shade=0,error=0;
    for(let i=0;i<bytes.length;i+=4){shade+=bytes[i];error+=abs(bytes[i]-reference[i])}
    const scale=1/(255*width*height);
    result.push([d,+(shade*scale).toFixed(3),+(error*scale).toFixed(3)]);
   }
   if(U.wideMix){
    // Move one street block. The wide update runs between fine updates,
    // and must hold the old projection until the new one has faded in.
    const old=U.wideMap.value,vp=U.wideVP.value.clone();
    time+=.37;pose(-140,9,-.07,-.16,0,'royal');
    pose(-140,9,-.07,-.16,0,'royal');
    if(U.wideMix.value!==0||U.oldWideMap.value!==old||U.wideMap.value===old||
       !U.oldWideVP.value.equals(vp)||U.wideVP.value.equals(vp))throw Error('Lost wide shadow registration');
    for(let i=0;i<6;i++){
     const prev=U.wideMix.value;
     time+=.032;pose(-140,9,-.07,-.16,0,'royal');
     if(U.wideMix.value<=prev||U.wideMix.value-prev>.3)throw Error('Wide shadows jumped');
    }
    if(U.wideMix.value!==1)throw Error('Wide shadow blend did not finish');
    time-=.56;pose(-140,9,-.07,-.16,0,'royal');
    if(U.wideMix.value!==1)throw Error('Stale wide shadows on rewind');
   }
   if(!window.baseline){
    // Sample the plaster just outside the south gable of the Royal Road bakery.
    // With just the raised ribs casting, a picket of sunlit stripes appears.
    const lot=crownLots().find(l=>l.street==='Royal Road'&&l.x>0&&l.z===crownPlan.rows[2]);
    const wall=quad.getAttribute('position');
    for(let j=0;j<height;j++)for(let i=0;i<width;i++)
     wall.setXYZ(j*width+i,X+lot.x+9*((i+.5)/width-.5),crownBase+12.1+j/height,
      lot.z+lot.depth*.5+.035-S);
    wall.needsUpdate=true;
    time+=1;pose(-54.4,13.83,-.08,-.35,19.8,'royal');
    r.setRenderTarget(output);r.render(stage,lens);
    r.readRenderTargetPixels(output,0,0,width,height,bytes);
    for(let i=0;i<bytes.length;i+=4)
     if(bytes[i]<230*U.shadowFade.value)throw Error('Sun leaks through the shop roof');
   }
   if(gl.getError())throw Error('Street shadow probe failed');
   return result;
  }finally{r.setRenderTarget(null);mat.dispose();quad.dispose();output.dispose()}
 };
 window.checkShadowEase=()=>{
  const T=window.THREE,e=g.coast,output=new T.WebGLRenderTarget(96,96);
  const origin=new T.Vector3(e.x,e.y,-e.s),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const check=new T.Scene(),quad=new T.PlaneGeometry(2,2);
  // Measure the fine map within its full-strength footprint. The wider
  // map has an independent refresh clock and is exercised on Royal Road.
  const mat=new T.ShaderMaterial({uniforms:{...U,basePoint:{value:origin}},
   vertexShader:'varying vec2 st;void main(){st=position.xy;gl_Position=vec4(st,0.,1.);}',
   fragmentShader:sky.common+'\nuniform vec3 basePoint;varying vec2 st;void main(){float v=occlusion(basePoint+vec3(st.x,0.,st.y)*20.);gl_FragColor=vec4(vec3(v),1.);}'});
  check.add(new T.Mesh(quad,mat));
  function sample(){
   const bytes=new Uint8Array(96*96*4);
   info.reset();r.setRenderTarget(output);r.render(check,lens);r.readRenderTargetPixels(output,0,0,96,96,bytes);r.setRenderTarget(null);
   return bytes;
  }
  function advance(dt){info.reset();time+=dt;draw()}
  try{
   advance(.32);
   if(U.shadowMix.value!==1)throw Error('Stale shadows on a cut');
   const before=sample(),vp=U.shadowVP.value.clone(),old=U.shadowMap0.value;
   const phase=g.bay.phase;
   e.x+=6;g.bay.phase+=.43;advance(.18);
   if(U.shadowMix.value!==0||U.shadowMap1.value!==old||!U.previousSun.value.equals(vp)||
      U.shadowMap0.value===old||vp.equals(U.shadowVP.value))throw Error('Shadow registration failed');
   const duration=(.095+.038*sky.quality)*.83;
   const rows=[sample()],weights=[0];
   for(let i=1;i<=5;i++){
    advance(duration*.202);rows.push(sample());weights.push(U.shadowMix.value);
    if(weights[i]<=weights[i-1])throw Error('Nonmonotone penumbra '+weights);
   }
   if(weights[5]!==1)throw Error('Blend did not finish');
   let changed=0,worst=0;
   for(let i=0;i<before.length;i+=4){
    if(Math.abs(before[i]-rows[5][i])>10)changed++;
    for(let j=0;j<5;j++)worst=Math.max(worst,Math.abs(rows[j][i]-mix(before[i],rows[5][i],weights[j])));
   }
   if(worst>2||!changed||gl.getError())throw Error('Shadow samples '+[changed,worst]);
   e.x-=6;g.bay.phase=phase;advance(-.25);
   if(U.shadowMix.value!==1)throw Error('Stale shadows on rewind');
   return {changed,worst,weights:weights.map(x=>+x.toFixed(3))};
  }finally{r.setRenderTarget(null);output.dispose();quad.dispose();mat.dispose()}
 };
 // The tips and supporting sprays fade in place. Measure spread and
 // opacity independently, in both directions, using the real vertices.
 window.checkSprayFade=()=>{
  const T=window.THREE,patch=new T.Scene(),view=new T.OrthographicCamera(-3,3,3,-3,.1,20);
  const source=scene.getObjectByName('Garden bough').material;
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:source.uniforms,vertexShader:source.vertexShader,
   fragmentShader:'varying float opacity;void main(){gl_FragColor=vec4(vec3(opacity),1.);}'});
  const target=new T.WebGLRenderTarget(128,128),pixels=new Uint8Array(128*128*4),results={};
  for(const layer of ['tips','needles','shoots','sprays','brush','fans']){
   if(scene.getObjectByName('Garden '+layer).material.depthWrite||sky.foliage.depthWrite)
    throw Error('Faint paint blocks the tree behind it in '+layer);
  }
  view.position.set(3,2,5);view.lookAt(0,0,0);patch.background=new T.Color(0);
  try{
   for(const type of [1,3,9,12,13,14]){
    const geo=branchForm(T,type),kind=type===3||type===14?3:1;
    for(const [key,values] of Object.entries({root:[0,0,0,.31],dimensions:[3.1,3.2,kind,.24],tone:[.2,.4,.6,1]}))
     geo.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(values),4));
    geo.instanceCount=1;
    const sample=new T.Mesh(geo,mat);
    sample.frustumCulled=false;patch.add(sample);
    function measure(w){
     geo.attributes.tone.setW(0,w);geo.attributes.tone.needsUpdate=true;
     info.reset();r.setRenderTarget(target);r.render(patch,view);
     r.readRenderTargetPixels(target,0,0,128,128,pixels);
     let area=0,peak=0;
     for(let i=0;i<pixels.length;i+=4)if(pixels[i]){area++;peak=max(peak,pixels[i])}
     return [area,peak];
    }
    const steps=[0,.125,.35,.6,1],inward=steps.map(measure),outward=steps.reverse().map(measure).reverse();
    patch.remove(sample);geo.dispose();
    const [[empty],[start,dim],[middle,half],[late,bright],[full,peak]]=inward;
    if(empty||!(start>0&&start===middle&&middle===late&&late===full&&
       dim>10&&dim<65&&dim<half&&half<bright&&bright<peak&&peak===255)||String(inward)!==String(outward))
     throw Error('Unstable spray fade for '+type+' '+inward+' / '+outward);
    results[type]=inward;
   }
   return results;
  }finally{r.setRenderTarget(null);mat.dispose();target.dispose()}
 };
 // Move the eye across the relief transition while keeping the same
 // point under the centre pixel of a top-down orthographic lens.
 window.checkRelief=()=>{
  const T=window.THREE,patch=new T.Scene(),view=new T.OrthographicCamera(-1,1,1,-1,.1,100);
  const source=sky.terrain,geo=new T.PlaneGeometry(4,4);
  geo.rotateX(-PI/2);geo.translate(0,6,0);
  for(const [name,v] of Object.entries({color:[1,1,1],meadow:[1,1,1],climate:[4,0,.65],
   wideSlope:[.8,.6,0,.2],garden:[0]}))geo.setAttribute(name,new T.Float32BufferAttribute(Array(4).fill(v).flat(),v.length));
  const mat=new T.ShaderMaterial({vertexShader:source.vertexShader,uniforms:source.uniforms,vertexColors:true,side:T.DoubleSide,
   fragmentShader:'varying vec3 wp,N,climateW;void main(){gl_FragColor=vec4(wp.y/12.,N.x,climateW.z,1.);}'});
  const target=new T.WebGLRenderTarget(1,1),bytes=new Uint8Array(4),old=r.getRenderTarget();
  const apron=source.uniforms.apron,saved=apron.value;
  patch.add(new T.Mesh(geo,mat));view.rotation.x=-PI/2;
  function sample(d){
   view.position.set(d,24,0);view.left=-1-d;view.right=1-d;view.updateProjectionMatrix();
   info.reset();r.setRenderTarget(target);r.render(patch,view);
   r.readRenderTargetPixels(target,0,0,1,1,bytes);
   const t=ramp(104,184,d),x=.8*t;
   const expected=255*x/hypot(x,1-.4*t);
   if(abs(bytes[0]-127.5)>1||abs(bytes[1]-expected)>1||abs(bytes[2]-255*(.65+.2*t))>1)
    throw Error('Moving or unblended relief at '+d+' with backlog '+apron.value+' '+bytes);
   return bytes[1];
  }
  try{
   const path=Array.from({length:65},(_,i)=>76+i*2);
   apron.value=0;
   const inFlight=path.map(sample);
   apron.value=109;
   if(String(path.reverse().map(sample).reverse())!==String(inFlight))throw Error('Relief changed on return');
   return new Set(inFlight).size;
  }finally{apron.value=saved;r.setRenderTarget(old);target.dispose();geo.dispose();mat.dispose()}
 };
 window.checkPlants=()=>{
  // Check the actual paint used by the running material. Colour choices
  // alone cannot tell a forest of opaque shells from an open canopy.
  const sheet=scene.getObjectByName('Garden bough').material.uniforms.leaves.value.image;
  const size=sheet.width/4;
  const coverage=Object.keys(treeHabits).map(k=>{
   const slot=leavesByName[k];
   const a=sheet.getContext('2d').getImageData(slot%4*size,Math.floor(slot/4)*size,size,size).data;
   let solid=0;
   for(let i=3;i<a.length;i+=4)if(a[i]>=103)solid++;
   return Math.round(100*solid/(size*size));
  });
  const mat=sky.terrain.uniforms.pasture.value.image;
  const ink=mat.data||mat.getContext('2d').getImageData(0,0,mat.width,mat.height).data;
  let painted=0,strokes=0,leaves=0;
  for(let i=0;i<ink.length;i+=4){
   if(ink[i]||ink[i+1])painted++;
   if(ink[i+1]>ink[i])strokes++;
   if(ink[i+3]>115)leaves++;
  }
  if(!(leaves>painted*.07&&leaves<painted*.7))throw Error('Leaf litter coverage '+leaves/painted);
  if(painted!==ink.length/4||strokes<painted*.12||strokes>painted*.88)throw Error('Missing pasture underpaint or blade contrast');
  if(coverage.some(n=>n<12||n>69))throw Error('Check leaf detail '+coverage);
  const seeds=new Map();
  const mobile=matchMedia('(pointer:coarse)').matches;
  const small=mobile&&Math.min(screen.width,screen.height)<600;
  const budget=small?[2,2,5,13,32,73]:mobile?[3,5,10,26,65,145]:[3,5,11,36,98,221];
  const shader=scene.getObjectByName('Garden meadow0').material;
  if(shader.uniforms.comb||scene.getObjectByName('Garden drifts'))throw Error('Grass prints still enabled');
  const cells=new Set();
  let prev=Infinity;
  for(const [id,count] of budget.entries()){
   const name='Garden meadow'+id,mesh=scene.getObjectByName(name);
   if(mesh.material!==shader)throw Error('Meadow changed shader');
   const {bend:a,position:uv}=mesh.geometry.attributes;
   const reach=a.getW(0);
   if(!(reach>0&&reach<prev))throw Error('Invalid grass draw range');
   // Check the start of the fade for the shortest-lived roots too.
   const old=id===5?(mobile?8:10):id===4?(mobile?12:15):0;
   if(old&&(reach!==Number(shader.defines[id===5?'FINE_RANGE':'INNER_RANGE'])||reach*.69<old*.58*1.97))
    throw Error('Short full-density grass range');
   prev=reach;
   let tips=0;
   for(let i=0;i<a.count;i++){
    if(a.getW(i)!==reach)throw Error('Split grass range');
    if(uv.getZ(i)===1){
     const key=uv.getX(i)+'/'+uv.getY(i);
     const angle=a.getX(i),clover=angle>8;
     if(clover){
      if(a.getY(i)>0)continue;
      if(a.getY(i)>=0||i+1>=a.count||a.getY(i+1)!==-a.getY(i)||uv.getZ(i+1)!==1||a.getX(i+1)!==angle)
       throw Error('Pinched clover tip');
     }else if(a.getY(i)!==0)throw Error('Blunt blade');
     if(!(uv.getZ(i-1)>0&&uv.getZ(i-1)<1))throw Error('Missing blade bend');
     const root=seeds.get(key)??{name,clover,range:a.getW(i),angles:new Set()};
     if(root.name!==name||root.angles.has(angle)||root.clover!==clover||root.range!==a.getW(i))
      throw Error('Duplicated blade or split rosette between grass levels');
     root.angles.add(angle);seeds.set(key,root);
     tips++;
    }
    cells.add(Math.floor(uv.getX(i)*4)+4*Math.floor(uv.getY(i)*4));
   }
   if(tips!==count)throw Error('Blade count changed in '+name);
  }
  if(cells.size!==16)throw Error('Gaps in patch');
  let leaflets=0;
  for(const {clover,angles} of seeds.values()){
   if(angles.size!==(clover?3:1))throw Error('Incomplete clover or overlapping blades');
   if(clover)leaflets+=angles.size;
  }
  const share=leaflets/budget.reduce((sum,n)=>sum+n,0);
  if(share<.04||share>.11)throw Error('Clover share '+share);
  // Both cluster sizes must have leaves, cupped petals and raised centres.
  for(const [name,count] of [['flowers',small?2:3],['florets',small?1:2]]){
   const {brush}=scene.getObjectByName('Garden '+name).geometry.attributes;
   let stamens=0;
   for(let i=0;i<brush.count;i++)if(brush.getZ(i)===4)stamens++;
   if(stamens!==18*count)throw Error('Incomplete '+name);
  }
  if(meadowRange2(0,18)>5*5||meadowRange2(0,60)<9*9||meadowRange2(100,0)!==100)
   throw Error('Unbounded or missing overhead grass');
  const choices=new Set(woodlots.flat());
  const treeTypes=Object.keys(treeHabits);
  const styles=[...treeTypes,...coppice.map(c=>c[0])];
  if(styles.some(name=>!(name in leavesByName))||treeTypes.some(name=>!choices.has(name)))throw Error('Unreachable leaf style');
  const grow=()=>{
   const b={limb(){}},plot=woodland(THREE,sky,books[0],b,6501,true);
   for(const [id,stand] of woodlots.entries()){
    for(let i=0;i<stand.length;i++){
     wildTree(b,plot,id,i*7,4,id*7,8,.69,(i+.5)/stand.length);
    }
   }
   for(let i=0;i<coppice.length;i++)plot.bush(i*3,4,0,1,'#589755',0,i);
   const test=plot.mesh().geometry;
   const values=[...test.leafStyles,...['position','color','sizeType'].flatMap(key=>Array.from(test.attributes[key].array))];
   test.dispose();return values;
  };
  const a=grow(),b=grow();
  if(!a.length||a.length!==b.length||a.some((v,i)=>!Number.isFinite(v)||v!==b[i]))throw Error('Planting changed on replay');
  return [treeTypes,coppice,meadowInks].map(list=>new Set(list.map(v=>Array.isArray(v)?v[0]:v)).size);
 };
 // Drive the production frame controller independently of the test
 // machine's refresh rate. Leave the field at full reach for the flight.
 window.tuneField=()=>{
  const step=world.draw.pace;
  const feed=(count,dt)=>{
   for(let i=0;i<count;i++){
    const was=sky.fieldScale;step(dt);
    if(Math.abs(sky.fieldScale-was)>.025)throw Error('Field jumped in one frame');
   }
   return +sky.fieldScale.toFixed(3);
  };
  feed(24,1/60);step(.15);step(.9);
  if(sky.fieldScale!==1)throw Error('Hitch changed field distance');
  const full=feed(780,1/60);
  if(full<=1.2||full>1.33||sky.quality)throw Error('Failed to expand '+full);
  const busy=feed(137,1/50);
  if(busy>=full||busy<.93||sky.quality)throw Error('Missed gentle 60 Hz retreat '+busy);
  if(feed(780,1/60)!==full)throw Error('Failed to recover from 50 Hz');
  step(.8);
  const easing=feed(54,1/30);
  if(easing>=full||sky.quality)throw Error('Expected retreat before resolution change');
  const low=feed(138,1/30);
  if(low>=.8||low<.67||sky.quality!==2)throw Error('Field did not settle '+low);
  step(.7);
  if(feed(90,1/60)!==low)throw Error('Premature recovery');
  const recovered=feed(1900,1/60);
  if(recovered!==full||sky.quality)throw Error('No recovery '+recovered);
  return {full,busy,easing,low,recovered};
 };
 // Compare what the detailed generator actually emitted against the
 // uploaded terrain data, including off-grid firs and old growth.
 window.checkSuccession=()=>{
  // One repeatable stand. A protected strip should turn the fall away
  // from the track. A wholly reserved plot should retain the original tree.
  const n=30,cell=15*n+15;
  function grow(blocked){
   const mask=new Uint8Array(n*n).fill(blocked?0:4);
   for(let i=0;i<n;i++)mask[n*i+16]=1;
   const sites=Array.from(mask,(v,i)=>v===4||i===cell?{
    H:7,id:6,form:'oak',shape:'bough',dx:i===cell?0:.5,ds:.41,base:3,wet:.8
   }:null);
   const falls=windfalls(sites,[cell],new Float32Array((n+1)**2).fill(3),mask,4,n);
   return {falls,saplings:sites.filter(p=>p?.young).length,standing:!!sites[cell]};
  }
  const sample=grow(false),reserve=grow(true);
  if(sample.falls.length!==1||sample.falls[0].c>=0||sample.standing||!sample.saplings||
   reserve.falls.length||!reserve.standing||JSON.stringify(sample)!==JSON.stringify(grow(false)))
   throw Error('Unstable or obstructed windfall '+JSON.stringify(sample));
  for(let id=0;id<10;id++){
   const hollow=soilWater(id,2,.04,.57),ridge=soilWater(id,12,-.05,.57);
   if(!(hollow>ridge&&ridge>=0&&hollow<=1))throw Error('Soil drainage '+id);
  }
 };
 window.checkPlots=()=>{
  const {x,s}=g.coast;
  const {tiles,distant,origin,update,pending}=window.canopySurvey();
  let steps=0;
  while(pending()&&++steps<2000)update(x,s);
  if(pending())throw Error('Unfinished canopy');
  const near=[],far=[],key=(x,z)=>Math.fround(x)+','+Math.fround(z);
  const inside=(X,Z)=>hypot(X-origin.x-x,Z+origin.s+s)<174;
  for(const tile of tiles.values())for(const [X,Z] of tile.emitted)
   if(inside(X,Z))near.push(key(X,Z));
  let shared=0;
  for(const {mesh,keys,land} of distant.values()){
   if(land.length!==4||mesh.geometry.drawRange.count!==0)throw Error('Unfinished distant surface');
   for(const [q,key] of keys.entries()){
    const near=tiles.get(key),far=land[q];
    if(far.visible===!!near)throw Error('Double or missing terrain at '+key);
    if(!near)continue;
    const a=near.mesh.geometry.attributes,b=far.geometry.attributes;
    for(let j=0;j<near.heights.length;j++){
     if(a.position.getY(j)!==b.position.getY(j)||a.wideSlope.getX(j)!==b.wideSlope.getX(j)||
       a.wideSlope.getY(j)!==b.wideSlope.getY(j)||a.wideSlope.getZ(j)!==b.wideSlope.getZ(j)||
       a.wideSlope.getW(j)!==b.wideSlope.getW(j))throw Error('Mismatched terrain '+key+' vertex '+j);
     shared++;
    }
   }
   const a=mesh.geometry.ridge||[];
   for(let i=0;i<a.length;i+=8)if(inside(a[i],a[i+2]))far.push(key(a[i],a[i+2]));
  }
  near.sort();far.sort();
  const i=near.findIndex((v,i)=>v!==far[i]);
  if(i!==-1||!near.length||far.length!==near.length)
   throw Error('Tree mismatch '+[near.length,far.length,near[i],far[i]]);
  const gaps=[];
  let young=0,scrub=0;
  for(const tile of tiles.values()){
   young+=tile.young;
   const bed=tile.mesh.geometry.sprouts;
   if(bed&&bed.moisture.length*12!==bed.cells.length)throw Error('Unsurveyed meadow');
   const offset=tile.mesh.position;
   // Probe the rendered plot. groundAt is the pilot's lower flight
   // level inside tunnels, while plants root on the surface above it.
   const ground=(x,s)=>{
    const a=(x-tile.i*60)/2,b=(s-tile.j*60-1)/2;
    const u=min(29,floor(a)),v=min(29,floor(b)),k=31*v+u;
    const p=tile.mesh.geometry.attributes.position;
    return landHeight(p.getY(k),p.getY(k+1),p.getY(k+31),p.getY(k+32),a-u,b-v);
   };
   for(const [x,y,z,size] of tile.thickets){
    const X=x+offset.x+origin.x-6,S=-z-offset.z+origin.s-35;
    if(!(size>0&&abs(y-ground(x,-z))<.001))throw Error('Detached shrub '+[X,S,y]);
    if(railway.trackside(X,S)?.d<3.25)throw Error('Shrub in railway '+[X,S]);
    scrub++;
   }
   if(tile.limbs){
    const {position,branchTier}=tile.limbs.geometry.attributes;
    if(position.count!==branchTier.count)throw Error('Missing branch blend weights');
   }
   for(const f of tile.falls){
    const X=tile.i*60+f.x,S=tile.j*60+1+f.s;
    if(!(f.wet>=0&&f.wet<=1))throw Error('Bad moisture');
    if(!tile.crowns?.geometry.stems?.length||!tile.limbs)throw Error('Missing log geometry or contact');
    for(let i=0;i<=16;i++){
     const t=i/16,u=X+f.c*t*f.length,v=S+f.d*t*f.length;
     const h=ground(u,v);
     if(abs(h-mix(f.base,f.end,t))>f.r*.65)throw Error('Detached log '+[u,v,h]);
    }
    gaps.push({...f,x:X,s:S,range:hypot(X-x,S-s)});
   }
  }
  window.inspectGaps=()=>gaps.sort((a,b)=>a.range-b.range).slice(0,4);
  if(!shared)throw Error('Missing shared terrain');
  if(!scrub&&![2,4].includes(origin.id))throw Error('No mid-height shrubs in '+origin.id);
  return {matched:near.length,steps,windfalls:gaps.length,young,shared,scrub};
 };
 window.run=async(id,high,n,tier,stress,route,dive,swoop)=>{
  info.reset();
  if(!g.bay||region.id!==id)bayStart(true,id);
  const e=g.coast,v=g.bay;
  controls.reset();v.launched=true;v.pilot=v.pin=v.say=null;
  // Scripted headings assume the chase camera has left Tansy's window.
  e.windowOrbit=0;
  const wood=route||woodWalks[id]||{x:-18.61,s:-42.28,heading:.06,y:7};
  // The fallback route can run straight into the fjord walls. Keep the
  // glider and its trailing camera above the surface even in a scripted pose.
  function above(d,y){
   let top=Math.max(.83,y);
   for(let i=0;i<=4;i++){
    const f=d-i*.55;
    top=Math.max(top,localGround(id,wood.x+f*.08,wood.s+f)+.68);
   }
   return top;
  }
  const y=wood.y+(high?35:0);
  sky.quality=tier;
  if(tier){sky.fieldScale=1-tier*(matchMedia('(pointer:coarse)').matches?.16:.12);world.resize()}
  function frame(d){
   if(!count)info.reset();
   const x=wood.x+d*.08,s=wood.s+d,pitch=high?-.26:.04;
   // These scripted poses bypass freeClearance. Keep the same minimum
   // clearance as the actual flight, including the Marigold knoll.
   const height=route||woodWalks[id]?max(y,localGround(id,x,s)+.052):above(d,y);
   Object.assign(e,{x,s,y:height,target:height,heading:wood.heading,course:wood.heading,viewpoint:null,aimPitch:pitch,heldPitch:pitch,look:pitch,yaw:0,attitude:null,speed:high?20.31:12.656,vertical:0,push:0,sideSpeed:0});
   if(dive&&high){
    const pitch=-1.15;
    g.gale??=0;g.slip??=0;e.miles??=0;
    e.x+=28;e.y=e.target=12+localGround(id,e.x,s);e.aimPitch=e.look=e.heldPitch=pitch;
    e.attitude={pitch,grade:pitch,view:e.heading,heading:e.heading,bend:.045,buffet:0,roll:0,lean:0,lag:0,leanRate:0,verticalLead:0};
   }
   if(swoop){
    e.speed=sprintSpeed/chartMetres;
    const t=(d+26)/e.speed;
    e.swoopView=clamp(min(t/.49,(swoopDuration+.56-t)/.56));
    g.slip=e.swoopView;g.gale=0;e.miles=d+26;
    e.attitude={pitch,grade:pitch,view:e.heading,heading:e.heading,bend:.045,buffet:0,roll:0,lean:0,lag:0,leanRate:0,verticalLead:0};
   }
   e.chart.update(e);time+=1/60;draw();
   if(swoop&&e.swoopView>.99&&world.camera.near<.1&&!window.baseline)throw Error('Lost Swoop precision');
  }
  for(let i=0;i<40;i++){await wait();frame(-26)}
  const rows=[],gpu=[],pending=[],batch=[],pixel=new Uint8Array(4);
  // At the refresh cap, measure throughput in batches with one GPU
  // readback per eight rendered frames. Never use this for frame pacing.
  const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  if(stress)sync();
  count={};
  const summarize=a=>[.5,.95,.99].map(p=>a.length?+a.sort((a,b)=>a-b)[floor((a.length-1)*p)].toFixed(2):null);
  let last=performance.now(),begin=last;
  for(let i=0;i<n;i++){
   if(!stress)await wait();
   const q=!stress&&ext&&i%4===0?gl.createQuery():null;
   if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
   info.reset();const t=performance.now();
   frame(-26+(swoop?sprintSpeed/chartMetres:high?20.31:12.656)*i/60);
   rows.push([t-last,performance.now()-t,info.render.triangles,info.render.calls,window.plantMS]);
   last=t;
   if(stress&&i%8===7){
    sync();batch.push((performance.now()-begin)/8);begin=performance.now();
   }
   if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(q)}
   if(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
    const done=pending.shift(),ms=gl.getQueryParameter(done,gl.QUERY_RESULT)/1e6;
    if(!gl.getParameter(ext.GPU_DISJOINT_EXT))gpu.push(ms);gl.deleteQuery(done);
   }
  }
  for(const q of pending)gl.deleteQuery(q);
  const totals=Object.fromEntries(Object.entries(count).map(([key,v])=>[key,round(v/n)]));count=null;
  // Count submitted foliage triangles separately from terrain, water,
  // distant silhouettes and shadows. Include the custom creek pass.
  const foliage={grass:0,crowns:0,herbs:0};
  for(const [key,value] of Object.entries(totals)){
   if(/^(meadow|Bellsong grass)/.test(key))foliage.grass+=value;
   if(/^(bough|tips|fir|needles|ivy|shrubs|shoots|sprays|brush|fans|Bellsong boughs|Bellsong cascades)$/.test(key))foliage.crowns+=value;
   if(/^(fern|flowers|bracken|sorrel|florets|Bellsong sorrel|Bellsong ferns|Bellsong flowers)$/.test(key))foliage.herbs+=value;
  }
  const [interval,submit,triangles,calls,plants]=rows[0].map((_,k)=>summarize(rows.map(r=>r[k])));
  window.pose=(d,alt,pitch,turn=0,side=0,orbit=null,gap=null)=>{
   info.reset(); // advance Three's upload frame even when counters are paused
   let x=wood.x+d*.08+side,s=wood.s+d,y=above(d,alt<0?localGround(id,x,s)-alt:wood.y+alt),heading=wood.heading+turn;
   if(orbit==='house'){
    const t=region.towns.find(t=>t.ground)||region.towns[0],lot=t.lots[side];
    const target=townWorld(t,lot.x,lot.z);
    heading=t.angle+lot.angle+lot.d*PI/2+turn;
    x=target.x-d*sin(heading);s=target.s-d*cos(heading);y=hallDeck(t,lot)+alt;g.N=0;
   }else if(orbit==='street'){
    const t=region.towns.find(o=>o.ground);
    const road=townWorld(t,streetBend(t,d)+side,d);
    x=road.x;s=road.s;heading=t.angle+turn;y=t.ground+alt;g.N=0;
   }else if(orbit==='elder'){
    const p=v.byId.horizon.points[side];
    heading=turn;
    x=p.x-d*sin(heading);s=p.s-d*cos(heading);
    y=alt;g.N=0;
   }else if(orbit==='root'){
    const o=[...treesOnWalk(id,wood)].sort((a,b)=>b.h-a.h)[d];
    if(!o)return {missing:true};
    heading=o.side*1.18;x=o.X-side*sin(heading);s=o.S-side*cos(heading);
    y=max(localGround(id,x,s)+.78,o.height+alt);
  }else if(orbit==='court'||orbit==='bell'||orbit==='day'||orbit==='royal'){
   if(orbit==='royal'){g.bay.phase=24;time+=1/60}
    if(orbit!=='court')g.N=orbit==='bell'?1:0;
    const [X,S]=wonderSurvey[0][0];
    x=X+side;s=S+d;y=crownBase+alt;heading=turn;
   }else if(orbit==='orrery'||orbit==='orreryNight'){
    const j=gazette[id].findIndex(o=>o[1]==='orbit'),[X,S]=wonderSurvey[id][j];
    x=X+side;s=S+d;y=wonderRise(id,j)+alt;heading=turn;g.N=orbit==='orreryNight'?1:0;
   }else if(orbit==='inn'){
    const inn=region.hollows.find(a=>a.style==='inn'),a=inn.angle;
    x=inn.x+side*cos(a)-d*sin(a);s=inn.s-side*sin(a)-d*cos(a);
    y=inn.base+alt;heading=a+turn;g.N=0;
   }else if(orbit==='cottage'){
    const huts=[];
    scene.traverse(o=>{if(o.userData.cottages)huts.push(o)});
    const hut=huts.find(h=>h.userData.cottages.length===2)||huts[0];
    if(!hut)return {missing:true};
    const [u,v,Y,size]=hut.userData.cottages[0];
    hut.updateWorldMatrix(true,false);
    const pos=hut.localToWorld(new THREE.Vector3(u+side*size,Y+alt*size,v+d*size));
    const dir=new THREE.Vector3(0,0,-1).transformDirection(hut.matrixWorld);
    x=pos.x;s=-pos.z;y=pos.y;heading=atan2(dir.x,-dir.z)+turn;g.N=0;
   }else if(orbit==='shore'||orbit==='dusk'){
    x=side;s=d;y=alt;heading=turn;g.N=orbit==='dusk'?1:0;
   }else if(gap){
    const f=gap;
    heading=atan2(-f.d,f.c);
    x=f.x+f.c*f.length*.46+f.d*d;s=f.s+f.d*f.length*.46-f.c*d;
    y=max((f.base+f.end)*.5+alt,localGround(id,x,s)+.72);
   }else if(orbit!=null){
    const courts=[];
    scene.traverse(o=>{if(o.userData.bells)courts.push(o.getWorldPosition(new THREE.Vector3()))});
    const point=courts.sort((a,b)=>a.y-b.y)[orbit];
    if(!point)return {missing:true};
    x=point.x-d*sin(turn);s=-point.z-d*cos(turn);heading=turn+side;
    y=Math.max(point.y+alt,localGround(id,x,s)+2);
   }
   Object.assign(e,{x,s,y,target:y,heading,aimPitch:pitch,heldPitch:pitch,look:pitch,speed:0,attitude:null,viewpoint:null,cameraLift:0,cameraPull:0});
   // roamStage reads attitude, not aimPitch, for the chase camera.
   g.gale??=0;g.slip??=0;e.miles??=0;
   e.attitude={pitch,grade:pitch,view:e.heading,heading:e.heading,bend:.045,buffet:0,roll:0,lean:0,lag:0,leanRate:0,verticalLead:0};
   e.chart.update(e);draw();
   const samples={};
   for(const name of ['meadow0','meadow4','meadow5','flowers','florets']){
    const geo=scene.getObjectByName('Garden '+name)?.geometry;
    if(geo)samples[name]=geo.instanceCount+(scene.getObjectByName('Garden '+name+' outer')?.geometry.instanceCount||0);
   }
   return {...samples,streaming:sky.terrain.uniforms.apron.value,triangles:info.render.triangles,gl:gl.getError()};
  };
  const late=stress?undefined:rows.filter(([ms])=>ms>1000/30+.3).length;
  const worst=stress?undefined:+rows.reduce((a,[ms])=>Math.max(a,ms),0).toFixed(2);
  const fps=stress?undefined:+(1000*rows.length/rows.reduce((sum,[ms])=>sum+ms,0)).toFixed(1);
  return {id,high,interval:stress?undefined:interval,late,worst,fps,submit,plants,triangles,calls,foliage,
    ...(stress?{batch:summarize(batch)}:{gpu:summarize(gpu),totals}),gl:gl.getError()};
 };
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true}),errors=[];
 try{
  const test=process.env.PLOTS?src
   .replace('return {update,sample,contours,rebase,fleet,preview,accept};','window.canopySurvey=()=>({tiles,distant,origin,update,pending:()=>waiting.length+queued.length});$&')
   .replace('const seedBank=[],gardens=[];',`$&
    const emitted=[],fir=grove?.firTree;
    if(grove){
     grove.record=(x,z)=>emitted.push([Math.fround(x+origin.x),Math.fround(z-origin.s)]);
     grove.firTree=(x,y,z,...a)=>{grove.record(x,z);fir(x,y,z,...a)};
    }`)
   .replace('const tones=crownInks(id,form);','grove.record?.(x,z);$&')
   .replace('grove.stem(xx,base-.28,z,rootX','grove.record(xx,z);$&')
   .replace('grove.stem(xx,base-.16,z,xx+lean','grove.record(xx,z);$&')
   .replace('mesh,i,j,wood,limbs,crowns};','emitted,falls,thickets,young:sites.filter(b=>b?.young).length,mesh,i,j,wood,limbs,crowns};'):src;
  const html=test.replace('return {update,sample,contours,rebase,fleet,preview,accept};',
    'window.pendingForest=()=>waiting.length+queued.length;$&')
   .replace('return {resize,draw,locate};','return {resize,draw,locate,renderer,U,scene,sky,camera,closePlants};')
   .replace('function house(x,z,y,s,smoke=false,keeper=false){','$&(group.userData.cottages??=[]).push([x,z,y,s]);')
   .replace('function sakura(x,y,z,h,pink=true,trained=false){',
    '$&if(palace&&!trained)(group.userData.orchard??=[]).push([x,y,z,h]);')
   .replace('closePlants();residents(lens);','const plantNow=performance.now();closePlants();window.plantMS=performance.now()-plantNow;residents(lens);')
   .replace('resize();frame=requestAnimationFrame(tick);',()=> '('+rig.toString()+')();');
  const viewport=tablet?{width:1024,height:768}:portrait?{width:390,height:844}:phone?{width:844,height:390}:
   process.env.HD?{width:1920,height:1080}:{width:1280,height:768};
  const p=await b.newPage({viewport,deviceScaleFactor:touch?2:1,isMobile:touch,hasTouch:touch,offline:true});
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,450))});
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text().slice(-900));console.log(errors.at(-1))}});
  await p.route('https://canopy.test/',r=>r.fulfill({contentType:'text/html',body:html}));await p.goto('https://canopy.test/');
  await p.click('#go');
  if(await p.locator('#firstPost[open]').count())await p.click('#postSkip');
  await p.addStyleTag({content:'#sunwakeApp > :not(#world):not(#view){visibility:hidden!important}#world{visibility:visible!important}#chart{display:none!important}'});
  console.log(await p.evaluate(()=>device()));
  if(process.env.BASE)await p.evaluate(()=>window.baseline=true);
  if(!process.env.BASE)assert.deepEqual(await p.evaluate(()=>plantProfile()),[phone,touch]);
  if(!process.env.BASE)assert.deepEqual(await p.evaluate(()=>checkPlants()),[12,12,10]);
  if(!process.env.BASE)assert(await p.evaluate(()=>checkRelief())>35,'Abrupt terrain transition');
  if(!process.env.BASE)console.log('Spray fade',JSON.stringify(await p.evaluate(()=>checkSprayFade())));
  if(process.env.ADAPT)console.log('Field distance',await p.evaluate(()=>tuneField()));
  if(process.env.PLOTS)await p.evaluate(()=>checkSuccession());
  const walks=process.env.WALKS?JSON.parse(fs.readFileSync(process.env.WALKS,'utf8').replace(/^\uFEFF/,'')):[];
  for(const id of (process.env.ZONES||'1,6,2').split(',').map(Number)){
   for(const high of [false,true]){
    const result=await p.evaluate(a=>run(...a),[id,high,+(process.env.N||96),+(process.env.TIER||0),!!process.env.STRESS,walks[id],!!process.env.DIVE,!!process.env.SWOOP]);
    if(process.env.PLOTS)console.log('Forest',id,await p.evaluate(()=>checkPlots()));
    if(process.env.ELDERS&&!high&&!process.env.BASE)console.log('River crowns',id,await p.evaluate(()=>checkElders()));
    if(process.env.SPRINGS&&high&&!process.env.BASE)console.log('Island survey',id,await p.evaluate(()=>inspectWater()));
    if(process.env.SURVEY&&high){
     const {terrain,pasture,north}=await p.evaluate(()=>landSurvey());
     console.log('Hill survey',id,JSON.stringify({terrain,pasture,north}));
     if(!process.env.BASE){
      const alpine=id===2||id===9;
      assert(terrain.points>5000&&terrain.peak>(alpine?80:40),'Lost uplands in zone '+id);
      assert(terrain.cuts/terrain.points<(alpine?.065:.04)&&terrain.deep/terrain.points<.017,'Gullies in zone '+id);
      if(pasture)assert(pasture.points>6000&&pasture.cuts<40&&pasture.steep<500,'Marigold gullies');
      if(north)assert(north.points>7000&&north.cuts/north.points<.035&&north.worst<4,'Glass River rail approach');
     }
    }
    console.log(JSON.stringify(result));assert(!result.gl&&result.triangles[0]>10000);
    if(!process.env.BASE&&id===2&&!high&&!process.env.WALKS)
     console.log('Needles',await p.evaluate(()=>inspectTrees(true)));
    if(!process.env.BASE&&[1,6].includes(id)&&!high&&!process.env.WALKS){
     assert(result.totals?.ridge>0||process.env.STRESS);
     // A full Swoop ends well beyond the flower bed on the woodland walk.
     // Test the same patch regardless of the length of the timed flight.
     if(process.env.SWOOP||id===6)await p.evaluate(()=>pose(-6,0,.04));
     console.log('Handoffs',await p.evaluate(()=>inspectTrees()));
     if(process.env.SHADE)console.log('Shadow ease',await p.evaluate(()=>checkShadowEase()));
    }
    if(process.env.WEAR&&!high&&!process.env.BASE)
     console.log('Weathering',id,JSON.stringify(await p.evaluate(()=>checkWear())));
    if(process.env.COURT&&!high&&!process.env.BASE)
     console.log('Tree beds',id,await p.evaluate(()=>checkTreeBeds()));
    if(process.env.SURFACES&&!high&&!process.env.BASE){
     const rings=await p.evaluate(()=>checkMeridians());
     if(rings)console.log('Painted meridians',id,rings);
    }
    if(process.env.COURT&&!id&&!high&&!process.env.BASE)
     console.log('Suncrown and riverbank',await p.evaluate(()=>checkWhalesong()));
    if(process.env.ROYAL&&!id&&!high){
     const report=await p.evaluate(()=>royalShade());
     console.log('Royal Road shade',JSON.stringify(report));
     if(!process.env.BASE)assert(report[0][1]>.25&&report[0][1]<.95&&report.every(a=>a[2]<.09),'Shadows moved across Royal Road');
    }
    if(process.env.SHOTS){
     const shots=high?[['vista',-31,38,-.27],['hill',-19,14,-.31,.28]]:[['trail',-16,.2,.02],['brush',-4,-.83,.028,.79]];
     if(process.env.WEAR&&!high)shots.push(['house',23,16,-.21,.52,0,'house'],['trim',15,5,.1,-.41,2,'house']);
     if(process.env.BANKS&&!high){
      const positions=await p.evaluate(()=>bankShots());
      console.log('Bank crossings',positions.result);
      shots.push(...positions.shots);
     }
     if(process.env.SKY&&!id&&!high)shots.push(['portal',121.5,17.6,.15,4.41,68,'shore'],
      ['shellsong',116,19,.12,3.86,68,'shore'],['eave',297,23,-.43,2.706,-7,'shore']);
     if(process.env.ROYAL&&!id&&!high)
      for(const d of [150,110,90,70,50])shots.push(['royal'+d,-d,9,-.07,-.16,0,'royal']);
     if(process.env.ELDERS&&!high){
      for(const d of [226,198,168,142,112,84])shots.push(['elder'+d,d,52,-.1,2.618,2,'elder']);
      for(const index of [0,1,2])shots.push(['bank'+index,206,43,-.07,2.618,index,'elder']);
     }
     if(high&&process.env.HD)shots.push(['valley',-27,16,-.21,.44],['distance',-22,20,-.17,-.83],['ridge',-29,17,-.18,1.4],
       ['meadow',-16,5,-.21,.44,-210],['margin',-18,1,-.19,.44,-100]);
     if(high&&process.env.HD&&id===6)shots.push(['downs',-80,18,-.3,-1.25,35],['slope',112,15,-.29,-1.24,8],['orchards',-58,15,-.29,.31,0],['fields',-24,16,-.31,-1.25,-31]);
     if(high&&process.env.SPRINGS&&id===6)shots.push(
      ['flower',107,11,-1.17,3.335,-69],['waterway',113,31,-.91,-2.22,-59],
      ['drift',109,3,-.6,-1.96,-54],['upland',377,27,-1.17,3.335,-11],
      ['head',103,-6,-.45,2.12,-68],['outlet',95,53,-.99,-1.67,-84],
      ['eddy',100,4,-.82,2.03,-74],['stream',99,13,-.69,-1.78,-56],
      ['riverbend',116,69,-1.06,3.04,-124],['headwater',108,19,-1.24,3.335,-68]);
     if(process.env.TOUR)shots.push(...(high?[['orchard',-32,22,-.44,.18],['canopy',-38,11,-.12,.39]]:[['grove',3,2.9,.12,.11],['bank',-19,1.6,-.09,-.36]]));
     if(process.env.TOUR&&!high)shots.push(['meadow',-18,-1.1,-.18,.33,15],['slope',-7,-4.6,-.56,-.21,28],['glade',-11,-2.8,-.34,.19,-12]);
     if(process.env.TOUR&&high)shots.push(['below',-7,-12,-1.32,-.21,28],['banking',-7,-21,-1.03,-.21,28],['reach',-74,25,-.23,.12]);
     if(id===0&&high&&process.env.TOUR)shots.push(['crossing',22,8,-.068,1.945,-.304,1],['headland',42,14,-.084,2.057,-.47,1]);
     if(process.env.COURT&&!id&&!high)shots.push(['gate',-6.2,10.58,.57,.23,-1.64,'court'],
      ['railbank',2,6,-.23,3.48,107,'day'],
      ['parterre',10,14,.05,.89,1,'court'],['hall',39,11.8,.28,0,0,'court'],['court',8,31,-.78,.11,0,'court'],
      ['sills',76,30,.35,2.6,11,'court'],['wing',58,32,.25,-1.1,37,'court'],
      ['flags',-41,20,.17,.29,4,'court'],['flues',-39,24,-.42,1.29,9,'court'],
      ['eaves',-39,16,.28,1.29,10,'court'],['bazaar',-37,8,.07,.31,-49,'court'],
      ['soffit',-39,13,.66,1.29,11,'bell'],['cornice',71,32,.93,2.51,13,'bell'],
      ['belfry',73,47,.62,2.8,14,'bell'],['dial',7,44,.115,0,0,'day'],['lit',7,44,.115,0,0,'bell'],
      ['castle',-62,55,-.09,-.34,30,'bell'],['avenue',-71,6.1,.26,-.32,-71.8,'day'],
      ['books',-14.1,4,.03,-1.55,-64,'day'],['tea',-23.8,5,.06,-2,-64,'day'],
      ['quay',163,9,-.1,.12,460,'shore'],['mooring',181,12,-.23,-.83,492,'shore'],
      ['gable',-54.4,13.83,-.08,-.35,19.8,'royal'],['canopy',-68,16,-.19,-.51,-56,'day'],
      ['towers',-63,58,-.14,-.09,9,'bell']);
     if(process.env.SURFACES&&!high&&!id)
      shots.push(['compass',-10,12,-.56,-.74,9,'orrery'],['meridian',-31,21,-.28,-.03,1,'orrery'],
       ['needle',-11.5,7.6,-.27,-.47,6.9,'orrery'],['beacon',-10,6,.04,-1.31,-9,'orrery'],
       ['brass',-30,20,-.19,-.04,1,'orreryNight'],['dial',-36,20,-.15,-.03,1,'orrery']);
     if(process.env.ROOFS&&!id&&!high){
      shots.push(['inn-front',48,19,.09,0,0,'inn'],['inn-rear',-37,18,.124,Math.PI,0,'inn'],
       ['inn-eaves',17,16,.52,-.32,2,'inn'],['inn-wing',24,19,.16,.13,-17,'inn'],
       ['inn-yard',48,25,-.07,.48,-25,'inn'],['cottage',2,1.14,.06,-.21,.58,'cottage'],
       ['cottage-rear',-1.84,1.32,-.08,Math.PI+.21,.46,'cottage']);
      for(let d=232;d>=160;d-=process.env.APPROACH?1:18)shots.push(['approach-'+d,d,50,-.18,0,0,'inn']);
     }
     if(process.env.SURFACES&&!id&&!high){
      shots.push(['terrace',-14,13,-.85,2.93,10,'day'],['stairs',-32,4.6,.13,.05,9,'day'],
       ['shops',-18,9.35,-.1,1.88,6.5,'day'],['blossom',-24,14.4,.42,1.14,1.7,'day'],
       ['return',-9,3.6,.04,3.126,12.12,'day'],['bed',-26,7.93,-.12,.61,3.65,'day'],
       ['walk',-34,4.35,.025,.016,12.45,'day'],['steps',-32,8.2,-.29,.37,4.9,'day'],
       ['turnout',-9,10,-.38,3.06,8,'day']);
      for(let i=0;i<3;i++)shots.push(['branch'+i,12,18+3*i,.08,3.735,i,'elder']);
      shots.push(['inn',59,14,.094,.32,-23,'inn'],['wood',376,19,.051,-1.22,16,'shore'],
       ['bend',376,16,.047,-1.22,3,'shore'],['rockface',87,22,.12,1.94,362,'shore'],
       ['bank',407,17,.054,1.22,-79,'shore'],['peak',62,52,-.22,1.94,385,'shore']);
      const face=[72,17.04,-.04,1.94,390]; // Whalesong, facing ESE across the cliff.
      shots.push(['wall',...face,'shore'],['shadow',...face,'dusk'],
       ['bark',-65,5.3,.14,1.56,46,'day'],['shade',-65,5.3,.14,1.56,46,'bell'],
       ['orchard',-107,5.6,.24,-1.61,60,'day']);
     }
     if(process.env.LANES&&!id&&!high)shots.push(
      ['sparrow',-49,4.1,-.05,Math.PI,26.2,'bell'],['pinch',-54,4.6,.04,Math.PI,26.2,'day'],
      ['east',-17,4.7,.05,Math.PI,29.1,'day'],['west',-65,4.8,0,0,-29.1,'day'],
      ['post',-44,4.3,.04,Math.PI,29.1,'bell'],['bakery',-45,4.1,.07,Math.PI,29.1,'day'],
      ['junction',-37.7,6.2,-.1,Math.PI/2,-59,'day'],
      ['plan',-42,69,-1.5,Math.PI,2,'day'],['pier',-39,27,-.93,Math.PI,64,'day'],
      ['parade',-85,5.1,.04,-Math.PI/2,-42,'bell'],
      ['royal',-62,14,-.63,Math.PI/2,1,'day'],['ward',73.7,12.5,0,Math.PI/2,21,'day']);
     if(process.env.ARCADE&&!id&&!high)shots.push(
      ['steps',31,9,-.65,.06,2.9,'street'],['curb',13,4,-.39,.13,2.6,'street'],
      ['rose',-2,6.5,-.44,2.81,-62,'day'],['verge',-7,11,-.6,3.38,-53,'day'],
      ['market',-49,11.4,-.31,3.14,-56,'day'],['evening',-49,11.4,-.31,3.14,-56,'bell'],
      ['aisle',-50,8.9,-.29,3.14,-56,'day'],['lamps',-50,8.9,-.29,3.14,-56,'bell'],
      ['canvas',-50,7.8,-.46,2.08,-55,'day'],['counter',-54,4.4,-.18,1.65,-54,'day'],
      ['pennants',-50,9.1,.03,3.06,-56,'day']);
     if(process.env.SHORE&&!id&&!high){
      const [x,s]=await p.evaluate(()=>shallowBank());
      shots.push(['shore',s,23,-1.42,0,x,'shore'],['inlet',s-9,9,-.6,.4,x-4,'shore'],['tide',s,23,-1.42,0,x,'dusk']);
     }
     if(process.env.ROOTS&&id&&!high)for(let i=0;i<4;i++)shots.push(['root'+i,i,1.5,-.39,0,2.88,'root']);
     if(process.env.PLOTS&&process.env.GAPS&&!high){
      const gaps=await p.evaluate(()=>inspectGaps());
      for(const [i,f] of gaps.entries())shots.push(['gap'+i,f.length*.64,2.5,-.49,0,0,null,f]);
     }
     for(const [key,...opts] of shots){
      if(process.env.VIEWS&&!process.env.VIEWS.split(',').includes(id+'-'+key))continue;
      let sample=await p.evaluate(a=>pose(...a),opts);
      assert(!sample.missing,'Missing bell island');
      assert.equal(sample.gl,0);
      if(opts[5]!=null||sample.streaming>0){
       // A jump across a valley can invalidate the entire near field.
       sample=await p.evaluate(async a=>{
        for(let i=0;i<160;i++){
         await new Promise(requestAnimationFrame);
         const view=pose(...a);
         if(!view.streaming)return view;
        }
        throw Error('Terrain still streaming');
       },opts);
       if(!process.env.BASE&&typeof opts[5]==='number')assert(sample.meadow0>0,'Missing ground cover across the water');
      }
      if(!process.env.BASE&&id===6&&key==='below')assert(sample.meadow4&&sample.flowers+sample.florets,'Missing overhead grass or flowers');
      if(key==='below'||key==='banking')console.log(key,id,sample);
      if(key==='gate')console.log('Lion Gate',await p.evaluate(()=>checkCourt()));
      if(key==='sparrow'&&!process.env.BASE)console.log('Suncrown streets',await p.evaluate(()=>checkCapital()));
      if(key==='aisle')console.log('Apricot Arcade',await p.evaluate(()=>checkArcade()));
      await p.screenshot({path:'output/Sunwake-review/'+label+'-'+id+'-'+key+'.jpg',quality:93});
      if(['aisle','avenue','sparrow','elder226','royal150'].includes(key)&&process.env.BENCH)console.log(key+' flight',await p.evaluate(async key=>{
       let prev;
       const rows=[];
       for(let i=0;i<170;i++){
        const ms=await new Promise(requestAnimationFrame);
        if(i>=20)rows.push(ms-prev);
        prev=ms;
        const shot=key==='royal150'?pose(-150+i*.64,9,-.07,-.16,0,'royal'):
         key==='elder226'?pose(226-i*.83,52-i*.16,-.1,2.618,2,'elder'):
         key==='avenue'?pose(-76+i*.36,5.1,.14,-.21,-72,'day'):
         key==='aisle'?pose(-35-i*.17,8.3,-.24,3.14,-56,'day'):pose(-12-i*.4,4.3,.02,Math.PI,29.1,'day');
        if(shot.gl)throw Error('Flight render failed');
       }
       return {fps:rows.length*1000/rows.reduce((a,b)=>a+b,0),worst:Math.max(...rows),late:rows.filter(n=>n>1000/30+.3).length};
      },key));
     }
    }
    if(process.env.PLOTS&&high&&id===6&&!process.env.BASE)console.log('Sun tracking',await p.evaluate(()=>checkSunflowers()));
    if(process.env.TREELINE&&high&&id===6&&!process.env.BASE)
     console.log('Treeline',JSON.stringify(await p.evaluate(()=>checkTreeline())));
    if(process.env.SKY&&!high)console.log('Chase & sky gardens',id,await p.evaluate(()=>[checkChase(),checkSky()]));
    assert.deepEqual(errors,[]);
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,700));process.exitCode=1});
