// Each stretch is a scored phrase. A beat sets the next target, its altitude,
// the available steering time, terminal airspeed, and (occasionally) a gust.
function segmentDistance(a,b,q){
 return (b.at-a.at)*(a.speed*q+(b.speed-a.speed)*q*q*q*(1-q*.5));
}
const chapters={
 harbor:{name:'Lantern Sound',night:0,next:'rise',in:'fold',out:'meet',beats:[
  [0,.29,2.65,9],[-2,.33,2,11],[-3,.42,1.76,12],[-1,.49,1.68,15],
  [1.4,.44,1.44,17],[3,.32,1.47,13],[1.65,.24,1.95,6]]},
 rise:{name:'The star ladder',night:1,next:'shoals',beats:[
  [.45,.36,2.6,8],[-1.4,.46,2,10],[-2,.61,1.8,11],
  [-2,.69,1.38,12,'star'],[-1,.76,.8,14,'star'],[.3,.83,.75,16,'star'],[1.5,.9,.69,17,'star'],[2,.97,.72,18,'star'],
  [2.4,.91,1.55,20],[.65,.81,1.19,20],[-1.25,.79,1.2,15],[-2,.85,1.68,10],[0,.74,2,7]]},
 shoals:{name:'Flying-fish reef',night:.05,next:'garden',beats:[
  [1.6,.65,2.36,11],[2.8,.46,1.97,14],[1,.23,1.9,16],[-1,.08,1.61,17],
  [-2,.025,1.33,18,'skim'],[-2.5,.025,1.18,19,'skim'],[-.6,.04,1.23,19,'skim'],[1.3,.05,1.31,16,'skim'],
  [2,.13,1.55,10],[.73,.33,1.97,8],[-1,.52,2.08,7]]},
 garden:{name:'Orchard of clouds',night:.18,next:'glass',branch:'kite',beats:[
  [-2,.71,2.5,10],[-2.85,.87,1.88,13],[-1.18,.95,1.57,16],[.67,.87,1.26,18],[2.55,.79,1.22,18],
  [2.12,.65,1.56,15],[.5,.73,1.58,10],[0,.61,1.85,7],[0,.56,4.8,5,'fork']]},
 kite:{name:'The tangled kites',night:.08,next:'glass',in:'snag',out:'owl',goal:'feather',need:3,beats:[
  [2,.67,2.5,10,'feather'],[.3,.82,1.98,12,'feather'],[-2.1,.72,1.83,14,'feather'],
  [-2.85,.52,1.86,13],[-1,.56,1.59,15,'feather'],[1.2,.69,1.62,12,'feather'],[0,.78,1.95,7,'feather']]},
 glass:{name:'Amber falls',night:.65,next:'rain',out:'coat',goal:'amber',need:3,beats:[
  [-1.5,.56,2.6,10,'amber'],[-2.6,.33,2.01,13],[-1,.18,1.84,16,'amber'],[.54,.13,1.49,18],
  [2.1,.23,1.54,19,'amber'],[2.8,.45,1.8,14],[.81,.57,1.78,12,'amber'],[-1.44,.42,1.9,9,'amber'],[0,.32,2,7,'amber']]},
 rain:{name:'Rain curtain',night:.91,next:'mills',branch:'tide',beats:[
  [1.8,.39,2.5,10],[3,.55,1.88,13],[1.6,.68,1.68,17],[0,.65,1.28,20],[-1.7,.56,1.23,21],
  [-2.7,.43,1.27,21],[-1.34,.29,1.47,17],[.1,.17,1.81,11],[0,.29,1.85,7],[0,.29,4.8,5,'fork']]},
 tide:{name:'Moonlit kelp',night:1,next:'mills',in:'net',out:'turtle',goal:'shell',need:3,beats:[
  [1.84,.08,2.65,8,'shell'],[2.35,.02,1.7,11,'shell'],[.59,.04,1.66,12,'shell'],[-1.8,.08,1.68,15,'shell'],
  [-2.67,.03,1.59,16,'shell'],[-1,.05,1.52,12,'shell'],[.95,.03,1.9,8,'shell']]},
 mills:{name:'The whistling hills',night:.09,next:'squall',beats:[
  [-.7,.28,2.64,9],[-2.34,.55,2.12,12],[0,.64,2.28,15,'pin',.55],[1.8,.76,1.56,17],
  [2.6,.61,1.64,15],[.45,.47,2.22,13,'pin',-.66],[-1.6,.55,1.94,13],[-.5,.61,2.18,9,'pin',.63],[0,.52,1.88,6]]},
 squall:{name:'The big sneeze',night:.69,next:'bow',in:'sneeze',out:'clear',goal:'pin',need:3,beats:[
  [-.9,.4,3.18,13,'pin',1],[1.38,.55,2.85,16,'pin',-1],[-.25,.72,2.82,15,'pin',.92],
  [-1.4,.5,2.74,14,'pin',-1],[1.15,.36,2.86,13,'pin',.94],[.12,.53,2.8,9,'pin',-1]]},
 bow:{name:'Rainbow passage',night:.07,next:'home',beats:[
  [.8,.63,2.5,10],[-1.1,.81,1.9,14],[-2.6,.9,1.69,17],
  [-2.6,.94,1.24,19,'star'],[-1.55,.92,.78,21,'star'],[-.35,.85,.7,22,'star'],[.84,.76,.71,23,'star'],[1.9,.69,.74,22,'star'],
  [2.6,.59,1.35,20],[.76,.48,1.2,18],[-1,.38,1.42,13],[-2.2,.32,1.62,10],[-.5,.27,2.05,7]]},
 home:{name:'Whalesong Bay',night:1,out:'harborlight',beats:[
  [1.3,.43,2.47,10],[2.72,.51,1.94,12],[1.13,.38,1.8,13],[-.95,.22,1.75,14],
  [-2.57,.11,1.76,12],[-1.8,.03,1.95,9,'skim'],[0,.08,2.2,6,'skim']]},
 free:{name:'Open sky',night:0}
};
const mainPath=['harbor','rise','shoals','garden','glass','rain','mills','squall','bow','home'];

