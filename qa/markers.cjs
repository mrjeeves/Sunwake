// Exercise canvas hit testing through the real mouse and touch handlers.
// Advance the flight clock explicitly so event timing never depends on GPU speed.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
function rig(){
 const wrap=a=>atan2(sin(a),cos(a));
 window.arrange=(near=false)=>{
  if(!g.bay)bayStart(true,6);
  cancelAnimationFrame(frame);controls.reset();
  const v=g.bay,e=g.coast;
  const a=v.host,b=v.contractList.find(m=>m!==a&&m.town!=null);
  const p=reporter(v,near?b:a),x=p.x,s=p.s-(near?8:70),y=max(p.y+3,localGround(region.id,x,s)+4);
  Object.assign(v,{launched:true,say:null,quest:a,pin:null,pilot:null,course:null,firefly:null,hints:[],handoff:false});
  Object.assign(e,{x,s,y,target:y,heading:near?1.6:PI-.03,speed:0,vertical:0,attitude:null,
   heldPitch:null,aimPitch:0,look:0,age:15,coach:null,viewpoint:null});
  syncWilds(e);refreshQuestHud(v);layers.pointers=near;
  for(let i=0;i<6;i++)e.chart.update(e);
  draw();e.age+=3;draw();e.age+=.3;draw();
  const target=near?b:a;
  const marks=v.flightTargets.filter(m=>m.site===target).map(({x,y})=>[x,y]);
  if(!marks.length)throw Error('Missing '+target.id+' in '+v.flightTargets.map(m=>m.site.id)+
   ' (nearby '+JSON.stringify(v.hints.map(m=>[m.a.id,m.d,!!m.slot]))+')');
  return {id:target.id,marks};
 };
 window.poseBearing=()=>{
  const v=g.bay,e=g.coast;
  v.pin=waypoint(e.x+60,e.s);
  draw();
  const b=v.flightTargets.find(m=>m.site===v.pin);
  return [b.x,b.y];
 };
 window.advance=n=>{
  const v=g.bay,e=g.coast;
  for(let i=0;i<n;i++){
   time+=1/60;step(1/60);
  }
  draw();
  const site=localGuide(v),p=bayPoint(v,site);
  return {pin:v.pin?.id,quest:v.quest?.id,step:questCurrent.dataset.step,heading:e.heading,
   speed:e.speed,ride:!!v.threadFlight,pilot:!!v.pilot,aim:e.aimPitch,
   off:wrap(atan2(p.x-e.x,p.s-e.s)-e.heading),orbit:controls.look.orbit,
   pitch:atan2(p.y-e.y,hypot(p.x-e.x,p.s-e.s)),moving:!!controls.flying};
 };
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const html=require('../sunwake/build.cjs').replace('resize();frame=requestAnimationFrame(tick);',
   ()=> '('+rig.toString()+')();resize();');
  for(const [width,height,touch] of [[1200,700,false],[390,844,true],[844,390,true]]){
   const errors=[];
   const page=await browser.newPage({offline:true,viewport:{width,height},
    isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1});
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://marker.test/',r=>r.fulfill({contentType:'text/html',body:html}));
   await page.goto('https://marker.test/');
   const tap=([x,y])=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
   const advance=n=>page.evaluate(n=>advance(n),n);
   for(const [near,part] of [[false,1],[false,0],[true,0]]){
    const {id,marks}=await page.evaluate(b=>arrange(b),near);
    const point=marks[part];
    assert(point,'Missing icon or label');
    assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,point),'view');
    await tap(point);
    const start=await advance(1),mid=await advance(12),end=await advance(60);
    assert.equal(start.pin,id);
    assert.equal(end.quest,id);assert.equal(end.step,id);
    assert(Math.abs(start.off)>1&&Math.abs(mid.off)<Math.abs(start.off)&&Math.abs(mid.off)>.1);
    assert(Math.abs(end.off)<.015&&Math.abs(end.aim-end.pitch)<.035,JSON.stringify(end));
    assert(!end.ride&&!end.pilot&&!end.moving&&end.speed===0);
    console.log(touch?'Touch':'Mouse',width,near?'nearby':part?'label':'icon',id,'passed');
   }
   await page.evaluate(()=>arrange());
   const bearing=await page.evaluate(()=>poseBearing());
   const receiver=await page.evaluate(([x,y])=>{
    const hit=document.elementFromPoint(x,y);
    return hit.id||hit.closest('button')?.id||hit.outerHTML.slice(0,125);
   },bearing);
   assert.equal(receiver,'view');
   await tap(bearing);
   const pin=await advance(66);
   assert(pin.pin==='waypoint'&&pin.quest==='host'&&Math.abs(pin.off)<.01,JSON.stringify(pin));
   const route=await page.evaluate(()=>arrange());
   await page.keyboard.down('w');
   await tap(route.marks[0]);
   const moving=await advance(65);
   await page.keyboard.up('w');
   assert(moving.moving&&moving.speed>0&&moving.pin===route.id&&Math.abs(moving.off)<.12,JSON.stringify(moving));
   const {marks}=await page.evaluate(()=>arrange());
   const [x,y]=marks[1];
   if(touch){
    const session=await page.context().newCDPSession(page);
    const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',[{x,y}]);await send('touchMove',[{x:x+70,y}]);await send('touchEnd',[]);
    await session.detach();
   }else{
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+70,y,{steps:4});await page.mouse.up();
   }
   assert.equal((await advance(1)).pin,undefined,'Drag selected marker');
   const next=await page.evaluate(()=>arrange());
   await tap(next.marks[0]);await advance(8);
   await page.keyboard.down('ArrowLeft');await advance(5);await page.keyboard.up('ArrowLeft');
   assert(Math.abs((await advance(64)).off)>1,'Steering must interrupt the turn');
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
