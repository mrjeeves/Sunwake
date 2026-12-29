// Act II — Kiri. Every third beat of an attack has both a red dive line
// and a gold escape ring. The bird follows the same track the player sees.
const birdScenes={ambush:5.8,dare:5.66,raceStart:4.75,assembly:5.43,coast:4.41,rejoin:5.71,fledge:8.52,invite:5.25};
Object.assign(sceneLength,birdScenes);
const dash=$('#dash');
function canDash(){return g.level?.b===actTwo&&(g.level.s>=1||g.level.side)}
function dashState(){
 dash.hidden=mode!=='fly'||!canDash()||offCourse();
 if(dash.hidden)return;
 dash.style.setProperty('--fuel',round(100*g.fuel)+'%');
 dash.setAttribute('aria-disabled',String(g.fuel<.44||g.boost>.05));
}
function fireDash(){
 if(mode!=='fly'||!canDash()||paused||g.boost>.05||g.fuel<.44)return;
 g.fuel-=.44;g.boost=2.93;g.lead=max(.083,g.lead-.155);
 dashState();whistle(0);phrase(2);
 const a=stage();scatter(a.x,a.y,'#9bffff',24,.67*u);
}
dash.addEventListener('pointerdown',e=>{e.preventDefault();fireDash()});
dash.addEventListener('click',e=>{if(!e.detail)fireDash()});
function resetBird(l){
 g.fuel=1;g.lead=.39;g.inWing=0;g.samples=0;g.extraLap=false;g.invited=false;
 g.flockX=g.x;g.flockY=g.alt;g.birdHint=false;g.dodgeFlash=0;
}
function strikeLane(beat){return -Math.sign(beat.x)*1.421}
function atRisk(beat){
 return beat.kind==='swoop'&&abs(g.x-strikeLane(beat))<1.404;
}
function wingStep(item,q,dt){
 if(!canDash()&&!g.level.duel)return;
 const l=g.level,event=l.duel;
 if(g.t>.24&&!g.birdHint&&!g.part){
  const msg={race:'Keep up  ·  Boost with Space or tap',formation:'Hold the open spot in the V',dodge:'Dodge red  ·  Fly through gold'};
  if(msg[event])tip(msg[event],3.4);
  g.birdHint=true;
 }
 g.dodgeFlash=max(0,g.dodgeFlash-dt);
 if(item.kind==='fork')return;
 if(event==='race')g.lead=clamp(g.lead+dt*(.047-.116*g.slip),0,1);
 if(event==='formation'){
  const f=smooth(min(1,q*1.26));
  g.flockX=mix(g.last.x,item.x,f);g.flockY=mix(g.last.alt,item.alt,f);
  if(g.t>1){
   g.samples+=dt;
   if(hypot(g.x-g.flockX,5*(g.alt-g.flockY))<1.58)g.inWing+=dt;
  }
 }
 if(item.kind==='swoop'&&q>.19&&!item.warned){
  item.warned=true;whistle(Math.sign(item.x));tone(3,.07,.344,0,.68);
 }
}
function wingPass(kind,cleared,error){
 if(!canDash()&&!g.level.duel)return;
 if(cleared){
  g.fuel=clamp(g.fuel+(kind==='spark'?.34:.071));
  if(g.level.duel==='race')g.lead=max(0,g.lead-(error<.52?.063:.041));
  if(kind==='swoop'){g.dodgeFlash=.59;chirp()}
 }else if(g.level.duel==='race')g.lead=clamp(g.lead+.084);
 dashState();
}
function wingGoal(){
 const event=g.level.duel;
 if(event==='race')return g.lead<.55;
 if(event==='formation')return g.inWing>=g.samples*.38;
 return true;
}
function checkLap(){
 const event=g.level.duel;
 if(!event||nextItem()&&nextItem().kind!=='fork')return false;
 if(!wingGoal()){
  // A short catch-up loop replaces the finish. A full boost is always
  // available on the retry, and the earlier stretches stay completed.
  g.extraLap=true;g.fuel=1;g.lead=.601;g.samples=0;g.inWing=0;
  const ahead=nextItem();
  if(ahead)g.path.line.pop();
  g.path.line.splice(0,g.idx);g.idx=0;g.path.more(g.last);
  tip(event==='race'?'Catch Kiri  ·  Boost!':'Follow the V',2.68);dashState();return true;
 }
 if(g.level.id===azure.ids[1]&&g.level.last&&!g.invited&&nextItem()){
  g.invited=true;beginScene('invite');return true;
 }
 return false;
}
function birdHUD(a){
 if(mode!=='fly'||!g.level.duel||nextItem()?.kind==='fork')return;
 if(g.msg&&g.level.duel!=='dodge')return;
 const l=g.level,item=nextItem();
 if(l.duel==='dodge'){
  if(g.dodgeFlash>0){
   alpha(sin(g.dodgeFlash/.59*PI));
   star(a.x,a.y-.823*a.s,u*.038,'#ffed91',time,.47,5);alpha(1);
  }
  if(item.kind!=='swoop')return;
  const t=clamp((g.t-g.last.at)/(item.at-g.last.at));
  const {x,y}=atFlight(a,strikeLane(item),item.alt);
  const size=a.sx*(.924+.22*sin(t*PI));
  alpha(ramp(0,.19,t)*.86);
  const danger=atRisk(item);
  const col=danger?'#ff6864':'#ff9e7e';
  circle(x,y,size,'#ae133935',col,3);
  for(let j=0;j<4;j++){
   const d=t*2.36+j*PI*.5;
   star(x+size*cos(d),y+size*sin(d),size*.093,'#ffe0cf',d);
  }
  line(x-.27*size,y-.27*size,x+.27*size,y+.27*size,col,4);
  line(x+.27*size,y-.27*size,x-.27*size,y+.27*size,col,4);
  alpha(1);
  return;
 }
 const race=l.duel==='race',v=race?1-g.lead:g.inWing/max(.01,g.samples);
 const length=u*.335;
 // In portrait the stick and Boost occupy the ends of the gauge.
 const y=w<=570&&w<h?min(h*.889,h-176):h*.889;
 place(w*.5,y);
 c.lineCap='round';line(-length*.5,0,length*.5,0,'#171438aa',12);
 line(-length*.5,0,length*(v-.5),0,wingGoal()?'#75ffef':'#ffaf67',6);
 star(length*(race?-.05:-.12),0,9,'#fffde6',0,.49,5);
 if(race)parcel('feather',length*.5+16,0,12);
 else littleHeart(length*.5+16,0,9);
 c.restore();
}
// Screen positions are converted to 3D by the same camera as the plane.
function dance(a,pose){
 const l=g.level;
 if(l?.b!==actTwo)return;
 const t=g.visit,x=w*.5,y=h*.51;
 const bird=(X,Y,s,d=0,roll=0,turn=0,face=0,who='kiri')=>pose(who,X,Y,s,roll,'sky'+d,-1.9,turn,face);
 const V=(X,Y,size,spread,arc)=>{
  for(let i=1;i<=3;i++)for(const d of [-1,1]){
   const j=i*d;
   bird(X+j*spread,Y+i*spread*.469+arc*j,size*(.84+.086*i),j,arc+.092*sin(time*3+i),d*.179,0,i===3?'puffin':'kiri');
  }
 };
 if(inScene()&&g.scene in birdScenes){
  const arc=sin(t*2.1)*.017*u;
  if(g.scene==='ambush'){
   const f=ramp(.64,3.386,t),b=ramp(3.228,4.667,t);
   bird(x+u*(.461-.427*f+.198*b),y+u*(-.338+.351*f-.138*b),u*(.023+.151*f-.042*b),0,-.36+.517*f,.37,-1);
  }else if(g.scene==='dare'||g.scene==='raceStart'){
   const f=ramp(1.683,4.43,t);
   bird(x+u*(.149+.084*cos(f*TAU)),y+arc-u*.179*f,.112*u*(1-.611*f),0,.29*sin(f*TAU),.349+PI*f,.74);
  }else{
   const final=g.scene==='fledge';
   const k=ramp(.383,3.27,t),size=.038*u;
   V(x,h*(.19+.14*k),size,u*.116,sin(time*2)*4);
   bird(x+u*.149*(1-k),y-u*.226*k+arc,u*(.111-.046*k),0,-.142,k*.3,1);
   if(final)bird(x-.227*u,y+.166*u,size*1.32,8,.12,-.284,1,'rook');
  }
  return;
 }
 if(mode!=='fly'||!l.duel||nextItem()?.kind==='fork')return;
 const o=nextItem(),p=clamp((g.t-g.last.at)/(o.at-g.last.at));
 if(l.duel==='dodge'){
  const hit=o.kind==='swoop';
  const f=hit?ramp(.18,.981,p):0;
  const aim=atFlight(a,strikeLane(o),o.alt),X=hit?aim.x:x+u*.266*cos(time);
  bird(mix(x+.304*u*cos(time),X,hit?ramp(0,.51,p):0),mix(.253*h,aim.y-u*.081,f),u*(.062+.057*f),0,.44*sin(time*3.48),.164,-1);
 }else if(l.duel==='race'){
  const lead=g.lead;
  const predicted=mix(g.last.x,o.x,smooth(p+.32));
  bird(mix(x,atFlight(a,predicted,o.alt).x,.527-.19*lead),a.horizon-u*(.062+.091*lead+.022*sin(3.71*time)),u*(.071-.042*lead),0,.27*sin(time),PI+.171*sin(time*2),.1);
 }else{
  const aim=atFlight(a,g.flockX,g.flockY),X=mix(x,aim.x,.735),Y=mix(a.y,aim.y,.49);
  const tilt=(g.flockX-g.x)*.153;
  for(let i=1;i<=3;i++)for(const d of [-1,1]){
   const phase=i*.394+time*2.81;
   const turn=(g.part+1)%4;
   const swell=turn===1?.016*cos(.64*time):.029*sin(time*1.54+i*.64);
   const spread=u*(.119+swell);
   const dy=u*(.097*i+.016*sin(phase)+(turn===2?.079*sin(time*1.53)*d:turn===3?.067*cos(i*2+time*2):0));
   bird(X+d*spread*i,Y-dy+d*tilt*.123*u,u*(.051-.005*i),i*d,-tilt+.097*sin(phase),PI-.198*d,.1,i===2?'puffin':'kiri');
  }
 }
}
function birdShot(a,t,id){
 const f=ramp(.33,2.19,t),x=w*.5,y=h*.63;
 const approach=id==='ambush',ending=id==='fledge';
 const xx=mix(a.x,x-u*(approach?.214:.104),f);
 const yy=mix(a.y,y,f)-.048*u*sin(2.63*t);
 if(world)a.paper=[xx,yy,.123*u,(approach?-.524:.281)*sin(1.14*t)];
 else planeArt(xx,yy,.123*u,(approach?-.524:.281)*sin(1.14*t));
 if(!world)animal('kiri',x+.211*u,y-.182*u,.088*u,time,1);
 if(approach){
  const p=ramp(1.28,2.499,t)*ramp(4.77,3.41,t);
  if(p>0)for(let i=0;i<3;i++){
   const d=i*.45-.37;
   line(xx+u*.139*cos(d),yy+u*.129*sin(d),xx+u*(.139+.058*p)*cos(d),yy+u*(.129+.059*p)*sin(d),'#fff19e',3);
  }
 }else if(id==='raceStart'||id==='dare'){
  for(let i=0;i<4;i++){
   const k=(i/4+t*.816)%1;
   star(mix(xx,x+.11*u,k),mix(yy,y-.292*u,k),u*.018*sin(PI*k),'#ffea87',.23);
  }
 }else{
  hearts(x+.088*u,y-.123*u,u*.029,(t-2.314)/2.55);
  if(ending)for(let j=0;j<49;j++){
   const p=(j*.831+t*.22)%1;
   star(w*(.5+.479*sin(35*j)),h*(.91-.84*p),u*.013*sin(p*PI),'#ffeb92',t+j);
  }
 }
}