// Stops are compiled into deterministic stretches, not stored as thousands of
// coordinates. The book and the task determine which rules travel together.
const forks=[1,2,3,5,8],mainIds=[],questIds=[];
const tasks={
 lamp:['lamp','flame','Carry sparks to dark lanterns.'],
 bloom:['bloom','drop','Bring water drops to the flowers.'],
 key:['lock','key','Collect a key before each lock.'],
 cargo:['mail','cargo','Pick up letters. Deliver them to the mailboxes.'],
 egg:['nest','egg','Take an egg through a gentle ring to its nest.'],
 note:['note',null,'Catch three notes on the rising and falling melody.'],
 amber:['amber',null,'Catch three drops to seal the paper.'],
 shell:['shell',null,'Skim the water through three shells.'],
 feather:['feather',null,'Catch three drifting feathers.'],
 pin:['pin',null,'Steer into gusts. Spin three pinwheels.']
};
for(const book of books){
 const b=book.index;
 book.ids=book.stops.map((_,s)=>b===0?mainPath[s]:'b'+b+'s'+s);
 book.quests=book.tasks.map((_,i)=>b===0&&i===2?'kite':b===0&&i===3?'tide':'b'+b+'q'+i);
 for(let s=0;s<10;s++){
  const id=book.ids[s],qi=forks.indexOf(s);
  const old=chapters[id]||{};
  const meta={id,b,s,name:book.stops[s],serial:b*10+s+1,hero:book.hero,
   next:book.ids[s+1],branch:book.quests[qi],task:null,side:false,
   count:s===9||s===7?8:6+(s+b)%2,terrain:b?book.day:id,night:old.night??(.09+.88*((s+2*b)%4===2))};
  if(s===7)meta.boss=book.rival;
  if(s===9)meta.ending=true;
  chapters[id]={...old,...meta};mainIds.push(id);
  if(qi>=0){
   const key=meta.branch,q=book.tasks[qi];
   chapters[key]={...chapters[key],id:key,b,s,serial:questIds.length+1,side:true,name:q.title,
    task:q.kind,hero:q.who,terrain:({shell:'tide',pin:'mills',key:'glass',amber:'glass',bloom:'garden',lamp:'rise',note:'home',feather:'kite',egg:'shoals',cargo:'kite'})[q.kind],
    night:['lamp','shell','note'].includes(q.kind)?.96:.09,next:meta.next,count:6};
   questIds.push(key);
  }
 }
}
// Both choices out of the race reach the nursery fork. The V is an
// alternative to the quiet coast, so nobody has to fly the same leg twice.
const actTwo=24,azure=books[actTwo];
const formationLeg=chapters[azure.quests[0]];
formationLeg.next=azure.ids[3];formationLeg.branch=azure.quests[1];formationLeg.count=7;
const patterns=['sweep','slalom','dive','bank','thread','tide','wind','chase','ladder','twins','stars','vault'];
const firstRoutes=[
 'heritage sweep bank thread stars slalom',
 'heritage ladder stars bank chase vault sweep',
 'heritage tide dive twins slalom tide',
 'ladder bank stars sweep twins chase heritage',
 'sweep dive stars slalom vault amber',
 'heritage bank chase sweep dive twins wind',
 'sweep wind stars vault wind thread',
 'bank wind stars wind dive wind pin pin',
 'heritage chase dive ladder stars wind',
 'sweep vault thread stars slalom tide dive heritage'
];
function plan(level,part){
 const {id,b,s,count,side,task}=level,book=books[b];
 const index=level.serial+(side?371:0),key=index*521+part*173+b*977;
 const rand=random(key+67874);
 const last=part===count-1;
 let pattern;
 if(side){
  // Three successive objectives: locate the animal, repair its habitat,
  // escort it back. Alternate which flight challenges connect them.
  const link=patterns[(index*3+part*7+b)%patterns.length];
  pattern=[link,task,patterns[(index+6)%12],['stars','wind','twins','ladder'][index%4],link,task][part];
 }else if(!b)pattern=firstRoutes[s].split(' ')[part];
 else{
  const t=patterns[(index*7+part*5+b+floor(part*.5))%patterns.length];
  const signature=['sweep','ladder','chase','tide','dive','wind','vault','wind','twins','stars'][s];
  pattern=!part?signature:t;
  if(part===2)pattern=part+s===6?'twins':(s%3===0?book.relic:book.tasks[(s+b)%5].kind);
  if(s===7&&(part===3||part===5||last))pattern=last?'pin':['wind','chase'][part===3?0:1];
  if(last&&s===9)pattern=book.relic;
  if(last&&s===4)pattern=book.tasks[(b+2)%5].kind;
 }
 const fusion=!!b&&([3,5,7,8,9].includes(s)||side)||!b&&!side&&s>=6&&part>=2;
 const biome=side?level.terrain:level.terrain==='squall'?'squall':b&&part%4===2?book.dusk:level.terrain;
 const extra=book.dusk===biome?book.day:book.dusk;
 const weather=fusion?extra:'';
 const goal=tasks[pattern]?.[0],pickup=tasks[pattern]?.[1];
 const night=pattern==='lamp'?1:clamp(level.night+(side?.19:.3)*sin(part*1.26+index));
 const beat={...level,pattern,part,key,biome,weather,fusion,night,goal,pickup,need:goal?3:0,
  branch:last?level.branch:null,in:null,out:null,last,beats:null};
 if(side){
  if(!part)beat.in=level.in||'request';
  if(last)beat.out=level.out||'deliver';
 }else if(!b){
  if(!part)beat.in=level.in;
  if(id==='harbor'&&!part)beat.out='meet';
  else if(last&&id!=='harbor')beat.out=level.out;
 }else{
  if(!part)beat.in=s===0?'arrival':s===4?'theft':s===7?'challenge':null;
  if(last)beat.out=s===7?'truce':s===9?'restored':s===4?'returnGift':null;
 }
 if(b===actTwo){
  if(!side&&s===0){
   beat.hero='pip';beat.duel='dodge';beat.in=part?null:'ambush';beat.out=last?'dare':null;
  }
  if(!side&&s===1){
   beat.duel='race';beat.hero='pip';beat.in=part?null:'raceStart';
  }
  if(id===formationLeg.id){
   beat.duel='formation';beat.in=part?null:'assembly';beat.out=null;
  }
  if(!side&&s===2){beat.hero='pip';beat.in=part?null:'coast'}
  if(!side&&s===3&&!part)beat.in='rejoin';
  if(!side&&s===6&&part>=4)beat.duel='race';
  if(!side&&s===8&&part%2===0)beat.duel='race';
  if(!side&&s===9&&last)beat.out='fledge';
  if(beat.duel){
   beat.pattern=beat.duel;beat.fusion=true;beat.goal=beat.pickup=null;beat.need=0;
   beat.night=clamp(.32+.49*sin(part*.81+s*.97));
  }
 }
 if(pattern==='heritage')beat.beats=level.beats.filter(v=>v[4]!=='fork');
 beat.flow=rand()<.5?1:-1;
 return beat;
}
function buildPhrase(leg){
 if(leg.duel)return migration(leg);
 if(leg.beats)return leg.beats;
 const {pattern:p,b,s,side,part,goal,pickup,flow,fusion}=leg;
 const r=random(leg.key+53),beats=[];
 const opening=!b&&!side&&s===0;
 const count=goal?15:(opening?17:12)+floor(r()*4);
 const period=1.08+r()*.62,offset=r()*PI;
 const stiff=p==='wind'||p==='pin'||(fusion&&part%3===1);
 const aim=(i,t)=>clamp(sin(period*t*TAU+offset)*2.19+cos(t*PI*3.1)*.87,-3.23,3.23)*flow;
 for(let i=0;i<count;i++){
  const t=i/(count-1),q=TAU*t;
  let x=aim(i,t),alt=.51+.27*cos(q+offset);
  let kind='ring',wind=0;
  const rush=sin(t*PI)**2;
  let speed=9+10*rush,seconds=2.13-.66*rush;
  if(p==='ladder'||p==='dive'){
   alt=.065+.86*(p==='dive'?(1+cos(PI*t))/2:(1-cos(PI*t))/2);
   if(alt<.14)kind='skim';
  }
  if(p==='slalom'){x=flow*2.63*sin(q*2.33);alt=.39+.149*sin(q*1.14);seconds+=.16}
  if(p==='vault'){alt=.075+.83*sin(PI*t)**2;x=2.51*cos(q+offset)*flow}
  if(p==='tide'||p==='shell'){
   alt=.053+.022*sin(q*2);
   if(p==='tide'&&i>=4&&i<8)alt+=.44*sin(PI*(i-4)/4);
   if(alt<=.12)kind='skim';
  }
  if(p==='bank'){x=flow*2.89*cos(q+offset);alt=.52+.37*sin(q+offset)}
  if(p==='thread'){x=flow*(i%6<3?-1.62:1.62);alt=.27+.42*(floor(i/3)%2)}
  if(p==='chase'){seconds=1.87-.62*rush;speed=13+10*rush;x*=.83;alt=.48+.16*cos(q*1.5)}
  if(p==='twins'&&i%3===1){kind='twin';x=flow*(1.54+r()*.87)}
  if(p==='stars'&&i>=3&&i<8){
   kind='star';speed=14+7*rush;seconds=i===3?1.77:.84;
   alt=.52+.28*cos(q);x=flow*(i-5)*.989;
  }
  if(goal){
   const cell=i%3;
   if(cell===0&&pickup)kind=pickup;
   if(cell===2)kind=goal;
   if(p==='note'){alt=.24+.119*[0,2,1,3,4,2,1][(i+b)%7];x*=.68}
   if(p==='bloom')alt=cell===0?.065:cell===1?.32:.57;
   if(p==='lamp')alt=cell===0?.72:cell===1?.53:.26;
   if(p==='egg'){x*=.65;alt=.5+.16*sin(t*TAU);seconds+=.27}
   if(p==='key')x=cell===0?-1.84*flow:cell===1?0:1.84*flow;
   if(p==='cargo')alt=.5+.24*sin(i*1.3);
   if(p==='feather')alt=.68+.18*cos(q*2);
   if(p==='shell'&&cell!==2)kind='skim';
  }
  if((stiff&&i%3===2)||kind==='pin'){
   wind=(floor(i/3)%2?-1:1)*flow*(.58+r()*.34);
   x*=.69;seconds=max(seconds,2.42);speed=15;
  }
  if(opening){
   // Teach carving a line first. Pip carries the small changes of height.
   alt=.349+.091*sin(q+offset);
   if(p==='thread')x=2.71*flow*sin(q*2.16+offset);
   if(kind!=='star'){seconds*=.812;speed*=1.16}
  }
  if(i===0){seconds=max(2.53,seconds);speed=8}
  if(i===count-1){seconds=max(seconds,2.15);speed=7}
  beats.push([x,alt,seconds,speed,kind,wind]);
 }
 return beats;
}
function course(id,x,alt,seed,part=0,route=''){
 const level=id==='free'?chapters.free:plan(chapters[id],part);
 const rng=random(id==='free'?seed+881:level.key),start={at:0,z:0,x,alt,speed:6,kind:'start'};
 const line=[];
 let last=start,rounds=0;
 function add([x,alt,duration,speed,kind='ring',wind=0]){
  // Cap the required lateral movement even when a crosswind changes sign.
  const dx=abs((x-wind*1.68)-(last.x-(last.wind||0)*1.68));
  const dt=max(duration,abs(alt-last.alt)*3.08,.49+dx*.284);
  const moving=kind==='feather'||kind==='ring'&&(level.pattern==='chase'||level.fusion&&line.length%5===1);
  const beat={x,alt,begin:last.at,at:last.at+dt,speed,kind,wind,moving};
  if(isRun(beat)){
   beat.direction=Math.sign(wind||x);beat.held=0;beat.inside=false;
   beat.rehearse=level.lesson==='wake'&&!line.some(isRun);
   beat.width=beat.rehearse?1.67:kind==='lee'?(level.boss?1.06:1.23):1.34;
   beat.required=dt*(level.boss?.576:level.b?.533:.479);
  }else if(isDodge(beat)){
   beat.width=2.714;
   beat.rehearse=level.lesson==='lightning';
  }
  if(moving){beat.ampX=.44+.32*rng();beat.ampY=alt<.2?0:.045;beat.phase=TAU*rng()}
  beat.z=last.z+segmentDistance(last,beat,1);line.push(beat);last=beat;
 }
 function more(origin){
  if(origin)last=origin;
  if(id==='free'){
   const dir=rng()>.5?1:-1;
   for(let i=0;i<9;i++){
    const z=(i+1)/9,a=sin(PI*z);
    add([sin(5*z)*dir*3,.46+.39*cos(4*z+rounds),1.99-.77*a,9+12*a]);
   }
  }else if(level.duel){
   for(const v of level.beats.slice(-7))add(v);
   if(level.branch)add([0,.43,5.2,5,'fork']);
  }else{
   // Repeat the supply and destination as a pair, never just the locked gate.
   for(const v of level.beats.filter(b=>b[4]===level.goal||level.pickup&&b[4]===level.pickup))add(v);
  }
  rounds++;
 }
 if(id==='free')more();
 else{
  level.beats=directFlight(level,buildPhrase(level),route);
  level.beats.forEach(add);
  if(level.branch)add([0,.43,5.2,5,'fork']);
 }
 return {level,start,line,more};
}
function target(item,t){
 if(isRun(item))return trialTarget(item,t);
 if(!item.moving)return item;
 const p=item.phase+1.61*(t-item.at);
 return {...item,x:item.x+item.ampX*sin(p),alt:item.alt+item.ampY*cos(p)};
}

