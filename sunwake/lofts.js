// Each address keeps a working wall, a window seat and a street door.
// The quay's named merchants also have a delivery door on the wharf.
function shopLayout(n,seed,quay){
 const trade=n%4;
 return {trade,working:seed&4?1:-1,delivery:quay||seed%5===0,
  halfDoor:quay?1.26:[.82,1.08,1.16,.92][trade]+.07*(seed%3),
  curve:[2,4,2,6][(trade+(seed>>>7))%4],cloth:seed%3!==1};
}

// The long party wall is a piece of the building, with real depth on
// both sides. Fit a different workshop into it for each trade.
function workshop(b,side){
 const {A,B,H,trim,walls,lights,plaster,wood,oak,accent,awning,glaze,paper,at,box,plan}=b;
 const {trade}=plan;
 const face=(u,y,z)=>at(u,y,side*(B-z));
 const bar=(u,y,z,w,h,l,col,m=trim)=>box(u,y,side*(B-z),w,h,l,col,m);
 const rod=(p,q,r,col)=>timber(trim,face(...p),face(...q),r,col);
 const R=A-.9;
 walls.masonry(11+trade);
 bar(0,.018,.036,2*A-.24,H-.02,.13,plaster,walls);
 walls.masonry(0);
 trim.masonry(19);
 bar(0,.1,-.057,2*A,.62,.13,wood);
 bar(0,H-.56,-.069,2*A,.14,.16,wood);
 for(const side of [-1,1]){
  const x=side*(R+.14);
  bar(x,.08,-.057,.14,H-.14,.16,wood);
  rod([x,H-1.48,-.08],[x-side*.92,H-.51,-.08],.104,wood);
 }
 trim.masonry(0);
 // The flue tapers up the outer wall, over an arched brick bread oven.
 if(trade===2){
  trim.masonry(38);
  bar(0,.07,-.21,1.78,2.05,.51,'#a36d57');
  for(const d of [-1,1])rod([d*.71,2.05,-.21],[d*.24,3.19,-.21],.33,'#cb9370');
  bar(0,1.97,-.18,.59,H-1.97,.48,'#a36d57');
  bar(0,.104,.41,1.98,1.866,.61,'#ac6753');
  trim.masonry(0);
  bar(0,.69,.729,1.26,.88,.062,'#3e2530');
  bar(0,.6,.52,2.18,.125,.85,'#603342');
  bar(0,1.97,.39,2.24,.14,.86,wood);
  bar(0,2.11,.33,1.64,.88,.59,plaster);
  bar(0,2.99,.27,1.21,1.36,.48,plaster);
  const arch=Array.from({length:12},(_,k)=>face(.72*cos(k*PI/11),1.05+.81*.72*sin(k*PI/11),.781));
  moulding(trim,arch,2,.207,j=>j%2?'#d68e5d':'#f0c082');
  for(let i=-3;i<=3;i++){
   const u=.136*i;
   lights.tri(face(u-.068,.731,.788),face(u+.068,.731,.788),face(u-.037,1.18-.034*i*i+.14*cos(i*4),.788),i%2?'#ffab46':'#fa5531');
  }
  lights.ember(...face(0,1.18,1.04),3.43,.93,-1,0);
  for(let i=-1;i<=1;i++)trim.stone(...face(i*.41,2.115,.51),.196,.27,i?'#e99544':'#ffc164',8);
  return;
 }
 if(trade===1){
  // Upholstered settle, tea table and a cluster of low silk pendant lamps.
  bar(0,.15,.48,2*R,.56,.75,wood);
  bar(0,.69,.5,2*R+.03,.15,.76,awning);
  bar(0,.83,.18,2*R,.71,.18,accent);
  bar(0,1.53,.174,2*R+.027,.047,.217,oak);
  bar(0,.658,.835,2*R+.028,.048,.083,glaze);
  for(const k of [-1,0,1]){
   const x=k*R*.657;
   trim.inlay(face(x-.317*R,1.491,.281),face(x+.317*R,1.491,.281),
    face(x+.317*R,.883,.281),face(x-.317*R,.883,.281),6);
  }
  for(let i=-1;i<=1;i++){
   const x=i*.61,top=3.11+.24*abs(i);
   rod([x,H,.54],[x,top,.54],.027,wood);
   trim.brass(...face(x,top-.47,.54),.189,.208,.51,wood,8);
   lights.glass(...face(x,top-.424,.54),.237,.264,.399,i?paper:glaze,10);
   bar(i*.54,1.86,.237,.49,.7,.091,wood);
   trim.inlay(face(i*.54-.21,2.51,.292),face(i*.54+.21,2.51,.292),face(i*.54+.21,1.91,.292),face(i*.54-.21,1.91,.292),i?13:6);
  }
  lights.ember(...face(0,2.88,.83),3.51,.9,-1,0);
  trim.post(...face(0,.13,1.18),.23,.12,.847,wood,8);
  trim.post(...face(0,.97,1.18),.511,.536,.1,oak,16);
  goods(trim,lights,...face(0,1.08,1.18),.49,1,1);
  return;
 }
 // Post-office pigeonholes or library stacks. The rails and ladder cast
 // shadows across the cupboard, parcels and spines.
 const post=trade===0,top=post?2.48:3.91;
 trim.masonry(19);
 bar(0,.15,.243,2*R,top-.17,.302,wood);
 bar(0,top,.304,2*R+.14,.13,.489,oak);
 for(const k of [-1,0,1])bar(k*R,.15,.4,.094,top-.15,.173,wood);
 trim.masonry(0);
 for(let i=0;i<(post?2:3);i++){
  const y=.22+i*(post?1.117:1.219);
  for(const k of [-1,0]){
   const p=(u,h)=>face((u+k)*R,y+h,.402);
   if(i===0){
    const leaves=max(2,round(R/1.17));
    for(let j=0;j<leaves;j++){
     const a=.032+j*.936/leaves,c=.032+(j+1)*.936/leaves;
     cabinetDoor(trim,p(a,1.08),p(c,1.08),p(c,0),p(a,0),post?0:3);
     const handle=(k+(j%2?a:c))*R+(j%2?.111:-.111);
     trim.brass(...face(handle,.748,.435),.069,.061,.093,'#e6ac55',7);
    }
   }else trim.inlay(p(.031,post?1.09:1.18),p(.969,post?1.09:1.18),p(.969,0),p(.031,0),post?2:3,0,0,1,post?.33:.49);
  }
  bar(0,y-.069,.389,2*R+.059,.08,.289,oak);
 }
 if(post){
  for(let i=-1;i<=1;i++){
   const height=i?.38:.59;
   bar(i*.603,top+.137,.305,.53,height,.427,i?'#cd8352':accent);
   bar(i*.603,top+.137,.527,.082,height+.013,.036,paper);
  }
 }else{
  const x=plan.cloth?.42:-.42;
  const rail=(d,t)=>[x+d*.255,mix(.144,3.75,t),mix(1.09,.554,t)];
  for(const d of [-1,1])rod(rail(d,0),rail(d,1),.061,oak);
  for(let j=1;j<10;j++)rod(rail(-1,j/10),rail(1,j/10),.042,'#f3b564');
 }
}

