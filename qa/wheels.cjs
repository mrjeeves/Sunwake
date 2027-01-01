const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
// Sample both brass bands from a fixed point while the actual town animation
// turns. A second skin at the same depth can look perfect in a still frame.
function fixture(){
 const next=requestAnimationFrame;window.requestAnimationFrame=f=>f===tick?0:next(f);
 sound=false;resize();draw();
 window.ready=Promise.all(booksOfPaint.map(i=>i.decode()));
 window.inspectWheel=(id,photos)=>{
  bayStart(true,id);
  const t=waters[id].towns.find(t=>t.landmark.endsWith('wheel')),e=g.coast;
  const {family,renderer,scene,lightPass,glider,clipRange}=world.inspect();
  const wheel=family.towns.map(o=>o.getObjectByName(t.landmark)).find(Boolean),town=wheel.parent;
  const pos=(x,y,z)=>town.localToWorld(wheel.position.clone().add(new THREE.Vector3(x*t.side,y,z)));
  const probe=(from,to)=>{
   const dir=to.sub(from);
   const ray=new THREE.Raycaster(from,dir.clone().normalize(),0,dir.length());
   const hits=ray.intersectObject(wheel,false);
   if(hits.length!==1)throw Error(t.landmark+' has '+hits.length+' hub surfaces at '+wheel.rotation.x+' '+JSON.stringify(hits.map(h=>wheel.worldToLocal(h.point).toArray())));
  };
  const p=wheel.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   // Only the narrow journal may enter the fixed bearing.
   if(p.getX(i)*t.side>=.779&&hypot(p.getY(i),p.getZ(i))>.282)
    throw Error(t.landmark+' clips its bearing');
  }
  for(let j=0;j<96;j++){
   town.userData.move(j*TAU/(96*.39));
   town.updateMatrixWorld(true);
   for(const a of [-1,1]){
    // Just outside the spoke straps and between the pins and the neck.
    probe(pos(a*.68,.017,.8),pos(a*.68,.017,.3));
    probe(pos(a,.018,.39),pos(a*.67,.018,.39));
   }
  }
  if(!photos)return wheel.name;
  Object.assign(g.bay,{launched:true,say:null,pilot:null,pin:null,phase:15});
  Object.assign(e,{x:t.x,s:t.s,y:8,target:8,heading:0,speed:0,vertical:0,aimPitch:0,heldPitch:0,look:0,age:11,attitude:null,viewpoint:null});
  g.N=.135;time=6;syncWilds(e);
  for(let j=0;j<24;j++)e.chart.update(e);
  for(let j=0;j<4;j++)draw();
  glider.fuselage.visible=false;
  window.capture=([x,y,z,u,angle])=>{
   const lens=new THREE.PerspectiveCamera(38,900/550,.055,650);
   lens.position.copy(pos(x,y,z));lens.lookAt(pos(u,.04,0));lens.updateMatrixWorld(true);
   const before=clipRange.clone();
   clipRange.set(lens.near,lens.far);
   town.userData.move(angle/.39);town.updateMatrixWorld(true);
   lightPass.prepare(scene,lens,null);
   lightPass.render(scene,lens);
   clipRange.copy(before);
   if(renderer.getContext().getError())throw Error('GL error');
   return renderer.domElement.toDataURL('image/jpeg',.97);
  };
  return wheel.name;
 };
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:900,height:550}}),errors=[];
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  p.on('console',m=>{if(m.type()==='error'&&/shader|webgl/i.test(m.text()))errors.push(m.text().slice(0,260))});
  const body=require('../sunwake/build.cjs').replace('return {resize,draw,locate};','return {resize,draw,locate,inspect:()=>({renderer,scene,lightPass,glider,family,clipRange:U.clipRange.value})};')
   .replace('resize();frame=requestAnimationFrame(tick);',()=> '('+fixture.toString()+')();');
  await p.route('https://wheels.test/',r=>r.fulfill({contentType:'text/html',body}));await p.goto('https://wheels.test/');await p.evaluate(()=>window.ready);
  const label=process.argv[2];
  for(const id of [0,6,8,3]){
   const name=await p.evaluate(([id,photos])=>inspectWheel(id,photos),[id,id===3&&!!label]);
   console.log(name,'passed at 96 angles');
  }
  assert.deepEqual(errors,[]);
  if(!label)return;
  fs.mkdirSync('output/Sunwake-review',{recursive:true});
  const views=[[-.8,.19,2.9,.04,.41],[-.15,.2,2.22,.16,.43],[-.15,.2,2.22,.16,.45],[-.15,.2,2.22,.16,.47],[-2.25,.24,1.2,-.44,.53],[2.03,.28,1.8,.58,.52]];
  for(const [i,view] of views.entries()){
   const url=await p.evaluate(v=>capture(v),view);
   fs.writeFileSync('output/Sunwake-review/'+label+'-'+i+'.jpg',Buffer.from(url.split(',')[1],'base64'));
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
