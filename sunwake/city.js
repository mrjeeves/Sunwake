// The city is built in local coordinates, with the market town to the south.
// Stone, lit enamel and leaves are each batched. Only moving parts get pivots.
// The reflected city keeps its roofs, arches and walls. Brass studs and
// narrow joinery resolve below a ripple. Share GPU attributes with the
// original mesh and submit only the silhouette index to the water pass.
function cityMirror(T,group,model){
 const src=model.geometry,p=src.attributes.position.array;
 if(p.length<90000)return;
 const indices=new Uint32Array(p.length/3);let length=0;
 for(let i=0;i<p.length;i+=9){
  const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2];
  const bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
  // Twice the face area, squared. Preserve structural panels and spires.
  if(x*x+y*y+z*z>1){
   indices[length++]=i/3;indices[length++]=i/3+1;indices[length++]=i/3+2;
  }
 }
 const geo=new T.BufferGeometry();
 for(const [key,value] of Object.entries(src.attributes))geo.setAttribute(key,value);
 geo.setIndex(new T.BufferAttribute(indices.slice(0,length),1));
 if(!src.boundingSphere)src.computeBoundingSphere();
 geo.boundingSphere=src.boundingSphere;
 const proxy=new T.Mesh(geo,model.material);
 model.userData.noMirror=true;proxy.layers.set(2);
 group.add(proxy);
}
function cityWorks(T,sky,id,j){
 const [X,S]=wonderSurvey[id][j];
 const shell=flightShell(id,'monument'+j,X,S,wonderRise(id,j),0,!j&&id?1.55:1);
 const group=new T.Group(),b=facets(T,true),paint=facets(T),goldleaf=facets(T),jobs=[];
 const seed=151949+id*15396+j*211,r=random(seed),trees=woodland(T,sky,waters[id].book,b,seed);
 const palace=id===0&&j===0;
 const site=siteWear(id,seed);
 b.expose(site);paint.expose(site);
 const ink='#392b4e',brass='#f5ad4b',sun='#ffdd75',light='#fff5bc',pine='#22516a',blue='#2b72a0',scarlet='#c54139',chalk='#fff0ca',stone='#a27e83',ash='#625471';
 const hue=['#dd5142','#ab272d','#59a3ae','#008782','#ce5e39','#7553c0','#ed8837','#4a55b5','#2e89a5','#4273af'][id];
 const metal=['#266e87','#2b5658','#3f67a4','#285774','#215471','#473669','#677341','#37335f','#395881','#45516d'][id];
 const beam=(a,c,w,col=ink,h=w)=>timber(b,a,c,w,col,h);
 // The same fittings turn up on spires, lanterns and gatehouses. Use a
 // collared, glazed finial on the large ones and a brass stud on small caps.
 function gem(x,y,z,s,col=sun){
  if(s<.3){
   goldleaf.brass(x,y-.77*s,z,.72*s,s,.85*s,col,8);
   goldleaf.brass(x,y+.08*s,z,s,.29*s,.69*s,col,8);
   return;
  }
  goldleaf.brass(x,y-.77*s,z,.48*s,.82*s,.32*s,brass,12);
  goldleaf.ceramic(x,y-.45*s,z,.82*s,.91*s,.79*s,col,12);
  goldleaf.brass(x,y+.34*s,z,.94*s,.23*s,.43*s,brass,12);
 }
 function lamp(x,y,z,s=1){
  goldleaf.ember(x,y+.46*s,z,s*7.1,1.03,id,z<0?1:0);
  b.brass(x,y-.06*s,z,.45*s,.44*s,.16*s,ink,8);
  goldleaf.glass(x,y+.1*s,z,.5*s,.54*s,.81*s,light,8);
  b.hood(x,y+.91*s,z,.62*s,.18*s,.42*s,hue,8);
  gem(x,y+1.38*s,z,.17*s);
 }
 function bush(x,y,z,w,petal=false){
  trees.bush(x,y,z,w,petal?'#fb8295':r()<.5?'#558955':'#278270',petal?7:0);
  trees.flowers(x,y+.38*w,z,.73*w);
 }
 function sakura(x,y,z,h,pink=true,trained=false){
  const c=pink?['#ac376b','#e96181','#ff9b9a','#ffd0ad']:['#235a63','#247a63','#78a247','#bfcb55'];
  b.masonry(9);
  const bark=pink?'#71474a':'#724b42';
  b.drum(x,y-.5,z,h*.08,h*.046,h*.75,bark,10,-h*.066,h*.035);
  if(!trained)for(let j=0;j<5;j++){
   const a=j*2.4+x+z,u=cos(a)*h*.108,v=sin(a)*h*.108;
   b.drum(x+u,y-.06,z+v,h*.042,h*.018,h*.188,bark,5,-u-.027*h,-v+.015*h);
  }
  if(trained)for(let j=0;j<6;j++){
   const a=j*2.4,u=cos(a),v=sin(a);
   b.drum(x+1.53*u,y-.11,z+1.53*v,.08,.34,1.21,bark,5,-1.6*u,-1.53*v);
  }
  for(let i=0;i<12;i++){
   const a=i*2.4,d=h*(.35-.024*i),X=x+cos(a)*d-.055*h,Z=z+sin(a)*d;
   const k=h*(.48+i*.041),w=h*(.4+r()*.21);
   b.drum(x-.036*h,y+.31*h,z,h*.04,.07,k-h*.31,bark,5,X-x+.036*h,Z-z);
   trees.spray(X,y+k,Z,w*1.21,w*.94,c[floor(i/3)],pink?7:i%2,!trained);
   trees.spray(X,y+k+w*.26,Z,w*.9,w*.56,c[min(3,1+floor(i/3))],pink?7:1);
   if(i<5&&!trained)trees.spray(X,y+k-h*.18,Z,w*.38,h*.45,c[1],6);
  }
  b.masonry(0);
 }
 function pivot(x,y,z,build,animate,mat=sky.rock){
  const art=facets(T);build(art);
  const obj=art.mesh(mat);obj.position.set(x,y,z);group.add(obj);
  jobs.push((t,k,age)=>animate(obj,t,k,age));return obj;
 }
 // Bell-shaped, lacquered spires with ribs, dormers and gold finials.
 function spire(x,y,z,R,H,tint=blue,flag=false){
  const profile=[[0,1.29,ink],[.045,1.27,brass],[.09,1.25,tint],[.24,.89,tint],[.63,.46,tint],[.87,.18,brass],[.94,.14,brass],[1,.018]];
  const nn=16;
  for(let i=0;i<profile.length-1;i++){
   const [a,u,col]=profile[i],[d,v]=profile[i+1];
   const finish=col===brass?b.brass:b.satin;
   finish(x,y+H*a,z,R*u,R*v,H*(d-a),col,nn);
  }
  b.masonry(89);
  for(let i=0;i<nn;i+=2){
   const a=i*TAU/nn;
   const at=k=>[x+R*profile[k][1]*cos(a),y+H*profile[k][0],z+R*profile[k][1]*sin(a)];
   for(let k=2;k<5;k++)beam(at(k),at(k+1),.053*R,i%4?pine:brass);
  }
  b.masonry(0);
  if(palace)goldleaf.masonry(17);
  gem(x,y+H,z,R*.152);
  if(palace){
   // Amber under the eaves and a cool reflection on the steep tiles.
   // Keep the outline in the existing enamel batch even beyond lamp range.
   for(let i=0;i<nn;i++){
    const p=(i,v)=>[x+1.278*R*cos(i*TAU/nn),y+v*H,z+1.278*R*sin(i*TAU/nn)];
    goldleaf.quad(p(i,.058),p(i,.071),p(i+1,.071),p(i+1,.058),'#d6863e');
   }
   goldleaf.masonry(0);
   goldleaf.ember(x,y+H,z,4.7,.91,id);
   if(R>=4){
    for(const d of [-1,1])goldleaf.wash(x,y+.159*H,z+d*R*1.27,H*.91,.89,id,1);
   }
  }
  if(flag){
   b.brass(x,y+H,z,.076,.051,3.6,brass,6);
   pivot(x,y+H+3.38,z,q=>{
    const f=(k,h)=>[k*.74,.31*sin(k*1.4)+h,k*.157+.46*sin(k*1.2)];
    for(let k=0;k<7;k++){
     const v=n=>n>5?-.94:-1.92;
     q.canvas(f(k,0),f(k+1,0),f(k+1,v(k+1)),f(k,v(k)),k===1?sun:scarlet,landHash(x,z),k/7,(k+1)/7);
     q.masonry(89);
     q.quad(f(k,0),f(k+1,0),f(k+1,.112),f(k,.112),sun);
    }
   },(m,t)=>{m.rotation.y=.17*sin(t*2+x);m.scale.x=1+.066*sin(t*3+z)});
  }
 }
 function tower(x,z,R,H,tint=blue,base=-3,flag=false,gatePier=false){
  shell?.column(x,z,R,base,H);
  const ivory=id===2?'#d6f0f9':'#ffe2b2';
  b.masonry(38);b.drum(x,base,z,R,R,H-base,ivory,24);
  b.drum(x,base,z,R*1.16,R*1.05,(H-base)*.23,stone,24);
  b.masonry(0);
  const lip=(y,h,k,col)=>b.brass(x,y,z,R*k,R*k,h,col,24);
  for(const h of [base+(H-base)*.23,H-4.3,H-1.36]){
   lip(h,.41,1.074,ash);lip(h+.41,.19,1.086,brass);
  }
  for(let k=0;k<12;k++){
   const a=k*PI/6,c=cos(a),s=sin(a);
   const pt=(u,y,r=1.012)=>[x+R*r*c-u*s,y,z+R*r*s+u*c];
   const w=R*.146;
   // Include the whole sill and the projection of its reveals. A window
   // centred just outside a party wall can still be cut in half by it.
   const X=abs(x+R*c),Z=z+R*s,U=(w+.22)*abs(s)+.22,V=(w+.22)*abs(c)+.22;
   function joined(y){
    if(id||j)return false;
    if(abs(Z)<V+(X<20?5.38:2.8)&&y<(X<20?31:25))return true;
    if(y<23&&(abs(Z+crownPlan.curtain)<V+2.7||abs(X-82)<U+2.7&&Z<0))return true;
    if(Z>0)return y<26.1&&y+4>25&&abs(Z-46)<V+3.3&&abs(X-61.5)<U+11;
    if(X<U+16.6&&Z>-68.4-V&&Z<V-34&&y<56.4)return true;
    return abs(X-24.13)<U+7.15&&abs(Z+53)<V+17&&y<47.9-1.4*max(0,abs(X-24.13)-U);
   }
   if(!joined(H-3.65)){
    b.masonry(19);b.quad(pt(-w,H-3.65),pt(w,H-3.65),pt(w,H-1.58),pt(-w,H-1.58),ink);b.masonry(0);
    goldleaf.masonry(95);
    const glass=k%3?(palace?'#ffca77':sun):'#ffad51';
    goldleaf.quad(pt(-w*.66,H-3.27,1.018),pt(w*.66,H-3.27,1.018),pt(w*.66,H-1.81,1.018),pt(-w*.66,H-1.81,1.018),glass);
    goldleaf.masonry(0);
   }
   if(k%3===0&&!joined(base+(H-base)*.23+.64)){
    // A light shelf at the change of stone. The shaft catches gold
    // from below, with a smaller spill under the belfry windows.
    const sill=base+(H-base)*.23+.64,reach=H-3-sill;
    const accent=id===7||id===8?1:0;
    const foot=pt(0,sill,1.089);
    b.drum(...foot,.076*R,.094*R,.22,brass,8);
    goldleaf.drum(...pt(0,sill+.22,1.089),.08*R,.074*R,.12,light,8);
    goldleaf.wash(...pt(0,sill+.29,1.21),reach,palace?1.74:1.26,id,accent);
    goldleaf.ember(...pt(0,H-2.55,1.08),.62*R+2.4,.64,id,accent);
   }
   for(let y=H-11;y>base+(H-base)*.245;y-=8){
    // A slit on the inner face would protrude through the folded gate.
    if(k%2||joined(y)||gatePier&&x*c<-.99*abs(x)&&y<29.7)continue;
    b.masonry(19);
    b.quad(pt(-w,y),pt(w,y),pt(w,y+3),pt(-w,y+3),pine);
    b.tri(pt(-w,y+3),pt(w,y+3),pt(0,y+3.7),pine);
    const pane=(k/2+round(y)+round(x))%(palace?5:3)!==0?goldleaf:b;
    pane.masonry(95);
    pane.quad(pt(-w*.52,y+.38,1.023),pt(w*.52,y+.38,1.023),
     pt(w*.52,y+2.78,1.023),pt(-w*.52,y+2.78,1.023),pane===b?'#5185a5':palace?'#ffbe62':'#ee9a51');
    pane.masonry(0);
    b.masonry(90);beam(pt(-w-.18,y),pt(w+.18,y),.3,ash);
    b.masonry(89);
    if(k%4===0)beam(pt(0,y+.32,1.032),pt(0,y+2.83,1.032),.106,brass);
    b.masonry(0);
   }
   if(k%2===0)trees.ivy(...pt(0,H-4,1.09),R*.62,2+r()*6);
  }
  spire(x,H,z,R,R*(flag?2.78:2.22),tint,flag);
 }
 // True openings, with a vaulted soffit and a separate rim on each side.
 function arch(x,z,base,R,spring,H,depth,col=chalk){
  const Z=depth/2,edge=R*.18;
  shell?.vault(x,z,R,depth,i=>spring+R*sin(i*PI/10),()=>H);
  for(const d of [-1,1])shell?.block(x+d*(R+.5*edge),z,edge+.06,depth,base,H);
  for(const sign of [-1,1]){
   // Light the underside of the arch from the two springing points.
   goldleaf.wash(x+sign*(R-.67),spring-.47,z,R*1.31,1.21,id,id===7?1:0);
   for(const face of [-1,1]){
    const u=x+sign*.84*R,v=z+face*(Z+.83);
    goldleaf.wash(u,H-.19,v,-1.19*R,1.07,id,id===7?1:0);
   }
   b.masonry(38);b.box(x+sign*(R+edge*.5),base,z,edge,spring-base-.7,depth,col);b.masonry(0);
   b.masonry(90);
   b.box(x+sign*(R+edge*.5),spring-.7,z,edge+.54,.7,depth+.57,stone,'both');
   b.box(x+sign*(R+edge*.5),base,z,edge+.8,1.15,depth+.74,ash);b.masonry(0);
  }
  for(let k=0;k<20;k++){
   const pt=(i,t,d=0)=>[x+(R+d)*cos(i*PI/20),spring+(R+d)*sin(i*PI/20),z+t];
   const top=(i,t)=>[pt(i,t)[0],H,z+t];
   b.masonry(38);
   b.quad(pt(k,Z),pt(k+1,Z),pt(k+1,-Z),pt(k,-Z),ash);
   b.masonry(0);
   for(const sign of [-1,1]){
    const t=Z*sign,f=t+.048*sign;
    b.masonry(38);
    b.quad(pt(k,t),top(k,t),top(k+1,t),pt(k+1,t),col);
    b.masonry(90);
    b.quad(pt(k,f),pt(k+1,f),pt(k+1,f,edge*.69),pt(k,f,edge*.69),k%2?stone:'#edb576');
   }
  }
  b.masonry(38);
  for(const d of [-1,1])b.box(x+d*(R+edge*.5),spring,z,edge,H-spring,depth,col);
  b.masonry(0);
  b.box(x,H,z,2*(R+edge)+.62,.57,depth+.73,ash);
  b.box(x,H+.57,z,2*(R+edge)+.75,.211,depth+.87,brass);
 }
 // The royal clock is built into the same stone and enamel batches as
 // the keep. Only the hands move. All dimensions are fractions of a radius.
 function palaceDial(x,y,z,R){
  const lapis='#182649',teal='#19616a',gilt='#e79837',ivory='#ffecad';
  const pt=(i,r,h)=>[x+R*r*sin(i*TAU/60),y+R*r*cos(i*TAU/60),z+R*h];
  const rim=(i,u,v,h,k,col,q=goldleaf)=>q.quad(pt(i,u,h),pt(i,v,k),pt(i+1,v,k),pt(i+1,u,h),col);
  b.masonry(89);
  for(let i=0;i<60;i++){
   rim(i,1,1,-.057,.016,'#97502c',b);
   rim(i,1,.965,.016,.037,brass,b);
   rim(i,.965,.917,.037,.029,i%5?teal:'#aa4429');
   goldleaf.masonry(17);
   rim(i,.917,.894,.029,.037,ivory);
   goldleaf.masonry(0);
   rim(i,.894,.598,.037,.037,lapis);
   rim(i,.598,.584,.037,.038,gilt);
   rim(i,.584,.56,.038,.032,teal);
   goldleaf.tri(pt(i,.56,.032),pt(i+1,.56,.032),pt(0,0,.032),i%2?'#1c3d59':'#203651');
   const major=i%5===0,w=major?.26:.094;
   goldleaf.masonry(17);
   goldleaf.quad(pt(i-w,.875,.043),pt(i+w,.875,.043),pt(i+w,major?.789:.832,.043),pt(i-w,major?.789:.832,.043),major?sun:ivory);
   goldleaf.masonry(0);
   if(i%5)continue;
   // A compass rose behind the hands, with long cardinal points.
   const tip=pt(i,i%15?.37:.525,.038);
   for(const d of [-1,1]){
    goldleaf.tri(pt(i,0,.038),pt(i+2.5*d,.157,.038),tip,d<0?'#488c90':'#31717d');
    goldleaf.tri(pt(i,.928,.046),pt(i+d*.37,.943,.046),pt(i,.956,.046),sun);
   }
  }
  b.masonry(0);
  // Upright Roman numerals, cut from ivory glass. Keep the counters open
  // and the strokes wide enough to read from the far side of the court.
  goldleaf.masonry(17);
  const numbers=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  numbers.forEach((word,k)=>{
   const [u,v]=pt(k*5,.693,0);
   let left=-.5*[...word].reduce((w,c)=>w+(c==='I'?.042:.084),0);
   for(const c of word){
    const width=c==='I'?.042:.084;
    const stroke=(a,h,f)=>{
     const p=(s,y)=>[u+R*(left+width*.5+s),v+R*y,z+R*f];
     goldleaf.quad(p(a-.011,.066),p(a+.011,.066),p(h+.011,-.066),p(h-.011,-.066),ivory);
    };
    if(c==='I')stroke(0,0,.044);
    else{
     stroke(-.032,c==='V'?0:.032,.044);
     stroke(.032,c==='V'?0:-.032,.046);
    }
    left+=width;
   }
  });
  for(const minute of [false,true]){
   const hand=pivot(x,y,z+R*(minute?.088:.062),q=>{
    const len=minute?.83:.524,w=minute?.032:.055;
    q.masonry(17);
    const p=(u,h,k=0)=>[u*R,h*R,k*R];
    for(const side of [-1,1])q.tri(p(0,-.167),p(side*1.1*w,-.115),p(0,-.04),side>0?brass:gilt);
    q.quad(p(-w*.56,-.113),p(w*.56,-.113),p(w*.56,len*.76),p(-w*.56,len*.76),minute?light:brass);
    const shoulder=len*(minute?.8:.68);
    for(const side of [-1,1]){
     q.tri(p(0,len*.32,.004),p(side*w*1.32,shoulder,.004),p(0,len,.004),minute?(side>0?light:ivory):(side>0?sun:gilt));
    }
   },m=>{
    // Phase zero is noon. Use the fractional local minute so the hour
    // hand moves between ticks, including when scrubbing the sky.
    const minutes=(g.bay?.phase??0)*4;
    m.rotation.z=-TAU*minutes/(minute?60:720);
   },sky.bright);
   hand.name=minute?'Suncrown minute':'Suncrown hour';
  }
  goldleaf.masonry(0);
  for(let i=0;i<60;i+=3){
   const a=pt(i,.083,.111),c=pt(i+3,.083,.111);
   goldleaf.quad(a,c,pt(i+3,.048,.128),pt(i,.048,.128),i%2?brass:ivory);
   goldleaf.tri(pt(i,.048,.128),pt(i+3,.048,.128),pt(0,0,.14),teal);
  }
 }
 function dial(x,y,z,R,localTime=false){
  if(palace)return palaceDial(x,y,z,R);
  for(const d of [-1,1])goldleaf.wash(x+d*.484*R,y-.81*R,z+.27*R,2.08*R,1.13,id,id===7?1:0);
  const pt=(i,r,v=0)=>[x+r*R*cos(i*TAU/60),y+r*R*sin(i*TAU/60),z+v];
  // Backlit enamel ring and compass star, framed in unlit metal.
  goldleaf.masonry(17);
  for(let i=0;i<60;i++){
   b.masonry(90);b.tri([x,y,z],pt(i,1),pt(i+1,1),pine);b.masonry(89);
   goldleaf.quad(pt(i,.774,.04),pt(i,.89,.04),pt(i+1,.89,.04),pt(i+1,.774,.04),i%5?'#ffdb72':'#df5d41');
   beam(pt(i,1),pt(i+1,1),.087*R,brass);
   if(!(i%5))beam(pt(i,.59,.11),pt(i,.74,.11),.034*R,light);
   goldleaf.tri(pt(i,.24,.08),pt(i+1,.24,.08),pt(i+.5,i%5===0?.57:.32,.08),light);
  }
  b.masonry(0);goldleaf.masonry(0);
  if(localTime){
   for(const minute of [false,true])pivot(x,y,z+.22+(minute?.14:0),q=>{
    const len=minute?.73:.47;
    timber(q,[0,-.12*R,0],[0,len*R,0],R*(minute?.064:.095),minute?light:brass);
    q.stone(0,-.088*R,0,.086*R,.17*R,sun);
   },m=>m.rotation.z=-(g.bay?.phase||0)*TAU/360*(minute?24:2),sky.bright).name=minute?'Minute hand':'Hour hand';
   return;
  }
  pivot(x,y,z+.26,q=>{
   timber(q,[0,0,0],[0,.69*R,0],R*.046,light);
   timber(q,[0,0,.1],[R*.4,R*.13,.1],R*.073,brass);
   q.stone(0,-.08*R,.19,.086*R,.17*R,sun);
  },(m,t,k)=>m.rotation.z=-t*.096-k*.52,sky.bright);
 }
 function cord(A,C,N,sag=1.6){
  const pt=k=>[mix(A[0],C[0],k/N),mix(A[1],C[1],k/N)-sag*sin(k*PI/N),mix(A[2],C[2],k/N)];
  const dx=C[0]-A[0],dz=C[2]-A[2],len=hypot(dx,dz);
  for(let i=0;i<N;i++){
   const a=pt(i),c=pt(i+1);
   // Tie off on the actual straight segment, even on a steep diagonal.
   const p=(t,y=0,v=0)=>[mix(a[0],c[0],t)-v*dz/len,mix(a[1],c[1],t)-y,mix(a[2],c[2],t)+v*dx/len];
   b.masonry(19);beam(a,c,.063,ink);b.masonry(0);
   if(i%4===2){
    const [x,y,z]=p(.5);
    b.brass(x,y-.43,z,.041,.038,.45,ink,6);
    b.brass(x,y-.13,z,.107,.084,.142,brass,8);
    lamp(x,y-1.56,z,.84);
   }else{
    const dye=[scarlet,light,hue,brass][i%4],tip=.48+.084*sin(i*2),drift=.19*cos(i*1.36);
    const flag=(t,q,v=0)=>p(mix(t,tip,q),q*1.5,drift*q+v);
    b.masonry(89);
    b.quad(flag(.04,0),flag(.96,0),flag(.96,.08),flag(.04,.08),brass);
    b.pennant(flag(.04,.08),flag(.96,.08),flag(0,1),dye,landHash(i+A[0],C[2]));
    b.masonry(0);
   }
  }
 }
 function finish(){
  const main=b.mesh(sky.rock),enamel=goldleaf.mesh(sky.bright);
  main.layers.enable(1);group.add(main,enamel,trees.mesh());
  cityMirror(T,group,main);cityMirror(T,group,enamel);
  if(palace){
   // The shingle skin must occlude the sun along with its raised ribs.
   const roofs=paint.mesh(sky.shop);
   roofs.layers.enable(1);group.add(roofs);
  }
  return {group,tick(t,k,age=999){for(const run of jobs)run(t,k,age)}};
 }
 return {T,sky,id,j,site,shell,group,b,paint,lit:goldleaf,trees,r,ink,brass,sun,light,pine,blue,scarlet,chalk,stone,ash,hue,metal,beam,gem,lamp,bush,sakura,pivot,animate:fn=>jobs.push(fn),spire,tower,arch,dial,cord,finish};
}