// Faceted bay with a folded standing-seam cap and carved knee braces.
// Its lower apron doubles as an indoor window seat. The lights are open.
function gardenBay(b,side,panel){
 const {A,B,H,trim,walls,wood,plaster,accent,glaze,tile,at,box,grove,plan}=b;
 const R=A-.57,low=1.02,high=3.18,cap=3.91;
 const p=(x,y,z)=>at(x,y,side*(B+z));
 const rod=(a,c,w,col)=>timber(trim,p(...a),p(...c),w,col);
 walls.masonry(11+plan.trade);
 for(const d of [-1,1])box(d*(A-.304),0,side*B,.49,H,.12,plaster,walls);
 box(0,high,side*B,2*R+.032,H-high,.138,plaster,walls);
 for(const d of [-1,1])panel?.(p(d*R,0,0),p(d*A,0,0),p(0,H,0)[1]);
 panel?.(p(-R,high,0),p(R,high,0),p(0,H,0)[1]);
 panel?.(p(-R,0,-.127),p(R,0,-.127),p(0,low,0)[1],.547);
 walls.masonry(0);
 trim.masonry(19);
 box(0,.094,side*(B-.127),2*R,low-.094,.547,wood);
 box(0,low-.13,side*(B-.18),2*R+.09,.157,.648,accent);
 const rim=[[-R,0],[-.65*R,.43],[.65*R,.43],[R,0]];
 for(let i=0;i<4;i++){
  const [x,z]=rim[i];
  rod([x,.36,z],[x,high,z],.126,wood);
  panel?.(p(x-.063,.36,z),p(x+.063,.36,z),p(x,high,z)[1],.126);
  if(i===3)continue;
  const [u,t]=rim[i+1];
  const left=(y,s=0)=>p(x*(1-.27*s),y,mix(z,-.069,s));
  const right=(y,s=0)=>p(u*(1-.27*s),y,mix(t,-.069,s));
  trim.inlay(left(low),right(low),right(.33),left(.33),13);
  panel?.(left(.33),right(.33),left(low+.0645)[1]);
  panel?.(left(2.733),right(2.733),left(2.787)[1],.054);
  panel?.(left(high-.0645),right(high-.0645),left(high+.0645)[1]);
  trim.masonry(89);
  trim.quad(left(high),right(high),right(cap,1),left(cap,1),tile);
  rod([x,high+.05,z+.037],[x*.73,cap,-.03],.051,glaze);
  trim.masonry(19);
 }
 for(const y of [.31,low,2.76,high])moulding(trim,rim.map(([x,z])=>p(x,y,z)),1,y===2.76?.054:.129,wood);
 for(const d of [-1,1]){
  const x=d*.56*R;
  rod([x,.81,0],[x,low,.41],.127,wood);
  rod([x,low,.43],[x,high,.43],.076,accent);
  panel?.(p(x-.038,low,.43),p(x+.038,low,.43),p(x,high,.43)[1],.076);
  grove.flowers(...p(x,1.059,.405),.39);
 }
 trim.masonry(0);
}

