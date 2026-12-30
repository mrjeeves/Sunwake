// Chart axes are east (+x) and north (+s). Headings increase clockwise.
// The chart turns under the dial and the lettering stays upright.
const compassNames=['N','NE','E','SE','S','SW','W','NW'];
function cardinal(a){return compassNames[(round(a*4/PI)%8+8)%8]}
function headingText(a){
 const degrees=(round(a*180/PI)%360+360)%360;
 return cardinal(a)+' '+String(degrees).padStart(3,'0')+'°';
}
function courseTo(p,e=g.coast){
 const x=p.x-e.x,s=p.s-e.s,bearing=atan2(x,s);
 const distance=metres(hypot(x,s)),delta=bearing-e.heading;
 return {distance,bearing,dir:atan2(sin(delta),cos(delta)),name:distance<2?'Here':cardinal(bearing)};
}
const locationName=$('#localName'),headingDisplay=$('#headingReadout');
// The clock and the sky share 360 degrees with noon at zero.
// Artificial gloom near a quest must not change the hour.
const skyClock=$('#skyClock'),skyTime=$('#skyTime'),skyDial=$('#skyDial'),skyRange=$('#skyRange');
const skyHold=$('#skyHold');
let skyMinute=-1,shownHeld=false,shownGuest=false,dialBay,dialRole,skyPending=false;
function clockStamp(minute){
 const hour=floor(minute/60);
 return (hour%12||12)+':'+String(minute%60).padStart(2,'0')+(hour<12?' AM':' PM');
}
function clockRole(){
 const room=roomFlight.drop?.current;
 return room?(room.host===room.me?'host':'guest'):roomFlight.active?'guest':'solo';
}
function clockControls(){
 const guest=dialRole==='guest';
 $('#skySwitch').hidden=$('#skyTools').hidden=guest;
 $('#skyNote').hidden=!guest;
 if(guest)$('#skyNote').textContent=g.bay.skyHeld?'The host is holding time at this hour.':'Only the host can change the time.';
 $('#skyVista span').textContent=dialRole==='host'?'Time for everyone':'Time of day';
}
const daylightMinute=phase=>(floor(phase*4+1e-8)+720)%1440;
function tellTime(phase){
 const minute=daylightMinute(phase);
 const held=!!g.bay?.skyHeld,role=clockRole(),guest=role==='guest';
 if(guest!==shownGuest){
  shownGuest=guest;
  $('#skyHint').textContent=guest?'Host controls daylight':'Click to set daylight...';
 }
 if(!skyDial.hidden){
  if(dialBay!==g.bay||paused||mode!=='fly'||role!==dialRole)closeDial();
  else{
   if(minute!==skyMinute)showSkyMinute(minute);
   if(guest&&held!==shownHeld)clockControls();
  }
 }
 if(minute===skyMinute&&held===shownHeld)return;
 skyMinute=minute;shownHeld=held;
 skyClock.toggleAttribute('data-held',held);
 const hour=floor(minute/60);
 const light=hour<4||hour>=20?'night':hour<6||hour>=18?'twilight':'day';
 const period=light==='twilight'?(hour<6?'Dawn':'Dusk'):light==='day'?'Day':'Night';
 const stamp=clockStamp(minute);
 if(skyClock.dataset.sky!==light)skyClock.dataset.sky=light;
 skyTime.textContent=stamp;
 skyClock.setAttribute('aria-label',period+' · '+stamp+' in game'+(held?' · Time held':''));
}
function showSkyMinute(minute){
 const stamp=clockStamp(minute),sun=minute>=360&&minute<1080;
 const arc=((minute+360)%720)/720;
 if(skyRange.valueAsNumber!==minute)skyRange.value=minute;
 skyRange.setAttribute('aria-valuetext',stamp);
 $('#skyStamp').value=stamp;
 skyDial.dataset.sky=minute<240||minute>=1200?'night':sun?'day':'twilight';
 skyDial.style.setProperty('--orbit',54+25*arc+'%');
 skyDial.style.setProperty('--rise',18+24*sin(PI*arc)+'%');
 for(const button of $('#skyStops').children)button.setAttribute('aria-pressed',Number(button.value)===minute);
}
function closeDial(focus=false){
 saveSky();
 skyDial.hidden=true;dialBay=null;
 skyClock.setAttribute('aria-expanded','false');
 if(focus)skyClock.focus({preventScroll:true});
}
function canSetSky(){
 // A host may have handed off the room while the slider was open.
 return !skyDial.hidden&&dialBay===g.bay&&mode==='fly'&&!paused&&dialRole!=='guest'&&clockRole()===dialRole;
}
function saveSky(){
 if(!skyPending)return;
 skyPending=false;
 if(!canSetSky())return;
 storeBay();
 roomFlight.drop?.publishTime();
}
function chooseSky(minute,dragging=false){
 if(!canSetSky())return closeDial();
 // Changing Hold alone preserves even the fraction of a minute.
 if(minute===undefined)g.bay.skyHeld=skyHold.checked;
 else{
  g.bay.phase=((minute+720)%1440)/4;
  g.N=skyDarkness(g.bay,g.coast);
 }
 tellTime(g.bay.phase);
 // Render every input, but save and broadcast once per completed gesture.
 skyPending=true;
 if(!dragging)saveSky();
}
skyRange.oninput=()=>chooseSky(skyRange.valueAsNumber,true);
skyRange.onchange=saveSky;
skyHold.onchange=()=>chooseSky();
for(const button of $('#skyStops').children)button.onclick=()=>chooseSky(Number(button.value));
$('#skyClose').onclick=e=>closeDial(!e.detail);
skyClock.onpointerenter=e=>{
 if(e.pointerType==='mouse'&&skyDial.hidden)skyClock.setAttribute('data-show','hover');
};
skyClock.onpointerleave=()=>skyClock.removeAttribute('data-show');
skyClock.onclick=e=>{
 if(!skyDial.hidden)return closeDial();
 if(!g.bay||paused||mode!=='fly')return;
 if(e.detail)skyClock.blur();
 skyClock.removeAttribute('data-show');
 tellTime(g.bay.phase);
 dialBay=g.bay;dialRole=clockRole();
 skyHold.checked=g.bay.skyHeld;
 clockControls();
 showSkyMinute(skyMinute);
 skyDial.hidden=false;skyClock.setAttribute('aria-expanded','true');
 if(!e.detail)(dialRole==='guest'?$('#skyClose'):skyRange).focus({preventScroll:true});
};
for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
 if(!skyDial.hidden&&!skyDial.contains(e.target)&&!skyClock.contains(e.target))closeDial();
},true);
document.addEventListener('keydown',e=>{
 if(skyDial.hidden)return;
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeDial(true)}
 else if(skyDial.contains(e.target))e.stopPropagation();
},true);
function drawCompassRose(e,r){
 circle(0,0,57,null,'#10213fef',11);
 for(let i=0;i<32;i++){
  if(i%8===0)continue;
  const a=i*TAU/32-e.heading;
  line(56*cos(a),56*sin(a),61*cos(a),61*sin(a),i%4?'#b6d5e477':'#fff5d0',i%4?.89:1.7);
 }
 c.textAlign='center';c.textBaseline='middle';
 const size=clamp(14*64/r,13,18);
 c.font='900 '+size+'px system-ui';c.lineJoin='round';
 for(let i=0;i<4;i++){
  const a=i*PI/2-e.heading,x=54*sin(a),y=-54*cos(a);
  const north=i===0;
  circle(x,y,size*.693,north?'#ffce76':'#15223f',north?'#fff3c4':'#85a9c3',1.1);
  c.fillStyle=north?'#35214b':'#fffbe9';
  c.fillText('NESW'[i],x,y+.3);
 }
 if(!g.bay)return;
 tellTime(g.bay.phase);
 const head=headingText(e.heading);
 const name=g.bay.outside?'Wilds · '+region.short:region.short;
 if(headingDisplay.textContent!==head)headingDisplay.textContent=head;
 if(locationName.textContent!==name)locationName.textContent=name;
}

