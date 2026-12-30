// Macro terrain is a continuous height field. The world sampling grid
// stays fixed across zone changes and supplies the mesh, atlas and collisions.
const landStep=2;
function landHash(x,s){
 const m=Math.imul;
 let v=m(x,19349663)^m(s,73856093)^m(71,83492791);
 v=m(v^(v>>>16),0x45d9f3b);v=m(v^(v>>>16),0x45d9f3b);
 return ((v^(v>>>16))>>>0)/4294967296;
}
function detailHill(x,s,unit){
 const a=floor(x/unit),b=floor(s/unit),u=smooth(x/unit-a),v=smooth(s/unit-b);
 return mix(mix(landHash(a,b),landHash(a+1,b),u),mix(landHash(a,b+1),landHash(a+1,b+1),u),v);
}
function zoneAt(X,S){
 for(const o of origins){
  if(abs(X-o.x)>seaExtent.halfWidth+96||abs(S-o.s)>seaExtent.halfLength+96)continue;
  if(oceanDistance(X,S,o)<96)return o;
 }
}
function passageAt(X,S){
 X/=3;S/=3;
 if(X<450&&S<905&&S>-210||X<1020&&S<-40&&S>-500)return 0;
 if(X>1740&&S>400)return 4;
 if(X>1950&&S<=400||X<1120&&S< -490)return 6;
 if(X>520&&S>850)return 2;
 if(X<480)return 1;
 if(S<0)return 7;
 return 9;
}
// A chain of asymmetric arêtes with shorter ribs branching down each
// flank. Warp the watershed before cutting tributaries so ledges bend
// into the gullies. Noise at the grid scale is restricted to bare rock.
function highDivide(x,s,warp,grain){
 const a=x+warp*1.72,b=s+8*grain;
 const fold=(u,v,span)=>1-abs(2*detailHill(u,v,span)-1);
 const main=fold(a*.93+b*.39, b*.71-a*.23,47);
 const rib=fold(a*.75-b*.66+47,b*.86+a*.64,19);
 const seam=fold(a+2*grain,b*.76-a*.42,8);
 return (.17+.83*main*main)*(.6+.4*rib)+.32*rib*rib+.136*seam*seam;
}
// Branch of the western sound. The quays are on a straight deep reach
// between its S-bend and the confluence beyond the headland.
function snowglassReach(s){
 const line=-61-.49545*(s+28);
 return mix(mix(line,-112-16*cos(s*.039),ramp(0,67,s)),
            riverX(2,s),ramp(-54,-121,s));
}
function hinterland(X,S){
 const u=X*.5+16*sin(S*.022),v=S*.5+13*cos(X*.026);
 const n=detailHill(u,v,62),grain=detailHill(X,S,16),side=channelFloor(X,S);
 const ridge=(1-abs(n*2-1))**2;
 const shore=max(min(450-u,905-v,v+210),min(1020-u,-40-v,v+500));
 const lowland=max(min(u-1950,400-v),min(1120-u,-490-v));
 const sea=-2+side*ramp(.06,.59,detailHill(X+51,S,74))*(ridge*18+grain*5-3);
 if(shore>=70)return sea;
 const dune=.5+.5*sin(.095*u+.022*v+2.6*n);
 const sand=1.1+pow(dune,2.3)*(3+11*grain)+side*side*12*n;
 const hills=.5+9*n+3*grain+2.2*sin(v/18);
 const crags=-1+(.19+.81*side)*(5+24*highDivide(u,v,7*(grain-.5),n)+4*grain);
 const dry=mix(mix(crags,hills,ramp(-70,70,lowland)),sand,ramp(-70,70,min(u-1740,v-400)));
 return mix(dry,sea,ramp(-70,70,shore));
}
// Long spits shelter separate bodies of water inside the main sound.
// A low saddle between the two arms of the cape makes a skimmable cut.
function whaleSounds(x,s,h,warp,rock){
 if(abs(x)>194||s< -192||s>234)return h;
 const c=detailHill(x,s,11),wiggle=warp*.55+(c-.5)*4;
 // The long east-west ridges need cross-shore displacement too. Moving
 // their endpoints alone leaves the entire flank ruler-straight.
 const ebb=(detailHill(x+42,s-16,12)-.5)*5.6+1.39*sin(.31*x+.067*s)+.58*rock;
 function ridge(u,v,w,l,y){
  const d=hypot((u+wiggle)/w,(v+ebb*min(1,w/l))/l);
  if(d<1.17)h=max(h,-2.3+(y+rock+3*c)*ramp(1.15,.26,d)**1.29);
 }
 // Split headland by the keeper’s cottage, a crescent around the
 // race, two knife ridges north of the old keep and a sheltered cove.
 ridge(x-38-8*sin(s*.095),s-21,10,28,13);
 ridge(x-19-4*cos(s*.171),s-63,8,19,9);
 ridge(x-69,s-32-8*sin(x*.081),26,9,12);
 ridge(x-65,s-70,11,10,17);
 ridge(x+64-12*sin(s*.049),s-52,16,39,16);
 ridge(x+85,s-74+11*cos(x*.084),34,8,9);
 ridge(x+130+8*sin(s*.058),s+8,18,36,14);
 ridge(x+45+7*cos(s*.047),s-150,12,43,20);
 ridge(x+15,s-201+12*sin(x*.06),48,16,21);
 ridge(x-98+12*sin(s*.061),s-151,15,33,14);
 ridge(x+36,s+99-8*sin(x*.075),36,12,16);
 ridge(x-65,s+125+15*sin(x*.04),62,13,14);
 ridge(x-110+7*sin(s*.097),s+41,14,21,10);
 ridge(x-132+17*sin(s*.075),s-67,13,39,16);
 return h;
}
function outerBank(id){return [1,-1,1,1,-1,1,-1,1,-1,1][id]}
function riverBend(id,s){
 const t=s+id*171;
 return 6+outerBank(id)*(452+31*sin(t*.014)+14*sin(t*.038)+4*sin(.071*t));
}
function riverMeadow(id,x,s,h,warp,rock){
 const across=(x-6)*outerBank(id);
 if(across<316)return h;
 const centre=riverBend(id,s),a=(x-centre)*outerBank(id)+warp;
 const w=abs(a),curve=sin(s*.022+id),water=10+4*curve+2*sin(.082*s);
 const strand=ramp(water-3,water+9,w);
 const cliff=12+16*ramp(-.9,.9,curve);
 const wall=ramp(22+8*curve,56+7*curve,w+3*rock);
 const tooth=.5+.5*cos(s*.072+warp*.16+id+3*curve);
 const peak=wall*(cliff+(id===4?floor(5*tooth)*2.8:15*tooth*tooth)+3.76*rock);
 const bed=-2.9+strand*(4.61+.58*rock+1.32*tooth)+peak;
 return mix(h,bed,ramp(316,381,across)*ramp(120,62,w)*ramp(625,542,abs(s-35)));
}
// Island indices follow the coast atlas. Follow low shelves to the existing
// river or marsh. The first two points mark the spring and its downstream
// direction. All coordinates are on the final, expanded chart.
const islandCourses={
 '1/3':[[46,304],[41,297],[32,289],[21,282],[19,274],[12,263]],
 '3/0':[[-119,36],[-110,41],[-96,45],[-85,37],[-77,29]],
 '3/1':[[143,164],[142,153],[130,145],[118,135],[103,137],[95,128],[87,120]],
 '3/2':[[290,202],[286,211],[274,215],[260,212],[247,216],[235,205],[224,201],[211,186]],
 '3/3':[[-104,-232],[-106,-222],[-116,-215],[-131,-201],[-150,-198],[-163,-185],[-174,-167],[-196,-155]],
 '5/2':[[-101,-229],[-109,-227],[-120,-225],[-131,-212],[-141,-204],[-139,-189],[-140,-166]],
 // Round the southern roots of Honeycomb House on the way to the river.
 '6/0':[[144,-21],[136,-16],[124,-17],[112,-14],[102,-19],[94,-32],[87,-40],[73,-43],[61,-38],[46,-36],[37,-25],[18,-21]],
 '6/3':[[-143,-119],[-147,-111],[-156,-105],[-168,-100],[-184,-96]],
 '7/1':[[-170,181],[-163,187],[-152,185],[-142,175],[-134,168]],
 '7/3':[[56,-136],[60,-146],[70,-151],[81,-150],[94,-155]],
 '8/0':[[-88,-17],[-81,-11],[-70,-7],[-58,-17],[-51,-30],[-39,-37],[-31,-50]],
 '8/2':[[-113,355],[-109,346],[-102,339],[-97,329],[-94,314]]
};
// These sites sit well above the valley floor. Seat their rock gardens
// on a shoulder of the hill, keeping the landmark and its approach together.
const hillGardens=[[],[0,1,2],[2,3,5],[],[1,2],[3,4],[1,2],[4,5],[],[0,1,2,3,4]];
function planIslandBanks(r){
 r.brooks=[];
 for(const i of hillGardens[r.id]){
  const site=r.islands[i],[x,s]=site,samples=[];
  for(let j=0;j<9;j++){
   const a=j*TAU/8,d=j?8:0;
   samples.push(sculptCoast(r,x+d*cos(a),s+d*sin(a),'shelf'));
  }
  samples.sort((a,b)=>a-b);
  site.lift=clamp(samples[4]-.34,1,52);
 }
 for(const [i,site] of r.islands.entries()){
  const points=islandCourses[r.id+'/'+i];
  if(!points)continue;
  const reaches=[];
  site.brook=points;
  let [x,s]=points[0],length=0;
  // Resample once, after the rail survey. No curve fitting or allocations
  // in the terrain sampler, including during chart and collision updates.
  for(let k=1;k<points.length;k++){
   const a=points[max(0,k-2)],b=points[k-1],c=points[k],d=points[min(k+1,points.length-1)];
   const steps=Math.ceil(hypot(c[0]-b[0],c[1]-b[1])/4);
   for(let j=1;j<=steps;j++){
    const t=j/steps,u=1-t;
    const at=m=>b[m]*u*u*(1+2*t)+c[m]*t*t*(1+2*u)+.5*t*u*((c[m]-a[m])*u-(d[m]-b[m])*t);
    const X=at(0),S=at(1),dx=X-x,ds=S-s,l=hypot(dx,ds);
    reaches.push({x,s,dx,ds,l,length});
    x=X;s=S;length+=l;
   }
  }
  const xs=points.map(p=>p[0]),ss=points.map(p=>p[1]);
  r.brooks.push({reaches,x0:min(...xs)-22,x1:max(...xs)+22,s0:min(...ss)-22,s1:max(...ss)+22});
 }
}
function brookBed(r,x,s,h,warp){
 for(const b of r.brooks){
  if(x<b.x0||x>b.x1||s<b.s0||s>b.s1)continue;
  let nearest=400,along=0;
  for(const p of b.reaches){
   const u=x-p.x,v=s-p.s;
   if(u*u+v*v>576)continue;
   const t=clamp((u*p.dx+v*p.ds)/(p.l*p.l));
   const d=(u-t*p.dx)**2+(v-t*p.ds)**2;
   if(d<nearest){nearest=d;along=p.length+t*p.l}
  }
  if(nearest>=400)continue;
  // A narrow gravel throat opens into alternating runs and shallows.
  // Ease the bank into the existing hill beyond the water's edge.
  const width=1.69+.53*sin(along*.29)+.41*cos(along*.47)+.17*warp;
  const bank=max(0,sqrt(nearest)-max(1.48,width));
  const bed=-1.06+1.45*ramp(0,2.35,bank)+.82*ramp(2,5,bank)+h*ramp(2.5,15,bank);
  // Blend the two bank profiles at confluences, avoiding sharp spits.
  const blend=ramp(0,2,bank)*max(0,1-abs(h-bed)/1.25);
  h=min(h,bed)-.31*blend*blend;
 }
 return h;
}
function sculptCoast(r,localX,localS,survey=false){
 let x=(localX+6)*.5,s=(localS+35)*.5;
 const id=r.id,X=x+id*793,S=s+id*251;
 const n=detailHill(X,S,39),b=detailHill(X+38,S,15),f=detailHill(X,S,5);
 const rock=(b-.5)*3+(f-.5)*1.35,warp=(b-.5)*5+(n-.5)*7;
 // Widen on the outside bank of a bend. Tributaries and spurs respond
 // to the same drainage, instead of stamping hills independently of it.
 const u=x-riverX(id,s),slope=(riverX(id,s+6)-riverX(id,s-6))/12;
 const d=abs(u)/sqrt(1+.64*slope*slope)+.77*warp+1.4*sin(s*.06+id);
 const ridge=1-abs(n*2-1);
 const spur=.5+.5*cos(.115*s+.037*abs(u)+4*b+3*n);
 const divide=1-abs(2*detailHill(X+warp*1.4+44,S+11*n,68)-1);
 const spine=divide*divide*(.67+.33*spur);
 let h;
 switch(id){
  case 0:{
   // A deep bite in the mainland. Two long, unequal arms shelter Pip's harbour.
   const coast=abs(x+16*sin(s*.037))-86+18*sin(s*.054)+warp*2;
   const head=max(coast,s-148+cos(x*.037)*34+warp,-s-118+sin(x*.049)*21+warp);
   const bay=ramp(65,99,max(abs(x-7),s*.6,-s*.84)+warp*1.8+3.2*sin(.093*x+.12*s));
   const inlet=min(head,abs(x+24*cos(s*.051))-19+warp);
   h=mix(-3,-1.2+ramp(-7,18,inlet)*(3+14*n+rock)+ramp(14,52,inlet)*12*ridge,bay);
   break;
  }
  case 1:{
   const canyon=min(d-13,abs(s+42+sin(x*.045)*15)-7+warp);
   h=-1.9+ramp(-5,9,canyon)*(3+5.5*n+.53*rock)+ramp(2,44,canyon)*(4+13*spine+4*spur)+
    ramp(34,92,canyon)*(3+8*divide+3*b);
   break;
  }
  case 2:{
   const west=snowglassReach(s),east=112+16*sin(s/58)+8*sin(s/27);
   const reach=min(d-22-8*sin(s/34),abs(x-east)-12+.6*warp,abs(x-west)*.91-10+.69*warp);
   const divides=highDivide(x,s,warp,f);
   // Long horns run parallel to the ice flow. Their slopes break into
   // aprons before they reach sea level. Width varies along each arm.
   const spine=x<west?west-63:x<riverX(2,s)?(riverX(2,s)+west-7)*.5:
     x<east?(riverX(2,s)+east+7)*.5:east+55;
   const lateral=x-spine+warp*1.28+6*sin(.079*s+3*n);
   const crown=max(0,1-abs(lateral)/32);
   const cut=abs(sin(.102*s+.046*abs(lateral)+2.36*b+1.7*n));
   const mass=(5+7*n+12*crown+10*divides+5*cut-4*spur);
   const shoulder=clamp((reach+2*divides)/31);
   h=-2.8+ramp(-4,8,reach)*(4+2.2*b)+shoulder*(.63+.37*shoulder)*mass+
     ramp(2,18,reach)*((cut-.64)*6+1.47*rock+4.1*(divides-.49));
   break;
  }
  case 3:{
   const creeks=min(d-22,abs(x+104+25*sin(s*.056))-13,abs(x-99+28*cos(s*.044))-14,abs(s-34*cos(x*.069))-16);
   h=-1.75+ramp(-6,16,creeks)*(2.1+3.9*n+.73*rock)+ramp(13,38,creeks)*4.1*b;
   break;
  }
  case 4:{
   // Stepped bands of red sandstone interrupted by dry, wind-cut side valleys.
   const ravine=min(d-9,abs(s+74-23*sin(x*.034))-9+warp,abs(s-158+21*sin(x*.041))-8+warp);
   const mesa=ravine+13*(n-.5),dune=pow(.5+.5*sin(x*.159+s*.044+2*b),2);
   // Undercut outer banks, talus fans and three resistant sandstone beds.
   const cliff=mesa+3.9*spur+2.1*f;
   h=-1.8+ramp(-4,4,ravine)*(2.9+1.25*dune)+ramp(1,14,mesa)*4.6+
    ramp(8,11,cliff)*(6.8+1.1*rock)+ramp(13,16,cliff)*(4+1.8*b)+
    ramp(20,23,cliff)*(3+3*spur)+ramp(22,37,mesa)*(6+5*ridge)-ramp(55,87,mesa)*16;
   break;
  }
  case 5:{
   const karst=sin((x+warp)*.105)*cos((s+warp)*.081)+n*.65;
   const towers=ramp(-.24,.63,karst);
   h=-1.8+ramp(8,19,d)*(4+rock+24*towers)+ramp(19,53,d)*3*ridge;
   break;
  }
  case 6:{
   const farm=min(d-9,abs(x+112+17*sin(s*.064))-6);
   // Round shoulders between the two rivers. Keep the bank at the waterline
   // but let the broad inland swells rise over a longer run.
   const roll=4*n+1.22*b+2.8*sin(s*.041+x*.017)+farm*.084+3+.78*sin(x*.065-s*.035+1.8*n);
   h=-1.6+ramp(-1,11,farm)*(2.95+.18*roll+.09*rock)+ramp(1,23,farm)*(.74*roll-.4);
   break;
  }
  case 7:{
   const ring=hypot(x-4,(s-58)*.91)+warp;
   const caldera=ramp(76,111,ring)*ramp(157,116,ring);
   h=-2.1+ramp(7,25,d)*(caldera*(20+12*n)+ramp(97,168,ring)*(3+9*b)+
    ramp(41,12,ring)*(16+7*ridge)+rock);
   break;
  }
  case 8:{
   const braid=min(d,abs(s+42+26*cos(.032*x))+6+warp,abs(x-123+19*sin(s*.046))+3);
   const bank=braid+2.7*sin(.031*s)*Math.sign(u);
   h=-2+ramp(5,16,bank)*(3.6+2*n)+ramp(15,53,bank)*(5+7*spine+2*spur+.57*rock)+
    ramp(39,95,bank)*(4+8*divide);
   break;
  }
  case 9:{
   const ravine=abs(s-109*sin(x*.026)+.15*x+14+warp*1.79);
   const cirque=min(d+4*sin(s*.067),ravine*.79+8);
   const crest=highDivide(x-27,s,warp,b);
   const talus=clamp((cirque-9)/51);
   h=-2.1+ramp(4,16,cirque)*(4+.57*rock)+talus*(8+23*crest+4*b+6*spur)+
     ramp(20,48,cirque)*(4.6*(ridge-.5)+1.58*rock);
   break;
  }
 }
 // Keep the long divides, but let alluvial hills carry less exposed rock.
 if(id!==2&&id!==9&&id!==6&&h>3){
  const bedrock=highDivide(X,S,warp,b);
  const strength=id===8||id===3?3.1:id===4?6.3:7.5;
  h+=ramp(3,18,h)*strength*(bedrock-.61+.17*(f-.5));
 }
 x=localX;s=localS;
 if(!id)h=whaleSounds(x,s,h,warp,rock);
 // A narrow cut along a noise contour used to trace closed trenches
 // across every slope. Let the watershed define the actual ravines.
 if(h>1){
  const gentle=id===6||id===8||id===3;
  const swell=detailHill(x+34*id,s,gentle?38:29);
  const grain=detailHill(x,s,gentle?14:12);
  h+=ramp(1,12,h)*(.74+(swell-.45)*(gentle?3.25:4.7)+(grain-.5)*(gentle?.39:.82));
 }
 h=riverMeadow(id,x,s,h,warp,rock);
 h=summitRelief(id,x,s,h,warp,rock);
 if(!id)h=foamDivide(x,s,h,warp,rock);
 // Wind-scalloped coves at the waterline. Apply to the shared elevation
 // field before grading trails, quays, spillways and quest clearings.
 if(h> -1.36&&h<2.1){
  const drift=detailHill(x+warp*1.18+id*139,s+rock*2,8)-.5;
  const inlet=detailHill(x+21*id,s+warp,17)-.5;
  h+=ramp(-1.36,-.26,h)*ramp(2.1,.34,h)*(drift*.96+inlet*1.13+.23*sin(x*.52+s*.36+rock));
 }
 for(const p of r.sources){
  const dx=x-p.x,ds=s-p.s,k=p.great?122:54;
  if(abs(dx)>k||abs(ds)>k)continue;
  h=springBank(p,h,(dx*p.c-ds*p.n)*p.d,-dx*p.n-ds*p.c,warp,rock);
 }
 if(survey==='watershed')return h;
 h=shapeBackwaters(r,x,s,h,warp);
 // Carve approaches, with no flat vertical cuts behind the structures.
 for(let slot=0;slot<r.spans.length;slot++){
  const [a,b,angle]=r.spans[slot];
  const dx=x-a,ds=s-b;
  if(abs(dx)>56||abs(ds)>56)continue;
  const u=dx*cos(angle)-ds*sin(angle),v=dx*sin(angle)+ds*cos(angle);
  if(slot&&!(slot%2)){
   // Cut a narrow, sinuous inlet under the arch. Let the original shore
   // return in uneven spurs beyond its two feet, fading at the survey edge.
   const q=ramp(4,26,abs(v)),bend=q*(6.8*sin(v*.125+a)+warp*1.23);
   const shoal=abs(u-bend)+ramp(5,12,abs(u))*q*(2.1*rock+1.74*sin(v*.64+u*.31));
   const cove=max(shoal*.91,abs(v)*.42)+.16*abs(v);
   const cut=-2+44*ramp(9.6,32.4+warp*.58,cove)**1.72;
   h=mix(h,min(h,cut),ramp(55,39,max(abs(dx),abs(ds))));
  }else if(abs(dx)<=32&&abs(ds)<=32){
   h=min(h,-2+49*ramp(11,31+warp*.44,hypot(u*.97,v*.78))**1.48);
  }
 }
 if(survey!=='shelf')for(const site of r.islands){
  const [a,b]=site;
  if(abs(x-a)>32||abs(s-b)>32)continue;
  if(site.lift)continue;
  if(site.brook){
   const u=x-a,v=s-b,t=atan2(v,u);
   const rim=hypot(u*.92,v)+1.42*sin(3*t+a)+.86*cos(5*t+b)+.36*warp;
   h=min(h,-1.34+1.78*ramp(7.9,12.5,rim)+h*ramp(12,27,rim));
  }else h=mix(h,-1.1,ramp(26+warp,5,hypot(x-a,s-b)));
 }
 for(const town of r.towns){
  const dx=(x-town.x)/townScale,ds=(s-town.s)/townScale;
  if(abs(dx)>94||abs(ds)>94)continue;
  const side=abs(dx*town.cs-ds*town.sn),along=abs(dx*town.sn+ds*town.cs);
  // Give a dry high street room for a river bend. Connect canal mouths
  // to the nearest reach gradually, without a squared-off dam at either end.
  if(town.onRiver){
   const segment=clamp(dx*town.sn+ds*town.cs,-23,23);
   const signed=dx*town.cs-ds*town.sn;
   const curve=ramp(76,51,along);
   const offset=town.ground?(town.x<watercourse(id,town.s)?1:-1)*(20+2*cos(segment*.124)):0;
   const line=mix((x-watercourse(id,s))/townScale,signed-offset,curve);
   const bed=-1.85+38*ramp(town.ground?3:5,18,abs(line))**2;
   h=mix(h,min(h,bed),ramp(82,57,along)*ramp(47,31,side));
  }
  h=villageBed(town,dx*town.cs-ds*town.sn,-dx*town.sn-ds*town.cs,h,warp,rock);
 }
 if(id&&abs(x-15)<42&&abs(s-16)<42)h=min(h,-2+62*ramp(10,30,hypot(x-15,s-16)*.73)**2);
 if(id&&s<23&&s>-17)h=min(h,-1.8+61*ramp(9,26,abs(x-15-(s-16)*Math.tan(r.dock.heading)))**2+36*ramp(-3,-17,s)+36*ramp(16,23,s));
 if(!survey)h=wonderLand(r,x,s,h,warp);
 // Ease the tallest peaks under the flight ceiling without flat tops.
 h=h>48?48+29*Math.tanh((h-48)/29):max(-4,h);
 if(survey==='shelf')return h;
 for(const i of hillGardens[id]){
  const site=r.islands[i],dx=x-site[0],ds=s-site[1];
  if(abs(dx)>30||abs(ds)>30||!site.lift)continue;
  const radius=hypot(dx,ds);
  const foot=site.lift+.41+.13*sin(.49*dx+.37*ds)+.035*warp;
  h=mix(h,foot,ramp(25+.57*warp,9,radius));
 }
 return r.brooks?.length?brookBed(r,x,s,h,warp):h;
}
function uncutGround(X,S,o=zoneAt(X,S)){
 if(!o)return hinterland(X,S);
 const edge=oceanDistance(X,S,o),h=sculptCoast(waters[o.id],X-o.x+6,S-o.s+35);
 return edge>0?mix(h,hinterland(X,S),ramp(0,96,edge)):h;
}
// Cache the quantised vertices, including the blending apron. The same
// samples are used even if the renderer has not reached a tile yet.
function worldGround(X,S){
 const o=zoneAt(X,S);
 if(!o)return min(hinterland(X,S),railway.railBed(X,S));
 const r=waters[o.id],x=X-o.x,s=S-o.s;
 const w=seaExtent.halfWidth+97,d=seaExtent.halfLength+97;
 const grid=r.ground??=new Float32Array(w*d).fill(NaN);
 const k=(x+w-1)/2+w*((s+d-1)/2);
 if(Number.isFinite(grid[k]))return grid[k];
 const cut=lanternSurvey(r).bed.get(roadKey(x+6,s+35));
 // Cut the brook first so the post road meets its bridge flush. Only
 // the two abutments can raise the bank. Water continues under the span.
 const raw=uncutGround(X,S,o);
 const bed=gradeRoad(o.id,x+6,s+35,o.id===0&&!cut?bellsongBank(x+6,s+35,raw):raw,cut);
 const h=min(bed,railway.railBed(X,S));grid[k]=h;return h;
}
// A centre sample splits a two-metre cell into four triangles. It softens
// the long diagonal on saddles while keeping every shared edge identical.
function centreLift(a,b,c,d){
 return clamp((b+c-d-a)*.25,-.63,.63);
}
function landHeight(a,b,c,d,u,v){
 return a*(1-max(u,v))+d*min(u,v)+(u>v?b:c)*abs(u-v)+
  centreLift(a,b,c,d)*2*min(u,v,1-u,1-v);
}
function groundAt(X,S){
 const x=floor(X/2)*2,s=floor(S/2)*2,u=(X-x)/2,v=(S-s)/2;
 return landHeight(worldGround(x,s),worldGround(x+2,s),worldGround(x,s+2),worldGround(x+2,s+2),u,v);
}
function localGround(id,x,s){
 const o=origins[id];return groundAt(x+o.x-6,s+o.s-35);
}

