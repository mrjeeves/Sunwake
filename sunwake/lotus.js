// A pair of botanical plates. The top half follows the fold of a petal,
// the lower half unwraps a round leaf. Mipmaps filter the fine brushwork
// on the approach. One shared texture, built only on visiting a garden.
function lotusPlate(T){
 const sheet=document.createElement('canvas');
 sheet.width=512;sheet.height=1024;
 const pen=sheet.getContext('2d'),rand=random(30127);
 pen.fillStyle='#808080';pen.fillRect(0,0,512,1024);
 pen.lineCap='round';pen.lineJoin='round';
 function stroke(width,ink){
  pen.lineWidth=width;pen.strokeStyle=ink;pen.stroke();
 }
 function vein(x,y,a,b,c,d,u,v,w,power){
  pen.beginPath();pen.moveTo(x,y);pen.bezierCurveTo(a,b,c,d,u,v);
  stroke(w*3.2,'rgba(42,13,45,'+power*.4+')');
  stroke(w,'rgba(255,238,173,'+power+')');
 }
 for(let row=0;row<2;row++){
  pen.save();pen.translate(0,row*512);pen.beginPath();pen.rect(0,0,512,512);pen.clip();
  // Fluted brush loads, pooled edges and little reserves of white paper.
  for(let j=0;j<340;j++){
   const x=rand()*512,y=rand()*530,curve=(rand()-.5)*28;
   pen.beginPath();pen.moveTo(x,y);
   pen.quadraticCurveTo(x+curve,y-98,x+curve*.36,y-80-215*rand());
   stroke(.6+rand()**3*20,rand()>.51?'#fff7d312':'#541c5b12');
  }
  const ribs=row?8:5;
  for(let j=-ribs;j<=ribs;j++){
   const u=j/ribs,x=256+u*239+rand()*5;
   const root=row?x:256+u*119,tip=row?x+rand()*6:256+u*306;
   const at=t=>mix(root,tip,t)+(row?6:28*u)*sin(PI*t);
   for(let n=0;n<9;n++){
    const y=52+42*n+12*rand(),z=y/512;
    for(const side of [-1,1]){
     const reach=side*(11+17*rand());
     vein(at(z),y,at(z+.06),y+28,at(z+.08)+reach,y+22,at(z+.15)+reach,y+60+22*rand(),1.4+rand()*.85,.62);
    }
   }
   vein(root,-2,at(.33),155,at(.67),368,tip,515,row?3.8:j?2.9:5.6,j?.8:.94);
  }
  for(let j=0;j<580;j++){
   const x=rand()*512,y=rand()*512,r=.42+rand()**4*2.6;
   pen.fillStyle=rand()>.48?'#ffed9669':'#67105445';
   pen.beginPath();pen.ellipse(x,y,r,.8*r+rand()*2,.2,0,TAU);pen.fill();
  }
  for(let i=0;i<59;i++){
   const x=rand()*512,y=262+rand()*241,l=.55+rand()**2*3.2;
   pen.fillStyle='#fff249';pen.beginPath();
   pen.ellipse(x,y,l,l*1.48,(x-256)*-.0012,0,TAU);pen.fill();
  }
  pen.restore();
 }
 const plate=new T.CanvasTexture(sheet);
 plate.flipY=false;plate.anisotropy=2;
 return plate;
}

