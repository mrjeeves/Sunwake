// Roof profiles are part of the silhouette, including the underside
// and the end wall. q runs across half a roof from ridge to gutter.
function roofLine(trade,q,style){
 if(style===0)return 1-q;
 if(trade===1)return (1-q)**1.64+.107*pow(q,6);
 if(trade===2)return sqrt(max(0,1-q*q));
 if(trade===3)return q<.53?1-.53*q:1.53*(1-q);
 return (1-q)*(1-.25*q);
}
function crownTop(b,x,y,z,R,type,roof,lit){
 const ink='#3e3042',trim='#ffd174',red='#c64234',plaster='#fff0c7';
 const ring=(v,a,h,t,c,n=8)=>(c===trim?b.brass:c===ink?b.post:b.satin)(x,y+v*R,z,a*R,t*R,h*R,c,n);
 if(type===0){
  // Telegraph belfry and a copper weather vane.
  ring(-1.07,.78,1.58,.74,plaster);ring(.45,.889,.15,.889,ink);
  ring(.6,1.12,.26,.76,roof);ring(.86,.76,1.09,.078,roof);
  ring(1.95,.052,.724,.052,trim,6);ring(2.554,.129,.219,.034,trim);
  b.pennant([x,y+2.31*R,z],[x,y+2.62*R,z],[x+.94*R,y+2.55*R,z],red,landHash(x,z));
  b.masonry(19);
  for(const d of [-1,1]){
   b.box(x+d*.708*R,y-.43*R,z,.14*R,.73*R,.491*R,ink);
   lit.box(x+d*.77*R,y-.35*R,z,.095*R,.57*R,.37*R,trim);
  }
  b.masonry(0);
 }else if(type===1){
  // Double tea pavilion with an upturned second eave.
  ring(-.71,.85,.94,.84,plaster);
  ring(.23,1.51,.091,1.5,ink);ring(.321,1.5,.22,.8,roof);
  ring(.541,.8,.355,.32,roof);ring(.896,.32,.514,.022,trim);
 }else if(type===2){
  for(const d of [-1,1]){
   const h=d<0?1.19:1.724;
   const X=x+d*.51*R;
   b.masonry(38);
   b.drum(X,y-1.06*R,z,.38*R,.313*R,(h+1.06)*R,'#ae5141',12);
   b.masonry(0);
   b.brass(X,y+(h-.28)*R,z,.347*R,.349*R,.097*R,ink,12);
   b.satin(X,y+(h-.113)*R,z,.314*R,.426*R,.17*R,'#bd7657',12);
   b.satin(X,y+(h+.057)*R,z,.426*R,.4*R,.119*R,'#e6b781',12);
   // Recess the soot-dark opening inside an annular terracotta rim.
   const p=(i,r,v)=>[X+r*R*cos(i*PI/6),y+(h+v)*R,z+r*R*sin(i*PI/6)];
   b.masonry(90);
   for(let i=0;i<12;i++){
    b.quad(p(i,.4,.176),p(i+1,.4,.176),p(i+1,.272,.213),p(i,.272,.213),plaster);
    b.quad(p(i,.272,.213),p(i+1,.272,.213),p(i+1,.263,.18),p(i,.263,.18),ink);
    b.tri(p(i,.263,.18),p(i+1,.263,.18),p(0,0,.18),'#271d29');
   }
   b.masonry(0);
  }
 }else{
  // Reading lantern set into the mansard.
  ring(-.531,.841,.668,.841,ink,10);ring(.137,.788,.518,.788,'#ec9956',10);
  for(let i=0;i<10;i++){
   const a=i*TAU/10;
   b.post(x+.775*R*sin(a),y+.124*R,z+.775*R*cos(a),.05*R,.05*R,.55*R,ink,4);
  }
  ring(.655,.951,.15,.951,trim,10);
  for(let i=0;i<5;i++)ring(.805+.19*i,.95*sqrt(1-(i/5)**2),.19,.95*sqrt(1-((i+1)/5)**2),roof,10);
  ring(1.755,.107,.264,.08,trim);
 }
}
// One compact display per shop. Works at either scale and stays outside
// the clear line of flight along the centre of the four entrances.
function goods(b,light,x,y,z,S,kind,sign){
 const wood='#6d3635',linen='#ffefbe',gold='#ffbf47',ink='#402d42',jade='#177169';
 const pt=(a,h,v)=>[x+sign*S*a,y+h*S,z+S*v];
 const box=(a,h,v,w,H,D,c,m=b)=>m.box(...pt(a,h,v),w*S,H*S,D*S,c);
 if(kind===0){
  // The postmaster's letter press has a locking leaf and two sorting trays.
  b.masonry(19);
  box(-.056,0,0,.67,1.014,1.31,wood);
  box(0,1.014,0,.86,.094,1.42,ink);
  box(.325,.051,-.303,.116,.903,.612,ink);
  const p=(u,v,r=.392)=>pt(r,v,u);
  cabinetDoor(b,p(-.59,.936),p(-.021,.936),p(-.021,.069),p(-.59,.069),0);
  b.brass(...p(-.108,.486,.417),.054*S,.043*S,.074*S,gold,7);
  for(const h of [.049,.533]){
   const face=(u,v)=>p(u,h+v,.284);
   const a=h>.5?.342:0;
   b.inlay(face(.026,.416),face(.612,.416),face(.612,0),face(.026,0),2,a,0,a+.319,.327);
   box(.333,h,.32,.166,.049,.618,wood);
  }
  b.masonry(0);
 }else if(kind===1){
  const clay='#548b88';
  b.ceramic(...pt(0,0,0),.29*S,.409*S,.35*S,clay,10,0,.64);
  b.ceramic(...pt(0,.35,0),.409*S,.23*S,.196*S,jade,10,.64,1);
  b.brass(...pt(0,.546,0),.28*S,.055*S,.172*S,gold,10);
  b.satin(...pt(0,.19,0),.189*S,.087*S,.31*S,clay,7,0,.596*S);
  b.masonry(19);
  for(let i=0;i<8;i++){
   const p=(j,k)=>pt(.031*cos(k*PI/2),.32+(.23+.039*sin(k*PI/2))*cos(j*PI/8),-.22-(.37+.039*sin(k*PI/2))*sin(j*PI/8));
   for(let k=0;k<4;k++)b.quad(p(i,k),p(i+1,k),p(i+1,k+1),p(i,k+1),wood);
  }
  b.masonry(0);
  for(const d of [-1,1])b.ceramic(...pt(.48,0,.44*d),.087*S,.149*S,.211*S,linen,8);
 }else if(kind===2){
  // A brick oven, arched mouth and hot coals.
  b.masonry(38);
  box(0,0,0,.854,.61,1.46,'#b35539');
  b.stone(...pt(0,.48,0),.692*S,.75*S,'#d37643',10);
  const p=(r,i,k)=>pt(k,.16+r*sin(i*PI/12),r*cos(i*PI/12));
  for(let i=0;i<12;i++){
   b.tri(p(0,0,.471),p(.464,i,.471),p(.464,i+1,.471),ink);
   b.quad(p(.464,i,.474),p(.581,i,.476),p(.581,i+1,.476),p(.464,i+1,.474),i%2?linen:'#e49a6a');
  }
  b.masonry(19);
  box(.54,.057,0,.26,.096,1.27,wood);
  b.masonry(0);
  for(let j=-2;j<=2;j++)light.tri(pt(.489,.159,j*.14-.066),pt(.489,.159,j*.14+.066),pt(.489,.33+.06*cos(j*3),j*.14+.039),j%2?gold:'#ff7231');
 }else{
  for(let i=0;i<5;i++){
   const a=.211*i-.358,h=.749+.081*sin(i*2.2);
   b.masonry(90);
   box(0,0,a,.56,h,.197,[ink,'#c35241','#224763',jade,wood][i]);
   b.masonry(89);
   for(const y of [.091,h-.153])box(.286,y,a,.016,.042,.174,gold);
  }
  b.masonry(90);
  const p=(u,v)=>pt(.14+u,.91+abs(v)*.18-.12*u,v);
  for(const d of [-1,1])b.quad(p(-.41,0),p(-.41,.56*d),p(.41,.56*d),p(.41,0),linen);
  b.masonry(0);
 }
}
