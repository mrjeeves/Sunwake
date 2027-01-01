// A keeper belongs to a building, not to the camera. All measurements use
// the actual deck and lot orientation, including the back row in the keep.
const firstNames=['Miri','Jun','Tala','Pico','Esme','Ollie','Rin','Beau','Mina','Theo','Aiko','Suki','Noa','Paz','Kiko','Uma','Rue','Wren','Tom','Cora','Vivi','Iris','Ben','Finn','Penny','Jia','Rory','Alma','Sage','Fio','Yuki','Pipkin'];
const errandCards=[
 ['The lost address','Someone sent a letter to “the house that smells like cinnamon.” Could you ask the baker?','That’s us! It’s my sister’s first recipe. Take this thank-you bun back.','A warm bun for my mailbag! Come back for the first post tomorrow.'],
 ['A quiet corner','My regulars linger after the last pot of tea. Could you borrow a good story for them?','This one is about a paper bird who didn’t know she could fly. Mind the binding!','I’ll read the first chapter to the night shift. There’s a place for you by the window.'],
 ['Breakfast express','My first batch is for the early train. Please bring this basket to the post office.','Just in time! The conductor left a ribbon for the baker. Can you take it back?','A blue ribbon! I’ll tie it to the bread basket for tomorrow.'],
 ['The pressed blossom','A flower slipped from this book. I think it belongs to the tea shop. Would you check?','My first cherry blossom! I’ve kept it for years. Take this little bookmark in return.','A bookmark stitched with petals. That’s going into my favourite book.']
];
// A small exchange with a real town shop. Use the existing order and
// reply slots so a delivery can resume after a reload or a fleet handoff.
// Destination trade, title, offer, reply, homecoming.
const countryCards=[
 [3,'A cup for the reader','A traveller left a bookmark in the sugar bowl. Will you take it to the bookseller?','My sister folds these little boats. Here’s the other half of her map.','Oh! Together they show the table where she used to sit. I’ll keep it free.'],
 [0,'The scent of home','This loaf is addressed to a nose. Could the postkeeper find its owner?','I know that nose. It waits on the platform every morning. Take the baker this pawprint.','Three little toes in the flour. Our apprentice made it home.'],
 [0,'A warm address','A mitten came down with the snow. The postkeeper might recognise the stitching.','I know this pattern. Could you take its twin back to the lodge?','They fit the little mouse who sweeps my steps. She’s been wearing socks on her paws.'],
 [2,'Salt for sweet','Will you bring this smoked trout to the baker? It’s our half of a picnic.','Here are the rolls. I tucked in one the size of a thimble.','Just right for our youngest guest. He can carry it himself this year.'],
 [1,'The smallest tin','The tea shop ordered one grain of cardamom. Would you ask why?','One grain scents a whole pot for a dormouse. Bring this tiny cup back.','I can hear a little whistle in it. Someone is already making tea!'],
 [1,'A book that hums','This songbook only opens in steam. Could the teahouse try it?','The pages sang while the kettle boiled. I copied the last verse on a napkin.','A lullaby for a cave. That explains why the stalactites went quiet.'],
 [2,'First light','Our bees woke before the sun. Take the first jar to the baker, will you?','They beat the morning train! Bring them a handful of poppy seeds.','I’ll sow them by the gate. Next spring the bees can choose their breakfast.'],
 [3,'The missing star','One star has gone missing from my chart. Will you show it to the bookseller?','It slipped into a bedtime story. Take this tracing back to the café.','There it is, asleep in the margin. We can leave it there until dark.'],
 [0,'Low tide','A tiny brass bell washed up. The postkeeper knows the sound of every boat.','The mail skiff! Bring this length of blue cord so we can hang it up again.','Now when the river rises, the jetty will ring for us.'],
 [0,'A thread of sky','This ball of wool keeps rolling north. Take it to the post office before it gets away.','It’s homing yarn. Tie the end to this spool and fly it back.','The line points to a nest in the clouds. I think somebody needs a blanket.'],
 [2,'The Little Kettle','A field mouse asked for a birthday cake that fits inside a teacup. Take this cup to the baker.','It fits! Please fly gently. There’s a strawberry balancing on top.','She’s invited the whole meadow. Good thing the baker sent a bag of crumbs too.'],
 [3,'Seeds on paper','These foxglove seeds came wrapped in half a poem. Ask the bookseller for the last line.','The last line says to plant the page. Here’s the matching half.','There are seeds in the ink! I’ll plant them in the order the words go.'],
 [1,'Three thirsty swallows','The swallows flew all night. Could you ask the teahouse for something to warm them?','Three drops of ginger tea in three acorn caps. Keep them upright!','They drank in perfect time. Now they’re singing in rounds.'],
 [2,'The blue basket','A little blue basket comes back empty every morning. Will you ask the baker who carries it?','Follow the crumbs! I’ve tucked a floury feather under the handle.','A robin has been feeding the nest above my door. I’ll put out a saucer too.']
];
function openShops(v,r){
 const stores=v.stores=[];
 function add(id,trade,p,heading,A,B,deck,area,name,label,lot,slot,specialty){
  const n=stores.length,seed=(r.id*53+n*13+floor(n/32)*7)%997;
  const keeper=id===vellumPost?'Mr Vellum':firstNames[seed%firstNames.length];
  let site=v.byId[id];
  if(!site){
   site={id,kind:'vista',layer:'addresses',way:'shop',name,label,who:'star',
    hint:'Come inside and meet '+keeper+'.',entry:{x:p.x-(A+2.3)*sin(heading),s:p.s-(A+2.3)*cos(heading),y:p.y,heading}};
   site.points=[{...p,angle:heading,site,index:0}];v.byId[id]=site;
  }
  const store={site,id,name:site.name,trade,p,heading,A,B,deck,area,seed,keeper};
  store.room=shopInterior(store,r.id,lot,slot,specialty);
  store.figure={...store.room.stops[0],height:area<0?2.57:3.19};
  store.rounds=workRounds(store.room.seed,store.figure.height,store.room.stops);
  if(id===vellumPost){
   // His place at the writing desk replaces the usual pacing shopkeeper.
   Object.assign(store.figure,store.room.stops[1],{height:.993*store.room.desk.scale});
   store.errand=['A little cinnamon','Ah, my little letter. This envelope needs a nose. Can you find the bakery that smells of cinnamon?','Our first recipe! Take Mr Vellum a bun for his tea.','Half for now. Half for the journey. How’s our little flying squirrel?'];
  }
  stores.push(store);site.shop=store;
  site.hint=keeper+' · '+site.name+'. Fly through the doorway and talk inside.';
 }
 if(!r.id)for(const l of crownLots()){
  const id='crownDoor'+l.index,a=v.byId[id],p=a.points[0],rear=l.end;
  add(id,l.index%4,p,a.entry.heading,(rear?l.depth:l.w)/2,(rear?l.w:l.depth)/2,p.y-2.69,-1,null,null,l,l.index);
 }
 for(const [i,t] of r.towns.entries())for(const [j,l] of t.lots.entries()){
  const trade=(j+i+r.id)%4,deck=hallDeck(t,l),p=townWorld(t,l.x,l.z,deck+3.3);
  const id=j?'store'+i+'_'+j:'localDoor'+i;
  add(id,trade,p,t.angle+l.angle+l.d*PI/2,l.depth*townScale/2,l.width*townScale/2,deck,i,signs[(i*3+r.id+floor(j/4))%signs.length]+' '+trades[trade],t.name,l,j);
 }
 let counter=0;
 for(const [i,[x,s,y,angle,kind]] of postRoads[r.id].lots.entries()){
  if(kind!=='shop')continue;
  const key='countryLot'+i,p=v.byId[key].points[0],index=counter?9+counter:r.id;
  counter++;
  const trade=[1,2,0,2,1,3,2,1,0,2,1,3,1,2][index];
  const specialty=[null,null,'wool','fish','spice',null,'farm','stars','candles','wool'][index];
  add(key,trade,p,-angle,4.8,6.85,y+.39,-2,null,null,null,i,specialty);
  const counterSite=stores.at(-1);counterSite.card=countryCards[index];
  counterSite.site.hint='Meet '+counterSite.keeper+' under the striped awning. '+counterSite.card[1]+' starts here.';
 }
 const post=v.bellPost?.post;
 if(post){
  const {figure:f}=post;
  post.counter={...f};
  post.rounds=workRounds(post.seed+740,f.height,[-1,0,1].map(k=>({
   x:f.x+(k?.19:0),s:f.s+k*(1.39+.086*(post.seed%5)),y:f.y,yaw:k===1?PI/2:-PI/2,work:!!k})));
 }
 v.log.favours??={};
 if(v.log.order&&(!v.byId[v.log.order.from]?.shop||!v.byId[v.log.order.to]?.shop))delete v.log.order;
}
function shopAt(v,e){
 if(!v?.stores||e.coach||v.trainView)return;
 for(const a of v.stores){
  const x=e.x-a.p.x,s=e.s-a.p.s;
  if(abs(x)>13||abs(s)>13||e.y<a.deck||e.y>a.deck+(a.area<0?5.76:8.1))continue;
  const u=sin(a.heading),q=cos(a.heading);
  if(abs(x*u+s*q)<a.A-.12&&abs(x*q-s*u)<a.B-.1)return a;
 }
}
function parcelStop(v){
 const job=v.log.order;
 return job?v.byId[job.back?job.from:job.to]:null;
}
function shopChat(v,a){
 const e=g.coast,job=v.log.order,to=parcelStop(v),here=to?.id===a.id,done=!!v.log.favours[a.id];
 const origin=job?v.byId[job.from].shop:a;
 const card=origin.errand||origin.card?.slice(1)||errandCards[origin.trade];
 const distance=b=>hypot(b.p.x-a.p.x,b.p.s-a.p.s);
 // Keep ordinary neighbourhood errands local, but prefer a shop across
 // the market to the next stall. Existing parcels retain their exact address.
 const partners=!job&&!done?v.stores.filter(b=>a.card?b.area>=0&&b.trade===a.card[0]:b.area===a.area&&b.trade===(a.trade+2)%4):[];
 const target=a.card?0:44+a.seed%33;
 const partner=partners.sort((u,w)=>abs(distance(u)-target)-abs(distance(w)-target))[0];
 const unlocked=read('lanternInk'),gift=unlocked?'12 sparks':'12 sparks and a Lantern silk wing trail';
 const returning=here&&job.back;
 let line=here?card[returning?3:2]:job?'You have a parcel for '+to.shop.keeper+' at '+to.name+'. I can mark the door for you.':done?card[3]:card[1];
 const next=here?(returning?null:v.byId[job.from]):job?to:partner?.site;
 const title=here?returning?'Welcome back':'Special delivery':job?'On the way':done?'A familiar face':card[0];
 const button=here?returning?'Collect reward':'Take the reply':job?'Mark the door':done?'Keep flying':'Take the parcel';
 controls.stopFlight();e.speed=e.sideSpeed=0;e.reverse=false;
 function act(){
  if(g.bay!==v||!next&&!returning){resume();return}
  if(returning){
   v.log.favours[a.id]=1;delete v.log.order;
   g.score=v.log.spark=(v.log.spark||0)+12;score();
   if(!unlocked){save('lanternInk',1);trailIndex=trailNames.indexOf('Lantern silk');save('wingTrail',trailIndex)}
   if(v.pin===a.site)v.pin=null;
   bell(7);flyReceipt(v,unlocked?'✦ 12 sparks':'Lantern silk unlocked',true);
   const p=stage();scatter(p.x,p.y,'#ffd886',17,u*.18);
  }else{
   if(!job)v.log.order={from:a.id,to:next.id,back:false};
   else if(here)job.back=true;
   markQuest(v,next);v.course=null;v.pilot=null;
   bell(4);baySay('star',(here?'Return to ':'Deliver to ')+next.shop.keeper+' · '+next.name,4,next);
  }
  storeBay();resume();draw();
 }
 show(a.keeper+' · '+a.name,title,'<div class="request counterTalk"><canvas width="112" height="112"></canvas><div><p></p><strong></strong></div></div>',button,act,done&&!job?[]:[['Later',resume]]);
 const box=$('#details .counterTalk');
 box.querySelector('p').textContent=line;
 box.querySelector('strong').textContent=next?'✉  '+next.name+'  ·  '+next.shop.keeper:done?'✓ Shop stamp earned':'✦  '+gift;
 paintKeeper(box.querySelector('canvas'),a);
}
function paintKeeper(el,a){
 const k=el.getContext('2d'),{species}=a.id===vellumPost?{species:5}:wardrobe(a.seed,a.trade);
 const pic=booksOfPaint[3];
 k.clearRect(0,0,112,112);
 k.save();k.fillStyle='#ffd580';
 k.beginPath();k.arc(56,56,55,0,TAU);k.fill();
 k.beginPath();k.arc(56,56,52,0,TAU);k.clip();
 if(pic.naturalWidth){
  const size=pic.naturalWidth/3;
  k.drawImage(pic,species%3*size,floor(species/3)*size,size,size,1,1,110,110);
 }else{
  k.fillStyle='#382b46';k.fill();k.fillStyle='#ffdc89';k.font='44px serif';k.fillText('✦',37,71);
  if(!pic.complete)pic.addEventListener('load',()=>{if(el.isConnected)paintKeeper(el,a)},{once:true});
 }
 k.restore();
}
