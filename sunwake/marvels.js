// A moon ferry is built on the keel datum. All rigging, deck fittings and
// shafts move in that frame. Only the two shore hawsers are world anchored.
function skyGalleon(K,x,y,z,s,moored=false){
 const {T,id,pivot}=K;
 const blue='#173a50',ink='#30223a',wood='#7f3930',cherry='#ac4935',roof='#24747b',gold='#edaa48',ivory='#ffda93';
 const dye=moored?['#8c243b','#97372a','#226392','#166457','#ab4828','#563778','#a23e38','#323180','#13667e','#265b81'][id]:'#19616d';
 const port=(side)=>[side*5.05,1.54,0];
 const rail=(i,h=0)=>{
  const u=i*PI/20;
  return [5.04*.98*sin(u),1.666+.31*sin(u)**6+h,1.76*.98*cos(u)];
 };
 const from=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 function envelope(b){
  // Quilted gores swell between the 10 ribs. Close the poles inside
  // the spun end fittings, avoiding zero-area triangles and pinched UVs.
  const n=48,m=40;
  function at(u,v,pad=0){
   const a=(u-.5)*3.027,t=TAU*v-PI*.5;
   const d=cos(a)*(1+.077*sin(a))*(.987+.013*cos(20*PI*u))*(1+.006*cos(t*12));
   return [9.64*sin(a),10.71+.34*sin(a)+(5.89*d+pad)*sin(t),(5.66*d+pad)*cos(t)];
  }
  b.shell(n,m);
  const across=i=>1-abs(2*i/n-1);
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   const u=j/m,v=(j+1)/m;
   b.inlay(at(u,i/n),at(v,i/n),at(v,(i+1)/n),at(u,(i+1)/n),60,u,across(i),v,across(i+1),dye);
  }
  for(const d of [-1,1]){
   const pos=(i,k,r)=>[d*(9.57+k),10.71+.34*d+cos(i*PI/10)*r,sin(i*PI/10)*r];
   for(let i=0;i<20;i++){
    for(const [l,r,L,R,c] of [[-.25,1.73,-.12,1.51,gold],[-.12,1.51,.26,.67,blue],[.26,.67,.42,.57,gold],[.42,.57,.76,.15,ink]]){
     b.quad(pos(i,l,r),pos(i+1,l,r),pos(i+1,L,R),pos(i,L,R),c);
    }
   }
   timber(b,pos(0,.56,0),pos(0,1.25,0),.11,gold);
   b.masonry(17);b.stone(...pos(0,1.24,-.202),.21,.405,ivory,12);b.masonry(0);
   // Gilt festoons hang below the embroidered chart, never across it.
   for(let j=1;j<=7;j++){
    const loop=f=>at((j+.5+f)/10,d===1?.163-.05*sin(PI*f):.837+.05*sin(PI*f),.088);
    for(let k=0;k<6;k++)timber(b,loop(k/6),loop((k+1)/6),.033,gold);
    const A=loop(.5),B=[A[0],A[1]-.34,A[2]];
    timber(b,A,B,.035,gold);
    lantern(b,...B,.66);
   }
   for(const u of [.25,.45,.55,.75]){
    const knot=round((u-.5)*20),i=d>0?knot:20-knot;
    const A=at(u,d>0?.163:.837,.054),B=rail(i,.56);
    timber(b,B,A,.068,ink);
    timber(b,from(B,A,.915),A,.127,gold);
    timber(b,B,from(B,A,.061),.145,gold);
    timber(b,from(B,A,.6),rail(i+(abs(knot)>1?-1:1)*d*Math.sign(knot),.56),.032,wood);
   }
  }
 }
 function lantern(b,X,Y,Z,r){
  const layer=(h,R,H,c)=>b.brass(X,Y+h*r,Z,r*R,r*R,r*H,c,8);
  layer(-.06,.197,.105,gold);
  b.glass(X,Y-.438*r,Z,.155*r,.155*r,.38*r,'#ffce72',8);
  layer(-.498,.17,.069,ink);layer(-.6,.055,.107,gold);
 }
 // Curved fan tail, with two swept canvas vanes either side of the stern.
 function fans(b){
  for(const d of [-1,1])for(const high of [true,false]){
   const h=high?1:-1;
   const point=(t,u)=>{
    const reach=sin(t*PI*.5),tip=sin(t*PI);
    const X=-5.73-(high?6.18:5.58)*reach-(1-t)*u*3.72+.81*tip*(1-u);
    return [X,10.38+h*(2.56+(high?3.13:1.72)*t-2.85*u*(1-t)+.39*tip),d*(1.19+3.16*t+.38*tip+.21*sin(u*PI))];
   };
   for(let k=0;k<10;k++){
    const a=k/10,c=a+.1;
    for(let j=0;j<4;j++){
     const u=j*.25,v=u+.25;
     b.inlay(point(a,u),point(c,u),point(c,v),point(a,v),52,a,u,c,v,j%3?dye:blue);
     if(j===2)timber(b,point(a,u),point(c,u),.052,gold);
    }
    for(const j of [0,1])timber(b,point(a,j),point(c,j),j?.061:.102,gold);
   }
  }
 }
 function carriage(b){
  // Eased prow and stern with a brass keel, plank courses and rub rails.
  const frame=(u,d)=>[5.04*sin(u)*d,1.76*cos(u)*d];
  const layers=[[-.23,.16,ink],[.03,.47,wood],[.17,.57,gold],[.25,.602,blue],[.79,.856,wood],[.87,.885,cherry],[1.28,.985,blue],[1.43,1.02,gold],[1.57,1.02,wood],[1.666,.98]];
  const point=(i,j)=>{
   const [h,r]=layers[j],u=i*PI/20,[X,Z]=frame(u,r);
   return [X,h+.31*sin(u)**6,Z];
  };
  for(let j=0;j<layers.length-1;j++){
   if(j===1||j===4||j===5)b.masonry(19);
   b.shell(40,1);
   for(let i=0;i<40;i++)b.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),layers[j][2]);
   b.masonry(0);
  }
  b.masonry(19);
  for(let i=0;i<40;i++){
   b.tri([0,1.66,0],point(i,9),point(i+1,9),'#b1603c');
   b.tri([0,-.25,0],point(i,0),point(i+1,0),ink);
  }
  b.masonry(0);
  for(let i=0;i<40;i++){
   timber(b,rail(i,0),rail(i,.55),.056,blue);
   for(const h of [.21,.56])timber(b,rail(i,h),rail(i+1,h),h>.3?.075:.037,gold);
  }
  for(const d of [-1,1]){
   timber(b,port(d),[d*4.65,2.42,0],.152,gold);
   b.drum(d*4.61,2.14,0,.075,.075,1.37,blue,8);
   lantern(b,d*4.61,3.57,0,1.23);
   // Five deep-set windows on either side with glazed fanlights.
   for(let i=-2;i<=2;i++){
    const X=i*1.155,Z=d*1.21;
    const pane=(u,h,l)=>[X+u,h,Z+d*l];
    b.masonry(17);
    b.quad(pane(-.454,2.13,.057),pane(.454,2.13,.057),pane(.454,3.05,.057),pane(-.454,3.05,.057),i%2?'#ffa652':'#fbd582');
    const arch=k=>pane(-.455*cos(k*PI/8),3.05+.315*sin(k*PI/8),.057);
    for(let k=0;k<8;k++)b.tri(pane(0,3.04,.057),arch(k),arch(k+1),'#ffb63c');
    b.masonry(0);
    // Gathered velvet and a pair of short brass ties in each saloon window.
    for(const side of [-1,1]){
     const fold=(u,v)=>pane(side*(.452-u*(.087+.193*(v-.36)**2*4)),2.135+.89*v,.076+.025*sin(u*PI));
     for(let k=0;k<4;k++){
      const v=k/4,V=v+.25;
      for(const u of [0,.5])b.quad(fold(u,v),fold(u+.5,v),fold(u+.5,V),fold(u,V),u?'#ae393c':'#83283a');
     }
     timber(b,pane(.35*side,2.434,.111),pane(.454*side,2.434,.111),.033,gold);
    }
    for(let k=0;k<8;k++)timber(b,arch(k),arch(k+1),.075,gold);
    for(const u of [-.47,0,.47])timber(b,pane(u,2.06,.08),pane(u,u?3.06:3.37,.08),u?.076:.04,wood);
    for(const h of [2.09,3.03])timber(b,pane(-.49,h,.095),pane(.49,h,.095),h<3?.089:.043,gold);
   }
   b.box(d*2.96,1.7,0,.206,1.84,2.26,wood);
   for(const u of [-1,1])lantern(b,3.14*d,3.22,u*.84,.89);
   b.masonry(17);b.box(3.076*d,2.23,0,.054,.8,1.12,ivory);b.masonry(0);
   timber(b,[3.12*d,2.21,0],[3.12*d,3.07,0],.048,wood);
  }
  b.masonry(19);b.box(0,1.707,0,5.84,1.81,2.42,wood);b.masonry(0);
  b.box(0,3.466,0,6.76,.12,2.92,gold,'both');
  for(const d of [-1,1]){
   const tile=(u,k)=>[u*3.43,3.55+.66*(1-k)**2+.108*u**6*k,d*(.05+1.54*k)];
   for(let i=0;i<14;i++)for(let j=0;j<5;j++){
    const u=i/7-1,U=(i+1)/7-1,v=j/5,V=v+.2;
    b.inlay(tile(u,v),tile(U,v),tile(U,V),tile(u,V),14,i/14,v,(i+1)/14,V,roof);
    if(j===4)timber(b,tile(u,1),tile(U,1),.095,blue);
    if(!i)for(const end of [-1,1]){
     timber(b,tile(end,v),tile(end,V),.088,gold);
     b.tri(tile(end,v),tile(end,V),[end*3.43,3.55,0],wood);
    }
   }
  }
  timber(b,[-3.57,4.21,0],[3.57,4.21,0],.15,gold);
  for(const d of [-1,1]){
   timber(b,[-3.11,1.08,d*.7],[-3.47,1.33,d*2.54],.23,blue);
   timber(b,[-3.47,1.33,d*2.54],[-3.47,1.33,d*2.89],.24,gold);
  }
 }
 const hull=pivot(x,y,z,b=>{envelope(b);fans(b);carriage(b)},(m,t,k)=>{
  m.position.y=y+.57*sin(t*.64)+k*1.23;
  m.rotation.set(.022*sin(t*.76),.36+.096*cos(t*.53),.035*sin(t*.61),'YXZ');
 });
 hull.name='Moon ferry';hull.scale.setScalar(s);hull.layers.enable(1);
 for(const d of [-1,1]){
  const rotor=pivot(0,0,0,b=>{
   b.drum(0,-.16,0,.16,.16,.32,gold,12);
   const at=(a,r,w)=>[r*cos(a)-w*sin(a),r*sin(a)+w*cos(a),.063*w];
   for(let j=0;j<4;j++){
    const a=j*PI/2;
    for(const [r,u,R,U,c] of [[.085,.055,.81,.178,wood],[.81,.178,.99,.107,gold],[.99,.107,1.07,.04,ivory]]){
     b.quad(at(a,r,-u),at(a,r,u),at(a,R,U),at(a,R,-U),c);
    }
   }
  },(m,t)=>{m.rotation.z=d*(t*2.67+.44)});
  hull.add(rotor);rotor.position.set(-3.47,1.33,d*2.88);rotor.name='Ferry propeller';
  if(!moored)continue;
  const A=new T.Vector3(d*16,17.5,0),B=new T.Vector3();
  const line=pivot(...A.toArray(),b=>{
   const p=t=>[t*10,-1.15*sin(t*PI),0];
   for(let i=0;i<16;i++){
    timber(b,p(i/16),p((i+1)/16),.067,ink);
    if(i>3&&i<14&&i%2===0){
     const P=p(i/16);
     b.tri(P,p((i+1)/16),[P[0]+.33,P[1]-.89,.12],i%4?ivory:dye);
    }
   }
  },m=>{
   B.fromArray(port(d)).multiplyScalar(s).applyQuaternion(hull.quaternion).add(hull.position).sub(A);
   const h=hypot(B.x,B.z);
   m.matrix.set(B.x/10,0,-B.z/h,A.x,B.y/10,1,0,A.y,B.z/10,0,B.x/h,A.z,0,0,0,1);
   m.matrixWorldNeedsUpdate=true;
  });
  line.matrixAutoUpdate=false;line.name='Ferry hawser';line.userData.side=d;
 }
 return hull;
}
// The courier counter is recessed off the processional road. A visitor
// can see the keeper and the outgoing stack from either gate.
function bellOffice(K){
 const {T,group,id,b,lit,shell,trees,hue,metal,ink,brass,light,beam,lamp,pivot}=K;
 const post=bellPosts[id],z=8.12,wood='#793b33',umber='#472137',cedar='#b35d38';
 const paper='#ffe3ad',accent=['','#c42b33','','#5b9846','#de5a32','#ab5499','','#32469b','#29878f','#498cbe'][id];
 const plaques=signPainter(T,group,1,1);
 const floor=1.236;
 // Join the paving at the long edge of the central threshold.
 b.masonry(38);b.box(10,.72,z,9.45,.516,8.18,'#dfbc97');b.masonry(0);
 shell?.block(10,z,9.45,8.18,.72,floor,'floor');
 for(const s of [-1,1])for(const x of [9.33,13.88]){
  const Z=z+3.13*s;
  b.masonry(19);b.drum(x,floor,Z,.219,.188,5.43,wood,12);b.masonry(0);
  for(const y of [1.24,1.81,5.62,6.27])b.drum(x,y,Z,.276,.272,.152,y===1.24?ink:brass,12);
  beam([x,5.57,Z],[x,6.52,Z-s*1.16],.21,accent);
  shell?.column(x,Z,.214,floor,6.66);
 }
 // Hip roof with raised tips and a dark coffered soffit.
 const roof=(a,t)=>[11.55+3.79*a[0]*t,6.65+2.41*(1-t)**2+.73*(t*a[1]*a[0])**4,z+4.27*a[1]*t];
 const edges=[[1,1],[1,-1],[-1,-1],[-1,1],[1,1]];
 for(let i=0;i<4;i++){
  const pt=(u,v)=>roof(edges[i].map((a,k)=>mix(a,edges[i+1][k],u)),v);
  for(let j=0;j<12;j++){
   const u=j/12,U=(j+1)/12;
   for(let k=0;k<5;k++){
    const t=k/5,v=(k+1)/5;
    b.inlay(pt(u,t),pt(U,t),pt(U,v),pt(u,v),14,u,t,U,v,id===7?'#929de1':'#afd9df');
    if(!j)beam(pt(0,t),pt(0,v),.136,brass);
   }
   beam(pt(u,1),pt(U,1),.22,metal);
   if(j%2===1)beam([11.55,6.3,z],pt(u,1),.127,wood);
  }
 }
 b.masonry(19);b.box(11.55,6.41,z,6.43,.214,7.18,umber,'both');b.masonry(0);
 b.drum(11.55,8.88,z,.35,.115,.61,brass,12);
 K.gem(11.55,9.62,z,.265);
 shell?.roof(11.55,z,3.8,4.27,6.41,t=>9.07-2.32*t);
 // Back wall, pigeonholes, folded letters and brass address tabs.
 b.masonry(19);b.box(13.96,1.19,z,.27,5.28,6.2,wood);
 b.box(13.68,1.43,z,.39,3.85,5.84,umber);
 shell?.block(13.7,z,.78,6.29,1.2,6.41);
 for(let j=-3;j<=3;j++){
  const Z=z+j*.788;
  for(let k=0;k<5;k++){
   const y=1.68+k*.684;
   if((j+2*k+id)%3){
    b.box(13.34,y,Z,.57,.62,.738,k%2?cedar:wood);
    b.masonry(0);b.box(13.038,y+.23,Z,.062,.192,.328,brass);
    b.box(12.998,y+.264,Z,.026,.129,.248,paper);b.masonry(19);
   }else{
    for(let m=0;m<=abs(j);m++)b.box(13.275+.058*sin(m),y+.091*m,Z,.521,.082,.614,m%2?paper:'#d99f67');
   }
  }
 }
 for(let i=0;i<=5;i++)b.box(13.31,1.615+i*.684,z,.741,.061,5.81,wood);
 b.box(9.95,1.25,z,1.04,1.02,4.49,wood);
 b.box(9.95,2.27,z,1.28,.137,4.76,cedar);
 b.masonry(0);
 shell?.block(9.95,z,1.26,4.75,1.25,2.4);
 for(const y of [1.34,2.19])b.box(9.41,y,z,.08,.074,4.42,brass);
 b.box(9.353,1.477,z,.07,.655,1.22,paper);
 b.tri([9.31,2.132,z-.61],[9.31,2.132,z+.61],[9.31,1.682,z],cedar);
 b.tri([9.3,2.132,z-.61],[9.3,2.132,z+.61],[9.3,1.74,z],'#fff0cb');
 b.stone(9.287,1.667,z,.109,.216,'#b72e30',10);
 for(const s of [-1,1]){
  for(let j=0;j<4;j++)b.box(9.84+j*.032,2.41+.068*j,z+1.42*s,.65,.065,.88,j%2?paper:'#d69454');
  b.box(9.89,2.682,z+1.42*s,.77,.021,.101,accent);
  b.box(9.498,2.41,z+1.42*s,.039,.289,.101,accent);
  lamp(8.97,3.29,z+s*2.74,.657);beam([8.97,4.13,z+s*2.74],[8.97,6.41,z+s*2.74],.046,brass);
 }
 for(let j=0;j<11;j++){
  const a=z+(j-5.5)*.611,A=a+.611,col=j%2?paper:accent;
  const p=(Z,t)=>[9.48-1.463*t,5.31-.81*t-.187*sin(t*PI),Z];
  for(let k=0;k<5;k++)b.quad(p(a,k/5),p(A,k/5),p(A,(k+1)/5),p(a,(k+1)/5),col);
  const skirt=t=>[8.017,4.31-.125*sin(t*PI),mix(a,A,t)];
  for(let k=0;k<5;k++)b.quad(p(mix(a,A,k/5),1),skirt(k/5),skirt((k+1)/5),p(mix(a,A,(k+1)/5),1),col);
 }
 b.box(9.38,5.26,z,.21,.64,6.73,wood);
 for(const d of [-1,1])beam([8.05,4.5,z+d*3.29],[9.45,5.3,z+d*3.29],.091,brass);
 b.box(8.64,5.127,z,.186,1.178,5.03,wood);
 for(const d of [-1,1])beam([8.64,6.19,z+d*1.78],[8.64,6.52,z+d*1.78],.074,brass);
 plaques.sign(post.sign,8.525,5.714,z,4.91,-PI/2,metal);plaques.finish();
 for(const d of [-1,1]){
  b.drum(8.97,floor,z+d*3.59,.331,.49,.814,accent,12);
  b.drum(8.97,1.95,z+d*3.59,.534,.517,.164,brass,12);
  trees.flowers(8.97,2.01,z+d*3.59,1.03);
 }
 // The outgoing bundle lifts from the counter, banks under the bell
 // and follows the road. Each flight starts from the site, never the camera.
 const lane=bellApproach(id),dir=Math.sign(post.s-lane[0][1]);
 const base=wonderRise(id,post.j);
 // Paired stone lanterns at the threshold, then a few lights along the
 // actual bends in the public road, set back from the wheel tracks.
 function guide(x,s,entry){
  const y=localGround(id,x,s)-base,X=x-post.x,Z=post.s-s,h=entry?2.36:1.64;
  b.masonry(38);b.drum(X,y-1.1,Z,.53,.36,h+1.1,'#a38578',8);b.masonry(0);
  b.drum(X,y+h-.16,Z,.602,.6,.21,ink,8);
  b.drum(X,y+h,Z,.59,.59,.073,brass,8);
  lamp(X,y+h+.08,Z,entry?1.01:.89);
 }
 for(const d of [-1,1])guide(post.x+4.94*d,post.s-dir*20.74,true);
 let along=0,next=10,side=1;
 for(let i=1;i<lane.length&&along<65;i++){
  const [x,s,,w, ,deck]=lane[i],prev=lane[i-1],dx=x-prev[0],ds=s-prev[1],step=hypot(dx,ds);
  if(deck||prev[5])break;
  along+=step;
  if(along<next||!step)continue;
  const off=side*(w+.72)/step;
  guide(x+ds*off,s-dx*off,false);
  side=-side;next=along+10;
 }
 for(let j=0;j<3;j++)pivot(0,0,0,q=>{
  q.box(0,-.319,0,.94,.636,.052,paper,'both');
  for(const d of [-1,1]){
   q.tri([-.47,.319,.03*d],[.47,.319,.03*d],[0,-.05,.03*d],'#e59748');
   q.tri([-.47,.319,.04*d],[.47,.319,.04*d],[0,.016,.04*d],light);
   q.drum(0,-.085,.066*d,.072,.073,.154,'#be263e',8);
  }
 },(m,t,k,age)=>{
  const u=(age-j*.24)/3.9;
  m.visible=u>0&&u<1;if(!m.visible)return;
  const lift=ramp(0,.37,u),fly=ramp(.21,.72,u);
  m.position.set(9.73*(1-lift)+sin(u*12+j)*lift,2.79+lift*4.63+.37*sin(u*18)+ramp(.73,1,u)*8,
   mix(z-1.42,0,fly)+dir*42*u**3);
  m.rotation.set(.14*sin(u*32),mix(-1.38,.28,fly),.4*sin(15*u+j));
  m.scale.setScalar(ramp(0,.078,u)*ramp(1,.84,u));
 },K.sky.bright).name='Outgoing letter';
}
// A single roofed belfry and two open procession gates. The red seal
// faces both approaches and the swinging bell clears the discovery point.
function bellPass(K){
 const {b,lit,id,shell,ink,hue,brass,sun,light,metal,beam,lamp,arch,tower,trees,pivot}=K;
 const fox=id===1,paint=fox?'#b42b23':hue,oak='#722e2b';
 const stone=fox?'#945651':'#aa8973';
 function cap(z,y,w,l,peak){
  b.masonry(19);
  b.box(0,y-.57,z,1.66*w,.72,.86*l,oak,'both');
  b.masonry(0);
  for(const d of [-1,1]){
   const p=(u,v)=>[w*u,y+peak*(1-v)**2+1.51*u**4*(.5+.5*v),z+d*l*v];
   for(let i=-5;i<=5;i++){
    const u=i*.161,x=u*w,tip=p(u,.986);
    beam([x,y-.64,z],[x,tip[1]-.11,tip[2]],.264,oak);
    beam([x,y-.92,z+d*l*.31],[x,tip[1]-.26,z+d*l*.83],.166,paint);
   }
   for(let k=0;k<24;k++){
    const x=k/12-1,X=x+1/12;
    for(let i=0;i<5;i++){
     const s=i/5,t=s+.2;
     b.inlay(p(x,s),p(X,s),p(X,t),p(x,t),14,k%6/6,s,(1+k%6)/6,t,fox?'#94dad5':'#cedafa');
     if(k%4===0||k===23)beam(p(k===23?X:x,s),p(k===23?X:x,t),k===23||!k?.173:.082,brass);
    }
    beam(p(x,1),p(X,1),.32,ink);
    beam(p(x,.976),p(X,.976),.132,brass);
    if(d===1)beam(p(x,0),p(X,0),.256,metal);
   }
   const edge=p(d,0);
   b.drum(...edge,.24,.076,.64,brass,10);
   b.stone(edge[0],edge[1]+.58,z,.25,.59,brass,9);
  }
  shell?.block(0,z,w*2,l*2,y-.21,y+peak+.24,'roof');
 }
 function emblem(z,d){
  const point=(x,y,f=0)=>[x,17.94+y,d*(z+f)];
  for(let i=0;i<32;i++){
   const p=(j,r)=>point(r*cos(j*PI/16),r*sin(j*PI/16));
   b.tri(point(0,0),p(i,1.96),p(i+1,1.96),paint);
   beam(p(i,1.96),p(i+1,1.96),.18,brass);
  }
  for(const s of [-1,1]){
   if(fox){
    const ear=point(1.13*s,1.23,.08),jaw=point(1.07*s,-.41,.08),nose=point(0,-1.28,.21);
    b.quad(ear,point(0,.44,.23),nose,jaw,'#fff0ba');
    b.tri(point(.29*s,-.26,.31),point(.8*s,-.11,.25),point(.49*s,-.44,.26),ink);
    b.tri(point(.86*s,.43,.14),point(.96*s,.84,.14),point(.57*s,.37,.2),paint);
   }else if(id===7){
    if(s===1)for(let i=0;i<24;i++){
     const crescent=(j,depth)=>point(.44-1.396*sin(PI*j/24)*depth,1.43*cos(PI*j/24),.125);
     lit.quad(crescent(i,1.27),crescent(i+1,1.27),crescent(i+1,.39),crescent(i,.39),sun);
    }
    lit.tri(point(.84,.15,.13),point(.84,.15+s*.62,.13),point(.45,.15,.13),light);
    lit.tri(point(.84,.15,.13),point(.84,.15+s*.62,.13),point(1.24,.15,.13),light);
   }else for(let i=0;i<4;i++){
    const angle=i*PI/2,p=(r,t)=>point(r*cos(angle+t),r*sin(angle+t),.09);
    lit.tri(p(.12,0),p(1.63,0),p(.63,.72*s),sun);
   }
  }
  if(fox)b.stone(...point(0,-1.04,.29),.164,.24,ink);
 }
 // Flagstones sit on a level apron through all three gates.
 b.masonry(38);
 for(let row=-10;row<=10;row++){
  for(let j=-2;j<=2;j++){
   const pale=(row*row+j+2)%3===0;
   b.box(j*2.11,.74,row*1.91,2.094,.496,1.892,abs(j)===2?stone:pale?'#d7b798':'#c6a68b');
  }
 }
 b.masonry(0);
 shell?.block(0,0,10.55,40.1,.74,1.236,'floor');
 bellOffice(K);
 arch(0,0,-1,7.2,9.1,19.92,6,stone);
 cap(0,20.9,12.2,5.17,3.84);
 for(const d of [-1,1]){
  b.masonry(19);
  b.box(0,16.85,3.15*d,17.22,2.16,.47,oak,'both');
  for(const y of [16.74,19.07])b.box(0,y,3.43*d,17.71,.174,.246,brass);
  b.masonry(0);
  emblem(3.64,d);
  lit.masonry(17);
  for(let i=-5;i<=5;i++)if(abs(i)>1){
   const x=i*1.39;
   lit.box(x,17.36,3.416*d,.91,1.19,.045,'#ffbe66');
   b.box(x,17.35,3.49*d,.079,1.22,.11,ink);
   b.box(x,17.84,3.497*d,.92,.082,.125,ink);
  }
  lit.masonry(0);
  for(const side of [-1,1])lit.ember(side*4.8,18.08,d*3.73,6.8,.77,id,id===7?1:0);
  const x=d*10.46;
  tower(x,0,2.27,16.2,metal);
  for(const side of [-1,1]){
   const z=side*14.6;
   const X=6.58*d;
   b.masonry(38);b.drum(X,-1,z,1.35,1.12,4.15,stone,12);b.masonry(0);
   b.drum(X,3.13,z,.744,.62,9.38,paint,16);
   shell?.column(X,z,1.13,-1,12.52);
   for(const y of [3.09,4,10.11,11.83])b.drum(X,y,z,.827,.812,.23,brass,16);
   beam([X,10.28,z],[X-d*2,12.33,z],.45,paint);
   beam([X,11.26,z],[X,11.26,z+1.99*side],.23,ink);
   beam([X,10.6,z],[X,11.26,z+1.38*side],.18,ink);
   lamp(X,9.49,z+1.81*side,1.16);
   lit.wash(X,9.62,z+1.44*side,-8.14,1.05,id);
   if(d>0){
    b.box(0,12.15,z,17.22,1.06,1.66,paint,'both');
    b.box(0,10.97,z,15.88,.31,.94,oak,'both');
    cap(z,13.12,9.83,2.46,1.73);
    shell?.block(0,z,17.22,1.65,10.97,13.12,'vault');
   }
   // Anchor both ends to the lacquered jambs.
   K.cord([X,10.52,z],[d*7.92,13.9,side*2.85],10,1.7);
   if(side===1&&d===1)continue;
   for(let i=0;i<4;i++){
    const k=side*(4+i*3.08);
    b.masonry(38);b.box(X,-1,k,1.13,3.98,1.14,stone);b.masonry(0);
    lamp(X,2.97,k,.77);
    trees.bush(X+d*(1.38+i*.44),2.22,k,2.62,i%2?'#ae5137':'#56814a');
   }
   K.sakura(x+d*3.54,1.16,side*10.18,8.41,fox);
  }
 }
 pivot(0,16.45,0,q=>{
  const rings=[[0,.23],[-.95,.213],[-1.16,1.18],[-1.6,1.44],[-3.59,1.64],[-4,2.03],[-4.23,2.1],[-4.35,1.96]];
  for(let i=1;i<rings.length;i++){
   const [y,r]=rings[i],[Y,R]=rings[i-1];
   q.drum(0,y,0,r,R,Y-y,i===4?'#446760':brass,28);
  }
  for(const y of [-1.68,-1.96,-3.33,-3.48])q.drum(0,y,0,y< -3?1.66:1.515,y< -3?1.66:1.515,.079,brass,28);
  q.drum(0,-4.93,0,.156,.14,.69,ink,9);
  q.stone(0,-5.36,0,.44,.88,brass,14);
  for(let i=0;i<16;i++)q.stone(1.53*sin(i*PI/8),-2.88,1.53*cos(i*PI/8),.153,.48,brass,8);
 },(m,t,k,age)=>{m.rotation.z=quiet?0:.019*sin(t*1.77)+.29*sin(6*age)*exp(-age*.83)});
 shell?.block(0,0,4.41,4.25,11.04,16.46);
}
// Four open approaches share one inlaid floor. Each storey has its own
// ring of shoji behind a shaded gallery, with a real underside to its tiles.
function lanternPagoda(K){
 const {b,lit,trees,id,j,r,hue,metal,brass,ink,beam,shell}=K;
 const night=id===7,n=j?4:7,lacquer=night?'#64334a':id===2?'#334365':'#953629';
 const tile=night?'#a5b4ff':id===2?'#c0e9ff':'#84c6c7',warm=night?'#ffbc74':'#ffd797';
 const polar=id===2,layer=id===1||id===6?10:14;
 const side=(i,u,y,v)=>[[u,y,v],[v,y,-u],[-u,y,-v],[-v,y,u]][i];
 b.masonry(38);
 b.box(0,-3,0,24,4.64,24,'#96777d');
 b.box(0,1.64,0,24.48,.36,24.48,'#e1ba99');
 b.masonry(0);
 shell?.block(0,0,24.48,24.48,-3,2,'floor');
 // A compass set into the floor is visible through the open gates.
 for(let i=0;i<32;i++){
  const point=(a,h,y=2.025)=>[sin(a*TAU/32)*h,y,cos(a*TAU/32)*h];
  b.tri(point(i,4.9),point(i+1,4.9),[0,2.025,0],metal);
  b.quad(point(i,4.9),point(i+1,4.9),point(i+1,5.1),point(i,5.1),brass);
  const radius=k=>k%2?1.34:k%4?2.91:4.53;
  b.tri([0,2.045,0],point(i,radius(i),2.045),point(i+1,radius(i+1),2.045),i%2?'#ffde88':'#c48144');
 }
 for(let i=0;i<4;i++){
  const rect=(u,y,v,w,h,l,col)=>b.box(...side(i,u,y,v),i%2?l:w,h,i%2?w:l,col);
  for(let k=0;k<4;k++){
   b.masonry(38);rect(0,0,12.53+.56*k,10.3+k*.33,1.85-.204*k,.556,'#d3afa3');b.masonry(0);
  }
  const [x,,z]=side(i,7.64,2,7.64);
  lit.wash(...side(i,8.67,3.62,8.67),9.64,1.23,id,night?1:0);
  b.masonry(38);b.drum(x,2,z,1.41,1.03,1.43,'#ab817d',12);b.masonry(19);
  b.drum(x,3.41,z,.79,.61,9.11,lacquer,16);b.masonry(0);
  shell?.column(x,z,.85,2,12.53);
  for(const y of [3.39,4.07,9.99,10.52,11.36])b.drum(x,y,z,y<5?.91:.79,y<5?.91:.79,.158,brass,12);
  for(const d of [-1,1]){
   beam(side(i,d*7.65,8.8,7.65),side(i,d*4.84,11.57,7.65),.48,lacquer);
   beam(side(i,d*7.65,9.75,7.65),side(i,d*5.79,11.57,7.65),.21,brass);
   const [X,,Z]=side(i,d*8.74,2,10.5);
   b.masonry(38);b.drum(X,2,Z,.84,.62,1.63,'#997470',8);b.masonry(0);
   K.lamp(X,3.62,Z,1.27);
  }
  rect(0,11.27,7.65,16.02,.79,.64,lacquer);
  rect(0,11.17,7.65,16.29,.15,.77,brass);
  if(night&&i===0)K.dial(0,10.74,8.18,1.38,true);
 }
 for(let k=0;k<n;k++){
  const deck=13+k*6,W=12-.95*k,face=.637*W,peak=k===n-1;
  b.masonry(19);b.box(0,deck-1,0,W*1.56,.73,W*1.56,'#804433','both');b.masonry(0);
  shell?.block(0,0,W*1.76,W*1.76,deck-1,deck+.58,'floor');
  if(!peak)shell?.block(0,0,face*2,face*2,deck,deck+5.1);
  for(let i=0;i<4;i++){
   const P=(u,v,d=0)=>side(i,u,deck+v,face+d);
   const bar=(u,y,d,w,h,l,col)=>b.box(...P(u,y,d),i%2?l:w,h,i%2?w:l,col,'both');
   if(!peak){
    b.masonry(19);bar(0,.31,-.141,face*2,4.88,.28,lacquer);b.masonry(0);
    const bays=5,step=2*face/bays;
    // The paper screens cast warm light down through the lacquered
    // balustrade, separate from the cooler lanterns at the roof corners.
    for(const hand of [-1,1]){
     lit.wash(...P(hand*step*1.34,4.53,.84),-5.24,.96,id,night?1:0);
     lit.ember(...P(hand*step*1.34,2.64,.41),step*1.26,.54,id,night?1:0);
    }
    lit.masonry(17);
    for(let l=0;l<bays;l++){
     const u=(l-2)*step,w=step*.41;
     bar(u,1.24,.033,2*w+.13,2.93,.145,ink);
     const top=3.93;
     lit.quad(P(u-w,1.44,.118),P(u+w,1.44,.118),P(u+w,top,.118),P(u-w,top,.118),
      (l+i*3+k)%4===0?'#e88457':warm);
     for(const h of [1.93,3.37])bar(u,h,.157,2*w,.09,.115,lacquer);
     for(const m of [-1,1])bar(u+w*.44*m,1.38,.18,.081,2.58,.13,lacquer);
     for(const m of [0,1])if(!m||l===4)bar(u+(m-.5)*step,.38,.09,.225,4.88,.33,lacquer);
    }
    for(const y of [1.12,4.16,4.47])bar(0,y,.12,face*2+.33,.12,.45,y===4.47?brass:ink);
    // Projecting balcony and rail, with brass caps on the corner posts.
    lit.masonry(0);
    const width=face+.98;
    bar(0,.86,.58,width*2,.2,1.27,ink);
    bar(0,1.84,.98,width*2,.121,.16,brass);
    bar(0,1.32,.98,width*2,.088,.127,lacquer);
    for(let l=0;l<10;l++)bar((l/5-1)*width,1.05,.98,l?.115:.25,l?.8:1.08,.182,lacquer);
    K.gem(...P(width,2.19,.98),.194);
   }
   // The eave curves through shared vertices at every hip, including
   // the thick cedar lining underneath and the gold edge flashing.
   const eave=(u,t,drop=0)=>{
    const d=peak?.045+.955*t:.613+.387*t;
    return side(i,u*W*d,deck+(peak?4.35:1.03)*(1-t)**2+.111+
     (1.01+.12*k)*u**4*t**2-drop,W*d);
   };
   for(let l=0;l<12;l++){
    const u=l/6-1,U=(l+1)/6-1;
    for(let m=0;m<4;m++){
     const v=m/4,V=(m+1)/4;
     b.inlay(eave(u,v),eave(U,v),eave(U,V),eave(u,V),layer,l%4/4,v,(l%4+1)/4,V,tile);
     b.quad(eave(u,v,.281),eave(u,V,.281),eave(U,V,.281),eave(U,v,.281),'#733a36');
     if(l%3===0)beam(eave(u,v),eave(u,V),l?.116:.21,l?metal:brass);
    }
    b.quad(eave(u,1),eave(U,1),eave(U,1,.281),eave(u,1,.281),metal);
    beam(eave(u,1,.044),eave(U,1,.044),.11,brass);
    if(!(l%2))beam(side(i,u*W*.73,deck-.91,W*.73),eave(u,.96,.305),.19,lacquer);
   }
   const [x,y,z]=eave(-1,1);
   beam([x,y-.18,z],[x,y-.72,z],.076,brass);
   K.lamp(x,y-1.94,z,.87);
   b.drum(x,y-2.53,z,.091,.026,.58,lacquer,7);
  }
 }
 const top=13+(n-1)*6;
 b.drum(0,top+3.95,0,1.16,.63,.83,metal,12);
 K.spire(0,top+4.68,0,.79,3.54,brass,true);
 for(const d of [-1,1])for(let k=0;k<6;k++){
  const x=d*(14+5*r()),z=(k-3)*6,h=6+8*r();
  if(polar)trees.firTree(x,1,z,h,true,true);
  else K.sakura(x,1,z,h,k%2);
 }
}
// The postcard route runs below the backbone. Sweep each rib as one
// fluted shell from the meadow up into the shoulder of its own vertebra.
function songBones({b,lit,id,j,trees,r,beam,brass,metal}){
 const frost=id===2||id===9;
 const [X,S]=wonderSurvey[id][j],base=wonderRise(id,j);
 const ivory=frost?'#c7e5ee':'#e4cfac',shell=frost?'#accddd':'#c5aa91';
 const ridge=t=>[.86*sin(t*.56),13.18-.168*t*t+.52*sin(t*.73),t*3.51];
 function carve(path,profile,steps,n,colour,along=false){
  const rows=[];
  b.masonry(83);
  for(let j=0;j<=steps;j++){
   const t=j/steps,[x,y,z]=path(t),[u,v]=profile(t);
   const a=path(max(0,t-.003)),c=path(min(1,t+.003));
   const dx=along?c[2]-a[2]:c[0]-a[0],dy=c[1]-a[1],len=hypot(dx,dy);
   const row=[];
   for(let k=0;k<n;k++){
    const angle=TAU*k/n,w=u*cos(angle)*(1+.066*sin(angle*3+.61*t)),h=v*sin(angle);
    row.push(along?[x+w,y-h*dx/len,z+h*dy/len]:[x+w*dy/len,y-w*dx/len,z+h]);
   }
   rows.push(row);
  }
  b.shell(n,steps);
  for(let j=0;j<steps;j++)for(let k=0;k<n;k++){
   const a=rows[j],c=rows[j+1],l=(k+1)%n;
   b.quad(a[k],c[k],c[l],a[l],colour,.9+.085*cos(k*TAU/n)+.03*sin(j*1.4));
  }
  for(const j of [0,steps]){
   const centre=path(j/steps),end=rows[j];
   for(let k=0;k<n;k++)b.tri(centre,end[(k+(j?1:0))%n],end[(k+(j?0:1))%n],shell);
  }
  b.masonry(0);
 }
 for(let i=-6;i<=6;i++){
  const [x,y,z]=ridge(i),size=1-.009*i*i,spread=(10.98-.146*i*i)*(1+.045*sin(1.62*i));
  // A rounded waist and flared end plates interlock on the same curve.
  carve(t=>ridge(i+t-0.5),t=>{
   const s=size*(.88+.36*cos(TAU*t)-.48*pow(cos(PI*t),16));
   return [s*1.14,s*.97];
  },10,10,ivory,true);
  carve(t=>[x+.16*t,y+size*(2.52*t-.18),z+size*(.14*t+.93*t*t)],
   t=>[size*(.07+.56*(1-t)**2),size*(.14+.71*(1-t)**1.5)],6,8,ivory);
  for(const d of [-1,1]){
   const swing=.91+.086*sin(.91*i+d);
   const arch=t=>{
    const a=PI*t*.5;
    return [x+d*(.24+spread*cos(a)*(.77+.27*sin(PI*t)+.049*d*sin(i))),
     -1.4+(y+1.42)*sin(a),z+swing*sin(PI*t)-1.83*(1-t)**2];
   };
   carve(arch,t=>{
    const joint=ramp(.78,.96,t),w=size*(.34+.17*sin(PI*t)+.38*joint);
    return [w,w*(1.44-.53*t)];
   },16,8,ivory);
   if((i+d*2)%3!==0)trees.ivy(...arch(.55+r()*.28),1.36,2+r()*2.7);
   if(!frost&&!(i%2)){
    const [u,,w]=arch(.14),ground=localGround(id,X+u,S-w)-base;
    trees.bush(u,ground,w,1.14,'#799461');
    trees.flowers(u-d*.43,ground+.16,w+.45,.84);
   }
  }
  if(!(i%2)){
   // Small chimes of pearl and enamel hang in the lee of the spine.
   const h=y-1.98-.24*cos(i);
   beam([x,y,z],[x,h+.32,z],.045,brass);
   b.drum(x,h+.29,z,.35,.08,.22,metal,10);
   b.brass(x,h+.23,z,.36,.36,.068,brass,10);
   lit.glass(x,h-.32,z,.081,.31,.45,frost?'#b9ecff':'#ffdd95',12,0,0.78);
   lit.glass(x,h+.13,z,.31,.24,.13,'#fff1c0',12,0.78,1);
   b.brass(x,h-.4,z,.05,.125,.12,brass,8);
   lit.ember(x,h,z,4.38,.86,id,frost?1:0);
  }
 }
}
// Two banks of a wind organ share a soundboard on either side of the
// meadow. All dimensions are local, including the enlarged Frostbell site.
function windOrgan({id,j,b,lit,trees,shell,pivot,brass,ink,r}){
 const [X,S]=wonderSurvey[id][j],base=wonderRise(id,j),scale=j?1:1.55;
 const frost=id===2||id===9;
 // Heights run from the centre of the rank out to both ends. A zero
 // bend is a straight reed, the other entries turn into trumpet bells.
 const [lacquer,reed,gilt,glass,heights,bends]={
  1:['#942f29','#d59049','#ffd37b','#ffa44d',[26,22,18,14,11.6],[0,0,1.22,0,0]],
  2:['#26537e','#a0d3de','#fff1c9','#9af7ff',[33,25,19,24,13],[0,0,0,0,1.31]],
  3:['#155865','#76ad64','#ffca56','#ffb196',[19,23,15,12,17],[0,0,1.04,0,1.38]],
  5:['#50316d','#ba748d','#ffce9a','#dfa4ff',[19,22,25,18,12],[1.18,0,1.57,0,0]],
  6:['#0d5a59','#e18a32','#ffcf5b','#ffb335',[29.6,24.3,18.7,15.1,11.45],[1.39,0,1.67,0,1.67]],
  9:['#263b75','#659ab8','#ffe194','#97eaff',[27,21,16,21,26],[1.04,0,0,0,1.23]]
 }[id];
 const dark='#301c34',oak=frost?'#383661':'#773730',step=.26,R=15.5;
 const ground=(x,z)=>(localGround(id,X+x*scale,S-z*scale)-base)/scale;
 const keys=[],panel=shell?.panels();
 // Sweep the bells around a bend, then turn the rim back down into
 // the bore. The lip and the shaded inner petals share the same edge.
 function horn(x,h,z,nx,nz,bend,size){
  const n=24,curve=3.68*size;
  function row(t,radius){
   const a=bend*t,c=cos(a),s=sin(a),f=ramp(.6,1,t);
   const along=curve*(1-c),up=curve*s;
   return Array.from({length:n},(_,k)=>{
    const u=TAU*k/n,lobe=cos(8*u),w=radius*size*(1+.062*f*lobe);
    const nose=.22*f*lobe,reach=along+w*c*cos(u)+s*nose,side=w*sin(u);
    return [x+nx*reach-nz*side,h+up-w*s*cos(u)+c*nose,z+nz*reach+nx*side];
   });
  }
  const profile=[[0,.96,lacquer],[.24,.88,lacquer],[.4,.89,reed],[.58,1.01,reed],
   [.73,1.28,brass],[.86,1.79,reed],[.967,2.55,gilt],[1,2.63,gilt],
   [1.027,2.51,gilt],[.97,2.35,brass],[.87,1.62,reed],[.74,1.11,'#a84e28'],
   [.58,.82,'#682433'],[.37,.69,dark],[.16,.64]];
  const rings=profile.map(([t,w])=>row(t,w));
  b.masonry(89);
  for(let i=0;i<rings.length-1;i++){
   if(i===0||i===6||i===9)b.shell(n,i===0?6:i===6?3:5);
   const A=rings[i],B=rings[i+1];
   for(let k=0;k<n;k++){
    const l=(k+1)%n;
    if(i>=9)b.inlay(A[k],B[k],B[l],A[l],73,(i-9)/5,k/n,(i-8)/5,(k+1)/n,profile[i][2]);
    else b.quad(A[k],B[k],B[l],A[l],profile[i][2],k%3===1?.84:1);
   }
  }
  // Gild the folds. Each stripe lies just proud of the two neighbouring
  // petals, with no hidden back faces inside the horn.
  for(let k=0;k<n;k+=3){
   const seam=(i,d)=>rings[i][k].map((x,v)=>mix(x,rings[i][(k+n+d)%n][v],-.055));
   for(let i=2;i<7;i++)b.quad(seam(i,1),seam(i+1,1),seam(i+1,-1),seam(i,-1),gilt);
  }
  b.masonry(0);
  const end=rings.at(-1);
  for(let k=0;k<n;k++)b.tri([x,h,z],end[k],end[(k+1)%n],dark);
  const reach=curve*(1-cos(bend)),y=h+curve*sin(bend);
  lit.ember(x+nx*reach,y,z+nz*reach,6.8*size,.78,id,frost?1:0);
  shell?.column(x+nx*reach,z+nz*reach,size*2.35,y-2.43*size,y+2.43*size);
 }
 // Cast the mouth in two mirrored halves. The only open edge is the
 // flange buried inside the shaft. Even the pane shares its edges with
 // the walls of the throat, with no backing plate behind the lip.
 function mouth(port,y){
  const outline=[[0,1.84],[.24,1.63],[.49,1.5],[.62,1.22],[.62,.94],
   [.62,.15],[.39,-.07],[0,-.315]];
  for(const d of [-1,1]){
   const p=(u,h,v)=>port(d*u,y+h,v);
   const tri=(a,c,e,col)=>d>0?b.tri(a,c,e,col):b.tri(a,e,c,col);
   const quad=(a,c,e,f,col,q=b)=>d>0?q.quad(a,c,e,f,col):q.quad(a,f,e,c,col);
   const rim=(s,v)=>outline.map(([u,h])=>p(s*u,.7+s*(h-.7),v));
   const band=(A,B,col)=>{
    for(let i=0;i<A.length-1;i++)quad(A[i],B[i],B[i+1],A[i+1],col);
   };
   const root=outline.map(([u,h])=>p(u,h,sqrt(1-u*u)-.06));
   const skirt=rim(1,1.075),edge=rim(.91,1.18),seat=rim(.81,1.12);
   b.masonry(90);
   band(root,skirt,'#824429');
   b.masonry(89);
   band(skirt,edge,gilt);
   band(edge,seat,brass);

   // A four-point star chased into the enamel above the wind slot.
   const crest=seat.slice(0,5).concat([p(0,.99,1.12)]);
   const star=[[0,1.51],[.066,1.30],[.124,1.265],[.30,1.215],[.074,1.16],
    [0,1.035]].map(([u,h])=>p(u,h,1.12));
   b.masonry(90);
   band(crest,star,lacquer);
   b.masonry(89);
   const boss=p(0,1.224,1.204);
   for(let k=0;k<5;k++)tri(star[k],boss,star[k+1],k<3?gilt:brass);

   // Fold the hood out to a sharp gilded lip, then back into the
   // shadow above the reed. The sill slopes back to the lower point.
   const top=p(0,.765,1.36),wing=p(.445,.7,1.3);
   const lip=p(0,.695,1.37),tip=p(.445,.63,1.31);
   const back=p(0,.63,1.05),corner=p(.39,.565,1.05);
   const pane=p(0,.48,1.05),end=p(.39,.415,1.05);
   const foot=p(0,.265,1.05),toe=p(.39,.265,1.05);
   const sill=p(0,.205,1.25),heel=p(.445,.205,1.2);
   quad(crest[5],top,wing,seat[4],brass);
   quad(top,lip,tip,wing,gilt);
   quad(lip,back,corner,tip,dark);
   quad(back,pane,end,corner,ink);
   lit.masonry(17);
   quad(pane,foot,toe,end,glass,lit);
   lit.masonry(0);
   quad(foot,sill,heel,toe,gilt);
   tri(tip,corner,end,dark);
   quad(tip,end,toe,heel,dark);
   tri(seat[4],wing,tip,gilt);
   quad(seat[4],tip,heel,seat[5],brass);
   tri(seat[5],heel,seat[6],brass);
   b.masonry(90);
   quad(sill,seat[7],seat[6],heel,lacquer);
   b.masonry(0);
  }
 }
 for(const side of [-1,1]){
  const at=(a,y,radius)=>[side*radius*cos(a),y,side*radius*sin(a)];
  // A continuous, curved wind chest. The coping follows the same arc
  // as the keys, with a stone skirt sunk into the local hillside.
  const edge=step*4.5,deck=4.68;
  const section=[[13.38,-4,38,'#a5766a'],[13.38,deck-1.41,19,oak],
   [13.13,deck-1.25,19,oak],[13.13,deck-.69,89,gilt],[11.68,deck-.22,19,oak],
   [11.68,deck,19,oak],[17.72,deck,89,gilt],[17.72,deck-.25,19,oak],
   [17.44,deck-.4,19,oak],[17.44,deck-1.36,38,'#a5766a'],[17.44,-4]];
  for(let i=0;i<36;i++){
   const a=edge*(i/18-1),c=a+edge/18;
   for(let k=0;k<section.length-1;k++){
    const [u,y,kind,col]=section[k],[v,Y]=section[k+1];
    b.masonry(kind);
    b.quad(at(a,y,u),at(c,y,u),at(c,Y,v),at(a,Y,v),col);
   }
   if(i%2===0){
    panel?.(at(a,-4,R),at(a+step/2,-4,R),deck,4.26);
    panel?.(at(a,deck-.44,12.53),at(a+step/2,deck-.44,12.53),5.18,1.7);
   }
   if(i%4===1){
    const [x,,z]=at(a,deck,17.64);
    if(!frost)trees.ivy(x,deck+.16,z,1.32,1.1+r()*1.9);
    const [u,,v]=at(a,0,18.17+r());
    if(!onRoad(id,X+scale*u,S-scale*v)){
     const y=ground(u,v);
     trees.bush(u,y-.1,v,1.28+r(),frost?'#6696ae':'#458049');
     if(!frost)trees.flowers(u,y+.5,v,1.43);
    }
   }
  }
  for(const a of [-edge,edge]){
   const d=Math.sign(a),centre=at(a,deck-1.5,R);
   for(let i=0;i<section.length-1;i++){
    const [u,y]=section[i],[v,Y]=section[i+1];
    const stone=i===0||i===section.length-2;
    b.masonry(stone?38:19);
    b.tri(centre,at(a,y,u),at(a,Y,v),stone?'#a5766a':oak);
   }
   b.tri(centre,at(a,-4,13.38),at(a,-4,17.44),'#a5766a');
   b.masonry(89);
   for(const y of [deck-.16,deck-1.44])
    timber(b,at(a,y,y<4?13.22:11.72),at(a,y,17.54),.19,gilt,.116);
   b.masonry(0);
   const [x,,z]=at(a+.033*d,deck,16.57);
   if(!frost)trees.ivy(x,deck+.06,z,1.69,2.96,atan2(-side*d*sin(a),side*d*cos(a)));
   const [u,,v]=at(a+.096*d,0,14.69);
   if(!onRoad(id,X+scale*u,S-scale*v)){
    const y=ground(u,v);
    trees.bush(u,y-.13,v,1.9,frost?'#78aaaf':'#31735a');
    if(!frost)trees.flowers(u,y+.59,v,1.49);
   }
  }
  for(let i=-4;i<=4;i++){
   const a=i*step,m=abs(i),[x,,z]=at(a,0,R);
   const h=heights[m]+.32*sin(i+id),bend=bends[m];
   const size=m===0?1.18:m===2?.95:.81,w=bend?.96*size:.88;
   shell?.column(x,z,1.13*w,deck,h+(bend?1.55:2.3));
   b.brass(x,deck,z,1.54*w,1.27*w,.49,brass,16);
   b.ceramic(x,deck+.49,z,1.25*w,1.14*w,1.32,lacquer,16);
   b.brass(x,deck+1.81,z,1.26*w,w,.34,gilt,16);
   const low=deck+2.15;
   // Wrap the four etched panels in the pipe's own coordinates.
   const shaft=(k,y)=>[x+w*cos(k*PI/8),y,z+w*sin(k*PI/8)];
   const top=h-1.68;
   b.shell(16,1);
   for(let k=0;k<16;k++)
    b.inlay(shaft(k,low),shaft(k,top),shaft(k+1,top),shaft(k+1,low),72,
     0,k/16,1,(k+1)/16,m%2?lacquer:reed);
   b.ceramic(x,h-1.68,z,w*1.066,w*1.062,1.36,lacquer,16);
   b.brass(x,h-.32,z,1.12*w,1.08*w,.32,gilt,16);
   if(bend){
    const aim=m===4?-.27:m===2?.32:id===5?-1:.86;
    const nx=side*aim,nz=side*(i<0?-1:1)*sqrt(1-aim*aim);
    horn(x,h,z,nx,nz,bend,size);
   }else{
    // The smaller stops end in a slant cut, open at the top.
    const lip=(k,v,y)=>[x+v*cos(k),h+y+(y?.66*side*cos(k):0),z+v*sin(k)];
    b.masonry(89);
    for(let k=0;k<16;k++){
     const u=k*PI/8,v=u+PI/8;
     b.quad(lip(u,w,0),lip(u,w,2.12),lip(v,w,2.12),lip(v,w,0),lacquer);
     b.quad(lip(u,w,2.12),lip(u,w,2.27),lip(v,w,2.27),lip(v,w,2.12),gilt);
     b.quad(lip(u,w,2.27),lip(u,w-.14,2.27),lip(v,w-.14,2.27),lip(v,w,2.27),gilt);
     b.quad(lip(u,w-.14,2.27),lip(u,w-.14,0),lip(v,w-.14,0),lip(v,w-.14,2.27),dark);
    }
    b.masonry(0);
   }
   const port=(u,y,v)=>[x+w*side*(-v*cos(a)-u*sin(a)),y,z+w*side*(-v*sin(a)+u*cos(a))];
   const y=low+.39+(h-low-4)*.23;
   mouth(port,y);
   if(m%2===0){
    // Seat the glow inside the recess so it doesn't flare on the rim.
    lit.ember(...port(0,y+.36,1.11),3.16,.69,id,frost?1:0);
    lit.wash(...port(0,y+.83,1.07),h-y,.8,id,frost?1:0);
   }
   if(i<4){
    // A brass yoke between neighbouring pipes carries a drop of glass.
    const height=min(h,heights[abs(i+1)])-3.36,mid=a+step*.5;
    const arch=t=>at(mid+step*.5*t,height+1.17*(1-t*t),R);
    b.masonry(89);
    for(let u=-3;u<3;u++)timber(b,arch(u/4),arch((u+1)/4),.19,brass,.2,false);
    const [X,Y,Z]=arch(0);
    b.brass(X,Y-.73,Z,.087,.055,.75,gilt,6);
    b.brass(X,Y-.89,Z,.38,.11,.21,gilt,8);
    lit.glass(X,Y-1.5,Z,.22,.33,.63,glass,8);
    b.brass(X,Y-1.86,Z,.032,.23,.38,brass,8);
    b.masonry(0);
   }
  }
  // Four octaves with the short keys grouped in twos and threes.
  const angle=i=>edge*(i/14-1);
  for(let i=0;i<28;i++){
   keys.push([at,angle(i+.035),angle(i+.965)]);
   if(i%7===2||i%7===6)continue;
   const l=angle(i+.78),u=angle(i+1.22);
   b.masonry(19);
   b.quad(at(l,4.68,12.74),at(u,4.68,12.74),at(u,5.23,12.74),at(l,5.23,12.74),dark);
   b.quad(at(l,5.23,12.74),at(u,5.23,12.74),at(u,5.23,14.13),at(l,5.23,14.13),ink);
   for(const a of [l,u])b.quad(at(a,4.78,12.74),at(a,5.23,12.74),at(a,5.23,14.13),at(a,4.78,14.13),dark);
   b.masonry(0);
  }
 }
 // One moving batch for both keyboards. A collected postcard sweeps
 // the keys in succession. No buffer updates while the organ is at rest.
 let playing=false,fronts;
 pivot(0,0,0,q=>{
  q.masonry(90);
  for(const [p,l,u] of keys){
   q.quad(p(l,4.65,11.85),p(u,4.65,11.85),p(u,5.05,11.85),p(l,5.05,11.85),'#e6b982');
   q.quad(p(l,5.05,11.85),p(u,5.05,11.85),p(u,5.05,14.13),p(l,5.05,14.13),'#fff2c7');
   for(const a of [l,u])q.quad(p(a,4.65,11.85),p(a,5.05,11.85),p(a,5.05,14.13),p(a,4.65,14.13),'#966749');
  }
 },(mesh,t,k)=>{
  // The postcard envelope ends at sin(PI), just above zero.
  if(k<.0001)k=0;
  if(!playing&&!k)return;
  const p=mesh.geometry.attributes.position;
  if(!fronts){
   const count=p.count/keys.length;
   fronts=keys.map((_,i)=>{
    const row=[];
    for(let v=i*count;v<(i+1)*count;v++)
     if(hypot(p.getX(v),p.getZ(v))<13)row.push([v,p.getY(v)]);
    return row;
   });
  }
  for(let i=0;i<fronts.length;i++){
   const down=k*.19*max(0,sin(9*t-i*.87));
   for(const [v,y] of fronts[i])p.setY(v,y-down);
  }
  p.needsUpdate=true;playing=!!k;
 }).name='Organ keys';
}
// A surveyor's wind rose beneath four independent meridians. Each
// globe stays within its own spherical shell, even at the lowest turn.
function waywardCompass(K){
 const {b,lit,metal,hue,brass,stone,ash,sun,chalk,pivot}=K;
 const blue='#203959',copper='#995433',ivory='#ead5ad';
 for(let k=0;k<4;k++){
  const R=7.2+1.62*k;
  pivot(0,16,0,q=>{
   q.expose(K.site,-16);
   const p=(i,r,z)=>[r*cos(i*TAU/96),r*sin(i*TAU/96),z];
   // Folded brass edges around an inset strip of lacquer. The rotating
   // finish samples the wheel's XY coordinates, including the graduations.
   const w=k%2?.18:.126,d=.09;
   const profile=[[-w,-d,sun],[-w*.68,-d,metal],[w*.68,-d,sun],[w,-d,brass],[w,d,sun],[w*.68,d,metal],
    [-w*.68,d,sun],[-w,d,copper]];
   q.masonry(84);
   for(let i=0;i<96;i++){
    for(let j=0;j<profile.length;j++){
     const [a,u,col]=profile[j],[c,v]=profile[(j+1)%profile.length];
     q.quad(p(i,R+a,u),p(i+1,R+a,u),p(i+1,R+c,v),p(i,R+c,v),
      col===metal?(i%4===0?ivory:k%2?blue:hue):col);
    }
    if(i%8===0&&i){
     const tip=p(i,R-.5,0),l=p(i-.36,R-w,0),r=p(i+.36,R-w,0);
     for(const side of [-1,1]){
      const crest=p(i,R-w,side*d);
      q.tri(l,tip,crest,sun);q.tri(crest,tip,r,copper);
     }
    }
   }
   porcelainGlobe(q,R,[.72,.65,.82,.68][k],[hue,'#ffca75','#76d7eb',chalk][k],24,k===3?55:56);
  },(m,t,z)=>m.rotation.set(.71*k+.24*sin(.43*t),t*(.16+.05*k)+k+z,t*.24+k*.91)).name='Compass meridian';
 }
 // The stepped drum and dial share their outer seam. Give the inlaid
 // needles a shallow spine that catches the light at a grazing angle.
 b.masonry(38);
 harbourTurn(b,0,0,[[-1,9.7,ash],[1.67,9.7,stone],[1.91,9.19,ivory],
  [1.91,8.84,ash],[2.32,8.84,stone],[2.44,8.58]],48);
 b.masonry(89);
 harbourTurn(b,0,0,[[2.44,8.58,copper],[2.53,8.61,brass],[2.65,8.42,sun],
  [2.65,8.22,copper],[2.56,8.12]],48);
 const dial=(i,r,y=2.56)=>[r*sin(i*TAU/48),y,-r*cos(i*TAU/48)];
 for(let i=0;i<48;i++){
  b.masonry(90);
  b.tri([0,2.56,0],dial(i+1,8.12),dial(i,8.12),blue);
  b.masonry(89);
  const h=i%3===0?7.29:7.6;
  b.quad(dial(i-.09,h,2.59),dial(i+.09,h,2.59),dial(i+.09,8,2.59),dial(i-.09,8,2.59),brass);
  b.quad(dial(i,6.94,2.59),dial(i+1,6.94,2.59),dial(i+1,7.02,2.59),dial(i,7.02,2.59),sun);
  if(i%6===0){
   const point=dial(i,i%12===0?6.8:4.89,2.59),hub=[0,2.86,0];
   b.tri(hub,dial(i+3,2,2.59),point,i===0?'#e24532':i%12===0?chalk:metal);
   b.tri(hub,point,dial(i-3,2,2.59),i===0?'#962d31':i%12===0?brass:'#3c8192');
  }
 }
 b.masonry(0);
 // The centre jewel casts a quiet pool of light across the dial at night.
 b.brass(0,2.54,0,.57,.46,.38,copper,16);
 lit.glass(0,2.92,0,.43,.29,.24,'#ffe7a4',12);
 lit.ember(0,3.36,0,10.4,1.27,K.id);
 for(let i=0;i<12;i++){
  const a=i*TAU/12,x=16.9*sin(a),z=16.9*cos(a),h=i%3===0?7.3:4.48;
  b.masonry(38);
  harbourTurn(b,x,z,[[-2,1.25,ash],[1.91,1.25,stone],[2.17,1.05,ivory],[2.33,.89]],12);
  b.masonry(89);
  harbourTurn(b,x,z,[[2.33,.89,copper],[2.45,.92,brass],[2.57,.69]],12);
  b.masonry(90);
  harbourTurn(b,x,z,[[2.57,.69,metal],[h-.33,.48,blue],[h-.2,.59]],12);
  // Four tapered gilt leaves pick out the cardinal faces.
  b.masonry(89);
  for(let j=0;j<4;j++){
   const u=cos(j*PI/2),v=sin(j*PI/2);
   const at=(t,w)=>[x+u*mix(.71,.5,t)-v*w,mix(2.57,h-.33,t),z+v*mix(.71,.5,t)+u*w];
   b.quad(at(.04,0),at(.73,-.087),at(.96,0),at(.73,.087),brass);
  }
  b.masonry(0);
  b.brass(x,h-.2,z,.61,.78,.2,brass,12);
  courtLamp(b,lit,x,h,z,i%3===0?2.76:2.19,copper);
  lit.ember(x,h+.74,z,5.1,.78,K.id);
 }
}

