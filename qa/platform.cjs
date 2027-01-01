// Render the actual streamed platform and check both sides of its instruments.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
function fixture(){
 const next=requestAnimationFrame;window.requestAnimationFrame=f=>f===tick?0:next(f);
 sound=false;resize();draw();
 window.ready=Promise.all(booksOfPaint.map(i=>i.decode()));
 window.checkMechanism=()=>{
  function check(ok,message){if(!ok)throw Error(message)}
  const call=townCalls.find(a=>a.name==='Honeycomb'),sky=g.bay;
  const {scene}=world.inspect(),board=scene.getObjectByName('Station clock · '+call.name);
  const {position,uv}=board.geometry.attributes,map=board.material.map;
  const original=railClock,phase=sky.phase;
  const tick=delay=>{railClock=call.arrive-delay;board.userData.update()};
  const depth=()=>{
   let far=0;
   for(let j=0;j<position.count;j++)far=max(far,abs(position.getZ(j)));
   return far;
  };
  // Decode the top half of each tile on both sides from the actual mesh.
  function read(expected,boarding=false){
   for(const side of [-1,1]){
    let digits='';
    for(let i=0;i<position.count;i++){
     if(abs(position.getZ(i)-side*2.538)>.001||abs(position.getY(i)-2.815)>.001)continue;
     const u=round(uv.getX(i)*map.image.width),v=round((1-uv.getY(i))*map.image.height);
     if(v===344)check(u===(boarding?404:264),'Wrong arrival panel');
     else{
      check(v===(boarding?248:152),'Wrong flap colour');
      digits+=round((u-264)/64);
     }
     i++;
    }
    check(digits===expected,'Expected '+expected+', saw '+digits);
   }
  }
  const revision=map.version;
  tick(60.15);read('101');
  tick(59.95);tick(59.85);
  check(quiet?depth()<2.55:depth()>2.79,'Hinge motion');
  tick(59.65);read('100');
  check(depth()<2.55,'Leaf did not settle');
  tick(58.7);read('059');
  tick(-.1);read('012',true);
  tick(-11.9);read('001',true);
  tick(-12.2);tick(-12.45);read('148');
  check(map.version===revision,'Timer uploaded a fresh texture');
  sky.phase+=.25;board.userData.update();
  check(map.version===revision+1,'Clock did not advance with daylight');
  sky.phase=phase;railClock=original;board.userData.update();
 };
 window.platformView=([name,eye,focus,delay,minute])=>{
  const id=6;
  if(g.bay?.region.id!==id)bayStart(true,id);
  const call=railCalls.find(a=>a.name===name),p=localPosition(call,id);
  const e=g.coast,h=railway.at(call.distance).y+4;
  Object.assign(g.bay,{launched:true,say:null,pilot:null,quest:null,pin:null,trainView:null,phase:((minute+720)%1440)/4});
  Object.assign(e,p,{y:h,target:h,heading:0,speed:0,vertical:0,aimPitch:0,heldPitch:0,age:11,look:0,turn:0,yaw:0,coach:null,attitude:null});
  railClock=call.arrive-delay;timetableAt=undefined;
  g.N=seaDusk(g.bay);time=6;syncWilds(e);
  for(let j=0;j<24;j++)e.chart.update(e);
  for(let j=0;j<4;j++)draw();
  const {renderer,camera,scene,lightPass,glider}=world.inspect();
  const board=scene.getObjectByName('Station clock · '+name);
  if(!board)throw Error('Missing instruments at '+name);
  const at=(x,y,z)=>board.localToWorld(new THREE.Vector3(x,y,z));
  // Compare the wood itself and the glider's swept volume. A light, clock
  // or painted pane in front of an otherwise open attic must not mask a gap.
  function probe(x,y,z,dx,dy,dz,expected){
   const from=at(x,y,z),delta=at(x+dx,y+dy,z+dz).sub(from),length=delta.length();
   const ray=new THREE.Raycaster(from,delta.clone().normalize(),0,length);
   const mesh=ray.intersectObject(board.parent,true).find(q=>q.object!==board);
   const hit={t:2};
   for(const part of flightChart(id).cells.get(roomCell(from.x,-from.z))||[]){
    if(part.kind==='roof')sweepSpace(part,from.x,-from.z,from.y,delta.x,-delta.z,delta.y,hit);
   }
   // The ray measures the wood. The glider's centre stops a wing radius
   // short on entry from the side, or a sheet clearance above/below.
   const clearance=dy?.052:wingRadius;
   const ok=expected==null?!mesh&&hit.t===2:
    mesh&&abs(mesh.distance-expected)<.135&&abs(hit.t*length+clearance-expected)<.04;
   if(!ok)throw Error('Roof mismatch '+[name,x,y,z,expected,mesh?.distance,hit.t*length]);
  }
  for(const d of [-1,1]){
   for(const z of [-1.46,-.79,.03,.88,1.51]){
    const rise=1.12*(1-abs(z)/2.28);
    for(const t of [.23,.6,.84])probe(6*d,2.92+t*rise,z,-1.3*d,0,0,6-5.304);
    probe(3*d,4.6,z,0,-2,0,4.6-2.92-rise);
   }
   probe(6*d,2.42,0,-2.9*d,0,0,null);
  }
  probe(2.24,2.2,.39,0,1,0,2.84-2.2);
  // Sample finished surfaces on the streamed station, including faces
  // that are only visible from the end of a platform or from above.
  function finish(start,end,expected){
   const from=at(...start),delta=at(...end).sub(from),length=delta.length();
   const ray=new THREE.Raycaster(from,delta.normalize(),0,length);
   const hit=ray.intersectObject(board.parent,true)[0];
   const kind=hit?.object.geometry.attributes.masonry?.getX(hit.face.a);
   if(kind!==expected)throw Error('Finish at '+[name,...start]+' expected '+expected+' got '+kind);
   if(expected===47&&start[1]>end[1]&&hit.face.normal.y<.99)throw Error('Parcel lid faces down');
  }
  for(const d of [-1,1]){
   for(const z of [1.51,-1.55]){
    finish([4.4*d,1,z],[4*d,1,z],19);
    finish([4.4*d,.45,z],[4*d,.45,z],89);
   }
   finish([3.86*d,.28,-.68],[3.3*d,.28,-.68],46);
   finish([1.5*d,1,-.68],[1.5*d,.5,-.68],19);
   finish([3.6*d,.68,-.68],[3*d,.68,-.68],47);
   for(let j=1;j<=3;j++){
    finish([j*d,1.76,-.68],[j*d,.62,-.68],47);
    for(const z of [.1,-1.35])finish([j*d,.68,z],[j*d,.68,-.68],47);
   }
  }
  // Check the centre and the lower part where the old post pierced the dial.
  for(const side of [-1,1])for(const y of [3.26,3.56,3.86,4.16]){
   const from=at(0,y,side*3.2),axis=at(0,y,side*2.5).sub(from).normalize();
   const ray=new THREE.Raycaster(from,axis,0,.8);
   const hit=ray.intersectObject(board.parent,true)[0];
   if(hit?.object!==board)throw Error('Clock obstructed at '+name+' height '+y);
  }
  const lens=camera.clone();
  lens.position.copy(at(...eye));
  lens.lookAt(at(...focus));lens.updateMatrixWorld(true);
  const visible=glider.fuselage.visible;glider.fuselage.visible=false;
  lightPass.prepare(scene,lens,null);
  lightPass.render(scene,lens);
  const url=renderer.domElement.toDataURL('image/jpeg',.96);
  glider.fuselage.visible=visible;
  return {url,gl:renderer.getContext().getError()};
 };
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const mobile=!!process.env.MOBILE;
  const p=await b.newPage({offline:true,viewport:mobile?{width:844,height:390}:{width:1080,height:610},isMobile:mobile,hasTouch:mobile,
   reducedMotion:mobile?'reduce':'no-preference'});
  const errors=[];
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  p.on('console',m=>{if(m.type()==='error'&&/shader|webgl/i.test(m.text()))errors.push(m.text().slice(0,260))});
  const body=require('../sunwake/build.cjs')
   .replace('return {resize,draw,locate};','return {resize,draw,locate,inspect:()=>({renderer,camera,scene,lightPass,glider})};')
   .replace('resize();frame=requestAnimationFrame(tick);',()=> '('+fixture.toString()+')();');
  await p.route('https://platform.test/',r=>r.fulfill({contentType:'text/html',body}));await p.goto('https://platform.test/');
  await p.evaluate(()=>window.ready);
  fs.mkdirSync('output/Sunwake-review',{recursive:true});
  const views={
   front:['Honeycomb',[0,3,7.07],[0,3.2,2.52],70.4,610],
   town:['Honeycomb',[1.9,3.35,-8.12],[0,3.2,-2.52],-4,1127],
   high:['Honeycomb',[-2.9,5.8,8.52],[0,3.2,2.52],14,876],
   post:['Marigold Post',[0,2.3,-7.72],[0,3.2,-2.52],22.6,925],
   gable:['Honeycomb',[8.74,3.65,0],[5,3.22,0],73,905],
   eave:['Honeycomb',[-8.85,2.12,1.08],[-4.8,2.91,0],65,600],
   canopy:['Honeycomb',[2.45,1.55,.3],[-1.5,2.95,.14],46,630],
   platform:['Honeycomb',[6.2,1.59,.16],[-1.5,1.62,.22],35,625],
   parcels:['Honeycomb',[3.98,1.74,.55],[2,1,-.67],32,665],
   counter:['Marigold Post',[-4.54,1.52,-2.74],[-2,.92,-.7],26,765],
   boarding:['Honeycomb',[.64,1.34,.06],[-.54,2.13,2.36],-8,1260],
   ridge:['Marigold Post',[7.61,6.05,2.7],[2.6,3.28,.2],58,650]
  };
  for(const [key,args] of Object.entries(views)){
   const {url,gl}=await p.evaluate(view=>platformView(view),args);
   if(key==='front')await p.evaluate(()=>checkMechanism());
   assert.equal(gl,0);assert.deepEqual(errors,[]);
   fs.writeFileSync('output/Sunwake-review/'+(process.argv[2]||'platform')+'-'+key+'.jpg',Buffer.from(url.split(',')[1],'base64'));
   console.log(args[0],key,'passed');
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
