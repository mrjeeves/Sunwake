// Local coordinates use the direction of the street as -Z. Every plan
// has a navigable central reach and a different set of gathering places.
function townPlan(t){
 const plans={
  'Saltglass Quay':['crescent','Tidewheel',1], 'Plover Point':['orchard','Swallow Mill',-1],
  'Copperleaf':['grove','Maple Shrine',1], 'Saffron Stair':['steps','Saffron Bell',-1],
  'Snowglass':['harbour','Frost Clock',-1], 'Puffin Shelf':['steps','Puffin Light',1],
  'Reed Boats':['lagoon','Reedwheel',1], 'Willow Mirror':['crescent','Willow Shrine',-1],
  Inkflower:['lagoon','Lotus Lantern',-1], 'Silk Road':['court','Sun Bazaar',1],
  'Red Basket':['steps','Silk Kites',-1], Glowcap:['lagoon','Spore Orrery',1],
  Honeycomb:['orchard','Honey Mill',1], 'Amber Run':['grove','Amberwheel',-1],
  'Sunflower Bank':['court','Sunflower Mill',-1], Rainmaker:['steps','Rain Bell',1],
  'Moon Gardens':['court','Lunar Orrery',-1],Meridian:['crescent','Meridian Clock',1],
  'Pearl Sluice':['harbour','Pearlwheel',1],Bellmouth:['crescent','Bell Light',-1],
  'Otter Keys':['lagoon','Otter Kites',-1],Skygate:['steps','Sky Shrine',1],
  'Dove Nest':['grove','Dove Bell',-1]
 };
 const [plan,landmark,side]=plans[t.name];
 const seed=[...t.name].reduce((v,ch)=>v*31+ch.charCodeAt(0)|0,3911);
 const dice=random(seed),lots=[];
 // Each tuple describes a cluster facing a pier, a courtyard, or a gap in
 // the trees. Separate the rows with a cross street wide enough to bank.
 const pattern={
  crescent:[[11,-19,-.41],[17,-13,-.76],[21,-5,-.29],[21,5,.24],[17,13,.72],t.ground?[11,18.45,.34]:[11,19,.4]],
  harbour:t.ground?[[10,-18,-.08],[11,-10.5,-.16],[20,-5,-.28],[20,5,.26],[12,11,.25],[10,19,.13]]:
   [[10,-18,-.08],[11,-10,-.16],[19,-6,-.36],[20,5,.34],[12,11,.25],[10,19,.13]],
  lagoon:[[12,-20,-.61],[21,-14,.25],[17,-5,-.35],[22,6,.31],[11,13,-.12],[19,19,.79]],
  steps:[[11,-18,-.29],[19,-13,-.54],[22,-4,-.12],[19,6,.55],[11,11,.22],[12,19.1,.06]],
  orchard:[[11,-17,-.25],[22,-12,-.59],[22,0,.08],[19,12,.63],[10,17,.17]],
  court:[[11,-17,-.17],[19,-14,-.72],[22,-5,0],[22,4,0],[18,13,.69],[10,16,.11]],
  grove:[[12,-18.7,-.34],[19,-13.8,-.69],[22,-5,-.08],[19,5,.08],[20,14,.49],[10,19,.67]]
 }[plan];
 for(const d of [-1,1]){
  // One bank looks out across the water, the other opens around a landmark.
  const line=d===side?pattern:plan==='lagoon'?[[20,-19,-.62],[11,-13,.14],[14,-4,-.4],[11,5,.22],[22,11,-.49],[14,19,.64]]:
    plan==='grove'||plan==='orchard'?[[16,-18,-.37],[10,-9,-.06],[12,1.5,.18],[21,10,.05],[12,18,.22]]:
    [t.ground?[11,-18.6,-.14]:[11,-18,-.21],[11,-10,.12],[14,-2,-.22],[10,6,.26],[12,15,.31],t.ground?[20,18,-1.48,true]:[21,19,.76]];
  const flip=dice()>.5?1:-1;
  for(let i=0;i<line.length;i++){
   const [r,z,turn,garden]=line[i];
   // The last corner shop opens onto the cross street at garden level.
   const y=garden?0:plan==='steps'?max(0,r-10)*.34:plan==='grove'?max(0,r-12)*.18:0;
   lots.push({d,x:d*(r+.91*dice()),z:flip*z+dice()-.5,y,garden,
     angle:d*flip*(turn+.25*dice()-.125),width:5.2+1.23*dice(),depth:4.46+dice()*.77});
  }
 }
 // A second neighbourhood at each end of the high street. Offset
 // the two banks so a lane opens towards a different square on each shore.
 const profiles={
  crescent:[11,15,22],harbour:[18,11,12],lagoon:[21,13,20],steps:[15,21,16],
  orchard:[12,21,11],court:[22,22,13],grove:[12,15,22]
 };
 const oldCount=lots.length;
 for(const end of [-1,1])for(const d of [-1,1]){
  const outward=d*end===side;
  const bank=profiles[plan];
  for(let j=0;j<3;j++){
   const r=bank[outward?j:2-j]+(dice()-.5)*2.8;
   const z=end*(31.95+j*8.47+(outward?.2:-.68)+dice());
   const rise=plan==='steps'?1.8+j*1.33:plan==='grove'?.92+j*.85:0;
   const turn=(bank[min(2,j+1)]-bank[max(0,j-1)])*.061;
   lots.push({d,x:r*d,z,y:rise,angle:d*end*((outward?-turn:turn)+dice()*.22-.11),
    width:5.26+1.21*dice(),depth:4.56+.74*dice(),outer:true});
  }
 }
 t.oldCount=oldCount;
 // The cross piers need the same setback as the garden lanes. Keep
 // the corners of the old waterfront shops behind the public landing.
 if(!t.ground)for(const a of lots)if(!a.outer){
  a.z=clamp(a.z,-18.55,18.55);
  // Corner shops can open directly onto the landing. The alternative
  // is a second pier trying to squeeze behind the nearer row of shops.
  if(abs(a.z)>17&&abs(a.x)>17){
   a.garden=true;
   a.x=a.d*min(abs(a.x),20.5);
   a.angle=-a.d*Math.sign(a.z)*PI/2;
  }
 }
 // Grow the houses into the space that is actually free on each lot.
 // Test both sets of local axes so the eaves on an angled pair never
 // block the alley. These dimensions also drive doorways and flight.
 const projects=(a,q)=>.5*(a.depth*abs(cos(q-a.angle))+a.width*abs(sin(q-a.angle)));
 function clear(a,b){
  for(const q of [a.angle,a.angle+PI/2,b.angle,b.angle+PI/2]){
   const span=abs((a.x-b.x)*cos(q)+(a.z-b.z)*sin(q));
   if(span>projects(a,q)+projects(b,q)+.98)return true;
  }
  return false;
 }
 for(let i=0;i<12;i++)for(const a of lots){
  for(const axis of ['depth','width']){
   const old=a[axis];
   a[axis]*=1.018;
   const onWalk=abs(abs(a.z)-25)<2.25+projects(a,PI/2);
   if(onWalk||lots.some(b=>a!==b&&!clear(a,b)))a[axis]=old;
  }
 }
 Object.assign(t,{plan,landmark,side,lots,phase:dice()*TAU});
 layPorches(t);
 return t;
}
// Ease onto a straight axis around the compass in the market square.
// Residents, lamplighters and the chart all follow this same survey.
function streetBend(t,z){return 1.75*sin(z*.145+t.phase)*ramp(2.8,15,abs(z))}
function streetHalf(z){return 2.89+1.23*ramp(12,0,abs(z))}
function quayLine(t,d,z){
 const width=t.plan==='lagoon'?3.3:t.plan==='harbour'?1.2:2.12;
 return 5.45+.5*width*(1+sin(t.phase+z*.21+d))+.024*abs(z);
}
function villageBed(t,local,z,h,warp,rock){
 const side=abs(local),along=abs(z),margin=hypot(max(0,side-6),max(0,along-53));
 if(margin>68)return h;
 // Cut a shallow route down from the platform through tall ground,
 // leaving wet reaches intact underneath the elevated boardwalk.
 const bounds=t.walkBounds;
 if(bounds&&margin>0&&local>bounds.left&&local<bounds.right&&z>bounds.near&&z<bounds.far){
  let dist=Infinity;
  for(const p of t.walk)dist=min(dist,(p.x-local)**2+(p.z-z)**2);
  if(dist<100)h=min(h,t.ground+.04+38*ramp(2.7,9.3,sqrt(dist))**2);
 }
 const water=!t.ground,line=quayLine(t,local<0?-1:1,z);
 const inshore=water?-1.9+ramp(line-.38,line+4.7,side)*2.34:t.ground;
 // The monument and its forecourt are a town plot too. Flatten the
 // full approach, including the gaps between the houses behind it.
 const court=water?Infinity:hypot(max(0,abs(local-t.side*9.5)-6.4),max(0,along-5.7));
 let nearest=min(margin,court),height=inshore;
 // Grade only the actual plots. Water runs behind the floating houses
 // and the outlying terraces rise above the central street.
 for(const a of t.lots){
  const dx=local-a.x,dz=z-a.z;
  if(abs(dx)>nearest+6||abs(dz)>nearest+6)continue;
  const dist=max(0,sqrt(dx*dx+dz*dz)-.61*hypot(a.depth,a.width));
  if(dist<nearest){
   nearest=dist;
   height=t.plan==='lagoon'?-1.38:t.ground||.44;
  }
 }
 const apron=ramp(19.5+warp+rock,0,nearest);
 let surface=mix(inshore,height,ramp(7,13,side));
 if(t.plan==='lagoon')surface=mix(surface,-1.6,ramp(7,13,side));
 if(side>9&&nearest>0)surface+=rock*ramp(0,7,nearest)*.74;
 const bed=mix(h,surface,apron);
 // Include the corners of the terrain cells beneath the edge stones.
 if(!water&&side<29&&along<59)return mix(bed,t.ground,ramp(6,2.85,porchDistance(t,local,z)));
 // Hold the bank below the deck and the mill's stone footing. A small
 // overlap accounts for interpolation across the shore mesh.
 if(water&&along<8&&t.landmark.endsWith('wheel')){
  const edge=max(abs(local-10.9*t.side)-4.2,along-3.4);
  return mix(bed,min(bed,.42),ramp(4.6,.38,edge));
 }
 return bed;
}