function migration(l){
 const beats=[],rng=random(l.key+17),phase=rng()*TAU,d=l.flow;
 const dodge=l.duel==='dodge',race=l.duel==='race',n=dodge?15:race?21:18;
 for(let j=0;j<n;j++){
  const k=j/(n-1),angle=k*TAU;
  const fast=sin(k*PI)**2;
  let x=(2.15*sin(phase+angle*1.35)+.72*sin(angle*2.09))*d;
  let y=.48+.247*cos(angle+phase);
  let kind='ring',gust=0,dt=1.976-.71*fast;
  if(dodge){
   const attack=j%3===2;
   if(attack){
    kind='swoop';x=-Math.sign(beats[j-1][0]||d)*(1.667+.997*rng());
    dt=2.534-.226*fast;
   }
  }else if(race){
   dt=1.493-.42*fast;
   if(j%6===4)kind='spark';
   if(l.part>2&&j%6===2)gust=.52*d;
  }else{
   const sway=(l.part%3)+1;
   x=2.65*d*sin(phase+angle*(1.01+sway*.174));
   y=.47+.334*sin(phase+angle*(l.part%2?1.55:1));
   if(l.part%3===1)y=.079+.76*sin(k*PI)**2;
   if(l.part%3===2&&j%5===3)gust=-.46*d;
   if(l.part>=3&&j%5===4)kind='spark';
  }
  beats.push([x,y,j?dt:2.66,9+fast*(race?16:11),kind,gust]);
 }
 return beats;
}
