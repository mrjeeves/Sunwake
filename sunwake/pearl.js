// Pearl, keeper of the spray letter. One coat material across the whole
// animal, including the backs of the flippers. View-independent markings.
function pearlPaint(T,sky){
 const U={sunDir:sky.U.sunDir,grain:sky.U.grain,night:sky.U.night,
  tide:{value:0},mature:{value:0},cheer:{value:0},blink:{value:0},gaze:{value:0}};
 const paint=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,
  vertexShader:`
   attribute float patchID;
   varying float part;
   varying vec3 localP,worldN,eye;varying vec2 st;
   void main(){
    part=patchID;
    localP=position;st=uv;
    worldN=(vec4(normalMatrix*normal,0.)*viewMatrix).xyz;
    eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:marineInk+`
   varying float part;
   vec3 muzzle(vec3 c,vec3 p){
    vec2 q=vec2(abs(p.x),p.y);
    vec2 z=q-vec2(.281,.251);
    float arch=z.y-.229+3.9*z.x*z.x+.19*z.x-.022*cheer;
    float brow=mark(length(vec2(arch,max(abs(z.x)-.056,0.))),.013);
    c=mix(c,vec3(.161,.208,.384),.836*brow);
    c=cheeks(c,(q-vec2(.397,.071))/vec2(.147,.078),.93);
    c=portraitEye(c,vec2(sign(p.x)*z.x,z.y)/.142,blink,sign(p.x),vec3(.237,.713,.916));
    float line=q.y-.003-5.361*pow(abs(q.x-.069),2.);
    float lip=mark(length(vec2(line,max(q.x-.135,0.))),.012);
    float mouth=oval(q-vec2(.0,.003),vec2(.066,.009+.079*cheer));
    c=mix(c,ink,max(lip,mouth));
    c=mix(c,vec3(1.,.536,.564),mouth*smoothstep(-.004,.036,-q.y));
    c=mix(c,ink,oval(q-vec2(0.,.085),vec2(clamp(.069+.458*(q.y-.075),.035,.093),.045)));
    c=mix(c,vec3(.608,.682,.894),oval(p.xy-vec2(-.014,.098),vec2(.023,.009)));
    float dots=disc(q-vec2(.16,.021),.012)+disc(q-vec2(.216,-.012),.009)+disc(q-vec2(.159,-.036),.008);
    c=mix(c,vec3(.536,.277,.325),.717*dots);
    return c;
   }
   void main(){
    vec3 p=localP,N=normalize(worldN),V=normalize(eye);
    if(dot(V,N)<0.)N=-N;
    float up=.5+.5*N.y;
    vec3 key=normalize(sunDir+vec3(-.148,.52,.168));
    float light=smoothstep(-.858,.812,dot(key,N));
    float edge=pow(1.-clamp(dot(V,N),0.,1.),2.46);
    vec2 uv=vec2(p.x+p.z*.686,p.y+.148*p.x-.792*p.z);
    float dye=wash(uv*vec2(19.,8.));
    float down=fibers(uv*vec2(265.,83.));
    float fuzz=.034*down+.047*dye;
    float exposure=.394*light+.517*up+.052+fuzz;
    vec3 glow=mix(vec3(1.,.747,.394),vec3(.579,.846,1.),night);
    vec3 pool=mix(vec3(.278,.341,.659),vec3(.419,.786,.947),smoothstep(.03,.62,exposure));
    pool=mix(pool,vec3(.664,.892,.993),smoothstep(.414,.948,exposure));
    if(mature<.5)pool=mix(pool,vec3(.69,.62,.84)*(.65+.6*exposure),.59);
    vec3 silk=mix(vec3(.728,.514,.669),vec3(.995,.902,.769),smoothstep(.045,.584,exposure));
    silk+=.163*exposure;
    vec3 c=pool;
    if(part<.5){
     // The ivory face has two crests, dipping into a little widow's peak.
     vec2 a=vec2(abs(p.x),p.y);
     float brow=.596+.08*sin(a.x*9.4)-.122*smoothstep(.339,.631,a.x);
     float cap=length(vec2((a.x-.24)*1.077,(a.y-.204)*.857))+.295*(a.y-brow);
     float mask=(1.-smoothstep(.296,.401,cap+fuzz)) * smoothstep(.056,.445,p.z);
     c=mix(pool,mix(silk,vec3(.906,.981,1.),.406),mask*.831);
     float muzzleEdge=.174+.056*sin(10.7*a.x)-.184*smoothstep(.09,.42,a.x);
     float bib=(1.-smoothstep(muzzleEdge-.073,muzzleEdge+.049,a.y+fuzz))*smoothstep(.271,.544,p.z);
     c=mix(c,silk,bib);
     float cheeks=exp(-length((a-vec2(.292,.228))*vec2(.82,1.13))*8.);
     c-=vec3(.264,.293,.091)*cheeks;
     // A wash of indigo spots behind the ears, never on the eyes.
     vec2 u=vec2(p.x+.516*p.z,p.y+.25*p.x)*7.;
     float spot=disc(fract(u+.315*sin(u.yx))-.5,.241)*smoothstep(.252,.6,-p.z+.142);
     c=mix(c,pool*vec3(.366,.541,.801),.388*spot);
     c+=fuzz;
     c=mix(c,cream,.89*gem((a-vec2(.064,.664))*vec2(1.,.681),.042));
     c=mix(c,mint,.871*disc(a-vec2(.115,.701),.013));
     if(p.z>.29)c=muzzle(c,p);
    }else if(part<1.5){
     c=mix(c,silk,smoothstep(.083,.241,p.z+fuzz-.362*abs(p.x)));
     c*=.81+.19*smoothstep(.346,.63,-p.y);
    }else if(part<2.5){
     float cuff=smoothstep(.65,.86,st.x+.67*fuzz+.045*sin(18.*p.y));
     c=mix(pool,pool*vec3(.416,.659,.847),.719*smoothstep(.28,.866,st.x));
     c=mix(c,silk,cuff*.912);
    }else{
     float hem=st.x;
     c=mix(vec3(.059,.144,.299),vec3(.054,.694,.683),exposure);
     if(mature<.5)c=mix(vec3(.233,.065,.264),vec3(.96,.294,.31),exposure);
     c+=vec3(.195,.132,.08)*smoothstep(.22,.51,hem);
     float goldLine=mark(abs(hem-.841),.048)+mark(abs(hem-.181),.024);
     c=mix(c,alloy(up,light,edge,0.),clamp(goldLine,0.,1.));
     c+=.078*dye;
    }
    c*=mix(vec3(1.),vec3(.799,.838,.989),night);
    c+=edge*(glow*(.136+.294*light)+vec3(.088,.09,.116));
    gl_FragColor=vec4(c,1.);
   }`});
 return {U,paint};
}
function pearlCompanion(T,sky,scene,soloist=false){
 const {profile,shell}=sculpt(T);
 const root=new T.Group(),body=new T.Group(),head=new T.Group(),paws=[],tail=new T.Group();
 root.add(body);body.add(head,tail);scene.add(root);
 const {U,paint}=pearlPaint(T,sky);
 U.mature.value=soloist?0:1;
 function coat(parent,id,n,m,sample){
  const g=shell(parent,paint,n,m,sample).geometry;
  g.setAttribute('patchID',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(id),1));
 }
 const face=[[-.304,.004,.001],[-.29,.237,.259],[-.217,.435,.402],[-.083,.601,.512],
   [.096,.675,.596],[.333,.648,.583],[.526,.566,.519],[.701,.406,.385],[.786,.244,.242],[.83,.001,.001]];
 coat(head,0,42,64,(t,a)=>{
  const [y,w,d]=profile(face,t),x=w*sin(a);
  const muzzle=Math.exp(-33*(abs(x)-.115)**2-43*(y-.041)**2);
  return [x,y,.06+d*cos(a)+.103*muzzle*max(0,cos(a))];
 });
 const torso=[[-.115,.217,.185,.033],[-.294,.407,.381,.051],[-.581,.481,.426,.047],
  [-.796,.414,.403,-.063],[-.942,.308,.34,-.212],[-1.055,.124,.168,-.43],[-1.066,.01,.01,-.509]];
 coat(body,1,31,36,(t,a)=>{
  const [y,w,d,z]=profile(torso,t);
  return [w*sin(a),y,z+d*cos(a)];
 });
 const fore=[[0,.006,.005],[.089,.142,.082],[.259,.187,.089],[.437,.166,.073],[.618,.114,.048],[.685,.049,.03],[.709,.001,.002]];
 tail.position.set(0,-.908,-.326);
 for(const d of [-1,1]){
  const paw=new T.Group();
  paw.position.set(d*.357,-.372,.073);body.add(paw);paws.push(paw);
  coat(paw,2,22,16,(t,a)=>{
   const [x,w,r]=profile(fore,t);
   return [d*x,w*cos(a)-.398*x*x,r*sin(a)-.134*x+.094*t*t-.033*cos(a)];
  });
  coat(tail,2,19,14,(t,a)=>{
   const [x,w,r]=profile(fore,t);
   return [d*(.063+.47*x+1.06*w*cos(a)),.367*w*cos(a)-.751*x-.033*sin(PI*t)+.629*r*sin(a),-.301*x-r*sin(a)];
  });
 }
 // Gather the cape into shell pleats below the chin.
 coat(body,3,14,72,(t,a)=>{
  const pleat=cos(a*11),k=.378+.201*t-.035*t*t+.023*pleat*t+.028*sin(PI*t);
  return [k*sin(a),-.19-.247*t-.068*cos(a)-.024*t*t*pleat,.058+k*cos(a)];
 });
 const comb=marineJewels(T,U),pin=marineJewels(T,U);
 for(const d of [-1,1])for(let j=0;j<3;j++){
  comb.surface(3,12,5,(t,a)=>{
   const r=.009-.007*t;
   return [d*(.163+(.556-.039*j)*t),.033-.038*j+(.128-.089*j)*t-.081*t*t+r*cos(a),
    .698-.167*t-.013*j+r*sin(a)];
  });
 }
 if(!soloist){
  // Only Pearl wears the camellia. Her brother has a red choir cape.
  const cx=.398,cy=.592,cz=.385;
  comb.bead(2,cx-.015,cy+.107,cz-.039,.063,.169,.036,-.438);
  comb.bead(2,cx+.113,cy-.068,cz-.039,.071,.16,.041,1.115);
  for(let k=0;k<5;k++){
   const a=TAU*k/5+.218;
   comb.bead(4,cx+.086*sin(a),cy+.086*cos(a),cz-.037*(cos(a)+sin(a)),.079,.112,.056,-a);
  }
  comb.bead(0,cx,cy,cz+.056,.077,.077,.041);
  comb.bead(5,cx,cy,cz+.087,.052,.052,.033);
 }
 head.add(comb.build());
 for(let k=-3;k<=3;k++){
  const a=k*.287;
  pin.bead(0,.098*sin(a),-.511+.096*cos(a),.598-.015*abs(k),.033,.091,.026,-a);
 }
 pin.bead(1,0,-.499,.605,.08,.08,.031);
 pin.band(0,0,-.499,.635,.07,.012);
 pin.bead(5,0,-.499,.642,.054,.054,.038);
 body.add(pin.build());
 function animate(t,joy,roll){
  if(soloist)t=t*1.18+.92;
  if(quiet)t=0;
  const loop=t*3.12,beat=sin(loop);
  U.cheer.value=clamp(joy);U.tide.value=loop;
  U.blink.value=max(ramp(.134,.022,abs((t+.29)%4.91-4.737)),ramp(.87,.997,joy));
  U.gaze.value=.659*sin(t*1.73);
  body.rotation.set(.061*beat,-.093*cos(t*1.57),.052*sin(t*1.37));
  head.rotation.set(.052*sin(t*2.06)-joy*.108,.143*cos(t*1.134),.109*sin(t*1.592)-.2*roll);
  tail.rotation.x=.273*sin(loop-.857);
  paws.forEach((paw,i)=>{
   const d=i?1:-1;
   const greet=soloist?1.2*joy:i?ramp(.24,.84,joy)*(1.316+.301*sin(t*9)):0;
   paw.rotation.set(.211*beat,-d*(.284+.343*cos(loop+i*.511)),d*(.213*sin(loop+i*.413)-.622+greet));
  });
 }
 return {root,animate};
}
