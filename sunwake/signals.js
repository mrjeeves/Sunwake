// Only shade the projected cone of each visible lantern. Use the depth
// already captured for pools of lamplight to fade the haze into the
// surface in front of it. No shadow camera, ray march or extra target.
function signalBeams(T,screen,U,view,lens){
 const shape=new T.CylinderGeometry(1,1,1,12),geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',shape.attributes.position);geo.setIndex(shape.index);
 const origins=new T.InstancedBufferAttribute(new Float32Array(3*8),3);
 const axes=new T.InstancedBufferAttribute(new Float32Array(3*8),3);
 geo.setAttribute('source',origins);geo.setAttribute('direction',axes);
 const projection={value:new T.Matrix4()};
 const streaks=new T.Mesh(geo,new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,
  uniforms:{projection,lens:{value:lens},clipRange:U.clipRange,depthPage:{value:view.depthTexture},
   night:U.night,storm:U.storm},
  vertexShader:`
   uniform mat4 projection;
   attribute vec3 source,direction;
   varying vec3 point,origin,axis;
   void main(){
    origin=source;axis=normalize(direction);
    vec3 side=normalize(cross(axis,vec3(.41,.83,.37)));
    float t=19.*(position.y+.5);
    point=origin+t*axis+(.51+.125*t)*(position.x*side+position.z*cross(side,axis));
    gl_Position=projection*vec4(point,1.);
   }`,
  fragmentShader:`
   uniform sampler2D depthPage;
   uniform vec2 clipRange;
   uniform vec4 lens;
   uniform float night,storm;
   varying vec3 point,origin,axis;
   void main(){
    vec3 ray=normalize(point);
    vec2 uv=(-point.xy/point.z-lens.zw)/lens.xy;
    float z=texture2D(depthPage,uv).r;
    float limit=clipRange.x/((1.-z*(1.-clipRange.x/clipRange.y))*(-ray.z));
    float cosine=dot(axis,ray),d=dot(origin,ray);
    float t=clamp((cosine*d-dot(origin,axis))/max(.001,1.-cosine*cosine),0.,19.);
    float at=d+cosine*t;
    float width=.41+.113*t;
    vec3 side=(origin+axis*t-ray*at)/width;
    float haze=exp(-3.2*dot(side,side))*smoothstep(-width,width,limit-at);
    haze*=smoothstep(.04,1.24,at)*(1.-smoothstep(2.,19.,t))/(1.+.094*t);
    float strength=(.106+.33*night+.25*storm)*(1.-smoothstep(38.,85.,length(origin)));
    gl_FragColor=vec4(vec3(1.,.686,.316)*haze*strength,1.);
   }`
 }));
 streaks.frustumCulled=false;streaks.renderOrder=4;screen.add(streaks);
 let count;
 return {
  begin(camera){count=0;projection.value=camera.projectionMatrix},
  add(m,f,i){
   if(count>=origins.count)return;
   const x=f[i],y=f[i+1],z=f[i+2];
   const X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13],Z=m[2]*x+m[6]*y+m[10]*z+m[14];
   if(Z>20||X*X+Y*Y+Z*Z>85*85)return;
   origins.setXYZ(count,X,Y,Z);
   axes.setXYZ(count,m[0]*x+m[8]*z-.069*m[4],m[1]*x+m[9]*z-.069*m[5],m[2]*x+m[10]*z-.069*m[6]);
   count++;
  },
  finish(){
   streaks.visible=count>0;geo.instanceCount=count;
   if(count)origins.needsUpdate=axes.needsUpdate=true;
  }
 };
}

