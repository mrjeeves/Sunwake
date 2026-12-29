// The wind chart is painted at twice the typical in-game size. Buttons
// stay in CSS pixels so a tiny island still has a comfortable touch target.
const windMap=$('#windMap'),windPaper=$('#windPaper'),sail=$('#crossSea');
let windFrom=0,selectedSea=0,inTransit=null,visitedSeas=[],returnChart=false;
const miniColours=[
 ['#388b7a','#99df97'],['#c45852','#ffc477'],['#65b7da','#eafffd'],['#288e7e','#bef989'],
 ['#975679','#ffbbb9'],['#684aa0','#d7aaff'],['#d77845','#ffea77'],['#6561ae','#c6dcff'],
 ['#249ba1','#c0f5d9'],['#416eb0','#b7f1ff']
];
function littleIsle(r,chosen){
 const id=r.id,rnd=random(1019+id*112),[shade,grass]=miniColours[id],ink='#313763',ivory='#fff2c2',gold='#ffb559',red='#ed5958';
 place(r.x,r.y,chosen?.83:.68);
 function rim(dx,dy,scale,col,edge){
  c.beginPath();
  for(let i=0;i<72;i++){
   const a=i*TAU/72,k=(1+.111*cos(a*3+id)+.088*sin(a*6+1.6*id)+.036*cos(11*a))*scale;
   c.lineTo(dx+cos(a)*k*78,dy+sin(a)*k*36);
  }
  c.closePath();fill(col);if(edge)stroke(edge,2.4);
 }
 if(chosen)glow(0,0,148,'#ffdf78cd');
 rim(4,19,1.24,'#09234d75');rim(0,9,1.28,'#90f7e124',chosen?'#ffdb80':'#a0ffec82');
 rim(0,9,1.15,'#53d6c4ba');rim(0,8,1.04,'#fff4c6');rim(0,5,1,'#663c54');
 rim(0,-3,1,'#b77669');rim(0,-11,.99,shade);rim(0,-15,.91,grass);
 const tree=(x,y,k)=>{
  line(x,y,x,y-k,'#7d4845',2.6);
  if([2,9].includes(id)){
   poly([x-k*.52,y-4,x,y-2*k,x+k*.52,y-4],shade,ink,1);
   poly([x-k*.52,y-4,x,y-2*k,x-1,y-4],ivory);
  }else{
   circle(x,y-k,k*.65,shade,ink,1);circle(x-2,y-k-2,k*.53,grass);
   circle(x-3,y-k-5,k*.21,ivory);
  }
 };
 for(let i=0;i<14;i++)tree((i%2?-1:1)*(27+rnd()*36),rnd()*19-14,7+10*rnd());
 // A different silhouette on every headland.
 const tower=(x,y,h,col)=>{
  poly([x-12,y,x-7,y-h,x+7,y-h,x+12,y],ivory,ink,2.3);
  poly([x,y-h,x+7,y-h,x+12,y,x,y],'#e2a161');
  rect(x-9,y-h+5,18,8,col);rect(x-4,y-10,8,10,ink);
  rect(x-9,y-h-10,18,10,ink);rect(x-5,y-h-8,10,7,'#ffffac');
  poly([x-14,y-h-10,x,y-h-24,x+14,y-h-10],col,ink,2.4);
  line(x,y-h-23,x,y-h-32,ink,2);
 };
 if(id===0){
  tower(-12,4,42,red);tower(18,2,18,shade);glow(-12,-43,34,'#ffec77ec');
 }else if(id===1){
  rect(-16,-58,32,61,ivory);
  for(let i=0;i<3;i++){
   place(0,-i*17,1-i*.11);
   rect(-13,-11,26,12,'#b63140');rect(-6,-10,12,9,ivory);
   shape('M-31 -18Q-20 -12 0 -31Q20 -12 31 -18L23 -8H-23Z',ink,gold,2);c.restore();
  }
  star(0,-60,8,ivory);
 }else if(id===2){
  for(let j=-2;j<=2;j++){
   const x=j*14,y=6-abs(j)*5,h=78-abs(j)*19;
   poly([x-12,y,x-11,y-h*.64,x+j*6,y-h,x+12,y-h*.63,x+9,y],grass,ink,1.6);
   poly([x,y,x+j*6,y-h,x+12,y-h*.63,x+9,y],shade);star(x+j*6,y-h,6,'#ffffff');
  }
 }else if(id===3||id===6){
  for(let j=-2;j<3;j++){
   const x=j*15,y=abs(j)*14-53;
   line(x,3,x,y,shade,6);
   for(let i=0;i<7;i++){
    const a=i*TAU/7;
    oval(x+10*cos(a),y+10*sin(a),13,6,id===3?i%2?'#ffc3dc':'#f782aa':i%2?'#fff397':'#ffa820',a);
   }
   circle(x,y,8,id===3?gold:'#73405c',ink,1.7);
  }
 }else if(id===4){
  for(const [x,y,k] of [[26,-25,.62],[-26,-32,.68],[0,-52,.91]]){
   place(x,y,k);line(-8,18,-5,33,ink,2);line(8,18,5,33,ink,2);rect(-6,32,12,8,gold);
   oval(0,0,22,26,ink);oval(0,0,20.5,24.5,x===26?'#5fcad0':red);
   oval(0,0,12,24.5,ivory);oval(0,0,5,24.5,red);rect(-15,12,30,4,gold);c.restore();
  }
 }else if(id===5){
  for(const [x,k] of [[-28,.58],[0,1],[27,.64]]){
   place(x,5,k);
   shape('M-12 0Q-4 -20 -9 -37H8Q4 -25 13 0Z',ivory,ink,2);
   shape('M-34 -32C-29 -79 22 -90 36 -32Q0 -19 -34 -32Z',x?'#ff759d':'#8876ee',ink,3);
   for(let i=0;i<7;i++)circle(rnd()*34-17,-33-20*rnd(),3.6,ivory);c.restore();
  }
 }else if(id===7){
  circle(0,-29,36,ink,gold,5);circle(0,-29,26,'#8179c8',ivory,2);
  for(let j=0;j<12;j++)circle(21*cos(j*PI/6),-29+21*sin(j*PI/6),2,ivory);
  line(-12,-42,0,-29,ivory,4);line(0,-29,11,-38,gold,4);star(0,-29,11,gold);
  star(32,-64,12,ivory);
 }else if(id===8){
  shape('M-17 21L-12 -21H11L24 22Z','#6bdae2');tower(-30,-4,20,shade);tower(31,-4,20,shade);
  shape('M-37 1Q0 -56 37 1',null,ink,13);shape('M-37 0Q0 -56 37 0',null,gold,6);
  star(0,-3,12,ivory);
 }else{
  for(let j=-1;j<=1;j++)tower(j*21,6,j===0?49:28,shade);
  shape('M0 -75V-85L18 -81 0 -77Z',red,ink,1.4);
 }
 if(visitedSeas[id].ending){circle(57,-32,17,ink,ivory,2);star(57,-32,13,'#ffda7c')}
 if(visitedSeas[id].letter==='waiting'){
  rect(-74,-44,31,22,ivory);shape('M-74 -44L-58 -30 -43 -44',null,red,3);circle(-58,-30,4,red);
 }
 c.restore();
}
function paintWinds(){
 picture(windPaper,()=>{
  place(0,0,1.5);c.lineCap='round';c.lineJoin='round';
  // The postage-stamp illustrations sit on the same survey as the
  // in-flight chart. The Express follows its actual cut through the hills.
  c.drawImage(worldPlate(),0,345-480*.97,1120,970);
  rect(0,0,1120,690,'#173d5548');
  for(let j=0;j<12;j++){
   line(j*100,0,j*100,690,'#fffbd93a',1.4);
   line(0,j*100,1120,j*100,'#fffbd93a',1.4);
  }
  if(layers.rail){
   const path=(from=-1)=>{
    c.beginPath();
    let pen=false;
    for(let i=0;i<railway.points.length;i+=6){
     const p=railway.points[i];
     if(from!==-1&&p.stop!==from){pen=false;continue}
     const x=oceanX(p.x)*1.12,y=345+(oceanY(p.s)-480)*.97;
     if(pen)c.lineTo(x,y);else c.moveTo(x,y);
     pen=true;
    }
    if(from===-1)c.closePath();
   };
   path();stroke('#502b3c',7);
   c.setLineDash([7,7]);stroke('#ffe1a3',3.6);c.setLineDash([]);
   if(windFrom===selectedSea){
    path(windFrom);stroke('#762b39',10);stroke('#ffd460',5);
   }
  }
  if(windFrom!==selectedSea){
   const a=seas[windFrom],b=seas[selectedSea];
   c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2-89,b.x,b.y);
   c.setLineDash([10,13]);stroke('#ffe590',5);c.setLineDash([]);
  }
  place(72,608,.78);circle(0,0,59,'#1c355caa');circle(0,0,57,null,'#a9f9e274',1.4);circle(0,0,43,null,'#fff4c08a',1.7);
  star(0,0,51,'#dfffedac',PI/4,.19);star(0,0,57,'#ffdc91',0,.23);
  shape('M0 -57L11 -11 0 0 -11 11 0 57Z','#ae633d');circle(0,0,6,'#ffffd9');
  c.fillStyle='#fffbe3';c.textAlign='center';c.font='bold 22px Georgia';c.fillText('N',0,-64);c.restore();
  for(const r of seas)littleIsle(r,r.id===selectedSea);
  c.restore();
 });
}