// Each village has a particular sight on one bank. All fixed parts stay
// in the town batches. Only the moving assemblies have their own pivot.
function villageWonder(T,t,y,sky,b,trim,lights,grove,spin,group,book,seed,site){
 const d=t.side,x=d*10.7,name=t.landmark,brass='#f2a544',ink='#493953',jade='#297674',red='#dc503f',cream='#ffebbc';
 const post=(u,v,z)=>[x+u*d,y+v,z];
 const beam=(a,c,r,tint=ink,obj=trim)=>timber(obj,a,c,r,tint);
 const bob=(art,pos,axis,rate,mat=sky.rock)=>{
  const m=art.mesh(mat);m.position.set(...pos);group.add(m);spin.push([m,axis,rate]);
 };
 if(site){
  quayMill(T,site,t,y,sky,b,trim,spin,group);
  return;
 }
 b.masonry(38);b.drum(x,-1.1,0,3.72,3.48,y+1.02,ink,14);b.masonry(0);
 const clockwork=/Orrery|Lantern/.test(name);
 if(clockwork){
  trim.masonry(38);trim.drum(x,y-.08,0,3.71,3.62,.133,'#544361',36);trim.masonry(0);
  for(let i=0;i<48;i++){
   const p=(u,r)=>[x+cos(u*TAU/48)*r,y+.067,sin(u*TAU/48)*r];
   trim.quad(p(i,3.14),p(i+1,3.14),p(i+1,3.24),p(i,3.24),brass);
   trim.tri(p(i-.46,2.45),p(i+.46,2.45),p(i,i%4?2.68:3.06),i%4?brass:cream);
  }
 }else{
  trim.masonry(39);trim.drum(x,y-.08,0,3.71,3.62,.133,cream,14);trim.masonry(0);
 }
 for(let i=0;i<14;i++){
  const a=i*TAU/14,c=cos(a),s=sin(a);
  if(c*d<-.55)continue;
  const X=x+3.39*c,Z=3.39*s;
  if(clockwork){
   trim.masonry(89);
   harbourTurn(trim,X,Z,[[y+.053,.147,ink],[y+.228,.086,brass],[y+.287,.114,ink],[y+.614,.09,ink],[y+.7,.177]],10);
   trim.masonry(0);
   harbourLamp(trim,X,y+.844,Z,.518,ink);
   continue;
  }
  trim.ceramic(X,y+.053,Z,.154,.12,.697,red,8);
  courtLamp(trim,lights,X,y+.75,Z,.57,brass);
 }
 if(name.endsWith('Mill')){
  hamlet(T,b,sky,group,spin,grove,book,d,seed).mill(x,y+.06,0);
  for(let i=0;i<9;i++){
   const a=i*2.41;grove.flowers(x+2.7*cos(a),y+.14,2.7*sin(a),.98);
  }
 }else if(clockwork){
  clockworkMoon(T,sky,group,spin,trim,x,y+.053,1,name==='Spore Orrery'?1:name==='Lotus Lantern'?2:0);
 }else if(name.endsWith('Shrine')){
  for(const q of [-1,1]){
   b.post(...post(0,0,2.4*q),.38,.264,6.9,red,12);
   trim.ceramic(...post(0,0,2.4*q),.55,.42,.92,ink,8);
   const [X,Y,Z]=post(0,4.21,1.58*q);
   trim.brass(X,Y+.92,Z,.04,.041,.062,ink,6);
   courtLamp(trim,lights,X,Y,Z,1.39,brass);
  }
  b.masonry(19);b.box(x,y+5.16,0,.38,.32,6.77,red);b.masonry(0);
  b.masonry(89);b.box(x,y+5.43,0,.66,1.16,1.04,brass);b.masonry(0);
  trim.masonry(19);
  for(let i=-8;i<8;i++){
   const p=k=>post(0,6.77+.62*(k/8)**4,.58*k);
   beam(p(i),p(i+1),.55);beam(p(i).map((v,k)=>k===1?v-.45:v),p(i+1).map((v,k)=>k===1?v-.45:v),.36,red);
  }
  trim.masonry(0);
 }else if(/Bazaar|Kites/.test(name)){
  for(let j=0;j<3;j++){
   const X=x+(j-1)*1.66,H=5.6+j*1.62,Z=(j-1)*1.47;
   trim.post(X,y,Z,.105,.083,H,ink,8);
   trim.masonry(90);
   for(let i=0;i<12;i++){
    const p=k=>[X+1.56*cos(k*PI/6),y+H-2.88,Z+1.56*sin(k*PI/6)];
    trim.tri(p(i),p(i+1),[X,y+H-1,Z],i%2?cream:[red,jade,brass][j]);
   }
   trim.masonry(0);
   beam([X,y+H,Z],[X-d*.62,y+H+2.1,Z],.025);
   const q=[X-d*.62,y+H+2.1,Z];
   lights.masonry(90);
   lights.quad([q[0],q[1]+.97,Z],[q[0],q[1],Z+.71],[q[0]-.45,q[1]-1.25,Z],[q[0],q[1],Z-.71],j%2?brass:red);
   lights.masonry(0);
  }
 }else{
  const light=name.endsWith('Light'),clock=name.endsWith('Clock');
  b.masonry(38);b.drum(x,y,0,2.28,1.57,7.04,cream,12);b.masonry(0);
  for(let i=0;i<3;i++)trim.brass(x,y+1.35+2.15*i,0,2.23-i*.21,2.21-i*.21,.32,red,12);
  trim.post(x,y+7.01,0,2.37,2.37,.32,ink,12);
  trim.brass(x,y+7.33,0,2.37,2.34,.08,brass,12);
  for(let k=0;k<8;k++)trim.post(x+1.53*cos(k*PI/4),y+7.36,1.53*sin(k*PI/4),.133,.109,2.72,red,7);
  if(clock){
   const dial=facets(T);
   lights.masonry(90);
   trim.masonry(89);
   for(const z of [-1,1]){
    const p=(i,R,offset=0)=>[x+R*sin(i*PI/6),y+5.18+R*cos(i*PI/6),z*(1.94+offset)];
    for(let k=0;k<12;k++){
     lights.tri(p(k,1.5),p(k+1,1.5),p(0,0),cream);
     beam(p(k,1.53),p(k+1,1.53),.146,brass);
     beam(p(k,1.13,.04),p(k,1.34,.04),.097);
    }
    beam(p(0,0,.06),p(8,.83,.06),.12);
    beam([0,0,2.07*z],[0,1.09,2.07*z],.114,ink,dial);
   }
   lights.masonry(0);
   trim.masonry(0);
   bob(dial,[x,y+5.18,0],'z',-.21);
  }
  if(light)lights.glass(x,y+7.34,0,1.29,1.29,2.68,'#ffdf7f',16);
  else{
   trim.brass(x,y+7.95,0,1.37,.67,1.59,brass,12);
   trim.brass(x,y+9.54,0,.21,.27,.5,ink,8);
   trim.brass(x,y+7.55,0,.34,.21,.47,brass,10);
  }
  trim.masonry(19);
  harbourTurn(trim,x,0,[[y+9.98,.16,ink],[y+9.98,2.63]],12);
  trim.masonry(0);
  trim.hood(x,y+9.98,0,2.63,1.13,1.18,jade,12);
  trim.hood(x,y+11.16,0,1.13,.12,2.36,red,12);
  courtLamp(trim,lights,x,y+13.52,0,.87,brass);
 }
}
