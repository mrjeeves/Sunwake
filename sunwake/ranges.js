// Continuous cross-sections of rock, scree, tree line and snow. End sections
// match at the tile boundary. The tiles behind the camera are reused.
function ridges(T,light,book){
 const tiles=[],length=114;
 const cold=book.landmark==='ice',blossom=book.landmark==='pagoda';
 for(let tile=0;tile<4;tile++){
  const b=facets(T),r=random(7531+tile*7387+97*book.index);
  const grove=woodland(T,light,book,b,171+tile*91+book.index*79);
  for(const d of [-1,1]){
   const offset=book.index*8+d*2.17;
   let prev;
   const steps=63;
   for(let j=0;j<=steps;j++){
    const u=j/steps,edge=sin(u*PI),s=TAU*u;
    const fold=abs(sin(1.5*s+offset))*.34+abs(sin(4*s+tile*3.671+offset))*.24;
    const valley=sin(s+offset)*.5+.5;
    const row=[];
    for(let k=0;k<21;k++){
     const v=k/20,step=TAU*v;
     const river=34.1+edge*(5.1*sin(s*1.5+tile)+5.6*fold+.764*r());
     const x=river+v*v*137+v*17;
     const relief=(.48+.52*cos(step*3.8+offset+edge*.75))*(.48+.52*sin(offset+.63*s+step*1.3));
     const glacier=abs(sin(s*2+offset*.4+step*.56+tile*.65))*.54+.46*abs(sin(4.5*s+2*step));
     const ridgeline=edge*(fold+relief*.57+glacier*.52-.485+.18*r());
     const crest=pow(v,.82)*(34+18*cos(v*27+offset)*.42+ridgeline*21)+5.8*edge*valley;
     const cliff=3.4+edge*(3.7*valley+fold*7.51);
     const y=k===0?-1.3:k===1?.48:k===2?cliff*.24:k===3?cliff*.77:
      k===4?cliff:k<8?mix(cliff,crest,(k-4)/4):crest*(.87+.294*sin(v*16+offset+edge))+1;
     const p=[d*x,y,-j*length/steps];
     row.push(p);
     if(prev&&k){
      const snow=y>(cold?11:24)+5*r(),forest=k>1&&k<10;
      const face=snow?'#e8dcec':forest?(blossom?'#a76066':'#256062'):k>10?'#736485':k<=1?'#9d8882':'#57526b';
      const a=prev[k-1],c=prev[k],e=row[k-1];
      if(d>0)b.quad(a,c,p,e,face,.8+.31*r());
      else b.quad(e,p,c,a,face,.8+.31*r());
      if(forest&&r()<.73+.251*sin(j*.292+k*.741)){
       const thick=k<7?4:2;
       for(let n=0;n<thick;n++){
        const t=r(),f=r()*.598;
        const x=mix(mix(a[0],e[0],t),mix(c[0],p[0],t),f);
        const h=mix(mix(a[1],e[1],t),mix(c[1],p[1],t),f);
        grove.tree(x,h-.48,mix(a[2],e[2],t),1.838+3.661*r(),false);
       }
      }
     }
    }
    prev=row;
   }
  }
  const peak=b.mesh(light.rock);peak.add(grove.mesh());tiles.push(peak);
 }
 return tiles;
}
// Dry exits in each bridge's own coordinates. The two shores are independent.
// At the Sound, for example, the nearest beaches lie in opposite directions.
// Survey once per sea, before terrain tiles, trees or bridge meshes are made.
function lanternSurvey(r){
 if(r.lanterns)return r.lanterns;
 const shores=[
  [[[44,-18],[42,24]],[[49,18],[54,14]],[[47,-4],[61,-25]]],
  [[[49,17],[49,-7]],[[47,-6],[47,-13]]],
  [[[47,-7],[41,12]]],
  [[[67,5],[68,-4]]],
  [[[21,33],[33,22]],[[46,5],[46,16]]],
  [[[24,-27],[49,22]]],
  [[[50,-7],[51,-8]],[[44,5],[47,-7]]],
  [[[40,-21],[41,-23]]],
  [[[50,8],[60,11]],[[43,-20],[49,16]]],
  [[[41,-11],[45,-14]],[[48,7],[46,7]]]
 ][r.id];
 const bed=new Map(),paths=[],o=origins[r.id];
 // Sample the original four corners without recursively querying this cut.
 function bank(x,s){
  const u=floor(x/2)*2,v=floor((s-1)/2)*2+1;
  function raw(i,j){
   const X=i+o.x-6,S=j+o.s-35;
   return min(gradeRoad(r.id,i,j,uncutGround(X,S,o)),railway.railBed(X,S));
  }
  return landHeight(raw(u,v),raw(u+2,v),raw(u,v+2),raw(u+2,v+2),(x-u)/2,(s-v)/2);
 }
 for(let j=1;j<r.spans.length;j+=2){
  const [X,S,a]=r.spans[j],c=cos(a),n=sin(a);
  const site=(x,z)=>[X+c*x-n*z,S-n*x-c*z];
  paths[j]=[];
  for(const d of [-1,1]){
   const [u,v]=shores[j>>1][d>0?1:0],end=bank(...site(d*u,v));
   // Arc-length spacing keeps the rise and tread consistent around turns.
   const start=20.9+.291,top=10.86+.0087*20.9**2+.24;
   // A bank parallel to the river needs a broader turn off the headland
   // so the treads keep their width along the inside handrail.
   const bend=u<35?15:max(8,(u-start)*.42),bow=abs(v)>20?.73:.96;
   let length=0;
   const curve=[];
   for(let i=0;i<=80;i++){
    const t=i/80,w=1-t;
    const x=d*(start*w**3+3*(start+bend)*t*w*w+3*(u-.27*(u-start))*t*t*w+u*t**3);
    const z=v*t*t*(3*w*bow+t);
    if(i)length+=hypot(x-curve[i-1].x,z-curve[i-1].z);
    curve.push({x,z,length});
   }
   const flights=max(2,round(length/10)),steps=max(Math.ceil(abs(top-end)/.29),round((length-5)/.66));
   const landings=flights-1,run=(length-5-1.52*landings)/steps;
   const rows=[];let k=1;
   function section(at,y,landing=false){
    while(k<80&&curve[k].length<at)k++;
    const A=curve[k-1],B=curve[k],f=clamp((at-A.length)/(B.length-A.length));
    const x=mix(A.x,B.x,f),z=mix(A.z,B.z,f),[east,north]=site(x,z);
    rows.push({x,z,y,east,north,landing});
   }
   section(0,top,true);section(3,top,true);
   let at=3;
   for(let i=1;i<=steps;i++){
    const y=mix(top,end+.09,i/steps);
    at+=run;section(at,y);
    if(i<steps&&floor(i*flights/steps)!==floor((i-1)*flights/steps)){
     at+=1.52;section(at,y,true);
    }
   }
   section(length,end+.09,true);
   for(let i=0;i<rows.length;i++){
    const a=rows[max(0,i-1)],b=rows[min(rows.length-1,i+1)];
    const scale=1/hypot(b.x-a.x,b.z-a.z);
    rows[i].dx=i?(b.z-a.z)*scale:0;rows[i].dz=i?(a.x-b.x)*scale:-d;
   }
   paths[j].push({rows,site,end,d});
   // Cut through high ground. Over low banks retain the natural shoreline
   // under the trestle. Ease only the last landing into a level clearing.
   function grade(x,s,h,foot=false){
    for(let i=2*floor((x-10)/2);i<=x+10;i+=2)for(let l=2*floor((s-11)/2)+1;l<=s+10;l+=2){
     const dd=(x-i)**2+(s-l)**2;
     if(dd>100)continue;
     const key=roadKey(i,l),old=bed.get(key),distance=sqrt(dd);
     if(old&&old.dd<dd&&(!foot||distance>5))continue;
     bed.set(key,{dd,h,foot,blend:ramp(10,4.25,distance),clear:distance<6.4});
    }
   }
   for(let i=12;i<=21;i++)grade(...site(d*i,0),9.2+.0087*i*i);
   for(const p of rows)grade(p.east,p.north,p.y-1.56);
   grade(...site(d*u,v),end,true);
  }
 }
 return r.lanterns={bed,paths};
}
// Shared sections keep each riser flush with the next tread. Landings
// carry paired lanterns, and the deeper bents get diagonal knee braces.
function lanternStair(b,id,{rows,site}){
 const wood='#60303a',red='#b94032',gold='#ffc573',slate='#3d4159',milk='#fff2be';
 const last=rows.length-1;
 const edge=(p,x,h=0)=>[p.x+p.dx*x,p.y+h,p.z+p.dz*x];
 let pier=0;
 for(let i=0;i<=last;i++){
  const p=rows[i],q=rows[i+1];
  const support=p.landing||i-pier>=6&&i<last-2&&!rows[i+1].landing&&!rows[i+2].landing;
  if(support)pier=i;
  if(q){
   const rise=q.y-p.y,cut=(i*17%29)/40;
   const a=edge(p,-1.44),z=edge(p,1.44),u=edge(q,-1.44,-rise),v=edge(q,1.44,-rise);
   b.inlay(u,v,z,a,9,0,cut,1,cut+(q.landing?.3:.17),i%3?'#ffb485':'#ffd194');
   if(abs(rise)>.0001)b.quad(u,v,edge(q,1.44),edge(q,-1.44),red);
   b.quad(edge(p,1.44,-.52),edge(q,1.44,-.52),edge(q,-1.44,-.52),edge(p,-1.44,-.52),wood);
   for(const d of [-1,1]){
    const x=d*1.44;
    b.quad(edge(p,x),edge(q,x,-rise),edge(q,x,-.52),edge(p,x,-.52),wood);
   }
  }else b.quad(edge(p,-1.44),edge(p,1.44),edge(p,1.44,-.52),edge(p,-1.44,-.52),wood);
  for(const side of [-1,1]){
   const x=side*1.24;
   if(q){
    // Smooth handrail above the stepped walking surface.
    for(const h of [.48,.92]){
     const w=h>.5?.072:.042,col=h>.5?red:wood;
     const a=[edge(p,x-w,h-w),edge(p,x-w,h+w),edge(p,x+w,h+w),edge(p,x+w,h-w)];
     const z=[edge(q,x-w,h-w),edge(q,x-w,h+w),edge(q,x+w,h+w),edge(q,x+w,h-w)];
     for(let j=0;j<4;j++)b.quad(a[j],a[(j+1)%4],z[(j+1)%4],z[j],col);
    }
   }
   const [u,y,v]=edge(p,x);
   if(!support){
    if(i%2===0)b.drum(u,y-.33,v,.064,.062,1.24,red,5);
    continue;
   }
   const base=min(y-.53,localGround(id,...site(u,v))-.44);
   b.drum(u,base,v,.226,.142,y-base+1.13,wood,8);
   if(y-base>2.45){
    timber(b,edge(p,x,-2.06),edge(p,-.1*side,-.54),.167,wood);
    b.brass(u,y-2.22,v,.228,.215,.13,gold,8);
   }
   b.brass(u,y+1.08,v,.191,.19,.106,gold,8);
   if(!p.landing)continue;
   b.glass(u,y+1.186,v,.224,.282,.43,milk,8);
   b.hood(u,y+1.616,v,.384,.086,.24,slate,8);
   b.stone(u,y+1.845,v,.081,.153,gold);
   b.ember(u,y+1.42,v,4.9,1.12,id);
  }
  if(support)timber(b,edge(p,-1.57,-.615),edge(p,1.57,-.615),.265,red);
 }
}
// Wind erodes a thicker seam above the opening. All its cross-sections
// share the inner vault used by flight, including at the two springings.
function tideArch(b,grove,r,moss){
 const phase=TAU*r(),ink='#685b72',chalk='#87788b',face='#70647e';
 const profile=[[0,-2.84],[0,0],[0,2.84],[.47,3.42],[1.32,3.65],
  [1.8,3.24],[2.86,3.53],[3.43,3.17],[3.85,1.3],[4,-1.14],
  [3.77,-2.83],[2.77,-3.71],[1.62,-3.28],[.76,-3.6]];
 function rib(i,k,z){
  const a=i*PI/32,c=cos(a),s=sin(a),t=ramp(0,3.4,k);
  const fold=sin(9*a+.34*z+phase)+.58*sin(21*a-.31*z)+.3*cos(39*a+z);
  const w=k+t*(.43*fold+1.12*c*c+.59*c);
  return [(10.9+w)*c,1.05+(11.48+w)*s,z*(1+t*(.081*fold+.31*c*c))+.5*t*sin(3*a+phase)];
 }
 const n=profile.length;
 b.masonry(3);b.shell(n,32);
 for(let i=0;i<32;i++)for(let j=0;j<n;j++){
  const p=profile[j],q=profile[(j+1)%n];
  b.quad(rib(i,...p),rib(i+1,...p),rib(i+1,...q),rib(i,...q),
   j<2?ink:j>=7&&j<=9?moss:j===4||j===11?chalk:face,.86+.11*sin(i*.73+j*.59));
 }
 b.masonry(0);
 for(let i=4;i<=28;i++){
  const z=(r()-.5)*4.2,[x,y,v]=rib(i,3.79,z);
  if(i%3!==0)grove.bush(x,y-.37,v,1.42+r()*1.54,moss);
  if([6,7,12,19,23,25].includes(i))grove.tree(x,y-.61,v,2.66+4.9*r());
  for(const d of [-1,1]){
   const [u,h,w]=rib(i,2.84,3.3*d);
   if(r()<.59){
    crag(b,u,h-1.57,w-.26*d,.81+.77*r(),1.51+r(),face,r);
    grove.bush(u,h-.19,w,1.5+r(),moss);
    if(r()<.56)grove.ivy(u,h+.11,w+.61*d,1.11+1.7*r(),1.63+3.13*r());
   }
  }
 }
 // Asymmetric shelves grow out into the banks. Bury the tree roots
 // in the same tilted caps that form the silhouette from above.
 for(const d of [-1,1]){
  const lean=sin(phase+d),base=12.65+lean*1.47;
  for(let i=0;i<24;i++){
   const a=2.4*i,t=sqrt(i/24),x=d*(archFoot+5.52*t*cos(a)),z=t*7.72*sin(a);
   const w=3.25-1.53*t+.85*r(),h=base*(1.1-.59*t*t)+1.8*sin(a*2)+2*r();
   const X=d*max(abs(x),9+w*1.27);
   crag(b,X,-1.65,z,w,h+1.65,i%3?face:chalk,r);
   grove.bush(X,h-.37,z,w*1.19,moss);
   if(i%4===1)grove.tree(X,h-.72,z,4.1+5*r());
   if(i%2===0)grove.ivy(X,h-.09,z+Math.sign(z)*w*.55,2.1+r(),2.8+3*r());
   if(i%3===1)grove.flowers(X,h+.48,z,1.23);
  }
 }
}
// Bridges are laid across the river's local normal. Their open spans are wider
// and taller than the complete steering envelope, including high cloud gates.
function* spans(T,light,book,station){
 const frames=[];
 const sea=station==null?null:waters[station];
 for(let slot=0;slot<(sea?sea.spans.length:3);slot++){
  const kind=slot===0?0:slot%2?1:2;
  if(sea){
   const [x,s,angle]=sea.spans[slot];
   const shell=flightShell(station,'bridge-'+slot,x,s,0,angle);
   if(shell&&kind===1){
    for(let i=-19;i<19;i++){
     const u=(i+.5)*1.1,h=10.86+.0087*u*u,m=.0174*u;
     shell.block(u,0,1.102,3.08,h-.24,h+.34,'floor',m,m);
    }
    for(const X of [-12,12])for(const z of [-1.25,1.25])shell.block(X,z,.61,.61,0,19);
   }else if(shell){
    const arch=i=>sin(PI*i/32);
    shell.vault(0,0,10.9,kind?7.1:4.32,i=>1.05+11.48*arch(i),
     i=>kind?3.6+14.76*arch(i):14.02,32);
    if(!kind)shell.block(0,0,39,4.96,13.96,14.8,'floor');
    else for(const d of [-1,1])shell.block(d*12.34,0,3.12,7.02,0,8);
   }
  }
  yield;
  const stairs=kind===1&&sea?lanternSurvey(sea).paths[slot]:null;
  const b=facets(T,false,true),r=random(472+book.index*124+kind*393+(kind===2?(slot-2)*157:0));
  const slate='#48405b',granite='#8a7281',cream='#dfb897',gold='#fff493';
  const moss=book.landmark==='ice'?'#d9f6ff':'#5d8e61';
  const outward=kind===1?14:10.9;
  const g=new T.Group(),grove=woodland(T,light,book,b,3188+kind*287+book.index);
  if(kind===1){
   suspensionBridge(b,grove);
  }else if(kind===2){
   tideArch(b,grove,r,moss);
  }else{
   for(let i=0;i<32;i++){
    const lo=i*PI/32,hi=(i+1)*PI/32;
    const point=(a,k,z)=>[(outward+k)*cos(a),1.05+(11.48+k)*sin(a),z];
    const band=1.35;
    const t=2.14;
    for(const d of [-1,1]){
     const rock=i%2?'#a77867':'#c89476';
     const top=(a,z)=>[(outward+band)*cos(a),14.02,z];
     b.quad(point(lo,0,d*t),point(hi,0,d*t),point(hi,band,d*t),point(lo,band,d*t),rock,.868+.191*r());
     b.masonry(true);
     b.quad(point(lo,band,d*t),point(hi,band,d*t),top(hi,d*t),top(lo,d*t),'#c7977e');
     b.masonry(false);
     b.quad(point(lo,.18,d*(t+.033)),point(hi,.18,d*(t+.033)),point(hi,.285,d*(t+.033)),point(lo,.285,d*(t+.033)),cream);
    }
    b.quad(point(lo,0,-t),point(lo,0,t),point(hi,0,t),point(hi,0,-t),slate,.62);
    if(i>2&&i<30){
     const P=point(lo,.86,t+.181);
     if(sin(i*.78)>.12){
      grove.bush(...P,1.08+r());
      grove.ivy(...P,1.69+r(),.621+r()*1.994);
      grove.flowers(P[0],P[1]+.157,P[2],.626);
     }
    }
   }
   b.box(0,13.97,0,39,.58,4.786,cream);
   b.masonry(4);
   b.box(0,14.55,0,39,.242,4.97,moss);
   b.masonry(0);
   yield* coastLine(T,light,g,b,grove,r,station);
   if(station!=null){
    const instruments=postalPlatform(T,b,railStops[station]);
    g.add(instruments);g.userData.updateBoard=instruments.userData.update;
   }
  }
  if(kind!==2)for(const d of [-1,1]){
   yield;
   {
    // Bury each approach in a stepped, tree-covered headland.
    const x=kind===1?22.63:21.58,y=kind===1?14.46:14.77;
    // Leave space for roadside interiors beside the outer bank (Three
    // Swallows). Keep the bridge, its inner approach and seed order fixed.
    const [X,S,a]=sea?sea.spans[slot]:[];
    const tight=sea&&postRoads[station].lots.some(([u,v])=>hypot(u-X-d*x*cos(a),v-S+d*x*sin(a))<20);
    const path=stairs?.[d>0?1:0];
    const post=!kind&&station!=null&&d*postOffset(station)>0;
    const office=(u,v)=>post&&d*u<24&&v<-.85;
    const clear=(u,v,r)=>!office(u,v)&&(!path||((d*u>21||abs(v)>r)&&!path.rows.some(p=>(p.x-u)**2+(p.z-v)**2<r*r)));
    const cap=path?11.42:kind?y:y-.21;
    b.masonry(3);
    b.drum(d*x,-1,0,tight?7.8:10.088,6.041,cap+.94,slate,12);
    b.masonry(0);
    b.stone(d*x,cap-.42,0,6.093,.421,moss,12);
    for(let j=0;j<23;j++){
     const t=TAU*j/23,rise=y*(.539+.471*r());
     const reach=tight&&cos(t)>0?1.65:6.793;
     const X=d*(x+reach*cos(t)),z=7.1*sin(t);
     // The sloping crown of a crag can reach 1.225 times its height.
     // Reserve the rail bed through the rock on both approaches.
     const h=path?min(rise,clear(X,z,6.3)?rise:9.35):
      kind?rise:min(rise,office(X,z)?10.55:abs(z)<4.3?11.72:abs(z)<5.8?13.95:rise);
     crag(b,X,-1,z,3.946,h+1.04,j%2?slate:granite,r);
     if((abs(z)>3.451||cos(t)>.74)&&clear(X,z,5.1)){
      // The train continues out the back of both post tunnels. Keep
      // the ledges below its wheels clear, preserving the crag sequence.
      const height=2.376+r()*6.54;
      if(!kind&&sea&&abs(z)<4.35){r();continue}
      // Limit the spread of the crown as well as the trunk position.
      // On either bank the trailing ivy belongs on the outer cliff.
      const margin=!kind&&sea?abs(z)-1.75:Infinity;
      grove.tree(X,h-.499,z,min(height,1.2*margin));
      grove.bush(X,h-.341,z,min(3.992,.83*margin));
      grove.ivy(X,h,z+(!kind&&sea?Math.sign(z):1)*1.639,3.87,2.496+r()*3.711);
     }else if(path&&j%2===0){
      grove.ivy(X+d*2.54*cos(t),h,z+2.64*sin(t),2.7,3.76);
     }
    }
    if(path)lanternStair(b,station,path);
   }
   b.masonry(3);
   b.drum(d*(outward+3),-.6,0,5.167,3.5,kind===1?10.91:14.56,slate,11);
   b.masonry(0);
   for(let j=0;j<30;j++){
    const t=j*TAU/30;
    const x=d*(outward+3+3.91*cos(t)),z=sin(t)*4.741;
    const h=1.48+9.025*r();
    crag(b,x,-1,z,2.332,h+1,j%3?slate:granite,r);
    grove.bush(x,h-.246,z,2.862);
    grove.ivy(x,h,z+1.17,2.251,1.384+r()*2.31);
    if(j%3===0&&(!stairs||abs(z)>3.75)&&!(station!=null&&!kind&&z<0&&d*postOffset(station)>0)){
     const height=2.592+r()*3.313;
     if(kind||abs(z)>2.48)grove.tree(x,h-.318,z,height);
    }
    const xx=x+cos(t)*1.47*d,zz=z+sin(t)*1.623;
    crag(b,xx,-.387,zz,1.475,.984+r()*2.278,j%3?granite:slate,r);
   }
  }
  yield;g.add(b.mesh(light.rock),grove.mesh());frames.push(g);
 }
 return frames;
}
const fallSites=[46,117,239,330,427],bridgeSites=[67,202,376];
function fallAnchor(i,b){
 return {base:fallSites[i]+(b?8*sin(b*.76+i):0),side:(i%2?-1:1)*(b%3===1?-1:1),shore:13.16+1.92*(i%3)};
}
function setShores(isles,peaks,crossings,falls,book){
 const b=book.index,type=book.landmark;
 // The first crossing sets the tone for the chapter. Other spans appear downstream.
 const first=['pagoda','bridge','spire'].includes(type)||[6,13].includes(b)?1:
  ['ice','mushroom','lily'].includes(type)&&b!==15||[14,16].includes(b)?2:0;
 function anchor(obj,s,across){
  if(obj.userData.station===s)return;
  const pt=station(s,across,b);
  obj.position.set(pt.x,0,pt.z);obj.rotation.y=-pt.angle;
  obj.userData.station=s;
 }
 return (road,roaming=false)=>{
  // Deliberately stagger the banks and leave coves between promontories.
  for(const {group,offset,side,shore} of isles){
   const base=offset+17,cycle=isles.length*16.8;
   anchor(group,base+cycle*Math.ceil((road-(roaming?cycle*.5:44)-base)/cycle),side*shore);
  }
  for(let i=0;i<peaks.length;i++){
   const z=i*114;
   peaks[i].position.z=-z-456*Math.ceil((road-(roaming?285:176)-z)/456);
  }
  for(let i=0;i<falls.length;i++){
   const {base,side,shore}=fallAnchor(i,b);
   anchor(falls[i],base+493*Math.ceil((road-(roaming?246:45)-base)/493),side*shore);
   falls[i].scale.x=side;
  }
  for(let i=0;i<crossings.length;i++){
   const base=bridgeSites[(3+i-first)%3]+(b%4)*14;
   anchor(crossings[i],base+503*Math.ceil((road-(roaming?251:42)-base)/503),0);
  }
 };
}
