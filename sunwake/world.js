// The celestial sphere uses the chart compass (+X east, -Z north).
// Store visibility separately from weather and local quest lighting.
function flightSky(U,phase){
 const hour=phase*TAU/360,arc=33*PI/180;
 const x=-sin(hour),y=sin(arc)*cos(hour),z=-cos(arc)*cos(hour);
 U.skySun.value.set(x,y,z,ramp(-.072,.038,y));
 U.skyMoon.value.set(-x,-y,-z,ramp(-.012,-.178,y));
 // The shadow camera must stay above the horizon. While both discs are
 // below the skyline, soften shadows and pass the light to the moon.
 const key=2*ramp(-.17,-.025,y)-1,soft=1-key*key;
 U.sunDir.value.set(x*key,max(.085,abs(y))+.44*soft,z*key-.065*soft).normalize();
 U.shadowFade.value=1-.91*soft;
}
function makeWorld(){
 const T=window.THREE,el=$('#world');
 if(!T||!el.getContext('webgl2',{antialias:true,alpha:false}))return null;
 const renderer=new T.WebGLRenderer({canvas:el,antialias:true,alpha:false,powerPreference:'high-performance'});
 // Story shots start on a long boom. In free flight the near plane
 // follows the shorter chase distance, including inside shop doors.
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,2.25,650),mirror=camera.clone();
 const sky=seaLight(T,camera),{U}=sky;sky.quality=0;sky.fieldScale=1;
 const partMeadow=grassTrail(T,U);
 U.meadowWind={value:new T.Vector2()};
 Object.assign(sky.terrain.uniforms,{grassWake:U.grassWake,wakeCentre:U.wakeCentre});
 // Refresh transforms once for the three views of the same frame.
 scene.autoUpdate=false;
 sky.skyDome.layers.enable(2);
 const lightPass=finishLight(T,renderer,U,scene);
 // Submit the expensive shared shaders before building the coastline.
 // Do this only with the parallel compiler. The fallback follows the
 // ordinary Three compilation path, with optional effects warmed at idle.
 const parallel=!!renderer.getContext().getExtension('KHR_parallel_shader_compile');
 function prelink(work){
  renderer.debug.prelinkOnly=true;
  try{work()}finally{renderer.debug.prelinkOnly=false}
 }
 // Three keys even unlit custom programs by the light counts of their
 // pass. Match the main camera's sun and hemisphere. Reflections and
 // postprocessing have neither. Never reparent a live scene object.
 const litStage=new T.Group();
 litStage.add(new T.DirectionalLight(),new T.HemisphereLight());
 function compileLit(part){
  litStage.children.push(part);
  try{renderer.compile(litStage,camera)}finally{litStage.children.pop()}
 }
 if(parallel)prelink(()=>{
  const shaders=new T.Group(),geometry=new T.BufferGeometry();
  for(const m of [sky.terrain,sky.rock,sky.alpine,sky.foliage,sky.shop,sky.enamel,sky.bright]){
   shaders.add(new T.Mesh(geometry,m));
  }
  compileLit(shaders);compileLit(sky.skyDome);compileLit(sky.sea);
  renderer.compile(sky.skyDome,camera);
  const reflected=new T.Group();
  for(const m of [sky.terrain,sky.rock,sky.bright])reflected.add(new T.Mesh(geometry,m));
  renderer.compile(reflected,camera);
  lightPass.prelink();
 });
 const reflection=new T.WebGLRenderTarget(500,300,{depthBuffer:true});
 reflection.depthTexture=new T.DepthTexture(500,300,T.UnsignedIntType);
 const glider=makeGlider(T,sky),whale=whaleRig(T,sky),motherWhale=whaleRig(T,sky,true),hoops=gates(T,sky);
 // At the tip of a Swoop the paper is centimetres from the lens. Giving
 // the entire coast that near plane loses almost five bits of depth.
 // Dolly just the paper and wake along their view rays for the colour
 // pass. The camera, projected wingspan and physical wing tips stay put.
 const paperView=new T.Matrix4();
 function projectPaper(part){
  if(part.isMesh)part.matrixWorld.premultiply(paperView);
 }
 // The sea reflects the landscape and characters. Keep all objective
 // geometry out of the mirror so a reflection can never look playable.
 const objectives=new T.Group(),thread=routeThread(T,objectives),threadLight=lightThread(T,objectives,U);
 const preflight=[];
 // The water garden can first enter view mid-flight. Link its shader
 // with the other lit materials, but defer painting the atlas until then.
 sky.lotus=lotusPaint(T,sky);
 const gardenShader=new T.Mesh(new T.BufferGeometry(),sky.lotus);
 if(!parallel)preflight.push(gardenShader);
 const cockpit=new T.Group(),wakeLines=makeWakeLines(T,scene,preflight),ringWake=makeRingWake(T,objectives);
 scene.add(cockpit);
 cockpit.add(camera,mirror,glider.fuselage,whale.actor,motherWhale.actor);
 const cast=troupe(T,cockpit,sky,camera),flightCast=troupe(T,scene,sky),air=makeAir(T,scene,U,preflight);
 // Compile optional materials in separate idle slots. An immediate
 // start can submit the rest without blocking on their uniform lists.
 let castPrimed=false;
 function warmEffect(){
  if(preflight.length)compileLit(preflight.shift());
  else if(!castPrimed){compileLit(flightCast.prime());castPrimed=true}
 }
 function prime(){
  if(castPrimed)return;
  const all=()=>{while(!castPrimed)warmEffect()};
  if(parallel)prelink(all);else all();
 }
 function idleEffect(){
  if(mode!=='home'||castPrimed)return;
  if(parallel)prelink(warmEffect);else warmEffect();
  if(!castPrimed)window.requestIdleCallback(idleEffect);
 }
 let idleQueued=false;
 const sun=new T.DirectionalLight(0xffedcf,1.24);
 const skyGlow=new T.HemisphereLight(0xfff3ff,0xff9e9f,.72);
 objectives.add(...hoops.map(o=>o.group));
 scene.add(sky.skyDome,sky.sea,sun,skyGlow,objectives);
 const group=new T.Group();scene.add(group);
 const theatre=skyTheatre(T,scene,sky),flutter=paperFlock(T,scene),lanterns=festivalLights(T,scene);
 // Bake sunlight for the current reach. Keep the depth grid aligned locally
 // even as the direction of the sun changes over the course of the day.
 const smallScreen=matchMedia("(pointer: coarse)").matches;
 let size=smallScreen?1024:1536;
 // The depth pages alternate at the original update rate. Neither pass
 // needs colour, so keep only a single byte for each colour attachment.
 function shadowPage(n){
  return new T.WebGLRenderTarget(n,n,{format:T.RedFormat,minFilter:T.NearestFilter,
   magFilter:T.NearestFilter,depthTexture:new T.DepthTexture(n,n)});
 }
 // Give each cascade room on the sunward side for towers and hills well
 // beyond the receivers. Keep the fine map's texel size and world bias.
 function sunBand(radius,depth,n,current,previous,matrix,prior,weight){
  const view=new T.OrthographicCamera(-radius,radius,radius,-radius,2,depth*2+2);
  view.layers.set(1);
  return {view,depth,page:shadowPage(n),history:shadowPage(n),current,previous,matrix,prior,weight};
 }
 const fine=sunBand(58,190,size,U.shadowMap0,U.shadowMap1,U.shadowVP,U.previousSun,U.shadowMix);
 const wide=sunBand(176,304,smallScreen?640:1024,U.wideMap,U.oldWideMap,U.wideVP,U.oldWideVP,U.wideMix);
 let blendTime=0;
 const depthMaterial=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false});
 const centre=new T.Vector3(),lightAxis=new T.Vector3(),shadowTarget=new T.Vector3();
 let anchor=-Infinity,shadowTime=0,lastSpray=-1;
 const wideCentre=new T.Vector3(),wideAxis=new T.Vector3(),gridPoint=new T.Vector3();
 let wideTime=-Infinity,wideBlend=0;
 function bakeSun(band,blend){
  const {view:lightView,page:last,history,depth,current,previous,matrix,prior,weight}=band;
  const size=history.width;
  band.page=history;band.history=last;
  prior.value.copy(matrix.value);
  previous.value=blend?last.depthTexture:history.depthTexture;
  weight.value=blend?0:1;
  lightView.position.copy(shadowTarget).addScaledVector(U.sunDir.value,depth+2);
  lightView.lookAt(shadowTarget);
  lightView.updateMatrixWorld(true);
  // Snapping the world origin lets the grid sweep across distant woods
  // as the sun turns. The new centre projects to (0,0) before the offset.
  // Preserve its sub-texel position on the old page, shifting by whole
  // texels during flight. Discard the old grid after jumps and resizes.
  const m=lightView.projectionMatrix.elements;
  if(blend){
   gridPoint.copy(shadowTarget).applyMatrix4(prior.value).multiplyScalar(size*.5);
   m[12]=(gridPoint.x-round(gridPoint.x))*2/size;
   m[13]=(gridPoint.y-round(gridPoint.y))*2/size;
  }else m[12]=m[13]=0;
  lightView.projectionMatrixInverse.copy(lightView.projectionMatrix).invert();
  scene.overrideMaterial=depthMaterial;
  renderer.setRenderTarget(band.page);
  renderer.render(scene,lightView);
  scene.overrideMaterial=null;
  // The crowns use their own perforated depth material. Retain the
  // terrain depth already drawn into the light's buffer.
  const clear=renderer.autoClear;
  renderer.autoClear=false;lightView.layers.set(3);
  renderer.render(scene,lightView);
  renderer.autoClear=clear;lightView.layers.set(1);
  current.value=band.page.depthTexture;
  matrix.value.multiplyMatrices(lightView.projectionMatrix,lightView.matrixWorldInverse);
 }
 // The broad shadows move slowly. Schedule them between fine updates, never
 // on camera turns. Refresh both immediately after a warp or a daylight cut.
 function scheduleSun(road){
  const dir=U.sunDir.value,reset=!Number.isFinite(anchor)||time<shadowTime;
  if(reset)shadowTime=-Infinity;
  sky.refreshShadows=reset||time-shadowTime>=.095+sky.quality*.038||
   (g.coast?(g.coast.x-centre.x)**2+(g.coast.s+centre.z)**2>16*16:abs(road-anchor)>=13)||
   lightAxis.dot(dir)<.999;
  if(abs(road-anchor)>=13)anchor=round(road/16)*16;
  if(g.coast)shadowTarget.set(g.coast.x,2,-g.coast.s);
  else{
   const at=channel(anchor+29,country);
   shadowTarget.set(at.x,2,-at.s);
  }
  const shift=wideCentre.distanceToSquared(shadowTarget),align=wideAxis.dot(dir);
  const cut=reset||time<wideTime||shift>48*48||align<.999;
  const age=time-wideTime;
  sky.refreshWide=cut||age>2||(!sky.refreshShadows&&age>.32&&
   (shift>14*14||align<.999997||age>1.1+.35*sky.quality));
  if(sky.refreshWide)wideBlend=cut?0:.28;
 }
 function sunlight(){
  const sunDir=U.sunDir.value;
  if(sky.refreshWide){
   wideTime=time;wideCentre.copy(shadowTarget);wideAxis.copy(sunDir);
   bakeSun(wide,wideBlend);
  }else U.wideMix.value=wideBlend?ramp(0,wideBlend,time-wideTime):1;
  if(!sky.refreshShadows){
   U.shadowMix.value=blendTime?ramp(0,blendTime,time-shadowTime):1;
   return;
  }
  const elapsed=time-shadowTime;
  shadowTime=time;
  blendTime=elapsed>0&&elapsed<.26&&centre.distanceToSquared(shadowTarget)<18*18&&lightAxis.dot(sunDir)>.999?
   (.095+.038*sky.quality)*.83:0;
  centre.copy(shadowTarget);lightAxis.copy(sunDir);
  sky.ridges?.cast(renderer,centre.x,centre.z);
  bakeSun(fine,blendTime);
 }
 const wingFlight=flightPartners(T,scene,sky,camera);
 const roads=countryLanes(T,sky,scene);
 const interiors=shopFurnishings(T,sky,scene);
 const closePlants=fieldStudy(T,sky,scene,camera),residents=townLife(T,sky,scene,camera);
 const bellsong=bellsongWood(T,sky,scene,camera);
 // Looking back over the trees can be the first time a resident is
 // visible. Upload the two existing costume plates separately within the
 // loader's frame budget so they don't both stall the first such draw.
 const wardrobe=sky.residentPaint.uniforms;
 let nextPlate=0;
 function prepareWardrobe(){
  if(!daybreak.active||nextPlate>=2||!wardrobe.readyToDress.value)return;
  renderer.initTexture((nextPlate++?wardrobe.silk:wardrobe.faces).value);
 }
 const cities=magicMail(T,sky,scene),meadows=meadowLife(T,sky,scene),highGarden=windGardens(T,scene,sky);
 const expressLine=makeRailway(T,scene,sky);
 const visitors=bayVisitors(T,scene,sky,objectives);
 const ranges=new T.Group();scene.add(ranges);
 if(parallel)prelink(()=>{
  // Warm silhouettes and grass even when hidden by the title camera.
  // Use the same materials as the live scene, never a second animal rig.
  const batch=new T.Group(),seen=new Set();
  scene.traverse(o=>{
   if(!o.material?.isShaderMaterial||seen.has(o.material))return;
   seen.add(o.material);
   const sample=new T.Mesh(o.geometry,o.material);
   if(o.isInstancedMesh){
    sample.isInstancedMesh=true;sample.instanceColor=o.instanceColor;
   }
   batch.add(sample);
  });
  batch.add(new T.Mesh(new T.BufferGeometry(),sky.residentPaint),gardenShader);
  compileLit(batch);
  // Extra companion programs share the renderer cache. Delay their links
  // until after the first paint so they cannot queue ahead of the title.
  const palette=Object.values(animalBooks)[0];
  for(const material of [pearlPaint(T,sky).paint,squallSilk(T,sky),storyDye(T,sky,palette).paint]){
   preflight.unshift(new T.Mesh(new T.BufferGeometry(),material));
  }
 });
 let family,previousSea=-1,country=-1,camD=7,outer,pending,climate;
 // Keep at most one incoming coast. Spread geometry and height sampling
 // over the approach instead of building a whole zone on the seam.
 function warmCoast(e){
  if(!e||edgeDistance(e.x,e.s)<-32)return;
  const p=surveyPosition(e),sn=sin(e.heading),cs=cos(e.heading);
  let target,best=325;
  for(const o of origins)if(o.id!==region.id){
   const d=oceanDistance(p.x,p.s,o);
   if(d<best&&((o.x-p.x)*sn+(o.s-p.s)*cs>0||d<150)){best=d;target=o.id}
  }
  if(target!=null)prepareRegion(target,2);
 }
 function prepareRegion(target,budget=0,progress){
  if(family?.bay&&family.id===target)return true;
  if(pending?.id!==target){
   const sea=waters[target];
   pending?.build.return();
   pending={id:target,build:archipelago(T,sky,sea.book,true,sea,!progress,progress)};
  }
  const deadline=performance.now()+budget;
  if(progress)prepareWardrobe();
  do{
   if(!pending.result?.done)pending.result=pending.build.next();
   else if(budget>=5&&outer&&!pending.ready){
    pending.cache??={horizon:new Map(),tiles:new Map()};
    pending.preview??=outer.preview(target,pending.cache);
    pending.ready=pending.preview.next().done;
    if(pending.ready)pending.preview=null;
   }else break;
  }while(budget&&performance.now()<deadline);
  return pending.result.done;
 }
 function switchTo(book){
  const bay=mode==='home'||!!g.bay;
  if(country===book.index&&family.bay===bay)return;
  if(family){
   group.traverse(m=>{
    if(!m.geometry)return;
    m.geometry.dispose();
    if(m.material.userData.placards)m.material.map?.dispose();
    if(m.material!==sky.bright&&m.material!==sky.rock&&m.material!==sky.alpine&&m.material!==sky.shop&&m.material!==sky.enamel&&m.material!==sky.tideglass&&m.material!==sky.foliage)m.material.dispose();
   });
   group.clear();
  }
  country=book.index;
  const warm=bay&&pending?.id===region.id?pending:null;
  if(!warm)pending?.build.return();
  const work=warm?.build||archipelago(T,sky,book,bay);
  let result=warm?.result;
  while(!result?.done)result=work.next();
  family=result.value;pending=null;
  ranges.visible=bay;
  mirror.layers.set(bay?2:0);
  if(bay)sky.survey();
  climate=g.bay?.approach!=null?{at:time,chill:U.chill.value,palette:U.palette.value.clone(),haze:U.haze.value}:null;
  U.bay.value=bay?1:0;
  if(bay){
   // The terrain grid is a memo of the deterministic world function.
   // Retain the last coast for a quick return and release older grids.
   for(const r of waters)if(r!==region&&r.id!==previousSea)r.ground=null;
   previousSea=region.id;
   outer??=highlands(T,sky,ranges,region.id);outer.rebase(region.id);family.outer=outer;
   if(warm?.cache)outer.accept(warm.cache);
  }
  group.add(...family.retreats,...family.gardens,...family.towns,...family.peaks,...family.isles.map(v=>v.group),...family.crossings,...family.falls);
  group.traverse(o=>{
   if(o.material&&!o.material.transparent&&!o.material.userData.foliage&&!o.userData.skipSunCast)o.layers.enable(1);
  });
  anchor=-Infinity;
 }
 let edgeRest=false;
 function fitScenery(){
  const {width,height}=renderer.domElement;
  U.rasterHeight.value=max(1,height);
  lightPass.resize(width,height,!sky.quality&&!edgeRest);
 }
 let story;
 function resize(){
  const width=g.bay?.firstPost?el.clientWidth:w,height=g.bay?.firstPost?el.clientHeight:h;
  // Resolve subpixel bridge cables and brass in the opaque pass. Native
  // retina phones already have this coverage, so keep their pixel cap.
  const retina=matchMedia('(pointer: coarse)').matches;
  const ratio=min(retina?dpr:max(dpr,1.24),1.75,sqrt((retina?2030000:2300000)/(width*height)))*[1,.88,.76][sky.quality];
  renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);
  fitScenery();
  const scale=ratio*[.49,.4,.32][sky.quality];
  reflection.setSize(max(1,round(width*scale)),max(1,round(height*scale)));
  U.ratio.value=width/height;
  camera.aspect=mirror.aspect=width/height;camera.updateProjectionMatrix();mirror.updateProjectionMatrix();
 }
 const p=new T.Vector3();
 function project3(p){
  p.project(camera);
  return {x:w*(.5+p.x*.5),y:h*(.5-p.y*.5)};
 }
 const seatCamera=new T.PerspectiveCamera(36,1,.04,650),teaTarget=new T.Vector3();
 function teaLens(unit){
  const dt=quiet?8:time-teaVisit.at,dist=1.335+.44*(1-ramp(.05,2.71,dt))+.027*sin(1.1*dt);
  const offset=teaVisit.look+=.1*(teaVisit.aim-teaVisit.look);
  const side=.178+.113*sin(.593*dt)+offset*.37;
  seatCamera.aspect=w/h;
  // Leave room for the paw on the near sill at both ends of the orbit.
  seatCamera.fov=2*Math.atan(.361/max(.53,min(1,w/h)))*180/PI;
  seatCamera.position.set(-1.484+side*dist,1.891+.066*cos(.75*dt),.66+dist).applyMatrix4(unit.matrixWorld);
  teaTarget.set(-1.472,1.719,.626).applyMatrix4(unit.matrixWorld);
  seatCamera.lookAt(teaTarget);
  seatCamera.updateProjectionMatrix();seatCamera.updateMatrixWorld(true);
  return seatCamera;
 }
 function draw(a){
  const post=g.bay?.firstPost;
  if(post){
   story??=storybook(T,sky);
   if(post.page===1||post.page>=7){story.nursery(renderer,post,camera.aspect);return}
  }
  if(daybreak.active)prepareWardrobe();
  if(!idleQueued&&window.requestIdleCallback){
   idleQueued=true;window.requestIdleCallback(idleEffect);
  }
  const l=g.level,book=books[l?.b||0];
  switchTo(book);
  const {high,viewX:camX,viewY:camY,frame:f,road,bank:tilt,cs,sn}=a.path;
  camD=a.path.D;
  const home=a.home,horizon=a.horizon/h;
  // Only the flight rig advances. The scenery and gates live in world space.
  cockpit.position.set(f.x,0,-road);cockpit.rotation.y=-f.angle;
  const dip=a.path.dip||0,boom=a.path.boom??camD;
  camera.position.set(camX,camY,boom);camera.rotation.set(-dip,0,tilt);
  mirror.position.set(camX,-camY,boom);mirror.rotation.set(dip,0,-tilt);
  // Leave room for the raised wing as the eye crosses the trailing edge.
  const wingClip=a.closeUp?.055:g.bay?min(.73*camD,max(.36*camD,camD-1.035*paperScale)):2.25;
  const clip=g.bay&&a.path.close>0&&!a.closeUp?min(a.path.near??Infinity,max(min(.105,.86*camD),wingClip)):
   min(a.path.near??Infinity,wingClip);
  if(camera.near!==clip){
   camera.near=mirror.near=clip;
   camera.updateProjectionMatrix();mirror.updateProjectionMatrix();
   U.clipRange.value.x=clip;
  }
  camera.projectionMatrix.elements[8]=mirror.projectionMatrix.elements[8]=a.closeUp?1-2*a.x/w:0;
  camera.projectionMatrix.elements[9]=2*horizon-1;
  mirror.projectionMatrix.elements[9]=1-2*horizon;
  U.planeHigh.value=high;
  const origin=family.bay?origins[region.id]:null;
  U.chartOffset.value.set(origin?.x||0,-(origin?.s||0));
  sky.sea.position.set(family.bay?f.x:0,0,-road);
  const birdsEye=g.coast?ramp(8,20,high):ramp(.54,.95,g.alt);
  U.roaming.value=g.coast?1:0;
  U.clock.value=quiet?0:seaTime();U.mile.value=road;U.night.value=mode==='home'&&!teaVisit?.33+(quiet?0:.072*sin(time*.109)):g.N;
  U.skies.value=birdsEye;air(road,country);U.palette.value.set(book.color);U.haze.value=book.index?.8:.1;
  U.gust.value=abs(g.wind);U.chill.value=book.index===actTwo?.99:['ice','lily','bridge'].includes(book.landmark)?.94:(book.index%6)*.138;
  if(family.bay)U.chill.value=[0,.16,.98,.76,.28,.64,.06,.96,.86,.73][region.id];
  const front=g.bay?.front;
  U.shelf.value.set(front?.x||0,front?.z||0,front?.cover||0,front?.breaks||0);
  U.storm.value=g.bay?(front?.cover||0):max(g.gale||0,l?.boss?.7:l?.biome==='rain'||l?.weather==='rain'?.64:0);
  // Keep the sign of the bay's crosswind. Rain strengthens the passing
  // waves even beyond the small area where gusts steer the glider.
  valleyWind(U,U.clock.value,family.bay?region.id:book.index,quiet);
  if(quiet)U.meadowWind.value.set(0,0);
  else U.meadowWind.value.set(.52*clamp(g.wind,-1,1),1+.48*U.storm.value+.35*min(1,U.gust.value));
  if(climate){
   const amount=ramp(0,4.5,time-climate.at);
   U.chill.value=mix(climate.chill,U.chill.value,amount);
   U.haze.value=mix(climate.haze,U.haze.value,amount);U.palette.value.lerp(climate.palette,1-amount);
   if(amount===1)climate=null;
  }
  if(g.bay){
   flightSky(U,g.bay.phase);
   if(front)U.shadowFade.value*=1-front.cover*(.83-.37*front.breaks);
  }
  else{
   // The opening vista and story shots have their own art-directed skies.
   const skyX=family.bay?region.dock.heading*.86+.245:book.index?.094*sin(book.index*1.83):.115;
   const az=skyX/.866,el=Math.atan((.075+.156*U.bay.value+.013*birdsEye)/.866);
   U.sunDir.value.set(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
   const dir=U.sunDir.value;
   U.skySun.value.set(dir.x,dir.y,dir.z,1);
   U.skyMoon.value.set(sin(az+.223)*.969,.246,-cos(az+.223)*.969,ramp(.38,.943,g.N));
   U.shadowFade.value=1;
  }
  sun.position.copy(U.sunDir.value);
  const wood=g.bay&&woodWalks[region.id];
  U.clearing.value=wood?ramp(28,14,abs(g.coast.x-wood.x))*ramp(72,43,abs(g.coast.s-wood.s-9))*ramp(24,12,g.coast.y-wood.y):0;
  if(U.clearing.value>0&&U.openingsWorld.id!==region.id){
   U.openingsWorld.id=region.id;
   for(let i=0;i<5;i++){
    const s=i*12.3-10.4,dx=.08*s+1.36*sin(i*4.72+1.15);
    U.openingsWorld.value[i].set(wood.x+dx,localGround(region.id,wood.x+dx,wood.s+s),-wood.s-s);
   }
  }
  if(g.bay)warmCoast(g.coast);
  // Chunks are recycled only behind the eye and beyond the distant haze.
  family.place(road,!!g.coast);
  if(family.bay){visibleCoast(family,f);family.outer.update(f.x,f.s)}
  const viaduct=family.crossings[0];
  const previewTrain=expressLine(family,f);
  if(!g.bay&&!previewTrain){
   viaduct.userData.driveTrain(time,viaduct.userData.station-road);
  }
  if(time-lastSpray>.1){lastSpray=time;fallsSound(family.falls,f,offCourse()?0:g.x)}
  for(const mark of family.gardens)if(mark.visible)mark.userData.turn?.(quiet?0:time);
  if(g.bay)for(const room of family.retreats)if(room.visible)room.userData.animate(g.bay,quiet?0:time);
  for(const town of family.towns)if(town.visible)town.userData.move(time);
  for(const item of family.isles){
   if(!item.group.visible)continue;
   const {spin,offset}=item;
   for(const [part,axis,speed] of spin){
    if(axis==='lift')part.position.y=speed+.521*sin(time+offset);
    else if(axis==='nod'){
     part.rotation.z=.194*sin(time*.913+speed);
     part.rotation.x=.394+.105*cos(time*.891+speed);
    }else if(axis==='moor'){
     part.position.y=.072*sin(time*1.65+speed);
     part.rotation.z=.076*sin(time*1.27+speed);
     part.rotation.x=.065*sin(time*1.584+offset);
    }else part.rotation[axis]=time*speed;
   }
  }
  // Camera and projected HUD positions use the same focal length and origin.
  glider.livery(g.bay?.gilded);
  const plane=glider.fuselage;
  plane.visible=!a.closeUp&&mode!=='story'&&!(mode==='won'&&g.scene);
  // Open flight puts the plane directly in the world. The boom can orbit
  // or lag the heading without carrying the paper through a turn.
  const parentRig=g.bay?scene:cockpit;
  if(plane.parent!==parentRig)parentRig.add(plane);
  if(g.bay)plane.position.set(g.coast.x,g.coast.y,-g.coast.s);
  else plane.position.set(a.path.px,high,0);
  plane.scale.setScalar(a.s/a.sx);
  const bank=-a.bank+.153*home;
  plane.rotation.order='YXZ';
  plane.rotation.set(.434+.144*home+.225*g.pitch-.68*dip,-.39*home-.165*g.roll,bank);
  const attitude=g.bay&&g.coast?.attitude;
  if(g.bay){
   // Roll around the crease itself, independent of the chase camera.
   plane.rotation.set(attitude?.pitch||0,-g.coast.heading,bank);
   plane.rotateX(-glider.creasePitch);
  }
  if(attitude){
   glider.sails.forEach((m,i)=>{
    const load=(i?1:-1)*(.012*attitude.leanRate+.42*attitude.buffet);
    const flutter=quiet?0:(.016+.023*g.slip+.036*g.gale)*sin(time*(8+i)+g.coast.miles*.64+i);
    glider.flex(m,i,clamp(attitude.bend+load+flutter,-.094,.305));
   });
  }else glider.sails.forEach((m,i)=>glider.flex(m,i,.019+.021*sin(time*4.61)+.027*abs(g.roll)));
  function local(x,y,k=1){
   const dx=(x-w*.5)*k/a.sx,dy=(a.horizon-y)*k/a.sx;
   return [camX+cs*dx-sn*dy,camY+sn*dx+cs*dy];
  }
  if(a.paper){
   const [x,y,s,roll]=a.paper;
   plane.visible=true;
   plane.position.set(...local(x,y),0);
   plane.scale.setScalar(s/a.sx);
   plane.rotation.set(.532,-.065,-roll);
  }
  const face=new T.Vector3(0,0,1),atEye=new T.Vector3();
  function swim(rig,x,y,size,yaw,bank,pitch,joy,depth=0,look=0){
   const k=(camD-depth)/camD,body=rig.actor;
   body.visible=true;body.scale.setScalar(size*k/a.sx);
   if(dip){
    const dx=(x-w*.5)*k/a.sx,dy=(a.horizon-y)*k/a.sx;
    const up=sn*dx+cs*dy;
    body.position.set(camX+cs*dx-sn*dy,camY+up*cos(dip)-k*camD*sin(dip),boom-up*sin(dip)-k*camD*cos(dip));
   }else body.position.set(...local(x,y,k),depth);
   atEye.subVectors(camera.position,body.position).normalize();
   body.quaternion.setFromUnitVectors(face,atEye);
   rig.swim(time,joy,yaw,bank,pitch,look);
  }
  const pip=whale.actor;
  const parent=mode==='fly'?scene:cockpit;
  if(pip.parent!==parent)parent.add(pip);
  if(motherWhale.actor.parent!==parent)parent.add(motherWhale.actor);
  pip.visible=motherWhale.actor.visible=false;
  if(a.pup)swim(whale,...a.pup);
  if(a.mother)swim(motherWhale,...a.mother);
  else if(mode==='fly'&&g.id==='home'&&g.t>2){
   const m=motherWhale.actor,rise=ramp(2,9,g.t);
   const p=station(g.road*depthUnits+9+2*cos(time*.81),3.84+.89*sin(time),book.index);
   m.visible=!g.coast||seaRoom(g.coast.chart,p.x,-p.z,2.5);m.scale.setScalar(.94);
   m.position.set(p.x,mix(-1.6,.16+.04*sin(2*time),rise),p.z);
   m.rotation.set(.081*cos(time),-p.angle,.06*sin(time),'YXZ');
   motherWhale.swim(time,.17,-.84+.67*sin(.84*time),0,.08,-.4);
  }
  lanterns(road);
  flutter(g.coast);cast.hide();flightCast.hide();companionModels.clear();
  if(mode==='fly'&&g.coast){
   for(const p of Object.values(g.coast.pals)){
    if(a.closeUp||!p.size)continue;
    let actor;
    if(p.id==='pip'){
     actor=pip;
     pip.visible=true;pip.position.set(p.x,p.y,-p.s);pip.scale.setScalar(p.size);
     pip.rotation.set(p.pitch,-p.heading,p.bank,'YXZ');
     // Pip's model points along -X. Let him peek back over one fin.
     whale.swim(time,p.joy,-PI*.5-p.glance,0,.046,-.7);
    }else actor=flightCast.put(p.id,p.x,p.y,-p.s,p.size,p.heading+p.glance,p.bank,p.joy,p.key,p.pitch,p);
    if(g.bay&&companionKeys.includes(p.key))companionModels.set(p.key,actor);
   }
   routeCast(flightCast);
  }
  if(inScene()||a.pearl){
   const actor=(who,x,y,s,roll,key=who,depth=0,yaw=.31*Math.sign(a.x-x),joy=g.joy)=>{
    const k=(camD-depth)/camD;
    cast.put(who,...local(x,y,k),depth,k*s/a.sx,yaw,roll,joy,key);
   };
   if(inScene())dance(a,actor);
   if(a.pearl){
    const v=a.pearl;actor('seal',v.x,v.y,v.s,v.angle,'pearl',.49,.311,v.happy);
   }
  }
  let index=0;
  visitors(g.bay,flightCast,whale,motherWhale);
  if(g.bay){
   for(const p of g.bay.rings)if(bayPointActive(g.bay,p)&&hypot(f.x-p.x,road-p.s)<72){
    const {group,lit,hint}=hoops[index++];
    group.position.set(p.x,p.y,-p.s);group.rotation.y=-p.angle;
    group.scale.setScalar(1.91);group.visible=lit.visible=true;hint.visible=false;
   }
  }else if(mode==='fly')for(let i=g.idx,end=visibleRouteEnd();i<end;i++){
   const obj=target(g.path.line[i],g.t),z=obj.z-g.dist;
   if(z>107||encounter(obj)||['star','fork'].includes(obj.kind))continue;
   for(const sign of obj.kind==='twin'?[1,-1]:[1]){
    const {group,lit,hint}=hoops[index++];
    const pt=gatePlace(a,obj,sign);
    if(offCourse()&&hypot(pt.x-f.x,pt.z+road)>78){index--;continue}
    group.position.set(pt.x,pt.y,pt.z);
    group.rotation.y=-pt.angle;
    group.scale.setScalar(radius);group.visible=true;
    lit.visible=i===g.idx;hint.visible=!lit.visible;
   }
  }
  while(index<hoops.length)hoops[index++].group.visible=false;
  theatre(a,book);ringWake(a);thread();
  cockpit.updateMatrixWorld(true);
  locate.ribbon=threadLight();
  const eye=camera.matrixWorld.elements;
  locate.eye.x=eye[12];locate.eye.y=eye[13];locate.eye.s=-eye[14];
  if(g.bay)plane.updateMatrixWorld(true);
  a.wingTracks=wakeLines(glider,camera,g.coast?g.coast.miles:road,camD,home,wingClip);
  p.setFromMatrixPosition(plane.matrixWorld);
  U.skimmer.value.set(p.x,p.z,f.sine,-f.c);
  partMeadow(p,g.bay?.grassTime??0,g.bay&&!home?region.id:null,mode==='fly'&&plane.visible&&!a.paper);
  // The chase target is at negative view Z. During a portrait, send the
  // positive distance to the speaker instead so foliage clears the shot.
  U.pilotView.value.set(0,0,a.closeUp?camD:0);
  if(g.bay&&plane.visible)U.pilotView.value.copy(p).applyMatrix4(camera.matrixWorldInverse);
  U.skim.value=plane.visible&&!a.paper&&!home?ramp(.2,.045,g.alt):0;
  wingFlight();highGarden();cities();meadows();roads();interiors(g.bay,g.coast);
  scene.updateMatrixWorld();
  if(mode==='home'&&!teaVisit){
   const train=previewTrain||viaduct.userData.train;
   if(train.visible)for(const car of train.children)if(car.visible&&car.isGroup){
    titleTargets.train.push(project3(p.set(0,1.54,0).applyMatrix4(car.matrixWorld)));
   }
  }
  const lens=post?story.frame(post,camera,plane):teaVisit?teaLens(sky.writingDesk):camera;
  if(!post||post.page===6){
   const sill=family.bay&&region.id===0&&g.coast?nurserySill():null;
   const viewer=lens.matrixWorld.elements;
   const dist=sill?hypot(viewer[12]-sill.x,viewer[13]-sill.y,viewer[14]+sill.s):Infinity;
   if(dist<(story?72:60)){
    story??=storybook(T,sky);
    story.windowView(renderer,scene,sill,viewer,dist,post);
   }else if(story&&!post){story.dispose();story=null}
  }
  const toast=teaVisit?time-teaVisit.toast:10;
  U.salute.value=ramp(0,.56,toast)*ramp(2,1.1,toast);
  const atDesk=teaVisit||post&&post.page>=2&&post.page<=5;
  U.focusTea.value=atDesk&&sky.writingDesk?sky.writingDesk.scale.x:0;
  U.clipRange.value.x=lens.near;
  // In free flight use actual movement since the last page. Crossing
  // the story camera's fixed grid mustn't interrupt a blend mid-flight.
  scheduleSun(road);
  closePlants();residents(lens);
  bellsong(family.bay&&region.id===0?g.coast:null);
  sunlight();
  sky.drawPool(renderer,lens);
  if(family.bay)lightPass.prepare(scene,lens,mode==='fly'&&plane.visible&&!teaVisit&&g.bay?g.coast:null);
  // Look up from the mirrored eye and flip that image only in the water.
  sky.sea.visible=objectives.visible=false;
  renderer.setRenderTarget(reflection);renderer.render(scene,mirror);
  sky.sea.visible=objectives.visible=true;U.reflection.value=reflection.texture;U.reflectedDepth.value=reflection.depthTexture;
  if(teaVisit)plane.visible=false;
  if(clip>wingClip&&plane.visible&&lens===camera){
   const k=clip/wingClip;
   paperView.makeScale(k,k,k).setPosition((1-k)*eye[12],(1-k)*eye[13],(1-k)*eye[14]);
   plane.traverse(projectPaper);
   for(const {ribbon} of a.wingTracks)projectPaper(ribbon);
   U.paperDistance.value=1/k;
   try{lightPass.render(scene,lens)}
   finally{
    U.paperDistance.value=1;
    plane.updateMatrixWorld(true);
    for(const {ribbon} of a.wingTracks)ribbon.updateMatrixWorld(true);
   }
  }
  else if(family.bay)lightPass.render(scene,lens);
  else{renderer.setRenderTarget(null);renderer.render(scene,camera)}
  if(plane.visible&&!post){
   if(attitude&&g.slip>0&&!quiet){
    const cp=cos(attitude.pitch);
    p.set(sin(attitude.heading)*cp,sin(attitude.pitch),-cos(attitude.heading)*cp);
    a.vanish=project3(p.multiplyScalar(40).add(atEye.setFromMatrixPosition(camera.matrixWorld)));
   }
   a.ends=glider.tips.map((tip,i)=>project3(glider.sails[i].localToWorld(p.copy(tip))));
   for(const [i,e] of a.ends.entries()){
    const d=i?1:-1,len=u*(.45+home*.08),drift=u*(.19*d-.42*g.roll-.57*home);
    if(!quiet&&home>0){
     alpha(home);
     const trail=linear(e.x,e.y,e.x+drift*.6,e.y+len*.63,'#fff4bbb0','#ffd28200');
     c.beginPath();c.moveTo(e.x,e.y);
     c.quadraticCurveTo(e.x+drift*.18,e.y+len*.41,e.x+drift,e.y+len);stroke(trail,u*.0048);alpha(1);
    }
    glow(e.x,e.y,u*.024,'#ffe576ad');star(e.x,e.y,u*.011,'#fffce5',time*.27);
   }
   if(g.coat){
    const f=.5+.42*sin(time*2.31);
    star(mix(a.ends[0].x,a.ends[1].x,f),mix(a.ends[0].y,a.ends[1].y,f)-.25*a.s,u*.018,'#d5fffe',time*.6);
   }
  }
 }
 function exploreWorld(b,road){
  switchTo(books[b]);family.place(road,true);
  if(!family.chart){
   group.updateMatrixWorld(true);
   family.chart=chartSea(T,family);
  }
  anchor=-Infinity;
  return family.chart;
 }
 // An isolated hitch, pause or background tab never changes quality.
 // Use real frame intervals, separate from the simulation's capped step.
 // Spend sustained headroom on the visible field before growing the
 // expensive inner layers. Keep a dead band between retreat and recovery.
 const targetFrame=1/60,floorFrame=1/30;
 let span=0,late=0,missed=0,frames=0,strain=0,stable=0,pressure=0,fieldTarget=1;
 draw.pace=elapsed=>{
  if(!elapsed||elapsed>.25||document.hidden){
   span=late=missed=frames=strain=stable=pressure=0;return;
  }
  sky.fieldScale=mix(sky.fieldScale,fieldTarget,1-exp(-min(elapsed,.05)*2.4));
  span+=elapsed;frames++;
  if(elapsed>targetFrame+.0018)missed++;
  if(elapsed>.022)late++;
  if(span<.5)return;
  // Distinguish sustained 45-55 Hz from timer jitter or a single stall.
  // Ease secondary foliage first. Keep the eye-level silhouettes intact.
  const mean=span/frames,dropping=missed>frames*.25&&mean>targetFrame+.001;
  const slow=late>frames*.32,fast=late<=frames*.08&&mean<targetFrame+.00085;
  strain=slow?strain+span:0;stable=fast?stable+span:0;
  // At risk of missing 30 Hz, first trade multisampling for headroom.
  // Delay a retry until well after resolution and plant cover recover.
  if(!sky.quality){
   if(!edgeRest&&(mean>floorFrame*.90||strain>=1)){
    edgeRest=true;fitScenery();
   }else if(edgeRest&&stable>=14){
    edgeRest=false;fitScenery();
   }
  }
  pressure=dropping||late>frames*.17?pressure+span:0;
  if(pressure>=1)fieldTarget=max(smallScreen?.68:.76,fieldTarget-span*(slow?.31:.115));
  else if(stable>=2.5){
   const cap=sky.quality?1-.1*sky.quality:smallScreen?1.24:1.32;
   fieldTarget=min(cap,fieldTarget+.052*span);
  }
  span=late=missed=frames=0;
  const tier=clamp(sky.quality+(strain>=(mean>floorFrame?1:2)?1:stable>=9?-1:0),0,2);
  if(tier===sky.quality)return;
  strain=stable=0;sky.quality=tier;
  size=(smallScreen?[1024,896,768]:[1536,1280,1024])[tier];
  fine.page.setSize(size,size);fine.history.setSize(size,size);anchor=-Infinity;
  resize();
 };
 draw.prime=prime;
 draw.explore=exploreWorld;
 draw.prepareRegion=prepareRegion;
 locate.eye={};
 function locate(pt,out={}){
  const q=p.set(pt.x,pt.y,-pt.s).applyMatrix4(camera.matrixWorldInverse);
  out.depth=-q.z;q.applyMatrix4(camera.projectionMatrix);
  out.x=w*(.5+q.x*.5);out.y=h*(.5-q.y*.5);
  return out;
 }
 // Only test nearby speakers. The flight camera shifts its horizon each
 // frame, so derive this ray from the same off-axis projection as locate.
 const picker=new T.Raycaster(),hits=[],sphere=new T.Sphere();
 locate.aim=(x,y)=>{
  const m=camera.projectionMatrix.elements,{origin,direction}=picker.ray;
  origin.setFromMatrixPosition(camera.matrixWorld);
  direction.set((x*2/w-1+m[8])/m[0],(1-y*2/h+m[9])/m[5],-1).transformDirection(camera.matrixWorld);
  picker.near=camera.near;picker.far=camera.far;
 };
 locate.hit=(actor,pad)=>{
  const ray=picker.ray;
  if(actor.height){
   // Keepers are posed on the GPU. Pick the hat/head and coat separately
   // so the space alongside the counter stays available for steering.
   const {x,y,s,height}=actor;
   let best=Infinity;
   for(const [j,r] of [[.86,.325],[.51,.255],[.22,.201]]){
    sphere.center.set(x,y+j*height,-s);sphere.radius=r*height+pad;
    if(ray.intersectSphere(sphere,p)&&p.distanceTo(ray.origin)>picker.near)best=min(best,p.distanceTo(ray.origin));
   }
   return best;
  }
  if(!actor.visible||ray.distanceSqToPoint(actor.position)>16*actor.scale.x**2)return Infinity;
  hits.length=0;
  actor.traverseVisible(o=>{if(o.isMesh)o.raycast(picker,hits)});
  let best=Infinity;
  for(const hit of hits)best=min(best,hit.distance);
  if(best<Infinity||!pad)return best;
  // A small central cushion for fingertips on thin fins and whiskers.
  sphere.center.copy(actor.position);sphere.radius=.59*actor.scale.x+pad;
  return ray.intersectSphere(sphere,p)?p.distanceTo(ray.origin):Infinity;
 };
 return {resize,draw,locate};
}
