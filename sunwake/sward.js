// Local leaf, two flower colours and plant height. Match each valley's
// trees rather than washing the whole world in the same spring green.
const meadowInks=[
 ['#82ca36','#ff9370','#ffefa1',1], ['#abb338','#ffc459','#cf97ff',.94],
 ['#548b8e','#b4e6ff','#fff9ea',.61], ['#64ce7d','#fbafef','#a2eeff',1.24],
 ['#87994d','#ff6543','#ffcf55',.55], ['#7097b4','#85eeff','#ffa6ec',1.14],
 ['#98b63c','#ffbd26','#ff7754',1], ['#8685bd','#d5bcff','#fff6ed',.89],
 ['#48ad7e','#76c4ff','#fff0c1',1.19], ['#76b583','#ffde65','#99c4ff',.81]
];
// The same folded surface supports every blade, from the beach to the ridge.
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
  return horizontal*(1.+.62*t/(144.+t))+dy*dy*(1.-.972*overhead);
 }
`;
function meadowRange2(horizontal,dy){
 const y=max(0,dy),t=y*y,overhead=t/(12+t);
 return horizontal*(1+.62*t/(144+t))+dy*dy*(1-.972*overhead);
}
// A rolling, world-aligned patch of pressed grass. One texel represents
// a quarter chart unit. Sliding the window only clears the strips that
// left it. The same 64 KiB supports a dot, a spiral or a whole drawing.
const wakeSize=128,wakeDensity=4,wakeSpan=wakeSize/wakeDensity;
function grassTrail(T,U,ground=localGround){
 const ink=new Uint8Array(wakeSize*wakeSize*4);
 const map=new T.DataTexture(ink,wakeSize,wakeSize,T.RGBAFormat);
 map.minFilter=map.magFilter=T.LinearFilter;
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.needsUpdate=true;
 const centre=new T.Vector3(),last=new T.Vector3();
 U.grassWake={value:map};U.wakeCentre={value:centre};
 const mask=wakeSize-1,half=wakeSize/2;
 let chart,cx=0,cz=0,clock=-1,pressure=0;
 function slide(x,z,above){
  const X=floor(x*wakeDensity),Z=floor(z*wakeDensity);
  if(!centre.z)ink.fill(0);
  else{
   for(let i=min(cx,X);i<max(cx,X);i++){
    const col=((i+half)&mask)*4;
    for(let k=col;k<ink.length;k+=4*wakeSize)ink[k]=ink[k+1]=ink[k+2]=ink[k+3]=0;
   }
   for(let i=min(cz,Z);i<max(cz,Z);i++){
    const row=((i+half)&mask)*wakeSize*4;
    ink.fill(0,row,row+wakeSize*4);
   }
  }
  const moved=cx!==X||cz!==Z;
  cx=X;cz=Z;
  centre.set(x,z,ramp(14,10,abs(above)));
  return moved;
 }
 // Rasterise the swept segment, not a string of frame samples. Retain
 // the strongest bend at crossings so the stroke has clean edges.
 function press(a,b,start,end){
  const dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz;
  const inv=len2>1e-7?1/sqrt(len2):0;
  const left=floor((min(a.x,b.x)-1.05)*wakeDensity),right=floor((max(a.x,b.x)+1.05)*wakeDensity);
  const top=floor((min(a.z,b.z)-1.05)*wakeDensity),bottom=floor((max(a.z,b.z)+1.05)*wakeDensity);
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   const x=(i+.5)/wakeDensity-a.x,z=(j+.5)/wakeDensity-a.z;
   const t=inv?clamp((x*dx+z*dz)*inv*inv,0,1):1;
   let u=x-dx*t,v=z-dz*t;
   const strength=round(255*mix(start,end,t)*ramp(1.09,.012,u*u+v*v));
   const k=((j&mask)*wakeSize+(i&mask))*4;
   if(!strength||ink[k+3]>strength)continue;
   // A little drag along the stroke keeps its centre pressed too.
   u+=.16*dx*inv;v+=inv?.16*dz*inv:.12;
   const bend=.5/sqrt(.003+u*u+v*v);
   ink[k]=round(strength*(.5+u*bend));
   ink[k+1]=round(strength*(.5+v*bend));
   ink[k+2]=round(strength*clamp(mix(a.y,b.y,t)/64,0,1));
   ink[k+3]=strength;
  }
 }
 return (at,now,id,drawing=true)=>{
  if(chart!==id||now<clock){
   centre.z=0;pressure=0;chart=id;
  }
  // During a cutaway the visible paper can be in camera coordinates.
  if(id==null||!drawing){pressure=0;return}
  const jump=last.distanceToSquared(at),dt=now-clock;
  if(jump>=wakeSpan*wakeSpan){centre.z=0;pressure=0}
  if(pressure&&jump<.0004)return;
  const above=at.y-ground(id,at.x,-at.z);
  // A higher, lighter pass must never erase a low stroke underneath.
  const weight=ramp(1.2,.48,abs(above));
  if(abs(above)>=14)centre.z=0;
  if(centre.z||weight){
   const moved=slide(at.x,at.z,above);
   if(weight){
    const linked=pressure&&dt<=.25&&jump<(.45+24*dt)**2;
    press(linked?last:at,at,linked?pressure:weight,weight);
   }
   if(weight||moved)map.needsUpdate=true;
  }
  pressure=weight;last.copy(at);clock=now;
 };
}
const grassAir=`
 uniform sampler2D grassWake;
 uniform vec3 wakeCentre;
 vec3 grassPrint(vec3 root){
  vec2 delta=abs(root.xz-wakeCentre.xy);
  float edge=max(delta.x,delta.y);
  const float boundary=${(wakeSpan/2-.5).toFixed(1)};
  if(wakeCentre.z<=0.||edge>=boundary)return vec3(0.);
  vec4 trail=texture2D(grassWake,root.xz/${wakeSpan.toFixed(1)});
  if(trail.a<.035)return vec3(0.);
  // All three channels were premultiplied by pressure, including height.
  // Filtering at an edge mustn't pull a hillside trail down to sea level.
  float gap=root.y-64.*trail.b/trail.a;
  float contact=1.-smoothstep(.18,1.42,gap*gap);
  return vec3((2.*trail.rg-trail.a)*3.42,trail.a)*contact*wakeCentre.z*(1.-smoothstep(boundary-2.5,boundary,edge));
 }
 // The two halves of a parted row lean in opposite directions. The
 // hollow between them stays shaded even where those vectors cancel.
 vec3 brushed(vec3 colour,float pressure){
  return colour*mix(vec3(1.),vec3(.36,.56,.61),smoothstep(.18,.97,pressure));
 }