// Prefer the route-facing side, but turn inland steps along the contour
// when a direct approach would put the landing in midair or bury the door.
function faceSignalSteps(id,g){
 const {x,y,z}=g.position,front=g.rotation.y;
 const ground=(a,u,d)=>localGround(id,x+d*sin(a)+u*cos(a),-z-d*cos(a)+u*sin(a));
 let base=y;
 for(let j=0;j<24;j++)base=max(base,ground(j*TAU/24,0,2.89)+.13);
 let cost=Infinity;
 for(let j=0;j<24;j++){
  const turn=(j<13?j:j-24)*TAU/24,a=front+turn;
  const foot=ground(a,0,7.62),drop=base-foot;
  let loss=.17*abs(turn)+abs(drop-1.45)*.35+4*max(0,drop-2.3,.77-drop);
  for(const u of [-.93,0,.93]){
   loss+=abs(ground(a,u,7.62)-foot);
   for(let k=0;k<=5;k++){
    const h=ground(a,u,4.25+.6*k);
    loss+=3*max(0,h+.08-mix(base,foot,.18*k));
   }
  }
  if(loss<cost){g.rotation.y=a;cost=loss}
 }
 g.position.y=base;
}

// The packet stations overlook their own delivery routes. The tower, ornaments,
// light and pennants share one opaque batch. Leaves use the usual grove.
function signalStation(T,sky,r,site,g,H,rnd){
 const b=facets(T,true),{box,drum}=b;
 const grove=woodland(T,sky,r.book,b,345+site.index);
 const fast=site.kind==='swift',sea=g.position.y<=1.39;
 if(!sea)faceSignalSteps(r.id,g);
 const ink='#243049',blue='#255169',copper='#378982',brass='#d5893e',gold='#f6c167';
 const cream='#f2deb3',stone='#a39184',slate='#625973',wood='#874337';
 const red=fast?'#207586':['#b33433','#b64438','#a12c3b'][r.id%3];
 const beam=(p,q,w,col,h=w)=>timber(b,p,q,w,col,h);
 const polar=(a,r,y)=>[r*cos(a),y,r*sin(a)];
 const center=(h,r,R,d,col,n=32)=>drum(0,h,0,r,R,d,col,n);
 const shell=flightShell(r.id,'signal:'+site.id,g.position.x,-g.position.z,g.position.y,-g.rotation.y);
 const rise=fast?.83:sea?0:.27;
 g.userData.signal=site.id;g.userData.height=H;
 // Revolve a continuous profile. Each course shares its exact edge
 // with the next. Inlays carry height and longitude around curved walls.
 function lathe(rows,n=32,layer=null){
  for(let j=1;j<rows.length;j++){
   const [y,r,c,u]=rows[j-1],[Y,R,,v]=rows[j];
   b.shell(n,1);
   for(let k=0;k<n;k++){
    const a=k*TAU/n,d=(k+1)*TAU/n;
    const A=polar(a,r,y),B=polar(a,R,Y),C=polar(d,R,Y),D=polar(d,r,y);
    if(layer===null)b.quad(A,B,C,D,c);
    else b.inlay(A,B,C,D,layer,u,k/n,v,(k+1)/n,c);
   }
  }
 }
 function lamp(x,y,z,scale){
  const s=scale;
  drum(x,y,z,.16*s,.23*s,.09*s,ink,8);
  b.masonry(17);drum(x,y+.09*s,z,.155*s,.21*s,.34*s,'#ffe08a',8);b.masonry(0);
  drum(x,y+.43*s,z,.263*s,.064*s,.175*s,copper,8);
  drum(x,y+.6*s,z,.068*s,.034*s,.09*s,gold,6);
  b.ember(x,y+.29*s,z+.19*s,s*1.78,.9);
 }
 signalBank(b,grove,r,g,sea,rnd,shell,lamp);
 // The greenstone apron carries a cream limewash daymark. The red
 // band is teal along Kiri's fast routes, including the pennants.
 const radius=h=>2.38-.91*h/H;
 for(let j=0;j<4;j++){
  const a=TAU*(j+.5)/4;
  b.wash(...polar(a,2.88,1.29),H*.81,.98,r.id,j%2);
 }
 const band=H*.436,top=H*.64;
 b.masonry(38);
 lathe([[.03,2.95,slate],[.48,2.83,stone],[.63,2.59,slate],[1,2.47,stone],[1.11,2.2]]);
 b.masonry(0);
 center(.58,2.84,2.83,.095,ink);
 center(1.016,2.53,2.51,.122,blue);
 center(1.135,2.46,2.39,.07,brass);
 const wall=[[1.17,cream],[band-.14,cream],[band,red],[top,cream],[top+.14,cream],[H-.36,stone]];
 lathe(wall.map(([h,col])=>[h,radius(h),col,h/H]),40,50);
 for(const h of [band-.08,top+.055,H-.94]){
  const R=radius(h);
  center(h-.056,R+.083,R+.09,.11,h>top+.2?ink:wood);
  center(h+.046,R+.105,R+.055,.052,gold);
 }
 if(shell){
  shell.column(0,0,2.74,0,1.14);
  shell.block(0,2.412,1.94,.584,.618,2.79);
  for(let i=0;i<6;i++){
   const y=1.14+(H-1.14)*i/6;
   shell.column(0,0,radius(y),y,y+(H-1.14)/6);
  }
  shell.column(0,0,2.76,H-.41,H+.08);
  shell.column(0,0,1.47,H+.08,H+1.97);
  shell.column(0,0,2.03,H+1.97,H+2.28);
  shell.column(0,0,1.29,H+2.28,H+3.03+rise*.69);
  shell.column(0,0,.56,H+3.03+rise*.69,H+3.53+rise);
 }
 // Inset brass deadlights. Pitched jambs follow the taper of the wall.
 function port(a,y,R,rose=false){
  const cs=cos(a),sn=sin(a);
  const P=(x,t,z)=>[cs*x+sn*(radius(y+t)+z),y+t,cs*(radius(y+t)+z)-sn*x];
  const edge=(k,s,z)=>P(R*s*cos(k*TAU/16),R*s*sin(k*TAU/16),z);
  const rim=[[1.16,-.17,ink],[1.08,.066,brass],[.94,.128,gold],[.83,.13,ink],[.75,.074]];
  for(let k=0;k<16;k++){
   for(let j=1;j<rim.length;j++){
    const [u,d,c]=rim[j-1],[v,e]=rim[j];
    b.quad(edge(k,u,d),edge(k+1,u,d),edge(k+1,v,e),edge(k,v,e),c);
   }
   b.masonry(rose?0:17);
   b.tri(P(0,0,.074),edge(k,.75,.074),edge(k+1,.75,.074),rose?blue:'#ffb653');
   b.masonry(0);
  }
  if(rose){
   for(let i=0;i<16;i++){
    const ray=k=>edge(k,k%2?.21:k%4?.56:.92,.147);
    b.tri(P(0,0,.26),ray(i),ray(i+1),i%2?brass:'#ffe9a4');
   }
  }else{
   beam(P(0,-R*.82,.128),P(0,R*.82,.128),.053,ink);
   beam(P(-R*.82,0,.118),P(R*.82,0,.118),.052,ink);
   b.ember(...P(0,0,.19),R*3,.58);
  }
 }
 for(let i=0;i<6;i++)port(TAU*i/6,(band+top)*.5,i%3?.342:.51,i%3===0);
 for(let i=1;i<6;i++)port(TAU*i/6,1.91,.365);
 for(let i=0;i<6;i++)port(TAU*(i+.5)/6,H*.776,.254);
 // The postmaster's door. A fanlight above green boards, a brass
 // letter slot below it and a pair of lit porch lamps.
 b.masonry(38);
 for(const d of [-1,1]){
  box(d*.84,.51,2.395,.33,1.45,.656,stone);
  box(d*.84,1.906,2.423,.45,.168,.715,cream);
 }
 const arch=(a,r,z)=>[r*cos(a),2+r*sin(a),z];
 for(let i=0;i<13;i++){
  const a=i*PI/13,c=(i+1)*PI/13,z=i===6?2.851:2.769;
  const R=i===6?1.095:1.012;
  b.quad(arch(a,.665,z),arch(a,R,z),arch(c,R,z),arch(c,.665,z),i%2?stone:cream);
  b.quad(arch(a,R,z),arch(a,R,2),arch(c,R,2),arch(c,R,z),stone);
  b.quad(arch(a,.665,z),arch(c,.665,z),arch(c,.665,2.45),arch(a,.665,2.45),wood);
  b.masonry(17);
  b.tri([0,2,2.547],arch(a,.72,2.547),arch(c,.72,2.547),'#fecc70');
  b.masonry(38);
 }
 b.masonry(0);
 for(let i=1;i<6;i++)beam([0,2,2.62],arch(PI*i/6,.684,2.62),.049,blue);
 box(0,.59,2.46,1.42,1.444,.204,ink);
 b.masonry(19);
 for(let j=-3;j<=3;j++)box(.176*j,.6,2.588,.17,1.37,.08,j%2?blue:copper);
 b.masonry(0);
 for(const y of [.68,1.963])box(0,y,2.611,1.34,.084,.16,blue);
 box(0,1.56,2.642,.58,.193,.06,brass);
 box(0,1.576,2.678,.48,.08,.02,ink);
 box(0,1.656,2.683,.6,.038,.076,gold);
 box(.421,1.031,2.637,.136,.241,.046,brass);
 b.stone(.422,1.124,2.706,.076,.128,gold,10);
 for(const h of [.809,1.879]){
  box(-.471,h,2.643,.364,.065,.068,ink);
  for(const x of [-.572,-.349])b.stone(x,h+.011,2.682,.027,.045,gold,6);
 }
 for(const d of [-1,1]){
  beam([d*1.135,1.34,1.94],[d*1.135,1.58,2.517],.098,ink);
  lamp(d*1.135,1.56,2.478,.938);
 }
 b.ember(0,2.33,2.72,1.68,.55);
 // An open iron gallery with radial corbels and two rails.
 lathe([[H-.69,1.43,ink],[H-.56,1.86,blue],[H-.32,2.35,ink],[H-.18,2.84,brass],
        [H-.103,2.855,blue],[H+.04,2.811,gold],[H+.09,2.77,slate],[H+.09,1.2]]);
 for(let i=0;i<16;i++){
  const a=i*TAU/16,c=(i+1)*TAU/16;
  const p=(r,h)=>polar(a,r,H+h);
  beam(p(1.55,-1.29),p(2.636,-.208),.114,blue,.17);
  beam(p(1.62,-.99),p(1.919,-.45),.078,brass);
  drum(...p(2.686,.068),.066,.049,.77,ink,6);
  drum(...p(2.686,.81),.093,.04,.109,gold,7);
  for(const h of [.398,.782])beam(p(2.686,h),polar(c,2.686,H+h),.069,h>.5?brass:blue);
  if(i%4===2)lamp(...p(2.675,.85),.593);
 }
 // Fresnel glass, divided by uprights so the revolving highlight
 // briefly disappears behind each one.
 center(H+.053,1.559,1.443,.285,ink,24);
 center(H+.325,1.498,1.494,.091,brass,24);
 lathe([[H+.412,1.279,cream,0],[H+1.966,1.279,cream,1]],48,48);
 for(let i=0;i<12;i++){
  const a=i*TAU/12;
  drum(...polar(a,1.345,H+.36),.081,.074,1.657,blue,7);
  drum(...polar(a,1.345,H+1.83),.104,.114,.125,brass,7);
 }
 for(const h of [.582,1.769])center(H+h,1.303,1.304,.048,brass,32);
 center(H+1.96,1.472,1.56,.115,ink);
 lathe([[H+2,1.34,blue],[H+2.037,2.009,brass],[H+2.109,2.061,ink],[H+2.206,2.047]]);
 // A swept tile roof. Map the tile rows down the slope and cap the
 // joins between the four sections with verdigris standing seams.
 const roof=[[2.19,2.06,1],[2.36,1.72,.856],[2.63+rise*.21,1.19,.58],[3.01+rise*.69,.779,.32],[3.23+rise,.319,.055]];
 const tip=(i,k,lip=0)=>polar(i*TAU/32,roof[k][1]+lip,H+roof[k][0]+lip*.65);
 for(let k=1;k<roof.length;k++){
  for(let i=0;i<32;i++){
   b.inlay(tip(i,k),tip(i+1,k),tip(i+1,k-1),tip(i,k-1),fast?14:10,
    (i%8)/8,roof[k][2],(i%8+1)/8,roof[k-1][2],fast?'#87d8df':'#ffc084');
   if(!(i%4))beam(tip(i,k-1,.016),tip(i,k,.016),.056,fast?gold:brass);
  }
 }
 const crown=H+rise;
 center(crown+3.18,.438,.398,.118,blue,16);
 center(crown+3.286,.359,.247,.263,copper,16);
 center(crown+3.526,.26,.24,.077,gold,16);
 center(crown+3.578,.067,.042,1.29,blue,8);
 b.stone(0,crown+4.83,0,.139,.218,gold,10);
 // A swallowtail on the mast and two harbour pennants. Their luffs
 // stay fixed as the free edges stream in the prevailing wind.
 function pennant(x,y,z,len,h){
  const point=(u,v)=>[x-(u-.218*max(0,4*u-3)*(1-abs(2*v-1)))*len,
   y-h*v-.141*u+.089*sin(u*5.4),z+.16*sin(u*8)];
  for(let i=0;i<12;i++)for(let j=0;j<2;j++){
   const u=i/12,v=j/2,U=(i+1)/12,V=v+.5;
   b.inlay(point(u,v),point(U,v),point(U,V),point(u,V),49,u,v,U,V,red);
  }
 }
 pennant(-.026,crown+4.755,0,2.18,.791);
 for(const d of [-1,1]){
  const x=d*3.57,z=d<0?1.81:-1.34,y=d<0?3.92:5.26;
  drum(x,-.29,z,.145,.099,.766,blue,8);
  drum(x,.43,z,.066,.048,y-.43,wood,7);
  drum(x,y-.071,z,.119,.043,.218,gold,7);
  pennant(x-.034,y-.123,z,1.72,.868);
  drum(x,.429,z,.144,.104,.123,brass,8);
 }
 // One roaming light in the shared, depth-tested lamp pass. The gallery
 // and window bars naturally mask it from below and from behind.
 b.ember(0,H+1.191,0,5.2,1.23,r.id);
 const tower=b.mesh(sky.rock);
 const lights=tower.userData.fires,at=lights.length-7;
 tower.userData.lens=at;
 g.userData.turn=()=>{
  const angle=sky.U.clock.value*.68;
  lights[at]=1.314*cos(angle);lights[at+2]=1.314*sin(angle);
 };
 g.add(tower,grove.mesh());
}

