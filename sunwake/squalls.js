// The little pink squalls share a single surface. Bake a soft union of
// billows on a small grid once, then animate the sheet in the vertex shader.
function squallSculpt(T){
 const xyz=[],index=[],seams=[];
 function vertex(p,kind,u=0,v=0){
  const i=xyz.length/3;
  xyz.push(...p);seams.push(kind,u,v);
  return i;
 }
 const lobes=[];
 function puff(x,y,z,w,h,d,blend=.13){
  lobes.push([x,y,z,1/(w*w),1/(h*h),1/(d*d),min(w,h,d),blend]);
 }
 puff(0,.014,0,1.179,.976,1.03);
 puff(.079,.878,-.09,.713,.666,.762,.119);
 puff(-.193,1.28,.08,.436,.484,.509,.122);
 puff(-.488,1.455,.162,.367,.303,.317,.091);
 puff(-.649,1.337,.184,.181,.177,.213,.083);
 for(const d of [-1,1]){
  puff(d*.852,.644,-.073,.526,.565,.691,.094);
  puff(d*1.36,.005,-.066,.675,.655,.743,.101);
  puff(d*1.818,-.097,-.161,.501,.433,.441,.086);
  puff(d*1.983,.121,-.099,.265,.238,.252,.069);
  puff(d*1.139,-.391,-.033,.569,.506,.653,.117);
  puff(d*.539,-.523,.069,.529,.472,.714,.099);
  puff(d*.793,-.234,.496,.477,.422,.423,.094);
  puff(d*1.394,.016,.44,.382,.385,.36,.081);
  puff(d*.784,.479,.415,.379,.443,.393,.077);
  puff(d*1.051,.124,-.567,.552,.553,.426,.138);
 }
 // Place a vertex at the average crossing of each occupied cell. The
 // gradient over its eight corners gives the light a continuous normal.
 const W=64,H=43,D=31,step=.081,L=W*H;
 const field=new Float32Array(L*D),cell=new Int32Array(field.length);
 field.fill(1);
 for(const [x,y,z,a,b,c,r,k] of lobes){
  const bounds=(q,radius,start,n)=>[max(0,floor((q-radius-start)/step)),min(n-1,Math.ceil((q+radius-start)/step))];
  const m=1+(k+.14)/r;
  const [i0,i1]=bounds(x,m/Math.sqrt(a),-2.55,W);
  const [j0,j1]=bounds(y,m/Math.sqrt(b),-1.41,H);
  const [l0,l1]=bounds(z,m/Math.sqrt(c),-1.215,D);
  for(let l=l0;l<=l1;l++)for(let j=j0;j<=j1;j++){
   const off=(l*step-1.215-z)**2*c+(j*step-1.41-y)**2*b;
   for(let i=i0;i<=i1;i++){
    const slot=i+j*W+l*L,v=field[slot];
    const f=(Math.sqrt(off+(i*step-2.55-x)**2*a)-1)*r;
    const h=max(0,k-abs(f-v));
    field[slot]=min(f,v)-h*h/(4*k);
   }
  }
 }
 const strides=[1,W,L],offsets=[0,1,W,W+1,L,L+1,L+W,L+W+1];
 const normals=[];
 for(let k=0;k<D-1;k++)for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){
  const p=i+j*W+k*L;
  let mask=0;
  for(let h=0;h<8;h++)if(field[p+offsets[h]]<0)mask|=1<<h;
  if(!mask||mask===255)continue;
  const sum=[0,0,0],grad=[0,0,0];
  let count=0;
  for(let axis=0;axis<3;axis++)for(let h=0;h<8;h++){
   if(h&(1<<axis))continue;
   const off=p+offsets[h],a=field[off],b=field[off+strides[axis]];
   grad[axis]+=b-a;
   if((a<0)===(b<0))continue;
   sum[0]+=h&1;sum[1]+=(h>>1)&1;sum[2]+=h>>2;
   sum[axis]+=a/(a-b);count++;
  }
  const len=hypot(...grad)||1;
  const pos=[(i+sum[0]/count)*step-2.55,(j+sum[1]/count)*step-1.41,(k+sum[2]/count)*step-1.215];
  const a=cell[p]=vertex(pos,0);
  normals.push(...grad.map(n=>n/len));
  for(let axis=0;axis<3;axis++){
   if((field[p]<0)===(field[p+strides[axis]]<0))continue;
   const u=strides[(axis+1)%3],v=strides[(axis+2)%3];
   const b=cell[p-u],c=cell[p-u-v],d=cell[p-v];
   if(field[p]<0)index.push(a,b,c,c,d,a);
   else index.push(a,d,c,c,b,a);
  }
 }
 // Each decorative piece is a patch of the same indexed mesh. The two
 // coordinates follow the fabric, even when a gust lifts its tails.
 function patch(n,m,kind,point){
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const a=vertex(point(i/n,j/m),kind,i/n,j/m),w=n+1;
   if(i&&j)index.push(a-w-1,a-w,a,a,a-1,a-w-1);
  }
 }

 function stone(kind,x,y,z,w,h,d,angle=0,n=14){
  patch(n,8,kind,(u,v)=>{
   const s=sin(v*PI),a=TAU*u,X=w*s*cos(a),Y=-h*cos(v*PI);
   return [x+X*cos(angle)-Y*sin(angle),y+X*sin(angle)+Y*cos(angle),z+d*s*sin(a)];
  });
 }
 function star(x,y,z,size){
  // A miniature of the four-point star stamped on the paper plane.
  const rim=[0,1,.28,.32,.897,0,.28,-.28,0,-1,-.28,-.28,-.897,0,-.28,.32,0,1];
  patch(8,2,3,(u,v)=>{
   const i=round(u*8)*2,R=.024+sin(PI*v)*size;
   return [x+rim[i]*R,y+rim[i+1]*R,z+(v-.5)*size*1.12];
  });
  stone(4,x,y,z+size*.491,.237*size,.257*size,.157*size);
 }
 // Rolled silk cravat with brass piping, asymmetric tails and a sun clasp.
 patch(52,12,1,(u,v)=>{
  const a=u*TAU,b=v*TAU;
  return [(1.045+.133*cos(b))*sin(a),-.841+.181*sin(b)-.059*cos(a)+.044*sin(2*a),(.661+.148*cos(b))*cos(a)];
 });
 for(let j=0;j<2;j++){
  patch(22,5,2,(t,v)=>{
   const width=(.122+.045*t)*(v*2-1),dip=sin(t*PI);
   return [-.82-(1.57-.39*j)*t+.119*pow(sin(v*PI),2)*t**6,
    -.891+width-.236*dip+.223*(1-j*2)*t-.144*j,
    -.105-.517*t+.1*sin(v*PI)+.076*sin(6*t)];
  });
 }
 stone(3,0,-.91,.82,.193,.193,.074);
 stone(4,0,-.91,.863,.155,.155,.087);
 star(0,-.91,.968,.113);
 // The three overlapping primaries rise like a folded courier wing.
 for(const s of [-1,1]){
  for(let k=0;k<3;k++){
   patch(14,10,5,(u,v)=>{
    const f=.203*pow(max(0,sin(u*PI)),.53)*(.88+.14*u);
    const a=1.26-.377*k;
    return [s*(1.074+(.882+.128*k)*u+f*sin(a)*cos(TAU*v)),
     .404-k*.136+(.873-.202*k)*u-.178*sin(u*PI)-f*cos(a)*cos(TAU*v),
     .187+.118*k+f*sin(TAU*v)-.102*u];
   });
  }
 }
 star(.798,.724,.814,.233);
 star(1.078,.817,.674,.091);
 // Two curling streamlines and a few drifting grains of light. These share
 // the squall's bounds, depth and orientation, including its reflection.
 for(const side of [-1,1]){
  patch(38,1,6,(u,v)=>{
   const t=u*4.81-.32;
   const r=.183+.48*u+(v-.5)*.045*sin(PI*u);
   return [side*(2.112+cos(t)*r),.061+sin(t)*r,.204-.19*u];
  });
  for(let i=0;i<5;i++){
   const x=side*(1.598+.91*sin(1.18+i*.79)**2),y=.92-i*.438+.114*cos(i+side);
   const l=.038+.038*sin(8*i+side)**2;
   patch(8,1,7,(u,v)=>{
    const r=(v>.5?l:.001)*(round(u*8)%2?.318:1);
    return [x+cos(u*TAU)*r,y+1.42*sin(u*TAU)*r,.317+i*.073];
   });
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('stitch',new T.Float32BufferAttribute(seams,3));
 geo.setIndex(index);geo.computeVertexNormals();
 geo.attributes.normal.array.set(normals);
 geo.boundingSphere=new T.Sphere(new T.Vector3(),3.44);
 return geo;
}


// Keep the ink on the curved front of the cheek. The outer contour of
// each lid stays still as the eye follows the glider or closes to sneeze.
const squallPortrait=`
 uniform vec4 breath;
 uniform vec3 trimHue;
 uniform float nimbus;
 varying vec3 P,N,W,S;
 const vec3 ink=vec3(.15,.071,.204),milk=vec3(1.,.959,.832);
 float daub(float d,float r){
  float w=clamp(.58*fwidth(d),.002,.096);
  return 1.-smoothstep(r-w,r+w,d);
 }
 float oval(vec2 p,vec2 radius){
  float r=min(radius.x,radius.y);
  return daub(length(p/radius)*r,r);
 }
 float gleam(vec2 p,float w){
  return daub((pow(abs(p.x),.64)+pow(abs(p.y*.78),.64)),pow(w,.64));
 }
 vec3 portrait(vec3 c,vec2 p,float close,float gasp,float look){
  vec2 q=vec2(abs(p.x),p.y);
  vec2 cheek=(q-vec2(.722,-.161))*vec2(.81,1.3);
  float rose=1.-smoothstep(.046,.311,length(cheek));
  c=mix(c,vec3(1.,.305,.416),.81*rose);
  for(int i=0;i<3;i++){
   vec2 mark=cheek-vec2(float(i-1)*.054,.047);
   c=mix(c,vec3(1.,.803,.638),.73*oval(vec2(mark.x-.24*mark.y,mark.y),vec2(.009,.039)));
  }
  c=mix(c,milk,gleam(cheek-vec2(.132,-.014),.035));
  c=mix(c,milk,.89*daub(length(cheek-vec2(.177,.033)),.017));
  // Raised brows pinch together just before the wind comes.
  vec2 arch=q-vec2(.444,.443+.083*gasp);
  float arc=arch.y+arch.x*arch.x*1.98+arch.x*(.387-.72*gasp);
  c=mix(c,vec3(.405,.127,.272),daub(length(vec2(arc,max(0.,abs(arch.x)-.101))),.022));
  vec2 eye=q-vec2(.457,.064+.026*gasp);
  float lid=eye.y-.067+eye.x*eye.x*2.99;
  float lash=daub(length(vec2(lid,max(0.,abs(eye.x)-.139))),.032);
  vec2 z=eye;
  z.y=(z.y-.032*close)/max(.034,1.-close);
  z.x-=z.y*.067;
  float iris=oval(z,vec2(.169,.214));
  vec2 gaze=z-vec2(sign(p.x)*look*.032,.012);
  vec3 gem=mix(vec3(.197,.085,.328),vec3(.924,.412,.286),smoothstep(.023,.178,-gaze.y));
  gem=mix(gem,vec3(.094,.042,.165),oval(gaze,vec2(.102,.126)));
  float crescent=daub(abs(length(gaze*vec2(1.,.81))-.119),.013)*smoothstep(.073,.128,-gaze.y);
  gem+=vec3(.43,.31,.146)*crescent;
  vec3 enamel=mix(ink,gem,oval(z+vec2(.0,.011),vec2(.137,.179)));
  enamel=mix(enamel,vec3(.872,.81,1.),.33*oval(gaze-vec2(0.,.091),vec2(.127,.079)));
  gaze.x*=sign(p.x);
  enamel=mix(enamel,milk,daub(length(gaze-vec2(-.046,.072)),.056));
  enamel=mix(enamel,vec3(1.),gleam(gaze-vec2(.055,.008),.039));
  enamel=mix(enamel,milk,daub(length(gaze-vec2(.071,-.076)),.021));
  c=mix(c,enamel,iris*(1.-smoothstep(.69,.95,close)));
  c=mix(c,ink,lash*smoothstep(.57,.956,close));
  // From an upturned smile to a round whistle.
  vec2 lip=q-vec2(0.,-.152);
  float joy=1.-smoothstep(.08,.57,gasp);
  float laugh=daub(length(vec2(max(0.,lip.x-.124),lip.y+.022-3.2*lip.x*lip.x)),.023);
  float smile=oval(lip+vec2(.0,.012),vec2(.118,.092))*(1.-smoothstep(-.016,.018,lip.y+(.016-1.98*lip.x*lip.x)));
  laugh=max(laugh,smile*joy);
  float open=oval(lip+vec2(0.,.032),vec2(.096+.039*gasp,.072+.083*gasp));
  vec3 mouth=mix(ink,vec3(.99,.447,.421),smoothstep(.027,.094,-lip.y));
  c=mix(c,mouth,mix(laugh,open,smoothstep(.31,.592,gasp)));
  return c;
 }`;

function squallSilk(T,sky){
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...sky.U,
  breath:{value:new T.Vector4()},trimHue:{value:new T.Vector3()},whoosh:{value:0},nimbus:{value:0}},
 vertexShader:`
  uniform vec4 breath;
  uniform float whoosh;
  attribute vec3 stitch;
  varying vec3 P,N,W,S;
  void main(){
   P=position;S=stitch;
   float t=breath.x;
   vec3 p=P;
   float side=sign(P.x);
   float curl=smoothstep(1.04,2.43,abs(P.x));
   float wind=sin(t*2.44-abs(p.x)*2.15+.48*side);
   if(S.x>1.5&&S.x<2.5){
    p.y+=S.y*(.159+.22*whoosh)*sin(t*4.13-S.y*6.);
    p.z+=S.y*.133*cos(t*2.49-S.y*4.);
   }else if(S.x>6.5){
    float cycle=t*1.82+P.z*61.+side*1.4;
    p.y+=sin(cycle)*.166;
    p.x+=side*(.125*cos(cycle)+.39*whoosh);
   }else{
    p.y+=curl*(.078+.068*breath.z)*wind;
    if(S.x>4.5&&S.x<5.5)p.y+=S.y*(.099*sin(t*3.74)+.22*whoosh);
    p.z+=curl*.065*cos(t*2.16+P.x*1.96);
    if(S.x>5.5)p.x+=side*(.112+.218*whoosh);
   }
   if(S.x<.5){
    float cheek=exp(-11.*dot(abs(P.xy)-vec2(.819,.223),abs(P.xy)-vec2(.819,.223)));
    p.z+=cheek*.109*breath.z;
    p.x+=cheek*side*.062*breath.z;
   }
   float roll=smoothstep(.96,1.76,P.y);
   p.x+=roll*(.081*sin(2.4*t+P.y)-.169*whoosh);
   p.y+=roll*.044*cos(3.26*t);
   p.x*=1.+.029*sin(t*2.1)+.077*breath.z-.041*whoosh;
   p.y*=1.-.024*sin(t*2.1)+.048*breath.z-.119*whoosh;
   p.z*=1.+.065*breath.z-.052*whoosh;
   W=(modelMatrix*vec4(p,1.)).xyz;
   N=mat3(modelMatrix)*normal;
   gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
  }`,
 fragmentShader:sky.common+squallPortrait+`
  uniform float whoosh;
  void main(){
   vec3 nrm=normalize(N),V=normalize(cameraPosition-W);
   if(dot(nrm,V)<0.)nrm=-nrm;
   float t=breath.x;
   float d=length(cameraPosition-W);
   float edge=1.-clamp(dot(V,nrm),0.,1.);
   float sun=dot(nrm,sunDir);
   float soft=smoothstep(-.73,.91,sun);
   float high=clamp(nrm.y*.5+.5,0.,1.);
   float rim=edge*edge*(.43+.57*soft);
   float top=smoothstep(-.61,1.22,P.y);
   float kind=S.x;
   vec3 c;
   if(kind<.5){
    // Paint follows the surface as the cloud drifts. Soft warm fronts,
    // cool shadows where billows meet and sunlit, downy edges.
    vec2 uv=P.xy+P.z*vec2(.47,-.55);
    float stroke=fb(uv*9.+3.41*P.z)-.5;
    float fleck=n(uv*83.)-.5;
    float scatter=high*.47+soft*.16+.253*top+.081+.132*stroke;
    vec3 violet=mix(vec3(.576,.181,.397),vec3(.435,.182,.491),night);
    vec3 rose=mix(vec3(1.,.413,.521),vec3(.888,.338,.579),night);
    vec3 blush=mix(vec3(1.,.835,.695),vec3(.998,.688,.866),night);
    if(nimbus>.5){
     violet=vec3(.29,.241,.548);
     rose=vec3(.562,.598,.942);
     blush=vec3(.882,.964,1.);
    }
    c=mix(violet,rose,smoothstep(.054,.526,scatter));
    c=mix(c,blush,smoothstep(.49,.91,scatter));
    float face=smoothstep(.43,.76,P.z)*(1.-smoothstep(.63,1.125,abs(P.x)))*(1.-smoothstep(.21,.78,abs(P.y)));
    c=mix(c,mix(vec3(1.,.672,.637),vec3(.987,.586,.713),night),.63*face);
    c=mix(c,vec3(.859,.836,1.),nimbus*face*.61);
    float scallop=smoothstep(1.27,2.33,abs(P.x));
    c=mix(c,mix(rose,milk,high),.69*scallop);
    c+=vec3(.049,.041,.081)*fleck+vec3(.089,.119,.135)*stroke;
    c+=mix(vec3(1.,.728,.358),vec3(.573,.671,1.),night)*rim*.524;
    c+=vec3(.197,.146,.095)*smoothstep(.819,.932,scatter);
    // An ivory curl on the crest follows the silhouette while it bends.
    if(P.y>.908&&P.z>.288){
     vec2 tuft=vec2(-P.x-.331,P.y-1.352);
     float angle=atan(tuft.y,tuft.x);
     float radius=.124+.041*(3.14159-angle);
     float wisp=daub(abs(length(tuft)-radius),.018)*smoothstep(-.18,1.84,angle);
     c=mix(c,milk,.79*wisp);
    }
    if(P.z>.31&&abs(P.x)<1.09&&abs(P.y)<.726)
     c=portrait(c,P.xy,breath.y,breath.z,breath.w);
    // Winding wisps just inside the larger side lobes.
    if(abs(P.x)>1.078&&P.z>.41){
     vec2 q=vec2(abs(P.x)-1.398,P.y-.031);
     float a=atan(q.y,q.x);
     float r=length(q);
     float swirl=daub(abs(r-.14-.036*a),.023)*smoothstep(-3.12,-2.64,a)*(1.-smoothstep(2.12,3.1,a));
     c=mix(c,milk,.74*swirl);
    }
   }else if(kind<2.5){
    float st=kind<1.5?.5+.5*sin(S.z*6.28318):S.z;
    float gold=daub(abs(abs(st-.5)-.348),.042);
    float seam=daub(abs(st-.45),.023)*smoothstep(.34,.49,fract(S.y*65.));
    vec3 cloth=trimHue*(.645+.42*high+.25*soft)+.026*(n(P.xy*96.)-.5);
    cloth+=.11*rim+.035*seam;
    c=mix(cloth,mix(vec3(.897,.533,.188),milk,high),gold);
   }else if(kind<4.5){
    vec3 glint=normalize(V+vec3(-.43,.783,.49));
    float shine=pow(max(0.,dot(glint,nrm)),14.);
    c=kind<3.5?mix(vec3(.831,.304,.092),vec3(1.,.902,.459),.21+.56*high+.23*soft)
       :mix(vec3(.442,.116,.157),vec3(.973,.222,.179),high);
    c+=vec3(.51,.45,.32)*(shine+.68*rim);
   }else if(kind<5.5){
    c=mix(vec3(.967,.591,.368),milk,.11+.46*high+.17*soft+.31*S.y)+.14*rim;
    float vein=daub(abs(S.z-.25-.044*sin(4.*S.y)),.014);
    c=mix(c,vec3(1.,.763,.293),.76*vein*(1.-smoothstep(.57,.94,S.y)));
   }else{
    c=mix(vec3(1.,.657,.392),milk,.6+.36*cos(t*3.+P.z*49.));
    c+=.38*whoosh;
   }
   float far=smoothstep(58.,159.,d);
   c=mix(c,mist(),far*.87);
   gl_FragColor=vec4(c,1.);
  }`
 });
}

