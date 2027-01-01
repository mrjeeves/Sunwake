// Fig Tree Inn. All dimensions use the roost's frame. Positive Z faces
// the green. The two doors and both galleries leave the central aisle clear.
function figTreeInn(T,sky,g,b,trim,lit,leaves,shell){
 const panel=shell?.panels();
 shell?.block(0,0,43.3,21.7,-1.63,.76,'floor');
 shell?.block(0,0,17.2,18,7.45,8.52,'floor');
 const r=random(27195),letters=signPainter(T,g,2,3);
 const oak='#593344',beam='#783e37',red='#b34037',amber='#db8751',gold='#f7ba5b',
  white='#f3dfbd',wall='#f7d19a',light='#ffdc87',tile='#255769',jade='#368582',rock='#81737a';
 const box=(...v)=>trim.box(...v),rod=(a,z,w,c=oak)=>timber(trim,a,z,w,c);
 const plaque=(name,x,y,z,w,side=1,col='#155561')=>{
  box(x,y-w*.127,z,w+.14,.254*w,.16,oak);
  letters.sign(name,x,y,z+side*.1,w,side<0?PI:0,col);
 };
 function lamp(x,y,z,s=1){
  lit.ember(x,y-.66*s,z,s*6,1.31,0);
  trim.post(x,y-.29*s,z,.043,.043,.3*s,oak,5);
  trim.hood(x,y-.39*s,z,.4*s,.17*s,.16*s,oak,8);
  lit.glass(x,y-.95*s,z,.31*s,.335*s,.59*s,light,9);
  trim.brass(x,y-.995*s,z,.26*s,.34*s,.11*s,red,9);
  lit.brass(x,y-1.28*s,z,.053*s,.029*s,.33*s,gold,6);
 }
 // Rippled, overlapping courses of glazed tiles, carved verge boards
 // and a cutout barge truss on both faces.
 function roof(x,z,y,w,l,rise,hue){
  shell?.roof(x,z,w,l,y,q=>rise*(1-q)+.22);
  for(const d of [-1,1]){
   const face=z+d*l;
   b.tri([x-w,y,face],[x+w,y,face],[x,y+rise,face],white);
   for(const f of [-1,1]){
    for(let i=1;i<=3;i++){
     const u=i/4;
     box(x+f*w*u,y,face+d*.07,.17,(1-u)*rise,.23,beam);
    }
   }
   moulding(trim,[-1,0,1].map(f=>[x+f*w*.83,y+(f?.1:rise*.71),face+d*.18]),2,.16,red);
   // The king post straddles the gable rather than sharing its plane.
   box(x-.02,y,face+d*.116,.27,rise,.328,oak);
   box(x,y-.14,face+d*.11,w*2+.28,.37,.36,oak);
   if(w>5){
    const R=min(1.16,rise*.237);
    for(let i=0;i<24;i++){
     const p=(n,k)=>[x+R*k*cos(n*TAU/24),y+rise*.41+R*k*sin(n*TAU/24),face+d*.35];
     lit.tri(p(0,0),p(i,.87),p(i+1,.87),i%4?light:'#ff9a44');
     trim.quad(p(i,.87),p(i,1.07),p(i+1,1.07),p(i+1,.87),oak);
    }
    rod([x,y+rise*.41-R*.9,face+d*.35],[x,y+rise*.41+R*.9,face+d*.35],.095,beam);
    rod([x-R*.9,y+rise*.41,face+d*.35],[x+R*.9,y+rise*.41,face+d*.35],.071,beam);
   }
   const count=Math.ceil((w+1)*1.4);
   const point=(u,v,h)=>[x+d*u*(w+1.28),y+rise*(1-u)+.53*u**4+.33*v**6+h,z+(l+1.16)*v];
   for(let i=0;i<count;i++){
    const u=i/count,U=(i+1)/count;
    for(let j=0;j<12;j++){
     const v=j/6-1,V=v+1/6;
     const shade=r();
     const a=(j%4)/4,f=(i%4)/4;
     b.inlay(point(u,v,.26),point(u,V,.26),point(U,V,.2),point(U,v,.2),hue==='#ae4236'?10:14,a,f,a+.25,f+.25,shade<.28?'#d3ddeb':'#ffffff');
     b.quad(point(U,v,.2),point(U,v,.265),point(U,V,.265),point(U,V,.2),oak);
    }
   }
   // Each verge board runs over the ridge and back down in one piece.
   if(d>0)for(const k of [-1,1])for(const [height,size,tint] of [[.06,.43,oak],[.294,.095,gold]]){
    const edge=Array.from({length:count*2+1},(_,i)=>{
     const u=(i-count)/count,p=point(abs(u),k,height);
     p[0]=x+u*(w+1.28);return p;
    });
    moulding(trim,edge,2,size,tint);
   }
   rod(point(1,-1,0),point(1,1,0),.36,beam);
   trim.brass(x,y+rise+.42,z+d*(l+1.15),.24,.115,.74,gold,8);
   courtLamp(trim,lit,x,y+rise+1.16,z+d*(l+1.15),.77,gold);
  }
  box(x,y+rise+.245,z,.54,.43,l*2+2.94,red);
 }
 // The two flanking lodges have different eave heights. The rooms
 // behind the open doors share a floor with the reception hall.
 for(const d of [-1,1]){
  const x=d*15,z=d*1.36,l=9,floors=d>0?3:2,H=6+4.14*floors;
  b.masonry(1);b.box(x,-1.43,z,13,2.11,18.1,rock);b.masonry(0);
  tenement(b,trim,lit,leaves,{x,y:6,z,w:12.8,l:18,h:4.14,rows:floors,front:0,shell,id:0,seed:addressSeed(0,27195,d+1),
   oak,wall:d>0?wall:'#f4b576',trimColor:red,roof:tile,shop:1,inn:true});
  for(let k=-1;k<=1;k++){
   casement(b,trim,lit,(u,v,t)=>[x+d*(6.31+t),v+.65,z+k*6+u],6,5.35,wall,oak,red,1,false,k?red:null,panel,12);
  }
  for(const f of [-1,1]){
   const Z=z+l*f;
   for(const k of [-1,1]){
    casement(b,trim,lit,(u,v,t)=>[x+k*4.05+u,v+.65,Z+f*t],4.69,5.35,wall,oak,red,d===1?1:0,false,jade,panel);
    shell?.block(x+k*1.76,Z,.23,.58,.6,5.94);
    box(x+k*6.28,.6,Z,.32,H-.6,.55,oak,'open');
    box(x+k*1.76,.6,Z,.23,5.34,.58,beam);
    leaves.flowers(x+k*4.05,1.81,Z+f*.54,1.19);
   }
   box(x,5.66,Z,13,.48,.64,red);
   box(x,4.71,Z,3.34,1,.41,beam);
   shell?.block(x,Z,3.34,.41,4.71,6);
   lamp(x,5.55,Z+f*.69);
  }
  roof(x,z,H,6.43,l,6.5,d>0?'#2c7183':'#ae4236');
  box(x+3.92*d,H+1.1,z-3,1.4,6.25,1.48,rock);
  box(x+3.92*d,H+7.24,z-3,1.77,.35,1.83,red);
  g.add(chimney(T,sky,x+3.92*d,H+7.59,z-3));
  // Beds, quilt, pillow, reading lamp and woven mat.
  for(const f of [-1,1]){
   const Z=z+f*4.12,X=x+3.16*d;
   trim.masonry(19);
   box(X,.72,Z,4.87,.58,3.2,oak);
   box(X+d*2.34,1.05,Z,.25,1.54,3.31,beam);
   trim.masonry(90);
   box(X,1.31,Z,4.72,.46,3.06,white);
   box(X-.82*d,1.78,Z,3.19,.13,3.13,f>0?'#bb3651':jade);
   const quilt=(u,v)=>[X-.82*d+u,1.917,Z+v];
   b.inlay(quilt(-1.57,-1.54),quilt(1.57,-1.54),quilt(1.57,1.54),quilt(-1.57,1.54),f>0?4:6);
   for(const dx of [-1.9,.34])box(X+dx*d,1.919,Z,.16,.032,3.11,gold);
   trim.stone(X+1.61*d,1.765,Z,.568,.36,white,12);
   trim.masonry(0);
   lamp(X+d,5.91,Z-f*1.77,1.12);
   const rug=(u,v)=>[x-1.97*d+u,.767,Z+v];
   box(x-1.97*d,.726,Z,4,.036,4.6,red);
   trim.inlay(rug(-2,-2.3),rug(2,-2.3),rug(2,2.3),rug(-2,2.3),6);
  }
  b.box(x+1.33*d,.7,z,10.1,5.32,.26,wall);
  shell?.block(x+1.33*d,z,10.1,.26,.7,6.02);
  shell?.block(x-6.28*d,z,.42,5.6,.72,5.99);
  shell?.block(x-6.28*d,z,.47,17.8,5,6.1);
  box(x-6.28*d,.72,z,.42,5.27,5.6,beam);
  box(x-6.28*d,5,z,.47,1.1,17.8,oak);
 }
 // Tall central hall with opposed porticoes. The wing passages open
 // to either side of the check-in desk and tea room.
 b.masonry(1);b.box(0,-1.63,0,43.3,2.2,21.7,rock);b.masonry(0);
 for(let i=-21;i<=21;i++)box(i,.532,0,.994,.18,21.65,i%3===0?'#bc744d':'#ab5c3c');
 box(0,.72,0,5.88,.024,21.54,'#ad3140');
 for(const d of [-1,1]){
  for(const x of [2.51,2.77])box(x*d,.748,0,.068,.015,21.57,gold);
  for(let i=-9;i<=9;i++)if(i%2===0){
   const p=(x,z)=>[d*(2.15+x),.761,i+z];
   trim.quad(p(-.21*d,0),p(0,.33),p(.21*d,0),p(0,-.33),amber);
  }
  for(let i=0;i<5;i++)box(0,-.68, d*(11.16+.63*i),12+i*.85,1.37-i*.142,.628,i%2?'#b38573':'#c59981');
  for(const f of [-1,1]){
   casement(b,trim,lit,(u,v,t)=>[f*6.4+u,v+.64,d*(9+t)],4.36,6.83,wall,oak,red,1,false,red,panel);
   leaves.flowers(f*6.4,2.14,d*9.52,1.36);
   box(f*4.17,.7,10.39*d,.67,7,.69,red);
   for(const h of [.73,6.83]){
    box(f*4.17,h,d*10.39,.89,.44,.9,oak);
    box(f*4.17,h+.31,d*10.39,.93,.09,.94,gold);
   }
   rod([f*4.17,5.63,d*10.39],[f*2.61,7.5,d*10.39],.38,beam);
   lamp(f*3.51,7.33,d*10.99,1.32);
  }
  box(0,7.35,d*10.38,18.38,.57,.73,oak);
  box(0,7.84,d*10.38,17.63,.21,.76,gold);
  const p=(n,x)=>[x,8.1+2.35*(1-n/4)**2,d*(8.88+.97*n)];
  for(const a of [-9.61,9.61])moulding(trim,Array.from({length:5},(_,i)=>p(i,a)),0,.23,red);
  for(let i=0;i<4;i++){
   trim.quad(p(i,-9.61),p(i,9.61),p(i+1,9.61),p(i+1,-9.61),tile,.86+.05*i);
   rod(p(i+1,-9.61),p(i+1,9.61),.145,i===3?gold:oak);
  }
  plaque('The Fig Tree Inn',0,7.49,d*12.87,8.88,d);
  for(const side of [-1,1]){
   const X=side*7.59;
   rod([X-.65,20.43,9.58*d],[X+.65,20.43,9.58*d],.132,gold);
   const p=(s,i)=>[X+s*.61,20.39-.78*i,d*(9.31+.18*sin(i*1.13))];
   for(let j=0;j<9;j++)trim.quad(p(-1,j),p(1,j),p(1,j+1),p(-1,j+1),j===1||j===8?gold:red);
   trim.tri(p(-1,9),p(1,9),p(0,10),gold);
   lamp(X,8.16,11.39*d,1.54);
  }
 }
 b.box(0,7.65,0,17.22,.87,18.01,red,'open');
 tenement(b,trim,lit,leaves,{x:0,y:8.52,z:0,w:17.19,l:18,h:4.22,rows:3,front:0,shell,id:0,
  seed:addressSeed(0,27195,1),oak,wall:white,trimColor:red,roof:tile,shop:0,inn:true});
 box(0,7.46,0,17.18,.19,18.24,oak);
 // An actual underside, with exposed ceiling joists.
 trim.quad([-8.58,7.45,-9],[8.58,7.45,-9],[8.58,7.45,9],[-8.58,7.45,9],beam);
 for(let j=-3;j<=3;j++){
  box(0,7.08,j*2.55,17.24,.39,.26,oak);
  if(j%2===0)for(const d of [-1,1])lamp(d*4,7.08,j*2.55,1.34);
 }
 roof(0,0,21.18,8.68,9.38,7.8,tile);
 // Lantern belvedere, copper cap and brass weather vane.
 trim.ceramic(0,26,0,3.25,3.19,3.98,red,8);
 trim.post(0,29.96,0,3.62,3.67,.4,oak,8);
 lit.ember(0,31.57,0,13.06,1.56,0);
 lit.glass(0,30.36,0,2.53,2.51,2.39,light,16);
 for(let i=0;i<8;i++)trim.post(2.55*cos(i*PI/4),30.32,2.55*sin(i*PI/4),.17,.14,2.49,oak,8);
 trim.brass(0,32.73,0,3.94,3.92,.19,gold,8);
 trim.hood(0,32.92,0,4,1.7,1.49,tile,8,0,.41);
 trim.hood(0,34.41,0,1.7,.22,3.2,tile,8,.41,1);
 trim.brass(0,37.61,0,.14,.09,2.22,gold,7);
 lit.stone(0,37.7,0,.46,.84,light);
 trim.tri([0,39.74,0],[3.51,39.36,.24],[0,38.69,0],red);
 // Luggage, brass bell, pigeonholes and painted signs.
 const service=shopPieces(trim,27195,red);
 service.bureau(5.61,.72,0,1.46,1.52,5.16,1);
 shell?.block(5.61,0,1.49,5.18,.72,2.24);
 trim.post(5.37,2.25,1.45,.28,.26,.09,oak,10);
 lit.stone(5.37,2.34,1.45,.24,.21,gold);
 trim.drum(5.37,2.55,1.45,.04,.08,.11,gold,8);
 service.books(5.5,2.24,-1.66,.83,.95,3);
 service.letter(5.53,2.24,.16,1.15);
 service.flowers(5.67,2.24,-.681,.92);
 service.bureau(8.1,.72,0,.93,1.33,4.68,2);
 for(let j=-1;j<=1;j++){
  service.box(8.32,2.05,j*1.53,.45,1.59,1.5,beam);
  service.front(8.08,2.12,j*1.53,1.43,1.43,j?3:0);
 }
 service.box(8.24,3.62,0,.68,.083,4.81,oak,19);
 letters.sign('Reception',8.24,4.58,1.36,4.45,-PI/2);
 letters.sign('Tea room',-8.24,4.58,1.36,4.45,PI/2,'#762943');
 for(let j=0;j<3;j++){
  const x=4.79+1.39*j;
  const y=1.31+j*.07;
  service.box(x,.72,3.62,1.28,y-.72,.92,[jade,oak,red][j],19);
  service.box(x,y,3.62,1.33,.055,.98,gold);
  service.box(x,y+.055,3.62,1.31,.109,.97,[jade,oak,red][j],19);
  for(const d of [-1,1]){
   box(x+.41*d,.72,3.62,.092,y-.533,.994,oak);
   box(x+.41*d,y-.117,4.124,.131,.102,.041,gold);
   box(x+.125*d,y+.154,3.62,.04,.11,.077,gold);
  }
  box(x,y+.26,3.62,.313,.057,.078,beam);
  service.letter(x+.225,y+.17,3.81,.365);
 }
 for(const z of [-3.7,2.16]){
  trim.post(-5.64,.71,z,.48,.33,.84,oak,9);
  trim.post(-5.64,1.55,z,1.35,1.35,.17,amber,16);
  service.cloth(-5.64,1.728,z,1.78,1.78,6);
  goods(trim,lit,-5.64,1.74,z,.96,1,1);
  service.cup(-6.21,1.74,z+.473,.96);
  for(const d of [-1,1]){
   trim.satin(-5.64,.72,z+d*1.88,.48,.48,.66,red,8);
  }
 }
 // The reading nook sits under the south window.
 for(let j=0;j<4;j++){
  const y=.72+j*.61;
  box(-8.13,y,6.01,.55,.12,3.69,beam);
  for(let i=0;i<11;i++){
   const z=4.49+i*.304,h=.32+.154*r(),u=floor(7*r())/7;
   box(-8.13,y+.12,z,.414,h,.29,oak);
   service.front(-7.916,y+.12,z,.287,h,3,u,0,u+.14,.498);
  }
 }
 box(-8.13,3.16,6.01,.63,.14,3.81,oak);
 leaves.flowers(-8,3.31,6.04,.91);
 for(let i=0;i<18;i++){
  const z=14.49+.827*i;
  for(let j=-3;j<=3;j++){
   const x=(j+.47*(i%2))*1.16;
   trim.stone(x,-.27,z,.81,.34+r()*.04,i%3?'#ca9f79':'#b18571',8);
  }
 }
 // Trees frame the door rather than filling the path from the water.
 for(const d of [-1,1]){
  // Leave room for both the crown and a flight past the shingled eaves.
  const x=26.85*d,z=d<0?14.4:-13.8;
  wildTree(b,leaves,0,x,0,z,d<0?12.7:11.8,d<0?.32:.86,'fig',true,d*.31,()=>0);
  for(let k=0;k<18;k++){
   const X=d*(7.76+r()*15.85),Z=11.6+r()*5.5;
   trim.stone(X,-.63,Z,1.37,.84,rock,8);
   leaves.bush(X,.32,Z,1.54+r()*2.4,k%2?'#487538':'#629642');
   leaves.flowers(X,.81,Z+.56,1.19);
  }
  for(const f of [-1,1]){
   for(let j=0;j<4;j++){
    if(d<0&&j>1&&f>0)continue;
    const X=d*(5.4+.13*j*j),Z=f*(14.68+3.3*j);
    trim.post(X,-.39,Z,.34,.25,1.45,rock,7);
    lit.ember(X,1.33,Z,5.45,1.16,0,j%3===2?1:0);
    lit.glass(X,1.06,Z,.3,.31,.54,light,7);
    trim.hood(X,1.61,Z,.54,.1,.41,tile,7);
   }
  }
 }
 letters.finish();
}
