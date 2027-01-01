// The storybook and atlas use baked portraits
// of these same animals. Only build a rig when a companion first arrives.
const friendScale=(size,joy)=>size*(1+.054*joy);
const footHeight=(size,joy)=>.976*friendScale(size,joy);
function troupe(T,scene,sky,camera){
 const front=new T.Vector3(0,0,1),heading=new T.Vector3(),turn=new T.Quaternion();
 const actors=new Map();
 let spare;
 function prime(){
  spare??=skyBird(T,'kiri',0,sky);
  return spare.root;
 }
 function build(id,walking){
  if(id==='seal'||id==='soloist')return pearlCompanion(T,sky,scene,id==='soloist');
  if(id==='cloud')return cloudCompanion(T,sky,scene);
  if(['kiri','owl','puffin','rook'].includes(id)){
   const bird=id==='kiri'&&spare?spare:skyBird(T,id,actors.size*1.817,sky);
   if(bird===spare)spare=null;
   scene.add(bird.root);return bird;
  }
  if(id==='pip'||id==='mother'){
   const {actor:root,swim}=whaleRig(T,sky,id==='mother');scene.add(root);
   return {root,animate:(t,joy,roll)=>swim(t,joy,1.17,.067,.094)};
  }
  return paintedFriend(T,scene,sky,id,walking);
 }
 function put(id,x,y,z,s,yaw,roll,joy,key=id,pitch=0,walk){
  const name=id+'/'+key;
  if(!actors.has(name))actors.set(name,build(id,key==='guide'&&onFoot(id)));
  const {root,animate}=actors.get(name);
  root.position.set(x,y,z);
  if(camera){
   // Framed portraits for the storybook and the towed seal.
   root.rotation.set(-.06+.072*sin(time*3),yaw,roll);
   heading.subVectors(camera.position,root.position).normalize();
   root.quaternion.premultiply(turn.setFromUnitVectors(front,heading));
  }else root.rotation.set(-pitch,PI-yaw,roll,'YXZ');
  root.visible=true;root.scale.setScalar(friendScale(s,joy));
  animate(time,joy,roll,walk);
  return root;
 }
 return {put,prime,hide(){for(const o of actors.values())o.root.visible=false}};
}

// The quest journal owns invitations. Resting only affects the escort, never
// the character at a quest desk, a cutscene, or a passing visitor.
const companionKeys=['guide','rescued-owl','rescued-turtle'];
const companionModels=new Map();
function companionId(key){
 const v=g.bay,hero=g.level.hero;
 if(key==='guide'&&g.friend&&!g.level.duel){
  if(hero==='pip'&&v&&(v.beat?.a===v.host||finishedSite(v,v.byId.home)))return null;
  return hero;
 }
 if(key==='rescued-owl'&&g.owl&&hero!=='owl')return 'owl';
 if(key==='rescued-turtle'&&g.turtle&&hero!=='turtle')return 'turtle';
 return null;
}
function companionAt(x,y,touch=false){
 if(!companionModels.size||!visibleFlightTargets()||g.bay.beat||g.bay.talking)return null;
 world.locate.aim(x,y);
 let best=Infinity,key=null;
 for(const [k,actor] of companionModels){
  if(!companionId(k)||g.bay.log.resting?.[k])continue;
  const d=world.locate.hit(actor,touch?.24:.035);
  if(d<best){best=d;key=k}
 }
 return key;
}

