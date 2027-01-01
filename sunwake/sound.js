// A pentatonic music box above a filtered wash of wind. No samples.
function read(key,def=0){try{return Number(localStorage.getItem('sunwake-'+key)??def)}catch{return def}}
function save(key,v){try{localStorage.setItem('sunwake-'+key,v)}catch{}}
let sprayLevel,sprayPan;
let sound=!!read('sound',1),ac,bus,air,wind,stereo;
function listen(){
 if(!sound)return;
 try{
  if(!ac){
   ac=new (window.AudioContext||window.webkitAudioContext)();
   bus=ac.createGain();bus.gain.value=.55;bus.connect(ac.destination);
   const samples=ac.createBuffer(1,round(ac.sampleRate*2.5),ac.sampleRate);
   const a=samples.getChannelData(0);
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
   const src=ac.createBufferSource();src.buffer=samples;src.loop=true;
   air=ac.createBiquadFilter();air.type='lowpass';air.frequency.value=340;
   wind=ac.createGain();wind.gain.value=0;
   src.connect(air);air.connect(wind);
   if(ac.createStereoPanner){stereo=ac.createStereoPanner();wind.connect(stereo);stereo.connect(bus)}
   else wind.connect(bus);
   src.start();
   // The falls use an independent, brighter band of noise.
   const water=ac.createBufferSource(),filter=ac.createBiquadFilter();
   water.buffer=samples;water.loop=true;
   filter.type='bandpass';filter.frequency.value=1470;filter.Q.value=.463;
   sprayLevel=ac.createGain();sprayLevel.gain.value=0;
   water.connect(filter);filter.connect(sprayLevel);
   if(ac.createStereoPanner){
    sprayPan=ac.createStereoPanner();sprayLevel.connect(sprayPan);sprayPan.connect(bus);
   }else sprayLevel.connect(bus);
   water.start(0,1.27);
  }
  if(ac.state==='suspended')ac.resume().catch(()=>{});
  volume(true);
 }catch{}
}
function volume(on){
 if(bus)bus.gain.setTargetAtTime(on&&sound?.55:0,ac.currentTime,.035);
}
function fallsSound(falls,frame,x){
 if(!sprayLevel||!sound)return;
 let power=0,side=0;
 if(mode==='fly'||mode==='landing'){
  for(const fall of falls){
   const dx=fall.position.x-frame.x,dz=fall.position.z+frame.s;
   const lateral=dx*frame.c+dz*frame.sine-x;
   const forward=dx*frame.sine-dz*frame.c;
   const amount=ramp(31,7,hypot(lateral,forward))**2;
   if(amount>power){
    power=amount;side=lateral/hypot(lateral,forward,1);
   }
  }
 }
 sprayLevel.gain.setTargetAtTime(power*.155,ac.currentTime,.145);
 if(sprayPan)sprayPan.pan.setTargetAtTime(side*.853,ac.currentTime,.195);
}
function breeze(speed,turn){
 if(!wind||!sound)return;
 const now=ac.currentTime;
 wind.gain.setTargetAtTime(.043+speed*.003,now,.32);
 air.frequency.setTargetAtTime(210+speed*16+abs(turn)*340,now,.19);
}
function tone(i,vol=.1,duration=.76,delay=0,bend=1,attack=.014){
 if(!sound||!bus)return;
 const freq=196*2**(floor(i/5)+[0,2,4,7,9][(i%5+5)%5]/12);
 const time=ac.currentTime+delay;
 const o=ac.createOscillator(),a=ac.createGain();
 o.frequency.setValueAtTime(freq,time);
 if(bend!==1)o.frequency.exponentialRampToValueAtTime(freq*bend,time+duration*.72);
 a.gain.setValueAtTime(.0001,time);a.gain.exponentialRampToValueAtTime(vol,time+attack);
 a.gain.exponentialRampToValueAtTime(.0001,time+duration);
 o.connect(a);a.connect(bus);o.start(time);o.stop(time+duration+.01);
}
function bell(i=5){
 tone(i,.15,1.18);tone(i+5,.05,.59);tone(i+8,.019,.34);tone(i,.036,1.34,.19);
}
function chirp(){
 tone(5,.113,.44,0,1.61,.082);tone(9,.088,.5,.15,.86,.042);
}
function phrase(base=0){
 [0,3,5,7].forEach((n,j)=>tone(base+n,.088,2.6,j*.128,1,.13));
}
function whistle(direction){
 if(direction){
  tone(3,.079,.98,0,direction>0?1.82:.64,.26);
  tone(8,.037,1.12,.088,direction>0?1.82:.64,.22);
 }else{
  tone(3,.044,1.82,0,2,.4);tone(6,.025,1.42,.21,1.67,.48);
 }
}
function splash(){
 for(let i=0;i<6;i++)tone(7+i%4,.073,.21,i*.043,.36);
}
function whaleCall(){
 tone(-4,.157,2.17,0,1.69,.49);tone(1,.047,1.8,.22,1.57,.39);
 tone(-1,.1,1.97,.94,.74,.21);
}
let nextBeat=0,beatIndex=0;
function windSound(){
 if(!wind||!sound)return;
 const now=ac.currentTime,cross=min(1.65,abs(g.wind)),fast=ramp(10,21,g.speed);
 const rush=mode==='landing'?1-g.slow:1;
 const rain=g.bay?(g.bay.front?.rain||0)*.143:
  max((g.gale||0)*.126,(g.level.biome==='rain'||g.level.weather==='rain')?.29:0);
 const power=(.035+.13*fast+.21*cross+rain+.06*ramp(.15,0,g.alt))*rush;
 wind.gain.setTargetAtTime(power,now,.19);
 air.frequency.setTargetAtTime(220+fast*912+cross*715+rain*4100+abs(g.roll)*320,now,.21);
 if(stereo)stereo.pan.setTargetAtTime(clamp(-g.wind*.81,-1,1),now,.14);
 if(time>nextBeat&&mode==='fly'){
  const tune=g.level.boss?[0,3,2,0,3,1,3,2]:g.N>.5?[0,4,3,7,5,3,4,2]:[0,3,5,7,6,3,4,2];
  const n=tune[beatIndex%8]-4;
  tone(n,.057,2.26,0,1,.095);
  if(beatIndex%4===0)tone(n-5,.091,3.42,0,1,.34);
  if(fast>.35)tone(n+5,.047,.76,.21);
  if(rain)tone(10+beatIndex%5,.034,.27,.08,.46);
  beatIndex++;nextBeat=time+mix(.88,.38,fast);
 }
}
