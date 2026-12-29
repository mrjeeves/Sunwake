// Painted medals and lesson sketches. In flight the controls show
// progress while the action plays out along the trail.
function rideMedal(ctx,id,x,y,s){
 const [, , , ,icon,color]=trailGames[id];
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 const disc=(r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill()};
 disc(30,'#7a382a');disc(29,'#fff1a9');disc(26,'#1a2347');
 const g=ctx.createLinearGradient(0,-23,0,24);
 g.addColorStop(0,color);g.addColorStop(1,'#382345');disc(23,g);
 const cream='#fff9dc',ink='#281c43';
 const oval=(x,y,rx,ry,a,c)=>{
  ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,a,0,TAU);ctx.fill();
 };
 if(id==='owlets'){
  for(const d of [-1,1]){
   oval(12*d,-10,4,9,d*.45,ink);
   oval(8*d,1,11,12,0,cream);
   oval(8*d,0,6,7,0,ink);
   oval(8*d-1,-3,2,2,0,'#ffffff');
  }
  ctx.fillStyle='#ffc052';ctx.beginPath();ctx.moveTo(-4,6);ctx.lineTo(0,13);ctx.lineTo(4,6);ctx.fill();
 }else if(id==='sun-moth'){
  for(const d of [-1,1]){
   oval(9*d,-5,6,12,d*.88,cream);
   oval(8*d,8,5,9,-d*.65,'#ffd97c');
   oval(12*d,-7,3,3,0,'#f69555');
  }
  oval(0,1,3,13,0,ink);
 }else if(id==='dew'){
  ctx.fillStyle=cream;ctx.beginPath();ctx.moveTo(0,-18);
  ctx.bezierCurveTo(5,-10,13,-3,13,4);ctx.arc(0,4,13,0,PI);
  ctx.bezierCurveTo(-13,-3,-5,-10,0,-18);ctx.fill();
  oval(2,4,9,10,0,color);oval(-3,0,3,4,.44,'#fff');
 }else if(id==='post'){
  ctx.fillStyle=cream;ctx.beginPath();ctx.roundRect(-16,-10,32,22,3);ctx.fill();
  ctx.strokeStyle='#ab5c43';ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(-15,-8);ctx.lineTo(0,4);ctx.lineTo(15,-8);ctx.stroke();
  oval(0,3,5,5,0,'#a22844');oval(-1,2,1.8,1.8,0,'#ffcf73');
 }else if(id==='seal'){
  for(let j=0;j<10;j++)oval(12*cos(TAU*j/10),12*sin(TAU*j/10),5,5,0,'#a32938');
  disc(14,'#ffd98f');disc(12,'#8d2537');disc(10,'#cf4645');
  ctx.fillStyle=cream;ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(3,-3);ctx.lineTo(8,-1);
  ctx.lineTo(3,2);ctx.lineTo(0,9);ctx.lineTo(-3,2);ctx.lineTo(-8,-1);ctx.lineTo(-3,-3);ctx.fill();
 }else if(id==='bloom'){
  for(let j=0;j<5;j++){
   const a=TAU*j/5;
   oval(9*sin(a),-9*cos(a),6,9,a,'#fff1d8');
   oval(6*sin(a),-6*cos(a),3.8,5,a,'#ffabb0');
  }
  disc(5,ink);disc(3.7,'#ffda86');
 }else if(id==='kite'){
  ctx.strokeStyle=cream;ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(0,6);
  ctx.bezierCurveTo(-2,20,14,7,10,17);ctx.stroke();
  for(const d of [-1,1]){
   ctx.fillStyle=d===1?cream:'#ff6978';ctx.beginPath();ctx.moveTo(0,-18);
   ctx.lineTo(12*d,-6);ctx.lineTo(0,10);ctx.fill();
  }
  ctx.fillStyle=ink;ctx.fillRect(-11,-7,22,1.6);
 }else if(id==='lantern'){
  oval(0,-12,6,6,0,ink);oval(0,-12,3,3,0,color);
  ctx.fillStyle=ink;ctx.fillRect(-12,-12,24,24);
  oval(0,0,11,10,0,'#ffc656');oval(0,0,6,10,0,cream);
  ctx.fillStyle=ink;ctx.fillRect(-1.2,-11,2.4,22);
  ctx.fillStyle=cream;ctx.fillRect(-10,-13,20,2);ctx.fillRect(-10,11,20,2);
  oval(0,16,2,3,0,'#ffca71');
 }else if(id==='bells'){
  oval(-3,12,4,4,0,'#ffb84b');
  ctx.fillStyle=cream;ctx.beginPath();ctx.moveTo(-17,8);
  ctx.bezierCurveTo(-9,6,-13,-15,1,-14);ctx.bezierCurveTo(15,-13,7,6,15,11);ctx.closePath();ctx.fill();
  oval(-1,10,16,3,.1,ink);oval(-1,9,16,1.4,.1,'#ffcb72');
  oval(-4,-6,2.8,5,.44,'#ffc36a');
 }else if(id==='gust'){
  ctx.strokeStyle=cream;ctx.lineWidth=3.3;ctx.lineCap='round';
  for(const d of [-1,1]){
   ctx.beginPath();ctx.moveTo(-15,-3*d);ctx.lineTo(8,-3*d);
   ctx.bezierCurveTo(21,-3*d,15,-19*d,7,-12*d);ctx.stroke();
  }
 }else if(id==='stars'){
  oval(-2,1,14,15,0,cream);oval(3,-4,13,13,0,'#434677');
  ctx.fillStyle='#ffe18b';ctx.beginPath();ctx.moveTo(7,-18);ctx.lineTo(10,-9);ctx.lineTo(18,-6);
  ctx.lineTo(10,-3);ctx.lineTo(7,6);ctx.lineTo(4,-3);ctx.lineTo(-4,-6);ctx.lineTo(4,-9);ctx.fill();
 }else{
  if(id==='rail'){ctx.fillStyle=ink;ctx.fillRect(-19,-4,38,8)}
  ctx.fillStyle=cream;ctx.font='bold 31px "Segoe UI Symbol",sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(id==='rail'?'✦':icon,0,1);
 }
 ctx.restore();
}
// A glance-sized reminder. The introduction keeps the full instructions.
function rideHint(m){
 if(m.shift)return ({
  'sun-moth':'Tap each new light to catch the moth.',
  lantern:'Hold the glow. Switch when it moves.',
  bloom:'Tap the lit button for each bud.',
  seal:'Tap the lit button as the letter hits gold.',
  kite:'Hold the glow. Let go in gold.',
  dew:'Hold the glow for right. Let go for left. Stay in gold.',
  bells:'Tap the new light on each gold beat.'
 })[m.id];
 return ({
  'sun-moth':'Tap the moth or this card on gold.',
  lantern:'Hold until the lantern floats away.',
  bloom:'Tap once for each new bud.',
  seal:'Stamp as the letter crosses gold.',
  gust:m.goal>1?'Follow each arrow as the wind turns.':'Roll with the glowing arrow.',
  post:'Follow the gold thread. Moon on the left, star on the right.',
  kite:'Hold to wind. Let go in gold.',
  dew:'Hold for right. Let go for left. Stay in gold.',
  rail:'Nudge the star to keep it in gold.',
  owlets:'Tap either owl. Follow the gold ring for a special flock.',
  bells:'Ring when each note reaches gold.',
  stars:'Tap a star or its spark in the scenery to steer the crescent.'
 })[m.id];
}
function ridePrompt(m){
 const {id,n,held,value,dir}=m;
 switch(id){
  case 'sun-moth':return ['Tap the glow',0,'Tap'];
  case 'lantern':return [held?'Keep glowing':m.shift?'Hold the glow':'Light the lamp',0,'Hold'];
  case 'bloom':return [m.shift?'Tap the glow':'Open the buds',0,'Tap'];
  case 'seal':return [insideRide(m)&&m.strike!==m.step?'Stamp now!':'Wait for gold',insideRide(m)&&m.strike!==m.step?0:null,'Stamp'];
  case 'post':return !matchLit(m)?['Match the seal',null]:m.seq[n]<0?['Moon · left',-1]:['Star · right',1];
  case 'owlets':{
   const left=owlReady(m,-1),right=owlReady(m,1);
   if(left&&right)return [owlGold(m)<0?'Gold · left':'Gold · right',owlGold(m)];
   return left||right?['Invite an owl',left?-1:1]:['Taking off',null];
  }
  case 'gust':return [dir>0?'Roll right!':'Roll left!',dir];
  case 'stars':return [m.lane===starLane(m)?'Hold course':'Catch the star',2];
  case 'rail':return [insideRide(m)?'In balance':value<m.center?'Tap right':'Tap left',insideRide(m)?null:value<m.center?1:-1];
  case 'dew':return [value<m.center?'Hold to slide right':'Release to drift left',value<m.center?0:null,'Hold'];
  case 'kite':return [!held&&m.shift?'Hold the glow':!held?'Wind the string':insideRide(m)?'Release now!':'Keep winding',!held||insideRide(m)?0:null,held?'Lift':'Hold'];
  case 'bells':return [insideRide(m)&&m.strike!==m.step?'Ring now!':'Watch the note',insideRide(m)&&m.strike!==m.step?0:null,'Ring'];
  default:return ['Catch',0,'Tap'];
 }
}
function wideRide(id){return id==='owlets'||id==='rail'||id==='dew'}
function drawRideGauge(m,canvas,guide=false,preview=null){
 const ctx=canvas.getContext('2d');
 const {id,p,n,goal,t,seq,value}=m;
 const wide=wideRide(id),width=wide?512:360,height=wide?112:60;
 if(canvas.width!==width){canvas.width=width;canvas.height=height}
 const gold='#ffe090',ice='#87fce7',base='#555578',night='#27234b',paper='#fff8d9';
 const block=(x,y,w,h,fill,r=4)=>{
  ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
 };
 const print=(msg,x,y,s,color=paper)=>{
  ctx.fillStyle=color;ctx.font='bold '+s+'px "Segoe UI Symbol",system-ui';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(msg,x,y);
 };
 const gauge=(f,len=159,y=23)=>{block(10,y,len,4,base);if(f>0)block(10,y,len*clamp(f),4,ice)};
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,width/2,height/2);
 const x=i=>90+48*i;
 if(!m.demo&&worldRide(m)){
  if(wide)ctx.translate(38,13);
  const active=id==='lantern'||id==='dew'||id==='rail';
  const total=active?1:m.goal;
  if(active)gauge(p,160,13);
  else for(let i=0;i<total;i++){
   const x=90+(i-(total-1)*.5)*27;
   print(i<n?'✦':'✧',x,15,21,i<n?gold:'#c0cada');
  }
  return;
 }
 if(id==='stars'){
  for(let d=-1;d<=1;d++){
   const mid=x(d);
   ctx.fillStyle=d===m.lane?ice:base;
   ctx.beginPath();ctx.moveTo(mid-13,16);
   ctx.quadraticCurveTo(mid,30,mid+13,16);
   ctx.quadraticCurveTo(mid,42,mid-13,16);ctx.fill();
  }
  const mid=x(starLane(m)),f=clamp(value);
  print('★',mix(90,mid,smooth(2*f)),16-9*sin(PI*f),16,gold);
  print('✦',90,18,11,paper);
 }else if(id==='post'){
  const a=['☾','★'];
  print(a[0],20,14,21,ice);print(a[1],160,14,21,ice);
  block(72,1,36,23,gold,5);print(a[seq[n]>0?1:0],90,12,18,night);
  gauge(n/goal,159,26);
 }else if(id==='owlets'){
  const f=smooth((t-.55)/.84);
  ctx.fillStyle=paper;ctx.beginPath();ctx.moveTo(128,9);ctx.lineTo(104,42);
  ctx.lineTo(128,36);ctx.lineTo(152,42);ctx.fill();
  ctx.fillStyle='#bc544b';ctx.beginPath();ctx.moveTo(128,9);
  ctx.lineTo(123,38);ctx.lineTo(130,46);ctx.fill();
  for(const d of [-1,1]){
   const k=d===owlGold(m)?f:0;
   const x=128+d*mix(99,45,k),y=24+13*k-8*sin(PI*k);
   rideMedal(ctx,id,x,y,.67-.13*k);
   if(d===owlGold(m))print('✦',x-14*d,y+12,24,gold);
  }
 }else if(id==='rail'||id==='dew'){
  const spot=17+222*value,half=222*m.width,mid=17+222*m.center;
  block(5,6,246,28,'#0b1230',14);
  block(10,11,236,18,base,11);
  block(mid-half,6,half*2,28,gold,7);
  for(const x of [mid-half+5,mid+half-8])block(x,10,3,20,'#bd6d39',2);
  block(spot-16,4,32,32,paper,16);
  block(spot-14,6,28,28,night,14);
  ctx.fillStyle=insideRide(m)?ice:paper;
  ctx.beginPath();
  if(id==='rail'){
   for(let j=0;j<8;j++){
    const r=j%2?4.7:12;
    ctx.lineTo(spot+sin(j*PI/4)*r,20-cos(j*PI/4)*r);
   }
  }else{
   ctx.moveTo(spot,9);ctx.bezierCurveTo(spot+22,36,spot-22,36,spot,9);
  }
  ctx.fill();
  block(6,41,244,12,'#090f2d',6);block(8,43,240,8,base);
  if(p>0)block(8,43,240*clamp(p),8,ice);
  if(id==='dew')for(let j=1;j<goal;j++)block(6+240*j/goal,40,4,14,paper,2);
 }else if(id==='bloom'||id==='gust'||id==='sun-moth'){
  if(id==='gust'){
   for(let j=0;j<4;j++)print(m.dir>0?'›':'‹',90+(-51+j*30)*m.dir,11,26,j<2?'#9fa8d8':gold);
   if(goal>1)gauge(n/goal);
  }else if(id==='sun-moth'){
   for(let j=0;j<goal;j++){
    const u=90+39*(j-(goal-1)*.5);
    block(u-13,1,26,26,j<n?ice:j===n?gold:base,13);
    print('✦',u,14,19,j<=n?night:paper);
   }
  }else for(let i=0;i<goal;i++)print(i<n?'✿':'❀',39+34*i,14,22,i<n?'#ff91a7':paper);
 }else if(id==='lantern'){
  block(7,8,166,13,base,8);
  if(p>0)block(7,8,166*p,13,gold,8);
  for(let j=1;j<goal;j++)block(6+166*j/goal,7,2,15,night);
  print('✦',9+p*160,13,21);
 }else{
  const tally=id==='bells'||m.shift&&(id==='seal'||id==='kite');
  const range=tally?117:156;
  block(10,10,range,6,base);
  block(10+range*(m.center-m.width),6,range*2*m.width,14,insideRide(m)?ice:gold);
  const spot=10+range*value;
  block(spot-8,4,16,18,night,8);
  print(id==='bells'?'♪':id==='seal'?'✉':'♦',spot,13,15);
  if(tally)print(n+' / '+goal,153,14,13);
 }
 // A hollow pointer traces only the example. The live marker stays put.
 if(preview!=null){
  const dew=id==='dew',lamp=id==='lantern';
  const x=dew?17+222*preview:lamp?9+160*preview:10+(m.shift?117:156)*preview;
  ctx.save();ctx.beginPath();ctx.arc(x,dew?20:13,dew?13:8,0,PI*2);
  ctx.strokeStyle=night;ctx.lineWidth=6;ctx.stroke();
  ctx.strokeStyle=ice;ctx.lineWidth=3;ctx.stroke();ctx.restore();
 }
}
// Optional help follows the real puzzle state. It only changes the cue
// and the highlighted key, so timing, scoring and misses are unchanged.
function guidedPrompt(m){
 const tap=d=>[d>0?'Tap right':'Tap left',d];
 switch(m.id){
  case 'owlets':{
   const d=owlGold(m);
   return owlReady(m,d)?['Try this owl',d]:ridePrompt(m);
  }
  case 'post':return tap(m.seq[m.n]);
  case 'stars':{
   const d=starLane(m)-m.lane;
   return d?tap(Math.sign(d)):['Stay here',null];
  }
  case 'rail':if(insideRide(m))return [m.held?'Let go':'Stay in gold',null];break;
  case 'dew':{
   // Use opposite sides of the gold band for press and release, so a
   // pilot following the hint needn't alternate on every frame.
   const threshold=m.center+m.width*(m.held?.48:-.6);
   return m.value<threshold?['Hold to go right',0,'Hold']:[m.held?'Let go':'Drift left',null,'Hold'];
  }
  case 'kite':if(m.held)return [insideRide(m)?'Let go now!':'Keep holding',insideRide(m)?null:0,'Hold'];break;
 }
 return ridePrompt(m);
}
const rideGhost=$('#rideGhost');
function hideRideGhost(){
 rideGhost.toggleAttribute('hidden',true);
 return null;
}
// Follow the puzzle clock, including pauses. Never send input or advance
// the real gauge. Only demonstrate the first move of an untouched round.
function showRideGhost(m,catchTarget){
 const id=m.id;
 if(m.tried||m.demo||hiddenRideTips.has(id)||m.rest||id==='post'&&!matchLit(m))return hideRideGhost();
 const elapsed=m.t-.8;
 if(elapsed<0||elapsed>2.32)return hideRideGhost();
 const [,dir]=guidedPrompt(m);
 if(dir==null)return hideRideGhost();
 const key=(m.shift?m.pattern[m.n]:dir)+1;
 const target=catchTarget||rideKeys[key];
 if(!target||target.hidden)return hideRideGhost();
 if(rideGhost.parentNode!==target)target.append(rideGhost);
 rideGhost.toggleAttribute('hidden',false);
 const kite=id==='kite',dew=id==='dew',lamp=id==='lantern',hold=kite||dew||lamp;
 const end=kite?m.center:dew?m.center+m.width*.48:1/m.goal;
 const duration=kite?end/(m.hard?.94:.68):dew?end/(m.hard?.51*1.14:.51):lamp?end/1.08:.17;
 const phase=elapsed%(duration+.48),press=phase-.14;
 // A timing window may only be open for a fraction of a beat. Point
 // as soon as it opens, then lift with the gold cue.
 const down=quiet||id==='seal'||id==='bells'?1:clamp(min(phase/.14,1+(duration-press)/.17));
 rideGhost.style.setProperty('--press',down.toFixed(2));
 if(!hold||quiet||press<0||press>duration+.14)return null;
 return end*clamp(press/duration);
}
function showRideKeys(m,guide){
 const [text,active,action]=m.rest?[beatName(m),null,'Tap']:guide?guidedPrompt(m):ridePrompt(m);
 ridePlay.hidden=false;
 if(!m.keysShown){
  m.keysShown=true;
  ridePlay.dataset.game=m.id;
  ridePlay.classList.toggle('wide',wideRide(m.id));
  ridePlay.classList.toggle('shifting',m.shift);
  ridePlay.dataset.round=trailGames[m.id][0]+(m.rank?'   Lv '+m.rank:'   '+m.round+' / '+rideRounds);
 }
 const title=m.feedback<0&&!guide?'Try again':text;
 if(rideCue.textContent!==title)rideCue.textContent=title;
 const next=m.rest?null:m.shift?m.pattern[m.n]:active;
 for(const button of rideKeys){
  const key=button.dataset.key,d=key==='z'?-1:key==='c'?1:0;
  button.hidden=!m.shift&&(m.dual?!d:!!d);
  if(button.hidden)continue;
  const label=d?(m.id==='post'?d>0?'Star · right':'Moon · left':d>0?'Right':'Left'):m.shift?'Center':action;
  if(button.dataset.action!==label){
   button.dataset.action=label;
   button.setAttribute('aria-label',label);
   button.querySelector('b').textContent=d?(m.id==='post'?d>0?'★':'☾':d>0?'›':'‹'):m.shift?'✦':label;
  }
  const lit=d===next||next===2,fire=lit&&active!=null;
  button.classList.toggle('guided',!!guide&&fire);
  button.classList.toggle('flash',fire);
  button.classList.toggle('aim',lit&&!fire);
  button.classList.toggle('down',m.held!==0&&(m.shift?m.pressed===d:m.held===(d||2)));
  button.classList.toggle('flare',d===next&&(m.shift||m.dual));
 }
 if(m.shift&&m.lastLight!==next){
  m.lastLight=next;
  if(!quiet&&!paused&&!m.demo)tone(next===0?6:next>0?8:4,.05,.19);
 }
 drawRideGauge(m,rideGauge,guide,showRideGhost(m));
}
function showRideLesson(m){
 const touch=controls.input==='touch',card=$('#lessonGauge'),art=$('.rideArt');
 const [name,tier,dual,help]=trailGames[m.id],first=m.id==='sun-moth';
 trailLesson.classList.toggle('touch',touch);
 trailLesson.classList.toggle('game',!first);
 $('#rideTitle').textContent=name;
 $('#rideBonus').textContent='+'+tier+' spark'+(tier===1?'':'s')+'  ·  +2 every third win';
 const how=$('#rideHow');
 how.textContent=first?'Tap the moth when its ring turns gold.':help;
 if(!touch){
  const keys=document.createElement('span');keys.className='lessonKeys';
  keys.innerHTML=dual?'<kbd>Z</kbd> left &nbsp; <kbd>C</kbd> right':'<kbd>F</kbd> or click';
  how.append(keys);
 }
 card.hidden=first;
 if(first)return;
 let icon=$('#lessonMedal');
 if(!icon){
  icon=document.createElement('canvas');icon.width=icon.height=128;icon.id='lessonMedal';art.append(icon);
 }
 const ctx=icon.getContext('2d');
 ctx.clearRect(0,0,128,128);rideMedal(ctx,m.id,64,64,2);
 // Demonstrate the live gauge using a private copy. Never advance flight,
 // charge the real meter or play rewards while a dialog is up.
 const demo={...m,demo:true};
 const start=performance.now();
 function teach(now){
  if(!trailLesson.open||trailLesson.dataset.mechanic!==m.id)return;
  const t=quiet?.55:((now-start)*.001)%3;
  demo.t=0;demo.n=0;demo.step=-1;
  if(m.id==='owlets')demo.t=t;
  else if(m.id==='stars'){demo.value=t%1;demo.step=floor(t);demo.lane=demo.lanes[demo.step]}
  else if(m.id==='bloom')demo.n=min(demo.goal,floor(t*2));
  else if(m.id==='post')demo.n=floor(t)%demo.goal;
  else if(m.id==='gust')demo.dir=m.dir;
  else if(m.id==='dew'||m.id==='rail'){demo.value=.5+.16*sin(t*5);demo.p=t/3}
  else if(m.id==='lantern')demo.p=clamp(t*.65);
  else if(m.id==='kite')demo.value=min(m.center,(t%1.5)*.76);
  else gameStep(demo,t);
  drawRideGauge(demo,card);
  if(!quiet)requestAnimationFrame(teach);
 }
 requestAnimationFrame(teach);
}