// Kiri and the flock occupy the same cross-sections of the river as the
// challenges. The pilot can bank away and see the open slot from the side.
function rivalPosition(){
 const hit=sin(g.back*PI);
 return {x:.78*cos(time*2)-3.46*g.turn,alt:(7.2+.24*sin(3*time)+.79*hit-.51)/heightUnits,
  z:g.dist+(6.1+.83*sin(time*1.61))/depthUnits,hit};
}
function routeCast(cast){
 const l=g.level,o=nextItem(),road=g.road*depthUnits;
 function placeAt(id,key,along,side,y,size,turn,bank,joy,pitch=0){
  const p=station(road+along,side,l.b);
  cast.put(id,p.x,y,p.z,size,p.angle+turn,bank,joy,key,pitch);
 }
 if(l.boss){
  const p=rivalPosition();
  placeAt(l.boss,'boss',(p.z-g.dist)*depthUnits,p.x,
   .51+p.alt*heightUnits,1.18,PI+.21*sin(time),-.144*g.turn+.25*p.hit,g.joy);
 }
 if(!l.duel||!o||o.kind==='fork')return;
 const p=clamp((g.t-g.last.at)/(o.at-g.last.at));
 if(l.duel==='dodge'){
  const diving=o.kind==='swoop',strike=diving?o:g.last;
  const dive=diving?ramp(.14,.99,p):strike.kind==='swoop'?ramp(.57,0,p):0;
  const lane=mix(4.1*cos(time),strikeLane(strike),dive);
  const height=mix(7.15+.63*sin(time*2),.95+heightUnits*strike.alt,dive);
  placeAt('kiri','strike',6.46*(1-dive),lane,height,.82,PI+.31*sin(time),
   .37*sin(time*3.48),-1,(diving?-.65:.53)*sin(dive*PI));
 }else if(l.duel==='race'){
  const lead=2.41+10.46*g.lead,f=smooth(p+.32);
  placeAt('kiri','racer',lead,mix(g.last.x,o.x,f),
   1.95+heightUnits*mix(g.last.alt,o.alt,f)+.26*sin(3.71*time),.68,
   .171*sin(time*2),.27*sin(time),.1);
 }else{
  const turn=(g.part+1)%4;
  for(let i=1;i<=3;i++)for(const d of [-1,1]){
   const phase=i*.394+time*2.81;
   const swell=turn===1?.157*cos(.64*time):.22*sin(time*1.54+i*.64);
   const dy=turn===2?.69*sin(time*1.53)*d:turn===3?.54*cos(i*2+time*2):0;
   const height=.69+heightUnits*g.flockY+.55*i+.18*sin(phase)+dy;
   placeAt(i===2?'puffin':'kiri','wing'+i*d,1.43*i,g.flockX+d*(1.37+swell)*i,
    max(.75,height),.385,-.106*d,.097*sin(phase),.1);
  }
 }
}