function buildWonder(K,style){
 const {b,lit,trees,id,j,r,ink,brass,sun,light,pine,blue,scarlet,chalk,stone,ash,hue,metal,beam,gem,lamp,bush,sakura,pivot,spire,tower,arch,dial,cord}=K;
 function windmill(x,z,h,a){
  // The poster mills use the village millwright's carpentry at valley
  // scale. Both the glow and the timber follow the same foundation.
  const size=2.04,base=1.06,H=(h-base)/size;
  const move=b.plot(),moveLight=lit.plot(),blueHour=id===7;
  const [east,north]=wonderSurvey[id][j],scale=!j&&id?1.55:1;
  const R=min(12,h-3.64),hub=h-.48*size,shaft=3.19*size;
  const {yaw}=millBearing(id,east+x*scale,north-z*scale,wonderRise(id,j)+hub*scale,shaft*scale,R*scale,0);
  const c=cos(yaw),n=sin(yaw);
  const place=(p,i)=>{
   const u=p[i]*size,v=p[i+2]*size;
   p[i]=x+c*u+n*v;p[i+1]=p[i+1]*size+base;p[i+2]=z+c*v-n*u;
  };
  windHouse(b,H,!blueHour&&x<0,{lit,oak:blueHour?'#573442':'#773d34',trim:x>0?hue:metal,
   lime:blueHour?'#ddd9ec':'#ffe0ba'});
  move(place);moveLight(place);
  for(let i=0;i<4;i++){
   const a=(i+.5)*PI/2-yaw,dx=cos(a),dz=sin(a),ledge=base+.52*(h-base);
   lit.wash(x+dx*5.46,ledge-.21,z+dz*5.46,base-ledge,.98,id,blueHour?1:0);
   lit.ember(x+dx*5.38,ledge+2.44,z+dz*5.38,6.03,.93,id,blueHour?1:0);
  }
  b.masonry(38);b.drum(x,-3,z,6.03,5.73,4.16,stone,20);b.masonry(0);
  K.shell?.column(x,z,5.07,-3,base+(h-base)*.52);
  K.shell?.column(x,z,3.72,base+(h-base)*.52,h+1.57);
  const wheel=pivot(x+n*shaft,hub,z+c*shaft,q=>windSails(q,R,x>0?hue:metal),
   (m,t,k)=>m.rotation.z=a+t*(.56+1.31/R)+k*1.41);
  wheel.rotation.y=yaw;wheel.name='Valley sails';
 }
 if(style==='castle'){sunCourt(K);return}
 if(style==='temple'){
  lanternPagoda(K);
 }else if(style==='mill'){
  for(const d of [-1,1]){
   windmill(15*d,7*d,17+4*d,r()*TAU);
   const [east,north]=wonderSurvey[id][j],size=!j&&id?1.55:1;
   for(let i=0;i<180;i++){
    const x=(4+13*r())*d,y=1.46,z=r()*33-16.5,h=2+r();
    if(hypot(x-15*d,z-7*d)<7.4||(!j&&hypot(x,z+18)<7.4))continue;
    if(onRoad(id,east+x*size,north-z*size))continue;
    trees.spray(x,y,z,2.87,h,i%4?'#b6ac34':'#59a339',i%4?5:4);
   }
  }
  if(!j)windmill(0,-18,16,1);
 }else if(style==='wheel'){
  arch(0,0,-3,8,9,18,6,'#c59172');
  // The headrace includes a service walk between the towers.
  const oak='#733b2b',rim='#3e3040',maple='#c17b4a';
  b.masonry(38);
  for(const side of [-1,1]){
   b.box(side*12.34,16.95,-.58,5.21,1.53,5.91,'#b78267','both');
   b.box(side*12.42,18.43,-.58,5.43,.346,6.12,ash);
   K.shell?.block(side*12.34,-.58,5.21,5.91,16.95,18.78,'floor');
  }
  b.masonry(0);
  for(const side of [-1,1]){
   const z=side*2.59-.3;
   b.box(0,19.85,z,30,.18,.23,oak);
   for(let i=-10;i<=10;i++){
    const x=i*1.44;
    b.box(x,18.74,z,.19,1.15,.2,metal);
    if(i%5===0)lamp(x,20,z,.667);
    else b.box(x,19.68,z,.268,.147,.273,brass);
   }
  }
  dial(0,17.96,3.29,1.17);
  for(const d of [-1,1]){
   const x=d*18;
   tower(x,-4,4.4,22,metal,-4,true);
   // Recessed bearings at the mill and a braced, river-side trestle.
   // Both support a single axle through the rotating drum.
   b.masonry(19);
   beam([x,9,-1.5],[x,9,8.87],.85,rim);
   for(const side of [-1,1]){
    const X=x+side*3.53;
    b.masonry(38);b.drum(X,-3,8.31,.83,.64,4.71,stone,10);
    b.masonry(19);
    beam([X,1.52,8.31],[x,9,8.31],.62,oak);
   }
   beam([x-2.61,5.8,8.31],[x+2.61,5.8,8.31],.45,maple);
   b.masonry(0);
   for(const z of [.52,8.31]){
    b.box(x,8.11,z,1.94,1.76,.88,metal,'both');
    b.box(x,9.73,z,2.31,.32,1.06,brass);
    for(const s of [-1,1])b.stone(x+.67*s,8.4,z+.44,.136,.284,brass,8);
   }
   pivot(x,9,5.59,q=>{
    const p=(i,R,z)=>[R*cos(i*PI/16),R*sin(i*PI/16),z];
    for(const side of [-1,1]){
     const z=side*1.34;
     for(let k=0;k<32;k++){
      const strip=(r,t,width,col)=>timber(q,p(k,r,t),p(k+1,r,t),width,col,width,false);
      q.masonry(19);strip(8.19,z,.534,oak);strip(7.43,z,.32,maple);
      if(k%4===0){
       timber(q,p(k,.36,z),p(k,8.23,z),.484,oak);
       for(const v of [-1,1])timber(q,p(k,4.46,z),p(k+v*1.98,7.52,z),.24,maple);
      }
      q.masonry(0);
      strip(8.19,z+side*.28,.094,brass);
      if(k%2===0){
       timber(q,p(k,7.3,z),p(k,9.24,z),.22,metal);
       q.stone(...p(k,8.06,z+.28*side),.173,.31,brass,8);
      }
     }
    }
    for(let k=0;k<32;k+=2){
     // Concave buckets span the two fellies, with a brass leading edge.
     for(let j=0;j<3;j++){
      const at=(l,z)=>p(k+.094*l*l,7.86+l*.54,z);
      q.masonry(19);
      q.quad(at(j,-1.64),at(j+1,-1.64),at(j+1,1.64),at(j,1.64),j===2?metal:maple);
      q.masonry(0);
      timber(q,at(j+1,-1.68),at(j+1,1.68),j===2?.15:.097,j===2?brass:rim);
     }
    }
    axleRose(q,1.47,1.59,hue,[-1,1]);
   },(m,t,k)=>m.rotation.z=d*(.28*t+1.2*k));
   for(let k=0;k<15;k++)trees.ivy(d*(9.7+k*.57),17.21,2.79,1.48,2+r()*4);
  }
  if(!j)for(let i=0;i<4;i++)arch(0,-10-i*7,-3,8,9,18,1.51);
 }else if(style==='orbit'){
  waywardCompass(K);
 }else if(style==='gate'){
  bellPass(K);
 }else if(style==='lotus'){
  waterGarden(K);
 }else if(style==='ribs'){
  songBones(K);
 }else if(style==='pipes'){
  windOrgan(K);
 }else if(style==='ship'){
  K.ferry=skyGalleon(K,0,21,0,1.31,true);
  for(const d of [-1,1]){
   tower(16*d,0,2.36,18,metal);
  }
 }else if(style==='balloon'){
  for(let i=0;i<8;i++){
   const x=(i%2?-1:1)*(9+r()*13),z=-18+5*i,y=9+17*r();
   const m=pivot(x,y-1,z,q=>letterBalloon(q,[hue,scarlet,metal,brass][i%4]),
    (m,t,k)=>m.position.y=y-1+2*sin(.67*t+i)+5*k);
   m.scale.set(2.19,1.98,2.19);
   if(i%2)lamp(x*.5,2.45,z,1.12);
  }
  cord([-11,20,0],[11,20,0],17,2.36);
 }else if(style==='jelly'){
  for(let j=0;j<7;j++){
   const s=j?.27+.22*r():1;
   const m=pivot(j?16*sin(j*1.05):0,j?6+r()*26:25,j?16*cos(j*1.05):0,q=>{
    for(let k=0;k<9;k++)q.drum(0,k*1.13,0,12*cos(k*.17),12*cos((k+1)*.17),1.15,k%4?['#b587ff','#ff9ace','#8d62df'][j%3]:light,32);
    for(let i=0;i<22;i++){
     const a=i*TAU/22;
     for(let k=0;k<8;k++){
      const at=t=>[10*sin(a)+1.28*sin(t+a),-t*(1.57+.55*sin(a*3)),10*cos(a)+1.38*cos(t+.57*a)];
      timber(q,at(k),at(k+1),.32,k%2?'#8bd4f9':'#ebafff');
     }
    }
    for(const d of [-1,1]){q.stone(d*3.7,1.91,10.98,1,2.86,ink);q.stone(d*3.7,3.4,11.8,.34,.65,light)}
   },(m,t,k)=>{m.rotation.y=.28*sin(t*.45+j);m.scale.y=s*(1+.056*sin(t*1.8+j));m.rotation.z=.13*k});
   m.scale.setScalar(s);
  }
 }else if(style==='dragon')cloudDragon(K);
}

