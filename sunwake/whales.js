// Pip, his mother and Pearl share a palette, light response and brushwork.
// Sample in rest space. A turn changes the light, never the paint pattern.
const marineInk=`
 uniform sampler2D grain;
 uniform float tide,mature,cheer,blink,night,gaze;
 uniform vec3 sunDir;
 varying vec3 localP,worldN,eye;
 varying vec2 st;
 const vec3 cream=vec3(1.,.941,.789),ink=vec3(.117,.066,.178);
 const vec3 mint=vec3(.627,.976,.987),amber=vec3(1.,.723,.261);
 float mark(float d,float size){
  float w=clamp(fwidth(d)*.62,.001,.085);
  return 1.-smoothstep(size-w,size+w,d);
 }
 float disc(vec2 p,float r){return mark(length(p),r);}
 float oval(vec2 p,vec2 r){
  float a=min(r.x,r.y);
  return mark(length(p/r)*a,a);
 }
 float gem(vec2 p,float size){
  vec2 q=abs(p);
  return mark(max(q.x,q.y)+min(q.x,q.y)*1.66,size);
 }
 float wash(vec2 q){
  vec3 a=texture2D(grain,q/256.).rgb-.5;
  vec3 b=texture2D(grain,(q*3.641+a.xy*.414)/256.).rgb-.5;
  return .72*a.r+.39*b.g+.18*(texture2D(grain,(q*14.31+b.xy)/256.).b-.5);
 }
 float fibers(vec2 q){
  return texture2D(grain,q/256.).r-.5;
 }
 vec3 portraitEye(vec3 col,vec2 p,float shut,float dir,vec3 hue){
  vec2 q=p;
  q.y=(p.y-.115*shut)/max(.029,1.-shut);
  q.x-=dir*.057*q.y;
  float outside=oval(q,vec2(.877,1.073));
  float lid=p.y-.239+.592*p.x*p.x;
  float arc=mark(length(vec2(lid,max(abs(p.x)-.763,0.))),.139);
  vec2 at=q+vec2(-gaze*.129,.082);
  vec3 jewel=mix(vec3(.195,.085,.281),hue,smoothstep(-.03,.81,-at.y));
  float crescent=mark(abs(length(at*vec2(1.,.866))-.601),.071);
  jewel+=vec3(.49,.314,.119)*crescent*smoothstep(.36,.72,-at.y);
  jewel=mix(jewel,vec3(.088,.045,.154),oval(at-vec2(.0,.148),vec2(.542,.65)));
  vec3 iris=mix(ink,jewel,oval(at,vec2(.707,.85)));
  iris=mix(iris,vec3(.709,.656,.977),.432*oval(at-vec2(.0,.54),vec2(.682,.294)));
  iris=mix(iris,cream,disc(at-vec2(-.246,.414),.257));
  iris=mix(iris,vec3(1.),gem(at-vec2(.302,.174),.215));
  iris=mix(iris,vec3(1.,.841,.557),disc(at-vec2(-.073,-.542),.092));
  iris+=vec3(.121,.134,.183)*disc(at-vec2(.197,-.563),.097);
  col=mix(col,iris,outside*(1.-smoothstep(.658,.938,shut)));
  return mix(col,ink,arc*smoothstep(.519,.946,shut));
 }
 vec3 cheeks(vec3 col,vec2 q,float strength){
  float tint=1.-smoothstep(.06,1.136,length(q));
  col=mix(col,vec3(1.,.413,.501),tint*.859*strength);
  for(int i=-1;i<=1;i++){
   vec2 r=q-vec2(float(i)*.238,.086);
   col=mix(col,vec3(1.,.823,.665),strength*oval(vec2(r.x-r.y*.11,r.y),vec2(.047,.204)));
  }
  return mix(col,cream,strength*gem((q-vec2(.453,.256))*vec2(1.,.52),.126));
 }
 vec3 alloy(float up,float sun,float rim,float shine){
  vec3 brass=mix(vec3(.703,.241,.079),vec3(1.,.782,.318),.73*up+.33*sun);
  return brass+vec3(.521,.43,.299)*shine+.39*rim+vec3(.054,.038,.019);
 }
`;
// The calf and his mother share a rig, a family marking and the same
// travelling swimming stroke. Each has a separate silhouette and palette.
function whalePaint(T,U,kind){
 const tail=kind==='coat'||kind==='fluke'||kind==='crest'||kind==='scarf'||kind==='ribbon';
 return new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
 vertexShader:`
  varying vec3 localP,worldN,eye;
  varying vec2 st;
  attribute vec3 rest;
  uniform float tide,mature,cheer;
  void main(){
   localP=rest;st=uv;
   vec3 p=position,n=normal;
   ${tail?`
    // Propagate curvature back from the shoulders to the caudal peduncle.
    float x=max(0.,${kind==='ribbon'?'min(rest.x,.373)':'rest.x'}-.22);
    float phase=tide-x*1.41;
    float amp=.083+.029*cheer;
    p.y+=x*x*amp*sin(phase)+.096*x;
    if(mature>.5)p.y-=.095*x;
    p.z+=.16*x;
    p.z+=.048*x*x*cos(phase*.813);
    n.x-=n.y*.096+n.y*amp*x*(2.*sin(phase)-1.41*x*cos(phase));
    n.x-=n.z*.048*x*(2.*cos(phase*.813)+1.146*x*sin(phase*.813));
   `:''}
   ${kind==='ribbon'?`
    phase=tide*1.55-uv.x*7.6;
    p.y+=uv.x*.107*sin(phase);
    p.z+=uv.x*.093*cos(.87*phase);
    n.x-=n.y*.107*(sin(phase)-7.6*uv.x*cos(phase));
   `:''}
   worldN=normalize((vec4(normalMatrix*n,0.)*viewMatrix).xyz);
   vec4 v=modelViewMatrix*vec4(p,1.);
   eye=cameraPosition-(modelMatrix*vec4(p,1.)).xyz;
   gl_Position=projectionMatrix*v;
  }`,
 fragmentShader:marineInk+`
  float starMark(vec2 q){
   float a=abs(mod(atan(q.x,q.y)+.628319,1.256637)-.628319);
   return mark(length(q),.57/(.57*cos(a)+sin(a)));
  }
  vec3 face(vec3 c,vec3 p){
   // An angular portrait stays centred on the brow from either side.
   float a=atan(p.z,-p.x-.23)*.826-.14;
   vec2 q=vec2(abs(a),p.y);
   float scale=1.-.245*mature;
   vec2 z=(q-vec2(.389,.022))/scale;
   float lid=max(blink,smoothstep(.68,.982,cheer));
   c=cheeks(c,(z-vec2(.103,-.198))/vec2(.192,.102),1.);
   c=portraitEye(c,vec2(sign(a)*z.x,z.y)/.159,lid,sign(a),vec3(.087,.791,.842));
   float brow=z.y-.238+2.84*z.x*z.x+.217*z.x+.026*cheer;
   float tuft=disc(vec2(brow,max(.0,abs(z.x)-.073)),.016);
   c=mix(c,vec3(.142,.103,.256),.81*tuft);
   float arc=-.094+2.75*q.x*q.x;
   float bottom=-.119-.081*cheer+4.411*q.x*q.x;
   float mouth=mark(length(vec2(max(q.x-.131,0.),max(.0,max(q.y-arc,bottom-q.y)))),.018);
   c=mix(c,ink,mouth);
   c=mix(c,vec3(.981,.432,.402),mouth*oval(vec2(q.x,q.y-bottom+.006),vec2(.081,.038))*smoothstep(.18,.68,cheer));
   return c;
  }
  void main(){
   vec3 p=localP,N=normalize(worldN),V=normalize(eye);
   if(dot(N,V)<0.)N=-N;
   vec3 L=normalize(sunDir+vec3(-.134,.187,.031));
   float up=clamp(N.y*.5+.5,0.,1.),key=dot(N,L);
   float lit=smoothstep(-.886,.935,key);
   float rim=pow(max(0.,1.-max(0.,dot(V,N))),2.22);
   float shine=pow(max(0.,dot(N,normalize(V+L))),31.);
   float sheen=pow(max(0.,dot(N,normalize(V+vec3(-.352,.94,.131)))),11.);
   vec2 uv=vec2(p.x+.347*p.y+.719*p.z,p.y-.611*p.z);
   float brush=wash(uv*vec2(7.21,14.6));
   float dust=fibers(uv*171.);
   vec3 day=mix(vec3(.688,.609,.751),vec3(1.081,1.029,1.),lit);
   vec3 light=mix(day,day*vec3(.759,.773,.973)+vec3(.057,.018,.084),night);
   vec3 gold=alloy(up,lit,rim,shine);
   vec3 sun=mix(vec3(1.,.749,.406),vec3(.537,.824,1.),night);
   float scatter=.358*up+.278*lit+.41*smoothstep(-.39,.728,p.y)+.057+.109*brush;
   vec3 dusk=mix(vec3(.166,.23,.481),vec3(.184,.135,.38),mature);
   vec3 pool=mix(vec3(.081,.516,.773),vec3(.229,.382,.689),mature);
   vec3 sky=mix(vec3(.366,.863,.886),vec3(.387,.657,.897),mature);
   vec3 col=mix(dusk,pool,smoothstep(.159,.619,scatter));
   col=mix(col,sky,smoothstep(.533,.917,scatter));
   col*=light;
   col+=vec3(.099,.073,.119)*brush+.023*dust;
   col+=mint*(.136*sheen+.157*rim);
   ${kind==='coat'?`
   float line=-.249+.051*cos(5.4*p.x+.582)+.135*smoothstep(.35,1.63,p.x)+.018*brush;
   float y=p.y-line;
   float bib=1.-smoothstep(-.024,.014,y);
   float fold=(p.z*17.8+p.x*.437)*(1.-.11*p.y);
   float pleat=mark(abs(sin(fold)),.072)*smoothstep(.097,.19,-y)*(1.-smoothstep(-.36,.47,p.x));
   vec3 chin=mix(vec3(.971,.653,.597),vec3(1.,.917,.779),smoothstep(-.519,.04,y));
   chin*=.925+.09*lit+.069*brush;
   chin-=vec3(.097,.164,.127)*pleat;
   chin+=mint*pow(.5+.5*sin(fold+.34),4.)*.048;
   col=mix(col,chin,bib);
   float neck=exp(-abs(p.x-.414+.12*cos(3.*p.y))*10.);
   col*=1.-.36*(1.-mature)*neck;
   col*=1.-.244*exp(-length((p.xy-vec2(-.094,-.245))*vec2(1.07,1.71))*5.4);
   // The glints move with the swell. Brush marks and constellations are
   // locked to the skin, including across the seam of each station.
   float ripple=sin(p.x*14.+p.z*11.+tide*.69+.59*brush);
   col+=mint*(.033+.018*ripple)*smoothstep(.49,.89,1.-up);
   col+=vec3(.033,.049,.065)*smoothstep(.34,.83,up);
   col+=sun*rim*(.177+.296*lit)+.218*shine;
   if(p.x<-.396){
    float front=smoothstep(.412,.921,-p.x)*(1.-bib);
    vec3 cheek=mix(vec3(.171,.512,.773),vec3(.271,.816,.879),smoothstep(-.19,.379,p.y));
    col=mix(col,cheek+brush*.084,front*(.654-.136*night));
    col=face(col,p);
   }
   if(p.x>-.793){
    // A hand-painted star and a double wake of gold and ice.
    float starSize=mix(.166,.131,mature);
    vec2 q=(p.xy-vec2(-.379,.432-.073*mature))/starSize;
    q=mat2(.969,.246,-.246,.969)*q;
    float glow=exp(-dot(q,q)*.47);
    col+=vec3(.255,.199,.079)*glow;
    col=mix(col,vec3(.944,.501,.161),starMark(q*.849));
    col=mix(col,mix(amber,cream,smoothstep(-.74,.49,q.y)),starMark(q));
    col+=cream*gem(q-vec2(-.207,.361),.273)*.39;
    float lane=p.y-.303+.034*mature+.136*p.x-.061*sin(p.x*7.27+.4);
    float range=smoothstep(-.264,-.088,p.x)*(1.-smoothstep(.53,1.564,p.x));
    col+=mint*range*mark(abs(lane+.041),.007)*.39;
    col+=vec3(1.,.698,.313)*range*mark(abs(lane+.079+.024*sin(p.x*9.)),.004)*.327;
    // The nearest fleck in each lane, independent of viewing distance.
    for(int i=0;i<2;i++){
     float row=float(i);
     float j=floor((p.x+.254)*8.1+.34*row);
     vec2 d=vec2((p.x+.254)-(j+.47-.34*row)*.12345679,lane-.057-.102*row+.051*sin(7.78*j+2.4*row));
     float size=.011+.013*(.58+.42*sin(j*41.41));
     float spot=mod(j+row*2.,4.)<.5?gem(d,.047):disc(d,size);
     col=mix(col,mix(mint,cream,row),spot*range*(.82+.168*sin(j*3.14+tide*.397)));
    }
    col=mix(col,cream,gem(p.xy-vec2(-.563,.383),.043));
    col=mix(col,mint,disc(p.xy-vec2(-.599,.312),.019));
   }
   float crown=smoothstep(.68,.856,up)*smoothstep(.212,.679,p.y);
   vec2 glintUV=(p.xz+p.yy*vec2(.61,.26))*vec2(4.,5.);
   float poolMark=wash(glintUV*2.55);
   col+=crown*(.12+.17*lit)*smoothstep(.047,.31,poolMark)*mint;
   `:(kind==='scarf'||kind==='ribbon')?`
   float b=${kind==='ribbon'?'st.y':'st.x'};
   float edge=min(b,1.-b);
   float weave=fibers(st*vec2(116.,82.));
   float seam=1.-smoothstep(.002,.018,abs(edge-.104));
   float folds=sin(b*12.83+2.96*st.x+.44*brush);
   vec3 dye=mix(vec3(.556,.068,.169),vec3(.981,.268,.256),.535+.264*folds+.168*up);
   col=dye*light+vec3(.157,.109,.107)*rim+.051*brush+.039*weave;
   col=mix(col,gold,seam);
   col=mix(col,cream,mark(abs(edge-.146),.009)*.722);
   col+=.092*shine+.094*sheen;
   ${kind==='ribbon'?`
    float stitch=gem(vec2((fract(st.x*6.)-.5)*1.23,(b-.5)*.673),.097);
    col=mix(col,gold,.59*stitch);
    col*=.67+.33*smoothstep(.0,.136,st.x);
   `:`
    col+=.062*cos(26.*b+1.63*sin(st.y*24.));
    col*=.884+.116*smoothstep(0.,.11,edge);
   `}
   `:`
   float t=st.x;
   float u=abs(sin(6.283185*st.y));
   float lower=1.-smoothstep(-.418,-.262,sin(st.y*6.283185));
   vec3 fin=mix(col,sky,t*.49+.124*up);
   fin=mix(fin,cream,.257*lower);
   fin=mix(fin,mint,.582*smoothstep(.59,1.03,t));
   float border=mark(u,.147)*smoothstep(.16,.53,t);
   float silk=mark(abs(u-.38-.183*sin(3.91*t)),.047)*sin(3.14159*t);
   col=fin+.17*rim+.073*shine+.096*brush;
   col=mix(col,cream,.862*border);
   col=mix(col,mint,silk*.713);
   col+=.166*sun*pow(.5+.5*sin(32.*u+3.67*t),7.)*smoothstep(.644,.92,t);
   `}
   col=mix(col,col*vec3(.779,.858,1.)+vec3(.031,.046,.064),night*.54);
   gl_FragColor=vec4(col,1.);
  }`});
}

