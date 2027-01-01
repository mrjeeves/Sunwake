// Shared pools keep draw calls independent of the number of plants. The
// storage expands only at a new high-water mark. Never drop a near tree
// because a more distant tile happened to get visited first.
function plantBatch(T,scene,geo,material,name,capacity){
 const mesh=new T.Mesh(geo,material);
 mesh.visible=false;mesh.frustumCulled=false;mesh.name='Garden '+name;
 // Paint the distant canopy first. Opaque cores then fill in behind the
 // finer fading tiers, which keep their normal depth tests and wind.
 mesh.renderOrder=name.startsWith('meadow')?1:name==='bough'||name==='shrubs'||name==='fir'||name==='ivy'?2:
  name==='sprays'||name==='brush'||name==='fans'?3:4;
 scene.add(mesh);
 let buffer;
 function allocate(n){
  const old=buffer;
  capacity=n;
  buffer=new T.InstancedInterleavedBuffer(new Float32Array(n*12),12,1).setUsage(T.DynamicDrawUsage);
  if(old){
   buffer.array.set(old.array);
   geo.dispose();
   delete geo._maxInstanceCount;
  }
  for(const [key,off] of [['root',0],['dimensions',4],['tone',8]]){
   geo.setAttribute(key,new T.InterleavedBufferAttribute(buffer,4,off));
  }
 }
 allocate(capacity);
 return {
  count:0,
  put(x,y,z,angle,w,h,kind,t,r,g,b,k){
   if(this.count===capacity)allocate(2*capacity);
   const a=buffer.array,i=this.count++*12;
   a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=angle;
   a[i+4]=w;a[i+5]=h;a[i+6]=kind;a[i+7]=t;
   a[i+8]=r;a[i+9]=g;a[i+10]=b;a[i+11]=k;
  },
  flush(){
   mesh.visible=this.count>0;geo.instanceCount=this.count;
   if(this.count){buffer.updateRange.offset=0;buffer.updateRange.count=this.count*12;buffer.needsUpdate=true}
   this.count=0;
  }
 };
}
function fieldStudy(T,sky,scene,camera){
 const timber=standingTimber(T);
 const bands=plantBands(matchMedia('(pointer:coarse)').matches);
 const mat=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{...sky.U,leaves:{value:leafPrints(T)}},
  vertexShader:sky.common+crownBlend+leafFade+grassAir+grassWind+`
   attribute vec4 root,dimensions,tone,brush;
   attribute float leafPhase;
   varying vec4 leafUV,base,lobe;
   varying vec4 dryBrush;
   varying float opacity;
   varying vec4 aerial;
   varying vec3 wp;
   uniform vec2 chartOffset;
   uniform vec4 skySun;
   void main(){
    float w=dimensions.x,h=dimensions.y,k=dimensions.z;
    float style=floor(dimensions.w),seed=fract(dimensions.w);
    float a=root.w,ca=cos(a),sa=sin(a);
    vec3 p=position;
    opacity=k==6.&&brush.z!=7.?1.:tone.w;
    if(leafPhase>0.&&opacity<1.)opacity=sprayOpacity(opacity,seed+leafPhase);
    p.z*=.79+.36*seed;
    if((k<=2.||k==7.)&&brush.z!=6.){
     // Follow a different growth habit per spray, even on the same tree.
     float bend=seed-.5;
     p.x+=bend*.37*p.y;
     float rim=dot(p.xz,p.xz);
     float arch=style==9.?-.89:style==8.?-.43:style==5.||style==7.?.49:style==12.?.36:-.16;
     p.y+=bend*.24*p.z+.072*sin(4.5*p.x+a)*brush.w+arch*rim;
     if(style==11.)p.y+=.33*rim;
     if(style==4.||style==10.)p.xz*=1.09;
     p.xz*=1.04+.1*sin(p.y*6.1+a);
    }else if(k==3.){
     // Needles fan upwards on young spruces and bow under snow on older trees.
     p.y+=(seed-.48)*.21*brush.w-.048*smoothstep(.23,.5,tone.b)*brush.w;
     p.x+=(seed-.5)*.24*p.y;
     p.xz*=1.08+.135*sin(p.y*13.+a);
    }
    if(k==6.){
     float lengthBias=.95+.21*sin(6.28*seed+6.*p.x);
     p.y=.5-(.5-p.y)*lengthBias;
     p.x+=.049*sin(7.*seed+5.*p.y);
    }
    p.xz=mat2(ca,sa,-sa,ca)*p.xz;
    bool herb=k==4.||k==5.;
    vec2 turn=vec2(0.);
    if(herb){
     vec3 roof=woodlandLight(root.xz+chartOffset);
     float shelter=smoothstep(.21,.92,roof.r+.14*roof.b);
     if(k==5.){
      // Stable colony density. The moving shadow changes posture, never
      // whether a flower exists. Follow the solar disc, not the moon.
      opacity*=1.-.94*shelter;
      float opening=skySun.w*(1.-.62*roof.g)*(1.-.52*shelter);
      turn=skySun.xz*(.18+.16*seed)*opening;
     }else w*=1.+.27*shelter;
    }
    if(!herb)opacity*=1.-paintedShare(k,max(w,h),distance(root.xyz,cameraPosition));
    float flex=(k==6.?.5-position.y:position.y+.5);
    // Interpolate the radius before normalising. Normalising at the
    // sockets pinned the light to the triangles on each side of a spray.
    vec3 outward=p+vec3(.001,.165,0.);
    if(brush.z<2.){
     outward.y+=.119*(1.-brush.w*brush.w);
     outward.xz*=clamp(h/max(w,.001),.69,1.37);
    }else outward=normalize(outward);
    float vigor=clamp(.62*flex+.38*brush.w,0.,1.);
    if(k==6.)vigor*=.75+1.17*flex;
    if(brush.z>2.5&&brush.z<6.5)vigor=brush.z==6.?p.y:flex;
    // One slow movement for the bough and one for its bright outer leaves.
    vec3 delta=vec3(0.);
    if(!herb&&windFront.w>0.){
     float sway=branchSway(root.xz+chartOffset,clock,gust)*vigor;
     delta.xz=windFront.xy*sway;
     delta.y=.19*sway;
     if(sway>0.&&dot(root.xyz-cameraPosition,root.xyz-cameraPosition)<2500.&&(brush.z<2.5||brush.z>6.5))
      delta.y+=.71*sway*sin(clock*3.83+dot(p.xz,vec2(6.,4.))+a)*brush.w*(1.-smoothstep(22.,50.,length(root.xyz-cameraPosition)));
    }
    // Undeformed crown coordinates keep paint attached as leaves sway.
    vec3 shape=p+delta;
    wp=root.xyz+vec3(w,h,w)*shape;
    if(herb){
     // A flower's petals, leaves and stem share one response. Keep the
     // broad rosettes close to the ground and let fern fans sway more.
     vec3 foot=root.xyz-vec3(0.,k==5.?.42*h:brush.z==3.?.36*h:0.,0.);
     vec3 imprint=grassPrint(foot);
     vec2 wind=meadowBreeze(foot.xz+chartOffset,.7,clock,seed).xy;
     float response=k==5.?.64:brush.z==7.?.22:.48;
     vec2 push=leafWind(wind,response,imprint.z)+imprint.xy*.23;
     float lift=max(0.,wp.y-foot.y);
     if(k==5.){
      // A rooted bend, with the flower head angled towards the sun.
      // Petals and stamens share the stem's frame, even during a Swoop.
      push+=turn*(1.-imprint.z);
      wp.y-=dot(wp.xz-foot.xz,turn)*smoothstep(.06,.61,lift/h);
      outward.xz+=turn*outward.y;
     }
     delta=vec3(push.x,-.41*dot(push,push),push.y)*lift;
     wp+=delta;
    }
    // Share filtered shadow values across the leaves on a single bough.
    // Keep the little dapples attached to the branch as it flexes.
    vec3 ray=wp-cameraPosition;
    float depth=length(ray);
    // Follow the socket instead of chasing sun flecks with each flutter.
    vec3 rest=wp-delta*vec3(w,h,w);
    dryBrush.z=1.-occlusion(rest+vec3(0.,.095,0.));
    // Scattering varies more slowly than leaf pigment. Interpolate the
    // view-dependent wash over the branch, as in the creek renderer.
    float beam=max(0.,dot(ray/max(.001,depth),sunDir));
    float through=beam*beam*beam*beam;
    aerial=valleyAir(depth,wp.y,through*through);
    dryBrush.x=through;
    dryBrush.y=depth;
    dryBrush.w=n((rest.xz+chartOffset+rest.y*vec2(.31,-.42))*1.5);
    float cell=brush.z<1.?style:brush.z;
    vec2 leaf=brush.xy;
    if(seed>.5&&cell!=2.)leaf.x=1.-leaf.x;
    leafUV=vec4(brush.z>=3.?brush.xy:(vec2(mod(cell,4.),3.-floor(cell*.25))+.009+.982*clamp(leaf,0.,1.))*.25,brush.z,k);
    base=vec4(tone.rgb,dimensions.w);
    lobe=vec4(outward,brush.w);
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }
  `,fragmentShader:sky.common+`
   uniform sampler2D leaves;
   varying vec4 aerial;
   varying vec4 leafUV,base,lobe;
   varying vec4 dryBrush;
   varying float opacity;
   varying vec3 wp;
   void main(){
    float alpha=opacity;
    if(alpha<.003)discard;
    if(hidesPilot(wp,gl_FragCoord.xy))discard;
    float k=floor(leafUV.w+.5),part=floor(leafUV.z+.5);
    vec4 stamp=vec4(.62,.12,0.,1.);
    float depth=dryBrush.y;
    if(part<2.5){
     stamp=texture2D(leaves,leafUV.xy);
     float mass=smoothstep(5.,44.,depth);
     float cut=.384-.188*mass,aa=clamp(fwidth(stamp.a)*.55,.045,.29);
     alpha*=smoothstep(cut-aa,cut+aa,stamp.a);
     if(alpha<.003)discard;
     stamp.rgb/=max(.52-.14*mass,stamp.a);
     // As the camera brushes through a branch open the gaps from the
     // shadows outwards. Keep the facing, sunlit tips in the foreground.
     float brushNear=clamp(.55+.17*abs(leafUV.w),.67,1.57);
     if(depth<brushNear&&stamp.r<1.48*(1.-smoothstep(.19,brushNear,depth)))discard;
    }
    vec3 view=(cameraPosition-wp)/max(.001,depth);
    vec3 l=normalize(sunDir+vec3(0.,.176,0.));
    vec3 axis=lobe.xyz;
    if(part<2.){
     // Model the smaller scallops in the print, without another normal
     // map. Both the midrib and the stippled highlights turn with the limb.
     vec2 local=fract(leafUV.xy*4.)-.5;
     vec2 curl=local*vec2(.42,.26);
     vec2 tangent=normalize(vec2(axis.z,-axis.x)+vec2(.0002,0.));
     // Use the painted fold to roll highlights off the midrib. Sample
     // once for both pigment and relief, with the same filtered edge.
     float relief=stamp.g-.43*stamp.r;
     axis.xz+=tangent*(curl.x+.09*(stamp.r-.44)+.26*relief);
     axis.y+=.085-.61*dot(local,local)+.16*(stamp.r-.42)+.14*relief;
    }
    vec3 normal=normalize(axis);
    float light=dot(normal,l);
    float tip=lobe.w;
    float silhouette=1.-abs(dot(view,normal));
    float through=dryBrush.x;
    float visibility=dryBrush.z;
    // Lift the dark side towards indigo skylight, carry warm light through
    // thin margins. Shared crown normals stop the individual fans flashing.
    float dapple=dryBrush.w;
    float style=floor(base.w+.00001),seed=fract(base.w);
    float value=.214*normal.y+.181*light+.62*stamp.r+.31*dapple+.093*tip+.11*seed-.104;
    float wash=smoothstep(.156,.77,value);
    float sun=smoothstep(.44,.97,value)*(.31+.69*visibility);
    vec3 dye=base.rgb;
    vec3 dark=dye*vec3(.19,.32,.49)+vec3(.025,.066,.136);
    vec3 middle=dye*vec3(.77,.94,.82)+vec3(.029,.07,.046);
    vec3 bright=dye*vec3(.99,1.09,.84)+vec3(.121,.121,.028);
    vec3 col=mix(dark,middle,.18+.62*wash+.2*stamp.r);
    col=mix(col,bright,.72*sun);
    col*=.84+.25*stamp.r;
    // Cool occluded beds against sun-warmed, translucent leaf edges.
    float dab=stamp.r;
    float pool=smoothstep(.21,.82,.38*value+.42*dab+.2*dapple);
    vec3 cool=vec3(.018,.054,.117)+dye*vec3(.127,.258,.28);
    vec3 hot=dye*vec3(1.17,1.14,.83)+vec3(.134,.111,.027);
    vec3 layer=mix(cool,dye,pool)*(.79+.39*dab);
    col=mix(col,mix(layer,hot,.79*pool*sun),.71);
    float silver=stamp.g*.79+.36*smoothstep(.79,.95,stamp.r);
    col+=vec3(.158,.138,.046)*silver*(.29+.71*visibility);
    if(part<2.5){
     float turn=smoothstep(.16,.85,.59*dapple+.24*seed+.17*tip);
     col*=mix(vec3(.73,.954,1.11),vec3(1.12,1.04,.91),turn);
     // Thin margins transmit sun. Keep a blue-green bounce under
     // overlapping leaves and retain the crown's cast shadow.
     col+=vec3(.135,.101,.032)*stamp.g*visibility*(.38+through+.47*silhouette);
     col+=vec3(.012,.042,.047)*(1.-sun)*tip*(1.-stamp.g);
    }
    if(k==7.||k==6.||style==13.||style==15.||style==3.){
     vec3 petals=mix(vec3(.753,.268,.421),vec3(1.,.88,.813),.62*wash+.38*sun);
     if(style==13.)petals=mix(vec3(.77,.69,.44),vec3(1.,.994,.82),wash);
     if(style==15.)petals=mix(vec3(.43,.34,.86),vec3(.66,.92,1.),wash);
     float coverage=stamp.b*(.97+.76*smoothstep(16.,64.,depth));
     col=mix(col,petals,min(1.,coverage));
    }
    if((k==3.||k==2.)&&base.b>.41){
     vec3 snow=mix(vec3(.25,.43,.68),vec3(.98,.982,1.),.6*wash+.4*sun);
     col=mix(col,snow,smoothstep(.31,.72,stamp.b*.72+.19*tip+.22*normal.y));
    }
    if(part>=2.5){
     if(part<3.5){
      vec3 bloom=mix(vec3(1.,.41,.29),vec3(1.,.89,.71),smoothstep(.23,.35,seed));
      if(base.b>.49)bloom=mix(vec3(.68,.4,1.),vec3(.95,.88,1.),seed);
      if(base.w>10.)bloom=base.rgb;
      // A petal's local coordinates survive both mesh levels. Round
      // the tip and split the lip in the paint, then fade the fine
      // striations before they are narrower than a screen pixel.
      float u=leafUV.x,v=leafUV.y;
      float lip=.065*(1.-smoothstep(.0,.118,abs(v+.026)))*smoothstep(.8,.97,u);
      vec2 q=vec2((u-.48+lip)*1.85,v*(3.03-.74*u));
      float rim=dot(q,q);
      if(rim>1.)discard;
      float throat=smoothstep(.12,.56,u);
      float ribs=v*31./(.42+u);
      float vein=cos(ribs+sin(u*5.3))*(1.-smoothstep(.6,3.3,fwidth(ribs)));
      vec3 silk=mix(bloom*vec3(.69,.34,.61),bloom,throat);
      silk=mix(silk,vec3(1.,.93,.84),.33*u+.22*smoothstep(.67,.98,rim));
      silk*=.89+.19*u+.14*v+.072*vein*throat;
      col=mix(vec3(.99,.596,.058),silk,smoothstep(.16,.29,u));
     }else if(part<4.5)col=mix(vec3(1.,.875,.274),vec3(.87,.372,.044),4.9*leafUV.x);
     else if(part<5.5)col=mix(vec3(.089,.233,.163),vec3(.6,.74,.224),wash);
     else if(part<6.5)col=mix(vec3(.049,.174,.146),base.rgb*vec3(.99,1.11,.79)+vec3(.12,.12,.04),tip*tip);
     else if(part>7.5){
      vec3 bark=mix(vec3(.147,.102,.148),vec3(.42,.31,.172),.47+.27*light+.19*tip);
      col=mix(bark,middle,.16+.58*tip);
     }
     else{
      float vein=1.-smoothstep(.018,.082+fwidth(leafUV.x),abs(leafUV.x));
      if(k!=5.){
       // Curve the cut edge inside the folded mesh. A cool half-leaf,
       // soft side veins and a narrow broken highlight follow its bend.
       float t=leafUV.y,u=leafUV.x+(.43*seed-.17)*(t-.38)*t;
       float contour=(k==4.?2.31:2.76)*t*(1.-t)*(1.21-.43*t);
       float rim=abs(u)-contour;
       if(rim>0.)discard;
       vec3 shade=base.rgb*vec3(.19,.45,.64)+vec3(.026,.065,.105);
       vec3 young=base.rgb*vec3(.93,1.08,.79)+vec3(.129,.172,.065);
       vec3 surface=mix(shade,young,.14+.51*tip+.24*wash+.085*light);
       col=mix(surface,col,k==4.?.0:.37);
       float lines=t*34.-abs(u)*(9.8-4.*t)-2.6*t*t;
       float dp=fwidth(lines);
       float detail=1.-smoothstep(.42,3.,dp);
       vec2 grainUV=vec2(u*13.+seed*89.,lines*.53+seed*43.);
       float grainWash=texture2D(grain,grainUV/256.).g-.5;
       float veinLight=smoothstep(.4,1.,cos(lines+.63*grainWash))*detail;
       col*=.78+.24*smoothstep(-.09,.08,u)+.21*grainWash;
       col+=vec3(.092,.119,.048)*veinLight*(.35+.65*tip);
       col+=vec3(.166,.15,.052)*smoothstep(-.09,0.,rim)*t*(.3+.7*sun);
      }else{
       float seam=leafUV.y*22.-5.*abs(leafUV.x);
       col=mix(vec3(.051,.212,.167),vec3(.52,.776,.186),.38*wash+.52*tip);
       col+=vec3(.033,.065,.017)*cos(seam)*(1.-smoothstep(.41,2.9,fwidth(seam)));
      }
      col*=.95+.13*leafUV.x;
      col+=vec3(.18,.16,.035)*vein*(1.-leafUV.y);
     }
    }
    col*=mix(vec3(.51,.65,.81),vec3(1.),visibility);
    if(k==5.&&part>=2.5&&part<4.5){
     // A pale throat catches skylight even deep under the canopy.
     col+=vec3(.068,.044,.025)+base.rgb*(.095+.111*tip);
    }
    col+=vec3(.047,.08,.135)*(1.-visibility)*(.41+.59*tip);
    float margin=stamp.g*(.31+.76*through)*(.18+.82*visibility);
    col+=vec3(.295,.239,.063)*margin;
    float spray=smoothstep(.48,.89,stamp.r)*smoothstep(-.37,.77,normal.y);
    col+=spray*vec3(.077,.051,.023)*(.52+.68*visibility);
    col+=vec3(.19,.097,.047)*through*smoothstep(.35,.81,stamp.r)*(.45+.55*tip);
    col+=vec3(.42,.24,.094)*through*(.09+.69*tip*silhouette+.48*stamp.g)*(.4+.6*visibility);
    // Preserve the separate washes on the sunward side of a golden tree.
    col*=.89+.13*stamp.r;
    col*=1.-.16*smoothstep(.57,.97,base.g)*smoothstep(.39,.78,base.r);
    col-=.71*max(vec3(0.),col-(part==3.?.945:.835));
    col=col*mix(vec3(1.),vec3(.39,.53,.79),night)*aerial.w+aerial.rgb;
    gl_FragColor=vec4(col,alpha);
   }
  `});
 softenGrass(T,mat);

 // The painted backdrop and the fading overlays must never write a
 // solid depth silhouette when only a trace of the paint is visible.
 const detail=new T.ShaderMaterial({side:mat.side,uniforms:mat.uniforms,
  vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader,depthWrite:false});
 softenGrass(T,detail);
 const names=['bough','tips','fir','needles','ivy','fern','flowers','bracken','shrubs','shoots','sorrel','florets','sprays','brush','fans'];
 const batches=[4096,1024,3072,384,4096,4096,512,192,4096,512,384,2048,2048,512,512].map((n,i)=>plantBatch(T,scene,branchForm(T,i),i===1||i===3||i===9||i>=12?detail:mat,names[i],n));
 const grass=meadowBlades(T,sky,scene,batches);
 const ridges=sky.ridges=ridgeForest(T,sky,scene);
 const motes=forestMotes(T,sky,scene);
 // The sun is orthographic. Project each ellipsoid onto its two light
 // axes, then cut the existing painted leaf outline into that footprint.
 // One quad per cluster, including occluders outside the player's view.
 const penumbra=new T.ShaderMaterial({
  colorWrite:false,uniforms:{...sky.U,shadeInk:sky.foliage.uniforms.sprigs},
  vertexShader:`
   attribute vec3 centre,halfExtent;
   varying vec2 q,maskUV;
   varying vec3 world;
   void main(){
    vec4 hub=modelViewMatrix*vec4(centre,1.);
    vec3 size=halfExtent;
    vec3 dx=vec3(modelViewMatrix[0].x,modelViewMatrix[1].x,modelViewMatrix[2].x);
    vec3 dy=vec3(modelViewMatrix[0].y,modelViewMatrix[1].y,modelViewMatrix[2].y);
    vec2 delta=position.xy*vec2(length(dx*size),length(dy*size))*1.22;
    world=centre+dx*delta.x+dy*delta.y;
    q=delta+vec2(centre.y);
    maskUV=(uv*.956+vec2(.022,1.022))*vec2(.25,.5);
    gl_Position=projectionMatrix*(hub+vec4(delta,0.,0.));
   }`,fragmentShader:`
   uniform sampler2D grain,shadeInk;
   uniform vec3 sunDir,openingsWorld[5];
   uniform float clearing;
   varying vec3 world;
   varying vec2 q,maskUV;
   void main(){
    // A small positive mip bias stops sub-texel slivers stamping a
    // hard pinprick into the depth page whenever the sun moves.
    float leaves=texture2D(shadeInk,maskUV,.64).a;
    if(leaves<.31)discard;
    float group=texture2D(grain,q*.024).g;
    float light=texture2D(grain,q*.063).r;
    float gap=0.;
    if(clearing>.0){
     for(int i=0;i<5;i++){
      vec3 v=world-openingsWorld[i];
      float t=dot(v,sunDir);
      if(t>.0&&t<31.)gap=max(gap,1.-smoothstep(.36,1.53,length(v-t*sunDir)));
     }
    }
    if(.68*group+.32*light<.412+.59*clearing*gap)discard;
    gl_FragColor=vec4(1.);
   }`});
 // No 4x4 matrices per shadow. Six floats describe the projected crown.
 const cap=16384,umbra=new T.InstancedBufferGeometry();
 const silhouettes=new T.InstancedInterleavedBuffer(new Float32Array(6*cap),6).setUsage(T.DynamicDrawUsage);
 umbra.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));
 umbra.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));
 umbra.setAttribute('centre',new T.InterleavedBufferAttribute(silhouettes,3,0));
 umbra.setAttribute('halfExtent',new T.InterleavedBufferAttribute(silhouettes,3,3));
 umbra.setIndex([0,1,2,2,1,3]);
 const shadow=new T.Mesh(umbra,penumbra);
 shadow.name='Crown shadows';shadow.layers.set(3);shadow.frustumCulled=false;
 scene.add(shadow);
 const focus=new T.Vector3(),inverse=new T.Matrix4(),tmp=new T.Vector3(),frustum=new T.Frustum(),sphere=new T.Sphere();
 const eye=new T.Vector3(),projection=new T.Matrix4();
 const kinds=[0,0,0,2,5,6,4,0];
 let shelter=0;
 // Towns can be scaled, spun or rebased. Store the survey in the
 // geometry's own frame so none of those operations can stale it.
 function survey(geo){
  const P=geo.attributes.position.array,D=geo.attributes.sizeType.array;
  const bins=new Map(),groups=[];
  for(let i=0;i<geo.instanceCount;i++){
   const x=P[i*3],z=P[i*3+2],key=floor(x/14)*65536+floor(z/14);
   let bin=bins.get(key);
   if(!bin){bin={indices:[],box:new T.Box3(),reach:0,margin:0};bins.set(key,bin)}
   const span=max(D[i*4],D[i*4+1]);
   bin.indices.push(i);bin.box.expandByPoint(tmp.fromArray(P,i*3));
   bin.reach=max(bin.reach,crownRange(D[i*4+2],span));
   bin.margin=max(bin.margin,span);
  }
  const sorted=new Uint32Array(geo.instanceCount);
  let start=0;
  for(const bin of bins.values()){
   const bounds=bin.box.getBoundingSphere(new T.Sphere());
   sorted.set(bin.indices,start);
   const end=start+bin.indices.length;
   groups.push({start,end,bounds,reach:bin.reach,margin:bin.margin});
   start=end;
  }
  geo.plantRoots=sorted;
  return groups;
 }
 function collect(m){
  const geo=m.geometry;
  if(geo?.stems||m.stems)timber.add(m,geo?.stems||m.stems);
  if(geo?.ridge){ridges.gather(m,eye,frustum);return}
  if(geo?.sprouts)grass.gather(m,eye,frustum);
  if(!m.material?.userData.foliage||!geo?.instanceCount)return;
  const presence=m.userData.canopyWeight??1;
  const transform=m.matrixWorld,box=geo.boundingSphere;
  const scale=transform.getMaxScaleOnAxis();
  // The streamed landscape uses translation only. Keep the general
  // transform for villages, floating islands and rotated buildings.
  const mtx=transform.elements;
  const plain=scale===1&&mtx[0]===1&&mtx[5]===1&&mtx[10]===1;
  if(plain)focus.set(eye.x-mtx[12],eye.y-mtx[13],eye.z-mtx[14]);
  else focus.copy(eye).applyMatrix4(inverse.copy(transform).invert());
  // The forest already stamps a distant canopy wash onto the ground.
  // Gather the separate village and landmark crowns for the wide page,
  // including trees behind the eye that can still shade the street.
  const shadeRange=sky.refreshWide&&!geo.streamedPlot?184:sky.refreshShadows?68:16;
  if(focus.distanceToSquared(box.center)>(max(149+canopyOverlap,shadeRange)/scale+box.radius)**2)return;
  const {position,sizeType,color}=geo.attributes,P=position.array,D=sizeType.array,C=color.array;
  const groups=geo.groves??=survey(geo),roots=geo.plantRoots;
  const fine=bands.fine*fineReach(sky);
  for(const group of groups){
   const bounds=group.bounds,radius=bounds.radius*scale;
   const d2=focus.distanceToSquared(bounds.center)*scale*scale;
   const shadows=d2<(radius+shadeRange)**2;
   const reach=scale===1?group.reach:148+canopyOverlap;
   if(!shadows&&d2>(radius+reach)**2)continue;
   sphere.copy(bounds).applyMatrix4(transform);sphere.radius+=group.margin*scale*1.22+.8;
   const seen=d2<=(radius+reach)**2&&frustum.intersectsSphere(sphere);
   if(!seen&&!shadows)continue;
   for(let l=group.start;l<group.end;l++){
    const i=roots[l],k=i*3,j=i*4;
    const cell=D[j+2],height=D[j+1]*scale,width=D[j]*scale,span=max(width,height);
    const distance2=focus.distanceToSquared(tmp.fromArray(P,k))*scale*scale;
    const herb=cell===4||cell===5;
    if(herb&&(!seen||plain&&((focus.x-tmp.x)**2+(focus.z-tmp.z)**2)>(bands.body*grassReach)**2))continue;
    const batch=kinds[cell],reach=crownRange(cell,span);
    if((!seen||distance2>reach*reach)&&distance2>shadeRange*shadeRange)continue;
    if(plain){tmp.x+=mtx[12];tmp.y+=mtx[13];tmp.z+=mtx[14]}
    else tmp.applyMatrix4(transform);
    if(batch<4&&span>.7&&distance2<shadeRange*shadeRange){
     const fir=batch===2;
     if(distance2<256)shelter+=ramp(256,0,distance2)*ramp(-1,2,tmp.y-eye.y)*min(1,span*.43);
     if((sky.refreshShadows||sky.refreshWide&&!geo.streamedPlot)&&umbra.instanceCount<cap){
      const a=silhouettes.array,k=umbra.instanceCount++*6;
      a[k]=tmp.x;a[k+1]=tmp.y-(fir?.079*height:0);a[k+2]=tmp.z;
      a[k+3]=width*(fir?.241:.339);a[k+4]=height*(fir?.36:.272);a[k+5]=width*(fir?.233:.301);
     }
    }
    if(!seen||distance2>reach*reach)continue;
    // Keep tilted sprays, drapes and their wind travel inside the cull bounds.
    sphere.center.copy(tmp);sphere.radius=herb?span*.83:span*1.22+.8;
    if(!frustum.intersectsSphere(sphere))continue;
    const shrub=D[j+3]<0&&batch===0,a=D[j+3]<0?-D[j+3]-1:D[j+3];
    const seed=geo.leafStyles[i]+.001+.998*((a*3.721)%1);
    // Use the same outward angle as the distant drape, including
    // rotations applied to the island, span or building after planting.
    let angle=a;
    if(cell===6){
     angle=-TAU*(a-floor(a))-(plain?0:atan2(mtx[8],mtx[10]));
    }
    // Give the leaves and needles a longer approach. Ground plants
    // and trailing ivy still follow the meadow.
    const outer=batch===0||batch===2?detailReach(shrub,span):grassReach;
    const rank=seed%1,socket=herb?height*(cell===5?.42:.36):0;
    const dy=eye.y-tmp.y+socket;
    const horizontal=(eye.x-tmp.x)**2+(eye.z-tmp.z)**2;
    const ground2=meadowRange2(horizontal,dy),root2=horizontal+dy*dy;
    const body=plantFade(max(ground2,root2*plantBodyFloor**2),bands.body,rank,outer);
    if(herb){
     if(!body)continue;
     batches[batch].put(tmp.x,tmp.y,tmp.z,angle,width,height,cell,seed,C[k],C[k+1],C[k+2],body);
     continue;
    }
    const tips=body&&plantFade(max(ground2,root2*plantFineFloor**2),cell===6?fine:bands.fine,rank,outer);
    batches[shrub?8:batch].put(tmp.x,tmp.y,tmp.z,angle,width,height,cell,seed,C[k],C[k+1],C[k+2],cell===6?tips:presence);
    if(batch===0||batch===2){
     const support=crownSupport(body,distance2,span,rank,shrub);
     if(support)batches[shrub?13:batch===2?14:12].put(tmp.x,tmp.y,tmp.z,angle,width,height,cell,seed,C[k],C[k+1],C[k+2],presence*support);
     if(tips)batches[shrub?9:batch+1].put(tmp.x,tmp.y,tmp.z,batch===2?a+2.51:angle,width,height,cell,seed,C[k],C[k+1],C[k+2],presence*tips);
    }
   }
  }
 }
 return ()=>{
  umbra.instanceCount=0;shelter=0;
  timber.begin(g.bay?region.id:null);
  if(sky.U.bay.value>.5){
   eye.setFromMatrixPosition(camera.matrixWorld);
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   scene.traverseVisible(collect);
  }
  timber.finish();
  sky.U.understory.value=ramp(.7,19,shelter);
  motes.visible=!quiet&&sky.U.understory.value>.012;
  shadow.visible=umbra.instanceCount>0;
  if(shadow.visible){
   silhouettes.updateRange.offset=0;silhouettes.updateRange.count=umbra.instanceCount*6;
   silhouettes.needsUpdate=true;
  }
  for(const b of batches)b.flush();
  ridges.flush();
  grass.flush();
 };
}

