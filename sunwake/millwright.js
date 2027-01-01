// The shaft crosses above the path. Survey the inside edge of the planks
// over the whole sweep, including the bends at either end of the wheel.
function millSeat(t,id,index,y){
 const wet=!t.ground,d=t.side,R=3.16;
 let edge=5.34;
 for(let j=-9;j<=9;j++){
  const z=j*.426;
  edge=min(edge,quayLine(t,d,z)-.5*(2.41+.55*cos(.39*z+t.phase)));
 }
 const x=d*(wet?edge-1.21:7.28),h=wet?2.89:y+R+.06;
 const house=d*11.94,front=house-d*2.31;
 const shell=flightShell(id,'mill-seat'+index,t.x,t.s,t.ground*(1-townScale),t.angle,townScale);
 if(shell){
  // The swept rim stays solid between frames, even at swoop speed.
  // Fit short sloped chords so the shoulders above the paddle tips stay open.
  for(let j=0;j<14;j++){
   const a=j*PI/14,b=(j+1)*PI/14;
   const z=R*cos(a),Z=R*cos(b),u=R*sin(a),v=R*sin(b),s=(u-v)/(z-Z);
   shell.block(x,(z+Z)/2,1.42,z-Z,h-(u+v)/2,h+(u+v)/2,'wheel',s,-s,true);
  }
  shell.block((x+house)/2,0,abs(house-x),.39,h-.195,h+.195);
  const foot=x+d*.98;
  shell.block(foot,0,.35,.76,h-.42,h+.34);
  for(const side of [-1,1]){
   for(let i=0;i<5;i++){
    const low=wet?-.27:y;
    shell.block(foot,side*1.37*(.9-i/5),.275,.53,mix(low,h,i/5),mix(low,h,(i+1)/5));
   }
  }
  shell.column(house,0,2.46,-1.1,y+.18);
  shell.column(house,0,1.85,y+.18,y+6.42);
  shell.column(house,0,2.25,y+3,y+3.32);
  if(!wet)shell.block(x,0,2,7.42,y-.25,y+.53);
  for(let j=0;j<4;j++)shell.column(house,0,[2.42,1.63,.94,.47][j],y+6.28+.56*j,y+6.84+.56*j);
  shell.block(front+d*.09,0,.16,4.16,y+5.23,y+6.25);
 }
 return {x,h,house,front,wet,enamel:({0:'#146467',3:'#23605d',6:'#8e3731',8:'#29427e'})[id]||'#285767'};
}
function quayMill(T,site,t,y,sky,b,q,spin,group){
 const {x,h,house,front,wet,enamel}=site,d=t.side;
 const oak='#753d2e',maple='#c47740',ink='#352a39',copper='#b96535',gold='#edaf55';
 const wheel=facets(T,false,true),n=48,metal=84,wood=85;
 const polar=(k,r,u)=>[u,r*cos(TAU*k/n),r*sin(TAU*k/n)];
 // The cached sun pass can lag the tips by more than a paddle width.
 // Batch the circular rims with the fixed mill so their shadows stay
 // continuous. The bolts, spokes and buckets still turn as one piece.
 const rims=q.plot();
 q.masonry(0);
 // Turned bands with shared edges, chamfered brass lips and inset enamel.
 function band(r,u,w,a,paint){
  const bevel=min(.035,a*.37,w*.37);
  const profile=[[r-a,u-w+bevel],[r-a+bevel,u-w],[r+a-bevel,u-w],[r+a,u-w+bevel],
   [r+a,u+w-bevel],[r+a-bevel,u+w],[r-a+bevel,u+w],[r-a,u+w-bevel]];
  const p=(k,j)=>polar(k,...profile[j%8]);
  for(let k=0;k<n;k++)for(let j=0;j<8;j++){
   q.quad(p(k,j),p(k+1,j),p(k+1,j+1),p(k,j+1),j%2?paint:gold,j===7?.66:1);
  }
 }
 for(const a of [-1,1]){
  const u=.568*a;
  band(2.66,u,.096,.142,enamel);
  band(2.29,u,.067,.064,oak);
  for(let k=0;k<n;k+=6){
   wheel.masonry(wood);
   timber(wheel,polar(k,.22,u),polar(k,2.59,u),.153,oak,.175);
   for(const side of [-1,1])timber(wheel,polar(k,1.29,u),polar(k+side*2.08,2.56,u),.088,maple);
   wheel.masonry(metal);
   timber(wheel,polar(k,.68,u+a*.082),polar(k,1.86,u+a*.082),.027,copper);
  }
  // Domed brass pin heads seat flush against the outside of the rim.
  for(let k=0;k<n;k+=3){
   const [X,Y,Z]=polar(k,2.66,u+a*.087);
   const edge=i=>[X,Y+.079*cos(TAU*i/8),Z+a*.079*sin(TAU*i/8)];
   for(let i=0;i<8;i++)wheel.tri(edge(i),edge(i+1),[X+a*.084,Y,Z],gold);
  }
 }
 rims((p,i)=>{p[i]+=x;p[i+1]+=h});
 // Closed, cupped wooden buckets. Brass shoes protect their leading edges.
 for(let k=0;k<n;k+=3){
  const outline=[[2.41,0],[2.83,.068],[3.13,.37],[3.16,.16],[2.86,-.135],[2.41,-.21]];
  const p=(j,u)=>polar(k+outline[j%6][1],outline[j%6][0],u);
  // Seat the boards inside both rims (inner faces at ±.472). Use
  // wood grain fixed to the rotor, not the fluttering pennant inlay.
  const seat=.528;
  for(let j=0;j<6;j++){
   const shoe=j===2||j===5;
   wheel.masonry(shoe?metal:wood);
   wheel.quad(p(j,-seat),p(j,seat),p(j+1,seat),p(j+1,-seat),shoe?gold:j%2?maple:oak);
  }
  for(const side of [-1,1]){
   const u=side*seat;
   for(const j of [0,1])wheel.quad(p(j,u),p(j+1,u),p(4-j,u),p(5-j,u),oak);
   // Copper cheeks wrap from the through pin up the back of each scoop.
   const mount=side*.563;
   timber(wheel,polar(k,2.66,mount),polar(k-.04,2.87,mount),.111,copper);
   timber(wheel,polar(k-.04,2.87,mount),polar(k+.26,3.12,mount),.111,copper);
  }
  timber(wheel,polar(k,2.66,-.604),polar(k,2.66,.604),.125,ink);
 }
 const turn=wheel.plot();
 axleRose(wheel,.54,.725,enamel,[d]);
 turn((a,i)=>{const u=a[i+2];a[i+2]=a[i+1];a[i+1]=a[i];a[i]=u});
 const rotor=wheel.mesh(sky.rock);
 rotor.userData.skipSunCast=true;
 rotor.name=t.landmark;rotor.position.set(x,h,0);group.add(rotor);spin.push([rotor,'x',.39*d]);
 const foot=x+d*.98;
 q.masonry(19);
 // The round journal enters the bearing from the wheel. Pick up the
 // square shaft inside the block, clear of the turning boss.
 timber(q,[foot,h,0],[house,h,0],.37,oak);
 for(const a of [-1,1]){
  const z=a*1.37,low=wet?-.27:y;
  timber(q,[foot,low,z],[foot,h,0],.249,oak);
  q.drum(foot,low-.45,z,.34,.26,.74,'#785554',12);
 }
 timber(q,[foot,h-.88,-.56],[foot,h-.88,.56],.15,maple);
 q.masonry(0);
 q.box(foot,h-.282,0,.38,.564,.74,ink,'open');
 for(const a of [-1,1])q.box(foot,h+a*.323-.041,0,.402,.082,.78,gold,'both');
 // Flanged bearing on the mill wall and a pair of iron shaft collars.
 for(const [u,r,length,shade] of [[house-1.86*d,.59,.31,ink],[house-2.03*d,.47,.088,copper],
  [house-2.1*d,.366,.082,enamel],[foot+d*.32,.302,.11,copper],[house-2.4*d,.299,.083,copper]]){
  const place=q.plot();
  q.drum(0,-length/2,0,r,r,length,shade,16);
  for(let k=0;k<16;k++)q.tri([0,-length/2,0],[r*cos(k*PI/8),-length/2,r*sin(k*PI/8)],
    [r*cos((k+1)*PI/8),-length/2,r*sin((k+1)*PI/8)],shade);
  place((a,i)=>{const v=a[i];a[i]=u+a[i+1];a[i+1]=h-v});
 }
 if(!wet){
  // The orchard uses a raised stone millrace instead of a canal.
  b.masonry(38);
  for(const side of [-1,1]){
   b.box(x+side*.87,y-.25,0,.26,.71,7.42,'#ad8871');
   b.box(x,y-.23,side*3.61,1.48,.64,.2,'#8d6e58');
   q.box(x+side*.87,y+.46,0,.32,.077,7.45,oak);
  }
  b.masonry(0);
  q.box(x,y+.22,0,1.51,.035,7.06,'#277d85');
 }

 // A masonry engine room, glazed lantern storey and tiled copper cap.
 b.masonry(38);
 b.drum(house,-1.1,0,2.61,2.48,y+1.23,'#98858d',24);
 b.drum(house,y+.13,0,1.98,1.77,2.9,'#dbbe98',24);
 b.masonry(0);
 const pt=(i,r,v)=>[house+r*cos(i*TAU/16),y+v,r*sin(i*TAU/16)];
 for(let i=0;i<16;i++){
  q.masonry(19);
  timber(q,pt(i,1.79,2.42),pt(i,2.13,3.24),.125,oak);
  timber(q,pt(i,1.89,3.1),pt(i,1.89,6.38),.14,oak);
  q.masonry(0);
  q.inlay(pt(i,1.85,6.4),pt(i+1,1.85,6.4),pt(i+1,1.85,4.86),pt(i,1.85,4.86),50,0,0,1,1,'#ffdab1');
  q.masonry(17);
  q.quad(pt(i,1.84,4.87),pt(i+1,1.84,4.87),pt(i+1,1.84,3.33),pt(i,1.84,3.33),'#ffbf61',i%3?.82:.56);
  q.masonry(0);
  timber(q,pt(i,1.89,4.42),pt(i+1,1.89,4.42),.066,enamel);
  timber(q,pt(i+.5,1.84,3.33),pt(i+.5,1.84,4.89),.045,oak);
 }
 for(const [v,r,w,col] of [[.12,2.53,.105,oak],[3,2.24,.24,oak],[3.24,2.26,.08,gold],
  [3.32,2,.09,enamel],[4.83,2,.17,oak],[5,2,.057,gold],[6.29,2.15,.21,oak]]){
  q.drum(house,y+v,0,r,r,w,col,24);
 }
 shrineCap(q,house,y+6.55,0,2.68,1.87,!wet);
 q.box(front+.114*d,y+5.214,0,.158,1.052,4.24,oak,'both');
 for(const a of [-1,1]){
  const z=1.78*a;
  for(const v of [5.36,6.18])timber(q,[front+.12*d,y+v,z],[house-1.32*d,y+v,z*.62],.12,oak);
  timber(q,[front+.16*d,y+5.41,z],[house-1.29*d,y+6.28,z*.62],.077,copper);
  timber(q,[front+.1*d,y+5.24,z],[front+.1*d,y+4.98,z],.058,gold);
  harbourLamp(q,front+.1*d,y+4.69,z,.81,ink);
 }
}
// The same workshop builds the little cottage rotors and the valley mills.
// Z is the drive shaft. The axle boss, paddles and sails ride a single pivot.
function axleRose(b,r,length,paint,bearings=[]){
 const n=16,oak='#67332a',ink='#382c3b',gold='#e9a449';
 // Turn a single profile. The wood stops where the brass starts, even
 // under the spokes. Each pair of neighbours shares just one edge.
 const ring=(d,z)=>Array.from({length:n},(_,k)=>[r*d*cos(TAU*k/n),r*d*sin(TAU*k/n),z*length]);
 const ends=[ring(1,-.609),ring(1,.609)];
 b.masonry(85);
 for(let k=0;k<n;k++){
  const j=(k+1)%n;
  b.quad(ends[0][k],ends[0][j],ends[1][j],ends[1][k],oak);
 }
 b.masonry(84);
 for(const sign of [1,-1]){
  let rim=ends[sign>0?1:0];
  function turn(d,z,col){
   const next=ring(d,sign*z);
   for(let k=0;k<n;k++){
    const j=(k+n+sign)%n;
    b.quad(rim[k],rim[j],next[j],next[k],col);
   }
   rim=next;
  }
  turn(1.033,.645,gold);
  turn(1.033,.964,gold);
  turn(.98,1,'#ffcf77');
  turn(.68,1,gold);
  // Axial bolt heads seated on the flat annulus on either side.
  for(let k=0;k<n;k+=2){
   const x=.83*r*cos(k*TAU/n),y=.83*r*sin(k*TAU/n),z=sign*length;
   const edge=i=>[x+.073*r*cos(i*TAU/6),y+sign*.073*r*sin(i*TAU/6),z];
   for(let i=0;i<6;i++)b.tri(edge(i),edge(i+1),[x,y,z+sign*.054*r],ink);
  }
  if(bearings.includes(sign)){
   turn(.5,1.03,ink);
   turn(.5,1.14,gold);
   // Close the shoulder around the square shaft on open trestles.
   turn(.25,1.16,ink);
   continue;
  }
  turn(.58,1.1,ink);
  turn(.58,1.16,gold);
  // Inlay the compass into the exposed end instead of floating it
  // above a second, solid lid.
  const star=rim.map(([x,y,z],k)=>{
   const scale=(k%2?.15:k%4?.32:.53)/.58;
   return [x*scale,y*scale,z];
  });
  for(let k=0;k<n;k++){
   const j=(k+n+sign)%n;
   b.quad(rim[k],rim[j],star[j],star[k],paint);
   b.tri(star[k],star[j],[0,0,sign*length*1.32],k%2?gold:'#ffe694');
  }
 }
 b.masonry(0);
}
// Survey the rotor's lower arc and the air in front of the sails once, as
// the landmark is built. Keep the intended view when there's open country.
// Local +Z points south, so a positive yaw turns the mill towards the east.
function millBearing(id,x,s,hub,shaft,radius,preferred){
 function exposure(a){
  const dx=sin(a),ds=-cos(a);
  const ground=(u,d)=>localGround(id,x+dx*d-ds*u,s+ds*d+dx*u);
  let margin=Infinity;
  for(let i=-6;i<=6;i++){
   const u=i/6;
   const low=hub-radius*sqrt(1-u*u);
   for(const d of [-.06,.06])margin=min(margin,low-ground(radius*u,shaft+d*radius)-.6);
  }
  for(let j=1;j<=32;j++){
   const d=shaft+j*.25*radius;
   for(let i=-2;i<=2;i++)margin=min(margin,hub-.18*radius-ground(i*.43*radius,d));
  }
  return margin/radius;
 }
 let best=preferred,score=exposure(best);
 if(score>=0)return {yaw:best,score};
 for(let i=1;i<16;i++){
  const turn=PI/8*(i%2?(i+1)/2:-i/2),a=preferred+turn;
  const grade=min(.5,exposure(a))-.035*abs(turn);
  if(grade>score){best=a;score=grade}
 }
 return {yaw:best,score};
}
function windSails(q,R,dye,small=false){
 const oak='#753f33',gold='#e8a649',linen='#f4dfad',ink='#46293b',n=small?6:11;
 for(let i=0;i<4;i++){
  const a=PI*i/2,c=cos(a),s=sin(a);
  const p=(v,u,t=0)=>{
   const x=.196+.775*v,y=(.121+.112*v)*u;
   return [R*(x*c-y*s),R*(x*s+y*c),R*(t+y*(.42-.29*v)+.027*sin(PI*u)*sin(PI*v))];
  };
  const bar=(A,B,w,col)=>timber(q,A,B,w*R,col);
  q.masonry(19);
  bar([0,0,0],p(1.03,0),.036,oak);
  q.masonry(0);
  for(let j=0;j<n;j++){
   const v=j/n,V=(j+1)/n;
   for(let k=0;k<3;k++){
    const u=k/3,U=(k+1)/3;
    q.inlay(p(v,u),p(v,U),p(V,U),p(V,u),51,u,v,U,V,j===n-2||!j?dye:linen);
   }
   bar(p(v,-.06,.009),p(v,1.04,.009),.011,j===n-2?gold:oak);
   bar(p(v,1),p(V,1),.019,oak);
  }
  bar(p(1,-.04),p(1,1.08),.021,dye);
  bar(p(-.12,0),p(0,1),.014,oak);
 }
 axleRose(q,.092*R,.067*R,dye,[-1]);
}
// The curved underside, rake tiles and upturned edges meet at the flashing.
function shrineCap(b,x,y,z,R,h,red){
 const gold='#f2ae52',dark='#253048',n=16;
 const point=(i,t)=>{
  const a=i*TAU/n,d=R*(.06+.94*t);
  return [x+d*cos(a),y+h*((1-t)**1.66+.094*cos(4*a)*t**3),z+d*sin(a)];
 };
 for(let i=0;i<n;i++){
  for(let k=0;k<4;k++){
   const t=k/4,v=(k+1)/4,A=point(i,t),B=point(i+1,t),C=point(i+1,v),D=point(i,v);
   b.inlay(A,B,C,D,red?10:14,i%4/4,t,(i%4+1)/4,v);
   if(!(i%2)){
    b.masonry(i%4?19:89);
    timber(b,A,D,.036*R,i%4?dark:gold);
   }
  }
  const p=point(i,1),q=point(i+1,1);
  b.masonry(19);
  timber(b,p,q,.105*R,dark);
  b.tri([x,y-.14*R,z],p,q,'#70362e');
  p[1]+=.06*R;q[1]+=.06*R;
  b.masonry(89);
  timber(b,p,q,.024*R,gold);
 }
 b.brass(x,y+h*.89,z,.16*R,.055*R,.21*h,dark,12);
 b.stone(x,y+h*1.08,z,.072*R,.19*R,gold,10);
 b.masonry(0);
}
// Local +Z runs from the door to the surveyed foot of the stair.
function millApproach(b,floor,toe){
 const oak='#744638',gold='#dfac62',top=.147;
 const pier=toe<.18,foot=pier?.36:toe;
 const drop=clamp(floor+top-foot,.18,3.5),steps=max(3,Math.ceil(drop/.195));
 const rise=drop/steps,run=3.4/steps;
 const end=b.bank();
 b.masonry(19);
 for(let i=0;i<9;i++)b.box(0,top-.17,3.05+.3*i,2.13,.17,.294,oak);
 for(let i=0;i<steps;i++)
  b.box(0,top-(i+1)*rise-.21,5.6+(i+.5)*run,2.13,.21,run+.005,'#b07246','both');
 if(!pier){
  b.masonry(38);
  b.box(0,top-drop-.94,8.96,2.34,.89,.83,'#ab9895');
  b.masonry(19);
 }else{
  const y=top-drop;
  for(let i=0;i<8;i++)b.box(0,y-.16,9.15+.3*i,4.44,.16,.295,'#a86442','both');
  for(const x of [-2,2]){
   timber(b,[x,y-.24,8.98],[x,y-.24,11.4],.19,oak);
   for(const z of [9.13,11.24]){
    b.drum(x,y-4,z,.142,.132,4.56,oak,9);
    b.drum(x,y+.48,z,.145,.145,.045,gold,9);
   }
  }
 }
 end();
 for(const d of [-1,1]){
  const x=.965*d;
  timber(b,[x,top-.13,5.48],[x,top-drop-.13,9.05],.15,oak,.24);
  let prev;
  for(const z of [3.32,4.48,5.6,6.73,7.87,9]){
   const y=top-drop*max(0,z-5.6)/3.4;
   const post=[x,y+.84,z];
   timber(b,[x,z>5?y-1.55:y-.17,z],post,.116,oak);
   if(prev)timber(b,prev,post,.113,oak);
   if(z===9||z===3.32)b.box(x,y+.88,z,.165,.069,.165,gold);
   prev=post;
  }
 }
 b.masonry(0);
}
function windHouse(b,H,red,paint=null){
 const gold='#dfa54b',oak=paint?.oak||'#743d34',slate='#313349',green=paint?.trim||'#206260';
 const n=24,r=y=>2.52-1.15*y/H;
 const p=(i,y,t=0)=>[(r(y)+t)*cos(i*TAU/n),y,(r(y)+t)*sin(i*TAU/n)];
 b.masonry(38);b.drum(0,0,0,2.82,2.52,1.06,'#927070',n);b.masonry(0);
 for(let i=0;i<n;i++)b.inlay(p(i,1),p(i,H),p(i+1,H),p(i+1,1),50,0,i/n,1,(i+1)/n,paint?.lime||'#e9c99c');
 const walk=H*.52;
 for(const y of [1.04,walk,H-.31]){
  const d=r(y);
  b.drum(0,y,0,d+.106,d+.134,.17,oak,n);
  b.drum(0,y+.17,0,d+.137,d+.155,.063,gold,n);
 }
 // Cantilevered timber gallery and a ring of glowing casements.
 for(let i=0;i<n;i++){
  const out=k=>[2.59*cos(k*TAU/n),walk,2.59*sin(k*TAU/n)];
  const A=out(i),B=out(i+1),lift=(p,h)=>[p[0],p[1]+h,p[2]];
  b.masonry(19);
  b.quad(A,B,p(i+1,walk,-.12),p(i,walk,-.12),'#c58053');
  timber(b,A,B,.16,oak);
  if(i%2===0)timber(b,p(i,walk-.77),A,.113,oak);
  b.masonry(0);
  timber(b,A,lift(A,.81),.07,slate);timber(b,lift(A,.8),lift(B,.8),.081,gold);
  if(paint&&i%6===3){
   harbourLamp(b,...lift(A,1.17),.93);
   timber(b,lift(A,.45),lift(B,.45),.04,gold);
  }
  if(i%3)continue;
  for(const y of [walk+.64,1.48]){
   if(i===6&&y===1.48)continue;
   const h=y===1.48?1.13:.92;
   const P=(u,v,f=.06)=>p(i+u,y+v,f);
   b.quad(P(-.66,0),P(.66,0),P(.66,h),P(-.66,h),green);
   const glass=paint?.lit||b;
   glass.masonry(17);glass.quad(P(-.45,.13,.105),P(.45,.13,.105),P(.45,h-.12,.105),P(-.45,h-.12,.105),'#ffbb67');glass.masonry(0);
   if(paint)timber(b,P(-.51,h*.63,.126),P(.51,h*.63,.126),.039,oak);
   timber(b,P(0,0,.136),P(0,h,.136),.048,oak);
   timber(b,P(-.68,0,.115),P(.68,0,.115),.126,oak);
   timber(b,P(-.62,h,.118),P(.62,h,.118),.105,slate);
  }
 }
 b.masonry(19);
 b.box(0,.08,2.478,1.25,2,.34,oak);
 b.box(0,.16,2.657,.93,1.814,.069,green);
 b.masonry(0);
 b.box(0,1.42,2.71,.63,.35,.07,slate);
 for(const d of [-1,0,1])b.box(d*.18,1.49,2.754,.127,.21,.023,gold);
 b.stone(.29,.85,2.737,.072,.148,gold);
 b.box(0,.083,2.83,1.41,.16,.66,slate);
 timber(b,[-.79,2.11,2.816],[.79,2.11,2.816],.175,oak);
 b.masonry(19);b.drum(0,H-.16,0,1.56,1.644,.19,oak,n);b.masonry(0);
 shrineCap(b,0,H,0,2.21,2.21,red);
 b.drum(0,H+2.4,0,.067,.043,1.89,slate,7);
 for(let k=0;k<8;k++){
  const f=(i,t)=>[-i*.286,H+4.2-t*(.76-.24*i/8),.15*sin(i*.87)];
  b.inlay(f(k,0),f(k+1,0),f(k+1,1),f(k,1),49,k/8,0,(k+1)/8,1,red?'#a82932':green);
 }
 timber(b,[0,H-.48,0],[0,H-.48,2.9],.45,oak);
 harbourLamp(b,-1.19,walk+1,2.18,.88);
}
function chimeCourt(b,H,hot){
 const gold='#f4b653',patina='#337575',wood='#873a30',ink='#3c3043',bronze=hot?'#bf7033':'#b54b32';
 for(const d of [-1,1,0]){
  const h=H*(d?.67:1),x=d*3.09,z=d?.71:-.93,R=d?1.78:2.22,s=d?.81:1;
  b.masonry(38);b.drum(x,-.25,z,1.65*s,1.52*s,.68,'#866573',12);b.masonry(0);
  b.drum(x,.414,z,1.51*s,1.48*s,.09,patina,12);
  b.drum(x,.492,z,1.36*s,1.35*s,.057,'#b98557',12);
  for(let j=0;j<16;j++){
   const a=j*PI/8;
   const at=(t,r)=>[x+s*r*cos(t),.558,z+s*r*sin(t)];
   b.tri(at(a-.19,.51),at(a,j%2?.79:1.1),at(a+.19,.51),gold);
   b.tri(at(a-.19,.51),at(a,.04),at(a+.19,.51),ink);
  }
  for(const u of [-1,1]){
   const X=x+u*1.22*s;
   for(const t of [-1,1]){
    const Z=z+.76*s*t;
    b.masonry(19);b.drum(X,0,Z,.174,.13,h,wood,10);b.masonry(0);
    b.drum(X,.03,Z,.268,.194,.77,ink,10);
    for(const y of [.77,h-1.04,h-.49])b.drum(X,y,Z,.195,.19,.13,gold,10);
    timber(b,[X,h-1,Z],[x+u*.67*s,h-.33,Z],.105,wood);
   }
   b.box(X,h-.51,z,.31,.25,2.16*s,patina,'both');
   b.box(x,h-.33,z+u*.76*s,3.13*s,.28,.274,wood,'both');
   timber(b,[X,h-.75,z+.73*s],[X,h-.75,z+1.28*s],.084,ink);
   b.drum(X,h-1.07,z+1.24*s,.023,.023,.32,gold,5);
   harbourLamp(b,X,h-1.35,z+1.24*s,.73);
  }
  shrineCap(b,x,h,z,R,1.72*s,!!d);
  b.box(x,h-.41,z,.28,.36,2.24*s,wood,'both');
  const y=h-.37-2.29*s;
  const rows=[[1.21,.03,ink],[.95,.45,ink],[.18,.708,ink],[.03,.867,bronze],[0,.946,gold],
   [.089,.97,bronze],[.19,.87,gold],[.26,.816,bronze],[.62,.701,bronze],[1.31,.598,gold],
   [1.38,.59,bronze],[1.47,.576,patina],[1.61,.4,bronze],[1.68,.193,gold],[1.83,.142,ink],[2.31,.125]];
  harbourTurn(b,x,z,rows.map(([v,r,c])=>[y+v*s,r*s,c]),20);
  for(let k=0;k<12;k++){
   const a=TAU*k/12,p=(t,h,r)=>[x+s*r*cos(a+t),y+h*s,z+s*r*sin(a+t)];
   for(const side of [-1,1])b.tri(p(side*.126,.79,.693),p(0,.485,.758),p(0,1.15,.646),side>0?gold:'#f9d373');
  }
  b.drum(x,y-.24*s,z,.067,.055,1.56*s,ink,7);
  b.stone(x,y-.47*s,z,.214*s,.418*s,gold,10);
  b.drum(x,y-.82*s,z,.09,.042,.42*s,wood,8);
 }
}