// Raised enamel, metal, sea glass and silk. All of an ornament is
// painted in one draw, including the little stitches in the rosette.
function marineJewels(T,U){
 const pos=[],index=[],tag=[];
 function surface(dye,n,m,pt){
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const k=pos.length/3;
   pos.push(...pt(i/n,TAU*j/m));
   tag.push(dye,i/n,j/m);
   if(i&&j)index.push(k-m-2,k-m-1,k,k,k-1,k-m-2);
  }
 }
 function bead(dye,x,y,z,w,h,d,a=0){
  surface(dye,9,14,(t,b)=>{
   const X=w*sin(PI*t)*cos(b),Y=h*cos(t*PI);
   return [x+X*cos(a)-Y*sin(a),y+X*sin(a)+Y*cos(a),z+d*sin(t*PI)*sin(b)];
  });
 }
 function band(dye,x,y,z,r,w){
  surface(dye,30,7,(t,a)=>{
   const D=r+w*cos(a);
   return [x+D*cos(t*TAU),y+D*sin(t*TAU),z+w*sin(a)];
  });
 }
 function star(x,y,z,r){
  surface(0,3,10,(t,a)=>{
   const d=r*(Math.round(a*5/PI)%2?.537:1)*[.927,1,.854,.001][Math.round(t*3)];
   return [x+d*sin(a),y+d*cos(a),z+t*.346*r];
  });
 }
 function build(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('badge',new T.Float32BufferAttribute(tag,3));
  g.setIndex(index);g.computeVertexNormals();
  return new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,
   vertexShader:`
    attribute vec3 badge;
    varying vec3 data,N,V;
    void main(){
     data=badge;
     N=(vec4(normalMatrix*normal,0.)*viewMatrix).xyz;
     vec4 w=modelMatrix*vec4(position,1.);
     V=cameraPosition-w.xyz;
     gl_Position=projectionMatrix*viewMatrix*w;
    }`,
   fragmentShader:`
    varying vec3 data,N,V;
    uniform vec3 sunDir;
    uniform float night;
    void main(){
     vec3 n=normalize(N),v=normalize(V);
     if(dot(n,v)<0.)n=-n;
     vec3 h=normalize(v+normalize(sunDir+vec3(-.128,.74,.36)));
     float high=.5+.5*n.y;
     float key=.5+.5*dot(n,sunDir);
     float rim=pow(1.-clamp(dot(n,v),0.,1.),2.);
     float flash=pow(max(0.,dot(n,h)),27.);
     float light=.29+.43*high+.33*key;
     vec3 c;
     if(data.x<.5)c=mix(vec3(.783,.273,.071),vec3(1.,.91,.477),light);
     else if(data.x<1.5)c=vec3(.194,.128,.273)*light;
     else if(data.x<2.5)c=mix(vec3(.035,.24,.322),vec3(.138,.891,.771),light);
     else if(data.x<3.5)c=mix(vec3(.801,.407,.516),vec3(1.,.951,.807),light);
     else if(data.x<4.5)c=mix(vec3(.683,.138,.296),vec3(1.,.604,.488),light);
     else c=mix(vec3(.512,.472,.811),vec3(.937,1.,.961),light)+.136*sin(high*9.+vec3(1.,3.,6.));
     c+=vec3(.988,.892,.617)*(.257*rim+flash*.639);
     c*=mix(vec3(1.),vec3(.834,.891,1.),night);
     gl_FragColor=vec4(c,1.);
    }`}));
 }
 return {surface,bead,band,star,build};
}
function tidePin(T,U){
 const badge=marineJewels(T,U);
 for(const d of [-1,1]){
  for(let i=0;i<3;i++){
   const x=d*(.152-i*.013),y=.043-i*.048;
   badge.bead(0,x,y,.016,.104-i*.01,.029,.022,d*(.583-.14*i));
   badge.bead(3,x,y,.029,.092-i*.011,.021,.018,d*(.583-.14*i));
  }
 }
 badge.bead(1,0,0,0,.141,.141,.051);
 badge.band(0,0,0,.038,.127,.018);
 badge.bead(2,0,0,.044,.113,.113,.037);
 badge.star(0,0,.083,.093);
 badge.bead(5,0,0,.115,.019,.019,.014);
 return badge.build();
}
function whaleRig(T,light,adult=false){
 const {shell,profile,foil}=sculpt(T);
 const actor=new T.Group(),pose=new T.Group(),fins=[];
 actor.add(pose);
 const U={sunDir:light.U.sunDir,grain:light.U.grain,tide:{value:0},mature:{value:+adult},cheer:{value:0},blink:{value:0},gaze:{value:0},night:light.U.night};
 const material=kind=>whalePaint(T,U,kind);
 const coat=material('coat'),silk=material('fin'),fluke=material('fluke');
 // Stations from the brow to the tail notch. The larger whale has a long,
 // low jaw, a deeper keel behind the flippers and a much wider tail.
 const sections=adult?[
  [-1.21,.028,.001,.001],[-1.164,.035,.224,.286],[-1.068,.04,.36,.477],
  [-.912,.032,.49,.627],[-.625,.012,.613,.718],[-.29,-.022,.66,.743],
  [.031,-.053,.633,.687],[.414,-.096,.528,.566],[.804,-.113,.374,.376],
  [1.18,-.078,.218,.224],[1.527,.017,.139,.151],[1.762,.151,.113,.174],
  [1.908,.247,.092,.209],[2.04,.314,.014,.02]
 ]:[
  [-1.082,.004,.001,.001],[-1.057,.002,.175,.197],[-.992,.004,.339,.381],
  [-.871,.012,.507,.539],[-.662,.019,.657,.699],[-.399,.018,.756,.8],
  [-.094,.012,.806,.838],[.176,-.014,.757,.777],[.461,-.046,.603,.634],
  [.739,-.092,.433,.456],[1.022,-.136,.267,.271],[1.307,-.088,.148,.157],
  [1.524,.005,.108,.129],[1.662,.139,.089,.141],[1.761,.211,.019,.042]
 ];
 const body=(t,a,lift=0)=>{
  const [x,y,h,r]=profile(sections,t),bottom=max(0,-cos(a));
  const grooves=.009*bottom**2*cos(18*r*sin(a))*(1-ramp(-.6,.3,x));
  return [x,y+cos(a)*(h+lift+grooves),sin(a)*(r+lift)];
 };
 shell(pose,coat,84,72,body);
 const dorsal=material('crest');
 shell(pose,dorsal,21,18,(t,a)=>{
  const [x,y,width,thick]=profile([[.195,.571,.229,.099],[.229,.707,.18,.081],
    [.333,.839,.118,.06],[.431,.887,.057,.033],[.485,.89,.002,.001]],t);
  return [x+width*cos(a),y-(adult?.161:0),thick*sin(a)];
 });
 for(const side of [-1,1]){
  const fin=new T.Group();fins.push(fin);pose.add(fin);
  fin.position.set(-.146,-.217,side*(adult?.563:.68));
  foil(fin,silk,side,[
   [0,0,-.17,.129,.06,.031],[.014,-.014,-.024,.169,.102,-.124],
   [.049,-.089,.122,.216,.128,-.624],[.133,-.178,.27,.237,.112,-.764],
   [.248,-.252,.391,.189,.091,-.711],[.364,-.306,.465,.12,.061,-.517],
   [.481,-.301,.49,.003,.003,-.281]
  ]);
  if(adult)fin.scale.set(1.577,1.19,1.692);
  else fin.scale.set(1.06,1.14,.923);
  for(const child of fin.children)child.geometry.setAttribute('rest',child.geometry.attributes.position);
  // Broad swept tips and a shallow V-shaped notch. The inner edges of both
  // lobes join the peduncle and flex with the same phase as the body.
  const blades=[[1.641,.146,0,.112,.097,.719],[1.679,.238,.103,.152,.084,1.15],
    [1.752,.318,.246,.219,.091,1.24],[1.793,.389,.418,.227,.088,1.31],
    [1.854,.49,.584,.193,.057,1.18],[1.921,.549,.722,.115,.046,.95],
    [1.982,.623,.803,.052,.028,.679],[2.018,.659,.823,.001,.001,.436]];
  foil(pose,fluke,side,blades.map(([x,y,z,w,h,a])=>[
   x+(adult?.22:0)+(side<0?-.455:.014)*z,y+(adult?.041:0)+(side<0?.147:-.066)*z,
   z*(adult?1.22:1),w*(adult?1.31:1.123),h,a
  ]));
 }
 if(!adult){
  const scarf=material('scarf'),ribbon=material('ribbon');
  const neck=(f,a)=>{
   const t=.466+.081*f+.017*cos(a)+.007*sin(a+.81)-.02*sin(PI*f)*Math.pow(abs(sin(a)),3);
   const p=body(t,a,.029+.033*sin(PI*f)+.012*cos(3*a-10*f));
   p[0]+=.011*sin(2*a+.62);
   return p;
  };
  shell(pose,scarf,10,72,neck);
  const knot=neck(.46,1.21);
  for(let j=0;j<2;j++){
   const rows=j===0?[[0,0,.04,.019],[.259,.119,.162,.105],[.524,.14,.244,.089],
     [.884,.046,.317,.091],[1.172,.153,.31,.104],[1.439,.332,.361,.083]]:
    [[0,0,.02,.035],[.239,-.038,.109,.078],[.541,-.126,.241,.095],
     [.802,-.12,.299,.089],[1.037,-.081,.344,.075],[1.249,.021,.337,.079]];
   shell(pose,ribbon,42,10,(f,a)=>{
    const [x,y,z,r]=profile(rows,f);
    const width=a/PI-1,twist=.41*sin(6.19*f+j);
    const notch=ramp(.885,1,f)*(.118*(1-abs(width)));
    return [knot[0]+x-notch,knot[1]+y+r*width*cos(twist)-.24*f,knot[2]+z+r*width*sin(twist)-.029*width*width];
   },false);
  }
  shell(pose,scarf,18,26,(f,a)=>{
   const r=.127*sin(f*PI);
   return [knot[0]+.13*cos(PI*f),knot[1]+r*cos(a),knot[2]+r*sin(a)+.042];
  });
  const pin=tidePin(T,U);
  pin.position.set(knot[0]-.01,knot[1]+.009,knot[2]+.155);
  pin.rotation.set(-.126,-.422,.1);pin.userData.pin=true;pose.add(pin);
 }
 // Curve the spine as Pip turns to look at the plane. Transport each
 // cross-section in its own normal plane so the belly keeps its volume.
 function bend(x,y,z){
  const origin=-.48,travel=max(0,x-origin),a=min(1.42,travel)*.558;
  const after=max(0,travel-1.42);
  return x<origin?[x,y,z]:[origin+sin(a)/.414+after*cos(a)-z*sin(a),y,(1-cos(a))/.414+after*sin(a)+z*cos(a)];
 }
 for(const m of pose.children){
  if(!m.geometry||m.userData.pin){
   const {x,y,z}=m.position;
   m.position.set(...bend(x,y,z));
   m.rotation.y-=.414*(x+.48);
   continue;
  }
  const mesh=m.geometry,attr=mesh.getAttribute('position');
  mesh.setAttribute('rest',attr.clone());
  for(let j=0;j<attr.count;j++){
   const x=attr.getX(j),y=attr.getY(j),z=attr.getZ(j);
   if(m.material===silk)continue;
   attr.setXYZ(j,...bend(x,y,z));
  }
  mesh.computeVertexNormals();
 }
 function swim(t,joy,yaw,bank,pitch,look=0){
  const phase=t*(adult?2.284:4.052)+(adult?.3:0),blinkAt=(t+(adult?2.81:1.2))%5.8;
  U.tide.value=quiet?.84:phase;
  U.blink.value=max(ramp(.137,.011,abs(blinkAt-4.36)),ramp(.089,.008,abs(blinkAt-4.646)));
  U.cheer.value=clamp(joy);
  U.gaze.value=look;
  const beat=quiet?0:sin(phase);
  pose.rotation.set(pitch+.031*beat,yaw+(quiet?0:.034*cos(phase*.49)),bank-.065*beat,'ZXY');
  fins.forEach((m,i)=>{
   const d=i?1:-1;
   const wave=joy*(.628+.318*sin(phase*2.21));
   m.rotation.set(-d*(.043+.251*beat+wave),-.138+d*(.101+.133*beat),-.088+.166*beat,'YXZ');
  });
 }
 return {actor,swim};
}