// Shaded relief sampled on the very same world grid as the 3D terrain.
// Include the wilds outside the story boundary on all four sides.
function reliefSheet(r){
 if(r.relief)return r.relief;
 const d=4,o=origins[r.id],sheet=document.createElement('canvas');
 const w=sheet.width=380,h=sheet.height=380;

 // Cartographic elevation tints, a restrained hillshade and surveyed
 // shorelines replace the high-contrast 3D landscape colours.
 const H=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)H[y*w+x]=worldGround(o.x+(x-w/2)*d,o.s+(h/2-y)*d);
 shadeChart(sheet,H,d,false,r.id);
 return r.relief=sheet;
}
// One continuous plate including the high passes and open sea. Resample
// even vertices to share the renderer's height cache and actual rail cuts.
function worldPlate(){
 if(worldPlate.sheet)return worldPlate.sheet;
 const sheet=document.createElement('canvas'),w=sheet.width=sheet.height=384;
 const H=new Float32Array(w*w),d=1000/(w*.089);
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
  const x=2*Math.round((4320-500/.089+(i+.5)*d)*.5);
  const s=2*Math.round((1260+480/.089-(j+.5)*d)*.5);
  H[w*j+i]=worldGround(x,s);
 }
 // At this scale dozens of small ridges fall within one printed mile.
 // Filter those frequencies while keeping the shoreline in place.
 const relief=new Float32Array(H);
 for(let y=1;y<w-1;y++)for(let x=1;x<w-1;x++){
  const k=y*w+x;
  if(H[k]>0)relief[k]=.25*H[k]+.1875*(H[k+1]+H[k-1]+H[k-w]+H[k+w]);
 }
 shadeChart(sheet,relief,d,true,-1);
 return worldPlate.sheet=sheet;
}
function shadeChart(sheet,H,d,overview,id){
 const {width:w,height:h}=sheet,ctx=sheet.getContext('2d'),im=ctx.createImageData(w,h);
 const snowy=id===2||id===9,sand=id===4;
 const colours=[[118,190,207],[172,219,219],[249,226,168],sand?[237,196,136]:[191,216,158],
   sand?[221,160,113]:[153,196,155],snowy?[197,217,224]:[199,193,146],snowy?[227,240,240]:[212,176,137],[247,239,210]];
 const stops=[-3,-.14,0,2,10,18,27,42];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const j=y*w+x,v=H[j],east=H[j+(x<w-1?1:0)],west=H[j-(x?1:0)],north=H[j-(y?w:0)],south=H[j+(y<h-1?w:0)];
  let k=1;while(k<7&&v>stops[k])k++;
  const f=ramp(stops[k-1],stops[k],v);
  const contour=!overview&&v>4&&floor(v/8)>floor(min(east,south)/8);
  const edge=v>0&&min(north,west,east,south)<=0;
  const shade=clamp(1+(east+south-west-north)*.034/(id===-1?3:d/4),.83,1.16)*(edge?.82:contour?.933:1);
  for(let a=0;a<3;a++)im.data[4*j+a]=shade*mix(colours[k-1][a],colours[k][a],f);
  im.data[4*j+3]=255;
 }
 ctx.putImageData(im,0,0);
}

