// The same island can sit in a mountain pool or out at sea. Survey in
// the parent coast's frame, even while streaming a neighbouring zone.
function islandWalk(coast,i,r,h,occupied){
 if(![0,1,3,4,5,7,9,11,15].includes(i))return;
 const [x,s,turn,,,scale=1]=coast.islands[i];
 const lift=coast.islands[i].lift||0;
 const start=r*.614,knee=r*.82,top=h+.096;
 let best,score=Infinity;
 for(let j=0;j<36;j++){
  const angle=j*TAU/36,c=cos(angle),n=sin(angle);
  if(occupied(-n*start,c*start,.83))continue;
  const C=cos(turn+angle)*scale,S=sin(turn+angle)*scale;
  const ground=(u,z)=>localGround(coast.id,x+C*u-S*z,s-S*u-C*z)-lift;
  const high=z=>max(ground(-.83,z),ground(0,z),ground(.83,z));
  const low=z=>min(ground(-.83,z),ground(0,z),ground(.83,z));
  function offer(kind,end,y,cost){
   const grade=abs(top-y)/(end-knee);
   cost+=grade*3+.19*(1-c);
   if(cost>=score||grade>.684)return;
   const level=z=>mix(top,y,clamp((z-knee)/(end-knee),0,1));
   // Check both edges and the centre, not just the two ends.
   for(let z=start;z<end;z+=.32)if(high(z)>level(z)-.065)return;
   best={kind,angle,c,n,start,knee,end,top,y,level,ground};score=cost;
  }
  // Step off onto a gentle shelf with room to walk on beyond the lights.
  for(let z=r+2;z<=min(13,r+8);z+=.45){
   const lo=low(z),hi=high(z);
   if(lo<.12||hi-lo>.32||hi>top+1.4)continue;
   let slope=hi-lo,prev=hi;
   for(let k=1;k<=7;k++){
    const a=low(z+k*.5),b=high(z+k*.5);
    if(a<.065){slope=Infinity;break}
    slope=max(slope,b-a,abs(prev-b)*2);prev=b;
   }
   if(slope<.48)offer('bridge',z,hi+.114,slope*4+.08*abs(z-r-5));
  }
  // Leave open water for the hull, including a little room to cast off.
  const end=max(r+3.4,knee+(top-.55)*1.69);
  if(!lift&&end<13.8){
   let open=true;
   for(let z=r+.75;z<=end+4&&open;z+=.55)
    if(max(high(z),ground(-1.72,z),ground(1.72,z))>-.44)open=false;
   if(open)offer('dock',end,.55,.38);
  }
  // A steep enclosed pool can have neither. Keep a railed viewing
  // balcony on the island side, facing out across the widest water.
  const edge=r+1.86;
  if(score>=10&&high(edge)<top-1){
   let rise=0;
   for(const d of [2,4,7,12,18])rise=max(rise,(high(edge+d)-top-1)/d);
   offer('lookout',edge,top,10+rise);
  }
 }
 return best;
}
// One flight of stairs with a flat entrance on the island. Keep planks,
// posts, light sources and the shore in the same local coordinate system.
function cedarWalk(b,light,walk){
 const {c,n,start,knee,end,top,y,level,ground,kind}=walk;
 const fix=b.plot(),glow=light.plot(),ink='#432c3b',red='#a13e32',gold='#f1b756';
 function boards(from,to,count){
  for(let j=0;j<count;j++){
   const a=mix(from,to,j/count),z=mix(from,to,(j+1)/count);
   const height=max(level(a),level(z)),t=(j*13%17)*.049;
   b.inlay([-.84,height,z],[.84,height,z],[.84,height,a],[-.84,height,a],9,0,t,1,t+.19,j%3?'#f3bb8b':'#da9a6e');
   // The riser belongs on the downhill edge, including the last step.
   const edge=y>top?a:z,base=level(edge);
   if(height>base)b.quad([-.84,height,edge],[.84,height,edge],[.84,base,edge],[-.84,base,edge],red);
   for(const x of [-.84,.84])b.quad([x,height,a],[x,height,z],[x,level(z)-.19,z],[x,level(a)-.19,a],ink);
  }
  b.quad([-.84,level(from)-.19,from],[.84,level(from)-.19,from],[.84,level(to)-.19,to],[-.84,level(to)-.19,to],ink);
 }
 boards(start,knee,Math.ceil((knee-start)/.247));
 boards(knee,end,Math.ceil((end-knee)/.238));
 for(const z of [start,end])b.box(0,level(z)-.23,z,1.69,.224,.058,red);
 const sections=Math.ceil((end-knee)/2.21);
 for(const d of [-1,1]){
  const x=.738*d;
  for(let i=-1;i<=sections;i++){
   const z=i<0?start:mix(knee,end,i/sections),v=level(z);
   const tall=i===0||i===sections;
   const foot=i<0?v-.47:min(v-.36,ground(x,z)-.28);
   const cap=v+(tall?2.31:.785);
   b.masonry(19);b.drum(x,foot,z,.097,.066,cap-foot,ink,7);b.masonry(0);
   b.brass(x,cap-.069,z,.091,.081,.076,gold,7);
   if(tall){
    b.hood(x,cap,z,.136,.049,.115,'#244450',8);
    b.brass(x,v+.79,z,.091,.09,.057,gold,7);
   }
   if(i<0)continue;
   const prev=i?mix(knee,end,(i-1)/sections):start;
   for(const h of [-.22,.36,.71])
    timber(b,[x,level(prev)+h,prev],[x,v+h,z],h<0?.156:h>.5?.082:.041,h>.5?red:ink,h<0?.22:h>.5?.079:.044,false);
   if(v-foot>1.7){
    timber(b,[x,v-1.15,z],[0,v-.24,z],.117,red);
    b.brass(x,v-1.19,z,.111,.109,.085,gold,7);
   }
  }
  const count=2*Math.ceil((end-knee)/.86);
  const sag=t=>[x,mix(top,y,t)+2.19-.437*sin(t*PI),mix(knee,end,t)];
  for(let j=0;j<count;j++){
   const a=sag(j/count);
   timber(b,a,sag((j+1)/count),.023,ink,.023,false);
   if(j%2===0)continue;
   const [u,v,z]=a;
   b.brass(u,v-.099,z,.017,.012,.1,ink,5);
   b.hood(u,v-.088,z,.092,.05,.039,ink,8);
   light.glass(u,v-.308,z,.078,.116,.135,j%4===1?'#fa516a':'#f5993e',8,0,.59);
   light.glass(u,v-.173,z,.116,.079,.092,'#ffd99d',8,.59,1);
   light.ember(u,v-.19,z,1.74,.75);
   b.brass(u,v-.335,z,.064,.074,.03,ink,6);
   b.satin(u,v-.439,z,.021,.011,.112,red,5);
  }
 }
 if(kind==='bridge'){
  // A stone sill and a short fan of worn treads return to dry ground.
  b.masonry(38);b.box(0,y-.73,end-.148,1.81,.676,.292,'#aa8563');b.masonry(0);
  for(let j=0;j<7;j++){
   const z=end+.244+j*.443,x=.032*j*sin(j*.6),v=ground(x,z);
   const r=.823-.048*j;
   b.masonry(38);b.drum(x,v-.37,z,r,r-.023,.474,j%3?'#dabb95':'#b99c7c',8+j%3,0,0,.204/r);b.masonry(0);
  }
 }else if(kind==='lookout'){
  // Close the end with a rail and a little brass telescope on a tripod.
  for(const h of [.36,.71])timber(b,[-.746,y+h,end],[.746,y+h,end],.068,red);
  const eye=[0,y+1.08,end-.57];
  for(let j=0;j<3;j++){
   const a=TAU*j/3;
   timber(b,[.354*sin(a),y,end-.57+.354*cos(a)],eye,.058,ink);
  }
  b.stone(0,eye[1]-.106,eye[2],.128,.21,red,9);
  const pivot=b.plot();
  harbourTurn(b,0,0,[[-.47,0,ink],[-.47,.046,ink],[-.411,.046,gold],[-.408,.068,gold],
   [-.357,.068,ink],[-.356,.057,'#653933'],[-.12,.069,gold],[-.109,.09,'#2c5d60'],
   [.25,.103,gold],[.257,.116,gold],[.39,.116,ink],[.398,.14,gold],[.46,.14,gold],
   [.46,.114,ink],[.428,.109,'#398295'],[.445,0]],12);
  pivot((p,i)=>{
   const t=p[i+1],v=p[i+2];
   p[i+1]=eye[1]+t*.8-v*.6;p[i+2]=eye[2]+t*.6+v*.8;
  });
 }else{
  // The moored boat lies across the end, clear of the last pair of posts.
  for(const x of [-.49,.49]){
   b.drum(x,y-.025,end-.083,.052,.043,.099,ink,7);
   b.box(x,y+.068,end-.083,.223,.042,.071,gold);
  }
 }
 const align=(p,i)=>{
  const x=p[i],z=p[i+2];p[i]=x*c-z*n;p[i+2]=x*n+z*c;
 };
 fix(align);glow(align);
}
function festoon(T,sky,group,index,r,h,grove,occupied,walk){
 const b=facets(T),light=facets(T),rand=random(6081+index*11);
 const bark='#624054';
 if(walk)cedarWalk(b,light,walk);
 if([0,1,4,6,8,9,12,15].includes(index)){
  // A windswept crown with shaded petals below the fine flowering tips.
  // Reuse the island's foliage batch so blossoms sway with the grove.
  const crowns=[];
  for(let j=0;j<3;j++){
   // Ornamental cherries are a second planting pass. Reserve the full
   // crown, including the wind lean, against roofs and rotating sails.
   let t,x,z,clear=false;
   for(let k=0;k<24;k++){
    t=2.4+j*1.17+.6*index+TAU/24*(k%2?1:-1)*Math.ceil(k/2);
    x=r*.578*cos(t);z=r*.578*sin(t);
    if(occupied(x+.32,z+.14,2.66)||crowns.some(p=>hypot(p.x-x,p.z-z)<3.53))continue;
    clear=true;break;
   }
   if(!clear)continue;
   crowns.push({x,z});
   const lift=.846+rand()*.31;
   b.limb(x,h-.29,z,.161,.079,lift*1.91+.29,bark,8,.32,.14);
   for(let k=0;k<7;k++){
    const a=k*2.4+t,d=(1.37-k*.115)*(.74+.45*rand());
    const X=x+.32+d*cos(a),Y=h+lift*(2.07+.19*k+rand()*.46),Z=z+.14+d*sin(a);
    const jnt=lift*(1.05+.119*k),u=x+.32*jnt/(lift*1.91),v=z+.14*jnt/(lift*1.91);
    b.limb(u,h+jnt,v,.086,.029,Y-h-jnt,bark,6,X-u,Z-v);
    const w=1.26+.62*rand();
    grove.spray(X,Y,Z,w*1.46,w*.91,k<3?'#aa426a':'#ee8592',7,true);
    for(let m=0;m<4;m++){
     const A=a+m*1.91,L=rand()*.42+.18,cap=Y+.34+rand()*.29;
     grove.spray(X+cos(A)*L,cap,Z+sin(A)*L,w*.89,w*.67,cap>Y+.51?'#ffdad0':'#ffa69e',7,true);
    }
   }
  }
 }
 if([0,1,3,4,5,6,7,8,9,11,12,15].includes(index))group.add(b.mesh(sky.rock));
 if(walk)group.add(light.mesh(sky.bright));
}
function postBalloon(T,sky,color){
 const b=facets(T,false,true);
 letterBalloon(b,color);
 return b.mesh(sky.rock);
}
function bayVisitors(T,scene,sky,objectives){
 const decor=new T.Group(),gifts=new T.Group(),geometry={};
 scene.add(decor);objectives.add(gifts);
 // The introductory rendezvous is out on the water. Give the inland
 // postmasters a timber mail float without moving the tutorial route.
 let landing;
 function mailFloat(){
  const b=facets(T,true),oak='#81442f',brass='#ffbb53',paint='#246869';
  b.expose(siteWear(0,731,true));
  b.masonry(19);
  for(const d of [-1,1]){
   b.box(0,-.67,d*1.18,4.68,.54,.62,paint);
   b.box(0,-.31,d*1.76,4.85,.18,.14,oak);
   for(const k of [-1,1]){
    b.block(94,d*2.21,-.78,k*1.62,.25,1.27,.25,oak);
    b.block(89,d*2.21,.37,k*1.62,.27,.072,.27,brass);
   }
  }
  for(let j=0;j<10;j++){
   const x=(j-4.5)*.48;
   b.box(x,-.15,0,.474,.15,3.54,j%3?'#bf8056':'#aa6843','open');
   const corner=(d,k)=>[x+d*.237,0,k*1.77];
   pierBoards(b,corner(-1,-1),corner(-1,1),corner(1,1),corner(1,-1),j,1);
  }
  // Tied parcel and a bright pennant on the aft side.
  b.box(-1.53,0,-.93,.81,.58,.69,'#d59b5a');
  b.box(-1.53,0,-.93,.097,.59,.7,'#fff0bc');
  b.box(-1.53,.58,-.93,.82,.014,.087,'#fff0bc');
  b.box(-2.21,.48,-1.62,.065,1.58,.065,oak);
  b.block(89,-2.21,2.06,-1.62,.12,.12,.12,brass);
  b.masonry(0);
  b.canvas([-2.22,1.56,-1.62],[-2.22,2,-1.62],[-3.01,1.94,-1.51],[-3.01,1.63,-1.51],'#ce3834',.58);
  const m=b.mesh(sky.rock);decor.add(m);return m;
 }
 const balloons=mailBalloons.map(([x,y,s,k,c])=>{
  const m=postBalloon(T,sky,c);m.scale.set(1.71*k,1.58*k,1.71*k);decor.add(m);return {x,y,s,m};
 });
 function gift(kind){
  if(geometry[kind])return geometry[kind];
  const b=facets(T),gold='#ffbf42',rose='#ff737b',cream='#fff3bf';
  if(kind==='mail'){
   b.box(0,-.52,0,1.57,1,.21,cream);
   for(const d of [1,-1]){
    b.tri([-.79,.5,d*.128],[.79,.5,d*.128],[0,-.21,d*.128],rose);
    b.stone(0,-.16,d*.16,.19,.33,gold);
   }
  }else if(kind==='berry'){
   b.stone(0,-.63,0,.56,1.14,'#e63259');
   b.stone(-.18,.02,.48,.099,.18,cream);
   timber(b,[0,.41,0],[.13,.86,0],.095,'#416530');
   b.tri([.08,.63,0],[.64,.86,0],[.46,.46,.09],'#67ce70');
  }else if(kind==='flag'){
   timber(b,[-.46,-.84,0],[-.46,.86,0],.071,gold);
   b.quad([-.45,.83,0],[.61,.62,.1],[.72,-.02,.04],[-.45,.08,0],rose);
   b.tri([-.24,.75,.06],[.28,.38,.14],[-.24,.18,.06],cream);
  }else if(kind==='tag'){
   b.box(0,-.72,0,.79,1.16,.14,'#da7d2b');
   b.box(0,-.64,0,.66,1,.17,gold);
   for(const d of [-1,1]){
    timber(b,[0,.25,0],[d*.45,.83,.04],.15,rose);
    timber(b,[d*.45,.83,.04],[0,.62,.13],.13,'#ff9691');
    timber(b,[0,.37,0],[d*.79,-.2,-.13],.14,'#bd3343');
    b.stone(0,-.2,.099*d,.092,.2,'#753b38');
    b.box(0,-.43,.094*d,.09,.22,.029,'#753b38');
   }
  }else if(kind==='note'){
   for(const d of [-1,1]){
    b.stone(d*.41-.17,-.72+.13*d,0,.315,.42,'#8fefff');
    timber(b,[d*.41,-.48+.13*d,0],[d*.41,.68+.13*d,0],.107,cream);
   }
   timber(b,[-.44,.55,0],[.44,.81,0],.22,gold);
  }else if(kind==='wick'){
   b.drum(0,-.5,0,.41,.41,1,'#74ffd4',12);
   for(let j=0;j<6;j++)timber(b,[.41*sin(j*PI/3),-.5,.41*cos(j*PI/3)],[.41*sin(j*PI/3),.5,.41*cos(j*PI/3)],.052,gold);
   for(const d of [-1,1])b.drum(0,d*.5-.11,0,.53,.43,.22,'#df862e',12);
   b.stone(0,.57,0,.14,.29,gold);
  }else if(kind==='wax'){
   for(let j=0;j<12;j++)b.stone(.52*cos(j*PI/6),.52*sin(j*PI/6)-.19,0,.232,.4,'#d33559');
   for(const d of [-1,1]){
    b.box(0,-.19,d*.212,.81,.38,.1,gold);
    b.box(-.22,.19,d*.212,.27,.2,.1,gold);
    for(const j of [-1,1])b.stone(j*.229,-.411,d*.212,.105,.21,cream);
   }
  }else if(kind==='tick'){
   for(let j=0;j<12;j++)b.stone(.8*sin(j*PI/6),.8*cos(j*PI/6)-.07,0,.07,.14,j%3?gold:cream);
   timber(b,[0,0,0],[.24,.68,.01],.089,cream);
   timber(b,[0,0,0],[-.45,.15,.01],.126,gold);
   b.stone(0,-.17,0,.17,.34,rose);
  }else if(kind==='echo'){
   for(const d of [-1,1]){
    const col=d<0?'#a883f6':'#ffc3e1';
    b.drum(d*.31,-.74,0,.035,.28,.7,col,6);
    b.drum(d*.31,-.04,0,.28,.012,.78+.15*d,cream,6);
   }
  }else if(kind==='pearl'){
   b.stone(0,-.42,0,.608,1.14,'#f7dfec');
   for(const d of [-1,1]){
    b.stone(.18,.17,d*.46,.121,.26,'#ffffff');
    timber(b,[0,-.7,0],[d*.74,-.29,0],.15,'#64eddd');
   }
   b.stone(0,-.85,0,.188,.36,gold);
  }else if(kind==='orbit'){
   for(let i=0;i<18;i++){
    const pt=a=>[.53*sin(a),.61+.53*cos(a),0];
    timber(b,pt(i*TAU/18),pt((i+1)*TAU/18),.175,gold);
   }
   b.box(0,-1.1,0,.191,1.29,.183,gold);
   for(const y of [-.75,-1])b.box(.23,y,0,.44,.135,.165,cream);
  }else if(kind==='egg'){
   b.stone(0,-.74,0,.63,1.46,cream);
   for(let i=0;i<7;i++)b.stone(.52*cos(i),-.2+.3*sin(3*i),.52*sin(i),.112,.15,'#6bdadd');
  }else if(kind==='hush'){
   b.drum(0,-.72,0,.32,.52,1.34,'#ffee81',8);
   b.drum(0,.55,0,.68,.19,.31,rose,8);
   b.drum(0,-.84,0,.2,.44,.22,rose,8);
   for(let i=0;i<8;i++)timber(b,[.32*sin(i*.785),-.72,.32*cos(i*.785)],[.52*sin(i*.785),.62,.52*cos(i*.785)],.05,rose);
  }else if(kind==='chord'){
   b.drum(0,-.26,0,.57,.36,.66,gold,18);
   b.drum(0,.39,0,.36,.19,.28,cream,18);
   b.drum(0,-.41,0,.662,.55,.15,cream,18);
   b.stone(0,-.72,0,.2,.41,rose);
  }else if(kind==='feather'){
   for(let i=0;i<10;i++){
    const f=i/10,x=.34*sin(3*f),y=2*f-1;
    for(const d of [-1,1])b.tri([x,y,0],[x+.28*d*sin(f*PI)+d*.1,y+.4,.07],[x+.033,y+.29,0],d>0?'#90fffe':cream);
    timber(b,[x,y,0],[.34*sin(3*(f+.1)),y+.2,0],.052,gold);
   }
  }else if(kind==='skim'){
   for(let i=-4;i<=4;i++){
    const a=i*.326;
    timber(b,[0,-.57,0],[.78*sin(a),1.19*cos(a)-.47,0],.209,i%2?'#66ffe9':cream);
   }
   b.stone(0,-.59,.11,.28,.46,'#ffaab6');
  }else{
   const count=kind==='bloom'?6:kind==='wind'?4:5;
   for(let j=0;j<count;j++){
    const a=TAU*j/count,p=(r,k,z=0)=>[r*cos(a+k),r*sin(a+k),z];
    for(const d of [-1,1]){
     const col=kind==='bloom'?(d>0?rose:'#ffabd0'):kind==='wind'?(j%2?'#6be3ee':cream):d>0?gold:cream;
     const tip=p(1,kind==='wind'?.41:0);
     b.quad([0,0,.32*d],p(kind==='bloom'?.82:.45,-.46),tip,p(.49,.48),col);
    }
   }
   b.stone(0,-.26,0,.359,.52,kind==='wind'?rose:gold);
  }
  return geometry[kind]=b.mesh(sky.bright);
 }
 // Soft additive halos are depth tested so they cannot shine through rock.
 const halo=new T.PlaneGeometry(5.9,5.9);
 const glowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 coord;void main(){coord=uv-.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 coord;void main(){float d=length(coord);float flare=exp(-75.*min(abs(coord.x),abs(coord.y)))*exp(-9.*d);gl_FragColor=vec4(vec3(1.,.69,.19),(.52*flare+.33*exp(-d*7.))*(1.-smoothstep(.32,.5,d)));}`});
 // Mirror the three lights in the journal with lanterns over the headlands.
 const beacons=[[0,14.1],[11,20.6],[4,19.2]].map(([i,y])=>{
  const [x,s]=bayIslands[i];
  const group=new T.Group(),b=facets(T);
  const gold='#ffb441',cream='#fff6b1';
  b.drum(0,-.51,0,.29,.49,.98,cream,8);
  b.drum(0,.45,0,.595,.14,.38,gold,8);
  b.drum(0,-.69,0,.104,.395,.226,gold,8);
  for(let j=0;j<8;j++){
   const a=TAU*j/8;
   timber(b,[.29*sin(a),-.51,.29*cos(a)],[.49*sin(a),.46,.49*cos(a)],.043,gold);
  }
  const glint=new T.Mesh(halo,glowMat);
  group.add(b.mesh(sky.bright),glint);
  group.position.set(x,y,-s);gifts.add(group);
  return {group,glint,y};
 });
 // A single draw for the grove's windblown petals. The cloud stays
 // on the south-west island and grows when the last flower returns.
 const petals=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
  new T.MeshBasicMaterial({color:0xffffff}),144);
 petals.frustumCulled=false;gifts.add(petals);
 const stem=new T.Object3D();
 for(let i=0;i<144;i++)petals.setColorAt(i,new T.Color([0xff8099,0xffc1bb,0xffedf6][i%3]));
 const season=coastalWeather(T,scene);
 const loot=[],clouds=driftingSqualls(T,sky,decor);
 // Share geometry with the clue in the world. Allocate props only on
 // first use and keep them out of the save, the network and collision.
 const props=[];
 let bubble;
 function poseKeepsake(beat,t,point,mama,cast){
  for(const o of props)o.visible=false;
  if(bubble)bubble.visible=false;
  if(!beat)return;
  const {p,action,item,length}=beat;
  const a=beat.family?.32:speakerBearing(p,g.coast),cs=cos(a),sn=sin(a);
  const k=ramp(0,.42,t)*ramp(length,length-.35,t);
  const reply=ramp(1.61,2.31,t),bounce=sin(PI*reply);
  // Local stage coordinates for friends joining the close-up. No new
  // followers or quest actors remain when the normal camera takes over.
  function enter(who,i,x,y,z,size,turn,joy=.76){
   cast.put(who,p.x+x*cs-z*sn,p.y+y,-p.s+x*sn+z*cs,size,PI+a+turn,
    quiet?0:.09*sin(5*t+i),joy,'cameo'+i);
  }
  let next=0;
  function object(kind,x,y,z,size,spin=0){
   if(size<=.001)return;
   let o=props[next++];
   if(!o){
    o=new T.Group();o.add(gift(kind).clone());
    props.push(o);gifts.add(o);
   }
   o.visible=true;
   o.children[0].geometry=gift(kind).geometry;
   o.children[0].rotation.set(0,-a,spin,'YXZ');
   o.position.set(p.x+x*cs-z*sn,y,-p.s+x*sn+z*cs);
   o.scale.setScalar(size*k);return o;
  }
  if(beat.family){
   for(let i=0;i<7;i++){
    const f=i/6;
    const o=object('stars',0,0,0,.127*ramp(.21*i,.21*i+.36,t),t);
    if(o)o.position.set(mama.position.x-1.63+3.71*f,1.38+.51*sin(PI*f)+.09*cos(4*t+i),-point.s+.61);
   }
   return;
  }
  if(action==='bubble'){
   bubble??=new T.Mesh(new T.SphereGeometry(1,24,14),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying float rim;void main(){vec4 eye=modelViewMatrix*vec4(position,1.);
     rim=abs(dot(normalize(normalMatrix*normal),normalize(-eye.xyz)));gl_Position=projectionMatrix*eye;}`,
    fragmentShader:`varying float rim;void main(){float r=pow(1.-rim,1.7);
     gl_FragColor=vec4(mix(vec3(.45,.88,1.),vec3(1.,.89,.64),r),.11+.86*r);}`}));
   if(!bubble.parent)gifts.add(bubble);
   bubble.visible=t<2.34;
   const x=.23+.63*ramp(.32,2,t),y=.36+.72*ramp(.14,2.32,t);
   bubble.position.set(p.x+x*cs-sn,y,-p.s+x*sn+cs);
   bubble.scale.setScalar(.012+.28*ramp(.15,1.74,t));
   object('stars',x,y,1,.034+.245*reply,.36*t);
   for(let j=0;j<5;j++){
    const f=ramp(2.22,3.19,t),b=j*TAU/5;
    object('stars',x+f*.61*sin(b),y+f*.61*cos(b),1,.087*sin(PI*f),f*PI);
   }
   return;
  }
  let x=.94,y=p.y+.06+.13*sin(t*3),spin=.16*sin(4*t),size=.36;
  switch(action){
   case 'perch':{
    const f=ramp(.38,2.29,t),b=.055*cos(4*t);
    enter('kiri',0,2.8-2.64*f,1.37+.34*sin(f*PI)+b,0,.31,-.26);
    object('berry',.21,1.13+p.y+b,.42,.174*reply);
    return;
   }
   case 'flock':
    for(let i=0;i<(beat.last?4:1);i++){
     const f=ramp(.52+i*.27,2.52+i*.18,t),d=i%2?-1:1;
     const who=i===1?'rook':i===2?'kiri':'puffin';
     enter(who,i,d*(1.23+(1-f)*1.66+.38*floor(i/2)),.62-.82*floor(i/2)+.12*sin(i+t*4),-1.2+f*.9,(.39-.043*i)*f,d*.36);
    }
    return;
   case 'duet':{
    const f=ramp(.62,2.36,t);
    enter(region.id===2?'soloist':'bat',0,2.51-1.28*f,-.18+.09*cos(5*t),.19,.56*f,.45-.36*reply,.18+.66*reply);
    object(item,1.05,p.y+.78,.35,.209*reply,spin);
    object(item,-.93,p.y+.47,.47,.267*(1-reply),-spin);
    return;
   }
   case 'flags':
    for(const d of [-1,1])object('flag',d*.98,p.y+.28+.14*sin(t*5),.63,.48*(d>0?reply:1),d*.35*sin(t*5));
    return;
   case 'tug':x-=.48*bounce;spin-=bounce;y+=reply*.39;break;
   case 'flutter':x=cos(t*1.65)*1.16;y+=.78+.54*sin(3.3*t);spin+=.8*cos(3.3*t);break;
   case 'tide':x=1.11*cos(t*2.22);y+=.24-.39*sin(t*4.44);break;
   case 'sprout':size*=.39+reply;y+=.67*reply;spin+=reply*PI;break;
   case 'sneeze':x=reply*1.27;y+=.34*reply;size*=reply;spin+=t;break;
   case 'tick':spin=-floor(t*2)*PI/6;y+=.54;break;
   case 'kindle':case 'reply':
    object(item,-1.03,p.y+.34+.14*sin(6*t),.42,.236*reply,-spin);
    size+=.07*sin(t*6);break;
  }
  object(item,x,y,.89,size,spin);
 }
 // Greet a close pass once. Separate approach and departure radii keep
 // hovering beside a quest giver from repeatedly restarting the wave.
 const greetings=new WeakMap();
 function greeting(a,p,e){
  if(quiet)return 0;
  const dist=hypot(e.x-p.x,e.y-p.y,e.s-p.s);
  if(dist>18){greetings.delete(a);return 0}
  if(!greetings.has(a)){
   if(dist>10)return 0;
   greetings.set(a,time);
  }
  const dt=time-greetings.get(a);
  return ramp(0,.39,dt)*ramp(1.68,.91,dt);
 }
 function render(v,cast,pip,mama){
  decor.visible=!!v||mode==='home';gifts.visible=!!v;
  const host=v?.desks?.get(v.host);
  if(host?.landing){
   landing??=mailFloat();
   landing.position.set(host.x,host.floor,-host.s);
   landing.rotation.y=-host.angle;
  }
  if(landing)landing.visible=!!host?.landing;
  if(decor.visible)balloons.forEach(({x,y,s,m},i)=>{
   m.visible=[0,4,6,9].includes(region.id);
   if(!m.visible)return;
   const p=balloonPose(i);
   m.position.set(p.x,p.y,-p.s);
   m.rotation.set(.076*sin(time*.61+i),time*.106,.089*cos(time*.56+i));
  });
  clouds(v,g.coast);
  season(v);
   talkModels.clear();talkSigns.length=0;postalQueue.length=0;
  if(!v)return;
  const e=g.coast,range=p=>hypot(e.x-p.x,e.s-p.s);
  const within=(p,d=65)=>range(p)<d;
  petals.visible=!region.id&&within({x:-100,s:-103},49);
  if(petals.visible){
   petals.count=finishedSite(v,v.byId.blossom)?144:32;
   const t=quiet?0:time;
   const lift=v.trailScene?.kind==='spring'?ramp(0,1.45,e.age-v.trailScene.at):
    v.trailReturn?.kind==='spring'?ramp(.65,0,e.age-v.trailReturn.at):0;
   for(let i=0;i<petals.count;i++){
    const f=(t*(.067+.021*cos(i))+i*.7423)%1,a=2.39996*i+t*.4;
    const r=6+4.2*sin(i*33.3)+2*f;
    stem.position.set(-101+r*sin(a)+8*f,12*(1-f)+.21*sin(i+t*3)+lift*(3+6*f),103+r*cos(a));
    stem.scale.set(.107,.016,.065).multiplyScalar(sin(PI*f)*(1+lift));
    stem.rotation.set(a+t*.7,.74*t+i,.62*cos(a+t*2));
    stem.updateMatrix();petals.setMatrixAt(i,stem.matrix);
   }
   petals.instanceMatrix.needsUpdate=true;
  }
  const lit=bayLights(v);
  beacons.forEach(({group,glint,y},i)=>{
   group.visible=i<lit;
   if(!group.visible)return;
   const lamp=lightPose(i);
   group.position.set(lamp.x,lamp.y,-lamp.s);
   group.rotation.y=time*.31;
   group.rotation.z=.14*sin(i+time*.82);
   glint.rotation.z=-group.rotation.z;
  });
  // Step out of the flight lane at acceptance. Keep the interaction point
  // fixed and ease back once the player has flown on.
  function sendOff(a,p){
   const f=v.farewell;
   if(f?.a!==a||!inProgress(v,a))return p;
   const shift=(a===v.host?3.14:1.98)*(quiet?1:ramp(0,.69,e.age-f.at))*ramp(14,7,range(p));
   if(range(p)>14)v.farewell=null;
   return {x:p.x+f.x*shift,s:p.s+f.s*shift,y:p.y};
  }
  const close=v.talking||v.beat,beat=v.beat,t=beat?e.age-beat.at:0;
  const cue=beat&&!quiet?ramp(1.72,2.02,t)*ramp(2.72,2.02,t):0;
  const jump=cue*(beat?.action==='sneeze'?.54:.19);
  const clearance=p=>close?1:ramp(.73,2.38,hypot(e.x-p.x,e.s-p.s,e.y-p.y));
  const hero=sendOff(v.host,host);
  // A signed quest normally dismisses the speaker immediately. Let them
  // finish their gesture before the companion takes over in free flight.
  function greeter(a,spot,who,size,key){
   const az=speakerBearing(spot,e),f=clearance(spot);
   if(f<.01)return;
   if(postalFigure(who,a,spot,size*f,-az))return;
   const hello=greeting(a,spot,e);
   const joy=a===beat?.a ? .46+.47*cue : returning(v,a) ? .75 : .23+.61*hello;
   const grounded=spot.floor!=null;
   const bank=quiet||grounded?0:.072*cos(time*2.44)+cue*(beat?.action==='tug'?-.32:.19);
   const bob=quiet?0:sin(time*2+spot.x);
   const y=grounded?spot.floor+footHeight(size*f,joy):spot.water?spot.y*f+.045*bob:
    spot.y+.11*bob+(a===beat?.a?jump:0);
   const actor=cast.put(who,spot.x,y,-spot.s,size*f,PI+az,bank,joy,key,grounded?0:-.15*cue);
   talkModels.set(a,actor);
  }
  if(!g.friend||beat?.first){
   if(region.id)greeter(v.host,hero,region.who,1.1,'host');
   else{
    const m=pip.actor;
    m.visible=true;m.scale.setScalar(.91);talkModels.set(v.host,m);
    m.position.set(hero.x,pipSurface()+.052*cue,-hero.s);
    const hello=greeting(v.host,hero,e);
    m.rotation.set(0,PI/2-speakerBearing(hero,e),0);
    pip.swim(time,.21+.46*hello+.32*cue,.18+.2*cue,.032-.135*cue,.05,.18);
   }
  }
  const point=v.byId.home.points[0],m=mama.actor;
  if(!region.id&&bayReady(v)&&(availableToFly(v,v.byId.home)||returning(v,v.byId.home))){
   const together=finishedSite(v,v.byId.home),family=beat?.family;
   const roll=family&&!quiet?ramp(1.96,2.63,t)*ramp(4.46,3.17,t):0;
   m.visible=true;m.scale.setScalar(1.62);
   m.position.set(point.x+.68*cos(time*.58),mamaSurface(),-point.s);
   const look=PI/2-speakerBearing(point,e)-1.09+.48;
   const yaw=-.7+.41*sin(.93*time);
   const shot=v.trailScene||v.trailReturn;
   const turn=shot?.kind==='mama'||shot?.kind==='festival'?
    (v.trailScene?ramp(0,1.22,e.age-shot.at):ramp(.65,0,e.age-shot.at)):0;
   m.rotation.set(0,family?-.92:yaw+turn*atan2(sin(look-yaw),cos(look-yaw)),0);
   mama.swim(time,together?.84:.14,1.09,.034,.06+1.05*roll,-1);
   if(together){
    const child=pip.actor,drift=family?1-ramp(0,2.3,t):0;
    child.visible=true;child.scale.setScalar(.84);
    child.position.set(m.position.x-1.74-.92*drift,pipSurface(),-point.s+1.61+.24*cos(1.94*time));
    child.rotation.set(0,PI-.69+.25*roll,0);
    pip.swim(time,.76,.14,.054,.16,.3);
   }
  }
  poseKeepsake(beat,t,point,m,cast);
  let n=0;
  for(const p of v.all){
   const a=p.site,k=a.kind;
   const first=a===v.host&&inProgress(v,a);
   if(!first&&(!within(p)||['garden','arches','race','friend','flock','home'].includes(k)||!bayPointActive(v,p)))continue;
   const kind=first?keepsakes[region.id][0]:k==='relay'?(p.index?'stars':'mail'):k==='swift'?'feather':a.token==='egg'?'egg':k;
   let slot=loot[n++];
   if(!slot){
    const group=new T.Group(),obj=gift(kind).clone();
    group.add(obj,new T.Mesh(halo,glowMat));gifts.add(group);slot={group,obj};loot.push(slot);
   }
   const {group,obj}=slot;
   group.visible=true;obj.geometry=gift(kind).geometry;
   const at=first?v.firstLight:pickupPose(p);
   // A rung bell can still be played again. Dim it and let the pilot
   // fly through without ever putting the camera inside its halo.
   const rung=kind==='chord'&&v.log.found[a.id]&1<<p.index;
   const size=clearance(at)*(rung?.48:1);
   group.visible=size>.01;group.scale.setScalar(size);
   group.position.set(at.x,at.y,-at.s);
   obj.rotation.set(.16*sin(time*2+p.x),.63*time+p.index,kind==='wind'?time*3.66:.21*sin(time*2+p.s));
   if(kind==='wind')obj.rotation.y=.51*sin(time);
   if(kind==='skim')obj.rotation.x=-.38;
   if(kind==='mail'){
    obj.rotation.y=atan2(e.x-at.x,at.s-e.s)+.27*sin(time);

   }
   if(first)obj.rotation.y=atan2(e.x-at.x,at.s-e.s)+.26*sin(time*1.34);
  }
  // A marked village can still have outgoing or incoming post.
  const parcel=parcelRoute(v);
  for(const village of v.sights){
   const i=village.town;
   if(i==null||parcel?.to!==village)continue;
   showLetter(village.points[0]);
  }
  if(parcel?.to===v.host)showLetter(hero);
  function showLetter(p){
   if(!within(p))return;
   if(!loot[n]){
    const group=new T.Group(),obj=gift('mail').clone();
    group.add(obj,new T.Mesh(halo,glowMat));gifts.add(group);loot[n]={group,obj};
   }
   const {group,obj}=loot[n++];
   group.visible=clearance(p)>.01;group.scale.setScalar(clearance(p));obj.geometry=gift('mail').geometry;
   group.position.set(p.x,p.y+.18*sin(time*2.8),-p.s);
   obj.rotation.set(.04,atan2(e.x-p.x,p.s-e.s),.15*sin(time*2));
  }
  while(n<loot.length)loot[n++].group.visible=false;
  for(const [a,p] of v.desks){
   if(a===v.host||!within(p,46)||questDone(v,a)&&beat?.a!==a||a===v.byId.home&&!bayReady(v))continue;
   greeter(a,sendOff(a,p),p.who,.92,'desk'+a.id);
  }
 }
 return render;
}

