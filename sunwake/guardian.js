// The reading is the clock. Cue offsets are in hundredths of a second, aligned
// to the spoken words. A pause or a slow frame can never desynchronise the book.
const firstDelivery=(()=>{
 const book=$('#firstPost'),voice=$('#postVoice'),movie=$('#postMovie'),worldView=$('#world');
 const next=$('#postNext'),back=$('#postPrev'),skip=$('#postSkip'),play=$('#postPause'),mute=$('#postSound');
 const leaf=book.querySelector('.postTurn'),line=$('#postLine');
 const pages=[
  [0,'Whalesong Bay',
   'At eleven minutes past midnight, the whole of Whalesong Bay was asleep. Well, nearly the whole of it.',
   [67,80,118,151,190,283,292,335,348,416,445,467,612,731,775,790,822,834],857],
  [940,'Tansy',
   'In the old fig tree, a baby flying squirrel sneezed. Her name was Tansy.',
   [92,106,116,145,176,269,281,330,389,443,714,734,847,878],978],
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
   'Off you flew, to Tansy’s window, with your very first delivery. And what were you to deliver? Yourself.',
   [83,110,127,174,188,250,332,343,357,388,433,619,640,718,750,785,798,1011],1136]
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
 function turn(i){
  const [,,text]=pages[i],old=shot.page;
  shot.page=i;
  if(old>=0&&!quiet){
   turning?.cancel();
   const frames=[{transform:'rotateY(0deg)',opacity:0},{transform:'rotateY(-36deg)',opacity:1,offset:.17},
    {transform:'rotateY(-145deg)',opacity:1,offset:.8},{transform:'rotateY(-180deg)',opacity:0}];
   turning=leaf.animate(frames,{direction:i<old?'reverse':'normal',duration:590,easing:'ease-in-out'});
  }
  $('#postCaption').textContent=pages[i][1];
  $('#postNumber').textContent=['I','II','III','IV','V','VI','VII'][i];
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
  if(i===6){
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
  if(on){voice.pause();turning?.pause()}else{turning?.playState==='paused'&&turning.play();narrate()}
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
  if(!unvoiced&&voice.ended||unvoiced&&shot.clock>=8064){finish();return}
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
