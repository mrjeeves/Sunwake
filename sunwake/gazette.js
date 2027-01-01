// Local place coordinates are shared by relief, models, landing approaches,
// field notes and the swept pickups. The old launch sites stay where they were.
const wonderSurvey=[
 [[374,502],[74,-228],[-76,412],[-406,-108],[-246,-478],[384,102]],
 [[-376,502],[14,-78],[-346,102],[384,92],[224,-418],[24,532]],
 [[-356,482],[324,202],[124,-368],[-356,-228],[44,522],[-466,122]],
 [[364,492],[204,-138],[-236,-68],[-66,-438],[-86,442],[-466,-398]],
 [[374,-198],[64,-88],[-196,252],[334,212],[-326,-298],[124,-518]],
 [[-356,492],[224,-88],[-206,82],[-186,-408],[404,272],[44,532]],
 [[364,492],[-56,-38],[-156,352],[404,92],[114,-408],[-476,-258]],
 [[-326,-408],[44,-58],[-266,202],[74,-458],[124,472],[424,-258]],
 [[-116,-438],[-236,-98],[254,92],[-46,512],[404,-418],[454,452]],
 [[-376,512],[274,-68],[-366,112],[44,-438],[364,332],[24,542]]
];
// Place, construction, memory on the back of the postcard.
const gazette=[
 [
 ['Suncrown Castle','castle','On coronation day the gates were left open for a little whale. They have stayed open ever since.'],
 ['The last sky ferry','ship','Two tickets in a pocket. One for a child, one for the moon.'],
 ['First Flight School','mill','The students here learn to fall before they learn to fly.'],
 ['The whale bones','ribs','These white ribs once held the biggest song in Whalesong Bay.'],
 ['The wayward compass','orbit','Its needle points to the last place someone missed you.'],
 ['Seabird Baths','lotus','Pip splashed the bathkeeper from three streets away.'],
 ['Apricot Arcade','market','Each stall sends its first apricot of spring to the palace kitchens.'],
 ['The royal aerodrome','dock','Our very first mail flight left this pier on a paper wing.'],
 ['The hidden stacks','library','Pressed between the pages of a sea atlas, a perfectly dry feather.'],
 ['The Queen’s rosery','garden','Even in midwinter there is one rose for every letter sent home.'],
 ['The noon bell','bell','A tiny paw print on the bell belongs to the clockmaker’s daughter.']
 ],
 [
 ['The Thousand Eaves','temple','Fern hid the aviary key somewhere between autumn and the next floor.'],
 ['Ember crossing','wheel','A single leaf rode the wheel all winter.'],
 ['Copperleaf chimes','pipes','At dusk, the leaves tune themselves to the bamboo.'],
 ['The flying tea house','ship','The tea stays level even when the wind changes.'],
 ['The cinnabar seal','gate','Only the youngest fox knows the way through.'],
 ['Ginkgo nursery','lotus','A lake full of leaves from a tree that has yet to grow.']
 ],
 [
 ['Frostbell Cathedral','pipes','A note from each glacier lets Pearl hear the whole mountain sing.'],
 ['The polar lens','orbit','A scratch on the lens looks just like a shooting star.'],
 ['Wintering grounds','ribs','Ice grew around the song until it could stand on its own.'],
 ['Glacier mail','ship','There is still warm cocoa in the captain’s cup.'],
 ['A star in the snow','temple','Paper lanterns burn through the long polar night.'],
 ['Snowmelt stair','wheel','The miller says spring begins with the first turn.']
 ],
 [
 ['The lily court','lotus','One petal opens every time a firefly finds its way home.'],
 ['Lantern festival','balloon','On festival night the sky and water trade places.'],
 ['Frog prince folly','gate','His crown is a little too big for his head.'],
 ['Floating orchestra','pipes','Somebody has been teaching the bullfrogs to sing in harmony.'],
 ['The old ferry house','temple','The ferry is gone. Its lantern still swings.'],
 ['Moon jelly nursery','jelly','Luma counts the babies by the lights under the lily pads.']
 ],
 [
 ['The rose caravan','balloon','Every balloon carries a different spice. The pink one carries stories.'],
 ['Saffron sundial','orbit','The dial has a thirteenth hour for lost letters.'],
 ['Silkwood Bazaar','gate','Cloth from these awnings made the sails of the first mailship.'],
 ['The sand leviathan','ribs','Before the dunes there was an ocean. Listen closely.'],
 ['The cloud cutter','ship','The captain sails a sea of sand by moonlight.'],
 ['The last oasis','wheel','A blue thread joins the wells all the way to the capital.']
 ],
 [
 ['The dreaming medusa','jelly','The caves breathe in time with her heart.'],
 ['The ink fountain','lotus','All the ink for the royal post comes from this pool.'],
 ['The echo vault','pipes','The last note took a hundred years to come back.'],
 ['Amethyst arch','gate','A secret spoken here is kept by the crystals.'],
 ['The little dipper','orbit','The stars got in through a crack in the ceiling.'],
 ['The night library','temple','Echo reads upside down. All the shelves are built that way.']
 ],
 [
 ['The honey windmills','mill','Four hundred bees delivered the plans, one corner at a time.'],
 ['The golden throat','pipes','The valley hums while the queen sleeps.'],
 ['The breakfast fleet','balloon','Fresh rolls by sunrise, anywhere the wind will take them.'],
 ['The sunflower clock','orbit','The hands follow the sun even when it rains.'],
 ['Beekeeper’s rest','temple','A bed of marigolds waits for the last bee home.'],
 ['Cider press','wheel','It takes exactly one river to make an autumn.']
 ],
 [
 ['The midnight engine','orbit','Fig keeps an extra moon in case the first one gets lonely.'],
 ['The stardust ferry','ship','The crew sweeps up shooting stars in the morning.'],
 ['Moonrise shrine','gate','Lune saves a jar of moonlight for every child born on a cloudy night.'],
 ['The hourglass','jelly','A minute slips quietly through a thousand glowing threads.'],
 ['The silver sails','mill','Each turn winds a music box on the other side of the sky.'],
 ['Meridian steps','temple','All the clocks stop together for one breath at midnight.']
 ],
 [
 ['Palace of the tides','wheel','Brook opened the sluices and a whole town heard the sea again.'],
 ['The pearl divers','jelly','The youngest diver wears a bubble for a helmet.'],
 ['Kingfisher court','lotus','They say a kingfisher painted these petals with its tail.'],
 ['The salt road','ribs','The river remembers the outline of every vessel it has carried.'],
 ['The water gardens','mill','A thousand little streams water a thousand little gardens.'],
 ['The final lock','gate','Downstream of this gate, nobody needs to ask for directions.']
 ],
 [
 ['The cloud dragon','dragon','Kiri once slept between these horns through an entire storm.'],
 ['The weathervane','mill','When the flock returns, all the vanes point home.'],
 ['The nest express','ship','A whole generation of swallows learned to fly off this deck.'],
 ['The storm choir','pipes','Thunder sounds surprisingly gentle from this far above it.'],
 ['The open sky','gate','The very first bird through the arch leaves a feather for the next.'],
 ['The fledglings','balloon','From up here every mountain is just another place to land.']
 ]
];
// Each keeper has a particular welcome to send. The postcard bit is also
// the receipt, so existing albums carry the keeper's reply across devices.
const bellPosts=gazette.map((places,id)=>{
 const j=places.findIndex(p=>p[1]==='gate');
 if(j<0)return null;
 const [x,s]=wonderSurvey[id][j];
 const [name,seed,trade,sign,request,reply]={
  1:['Persimmon',12,1,'Seal cutters','My kit carved a paw stamp for the new baby. It’s a bit smudged. Will you ring the bell for collection?','That smudge was her nose. The little one has a letter signed with a kiss.'],
  3:['Pebble',28,0,'Lily post','The prince has sent a crown for the baby. It’s a water lily, so we’d best send it before it closes.','The lily arrived wide open. They’re using it as a parasol.'],
  4:['Saffron',34,2,'Silk exchange','Every weaver tied one thread into the little one’s blanket. The last knot is in. Shall we send it?','The baby found the one loose thread. We’re all very proud.'],
  5:['Purl',40,3,'Whisper post','We folded a lullaby into the creases of this letter. Ring the bell gently, would you?','The lullaby made it home. An echo came back with a tiny snore.'],
  7:['Lune',51,2,'Moonrise post','A little one arrived while the moon was hiding. I saved a patch of last night’s light for their nursery. Will you send it?','Vellum says the baby reached for the light. I’ve never had a thank-you quite like that.'],
  8:['Reed',63,0,'Canal post','The lock keepers drew a map of every good puddle for a first splash. Can you call the mail run?','There’s a new puddle on the map. Right under the bath.'],
  9:['Sorrel',74,1,'Feather post','The flock lined an envelope with their softest feathers. Our newest neighbour should have a pillow too.','A feather came back, folded in half. Someone’s been watching you.']
 }[id];
 return {j,x,s,name,seed,trade,sign,request,reply};
});
// Suncrown street and building centres in castle coordinates. One survey
// for the shop lots, flight approaches, paving, signs and map.
const crownPlan={
 rows:[14.1,27.8,47.6,60.6,73.6],cross:37.7,lane:29.1,
 market:-56,bells:61,parade:84,palace:-73.7,curtain:91,
 street:d=>d>0?'Sparrow Lane':'Foxglove Lane'
};
const pageSpots={
 castle:[0,16,0,'Follow the climbing road through the lion gate.'],
 market:[crownPlan.market,5,61,'West of the royal road, fly between the striped stalls.'],
 dock:[62,36,46,'Rise to the gilded mailship at the east pier.'],
 library:[0,16,-56,'Cross the inner court and enter the great hall below the clock.'],
 garden:[-61,16,-45,'Look west of the keep under the pink trellises.'],
 bell:[0,61,-51,'Climb through the open belfry above the great hall.'],
 temple:[0,8,0,'Fly through the open pillars of the lowest floor.'],
 wheel:[0,8,0,'Slip beneath the bridge between the turning wheels.'],
 ribs:[0,6,0,'Follow the spine through the arching ribs.'],
 pipes:[0,11,0,'Listen for the middle note between the pipes.'],
 ship:[0,17,0,'Fly underneath the gondola, just above the mooring.'],
 balloon:[0,16,0,'Climb between the baskets to the hanging lights.'],
 mill:[0,7,0,'Follow the path between the windmills.'],
 gate:[0,7,0,'Fly beneath the largest hanging bell.'],
 jelly:[0,13,0,'Drift into the curtain of glowing tentacles.'],
 dragon:[0,21,0,'Pass under the dragon’s chin, between its whiskers.'],
 lotus:[0,9,0,'Dive into the heart of the open flower.'],
 orbit:[0,16,0,'Catch the sun in the middle of the moving heavens.']
};
// Terrain, arrival height, the model and pickups all share the same datum.
const crownBase=10;
function wonderRise(id,j){
 if(!id&&!j)return crownBase;
 const kind=gazette[id][j][1];
 if(['gate','mill','temple','orbit','balloon','ribs','pipes'].includes(kind)){
  const r=waters[id],levels=r.foundation??=[];
  if(levels[j]===undefined){
   const [x,s]=wonderSurvey[id][j],samples=[sculptCoast(r,x,s,true)];
   for(let i=0;i<16;i++){
    const a=i*2.399963,R=(j?1:1.7)*(17+1.75*i);
    samples.push(sculptCoast(r,x+cos(a)*R,s+sin(a)*R,true));
   }
   samples.sort((a,b)=>a-b);
   const base=kind==='balloon'?4:kind==='pipes'?(id===2?13:5):kind==='ribs'?(id===2?7:2):0;
   levels[j]=clamp(.62*samples[9]+.38*samples[13]-1.16,base,25.7);
  }
  return levels[j];
 }
 if(kind==='dragon')return 17;
 if(kind==='ship')return id===0?0:8;
 return 0;
}
function castleHill(x,z){
 // The raised carriageway meets Lantern Walk on the level. Confine the
 // crossfall to the terrain cells underneath the masonry stairs.
 const uphill=clamp((35-z)/30),side=ramp(6,-10,z);
 return crownBase+1.34+8*mix(uphill,side,ramp(8,10,abs(x)));
}
function wonderSites(r){
 const id=r.id;
 return gazette[id].map(([name,design,memory],j)=>{
  const [u,v]=wonderSurvey[id][j<6?j:0],k=j||!id?1:1.55;
  const [dx,dy,dz,hint]=pageSpots[design];
  const a={name,design,folio:j,memory,kind:'vista',id:'wonder'+j,layer:'wonders',label:!j&&!id?'Capital':j>=6?'Suncrown':'Wonder',who:'star',hint};
  a.points=[{x:u+dx*k,s:v-dz*k,y:dy*k+wonderRise(id,j<6?j:0),angle:0,site:a,index:0}];
  if(design==='gate'){
   const post=bellPosts[id];
   a.label='Bell post';
   a.hint='Fly under the bell to send the mail. '+post.name+' tends the counter under the striped awning.';
   a.post={...post,figure:{x:u+11.42,s:v-8.12,y:wonderRise(id,j)+1.25,height:2.56}};
  }
  return a;
 });
}
function wonderLand(r,x,s,h,warp){
 for(const [j,[u,v]] of wonderSurvey[r.id].entries()){
  const X=x-u,Z=v-s,major=!j,city=major&&!r.id;
  const R=city?187:major?113:86;
  if(abs(X)>R||abs(Z)>R)continue;
  const dist=hypot(X,Z);
  if(city){
   // A shoulder of the mountains, with rolling pasture beyond the walls.
   const edge=dist+(warp*.61+5*sin(.051*X+.03*Z))*ramp(122,176,dist);
   if(edge>=R)continue;
   // The station shops sit on the same level terrace as the parade.
   const rural=ramp(92,132,max(abs(X),abs(Z)-11*ramp(80,91,Z)));
   const meadow=rural*(1.7*sin(.122*X+.037*Z)+1.58*cos(Z*.107-X*.019)+.26*warp);
   return mix(h,castleHill(X,Z)+meadow,ramp(R,126,edge));
  }
  const k=ramp(R,major?55:27,dist+warp*.49);
  if(k<=0)continue;
  const kind=gazette[r.id][j][1],lift=wonderRise(r.id,j);
  const water=kind==='wheel'||kind==='lotus'||kind==='jelly'||kind==='ship'&&!lift;
  const apronRadius=kind==='temple'?20:kind==='mill'?24:major?17:9;
  const verge=ramp(apronRadius,major?53:apronRadius+15,dist)*
   (kind==='gate'?1-ramp(15,8,abs(X))*ramp(27,19,abs(Z)):1);
  const slope=kind==='dragon'?9:kind==='pipes'?4:1.74;
  const bed=water?-2.15:lift+1.16+verge*(.21*warp+slope*(.35+.4*sin(X*.31+Z*.18)+.22*cos(Z*.41)));
  if(water)return mix(h,bed,ramp(major?86:43,major?55:27,dist+warp*.45));
  // Grade the approach along the axis of the landmark. Keep native
  // spurs on either side and blend into the hillside over a long run.
  const apron=ramp(major?31:19,major?10:6,abs(X))*ramp(major?109:73,major?58:33,abs(Z));
  const rise=mix(h,bed,k);
  return mix(rise,bed,apron);
 }
 return h;
}
function inWonder(r,x,s,pad=0){
 const p=bellPosts[r.id];
 if(p&&abs(x-p.x)<20+pad&&abs(s-p.s)<22+pad)return true;
 for(const [j,[u,v]] of wonderSurvey[r.id].entries()){
  const R=(j?24:r.id?41:120)+pad;
  if(abs(x-u)<R&&abs(s-v)<R&&hypot(x-u,s-v)<R)return true;
 }
 return false;
}
const hasCard=(v,a)=>!!((v.log.cards||0)&(1<<a.folio));
const pagesHere=v=>v.sights.filter(a=>a.folio!=null);
const cardCount=v=>pagesHere(v).filter(a=>hasCard(v,a)).length;
