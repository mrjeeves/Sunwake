// Wind lanes and lightning live in the same channel as the player, including
// the mirror pass. Only the warning signs and little story drawings use 2D.
function skyTheatre(T,scene,sky){
 const U=sky.U,base=new T.SphereGeometry(1,26,16);
 function sphere(parent,x,y,z,rx,ry,rz,color,lit=false){
  const mat=lit?new T.MeshBasicMaterial({color}):new T.MeshPhongMaterial({color,shininess:24,specular:0x674957});
  const part=new T.Mesh(base,mat);part.position.set(x,y,z);part.scale.set(rx,ry,rz);parent.add(part);
  return part;
 }
 function makeHazard(bramble){
  const root=new T.Group(),head=new T.Group(),shell=new T.Group();scene.add(root);root.add(head);head.add(shell);
  if(bramble){
   const spike=new T.ConeGeometry(.195,.641,8),tip=new T.MeshBasicMaterial({color:0xff6c60});
   for(let i=0;i<16;i++){
    const a=TAU*i/16,bud=new T.Mesh(spike,tip);bud.rotation.z=-a;
    bud.position.set(sin(a)*.959,cos(a)*.959,0);
    shell.add(bud);
   }
  }
  for(let i=0;i<11;i++){
   const a=TAU*i/11,t=.289+.139*cos(i*21);
   sphere(shell,.844*cos(a),.602*sin(a),0,t,t*1.24,t,bramble?0xd53560:0x67438a);
  }
  sphere(head,0,0,0,1.044,.873,.806,bramble?0xad204d:0x473062);
  for(const d of [-1,1]){
   const brow=sphere(head,d*.414,.274,.717,.219,.048,.078,0xffc973,true);
   brow.rotation.z=.34*d;
   sphere(head,d*.377,.092,.757,.131,.168,.097,0x201733,true);
   sphere(head,d*.352,.125,.831,.08,.112,.041,0xff4856,true);
   sphere(head,d*.33,.177,.879,.041,.051,.023,0xfffef6,true);
   sphere(head,d*.583,-.124,.688,.157,.069,.04,0xff7980,true);
  }
  sphere(head,0,-.193,.788,.117,.096,.046,0x241739,true);
  sphere(head,0,-.222,.829,.073,.045,.033,0xff636c,true);
  const fence=new T.Mesh(new T.PlaneGeometry(2,12,1,1),new T.ShaderMaterial({
   uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`
    varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
    varying vec2 st;uniform float clock;
    void main(){
     vec2 q=st*2.-1.;
     float x=abs(q.x),v=st.y*49.+clock*1.3;
     float spark=sin(v)*.057+.039*cos(v*2.37)+.052*sin(st.y*25.-clock*2.);
     float edge=smoothstep(.78,1.,x);
     float arc=1.-smoothstep(.004,.032,abs(x-.88-spark*.58));
     float hatching=smoothstep(.12,.38,sin(st.y*61.-q.x*12.+clock*2.1));
     float tape=smoothstep(.74,.8,x)*(1.-smoothstep(.043,.068,abs(st.y-.097)));
     float stripe=max(hatching*tape,smoothstep(.96,.986,x));
     vec3 col=mix(vec3(.88,.014,.144),vec3(1.,.678,.467),arc+stripe*.82);
     float alpha=.18+.059*hatching+.58*edge+.66*arc+.66*stripe;
     gl_FragColor=vec4(col,min(1.,alpha)*(1.-smoothstep(.52,.98,st.y)));
    }`
  }));
  fence.position.set(0,6,0);root.add(fence);
  return (a,o)=>{
   root.visible=!!o;if(!o)return;
   const q=clamp((g.t-o.begin)/(o.at-o.begin)),x=dangerX(o,q);
   const p=gatePlace(a,{...o,x});
   root.position.set(p.x,0,p.z);root.rotation.y=-p.angle;
   const t=quiet?0:time;
   head.position.y=p.y+.129*sin(t*3);
   const width=o.width*.552;
   head.scale.setScalar(width);head.rotation.z=.15*sin(t*2.31);
   shell.rotation.z=bramble?t*.739:.118*sin(t*3.11);
   fence.scale.x=o.width;
   head.position.x=bramble?.36*sin(q*TAU):0;
  };
 }
 const bolts=[makeHazard(false),makeHazard(true)];
 const ribbon=new T.PlaneGeometry(2,1,1,72);
 const stream=new T.Mesh(ribbon,new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{...U,songFade:{value:1},passage:{value:0},insideLane:{value:0}},transparent:true,depthWrite:false,
  vertexShader:`
   varying vec2 laneUV;
   void main(){
    laneUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,fragmentShader:`
   varying vec2 laneUV;uniform float clock,insideLane,passage,songFade;
   void main(){
    float x=abs(laneUV.x*2.-1.),z=laneUV.y;
    if(passage>0.){
     // A mint path on the open side. White chevrons travel away from
     // the viewer, into the bend, never towards the cloud.
     float chevron=abs(fract(z*7.5+clock*.84-.36*x)-.5);
     float arrow=(1.-smoothstep(.045,.095,chevron))*(1.-smoothstep(.48,.57,x));
     float rail=1.-smoothstep(.012,.05,abs(x-.928));
     float a=(.31+.51*arrow+.64*rail+.089*insideLane)*smoothstep(.04,.41,z);
     vec3 mint=mix(vec3(.008,.848,.754),vec3(.902,1.,.769),max(arrow,rail));
     gl_FragColor=vec4(mint,a*passage*(1.-smoothstep(.91,1.,z)));
     return;
    }
    float w=.5+.5*sin(31.*z-clock*4.+x*4.);
    float sweep=1.-smoothstep(.01,.094,abs(fract(z*15.-.64*clock-.134*x)-.5));
    float streak=1.-smoothstep(.016,.074,abs(x-.913));
    float edge=1.-smoothstep(.0,.266,abs(x-.911));
    vec3 blue=mix(vec3(.065,.693,.995),vec3(.04,.996,.813),insideLane);
    vec3 col=mix(blue,vec3(1.,.986,.737),streak*.95+sweep*.456);
    float alpha=(.208+.108*w+.663*streak+.177*edge+.183*sweep)*(1.-smoothstep(.68,1.,1.-z));
    gl_FragColor=vec4(col,songFade*alpha*(1.-smoothstep(.905,1.,z)));
   }`
 }));
 stream.frustumCulled=false;scene.add(stream);
 // Unproject the storyboard's curve behind the performers. Use the
 // same ribbon, depth test and reflections as the interactive current.
 function songWake(a){
  const {rise,reach,bend,sourceY,dy}=a.song;
  const {D,frame:f,viewX,viewY,cs,sn}=a.path;
  const pos=ribbon.attributes.position;
  stream.visible=true;
  stream.material.uniforms.songFade.value=reach;
  stream.material.uniforms.passage.value=0;
  stream.material.uniforms.insideLane.value=1;
  for(let i=0;i<=72;i++){
   const p=rise*(1-i/72);
   const distance=2.28+18.3*(1-p)**2;
   const k=(1+distance/D)/a.sx;
   const y=(a.horizon-sourceY-p*dy)*k;
   for(let j=0;j<2;j++){
    const x=(bend(p)-w*.5+(2*j-1)*u*(.012+.157*p*p))*k;
    const lateral=viewX+cs*x-sn*y;
    pos.setXYZ(2*i+j,f.x+f.c*lateral+f.sine*distance,max(.18,viewY+sn*x+cs*y),
     -f.s+f.sine*lateral-f.c*distance);
   }
  }
  pos.needsUpdate=true;
 }
 function track(a,o){
  if(a.song){songWake(a);return}
  stream.material.uniforms.songFade.value=1;
  const dodge=isDodge(o);
  stream.visible=isRun(o)||dodge;if(!stream.visible)return;
  stream.material.uniforms.insideLane.value=(dodge?!o.unsafe:o.inside)?1:0;
  stream.material.uniforms.passage.value=dodge?1:0;
  const pos=ribbon.attributes.position,q=clamp((g.t-o.begin)/(o.at-o.begin));
  const total=o.at-o.begin;
  const boundary=dodge?abs(dangerX(o))-o.width:0;
  for(let i=0;i<=72;i++){
   if(dodge){
    const z=g.dist-2.3+i/72*min(44,o.z-g.dist+12);
    const dir=Math.sign(o.x),alt=courseHeight(q);
    const p=gatePlace(a,{x:0,z,alt});
    const high=max(.16,p.y-.86);
    for(const j of [0,1]){
     const v=dir*(j?4.76:.09-boundary);
     pos.setXYZ(i*2+j,p.x+v*cos(p.angle),high,p.z+v*sin(p.angle));
    }
    continue;
   }
   const future=(i/72)*7.3-1.33,f=q+future/total,t=clamp(f);
   const x=lane(o,t),alt=courseHeight(t);
   const z=g.last.z+segmentDistance(g.last,o,t)+(f-t)*total*(f<0?g.last.speed:o.speed);
   const p=gatePlace(a,{x,z,alt});
   for(const j of [0,1]){
    const v=(2*j-1)*o.width;
    pos.setXYZ(i*2+j,p.x+v*cos(p.angle),max(.13,p.y-.504),p.z+v*sin(p.angle));
   }
  }
  pos.needsUpdate=true;
 }
 const swimmingRays=mantas(T,sky.swimmers,sky);
 return (a,book)=>{
  const item=mode==='fly'&&!offCourse()?nextItem():null;
  for(const [j,update] of bolts.entries())update(a,item?.kind===(j?'bramble':'bolt')?item:null);
  track(a,item);swimmingRays(a,book);
 };
}
// A family of reef mantas. A wave travels down each wing before the long
// tail follows it. The bioluminescent patterns stay in the animal's UVs.
function mantas(T,scene,sky){
 const wing=new T.PlaneGeometry(2,2,88,30);
 const {dot:part,finish}=flightSculpt(T);
  part(0,-.004,-.014,.216,.133,.447,0x2365af);
  part(0,-.043,-.045,.193,.114,.383,0xa3f8fc);
  for(const d of [-1,1]){
   part(d*.13,-.021,-.35,.038,.044,.172,0x65daeb,-d*.253);
   part(d*.143,-.068,-.271,.038,.041,.047,0x171a45);
   part(d*.166,-.083,-.29,.013,.013,.013,0xfff2db);
   for(let j=0;j<9;j++)part(d*.079,-.151+.031*(j-3)**2*.15,-.216+j*.051,.032,.006,.008,0x50c6dc);
  }
 const face=finish();
 function makeRay(_,k){
  const ray=new T.Group(),phase=k*2.39;
  ray.scale.setScalar(k?1.54:3.08);
  const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,uniforms:{fade:{value:1},...sky.U,phase:{value:phase}},
   vertexShader:`
    uniform float clock,phase;
    varying vec2 skin;varying float lift;
    void main(){
     float u=position.x,w=abs(u),v=uv.y;
     float cycle=clock*1.39+phase;
     float beat=sin(cycle-w*2.83-v*.95);
     float z=mix(-.395+.419*w+.097*w*w,.67-.553*sqrt(w)+.027*sin(w*9.),v);
     float y=w*w*.24*beat+w*.025-.073*sin(v*3.14)*(1.-w);
     lift=beat*.23+.74;skin=vec2(u,v);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(u,y,z,1.);
    }`,fragmentShader:`
    varying vec2 skin;varying float lift;uniform float clock,night,fade;
    void main(){
     float u=abs(skin.x),v=skin.y;
     vec3 ink=vec3(.033,.114,.367);
     vec3 ice=vec3(.064,.816,.968);
     vec3 col=mix(ink,ice,smoothstep(.0,.785,.417*v+u*.633));
     float band=v+.219*sin(6.*u-v*3.)+.07*cos(15.*u+4.*v);
     float lace=pow(.5+.5*cos(31.4*band+u*11.),8.);
     vec2 cells=vec2(19.*u+v*4.,v*8.);
     float a=fract(sin(dot(floor(cells),vec2(32.138,11.73)))*889.941);
     float speck=1.-smoothstep(.018,.093+.128*a,length(fract(cells)-.5));
     float shimmer=.5+.5*sin(12.*u-3.*v-clock*1.29);
     col*=lift;
     col+=vec3(.169,.797,.927)*lace*(.29+.38*shimmer)*smoothstep(.0,.33,u);
     col+=vec3(.962,.911,.689)*speck*(.43+.62*shimmer);
     col=mix(col,vec3(.94,.926,.707),1.-smoothstep(.012,.044,min(v,1.-v)));
     col+=vec3(.215,.148,.454)*shimmer;
     gl_FragColor=vec4(mix(col,vec3(.315,.366,.741),.141+.083*night),fade);
    }`
  });
  const wings=new T.Mesh(wing,mat);mat.forceSinglePass=true;ray.add(wings);
  const body=new T.ShaderMaterial({uniforms:mat.uniforms,vertexColors:true,transparent:true,
   vertexShader:`
    varying vec3 paint,p,N,V;
    void main(){
     paint=color;p=position;N=normalMatrix*normal;
     vec4 v=modelViewMatrix*vec4(p,1.);
     V=-v.xyz;gl_Position=projectionMatrix*v;
    }`,
   fragmentShader:`
    varying vec3 paint,p,N,V;
    uniform float clock,phase,fade;
    void main(){
     vec3 n=normalize(N),eye=normalize(V);
     float sun=smoothstep(-.57,.94,dot(n,normalize(vec3(-.48,.81,.39))));
     float rim=pow(1.-clamp(dot(n,eye),0.,1.),2.6);
     vec3 col=paint*mix(vec3(.55,.51,.92),vec3(1.14,1.06,1.),sun);
     // Moon spots and a gold dorsal stripe follow the curvature of the back.
     if(p.y>-.045&&paint.r<.24&&paint.b>.51){
      float x=abs(p.x),t=p.z*17.-clock*1.54+phase;
      float line=abs(x-.048-.026*sin(12.*p.z+.38));
      float stripe=(1.-smoothstep(.001,.009,line))*smoothstep(-.16,.23,p.z);
      vec2 cells=vec2(x*22.,p.z*11.);
      cells.x+=.5*mod(floor(cells.y),2.);
      float spot=1.-smoothstep(.07,.18,length(fract(cells)-.5));
      float glint=.67+.33*cos(t+x*14.);
      col+=vec3(.065,.39,.55)*sun*(.5+.5*cos(t*.43+x*15.));
      col+=vec3(.53,.97,1.)*spot*glint+vec3(.85,.68,.27)*stripe;
     }
     col+=vec3(.44,.75,1.)*rim*.74;
     gl_FragColor=vec4(col,fade);
    }`});
  ray.add(new T.Mesh(face,body));
  const tails=[];
  for(let i=0;i<3;i++){
   const strip=new T.PlaneGeometry(1,1,1,38);
   const m=new T.Mesh(strip,new T.MeshBasicMaterial({color:i===1?0xffe795:0x9ffcfb,side:T.DoubleSide,transparent:true}));
   m.material.forceSinglePass=true;ray.add(m);tails.push(strip.attributes.position);
  }
  scene.add(ray);return {root:ray,mat,phase,tails};
 }
 const families=Array.from({length:3},()=>Array.from({length:flyways.ray.count},makeRay));
 return (a,book)=>{
  const t=quiet?3.4:time;
  flyPast('ray',families,a.path.road,book.index,({root,mat,phase,tails},k,fade)=>{
   root.position.y=-(k?.83:1.33)+.125*sin(t*.87+phase);
   root.rotation.z*=.24;root.rotation.x*=.35;
   mat.uniforms.fade.value=fade;
   for(let j=2;j<root.children.length;j++)root.children[j].material.opacity=fade;
   for(let i=0;i<3;i++){
    const buf=tails[i];
    for(let j=0;j<=38;j++){
     const v=j/38,d=i-1,x=.15*v*v+d*(.021+.136*v)+.12*v*sin(7*v-t*1.78+phase);
     const y=.079*v*cos(6*v-t*1.8+phase)+.055*v*d-.051;
     for(let h=0;h<2;h++)buf.setXYZ(2*j+h,x+(h-.5)*(.042-.036*v),y+(h-.5)*(.022-.017*v),.262+v*(1.14-d*d*.23));
    }
    buf.needsUpdate=true;
   }
  });
 };
}
