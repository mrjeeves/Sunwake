// The little couriers share the portrait paint, grain and sun of the
// larger cast. Keep the paint in rest space when a feather or petal bends.
function ridePaint(T,U){
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{sunDir:U.sunDir,night:U.night,storm:U.storm,grain:U.grain,gaze:{value:0}},
  vertexShader:`
   attribute vec3 dye;
   attribute vec2 cut,pose;
   varying vec3 localP,worldN,eye,pigment;
   varying vec2 st,play;
   varying float finish;
   mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
   void main(){
    vec3 p=position,n=normal;
    localP=p;st=uv;play=pose;finish=cut.x;pigment=dye;
    float wing=abs(cut.y),d=sign(cut.y);
    if(wing==1.){
     // The tips lag the shoulder, even during the turn into formation.
     float reach=max(0.,abs(p.x)-.51);
     mat2 flap=turn(d*(.12+.59*sin(8.4*pose.x-reach*.81)));
     vec2 joint=vec2(.51*d,-.18);
     p.xy=flap*(p.xy-joint)+joint;n.xy=flap*n.xy;
     p.z+=.19*reach*cos(pose.x*8.4);
    }else if(wing==2.){
     mat2 flutter=turn(-d*(.48+.46*sin(pose.x*14.6+.68*p.y)));
     p.xz=flutter*p.xz;n.xz=flutter*n.xz;
    }else if(wing==3.){
     p.xy*=.64+.36*pose.y;
     p.z+=length(p.xy)*(.69-.93*pose.y);
    }else if(wing==4.){
     p.x+=.17*sin(4.3*pose.x+3.*p.y)*max(0.,-p.y-.32);
    }
    mat4 frame=modelMatrix*instanceMatrix;
    vec4 P=frame*vec4(p,1.);
    worldN=normalize(mat3(frame)*n);
    eye=cameraPosition-P.xyz;
    if(dye.x<0.)pigment=instanceColor;
    gl_Position=projectionMatrix*viewMatrix*P;
   }`,
  fragmentShader:marineInk+`
   uniform float storm;
   varying vec3 pigment;
   varying vec2 play;
   varying float finish;
   void main(){
    vec3 v=normalize(eye),n=normalize(worldN);
    if(dot(n,v)<0.)n=-n;
    float edge=pow(1.-clamp(dot(n,v),0.,1.),2.);
    vec3 key=normalize(sunDir+vec3(-.26,.53,.31));
    float light=smoothstep(-.81,.94,dot(n,key));
    float gleam=pow(max(0.,dot(n,normalize(key+v))),24.);
    vec3 p=localP,col=pigment;
    vec2 paper=p.xy+p.z*vec2(.43,-.55);
    float brush=wash(29.*paper),silk=fibers(paper*vec2(203.,78.)+.24*brush);
    float kind=floor(finish+.5);
    float gold=0.,gloss=.05,glow=0.;
    if(kind==1.){
     gold=1.;
    }else if(kind==2.){
     // Translucent silk with scalloped bands and a single ocellus.
     float u=st.x,k=st.y*2.-1.;
     float arc=u+.034*cos(13.*k+2.*u),vein=sin(13.*k+1.6*u);
     vec3 russet=vec3(.38,.092,.16);
     col=mix(cream,col,smoothstep(.14,.69,arc+.135*brush));
     col=mix(col,russet,.43*mark(abs(vein),.105));
     col=mix(col,russet,.61*mark(abs(arc-.73),.022));
     col=mix(col,ink,max(smoothstep(.78,.83,arc),smoothstep(.86,.98,abs(k))));
     col=mix(col,cream,.96*disc(vec2(arc-.897,.072*vein),.043));
     col=mix(col,amber,.8*smoothstep(.963,1.,u));
     vec2 q=vec2(u-.557,k+.126)*vec2(1.61,.79);
     col=mix(col,cream,disc(q,.26));col=mix(col,ink,disc(q,.215));
     col=mix(col,vec3(.118,.57,.633),disc(q,.159));
     col=mix(col,cream,gem(q,.152));
     glow=.036+.082*play.y;
    }else if(kind==3.){
     // A heart-shaped facial disc, the same eyes as Oona, and a little
     // moon of ivory down beneath each eye.
     vec2 q=vec2(abs(p.x)-.322,p.y-.18);
     col*=.83+.28*smoothstep(-.29,.77,p.y);
     if(p.z>.035){
      float mask=oval(q+vec2(.002,.016*brush),vec2(.399,.43));
      mask=max(mask,1.-smoothstep(.33,.37,p.y+abs(q.x)*.26));
      col=mix(col,cream,mask);
      col=cheeks(col,(q-vec2(.137,-.204))/vec2(.164,.087),.98);
      float shut=1.-smoothstep(.012,.109,abs(mod(play.x,3.73)-1.24));
      col=portraitEye(col,vec2(q.x*sign(p.x),q.y)/.192,shut,sign(p.x),vec3(.47,.76,.93));
      col=mix(col,ink,.78*oval(q-vec2(.006,.253-.64*q.x*q.x),vec2(.125,.022)));
      col=mix(col,cream,gem(p.xy-vec2(0.,.626),.137));
     }else col=mix(col,amber,.63*mark(abs(.4-p.y+.12*cos(8.*p.x)),.021));
    }else if(kind==4.){
     float vane=st.x-.1*abs(cos(st.y*6.283));
     col*=.76+.28*st.x;
     col=mix(col,amber,.87*smoothstep(.61,.89,vane));
     col=mix(col,cream,.88*mark(abs(vane-.56),.034));
     col+=.19*mark(abs(cos(6.283*st.y)),.105);
    }else if(kind==5.){
     // Light through painted rice paper, shaded at the hoops.
     float a=atan(p.x,p.z);
     float ribs=mark(abs(sin(6.*a)),.066);
     col=mix(col,cream,.92*max(0.,1.-2.93*abs(p.y)));
     col*=1.-.26*ribs-.08*cos(125.*p.y);
     vec2 crest=vec2(sin(3.*a)*.21,p.y);
     col=mix(col,vec3(.67,.086,.115),.87*mark(abs(length(crest)-.124),.014));
     col=mix(col,vec3(.77,.145,.116),gem(crest,.114));
     glow=.13+.82*play.y;
    }else if(kind==6.){
     float u=st.x;
     col=mix(vec3(.82,.13,.24),col,smoothstep(.04,.83,u));
     col=mix(col,cream,.86*smoothstep(.69,.98,u+.057*brush));
     col+=.084*cos(36.*st.y+2.*u)*sin(3.14*u);
     glow=.17;
    }else if(kind==7.){
     vec3 env=reflect(-v,n);
     float line=mark(abs(env.y+.16+.08*sin(7.*env.x)),.048);
     col=mix(vec3(.07,.24,.54),vec3(.33,.94,1.),.55-.45*n.y);
     col+=.22*line+.32*edge+.44*pow(max(0.,-n.y),4.);
     col=mix(col,cream,.9*oval(p.xy-vec2(-.114,.048),vec2(.039,.086)));
     gloss=1.;glow=.16;
    }else if(kind==8.){
     gloss=.55;
    }else if(kind==9.){
     glow=.95;gloss=.64;
    }
    float fleck=.165*brush+.085*silk;
    vec3 lit=mix(vec3(.56,.48,.66),vec3(1.14,1.09,1.),.23+.7*light+.065*n.y);
    col=mix(col*lit,alloy(.5+.5*n.y,light,edge,gleam),gold);
    col*=1.+fleck;
    col*=mix(vec3(1.),vec3(.69,.765,1.),night)*(1.-.2*storm);
    col+=edge*vec3(.235,.224,.29)+gleam*gloss;
    col=mix(col,col*.41+pigment*.69+vec3(.35,.205,.08),glow);
    gl_FragColor=vec4(col,1.);
   }`
 });
}

