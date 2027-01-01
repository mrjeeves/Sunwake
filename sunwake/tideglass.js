// One repeatable sheet for the whole coast. Red carries the broken planes
// inside the glass, green the fine growth lines and blue the flecks of gold.
// Mipmaps retire the smaller marks before they start to flash at a distance.
function mineralPlate(T){
 const page=document.createElement('canvas'),n=512;
 page.width=page.height=n;
 const c=page.getContext('2d'),r=random(312043);
 c.fillStyle='#760000';c.fillRect(0,0,n,n);
 // Paint over the seam too, so a change of viewing angle never hits a border.
 function dab(x,y,w,h,ink,slant=0){
  const t=.15+.68*r();
  c.fillStyle=ink;
  for(const dx of [x,x+(x>256?-n:n)])for(const dy of [y,y+(y>256?-n:n)]){
   c.beginPath();c.moveTo(dx,dy);
   c.lineTo(dx+t*slant-w,dy+t*h);c.lineTo(dx+slant,dy+h);
   c.lineTo(dx+t*slant+w*.59,dy+t*h);c.closePath();c.fill();
  }
 }
 for(let i=0;i<170;i++){
  const x=r()*n,y=r()*n,a=r()-.5;
  dab(x,y,6+48*r(),37+212*r(),r()<.49?'#0a00005c':'#ff000052',a*155);
  for(let j=0;j<6;j++)dab(x+7*r(),y,1+r(),92*r(),r()<.48?'#11000022':'#ff000024',a*35);
 }
 c.globalCompositeOperation='lighter';
 for(let i=0;i<820;i++){
  dab(r()*n,r()*n,.34+1.9*r()**4,5+142*r()**2,'#003800',1);
 }
 // Discontinuous lines of gold leaf caught between layers of quartz.
 for(let i=0;i<13;i++){
  const x=n*r(),y=n*r(),d=(r()-.5)*1.53;
  for(let j=0;j<54;j++){
   const t=r()-.5,w=.49+3.3*r()**4;
   dab((x+125*t+n)%n,(y+125*t*d+28*(r()-.5)+n)%n,w,w*(1+2*r()),r()<.3?'#0000f6':'#00008f',d*w);
  }
 }
 for(let i=0;i<220;i++){
  const x=n*r(),y=n*r(),w=.55+1.51*r()**3;
  dab(x,y,w,2.4*w,'#0000d8');
  if(i%11===0){
   dab(x,y-7,1.1,17,'#0000ff');
   dab(x,y-.2,8,3,'#0000ff');
  }
 }
 const plate=new T.CanvasTexture(page);
 plate.wrapS=plate.wrapT=T.RepeatWrapping;
 return plate;
}

