// Run against the actual offline game. Never use a pilot's browser profile.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
function rig(){
 const raf=requestAnimationFrame;
 window.requestAnimationFrame=fn=>fn===tick?0:raf(fn);
 resize();draw();
 window.frameAt=seconds=>{
  const voice=$('#postVoice');
  if(seconds!=null){
   voice.currentTime=seconds;
   if(!firstDelivery.playing)$('#postPause').click();
   firstDelivery.step(.025);
   if(firstDelivery.playing)$('#postPause').click();
  }
  draw();draw();
  for(const a of $('#firstPost').getAnimations({subtree:true}))a.finish();
  const v=g.bay,e=g.coast;
  return {mode,quest:v?.quest?.id,open:firstDelivery.open,x:e?.x,y:e?.y,s:e?.s,sea:v?.region.id,
   page:v?.firstPost?.page,word:$('#postLine .lit')?.textContent,playing:!voice.paused,muted:voice.muted,
   inset:!!$('#postMovie #world'),sill:nurseryApproach(),names:v?.names?.map(n=>n.a.name)};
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
   const rect=id=>document.querySelector('#'+id).getBoundingClientRect();
   const b=rect('postSkip'),t=rect('postLine'),m=rect('postMovie');
   return b.width>0&&b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&m.width>170&&m.top>0&&
    t.left>0&&t.right<=innerWidth&&t.bottom<rect('postNumber').top&&t.top>rect('postTitle').bottom;
  }),'story or controls outside the page');
  const ready=()=>p.waitForFunction(()=>document.querySelector('#postVoice').currentTime>0);
  await click('go');await ready();
  await p.keyboard.press('Escape');
  assert.equal((await frame()).mode,'home');
  assert.equal((await frame()).open,false);
  await click('go');await ready();
  assert.equal((await frame()).playing,true);
  await p.keyboard.press('Space');
  assert.equal((await frame()).playing,false);
  await click('postSound');assert.equal((await frame()).muted,true);
  await click('postSound');assert.equal((await frame()).muted,false);
  await p.keyboard.press('ArrowRight');assert.equal((await frame()).page,1);
  await p.keyboard.press('ArrowLeft');assert.equal((await frame()).page,0);
  const cues=[[3,'whole'],[14.2,'sneezed.'],[26.6,'very'],[46,'sheet'],[51.5,'star.'],[67.6,'wings.'],[79,'Yourself.']];
  for(const [i,[at,word]] of cues.entries()){
   const f=await frame(at);
   assert.equal(f.inset,true);assert.equal(f.word,word);assert.equal(f.page,i);
   await fits();await shot('page'+(i+1));
   if(i===2){
    await size(844,390);await frame();await fits();await shot('landscape');
    await size(390,844);await frame();await fits();await shot('phone');
    await p.tap('#postNext');assert.equal((await frame()).page,3);
    await size(1120,650);
   }
  }
  await next();
  const bay=await frame();
  assert.equal(bay.quest,'pip');assert.equal(bay.open,false);assert.equal(bay.inset,false);
  assert.equal(bay.playing,false);
  for(const k of ['x','s','y'])assert.equal(bay[k],bay.sill[k]);
  await shot('window');await click('chart');await shot('map');
  assert((await frame()).names.includes('Tansy’s Window'));
  await p.keyboard.press('Escape');
  const post=await p.evaluate(()=>inspectPost());await shot('counter');
  assert.deepEqual(post,{name:'Vellum’s Post',label:'Foxglove Lane',id:'crownDoor0',keeper:'Mr Vellum',drawn:true,count:1,nursery:'Tansy’s Window'});
  await p.evaluate(()=>talkToVellum());await shot('errand');
  assert.match(await p.locator('#details').textContent(),/cinnamon/);
  await p.evaluate(()=>saveFlight());
  const before=await saves();
  await click('tea');await frame();await shot('tea');await click('postReplay');
  await ready();await frame(14);
  await p.evaluate(()=>checkpointPost());
  await frame(79);await next();
  assert.equal((await frame()).mode,'home');assert.deepEqual(await saves(),before,'replay changed saved data');
  await click('go');const resume=await frame();
  assert.equal(resume.open,false);assert.equal(resume.sea,2);
  assert.deepEqual(errors,[]);
  console.log('First Post passed · 7 voiced pages · keyboard / touch · Tansy and map · Pip · Foxglove Lane · replay and resume');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
