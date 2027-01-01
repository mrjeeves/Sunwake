// Hold a full forest still and move only its draw distance. A jump in
// colour now comes from the renderer, not parallax or changing sunlight.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
function rig(){
 const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f===tick?0:raf(f);
 sound=false;resize();draw();
 window.horizon=async zones=>{
  await Promise.all(booksOfPaint.map(i=>i.decode()));
  const T=window.THREE,{scene,renderer:r,camera,sky,U}=world,gl=r.getContext();
  const edge=sky.ridges.ridgeEnd,forest=scene.getObjectByName('Garden ridge');
  const size=768,H=432,film=new T.WebGLRenderTarget(size,H);
  const prev=new Uint8Array(size*H*4),pixels=prev.slice();
  function changes(stage,view,target,first,last,step){
   let peak=0,large=0,total=0,largestFrame=0;
   for(let j=first;j<=last;j+=step){
    edge.value=j;r.info.reset();r.setRenderTarget(target);r.render(stage,view);
    r.readRenderTargetPixels(target,0,0,target.width,target.height,pixels);
    const before=large;
    if(j>first)for(let i=0;i<target.width*target.height*4;i+=4){
     const delta=max(abs(pixels[i]-prev[i]),abs(pixels[i+1]-prev[i+1]),abs(pixels[i+2]-prev[i+2]));
     if(delta>=12)large++;
     peak=max(peak,delta);total+=delta;
    }
    largestFrame=max(largestFrame,large-before);
    prev.set(pixels);
   }
   return {peak,large,largestFrame,total};
  }
  const valleys={};
  for(const id of zones){
   bayStart(true,id);
   const v=g.bay,e=g.coast,walk=woodWalks[id];
   // In sparse country look back across the grove from a ridge. The
   // usual fly-through start can put every tree outside the fade band.
   const {x,s,y,heading}=id===6?{x:200,s:160,y:44,heading:.06}:
    [4,5,9].includes(id)?{x:walk.x-21,s:walk.s-257,y:walk.y+74,heading:.08}:
    {...walk,y:walk.y+35};
   Object.assign(v,{launched:true,pilot:null,say:null,pin:null,phase:23,skyHeld:true});
   Object.assign(e,{x,s,y,target:y,heading,course:heading,windowOrbit:0,aimPitch:-.24,
     heldPitch:-.24,look:-.24,attitude:null,viewpoint:null,speed:0,vertical:0});
   syncWilds(e);
   for(let j=0;j<140;j++){time+=.05;e.chart.update(e);r.info.reset();draw()}
   valleys[id]=changes(scene,camera,film,306,370,1);
   r.setRenderTarget(null);
  }
  // Use the live draw list, shader and water ordering. Put a uniform
  // swatch behind the trees so we can measure the whole silhouette.
  const stage=new T.Scene(),view=new T.OrthographicCamera(-10,10,17,-3,.1,500);
  const patch=new T.WebGLRenderTarget(128,128);
  view.position.z=222;
  stage.background=new T.Color(0x110e1e);
  const water=new T.Mesh(new T.PlaneGeometry(24,36),new T.MeshBasicMaterial({color:0x36bacb}));
  water.position.z=-16;water.renderOrder=sky.sea.renderOrder;
  stage.add(forest,water);U.chartOffset.value.set(0,0);
  const front=[0,0,0,8,0x056b22,0x0ff22e,0x69ff57,1.62],back=[0,0,-3,8,0x7a0610,0xf2081f,0xff8457,1.62];
  function plant(records){
   const tile=new T.Mesh(new T.PlaneGeometry(24,24));
   tile.geometry.computeBoundingSphere();
   const ridge=tile.geometry.ridge=new Float32Array(records.flat());
   ridge.plantedAt=-2;
   edge.value=370;
   sky.ridges.gather(tile,view.position,new T.Frustum());
   sky.ridges.flush();tile.geometry.dispose();
  }
  plant([front]);
  const shore=changes(stage,view,patch,296,324,.5);
  water.visible=false;
  plant([front,back]);
  const pair=changes(stage,view,patch,296,324,.5);
  plant([back,front]);
  const reversed=changes(stage,view,patch,296,324,.5);
  // A single crown far outside the detailed shadow map. Overhead
  // shelter is fixed, the projected shadow must cross the trunk.
  function shade(side){
   U.sunDir.value.set(side,.72,0).normalize();
   sky.ridges.cast(r,0,222);
   const target=sky.ridges.page,N=target.width,grid=U.forestGrid.value;
   const row=round(N*(.5-grid.y*grid.z)-.5),mid=N/2;
   r.readRenderTargetPixels(target,mid-48,row,96,1,pixels);
   let cover=0,projected=0,average=0;
   for(let j=0;j<96;j++){
    cover=max(cover,pixels[j*4]);
    projected+=pixels[j*4+1];
    average+=(j-47.5)*pixels[j*4+1];
   }
   return {cover,centre:average/projected};
  }
  plant([front]);
  const east=shade(1),west=shade(-1);
  plant([front,back]);
  const dense=shade(1);
  // Keep geometry, light and the eye fixed. Move only the pilot across
  // each streaming boundary, measuring actual output including blending.
  const test=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.1,20);
  eye.position.set(0,4,8);test.background=new T.Color(0);
  const geo=new T.PlaneGeometry(2,2);
  for(const [name,v] of Object.entries({color:[.9,.7,.5],meadow:[.5,.6,.4],
    climate:[30,.04,1],cut:[.5,.6,.2,.2]})){
   geo.setAttribute(name,new T.Float32BufferAttribute([...v,...v,...v,...v],v.length));
  }
  const aa=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA8,gl.SAMPLES).includes(4)?
   new T.WebGLMultisampleRenderTarget(128,128,{samples:4}):null;
  function light(target){
   r.info.reset();r.setRenderTarget(target);r.render(test,eye);
   r.readRenderTargetPixels(target,0,0,128,128,pixels);
   let sum=0;
   for(let i=0;i<128*128*4;i+=4)sum+=pixels[i]+pixels[i+1]+pixels[i+2];
   return sum;
  }
  const fades={};
  for(const [kind,mat,limit,band] of [
   ['isle',sky.rock,162,72],['crystal',sky.tideglass??=tideglassPaint(T,sky),153,60],
   ['inn',sky.rock,232,72],['land',sky.terrain,370,88],
   ['alpine',sky.alpine,162,66],['track',sky.track,206,72],
   ...(aa?[['isleAA',sky.rock,162,72]]:[])
  ]){
   const obj=new T.Mesh(geo,mat);obj.position.y=4;test.add(obj);
   const area={retreats:[],gardens:[],towns:[],isles:[],falls:[],crossings:[]};
   if(kind.startsWith('isle'))area.isles.push({group:obj});
   if(kind==='crystal')area.gardens.push(obj);
   if(kind==='inn')area.retreats.push(obj);
   U.horizon.value.set(0,0,370);
   const target=kind==='isleAA'?aa:patch;
   coastSamples.value=target.samples||1;
   const full=light(target);
   fades[kind]=[0,.001,.125,.25,.5,.75,.875,1,.5,.001,0].map(f=>{
    const d=limit-band*f;
    if(kind==='land'||kind==='track'||kind==='alpine')U.horizon.value.set(0,d,370);
    else visibleCoast(area,{x:d,s:0});
    return Math.round(1000*light(target)/full);
   });
   test.remove(obj);
   if(U.canopyWeight.value!==1)throw Error('Leaked fade on '+kind);
  }
  coastSamples.value=1;geo.dispose();aa?.dispose();
  r.setRenderTarget(null);film.dispose();patch.dispose();
  return {valleys,shore,pair,reversed,east,west,dense,fades,gl:gl.getError()};
 };
}
(async()=>{
 const html=require('../sunwake/build.cjs')
  .replace('return {plant,seed,gather,flush,ridgeEnd,cast,forestTime};','return {plant,seed,gather,flush,ridgeEnd,cast,forestTime,page};')
  .replace('return {resize,draw,locate};','return {resize,draw,locate,scene,renderer,camera,sky,U};')
  .replace('resize();frame=requestAnimationFrame(tick);',()=> '('+rig.toString()+')();');
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const errors=[],page=await b.newPage({offline:true,viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-500))});
  await page.route('https://horizon.test/',r=>r.fulfill({contentType:'text/html',body:html}));
  await page.goto('https://horizon.test/');await page.click('#go');
  if(await page.locator('#firstPost[open]').count())await page.click('#postSkip');
  const zones=(process.env.ZONES||'6').split(',').map(Number);
  const result=await page.evaluate(zones=>horizon(zones),zones);
  console.log(result);
  assert.deepEqual(errors,[]);assert.equal(result.gl,0);
  for(const [kind,samples] of Object.entries(result.fades)){
   const expected=[0,0,43,156,500,844,957,1000,500,0,0];
   samples.forEach((v,i)=>assert(Math.abs(v-expected[i])<=6,kind+' at step '+i+' gave '+v));
   assert.equal(samples[4],samples[8],kind+' changed on the return trip');
  }
  for(const name of ['shore','pair','reversed']){
   assert(result[name].total>1000,name+' never changed');
   assert.equal(result[name].large,0,name+' popped');
  }
  assert.deepEqual(result.pair,result.reversed);
  assert(result.east.centre< -8&&result.west.centre>8,'Distant shadow did not move with light');
  assert.equal(result.east.cover,result.west.cover,'Time changed ground cover');
  assert(result.east.cover>70&&result.dense.cover>result.east.cover,'Missing overlapping shelter');
  for(const [id,pass] of Object.entries(result.valleys)){
   assert(pass.total>1000,'Empty horizon test in zone '+id);
   if(id==='6')assert(pass.large<5,'Abrupt forest changes');
   assert(pass.largestFrame<10,'Burst at the horizon in zone '+id);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
