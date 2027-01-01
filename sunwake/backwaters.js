// The watersheds are broad enough to give each errand a home. The same
// plan drives cuts in the terrain, the scenery, the ledger and flight.
const secretCoasts=[
 // Three signatures per coast. The first is an easy detour from the dock.
 ['Shellsong Tunnel','The Fig Tree Inn','Lantern Crown', 'reef','inn','spire', -28,-11],
 ['Red Maple Gate','Cicada House','The Copper Kiln', 'gate','tree','kiln', 76,7],
 ['The Meltwater Organ','Star Watch','Snowbell Walk', 'ice','spire','gate', -47,15],
 ['The Lotus Pavilion','Sunken Roots','Heron Steps', 'gate','tree','reef', -52,49],
 ['Arch of Swallows','The Wind Bazaar','Sun Compass', 'reef','gate','spire', 83,22],
 ['Blueglass Grotto','The Moth Library','Inkcap Court', 'ice','spire','tree', -59,-16],
 ['Honeycomb House','The Long Trellis','Goldfinch Cairn', 'tree','gate','spire', 75,-19],
 ['The Moon Dial','Glass Harp','Milky Way Gate', 'spire','ice','gate', -51,-16],
 ['Kingfisher Lock','The Pearl Vault','Old Willow', 'gate','reef','tree', 68,39],
 ['The Blue Chimneys','Nest of Needles','Last Light Tower', 'ice','tree','spire', -14,-46]
];
function planBackwaters(r){
 const {id,centers}=r,rec=secretCoasts[id],rng=random(47743+id*31);
 const stay=[{x:15,s:16,gap:60},...r.towns.map(t=>({...t,gap:73})),
  ...r.islands.map(([x,s])=>({x,s,gap:53})),...r.spans.map(([x,s])=>({x,s,gap:74})),
  ...r.falls.map(([x,s])=>({x,s,gap:64}))];
 if(!id)for(const a of islandSites())for(const p of a.points)stay.push({x:p.x,s:p.s,gap:57});
 r.hollows=[];r.jobs={};r.basins=new Map();
 function register(p,span){
  for(let i=floor((p.x-span)/64);i<=floor((p.x+span)/64);i++)
   for(let j=floor((p.s-span)/64);j<=floor((p.s+span)/64);j++){
    const k=i+64*j;
    if(!r.basins.has(k))r.basins.set(k,[]);
    r.basins.get(k).push(p);
   }
 }
 // A village's upper quays can extend well beyond the town centre.
 // Reserve the actual roofs and an apron for the vault feet and lanterns.
 const outskirts=r.towns.flatMap(t=>t.lots.map(l=>{
  const {x,s}=townWorld(t,l.x,l.z);
  return {x,s,gap:townScale*hypot(l.width,l.depth)*.5+18};
 }));
 // Spiral from the intended locale. Reserve whole clearings before
 // choosing individual pickup locations, including both relay ends.
 function space(x,s,gap,building=false){
  let best=-Infinity,p;
  for(let i=0;i<350;i++){
   const a=i*2.39996,d=11*sqrt(i),X=x+d*cos(a),S=s+d*sin(a);
   if(abs(X-6)>344||abs(S-35)>409)continue;
   let score=Infinity;
   for(const q of stay)score=min(score,hypot(X-q.x,S-q.s)-q.gap);
   if(building&&score>best)for(const q of outskirts)score=min(score,hypot(X-q.x,S-q.s)-q.gap);
   if(score>best){p={x:X,s:S,gap};best=score}
   if(score>10)break;
  }
  stay.push(p);return p;
 }
 for(let j=0;j<3;j++){
  const goal=centers[(id+2+j*3)%8];
  const p=j?space(goal.x*.74,goal.s*.74,92,true):{x:rec[6],s:rec[7],gap:77};
  if(!j)stay.push(p);
  r.hollows.push(Object.assign(p,{name:rec[j],index:j,style:rec[3+j],seed:113+id*213+j*13}));
 }
 function reserve(key,kind,wish,terminal=false){
  const a=space(wish.x,wish.s,93);
  Object.assign(a,{key,kind,angle:rng()*TAU,water:kind==='skim'||kind==='amber',seed:round(rng()*1e6)});
  r.jobs[key]=a;
  if(!terminal&&kind==='relay'){
   const heading=atan2(-a.x,35-a.s)+.6;
   reserve(key+'End','relay',{x:a.x+148*sin(heading),s:a.s+148*cos(heading)},true);
  }
  return a;
 }
 if(id){
  reserve('home',legends[id][5],centers[(id+3)%8]);
  reserve('mill','race',centers[(id+5)%8]);
  r.gust=reserve('squall','wind',r.gust);r.rain=reserve('spray','amber',r.rain);
  reserve('star','stars',centers[5]);
  r.clouds[0][0]=r.gust.x;r.clouds[0][1]=r.gust.s;
 }
 let k=0;
 for(const b of r.chapters)for(const [j,task] of books[b].tasks.entries()){
  const wish=centers[(k*3+id)%8],t=k*2.4+id*.37;
  reserve('call'+b+'_'+j,errands[task.kind][0],k<8?wish:{x:6+156*cos(t),s:35+208*sin(t)});
  k++;
 }
 // Keep existing errands in place. Only move a hideaway if its clearing
 // touches the railway, before grading the basin or creating its marker.
 const roads=postRoads[id];
 for(const p of r.hollows){
  const {style,index}=p;
  function footing(x,s){
   const angle=atan2(x-15,s-16)+(index ? .64 : 0),cs=cos(angle),sn=sin(angle);
   let base=style==='spire'?5:style==='tree'||style==='inn'?1.2:0;
   // A mountain roost sits in a saddle close to the surrounding grade.
   // Only cut a water passage if the original watershed actually gets wet.
   if(!base){
    const samples=[];
    for(let i=0;i<35;i++){
     const u=(i%5-2)*6,v=(floor(i/5)-3)*8;
     samples.push(sculptCoast(r,x+u*cs+v*sn,s-u*sn+v*cs,'watershed'));
    }
    samples.sort((a,b)=>a-b);
    if(samples[0]>.1||samples[9]>6)base=clamp(.66*samples[10]+.34*samples[17],1.18,37);
   }
   return {x,s,angle,cs,sn,base,y:base+3.21};
  }
  const original=footing(p.x,p.s);
  // Allow for the surrounding rock garden, eaves and the train's swept width.
  const clearance=style==='inn'?36:style==='gate'?30:26;
  let site=original;
  if(nearRail(r,p.x,p.s,clearance)){
   let best=Infinity;
   for(let i=1;i<=640;i++){
    const a=i*2.399963,d=4*sqrt(i);
    if(d>=best)break;
    const x=p.x+d*cos(a),s=p.s+d*sin(a);
    if(abs(x-6)>344||abs(s-35)>409||nearRail(r,x,s,clearance)||inWonder(r,x,s,21))continue;
    if(stay.some(q=>q!==p&&hypot(x-q.x,s-q.s)<min(q.gap,65)))continue;
    if(r.towns.some(t=>onTownPlot(t,x,s,20))||roads.lots.some(([u,v])=>hypot(x-u,s-v)<38))continue;
    if(roads.paths.some(path=>path.some(([u,v,,w])=>hypot(x-u,s-v)<24+w)))continue;
    const candidate=footing(x,s);
    // Keep a waterside gate on water and a hilltop gate in the hills.
    const sameBank=(candidate.base===0)===(original.base===0);
    const cost=d+abs(candidate.base-original.base)+(sameBank?0:80);
    if(cost<best){best=cost;site=candidate}
   }
  }
  Object.assign(p,site);register(p,68);
 }
 for(const a of Object.values(r.jobs))register(a,69);
}
function shapeBackwaters(r,x,s,h,warp){
 const group=r.basins.get(floor(x/64)+64*floor(s/64));
 if(!group)return h;
 for(const a of group){
  const dx=x-a.x,ds=s-a.s;
  if(a.style){
   const u=dx*a.cs-ds*a.sn,v=dx*a.sn+ds*a.cs;
   if(a.style==='inn'){
    // A low promontory with a sheltered apron and two clear approaches.
    const edge=max(abs(u)-26,abs(v)-14,hypot(u*.73,v)-23);
    const entry=max(abs(u)-6,abs(v)-36);
    h=mix(h,a.base,ramp(18,1,min(edge,entry)+.38*warp));
    continue;
   }
   // Two meandering mouths soften back into the surrounding slope.
   // Keep the dry passage clear without a square trench at either end.
   if(abs(u)>55||abs(v)>65)continue;
   const reach=ramp(9,36,abs(v)),phase=a.seed*.75;
   const bend=reach*(4.85*sin(.117*v+phase)+.66*warp);
   const edge=hypot(u-bend,v*.619);
   const rim=edge+ramp(12,23,edge)*(.59*warp+1.7*sin(.247*v+phase)+1.25*cos(.32*u-.16*v));
   const t=ramp(37,14,rim)*ramp(64,53,hypot(dx,ds));
   const bed=a.base?a.base-.11+.095*sin(u*.77+v*.3)+.037*warp:-1.93;
   h=mix(h,a.base?bed:min(h,bed),t);
  }else{
   const d=hypot(dx,ds);
   if(d>68)continue;
   const phi=atan2(ds,dx)-a.angle;
   const rim=d+.54*warp+sin(phi*3)*3+cos(phi*5)*2;
   // Let shallow hollows drain into the meadow. Keep intentional
   // water courses, skimming ponds and existing riverbeds below the bank.
   const bed=a.water?-1.58:1.61+.173*warp+.24*sin(phi*4)*ramp(0,12,d);
   if(!a.water&&h>-.28)h=mix(h,max(h,.72+.09*warp),ramp(57,27,d));
   const level=a.kind==='race'?6.2:a.kind==='stars'?13:bed;
   const opening=ramp(.29,.91,abs(sin(phi)));
   const ledge=opening*ramp(24,40,rim)*ramp(57,42,rim);
   const goal=level+ledge*(4.3+2.9*cos(3*phi)+2.8*sin(5*phi));
   // Taper ridges and hollows into the approach, keeping open water
   // beneath the airborne challenges when the underlying bed is low.
   h=mix(h,a.water?goal:min(h,goal)+max(0,ledge)*3.2,ramp(65,32,rim));
  }
 }
 return h;
}