function selectSea(id){
 if(inTransit)return;
 selectedSea=(id+10)%10;
 const r=seas[selectedSea],a=visitedSeas[selectedSea],here=!!g.bay&&id===windFrom;
 $('#seaNo').textContent='Zone '+(r.id+1)+' / 10';
 $('#seaName').textContent=r.name;
 $('#seaStats').textContent=waters[r.id].terrain+'   ·   '+a.count+' / '+seaMissionCount(r)+' tales';
 $('#seaWord').textContent=a.letter==='waiting'?'✉  '+legends[(r.id+9)%10][6]+' awaits delivery.':
  a.ending?'✉  '+legends[r.id][6]+(visitedSeas[toNext(r.id)].mail?' delivered.':' → '+seas[toNext(r.id)].short):
  legends[r.id][1];
 sail.textContent=here?'Keep flying':g.bay?'Fast travel':a.seen?'Return here':'Fly here';
 const arrow=$('#setBearing'),directed=g.bay?.course===selectedSea;
 arrow.hidden=!g.bay||here&&!directed;
 arrow.textContent=directed?'Clear course':'Fly there';
 arrow.onclick=()=>{if(!inTransit)steerForSea(selectedSea)};
 if(!arrow.hidden){
  const p=surveyPosition(g.coast);
  $('#seaStats').textContent+=(w>950?'   ·   '+metres(max(0,oceanDistance(p.x,p.s,origins[selectedSea])))+' m':'');
 }
 const train=$('#railTrip');
 train.hidden=windFrom!==r.id;
 const n=localCalls(r.id).length;
 $('#railTrip span').textContent=n+(n===1?' stop':' stops')+' → '+seas[toNext(r.id)].short;
 const chapters=$('#seaStories div');
 chapters.replaceChildren(...r.chapters.map(i=>{
  const el=document.createElement('button');el.textContent=books[i].name;
  el.onclick=()=>{if(inTransit)return;windMap.close();openAtlas();showBook(i)};
  return el;
 }));
 [...$('#windStops').children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===selectedSea)));
 paintWinds();
}
function openWinds(){
 if(!world||inTransit||windMap.open)return;
 returnChart=bayDialog.open&&(allCoasts?'seas':inMarkers?'markers':'log');
 if(returnChart)bayDialog.close();
 if(panel.open)panel.close();
 if(g.bay){
  if(paused)resume();
  chartBay=g.bay;storeBay();
 }else{
  paused=true;controls.reset();cancelAnimationFrame(frame);volume(false);
 }
 windFrom=g.bay?region.id:lastSea();
 visitedSeas=seas.map(r=>({...seaProgress(r),letter:letterState(r.id)}));
 const count=k=>visitedSeas.filter(v=>v[k]).length;
 const unlock=count('mail')===10;
 const total=$('#windTotal');total.disabled=!unlock;
 total.title=unlock?'Switch wing colours':'Finish a coast’s tale and carry its letter to the next sea';
 const refresh=()=>total.textContent=unlock?'10 / 10 letters  ·  '+(goldWings()?'✦ Gold wings':'✧ Paper wings')+'  ↻':
  count('seen')+' / 10 visited   ·   '+count('mail')+' / 10 letters';
 total.onclick=()=>{
  if(!unlock)return;
  try{localStorage.setItem('sunwake-gilded',goldWings()?'off':'on')}catch{}
  if(g.bay)g.bay.gilded=goldWings();
  refresh();tone(8,.08,.86);
 };
 refresh();
 for(const o of origins){
  const r=seas[o.id];
  r.x=oceanX(o.x)*1.12;r.y=345+(oceanY(o.s)-480)*.97;
 }
 $('#windStops').replaceChildren(...seas.map(r=>{
  const b=document.createElement('button');
  b.setAttribute('aria-label',r.name);
  b.innerHTML='<span>'+r.short+'</span>';
  b.style.left=r.x/11.2+'%';b.style.top=r.y/6.9+'%';
  if(windFrom===r.id)b.classList.add('current');
  b.onclick=()=>{if(!inTransit){selectSea(r.id);tone(3+r.id%6,.06,.74)}};
  return b;
 }));
 selectSea(windFrom);windMap.showModal();(g.bay?windMap:sail).focus({preventScroll:true});
}
function closeWinds(){
 if(inTransit){inTransit.finish();return}
 windMap.close();
 if(returnChart){bayDialog.showModal();showPanel(returnChart);bayDialog.focus({preventScroll:true})}
 else if(g.bay&&!paused)canvas.focus({preventScroll:true});
 else resume();
}
function crossSea(){
 if(inTransit){inTransit.finish();return}
 if(selectedSea===windFrom&&g.bay){windMap.close();resume();return}
 const from=seas[windFrom],to=seas[selectedSea],bird=$('#traveller');
 function finish(){
  if(!inTransit)return;
  inTransit=null;bird.hidden=true;windMap.classList.remove('travelling');
  windMap.close();bayStart(false,to.id);
 }
 inTransit={finish};
 if(quiet||selectedSea===windFrom){finish();return}
 sail.textContent='Skip crossing';windMap.classList.add('travelling');bird.hidden=false;
 const now=performance.now(),toHere=inTransit;
 function glide(t){
  if(inTransit!==toHere)return;
  const k=smooth((t-now)/1470);
  const x=mix(from.x,to.x,k),y=mix(from.y,to.y,k)-178*k*(1-k);
  bird.style.left=x/11.2+'%';bird.style.top=y/6.9+'%';
  bird.style.transform='translate(-50%,-50%) rotate('+atan2(to.x-from.x,from.y-to.y+178*(1-2*k))+'rad)';
  if(k<1){
   world.draw.prepareRegion(to.id,7);
   requestAnimationFrame(glide);
  }else finish();
 }
 glide(now);
}
$('#worldTitle').onclick=$('#worldFlight').onclick=$('#bayWorld').onclick=openWinds;
$('#railTrip').onclick=()=>{
 if(inTransit||windFrom!==selectedSea)return;
 windMap.close();
 if(!g.bay)bayStart(false,windFrom);
 openBayMap('log');
 $('#ledgerState').value='sights';renderLedger();
 chooseBaySite(g.bay.byId.express);
};
$('#prevSea').onclick=()=>selectSea((selectedSea+9)%10);
$('#nextSea').onclick=()=>selectSea((selectedSea+1)%10);
$('#windClose').onclick=closeWinds;sail.onclick=crossSea;
windMap.addEventListener('cancel',ev=>{ev.preventDefault();closeWinds()});
windMap.addEventListener('keydown',ev=>{
 if(!g.bay&&['ArrowLeft','ArrowRight'].includes(ev.key)){
  ev.preventDefault();selectSea((selectedSea+(ev.key==='ArrowLeft'?9:1))%10);
 }
});
