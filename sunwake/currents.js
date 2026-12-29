// An encounter owns a length of the channel. The drawing and the pilot
// sample the same curve and the same clock at every point, including turns.
const isRun=o=>o?.kind==='lee'||o?.kind==='tow';
const isDodge=o=>o?.kind==='bolt'||o?.kind==='bramble';
const encounter=o=>isRun(o)||isDodge(o);
function directFlight(l,normal,route){
 const {id,b,s,part,flow:d,pattern:p}=l;
 if(l.duel||id==='free')return normal;
 const bolt=(dir,t=2.72,kind='bolt',y=.39)=>[2.73*dir,y,t,12,kind];
 const hold=(dir,t=7.6,y=.42)=>[0,y,t,11,'lee',dir*(b||l.boss?1.74:1.48)];
 const tow=(dir,y=.175,t=8.4)=>[dir*.12,y,t,9,'tow'];
 const glide=(x,y=.4)=>[x,y,2.49,9];
 // Keep the harbour linear until the player has learned each skill.
 // The first red cloud and the first wake each get a protected rehearsal.
 if(id==='harbor'){
  l.night=[0,.22,.32,.56,.39,.69][part];
  if(!part)return normal;
  if(part===1){
   l.lesson='lightning';
   return [glide(.48),glide(-.91,.33),glide(1.34,.27),
    bolt(-1,5.55,'bolt',.27),glide(-2.31,.29),glide(-1.19,.35),glide(.61),glide(2.21,.43),glide(.85)];
  }
  if(part===2){
   l.lesson='cross';
   return [glide(-.47),bolt(1,4.31),glide(2.07),glide(.43,.32),bolt(-1,3.78),
    glide(-1.94),bolt(1,3.66),glide(2.16,.29),bolt(-1,3.56),glide(-1.85),glide(-.27,.31)];
  }
  if(part===3){
   l.lesson='wake';l.in='song';
   return [glide(-.84,.24),tow(1,.23,10.5),glide(1.18,.25),glide(-.12,.28),
    tow(-1,.215,9.9),glide(-1.28,.34),glide(.38,.41)];
  }
  if(part===4){
   l.lesson='wind';l.in='bluster';l.crossing=true;
   return [glide(.39),hold(1,10.2),glide(-1.04),glide(.71,.32),
    hold(-1,9.7,.33),glide(1.03,.34),glide(.16,.31),[0,.31,4.1,5,'fork']];
  }
  l.pearl=route==='reef';
  if(l.pearl){l.in='adrift';l.out='together'}
  return l.pearl?[glide(-1.11,.21),tow(1,.23,9.3),glide(1.36,.26),bolt(-1,4.14,'bolt',.27),
   glide(-1.02,.21),tow(-1,.18,9.4),glide(-.76,.19)]:
   [glide(.94,.25),tow(-1,.25,9.5),glide(-1.56,.35),glide(-.43,.358),glide(1.81,.41),
    glide(.31,.32),tow(1,.17,9),glide(1.73,.23)];
 }
 if(id==='rise'&&(part===1||part===5)){
  return normal.map(([x,y,t,v])=>[x,max(.22,y),t,v]);
 }
 if(id==='rise'&&part===3){
  l.lesson='thorns';
  return [glide(.65,.55),glide(-1.31,.45),bolt(1,4.82,'bramble',.45),
   glide(2.24,.57),glide(.95,.63),bolt(-1,4.21,'bramble',.63),glide(-1.69,.58),
   bolt(1,3.85,'bramble',.58),glide(1.99,.48),glide(.12)];
 }
 if(l.boss&&!l.goal&&(part===0||part===3||part===5)){
  return [bolt(d,3.3),bolt(-d),hold(d,8.32),bolt(d,2.6,'bramble'),bolt(-d,2.45),hold(-d,9.4),bolt(d),bolt(-d),glide(0)];
 }
 if(p==='wind'||p==='pin'){
  const run=[glide(1.44*d),hold(d,7.7,.47),bolt(-d),hold(-d,7.3,.35),bolt(d,2.93,'bramble'),hold(d,8.7,.59)];
  if(p==='pin')run.splice(2,0,[.5*d,.516,2.53,12,'pin',d]);
  if(p==='pin')run.splice(5,0,[-.66*d,.47,2.5,10,'pin',-d]);
  if(p==='pin')run.push([.23*d,.51,2.53,12,'pin',d]);
  else run.push(glide(-1.34*d));
  return run;
 }
 if(l.goal||p==='heritage'||p==='stars')return normal;
 if(p==='tide'||p==='chase'||l.side&&part===0){
  const y=p==='tide'?.092:.353;
  return [normal[0],bolt(d,3.08,'bramble',y),tow(-d,y,8.65),bolt(-d,2.67,'bramble',y),
   bolt(d,2.69,'bramble',y),tow(d,y+.092,8.44),normal.at(-1)];
 }
 const beats=normal.slice();
 if(p==='thread'||p==='slalom'||p==='bank'||l.fusion||b&&part===0){
  for(let j=2;j<beats.length-1;j+=4){
   const dir=j%8===2?d:-d;
   beats.splice(j,2,bolt(dir,2.93,'bramble',beats[j][1]),bolt(-dir,2.59,'bolt',beats[j+1][1]));
  }
 }
 return beats;
}
function lane(item,q){
 const dir=item.direction,x=q*TAU;
 if(item.kind==='tow')return dir*(2.26*sin(1.13*x-.54)+.516*sin(2.514*x));
 return dir*(.67*sin(1.24*x)+.26*sin(2.28*x+.752));
}
function dangerX(o){
 // The centre of the blocked half stays locked to the crossing, even
 // while a thorn rolls and bobs. The plane cannot go above or below it.
 return -Math.sign(o.x)*2.22;
}
function dodgeMargin(o,x){
 return Math.sign(o.x)*(x-dangerX(o))-o.width;
}
function dodgeSafe(o){
 return dodgeMargin(o,g.x)>=(o.rehearse?.15:0);
}
function approachRate(o){
 if(!o.rehearse)return 1;
 const q=(g.t-o.begin)/(o.at-o.begin);
 if(isRun(o)){
  if(runReady(o))return 1;
  const dx=abs(g.x-lane(o,clamp(q)));
  return mix(1,ramp(o.width*1.02,o.width*.65,dx),ramp(.15,.25,q));
 }
 // Let the scenery settle while Pip shows the turn. The controls, waves
 // and character animation continue in real time. Never force a timeout.
 const brake=ramp(.29,.58,q);
 return dodgeSafe(o)?1:brake>.979?0:1-brake;
}
function trialTarget(o,t){
 const q=clamp((t-o.begin)/(o.at-o.begin));
 return {...o,x:lane(o,q)};
}
function resistance(o,q){
 // Keep up the pressure over the whole run. The trailing edge eases away
 // after the crossing, so the new target can't cancel a gust in one frame.
 if(o.kind==='lee')return o.wind*ramp(.015,.192,q)*(.974+.135*sin(q*11)+.046*cos(q*23));
 if(!o.wind)return 0;
 return o.wind*(o.kind==='pin'?1.42:1.19)*ramp(.014,.33,q);
}
function runReady(o){return o.held>=o.required}
function trialStep(o,q,dt){
 if(!encounter(o))return;
 if(!o.warned){
  o.warned=true;g.boost=0;g.chain=0;g.tipUntil=0;
  if(isDodge(o)){tone(2,.124,.285,0,.58);tone(0,.117,.42,.139,.63)}
  else if(o.kind==='tow')whaleCall();
 }
 if(isDodge(o)){
  const dx=g.x-dangerX(o);
  o.unsafe=!dodgeSafe(o);
  if(!o.confirmed&&dodgeMargin(o,g.x)>.32){
   o.confirmed=true;chirp();g.joy=.48;
  }
  // Check the leading edge and centre of the electricity. Swept collision
  // prevents a last-frame crossing straight through a bolt.
  if(!o.rehearse&&o.at-g.t<=.097&&(o.unsafe||o.near*dx<0))o.struck=true;
  if(o.at-g.t<=.097)o.near=dx;
  return;
 }
 o.inside=abs(g.x-lane(o,q))<=o.width;
 if(q<.154||!o.inside)return;
 const n=floor(4*o.held/o.required);
 o.held=min(o.required,o.held+dt);
 if(floor(4*o.held/o.required)>n){
  bell(4+2*n);g.joy=.52;
  if(runReady(o)){g.back=1;g.replyX=g.x;g.replyAlt=g.alt}
 }
}
function loseHeart(reason){
 g.chain=0;
 if(g.seal){g.seal=false;g.shimmer=1;bell(10);return}
 if(g.shield||g.assist==='guard'&&g.aidReady){
  if(g.shield)g.shield=false;else g.aidReady=false;
  g.joy=.7;chirp();return;
 }
 g.lives--;g.hurt=1;tone(-1,.13,.64,0,.47);
 if(!g.lives){g.loss=reason;g.ending=.78;setMode('over');tip()}
}
function resolveTrial(o,a){
 const run=isRun(o),ok=run?runReady(o):!o.struck;
 if(ok){
  g.joy=.64;g.flash=.21;
  scatter(a.x,a.y,run?'#70fff4':'#ffc56e',run?34:18,u*.51);
  if(run){
   g.rescues++;g.stars++;g.dust++;if(g.dust>=3){g.dust=0;heal()}
   phrase(3);g.success=1.37;
   if(g.level.pearl&&g.rescues===2)g.savedPearl=true;
  }else{
   bell(7);
   if(g.level.lesson==='lightning'){g.success=2.25;g.joy=1.34;phrase(3)}
  }
 }else{
  loseHeart(run?'Stay in the glowing current until the heart fills.':'Follow the arrow away from red. Stay on the safe side until you pass.');
  scatter(a.x,a.y,'#ff7765',26,u*.42);
  if(run&&g.lives){
   // Loop just this stream on failure. Don't let a shield skip an objective.
   const span=o.at-o.begin,delta=span*o.speed;
   for(let i=g.idx+1;i<g.path.line.length;i++){
    const m=g.path.line[i];m.begin+=span;m.at+=span;m.z+=delta;
   }
   const retry={...o,begin:o.at,at:o.at+span,z:o.z+delta,held:0,inside:false,warned:false,blown:false,again:true};
   g.path.line.splice(g.idx+1,0,retry);
  }
 }
 g.last={...o,x:run?lane(o,1):g.x};g.idx++;g.prevDX=null;score();
}