// The cloud dragon curls around the pilot. Distribute the wave along the
// spine and orient each scale along its direction of travel.
function cloudDragon(K){
 const {pivot,brass,ink,chalk,sun}=K,teal='#209ea7';
 const spine=(t,n)=>[n*(.76*sin(.22*n-.44*t)+.23),29+1.62*sin(.93*t-n*.21)+.32*n+3*sin(n*.24),4-n*1.69];
 for(let i=0;i<26;i++){
  const r=4.31-.142*i;
  pivot(0,0,0,q=>{
   if(i){
    q.stone(0,-r*.71,0,r,r*1.72,i%3?teal:'#3ec8bb',13);
    q.stone(0,-r*.83,0,r*.82,r*.65,chalk,12);
    q.drum(0,.78*r,0,r*.42,0,r*.94,i%2?brass:'#ef7c56',7,0,-r*.95);
    for(const d of [-1,1])q.stone(d*r*.81,0,-.29,r*.34,r*.65,'#7ad6cc');
    return;
   }
   q.stone(0,-3.38,0,5.51,8.83,teal,24);
   q.stone(0,-3.31,3.11,4.13,4.48,chalk,20);
   q.stone(0,-1.68,3.77,3.64,2.42,'#84dfc7',20);
   for(const d of [-1,1]){
    q.stone(d*2.89,.39,4.49,.98,2.51,ink,12);
    q.stone(d*2.76,1.66,5.37,.34,.71,chalk,9);
    q.stone(d*4.02,-.29,3.61,.69,.79,'#f59799',10);
    q.stone(d*1.33,-.49,7.14,.35,.44,ink);
    q.drum(d*3.06,3.9,-.28,1.19,.23,4.66,brass,10,d*1.9,-1.6);
    q.drum(d*4.07,6.43,-1.19,.49,.06,2.44,brass,8,-1.34*d,-.24);
    q.drum(d*4,2.13,0,1.36,.05,2.11,chalk,9,d*4,-2);
    for(let k=0;k<16;k++){
     const p=t=>[d*(2.25+t*.94),-.41-2.47*sin(t*.36),6.57-.052*t*t];
     timber(q,p(k),p(k+1),.26,sun);
    }
   }
   q.stone(0,-2.16,7.18,.52,.56,ink);
   q.stone(0,2.83,4.05,.794,1.67,brass);
  },(m,t,k)=>{
   const a=spine(t,i),n=spine(t,i+.15);
   m.position.set(...a);m.rotation.set(-.11*k,i?atan2(a[0]-n[0],a[2]-n[2]):.29*sin(t*.56),.08*sin(i*.34-t*.82));
  });
 }
}
