// Bellsong Wood, Whalesong. t runs downstream from the head of the wood.
// Low-altitude clearance surveyed from the seeded timber below. East,
// south of 392 and clearance radius in tenths. qa/tree-lanes.cjs
// checks every footprint. This lets Ride plan before any mesh streams in.
const bellTrunks=[
 -521,387,17,-481,311,7,-493,293,7,-559,261,7,-530,349,8,-524,279,11,-644,387,8,-551,266,9,-587,354,8,-623,382,6,
 -528,336,11,-431,387,14,-413,324,7,-389,302,6,-299,363,10,-304,357,11,-343,358,8,-382,363,9,-341,352,10,-349,278,7,
 -296,272,11,-313,318,7,-499,241,18,-519,194,6,-531,152,9,-606,243,9,-560,185,7,-545,245,10,-556,190,9,-573,242,7,
 -558,233,7,-590,247,9,-649,137,10,-412,247,19,-414,216,7,-452,168,7,-315,151,9,-329,182,8,-338,252,8,-358,178,11,
 -293,244,11,-396,197,7,-359,255,8,-300,234,8,-533,108,17,-527,71,7,-481,14,9,-578,13,8,-571,84,10,-570,73,11,
 -559,85,8,-600,15,11,-600,30,8,-581,29,10,-623,84,9,-443,101,17,-427,72,9,-416,27,7,-376,36,10,-379,118,10,
 -376,89,11,-332,1,6,-380,58,7,-339,58,10,-329,64,8,-337,39,10,-483,-36,18,-462,-61,7,-472,-88,8,-512,-104,9,
 -549,-54,7,-559,-116,11,-538,-80,10,-538,-43,10,-492,-87,7,-533,-102,7,-532,-7,11,-391,-25,17,-374,-50,7,-297,-62,11,
 -324,-100,10,-330,-8,9,-271,-22,7,-323,-25,11,-273,-109,7,-310,-67,7,-307,-118,8,-477,-142,18,-476,-195,7,-461,-222,9,
 -589,-165,9,-584,-198,8,-558,-183,8,-560,-174,11,-502,-140,7,-560,-247,7,-509,-137,8,-540,-196,7,-393,-183,9,-393,-246,8,
 -351,-172,7,-306,-250,9,-326,-153,8,-292,-142,7,-327,-174,9,-283,-257,9,-298,-151,6,-333,-192,6,-397,-383,8,-490,-390,11,
 -517,-339,11,-580,-264,11,-503,-289,11,-487,-329,11,-558,-293,8,-537,-271,10,-478,-329,10,-353,-325,9,-321,-377,7,-325,-277,11,
 -240,-338,9,-212,-343,8,-267,-343,7,-252,-333,8,-214,-334,7,-254,-285,8,-264,-307,8,-393,-424,17,-392,-465,7,-393,-502,8,
 -467,-488,11,-490,-449,11,-510,-421,10,-468,-484,11,-460,-473,10,-485,-506,9,-464,-398,8,-464,-491,11,-331,-423,19,-326,-459,6,
 -329,-506,7,-237,-461,9,-286,-489,8,-277,-435,10,-209,-434,9,-246,-401,8,-240,-428,8,-259,-478,11,-194,-514,7,-399,-541,17,
 -399,-592,8,-366,-610,6,-441,-611,10,-416,-642,8,-422,-633,7,-464,-622,8,-410,-623,9,-454,-562,10,-504,-541,9,-407,-642,10,
 -319,-521,16,-299,-583,7,-287,-610,6,-201,-619,10,-197,-605,10,-226,-558,6,-262,-568,7,-278,-531,8,-224,-600,10,-191,-581,8,
 -190,-632,7,
];
// Keep the stream, planting and the terrain triangles on one survey.
function bellBend(t){
 return .101*t+2.46*sin(.181*t+.52)+1.53*sin(.079*t-1.1)+10*ramp(40,71,t);
}
function bellLevel(t){
 return 5.97-.032*(t+30)-.56*ramp(-21,2,t)-2.25*ramp(39,76,t);
}
function bellWidth(t){
 return 1.48+.25*sin(t*.58)+1.72*exp(-(((t-12)*.185)**2))+.48*cos(t*.21);
}
function bellsongPlot(x,s){
 const t=s-392;
 return t> -43&&t<68&&abs(x+44-bellBend(t))<19.5+2.5*sin(.26*t);
}
function bellsongBank(x,s,h){
 if(x< -78||x>6||s<344||s>471)return h;
 const t=s-392,u=x+44-bellBend(t),d=abs(u)-bellWidth(t)-.79*ramp(6,1,abs(t+14));
 const hill=.63*sin(x*.41+t*.23)+.51*cos(x*.91-t*.34)+.74*sin(x*.21-t*.53);
 const bank=.04+.86*sin(.3*d)+hill*ramp(.1,4,d);
 const bed=bellLevel(t)+mix(-.76,bank+.22+.14*d,ramp(-1.74,1.33,d));
 return mix(h,bed,ramp(-46,-37,t)*ramp(77,69,t)*ramp(14,4,d));
}

