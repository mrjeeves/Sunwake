// Curved painted surfaces share the scenery batch and two UV bytes per vertex.
// A profile is a list of [height,radius,finish] rows, bottom to top.
function harbourTurn(b,x,z,rows,n,layer=0){
 const point=(i,j)=>{
  const a=i*TAU/n,[y,d]=rows[j];
  return [x+d*cos(a),y,z+d*sin(a)];
 };
 const m=rows.length-1;
 if(layer)b.shell(n,m);
 for(let j=0;j<m;j++){
  if(!layer)b.shell(n,1);
  for(let i=0;i<n;i++){
   const A=point(i,j),B=point(i,j+1),C=point(i+1,j+1),D=point(i+1,j);
   if(layer)b.inlay(A,B,C,D,layer,j/m,i/n,(j+1)/m,(i+1)/n,rows[j][2]);
   else b.quad(A,B,C,D,rows[j][2]);
  }
 }
}

// Local longitude and latitude keep the glaze locked to a moving globe.
function porcelainGlobe(q,X,r,col,n,layer){
 const rows=[];
 for(let j=0;j<=n/2;j++){
  const t=TAU*j/n;
  rows.push([-r*cos(t),r*sin(t),col]);
 }
 const finish=q.polish([X,0,0],[1,0,0],[0,1,0],[0,0,1]);
 harbourTurn(q,X,0,rows,n,layer);finish();
}

