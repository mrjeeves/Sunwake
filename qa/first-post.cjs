// Run against the actual offline game. Never use a pilot's browser profile.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
function rig(){
 const raf=requestAnimationFrame;
 window.requestAnimationFrame=fn=>fn===tick?0:raf(fn);
 sound=false;resize();draw();
 window.frameAt=(seconds=0)=>{
  while(seconds>0){
   const dt=Math.min(.025,seconds);
   firstDelivery.step(dt);time+=dt;seconds-=dt;
  }
  draw();
  const v=g.bay,e=g.coast,f=v?.firstPost;
  return {mode,steer:f?.offset,arrived:f?.arrived,quest:v?.quest?.id,open:firstDelivery.open,
   x:e?.x,y:e?.y,s:e?.s,sea:v?.region.id,lights:f?.lights.filter(l=>l.lit).length};
 };
 window.inspectPost=()=>{
  const v=g.bay,a=v.byId[vellumPost],shop=a.shop,p=shop.p;
  Object.assign(g.coast,{x:p.x-2.6,s:p.s+1.65,y:p.y,heading:2.45});
  g.coast.chart.update(g.coast);draw();draw();
  const here=shopAt(v,g.coast),keeper=talkModels.get(a);
  return {name:a.name,label:a.label,id:here?.id,keeper:here?.keeper,drawn:keeper===shop.figure,
   count:v.stores.filter(s=>s.keeper==='Mr Vellum').length,nursery:v.byId.nursery.name};
 };
 window.talkToVellum=()=>shopChat(g.bay,g.bay.byId[vellumPost].shop);
 window.saveFlight=()=>{
  resume();bayStart(true,2);
  g.bay.log.spark=213;g.bay.pin=g.bay.byId.mill;
  storeBay();home();
 };
 window.checkpointPost=()=>checkpointFlight(true);
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:1120,height:650}});
  p.setDefaultTimeout(17000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))});
  const html=require('../sunwake/build.cjs').replace('resize();frame=requestAnimationFrame(tick);',()=> '('+rig.toString()+')();');
  const url='https://post.test/';
  await p.route(url,r=>r.fulfill({contentType:'text/html',body:html}));
  await p.goto(url);
  const frame=dt=>p.evaluate(dt=>frameAt(dt),dt);
  const click=id=>p.click('#'+id),next=()=>click('postNext');
  const shot=async name=>{
   if(!process.argv.includes('--shots'))return;
   fs.mkdirSync('output/Sunwake-review',{recursive:true});
   await p.screenshot({path:'output/Sunwake-review/post-'+name+'.jpg',quality:94});
  };
  const size=(width,height)=>p.setViewportSize({width,height});
  const saves=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key!=='sunwake-handoff')));
  const fits=async()=>assert(await p.evaluate(()=>{
   const b=document.querySelector('#postNext').getBoundingClientRect();
   return b.width>0&&b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight;
  }),'advance button out of reach');
  await click('go');
  await p.keyboard.press('Escape');
  assert.equal((await frame()).mode,'home');
  assert.equal((await frame()).open,false);
  await click('go');
  assert.equal(await p.locator('#postTitle').textContent(),'One more light');
  await p.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('#firstPost img'),im=>im.decode())));
  await shot('vellum');
  await p.keyboard.press('Enter');await fits();
  await size(844,390);await next();await fits();await shot('fig');
  await size(1120,650);await next();
  await p.keyboard.down('ArrowRight');
  assert((await frame(.4)).steer>0,'keyboard steering');
  await p.keyboard.up('ArrowRight');
  await p.touchscreen.tap(875,345);
  assert.equal((await frame(1.72)).lights,1,'caught first light');
  await p.touchscreen.tap(160,345);assert((await frame(.6)).steer<0,'touch steering');
  await frame(4.9);await shot('road');
  assert((await frame(5)).arrived,'the current must carry a pilot all the way');
  await fits();await shot('sill');await next();
  assert.match(await p.locator('#postTitle').textContent(),/Tansy/);
  await shot('tansy');await size(390,844);await fits();await shot('phone');
  await next();await fits();await next();await fits();
  await size(1120,650);await next();
  const bay=await frame();
  assert.equal(bay.quest,'pip');assert.equal(bay.open,false);
  const post=await p.evaluate(()=>inspectPost());await shot('counter');
  assert.deepEqual(post,{name:'Vellum’s Post',label:'Foxglove Lane',id:'crownDoor0',keeper:'Mr Vellum',drawn:true,count:1,nursery:'Tansy’s Window'});
  await p.evaluate(()=>talkToVellum());await shot('errand');
  assert.match(await p.locator('#details').textContent(),/cinnamon/);
  await p.evaluate(()=>saveFlight());
  const before=await saves();
  await click('tea');await frame();await shot('tea');await click('postReplay');
  await next();await next();await next();await frame(2);
  await p.evaluate(()=>checkpointPost());
  await frame(11);await next();await next();await next();await next();
  assert.equal((await frame()).mode,'home');assert.deepEqual(await saves(),before,'replay changed saved data');
  await click('go');const resume=await frame();
  assert.equal(resume.open,false);assert.equal(resume.sea,2);
  assert.deepEqual(errors,[]);
  console.log('First Post passed · keyboard / touch · Tansy · Pip · Foxglove Lane · replay and resume');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
