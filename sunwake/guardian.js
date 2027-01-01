// First Post. The painted pages frame one short guided flight in Suncrown.
// The flight borrows the live city and glider, never a pilot's saved journal.
const firstDelivery=(()=>{
 const book=$('#firstPost'),next=$('#postNext'),skip=$('#postSkip');
 const pages=[
  ['Vellum','Vellum’s Post  ·  Foxglove Lane','One more light',
   'A window lights up in the little kingdom on Mr Vellum’s desk. He dips his pen. As he draws the last point of a star, you feel the nib.',
   'Lift a corner'],
  ['Vellum','Mr Vellum','“Oh, hello.”',
   '“A little flying squirrel was born tonight. Every letter here already has somebody to look after. So I’ve made her a new one. How are you at flying?”',
   'Try a fold'],
  ['Fig','Mr Vellum','“There. Wings!”',
   '“See the round window in the old fig tree at the end of Royal Road? Go and say hello. I expect she’s as new at this as you are.”',
   'Fly to the window'],
  [null,'Whalesong Bay  ·  The old fig tree','A very small sneeze',
   'It comes from the open window. Someone inside whispers, “Bless you.”',
   'Land on the sill'],
  ['Tansy','The nursery  ·  Eleven minutes past midnight','Her name is Tansy.',
   'She’s eleven minutes old. Mum tucks the quilt around her. One small paw slips out and settles on your star.',
   'Stay a moment'],
  ['Tansy','Mum','“Did you see that?”',
   'Three low notes drift in from the bay. Tansy’s ear lifts once for each one. “She’s been doing that all night,” Mum whispers. “All eleven minutes of it.”',
   'Listen for the answer'],
  ['Tansy','Mum','“Would you go and see?”',
   'The call comes again. Nothing answers. “I think someone’s looking for their mum. Will you find out who it is, and come back and tell us?”',
   'Find the little whale']
 ];
 let page=0,replay=false,flight;
 function showPage(i){
  page=i;
  const [image,address,title,line,action]=pages[i];
  book.classList.remove('gliding');
  book.classList.toggle('atWindow',!image);
  book.setAttribute('aria-labelledby','postTitle');
  for(const img of book.querySelectorAll('img'))img.hidden=img.id!=='post'+image;
  $('#postAddress').textContent=address;
  $('#postTitle').textContent=title;
  $('#postLine').textContent=line;
  next.textContent=replay&&i===pages.length-1?'Close the story':action;
  next.focus({preventScroll:true});
  if(i===5||i===6)whaleCall();
 }
 function begin(again=false){
  if(book.open||mode!=='home'||roomFlight.drop?.current)return;
  replay=again;
  if(teaWindow.open){teaVisit=null;teaWindow.close()}
  skip.textContent=again?'Back to title':'Skip opening';
  listen();book.showModal();showPage(0);
 }
 function release(){if(flight){flight.keys.clear();flight.drag=null}}
 function endGlide(){
  if(!flight)return;
  flight=null;
  // Only the temporary scene belongs to this book. A room may take over.
  if(g.bay?.firstPost){g=fresh();useSea(0);setMode('home')}
 }
 function dismiss(){
  if(!book.open)return;
  endGlide();book.close();prev=0;volume(false);
 }
 function finish(){
  dismiss();
  if(replay){$('#tea').focus({preventScroll:true});return}
  bayStart();
 }
 function glide(){
  const [x,s]=wonderSurvey[0][0];
  // Take off above the middle of Royal Road beside the shop. The current
  // keeps us clear of the eaves and brings a first-time pilot home safely.
  const start={x,s:s-32,y:25,heading:PI};
  flight={start,sill:nurserySill(),progress:0,offset:0,aim:0,keys:new Set(),drag:null,
   lights:[1.72,-1.86,1.36].map((side,i)=>({x:x-side,s:start.s-25-32*i,y:25,lit:false}))};
  book.classList.add('gliding');
  book.setAttribute('aria-labelledby','postGuide');
  book.focus({preventScroll:true});
  bayStart(true,0,null,null,flight);
  prev=0;
 }
 function step(dt){
  const f=flight,e=g.coast;
  if(f.arrived||document.hidden)return;
  const stop=f.start.s-f.sill.s-5.7;
  f.progress=min(stop,f.progress+dt*mix(11.8,4,ramp(99,stop,f.progress)));
  const d=f.progress;
  const left=f.keys.has('a')||f.keys.has('arrowleft'),right=f.keys.has('d')||f.keys.has('arrowright');
  if(left||right)f.aim=clamp(f.aim+(right-left)*dt*5,-2.65,2.65);
  f.offset+=(f.aim-f.offset)*(1-exp(-dt*4.7));
  const landing=ramp(84,stop,d);
  e.bank=clamp((f.aim-f.offset)*.23,-.32,.32)*(1-landing);
  e.heading=PI+.29*ramp(64,95,d)*ramp(stop,100,d);
  e.x=mix(f.start.x-f.offset,f.sill.x,landing);e.s=f.start.s-d;
  e.y=e.target=mix(f.start.y,f.sill.y,landing);
  e.age+=dt;g.t+=dt;g.bay.grassTime+=dt;
  e.chart.update(e);
  for(const light of f.lights)if(!light.lit&&abs(e.s-light.s)<1.6&&abs(e.x-light.x)<1.08){
   light.lit=true;bell(4+f.lights.indexOf(light));
  }
  if(d>=stop){f.arrived=true;release();showPage(3)}
 }
 function draw(a){
  c.clearRect(0,0,w,h);world.draw(a);
  for(const light of flight.lights){
   const p=world.locate(light);
   if(p.depth<1||light.s>g.coast.s+1)continue;
   const r=clamp(h*.21/p.depth,6,23);
   c.save();c.shadowBlur=2*r;c.shadowColor='#ffb326';
   star(p.x,p.y,r,light.lit?'#fff':'#ffdb74',0);star(p.x,p.y,r*.54,'#fffce5',0);
   c.restore();
  }
 }
 next.onclick=()=>{
  if(page===2)glide();
  else if(page===3){endGlide();showPage(4)}
  else if(page===pages.length-1)finish();
  else showPage(page+1);
 };
 skip.onclick=finish;
 book.oncancel=e=>{e.preventDefault();dismiss();$('#go').focus({preventScroll:true})};
 book.onkeydown=e=>{
  e.stopPropagation();
  const key=e.key.toLowerCase();
  if(e.repeat&&[' ','enter'].includes(key))e.preventDefault();
  if(flight&&['arrowleft','arrowright','a','d'].includes(key)){
   e.preventDefault();flight.keys.add(key);
  }
 };
 book.onkeyup=e=>{e.stopPropagation();flight?.keys.delete(e.key.toLowerCase())};
 book.onpointerdown=e=>{
  if(!flight||flight.arrived||e.target===skip)return;
  book.setPointerCapture(e.pointerId);flight.drag=e.pointerId;
  flight.aim=clamp(6*(e.clientX/w-.5),-2.65,2.65);
 };
 book.onpointermove=e=>{
  if(flight?.drag===e.pointerId)flight.aim=clamp(6*(e.clientX/w-.5),-2.65,2.65);
 };
 book.onlostpointercapture=()=>{if(flight)flight.drag=null};
 $('#postReplay').onclick=()=>begin(true);
 return {begin,dismiss,step,draw,release,get open(){return book.open},get flying(){return !!flight}};
})();