const hallHeight=4.52,hallCeiling=hallHeight-.07;
function hallDeck(t,lot){return t.ground+townScale*((t.ground?.09:1.01)+lot.y)}
function makeArcade(lot,base,materials,palette,variant,frontage,seed,shell){
 const {walls,trim,lights,grove}=materials;
 const {wood,plaster,tile,awning,paper,glaze,accent}=palette;
 const {d,width,depth}=lot,A=depth/2,B=width/2,H=hallHeight;
 const plan=shopLayout(variant,seed,!!frontage.width),floor='#a95e41',oak='#c88753';
 const at=(x,y,z)=>[d*(A+x),base+y,z];
 const panel=shell?.panels(-d*A);
 // A shaded light at the street-side jamb washes the shop threshold.
 lights.wash(...at(-A-.49,H-.33,(variant%2?1:-1)*(B-.5)),-H*1.23,.93);
 const box=(x,y,z,w,h,l,color,mesh=trim)=>mesh.box(...at(x,y,z),w,h,l,color,y+h===H?'open':'top');
 const beam=(a,b,r,col=wood)=>timber(trim,at(...a),at(...b),r,col);
 // Sun-warmed boards, a woven mat with a compass rose, exposed rafters.
 box(0,-.033,0,depth+.13,.102,width+.15,floor,walls);
 trim.masonry(19);
 const board=(width-.052)/11;
 for(let k=0;k<11;k++){
  // End the boards just inside the plaster on all four sides.
  box(0,.066,board*(k-5),depth-.052,.036,board-.012,k%3===1?'#d48b54':'#bf754e');
 }
 trim.masonry(0);
 const rug=variant%2?accent:tile;
 box(0,.103,0,depth*.77,.009,2.23,rug);
 box(0,.112,0,depth*.72,.007,2.04,paper);
 box(0,.119,0,depth*.695,.007,1.96,rug);
 const run=.346*depth;
 trim.inlay(at(-run,.131,-.974),at(run,.131,-.974),at(run,.131,.974),at(-run,.131,.974),6);
 // The solid part below the upper room starts at H-.07. Give the
 // visible lining its own underside, clear of the slab at H.
 walls.masonry(19);
 walls.quad(at(-A,hallCeiling,-B),at(-A,hallCeiling,B),at(A,hallCeiling,B),at(A,hallCeiling,-B),'#994f3d');
 walls.masonry(0);
 trim.masonry(19);
 for(let i=-2;i<=2;i++)box(i*depth*.22,H-.175,0,.15,.187,width+.07,wood);
 trim.masonry(0);
 const b={A,B,H,trim,walls,lights,plaster,wood,oak,accent,awning,tile,glaze,paper,at,box,plan,grove};
 for(const side of [-1,1]){
  for(const end of [-1,1]){
   const insetX=.46,insetZ=.49,x=side*(A-insetX),z=end*(B-insetZ);
   walls.masonry(11+plan.trade);
   box(side*(A-.118),0,end*(B-.118),.224,H,.224,plaster,walls);
   walls.masonry(0);
   trim.masonry(19);
   box(side*(A-.095),0,end*(B-.09),.224,H,.22,wood);
   shell?.block(d*side*(A-.11),end*(B-.11),.24,.24,base,base+H);
   box(x,.1,z,1.04,.46,1.07,wood);
   box(x,.54,z,1.09,.133,1.09,accent);
   // The bay plaster stands .06 outside the wall. Wrap it with a
   // projecting timber capital, including the ledge visible from below.
   const lip=.14;
   trim.box(...at(x,H-.62,z),2*(insetX+lip),.61,2*(insetZ+lip),wood,'both');
   if(end===plan.working){trim.masonry(0);continue}
   box(side*(A-.64),.13,end*(B-.82),.16,H-.17,.16,wood);
   const lx=side*(A-.57),lz=end*(B-1.19);
   beam([lx,2.72,lz],[lx,hallCeiling+.025,lz],.035);
   trim.masonry(0);
   lights.ember(...at(lx,2.51,lz),3.49,.89,-1,end===side?1:0);
   lights.glass(...at(lx,2.33,lz),.161,.22,.37,glaze,8);
   trim.hood(...at(lx,2.7,lz),.23,.147,.12,awning,8);
   trim.brass(...at(lx,2.26,lz),.085,.16,.083,wood,8);
  }
  if(side===plan.working){
   workshop(b,side);
   // Keep the workbench solid behind the counter.
   shell?.block(0,side*(B-.036),depth,.13,base,base+H);
   if(plan.trade===2){
    shell?.block(0,side*(B-.148),1.98,1.24,base+.08,base+2.09);
    shell?.block(0,side*(B-.32),1.5,.54,base+2.09,base+H);
   }else if(plan.trade!==1){
    shell?.block(0,side*(B-.26),depth-1.8,.412,base+.15,base+(plan.trade===0?2.61:4.04));
   }
  }else gardenBay(b,side,panel);
  if(side===1&&!plan.delivery){
   // A pair of working windows above a potting ledge or serving hatch.
   // An unequal split keeps the meeting stile away from the room centre.
   const divide=(plan.cloth?1:-1)*B*.23;
   for(const half of [-1,1]){
    const span=B-.19-divide*half,center=divide+half*span*.5;
    const pane=(u,h,z)=>at(A+z,h,u+center);
    casement(walls,trim,lights,pane,span,H,plaster,wood,accent,half>0?2:1,false,
     plan.trade===1?awning:null,panel,11+plan.trade);
    if(plan.cloth)grove.flowers(...pane(0,1.04,.23),.49);
   }
   trim.masonry(19);
   box(A,.08,divide,.28,H-.18,.16,wood);
   box(A+.08,.71,0,.69,.127,width-.15,wood);
   for(const k of [-1,1])beam([A,.25,k*.61*B],[A+.38,.76,k*.61*B],.09);
   trim.masonry(0);
   continue;
  }
  {
   const span=side<0?plan.halfDoor:min(1.06,plan.halfDoor);
   const leaf=B-span-.115;
   for(const edge of [-1,1]){
    const p=edge*(span+leaf*.5);
    const pane=(u,h,z)=>at(side*(A+z),h,p+u);
    casement(walls,trim,lights,pane,leaf,H,plaster,wood,accent,(variant+1)%3,false,null,panel,11+plan.trade);
    trim.masonry(19);
    box(side*(A-.092),.02,p,.34,.62,leaf+.029,wood);
    const half=leaf*.441;
    trim.inlay(pane(-half,.59,.09),pane(half,.59,.09),pane(half,.087,.09),pane(-half,.087,.09),plan.trade===3?3:13,0,0,1,.47);
    box(side*(A+.142),.82,p,.52,.138,leaf*.958,accent);
    if(side<0){
     grove.flowers(...pane(0,1.04,.34),.54);
     // Hinged, open café shutters fold against the casing.
     if(plan.cloth&&leaf>1.19){
      for(const k of [-1,1]){
       const slat=(u,y)=>pane(k*(leaf*.37+u),y,.19+u*.825);
       trim.inlay(slat(0,2.89),slat(.24,2.89),slat(.24,1.07),slat(0,1.07),47,0,0,1,1,accent);
       for(const y of [1.31,2.71])timber(trim,slat(0,y),slat(.24,y),.049,wood);
      }
     }
    }
   }
   const arch=(u,k,h=0)=>at(side*(A+k),H-.44-(plan.curve===2?.98:.67)*(u/span)**plan.curve+h,u);
   const frame=[],edging=[];
   for(let j=0;j<=10;j++){
    const a=span*(j/5-1),b=span*((j+1)/5-1);
    frame.push(arch(a,.012));edging.push(arch(a,.098,.068));
    if(j===10)break;
    const top=u=>at(side*A,H,u);
    walls.masonry(11+variant%4);walls.quad(arch(a,0),arch(b,0),top(b),top(a),plaster);walls.masonry(0);
   }
   panel?.arch(frame,base+H,.0725);
   moulding(trim,frame,0,.145,wood);
   trim.masonry(89);
   moulding(trim,edging,0,.048,glaze);
   trim.masonry(0);
   for(const s of [-1,1]){
    const p=at(side*A,0,s*span);
    shell?.block(d*side*A,s*span,.212,.212,base,base+H-1.01);
    trim.post(...p,.106,.099,H-1.01,wood,8);
    p[1]+=H-1.41;trim.brass(...p,.13,.13,.107,oak,6);
   }
   if(side>0||!frontage.width){
    const pearl=(a,k)=>at(side*(A+.128),H-.22+k,a);
    lights.ember(...pearl(0,0),2.82,.92,-1,0);
    lights.quad(pearl(-.16,0),pearl(0,.16),pearl(.16,0),pearl(0,-.16),glaze);
   }
  }
  // Keep the top seam below the enamel and the scallops above the bracket.
  if(side<0){
   const {seam,edge,hem}=frontage;
   const reach=1.74+(plan.trade===1?.31:0); // Shelter the full projecting sign and its arm.
   const bolt=landHash(seed,variant);
   const sail=(i,t)=>at(side*(A+mix(.16,reach,t)),mix(seam,edge,t),(i-4)*width/8);
   for(let i=0;i<8;i++){
    const color=plan.cloth?i%2?paper:awning:i===0||i===7?accent:awning;
    const exposure=.8*bolt+.2*landHash(seed,i);
    trim.canvas(sail(i,0),sail(i+1,0),sail(i+1,1),sail(i,1),color,exposure);
    const drop=(q,h)=>at(side*(A+reach+.054*h),edge-h,(i+q-4)*width/8);
    for(let j=0;j<4;j++){
     const scallop=q=>drop(q,(edge-hem)*.5*(1+sqrt(max(0,1-(2*q-1)**2))));
     trim.hem(drop(j/4,0),drop((j+1)/4,0),scallop((j+1)/4),scallop(j/4),color,exposure,j/4,(j+1)/4);
    }
   }
  }
 }
}

