const bayDialog=$('#bayDialog'),bayPaper=$('#bayPaper');
function bayPause(){
 if(g.bay)return openQuests();
 bayHelp();
}
function tapPractice(){
 resume();controls.trainer(true);
}
const instrumentGuide=[
 ['Flight markers','Click or tap a marker or its label to track it and turn toward it.'],
 ['Companions','Tap a travelling friend to chat or send them home. Call them back from Companions in the flight menu.'],
 ['− / +','Resize the minimap'],
 ['Active Game','Use the medal beside the minimap to pick a game, check your level or switch games off. Games use Relax at 30 m/s.'],
 ['Sun or moon','Check the time. Solo pilots and hosts can set it or hold the sky still while everyone keeps flying.'],
 ['Headlight','Use the lamp beside Swoop to light the way, even in Relax.']
];
function desktopGuide(){
 const bindings=[
  ['W / S','Fly forward / back'],['A / D or Q / E','Strafe left / right'],
  ['← / →','Turn left / right'],['↑ / ↓','Pitch up / down. Release to hold the angle.'],
  ['Space / X','Rise / descend'],['Shift','Swoop'],['R or Num Lock','Cruise straight ahead'],['T','Ride the quest trail or leave the ride'],['F or Z / C','Play the optional trail games. Choose a pace in Settings.'],
  ['A / D or ← / →','Double-tap to roll. Hold the second tap or a roll button to keep rolling sideways.'],['Wheel','Zoom view or minimap'],['Home','Level and recenter'],['L / M','Quests / map'],['F','Talk / confirm'],['Double-click','Cruise or stop'],['Triple-click','Cruise and Swoop whenever ready'],
  ...instrumentGuide
 ];
 return '<p><strong>Left-drag</strong> to look around. <strong>Right-drag</strong> to steer. Hold both buttons to fly forward. Click a nearby character when the arrow turns turquoise.</p>'+
  '<dl class="bindings">'+bindings.map(([key,action])=>'<dt>'+key+'</dt><dd>'+action+'</dd>').join('')+'</dl>'+
  '<p>Swoop lasts '+swoopDuration+' seconds and recharges in '+swoopCooldown+'. Press <strong>/</strong> for Relax ('+slowFlight+' m/s manually or '+trailSlow+' m/s on a ride). Swoop pauses until you switch back.</p>';
}
function touchGuide(){
 const bindings=[
  ['Left stick','Move forward, back or sideways'],['Past top rim','Hold to Swoop whenever ready'],['Flick sideways','Barrel roll'],['Up / Down','Hover higher or lower'],
  ['Sky or right stick','Turn, climb or dive'],['Tap twice','Cruise or stop'],['Tap 3 times','Cruise and Swoop whenever ready'],
  ['Ride','Tap Ride by the trail. Steer or tap Leave ride to fly on your own.'],['Trail games','Use the glowing buttons for sparks. Choose a pace in Settings.'],['Relax',slowFlight+' m/s manually · '+trailSlow+' m/s on a ride · Pauses Swoop'],['Minimap','Tap for Nearby. Pinch the map for zones.'],
  ...instrumentGuide
 ];
 return '<dl class="bindings pads">'+bindings.map(([key,action])=>'<dt>'+key+'</dt><dd>'+action+'</dd>').join('')+'</dl>'+
  '<p>Tap the wind button to Swoop for '+swoopDuration+' seconds. It recharges in '+swoopCooldown+'. Tap a character to talk. Lift to hold your angle. Drag two fingers to look around, pinch to zoom or tap with two fingers to level out.</p>';
}
function flightGuide(){
 const touch=body.classList.contains('twin');
 show(region.name,'Flight controls',touch?touchGuide():desktopGuide(),'Keep flying',resume,touch?[['Tap trainer',tapPractice]]:[]);
}
function bayHelp(){
 const active=!!g.bay;
 if(active)storeBay();
 const control=controls.input==='touch'?touchGuide():desktopGuide();
 const hint=active?siteHint(g.bay,g.bay.pin||(g.friend?g.bay.byId.home:g.bay.host)):'Look for a lost whale near the striped lighthouse.';
 const options=active?[['Quests',openQuests],['World map',openWinds],['Field notes',coastBook],['To the dock',()=>bayStart(true)],['Atlas',openAtlas],['Home',home]]:[['Atlas',openAtlas],['Back',home]];
 if(active&&body.classList.contains('twin'))options.unshift(['Tap trainer',tapPractice]);
 if(checkpoint)options.push(['Resume story flight',()=>start(checkpoint)]);
 show(active?region.name:'Sea of Skies','How to fly',
  control+'<p>Fly through a village postmark for mail. Find deliveries under Markers → Mail.</p><p>'+hint+'</p>',
  active?'Keep flying':$('#go').textContent,active?resume:playSunwake,options);
}
function bayRadar(e,k){
 const v=g.bay;
 if(layers.boundary){
  storyRim(x=>(x-e.x)*k,s=>(e.s-s)*k,k);
  c.setLineDash([4,4]);stroke('#ffe39a',1.7);c.setLineDash([]);
 }
 streetPlan(x=>(x-e.x)*k,s=>(e.s-s)*k,k,e,true);
 if(layers.wildlife)for(let i=0;i<8;i++){
  const p=harbourBird(i,0,seaTime()),x=(p.x-e.x)*k,y=(e.s-p.s)*k;
  if(hypot(x,y)>59)continue;
  place(x,y,1,1,p.heading);shape('M-7 1Q-4 -4 0 -2Q4 -4 7 1Q3 -1 0 3Q-3 -1 -7 1Z','#fffed8','#333353',1.2);c.restore();
 }
 for(const a of v.places){
  if(!shownOnChart(v,a))continue;
  const p=bayPoint(v,a),x=(p.x-e.x)*k,y=(e.s-p.s)*k;
  if(hypot(x,y)>59)continue;
  circle(x,y,k<.3?2.55:3.8,markerInk(v,a),'#203048',k<.3?.9:1.3);
 }
 if(layers.clouds)for(let i=0;i<region.clouds.length;i++){
  const p=puffPose(i,seaTime());
  circle((p.x-e.x)*k,(e.s-p.s)*k,2.8,'#fb7091','#501f4d',1);
 }
 const guide=localGuide(v);
 if(guide){
  const p=bayPoint(v,guide),dx=p.x-e.x,ds=p.s-e.s,d=k*hypot(dx,ds);
  const dir=atan2(dx,ds);
  place(0,0,1,1,dir);
  if(d>17){
   c.setLineDash([2.4,2.4]);line(0,-8,0,-min(d-5,35),'#ffe69c',1.7);c.setLineDash([]);
  }
  if(d>38){
   c.translate(0,-36);
   shape('M0 -9 7 4 0 1 -7 4Z','#ffda64','#342046',1.6);
  }else{
   circle(0,-d,6.4,null,'#372443',3.6);circle(0,-d,6.4,null,'#ffe17e',2);
  }
  c.restore();return;
 }
 const route=outbound(e);
 if(route!=null||v.outside){
  const p=route!=null?localPosition(origins[route]):region.dock,dir=atan2(p.x-e.x,p.s-e.s);
  place(36*sin(dir),-36*cos(dir),1,1,dir);
  shape('M0 -9 6 5 0 2 -6 5Z',route!=null?'#8affde':'#ffdf75','#342046',1.4);c.restore();
 }
}
// Dialogue and story shots keep the real world and suppress the flight HUD.
function bayDraw(a,e){
 const v=g.bay;
 (v.flightTargets??=[]).length=0;
 updateFirefly(v,e);trailHud(v,e);
 c.clearRect(0,0,w,h);world.draw(a);
 body.classList.toggle('closeUp',!!a.closeUp);
 skipBeat.hidden=!v.beat;
 updateStreetSign(v,e,a.closeUp);
 if(a.closeUp){hideRideAction();closeUpHud(v,e);return}
 const shower=v.front?.rain||0;
 if(shower>.001)rain(a,shower*.62);
 if(abs(g.wind)>.04)windTrails(a);
 slipstream(a);effects(a);
 if(g.alt<.2&&e.speed>.05)wake(a);
 rect(0,h*.78,w,h*.22,linear(0,h*.78,0,h,'#10083200','#0f093c50'));
 coastEffects(e,a);if(!v.trailScene)streetNames(v,e);drawMoth(v,e);
 if(v.log.parcel!=null||v.log.found.post===1||v.sites.some(a=>a.kind==='relay'&&v.log.found[a.id]===1)){
  // A little wax-sealed letter on a thread beneath the fold.
  const r=clamp(.22*a.s,10,18),x=a.x-.55*a.s*sin(a.bank)+r*.53*sin(time*3.1);
  const y=a.y+1.16*a.s+r*.23*sin(time*4);
  line(a.x,a.y+.57*a.s,x,y,'#ffeaac',1.3);
  place(x,y,r,r,a.bank+.26*sin(time*3.1));
  shape('M-1 -.67H1V.67H-1Z','#fff6d9','#956044',.095);
  shape('M-1 -.65L0 .11 1 -.65','#ffdc89','#ce7e59',.082);
  circle(0,.11,.22,'#ed5c5a');c.restore();
 }
 if(v.orbit&&e.age-v.orbit.at<1.6&&!v.log.found[v.orbit.id]){
  const r=min(a.s*1.37,u*.117),cy=mix(a.y,h*.52,a.path.close||0);
  c.beginPath();c.arc(a.x,cy,r,-PI*.5,TAU*v.orbit.f-PI*.5);
  stroke('#ffdc86',4);
 }
 if(v.race&&v.localRace){
  const bits=v.race.bits.toString(2).split('1').length-1;
  const text=bits+'/5   ·   '+v.race.t.toFixed(1)+' s';
  const anchor=(leaveButton.hidden?questHud:leaveButton).getBoundingClientRect();
  c.save();c.textAlign='left';c.textBaseline='middle';c.font='bold 15px system-ui';
  c.beginPath();c.roundRect(anchor.x,anchor.bottom+5,c.measureText(text).width+20,30,15);
  fill('#201738bf');c.fillStyle='#ffdf89';c.fillText(text,anchor.x+10,anchor.bottom+20);
  c.restore();
 }
 let caption;
 if((!v.trailScene||v.trailScene.kind==='festival')&&v.say&&e.age>=v.say.at&&e.age-v.say.at<v.say.duration&&!hasPrize(v,e)){
  const s=v.say,k=e.age-s.at,f=ramp(0,.34,k)*ramp(s.duration,s.duration-.41,k);
  if(!compactFlight()||e.age-s.at<min(3,s.duration))caption=compactFlight()?edgeNote(s.text,f):messageBand(s.who,s.text,max(71,h*.139),'story',null,f);
 }
 if(!quiet&&e.age-v.stampAt<1.42){
  const k=(e.age-v.stampAt)/1.42;
  c.save();c.globalAlpha=1-smooth(k);
  for(let j=0;j<15;j++){
   const theta=j*2.4,reach=(1-(1-k)**3)*u*(.14+.14*sin(j*5.1)**2);
   star(a.x+cos(theta)*reach,a.y+sin(theta)*reach-.12*u*k,4+6*abs(cos(j*5+k*8)),j%3?'#ffde78':'#fffded',theta+k);
  }
  c.restore();
 }
 if(!v.launched&&!e.windowOrbit&&!v.pilot&&!e.speed&&!body.classList.contains('twin')&&(!v.receipt||e.age-v.receipt.at>1.9)){
  const msg=desktopFlightHint;
  c.save();c.globalAlpha=ramp(.08,.39,e.age);
  c.font='bold '+clamp(.024*u,14,18)+'px system-ui';
  const width=min(w-24,c.measureText(msg).width+30);
  const x=w/2,half=h<500?16:28;
  let y=v.firefly?.show?h*.805:a.y+a.s*1.63;
  const actions=$('#flightActions').getBoundingClientRect();
  if(y+half+6>actions.top-(w<h?55:0))y=v.firefly?.show?actions.top-half-10:a.y-a.s*2;
  if((!v.firefly?.show||y-half>a.y+a.s)&&(!caption||caption.bottom<y-half||caption.right<x-width/2)){
   c.beginPath();c.roundRect(x-width/2,y-half,width,half*2,16);fill('#121d40de');stroke('#ffde92',1.3);
   c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff4d6';
   c.fillText(msg,x,y-(half===28?10:0),width-22);
   if(half===28){c.fillStyle='#ffdc86';c.fillText('Right-drag to steer  ·  Hold both buttons to fly',x,y+10,width-22)}
  }
  c.restore();
 }
 if(!hasPrize(v,e)&&(!compactFlight()||!caption||!v.receipt?.ok||e.age-v.souvenir?.at<1.3))drawReceipt(v,e,a);
 coastCompass(e);
 const bearing=showBearing(e);
 if(bearing?.site)markFlightTarget(bearing.site,(bearing.left+bearing.right)/2,(bearing.top+bearing.bottom)/2,
   (bearing.right-bearing.left)/2,(bearing.bottom-bearing.top)/2);
 $('#retryTrain').hidden=!v.trainView?.miss||v.outside;
 if(!v.trailScene&&(!compactFlight()||questRows.hidden)&&!(v.firefly?.show&&v.firefly.age<1.6))drawLocalHints(v,e,caption,bearing);
 dockRideAction(v,e,a,caption);
 if(!v.trailScene||hasPrize(v,e))questSky(v,e,a,caption);
 showVisits(v,e,caption);crewHud(v,e,a);drawWisp();
}
let mapScale=.704;
const chartCenter=472;
const chartX=x=>500+panX*1000+(x-seaExtent.x)*mapScale,chartY=s=>chartCenter+panY*1000-(s-seaExtent.s)*mapScale;
function storyRim(X,Y,k){
 const {x,s,halfWidth:w,halfLength:h}=seaExtent;
 c.beginPath();c.roundRect(X(x-w),Y(s+h),2*w*k,2*h*k,rimRadius*k);
}
function paintBay(){
 if(allCoasts){$('#edgeKey').hidden=true;paintOcean();return}
 const v=g.bay,e=g.coast,active=v.choice||v.pin,rng=random(99017+region.id);
 const X=chartX,Y=chartY;
 $('#edgeKey').hidden=!layers.boundary;
 $('#edgeKey').lastChild.textContent=v.outside?max(0,metres(edgeDistance(e.x,e.s)))+' m into the wilds':'Story edge';
 picture(bayPaper,()=>{
  c.save();c.scale(1.3,1.3);c.lineCap='round';c.lineJoin='round';c.textAlign='center';
  const sheet=reliefSheet(region);
  c.drawImage(sheet,X(6-sheet.width*2-2),Y(35+sheet.height*2+2),sheet.width*4*mapScale,sheet.height*4*mapScale);
  if(localScale<=2)for(let i=0;i<20;i++){
   line(i*50,0,i*50,1000,'#ffffff26',1);line(0,i*50,1000,i*50,'#ffffff26',1);
  }
  if(layers.boundary){
   storyRim(X,Y,mapScale);c.rect(-1,-1,1002,1002);c.fillStyle='#0a143a70';c.fill('evenodd');
   storyRim(X,Y,mapScale);stroke('#fbc97726',11);
   c.setLineDash([10,12]);stroke('#ffe19de3',3);c.setLineDash([]);
  }
  for(const a of e.chart.islands){
   const x=X(a.x),y=Y(a.s),r=a.size*mapScale;
   for(const [add,col] of [[6,'#8bfeee2b'],[2,'#f4dea8'],[0,miniColours[region.id][0]],[-3,miniColours[region.id][1]]]){
    if(add>0&&region.islands[a.index].lift)continue;
    c.beginPath();
    for(let j=0;j<20;j++){
     const t=TAU*j/20,d=max(1,r+add)*(1+.105*cos(3*t+a.index)+.07*sin(5*t));
     c.lineTo(x+d*cos(t),y+d*sin(t));
    }
    c.closePath();fill(col);
   }
   if(r>10){
    oval(x-r*.18,y+r*.21,r*.69,r*.37,'#1d416a2b');
    oval(x-r*.22,y-r*.22,r*.51,r*.39,'#fffad43a');
   }
   const light=region.lamps.indexOf(a.index);
   if(layers.lights&&light>=0){
    const lit=light<bayLights(v);
    if(lit)glow(x,y,38,'#ffb533ee');
    star(x,y,17,'#473b65');star(x,y,13,lit?'#ffffff':'#ffdb83');
   }
  }
  if(layers.roads||layers.streets)paintPostRoads(X,Y,mapScale,e);
  streetPlan(X,Y,mapScale,e);
  paintRailway(X,Y,mapScale,e);
  v.landmarks=[];
  for(const a of v.sights){
   if(a===active||!shownOnChart(v,a))continue;
   if(a.way&&a.way==='shop'&&localScale<8)continue;
   const p=bayPoint(v,a),x=X(p.x),y=Y(p.s);
   v.landmarks.push({x,y,a});
   place(x,y,1,1);
   if(a.way==='nursery'){
    circle(0,0,20,'#53263d','#ffe19a',3);
    star(0,0,14,'#ffd576');
   }else if(a.way){
    circle(0,0,8,'#75445a','#ffe08b',2);
   }else if(a.folio!=null){
    circle(0,0,25,'#49284c','#ffdc85',3);
    shape('M-15 -11 -7 -4 0 -15 7 -4 15 -11 12 10 -12 10Z','#ffda81');
   }else if(a.layer==='villages'){
    circle(0,0,21,'#1d2c4f','#ffdea3',3);
    shape('M-10 -1 0 -10 10 -1V10H3V3H-3V10H-10Z','#fff2ca');
    shape('M-14 -1 0 -14 14 -1 11 2 0 -8 -11 2Z','#ff955a');
   }else if(a.id==='express'){
    circle(0,0,18,'#9c3740','#ffdf87',3);
    rect(-10,-11,20,16,'#ffe4a3');rect(-7,-8,14,7,'#702741');
    for(const d of [-1,1])circle(6*d,8,3,'#fff2c8');
   }else if(a.roost!=null){
    circle(0,0,18,'#402141','#ffd789',2);
    shape('M-13 -7 0 0 13 -7 4 5 0 10 -4 5Z',foundBird(v,a)?'#91f6de':'#ffde81');
   }else{
    circle(0,0,17,'#225679','#72efed',2);
    for(let j=-1;j<2;j++)line(j*6,-9,j*6,7,'#c4fcff',3);
   }
   c.restore();
  }
  if(layers.bridges||layers.streets)for(const [i,[x,s,a]] of baySpans.entries()){
   if(i%2){paintLanternTrail(i,X,Y,mapScale);continue}
   if(!layers.bridges)continue;
   place(X(x),Y(s),.24,.24,-a);
   for(const side of [-1,1]){
    oval(94*side,0,14,16,'#f3dba6');
    oval(94*side,0,10,12,miniColours[region.id][0]);
   }
   line(-94,0,94,0,'#40274e',14);line(-94,0,94,0,'#ffcb89',7);
   for(let j=-85;j<=85;j+=17)line(j,-7,j,7,'#f6e0b9',3);
   c.restore();
  }
  if(layers.streets)traceStreet(active);
  if(layers.clouds)for(let i=0;i<region.clouds.length;i++){
   const p=puffPose(i,seaTime());circle(X(p.x),Y(p.s),10,'#ff7f93','#ffd8c1',3);
  }
  if(layers.wildlife){
   const birds=Array.from({length:8},(_,i)=>harbourBird(i,0,seaTime()));
   for(const kind of ['ray','gull','crest'])for(let n=-2;n<=2;n++)if(kind!=='ray'||!n)birds.push(flightPose(kind,n,0,e.b,seaTime()));
   for(const p of birds){
    place(X(p.x),Y(p.s),1,1,p.heading);
    shape('M-14 1Q-8 -8 0 -4Q8 -8 14 1Q6 -2 0 6Q-6 -2 -14 1Z','#cdf7ff','#333353',2);c.restore();
   }
  }
  const scale=max(1,abs(X(e.x)-500)/459,abs(Y(e.s)-chartCenter)/428);
  const px=500+(X(e.x)-500)/scale,py=chartCenter+(Y(e.s)-chartCenter)/scale;
  v.buttons=[];
  for(const a of v.sites){
   if(!shownOnChart(v,a)||a===active)continue;
   const p=bayPoint(v,a),x=X(p.x),y=Y(p.s);
   v.buttons.push({x,y,a});
   const kind=missionKind(v,a),color=markerInk(v,a);
   if(kind==='stories'){
    star(x,y,18,'#172448');star(x,y,14,color);
   }else if(kind==='games'){
    place(x,y,1,1);shape('M0 -14 14 0 0 14 -14 0Z',color,'#172448',4);c.restore();
   }else circle(x,y,11,color,'#172448',4);
  }
  if(active){
   const p=bayPoint(v,active),x=X(p.x),y=Y(p.s);
   c.setLineDash([6,14]);line(px,py,x,y,'#ffedaaad',4);c.setLineDash([]);
   for(const q of visitTarget(v,active)||active===v.host?[]:active.points){
    if(active.kind!=='flock'&&!((active.kind==='race'?v.race?.bits:v.log.found[active.id])&1<<q.index))star(X(q.x),Y(q.s),12,'#ffdd81');
   }
   v.buttons.push({x,y,a:active});
   glow(x,y,53,'#ffce5488');circle(x,y,24,'#2f355a','#ffdb88',4);
   if(active.kind==='waypoint'||active.way||active.folio!=null)star(x,y,18,'#ffe19a');
   else animal(patron(v,active),x,y,17,1.23,questDone(v,active)?.91:0);
  }
  passageLabels(v,e,px,py);chartScale();
  if(scale<=1){
  const ux=clamp(px,70,930),uy=py>100?py-53:py+54;
  c.save();c.beginPath();c.roundRect(ux-50,uy-22,100,44,20);fill('#fff1c9');stroke('#3e2948',3);
  c.font='900 29px system-ui';c.fillStyle='#322448';c.textBaseline='middle';c.fillText('YOU',ux,uy);c.restore();
  glow(px,py,42,'#ffca59bc');circle(px,py,26,'#1d2957d9','#fff7c3',3);
  place(px,py,1,1,e.heading);
  shape('M0 -27 18 15 0 9 -18 15Z','#fff8d8','#251f45',5);
  shape('M0 -22 0 7 13 12Z','#ff865f');c.restore();
  }else{
   place(px,py,1,1,atan2(px-500,chartCenter-py));
   shape('M0 -21 17 10 0 4 -17 10Z','#f57839','#fff4d6',5);c.restore();
  }
  place(70,78,1,1);star(0,0,40,'#ffe8a1',0,.21);star(0,0,24,'#c77c54',PI/4,.29);
  c.font='bold 23px Georgia';c.fillStyle='#fff1c5';c.fillText('N',0,-43);c.restore();
  c.restore();
 });
}
function passageLabels(v,e,px,py){
 v.exits=[];v.names=[];
 const occupied=[{x:px,y:py,r:35},{x:px,y:py>100?py-53:py+54,r:54},...v.buttons.map(p=>({...p,r:19})),...v.landmarks.map(p=>({...p,r:21}))];
 // The scale and compass are painted in chart units. Reserve the actual
 // screen footprint of the zoom and zone controls on small maps too.
 const paper=bayPaper.getBoundingClientRect(),unit=1000/(paper.width||350);
 occupied.push({x:70,y:75,r:45,h:72},{x:500,y:953,r:98,h:62});
 for(const id of ['#toSeas','#zoomLocal','#zoomOut','#recenter']){
  const rect=$(id).getBoundingClientRect();
  if(rect.width)occupied.push({x:(rect.left+rect.width/2-paper.left)*unit,y:(rect.top+rect.height/2-paper.top)*unit,
   r:rect.width*unit/2,h:rect.height*unit/2+28});
 }
 const free=(x,y,r)=>occupied.every(a=>abs(a.x-x)>a.r+r+3||abs(a.y-y)>(a.h||51));
 c.save();c.font='bold 34px system-ui';c.textBaseline='middle';c.textAlign='center';
 if(localScale===1&&layers.boundary)for(const id of localExits(region.id)){
  const p=localPosition(origins[id]),dx=p.x-6,ds=p.s-35;
  const mag=max(abs(dx)/357,abs(ds)/411),bx=500+dx/mag,by=chartCenter-ds/mag;
  const label=seas[id].short,r=c.measureText(label).width*.5+34;
  const x=clamp(bx,12+r,988-r);
  let y=clamp(by,40,897);
  const shift=[0,-68,68,-136,136,-204,204].find(d=>y+d>=38&&y+d<=902&&v.exits.every(a=>abs(a.y-y-d)>66||abs(a.x-x)>r+a.r));
  y+=shift||0;
  if(v.course===id){
   c.setLineDash([10,9]);line(px,py,bx,by,'#a0ffea',4);c.setLineDash([]);
  }
  c.beginPath();c.roundRect(x-r,y-30,r*2,60,30);fill(v.course===id?'#187264':'#0b3349ee');stroke('#9dffe8',3);
  place(x-r+27,y,1,1,atan2(dx,ds));shape('M0 -16 12 11 0 6 -12 11Z','#91ffdf');c.restore();
  c.fillStyle='#e4fffa';c.fillText(label,x+14,y);
  v.exits.push({x,y,r,id});occupied.push({x,y,r});
 }
 // Reserve a label for the nursery before the surrounding shops fill the ward.
 if(layers.names)for(const a of v.byId.nursery?[v.byId.nursery,...v.sights.filter(s=>s!==v.byId.nursery)]:v.sights){
  if(a.roost!=null&&a!==v.pin&&a!==v.choice&&!shownOnChart(v,a))continue;
  if(!shownOnChart(v,a)||a.way!=='nursery'&&a.layer!=='villages'&&a.folio==null&&localScale<=1&&a!==v.choice&&a!==v.pin)continue;
  const p=a.points[0],X=chartX(p.x),Y=chartY(p.s);
  if(X<-12||X>1012||Y<-12||Y>1012)continue;
  const r=c.measureText(a.name).width*.5+(a.town!=null&&v.log.postmarks&1<<a.town?33:15);
  const x=clamp(X,r+10,990-r);
  const offset=[-54,54,-98,98,-142,142].find(d=>Y+d>27&&Y+d<937&&free(x,Y+d,r));
  if(offset===undefined)continue;
  const y=Y+offset;
  line(X,Y,x,y,'#ffefc6',2);
  c.beginPath();c.roundRect(x-r,y-23,r*2,46,14);fill('#132038eb');
  c.fillStyle='#fff1c9';c.fillText((a.town!=null&&v.log.postmarks&1<<a.town?'✓ ':'')+a.name,x,y);
  v.names.push({a,x,y,r});occupied.push({x,y,r});
 }
 if(layers.streets)paintStreetNames(v,occupied,free);
 c.restore();
}
function chooseBaySite(site,message=''){
 const v=g.bay;v.choice=site;
 $('#bayName').textContent=site.name;
 $('#bayStory').textContent=siteHint(v,site);
 $('#visitShop').hidden=site.layer!=='villages';
 $('#nearby').classList.toggle('intercept',site.id==='express');
 $('#nearby').textContent=site.wood?'Forest entrance':site.id==='express'?'Intercept train':site.roost!=null?'At entrance':site.layer==='villages'?'Start at gate':'Fly nearby';
 $('#bayBadge').textContent=site.kind==='vista'?site.label:site.kind==='waypoint'?(edgeDistance(site.points[0].x,site.points[0].s)>0?'Free exploration':'Custom marker'):missionLabel(v,site)+'  ·  '+crew[site.who][0]+(site.points.length>1||site.kind==='orbit'?'   ·   '+progressText(v,site):'')+(questDone(v,site)?'   ✓':'');
 paintFace($('#siteFace'),site.who,site.roost!=null?foundBird(v,site):questDone(v,site));
 $('#flyHere').hidden=site.kind!=='vista'&&site.kind!=='waypoint';
 $('#flyHere').textContent=site.layer==='villages'?'Fly to village':'Fly there';
 $('#nearby').hidden=site===v.byId.home&&!bayReady(v);
 markerDetails(site,message);stationBoard(site);
 if(site.way){
  $('#nearby').textContent=site.way==='shop'?'At the door':'Visit now';
  $('#backList').textContent='‹ Places';
 }
 if(site.folio!=null){
  const found=hasCard(v,site);
  postcardInk($('#siteFace'),site,found);
  $('#bayBadge').textContent=(found?'✓  Postcard':'✦  '+site.label)+'  ·  '+cardCount(v)+' / '+v.pages.length;
  $('#backList').textContent=$('#ledgerState').value==='wonders'?'‹ Wonders':'‹ Ledger';
  $('#nearby').textContent='Visit now';
 }
 if(visitTarget(v,site))mapVisit(v,site);
 if(inMarkers)$('#backList').textContent=markerTab==='saved'?'‹ Saved':searchBox.value?'‹ Results':'‹ Nearby';
 if(localPanel==='layers')$('#backList').textContent='‹ Layers';
 showPanel('detail');
 if(site.way&&localScale<=1)localScale=site.way==='shop'?8:4;
 if(localScale>1){focusSite();paintBay()}
}
function mapVisit(v,site){
 const name=giverName(v,site),back=returning(v,site),here=atGiver(v,g.coast,site);
 $('#flyHere').hidden=here;$('#flyHere').textContent='Fly to '+name;
 $('#nearby').classList.remove('intercept');
 $('#nearby').textContent=(here?'Talk to ':back?'Return to ':'Meet ')+name;
 $('#bayBadge').textContent=(here?'Here':back?'✓  Ready to return':'!  Request')+'  ·  '+name;
 paintFace($('#siteFace'),patron(v,site),back);
}
// Repaint the chart at instrument speed. Preserve zoom, search focus,
// selection and scroll while the paper keeps moving underneath.
let nextChartPaint=0,chartBay=null;
function liveChart(ts){
 if(!g.bay||ts<nextChartPaint)return;
 nextChartPaint=ts+120;
 if(chartBay!==g.bay){
  chartBay=g.bay;
  if(windMap.open&&!inTransit&&windFrom!==region.id){
   windMap.close();openWinds();
  }else if(bayDialog.open){
   resetSearch();localScale=1;panX=panY=0;showPanel(allCoasts?'seas':'markers');
  }
 }
 if(!bayDialog.open)return;
 if(!allCoasts&&(localPanel!=='log'||g.bay.choice)){
  $('#bayCount').textContent='Facing '+headingText(g.coast.heading)+'   ·   Zone '+(region.id+1)+' of 10';
 }
 const v=g.bay,a=v.choice;
 if(!a&&!allCoasts&&!$('#localLedger').hidden){
  for(const row of $('#logList').children)row.updateBearing?.();
 }
 if(a){
  const p=bayPoint(v,a),d=courseTo(p);
  $('#markerRange').textContent=(d.distance<2?'Here':headingText(d.bearing)+'   ·   '+d.distance+' m')+markerHeight(a,p,g.coast);
  if(visitTarget(v,a)&&$('#flyHere').hidden!==atGiver(v,g.coast,a))mapVisit(v,a);
 }
 paintBay();
}
function openBayMap(view){
 if(!g.bay||bayDialog.open||windMap.open)return;
 if(paused)resume();
 storeBay();chartBay=g.bay;
 const v=g.bay;
 localScale=1;panX=panY=logY=0;markerTab='near';localPanel='markers';inMarkers=true;
 resetSearch();$('#ledgerState').value='all';
 bayDialog.showModal();showPanel(view==='seas'||v.outside&&!view?'seas':view==='log'?'log':'markers');
 bayDialog.focus({preventScroll:true});
}
function closeBayMap(){g.bay.choice=null;bayDialog.close();canvas.focus({preventScroll:true})}
bayDialog.addEventListener('close',()=>{if(g.bay&&!bayDialog.open)g.bay.choice=null});
$('#closeChart').onclick=closeBayMap;
$('#flyHere').onclick=()=>flyLandmark(g.bay.choice);
$('#markSite').onclick=()=>{
 const v=g.bay;
 const untrack=sameMarker(localGuide(v),v.choice);
 if(untrack&&autoQuest&&sameMarker(questTarget(v),v.choice)){
  bayDialog.close();openQuests();return;
 }
 v.pilot=null;v.course=null;markQuest(v,untrack?null:v.choice,untrack);storeBay();closeBayMap();
 if(v.pin)baySay(patron(v,v.pin),siteHint(v,v.pin),3.4);
};
// A jump sets up an approach, never a hit. Use the actual water, slope and
// bridge samples to find a clean line towards the destination.
$('#visitShop').onclick=()=>{
 const site=g.bay.choice,t=region.towns[site.town];
 if(site.layer!=='villages'||!t)return;
 const lot=t.lots[0],heading=t.angle+lot.angle+lot.d*PI*.5;
 const setback=townScale*lot.depth*.5+4.5;
 startApproach(site,{
  x:t.x+townScale*(t.cs*lot.x-t.sn*lot.z)-setback*sin(heading),
  s:t.s-townScale*(t.sn*lot.x+t.cs*lot.z)-setback*cos(heading),
  y:hallDeck(t,lot)+1.62,heading
 });
};
$('#retryTrain').onclick=()=>{if(g.bay&&!paused)interceptTrain(g.bay.trainView?.station)};
function enterWood(site){
 const {x,s,y,heading}=site.wood;
 const X=x-17*.08,S=s-17;
 startApproach(site,{x:X,s:S,y:max(y,localGround(region.id,X,S)+1.4),heading});
 g.bay.launched=true;
}
// Look back from the spray until the near shore interrupts the view.
// A fixed pullback can leave the camera inside the opposite mountain.
function waterfallView(source,chart){
 const {x,s,c,n,d,h}=source,heading=atan2(c*d,-n*d);
 const y=max(2.68,h*.36),far=clamp(1.94*h,13,49);
 let distance=8;
 for(let k=8;k<=far+1;k+=.75){
  const u=x-c*k*d,v=s+n*k*d;
  if(chart.floorAt(u,v,false,true,true)>y-1.28)break;
  distance=max(distance,k-1);
 }
 const X=x-c*distance*d,S=s+n*distance*d;
 return {x:X,s:S,y:max(y,chart.floorAt(X,S,false,true,true)+1.4),heading};
}
// Pick an approach outside shops, within conversation range and with a
// clear sightline. This also keeps the conversation camera off the hillside.
function meetingEntry(v,p,chart){
 let best,cost=Infinity;
 for(const turn of [0,1,-1,2,-2,3,-3,4]){
  const heading=p.angle+turn*PI/4,u=sin(heading),w=cos(heading);
  const x=p.x-4.6*u,s=p.s-4.6*w;
  const y=max(p.y,1.22,chart.floorAt(x,s,true,true,true)+.84);
  const entry={x,s,y,heading};
  let score=y-p.y+.18*abs(turn)+(shopAt(v,entry)?50:0);
  for(let d=1;d<4.6;d++)score+=max(0,chart.floorAt(p.x-u*d,p.s-w*d,true,true,true)+.4-mix(p.y,y,d/4.6));
  if(score<cost){cost=score;best=entry}
  if(cost<.01)break;
 }
 return best;
}
$('#nearby').onclick=()=>{
 const v=g.bay,e=g.coast,site=v.choice,p=bayPoint(v,site);
 const vista=site.kind==='vista';
 if(site.wood)return enterWood(site);
 if(site.layer==='falls'){
  const source=region.sources[Number(site.id.slice(7))];
  if(source){
   startApproach(site,waterfallView(source,e.chart));
   v.launched=true;return;
  }
 }
 if(site.way)return startApproach(site,site.entry);
 if(site.folio!=null)return startApproach(site,scenicEntry(site));
 if(visitTarget(v,site)){
  if(atGiver(v,e,site)){closeBayMap();talk(site);return}
  startApproach(site,meetingEntry(v,p,e.chart));return;
 }
 if(site.id==='express')return interceptTrain();
 if(site.roost!=null){
  const back=site.inn?46:22;
  startApproach(site,{x:p.x-back*sin(p.angle),s:p.s-back*cos(p.angle),y:p.y,heading:p.angle});
  return;
 }
 const heading=vista?p.angle:site.kind==='race'||site.kind==='arches'||site.kind==='garden'?p.angle:site.kind==='flock'?
  flightPose('ray',0,0,e.b,seaTime()).heading:atan2(p.x-e.x,p.s-e.s);
 const length=vista?(site.layer==='villages'?108:16):site.kind==='flock'?9:site.kind==='orbit'?24:21;
 let best=Infinity,entry;
 for(let i=0;i<(vista?1:24);i++){
  const a=heading+(i%2?-1:1)*Math.ceil(i/2)*PI/12;
  const x=p.x-length*sin(a),s=p.s-length*cos(a);
  if(!vista&&site.kind!=='waypoint'&&(abs(x-6)>seaExtent.halfWidth-20||abs(s-35)>seaExtent.halfLength-20))continue;
  e.chart.update({x,s});
  let top=0;
  for(let k=vista?0:-6;k<=length;k+=1.25){
   const u=x+k*sin(a),z=s+k*cos(a);
   for(const w of [-1.1,0,1.1])top=max(top,e.chart.floorAt(u+w*cos(a),z-w*sin(a),p.y<9));
  }
  const h=max(p.y,top+1.3);
  const score=h+i*.27+(['race','arches','garden','flock'].includes(site.kind)?abs(sin(heading-a))*12:0);
  if(score<best){best=score;entry={x,s,y:h,heading:a}}
 }
 if(!entry){e.chart.update(e);return}
 startApproach(site,entry);
};
function startApproach(site,entry){
 const v=g.bay,e=g.coast,vista=site.kind==='vista';
 controls.reset();
 Object.assign(e,entry,{heldPitch:0,windowOrbit:0,viewpoint:site.folio!=null||site.inn||site.layer==='falls'?{...entry,tilt:site.inn?.237:site.layer==='falls'?.19:.026}:null,coach:null,missed:null,target:entry.y,attitude:null,vertical:0,aimPitch:0,turn:0,lift:0,dy:0,bank:0,yaw:0,look:0,speed:0,push:0,
  burst:0,swoopView:0,slow:prefersSlowFlight(),dodge:null,previous:null,course:entry.heading,pals:{},alongside:0,miles:0});
 e.chart.update(e);escortStep(e,0);flightTools();
 syncWilds(e);v.trainView=null;v.pilot=null;v.course=null;markQuest(v,vista&&!site.way&&site.folio==null&&site.roost==null&&!visitTarget(v,site)?null:site);v.bump=0;v.seen[site.id]=true;storeBay();closeBayMap();
 if(site.way){v.launched=true;baySay('star',site.name+'  ·  '+site.label,2.56,site)}
 else if(site.folio!=null){v.launched=true;v.lastPlace=site;baySay('star',site.name+'  ·  '+site.hint,4.7,site)}
 else baySay(patron(v,site),vista&&!visitTarget(v,site)?site.name:siteHint(v,site),vista?1.7:3.2);phrase(3);draw();
}