// The potters fire on both banks. The drying gallery joins their
// workshops above the channel, leaving both water approaches clear.
function copperKiln(b,d,fire,shell,roof,lamp){
 const brick='#a65035',soot='#3c3044',trim='#bb7140',jade='#29878a',wood='#693736';
 const bar=(u,v,w,t)=>timber(d,u,v,w,t);
 for(const side of [-1,1]){
  const x=side*9.1,z=side>0?-3.85:2.96,H=side>0?18.6:14.4;
  b.masonry(38);
  b.box(x,-2,0,9.25,3.47,23.64,'#9f7467','both');
  shell?.block(x,0,9.25,23.64,-2,1.56,'floor');
  b.masonry(19);b.box(x,1.43,0,9.6,.19,23.9,'#b37347','both');
  b.masonry(0);
  // Bottle kiln with tapered shoulders, iron hoops and an open flue.
  const profile=[[1.59,3.92],[2.02,4.13],[5.82,3.96],[7.62,3.22],[H-3.92,1.8],[H,1.48]];
  for(let j=1;j<profile.length;j++){
   const [y,r]=profile[j-1],[Y,R]=profile[j];
   b.masonry(38);b.drum(x,y,z,r,R,Y-y,j===1||j===5?'#71443c':brick,28);b.masonry(0);
   b.drum(x,Y-.14,z,R+.14,R+.14,.21,soot,28);
   b.drum(x,Y+.065,z,R+.091,R+.091,.092,trim,28);
   shell?.column(x,z,max(r,R),y,Y);
  }
  b.drum(x,H,z,1.85,1.91,.61,brick,28);
  for(let i=0;i<28;i++){
   const rim=(k,r,y)=>[x+r*cos(k*PI/14),H+y,z+r*sin(k*PI/14)];
   b.quad(rim(i,1.91,.61),rim(i+1,1.91,.61),rim(i+1,1.23,.61),rim(i,1.23,.61),trim);
   b.quad(rim(i,1.23,.61),rim(i+1,1.23,.61),rim(i+1,1.23,.17),rim(i,1.23,.17),soot);
   fire.tri(rim(i,1.23,.17),rim(i+1,1.23,.17),[x,H+.17,z],'#ec6b2c');
  }
  for(const face of [-1,1]){
   const front=z+face*4.07;
   const point=(k,r,f)=>[x+r*cos(k*PI/14),3.7+r*sin(k*PI/14),front+face*f];
   for(let i=0;i<14;i++){
    d.quad(point(i,1.43,.18),point(i+1,1.43,.18),point(i+1,1.94,.18),point(i,1.94,.18),i%2?trim:'#d59463');
    d.quad(point(i,1.94,.18),point(i+1,1.94,.18),point(i+1,1.94,-.85),point(i,1.94,-.85),brick);
    fire.tri(point(i,1.43,.01),point(i+1,1.43,.01),[x,3.64,front+face*.01],'#ffb553');
   }
   for(const k of [-1,1])d.box(x+k*1.68,1.61,front-.26*face,.5,2.11,.86,trim);
   fire.box(x,1.64,front,2.88,2.08,.07,'#ff772c');
   fire.ember(x,3,front+face*.4,13,1.65,1,1);
   for(let k=-3;k<=3;k++)d.box(x+.4*k,1.66,front+face*.11,.115,2.05+sqrt(2.05-.16*k*k),.12,soot);
   for(const y of [1.72,3.42])d.box(x,y,front+face*.15,3.14,.17,.16,soot);
  }
  for(const i of [-1,1]){
   d.drum(side*5.37,1.54,i*2.09,.34,.34,7.62,wood,10);
   bar([side*5.37,6,i*2.09],[side*3.23,8.72,i*2.09],.24,wood);
   lamp(side*5.37,8.99,i*2.53,2.06,1.59);
  }
  for(let j=0;j<6;j++){
   const X=side*5.13,Z=-10+j*3.96;
   d.box(X,1.61,Z,.96,.63,3.72,wood);
   for(let i=-1;i<=1;i++){
    const h=.48+.13*((j*3+i+1)%4),colour=[jade,'#dd9355','#6da3a7'][(j+i+1)%3];
    d.drum(X,2.24,Z+i,.24,.405,h*.55,colour,12);
    d.drum(X,2.24+h*.55,Z+i,.405,.19,h*.45,colour,12);
    d.drum(X,2.24+h,Z+i,.214,.25,.113,trim,12);
   }
  }
 }
 b.masonry(19);b.box(0,8.52,0,11.65,.48,4.92,wood,'both');b.masonry(0);
 for(const face of [-1,1]){
  for(let i=-4;i<=4;i++){
   d.box(1.27*i,8.99,face*2.18,.17,3.46,.19,wood);
   if(i%2)lamp(1.27*i,8.59,face*2.26,1.08,.85);
  }
  d.box(0,10.12,face*2.18,10.63,.115,.25,trim);
 }
 roof(0,12.38,6.65,3.14,jade);
 shell?.block(0,0,11.65,4.92,8.52,9,'floor');
 shell?.roof(0,0,6.65,3.14,12.38,q=>1.92*(1-q)**2+.12,true);
}
// Glass Harp. The two soundboards grow out of the same seam in the
// mountain. Strings stop at each soundboard, never across the flight lane.
function glassHarp(T,sky,g,b,d,lit,rand,shell){
 const gold='#f1b860',silver='#cbefff',oak='#572d4a',blue='#244371',polish='#3a878e';
 const ring=facets(T);
 for(const s of [-1,1]){
  const foot=b.bank();
  for(let i=0;i<15;i++){
   const z=rand()*21-10,x=7.7+rand()*6.8;
   crag(b,s*x,-3,z,1.51+rand()*2.6,4.52+rand()*2.73,blue,rand);
  }
  foot();
  for(let i=0;i<29;i++){
   const z=rand()*18-11,x=7.78+rand()*5.64;
   const h=6.2+rand()*6+6.7*(1-abs(z)/12);
   tideCrystal(b,s*x,-1.5,z,.48+rand()*1.52,h,s*(.5+rand()*4.48),-1.7*rand(),i*2.4,i);
   if(i%7===2)lit.ember(s*x,h*.44,z,6.17,.65,7,1);
  }
  for(let k=0;k<3;k++)shell?.column(s*10.46,k*6.5-5,4.98,-1,k===1?16:11);
  const top=t=>8.6+5.82*t-1.24*sin(t*TAU)+s*.78;
  const base=t=>1.89+.45*cos(t*PI);
  const P=(t,y,z=0)=>[s*(4.73+8.8*t),y,11.48-3.43*t+z];
  for(let j=0;j<24;j++){
   const t=j/24,u=(j+1)/24;
   const span=(shape,h,z,w,tint)=>timber(d,P(t,shape(t)+h,z),P(u,shape(u)+h,z),w,tint);
   span(base,-.31,0,1.09,oak);span(base,.14,.39,.23,gold);
   span(top,0,0,.72,blue);span(top,.33,.19,.136,gold);span(top,-.26,.34,.12,gold);
   span(top,0,.364,.109,polish);
   if(j&&j%2===0){
    timber(lit,P(t,base(t)),P(t,top(t)-.26),.058,j%6?silver:gold);
    d.stone(...P(t,top(t)-.42),.144,.29,gold,9);
    d.stone(...P(t,top(t),.417),.138,.27,gold,9);
    d.stone(...P(t,base(t)+.32),.151,.29,polish,9);
   }
  }
  for(const t of [0,1]){
   const [x,,z]=P(t,0),h=top(t);
   d.masonry(38);d.drum(x,-1.43,z,1.34,.88,4.08,'#6e6091',12);d.masonry(0);
   d.drum(x,2.63,z,.475,.298,h-2.29,blue,16);
   for(const y of [2.62,3.13,h-.61,h+.26])d.drum(x,y,z,.57,.55,.182,gold,12);
   tideCrystal(d,x,h+.37,z,.55,1.71,.18*s,-.14,t*PI,4);
   shell?.column(x,z,.68,0,h+1.78);
  }
  for(let i=0;i<15;i++){
   const t=i/14;
   tideCrystal(b,s*(5.78+rand()*6),-.78,11.91+t*3.41,.23+rand()*.67,
    1.25+rand()**2*2.53,s*rand(),.61*t,t*3,i);
  }
  lit.ember(...P(.08,3.54,.7),4.54,.69,7);
  // Two rising arms carry a suspended eight-point star.
  const arch=(i,h=0,z=0)=>{
   const a=i*PI/40;
   return [s*8.55*cos(a),4.33+8.71*sin(a)+h,1.52+z];
  };
  for(let i=0;i<20;i++){
   timber(d,arch(i),arch(i+1),.642,blue);
   for(const sign of [-1,1])timber(d,arch(i,.19,.297*sign),arch(i+1,.19,.297*sign),.16,gold);
   if(i>=10&&i%2===0){
    const l=.72+.94*sin(i*1.36)**2;
    timber(d,arch(i),arch(i,-l),.044,gold);
    tideCrystal(d,...arch(i,-l),.275,-1.09,0,0,i,i);
   }
  }
 }
 shell?.vault(0,1.52,8.55,1.28,i=>3.76+8.71*sin(i*PI/16),i=>4.92+8.71*sin(i*PI/16),16);
 shell?.block(0,1.52,3.86,.76,8.83,13.13,'vault');
 const p=(i,r,z=0)=>[cos(i*TAU/32)*r,sin(i*TAU/32)*r,z];
 for(let i=0;i<32;i++){
  timber(ring,p(i,1.83),p(i+1,1.83),.089,gold);
  if(i%4===0)ring.stone(...p(i,1.83),.142,.288,silver,8);
  const ray=k=>p(k,k%2?.36:k%4?.92:1.69);
  for(const s of [-1,1])ring.tri([0,0,.37*s],ray(i),ray(i+1),i%2?gold:silver);
 }
 const lute=ring.mesh(sky.bright);lute.position.set(0,11.13,1.52);g.add(lute);
 g.userData.harp=lute;
}