// In a village the paper flies at the scale of a letter. Rotate the
// aircraft's coordinates into each lot, including the angled market stalls.
function roomAt(e){
 let nearest=null,dist=16;
 for(const t of region.towns){
  const dx=e.x-t.x,ds=e.s-t.s;
  if(dx*dx+ds*ds>137*137)continue;
  const X=dx*t.cs-ds*t.sn,Z=-dx*t.sn-ds*t.cs;
  for(const lot of t.lots){
   const a=X-townScale*lot.x,b=Z-townScale*lot.z;
   if(abs(a)>20||abs(b)>20)continue;
   const cs=cos(lot.angle),sn=sin(lot.angle);
   const x=a*cs+b*sn,z=b*cs-a*sn;
   const A=townScale*lot.depth/2,B=townScale*lot.width/2;
   const edge=hypot(max(0,abs(x)-A),max(0,abs(z)-B)),deck=hallDeck(t,lot);
   const distance=hypot(edge,max(0,e.y-deck-townScale*hallHeight));
   if(distance>=dist)continue;
   dist=distance;
   const inside=edge<.32,low=e.y<deck+townScale*hallHeight+.34;
   const scale=ramp(14,1.25,distance);
   nearest={t,lot,x,z,A,B,cs,sn,edge,deck,low,inside,scale};
  }
 }
 return nearest;
}
