// The centre of the local -Z axis is the flyable street. Buildings use
// the same measurements as the quays, windows, porches and approach lanes.
const townStyles={
 coast:['#fff0c8','#f56d45','#227d84','#ffba51',5,1],
 canal:['#ffdfb7','#d44b40','#518697','#ff8061',6,2],
 forest:['#f5ca8a','#993e41','#3e535c','#ef6643',7,2],
 market:['#fbbe77','#177e86','#a5453c','#ff6382',6,2],
 high:['#e2ecf3','#477b9c','#384570','#fac56a',4,3],
 farm:['#fff1c4','#ce4f34','#d8a839','#ff9340',5,1],
 cave:['#b9b9ef','#9b5cc1','#515192','#88f7e9',5,2],
 stilt:['#ffca89','#bb663c','#446b82','#ffbc51',5,1],
 moon:['#d5cde9','#4859a3','#735799','#ffd353',4,2],
 snow:['#a75645','#c6f1fa','#6185a4','#ef735b',5,2]
};
// The smaller towns have raised walks rather than the terrain's paving
// mask. Give each side its own worn edge. Shared vertices must agree on
// the width of a course, including the vertical faces of the steps.
function settEdge(x,z,side){
 return .16*(detailHill(x+side*31,z,2.5)-.5)+.18*(landHash(round(x*4)+side*71,round(z*4))-.5);
}
function pavePorch(trim,lot,ground,stone,wood){
 // Orient each cross-section relative to travel, so both banks face
 // the sky. The last course sits under the lip of the rotated porch.
 const path=lot.path,total=path[path.length-1].run;
 const edge=(p,k,h)=>{
  const width=1.065+settEdge(p.x,p.z,k)*ramp(0,.85,min(p.run,total-p.run));
  return [p.x-k*width*p.dz,ground+h,p.z+k*width*p.dx];
 };
 let prev=.024,last;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];
  const h=.024+(.044+lot.y)*ramp(.14,1,b.run/total);
  const start=lot.y?h:prev;
  const A=edge(a,1,start),B=edge(b,1,h),C=edge(b,-1,h),D=edge(a,-1,start);
  trim.inlay(A,B,C,D,57,a.run/32,0,b.run/32,1,'#d7af87');
  if(lot.y){
   trim.masonry(38);
   if(h>prev)trim.quad(A,D,edge(a,-1,prev),edge(a,1,prev),stone);
   trim.quad(A,edge(a,1,-.18),edge(b,1,-.18),B,stone);
   trim.quad(C,edge(b,-1,-.18),edge(a,-1,-.18),D,stone);
   if(b.run>=.14*total&&(!last||b.run-last.run>=1.03||i===path.length-1)){
    const posts=[];
    trim.masonry(19);
    for(const k of [-1,1]){
     const x=b.x-k*.9*b.dz,z=b.z+k*.9*b.dx,y=ground+h;
     const top=[x,y+.86,z],mid=[x,y+.45,z];
     timber(trim,[x,y-.08,z],top,.103,wood);
     if(last){
      const p=last.posts[posts.length];
      timber(trim,p.top,top,.119,wood,.092);
      timber(trim,p.mid,mid,.049,wood);
     }
     posts.push({top,mid});
    }
    trim.masonry(0);
    if(!last||i===path.length-1)for(const {top:[x,y,z]} of posts)
     trim.block(89,x,y+.04,z,.139,.055,.139,'#dba35b');
    last={run:b.run,posts};
   }
   trim.masonry(0);
  }
  prev=h;
 }
}
function* buildTown(T,sky,r,t,index){
 const group=new T.Group(),walls=facets(T,true),trim=facets(T,true),paint=facets(T),lights=facets(T),spin=[];
 const seed=832746+r.id*425+index*4359,rand=random(seed);
 const grove=woodland(T,sky,r.book,walls,seed);
 const {ground,style}=t,water=!ground,reserve=turretSurvey(t.lots);
 const [plaster,roof,second,awning,,floors]=townStyles[style];
 const wood=style==='market'?'#894636':style==='moon'||style==='snow'?'#3d4060':style==='stilt'?'#86462c':'#563849',deck='#b87b54',paper='#fff2be',glaze='#ffdf81',stone='#746678',jade='#2c8c88';
 const winter=style==='snow';
 const flurry=random(seed+211);
 const y=ground+.09+(water?.92:0);
 // Both the finger piers and their berths measure from the canal centre.
 const pierEnd=4.32,berth=pierEnd-.98;
 // Town coordinates are half scale. Reserve the whole station walk,
 // including its lamps and the space between successive survey points.
 const clearWalk=(x,z,r=.25)=>!t.walk?.some(p=>(p.x-x)**2+(p.z-z)**2<(1.16+r)**2);
 function beam(a,b,w,col=wood){timber(trim,a,b,w,col)}
 function lantern(x,h,z,s){
  lights.ember(x,h+.17*s,z,s*7.2,1.04,r.id,1);
  trim.hood(x,h+s*.8,z,s*.43,s*.43,s*.34,wood,6);
  lights.glass(x,h,z,s*.67,s,s*.42,glaze,8,0,0.46);
  lights.glass(x,h+s*.42,z,s,s*.67,s*.5,awning,8,0.46,1);
  trim.brass(x,h-s*.18,z,s*.43,s*.53,s*.21,wood,6);
 }
 const named=t.lots[0],fascia=shopFront(hallHeight-.09,min(4.1,named.width-.4),.25,.21);
 const standard=shopFront(hallHeight+.17,0,.36,.287);
 function facade(sign,along,width,depth,floorCount,tile,lot){
  const H=2.58*floorCount,w=width/2,k=0;
  const shop=(t.lots.indexOf(lot)+index+r.id)%4;
  const finish=(winter?['#a04431','#ca6746','#468397','#efb24e']:style==='stilt'?['#31858b','#c45547','#67729c','#dcab67']:[plaster,plaster,paper,style==='market'?'#dd754d':water?'#7fc5b0':'#e8a069'])[floor(4*rand())];
  const stripe=[awning,second,tile][floor(3*rand())];
  const at=(u,v,d)=>[k+sign*d,y+hallHeight+v,along+u];
  const part=(u,v,d,W,H,D,col,b=trim)=>b.box(...at(u,v,d),D,H,W,col);
  const accent=rand()>.5?jade:tile;
  const seedLot=addressSeed(r.id,seed,t.lots.indexOf(lot));
  const pos=townWorld(t,lot.x,lot.z);
  const shell=flightShell(r.id,'town'+index+'-'+t.lots.indexOf(lot),pos.x,pos.s,
   hallDeck(t,lot)-townScale*y,t.angle+lot.angle,townScale);
  shell?.block(0,0,depth+.11,width+.11,water?y-.24:-2-lot.y,y+.135,'floor');
  shell?.block(0,0,depth,width,y+hallCeiling,y+hallHeight,'floor');
  tenement(walls,trim,lights,grove,{x:sign*depth/2,y:y+hallHeight,z:along,w:depth,l:width,
   h:H/floorCount,rows:floorCount,front:sign>0?3:1,id:r.id,seed:seedLot,shell,cx:0,cz:0,lot,reserve,
   oak:wood,wall:finish,trimColor:accent,roof:tile,shop});
  // A shop blade hangs on a timber bracket beside the arcade. The side
  // facing down the street and the reverse are both painted.
  const frontage=lot===named?fascia:standard;
  // Sink the back of the sign into the lintel. Keep the painted face at
  // its original depth and the mounting surface clear of the plaster.
  trim.masonry(19);
  if(frontage.width)part(0,frontage.seam+.085-hallHeight,-.18,frontage.width+.14,frontage.height+.145,.464,wood);
  const side=(shop%2?1:-1),z=(w-.42)*side;
  const rail=frontage.hem-hallHeight-.13,cap=rail-.234;
  const arm=(u,v)=>at(z,v,-u);
  beam(arm(0,rail),arm(1.69,rail),.108);
  // A little hooded lantern on the projecting shop bracket. The lamp
  // and its pool follow the lot rotation, including angled canal shops.
  trim.hood(...arm(1.67,rail-.12),.167,.092,.154,wood,8);
  lights.glass(...arm(1.67,rail-.398),.098,.138,.278,glaze,8);
  trim.brass(...arm(1.67,rail-.45),.123,.108,.056,wood,8);
  lights.ember(...arm(1.67,rail-.263),3.86,.93,r.id,style==='moon'||shop===2?1:0);
  beam(arm(.03,rail-.58),arm(.53,rail),.082);
  trim.masonry(89);
  for(const a of [.76,1.36])beam(arm(a,rail),arm(a,cap-.037),.037,glaze);
  trim.masonry(19);
  part(z,cap-1.092,-1.06,.124,1.092,1.102,wood);
  trim.masonry(0);
  for(const s of [-1,1]){
   const face=(u,h)=>at(z+s*.081,cap-h,-u);
   paint.panel(face(.538,.023),face(1.582,.023),face(1.582,1.07),face(.538,1.07),4+shop);
  }
  const flat=style==='market'&&shop!==3,profile=seedLot%5;
  const crest=flat?.26:(style==='snow'||style==='high'?2.51:style==='stilt'?1.79:[1.72,.93,.996,2.086][shop])+rand()*.78;
  lot.roof=hallHeight+H+crest+(['moon','market','cave'].includes(style)?2.45:1.18);
  // The roof, its lining and the walls share a section at the wall
  // plate. Each board meets its neighbour at an edge, even on the curl.
  const front=-.69,back=depth+.57,span=w+.39,seat=w+.06,plate=seat/span;
  const near=-.09,far=depth+.09,base=H-.19;
  trim.masonry(19);
  trim.quad(at(sign*seat,base,near),at(-sign*seat,base,near),at(-sign*seat,base,far),at(sign*seat,base,far),wood);
  const courses=winter?6:10,lip=flat?.061:.113;
  const pitch=i=>i===courses?1:plate*i/(courses-1);
  const curl=style==='canal'||style==='forest'?.48:.12;
  shell?.roof(0,0,depth/2+.52,span,y+hallHeight+H,
   q=>crest*roofLine(shop,q,flat?0:profile)+curl*q**6+(winter?.25:0),true);
  for(const d of [-1,1]){
   walls.masonry(11+shop);trim.masonry(19);
   const edge=(q,z,drop=0)=>at(d*q*span,H+crest*roofLine(shop,q,flat?0:profile)+curl*pow(q,6)-drop,z);
   const face=(mesh,reverse,a,b,c,e,col)=>reverse?mesh.quad(b,a,e,c,col):mesh.quad(a,b,c,e,col);
   const flipped=sign!==d;
   for(let j=0;j<courses;j++){
    const a=pitch(j),b=pitch(j+1);
    if(!winter)paint.panel(edge(a,front),edge(a,back),edge(b,back),edge(b,front),8,tile,a,b);
    face(trim,!flipped,edge(a,front,lip),edge(b,front,lip),edge(b,back,lip),edge(a,back,lip),wood);
    // The gilt line is part of the front board, with no stacked strips.
    const board=(z,lo,hi,col)=>face(trim,(z===front)!==flipped,
     edge(a,z,lo),edge(b,z,lo),edge(b,z,hi),edge(a,z,hi),col);
    board(front,0,lip*.58,wood);
    trim.masonry(89);board(front,lip*.58,lip*.82,glaze);trim.masonry(19);
    board(front,lip*.82,lip,wood);board(back,0,lip,wood);
    if(j<courses-1)for(const z of [near,far]){
     face(walls,(z===far)!==flipped,at(d*a*span,H,z),at(d*b*span,H,z),
      edge(b,z,lip),edge(a,z,lip),finish);
    }
   }
   // A single wrap replaces the box cap and its subpixel ledge.
   for(const z of [near,far])face(trim,(z===far)!==flipped,
    at(0,base,z),at(d*seat,base,z),at(d*seat,H,z),at(0,H,z),wood);
   face(trim,flipped,at(d*seat,base,near),at(d*seat,base,far),edge(plate,far,lip),edge(plate,near,lip),wood);
   face(trim,flipped,edge(1,front,lip),edge(1,back,lip),edge(1,back),edge(1,front),winter?wood:tile);
   walls.masonry(0);trim.masonry(0);
   if(winter){
    // The outer skin is the blanket itself, turned over the timber
    // eaves. Drifts have a variable thickness along each ridge.
    const puff=(q,t)=>{
     const p=edge(q,mix(front,back,t));
     p[1]+=.187+.124*sin(q*PI)+.073*cos(t*12+along)+.038*sin(t*19+q*6);
     return p;
    };
    const snow=flurry()<.5?'#bfd5e4':'#d8e6ed';
    for(let i=0;i<9;i++){
     const a=i/9,b=(i+1)/9;
     for(let j=0;j<courses;j++){
      const lo=pitch(j),hi=pitch(j+1);
      if(sign*d<0)trim.quad(puff(lo,a),puff(lo,b),puff(hi,b),puff(hi,a),snow);
      else trim.quad(puff(hi,a),puff(hi,b),puff(lo,b),puff(lo,a),snow);
      if(i===0||i===8){
       const f=i?1:0,v=i?back:front;
       face(trim,(v===back)!==flipped,edge(lo,v),edge(hi,v),puff(hi,f),puff(lo,f),'#8da7c8');
      }
     }
     const foot=t=>edge(1,mix(front,back,t));
     face(trim,flipped,foot(a),foot(b),puff(1,b),puff(1,a),'#96b2d4');
     if(flurry()>.38)trim.drum(...foot(a),.065,.002,-.144-flurry()*.38,'#b9dcec',5);
    }
   }else if(!flat){
    trim.masonry(19);
    for(let j=0;j<4;j++){
     const a=depth*(j+.5)*.25;
     beam(at(d*(w-.104),H-.54,a),edge(.968,a,lip*.73),.09);
    }
    trim.masonry(0);
   }
  }
  trim.masonry(90);
  if(!winter)part(0,H+crest,depth*.5,.18,.15,depth+1.42,tile);
  trim.masonry(89);
  trim.stone(...at(0,H+crest-.091,-.73),.157,.274,glaze,8);
  if(!flat&&shop===1){
   const P=(h,v)=>at(v,H+crest+h,.35);
   beam(P(0,0),P(1.57,0),.043);
   trim.stone(...P(1.49,0),.101,.164,glaze,8);
   trim.pennant(P(1.43,0),P(.81,0),P(1.02,1.43),awning,landHash(k,along));
  }
  trim.masonry(19);
  if(crest>1.58){
   const c=H+crest*.34;
   for(let i=0;i<12;i++){
    const v=(j,r,z)=>at(r*sin(j*PI/6),c+r*cos(j*PI/6),near+z);
    // Joined mitres around the attic window, including the reveal.
    lights.tri(at(0,c,near-.076),v(i,.32,-.076),v(i+1,.32,-.076),glaze);
    trim.quad(v(i,.32,-.14),v(i+1,.32,-.14),v(i+1,.386,-.14),v(i,.386,-.14),wood);
    for(const r of [.32,.386])trim.quad(v(i,r,-.14),v(i+1,r,-.14),v(i+1,r,.02),v(i,r,.02),wood);
   }
   part(0,c-.34,near-.108,.048,.68,.052,wood);
   for(const s of [-1,1])part(s*.174,c-.024,near-.108,.33,.048,.03,wood);
  }
  trim.masonry(0);
  if(!winter&&profile!==0&&style!=='market'){
   const size=.68+.075*(profile%3);
   crownTop(trim,...at(0,H+crest,depth*(profile%2?.36:.64)),size,shop,shop===1?jade:tile,lights);
   lot.roof=hallHeight+H+crest+2.79*size;
  }else if(style==='moon'||style==='market'||style==='cave'){
   const level=y+hallHeight+H+crest;
   const x=k+sign*depth*.52,R=style==='market'?1.43:1.05;
   if(style!=='market'||rand()>.38){
    trim.ceramic(x,level-.2,along,R,R,.56,second,12);
    for(let j=0;j<6;j++){
     const radius=t=>R*(.11+.97*cos(t*PI/12));
     trim.hood(x,level+.36+j*.196,along,radius(j),radius(j+1),.196,accent,14,j/6,(j+1)/6);
    }
    trim.brass(x,level+1.52,along,.19,.063,.52,glaze,8);
    lights.glass(x,level+2.04,along,.118,.127,.23,glaze,8);
    trim.hood(x,level+2.27,along,.167,.029,.113,second,8);
    lights.ember(x,level+2.24,along,2.37,1.04,r.id,1);
   }else{
    for(const d of [-1,1])for(let j=0;j<4;j++)part(d*(w-.15),H+.1,j*depth/3,.27,.77,.3,finish);
   }
  }else{
    trim.masonry(38);
   part(.79,H+.21,depth*.69,.54,crest+.46,.56,'#a95b51');
    trim.coping(...at(.79,H+crest+.66,depth*.69),.62,.17,.64,wood);
    trim.masonry(0);
   if(winter)part(.79,H+crest+.83,depth*.69,.67,.127,.68,'#bcd9f5');
   if(rand()<(winter?.53:.21))group.add(chimney(T,sky,...at(.79,H+crest+.73,depth*.69)));
  }
  // Balcony planters and trails of blossom frame the upper floors.
  // Work in facade coordinates so the door and both windows stay open.
  if(!winter){
   for(const end of [-1,1]){
    const drop=1.55+1.49*flurry();
    const h=H-.07,corner=end*(w-.28);
    const [X,Y,Z]=at(corner,h,-.23);
    grove.ivy(X,Y,Z,1.48,drop);
    grove.bush(X,Y+.13,Z,.85,style==='moon'?'#8695bc':'#4c9c63');
    grove.flowers(X-sign*.16,Y+.35,Z,.67);
    for(let k=1;k<=3;k++){
     const [x,y,z]=at(corner-end*k*.35,h+.06,-.26);
     grove.spray(x,y,z,.85,.61,k%2?'#78a64e':'#479368',k===1?7:0);
    }
   }
  }
  makeArcade(lot,y,{walls,trim,lights,grove},{wood,plaster:finish,tile,awning:stripe,paper,glaze,accent},t.lots.indexOf(lot)+index+r.id,frontage,seedLot,shell);
 }
 // Frontages turn towards the landing or the square. Transform the
 // batches in place so survey, shadows, flowers and chimneys all agree.
 for(const lot of t.lots){
  yield;
  const {x,z,angle,width,depth,d}=lot;
  const site=siteWear(r.id,addressSeed(r.id,seed,t.lots.indexOf(lot)),water);
  for(const batch of [walls,trim,paint])batch.expose(site,y+lot.y);
  const cs=cos(angle),sn=sin(angle);
  const local=(a,i)=>{
   const u=a[i]-d*depth*.5,v=a[i+2];
   a[i]=x+u*cs-v*sn;a[i+1]+=lot.y;a[i+2]=z+u*sn+v*cs;
  };
  const stamps=[walls,lights,trim,grove,paint].map(b=>b.plot()),start=group.children.length;
  const floorY=y-.32;
  if(water){
   for(const side of [-1,1])for(const edge of [-1,1]){
    const dx=d*depth*.5+side*(depth*.5+.33);
    walls.post(dx,-1-lot.y,edge*(width*.5+.22),.154,.131,y+1.26+lot.y,wood,7);
   }
   trim.masonry(19);
   for(let j=0;j<15;j++)trim.box(d*(depth*.5-.51),y-.23,(j-7)*(width+1.33)/15,
    depth+2.56,.222,(width+1.33)/15-.012,j%2?deck:'#d49562');
   trim.masonry(0);
  }else{
   walls.masonry(38);walls.box(d*depth*.5,-2-lot.y,0,depth+1.09,2+lot.y+y-.07,width+.81,stone);walls.masonry(0);
   trim.masonry(19);
   trim.box(d*depth*.5,floorY,0,depth+1.26,.31,width+1,deck);
   trim.masonry(0);
  }
  // Stagger the guest floors. Streets and all playable shop floors stay level.
  const corner=abs(z)>16||lot.y>1;
  const rows=min(6,max(2,floors+(rand()<.29?3:2)+(rand()<.21?-1:0)+(corner?1:0)));
  facade(d,0,width,depth,rows-1,rand()>.46?roof:second,lot);
  for(const stamp of stamps)stamp(local);
  for(let i=start;i<group.children.length;i++){
   const m=group.children[i],p=m.position.toArray();local(p,0);m.position.fromArray(p);m.rotation.y-=angle;
  }
  if(!water){
   pavePorch(trim,lot,ground,stone,wood);
   continue;
  }
  // Follow the same surveyed curve as the chart. The lip tucks
  // just underneath the quay boards and the raised shop porch.
  const edge=(p,k,h=0)=>[p.x-k*.935*p.dz,y-.046+h,p.z+k*.935*p.dx];
  let row=0,lastPost=0;
  for(let i=1;i<lot.path.length;i++){
   const a=lot.path[i-1],b=lot.path[i],count=max(1,round((b.run-a.run)/.21));
   pierBoards(trim,edge(b,1),edge(b,-1),edge(a,-1),edge(a,1),row,count);
   row+=count;
   trim.masonry(19);
   for(const k of [-1,1]){
    trim.quad(edge(a,k),edge(b,k),edge(b,k,-.18),edge(a,k,-.18),wood);
    if(b.run-lastPost>2.5&&lot.path.at(-1).run-b.run>1){
     const [x,,z]=edge(b,k);
     trim.drum(x,-.41,z,.095,.082,y+.98,wood,6);
    }
   }
   if(b.run-lastPost>2.5)lastPost=b.run;
   trim.masonry(0);
  }
 }
 for(const batch of [walls,trim,paint])batch.expose(siteWear(r.id,seed,water),y);
 // Project the storefront's centreline to the bunting poles. Slide the
 // whole span to the side if a post would stand in front of the lettering.
 const sight=named.z+(6*named.d-named.x)*Math.tan(named.angle);
 function pole(z){
  const space=fascia.width*.5+.97;
  if(abs(z-sight)>=space)return z;
  const flank=sight+Math.sign(z)*space;
  return abs(flank)<22?flank:sight-Math.sign(z)*space;
 }
 const south=pole(-19),north=pole(18);
 for(const d of [-1,1]){
  if(!water&&!winter){
   // Scrubby ground and small flowerbeds occupy the wedges between paths.
   const border=random(seed+669+d);
   for(let i=0;i<146;i++){
    const z=-52+i*.71,x=d*(3.51+border()*1.65+.58*cos(z*.32)),h=.28+border()*.57;
    if(abs(z)<4.1||abs(x-streetBend(t,z))<streetHalf(z)+h||
       !clearWalk(x,z,h)||porchDistance(t,x,z)<1.38+h)continue;
    const wild=sin(z*.52+d)>-.19;
    grove.spray(x,ground+h*.31,z,1.93*h,h,wild?(r.id===6?'#e3b64e':'#619fa1'):'#819c52',wild?5:4);
   }
  }
  if(water){
   // Narrow boards follow the shore. Longer fingers reach the skiffs.
   trim.masonry(19);
   for(let j=0;j<249;j++){
    const z=(j-124)*.426,x=d*quayLine(t,d,z);
    const width=2.41+.55*cos(.39*z+t.phase);
    trim.box(x,y-.23,z,width,.23,.414,j%3?deck:'#cf9761');
    if(j%8===2&&abs(z+25)>1.52){
     const X=x-d*(width*.5-.15);
     if(!clearWalk(X,z))continue;
     walls.post(X,-.41,z,.16,.125,y+.96,wood,7);
     trim.brass(X,y+.51,z,.157,.15,.1,paper,6);
     if(j+8<249&&abs(z+25+8*.426)>1.52){
      const nz=z+8*.426,nx=d*(quayLine(t,d,nz)-.5*(2.41+.55*cos(.39*nz+t.phase))+.15);
      if(!clearWalk(nx,nz)||!clearWalk((X+nx)/2,(z+nz)/2))continue;
      const loop=t=>[mix(X,nx,t),y+.424-.25*sin(PI*t),mix(z,nz,t)];
      for(let i=0;i<6;i++)beam(loop(i/6),loop((i+1)/6),.048,'#8d5436');
      if(j%24===2&&style!=='snow'){
       grove.bush(X,y,z,.42);grove.flowers(X,y+.24,z,.46);
      }
     }
    }
   }
   for(const z of [-9,8]){
    const width=quayLine(t,d,z)-pierEnd;
    trim.box(d*(pierEnd+width*.5),y-.28,z,width,.24,2.31,deck);
   }
   trim.masonry(0);
  }
  const avenues=[];
  for(let i=0;i<100;i++){
   const z=rand()*105-52.5,x=d*(8.33+rand()*16);
   // Wide canal bends reach the old tree line. Keep the trunks and
   // their spreading undergrowth clear of the planks and side piers.
   if(abs(abs(z)-25)<3.8||water&&abs(x)<quayLine(t,d,z)+4.25||porchDistance(t,x,z)<3.6)continue;
   if(t.walk?.some(p=>(p.x-x)**2+(p.z-z)**2<10)||t.lots.some(o=>hypot(x-o.x,z-o.z)<6.21)||abs(x)<16&&abs(z)<5.15||t.plan==='lagoon')continue;
   const h=(t.plan==='orchard'?2.2:3.6)+rand()*3.15;
   const root=townWorld(t,x,z);
   if(lanternSurvey(r).bed.get(roadKey(root.x,root.s))?.clear)continue;
   const front=t.lots.find(lot=>{
    const dx=x-lot.x,dz=z-lot.z,c=cos(lot.angle),s=sin(lot.angle);
    const face=-lot.d*(dx*c+dz*s)-lot.depth*.5;
    return face>0&&face<9&&abs(dz*c-dx*s)<lot.width*.5+3.6;
   });
   // placeBay scales the town about its pavement, including vertical offsets.
   const clear=front?y-ground+front.y+6.3+.19*h:0;
   const reach=front?.14*clear:winter||style==='high'?.046*(h+.83):i%3===0?.128*h:.057*h;
   const soil=treeBed(r.id,root.x,root.s,townScale*reach);
   if(soil===null)continue;
   const bed=ground+(soil-ground)/townScale;
   if(front){
    if(avenues.some(a=>(x-a.x)**2+(z-a.z)**2<31))continue;
    avenues.push({x,z});
    grove.avenue(x,bed,z,clear+max(0,ground-bed),4.4+.27*h,-front.d*.58,
     style==='moon'||i%4===1,undefined,winter);
   }else if(winter||style==='high')grove.firTree(x,bed+.14,z,h+.83,winter,true);
   else{
    grove.tree(x,bed-.32,z,h,i%3===0);
    if(t.plan==='orchard')grove.spray(x,bed+h*.76,z,3.7,2.5,'#ffac58',5);
    grove.bush(x-.51,bed,z,2.41);
   }
  }
  for(const z of [south,north]){
   walls.post(d*6,y,z,.166,.109,6.76,wood,8);
   trim.hood(d*6,y+6.71,z,.28,.21,.27,awning,8);
   lantern(d*6,y+5.31,z,.49);
   trim.masonry(19);
   beam([6*d,y+6.67,z],[9.64*d,y+6.67,z],.058);
   beam([6*d,y+6.58,z],[6*d,y+5.82,z],.044);
   trim.masonry(0);
   for(let k=0;k<5;k++){
    const x=d*(6+.7*k);
    trim.pennant([x,y+6.668,z],[x+.68*d,y+6.668,z],[x+.42*d,y+6.11,z+.135],k%2?paper:awning,landHash(k+d*8,z));
   }
  }
 }
 // The foot of both quays connects at the same garden crossing. Leave
 // the middle clear below the arch for low flight along the water.
 if(water){
  const z=-25,x=-quayLine(t,-1,z)+.53,X=quayLine(t,1,z)-.53;
  const p=(i,d,h=0)=>[mix(x,X,i/24),y+.05+h+1.93*sin(PI*i/24),z+d*1.21];
  trim.masonry(19);
  for(let i=0;i<24;i++){
   trim.quad(p(i,-1),p(i,1),p(i+1,1),p(i+1,-1),i%2?deck:'#bd8056');
   trim.quad(p(i,1,-.22),p(i,-1,-.22),p(i+1,-1,-.22),p(i+1,1,-.22),wood);
   for(const d of [-1,1]){
    beam(p(i,d,-.12),p(i+1,d,-.12),.29,wood);
    beam(p(i,d,.77),p(i+1,d,.77),.104,awning);
    if(i%3===0){
     beam(p(i,d),p(i,d,.89),.136,wood);
     trim.stone(...p(i,d,.88),.109,.135,glaze,6);
    }
    if(i===6||i===18)lantern(...p(i,d,1.06),.33);
   }
  }
  trim.masonry(0);
 }
 // The old gates open into reading gardens on land and lantern
 // docks on the canals. Walkways cross the road without obstructing it.
 for(const end of [-1,1]){
  const z=end*25;
  for(const d of [-1,1]){
   const x=water?d*quayLine(t,d,z):streetBend(t,z)+d*(streetHalf(z)-.61);
   const edge=d*22,span=abs(x-edge),mid=(x+edge)*.5;
   if(water){
    trim.masonry(19);
    trim.box(mid,y-.27,z,span,.245,2.66,wood,'bottom');
    const p=(u,k)=>[u,y-.025,z+k*d*1.33];
    const n=Math.ceil(span/2.4);
    for(let i=0;i<n;i++){
     const a=mix(x,edge,i/n),b=mix(x,edge,(i+1)/n);
     pierBoards(trim,p(b,1),p(b,-1),p(a,-1),p(a,1),i*11,11);
    }
   }
   else{
    const count=Math.ceil(span/.64);
    const p=(u,k)=>[u,ground+.031,z+k*d*(1.33+settEdge(u,z,k))];
    for(let i=0;i<count;i++){
     const a=mix(x,edge,i/count),b=mix(x,edge,(i+1)/count);
     trim.inlay(p(a,1),p(b,1),p(b,-1),p(a,-1),57,span*i/count/32,0,span*(i+1)/count/32,1,'#d7af87');
    }
   }
   if(water)for(let k=0;k<4;k++){
    const u=mix(x,edge,(k+.55)/4);
    walls.post(u,-.45,z,.19,.17,y+.23,wood,6);
    trim.block(19,u,y-.024,z,.124,.013,2.65,'#956045');
   }
   trim.masonry(0);
   const X=water?x+d*2.05:d*7.64,Z=z-end*(water?1.19:1.66);
   const h=4.16+.36*(d*end);
   if(clearWalk(X,Z)&&(!water||!t.lots.some(a=>hypot(a.x-X,a.z-Z)<5.7))){
    trim.post(X,y-.19,Z,.153,.12,h+.12,wood,8);
    trim.brass(X,y+h-.09,Z,.34,.07,.43,glaze,8);
    trim.masonry(19);
    beam([X-d*1.05,y+h-.47,Z],[X+d*1.05,y+h-.47,Z],.102,wood);
    trim.masonry(0);
    for(const sign of [-1,1])lantern(X+sign*.85,y+h-1.25,Z,.39);
   }
   if(!winter&&!water){
    for(const k of [-1,1]){
     const bed=Z-end*.52;
     if(!clearWalk(X+.6*k,bed,.77))continue;
     grove.bush(X+.6*k,y,bed,.68);
     grove.flowers(X+.6*k,y+.28,bed+.06,.67);
    }
   }
   const tree=d===end*t.side,U=d*(water?18:23.57),R=water?2.1:1.72;
   if((tree||!water)&&clearWalk(U,z,R+.26)&&clearWalk(edge,z)&&
      !(water&&t.lots.some(a=>a.garden&&a.d===d&&a.z*z>0))){
    walls.masonry(38);
    walls.drum(U,-.6,z,R,R-.06,y+.7,stone,10);
    walls.masonry(0);
    trim.ceramic(U,y+.1,z,R+.03,R-.02,.18,paper,10);
    if(!tree)grove.bush(U,y+.32,z,1.69);
    else grove.avenue(U,y+.27,z,8.46,6.86,-d*.7,style==='moon',undefined,winter);
    for(let k=0;k<8;k++)grove.flowers(U+.74*R*sin(k*.785),y+.31,z+.74*R*cos(k*.785),.585);
   }
  }
 }
 // A pair of silk carp flies from the dock lantern. Both tethers, the
 // hollow mouths and the split tails share a continuous bend in the wind.
 function carp(scale,base,tint,mark){
  const at=(x,h,q)=>[-6+x*scale,y+base+h*scale,north+.85+q*scale];
  const ring=(x,R,k)=>at(x,R*cos(k*PI/6),R*sin(k*PI/6));
  lights.masonry(mark);
  for(const d of [-1,1])timber(lights,at(0,0,0),at(.48,.368*d,0),.027,wood);
  const sections=[[.48,.365],[.581,.38],[1.053,.411],[1.15,.40],[1.51,.367],[1.84,.298],[2.12,.206],[2.31,.14]];
  for(let j=1;j<sections.length;j++){
   const [a,R]=sections[j-1],[b,S]=sections[j];
   for(let k=0;k<12;k++){
    const dye=j===1?glaze:j===3||k===5||k===6?paper:j>3&&(k+j)%4===2?glaze:tint;
    const cut=i=>j>3?(i%2===1?.087:0):0;
    const start=i=>ring(a+(j>4?cut(i):0),R,i),end=i=>ring(b+cut(i),S,i);
    lights.quad(start(k),end(k),end(k+1),start(k+1),dye,.88+.1*cos(k*.52));
   }
  }
  for(const side of [-1,1]){
   const dot=(x,h,z,r,dye)=>{
    const p=k=>at(x+r*cos(k*PI/6),h+r*sin(k*PI/6),side*z);
    for(let k=0;k<12;k++)lights.tri(at(x,h,side*z),p(k),p(k+1),dye);
   };
   dot(.808,.057,.414,.147,paper);dot(.782,.055,.432,.094,'#291e3b');dot(.744,.094,.453,.032,paper);
   lights.quad(at(2.26,0,-.063),at(2.24,side*.138,0),at(2.99,side*.443,.04),at(2.67,0,.027),tint);
   lights.tri(at(1.13,-.06,side*.393),at(1.67,-.338,side*.505),at(1.388,-.094,side*.35),glaze);
  }
  lights.masonry(0);
 }
 beam([-6,y+6.65,north],[-6,y+6.65,north+.85],.083);
 beam([-6,y+6.65,north+.85],[-6,y+4.94,north+.85],.036);
 carp(1,6.27,winter?'#f9573e':style==='market'?'#277395':'#ed5143',7);
 carp(.716,5.19,winter?'#315492':'#178398',8);
 // Soft decorations hang above the centre line, high enough for a banked
 // pass. The two ends are fixed to the roof-height lantern posts.
 // Curving pools of light pick out both street edges, leaving the sky open.
 for(let j=-9;j<=9;j++){
  const z=j*(46.5/9);
  for(const s of [-1,1]){
   if(water&&!j&&s===t.side&&t.landmark.endsWith('wheel'))continue;
   const x=water?s*(quayLine(t,s,z)+.88):streetBend(t,z)+s*(streetHalf(z)+.21);
   if(!clearWalk(x,z)||porchDistance(t,x,z)<1.52)continue;
   const h=y+(water?1.63:2.27),a=(j+s+r.id)%3===0?1:0;
   trim.post(x,y-.26,z,.091,.064,h-y+.26,wood,8);
   trim.brass(x,h-.19,z,.157,.261,.137,wood,8);
   lights.glass(x,h-.053,z,.188,.221,.409,glaze,10);
   trim.hood(x,h+.356,z,.319,.043,.239,a?awning:second,9);
   lights.ember(x,h+.12,z,4.32,1.22,r.id,a);
  }
 }
 const party=['market','stilt','forest','canal','cave','moon','farm'].includes(style);
 if(party){
  const ribbons=facets(T),festive=style==='stilt'||style==='moon'||style==='cave';
  for(const z of [north,south]){
   if(!festive&&z===north&&style!=='market')continue;
   const sag=style==='market'?1.5:1.02;
   const chain=i=>[-6+i*.6,y+6.64-sag*sin(PI*i/20),z+.25*sin(PI*i/20)];
   for(let i=0;i<20;i++){
    const a=chain(i),b=chain(i+1);
    ribbons.masonry(19);timber(ribbons,a,b,.036,wood);ribbons.masonry(0);
    if(festive||i%4===1){
     if(!festive||i%3===1){
      const [x,h,v]=a;
      ribbons.ember(x,h-.46,v,2.56,.94,r.id,i%2);
      ribbons.brass(x,h-.24,v,.036,.036,.24,wood,4);
      ribbons.glass(x,h-.72,v,.18,.28,.22,i%2?awning:glaze,10,0,0.44);
      ribbons.glass(x,h-.5,v,.28,.17,.28,i%2?awning:glaze,10,0.44,1);
      ribbons.brass(x,h-.81,v,.067,.136,.1,paper,6);
     }
    }else{
     const shade=[awning,paper,second,roof][i%4];
     ribbons.pennant(a,b,[a[0]+.4,a[1]-.46-.28*sin(i*7)**2,a[2]+.22],shade,landHash(i,z));
    }
   }
  }
  const garlands=ribbons.mesh(sky.bright);garlands.userData.fabric=true;group.add(garlands);
 }
 if(water){
  const harbour=hamlet(T,walls,sky,group,spin,grove,r.book,1,seed);
  for(const d of [-1,1]){
   const z=d<0?8:-9;
   // The keel runs along the end face. Leave the full rocking envelope
   // outside the boards, including the flared rub rail and the sail.
   harbour.skiff(d*berth,z,d*PI/2);
   for(const end of [-1,1]){
    const post=d*(pierEnd+.16),v=z+end*.91;
    trim.post(post,-.27,v,.119,.103,y+.53,wood,8);
    trim.brass(post,y+.203,v,.122,.127,.067,'#e7ae68',8);
    // A slack line turns down inside the gunwale as the tide lifts it.
    const line=u=>[mix(post,d*(berth+.24),u),mix(y+.172,.69,u)-.085*sin(u*PI),mix(v,z+end*.76,u)];
    for(let k=0;k<4;k++)beam(line(k*.25),line((k+1)*.25),.033,'#d79f65');
    beam(line(1),[d*(berth+.24),.27,z+end*.76],.033,'#d79f65');
   }
   for(let j=0;j<12;j++){
    const x=d*(4.6+.55*sin(j*7)),u=j*1.3-9+rand()*.36;
    if(style==='stilt'||style==='cave'){
     trim.drum(x,.033,u,.29,.31,.045,style==='stilt'?'#64ad65':'#905694',7);
     if(j%3===1)for(let a=0;a<5;a++)lights.drum(x,.06,u,.061,.012,.18,'#ffc6e8',5,.12*sin(a*1.257),.12*cos(a*1.257));
    }
   }
  }
 }
 if(!water){
  // Share every cross-section, including both curbs. The longitudinal
  // coordinate stays in town space instead of restarting at each slab.
  const path=style==='moon'?'#9289b6':style==='high'?'#a4969b':style==='market'?'#da9959':'#cba375';
  const section=z=>{
   const bend=streetBend(t,z),half=streetHalf(z);
   const left=settEdge(t.x,z,-1),right=settEdge(t.x,z,1);
   // Preserve the inlaid compass at the centre of the square.
   const wear=ramp(2.25,4,abs(z));
   return (d,offset=0,h=.041)=>[bend+d*(half+offset+wear*(d<0?left:right)),ground+h,z];
  };
  let a=section(-53.95);
  for(let i=0;i<83;i++){
   const z=(i-41)*1.3;
   for(const end of [z,z+.65]){
    const b=section(end);
    trim.inlay(a(-1),b(-1),b(1),a(1),54,0,0,1,1,path);
    for(const d of [-1,1]){
     trim.quad(a(d),b(d),b(d,.069,-.003),a(d,.069,-.003),'#806560');
     trim.quad(a(d,.069,-.003),b(d,.069,-.003),b(d,.069,-.13),a(d,.069,-.13),stone);
    }
    a=b;
   }
   // Retain the address-seeded flower beds, moving them clear of the curb.
   const bend=streetBend(t,z),half=streetHalf(z);
   if(i%4===0||style==='market')for(let j=0;j<6;j++){
    const x=bend+(rand()-.5)*half*2;
    trim.stone(x,ground+.023,z+rand()-.5,.05+rand()*.14,.036,rand()<.5?'#846577':'#dcc69b',5);
   }
   for(const d of [-1,1]){
    if(rand()>.38){
     const size=.39+.52*rand(),x=bend+d*(half+.16+1.14*size);
     if(clearWalk(x,z,size)&&porchDistance(t,x,z)>1.23+size&&abs(abs(z)-25)>1.33+size)grove.flowers(x,ground+.04,z,size);
    }
   }
  }
 }
 const mill=t.landmark.endsWith('wheel')?millSeat(t,r.id,index,y):null;
 villageWonder(T,t,y,sky,walls,trim,lights,grove,spin,group,r.book,seed,mill);
 const signs=signPainter(T,group,1,2);
 if(mill){
  signs.sign(t.landmark,mill.front,y+5.74,0,4.12,-t.side*PI/2,mill.enamel);
 }else{
  // A freestanding plaque, with both feet on the monument plinth.
  const boardX=t.side*7.59,boardY=y+1.38,sill=boardY-signHalfHeight(4.36);
  for(const z of [-1.49,1.49]){
   trim.post(boardX,y+.046,z,.117,.073,sill-y-.048,wood,8);
   trim.brass(boardX,y+.059,z,.166,.112,.206,'#ce9253',8);
  }
  trim.block(19,boardX,sill-.126,0,.207,.126,4.52,wood,'both');
  signs.sign(t.landmark,boardX,boardY,0,4.36,-t.side*PI/2);
 }
 const l=named,name=t.name+' '+trades[(r.id+index)%4];
 const L=-l.d*(l.depth*.5+.442);
 signs.sign(name,l.x+L*cos(l.angle),y+l.y+fascia.centre,l.z+L*sin(l.angle),fascia.width,-l.d*PI/2-l.angle);
 signs.finish();
 yield;group.add(walls.mesh(sky.rock));
 yield;group.add(trim.mesh(sky.rock));
 yield;group.add(lights.mesh(sky.bright),paint.mesh(sky.shop),grove.mesh());
 // Collectible enamel postmark, visible from either direction of approach.
 const stamp=facets(T),dye=style==='snow'?'#4c9dda':style==='moon'?'#af79ef':'#eb6951';
 for(let j=0;j<32;j++){
  const p=(i,r,z)=>[r*sin(i*PI/16),r*cos(i*PI/16),z];
  const radius=i=>.92+(i%2?.052:0);
  stamp.tri([0,0,0],p(j,.77,0),p(j+1,.77,0),dye);
  stamp.quad(p(j,.77,0),p(j,radius(j),0),p(j+1,radius(j+1),0),p(j+1,.77,0),'#ffeda2');
 }
 for(let side of [-1,1])for(let i=0;i<10;i++){
  const pt=k=>[(k%2?.28:.636)*sin(k*PI/5),(k%2?.28:.636)*cos(k*PI/5),.026*side];
  stamp.tri([0,0,.058*side],pt(i),pt(i+1),'#fffad1');
 }
 const coin=stamp.mesh(sky.bright);coin.userData.fabric=true;group.add(coin);
 group.userData.move=now=>{
  coin.visible=g.bay?.region.id===r.id&&!((g.bay.log.postmarks||0)&1<<index);
  coin.position.set(0,t.ground+3.82+.22*sin(2.43*now),0);
  coin.rotation.set(.12*sin(now),.61*sin(now*1.75),.14*cos(now*2.11));
  for(const [m,axis,speed] of spin){
  if(axis==='moor'){m.position.y=.062*sin(now*1.63+speed);m.rotation.z=.083*sin(now*1.26+speed)}
  else m.rotation[axis]=now*speed;
 }};
 return group;
}