// Each hollow has a clear central aisle in the local -Z direction.
// Batches share their lighting and clipping with the rest of the coast.
function buildHollow(T,sky,r,a){
 const g=new T.Group(),b=facets(T,true),detail=facets(T,true),lamps=facets(T),rand=random(a.seed);
 const grove=woodland(T,sky,r.book,b,a.seed+88);
 const site=siteWear(r.id,a.seed,a.base<1.4);
 b.expose(site);detail.expose(site);
 const {style}=a,ink='#35283f',wood='#984836',gold='#ffb746',white='#fff1c0',skyBlue='#60dfdd';
 const colors=biomePaint[r.id],jade=colors[6],leaf=colors[7],slate=colors[3],ochre=colors[4];
 const accent=['#f4614e','#f6a43f','#6faef2','#ee667f','#e44838','#c677f1','#ffad29','#6682ee','#17aea9','#428cd3'][r.id];
 g.position.set(a.x,a.base,-a.s);g.rotation.y=-a.angle;
 const rod=(p,q,d,tint=ink)=>timber(detail,p,q,d,tint);
 function light(x,h,z,len,size=1){
  const y=h-len;
  lamps.ember(x,y-.36*size,z,size*5.34,1.21,r.id,1);
  rod([x,h,z],[x,y,z],.038);
  detail.hood(x,y-.05,z,.21*size,.15*size,.13,ink,8);
  lamps.glass(x,y-.32*size,z,.29*size,.17*size,.3*size,white,9,0.48,1);
  lamps.glass(x,y-.6*size,z,.16*size,.29*size,.28*size,gold,9,0,0.48);
  detail.brass(x,y-.66*size,z,.12*size,.17*size,.083,accent,8);
  lamps.brass(x,y-.96*size,z,.034,.02,.31*size,gold,6);
 }
 function roofs(z,y,w,l,col){
  for(const sign of [-1,1]){
   const p=(u,v)=>[u*w,y+1.92*(1-abs(v))**2+.91*u**4,z+sign*v*l];
   for(let i=0;i<14;i++)for(let j=0;j<4;j++){
    const x=i/7-1,X=x+1/7,v=j/4,V=v+.25;
    detail.inlay(p(x,v),p(X,v),p(X,V),p(x,V),14,(i%7)/7,v,(i%7+1)/7,V);
    if(j===3)rod(p(x,V),p(X,V),.138,gold);
    if(i%2===0)rod(p(x,v),p(x,V),.078,ink);
   }
  }
 }
 const shell=flightShell(r.id,'roost'+a.index,a.x,a.s,a.base,a.angle);
 if(style==='inn'){
  figTreeInn(T,sky,g,b,detail,lamps,grove,shell);
 }else{
 // Converging lanterns and small shore lights can be followed in
 // either direction. The distant end is visible through the opening.
 for(const side of [-1,1]){
  for(let j=-5;j<=5;j++){
   // Follow the outer brass rim at observatories. The old straight
   // approach put lamps and flowers through the compass inlay.
   const dial=style==='spire'&&abs(j)<=2;
   const z=dial?9.13*sin(j*PI/6):3.2*j;
   const x=side*(dial?9.13*cos(j*PI/6):style==='kiln'?3.81:3.5+.013*z*z);
   b.masonry(38);
   b.drum(x,-2,z,.43,.34,2.09,slate,8);
   b.masonry(0);
   detail.brass(x,.09,z,.36,.293,.085,'#795037',8);
   detail.ceramic(x,.175,z,.29,.22,.346,style==='spire'?'#236376':jade,8);
   courtLamp(detail,lamps,x,.521,z,1,accent);
   lamps.ember(x,.81,z,3.34,.68,r.id);
   if(j%2)grove.flowers(x+.73*side,0,z,.47);
  }
 }
 if(style==='kiln'){
  copperKiln(b,detail,lamps,shell,roofs,light);
 }else if(style==='ice'&&r.id===7){
  glassHarp(T,sky,g,b,detail,lamps,rand,shell);
 }else if(style==='reef'||style==='ice'){
  const cold=style==='ice',rock=cold?'#5290bd':slate;
  // The changing profile and gaps between shell vaults leave skylights.
  const ribs=1+(r.id%2),drift=rand()*TAU;
  for(let j=-ribs;j<=ribs;j++){
   const z=j*(ribs===1?8.2:5.4),w=6.9+1.2*cos(j*2.4+drift),h=8.1+1.58*sin(j*2.8+drift)+2.29*(1-abs(j)/ribs);
   const arch=(i,v,d)=>[cos(PI*i/16)*(w+v),1.24+sin(PI*i/16)*(h+v+.31*sin(i*3+j)),z+d];
   // Share the arched profile, including the gaps between each rib.
   const reach=i=>1.54+.31*cos(i*.84+j)+.22*cos(i*.599+drift);
   for(const side of [-1,1])shell?.block(side*(w+1.15),z,2.4,3.62,-1,5.35);

   for(let i=0;i<16;i++){
    b.masonry(cold?50:3);
    const depth=reach(i);
    // Neighbouring stones share their four rim vertices. Independent
    // depths and thicknesses left holes all down the face of each rib.
    const P=(k,t,d)=>arch(i+k,t?2.33+.19*cos((i+k)*1.35+j):0,d*reach(i+k));
    // Along the shoulders the outer rim extends sideways, not straight
    // up from the opening. Bound each rib separately, leaving the gaps.
    if(shell){
     const a=P(0,0,0),b=P(1,0,0),c=P(0,1,0),d=P(1,1,0);
     const left=min(b[0],d[0]),right=max(a[0],c[0]);
     shell.block((left+right)/2,z,right-left,2*max(depth,reach(i+1)),min(a[1],b[1]),max(c[1],d[1]),'vault');
    }
    const pale=cold?'#8fd2e7':'#74607a';
    b.quad(P(0,0,-1),P(0,0,1),P(1,0,1),P(1,0,-1),rock,.96);
    b.quad(P(0,1,-1),P(1,1,-1),P(1,1,1),P(0,1,1),pale);
    for(const side of [-1,1])b.quad(P(0,0,side),P(1,0,side),P(1,1,side),P(0,1,side),i%4?rock:pale);
    if(i>2&&i<13){
     const [x,y,Z]=P(0,0,1);
     if(cold){
      const len=1.22+.36*sin(i*5+j*2);
      tideCrystal(b,x,y+.21,Z-.17,.29,-len,.088*cos(i),-.056,i+j,i);
      if(i%3===2)tideCrystal(b,x+.22,y+.17,Z-.29,.161,-len*.63,.136,.093,j,i+1);
     }
     else grove.ivy(x,y+.29,Z,1.28+rand(),.77+rand()*1.59);
    }
   }
   b.masonry(0);
   for(const side of [-1,1]){
    const endBank=b.bank();
    for(let k=0;k<6;k++){
     const dx=side*(w+.83+k*.93),height=5+rand()*8-abs(j)*.88;
     crag(b,dx,-1.91,z+rand()*2,2+2*rand(),height,rock,rand);
     if(!cold)grove.bush(dx,height-2.13,z+1,2.96,leaf);
    }
    endBank();
    light(side*(w-.79),4.91,z,.76+rand(),1.24);
    for(let i=0;i<8;i++){
     const x=side*(4.4+rand()*1.21),Z=z+rand()*4-2,t=.58+rand()*1.82;
     if(cold){
      tideCrystal(b,x,-1,Z,.52,t+.96,side*.37,.144*sin(i),i*2.39,i);
      if(i%3===1)lamps.ember(x,t-.61,Z,3.46,1.24,r.id,1);
     }else{
      b.masonry(3);b.drum(x,-1,Z,.69,.446,t,rock,6);b.masonry(0);
      lamps.glass(x,t-1,Z,.446,.082,.37,i%3?skyBlue:white,6);
     }
    }
   }
  }
 }else if(style==='tree'){
  // An inhabited tree held up by buttress roots. The door between
  // the roots is big enough to turn through and has four ways out.
  for(let i=0;i<4;i++){
   const t=(i+.5)*TAU/4,x=cos(t),z=sin(t);
   for(let j=0;j<6;j++){
    const u=j/6,U=u+1/6,d=8.8-5.35*u*u,D=8.8-5.35*U*U;
    b.limb(x*d,j*1.58-1.25,z*d,2.34-.43*u,2.47-.4*u,1.72,wood,9,x*(D-d),z*(D-d));
   }
   for(let k=0;k<5;k++){
    const l=7+rand()*4,H=14+rand()*5;
    rod([0,10,0],[x*l,H,z*l],.83,wood);
    grove.bush(x*l,H-1.33,z*l,7.7,k%2?leaf:jade);
    grove.bush(x*l+2,H+2,z*l,5.2,k%2?leaf:accent);
    grove.ivy(x*l,H-.46,z*l,2.13,4+3*rand());
   }
   for(let j=0;j<8;j++){
    const X=x*(8.2+rand()*2.71),Z=z*(9.13+rand()*1.91),h=2.8+rand()*4.1;
    grove.ivy(X,h,Z,1.85,2.7);
    grove.bush(X,h-.32,Z,1.61,leaf);
    grove.flowers(X,h+.33,Z,.89);
   }
   for(let j=0;j<4;j++){
    const X=x*10.8,Z=z*10.8;
    grove.bush(X+2*cos(j*1.6),.15,Z+2*sin(j*1.6),3.3,j%2?leaf:jade);
   }
   light(x*5.8,7.48,z*5.8,1.8,1.36);
  }
  shell?.column(0,0,5.02,7.68,17.68);
  b.limb(0,7.68,0,5.84,3.41,10,wood,16);
  b.post(0,17.63,0,3.44,3.26,.15,wood,16);
  detail.post(0,9.29,0,6.56,6.66,.49,ink,20);
  for(let j=0;j<16;j++){
   const t=j*TAU/16,x=5.5*cos(t),z=5.5*sin(t);
   detail.ceramic(x,9.7,z,.73,.67,.3,accent,8);
   lamps.glass(x,10,z,.65,.631,1.08,white,8);
   detail.brass(x,11.08,z,.67,.93,.48,accent,8);
   detail.hood(x,11.56,z,1.3,.14,1.47,j%3?jade:ink,8);
  }
 }else if(style==='gate'){
  for(let j=-1;j<=1;j++){
   const z=j*10,y=j===0?11.7:7.21,w=j===0?11.73:8.54;
   for(const side of [-1,1]){
    const x=side*(w-3.05);
    for(const d of [-1,1]){
     const Z=z+d*1.3;
     // Seat the posts in the lintel, below the low edge of the roof tiles.
     b.post(x,-1.73,Z,.61,.41,y+1.36,accent,9);
     for(const h of [.36,1.08,y-1.3,y-.46])detail.brass(x,h,Z,.69,.64,.25,h===1.08?gold:ink,8);
     rod([x,y-2.5,Z],[x-side*2.33,y-.41,Z],.31,wood);
     light(x-side*1.08,y-1.49,Z,.62,1.19);
    }
    grove.ivy(x,y+.15,z+2.68,2.92,3.35);
   }
   shell?.block(0,z,w*1.82,3.96,y-1,y+.09,'vault');
   shell?.roof(0,z,w,2.85,y,q=>1.92*(1-q)**2+.12,true);
   b.box(0,y-.59,z,w*1.82,.68,3.96,accent);
   detail.box(0,y-1,z,w*1.61,.22,4.13,gold);
   roofs(z,y,w,2.85,j?jade:ink);
  }
 }else{
  lanternCrown(T,sky,g,b,detail,grove,accent);
 }
 if(style!=='kiln'&&!g.userData.harp)for(let i=0;i<26;i++){
  const t=TAU*i/26,x=cos(t)*16,z=sin(t)*16;
  if(abs(x)<8)continue;
  const h=2.3+3*rand();
  const endBank=b.bank();
  b.stone(x,-2,z,3.64,h+2,slate);
  endBank();
  if(style!=='ice'){
   grove.bush(x,h-.33,z,3.4,leaf);
   if(i%2)grove.tree(x,h-.6,z,5.2+rand()*7,true);
   grove.flowers(x*.85,h,z*.85,1.44);
  }
 }
 }
 g.add(b.mesh(sky.rock),detail.mesh(sky.rock),lamps.mesh(sky.bright),grove.mesh());
 // A tiny folded bird roosts in the shelter. When found, it lifts
 // away with a flock and leaves a gilded finial above the opening.
 const paper=facets(T),back=[0,0,.51],front=[0,.13,-.53],tail=[0,.74,1.31];
 for(const side of [-1,1]){
  const joint=[.29*side,.07,-.12],tip=[1.35*side,.81,.29],cheek=[.07*side,.74,-.91];
  paper.tri(back,front,joint,white);paper.tri(joint,front,tip,'#fff8d0');
  paper.tri(tip,joint,back,gold);paper.tri(back,tail,joint,accent);
  paper.tri(front,cheek,joint,gold);paper.tri(cheek,[0,.52,-1.33],[0,.66,-.82],accent);
 }
 const bird=paper.mesh(sky.bright),flock=[];
 for(let i=0;i<9;i++){const m=i?bird.clone():bird;flock.push(m);g.add(m)}
 const specks=facets(T);
 for(let j=0;j<45;j++){
  const t=j*2.4,d=1.4+rand()*1.72;
  specks.stone(d*cos(t),.2+rand()*2,d*sin(t),.033,.16,j%3?gold:white,4);
 }
 const swirl=specks.mesh(sky.bright);g.add(swirl);
 g.userData.animate=(v,t)=>{
  const found=!!(v.log.roosts&1<<a.index),age=v.rising?.index===a.index?v.rising.age:12;
  if(g.userData.harp)g.userData.harp.rotation.z=quiet?0:.091*sin(t*.78)+TAU*ramp(0,2.7,age);
  if(g.userData.wheel)g.userData.wheel.rotation.y=t*.16;
  swirl.visible=!found;swirl.rotation.y=t*.47;swirl.position.y=1.7+.32*sin(t);
  for(const [i,m] of flock.entries()){
   const pose=quiet&&v.trailScene?.kind==='flock'&&v.trailScene.p===a;
   const dt=(pose?1.2:age)-.08*i,away=found&&dt>=0&&dt<4.3&&(!quiet||pose);
   m.visible=away||!i&&!found;
   if(!m.visible)continue;
   const s=away?ramp(0,4.3,dt):0;
   const spin=t*.76+i*2.4;
   const direction=away?v.rising.direction:1;
   m.position.set(s*2.43*cos(spin),3.02+.21*sin(t*2)+2.72*s+9*s**4,direction*(-s*19+i*s*.46));
   m.scale.setScalar(away?(.78-.047*i)*ramp(1,.77,s):.81);
   m.rotation.set(.17+.19*sin(t*2.6),away?PI*s*.2+sin(spin)*.21:t*.84,.08*cos(t*2)+s*.5*sin(spin));
   if(direction<0)m.rotation.y+=PI;
  }
 };
 g.userData.animate({log:{}},0);
 return g;
}
function hiddenSights(r){
 const clues={inn:'Fly through the main doors and look by the reception desk.',tree:'Glide under the giant roots.',spire:'Slip under the brass orbits.',gate:'Duck beneath the lantern roofs.',reef:'Follow the shore lights into the arch.',ice:'Fly between the blue crystal spires.'};
 return r.hollows.map(a=>{
  const site={kind:'vista',layer:'retreats',roost:a.index,inn:a.style==='inn',id:'roost'+a.index,name:a.name,label:a.style==='inn'?'Inn':'Hideaway',who:'kiri',
   hint:(a.style==='kiln'?'Fly between the glowing furnaces, under the drying gallery.':
    a.name==='Glass Harp'?'Slip between the strings beneath the hanging star.':clues[a.style])+' Find the little folded bird.'};
  site.points=[{x:a.x,s:a.s,y:a.y,angle:a.angle,site,index:0}];
  return site;
 });
}
function foundBird(v,a){return !!(v.log.roosts&1<<a.roost)}
function birdCount(v){return ((v.log.roosts||0)&7).toString(2).split('1').length-1}
function visitHollows(v,e,previous,dt){
 if(v.rising)v.rising.age+=dt;
 for(const a of region.hollows){
  const d=hypot(e.x-a.x,e.s-a.s);
  if(d>26)continue;
  const site=v.byId['roost'+a.index];
  if(foundBird(v,site))continue;
  if(!inProgress(v,site)){
   if(d<5)notice(v,'bird'+a.index,visitHint(v,site),site);
   continue;
  }
  if(touched(e,previous,a,2.64)){
   if(a.name==='Glass Harp')for(let n=0;n<7;n++)tone(n+6,.056,.78,.056*n);
   v.log.roosts=(v.log.roosts||0)|1<<a.index;
   // A rescue can arrive through either opening. Take wing ahead of the pilot.
   const direction=(e.x-a.x)*a.sn+(e.s-a.s)*a.cs>0?-1:1;
   v.rising={index:a.index,age:0,direction};g.score=++v.log.spark;score();
   if(v.pin===site)v.pin=null;
   const at=stage();scatter(at.x,at.y,'#ffde73',20,u*.24);
   flyReceipt(v,'✓  Folded bird  ·  '+birdCount(v)+' / 3');
   baySay('kiri',birdCount(v)===3?'All three birds of '+region.short+' are free!':a.name+'  ·  A little bird takes wing!',2.64,site);
   storeBay();
  }else if(!v.seen[site.id]&&(!v.say||e.age-v.say.at>v.say.duration)){
   v.seen[site.id]=true;baySay('kiri',a.name+'  ·  '+(e.y>a.y+4?'Look below the roof':'Find the folded bird'),2.81,site);
  }
 }
}


