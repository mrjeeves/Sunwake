// Addressed decoration. No dependency on visit order, the viewer's device,
// a shared random stream, or the sequence of calls to the landscape builder.
function addressSeed(zone,address,parcel,level=0,side=0){
 let n=0x492bd27;
 for(const k of [zone+1,address,parcel+1,level+1,side+1]){
  n=Math.imul(n^k,0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);
 }
 return (n^(n>>>16))>>>0;
}
// Local wall basis: u runs to the right, v up, w out onto the street.
// Carve a real aperture. Behind it is the same room from either side.
function casement(b,trim,lit,point,span,height,plaster,oak,accent,kind,open,cloth,panel,finish=11,latched=false){
 const R=height,H=R*.75,low=open?.058*R:.216*R;
 const W=span*.5,r=min(W*.77,R*(open?.374:.302)),rise=kind?min(r*.77,R*.21):0;
 const q=.026*R,bow=kind===2?1.38:.5;
 const pt=(u,v,w=0)=>point(u,v,w);
 // Both a low balcony door and a high window have solid surrounds.
 // Survey the plaster as we draw it, including each facet of the arch.
 const face=(x,X,y,Y,top,edge)=>{
  const a=pt(x,y),c=pt(X,Y),d=pt(X,top);
  b.quad(a,c,d,pt(x,top),plaster);
  if(edge){
   if(!edge.length)edge.push(a);
   edge.push(c);
  }else panel?.(a,c,d[1]);
 };
 b.masonry(finish);
 face(-W,-r,0,0,R);face(r,W,0,0,R);
 face(-r,r,0,0,low);
 const lip=(u,t=0)=>H+rise*(pow(max(0,1-u*u),bow)-.45)+t;
 const n=kind?8:1,edge=kind&&panel?[]:null;
 for(let i=0;i<n;i++){
  const a=2*i/n-1,c=a+2/n;
  const A=lip(a),B=lip(c);
  face(a*r,c*r,A,B,R,edge);
  trim.masonry(19);
  trim.quad(pt(a*r,A,-2*q),pt(c*r,B,-2*q),pt(c*r,B,q),pt(a*r,A,q),oak);
  trim.masonry(trim===b?finish:0);
  trim.inlay(pt(a*r,A,q),pt(c*r,B,q),pt(c*(r+q),B+1.42*q,q),pt(a*(r+q),A+1.42*q,q),46,i/n,0,(i+1)/n,1,accent);
 }
 if(edge)panel.arch(edge,pt(0,R)[1]);
 b.masonry(0);
 if(kind&&open){
  const v=lip(0),C='#d99759';
  trim.masonry(89);
  trim.quad(pt(-.63*q,v+.07*q,1.31*q),pt(.63*q,v+.07*q,1.31*q),
   pt(1.17*q,v+2.53*q,1.02*q),pt(-1.17*q,v+2.53*q,1.02*q),C);
  trim.quad(pt(0,v+.21*q,1.57*q),pt(.617*q,v+1.35*q,1.57*q),
   pt(0,v+2.33*q,1.57*q),pt(-.617*q,v+1.35*q,1.57*q),'#ffea9d');
  trim.masonry(0);
 }
 for(const s of [-1,1]){
  const u=s*r,top=lip(s);
  trim.masonry(19);
  trim.quad(pt(u,low,q),pt(u,top,q),pt(u,top,-2*q),pt(u,low,-2*q),oak);
  trim.masonry(0);
  trim.inlay(pt(u,low,q),pt(u+s*q,low,q),pt(u+s*q,top+q*1.42,q),pt(u,top,q),47,0,0,1,1,oak);
  if(cloth){
   const edge=(f,d)=>pt(s*min(W-.05*q,r*(.65+.33*sin(f*2.55))+d),mix(low,top,f),-q*2.5-.06*R*f*f);
   for(let j=0;j<4;j++){
    const a=j/4,c=a+.25;
    trim.canvas(edge(a,0),edge(c,0),edge(c,r*.43),edge(a,r*.43),cloth,.43,a,c);
   }
  }
 }
 // End each sill inside its own opening's bay, even in narrow pairs.
 const w=min(r+.078*R,W-.012);
 trim.masonry(19);
 trim.quad(pt(-w,low,-2*q),pt(w,low,-2*q),pt(w,low,3*q),pt(-w,low,3*q),oak);
 // Keep the top continuous. Take a small uneven bite out of one exposed toe.
 const a=pt(-w,low,3*q),c=pt(w,low,3*q),bottom=low-q*1.62;
 const nick=landHash(round(73*a[0]+23*a[2]),round(a[1]*31));
 const left=q*max(0,1-3*nick),right=q*max(0,3*nick-2);
 const A=pt(-w+left,bottom,3*q),C=pt(w-right,bottom,3*q);
 trim.quad(a,c,C,A,accent);
 if(left)trim.tri(a,A,pt(-w,bottom+.83*left,3*q),accent);
 if(right)trim.tri(c,pt(w,bottom+.69*right,3*q),C,accent);
 trim.masonry(0);
 if(latched){
  // Opaque split shutters, a brass bar and a wax clasp, readable from
  // inside too. Match the opening's own arch, including pointed lights.
  const count=kind?n:6,mid=mix(low,H,.49);
  trim.masonry(19);
  for(let i=0;i<count;i++){
   const u=2*i/count-1,v=u+2/count;
   const shade=i%2?'#a33a32':'#812837';
   trim.quad(pt(u*r,low),pt(v*r,low),pt(v*r,lip(v)),pt(u*r,lip(u)),shade);
  }
  trim.masonry(0);
  for(const sign of [1,-1]){
   const f=sign*q*.62,d=min(.43*r,.141*R);
   trim.masonry(89);
   const strip=(x,X,y,Y,col,layer)=>trim.quad(pt(x,y,f*layer),pt(X,y,f*layer),pt(X,Y,f*layer),pt(x,Y,f*layer),col);
   strip(-.046*r,.046*r,low,lip(0),'#53223a',.4);
   // Paired iron hinges with a warm rivet at the tip.
   for(const side of [-1,1])for(const y of [mix(low,lip(1),.13),mix(low,lip(1),.87)]){
    const x=side*r;
    trim.quad(pt(x,y-.064*d,f*.5),pt(x*.57,y-.11*d,f*.5),pt(x*.57,y+.11*d,f*.5),pt(x,y+.064*d,f*.5),'#472636');
    strip(.59*x,.65*x,y-.07*d,y+.07*d,'#edb369',.83);
   }
   strip(-r,r,mid-d*.34,mid+d*.34,'#522233',.75);
   strip(-r,r,mid-d*.19,mid+d*.19,'#ffc46b',1);
   const seal=(radius,z,color)=>lit.quad(pt(-radius,mid,f*z),pt(0,mid+radius,f*z),pt(radius,mid,f*z),pt(0,mid-radius,f*z),color);
   seal(d,1.32,'#ffcf71');seal(d*.68,1.59,'#8a2e29');
   strip(-d*.31,d*.31,mid-d*.11,mid+d*.11,'#fff1c7',1.94);
   trim.masonry(0);
  }
 }else if(!open&&!kind){
  // The sash is raised. The entire middle is clear.
  trim.masonry(19);
  timber(trim,pt(-r,R*.677),pt(r,R*.677),q*.71,oak,q*.71,false);
  trim.masonry(0);
  const y=R*.677,h=q*.355;
  panel?.(pt(-r,y-h),pt(r,y-h),pt(0,y+h)[1],2*h);
 }
}
// Reserve the entire roof skirt in street coordinates, including
// angled shop plots. Keep the survey local to this group of houses.
function turretSurvey(lots){
 const caps=[];
 return (lot,u,v,r)=>{
  const a=lot.angle||0,c=cos(a),s=sin(a);
  const x=lot.x+c*u-s*v,z=lot.z+s*u+c*v;
  if(caps.some(p=>hypot(x-p.x,z-p.z)<p.r+r))return false;
  for(const p of lots){
   if(p===lot)continue;
   const angle=p.angle||0,dx=x-p.x,dz=z-p.z;
   const X=abs(dx*cos(angle)+dz*sin(angle))-(p.w||p.depth)*.5;
   const Z=abs(dz*cos(angle)-dx*sin(angle))-(p.width||p.depth)*.5;
   if(hypot(max(0,X-.65),max(0,Z-.54))<r)return false;
  }
  caps.push({x,z,r});return true;
 };
}
// One set of building dimensions yields the rooms, stepped exterior,
// balconies, lighting and the geometry visible through open windows.
function tenement(b,trim,lit,plants,spec){
 const {x,y,z,w,l,h,rows,front,id,seed,oak,wall,trimColor:paint,roof,shop,inn}=spec;
 const dice=random(seed),A=w/2,B=l/2;
 const {shell,cx=x,cz=z}=spec;
 const panel=shell?.panels(cx-x,cz-z);
 const theme=[0,1,2,3,4,4,1,5,0,2][id];
 const form=(floor(dice()*5)+theme)%5,hand=dice()>.5?1:-1;
 const lantern=glazes[id];
 const colour=code=>'#'+code.toString(16).padStart(6,'0');
 const brass='#efaa52',pine='#27716c',plum='#ac394a',linen='#ffdb96';
 const fabric=[pine,plum,roof,paint,'#434773'];
 // A separate address stream keeps alterations independent of shop layout.
 const joinery=addressSeed(id,seed,9),rail=joinery%3;
 const wash=['#aac9ba','#dc9374','#e1b57e','#c5b6ca','#f4dfbb'][(joinery>>>8)%5];
 const tower=!inn&&(form===3||form===4&&rows>2);
 const turretSide=front%2?[front===1?1:-1,hand]:[hand,front===0?1:-1];
 for(let j=0;j<rows;j++){
  const wall=!inn&&(joinery&8)&&j>=floor(rows*.5)?wash:spec.wall;
  const base=y+h*j,level=random(addressSeed(id,seed,0,j));
  const occupied=inn||level()>.195;
  const glaze=level()<.23?1:0,shade=fabric[floor(level()*fabric.length)];
  const setback=!inn&&j>0&&form===2?.19*h:0;
  const cut=!inn&&j>0&&form===1?.17*h:0;
  const a=A-setback,c=B-cut;
  const rounding=min(a,c)*[.13,.29,.21,.14,.34][form];
  const beam=level()<.75?oak:paint;
  const slab=(v,f,tint)=>{
   const pts=[];
   for(let i=0;i<4;i++){
    const cx=i===0||i===3?1:-1,cz=i<2?1:-1;
    for(let k=0;k<=3;k++){
     const u=PI*.5*(i+k/3);
     pts.push([x+cx*(a-rounding)+(rounding+f)*cos(u),v,z+cz*(c-rounding)+(rounding+f)*sin(u)]);
    }
   }
   for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length],V=.068*h;
    const P=[p[0],v+V,p[2]],Q=[q[0],v+V,q[2]];
    trim.masonry(19);
    trim.quad(p,P,Q,q,tint);
    trim.tri([x,v+V,z],Q,P,'#bf724b');
    trim.masonry(glaze?18:17);
    trim.tri([x,v,z],p,q,oak);trim.masonry(0);
   }
  };
  // Cap stepped terraces as well as the first row of shop arches.
  if(!inn&&j===1&&(cut||setback)){
   trim.block(19,x,base-.058*h,z,w+.038*h,.057*h,l+.038*h,oak);
  }
  slab(base,.041*h,beam);
  // Keep the overhanging terrace on the setback floor solid as well.
  const lip=j===1&&(cut||setback);
  shell?.block(cx,cz,2*(lip?A:a),2*(lip?B:c),base-(lip?.058*h:0),base+.068*h,'floor');
  if(j===rows-1)shell?.block(cx,cz,2*a,2*c,base+.932*h,base+h,'floor');
  if(j===rows-1)slab(base+h*.932,.06*h,oak);
  const p=base+.068*h,R=h*(j===rows-1?.864:.932);
  for(let k=0;k<4;k++){
   const fx=[0,1,0,-1][k],fz=[1,0,-1,0][k],side=k%2;
   const facing=k===front,back=(k+2)%4===front;
   const span=(side?c:a)-rounding,D=side?a:c;
   const roll=random(addressSeed(id,seed,0,j,k));
   const pt=(u,v,t=0)=>[x+u*fz+(D+t)*fx,p+v,z-u*fx+(D+t)*fz];
   const block=(u,v,t,W,H,L,hue,cap)=>{
    trim.masonry(19);
    trim.box(...pt(u,v,t),side?L:W,H,side?W:L,hue,cap);
    trim.masonry(0);
   };
   // Curved masonry returns are part of the footprint, not a painted outline.
   const curve=(i,v)=>pt(span+rounding*sin(i*PI/6),v,rounding*(cos(i*PI/6)-1));
   b.masonry(shop+11);
   for(let i=0;i<3;i++){
    const a=curve(i,0),b2=curve(i+1,0);
    b.quad(a,b2,curve(i+1,R),curve(i,R),wall);
    panel?.(a,b2,p+R);
   }
   b.masonry(0);
   // The inn's adjoining wings meet at different storeys. Keep the
   // party walls solid where a window would open inside another roof.
   if(spec.partyWall?.(fx,j)){
    b.masonry(11+shop);
    b.quad(pt(-span,0),pt(span,0),pt(span,R),pt(-span,R),wall);
    b.masonry(0);
    panel?.(pt(-span,0),pt(span,0),p+R);
    continue;
   }
   if(j===0&&k===spec.gallery?.face){
    // Cut the gallery door into the storey before choosing shutters,
    // balconies or sconces. Each threshold meets the shared deck.
    const u=(z-spec.gallery.z)*fx,r=.855;
    b.masonry(11+shop);
    b.quad(pt(-span,0),pt(u-r,0),pt(u-r,R),pt(-span,R),wall);
    b.quad(pt(u+r,0),pt(span,0),pt(span,R),pt(u+r,R),wall);
    b.quad(pt(u-r,2.25),pt(u+r,2.25),pt(u+r,R),pt(u-r,R),wall);
    panel?.(pt(-span,0),pt(u-r+.079,0),p+R);
    panel?.(pt(u+r-.079,0),pt(span,0),p+R);
    panel?.(pt(u-r,2.213),pt(u+r,2.213),p+R,.29);
    b.masonry(0);
    for(const d of [-1,1])block(u+d*r,0,0,.158,2.286,.268,oak);
    block(u,2.213,0,1.93,.156,.29,oak);
    continue;
   }
   const deck=inn?(facing||back)&&j===(w>14?1:0):facing&&((j+form)%3===1||form===2&&j===0);
   // Keep a second way out on each storey, even for narrow rooms.
   const barredSide=(front+1+2*(j%2))%4;
   const blind=!facing&&roll()<(back?.18:.29)&&!deck&&(back||k===barredSide);
   // Blind and shuttered faces need just one solid span between returns.
   const latched=!blind&&!deck&&!facing&&k===barredSide&&addressSeed(id,seed,7,j,k)%3!==0;
   if(blind||latched)panel?.(pt(-span,0),pt(span,0),p+R,.14,latched?'shutter':'wall');
   const n=blind?0:inn?min(4,max(1,round(span/h+roll()*1.6))):span<h*.78?1:1+floor(roll()*(facing?2.66:1.94));
   const arch=theme===4?2:theme===5||form===4||roll()<.46?1:0;
   // Use the address and occupancy already chosen for this floor.
   // Pick out the plaster beneath a cornice or balcony, including the
   // quieter rear elevations. No extra walls or per-building draws.
   if(deck||j===rows-1||blind&&j===0){
    const reach=deck?-1.33*h:-1.76*h;
    const u=deck?0:span*.55*hand;
    lit.wash(...pt(u,deck?-.05*h:R-.04*h,.174*h),reach,occupied?.74:.42,id,glaze);
   }
   if(!n){
    b.masonry(11+shop);b.quad(pt(-span,0),pt(span,0),pt(span,R),pt(-span,R),wall);b.masonry(0);
    if(roll()>.32){
     trim.masonry(19);
     timber(trim,pt(-span,0,.022),pt(span,R,.022),.038*h,beam);
     trim.masonry(0);
    }
    else plants.ivy(...pt(0,R,.083),h*.47,h*.76);
   }
   const width=span*2/n;
   for(let i=0;i<n;i++){
    const u=-span+width*(i+.5);
    const cloth=roll()<(inn?.86:.46)?fabric[floor(roll()*5)]:null;
    casement(b,trim,lit,(du,v,t)=>pt(u+du,v,t),width,R,wall,oak,paint,arch,deck,latched?null:cloth,latched?null:panel,11+shop,latched);
    if(i)block(u-width*.5,0,0,h*.051,R,h*.063,beam,'open');
    if(!deck&&roll()<.32){
     block(u,R*.117,.098*h,min(width*.78,h*.61),.081*h,.132*h,paint);
     plants.flowers(...pt(u,R*.203,.118*h),.239*h);
     if(roll()>.7)plants.ivy(...pt(u,R*.186,.153*h),.249*h,.48*h);
    }
   }
   // Small brass sconces fasten to the jambs. Keep the glass out of
   // the open flight lanes and below the edge of the shop awning.
   if(facing||deck||inn&&!blind){
    for(const sign of [-1,1]){
     if(!deck&&!inn&&sign!==hand)continue;
     const u=span*sign,V=R*.66;
     block(u,V,.066*h,.043*h,.035*h,.16*h,oak);
     const foot=pt(u,V-.149*h,.126*h);
     trim.brass(...pt(u,V-.182*h,.126*h),.018*h,.055*h,.034*h,oak,6);
     lit.glass(...foot,.044*h,.062*h,.126*h,colour(lantern[glaze]),8);
     trim.hood(...pt(u,V-.023*h,.126*h),.076*h,.029*h,.049*h,oak,8);
     lit.ember(...pt(u,V-.084*h,.134*h),1.05*h,1.02,id,glaze);
    }
   }
   if(deck){
    const L=min(.422*h,inn?1.78:1.33);
    block(0,-.065*h,L*.48,2*span+.31*h,.071*h,L*1.09,paint);
    block(0,.27*h,L,span*2+.21*h,.033*h,.05*h,oak);
    const count=Math.ceil(2*span/([.162,.33,.44][rail]*h));
    if(rail===1)block(0,.122*h,L,span*2,.031*h,.025*h,paint);
    for(let i=0;i<=count;i++){
     const u=span*(2*i/count-1);
     block(u,0,L,.023*h,.28*h,.023*h,oak);
     if(rail===2&&i<count){
      trim.masonry(19);
      timber(trim,pt(u,i%2?.26*h:0,L),pt(u+2*span/count,i%2?0:.26*h,L),.032*h,paint,.022*h,false);
      trim.masonry(0);
     }
    }
    for(const s of [-1,1]){
     block(s*span,.27*h,L*.47,.048*h,.032*h,L,oak);
     trim.masonry(19);
     timber(trim,pt(s*span,-.249*h),pt(s*span,-.04*h,L*.92),.047*h,oak);
     trim.masonry(0);
     plants.bush(...pt(s*span,.24*h,L),.29*h,'#568947');
     plants.flowers(...pt(s*span,.286*h,L),h*.222);
     if(s===hand)plants.ivy(...pt(s*span,.277*h,L),.319*h,.49*h);
    }
   }
   if(n&&facing&&form===0&&!deck){
    for(let i=0;i<6;i++){
     const aw=(i,f)=>pt(span*(i/3-1),R*(.94-f*(.18+.024*sin(i*PI/6))),.26*h*f);
     trim.canvas(aw(i,0),aw(i+1,0),aw(i+1,1),aw(i,1),i%2?linen:paint,landHash(seed,j),i/6,(i+1)/6);
    }
   }
  }
  // Furniture hugs the perimeter. An open central corridor connects
  // windows and balconies. Empty rooms leave the pendant on low.
  {
   const X=x+h*.26*hand,Z=z-.22*h;
   if(inn)for(const s of [-1,1]){
    const zz=z+s*(B-1.84),xx=x+.19*h;
    lit.ember(xx,p+.59*R,zz,1.55*h,1.2,id,glaze);
    trim.post(xx,p+.54*R,zz,.044,.044,.46*R+.01*h,oak,5);
    lit.glass(xx,p+.48*R,zz,.326,.128,.172*R,linen,10);
   }
   trim.post(X,p+.63*R,Z,h*.012,h*.012,.37*R+.01*h,oak,5);
   lit.glass(X,p+.56*R,Z,h*.104,h*.051,.105*R,colour(lantern[glaze]),10);
   lit.stone(X,p+.526*R,Z,h*.059,.067*R,'#fff5b7',7);
   lit.ember(X,p+.56*R,Z,1.42*h,occupied?1.03:.7,id,glaze);
  }
  // A guest bed, a reading room or a little home office. Bake the
  // stitching and spines into this floor's existing batch. Flip each
  // arrangement separately, always facing the centre of the room.
  const restore=trim.shelter();
  const room=addressSeed(id,seed,2,j),bed=inn||room%3===0;
  const seatSide=room&8?1:-1;
  for(const d of [-1,1]){
   const end=(room&4?1:-1)*(room&2?d:1);
   const X=x+d*a*.52,Z=z+end*c*.53;
   const W=.68*a,L=bed&&d===seatSide?.657*c:.49*c;
   const point=(u,v,t)=>[X+d*u*W,p+h*v,Z+end*t*L];
   trim.masonry(19);
   trim.box(X,p,Z,W,.21*h,L,oak);
   const seat=d===seatSide;
   const top=seat?.259:.246;
   trim.box(X,p+.21*h,Z,W*1.05,(top-.21)*h,L*1.04,seat?shade:brass);
   trim.masonry(0);
   if(!seat&&room%3===2){
    for(const k of [-1,0]){
     const pt=(u,v)=>point(-.505,v,(u+k)*.48);
     cabinetDoor(trim,pt(0,.206),pt(1,.206),pt(1,.013),pt(0,.013),(room>>4)&3);
     trim.brass(...pt(k?.89:.11,.109),.065,.057,.091,brass,7);
    }
   }else if(!seat)trim.inlay(point(-.505,.206,-.48),point(-.505,.206,.48),point(-.505,.013,.48),point(-.505,.013,-.48),3,0,0,1,.491);
   else trim.inlay(point(-.505,.206,-.48),point(-.505,.206,.48),point(-.505,.013,.48),point(-.505,.013,-.48),9,0,0,1,.33);
   if(seat){
    trim.block(bed?19:90,...point(0,top,.443),W,.186*h,L*.118,bed?oak:shade);
    trim.inlay(point(-.5,.261,-.49),point(.5,.261,-.49),point(.5,.261,.37),point(-.5,.261,.37),bed?6:4);
    trim.block(90,...point(.19,top,.19),W*.33,.086*h,L*.31,linen);
    if(bed)trim.block(90,...point(-.19,top,.19),W*.33,.086*h,L*.31,linen);
    else trim.inlay(point(-.47,.431,.38),point(.47,.431,.38),point(.47,.274,.38),point(-.47,.274,.38),4);
   }else if(occupied){
    const n=2+room%3;
    for(let i=0;i<n;i++)trim.block(90,...point(.245,.246,-.34+.164*i),W*.29,(.101+.072*level())*h,L*.16,fabric[i]);
    trim.block(90,...point(-.159,.246,-.041),W*.41,.012*h,L*.62,linen);
   }
  }
  restore?.();
 }
 if(tower){
  // Let the oriel enclose the outer corner of the eaves. Every
  // moulding starts where the previous one stops, with no internal caps.
  const R=h*(form===3?.332:.382);
  const fits=()=>!spec.reserve||spec.reserve(spec.lot,(A+.023*h)*turretSide[0],(B+.023*h)*turretSide[1],1.36*R);
  if(!fits()){
   turretSide[front%2?1:0]*=-1;
   if(!fits())return;
  }
  const X=x+(A+.023*h)*turretSide[0],Z=z+(B+.023*h)*turretSide[1],dir=atan2(turretSide[1],turretSide[0]);
  const slate='#34314b',gilt='#d19753',stone='#ad8b75',N=16;
  const p=(t,v,r)=>[X+R*r*cos(t),y+v*h,Z+R*r*sin(t)];
  const turn=(material,...profile)=>{
   trim.masonry(material);
   harbourTurn(trim,X,Z,profile.map(([v,r,col])=>[y+h*v,R*r,col]),N);
   trim.masonry(0);
  };
  turn(38,[.012,.06,stone],[.114,.57,stone],[.216,.82,stone],[.253,.99]);
  turn(19,[.253,.99,oak],[.284,1.05,gilt],[.306,1.04,paint],[.344,1]);
  lit.wash(...p(dir,.312,1.34),h*min(2.6,rows),.87,id,form===3?0:1);
  for(let j=0;j<rows;j++){
   const low=j?j+.058:.344,high=j+.89;
   // Unroll the blocks instead of changing projection at 45 degrees.
   trim.shell(N,1);
   for(let i=0;i<N;i++){
    const a=i*TAU/N,b=(i+1)*TAU/N;
    trim.inlay(p(a,low,1),p(a,high,1),p(b,high,1),p(b,low,1),58,0,i/N,1,(i+1)/N,wall);
   }
   turn(19,[high,1,oak],[j+.932,1.046,paint],[j+.977,1.073,gilt],[j+1.006,1.061,oak],[j+1.058,1]);
   // Three inset lights around the outside of each storey. The
   // arch, bronze reveal and split glass share their edges.
   for(let k=-1;k<=1;k++){
    const t=dir+k*PI/3,c=cos(t),d=sin(t),foot=low+.062,top=high-.054;
    const pt=(u,v,w)=>[X+R*(c*w-d*u),y+h*(foot+(top-foot)*v),Z+R*(d*w+c*u)];
    const frame=(i,inside)=>{
     const u=[-1,1,1,.79,0,-.79,-1][i],v=[0,0,.69,.866,1,.866,.69][i];
     return pt(u*(inside?.205:.292),inside?.085+.82*v:v,inside?1.052:1.068);
    };
    trim.masonry((seed+j+2*k)%3===0?18:17);
    const middle=pt(0,.47,1.042);
    for(let i=0;i<7;i++)trim.tri(frame(i,true),frame((i+1)%7,true),middle,form===3?'#f29c58':'#ffca86');
    trim.masonry(89);
    for(let i=0;i<7;i++){
     const q=(i+1)%7,A=frame(i,false),B=frame(q,false);
     const back=a=>[X+(a[0]-X)*.832,a[1],Z+(a[2]-Z)*.832];
     trim.quad(A,B,frame(q,true),frame(i,true),i===0?gilt:slate);
     trim.quad(back(A),back(B),B,A,paint);
    }
    trim.masonry(19);
    trim.quad(pt(-.018,.077,1.063),pt(.018,.077,1.063),pt(.018,.919,1.063),pt(-.018,.919,1.063),oak);
    trim.quad(pt(-.208,.55,1.073),pt(.208,.55,1.073),pt(.208,.608,1.073),pt(-.208,.608,1.073),oak);
    trim.masonry(0);
   }
  }
  const e=rows+.336;
  turn(11,[rows+.058,1,wall],[e-.105,1.026]);
  turn(89,[e-.105,1.026,oak],[e-.06,1.12,slate],[e,1.337,gilt],[e+.028,1.32]);
  const cap=[[.028,1.32],[.118,.954],[.266,.615],[.457,.338],[.646,.169],[.778,.115]];
  const roofPoint=(i,j)=>p(TAU*i/N,e+cap[j][0],cap[j][1]);
  trim.masonry(89);
  for(let j=0;j<cap.length-1;j++){
   trim.shell(N,1);
   for(let i=0;i<N;i++){
    const u=(i%4)/4,v=1-j/5;
    trim.inlay(roofPoint(i,j),roofPoint(i,j+1),roofPoint(i+1,j+1),roofPoint(i+1,j),59,v,u,v-.2,u+.25,roof);
   }
   for(let i=0;i<N;i+=4){
    const rib=(k,step)=>p(TAU*i/N+step*.026,e+cap[k][0]+.012,cap[k][1]+.022);
    trim.quad(rib(j,-1),rib(j,1),rib(j+1,1),rib(j+1,-1),gilt);
   }
  }
  turn(89,[e+.778,.115,brass],[e+.805,.177,brass],[e+.855,.108,gilt],[e+.937,.003]);
 }
}