// A fixed meridian, a pearl under a gilded crescent and three geared
// orbits. Keep the dial and rails in the host batch. Each planet and
// its rings share a moving mesh, with no per-frame rebuild.
function clockworkMoon(T,sky,group,spin,b,x,y,s,style){
 const bronze='#a85b36',gold='#eda952',rim='#ffdc87',ink='#302742';
 const enamel=['#24547c','#397a71','#903e63'][style];
 const at=(u,v,w)=>[x+u*s,y+v*s,w*s],H=6.02;
 const turn=(rows,k=0)=>harbourTurn(b,x,0,rows.map(([h,r,c])=>[y+s*h,s*r,c]),32,k);
 b.masonry(38);
 turn([[0,2.32,ink],[.23,2.27,bronze],[.32,2.16,enamel],[.58,2.02]]);
 b.masonry(0);
 turn([[.58,2.02,gold],[.66,2.08,rim],[.71,2.08,bronze],[.82,1.49,ink],
  [.93,1.41,enamel],[1.15,1.38,gold],[1.22,1.31,enamel],[1.6,.83,enamel],[1.93,.68,bronze],
  [2.03,.84,gold],[2.14,.8,ink],[2.23,.55,gold],[2.46,.46,bronze],[2.64,.34,gold],[2.79,0]]);
 for(let i=0;i<24;i++){
  const a=TAU*i/24,p=(r,h,t=0)=>at(r*cos(a+t),h,r*sin(a+t));
  timber(b,p(1.95,.742),p(i%3?1.82:1.58,i%3?.773:.82),s*(i%3?.034:.073),rim);
  if(i%2)continue;
  b.quad(p(1.41,1.16),p(1.13,1.42,-.089),p(.71,1.96),p(1.13,1.42,.089),gold);
  b.quad(p(1.426,1.15),p(1.433,1.056,-.05),p(1.451,.949),p(1.433,1.056,.05),rim);
 }
 // Local +Z looks along the shaft, towards the street. The measure
 // on the brass limb reads from either side, even from the rooftops.
 const a=x?Math.sign(-x)*1.21:.51,c=cos(a),d=sin(a);
 const polar=(t,r,z=0)=>at(c*r*cos(t)+d*z,H+r*sin(t),-d*r*cos(t)+c*z);
 const band=(point,r,w,h,n,tint)=>{
  for(let i=0;i<n;i++){
   const t=i*TAU/n,u=(i+1)*TAU/n;
   for(const side of [-1,1]){
    b.quad(point(t,r-w,h*side),point(t,r+w,h*side),point(u,r+w,h*side),point(u,r-w,h*side),tint);
    b.quad(point(t,r+side*w,-h),point(u,r+side*w,-h),point(u,r+side*w,h),point(t,r+side*w,h),side<0?bronze:rim);
   }
  }
 };
 band(polar,3.52,.116,.068,96,enamel);
 band(polar,3.735,.026,.038,96,rim);
 for(let i=0;i<96;i++){
  const t=i*TAU/96;
  for(const side of [-1,1]){
   const z=side*.084,w=i%4?.0035:.007,r=i%4?3.536:3.413;
   b.quad(polar(t-w,r,z),polar(t+w,r,z),polar(t+w,3.615,z),polar(t-w,3.615,z),rim);
  }
  if(!(i%4))timber(b,polar(t,3.622),polar(t,3.75),s*.048,gold);
  if(i%12)continue;
  for(const side of [-1,1]){
   const tip=polar(t,3.54,side*.212);
   const corners=[polar(t,3.22),polar(t+.044,3.53),polar(t,3.96),polar(t-.044,3.53)];
   for(let j=0;j<4;j++)b.tri(corners[j],tip,corners[(j+1)%4],j%2?gold:rim);
  }
 }
 // A hammered crescent with two fine horns embraces the moon.
 const horn=(i,side)=>{const t=i/48,m=sin(PI*t);return polar(2.174+t*3.694,1.246+.353*m*(side===1?1:side===-1?0:.48),abs(side)===2?.126*m*Math.sign(side):0)};
 for(let i=0;i<48;i++)for(const side of [-2,2]){
  b.quad(horn(i,-1),horn(i,side),horn(i+1,side),horn(i+1,-1),rim);
  b.quad(horn(i,side),horn(i,1),horn(i+1,1),horn(i+1,side),gold);
 }
 const face=facets(T,false,true);
 porcelainGlobe(face,0,1.145,['#c8eafa','#8aecda','#ffd2c2'][style],40,55);
 face.ember(0,.3,0,5.1,.63,-1,1);
 const moon=face.mesh(sky.rock);
 moon.position.set(...at(0,H,0));moon.scale.setScalar(s);group.add(moon);spin.push([moon,'y',.064]);
 for(let k=0;k<3;k++){
  const tilt=[.62,-.45,.29][k],bearing=[.3,1.4,-.45][k],R=[1.85,2.48,3.11][k];
  const path=new T.Group();
  path.position.copy(moon.position);path.scale.setScalar(s);
  path.rotation.set(tilt,bearing,0,'YXZ');
  path.rotateY([-1.52,.82,2.29][k]);path.updateMatrix();group.add(path);
  const rail=(t,r,z)=>new T.Vector3(r*cos(t),z,r*sin(t)).applyMatrix4(path.matrix).toArray();
  band(rail,R,.024,.017,72,k===1?'#b4dfe9':gold);
  const ball=facets(T,false,true),radius=[.175,.254,.203][k];
  porcelainGlobe(ball,R,radius,['#ff9273','#68cbdd','#c8afff'][k],20,56);
  if(k===1){
   const belt=(i,r)=>[R+r*cos(TAU*i/36),.45*r*sin(TAU*i/36),.893*r*sin(TAU*i/36)];
   for(const [r,w,col] of [[.297,.061,rim],[.378,.018,gold]])for(let i=0;i<36;i++)
    ball.quad(belt(i,r),belt(i,r+w),belt(i+1,r+w),belt(i+1,r),col);
  }
  const m=ball.mesh(sky.rock);path.add(m);
  spin.push([m,'y',[.354,.226,.137][k]]);
 }
}

