// Fixed Wren Post approach, rendered offline with the game camera.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
function rig(){
 const raf=requestAnimationFrame;
 window.requestAnimationFrame=f=>f===tick?0:raf(f);
 sound=false;resize();draw();
 window.ready=Promise.all(booksOfPaint.map(img=>img.decode()));
 window.bank=([x,s,alt,deg,dip,night=.132])=>{
  if(!g.bay)bayStart(true,0);
  controls.reset();
  const v=g.bay,e=g.coast,y=localGround(0,x,s)+alt,heading=deg*PI/180;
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
  return {x,s,y,tri,calls,shrubs:instances('shrubs'),shoots:instances('shoots'),gl:renderer.getContext().getError()};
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
  // Survey coordinates, height above local terrain, bearing and dip.
  const views=process.env.POSES?JSON.parse(process.env.POSES):[
   [-21,-96,7.04,197,.315],[-21,-99,1.57,197,.305],[-22,-101,1.4,197,.36],
   [-21,-96,5.25,197,.23],[-21,-96,7.04,197,.315,.84]
  ];
  for(const [i,pose] of views.entries()){
   const result=await p.evaluate(a=>bank(a),pose);
   console.log(JSON.stringify(result));
   assert.deepEqual(errors,[]);assert(!result.gl&&result.tri>10000);
   if(!process.env.POSES)assert(result.shrubs>0&&result.shoots>0,'Missing bank detail');
   await p.screenshot({path:'output/'+(process.argv[2]||'bank')+'-'+i+'.jpg',quality:95});
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
