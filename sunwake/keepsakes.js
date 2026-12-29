// One small clue that the local story can use again. The pickup, guide,
// reply, and the object the animal plays with all refer to the same thing.
const keepsakes=[
 ['stars','water','Catch Mama’s star','a piece of Mama’s star','Fly through the star just over the bay. Bring it back to Pip.'],
 ['tag','spark','Find the brass tag','a brass key tag','Follow the loose ribbon. Fly through the brass tag for Fern.'],
 ['note','bell','Catch the high note','the choir’s first note','Catch the little blue note over the sound. Pearl will sing it back.'],
 ['wick','spark','Rescue the wick','a ferry light','Fly into the green lantern before the boats follow it any farther.'],
 ['wax','letter','Find the wax seal','a gold seal','Find the red wax with the gold stamp. Bring it back to Clover.'],
 ['echo','bell','Catch the echo','an echo of home','Catch the two crystals that ring together. Echo knows those voices.'],
 ['bloom','flower','Gather a sun seed','a sun seed','Look for the flower opening in the breeze. Fly through its centre.'],
 ['tick','spark','Save the minute','a fallen minute','Fly through the little clock hand. Fig can tell which minute it is.'],
 ['pearl','water','Recover the pearl','a river pearl','Skim over the water to catch Brook’s pearl.'],
 ['feather','bird','Catch the blue tip','a feather from the flock','Catch the blue feather on the updraft and take it back to Kiri.']
];

// Chart the outward journey separately from the meeting place. Use the
// bearing to the next story site, so a first flight scouts the way ahead.
function questLanding(v,a,p,first,roofs){
 const r=v.region,e=g.coast,id=r.id;
 const dock=r.dock,water=first&&[0,2,3,8].includes(id);
 const aim=first?v.chains[0].steps[1].points[0]:dock;
 const bearing=atan2(aim.x-p.x,aim.s-p.s);
 const length=first?[66,82,59,74,65,72,63,79,58,88][id]:53+((a.id.length*19+v.desks.size*11+id*7)%42);
 const offers=[];
 for(let j=0;j<40;j++){
  const t=bearing+j*2.399963,d=length*(.9+.085*(j%5));
  const x=p.x+d*sin(t),s=p.s+d*cos(t);
  if(edgeDistance(x,s)>-12)continue;
  // The bare cut under a covered rail line looks like level ground in
  // the height field. Keep the speaker and the approach out of the bore,
  // even before the mountain has streamed into the collision chart.
  const here=surveyPosition({x,s},id);
  if(railway.trackside(here.x,here.s)?.tunnel)continue;
  const h=localGround(id,x,s);
  let score=10*(1-cos(t-bearing))+abs(d-length)*.19;
  // A cliff, town or beacon is a useful backdrop. Don't put the
  // speaker halfway up a sheer wall or directly in another task.
  if(water)score+=max(0,h)*6+(h>0?200:0);
  else score+=max(0,h-p.y)*.86+min(5,abs(h-3));
  const dist=q=>hypot(x-q.x,s-q.s);
  for(const q of roofs)if(abs(x-q.x)<q.radius+8&&abs(s-q.s)<q.radius+8)
   score+=max(0,q.radius+8-dist(q))*60;
  if(first&&!id)score+=max(0,43-dist(v.byId.home.points[0]))*5;
  for(const q of a.points)score+=max(0,45-dist(q))*14;
  for(const q of v.desks.values())score+=max(0,23-dist(q))*12;
  if(v.firstLight)score+=max(0,19-dist(v.firstLight))*10;
  for(const q of v.all)if(abs(q.x-x)<15&&abs(q.s-s)<15)score+=max(0,15-dist(q))*6;
  offers.push({x,s,t,h,score});
 }
 offers.sort((a,b)=>a.score-b.score);
 let best,cost=Infinity;
 for(const {x,s,t,h,score} of offers){
  if(score>=cost)break;
  const floor=e.chart.floorAt(x,s,true,true,true);
  const ahead=e.chart.floorAt(x+5*sin(t),s+5*cos(t),true,true,true);
  const approach=e.chart.floorAt(x-5*sin(t),s-5*cos(t),true,true,true);
  const deck=max(0,floor,approach-1,ahead-1);
  const value=score+max(0,deck-max(0,h)-1)*2+(water&&deck>0?140:0);
  if(value>=cost)continue;
  const rise=water?1.85:first?[0,8,0,0,6,5,6,9,0,17][id]:3.45;
  cost=value;best={x,s,y:deck+rise,angle:first?t:t+PI};
 }
 if(!best)throw Error('No landing for '+a.id);
 return best;
}

