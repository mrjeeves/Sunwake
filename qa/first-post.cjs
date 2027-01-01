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
  draw();
  // The first frame that updates the room behind the glass still needs
  // the street camera. A second draw can conceal a stale camera switch.
  if(g.bay?.firstPost?.page===6&&seconds===79){
   const test=document.createElement('canvas').getContext('2d');
   test.drawImage($('#world'),0,0,48,48);
   const data=test.getImageData(0,0,48,48).data;
   let warm=0;
   for(let j=0;j<data.length;j+=4)if(data[j]>140&&data[j]>data[j+2]*1.3)warm++;
   if(warm<20)throw Error('Lost sight of the lit window on approach');
  }
  draw();
  for(const a of $('#firstPost').getAnimations({subtree:true}))a.finish();
  const v=g.bay,e=g.coast;
  return {mode,quest:v?.quest?.id,open:firstDelivery.open,x:e?.x,y:e?.y,s:e?.s,sea:v?.region.id,
   page:v?.firstPost?.page,word:$('#postLine .lit')?.textContent,playing:!voice.paused,muted:voice.muted,pin:v?.pin?.id,
   questName:v?.quest&&questName(v,v.quest),
   inset:!!$('#postMovie #world'),sill:nurseryApproach(),names:v?.names?.map(n=>n.a.name)};
 };
 window.windowView=seconds=>{
  const e=g.coast;
  for(let j=0;j<300&&e.age<seconds;j++){time+=.016;step(.016,.016)}
  draw();
  const {frame,boom}=roamStage().path;
  return {heading:e.heading,view:frame.angle,eye:e.s-frame.c*boom,s:e.s,sill:nurserySill().s};
 };
 window.turnAt=ms=>{
  const spread=document.querySelector('.postBook');
  if(ms===0)$('#postNext').click();
  const past=spread.querySelector('.postPast'),still=past?.querySelector('canvas');
  const flips=spread.getAnimations({subtree:true});
  for(const a of flips){a.pause();a.currentTime=ms}
  const ctx=still?.getContext('2d'),incoming=spread.querySelector('.postIncoming');
  return {prior:past?.querySelector('.postCaption')?.textContent,
   framed:still?.offsetParent===past?.querySelector('.postMovie'),
   picture:ctx?.getImageData(still.width/2,still.height/2,1,1).data[3],
   moving:incoming?.classList.contains('postLeft'),
   visible:incoming?.getBoundingClientRect().width>1};
 };
 window.meetPip=()=>{
  const v=g.bay,a=v.byId.pip,p=reporter(v,a);
  Object.assign(g.coast,{x:p.x,s:p.s,y:p.y,heading:0,attitude:null});
  g.coast.chart.update(g.coast);draw();
  talk(a);
 };
 window.inspectPost=()=>{
  const v=g.bay,a=v.byId[vellumPost],shop=a.shop,p=shop.p;
  Object.assign(g.coast,{x:p.x-2.6,s:p.s+1.65,y:p.y,heading:2.45,attitude:null});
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
  const turn=ms=>p.evaluate(ms=>turnAt(ms),ms);
  assert.deepEqual(await turn(0),{prior:'Whalesong Bay',picture:255,moving:true,framed:true,visible:false});
  assert.equal((await turn(210)).visible,false,'the next illustration appeared before the leaf crossed the spine');
  await shot('turn-front');
  assert.equal((await turn(410)).visible,true);
  await shot('turn-back');assert.equal((await frame()).page,1);
  await p.keyboard.press('ArrowLeft');
  assert.deepEqual(await turn(210),{prior:'Tansy',picture:255,moving:false,framed:true,visible:false});
  assert.equal((await turn(410)).visible,true);
  assert.equal((await frame()).page,0);
  const cues=[[3,'whole'],[14.2,'sneezed.'],[26.6,'very'],[46,'sheet'],[51.5,'star.'],[67.6,'wings.'],[79,'Yourself!'],[89.3,'star.'],[101.7,'Twice.'],[115,'shallows,']];
  for(const [i,[at,word]] of cues.entries()){
   const f=await frame(at);
   assert.equal(f.inset,true);assert.equal(f.word,word);assert.equal(f.page,i);
   await fits();await shot('page'+(i+1));
   if(i===1||i>=7){
    const movie=await p.locator('#postMovie').boundingBox();
    assert(Math.abs(movie.width-movie.height)<1,'round nursery aperture stretched');
   }
   if(i===1)assert.equal((await frame(18.2)).word,'Tansy!');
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
  const view=seconds=>p.evaluate(seconds=>windowView(seconds),seconds);
  const front=await view(0);await shot('window');
  const side=await view(2.09);await shot('orbit');
  const chase=await view(4);await shot('departure');
  for(const camera of [front,side,chase]){
   assert.equal(camera.heading,0);assert.equal(camera.s,front.s);
   assert(camera.eye>camera.sill,'camera crossed the nursery sill');
  }
  assert.equal(front.view,Math.PI);assert(front.eye>front.s);
  assert(Math.abs(side.view-Math.PI/2)<.06);
  assert.equal(chase.view,0);assert(chase.eye<chase.s);
  await click('chart');await shot('map');
  assert((await frame()).names.includes('Tansy’s Window'));
  await p.keyboard.press('Escape');
  assert.equal(bay.pin,'pip');assert.equal(bay.questName,'Mum’s first errand');
  await p.evaluate(()=>meetPip());
  assert.match(await p.locator('#details').textContent(),/You heard me/);
  await p.click('#panel .primary');
  assert.equal((await frame()).questName,'A little lost whale');
  const post=await p.evaluate(()=>inspectPost());await shot('counter');
  assert.deepEqual(post,{name:'Vellum’s Post',label:'Foxglove Lane',id:'crownDoor0',keeper:'Mr Vellum',drawn:true,count:1,nursery:'Tansy’s Window'});
  await p.evaluate(()=>talkToVellum());await shot('errand');
  assert.match(await p.locator('#details').textContent(),/cinnamon/);
  await p.evaluate(()=>saveFlight());
  const before=await saves();
  await click('tea');await frame();await shot('tea');await click('postReplay');
  await ready();await frame(14);
  await p.evaluate(()=>checkpointPost());
  await frame(115);await next();
  assert.equal((await frame()).mode,'home');assert.deepEqual(await saves(),before,'replay changed saved data');
  await click('go');const resume=await frame();
  assert.equal(resume.open,false);assert.equal(resume.sea,2);
  assert.deepEqual(errors,[]);
  console.log('First Post passed · 10 voiced pages · keyboard / touch · Tansy and map · Pip · Foxglove Lane · replay and resume');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