// Share geometry and shader programs. Each spirit has independent breathing,
// eyelids and silk colours, with one draw even in the water reflection.
function squallFigure(T,sky,nimbus=false){
 const q=new T.Mesh(sky.gustShape??=squallSculpt(T),squallSilk(T,sky));
 q.name=nimbus?'Nimbus':'Gust cloud';
 q.material.uniforms.nimbus.value=+nimbus;
 return q;
}
function cloudCompanion(T,sky,scene){
 const root=new T.Group(),q=squallFigure(T,sky,true);
 q.scale.setScalar(.669);
 root.add(q);scene.add(root);
 const U=q.material.uniforms;
 U.trimHue.value.set(.318,.276,.641);
 return {root,animate(clock,joy,roll){
  const t=quiet?0:clock;
  const blink=ramp(.125,.042,abs(t%3.89-2.17));
  U.breath.value.set(t,blink,joy<.1?.48:0,clamp(roll*3,-1,1));
 }};
}
function driftingSqualls(T,sky,decor){
 const school=[],dyes=[[.092,.467,.509],[.291,.232,.504],[.693,.165,.262],[.124,.343,.566]];
 return (v,e)=>{
  // Cloud IDs follow the chart. A distant, never-visible neighbour can
  // leave a gap in this array when a later cloud comes into view first.
  school.forEach(q=>q.visible=false);
  if(!v)return;
  for(let i=0;i<region.clouds.length;i++){
   const p=puffPose(i,seaTime()),dx=e.x-p.x,dz=p.s-e.s;
   const range=hypot(dx,dz,e.y-p.y);
   if(range>164||range<.61)continue;
   if(!school[i]){
    school[i]=squallFigure(T,sky);decor.add(school[i]);
   }
   const q=school[i],U=q.material.uniforms;
   const seed=i*2.37+region.id*.83;
   const t=quiet?seed:seaTime()+seed;
   const alert=ramp(9,3.4,range);
   const impact=v.puffHit===i?ramp(1.56,2.32,v.bump):0;
   const breath=clamp(alert*(.77+.23*cos(t*3.14))+impact,0,1);
   const blink=quiet?0:ramp(.148,.039,abs((t+.63)%(3.41+.29*(i%4))-.27));
   U.breath.value.set(t,max(blink,impact),breath,.68*sin(t*1.04)*(1-alert));
   U.whoosh.value=quiet?0:impact;
   U.trimHue.value.set(...dyes[(region.id+i)%dyes.length]);
   q.visible=true;q.position.set(p.x,p.y,-p.s);
   const scale=ramp(.61,1.72,range);
   q.scale.set(scale,scale*(1+.078*sin(seed)),scale);
   const tilt=clamp(atan2(p.y-e.y,hypot(dx,dz)),-.55,.55);
   q.rotation.set(tilt+.035*cos(t*1.7),atan2(dx,dz)+.122*sin(t*.92)*(1-alert),
    .091*sin(t*1.79)+.136*impact*v.turn,'YXZ');
  }
 };
}
