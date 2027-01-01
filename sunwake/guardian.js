// The reading is the clock. Cue offsets are in hundredths of a second, aligned
// to the spoken words. A pause or a slow frame can never desynchronise the book.
const firstDelivery=(()=>{
 const book=$('#firstPost'),voice=$('#postVoice'),movie=$('#postMovie'),worldView=$('#world');
 const next=$('#postNext'),back=$('#postPrev'),skip=$('#postSkip'),play=$('#postPause'),mute=$('#postSound');
 const spread=book.querySelector('.postBook'),line=$('#postLine');
 const pages=[
  [0,'Whalesong Bay',
   'At eleven minutes past midnight, the whole of Whalesong Bay was asleep. Well, nearly the whole of it.',
   [67,80,118,151,190,283,292,335,348,416,445,467,612,731,775,790,822,834],857],
  [940,'Tansy',
   'In the old fig tree, a baby flying squirrel sneezed. Her name was Tansy!',
   [92,106,116,145,176,269,281,330,389,443,716,743,814,842],916],
  [2020,'A letter for every newborn',
   'And Mr Vellum sent a letter. A very special sort of letter. One that would welcome the little one, and look after her as she grew.',
   [140,223,258,360,389,398,603,616,665,790,825,836,975,1010,1025,1041,1093,1103,1131,1278,1299,1318,1351,1369,1470,1508],1570],
  [3664,'Vellum’s Post',
   'But tonight, every last letter already had somebody. So Mr Vellum took a fresh sheet of paper.',
   [106,142,257,291,334,429,467,494,689,721,757,844,863,870,910,951,959],1018],
  [4749,'A tickle of gold',
   'In one corner, he drew a little golden star. It tickled. That was how you woke up.',
   [69,85,122,213,229,265,270,305,375,559,575,771,795,813,913,931,968],1006],
  [5824,'The first fold',
   'You tried to rub the tickle off, and folded a corner. Then another. And suddenly, you had wings.',
   [127,139,166,177,198,206,242,314,326,372,379,508,579,730,747,836,849,866],943],
  [6844,'The old fig tree',
   'Off you flew, to Tansy’s window, with your very first delivery. And what were you to deliver? Yourself!',
   [81,114,137,205,218,279,371,382,402,437,474,655,735,772,780,806,821,987],1116],
  [8064,'A soft landing',
   'Mum opened the window. Tansy reached out, and rested one tiny paw on your star.',
   [86,175,230,244,384,437,476,557,578,620,670,715,796,819,846],901],
  [9014,'Three little notes',
   'Then, from the bay, came three little notes. One small ear twitched. Once. Twice. Three times.',
   [72,139,163,172,254,282,340,380,734,769,823,870,1018,1135,1247,1288],1379],
  [10440,'Mum’s errand',
   'Mum knew that voice. It was Pip, the little whale. She asked you to fly down to the shallows, and see if he was all right.',
   [72,168,204,228,356,371,392,493,514,566,726,748,812,883,897,958,1009,1020,1031,1161,1178,1253,1268,1287,1310,1340],1406]
 ];
 const icons={
  pause:'M7 5v14M17 5v14',play:'M6 4l13 8-13 8z',
  speaker:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6M22 9l-6 6'
 };
 function button(el,name,label){
  el.setAttribute('aria-label',label);el.title=label;
  el.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
 }
 let shot,replay,stopped,unvoiced,turning,words,lit,returnTo;
 function controls(){
  button(play,stopped?'play':'pause',stopped?'Resume story':'Pause story');
  mute.disabled=unvoiced;
  button(mute,voice.muted||unvoiced?'muted':'speaker',unvoiced?'Read along':voice.muted?'Hear narration':'Mute narration');
 }
 // Freeze just the outgoing spread. Redraw immediately before copying the
 // canvas because WebGL discards its back buffer between animation frames.
 function turnSheet(forward){
  turning?.cancel();
  draw();
  const past=document.createElement('div');
  past.className='postPast';past.setAttribute('aria-hidden','true');
  for(const page of spread.children){
   const copy=page.cloneNode(true);
   for(const node of copy.querySelectorAll('[id]'))node.removeAttribute('id');
   past.append(copy);
  }
  const still=past.querySelector('canvas');
  still.width=worldView.width;still.height=worldView.height;
  still.getContext('2d').drawImage(worldView,0,0);
  spread.append(past);
  const flips=[];
  const flat='rotateY(0deg)',edge='rotateY('+(forward?-90:90)+'deg)';
  function flip(el,angles){
   flips.push(el.animate(angles.map(transform=>({transform,filter:transform===flat?'brightness(1)':'brightness(.78)'})),
    {duration:620,easing:'ease-in-out',fill:'both'}));
  }
  if(matchMedia('(max-aspect-ratio:1/1)').matches){
   // A single page fills a phone in portrait.
   past.style.transformOrigin=forward?'left':'right';
   flip(past,[flat,edge]);
  }else{
   const outgoing=forward?past.lastElementChild:past.firstElementChild;
   const incoming=forward?spread.firstElementChild:spread.children[1];
   incoming.classList.add('postIncoming');
   // The print on the front and the live view on the back share a hinge.
   // At the halfway point the turning leaf is exactly edge-on.
   flip(outgoing,[flat,edge,edge]);
   const other='rotateY('+(forward?90:-90)+'deg)';
   flip(incoming,[other,other,flat]);
  }
  const turn=turning={
   pause:()=>flips.forEach(f=>f.pause()),
   resume:()=>flips.forEach(f=>{if(f.playState==='paused')f.play()}),
   cancel(){
    past.remove();
    spread.querySelector('.postIncoming')?.classList.remove('postIncoming');
    flips.forEach(f=>f.cancel());
    turning=null;
   }
  };
  Promise.all(flips.map(f=>f.finished)).then(()=>{if(turning===turn)turn.cancel()},()=>{});
 }
 function turn(i){
  const [,,text]=pages[i],old=shot.page;
  if(old>=0&&!quiet)turnSheet(i>old);
  shot.page=i;
  const bezel=movie.parentElement,round=i===1||i>=7;
  if(bezel.classList.contains('roundWindow')!==round){
   bezel.classList.toggle('roundWindow',round);
   if(old>=0)world.resize();
  }
  $('#postCaption').textContent=pages[i][1];
  $('#postNumber').textContent=['I','II','III','IV','V','VI','VII','VIII','IX','X'][i];
  back.disabled=!i;
  next.setAttribute('aria-label',i===pages.length-1?replay?'Return to title':'Begin flight':'Next page');
  line.replaceChildren();
  line.classList.toggle('long',text.length>125);
  words=text.split(' ').map((s,k)=>{
   const el=document.createElement('span');
   if(k)line.append(' ');
   if(!k){
    const cap=document.createElement('b');cap.textContent=s[0];el.append(cap,s.slice(1));
   }else el.textContent=s;
   line.append(el);
   return el;
  });
  lit=-1;
 }
 function pose(cs){
  const i=pages.findLastIndex(([at])=>at<=cs);
  if(shot.page!==i)turn(i);
  const [start,,,cues,last]=pages[i],t=cs-start;
  const k=t>=last?cues.length:cues.findLastIndex(a=>a<=t);
  if(k!==lit){
   for(let j=0;j<words.length;j++)words[j].className=j===k?'lit':j<k?'read':'';
   lit=k;
  }
  shot.t=t*.01;shot.progress=clamp(t/last,0,1);
  const e=g.coast,[x,s]=wonderSurvey[0][0],u=shot.progress;
  if(i>6){
   Object.assign(e,nurseryApproach(),{bank:0});
  }else if(i===6){
   const a=nurseryApproach(),curve=ramp(0,.95,u),land=ramp(.46,.94,u);
   e.x=mix(x+2.7*sin(u*TAU),a.x,land);
   e.s=mix(s-34,a.s,1-(1-curve)**1.35);
   e.y=e.target=mix(26+2*sin(PI*u),a.y,land);
   e.heading=PI+.24*sin(u*PI*1.6)*(1-land);
   e.bank=-.21*cos(u*PI*3)*(1-land);
  }else if(i>=2){
   Object.assign(e,g.bay.byId[vellumPost].shop.p,{heading:PI,bank:0});
  }else Object.assign(e,shot.start);
  e.chart.update(e);
 }
 function narrate(){
  if(unvoiced||stopped)return;
  const active=shot;
  voice.play().catch(err=>{
   if(active!==shot||stopped||err.name==='AbortError')return;
   // An embedded browser may block speech until its own play gesture.
   if(err.name==='NotAllowedError'){pause(true);return}
   unvoiced=true;controls();
  });
 }
 function pause(on){
  stopped=on;
  if(on){voice.pause();turning?.pause()}else{turning?.resume();narrate()}
  controls();
 }
 function seek(i){
  if(i>=pages.length){finish();return}
  if(i<0)return;
  shot.clock=pages[i][0];
  if(!unvoiced)voice.currentTime=shot.clock/100;
  pose(shot.clock);draw();
 }
 function begin(again=false){
  if(book.open||mode!=='home'||roomFlight.drop?.current)return;
  if(teaWindow.open){teaVisit=null;teaWindow.close()}
  const [x,s]=wonderSurvey[0][0];
  shot={start:{x,s:s-92,y:43,heading:0},page:-1,clock:0};
  replay=again;stopped=false;unvoiced=false;voice.muted=!sound;
  skip.textContent=again?'Close book':'Skip story';
  returnTo=worldView.nextSibling;
  movie.append(worldView);book.showModal();controls();
  bayStart(true,0,null,null,shot);
  pose(0);world.resize();draw();prev=0;
  play.focus({preventScroll:true});voice.currentTime=0;narrate();
 }
 function dismiss(){
  if(!book.open)return;
  voice.pause();turning?.cancel();book.close();
  returnTo.before(worldView);shot=null;
  if(g.bay?.firstPost){g=fresh();useSea(0);setMode('home')}
  world.resize();prev=0;volume(false);
 }
 function finish(){
  dismiss();
  if(replay){$('#tea').focus({preventScroll:true});draw();return}
  bayStart(true,0,null,{nursery:true,phase:182.75});
 }
 function step(dt){
  if(stopped||document.hidden)return;
  const before=shot.clock;
  shot.clock=unvoiced?shot.clock+dt*100:voice.currentTime*100;
  if(unvoiced?shot.clock>=11960:voice.ended){finish();return}
  const ring=pages[2][0]+32;
  if(before<ring&&shot.clock>=ring&&!voice.muted&&!unvoiced)bell(7);
  pose(shot.clock);
  g.coast.age+=dt;g.t+=dt;g.bay.grassTime+=dt;
 }
 function drawPage(a){
  c.clearRect(0,0,w,h);world.draw(a);
 }
 play.onclick=()=>pause(!stopped);
 mute.onclick=()=>{voice.muted=!voice.muted;controls()};
 next.onclick=()=>seek(shot.page+1);
 back.onclick=()=>seek(shot.page-1);
 skip.onclick=finish;
 book.oncancel=e=>{e.preventDefault();dismiss();draw();$('#go').focus({preventScroll:true})};
 book.onkeydown=e=>{
  e.stopPropagation();
  if(e.repeat&&[' ','Enter'].includes(e.key))e.preventDefault();
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();seek(shot.page+(e.key==='ArrowRight'?1:-1));
  }else if(e.key===' '){e.preventDefault();if(!e.repeat)pause(!stopped)}
 };
 book.onkeyup=e=>e.stopPropagation();
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&book.open)pause(true)});
 $('#postReplay').onclick=()=>begin(true);
 return {begin,dismiss,step,draw:drawPage,get open(){return book.open},get playing(){return !stopped}};
})();
