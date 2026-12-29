// Fixed Wren Post approach and meadow passes, rendered with the game camera.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
function rig(){
 const raf=requestAnimationFrame;
 window.requestAnimationFrame=f=>f===tick?0:raf(f);
 sound=false;resize();draw();
 window.ready=Promise.all(booksOfPaint.map(img=>img.decode()));
 window.checkJoinery=()=>{
  const designs=new Set(),T=window.THREE;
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
 window.bank=([x,s,alt,deg,dip,night=.132,id=0])=>{
  if(!g.bay||region.id!==id)bayStart(true,id);
  controls.reset();
  const v=g.bay,e=g.coast,y=localGround(id,x,s)+alt,heading=deg*PI/180;
  Object.assign(v,{launched:true,say:null,quest:null,pin:null,pilot:null,phase:45});
  Object.assign(e,{x,s,y,target:y,heading,speed:0,vertical:0,attitude:null,aimPitch:0,look:0,
    viewpoint:{x,s,y,tilt:-dip},age:11,coach:null});
  time=48;g.N=night;syncWilds(e);
  for(let i=0;i<24;i++)e.chart.update(e);
  for(let i=0;i<4;i++)draw();
  const {renderer,scene}=world,info=renderer.info;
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
  const body=html.replace('return {resize,draw,locate};','return {resize,draw,locate,renderer,scene};')
    .replace('resize();frame=requestAnimationFrame(tick);',()=> '('+rig.toString()+')();');
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-530))});
  await p.route('https://wren.test/',r=>r.fulfill({contentType:'text/html',body}));
  await p.goto('https://wren.test/');await p.evaluate(()=>window.ready);
  await p.click('#go');
  await p.addStyleTag({content:'#sunwakeApp > :not(#world):not(#view){visibility:hidden!important}#world{visibility:visible!important}#chart{display:none!important}*{transition:none!important}'});
  fs.mkdirSync('output',{recursive:true});
  // Survey coordinates, height above local terrain, bearing, dip, time and zone.
  const joinery=process.argv[2]==='joinery';
  if(joinery)assert.equal(await p.evaluate(()=>checkJoinery()),4);
  const views=process.env.POSES?JSON.parse(process.env.POSES):joinery?[
   // Sunflower Bank in daylight and at night, then both faces of the Blue Basket.
   [316,-284,3,96,.24,.132,6],[318,-284,2.4,106,.14,.84,6],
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
   console.log(JSON.stringify(result));
   assert.deepEqual(errors,[]);assert(!result.gl&&result.tri>10000);
   if(!process.env.POSES&&!joinery){
    if(i<5)assert(result.shrubs>0&&result.shoots>0,'Missing bank detail');
    else{
     assert(result.grass&&result.flowers,'Missing meadow or flowers');
     if(pose[2]<7)assert(result.fine,'Missing close grass');
    }
   }
   const prefix=joinery&&mobile?'joinery-touch':process.argv[2]||'bank';
   await p.screenshot({path:'output/'+prefix+'-'+i+'.jpg',quality:95});
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
