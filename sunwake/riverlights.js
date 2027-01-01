// A ferry route runs along the outer river in each province. Walk the
// riverbed to find three open reaches, clear of track and port construction.
function riverLights(r){
 const id=r.id,o=origins[id];
 const sites=[];
 for(const target of [-142,22,186]){
  let best,score=Infinity;
  for(let i=-60;i<=60;i+=3){
   const s=target+i+19*sin(id*2.21),x=riverBend(id,s);
   const bearing=atan2(riverBend(id,s+5)-riverBend(id,s-5),10);
   let cost=abs(i)*.19+max(0,localGround(id,x,s))*.91;
   const cx=cos(bearing),cs=-sin(bearing);
   for(const k of [-20,0,20]){
    const X=x+k*cx,S=s+k*cs;
    if(railway.railBed(o.x+X-6,o.s+S-35)<54)cost+=50;
    if(r.towns.some(t=>hypot(X-t.x,S-t.s)<125))cost+=60;
    if(k)cost+=abs(2-localGround(id,X,S));
   }
   if(cost<score){score=cost;best=[x,s,max(7.5,localGround(id,x,s)+5),bearing]}
  }
  sites.push(best);
 }
 return sites;
}
// The timber landing sits between the Whalesong post road and the bend.
const lanternQuay={x:475,s:192};
// The tree and the paper lantern tower alternate banks down the river.
function riverBank(p,id,d){
 // At Whalesong's viaduct the north lodge sits out on a rocky point.
 // Its window, lantern ropes and trail target all use the same footing.
 const quay=id===0&&p.index===2&&d<0;
 const dx=lanternQuay.x-p.x,ds=lanternQuay.s-p.s;
 const x=quay?dx*cos(p.angle)-ds*sin(p.angle):d*19.4;
 const z=quay?-dx*sin(p.angle)-ds*cos(p.angle):d*3.6;
 const X=p.x+x*cos(p.angle)-z*sin(p.angle),S=p.s-x*sin(p.angle)-z*cos(p.angle);
 return {x,z,X,S,bank:quay?2.24:max(1.35,localGround(id,X,S)),quay};
}
function riverTower(p,id){
 const {X,S,bank}=riverBank(p,id,p.index%2?1:-1);
 return {x:X,s:S,y:bank+2+1.95*(p.index+1)};
}
function elderHeight(id,index){
 return 32+7*index+(id===2||id===9?6:0);
}
// Build these banks with the rest of the chart. An incoming trail may
// cross a lantern island well before it comes into view.
function* lanternBanks(T,sky,coast,sites){
 const seasons=[
  ['#a72d60','#ec6085','#ff9ea1','#ffdab4'],['#883546','#c44734','#f68230','#ffd263'],
  ['#28527c','#4697b4','#9adee5','#fff7f4'],['#20646c','#29a582','#86c870','#ffe8a3'],
  ['#983c3a','#da6032','#ffb62d','#fff29e'],['#572f85','#ab61cd','#f087d5','#9af9ec'],
  ['#5d7634','#a8b72c','#ffd34c','#fff3a4'],['#463677','#6567bb','#aa85d1','#ffdcef'],
  ['#135065','#167e72','#5cac6d','#d1de72'],['#27445c','#356d77','#69aca1','#c3edcf']
 ];
 function plant(p,id,index){
  const root=new T.Group(),b=facets(T,false,true),dim=facets(T);
  const seed=44783+id*263+index*357,r=random(seed),leaf=woodland(T,sky,waters[id].book,b,seed);
  const inks=seasons[id],wood=id===2?'#404465':id===5?'#663958':'#653a42',bark='#412e46';
  const winter=id===2||id===9,glow=id===5||id===7;
  const silk=glow?'#75ffe4':'#ffbc4e',gold='#f8be58';
  const phase=r()*TAU;
  const lantern=(x,y,z,R)=>{
   const art=dim;
   art.ember(x,y,z,R*7.6,.98,id,glow?1:0);
   b.masonry(0);
   b.drum(x,y-.86*R,z,R*.54,R*.62,.16*R,bark,10);
   b.drum(x,y+.84*R,z,R*.61,R*.49,.2*R,bark,10);
   // Dye the whole paper shade. The brightness threshold on plain drums
   // used to leave one dark triangle on every third panel before ignition.
   const band=[[-.71,.59,silk],[-.37,.96,glow?'#cefff6':'#fff0b5'],
    [.04,1.025,glow?'#a7ffef':'#ffe08c'],[.47,.955,silk],[.86,.57]];
   const edge=(j,i)=>[x+R*band[j][1]*cos(i*PI/6),y+R*band[j][0],z+R*band[j][1]*sin(i*PI/6)];
   art.masonry(glow?18:17);
   art.shell(12,band.length-1);
   for(let j=0;j<band.length-1;j++)for(let i=0;i<12;i++){
    art.quad(edge(j,i),edge(j+1,i),edge(j+1,i+1),edge(j,i+1),band[j][2],i%3?.995:.90);
   }
   art.masonry(0);
   for(let i=0;i<12;i++)b.tri([x,y-.89*R,z],edge(0,i),edge(0,i+1),gold);
   b.drum(x,y-1.68*R,z,.19*R,.057*R,.87*R,'#e04e3f',5);
  };
  function crown(x,y,z,S,n){
   // Overlap clusters of three sizes. The edge facing the sky catches
   // the warmest pigment. Tendrils hang from the outer branches.
   for(let j=0;j<18;j++){
    const a=phase+j*2.4,h=j/18,l=S*(1-.72*h)*(.44+r()*.42);
    const X=x+sin(a)*l,Y=y+S*(.78*h+.24*r()),Z=z+cos(a)*l;
    const W=S*(.56+.46*r())*(1-.34*h);
    const k=min(3,floor(h*3.43+r()*.55));
    leaf.spray(X,Y,Z,W*1.38,W*(winter?.94:.77),inks[k],winter?2:id===0||id===5||id===7?7:j%2,true);
    leaf.spray(X+.14*W,Y+.22*W,Z-.075*W,W*.86,W*.48,inks[min(3,k+1)],j%2);
    if(j<6&&!winter){
     const L=(1+r()*1.4)*S*(id===3?.99:.44);
     leaf.spray(X,Y-L*.27,Z,W*.71,L,inks[j%3],6);
    }
   }
   if(n%3===0){
    const f=y-3.7-r()*5;
    b.masonry(0);
    b.drum(x,f,z,.037,.044,y-f+.4,gold,5);
    lantern(x,f,z,.52+.26*r());
   }
  }
  function elder(x,y,z,d,H){
   // The twisting, fluted trunk divides above the river into broad
   // horizontal branches. Flare the roots into the riverbank.
   const spine=t=>[x-d*H*(.21*t-.052*sin(t*8.8)),y+t*H,z+H*.069*sin(t*6.2)];
   for(let k=0;k<10;k++){
    const a=k*.628,radius=min(10,(.163+r()*.117)*H),arch=.23+.12*sin(k*2.4);
    let last;
    for(let i=0;i<=5;i++){
     const t=i/5,[u,h,v]=spine(t*arch),A=a+.43*t,reach=radius*(1-t)**1.56;
     const X=u+sin(A)*reach,Z=v+cos(A)*reach,Y=h-2.6*(1-t)**2;
     const w=H*(.022+.035*sin(t*PI)+.011*t);
     if(last)b.limb(...last,w,Y-last[1],k%2?wood:bark,8,X-last[0],Z-last[2]);
     if(i===1||i===2&&k%3){
      leaf.bush(X+w*.68*sin(A),Y+w*.5,Z+w*.68*cos(A),w*1.48,biomePaint[id][6]);
      if(i===2)leaf.ivy(X+w*sin(A),Y+.29,Z+w*cos(A),w,2.18+r()*.81);
     }
     last=[X,Y,Z,w];
    }
   }
   b.masonry(9);
   b.shell(18,13);
   const thickness=t=>H*(.018+.098*(1-t)**2+.037*(1-t));
   for(let j=0;j<13;j++){
    leaf.stem(...spine(j/13),...spine((j+1)/13),thickness(j/13),thickness((j+1)/13));
    const ring=(k,a)=>{
     const t=k/13,[x,y,z]=spine(t),R=H*(.012+.098*(1-t)**2+.037*(1-t)+.006*sin(6*a+t*7));
     return [x+R*sin(a+.34*t),y,z+R*cos(a+.34*t)];
    };
    for(let k=0;k<18;k++){
     const a=-k*TAU/18,c=a-TAU/18;
     b.quad(ring(j,a),ring(j+1,a),ring(j+1,c),ring(j,c),wood,.87+.11*sin(j*.53+k));
    }
   }
   for(let k=0;k<14;k++){
    const t=.28+k*.047,a=phase+k*2.4,reach=H*(.53-.024*k)*(.73+r()*.49);
    let [X,Y,Z]=spine(t);
    const R=H*.028*(1-.36*k/14),limb=[[X,Y,Z,R]];
    for(let j=0;j<4;j++){
     const dx=reach*(.25*sin(a+j*.16)-d*.115),dz=reach*.26*cos(a+j*.16),dy=H*(j===1?.023:.069);
     X+=dx;Y+=dy;Z+=dz;
     limb.push([X,Y,Z,R*(.78-.21*j)]);
    }
    // Round the elbows without moving the lantern-bearing crowns. Smaller
    // forks break the long empty span on the way out to the blossom.
    const path=[limb[0]];
    for(let j=1;j<4;j++)for(const side of [-1,1])
     path.push(limb[j].map((v,i)=>mix(v,limb[j+side][i],.28)));
    path.push(limb[4]);
    bough(T,b,path,wood,7);
    const [u,h,v]=path[k%2?3:4],turn=a+(k%2?1.27:-1.05);
    const dx=.29*reach*sin(turn),dz=.29*reach*cos(turn);
    const tip=[u+dx,h+.088*H,v+dz,R*.052];
    bough(T,b,[[u,h,v,R*.31],[u+.57*dx,h+.032*H,v+.42*dz,R*.19],tip],wood,5);
    leaf.spray(tip[0],tip[1],tip[2],.147*H,.089*H,inks[k%3],winter?2:id===0||id===5||id===7?7:k%2,true,turn);
    crown(X,Y,Z,H*(.24-.004*k)*(.82+.38*r()),k);
   }
   crown(...spine(1),H*.227,1);
   // Grow two load-bearing boughs out of the twisting centreline.
   // Each lantern line terminates in the ferrule on its own fork.
   for(const side of [-1,1]){
    const t=.44+.046*side,[u,h,v]=spine(t-.084);
    const knot=[x-8.2*d,y+H*t,z+side*3.27], [X,Y,Z]=knot;
    const m=mix(u,X,.57),l=mix(v,Z,.56);
    bough(T,b,[[u,h,v,.86],[m,Y-1.04,l,.55],[X,Y,Z,.26]],wood,8);
    b.brass(X,Y-.14,Z,.319,.28,.43,gold,9);
    b.masonry(9);
    b.drum(X,Y+.18,Z,.238,.074,1.93,wood,7,-.86*d,.83*side);
    leaf.bush(X-.86*d,Y+1.93,Z+.83*side,2.12,inks[1]);
    forks.push(knot);
   }
   b.masonry(0);
  }
  const pins=[],forks=[];
  function lodge(x,y,z,d,quay){
   b.expose(siteWear(id,seed,true),y);
   // Eight roof hips turn up to meet the corner bells. The two river
   // corners carry the lines, with braces running back into the gallery.
   const blue=glow?'#675280':'#306878',red='#ac432c',trim='#e7a555';
   for(let j=0;j<index+3;j++){
    const Y=y+.29+j*3.9,R=3.9-.38*j,top=j===index+2;
    b.masonry(19);
    b.drum(x,Y,z,R*.74,R*.71,3.39,red,8);
    b.drum(x,Y+.41,z,R*.87,R*.86,.23,bark,8);
    b.drum(x,Y+.64,z,R*.82,R*.8,.12,trim,8);
    dim.drum(x,Y+.76,z,R*.773,R*.773,1.94,silk,8);
    b.drum(x,Y+1.86,z,R*.784,R*.784,.085,bark,8);
    b.drum(x,Y+2.7,z,R*.87,R*.91,.28,red,8);
    b.masonry(0);
    const loc=(i,w,h)=>[x+R*w*cos(i*PI/16),Y+h,z+R*w*sin(i*PI/16)];
    const eave=(i,t,h=0)=>{
     const hip=(1+cos(i*PI/2))*.5,outer=t*t;
     return loc(i,.51+.9*t+.091*hip*outer,3.31+1.26*(1-t)**2+(.68*hip-.22)*outer+h);
    };
    for(let i=0;i<32;i++){
     if(i%2===0){
      const post=loc(i,i%4?.72:.79,.64);
      b.post(...post,.092,.088,2.12,bark,6);
     }
     for(let k=0;k<4;k++){
      const u=k/4,v=(k+1)/4;
      b.inlay(eave(i,u),eave(i+1,u),eave(i+1,v),eave(i,v),14,(i%4)/4,u,(i%4+1)/4,v,blue);
      if(!(i%4))timber(b,eave(i,u,.036),eave(i,v,.036),.095,trim);
     }
     b.quad(eave(i,1,-.19),eave(i+1,1,-.19),loc(i+1,.69,3.06),loc(i,.69,3.06),wood);
     b.inlay(eave(i,1),eave(i+1,1),eave(i+1,1,-.19),eave(i,1,-.19),46,0,0,1,1,red);
     if(i%4)continue;
     const P=eave(i,1,-.14);
     timber(b,loc(i,.74,2.54),P,.21,red);
     const [u,h,v]=P;
     b.drum(u,h-.14,v,.138,.123,.47,trim,7);
     if(top&&(d===1?i===12||i===20:i===4||i===28)){
      pins.push([u,h,v]);
     }else if(top||j===0){
      b.drum(u,h-.6,v,.032,.032,.56,gold,5);
      lantern(u,h-.81,v,.256);
     }
    }
   }
   const cap=y+4.74+3.9*(index+2);
   lanternRoof(b,x,cap-.23,z,1.74,1.38,blue);
   if(quay){
    // An open approach from the lane and a fan of timber over the river.
    // Run the inner boards into the grass so the irregular bank meets them.
    b.masonry(38);
    for(let k=0;k<9;k++)b.box(x-9.48+k*.69,y-.64,z,.71,.83+.05*k,3.25,'#dab994');
    b.masonry(19);
    b.drum(x,y+.22,z,4.21,4.23,.42,wood,8);
    b.brass(x,y+.57,z,4.24,4.24,.11,trim,8);
    const at=(i,r,h)=>[x+cos(i*PI/8)*r,y+h,z+sin(i*PI/8)*r];
    for(let i=-3;i<3;i++){
     for(let k=0;k<7;k++){
     const a=3.86+.7*k,c=a+.7;
     b.quad(at(i,a,.48),at(i+1,a,.48),at(i+1,c,.48),at(i,c,.48),k%2?'#c48252':'#ae6942');
     }
    for(const h of [.32,1.01])timber(b,at(i,8.76,h),at(i+1,8.76,h),h<.5?.32:.12,wood);
    if(i===-3||i===2){
     const end=i<0?i:i+1;
     timber(b,at(end,3.92,.32),at(end,8.76,.32),.32,wood);
    }
    }
    for(let i=-3;i<=3;i++){
     const [u,,v]=at(i,8.76,0);
     b.post(u,-3,v,.19,.14,y+4.32,wood,8);
     b.brass(u,y+1.29,v,.18,.17,.12,gold,8);
     if(i%2)lantern(u,y+1.77,v,.37);
    }
    for(const side of [-1,1]){
     b.post(x-7.68,y-.24,z+side*1.96,.17,.14,2.35,wood,8);
     lantern(x-7.68,y+2.48,z+side*1.96,.49);
    }
    b.masonry(0);
    return;
   }
   for(let k=0;k<5;k++){
    const a=k*1.28+.44;
    if(cos(a)*d>-.4)leaf.tree(x+5.56*cos(a),y,z+5.56*sin(a),3.3+r()*4.3,true);
   }
  }
  for(const d of [-1,1]){
   const {x,z,bank,quay}=riverBank(p,id,d);
   const high=d===(index%2?-1:1),endBank=b.bank(),land=biomePaint[id];
   const edge=[];
   for(let j=0;j<24;j++){
    const a=j*TAU/24,R=7.24+.57*cos(3*a+phase)+.62*r(),X=cos(a),Z=sin(a);
    const point=(l,y)=>[x+X*l,y,z+Z*l];
    edge.push([point(R*1.53,-5),point(R*1.15,.13),point(R,bank-.26+.46*r()),
     point(R-.64,bank+.09+.22*r()),point(4.6,bank+.32)]);
   }
   b.masonry(3);b.shell(24,3);
   for(let k=0;k<4;k++)for(let j=0;j<24;j++){
    const u=edge[j],v=edge[(j+1)%24];
    b.quad(u[k],u[k+1],v[k+1],v[k],land[[3,4,6,1][k]]);
   }
   for(let j=0;j<24;j++){
    const [X,Y,Z]=edge[j][2];
    b.tri([x,bank+.32,z],edge[(j+1)%24][4],edge[j][4],land[1]);
     if(quay&&(X>x+1.8||abs(Z-z)<2.85))continue;
    if(j%3)crag(b,X,-2.4,Z,1.19+1.41*r(),Y+2.68,land[3],r);
    leaf.bush(X,Y+.04,Z,1.38+r()*1.68,j%3?land[6]:inks[1],j%2);
    if(j%4===1)leaf.ivy(X+(X-x)*.11,Y+.12,Z+(Z-z)*.11,2.73,2.22+r()*2.57);
   }
   b.masonry(0);
   endBank();
   if(high)elder(x,bank,z,d,elderHeight(id,index));
   else lodge(x,bank,z,d,quay);
   if(quay)continue;
   for(let k=0;k<24;k+=4){
    const Z=k*1.57-17,X=d*(8+.041*Z*Z),a=p.angle;
    const h=localGround(id,p.x+X*cos(a)-Z*sin(a),p.s-X*sin(a)-Z*cos(a));
    if(h>2.2||hypot(X-x,Z-z)<8.9)continue;
    const y=max(2.29,h+1.58);
    b.drum(X,h-.54,Z,.18,.12,y-h+.54,wood,7);
    b.drum(X,y-.16,Z,.177,.19,.17,gold,8);
    lantern(X,y+.48,Z,.571);
   }
  }
  // Pair the hooks along Z so the cords never cross. The sag vanishes
  // exactly at both anchors, including on the mirrored riverbank.
  pins.sort((a,b)=>a[2]-b[2]);
  for(let j=0;j<2;j++){
   const A=pins[j],B=forks[j],sag=min(3.7,min(A[1],B[1])-11.6);
   const node=k=>{
    const t=k/16;
    return [mix(A[0],B[0],t),mix(A[1],B[1],t)-4*sag*t*(1-t),mix(A[2],B[2],t)];
   };
   for(let k=0;k<16;k++){
    const P=node(k);
    timber(b,P,node(k+1),.112,bark);
    if(k%2){
     const [x,h,z]=P,R=.32+.093*j,L=.38+.28*sin(k*4+j);
     b.drum(x,h-L,z,.047,.049,L,gold,5);
     lantern(x,h-L-R,z,R);
    }
   }
  }
  const petals=blossomDrift(T,sky,seed+17,[inks[2],inks[3],winter?'#caf2ff':'#fff1ce']);
  const lights=dim.mesh(sky.bright);
  const radiance=lights.userData.fires;
  root.add(b.mesh(sky.rock),leaf.mesh(),petals,lights);
  root.position.set(p.x,0,-p.s);root.rotation.y=-p.angle;
  root.userData.river=true;
  root.userData.turn=()=>{
   const v=g.bay;
   root.visible=!!v;
   if(!v)return;
   petals.visible=hypot(g.coast.x-p.x,g.coast.s-p.s)<96;
   const kindled=v.log.found.horizon&1<<index;
   lights.material=kindled?sky.bright:sky.rock;
   lights.userData.fires=kindled?radiance:null;
  };
  return root;
 }
 for(const p of sites.find(a=>a.id==='horizon').points)yield plant(p,coast.id,p.index);
}
