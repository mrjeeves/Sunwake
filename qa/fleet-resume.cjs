// Real Sunwake source, disposable browser contexts. The AMS transport and
// linked-device save copy are simulated. No production user data is opened.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const html=require('../sunwake/build.cjs');
function rig(){
 const raf=requestAnimationFrame;
 window.requestAnimationFrame=fn=>fn===tick?0:raf(fn);
 sound=false;resize();draw();continueTransfer();
 window.startBay=(zone)=>bayStart(zone!==undefined,zone);
 window.pose=(x,s,y)=>{Object.assign(g.coast,{x,s,y,target:y,heading:.25,speed:0})};
 window.statusOf=()=>[region.id,g.coast?.x,g.coast?.s,g.coast?.y,lastSea(),!!roomFlight.drop.visiting];
}
const body=html.replace('resize();frame=requestAnimationFrame(tick);',()=> '('+rig.toString()+')();');
const session=(me,host='A')=>({id:'flying',me,host,epoch:0,phase:'live',
 players:['A','B','C'].map(id=>({id,connected:true}))});
const solo={id:null,me:null,host:null,epoch:0,phase:'solo',players:[]};
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[];
 async function open(saved=[],reason='open'){
  const p=await browser.newPage({offline:true,hasTouch:true,viewport:{width:844,height:390}});
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(({saved,reason})=>{
   for(const [k,v] of saved)localStorage.setItem(k,v);
   const events={};
   window.ams={on(k,f){events[k]=f},launchReason:reason,send(){},sendTo(){},rememberRoom(){window.optedIn=true}};
   window.fire=(k,data)=>events[k]?.(data);
  },{saved,reason});
  await p.route('https://sunwake.test/',r=>r.fulfill({body,contentType:'text/html'}));
  await p.goto('https://sunwake.test/');
  assert.equal(await p.evaluate(()=>!!window.optedIn),true);
  return {p,read:()=>p.evaluate(()=>statusOf()),save:()=>p.evaluate(()=>Object.entries(localStorage)),
   connect:s=>p.evaluate(s=>fire('session',s),s),
   world:()=>p.evaluate(()=>fire('message',{from:'A',data:{room:'flying',sw:2,k:'world',rev:1,epoch:0,
    sea:1,phase:82,skyHeld:true,wind:30,rail:124,light:null,anchor:[15,55,38,0]}}))};
 }
 try{
  const phone=await open();
  await phone.p.evaluate(()=>{startBay(2);pose(46,77,48);dispatchEvent(new Event('pagehide'))});
  const pc=await open(await phone.save());
  await pc.p.evaluate(()=>startBay());
  const home=[2,46,77,48,2,false];
  assert.deepEqual(await pc.read(),home);
  await pc.p.evaluate(()=>{
   pose(24,66,43);
   Object.defineProperty(document,'hidden',{configurable:true,value:true});
   document.dispatchEvent(new Event('visibilitychange'));
   delete document.hidden;
  });
  const savedX=async player=>JSON.parse(new Map(await player.save()).get('sunwake-sea-2-1')).position.x;
  assert.equal(await savedX(pc),24);
  await pc.p.evaluate(()=>{pose(51,53,46);document.dispatchEvent(new Event('freeze'))});
  assert.equal(await savedX(pc),51);
  await pc.p.evaluate(()=>{pose(47,78,49);fire('checkpoint')});
  const soloMove=await open(await pc.save(),'handoff');
  assert.deepEqual(await soloMove.read(),[2,47,78,49,2,false]);
  await soloMove.p.close();
  await pc.p.close();
  await phone.connect(session('B'));await phone.world();
  assert.equal((await phone.read())[5],true);
  await phone.p.evaluate(()=>{pose(41,55,48);fire('checkpoint')});
  const copy=await phone.save();
  await phone.p.close();
  for(const [me,reason] of [['B','handoff'],['C','open']]){
   const next=await open(copy,reason);
   await next.connect(solo);
   await next.connect(session(me));await next.world();
   assert.deepEqual(await next.read(),[1,41,55,48,2,true]);
   await next.connect(solo);
   assert.deepEqual(await next.read(),home);
   assert(!new Map(await next.save()).has('sunwake-crew-return-1'));
   await next.p.close();
  }
  const expired=new Map(copy),key='sunwake-crew-return-1';
  expired.set(key,JSON.stringify({...JSON.parse(expired.get(key)),at:Date.now()-3601000}));
  const late=await open([...expired]);
  await late.connect(session('C'));await late.world();
  assert.notEqual((await late.read())[1],41);
  await late.p.close();
  const host=await open(copy,'handoff');
  await host.connect(session('B','B'));
  assert.deepEqual(await host.read(),[1,41,55,48,2,true]);
  await host.connect(solo);
  assert.deepEqual(await host.read(),home);
  await host.connect(session('A'));
  await host.p.evaluate(()=>{pose(51,61,39);fire('checkpoint')});
  const moved=await open(await host.save(),'handoff');
  await moved.connect(session('A'));
  assert.deepEqual(await moved.read(),[2,51,61,39,2,false]);
  await assert.rejects(moved.p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')};fire('checkpoint')}),/save this flight|quota/);
  assert.deepEqual(errors,[]);
  console.log('Passed solo close, live transfer, guest rejoin, promoted host, host, solo restoration and quota failure.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
