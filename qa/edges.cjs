// Run the real scenery pass in isolation, then exercise its budget during flight.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
function rig(){
 const raf=requestAnimationFrame;
 window.requestAnimationFrame=fn=>fn===tick?0:raf(fn);
 sound=false;resize();draw();
 window.checkEdges=async()=>{
  await Promise.all(booksOfPaint.map(i=>i.decode()));
  bayStart(true,6);g.bay.launched=true;headlightOn=true;
  const {renderer:r,U,sky,lightPass:{view}}=world,gl=r.getContext();
  const small=matchMedia('(pointer:coarse)').matches;
  function state(){
   draw();
   r.setRenderTarget(view);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete scene');
   const samples=gl.getParameter(gl.SAMPLES);
   r.setRenderTarget(null);
   if(gl.getError()||view.depthTexture.image.width!==view.width||U.rasterHeight.value!==view.height)
    throw Error('Invalid scenery attachments');
   return [samples,sky.quality];
  }
  // Sweep a subpixel rule through one pixel. A strobing rule goes
  // completely missing in some phases, even if it looks sharp at rest.
  function sweep(){
   const T=window.THREE,scene=new T.Scene(),camera=new T.OrthographicCamera(-view.width/2,view.width/2,view.height/2,-view.height/2,.1,10);
   scene.background=new T.Color(0xffffff);
   const line=new T.Mesh(new T.PlaneGeometry(32,.75),new T.MeshBasicMaterial({color:0}));
   scene.add(line);
   const x=floor(view.width/2),y=floor(view.height/2),pixels=new Uint8Array(16),ink=[];
   // Verify that this frame's colour and depth are resolved before
   // the light pass can sample any smaller copies of the scene.
   const blit=gl.blitFramebuffer,mip=gl.generateMipmap;
   let mask=0,levels=0;
   gl.blitFramebuffer=function(...args){mask=args[8];return blit.apply(this,args)};
   gl.generateMipmap=function(...args){
    const both=gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT;
    if(view.samples&&(mask&both)!==both)throw Error('Stale scenery mipmaps');
    levels++;return mip.apply(this,args);
   };
   for(let i=0;i<16;i++){
    mask=0;
    line.position.set(0,y-view.height/2+(i+.33)/16,-1);
    r.setRenderTarget(view);r.render(scene,camera);r.setRenderTarget(null);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,r.properties.get(view).__webglFramebuffer);
    gl.readPixels(x,y-1,1,4,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
    ink.push(4-(pixels[0]+pixels[4]+pixels[8]+pixels[12])/255);
   }
   gl.blitFramebuffer=blit;gl.generateMipmap=mip;
   if(levels!==ink.length)throw Error('Expected one mip chain for each frame');
   line.geometry.dispose();line.material.dispose();
   return [Math.min(...ink),Math.max(...ink)].map(v=>+v.toFixed(3));
  }
  const feed=(n,hz)=>{while(n--)world.draw.pace(1/hz);return state()};
  const start=state(),filtered=sweep();
  const ext=gl.getExtension('EXT_texture_filter_anisotropic');
  let aniso;
  if(ext){
   const old=gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY);
   gl.bindTexture(gl.TEXTURE_2D_ARRAY,r.properties.get(U.paintBook.value).__webglTexture);
   aniso=gl.getTexParameter(gl.TEXTURE_2D_ARRAY,ext.TEXTURE_MAX_ANISOTROPY_EXT);
   gl.bindTexture(gl.TEXTURE_2D_ARRAY,old);
  }
  world.draw.pace(.8);
  const pause=state(),retreat=feed(16,25),single=sweep(),wait=feed(60,60);
  const recover=feed(870,60),low=feed(120,25),full=feed(2040,60);
  return {small,start,aniso,filtered,single,pause,retreat,wait,recover,low,full};
 };
}
(async()=>{
 const html=require('../sunwake/build.cjs')
  .replace('return {resize,draw,locate};','return {resize,draw,locate,renderer,U,sky,lightPass};')
  .replace('prelink(){renderer.compile(scatter,ortho);','view,prelink(){renderer.compile(scatter,ortho);')
  .replace('resize();frame=requestAnimationFrame(tick);',()=> '('+rig.toString()+')();');
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const profile of ['desktop','phone','fallback']){
   const phone=profile!=='desktop',errors=[];
   const p=await b.newPage({offline:true,isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?2:1,
    viewport:phone?{width:844,height:390}:{width:1920,height:1080}});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text().slice(-700))});
   if(profile==='fallback')await p.addInitScript(()=>{
    WebGL2RenderingContext.prototype.getInternalformatParameter=()=>new Int32Array();
   });
   await p.route('https://edges.test/',r=>r.fulfill({contentType:'text/html',body:html}));
   await p.goto('https://edges.test/');await p.click('#go');
   const v=await p.evaluate(()=>checkEdges());
   console.log(profile,JSON.stringify(v));
   assert.deepEqual(errors,[]);assert.equal(v.small,phone);
   if(v.aniso!==undefined)assert.equal(v.aniso,phone?2:4);
   if(profile==='fallback')assert.deepEqual(v.start,[0,0]);
   else{
    assert([2,4].includes(v.start[0]));
    assert(v.filtered[0]>0&&v.filtered[1]-v.filtered[0]<v.single[1]-v.single[0]);
   }
   for(const key of ['pause','recover','full'])assert.deepEqual(v[key],v.start);
   for(const key of ['retreat','wait'])assert.deepEqual(v[key],[0,0]);
   assert.deepEqual(v.low,[0,2]);
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