// Distance to emergent land on a four-metre grid. Two chamfer sweeps give
// both sides of a river their own shallow tint even in a shaded gorge.
function* soundRiver(r){
 if(r.banks)return;
 const n=256,field=new Float32Array(n*n),o=origins[r.id];
 for(let j=0;j<n;j++){
  for(let i=0;i<n;i++){
   const k=i+j*n,s=j*4-512,x=i*4-512;
   let d=worldGround(o.x+x,o.s+s)>-.23?0:40;
   if(i)d=min(d,field[k-1]+4);
   if(j)d=min(d,field[k-n]+4);
   if(i&&j)d=min(d,field[k-n-1]+5.657);
   if(i<n-1&&j)d=min(d,field[k-n+1]+5.657);
   field[k]=d;
  }
  if(!(j%8))yield;
 }
 const banks=new Uint8Array(field.length);
 for(let j=n-1;j>=0;j--)for(let i=n-1;i>=0;i--){
  const k=i+n*j;
  let d=field[k];
  if(i<n-1)d=min(d,field[k+1]+4);
  if(j<n-1)d=min(d,field[k+n]+4);
  if(i<n-1&&j<n-1)d=min(d,field[k+n+1]+5.657);
  if(i&&j<n-1)d=min(d,field[k+n-1]+5.657);
  field[k]=d;banks[k]=min(255,round(9*d));
 }
 r.banks=banks;
}