// The interaction point is just above the water. The animal itself floats at
// the waterline. Test the full turning circle, including the tip of the tail.
function seaRoom(chart,x,s,r){
 if(chart.floorAt(x,s,true,true,true)>0)return false;
 for(let i=0;i<8;i++){
  if(chart.floorAt(x+r*sin(i*PI/4),s+r*cos(i*PI/4),true,true,true)>0)return false;
 }
 return true;
}
function moorWhales(v,chart){
 for(const site of [v.host,v.byId.home]){
  const p=site.points[0],radius=site===v.host?2.35:6;
  for(let i=0;i<192;i++){
   const d=i?1.5*sqrt(i):0;
   const x=p.x+d*sin(2.4*i),s=p.s+d*cos(2.4*i);
   if(!seaRoom(chart,x,s,radius))continue;
   Object.assign(p,{x,s,y:site===v.host?1.12:1.6});
   break;
  }
 }
}
const mamaSurface=()=>.26+.062*sin(time*1.61);
const pipSurface=()=>.17+.04*sin(time*2.25);
// Pip surfaces alongside a low flight. When the courier climbs or reaches
// the beach he dives in the last safe patch, never interpolating across land.
function swimBeside(v,e,dt){
 const pals=e.pals;
 if(v&&(v.beat?.a===v.host||finishedSite(v,v.byId.home))){delete pals.guide;return}
 const a=e.course,x=e.x+2.15*cos(a)+.63*sin(a),s=e.s-2.15*sin(a)+.63*cos(a);
 let p=pals.guide;
 const low=e.y<9;
 if(!p){
  if(!low||e.age<(e.surfaceCheck||0))return;
  e.surfaceCheck=e.age+.32;
  if(!seaRoom(e.chart,x,s,1.6))return;
  p=pals.guide={id:'pip',key:'guide',x,s,y:-.63,size:.61,pitch:0,heading:a,level:0,bank:0};
 }
 const dx=x-p.x,ds=s-p.s,d=hypot(dx,ds);
 const step=min(1-exp(-5*dt),dt*13.6/max(.001,d));
 const X=p.x+step*dx,S=p.s+step*ds;
 // Reuse a surveyed patch until the calf approaches its margin. This
 // keeps a hovering player's companion out of the terrain hot loop.
 const known=p.patch&&hypot(X-p.patch.x,S-p.patch.s)<.48;
 const swim=low&&d<8&&(known||seaRoom(e.chart,X,S,2));
 if(swim&&!known)p.patch={x:X,s:S};
 if(swim){
  p.x=X;p.s=S;
  const turn=(d>.35?atan2(dx,ds):a)-p.heading;
  p.heading+=atan2(sin(turn),cos(turn))*(1-exp(-4*dt));
 }
 p.level=clamp(p.level+dt*(swim?1.5:-2.2));
 if(!p.level){delete pals.guide;return}
 p.y=mix(-.66,.11+.032*sin(time*2.25),smooth(p.level));
 p.joy=g.joy;p.glance=-.32-.16*sin(time*.71);
}

