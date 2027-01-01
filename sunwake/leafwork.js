// One sheet shared across every zone. Each entry is a shoot, folded over
// a limb in 3D. R = pigment value, G = split light, B = bloom or snow.
const leavesByName={oak:0,fir:1,ivy:2,cherry:3,maple:4,birch:5,beech:6,poplar:7,
 cedar:8,willow:9,ginkgo:10,acacia:11,laurel:12,elder:13,fern:14,hydrangea:15};
function leafPrints(T){
 const page=document.createElement('canvas'),ctx=page.getContext('2d'),r=random(863215);
 const tile=matchMedia('(pointer:coarse)').matches?256:384;
 page.width=page.height=4*tile;
 // Outline and lit half share a midrib. These paths are traced once,
 // before flight, regardless of how many hills are in view.
 const outlines=[
  'M0 0 Q.09 -.63 .29 -.43 Q.39 -1.16 .57 -.62 Q.77 -1.13 .79 -.43 Q1.12 0 .8 .36 Q.68 1.12 .55 .54 Q.37 1.05 .27 .37 Q.1 .64 0 0',
  'M0 0 Q.15 -.67 .39 -.53 L.35 -.89 .57 -.59 .6 -.98 .71 -.45 1 -.17 .74 .25 .8 .6 .49 .43 .43 .75 .33 .47 Q.1 .59 0 0',
  'M0 0 C.16 -1.11 .73 -.74 1 -.14 C.95 .34 .35 1.24 0 0',
  'M0 0 Q.01 -.51 .22 -.51 L.15 -.87 .46 -.61 .43 -1 .65 -.54 .74 -.66 .71 -.34 1 -.05 .69 .26 .73 .49 .55 .39 .39 .97 .38 .61 .09 .81 .19 .4 Q0 .43 0 0',
  'M0 0 Q.29 -.96 .68 -.98 Q1.11 -.71 .88 -.12 L.68 0 .98 .17 Q.91 .89 .59 .94 Q.24 .8 0 0',
  'M0 0 Q.12 -.71 .39 -.72 Q.68 -.68 1 -.05 Q.54 .64 .27 .69 Q.06 .57 0 0'
 ].map(d=>new Path2D(d));
 const litHalf=new Path2D('M.04 -.02 Q.36 -.23 .89 -.08 Q.74 -.28 .64 -.32 Q.31 -.62 .04 -.02Z');
 const glint=new Path2D('M.19 -.36 Q.41 -.57 .72 -.29 Q.49 -.38 .43 -.27 L.39 -.34 Q.31 -.31 .19 -.36 M.64 -.18 Q.77 -.25 .89 -.09 L.81 -.11Z');
 const fold=new Path2D('M.05 .01 Q.34 .33 .71 .11 Q.5 .39 .31 .29Z M.49 .03 Q.64 .03 .76 .21 L.71 .18Z');
 const vein=new Path2D('M0 0 Q.48 -.16 .89 -.09 Q.45 -.09 0 .06 M.23 0 L.39 -.41 .28 -.065 M.41 -.08 L.6 .26 .46 -.08 M.53 -.1 L.71 -.32 .57 -.1');
 const ribs=new Path2D('M.13 .01 Q.25 .03 .33 .33 L.24 .12Z M.31 -.05 Q.42 -.14 .54 -.45 L.44 -.16Z M.51 -.09 Q.67 0 .73 .21 L.64 .06Z M.68 -.1 L.79 -.22 .72 -.08Z');
 const flecks=new Path2D('M.26 -.23 L.33 -.32 .31 -.22Z M.52 -.39 L.59 -.49 .57 -.38Z M.57 .19 L.66 .23 .64 .31Z M.38 .22 L.42 .23 .43 .29Z');
 // Shape, shoot count, pairs, length, width ratio, rise and blossom.
 const prints=[
  [0,23,4,61,.45,.21],null,null,[2,25,4,50,.46,.27,.38],
  [3,21,4,60,.59,.14],[1,29,4,44,.61,.62],[2,24,4,56,.48,.37],
  [5,22,5,50,.67,.76],[2,31,7,55,.17,.18],[2,22,5,88,.16,.87],
  [4,21,4,48,.72,.44],[5,19,7,43,.35,.25],[2,18,4,74,.34,.49],
  [5,19,5,52,.41,.57,.19],[2,9,11,61,.21,.94],[5,22,3,66,.58,.42,.44]
 ];
 const dye=(x,y=0,z=0)=>'rgb('+[x,y,z].map(k=>round(255*clamp(k))).join(',')+')';
 function line(x,y,X,Y,w,v){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=dye(v,.018);ctx.lineWidth=w;ctx.stroke();
 }
 function leaf(x,y,angle,l,w,v,g=0,b=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(l,w);
  ctx.fillStyle=dye(v*.78,g*.38,b);ctx.beginPath();ctx.moveTo(0,0);
  ctx.bezierCurveTo(.24,-1.42,.63,-.81,1,-.12);ctx.bezierCurveTo(.77,.31,.39,1.47,0,0);ctx.fill();
  ctx.fillStyle=dye(v,g,b);ctx.beginPath();ctx.moveTo(0,0);
  ctx.bezierCurveTo(.24,-1.42,.63,-.81,1,-.12);ctx.quadraticCurveTo(.41,-.32,0,0);ctx.fill();
  ctx.fillStyle=dye(v+.12,g+.1,b);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.81,-.17);ctx.lineTo(.19,.044);ctx.fill();
  ctx.fillStyle=dye(v*.94,g+.13,b);ctx.fill(ribs);
  ctx.restore();
 }
 function floret(x,y,size,v,b){
  for(let j=0;j<5;j++){
   const t=j*1.2566+x;
   ctx.fillStyle=dye(v+.12*sin(t),.09,b);
   ctx.beginPath();ctx.ellipse(x+cos(t)*size*.64,y+sin(t)*size*.64,.81*size,.55*size,t,0,TAU);ctx.fill();
   ctx.fillStyle=dye(v+.29,.33,b);
   ctx.beginPath();ctx.ellipse(x+cos(t)*size*.95,y+sin(t)*size*.95,.41*size,.27*size,t,0,TAU);ctx.fill();
  }
  ctx.fillStyle=dye(1,.94,.01);ctx.beginPath();ctx.arc(x,y,size*.38,0,TAU);ctx.fill();
 }
 function branch(pageID){
  const [shape,count,pairs,length,width,rise,bloom]=prints[pageID],fern=pageID===14;
  // The lower centre of the print is a socket on the physical branch.
  // Follow a leader, splitting it into alternating side shoots. Leave
  // windows of sky between them, even in the middle of a large tree.
  const shoots=[];
  if(fern){
   for(let j=0;j<count;j++){
    const spread=cos(j*2.4+.28*r());
    shoots.push([255+12*spread*r(),497,258+spread*174,33+144*r(),j/count]);
   }
  }else{
   const sweep=(r()-.5)*89,arms=round(count*.43);
   const stem=t=>[256+sweep*t+19*sin(5*t),499-418*t];
   for(let j=0;j<arms;j++){
    const t=j/arms,T=(j+1)/arms,side=j%2?1:-1;
    const [x,y]=stem(t);
    line(x,y,...stem(T),10-8*t,.093+.23*t);
    const reach=(.73+.27*r())*(1-.55*t*t);
    const X=mix(x,256+side*191,reach),Y=max(59,y-64-78*r()-rise*51);
    const u=mix(x,X,.49)+side*18,q=mix(y,Y,.49)+17;
    line(x,y,u,q,5-2*t,.13+.19*t);
    shoots.push([u,q,X,Y,t],[u,q,mix(u,X,.44)-side*18,max(54,Y-22-43*r()),t+.05]);
    if(j%3!==1)shoots.push([mix(x,u,.61),mix(y,q,.61),X,mix(Y,q,.69)+r()*21,t*.74]);
   }
   const [x,y]=stem(.73);
   shoots.push([x,y,...stem(1),.94]);
  }
  for(const [x,y,X,Y,level] of shoots){
   const a=r()*TAU,bend=(r()-.5)*41,v=.09+.28*level+.18*r(),crown=r()<(bloom||0);
   let u=x,q=y;
   for(let i=0;i<=pairs;i++){
    const t=i/pairs,f=t*(2-t),U=x+(X-x)*t+bend*(f-t)*3,V=y+(Y-y)*t-87*(f-t);
    const dir=atan2(Y-y-87*(1-2*t),X-x+3*bend*(1-2*t));
    if(i)line(u,q,U,V,3.8-2.3*t,v*.74);
    u=U;q=V;
    for(let side=-1;side<=1;side+=2){
     if(!fern&&i>0&&i<pairs&&r()<.13)continue;
     const angle=dir+side*(1.14-.58*t+.31*(r()-.5));
     const L=length*(fern?.96:.78)*(.75+.49*r())*(1-(fern?.7:.31)*t);
     const value=v+.12*(1-q/512)+.19*t+.22*r(),lit=max(0,value-.46);
     ctx.save();ctx.translate(u,q);ctx.rotate(angle);ctx.scale(L,side*L*width);
     // Paint the underside, reflected sky and rolled edge together.
     // Mipmaps integrate the smaller marks on distant branches.
     const wash=ctx.createLinearGradient(.32,.67,.49+.34*t,-.61);
     wash.addColorStop(0,dye(value*.57,lit*.08));
     wash.addColorStop(.32,dye(value*.43,lit*.05));
     wash.addColorStop(.54,dye(value*.82,lit*.19));
     wash.addColorStop(.86,dye(value*1.03,lit*.61));
     wash.addColorStop(1,dye(value+.11,lit+.09));
     ctx.fillStyle=wash;ctx.fill(outlines[shape]);
     ctx.fillStyle=dye(value*.61,lit*.08);ctx.fill(fold);
     ctx.fillStyle=dye(value,lit*.76);ctx.fill(litHalf);
     ctx.fillStyle=dye(value+.117,lit*1.18+.056);ctx.fill(glint);
     ctx.fillStyle=dye(value*.84,lit*.28+.054);ctx.fill(ribs);
     ctx.fillStyle=dye(value+.14,lit+.18);ctx.fill(vein);
     if(value>.61){ctx.fillStyle=dye(value+.07,lit+.24);ctx.fill(flecks)}
     ctx.restore();
    }
    if(crown&&i>=pairs-1){
     const clustered=pageID!==3;
     for(let b=0;b<(clustered?11:4);b++){
      const d=(clustered?7:11)*sqrt(b),angle=b*2.4+a;
      floret(u+cos(angle)*d,q+sin(angle)*d,(clustered?5:7)+4*r(),v+.32*r(),.61+.39*r());
     }
    }
   }
  }
 }
 for(let pageID=0;pageID<16;pageID++){
  ctx.save();ctx.translate(tile*(pageID%4),tile*floor(pageID/4));ctx.scale(tile/512,tile/512);
  ctx.beginPath();ctx.rect(6,6,500,500);ctx.clip();
  ctx.lineCap='round';
  const fir=pageID===1,ivy=pageID===2;
  if(ivy){
   for(let j=0;j<6;j++){
    const x=48+j*81,l=297+r()*169,offset=r()*8;
    let X=x,Y=508;
    for(let i=1;i<=18;i++){
     const t=i/18,y=505-l*t,q=x+22*sin(t*5+offset)+10*sin(t*13+offset);
     line(X,Y,q,y,4-2*t,.28);X=q;Y=y;
     const a=-1.57+(i%2?1:-1)*(.53+r()*.9);
     leaf(q,y,a,(22+r()*19)*(1-.33*t),29*(1-.41*t),.26+.54*r(),.17*r());
     if(r()>.87)floret(q,y,8+r()*6,.85,1);
    }
   }
  }else if(!fir)branch(pageID);
  else{
   for(let pass=0;pass<2;pass++){
    const n=24;
    for(let i=0;i<n;i++){
     const t=i/n,side=i%2?1:-1,x=256+19*sin(t*7),y=493-t*392;
     const reach=side*(194-46*pass)*(.37+.62*sin(.45+t*2.66))*(.78+.3*r());
     const X=x+reach,Y=max(44,y-(.4+.6*r())*(115+64*(1-t)));
     line(256,510,x,y,11*(1-t)+3,.155);
     line(x,y,X,Y,5,.22+.18*pass);
     const count=13;
     for(let k=0;k<=count;k++){
      const f=k/count,h=mix(x,X,f)+side*12*sin(f*PI),v=mix(y,Y,f)+6*sin(f*PI);
      const light=.13+.19*t+.13*f+.21*pass+.21*r();
      const a=atan2(Y-y,X-x)+(k%2?1:-1)*(.33+r()*.7);
       const L=(35+43*r())*(1-.23*t);
       line(h,v,h+L*cos(a),v+L*sin(a),5,light);
       for(let j=0;j<12;j++){
        const p=j/12;
        leaf(h+p*L*cos(a),v+p*L*sin(a),a+(j%2?1:-1)*.75,(12+18*r())*(1-p*.4),4+r()*3,light+r()*.25,r()*.17,pass*.8+.18*t);
       }
     }
    }
   }
  }
  ctx.restore();
 }
 const tex=new T.CanvasTexture(page);
 // Sample covered colour in the shader. Premultiply before filtering
 // so thin leaf edges don't acquire a bright fringe in lower mips.
 tex.premultiplyAlpha=true;
 tex.anisotropy=2;
 return tex;
}