`;
// The long wave follows the one painted on the distant pasture. Only
// the short ripple varies between neighbouring shoots. Sample at the
// root so the two edges and tip of a leaf all see the same wind.
const grassWind=`
 uniform vec2 meadowWind;
 vec3 meadowBreeze(vec2 p,float field,float seconds,float seed){
  float wave=sin(dot(p,vec2(.58,.41))+2.8*field-seconds*1.88);
  float ripple=sin(dot(p,vec2(.73,1.11))-seconds*3.09+1.18*seed);
  vec2 wind=vec2(meadowWind.x,0.)+meadowWind.y*vec2(.19*wave+.065*ripple,.135*wave-.048*ripple);
  return vec3(wind,wave);
 }
 // The shortest turf is sheltered. Slender seed heads catch the most
 // wind, while wide, coarse stems resist it. Never use faded width.
 float stemFlex(float growth,float head,float coarse,float seed){
  float reach=.31+.76*smoothstep(.09,.87,growth)+.49*head;
  return reach*(1.-.52*coarse)*(.86+.28*seed);
 }
 vec2 leafWind(vec2 wind,float flex,float pressure){
  return wind*flex*(1.-.87*pressure);
 }
`;
// Two unit tangents turn around a fixed root. Neither segment changes
// length with the wind. x/y are the ground plane and z is lift.
const grassBend=grassAir+grassWind+`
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
// Best candidate sampling, once at startup. Wrap the edges because the
// shader translates the pattern by a different seed in every patch.
function meadowRoots(r){
 const roots=[];
 return ()=>{
  let X,Z,best=-1;
  for(let j=0;j<12;j++){
   const x=r(),z=r();
   let nearest=1;
   for(let i=0;i<roots.length;i+=2){
    const dx=.5-abs(.5-abs(x-roots[i])),dz=.5-abs(.5-abs(z-roots[i+1]));
    nearest=min(nearest,dx*dx+dz*dz);
    if(nearest<=best)break;
   }
   if(nearest>best){best=nearest;X=x;Z=z}
  }
  roots.push(X,Z);
  return [X,Z];
 };
}
function meadowBlades(T,sky,scene,batches){
 const {7:bracken,8:shrubs,9:shoots,10:sorrel,11:flowers,13:sprays}=batches;
 const bankInks=underwood.map(([low,high])=>[new T.Color(low),new T.Color(high)]);
 const gardens=meadowInks.map(([leaf,a,b,h])=>[new T.Color(leaf),new T.Color(a),new T.Color(b),h]);
 const lanes=sky.terrain.uniforms.lanes;
 const mobile=matchMedia('(pointer:coarse)').matches;
 // Each row contributes unique roots. Keep the dense stands at full
 // width for twice as long, then feather the outer third by root rank.
 // [maximum reach, leaves per 2m square, blade half-width, starting capacity]
 const plots=mobile?
  [[110,3,.05,2048],[60,5,.039,1024],[42,10,.032,640],[28,26,.028,320],[20,65,.023,192],[14,145,.021,96]]:
  [[134,3,.047,4096],[73,5,.038,2048],[52,11,.031,896],[35,36,.026,448],[25,98,.022,256],[17,221,.019,128]];
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...sky.U,lanes,apron:sky.terrain.uniforms.apron,rootRange:{value:1}},
  defines:{FINE_RANGE:plots[5][0].toFixed(1),INNER_RANGE:plots[4][0].toFixed(1)},
  vertexShader:sky.common+fieldSurface+meadowFootprint+grassBend+`
   attribute vec4 root,dimensions,tone,bend;
   uniform vec2 chartOffset;
   uniform float rootRange,apron;
   varying vec3 pigment,wp;
   varying vec3 cut;
   varying float sunlight;
   void main(){
    vec2 uv=fract(position.xy+vec2(root.z*9.31,root.z*13.67));
    bool clover=bend.x>8.;
    vec4 d=dimensions;
    float ground=floorAt(d,uv);
    vec2 foot=root.xy+vec2(2.,-2.)*uv;
    vec2 local=foot+chartOffset;
    vec3 toEye=cameraPosition-vec3(foot.x,ground,foot.y);
    float horizontal=dot(toEye.xz,toEye.xz);
    float dist=sqrt(meadowRange2(horizontal,toEye.y));
    float overhead=smoothstep(.37,.92,toEye.y*inversesqrt(max(.01,dot(toEye,toEye))));
    // Vary visibility by a permanent rank per root, shared by every
    // vertex of the shoot. Only the longest grass responds to load.
    float t=position.z,age=bend.z;
    float rank=fract(19.31*age+root.z);
    float range=bend.w*(.72+.28*rank)*(bend.w>=100.?rootRange:1.);
    bool fine=bend.w<=FINE_RANGE;
    float reach=max(dist,length(toEye)*(fine?.62:bend.w<=INNER_RANGE?.22:.58));
    if(reach>=range||ground<.17){
     gl_Position=vec4(0.,0.,2.,1.);return;
    }
    float fade=1.-smoothstep((bend.w<=INNER_RANGE?.69:.58)*range,range,reach);
    fade*=1.-smoothstep(144.,161.,sqrt(horizontal)+apron);
    float field=n(local*.29)+.47*n(local*.84);
    float stand=fract(root.z+age);
    float growth=root.w<0.?roadsideGrowth(foot,field,stand,fine):1.;
    // Scatter the last tufts across the sand by root, never by tile.
    growth*=smoothstep(.17,.84,ground+.27*(field-.69)+.13*(stand-.5));
    if(fade<.006||growth<.096+.24*fract(stand*7.43)+(clover?.13:0.)){
     gl_Position=vec4(0.,0.,2.,1.);return;
    }
    float lightBand=smoothstep(.49,.89,field);
    // Use map coordinates so colonies stay planted when the chart rebases.
    float colony=n(local*.103+.074*field);
    bool frost=tone.w==2.||tone.w==9.;
    float stem=abs(root.w)*(.83+.35*lightBand);
    float tall=step(tone.w==6.?.861:.93,age);
    float h=(.136+.158*age+.076*lightBand+.069*tall)*stem;
    // A few taller grasses and broad leaves last longer on the skyline.
    // Their physical height and wind response stay fixed on approach.
    float size=smoothstep(INNER_RANGE,75.,bend.w);
    h*=1.+.44*size;
    float angle=bend.x+root.z*12.35;
    vec2 across=vec2(cos(angle),sin(angle));
    vec3 breeze=meadowBreeze(local,field,clock,stand);
    float wave=breeze.z;
    vec3 brush=grassPrint(vec3(foot.x,ground,foot.y));
    vec2 wind=leafWind(breeze.xy,clover?.235:stemFlex(age,tall,size,stand),brush.z);
    vec2 away=vec2(across.y,-across.x);
    // Neighbouring leaves bend with one another. Independent full-circle
    // leans turned the whole understory into a mesh of crossing needles.
    vec2 flow=vec2(.63*(field-.68),.78*(colony-.5));
    vec2 lean=wind+flow+away*(.13+.28*stand);
    // Grow out of the bank before turning towards the light. Bias a
    // whole tuft downhill so its tips don't reappear as clipped shards.
    vec2 grade=.25*vec2(d.y+d.w-d.x-d.z,d.x+d.y-d.z-d.w);
    float bank=smoothstep(.09,1.62,dot(grade,grade));
    lean=mix(lean,.49*lean-.31*grade,bank);
    if(clover){
     h=(.128+.097*age+.052*lightBand)*(1.+.49*size)*(.58+.42*stem)*smoothstep(0.,.14,abs(root.w));
     vec2 resting=away*(.72+.21*age)-.23*grade;
     vec2 sway=resting+wind;
     lean=sway*length(resting)*inversesqrt(max(.00001,dot(sway,sway)));
    }
    vec2 wash=brush.xy;
    if(!clover)lean+=wash;
    h*=growth;
    cut=vec3(sign(bend.y),t,clover?-1.:0.);
    vec2 edge=across*bend.y*fade;
    if(clover)edge*=h*3.39;
    else edge*=min(1.,h*10.)*mix(.66,1.,smoothstep(.07,.47,growth))*(1.+overhead*.43);
    vec3 bendAt=arcAt(lean,t,.54);
    float tilt=clover?.066*dot(wash,wash):0.;
    vec2 drift=clover?(lean*(1.-tilt*.62)+.38*wash)*h*t:bendAt.xy*h;
    ground+=dot(grade,edge)*(1.-t);
    vec2 blade=foot+edge+drift;
    float sink=min(.018,h*.23);
    float height=ground-sink+h*(clover?t*(1.96-1.13*t)*(1.-tilt*.78):bendAt.z);
    wp=vec3(blade.x,height,blade.y);
    // Sage at the roots, sunlight through translucent tips. The broad
    // swath travels in the same direction as the wind in the tree tops.
    vec3 leaf=tone.rgb;
    leaf=mix(leaf*vec3(.47,.86,1.12),leaf*vec3(1.035,1.084,.73),smoothstep(.23,.86,colony));
    if(tone.w==6.)leaf=mix(leaf,vec3(.978,.726,.212),smoothstep(.54,.84,colony)*.75);
    if(frost)leaf=mix(leaf,vec3(.49,.657,.744),tone.w==2.?.91:.36);
    // Sun breaks across drifts rather than each stem taking a random tint.
    if(tone.w==3.||tone.w==8.)leaf=mix(leaf,vec3(.086,.564,.321),.36);
    if(tone.w==1.)leaf=mix(leaf,vec3(.87,.443,.108),.34);
    if(tone.w==5.||tone.w==7.)leaf=mix(leaf,vec3(.291,.242,.62),.42);
    float farBlade=smoothstep(4.,19.,dist);
    vec3 low=leaf*vec3(.32,.54,.52)+vec3(.038,.089,.109);
    vec3 top=leaf*vec3(.87,1.005,.78)+vec3(.108,.158,.036);
    top+=vec3(.09,.059,.022)*lightBand;
    float sun=dot(normalize(vec3(d.x-d.y,2.,d.z-d.x)),sunDir);
    float glow=.5+.5*wave;
    pigment=mix(low,top,.14+.85*t)*(.84+.21*age+.13*sun+.105*glow);
    pigment+=vec3(.09,.093,.024)*smoothstep(.7,.98,t)*(.21+glow)*lightBand;
    // Contact shade along the stems, especially where one row crosses
    // another. Leave the tips lit when seen against the sky.
    pigment*=mix(vec3(.74,.82,.88),vec3(1.),smoothstep(0.,.73,t));
    pigment=mix(pigment,leaf*vec3(.74,.85,.65),.69*(1.-growth)*(1.-.52*t));
    pigment=mix(pigment,low,bank*(.64-.21*t));
    float seeds=tall*smoothstep(.64,.93,t)*smoothstep(.61,.73,field);
    pigment=mix(pigment,vec3(1.,.891,.56),seeds*.86);
    pigment=mix(pigment,leaf*vec3(.74,.78,.74)+vec3(.075,.045,.07),farBlade*.38);
    float facing=max(0.,dot(normalize(wp-cameraPosition),sunDir));
    float scatter=facing*facing*facing*facing*facing;
    // Keep the shade on the earth as a blade sways. Let the higher
    // parts of a stand still catch sunlight over a shadowed root.
    sunlight=1.-occlusion(vec3(foot.x+edge.x,height+.079,foot.y+edge.y));
    pigment=mix(pigment,pigment*vec3(.42,.62,.79)+vec3(.009,.043,.09),1.-sunlight);
    pigment+=vec3(.196,.149,.04)*t*t*(sunlight*(.53+.83*scatter+.38*wave)+.11)*(1.-.71*bank);
    pigment+=vec3(.052,.143,.089)*t*(1.-sunlight)*lightBand;
    if(clover){
     pigment=mix(pigment,low,.27)*mix(vec3(.78,.91,1.19),vec3(1.13,1.02,.83),stand);
     pigment+=vec3(.066,.067,.019)*lightBand*t;
    }
    pigment=brushed(pigment,brush.z);
    pigment*=mix(vec3(1.),vec3(.42,.53,.78),night);
    pigment=mix(pigment,mist(),.46*smoothstep(25.,142.,dist));
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }
  `,fragmentShader:sky.common+`
   varying vec3 pigment,wp;
   varying vec3 cut;
   varying float sunlight;
   void main(){
    // Blade lighting is interpolated from the root, bend and tip.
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
    vec3 fold=pigment*(.988+.12*u)+vec3(.041,.057,.013)*line+vec3(.074,.061,.013)*edge*sunlight;
    gl_FragColor=vec4(mix(pigment,fold,wide),coverage);
   }
  `});
 softenGrass(T,material);
 const r=random(85636),plant=meadowRoots(r);
 const layers=plots.map(([range,count,width,capacity],i)=>{
  const p=[],q=[],indices=[];
  for(let j=0;j<count;){
   const [x,z]=plant(),angle=r()*TAU,seed=r();
   const clover=i>0&&j+3<=count&&j%(i<4?9:15)===0;
   const w=clover?.13:width*(.71+.59*r());
   for(let n=0;n<(clover?3:1);n++,j++){
    const k=p.length/3,turn=clover?2*TAU+angle+TAU/3*n:angle;
    for(const t of [0,.54])for(const side of [-1,1]){
     p.push(x,z,t);q.push(turn,side*w*(t&&!clover?.89:1),seed,range);
    }
    p.push(x,z,1);q.push(turn,clover?-w:0,seed,range);
    indices.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
    if(clover){
     p.push(x,z,1);q.push(turn,w,seed,range);
     indices.push(k+4,k+3,k+5);
    }
   }
  }
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('bend',new T.Float32BufferAttribute(q,4));geo.setIndex(indices);
  return plantBatch(T,scene,geo,material,'meadow'+i,capacity);
 });
 const sphere=new T.Sphere();
 const limits=plots.map(([range],j)=>(range+(j<3?4:2))**2);
 function gather(mesh,eye,frustum){
  const geo=mesh.geometry,list=geo.sprouts.cells;
  // Reserve the near field regardless of frame time. Trim the outer
  // reaches as the terrain itself leaves the stream.
  const scale=material.uniforms.rootRange.value=1+.66*(sky.fieldScale-1);
  const limit=plots[0][0]*scale+4;
  limits[0]=limit*limit;
  if(!geo.boundingSphere)geo.computeBoundingSphere();
  sphere.copy(geo.boundingSphere).applyMatrix4(mesh.matrixWorld);
  if(sphere.center.distanceToSquared(eye)>(sphere.radius+limit)**2||!frustum.intersectsSphere(sphere))return;
  const offset=mesh.matrixWorld.elements,origin=sky.U.chartOffset.value;
  const patch=mobile?33:40,radius2=limit*limit;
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
   const banks=!thin&&power>.45&&m>(mobile?.48:.35);
   if(stand2>limits[banks?0:1]||!frustum.intersectsSphere(sphere))continue;
   const wear=roadside&&lanes.value?laneWear(lanes.value,x+1,z-1):0;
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
   // Mature colonies have the same larger silhouette all the way in.
   // Far hills keep scattered leaves and flowers without rows of cards.
   const mature=banks&&!snow&&m>(mobile?.86:.8);
   const colonyRange=mature?(mobile?82:104)*(.86+.14*((17*m)%1)):patch;
   const flower2=max(dist,distance2*.56);
   if(flower2<colonyRange*colonyRange){
    const garden=gardens[id],leaf=garden[0],height=garden[3];
    const creek=id===3||id===8,wet=creek||id===5;
    const X=x+origin.x,Z=z+origin.y;
    const field=sin(X*.46+Z*.11)+.82*sin(Z*.78-X*.34);
    const sizeAtCentre=(.58+.44*m)*height*min(1,power*2.);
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
     const range=mature&&j<2?colonyRange*(j?.79:1):patch*(.64+.36*((m*8.51+j*.37)%1));
     if(flower2>=range*range)continue;
     const X=.09+.82*((m*31.3+j*.36)%1),Z=.09+.82*((m*46.16+j*.61)%1),H=landHeight(a,b,c,d,X,Z);
     if(H<.4)continue;
     const px=x+2*X,pz=z-2*Z,angle=11*m+2.4*j;
     const w=sizeAtCentre*(mature?(j===0?1.76:j===1?1.29:1):1)*ramp(range,range*.59,sqrt(flower2))
      *(roadside&&lanes.value?ramp(.63,.13,laneWear(lanes.value,px,pz)):1);
     if(w<.025)continue;
     if(j===0||j===3){
      if(j===0&&field<-.1&&!thin&&m<.26){
       bracken.put(px,H-.034,pz,angle,w*1.36,w*1.17,4,m,.47,.77,.32,1);
      }else{
       const size=w*(j?.52:thin?1.29:.82);
       sorrel.put(px,H-.044,pz,angle,size*(creek?.57:1.06),size*(creek?1.45:.84),4,m,leaf.r,leaf.g,leaf.b,1);
      }
     }else if((field>-.15||id===4)&&m>.21){
      const colour=garden[m>.68||j===2?2:1],h=w*(.87+.29*((m*7+j*.313)%1));
      flowers.put(px,H+.49*h,pz,angle,h*1.02,h*1.21,5,11+m,colour.r,colour.g,colour.b,1);
     }
    }
   }
   if(snow&&(m<.74||sphere.center.y>10))continue;
   // The draw ranges include a margin for roots away from the centre.
   // Each layer only ever loses blades as the eye moves away.
   const last=stand2>limits[1]?0:stand2>limits[2]?1:5;
   for(let j=banks?0:1;j<=last;j++){
    const d2=j===4?max(dist,distance2*.22**2):j===5?max(dist,distance2*.62**2):stand2;
    if(d2>limits[j]||j===5&&!finest)continue;
    layers[j].put(x,z,m,list[i+3],a,b,c,d,list[i+8],list[i+9],list[i+10],id);
   }
  }
 }
 return {gather,flush(){
  for(const layer of layers)layer.flush();
 }};
}
