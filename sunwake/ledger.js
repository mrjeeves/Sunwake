// The chart shares visibility preferences with the little compass.
// Toggling one eye is a local exception to that entry's category.
const layerKey='sunwake-map-layers-1';
const layerTypes=[
 ['addresses','Shops and stations','#ffd99a'],['streets','Street names','#77e0c2'],
 ['names','Place names','#bed5e7'],['pointers','Nearby flight arrows','#ffdf83'],
 ['stories','Main story','#ffae9e'],['errands','Friend requests','#72f9da'],
 ['games','Flight challenges','#ffc65c'],['completed','Completed tales','#98b5d5'],
 ['boundary','Story boundary','#ffe193'],['bridges','Bridges','#f3c58c'],['roads','Country roads','#ffe2a6'],
 ['rail','Railway','#f48658'],
 ['wonders','Wonders','#ffc868'],['retreats','Hideaways','#ffd98a'],['villages','Villages','#ffc080'],['falls','Waterfalls','#76e3fa'],['lights','Beacons','#fff49b'],
 ['wildlife','Birds and rays','#c4eeff'],['clouds','Gust clouds','#ff8da6']
];
const defaultLayers=()=>({addresses:true,wonders:true,roads:true,rail:true,pointers:true,boundary:true,names:true,bridges:true,villages:true,bySite:{}});
function readLayers(){
 try{
  const saved=JSON.parse(localStorage.getItem(layerKey));
  if(saved&&saved.bySite&&typeof saved.bySite==='object')return {addresses:true,roads:true,rail:true,pointers:true,wonders:true,...saved,names:saved.names??!!saved.villages};
 }catch{}
 return defaultLayers();
}
let layers=readLayers(),logOrder='near',logY=0;
function saveLayers(){
 try{localStorage.setItem(layerKey,JSON.stringify(layers))}catch{}
 if(bayDialog.open){paintBay();draw()}
}
function mapKind(v,a){
 if(a.kind==='vista')return a.layer;
 if(questDone(v,a))return 'completed';
 return missionKind(v,a);
}
function missionKind(v,a){
 if(a===v.host||a.id==='home')return 'stories';
 if(['arches','flock','race','wind','orbit','swift'].includes(a.kind))return 'games';
 return 'errands';
}
function missionLabel(v,a){return {stories:'Story',games:'Challenge',errands:'Request'}[missionKind(v,a)]}
const inks=Object.fromEntries(layerTypes.map(([k,,ink])=>[k,ink]));
const markerInk=(v,a)=>a===v.pin?'#ffe299':inks[mapKind(v,a)];
const eyeKey=a=>region.id+'/'+a.id;
function shownOnChart(v,a){
 if(a===v.pin||a===v.choice)return true;
 if(a.way){
  if(!layers.addresses||!layers.names)return false;
  if(a.way==='nursery')return true;
  if(a.way==='station')return layers.rail&&localScale>=2;
  return localScale>=(a.way==='shop'?8:a.way==='district'?4:2);
 }
 if(a.folio!=null&&a.folio!==0)return layers.wonders&&localScale>=4;
 const rule=layers.bySite[eyeKey(a)],kind=mapKind(v,a);
 return rule?.kind===kind?rule.on:!!layers[kind];
}
function entryProgress(v,a){
 if(a.kind==='race'&&v.race)return v.race.bits.toString(2).split('1').length-1;
 if(a.kind==='orbit'&&!objectiveMet(v,a))return min(.99,abs(v.log.turns?.[a.id]||0)/TAU);
 return siteCount(v,a);
}
function progressText(v,a){
 const n=entryProgress(v,a);
 if(a.kind==='orbit'&&n<1)return round(n*100)+'%';
 return n+' / '+a.points.length;
}
function paintFace(el,who,happy=false){
 if(postalSpecies[who]){
  const [seed,trade]=postalSpecies[who];paintKeeper(el,{seed,trade});return;
 }
 picture(el,()=>{
  circle(56,56,55,'#102140');circle(56,56,52,radial(50,39,62,'#4c678c','#223354'));
  if(who==='star')star(56,56,37,'#ffdd87');
  else animal(who,who==='pip'?48:56,56,who==='pip'?29:36,1.32,happy?.94:.15);
 });
}
const eyeIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M4 3l16 18"/></svg>';
function mapRow(parent,id,title,subtitle,who,action,done=false,leading=null){
 const row=document.createElement('div'),open=document.createElement('button');
 row.className='logRow';open.className='openRow';open.dataset.entry=id;
 const face=leading||document.createElement('canvas'),copy=document.createElement('span');
 if(!leading){face.width=face.height=112;paintFace(face,who,done)}
 const name=document.createElement('b'),hint=document.createElement('small');
 name.textContent=title;hint.textContent=subtitle;copy.append(name,hint);
 open.append(face,copy);open.onclick=action;
 row.append(open);parent.append(row);return row;
}
function renderLedger(){
 $('#markerFilters').hidden=true;$('#logFilter').hidden=false;
 const v=g.bay,e=g.coast,list=$('#logList'),filter=$('#ledgerState').value;
 list.replaceChildren();
 const bearing=a=>courseTo(bayPoint(v,a),e),dist=a=>bearing(a).distance;
 $('#sights').setAttribute('aria-pressed',String(filter==='sights'));
 $('#placesIndex').textContent=filter==='addresses'?'All':'Places';
 if(filter==='mail')return drawMarkerList(true);
 if(filter==='wonders')return showWonders(v,list);
 $('#bayCount').textContent='Zone '+(region.id+1)+' of 10   ·   '+v.sites.filter(a=>questDone(v,a)).length+' / '+v.sites.length+' tales   ·   '+bayLights(v)+' / 3 lights';
 const scenery=filter==='sights'||filter==='retreats'||filter==='addresses';
 const rows=scenery?v.sights.filter(a=>a.folio==null&&(filter==='addresses'?a.way:!a.way)).filter(a=>filter==='retreats'?a.roost!=null:a.roost==null||foundBird(v,a)):v.sites.filter(a=>{
  if(['stories','games','errands'].includes(filter))return missionKind(v,a)===filter;
  const done=questDone(v,a);
  return filter==='all'||(filter==='done'?done:!done&&(filter!=='started'||inProgress(v,a)||returning(v,a)));
 });
 if(logOrder==='near')rows.sort((a,b)=>dist(a)-dist(b));
 else rows.sort((a,b)=>a.name.localeCompare(b.name));
 if(v.pin&&(rows.includes(v.pin)||v.pin.kind==='waypoint'&&filter==='all'))rows.unshift(...(rows.includes(v.pin)?rows.splice(rows.indexOf(v.pin),1):[v.pin]));
 const delivery=parcelStop(v);
 if(delivery&&(filter==='all'||filter==='addresses')){
  if(rows.includes(delivery))rows.splice(rows.indexOf(delivery),1);
  rows.unshift(delivery);
 }
 for(const a of rows){
  const done=questDone(v,a),pinned=a===v.pin;
  const category=missionLabel(v,a);
  const status=a===delivery?(v.log.order.back?'Return to ':'Deliver to ')+a.shop.keeper:a.shop?(v.log.favours[a.id]?'✓ ':'')+a.shop.keeper+' · '+a.label:visitTarget(v,a)?(atGiver(v,g.coast,a)?'Talk to ':returning(v,a)?'Return to ':'Meet ')+giverName(v,a):pinned?'Marked':a.id==='express'?(v.log.ticket?'✓ Golden ticket':'Open windows'):a.roost!=null?((done?'✓ ':'')+'Birds '+birdCount(v)+' / 3'):a.town!=null?(done?'✓ ':'')+region.towns[a.town].landmark:a.label|| (done?'✓ '+category:category+' · '+crew[a.who][0]);
  const row=mapRow(list,a.id,a.name,status+'  ·  '+bearing(a).name+' '+dist(a)+' m'+(a.points.length>1||a.kind==='orbit'?'  ·  '+progressText(v,a):''),a.who,()=>{
   logY=list.scrollTop;chooseBaySite(a);
  },done);
  if(a.way){
   const go=document.createElement('button');go.className='quickVisit';
   go.textContent=a.way==='shop'?'Enter':'Visit';go.setAttribute('aria-label',go.textContent+' '+a.name);
   go.onclick=()=>startApproach(a,a.entry);row.append(go);continue;
  }
  const eye=document.createElement('button');row.append(eye);
  eye.className='eye';eye.innerHTML=eyeIcon;
  const sync=()=>{
   const on=shownOnChart(v,a);
   eye.setAttribute('aria-pressed',String(on));
   eye.title=(a===v.pin?'Clear marker for ':on?'Hide on map · ':'Show on map · ')+a.name;
   eye.setAttribute('aria-label',eye.title);
  };
  eye.onclick=()=>{
   const visible=shownOnChart(v,a);
   if(a===v.pin){markQuest(v,null,true);storeBay()}
   if(a.kind!=='waypoint')layers.bySite[eyeKey(a)]={kind:mapKind(v,a),on:!visible};
   logY=list.scrollTop;saveLayers();renderLedger();
  };
  row.classList.toggle('pinned',pinned);sync();
 }
 if(logOrder==='near'&&filter==='all'&&!v.pin&&v.host&&!helped(v)){
  const first=list.querySelector('[data-entry="'+v.host.id+'"]');
  if(first)list.prepend(first.parentElement);
 }
 if(filter==='all'||filter==='sights')albumRow(v,list);
 if(!rows.length){
  const label=document.createElement('p');label.textContent='No tales in this view yet.';list.append(label);
 }
 list.scrollTop=logY;
}
function renderLayers(){
 const list=$('#toggles'),scroll=list.scrollTop;
 list.replaceChildren();
 for(const [key,label,colour] of layerTypes){
  const toggle=document.createElement('button');
  toggle.className='layerToggle';toggle.dataset.layer=key;
  toggle.setAttribute('role','switch');toggle.setAttribute('aria-checked',String(!!layers[key]));
  toggle.innerHTML='<i></i><span>'+label+'</span><b></b>';toggle.style.setProperty('--ink',colour);
  toggle.onclick=()=>{
   layers[key]=!layers[key];
   // A manual eye only overrides its category until that category is switched.
   for(const [id,rule] of Object.entries(layers.bySite))if(rule.kind===key)delete layers.bySite[id];
   toggle.setAttribute('aria-checked',String(!!layers[key]));
   saveLayers();
  };
  list.append(toggle);
 }
 const note=document.createElement('p');
 note.textContent='Turn on Street names, then tap a street or its name to trace the route. Zoom in for smaller paths. Stars mark the story, diamonds mark challenges and dots mark requests. Gold lanterns mark the story boundary.';
 list.append(note);list.scrollTop=scroll;
}
function seaList(){
 const list=$('#seaLedger');list.replaceChildren();
 for(const r of seas){
  const here=r.id===region.id,s=here?g.bay.log:seaProgress(r);
  const state=here?'Here now':letterState(r.id)==='waiting'?'✉ Letter waiting':s.seen?'Revisit':'Fast travel';
  const row=mapRow(list,String(r.id),(r.id+1)+'  ·  '+r.name,(here?'':courseTo(localPosition(origins[r.id])).name+'  ·  ')+waters[r.id].terrain+'  ·  '+state,r.who,()=>visitZone(r.id),s.ending);
  const arrow=document.createElement('span');arrow.className='travelArrow';
  arrow.textContent=here?'✓':'Fly';
  if(!here){
   arrow.setAttribute('role','button');arrow.tabIndex=0;arrow.setAttribute('aria-label','Fly to '+r.short);
   arrow.onclick=()=>startPassage(r.id);
   arrow.onkeydown=ev=>{if(['Enter',' '].includes(ev.key)){ev.preventDefault();arrow.click()}};
  }
  row.append(arrow);
  row.classList.toggle('pinned',here);
 }
 list.scrollTop=0;
}
let localPanel='markers';
function showPanel(view){
 bayDialog.classList.remove('typing');
 const detail=view==='detail';
 if(!detail&&view!=='seas'){
  inMarkers=view==='markers';localPanel=view;
 }
 allCoasts=view==='seas';
 if(allCoasts){localScale=1;panX=panY=0}
 panChart();
 const v=g.bay;
 $('#bayKey h2').textContent=allCoasts?'All 10 zones':region.name;
 $('#bayCount').textContent=allCoasts?'Select a zone to travel':view==='log'?
  v.sites.filter(a=>questDone(v,a)).length+' / '+v.sites.length+' tales   ·   '+bayLights(v)+' / 3 lights':
  'Facing '+headingText(g.coast.heading)+'   ·   Zone '+(region.id+1)+' of 10';
 $('#bayDialog').classList.toggle('zones',allCoasts);
 $('#toSeas span').textContent=allCoasts?'Local map':'10 zones';
 $('#mapTabs').hidden=allCoasts;
 $('#bayLinks').hidden=!allCoasts;
 bayPaper.setAttribute('aria-label',allCoasts?'Choose a zone for fast travel':'Choose an activity or set a waypoint');
 $('#localLedger').hidden=view!=='log'&&view!=='markers';$('#mapLayers').hidden=view!=='layers';
 $('#seaLedger').hidden=!allCoasts;$('#logDetail').hidden=!detail;
 for(const [id,on] of [['toMarkers',inMarkers&&markerTab==='near'],['toSaved',inMarkers&&markerTab==='saved'],['toLog',localPanel==='log'],['toLayers',localPanel==='layers']])
  $('#'+id).setAttribute('aria-pressed',String(on));
 if(!detail)g.bay.choice=null;
 if(view==='log')renderLedger();
 if(view==='markers')drawMarkerList();
 if(view==='layers')renderLayers();
 if(view==='seas')seaList();
 if(detail)$('#logDetail').scrollTop=0;
 paintBay();
}
$('#toLog').onclick=()=>showPanel('log');
$('#backList').onclick=()=>showPanel(localPanel);
$('#toLayers').onclick=()=>showPanel('layers');
$('#toSeas').onclick=()=>showPanel(allCoasts?localPanel:'seas');
$('#sights').onclick=()=>{const el=$('#ledgerState');el.value=!inMarkers&&el.value==='sights'?'all':'sights';logY=0;showPanel('log')};
$('#placesIndex').onclick=()=>{const el=$('#ledgerState');el.value=el.value==='addresses'?'all':'addresses';logY=0;showPanel('log')};
$('#ledgerState').onchange=()=>{logY=0;renderLedger()};
$('#logSort').onclick=()=>{
 logOrder=logOrder==='near'?'name':'near';
 $('#logSort').textContent=logOrder==='near'?'Nearest':'A – Z';
 logY=0;renderLedger();
};
for(const id of ['bare','normal','everything'])$('#'+id).onclick=()=>{
 layers=id==='normal'?defaultLayers():{bySite:{},names:false};
 if(id==='everything')for(const [k] of layerTypes)layers[k]=true;
 renderLayers();saveLayers();
};
$('#edgeKey').onclick=()=>{
 const e=g.coast,d=seaExtent;
 const dx=e.x-d.x,ds=e.s-d.s;
 const x=clamp(dx,-d.halfWidth+rimRadius,d.halfWidth-rimRadius),s=clamp(ds,-d.halfLength+rimRadius,d.halfLength-rimRadius);
 const side=d.halfWidth-abs(dx)<d.halfLength-abs(ds);
 chooseBaySite(waypoint(d.x+(side?(dx<0?-1:1)*(d.halfWidth+14):x),d.s+(side?s:(ds<0?-1:1)*(d.halfLength+14))));
};