function lotusPaint(T,sky){
 const {grain,sunDir,night,chill,storm,palette,haze}=sky.U;
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  alphaToCoverage:true,uniforms:{grain,sunDir,night,chill,storm,palette,haze,coastSamples,canopyWeight:sky.U.canopyWeight,plate:{value:null},season:{value:new T.Vector2()}},
  vertexShader:`
   attribute vec3 tint;
   attribute vec3 bud;
   varying vec3 dye,eye,face,leaf;
   varying vec2 st;
   uniform vec2 season;
   void main(){
    st=uv;leaf=bud;dye=tint;
    vec3 p=position,n=normal;
    // The flower opens outwards on pickup. Angle the normals along
    // with each blade so the light rolls across its curved surface.
    if(bud.x<1.5){
     vec2 radial=normalize(p.xz+vec2(.0001,0.));
     float angle=bud.z*(.027*sin(season.x*.92+bud.y)+.47*season.y);
     float s=sin(angle),c=cos(angle);
     float h=max(0.,p.y-.69),r=length(p.xz);
     p.xz+=radial*(r*(c-1.)+s*h);
     p.y+=h*(c-1.)-s*r;
     float q=dot(n.xz,radial);
     n.xz+=radial*((c-1.)*q+s*n.y);
     n.y=n.y*c-s*q;
    }
    if(bud.x>1.5&&bud.x<2.5)p.y+=.034*sin(bud.y+season.x*1.04);
    vec4 wp=modelMatrix*vec4(p,1.);
    eye=cameraPosition-wp.xyz;face=mat3(modelMatrix)*n;
    gl_Position=projectionMatrix*viewMatrix*wp;
   }`,
  fragmentShader:sky.common+finishGLSL+coastGLSL+`
   varying vec3 dye,eye,face,leaf;
   varying vec2 st;
   uniform sampler2D plate;
   void main(){
    float coverage=coastCoverage(canopyWeight);
    float dist=length(eye);
    vec3 V=normalize(eye),N=normalize(face);
    if(dot(N,V)<0.)N=-N;
    float green=step(.5,leaf.x)*(1.-step(2.5,leaf.x));
    float pad=step(1.5,leaf.x)*green;
    float pollen=step(2.5,leaf.x);
    float seed=leaf.y,t=st.y,x=abs(2.*st.x-1.);
    vec2 uv=vec2(mix(st.x,1.-st.x,step(.5,fract(seed))),t);
    vec2 brush=uv*vec2(7.,11.)+seed*19.;
    vec3 wash=texture2D(grain,brush/256.).rgb-.5;
    vec2 field=vec2(uv.x+.012*wash.g+.037*sin(seed*5.+4.*t),mix(.01,.99,t)+.048*sin(7.*seed)*sin(t*3.14159));
    vec3 silk=texture2D(plate,vec2(clamp(field.x,.005,.995),.5*(field.y+pad))).rgb-.5;
    float threads=floss(vec2(uv.x*276.,uv.y*47.)+seed*67.);
    float vein=silk.r+.076*threads+.26*wash.g;
    float dust=smoothstep(.16,.57,silk.g-silk.b)*smoothstep(-.27,.36,wash.b+.21);
    float detail=1.-smoothstep(19.,78.,dist);
    float rib=(1.-smoothstep(.0,.09,x))*(1.-pad);
    float rim=max(x*(1.-pad),t);
    float lip=smoothstep(.955,1.,rim);
    float height=(.014*vein+.031*rib+.023*lip)*(1.-.91*pollen);
    N=raised(N,-eye,height,detail);
    vec3 L=normalize(sunDir+vec3(.0,.45,.0));
    float light=dot(N,L),up=.5+.5*N.y;
    float edge=pow(1.-clamp(dot(N,V),0.,1.),2.6);
    float spec=pow(max(0.,dot(reflect(-L,N),V)),22.);
    float through=pow(max(0.,dot(-L,V)),3.)*smoothstep(.16,.87,t);
    float brushTint=.38*vein+.10*wash.r+.062*wash.b;
    vec3 col;
    if(leaf.x>3.5){
     // Water beads pick up the leaf colour along their lower edge.
     col=mix(dye,vec3(.71,.954,1.),.72*edge+.35*up);
     col+=vec3(1.,.96,.83)*(.86*spec+.5*smoothstep(.81,1.,light));
    }else if(pollen>.5){
     col=dye*(.59+.29*up+.15*light+.085*threads);
     col+=vec3(1.,.68,.29)*(.16*edge+.32*spec+.097*night);
    }else{
     float v=t+.055*wash.g+.105*vein;
     if(green>.5){
      col=mix(vec3(.036,.195,.257),dye,smoothstep(-.16,1.,v));
      col+=vec3(.64,.59,.33)*(.74*vein+.18*rib+.32*lip+.11*wash.g);
      col*=.51+.38*up+.14*light;
      col*=mix(.46,1.,max(pad,smoothstep(.49,.92,v)));
      col+=vec3(.64,.95,.96)*(.135*edge+.19*spec+.11*through);
      col*=mix(vec3(1.),vec3(.49,.76,1.07),night);
     }else{
      // Amber reflected from the heart, milk through the broad
      // middle and a darker watercolour wash at the petal tips.
      vec3 heart=vec3(.94,.377,.084);
      vec3 milk=mix(vec3(1.,.924,.832),dye,.17);
      col=mix(heart,milk,smoothstep(.0,.59,v));
      col=mix(col,dye,smoothstep(.38,1.,v+.17*x*x));
      col+=vec3(1.,.69,.52)*(brushTint+.045*rib);
      col=mix(col,vec3(1.,.812,.56),.72*lip);
      float shade=.23+.55*smoothstep(-.81,.77,light)+.22*up;
      vec3 sun=mix(vec3(.578,.282,.52),vec3(1.05,.987,.954),shade);
      vec3 moon=mix(vec3(.358,.28,.61),vec3(.85,.79,1.12),shade);
      col*=mix(sun,moon,night)*mix(.51,1.,smoothstep(.17,.83,v));
      col+=vec3(1.,.545,.26)*(.26+night*.36)*(1.-smoothstep(.09,.64,t));
      col+=vec3(.164,.11,.048)*smoothstep(.6,.84,v)*(1.-smoothstep(.83,.98,v));
      col+=vec3(1.,.846,.657)*(.176*edge+.29*through+.114*spec+.059*lip);
     }
     col=mix(col,vec3(1.,.838,.399),dust*.93);
    }
    gl_FragColor=vec4(mix(col,mist(),.57*smoothstep(40.,195.,dist)),coverage);
   }`
 });
}

