// Each valley has its own drainage. Metres in these functions are the same
// ones the pilot, the terrain triangles and both charts use.
const landscapes=[
 'Scalloped coast','Cedar gorge','Glacier fjords','Braided wetlands','Painted canyon',
 'Karst hollows','Terraced farmland','Crater lake','Meandering river','Alpine passes'
];
function riverX(id,s){
 const t=s-16;
 switch(id){
  case 0:return 12+22*sin(t*.022);
  case 1:return 15+46*sin(t*.026)-13*sin(t*.051);
  case 2:return 15-19*sin(t*.015)-.085*t;
  case 3:return 15+18*sin(t*.038)-11*sin(t*.017);
  case 4:return 15+29*sin(t*.035)+.12*t;
  case 5:return 15-32*sin(t*.031)+16*sin(t*.012);
  case 6:return 15+37*sin(t*.023)-7*sin(t*.07);
  case 7:return 15-47*sin(t*.015);
  case 8:return 15+64*sin(t*.0305)-21*sin(t*.064);
  case 9:return 15+26*sin(t*.033)-.13*t;
 }
}
const riverAngle=(id,s)=>atan2(riverX(id,s+4)-riverX(id,s-4),8);
const biomePaint=[
 // Beach, low growth, sunlit field, stone, cliff, summit, dark leaves, light leaves
 ['#f9d296','#5f985e','#99be61','#665671','#a4877f','#e4d5bf','#285c52','#90bf51'],
 ['#dda36a','#997238','#e7a943','#674354','#995f59','#dd966c','#b73f35','#ffab43'],
 ['#c1e6eb','#659e9c','#a2c9c2','#506689','#80a1be','#e9f9ff','#266079','#99d6de'],
 ['#9de2be','#42816e','#7bbf62','#425574','#737a7d','#c2e1bf','#297862','#86db80'],
 ['#efc177','#db8e49','#eeb564','#a54e41','#d06a44','#ffd697','#638354','#b8c25d'],
 ['#afa0d3','#67649e','#967bbc','#453864','#71568c','#a291cb','#51549a','#d884eb'],
 ['#ffe0a2','#7ca559','#cfcb52','#806452','#b69972','#ffedaf','#498b43','#ffbd3c'],
 ['#b5b8cd','#596894','#6989ae','#393851','#615781','#e0d6fe','#414677','#b8a6e8'],
 ['#edcf90','#4f9574','#94ca6e','#526881','#859e9c','#b3d6b9','#236d64','#82c878'],
 ['#e5ddcb','#569879','#8ec28f','#555880','#8d91ae','#f0fbff','#235576','#77afa3']
];
// A bridge entry is a station along the main channel. A waterfall also
// specifies its bank, width of the gorge, drop and breadth of the curtain.
const inlets=[
 {bridges:[],falls:[],ports:[['Saltglass Quay',-120,66,.16,'canal'],['Plover Point',98,-109,-.39,'coast']]},
 {bridges:[-141,-52,111,204],falls:[[-100,1,19,1.15],[26,-1,24,1.45],[126,-1,21,1],[167,1,22,1.38]],
  ports:[['Copperleaf',56,'forest'],['Saffron Stair',-93,-105,.41,'forest']]},
 {bridges:[-110,166],falls:[[-154,-1,31,1.74],[-62,1,38,1.33],[55,-1,31,1.54],[96,1,42,1.72],[210,-1,24,1.6]],
  ports:[['Snowglass',-61,-28,-.46,'snow'],['Puffin Shelf',103,'snow']]},
 {bridges:[-148,-76,117],falls:[[-30,1,35,.71],[143,-1,28,.86]],
  ports:[['Reed Boats',53,'stilt'],['Willow Mirror',-101,95,.62,'stilt'],['Inkflower',119,-85,-.26,'stilt']]},
 {bridges:[-127,-37,91,192],falls:[[45,-1,23,1.67]],
  ports:[['Silk Road',-83,'market'],['Red Basket',137,'market']]},
 {bridges:[-121,53,182],falls:[[-156,1,26,1.6],[-81,-1,18,1.32],[19,1,21,1.75],[94,-1,23,1.21],[139,1,23,1.69],[219,-1,24,1.43]],
  ports:[['Glowcap',-37,'cave']]},
 {bridges:[-142,-58,99,195],falls:[[-99,-1,25,.88],[137,1,19,1.19],[176,-1,27,.82]],
  ports:[['Honeycomb',54,'farm'],['Amber Run',-109,61,-.27,'farm'],['Sunflower Bank',122,-95,.55,'farm'],['Rainmaker',-108,-116,.23,'forest']]},
 {bridges:[-123,197],falls:[[-56,-1,40,1.4],[130,1,56,1.92],[174,-1,37,1.69]],
  ports:[['Moon Gardens',-69,-6,.48,'moon'],['Meridian',104,142,-.39,'moon']]},
 {bridges:[-139,-65,107,174,222],falls:[[-100,1,22,1.07],[-28,-1,21,1.44],[39,1,23,1.49],[136,-1,18,1.28],[193,1,25,1]],
  ports:[['Pearl Sluice',61,'canal'],['Bellmouth',-91,137,.48,'coast'],['Otter Keys',119,-52,.77,'canal']]},
 // Cross above Skygate's last row of houses, before the two cataracts.
 {bridges:[-148,-41,50,166,218],falls:[[-95,-1,19,1.94],[-71,1,28,1.28],[12,-1,26,1.67],[84,1,25,1.86],[114,-1,19,1.5],[176,-1,21,2.06],[199,1,29,1.52]],
  ports:[['Skygate',92,'high'],['Dove Nest',-119,-62,-.42,'high']]}
];
// These few outcrops are landmarks, with a shelf joining them to the bank.
// They no longer fill the map by making copies of one another.
const monuments=[
 [],
 [[-39,39,'pagoda'],[94,96,'flower'],[-59,-87,'spire'],[19,162,'pagoda']],
 [[50,31,'ice'],[-12,-70,'ice'],[-58,141,'beacon'],[75,189,'ice'],[112,-57,'ice'],[-47,-165,'spire']],
 [[-45,40,'lily'],[68,90,'flower'],[140,125,'mushroom'],[-55,-90,'lily'],[45,-39,'lily'],[-94,187,'mushroom'],[156,-5,'flower'],[-120,-146,'lily'],[99,199,'lily']],
 [[65,35,'balloon'],[-27,80,'spire'],[90,-129,'beacon']],
 [[-23,15,'mushroom'],[34,117,'orrery'],[-57,-95,'mushroom'],[-67,170,'mushroom'],[122,196,'spire']],
 [[65,9,'flower'],[-40,107,'balloon'],[105,145,'flower'],[-75,-35,'spire']],
 [[39,31,'orrery'],[-73,110,'ice'],[2,118,'spire'],[38,-58,'ice'],[-126,48,'orrery'],[110,56,'ice'],[-28,159,'ice']],
 [[-32,14,'bridge'],[61,-87,'lily'],[-48,187,'beacon']],
 [[59,30,'spire'],[-84,118,'spire'],[105,-69,'pagoda'],[107,179,'spire'],[-100,-130,'ice']]
];
function settlement(id,[name,x,s,angle,style]){
 const onRiver=style===undefined;
 if(onRiver){
  style=s;s=x;
  const front=id===1||id===3||id===6||id===8;
  angle=front?landings[id][1]:riverAngle(id,s);
  x=front?15+(s-16)*Math.tan(angle):riverX(id,s);
 }
 const heights={'Plover Point':2.45,Snowglass:3.86,Bellmouth:2.17,'Puffin Shelf':5.35};
 const ground=heights[name]||({forest:1.35,market:2.4,farm:1.15,high:5.8,moon:2.3})[style]||0;
 x=easting(x);s=northing(s);
 // Land the new neighbourhoods clear of the bridges and the launch channel.
 // The port approaches stay aligned with the railway's order of stops.
 const relocated={
  Copperleaf:[87,203],'Reed Boats':[-8,184],Honeycomb:[90,186],'Pearl Sluice':[51,203],
  Glowcap:[-63,-65],Snowglass:[-205,-62],'Moon Gardens':[-215,-42],
  'Silk Road':[-65,-425],'Sunflower Bank':[338,-167],'Puffin Shelf':[43,278],'Plover Point':[314,-322]
 };
 [x,s]=relocated[name]||[6+(x-6)*1.46,35+(s-35)*1.46];
 return townPlan({name,x,s,angle,style,ground,onRiver,sn:sin(angle),cs:cos(angle)});
}
// A cataract includes a terraced cliff, splash pool and a grove up to
// fifteen units from its centre. Reserve their footprint before generating
// the terrain, rather than hiding just the visible sheet of water.
function siteCascades(id,falls,towns,bridges,rocks){
 const used=[];
 const clear=(x,s)=>{
  for(const t of towns){
   const u=((x-t.x)*t.cs-(s-t.s)*t.sn)/townScale;
   const v=(-(x-t.x)*t.sn-(s-t.s)*t.cs)/townScale;
   if(abs(u)<37&&abs(v)<67)return false;
  }
  return !bridges.some(([a,b])=>hypot(a-x,b-s)<41)&&!rocks.some(([a,b])=>hypot(a-x,b-s)<29)&&!used.some(([a,b])=>hypot(a-x,b-s)<41);
 };
 for(const [x,s,a,side,h] of falls){
  let site;
  if(clear(x,s))site=[x,s,a,side,h];
  for(let j=0;!site&&j<115;j++){
   const S=s+Math.ceil(j/2)*(j%2?6:-6);
   if(abs(S-35)>590)continue;
   for(const d of [side,-side]){
    const angle=id?riverAngle(id,(S+35)/2):a;
    const U=id?watercourse(id,S):x-31*side*cos(a);
    const X=U+d*32*cos(angle),Z=S-d*32*sin(angle);
    if(clear(X,Z)){site=[X,Z,angle,d,h];break}
   }
  }
  used.push(site||[x,s,a,side,h]);
 }
 // These river bends leave room for both the pool and the upper
 // reaches, away from railway cuts, gardens and the platform at Glowcap.
 const bends={1:[[2,149,133,.372,1]],5:[[0,-41,-326,-.342,1],[1,71,-149,.646,1]],
  9:[[1,31,-150,-.66,1],[6,-52,372,.625,-1]]};
 for(const [i,x,s,angle,d] of bends[id]||[])used[i]=[x,s,angle,d,used[i][4]];
 return used;
}
// The two shelves of tideArch grow outward from these centres. Reserve
// room for boulders and ivy at the nearest point on each walk, including
// the inside of a bend between two posts.
const archFoot=15.47;
function clearArchBanks(id,x,s,angle,towns){
 const dx=archFoot*cos(angle),ds=archFoot*sin(angle);
 for(const d of [-1,1]){
  const X=x+d*dx,S=s-d*ds;
  for(const t of towns){
   const u=abs((X-t.x)*t.cs-(S-t.s)*t.sn),v=abs((X-t.x)*t.sn+(S-t.s)*t.cs);
   if(u<11*townScale+12&&v<53*townScale+12)return false;
  }
  let blocked=false;
  postSection(id,(a,b)=>{
   if(blocked)return;
   const r=12+max(a[3],b[3]); // includes deck overhang and lamp caps
   if(X<min(a[0],b[0])-r||X>max(a[0],b[0])+r||S<min(a[1],b[1])-r||S>max(a[1],b[1])+r)return;
   const u=b[0]-a[0],v=b[1]-a[1],p=X-a[0],q=S-a[1];
   const t=clamp((p*u+q*v)/(u*u+v*v||1));
   blocked=(p-t*u)**2+(q-t*v)**2<r*r;
  });
  if(blocked)return false;
 }
 return true;
}
function geography(id){
 const plan=inlets[id],towns=plan.ports.map(p=>settlement(id,p));
 const islands=id?monuments[id].map(([x,s,model],i)=>[x,s,2.41*i,model]):inletIslands.slice();
 const spans=id?plan.bridges.map(s=>[riverX(id,s),s,riverAngle(id,s)]):
  [...inletSpans,[-126,-85,-.6],[119,-31,.27],[115,148,-.44],[-84,191,.33]];
 const falls=id?plan.falls.map(([s,d,width,h])=>{
  const angle=riverAngle(id,s);
  return [riverX(id,s)+d*width*cos(angle),s-d*width*sin(angle),angle,d,h];
 }):[...inletFalls,[-142,-40,.34,-1,1.42],[78,179,-.44,1,1.66]];
 // Keep the lighthouse and the island behind Pip in the opening frame.
 const rocks=islands.map((a,i)=>!id&&i<2?a:widePoint(a));
 const bridges=spans.map(widePoint);
 // A natural arch needs two clear banks. Follow the channel to the
 // nearest free bend when a town has spread into one of its feet.
 const freeBanks=(x,s,angle)=>towns.every(t=>{
  if(hypot(x-t.x,s-t.s)>155)return true;
  return t.lots.every(a=>{
   const p=townWorld(t,a.x,a.z);
   return hypot(p.x-x,p.s-s)>24+.5*townScale*hypot(a.depth,a.width);
  });
 })&&clearArchBanks(id,x,s,angle,towns);
 if(id)for(let i=2;i<bridges.length;i+=2){
  const [x,s,a]=bridges[i];
  if(freeBanks(x,s,a))continue;
  // Where a road follows the bank for a long way (Starling), allow
  // the little inlet carved by sculptCoast to shift across the stream.
  search:for(const offset of [0,12,-12])for(let j=offset?0:1;j<=38;j++){
   const bend=s+Math.ceil(j/2)*(j%2?-9:9),A=riverAngle(id,(bend+35)*.5);
   const X=watercourse(id,bend)+offset*cos(A),S=bend-offset*sin(A);
   if(abs(S-35)>600||bridges.some(([u,v],k)=>i!==k&&hypot(X-u,S-v)<40)||!freeBanks(X,S,A))continue;
   bridges[i]=[X,S,A];break search;
  }
 }
 return {towns,islands:rocks,spans:bridges,falls:siteCascades(id,falls.map(widePoint),towns,bridges,rocks),lamps:id?[0,1,2]:[0,11,4]};
}