function tideglassPaint(T,sky){
 const {grain,sunDir,clock,night,chill,storm,palette,haze}=sky.U;
 return new T.ShaderMaterial({
  alphaToCoverage:true,uniforms:{grain,sunDir,clock,night,chill,storm,palette,haze,coastSamples,canopyWeight:sky.U.canopyWeight,mineral:{value:mineralPlate(T)}},
  vertexShader:`
   attribute vec4 cut;
   varying vec4 gem;
   varying vec3 face,eye;
   varying vec2 st;
   void main(){
    gem=cut;st=uv;
    vec4 p=modelMatrix*vec4(position,1.);
    eye=cameraPosition-p.xyz;face=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:sky.common+finishGLSL+coastGLSL+`
   uniform sampler2D mineral;
   varying vec4 gem;
   varying vec3 face,eye;
   varying vec2 st;
   void main(){
    float coverage=coastCoverage(canopyWeight);
    float dist=length(eye),t=st.y,seed=gem.x;
    vec3 N=normalize(face),V=normalize(eye);
    // Follow an unwrapped perimeter around each crystal. Two virtual
    // layers at different depths move against one another as you bank.
    vec2 p=st*vec2(.269,1.03)+vec2(seed,seed*.49);
    vec2 shift=vec2(dot(V.xz,vec2(-N.z,N.x)),V.y-N.y*.43);
    vec3 deep=texture2D(mineral,p+shift*.132).rgb;
    vec3 nearCut=texture2D(mineral,p*vec2(.78,.66)-shift*.029).rgb;
    vec3 wash=texture2D(grain,p*vec2(.11,.096)).rgb-.5;
    float fault=deep.r-.45+.48*(nearCut.r-.45)+.079*wash.r;
    float hair=nearCut.g+.37*deep.g;
    float close=1.-smoothstep(21.,77.,dist);
    N=raised(N,-eye,.004*nearCut.g+.0021*wash.g,close);
    vec3 R=reflect(-V,N);
    float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
    float sun=dot(N,sunDir);
    float gleam=pow(max(0.,dot(R,sunDir)),29.);
    float window=.5+.5*R.y;
    float bevel=gem.z;
    float heart=sin(t*3.14159);
    float bore=.5+.5*sin(4.5*R.x+3.7*R.z+seed);
    float v=t+.18*fault+.046*wash.g;
    // Indigo roots, a luminous middle and clear prismatic tips. The
    // warmer amber beds pick up peach and opal in their reflections.
    vec3 root=vec3(.084,.083,.247);
    vec3 body=mix(vec3(.295,.268,.734),vec3(.036,.712,.736),gem.y);
    vec3 water=mix(vec3(.402,.819,1.),vec3(.408,1.,.843),gem.y);
    vec3 opal=mix(vec3(.843,.727,1.),vec3(1.,.688,.451),gem.w);
    float light=.39+.38*window+.2*bore+.16*sun+.2*N.y;
    vec3 col=mix(root,body,smoothstep(.01,.69,v));
    col=mix(col,water,smoothstep(.39,1.01,v)*(.44+.54*bore));
    col=mix(col,opal,.58*smoothstep(.68,1.,v)*(.57+.43*R.x));
    col*=light*(1.03-.19*night);
    col+=vec3(.31,.57,.64)*(fault+.21*hair+.054*wash.b);
    col+=mix(water,vec3(1.,.33,.22),gem.w*.54)*(.096+.21*night)*heart*(.66+.34*bore);
    float stripe=smoothstep(.36,.53,window)*(1.-smoothstep(.54,.77,window));
    col+=mix(water,opal,.75)*(.095*stripe+.33*edge+.16*max(0.,N.y));
    float flare=.5+.5*sin(11.*t+2.6*seed-clock*.76);
    col+=mix(water,vec3(1.),.64)*bevel*(.097+.22*window+.17*flare);
    col+=solar()*(.54*gleam+.29*smoothstep(.88,1.,v));
    float fleck=nearCut.b+.65*deep.b;
    col+=vec3(1.,.758,.344)*fleck*(.76+.46*flare+.17*gem.w);
    gl_FragColor=vec4(mix(col,mist(),.67*smoothstep(36.,184.,dist)),coverage);
   }`
 });
}

// Keep the large spires, their twin growths and the tiny shoreline shards
// in one opaque draw. Narrow planes along the corners catch moving light.
function tideglass(T,sky,b,grove,H,amber,rand,theme){
 // Broken shelves at the waterline, with small veins of the same mineral
 // running through the scree. Separate the stone seed from the crystal cuts.
 const shore=random(floor(H*1e6)),ledges=[];
 const endBank=b.bank();
 b.masonry(3);b.drum(0,-10,0,5.46,4.82,10.11,theme[3],11);b.masonry(0);
 for(let i=0;i<7;i++){
  const a=(i+rand()*.33)*TAU/7;
  const reach=4.13+rand()*1.1,y=.19+.76*rand();
  const x=reach*cos(a),z=reach*sin(a);
  crag(b,x,-2.7,z,2.26,y+2.7,theme[3+i%2],shore);
  grove.bush(x,y-.32,z,.96+shore()*.79,theme[6]);
  grove.ivy(x+cos(a),y-.23,z+sin(a),1.33,1.1+shore());
  const t=a+.39,u=4.77*cos(t),v=4.77*sin(t);
  crag(b,u,-2.4,v,1.84,2.66,theme[3],shore);
  grove.flowers(u,.11,v,.92);
  for(let j=0;j<5;j++){
   const angle=t+.31*shore(),d=5.67+shore()*.89;
   const r=.53+shore()*.74;
   crag(b,d*cos(angle),-2.1,d*sin(angle),r,.79+r,theme[4],shore);
  }
  ledges.push([u,v,t]);
 }
 endBank();
 const pos=[],uv=[],cut=[],faces=[];
 function shard(x,y,z,h,w,dx,dz,hue){
  const a=rand()*TAU,seed=rand()*31,skew=rand()*TAU;
  const tipX=w*(rand()-.5)*.71,tipZ=w*(rand()-.5)*.71;
  const crown=.63+rand()*.16,shape=.61+.37*rand(),rim=[];
  for(let i=0;i<6;i++){
   const phi=i*PI/3,angle=a+phi+.13*(rand()-.5);
   const r=w*(.93+.16*rand());
   const u=r*cos(angle),v=r*sin(angle)*shape;
   const shoulder=crown+.085*cos(phi+skew)+.057*(i%2-.5);
   const point=(t,k)=>[x+t*dx+k*u,y+h*t,z+t*dz+k*v,t];
   rim.push([point(0,.78),point(.26+.07*rand(),1),point(shoulder,.86+.08*rand())]);
  }
  const tip=[x+dx+tipX,y+h,z+dz+tipZ,1];
  // The small shoots share the same glass but omit the narrow bevels.
  const bevel=w>.52,strip=bevel?[]:rim;
  if(bevel)for(let j=0;j<6;j++)for(const d of [-1,1]){
   const next=rim[(j+d+6)%6];
   strip.push(rim[j].map((p,k)=>p.map((n,i)=>mix(n,next[k][i],.051))));
  }
  function vertex(p,s,edge){
   pos.push(p[0],p[1],p[2]);uv.push(s,p[3]);cut.push(seed,hue,edge,amber?1:0);
  }
  for(let i=0;i<strip.length;i++){
   const l=strip[i],r=strip[(i+1)%strip.length],edge=bevel?1-i%2:0;
   const u=bevel?floor(i/2)+(edge?-.051:.051):i,v=bevel?u+(edge?.102:.898):u+1;
   for(let j=0;j<=2;j+=bevel?1:2){
    const k=pos.length/3;
    vertex(l[j],u,edge);vertex(r[j],v,edge);
    if(j<2)faces.push(k,k+2,k+1,k+1,k+2,k+3);
   }
   // Separate normals at the crown, continuous pigment through the cut.
   const start=pos.length/3;
   vertex(l[2],u,edge);vertex(r[2],v,edge);vertex(tip,(u+v)*.5,edge);
   faces.push(start,start+2,start+1);
  }
 }
 const peak=H+2.06;
 shard(-.2,-.26,-.28,peak,1.96,-.68,.25,.61);
 for(let j=0;j<6;j++){
  const a=j*2.4,r=1.41+.69*rand(),d=1.14+1.64*rand();
  const h=peak*(.52+.35*rand());
  shard(r*cos(a),-.23,r*sin(a),h,1.04+rand()*.34,d*cos(a),d*sin(a),rand());
 }
 for(let j=0;j<12;j++){
  const a=(j+rand()*.51)*TAU/12,r=2.88+.67*rand(),d=.81+1.53*rand();
  const x=r*cos(a),z=r*sin(a),h=peak*(.21+.32*rand()),w=.54+.48*rand();
  shard(x,-.2,z,h,w,d*cos(a),d*sin(a),rand());
  if(j%3===0)b.ember(x*1.44,1.27,z*1.44,3.42,.47,amber?2:0,1);
  for(let i=0;i<3;i++){
   const t=a+.61*(rand()-.5),R=3.61+rand()*.86;
   const k=.32+rand()*.85;
   shard(R*cos(t),.04,R*sin(t),.91+rand()*1.85,.19+.29*rand(),k*cos(t),k*sin(t),rand());
  }
  grove.flowers(4.71*cos(a),.11,4.71*sin(a),.83+.63*rand());
 }
 for(const [x,z,t] of ledges){
  for(let j=0;j<3;j++){
   const a=t+rand()-.5,k=.39+rand()*.56;
   shard(x+.49*cos(a),-.16,z+.49*sin(a),.67+k,.245*k+.067,k*cos(a),k*sin(a),rand());
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('cut',new T.Float32BufferAttribute(cut,4));
 geo.setIndex(faces);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,sky.tideglass??=tideglassPaint(T,sky));
 mesh.userData.banks=[[0,faces.length]];
 mesh.name='Tideglass';
 return mesh;
}
