// Exercise the live surveys and conversation/companion rules on every coast.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
function survey(){
 const raf=requestAnimationFrame;
 window.requestAnimationFrame=f=>f===tick?0:raf(f);
 sound=false;resize();draw();
 window.coastCheck=id=>{
  bayStart(true,id);
  const v=g.bay,e=g.coast,r=v.region,chart=e.chart;
  const check=(ok,label)=>{if(!ok)throw Error(r.short+' / '+label)};
  const points=[r.rain,...r.towns,{x:-205,s:90},{x:312,s:-262}];
  const showers=points.map(({x,s})=>{
   let wet=0,dry=0;
   for(let t=0;t<1200;t+=3){
    const f=rainFront({},{x,s,y:4},r,t);
    if(f.rain>.05)wet++;
    if(f.cover===0)dry++;
    check(f.core<=f.rain&&f.rain<=f.cover,'rain outside cloud');
    check(!rainFront({},r.dock,r,t).rain,'storm at launch');
   }
   check(wet&&dry,'no weather change at '+[x,s]);
   return wet;
  });
  const desks=[...v.desks.values()];
  let land=0,sea=0,sky=0;
  e.stamps=63;
  for(const q of desks){
   const a=q.site;
   check(q.place&&Number.isFinite(q.x+q.s+q.y+q.angle),a.id+' address');
   check(!shopAt(v,q),a.id+' inside a shop');
   check(desks.every(b=>q===b||hypot(q.x-b.x,q.s-b.s)>2*talkRange),a.id+' overlaps another visitor');
   if(swimmer(q.who)){
    check(q.water&&q.y<1.2&&seaRoom(chart,q.x,q.s,1.85),a.id+' needs open water');
    sea++;
   }else if(onFoot(q.who)){
    check(Number.isFinite(q.floor)&&q.y>q.floor,a.id+' needs footing');
    if(a===v.host)check(q.landing&&q.floor<.6,'missing mail float');
    else if(a.id==='express')check(q.place.includes('platform'),'missing platform');
    else if(!r.towns.some(t=>q.place.startsWith(t.name)&&abs(q.floor-t.ground-townScale*(t.ground?.041:.985))<.01))
     check(abs(q.floor-localGround(id,q.x,q.s))<.01,a.id+' above the path');
    land++;
   }else sky++;
   v.log.jobs[v.host.id]=SIGNED;v.log.jobs[a.id]=RETURN;
   const p=meetingEntry(v,q,chart);
   check(atGiver(v,p,a)&&bayPoint(v,a)===q,a.id+' arrival outside conversation range');
   check(p.y>chart.floorAt(p.x,p.s,true,true,true),a.id+' arrival below ground');
   v.log.jobs[a.id]=WORK;
   check(!visitTarget(v,a)&&bayPoint(v,a)!==q,a.id+' failed to switch to objective');
  }
  check(land+sea+sky===v.contractList.length,'missing visitor');
  // Take a low pass, then climb. Check foot and water contact, including
  // the withdrawal animation. Test both swimmers together in Frostbell.
  g.friend=true;g.turtle=true;v.log.jobs.home=0;v.log.jobs[v.host.id]=SIGNED;
  const hero=companionId('guide');
  const step=n=>{
   for(let i=0;i<n;i++){
    time+=.02;e.age+=.02;escortStep(e,.02);
    for(const p of Object.values(e.pals)){
     if(swimmer(p.id))check(p.y<.21&&localGround(id,p.x,p.s)<0,'airborne '+p.id);
     if(onFoot(p.id))check(abs(p.y-footHeight(p.size,p.joy)-localGround(id,p.x,p.s))<.001,'airborne '+p.id);
    }
   }
  };
  const low=(x,s,y)=>Object.assign(e,{x,s,y,age:15,speed:0,course:0,heading:0,previous:null,pals:{},habitatChecks:{}});
  low(15,16,1.35);step(55);
  check(e.pals['rescued-turtle'],'missing turtle');
  if(swimmer(hero))check(e.pals.guide,'missing swimmer');
  if(onFoot(hero)){
   check(!e.pals.guide,'walking on water');
   const t=r.towns.find(t=>t.ground);
   const p=t?townWorld(t,0,0,t.ground):desks.find(q=>q.floor>0&&!q.landing&&q.floor===localGround(id,q.x,q.s));
   low(p.x-1.84,p.s,(p.floor??p.y)+1.4);step(55);
   check(e.pals.guide&&!e.pals['rescued-turtle'],'missing walker');
  }
  e.y+=60;step(50);
  check(!e.pals['rescued-turtle']&&(!swimmer(hero)&&!onFoot(hero)||!e.pals.guide),'followed pilot into sky');
  return {land,sea,sky,weather:showers.length};
 };
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const errors=[],page=await browser.newPage({offline:true});
  page.on('pageerror',e=>errors.push(e.message));
  const html=require('../sunwake/build.cjs').replace('resize();frame=requestAnimationFrame(tick);',()=> '('+survey.toString()+')();');
  await page.route('https://survey.test/',r=>r.fulfill({contentType:'text/html',body:html}));
  await page.goto('https://survey.test/');
  for(let id=0;id<10;id++)console.log(id,await page.evaluate(i=>coastCheck(i),id));
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