// Each model is one indexed surface batch. Cords, enamel settings, wings
// and caps get their own normals without making separate draw calls.
function rideModel(T,id){
 const pos=[],ink=[],cut=[],uv=[],ix=[],{profile}=sculpt(T);
 const brass=0xfabe58,cream=0xffefc5,plum=0x41213d,ruby=0xbb3440,sea=0x14637a,blue=0x24395e;
 const coat=-1;
 function surface(n,m,col,fn,material=0,bone=0,open=false){
  const base=pos.length/3,stride=open?m+1:m;
  for(let i=0;i<=n;i++)for(let j=0;j<stride;j++){
   const t=i/n,u=j/m;
   pos.push(...fn(t,u*TAU,u));uv.push(t,u);
   ink.push(col===coat?-1:(col>>16)/255,(col>>8&255)/255,(col&255)/255);
   cut.push(material,bone);
   if(i<n&&j<m){
    const k=base+i*stride+j,l=base+i*stride+(j+1)%stride;
    ix.push(k,l,k+stride,k+stride,l,l+stride);
   }
  }
 }
 function bead(x,y,z,w,h,b,col,mat=0,n=7,m=12,bone=0){
  surface(n,m,col,(t,a)=>{
   const f=t*PI,r=max(.001,sin(f));
   return [x+w*r*cos(a),y-h*cos(f),z+b*r*sin(a)];
  },mat,bone);
 }
 function roundel(rows,n,m,col,mat=0,bone=0){
  surface(n,m,col,(t,a)=>{
   const [y,w]=profile(rows,t);
   return [w*sin(a),y,w*cos(a)];
  },mat,bone);
 }
 function hoop(y,r,b,col=brass){
  surface(4,22,col,(t,a)=>[(r+b*cos(t*TAU))*sin(a),y+b*sin(t*TAU),(r+b*cos(t*TAU))*cos(a)],1);
 }
 // Sweep in the local XY plane. The guide can bow in depth.
 function cord(fn,r,col=brass,mat=1,n=10,bone=0){
  surface(n,5,col,(t,a)=>{
   const [x,y,z]=fn(t),[x0,y0]=fn(max(0,t-.002)),[x1,y1]=fn(min(1,t+.002));
   const k=r*cos(a)/max(.00001,hypot(x1-x0,y1-y0));
   return [x+k*(y1-y0),y-k*(x1-x0),z+r*sin(a)];
  },mat,bone);
 }
 function line(a,b,r,col=brass,mat=1){
  cord(t=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)],r,col,mat,2);
 }
 function gemStar(x,y,z,r,col=brass,mat=1){
  surface(9,40,col,(t,a)=>{
   const l=r*max(.001,sin(PI*t))*(.55+.45*pow(.5+.5*cos(5*a),2.3));
   return [x+sin(a)*l,y+cos(a)*l,z-.264*r*cos(t*PI)];
  },mat);
 }
 function moon(x,y,z,r,col,mat,roll=0){
  surface(23,9,col,(t,a)=>{
   const b=PI*t,f=pow(max(.001,sin(b)),.64);
   const X=r*cos(b),Y=r*(.36-.88*f+.31*f*cos(a));
   return [x+X*cos(roll)-Y*sin(roll),y+X*sin(roll)+Y*cos(roll),z+.27*r*f*sin(a)];
  },mat);
 }
 function tassel(y){
  bead(0,y,0,.052,.067,.052,brass,1);
  roundel([[y-.203,.052],[y-.17,.046],[y-.05,.016]],5,10,ruby,0,4);
 }
 if(id==='owlet'){
  // A fledgling has a fuller face and shorter primaries than Oona.
  bead(0,-.35,-.12,.63,.579,.58,coat,0,11,16);
  bead(0,-.444,.104,.484,.428,.43,cream);
  bead(0,.167,.021,.783,.691,.676,coat,3,17,28);
  for(const d of [-1,1]){
   surface(6,7,coat,(t,a)=>{
    const w=.177*(1-t*t)+.001;
    return [d*(.418+.29*t+w*cos(a)),.487+.54*t-.092*t*t,-.02-.326*t*t+w*sin(a)];
   },4);
   bead(.238*d,-.826,.092,.113,.112,.157,brass,1,5,8);
   // Two overlapping rows of tapered feathers bend from the same wrist.
   for(let row=0;row<2;row++)for(let j=0;j<6-row;j++){
    const f=j/(5-row),reach=(row?.65:1)*(1.39-.7*f);
    surface(6,5,coat,(t,a)=>{
     const w=(.162-.039*row)*pow(max(.001,sin(PI*t)),.64);
     return [d*(.45+t*reach),-.163+t*(.65-f*1.04)-.116*sin(t*PI)+w*cos(a),
      -.01+.16*row-.41*f-.29*t+.45*w*sin(a)];
    },4,d);
   }
  }
  surface(7,12,0xf79936,(t,a)=>{
   const r=.136*(1-t*t)+.002;
   return [r*cos(a),.047-.157*t+.75*r*sin(a),.627+.246*t];
  },8);
  // A scarlet postal collar and the little brass throat pin.
  cord(t=>[(t-.5)*1.18,-.211-.247*sin(t*PI),.147+.34*sin(t*PI)],.077,ruby,0,16);
  bead(0,-.468,.558,.112,.108,.067,brass,1,6,8);
  for(const d of [-1,0,1])surface(7,6,coat,(t,a)=>{
   const w=.128*sin(PI*t);
   return [t*.34*d+w*cos(a),-.53-.32*t+.45*w*sin(a),-.39-.81*t+.16*abs(d)];
  },4);
 }else if(id==='moth'||id==='butterfly'){
  const sun=id==='moth';
  for(const d of [-1,1]){
   // Fan the vein pattern out from the thorax. The hindwing continues
   // past the lower lobe into a pair of narrow swallow tails.
   for(const front of [0,1]){
    surface(sun?9:4,sun?26:8,front?sun?0xffac38:0xfe8198:sun?0xe86138:0xa43e78,(t,a,u)=>{
     const f=u*2-1,k=t,width=k*(1-.21*t);
     const shape=.93+.11*sqrt(max(0,1-f*f))-.21*f*f+.027*cos(13*f);
     const x=front?.59-.108*f:.327+.186*f;
     const y=front?.27+.33*f:-.27+.196*f-.24*pow(1-u,6);
     return [d*(.021+k*x*shape+.045*width*(1-f*f)),
      k*y*shape+.093*sin(t*PI)*(front?u:u-1),.078*sin(PI*t)-.067*f*f*k+(front?.043:-.02)];
    },2,d*2,true);
   }
   if(sun){
    cord(t=>[d*(.027+.155*t),.141+.183*t-.099*t*t,.077],.011,plum,0,7);
    bead(d*.182,.225,.077,.022,.026,.02,cream,9,4,6);
   }
  }
  bead(0,-.063,.054,.061,.23,.059,plum,8,sun?8:4,sun?9:5);
  if(sun){
   bead(0,.121,.062,.066,.071,.06,brass,1);
   for(const y of [-.136,-.045,.045])bead(0,y,.111,.035,.022,.021,cream,9,4,6);
  }
 }else if(id==='bloom'){
  for(let j=0;j<15;j++){
   const inner=j>=9,a=j*2.4;
   surface(8,7,inner?0xff9884:0xff7398,(t,b,u)=>{
    const f=u*2-1,w=(inner?.125:.165)*pow(max(.001,sin(PI*t)),.51)*f;
    const l=t*(inner?.341:.54)*(1-.081*exp(-f*f*20));
    const z=.029*sin(j*4)*t+.081*t*t+.063*t*f*f+(inner?.102*t:.004);
    return [l*cos(a)-w*sin(a),l*sin(a)+w*cos(a),z];
   },6,3,true);
  }
  bead(0,0,.082,.124,.12,.089,0xff9c33,8);
  for(let j=0;j<13;j++){
   const a=2.4*j,r=.137*sqrt(j/13);
   bead(r*sin(a),r*cos(a),.169-.023*sin(j),.026,.026,.036,brass,1,4,6);
  }
 }else if(id==='lantern'){
  roundel([[-.35,.167],[-.29,.279],[-.12,.36],[.1,.367],[.29,.281],[.35,.167]],11,20,0xff803e,5);
  for(const d of [-1,1]){
   hoop(d*.271,.298,.016);hoop(d*.309,.26,.012);
   bead(0,d*.348,0,.217,.065,.217,plum,8,4,14);
   hoop(d*.38,.182,.017);
  }
  cord(t=>[.089*cos(t*PI),.394+.079*sin(t*PI),0],.012);
  tassel(-.42);
 }else if(id==='bells'){
  roundel([[-.25,.391],[-.19,.361],[-.094,.281],[.154,.23],[.286,.147],[.312,.009]],18,28,brass,1);
  hoop(-.237,.387,.039);hoop(-.129,.313,.014);hoop(.184,.22,.017);
  roundel([[-.056,.272],[.041,.252],[.114,.244]],6,24,sea,8);
  for(let j=0;j<10;j++){
   const a=j*PI/5;
   bead(.26*sin(a),.032,.26*cos(a),.024,.041,.024,brass,1,4,6);
  }
  bead(0,-.311,0,.102,.115,.102,plum,8);
  bead(0,.323,0,.077,.092,.077,ruby,8);
  cord(t=>[.096*cos(t*PI),.353+.136*sin(t*PI),0],.022);
 }else if(id==='dew'){
  roundel([[-.448,.003],[-.407,.157],[-.29,.288],[-.144,.326],[.024,.291],[.253,.135],[.511,.005]],21,24,0x86f7ff,7);
  bead(.083,-.241,.296,.061,.027,.028,cream,9);
 }else if(id==='star'){
  gemStar(0,0,0,1.06);
  gemStar(0,0,.145,.814,0xffce52,9);
  bead(0,0,.353,.164,.164,.088,cream,9);
 }else if(id==='crescent'){
  moon(0,0,0,1.03,brass,1);moon(0,.04,.071,.96,sea,8);
  moon(0,.116,.089,.9,0x69fff1,9);
  gemStar(0,-.51,.36,.29);
  for(const d of [-1,1])bead(d,.36,0,.086,.094,.092,brass,1);
 }else if(id==='kite'||id==='gust'){
  const kite=id==='kite';
  for(let j=0;j<4;j++){
   const a=j*PI*.5;
   if(kite){
    const x=cos(a)*.382,y=sin(a)*(j===1?.49:.419),X=-sin(a)*.382,Y=cos(a)*(j===0?.49:.419);
    surface(7,7,[cream,0xd64250,0xf98864,sea][j],(t,b,u)=>[
     mix(x,X,u)*t,mix(y,Y,u)*t,.156*(1-t)+.065*sin(PI*u)*t],0,0,true);
    line([0,0,.162],[x,y,0],.012);
    line([x,y,0],[X,Y,0],.014);
    line([.8*x,.8*y,.048],[.8*X,.8*Y,.048],.009,plum,0);
   }else{
    // Pinwheel sails twist away from their shared brass pin.
    surface(10,7,[cream,sea,0xee6452,0x65e3cb][j],(t,b,u)=>{
     const x=t*.495,y=.193*sin(t*PI)+.48*t*(u-.5);
     return [x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),.157*t*cos(PI*u)+.046*sin(t*TAU)];
    },0,0,true);
    cord(t=>[t*.495*cos(a)-.24*t*sin(a),t*.495*sin(a)+.24*t*cos(a),-.157*t],.013);
   }
  }
  gemStar(0,0,.181,.151);bead(0,0,.209,.056,.056,.061,ruby,8);
  if(kite)for(const d of [-1,1]){
   cord(t=>[d*(.093*t+.058*sin(t*PI)),-.403-.233*t,-.056*t],.026,ruby,0,10,4);
  }
 }else if(id==='note'){
  bead(-.19,-.29,0,.53,.368,.275,blue,8);
  bead(-.19,-.29,.087,.453,.3,.244,brass,1);
  line([.249,-.28,0],[.249,1.29,0],.083,blue,8);
  surface(9,6,ruby,(t,b,u)=>[.24+.77*t,1.3-.497*t-.445*u+.122*sin(PI*t),.21*sin(PI*t)],0,0,true);
 }else if(id==='arrow'){
  // The warding sign is a gilded wind vane. Its direction stays legible
  // in silhouette even with the sky or a lamp immediately behind it.
  bead(0,0,0,1,1,.174,coat,8,10,24);
  cord(t=>[.98*cos(t*TAU),.98*sin(t*TAU),.033],.066,brass,1,28);
  for(const d of [-1,1]){
   line([.01,d*.455,.19],[.489,0,.19],.117,cream,9);
   line([-.457,d*.29,.18],[-.15,0,.18],.065,cream,9);
  }
  line([-.462,0,.184],[.37,0,.184],.107,cream,9);
 }else if(id==='letter'||id==='roost'||id==='moonLetter'||id==='moonPost'){
  const post=id==='roost'||id==='moonPost';
  if(post){
   // A glazed, swept roof, brass ridge, lacquered cabinet and tassel.
   roundel([[-1.09,.019],[-.775,.796],[.35,.83],[.46,.689]],8,12,blue,8);
   roundel([[.329,1.19],[.436,.923],[.73,.636],[1.22,.109]],12,16,sea,8);
   hoop(.33,1.18,.044);hoop(-.741,.786,.054);
   for(let j=0;j<10;j++){
    const a=j*PI/5;
    cord(t=>{const r=.11+.99*t*t;return [r*cos(a),1.18-.826*t,r*sin(a)]},.026);
   }
   bead(0,1.286,0,.109,.161,.109,brass,1);
   bead(0,-1.12,0,.088,.141,.088,ruby,8);
  }else{
   // The folds meet on a raised seam behind the wax.
   for(const d of [-1,1]){
    const tip=[0,-.186,.093];
    surface(3,4,d>0?cream:0xffd89b,(t,z,u)=>[(u-.5)*1.96*t,mix(tip[1],.63*d,t),.109*(1-t)],0,0,true);
    surface(4,4,0xf1a659,(t,z,u)=>[t*.98*d,mix(-.186,(u-.5)*1.26,t),.081*(1-t)],0,0,true);
    line([.98*d,.63,0],tip,.027,plum,0);
    line([.98*d,-.63,0],tip,.019,brass,1);
    line([-.98,d*.63,0],[.98,d*.63,0],.036,brass,1);
    line([d*.98,-.63,0],[d*.98,.63,0],.036,brass,1);
    line([.88*d,-.63,0],[.88*d,.63,0],.037,ruby,0);
   }
  }
  const z=post?.87:.112,y=post?-.297:-.084,r=post?.657:.537;
  bead(0,y,z,r,r,.143,coat,8,10,24);
  cord(t=>[r*.963*cos(TAU*t),y+r*.963*sin(TAU*t),z+.049],r*.066,brass,1,28);
  // The wax colour and relief travel together. The symbol is part of
  // the model, so light follows it as the letter flies to its post.
  if(id==='moonLetter'||id==='moonPost')moon(0,y+.101*r,z+.17,.73*r,cream,9,-.79);
  else gemStar(0,y,z+.157,r*.81,cream,9);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('dye',new T.Float32BufferAttribute(ink,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setAttribute('cut',new T.Float32BufferAttribute(cut,2));
 geometry.setIndex(ix);geometry.computeVertexNormals();
 return geometry;
}

function rideWorkshop(T,parent,U){
 const pieces=new Map(),part=new T.Object3D(),color=new T.Color();
 const shader=ridePaint(T,U);
 function make(id){
  const capacity=({owlet:7,butterfly:32,lantern:13,bloom:4,star:2,arrow:2,roost:2,letter:4,moonLetter:4,moonPost:2})[id]||1;
  const geometry=rideModel(T,id);
  const pose=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('pose',pose);
  const batch=new T.InstancedMesh(geometry,shader,capacity);
  batch.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  batch.name='Ride · '+id;batch.frustumCulled=false;batch.count=0;
  pieces.set(id,batch);parent.add(batch);return batch;
 }
 // The first encounter primes the shared instanced program in the world's
 // parallel compile pass. All other models are only made on demand.
 make('moth').visible=false;
 function begin(){
  for(const batch of pieces.values()){batch.visible=false;batch.count=0}
 }
 function place(id,p,size,yaw,pitch,roll=0,tint=0xffffff,t=0,charge=0){
  if(!(size>.0001))return;
  const batch=pieces.get(id)||make(id),i=batch.count;
  if(i>=batch.instanceMatrix.count)return;
  part.position.set(p.x,p.y,-p.s);
  part.rotation.set(pitch,-yaw,roll,'YXZ');
  part.scale.setScalar(size);part.updateMatrix();
  batch.setMatrixAt(i,part.matrix);
  batch.setColorAt(i,color.setRGB((tint>>16)/255,(tint>>8&255)/255,(tint&255)/255));
  batch.geometry.attributes.pose.setXY(i,quiet?0:t,charge);
  batch.count++;
 }
 function show(){
  for(const batch of pieces.values())if(batch.count){
   batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=batch.geometry.attributes.pose.needsUpdate=true;
   batch.visible=true;
  }
 }
 return {begin,place,show};
}
