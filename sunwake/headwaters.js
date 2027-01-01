// Local names in survey order. A river's mark describes the shape of
// its falling water. Save files and pins still use the original site IDs.
function riverMark(id,j){
 const [mark,name,hint]=fallNames[id][j];
 return {mark,name,hint};
}
// Shared longitudinal profiles. X runs uphill from the brink and Z runs
// across the water. Negative X is the open approach across the plunge pool.
function springProfile(id,[x,s,a,d,height=1],j){
 const title=riverMark(id,j),great=title.mark==='g';
 const h=great?25.4:height*(10.3+2.86*sin(j*2.98+id+1.6)+1.54*cos(3.23*id+j));
 return {...title,x,s,c:cos(a),n:sin(a),d,h,great,seed:id*16+j,
  length:great?42:16+2.4*cos(id+j),width:great?4.22:2.48+.39*sin(j+id)};
}
function brookZ(p,x){
 const u=x/p.length;
 return p.width*(.45*sin(9*u)+.65*sin(u*4+p.seed))*ramp(0,.6,u);
}
function brookY(p,x){
 const u=clamp(x/p.length);
 return p.h*(1+u*.102+ramp(.24,.37,u)*.23+(p.great?.23:.1)*ramp(.66,.76,u));
}
function brookWidth(p,x){
 const u=x/p.length;
 return p.width*(.97+.35*sin(PI*u*2.17)**2-.28*u);
}
function springBank(p,h,x,z,warp,rock){
 const hero=p.great,L=p.length,run=clamp(x,0,L);
 if(x<-(hero?53:25)||x>L*2.12||abs(z)>L*1.82)return h;
 const y=brookY(p,run),across=abs(z-brookZ(p,run)),width=brookWidth(p,run);
 const fold=warp*.42+.56*rock+sin(z*.34+x*.13);
 // The headwall splays into two asymmetric spurs with a saddle
 // between them. Extend this shelf well behind the flight corridor.
 const ridge=abs(z+L*.23*sin(x*.114)+warp*.51);
 const extent=hypot((x-L*.58)/(L*1.46),ridge/(L*(z<0?1.64:1.25)));
 const apron=ramp(1.02,.26,extent);
 const cliff=ramp(-5,7,x+min(17,.39*across)+fold*.74);
 const rib=.5+.5*cos(.34*z+fold+.06*x);
 const crags=(.85+.37*rib+.123*rock)*p.h;
 const base=(y*.83+crags*(.51+.5*ramp(5,L,x)))*cliff*apron;
 h=max(h,base-2.1);
 const limit=width+5+.24*run;
 if(across<limit+8&&x<L+12){
  const bed=clamp((across-width+.18*fold)/3.56);
  const end=ramp(L-1,L+6,x);
  const shore=y-1.16+bed*(4.19+.26*run+rock)+end*8;
  // Keep a level lip only under the falling water. Past the spray,
  // taper the shoulder into two uneven, weathered points of land.
  const wing=ramp(width-.63,width+3.36,abs(z));
  const toe=wing*(4.1+2.1*sin(z*.73+p.seed)+1.29*fold);
  // The broadening fan needs a shallower apron below its brink.
  const shelf=p.mark==='f'?4.61:3.76;
  const ledge=mix(-2.71,shore,ramp(.17-toe,shelf+2.3*wing,x));
  const k=ramp(limit+8,limit-2,across)*ramp(L+12,L+3,x)*ramp(-19,-5,x);
  h=mix(h,ledge,k);
 }
 // Let the flow spread out as it meets the bay. Never dam the
 // downstream side with the foot of the adjoining ridge.
 if(x<1.75){
  const bank=abs(z+sin(x*.144)*1.47+.18*warp);
  const wing=ramp(width-.4,width+3.9,bank);
  const shoal=wing*(4.73+2.36*sin(z*.73+p.seed)+1.18*fold);
  const pool=ramp(width+10.7-.24*x,width+2.8-.1*x,bank);
  const t=pool*ramp(hero?-52:-24,-9,x)*ramp(1.75-shoal,-.63-shoal*1.37,x);
  h=mix(h,min(-2.56,h),t);
 }
 return h;
}
// Upland relief is anisotropic. Long watersheds carry a string of horns,
// with smaller, steep transverse ribs down their flanks. Preserve lowland
// elevation and carve the roads, railway, quests and villages afterwards.
function summitRelief(id,x,s,h,warp,rock){
 if(h<5.1)return h;
 const cold=id===2||id===9;
 const river=id===8;
 const exposure=ramp(river?8:5.1,river?30:cold?24:20,h);
 const bend=warp*1.67+9*sin(s*.024+id);
 const q=x+bend+.29*s,v=s-.23*x+(river?1.35:4.1)*rock;
 const crest=abs(sin(.026*q+.69*sin(.033*v)+.173*warp+id*1.47));
 const ridge=(1-crest)**1.58;
 const rib=1-abs(sin(.094*v-.032*abs(q)+1.51*crest+.35*rock));
 const tooth=.5+.5*cos(.062*v+.05*q+warp*.16);
 const mass=ridge*(13+tooth*19+6*rib)+rib*6.4+rock*1.26;
 const strength=cold?1.12:id===0?.94:id===6?.075:id===3?.26:id===4?.43:river?.4:.69;
 return h+strength*exposure*(mass+max(0,h-11)*.51);
}
// The range behind the last falls rises above the northern arm of the bay.
// Individual cols run into one another, with steep gullies cut by tributaries.
function foamDivide(x,s,h,warp,rock){
 if(x<66||s<244||x>388||s>620)return h;
 const q=x-150,v=s-323;
 const u=q*.911+v*.412,t=v*.911-q*.412;
 const along=t+.28*u+5.31*sin(u*.081);
 const across=u-71-17*sin(t*.045)+4*rock+warp;
 const basin=hypot(across*.78,along*.51);
 if(basin>126)return h;
 const shell=ramp(66,108,x)*ramp(244,282,s)*ramp(388,354,x)*ramp(620,556,s)*ramp(125,36,basin)*ramp(3,53,u-abs(t)*.088+warp);
 const spur=abs(sin(along*.111+u*.047+.41*warp));
 const arete=abs(across+5.1*spur);
 const horns=1-abs(sin(along*.041+.07*warp));
 const peak=32+38*horns+17*(1-spur)+rock*3;
 const fold=max(0,peak-arete*(.69+.35*spur));
 const bed=18+fold+rock*2.5+warp-6*spur;
 return max(h,bed*shell-3);
}