// A small astronomical garden. The moving brass assembly never enters the
// flight corridor beneath the planets. All of its pieces share one pivot.
function lanternCrown(T,sky,g,b,detail,grove,accent){
 const arm=facets(T,false,true),navy='#23314b',stone='#877383',mint='#337882',gold='#df9d42',cream='#ffd687';
 for(let j=0;j<16;j++){
  const t=(j+.5)*TAU/16,x=cos(t)*12,z=sin(t)*12,h=6.1+7.6*sin(t*3)**2;
  if(abs(x)<4.6)continue;
  b.masonry(38);
  harbourTurn(b,x,z,[[-2,1.62,stone],[.56,1.54,stone],[.89,1.21,'#725864'],[1.37,1.16,stone],[h-.62,.81,navy],[h-.14,1.167,stone],[h,1.24]],16);
  b.masonry(0);
  for(const [a,d] of [[1.25,1.21],[h-.71,.953],[h-.236,1.199]]){
   detail.satin(x,a,z,d,d+.021,.123,navy,16);
   detail.brass(x,a+.123,z,d+.01,d,.079,gold,16);
  }
  detail.masonry(89);
  for(let k=0;k<6;k++){
   const a=TAU*k/6,p=(d,y)=>[x+d*cos(a),y,z+d*sin(a)];
   timber(detail,p(1.12,1.46),p(.832,h-.65),.142,mint);
   timber(detail,p(.881,h-1.6),p(1.342,h),.11,gold);
  }
  detail.masonry(0);
  lanternRoof(detail,x,h,z,1.213,j%3?1.74:2.12,mint);
  detail.wash(x-1.43*cos(t),h-.43,z-1.43*sin(t),1.12-h,1.22,-1,j%2);
  grove.ivy(x,h-.416,z+1.04,1.42,3.46);
 }
 // Cut the rose and its surrounds from the same surface. Every other
 // half-point catches the light, with the long points on the axes.
 const p=(i,d,y=.193)=>[d*cos(i*TAU/64),y,d*sin(i*TAU/64)];
 for(let i=0;i<64;i++){
  detail.masonry(39);
  detail.quad(p(i,8.5),p(i,8.56,-.48),p(i+1,8.56,-.48),p(i+1,8.5),stone);
  detail.quad(p(i,6.3),p(i,8.5),p(i+1,8.5),p(i+1,6.3),i%2?stone:navy);
  detail.masonry(89);
  for(const r of [5.94,6.36,8.43])timber(detail,p(i,r),p(i+1,r),.094,gold);
  timber(detail,p(i,6.54),p(i,i%4?6.91:7.49),i%4?.061:.132,cream);
  const ray=i-i%8,tip=p(ray,ray%16?4.37:5.72),next=p(ray+8,ray%16?5.72:4.37);
  const inner=p(ray+4,1.39);
  if(i===ray){
   detail.tri(p(0,0),inner,tip,cream);
   detail.tri(p(0,0),next,inner,'#bc6834');
   detail.tri(tip,inner,p(ray+4,5.94),mint);
   detail.tri(inner,next,p(ray+4,5.94),'#20465a');
  }
  detail.masonry(90);
  detail.tri(i-ray<4?tip:next,p(i+1,5.94),p(i,5.94),navy);
  detail.quad(p(i,5.94),p(i+1,5.94),p(i+1,6.3),p(i,6.3),mint);
  detail.masonry(0);
 }
 const sun=13;
 sunGlobe(arm,0,sun,0,1.91,1.89,'#f88727',28);
 arm.ember(0,sun,0,10.81,1.56);
 for(let j=0;j<24;j++){
  const a=j*TAU/24;
  const p=(d,t,z)=>[.54*d*cos(t)-.842*z,sun+d*sin(t),.842*d*cos(t)+.54*z];
  const A=p(1.852,a-.122,0),B=p(1.852,a+.122,0),C=p(j%2?2.389:2.94,a,0);
  for(const side of [-1,1]){
   const D=p(1.932,a,side*.234);
   arm.tri(A,D,C,gold);arm.tri(C,D,B,cream);
  }
 }
 for(let j=0;j<3;j++){
  const tilt=[-.48,.05,.68][j],R=[9.86,8.88,9.43][j];
  const at=(a,r=R,h=0)=>[r*cos(a),sun+r*sin(a)*sin(tilt)+h*cos(tilt),r*sin(a)*cos(tilt)-h*sin(tilt)];
  for(let i=0;i<72;i++){
   const a=i*TAU/72,c=(i+1)*TAU/72;
   timber(arm,at(a),at(c),j===1?.212:.134,j===1?mint:gold,.147,false);
   if(j===1)timber(arm,at(a,R+.17),at(c,R+.17),.062,cream);
   if(i%3===0)timber(arm,at(a,R-.244),at(a,R+.177),.062,cream,.123);
  }
  if(j!==2)continue;
  for(let k=0;k<8;k++){
   const [x,y,z]=at(k*PI/4),r=k%2?.427:.652;
   sunGlobe(arm,x,y,z,r,r*1.17,k%2?accent:'#52bad1');
   arm.drum(x,y-.046,z,r*1.14,r*1.14,.092,gold,14);
   arm.drum(x,y+r*1.06,z,r*.32,r*.163,r*.38,navy,8);
   arm.ember(x,y,z,r*5.3,.93);
  }
 }
 g.userData.wheel=arm.mesh(sky.rock);
 g.add(g.userData.wheel);
}

