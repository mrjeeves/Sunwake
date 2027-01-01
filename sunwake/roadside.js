// The road points towards local +Z from each doorway. The same address
// seed orders the timber, produce, roof tiles and fruit trees on every device.
function roadsideName(id,i){
 const {lots}=postRoads[id],kind=lots[i][4];
 const n=lots.slice(0,i).filter(p=>p[4]===kind).length;
 const prefix=['Larkspur','Copperleaf','Frostbell','Kingfisher','Saffron','Velvet','Honey','Moonrise','Otter','Cloud'][id];
 if(kind==='shop')return [prefix+' '+['Tea Room','Bakery','Outfitters','Fish Market','Spice Stall','Bookshop','Farm Shop','Observatory Café','Chandlery','Wool Shop'][id],
  'The Little Kettle','Foxglove Stores','Three Swallows','The Blue Basket'][n]||prefix+' Trading Post '+(n+1);
 if(kind==='estate')return [prefix+' Hall','Orchard House','Wren Manor','Lavender Grange'][n]||prefix+' House '+(n+1);
 return prefix+' Cottage';
}
function roadsideLot(T,sky,id,i){
 const [X,S,Y,a,kind]=postRoads[id].lots[i],seed=addressSeed(id,830,i),r=random(seed);
 const group=new T.Group(),b=facets(T,true),lit=facets(T),trees=woodland(T,sky,waters[id].book,b,seed);
 const estate=kind==='estate',shop=kind==='shop',snow=id===9||id===2;
 b.expose(siteWear(id,seed,Y<1),.52);
 const wood='#5b3840',oak='#784038',gold='#ffbd52',linen='#ffefc0',stone='#766070';
 const tile=['#27596b','#ac493a','#427362','#a24653','#59497c'][(i+id)%5];
 const wall=['#ffdfae','#ffefd0','#f1c498','#ffdbb3','#e7dad4'][(3*i+id)%5];
 const accent=['#c14639','#28766d','#a34c3d','#ac652b','#49698a'][(2*id+i)%5];
 const A=estate?8.2:shop?6.85:5.3+.89*r(),B=estate?6.54:4.68+.53*r();
 // Allow a full nameboard below the balcony without lowering the flight lane.
 const H=estate?6.64:shop?6.38:5.36,rows=estate?2:shop||r()>.53?1:0;
 const beam=(p,q,w,c=wood)=>timber(b,p,q,w,c);
 group.position.set(X,Y,-S);group.rotation.y=a;
 const shell=flightShell(id,'lane'+i,X,S,Y,-a);
 const panel=shell?.panels();
 shell?.block(0,0,2*A+.23,2*B+.27,-2.6,.52,'floor');
 shell?.block(0,0,2*A+.42,2*B+.46,H-.08,H+.15,'floor');
 function lamp(x,h,z,scale=1){
  b.post(x,h,z,.074,.054,.84*scale,wood,6);
  lit.glass(x,h-.51*scale,z,.238*scale,.29*scale,.53*scale,'#ffe4a3',8);
  lit.ember(x,h-.25*scale,z,5.6*scale,1.24,id);
  b.hood(x,h+.016,z,.41*scale,.13*scale,.24*scale,tile,8);
  b.brass(x,h-.63*scale,z,.09*scale,.28*scale,.14*scale,oak,8);
 }
 function roof(x,y,z,A,B,R,board=false){
  // Wall, tile and soffit are cut from the same bent section. Only the
  // projecting verge rises at the ends. Both walls meet a sampled rib.
  const w=A+.94,seat=A/w,courses=6;
  const at=(d,u,t,dy=0)=>[x+d*w*u,y+R*(1-u)+.27*u*u+.26*max(0,abs(t)-B)**2*u+dy,z+t];
  const U=i=>i===courses?1:seat*i/(courses-1);
  for(const d of [-1,1]){
   const span=[-B-1.08,-B,B,B+1.08];
   for(let j=0;j<courses;j++){
    const u=U(j),v=U(j+1),p=(t,h=0)=>at(d,u,t,h),q=(t,h=0)=>at(d,v,t,h);
    for(let k=0;k<3;k++){
     const a=span[k],c=span[k+1],tex=t=>.5+t/(2*span[3]);
     b.inlay(p(a,.18),p(c,.18),q(c,.18),q(a,.18),(id+i)%2?10:14,tex(a),u,tex(c),v,snow?'#e2e4fe':'#ffffff');
     b.masonry(19);b.quad(p(a),q(a),q(c),p(c),wood);
     if(j===courses-1){
      b.quad(q(a),q(a,.18),q(c,.18),q(c),wood);
      beam(q(a,.092),q(c,.092),.24,tile);
     }
     b.masonry(0);
    }
    for(const side of [-1,1]){
     const t=B*side;
     if(j<courses-1){
      b.masonry(11);
      b.quad([x+d*u*w,y,z+t],[x+d*v*w,y,z+t],q(t),p(t),wall);
      b.masonry(19);
      beam(p(t,.01),q(t,.01),.173,oak);
     }else if(side===1){
      b.masonry(11);
      b.quad([x+d*A,y,z-B],[x+d*A,y,z+B],p(B),p(-B),wall);
      b.masonry(0);
     }
     const verge=f=>[[-.14,-.15],[-.14,.15],[.14,.15],[.14,-.15]].map(([dz,h])=>{
      const a=f(side*span[3],h+.08);a[2]+=dz;return a;
     });
     const l=verge(p),m=verge(q);
     b.masonry(19);
     for(let k=0;k<4;k++)b.quad(l[k],l[(k+1)%4],m[(k+1)%4],m[k],tile);
     if(j===courses-1)b.quad(...m,tile);
     b.masonry(0);
    }
   }
   b.masonry(94);
   beam([x,y,z+B*d],[x,y+R,z+B*d],.27,wood);
   b.masonry(19);
   for(const side of [-1,1])beam([x+side*A*.57,y,z+B*d],[x+side*.103,y+R*.74,z+B*d],.16,oak);
   if(A>4){
    // Paired fanlights share the king post and rest on the tie beam.
    const fan=(k,f,h)=>[x+cos(k*PI/12)*A*.211*f,y+.16+sin(k*PI/12)*R*.315*f,z+d*(B+h)];
    const centre=fan(0,0,.105);
    for(let k=0;k<12;k++){
     lit.tri(centre,fan(k,1,.105),fan(k+1,1,.105),k%3===1?'#ffc38e':'#ffe7b4');
     b.quad(fan(k,.94,.16),fan(k+1,.94,.16),fan(k+1,1.08,.16),fan(k,1.08,.16),wood);
     if(k%2===0&&k>0&&k!==6)beam(fan(k,0,.14),fan(k,1,.14),.052);
    }
    beam(fan(0,1.14,.12),fan(12,1.14,.12),.16);
    b.masonry(89);b.stone(...fan(0,0,.225),.126,.256,gold,8);
   }
   b.masonry(0);
  }
  const ridge=B+1.295;
  b.block(19,x-.02,y+R+.06,z,.44,.38,2*ridge,tile);
  for(const d of [-1,1])if(!board||d<0)b.brass(x,y+R+.23,z+d*(B+1.13),.23,.05,.81,gold,8);
  return z+ridge;
 }
 b.block(38,0,-2.6,0,A*2+.47,2.96,B*2+.34,stone);
 b.block(19,0,.36,0,A*2+.23,.16,B*2+.27,'#b27851');
 const room=shopPieces(b,seed^0x102183,accent);
 room.cloth(0,.538,0,estate?5.6:shop?3.34:3.86,B*1.41,6);
 for(const d of [-1,1]){
  const J=estate?3.15:2.27,W=A-J,base=.52;
  for(const side of [-1,1]){
   const x=side*(J+W*.5);
   casement(b,b,lit,(u,v,w)=>[x+u,base+v,d*(B+w)],W,H-.62,wall,wood,accent,1,shop,shop?null:tile,panel);
   shell?.block(side*J,d*B,.27,.36,.49,H-.05);
   shell?.block(side*A,d*B,.33,.42,.47,H+.23);
   b.block(94,side*J,.49,d*B,.27,H-.54,.36,wood,'open');
   b.block(94,side*A,.47,d*B,.33,H-.24,.42,wood);
   b.masonry(19);
   beam([side*J,3.48,d*B],[side*(J-1.03),H-.44,d*B],.24,oak);
   b.masonry(0);
  }
  for(const side of [-1,1])casement(b,b,lit,(u,v,w)=>[d*(A+w),base+v,side*B/2+u],B,H-.62,wall,wood,accent,0,false,linen,panel);
  shell?.block(0,d*B,2*A+.85,.56,H-.54,H+.04);
  b.block(19,0,H-.54,d*B,2*A+.85,.58,.56,wood);
  b.block(19,0,H-.16,d*B,2*A+.89,.113,.6,accent);
  for(let j=0;j<3;j++)b.block(38,0,-.42,d*(B+.35+j*.52),2*J+.77+j*.49,.9-j*.176,.538,'#bc926d');
  // Fitted cupboards below a working ledge. Keep the same ten
  // address rolls for the roof, signs and garden.
  const shelf=d*(A-.92),span=B*1.31,z=-B*.14;
  room.bureau(shelf,.52,z,1.05,1.34,span,shop?1:d>0?3:1);
  for(let j=-2;j<=2;j++){
   const Z=z+j*.187*span+.09*r(),k=.72+.274*r();
   if(j===0)room.flowers(shelf,1.86,Z,k);
   else if(!shop&&j*d<0)room.books(shelf,1.86,Z,.67,.79,2+floor(k*3));
   else if(shop&&j*d>0)room.parcel(shelf,1.86,Z,k);
   else room.pot(shelf,1.86,Z,k);
  }
  lamp(d*(A-1.6),H-1.67,1.42);
 }
 if(!shop){
  const side=seed%2?1:-1;
  // A window table, reading chairs and writing desk flank the hall.
  const x=side*(estate?4.59:3.04),z=(seed%3-1)*.87;
  b.post(x,.52,z,.47,.146,.87,wood,10);
  b.post(x,1.39,z,.841,.918,.147,oak,16);
  b.brass(x,1.537,z,.924,.909,.043,gold,16);
  goods(b,lit,x,1.58,z,.935,1,-side);
  for(const d of [-1,1]){
   const seat=z+1.53*d;
   room.box(x,.52,seat,1.05,.58,.92,wood,19);
   room.box(x,1.1,seat,1.08,.174,.95,accent);
   room.cloth(x,1.279,seat,1.04,.93,4);
   room.box(x,1.07,seat+d*.47,1.12,.963,.142,oak,19);
  }
  room.bureau(-x,.52,-z,1.04,1.14,estate?4.42:3.05,3);
  room.books(-x,1.66,-z-.92,.72,.78,3);
  room.letter(-x,1.66,-z,1.02);
  room.cup(-x,1.66,.84-z,.97);
 }
 // One continuous lining at the collision ceiling. The next storey's
 // rounded slab already owns the plane at H+.15.
 b.block(19,0,H-.08,0,A*2+.42,.23,B*2+.46,'#bf7952','bottom');
 if(rows)tenement(b,b,lit,trees,{x:0,y:H+.15,z:0,w:A*2,l:B*2,h:4.36,rows,front:0,id,seed,shell,oak:wood,wall,trimColor:accent,roof:tile,shop:i%4});
 const top=H+.15+rows*4.36;
 roof(0,top,0,A,B,estate?5.32:3.86);
 shell?.roof(0,0,A+.94,B+1,top,q=>(estate?5.32:3.86)*(1-q)+.27*q*q+.23);
 b.block(38,A*.61,top+.6,-1.92,1.36,4.78,1.13,stone);
 b.coping(A*.61,top+5.31,-1.92,1.66,.29,1.44,wood);
 for(const d of [-1,1])b.ceramic(A*.61+d*.33,top+5.59,-1.92,.22,.31,.66,accent,8);
 // Mount the enamel on the outer lip of the shelter. The width sets
 // both the lettering height and the cut of the timber frame.
 function nameboard(back,sill,w,tint){
  const half=signHalfHeight(w),h=sill+.09+half,top=h+half+.09,z=back+.12;
  b.block(19,0,sill,z,w+.22,top-sill,.24,wood,'open');
  b.block(89,0,top,z,w+.31,.044,.283,gold,'bottom');
  b.block(19,0,top+.044,z,w+.47,.104,.35,tile,'both');
  const signs=signPainter(T,group,1,1,1.5);
  signs.sign(roadsideName(id,i),0,h,back+.256,w,0,tint);
  signs.finish();
  return top+.148;
 }
 // Roadside shop has a shaded counter on each side and a clear central aisle.
 if(shop){
  const front=shopFront(H-.11,6.79,.46,.32),lip=B+3.18;
  for(let j=0;j<13;j++){
   const x=-A+2*A*j/13,X=x+2*A/13;
   const p=(x,t)=>[x,mix(front.seam,front.edge,t),mix(B+.31,lip,t)];
   const dye=j%2?linen:accent,bolt=.82*landHash(seed,13)+.18*landHash(seed,j);
   b.canvas(p(x,0),p(X,0),p(X,1),p(x,1),dye,bolt);
   const hem=u=>[mix(x,X,u),mix(front.edge-.18,front.hem,sin(PI*u)),lip+.02];
   for(let k=0;k<4;k++){
    const u=k/4,v=u+.25;
    b.hem(p(mix(x,X,u),1),p(mix(x,X,v),1),hem(v),hem(u),dye,bolt,u,v);
   }
  }
  const sill=front.edge+.143;
  b.block(19,0,sill-.164,lip-.25,2*A-.14,.164,.28,wood,'both');
  nameboard(lip-.37,sill,front.width,'#843743');
  for(const d of [-1,1]){
   const x=d*(A-2);
   b.block(94,x,-.52,B+1.42,3.44,1.75,1.42,oak);
   b.block(89,x,1.23,B+1.42,3.66,.17,1.59,gold);
   b.masonry(99);
   for(let j=0;j<12;j++){
    const X=x+(j%4-1.5)*.76,z=B+1.03+floor(j/4)*.42;
    if(d<0)b.stone(X+(floor(j/4)%2?.167:-.167),1.41,z,.26,.43,j%3?'#df502c':'#ffd158',7);
    else b.ceramic(X,1.39,z,.216,.18,.31+.36*r(),j%3?tile:linen,8);
   }
   b.masonry(0);
   b.block(94,d*(A-.22),-.37,lip-.29,.18,sill-.164+.37,.18,wood,'open');
   b.masonry(19);
   beam([d*2.27,H-.31,B+.22],[d*2.27,sill+.48,lip-.32],.133,oak);
   b.masonry(0);
   lamp(d*(A-.87),front.edge-.75,B+2.79,.87);
  }
 }else{
  const base=H-1.39,post=B+2.29;
  const nose=roof(0,base,B+1.37,2.89,1,1.49,estate);
  b.block(19,0,base-.21,post,5.94,.21,.38,wood,'both');
  for(const d of [-1,1]){
   const x=d*2.63;
   b.block(94,x,-.2,post,.27,base-.21+.2,.28,wood,'open');
   lamp(d*2.08,base-.84,post,.84);
   if(estate){
    b.masonry(19);
    beam([x,base-1,post],[x,base-.09,nose-.12],.15,oak);
    b.masonry(0);
    b.block(19,x,base-.168,(nose+post)/2+.07,.204,.168,nose-post-.24,oak,'both');
   }
  }
  if(estate){
   b.block(19,0,base-.15,nose+.12,6.92,.15,.34,tile,'both');
   const crown=nameboard(nose,base,6.44,'#174353');
   b.brass(0,crown,nose+.12,.162,.038,.48,gold,8);
  }
 }
 if(estate){
  // A round stair tower and a lower glasshouse flank the hall.
  const x=-A-1.31,z=-1.22;
  b.masonry(38);b.drum(x,-2,z,3.53,3.13,18.6,wall,16);b.masonry(0);
  for(let j=0;j<3;j++){
   b.brass(x,4.98+j*5,z,3.68-j*.12,3.64-j*.12,.34,accent,16);
   for(let n=0;n<10;n++){
    const u=PI*n/5,r=3.53-.109*j;
    lit.ember(x+sin(u)*(r+.33),2.84+j*5,z+cos(u)*(r+.33),3.48,.79,id);
    lit.glass(x+sin(u)*r,1.8+j*5,z+cos(u)*r,.37,.25,2.12,'#ffe39c',8);
   }
  }
  b.post(x,15.89,z,3.16,3.63,.48,wood,16);
  b.brass(x,16.37,z,3.63,3.72,.18,gold,16);
  shrineCap(b,x,16.69,z,4.32,6.98,(id+i)%2);
  b.brass(x,24.07,z,.132,.067,2.51,gold,8);
  b.pennant([x,26.31,z],[x,24.94,z],[x+3.18,25.67,z-.29],accent,landHash(seed,36));
  b.block(38,A+2.43,-.86,0,4.62,1.53,8.27,stone);
  for(let j=-2;j<=2;j++)b.block(94,A+4.66,.67,j*1.91,.28,4.16,.24,wood);
  roof(A+2.49,4.73,0,2.27,4,1.66);
  for(let j=0;j<7;j++)trees.flowers(A+3.1,.71,j-3,1.46);
 }
 // Leave a gap exactly on the drive. Follow the bank between posts.
 const R=estate?14.6:10.15;
 const bed=(x,z)=>localGround(id,X+cos(a)*x+sin(a)*z,S+sin(a)*x-cos(a)*z)-Y;
 for(const d of [-1,1]){
  for(let j=0;j<=3;j++){
   const x=d*(3.33+(R-4)*j/3),z=R-(shop?.74:1.14),y=bed(x,z);
   b.block(94,x,y-.36,z,.24,1.88,.25,wood);
   b.block(19,x,y+1.52,z,.285,.085,.295,oak);
   if(j<3)for(const k of [.5,1.19]){
    // Shear a bevelled board to meet the next post, keeping grain
    // continuous over the rail and the two ends flush with the posts.
    const u=x+d*(R-4)/3,slope=(bed(u,z)-y)/(u-x),set=b.plot();
    b.block(19,(x+u)/2,y+k-.092,z,abs(u-x),.184,.145,estate?'#e2c48e':oak,'both');
    set((v,n)=>{v[n+1]+=(v[n]-x)*slope});
   }
   if(!j)lamp(x,y+2.11,z,.87);
   if(j)trees.flowers(x,y+.21,z+.43,1.17);
  }
  const u=d*(R-1.23),z=d*(R-2.94);
  const treeHeight=snow?10.54:7.3+3*r();
  const tx=X+cos(a)*u+sin(a)*z,ts=S+sin(a)*u-cos(a)*z;
  const reach=d>0?.14*max(8.3,H+2.1-bed(u,z)):(snow?.046:.128)*treeHeight;
  const soil=treeBed(id,tx,ts,reach);
  if(soil!==null&&!lanternSurvey(waters[id]).bed.get(roadKey(tx,ts))?.clear){
   const base=soil-Y;
   if(d>0)trees.avenue(u,base,z,max(8.3,H+2.1-base),estate?7.1:6.25,.77,i%3===1,undefined,snow);
   else if(snow)trees.firTree(u,base-.16,z,treeHeight,true,true);
   else trees.tree(u,base-.26,z,treeHeight,true);
  }
  if(d===1||!estate)for(let j=0;j<5;j++){
   const x=d*(R-1.32),s=j*2.1-5;
   trees.bush(x,bed(x,s)-.21,s,1.37+r());
  }
 }
 group.add(b.mesh(sky.rock),lit.mesh(sky.bright),trees.mesh());
 return group;
}
function packBridge(T,sky,id,path,start,end){
 const o=new T.Group(),b=facets(T),lit=facets(T),wood='#643643',honey='#b47243',brass='#ffcb65';
 b.expose(siteWear(id,start,true),path[start][2]);
 b.masonry(19);
 const rail=(a,z,w,c,h=w)=>timber(b,a,z,w,c,h);
 function rim(i,d){
  const a=path[max(i-1,start)],z=path[min(i+1,end)],p=path[i];
  const dx=z[0]-a[0],ds=z[1]-a[1],k=d*(p[3]+.33)/hypot(dx,ds);
  return [p[0]-ds*k,p[2]+.063,-p[1]-dx*k];
 }
 const up=([x,y,z],h)=>[x,y+h,z],between=(a,z,t)=>a.map((v,k)=>mix(v,z[k],t));
 // Join the last board to the road on a stone abutment. The whole
 // support sits landward of the posts, leaving the span open below.
 function landing(i){
  const sill=bridgeLanding(path,i);
  if(!sill)return false;
  const {x,s,h,dx,ds,width:w,grade,run}=sill;
  const top=h+.063,fall=grade-.066/run;
  const point=(t,r,y=0)=>[x+t*dx-r*ds,top+t*fall+y,-s-t*ds-r*dx];
  const frost=id===2||id===9,stone=frost?'#81809b':'#a37664';
  const shell=flightShell(id,'abutment'+x+'/'+s,x,s,top,atan2(-ds,dx));
  shell?.block(run/2,0,run,w*2,-4-top,run*.5*fall,'floor',fall);
  b.masonry(38);
  const corners=[point(0,-w),point(run,-w),point(run,w),point(0,w)];
  const foot=([x,,z])=>[x,-4,z];
  for(let k=0;k<4;k++){
   const a=corners[k],c=corners[(k+1)%4];
   b.quad(foot(a),a,c,foot(c),stone);
  }
  // A dark timber threshold, then two courses of worn flagstones.
  // The bevels share their low edge rather than exposing a crack.
  b.masonry(19);
  b.quad(corners[0],point(.32,-w),point(.32,w),corners[3],wood);
  const blocks=max(3,round(2*w/1.18)),unit=2*w/blocks;
  const colour=frost?'#84869c':'#b68463';
  b.masonry(90);
  for(let row=0;row<2;row++)for(let j=0;j<blocks+row;j++){
   const a=mix(.32,run,row/2),c=mix(.32,run,(row+1)/2);
   const left=max(-w,-w+(j-row*.5)*unit),right=min(w,-w+(j+1-row*.5)*unit);
   const tile=(d,y)=>[point(a+d,left+d,y),point(c-d,left+d,y),point(c-d,right-d,y),point(a+d,right-d,y)];
   const base=tile(0,0),face=tile(.037,.026);
   b.quad(...face,colour,.76+.07*((j*5+row+i)%4));
   for(let k=0;k<4;k++){
    const n=(k+1)%4;
    b.quad(base[k],base[n],face[n],face[k],colour,k<2?.42:.86);
   }
  }
  b.masonry(19);
  // The low returns outside the track taper into the verge.
  for(const d of [-1,1]){
   const lip=(t,r=0)=>point(t,d*(w-.16)+r,.34-.08*t);
   const beam=t=>[point(t,d*(w-.16)-.16),lip(t,-.16),lip(t,.16),point(t,d*(w-.16)+.16)];
   const A=beam(0),B=beam(run-.12);
   for(let j=0;j<3;j++)b.quad(A[j],B[j],B[j+1],A[j+1],wood);
   b.quad(...A,wood);b.quad(...B.reverse(),wood);
   for(const t of [.42,run-.53]){
    const [X,Y,Z]=lip(t);
    b.brass(X,Y-.055,Z,.087,.069,.101,brass,8);
   }
  }
  return true;
 }
 const head=landing(start),tail=landing(end);
 for(let i=start;i<=end;i++){
  for(const d of [-1,1]){
   const [x,y,z]=rim(i,d*.96);
   b.post(x,-5,z,.31,.184,y+6.38,wood,8);
   b.brass(x,y+1.33,z,.265,.214,.21,brass,8);
   if((i===start||i===end||!(i%5))&&!nearRail(waters[id],x,-z,3.7)){
    b.post(x,y+1.52,z,.09,.068,1.04,wood,6);
    lit.glass(x,y+2.52,z,.27,.38,.69,'#ffe09b',8);
    lit.ember(x,y+2.8,z,4.13,1.06,id);
    b.hood(x,y+3.21,z,.54,.09,.3,'#295263',8);
   }
   if(i>=end)continue;
   const p=rim(i,d*.96),q=rim(i+1,d*.96);
   rail(up(p,-.41),up(q,-.41),.56,wood,.62);
   for(const h of [.52,1.2])rail(up(p,h),up(q,h),.136,h>1?honey:wood);
  }
  if(i===end)continue;
  const [X,S,Y,W]=path[i],[xx,ss,yy,ww]=path[i+1];
  deckSection(id,'footbridge'+X+'/'+S,X,S,Y,xx,ss,yy,W+ww+.62,-.19,.095);
  const a=rim(i,-1),z=rim(i,1),c=rim(i+1,-1),d=rim(i+1,1);
  const n=max(1,round(hypot(xx-X,ss-S)/.54));
  b.quad(up(a,-.16),up(z,-.16),up(d,-.16),up(c,-.16),wood);
  // Share the cut between boards. Each follows both rails through
  // the turn without a slit looking down into the soffit.
  let p=a,q=z;
  for(let j=0;j<n;j++){
   const u=between(a,c,(j+1)/n),v=between(z,d,(j+1)/n);
   pierBoards(b,u,v,q,p,i*7+j*17,1);
   p=u;q=v;
  }
  for(const [p,q] of [[a,c],[d,z]])b.quad(p,up(p,-.16),up(q,-.16),q,wood);
  if(i===start&&!head)b.quad(z,up(z,-.16),up(a,-.16),a,wood);
  if(i+1===end&&!tail)b.quad(c,up(c,-.16),up(d,-.16),d,wood);
 }
 o.add(b.mesh(sky.rock),lit.mesh(sky.bright));return o;
}
// The west foot of the Sound crossing is on a tiny offshore island.
// A packet landing serves it instead of a road over deep water.
function wrenPost(T,sky){
 const root=new T.Group(),b=facets(T,true),sign=signPainter(T,root,1,1);
 root.position.set(-22,0,130);
 const wood='#62303b',gold='#edab50',red='#ae4230',ink='#28425a';
 const shell=flightShell(0,'wren-pier',-22,-130,0);
 shell?.block(0,0,9,8,.74,1.26,'floor');
 const ridge=t=>.2+1.84*(1-t)**1.64;
 shell?.roof(0,0,3.61,3.49,4.86,ridge);
 b.masonry(19);
 b.box(0,.75,0,9,.39,8,wood);
 for(let i=0;i<20;i++)b.box(0,1.14,.4*i-3.8,8.99,.12,.39,i%3?'#cc8656':'#b66a47');
 for(const d of [-1,1]){
  b.box(d*2.78,4.54,0,.32,.37,7.1,red);
  b.box(0,4.41,2.79*d,7.04,.31,.34,wood);
  for(const t of [-1,1]){
   const x=d*2.78,z=t*2.78;
   b.drum(x,-5,z,.34,.19,9.74,red,9);
   b.drum(x,1.21,z,.367,.32,.44,ink,9);
   b.drum(x,1.65,z,.296,.25,.12,gold,9);
   timber(b,[x,3.35,z],[x-d*1.12,4.53,z],.24,wood);
   timber(b,[x,3.35,z],[x,4.53,z-t*1.12],.24,wood);
   b.drum(4.11*d,-5,t*3.62,.29,.21,6.97,wood,9);
   b.drum(4.11*d,1.965,t*3.62,.239,.23,.074,gold,8);
   timber(b,[x,4.49,z],[x,4.49,z+t*.63],.14,wood);
   harbourLamp(b,x,4.07,z+t*.53,.99);
   b.masonry(19);
   shell?.block(x,z,.41,.41,0,4.54);
  }
  const roof=(t,u,h=0)=>[d*3.61*t,4.86+ridge(t)+h,u*3.49];
  for(let i=0;i<6;i++){
   const u=i/6,v=(i+1)/6;
   b.inlay(roof(u,-1),roof(u,1),roof(v,1),roof(v,-1),14,0,u,1,v,'#9ce6db');
   b.quad(roof(u,-1,-.19),roof(v,-1,-.19),roof(v,1,-.19),roof(u,1,-.19),wood);
   for(const t of [-1,1]){
    b.inlay(roof(u,t),roof(v,t),roof(v,t,-.22),roof(u,t,-.22),46,u,0,v,1,red);
    if(i%2===0)timber(b,roof(u,-1,-.24),roof(u,1,-.24),.18,wood);
   }
  }
  timber(b,roof(1,-1,-.11),roof(1,1,-.11),.24,ink);
  b.box(d*1.91,1.2,.18,.8,.56,3.46,wood);
  b.box(d*1.91,1.76,.18,.91,.14,3.54,red);
  for(let j=0;j<3;j++){
   const z=j-.86,h=.46+.24*sin(5*j+d);
   b.box(d*1.91,1.9,z,.73,h,.83,'#d79149');
   b.box(d*1.91,1.893,z,.75,h+.026,.107,'#90313a');
   b.box(d*1.91,1.895,z,.094,h+.017,.86,'#90313a');
  }
 }
 b.masonry(0);
 timber(b,[0,6.91,-3.72],[0,6.91,3.72],.22,ink);
 lanternRoof(b,0,6.97,0,.91,1.76,'#388779');
 sign.sign('Wren Post',0,4.15,-2.987,3.43);sign.finish();
 for(const d of [-1,1])timber(b,[4.11,1.83,d*3.62],[6.13,2.02,.42+d*3.15],.062,'#c89251');
 root.add(b.mesh(sky.rock));
 const spin=[];
 hamlet(T,b,sky,root,spin,null,waters[0].book,1,331).skiff(6.13,.42);
 const boat=spin[0][0];boat.scale.setScalar(2.82);boat.rotation.y=PI/2;
 return root;
}
const crownForkSite={x:373,s:344.48};
function crownFork(T,sky){
 const group=new T.Group(),b=facets(T),light=facets(T),text=signPainter(T,group,1,2);
 const {x,s}=crownForkSite;
 group.position.set(x,localGround(0,x,s),-s);group.rotation.y=PI;
 b.masonry(38);b.drum(0,-1.73,0,1.12,.76,2.44,'#935d4e',8);
 b.masonry(19);
 b.post(0,.7,0,.33,.21,6.74,'#552e38',8);
 for(let j=0;j<2;j++){
  const d=j?1:-1,y=5.6-1.74*j,tone=j?'#245060':'#8c3434';
  b.box(1.21*d,y-.847,.38,7.61,1.694,.31,'#ca873e');
  b.tri([d*5,y-.86,.518],[d*5,y+.86,.518],[d*6.03,y,.518],tone);
  text.sign(j?'Saltglass Quay':'Plover Point',d*1.21,y,.58,7.3,0,tone);
 }
 b.masonry(0);
 b.brass(0,6.83,0,.64,.64,.18,'#efb24e',8);
 light.glass(0,7.01,0,.46,.58,.93,'#fff3af',8);light.ember(0,7.4,0,7,1.5,0);
 b.hood(0,7.94,0,.83,.12,.68,'#1d5662',8);
 b.brass(0,8.62,0,.17,.03,.72,'#f8c352',8);text.finish();
 group.add(b.mesh(sky.rock),light.mesh(sky.bright));return group;
}
function countryLanes(T,sky,scene){
 const root=new T.Group(),sheet=sky.terrain.uniforms.lanes;
 scene.add(root);let id=-1,sites=[];
 function load(next){
  sheet.value?.dispose();sheet.value=laneAtlas(T,next);id=next;
  root.traverse(o=>{
   o.geometry?.dispose();
   if(o.material?.userData.placards){o.material.map.dispose();o.material.dispose()}
  });
  root.clear();sites=[];
  root.add(streetFurniture(T,sky,region));
  const plan=postRoads[id];
  if(!id)sites.push({...crownForkSite,reach:176,build:()=>crownFork(T,sky)});
  if(!id)sites.push({x:-22,s:-130,reach:155,build:()=>wrenPost(T,sky)});
  for(const [i,[x,s]] of plan.lots.entries())sites.push({x,s,reach:193,build:()=>roadsideLot(T,sky,id,i)});
  for(const path of plan.paths)for(let i=0;i<path.length-1;i++)if(path[i][5]){
   const start=i;
   while(path[i][5])i++;
   const end=i,[x,s]=path[(start+end)>>1];
   sites.push({x,s,reach:182+3*(end-start),build:()=>packBridge(T,sky,id,path,start,end)});
  }
 }
 return ()=>{
  root.visible=!!g.bay;if(!root.visible)return;
  if(id!==region.id)load(region.id);
  const e=g.coast;
  if(!e)return;
  for(const p of sites){
   const d2=(p.x-e.x)**2+(p.s-e.s)**2,near=d2<p.reach**2;
   if(near&&!p.group){
    p.group=p.build();root.add(p.group);
    p.group.traverse(o=>{if(o.isMesh&&!o.userData.letters){o.layers.enable(1);o.layers.enable(2)}});
   }
   if(p.group)p.group.visible=near;
   if(near)blendScenery(p.group,ramp(p.reach,p.reach-66,sqrt(d2)));
  }
 };
}
