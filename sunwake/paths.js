// A fork records the state just BEFORE either route. Replaying a saved
// choice changes the journey checkpoint, never the earned stamp collection.
const pathDialog=$('#paths'),pathSelect=$('#pathSelect');
let visitHistory=[],openPaths=null;
function snapshot(id,part){
 const {x,alt,score,stars,dust,perfect,owl,turtle,coat,road,route,savedPearl,migration}=g;
 return {id,part,x,alt,score,stars,dust,perfect,owl,turtle,coat,road,route,savedPearl,migration};
}
const historyName=migration=>migration?'sunwake-flock-paths-v1':'sunwake-paths-v1';
function pathHistory(migration=g.migration,visit=g.replay){
 if(visit)return visitHistory;
 try{
  const data=JSON.parse(localStorage.getItem(historyName(migration)));
  if(Array.isArray(data))return data.filter(x=>x&&chapters[x.id]&&(chapters[x.id].branch||x.id==='harbor')&&Number.isFinite(x.save?.road));
 }catch{}
 return [];
}
function backOption(){
 return pathHistory().length?[['↶ Choices',()=>showPaths()]]:[];
}
function pathInfo(record){
 const l=chapters[record.id],q=chapters[l.branch],next=chapters[l.next];
 if(l.id==='harbor')return [
  ['pip','Stay with Pip','Ride a gentle current to the bay.'],
  ['seal','Rescue Pearl','Tow her free along the blue trail.']
 ];
 if(l.id===azure.ids[1])return [
  ['pip','Quiet coast','Fly beside the flock. Meet Kiri at the falls.'],
  ['kiri','Join the V','Hold formation with Kiri until the falls.']
 ];
 return [[next.hero,'Stay on course',next.name],[q.hero,'Help '+crew[q.hero][0],q.name]];
}
function offerPaths(){
 tip();
 const record={id:g.id,save:snapshot(g.id,g.part)};
 showPaths(record);
}
function showPaths(fresh=null,fromAtlas=false){
 const visit=!fromAtlas&&!!g.replay,migration=!fromAtlas&&!!g.migration;
 let records=pathHistory(migration,visit);
 if(fromAtlas)records=records.concat(pathHistory(true,false));
 if(!fresh&&!records.length)return;
 const dialog=pathDialog;
 openPaths={fresh,records,visit};
 paused=true;controls.reset();cancelAnimationFrame(frame);volume(false);
 $('#pathsTitle').textContent=fresh?'Which way?':'Return to a choice';
 $('#pathsNote').textContent=fresh?'Take your time. Revisit this fork in Pause → Choices.':
  (visit?'Choose a route to replay this visit. Your journey stays saved.':'Picking a route resumes at this fork. You keep your stamps.');
 $('#pathsCancel').textContent=fresh?'Home':'Cancel';
 pathSelect.hidden=!!fresh;
 pathSelect.replaceChildren();
 if(!fresh)for(let i=records.length-1;i>=0;i--){
  const entry=records[i],l=chapters[entry.id];
  pathSelect.add(new Option((entry.save.migration?'Act II · ':'')+l.name+'  →  '+pathInfo(entry)[Number(entry.side)][1],i));
 }
 pathSelect.onchange=paintPaths;paintPaths();
 if(!dialog.open)dialog.showModal();
 dialog.focus();
}
function paintPaths(){
 const {records,fresh}=openPaths;
 const entry=fresh||records[+pathSelect.value],pair=pathInfo(entry);
 $('#pathsRegion').textContent=books[chapters[entry.id].b].name;
 for(let j of [0,1]){
  const el=$(j?'#pathB':'#pathA'),[who,name,desc]=pair[j];
  el.querySelector('strong').textContent=name;
  el.querySelector('span').textContent=desc;
  el.querySelector('small').textContent=!fresh&&entry.side===!!j?'Last choice':j?'Detour':'Main flight';
  picture(el.querySelector('canvas'),()=>{
   glow(144,78,90,j?'#92ffe866':'#ffdc8166');
   for(let k=0;k<9;k++)star(144+cos(k*7)*113,74+sin(k*7)*52,4+k%4,'#fff6bd');
   animal(who,who==='pip'?130:144,82,who==='pip'?53:58,1.47,.51,.042);
   if(j)littleHeart(214,41,15);
  });
 }
}
function takePath(side){
 if(!openPaths)return;
 const {fresh,records,visit}=openPaths,entry=fresh||records[+pathSelect.value];
 const l=chapters[entry.id],early=entry.id==='harbor',save=entry.save;
 entry.side=side;
 const history=pathHistory(save.migration,visit).filter(e=>e.id!==entry.id);
 history.push(entry);
 if(visit)visitHistory=history;
 else try{localStorage.setItem(historyName(save.migration),JSON.stringify(history))}catch{}
 if(!early)stamp(l);
 const id=early?'harbor':side?l.branch:l.next;
 const state={...save,id,part:early?5:0,visitTrail:visit};
 if(early)state.route=side?'reef':'bay';
 openPaths=null;pathDialog.close();start(state,visit);phrase(side?4:1);
}
function leavePaths(){
 const fresh=openPaths?.fresh;openPaths=null;pathDialog.close();
 if(fresh)home();
}
$('#pathA').onclick=()=>takePath(false);$('#pathB').onclick=()=>takePath(true);
$('#pathsCancel').onclick=leavePaths;
pathDialog.oncancel=e=>{e.preventDefault();leavePaths()};
pathDialog.addEventListener('keydown',e=>{
 if(e.target===pathSelect)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();$(e.key==='ArrowLeft'?'#pathA':'#pathB').focus();
 }
});
$('#atlasPaths').onclick=()=>showPaths(null,true);