// Lookouts are destinations, never objectives. A jump faces along the street
// or across the plunge pool, and the player keeps full control.
// Sightlines chosen against the actual shore, tracks and terrain. The
// trees, the flight entrance and the chart all share this local frame.
const woodWalks={
 0:{name:'Bellsong Wood',x:-44,s:392,y:7.24,heading:.113},
 1:{name:'Sunspill Grove',x:52,s:-80,y:6.08,heading:.068},
 2:{name:'Hoarfrost Hollow',x:191,s:28,y:6.16,heading:.08,
    note:'Follow the blue shadows between the snow-laden firs.'},
 3:{name:'Silkwater Willows',x:275,s:10,y:3.52,heading:.08,
    note:'Duck under the willow curtains and skim the reed beds.'},
 4:{name:'Saffron Wash',x:-61,s:-44,y:6.75,heading:.08,
    note:'Look for the scarlet flowers in the shade of the wind-twisted acacias.'},
 5:{name:'Sporelight Dell',x:-285,s:100,y:6.77,heading:.08,
    note:'Follow the pale flowers under the violet boughs and mushroom caps.'},
 6:{name:'Honeycomb Glade',x:188,s:-112,y:17.45,heading:.103},
 7:{name:'Moonlace Orchard',x:191,s:-206,y:9.82,heading:.08,
    note:'Fly the gaps between the pale cherry blossoms in the moonlight.'},
 8:{name:'Kingfisher Bend',x:-173,s:-134,y:6.74,heading:.08,
    note:'Follow the tall poplars past the low arching river trees.'},
 9:{name:'Windharp Pines',x:261,s:-224,y:5.39,heading:.08,
    note:'Bank around the highland pines and look for the gold alpine flowers.'}
};
// The symbol selects the silhouette at the brink. The short notes live
// in the atlas, leaving the in-flight nameplate free of extra text.
const fallNames=[
 [
  ['2','The Otter Twins','The pups call the narrow stream theirs. Try racing the other one down.'],
  ['f',"Plover's Tail",'A single fold of white opens like tail feathers just before it touches the pool.'],
  ['r','Needlebrook','Follow the silver thread uphill. The old sailmakers named this one.'],
  ['3','The Choir Steps','Three voices in a row. The middle one carries the tune.'],
  ['w','Eastwind Spout','See how far the wind carries the water past the lip.'],
  ['v','Foam Falls','Look for the white curtain along the western shore.'],
  ['g',"The Whale's Breath",'From the Sound it looks like a whale surfacing. Rise through the mist to the high valley.']
 ],[
  ['f','Maple Fan','Once a year a red leaf rides the fan and the autumn mail begins.'],
  ['w',"The Fox's Leap",'Follow the long arc over the pool. Even Fern takes the long way back.'],
  ['2','Copper Scissors','Two silver blades between the copper trees. Look for the split at the top.'],
  ['v','Autumn Lace','The tailors copy the ripples along the hem of the falls.']
 ],[
  ['r','The Silver Thread','The last thread to freeze and the first sign of spring.'],
  ['v','Snowblind','Bank sideways to find the edge of the white sheet against the snow.'],
  ['3','Puffin Pipes','Three pipes for three puffins. The smallest gets the loudest one.'],
  ['2','Split Glacier','Twin meltwater streams share a single high brook.'],
  ['w',"Gull's Leap",'Young gulls learn to glide by following the spray out from the rock.']
 ],[
  ['f','The Reed Skirt','The falling water flares like the skirts at the lantern dance.'],
  ['r','Stillwater Spindle','Look for one pale strand winding down to the marsh.']
 ],[
  ['v',"The Caravan's Rest",'A wall of cool mist marks the last water before the long crossing.']
 ],[
  ['3','Organ Loft','Three bright pipes high above the hollows. Pass across the face to count them.'],
  ['r','Inkdrop','A fine stroke on the dark stone, like the first mark on a letter.'],
  ['w','Batwing','A sweeping arc of water shows the little bats the way out at dusk.'],
  ['f','Moth Mantle','Start at the narrow collar and follow the folds down.'],
  ['v','The Ghost Curtain','From the side the whole curtain seems to hang free of the cliff.'],
  ['2','Echo and Answer','Call into one stream and the other gets the last word.']
 ],[
  ['f','Marigold Hem','A broad white frill marks the edge of the flower country.'],
  ['2','The Bee Fork','The bees have one stream for the trip out and one for the trip home.'],
  ['w','Swallowtail','Watch where the spray lands. The falling water leans into the wind.']
 ],[
  ['3',"Orion's Belt",'Line up the three white ribbons like stars on a winter chart.'],
  ['v','Milky Way','A pale band of light carries the night sky all the way to the pool.'],
  ['r','The Hour Hand','Follow the thin hand up to the water clock of the hills.']
 ],[
  ['w',"Heron's Beak",'The water reaches out over the river like a heron waiting for breakfast.'],
  ['2','The Glass Harps','Two clear streams, one for each paw.'],
  ['r','Pearl String','The otters say every pearl starts as a drop from this thread.'],
  ['f','Cockle Shell','Trace the spreading ribs from the hinge of the shell.'],
  ['v','Bridal Mist','River weddings finish with a pass through the spray.']
 ],[
  ['v','Cloudbreak','A cloud seems to spill over the lip of the high country.'],
  ['2','The Nestlings','The pair start close together and part just above the water.'],
  ['3','Three Feathers','The flock lines up with the three streams on its way home.'],
  ['f',"Dove's Tail",'Climb the white fan to see the tail fold back together.'],
  ['w','Kestrel Dive','A long leap and a steep finish. Follow the spray down to the pool.'],
  ['r','Sky Needle','A narrow streak of silver stitches the mountain to the sky.'],
  ['2','The Parting Wings','The stream opens in two like a bird taking flight.']
 ]
];
function scenicStops(r){
 const stops=[];
 function add(id,name,label,layer,hint,x,s,y,angle){
  const site={id,name,label,layer,kind:'vista',who:r.who,hint};
  site.points=[{x,s,y,angle,site,index:0}];stops.push(site);
 }
 const guides={
  forest:'Follow the lane past the timber balconies.',market:'Skim the awnings along the red stone road.',
  stilt:'Slip between the huts on stilts and out into the reeds.',farm:'Follow the windmill road into the fields.',
  snow:'Take the blue channel between snow dusted roofs.',high:'Glide through the pass between the peaks.',
  moon:'Float through the lanterns above the crater.',cave:'Trace the water between violet roofs and giant mushrooms.',
  coast:'Fly through the harbour past the little piers.',canal:'Skim the canal between the two quays.'
 };
 r.towns.forEach((t,i)=>{
  const approach=t.ground&&t.style==='snow'?'Follow the ridge past the snow-covered gables.':t.ground&&t.style==='coast'?'Fly down the high street overlooking the shore.':guides[t.style];
  add('town'+i,t.name,'Village','villages',approach+' Look for the gold star by '+t.landmark+'.',t.x,t.s,t.ground+townScale*3.82,t.angle);
  stops.at(-1).town=i;
 });
 const wood=woodWalks[r.id];
 if(wood){
  const {x,s,y,heading}=wood;
  add('woodwalk',wood.name,'Forest','retreats',wood.note||'Follow the pools of sunlight beneath the old trees. Try gliding just above the ferns.',x,s,y,heading);
  stops.at(-1).wood=wood;
 }
 r.falls.forEach(([x,s,a,d,H=1],i)=>{
  const dx=cos(a)*d,ds=-sin(a)*d,{name,hint}=r.sources[i];
  add('cascade'+i,name,'Waterfall','falls',hint,
   x-dx*5,s-ds*5,4+H*1.7,a+d*PI/2);
 });
 if(!r.id)add('wren-pier','Wren Post','Mail pier','retreats','Follow the western lantern steps to the mail boat. The postmistress leaves a light on for the last crossing.',-22,-124,4.25,PI);
 const [x,s,angle]=r.spans[0];
 gazetteer(r,stops,add);
 add('express','Sunwake Express','Railway','rail',
  'Follow the Express to the next coast. Fly through two windows for a ticket.',x,s,expressHeight,angle);
 stops.at(-1).who='rabbit';
 return stops;
}
