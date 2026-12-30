// Every offset is an exact multiple of a landscape tile. The highlands,
// connecting straits, water and plane keep their world position across a
// change of local chart. A local coordinate is measured from its own port.
const origins=[[0,0],[0,780],[720,1380],[1440,1140],[2280,1380],[2880,720],[2700,-120],[1920,-540],[900,-240],[1500,360]]
 .map(([x,s],id)=>({x:x*3,s:s*3,id}));
function surveyPosition(e,id=region.id){
 const o=origins[id];return {x:o.x+e.x-6,s:o.s+e.s-35};
}
function localPosition(p,id=region.id){
 const o=origins[id];return {x:p.x-o.x+6,s:p.s-o.s+35};
}
function oceanDistance(x,s,o){
 return edgeDistance(x-o.x+6,s-o.s+35);
}
const straits=seaRoutes.map(([a,b])=>{
 const A=origins[a],B=origins[b],dx=B.x-A.x,ds=B.s-A.s;
 const length=hypot(dx,ds);
 return {a,b,x:A.x,s:A.s,dx:dx/length,ds:ds/length,length};
});
// Long, gently winding passages leave plenty of room for low flight.
// The open ranges between them are just as flyable.
function channelFloor(x,s){
 let clearance=90;
 for(const p of straits){
  const X=x-p.x,S=s-p.s,t=X*p.dx+S*p.ds;
  if(t<0||t>p.length)continue;
  const side=X*p.ds-S*p.dx;
  if(abs(side)>116)continue;
  const wave=12*sin(t*.031+p.a)+7*sin(t*.081);
  clearance=min(clearance,abs(side-wave)-31-10*cos(t*.019));
 }
 return ramp(-6,47,clearance);
}
function oceanSample(x,s){
 let nearest=Infinity;
 for(const o of origins)if(abs(x-o.x)<seaExtent.halfWidth+60&&abs(s-o.s)<seaExtent.halfLength+60)nearest=min(nearest,oceanDistance(x,s,o));
 return nearest;
}
function pilotCrossing(e){
 if(!g.bay.outside||edgeDistance(e.x,e.s)<142)return false;
 const p=surveyPosition(e);
 for(const o of origins){
  if(o.id===region.id||oceanDistance(p.x,p.s,o)>126)continue;
  const start=localPosition(p,o.id);
  bayStart(false,o.id,{...start,y:e.y,heading:e.heading,from:region.id,flight:e,light:g.N,
   course:g.bay.course,pilot:g.bay.pilot,age:g.t,roll:g.roll,pitch:g.pitch,slip:g.slip,alt:g.alt});
  return true;
 }
 return false;
}
function localExits(id){
 return straits.filter(p=>p.a===id||p.b===id).map(p=>p.a===id?p.b:p.a);
}
// When leaving the chart without a pin, keep the nearest useful bearing
// in sight. West of the last port can still be empty open sea.
function outbound(e){
 const v=g.bay;
 if(v.course!=null)return v.course;
 if(!layers.boundary||!v.outside&&edgeDistance(e.x,e.s)<-40)return null;
 const p=surveyPosition(e);
 if(!v.outside&&edgeDistance(e.x+10*sin(e.heading),e.s+10*cos(e.heading))<edgeDistance(e.x,e.s)+1)return null;
 if(v.approach!=null&&v.outside)return region.id;
 const straight=passageName(e);if(straight!=null)return straight;
 let best=Infinity,id=region.id;
 for(const o of origins){
  if(!v.outside&&o.id===region.id)continue;
  const x=o.x-p.x,s=o.s-p.s,d=hypot(x,s);
  const score=d*(1.28-.89*cos(atan2(x,s)-e.heading));
  if(score<best){id=o.id;best=score}
 }
 return id;
}
function startPassage(id){
 if(bayDialog.open)bayDialog.close();
 const v=g.bay;
 v.pin=null;v.course=id;v.pilot={id};
 controls.reset();storeBay();resume();canvas.focus({preventScroll:true});
 baySay('star','Flying to '+seas[id].short+' · Steer to take over',2.55);
}
function flyLandmark(site){
 const v=g.bay,e=g.coast,p=bayPoint(v,site);
 v.course=null;markQuest(v,site);
 // Fly there and Ride share the same ride for an accepted job.
 // Ordinary map pins and cross-sea trips still have a single destination.
 leaveTrail(v,e);
 if(site===questTarget(v)&&inProgress(v,v.quest)&&!e.coach&&!v.outside){
  v.pilot=v.trainView=null;v.launched=true;
  storeBay();closeBayMap();updateFirefly(v,e);
  if(v.firefly&&!v.firefly.near)startTrail(v,e,v.firefly);
  return;
 }
 const path=[];
 if(visitTarget(v,site)){
  // Line up along the high street on arrival instead of coming to a
  // stop above the nearest roof, outside conversation range.
  if(site.town!=null&&hypot(e.x-p.x,e.s-p.s)>42){
   path.push({x:p.x-sin(p.angle)*35,s:p.s-cos(p.angle)*35,y:p.y+5});
  }
  path.push({x:p.x,s:p.s,y:p.y,meet:true});
 }
 else if(site.id==='express'){
  path.push({x:p.x-8*sin(p.angle),s:p.s-8*cos(p.angle),y:p.y});
 }else if(site.roost!=null){
  path.push({x:p.x-31*sin(p.angle),s:p.s-31*cos(p.angle),y:p.y+1.6},
   {x:p.x-17*sin(p.angle),s:p.s-17*cos(p.angle),y:p.y});
 }else if(site.layer==='villages'){
  const s=sin(p.angle),c=cos(p.angle);
  const side=(e.x-p.x)*c-(e.s-p.s)*s;
  const along=(e.x-p.x)*s+(e.s-p.s)*c;
  const sign=along>0?-1:1;
  // Give the aircraft a full turning circle before the town gate.
  if(abs(side)>3||abs(along)>112)path.push({x:p.x-sign*s*119,s:p.s-sign*c*119,y:p.y+4});
  path.push({x:p.x,s:p.s,y:p.y},{x:p.x+sign*s*21,s:p.s+sign*c*21,y:p.y});
 }else path.push({...p});
 v.pilot={path};v.trainView=null;
 controls.reset();storeBay();closeBayMap();
 baySay('star','Flying to '+site.name+' · Steer to take over',2.25);
}
// Plan in chart distance, rather than in frames. Survey a rolling stretch
// far enough to clear the highest ridge at a gentle climb. A change of sea,
// a new destination or a large turn invalidates only this leg's profile.
function surveyCruise(e,p,trip,d){
 const step=1,reach=min(216,d),n=Math.ceil(reach/step),dx=(p.x-e.x)/d,ds=(p.s-e.s)/d;
 const heights=new Float32Array(n+1),line=new Float32Array(n+1),chart=e.chart;
 const cells=flightCharts.get(region.id)?.cells;
 const end=trip.path?.length===1,low=p.y??13.6;
 for(let i=0;i<=n;i++){
  const t=min(reach,i*step),x=e.x+dx*t,s=e.s+ds*t,left=d-t;
  // The free survey follows the triangles. The broad one includes canopies,
  // bridges and rooftops. Narrow the corridor to thread the final doorway.
  const open=ramp(5,22,left),wing=.24+.81*open;
  const ground=chart.floorAt(x,s,true,true,true);
  let high=max(chart.floorAt(x,s,false,false,true),
   chart.floorAt(x+ds*wing,s-dx*wing,false,false,true),
   chart.floorAt(x-ds*wing,s+dx*wing,false,false,true));
  const spans=cells?.get(roomCell(x,s));
  if(spans&&open>0)for(const b of spans){
   if(b.max<=high||b.kind!=='roof'&&b.kind!=='floor')continue;
   const X=x-b.cx,S=s-b.cs;
   if(abs(X*b.c-S*b.n)<b.a+wing&&abs(X*b.n+S*b.c)<b.b+wing)high=b.max;
  }
  const cruise=max(12.8,high+3.3);
  heights[i]=max(ground+.45,mix(low,cruise,end?ramp(7,39,left):ramp(3,23,left)));
 }
 // Carry each summit both backwards and forwards. Convolving this upper
 // envelope bridges small valleys. The positive margin keeps peaks intact.
 const grade=.345*step;
 for(let i=n-1;i>=0;i--)heights[i]=max(heights[i],heights[i+1]-grade);
 for(let i=1;i<=n;i++)heights[i]=max(heights[i],heights[i-1]-grade);
 const radius=14;
 for(let i=0;i<=n;i++){
  let sum=0;
  for(let k=-radius;k<=radius;k++)sum+=(radius+1-abs(k))*heights[clamp(i+k,0,n)];
  const soft=sum/((radius+1)**2);
  line[i]=max(heights[i]-.85,soft);
 }
 return {x:e.x,s:e.s,dx,ds,step,n,line,zone:region.id,tx:p.x,ts:p.s,leg:trip.path?.length};
}
function cruiseHeight(e,p,trip,d){
 let a=trip.profile;
 if(!a||region.id!==a.zone||a.leg!==trip.path?.length||
    hypot(a.tx-p.x,a.ts-p.s)>4||hypot(e.x-a.x,e.s-a.s)>54||
    abs((e.x-a.x)*a.ds-(e.s-a.s)*a.dx)>3.5)
  a=trip.profile=surveyCruise(e,p,trip,d);
 const run=(e.x-a.x)*a.dx+(e.s-a.s)*a.ds;
 const t=clamp((run+e.speed/chartMetres*.47)/a.step,0,a.n),i=floor(t);
 let y=mix(a.line[i],a.line[min(i+1,a.n)],t-i);
 if(trip.path?.length===1)y=mix(p.y??13.6,y,ramp(5,27,d));
 // Allow enough time to clear a steep bank from a standstill, or to
 // settle at a low doorway. Maintain cruise speed on gentle contours.
 trip.corner=max(trip.corner,ramp(3.4,12,y-e.y),ramp(4,14,e.y-y)*ramp(48,16,d));
 return y;
}
function travelTurn(e){
 const v=g.bay,trip=v.pilot;
 if(!trip)return null;
 if(abs(e.turn)>.095||abs(e.lift)>.095){v.pilot=null;return null}
 const sea=trip.id!=null;
 const p=sea?localPosition(origins[trip.id]):v.pin?.kind==='flock'?bayPoint(v,v.pin):trip.path[0];
 const x=p.x-e.x,s=p.s-e.s,d=hypot(x,s);
 if(p.meet&&d<5.05){
  const delta=atan2(x,s)-e.heading;
  const turn=atan2(sin(delta),cos(delta));
  if(abs(e.y-p.y)>.25||d>1&&abs(turn)>.11){
   trip.landing=p;e.target=p.y;
   return d>1?clamp(turn*3,-1.6,1.6):0;
  }
  e.speed=0;e.vertical=0;e.target=e.y;e.yaw=0;
  v.pilot=null;storeBay();return null;
 }
 if(sea?region.id===trip.id&&!v.outside:d<(trip.path.length===3?8:4.1)){
  if(!sea)trip.path.shift();
  if(sea||!trip.path.length){
   v.pilot=null;v.course=null;storeBay();return null;
  }
  return travelTurn(e);
 }
 const dir=atan2(x,s)-e.heading;
 const delta=atan2(sin(dir),cos(dir));
 trip.corner=max(ramp(.37,1.6,abs(delta))*ramp(38,12,d),p.meet?ramp(16,5,d):0);
 e.target=cruiseHeight(e,p,trip,max(d,.001));
 return clamp(delta*2.33,-1.56,1.56);
}
function seaBearing(e){
 const id=outbound(e);
 if(id==null)return null;
 const p=surveyPosition(e),o=origins[id],dir=atan2(o.x-p.x,o.s-p.s)-e.heading;
 return {id,name:cardinal(dir+e.heading),dir:atan2(sin(dir),cos(dir)),distance:metres(max(0,oceanDistance(p.x,p.s,o)))};
}
function passageName(e){
 const p=surveyPosition(e);
 let best=Infinity,next;
 for(const o of origins){
  if(o.id===region.id)continue;
  const x=o.x-p.x,s=o.s-p.s,a=atan2(x,s)-e.heading,d=hypot(x,s);
  if(d<best&&d<2900&&cos(a)>.04&&abs(sin(a))*d<410){best=d;next=o.id}
 }
 return next;
}
function showBearing(e){
 const v=g.bay,local=localGuide(v);
 const status=trainStatus(e);
 const p=local&&bayPoint(v,local),a=local?courseTo(p,e):seaBearing(e);
 if(!a&&!status)return;
 const quest=local&&local===questTarget(v)?v.quest:null;
 if((quest||v.firefly?.site===local)&&!status)return;
 if(compactFlight()){
  const text=status||((local?local.name:seas[a.id].short)+'  ·  '+a.name+' '+shortDistance(a.distance));
  const box=edgeNote(text,1,true);
  if(box&&!status)box.site=local;
  return box;
 }
 // The tracker already shows the active step. Keep a destination label
 // for a letter's recipient, a detour or a train announcement.
 const title=status?(e.coach?'Sunwake Express':v.trainView?.station?.name||'Sunwake Express'):quest&&quest.town==null?'':local?local.name:seas[a.id].short;
 const info=status||(local?a.name:cardinal(a.dir+e.heading))+'  ·  '+a.distance+' m'+(local?markerHeight(local,p,e):'');
 const gold=/^(Hold |Left stick|Departing)|Leaves in/.test(status);
 const ink=local||gold?'#ffdf86':'#8affde';
 const trainer=$('#tapCoach').getBoundingClientRect();
 const twin=body.classList.contains('twin'),portrait=twin&&(h>=w||w<=540);
 const actions=$('#flightActions').getBoundingClientRect();
 const right=$(twin?'#stickTab':'#rollControls').getBoundingClientRect();
 const throttle=$('.throttle').getBoundingClientRect();
 const L=(!portrait&&(throttle.height>=52||twin)?throttle.right:actions.right)+6,R=(right.width?right.left:w)-6;
 const above=portrait||R-L<(w>h?105:166);
 c.save();
 const size=clamp(u*.023,14,17);
 c.font='bold '+size+'px system-ui';
 const width=min(max(c.measureText(title).width,c.measureText(info).width)+61,above?w-32:R-L);
 const x=above?w*.5:clamp(w*.5,L+width*.5,R-width*.5);
 const half=title?26:19;
 const retry=$('#retryTrain');
 const top=min(actions.top,trainer.width?trainer.top:h,v.outside?wildHome.getBoundingClientRect().top:h,
  !retry.hidden?retry.getBoundingClientRect().top:h);
 const y=above?top-half-8:actions.bottom-half-1;
 if(above&&trainer.width&&y-half<h*.64&&!status){c.restore();return}
 c.translate(x,y);
 c.beginPath();c.roundRect(-width*.5,-half,width,half*2,23);fill('#162042ec');stroke(ink+'b0',1.4);
 c.textBaseline='middle';c.fillStyle='#fffaeb';c.textAlign='center';
 if(title){c.fillText(title,12,-10,width-47);c.font='bold '+(size-1)+'px system-ui'}
 c.fillStyle=ink;
 c.fillText(info,12,title?10:0,width-47);
 const angle=status?0:a.dir-controls.look.orbit;
 place(21-width*.5,0,1,1,abs(angle)<.045?0:angle);
 if(status){
  if(gold){circle(0,0,16,'#eb882f');glow(0,0,20,'#ffb24288')}
  star(0,0,gold?13:9,ink);
 }
 else if(a.distance<2)circle(0,0,6,ink);
 else shape('M0 -12 8 8 0 5 -8 8Z',ink);
 c.restore();c.restore();
 return {left:x-width*.5,top:y-half,right:x+width*.5,bottom:y+half,site:!status&&local};
}
function steerForSea(id){
 const v=g.bay;
 windMap.close();
 if(v.course!==id){startPassage(id);return}
 v.course=null;v.pilot=null;storeBay();resume();canvas.focus({preventScroll:true});
}