// A burst of droplets arcs up from the blowhole and carries a heart away.
function blowKiss(x,y,s,age){
 const f=clamp((age-.44)/1.64);
 if(f<=0||f>=1)return;
 const xx=x-s*.216,yy=y-s*.825;
 if(!quiet)for(let i=0;i<46;i++){
  const t=clamp((age-.424-(i%9)*.048)/1.15),d=i%2?1:-1;
  if(!t||t>=1)continue;
  const v=sin(i*731.2)*.5+.5;
  const X=xx+s*d*(.58+.64*v)*t;
  const Y=yy-s*t*((3.7+1.68*v)-5.02*t);
  const r=s*(.014+.034*sin(32*i)**2)*sin(PI*t)**.47;
  alpha(.88*ramp(1,.68,t));
  if(i%5===0)star(X,Y,1.66*r,'#fff7b9',t*4.5);
  else{
   circle(X,Y,r,'#78dcfda3','#d8fdff',r*.26);
   circle(X-r*.28,Y-r*.32,r*.32,'#fff');
  }
 }
 alpha(1);
 const Y=yy-s*(.125+1.153*(quiet?.35:ramp(0,.94,f)));
 const X=xx-s*(quiet?0:.215*sin(f*4));
 const r=s*.256*sin(f*PI)**.617;
 glow(X,Y,r*2.21,'#ffb78896');littleHeart(X,Y,r);
}