// Opening, a second thought, and (for guides who stay) a homecoming line.
const companionLines={
 pip:['I’m swimming in your shadow. If you hear three low notes, that’s Mama calling me!',
  'I can follow you across the bay. Will you peek over the waves for Mama?'],
 fox:['I’m watching for my key. In the grass, every drop of dew looks like brass!',
  'I’ll check the cedars as we pass. That ribbon had needles caught in the knot.',
  'The aviary’s open! I promised the little ones I’d learn a good route for their first flight.'],
 seal:['I’m listening for a quiet place to practise with my brother. Will you skim the waves with me?',
  'Let’s try the bells together. He’s braver when someone else takes the first note.',
  'My brother sang the first note! Now I’m following your wings to find the harmony.'],
 moth:['I’m looking for the little boats. They’ll see my light beside your wings.',
  'I’ll watch the reeds on this side. Give me a little dip if you spot a sail!',
  'Everyone’s home. I’m keeping a light on for you this time.'],
 rabbit:['I’ll take the path below you. There’s a letter to deliver before a very first flight.',
  'I’m looking for a red envelope. Those red roofs keep fooling me.',
  'We got that letter there in time. Mind if I learn your shortcuts for my post rounds?'],
 bat:['I’m listening for my family. Your wings make the caves echo all the way to the back.',
  'If I fly beside you, I can hear the giggles bounce off both walls!',
  'My family can hear us now. I’m teaching them the sound of your wings.'],
 bee:['I’m scouting for the queen. Fly low with me? She might wake up if we bring her the scent of spring.',
  'I’m checking every flower we pass. The queen always picked the ones with bent stems.',
  'The queen’s awake! I’m flying with you to find her favourite flowers. The ones with bent stems.'],
 cat:['I’m counting your wingbeats. We need a steady tick to start the moon clock again.',
  'I’ll watch the clock hands. You fly a big circle so they remember how it goes.',
  'The clock’s ticking! I’m timing our trip around the hills. No rush. I brought a spare minute.'],
 otter:['I’m tracing the current from the bank. Somewhere this river took a wrong turn on its way home.',
  'I’ll keep an eye out for the gates. I’ve got a little song to sing to them.',
  'The river runs home again. I’m learning the bends from your side of the water!'],
 kiri:['I’m practising leading the flock. May I fly beside you until I’m brave enough to go first?',
  'I’m watching how you take the updraft. The little ones will try anything I do.',
  'I led the flock! I’m still flying with you to practise turns the smallest wings can follow.'],
 owl:['You helped with the feathers. Now I’m your lookout. I can spot a glint in the grass from way up here!','I’m taking the next watch. You keep flying. I’ll keep an eye on the treetops.'],
 turtle:['You helped me out, so I’m keeping you company. I know all the best places to skim the water.','I’m following your ripples. My favourite bit is when the tips of your wings nearly touch the water.']
};
function restCompanion(key,rest){
 const v=g.bay,e=g.coast,id=companionId(key);
 if(!id)return;
 if(rest){
  (v.log.resting??={})[key]=true;
  delete e.pals[key];
  companionModels.delete(key);
 }else{
  delete v.log.resting[key];
  if(e.habitatChecks)delete e.habitatChecks[key];
 }
 storeBay();
}
function companionMenu(){
 const v=g.bay;
 show(region.short,'Companions','<div class="palList"></div>','Keep flying',resume,[['Flight menu',questMenu]]);
 const list=$('#details .palList');
 function populate(){
  list.replaceChildren();
  for(const key of companionKeys){
   const id=companionId(key);
   if(!id)continue;
   const resting=!!v.log.resting?.[key],name=crew[id][0];
   const row=document.createElement('div');
   row.innerHTML='<button><canvas width="112" height="112" aria-hidden="true"></canvas><span><b></b><small></small></span></button><button></button>';
   paintFace(row.querySelector('canvas'),id,!resting);
   row.querySelector('b').textContent=name;
   row.querySelector('small').textContent=resting?'Resting':swimmer(id)?'Nearby in open water':onFoot(id)?'Alongside on land':'Flying with you';
   row.firstChild.onclick=()=>speakCompanion(key);
   const action=row.lastChild;
   action.textContent=resting?'Call back':'Send home';
   action.setAttribute('aria-label',resting?'Call '+name+' back':'Send '+name+' home');
   const index=list.children.length;
   action.onclick=()=>{restCompanion(key,!resting);populate();list.children[index].lastChild.focus()};
   list.append(row);
  }
 }
 populate();
}
function speakCompanion(key){
 const v=g.bay,id=companionId(key);
 if(!id)return;
 const name=crew[id][0],resting=!!v.log.resting?.[key],lines=companionLines[id];
 const after=key==='guide'&&reunited(v)&&lines[2];
 const aside=!!v.chatted?.[key];
 if(!resting)(v.chatted??={})[key]=!aside;
 const phrase=resting?'Just give me a call and I’ll join you again.':after||lines[Number(aside)];
 const change=()=>{
  restCompanion(key,!resting);
  baySay(id,resting?(swimmer(id)?'Look for me low over open water!':onFoot(id)?'I’ll meet you on the trail!':'Right beside you!'):'Call me back from Companions in the flight menu.',4);
  resume();
 };
 show('Companion',name,'<div class="request"><canvas aria-hidden="true" width="112" height="112"></canvas><div><p></p><strong></strong></div></div>',
  'Keep flying',resume,[[resting?'Call '+name+' back':'Send '+name+' home',change],['Companions',companionMenu]]);
 const box=$('#details .request');
 box.querySelector('p').textContent=phrase;
 box.querySelector('strong').textContent=swimmer(id)?'Skim open water to swim together.':onFoot(id)?'Fly low along a path to travel together.':key==='guide'?v.chains[0].name:region.short+' flight companion';
 paintFace(box.querySelector('canvas'),id,!resting);
}