bayDialog.addEventListener('cancel',e=>{e.preventDefault();closeBayMap()});
function waypoint(x,s){
 const a={kind:'waypoint',id:'waypoint',who:'star',name:'Pin '+metres(abs(x-6))+(x>=6?'E':'W')+' '+metres(abs(s-35))+(s>=35?'N':'S'),hint:'Explore here. The marker clears when you arrive.'};
 if(edgeDistance(x,s)>0){
  a.name='Wilds '+a.name.slice(4);
  a.hint='Story locations end at the gold line. Cross mountains, dunes or open sea to another zone.';
 }
 a.points=[{site:a,x,s,y:7,index:0}];return a;
}
let localScale=1,panX=0,panY=0,dragChart;
function panChart(){
 mapScale=.704*localScale;
 const reach=.469*(localScale-1);
 panX=clamp(panX,-reach,reach);panY=clamp(panY,-reach,reach);
 $('#mapWindow').classList.toggle('zoomed',localScale>1);
 $('#recenter').hidden=localScale<=1;
 $('#zoomOut').hidden=allCoasts;
 $('#zoomOut').setAttribute('aria-label',localScale===1?'Zoom out to all 10 zones':'Zoom out');
 $('#zoomLocal').setAttribute('aria-label',allCoasts?'Zoom in to local map':'Zoom in');
 $('#zoomLocal').disabled=localScale>=12;
}
function focusSite(plane=false){
 const v=g.bay,p=!plane&&(v.choice||v.pin)?bayPoint(v,v.choice||v.pin):g.coast;
 panChart();panX=-(p.x-6)*mapScale/1000;panY=.028+(p.s-35)*mapScale/1000;panChart();
}
function zoomChart(dir){
 if(allCoasts){if(dir>0)showPanel(localPanel);return}
 if(dir<0&&localScale===1){showPanel('seas');return}
 const was=localScale,steps=[1,2,4,8,12];
 localScale=steps[clamp(steps.indexOf(was)+dir,0,steps.length-1)];
 if(was===1)focusSite();
 else{panX*=localScale/was;panY=.028+(panY-.028)*localScale/was;panChart()}
 paintBay();
}
$('#zoomLocal').onclick=()=>zoomChart(1);
$('#zoomOut').onclick=()=>zoomChart(-1);
$('#recenter').onclick=()=>{focusSite(true);paintBay()};
let lastWheel=-Infinity;
bayPaper.onwheel=ev=>{
 ev.preventDefault();if(ev.timeStamp-lastWheel<120||!ev.deltaY)return;
 lastWheel=ev.timeStamp;zoomChart(ev.deltaY<0?1:-1);
};
const mapTouches=new Map();
let spread=0;
function spanOfTouches(){
 const [a,b]=mapTouches.values();return hypot(a.clientX-b.clientX,a.clientY-b.clientY);
}
function clearChartGesture(){
 dragChart=null;mapTouches.clear();spread=0;
}
bayDialog.addEventListener('close',clearChartGesture);
bayPaper.onpointerdown=ev=>{
 if(ev.button!==0)return;
 bayPaper.setPointerCapture(ev.pointerId);
 mapTouches.set(ev.pointerId,ev);
 if(mapTouches.size>1){dragChart=null;spread=spanOfTouches();return}
 dragChart={x:ev.clientX,y:ev.clientY,h:panX,v:panY,drag:false,id:ev.pointerId};
};
bayPaper.onpointermove=ev=>{
 if(!mapTouches.has(ev.pointerId))return;
 mapTouches.set(ev.pointerId,ev);
 if(mapTouches.size>1){
  const gap=spanOfTouches();
  if(gap>spread*1.36||gap<spread/1.36){zoomChart(gap>spread?1:-1);spread=gap}
  return;
 }
 const q=dragChart;if(!q||q.id!==ev.pointerId)return;
 const dx=ev.clientX-q.x,dy=ev.clientY-q.y;
 if(hypot(dx,dy)>6)q.drag=true;
 if(localScale>1&&q.drag){
  panX=q.h+dx/bayPaper.clientWidth;panY=q.v+dy/bayPaper.clientHeight;panChart();paintBay();
 }
};
bayPaper.onpointercancel=clearChartGesture;
bayPaper.onpointerup=e=>{
 mapTouches.delete(e.pointerId);
 if(!dragChart||dragChart.id!==e.pointerId)return;
 const {drag}=dragChart;dragChart=null;if(drag)return;
 const b=bayPaper.getBoundingClientRect(),x=1000*(e.clientX-b.x)/b.width,y=1000*(e.clientY-b.y)/b.height;
 if(allCoasts){pickOcean(x,y);return}
 const hit=p=>abs(p.x-x)<p.r+7&&abs(p.y-y)<(p.h??42);
 const dest=g.bay.exits?.find(hit),village=g.bay.names?.find(hit);
 if(dest){startPassage(dest.id);return}
 if(village){chooseBaySite(village.a);return}
 const d=p=>hypot(p.x-x,p.y-y);
 const a=g.bay.buttons.concat(g.bay.landmarks).reduce((p,q)=>p&&d(p)<d(q)?p:q,null);
 if(a&&d(a)<clamp(16000/b.width,21,40))chooseBaySite(a.a);
 else{
  const east=6+clamp((x-500-1000*panX)/mapScale,-785,785),north=35+clamp((chartCenter+panY*1000-y)/mapScale,-785,785);
  chooseBaySite(layers.streets?streetPin(east,north):waypoint(east,north));
 }
 tone(6,.04,.68);
};