// Windborne light is anchored in world space. Only particles outside
// the fade radius wrap to the other side of the field.
function coastalWeather(T,scene){
 const count=1550,rnd=random(87236),array=new Float32Array(count*3);
 for(let i=0;i<array.length;i++)array[i]=rnd();
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(array,3));
 const uniforms={origin:{value:new T.Vector3()},moment:{value:0},kind:{value:0},pixel:{value:1},tint:{value:new T.Color()}};
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
  uniform float moment,kind,pixel;
  uniform vec3 origin;
  varying float opacity,seed;
  void main(){
   vec3 p=position*vec3(75.,49.,75.);
   seed=p.x*5.;
   float v=.73+.39*sin(seed),fall=(kind==2.?-2.:kind==1.?-1.12:.54)*v;
   p.y+=moment*fall;
   p.x+=2.*sin(moment*.91*v+seed)+moment*(kind==1.?1.65:.52);
   p.z+=1.87*cos(moment*.72+seed);
   p=origin+mod(p-origin+vec3(37.5,24.5,37.5),vec3(75.,49.,75.))-vec3(37.5,24.5,37.5);
   vec3 a=abs(p-origin);
   opacity=(1.-smoothstep(14.,35.,length(a)))*(1.-smoothstep(18.,24.4,a.y))*smoothstep(.13,1.,p.y);
   opacity*=.55+.35*sin(moment*1.4+seed);
   vec4 eye=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*eye;
   gl_PointSize=clamp((kind==1.? .21:kind==2.?.107:.195)*pixel/max(1.,-eye.z)*v,1.,16.);
  }`,fragmentShader:`
   uniform float moment,kind;
   uniform vec3 tint;
   varying float opacity,seed;
   void main(){
    vec2 uv=gl_PointCoord-.5;
    float a=seed+moment*.8;
    if(kind==1.||kind==6.||kind==9.){
     // Rotate both axes so the silhouette never runs into the point border.
     float s=sin(a),c=cos(a);
     uv=mat2(c,s,-s,c)*uv;
     uv.y*=1.72+.64*uv.x+.35*cos(a*1.9);
    }
    float d=length(uv);
    float shine=1.-smoothstep(.08,.5,d);
    if(kind==3.||kind==5.||kind==7.)shine=exp(-6.*d)*(1.-smoothstep(.29,.5,d));
    gl_FragColor=vec4(mix(tint,vec3(1.),.5*shine),shine*opacity);
   }`});
 const dust=new T.Points(geometry,m);
 dust.frustumCulled=false;scene.add(dust);
 return v=>{
  dust.visible=!!v&&!!region.id&&!quiet;
  if(!dust.visible)return;
  const e=g.coast;
  uniforms.origin.value.set(e.x,e.y,-e.s);
  uniforms.kind.value=region.id;uniforms.moment.value=time;uniforms.pixel.value=h*dpr;
  uniforms.tint.value.set([0,0xff98a7,0xf9fcff,0xbcff84,0xfbb990,0xee9cff,0xffac32,0x7ee5ff,0x9dfbe8,0xf6fbff][region.id]);
  geometry.setDrawRange(0,[0,1180,1550,1400,380,1350,1020,1140,520,660][region.id]);
 };
}
