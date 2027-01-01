// The same directional sunlight falls on the cliffs, the folds in the
// paper and the wind-ruffled mirror pass. All colours are in display space.
function seaLight(T,camera){
 const noiseData=new Uint8Array(256*256*4),r=random(53375);
 for(let i=0;i<noiseData.length;i++)noiseData[i]=floor(r()*256);
 const noise=new T.DataTexture(noiseData,256,256,T.RGBAFormat);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.generateMipmaps=true;noise.needsUpdate=true;
 // Precompute the nearest reef once per crossing, instead of looping
 // over every island at every water pixel.
 const sandbars=new Uint8Array(512*512);
 const reefs=new T.DataTexture(sandbars,512,512,T.RedFormat);
 reefs.magFilter=reefs.minFilter=T.LinearFilter;reefs.needsUpdate=true;
 const banks=new T.DataTexture(new Uint8Array(256*256),256,256,T.RedFormat);
 banks.magFilter=banks.minFilter=T.LinearFilter;
 function survey(){
  banks.image.data=region.banks;banks.needsUpdate=true;
  sandbars.fill(255);
  for(const site of bayIslands){
   if(site.lift)continue;
   const [x,s,,,,k=1]=site;
   const u=round(256+x*.5),v=round(256+(s-35)*.5);
   for(let j=-22;j<=22;j++)for(let i=-22;i<=22;i++){
    const n=(v+j)*512+u+i;
    sandbars[n]=min(sandbars[n],round(22*hypot(i,j)/k));
   }
  }
  reefs.needsUpdate=true;
  U.lagoon.value.set(region.water);
 }
 const U={...pigmentLibrary(T),openingsWorld:{value:Array.from({length:5},()=>new T.Vector3())},clearing:{value:0},understory:{value:0},sunDir:{value:new T.Vector3()},pilotView:{value:new T.Vector3()},cars:{value:[0,1,2].map(()=>new T.Vector4(1e5,0,1,0))},ivyPage:{value:ivyAtlas(T)},banks:{value:banks},chartOffset:{value:new T.Vector2()},planeHigh:{value:0},reefs:{value:reefs},lagoon:{value:new T.Color()},bay:{value:0},roaming:{value:0},clipRange:{value:new T.Vector2(camera.near,camera.far)},reflectedDepth:{value:null},skimmer:{value:new T.Vector4()},skim:{value:0},shadowMap0:{value:null},shadowVP:{value:new T.Matrix4()},grain:{value:noise},reflection:{value:null},night:{value:0},clock:{value:0},mile:{value:0},
   salute:{value:0},focusTea:{value:0},ratio:{value:1},haze:{value:0},palette:{value:new T.Color(0xff896f)},skySun:{value:new T.Vector4()},skyMoon:{value:new T.Vector4()},shadowFade:{value:1},
   skies:{value:0},gust:{value:0},chill:{value:0},storm:{value:0},shelf:{value:new T.Vector4()},glitter:{value:0},whiten:{value:0}};
 U.canopyWeight={value:1};
 U.coastSamples=coastSamples;
 U.horizon={value:new T.Vector3(0,0,370)};
 U.trackPass={value:0};
 U.windFront={value:new T.Vector4()};
 U.windTrain={value:new T.Vector4()};
 U.wish={value:new T.Vector4(0,0,0,-1)};
 U.rasterHeight={value:1};
 U.wishInk={value:new T.Vector3()};
 U.shadowMap1={value:null};
 U.previousSun={value:new T.Matrix4()};
 U.shadowMix={value:1};
 U.wideMap={value:null};U.oldWideMap={value:null};
 U.wideVP={value:new T.Matrix4()};U.oldWideVP={value:new T.Matrix4()};
 U.wideMix={value:1};
 U.paperDistance={value:1};
 U.forestPage={value:null};
 U.forestGrid={value:new T.Vector3()};
 const common=`
 uniform vec4 wish;
 uniform vec3 wishInk;
 // A single travelling wake on the actual surfaces, even on sloping
 // banks and under a bridge. Empty rides have no active light.
 vec3 wishLight(vec3 p){
  if(wish.w<0.)return vec3(0.);
  vec3 v=p-wish.xyz;
  float d2=dot(v,v);
  if(d2>49.)return vec3(0.);
  float d=sqrt(d2),k=wish.w;
  float rim=abs(d-5.6*k);
  float wave=(1.-smoothstep(.012,.18,rim))*.64+(1.-smoothstep(.1,1.12,rim))*.35;
  float pool=(1.-smoothstep(0.,3.2,d))*(1.-smoothstep(.12,.72,k));
  return wishInk*(pool*.77+wave)*smoothstep(0.,.09,k)*(1.-smoothstep(.37,1.,k));
 }
 uniform sampler2D grain,ivyPage;
 uniform float salute;
 uniform vec3 pilotView;
 // Only soften foliage caught in the short gap from the chase camera
 // to the glider. Measure in view space so it follows pitch and banking.
 bool hidesPilot(vec3 worldPoint,vec2 pixel){
  if(pilotView.z==0.)return false;
  vec3 v=(viewMatrix*vec4(worldPoint,1.)).xyz;
  // Leave space for the whole cast, including friends behind the speaker.
  if(pilotView.z>0.)return -v.z<pilotView.z+1.35;
  if(v.z<pilotView.z*1.075)return false;
  vec2 separation=v.xy/v.z-pilotView.xy/pilotView.z;
  float radius=length(separation*vec2(.88,1.));
  float cover=smoothstep(.079,.172,radius);
  // Let the hillside fill the foreground without pulling giant blades
  // and petals into the lens as the ground clearance tightens.
  cover*=smoothstep(.53,.8,v.z/pilotView.z);
  float edge=fract(52.982*fract(dot(pixel,vec2(.06711056,.00583715))));
  return cover<edge;
 }
 uniform vec3 palette;
 uniform float bay,ratio,roaming;
 uniform vec3 sunDir;
 uniform float clock,night,mile,shadowFade,haze,skies,gust,chill,storm,glitter,whiten;
 uniform sampler2D shadowMap0,shadowMap1;
 uniform mat4 shadowVP,previousSun;
 uniform float shadowMix;
 uniform sampler2D wideMap,oldWideMap;
 uniform mat4 wideVP,oldWideVP;
 uniform float wideMix;
 // Filter visibility in each light's own grid. Mixing depths instead
 // would sweep the shadow of a high branch through everything below it.
 // Return premultiplied shade and coverage. Include light-space depth so
 // looking along the sun cannot snap from a full shadow to open sky.
 vec2 sunCover(sampler2D page,vec3 clip,bool wide){
  vec3 a=abs(clip);
  float extent=max(max(a.x,a.y),a.z*(wide?1.72:3.));
  float edge=1.-smoothstep(wide?.64:.63,.99,extent);
  if(edge<.001)return vec2(0.);
  vec3 v=clip*.5+.5;
  vec2 size=vec2(textureSize(page,0));
  vec2 p=v.xy*size-.5,f=fract(p);
  ivec2 i=ivec2(floor(p));
  vec4 z=vec4(texelFetch(page,i,0).r,texelFetch(page,i+ivec2(1,0),0).r,
              texelFetch(page,i+ivec2(0,1),0).r,texelFetch(page,i+ivec2(1),0).r);
  // Scale the coarse tap bias with the texel footprint on a sunlit road.
  float bias=wide?(.579/size.x)/max(.18,sunDir.y):1.;
  vec2 limits=wide?vec2(.58,1.85)*bias:vec2(.000185,.00082);
  vec4 samples=smoothstep(limits.x,limits.y,v.z-z);
  return edge*vec2(mix(mix(samples.x,samples.y,f.x),mix(samples.z,samples.w,f.x),f.y),1.);
 }
 float occlusion(vec3 wp){
  vec4 p=vec4(wp,1.);
  vec2 fine=sunCover(shadowMap0,(shadowVP*p).xyz,false);
  if(shadowMix<1.)fine=mix(sunCover(shadowMap1,(previousSun*p).xyz,false),fine,shadowMix);
  if(fine.y<.999){
   float distant=sunCover(wideMap,(wideVP*p).xyz,true).x;
   if(wideMix<1.)distant=mix(sunCover(oldWideMap,(oldWideVP*p).xyz,true).x,distant,wideMix);
   fine.x+=(1.-fine.y)*distant;
  }
  return shadowFade*fine.x;
 }
 float n(vec2 p){return texture2D(grain,p/256.).r;}
 float fb(vec2 p){return .52*n(p)+.27*n(p*2.08)+.14*n(p*4.11)+.07*n(p*8.14);}
 // Upright projections follow gravity. Project across the face rather
 // than along a diagonal that collapses to a stripe on a turning cliff.
 vec3 ivyWall(vec3 stone,vec3 p,vec3 face,float power,float sun){
  float cover=power*smoothstep(.07,.79,p.y)*(1.-smoothstep(.57,.91,abs(face.y)));
  float slope=smoothstep(-.19,.19,abs(face.x)-abs(face.z));
  float pocket=n(p.xz*.28+p.y*.079);
  float drift=n(p.xz*.63-.13*p.y);
  float y=p.y*.158+.052*drift+.23*pocket+.112*sin(.43*p.x+.38*p.z);
  vec4 a=texture2D(ivyPage,vec2(.186*p.x+.057*drift,y));
  vec4 b=texture2D(ivyPage,vec2(.193*p.z+.044*pocket+.33,y*.91+.41));
  // Let the stronger sprig win at corners so two ghosted projections
  // don't wash out the blade edges. Filtered gaps give way to moss.
  float w=smoothstep(.19,.81,slope+.31*(b.a-a.a));
  vec4 leaves=mix(a,b,w);
  float grainy=n(p.xz*2.4+vec2(.61,1.83)*p.y);
  float damp=smoothstep(.32,.66,.63*pocket+.25*drift+.12*grainy);
  vec3 light=mix(vec3(.67,.81,1.02),vec3(1.18,1.13,.85),sun);
  float fleck=smoothstep(.45,.72,.56*drift+.44*grainy);
  vec3 lichen=mix(vec3(.108,.267,.244),vec3(.46,.592,.266),fleck)*light;
  vec3 moss=mix(stone,lichen,damp*(.36+.32*fleck));
  float opacity=smoothstep(.13,.65,leaves.a)*smoothstep(.37,.64,pocket+.14*drift)*.82;
  vec3 leaf=leaves.rgb*light*(.89+.28*drift+.16*fleck)/max(.65,leaves.a);
  return mix(stone,mix(moss,leaf,opacity),cover);
 }
 vec3 mist(){
  vec3 fog=mix(mix(vec3(1.,.653,.522),vec3(.63,.897,1.),chill),vec3(.449,.426,.764),night);
  fog=mix(mix(fog,palette,.16*haze),vec3(.486,.441,.64),.59*storm);
  // Let the salmon afterglow drain out of the low air. Retain a little
  // of each region's haze in the silhouettes and their water reflections.
  return mix(fog,vec3(.105,.151,.302)+fog*vec3(.17,.21,.19),smoothstep(.55,.96,night));
 }
 vec3 solar(){return mix(vec3(1.,.766,.453),vec3(.59,.911,1.),night);}
 // Landmark foliage and its supporting wood share the same atmospheric wash.
 vec3 sceneryAir(vec3 col,vec3 positionW,float d){
  float fog=1.-exp(-max(0.,d-10.)*(.013-.00685*bay+.005*storm));
  fog=mix(fog,1.,smoothstep(126.+bay*87.,190.+bay*186.,d));
  vec3 skyFill=mix(vec3(.354,.487,.756),vec3(.111,.221,.474),night);
  float sunSide=pow(max(0.,dot(normalize(positionW-cameraPosition),sunDir)),13.);
  vec3 hazeTint=mix(skyFill,mist()+solar()*.099,clamp(.258+.767*sunSide+.38*smoothstep(68.,168.,d),0.,1.));
  col+=solar()*sunSide*smoothstep(14.,86.,d)*.17*(1.-night);
  float valley=exp(-max(0.,positionW.y)*.091)*smoothstep(19.,105.,d);
  hazeTint=mix(hazeTint,mist()+solar()*.119,min(1.,valley*.65+smoothstep(173.,358.,d)));
  col=mix(col,hazeTint,min(1.,fog+.096*valley*bay));
  col+=bay*valley*vec3(.05,.05,.037)*(1.-night);
  return mix(col,mist(),smoothstep(193.,366.,d)*bay);
 }
 // Premultiplied air colour and the fraction of local pigment visible
 // through it. The land, bark and all three crown passes share this curve.
 vec4 valleyAir(float d,float altitude,float sunward){
  float low=exp(-max(0.,altitude)*.107)*smoothstep(14.,103.,d);
  float fog=min(.96,1.-exp(-max(0.,d-7.)*(.00425+.0046*storm))+.082*low);
  vec3 blue=mix(vec3(.341,.491,.781),vec3(.107,.196,.437),night);
  vec3 air=mix(blue,mist()+.092*solar(),min(1.,.14+.72*sunward+.52*low+.35*smoothstep(78.,239.,d)));
  float wash=smoothstep(240.,366.,d);
  return vec4(mix(air*fog,mist(),wash),(1.-fog)*(1.-wash));
 }
 `;
 const quad=`
 varying vec2 screen;
 varying vec3 skyRay;
 void main(){
  // Recover a world ray for each lens, including the tilted reflection.
  screen=uv;
  vec2 xy=2.*uv-1.;
  vec2 lens=(xy+projectionMatrix[2].xy)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
  skyRay=vec3(lens,-1.)*mat3(viewMatrix);
  gl_Position=vec4(xy,.999,1.);
 }
 `;
 const sky=new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:quad,fragmentShader:common+`
 varying vec2 screen;
 varying vec3 skyRay;
 uniform vec4 skySun,skyMoon,shelf;
 uniform sampler2D cirrus;
 uniform float paintLoaded;
 vec2 skyPlane(vec3 ray,vec3 axis){
  vec3 right=normalize(vec3(-axis.z,0.,axis.x));
  return .8660254*vec2(dot(ray,right),dot(ray,cross(right,axis)));
 }
 vec3 panorama(vec2 p,vec3 ray,vec3 bank,float paintHeight){
  float y=max(0.,p.y);
  vec2 delta=skyPlane(ray,skySun.xyz);
  float d=.8660254*length(ray-skySun.xyz);
  float midday=smoothstep(.12,.54,skySun.y);
  vec3 peach=mix(mist(),vec3(1.,.519,.459),smoothstep(.01,.19,y));
  peach=mix(peach,mix(vec3(.068,.295,.633),vec3(.03,.305,.742),chill),smoothstep(.086,.499,y));
  vec3 blue=mix(mist(),vec3(.16,.17,.456),smoothstep(0.,.245,y));
  blue=mix(blue,vec3(.026,.047,.196),smoothstep(.16,.42,y));
  vec3 dawn=mix(mist(),mix(vec3(.066,.472,.927),palette,.201),smoothstep(.0,.301,y));
  peach=mix(peach,dawn,mix(.941*chill,.98,.54*midday));
  float midnight=smoothstep(.55,.96,night);
  vec3 col=mix(peach,blue,night);
  col*=1.-midnight*smoothstep(.02,.35,y)*vec3(.51,.41,.38);
  // One full compass turn spans two reflected cloud banks. Latitude is
  // measured from the horizon so the water's mirror uses the same skyline.
  if(paintLoaded>.5&&y>.0&&y<1.19){
   float l=dot(bank,vec3(.299,.587,.114));
   vec3 dusk=bank*vec3(.98,.95,1.03);
   vec3 ice=mix(vec3(.045,.384,.805),vec3(1.,.997,.965),smoothstep(.16,.906,l));
   dusk=mix(dusk,ice,mix(chill*.79,.86,.47*midday));
   vec3 indigo=bank*vec3(.352,.488,.786)+vec3(.005,.009,.042);
   // The same brushwork in moonlight. Pick out the brightest banks on
   // the moonward side, leaving clear sky between them for the stars.
   float rim=skyMoon.w*pow(max(0.,dot(ray,skyMoon.xyz)),5.);
   vec3 silver=vec3(.012,.019,.067)+bank*vec3(.135,.226,.421);
   silver+=vec3(.255,.379,.459)*rim*smoothstep(.38,.91,l);
   vec3 wash=mix(mix(dusk,indigo,night*.93),silver,midnight);
   float fade=smoothstep(.006,.135,y)*(1.-smoothstep(.76,1.,paintHeight));
   col=mix(col,wash,fade*(.94-.18*night));
  }
  vec3 shine=solar();
  float glow=exp(-d*6.6)*skySun.w;
  col+=shine*glow*mix(.6,.27,night);
  float a=atan(delta.y,delta.x+.00001);
  col+=shine*(.026+.019*sin(a*13.+clock*.08)+.008*cos(a*31.-clock*.14)+.012*sin(a*47.))*exp(-d*3.)*skySun.w;
  vec2 stars=p*vec2(360.,405.);
  float seed=n(floor(stars));
  float twinkle=.76+.24*cos(1.47*clock+910.*seed);
  float pin=1.-smoothstep(.04,.46,length(fract(stars)-.5));
  col+=mix(vec3(.72,.86,1.),vec3(1.,.93,.72),smoothstep(.995,1.,seed))*
       step(.978-.014*midnight,seed)*pin*twinkle*night*smoothstep(.05,.215,y);
  // Slowly folding curtains. The ribbons and their reflection share the same bearing.
  float aur=.17+.064*sin(p.x*4.+clock*.12)+.015*sin(p.x*13.);
  float celestial=smoothstep(.38,.943,night);
  float angle=p.x+.029*sin(p.x*12.+clock*.37)+y*.16;
  float base=.248+.048*cos(angle*11.+clock*.183)+.038*cos(angle*21.-clock*.34);
  float rays=.25+.52*n(vec2(angle*114.,clock*.119))+.23*n(vec2(angle*362.,clock*.42));
  float mantle=exp(-abs(y-base)*mix(69.,8.,smoothstep(base-.05,base+.02,y)));
  vec3 aurora=mix(vec3(.055,.761,.622),vec3(.52,.263,.973),smoothstep(.005,.202,y-base));
  col+=aurora*mantle*rays*celestial*(1.-.24*midnight);
  // A far, ringed moon for the night crossings.
  if(skyMoon.w>0.&&dot(ray,skyMoon.xyz)>.90){
   vec2 moon=skyPlane(ray,skyMoon.xyz);
   float disc=.8660254*length(ray-skyMoon.xyz);
   vec2 orbit=mat2(.957,.29,-.29,.957)*moon;
   float band=length(orbit*vec2(1.,4.8));
   float ring=(1.-smoothstep(.132,.157,band))*smoothstep(.09,.101,band)*(.528+.269*sin(band*829.));
   vec3 stone=mix(vec3(.394,.378,.731),vec3(.991,.843,.903),smoothstep(-.058,.059,moon.y-moon.x*.49));
   stone+=.113*(fb(vec2(moon.x*22.,moon.y*118.+moon.x*48.))-.52);
   float circleMoon=1.-smoothstep(.081,.082,disc);
   col+=vec3(.466,.465,.999)*exp(-abs(disc-.081)*53.)*.681*skyMoon.w;
   col=mix(col,stone,skyMoon.w*circleMoon);
   col+=vec3(.451,.621,.864)*ring*skyMoon.w*(1.-step(0.,orbit.y)*circleMoon);
  }
  col+=vec3(.026,.415,.379)*exp(-abs(y-aur)*19.)*night*(.41+.59*skies)*(.58+.42*n(vec2(p.x*84.+clock*.6,3.)));
  float radius=.061;
  vec3 sun=mix(vec3(1.,.785,.476),vec3(1.,.984,.793),smoothstep(-.005,.21,skySun.y));
  col=mix(col,sun,skySun.w*(1.-smoothstep(radius-.001,radius+.001,d)));
  col+=shine*.26*exp(-abs(d-radius)*62.)*skySun.w;
  // High mares' tails in the blue above the islands.
  vec2 air=vec2(p.x+clock*.004,y+.055*sin(3.1*p.x)+.118*p.x);
  float high=fb(air*vec2(5.,65.)+.37*fb(air*13.));
  float veil=smoothstep(.533,.82,high)*smoothstep(.098,.38,y);
  col=mix(col,mix(vec3(1.,.857,.761),vec3(.271,.269,.585),night),veil*.412);
  // Banks of cumulus. Use a separate broken silhouette for each tier,
  // with a warm rim and a cool scalloped underside lit through thin gaps.
  vec3 milk=mix(mix(vec3(1.,.794,.623),vec3(1.,.986,.919),chill),vec3(.467,.626,.958),night);
  vec3 rose=mix(mix(vec3(1.,.506,.494),vec3(.791,.881,1.),chill),vec3(.251,.359,.738),night);
  vec3 cool=mix(mix(vec3(.493,.294,.567),vec3(.415,.613,.911),chill),vec3(.079,.115,.324),night);
  for(int i=0;i<3;i++){
   if(paintLoaded>.5&&i>0)break;
   float k=float(i),cx=p.x+.042*sin(clock*.06+k*2.)+k*.842;
   vec2 q=vec2(cx,y-.004*clock);
   float misty=fb(q*vec2(23.,35.)+k*7.);
   float detail=fb(q*vec2(94.,126.)+5.7*misty);
   float cx2=cx+.014*misty+.003*detail;
   float ridge=.086+.054*sin(cx2*13.1+2.)+.053*cos(cx2*8.41)+.081*sin(cx2*4.1+.2);
   float shoulder=smoothstep(.126,.453,d);
   float peak=.071+.286*shoulder-.069*k;
   float rolls=0.;
   // Interlocking domes of different radii, with small billows on their lips.
   for(int j=-1;j<=1;j++){
    float cell=floor(cx2*5.3)+float(j);
    float rnd=n(vec2(cell+17.5,k+71.5));
    float offset=cx2-(cell+.49+.226*(rnd-.5))/5.3;
    float rad=.112+.057*rnd;
    rolls=max(rolls,sqrt(max(0.,rad*rad-offset*offset))*(.61+.56*rnd));
   }
   float bay=fract(cx2*15.2+.26*sin(cx*31.)+.14*misty)-.5;
   float lobes=sqrt(.251-bay*bay);
   float top=(peak+.486*ridge+rolls-.151+.052*lobes+.092*(misty-.5)+.031*(detail-.5))*(1.-.52*paintLoaded);
   float df=top-y;
   float edge=smoothstep(-.003,.0012,df);
   float mask=edge*smoothstep(.07,.21,d)*smoothstep(.032,.123,y)*(1.-.67*paintLoaded);
   float brim=.005+.057*misty+.018*detail;
   float billow=smoothstep(.21,.655,misty+.199*detail-.162*df);
   float lit=1.-smoothstep(.0,.141,df-.045*billow+.019*detail);
   vec3 cloud=mix(cool,rose,clamp(.136+.404*billow+.431*lit+.289*glow,0.,1.));
   cloud=mix(cloud,milk,.81*(1.-smoothstep(brim-.019,brim-.006,df))+.133*lit);
   cloud+=shine*(.564*exp(-abs(df)*263.)+.19*exp(-abs(df)*49.))*(1.-.6*night);
   col=mix(col,cloud,mask*(.83+.076*k));
   col+=shine*.061*exp(-abs(df)*69.)*smoothstep(.1,.23,y);
  }
  // Project a low, wide storm deck onto the world, so a bank stays
  // on its hill as the camera turns. The mirror uses the same rays.
  if(shelf.z>.001){
   vec2 offset=cameraPosition.xz-shelf.xy;
   vec2 deck=offset+ray.xz*clamp((83.-cameraPosition.y)/max(.19,ray.y),22.,310.);
   vec2 wind=deck*vec2(.018,.024)+clock*vec2(.023,-.009);
   float bulk=fb(wind),rolls=fb(wind*2.6+.96*bulk);
   float stroke=n(wind*vec2(6.,18.)+rolls*2.);
   float wash=.61*bulk+.32*rolls+.07*stroke;
   float reach=length(deck*vec2(.78,.98));
   float low=smoothstep(.026,.225,ray.y+.33*(wash-.39));
   float canopy=1.-smoothstep(93.,227.,reach+74.*(.48-wash));
   float opacity=mix(.58,1.,canopy)*low*smoothstep(.18,.53,wash+.13*shelf.z);
   float pocket=d+.432*(wash-.5)+.058*sin(delta.x*27.+clock*.083);
   float windowLight=(1.-smoothstep(.023,.145,pocket-.146*shelf.w))*skySun.w;
   float seam=exp(-abs(pocket-.103-.146*shelf.w)*16.)*skySun.w;
   float body=smoothstep(.26,.74,wash);
   vec3 stormInk=mix(vec3(.204,.259,.429),vec3(.044,.056,.145),body);
   stormInk+=.043*(stroke-.5)+.076*(rolls-.5);
   stormInk=mix(stormInk,stormInk*vec3(.42,.47,.68),night);
   // Leave some of the original brushwork in the penumbra.
   vec3 belly=stormInk+.198*col;
   belly+=vec3(.88,.612,.395)*seam*(.24+.54*rolls);
   float shaft=n(vec2(42.*delta.x/max(.27,.54-delta.y)+clock*.048,19.));
   float lightFan=smoothstep(-.06,.14,-delta.y)*(1.-smoothstep(.08,.52,d));
   belly+=vec3(.87,.717,.48)*lightFan*shaft*shaft*skySun.w*(.26+.78*shelf.w);
   col=mix(col,belly,opacity*shelf.z*(1.-.86*windowLight));
  }else if(storm>.001){
   // Gust fronts bend the cloud deck, lit from within by a distant storm.
   float front=fb(vec2(p.x*6.9+clock*.198,y*16.21+1.36*cos(p.x*7.+clock*.104)));
   float whirl=fb(vec2(p.x*14.+clock*.603,18.*y+front*1.618));
   float stormBank=smoothstep(.063,.289,y+.192*(front-.41)+.097*(whirl-.537));
   vec3 thunder=mix(vec3(.349,.655,.918),vec3(.101,.082,.316),stormBank);
   thunder+=vec3(.267,.157,.275)*smoothstep(.41,.67,whirl);
   thunder+=vec3(.587,.473,.591)*(.54+front*.83)*exp(-d*6.1);
   col=mix(col,thunder*(.715+.466*front),storm*.861);
   float boltX=p.x-.391+.08*sin(y*18.)+.117*(n(vec2(831.,y*24.))-.5)+.056*(n(vec2(419.,y*71.))-.5);
   float strike=pow(.5+.5*cos(clock*1.613),21.)*storm;
   col+=vec3(.651,.787,1.)*strike*smoothstep(.04,.16,y)*(exp(-abs(boltX)*25.)*.62+1.-smoothstep(.001,.0024,abs(boltX)));
  }
  // Two remote ridgelines. Sample on the unit circle so the skyline
  // stays on the same compass bearing through a full bank.
  if(bay>.5&&y<.26){
   vec2 axis=vec2(cos(p.x*1.15470054),sin(p.x*1.15470054));
   float crag=fb(axis*19.3+90.);
   float ridge=.025+.096*crag+.035*sin(axis.x*13.+axis.y*7.);
   float slope=fb(axis*28.16+y*vec2(24.,39.));
   float snow=smoothstep(.088,.14,y+.067*(slope-.46))*(.44+.56*crag);
   vec3 ice=mix(vec3(.95,.602,.529),vec3(.296,.303,.586),night);
   ice=mix(ice,mix(vec3(1.,.881,.725),vec3(.582,.722,.977),night),snow);
   ice=mix(ice,vec3(.39,.62,.86)+snow*.39,chill*(1.-night)*.83);
   ice+=.179*(slope-.5)+shine*.47*glow;
   float spurs=fb(axis*87.+vec2(y*5.,y*45.));
   ridge+=.031*(spurs-.47);
   ice=mix(ice,mist(),.14)+vec3(.08,.047,.035)*(spurs-.47);
   col=mix(col,ice,smoothstep(.0,.069,y)*smoothstep(-.003,.003,ridge-y)*.62);
   float crag2=fb(axis*26.1+8.);
   float foothills=.015+.078*crag2+.027*sin(19.*axis.x-4.*axis.y);
   vec3 blueRock=mix(vec3(.608,.343,.512),vec3(.163,.153,.383),night);
   blueRock=mix(blueRock,vec3(.295,.464,.717),chill*(1.-night));
   blueRock+=shine*(.72*glow+.148*slope);
   col=mix(col,blueRock,(.19+.53*smoothstep(.005,.08,y))*smoothstep(-.001,.001,foothills-y));
  }
  // Blend the sky below the horizon into the same distant mist as the sea.
  // At cloud height a corner of the water mesh can be in the camera frustum.
  if(bay>.5){
   // At altitude the horizon drops below the eye. Keep a second tier of
   // foothills in that space, anchored to the same compass as the peaks.
   float drop=clamp(cameraPosition.y*.00242,.0,.198);
   col=mix(mist(),col,smoothstep(.0,.045,p.y));
   if(p.y<.06&&drop>.012){
    vec2 axis=vec2(cos(p.x*1.15470054),sin(p.x*1.15470054));
    float h=p.y+.403*drop;
    float mountain=.031+.076*(fb(axis*22.)-.48)+.01*sin(19.*axis.y+7.*axis.x);
    float light=fb(axis*36.+h*vec2(17.,-28.));
    float silhouette=smoothstep(-.002,.002,mountain-h)*smoothstep(.0,.042,h);
    vec3 ridge=mix(vec3(.636,.429,.612),vec3(.307,.489,.72),chill);
    ridge+=shine*.41*glow+.178*(light-.5);
    col=mix(col,mix(ridge,vec3(.178,.185,.412),night),silhouette*.35*smoothstep(.013,.089,drop));
   }
  }
  col+=.005*(n(screen*1217.)-.5);
  return col;
 }
 void main(){
  vec3 ray=normalize(skyRay);
  vec2 p=.8660254*vec2(atan(ray.x,-ray.z+1.e-8),ray.y/max(.001,length(ray.xz)));
  // Each side of the south join needs continuous screen derivatives:
  // even feathering two colours won't repair the wrong mip in a 2x2
  // fragment quad. Unwrap *before* sampling the paint and all the noise.
  const float turn=5.44139809;
  const float edge=2.45;
  vec2 east=vec2(p.x< -2.?p.x+turn:p.x,p.y);
  vec2 west=vec2(p.x>2.?p.x-turn:p.x,p.y);
  float yaw=p.x*1.15470054;
  float u=.5+p.x*(2./turn)+.009*sin(3.*yaw+clock*.022)+.000461*clock;
  float h=p.y*(1.28+.159*cos(yaw+1.4)+.058*sin(4.*yaw))+.053*cos(yaw*3.+clock*.019);
  vec3 bank=vec3(0.);
  // Fold the two reflected widths into a continuous coordinate.
  if(paintLoaded>.5&&p.y>0.&&p.y<1.19)
   bank=texture2D(cirrus,vec2(1.-abs(mod(u,2.)-1.),1.-h)).rgb;
  vec3 col;
  if(abs(p.x)>edge){
   col=mix(panorama(east,ray,bank,h),panorama(west,ray,bank,h),
           smoothstep(edge,turn-edge,east.x));
  }else col=panorama(p,ray,bank,h);
  gl_FragColor=vec4(col,1.);
 }`});
 // The water remains opaque to the world. Draw only the animals into a
 // small transparent layer, then refract that layer under the real ripples.
 const swimmers=new T.Scene(),pool=new T.WebGLRenderTarget(1,1,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const under={value:null},swimming={value:0};
 const eyePoint=new T.Vector3(),oldClear=new T.Color();
 function drawPool(renderer,lens){
  swimming.value=0;
  if(lens!==camera||!swimmers.children.some(o=>{
   if(!o.visible)return false;
   const q=eyePoint.copy(o.position).applyMatrix4(camera.matrixWorldInverse);
   if(q.z>6||q.z< -104)return false;
   const radius=2*o.scale.x;
   return abs(q.y)<radius-q.z&&abs(q.x)<radius-q.z*camera.aspect*.68;
  }))return;
  const scale=min(.8,1040/w,700/h),W=max(1,round(w*scale)),H=max(1,round(h*scale));
  if(pool.width!==W||pool.height!==H)pool.setSize(W,H);
  const target=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
  renderer.getClearColor(oldClear);renderer.setClearColor(0,0);
  renderer.setRenderTarget(pool);renderer.render(swimmers,camera);
  renderer.setRenderTarget(target);renderer.setClearColor(oldClear,alpha);
  swimming.value=mode==='home'?2:1;under.value=pool.texture;
 }
 const water=new T.ShaderMaterial({uniforms:{...U,under,swimming},vertexShader:`
 varying vec3 world;
 varying vec4 clip;
 void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*(modelViewMatrix*vec4(position,1.));
  gl_Position=clip;
 }`,fragmentShader:common+`
 uniform sampler2D reflection,reflectedDepth,reefs,banks,under;
 uniform float swimming;
 uniform vec3 lagoon;
 uniform vec2 clipRange;
 uniform vec4 skimmer;
 uniform float skim,planeHigh;
 uniform vec2 chartOffset;
 varying vec3 world;
 varying vec4 clip;
 void main(){
  vec2 uv=clip.xy/clip.w*.5+.5;
  float depth=length(world-cameraPosition);
  vec2 pos=world.xz;
  vec2 seaPos=pos+chartOffset;
  vec2 p=seaPos*vec2(.63,1.07);
  float t=clock*.538;
  vec2 w=texture2D(grain,(p+vec2(.62*t,t))/256.).rg-.5;
  vec2 ripple=texture2D(grain,(p*vec2(2.3,3.6)+vec2(-t,.87*t))/256.).gb-.5;
  vec2 fine=texture2D(grain,(p*vec2(6.,9.)-t)/256.).br-.5;
  vec2 swell=vec2(sin(seaPos.x*1.12+seaPos.y*.67-t*1.95),cos(seaPos.y*2.91+seaPos.x*.97+t*2.673));
  vec2 wave=(w*.51+ripple*.391+fine*.19+swell*.139)*(1.+storm*.294);
  float shade=occlusion(world);
  float rough=mix(.032,.001,smoothstep(3.,92.,depth))*(1.+gust*.38);
  vec2 distort=wave*rough*vec2(.67/ratio,1.);
  vec2 below=vec2(uv.x,1.-uv.y);
  // Reconstruct the distance to a reflected surface at this very pixel.
  // A reflection that meets the waterline is a bank. Displace the foam
  // in world coordinates so it breaks around the rocks as the tide recedes.
  float raw=texture2D(reflectedDepth,below).x;
  float gap=clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,raw)-clip.w;
  // Fade out inside the reflected shallows, before the seabed clips.
  // A steep viewing angle used to turn the last depth sample into a
  // hard cyan rim. Measure separation vertically for overhead views.
  float shallows=abs(gap)*clamp(abs(cameraPosition.y)/max(clip.w,.01),.28,1.35);
  float shore=1.-smoothstep(.018,.32,shallows);
  // Opaque watercolour base. Reflections tint broken patches rather than
  // mirroring every landmark and cloud all the way to the camera.
  float near=1.-smoothstep(5.,95.,depth);
  vec2 waterUV=below+distort*(1.-.52*shore);
  vec3 image=texture2D(reflection,waterUV).rgb;
  vec3 deep=mix(vec3(.021,.277,.493),vec3(.023,.109,.254),night);
  vec3 top=mix(vec3(.032,.589,.681),vec3(.062,.259,.392),night);
  vec3 blue=mix(deep,top,.36+.19*chill+.21*near);
  vec2 longWave=vec2(.89*p.x+.073*p.y,.16*p.x+.498*p.y);
  longWave+=vec2(swell.y*.19+wave.x*.29,swell.x*.27+wave.y*.48);
  float film=fb(longWave*.52+vec2(1.87,wave.x*.24+t*.26));
  float rippleLight=wave.y+.39*wave.x;
  float turn=sin(longWave.x*.7+t*.88)*.33;
  float swash=n(vec2(longWave.x*1.05+t*.31,longWave.y*2.17+turn+wave.y*.54+t*.83));
  float roll=film*.43+swash*.34+n(longWave*vec2(.74,4.5)+vec2(turn,t))*.23+wave.y*.19;
  float deepBand=smoothstep(.28,.56,roll);
  float ripples=smoothstep(.54,.59,roll);
  float curl=smoothstep(.66,.71,roll);
  float whitecap=smoothstep(.704,.748,roll+.063*wave.x)*(1.-smoothstep(25.,84.,depth)*.56);
  vec3 col=blue*(.77+.27*deepBand+.27*(film-.5));
  float daylight=1.-.69*night;
  col+=daylight*vec3(.027,.129,.123)*ripples*(.34+.66*near);
  col+=daylight*vec3(.094,.188,.19)*curl;
  col+=daylight*vec3(.23,.42,.38)*smoothstep(.67,.78,curl)*smoothstep(.38,.63,film);
  col=mix(col,image,(.085+.078*(1.-near)+.067*deepBand+.086*night)*(1.-.38*storm));
  // Lanterns and amber windows break into moving, gold-flecked trails.
  // Only reflected lights can seed a trail, never the glider's wingtips.
  if(bay>.5){
   vec3 trail=vec3(0.);
   for(int j=0;j<4;j++){
    float s=float(j);
    vec2 offset=vec2(wave.x*.014*s,.015*s*(1.+.58*roll));
    vec3 pane=texture2D(reflection,waterUV+offset).rgb;
    float amber=smoothstep(.73,.97,pane.r)*smoothstep(.17,.48,pane.r-pane.b);
    float jade=smoothstep(.77,.99,pane.g)*smoothstep(.14,.45,pane.g-pane.r);
    trail+=(vec3(1.,.53,.16)*amber+vec3(.21,.91,.87)*jade)*(1.-s*.19);
   }
   col+=trail*(.29+.71*night)*(.215+.27*deepBand)*(.47+.56*swash);
  }
  col+=vec3(.014,.09,.13)*chill*near;
  col=mix(col,col*vec3(.525,.722,.91)+vec3(.024,.064,.132),storm);
  vec3 gleamRay=normalize(world-cameraPosition);
  gleamRay.y=-gleamRay.y;
  vec3 acrossSun=normalize(vec3(-sunDir.z,0.,sunDir.x));
  float dx=dot(gleamRay,acrossSun)+wave.x*.24+(roll-.5)*.19;
  float dy=gleamRay.y-sunDir.y+wave.y*.19;
  float glint=exp(-abs(dx)*11.-dy*dy*5.)*smoothstep(.25,.85,dot(gleamRay,sunDir))*shadowFade*(1.-shade*.89)*(1.-.75*storm);
  float glass=smoothstep(.14,.43,rippleLight+.36*(swash-.48));
  col+=solar()*glint*(.083+.71*glass+.204*curl);
  float spark=smoothstep(.641,.747,roll+.16*rippleLight);
  col+=glint*vec3(.94,.794,.396)*spark;
  col+=solar()*smoothstep(.42,.552,rippleLight)*.213;
  col*=mix(vec3(1.),vec3(.43,.645,.795),shade*.66);
  col+=whitecap*vec3(.475,.656,.699)*(.66+.39*storm)*daylight;
  if(bay>.5){
   vec2 land=vec2(pos.x-6.,-pos.y-35.);
   float inside=1.-smoothstep(465.,508.,max(abs(land.x),abs(land.y)));
   float bank=texture2D(banks,(land+514.)/1024.).r*28.33;
   float sand=inside*(1.-smoothstep(.42,12.,bank+2.7*(film-.53)+wave.x));
   float pool=inside*(1.-smoothstep(6.,19.,bank));
   vec3 mineral=mix(vec3(.075,.695,.598),vec3(.199,.72,.805),chill);
   mineral=mix(mineral,vec3(.12,.314,.471),night);
   vec3 gravel=mineral*(.86+.32*film+.09*swash)+vec3(.095,.071,.035);
   col=mix(col,gravel*(1.-.34*shade),.59*sand);
   float caustic=1.-smoothstep(.0,.077,abs(film+swash*.31-.66));
   col+=vec3(.14,.23,.17)*caustic*sand*daylight*(1.-shade);
   col+=vec3(.008,.061,.031)*pool;
   float streak=1.-smoothstep(.01,.061,abs(n(seaPos*vec2(2.8,.73)+wave*.63+vec2(0.,t))-.63));
   col+=vec3(.46,.73,.71)*streak*smoothstep(.45,.67,roll)*near*(.15+.31*sand);
  }
  // A moving pool of shade gives a constant height reference on low passes.
  vec2 shadowPoint=pos-skimmer.xy+sunDir.xz*planeHigh*.47;
  float penumbra=1.-smoothstep(.26,1.02,length(shadowPoint*vec2(.86,1.13))/(1.+planeHigh*.09));
  col*=1.-.37*penumbra*(1.-smoothstep(2.,11.,planeHigh))*roaming*shadowFade;
  if(shore>.01&&depth<86.){
   float tide=.071*sin(clock*1.35+seaPos.x*.66-seaPos.y*.34);
   float bubbles=fb(seaPos*4.1+wave*.62-clock*.47);
   float edge=shallows-.109-tide-.11*(bubbles-.5)-.04*wave.x;
   float lace=(1.-smoothstep(.009,.067+depth*.0006,abs(edge)))*smoothstep(.27,.71,bubbles+.16*wave.y);
   float fade=shore*(1.-smoothstep(32.,86.,depth));
   vec3 jade=mix(vec3(.121,.569,.622),vec3(.035,.208,.292),night);
   col=mix(col,jade*(.79+.32*film-.21*shade),.48*fade);
   vec3 milk=mix(vec3(.78,.977,.908),vec3(.245,.47,.596),night);
   col=mix(col,milk,fade*(.105+.58*lace)*(.92-.37*shade));
  }
  if(skim>.001&&depth<34.){
   vec2 d=pos-skimmer.xy;
   float along=-dot(d,skimmer.zw);
   float across=abs(dot(d,vec2(-skimmer.w,skimmer.z)));
   float arc=across-.36-.478*along+.114*wave.y;
   float spread=smoothstep(.015,.91,along)*(1.-smoothstep(1.7,7.7,along));
   float crest=1.-smoothstep(.0,.21+max(0.,along)*.052,abs(arc));
   float foam=(1.-smoothstep(.0,.27,abs(arc+.48)))*(.54+.45*sin(12.*along-clock*15.));
   col=mix(col,vec3(.744,.971,1.),clamp((crest+.49*foam)*spread*skim*(.78+.54*wave.x),0.,1.));
  }
  if(bay>.5&&depth<92.){
   {
    vec2 b=abs(vec2(pos.x-${seaExtent.x}.,-pos.y-${seaExtent.s}.))-vec2(${seaExtent.halfWidth-rimRadius}.,${seaExtent.halfLength-rimRadius}.);
    float rim=abs(length(max(b,vec2(0.)))+min(max(b.x,b.y),0.)-${rimRadius}.);
    float glint=.5+.5*sin((pos.x+pos.y)*3.+wave.x*.4);
    float glow=(1.-smoothstep(.02,.23+depth*.003,rim))*(.25+.58*glint);
    col=mix(col,vec3(1.,.79,.317),(glow+.09*(1.-smoothstep(.1,1.1,rim)))*(1.-smoothstep(38.,90.,depth)));
   }
   // Sunlight on submerged sandbars, with a fine broken edge of sea foam.
   float shoal=texture2D(reefs,(vec2(pos.x,-pos.y-35.)+513.)/1024.).r*23.1818;
   float edge=shoal+fb(pos*.44)*2.5+wave.y*.48;
   float sand=1.-smoothstep(6.,16.,edge);
   float thread=abs(sin(edge*2.32-t*1.65+fb(pos*.89)*1.62));
   float lace=1.-smoothstep(.04,.27,thread);
   float pool=pow(max(0.,1.-abs(fb(pos*2.+wave.xy+clock*.16)-.51)*6.),3.);
   float visibility=sand*(1.-smoothstep(55.,92.,depth))*(1.-shade*.58);
   col=mix(col,mix(lagoon,vec3(.02,.419,.685),night),visibility*.66);
   col+=visibility*vec3(.51,.85,.74)*(.24*lace+.12*pool);
  }

  if(swimming>.5&&depth<100.){
   // Refraction stays anchored to the moving surface. The sun paints
   // thin caustics across indigo backs and picks out the lighter fins.
   float dawn=swimming-1.;
   vec2 rayUV=uv+distort*(.47-.16*dawn);
   vec4 ray=texture2D(under,rayUV);
   // Let light from the fins scatter through the top metre of water.
   float halo=textureLod(under,rayUV,3.6).a*.41+textureLod(under,rayUV,4.93).a*.59;
   col+=vec3(.015,.327,.34)*max(0.,halo-.47*ray.a)*(.71+.56*night+1.48*dawn)*(1.-smoothstep(42.,89.,depth));
   if(ray.a>.003){
    float veil=ray.a*(1.-smoothstep(54.,100.,depth));
    vec3 skin=ray.rgb/max(.01,ray.a);
    float dapple=pow(max(0.,1.-abs(.51-ripple.r*.25-w.r-.5)*4.),4.);
    float caustic=pow(.5+.5*sin(seaPos.x*4.7+seaPos.y*3.3+t*3.4+wave.x*5.),6.);
    vec3 blue=mix(vec3(.037,.24,.47),vec3(.016,.073,.265),night);
    vec3 lit=skin*vec3(.58,1.,1.09)*(.79+.44*night+.21*caustic);
    lit+=vec3(.36,.95,1.)*(.21*dapple+.12*caustic+.11*night);
    lit=mix(lit,blue,.16+.12*shade);
    lit+=dawn*(vec3(.094,.285,.25)+skin*.57);
    col=mix(col,lit,veil*(.747-.19*shore-.122*caustic));
   }
  }
  col+=wishLight(world);
  col=mix(col,mist(),smoothstep(74.+16.*bay,228.+49.*bay,depth));
  gl_FragColor=vec4(col,1.);
 }`});
 const surface=new T.BufferGeometry();
 surface.setAttribute('position',new T.Float32BufferAttribute([-540,0,530,540,0,530,540,0,-530,-540,0,-530],3));
 surface.setIndex([0,1,2,0,2,3]);
 const sea=new T.Mesh(surface,water),skyDome=new T.Mesh(new T.PlaneGeometry(2,2),sky);
 // Water must already be in the depth buffer when the far canopy blends
 // over it. Otherwise a shoreline stays bare until a tree writes depth.
 skyDome.frustumCulled=false;skyDome.renderOrder=-10;sea.renderOrder=.7;
 // Give rolling stock its own moving paint coordinates. Lighting keeps
 // the world sun and the shadows of the valley, never the cliff strata.
 function enamel(){
  const mat=new T.ShaderMaterial({
   uniforms:U,vertexColors:true,side:T.DoubleSide,alphaToCoverage:true,
   vertexShader:`
    attribute float masonry;attribute vec4 bevel;
    uniform float clock,salute,focusTea;
    varying vec3 pigment,local,N,P,inlay;varying vec4 border;
    void main(){
     local=position;border=bevel;
     vec3 norm=normal;
     if(masonry==48.){
      // Duck courteously out of the actual flight envelope. Evaluate
      // distance once per vertex from the writing desk's local pivot.
      vec3 sill=(modelMatrix*vec4(-1.45,1.88,.81,1.)).xyz;
      float bow=(1.-step(.5,focusTea))*(1.-smoothstep(.48,1.29,distance(cameraPosition,sill)));
      float time=${quiet?'0.':'clock'};
      float hello=.5+.5*sin(1.83*time);
      hello=hello*.31+salute*1.65;
      if(masonry==48.)local.yz+=vec2(.071,.036)*hello;
      local.y+=.007*hello;
      local.x-=.195*bow;local.z-=.102*bow;
     }
     P=(modelMatrix*vec4(local,1.)).xyz;
     N=normalize(mat3(modelMatrix)*norm);pigment=color;inlay=vec3(bevel.xy,masonry);
     if(masonry==48.)inlay.xy=position.xz-vec2(-1.25375,.68176);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
    }`,
   fragmentShader:common+paintGLSL+finishGLSL+coastGLSL+`
    varying vec3 pigment,local,N,P,inlay;varying vec4 border;
    void main(){
     float coverage=coastCoverage(canopyWeight);
     vec3 eye=cameraPosition-P;
     float d=length(eye);eye=normalize(eye);
     vec3 normal=normalize(N)*sign(dot(N,eye));
     vec3 light=normalize(sunDir+vec3(0.,.18,0.));
     float shade=occlusion(P+normal*.034);
     float key=floor(inlay.z+.5);
     float brass=key==41.?1.:key==0.?smoothstep(.77,.96,pigment.r)*smoothstep(.29,.51,pigment.g):0.;
     float lamp=key==42.?1.:key==0.?smoothstep(.96,1.,pigment.r)*smoothstep(.78,.94,pigment.g):0.;
     // Work from carriage-space grain so the train never slides through
     // its texture. Project first, then bend the normal for every light.
     float soft=1.-smoothstep(7.,26.,d);
     vec3 L=abs(normal);
     vec2 st=vec2(local.x+local.z*.88,local.y+local.z*.74);
     float scratch=n(st*vec2(31.,207.))-.5;
     float brush=fb(st*vec2(11.,37.))-.5;
     vec3 base=pow(max(pigment,vec3(0.)),vec3(.609));
     bool printFace=key>=20.&&key<38.;
     float nap=.00043;
     if(printFace)base=mix(vec3(.36,.204,.14),base,paintLoaded);
     if(paintLoaded>.5){
      if(printFace){
       vec3 plate=pigmentAt(key-20.,inlay.xy);
       if(key==20.||key==21.||key==25.||key==27.||key==28.)
        brass=.61*smoothstep(.21,.61,plate.r-plate.b)*smoothstep(.31,.78,plate.g);
       base=plate*base;
       nap=key==26.?.0016:.0028;
      }else if(key==43.||key==40.||key==44.||key==46.||key==47.){
       vec2 uv=L.y>.65?local.xz:L.x>.68?vec2(local.z,-local.y):vec2(local.x,-local.y);
       // Keep the damask continuous across the curved edge of the seat.
       if(key==46.)uv=vec2(local.x+.24*local.y,local.z+.37*local.y);
       if(key==47.)uv=vec2(local.z+local.x*.61,local.y+.32*local.x);
       bool cloth=key==44.||key==46.||key==47.;
       vec3 fleck=pigmentAt(key==40.?9.:key==43.?13.:4.,uv*(cloth?2.41:1.32));
       base=key==40.?fleck*vec3(.83,.71,.67):key==43.?fleck*vec3(.86,.72,.73):fleck;
       nap=cloth?.0047:key==40.?.0019:.00091;
      }
     }
     float height=inkValue(base)*nap+scratch*.000073+brush*.00027;
     vec3 fillet=rollEdge(normal,P,border,1.-smoothstep(11.,43.,d));
     normal=raised(fillet,P,height,soft);
     float up=.5+.5*normal.y;
     float rim=pow(clamp(1.-abs(dot(normal,eye)),0.,1.),3.);
     float gloss=max(0.,dot(normal,normalize(eye+light)));
     vec3 refl=reflect(-eye,normal);
     float window=smoothstep(-.28,.24,refl.y)*(.47+.53*smoothstep(.11,.19,refl.y));
     float spec=(.31*pow(gloss,12.)+.73*pow(gloss,61.))*(1.-shade);
     float sun=max(0.,dot(normal,light))*(1.-.85*shade)*(1.-night);
     float warm=(1.-smoothstep(.728,.875,abs(local.z)))*(1.-smoothstep(2.13,2.32,abs(local.x)))*smoothstep(.916,1.04,local.y);
     float cabin=warm*(1.-smoothstep(2.64,2.91,local.y));
     float pool=.62+.28*cos(local.x*4.333)+.09*cos(8.666*local.x);
     vec3 outside=mix(vec3(.58,.71,.95),vec3(1.,.973,1.),up)*(.78+.26*up)+solar()*.57*sun;
     outside*=mix(vec3(1.),vec3(.47,.57,.89),night*.77+shade*.18);
     vec3 bounce=vec3(1.02,.716,.55)*(.76+.41*pool)+vec3(.25,.236,.32)*up;
     float sill=exp(-6.*abs(abs(local.z)-.74))*smoothstep(1.13,1.61,local.y);
     vec3 col=base*mix(outside,bounce+vec3(.21,.109,.021)*sill,cabin);
     col+=vec3(.078,.142,.182)*(rim*.62+window*.37+.087*up)*(1.-.88*cabin);
     col+=cabin*(.186*(normal.y-.26)+.131*dot(normal,normalize(vec3(-.43,.19,.8))))*base;
     col+=cabin*vec3(.051,.021,.009)*pool+solar()*(spec*.144+.017*sun);
     float glint=.51+.37*cos(9.*refl.y+refl.x*2.)+.12*cos(local.x*9.+refl.z*3.);
     vec3 metal=mix(vec3(.49,.222,.082),vec3(1.,.756,.351),.23+.41*glint+.31*window+.05*up);
     metal+=vec3(1.,.89,.59)*(.35*rim+.58*spec+.17*sun+.25*pow(glint,8.));
     metal*=.69+.17*up+.13*pool+.11*sin(15.*refl.y+2.*local.y);
     col=mix(col,metal,brass);
     float lampFalloff=exp(-3.2*abs(local.y-2.48))*pool;
     col*=1.-cabin*(.171+.108*cos(4.33*local.x+3.14));
     col+=cabin*vec3(.49,.252,.063)*lampFalloff;
     if(key==29.||key==40.){
      float stripe=exp(-6.7*abs(sin(local.x*2.167+refl.x*.36)));
      col+=cabin*vec3(.28,.152,.02)*stripe*max(0.,normal.y);
     }
     col*=1.+soft*(.104*scratch+.147*brush);
     // Deepen the recess behind the traveller. Interior gold picks up
     // warm local light while the sky reflection stays cool outside.
     if(key==41.)col*=.69+.29*glint+.23*up;
     if(key==0.&&lamp<.01)col*=.86;
     // Shadows cast by the luggage rack and by the flange over the sill.
     float cornice=smoothstep(.75,.94,abs(local.z))*exp(-16.*abs(local.y-2.608));
     col*=1.-.26*cornice-.18*warm*exp(-14.*abs(local.y-1.04))*smoothstep(.2,.36,abs(local.z));
     col=mix(col,vec3(1.,.81,.406)+vec3(.31,.206,.253)*up,lamp);
     if(key==48.){
      vec2 bowl=inlay.xy;
      float az=atan(bowl.y,bowl.x),rad=length(bowl);
      float lit=.56+.41*sin(az+.67)+.28*normal.y;
      float glaze=pow(max(.0,cos(3.*az-2.7)),33.)+.54*pow(max(.0,sin(az*4.-.3)),62.);
      float edge=pow(.5+.5*cos(az*6.+clock*1.3),23.);
      float floral=.64+.29*sin(14.*az+rad*310.)+.2*cos(az*5.);
      col=pigment*mix(vec3(.65,.541,.612),vec3(1.13,.972,.805),lit);
      if(pigment.b>pigment.r){
       col=mix(vec3(.041,.113,.23),vec3(.16,.37,.61),floral)*lit;
       col+=vec3(.823,.63,.24)*smoothstep(.82,.94,cos(az*24.+rad*100.));
      }else if(pigment.r<.78){
       col=mix(vec3(.295,.053,.022),vec3(.942,.465,.095),smoothstep(.009,.069,rad));
       col+=.27*edge+.14*sin(374.*rad-3.3*clock)*smoothstep(.051,.067,rad);
      }else if(pigment.b<.51){
       col=vec3(1.,.694,.224)*(.39+.46*lit+.34*sin(7.*az)+glaze+.46*edge);
      }else{
       float sprig=rad-.067-.00091*cos(az*7.);
       col=mix(col,vec3(.033,.161,.265),.92*smoothstep(.04,.23,cos(az*28.))*(1.-smoothstep(.0003,.0017,abs(sprig))));
      }
      col+=vec3(1.,.913,.68)*(.22*glaze+.103*rim+.053*pool);
     }
     col+=wishLight(P);
     float air=1.-exp(-max(0.,d-9.)*(.0061+.004*storm));
     vec3 fade=mix(vec3(.46,.53,.71),mist(),.42+.58*smoothstep(64.,207.,d));
     gl_FragColor=vec4(mix(col,fade,mix(air,1.,smoothstep(162.,208.,d))),coverage);
    }`
  });
  mat.defaultAttributeValues={...mat.defaultAttributeValues,masonry:[0],bevel:[0,0,0,0]};
  return mat;
 }
 function material(unlit=false,alpine=false){
  const paint=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,alphaToCoverage:true,uniforms:U,vertexShader:common+`
   uniform float rasterHeight;
   ${unlit?'uniform float paperDistance;':''}
   attribute float masonry;varying vec3 masonryCoord;
   attribute vec4 bevel;varying vec4 roundover;
   attribute vec2 site;varying vec2 siteData;
   varying vec3 colour,positionW,normalW;varying float paintKind;
   void main(){
    vec3 local=position;
    siteData=site;
    ${!unlit&&!alpine?`if(masonry==69.){
     float reach=bevel.x;
     float ripple=clock*3.57-7.28*reach+position.y*.67;
     local.z+=reach*(.162*sin(ripple)+.112*sin(ripple*1.72)+gust*.16);
     local.y+=reach*(.083*cos(ripple+.3)+.044*sin(2.03*ripple));
    }`:''}
    ${unlit?`if(masonry>6.5&&masonry<8.5){
     float u=max(0.,local.x+6.);
     float bend=clock*3.15-u*3.36+masonry*1.77;
     local.y+=u*(.057*sin(bend*.56)+.039*cos(bend)-.035);
     local.z+=u*(.14*sin(bend)+.054*sin(bend*.53)+.19*gust);
    }`:''}
    vec4 wp=modelMatrix*vec4(local,1.);
    // The Swoop projection moves the paper along each view ray. Shade
    // the foil, folds and shadows at their original physical distance.
    ${unlit?'if(masonry<-.5)wp.xyz=mix(cameraPosition,wp.xyz,paperDistance);':''}
    vec3 norm=normalize(mat3(modelMatrix)*normal);
    // Mirrored stalls share the same sun-facing side of the cloth.
    if(masonry==96.&&norm.y<0.)norm=-norm;
    roundover=bevel;paintKind=masonry;positionW=wp.xyz;normalW=norm;masonryCoord=vec3(${unlit?"position.xz":"position.xy"},masonry>1.5?0.:masonry);
    if(masonry>85.5&&masonry<88.5)roundover.x*=bevel.z;
    if(masonry>9.5||masonry==1.||masonry==4.||masonry==3.){
     vec3 a=abs(normal);
     masonryCoord.xy=a.y>.71?position.xz:vec2(a.x>a.z?position.z:position.x,-position.y);
     // A turned post stores its bearing and repeat count in the two
     // face bytes. Boxes keep their bevel widths and planar coordinates.
     if((masonry==19.||masonry==38.||masonry==39.)&&bevel.y>0.&&max(bevel.z,bevel.w)==0.){
      float u=bevel.x*(255.*bevel.y);
      masonryCoord.xy=masonry==19.?vec2(-position.y,u/.53):vec2(u/.224,-position.y);
     }
    }
    if(masonry==30.||masonry==34.)masonryCoord.xy=position.xz;
    if(masonry==9.)masonryCoord=position;
    vec3 toSun=sunDir;
    float sunlit=max(0.,dot(norm,toSun));
    if(${!unlit?'true':'false'})sunlit=.91*pow(sunlit,.78)+.09*smoothstep(0.,.8,sunlit);
    float up=.5+.5*norm.y;
    float backlight=pow(1.-abs(dot(norm,normalize(cameraPosition-wp.xyz))),3.);
    vec3 lit=mix(vec3(.27,.198,.45),vec3(1.,.956,.984),up);
    lit=mix(lit,mix(vec3(.215,.193,.425),vec3(.475,.614,.941),up),night);
    vec3 a=color*lit+solar()*color*sunlit*.62+solar()*(.049*backlight+.015*sunlit);
    a*=mix(.46,1.,smoothstep(-.2,1.76,wp.y));
    // Old golden fittings share this material with cream plaster.
    // Only the warm metal gets the extra radiance on the night side.
    if(masonry<10.5)a+=step(.976,color.r)*step(.61,color.g)*color*(.41+.67*night)*
      (1.-smoothstep(.56,.94,night)*smoothstep(.36,.58,color.b));
    if(${unlit?'true':'false'})a=color*(.79+.203*up)+.066*sunlit*solar()+.066*backlight*solar();
    float dist=length(cameraPosition-wp.xyz);

    colour=masonry==86.||masonry==9.?color:a;
    ${alpine?'vec4 view=viewMatrix*wp;':'vec4 view=modelViewMatrix*vec4(local,1.);'}
    ${!alpine&&!unlit?`if(masonry==92.){
     // Preserve the centre of a hanger when its width falls below a
     // pixel. Limit the optical correction as the bridge fades into fog.
     float width=bevel.w*.255;
     float pixel=-2.*view.z/(projectionMatrix[1][1]*rasterHeight);
     float widen=clamp(.96*pixel-width,0.,width*.85);
     view.xyz+=mat3(modelViewMatrix)*((bevel.xyz*255.-128.)*(widen/170.));
     paintKind=19.;
    }`:''}
    gl_Position=projectionMatrix*view;
   }`,fragmentShader:common+paintGLSL+finishGLSL+barkGLSL+roofWearGLSL+coastGLSL+`
    uniform vec3 horizon;
    uniform float trackPass;
    uniform vec4 cars[3];
    varying vec3 colour,positionW,normalW,masonryCoord;varying float paintKind;
    varying vec4 roundover;
    // Coverage of a painted stripe inside one pixel. Integrate both
    // sides together so a distant stripe loses contrast, not thickness.
    float strokeCoverage(float offset,float radius,float footprint){
     float t=.5*footprint;
     return clamp((min(t,offset+radius)-max(-t,offset-radius))/footprint,0.,1.);
    }
    vec3 wovenCloth(vec3 dye,float kind,vec4 cut,float d){
     vec2 st=cut.xy;
     bool flag=kind==97.,roof=kind==96.;
     vec2 uv=st*vec2(.76,roof?2.7:flag?.91:.34)+cut.w*vec2(5.2,3.7);
     vec3 print=texture(paintBook,vec3(uv,28.)).rgb;
     float key=floor(siteData.x+.5),zone=floor(key/32.);
     float age=key>0.?mix(cut.z,years(key),.38):cut.z;
     float wash=n(uv*4.7)+.21*n(uv*13.1)-.56;
     vec2 px=clamp(fwidth(st),.001,.45);
     float fine=1.-smoothstep(.021,.128,max(px.x,px.y));
     float edge=min(st.x,1.-st.x)-(flag?.5*st.y:0.);
     float seam=min(edge,roof?.75*(1.-st.y):flag?st.y:.36*(1.-st.y));
     float fw=clamp(fwidth(seam),.001,.35);
     float pleat=st.x+.038*sin(8.*st.y+6.*cut.w);
     float folds=.065*cos(12.566*pleat)+.041*sin(25.13*pleat+.52*st.y);
     float stain=print.g*(.075+.49*age)*(zone==1.?1.58:zone==3.?.48:1.);
     float fibre=(print.r-.59)*.58;
     float gathering=1.-smoothstep(.0,.085+fw,edge);
     float fade=age*smoothstep(.04,.49,wash+.23*st.y);
     vec3 linen=dye*(.96+folds-.24*gathering+paintLoaded*(fibre-.42*stain)+.19*wash);
     // Chalky sun bleaching, darker water spots and occasional broken thread.
     vec3 bleach=zone==2.||zone==4.?vec3(.83,.87,.92):vec3(.92,.76,.58);
     linen=mix(linen,bleach*(.3+inkValue(linen)),fade*(zone==3.?.55:.37));
     float piping=strokeCoverage(seam-.045,roof?.007:.012,fw);
     float stitch=strokeCoverage(seam-.079,.005,fw)*smoothstep(.1,.38,fract(22.*st.y))*fine;
     float fineGold=piping+stitch;
     if(!roof){
      vec2 centre=(st-vec2(.5,flag?.36:.52))*vec2(1.,flag?.77:.41);
      float ray=max(abs(centre.x),abs(centre.y))+2.48*min(abs(centre.x),abs(centre.y));
      float rosette=1.-smoothstep(.108-fw,.12+fw,ray);
      float frame=abs(centre.x)+abs(centre.y);
      fineGold=max(fineGold,rosette+strokeCoverage(frame-.158,.009,fw));
     }else{
      fineGold+=strokeCoverage(st.y-.897,.004,px.y);
     }
     vec3 thread=mix(vec3(.998,.732,.312),vec3(.46,.253,.124),smoothstep(.28,.65,inkValue(dye)));
     float gleam=(.73-.34*night)+.29*inkValue(dye);
     linen=mix(linen,thread*gleam,clamp(fineGold,0.,1.)*((roof?.62:.9)-.37*stain)*(1.-smoothstep(.055,.21,fw)));
    // An occasional hand-stitched repair on the most exposed canvas.
    if(roof&&age>.78&&cut.w>.47){
     vec2 delta=(st-vec2(.35+.28*cut.w,.29+.35*fract(cut.w*4.7)))*vec2(1.,3.);
     vec2 a=abs(delta+.12*vec2(delta.y,-delta.x));
     float rim=max(a.x,a.y),w=clamp(fwidth(rim),.002,.2);
     float repair=1.-smoothstep(.137-w,.137+w,rim);
     float tack=strokeCoverage(rim-.112,.008,w)*smoothstep(.12,.38,fract(18.*(a.x+a.y)))*fine;
     linen=mix(linen,linen*.77+thread*(.084+.52*tack),repair*(1.-smoothstep(.04,.17,w)));
    }
    return mix(dye,linen,1.-smoothstep(40.,94.,d));
    }
    // Rain runs down the grain. Use the same two noise reads and filtered
    // crack plate to break up both the paint and the rounded edge normal.
    vec3 weathered(vec3 base,float kind,vec2 plane,inout vec4 bevel,float d){
     bool metal=kind==89.||kind==87.||kind==84.;
     bool timber=kind==19.||kind==4.||kind==94.||kind==46.||kind==47.||kind==90.||kind==66.||kind==67.;
     bool stone=kind==1.||kind==38.||kind==39.;
     bool plaster=kind>=11.&&kind<=14.;
     if(!(metal||timber||stone||plaster||kind==88.))return base;
     float key=floor(siteData.x+.5),zone=floor(key/32.),age=years(key);
     bool damp=zone==1.||zone==2.;
     bool turned=kind==87.||kind==88.;
     vec2 p=turned?vec2(bevel.x/max(.001,bevel.z)*2.,bevel.y):plane*(metal?.87:timber?.49:.182);
     p+=vec2(.629,.37)*key;
     vec3 wash=texture2D(grain,(p*1.36+kind)/256.).rgb;
     vec3 run=texture2D(grain,p*vec2(17.,2.8)/256.).rgb;
     vec3 print=pigmentAt(28.,p+.035*wash.rg);
     float near=1.-smoothstep(29.,91.,d);
     float erode=.43*wash.r+.37*run.g+.2*run.r+.28*print.g;
     float patchiness=smoothstep(.36,.74,erode);
     float ground=key>0.?(1.-smoothstep(.15,1.76,(siteData.y-16.)*.125+.93*(erode-.5)))*(1.-abs(normalW.y)):0.;
     // A fixed afternoon aspect keeps the sun-bleaching in place at night.
     float sunny=clamp(.5+dot(normalW,vec3(.34,.46,.33)),0.,1.);
     float water=(damp?.95:zone==3.?.21:.57)*(.24+.76*age)*(.52*patchiness+.58*print.g+.64*ground);
     float chip=0.,lip=0.;
     if(!turned&&min(bevel.z,bevel.w)>0.){
      bevel.zw*=1.+near*age*(1.76*patchiness-.33);
      vec2 edge=min(bevel.xy,1.-bevel.xy)/bevel.zw;
      float q=min(edge.x,edge.y);
      float cut=q-age*(.43+1.68*patchiness);
      chip=(1.-smoothstep(-.26,.23,cut))*smoothstep(.25,.81,erode)*(.28+.72*age);
      lip=1.-smoothstep(.01,.36,abs(cut-.34));
     }
     float light=.13+.88*inkValue(base);
     float chalk=age*(.16+.84*sunny)*smoothstep(.28,.81,wash.b);
     vec3 worn=base*(1.-.24*water-.12*lip*age);
     if(metal){
      worn=mix(worn,vec3(.19,.63,.52)*light,.8*smoothstep(.16,.67,water));
      worn+=vec3(.43,.31,.16)*light*chip;
     }else if(timber){
      float scuff=chip+.48*age*print.b+.37*age*smoothstep(.73,.87,erode);
      worn=mix(worn,vec3(1.32,.84,.52)*light,min(.91,scuff));
      worn=mix(worn,vec3(1.02,.91,.83)*light,.41*chalk+.18*water);
     }else{
      float loss=erode+.28*age+.13*ground+.13*print.b;
      float flake=smoothstep(.94,1.01,loss);
      float rim=smoothstep(.89,.94,loss)-flake;
      worn*=1.-(.08+.55*age)*print.b-.14*ground;
      worn+=light*vec3(1.,.89,.71)*(.19*rim+.15*chalk);
      worn=mix(worn,(plaster?vec3(.81,.498,.34):vec3(.63,.51,.45))*light,.79*max(chip,flake));
      if(zone<2.)worn=mix(worn,vec3(.47,.64,.32)*light,.68*smoothstep(.36,.86,water+.16*run.b-.1*sunny));
      if(zone==2.)worn+=vec3(.22,.25,.24)*light*ground*smoothstep(.2,.6,erode);
     }
     if(zone==3.)worn=mix(worn,light*vec3(1.26,.91,.57),.37*ground+.24*chalk);
     if(zone==4.)worn+=light*vec3(.27,.35,.46)*patchiness*(.13+.55*ground+.38*chip);
     return mix(base,worn,near);
    }
    void main(){
     if(cameraPosition.y<0.&&positionW.y<-.025)discard;
     float visibility=canopyWeight;
     ${alpine?`// Stable roots, rocks, cacti and mushroom caps. Finish
     // well before the nearest point of their plot can be unloaded.
     float reach=distance(horizon.xy,positionW.xz);
     visibility*=1.-smoothstep(96.,162.,reach);`:unlit?'':`
     // Adjacent 64-unit trestles must meet at exactly the same opacity.
     // Finish before the closest end of a span can be streamed out.
     if(trackPass>0.){
      float reach=distance(horizon.xy,positionW.xz);
      visibility*=1.-smoothstep(134.,206.,reach);
     }`}
     float coverage=coastCoverage(visibility);
     if(paintKind>8.5&&paintKind<9.5&&hidesPilot(positionW,gl_FragCoord.xy))discard;
     vec3 col=colour;
     float d=distance(positionW,cameraPosition);
     if(${unlit?'true':'false'}){
      float paper=n(masonryCoord.xy*98.)-.5;
      col+=paper*.029;
      if(abs(paintKind-19.)<.5&&d<64.&&paintLoaded>.5){
       vec3 oak=pigmentAt(24.,masonryCoord.xy*vec2(.32,.53));
       col=mix(col,patina(col,oak,.45,1.26),1.-smoothstep(18.,64.,d));
      }
      col*=mix(vec3(1.),vec3(.764,.838,.982),occlusion(positionW));
      float crease=smoothstep(.87,1.,abs(normalW.y));
      col+=solar()*.038*crease;
      if(masonryCoord.z<-.5){
       vec3 N=normalize(normalW);
       vec3 eye=normalize(cameraPosition-positionW);
       N*=sign(dot(eye,N));
       vec3 L=sunDir;
       float sideLight=.5+.5*dot(N,L);
       float gleam=pow(max(0.,dot(N,normalize(eye+L))),19.);
       float fleck=n(masonryCoord.xy*146.)-.5;
       col=mix(col,colour,.28);
       col*=mix(vec3(.74,.77,.88),vec3(1.23,1.13,1.01),sideLight);
       col=mix(col,col*vec3(.77,.865,1.)+vec3(.045,.054,.095),.75*night);
       col+=solar()*(.244*gleam+.028*fleck);
       // The stationer's foil is printed on the sheet, so it bends with
       // the wing. Reveal the finer engraving only when the eye is near.
       if(d<.149){
        vec2 sheet=vec2(abs(masonryCoord.x),masonryCoord.y+1.52);
        float along=sheet.y;
        float pen=sheet.x-.222*along;
        float aa=clamp(fwidth(pen)*.62,.0005,.025);
        float fillet=abs(pen)-.0037;
        float thread=abs(pen-.016)-.0014;
        float cut=abs(along-.67);
        float rim=abs(pen-.006)+.44*cut;
        float kite=abs(rim-.042)-.003;
        float spark=abs(pen-.006)+.39*cut-.016;
        float lines=max(.048-rim,min(thread,fillet));
        float ink=1.-smoothstep(-aa,aa,min(lines,min(kite,spark)));
        float show=smoothstep(.19,.48,along)*(1.-smoothstep(.065,.148,d));
        vec3 bronze=mix(vec3(.68,.29,.097),vec3(1.,.81,.32),sideLight);
        col=mix(col,bronze+solar()*(.3*gleam+.084*fleck),ink*show*.92);
       }
       // Vellum's four-point star travels on the left wing, even in a bank.
       if(masonryCoord.z< -1.5){
        vec2 p=abs((masonryCoord.xy-vec2(-.49,.45))/vec2(.198,.259));
        float sdf=max(p.x,p.y)+2.34*min(p.x,p.y)-1.;
        float aa=clamp(fwidth(sdf)*.59,.012,.76);
        col=mix(col,vec3(.69,.315,.073),1.-smoothstep(-aa,aa,sdf-.122));
        col=mix(col,vec3(1.,.677,.129)+.137*gleam,1.-smoothstep(-aa,aa,sdf+.044));
       }
      }
     }else if(abs(paintKind-9.)<.5){
      vec3 N=normalize(normalW);
      float light=.49+.51*dot(sunDir,N);
      float shade=occlusion(positionW+.042*N);
      float sun=(1.-shade)*smoothstep(.17,.91,light);
      col=barkPaint(col,masonryCoord,N,light,.43,d);
      col=col*mix(vec3(.56,.6,.62),vec3(1.19,.95,.76),sun)+vec3(.043,.052,.094);
      col*=mix(vec3(1.),vec3(.39,.52,.77),night);
     }else{
      float shade=occlusion(positionW+normalize(normalW)*${alpine?'.158':'.034'});
      // Rotating brass and oak use the wheel's own coordinates. Otherwise
      // the mineral flecks on the town material crawl across every spoke.
      bool rotor=paintKind>83.5&&paintKind<85.5;
      vec2 uv=rotor?masonryCoord.xy:vec2(positionW.x+positionW.z*.746,positionW.y*.72-positionW.z*.682);
      float grains=fb(uv*6.7);
      bool airborne=abs(paintKind-82.)<.5;
      float strata=fb(airborne?vec2(uv.y+.34*uv.x,uv.x*1.56-uv.y*.72)+grains*.44:
       vec2(uv.x*.745,(rotor?uv.y:positionW.y)*4.42+grains*.955));
      col*=.935+grains*.049+strata*.078;
      float stone=1.-smoothstep(.059,.253,max(max(col.r,col.b),col.g));
      float ore=smoothstep(.485,.55,strata*.644+.356*grains);
      float flecks=smoothstep(.588,.741,n(uv*vec2(14.,39.))*.433+grains*.567);
      float scratch=1.-smoothstep(.002,.032,abs(strata-.345));
      col+=stone*.56*((ore-.52)*vec3(.044,.027,.038)+flecks*vec3(.065,.043,.032)+scratch*vec3(.044,.026,.012));
      col+=max(0.,normalW.y)*stone*vec3(.038,.042,.023)*smoothstep(.341,.579,strata);
      // Individual courses of sandstone in the viaduct, chipped at the joints.
      vec2 wall=masonryCoord.xy*vec2(1.23,2.64)+.074*(grains-.5);
      wall.x+=.5*mod(floor(wall.y),2.);
      vec2 joint=abs(fract(wall)-.5);
      float mortar=smoothstep(.406,.497,max(joint.x,joint.y));
      float blocks=n(floor(wall)+.5);
      col*=1.+masonryCoord.z*(.349*(blocks-.5)-.298*mortar)*(1.-paintLoaded);
      col+=masonryCoord.z*(1.-paintLoaded)*smoothstep(.85,.968,fract(wall.y))*vec3(.078,.044,.032);
      // Plaster is worn in patches. A running bond peeks through on the
      // bakehouses, long grain on the tea houses and reading rooms.
      if(paintLoaded<.5&&paintKind>10.5 && paintKind<14.5 && abs(normalW.y)<.55 && d<92.){
       vec2 board=vec2(dot(positionW.xz,normalize(vec2(normalW.z,-normalW.x)+vec2(.0001))),positionW.y);
       float closeUp=1.-smoothstep(36.,92.,d);
       float rain=n(board*vec2(3.8,.47)+.09*grains);
       float wear=fb(board*.57)*.48+grains*.26+rain*.26;
       float stain=smoothstep(.57,.71,wear);
       float chalk=smoothstep(.595,.72,1.-wear);
       vec3 aged=col*(1.-stain*vec3(.22,.235,.28))+.083*chalk*vec3(1.,.82,.57);
       vec2 panel=board*vec2(.98,2.54)+.043*(grains-.5);
       if(paintKind>12.5 && paintKind<13.5){
        panel.x+=mod(floor(panel.y),2.)*.5;
        vec2 gap=abs(fract(panel)-.5);
        float joint=smoothstep(.396,.486,max(gap.y,gap.x));
        vec3 brick=mix(vec3(.49,.143,.077)*(.74+.48*n(floor(panel)+.5)),vec3(.77,.58,.39),joint);
        aged=mix(aged,brick,.85*smoothstep(.618,.682,wear));
       }else if(paintKind>11.5){
        float plank=paintKind<12.5?panel.x*2.2:panel.y;
        float seam=smoothstep(.428,.498,abs(fract(plank)-.5));
        aged*=1.-.21*seam+.129*(rain-.5);
       }
       col=mix(col,aged,closeUp);
      }
      if(paintLoaded>.5&&(d<151.||(paintKind>19.5&&paintKind<37.5))){
       float finishId=floor(paintKind+.5);
       float gate=1.-smoothstep(81.,151.,d);
       vec2 uv=masonryCoord.xy;
       if((finishId>19.5&&finishId<37.5)||finishId==46.||finishId==47.){
        vec3 printColor=pigmentAt(finishId==30.?23.:finishId-20.,roundover.xy);
        if(finishId==30.||finishId==34.)
         printColor=seasonTiles(printColor,uv*.56,roundover.y,inkValue(printColor),d);
        col=printColor*(.27+.98*col);
       }else if(finishId==81.){
        // Keep deck joints continuous at grazing angles. A seam narrower
        // than a pixel loses contrast instead of breaking into dots.
        float board=roundover.y*51.;
        float px=max(.002,fwidth(board));
        float edge=.5-abs(fract(board)-.5);
        float joint=1.-smoothstep(.022-.5*px,.022+.5*px,edge);
        float detail=1.-smoothstep(.05,.42,px);
        vec3 grain=pigmentAt(9.,vec2(roundover.x,board*.113));
        vec3 plank=grain*(.25+.88*col);
        plank*=1.-.51*joint*detail+.055*detail*smoothstep(.88,.97,fract(board));
        col=mix(col,plank,gate);
       }else if(finishId==78.){
        vec3 block=pigmentAt(25.,roundover.yx*vec2(2.,.69));
        col=mix(col,patina(col,block,.71,1.07)*.94+block*.062,gate);
       }else if(finishId==79.){
        col=mix(col,pigmentAt(14.,roundover.yx)*(.28+.98*col),gate);
       }else if(finishId==70.){
        // Unroll the daymark. Keep the stone courses continuous around
        // the taper, with a worn limewash and rain under the gallery.
        vec2 sheet=roundover.yx*vec2(4.,2.);
        vec3 stone=pigmentAt(25.,sheet);
        vec3 lime=pigmentAt(22.,sheet*.5);
        float aging=.27+.56*smoothstep(.27,.73,grains*.37+.63*inkValue(lime));
        float eave=smoothstep(.82,.96,roundover.x);
        vec3 wash=patina(col,mix(lime,stone,aging),.73,1.16);
        wash*=1.-.35*eave-.19*(1.-smoothstep(.13,.29,roundover.x));
        col=mix(col,wash,gate);
       }else if(finishId>10.5&&finishId<14.5){
        float key=floor(siteData.x+.5);
        vec2 wallUV=uv*vec2(.226,.212)+vec2(.371,.739)*key;
        vec3 plaster=pigmentAt(11.,wallUV);
        float age=smoothstep(.19,.87,.38*n(uv*.572+key)+.62*years(key));
        vec3 chalk=pigmentAt(22.,wallUV*.873+vec2(.15,.37));
        vec3 paper=mix(chalk,plaster,.036+.93*age);
        vec3 lime=patina(col,paper,.80-.06*age,1.41);
        // Apricot on the sunlit plaster, a cool wash in the recesses.
        lime+=.25*(paper-vec3(inkValue(paper)))*min(1.,inkValue(col)*2.);
        lime=mix(lime,lime*vec3(.862,.858,.969)+vec3(.053,.033,.106),shade*.67);
        col=mix(col,lime,gate*.92);
       }else if(finishId==1.||finishId==38.||finishId==39.){
        vec3 brick=pigmentAt(finishId==39.?15.:finishId==38.?25.:12.,uv*vec2(.224,.246));
        float mid=finishId==38.?.71:.56;
        col=mix(col,patina(col,brick,mid,1.41)*.82+brick*.169,gate);
       }else if(finishId==94.){
        // Turn the oak grain up the doors. Offset the cut per board.
        float board=floor(uv.x/.96+.5);
        vec3 oak=pigmentAt(9.,uv.yx*vec2(.138,.31)+vec2(.157,.374)*board);
        col=mix(col,patina(col,oak,.53,1.22)*.77+.28*oak,gate);
       }else if(finishId==19.||finishId==4.||finishId==85.){
        vec3 board=pigmentAt(finishId==4.?9.:24.,uv*vec2(.32,.53));
        col=mix(col,patina(col,board,.45,1.26),gate*(finishId==4.?.64:.94));
       }else if(airborne){
        // Two oblique washes cross at different scales. Break up the
        // bedding even on sheer walls, without adding another draw.
        vec3 p=positionW*.102;
        vec2 a=vec2(p.x+.38*p.y,-p.y+.61*p.x+.23*p.z);
        vec2 b=vec2(p.z-.63*p.y,p.y+.29*p.z-.34*p.x);
        float relief=n(p.xz*.94+p.y*.58);
        vec2 bleed=vec2(relief-.5,strata-.5)*vec2(.29,.046);
        vec3 clay=pigmentAt(18.,a+bleed);
        vec3 shale=pigmentAt(18.,b*1.34-bleed);
        float weight=smoothstep(.06,.98,abs(normalW.x)+.68*(relief-.5));
        vec3 crag=mix(clay,shale,weight);
        vec3 tint=mix(vec3(.72,.75,.91),vec3(1.16,1.02,.93),relief);
        col=mix(col,(patina(col,crag,.5,1.18)*.63+crag*.36)*tint,gate);
       }else if(finishId==83.){
        // Weathered ivory picks up fine pores and patches of old ochre.
        vec2 p=vec2(positionW.x+.38*positionW.z,positionW.y-.61*positionW.z);
        float fleck=inkValue(pigmentAt(22.,p*.174+grains*.008));
        float age=smoothstep(.46,.79,n(p*.66)*.62+grains*.38);
        col*=1.+gate*(.27*(fleck-.72)-age*vec3(.08,.16,.24));
       }else if(finishId==10.||finishId==3.||finishId==50.){
        // Project a second wash from the side. Single-plane projection
        // collapses to horizontal streaks around the bend of a headland.
        vec3 pp=positionW*vec3(.069,-.087,.069);
        vec2 run=pp.xy+vec2(.24,.19)*pp.z+.008*(grains-.48);
        vec2 flank=pp.zy+vec2(-.29,-.17)*pp.x-.01*(grains-.48);
        float turn=smoothstep(.18,.81,abs(normalW.x));
        vec3 crag=mix(pigmentAt(18.,run),pigmentAt(18.,flank),turn);
        if(finishId==50.){
         // The paintings in the ice read as submerged veins of milky quartz.
         vec3 glaze=mix(vec3(.184,.271,.528),vec3(.75,.96,1.),smoothstep(.24,.78,inkValue(crag)));
         col=mix(col,col*.73+glaze*.43,gate);
        }else{
        float soft=1.-smoothstep(.34,.68,chill);
        float cover=soft*smoothstep(.36,.75,.49*inkValue(crag)+.34*grains+.38*normalW.y);
        if(cover>.015)crag=mix(crag,pigmentAt(21.,flank*1.63+.13),cover);
         if(normalW.y>.41&&finishId==3.){
          float green=soft*smoothstep(.57,.97,normalize(normalW).y+.31*(grains-.51)+.24*(strata-.47))
           *smoothstep(.15,.96,positionW.y);
          vec3 swath=pigmentAt(20.,positionW.xz*.176);
          col=mix(col,col*.37+vec3(.25,.369,.17)*.63,green);
          crag=mix(crag,swath,green);
         }
         col=mix(col,patina(col,crag,.492,1.21)*.558+crag*.48,gate);
        }
       }
      }
      // Wet rock darkens at the tideline and picks up refracted blue light.
      float wet=1.-smoothstep(.08,.57,positionW.y+grains*.23-.14);
      col=col*(1.-wet*.28)+wet*vec3(.024,.098,.114)*(.611+.476*sin(21.*positionW.y+12.*grains+clock*1.81));
      float seam=smoothstep(.53,.649,strata+grains*.078);
      col+=vec3(.019,.068,.076)*seam*(1.-smoothstep(1.,5.,positionW.y));
      if(paintKind>2.5&&paintKind<3.5&&chill<.68){
       float key=dot(normalize(normalW),sunDir);
       vec3 garden=ivyWall(col,positionW,normalize(normalW),1.-smoothstep(36.,73.,length(positionW-cameraPosition)),smoothstep(-.04,.73,key));
       col=mix(garden,garden*vec3(.43,.56,.85),night);
      }

      // Keep crossing shadows out of the rotor's bump height. The wheel
      // receives the passing shade once, without a second specular flash.
      vec4 edge=roundover;
      if(d<91.&&paintLoaded>.5&&paintKind<85.5)
       col=weathered(col,floor(paintKind+.5),masonryCoord.xy,edge,d);
      float surfaceInk=inkValue(col);
      col*=mix(vec3(1.),vec3(.544,.63,.816),shade*.786);
      col+=solar()*.117*max(0.,normalW.y)*(1.-shade);
      {
      // Moulding, printed panels, rock and plaster share the same grazing
      // light response. Reuse the filtered colour already fetched above.
      vec3 V=normalize(cameraPosition-positionW);
      vec3 N=normalize(normalW+vec3(0.,1.e-7,0.));
      if(dot(N,V)<0.)N=-N;
      float fade=1.-smoothstep(24.,84.,d);
      // Derivatives of the lit colour amplify dither, shadow taps and
      // pencil flecks into 2x2 squares. Sculpt rock from the slow wash
      // beneath the paint. Keep its slope in world space at every zoom.
      bool rock=airborne||abs(paintKind-3.)<.5||abs(paintKind-10.)<.5;
      vec3 bevelN=rollEdge(N,positionW,(paintKind>85.5&&paintKind<88.5)||paintKind>95.5?vec4(0.):edge,1.-smoothstep(48.,112.,d));
      vec3 B;
      if(rock){
       vec3 relief=vec3(grains-.5,1.7*(strata-.5),ore-.5);
       B=normalize(bevelN+.195*fade*(relief-N*dot(relief,N)));
      }else{
       // Limit magnification of quantised brush marks at paper scale.
       float tooth=(rotor?surfaceInk:inkValue(col))*.013+grains*.003;
       B=raised(bevelN,positionW,tooth,fade*smoothstep(.4,6.,d));
      }
      float glint=pow(max(0.,dot(B,normalize(V+sunDir))),14.);
      float roll=length(bevelN-N);
      float change=max(0.,dot(B,sunDir))-max(0.,dot(N,sunDir));
      col+=col*(.56*change*(1.-night)+.243*(B.y-N.y));
      col+=((.054+.26*glint)*roll+.048*glint*fade)*(1.-shade*.82)*mix(vec3(1.,.74,.47),vec3(.39,.5,.76),night);
      }
      if(abs(paintKind-92.)<.5){
       // Wind organ. Brush along each tube and roll a soft reflection
       // around it. Fade the fine gold leaf before it can shimmer.
       vec2 st=roundover.xy;
       vec3 N=normalize(normalW),V=normalize(cameraPosition-positionW);
       vec3 grain=pigmentAt(22.,st.yx*vec2(4.,2.));
       float bloom=dot(N,normalize(vec3(.71,.12,.52)+V*.74));
       float gleam=pow(max(0.,bloom),12.)+.43*pow(max(0.,-bloom),8.);
       float aa=clamp(.48*fwidth(st.y)*4.,.006,.21);
       float q=abs(fract(st.y*4.)-.5);
       float arch=abs(st.x-.5)+q*q*.62;
       float width=clamp(.53*fwidth(arch),.003,.06);
       float fillet=max(1.-smoothstep(.012-width,.012+width,abs(arch-.418)),
                        1.-smoothstep(.014-aa,.014+aa,abs(q-.414)));
       float petal=1.-smoothstep(.042-aa,.048+aa,q*.35+abs(abs(st.x-.5)-.338));
       float gild=max(fillet,petal)*(1.-smoothstep(.024,.132,aa));
       vec3 leaf=vec3(.96,.63,.194)*(.69+.42*gleam-.28*night);
       col*=.95+.95*(inkValue(grain)-.68)+.144*cos(q*6.283);
       col=mix(col+.31*gleam*vec3(1.,.83,.61),leaf,gild);
      }
      if(abs(paintKind-93.)<.5){
       // Reflected amber light follows the petal folds into the throat.
       vec2 st=roundover.xy;
       float curl=.5+.5*cos(st.y*50.2655);
       float hollow=1.-smoothstep(.25,.82,st.x);
       float lip=1.-smoothstep(.0,.09,st.x);
       float gleam=(.18+.82*night)*(.76+.24*curl);
       col+=vec3(.91,.355,.061)*hollow*gleam*(.41+.32*grains);
       col+=vec3(.96,.76,.31)*lip*(.25+.47*night);
      }
      // Inlays 60–63 carry two local paint coordinates. The crystals,
      // caps and gills keep their markings even when a lot turns or scales.
      if(paintKind>59.5&&paintKind<63.5){
       vec2 st=roundover.xy;
       vec3 V=normalize(cameraPosition-positionW);
       vec3 N=normalize(normalW);
       float rim=pow(1.-abs(dot(V,N)),2.);
       if(paintKind<60.5){
        // Two tilted planes of inclusions, displaced by the eye vector,
        // behind a cut edge. The edge never exceeds a few screen pixels.
        float t=st.y;
        vec2 plane=vec2(st.x,3.5*t)+vec2(dot(V.xz,N.zx*vec2(-1.,1.)),V.y)*.184;
        float mirror=abs(fract(plane.x+.46*plane.y+.047*grains)-.5)*2.;
        float vein=1.-smoothstep(.0,.046,abs(mirror-.37+.17*strata));
        float cut=smoothstep(.19,.22,mirror)*.6+.4*smoothstep(.69,.7,mirror);
        float fleck=pow(max(0.,1.-abs(n(plane*vec2(12.,18.))-.81)*21.),3.);
        float aa=min(.09,fwidth(st.x)*.74+.009);
        float edge=1.-smoothstep(0.,aa,min(st.x,1.-st.x));
        float shoulder=1.-smoothstep(.001,.009+min(.037,fwidth(t)),abs(t-.738));
        vec3 bottom=mix(vec3(.104,.046,.256),vec3(.12,.219,.52),cut);
        vec3 core=mix(vec3(.11,.46,.77),vec3(.29,.94,.94),t+.22*(grains-.5));
        vec3 glass=mix(bottom,core,smoothstep(.02,.91,t)*(.47+.47*mirror));
        glass=mix(glass,vec3(.82,.98,1.),smoothstep(.74,1.02,t)*(.44+.52*cut));
        glass+=vec3(.167,.34,.43)*rim+vec3(.18,.183,.34)*(vein*.64+fleck*.43);
        float light=.47+.36*sin(7.*positionW.y+clock*.85+plane.x*3.);
        glass+=vec3(.48,.86,1.)*(.48*edge+.33*shoulder)*(.55+light);
        col=glass*(.9-.14*shade+.12*night)+col*.31;
       }else if(paintKind<61.5){
        float t=st.x;
        float stem=st.y*6.283185;
        vec2 xy=vec2(cos(stem),sin(stem))*cos(1.5708*t);
        vec2 cell=xy*4.6,block=floor(cell);
        vec2 bead=fract(cell)-.5+.36*(vec2(n(block+7.2),n(block*3.1))-.5);
        float dotSize=.086+.19*n(block+.78);
        float dist=length(bead)-dotSize+.066*(grains-.5);
        float aa=clamp(fwidth(dist),.012,.13);
        float spot=(1.-smoothstep(-aa,aa,dist))*smoothstep(.035,.17,t);
        float lace=1.-smoothstep(.005,.057,t+.012*sin(28.*stem)+.012*(grains-.5));
        vec3 cap=col*vec3(1.39,.99,1.24)+vec3(.104,.045,.113);
        cap*=.71+.44*t+.257*grains+.11*sin(17.*stem+.94*strata)*pow(1.-t,2.);
        cap+=vec3(.26,.085,.054)*exp(-t*8.)+.089*rim;
        col=mix(cap,vec3(1.,.802,.51)*(.84+.21*grains),max(spot,lace));
        col+=vec3(.29,.155,.08)*night*max(spot,lace);
       }else if(paintKind<62.5){
        float rib=pow(.5+.5*cos(st.y*301.593+.89*sin(st.x*4.71)),3.);
        col=mix(vec3(.61,.201,.19),vec3(1.,.843,.51),.32+.56*rib+.12*st.x);
        col*=.81+.33*night;
       }else{
        float fibre=n(vec2(st.y*62.,st.x*2.5));
        col=mix(vec3(.28,.119,.19),vec3(.99,.79,.55),smoothstep(0.,.83,st.x))*(.76+.24*fibre)+.28*col;
       }
      }
      if(paintKind>63.5&&paintKind<65.5){
       // Translucent margins and veins radiating up a cupped petal.
       vec2 leaf=roundover.xy;
       float t=leaf.y,s=abs(leaf.x*2.-1.);
       float edge=smoothstep(.71,1.,s)*(.47+.53*t);
       float veins=abs(fract((t-s*.294+.036*grains)*12.)-.5);
       float fibre=(1.-smoothstep(.0,.12,veins))*(1.-smoothstep(.022,.192,fwidth(t)));
       float ridge=1.-smoothstep(.01,.133,s);
       float light=smoothstep(.03,.93,t)+.13*fibre+.42*edge+.29*ridge;
       vec3 dye=paintKind<64.5?vec3(.73,.282,.146):vec3(.198,.462,.194);
       col=col*(.66+.54*t+.25*grains)+dye*(.37*light+.051);
       col+=vec3(.29,.217,.148)*pow(t,4.)*(.56+.44*grains);
      }
      if(paintKind>65.5&&paintKind<67.5){
       // Carved moulding in the frame's own coordinate system. A fine
       // brass fillet follows even a curved window at no extra draw cost.
       vec2 st=roundover.xy;
       float fillet=paintKind<66.5?st.y:st.x;
       float aa=max(.054,fwidth(fillet));
       float gold=strokeCoverage(fillet-.727,.058,aa);
       float bead=sin(fillet*12.56637+.061*grains)*(1.-smoothstep(.14,.51,aa));
       float gate=1.-smoothstep(29.,82.,d);
       vec3 trim=col*(.78+.18*bead+.22*grains)+vec3(.068,.026,.006)*max(0.,bead);
       float loss=years(floor(siteData.x+.5))*smoothstep(.58,.72,grains);
       trim=mix(trim,vec3(.87,.518,.21)*(.68+.42*grains-.22*shade),(.81-.72*loss)*gold);
       col=mix(col,trim,gate);
      }
      if(paintKind>67.5&&paintKind<68.5){
       // Fresnel steps reflect the horizon. A revolving oil light
       // crosses each window on the same clock as the sea.
       float v=roundover.x-.5, angle=roundover.y*6.283185-clock*.68;
       float beam=pow(.5+.5*cos(angle),10.);
       float groove=.5+.5*cos(69.115*v+.39*sin(angle));
       float heat=(.42+.58*beam)*(1.-smoothstep(.04,.57,abs(v)));
       vec3 lens=mix(vec3(.078,.284,.342),vec3(.94,.478,.098),.22+.74*heat);
       lens+=vec3(1.,.82,.44)*(.21*groove+.67*heat+.28*beam);
       col=lens+.29*col+.09*night;
      }
      if(paintKind>68.5&&paintKind<69.5){
       vec2 st=roundover.xy;
       float hem=abs(st.y-.5);
       float bar=1.-smoothstep(.077,.089,abs(st.x-.286));
       float trim=smoothstep(.407,.43,hem);
       vec3 dye=mix(col,vec3(1.,.814,.49),trim);
       dye=mix(dye,vec3(1.,.91,.701),bar);
       col=dye*(.874+.126*cos(6.8*st.x-clock*3.57)+.13*grains)*(1.-.33*night);
      }
      if(paintKind>70.5&&paintKind<73.5){
       // Longitude and height travel with the cloth. One gilt four-point
       // postage star appears on the silk, the boats and the glass suns.
       bool silk=paintKind<71.5,glass=paintKind>72.5;
       vec2 st=roundover.xy;
       vec2 p=silk?st.yx:st;
       float aa=clamp(.62*max(fwidth(p.x),fwidth(p.y)),.002,.08);
       vec2 q=abs((p-(silk?vec2(.5,.54):vec2(.3,.32)))*(silk?vec2(.76,2.18):vec2(1.,1.4)));
       float seal=max(q.x,q.y)+min(q.x,q.y)*2.67;
       float stamp=1.-smoothstep(.14-aa,.14+aa,seal);
       float halo=1.-smoothstep(.006,.012+aa,abs(length(q)-.177));
       float hem=min(p.x,1.-p.x);
       float light=.72+.48*grains-.24*shade;
       vec3 gilt=vec3(1.,.638,.222)*light;
       if(glass){
        float rim=1.-abs(dot(normalize(normalW),normalize(cameraPosition-positionW)));
        float rib=pow(abs(cos(st.y*37.699)),12.);
        float heat=sin(st.x*3.14159);
        float ring=abs(abs(st.x-.5)-.29);
        float flare=pow(max(0.,heat),3.);
        vec3 globe=col*(.69+heat)+vec3(1.,.38,.061)*(.16+flare*.64)*light;
        globe+=vec3(1.,.76,.32)*(.38*rim*rim+.18*rib+.22*flare*night);
        col=mix(globe,gilt,1.-smoothstep(.009,.016+aa,ring));
       }else{
        float band=silk?min(abs(p.y-.288-.047*sin(3.14159*p.x)),abs(p.y-.744+.021*cos(p.x*6.283))):
                        min(abs(p.y-.106),abs(1.-p.x-p.y-.062));
        float binding=1.-smoothstep(.018-aa,.018+aa,band);
        binding=max(binding,1.-smoothstep(.003,.006+aa,abs(band-.033)));
        float seam=1.-smoothstep(.014,.023+aa,hem);
        float fold=sin(p.x*3.14159);
        vec3 dye=col*(.76+.31*fold+.24*grains-.33*seam);
        dye+=vec3(.146,.056,.025)*(.38+.22*night+.28*fold);
        if(silk)dye+=vec3(1.,.288,.052)*(.29+.35*night)*exp(-11.*abs(p.y-.122));
        float mark=max(binding,max(stamp,.9*halo));
        col=mix(dye,gilt+vec3(.13,.14,.09)*stamp,mark);
       }
      }
      if(abs(paintKind-80.)<.5){
       // Sky ferry silk. Both broad sides carry the same chart, mirrored
       // under the keel. Stitches, moon and little stars are in the cloth
       // itself, so no extra shells or coplanar gilding at grazing angles.
       vec2 uvf=roundover.xy*2.-1.;
       float x=uvf.x,y=uvf.y;
       float aa=clamp(.57*max(fwidth(x),fwidth(y)),.001,.06);
       float fine=1.-smoothstep(.009,.041,aa);
       float contour=abs(y-.035*cos(x*3.14159));
       float flute=cos(31.41593*x);
       float hem=contour-.307-.034*flute;
       float seam=1.-smoothstep(.014,.071+aa,abs(fract(5.*x)-.5));
       float shadow=.69+.31*grains+.12*flute-.12*seam-.21*shade;
       vec3 gold=vec3(1.,.60,.201)*(.81+.51*grains-.22*shade);
       vec3 vellum=vec3(1.,.787,.486)*shadow;
       vec3 damask=col*(.71+.3*grains+.055*flute)+vec3(.021,.022,.05);
       float weave=fb(uvf*vec2(13.,18.)+.53*fb(uvf*23.));
       float warmth=.22+.45*night;
       vellum+=vec3(.83,.275,.051)*warmth*(1.-.48*contour);
       float cap=abs(x)+.054*cos(y*15.708);
       vec3 cloth=mix(damask,vellum,smoothstep(-aa,aa,hem));
       cloth=mix(cloth,damask*(1.22+.18*flute),smoothstep(.66-aa,.66+aa,hem));
       cloth=mix(cloth,damask*.73,smoothstep(.79-aa,.79+aa,cap));
       cloth*=.869+.27*weave;
       float goldLine=min(abs(hem),min(abs(hem-.66),abs(cap-.79)));
       float braid=1.-smoothstep(.009-aa,.013+aa,goldLine);
       braid=max(braid,fine*(1.-smoothstep(.002,.006+aa,abs(goldLine-.031))));
       float specks=0.;
       if(hem<0.){
        vec2 dust=uvf*vec2(23.,19.);
        vec2 spot=abs(fract(dust)-.5);
        float spark=max(spot.x,spot.y)+3.1*min(spot.x,spot.y);
        specks=(1.-smoothstep(.066,.21+aa*18.,spark))*smoothstep(.56,.9,n(floor(dust)));
        specks*=fine*(.66+.33*sin(1.8*clock+dust.x*3.));
       }
       vec2 p=vec2(x*1.073,y-.035);
       float r=length(p);
       float angle=atan(p.y,p.x+.00001);
       float rim=abs(r-.269);
       float ring=1.-smoothstep(.006-aa,.01+aa,rim);
       ring=max(ring,fine*(1.-smoothstep(.003,.006+aa,abs(rim-.023)))*step(0.,cos(angle*36.)));
       float sky=1.-smoothstep(.254-aa,.26+aa,r);
       cloth=mix(cloth,vec3(.025,.049,.128)+vec3(.042,.098,.127)*(1.-4.*r),sky);
       vec2 face=p*vec2(1.38,1.);
       float moon=max(length(face+vec2(.05,0.))-.176,.153-length(face-vec2(.019,.029)));
       vec2 sp=abs(face-vec2(.102,.031));
       float star=max(sp.x,sp.y)+3.2*min(sp.x,sp.y)-.088;
       float seal=1.-smoothstep(-aa,aa,min(moon,star));
       float trail=abs(p.y+.017-.086*sin(7.*abs(x)))-.029*cos(14.*x);
       float wing=(1.-smoothstep(.005-aa,.011+aa,abs(trail)))*(1.-smoothstep(.26,.72,abs(x)))*step(.268,r);
       vec2 ray=abs(vec2(abs(p.x)-.472,p.y+.083));
       float diamond=1.-smoothstep(.089-aa,.089+aa,max(ray.x,ray.y)+2.9*min(ray.x,ray.y));
       col=mix(cloth,gold,max(max(braid,ring),max(wing,diamond)));
       col+=vec3(1.,.759,.324)*(specks*.89+seal*(1.34+.36*night)+.16*exp(-19.*abs(moon)));
      }
      if(abs(paintKind-74.)<.5||abs(paintKind-77.)<.5){
       // Bow each course of setts across the lane. Texture coordinates
       // follow the two curbs, while the stone scale stays in local units.
       bool alley=paintKind>76.5;
       float run=alley?roundover.x*32.:masonryCoord.y;
       float halfSpan=alley?1.065:2.89+1.23*(1.-smoothstep(0.,12.,abs(run)));
       float u=(2.*roundover.y-1.)*halfSpan;
       float curb=halfSpan-abs(u);
       float across=max(.015,fwidth(u));
       float band=1.-smoothstep(.28-.5*across,.28+.5*across,curb);
       vec2 street=vec2(u,run);
       float aa=max(.003,max(fwidth(u),fwidth(run)));
       float detail=1.-smoothstep(.055,.22,aa);
       vec2 course=vec2(u,run+.084*u*u+.046*(grains-.5))/vec2(.48,.328);
       float row=floor(course.y);
       course.x+=.49*row+.47*n(vec2(row*4.,31.));
       vec2 p=band>.5?vec2(curb/.28,run/.64):course;
       float tint=n(floor(p)*2.93+17.);
       vec2 q=abs(fract(p)-.5);
       float lip=max(max(q.x,q.y),.594*(q.x+q.y)+.013)+.076*(grains-.5);
       float joint=smoothstep(.436-aa,.511+aa,lip);
       float glint=exp(-abs(lip-.386)*34.)*step(fract(p.y),.5);
       vec3 block=mix(col,col*vec3(1.29,1.13,.97)+vec3(.034,.019,.007),band);
       block*=.88+detail*(.34*(tint-.5)-.274*joint+.118*glint)+.26*(strata-.4);
       if(!alley){
        float stripe=abs(curb-.41);
        float ribbon=strokeCoverage(stripe,.045,across);
        block=mix(block,block*vec3(.56,.573,.7),.7*(1.-smoothstep(.082,.148,stripe)));
        block+=vec3(.21,.115,.046)*ribbon*(.34+.66*detail);
        block*=1.-.1*exp(-abs(abs(u)-1.68)*3.);
        // A compass rose in the market square. No decal or second depth.
        float r=length(street);
        if(r<2.23){
         float a=mod(atan(u,run+.0001)+.3927,.7854)-.3927;
         float star=r*(cos(a)+4.55*abs(sin(a)));
         float ring=abs(r-1.96);
         float line=max(1.-smoothstep(.018-aa,.031+aa,abs(ring-.093)),1.-smoothstep(.031-aa,.048+aa,ring));
         block*=.79+.21*smoothstep(1.84,2.17,r);
         vec3 metal=block*vec3(1.28,.884,.47)+vec3(.24,.116,.037);
         block=mix(block,metal,max(line,(.67+.33*step(0.,a))*(1.-smoothstep(1.7-aa,1.7+aa,star))));
        }
       }
       col=block;
      }
      if(paintKind>74.5&&paintKind<76.5){
       // Porcelain and mother of pearl. The terminator is local to the
       // mechanism, so the moon slowly changes phase as it turns.
       vec2 arc=roundover.xy*vec2(3.14159,6.283185);
       vec3 orb=vec3(sin(arc.x)*cos(arc.y),-cos(arc.x),sin(arc.x)*sin(arc.y));
       vec2 stroke=orb.xy*vec2(8.,10.)+orb.z*vec2(5.3,-4.6);
       float ink=fb(stroke+.86*fb(stroke*2.7));
       float limb=1.-abs(dot(normalize(normalW),normalize(cameraPosition-positionW)));
       float phase=smoothstep(.11,.58,dot(orb,vec3(.58,.68,-.42))+.21*(ink-.5));
       float bands=sin(orb.y*31.+3.7*ink);
       float gloss=pow(max(0.,dot(normalize(normalW),normalize(normalize(cameraPosition-positionW)+vec3(.42,.86,.32)))),28.);
       if(paintKind<75.5){
        float sea=.58*smoothstep(.5,.63,ink)+.42*smoothstep(.6,.68,ink);
        vec3 glow=mix(vec3(.036,.102,.374),vec3(.91,.741,.429),phase);
        glow+=vec3(.03,.114,.193)*(1.-phase);
        vec2 dust=orb.xy*12.+vec2(9.,5.)*orb.z;
        float stars=smoothstep(.67,.92,n(floor(dust)*2.41));
        vec2 point=abs(fract(dust)-.5);
        stars*=1.-smoothstep(.025,.31,max(point.x,point.y)+2.9*min(point.x,point.y));
        col=glow*(1.02-.367*sea+.12*ink)+col*.111+vec3(.99,.77,.44)*stars*(1.-phase);
       }else col=col*(.97+.26*bands+.41*ink)+vec3(.14,.066,.092)*(.84+.53*bands);
       col+=vec3(.53,.91,1.)*limb*limb*.83+vec3(1.,.92,.74)*gloss*.67;
      }
      if(paintKind>16.5&&paintKind<18.5){
       vec3 cove=paintKind<17.5?vec3(.54,.222,.057):vec3(.252,.218,.176);
       col+=cove*(.68+.52*night)*(.78+.36*grains);
      }
      if(paintKind>14.5&&paintKind<16.5){
       // Soft, indirect lamplight on the inside of an occupied room.
       col=mix(col,col*vec3(.93,.64,.43)+vec3(.286,.127,.053),.62+.36*night);
      }
     }
     if(paintKind>3.5&&paintKind<4.5&&bay>.5){
      // A contact shadow that travels with the wheels on the sleepers.
      // Select the nearest service on the CPU instead of rebaking scenery.
      float ao=0.;
      for(int i=0;i<3;i++){
       vec2 p=positionW.xz-cars[i].xy;
       vec2 dir=cars[i].zw;
       float along=abs(dot(p,dir)),across=abs(dot(p,vec2(-dir.y,dir.x)));
       ao=max(ao,(1.-smoothstep(1.95,2.82,along))*(1.-smoothstep(.66,1.39,across)));
      }
      col*=mix(vec3(1.),vec3(.46,.45,.63),ao*(1.-smoothstep(33.,57.,d)));
     }
     // Leaded glass. Filter the fine cames before they get subpixel.
     if(abs(paintKind-95.)<.5&&d<95.){
      vec2 pane=masonryCoord.xy*vec2(1.18,.69);
      vec2 cut=vec2(pane.x+pane.y,pane.x-pane.y);
      vec2 px=clamp(fwidth(cut),.003,.56);
      vec2 line=1.-smoothstep(.47-px*.53,.47+px*.53,abs(fract(cut)-.5));
      float grain=n(floor(cut))-.5;
      float fine=(1.-smoothstep(.14,.52,max(px.x,px.y)))*(1.-smoothstep(48.,95.,d));
      vec3 glaze=col*(.97+.3*grain)+vec3(.063,.051,.142)*(.5+grain);
      col=mix(col,mix(col*.36,glaze,line.x*line.y),fine);
     }
     // Fixtures use the same finishes in the daylight and luminous batches.
     // Only the panes transmit light. Keep the leading visible at night.
     if(paintKind>85.5&&paintKind<91.5){
      float kind=floor(paintKind+.5);
      vec2 st=roundover.xy;
      if(kind<88.5)st.x/=max(.001,roundover.z);
      float nearby=1.-smoothstep(18.,64.,d);
      if(kind==86.)col=colour*vec3(.95,.856,.676)+.088*night;
      if(d<64.){
       vec3 N=normalize(normalW),eye=normalize(cameraPosition-positionW);
       float shine=pow(max(0.,dot(N,normalize(eye+vec3(.4,.92,.31)))),14.);
       vec3 gold=vec3(.925,.612,.217)*(.79+.22*N.y-.21*night)+.32*shine;
       vec2 p=kind<88.5?st*vec2(3.,.72):masonryCoord.xy*1.42;
       vec3 grain=pigmentAt(22.,p);
       float wash=inkValue(grain)-.71;
       vec3 finish=col;
       if(kind<88.5){
        float pane=st.x*floor(roundover.w*255.+.5);
        vec2 q=abs(vec2(fract(pane),st.y)-.5);
        float aa=clamp(.54*fwidth(pane),.006,.21);
        float dv=clamp(.54*fwidth(st.y),.005,.18);
        float hoop=smoothstep(.415-dv,.415+dv,q.y);
        float bead=strokeCoverage(q.y-.369,.016,2.*dv);
        float rib=smoothstep(.461-aa,.461+aa,q.x);
        float fine=1.-smoothstep(.04,.18,max(aa,dv));
        if(kind==86.){
         float fire=1.-smoothstep(.02,.52,length(vec2(q.x*.63,q.y)));
         vec3 paper=colour*mix(vec3(.89,.641,.409),vec3(.838,.838,.97),smoothstep(.05,.32,colour.b-colour.r));
         paper+=fire*vec3(.161,.197,.214)+.081*night;
         paper*=.974+.94*wash+.028*cos(94.25*st.y)*fine;
         float star=1.-smoothstep(.144-aa,.161+aa,max(q.x*.72,q.y)+2.3*min(q.x*.72,q.y));
         finish=mix(paper,gold*.84,(star*.88+bead*.91)*fine);
         finish=mix(finish,vec3(.204,.112,.131)+.15*gold,max(hoop,rib));
         finish=mix(finish,gold,(1.-smoothstep(.01,.019+dv,abs(q.y-.456)))*fine);
        }else if(kind==87.){
         finish=col*(.74+.49*st.y+.97*wash)+vec3(.075,.108,.105)*shine;
         finish=mix(finish,gold,max(hoop,rib*.78*fine));
         finish*=1.-.44*bead*fine;
        }else{
         finish=col*(.94+1.07*wash)+.31*shine;
         float lozenge=abs(q.y+.72*q.x-.24);
         float fillet=1.-smoothstep(.015,.032+aa,lozenge);
         float petal=1.-smoothstep(.062,.088+aa,max(q.x*.6,q.y)+1.71*min(q.x*.6,q.y));
         finish=mix(finish,gold,max(hoop,max(.81*bead,max(.77*fillet,petal))*fine));
        }
       }else if(kind==89.){
        finish=col*(.84+.52*wash)+gold*(.14+.49*shine);
       }else if(kind==90.){
        finish=patina(col,grain,.71,1.45);
       }else{
        float flour=smoothstep(.58,.84,n(p*53.))*(1.-smoothstep(2.,7.,d));
        finish=col*(.99+1.47*wash)+vec3(.21,.169,.101)*flour;
       }
       col=mix(col,finish,nearby);
      }
     }
     if(paintKind>95.5&&paintKind<98.5&&d<94.){
      col=wovenCloth(col,floor(paintKind+.5),roundover,d);
     }else if(abs(paintKind-99.)<.5&&d<42.){
      vec2 p=positionW.xy+positionW.z*vec2(.49,-.68);
      float speck=n(p*73.);
      vec3 eye=normalize(cameraPosition-positionW);
      vec3 N=normalize(normalW);
      float dew=pow(max(dot(N,normalize(eye+vec3(.4,1.,.21))),0.),23.);
      vec3 rind=col*(.91+.23*n(p*6.)+.08*(speck-.5));
      rind+=vec3(.049,.035,.021)*smoothstep(.75,.87,speck)+.21*dew;
      col=mix(col,rind,1.-smoothstep(13.,42.,d));
     }else if(d<91.&&paintLoaded>.5&&${unlit?'true':'paintKind>85.5'}){
      vec4 edge=roundover;
      col=weathered(col,floor(paintKind+.5),masonryCoord.xy,edge,d);
     }
     ${unlit?`// Only lit panes share this pass. Boost the filtered glass before
     // atmospheric falloff so the leadwork and dark windows keep their contrast.
     if(abs(paintKind-95.)<.5)col*=1.+vec3(1.36,.99,.49)*smoothstep(.28,.96,night);`:''}
     col+=wishLight(positionW);
     col=sceneryAir(col,positionW,d);
     ${unlit?`// Light transmitted through silk and amber glass remains
     // legible through a little more mist than its stone surround.
     if(paintKind>16.5&&paintKind<17.5){
      float lantern=smoothstep(.28,.96,night)*(1.-smoothstep(54.,237.,d))*(1.-.42*storm);
      vec3 fire=colour*vec3(1.26,1.13,.88)+vec3(.087,.11,.048);
      col=mix(col,fire,.88*lantern);
     }`:''}
     col=mix(col,col*vec3(.706,.779,.994)+vec3(.044,.064,.129),storm*.652);
     gl_FragColor=vec4(col,coverage);
    }
   `});
  paint.defaultAttributeValues={...paint.defaultAttributeValues,masonry:[0],bevel:[0,0,0,0],site:[0,0]};
  return paint;
 }
 // Same program and texture uniforms as rock, with a continuous rail fade.
 const track=material();track.uniforms={...U,trackPass:{value:1}};
 return {common,U,survey,sea,swimmers,drawPool,skyDome,enamel:enamel(),shop:shopPaint(T,U,common),rock:material(),track,terrain:reliefPaint(T,U,common),alpine:material(false,true),bright:material(true),foliage:foliagePaint(T,U,common)};
}
