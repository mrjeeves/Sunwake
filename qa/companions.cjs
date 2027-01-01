// Use the same canvas, projection and press/drag paths as a live flight.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
function rig(){
 const raf=requestAnimationFrame;
 window.requestAnimationFrame=fn=>fn===tick?0:raf(fn);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 window.prepare=(first=true)=>{
  bayStart(true,6);
  cancelAnimationFrame(frame);controls.reset();
  const v=g.bay,e=g.coast;
  if(first){
   check(!companionKeys.some(companionId),'Companion before invitation');
   v.log.jobs[v.host.id]=SIGNED;g.friend=true;
   g.owl=v.log.owl=g.turtle=v.log.turtle=true;
  }
  Object.assign(v,{launched:true,say:null,pin:null,course:null,pilot:null,hints:[]});
  Object.assign(e,{x:12,s:31,y:25,target:25,age:25,speed:0,aimPitch:0,heading:0,course:0,pals:{}});
  syncWilds(e);refreshQuestHud(v);
  for(let i=0;i<6;i++)e.chart.update(e);
  draw();e.age+=3;draw();
  return window.advancePals();
 };
 window.advancePals=(target='guide')=>{
  cancelAnimationFrame(frame);
  const e=g.coast;
  for(let i=0;i<5;i++){time+=.016;e.age+=.016;escortStep(e,.016)}
  // Look over the wing at the animal. Turning while hovering leaves
  // the actual follower in place, just as it does during play.
  const pal=e.pals[target];
  if(pal)e.heading=atan2(pal.x-e.x,pal.s-e.s)-.09;
  e.attitude=null;e.viewpoint=null;
  draw();
  const points={};
  for(const [key,m] of companionModels){
   const {x,y,z}=m.position,pt=world.locate({x,y,s:-z});
   points[key]=[pt.x,pt.y];
  }
  return {points,eligible:companionKeys.filter(companionId),signed:helped(g.bay),paused};
 };
 window.skim=()=>{
  const e=g.coast;
  Object.assign(e,{x:15,s:16,y:1.3,target:1.3,course:0,heading:0,previous:null});
  e.chart.update(e);
  for(let i=0;i<65;i++){time+=.016;e.age+=.016;escortStep(e,.016)}
  const p=e.pals['rescued-turtle'];
  check(p&&p.y<.2&&seaRoom(e.chart,p.x,p.s,1.5),'Moss should surface in open water');
  return advancePals('rescued-turtle');
 };
 window.checkRules=()=>{
  for(const r of waters)check(companionLines[r.who]?.length===(r.id?3:2),r.name);
  check(!companionId('cloud')&&!companionId('splash'),'Visitors are temporary');
  const v=g.bay;
  v.log.jobs.home=SIGNED;speakCompanion('guide');
  check($('#details p').textContent.includes('awake'),'Expected homecoming line');
  resume();cancelAnimationFrame(frame);
  bayStart(true,0);cancelAnimationFrame(frame);
  const bay=g.bay,e=g.coast;
  bay.log.jobs[bay.host.id]=SIGNED;g.friend=true;
  check(companionId('guide')==='pip','Missing Pip');
  e.y=30;escortStep(e,.1);
  check(!e.pals.guide,'Whale in the sky');
  restCompanion('guide',true);
  restCompanion('guide',false);
  bay.log.found.home=(1<<bay.byId.home.points.length)-1;
  escortStep(e,.1);
  check(!e.pals.guide&&!companionId('guide'),'Whale after reunion');
 };
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const html=require('../sunwake/build.cjs').replace('resize();frame=requestAnimationFrame(tick);',
   ()=> '('+rig.toString()+')();resize();');
  for(const [width,height,touch] of [[1200,700,false],[390,844,true],[844,390,true]]){
   const errors=[];
   const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1});
   page.setDefaultTimeout(4000);
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   await page.route('https://pals.test/',r=>r.fulfill({contentType:'text/html',body:html}));
   await page.goto('https://pals.test/');
   const tap=([x,y])=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
   const button=name=>page.locator('#panel').getByRole('button',{name,exact:true}).click();
   const advance=()=>page.evaluate(()=>advancePals());
   const {points,eligible}=await page.evaluate(()=>prepare());
   assert.equal(eligible.length,3);
   assert.equal(Object.keys(points).length,2);
   assert(!points['rescued-turtle']);
   const point=points.guide;
   if(!touch){
    await page.mouse.move(...point);await page.mouse.down();
    await page.mouse.move(point[0]-40,point[1]);await page.mouse.up();
    assert.equal((await advance()).paused,false);
   }
   await tap((await advance()).points.guide);
   assert.equal(await page.textContent('#heading'),'Bee');
   assert.match(await page.textContent('#details p'),/queen/);
   await page.screenshot({path:'output/bee-'+width+'.png'});
   await page.locator('#panel .primary').click();
   await tap((await advance()).points.guide);
   assert.match(await page.textContent('#details p'),/bent stems/);
   await button('Send Bee home');
   const away=await advance();
   assert(away.signed&&!away.paused&&!away.points.guide);
   assert.deepEqual(Object.keys(away.points),['rescued-owl']);
   const again=await page.evaluate(()=>prepare(false));
   assert(again.signed&&!again.points.guide&&again.eligible.length===3);
   await page.locator('#break').click();
   if(await page.locator('#panel.questPanel').count())await button('Menu');
   await button('Companions');
   await page.screenshot({path:'output/companions-'+width+'.png'});
   await button('Call Bee back');
   await button('Send Oona home');
   await button('Keep flying');
   const back=await advance();
   assert(back.points.guide&&!back.points['rescued-owl']&&!back.points['rescued-turtle']);
   await tap((await page.evaluate(()=>skim())).points['rescued-turtle']);
   assert.equal(await page.textContent('#heading'),'Moss');
   await page.locator('#panel .primary').click();
   if(!touch)await page.evaluate(()=>checkRules());
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('Companions passed',width,height);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