// Triangulate the upper reach and the veils as one uninterrupted UV
// strip. The lips and channel are derived from the same survey as the land.
function springMesh(T,sky,coast,p,group,r,current,spray){
 const b=facets(T,true),leaf=woodland(T,sky,coast.book,b,3814+p.seed),paint=biomePaint[coast.id];
 const rock=paint[3],grass=paint[2];
 const W=p.width,H=p.h,L=p.length;
 const steps=p.great?76:46;
 // Wet stone breaks in uneven, overlapping strata. The outer silhouette
 // leans into the river while the tops retreat in small grassy shelves.
 const chip=random(p.seed+51283);
 function outcrop(X,Z,top,R){
  const n=9,phi=chip()*PI,skew=R*(chip()-.5)*.78,lean=R*(.22+chip()*.61);
  const rim=Array.from({length:n},(_,i)=>{
   const a=phi+TAU*(i+chip()*.37)/n,m=R*(.71+.48*chip());
   return [m*cos(a),m*sin(a),R*(chip()-.61)*.39];
  });
  const ring=(t,s,k)=>rim.map(([u,v,q])=>{
   const f=s*(.83+.22*chip());
   // Curve the inner shoulder away from the falling sheet. Large feet
   // can otherwise meet across the pool and hide the water behind rock.
   const x=X+u*f+(1-t)*lean+k*skew,y=top*t+q*k-(1-t)*1.63;
   const side=Math.sign(Z),z=side*(Z+v*f*(.76+.17*k)+.17*skew);
   const lip=W*(.87+.17*ramp(H,0,y))+.18*sin(1.12*y+.54*x+p.seed);
   const room=1.17;
   return [x,y,side*(z>=lip+room?z:lip+room*(1+Math.tanh((z-lip-room)/room)))];
  });
  let row=ring(0,1.4,0);
  b.masonry(3);b.shell(n,6);
  for(const [t,rise,k] of [[.32,1.31,1],[.63,.84,1.6],[.71,.98,1.41],[.92,.69,1.13],[.985,.47,.74],[1,.33,.23]]){
   const next=ring(t,rise,k);
   for(let i=0;i<n;i++){
    const j=(i+1)%n;
    b.quad(row[i],next[i],next[j],row[j],t>.94?paint[4]:rock,.82+.26*chip());

   }
   row=next;
  }
  for(let i=0;i<n;i++)b.tri(row[(i+1)%n],row[i],[X,top+.051,Z],grass);
  b.masonry(0);
 }
 // Dark horizontal shelves form the overhang behind the water, with a
 // little air left between the stream and the wet wall of the cliff.
 for(let j=0;j<12;j++){
  const z=W*(j-5.5)*.22;
  const x=3.51+.31*cos(j*1.57);
  b.masonry(3);
  b.drum(x,-.61,z,1.82,1.68,H+.42,rock,9,-1.29,0,.78);
  b.stone(x-1.14,H-.99,z,1.26,.62,paint[4],10);
  b.masonry(0);
 }
 for(const d of [-1,1]){
  // Plant the banks along the bend of the stream. Only the last reach
  // needs a vertical facade; the upstream valley is actual terrain.
  b.masonry(3);
  for(let i=0;i<steps/2;i++){
   const x=i*2*L/steps;
   const width=brookWidth(p,x),y=brookY(p,x);
   const z=brookZ(p,x)+d*(width+.26+r()*.79);
   const lift=.28+r()**2*1.21;
   b.stone(x,y-2.1,z,1.14+r()*.72,2.16+lift,rock,8);
   if(i%2)leaf.bush(x,y+lift,z,1.37+r()*2.03,grass);
   if(i%5===1)leaf.flowers(x,y+lift+.25,z-d*.37,.83);
  }
  b.masonry(0);
  for(let j=0;j<23;j++){
   const depth=j/23,z=d*(W+.25+depth*10.7);
   const x=1.33+1.59*sin(j*.68+1.71*d)+r()*1.51;
   const h=H*(1.05-depth*.69+.21*r())+1.73*sin(j*1.23);
   const width=1.76+1.51*r();
   outcrop(x+.42,z+.62*d,h,width*1.34);
   if(coast.id!==4||j%4===1){
    leaf.bush(x,h+.013,z,2.51,paint[6]);leaf.ivy(x-width*.63,h+.26,z,1.85,2.4+4*r());
    if(j%5===3)leaf.tree(x+.09,h,z,2.72+r()*3.8);
   }
   const bx=x-width*.85-1.1,top=h*(.19+.49*r());
   outcrop(bx+.31,z+.42*d,top,width*1.21);
   if(j%2)leaf.bush(bx+.34,top,z,1.32+r(),grass);
   if(j%3===1)leaf.ivy(bx-.78,top,z,1.14,1.33+3*r());
  }
 }
 group.add(b.mesh(sky.rock),leaf.mesh());
 springWater(T,group,p,r,current,spray,steps);
}