// The pedestal, compass inlay and luminous window slits share the
// existing stone and light batches. The entire rotating instrument
// above the dial is one extra mesh.
function starClock(T,sky,g,b,lit,H){
 const brass='#e4a556',gilt='#ffdb81',enamel='#265071',blue='#253550',lip='#82b3ae';
 const dial=(a,d,y)=>[d*cos(a),y,d*sin(a)];
 b.masonry(38);
 b.drum(0,.07,0,3.39,3.14,.79,'#828499',24);
 b.drum(0,.85,0,3,2.32,H-1.05,enamel,24);
 b.masonry(0);
 const collar=(y,w,d,h,tint)=>b.drum(0,y,0,w,d,h,tint,32);
 collar(.79,3.19,3.12,.17,brass);
 collar(.96,3.1,3.05,.19,blue);
 collar(H-.97,2.53,2.62,.22,brass);
 collar(H-.75,2.66,3.75,.67,blue);
 collar(H-.08,3.76,4.07,.16,brass);
 collar(H+.08,4.07,4.07,.24,enamel);
 collar(H+.32,4.11,4.06,.081,gilt);
 collar(H+.401,3.94,3.83,.061,blue);
 for(let i=0;i<48;i++){
  const a=TAU*i/48,t=i%6===0;
  b.tri(dial(a,3.77,H+.47),dial(a-.031,t?2.86:3.53,H+.47),dial(a+.031,t?2.86:3.53,H+.47),brass);
  if(i%4)continue;
  const pt=(q,d,y)=>dial(a+q,d,y);
  // Recessed lancets between the buttresses, with a brass sill and arch.
  const L=pt(-.079,2.98,1.81),R=pt(.079,2.98,1.81);
  const A=pt(-.079,2.58,H-2.44),C=pt(.079,2.58,H-2.44),B=pt(0,2.52,H-1.76);
  lit.quad(L,A,C,R,i%3?'#ffbd73':'#ffe7a3');
  lit.tri(A,B,C,'#ffe7a3');
  for(const [p,q] of [[L,A],[A,B],[B,C],[C,R],[R,L]])timber(b,p,q,.102,brass);
  timber(b,pt(0,2.99,1.8),B,.064,blue);
  timber(b,pt(PI/12,3.03,1.13),pt(PI/12,2.46,H-.92),.24,lip);
  timber(b,pt(PI/12,2.59,H-1.38),pt(PI/12,3.62,H),.21,brass);
 }
 const hub=H+4.51;
 collar(H+.48,.86,.61,.32,brass);
 collar(H+.8,.6,.27,.42,enamel);
 collar(H+1.22,.189,.146,2.43,brass);
 const wheel=facets(T,false,true);
 function globe(x,y,z,r,col,n=12){
  const end=wheel.polish([x,y,z],[1,0,0],[0,1,0],[0,0,1]);
  const m=n/2;
  function point(i,j){
   const a=i*TAU/n,h=PI*(j/m-.5);
   return [x+r*cos(a)*cos(h),y+r*sin(h),z+r*sin(a)*cos(h)];
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const A=point(i,j),B=point(i,j+1),C=point(i+1,j+1),D=point(i+1,j);
   if(j!==m-1)wheel.tri(A,B,C,col);
   if(j)wheel.tri(C,D,A,col);
  }
  end();
 }
 globe(0,0,0,1.03,'#ffcf69',24);
 for(let i=0;i<16;i++){
  const a=i*TAU/16,d=i%4?1.33:1.68;
  const ray=(t,w,z)=>[w*cos(t),w*sin(t),z];
  const A=ray(a-.096,.98,0),B=ray(a,d,0),C=ray(a+.096,.98,0);
  for(const side of [-1,1]){
   const D=ray(a,.99,side*.126);
   wheel.tri(A,B,D,gilt);wheel.tri(B,C,D,brass);
  }
 }
 const hues=['#58babc','#d87457','#b6a2e2','#f3c291','#61a8d9','#e297a6'];
 for(let j=0;j<3;j++){
  const radius=2.04+j*.88,tilt=[.34,1.14,-.76][j],yaw=j*1.13;
  const orbit=(a,u=0,v=0)=>{
   const X=(radius+u)*cos(a),S=(radius+u)*sin(a),Z=S*cos(tilt)-v*sin(tilt);
   return [X*cos(yaw)-Z*sin(yaw),S*sin(tilt)+v*cos(tilt),Z*cos(yaw)+X*sin(yaw)];
  };
  const rim=a=>[orbit(a,-.043,-.077),orbit(a,-.043,.077),orbit(a,.043,.077),orbit(a,.043,-.077)];
  let last=rim(0);
  for(let i=1;i<=56;i++){
   const a=i*TAU/56,next=rim(a);
   for(let l=0;l<4;l++)wheel.quad(last[l],last[(l+1)%4],next[(l+1)%4],next[l],l%2?gilt:brass);
   if(i%7===0)timber(wheel,orbit(a,-.12),orbit(a,.12),.075,gilt,.18);
   last=next;
  }
  for(let k=0;k<2;k++){
   const [x,y,z]=orbit(.36+j*.77+k*PI),r=.23+.057*j+.062*k;
   globe(x,y,z,r,hues[2*j+k]);
   wheel.drum(x,y-.028,z,r+.015,r+.015,.056,gilt,14);
  }
 }
 const orbit=wheel.mesh(sky.rock);
 orbit.position.y=hub;g.add(orbit);
 g.userData.turn=t=>{orbit.rotation.y=t*.108};
}