// The fig is part of the existing city batches, including the lit glass,
// rather than a second model used only while the storybook is open.
function nurseryTree({b,lit,trees,beam,shell,brass,lamp}){
 const {x,z,y,r}=oldFig,wood='#854734',dark='#502d35',edge=z-r;
 const noise=random(11621);
 shell?.column(x,z,r,2,y+6);
 b.masonry(9);
 b.drum(x,3,z,r*1.44,r*1.1,9,wood,17);
 b.drum(x,12,z,r*1.1,r,y-12,wood,17);
 b.drum(x,y,z,r,r*.81,6,wood,17);
 for(let j=0;j<11;j++){
  const a=j*2.4,u=cos(a),v=sin(a),height=7+noise()*6;
  // Buttresses and spreading, forked limbs leave an opening above the sill.
  b.drum(x+4.75*u,4,z+4.75*v,1.32,.65,11,wood,7,-2*u,-2*v);
  const reach=6+noise()*6,Y=y+2+noise()*3;
  b.drum(x,Y,z,1.77,.86,height*.6,wood,9,u*reach*.69,v*reach*.69);
  for(const d of [-1,1]){
   const X=x+u*reach+d*v*2,Z=z+v*reach-d*u*2,H=Y+height+noise()*3;
   b.drum(x+u*reach*.69,Y+.6*height,z+v*reach*.69,.9,.19,H-Y-height*.6,wood,7,u*reach*.31+d*v*2,v*reach*.31-d*u*2);
   trees.spray(X,H,Z,11,7,j%2?'#2c8061':'#31684b',0,true);
   trees.spray(X,H+2,Z,9,6,j%3?'#88a847':'#61984e',1,true);
  }
 }
 // A deep brass-lined reveal, mullions, a little star and two sill lamps.
 const pt=(i,r,d)=>[x+r*cos(i*TAU/36),y+r*sin(i*TAU/36),edge-d];
 lit.masonry(17);
 for(let i=0;i<36;i++){
  b.masonry(19);
  b.quad(pt(i,2.66,-1.48),pt(i+1,2.66,-1.48),pt(i+1,2.66,.23),pt(i,2.66,.23),dark);
  b.quad(pt(i,2.66,.23),pt(i+1,2.66,.23),pt(i+1,2.17,.28),pt(i,2.17,.28),wood);
  b.masonry(89);
  b.quad(pt(i,2.17,.28),pt(i+1,2.17,.28),pt(i+1,2.08,.27),pt(i,2.08,.27),brass);
  // Amber bull's-eye panes and a warmer border where the glass meets wood.
  lit.tri(pt(0,0,.14),pt(i+1,1.88,.14),pt(i,1.88,.14),'#ffbf70');
  lit.quad(pt(i,1.88,.14),pt(i+1,1.88,.14),pt(i+1,2.11,.14),pt(i,2.11,.14),'#dc7847');
  b.quad(pt(i,1.86,.17),pt(i+1,1.86,.17),pt(i+1,1.89,.17),pt(i,1.89,.17),brass);
  b.quad(pt(i,2.54,.25),pt(i+1,2.54,.25),pt(i+1,2.59,.25),pt(i,2.59,.25),brass);
 }
 lit.masonry(0);b.masonry(19);
 for(const d of [-1,1])beam([x+d*.98,y-1.86,edge-.31],[x+d*.98,y+1.86,edge-.31],.125,dark);
 beam([x-2.14,y+.69,edge-.31],[x+2.14,y+.69,edge-.31],.13,dark);
 for(let i=0;i<8;i++){
  const p=j=>pt(4.5*j,j%2?.26:.85,.39);
  b.tri(pt(0,0,.39),p(i+1),p(i),dark);
  const q=j=>pt(4.5*j,j%2?.191:.672,.414);
  b.tri(pt(0,0,.48),q(i+1),q(i),i%2?brass:'#bb6c30');
 }
 // Blossoming fig boughs repeat the garland inside. Fold each petal
 // on its midrib and include it in the existing city mesh.
 function petal(X,Y,Z,a,l,w,col){
  const u=cos(a),v=sin(a),root=[X,Y,Z],tip=[X+u*l,Y+v*l,Z-.04];
  const mid=[X+u*l*.54,Y+v*l*.54,Z-.057];
  const side=(d,t,r)=>[X+u*l*t+d*v*w*r,Y+v*l*t-d*u*w*r,Z+.027];
  const rim=[root,side(-1,.42,1),side(-1,.8,.77),tip,side(1,.8,.77),side(1,.42,1)];
  for(let i=0;i<6;i++)b.tri(mid,rim[i],rim[(i+1)%6],col,i<3?1:.84);
 }
 for(const d of [-1,1]){
  for(let j=0;j<24;j++){
   const a=-1.27+.115*j+.046*d,r=2.36+.097*sin(j*4+d);
   const X=x+d*r*cos(a),Y=y+r*sin(a),Z=edge-.36;
   const k=j%2?1:-1;
   petal(X,Y,Z,d*(a+1.46+k*.74)+(d<0?PI:0),.426+.105*cos(j),.112,j%3?'#55834c':'#9ca045');
   if((j+d)%4===0){
    const size=.193+.049*sin(j);
    for(let n=0;n<5;n++)petal(X,Y,Z-.136,n*TAU/5+j,size,size*.41,'#ffe2c3');
    b.stone(X,Y-.042,Z-.17,.062,.1,brass,6);
   }else if((j+d)%7===1)b.stone(X,Y-.199,Z-.117,.12,.29,'#874576',8);
  }
 }
 b.box(x,y-2.43,edge+.16,6.35,.34,2.48,wood);
 for(const d of [-1,1]){
  lamp(x+2.73*d,y-2.09,edge-.62,.59);
  trees.ivy(x+2.95*d,y-2.43,edge-1.1,1.3,2.61);
  trees.flowers(x+1.92*d,y-2.09,edge-.61,.86);
  b.masonry(9);
  b.drum(x+d*2.2,y-6,z-1.2,1.4,.52,9,wood,9,d*4.1,-2.82);
  for(let i=0;i<4;i++){
   const X=x+d*(4.3+i*.98),Y=y+1+i*.92,Z=z-3-noise()*2;
   trees.spray(X,Y,Z,3.57,2.41,i%2?'#3e8158':'#769447',0,true);
  }
  b.drum(x+d*1.4,y+2.68,edge+1.72,.48,.16,1.1,wood,8,d*2,-1.91);
  trees.ivy(x+d*3.13,y+3.65,edge-.21,1.42,2.84);
  b.masonry(19);
 }
 for(let j=-3;j<=3;j++){
  const X=x+j*1.12,Y=y+4.03-.079*j*j;
  trees.spray(X,Y,edge-.12,3.1,1.85,j%2?'#438a58':'#669c46',0,true);
  trees.spray(X,Y+.53,edge-.3,2.48,1.42,j%2?'#9cba54':'#8fb953',1,true);
 }
 b.masonry(0);lit.wash(x,y,edge-.54,8,1.25,0);
}
function sunCourt(K){
 const {shell}=K;
 const {b,paint,lit,trees,r,ink,brass,sun,light,pine,blue,scarlet,chalk,stone,ash,hue,metal,beam,gem,lamp,bush,sakura,pivot,spire,tower,arch,dial,cord}=K;
 const jade='#269280',slate='#3f4d79',tile='#ba4544',ochre='#ee9455';
 // Suncrown is a walled ward with a gatehouse, an open court and a
 // separate great keep. The rose garden and falconry have side gates.
 const ivory='#f8d9ae',ruby='#b22d42',lapis='#29588c';
 function merlons(x,z,w,y,side=false){
  const n=Math.ceil(w/3.23);
  for(let i=0;i<n;i++){
   const s=((i+.5)/n-.5)*w,X=x+(side?0:s),Z=z+(side?s:0);
   b.masonry(38);
   b.box(X,y,Z,side?2.15:1.81,1.92,side?1.81:2.15,ivory);
   b.coping(X,y+1.92,Z,side?2.31:1.97,.23,side?1.97:2.31,ochre);
   b.masonry(0);
  }
 }
 function wall(x,z,w,y,side=false){
  shell?.block(x,z,side?4.5:w,side?w:4.5,-1,y);
  const course=(bottom,h,depth,tint)=>{
   // The ends of each stone course terminate within the corner towers.
   const length=w+.86*(depth-4.32);
   b.masonry(h>1?38:h===.31?89:90);
   b.box(x,bottom,z,side?depth:length,h,side?length:depth,tint,h>1?'top':'both');b.masonry(0);
  };
  course(-1,y+.91,4.32,ivory);
  const apron=side?.37:0;
  course(-.9,12.47+apron,5.04,'#a5786e');
  course(11.57+apron,.38,5.18,ash);
  course(y-1.41,.58,4.79,stone);
  course(y-.83,.84,5.17,ash);
  course(y+.01,.31,5.28,'#f6c36f');
  const bays=Math.ceil(w/14);
  for(let i=0;i<bays;i++){
   const u=w*((i+.5)/bays-.5);
   lit.wash(x+(side?Math.sign(x)*3.39:u),y-1.03,z+(side?u:z<0?-3.39:3.39),-13.6,.85,K.id);
  }
  merlons(x,z,w-2,y+.32,side);
  for(let i=-w/2+3;i<w/2-1;i+=5.1){
   if(side){
    const d=Math.sign(x);
    b.box(x+2.16*d,y-5.01,z+i,.18,2.42,.59,pine);
    trees.ivy(x-2.6*d,y,z+i,3.3,4+4*r());
   }else{
    b.box(x+i,y-5.01,z+2.17,.54,2.61,.14,pine);
    b.box(x+i,y-3.11,z+2.22,1.31,.42,.16,pine);
    if(i%3>0)trees.ivy(x+i,y-.6,z+2.55,4.1,4+5*r());
   }
  }
 }
 function banner(x,y,z,w,h,tint=ruby){
  b.masonry(89);
  beam([x-w*.64,y,z],[x+w*.64,y,z],.28,brass);
  const p=(k,t)=>[x+w*(k/10-.5),y-t*h,z+.32+.13*sin(k*1.4)];
  const len=i=>1-.058*abs(i-5);
  for(let k=0;k<10;k++){
   b.masonry(k%9?90:89);
   b.quad(p(k,0),p(k+1,0),p(k+1,len(k+1)-.02),p(k,len(k)-.02),k%9?tint:brass);
   b.masonry(89);
   b.quad(p(k,len(k)-.02),p(k+1,len(k+1)-.02),p(k+1,len(k+1)),p(k,len(k)),brass);
  }
  b.masonry(0);
  const pt=(u,h)=>[x+w*u,y-h*w,z+.526];
  for(let i=0;i<16;i++){
   const ray=j=>pt((j%2?.16:.31)*cos(j*PI/8),.77+(j%2?.16:.31)*sin(j*PI/8));
   lit.tri(pt(0,.77),ray(i),ray(i+1),i%2?sun:light);
  }
 }
 function lancet(x,y,z,w,h,col,front=1){
  const p=(s,v,o)=>[x+w*s,y+h*v,z+front*o];
  for(const [factor,o,C,q] of [[1,.02,ink,b],[.74,.104,col,lit]]){
   const qx=factor/2,level=factor===1?0:.085;
   q.masonry(q===b?19:95);
   q.quad(p(-qx,level,o),p(qx,level,o),p(qx,.73,o),p(-qx,.73,o),C);
   q.tri(p(-qx,.73,o),p(qx,.73,o),p(0,.73+.27*factor,o),C);
   q.masonry(0);
  }
  b.masonry(89);
  beam(p(0,0,.19),p(0,.92,.19),.16,slate);
  beam(p(-.5,.64,.19),p(.5,.64,.19),.16,slate);
  b.masonry(90);b.box(x,y-.4,z,w*1.24,.39,.82,stone,'both');b.masonry(0);
 }
 // Heavy outer curtain and round corner bastions.
 for(const d of [-1,1]){
  wall(29*d,0,27,24);
  wall(74*d,0,16,22.1);
  const {curtain}=crownPlan;
  wall(82*d,(1-curtain)/2,curtain-4,21.6,true);
  if(d>0)wall(0,-curtain,163.25,21.4);
  tower(81.9*d,.2-curtain,6.48,33.55,lapis,6,true);
  tower(82*d,-43,4.12,26.61,pine,6);
  tower(81.9*d,0,6.49,31.55,lapis,0,true);
  tower(43.3*d,0,5.25,29.45,pine,0);
  arch(57*d,0,0,7.15,12.51,22.72,5.36,ivory);
  merlons(57*d,0,15.4,23.51);
  tower(68.48*d,0,4.31,27.48,slate,0);
  tower(15.33*d,0,6.52,34.79,lapis,1,true,true);
  banner(24.91*d,22.75,2.84,4.67,12.34);
  banner(36*d,22.75,2.84,4.67,12.34);
  for(let k=0;k<4;k++)bush(d*(21+5.51*k),castleHill(d*(21+5.51*k),5)-crownBase,5,3.17,k%2===1);
 }
 arch(0,0,7.88,9.1,17.4,29.7,10.61,ivory);
 merlons(0,0,19,30.51);
 for(let j=-2;j<=2;j++){
  const x=j*1.34,Y=27.76-.41*abs(j);
  b.box(x,Y,5.54,1.31,.78,.61,brass);
 }
 // Raised portcullis, iron-bound oak doors folded against the stone.
 b.masonry(89);
 for(let i=-7;i<=7;i++){
  const x=i*1.11,y=23.67-.046*x*x;
  b.box(x,y,4.76,.22,3.3,.31,ink);
  b.drum(x,y-.68,4.76,.03,.267,.7,brass,6);
 }
 for(const d of [-1,1]){
  b.masonry(94);
  for(let i=0;i<9;i++)b.box(d*8.99,8.73,(i-4)*.96,.42,10.5,.927,i%3?'#a5502a':'#924824');
  b.masonry(89);
  for(let i=0;i<3;i++){
   const y=10.63+i*3.54;
   b.box(d*8.76,y,0,.23,.49,8.81,ink,'both');
   for(let j=-4;j<=4;j++)b.stone(d*8.64,y+.145,j*.96,.105,.19,brass);
  }
  for(const z of [-4.23,4.23])b.box(d*8.73,9.29,z,.106,9.93,.17,ink);
  b.masonry(0);
  lamp(d*8.42,16.02,5.52,1.87);
  banner(d*15.33,30.26,6.57,5.49,13.34,lapis);
 }
 // The inner court. Two rows of parterre gardens flank the wind rose.
 for(const d of [-1,1]){
  // Both beds fit between the gatehouse and the keep, including the
  // flared feet of the towers and the reach of the trained crowns.
  for(const z of [-12.8,-24.25]){
   const x=d*17;
   b.masonry(38);b.drum(x,9.24,z,4.56,4.75,.79,ash,24);
   b.brass(x,9.95,z,4.82,4.82,.11,brass,24);
   b.drum(x,10.06,z,4.91,4.86,.22,ivory,24);
   b.masonry(90);b.drum(x,10.28,z,4.39,4.32,.09,'#534439',24);b.masonry(0);
   sakura(x,10.33,z,z>-18?7.72:8.45,z>-18,true);
   for(let j=0;j<16;j++)bush(x+3.68*sin(j*PI/8),10.32,z+3.68*cos(j*PI/8),1.32,j%3===0);
  }
  for(const z of [-10,-19,-27,-34]){
   const x=d*10.71;
   b.ceramic(x,9.19,z,.76,.54,1.54,slate,8);
   b.brass(x,9.38,z,.79,.76,.14,brass,8);
   lamp(x,10.73,z,1.55);
  }
  // Broad residential wings running back to the royal apartments.
  const x=d*24.13;
  shell?.block(x,-53,11.76,31.7,8.2,37.52);
  shell?.roof(x,-53,7.11,15.85,37.52,q=>10*(1-q));
  b.masonry(38);b.box(x,8.2,-53,11.76,28.8,31.7,ivory);
  b.masonry(90);
  for(const y of [13.38,25.92,35.98])b.box(x,y,-53,12.36,.58,32.2,ash,'both');
  for(let k=-1;k<=1;k++){
   lancet(x+3.08*k,17,-37.11,1.98,6.56,sun);
   lancet(x+3.08*k,28,-37.11,1.98,6.56,'#8aceed');
  }
  b.masonry(19);b.box(x,37,-53,14.22,.52,33.8,ink,'both');b.masonry(90);
  for(const side of [-1,1]){
   const p=(a,j)=>[x+side*(1-a)*7.11,37.52+10*a,-53+j*(16.9-6.1*a)];
   for(let k=0;k<8;k++)b.quad(p(k/8,-1),p(k/8,1),p((k+1)/8,1),p((k+1)/8,-1),lapis,.76+k*.046);
   b.tri([x-7.11,37.52,-53+16.9*side],[x+7.11,37.52,-53+16.9*side],p(1,side),pine);
   beam(p(0,side),p(1,side),.33,brass);
  }
  beam([x,47.52,-63.8],[x,47.52,-42.2],.46,brass);
  tower(d*27.6,-36.3,4.31,44.5,pine,8,true);
  // Keep the flared foot (1.16R)
  // on the palace wing, clear of both entrances and their counters.
  tower(d*27.6,-62.31,5.16,50.75,lapis,8);
 }
 // A double-height hall with side libraries and a raised throne.
 arch(0,-36,8.2,10.64,20.02,34.72,3.41,ivory);
 shell?.block(0,-51,32,33,32.73,56.14,'floor');
 shell?.block(0,-51,27.23,27.3,68.58,69.7,'roof');
 shell?.block(0,-66,26.54,1.92,8.17,32.87);
 for(const d of [-1,1])shell?.block(14.67*d,-51.67,4.99,28.1,8.7,33.27);
 b.masonry(38);
 b.box(0,32.87,-52.01,31.83,21.99,29.49,ivory);
 b.box(0,34.82,-35.79,29.87,19.86,3.02,ivory);
 b.masonry(90);
  for(const y of [35.8,51.91,54.07])b.box(0,y,-51,32.4,.76,34.16,slate,'both');
 dial(0,44.17,-33.94,7.49);
 for(const d of [-1,1]){
  tower(16.96*d,-35.88,5.52,50.71,blue,8,true);
  tower(16.9*d,-63.12,5.01,52.39,pine,8);
  banner(d*10,51.66,-33.81,4.86,14.22);
  lit.wash(d*10,36.62,-31.69,16.42,1.71,K.id);
  lit.wash(d*5.58,53.8,-31.68,-12.57,.81,K.id,1);
  b.masonry(38);b.box(14.67*d,8.7,-51.67,4.99,24.57,28.1,ivory);
  // A bookcase recessed between every arch.
  for(let k=0;k<6;k++){
   const z=-40.37-4.49*k;
   b.masonry(19);b.box(11.78*d,9.24,z,1.18,12.61,4.39,ink);
   for(let n=0;n<6;n++){
    const Y=9.64+n*2.02;
    b.box(11.16*d,Y-.19,z,.45,.19,4.37,ochre);
    for(let l=0;l<8;l++)b.box(11.02*d,Y,z+(l-3.5)*.515,.41,1.19+.58*r(),.459,[tile,jade,slate,brass,blue][floor(r()*5)]);
   }
   b.masonry(38);b.drum(10*d,9.22,z,.71,.53,13.63,ash,10);
   b.brass(10*d,21.94,z,.88,.92,.81,brass,10);
   b.ceramic(10*d,9.33,z,.86,.77,1.06,slate,10);
   b.masonry(0);
   lamp(9.26*d,12.52,z,1.07);
   // Matching sconces, fixed into the pier rather than free-floating gems.
   b.masonry(89);
   beam([d*9.65,17.94,z],[d*8.94,17.94,z],.16,ink);
   beam([d*9.58,18.42,z],[d*8.94,17.94,z],.102,brass);
   lit.glass(d*8.94,16.94,z,.34,.41,.87,'#91ddff',8);
   b.brass(d*8.94,17.81,z,.49,.31,.21,brass,8);
   b.brass(d*8.94,16.62,z,.05,.41,.32,brass,8);
   for(let j=0;j<11;j++){
    // Miter each voussoir against its neighbours, including the two
    // halves at the crown. Box beams used to overlap on both faces.
    const p=(n,r,t)=>[d*(10+r)*cos(n*PI/22),22.74+(9+r)*sin(n*PI/22),z+t];
    const edge=(i,k)=>p(i,k<2?-.255:.255,k===0||k===3?-.245:.245);
    b.masonry(j%3?90:89);
    for(let k=0;k<4;k++){
     const l=(k+1)%4;
     b.quad(edge(j,k),edge(j,l),edge(j+1,l),edge(j+1,k),j%3?ink:brass);
    }
   }
   if(d>0){
    b.masonry(89);beam([0,32,z],[0,27.45,z],.065,brass);
    b.hood(0,27.21,z,1.03,.19,.67,slate,10);
    lit.glass(0,25.88,z,.69,.88,1.33,light,10);
    b.brass(0,25.43,z,.14,.79,.45,brass,10);
   }
  }
 }
 // Close the ceiling with a painted coffered vault. Golden starbursts
 // hang between the ribs rather than sharing faces with the stonework.
 b.masonry(19);
 b.quad([-12.21,32.73,-37.51],[12.21,32.73,-37.51],[12.21,32.73,-65.14],[-12.21,32.73,-65.14],slate);
 for(let k=0;k<6;k++){
  const z=-40.37-4.49*k;
  for(let i=0;i<8;i++){
   const p=(t,s)=>[cos(t*PI/4)*s,27.17+sin(t*PI/4)*s,z];
   lit.tri(p(i,.53),p(i+.5,i%2?1.28:1.81),p(i+1,.53),i%2?sun:light);
  }
 }
 b.masonry(38);b.box(0,8.17,-66,26.54,24.7,1.92,ivory);
 for(let i=-2;i<=2;i++)lancet(i*4.57,14.25,-65,3.61,15.92-abs(i)*1.49,i%2?'#879cfa':'#ffba74');
 b.masonry(90);
 for(let j=0;j<6;j++)b.box(0,9.29+.39*j,-62.8,15.4-j*1.08,.39,7.41-j*.92,j%2?ivory:stone);
 b.masonry(89);
 b.box(0,11.63,-62.93,4.27,6.14,.83,brass);
 b.masonry(90);
 b.box(0,12.42,-62.44,3.61,4.94,.62,ruby);
 b.box(0,11.62,-61.73,4.39,1.63,2.61,ruby);
 for(const d of [-1,1]){
  b.masonry(89);b.box(2.19*d,11.63,-61.8,.49,2.54,3.12,brass);
  gem(1.93*d,18.2,-62.91,.57);
  banner(d*6.93,27.43,-64.46,3.02,10.98,ruby);
 }
 for(let k=-3;k<=3;k++)b.brass(k*.64,17.74,-62.86,.43,.03,.86+(3-abs(k))*.38,sun,6);
 // An open belfry sits on the keep's roofline.
 b.masonry(38);b.box(0,54.9,-51,33,1.1,33,slate,'both');b.masonry(0);
 for(const x of [-11,11])for(const z of [-62,-40]){
  b.masonry(38);
  b.drum(x,56,z,2.41,2.06,12.6,ivory,12);
  b.drum(x,56,z,2.86,2.88,.8,stone,12);
  b.masonry(0);
  b.brass(x,66.6,z,2.62,2.68,.78,brass,12);
  spire(x,69.59,z,2.96,8.72,lapis);
  trees.ivy(x,56.77,z< -51?-67.38:-34.42,3.92,3.88);
  lamp(x*.711,56,z,1.4);
  lit.wash(x*.711,56.72,z,15.4,1.97,K.id);
 }
 b.masonry(19);b.box(0,68.58,-51,27.23,1.12,27.3,ink);b.masonry(0);
 for(const d of [-1,1])lit.wash(0,56.22,-51+4.6*d,17,1.69,K.id);
 lit.ember(0,64.12,-51,12.3,1.62,K.id);
 b.brass(0,64.79,-51,3.49,1.4,3.97,brass,21);
 b.brass(0,64.26,-51,3.67,3.51,.53,ink,21);
 gem(0,64.08,-51,.98);
 spire(0,69.7,-51,11.84,18.67,lapis,true);
 // A lapis wind rose under the noon bell. The brass compass points
 // are inlaid directly into the floor, with no overlapping triangles.
 const windRose=(k,len)=>[len*sin(k*PI/24),56.14,-51-len*cos(k*PI/24)];
 b.satin(0,56,-51,9.89,9.89,.089,pine,48);
 b.masonry(89);
 for(let i=0;i<48;i++){
  const pt=(k,r)=>windRose(k,r);
  b.quad(pt(i,9.15),pt(i,9.67),pt(i+1,9.67),pt(i+1,9.15),i%6?brass:light);
  b.quad(pt(i,7.91),pt(i,8.18),pt(i+1,8.18),pt(i+1,7.91),jade);
  if(!(i%3)){
   const a=k=>pt(k,k%6?2.66:k%12?5.56:7.63);
   b.tri(pt(i,0),a(i),a(i+3),i%6?ochre:light);
  }
 }
 b.masonry(0);
 const boards=signPainter(K.T,K.group,5,15);
 function home(X,Z,d,H,W,D,rich,address){
  const surround=shell?.panels();
  const roof=[tile,blue,pine,scarlet,jade,slate][floor(r()*6)],stucco=[chalk,'#ffa778','#ffd075','#f9dcc9','#acced4'][floor(r()*5)];
  // The open arcade stands on the actual ground. In the old model
  // each foundation had two top faces at precisely the same height.
  const base=Z<0?9.34:1.34,top=base+7+3.41*H;
  const seed=addressSeed(K.id,512,address.index),site=siteWear(K.id,seed);
  b.expose(site,base);paint.expose(site,base);
  shell?.block(X,Z,W,D,base-.54,base+.15,'floor');
  shell?.block(X,Z,W+.66,D+.56,base+6.71,base+7,'floor');
  for(const side of [-1,1])for(const end of [-1,1]){
   const x=X+side*(W*.5-.71),z=Z+end*(D*.5-.68);
   b.masonry(19);
   b.box(x,base+.61,z,.78,5.81,.78,ink);
   shell?.block(x,z,.78,.78,base,base+6.71);
   b.masonry(38);
   b.coping(x,base-1.71,z,1.23,2.43,1.23,ash);
   b.masonry(89);
   b.box(x,base+6.31,z,1.22,.69,1.22,ochre,'open');
   b.masonry(19);
   if(rich||side===-d){
    beam([x,base+5.86,z],[x-side*1.1,base+5.86,z],.13,ink);
    b.brass(x-side*1.1,base+5.57,z,.043,.043,.32,brass,6);
    lamp(x-side*1.1,base+4.23,z,1);
   }
   b.masonry(0);
  }
  const face=X-d*W*.5,shop=address.index%4;
  const swatch=['#be4136','#24866e','#d47841','#485b8d'][shop];
  // Keep the rug and the counter above the terraced ground.
  b.masonry(19);
  b.box(X,base-.11,Z,W-.04,.24,D-.04,'#aa6042');
  b.masonry(0);
  // Round inlaid carpets with a gilded compass motif.
  const R=min(W,D)*.31;
  for(let i=0;i<24;i++){
   const pt=(i,r)=>[X+R*r*cos(i*PI/12),base+.149,Z+R*r*sin(i*PI/12)];
   const a=i%2?.4:.84,q=i%2?.84:.4;
   b.tri(pt(0,0),pt(i,a),pt(i+1,q),i%2?ivory:ochre);
   b.quad(pt(i,a),pt(i,.926),pt(i+1,.926),pt(i+1,q),swatch);
   b.quad(pt(i,.926),pt(i,1),pt(i+1,1),pt(i+1,.926),i%2?ink:brass);
  }
  b.masonry(11+shop);
  // Ground-floor arches open onto the street. The side returns carry
  // the upper rooms, with a tall reading light or a twin bakery window.
  for(const s of [-1,1])for(const front of [true,false]){
   const span=(front?D:W)*.5,side=(front?W:D)*.5,door=front?2.06:1.73;
   const point=(u,v,h)=>front?[X+s*(side+h),base+v,Z+u]:[X+u,base+v,Z+s*(side+h)];
   const panel=(u,v,h,w,y,t,col,cap)=>b.box(...point(u,v,h),front?t:w,y,front?w:t,col,cap);
   const solid=(u,v,h,w,y,t,col,cap)=>{
    panel(u,v,h,w,y,t,col,cap);
    surround?.(point(u-w*.5,v,h),point(u+w*.5,v,h),base+v+y,t);
   };
   const entry=address.end?!front&&s===address.end:front&&(s===-d||abs(X)<26&&Z>0&&Z<30);
   if(!entry){
    const n=shop===2||span>5.11?2:1;
    const light=(span-.33)*2/n;
    for(let i=0;i<n;i++){
     const center=(i+.5-.5*n)*light;
     casement(b,b,lit,(u,y,t)=>point(center+u,y+.38,t),light,5.6,stucco,ink,roof,1+shop%2,false,
      shop===1?swatch:null,surround,11+shop);
     b.masonry(19);
     panel(center,1.31,.15,light*.67,.11,.76,ink);
     if(n===1){
      for(const side of [-1,1]){
       solid(center+.63*side,1.59,.071,.067,2.4,.093,ochre);
      }
      moulding(b,[point(-.63,3.94,.069),point(0,4.62,.069),point(.63,3.94,.069)],front?0:2,.081,ink);
      if(shop===1)trees.flowers(...point(center,1.46,.47),1.06);
     }
    }
    b.masonry(38);
    solid(0,0,-.095,span*2-.28,front?.49:.46,.52,stone);
    b.masonry(11+shop);
    solid(0,5.91,-.03,span*2-.28,.80,.28,stucco,'open');
    b.masonry(19);
    for(const n of [-1,1])solid(n*(span-.22),0,-.07,.397,6.71,.46,ink,'open');
    continue;
   }
   const width=span-door-.14;
   b.masonry(11+shop);
   solid(0,5.3,-.29,2*span-.61,1.35,.56,stucco);
   b.masonry(19);
   solid(0,5.15,-.19,2*door+.58,.27,.85,ink);
   for(const n of [-1,1]){
    const a=n*(door+.5*width);
    casement(b,b,K.lit,(u,v,t)=>point(a+u,v-.48,t),width,5.78,stucco,ink,roof,1,false,null,surround,11+shop);
    b.masonry(38);
    solid(a,-.53,-.21,width+.14,1.22,.68,stone);
    b.masonry(19);
    solid(n*(door+.09),0,-.14,.27,5.24,.81,ink);
    solid(n*(door+.09),4.71,-.11,.47,.45,.96,ochre);
    panel(a,.51,.13,width*.81,.23,.56,roof);
    if(front&&s===-d)trees.flowers(...point(a,.78,.48),.82);
   }
  }
  b.masonry(0);
  // Mount the enamel above the cloth, clear of the balcony sill.
  const enamel=['#914341','#296553','#9e5031','#364975'][shop];
  const front=shopFront(base+6.86,min(D-.68,5.82),.69);
  b.masonry(19);
  if(address.end){
   const z=Z+address.end*D/2,w=min(W-.65,6.76);
   b.box(X,base+5.32,z+address.end*.19,w+.13,.96,.48,ink);
   boards.sign(address.name,X,base+5.81,z+address.end*.448,w,0,enamel);
  }
  else{
   b.box(face-d*.22,front.centre-front.height/2-.068,Z,.56,front.height+.14,front.width+.16,ink);
   boards.sign(address.name,face-d*.532,front.centre,Z,front.width,-d*PI/2,enamel);
  }
  if(abs(X)<26&&Z>0&&Z<30)boards.sign(address.name,X+d*(W/2+.48),base+5.67,Z,5.47,d*PI/2,enamel);
  beam([X,base+6.75,Z],[X,base+5.93,Z],.084,ink);
  lamp(X,base+4.92,Z,.79);
  // Cross bracing, and a painted guild sign hung under each striped awning.
  b.masonry(19);
  for(const s of [-1,1]){
   const x=face+d*.71,z=Z+s*(D/2-.68);
   beam([x,base+5.26,z],[x,base+6.66,z-s*1.63],.38,ink);
   beam([x,base+5.26,z],[x+2*d,base+6.66,z],.38,ink);
  }
  if(rich){
   const z=Z-D*.33,sign=face-d*1.06,cap=front.hem-.23;
   b.box(sign,cap-1.58,z,1.58,1.58,.26,ink);
   b.masonry(89);
   for(const s of [-1,1]){
    const p=(side,h)=>[sign+side*s*.7,cap-h,z+s*.16];
    paint.panel(p(-1,.09),p(1,.09),p(1,1.49),p(-1,1.49),4+shop);
    const reach=1.06+s*.46;
    b.box(face-d*reach,cap,z,.11,mix(front.seam,front.edge,reach/2.32)-cap-.04,.11,brass);
   }
   b.masonry(19);beam([face,front.seam-.084,z],[face-2.32*d,front.edge-.084,z],.134,ink);
  }
  // Boarded soffit seen while flying beneath the shops.
  const soffit=(dx,dz)=>[X+dx*(W*.5+.33),base+6.71,Z+dz*(D*.5+.28)];
  b.quad(soffit(-1,-1),soffit(1,-1),soffit(1,1),soffit(-1,1),'#a16146');
  for(const k of [-1,0,1])b.box(X,base+6.36,Z+k*D*.289,W+.36,.38,.31,ink);
  b.box(X,base+6.71,Z,W+.66,.29,D+.56,ink,'open');
  b.masonry(0);
  const facing=address.end?(address.end>0?0:2):d>0?3:1;
  tenement(b,b,K.lit,trees,{x:X,y:base+7,z:Z,w:W,l:D,h:3.41,rows:H,front:facing,id:K.id,lot:address,reserve,
   seed,gallery:address.gallery,shell,oak:ink,wall:stucco,trimColor:rich?ochre:pine,roof,shop});
  const summit=top+W*([.48,.298,.332,.507][shop]+.064*(landHash(seed,51)-.5))+.6;
  const style=(address.index+floor(address.index/4))%5;
  const halfRoof=W*.5+(address.end>0?.36:.69);
  const ridge=t=>mix(top,summit,roofLine(shop,t,style))+.24*t*t;
  shell?.roof(X,Z,halfRoof,D/2+.54,top,q=>ridge(q)-top+.1);
  // Cover the stepped, rounded upper storey with a continuous timber
  // soffit. The fascia meets the last tile even on an upswept roof.
  b.masonry(19);
  b.box(X,top-.067,Z,2*halfRoof,.137,D+1.2,ink,'bottom');
  for(const sign of [-1,1]){
   const edge=X+sign*halfRoof;
   b.masonry(19);b.box(edge-sign*.074,top+.07,Z,.148,ridge(1)-top-.07,D+1.2,ink,'open');
   b.masonry(89);b.box(edge,top+.027,Z,.171,.063,D+1.24,ochre,'both');b.masonry(19);
   const gable=Z+sign*(D/2+.086);
   b.box(X,top-.08,gable,W+.33,.28,.34,ink);
   b.box(X,top+.2,gable,.31,summit-top-.31,.25,roof);
   if(rich||Z>78){
    const rose=(j,R,offset)=>[X+R*cos(j*PI/6),top+1.29+R*sin(j*PI/6),gable+sign*offset];
    b.masonry(89);lit.masonry(95);
    for(let i=0;i<12;i++){
     b.quad(rose(i,.82,0),rose(i+1,.82,0),rose(i+1,.82,.27),rose(i,.82,.27),ink);
     b.quad(rose(i,.82,.27),rose(i+1,.82,.27),rose(i+1,.65,.26),rose(i,.65,.26),brass);
     lit.tri(rose(i,.65,.26),rose(i+1,.65,.26),rose(0,0,.26),i%2?sun:ochre);
    }
    lit.masonry(0);b.masonry(19);
    lit.ember(X,top+1.31,gable+sign*.89,4.63,.85,K.id);
   }
   for(const d of [-1,1])for(let j=0;j<6;j++){
    const pt=(t,y)=>[X+d*halfRoof*t,y,Z+sign*D/2];
    // Both halves of the gable must face out, even under a curved roof.
    const lo=(d===sign?j:j+1)/6,hi=(d===sign?j+1:j)/6;
    b.masonry(11+shop);
    b.quad(pt(lo,top+.067),pt(hi,top+.067),pt(hi,ridge(hi)),pt(lo,ridge(lo)),stucco);
    b.masonry(19);
    beam(pt(lo,ridge(lo)),pt(hi,ridge(hi)),.148,ink);
   }
   b.masonry(19);
   for(let i=0;i<6;i++){
    const pt=(t,q)=>[X+sign*halfRoof*t,ridge(t),Z+q*(D/2+.6)];
    for(const end of [-1,1]){
     const a=pt(i/6,end),c=pt((i+1)/6,end);
     b.quad(a,c,[c[0],c[1]-.15,c[2]],[a[0],a[1]-.15,a[2]],ink);
     b.quad([a[0],a[1]-.15,a[2]],[c[0],c[1]-.15,c[2]],
      [c[0],c[1]-.15,c[2]-.61*end],[a[0],a[1]-.15,a[2]-.61*end],ink);
    }
    paint.panel(pt(i/6,-1),pt(i/6,1),pt((i+1)/6,1),pt((i+1)/6,-1),8,roof,i/6,(i+1)/6);
    if(rich)beam(pt(i/6,1),pt(i/6,-1),.138,ink);
   }

  }
  b.masonry(0);
  crownTop(b,X,summit,Z+(style%3-1)*D*.24,min(W,D)*(.139+.016*(style%3)),shop,swatch,K.lit);
  if(!address.end&&(shop===1||shop===3)){
   for(const side of [-1,1]){
    const h=base+7.11,z=Z+side*D*.31;
    b.masonry(19);
    b.box(face-d*.71,h,z,1.5,.22,D*.305,ink);
    b.box(face-d*1.39,h+.94,z,.15,.146,D*.316,swatch);
    b.masonry(89);
    for(let i=-2;i<=2;i++)b.box(face-d*1.32,h+.22,z+i*D*.069,.12,.72,.093,brass);
    b.masonry(0);
    if(shop===1)lamp(face-d*1.15,h+1.09,z,.67);
    else trees.flowers(face-d*.97,h+.376,z,1.54);
   }
  }
  if(rich){
   const bolt=landHash(X,Z);
   for(let k=0;k<9;k++){
    const z=Z+(k-4)*D/9;
    b.canvas([face,front.seam,z-D/18],[face,front.seam,z+D/18],[face-2.32*d,front.edge,z+D/18],[face-2.32*d,front.edge,z-D/18],k%2?chalk:roof,.8*bolt+.2*landHash(X,k));
   }
   trees.ivy(face-d*.32,top,Z+.43*D,3.9,5+r()*6);
  }
  b.expose(K.site);paint.expose(K.site);
 }
 // A pair of guild galleries link neighbouring upper rooms. Work from
 // the two actual party lines. Both terraces inherit a matching doorway.
 const parcels=crownLots(),reserve=turretSurvey(parcels),{rows,cross,market}=crownPlan;
 for(const bank of [-1,1]){
  const landing=rows[bank<0?1:3];
  const [a,c]=parcels.filter(l=>l.d===bank&&l.z===landing);
  const x=a.x+bank*a.w*.5,X=c.x-bank*c.w*.5,z=.5*(a.z+c.z);
  a.gallery={face:bank>0?1:3,z};
  c.gallery={face:bank>0?3:1,z};
  const span=abs(X-x),mid=(x+X)*.5;
  const pt=(u,v,h)=>[mix(x,X,u),v,z+h];
  const strut=(a,c,w,tint=ink)=>beam(pt(...a),pt(...c),w,tint);
  b.masonry(19);
  // Seat both ends in the door reveals, clear of the plaster wall.
  b.box(mid,8.2,z,span+.18,.404,2.43,ink);
  b.box(mid,8.608,z,span+.18,.085,2.28,'#c6834d');
  b.masonry(0);
  shell?.block(mid,z,span,2.43,8.2,8.693,'floor');
  shell?.block(mid,z,span,2.91,11.03,11.21,'roof');
  for(const s of [-1,1]){
   const cloth=bank>0?pine:ruby;
   const t=(u,y)=>pt(u,y,s*1.126);
   b.quad(pt(0,11.03,1.45*s),pt(1,11.03,1.45*s),pt(1,11.21,0),pt(0,11.21,0),metal);
   const seat=.124/span;
   strut([-seat,11.03,s*1.44],[1+seat,11.03,s*1.44],.128,brass);
   for(const [y,r,col] of [[8.35,.29,cloth],[8.56,.078,brass],[9.31,.105,ink],[10.98,.145,ink]])beam(t(-seat,y),t(1+seat,y),r,col);
   for(let i=0;i<3;i++){
    const a=i/3,c=(i+1)/3;
    beam(t(a,8.6),t(a,11),.137,ink);
    for(let j=1;j<5;j++){
     const u=mix(a,c,j/5);beam(t(u,8.67),t(u,9.33),.067,cloth);
    }
    beam(t(a,10.47),t(a+.083,11),.107,ink);
    beam(t(c,10.47),t(c-.083,11),.107,ink);
   }
   beam(t(1,8.6),t(1,11),.137,ink);
   for(const end of [0,1]){
    const dir=end?-1:1;
    beam(t(end,7.14),t(end+dir*.237,8.23),.211,ink);
    gem(...t(end+dir*.23,8.16),.222);
   }
   beam(t(.5,8.29),t(.5,7.83),.056,brass);
   lamp(...t(.5,7.01),.637);
   trees.ivy(...t(.17,8.49),1.23,1.91);
   trees.flowers(...t(.17,8.66),.91);
  }
 }
 for(const lot of parcels)home(lot.x,lot.z,lot.d,lot.h+floor(r()*lot.n),lot.w,lot.depth,lot.rich,lot);
 for(const [x,y,z,w,title] of [[0,29.11,5.85,7.13,'Lion Gate'],[-57,21.13,3.16,7.24,'Rose Gate'],[57,21.13,3.16,7.24,'Falcon Gate'],[0,33.1,-34,9.15,'Throne Room'],[market,10,78.95,10.19,'Apricot Arcade'],[0,21.36,66,10.07,'Royal Road'],[61.5,25.45,49.43,8.15,'Royal Aerodrome']]){
  boards.sign(title,x,y,z,w,0,'#403352');
 }
 for(const x of [market-5.44,market+5.44])b.post(x,1.31,78.95,.28,.16,9.94,ink,8);
 b.masonry(89);beam([market-5.61,11.17,78.95],[market+5.61,11.17,78.95],.28,brass);b.masonry(0);
 boards.finish();
 // The royal road. Lamps follow the grade of the hill. Multicoloured
 // flower borders and clipped hedges lead the eye towards the gate.
 const ground=(x,z)=>castleHill(x,z)-crownBase;
 const [courtX,courtS]=wonderSurvey[0][0];
 const bays=[(rows[0]+rows[1])/2,(rows[2]+rows[3])/2,(rows[3]+rows[4])/2];
 const treesAt=[...bays,95.5,110];
 // Turn down the hill beside the road. Two resting places split the
 // climb into three flights, leaving a level walk past the shop doors.
 function terrace(d){
  const head=ground(8,9)+.04,foot=ground(8,35)+.015,rise=(head-foot)/36;
  const rail=d*10.65;
  // Side walls and coping follow the same profile as the flight shell.
  function wall(x,w,z,Z,h,H){
   const l=d*x-w*.5,u=l+w;
   b.masonry(38);
   for(const X of [l,u])b.quad([X,1.18,z],[X,h-.14,z],[X,H-.14,Z],[X,1.18,Z],stone);
   if(z===7||z===9&&x<9)b.quad([l,1.18,z],[l,h,z],[u,h,z],[u,1.18,z],ash);
   if(Z===35)b.quad([l,1.18,Z],[l,H,Z],[u,H,Z],[u,1.18,Z],ash);
   b.masonry(39);
   b.quad([l,h,z],[l,H,Z],[u,H,Z],[u,h,z],'#bb9987');
   for(const X of [l,u])b.quad([X,h-.14,z],[X,h,z],[X,H,Z],[X,H-.14,Z],ash);
   shell?.block(d*x,(z+Z)/2,w,Z-z,1.18,(h+H)/2,'floor',(H-h)/(Z-z),0,true);
  }
  function railPost(z,h){
   b.post(rail,h-.06,z,.082,.074,.91,ink,7);
   b.brass(rail,h+.73,z,.106,.098,.163,brass,8);
  }
  const points=[[7,ground(8,7)+.04],[9,head],[16.2,head-12*rise],
   [18.4,head-12*rise],[25.6,head-24*rise],[27.8,head-24*rise],[35,foot]];
  for(let j=1;j<points.length;j++){
   const [z,h]=points[j-1],[Z,H]=points[j],steps=j%2===0;
   const x=d*(j===1?7.89:8.31),u=d*10.54;
   if(j===1){
    b.masonry(38);
    b.quad([x,1.18,z],[x,h,z],[d*10.49,h,z],[d*10.49,1.18,z],stone);
   }else wall(8.12,.44,z,Z,ground(8,z)+.46,ground(8,Z)+.46);
   wall(10.65,.32,z,Z,h+.21,H+.21);
   // Continuous sloped floor for flight, individual risers and nosings
   // for the eye. The side walls close the two edges of each tread.
   shell?.block((x+u)/2,(z+Z)/2,abs(u-x),Z-z,1.18,(h+H)/2+(steps?rise*.5:0),
    'floor',(H-h)/(Z-z),0,true);
   b.masonry(39);
   if(steps)for(let i=0;i<12;i++){
    const a=z+i*.6,c=a+.6,y=h-i*rise;
    b.quad([x,y,a],[x,y,c],[u,y,c],[u,y,a],i%3?'#b59990':'#c6a99a');
    b.quad([x,y,c],[x,y-rise,c],[u,y-rise,c],[u,y,c],stone);
   }else b.quad([x,h,z],[x,H,Z],[u,H,Z],[u,h,z],'#b59990');
   b.masonry(19);
   for(const dy of [.57,1])beam([rail,h+dy,z],[rail,H+dy,Z],.117,ink);
   const count=steps?4:1;
   for(let i=0;i<count;i++)railPost(mix(z,Z,i/count),mix(h,H,i/count)+.21);
  }
  railPost(35,foot+.21);
  b.masonry(0);
 }
 for(const d of [-1,1]){
  terrace(d);
  // Pair lamps and beds on either side of the doors, leaving the approach open.
  for(const [i,z] of [8,11,17.4,21,24.6,31.6,43.5,51.2,56.7,64.2,69.7,77.6,91,96,101,106,111].entries()){
   if(z<35&&i%2)continue;
   const x=(z<35?7.56:9.06)*d,base=ground(x,z);
   if(i%2===0){
    b.ceramic(x,base-.6,z,.43,.39,1.18,ash,8);
    b.post(x,base+.56,z,.18,.114,3.73,ink,8);
    lamp(x,base+4.28,z,1.23);
   }else{
    bush(x,base-.23,z,1.91,false);
    trees.flowers(x-d,base+.23,z-.81,1);
   }
  }
  for(const [i,z] of treesAt.entries()){
   const x=(i===0?6.85:11.02)*d,y=ground(x,z);
   // The first pair sit in level beds on the upper road. Keep both
   // the bottom walk and the shop awnings free of trunks.
   if(!i){
    b.masonry(38);
    harbourTurn(b,x,z,[[y-.52,1.29,stone],[y+.49,1.29,ash],[y+.58,1.37,stone],
     [y+.69,1.31,ivory],[y+.69,1.17]],16);
    b.masonry(0);
    b.post(x,y+.46,z,1.25,1.19,.16,'#594238',16);
    for(let j=0;j<8;j++){
     const a=j*TAU/8;
     trees.spray(x+.96*cos(a),y+.76,z+.96*sin(a),.87,.61,j%3?'#59945a':'#dc9594',j%3?5:7);
    }
   }
   trees.avenue(x,y+(i?0:.62),z,9.36+1.76*r(),7.15,-d,i%2===0,r);
  }
  // Clover around the lamp posts, little loose drifts of phlox, and a
  // grass fringe along the slope. Keep the cross streets out of the beds.
  const verge=random(12037+d);
  for(let i=0;i<151;i++){
   const z=7+i*.68+.22*verge();
   if(z<35||abs(z-crownPlan.parade)<4.7||abs(z-cross)<4.7||rows.some(row=>abs(z-row)<2.37))continue;
   const x=d*(8.27+1.61*verge()+.46*sin(z*.18)),y=ground(x,z);
   const h=.44+.48*verge()+.31*sin(z*.62),f=cos(z*.45+d)>.07;
   trees.spray(x,y+.33*h,z,1.66*h,h,f?'#709663':'#96ba54',f?5:4);
   if(f&&i%2===0)trees.spray(x+.41*d,y+.41*h,z+.19,1.57*h,h,'#6e9ac8',5);
  }
  // The king's orchard and a scattering of trees beyond the curtain wall.
  for(let i=0;i<13;i++){
   const x=d*(18+4.73*i),z=105+6*r();
   if(i%2===0)sakura(x,1.23,z,9+5*r(),i%3===0);
   for(let n=0;n<3;n++)bush(x+2*r(),1.2,z+5*r(),2.42,i%2===1);
  }
  // The eastern row crosses the railway at the tunnel mouth. Keep the
  // rhythm of the grove, stepping out onto the bank where the ground falls.
  outer:for(let i=0;i<17;i++){
   const offset=96+r()*9,z=-76+9.3*i,h=9+10*r();
   for(const shift of [0,-3,3,-6,6,-9,9,12,15,18]){
    if(offset+shift<94.5)continue; // back walls of Bell Lane
    const x=d*(offset+shift);
    const bed=treeBed(0,courtX+x,courtS-z,.15*h);
    if(bed===null)continue;
    sakura(x,bed-crownBase-.12,z,h,i%5===0);
    continue outer;
   }
   // Preserve the twelve branch-width draws for the next tree.
   for(let k=0;k<12;k++)r();
  }
  for(let i=0;i<10;i++)sakura(d*(72+5*r()),9.21,-12-5.57*i,8+6*r(),i%3===2);
  // Plant the edge under the windows. Leave both the doorways and the
  // centre of the street open, including below the two galleries.
  for(const lot of parcels){
   if(lot.d!==d||lot.street!=='Royal Road')continue;
   const x=lot.x+d*(lot.w*.5+1.04);
   for(const side of [-1,1]){
    const z=lot.z+side*3.63;
    b.masonry(38);b.box(x,1.28,z,1.12,.56,2.34,ash);
    b.masonry(89);b.box(x,1.84,z,1.17,.085,2.39,ochre);
    b.masonry(19);b.box(x,1.91,z,1.02,.04,2.24,ink);b.masonry(0);
    bush(x,1.85,z,1.26,side===d);
    if(side===1){
     b.post(x,1.88,z,.085,.067,2.13,ink,7);
     lamp(x,4.01,z,.74);
    }
   }
  }
 }
 function tie(x,z,foot,y){
  b.post(x,foot,z,.136,.109,y-foot+.19,ink,8);
  b.brass(x,y-.09,z,.173,.173,.23,brass,8);
  b.hood(x,y+.14,z,.2,.04,.32,jade,8);
  return [x,y,z];
 }
 cord(tie(-18,34,12,24.6),tie(18,34,12,24.6),19,3.2);
 cord(tie(-20,66,12,23.2),tie(20,66,12,23.2),26,3.16);
 // West bazaar. A dimpled crown, rounded skin and a leaf for each fruit.
 function orchardFruit(x,y,z,r,colour,turn){
  const point=(i,j)=>{
   const a=i*PI/4+turn,w=r*[0,.73,.98,.76,.32,0][j];
   return [x+w*cos(a),y+r*[0,.23,.93,1.62,1.88,1.78][j],z+w*sin(a)];
  };
  b.masonry(99);
  const smooth=b.polish([x,y+.91*r,z],[1,0,0],[0,1.17,0],[0,0,1]);
  for(let i=0;i<8;i++){
   b.tri(point(i,0),point(i,1),point(i+1,1),colour);
   for(let j=1;j<=3;j++)b.quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),colour,.67+.118*j);
   b.tri(point(i,4),point(i,5),point(i+1,4),colour,.66);
  }
  smooth();
  const leaf=(u,h,v)=>[x+r*(u*cos(turn)-v*sin(turn)),y+r*h,z+r*(u*sin(turn)+v*cos(turn))];
  b.quad(leaf(0,1.76,0),leaf(.37,2.13,.26),leaf(.91,2.1,0),leaf(.4,1.96,-.21),'#83aa38');
  b.masonry(19);
 }
 for(let i=0;i<6;i++)for(const d of [-1,1]){
  // Shallow stalls on the shop side leave a gap behind the canvas for
  // Foxglove Post and its neighbours. Keep the delivery lane open.
  const X=market+(d>0?5.65:-6.5),Z=[12.65,24.9,44.9,54.8,64.7,74.6][i],col=[scarlet,jade,ochre,blue][(i+(d+1)/2)%4];
  const half=d>0?1.34:2.2,rows=d>0?2:3;
  const bolt=landHash(i+34,d),cedar='#a45132',oak='#d0884c',front=X-d*(half+.41),back=X+d*(half+.21);
  b.masonry(19);
  b.box(X,1.31,Z,2*half,1.37,8.37,cedar);
  b.box(X,2.68,Z,2*half+.24,.19,8.6,oak,'both');
  b.box(X,1.28,Z,2*half+.11,.23,8.42,ink);
  for(const k of [-1,0,1])b.box(X-d*(half+.03),1.49,Z+k*3.97,.134,1.2,.23,ink);
  for(const side of [-1,1]){
   const z=Z+3.8*side,x=X+d*(half-.13),y=6.47-1.16*(back-x)/(back-front);
   b.post(x,2.84,z,.104,.093,y-2.84,cedar,8);
   b.brass(x,y-.23,z,.119,.118,.15,brass,8);
   beam([x,5.04,z],[X,5.87,z],.115,oak);
   beam([back,6.47,z],[front,5.31,z],.135,cedar);
  }
  b.box(front+.083*d,5.24,Z,.127,.295,8.78,ink,'both');
  b.box(back,6.4,Z,.127,.295,8.78,ink,'both');
  for(const s of [-1,1])b.box(X+s*rows*.5,2.87,Z,.094,.25,8.33,cedar);
  for(let k=-2;k<=2;k++)b.box(X,2.87,Z+k*2.07,rows-.09,.21,.085,oak);
  for(let k=0;k<8;k++){
   const panel=(t,q)=>[mix(back,front,t),6.7-t*1.16-.118*sin(PI*t),Z-4.4+(k+q)*1.1];
   const dye=k%2?chalk:col,exposure=.8*bolt+.2*landHash(i*d+19,k);
   for(let j=0;j<3;j++){
    const t=j/3,end=(j+1)/3;
    b.canvas(panel(t,0),panel(t,1),panel(end,1),panel(end,0),dye,exposure,0,1,t,end);
   }
   const drop=q=>[front-.14*d,5.24-.25*sin(PI*q),Z-4.4+(k+q)*1.1];
   for(let j=0;j<4;j++){
    const a=j/4,c=(j+1)/4;
    b.hem(panel(1,a),panel(1,c),drop(c),drop(a),dye,exposure,a,c);
   }
   const fruit=['#fa7226','#ffaf31','#b4ce43','#db4131'][(i+floor(k/2))%4];
   for(let n=0;n<rows;n++){
    const f=landHash(8*i+k,7*d+n);
    orchardFruit(X+(n-(rows-1)*.5)*.94,2.855,Z+(k-3.5)*1.035,.397+.063*f,fruit,TAU*f);
   }
  }
  b.masonry(0);
  if(d>0)cord(tie(market-9.45,Z,1.22,11),tie(market+7.56,Z,1.22,11),9,1.54);
 }
 // Put trunks in the gaps between the five signs. Leave Lantern Walk open.
 const vergeBays=[8,bays[0],cross-5.2,cross+5.2,bays[1],bays[2],79];
 for(const [i,z] of vergeBays.entries())trees.avenue(-69.1,1.3,z,8.66+r()*1.54,7.9,0,i%3===0,r);
 for(let i=0;i<4;i++){
  const z=-21-12*i;
  arch(-61,z,9.24,5.05,15.3,21.2,.93,jade);
  for(const d of [-1,1]){
   sakura(-61+d*9.54,9.3,z,10+3*r());bush(-61+5.94*d,20.88,z,4,true);
   trees.ivy(-61+4.78*d,20,z+.46,2.66,5.71);
  }
 }
 for(let i=0;i<48;i++)bush(-61+(i%2?-1:1)*(4.36+1.06*r()),9.28,-14-i*1.05,1.89,i%3===0);
 // Airship dock and the eastern bell gardens.
 for(const x of [52,71]){
  tower(x,46,3.76,30,slate);
  cord([x,26,49.66],tie(x,74,ground(x,74)-.31,12),16,2);
 }
 b.box(61.5,25,46,22,.8,6.6,ink);
 for(let i=0;i<13;i++)b.box(61.5,25.8,43+i*.5,22,.21,.48,i%2?'#c67c51':'#995751');
 for(const [i,z] of vergeBays.entries())for(const x of [52,70]){
  if(abs(z-46)<7)continue; // Both mooring towers occupy this bay.
  trees.avenue(x+1.4*r(),1.26,z,8.7+r()*1.36,6.63,x<61?.56:-.56,i%3===1,r);
 }
 skyGalleon(K,62,40,46,1.18);
 nurseryTree(K);
 for(let i=0;i<3;i++){
  const x=62+5*sin(i*2.5),z=-20-18*i;
  tower(x,z,5.15,26+6*i,scarlet,8);
  for(let k=0;k<11;k++)bush(x+7*sin(k),9.31,z+7*cos(k),2.39,k%3===0);
 }
}