// Each patch has its own grain direction. Join only within a patch so
// broad highlights stay smooth without bleeding across overlapping tips.
function waterGarden({T,sky,id,group,r,lit,animate}){
 const pos=[],uv=[],types=[],colors=[],faces=[];
 const paint=sky.lotus;
 paint.uniforms.plate.value??=lotusPlate(T);
 const dew=random(17439+id);
 const palette={
  0:[[.92,.34,.42],[1,.57,.48],[1,.8,.51]],
  1:[[.85,.16,.39],[1,.34,.44],[1,.61,.55]],
  3:[[.52,.31,.81],[.88,.46,.78],[1,.71,.84]],
  5:[[.31,.24,.64],[.44,.36,.9],[.49,.83,.99]],
  8:[[.09,.46,.71],[.08,.74,.81],[.76,.95,.83]]
 }[id];
 function patch(cols,rows,kind,tint,sample){
  const phase=r()*TAU,shade=.93+.13*r();
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,v=j/rows,k=pos.length/3;
   const [x,y,z,flex=0,t=v]=sample(u,v,phase);
   pos.push(x,y,z);uv.push(u,t);types.push(kind,phase,flex);
   colors.push(tint[0]*shade,tint[1]*shade,tint[2]*shade);
   if(i&&j)faces.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
  }
 }
 function blade(row,n,a,reach,height,width,root){
  const leaf=row<0,base=leaf?.31:1.09+.43*row;
  const tint=leaf?[.15,.48+.16*r(),.428]:palette[row];
  const sweep=(r()-.5)*.22,twist=(r()-.5)*.46;
  const dropRow=11+floor(dew()*4),dropCol=3+floor(dew()*5);
  let drop;
  patch(10,16,leaf?1:0,tint,(u,v,seed)=>{
   const t=mix(v,smooth(v),.72);
   const side=u*2-1,d=abs(side),s=sin(PI*t),rim=d*d;
   const radius=mix(root,reach,t)+.48*s+.13*rim*s*sin(12*t+seed);
   const breadth=width*(.008+pow(max(0,s),.72)*(.64+.74*t));
   const span=min(breadth/radius,PI/n*(1.06+.24*t));
   const angle=a+side*span+sweep*t*t;
   const ripple=sin(t*13+seed+side*3)*.091+sin(21*t-seed)*.038;
   const curl=s*(rim*(1.04+.32*t)+(.58+twist)*side+1.7*ripple*rim-.21*exp(-side*side*23));
   // Lift the cup just off the pond, then roll the very tips outwards.
   const y=base+height*(t*t*(2.14-1.14*t)+.048*sin(PI*2*t))+
    (leaf?.35:1)*curl+.17*s*sin(seed+t*5)+.054*s*cos(14*side+t*4+seed);
   const x=radius*cos(angle),z=radius*sin(angle);
   if(leaf&&v===dropRow/16&&u===dropCol/10)drop=[x,y,z];
   return [x,y,z,leaf?0:t*(.24+row*.31),t];
  });
  if(drop){
   const [x,y,z]=drop;
   const direction=a+dew()-.5;
   for(const [off,size] of [[0,.216],[.46,.115],[-.72,.075]]){
    const l=size*(.56+r());
    if(dew()<.3)continue;
    patch(8,5,4,tint,(u,t)=>[x+off*cos(direction)+l*sin(PI*t)*cos(TAU*u),
     y+l*(.14-.72*cos(t*PI)),z+off*sin(direction)+l*sin(PI*t)*sin(TAU*u)]);
   }
  }
 }
 for(const [row,n,radius,height,width,start] of [
  [-1,11,22.8,.84,6.1,1.66],[0,13,18.1,2.97,4.61,1.14],
  [1,11,14.1,5.17,4.2,1.02],[2,9,9.6,6.75,3.56,.86]
 ]){
  for(let i=0;i<n;i++)blade(row,n,TAU*i/n+.31*row+.045*r(),radius*(.91+.16*r()),height*(.88+.21*r()),width,start);
 }
 // Each small pad has a slit down to its stem and a puckered rim.
 for(let i=0;i<19;i++){
  const a=TAU*(i+.38*r())/19,R=21.8+5.2*r(),size=1.18+2.06*r();
  const x=cos(a)*R,z=sin(a)*R,rot=r()*TAU;
  patch(32,4,2,[.23,.49+.18*r(),.35+.19*r()],(u,t,seed)=>{
   const theta=rot+.11+u*(TAU-.22);
   const rho=(.012+t)*size*(.93+.06*cos(theta*3)+.038*sin(theta*9+seed)-.23*pow(abs(2*u-1),8));
   return [x+rho*cos(theta),.09+.042*t+.086*t*t*(1+.54*sin(theta*6+seed)),z+rho*sin(theta)];
  });
 }
 function bead(x,y,z,rx,ry,rz,tint,n=9){
  patch(n,6,3,tint,(u,t)=>{
   const a=u*TAU,b=t*PI;
   return [x+rx*cos(a)*sin(b),y-ry*cos(b),z+rz*sin(a)*sin(b)];
  });
 }
 // Pollen on bowed filaments, low enough to leave the letter visible.
 bead(0,2.31,0,2.38,1.24,2.38,[1,.57,.108],28);
 for(let i=0;i<46;i++){
  const a=i*2.39996,R=i<16?sqrt(i/16)*2.08:2.71+r()*.96;
  const x=R*sin(a),z=R*cos(a);
  if(i<16){
   bead(x,2.43+1.16*sqrt(1-(R/2.38)**2),z,.26,.2,.26,[1,.87,.32]);
   continue;
  }
  const h=4.18+r()*1.74;
  patch(5,5,3,[1,.64,.19],(u,t)=>{
   const k=.29+.71*t*t,w=.092-.048*t;
   return [x*k+w*sin(TAU*u),1.97+(h-1.97)*t,z*k+w*cos(TAU*u)];
  });
  bead(x,h,z,.171,.354,.171,[1,.85,.379]);
  if(i%4===0)lit.ember(x,h,z,2.86,.29,id,1);
 }
 const geometry=new T.BufferGeometry();
 for(const [name,array,stride] of [['position',pos,3],['uv',uv,2],['bud',types,3],['tint',colors,3]]){
  geometry.setAttribute(name,new T.Float32BufferAttribute(array,stride));
 }
 geometry.setIndex(faces);geometry.computeVertexNormals();
 const flower=new T.Mesh(geometry,paint);
 flower.name='Water garden';
 group.add(flower);
 animate((time,open)=>paint.uniforms.season.value.set(time,open));
}
