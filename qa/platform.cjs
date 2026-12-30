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
 window.platformView=([name,side,x,height,range,delay,minute])=>{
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
  // Check the centre and the lower part where the old post pierced the dial.
  for(const y of [3.26,3.56,3.86,4.16]){
   const from=at(0,y,side*3.2),axis=at(0,y,side*2.5).sub(from).normalize();
   const ray=new THREE.Raycaster(from,axis,0,.8);
   const hit=ray.intersectObject(board.parent,true)[0];
   if(hit?.object!==board)throw Error('Clock obstructed at '+name+' height '+y);
  }
  const lens=camera.clone();
  lens.position.copy(at(x,height,side*(2.52+range)));
  lens.lookAt(at(0,3.2,side*2.52));lens.updateMatrixWorld(true);
  const visible=glider.fuselage.visible;glider.fuselage.visible=false;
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
   front:['Honeycomb',1,0,3,4.55,70.4,610],
   town:['Honeycomb',-1,1.9,3.35,5.6,-4,1127],
   high:['Honeycomb',1,-2.9,5.8,6,14,876],
   post:['Marigold Post',-1,0,2.3,5.2,22.6,925]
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