// Fix the foliage profile at startup. Rotating a phone must never
// replant the meadow or shift the canopy handoff.
const phonePlants=matchMedia('(pointer:coarse)').matches&&min(window.screen.width,window.screen.height)<600;
// Full-size foliage is kept until its projected spread is small. These
// constants also drive the CPU cull and the complementary far paint pass.
// Herbs use the meadow footprint, including its longer overhead reach.
// Keep them eligible across the streamed tile until the root test.
// Lengthen the handoff outward without dropping any close detail.
const canopyOverlap=phonePlants?8:14;
const twigEnd=phonePlants?30:39,branchEnd=phonePlants?54:68;
const crownRange=(kind,size)=>kind===4||kind===5?148:min(148,(kind===6?56:81)+size*20)+canopyOverlap;
// Keep full detail at the same distance and taper individual tips longer.
const treeReach=phonePlants?4:4.25;
// Rounded sprays are also used to build large street and landmark trees.
// Only compact bushes should finish the transition in the short grass band.
const detailReach=(shrub,span)=>shrub?mix(2.45,treeReach,ramp(1.65,3.75,span)):treeReach;
const leafFade=`
 // Fixed geometry. Stagger the opacity by spray while preserving both
 // endpoints, including when reversing or pausing during a transition.
 float sprayOpacity(float weight,float phase){
  return weight+.72*(fract(phase)-.5)*weight*(1.-weight);
 }
`;
// A large branch can still span forty pixels over the next hill. Keep
// its supporting sprays until then, without sending the twigs, individual
// leaves or flowers that far. Small plants still follow the grass.
function crownSupport(body,dist2,span,rank,shrub){
 if(body===1||span<.78)return body;
 const range=min(shrub?74:116,(shrub?34:39)+span*16)*(phonePlants?.76:1)*(.88+.12*rank);
 const end=min(crownRange(0,span),(shrub?1.29:1.48)*range);
 if(dist2>=end*end)return body;
 return max(body,ramp(end,.69*range,sqrt(dist2)));
}
const crownBlend=`
 float paintedShare(float k,float span,float depth){
  float reach=min(148.,(k==6.?56.:81.)+span*20.);
  return smoothstep((k==6.?.58:.43)*reach,reach+${canopyOverlap}.,depth);
 }
`;

