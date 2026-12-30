// Twelve stands of arching blades, forbs and flowering stems. Three
// channels hold shade, pollen and petals. All colours come from the valley.
const meadowPrints=[
 //                     count, width, height, arch, head
 ['fescue',               56,2.3,102,46,''],
 ['foxtail',              37,3.1,111,31,'brush'],
 ['bentgrass',            55,2.1, 95,71,'oats'],
 ['sedge',                28,5.2,105,61,''],
 ['clover',               25,2.5, 71,38,'leaf'],
 ['bluebells',            34,3.4, 98,36,'bells'],
 ['buttercups',           33,3.1, 89,42,'cup'],
 ['windflowers',          29,2.9,105,45,'star'],
 ['lupines',              36,2.6,107,27,'spike'],
 ['yarrow',               31,2.8, 96,37,'lace'],
 ['brake',                12,2.2, 97,57,'fern'],
 ['rushes',               43,2.4,113,22,'reed']
];
function windCombs(T){
 const page=document.createElement('canvas'),c=page.getContext('2d'),r=random(78263);
 page.width=1024;page.height=768;
 const dab=(x,y,w,h,a,color)=>{
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fill();
 };
 for(const [j,[,count,width,height,arch,head]] of meadowPrints.entries()){
  c.save();c.translate(j%4*256,floor(j/4)*192);
  c.beginPath();c.rect(5,5,246,182);c.clip();
  for(let i=0;i<count;i++){
   const u=2*r()-1,x=128+u*(98-arch*.64),curve=arch*(u*.8+.41*(r()-.5));
   const tall=head&&i%5===2,h=(height*(.62+.74*r())+(tall?13:0))*(1-.36*u*u);
   const w=(.56+.92*r())*width,tip=x+curve,y=185-h,s=round(89+141*r());
   const base='rgb('+s+',0,0)',light='rgb('+min(255,s+54)+',14,0)';
   const sway=curve*.16+(r()-.5)*14;
   c.fillStyle=base;c.beginPath();c.moveTo(x-w,187);
   c.quadraticCurveTo(x-w+sway,184-h*.78,tip,y);
   c.quadraticCurveTo(x+w+sway,184-h*.62,x+w,187);c.fill();
   c.fillStyle=light;c.beginPath();c.moveTo(x,186);
   c.quadraticCurveTo(x+sway,184-h*.69,tip,y);
   c.quadraticCurveTo(x+w+sway,184-h*.63,x+w,186);c.fill();
   const a=atan2(curve*1.5,h),gold='#fff000';
   // Petal pigment is in blue. Red describes the pleat, independently
   // of the pollen channel. Keep a dark silk fold and a broken bright rim.
   const petal=(X,Y,w,h,b)=>{
    dab(X,Y,w,h,b,'#5d00ef');
    dab(X-.2*w,Y-.18*h,w*.87,h*.73,b,'#d900fe');
    dab(X-.31*w,Y-.31*h,w*.52,h*.36,b,'#ff52fb');
   };
   if(head==='leaf'){
    for(let k=-1;k<2;k++){
     const X=tip+k*7,Y=y+(k?0:-6);
     dab(X,Y,6.7,8,k*.99,base);
     dab(X-1,Y-1,4.3,6.5,k*.99,light);
     dab(X-1,Y-.8,1,4,k*.99,'#ef4700');
    }
    if(tall)dab(tip,y,2.3,2.3,0,gold);
   }else if(head==='fern'){
    for(let k=0;k<10;k++){
     const p=k*.087,Y=y+h*(p*.6+p*p*.4),X=x+curve*(1-p)**2+2*sway*(1-p)*p;
     for(const side of [-1,1])dab(X+side*(4+7*p),Y-4,8+12*p,2.6+2.3*p,-side*.58,k%2?light:base);
    }
   }else if(tall){
    if(head==='reed'||head==='brush'){
     for(let k=0;k<7;k++){
      dab(tip+(k%2?1:-1)+2*k*sin(a),y-2*k*cos(a),1.5,4,a+(k%2?.44:-.44),k>4?gold:'#eaa300');
     }
    }else if(head==='oats'||head==='spike'||head==='bells'){
     for(let k=0;k<8;k++){
      const side=k%2?1:-1,swag=k*4.28;
      const X=tip-sin(a)*swag*.87+side*(1.8+.3*k),Y=y+cos(a)*swag;
      if(head==='bells')petal(X,Y,3.2,4.6,-side*.51);
      else if(head==='oats')dab(X,Y,1.4,4.8,a+side*.84,gold);
      else petal(X,Y,2+.16*k,3.5+.16*k,a+side*.84);
     }
    }else if(head==='lace'){
     for(let k=0;k<10;k++)petal(tip+(r()-.5)*20,y+6*r(),2.8,2.4,0);
    }else if(head==='cup'||head==='star'){
     const petals=head==='cup'?5:7;
     for(let k=0;k<petals;k++){
      const b=k*TAU/petals+a;
      petal(tip+cos(b)*4.8,y+sin(b)*4.1,4.3,2.6,b);
     }
     dab(tip,y,2.5,2.4,a,gold);
    }
   }
  }
  c.restore();
 }
 // Separated crowns with scalloped edges. Avoid a continuous opaque
 // skirt at the root, especially when the hill is seen from above.
 for(let j=0;j<4;j++){
  c.save();c.translate(j*256,576);c.beginPath();c.rect(4,4,248,184);c.clip();
  for(let pass=0;pass<2;pass++)for(let i=0;i<58;i++){
   const root=128+(i%5-2)*34+j*2-3+12*(r()-.5);
   const spread=2*r()-1,x=root+spread*8;
   const edge=1-((root-128)/110)**2;
   const w=1.6+2.6*r(),bend=sin(root*.063+j*1.7);
   const h=(159-41*pass+17*bend)*(.64+.45*r())*edge*(1-.42*spread*spread);
   const tip=x+edge*(16*bend+32*spread),mid=x+.21*(tip-x)-4*edge;
   const value=round(61+22*pass+74*r());
   c.fillStyle='rgb('+value+',0,0)';c.beginPath();c.moveTo(x-w,189);
   c.quadraticCurveTo(mid-w,188-h*.76,tip,188-h);
   c.quadraticCurveTo(mid+w,188-h*.49,x+w,189);c.fill();
   c.fillStyle='rgb('+min(255,value+61)+',5,0)';c.beginPath();c.moveTo(x,188);
   c.quadraticCurveTo(mid,188-h*.62,tip,188-h);
   c.quadraticCurveTo(mid+w,188-h*.49,x+w,189);c.fill();
  }
  c.restore();
 }
 return new T.CanvasTexture(page);
}
// Local leaf, two flower colours and plant height. Match each valley's
// trees rather than washing the whole world in the same spring green.
const meadowInks=[
 ['#82ca36','#ff9370','#ffefa1',1], ['#abb338','#ffc459','#cf97ff',.94],
 ['#548b8e','#b4e6ff','#fff9ea',.61], ['#64ce7d','#fbafef','#a2eeff',1.24],
 ['#87994d','#ff6543','#ffcf55',.55], ['#7097b4','#85eeff','#ffa6ec',1.14],
 ['#98b63c','#ffbd26','#ff7754',1], ['#8685bd','#d5bcff','#fff6ed',.89],
 ['#48ad7e','#76c4ff','#fff0c1',1.19], ['#76b583','#ffde65','#99c4ff',.81]
];
// Compare distance in the plane of the field. Height still retires fine
// geometry, but much more slowly than flying past it. Both tests use the
// same footprint. The narrower core limits the cost of a straight dive.
const fieldSurface=`
 float floorAt(vec4 d,vec2 uv){
  float fold=clamp((d.y+d.z-d.w-d.x)*.25,-.63,.63);
  return d.x*(1.-max(uv.x,uv.y))+d.w*min(uv.x,uv.y)
   +(uv.x>uv.y?d.y:d.z)*abs(uv.x-uv.y)+fold*2.*min(min(uv.x,uv.y),1.-max(uv.x,uv.y));
 }
`;
const meadowFootprint=`
 float meadowRange2(float horizontal,float dy){
  float y=max(0.,dy),t=y*y;
  float overhead=t/(12.+t);
  return horizontal*(1.+.62*overhead)+dy*dy*(1.-.972*overhead);
 }
`;
function meadowRange2(horizontal,dy){
 const y=max(0,dy),t=y*y,overhead=t/(12+t);
 return horizontal*(1+.62*overhead)+dy*dy*(1-.972*overhead);
}
// A blade or a single petal is smaller than a pixel across the bay.
// Paint a whole hummock into a small mipmapped print. R is the turn of
// the leaves, G is their sunlit edge and B is a cluster of flower heads.
function bankPrints(T){
 const page=document.createElement('canvas'),c=page.getContext('2d'),r=random(55021);
 page.width=512;page.height=128;
 function dab(x,y,w,h,a,col){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fill();
 }
 for(let j=0;j<4;j++){
  c.save();c.translate(128*j,0);c.beginPath();c.rect(4,4,120,120);c.clip();
  // Narrow sockets and several distinct crowns. Leave air between
  // stems all the way down so the lower mips have no dark straight hem.
  for(let k=0;k<35;k++){
   const u=2*r()-1,angle=.65*u+.27*(r()-.5),h=(38+64*r())*(1-.4*u*u);
   const root=64+19*u,y=128-h,x=root+h*sin(angle);
   c.strokeStyle='#760500';c.lineWidth=2.3;c.beginPath();c.moveTo(root,126);
   c.quadraticCurveTo(root,y+h*.51,x,y);c.stroke();
   for(let i=0;i<7;i++){
    const f=i/7,a=angle+(i%2?1:-1)*(.23+.97*r()),size=7+11*r();
    const X=root+(x-root)*(1-f)**2+sin(a)*size*.63,Y=y+h*f;
    dab(X,Y,j===1?2.3:5.4,size,a,'#6a0300');
    dab(X-.4,Y-3,j===1?1.9:4.8,size*.86,a,i%2?'#bb1a00':'#e53800');
    dab(X-1,Y-4,1.2,size*.69,a,'#f69200');
   }
  }
  if(j>=2)for(let k=0;k<9;k++){
   const u=r()*2-1,x=64+u*40,y=26+24*u*u+32*r()+(j===3?11:0),angle=r()*TAU;
   dab(x,y+19,1.9,19,0,'#690200');
   const buds=j===3?5:1;
   for(let i=0;i<buds;i++){
    const X=x+(i%2?3:-2),Y=y-6*i,R=buds===1?5+2*r():4.3-.36*i;
    for(let l=0;l<5;l++){
     const a=l*TAU/5+angle;
     dab(X+sin(a)*R,Y+cos(a)*R,R*.72,R*.96,-a,l<2?'#bb00df':'#ff66fe');
    }
    dab(X,Y,R*.78,R*.74,0,'#ffffa8');
   }
  }
  c.restore();
 }
 return new T.CanvasTexture(page);
}
// From across the valley, draw banks of flowers and low brush in one
// batch. Each bank follows the same triangular ground as the near roots.
function hillsideDrifts(T,sky,scene,gardens,mobile){
 const p=[],ix=[];
 // Four independent fans per patch, still eight triangles. A shared
 // contour turns into a picket fence when flying along the coast.
 for(let j=0;j<4;j++){
  const k=p.length/3;
  for(const side of [-1,1])for(const t of [0,1])p.push(side,t,j);
  ix.push(k,k+1,k+2,k+2,k+1,k+3);
 }
 const geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(ix);
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...sky.U,comb:{value:bankPrints(T)},
  farRange:{value:1},apron:sky.terrain.uniforms.apron,
  petalsA:{value:gardens.map(g=>g[1])},petalsB:{value:gardens.map(g=>g[2])}},
  vertexShader:sky.common+fieldSurface+`
   attribute vec4 root,dimensions,tone;
   uniform vec3 petalsA[${gardens.length}],petalsB[${gardens.length}];
   uniform vec2 chartOffset;
   uniform float farRange,apron;
   varying vec2 st;
   varying vec3 leaf,bloom,air;
   varying float bankFog;
   void main(){
    float seed=root.z,row=position.z,u=position.x,t=position.y;
    vec4 d=dimensions;
    vec3 centre=vec3(root.x+1.,dot(d,vec4(.25)),root.y-1.);
    vec3 ray=centre-cameraPosition;
    float range=length(ray);
    float grow=smoothstep(21.,44.,range/farRange)*(1.-smoothstep(.78,1.,range/(farRange*(115.+30.*seed))));
    grow*=1.-smoothstep(144.,161.,length(ray.xz)+apron);
    vec2 local=centre.xz+chartOffset;
    float patchiness=n(.123*local+vec2(.4,-.1));
    float r=fract(seed*17.41+row*.537),vigour=fract(seed*31.8+row*.38);
    // Rotate the entire family and scatter its individual roots in
    // survey space. Each fan opens about its own stem, even on a slope.
    float a=26.31*seed+2.4*row;
    vec2 radial=vec2(cos(a),sin(a));
    vec2 socket=radial*(.14+.58*vigour)+.24*(fract(seed*vec2(21.1,38.8))-.5);
    float b=a+1.66*r-.83;
    vec2 along=vec2(sin(b),-cos(b));
    vec2 rise=.25*vec2(d.y+d.w-d.x-d.z,d.z+d.w-d.x-d.y);
    float wave=sin(dot(local,vec2(.58,.41))-clock*1.88);
    float floorY=floorAt(d,.5+.5*socket);
    float h=root.w*grow*(.45+.43*r+.32*patchiness)*smoothstep(.38,1.13,floorY)/(1.+.45*length(rise));
    vec2 edge=along*u*min(.71,h*(.54+.36*vigour))*(.73+.27*t);
    vec2 tip=h*t*(radial*(.27+.34*vigour)+vec2(.086*wave,0.));
    vec2 side=socket+edge+tip;
    float y=floorY+dot(rise,edge+tip*.64)+h*t-.095;
    vec3 wp=vec3(centre.x+side.x,y,centre.z-side.y);
    float index=step(.51,vigour);
    if(fract(seed*53.7+row*.722)<.18+.45*patchiness&&patchiness+.46*seed>.52)index+=2.;
    st=vec2((index+.5+.48*u)*.25,.029+.946*t);
    float sun=clamp(dot(normalize(vec3(d.x-d.y,2.,d.z-d.x)),sunDir),0.,1.);
    float shade=range<65.?occlusion(centre+vec3(0.,.44,0.))*(1.-smoothstep(43.,65.,range)):0.;
    vec3 wash=mix(vec3(1.),vec3(.45,.549,.819),night)*(.69+.47*sun)*mix(vec3(1.),vec3(.54,.65,.81),shade);
    leaf=mix(tone.rgb*vec3(.4,.57,.64)+vec3(.035,.079,.11),
             tone.rgb*vec3(.96,1.04,.68)+vec3(.09,.07,.021),t)*wash*(.77+.31*patchiness+.19*vigour+.045*wave);
    bloom=mix(petalsA[int(tone.w)],petalsB[int(tone.w)],smoothstep(.43,.71,patchiness+.17*(seed-.5)))*wash;
    bankFog=1.-exp(-max(0.,range-7.)*(.0052+.004*storm));
    air=mix(mix(vec3(.341,.491,.781),vec3(.107,.196,.437),night),mist(),.23+.29*smoothstep(78.,160.,range));
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,fragmentShader:`
   uniform sampler2D comb;
   varying vec2 st;
   varying vec3 leaf,bloom,air;
   varying float bankFog;
   void main(){
    vec4 ink=texture2D(comb,st);
    if(ink.a<.34)discard;
    vec3 col=mix(leaf*(.72+.41*ink.r+.23*ink.g),bloom*(1.27+.37*ink.g)+.08,smoothstep(.054,.45,ink.b));
    gl_FragColor=vec4(mix(col,air,bankFog),.16);
   }`});
 return {batch:plantBatch(T,scene,geo,mat,'drifts',mobile?2048:4096),scale:mat.uniforms.farRange};
}
// A short history in scene coordinates. Sample by time, so a fast bank
// leaves the same curved wake at 30 and 120 fps. No grass state per tile.
function grassTrail(T,U){
 const points=Array.from({length:6},()=>new T.Vector4(0,0,0,-1));
 U.grassWake={value:points};
 U.wakeRadius2={value:0};
 let chart,last=-1,next=0;
 return (at,now,id)=>{
  const head=points[0];
  if(id==null||chart!==id||now<last||now-last>.25||
     (at.x-head.x)**2+(at.y-head.y)**2+(at.z-head.z)**2>(.45+24*(now-last))**2){
   for(const p of points)p.w=-1;
   chart=id;last=now;next=now;
   if(id==null){U.wakeRadius2.value=0;return}
   head.set(at.x,at.y,at.z,0);
  }
  const dt=now-last;
  for(let i=1;i<points.length;i++)if(points[i].w>=0)points[i].w+=dt;
  while(next<=now){
   for(let i=points.length-1;i>1;i--)points[i].copy(points[i-1]);
   const t=dt?clamp((next-last)/dt,0,1):1;
   points[1].set(mix(head.x,at.x,t),mix(head.y,at.y,t),mix(head.z,at.z,t),now-next);
   next+=.105;
  }
  head.set(at.x,at.y,at.z,0);last=now;
  let reach=0;
  for(const p of points)if(p.w>=0)reach=max(reach,(p.x-at.x)**2+(p.y-at.y)**2+(p.z-at.z)**2);
  U.wakeRadius2.value=(sqrt(reach)+1.16)**2;
 };
}
const grassAir=`
 uniform vec4 grassWake[6];
 uniform float wakeRadius2;
 vec2 downwash(vec3 root){
  vec4 a=grassWake[0];
  vec3 delta=root-a.xyz;
  if(a.w<0.||dot(delta,delta)>wakeRadius2)return vec2(0.);
  // Keep the strongest part of the sweep. A blade springs upright as
  // the tail passes, even when the plane has already turned or climbed.
  vec2 push=vec2(0.);
  float best=0.;
  for(int i=1;i<6;i++){
   vec4 b=grassWake[i];
   if(b.w<0.)break;
   vec3 span=b.xyz-a.xyz;
   float t=clamp(dot(root-a.xyz,span)/max(.00001,dot(span,span)),0.,1.);
   vec4 q=mix(a,b,t);
   vec3 gap=root-q.xyz;
   float strength=(1.-smoothstep(.015,1.09,dot(gap.xz,gap.xz)+.84*gap.y*gap.y))*
                  (1.-smoothstep(.045,.414,q.w));
   if(strength>best&&b.w>a.w){
    // Push across the slipstream, so a plant in front of the nose
    // doesn't reverse as it passes the wing. Use velocity, not frame size.
    vec2 velocity=span.xz/(b.w-a.w);
    vec2 trail=velocity*inversesqrt(.51+dot(velocity,velocity));
    vec2 outflow=gap.xz+trail*(.083-dot(gap.xz,trail)*.96);
    push=outflow*inversesqrt(.008+dot(outflow,outflow));
    best=strength;
   }
   a=b;
  }
  return push*(2.84*best);
 }
