// The fan of water follows a ballistic arc off a ledge. Its foam travels
// with gravity, breaking into spray at the pool and eddies along the bank.
function* cataracts(T,light,book,coast,isles){
 const U=light.U;
 const current=new T.ShaderMaterial({uniforms:U,transparent:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:`
   attribute float head;
   varying vec2 st;varying float dist,seed,source;
   void main(){
    // Two UV units per ribbon. Decode at vertices for a continuous
    // texture within the ribbon and a different current in each one.
    seed=floor(uv.x*.5);
    source=head;
    st=vec2(uv.x-2.*seed,uv.y);vec4 w=modelMatrix*vec4(position,1.);
    dist=length(w.xyz-cameraPosition);
    gl_Position=projectionMatrix*viewMatrix*w;
   }`,
  fragmentShader:`
   varying vec2 st;varying float dist,seed,source;
   uniform sampler2D grain;uniform float night,clock,canopyWeight;
   float rng(vec2 p){return texture2D(grain,p/256.).g;}
   void main(){
    float y=max(0.,st.y), f=st.y-.446*clock+seed*3.71;
    float drift=rng(vec2(3.*st.x+seed,6.*f))-.5;
    float u=st.x+(.09+.18*y)*drift+.03*sin(8.*st.x+11.*f);
    float fold=rng(vec2(u*6.,f*7.));
    float thread=rng(vec2(u*21.+drift,f*14.));
    float spray=rng(vec2(45.*u,61.*f));
    float silk=.48*fold+.34*thread+.18*spray;
    float crest=1.-smoothstep(.0,.115,abs(st.y+.054*(.47-spray)));
    float edge=1.-smoothstep(.29,.50,abs(u-.5)+.15*(.53-silk));
    edge*=smoothstep(.02,.94,source*(.75+.5*silk));
    edge*=1.-smoothstep(.952,1.,y+.037*(.55-spray));
    float froth=smoothstep(.43,.81,silk+.16*drift+.15*crest+.2*y*y*y*y);
    vec3 colour=mix(vec3(.116,.46,.565),vec3(.479,.827,.861),fold);
    colour=mix(colour,vec3(.951,.99,1.),.96*froth+.04*crest);
    colour*=mix(vec3(1.),vec3(.402,.681,1.),night);
    float fog=smoothstep(68.,193.,dist);
    gl_FragColor=vec4(colour,canopyWeight*(1.-fog)*edge*(.39+.25*silk+.32*froth));
   }`});
 // Legacy falls begin at the lip and have no upstream channel.
 current.defaultAttributeValues={...current.defaultAttributeValues,head:[1.4]};
 const spray=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float clock;attribute vec3 seed;varying float opacity;
   void main(){
    float t=fract(clock*(.42+seed.y)+seed.x);
    vec3 p=position+vec3(-t*seed.z*2.32,4.54*seed.y*t*(1.-t),sin(seed.x*155.)*t*2.);
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(370.*seed.z/max(1.,-v.z),1.,74.);
    opacity=sin(t*3.14159)*(1.-smoothstep(23.,89.,-v.z));
   }`,
  fragmentShader:`
   varying float opacity;uniform float canopyWeight;
   void main(){
    float a=1.-smoothstep(.01,.5,length(gl_PointCoord-.5));
    gl_FragColor=vec4(.837,.955,1.,a*a*opacity*.52*canopyWeight);
   }`});
 if(coast)for(const [i,site] of coast.islands.entries())if(site.brook){
  islandSpring(T,light,coast,i,isles[i],current,spray);
 }
 const falls=[];
 for(let j=0;j<(coast?coast.falls.length:5);j++){
  yield;
  const group=new T.Group(),r=random(17944+j*667+book.index*779);
  if(coast){
   springMesh(T,light,coast,coast.sources[j],group,r,current,spray);
   falls.push(group);continue;
  }
  const b=facets(T,false,true),h=8.1+r()*6.8;
  const paint=coast?biomePaint[coast.id]:null;
  const grass=paint?paint[2]:book.landmark==='ice'?'#d5fafa':'#609957';
  const rock=paint?[paint[3],paint[4],paint[3]]:['#45445e','#3a394f','#66596c'];
  const grove=woodland(T,light,book,b,1275+457*j+book.index);
  b.box(3.98,0,0,6.996,h-.236,9.432,rock[1]);
  for(let k=0;k<26;k++){
   const z=k*.704-8.83,x=2.496+r()*2.11,cap=h+.356+r()**2*1.79;
   const mid=abs(z)<3.61;
   // The planes approaching from upstream see the end of the cut first.
   // Drop the two ends down in stepped terraces, with side gardens.
   const drop=1-.658*ramp(4.65,9.9,abs(z));
   const height=cap*drop;
   crag(b,x+(mid?1.74:0),-.69,z,3.224,height+.721,rock[k%3],r);
   if(coast?.id!==4||k%7===0)grove.tree(x+1.319,height-.64,z,1.443+r()*4.358);
   grove.bush(x,height-.261,z,2.664);
   if(!mid){
    const edge=x-1.89,ledge=height*(.54+.437*r());
    crag(b,edge,-.614,z,2.596,ledge+.538,rock[(k+1)%3],r);
    grove.ivy(edge-1.336,ledge,z,2.416,1.349+r()*3.698);
    grove.bush(edge-.779,ledge-.193,z,2.74);
    if(k%2&&coast?.id!==4)grove.tree(edge,ledge-.511,z,2.546+r()*2.843);
    for(let n=0;n<4;n++){
     const side=r()-.5,xx=x-4.376+side*1.47,zz=z+side*2.658,l=ledge*(.13+.751*r());
     const a=.876+.718*r();
     crag(b,xx,-.619,zz,a,l+.484,rock[(n+k)%3],r);
     grove.bush(xx,l-.271,zz,a*1.676);
     if(n===0){
      crag(b,xx-1,-.42,zz+.46,.784+r()*.926,.621+r()*1.37,rock[k%3],r);
      grove.flowers(xx-.27,l+.035,zz,.932);
     }
    }
   }
  }
  for(const d of [-1,1])for(let n=0;n<18;n++){
   const x=-1.369+8.667*r(),z=d*(8.691+r()*2.674),H=h*(.112+.399*r());
   crag(b,x,-.692,z,2.19,H+.614,rock[n%3],r);
   b.stone(x,H-.635,z,1.08,.679,grass);
   grove.bush(x,H-.276,z,2.538);
   grove.ivy(x,H,z+d*1.296,2.102,2.053);
   if(n%3===0)grove.tree(x,H-.318,z,1.897+2.778*r());
   if(n%2)crag(b,x,-.476,z+d*1.539,1.496,.697+.839*r(),rock[n%3],r);
  }
  group.add(b.mesh(light.rock),grove.mesh());
  const verts=[],coords=[],faces=[],dots=[],seeds=[];
  for(let k=0;k<5;k++){
   const z=(k-2)*1.173,width=1.316+r()*.68,speed=2.126+.839*r();
   for(let step=0;step<=22;step++){
    const f=step/22,y=h*(1.-f*f),x=.684-speed*f-.534*sin(f*PI*.75);
    const start=verts.length/3;
    for(let d of [-1,1]){
     verts.push(x+.126*sin(f*7.+k),y,z+width*d*(.66+f*f*.462));
     coords.push(k*2+(d<0?0:1),f);
    }
    if(step)faces.push(start-2,start-1,start,start-1,start+1,start);
   }
   for(let n=0;n<116;n++){
    dots.push(.36-speed-r()*.91,.111,z+(r()-.5)*2.52);
    seeds.push(r(),r(),.145+r()*.822);
   }
  }
  const water=new T.BufferGeometry();
  water.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  water.setAttribute('uv',new T.Float32BufferAttribute(coords,2));water.setIndex(faces);
  const cloud=new T.BufferGeometry();
  cloud.setAttribute('position',new T.Float32BufferAttribute(dots,3));
  cloud.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));
  group.add(new T.Mesh(water,current),new T.Points(cloud,spray));falls.push(group);
 }
 return falls;
}