// Persist compact destination references in the existing per-zone save.
// A quest resolves to the next live objective each time it is selected.
let markerTab='near',inMarkers=false,markerScroll=0;
const searchBox=$('#mapSearch'),aheadButton=$('#aheadOnly');
let aheadOnly=false,markerLimit=8,fullNearby=false;
function markerRef(a){
 if(a.kind!=='waypoint')return {id:a.id};
 const p=a.points[0];return {x:p.x,s:p.s,y:p.y,name:a.name};
}
const markerKey=p=>p.id||('xy/'+round(p.x*10)+'/'+round(p.s*10));
const sameMarker=(a,b)=>a&&b&&markerKey(markerRef(a))===markerKey(markerRef(b));
function zoneMarker(id){
 if(!Number.isInteger(id)||id===region.id||!seas[id])return null;
 const r=seas[id];
 return {id:'sea/'+id,zone:id,who:r.who,name:r.name,label:'World map',points:[localPosition(origins[id])]};
}
function resolveMarker(v,p){
 if(typeof p.id==='string'&&p.id.startsWith('sea/'))return zoneMarker(Number(p.id.slice(4)));
 if(p.id)return Object.hasOwn(v.byId,p.id)?v.byId[p.id]:null;
 if(!Number.isFinite(p.x)||!Number.isFinite(p.s))return null;
 const a=waypoint(p.x,p.s);
 if(typeof p.name==='string')a.name=streetDirectory(region).aliases.get(p.name)||p.name;
 if(Number.isFinite(p.y))a.points[0].y=p.y;
 return a;
}
function beaconLead(v){
 const available=v.sites.filter(a=>a!==v.byId.home&&!questDone(v,a));
 const distance=a=>courseTo(bayPoint(v,a)).distance;
 return available.sort((a,b)=>distance(a)-distance(b))[0]||v.byId.home;
}
function restoreMarkers(v){
 for(const key of ['messages','savedPlaces']){
  const list=v.log[key];
  v.log[key]=Array.isArray(list)?list.filter(m=>m&&resolveMarker(v,m)):[];
 }
}
function rememberCall(v,who,text,a){
 if(!v.log.messages)return;
 const ref=markerRef(a),key=markerKey(ref);
 const list=v.log.messages;
 if(list[0]?.text===text&&key===markerKey(list[0]))return;
 const idx=list.findIndex(m=>m.text===text&&markerKey(m)===key);
 if(idx>=0)list.splice(idx,1);
 if(a.zone!=null){
  // Leaving the same coast at a different distance updates the existing call.
  const previous=list.findIndex(m=>m.id===a.id);
  if(previous>=0)list.splice(previous,1);
 }
 list.unshift({...ref,who,text});
 // Keep a bounded journal even if a time trial is replayed many times.
 if(list.length>36)list.length=36;

 storeBay();
}
function savedIndex(v,a){
 const key=markerKey(markerRef(a));
 return v.log.savedPlaces.findIndex(p=>markerKey(p)===key);
}
function updateSaveButton(v,a){
 const saved=savedIndex(v,a)>=0,b=$('#keepMarker');
 b.setAttribute('aria-pressed',String(saved));
 b.title=saved?'Remove saved marker':'Save marker';
 b.setAttribute('aria-label',b.title);b.textContent=saved?'★':'☆';
}
$('#keepMarker').onclick=()=>{
 const v=g.bay,a=v.choice,k=savedIndex(v,a);
 if(k<0)v.log.savedPlaces.unshift(markerRef(a));
 else v.log.savedPlaces.splice(k,1);
 updateSaveButton(v,a);storeBay();
};
function markerHeight(a,p,e){
 const delta=metres(p.y-e.y);
 return a.kind==='waypoint'?'':abs(delta)<2?'  ·  Level':'  ·  '+(delta>0?'↑ ':'↓ ')+abs(delta)+' m';
}
function markerDetails(a,message){
 const v=g.bay,p=bayPoint(v,a),c=courseTo(p);
 const track=sameMarker(localGuide(v),a);
 $('#markerRange').textContent=(c.distance<2?'Here':headingText(c.bearing)+'   ·   '+c.distance+' m')+
  markerHeight(a,p,g.coast);
 $('#backList').textContent=inMarkers?'‹ Markers':'‹ Ledger';
 const current=siteHint(v,a);
 if(message&&message!==current&&$('#ledgerState').value!=='mail')$('#bayStory').textContent=message+'\n'+current;
 updateSaveButton(v,a);
 $('#markSite').textContent=track?(autoQuest&&sameMarker(questTarget(v),a)?'View quest':'Stop tracking'):'Track';
 const locked=a===v.byId.home&&!bayReady(v);
 $('#flyHere').hidden=locked;
 if(parcelRoute(v)?.to===a||v.log.found[a.id]===1&&['relay','mail'].includes(a.kind))$('#flyHere').textContent='Fly to drop-off';
 else if(!locked&&a.kind!=='vista'&&a.kind!=='waypoint')$('#flyHere').textContent='Fly to start';
 if(locked)$('#markSite').textContent=track?'Stop tracking':'Track goal';
}
// Old calls belong in the flight menu. A destination can still be
// opened from a message, without reading it again on the map.
function flightMessages(){
 const v=g.bay;
 show(region.name,'Messages','<div id="callHistory" class="mapScroll"></div>','Keep flying',resume,[['Menu',questMenu]]);
 const list=$('#callHistory');
 for(const entry of v.log.messages){
  const a=resolveMarker(v,entry);
  if(a)mapRow(list,a.id,a.name,entry.text,entry.who||a.who,()=>{
   panel.close();
   if(a.zone!=null){openWinds();selectSea(a.zone)}
   else{openBayMap('markers');chooseBaySite(a)}
  });
 }
 if(!list.childElementCount)list.textContent='Notes from this zone will appear here.';
}
const relativeNames=['Ahead','Ahead right','Right','Behind right','Behind','Behind left','Left','Ahead left'];
const relativeName=c=>c.distance<2?'Here':relativeNames[(round(c.dir*4/PI)+8)%8];
const shortRange=d=>d<1000?d+' m':(d/1000).toFixed(1)+' km';
const normalText=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function resetSearch(){
 searchBox.value='';aheadOnly=false;markerLimit=8;fullNearby=false;markerScroll=0;
}
function drawMarkerList(mail=false){
 const v=g.bay,list=$('#logList'),saved=markerTab==='saved'&&!mail;
 const query=mail?'':normalText(searchBox.value),terms=query.split(' ');
 list.replaceChildren();$('#logFilter').hidden=!mail;$('#markerFilters').hidden=mail;
 $('#clearMapSearch').hidden=!searchBox.value;
 searchBox.placeholder=saved?'Search saved places':innerWidth<710?'Search the map':'Search places, people, quests';
 aheadButton.setAttribute('aria-pressed',String(aheadOnly));
 const rows=[],seen=new Set();
 function add(a,caption='',badge='',who=a?.who){
  if(!a)return;
  const key=markerKey(markerRef(a));
  if(!mail&&seen.has(key))return;
  seen.add(key);
  const zone=a.zone!=null,shop=a.shop;
  const type=zone?'Zone':a.kind==='waypoint'?'Pin':a.way==='station'?'Station':a.kind==='vista'?a.label:missionLabel(v,a);
  const focus=zone?false:visitTarget(v,a);
  const person=shop?.keeper||(focus||reporter(v,a)?giverName(v,a):who!=='star'?crew[who]?.[0]:'');
  const tabName=shop&&shop.area>=0?region.towns[shop.area].name:'';
  const category=shop?'shop '+trades[shop.trade]:a.folio!=null?'wonder postcard':a.layer||'quest';
  const title=normalText(a.name);
  const haystack=normalText([title,person,type,category,tabName,a.label,caption,shop&&shop.area<0?'Suncrown':''].join(' '));
  if(query&&!terms.every(term=>haystack.includes(term)))return;
  const course=courseTo(zone?a.points[0]:bayPoint(v,a));
  if(!mail&&aheadOnly&&abs(course.dir)>PI/3&&course.distance>=2)return;
  const rank=title===query?0:title.startsWith(query)?1:title.includes(query)?2:3;
  const summary=caption||[person,tabName||type].filter(Boolean).join(' · ');
  rows.push({a,course,rank,summary,badge,who});
 }
 if(mail)listPost(v,add);
 else if(saved){
  for(const entry of v.log.savedPlaces)add(resolveMarker(v,entry));
 }else{
  for(const a of v.places)add(a);
  for(const a of v.stores)add(a.site);
  for(const entry of v.log.savedPlaces)add(resolveMarker(v,entry));
  if(v.pin)add(v.pin);
  if(query)for(const r of seas)if(r.id!==region.id){
   add(zoneMarker(r.id));
   const wood=woodWalks[r.id];
   if(wood){
    const p=localPosition(surveyPosition(wood,r.id));
    add({id:'woodwalk-'+r.id,name:wood.name,label:'Forest',zone:r.id,wood,points:[p],who:r.who},
        'Visit now · '+r.short);
   }
  }
 }
 if(!mail)rows.sort((a,b)=>a.rank-b.rank||a.course.distance-b.course.distance||a.a.name.localeCompare(b.a.name));
 const mixKinds=!mail&&!saved&&!query&&!fullNearby;
 if(mixKinds){
  // Keep one example of each activity on the first page so a market
  // doesn't hide every station, quest and landmark around it.
  const kinds=new Set(),other=[];
  const first=rows.filter(row=>{
   const a=row.a,kind=a.way||a.layer||missionKind(v,a);
   if(kinds.has(kind)){other.push(row);return false}
   kinds.add(kind);return true;
  });
  rows.splice(0,rows.length,...first,...other);
 }
 const limit=mail?rows.length:markerLimit;
 for(const {a,course,summary,badge,who} of rows.slice(0,limit)){
  const title=badge?badge+' · '+a.name:a.name;
  const arrow=document.createElement('span');
  arrow.className='relativeArrow';arrow.setAttribute('aria-hidden','true');
  arrow.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 21 21 12 17 3 21Z"/></svg>';
  const needle=arrow.firstChild;
  const row=mapRow(list,a.id,title,summary,who,()=>{
   if(mail)logY=list.scrollTop;else markerScroll=list.scrollTop;
   if(a.zone!=null&&a.wood){
    bayStart(true,a.zone);
    enterWood(g.bay.byId.woodwalk);
    return;
   }
   if(a.zone!=null){openWinds();selectSea(a.zone);return}
   chooseBaySite(a);
  },false,arrow);
  const open=row.querySelector('button');
  row.classList.add('callRow');
  row.classList.toggle('pinned',sameMarker(v.pin,a));
  const bearing=document.createElement('em'),dist=document.createElement('i');
  const range=document.createTextNode('');
  bearing.className='bearing';bearing.append(range,dist);open.append(bearing);
  // Keep the list under the pointer stable as the pilot flies past.
  // Only the bearing, arrow and range need to move.
  row.updateBearing=(c=courseTo(a.zone!=null?a.points[0]:bayPoint(v,a)))=>{
   const relative=relativeName(c),near=c.distance<2;
   if(near&&needle.parentNode)arrow.replaceChildren('•');
   if(!near&&!needle.parentNode)arrow.replaceChildren(needle);
   if(!near)needle.style.transform='rotate('+c.dir+'rad)';
   const label=shortRange(c.distance),text=relative+(near?'':' · '+c.name);
   if(range.data===label&&dist.textContent===text)return;
   range.data=label;dist.textContent=text;
   open.setAttribute('aria-label',[title,summary,relative,c.name,label].filter(Boolean).join(', '));
  };
  row.updateBearing(course);
 }
 if(rows.length>limit){
  const more=document.createElement('button');more.className='morePlaces';
  more.textContent=mixKinds?'See all by distance':'Show more';
  more.onclick=()=>{markerScroll=mixKinds?0:list.scrollTop;fullNearby=true;markerLimit+=12;drawMarkerList()};
  list.append(more);
 }
 if(!rows.length){
  const hint=document.createElement('p');
  hint.textContent=aheadOnly&&!mail?'Nothing ahead. Turn off Ahead to look all around.':query?'No matches. Try a name or a place like “bakery”.':saved?'Open a destination and tap ☆ to save it here.':'No nearby destinations.';
  list.append(hint);
 }
 list.scrollTop=mail?logY:markerScroll;
}
function refreshSearch(){fullNearby=false;markerLimit=8;markerScroll=0;drawMarkerList()}
// Keep the search field and first results above a phone keyboard.
function fitSearch(){
 const viewport=window.visualViewport;
 if(!viewport)return;
 // A tap blurs the input before the result receives its click.
 // Keep its hitbox stationary until the keyboard actually retracts.
 const open=bayDialog.open&&!$('#markerFilters').hidden&&innerHeight-viewport.height>100&&
  (document.activeElement===searchBox||bayDialog.classList.contains('typing'));
 bayDialog.classList.toggle('typing',open);
 if(open){
  bayDialog.style.setProperty('--visible-height',viewport.height+'px');
  bayDialog.style.setProperty('--visible-top',viewport.offsetTop+'px');
 }
}
window.visualViewport?.addEventListener('resize',fitSearch);
window.visualViewport?.addEventListener('scroll',fitSearch);
searchBox.onfocus=fitSearch;
searchBox.oninput=refreshSearch;
searchBox.onkeydown=e=>{
 if(e.key==='Escape'){e.preventDefault();searchBox.value='';refreshSearch();searchBox.blur()}
 if(e.key==='Enter'&&!e.isComposing){e.preventDefault();searchBox.blur();$('#logList .openRow')?.click()}
};
$('#clearMapSearch').onclick=()=>{searchBox.value='';refreshSearch()};
aheadButton.onclick=()=>{aheadOnly=!aheadOnly;refreshSearch()};
for(const btn of document.querySelectorAll('#mapTabs [data-filter]'))btn.onclick=()=>{
 resetSearch();markerTab=btn.dataset.filter;showPanel('markers');
};
// The compass retains its own scale when returning from the paper map.
const compassSteps=[.84,.42,.21,.105,.0625];
let compassStep=clamp(read('radarStep')|0,0,compassSteps.length-1);
const radarSizes=[.8,1,1.2,1.45,1.7];
let radarSize=read('radarSize',1)|0;
function sizeCompass(delta){
 radarSize=clamp(radarSize+delta,0,radarSizes.length-1);
 if(delta)save('radarSize',radarSize);
 document.documentElement.style.setProperty('--radar-scale',radarSizes[radarSize]);
 $('#miniOut').disabled=radarSize===0;
 $('#miniIn').disabled=radarSize===radarSizes.length-1;
 $('#miniZoom').setAttribute('aria-label','Minimap size · '+Math.round(100*radarSizes[radarSize])+'%');
}
$('#miniOut').onclick=()=>sizeCompass(-1);
$('#miniIn').onclick=()=>sizeCompass(1);
sizeCompass(0);
$('#chart').onwheel=e=>{
 if(!g.bay||paused)return;
 e.preventDefault();
 compassStep=clamp(compassStep+Math.sign(e.deltaY),0,compassSteps.length-1);
 save('radarStep',compassStep);
};
let headlightOn=!!read('headlight');
const headlightButton=$('#headlight');
function showHeadlight(){
 headlightButton.setAttribute('aria-pressed',headlightOn);
 headlightButton.title=headlightOn?'Turn headlight off':'Turn headlight on';
}
headlightButton.onclick=()=>{
 headlightOn=!headlightOn;
 save('headlight',+headlightOn);
 showHeadlight();
};
// A second thumb can switch the lamp while the first stays on a stick.
headlightButton.addEventListener('pointerup',e=>{
 if(e.pointerType==='touch'&&!e.isPrimary&&headlightButton.contains(document.elementFromPoint(e.clientX,e.clientY)))headlightButton.click();
});
showHeadlight();
$('#chart').addEventListener('touchend',event=>{
 if(paused||!g.bay||mode!=='fly')return;
 const {clientX:x,clientY:y}=event.changedTouches[0],b=$('#chart').getBoundingClientRect();
 if(x<b.left||x>b.right||y<b.top||y>b.bottom)return;
 event.preventDefault();$('#chart').click();
},{passive:false});