// Brief, interruptible performances. The prop is the item just handled,
// and the second beat reveals something the player didn't know at pickup.
const firstReplies=[
 ['bubble','“Round is good. Round is easy…”','“Look! It grew its own points!”'],
 ['tug','Fern tugs at a very stubborn knot.','A cedar needle. Now we know where to look.'],
 ['reply','Pearl hums his note, very softly.','A smaller voice tries it too.'],
 ['kindle','Luma cups the wick.','One light. Then a second, heading home.'],
 ['tug','Clover rubs the wax with her sleeve.','A tiny train, pressed into the seal.'],
 ['reply','Echo holds perfectly still.','The second little giggle gives them away.'],
 ['sprout','Bee warms the seed against her cheek.','It tickles. She has to let go.'],
 ['tick','Fig listens for the missing tick.','There it is. Right between his ears.'],
 ['tide','Brook lets go of the pearl.','It remembers the way to the sea.'],
 ['flutter','Kiri tries the feather on for size.','A little tailwind. A much bigger grin.']
];
const lastReplies=[
 ['family','“Five… six… seven!”','Mama rolls over. “One…”'],
 ['perch','Every bird is free. One turns back.','“I saved you a berry, Fern.”'],
 ['duet','Pearl leaves the last note to him.','He sings one more, just for fun.'],
 ['kindle','Luma counts six lights.','Six little voices ask for flying lessons.'],
 ['flags','One flag means the mail has arrived.','Two mean Dad saw her fly.'],
 ['duet','A knock, a pause, a familiar wobble…','Echo can’t hold in the giggles either.'],
 ['sprout','The flowers with bent stems wave first.','The queen waves back.'],
 ['tick','The clock gets its minute back.','Fig spends it on one more bedtime story.'],
 ['tide','Brook floats without paddling.','The river remembers the way.'],
 ['flock','Kiri looks back, just once.','“Save a place up front for my friend!”']
];
// Leave the answer for the actual performance. The longer, retrospective
// version is still available to reread in the field journal.
const beforeFinale=[
 'Pip wants to count her stars, but she won’t hold still. Come see.',
 'I opened every door. I knew the perches would look empty, but… what’s that little tapping?',
 'I promised him I’d turn my back. Would you stay and listen with me?',
 'I can see the dock now. Help me count them in?',
 'The letter made the night train. Her dad says to watch for the flags.',
 'That last knock was almost right. Listen to the bit at the end.',
 'I put the crooked flowers next to her pillow. Wait, did she just…?',
 'The hands are moving! I think I know just what to do with that minute.',
 'If I close my eyes now, will the current take me to my rock?',
 'The wind feels so different out in front. Are they still behind me?'
];
const discoveries=[
 null,
 {sky:['flutter','A berry drops out of the flock.','“Keep it safe for Fern.”','berry']},
 {mill:['reply','Five chimes across the ice…','Two tiny paws tap out a sixth.','note']},
 {star:['kindle','Luma touches a star to her wick.','A small voice calls, “I can see you!”','wick']},
 {star:['tug','Starlight brings out the pencil marks.','“To my dad, on the night train.”','mail']},
 {mill:['reply','Brook counts five echoes.','“Six? That last one was a laugh!”','echo']},
 {squall:['sneeze','Gold pollen tickles Nimbus’s nose.','“I won’t wake her. I won’t… achoo!”','bloom']},
 {sky:['tick','One beat. One flick of a wing.','“Fig’s clock was copying us!”','tick']},
 {star:['tide','Luma holds a star up to the pearl.','A thread of light slips out to sea.','pearl']},
 {sky:['flock','“I thought leading meant flying fast.”','Kiri slows down. The littlest catches up.','feather']}
];
const bayReplies={
 moon:['reply','Moss holds the shell up to listen.','Under Pip’s squeak, a second voice.','skim'],
 spray:['tide','Pearl flicks a drop at your wing.','It rolls right off. She tries another.','pearl'],
 squall:['sneeze','Nimbus takes one last deep breath…','Achoo! Just one petal.','bloom'],
 kites:['flutter','A little to the left…','Oona flies straight at last.','feather'],
 bells:['reply','Fig plays three notes. Then he waits.','The fourth comes from the cove.','chord'],
 heights:['flutter','A very sleepy current yawns.','Pip’s song sails over the ridge.','feather'],
 horizon:['kindle','The ferry lights turn one by one.','There’s room for Mama to surface.','wick']
};
const finalProps=['stars','feather','note','wick','mail','echo','bloom','tick','pearl','feather'];
function startKeepsake(v,a,e){
 const id=v.region.id,first=a===v.host,last=a===v.byId.home;
 const script=first?firstReplies[id]:last?lastReplies[id]:(discoveries[id]||bayReplies)[a.id];
 if(!script)return;
 const [action,lead,reply,item]=script,p=reporter(v,a);
 const family=action==='family';
 const length=family?4.7:4.35;
 v.beat={a,p,action,lead,reply,item:item||(last?finalProps[id]:keepsakes[id][0]),last,
  at:e.age,length,family,first,answered:false};
 v.prize.at=e.age+length;
 v.launched=true;
}
function endKeepsake(v,e){
 if(!v?.beat)return;
 v.beat=null;
 if(v.prize)v.prize.at=e.age;
}
function playKeepsake(v,e,takeOver){
 const beat=v.beat,age=e.age-beat.at;
 if(takeOver||age>=beat.length){endKeepsake(v,e);return}
 if(!beat.answered&&age>=beat.length*.46){
  beat.answered=true;
  if(beat.family||beat.a.id==='bells')whaleCall();
  else if(beat.action==='reply'||beat.action==='duet')bell(8);
  else if(['flutter','perch','flock'].includes(beat.action))chirp();
  else bell(5);
 }
}
// Put both the actor and the eye on the actual line to the courier. The
// paper and compass stay in place. Only the lens moves for the close-up.
function conversationView(v,e){
 const shot=v.talking||v.beat;
 if(!shot)return null;
 const {a,p,family}=shot,whale=a===v.host&&!region.id;
 const point=family?v.byId.home.points[0]:p;
 const az=family?.32:speakerBearing(point,e);
 const age=v.beat?e.age-v.beat.at:0;
 const tall=w<h,dialog=!!v.talking;
 const t=quiet?0:ramp(0,4,age);
 const angle=az+(family?.11*sin(.85*age):0);
 const distance=family?8.35:whale?3.56:shot.counter?min(3.35,max(2.2,hypot(e.x-p.x,e.s-p.s))):4.08;
 const D=distance*max(1,(dialog?1.13:.9)*h/w)*(1-.092*t);
 const x=dialog&&!tall?w*.254:w*.5;
 const y=dialog&&tall?.215:dialog?.50:.465;
 const dip=family?.28:whale?.148:shot.counter?.01:.056;
 const high=family?.49:whale?.47:p.y+(shot.counter?0:.08);
 const sx=.866025404*h/D;
 const frame={angle,c:cos(angle),sine:sin(angle),x:point.x,s:point.s};
 return {home:0,zoom:0,horizon:y*h,sx,cam:0,x,y:y*h,s:sx*paperScale,bank:0,closeUp:true,
  path:{close:0,horizon:y,b:g.level.b,road:point.s,frame,D,boom:D*cos(dip),dip,bank:0,cs:1,sn:0,
   viewX:0,viewY:high+D*sin(dip),high,px:0}};
}
function speakerBearing(p,e){
 return hypot(p.x-e.x,p.s-e.s)<.05?e.heading:atan2(p.x-e.x,p.s-e.s);
}
function faceSpeaker(v,a,figure){
 const p=figure?{x:figure.x,s:figure.s,y:figure.y+figure.height*.78}:reporter(v,a);
 if(!p)return;
 v.talking={a,p,counter:!!figure};
 panel.classList.add('speaking');
 draw();
}
const skipBeat=$('#skipBeat');
skipBeat.onclick=()=>{endKeepsake(g.bay,g.coast);canvas.focus({preventScroll:true})};
function closeUpHud(v,e){
 const beat=v.beat;
 if(!beat)return;
 const t=e.age-beat.at;
 const text=t<beat.length*.46?beat.lead:beat.reply;
 const size=clamp(.031*h,15,23);
 c.save();c.textAlign='center';c.textBaseline='middle';
 c.font='bold '+size+'px Georgia,serif';
 const y=h*.767,width=min(w-20,c.measureText(text).width+42);
 c.beginPath();c.roundRect((w-width)*.5,y-size*1.09,width,size*2.18,size);
 fill('#191b3de8');stroke('#ffda8d9e',1.2);
 c.fillStyle='#fff4d5';c.fillText(text,w*.5,y,width-24);
 c.restore();
}
