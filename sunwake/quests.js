// The same encounters can be flown in order or stumbled across. Only the
// selected step in each story is bookmarked. All ticks come from the world.
const coastTales=[
 ['Pip’s way home','pip moon spray squall kites bells home'],
 ['Fern’s missing key','host arch mill spray squall star sky home'],
 ['The silent choir','host star spray arch sky squall mill home'],
 ['Light for the ferries','host spray squall arch mill sky star home'],
 ['Clover’s last letter','host mill sky spray arch squall star home'],
 ['An answer for Echo','host arch star spray mill squall sky home'],
 ['Wake the queen','host sky mill spray squall arch star home'],
 ['Fig’s missing hours','host star sky mill arch spray squall home'],
 ['A river to the sea','host spray arch squall mill star sky home'],
 ['Kiri’s first flight','host squall spray star arch mill sky home']
];
// Give the flight between encounters a reason. Each line belongs to the
// local journey, while counts, weather protection and hits stay in the world.
const coastHints=[
 {moon:'Moss heard Mama! Skim the water under three shells.',
  spray:'Rain ahead. Catch three amber drops to seal your wings.',
  squall:'Pip can’t hear her. Spin three pinwheels to hush the wind.',
  kites:'Catch three feathers so Oona can scout the cove.',
  bells:'Play the three bells from low to high. Mama knows this tune.'},
 {arch:'Search beneath the bridges for the key’s glint.',
  mill:'Race through five hoops to sound the alarm.',
  spray:'Catch three amber drops before searching the wet cedars.',
  squall:'Spin the pinwheels so Fern can hear the missing birds.',
  star:'Gather the stars to light up the treetops.',
  sky:'Fly beside a gull or ray. Kiri knows the aviary.'},
 {star:'Catch four stars to light the choir’s stage.',
  spray:'Collect three amber drops against the freezing spray.',
  arch:'Fly under every bridge. How far does the echo go?',
  sky:'Fly beside a gull or ray and bring the singers together.',
  squall:'Spin three pinwheels. The choir needs quiet.',
  mill:'Hit five hoops to give Pearl her opening notes.'},
 {spray:'Collect three amber drops for the misty crossing.',
  squall:'Spin three pinwheels to calm the ferry route.',
  arch:'Fly under every bridge to trace the boats’ path.',
  mill:'Ring the five hoops to call the ferries.',
  sky:'Follow a gull or skim above a manta to scout the dark water.',
  star:'Bring four high stars down for Luma’s lanterns.'},
 {mill:'Ring five hoops to wake the post crew.',
  sky:'Follow a gull or skim above a manta. Has Kiri seen the letter?',
  spray:'Catch three amber drops to keep the ink dry.',
  arch:'Check for the red envelope under each bridge.',
  squall:'Spin three pinwheels to settle the runaway mail.',
  star:'Collect four stars to read the address in the dark.'},
 {arch:'Fly beneath every bridge to listen for Echo’s family.',
  star:'Catch four stars to light the way into the caves.',
  spray:'Seal your wings with three drops before the dripping caves.',
  mill:'Ring all five hoops. Listen for little voices.',
  squall:'Hush the wind at three pinwheels so Echo can call.',
  sky:'Fly beside a gull or ray to find the way back together.'},
 {sky:'Follow a gull or skim above a manta and look for signs of spring.',
  mill:'Ring the five hoops to wake Bee’s neighbours.',
  spray:'Catch three amber drops for a flight through the rain.',
  squall:'Spin three pinwheels to settle the pollen.',
  arch:'Glide under every bridge in search of the first flowers.',
  star:'Gather four stars for the queen’s bedside.'},
 {star:'Gather four stars for Fig’s clock face.',
  sky:'Match a gull or ray to measure a passing second.',
  mill:'Give the clock a rhythm. Ring five hoops.',
  arch:'Pass under the bridges to trace the pendulum’s swing.',
  spray:'Catch three amber drops to keep the clockwork dry.',
  squall:'Spin three pinwheels to wind the clock.'},
 {spray:'Catch three amber drops for Brook’s trip downstream.',
  arch:'Follow the water under every bridge.',
  squall:'Turn three pinwheels to quiet the river wind.',
  mill:'Ring five hoops to alert the sluice keeper.',
  star:'Gather four stars to guide the pearl to sea.',
  sky:'Follow a gull or skim above a manta to scout the river mouth.'},
 {squall:'Spin three pinwheels to steady Kiri’s takeoff.',
  spray:'Collect three amber drops before the high clouds.',
  star:'Gather four stars to mark the top of the climb.',
  arch:'Test the low route under each bridge.',
  mill:'Try the race pace. Pass through five hoops.',
  sky:'Fly beside a gull or ray to join Kiri’s team.'}
];
// This is a player preference, shared by every zone. Older journals used
// a null quest both for free flight and for clearing a marker.
let autoQuest=read('autoQuest',1)!==0;
function buildQuests(v){
 const chains=[],[title,order]=coastTales[v.region.id];
 function chain(name,steps){chains.push({name,steps})}
 const sequence=ids=>ids.split(' ').map(id=>v.byId[id]);
 chain(title,sequence(order.replace(' home',' heights horizon home')));
 if(!v.region.id)chain('The outer islands',sequence('post mill arch blossom distant sky star'));
 for(const b of v.region.chapters)chain(books[b].name,v.sites.filter(a=>a.chapter===b));
 // A final postal run links the folded birds and the villages to the
 // railway. Each delivery is one objective, from pickup through handoff.
 chain('Wings of the Express',[
  ...v.sights.filter(a=>a.roost!=null),...v.sights.filter(a=>a.town!=null),v.byId.express
 ]);
 v.chains=chains;
 arrangeVisits(v);
 v.log.bookmarks??={};
 const saved=v.log.quest;
 const chosen=saved===undefined&&autoQuest?v.pin:v.byId[saved];
 v.quest=v.desks.has(chosen)?chosen:null;
 // Visiting an old zone after opting out must not revive an automatic pick.
 if(!autoQuest&&!v.log.manualQuest)clearTrackedQuest(v);
 resolveQuest(v);
 mountQuestHud(v);
}
function objectiveMet(v,a){
 if(a.town!=null)return !!(v.log.sent&1<<a.town);
 if(a.roost!=null)return foundBird(v,a);
 if(a.id==='express')return !!v.log.ticket;
 return finishedSite(v,a);
}
function questOpen(v,a){
 return !questDone(v,a)&&(a!==v.byId.home||bayReady(v));
}
// The first encounter is a stable key even when a story is renamed.
// Wrap within a story if its selected step was finished out of order.
function currentStep(v,chain,after=v.quest){
 const {steps}=chain;
 const saved=v.byId[v.log.bookmarks[steps[0].id]];
 const start=max(0,steps.indexOf(steps.includes(after)?after:saved));
 for(let i=0;i<steps.length;i++){
  const a=steps[(start+i)%steps.length];
  if(questOpen(v,a))return a;
 }
 return null;
}
function nextQuest(v,after){
 const start=max(0,v.chains.findIndex(c=>c.steps.includes(after)));
 for(let i=0;i<v.chains.length;i++){
  const a=currentStep(v,v.chains[(start+i)%v.chains.length],after);
  if(a)return a;
 }
 return null;
}
// Preserve a player's selection as long as it is playable. A RETURN job
// remains open until the giver signs it, even after the last pickup.
function resolveQuest(v){
 const old=v.quest;
 if(!old||!v.desks.has(old)||!questOpen(v,old)){
  v.quest=autoQuest?nextQuest(v,old||v.byId[v.log.lastQuest]):null;
 }
 if(old&&v.pin===old&&(old!==v.quest||old.town!=null))v.pin=questTarget(v);
 v.log.quest=v.quest?.id??null;
 v.log.manualQuest=!autoQuest&&!!v.quest;
 if(v.quest)v.log.lastQuest=v.quest.id;
}
function clearTrackedQuest(v){
 if(v.quest&&v.pin===questTarget(v)){v.pin=null;v.pilot=null}
 v.quest=null;
}
// Only look beyond this coast once its last quest is signed. Point the
// player to the next unfinished zone without taking over the controls.
function nextPort(v){
 for(let id=toNext(v.region.id);id!==v.region.id;id=toNext(id)){
  const r=waters[id],log=bayJournal(id);
  const total=seaMissionCount(r)+r.hollows.length+r.towns.length+1;
  if(Object.values(log.jobs||{}).filter(job=>job===SIGNED).length<total)return r;
 }
 return null;
}
function chartNextPort(v){
 foldQuests();openWinds();selectSea(v.nextPort.id);
}
// Preserve geographic site names on the map. The journal shows why this
// particular animal needs the flight, even at a familiar type of landmark.
const chapterNames=[
 ['A little lost whale','The moon pond','A coat for the rain','One last sneeze','Oona’s lost rudder','Mama’s fourth note'],
 ['The loose ribbon','A glint under the bridges','The aviary alarm','Rain in the cedars','Two short whistles','The brass gleam','A berry for Fern'],
 ['The shy soloist','Lights for the back row','Cold spray','Carry the chorus','The missing basses','A moment of quiet','Keep time for Pearl'],
 ['The runaway wick','Into the marsh','A calm crossing','The children’s route','The supper bell','Scout the channel','Four lights for home'],
 ['A child’s invitation','Wake the night post','A flash of red','Save the ink','The lost envelope','The flying stamps','Read it by starlight'],
 ['A familiar giggle','Listen under the bridges','The listening wall','Into the drip caves','One extra echo','The gaps in the wind','The way back out'],
 ['The cold blanket','The first green shoot','Wake the neighbours','Spring showers','A sneeze of pollen','Buds under the bridges','Four bedside stars'],
 ['The missing minute','The face of the clock','The wingbeat','Give it a pulse','The pendulum','Keep the gears dry','Wind the hours'],
 ['A pearl in the current','Downstream','Trace the water','Still the ripples','Signal the gatekeeper','A path for the pearl','The shifting sandbar'],
 ['A lucky feather','A gentle takeoff','Above the rain','Mark the climb','The low route','A pace for small wings','The littlest flier']
];
function questName(v,a){
 if(a.id==='pip'&&!phaseOf(v,a))return 'Mum’s first errand';
 const chapter=v.chains?.[0]?.steps.indexOf(a);
 const title=chapterNames[v.region.id][chapter];
 if(title)return title;
 if(a.town!=null)return parcelRoute(v,a.town).item;
 if(a.id==='express')return 'The golden ticket';
 return a.name;
}
function questTarget(v){
 const a=v.quest;
 if(a&&visitTarget(v,a))return a;
 // There is only one mailbag. Finish a letter already in transit before
 // directing the player to the next village's pickup.
 return a?.town!=null?parcelRoute(v)?.to||a:a;
}
function questHint(v,a){
 const prompt=visitHint(v,a);
 if(prompt)return prompt;
 if(a===v.host)return errandHint(v,a);
 if(a.town!=null){
  const job=parcelRoute(v),route=parcelRoute(v,a.town);
  if(job&&job.from!==a)return 'First, take '+job.item.toLowerCase()+' to '+job.to.name+'.';
  return job?'Take '+job.item.toLowerCase()+' to '+job.to.name+'.':'Collect mail at '+a.name+' for '+route.to.name+'.';
 }
 if(a.id==='express')return 'Fly in one window and out the opposite side. Meet the train at any platform.';
 if(a.kind!=='race'||!v.race){
  const hint=coastHints[v.region.id][a.id];
  if(hint)return hint;
 }
 return siteHint(v,a);
}
function localGuide(v){
 return v.course==null&&(v.pin||(!v.outside&&questTarget(v)));
}
function setQuest(v,a){
 if(!a&&autoQuest)return;
 v.quest=a;
 v.pilot=null;v.course=null;v.pin=questTarget(v);
 if(a?.id!=='express')v.trainView=null;
 storeBay();
}
// Hand-selected map destinations take precedence. A temporary detour to
// a waypoint never discards the current story.
function markQuest(v,a,untrack=false){
 if(!autoQuest&&untrack&&localGuide(v)===questTarget(v))v.quest=null;
 if(a&&v.desks?.has(a)&&questOpen(v,a)&&parcelRoute(v)?.to!==a)v.quest=a;
 v.pin=a;
}
function syncQuest(v){
 const old=v.quest;
 if(!v.chains)return;
 updateJobs(v);
 resolveQuest(v);
 if(old&&questDone(v,old)){
  v.trainView=null;
  v.handoff=!!v.quest||!nextQuest(v,old);
 }
 refreshQuestHud(v);
}