// One page of painted details for the ten regions. Mipmapped ink holds
// together on the long approach, down to the silhouette of a potted plant.
function shopPaint(T,U,common){
 const page=document.createElement('canvas');page.width=page.height=1024;
 const k=page.getContext('2d'),r=random(79222);
 const rect=(x,y,w,h,col)=>{k.fillStyle=col;k.fillRect(x,y,w,h)};
 const disc=(x,y,R,col)=>{k.fillStyle=col;k.beginPath();k.arc(x,y,R,0,TAU);k.fill()};
 const paint=(path,c)=>{k.fillStyle=c;k.fill(new Path2D(path))};
 const line=(path,c,w)=>{k.strokeStyle=c;k.lineWidth=w;k.stroke(new Path2D(path))};
 const gold='#ffdb89',cream='#fff0b5',brown='#452538';
 k.lineCap='round';k.lineJoin='round';
 for(let i=0;i<4;i++){
  k.save();k.translate(i*256,0);
  k.translate(0,256);
  rect(0,0,256,256,brown);disc(128,128,115,gold);disc(128,128,106,['#ab403d','#236c74','#c25a36','#645584'][i]);
  for(let j=0;j<28;j++)disc(128+96*cos(j*PI/14),128+96*sin(j*PI/14),3,cream);
  if(i===0){
   rect(62,80,132,96,cream);paint('M62 80H194L128 137Z',gold);
   line('M59 82L128 138L197 82','#a94b37',8);disc(128,136,13,'#d64232');
  }else if(i===1){
   paint('M67 115H165Q162 178 129 178H105Q73 168 67 115Z',cream);
   line('M164 124C210 110 200 164 151 160M60 187H184',cream,11);
   for(const x of [97,127])line('M'+x+' 91q-11 -11 1 -20t1 -20',gold,8);
  }else if(i===2){
   for(const x of [88,128,168])disc(x,118,x===128?45:32,cream);
   paint('M64 135H192L177 183H79Z',gold);
   for(const x of [88,117,146])line('M'+x+' 157l5 12','#c25a36',7);
  }else{
   for(let j=0;j<6;j++)disc(128+39*cos(j*PI/3),128+39*sin(j*PI/3),27,cream);
   disc(128,128,28,'#df6e55');disc(128,128,19,gold);
  }
  k.restore();
 }
 k.save();k.beginPath();k.rect(0,512,1024,512);k.clip();
 rect(0,512,1024,512,'#6e5062');
 for(let row=9;row>=-1;row--)for(let j=-1;j<14;j++){
  k.save();k.translate(j*79+row%2*39,506+row*55);
  const f=204+floor(47*r()),base='rgb('+f+','+f+','+(f-7)+')';
  paint('M1 0H79V55Q39 76 1 55Z','#715260');
  paint('M3 0H76V49Q41 67 3 49Z',base);
  line('M6 48Q40 64 72 48','#ffefc3',3.5);
  line('M13 11L8 42M66 23L65 39','#fff3e64d',4);
  k.restore();
 }
 k.restore();
 const art=new T.CanvasTexture(page);art.anisotropy=4;
 const material=new T.ShaderMaterial({uniforms:{...U,art:{value:art}},side:T.DoubleSide,vertexColors:true,alphaToCoverage:true,
  vertexShader:`
   attribute vec2 site;varying vec2 siteData;
   varying vec3 P,N,tint;varying vec2 st;
   void main(){
    siteData=vec2(site.x,dot(position.xz,vec2(.17,-.24)));
    tint=color;st=uv;P=(modelMatrix*vec4(position,1.)).xyz;
    N=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
   }`,fragmentShader:common+paintGLSL+roofWearGLSL+coastGLSL+`
   uniform sampler2D art;
   varying vec3 P,N,tint;varying vec2 st;
   void main(){
    float coverage=coastCoverage(canopyWeight);
    vec3 eye=normalize(cameraPosition-P),normal=normalize(N)*sign(dot(N,eye));
    float d=length(cameraPosition-P);
    float sun=max(0.,dot(normal,sunDir));
    float shade=occlusion(P+normal*.073);
    vec3 tex=texture2D(art,st).rgb;
    vec3 col;
    if(st.y<.5){
     vec3 tile=pow(tint,vec3(.68))*tex;
     if(paintLoaded>.5){
      vec2 uv=vec2((st.x-.003)/.994,(.496-st.y)/.492);
      bool warm=tint.r>tint.b*1.37;
      // Tint the ridge course as a whole. The shadow under each
      // hand-painted tile runs with the actual pitch of the roof.
      vec3 fired=pigmentAt(warm?23.:14.,uv*vec2(2.,1.));
      vec3 glaze=pow(tint,vec3(.58));
      // Clay and slate inherit guild colours without flattening the edges.
      tile=mix(fired,glaze*(.154+1.54*inkValue(fired)),warm?.34:.43);
      tile=seasonTiles(tile,uv*vec2(7.,4.)+siteData.y,uv.y,inkValue(fired),d);
     }
     col=tile*(.62+.38*normal.y+.33*sun)+solar()*(.073*sun+.05);
     col*=mix(vec3(1.),vec3(.53,.59,.84),shade*.8+night*.41);
    }else{
     col=tex*(.88+.21*sun);
     col*=mix(vec3(1.),vec3(.71,.71,.88),shade);
    }
    float air=1.-exp(-max(0.,d-9.)*(.0061+.005*storm));
    vec3 haze=mix(vec3(.46,.53,.71),mist(),.41+.59*smoothstep(68.,204.,d));
    gl_FragColor=vec4(mix(col,haze,air),coverage);
   }`});
 material.defaultAttributeValues.site=[0,0];
 return material;
}