// Model-space boughs, independently tilted so the crown still reads from
// above, through a bank and from inside the canopy. The inner branches are
// retained at all 3D ranges. The fine spray fades in gradually on approach.
function branchForm(T,type){
 const p=[],brush=[],faces=[],r=random(519+type*533),fine=type===1||type===3;
 // One phase per spray, shared by all its vertices, including buds.
 const phases=[];
 let timing=0;
 const point=(x,y,z,u,v,key,tip)=>{
  p.push(x,y,z);brush.push(u,v,key,tip);phases.push(timing);return p.length/3-1;
 };
 function limb(x,y,z,a,length,rise,curl,width,roll,key,segments=2){
  const X=cos(a),Z=sin(a),tx=-Z*cos(roll),tz=X*cos(roll),ty=sin(roll);
  for(let j=0;j<=segments;j++){
   const t=j/segments,L=t*length;
   const b=width*(.6+.4*t);
   for(const side of [-1,1]){
    const d=b*side;
    const n=point(x+X*L+tx*d,y+t*rise+curl*(4*t*(1-t))+ty*d,z+Z*L+tz*d,(1+side)*.5,t,key,t);
    if(j&&side===1)faces.push(n-3,n-2,n-1,n-1,n-2,n);
   }
  }
 }
 if(type===0||type===1||type===8||type===9||type===12||type===13){
  // The crown is a spiral of overlapping sprays like Bellsong. A small
  // core stays in 3D at every range. Interleave curved sprays, branches
  // and folded terminal leaves as the pilot gets close.
  const veil=type>=12,shrub=type===8||type===9||type===13,detail=!veil&&type%2===1;
  const coarse=matchMedia('(pointer:coarse)').matches;
  // The middle sprays stay in place under the fine ones. A small
  // fraction of the triangle cost keeps the outer contour much farther out.
  const count=plantCount(veil?(shrub?4:coarse?5:6):detail?(shrub?5:coarse?6:8):shrub?5:6);
  for(let j=0;j<count;j++){
   const t=(j+.21+.36*r())/count;
   const a=j*2.399+.48*r()+(veil?3.85:detail?1.7:0),dx=cos(a),dz=sin(a);
   const y=shrub?-.425:-.093;
   if(veil||detail)timing=(j+.5)/count;
   const reach=(shrub?.51:.62)*(1-.57*t*t)*(.87+.24*r());
   const rise=(shrub?.51+.422*t:-.115+.859*t)+.127*(r()-.5);
   const width=(shrub?.282:.369)*(.83+.28*r())*(1-.18*t)*(veil?1.22:1)*(phonePlants?1.28:1);
   const roll=.51*sin(4*a)+.39*(r()-.5),bow=(shrub?.133:.097)+.056*r();
   // Twist around the midrib. The gently drooping margins cross the
   // next layer instead of forming a horizontal disc in the distance.
   const pointAt=(t,u)=>{
    const pitch=roll+.51*(t-.41);
    const edge=width*u*(.58+.36*t+.23*4*t*(1-t));
    const run=reach*t-.078*u*u*t;
    const curl=bow*(4*t*(1-t)-.56*u*u*t);
    return [dx*run-dz*edge*cos(pitch),y+rise*t+edge*sin(pitch)+curl,dz*run+dx*edge*cos(pitch)];
   };
   // The intermediate veil survives after the twigs fade. Give the
   // broadest sprays a midrib so they keep their arc in silhouette.
   if(!detail&&j%2===(veil?0:1)){
    const k=point(...pointAt(.52,0),.5,.52,0,.52);
    for(const [t,u] of [[0,-1],[0,1],[1,1],[1,-1]])point(...pointAt(t,u),.5+.5*u,t,0,t);
    for(let i=0;i<4;i++)faces.push(k,k+1+i,k+1+(i+1)%4);
    continue;
   }
   const rows=detail?(phonePlants?2:3):1;
   for(let i=0;i<=rows;i++)for(const sign of [-1,1]){
    const v=i/rows,n=point(...pointAt(v,sign),sign*.5+.5,v,0,v);
    if(i&&sign===1)faces.push(n-3,n-2,n,n-3,n,n-1);
   }
   if(!detail)continue;
   const elbow=pointAt(.5,0),end=pointAt(1,0);
   const k=point(-dz*.009,y-.009,dx*.009,-1,0,8,0);
   point(dz*.009,y-.009,-dx*.009,1,0,8,0);
   point(...elbow,0,.5,8,.5);
   faces.push(k,k+1,k+2);
   if(j%2===0){
    const s=j%4?1:-1;
    limb(...elbow,a+s*(.72+r()),reach*.61,.064+.136*r(),.039,width*.59,roll-.66*s,0,1);
   }
   if(coarse&&j%2)continue;
   if(shrub){
    // The last few leaves break out of the painted branch. Two folded
    // shoulders roll away from a ridge so they read in profile too.
    for(const side of (coarse?[1]:[-1,1])){
     // Root the small leaves near the opaque centre of the spray.
     // The transparent gaps around its margins can leave large tips adrift.
     const start=pointAt(side===1?.68:.54,.075*side);
     const angle=a+side*(.46+.56*r()),X=cos(angle),Z=sin(angle);
     const L=.071+.059*r(),w=.37*L,H=.016+.046*r();
     const leaf=(u,t,lift)=>point(start[0]+X*t*L-Z*u*w,start[1]+H*t+w*lift,
      start[2]+Z*t*L+X*u*w,u,t,7,t);
     const b=leaf(0,0,0),l=leaf(-1,.42,.13),m=leaf(0,.5,.46),q=leaf(1,.53,.03);
     const t=leaf(.04,1,-.11);
     faces.push(b,l,m,m,l,t,b,m,q,m,q,t);
    }
    continue;
   }
   const L=.032+.033*r(),w=L*.43;
   const bud=(u,v,f)=>point(end[0]+dx*L*v-dz*u*w,end[1]+w*(v+f),end[2]+dz*L*v+dx*u*w,u,v,7,v);
   const base=bud(0,-.06,0),left=bud(-1,.41,.22),mid=bud(0,.47,.79),right=bud(1,.56,-.28),tip=bud(.2,1,-.43);
   faces.push(base,left,mid,mid,left,tip,base,mid,right,right,mid,tip);
  }
 }else if(type<=3||type===14){
  const count=plantCount(type===14?8:fine?14:13);
  for(let j=0;j<count;j++){
   const t=(j+.43)/count,a=j*2.399+.4*r()+(type===14?1.39:0),h=.47-.616*t;
   if(fine||type===14)timing=t;
   const L=(.076+.457*t)*(.84+.27*r());
   limb(0,h,0,a,L,-.038-t*.17,.037+r()*.075,L*(fine?.59:.85)*(phonePlants?1.24:1),
        (r()-.5)*1.12,1,fine||type===14?2:1);
  }
 }else if(type===4){
  // Four tapered ropes share an anchor line along the rock face. Fold
  // individual leaves over the edges of the main spray for parallax.
  for(let j=0;j<4;j++){
   const u=j/6,phase=TAU*r(),len=[.67,1.07,.843,.91][j];
   const pt=(t,side)=>{
    const a=.73*sin(phase+3*t);
    const x=(j-1.5)*.208+.087*sin(t*4.8+phase);
    const z=.046+.095*sin(PI*t)+.051*cos(phase+t*4);
    const half=(.207-.093*t*t)*side;
    return [x+half*cos(a),.49-t*len+.022*side*sin(t*5),z+half*sin(a)];
   };
   const steps=phonePlants?2:3;
   for(let i=0;i<=steps;i++){
    const t=i/steps;
    for(const side of [-1,1]){
     const k=point(...pt(t,side),u+(1+side)/6,t,2,t);
     if(i&&side===1)faces.push(k-3,k-2,k-1,k-1,k-2,k);
    }
   }
   if(!phonePlants||j===0||j===3){
    const t=.132+.43*r(),[x,y,z]=pt(t,0);
    timing=(j+.5)/4;
    const d=j%2?-1:1,l=.078+.053*r(),tilt=.032+.041*r();
    const edge=(f,v,fold)=>point(x+f*d*l+v*.047,y-f*tilt+v*.034*d,z+f*l*.63+fold,v,f,7,t+f*.08);
    const a=edge(0,0,0),b=edge(.38,1,0),m=edge(.41,0,.037),c=edge(.38,-1,0),e=edge(1,0,-.022);
    faces.push(a,b,m,b,e,m,a,m,c,m,e,c);
    timing=0;
   }
  }
 }else if(type===5){
  // Upright fern fans and low coppice.
  const count=plantCount(9);
  for(let j=0;j<count;j++){
   const a=j*2.4,t=j/count;
   limb(0,-.36,0,a,.49-.26*t,.27+t*.53,.14,.11+r()*.089,(r()-.5)*1.35,0,3);
  }
 }else if(type===10){
  // A loose fan of dock leaves. Low blades bow out while young ones
  // still point up. Vary their lengths and curl around the midrib.
  for(let i=0;i<plantCount(8);i++){
   const a=i*2.4+.36*r(),x=cos(a),z=sin(a);
   const h=.19+.56*r(),len=(1-.62*h)*(.54+.38*r()),w=(.072+.092*r())*(phonePlants?1.19:1);
   const bend=(r()-.5)*.36;
   const tip=(t,d,fold)=>{
    const lead=t*len,side=d*w+bend*t*t;
    return point(lead*x-side*z,h*t+fold,lead*z+side*x,d,t,7,t);
   };
   const k=tip(0,0,0),l=tip(.38,1,.103),m=tip(.46,0,.153),q=tip(.49,-1,.09),end=tip(1,0,-.085*len);
   faces.push(k,l,m,m,l,end,k,m,q,m,end,q);
  }
 }else if(type===7){
  // Pinnae follow the arch of the rachis, in opposing tapered leaflets.
  const steps=phonePlants?4:7;
  for(let i=0;i<(phonePlants?4:5);i++){
   const a=i*2.4,X=cos(a),Z=sin(a),L=.31+.17*r(),H=.42+.24*r();
   const tip=(t,d,s,side)=>point(X*(t*L+s)-Z*d,H*t+.27*sin(t*PI)+.27*Math.abs(d),Z*(t*L+s)+X*d,0,0,6,.6*t+.4*side);
   let prev;
   for(let j=0;j<=steps;j++){
    const t=j/steps,b=.007-.004*t,n=tip(t,-b,0,0);
    tip(t,b,0,0);
    if(j){
     faces.push(prev,prev+1,n,n,prev+1,n+1);
     const w=.115*(1.1-.75*t);
     for(const side of [-1,1]){
      const l=tip(t-.06,side*w*.59,-.01,.6),p=tip(t,side*w,.049,1),h=tip(t,side*w*.53,.046,.77);
      faces.push(n,l,p,n,p,h);
     }
    }
    prev=n;
   }
  }
 }else{
  // Garden clusters and meadow pairs share the same folded petals,
  // leaves and stamens. Keep the cluster intact throughout a flyby.
  const count=plantCount(type===11?2:3),roll=random(78953);
  for(let j=0;j<count;j++){
   const a=j*2.4,d=.12+.32*roll(),x=cos(a)*d,z=sin(a)*d,H=.44+roll()*.37,y=H-.42;
   const ax=x*.37,az=z*.37;
   limb(x-ax,-.42,z-az,a,d*.37,H,0,.009,.16,5,1);
   const h=y-H*.42;
   for(const side of [-1,1]){
    const dx=cos(a+side*1.13),dz=sin(a+side*1.13);
    const leaf=(t,v)=>point(x-ax*.42+.168*t*dx-.049*v*dz,h+.117*t+.033*v,z-az*.42+.168*t*dz+.049*v*dx,v,t,7,t);
    const o=leaf(0,0),l=leaf(.33,-.83),r=leaf(.37,.86),u=leaf(.68,-.97),v=leaf(.67,.89),t=leaf(1,0);
    faces.push(o,l,r,l,u,r,r,u,v,u,t,v);
   }
   const R=(.091+.061*roll())*(phonePlants?1.16:1);
   const core=point(x,y,z,0,0,3,.22);
   for(let i=0;i<6;i++){
    const angle=a+i*TAU/6,dx=cos(angle),dz=sin(angle),lift=.18+.26*roll()+.16*sin(angle+j);
    const bud=(t,w,l,k=3)=>point(x+R*(dx*t-dz*w),y+R*(l+t*lift),z+R*(dz*t+dx*w),t,w,k,t);
    // Two lifted shoulders roll away from a crease at the throat.
    // The painted outline cuts the notch and the round lip.
    const l=bud(.56,-.431,.066),b=bud(.56,.431,.1),u=bud(1.085,-.39,.185),v=bud(1.085,.39,.127);
    faces.push(core,l,b,l,b,u,b,u,v);
    faces.push(bud(0,0,.24,4),bud(.18,-.105,.118,4),bud(.18,.105,.118,4));
   }
  }
 }
 const geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('brush',new T.Float32BufferAttribute(brush,4));
 geo.setAttribute('leafPhase',new T.Float32BufferAttribute(phases,1));
 geo.setIndex(faces);
 return geo;
}