// The regional atlas uses the same metres as flight. Select a whole coast
// either here or by its ledger entry to make an immediate crossing.
let allCoasts=false;
function visitZone(id){
 if(id===region.id){showPanel(localPanel);return}
 openWinds();selectSea(id);crossSea();
}
const oceanX=x=>500+(x/3-1440)*.267,oceanY=s=>480-(s/3-420)*.267;
function paintOcean(){
 const v=g.bay,e=g.coast,p=surveyPosition(e);
 picture(bayPaper,()=>{
  place(0,0,1.3);c.lineCap='round';c.lineJoin='round';c.textAlign='center';
  c.drawImage(worldPlate(),0,0,1000,1000);
  for(let j=0;j<10;j++){
   line(0,j*100,1000,j*100,'#374e6b21',1.5);line(j*100,0,j*100,1000,'#374e6b21',1.5);
  }
  const here=origins[region.id];
  if(layers.rail){
   c.beginPath();
   railway.points.forEach((p,i)=>{if(!(i%8))c.lineTo(oceanX(p.x),oceanY(p.s))});
   c.closePath();stroke('#6e3840',6);c.setLineDash([9,6]);stroke('#ffdb87',3);c.setLineDash([]);
  }
  for(const o of origins){
   const x=oceanX(o.x),y=oceanY(o.s),a=waters[o.id],active=o===here;
   const w=seaExtent.halfWidth*.089,h=seaExtent.halfLength*.089;
   c.beginPath();c.roundRect(x-w,y-h,w*2,h*2,14);
   if(active){fill('#ffeb9040');stroke('#663043',8);stroke('#ffe591',4)}
   else{c.setLineDash([6,6]);stroke('#2d3f57cc',3);c.setLineDash([])}
   for(const t of a.towns){
    const X=x+(t.x-6)*.089,Y=y-(t.s-35)*.089;
    circle(X,Y,5.45,'#642936','#fff4c5',2.5);
   }
   if(!o.id)star(x+(wonderSurvey[0][0][0]-6)*.089,y-(wonderSurvey[0][0][1]-35)*.089,10,'#c93623');
   c.font='bold 35px system-ui';c.lineWidth=9;c.strokeStyle='#10223f';c.fillStyle=active?'#ffe197':'#edfbff';
   c.strokeText(a.short,x,y+97,195);c.fillText(a.short,x,y+97,195);
  }
  const X=clamp(oceanX(p.x),23,977),Y=clamp(oceanY(p.s),100,875);
  if(v.course!=null){
   const o=origins[v.course];c.setLineDash([9,10]);line(X,Y,oceanX(o.x),oceanY(o.s),'#91ffdc',4);c.setLineDash([]);
  }
  place(X,Y,1,1,e.heading);
  shape('M0 -22 15 13 0 9 -15 13Z','#ffffee','#2d1841',5);shape('M0 -18 0 7 10 10Z','#ff8853');c.restore();

  c.restore();
 });
}
function pickOcean(x,y){
 const nearest=origins.map(o=>({id:o.id,d:hypot(x-oceanX(o.x),y-oceanY(o.s)-13)})).sort((a,b)=>a.d-b.d)[0];
 if(nearest.d<109)visitZone(nearest.id);
}
