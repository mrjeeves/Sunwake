// One personal log, independent of quest legs, rooms and the world clock.
// Persist the pattern and earned beats, never positions, clocks or live input.
const rideCap=36,perLevel=3;
const pursuits={
 'sun-moth':[1,3,'Catch a moth directly on the trail.'],
 lantern:[1,3,'Light every wick without letting go early.'],
 bloom:[2,6,'Touch a bud in the landscape to open it.'],
 seal:[1,4,'Land a stamp in the heart of the gold.'],
 gust:[1,5,'Roll through every gust without a wrong turn.'],
 post:[2,6,'Deliver every letter to the right post on the first try.'],
 kite:[1,4,'Let go in the middle third of the gold.'],
 dew:[1,3,'Keep the drop in gold for one full second.'],
 rail:[1,1,'Balance in gold for one full second.'],
 owlets:[2,5,'Follow the gold ring for every invitation.'],
 bells:[2,5,'Ring one bell right in the center of the beat.'],
 stars:[2,5,'Catch a star by tapping its source in the scenery.']
};
function loadRideBook(){
 let data;
 try{data=JSON.parse(localStorage.getItem('sunwake-rideBook'))}catch{}
 const number=(n,max=1e8)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0;
 const book={games:{},pace:rideMode||number(data?.pace,3)||2,
  focus:rideBag.includes(data?.focus)?data.focus:null};
 // Older saves only have focus. Automatic game changes never replace this choice.
 book.lastSingle=book.focus||(rideBag.includes(data?.lastSingle)?data.lastSingle:null);
 for(const id of rideBag){
  const old=data?.games?.[id],part=old?.partial;
  const s=book.games[id]={wins:number(old?.wins),best:number(old?.best),gold:number(old?.gold),
   run:number(old?.run),streak:number(old?.streak)};
  if(Number.isSafeInteger(part?.seed)){
   s.partial={seed:part.seed,n:number(part.n,5),p:number(part.p,999),
    errors:number(part.errors),trick:part.trick===true,flair:number(part.flair,120)};
  }
 }
 const set=data?.set;
 if(rideBag.includes(set?.id)&&(!book.focus||book.focus===set.id))rideSet={id:set.id,done:number(set.done,rideRounds-1)};
 return book;
}
const rideBook=loadRideBook(),gameBadge=$('#activeGame');
function rideRank(id){return min(rideCap,1+floor(rideBook.games[id].wins/perLevel))}
function rideRecord(){
 const set=rideSet&&{id:rideSet.id,done:rideSet.done};
 return JSON.stringify({...rideBook,set});
}
function saveRideBook(){
 save('rideBook',rideRecord());
 paintGameBadge();
}
function owlGold(m){return m.flight?.[m.n]??(m.n%2?-m.dir:m.dir)}
function matchLit(m){return !m.hintAfter||m.elapsed>=m.hintAfter||g.bay?.threadFlight?.guide==='post'}
// Keep a beat clear for the letter to land or the bird to join us.
// Higher-level pilots have a moment to read the seal before the thread lights.
function spaceRideBeat(m){
 if(!m.rank)return;
 const gap=({post:1.18,owlets:1.1,bloom:.78,gust:1.03,'sun-moth':.66})[m.id];
 if(gap)m.rest=gap;
 if(m.id==='post')m.hintAfter=(m.elapsed||0)+gap+m.lookTime;
 if(m.id==='kite'&&m.lifts)m.center=m.lifts[m.n];
}
function beatName(m){
 return ({post:'Delivered',owlets:'Joining you',bloom:'In bloom',gust:'Clear skies'})[m.id]||'Caught';
}
function rideRelaxed(){return !!(rideMode&&g.bay?.threadFlight)}
function refreshRideGear(e){
 if(rideRelaxed())e.burst=e.rush=e.push=0;
 slowSwitch(e);controls.paintSwoop(e);
}
// Six flights of six levels. Increase length, timing and movement separately.
// Relaxed keeps the familiar keys and the widest timing windows.
function practiceGame(id,seed){
 const rank=rideRank(id),part=rideBook.games[id].partial;
 const level=rideLevel(id),hard=rideMode===3;
 const m=prepareGame(id,part?.seed??seed,hard,level);
 const stage=floor((rank-1)/6),skill=rideMode===1?0:(rank-1)/(rideCap-1);
 const [start,end]=pursuits[id];
 m.elapsed=0;
 m.rank=rank;m.seed=part?.seed??seed;
 m.goal=start+round((end-start)*stage/5);
 m.tempo=.64+.27*skill;
 m.width*=1.22-.26*skill;
 m.sway=skill>.29?(skill-.29)*.22:0;
 m.duration=(hard?2.65:2.1)+skill*1.8;
 const rng=random(m.seed+761);
 if(id==='post'){
  m.lookTime=skill*.95;
  m.hintAfter=m.lookTime;
  m.seq=Array.from({length:m.goal},()=>rng()<.5?-1:1);
  if(m.seq.every(d=>d===m.seq[0]))m.seq[1]*=-1;
 }
 if(id==='owlets'||id==='gust'){
  m.flight=Array.from({length:m.goal},(_,i)=>i>1&&skill>.32?rng()<.5?1:-1:i%2?-m.dir:m.dir);
 }
 if(id==='kite'&&skill>.15)m.lifts=Array.from({length:m.goal},()=>.65+(rng()-.5)*.36*skill);
 if(id==='stars'&&stage>=2){
  for(let i=1;i<m.lanes.length;i++){
   const prev=m.lanes[i-1];
   m.lanes[i]=prev&&skill<.6?0:prev? -prev:rng()>.5?-1:1;
  }
 }
 if(part){
  m.n=min(m.goal-1,part.n);m.p=part.p/1000;
  m.errors=part.errors;m.trick=part.trick;m.flair=part.flair;
  if(id==='stars')m.lanes=m.lanes.slice(m.n).concat(m.lanes.slice(0,m.n));
 }
 if(id==='gust')m.dir=m.flight[m.n];
 if(m.lifts)m.center=m.lifts[m.n];
 return m;
}
function keepGame(m){
 if(!m?.started||m.demo||m.caught!=null||m.seed==null)return;
 const s=rideBook.games[m.id];
 const partial={seed:m.seed,n:m.n,p:min(999,round(m.p*1000)),errors:m.errors||0,trick:!!m.trick,flair:m.flair||0};
 if(s.partial&&Object.keys(partial).every(k=>s.partial[k]===partial[k]))return;
 s.partial=partial;
 saveRideBook();
}
function stashRide(){keepGame(g?.bay?.threadFlight?.moth)}
function noteTrick(m){
 if(m.demo)return;
 // Accuracy, direct world picks and unaided reads count. No speed bonus.
 const aimed=['seal','kite','bells'].includes(m.id);
 const points=aimed?round(20*clamp(1-abs(m.value-m.center)/m.width)):
  m.direct||m.id==='stars'&&m.plucked!=null?15:m.id==='post'&&!matchLit(m)?10:0;
 m.flair=(m.flair||0)+points;
 switch(m.id){
  case 'sun-moth':case 'bloom':m.trick||=m.direct;break;
  case 'owlets':if(m.pressed!==owlGold(m))m.errors=(m.errors||0)+1;break;
  case 'seal':case 'kite':case 'bells':m.trick||=abs(m.value-m.center)<=m.width/3;break;
  case 'stars':m.trick||=m.plucked!=null;break;
 }
 m.direct=false;
}
function finishGame(m){
 const s=rideBook.games[m.id],rank=rideRank(m.id);
 m.earned=['post','gust','owlets','lantern'].includes(m.id)?!m.errors:!!m.trick;
 s.wins++;delete s.partial;
 s.run=m.errors?0:s.run+1;s.streak=max(s.streak,s.run);
 if(m.earned)s.gold++;
 const points=max(10,100+20*(m.goal||1)+5*(rank-1)+(m.flair||0)+(m.earned?80:0)-10*(m.errors||0));
 const record=points>s.best;
 s.best=max(s.best,points);
 const next=rideRank(m.id);
 m.reveal=next>rank?trailGames[m.id][0]+'   ·   Level '+next:
  (m.earned?'★  ':'')+points+(record?'   ·   Personal best':' points');
 m.finale=m.earned||rank!==next?2+floor((next-1)/6):0;
}
function gameIcon(c,id){
 const ctx=c.getContext('2d');ctx.clearRect(0,0,96,96);
 rideMedal(ctx,id,48,48,1.55);
}
function paintGameBadge(preview){
 const id=rideBook.focus||rideSet?.id||preview;
 const label='Active Game · '+(!rideMode?'Games off':id?trailGames[id][0]+' · Level '+rideRank(id):'Rotate games');
 if(gameBadge.title===label)return;
 gameBadge.title=label;gameBadge.setAttribute('aria-label',label);
 gameBadge.classList.toggle('scenic',!rideMode);
 gameBadge.querySelector('small').textContent=!rideMode?'Off':id?rideRank(id):'↻';
 gameIcon(gameBadge.querySelector('canvas'),id||'sun-moth');
}
paintGameBadge();
function choosePractice(id){
 if(rideBook.focus===id)return;
 stashRide();
 rideBook.focus=id;
 if(id)rideBook.lastSingle=id;
 if(id&&rideSet?.id!==id)rideSet=null;
 if(!rideMode||rideSet&&rideSet.id===g.bay.threadFlight?.moth?.id){
  saveRideBook();return;
 }
 setRideMode(rideMode);
}
function showRideBook(){
 if(!g.bay||paused||mode!=='fly'||!questRows.hidden||g.bay.trailScene)return;
 stashRide();
 releaseRide(g.bay.threadFlight?.moth);
 show('Active Game','Ride games','<section id="gameShelf"></section>',g.bay.threadFlight?'Back to ride':'Keep flying',resume,[]);
 const shelf=$('#gameShelf');
 const currentGame=()=>rideBook.focus||rideSet?.id||g.bay.threadFlight?.moth?.id||'sun-moth';
 function render(){
  const rotating=!rideBook.focus,selected=currentGame();
  const stats=rideBook.games[selected],partial=stats.partial;
  const rotation=rideSet?'Rotation · '+rideSet.done+'/5 wins':'Rotate every 5 wins';
  const status=!rideMode?'Scenic flight · Your progress is saved.':(rideBook.focus?'Stay with one game':rotation)+' · Relax at 30 m/s';
  const cards=rideBag.map(id=>{
   const rank=rideRank(id),s=rideBook.games[id],progress=rank===rideCap?1:(s.wins%perLevel)/perLevel;
   return '<button data-play="'+id+'" aria-pressed="'+(rotating||selected===id)+'" aria-current="'+(selected===id)+'" style="--ink:'+trailGames[id][5]+'">'+
    '<canvas width="96" height="96" aria-hidden="true"></canvas><strong>'+trailGames[id][0]+'</strong>'+
    '<small>Lv '+rank+(s.gold?'   ★ '+s.gold:'')+'</small><i style="--fill:'+progress*100+'%"></i></button>';
  }).join('');
  const scroll=$('#details').scrollTop;
  const game=practiceGame(selected,1);
  const saved=partial&&(partial.n||partial.p)?' · Saved '+(partial.p?min(99,round(partial.p/10))+'%':partial.n+'/'+game.goal):'';
  const at=rideRank(selected);
  shelf.innerHTML='<div class="gameSwitch"><button role="switch" aria-checked="'+!!rideMode+'">Games '+(rideMode?'on':'off')+'<i></i></button>'+
   '<button data-play="" aria-pressed="'+rotating+'">↻ Rotate<i></i></button></div>'+
   '<div class="gameStatus">'+status+'</div><div class="gameTiles">'+cards+'</div>'+
   '<div class="gameRecord" aria-live="polite"><strong>'+trailGames[selected][0]+' · Level '+at+' / '+rideCap+'</strong>'+
   '<small>'+(at===rideCap?'Mastered':(perLevel-stats.wins%perLevel)+(stats.wins%perLevel===perLevel-1?' win':' wins')+' to level up')+saved+'</small>'+
   '<div>'+rideHint(game)+'</div><div class="pursuit">★ '+pursuits[selected][2]+'</div>'+
   '<footer>Best '+stats.best+'　·　Clean streak '+stats.streak+'　·　Wins '+stats.wins+'</footer></div>';
  for(const tile of shelf.querySelectorAll('.gameTiles button'))gameIcon(tile.querySelector('canvas'),tile.dataset.play);
  $('#details').scrollTop=scroll;
 }
 shelf.onclick=ev=>{
  const btn=ev.target.closest('button');if(!btn)return;
  const id=btn.dataset.play;
  if(id==null)setRideMode(rideMode?0:rideBook.pace);
  else if(id)choosePractice(id);
  else choosePractice(rideBook.focus?null:rideBook.lastSingle||currentGame());
  render();
  shelf.querySelector(id==null?'[role=switch]':'[data-play="'+id+'"]').focus({preventScroll:true});
 };
 render();
}
gameBadge.addEventListener('click',showRideBook);