// Ribbed copper roofs surround a lit gallery. Reuse the same workshop
// details at two scales, with different proportions on the far bank.
function lanternRoof(b,x,y,z,s,h,copper){
 const navy='#22364b',gold='#e7ad54',rim='#9d532f';
 const turn=(r,R,t,H,tint,n=12)=>b.brass(x,y+t*s,z,r*s,R*s,H*s,tint,n);
 turn(.81,.93,0,.146,navy);
 turn(.934,.96,.146,.058,gold);
 b.glass(x,y+.204*s,z,.694*s,.673*s,.78*s,'#ffd389',16);
 for(let j=0;j<8;j++){
  const a=j*TAU/8,d=.715*s;
  b.brass(x+d*cos(a),y+.174*s,z+d*sin(a),.063*s,.046*s,.84*s,navy,6);
 }
 turn(.741,.756,.52,.048,rim);
 turn(.849,1.19,.969,.139,navy);
 turn(1.19,1.173,1.108,.054,gold);
 const rows=[[1.162,1.17,copper],[1.162+.21*h,.659,copper],[1.162+.63*h,.282,navy],[1.162+.89*h,.161,gold],[1.162+h,.067]];
 b.masonry(90);
 harbourTurn(b,x,z,rows.map(([v,r,c])=>[y+s*v,s*r,c]),16);
 b.masonry(89);
 for(let i=0;i<8;i++){
  const a=i*PI/4;
  const p=k=>[x+rows[k][1]*s*cos(a),y+rows[k][0]*s,z+rows[k][1]*s*sin(a)];
  for(let k=0;k<3;k++)timber(b,p(k),p(k+1),s*.035,i%2?navy:gold);
 }
 b.stone(x,y+(1.132+h)*s,z,.111*s,.263*s,gold,8);
 b.masonry(0);
 b.ember(x,y+.593*s,z,4.86*s,1.04);
}
function suspensionBridge(b,grove){
 const blue='#29334d',red='#9f3a33',cedar='#823c31',light='#d08855',gold='#eca94a',rope='#55363b';
 const deck=x=>11.1+.0087*x*x;
 const cable=x=>12.58+.0393*x*x;
 const stay=x=>18.24-.318*(x-12)-.673*sin((x-12)*.341);
 const bar=(p,q,w,col,h=w)=>timber(b,p,q,w,col,h,false);
 for(const d of [-1,1]){
  const x=12*d;
  for(const z of [-1.25,1.25]){
   b.masonry(38);b.box(x,-1,z,.79,12.21,.79,'#947271');b.masonry(19);
   b.box(x,11.21,z,.603,7.23,.603,red);
   for(const t of [-1,1])b.box(x+t*.256,11.24,z,.078,6.98,.646,cedar);
   b.masonry(0);
   for(const h of [5.67,10.64,12.29,13.03,16.15,17.3,18.07]){
    b.box(x,h,z,.778,.152,.778,blue);
    b.box(x,h+.146,z,.731,.057,.731,gold);
   }
   lanternRoof(b,x,18.39,z,.761,1.48,'#216273');
   if(z>0)grove.ivy(x,11.16,z+.42,1.48,3.436);
  }
  b.masonry(19);b.box(x,16.73,0,.693,.608,4.12,red,'both');b.masonry(0);
  b.box(x,16.676,0,.735,.087,4.17,gold);
  // A bowed lintel, a little brass sun and a pair of pendant lamps.
  const point=t=>[x,17.31+.37*(t/2.292)**4,t];
  for(let j=-5;j<5;j++)bar(point(.46*j),point(.46*(j+1)),.97,blue,.158);
  for(const t of [-1,1]){
   bar([x,15.36,1.248*t],[x,16.73,.23*t],.193,cedar);
   const z=t*1.846;
   b.cable([x,16.66,z],[x,16.15,z],.032,rope);
   harbourLamp(b,x,15.936,z,.63);
   const X=x+t*.362;
   b.box(X,16.531,0,.068,.922,.875,blue);
   for(let j=0;j<4;j++){
    const a=PI*j/2,Q=b=>[X+t*.039,17+.405*sin(b),.405*cos(b)];
    b.tri(Q(a),Q(a+PI/2),[X+t*.163,17,0],gold);
   }
  }
 }
 // Continuous inclined decking and rails. One set of hangers joins both
 // main cables to the same curve as the collision floor and stair landings.
 b.masonry(19);
 for(let j=-38;j<=38;j++){
  const x=j*.55,u=x-.275,v=x+.275;
  const at=(x,z,h=0)=>[x,deck(x)+h,z];
  b.quad(at(u,1.43),at(v,1.43),at(v,-1.43),at(u,-1.43),j%3?'#ae5a42':'#ba6542');
  b.quad(at(u,-1.43,-.225),at(v,-1.43,-.225),at(v,1.43,-.225),at(u,1.43,-.225),cedar);
  if(!(j%2))bar(at(x,-1.576,-.24),at(x,1.576,-.24),.132,blue,.142);
  for(const d of [-1,1]){
   const z=d*1.22;
   b.quad(at(u,d*1.43),at(v,d*1.43),at(v,d*1.43,-.225),at(u,d*1.43,-.225),cedar);
   bar(at(u,z,.462),at(v,z,.462),.104,light,.079);
   if(j%2===0){
    b.box(x,deck(x)-.04,z,.088,.555,.088,blue);
    b.box(x,deck(x)+.515,z,.106,.044,.106,gold);
   }
   if(abs(x)>12)continue;
   const a=max(-12,u),c=min(12,v);
   b.cable([a,cable(a),z],[c,cable(c),z],.099,rope);
   if(j%4===0){
    b.cable(at(x,z),[x,cable(x),z],.043,blue);
    b.box(x,cable(x)-.08,z,.143,.16,.141,gold);
   }
  }
 }
 b.masonry(0);
 for(const d of [-1,1])for(const z of [-1.22,1.22]){
  const post=20.91;
  b.box(post*d,deck(post)-.39,z,.239,1.12,.238,cedar);
  b.box(post*d,deck(post)+.69,z,.265,.102,.267,gold);
  for(let j=0;j<10;j++){
   const x=12+.891*j,u=x+.891;
   b.cable([d*x,stay(x),z],[d*u,stay(u),z],.103,rope);
   if(j%2)b.cable([d*x,deck(x),z],[d*x,stay(x),z],.04,blue);
  }
 }
 for(let j=-36;j<=36;j+=6){
  const x=j*.55,y=deck(x);
  if(j%12===0){
   grove.bush(x,y-.14,1.421,.793);
   grove.flowers(x,y+.045,1.41,.526);
  }
  for(const d of [-1,1]){
   b.cable([x,y-.203,d*1.32],[x,y-.631,d*1.32],.034,rope);
   harbourLamp(b,x,y-.887,d*1.32,.78);
  }
 }
}