// A spray painted from the twig out. The inner foliage closes up to hold
// shadow while the rim breaks into pairs of separately lit, pointed leaves.
function* bellPrint(T){
 const page=document.createElement('canvas'),c=page.getContext('2d'),r=random(126883);
 page.width=page.height=1024;
 for(let slot=0;slot<4;slot++){
  c.save();c.translate((slot%2)*512+256,floor(slot/2)*512+484);
  function leaf(x,y,l,w,a,val){
   c.save();c.translate(x,y);c.rotate(a);
   for(const d of [-1,1]){
    const v=round(clamp(val+.07*d,0,1)*255);
    c.fillStyle='rgb('+v+','+round((.16+r()*.24+.49*val)*255)+',0)';
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(.21*l,d*w,.59*l,d*w*.89,l,d*l*.052);
    c.quadraticCurveTo(.48*l,-d*.024*l,0,0);c.fill();
   }
   c.fillStyle='rgba(255,224,0,.53)';
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.48*l,.04*w,.91*l,.045*l);
   c.lineTo(.41*l,.106*w);c.lineTo(.55*l,.41*w);c.lineTo(.34*l,.083*w);c.fill();
   c.restore();
  }
  // Long and short offshoots share the central stem.
  for(let pass=0;pass<2;pass++)for(let k=0;k<(pass?10:19);k++){
   const a=(r()-.5)*2.12,A=sin(a),B=-cos(a);
   const length=(279+145*r())*(1-.47*abs(A)),ox=(r()-.5)*67,oy=-42*r();
   c.beginPath();c.moveTo(ox,oy);c.lineTo(ox+A*length,oy+B*length);
   c.strokeStyle='#603000';c.lineWidth=3;c.stroke();
   for(let j=0;j<12;j++){
    const q=(j+.14+r()*.77)/12;
    const side=j%2?1:-1;
    const turn=a-1.57+side*(.46+.91*r());
    const l=(34+r()*46)*(1.14-.49*q)*(slot===1?1.12:1);
    const x=ox+A*length*q,y=oy+B*length*q;
    if(abs(x+l*cos(turn))>246||y+l*sin(turn)<-472||y+l*sin(turn)>18)continue;
    leaf(x,y,l,l*(slot===1?.156:slot===2?.49:.325),turn,(pass?.35:.16)+.25*q+.39*r());
   }
  }
  c.restore();
  yield;
 }
 const tex=new T.CanvasTexture(page);tex.premultiplyAlpha=true;tex.anisotropy=4;return tex;
}
function bellsongWood(T,sky,scene,camera){
 let garden,pending;
 return pilot=>{
  // Begin planting out in the fog. Leave a buffer at the edge so a
  // turn near the boundary doesn't repeatedly free and rebuild the wood.
  const range=pilot?max(0,abs(pilot.x+40)-29,abs(pilot.s-402)-60):Infinity;
  if(range>249){
   if(pending){pending.return();pending=null}
   if(garden){garden.dispose();garden=null}
   return;
  }
  if(!garden){
   if(range>211&&!pending)return;
   pending??=growBellsong(T,sky,scene,camera);
   const end=performance.now()+(range<82?4:1.35);
   do{
    const part=pending.next();
    if(part.done){garden=part.value;pending=null;break}
   }while(performance.now()<end);
   if(!garden)return;
  }
  garden.update(pilot);
 };
}
function* growBellsong(T,sky,scene,camera){
 // Keep unfinished work detached. Cancelling a generator mid-build never
 // uploads a partial atlas or leaves a half-planted group in the scene.
 const root=new T.Group();root.name='Bellsong Wood';
 root.stems=[];
 const tiny=matchMedia('(pointer:coarse)').matches;
 const bands=plantBands(tiny);
 const atlas=yield* bellPrint(T);
 if(tiny)atlas.anisotropy=2;
 const uniforms={...sky.U,sprigs:{value:atlas},lanes:sky.terrain.uniforms.lanes};
 const ground=(x,z)=>localGround(0,x,-z);
 const mats=[],models=[],r=random(324735),V=(x,y,z)=>new T.Vector3(x,y,z);
 const at=(u,t,lift=0)=>{
  const x=-44+bellBend(t)+u,z=-392-t;return V(x,ground(x,z)+lift,z);
 };
 const shade=`
  vec4 airLayer(vec3 pt){
   vec3 ray=pt-cameraPosition;
   float d=length(ray);
   float beam=pow(max(0.,dot(ray/max(.001,d),sunDir)),6.);
   vec3 air=mix(vec3(.254,.435,.58),vec3(.98,.813,.548),.84*beam);
   float vapor=min(.92,1.-exp(-max(0.,d-2.)*(.016+.006*storm)));
   float farMist=smoothstep(78.,216.,d);
   return vec4(mix(air*vapor,mist(),farMist),(1.-vapor)*(1.-farMist));
  }
  vec3 applyAir(vec3 c,vec4 layer){
   return (c*layer.w+layer.rgb)*mix(vec3(1.),vec3(.32,.45,.69),night);
  }
  vec3 airWash(vec3 c,vec3 pt){
   return applyAir(c,airLayer(pt));
  }
 `;
 function material(vertex,fragment,depth=false){
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
   vertexShader:sky.common+shade+vertex,fragmentShader:sky.common+shade+fragment,colorWrite:!depth});
  mats.push(mat);return mat;
 }
 function mesh(g,m,name,layer=0){
  const obj=new T.Mesh(g,m);obj.name='Bellsong '+name;root.add(obj);
  if(layer)obj.layers.set(layer);
  models.push(obj);return obj;
 }
 function geometry(data,indices,instanced=false){
  const geo=instanced?new T.InstancedBufferGeometry():new T.BufferGeometry();
  for(const [name,[list,n]] of Object.entries(data))geo.setAttribute(name,new T.Float32BufferAttribute(list,n));
  geo.setIndex(indices);return geo;
 }
 // Tubes follow a parallel-transported frame. Roots, forks, burls and
 // low boughs use the same bark coordinates through every bend.
 const bark=material(`
  varying vec3 P,N;
  varying float barkAlpha;
  varying vec4 dye;
  varying vec2 st;
  attribute vec4 colour;
  void main(){
   P=position;N=normal;dye=colour;st=uv;
   barkAlpha=1.-smoothstep(124.,164.,distance(P,cameraPosition));
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`,`
  varying vec3 P,N;
  varying float barkAlpha;
  varying vec4 dye;
  varying vec2 st;
  void main(){
   if(barkAlpha<.01||hidesPilot(P,gl_FragCoord.xy))discard;
   vec3 norm=normalize(N);
   float vis=1.-occlusion(P+norm*.095);
   float sun=smoothstep(-.28,.83,dot(sunDir,norm))*(.12+.88*vis);
   vec2 uv=st*vec2(15.,1.86);
   float ridge=fb(uv+vec2(2.7*n(uv*.31),0.));
   float flake=.52*n(P.xz*25.+P.y*vec2(14.,32.))+.48*n(P.xy*37.+P.z*vec2(-15.,14.));
   float scar=smoothstep(.59,.77,ridge+.095*flake);
   vec3 wood=dye.rgb*(.49+.72*ridge+.28*flake-.47*scar);
   float fluff=.47*fb(P.xz*3.+vec2(1.7,-2.)*P.y)+.53*fb(P.xy*6.7+P.z*vec2(-3.,5.));
   float cover=smoothstep(.53,.735,.51*fluff+.32*flake+norm.y*.23+.27*dye.w-.14*sun);
   vec3 moss=mix(vec3(.052,.202,.161),vec3(.615,.795,.158),smoothstep(.36,.73,.59*fluff+.36*flake));
   vec3 col=mix(wood,moss,cover);
   col=col*mix(vec3(.53,.62,.74),vec3(1.46,1.11,.76),sun)+vec3(.021,.031,.079);
   col+=vec3(.31,.208,.079)*sun*pow(1.-abs(dot(norm,normalize(cameraPosition-P))),3.);
   gl_FragColor=vec4(airWash(col,P),barkAlpha);
  }`);
 softenGrass(T,bark);
 const groupData=()=>({pos:[],nor:[],uv:[],dye:[],ix:[],core:[]});
 const trunks=[];
 let log=groupData();
 function tube(points,radii,ink,steps,sides,moss=0){
  const path=new T.CatmullRomCurve3(points),c=new T.Color(ink);
  const {pos,nor,uv,dye,ix,core}=log;
  const start=pos.length/3;
  const normal=V(),pt=V();
  let right=V(0,0,1),walk=0,prev=points[0],phase=r()*6;
  for(let j=0;j<=steps;j++){
   const q=j/steps,p=path.getPoint(q),axis=path.getTangent(q);
   right.addScaledVector(axis,-axis.dot(right));
   if(right.lengthSq()<.001)right=V(1,0,0).cross(axis);
   right.normalize();
   const back=axis.clone().cross(right),v=q*(radii.length-1),k=min(radii.length-2,floor(v));
   const radius=mix(radii[k],radii[k+1],v-k);
   walk+=prev.distanceTo(p);prev=p;
   for(let i=0;i<=sides;i++){
    const a=i*TAU/sides;
    normal.copy(right).multiplyScalar(cos(a)).addScaledVector(back,sin(a));
    const f=1+.079*sin(a*3+phase+q*2)+.054*sin(a*5-q*4)+.037*sin(a*2+q*9);
    pt.copy(p).addScaledVector(normal,radius*f);
    const n=pos.length/3;
    pos.push(pt.x,pt.y,pt.z);
    nor.push(round(normal.x*127),round(normal.y*127),round(normal.z*127),0);
    uv.push(a*radii[0],walk);
    dye.push(round(255*c.r*f),round(255*c.g*f),round(255*c.b*f),round(255*moss*(1-.76*q)));
    if(j&&i)ix.push(n-sides-2,n-1,n,n-sides-2,n,n-sides-1);
   }
  }
  // The lake mirror, shadow map and far silhouettes only need the larger
  // limbs. Reuse their actual positions, sampling fewer rings and sides.
  if(radii[0]>=.123){
   const stride=sides+1,step=steps>7?3:2,around=sides>4?2:1;
   for(let j=0;j<steps;j+=step)for(let i=0;i<sides;i+=around){
    const a=start+j*stride+i,b=a+min(step,steps-j)*stride,d=min(around,sides-i);
    core.push(a,b,b+d,a,b+d,a+d);
   }
  }
 }
 function finishTimber(){
  if(!log.ix.length)return;
  // Full world coordinates for the trunk, four aligned bytes each for
  // normals and pigment. Avoid converting the same floats again per pass.
  const geo=geometry({position:[log.pos,3],uv:[log.uv,2]},log.ix);
  geo.setAttribute('normal',new T.Int8BufferAttribute(log.nor,4,true));
  const pigment=new Uint8ClampedArray(log.dye);
  geo.setAttribute('colour',new T.BufferAttribute(new Uint8Array(pigment.buffer),4,true));
  geo.computeBoundingSphere();
  const timber=mesh(geo,bark,'heartwood');
  const simple=new T.BufferGeometry();
  for(const key of Object.keys(geo.attributes))simple.setAttribute(key,geo.attributes[key]);
  simple.setIndex(log.core);simple.boundingSphere=geo.boundingSphere;
  const core=mesh(simple,bark,'trunks',1);core.layers.enable(2);
  trunks.push({timber,core});
  log=groupData();
 }

 // A crown is a stack of forks with skylight between them. Each leafy
 // tuft carries a light gradient from the inside of its parent bough.
 const crowns=[],drapes=[],beds=[],stones=[],batches=[];
 // Fog and scattering vary slowly across a spray. Interpolate them at
 // the same rate as skylight, keeping the cutout and brushwork per texel.
 const sprayVertex=leafFade+windField+`
  uniform vec2 chartOffset;
  attribute vec4 place,spread,dye;
  attribute float leafPhase;
  varying vec2 st;
  varying vec3 P,colour;
  varying vec4 light,air;
  varying float opacity;
  void main(){
   float a=place.w;
   vec3 p=position;
   float tier=floor(leafPhase);
   opacity=tier==0.?1.:tier==1.?spread.w:dye.w;
   if(opacity<1.)opacity=sprayOpacity(opacity,a*.75488+leafPhase);
   mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
   p.xz=spin*p.xz;
   vec3 norm=normalize(vec3(p.x,p.y*1.38+.163,p.z));
   float hang=step(spread.z,0.);
   float tip=mix(uv.y,.5-p.y,hang);
   vec3 at=place.xyz;
   float sway=branchSway(at.xz+chartOffset,clock,gust);
   p.xz+=windFront.xy*sway*(.58+.75*tip);
   if(sway>0.&&tier>1.)p.y+=.46*sway*sin(p.y*2.+a+clock*3.8)*tip;
   // The last bough used to stay entirely opaque up to the batch cull.
   float end=mix(166.,100.,hang)-8.*fract(a*1.29);
   opacity*=1.-smoothstep(end-mix(80.,50.,hang),end,distance(at,cameraPosition));
   P=at+p*vec3(spread.x,spread.y,spread.x);
   float vis=1.-occlusion(P+vec3(0.,.11,0.));
   float form=dot(norm,sunDir);
   float scatter=pow(max(0.,dot(normalize(P-cameraPosition),sunDir)),4.);
   light=vec4(vis,.33+.29*norm.y+.16*form+.21*tip,scatter,.435-.236*smoothstep(6.,37.,distance(P,cameraPosition)));
   air=airLayer(P);
   colour=dye.rgb;
   float pick=abs(spread.z)-1.;
   st=.5*(vec2(mod(pick,2.),1.-floor(pick*.5))+.018+.964*uv);
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`;
 const leafMat=material(sprayVertex,`
  uniform sampler2D sprigs;
  varying vec2 st;
  varying vec3 P,colour;
  varying vec4 light,air;
  varying float opacity;
  void main(){
   vec4 dab=texture2D(sprigs,st);
   float aa=clamp(fwidth(dab.a)*.55,.045,.29);
   float alpha=opacity*smoothstep(light.w-aa,light.w+aa,dab.a);
   if(alpha<.003||hidesPilot(P,gl_FragCoord.xy))discard;
   float paint=dab.r/max(.51,dab.a);
   // Keep the pigment attached to the waving spray.
   float paper=texture2D(grain,st*.83).r;
   float tone=.63*light.y+.58*paint+.16*paper-.17;
   float sun=light.x*smoothstep(.13,.83,tone);
   vec3 cold=vec3(.024,.069,.139)+colour*vec3(.114,.246,.267);
   vec3 warm=colour*vec3(1.15,1.14,.79)+vec3(.142,.094,.026);
   vec3 cap=mix(cold,colour,.84*smoothstep(.074,.96,tone));
   vec3 col=mix(cap*vec3(.68,.78,.88),warm,sun);
   col+=vec3(.48,.348,.086)*light.z*(.23+.77*light.x)*smoothstep(.36,.88,paint);
   col+=vec3(.33,.256,.093)*smoothstep(.71,.96,paint)*(.16+.84*sun);
   col*=.82+.36*paint;
   col+=vec3(.148,.119,.036)*max(0.,dab.g-.42)*(.37+.63*sun);
   col*=mix(vec3(.79,.953,1.09),vec3(1.1,1.038,.87),smoothstep(.19,.85,.38*paper+.62*paint));
   gl_FragColor=vec4(applyAir(col,air),alpha);
  }`);
 softenGrass(T,leafMat);
 // Keep the core in a single depth-writing batch. Faint overlays can
 // blend over it without hiding the next spray or reordering the core.
 const accents=new T.ShaderMaterial({side:T.DoubleSide,uniforms,depthWrite:false,
  vertexShader:leafMat.vertexShader,fragmentShader:leafMat.fragmentShader});
 mats.push(accents);softenGrass(T,accents);
 // Cast the silhouette of the same cut leaves into the game's shadow atlas.
 const leafShadow=material(sprayVertex.replace('1.-occlusion(P+vec3(0.,.11,0.))','1.'),`
  uniform sampler2D sprigs;
  varying vec2 st;
  void main(){if(texture2D(sprigs,st,.64).a<.52)discard;gl_FragColor=vec4(1.);}
 `,true);
 const verge=roadBed(0),flowers=[],ferns=[],dock=[];
 const instance=(a,p,w,h,s,tint,bright=1,shrub=false)=>{
  // Consume the same seeds even when the verge clips a tuft. The next
  // oak, its lean and its roots must never depend on the road paint.
  const angle=r()*TAU,seed=r();
  if((shrub||a===stones||a===dock||a===ferns||a===flowers)&&
     verge.get(roadKey(p.x,-p.z))?.rank<.6+.42*w)return;
  const c=new T.Color(tint),row=[p.x,p.y,p.z,angle,w,h,s,seed,c.r,c.g,c.b,bright];
  if(shrub)row.shrub=true;
  a.push(row);
 };
 function branches(hanging,level=2,shadow=false){
  const p=[],uv=[],phases=[],ix=[],noise=random(78);
  const count=plantCount(hanging?5:tiny?12:16);
  for(let j=0;j<count;j++){
   const tier=shadow||j%4===0?0:j%2===0?1:2;
   const include=hanging||(shadow?j%2===0:tier===level);
   const f=(j+.5)/count,a=j*2.4+.55*noise(),ca=cos(a),sa=sin(a);
   const width=(hanging?.24:(.39+.24*noise())*(1-.35*f))*(phonePlants?1.24:1);
   const spread=hanging?.17:(1.15-.79*f*f)*(.74+.33*noise());
   const rise=hanging?-1:-.33+1.28*f;
   for(let k=0;k<3;k++){
    const v=k*.5,tilt=.62*sin(4*a+v);
    for(const side of [-1,1]){
     const b=width*side*(.62+.38*v);
     const x=spread*(hanging?1:v)+.09*sin(v*4+j);
     const y=rise*v+(hanging?.49:-.134+.195*sin(v*PI))+.16*(noise()-.5)+tilt*b;
     const n=p.length/3;
     p.push(ca*x-sa*b,y,sa*x+ca*b);uv.push((side+1)*.5,v);
     if(k&&side>0&&include)ix.push(n-3,n-2,n,n-3,n,n-1);
    }
   }
   for(let k=0;k<6;k++)phases.push(tier+f);
  }
  return geometry({position:[p,3],uv:[uv,2],leafPhase:[phases,1]},ix,true);
 }
 // One submission per visible plant type and detail level. Group tests
 // reject entire stretches of the stream before individual frustum tests.
 function pool(geo,mat,name,n,layer=0){
  const buf=new T.InstancedInterleavedBuffer(new Float32Array(n*12),12).setUsage(T.DynamicDrawUsage);
  for(const [key,start] of [['place',0],['spread',4],['dye',8]])
   geo.setAttribute(key,new T.InterleavedBufferAttribute(buf,4,start));
  const obj=mesh(geo,mat,name,layer);
  obj.frustumCulled=false;obj.renderOrder=1;
  return {obj,buf,count:0};
 }
 function flush(batch){
  const {obj,buf,count}=batch;
  obj.visible=count>0;obj.geometry.instanceCount=count;
  if(count){buf.updateRange.offset=0;buf.updateRange.count=count*12;buf.needsUpdate=true}
  batch.count=0;
 }
 function plant(template,rows,mat,name,reach=155,thin=null,range=0,far=null){
  const groups=new Map();
  for(const row of rows){
   const key=floor(row[2]/12)*4096+floor(row[0]/12);
   if(!groups.has(key))groups.set(key,{rows:[],box:new T.Box3(),margin:0});
   const g=groups.get(key);
   g.rows.push(row);
   g.box.expandByPoint(V(row[0],row[1],row[2]));
   g.margin=max(g.margin,2*max(row[4],row[5])+.1);
  }
  const bins=[],swarms=name==='swallowtails';
  for(const g of groups.values()){
   const sphere=g.box.getBoundingSphere(new T.Sphere());
   sphere.radius+=swarms?2:g.margin;
   const packed=new Float32Array(g.rows.length*14);
   let i=0;
   for(const row of g.rows){
    packed.set(row,i);
    // Bake the static tint once, leaving two floats in each instance
    // for the main and fine opacity weights.
    if(mat===leafMat)for(let j=8;j<=10;j++)packed[i+j]*=.63+.37*row[11];
    packed[i+12]=swarms?2:1.86*max(row[4],row[5])+.1;
    // Leaf batches use this slot for their fade reach. Only hard
    // surfaces need the squared geometry-switch distance.
    packed[i+13]=mat===leafMat?(rows===crowns?detailReach(row.shrub,max(row[4],row[5])):grassReach):(range*(.81+.38*row[7]))**2;
    i+=14;
   }
   bins.push({bounds:sphere,rows:packed});
  }
  const overlay=mat===leafMat&&far?accents:mat;
  const full=pool(template,overlay,name,rows.length);
  const mid=thin&&pool(thin,overlay,name,rows.length);
  const distant=far&&pool(far,mat,name,rows.length);
  if(overlay===accents){mid.obj.renderOrder=2;full.obj.renderOrder=3}
  batches.push({bins,full,mid,distant,reach,leaf:mat===leafMat});
 }
 function submit(target,rows,i,body,tips){
  const data=target.buf.array,dst=target.count++*12;
  for(let k=0;k<12;k++)data[dst+k]=rows[i+k];
  if(body!==undefined)data[dst+7]=body;
  if(tips!==undefined)data[dst+11]=tips;
 }
 function detail(){
  const scale=((tiny?.86:1)*(1-.145*sky.quality))**2;
  for(const b of batches){
   const {full,mid,distant,reach,leaf}=b;
   const herb=full.obj.material===fringe;
   for(const bin of b.bins){
    const {bounds,rows}=bin;
    if(eye.distanceToSquared(bounds.center)>(reach+bounds.radius)**2||!frustum.intersectsSphere(bounds))continue;
    for(let i=0;i<rows.length;i+=14){
     cell.center.set(rows[i],rows[i+1],rows[i+2]);
     const d2=cell.center.distanceToSquared(eye);
     cell.radius=rows[i+12];
     if(d2>(leaf?reach:reach+cell.radius)**2||!frustum.intersectsSphere(cell))continue;
     let target=full,body=1,tips=1;
     if(herb||leaf){
      const dy=eye.y-cell.center.y,dist=meadowRange2(max(0,d2-dy*dy),dy);
      const rank=rows[i+7],outer=leaf?rows[i+13]:grassReach;
      body=plantFade(max(dist,d2*plantBodyFloor**2),bands.body,rank,outer);
      if(herb&&!body)continue;
      if(leaf){
       tips=plantFade(max(dist,d2*plantFineFloor**2),bands.fine,rank,outer);
       if(distant){
        submit(distant,rows,i,body,tips);
        if(body)submit(mid,rows,i,body,tips);
        if(!tips)continue;
       }
      }
     }else if(mid&&d2>=rows[i+13]*scale)target=mid;
     submit(target,rows,i,leaf||herb?body:undefined,leaf?tips:undefined);
    }
   }
   flush(full);if(mid)flush(mid);if(distant)flush(distant);
  }
 }
 function curtain(p,length,lilac){
  for(let i=0;i<6;i++){
   const L=length*(.34+.72*r());
   const t=p.clone().add(V((r()-.5)*1.02,-L*.41,(r()-.5)*.78));
   instance(drapes,t,.26+.43*r(),L,-2,lilac&&r()<.55?'#bfa5fb':r()<.47?'#91cb45':'#399944');
  }
 }
 function oak(u,t,H,style,old){
  const base=at(u,t,-.16),a=r()*TAU,side=Math.sign(u);
  const yew=style===1,amber=style===2,rose=style===3;
  const bark=yew?'#936254':old?'#694443':'#694947';
  // A lower outer skirt breaks the wall of straight poles along the road.
  // Use the tree's own phase so no other plant moves when the crown changes.
  const rim=ramp(7,17,abs(u)),rise=old?.96:.95-rim*(.08+.13*sin(a*2)**2);
  const W=H*(old?.064:.039),lean=(r()-.5)*H*.25;
  const trunk=base.clone().add(V(lean*.66,H*rise*(.93+.19*r()),sin(a)*H*.069));
  const shoulder=base.clone().lerp(trunk,.55).add(V(-W*.5,.02,W*.43));
  root.stems.push(...base.toArray(),...shoulder.toArray(),1.36*W,.9*W,
   ...shoulder.toArray(),...trunk.toArray(),.9*W,.71*W);
  tube([base.clone().add(V(0,-W,0)),base,shoulder,trunk],[1.68*W,1.36*W,.9*W,.71*W],bark,old?10:6,old?12:7,.88);
  if(old||abs(u)<8)for(let i=0;i<8;i++){
   const theta=i*.785+r()*.46;
   const points=[base.clone().lerp(shoulder,.47)];
   for(const v of [.71,1.9,3.31,4.36]){
    const x=base.x+W*v*cos(theta+.28*sin(v+a)),z=base.z+W*v*sin(theta);
    // Roots disappear into the bank before the edge of the footway.
    // Leave the old trunk and every exposed root on the forest side.
    const lane=verge.get(roadKey(x,-z)),reach=lane?ramp(2.1,.3,lane.rank??3):0;
    points.push(V(x,ground(x,z)+W*mix(v===.71?.76:v>4?-.32:.028,-.93,reach),z));
   }
   tube(points,[W*.64,W*.66,W*.42,W*.224,.01],bark,8,6,1);
  }
  const heads=old?5:yew?3:4;
  const colours=rose?['#ab508b','#ed8199','#ffc9c0']:amber?['#819138','#b9c840','#ffcf5c']:yew?['#166046','#2c9455','#8eca46']:['#136453','#4aa443','#a4d743'];
  for(let j=0;j<heads;j++){
   const angle=a+j*2.4+.31*r(),reach=(.13+.34*r())*H*(yew?.57:1);
   const x=cos(angle)*reach,z=sin(angle)*reach;
   const end=base.clone().add(V(lean+x,H*rise*(j?1.5+.41*r():1.97),z));
   if(abs(end.x+44-bellBend(-end.z-392))<3.6)end.y=max(end.y,bellLevel(t)+6.2);
   const knee=trunk.clone().lerp(end,.34).add(V(x*.34,(r()-.51)*.2*H,-.18*z));
   const wrist=trunk.clone().lerp(end,.78).add(V(-.13*x,.014*H,.13*z));
   const R=W*(j?.39+.19*r():.68);
   tube([trunk.clone().lerp(shoulder,.095),knee,wrist,end],[R,R*.81,R*.44,.06*R],bark,old?9:5,old?7:5,.32);
   // Keep the original branch reach. Overlap the inner leaves at the
   // fork with larger, deeper fans on the existing instanced geometry.
   const width=H*(yew?.126:.184)*(.92+.45*r())*1.065;
   const head=width*(old?1.49:1.76);
   instance(crowns,end,head,head*(yew?1.41:.94),1+floor(3*r()),colours[2],1);
   for(let k=0;k<(old?5:3);k++){
    const join=k===0?knee:wrist,theta=angle+k*2.4+r()*.86,d=width*(.57+.93*r());
    const tip=join.clone().add(V(cos(theta)*d,(k?.32:.08)*width+.47*width*r(),sin(theta)*d));
    const dt=-tip.z-392;
    if(abs(tip.x+44-bellBend(dt))<3.8&&tip.y<bellLevel(dt)+5.2)tip.y=bellLevel(dt)+5.2;
    const middle=join.clone().lerp(tip,.62).add(V(.123*d,-.25*d,-.09*d));
    tube([join,middle,tip],[.45*R,.26*R,.014],bark,old?4:2,4);
    const q=width*(.59+.37*r()),level=k===0?0:1;
    const mass=q*(k?1.63:1.99);
    instance(crowns,tip.clone().lerp(join,.21),mass,mass*(yew?1.39:.96),1+floor(3*r()),colours[level],.78+.21*r());
    if(old){
     const fork=tip.clone().add(V(-.54*q*sin(theta),.35*q,.64*q*cos(theta)));
     tube([middle,fork],[R*.19,.012],bark,2,3);
     instance(crowns,fork,q*.65,q*.81,3,colours[1]);
     if(k===0||r()<.14)curtain(tip,1.31+2.33*r(),rose||amber);
    }
   }
  }
 }
 for(let y=-39;y<65;y+=13){
  for(const side of [-1,1]){
   for(let i=0;i<3;i++){
    const t=y+(i+r()*.84)*4.35;
    const width=bellWidth(t);
    const old=i===0;
    const treeU=side*(width+1.16+2.48*r());
    if((t<6||t>18||side<0)&&abs(t-28)>3.4)
     oak(treeU,t,old?11+5*r():4.2+5.2*r(),r()<.12?3:i===2?1:0,old);
    if(old)yield;
   }
   for(let i=0;i<8;i++){
    const t=y+13*r(),u=side*(7.33+10*r());
    oak(u,t,4.7+9.1*r(),r()<.14?2:r()<.55?1:0,false);
    if(i===3)yield;
   }
  }
  finishTimber();
  yield;
 }

 // A single continuous ribbon meets the graded banks. Reproject the two
 // ripple layers along the current, keep reflected sun glints world-locked.
 const water=material(`
  varying vec3 P;
  varying vec2 flow;
  void main(){
   P=position;flow=uv;
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`,`
  varying vec3 P;
  varying vec2 flow;
  void main(){
   vec3 eye=normalize(cameraPosition-P);
   vec2 q=flow*vec2(1.,.61);q.y-=clock*.48;
   float grain=fb(q*7.1);
   float slow=n(P.xz*2.+vec2(.21,.25)*clock);
   float ring=fb(q*vec2(8.,27.)+2.91*grain+vec2(.41,.71)*clock);
   vec3 N=normalize(vec3((grain-.5)*.42,1.,(ring-.5)*.31));
   float deep=1.-smoothstep(.03,1.32,abs(flow.x)+.22*(grain-.6));
   float sun=1.-occlusion(P+.06*N);
   float flicker=fb(vec2(P.x*3.,P.z*1.9)+grain*.54);
   float caustic=smoothstep(.52,.72,flicker+.117*grain)*sun;
   vec3 bed=mix(vec3(.294,.807,.593),vec3(.012,.467,.541),deep);
   bed=bed*(.68+.32*slow)+vec3(.19,.45,.23)*caustic;
   vec3 sky=reflect(-eye,N);
   float mirror=fb(sky.xz*vec2(7.,4.)+P.xz*.24+ring*.39);
   vec3 reflected=mix(vec3(.031,.126,.205),vec3(.36,.704,.824),smoothstep(.37,.69,mirror));
   reflected+=vec3(.72,.65,.41)*smoothstep(.59,.76,mirror)*sun;
   vec3 col=mix(bed,reflected,.19+.45*pow(1.-max(0.,dot(N,eye)),2.));
   col*=mix(vec3(.45,.64,.89),vec3(1.,1.,.86),sun);
   col+=vec3(.27,.58,.61)*smoothstep(.594,.8,ring)*(.58+.47*sun);
   float spec=pow(max(0.,dot(sky,sunDir)),53.);
   col+=vec3(1.,.81,.48)*spec*sun*(.22+.98*ring);
   col+=vec3(.65,.87,.83)*smoothstep(.84,1.49,abs(flow.x))*smoothstep(.26,.71,ring);
   gl_FragColor=vec4(airWash(col,P),.23);
  }`);
 const channel=[],current=[],faces=[];
 for(let j=0;j<=464;j++){
  const t=-41+j*.25,w=bellWidth(t);
  for(let k=-1;k<=1;k++){
   const i=channel.length/3,u=k*(w+1.7);
   channel.push(-44+bellBend(t)+u,bellLevel(t),-392-t);current.push(u/max(1,w),t);
   if(k> -1&&j)faces.push(i-4,i-1,i,i-4,i,i-3);
  }
 }
 mesh(geometry({position:[channel,3],uv:[current,2]},faces),water,'brook');
 // Weathered basalt and soft, scalloped moss caps along the stream.
 const crag=material(`
  attribute vec4 place,spread,dye;
  varying vec3 P,N;
  varying vec4 swatch;
  void main(){
   vec3 p=position;
   float a=place.w;
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   float size=spread.x;
   p*=.974+.089*sin(5.*p.x+6.*a)*cos(4.*p.z)+.047*sin(p.y*8.+p.z*2.+a);
   p.y+=.23*p.x;
   p.xz=rot*(p.xz*vec2(1.,.77));
   N=normalize(vec3(p.x,p.y*1.31,p.z));
   P=place.xyz+p*vec3(size,spread.y,size);
   swatch=dye;
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`,`
  varying vec3 P,N;
  varying vec4 swatch;
  void main(){
   vec3 norm=normalize(N);
   float sun=(.46+.54*dot(norm,sunDir))*(1.-occlusion(P+.081*norm));
   vec2 st=P.xz+P.y*vec2(.69,-.28);
   float streak=fb(vec2(st.x*7.+st.y*3.,P.y*28.+st.x*8.));
   float speck=.54*fb(st*37.)+.46*fb((P.xy+.63*P.z)*24.);
   float bed=.66*fb(st*3.)+.34*fb((P.xy-P.z*.41)*9.)+.17*speck;
   vec3 stone=swatch.rgb*(.48+.45*streak+.36*speck);
   vec3 moss=mix(vec3(.044,.192,.169),vec3(.56,.81,.139),smoothstep(.49,.91,.57*bed+.47*speck+.25*streak));
   float growth=smoothstep(.926,1.124,norm.y*.58+bed+.17*speck+.14*swatch.w);
   vec3 col=mix(stone,moss,growth);
   col=col*mix(vec3(.4,.62,.71),vec3(1.31,1.15,.81),sun)+vec3(.01,.024,.062);
   gl_FragColor=vec4(airWash(col,P),.48);
  }`);
 for(let j=0;j<1030;j++){
  if(j%192===0)yield;
  const t=-40+112*r(),side=r()>.5?1:-1;
  const off=j<700?(r()-.53)*1.75:1+6*r(),u=side*(bellWidth(t)+off);
  const s=min(.064+pow(r(),4)*(j<700?.73:1.72),max(.086,(abs(u)-.56)*.75));
  const p=at(u,t,-.13*s);
  instance(stones,p,s,s*(.49+.69*r()),1,r()<.43?'#71738f':'#726580',off>0?.89:.14);
 }
 function rock(level){
  const stone=new T.IcosahedronGeometry(1,level);
  return geometry({position:[stone.attributes.position.array,3]},Array.from({length:stone.attributes.position.count},(_,i)=>i),true);
 }
 plant(rock(1),stones,crag,'stones',97,rock(0),18);
 yield;

 // No grass cards. Each stem has its own root, taper, bow and azimuth.
 // Project that root on the same four triangles the pilot collides with.
 const grassMat=material(meadowFootprint+grassBend+`
  uniform vec2 chartOffset;
  attribute vec4 place,spread,dye;
  attribute vec3 habit;
  varying vec3 colour,P;
  varying vec4 lip;
  varying float bladeAlpha;
  void main(){
   vec2 u=fract(position.xy+place.z*vec2(17.433,8.311));
   vec4 a=spread;
   vec2 root=place.xy+u*vec2(2.,-2.);
   float range=rankedRange(place.w,fract(13.19*habit.x+place.z));
   float y=a.x*(1.-max(u.x,u.y))+a.w*min(u.x,u.y)+(u.x>u.y?a.y:a.z)*abs(u.x-u.y);
   y+=clamp((a.y+a.z-a.w-a.x)*.25,-.63,.63)*2.*min(min(u.x,u.y),1.-max(u.x,u.y));
   float wet=mix(dye.x,dye.y,u.y);
   vec3 delta=cameraPosition-vec3(root.x,y,root.y);
   float dist=sqrt(meadowRange2(dot(delta.xz,delta.xz),delta.y));
   // A submerged or faded blade shares one root across all its vertices.
   // Skip texture lookups and wind/shadow work for the entire blade.
   bool dense=place.w<=${bands.body.toFixed(1)};
   float d=dense?bedReach(dist,length(delta),place.w<=${bands.fine.toFixed(1)}):max(dist,length(delta)*.58);
   if(d>=range*(dense?${grassReach}:1.)||y-wet<=-.105){
    colour=P=vec3(0.);gl_Position=vec4(0.,0.,2.,1.);return;
   }
   float born=habit.x;
   float field=n(.77*root)+.37*n(2.2*root);
   float tuft=smoothstep(.37,.95,field);
   float fade=dense?fullBedFade(d,range):1.-smoothstep(.58*range,range,d);
   bladeAlpha=fade;
   float edge=1.;
   if(dye.w>0.){
    edge*=roadsideGrowth(root,field,born,false);
    if(edge<.038+.18*habit.z){gl_Position=vec4(0.,0.,2.,1.);return;}
   }
   float len=(.125+.214*born+.184*tuft)*edge*smoothstep(-.105,.147,y-wet);
   float v=abs(position.z),side=sign(position.z);
   v=max(0.,v-.01);
   float angle=habit.y+place.z*6.283;
   vec2 bend=vec2(cos(angle),sin(angle));
   vec3 breeze=meadowBreeze(root+chartOffset,field,clock,habit.z);
   vec3 brush=grassPrint(vec3(root.x,y,root.y));
   float sedge=1.-smoothstep(.02,.46,y-wet);
   float flex=stemFlex(born,step(.9,born),sedge,habit.z);
   vec2 tip=bend*(.18+.68*habit.z)+vec2(.21,0.)+leafWind(breeze.xy,flex,brush.z)+brush.xy;
   float wide=(.009+.009*habit.z)*dye.z*min(1.,edge*1.43);
   float chord=dense?straightBlade(length(delta)):0.;
   vec2 across=vec2(-bend.y,bend.x)*wide*mix(1.-v*.96,1.-v,chord)*side;
   vec3 arc=arcAt(tip,v,.549);
   if(v>0.&&v<1.)arc=mix(arc,arcAt(tip,1.,.549)*v,chord);
   vec2 xz=root+len*arc.xy+across;
   P=vec3(xz.x,y-.018+len*arc.z,xz.y);
   float sun=1.-occlusion(vec3(root.x,y+.11,root.y));
   lip=vec4(side*(1.-v),v,habit.z,sun);
   float rim=pow(max(0.,dot(normalize(P-cameraPosition),sunDir)),3.);
   vec3 cold=vec3(.028,.196,.145);
   vec3 gold=mix(vec3(.244,.616,.171),vec3(.768,.883,.175),tuft);
   vec3 glow=mix(vec3(.046,.389,.32),gold,.43+.57*sun);
   vec3 albedo=mix(cold,glow,(.31+.73*v)*(.56+.53*born+.26*field));
   albedo+=vec3(.244,.177,.034)*v*v*sun*(.8+rim+.35*breeze.z);
   albedo*=1.+side*.096*(1.-v);
    colour=airWash(brushed(albedo,brush.z),P);
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`,grassSilk+`
  varying vec3 colour,P;
  varying vec4 lip;
  varying float bladeAlpha;
  void main(){
   float u=lip.x/max(.04,1.-lip.y);
   float px=max(.01,fwidth(u));
   float coverage=clamp(.5+(.93-abs(u))/px,0.,1.);
   if(coverage<.09||hidesPilot(P,gl_FragCoord.xy))discard;
   gl_FragColor=vec4(bladeWash(colour,u,lip.y,lip.z,lip.w,px),coverage*bladeAlpha);
  }`);
 softenGrass(T,grassMat);
 // Sample the longest-lived stems first. All three batches use one
 // translation per cell and the same two-joint bend, including on touch.
 const rng=random(7837),seedRoot=meadowRoots(rng);
 for(const [count,reach,width] of (tiny?[[24,34,2.45],[54,bands.body,1.83],[319,bands.fine,1.34]]:[[34,45,2.12],[101,bands.body,1.53],[551,bands.fine,1]])){
  const p=[],habit=[],ix=[],outer=[];
  for(let i=0;i<plantCount(count);i++){
   const k=p.length/3,[x,z]=seedRoot(),a=rng(),b=rng()*TAU,c=rng();
   for(const h of [-.01,.01,-.559,.559,1.01]){
    p.push(x,z,h);habit.push(a,b,c);
   }
   ix.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
   outer.push(k,k+1,k+4);
  }
  function bedBatch(indices,range,name){
   const geo=geometry({position:[p,3],habit:[habit,3]},indices,true);
   const obj=mesh(geo,grassMat,name);
   obj.frustumCulled=false;
   const span=Math.ceil((range+4)**2);
   const data=new T.InstancedInterleavedBuffer(new Float32Array(span*12),12).setUsage(T.DynamicDrawUsage);
   for(const [key,start] of [['place',0],['spread',4],['dye',8]])
    geo.setAttribute(key,new T.InterleavedBufferAttribute(data,4,start));
   return {data,obj,total:0};
  }
  const dense=reach<=bands.body,range=dense?reach*grassReach:reach;
  const near=bedBatch(ix,dense?bladeJoint+3:reach,'grass');
  const far=dense?bedBatch(outer,range,'grass outer'):null;
  beds.push({near,far,reach,width:width*(phonePlants?1.18:1),range,floor:!dense?.58:reach===bands.fine?plantFineFloor:plantBodyFloor});
  yield;
 }
 const bedBatches=beds.flatMap(b=>b.far?[b.near,b.far]:[b.near]);
 const limit=(max(...beds.map(b=>b.range))+2.4)**2;
 // All blade densities grow from the same ground cells. Sample the land
 // and test visibility once. The per-plot seed moves the whole pattern.
 const plots=[];
 for(let t=-43;t<68;t+=2){
  if((t+43)%16===0)yield;
  const z=-392-t,u=bellBend(t),v=bellBend(t+2),a=bellLevel(t),b=bellLevel(t+2);
  for(let x=-68;x< -4;x+=2){
   if(!bellsongPlot(x+1,393+t))continue;
   const plot=new Float32Array([x,z,rng(),0,ground(x,z),ground(x+2,z),ground(x,z-2),ground(x+2,z-2),
    a-ramp(4,8,abs(x+44-u))*9,b-ramp(4,8,abs(x+44-v))*9,0,0]);
   plot[11]=verge.has(roadKey(x+1,393+t))?1:0;
   if(max(plot[4],plot[5],plot[6],plot[7])>min(plot[8],plot[9])-.105)plots.push(plot);
  }
 }
 const frustum=new T.Frustum(),projection=new T.Matrix4(),cell=new T.Sphere(),eye=V(0,0,0);
 const previous=new T.Matrix4();
 let plantedTier=-1;
 function grow(){
  projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  // Hovering and the screening room's warmup can reuse the entire list.
  // Wind, the light and the butterflies still animate in their shaders.
  if(sky.quality===plantedTier&&previous.equals(projection))return;
  previous.copy(projection);plantedTier=sky.quality;
  eye.setFromMatrixPosition(camera.matrixWorld);
  frustum.setFromProjectionMatrix(projection);
  for(const {timber,core} of trunks){
   const sphere=core.geometry.boundingSphere;
   const d=eye.distanceTo(sphere.center)-sphere.radius;
   timber.visible=d<32-5*sky.quality;
   if(timber.visible)core.layers.disable(0);else core.layers.enable(0);
   core.visible=d<164;
  }
  detail();
  for(const plot of plots){
   const x=plot[0]+1,z=plot[1]-1;
   const d2=(eye.x-x)**2+(eye.z-z)**2;
   if(d2>limit)continue;
   cell.center.set(x,(plot[4]+plot[5]+plot[6]+plot[7])*.25+.18,z);cell.radius=2.4;
   if(!frustum.intersectsSphere(cell))continue;
   const dy=eye.y-cell.center.y,range2=meadowRange2(d2,dy);
   const outer=d2+dy*dy>(bladeJoint+cell.radius)**2;
   for(const bed of beds){
    if(max(range2,(d2+dy*dy)*bed.floor**2)>(bed.range+2.4)**2)continue;
    const batch=outer&&bed.far?bed.far:bed.near;
    const dst=batch.total++*12,data=batch.data.array;
    for(let j=0;j<10;j++)data[dst+j]=plot[j];
    data[dst+3]=bed.reach;data[dst+10]=bed.width;data[dst+11]=plot[11];
   }
  }
  for(const bed of bedBatches){
   const {obj,total,data}=bed;bed.total=0;
   obj.visible=total>0;obj.geometry.instanceCount=total;
   if(total){data.updateRange.offset=0;data.updateRange.count=total*12;data.needsUpdate=true}
  }
 }

 // Different leaf architecture at the waterline. Ferns unfold in pairs,
 // broad leaves roll along their midrib and flowers grow in drifts.
 const fringe=material(grassAir+grassWind+`
  uniform vec2 chartOffset;
  attribute vec4 place,spread,dye;
  attribute vec3 petal;
  varying vec3 tint,P;
  varying float opacity;
  void main(){
   opacity=spread.w;
   vec3 p=position;
   float a=place.w;
   p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
   float v=petal.x;
   vec2 wind=meadowBreeze(place.xz+chartOffset,.7,clock,fract(a)).xy;
   vec3 brush=grassPrint(place.xyz);
   P=place.xyz+p*vec3(spread.x,spread.y,spread.x);
   P.xz+=(leafWind(wind,spread.z,brush.z)+.23*brush.xy)*max(0.,P.y-place.y);
   float sunlight=1.-occlusion(P+vec3(0.,.12,0.));
   vec3 source=petal.z<1.?mix(vec3(.06,.27,.197),petal.z<.5?dye.rgb:vec3(.47,.83,.161),v):
    petal.z>1.5?vec3(1.17,.699,.127):dye.rgb;
   float edge=pow(max(0.,dot(normalize(P-cameraPosition),sunDir)),3.);
   vec3 leaf=source*(.58+.57*v)*(.75+.28*petal.y);
   leaf=mix(leaf*vec3(.31,.54,.71)+vec3(.017,.06,.105),leaf*vec3(1.34,1.18,.83),sunlight);
   leaf+=vec3(.41,.31,.09)*v*(.28+edge)*(.21+sunlight);
   if(petal.z==1.)leaf=mix(vec3(1.,.54,.13),source,smoothstep(.05,.46,v))*
     (.54+.37*v+.31*sunlight)+vec3(.19,.136,.106)*v*v;
   if(petal.z>1.5)leaf=source*(.53+.41*v+.31*sunlight)+vec3(.16,.082,.057)*v;
   tint=airWash(leaf,P);
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`,`
  varying vec3 tint,P;
  varying float opacity;
  void main(){
   if(opacity<.012||hidesPilot(P,gl_FragCoord.xy))discard;
   gl_FragColor=vec4(tint,opacity);
  }`);
 softenGrass(T,fringe);
 function tuft(kind){
  const p=[],data=[],ix=[],rng=random(78951+kind);
  function add(x,y,z,q,edge,part){
   p.push(x,y,z);data.push(q,edge,part);return p.length/3-1;
  }
  function blade(x,y,z,a,w,l,h,bow,part,light){
   const dx=cos(a),dz=sin(a);
   const k=add(x,y,z,.16,0,part);
   for(const side of [-1,1])add(x+dx*l*.54-dz*w*side,y+h*.61+bow*(.84+.15*side),z+dz*l*.54+dx*w*side,.53*light,side*.7,part);
   add(x+dx*l*.57,y+h*.61+bow*.68,z+dz*l*.57,.74*light,1,part);
   add(x+dx*l,y+h,z+dz*l,light,.41,part);
   ix.push(k,k+1,k+3,k+3,k+1,k+4,k,k+3,k+2,k+2,k+3,k+4);
  }
  if(kind===0)for(let j=0;j<plantCount(8);j++){
   const a=j*2.4+.42*rng(),h=.098+.78*rng(),l=(1-.55*h)*(.53+.45*rng());
   blade(0,0,0,a,.084+.087*rng(),l,h,.21,0,.7+.3*rng());
  }
  if(kind===1)for(let j=0;j<plantCount(4);j++){
   const a=j*2.4,dx=cos(a),dz=sin(a),l=.38+.62*rng(),h=.96-.66*l;
   const span=t=>h*t+.34*sin(t*2.74);
   let u;
   for(let i=0;i<=8;i++){
    const t=i/8,w=.012*(1.1-t),x=t*l*dx,z=t*l*dz,y=span(t);
    u=add(x-w*dz,y,z+w*dx,t,1,0);add(x+w*dz,y,z-w*dx,t,1,0);
    if(i)ix.push(u-2,u,u+1,u-2,u+1,u-1);
    if(i>1&&i<8)for(const d of [-1,1])
     blade(x,y,z,a+d*(1.24-.54*t),.031*(1.24-.55*t),(.24-.12*t)*(.75+.32*rng()),.14-.18*t,.021,0,.66+t*.32);
   }
  }
  if(kind===2)for(let j=0;j<plantCount(2);j++){
   const a=j*2.4,l=.13+.59*rng(),h=.5+.63*rng(),x=l*cos(a),z=l*sin(a);
   blade(.66*x,0,.66*z,a,.024,.34*l,h,0,.6,1);
   for(let k=0;k<6;k++){
    const a=k*1.047,dx=cos(a),dz=sin(a),rise=.058+.132*rng();
    const b=add(x,h,z,.015,0,1);
    for(const [u,v,tip] of [[.1,-.086,.49],[.185,-.064,.93],[.215,0,1],[.185,.064,.96],[.1,.086,.58]]){
     const n=add(x+dx*u-dz*v,h+tip*rise,z+dz*u+dx*v,tip,.41,1);
     if(n>b+1)ix.push(b,n-1,n);
    }
   }
   for(let k=0;k<3;k++)blade(x,h+.03,z,k*2.09,.06,.065,.13,.036,2,1);
  }
  return geometry({position:[p,3],petal:[data,3]},ix,true);
 }
 const plants=random(99271);
 for(let j=0;j<1150;j++){
  if(j%128===0)yield;
  const t=plants()*103-38,side=plants()>.5?1:-1;
  const inner=bellWidth(t)+.14,off=pow(plants(),2)*8.72;
  const u=(inner+off)*side,p=at(u,t,-.055);
  if(p.y<bellLevel(t)-.06)continue;
  const colony=.45*sin(.38*t+u)+.28*cos(1.31*t-u)+.27*sin(t*.87);
  const size=.32+.54*plants();
  // In the fringe shader spread.z carries the plant's flexibility.
  if(j%5===1)instance(ferns,p,size*1.33,size*1.24,.48,plants()<.5?'#acdc41':'#72dd87');
  else if(off<1.36||colony<-.13||j%7===0)
   instance(dock,p,size*.68,size*.87,.22,colony>.08?'#72d337':colony<-.43?'#439f86':'#2eaa51');
  else{r();r()} // Preserve the angle and seed sequence of the rest of the grove.
  if(colony>.26||j%8===0){
   const ink=sin(t*.47+u*.19)>.53?'#ff8b65':cos(t*.35)>.2?'#9ea8ff':sin(t*.71)>.1?'#ffe07f':'#fffade';
   for(let i=0;i<5;i++){
    const f=at(u+.96*(plants()-.5),t+1.9*(plants()-.5),-.02);
    if(f.y<=bellLevel(-f.z-392)+.024)continue;
    instance(flowers,f,.21+.22*plants(),.32+.46*plants(),.64,i===3?'#fff4c5':ink);
   }
  }
  if(off>1.35&&j%3===0){
   const width=.54+1.17*plants();
   instance(crowns,p.clone().add(V(0,width*.43,0)),width,width*.84,3,
    colony>0?'#8acf39':colony<-.51?'#1b9788':'#4aa838',1,true);
  }
 }
 plant(tuft(0),dock,fringe,'sorrel',148);
 plant(tuft(1),ferns,fringe,'ferns',148);
 yield;
 plant(tuft(2),flowers,fringe,'flowers',148);
 yield;

 // The bell tree. A bent trunk carries the chimes above the deep pool.
 // Their cords start on the limb itself, even where it doubles back.
 const hanging=[];
 {
  const t=17,waterline=bellLevel(t),x=bellBend(t)-44;
  const fork=at(-5.71,t-.16,-.27),foot=at(5.43,t+.4,-.36);
  const crown=V(x-.84,waterline+6.63,-392-t);
  const arch=[fork,V(x-4.8,waterline+3.84,fork.z-.37),crown,
   V(x+3.7,waterline+5.13,foot.z-.53),foot];
  tube(arch,[1.19,1.02,.6,.35,.12],'#774640',27,12,1);
  const branch=new T.CatmullRomCurve3(arch);
  for(let i=0;i<35;i++){
   const v=(i+.65)/36,top=branch.getPoint(v);
   const q=.35+1.19*r();
   if(i<9||i>27)curtain(top,1.19+r()*1.62,true);
   else if(i%2)curtain(top,.52+.74*r(),i%3===0);
   instance(crowns,top.clone().add(V(0,q*.53+.29,0)),q,q*.83,i%2?1:3,i%5===0?'#eb7d99':'#5fac46');
  }
  for(let k=-4;k<=4;k++){
   const v=.53+.052*k;
   const pt=branch.getPoint(v);
   const drop=1.15+.73*cos(k*2.42)+.87*(1.-abs(k)/5);
   const length=min(drop,pt.y-waterline-3.53);
   const end=pt.clone().add(V(0,-length,0));
   tube([pt,pt.clone().lerp(end,.5),end],[.021,.017,.019],'#dc9942',2,5);
   instance(hanging,end,k===0?.27:.157,k===0?.36:.211,1,'#ffd686');
  }
  // Twisted, overgrown limb lifting out of the arch.
  const apex=crown.clone().add(V(-1.85,6.91,1.19));
  tube([crown,apex.clone().lerp(crown,.72).add(V(-1.69,0,.422)),apex],[.71,.52,.123],'#75404a',12,9,.61);
  for(let i=0;i<13;i++){
   const a=i*2.4,tip=apex.clone().add(V(4.7*sin(a),r()*2.5,4.7*cos(a)));
   tube([apex.clone().add(V(0,-1,0)),tip.clone().lerp(apex,.6).add(V(0,-1.3,0)),tip],[.24,.14,.017],'#693e36',6,6);
   instance(crowns,tip,3.33,2.13,1,i%4?'#ed809f':'#ffb690');
   curtain(tip,2.25+r()*1.72,true);
  }
  finishTimber();
 }
 yield;
 const brass=material(windField+`
  uniform vec2 chartOffset;
  attribute vec4 place,spread,dye;
  varying vec3 tint;
  void main(){
   vec3 p=position;
   float band=p.y;
   float force=windPressure(place.xz+chartOffset,3.8);
   if(force>0.)p.x+=force*p.y*.125*sin(clock*1.91+place.x);
   vec3 P=place.xyz+p*vec3(spread.x,spread.y,spread.x);
   float light=.5+.5*cos(4.*p.x+.54);
   vec3 c=mix(vec3(.741,.227,.05),vec3(1.36,.981,.37),light);
   if(band< -1.26)c=vec3(.97,.219,.063);
   else if(band>-.82&&band<-.31)c=vec3(1.8,1.436,.586);
   else if(band< -1.)c=vec3(.57,.183,.064);
   tint=airWash(c,P);
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`,`varying vec3 tint;
   void main(){gl_FragColor=vec4(tint,1.);}`);
 {
  const p=[],ix=[];
  const profile=[[.041,0],[.23,-.07],[.26,-.23],[.61,-.31],[.74,-.54],[.78,-.83],[1,-.99],[.94,-1.09],[.166,-1.08],[.22,-1.26],[.09,-1.39],[.16,-2.29],[0,-2.53]];
  for(const [radius,y] of profile)for(let j=0;j<=16;j++){
   const a=TAU*j/16,k=p.length/3;
   p.push(radius*cos(a),y,radius*sin(a));
   if(k>16&&j)ix.push(k,k-1,k-17,k-18,k-17,k-1);
  }
  plant(geometry({position:[p,3]},ix,true),hanging,brass,'chimes');
 }
 // Windblown cherry petals and tiny lights are anchored to flowering trees.
 for(const t of [-20,1,16,24,46]){
  const drift=blossomDrift(T,sky,6901+t,['#ff9785','#fff7cb','#ffccda'],true);
  drift.position.set(bellBend(t)-44,bellLevel(t)+3.93,-392-t);
  drift.scale.setScalar(.7);drift.updateMatrixWorld(true);
  root.add(drift);models.push(drift);mats.push(drift.material);
 }
 // Pairs of swallowtails visit the flower colonies, then trace little
 // figure eights above the current. Beat the wings about the body axis.
 const butterflies=material(`
  attribute vec4 place,spread,dye;
  varying vec3 tint;
  void main(){
   float a=place.w,t=clock*(.77+.28*spread.w)+a;
   float beat=.29+sin(clock*15.+a*23.)*.94;
   vec3 p=position;
   p.y+=abs(p.x)*sin(beat);p.x*=cos(beat);
   float heading=sin(t)*1.53;
   p.xz=mat2(cos(heading),sin(heading),-sin(heading),cos(heading))*p.xz;
   vec3 pt=place.xyz+p*spread.x+vec3(1.34*sin(t),.31*cos(t*2.)+.079*sin(t*6.),.68*sin(t*2.));
   tint=mix(dye.rgb,vec3(1.23,1.04,.621),1.-abs(position.x));
   if(abs(position.x)>.94)tint*=vec3(.46,.34,.33);
   tint=airWash(tint,pt);
   gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
  }`,`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`);
 {
  const p=[],ix=[],pairs=[];
  for(const side of [-1,1]){
   const m=p.length/3;
   for(const [x,z] of [[0,0],[.76,-.71],[1,-.68],[.88,-.29],[.68,-.07],[.72,.16],[.54,.57],[.38,.34],[.09,.23]])
    p.push(x*side,.14*x*x,z);
   for(let k=1;k<8;k++)ix.push(m,m+k,m+k+1);
  }
  for(let i=0;i<72;i++){
   const t=round(r()*14)*6-28+r()*1.6;
   instance(pairs,V(bellBend(t)-44+(r()-.5)*3.1,bellLevel(t)+.52+1.39*r(),-392-t),
    .044+.089*r(),.12,1,i%4===0?'#5ddfff':'#ffa01b');
  }
  plant(geometry({position:[p,3]},ix,true),pairs,butterflies,'swallowtails');
 }
 plant(branches(false),crowns,leafMat,'boughs',166,branches(false,1),0,branches(false,0));
 yield;
 plant(branches(true),drapes,leafMat,'cascades',100);
 // Shadows must include trees behind the pilot. This fixed batch is
 // independent of the view and uploaded once, even as the player turns.
 const shadeBatch=pool(branches(false,0,true),leafShadow,'leaf shadows',crowns.length,3);
 for(const row of crowns)shadeBatch.buf.array.set(row,shadeBatch.count++*12);
 flush(shadeBatch);
 scene.add(root);
 // Join the next scheduled shadow pass. Other forests have already
 // submitted their casters for this frame only if a pass was scheduled.
 return {
  update(pilot){
   grow();
   const t=pilot.s-392;
   const near=ramp(21,9,abs(pilot.x+44-bellBend(t)))*ramp(-46,-28,t)*ramp(73,51,t)*ramp(18,7,pilot.y-bellLevel(t));
   sky.U.understory.value=max(sky.U.understory.value,near*.83);
  },
  dispose(){
   scene.remove(root);
   for(const geo of new Set(models.map(o=>o.geometry)))geo.dispose();
   for(const mat of mats)mat.dispose();
   atlas.dispose();
  }
 };
}
