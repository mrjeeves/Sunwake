// A repeatable sheet of trailing heart-shaped leaves. Its transparent
// gaps reveal the mineral underneath, even on a sheer overhang.
function ivyAtlas(T){
 const c=document.createElement('canvas'),size=640,r=random(213788);
 const density=matchMedia('(pointer:coarse)').matches?1.2:1.8;
 c.width=c.height=size*density;
 const ctx=c.getContext('2d'),sprigs=[];
 for(let i=0;i<9;i++){
  const u=r()*size,v=r()*size,drift=(r()-.5)*64;
  for(let k=-3;k<=3;k++){
   const length=(.59+.77*r())*(303-48*abs(k)),phase=r()*TAU;
   const x=u+k*21+r()*19,y=v+r()*74;
   const strand=[];
   for(let j=0;j<length;j+=7+6*r()){
    const t=j/length;
    strand.push([x+drift*t+13*sin(phase+t*6)+4*sin(phase+j*.065),y+j,
     (.64+r()*.58)*(15.8-8*t),(.42+r()*.93)*(strand.length%2?-1:1),r()]);
   }
   sprigs.push(strand);
  }
 }
 const hues=['#24445c','#226261','#408964','#84ae57','#d2d878'];
 for(const shadow of [true,false])for(const strand of sprigs){
  const [x,y]=strand[0];
  for(const dx of [-size,0,size])for(const dy of [-size,0,size]){
   if(x+dx< -90||x+dx>size+90||y+dy>size+30||strand.at(-1)[1]+dy< -30)continue;
   ctx.setTransform(density,0,0,density,dx*density,dy*density);
   ctx.beginPath();for(const [u,v] of strand)ctx.lineTo(u,v);
   ctx.lineWidth=shadow?5:2;ctx.strokeStyle=shadow?'#123440':'#738f32';ctx.stroke();
   for(const [u,v,h,a,t] of strand){
    const tone=1+floor(t*2.5);
    ctx.save();ctx.translate(u,v+(shadow?5:0));ctx.rotate(a);ctx.scale(h,h);
    ctx.fillStyle=shadow?'#123f41':hues[tone];
    ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-.63,-.33,-.8,.38,0,1.26);
    ctx.bezierCurveTo(.18,.81,1.04,.05,.39,-.115);ctx.quadraticCurveTo(.17,-.16,0,0);ctx.fill();
    if(!shadow){
     const fold=ctx.createLinearGradient(-.52,.22,.17,.84);
     fold.addColorStop(0,hues[tone+1]);fold.addColorStop(1,hues[tone]);
     ctx.fillStyle=fold;ctx.beginPath();ctx.moveTo(0,0);
     ctx.bezierCurveTo(-.58,-.26,-.72,.27,-.03,1.13);ctx.quadraticCurveTo(.12,.57,0,0);ctx.fill();
     ctx.strokeStyle='rgba(255,236,154,.51)';ctx.lineWidth=.038;
     ctx.beginPath();ctx.moveTo(0,.036);ctx.quadraticCurveTo(.079,.4,0,1.121);
     ctx.moveTo(.012,.18);ctx.quadraticCurveTo(-.25,.24,-.42,.36);
     ctx.moveTo(.028,.37);ctx.quadraticCurveTo(.32,.35,.43,.18);ctx.stroke();
     if(t>.961){
      ctx.fillStyle='#fff3ad';
      for(let f=0;f<5;f++){
       ctx.beginPath();ctx.ellipse(0,.2,.112,.204,0,0,TAU);ctx.fill();ctx.rotate(TAU/5);
      }
      ctx.fillStyle='#ff9750';ctx.beginPath();ctx.arc(0,0,.13,0,TAU);ctx.fill();
     }
    }
    ctx.restore();
   }
  }
 }
 const sheet=new T.CanvasTexture(c);
 sheet.wrapS=sheet.wrapT=T.RepeatWrapping;
 sheet.anisotropy=4;
 return sheet;
}
// A seamless plate of broken stone. Pack the height of the fractures,
// softer drifts, fine grain and crevice mask into one mipmapped sample.
// Baked once locally. All scales then follow world coordinates over a pass.
function faultPlate(T){
 const size=512,bytes=new Uint8Array(size*size*4);
 function noise(u,v,mask){
  const a=floor(u),b=floor(v),x=smooth(u-a),y=smooth(v-b);
  return mix(mix(landHash(a&mask,b&mask),landHash((a+1)&mask,b&mask),x),
             mix(landHash(a&mask,(b+1)&mask),landHash((a+1)&mask,(b+1)&mask),x),y);
 }
 for(let v=0,k=0;v<size;v++)for(let u=0;u<size;u++,k+=4){
  const i=u/size,j=v/size;
  const e=noise(i*4,j*4,3),w=noise(i*8+3,j*8,7);
  const x=i+.074*(e-.5)+.019*(w-.5),y=j+.062*(w-.5)+.019*(e-.5);
  const a=noise(8*x,8*y,7),b=noise(16*(x-y),16*(y+x),15);
  const c=noise(x*32,y*32,31),d=noise(x*64,y*64,63),f=noise(x*128,y*128,127);
  const vein=abs(.55*a+.23*b+.14*c+.08*d-.47);
  const fracture=abs(.68*c+.32*d-.52);
  const height=.6*a+.24*b+.16*c-.21*ramp(.058,0,vein)+.072*ramp(.118,.031,vein);
  bytes[k]=round(255*clamp(height+.08*(f-.5)));
  bytes[k+1]=round(255*(.36*w+.24*b+.23*c+.11*d+.06*f));
  bytes[k+2]=round(255*(.44*d+.32*f+.24*landHash(u,v)));
  bytes[k+3]=round(255*clamp(.72*ramp(.082,.007,vein)+.28*ramp(.039,0,fracture)));
 }
 const tex=new T.DataTexture(bytes,size,size,T.RGBAFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;
 tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 return tex;
}
// Hand-shaped brush marks in a wrapping tile. The channels hold separate
// masks for cool leaf shadows, blades in the sun and individual flowers.
function pasturePaint(T){
 const page=document.createElement('canvas'),n=page.width=page.height=512;
 // Cross short, dry stalks with longer swept blades. R and G also
 // describe the hollows and spines of the close relief.
 const c=page.getContext('2d');
 c.fillStyle='#594a00';c.fillRect(0,0,n,n);
 const tones=['#d20500','#a61900','#763700','#4b5700','#2b7900','#10aa00','#08cf00','#03f500'];
 const r=random(37749);
 const wrap=x=>x<24?[x,x+n]:x>n-24?[x,x-n]:[x];
 for(let i=0;i<7400;i++){
  const x=n*r(),y=n*r(),a=x*TAU/n,b=y*TAU/n;
  const wave=sin(3*a+2*b+1.3*sin(4*b-a))+.53*sin(7*a-3*b);
  const angle=1.4*wave+sin(8*b+5*a)+2.2*(r()-.5);
  const size=8+9*r(),tone=3.2+1.28*wave+2*(r()-.5);
  for(let k=-1;k<=1;k++){
   const turn=angle+k*(.56+.79*r()),u=cos(turn),v=sin(turn);
   const h=size*(.66+.52*r()),w=1.25+3.1*r(),curl=(r()-.5)*(w+4);
   const light=clamp(round(tone+1.9*r()-.78),1,6);
   // Replay the identical stroke across both seams, including corners.
   for(const X of wrap(x))for(const Y of wrap(y)){
    c.setTransform(u,v,-v,u,X,Y);
    c.fillStyle=tones[light-1];c.beginPath();c.moveTo(0,0);
    c.quadraticCurveTo(curl-w,-h*.48,curl*1.5,-h);
    c.quadraticCurveTo(curl+w,-h*.52,0,0);c.fill();
    c.fillStyle=tones[light+1];c.beginPath();c.moveTo(0,-h*.16);
    c.quadraticCurveTo(curl,-h*.58,curl*1.5,-h);
    c.quadraticCurveTo(curl+w,-h*.59,0,-h*.16);c.fill();
   }
  }
 }
 c.resetTransform();
 // The blue channel carries pollen through the last few mips. Scatter
 // round rosettes around satellite centres so even a grazing projection
 // never joins several parallel ribbons of colour across the hillside.
 const rand=random(26631);
 c.globalCompositeOperation='lighter';
 for(let j=0;j<67;j++){
  const x=n*rand(),y=n*rand(),span=12+rand()*36;
  for(let l=0;l<5;l++){
   const angle=rand()*TAU,d=span*rand();
   const cx=x+d*cos(angle),cy=y+d*sin(angle);
   for(let k=0;k<6;k++){
    const a=rand()*TAU,b=13*rand();
    const X=(cx+b*cos(a)+n)%n,Y=(cy+b*sin(a)+n)%n;
    const radius=.82+rand()*(k?1.42:2.37);
    c.fillStyle=k%4?'#0000ea':'#00009f';
    for(const u of wrap(X))for(const v of wrap(Y)){
     c.beginPath();c.ellipse(u,v,radius,radius*.88,a,0,TAU);c.fill();
    }
   }
  }
 }
 // Pack a bed of curled leaves into the spare alpha of the meadow
 // atlas. Keep straight RGB data so transparent areas still carry grass.
 const rgba=c.getImageData(0,0,n,n).data;
 c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,n,n);
 const fall=random(86813);
 for(let j=0;j<119;j++){
  const x=n*fall(),y=n*fall(),direction=TAU*fall();
  for(let i=0;i<8;i++){
   const a=direction+4*(fall()-.5),b=TAU*fall(),d=41*fall();
   const length=10+12*fall(),width=length*(.19+.26*fall()),curl=(fall()-.5)*width;
   const tone=round(126+102*fall()),u=cos(a),v=sin(a);
   for(const X of wrap((x+d*cos(b)+n)%n))for(const Y of wrap((y+d*sin(b)+n)%n)){
    c.setTransform(u,v,-v,u,X,Y);
    for(const side of [-1,1]){
     c.fillStyle='rgb('+(tone+side*19)+',0,0)';
     c.beginPath();c.moveTo(0,0);
     if(i%3){
      c.bezierCurveTo(.31*length,side*width,.64*length,side*.54*width,length,curl);
     }else{
      // A five-lobed leaf with two nicks on either side of the stem.
      c.lineTo(.19*length,side*.68*width);c.lineTo(.39*length,side*.43*width);
      c.lineTo(.63*length,side*1.07*width);c.lineTo(.64*length,side*.36*width);
      c.lineTo(length,curl);
     }
     c.quadraticCurveTo(.44*length,curl*.07,0,0);c.fill();
    }
    c.strokeStyle='#fff';c.lineWidth=.77;c.beginPath();c.moveTo(-2,0);
    c.quadraticCurveTo(.44*length,curl*.07,length*.87,curl*.73);c.stroke();
   }
  }
 }
 // Dry needles and the occasional forked twig break up the leaf shapes.
 for(let j=0;j<240;j++){
  const x=n*fall(),y=n*fall(),a=TAU*fall(),u=cos(a),v=sin(a);
  const length=7+14*fall(),d=6*fall()-3;
  for(const X of wrap(x))for(const Y of wrap(y)){
   c.setTransform(u,v,-v,u,X,Y);
   c.lineWidth=j%4?.85:1.6;c.strokeStyle=j%4?'#950000':'#740000';
   c.beginPath();c.moveTo(0,0);c.lineTo(.55*length,d);c.lineTo(length,d*.34);
   if(j%4===0){c.moveTo(.55*length,d);c.lineTo(.83*length,d+4)}
   c.stroke();
  }
 }
 const mulch=c.getImageData(0,0,n,n).data;
 for(let i=0;i<rgba.length;i+=4)rgba[i+3]=mulch[i];
 const t=new T.DataTexture(new Uint8Array(rgba.buffer),n,n,T.RGBAFormat);
 t.flipY=true;t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.needsUpdate=true;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;
 return t;
}
function reliefPaint(T,U,common){
 // One byte per terrain vertex selects both of the near flowers' inks.
 // Interpolate the pigments, never a region number, across a watershed.
 const swatch=i=>({value:meadowInks.map(row=>new T.Color(row[i]))});
 const fields=`
  varying vec3 wp,N,stone,grass,climateW;
  varying vec3 petalA,petalB;
  uniform vec2 chartOffset;
 `;
 const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:{...U,apron:{value:0},lanes:{value:null},plate:{value:faultPlate(T)},pasture:{value:pasturePaint(T)},bloomA:swatch(1),bloomB:swatch(2)},
  vertexShader:fields+`
   attribute vec3 meadow,climate;
   attribute vec4 wideSlope;
   attribute float garden;
   uniform vec3 bloomA[${meadowInks.length}],bloomB[${meadowInks.length}];
   void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    // Both surveys shade one fixed surface. Keep the full silhouette and
    // depth at grazing angles, including when the camera reverses.
    float farMix=smoothstep(104.,184.,distance(wp.xz,cameraPosition.xz));
    N=normalize(mat3(modelMatrix)*mix(normal,wideSlope.xyz,farMix*step(.001,wideSlope.y)));
    stone=color;grass=meadow;climateW=climate;
    climateW.z+=farMix*wideSlope.w;
    petalA=bloomA[int(garden)];petalB=bloomB[int(garden)];
    vec4 view=viewMatrix*vec4(wp,1.);
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:common+paintGLSL+fields+grassAir+meadowPattern+windField+`
   uniform sampler2D plate,pasture,lanes;
   uniform vec3 horizon;
   // Put the stonework in the ground material itself. No street overlays
   // and no second surface that can intersect the hill at a grazing angle.
   float court(vec2 p,vec2 extent,float edge){
    vec2 d=abs(p)-extent+1.22;
    float rim=min(max(d.x,d.y),0.)+length(max(d,0.))-1.22;
    return 1.-smoothstep(-edge,edge,rim);
   }
   // Drift the exposed border in world space. The laid stone, doorway
   // centres and inlaid bands keep their survey coordinates. Pull grass
   // farther into the dark gaps than over the pale faces of the last course.
   float wornEdge(vec2 p,float grain,float aa){
    float shoulder=n(p*.56)-.5,chip=n(p*2.29)-.5;
    return 1.53*shoulder+(.88*chip+.46*grain)*(1.-smoothstep(.12,.51,aa));
   }
   vec3 royalRoad(vec3 background,vec2 at,vec2 footprint,float noise,out float paving){
    float pixel=max(footprint.x,footprint.y);
    float aa=.17+pixel;
    vec2 p=at+vec2(wornEdge(at,noise,pixel),wornEdge(at.yx+41.,noise,pixel));
    float x=abs(p.x),z=p.y;
    float lane=court(p-vec2(0.,23.),vec2(8.35,94.),aa);
    float square=court(p-vec2(0.,-23.),vec2(27.,16.),aa);
    float market=court(p-vec2(${crownPlan.market}.0,46.),vec2(10.32,38.44),aa);
    float crossStreet=court(p-vec2(0.,${crownPlan.parade}.0),vec2(86.,4.1),aa);
    float lantern=court(p-vec2(0.,${crownPlan.cross}),vec2(79.,3.3),aa);
    float bells=court(p-vec2(${crownPlan.bells}.0,45.),vec2(3.5,39.),aa);
    crossStreet=max(crossStreet,max(lantern,bells));
    float yard=court(p-vec2(0.,-53.),vec2(14.5,18.5),aa);
    float porch=court(vec2(x-29.6,z-45.),vec2(16.5,39.),aa);
    porch=max(porch,court(vec2(x-12.6,z-21.),vec2(2.9,14.8),aa));
    // Short stone walks through the Royal Road flower beds to the shop arches.
    if(x<13.2){
     float door=${crownPlan.rows.map(v=>'abs(z-'+v+')').reduce((a,b)=>'min('+a+','+b+')')};
     porch=max(porch,1.-smoothstep(1.85-aa,1.85+aa,door));
    }
    porch=max(porch,court(vec2(x,z-(${crownPlan.palace})),vec2(74.,5.45),aa));
    porch=max(porch,court(p-vec2(-61.,-42.),vec2(3.,32.),aa));
    porch=max(porch,court(vec2(x-82.,z-45.),vec2(8.3,38.),aa));
    porch=max(porch,court(vec2(x-39.5,z+40.),vec2(9.9,29.),aa));
    porch=max(porch,court(vec2(x-46.,z-93.),vec2(33.,5.2),aa));
    float paths=max(max(lane,square),max(max(market,crossStreet),max(porch,yard)));
    paving=0.;
    if(paths<=0.)return background;
    p=at;x=abs(p.x);z=p.y;aa=max(.032,pixel);
    vec2 brick=p*vec2(.63,1.15);
    brick.x+=.5*mod(floor(brick.y),2.);
    float tint=fract(52.982*fract(dot(floor(brick),vec2(.06711,.00584))))-.5;
    vec2 joints=.5-abs(fract(brick)-.5);
    float detail=1.-smoothstep(.084,.44,aa);
    float mortar=1.-smoothstep(.015,.035+aa,min(joints.x,joints.y));
    vec3 stone=mix(vec3(.76,.531,.329),vec3(.832,.683,.54),max(lane,square));
    stone*=1.+.15*noise+detail*(.17*tint-.28*mortar);
    if(paintLoaded>.5){
     vec3 flags=pigmentAt(15.,p*.145);
     paths=smoothstep(0.,1.,paths+paths*(1.-paths)*clamp((flags.g-.48)*6.,-1.75,1.75));
     stone=mix(stone,flags*(.63+.58*stone),.83);
    }
    paving=paths*(1.-smoothstep(110.,117.,z));
    stone*=mix(vec3(.76,.85,.63),vec3(1.),smoothstep(.13,.97,paths));
    float verge=abs(x-6.26);
    float trim=1.-smoothstep(.35-aa,.35+aa,verge);
    vec3 braid=mix(vec3(.54,.17,.098),vec3(.96,.72,.3),smoothstep(.16,.24,verge));
    stone=mix(stone,braid,lane*trim*(1.-square));
    // Matching inset kerbs run out into open flagstone at each crossing.
    float line=abs(abs(x-${crownPlan.lane})-3.41);
    float border=(1.-smoothstep(.12-aa,.12+aa,line))*court(vec2(0.,z-44.),vec2(2.,36.),aa);
    stone=mix(stone,stone*vec3(.63,.73,.81),border*(1.-lantern));
    // A star mosaic set in the courtyard, and the scarlet runner inside.
    vec2 rose=p-vec2(0.,-22.);
    float r=length(rose),a=atan(rose.y,rose.x);
    float ray=3.45+6.12*pow(abs(cos(4.*a)),5.);
    vec3 dial=mix(vec3(.11,.245,.315),vec3(.97,.7,.25),1.-smoothstep(ray-aa,ray+aa,r));
    dial=mix(dial,vec3(.92,.59,.199),1.-smoothstep(1.88-aa,1.88+aa,r)* (1.-smoothstep(9.91-aa,9.91+aa,r)));
    dial=mix(dial,vec3(.33,.156,.139),smoothstep(10.37-aa,10.37+aa,r));
    dial*=.75+.42*stone.g+.15*noise;
    dial*=1.-.24*detail*mortar;
    stone=mix(stone,dial,1.-smoothstep(10.9-aa,10.9+aa,r));
    float runner=court(p-vec2(0.,-53.),vec2(3.7,18.4),aa);
    vec3 velvet=mix(vec3(.58,.041,.079),vec3(1.,.701,.252),smoothstep(3.05,3.25,x));
    if(paintLoaded>.5&&runner>.0)velvet=pigmentAt(6.,vec2(.5+p.x/7.4,p.y/7.4));
    return mix(background,mix(stone,velvet,runner),paths);
   }
   vec4 mineral(vec3 p,vec3 w){
    return texture2D(plate,p.zy)*w.x+texture2D(plate,p.zx)*w.y+texture2D(plate,p.xy)*w.z;
   }
   // Screen derivatives give a world-space gradient with no UV seams.
   vec3 surface(vec3 n,float height){
    vec3 dx=dFdx(wp),dy=dFdy(wp);
    vec3 u=cross(dy,n),v=cross(n,dx);
    float det=dot(dx,u);
    // A single step in the 8-bit plate can span just one pixel quad.
    // Below a centimetre per pixel that quantisation dwarfs the real
    // contour. Ease back to the interpolated hillside normal there.
    float area=abs(det);
    float gain=smoothstep(.000002,.00018,area);
    vec3 slope=(u*dFdx(height)+v*dFdy(height))*sign(det)/max(.000001,area);
    return normalize(n-slope*(gain*inversesqrt(1.+1.56*dot(slope,slope))));
   }
   void main(){
    // Preserve shallow submerged slopes for the water's depth fade.
    if(cameraPosition.y<0.&&wp.y<-.43)discard;
    // Pilot-centred, continuous even as the streaming radius retunes.
    // The detailed and fallback grids have exactly the same outer edge.
    float range=distance(wp.xz,horizon.xy);
    if(range>=horizon.z)discard;
    float landCoverage=1.-smoothstep(horizon.z-88.,horizon.z,range);
    float dist=length(wp-cameraPosition),h=wp.y;
    vec3 q=wp+vec3(chartOffset.x,0.,chartOffset.y);
    vec3 base=normalize(N),w=base*base;
    w*=w;w/=w.x+w.y+w.z;
    vec3 light=normalize(sunDir+vec3(0.,.25,0.)),eye=normalize(cameraPosition-wp);
    float desert=climateW.y;
    float polar=1.-smoothstep(5.,17.,climateW.x);
    vec3 spine=vec3(q.x+.41*q.y,q.y*.67-.14*q.x+.21*q.z,q.z-.34*q.y);
    vec4 face=mineral(spine*.046,w);
    vec4 chips=mineral((spine+vec3(-.41,.21,.55)*face.r)*.169,w);
    vec4 grit=mineral(q*.718,w);
    float filigree=chips.g*.69+grit.b*.31-.5;
    float cracks=.72*face.a+.37*chips.a;
    float dust=face.g-.5;
    // Collect powder in the lee and in shallow cuts. Leave the steep
    // faces exposed, even well above the snowline.
    float breaks=(face.r-.5)*.34+.43*filigree-.085*cracks;
    float up=base.y+breaks;
    float lee=dot(base,light);
    float line=h-climateW.x+11.*dust+4.*filigree-1.5*lee;
    float cover=up-.825+.29*smoothstep(-4.,12.,line)-.066*lee+.06*polar;
    float snow=smoothstep(-.055,.046,cover)*smoothstep(-3.,.45,line);
    float upland=smoothstep(10.,26.,h);
    float turf=smoothstep(.649,.857,up+.174*dust-.067*desert)
     *(1.-upland*mix(.58,.11,smoothstep(.74,.91,base.y)*(1.-desert)*(1.-polar)));
    float beach=(1.-smoothstep(.18,1.18,h-dust-.31*filigree))*smoothstep(.3,.87,base.y);
    float facet=face.r*.562+chips.r*.206+grit.r*.046;
    float relief=mix(facet,.057*face.g+.056*chips.g+.014*grit.b,turf);
    relief=mix(relief,.12*face.g+.028*chips.g+.004*grit.r,snow);
    // Tilted beds break into shelves, rather than striping the whole
    // mountain. Use the same erosion field as the snow and the turf.
    float cliff=(1.-smoothstep(.56,.84,base.y))*smoothstep(.26,1.89,h);
    float seam=.74*face.r+.26*chips.g+.095*dust+.08*filigree;
    float softBed=1.-smoothstep(.071,.37,fwidth(seam));
    float silt=cliff*softBed*smoothstep(.41,.64,face.g+.116*chips.r);
    float band=(1.-smoothstep(.26,.44,seam))*silt;
    float shelf=smoothstep(.51,.77,seam)*silt;
    float runoff=n(q.xz*vec2(.51,.47)+.036*q.y+.061*chips.r);
    float flutes=smoothstep(.54,.8,.8*runoff+.2*face.r)*cliff;
    relief+=shelf*.024-band*.032-.109*flutes;
    // Let the large planes of a fold keep their light when the finer
    // grain has filtered out. This uses the same fractured rock field.
    float skyline=smoothstep(29.,99.,dist);
    float crag=skyline*(1.-snow)*smoothstep(1.,5.,h)*(1.-smoothstep(.43,.91,base.y));
    relief+=crag*(.56*face.r+.18*chips.r-.29*cracks-.17*flutes);
    // Colour and relief share the same filtered strokes. Take derivatives
    // before branching on material to avoid sparkling edges.
    vec4 lane=texture2D(lanes,(vec2(wp.x,-wp.z)+vec2(554.5,625.5))/vec2(1120.,1320.));
    vec2 grassUV=q.xz*.168+vec2(.037,.02)*sin(q.z*.33+q.x*.17);
    vec4 sod=texture2D(pasture,grassUV);
    float nearBed=turf*(1.-beach)*(1.-snow)*(1.-desert)*(1.-smoothstep(.03,.49,lane.r))
                 *(1.-smoothstep(6.,28.,dist));
    float fibre=sod.g-.65*sod.r;
    vec3 normal=surface(base,relief*.315+nearBed*(.017*fibre+.006*sod.a+.012*grit.b));
    float facing=dot(normal,light);
    // At grazing incidence the depth tap can fall on the same fold.
    // Bias towards its geometric normal before gathering visibility.


    float shade=mix(.92,occlusion(wp+base*.129+light*.079),smoothstep(-.15,.31,dot(base,light)));
    vec3 canopy=woodlandLight(q.xz);
    float shelter=smoothstep(.26,.94,canopy.r+.14*filigree);
    // A soft projection takes over where the fine, perforated depth
    // page runs out. Avoid darkening the same shadow twice.
    vec3 clip=abs((shadowVP*vec4(wp,1.)).xyz);
    float beyond=smoothstep(.63,.99,max(clip.x,max(clip.y,3.*clip.z)));
    shade=max(shade,shadowFade*beyond*canopy.g*(.61+.16*dust));
    float shadowCloud=texture2D(plate,(q.xz+q.y*vec2(.1,1.)+clock*vec2(.6,.14))*.0034).g;
    float shaft=smoothstep(.276,.595,shadowCloud);
    float direct=(1.-shade)*(.66+.34*shaft);
    float sun=direct*pow(max(0.,.139+.861*facing),.774);
    float fold=smoothstep(.24,.8,face.r);
    vec3 rock=stone*(.83+.221*fold+.22*filigree-.235*cracks+.07*(grit.b-.5));
    // Brush in a cool occluded lip and a warm mineral edge along the
    // broken bedding. Reuse the same filtered fracture field as relief.
    float bedding=cliff*smoothstep(.25,.73,face.g+.15*chips.r);
    rock*=1.-.27*band-.19*flutes-.17*bedding*cracks;
    rock+=vec3(.129,.101,.071)*(shelf+.43*bedding*smoothstep(.56,.71,chips.r));
    rock+=vec3(.078,.066,.061)*smoothstep(.44,.63,chips.r)*smoothstep(.36,.76,face.g);
    // Sandstone beds tilt with the folds and only surface in the desert.
    if(desert>.001){
     float stratum=texture2D(plate,vec2(q.x*.003+q.z*.005,h*.093+.082*face.g+.028*chips.b)).g;
     rock*=1.+desert*(stratum-.5)*.87;
     rock+=desert*vec3(.19,.089,.008)*smoothstep(.55,.7,stratum);
    }
    // Paint the land in overlapping swathes at three scales. The broad
    // hue survives the last mip even where no individual stem is visible.
    vec2 fieldUV=q.xz+vec2(.54,-.63)*q.y+vec2(2.52,-1.97)*dust;
    float foldHue=n(fieldUV*.037+vec2(.41,.3));
    float colony=n(fieldUV*.103+.16*chips.g);
    float streak=n(vec2(fieldUV.x*.225+fieldUV.y*.094,fieldUV.y*.629+q.y*.54));
    float sweep=.49*foldHue+.32*colony+.19*streak;
    float season=smoothstep(.265,.701,sweep+.165*filigree);
    vec3 darkSward=grass*vec3(.51,.703,.878)+vec3(.024,.079,.082);
    vec3 brightSward=grass*vec3(1.087,1.043,.81)+vec3(.081,.058,.026);
    vec3 field=mix(darkSward,brightSward,season)*(.91+.22*dust+.18*filigree);
    // Hold the broad washes together from above. Preserve the warm
    // orchard, lavender, desert and snow palettes as the climate changes.
    float summer=smoothstep(-.075,.102,grass.g-grass.r)*smoothstep(.01,.17,grass.g-grass.b)
                 *(1.-desert)*(1.-polar);
    float swale=smoothstep(.3,.73,colony+.16*(streak-.5)+.12*dust);
    vec3 pastureDye=mix(vec3(.113,.394,.302),vec3(.578,.762,.226),swale);
    // Keep the broad strokes fixed to the survey grid. Blend projections
    // on oblique cliffs, using a second scale in the lee of each crag.
    if(paintLoaded>.5&&dist<226.){
     float gate=1.-smoothstep(127.,226.,dist);
     vec2 wobble=vec2(face.g-.51,face.r-.48)*.192;
     if(turf<.985&&snow<.99){
      // Two brush sizes follow the folded face. Break up the mirror
      // axes with the shape of the rock, never with screen coordinates.
      vec3 cut=q*vec3(.046,-.062,.046);
      vec2 front=cut.xy+vec2(.37*cut.z,-.17*cut.z)+wobble*.39;
      vec2 flank=cut.zy+vec2(-.47*cut.x,.12*cut.x)-wobble*.28;
      vec3 ridges=mix(pigmentAt(18.,front),pigmentAt(18.,flank+.28),w.x+.37*w.y);
      // Blending coordinates stretches the texture by the distance to
      // the map origin on a bend. Blend independently sampled colours.
      vec3 fleck=mix(pigmentAt(18.,front*2.49+wobble*.26),
                     pigmentAt(18.,flank*2.49-wobble*.31),w.x+.37*w.y);
      vec3 ledges=mix(ridges,fleck,(.26+.33*foldHue)*(1.-smoothstep(25.,111.,dist)));
      float honey=smoothstep(.526,.794,inkValue(ledges));
      float overhang=1.-smoothstep(.27,.53,inkValue(ledges));
      vec3 highland=patina(rock,ledges,.51,1.31)*.613+ledges*.424;
      highland+=honey*vec3(.15,.079,.024)*(.39+.61*direct);
      highland=mix(highland,highland*vec3(.81,.83,.98)+vec3(.042,.031,.094),overhang);
      float scar=cliff*(.46*chips.a+.53*face.a+.48*face.r+.48*inkValue(ledges));
      highland*=1.-.29*smoothstep(.66,.85,scar);
      highland+=vec3(.183,.137,.073)*cliff*smoothstep(.52,.72,inkValue(fleck)+.19*filigree);
      rock=mix(rock,highland,gate*(1.-.43*desert));
     }
     if(turf>.01&&beach<.99&&snow<.99){
      // The big windrows read across the valley. Close to the ground,
      // layer the fine drawing between the roots of the actual stems.
      vec2 fieldST=q.xz+q.y*vec2(.21,-.16);
      vec2 windrow=mat2(.93,.36,-.36,.93)*fieldST;
      vec3 swathe=pigmentAt(20.,windrow*.041+wobble*.55);
      vec3 petals=pigmentAt(20.,fieldST*.146+vec2(.23,.41)+wobble*.32);
      vec3 leaves=mix(swathe,petals,.63*(1.-smoothstep(12.,57.,dist)));
      vec3 living=patina(field,leaves,.55,1.39);
      float fresh=(1.-polar)*(1.-desert);
      float tip=smoothstep(.61,.85,inkValue(leaves));
      field=mix(field,mix(living,leaves,.293*fresh)+tip*vec3(.094,.063,.027)*fresh,gate*(.35+.64*fresh));
     }
    }
    // Cold wash at the bottom of the gullies and warm chipped edges
    // exposed to the sky. Patches of vegetation follow the ledge line.
    float downslope=smoothstep(.31,.73,runoff+.42*filigree);
    float seep=cliff*(1.-smoothstep(1.5,11.,h))*(.24+.32*downslope);
    rock*=1.-.084*band-.12*flutes;
    rock=mix(rock,rock*vec3(.42,.618,.81)+vec3(.021,.051,.101),seep);
    rock+=shelf*vec3(.069,.059,.041)*(.58+.42*direct);
    float foothold=smoothstep(.47,.68,.36*face.r+.21*chips.g+.27*downslope+.54*shelf+.23*base.y+.2*filigree);
    // High, exposed faces hold a thin grey-green stain. Reserve leafy
    // pigment for ledges and runoff seams down in the sheltered cuts.
    float seamWet=smoothstep(.31,.8,.54*downslope+.5*shelf+.48*base.y+.24*seep);
    float lichen=cliff*foothold*(1.-polar)*(1.-desert)*(.36+.64*seamWet);
    vec3 moss=mix(darkSward*vec3(.79,.74,.82),brightSward*.72,smoothstep(.36,.88,up+.36*shelf));
    if(paintLoaded>.5&&lichen>.008&&dist<122.){
     vec2 run=vec2(.084*q.x+.063*q.z,-.097*q.y)+vec2(dust,filigree)*.054;
     vec3 coverArt=pigmentAt(21.,run);
     float garden=smoothstep(-.036,.062,coverArt.g-coverArt.b);
     float growth=1.-smoothstep(64.,122.,dist);
     lichen*=mix(1.,.26+.74*garden,growth);
     moss=mix(moss,coverArt,.46*growth*seamWet);
    }
    rock=mix(rock,moss*(.96+.45*dust+.22*filigree),.87*lichen);
    // Glimpses of ground between the bent stems share their contact shade.
    if(turf>.01&&dist<38.)field=brushed(field,grassPrint(wp).z);
    vec3 col=mix(rock,field,turf);
    // Damp banks feather the shore into the water, with a thin line
    // of light sand and broken patches of darker gravel above it.
    float tidemark=h+.26*filigree+.27*dust;
    float wetBeach=1.-smoothstep(.014,.54,tidemark);
    vec3 sand=mix(vec3(.916,.743,.537),vec3(.55,.774,.818),polar);
    sand=mix(sand,mix(vec3(.367,.365,.344),vec3(.336,.52,.469),chips.b),wetBeach);
    sand+=.26*(grit.b-.5)+.25*(1.-smoothstep(.023,.096,abs(tidemark-.13)));
    col=mix(col,sand,beach*.81);
    // On a steep wall the beach mask disappears. Pick out wet slate,
    // a broken salt rim and pockets of wrack with the existing rock maps.
    if(h<2.2&&base.y<.8){
     float spray=tidemark+.39*filigree+.35*dust+.14*chips.b;
     float heel=(1.-smoothstep(.12,1.67,spray))*(1.-smoothstep(.39,.8,base.y));
     float wrack=smoothstep(.35,.68,chips.g+.43*dust-.26*cracks)*(1.-polar);
     vec3 slate=col*vec3(.56,.74,.88)+vec3(.018,.083,.09);
     slate=mix(slate,vec3(.131,.316,.177)*(.61+.65*grit.r),wrack*.69);
     float salt=(1.-smoothstep(.026,.141,abs(spray-.42)))*smoothstep(.28,.56,face.g);
     col=mix(col,slate+salt*vec3(.19,.26,.21),heel);
    }
    vec2 town=q.xz-vec2(${wonderSurvey[0][0][0]}.0,-${wonderSurvey[0][0][1]}.0);
    vec2 span=fwidth(town);
    float paving=0.;
    if(abs(town.x)<94.&&abs(town.y)<121.){
     col=royalRoad(col,town,span,dust,paving);
     // Smooth-cut stone carries the cast shadows but not the relief and
     // speckled vegetation of the neighbouring meadow.
     sun=mix(sun,direct*(.28+.72*max(0.,lee)),paving);
    }
    // Wear down to gravel between towns. Scatter the edge into the
    // underlying biome and leave a grassy crown between the cart ruts.
    if(lane.r>.023&&h>0.&&paving<1.){
     float stonework=lane.g,track=1.7*(1.-lane.r);
     float grain=(grit.r-.5)*.64+filigree;
     float wear=track+.26*filigree+.13*dust+.12*grain;
     float aa=.04+min(.36,max(span.x,span.y)*.17);
     if(stonework>.01)wear+=stonework*.32*wornEdge(town,grain,max(span.x,span.y));
     float path=1.-smoothstep(.91-aa,1.06+aa,wear);
     float rut=1.-smoothstep(.045,.13+aa,abs(track-.51+.084*filigree));
     vec3 gravel=mix(vec3(.66,.412,.235),vec3(.81,.63,.437),.72-.53*lane.b+1.13*dust);
     gravel+=.38*grain+.24*dust+.067*grit.g+.142*smoothstep(.62,.7,grit.b);
     gravel*=1.-rut*.174;
     float crown=(1.-smoothstep(.03,.34,track+.225*grain))*(.23+.21*lane.b);
     gravel=mix(gravel,col,crown);
     vec3 flags=vec3(.818,.658,.52);
     if(paintLoaded>.5&&stonework>.01){
      vec3 slab=pigmentAt(15.,town*.145);
      path=clamp(path+path*(1.-path)*stonework*clamp((slab.g-.48)*6.,-1.75,1.75),0.,1.);
      flags=mix(flags,slab*vec3(1.11,1.03,.94),.83);
     }
     vec3 pathColor=mix(gravel,flags,smoothstep(.04,.98,stonework+.32*grain));
     pathColor=mix(pathColor,vec3(.78,.837,.926)+grain*.25,snow*(.24+.43*track-.16*rut));
     col=mix(col,pathColor,path*(1.-paving));
     paving=max(paving,path);
     sun=mix(sun,direct*(.28+.72*max(0.,lee)),path*.76);
    }
    float ambient=.44+.56*base.y;
    vec3 sky=mix(vec3(.47,.52,.78),vec3(.81,.86,1.02),ambient);
    vec3 bounce=vec3(.044,.045,.068)*(.6+base.y);
    vec3 key=vec3(1.,.806,.534)*sun;
    float rim=pow(1.-max(dot(base,eye),0.),3.);
    col=col*(sky*(.881-.23*shade)+key*.758)+bounce;
    col+=vec3(.036,.019,.047)*shade;
    // The ice has its own cool skylight and thin warm translucent edge.
    float glint=pow(max(0.,dot(normal,normalize(eye+light))),17.)*direct;
    vec3 ice=mix(vec3(.286,.40,.651),vec3(.747,.851,.996),
       clamp(.54*base.y+.29*(1.-shade)+.18*lee+.23*dust+.12*filigree,0.,1.));
    ice+=sun*vec3(.373,.21,.074)+.073*glint;
    ice=min(ice,vec3(1.,.981,1.));
    ice+=.057*(chips.g-.5)+.051*(grit.b-.5);
    col=mix(col,ice,snow*(1.-paving*.88));
    col+=vec3(.14,.161,.177)*rim*direct*(.32+.68*sun);
    float summerBank=(1.-snow)*(1.-desert)*(1.-.94*polar);
    float treeline=h+6.*(foldHue-.5)+3.*filigree;
    float green=summerBank*(1.-smoothstep(23.,42.,treeline));
    if(dist<73.&&green>.05&&base.y<.89){
     col=ivyWall(col,q,base,green*(1.-smoothstep(41.,73.,dist)),sun);
    }
    // Cut banks of cool shadow, broken by warm light on the edges.
    float spill=smoothstep(.04,.71,sun+.14*(chips.r-.5));
    vec3 violet=col*vec3(.82,.91,1.09)+vec3(.028,.014,.053);
    vec3 apricot=col*vec3(1.09,1.04,.94)+vec3(.039,.022,.002);
    col=mix(col,mix(violet,apricot,spill),.76);
    // Let the blush of the paper show through cool, shaded snow.
    if(paintLoaded>.5&&snow>.03){
     vec3 drift=pigmentAt(18.,q.xz*.031+q.y*vec2(.024,-.037));
     col+=snow*(drift-vec3(.547,.516,.523))*vec3(.34,.293,.24)*(1.-.94*paving);
    }
    float ledge=(1.-turf)*(1.-snow)*smoothstep(.45,.58,face.b+.17*(chips.b-.5));
    col+=vec3(.094,.066,.057)*ledge*sun;
    float meadow=max(turf,smoothstep(.64,.9,base.y)*.93)*summerBank
     *(1.-smoothstep(26.,42.,treeline))*(1.-beach)*(1.-paving)*(1.-.94*shelter);
    float flowers=0.;
    vec3 blossom=vec3(0.);
    if(meadow>.005){
     // Project a single woven surface over the whole slope, including
     // the ground between stems. All three scales are fixed to the chart.
     vec2 curl=vec2(.036*dust,.042*(colony-.5))+.007*vec2(1.,-.57)*q.y;
     vec2 uv=mat2(.88,-.42,.42,.88)*q.xz;
     float mid=smoothstep(10.,42.,dist),farField=smoothstep(45.,151.,dist);
     vec2 blades=sod.rg;
     vec3 strokes=texture2D(pasture,uv*.049+curl).rgb;
     vec3 hill=texture2D(pasture,mat2(.016,.012,-.012,.016)*uv+.23*curl).rgb;
     vec2 ink=mix(mix(blades,strokes.rg,.15+.51*mid),hill.rg,.05+.04*mid+.56*farField);
     float growthField=meadowField(q.xz);
     float ripple=.37+.5*windPressure(q.xz,0.);
     float stand=smoothstep(.31,.75,.46*streak+.36*colony+.18*ripple+.16*dust);
     vec3 leaf=mix(grass,pastureDye,.46*summer);
     vec3 velvet=mix(leaf*vec3(.54,.79,.89),leaf*vec3(1.02,1.1,.78),stand);
     // Expose earth and dry thatch where the blade field thins out.
     float bare=(1.-smoothstep(.15,.61,meadowDensity(growthField)+.23*fibre+.25*filigree))*(1.-mid);
     vec3 earth=mix(vec3(.378,.248,.147),vec3(.502,.461,.219),smoothstep(.22,.72,streak+.55*fibre));
     velvet=mix(velvet,earth,bare*.52);
     vec3 bed=velvet*(.53+.59*sun+.18*filigree+.12*dust)+vec3(.034,.066,.103)*(1.-sun);
     col=mix(col,bed,meadow*(.84-.06*mid));
     float softness=(.54+.46*direct)*(1.+.36*mid);
     float grain=(ink.g*(.74+.53*ripple)-.89*ink.r)*(.98+.39*farField);
     col+=meadow*softness*(vec3(.255,.241,.103)*grain+vec3(.072,.074,.013)*stand);
     col+=meadow*softness*mix(vec3(-.066,-.046,.019),vec3(.064,.046,-.023),swale);
     // Pollen catches in streaks along the sunward ridge of a windrow.
     col+=meadow*softness*vec3(.129,.091,.014)*season*spill*ripple*smoothstep(.28,.71,ink.g);
     // Break the distant turf into clumps with cool hollows and a
     // narrow sunward lip. Broad strokes remain legible across water.
     float growth=.35*hill.g+.3*strokes.g+.27*colony+.24*streak-.11*hill.r;
     float hollow=1.-smoothstep(.23,.48,growth);
     float lip=smoothstep(.49,.69,growth);
     col+=meadow*mid*((leaf*vec3(.15,.22,.08)+vec3(.061,.054,.021))*lip*(.56+.6*sun)
             -col*(vec3(.21,.095,.024)+vec3(.31,.26,.096)*hollow)+vec3(.006,.021,.023));
     // The blue channel is filtered petal coverage. As individual stems
     // disappear, let groups read as one dab on the wider brush plate.
     // Sampling both fixed scales avoids crawling dots on a fast bank.
     float drifts=smoothstep(26.,94.,dist);
     float flecks=max(strokes.b*(1.-.43*farField),hill.b*drifts*.91);
     float bank=smoothstep(.36,.69,.6*colony+.22*streak+.18*foldHue);
     float coverage=smoothstep(.038,.42-.2*farField,flecks);
     flowers=meadow*coverage*(.54+.46*bank)*smoothstep(10.,31.,dist)*(1.-smoothstep(199.,304.,dist))
       *(1.-.42*canopy.b);
     float dye=smoothstep(.38,.65,.44*streak+.32*foldHue+.24*hill.r);
     blossom=mix(petalA,petalB,dye)*(.83+.59*sun)+vec3(.115,.097,.069);
    }
    // Let the meadow give way to moss, humus and fallen leaves in the
    // lee of a stand. Keep snow, salt, rock and paved roads exposed.
    float woodBed=shelter*turf*(1.-snow)*(1.-beach)*(1.-paving)*(1.-desert);
    if(woodBed>.005){
     vec3 humus=vec3(.298,.187,.125)*(.78+.41*face.g+.39*filigree);
     vec3 velvet=darkSward*vec3(.61,.79,.58)+vec3(.032,.061,.049);
     vec3 bed=mix(humus,velvet,smoothstep(.26,.69,colony+.23*runoff+.21*dust));
     if(dist<55.){
      // Unbroken drifts in hollows, small islands on the windward bank.
      // Keep scale and position independent of camera and time of day.
      float layer=sod.a;
      float pile=smoothstep(.19,.92,.7*canopy.b+.33*runoff+.38*colony-.13);
      float leaf=smoothstep(.26,.52,layer);
      vec3 ochre=mix(vec3(.53,.263,.105),vec3(.92,.62,.26),smoothstep(.42,.96,layer));
      vec3 fallen=mix(ochre,vec3(.577,.265,.139),.48*foldHue);
      float close=1.-smoothstep(9.,47.,dist);
      float loam=texture2D(pasture,grassUV*1.76).r;
      bed*=1.+close*(.51*loam+.28*fibre-.14);
      bed=mix(bed,fallen,leaf*(.29+.67*pile)*close);
     }
     col=mix(col,bed*(sky*(.69-.17*shade)+.8*key)+bounce,.85*woodBed);
    }
    // Damp pockets below the canopy track the seams in the rock.
    // Reuse the erosion field and grain so this costs no new textures.
    if(dist<265.&&green>.025){
     float bed=smoothstep(.33,.81,base.y)*smoothstep(.39,.84,seep+.26*shelf+.23*(1.-sun));
     float tuft=smoothstep(.31,.66,.39*colony+.28*streak+.33*filigree+.14*dust);
     float cover=green*(1.-paving)*(1.-beach)*(1.-smoothstep(140.,265.,dist));
     vec3 cushion=mix(vec3(.026,.162,.116),grass*vec3(.72,1.16,.69)+vec3(.11,.2,.037),tuft);
     float matting=smoothstep(.39,.63,.32*colony+.24*face.g+.26*streak+.23*chips.g+.32*shelf);
     float ledges=smoothstep(.18,.56,base.y+.17*up)*(1.-smoothstep(.65,.96,up))*(.24+.76*matting);
     col=mix(col,cushion*(.62+.53*sun+.27*filigree),cover*min(.85,.61*bed+.53*lichen+.84*ledges));
     // The stems need a floor on sloping turf too. Lay a smaller print
     // over damp pockets, with shade between the individual leaves.
     float closeBank=cover*(1.-smoothstep(6.,17.,dist))*smoothstep(.25,.68,base.y)
                    *(1.-smoothstep(.78,.98,base.y));
     if(closeBank>.015){
      // Project from above. Adding elevation here would cancel the
      // horizontal run on slopes facing into the projection.
      vec2 st=mat2(.87,-.49,.49,.87)*q.xz*.34;
      vec4 creeper=texture2D(ivyPage,st+vec2(dust,filigree)*.057);
      vec3 litter=mix(cushion*vec3(.47,.68,.79),creeper.rgb,.75*creeper.a);
      col=mix(col,litter*(.65+.46*sun+.24*dust),closeBank*(.24+.51*creeper.a));
     }
     col+=crag*cover*(vec3(.093,.081,.053)*shelf*(.4+sun)-col*(.19*flutes+.17*band+.15*cracks));
    }
    // In Bellsong the damp green bed follows even the steep stream banks.
    vec2 dale=q.xz-vec2(-44.,-392.);
    if(abs(dale.x)<31.&&abs(dale.y)<67.){
     float t=-dale.y;
     float u=dale.x-.101*t-2.46*sin(.181*t+.52)-1.53*sin(.079*t-1.1)-10.*smoothstep(40.,71.,t);
     float weight=(1.-smoothstep(8.,16.,abs(u)))*smoothstep(-43.,-33.,t)*(1.-smoothstep(53.,66.,t));
     float loam=fb(q.xz*4.72+q.y*.78);
     vec3 moss=mix(vec3(.033,.147,.124),vec3(.48,.677,.168),smoothstep(.26,.94,loam+.17*filigree));
     col=mix(col,moss*(.61+.62*sun),weight*.92*(1.-paving));
    }
    col=mix(col,blossom,flowers);
    col*=1.+nearBed*(1.-paving)*(.26*fibre+.14*(grit.b-.5));
    col*=climateW.z;
    col+=vec3(.006,.112,.118)*exp(-max(0.,h)*.42)*(1.-base.y*.7);
    col*=.68+.32*smoothstep(-.08,.52,h+filigree*.24);
    col*=mix(vec3(1.),vec3(.45,.549,.819),night);
    if(h<.44){
     float reach=h+.08*filigree+.059*dust+.026*sin(clock*1.35+q.x*.66-q.z*.34);
     float wet=1.-smoothstep(.025,.39,reach);
     vec3 wash=mix(vec3(.122,.484,.461),vec3(.047,.178,.269),night);
     col=mix(col,col*vec3(.66,.78,.82)+wash*(.15+.09*sun),wet);
     col=mix(col,wash*(.81+.17*direct+.17*filigree),.57*(1.-smoothstep(-.04,.13,reach)));
    }

    float toward=pow(max(0.,dot(-eye,sunDir)),10.);
    vec4 air=valleyAir(dist,h,toward);
    col=col*air.w+air.rgb;
    col+=solar()*toward*smoothstep(12.,97.,dist)*.11*(1.-night)*air.w;
    col=mix(col,col*vec3(.706,.779,.994)+vec3(.044,.064,.129),storm*.652);
    gl_FragColor=vec4(col,landCoverage);
   }`});
 softenGrass(T,mat);
 mat.defaultAttributeValues={...mat.defaultAttributeValues,wideSlope:[0,0,0,0],garden:[0]};
 return mat;
}
