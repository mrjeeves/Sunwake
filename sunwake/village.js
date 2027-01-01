// Small carpentry, shared by the fishing villages, shrines and railway.
function beamSection(a,c,w,h){
 const D=c.map((v,i)=>v-a[i]),l=Math.hypot(...D)||1;
 const [u,v,t]=D.map(d=>d/l),s=Math.hypot(u,t);
 const U=s?[t/s,0,-u/s]:[1,0,0],V=[v*U[2],t*U[0]-u*U[2],-v*U[0]];
 const row=P=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([f,g])=>P.map((p,i)=>p+(U[i]*w*f+V[i]*h*g)*.5));
 return [row(a),row(c)];
}
function timber(b,a,c,w,col,h=w,cap=true){
 const [A,B]=beamSection(a,c,w,h);
 for(let i=0;i<4;i++){const j=(i+1)%4;b.quad(A[i],B[i],B[j],A[j],col)}
 if(cap)b.quad(...B,col);
}
// A moulding in a single plane. Neighbouring pieces share the same
// mitred section, so their front faces meet without overlapping.
function moulding(b,points,axis,width,colour){
 const u=(axis+1)%3,v=(axis+2)%3,r=width*.5;
 function normal(i){
  const a=points[i],c=points[i+1],x=c[u]-a[u],y=c[v]-a[v],l=hypot(x,y);
  return [y/l,-x/l];
 }
 let last,prev=normal(0);
 for(let i=0;i<points.length;i++){
  const next=i+1<points.length?normal(i):prev;
  const scale=r/(1+prev[0]*next[0]+prev[1]*next[1]);
  const dx=(prev[0]+next[0])*scale,dy=(prev[1]+next[1])*scale;
  const row=[];
  for(let k=0;k<4;k++){
   const pt=points[i].slice(),side=k===0||k===3?1:-1;
   pt[axis]+=k<2?r:-r;pt[u]+=side*dx;pt[v]+=side*dy;row.push(pt);
  }
  const tint=typeof colour==='function'?colour(max(0,i-1)):colour;
  if(!i)b.quad(row[3],row[2],row[1],row[0],tint);
  else for(let k=0;k<4;k++){
   const j=(k+1)%4;
   b.quad(last[k],row[k],row[j],last[j],tint);
  }
  if(i===points.length-1)b.quad(...row,tint);
  last=row;prev=next;
 }
}
// Soft stacks of puffs, advected after leaving the chimney. Rendered as
// view-facing quads so the reflection sees the same plume from underneath.
function chimney(T,light,x,y,z,portal=0){
 const train=portal>0;
 const geo=new T.BufferGeometry(),p=[],uv=[],inds=[];
 for(let i=0;i<21;i++){
  p.push(...Array(4).fill([0,0,i/21]).flat());uv.push(0,0,1,0,1,1,0,1);
  const a=i*4;inds.push(a,a+1,a+2,a,a+2,a+3);
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(inds);
 geo.boundingSphere=new T.Sphere(new T.Vector3(-2,2,0),10);
 const sheet=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:train?{...light.U,nozzle:{value:0},portal:{value:portal},haul:{value:1}}:light.U,transparent:true,depthWrite:false,side:T.FrontSide,
  vertexShader:`
   varying vec2 st;varying float alpha;
   uniform float clock,gust,nozzle,portal,haul;
   void main(){
    st=uv*2.-1.;float a=position.z*171.,life=fract(clock*${train?'.32':'.192'}+position.z);
    float s=(.136+life*(1.1+.4*sin(a)))*${train?'2.15':'1.'};
    float x=life*(${train?'mix(-.5,-10.,haul)':'1.49'}+gust)+life*.37*cos(a)+.2*sin(7.*life);
    vec4 p=modelViewMatrix*vec4(x,life*(3.6+.412*sin(a)),.24*cos(2.*a),1.);
    alpha=(1.-smoothstep(.08,1.,life))*(1.-smoothstep(45.,106.,-p.z))*${train?'.71':'.31'};
    ${train?`// Steam already in the air drifts away after the engine enters.
    float source=nozzle-life*10.*haul;
    alpha*=1.-smoothstep(portal-1.16,portal-.26,abs(source));`:''}
    p.xy+=s*st;gl_Position=projectionMatrix*p;
   }`,fragmentShader:`
   varying vec2 st;varying float alpha;uniform float night,canopyWeight;
   void main(){
    gl_FragColor=vec4(mix(vec3(.95,.857,.88)+st.y*.135,vec3(.482,.46,.66),night),canopyWeight*alpha*(1.-smoothstep(.148,.959,dot(st,st))));
   }`
 }));
 sheet.position.set(x,y,z);return sheet;
}
function hamlet(T,b,light,group,spin,grove,book,side,seed,survey=null){
 const {drum,box,tri,quad,stone}=b,r=random(seed);
 const regionId=seas.findIndex(s=>s.chapters.includes(book.index));
 const tile='#d64540',gold='#ffda6e',wood='#603645',cream='#ffebc9',iron='#273251',jade='#22737b',sky='#ffe891';
 const beam=(a,c,w,col,h)=>timber(b,a,c,w,col,h);
 function pennant(x,y,z,s,c=tile){
  b.brass(x,y,z,.036,.021,.914*s,iron,6);
  b.brass(x,y+.903*s,z,.075,.047,.13,gold,7);
  const a=[x,y+.842*s,z],q=[x+.49*s,y+.939*s,z+.153*s],k=[x+.47*s,y+.587*s,z+.139*s];
  const bolt=landHash(x,z);
  b.canvas(a,[x,y+.469*s,z],k,q,c,bolt,0,1,0,.45);
  b.pennant(q,k,[x+1.13*s,y+.72*s,z-.091*s],c,bolt);
 }
 function house(x,z,y,s,smoke=false,keeper=false){
  b.expose(siteWear(regionId,seed+round(17*x)+round(43*z),true),y);
  const tiles=book.landmark==='ice'?'#cadde9':r()<.19?jade:r()<.54?tile:'#ef7446';
  const p=(u,v,w)=>[x+s*u,y+s*v,z+s*w],part=(u,v,w,a,c,d,C)=>box(...p(u,v,w),a*s,c*s,d*s,C);
  // Wall cuts, sills and collision spans all use the same cottage units.
  // The porch faces +Z. The working shutter faces away from the tower.
  const sea=x<0?-1:1;
  const hit=(u,w,a,d,lo,hi,kind='wall',slope=0)=>survey?.block(x+s*u,z+s*w,a*s,d*s,y+s*lo,y+s*hi,kind,slope,slope);
  const fill=(u,v,w,a,h,d,c,kind='wall')=>{
   part(u,v,w,a,h,d,c);
   hit(u,w,a,d,v,v+h,kind);
  };
  const barrel=(u,v,w,a,b2,h,tint,n=10)=>drum(...p(u,v,w),s*a,s*b2,s*h,tint,n);
  b.masonry(38);fill(0,-.064,0,1.49,.207,1.22,'#745068','floor');
  b.masonry(19);fill(0,.141,0,1.371,.023,1.114,'#b77f56','floor');b.masonry(0);
  const ground=.164;
  function wall(f,side,half,holes){
   const face=f?.546:.662,head=f?.903:1.009;
   const slab=(a,c,lo,hi,closed=false)=>{
    if(c<=a||hi<=lo)return;
    const t=(a+c)*.5,m=c-a;
    b.masonry(closed?19:11);
    fill(f?t:side*face,lo,f?side*face:t,f?m:.046,hi-lo,f?.046:m,closed?tile:cream,closed?'shutter':'wall');
    b.masonry(0);
   };
   let edge=-half;
   for(const [u,r,lo,hi,closed] of holes){
    slab(edge,u-r,.141,head);slab(u-r,u+r,.141,lo);slab(u-r,u+r,hi,head);
    if(closed)slab(u-r,u+r,lo,hi,true);
    edge=u+r;
    if(lo===ground)continue;
    const trim=(a,h,d,w,H,L,C)=>part(f?u+a:side*(face+d),h,f?side*(face+d):u+a,f?w:L,H,f?L:w,C);
    for(const k of [-1,1])trim(k*(r+.009),lo-.012,0,.026,hi-lo+.043,.099,wood);
    trim(0,hi,0,r*2+.058,.032,.107,wood);
    trim(0,lo-.034,.017,r*2+.09,.036,.141,jade);
    if(closed){
     // Hinges, a bar and its brass catch read on both sides.
     for(const k of [-1,1]){
      trim(0,lo,k*.026,.012,hi-lo,.009,wood);
      for(const v of [lo+.051,hi-.069])trim(0,v,k*.033,r*2,.024,.022,wood);
      trim(0,.519,k*.037,2*r+.043,.042,.028,iron);
      trim(0,.506,k*.057,.04,.069,.022,gold);
     }
    }else{
     // Transom with honey-coloured lights above the open sash.
     const q=(a,h)=>f?p(u+a,h,side*face):p(side*face,h,u+a);
     hit(f?u:side*face,f?side*face:u,f?r*2:.028,f?.028:r*2,hi-.092,hi);
     quad(q(-r,hi),q(r,hi),q(r,hi-.079),q(-r,hi-.079),sky);
     trim(0,hi-.092,0,2*r,.017,.052,wood);
     for(const k of [-1,1])trim(k*r*.41,hi-.079,0,.014,.081,.034,wood);
     if(f){
      trim(0,.301,.088,.342,.082,.143,tiles);
      if(!keeper)grove.flowers(...p(u,.381,.652),.165*s);
     }else{
      // Folded shutters and a pair of drapes pulled back to the jambs.
      for(const k of [-1,1]){
       trim(k*(r+.117),lo,.057,.166,hi-lo,.049,jade);
       for(const v of [lo+.037,hi-.06])trim(k*(r+.117),v,.088,.159,.02,.022,wood);
       const fold=(i,j)=>p(side*(face-.088+.017*sin(i*2.6)),mix(lo,hi,i/6),u+k*(r+.028-.043*i/6+.04*sin(i*.72)+j*.088));
       for(let i=0;i<6;i++)quad(fold(i,0),fold(i+1,0),fold(i+1,1),fold(i,1),i%2?'#edb47e':'#ffdaa1');
      }
     }
    }
   }
   slab(edge,half,.141,head);
  }
  wall(true,1,.685,[[-.425,.13,.397,.79],[0,.176,ground,.784],[.425,.13,.397,.79]]);
  wall(true,-1,.685,[]);
  for(const d of [-1,1])wall(false,d,.523,[[0,.242,.339,.793,d!==sea]]);
  // The eaves are a hollow ring. Keep the loft open up to the pitched roof.
  const pitch=a=>1.671-abs(a),eave=.685,lip=.042;
  const rafter=(u,t,drop=0)=>p(u,pitch(u)-drop,t);
  b.masonry(19);
  for(const d of [-1,1]){
   part(0,.898,d*.551,1.442,.106,.067,wood);
   part(d*.678,.898,0,.074,.106,1.061,wood);
   part(d*.632,.158,-.54,.066,.781,.081,wood);
   part(d*.631,.159,.535,.066,.764,.087,wood);
   beam(p(.671*d,.951,-.537),p(.671*d,.951,.537),s*.084,wood);
   // Two sloping roof spans, including the visible overhang.
   hit(d*.441,0,.882,1.474,pitch(.441)-lip,pitch(.441),'roof',-d);
   for(let i=0;i<3;i++){
    const z=.562*(i-1);
    beam(rafter(0,z,lip),rafter(eave*d,z,lip),.045*s,wood);
   }
   // Gable infill follows the rake rather than enclosing an invisible box.
   for(const end of [-1,1]){
    if(d===1&&end<0)part(0,.238,end*.516,1.314,.046,.027,wood);
    survey?.block(x+d*eave*.5*s,z+end*.55*s,eave*s,.05*s,y+.897*s,y+(pitch(eave*.5)-lip)*s,'wall',-d,0);
   }
  }
  b.masonry(0);
  hit(.447,-.259,.191,.218,1.13,1.84,'wall');
  // A painted brass compass mat, a writing desk with its post and a lamp.
  const rug=(a,t)=>p(a,.17,t+.083);
  b.inlay(rug(-.293,-.237),rug(.293,-.237),rug(.293,.237),rug(-.293,.237),6);
  b.masonry(19);
  for(const d of [-1,1])for(const k of [-1,1])part(d*.263,ground,-.357+.102*k,.033,.251,.032,wood);
  part(0,.394,-.366,.664,.045,.276,'#bb7847');
  part(0,.349,-.344,.569,.051,.21,wood);
  b.masonry(0);
  const shelf=(a,v)=>p(a,v,-.493);
  for(const d of [-1,1]){
   const x=d*.464;
   b.masonry(19);part(x,.159,-.413,.226,.609,.184,wood);b.masonry(0);
   const leaf=(u,h)=>p(x+u,h,-.314);
   b.inlay(leaf(-.098,.749),leaf(.098,.749),leaf(.098,.18),leaf(-.098,.18),d>0?2:3);
   for(let i=0;i<4;i++)part(x,.166+i*.191,-.317,.245,.018,.046,'#bf8859');
   part(d*.227,.44,-.388,.126,.027,.107,d>0?jade:tile);
  }
  part(0,.506,-.509,.544,.331,.023,wood);
  b.inlay(shelf(-.248,.815),shelf(.248,.815),shelf(.248,.525),shelf(-.248,.525),0);
  const mail=(a,t,h=0)=>p(.97*a+.27*t,.449+h,-.345-.27*a+.97*t);
  quad(mail(-.104,-.066),mail(.104,-.066),mail(.104,.066),mail(-.104,.066),'#fff1b9');
  tri(mail(-.103,-.065,.003),mail(.103,-.065,.003),mail(0,.013,.003),'#e9b278');
  barrel(0,.452,-.344,.019,.019,.006,tile);
  barrel(.223,.465,-.381,.042,.02,.084,wood);
  barrel(.223,.548,-.381,.065,.037,.067,sky);
  barrel(.223,.612,-.381,.041,.018,.024,jade);
  b.ember(...p(.223,.581,-.357),s*.84,1.05);
  b.ember(...p(-.22,.811,.091),s*1.17,.96);
  // Ship's wheel above the beam. Amber spokes catch the setting sun.
  for(let j=0;j<14;j++){
   const pt=(i,r)=>p(r*cos(i*PI/7),1.21+r*sin(i*PI/7),-.514);
   beam(pt(j,.15),pt(j+1,.15),.023*s,wood);
   if(j%2===0)beam(pt(j,.011),pt(j,.183),.015*s,gold);
  }
  barrel(0,1.179,-.507,.037,.037,.067,jade,8);
  for(const d of [-1,1]){
   part(d*.611,.598,.545,.032,.343,.074,wood);
   // Cut the gable and the lining at the same pitch. Sink the foot
   // of the plaster into the tie beam, including at the corners.
   b.masonry(11);
   for(const k of [-1,1]){
    const a=k*eave,t=.555*d;
    quad(p(0,.939,t),p(a,.939,t),rafter(a,t,lip),rafter(0,t,lip),cream);
   }
   b.masonry(0);
   part(.644*d,.112,.56,.074,.817,.064,wood);

   const slope=(a,t,f=0)=>rafter(d*a,t,-f);
   b.masonry(19);
   quad(slope(0,-.737,-lip),slope(.882,-.737,-lip),slope(.882,.737,-lip),slope(0,.737,-lip),wood);
   for(const t of [-.737,.737]){
    quad(slope(0,t),slope(.882,t),slope(.882,t,-lip),slope(0,t,-lip),wood);
    beam(slope(0,t,-lip/2),slope(.898,t,-lip/2),s*.087,wood);
   }
   beam(slope(.89,-.771,-lip/2),slope(.89,.771,-lip/2),s*.079,wood);
   b.masonry(0);
   if(book.landmark==='ice')quad(slope(0,-.737),slope(0,.737),slope(.882,.737),slope(.882,-.737),tiles);
   else b.inlay(slope(0,-.737),slope(0,.737),slope(.882,.737),slope(.882,-.737),tiles===jade?14:10);
   // Double bargeboards with a cut-out triangle around the attic light.
   beam(slope(.044,.794),slope(.93,.794),s*.026,tiles,s*.05);
   beam(p(.187*d,1.013,.583),p(.187*d,1.446,.583),.038*s,wood);
   beam(p(.267*d,1.001,.578),p(.492*d,1.174,.578),.056*s,wood);
   part(.887*d,.711,.737,.089,.11,.095,wood);
   stone(...p(.887*d,.68,.737),s*.046,s*.088,gold,8);
   for(let i=0;i<5;i++){
    const u=.584-i*.298;
    beam(slope(.683,u,-.079),slope(.866,u,-.079),s*.044,wood,s*.053);
   }
   part(.196*d,.154,.651,.044,.581,.118,wood);
   beam(p(d*.194,.556,.676),p(d*.197,.727,.872),s*.032,wood);
   if(book.landmark==='ice')for(let j=0;j<5;j++){
    const t=.143+j*.174;
    beam(slope(t,-.754),slope(t,.754),.049*s,tiles,.045*s);
   }
  }
  // Door folded back into the room, brass latch on both faces.
  part(0,.001,.918,.496,.076,.103,'#bc9077');
  part(0,.001,.746,.452,.15,.256,'#a88878');
  b.masonry(19);
  for(let j=0;j<6;j++)part(-.179,ground,.495-.054*j,.028,.593,.053,j%2?jade:'#266469');
  b.masonry(0);
  for(const k of [-1,1]){
   for(const v of [.22,.621])part(-.179+k*.018,v,.36,.01,.041,.317,wood);
   part(-.179+k*.027,.402,.244,.023,.057,.04,gold);
  }
  // A curved flagstone walk from the keeper's doorstep to the lamp.
  if(keeper){
   b.masonry(38);
   // Keep a sliver of grass between each pair of slabs, including at
   // the tightest turn. End just shy of the tower treads.
   for(let j=0;j<7;j++){
    const a=j/6;
    barrel(-x/s*a,.001,1.074+.202*sin(a*PI)-.235*a,.109+.004*cos(j*4),.099,.014+.002*cos(j),j%3?'#c89879':'#d4a27b',9);
   }
   b.masonry(0);
   for(let j=0;j<40;j++){
    const d=j%2?1:-1,inBox=j>=24;
    const u=inBox?d*(.425+.119*cos(j*2.17)):d*(.32+.295*sin(1.71*j)**2);
    const w=inBox?.656+.028*cos(j*4.49):.723+.142*cos(j*4.49);
    const groundY=inBox?.373:0,height=groundY+.064+.097*sin(j*7)**2;
    const tip=u+.028*cos(j);
    const top=p(tip,height,w+.017);
    beam(p(u,groundY,w),top,s*.007,'#4f8052');
    for(const k of [-1,1]){
     const a=p(u,groundY+.017,w),t=p(u+.066*k,groundY+.067,w+.036*sin(j));
     const l=p(u+.038*k,groundY+.058,w+.023),r=p(u+.034*k,groundY+.038,w-.018);
     quad(a,l,t,r,k>0?'#81ad5f':'#4d9a78');
    }
    const bloom=['#ffda68','#ff826d','#ffb889','#eca1cd'][j%4];
    const petal=(a,r,h)=>[top[0]+cos(a)*r*s,top[1]+h*s,top[2]+sin(a)*r*s];
    for(let i=0;i<5;i++){
     const a=i*TAU/5+j;
     quad(top,petal(a-.61,.031,.008),petal(a,.044,.016),petal(a+.61,.031,.008),bloom);
    }
    barrel(tip,height,w+.017,.012,.008,.016,gold,5);
   }
  }
  part(0,1.044,.555,.244,.277,.068,wood);part(0,1.085,.599,.14,.173,.021,sky);
  // A flared copper portico. Separate the narrow front bead from the
  // soffit so the shadow and gold line read even from the far bank.
  const hood=(j,v,h=0)=>{
   const a=PI*(j/12-.5);
   return p(.257*sin(a),.777+.119*cos(a)-v*.097+h,.58+.336*v);
  };
  for(let j=0;j<12;j++){
   quad(hood(j,0),hood(j+1,0),hood(j+1,1),hood(j,1),jade,.91+.08*cos(j*PI));
   quad(hood(j,1),hood(j+1,1),hood(j+1,1,-.023),hood(j,1,-.023),gold);
  }
  part(0,1.024,.61,.312,.04,.136,wood);
  part(0,1.122,.62,.012,.147,.021,iron);
  part(0,1.56,.745,.046,.22,.055,wood);
  stone(...p(0,1.681,.745),s*.051,s*.083,gold,8);
  part(0,1.615,0,.131,.096,1.581,tiles);
  b.masonry(38);part(.447,1.13,-.259,.191,.66,.218,'#a44943');b.masonry(0);
  b.ember(...p(0,.716,.69),s*.92,.68);
  b.ember(...p(0,1.174,.656),s*.82,1.12);
  b.coping(...p(.447,1.751,-.259),.252*s,.092*s,.279*s,wood);
  b.expose(0);
  if(smoke)group.add(chimney(T,light,...p(.447,1.839,-.259)));
 }
 function garden(y,R,occupied=()=>false,walk=true){
  let last;
  for(let j=0;j<=22;j++){
   const a=.031+j*.138,p=[cos(a)*R*.574,y,sin(a)*R*.574];
   const stake=h=>[p[0],y+h,p[2]];
   if(j!==10&&j!==11&&!occupied(p[0],p[2],.92)){
    box(...p,.081,.433,.078,cream);
    drum(...stake(.426),.068,.01,.11,cream,4);
    if(last)for(let k of [.141,.322])beam(last(k),stake(k),.055,cream);
    last=stake;
   }else last=null;
  }
  if(walk)for(let i=0;i<6;i++)drum(.175*sin(i*1.379),y,.996+.378*i,.38,.356,.031,'#c59272',7,0,0,.57);
 }
 function beacon(y){
  drum(0,y,0,1.126,1.057,.308,iron,20);
  for(let k=0;k<5;k++){
   const rad=1.019-.077*k;
   b.masonry(k%2?38:11);
   drum(0,y+k*.81,0,rad,rad-.077,.81,k%2?tile:cream,32);
   b.masonry(0);
   drum(0,y+k*.81,0,rad+.019,rad+.019,.039,k%2?wood:cream,24);
   if(k%2||!k)continue;
   for(let j=0;j<4;j++){
    const a=j*PI*.5;
    const p=t=>[(rad-.031+t)*cos(a),y+k*.81+.177,(rad-.031+t)*sin(a)];
    box(...p(0),.226,.421,.226,iron);
    box(...p(.044),.157,.328,.157,sky);
    const [X,Y,Z]=p(.14);b.ember(X,Y+.17,Z,1.53,.81);
   }
  }
  box(0,y+.054,1,.519,.981,.142,wood);box(0,y+.112,1.07,.382,.822,.085,jade);
  box(0,y+.604,1.13,.206,.211,.023,sky);box(0,y+1.031,1.156,.742,.084,.429,iron);
  // Closed tower door, bolted across the planks like the latched shutters.
  for(const d of [-1,1])box(.119*d,y+.19,1.116,.016,.643,.014,'#185267');
  for(const h of [.247,.468])box(0,y+h,1.141,.423,.051,.042,iron);
  box(.095,y+.424,1.177,.069,.127,.044,gold);
  box(0,y+.683,1.154,.214,.019,.021,wood);
  box(0,y+.603,1.154,.019,.221,.021,wood);
  b.ember(0,y+.724,1.218,1.38,.82);
  for(let k=0;k<3;k++)box(0,y-.127+k*.076,1.592-.17*k,.811-.069*k,.113,.306,'#ac8981');
  // Iron gallery brackets and the weathered copper apron below the lamp.
  for(let k=0;k<10;k++){
   const a=TAU*k/10,p=(r,h)=>[r*cos(a),y+h,r*sin(a)];
   beam(p(.663,3.682),p(1.059,4.169),.061,iron);
   beam(p(.67,3.906),p(.945,4.135),.038,jade);
   drum(...p(1.026,4.686),.044,.018,.074,gold,8);
   beam(p(.886,5.094),p(.545,5.285),.028,gold);
   beam(p(.545,5.285),p(.182,5.622),.027,gold);
  }
  drum(0,y+3.91,0,.687,.715,.065,jade,32);
  drum(0,y+3.97,0,.721,1.114,.25,iron,20);
  drum(0,y+4.182,0,1.132,1.11,.069,gold,20);
  drum(0,y+4.232,0,.669,.67,.133,iron,16);
  drum(0,y+4.357,0,.566,.566,.676,'#fff2af',16);
  for(let k=0;k<20;k++){
   const t=k*PI*.1,post=a=>[1.029*cos(a),y+4.69,1.029*sin(a)];
   if(!(k%2))drum(.63*cos(t),y+4.27,.63*sin(t),.041,.041,.811,iron,5);
   drum(1.029*cos(t),y+4.211,1.029*sin(t),.025,.025,.497,iron,5);
   beam(post(t),post(t+PI*.1),.052,iron);
  }
  drum(0,y+5.006,0,.835,.855,.093,iron,20);
  drum(0,y+5.079,0,.91,.561,.183,tile,20);drum(0,y+5.261,0,.562,.179,.361,tile,20);
  drum(0,y+5.601,0,.19,.116,.159,gold,12);
  pennant(0,y+5.73,0,1.2);
 }
 function mill(x,y,z,outward=false){
  // Reuse the larger working mill at village scale. Face the sails
  // out to sea on a tight island, away from the nearest cottage.
  const frame=new T.Group(),wall=facets(T,true),wheel=facets(T,false,true);
  wall.expose(siteWear(regionId,seed,true));
  const scale=.395;
  windHouse(wall,8.8,true);
  windSails(wheel,6.08,tile,true);
  const blades=wheel.mesh(light.rock);blades.position.set(0,8.32,2.986);
  frame.add(wall.mesh(light.rock),blades);frame.position.set(x,y,z);
  frame.rotation.y=outward?PI:0;frame.scale.setScalar(scale);
  group.add(frame);spin.push([blades,'z',.71]);
  survey?.block(x,z,1.68,1.68,y,y+3.47);
  frame.userData.windmill=true;
 }
 function pagoda(y){
  for(let j=0;j<4;j++){
   const h=y+j*1.436,d=1.237-j*.167,D=d+.776;
   box(0,h,0,d*2,.987,d*2,wood);
   box(0,h+.174,0,d*2.046,.604,d*2.046,sky);
   box(0,h+.406,0,d*2.102,.052,d*2.102,tile);
   for(let u=0;u<4;u++){
    const a=u*PI/2;
    const p=(w,l,k)=>[w*cos(a)+k*sin(a),h+l,k*cos(a)-w*sin(a)];
    for(let k=-4;k<=4;k++)box(...p(d*k/4,0,d*1.018),k%2?.061:.104,.961,.103,k%2?wood:tile);
    // Separated curved courses. Eave tips and hips rise above the roof.
    const roof=(v,t,dy=0)=>{
     const e=mix(D,j===3?.118:d*.763,v);
     return p(e*t,.844+.686*v*v+.339*t**4*(1-v)+dy,e);
    };
    for(let i=0;i<10;i++){
     const f=i*.2-1,g=f+.2;
     for(let k=0;k<4;k++){
      const v=k*.25,w=v+.25;
      quad(roof(v,f),roof(w,f),roof(w,g),roof(v,g),k%2?'#244667':'#23335a');
     }
     beam(roof(0,f),roof(0,g),.069,gold);
     beam(roof(0,f,-.074),roof(0,g,-.074),.09,tile);
    }
    for(let k=0;k<4;k++)beam(roof(k*.25,1,.034),roof(k*.25+.25,1,.034),.074,j===3?gold:jade);
    const [X,Y,Z]=roof(0,1);
    drum(X,Y-.412,Z,.024,.023,.523,wood,5);
    stone(X,Y-.52,Z,.144,.307,'#ff7641',8);stone(X,Y+.031,Z,.083,.184,gold);
   }
  }
  drum(0,y+5.733,0,.298,.026,1.428,gold,8);
  for(let i=0;i<5;i++)drum(0,y+6.06+i*.173,0,.347-.052*i,.071,.068,gold);
 }
 function palace(y){
  box(0,y-.136,-.49,3.778,3.6,1.654,cream);
  for(const [x,z,h,d] of [[0,-.65,7.38,1.244],[-1.61,0,4.894,.912],[1.61,0,4.894,.912],[0,1.01,3.41,.714]]){
   drum(x,y-.16,z,d,.867*d,h+.16,cream,12);
   for(let j=0;j<3;j++){
    const l=j*h/3,w=d*(1.02-j*.046);
    for(let k=0;k<8;k++){
     const a=k*PI/4,X=x+w*.924*cos(a),Z=z+w*.924*sin(a);
     drum(X,y+l+.32,Z,.121,.121,.557,jade,6);
     drum(X,y+l+.877,Z,.121,0,.262,jade,6);
     drum(X+.043*cos(a),y+l+.394,Z+.043*sin(a),.083,.079,.446,sky,6);
    }
    drum(x,y+l,z,w,w,.12,'#d58e5f',12);
   }
   drum(x,y+h-.22,z,d*.96,d*1.197,.271,gold,12);
   for(const [l,w,f,v] of [[0,1.22,.41,.812],[.41,.812,1.51,.346],[1.51,.346,2.82,.032]]){
    drum(x,y+h+l*d,z,w*d,v*d,(f-l)*d,'#226480',12);
    drum(x,y+h+l*d,z,w*d*1.027,w*d*1.025,.086,gold,12);
   }
   pennant(x,y+h+2.769*d,z,d);
  }
 }
 function skiff(x,z,heading=side*.661){
  const boat=facets(T,true),brass='#e89d39',cherry='#923c32',pine='#236567';
  // Lapstrake hull, sheer rising to the prow. The deck closes on the
  // centre line at a single height so the seats actually meet the rails.
  const rail=(u,d,v=1)=>[1.182*u*(.83+.17*v),-.165+v*(.53+.265*u*u+.041*u),
   d*.459*(1-u*u*.84)*(1-.16*u)*(.41+.59*v)];
  for(const d of [-1,1]){
   for(let j=-6;j<6;j++){
    const u=j/6,v=(j+1)/6;
    for(const [lo,hi,c] of [[0,.48,iron],[.48,.55,brass],[.55,.8,pine],[.8,1,cherry]]){
     boat.masonry(19);boat.quad(rail(u,d,lo),rail(u,d,hi),rail(v,d,hi),rail(v,d,lo),c);
    }
    boat.quad(rail(u,0,.84),rail(u,d,.84),rail(v,d,.84),rail(v,0,.84),j%2?'#a05b3d':'#b2704d');
    boat.masonry(0);
    timber(boat,rail(u,d),rail(v,d),.051,cream);
    if(j%3===1||j===-2)timber(boat,rail(u,d,.68),rail(u,d),.047,brass);
   }
   boat.masonry(19);boat.quad(rail(d,-1,0),rail(d,-1),rail(d,1),rail(d,1,0),wood);
   boat.box(d*.46,.341,0,.186,.054,.724,'#cb8344');boat.masonry(0);
   const cap=rail(d,0);cap[1]+=.124;
   timber(boat,rail(d,0,.54),cap,.087,wood);
   const tip=[d*1.12,.76,0];
   timber(boat,[0,2.55,0],tip,.014,'#ecbd78');
   timber(boat,[0,2.19,0],[d*.56,.423,-.311],.01,wood);
   harbourLamp(boat,tip[0],tip[1]+.05,0,.316);
   // Shape the sail on both axes. The trailing edge bows, while the
   // luff and foot follow the spars all the way to the clew.
   const sail=(u,v)=>[d*(.049+u*(d===1?.928:.739)+.04*v),
    .734+v*(d===1?1.819:1.416)+.124*u,.12*u+.293*sin(PI*u)*(1.19-.86*v)];
   const n=6;
   for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){
    const a=i/n,c=(i+1)/n,f=j/n,g=(j+1)/n;
    boat.inlay(sail(a,f),sail(c,f),sail(c,min(g,1-c)),sail(a,g),52,a,f,c,g,
     d<0?'#f4d99c':i===0?'#99312d':side===1?'#217c86':'#b94331');
   }
   timber(boat,sail(0,0),sail(1,0),.036,wood);
   for(let k=0;k<6;k++)timber(boat,sail(k/6,1-k/6),sail((k+1)/6,1-(k+1)/6),.018,cream);
  }
  boat.drum(0,.19,0,.046,.024,2.55,wood,8);
  for(const y of [.429,.69,2.14,2.56])boat.drum(0,y,0,.048,.048,.034,brass,8);
  boat.stone(0,2.738,0,.052,.092,brass,8);
  boat.drum(-.462,.393,-.221,.093,.082,.217,wood,9);
  for(const y of [.411,.553])boat.drum(-.462,y,-.221,.099,.099,.029,brass,9);
  for(let i=0;i<6;i++){
   const p=(t,h)=>[.66*t,2.73+h*.115*(1-.5*t)+.036*sin(t*6),.077*sin(t*9)];
   boat.inlay(p(i/6,1),p(i/6,-1),p((i+1)/6,-1),p((i+1)/6,1),49,0,i/6,1,(i+1)/6,tile);
  }
  const hull=boat.mesh(light.rock);
  hull.scale.setScalar(1.21);
  hull.position.set(x,0,z);hull.rotation.y=heading;group.add(hull);spin.push([hull,'moor',seed]);
 }
 return {house,mill,garden,beacon,pagoda,palace,skiff};
}