// A small live index in the flight HUD. Its rows keep their identity while
// the world changes so a pickup never steals focus or resets a thumb scroll.
const questHud=$('#questHud'),questCurrent=$('#questCurrent'),questRows=$('#questRows');
function questCard(el){
 el.innerHTML='<canvas width="112" height="112" aria-hidden="true"></canvas><span class="qCopy"><span class="qLine"></span><strong></strong></span><span class="qCount"></span>';
 return {el,face:el.firstChild,line:el.querySelector('.qLine'),name:el.querySelector('strong'),count:el.lastChild};
}
const focusCard=questCard($('#questFocus'));
function mountQuestHud(v){
 foldQuests();
 questRows.replaceChildren();
 for(const chain of v.chains){
  const row=document.createElement('button');
  chain.card=questCard(row);
  const marks=document.createElement('span');
  marks.className='qMarks';marks.setAttribute('aria-hidden','true');
  for(const step of chain.steps)marks.append(document.createElement('i'));
  chain.card.marks=marks;
  row.onclick=()=>{
   if(g.bay!==v||paused)return;
   const a=currentStep(v,chain);
   if(!a)return;
   setQuest(v,a);
   v.handoff=false;
   foldQuests();
   canvas.focus({preventScroll:true});
   baySay(patron(v,a),questHint(v,a),3.4,a);
  };
  questRows.append(row);
 }
 questHud.hidden=false;
 refreshQuestHud(v);
}
function questCount(v,a){
 return a&&(a.kind==='orbit'||a.points.length>1)?progressText(v,a):'';
}
// A partial lap changes between journal saves.
function updateOrbitCount(v,a){
 const progress=progressText(v,a);
 if(v.quest===a&&focusCard.count.textContent!==progress)focusCard.count.textContent=progress;
 if(!questRows.hidden){
  const card=v.chains.find(c=>c.current===a)?.card;
  if(card&&card.count.textContent!==progress)card.count.textContent=progress;
 }
}
function fillQuestCard(v,card,chain,a){
 const onward=!chain&&!a&&v.nextPort;
 const who=a?patron(v,a):onward?onward.who:v.region.who;
 const name=a?questName(v,a):chain?'Complete':onward?'Fly to '+onward.short:v.chains.every(c=>!c.current)?'All quests complete':'Free flight';
 const count=questCount(v,a);
 const line=onward?'Next zone':a&&visitTarget(v,a)?(atGiver(v,g.coast,a)?'Talk to ':returning(v,a)?'Return to ':'Meet ')+giverName(v,a):chain?.name||'Quests';
 if(card.who!==who||card.done!==!a){
  paintFace(card.face,who,!a);card.who=who;card.done=!a;
 }
 if(card.line.textContent!==line){
  card.line.textContent=line;
  if(card.marks)card.line.append(card.marks);
 }
 if(card.marks)chain.steps.forEach((step,i)=>{
  card.marks.children[i].className=step===a?'current':questDone(v,step)?'found':'';
 });
 if(card.name.textContent!==name)card.name.textContent=name;
 if(card.count.textContent!==count)card.count.textContent=count;
}
function refreshQuestHud(v){
 let active=null;
 for(const chain of v.chains){
  const a=chain.current=currentStep(v,chain);
  if(a)v.log.bookmarks[chain.steps[0].id]=a.id;
  if(a&&a===v.quest)active=chain;
  const row=chain.card.el;
  row.disabled=!a;
  row.setAttribute('aria-pressed',!!a&&a===v.quest);
  row.dataset.step=a?.id||'';
  fillQuestCard(v,chain.card,chain,a);
 }
 if(autoQuest&&!v.quest){
  if(v.nextPort===undefined)v.nextPort=nextPort(v);
 }else v.nextPort=undefined;
 const step=v.quest?.id||(v.nextPort?'travel-'+v.nextPort.id:'');
 const changed=questCurrent.dataset.step!==step;
 questCurrent.dataset.step=step;
 if(questRows.hidden)questCurrent.title=v.nextPort?'Open '+v.nextPort.name+' on the world map':'Show questlines (L)';
 fillQuestCard(v,focusCard,active,v.quest);
 if(changed&&!quiet&&questRows.hidden)focusCard.el.animate?.([{opacity:.5,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:190});
}
function foldQuests(){
 questRows.hidden=true;
 questCurrent.setAttribute('aria-expanded','false');
 questCurrent.title='Show questlines (L)';
}
function toggleQuests(){
 if(!g.bay||paused||mode!=='fly')return;
 if(g.bay.nextPort){chartNextPort(g.bay);return}
 if(!questRows.hidden){foldQuests();return}
 refreshQuestHud(g.bay);
 questRows.hidden=false;
 questCurrent.setAttribute('aria-expanded','true');
 questCurrent.title='Collapse questlines (L)';
 const row=questRows.querySelector('[aria-pressed=true]');
 questRows.scrollTop=row?max(0,row.offsetTop-(questRows.clientHeight-row.offsetHeight)/2):0;
}
questCurrent.onclick=toggleQuests;
document.addEventListener('pointerdown',e=>{
 if(!questRows.hidden&&!questHud.contains(e.target))foldQuests();
},true);

function openQuests(revisit=null){
 const v=g.bay;
 storeBay();
 const all=v.chains.flatMap(c=>c.steps),done=all.filter(a=>questDone(v,a)).length;
 const structure=`
  <aside id="questIndex" aria-label="Quest chains"></aside>
  <div id="questPages">
  <section id="questNow" aria-live="polite">
   <canvas width="112" height="112" aria-hidden="true"></canvas>
   <div><div id="questState"></div><div id="questTitle"></div><div id="questHint"></div></div>
   <button id="questRead" hidden>Story</button>
  </section>
  <div id="questList" aria-label="Area quests" role="region" tabindex="0"></div></div>`;
 function map(){
  if(v.nextPort){chartNextPort(v);return}
  panel.close();openBayMap('log');
  if(v.quest)chooseBaySite(questTarget(v));
 }
 const initial=v.quest;
 function fly(){
  if(v.quest&&initial!==v.quest&&localGuide(v)===questTarget(v))baySay(patron(v,v.quest),questHint(v,v.quest),3.4);
  resume();
 }
 const options=[[v.nextPort?'World map':'Map',map],['Menu',questMenu],['Settings',()=>questSettings(openQuests)]];
 const manual=!autoQuest&&done<all.length;
 if(manual)options.push(['Free flight',()=>select(v.quest?null:nextQuest(v))]);
 show('Quests  ·  '+done+' / '+all.length,v.region.name,structure,'Keep flying',fly,options);
 panel.classList.add('questPanel');
 const menu=$('#questIndex'),list=$('#questList'),toggle=manual&&$('#options').lastElementChild;
 if(toggle)toggle.id='questToggle';
 const rows=new Map(),chapters=[];
 function node(parent,tag,label,cls){
  const el=document.createElement(tag);
  if(label!=null)el.textContent=label;
  if(cls)el.className=cls;
  parent.append(el);return el;
 }
 function reveal(el,parent=list){
  const y=el.getBoundingClientRect().top-parent.getBoundingClientRect().top;
  if(y<0||y+el.offsetHeight>parent.clientHeight)parent.scrollTop+=y-(parent===list?32:0);
 }
 for(const chain of v.chains){
  const {name,steps}=chain;
  const n=steps.filter(a=>questDone(v,a)).length;
  const tab=node(menu,'button'),heading=node(list,'h3',name);
  node(tab,'div',name);
  node(tab,'small',n===steps.length?'✓':n+'/'+steps.length);
  const bar=node(tab,'div',null,'qBar');
  bar.style.setProperty('--completion',n*100/steps.length+'%');
  tab.onclick=()=>{
   const a=currentStep(v,chain);
   if(a)select(a);
   list.scrollTop+=heading.getBoundingClientRect().top-list.getBoundingClientRect().top;
   if(a)reveal(rows.get(a));
  };
  chapters.push({tab,steps});
  for(const [i,a] of steps.entries()){
   const complete=questDone(v,a),locked=!complete&&!questOpen(v,a);
   const row=node(list,'button',null,'qStep');
   rows.set(a,row);row.dataset.quest=a.id;row.disabled=locked;
   row.classList.toggle('complete',complete);
   node(row,'i',complete?'✓':i+1);
   const label=node(row,'div',questName(v,a));
   if(locked)node(label,'small',helped(v)?'Light the coast · '+bayLights(v)+' / 3':'Meet '+crew[v.host.who][0]+' and light 3 beacons');
   const count=atGiver(v,g.coast,a)?'Talk':returning(v,a)?'Return':!phaseOf(v,a)?'Meet '+giverName(v,a):a.points.length>1||a.kind==='orbit'?progressText(v,a):'In progress';
   node(row,'small',complete?'Read':locked?'Finale':count||crew[a.who][0]);
   row.onclick=()=>complete?readStory(a):select(a);
  }
 }
 const art=node(menu,'canvas',null,'questArt');
 art.width=1200;art.height=194;art.setAttribute('aria-hidden','true');
 cover(v.region.book,art);
 function readStory(a){
  if(!phaseOf(v,a))return;
  const done=questDone(v,a);
  conversation(v,a,done,done?'✓ Quest sealed':questHint(v,a),'Back to quests',()=>openQuests(a),[],true);
 }
 function select(a){
  setQuest(v,a);
  v.handoff=false;
  update();
 }
 function update(){
  const a=v.quest,target=questTarget(v);
  for(const {tab,steps} of chapters){
   tab.setAttribute('aria-pressed',steps.includes(a));
   if(steps.includes(a))reveal(tab,menu);
  }
  for(const [q,row] of rows)row.setAttribute('aria-pressed',q===a);
  const book=$('#questRead');
  book.hidden=!a||!phaseOf(v,a);
  book.onclick=()=>readStory(a);
  const cleared=done===all.length;
  if(toggle)toggle.textContent=a?'Free flight':'Track next';
  const state=$('#questState'),title=$('#questTitle'),hint=$('#questHint');
  if(a){
   const route=courseTo(bayPoint(v,target));
   state.textContent=(atGiver(v,g.coast,a)?'Talk':returning(v,a)?'Return':inProgress(v,a)?'Active':'Meet')+'  ·  '+giverName(v,a)+'  ·  '+route.name+' '+route.distance+' m';
   title.textContent=questName(v,a);
   hint.textContent=questHint(v,a);
   reveal(rows.get(a));
  }else{
   state.textContent=v.region.short;
   title.textContent=v.nextPort?'Fly to '+v.nextPort.name:cleared?'Every local quest complete!':'Free flight';
   hint.textContent=v.nextPort?'Open the world map to continue your journey.':cleared?'You’ve earned every seal in '+v.region.short+'.':'Choose a quest to follow its story.';
  }
  const face=$('#questNow canvas');
  paintFace(face,a?patron(v,a):v.region.who,cleared);
  if(!quiet)face.animate?.([{transform:'scale(.88) rotate(-6deg)'},{transform:'scale(1)'}],{duration:180,easing:'ease-out'});
 }
 update();
 if(rows.has(revisit)){
  const row=rows.get(revisit);
  reveal(row);row.focus({preventScroll:true});
 }
}
function questSettings(back){
 const v=g.bay;
 show('Flight','Settings',
  '<label class="questSetting"><input id="autoQuest" type="checkbox" aria-labelledby="autoQuestLabel" aria-describedby="autoQuestHint">'+
  '<strong id="autoQuestLabel">Always track a quest</strong><small id="autoQuestHint"></small></label>'+
  '<label class="questSetting rideSetting">Trail games<select id="rideStyle">'+
  rideModes.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')+
  '</select><small id="rideHint"></small></label>'+
  '<div class="rideTipsSetting"><small id="rideTipCount" role="status"></small><button id="resetRideTips">Reset game tips</button></div>',
  'Keep flying',resume,[[back===openQuests?'Back to quests':'Back to menu',back]]);
 const box=$('#autoQuest'),hint=$('#autoQuestHint');
 const style=$('#rideStyle');
 const reset=$('#resetRideTips');
 reset.onclick=()=>{resetRideTips();paint()};
 style.value=rideMode;
 style.onchange=()=>{setRideMode(+style.value);paint()};
 function paint(){
  $('#rideHint').textContent=rideModes[rideMode][1];
  const n=hiddenRideTips.size;
  $('#rideTipCount').textContent=n?n+' game tip'+(n===1?'':'s')+' hidden':'All game tips on';
  reset.disabled=!n;
  box.checked=autoQuest;
  hint.textContent=autoQuest?'When you finish a quest, the next one is selected for you. Uncheck for free flight.':
   'Choose quests yourself. After each one, you’ll return to free flight with your progress saved.';
 }
 box.onchange=()=>{
  autoQuest=box.checked;save('autoQuest',Number(autoQuest));
  if(!autoQuest)clearTrackedQuest(v);
  v.handoff=false;
  storeBay();paint();
 };
 paint();
}
function questMenu(){
 const options=[['Quests',openQuests],['How to fly',bayHelp],['World map',openWinds],['Messages',flightMessages],['Field notes',coastBook],['To the dock',()=>bayStart(true)],['Atlas',openAtlas],['Home',home]];
 if(compactFlight()){
  options.splice(1,0,['Map',()=>{panel.close();openBayMap()}],['Controls',flightGuide],
   [sound?'Mute':'Sound on',()=>{$('#audio').click();questMenu()}]);
  if(!$('#full').hidden)options.push([full()?'Exit full screen':'Full screen',()=>{$('#full').click();resume()}]);
 }
 if(roomFlight.available)options.splice(1,0,['Flight crew',crewMenu]);
 if(companionKeys.some(companionId))options.splice(1,0,['Companions',companionMenu]);
 options.splice(1,0,['Settings',()=>questSettings(questMenu)],['Wing trails',trailMenu]);
 if(checkpoint)options.push(['Resume story flight',()=>start(checkpoint)]);
 show(region.name,'Flight menu','<div class="deckSummary">✦ '+g.score+' sparks &nbsp; · &nbsp; '+headingText(g.coast.heading)+' &nbsp; · &nbsp; '+(g.bay.log.completed||0)+' discoveries</div>','Keep flying',resume,options);
}
