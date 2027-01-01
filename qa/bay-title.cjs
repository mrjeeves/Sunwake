const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
function rig(){
 const raf=requestAnimationFrame;
 window.requestAnimationFrame=fn=>fn===tick?0:raf(fn);
 sound=false;resize();draw();
 window.readyArt=Promise.all(booksOfPaint.map(i=>i.decode()));
 window.postcard=tm=>{
  time=tm;draw();
  const {scene,renderer,family}=world.inspect();
  const a=titleTargets.plane;
  const sides=new Set();
  let n=0;scene.traverseVisible(o=>{
   n+=(o.userData.fires?.length||0)/7;
   if(o.userData.approach)sides.add(o.userData.approach);
  });
  return {train:titleTargets.train,plane:{x:a.x,y:a.y},lamps:n,gl:renderer.getContext().getError(),
   sides:sides.size,clock:railClock,seat:window.previewSeat,original:family.crossings[0].userData.train.visible};
 };
 window.enterAndReturn=()=>{
  bayStart(true,0);draw();
  const during=world.inspect().family.crossings[0].userData.train.visible;
  home();return {during,after:postcard(38)};
 };
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({offline:true,viewport:{width:920,height:560}});
 const url='https://sunwake-flight.sappysouffle33.chatgpt.site/',errors=[];
 const src=process.env.BASE?fs.readFileSync('Sunwake.html','utf8'):require('../sunwake/build.cjs');
 const body=src.replace('return {resize,draw,locate};','return {resize,draw,locate,inspect:()=>({renderer,scene,family})};')
  .replace('if(preview)return trains[0];','if(preview){window.previewSeat=trains[0].children[1].position.x;return trains[0]}')
  .replace('tunnels.cap(m);','tunnels.cap(m);m.userData.approach=chunk.mid.distance<railway.length/2?1:-1;')
  .replace('resize();frame=requestAnimationFrame(tick);',()=> '('+rig.toString()+')();');
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,590));errors.push(e.text())}});
 await p.route(url,r=>r.fulfill({contentType:'text/html',body}));await p.goto(url);
 await p.evaluate(()=>window.readyArt);
 assert.equal(await p.locator('#arrival img').count(),0);
 const poses=[];
 for(const time of [0,4,13,19,38,84,24]){
  const result=await p.evaluate(tm=>postcard(tm),time);
  console.log(time,result.lamps,result.train.length,result.gl);
  assert.equal(result.gl,0);assert(result.lamps>0);
  if(!process.env.BASE){
   assert.equal(result.sides,2);
   assert.equal(result.train.length,3);
   assert.equal(result.original,false);
   assert.equal(result.clock,poses[0]?.clock??result.clock);
  }
  poses.push(result);
  if(process.argv.includes('--shots')){
   fs.mkdirSync('output/Sunwake-review',{recursive:true});
   await p.screenshot({path:'output/Sunwake-review/bay-view-'+time+'.jpg',quality:94});
  }
 }
 assert.notEqual(poses[0].plane.x,poses[2].plane.x);
 assert.notDeepEqual(poses[0].train,poses[1].train);
 if(!process.env.BASE){
  assert.equal(poses[2].seat,poses[3].seat,'Express should stop at the post');
  assert(poses[4].seat<poses[2].seat-25&&poses[5].seat>poses[2].seat+25,'Train should run on both approaches');
 }
 const car=poses.at(-1).train[0];assert(car);
 await p.click('#tea');await p.waitForSelector('#teaWindow[open]',{timeout:3500});
 await p.evaluate(()=>postcard(41));
 if(process.argv.includes('--shots'))await p.screenshot({path:'output/Sunwake-review/tea.jpg',quality:94});
 await p.click('#teaGreet');
 await p.click('#teaBack');await p.waitForSelector('#teaWindow[open]',{state:'hidden'});
 if(!process.env.BASE){
  const {during,after}=await p.evaluate(()=>enterAndReturn());
  assert.equal(during,false);assert.equal(after.sides,2);assert.equal(after.train.length,3);
  for(const [width,height] of [[390,844],[844,390]]){
   await p.setViewportSize({width,height});
   const shot=await p.evaluate(()=>{dispatchEvent(new Event('resize'));return new Promise(resolve=>requestAnimationFrame(()=>resolve(postcard(4))))});
   assert.equal(shot.gl,0);assert.equal(shot.sides,2);assert.equal(shot.train.length,3);
   if(process.argv.includes('--shots'))await p.screenshot({path:'output/Sunwake-review/bay-view-mobile-'+width+'.jpg',quality:94});
  }
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
