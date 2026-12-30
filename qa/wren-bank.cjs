// Fixed Wren Post approach and meadow passes, rendered with the game camera.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
function rig(){
 const raf=requestAnimationFrame;
 window.requestAnimationFrame=f=>f===tick?0:raf(f);
 sound=false;resize();draw();
 window.ready=Promise.all(booksOfPaint.map(img=>img.decode()));
 window.checkCoast=()=>{
  const count=()=>world.scene.getObjectByName('Garden grass0').geometry.instanceCount;
  const run=(n,dt)=>{
   for(let i=0;i<n;i++)world.draw.pace(dt);
   draw();return count();
  };
  return [count(),run(800,1/60),run(174,1/30),run(2000,1/60)];
 };
 window.checkOrgan=()=>{
  const keys=world.scene.getObjectByName('Organ keys');
  const v=g.bay,e=g.coast,site=v.pages.find(a=>a.design==='pipes');
  const p=site.points[0],scale=keys.parent.scale.x;
  const cells=flightCharts.get(region.id).cells;
  for(const side of [-1,1]){
   const along={t:2},across={t:2};
   airContact(cells,p.x+side*2*scale,p.s-19*scale,p.y,0,38*scale,0,along);
   airContact(cells,p.x,p.s,p.y,side*19*scale,0,0,across);
   if(along.t<=1||across.t>1)throw Error(site.name+' passage or pipe collision');
  }
  const pos=keys.geometry.attributes.position,start=pos.array.slice(),version=pos.version;
  draw();
  if(pos.version!==version)throw Error('Idle organ uploading vertices');
  v.souvenir={place:site.folio,p,at:e.age-1.5,heading:0,pace:1};
  draw();
  const played=start.some((n,i)=>pos.array[i]<n-.12);
  v.souvenir=null;draw();
  if(!played||!start.every((n,i)=>n===pos.array[i]))throw Error('Stuck organ keys');
  return site.name;
 };
 window.checkVerge=()=>{
  const {geometry,material}=world.scene.getObjectByName('Garden grass2');
  const sheet=material.uniforms.lanes.value;
  const wear=Array.from({length:10},(_,i)=>laneWear(sheet,109+i,-351));
  let shoulders=0;
  for(let i=0;i<geometry.instanceCount;i++)if(geometry.attributes.root.getW(i)<0)shoulders++;
  return {wear,shoulders};
 };
 // Exercise the actual wind function across a gust. A fixed camera
 // alone can't distinguish a bend from a change of blade length.
 window.checkBend=()=>{
  const gl=document.createElement('canvas').getContext('webgl2');
  const program=gl.createProgram();
  function shader(type,src){
   const s=gl.createShader(type);
   gl.shaderSource(s,'#version 300 es\nprecision highp float;\n#define texture2D texture\n'+src);
   gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s);gl.deleteShader(s);
  }
  shader(gl.VERTEX_SHADER,grassBend+`
   out vec3 p;
   void main(){
    float t=float(gl_VertexID/3)*.1;
    int i=gl_VertexID%3;
    p=arcAt(vec2(sin(t),cos(t*.7)),i==0?0.:i==1?.54:1.,.54);
    gl_Position=vec4(p,1.);
   }`);
  shader(gl.FRAGMENT_SHADER,'out vec4 c;void main(){c=vec4(1.);}');
  gl.transformFeedbackVaryings(program,['p'],gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const points=new Float32Array(9*64),buffer=gl.createBuffer();
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buffer);
  gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,points.byteLength,gl.STREAM_READ);
  gl.enable(gl.RASTERIZER_DISCARD);
  gl.beginTransformFeedback(gl.POINTS);
  gl.drawArrays(gl.POINTS,0,points.length/3);
  gl.endTransformFeedback();
  gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,points);
  gl.deleteBuffer(buffer);gl.deleteProgram(program);
  if(gl.getError())throw Error('Wind readback failed');
  let err=0;
  for(let i=0;i<points.length;i+=9){
   const [x,y,z,u,v,w,a,b,c]=points.subarray(i,i+9);
   err=Math.max(err,Math.hypot(x,y,z),Math.abs(Math.hypot(u,v,w)-.54),Math.abs(Math.hypot(a-u,b-v,c-w)-.46));
  }
  return {err,swing:Math.abs(points[6]-points[16*9+6])};
 };
 window.checkJoinery=()=>{
  const designs=new Set(),T=window.THREE;
  // Each pier face has two side triangles and a planar cap. The last
  // face must reach one full turn without switching projection axes.
  const supports=facets(T);
  supports.masonry(38);
  supports.drum(318,-1,-284,1.785,1.296,8,'#83717a',10);
  supports.post(316,0,-284,.31,.19,3,'#784444',7);
  const pier=supports.mesh(null).geometry,uv=pier.attributes.bevel;
  for(const [start,n] of [[0,10],[90,7]])for(let j=0;j<n;j++){
   const base=start+9*j;
   for(const [k,side] of [0,0,1,1,0,1].entries()){
    const idx=4*(base+k);
    if(!uv.normalized||uv.array[idx]!==Math.round(255*(j+side)/n)||!uv.array[idx+1])throw Error('Stretched column');
   }
   if(uv.getY(base+6))throw Error('Wrapped cap');
  }
  pier.dispose();
  for(const seed of [0,1,2,3]){
   const b=facets(T,true),shop=shopPieces(b,seed,'#934328');
   for(const side of [-1,1]){
    shop.bureau(side*2,0,0,1.22,1.63,6.2,1);
    shop.bureau(side*4,0,0,1.04,1.18,3.85,2);
    shop.bureau(side*6,0,0,.86,1.28,1.02,3);
   }
   goods(b,b,2,1.63,0,1,0,1);
   shop.lamp(0,2.9,0,4,6);
   b.masonry(19);
   b.glass(0,1,0,.2,.28,.4,'#fff0ac',8);
   b.box(0,0,0,1,1,1,'#664422');
   const geo=b.mesh(null).geometry,{masonry,bevel,position}=geo.attributes;
   if(!position.array.every(Number.isFinite)||position.count!==bevel.count||
    masonry.count!==position.count||masonry.getX(masonry.count-1)!==19)throw Error('Invalid fixture batch');
   if(masonry.array.includes(21))throw Error('Repeated drawer sheet');
   for(const kind of [22,46,86,87,89])if(!masonry.array.includes(kind))throw Error('Missing finish '+kind);
   for(let i=0;i<masonry.count;i++)if(masonry.getX(i)===46){
    const [u,v]=bevel.array.subarray(4*i,4*i+2);
    designs.add((u>=128?1:0)+(v>=128?2:0));
   }
   geo.dispose();
  }
  return designs.size;
 };
 window.bank=([x,s,alt,deg,dip,night=.132,id=0,phase=45])=>{
  if(!g.bay||region.id!==id)bayStart(true,id);
  controls.reset();
  const v=g.bay,e=g.coast,y=localGround(id,x,s)+alt,heading=deg*PI/180;
  Object.assign(v,{launched:true,say:null,quest:null,pin:null,pilot:null,phase});
  Object.assign(e,{x,s,y,target:y,heading,speed:0,vertical:0,attitude:null,aimPitch:0,look:0,
    viewpoint:{x,s,y,tilt:-dip},age:11,coach:null});
  time=48;g.N=night;syncWilds(e);
  for(let i=0;i<24;i++)e.chart.update(e);
  for(let i=0;i<4;i++)draw();
  if(window.shore){
   for(let i=0;i<150&&world.sky.terrain.uniforms.apron.value>0;i++)draw();
   if(world.sky.terrain.uniforms.apron.value>0)throw Error('Unfinished coastal tiles');
  }
  const {renderer,scene}=world,info=renderer.info;
  // Production spreads the wood over several frames as we approach.
  if(id===0&&bellsongPlot(x,s)){
   for(let i=0;i<160&&!scene.getObjectByName('Bellsong Wood');i++)draw();
   if(!scene.getObjectByName('Bellsong grass')?.geometry.instanceCount)throw Error('Missing Bellsong grass');
  }
  info.autoReset=false;info.reset();draw();
  const tri=info.render.triangles,calls=info.render.calls;
  info.autoReset=true;
  const instances=name=>scene.getObjectByName('Garden '+name).geometry.instanceCount;
  return {id,x,s,y,tri,calls,shrubs:instances('shrubs'),shoots:instances('shoots'),grass:instances('grass2'),
   fine:instances('fineGrass'),flowers:instances('flowers'),gl:renderer.getContext().getError()};
 };
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const mobile=!!process.env.MOBILE,errors=[];
  const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1168,height:704},hasTouch:mobile,isMobile:mobile,offline:true});
  const html=process.env.BASE?fs.readFileSync(process.env.BASE,'utf8'):require('../sunwake/build.cjs');
  const body=html.replace('return {resize,draw,locate};','return {resize,draw,locate,renderer,scene,sky};')
    .replace('resize();frame=requestAnimationFrame(tick);',()=> '('+rig.toString()+')();');
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-530))});
  await p.route('https://wren.test/',r=>r.fulfill({contentType:'text/html',body}));
  await p.goto('https://wren.test/');await p.evaluate(()=>window.ready);
  await p.click('#go');
  await p.addStyleTag({content:'#sunwakeApp > :not(#world):not(#view){visibility:hidden!important}#world{visibility:visible!important}#chart{display:none!important}*{transition:none!important}'});
  fs.mkdirSync('output',{recursive:true});
  // Survey coordinates, height above local terrain, bearing, dip, time and zone.
  const joinery=process.argv[2]==='joinery',verge=process.argv[2]==='verge';
  if(joinery)assert.equal(await p.evaluate(()=>checkJoinery()),4);
  if(verge){
   const {err,swing}=await p.evaluate(()=>checkBend());
   assert(err<.00001&&swing>.2,'Wind must bend the grass at fixed segment lengths');
  }
  const organs=process.argv[2]==='organs';
  const shore=process.argv[2]==='shore';
  if(shore)await p.evaluate(()=>window.shore=true);
  const views=process.env.POSES?JSON.parse(process.env.POSES):shore?[
   [-83,-317,6,92,.065,.14,6],[-72,-319,8,108,.11,.14,6],
   [-60,-318,6,96,.085,.14,6],[-55,-343,16,124,.45,.14,6]
  ]:organs?[
   [-61,-85,17,6,.01,.11,6],[-65,-84,18,11,.03,.96,6,174],
   [-346,56,15,0,-.04,.21,1],[-356,410,24,0,-.04,.11,2],
   [-66,-484,17,0,0,.24,3],[-206,36,17,0,0,.77,5,212],[44,-484,17,0,0,.22,9],
   [-60,-45,11,61,.39,.14,6]
  ]:verge?[
   [114,349,1.33,18,.31,.18,6],[116,362,2.5,17,.8,.17,6],
   [109,361,2.9,221,.64,.154,6],[112,360,5,22,1.14,.15,6],[-43,395,2.6,8,.32,.16,0]
  ]:joinery?[
   // Sunflower Bank in daylight and at night, then both faces of the Blue Basket.
   [316,-284,3,96,.24,.132,6],[318,-284,2.4,106,.14,.84,6],
   [320,-285,3.6,97,.485,.14,6],[328,-284,2.61,145,.18,.164,6],
   [109.64,390.87,2.5,-134,.12,.132,6],[109.64,390.87,2.5,44,.12,.132,6]
  ]:[
   [-21,-96,7.04,197,.315],[-21,-99,1.57,197,.305],[-22,-101,1.4,197,.36],
   [-21,-96,5.25,197,.23],[-21,-96,7.04,197,.315,.84],
   // Low over Whalesong, then cross the sunlit ridge in Marigold.
   [222,187,4.14,126,.84],[-22,188,6,48,.55,.132,6],
   [-22,188,1.7,48,.85,.132,6],[-22,188,10,48,.7,.132,6]
  ];
  for(const [i,pose] of views.entries()){
   const result=await p.evaluate(a=>bank(a),pose);
   if(shore&&i===0){
    const counts=await p.evaluate(()=>checkCoast());
    console.log('Coastal grass patches',counts);
    const [base,wide,low,again]=counts;
    assert(wide>base&&low<base&&again===wide,'Field distance must change the drawn plants');
   }
   if(organs)result.site=await p.evaluate(()=>checkOrgan());
   console.log(JSON.stringify(result));
   assert.deepEqual(errors,[]);assert(!result.gl&&result.tri>10000);
   if(!process.env.POSES&&joinery&&(i===2||i===3))
    assert(result.grass&&result.fine&&result.flowers,'Bare station banks');
   if(!process.env.POSES&&verge&&i===0){
    const {wear,shoulders}=await p.evaluate(()=>checkVerge());
    assert(shoulders&&result.grass&&result.fine,'Missing individual verge blades');
    assert(wear[0]===1&&wear.at(-1)===0&&wear.filter(v=>v>0&&v<1).length>=3&&
     wear.every((v,j)=>!j||v<=wear[j-1]),'Missing gradual transition along the Blue Basket approach '+wear);
   }
   if(!process.env.POSES&&!joinery&&!verge&&!organs&&!shore){
    if(i<5)assert(result.shrubs>0&&result.shoots>0,'Missing bank detail');
    else{
     assert(result.grass&&result.flowers,'Missing meadow or flowers');
     if(pose[2]<7)assert(result.fine,'Missing close grass');
    }
   }
   const prefix=(joinery||verge||organs||shore)&&mobile?process.argv[2]+'-touch':process.argv[2]||'bank';
   await p.screenshot({path:'output/'+prefix+'-'+i+'.jpg',quality:95});
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