`;
// Two unit tangents turn around a fixed root. Neither segment changes
// length with the wind. x/y are the ground plane and z is lift.
const grassBend=grassAir+`
 uniform sampler2D lanes;
 vec3 arcAt(vec2 lean,float t,float joint){
  return normalize(vec3(.31*lean,1.))*min(t,joint)
        +normalize(vec3(1.71*lean,1.))*max(0.,t-joint);
 }
 float roadsideGrowth(vec2 foot,float field,float seed,bool fine){
  float wear=texture2D(lanes,(vec2(foot.x,-foot.y)+vec2(554.5,625.5))/vec2(1120.,1320.)).a;
  // Stagger the first shoots and let groups grow tall together. No noise
  // on the hard shoulder itself, even at a junction of two tracks.
  float grass=1.-smoothstep(.02,.89,wear);
  grass=clamp(grass+grass*(1.-grass)*(1.51*(field-.67)+.79*(seed-.5)),0.,1.);
  return fine?grass*(1.-smoothstep(.29,.60,wear)):grass;
 }
`;
// Keep depth testing and opaque draw order. Blend only the fractional
// fringe against the underlying turf, preserving the film's AO channel.
function softenGrass(T,material){
 material.blending=T.CustomBlending;
 material.blendSrc=T.SrcAlphaFactor;material.blendDst=T.OneMinusSrcAlphaFactor;
 material.blendSrcAlpha=T.ZeroFactor;material.blendDstAlpha=T.OneFactor;
}
// A tuft sits across a contour at a fixed compass bearing. Close to the
// lens individual bent blades break the silhouette and give it parallax.
function meadowBlades(T,sky,scene,batches){
 const {6:blossoms,7:bracken,8:shrubs,9:shoots,10:sorrel,11:florets,13:sprays}=batches;
 const bankInks=underwood.map(([low,high])=>[new T.Color(low),new T.Color(high)]);
 const gardens=meadowInks.map(([leaf,a,b,h])=>[new T.Color(leaf),new T.Color(a),new T.Color(b),h]);
 const lanes=sky.terrain.uniforms.lanes;
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...sky.U,lanes,comb:{value:windCombs(T)},rootRange:{value:1}},
  vertexShader:sky.common+fieldSurface+meadowFootprint+grassBend+`
   attribute vec4 root,dimensions,tone,bend;
   uniform vec2 chartOffset;
   uniform float rootRange;
   varying vec3 pigment,wp;
   varying vec3 cut;
   varying vec3 exposure;
   void main(){
    vec2 uv=fract(position.xy+vec2(root.z*9.31,root.z*13.67));
    bool tuft=bend.w<0.,sod=bend.z>=1.;
    bool clover=bend.x>8.;
    vec4 d=dimensions;
    float ground=floorAt(d,uv);
    vec2 foot=root.xy+vec2(2.,-2.)*uv;
    vec2 local=foot+chartOffset;
    vec3 toEye=cameraPosition-vec3(foot.x,ground,foot.y);
    float horizontal=dot(toEye.xz,toEye.xz);
    float dist=sqrt(meadowRange2(horizontal,toEye.y));
    float overhead=smoothstep(.37,.92,toEye.y*inversesqrt(max(.01,dot(toEye,toEye))));
    float t=position.z,age=fract(bend.z);
    bool closeBlade=!tuft&&bend.w<10.;
    float thinning=smoothstep(6.,11.,toEye.y);
    float range=abs(bend.w)*(closeBlade?mix(min(rootRange,1.),clamp(rootRange,.92,1.),thinning):
                  tuft?rootRange:min(rootRange,1.11));
    if(closeBlade&&bend.z>=0.)range*=1.37;
    if(!closeBlade)dist=max(dist,length(toEye)*.58);
    // A print seen looking down reads as a strip even at glancing
    // distances. Keep the individual blades under the plane instead.
    float printStart=(6.7+4.*overhead+1.8*root.z)*min(1.,rootRange);
    // Retire entire shoots before spending any samples on them. Flat
    // stands only fill the distance beyond the individual curved blades.
    if(dist>=range||ground<.17||(tuft&&dist<printStart)||(bend.z<0.&&thinning>=1.)){
     gl_Position=vec4(0.,0.,2.,1.);return;
    }
    float fade=1.-smoothstep((tuft?.73:.69)*range,range,dist);
    if(bend.z<0.)fade*=1.-thinning;
    float field=n(local*.29)+.47*n(local*.84);
    float stand=fract(root.z+age);
    float growth=root.w<0.?roadsideGrowth(foot,field,stand,bend.z<0.):1.;
    // Scatter the last tufts across the sand by root, never by tile.
    growth*=smoothstep(.17,.84,ground+.27*(field-.69)+.13*(stand-.5));
    if(growth<.096+.24*fract(stand*7.43)+(tuft?.16:clover?.13:0.)){
     gl_Position=vec4(0.,0.,2.,1.);return;
    }
    float lightBand=smoothstep(.49,.89,field);
    // Broad colonies, broken up by the edge of a tuft. The same map
    // coordinates survive rebasing and a change of detail level.
    float colony=n(local*.103+.074*field);
    float index=floor(4.*fract(4.13*age+root.z));
    bool frost=tone.w==2.||tone.w==9.;
    bool wet=tone.w==3.||tone.w==8.||ground<1.47;
    // Preserve sparse alpine and desert plantings, including the open
    // ground between them. The continuous undergrowth is temperate.
    if(sod&&(tone.w==2.||tone.w==4.)){gl_Position=vec4(2.,2.,2.,1.);return;}
    if(sod)index+=12.;
    else if(tuft&&!frost&&tone.w!=4.){
     if(wet&&stand<.51)index=stand<.28?11.:3.;
     else if(field<.52)index=stand<.62?10.:4.;
     else if(stand<.34&&colony>.43){
      index=5.+floor(clamp((colony-.35)*8.3+.44*(field-.57),0.,4.99));
     }else if(stand>.89)index=4.;
    }
    if(tuft)fade*=smoothstep(printStart,printStart+6.,dist);
    // Retire in scattered groups by narrowing the blade before it goes.
    // A moving camera no longer pushes a whole band flat at once.
    {
     float end=.54*fract(age*19.31+root.z);
     fade=smoothstep(end,end+.46,fade);
     if(fade<=.005){gl_Position=vec4(0.,0.,2.,1.);return;}
    }
    float life=mix(.84,1.,fade);
    float stem=abs(root.w)*life*(.83+.35*lightBand);
    float tall=step(tone.w==6.?.861:.93,age);
    float h=(.136+.158*age+.076*lightBand+.069*tall)*stem;
    if(tuft)h=(sod?.263+.14*age:.34+.36*age)*stem*(index==4.?.71:index==11.?1.39:index==8.?1.22:1.);
    float angle=bend.x+root.z*12.35;
    vec2 across=vec2(cos(angle),sin(angle));
    float wave=sin(dot(local,vec2(.58,.41))+2.8*field-clock*1.88);
    float breeze=.083+.186*wave+.067*sin(dot(local,vec2(.73,1.11))-clock*3.09+.39*age)+.224*gust;
    vec2 away=vec2(across.y,-across.x);
    // Neighbouring leaves bend with one another. Independent full-circle
    // leans turned the whole understory into a mesh of crossing needles.
    vec2 flow=vec2(.63*(field-.68),.78*(colony-.5));
    vec2 lean=vec2(breeze,.14*wave)+(tuft?away*(sod?.31:.22):flow+away*(.13+.28*stand));
    // Grow out of the bank before turning towards the light. Bias a
    // whole tuft downhill so its tips don't reappear as clipped shards.
    vec2 grade=.25*vec2(d.y+d.w-d.x-d.z,d.x+d.y-d.z-d.w);
    float bank=smoothstep(.09,1.62,dot(grade,grade));
    lean=mix(lean,.49*lean-.31*grade,bank);
    if(clover){
     h=(.128+.097*age+.052*lightBand)*life*(.58+.42*stem)*smoothstep(0.,.14,abs(root.w));
     if(!closeBlade)h*=1.+.53*smoothstep(3.,8.,dist);
     vec2 resting=away*(.72+.21*age)-.23*grade;
     vec2 sway=resting+vec2(.21*breeze,.07*wave);
     lean=sway*length(resting)*inversesqrt(max(.00001,dot(sway,sway)));
    }
    vec2 wash=tuft?vec2(0.):downwash(vec3(foot.x,ground,foot.y));
    if(tuft)lean+=away*overhead*.27;
    else if(!clover)lean+=wash;
    h*=growth;
    cut=tuft?vec3((vec2(mod(index,4.),3.-floor(index*.25))+vec2(.5+.48*sign(bend.y),.027+.946*t))*.25,index+1.):
              vec3(sign(bend.y),t,clover?-1.:0.);
    vec2 edge=across*bend.y*min(1.,fade*1.22);
    // Let the roots follow the bank, and fold each short stand over
    // its centreline. Shrink the width too as it gives way to sand.
    if(tuft)edge*=smoothstep(.045,.19,h)*mix(sod?.66+.34*t:1.,.45+.38*t,overhead);
    else if(clover)edge*=h*3.39;
    else edge*=min(1.,h*10.)*mix(.66,1.,smoothstep(.07,.47,growth))*(1.+overhead*(closeBlade?.35+.43*thinning:.28));
    vec3 bendAt=arcAt(lean,t,.54);
    float tilt=clover?.086*dot(wash,wash):0.;
    vec2 drift=clover?(lean*(1.-tilt*.62)+.38*wash)*h*t:bendAt.xy*h;
    if(tuft){
     vec2 sampleAt=uv+(edge+.72*drift)*vec2(.5,-.5);
     ground=mix(floorAt(d,sampleAt),ground,.11*t);
    }else{
     ground+=dot(grade,edge)*(1.-t);
    }
    vec2 blade=foot+edge+drift;
    float sink=tuft?.078:min(.018,h*.23);
    float height=ground-sink+h*(clover?t*(1.96-1.13*t)*(1.-tilt*.78):bendAt.z);
    wp=vec3(blade.x,height,blade.y);
    // Sage at the roots, sunlight through translucent tips. The broad
    // swath travels in the same direction as the wind in the tree tops.
    vec3 leaf=tone.rgb;
    leaf=mix(leaf*vec3(.47,.86,1.12),leaf*vec3(1.035,1.084,.73),smoothstep(.23,.86,colony));
    if(sod)leaf=leaf*vec3(.72,.82,1.01)+vec3(.019,.031,.057);
    if(tone.w==6.)leaf=mix(leaf,vec3(.978,.726,.212),smoothstep(.54,.84,colony)*.75);
    if(frost)leaf=mix(leaf,vec3(.49,.657,.744),tone.w==2.?.91:.36);
    // Sun breaks across drifts rather than each stem taking a random tint.
    if(tone.w==3.||tone.w==8.)leaf=mix(leaf,vec3(.086,.564,.321),.36);
    if(tone.w==1.)leaf=mix(leaf,vec3(.87,.443,.108),.34);
    if(tone.w==5.||tone.w==7.)leaf=mix(leaf,vec3(.291,.242,.62),.42);
    if(tuft&&(index==4.||index==10.))leaf*=vec3(.61,1.03,1.16);
    float farBlade=smoothstep(4.,19.,dist);
    vec3 low=leaf*vec3(.32,.54,.52)+vec3(.038,.089,.109);
    vec3 top=leaf*vec3(.87,1.005,.78)+vec3(.108,.158,.036);
    top+=vec3(.09,.059,.022)*lightBand;
    float sun=dot(normalize(vec3(d.x-d.y,2.,d.z-d.x)),sunDir);
    float glow=.5+.5*wave;
    pigment=mix(low,top,.14+.85*t)*(.84+.21*age+.13*sun+.105*glow);
    pigment+=vec3(.09,.093,.024)*smoothstep(.7,.98,t)*(.21+glow)*lightBand;
    if(sod)pigment=mix(pigment,low,.19);
    // Contact shade along the stems, especially where one row crosses
    // another. Leave the tips lit when seen against the sky.
    pigment*=mix(vec3(.74,.82,.88),vec3(1.),smoothstep(0.,.73,t));
    pigment=mix(pigment,leaf*vec3(.74,.85,.65),.69*(1.-growth)*(1.-.52*t));
    pigment=mix(pigment,low,bank*(.64-.21*t));
    float seeds=tuft?0.:tall*smoothstep(.64,.93,t)*smoothstep(.61,.73,field);
    pigment=mix(pigment,vec3(1.,.891,.56),seeds*.86);
    pigment=mix(pigment,leaf*vec3(.74,.78,.74)+vec3(.075,.045,.07),farBlade*.38);
    // Compute canopy light on the bent tuft, then interpolate across
    // its blades. A meadow filling the screen still has a fixed light cost.
    float facing=max(0.,dot(normalize(wp-cameraPosition),sunDir));
    float scatter=facing*facing*facing*facing*facing;
    // Keep the shade on the earth as a blade sways. Let the higher
    // parts of a stand still catch sunlight over a shadowed root.
    exposure=vec3(1.-occlusion(vec3(foot.x+edge.x,height+.079,foot.y+edge.y)),scatter,t);
    if(tuft)pigment=mix(pigment,leaf*(.72+.44*t),.56*overhead);
    if(!tuft){
     float light=exposure.x;
     pigment=mix(pigment,pigment*vec3(.42,.62,.79)+vec3(.009,.043,.09),1.-light);
     pigment+=vec3(.196,.149,.04)*t*t*(light*(.53+.83*scatter+.38*wave)+.11)*(1.-.71*bank);
     pigment+=vec3(.052,.143,.089)*t*(1.-light)*lightBand;
     if(clover){
      pigment=mix(pigment,low,.27)*mix(vec3(.78,.91,1.19),vec3(1.13,1.02,.83),stand);
      pigment+=vec3(.066,.067,.019)*lightBand*t;
     }
     pigment*=mix(vec3(1.),vec3(.42,.53,.78),night);
    }
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }
  `,fragmentShader:sky.common+`
   uniform sampler2D comb;
   varying vec3 pigment,wp;
   varying vec3 cut;
   varying vec3 exposure;
   void main(){
    // Blade lighting is interpolated from the root, bend and tip.
    if(cut.z<.5){
     if(hidesPilot(wp,gl_FragCoord.xy))discard;
     if(cut.z<-.5){
      // A heart-shaped blade with a pinched base, pale chevron and
      // notched outer lip. The supporting strip arches over the stem.
      float v=cut.y,u=cut.x;
      float radius=abs(u+.1*v*(1.-v));
      float arcY=v-.51+.098*(1.-smoothstep(.0,.32,radius));
      float rim=radius*radius*(1.65-.89*v)+arcY*arcY*4.47;
      float vein=v-.31*radius+.12*radius*radius;
      float veinWidth=fwidth(vein);
      float coverage=clamp(.5+(1.-rim)/max(.002,fwidth(rim)),0.,1.);
      if(coverage<.09)discard;
      float rib=1.-smoothstep(.01,.063,radius);
      float arc=v+.25*radius;
      float veins=(1.-smoothstep(.015,.095,abs(fract(vein*5.)-.5)))
                 *(1.-smoothstep(.035,.24,veinWidth))*(1.-rim);
      vec3 dye=pigment*(.78+.18*smoothstep(-.14,.14,u)+.19*v+.06*rim);
      vec3 light=pigment*vec3(.27,.22,.07)+vec3(.029,.034,.009);
      dye+=light*(rib*(1.-v)+.37*veins+.63*smoothstep(.82,1.,rim)*v);
      dye+=light*(1.-smoothstep(.0,.086,abs(arc-.69)))*v;
      gl_FragColor=vec4(dye,coverage);return;
     }
     // Ease the taper through the middle joint of the strip.
     float u=cut.x/max(.05,1.-cut.y*cut.y);
     float px=max(.01,fwidth(u));
     float wide=1.-smoothstep(.27,1.6,px);
     float coverage=clamp(.5+(.93-abs(u))/px,0.,1.);
     if(coverage<.09)discard;
     float line=1.-smoothstep(.025,.18,abs(u));
     float edge=smoothstep(.45,.98,u);
     vec3 fold=pigment*(.988+.12*u)+vec3(.041,.057,.013)*line+vec3(.074,.061,.013)*edge*exposure.x;
     gl_FragColor=vec4(mix(pigment,fold,wide),coverage);return;
    }
    vec3 tint=pigment;
    float alpha=1.;
    if(cut.z>.5){
     vec4 brush=texture2D(comb,cut.xy);
     float span=smoothstep(13.,54.,distance(cameraPosition,wp));
     float edge=.37-.132*span+.38*(1.-smoothstep(.04,.26,exposure.z));
     float fuzz=clamp(fwidth(brush.a)*.54,.06,.22);
     alpha=smoothstep(edge-fuzz,edge+fuzz,brush.a);
     if(alpha<.09)discard;
     brush.rgb/=max(.67,brush.a);
     tint=mix(tint*(.67+.62*brush.r),vec3(1.,.881,.62),brush.g*.89);
     if(brush.b>.01){
      float flower=floor(cut.z+.5)-1.;
      vec3 petal=flower==5.?vec3(.66,.78,.991):flower==6.?vec3(1.,.74,.32):
       flower==8.?vec3(.878,.681,.976):vec3(1.,.955,.825);
      vec3 shade=petal*vec3(.67,.59,.74);
      tint=mix(tint,mix(shade,petal,brush.r)+brush.g*.55,brush.b);
     }
    }
    if(hidesPilot(wp,gl_FragCoord.xy))discard;
    float sun=exposure.x,scatter=exposure.y,shade=exposure.z;
    vec3 col=tint*mix(vec3(.55,.648,.78),vec3(1.08,1.012,.879),sun)+vec3(.024,.035,.068)*(1.-sun);
    col+=vec3(.239,.154,.048)*shade*shade*scatter*(.13+sun);
    col+=vec3(.114,.086,.031)*sun*shade*shade;
    col+=vec3(.118,.091,.034)*shade*shade*(1.-sun);
    col*=mix(vec3(1.),vec3(.445,.54,.81),night);
    col=mix(col,mist(),.12*smoothstep(8.,46.,distance(cameraPosition,wp)));
    gl_FragColor=vec4(col,alpha);
   }
  `});
 softenGrass(T,material);
 const mobile=matchMedia('(pointer:coarse)').matches;
 const drifts=hillsideDrifts(T,sky,scene,gardens,mobile);
 // Trade the straight middle-distance triangles for fewer bowed leaves.
 // The smaller footprint keeps the total triangle budget about constant.
 const levels=mobile?[[50,19,.42],[18,36,.033],[7.3,353,.021]]:
  [[60,24,.42],[23,54,.029],[9,545,.019]];
 let accents;
 const layers=levels.map(([range,count,width],i)=>{
  const r=random(85636+i*123);
  const core={p:[],q:[],indices:[]},fine={p:[],q:[],indices:[]};
  const cols=i?floor(sqrt(count)):4;
  let tuftX,tuftZ,azimuth,leafAge;
  for(let j=0;j<count;j++){
   const sod=!i&&j<16;
   const x=(j%cols+r())/cols,z=sod?(floor(j/4)+r())*.25:i?(floor(j/cols)+r())/Math.ceil(count/cols):r();
   const angle=r()*TAU,seed=r(),w=width*(.63+.68*r());
   // Retain a staggered dozen short stands. Flowering drifts take over
   // before another layer of tiny overlapping grass would be visible.
   if(sod&&j%5===0)continue;
   // The middle layer carries broader clumps through the handoff. Keep
   // all three leaves in one batch with a shared root and lifespan.
   const petiole=j%(i===1?7:13),clover=i!==0&&petiole<3&&j-petiole+2<count;
   if(clover&&!petiole){
    // Every seventh slot can hit the same column. Advance by the
    // golden angle, keeping only the within-column jitter.
    tuftX=i===1?(.618034*(j/7)+.125*((x*cols)%1))%1:x;
    tuftZ=z;azimuth=angle;leafAge=seed;
   }
   const t=clover?leafAge:seed;
   const extra=i===2&&(((clover?j-petiole:j)*73)%101)>=41;
   const {p,q,indices}=extra?fine:core;
   const k=p.length/3,span=range*(.84+.16*t);
   if(!i){
    for(const v of [0,1])for(const side of [-1,1]){
     p.push(x,z,v);q.push(angle,side*w,sod?1+t:t,-span);
    }
    indices.push(k,k+1,k+2,k+2,k+1,k+3);
    continue;
   }
   // All vertices of a blade sample the same seed, height and wind.
   // Keep the coarse set evenly spread across the tile. Separating the
   // fine set lets one high bank keep its blades during a valley flyover
   // without submitting that extra layer for the whole valley floor.
   const age=extra?t-1:t;
   const X=clover?tuftX:x,Z=clover?tuftZ:z;
   // Two extra turns encode the round leaf profile in the angle.
   const turn=clover?2*TAU+azimuth+2.094*petiole:angle;
   for(const u of [0,.54])for(const side of [-1,1]){
    p.push(X,Z,u);q.push(turn,side*(clover?.13:w*(u?.89:1)),age,span);
   }
   // Only the round clover needs a pair of vertices at the outer lip.
   p.push(X,Z,1);q.push(turn,clover?-.13:0,age,span);
   indices.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
   if(clover){
    p.push(X,Z,1);q.push(turn,.13,age,span);
    indices.push(k+4,k+3,k+5);
   }
  }
  function shoots({p,q,indices}){
   const geo=new T.InstancedBufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geo.setAttribute('bend',new T.Float32BufferAttribute(q,4));geo.setIndex(indices);
   return geo;
  }
  if(fine.indices.length)accents=plantBatch(T,scene,shoots(fine),material,'fineGrass',96);
  return plantBatch(T,scene,shoots(core),material,'grass'+i,[1152,384,96][i]);
 });
 const sphere=new T.Sphere();
 function gather(mesh,eye,frustum){
  const geo=mesh.geometry,list=geo.sprouts.cells;
  const scale=material.uniforms.rootRange.value=sky.fieldScale;
  // Farther out the high-resolution surface folds under the coarse
  // mesh. Stop submitting clusters as their terrain leaves the stream.
  const reach=drifts.scale.value=(mobile?.83:1)*min(1.2,1+(scale-1)*(scale<1?.62:.85));
  const rim=max(0,161-sky.terrain.uniforms.apron.value),rim2=rim*rim;
  const limit=145*reach+2;
  if(!geo.boundingSphere)geo.computeBoundingSphere();
  sphere.copy(geo.boundingSphere).applyMatrix4(mesh.matrixWorld);
  if(sphere.center.distanceToSquared(eye)>(sphere.radius+limit)**2||!frustum.intersectsSphere(sphere))return;
  const offset=mesh.matrixWorld.elements,origin=sky.U.chartOffset.value;
  const patch=(mobile?34:41)*scale;
  const radius2=limit*limit,patch2=patch*patch,outer2=(levels[0][0]*scale+2)**2;
  const mid2=(levels[1][0]*min(scale,1.11)+2)**2,near=levels[2][0]*clamp(scale,.92,1);
  const close2=(near*1.37+2)**2,fine2=(near+2)**2;
  sphere.radius=2.65;
  for(let i=0;i<list.length;i+=12){
   const x=list[i]+offset[12],z=list[i+1]+offset[14];
   if(abs(z-1-eye.z)>limit||abs(x+1-eye.x)>limit)continue;
   const a=list[i+4],b=list[i+5],c=list[i+6],d=list[i+7];
   sphere.center.set(x+1,(a+b+c+d)*.25+.17,z-1);
   const dx=x+1-eye.x,dz=z-1-eye.z,dy=eye.y-sphere.center.y;
   const horizontal=dx*dx+dz*dz,distance2=horizontal+dy*dy;
   if(distance2>radius2)continue;
   const m=list[i+2],id=list[i+11],thin=id===2||id===4;
   const dist=meadowRange2(horizontal,dy),stand2=max(dist,distance2*(.58*.58));
   const power=abs(list[i+3]),roadside=list[i+3]<0;
   const banks=horizontal<rim2&&!thin&&!(id===9&&sphere.center.y>15)&&power>.45&&m>(mobile?.37:.22)
    &&distance2>(21*reach)**2&&distance2<(reach*(115+30*m))**2;
   if((stand2>outer2&&!banks)||!frustum.intersectsSphere(sphere))continue;
   const wear=roadside&&lanes.value?laneWear(lanes.value,x+1,z-1):0;
   if(banks&&wear<.45)drifts.batch.put(x,z,m,power,a,b,c,d,list[i+8],list[i+9],list[i+10],id);
   if(stand2>outer2)continue;
   // The fine layer gives way to the core shoots first. Cull whole
   // batches only after their last corner has faded into the track.
   let finest=true;
   if(wear>.26){
    const sheet=lanes.value;
    const edge=min(laneWear(sheet,x,z),laneWear(sheet,x+2,z),laneWear(sheet,x,z-2),laneWear(sheet,x+2,z-2));
    if(edge>=.89)continue;
    finest=edge<.60;
   }
   // Avoid pinprick blades poking through high snow. Let a few
   // colonies of sedge survive in the lee of the bank.
   const snow=id===2||id===9&&sphere.center.y>15;
   // Flowers keep their raised heads on a climb. Reserve individual
   // petals for the part of the field where they can still be resolved.
   const flower2=max(dist,distance2*.56);
   if(flower2<patch2){
    const garden=gardens[id],leaf=garden[0],height=garden[3];
    const creek=id===3||id===8,wet=creek||id===5;
    const X=x+origin.x,Z=z+origin.y;
    const field=sin(X*.46+Z*.11)+.82*sin(Z*.78-X*.34);
    const edge=ramp(patch,patch*.63,sqrt(flower2));
    const sizeAtCentre=edge*(.58+.44*m)*height*min(1,power*2.);
    // Group low evergreen sprays along the contours of a bank. Use
    // the same surveyed cells and exclusions as the meadow, and fold
    // them into the existing shrub draws only near the flight path.
    if(!thin&&!snow&&flower2<(mobile?15:19)**2){
     const steep=max(abs(a-b),abs(a-c),abs(b-d),abs(c-d));
     const spread=ramp(.91,2.08,steep)*ramp(3.78,3.45,steep)
      *ramp(mobile?15:19,mobile?9:12,sqrt(flower2))*ramp(.006,.18,power)*ramp(.43,.02,wear);
     if(spread>.015){
      const count=mobile?4:6;
      for(let j=0;j<count;j++){
       const u=.1+.8*((m*17.1+j*.614)%1),v=.11+.78*((m*23.2+j*.37+j*j*.13)%1);
       const H=landHeight(a,b,c,d,u,v);
       if(H<.54)continue;
       const px=x+2*u,pz=z-2*v,angle=TAU*(m+j*.382);
       const seed=(m*7.38+.426*j)%1,ink=bankInks[id][seed>.68?1:0];
       const variant=underwood[id][2+floor(2.99*((seed*4.83)%1))];
       // Drooping willow fronds grow into the slope. Use broad,
       // flowering elders in those pockets, with the same local inks.
       const [name,span,rise]=coppice[variant===3?2:variant];
       const size=spread*(.74+.35*seed+.15*sin(field+j))*height;
       const width=1.74*size*span,h=size*rise,py=H+.29*h;
       const style=leavesByName[name]+seed;
       const red=.71*ink.r+.22*leaf.r,green=.72*ink.g+.28*leaf.g,blue=.93*ink.b+.034;
       shrubs.put(px,py,pz,angle,width,h,1,style,red,green,blue,1);
       sprays.put(px,py,pz,angle,width,h,1,style,red,green,blue,1);
       if(flower2<64)shoots.put(px,py,pz,angle,width,h,1,style,red,green,blue,ramp(64,25,flower2));
       if(j===1||j===3){
        const tint=garden[seed>.43?2:1],bloom=size*(.79+.19*seed);
        const flowers=flower2<(mobile?9:12)**2?blossoms:florets;
        flowers.put(px,H+.41*bloom,pz,angle,bloom*.87,bloom,5,11+m,tint.r,tint.g,tint.b,1);
       }
       if(j===0||j===2){
        const fern=size*(.8+.42*seed);
        sorrel.put(px,H-.035,pz,angle,fern,fern*.93,4,seed,leaf.r,leaf.g,leaf.b,1);
       }
      }
     }
    }
    const group=snow?(m>.78&&field>.46?2:0):id===4?(m>.37?2:0):field>.13?4:wet?3:2;
    for(let j=0;j<group&&sizeAtCentre>.015;j++){
     const X=.09+.82*((m*31.3+j*.36)%1),Z=.09+.82*((m*46.16+j*.61)%1),H=landHeight(a,b,c,d,X,Z);
     if(H<.4)continue;
     const px=x+2*X,pz=z-2*Z,angle=11*m+2.4*j;
     const w=sizeAtCentre*(roadside&&lanes.value?ramp(.63,.13,laneWear(lanes.value,px,pz)):1);
     if(roadside&&w<.09)continue;
     if(j===0||j===3){
      if(j===0&&field<-.1&&!thin&&m<.26){
       bracken.put(px,H-.034,pz,angle,w*1.36,w*1.17,4,m,.47,.77,.32,1);
      }else{
       const size=w*(j?.52:thin?1.29:.82);
       sorrel.put(px,H-.044,pz,angle,size*(creek?.57:1.06),size*(creek?1.45:.84),4,m,leaf.r,leaf.g,leaf.b,1);
      }
     }else if((field>-.15||id===4)&&m>.21){
      const colour=garden[m>.68||j===2?2:1],h=w*(.87+.29*((m*7+j*.313)%1));
      const flowers=flower2<(mobile?12:16)**2?blossoms:florets;
      flowers.put(px,H+.49*h,pz,angle,h*1.02,h*1.21,5,11+m,colour.r,colour.g,colour.b,1);
     }
    }
   }
   if(snow&&(m<.74||sphere.center.y>10))continue;
   const count=dist<close2?3:stand2<mid2?2:1;
   if(finest&&dist<fine2&&eye.y-max(a,b,c,d)<11.64)accents.put(x,z,m,list[i+3],a,b,c,d,list[i+8],list[i+9],list[i+10],id);
   for(let j=0;j<count;j++){
    if(j===0&&(stand2<(4.7*min(1,scale))**2||snow||id===4)||j===1&&stand2>mid2)continue;
    layers[j].put(x,z,list[i+2],list[i+3],a,b,c,d,list[i+8],list[i+9],list[i+10],list[i+11]);
   }
  }
 }
 return {gather,flush(){
  accents.flush();
  for(const layer of layers)layer.flush();
  drifts.batch.flush();
 }};
}