// Small springs use the same moving sheets and spray as the main falls.
// Their channel begins in a cleft between two stones, close to the bank.
function islandSpring(T,sky,coast,i,isle,current,spray){
 const site=coast.islands[i],[x,s,turn]=site,[[a,b],[c,d]]=site.brook;
 const angle=atan2(b-d,a-c),seed=71*coast.id+i,rand=random(7093+seed);
 const marsh=coast.id===3,paint=biomePaint[coast.id],stone=facets(T,true);
 const leaf=woodland(T,sky,coast.book,stone,1129+seed),group=new T.Group();
 const height=marsh?.91+.37*rand():1.7+1.03*rand(),width=marsh?1.28:.86+.39*rand();
 const X=a+2.18*cos(angle)-x,S=b+2.18*sin(angle)-s;
 group.position.set(X*cos(turn)-S*sin(turn),0,-X*sin(turn)-S*cos(turn));
 group.rotation.y=angle+turn;
 isle.group.add(group);
 crag(stone,1.1,-1.55,0,1.41,height+1.38,paint[3],rand);
 crag(stone,3.53,-1.72,0,2.25,height+2.48,paint[4],rand);
 for(const side of [-1,1]){
  const reach=side*(width+1.44);
  const summit=height+.29+rand()*1.23;
  crag(stone,1,-1.64,reach,1.91,summit+1.64,paint[3],rand);
  leaf.bush(1,summit-.26,reach,1.63,paint[6]);
  if(!marsh)leaf.ivy(.09,summit-.24,reach,1.04,1.21);
  // Gravel shelves trail out downstream. Unequal banks leave room for
  // the spray, with small tussocks growing out of the shallows.
  for(let j=0;j<9;j++){
   const u=.11-.94*j+rand()*.43,z=side*(2.84+.71*rand()+.62*sin(j*.85+side));
   const top=(.28+rand()*.86)*ramp(10,0,j);
   crag(stone,u,-1.55,z,.44+rand()*.89,1.55+top,paint[j%2?4:3],rand);
   if(j%2===0)leaf.bush(u,top-.14,z,.73+rand()*.72,paint[7]);
   if(j%3===1)leaf.flowers(u,top-.08,z,.57);
  }
 }
 group.add(stone.mesh(sky.rock),leaf.mesh());
 springWater(T,group,{width,h:height,length:2.1,seed,mark:marsh?'w':i%2?'f':''},rand,current,spray,6);
}
function springWater(T,group,p,r,current,spray,steps){
 const verts=[],uv=[],head=[],index=[],dots=[],seed=[],W=p.width,L=p.length;
 const spring=L<3,fallSteps=spring?12:34;
 // Converge the upstream ribbons just before the lip, keeping the same
 // continuous UV strips. Spray follows their individual landing points.
 const mark=p.mark,flow=.89+W*.49;
 for(let k=0;k<7;k++){
  const center=(k-3)*.277,w=.232+.136*r();
  const lobe=mark==='2'?(k<3?-1:1):mark==='3'?(k<2?-1:k>4?1:0):0;
  const speed=mark==='w'?1.66:mark==='r'?.77:p.great?1.56:1+.16*lobe;
  const velocity=flow*speed*(.89+.29*r());
  const drift=sin(p.seed+k)*.19;
  function sheet(t){
   if(mark==='2')return [.55*lobe+center*.24+lobe*t*.08,.72];
   if(mark==='3')return [.58*lobe+center*.22,.56];
   if(mark==='r')return [center*.22,.47+.11*t];
   if(mark==='f')return [center*(.4+.93*t),.63+.66*t];
   if(mark==='w')return [center*.58+sin(p.seed+1)*.55*t*t,.81];
   if(p.great)return [center*(.78+.48*t),1+.18*cos(k*2)];
   return [center,1];
  }
  for(let i=-steps;i<=fallSteps;i++){
   const t=max(0,i/fallSteps),x=max(0,-i*(spring?L:L+2.7)/steps);
   const [offset,span]=sheet(t),pull=ramp(4.6,0,x);
   const down=velocity*t+1.41*t*(1-t);
   const phase=i<0?-.043*x:t;
   const j=verts.length/3;
   for(const side of [-1,1]){
    const z=brookZ(p,x)+brookWidth(p,x)*(mix(center,offset,pull)+side*w*mix(1,span,pull)*(.87+.49*t*t));
    const y=brookY(p,x)*(1-t*t)+.073*sin(4*k+z+i*.52)-.13*t*t;
    verts.push(x-down+drift*t+.067*k,y,z+.27*t*sin(k*13+t*6));
    uv.push(k*2+(side<0?0:1),phase);
    head.push((i+steps)/steps*(spring?1.4:min(6,L*.32))*(1+.25*sin(k*3.7)));
   }
   if(i>-steps)index.push(j-2,j-1,j,j-1,j+1,j);
  }
  const [edge,spread]=sheet(1);
  for(let n=0;n<(spring?9:p.great?115:mark==='r'?32:54);n++){
   const x=-velocity+drift+.067*k-.32+r()*.7,z=(edge+(r()-.5)*.43*spread)*brookWidth(p,0)+.27*sin(k*13+6);
   dots.push(x-r()*.71,.21,z);seed.push(r(),r()**2*(spring?.47:p.great?3.74:mark==='r'?.91:1.39),(.43+r()*1.86)*(spring?.54:1));
  }
 }
 const water=new T.BufferGeometry(),cloud=new T.BufferGeometry();
 water.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 water.setAttribute('head',new T.Float32BufferAttribute(head,1));
 water.setAttribute('uv',new T.Float32BufferAttribute(uv,2));water.setIndex(index);
 cloud.setAttribute('position',new T.Float32BufferAttribute(dots,3));
 cloud.setAttribute('seed',new T.Float32BufferAttribute(seed,3));
 group.add(new T.Mesh(water,current),new T.Points(cloud,spray));
}
