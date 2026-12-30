// Enter a new sea in flight. Fast travel and starting at a dock both
// miss the first frame where the old wing pose meets the new weather.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
function rig(){
 const raf=requestAnimationFrame;
 let next=null,ts=1000;
 window.requestAnimationFrame=fn=>{
  if(fn!==tick)return raf(fn);
  next=fn;return 0;
 };
 sound=false;resize();draw();continueTransfer();
 bayStart(true,9);controls.reset();
 window.crossTo=id=>{
  const e=g.coast,o=origins[id],heading=144*PI/180;
  const place=distance=>{
   const p=localPosition({x:o.x+240,s:o.s+seaExtent.halfLength+distance});
   Object.assign(e,{...p,y:66,target:66,age:88,heading,course:heading,previous:p,speed:12});
   g.bay.launched=true;syncWilds(e);
  };
  const advance=()=>{
   next=null;tick(ts+=33);
   if(!next)throw Error('Animation stopped over '+region.name);
  };
  place(143);advance();
  const pose=e.attitude;
  if(!pose||g.coast!==e)throw Error('Expected an approach in flight');
  place(122);advance();
  const first=g.coast,arrivalAge=first.age;
  if(first.attitude!==pose||!Number.isFinite(g.gale)||!locationName.textContent.includes(seas[id].short))
   throw Error('Incomplete first frame in '+seas[id].short);
  advance();
  return [region.id,first===g.coast,g.coast.age>arrivalAge];
 };
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const body=require('../sunwake/build.cjs').replace('resize();frame=requestAnimationFrame(tick);',()=> '('+rig.toString()+')();');
  for(const mobile of [false,true]){
   const errors=[];
   const page=await browser.newPage({offline:true,reducedMotion:'no-preference',isMobile:mobile,hasTouch:mobile,
    viewport:mobile?{width:390,height:844}:{width:1056,height:596}});
   page.on('pageerror',err=>errors.push(err.message));
   await page.route('https://crossings.test/',r=>r.fulfill({body,contentType:'text/html'}));
   await page.goto('https://crossings.test/');
   // Azure Flock to Glass River first, then one arrival in every other sea.
   for(const id of [8,0,1,2,3,4,5,6,7,9]){
    assert.deepEqual(await page.evaluate(id=>crossTo(id),id),[id,true,true]);
   }
   assert.deepEqual(errors,[]);
   console.log(mobile?'Phone':'Desktop','continued flying across all 10 zone boundaries');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