// Undercut outcrops with grass running down into the pockets between
// shelves. No change to the seed stream that positions the activity.
function wildBank(b,grove,theme,seed,mill,frost){
 const rnd=random(seed),n=24,edge=[],phase=rnd()*TAU;
 const done=b.bank();
 for(let j=0;j<n;j++){
  const a=j*TAU/n,R=5.04+.47*cos(3*a-phase)+.32*sin(5*a)+.49*rnd();
  const v=.08+.62*rnd(),p=(r,y)=>[cos(a)*r,y,sin(a)*r];
  const height=mill&&sin(a)>.83?.065:v;
  edge.push([p(R*1.31,-9.9),p(R*1.18,-1.62),p(R*1.07,-.72+.51*rnd()),
   p(R,height-.16),p(R*.9,height),p(3.31,.071)]);
 }
 b.shell(n,3);b.masonry(10);
 for(let k=0;k<3;k++)for(let j=0;j<n;j++){
  const p=edge[j],q=edge[(j+1)%n];
  b.quad(p[k],p[k+1],q[k+1],q[k],theme[k===2?4:3],.83+.17*rnd());
 }
 b.masonry(frost?50:3);
 for(let j=0;j<n;j++){
  const p=edge[j],q=edge[(j+1)%n];
  for(let k=3;k<5;k++)b.quad(p[k],p[k+1],q[k+1],q[k],frost?'#dbeaff':k===3?'#597544':theme[1]);
  b.tri([0,.071,0],q[5],p[5],frost?'#f1f6ff':theme[1]);
 }
 b.masonry(0);
 for(let j=0;j<n;j++){
  const [x,h,z]=edge[j][4],r=.72+1.01*rnd();
  if(mill&&z>0&&abs(x)<2.2)continue;
  if(j%4!==1)crag(b,x*1.26,-2.49,z*1.26,r,1.33+1.14*r,rnd()>.5?theme[3]:theme[4],rnd);
  if(frost){
   if(j%3===1)grove.bush(x,h-.08,z,.76,'#82a7c4');
   continue;
  }
  if(j%3)grove.ivy(x*1.17,h-.035,z*1.17,.94+.76*rnd(),1.44+rnd()*1.34);
  grove.bush(x,h-.34,z,.94+.77*rnd(),theme[j%2?6:7]);
  if(j%2)grove.flowers(.91*x,h-.093,.91*z,.62+.48*rnd());
 }
 done();
}
function bellGarden(b,grove,H,seed){
 const rand=random(7945+seed*53);
 const colors=['#ffab32','#c94d4a','#f98937','#eca437','#db5f56'];
 for(let j=0;j<9;j++){
  const a=2.399*j+.2,L=3.41*sqrt(j/9),h=H+1.45-L*(1.23+.61*cos(a*3))+1.18*rand();
  const s=j?1.05-.13*L:1.19;
  const stem=t=>[L*cos(a)+t*(.82*cos(a)+.36*sin(4*t+a)),h*t,L*sin(a)+t*(.7*sin(a)+.4*cos(3*t+a))];
  const tilt=.28+.47*rand(),A=cos(tilt),B=sin(tilt),dir=sin(a)*1.31;
  // Radial coordinates in a tilted flower head. Stagger the two whorls,
  // curve the centre vein and curl the margins independently.
  function blade(base,phi,w,length,bend,leaf){
   const point=(t,v)=>{
    const curl=sin(PI*t),u=t*length-.092*v*v*t,l=v*w*(.108+.91*max(0,curl)**.63);
    const x=u*cos(phi)-l*sin(phi),z=u*sin(phi)+l*cos(phi);
    const y=t*bend+(.24*v*v+ (leaf?.34:-.145))*curl+.23*t*t*t;
    const lz=leaf?z:z*A+y*B,up=leaf?y:y*A-z*B;
    return [base[0]+s*(x*cos(dir)+lz*sin(dir)),base[1]+s*up,base[2]+s*(lz*cos(dir)-x*sin(dir))];
   };
   const hue=leaf?j%2?'#33895f':'#27806a':bend>.65?'#ed9d46':colors[j%5];
   const n=leaf?4:5;
   for(let k=0;k<n;k++)for(let i=-1;i<1;i++){
    const t=k/n,u=(k+1)/n;
    b.inlay(point(t,i),point(t,i+1),point(u,i+1),point(u,i),leaf?45:44,(i+1)/2,t,(i+2)/2,u,hue);
   }
  }
  for(let k=0;k<6;k++){
   const p=stem(k/6),q=stem((k+1)/6);
   b.limb(...p,.184-.016*k,.169-.016*k,q[1]-p[1]+.021,'#488259',6,q[0]-p[0],q[2]-p[2]);
   if(k>0)blade(p,a+2.4*k,.51,1.67+.65*rand(),.19+.61*rand(),true);
  }
  const head=stem(1);
  for(let k=0;k<10;k++){
   const phi=a+k*TAU/10;
   blade(head,phi,.52,1.99+.23*rand(),.17+rand()*.29,false);
   if(!(k%2))blade(head,phi+.31,.69,1.42,.76+.22*rand(),false);
  }
  for(let k=0;k<4;k++)blade(stem(.011),k*1.57+a,.521,1.68,.81+sin(a+k)*.54,true);
  const [x,y,z]=head;
  b.masonry(17);b.stone(x,y-.16,z,.474*s,.65*s,'#e58424',10);b.masonry(0);
  for(let k=0;k<8;k++){
   const u=k*2.4,v=(.13+.024*k)*s;
   b.stone(x+cos(u)*v,y+.39*s,z+sin(u)*v,.075*s,.18*s,'#ffde78',5);
  }
  if(j%3===0)b.ember(x,y+.64*s,z,3.45,.81);
  const p=stem(0);grove.flowers(...p,.813);
 }
}
function sunGlobe(b,x,y,z,r,h,col,n=12){
 const m=n===12?6:12,rows=[];
 for(let j=0;j<=m;j++){
  const a=PI*j/m;
  rows.push([y-h*cos(a),r*sin(a),col]);
 }
 harbourTurn(b,x,z,rows,n,53);
}
// Enamel waylights on the edge of a court. Keep the metal in the
// opaque batch so just the patterned panes light up after dark.
function courtLamp(b,lights,x,y,z,s,trim){
 b.brass(x,y,z,.224*s,.323*s,.073*s,trim,8);
 b.brass(x,y+.073*s,z,.323*s,.276*s,.051*s,'#965331',8);
 lights.glass(x,y+.124*s,z,.201*s,.224*s,.328*s,'#fff1c0',8);
 b.hood(x,y+.452*s,z,.299*s,.083*s,.142*s,'#225668',8);
 b.brass(x,y+.594*s,z,.077*s,.029*s,.09*s,'#ffb746',8);
}
function harbourLamp(b,x,y,z,s,ink='#3d3342'){
 const brass='#de963b';
 b.brass(x,y-.39*s,z,.14*s,.21*s,.12*s,ink,8);
 b.glass(x,y-.27*s,z,.174*s,.203*s,.48*s,'#ffe196',8);
 b.hood(x,y+.21*s,z,.273*s,.087*s,.164*s,ink,8);
 b.brass(x,y+.347*s,z,.074*s,.048*s,.09*s,brass,8);
 b.ember(x,y,z,s*2.83,.93);
}
// The island mooring, moving post balloons and festival share one pattern.
// The origin stays on the basket floor, including the quest handoff.
function letterBalloon(b,hue,ivory='#ffdda1'){
 const oak='#7a3c32',gold='#e5a447',metal='#30344c',cord='#7e4933',teal='#21616a';
 const n=48,m=18;
 function gore(i,j){
  const a=TAU*i/n,t=j/m;
  const theta=.34+2.787*t;
  const R=(1.86-.52*cos(theta))*sin(theta)**.92*(1-.039*cos(a*12));
  return [R*cos(a),4.22-2.31*cos(theta),R*sin(a)];
 }
 b.shell(n,m);
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const k=i%4,u=floor(i/4),color=u%2?hue:ivory;
  b.inlay(gore(i,j),gore(i,j+1),gore(i+1,j+1),gore(i+1,j),51,j/m,k/4,(j+1)/m,(k+1)/4,color);
 }
 b.drum(0,6.512,0,.376,.233,.079,metal,16);
 b.drum(0,6.59,0,.157,.046,.114,gold,12);
 b.masonry(19);
 b.drum(0,0,0,.473,.646,.66,'#bd6b37',12);b.masonry(0);
 for(const h of [.038,.16,.49,.62]){
  const r=.517+h*.27;b.drum(0,h,0,r,r+.012,.06,h===.16?gold:oak,12);
 }
 b.drum(0,.68,0,.666,.664,.084,metal,12);
 b.drum(0,.765,0,.585,.569,.011,oak,12);
 b.drum(0,1.57,0,.32,.556,.49,teal,16);
 b.drum(0,1.58,0,.355,.37,.067,gold,16);
 b.drum(0,2,0,.551,.567,.094,gold,16);
 b.drum(0,1.14,0,.21,.253,.17,metal,10);
 b.masonry(17);b.drum(0,1.31,0,.199,.124,.27,'#ffbe5d',12);b.masonry(0);
 b.ember(0,1.47,0,3.83,1.32);
 for(let j=0;j<12;j++){
  const t=j*TAU/12,at=(d,h)=>[d*cos(t),h,d*sin(t)];
  const A=at(.67,.72),B=gore(j*4,5);
  timber(b,A,B,.028,cord);
  timber(b,at(.5,.063),A,.049,metal);
  const loop=k=>{
   const a=t+TAU*k/72,c=.106+.156*sin(PI*k/6);
   const R=(1.86-.52*c)*(1-c*c)**.46*(1-.039*cos(12*a))+.035;
   return [R*cos(a),4.22-2.31*c,R*sin(a)];
  };
  for(let k=0;k<6;k++)timber(b,loop(k),loop(k+1),.031,gold);
  const [x,y,z]=loop(3);
  b.drum(x,y-.172,z,.067,.022,.18,gold,7);
  if(j%3===0)harbourLamp(b,...at(.691,.414),.481);
  else{
   b.stone(...at(.627,.28),.092,.272,j%3===1?'#dfab71':teal,8);
   b.drum(...at(.627,.544),.062,.042,.042,gold,7);
  }
 }
}