function signalBank(b,grove,r,g,sea,rnd,shell,lamp){
 const {drum,box}=b,theme=biomePaint[r.id];
 const n=28,rim=[],phase=TAU*rnd(),road='#b89b77',iron='#32415a',oak='#704334';
 const c=cos(g.rotation.y),s=sin(g.rotation.y);
 const ground=(x,z)=>localGround(r.id,g.position.x+x*c+z*s,-g.position.z+x*s-z*c)-g.position.y;
 // The path runs down the near face. Its cut through the rocks also
 // keeps shrubs clear of the approach to the door.
 for(let i=0;i<n;i++){
  const a=i*TAU/n,u=cos(a),v=sin(a);
  const cut=v>0&&abs(u)<.36;
  const d=cut?4.076:5.43+.53*cos(3*a+phase)+.34*sin(5*a-phase)+.52*rnd();
  const h=cut?.025:.16+.43*rnd();
  const p=(k,y)=>[u*d*k,y,v*d*k];
  rim.push([p(1.34,min(-3.72,ground(u*d,v*d)-.83)),p(1.16,-1.28-rnd()*.27),
   p(1.09,-.926+.34*rnd()),p(.986,-.38+.25*rnd()),p(.944,h-.16),p(.885,h),p(.77,.035)]);
 }
 const endBank=b.bank();
 b.masonry(10);b.shell(n,4);
 for(let j=0;j<4;j++)for(let i=0;i<n;i++){
  const p=rim[i],q=rim[(i+1)%n];
  b.quad(p[j],p[j+1],q[j+1],q[j],j<2?theme[3]:theme[4],.69+.29*rnd());
 }
 b.masonry(3);
 for(let i=0;i<n;i++){
  const p=rim[i],q=rim[(i+1)%n];
  for(let j=4;j<6;j++)b.quad(p[j],p[j+1],q[j+1],q[j],j===4?'#567053':theme[1]);
  b.tri([0,.035,0],q[6],p[6],theme[1]);
 }
 b.masonry(0);
 endBank();
 for(let i=0;i<n;i++){
  const [x,h,z]=rim[i][5];
  if(z>0&&abs(x)<1.83)continue;
  const headland=x<-.5&&z<0;
  if(i%3||headland){
   const endRocks=b.bank();
   const size=.43+rnd()*.81;
   crag(b,x*1.183,-2.08,z*1.183,size,1.39+size*(headland?1.6:.72),theme[3],rnd);
   if(sea&&i%2===0)crag(b,x*1.456,-1.866,z*1.456,size*.734,.59+size*.39,theme[4],rnd);
   endRocks();
  }
  if(headland&&i%2)grove.tree(x,h-.23,z,2.28+1.607*rnd());
  if(i%3)grove.ivy(x*1.077,h,z*1.077,.8+rnd(),.93+.793*rnd());
  for(let k=0;k<2;k++){
   const t=.76+.184*rnd();
   grove.bush(x*t,h*.6-.22,z*t,.66+1.093*rnd(),theme[k?6:7]);
   grove.flowers(x*t+.322,.14,z*t+.077,.46+.361*rnd());
  }
 }
 // Step to a landing on the water, or meet the actual hillside under
 // the path inland. The deck and masonry have separate flight spans.
 shell?.column(0,0,4.6,-3.7,.056);
 b.masonry(39);
 for(let i=0;i<5;i++){
  const h=.628-i*.129,z=2.869+.311*i,w=1.86+.091*i;
  box(0,-.511,z,w,h+.511,.311,road);
  shell?.block(0,z,w,.311,-.51,h,'floor');
 }
 b.masonry(0);
 const end=sea?-.719:ground(0,7.62)+.055;
 const steps=sea?5:max(10,Math.ceil(abs(end)/.224)),run=sea?.337:3.37/steps;
 for(let i=0;i<steps;i++){
  const h=mix(.094,end,(i+1)/steps),z=4.269+run*(i+.5);
  b.masonry(sea?19:39);
  const depth=sea?.226:max(.41,h-min(ground(-1,z),ground(0,z),ground(1,z))+.57);
  box(0,h-depth,z,2.06,depth,run,sea?oak:road,'both');
  shell?.block(0,z,2.06,run,h-depth,h,'floor');
 }
 b.masonry(0);
 if(!sea){
  // Carry both edges into the hillside even where the middle of
  // the landing is level and the far side drops into a ravine.
  for(const sign of [-1,1]){
   const x=sign*.926;
   let prev;
   for(let j=0;j<=4;j++){
    const z=4.37+j*.774,y=mix(.094,end,(z-4.269)/3.37);
    const foot=min(y-.29,ground(x,z)-.13);
    const edge=[x,y+.668,z];
    drum(x,foot,z,.106,.063,y+.73-foot,iron,7);
    drum(x,y+.682,z,.097,.074,.073,'#efad57',7);
    if(prev)timber(b,prev,edge,.098,oak);
    if(!j||j===4)lamp(x,y+.751,z,.671);
    if(j%2&&foot<y-1.18)grove.ivy(x*1.21,y-.164,z,1.06,min(2.1,y-foot));
    prev=edge;
   }
  }
  return;
 }
 b.masonry(19);
 for(let j=0;j<8;j++)box(0,end-.18,6.117+j*.32,3.133,.18,.304,j%3?'#b0704e':'#955947','both');
 b.masonry(0);
 shell?.block(0,7.237,3.133,2.55,end-.18,end,'floor');
 for(const d of [-1,1]){
  timber(b,[d*.77,-.182,4.207],[d*.77,end-.219,6.098],.17,oak,.171);
  timber(b,[d*.94,end-.276,5.967],[d*.94,end-.276,8.52],.218,oak,.21);
  for(const z of [6.25,8.28]){
   const x=d*1.326;
   drum(x,-2.6,z,.153,.132,2.339,oak,8);
   drum(x,-.365,z,.157,.158,.08,iron,8);
   if(z===6.25)lamp(x,-.283,z,.87);
  }
  let prev;
  for(let i=0;i<=6;i++){
   const p=[d*1.326,-.357-.248*sin(i*PI/6),6.25+2.03*i/6];
   if(prev)timber(b,prev,p,.036,'#ce9664');
   prev=p;
  }
 }
}
