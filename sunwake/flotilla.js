// A pair of cutters share each circuit. Their phase comes entirely from
// the same sea clock, regardless of which coastline a player loaded first.
function ferryPosition(q,t,p=q){
 const {loop:L,phase}=q;
 const a=phase+t*L.rate,c=cos(a),d=sin(a);
 const X=L.long*c,S=L.short*d;
 p.x=L.x+L.dx*X+L.ds*S;p.s=L.s+L.ds*X-L.dx*S;
 const dx=-L.long*d,ds=L.short*c;
 p.heading=atan2(L.ds*dx-L.dx*ds,L.dx*dx+L.ds*ds);
 return p;
}
function mailCircuits(){
 const loops=[];
 for(const lane of straits){
  const {dx,ds}=lane;
  for(let t=300;t<lane.length-284;t+=160){
   const side=12*sin(t*.031+lane.a)+7*sin(t*.081);
   const x=lane.x+dx*t+ds*side,s=lane.s+ds*t-dx*side;
   if(passageAt(x,s)!==0||oceanSample(x,s)<85||groundAt(x,s)>-.8||
      loops.some(L=>hypot(x-L.x,s-L.s)<82))continue;
   const seed=landHash(round(x),round(s));
   const loop={x,s,dx,ds,long:26+6*seed,short:10+seed*3,rate:.057+.021*seed};
   // Inspect the full swept hull, including the bowsprit, at each tide bend.
   let safe=true;
   for(let i=0;i<64&&safe;i++){
    const p=ferryPosition({loop,phase:i*TAU/64},0),c=cos(p.heading),n=sin(p.heading);
    for(const u of [-5,0,5])for(const v of [-2,2]){
     const X=p.x+u*c-v*n,S=p.s+u*n+v*c;
     if(channelFloor(X,S)>.05||groundAt(X,S)>-.72||railway.trackside(X,S)?.d<6)safe=false;
    }
   }
   if(safe)loops.push(loop);
  }
 }
 return loops;
}
function mailFleet(T,sky,group){
 const boats=[],nearby=[];
 function ferry(accent){
  const b=facets(T,false,true),ivory='#f4d698',oak='#754331',dark='#27344b',gold='#eca649',seam='#e6be79';
  const rail=(u,d,v=1)=>[(2.85+.51*v)*u,-.42+v*(1.26+.43*u*u+.17*u),
   d*(1-.88*u*u)*(1-.17*u)*(.43+.61*v)];
  const line=(A,B,width=.024,col=oak)=>timber(b,A,B,width,col);
  for(const side of [-1,1]){
   for(let i=-8;i<8;i++){
    const a=i/8,c=(i+1)/8;
    b.masonry(19);
    for(const [l,h,tint] of [[0,.43,dark],[.43,.56,'#305965'],[.56,.61,gold],[.61,.84,accent],[.84,1,oak]])
     b.quad(rail(a,side,l),rail(a,side,h),rail(c,side,h),rail(c,side,l),tint);
    b.quad(rail(a,0,.826),rail(a,side,.826),rail(c,side,.826),rail(c,0,.826),i%2?'#a75c36':'#bc7849');
    b.masonry(0);
    line(rail(a,side),rail(c,side),.09,ivory);
    if(!(i%2))line(rail(a,side,.42),rail(a,side),.056,dark);
   }
   b.quad(rail(side,1),rail(side,-1),rail(side,-1,0),rail(side,1,0),oak);
   const end=rail(side,0);
   line(rail(side,0,.48),[end[0],end[1]+.29,0],.129,oak);
   harbourLamp(b,end[0],end[1]+.41,0,.508);
   for(let i=0;i<4;i++){
    const x=-1.94+i*.39;
    b.box(x,1,side*.568,.359,.505,.051,dark);
    b.masonry(17);b.box(x,1.05,side*.59,.278,.382,.046,'#ffca7d');b.masonry(0);
    b.box(x,1.06,side*.617,.037,.38,.03,oak);
   }
   for(let j=0;j<3;j++){
    const x=-2.32+.64*j;
    b.inlay([x,1.898,0],[x+.64,1.898,0],[x+.64,1.55,.767*side],[x,1.55,.767*side],14,j/3,0,(j+1)/3,1);
   }
   line([-2.34,1.55,.76*side],[-.38,1.55,.76*side],.067,gold);
   for(let j=0;j<2;j++){
    const x=.85+j*.51;
    b.masonry(19);b.drum(x,.61,side*.531,.187,.206,.464,oak,9);b.masonry(0);
    for(const y of [.713,.946])b.drum(x,y,side*.531,.212,.212,.037,gold,10);
   }
  }
  b.masonry(19);b.box(-1.36,.54,0,1.67,1.057,1.12,oak);b.masonry(0);
  line([-2.4,1.899,0],[-.32,1.899,0],.086,oak);
  for(const x of [-2.196,-.524])b.tri([x,1.58,-.677],[x,1.58,.677],[x,1.88,0],accent);
  const mast=.238,H=6.94;
  b.masonry(19);b.drum(mast,.563,0,.105,.05,H-.563,oak,10);b.masonry(0);
  for(const h of [.78,1.46,2.17,5.19,6.46])b.drum(mast,h,0,.105,.105,.079,gold,10);
  // A high peaked gaff astern and a triangular jib over the bowsprit.
  line([2.35,.962,0],[4.16,1.89,0],.088,oak);
  for(const side of [-1,1]){
   line([mast,5.27,0],rail(-.165,side),.02,seam);
   line([mast,6.47,0],side>0?[4.16,1.89,0]:[-2.99,1.1,0],.026,dark);
  }
  const cloth=(u,v)=>[mast-.075-u*(2.96-.78*v),2.12+3.02*v+u*(.18+1.06*v),-.23*u+.679*sin(PI*u)*(1-.36*v)+.16*sin(v*PI)*u];
  const jib=(u,v)=>[mast+.103+3.38*u,1.47+4.81*v+.47*u,.61*sin(PI*u)*sin(PI*(v+.34*u))+.31*u];
  for(let i=0;i<10;i++){
   const u=i/10,U=u+.1;
   for(let j=0;j<8;j++){
    const v=j/8,V=v+.125;
    b.inlay(cloth(u,v),cloth(U,v),cloth(U,V),cloth(u,V),51,u,v,U,V,j===1||j===6?ivory:accent);
   }
   for(let j=0;j<10-i;j++){
    const v=j/10,V=v+.1;
    b.inlay(jib(u,v),jib(U,v),jib(U,min(V,1-U)),jib(u,V),52,u,v,U,V,!i||j===1?accent:ivory);
   }
   line(cloth(1,u),cloth(1,U),.036,seam);
   line(jib(u,1-u),jib(U,1-U),.039,oak);
   const flag=(p,v)=>[mast-1.36*p,H-.49*v+.07*sin(p*8),.12*sin(p*6)];
   b.inlay(flag(u,0),flag(U,0),flag(U,1),flag(u,1),49,u,0,U,1,accent);
  }
  for(const h of [0,1])line(cloth(0,h),cloth(1,h),.082,oak);
  line(cloth(1,1),[mast,6.584,0],.027,oak);
  line(jib(0,0),jib(1,0),.064,oak);
  b.stone(mast,H,0,.104,.194,gold,10);
  return b.mesh(sky.rock);
 }
 const templates=['#ee5040','#159e9b','#eb9a2f','#ad5698'].map(ferry);
 const loops=mailCircuits();
 for(const [i,loop] of loops.entries())for(let j=0;j<2;j++){
  const mesh=templates[(i+j)%4].clone(),size=j?.81:1.18;
  mesh.scale.setScalar(size);mesh.layers.enable(1);mesh.layers.enable(2);mesh.rotation.order='YXZ';
  group.add(mesh);
  boats.push({loop,mesh,size,phase:PI*j+i*2.399});
 }
 // A single foam draw for nearby ships. Each row follows the stern's
 // actual earlier position so the wake curves in the tight turns.
 const shape=new T.BufferGeometry(),rows=16;
 const pos=new T.BufferAttribute(new Float32Array(boats.length*rows*12),3).setUsage(T.DynamicDrawUsage);
 const indices=[],uv=[];
 for(let k=0;k<boats.length*2;k++)for(let i=0;i<rows;i++){
  const a=2*(k*rows+i);
  if(i)indices.push(a-2,a-1,a,a,a-1,a+1);
  uv.push(0,i/(rows-1),1,i/(rows-1));
 }
 shape.setAttribute('position',pos);shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));shape.setIndex(indices);
 const foam=new T.Mesh(shape,new T.ShaderMaterial({
  uniforms:{grain:sky.U.grain,clock:sky.U.clock,night:sky.U.night},
  side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 st;void main(){
   st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`uniform sampler2D grain;uniform float clock,night;varying vec2 st;
   void main(){
    float v=st.y-.25*clock;
    float n=texture2D(grain,vec2(5.*st.x,31.*v)/256.).g;
    float a=smoothstep(.09,.83,n)*(1.-abs(st.x*2.-1.))*smoothstep(0.,.16,st.y)*(1.-st.y);
    gl_FragColor=vec4(vec3(.74,.96,1.)*(1.-.51*night),a);
   }`
 }));
 foam.frustumCulled=false;group.add(foam);
 const tail={};
 function draw(x,s){
  const a=origins[region.id],t=seaTime();
  let count=0;
  for(const q of boats){
   ferryPosition(q,t);
   const X=q.x-a.x+6,S=q.s-a.s+35,m=q.mesh;
   const range=hypot(X-x,S-s);
   m.visible=range<129;
   if(!m.visible)continue;
   blendScenery(m,ramp(129,92,range));
   m.position.set(X,quiet?0:.062*sin(t*1.83+q.phase),-S);
   m.rotation.set(quiet?0:.055*sin(1.67*t+q.phase),q.heading,quiet?0:.021*sin(t+q.phase),'YXZ');
   if(quiet||hypot(X-x,S-s)>92)continue;
   for(const sign of [-1,1])for(let i=0;i<rows;i++){
    const f=i/(rows-1);
    ferryPosition(q,t-f*4.95*q.size,tail);
    const c=cos(tail.heading),n=sin(tail.heading),dx=(1.85-4.7*f)*q.size;
    for(const d of [-1,1]){
     const v=sign*q.size*(.55+1.826*f+d*(.29+.56*f));
     pos.setXYZ(count++,tail.x-a.x+6+dx*c-v*n,.029,-tail.s+a.s-35-dx*n-v*c);
    }
   }
  }
  foam.visible=count>0;
  if(count){shape.setDrawRange(0,count/(2*rows)*(rows-1)*6);pos.needsUpdate=true}
 }
 function survey(e){
  nearby.length=0;
  if(edgeDistance(e.x,e.s)<10)return;
  const p=surveyPosition(e),t=seaTime();
  for(const q of boats){
   ferryPosition(q,t);
   if(abs(q.x-p.x)<32&&abs(q.s-p.s)<32)nearby.push(q);
  }
 }
 function deck(x,s){
  if(!nearby.length)return 0;
  const a=origins[region.id];x+=a.x-6;s+=a.s-35;
  let h=0;
  for(const q of nearby){
   const d=hypot(q.x-x,q.s-s);
   h=max(h,q.size*7.18-max(0,d-q.size*2.9)*1.12);
  }
  return h;
 }
 return {survey,deck,draw,boats};
}
