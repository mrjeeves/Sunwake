// Measure the rendered machines in world coordinates, including non-uniform
// island scale. Check the whole blade disk, not just the sail pose at t=0.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
function survey(id){
 bayStart(true,id);
 cancelAnimationFrame(frame);
 const {family,sky}=world,T=window.THREE,result=[];
 function inspect(root,kind){
  root.updateMatrixWorld(true);
  root.traverse(o=>{
   if(!o.isMesh||!(o.name==='Valley sails'||o.position.z>0&&(o.parent.userData.mill||o.parent.userData.windmill)))return;
   const hub=new T.Vector3().setFromMatrixPosition(o.matrixWorld);
   const face=new T.Vector3().setFromMatrixColumn(o.matrixWorld,2).normalize();
   const pos=o.geometry.attributes.position;
   let radius=0;
   for(let i=0;i<pos.count;i++)radius=max(radius,hypot(pos.getX(i),pos.getY(i)));
   if(radius<5||radius>14)throw Error('Unexpected sail size '+radius);
   const scale=new T.Vector3().setFromMatrixScale(o.matrixWorld);
   const floor=(right,forward)=>localGround(id,hub.x+face.z*right+face.x*forward,-hub.z+face.x*right-face.z*forward);
   if(kind==='trail'){
    const toe=floor(0,9-2.97),deck=root.position.y;
    if(deck-max(.36,toe)>2.5||toe>deck+.08)throw Error('Unreachable door '+[id,hub.x,hub.z,deck,toe]);
    if(hub.y-radius*scale.y<deck+2.07)throw Error('Sails cross the entrance '+id);
   }
   let clearance=Infinity,rise=-Infinity,approach=-Infinity;
   for(let i=-30;i<=30;i++){
    const u=i/30,x=u*radius*scale.x,y=hub.y-radius*sqrt(1-u*u)*scale.y;
    for(const d of [-.06,0,.06])clearance=min(clearance,y-floor(x,d*radius*scale.x));
    for(let j=1;j<=32;j++){
     const h=(floor(x*.85,j*radius*scale.x*.25)-hub.y)/(radius*scale.y);
     if(j<=16)rise=max(rise,h);
     else approach=max(approach,h);
    }
   }
   const round=x=>Math.round(x*100)/100;
   if(id===9&&kind==='trail'&&hub.x>0){
    const e=g.coast,x=hub.x+17*face.x+7*face.z,s=-hub.z-17*face.z+7*face.x;
    Object.assign(e,{x,s,y:hub.y+4,target:hub.y+4,heading:atan2(hub.x-x,-hub.z-s),
     aimPitch:0,look:0,age:20,speed:0,attitude:null,viewpoint:null});
    g.bay.launched=true;g.bay.say=null;
    for(let i=0;i<7;i++){e.chart.update(e);draw();e.age+=.4}
   }
   result.push({id,kind,x:round(hub.x),s:round(-hub.z),clearance:round(clearance),rise:round(rise),approach:round(approach)});
  });
 }
 for(const o of family.gardens)if(o.userData.mill)inspect(o,'trail');
 for(const {group} of family.isles)inspect(group,'isle');
 for(const town of family.towns)inspect(town,'town');
 for(const [j,[x,s]] of wonderSurvey[id].entries()){
  if(gazette[id][j][1]!=='mill')continue;
  const K=cityWorks(T,sky,id,j);
  buildWonder(K,'mill');
  const {group}=K.finish();
  group.position.set(x,wonderRise(id,j),-s);group.scale.setScalar(!j&&id?1.55:1);
  inspect(group,'valley');
 }
 return result;
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:800,height:500}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const html=require('../sunwake/build.cjs').replace('return {resize,draw,locate};','return {resize,draw,locate,sky,get family(){return family}};')
   .replace('resize();frame=requestAnimationFrame(tick);',()=> 'window.survey='+survey.toString()+';resize();');
  await page.route('https://mills.test/',r=>r.fulfill({contentType:'text/html',body:html}));
  await page.goto('https://mills.test/');
  const all=[];
  for(let id=0;id<10;id++){
   const rows=await page.evaluate(id=>window.survey(id),id);
   assert.equal(rows.length,[6,3,3,2,4,3,8,6,4,5][id],'Mill count in zone '+id);
   for(const row of rows){
    assert(row.clearance>.6,'Blade clips terrain '+JSON.stringify(row));
    assert(row.rise<0&&row.approach<0,'Obstructed wind '+JSON.stringify(row));
   }
   all.push(...rows);
  }
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'output/azure-mill.png'});
  console.log('Checked',all.length,'windmills. Minimum ground clearance',Math.min(...all.map(r=>r.clearance)));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