// A patch of falling blossom and rising lantern light. Nine shared vertices
// let the petal cup in two directions and roll edge-on as the player passes.
function blossomDrift(T,sky,seed,inks,garden=false){
 const count=garden?138:480,r=random(seed),geo=new T.InstancedBufferGeometry();
 const p=[],ix=[];
 for(let y=0;y<3;y++)for(let x=0;x<3;x++){
  const i=y*3+x;
  p.push(x-1,y-1,0);
  if(x<2&&y<2)ix.push(i,i+1,i+4,i,i+4,i+3);
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setIndex(ix);geo.instanceCount=count;
 const origin=new T.InstancedBufferAttribute(new Float32Array(4*count),4);
 const pigment=new T.InstancedBufferAttribute(new Float32Array(4*count),4);
 const palette=inks.map(c=>new T.Color(c));
 for(let i=0;i<count;i++){
  const a=r()*TAU,R=1.2+(garden?8.6:21.8)*r();
  const lamp=i%4===0,c=palette[i%3];
  origin.setXYZW(i,R*sin(a),r(),R*cos(a),(.071+.16*r())*(garden?.77:1));
  pigment.setXYZW(i,c.r,c.g,c.b,(lamp?-1:1)*(.01+6.26*r()));
 }
 geo.setAttribute('birth',origin);geo.setAttribute('pigment',pigment);
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,garden?0:17,0),garden?16:35);
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{clock:sky.U.clock,night:sky.U.night,band:{value:new T.Vector2(garden?-6:1,garden?12:32)}},
  vertexShader:`
   uniform float clock,night;
   uniform vec2 band;
   attribute vec4 birth,pigment;
   varying vec2 petal;
   varying vec4 wash;
   varying float gleam;
   void main(){
    petal=position.xy;
    bool lantern=pigment.w<0.;
    float phase=abs(pigment.w),rate=.75+.36*sin(phase*7.);
    float beat=clock*rate+phase;
    float life=fract(birth.y+clock*rate*(lantern?.42:.85)/band.y);
    float h=lantern?life:1.-life;
    float fade=smoothstep(0.,.085,min(h,1.-h));
    vec3 p=vec3(birth.x,band.x+band.y*h,birth.z);
    // A shared breeze bends the stream, with individual eddies and slip.
    p.x+=1.74*sin(clock*.36+p.z*.19)+.73*cos(beat);
    p.z+=.97*sin(beat*.81+phase);
    p.y+=.22*sin(beat*2.4)+.29*cos(phase*3.+clock*.65);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    float d=length(eye.xyz);
    float reach=band.y>20.?69.:27.;
    fade*=smoothstep(.48,2.7,d)*(1.-smoothstep(.64*reach,reach,d));
    if(lantern){
     // Only the light's soft halo faces the lens.
     gleam=.58+.42*sin(beat*2.7);
     eye.xy+=petal*birth.w*(1.49+.62*gleam);
     wash=vec4(1.,.69+.16*gleam,.29,fade*(.41+.43*gleam+.15*night));
    }else{
     float spin=phase*3.+beat*.82+.62*sin(beat*1.35);
     float tip=.58*sin(beat*2.03)+.29;
     float roll=beat*1.84+phase;
     vec3 side=vec3(cos(spin),0.,sin(spin));
     vec3 axis=vec3(-side.z*cos(tip),sin(tip),side.x*cos(tip));
     vec3 tangent=side*cos(roll)+cross(axis,side)*sin(roll);
     vec3 normal=cross(tangent,axis);
     vec3 fold=.76*petal.x*tangent+petal.y*axis+
               normal*(.23*abs(petal.x)+.13*abs(petal.y)+.12*petal.x*petal.y);
     eye.xyz+=mat3(modelViewMatrix)*fold*birth.w;
     gleam=-1.;
     float sun=.5+.5*dot(normal,vec3(.42,.81,.4));
     wash=vec4(pigment.rgb*(.84+.23*sun)+vec3(.07,.038,.01)*night,.92*fade);
    }
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying vec2 petal;
   varying vec4 wash;
   varying float gleam;
   void main(){
    vec2 q=petal;
    if(gleam>=0.){
     float d=dot(q,q);
     float core=exp(-57.*d);
     float halo=exp(-6.*d)*(1.-smoothstep(.56,.95,d));
     gl_FragColor=vec4(mix(wash.rgb,vec3(1.,1.,.88),sqrt(core)),
        wash.a*min(1.,core*1.29+halo*(.29+.24*gleam)));
    }else{
     // Taper the base, split the lip, and let the crease catch the light.
     float x=q.x+.095*(q.y*q.y-.35),v=q.y+.036;
     float lip=max(0.,1.-5.4*abs(x))*smoothstep(.52,.84,v);
     float dist=length(vec2(x/(.73+.22*v),v+.175*lip))-.875;
     float aa=clamp(.53*fwidth(dist),.009,.32);
     float mask=(1.-smoothstep(-aa,aa,dist))*(1.-smoothstep(.91,1.,max(abs(q.x),abs(q.y))));
     float vein=(1.-smoothstep(.01,.032+aa,abs(x)))*(1.-smoothstep(-.66,.57,v));
     vec3 tint=wash.rgb*(.91+.14*v+.06*x)-vec3(.023,.128,.092)*vein;
     float edge=smoothstep(-.22,-.035,dist);
     gl_FragColor=vec4(mix(tint,vec3(1.,.963,.886),.17+.29*edge+.14*v),mask*wash.a);
    }
   }`
 });
 const mesh=new T.Mesh(geo,material);
 mesh.name='Windblown blossom';
 return mesh;
}

