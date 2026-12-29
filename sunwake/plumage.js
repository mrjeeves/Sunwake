// Kiri, Oona, Pebble and Rook. The large flight feathers and the short
// overlapping coverts of a wing share one draw call and one bending wrist.
function skyBird(T,id,phase,sky){
 const {profile,shell}=sculpt(T);
 const root=new T.Group(),head=new T.Group(),wings=[];
 const kiri=id==='kiri',owl=id==='owl',puff=id==='puffin',rook=id==='rook';
 const uniforms={sunDir:sky.U.sunDir,grain:sky.U.grain,night:sky.U.night,gaze:{value:0},clock:{value:0},feeling:{value:0},blink:{value:0},coat:{value:new T.Color(crew[id][1])},
  tip:{value:new T.Color(kiri?'#64fff5':owl?'#ffdd83':rook?'#b89fff':'#909fd3')}};
 // Colour differences should never trigger a new shader compilation.
 uniforms.maskTone={value:rook?new T.Color(.862,.579,.42):new T.Color(1,.953,.819)};
 uniforms.gemTone={value:kiri?new T.Color(1,.867,.334):uniforms.tip.value};
 const plumage=part=>new T.ShaderMaterial({uniforms,side:T.DoubleSide,
  vertexShader:`
   uniform float clock;
   varying vec2 st;varying vec3 p,N,E;
   void main(){
    p=position;st=uv;
    vec3 v=p;
    ${part==='wing'?`
     float s=max(0.,abs(v.x)-.442);
     v.y+=.258*s*s*sin(clock-1.32);
     v.z+=.178*s*cos(clock);
    `:part==='ribbon'?`
     v.x+=.227*st.x*sin(clock*1.214-st.x*4.12);
     v.y+=.095*st.x*cos(clock*1.214-st.x*5.34);
    `:''}
    N=(vec4(normalMatrix*normal,0.)*viewMatrix).xyz;
    vec4 pos=modelViewMatrix*vec4(v,1.);
    E=cameraPosition-(modelMatrix*vec4(v,1.)).xyz;
    gl_Position=projectionMatrix*pos;
   }`,
  fragmentShader:marineInk+finishGLSL+`
   varying vec3 p,N,E;
   uniform vec3 coat,tip,maskTone,gemTone;uniform float clock,feeling;

   float dotAt(vec2 p,vec2 r){
    float d=length(p/r);
    float w=clamp(fwidth(d)*.57,.028,.44);
    return 1.-smoothstep(1.-w,1.+w,d);
   }
   void main(){
    vec3 n=normalize(N),eye=normalize(E);
    if(dot(n,eye)<0.)n=-n;
    vec2 surface=p.xy+p.z*vec2(.521,-.43);
    float washIn=wash(surface*vec2(18.,12.));
    float stroke=floss(surface*vec2(132.,51.)+.2*washIn);
    float filaments=floss(surface*vec2(257.,114.)+stroke*.551);
    n=raised(n,-E,.0016*stroke+.0008*filaments+.0028*washIn,1.-smoothstep(4.,14.,length(E)));
    float light=smoothstep(-.864,.938,dot(n,normalize(sunDir+vec3(-.281,.58,.398))));
    float rim=pow(1.-clamp(dot(n,eye),0.,1.),2.94);
    vec3 col=coat;
    ${part==='face'?`
     col=mix(coat*.636,coat*1.133+.047,smoothstep(-.42,.76,p.y));
     float d=abs(p.x);
     if(p.z<-.1){
      vec2 q=vec2(abs(p.x),p.y);
      float marking=q.y-.264-.39*q.x+.081*sin(10.*q.x);
      float mask=(1.-smoothstep(.0,.063,abs(marking)))*(1.-smoothstep(.366,.588,q.x));
      col=mix(col,tip,mask*.581);
      col=mix(col,cream,dotAt(q-vec2(.0,.179),vec2(.052,.079)));
      col=mix(col,tip,dotAt(q-vec2(.162,.128),vec2(.038,.051)));
     }
     if(p.z>.055){
      vec2 q=vec2(d-.303,p.y-.061);
      float mask=dotAt(q+vec2(0.,.019*washIn+.013*stroke),vec2(.363,.392));
      float heart=1.-smoothstep(.27,.296,p.y+(d-.331)*(d-.331)*1.12);
      mask=max(mask,heart*(1.-smoothstep(.424,.63,d)));
      col=mix(col,maskTone,mask);
      col=cheeks(col,(q-vec2(.129,-.153))/vec2(.151,.084),.94);
      float shut=max(blink,smoothstep(.6,.88,feeling));
      float scowl=clamp(-feeling,0.,1.);
      col=portraitEye(col,vec2((q.x+.01)*sign(p.x),q.y)/.157,shut,sign(p.x),mix(tip,vec3(.283,.718,.902),.44));
      float brow=dotAt(vec2(q.x,q.y-.238+.103*scowl-scowl*.485*q.x+.92*q.x*q.x),vec2(.154,.021+.017*scowl));
      col=mix(col,coat*.45,brow);
      float gem=abs(d)*1.31+abs(p.y-.472);
      col=mix(col,gemTone,1.-smoothstep(.103,.121,gem));
      for(int i=0;i<3;i++){
       float j=float(i);
       col=mix(col,tip,.825*dotAt(vec2(d-.216-.11*j,p.y-.511+.034*j),vec2(.029,.052-.008*j)));
      }
     }
    `:part==='body'?`
     col=mix(coat,cream,smoothstep(.109,.184,p.z+.022*sin(23.*p.x)+.061*washIn));
     float radius=length(vec2(p.x*.65,p.y+.116));
     float row=fract(radius*8.71-.145*cos(36.*p.x)+.081*stroke);
     float barb=smoothstep(.48,.78,row)*(1.-smoothstep(.77,.971,row));
     col=mix(col,mix(coat,tip,.51),.25*barb);
     col*=.72+.28*smoothstep(.246,.54,-p.y);
    `:part==='beak'?`
     col=mix(vec3(.921,.256,.105),vec3(1.,.811,.191),smoothstep(-.091,.092,p.y));
     col=mix(col,vec3(.286,.071,.079),1.-smoothstep(.008,.018,abs(p.y+.032-.129*p.x*p.x)));
    `:part==='scarf'||part==='ribbon'?`
     col=mix(vec3(.771,.04,.187),vec3(1.,.398,.241),st.y);
     col=mix(col,vec3(1.,.828,.324),1.-smoothstep(.021,.048,abs(st.y-.81)));
    `:part==='tuft'?`
     col=mix(coat,tip,.9*smoothstep(.27,.91,st.x));
     col=mix(col,cream,.72*dotAt(st-vec2(.469,.244),vec2(.389,.042)));
    `:`
     float f=st.x,k=fract(st.y);
     float shafts=exp(-abs(k-.5)*82.);
     float tipMask=smoothstep(.624,.976,f);
     float trim=1.-smoothstep(.014,.053,abs(f-.724-.168*abs(k-.5)));
     col=mix(coat*.54,coat*1.258+.058,k);
     col=mix(col,tip,tipMask*.845+trim*.481);
     col+=tip*(.15*shafts+.06*sin(13.*k+3.*f));
     if(st.y>1.)col=mix(col,tip,.324);
    `}
    col*=1.+.174*washIn+.092*stroke+.063*filaments;
    col*=mix(vec3(.559,.521,.747),vec3(1.083,1.046,1.),.141+.737*light+.167*n.y);
    col*=mix(vec3(1.),vec3(.76,.805,.991),night);
    col+=vec3(.166,.087,.049)*rim*light;
    col+=rim*vec3(.264,.291,.355);
    gl_FragColor=vec4(col,1.);
   }`});
 const body=plumage('body'),face=plumage('face'),tuft=plumage('tuft'),wingsMat=plumage('wing');
 const contour=(parent,mat,rows,n=22,m=32)=>shell(parent,mat,n,m,(f,a)=>{
  const [y,width,depth,z]=profile(rows,f);
  return [width*cos(a),y,z+depth*sin(a)];
 });
 contour(root,body,[[-.78,.001,.001,-.133],[-.698,.345,.39,-.147],[-.493,.558,.601,-.111],
  [-.254,.583,.605,-.087],[.147,.429,.353,-.072],[.218,.001,.001,-.001]]);
 root.add(head);head.position.y=.143;
 contour(head,face,[[-.52,.001,.01,.031],[-.454,.418,.403,.046],[-.259,.677,.586,.037],
  [-.031,.762,.689,.041],[.216,.716,.606,.044],[.433,.566,.474,.041],[.613,.336,.299,-.003],[.663,.001,.001,-.014]],36,56);
 const beak=shell(head,plumage('beak'),15,18,(f,a)=>{
  const [z,width,height,y]=profile([[.533,.081,.053,.04],[.668,.165,.122,.008],
   [.77,.133,.094,-.009],[puff?.999:.893,.004,.006,-.074]],f);
  return [width*cos(a),y+height*sin(a),z];
 });
 beak.position.y=-.068;
 if(puff)beak.scale.y=1.35;
 if(rook){
  const crown=marineJewels(T,uniforms);
  crown.surface(0,12,44,(t,a)=>{
   const m=.272+.048*t,r=m+.007*cos(10.*t);
   return [r*sin(a),.609+.118*t+.184*t*t*pow(.5+.5*cos(7*a),2),r*cos(a)];
  });
  crown.surface(1,4,42,(t,a)=>[.308*sin(a),.669+.034*t,.308*cos(a)]);
  for(let i=0;i<7;i++){
   const a=i*TAU/7;
   crown.bead(4,.323*sin(a),.924,.323*cos(a),.036,.048,.036);
   crown.bead(5,.312*sin(a),.687,.312*cos(a),.024,.031,.024);
  }
  head.add(crown.build());
 }else for(const d of [-1,1]){
  const k=owl?1.18:kiri?1:.46;
  shell(head,tuft,18,16,(f,a)=>{
   const [x,y,z,r]=profile([[.276,.422,.056,.148],[.393,.531,.038,.158],
    [.493,.71,-.06,.101],[.51,.821,-.26,.043],[.481,.881,-.401,.002]],f);
   return [d*(x+r*cos(a)),.395+(y-.395)*k,z+r*.74*sin(a)];
  });
 }
 // A curved central shaft and an elliptic vane on either side. Stagger the
 // layers in depth so the short coverts slide over the primaries at the wrist.
 function fan(parent,d,tail){
  const vertices=[],coords=[],indices=[];
  for(let row=0;row<(tail?1:2);row++){
   const count=tail?7:row?6:8;
   for(let j=0;j<count;j++){
    const q=j/(count-1);
    const len=(1-.48*row)*(1.361-.853*q);
    const off=vertices.length/3;
    for(let n=0;n<=12;n++)for(let i=0;i<8;i++){
     const a=i*TAU/8,f=n/12;
     const r=(.136-.038*row)*pow(max(0,sin(f*PI)),.609)+.002;
     const w=r*cos(a),v=r*.533*sin(a);
     if(tail){
      vertices.push((q-.5)*(.224+.693*f)+w,-.382-.375*f+v+.137*f*f,-.367-(.83+.657*abs(q-.5))*f);
     }else{
      const x=.044+(len+.086*row)*f;
      const y=.073+(.225-.663*q)*f+.321*f*f*(1-q)+w*.982+.016*row;
      const z=.161-.591*q-.434*f+.229*f*f+v-w*.261+.133*row;
      vertices.push(x*d,y,z);
     }
     coords.push(f,(cos(a)*.5+.5)*.998+row*1.03);
     if(n<12){
      const a=off+n*8+i,b=off+n*8+(i+1)%8;
      indices.push(a,a+8,b,b,a+8,b+8);
     }
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const m=new T.Mesh(geo,wingsMat);parent.add(m);return m;
 }
 for(const d of [-1,1]){
  const wing=fan(root,d,false);wing.position.set(d*.417,-.208,-.093);
  wings.push(wing);
 }
 const tail=fan(root,0,true);
 if(kiri){
  const scarf=plumage('scarf'),ribbon=plumage('ribbon');
  shell(root,scarf,40,16,(f,a)=>[.588*cos(TAU*f)+.081*cos(a)*cos(TAU*f),
   -.271+.114*sin(a)+.074*cos(f*TAU),.025+(.606+.077*cos(a))*sin(TAU*f)]);
  for(const d of [-1,1])shell(root,ribbon,28,8,(f,a)=>{
   const v=a/PI-1;
   return [.518+f*(.433+.126*d),-.244+.165*f*d+.09*v,-.127-1.07*f+.074*(1-abs(v))*ramp(.82,1,f)];
  },false);
 }
 function animate(t,joy,roll){
  const beat=quiet?.7:t*(owl?4.79:puff?7.2:6.14)+phase;
  uniforms.clock.value=beat;uniforms.feeling.value=joy;
  uniforms.blink.value=ramp(.124,.015,abs((t+.43*phase)%3.91-1.75));
  const coast=quiet?0:ramp(.671,.976,cos(.517*beat+phase));
  for(const [i,wing] of wings.entries()){
   const d=i?1:-1;
   wing.rotation.z=d*(.062+.502*sin(beat)*(1-.85*coast))+.12*roll;
   wing.rotation.y=d*(.167+.176*cos(beat+.321));
  }
  head.rotation.set(.071*cos(beat)-.055*joy,.112*sin(beat*.367),-.23*roll+.067*cos(beat*.477));
  tail.rotation.set(.237+.194*sin(beat-.44),.229*roll,roll*.27);
 }
 return {root,animate};
}