// A silhouette on the far bank identifies the activity before its
// collectibles resolve. The compass and hit checks still target the gifts.
function* trailLandmarks(T,sky,r,sites){
 const occupied=[...r.islands,...r.falls,...r.spans,...r.towns.map(q=>[q.x,q.s]),...r.hollows.map(q=>[q.x,q.s])];
 const targets=sites.flatMap(a=>a.points),clearings=[];
 for(const site of sites){
  const kind=site.kind;
  if(site.id==='horizon'||['garden','arches','flock','friend','home'].includes(kind))continue;
  const rand=random(3815+r.id*501+site.index*719);
  const start=site.points[0];
  const mid=site.points.reduce((p,q)=>({x:p.x+q.x/site.points.length,s:p.s+q.s/site.points.length}),{x:0,s:0});
  const center=kind==='relay'||kind==='mail'?start:mid;
  const mill=kind==='wind'||kind==='race';
  const theta=rand()*TAU,H=(mill?8.58:6.52)+rand()*(mill?2.6:3.86);
  let anchor;
  for(let i=0;i<(mill?240:92);i++){
   const t=theta+i*2.4,d=(kind==='race'?41:26)+i*.39;
   const x=center.x+sin(t)*d,s=center.s+cos(t)*d;
   if(abs(x-6)>380||abs(s-35)>439)continue;
   if(onRoad(r.id,x,s)||postRoads[r.id].lots.some(([a,b])=>hypot(x-a,s-b)<32)||nearRail(r,x,s,15)||r.towns.some(t=>onTownPlot(t,x,s,13))||inWonder(r,x,s))continue;
   if(occupied.some(([a,b])=>hypot(x-a,s-b)<34)||targets.some(q=>hypot(q.x-x,q.s-s)<17))continue;
   const y=localGround(r.id,x,s);
   if(y>start.y+7)continue;
   const yaw=atan2(center.x-x,s-center.s);
   // Try turning before moving the tower. Keep the best legal plot if
   // every direction in a confined valley is partially sheltered.
   if(mill){
    const floor=max(0,y)+1.38;
    // A clear rotor alone can leave the door in a cliff or a thin
    // pedestal over the sea. Survey a full working yard and its approach.
    let low=y,high=y;
    for(let j=0;j<12;j++){
     const a=j*TAU/12,h=localGround(r.id,x+6*cos(a),s+6*sin(a));
     low=min(low,h);high=max(high,h);
    }
    if(anchor?.open&&min(low-.24,floor-high-.18,2.6-(high-low))<=anchor.yard)continue;
    const bearing=millBearing(r.id,x,s,floor+H-.48,2.97,5.69,yaw);
    const sn=sin(bearing.yaw),cs=cos(bearing.yaw);
    const ground=(d,u=0)=>localGround(r.id,x+d*sn+u*cs,s-d*cs+u*sn);
    const toe=ground(9),drop=floor-max(0,toe);
    const open=bearing.score>=0&&high<floor+H*.36;
    let yard=min(low-.24,floor-high-.18,2.6-(high-low),toe-.18,drop-.48,2.32-drop);
    for(const u of [-1,0,1])yard=min(yard,.29-abs(ground(9,u)-toe),
     .55-abs(ground(10,u)-toe),floor-.25-ground(5,u),floor-.52*drop-ground(7.6,u)+.08);
    const score=(open?10:0)+min(0,yard)+min(.25,bearing.score);
    if(!anchor||score>anchor.score||open&&yard>=0)anchor={x,s,y,yaw:bearing.yaw,score,open,toe,yard};
    if(!open||yard<0)continue;
   }else anchor={x,s,y,yaw};
   break;
  }
  if(!anchor)continue;
  const {x,s,y}=anchor;occupied.push([x,s]);
  const g=new T.Group();
  const floorY=max(0,y)+1.38;
  g.position.set(x,floorY,-s);g.rotation.y=anchor.yaw;
  const theme=biomePaint[r.id],wood='#7e4044',gold='#fbb347',paper='#fff0c2',ink='#263553',teal='#248782',red='#eb4940';
  const stone=theme[3],light=theme[4];
  const glass=kind==='skim'||kind==='amber';
  const observatory=kind==='orbit'||kind==='stars';
  // Reserve the moving silhouette as well as the foundation. Allow
  // for the crown leaning in from outside the podium on sloping ground.
  clearings.push({x,s,radius:observatory?12:glass?9.4:10});
  if(mill)clearings.push({x:x+10*sin(anchor.yaw),s:s-10*cos(anchor.yaw),radius:6.6});
  if(kind==='mail'||kind==='relay'||kind==='swift'){
   signalStation(T,sky,r,site,g,H,rand);
   yield g;continue;
  }
  const b=facets(T,false,true),lit=facets(T),grove=woodland(T,sky,r.book,b,345+site.index);
  const foundation=()=>flightShell(r.id,'marker:'+site.id,x,s,floorY,-g.rotation.y);
  const beam=(p,q,w,col=wood)=>timber(b,p,q,w,col);
  if(!glass)wildBank(b,grove,theme,site.index*719+r.id*501+3815,mill,r.id===2||r.id===9&&floorY>18);
  if(mill){
   const tower=foundation();
   tower?.column(0,0,2.66,0,H);
   tower?.column(0,0,2.29,H,H+2.61);
   g.userData.mill=true;
   windHouse(b,H,kind==='race');
   millApproach(b,floorY,anchor.toe);
   const wheel=facets(T,false,true);
   windSails(wheel,5.69,kind==='race'?red:teal);
   const m=wheel.mesh(sky.rock);m.position.set(0,H-.48,2.97);
   g.add(m);g.userData.turn=t=>m.rotation.z=t*(kind==='wind'?.73:.29);
   if(kind==='race')for(const side of [-1,1]){
    b.drum(side*4,0,0,.094,.086,6.78,ink);
    for(let j=0;j<6;j++)for(let i=0;i<2;i++)b.box(side*(4.24+.48*i),3.92+.47*j,0,.49,.47,.049,(i+j)%2?paper:ink);
   }
  }else if(kind==='bloom'||site.token==='egg'||kind==='feather'){
   const egg=site.token==='egg';
   if(!egg&&kind==='bloom'){
    g.userData.blooms=true;
    bellGarden(b,grove,H,site.index);
   }else for(let j=0;j<9;j++){
    const a=j*2.4,L=3.35*sqrt(j/9),x=L*cos(a),z=L*sin(a),h=H-3.3*L/3.35+rand()*2;
    grove.tree(x,0,z,h+4,true);
   }
   if(egg)for(let i=0;i<19;i++){
    const a=i*TAU/19;
    beam([3*cos(a),H*.59,3*sin(a)],[4*cos(a+1.24),H*.59+.82,4*sin(a+1.24)],.34);
   }
  }else if(kind==='chord'||kind==='hush'){
   g.userData.bells=true;
   chimeCourt(b,H,kind==='chord');
  }else if(observatory){
   const tower=foundation();
   tower?.column(0,0,3.42,0,H);
   tower?.column(0,0,4.14,H-.75,H+.48);
   g.userData.observatory=true;
   starClock(T,sky,g,b,lit,H);
  }else if(glass){
   g.add(tideglass(T,sky,b,grove,H,kind==='amber',rand,theme));
  }
  g.add(b.mesh(sky.rock),grove.mesh());
  if(!glass){
   const extra=lit.mesh(sky.bright);
   if(extra.geometry.attributes.position.count)g.add(extra);
  }
  yield g;
 }
 // Publish the whole survey together, before the terrain tiles are planted.
 for(const p of sites.find(a=>a.kind==='race').points){
  for(const d of [-7,0,7])clearings.push({x:p.x+d*sin(p.angle),s:p.s+d*cos(p.angle),radius:8.5});
 }
 r.landmarkClearings=clearings;
}