// Windowed world-space pollen, drawn in one call. It catches the same
// filtered light as leaves overhead and dims in their shadow.
function forestMotes(T,sky,scene){
 const a=new Float32Array(3*940),r=random(3876);
 for(let i=0;i<a.length;i++)a[i]=r();
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(a,3));
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:sky.U,
  vertexShader:sky.common+`
   uniform float understory;
   uniform vec2 chartOffset;
   varying float amount;
   void main(){
    vec3 span=vec3(22.,13.,22.);
    vec3 p=span*position-vec3(chartOffset.x,0.,chartOffset.y);
    float seed=position.z*987.,rate=.28+.57*position.x;
    p+=vec3(.274*clock+.67*cos(clock*rate+seed),.33*sin(.7*clock+seed)-clock*rate*.125,sin(clock*.431+seed)*.63);
    vec3 q=mod(p-cameraPosition+span*.5,span)-span*.5;
    vec3 w=cameraPosition+q;
    vec4 v=viewMatrix*vec4(w,1.);
    float lit=1.-occlusion(w);
    amount=understory*(.66+.34*sin(seed+clock*1.71))*(.14+.84*lit);
    amount*=smoothstep(.28,1.,w.y)*(1.-smoothstep(.276,.496,length(q/span)));
    float size=(.48+.63*position.y)*21./max(1.,-v.z);
    amount*=smoothstep(.6,2.,-v.z)*(.7+.3*night);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(size,2.,12.);
   }`,
  fragmentShader:`
   varying float amount;
   void main(){
    vec2 c=gl_PointCoord-.5;
    float d=dot(c,c);
    gl_FragColor=vec4(1.,.813,.453,amount*(.49*exp(-21.*d)+.95*exp(-96.*d)));
   }`});
 const cloud=new T.Points(g,material);
 cloud.frustumCulled=false;cloud.visible=false;scene.add(cloud);return cloud;
}
