// Two close-up sets. The same nursery also plays behind the old fig’s glass.
function storybook(T,sky){
 const lens=new T.PerspectiveCamera(44,1,.009,680),target=new T.Vector3();
 // During the approach both the street and the room render in one frame.
 const roomLens=new T.PerspectiveCamera(41,1,.1,18);
 const brass=0xffc365,ink=0x382037,cream=0xf7e2bc;
 const props=new T.Group(),room=new T.Scene();
 const sphere=new T.SphereGeometry(1,32,22),cube=new T.BoxGeometry(1,1,1);
 function mesh(parent,geo,col,x,y,z,mat){
  const m=new T.Mesh(geo,mat||new T.MeshBasicMaterial({color:col,side:T.DoubleSide}));
  parent.add(m);m.position.set(x,y,z);return m;
 }
 function oval(parent,x,y,z,w,h,d,col,light=false){
  const m=mesh(parent,sphere,col,x,y,z,light?new T.MeshStandardMaterial({color:col,roughness:.82}):null);
  m.scale.set(w,h,d);return m;
 }
 function curve(parent,points,width,col){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return mesh(parent,new T.TubeGeometry(path,20,width,7,false),col,0,0,0);
 }
 function group(parent,x=0,y=0,z=0){
  const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
 }
 function starlet(parent,x,y,z,r,col=brass){
  const geo=new T.Shape();
  for(let j=0;j<=8;j++){
   const a=j*PI/4,R=r*(j%2?.31:1);
   geo[j?'lineTo':'moveTo'](R*cos(a),R*sin(a));
  }
  return mesh(parent,new T.ShapeGeometry(geo),col,x,y,z);
 }
 const look=(...args)=>aimCamera(lens,...args);
 function aimCamera(lens,x,y,z,X,Y,Z,fov,parent){
  lens.position.set(x,y,z);target.set(X,Y,Z);
  if(parent){lens.position.applyMatrix4(parent.matrixWorld);target.applyMatrix4(parent.matrixWorld)}
  lens.fov=fov;lens.lookAt(target);lens.updateProjectionMatrix();lens.updateMatrixWorld(true);
  return lens;
 }
 let cradle,nap,walnut,lampGlow;
 // One draw per moving piece for the tiny petals, beads and stitches.
 function beadwork(parent){
  const beads=[],matrix=new T.Object3D();
  function dot(x,y,z,w,h,d,tilt,col){
   matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.rotation.z=tilt;
   matrix.updateMatrix();beads.push([matrix.matrix.clone(),new T.Color(col)]);
  }
  function finish(){
   const batch=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshStandardMaterial({roughness:1}),beads.length);
   beads.forEach(([mat,color],i)=>{batch.setMatrixAt(i,mat);batch.setColorAt(i,color)});
   parent.add(batch);
  }
  return {dot,finish,stitch:(x,y,z,w,h,col,tilt)=>dot(x,y,z,w,h,w*.81,tilt,col)};
 }
 // The room stays built between nursery visits in a reading.
 function furnishNursery(){
  const trim=group(room),{dot:bud,finish}=beadwork(trim);
  function bloom(x,y,z,r,angle){
   for(let j=0;j<5;j++){
    const a=angle+j*TAU/5;
    bud(x+r*.54*sin(a),y+r*.54*cos(a),z,r*.339,r*.535,r*.174,-a,j%2?0xffeac6:0xfff3db);
   }
   bud(x,y,z+r*.157,r*.3,r*.285,r*.156,0,0xf6a132);
  }
  const wood=document.createElement('canvas'),c=wood.getContext('2d');
  wood.width=256;wood.height=512;
  const grain=random(3157);
  c.fillStyle='#ae6c44';c.fillRect(0,0,256,512);
  for(let i=0;i<805;i++){
   const x=grain()*256,y=grain()*590-78;
   c.lineWidth=grain()*3+.35;c.strokeStyle=i%3?'#4223352b':'#ffc87044';
   c.beginPath();
   for(let j=0;j<=14;j++){
    const t=j*9+y;
    c.lineTo(x+6*sin(.014*t)+3*sin(.041*t+x*.071)+grain(),t);
   }
   c.stroke();
  }
  walnut=new T.CanvasTexture(wood);
  function block(x,y,z,w,h,d,col,map){
   const m=mesh(trim,cube,0,x,y,z,new T.MeshStandardMaterial({color:col,map:map||null,roughness:.78}));
   m.scale.set(w,h,d);return m;
  }
  for(let j=-5;j<=5;j++)block(j*.59,.1,-2,.582,6,.16,j%2?0x945b46:0x7d493d,walnut);
  // A framed pressed sprig and a little shelf of worn clothbound books.
  block(-.72,.86,-1.858,.69,.95,.1,0x542734);
  block(-.72,.86,-1.794,.604,.864,.047,0xd4994d);
  block(-.72,.86,-1.76,.547,.809,.032,0xbc9463,nap);
  curve(trim,[[-.84,.55,-1.727],[-.72,.83,-1.727],[-.651,1.07,-1.727]],.011,0x574535);
  for(let j=0;j<5;j++)bud(-.83+.036*j+.049*(j%2?1:-1),.674+j*.071,-1.714,.032,.084,.011,j%2?-.89:1.02,0x57623b);
  bloom(-.643,1.064,-1.71,.102,.21);
  block(-1.51,-.579,-1.54,2.54,.096,.789,0xce844c,walnut);
  block(-1.51,-.616,-1.15,2.55,.032,.041,0xb9763d);
  for(let j=0;j<5;j++){
   const x=-2.065+j*.187,h=.511+.164*sin(j*3.6);
   block(x,h*.5-.53,-1.47,.179,h,.497,[0x792936,0x134555,0xa35728,0x59405a,0x7a3031][j],nap);
   for(const y of [-.456,h-.606])block(x,y,-1.215,.175,.02,.035,0xf8b661);
   starlet(trim,x,h*.5-.53,-1.21,.047);
  }
  function turned(parent,path,col){
   const lathe=new T.LatheGeometry(path.map(([w,y])=>new T.Vector2(w,y)),24);
   return mesh(parent,lathe,0,0,0,0,new T.MeshStandardMaterial({color:col,roughness:.41,side:T.DoubleSide}));
  }
  const jug=group(trim,-.893,-.534,-1.5);
  turned(jug,[[.133,0],[.177,.034],[.221,.232],[.107,.341],[.112,.394],[.143,.414]],0x548c86);
  for(const y of [.047,.4])oval(jug,0,y,0,y<.1?.183:.139,.022,y<.1?.183:.139,brass);
  starlet(jug,0,.211,.224,.078,0xffd688);
  for(let j=0;j<7;j++){
   const x=-.913+.254*sin(2.45*j),y=.214+.351*grain(),z=-1.28+.212*grain();
   curve(trim,[[-.884,-.127,-1.5],[(x-.93)/2,.122,z-.1],[x,y,z]],.009,0x7f8b42);
   bud(x-.044,y-.145,z,.044,.11,.033,.936,0x799045);
   bloom(x,y,z,.058+.039*grain(),j);
  }
  // A scalloped silk shade with soft light caught between its ribs.
  const shade=group(trim,-1.354,.688,-.825);
  turned(shade,[[.27,-1.925],[.264,-1.873],[.187,-1.84],[.131,-1.797],[.044,-1.654],
   [.035,-.771],[.092,-.703],[.056,-.655],[.042,-.45],[.132,-.345],[.041,-.26],[.034,.349]],0xbc7334);
  for(const y of [-1.829,-.678,-.473,-.384,.27])oval(shade,0,y,0,.101,.018,.101,brass);
  oval(shade,0,.292,0,.071,.091,.07,0xe3a44e,true);
  const silk=new T.CylinderGeometry(.211,.435,.568,100,16,true),points=silk.attributes.position;
  const tints=[],gold=new T.Color(0xce6325),core=new T.Color(0xfff3af);
  for(let i=0;i<points.count;i++){
   const x=points.getX(i),y=points.getY(i),z=points.getZ(i),a=atan2(x,z),t=.5-y/.568;
   const panel=.5-.5*cos(10*a),fold=1+.063*panel-.058*sin(PI*t*1.6);
   points.setXYZ(i,x*fold,y-.075*panel*t**3,z*fold);
   const color=gold.clone().lerp(core,(.33+.62*sin(.84*PI*t))*(.52+.48*panel**.39)*(t>.97?.62:1));
   tints.push(color.r,color.g,color.b);
  }
  silk.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  mesh(shade,silk,0,0,0,0,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,map:nap}));
  for(let j=0;j<10;j++){
   const a=j*TAU/10;
   curve(shade,[[.21*sin(a),.286,.21*cos(a)],[.314*sin(a),0,.314*cos(a)],[.468*sin(a),-.296,.468*cos(a)]],.006,0xb45b2a);
   for(let k=0;k<5;k++){
    const v=a+k*TAU/50;
    bud(-1.354+.461*sin(v),.354+.041*cos(10*v),-.825+.461*cos(v),.021,.038,.021,0,0xffd37c);
   }
  }
  const haze=document.createElement('canvas'),ctx=haze.getContext('2d');
  haze.width=haze.height=128;
  const radial=ctx.createRadialGradient(64,64,0,64,64,64);
  radial.addColorStop(0,'#ffde84a6');radial.addColorStop(.48,'#ff9a3e42');radial.addColorStop(1,'#ff6c2000');
  ctx.fillStyle=radial;ctx.fillRect(0,0,128,128);
  lampGlow=new T.CanvasTexture(haze);
  const halo=mesh(shade,new T.PlaneGeometry(1.74,1.74),0,0,-.049,.48,
   new T.MeshBasicMaterial({map:lampGlow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  // Three little acorns sway independently above the lamp.
  const mobile=group(trim,-.76,1.746,-.69);
  curve(mobile,[[0,.38,0],[0,.68,0],[0,1.62,0]],.009,0xdd9a54);
  mesh(mobile,new T.TorusGeometry(.355,.013,6,36),brass,0,0,0).rotation.x=PI/2;
  const acorns=[];
  for(let j=0;j<3;j++){
   const a=j*TAU/3+.42,x=.355*sin(a),z=.355*cos(a),length=.22+j*.084;
   curve(mobile,[[x,0,z],[x*.51,.216,z*.51],[0,.38,0]],.006,brass);
   const nut=group(mobile,x,0,z);acorns.push(nut);
   curve(nut,[[0,0,0],[0,-length/2,0],[0,-length,0]],.006,0xffd072);
   oval(nut,0,-length-.095,0,.083,.138,.083,0xe99a36,true);
   oval(nut,0,-length-.012,0,.1,.071,.1,0x8b4020,true);
   oval(nut,0,-length-.039,0,.101,.014,.101,brass);
   starlet(nut,0,-length-.113,.087,.038,0xffeda8);
  }
  // Figs, ivory flowers and paired leaves follow the round reveal.
  for(const d of [-1,1]){
   const vine=[];
   for(let j=0;j<18;j++){
    const a=-1.18+.145*j;
    vine.push([d*1.78*cos(a),.204-1.78*sin(a),1.643]);
   }
   curve(trim,vine,.023,0x705434);
  }
  for(const d of [-1,1])for(let j=0;j<18;j++){
   const a=-1.18+.145*j,r=1.786+.083*sin(j*1.9+d);
   const x=d*r*cos(a),y=.204-r*sin(a);
   bud(x,y,1.654,.079,.193,.051,d*(.72*(j%2?1:-1)-a),j%3?0x768447:0x416948);
   if(j%4===1)bloom(x*.973,y,1.727,.102+.041*grain(),j);
   else if(j===3||j===12)bud(x,y-.124,1.724,.098,.149,.071,-.24*d,0x874767);
  }
  // Scallops along the front of the linen cloth.
  for(let j=0;j<=16;j++){
   const a=.13+(PI-.26)*j/16;
   bud(.188+1.16*cos(a),-1.237,.353+.849*sin(a),.148,.019,.097,0,0xc3946c);
  }
  finish();
  return t=>{
   halo.material.opacity=.91+.039*sin(t*3.1);
   mobile.rotation.y=.26*sin(.69*t);mobile.rotation.x=.16;
   acorns.forEach((n,i)=>n.rotation.z=.106*sin(t*2.15+i));
  };
 }

 function makeCradle(){
  const look=(...args)=>aimCamera(roomLens,...args);
  room.background=new T.Color(0x42212d);
  // Pool the practical light around the shelf. The soft key from the
  // same side carries shadows across the quilt, faces and sill.
  const lamp=new T.PointLight(0xffad55,.95,3.34);
  lamp.position.set(-1.39,.664,-.48);room.add(lamp);
  const moon=new T.DirectionalLight(0xffb460,.453);
  moon.position.set(-1.4,1.7,-1.57);room.add(moon);
  room.add(new T.HemisphereLight(0xe2dbff,0xff9278,.455));
  const fill=new T.DirectionalLight(0x92bdff,.644);
  fill.position.set(2.63,1.4,-2.15);room.add(fill);
  const key=new T.DirectionalLight(0xffd5a9,.829);
  key.position.set(-3.05,3.99,3.68);
  key.castShadow=true;room.add(key);
  const shadow=key.shadow;
  Object.assign(shadow.camera,{left:-2.8,right:2.8,bottom:-2.7,top:2.7,near:1,far:11});
  shadow.camera.updateProjectionMatrix();
  shadow.mapSize.set(512,512);shadow.bias=-.0005;shadow.normalBias=.012;shadow.radius=8;
  // Combed fibres, shared by the coats and blanket. No portrait textures.
  const fibre=document.createElement('canvas'),k=fibre.getContext('2d');
  fibre.width=1024;fibre.height=512;
  k.fillStyle='#fffaf4';k.fillRect(0,0,1024,512);
  k.strokeStyle='rgba(83,36,13,.129)';
  for(let j=0;j<48000;j++){
   const x=512+512*sin(129.361*j),y=256+256*cos(77.19*j);
   k.beginPath();k.moveTo(x,y);
   k.lineTo(x+4*sin(j)+11*sin((x-256)*.011),y+5+4*cos(j));k.stroke();
  }
  nap=new T.CanvasTexture(fibre);
  const soft=(p,...args)=>{
   const m=oval(p,...args,true);m.material.map=nap;return m;
  };
  const tuft=(p,x,y,z,w,h,col,tilt)=>{
   const m=soft(p,x,y,z,w,h,w*.81,col);
   m.rotation.z=tilt;return m;
  };
  // A single surface from forehead to snout, with full cheeks below
  // the eyes. The cream bib, blaze and blush follow the moving skin.
  function squirrel(adult){
   const head=group(room),ears=[],eyes=[];
   const chestnut=adult?0xa36140:0xe4a26a;
   const geo=new T.SphereGeometry(1,112,80),pos=geo.attributes.position;
   const coat=new T.Color(chestnut),bib=new T.Color(0xf4d2a2),rose=new T.Color(0xf89579);
   const tint=new T.Color(),colors=[];
   const bell=x=>exp(-x*x);
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),front=ramp(.04,.6,z);
    const cheeks=bell((y+.24)*2.14)*(adult?.064:.091);
    const snout=bell(4.5*x)*bell((y+.31)*4.3);
    pos.setXYZ(i,.71*x*(1+cheeks),y*(adult?.636:.627),
     z*.602+front*((adult?.214:.137)*snout+.041*bell((y+.42)*3.4)));
    const creamEdge=-.136-.108*abs(x)+.12*bell(x*5);
    const down=.022*sin(38*x+17*y)+.014*cos(11*x-62*y);
    const blaze=ramp(.19,.64,y)*ramp(.185,.056,abs(x+down))*(adult?.25:1);
    tint.copy(coat).lerp(bib,max(ramp(creamEdge+.107,creamEdge-.14,y+down),front*blaze));
    tint.lerp(rose,.62*front*bell((abs(x)-.6)*6)*bell((y+.35)*7));
    colors.push(tint.r,tint.g,tint.b);
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
   mesh(head,geo,0,0,0,0,new T.MeshStandardMaterial({vertexColors:true,map:nap,roughness:1}));
   for(const d of [-1,1]){
    const ear=group(head,d*.498,.33,-.027);ears.push(ear);
    soft(ear,0,.1,0,.196,.245,.128,chestnut);
    soft(ear,0,.106,.04,.172,.2,.106,0xffd399);
    soft(ear,0,.114,.068,.143,.169,.094,adult?0xb96852:0xeb927e);
    soft(ear,0,.073,.091,.104,.118,.079,0x9b5450);
    tuft(ear,d*.042,.003,.15,.045,.113,0xffd4a9,d*.65);
    const socket=group(head,d*.323,-.046,.55);
    socket.rotation.y=d*.44;
    const eye=group(socket,0,0,-.018);eye.scale.setScalar(adult?.863:1);
    oval(eye,0,0,0,.124,.146,.069,0x41212a);
    oval(eye,0,-.009,.017,.113,.131,.06,0x915236);
    oval(eye,-.01,.01,.034,.102,.117,.053,0x22141d);
    oval(eye,-.045,.053,.087,.033,.034,.009,0xfffcda);
    oval(eye,.054,-.05,.076,.013,.014,.007,0xffcf86);
    const lid=curve(socket,[[-.111*d,.016,.023],[-.054*d,-.017,.03],[0,-.025,.033],[d*.067,-.011,.018],[.117*d,.015,-.007]],.013,0x391920);
    eyes.push({eye,lid});
    for(let j=0;j<3;j++){
     const y=-.244+.037*j;
     curve(head,[[d*.18,y,.64],[d*.401,y-.013+.018*j,.631],[d*.693,y-.083+.066*j,.57]],.0026,0xffedc2);
    }
   }
   const z=adult?.819:.745;
   const nose=soft(head,0,-.173,z,.061,.04,.032,adult?0x643136:0xcc685b);
   oval(nose,-.28,.35,.85,.19,.128,.09,0xffcba9);
   curve(head,[[0,-.198,z],[0,-.217,z-.004],[0,-.231,z-.01]],.005,0x713637);
   for(const d of [-1,1])
    curve(head,[[0,-.227,z-.011],[d*.048,-.246,z-.022],[d*.091,-.223,z-.047]],.007,0x7c3c37);
   if(!adult)for(let j=0;j<5;j++)
    tuft(head,.056*j-.12,.56,.067,.045,.093+.038*sin(j),j<2?0xffddad:0xe49349,.87-j*.11);
   return {head,ears,blink(open){
    for(const {eye,lid} of eyes){
     eye.visible=open>.06;eye.scale.y=max(.01,open)*(adult?.822:.948);lid.visible=open<=.14;
    }
   }};
  }
  const animateRoom=furnishNursery();
  const baby=squirrel(false),mum=squirrel(true);
  const bundle=group(room);
  bundle.add(baby.head);
  mum.head.scale.setScalar(1.39);
  const shawl=group(room,.73,-.309,-.62);
  soft(shawl,0,0,0,1.29,1.13,.756,0x24465a);
  tuft(shawl,.395,.514,.467,.306,.738,0x284456,-.78);
  // Embroidered acorn clasp and a vine on the swaddle.
  const clasp=group(shawl,.365,.412,.808);
  clasp.rotation.z=-.39;
  soft(clasp,0,0,0,.102,.159,.082,0xe89b35);
  soft(clasp,0,.058,0,.122,.077,.109,0x9d5822);
  oval(clasp,0,.029,0,.12,.016,.109,brass);
  oval(clasp,0,.164,0,.013,.048,.022,brass);
  starlet(clasp,-.02,-.042,.09,.033,0xffdf82);
  // Leaf-shaped gold stitches curve upwards from Mum's acorn clasp.
  const seam=[],embroidery=beadwork(shawl);
  for(let j=0;j<9;j++){
   const v=j/8;
   const x=.41+.36*v,y=.418+.31*v-.03*sin(PI*v),z=.81-.131*v;
   seam.push([x,y,z]);const d=j%2?1:-1;
   embroidery.stitch(x-.018*d,y+.028*d,z,.012,.036,0xd69949,d>0?.12:-1.28);
  }
  embroidery.finish();
  curve(shawl,seam,.006,0xffcf72);
  soft(bundle,.249,-.57,.04,.59,.545,.384,0xffe0b3);
  const quilt=group(bundle,.116,-.766,.234);
  // Gather the upper edge under the elbow. The fabric, rolled hem and
  // piping follow the same dip, with two pinched folds fanning out below.
  function tuck(x,y){
   const depth=clamp((.28-y)*2.5),dx=x+.071+.045*depth;
   const notch=exp(-((dx/(.145+.028*depth))**2));
   const ridge=exp(-(((abs(dx)-.202-.096*depth)/.091)**2));
   return (1-depth)*(.126*notch-.028*ridge);
  }
  const puff=new T.SphereGeometry(1,80,48),puffPos=puff.attributes.position,shades=[];
  for(let j=0;j<puffPos.count;j++){
   const x=puffPos.getX(j)*1.065,y=puffPos.getY(j)*.748-.234,z=puffPos.getZ(j)*.584;
   const fold=tuck(x,y)*ramp(.112,.415,z);
   puffPos.setXYZ(j,x,y-fold,z-.34*fold);
   const ao=(.59+.41*ramp(-.55,.013,y))*(1-2.9*max(0,fold));
   shades.push(ao,ao,ao);
  }
  puff.setAttribute('color',new T.Float32BufferAttribute(shades,3));puff.computeVertexNormals();
  mesh(quilt,puff,0,0,0,0,new T.MeshStandardMaterial({map:nap,color:0x759578,roughness:1,vertexColors:true}));
  const ribbon=beadwork(quilt);
  const edge=x=>.133+.15*cos(x*2.28);
  for(let j=-8;j<=8;j++){
   const x=.094*j;
   ribbon.stitch(x,edge(x)-.375,.61-.28*x*x,.008,.029,0xd6c089,1.56-x*.42);
  }
  const border=[],thread=[];
  for(let j=-24;j<=24;j++){
   const x=.94*j/24,y=edge(x),dip=tuck(x,y)+.023*sin(6*x);
   border.push([x,y-dip,.465-.331*x*x+.14*dip]);
  }
  for(let j=-10;j<=10;j++){
   const x=.094*j;
   thread.push([x,edge(x)-.241+.037*sin(10*x),.62-.302*x*x]);
  }
  function cord(line,r,col){
   const tube=new T.TubeGeometry(new T.CatmullRomCurve3(line.map(p=>new T.Vector3(...p))),64,r,10,false);
   return mesh(quilt,tube,0,0,0,0,new T.MeshStandardMaterial({map:nap,color:col,roughness:1}));
  }
  cord(border,.066,0xb5cf98);
  cord(border.map(([x,y,z])=>[x,y+.014,z+.065]),.009,0xffdf99);
  cord(thread,.009,0xe5b85c);
  for(let j=-4;j<=4;j++){
   const [x,y,z]=thread[10+j*2];
   if(j%2){
    for(let v=0;v<5;v++)ribbon.stitch(x+.043*sin(v*TAU/5),y+.043*cos(v*TAU/5),z,.021,.043,0xfff4d1,-v*TAU/5);
    oval(quilt,x,y,z+.027,.026,.026,.02,0xf9b040);
   }else for(const d of [-1,1])ribbon.stitch(x+d*.032,y+d*.047,z,.023,.061,0x476d51,-.65);
  }
  ribbon.finish();
  soft(room,.667,-1.26,-.459,1.16,.83,.81,0xb8764d);
  tuft(room,.811,-.912,.708,.27,.782,0xb56b47,-1.16);
  for(let j=0;j<3;j++)tuft(room,.18+.023*j,-1.079-.072*j,.749,.068,.16,0xd09467,-1.61+j*.18);
  mesh(room,cube,0,0,-1.362,.159,new T.MeshStandardMaterial({color:0xac8163,map:walnut})).scale.set(7,.239,2.55);
  // A linen cloth with a scalloped edge beneath Mum's arm.
  soft(room,.188,-1.252,.353,1.243,.031,.896,0xb7836a);
  mesh(room,cube,0xaa663c,0,-1.253,1.387).scale.set(7,.033,.161);
  // Both the shoulder and the hand ride Tansy's breath. Position the
  // forearm between the opening in the quilt and the base of the paw.
  const paw=group(bundle),arm=soft(bundle,0,0,0,1,.091,.08,0xe29652);
  arm.geometry=sphere.clone();
  const skin=arm.geometry.attributes.position;
  for(let j=0;j<skin.count;j++){
   const x=skin.getX(j),r=1+.215*x;
   skin.setXYZ(j,x,skin.getY(j)*r-.234*(1-x*x),skin.getZ(j)*r);
  }
  arm.geometry.computeVertexNormals();
  const elbow=new T.Vector3(),wrist=new T.Vector3(),along=new T.Vector3(),left=new T.Vector3(-1,0,0);
  soft(paw,0,0,0,.124,.083,.076,0xf6b67f);
  for(let j=0;j<3;j++){
   const x=-.082-.015*sin(PI*j/2),y=.044*(j-1);
   tuft(paw,x,y,.028,.027,.068,0xffcc98,1.53+.14*(j-1));
  }
  tuft(paw,.012,-.037,.052,.031,.064,0xffbd82,1.05);
  // Exclude the window frame and its garland from the lamplight.
  room.traverse(o=>{
   if(o.isMesh&&!o.isInstancedMesh&&o.material.isMeshStandardMaterial){
    o.receiveShadow=o.castShadow=true;
   }
  });
  // The round window has a shallow wood reveal and a brass lip.
  mesh(room,new T.RingGeometry(1.73,6,80),0x30202d,0,.204,1.512);
  mesh(room,new T.TorusGeometry(1.827,.212,14,80),0,0,.204,1.42,
   new T.MeshStandardMaterial({color:0x853e30,map:nap,roughness:.85}));
  for(const r of [1.672,1.939])mesh(room,new T.TorusGeometry(r,.018,8,80),0xcd844e,0,.204,1.592);
  // A single circular casement swings on the left edge of the reveal.
  const hinge=group(room,-1.64,.204,1.718),pane=group(hinge,1.64);
  mesh(pane,new T.CircleGeometry(1.64,80),0,0,0,0,
   new T.MeshBasicMaterial({transparent:true,opacity:.12,color:0xffde9d,depthWrite:false,side:T.DoubleSide}));
  mesh(pane,new T.TorusGeometry(1.64,.047,8,80),0x774132,0,0,0);
  mesh(pane,cube,brass,0,1.52,0).scale.set(.024,.265,.024);
  starlet(pane,0,1.296,.041,.236,0x502834);
  starlet(pane,0,1.296,.043,.194,brass);
  glints(pane,1.64);
  const dust=Array.from({length:22},(_,j)=>starlet(room,sin(j*47)*1.74,0,.572+.16*cos(j),j%3?.006:.013));
  // Profile of the same glider at a child's eye level. The star sits at
  // the outer crease, directly beneath the fingertips at full extension.
  const wing=group(room);
  const nose=[.45,.018,0],tail=[-.65,-.08,0];
  function paperFace(a,b,c,tint){
   mesh(wing,new T.BufferGeometry().setFromPoints([a,b,c].map(p=>new T.Vector3(...p))),tint,0,0,0);
  }
  for(const d of [-1,1]){
   const tip=[-.611,.058,.484*d],fold=[-.159,.041,.278*d];
   paperFace(nose,fold,tail,0xffdbaf);paperFace(fold,tip,tail,0xffefcc);
   paperFace(nose,tail,[-.625,-.228,.01*d],d>0?0xe4b484:0xbd885e);
  }
  const seal=group(wing,.203,-.042,.171);
  starlet(seal,0,0,0,.112,0xb85826);
  starlet(seal,0,0,.004,.091,0xffcc36);
  const glow=new T.PointLight(0xffc854,0,1.3);room.add(glow);
  const glint=mesh(seal,new T.PlaneGeometry(.58,.58),0,0,0,.012,
   new T.MeshBasicMaterial({map:lampGlow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  const wink=(t,at)=>exp(-(((t-at)/.094)**2));
  return ({page:i,t,progress:u,offset})=>{
   const atHome=i===null||i===6;
   const early=i===1,landing=i===7,listening=i===8,errand=i===9;
   const inhale=early?ramp(3.22,4.32,t)*ramp(4.6,4.37,t):0;
   const sneeze=early?exp(-((t-4.76)**2)/.027):0;
   const touch=landing?ramp(3.83,7.48,t):listening?1-ramp(.54,2.81,t):0;
   const peek=listening?ramp(5.74,7.32,t):errand||i===null?1:0;
   const twitch=listening?[10.29,11.49,12.76].reduce((s,v)=>s+exp(-(((t-v)/.156)**2)),0):0;
   const cuddle=landing?ramp(4,8,t):listening?1-ramp(2.5,6.7,t):0;
   // One continuous clock across the three visits to the open window.
   const roomTime=t+(listening?9.5:errand?23.76:0);
   const breathe=.017*sin(2.18*roomTime);
   bundle.position.set(.022*touch,breathe+.067*inhale-.079*sneeze+.035*peek,0);
   baby.head.position.set(.192+.016*touch,.017+.021*inhale-.014*sneeze+.021*peek,.305);
   baby.head.rotation.set(-.036+.289*sneeze-.113*inhale-.161*peek,-.351-.107*touch-.108*peek+.048*sin(.91*roomTime),.06-.081*touch+.045*sin(roomTime));
   baby.ears.forEach((ear,j)=>ear.rotation.z=(j?1:-1)*(-.43-.28*inhale+.41*sneeze+(j?.47:-.1)*twitch-.044*sin(roomTime*4.7)));
   baby.blink(early?ramp(5.33,6.02,t)*ramp(9.34,8.47,t)*(1-wink(t,7.69)):peek*(1-wink(t%12,9.68)-wink(t%12,3.17)));
   mum.head.position.set(.742,1.244-.033*cuddle+.021*sin(roomTime*1.58),-.323);
   mum.head.rotation.set(.242+.036*cuddle-.197*peek+.03*sin(roomTime*1.63),-.459-.122*peek,.092+.11*cuddle);
   mum.ears.forEach((ear,j)=>ear.rotation.z=j?-.53:.46);
   mum.blink((early?0:1-cuddle)*(1-wink(t%16,3.19)-wink(t%16,8.1)-wink(t%16,13.2)));
   clasp.rotation.z=-.39+.034*sin(roomTime*2);
   quilt.rotation.z=.18-.033*touch;
   const present=landing?ramp(2.18,5.38,t):1;
   const depart=errand?ramp(5.68,11.35,t):0;
   wing.visible=!early&&!atHome;
   wing.position.set(-.836-1.72*(1-present)-2.19*depart,-.345+.034*sin(2*t)*(1-touch)+.737*depart,.759);
   wing.rotation.set(-.713+.105*sin(t*1.54)*(1-touch),-.19*depart,-.098+.56*depart);
   // Set the fingertips on the actual seal. Let the letter float with
   // the baby during contact, including the first beat of the next page.
   wing.position.y+=touch*breathe;
   const aim=seal.getWorldPosition(wrist).sub(bundle.position);
   paw.position.set(-.16,-.472,.836);
   paw.position.lerp(aim.add(along.set(.141,.012,.019)),touch);
   paw.position.y+=.084*sin(PI*touch);
   paw.rotation.z=-.39+.337*touch;
   elbow.set(-.061,.201,.374).applyQuaternion(quilt.quaternion).add(quilt.position);
   wrist.set(.061,0,0).applyQuaternion(paw.quaternion).add(paw.position);
   along.subVectors(wrist,elbow);
   arm.position.lerpVectors(elbow,wrist,.5);
   arm.scale.x=.5*along.length()+.055;
   arm.quaternion.setFromUnitVectors(left,along.normalize());
   const light=landing?ramp(7.24,8.37,t)*ramp(9.39,8.53,t):0;
   glow.intensity=light*.54;
   seal.getWorldPosition(glow.position);
   glow.position.z+=.19;
   seal.scale.setScalar(1+.36*light);glint.material.opacity=.09+.77*light;
   const swing=landing?ramp(1.48,3.46,t):errand?1-ramp(12.23,14.77,t):1;
   hinge.visible=swing<.999;
   hinge.rotation.y=-swing*PI*.52;
   animateRoom(roomTime);
   lamp.intensity=.92+.026*sin(roomTime*4)+.021*sin(roomTime*7);
   dust.forEach((m,j)=>{m.position.y=1.5*sin(j*113+t*.16);m.scale.setScalar(.62+.5*sin(j+t*2.31))});
   if(atHome)return look(offset,.299,5.93,0,.33,.41,41);
   if(early)return look(.25-.616*u,.25-.19*u,4.82-.439*u,.138,.161,.423,37);
   if(landing)return look(-.12-.014*u,.328,5.92-.886*u,-.025,.36-.043*u,.53,42);
   if(listening)return look(-.194+.284*u,.183+.111*u,4.832-.451*u,.051+.12*u,.246+.083*u,.52,38);
   look(-.124+.124*u,.416,5.88+1.1*u,.085-.085*u,.46-.19*u,.26,41);
  };
 }
 // Two narrow reflections follow the glass as the round sash swings.
 function glints(parent,r){
  for(const [a,b] of [[1.96,.58],[2.61,.14],[5.29,.58]]){
   const arc=mesh(parent,new T.RingGeometry(.916*r,.934*r,32,1,a,b),0,0,0,.009,
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xffeec4,opacity:.34}));
   arc.renderOrder=parent.renderOrder+1;
  }
 }
 function nursery(renderer,shot,ratio,output=null){
  roomLens.aspect=ratio;cradle??=makeCradle();cradle(shot);
  const shadows=renderer.shadowMap,{enabled,type}=shadows;
  shadows.enabled=true;shadows.type=T.VSMShadowMap;
  const previous=renderer.getRenderTarget();
  try{renderer.setRenderTarget(output);renderer.render(room,roomLens)}
  finally{shadows.enabled=enabled;shadows.type=type;renderer.setRenderTarget(previous)}
 }
 // Keep the family in the actual window. The exterior supplies the closed
 // sash and star. Draw the little room only when viewed from the front.
 let view,glass,lastView=-Infinity,lastPage;
 function windowView(renderer,scene,sill,eye,dist,approach){
  props.visible=false;
  if(!glass){
   view=new T.WebGLRenderTarget(448,448);
   glass=mesh(scene,new T.CircleGeometry(1.86,72),0,sill.x,sill.y,1.2-sill.s-.215,
    new T.MeshBasicMaterial({map:view.texture,transparent:true,depthWrite:false}));
   glass.rotation.y=PI;
   glints(glass,1.86);
   glass.updateMatrixWorld(true);
  }
  const dx=eye[12]-sill.x,dy=eye[13]-sill.y,dz=eye[14]-glass.position.z;
  glass.visible=dist<60&&dz<0&&dx*eye[8]+dy*eye[9]+dz*eye[10]>-1.86;
  if(!glass.visible)return;
  glass.material.opacity=.953*ramp(60,34,dist);
  for(const arc of glass.children)arc.material.opacity=.34*glass.material.opacity;
  const page=approach?.page??null,now=quiet?0:approach?.t??time;
  if(page===lastPage&&abs(now-lastView)<(dist<21?.05:.25))return;
  nursery(renderer,{page,t:now,offset:clamp(-dx*.072,-.48,.48)},1,view);
  lastView=now;lastPage=page;
 }
 // The miniature is parented to Vellum’s desk, aligned with his hands.
 props.position.set(-1.54,1.47,.363);props.rotation.y=PI/12;
 const bell=group(props,-.343,.555,.363);
 curve(bell,[[0,.47,0],[0,.24,0],[0,0,0]],.003,brass);
 const bellCup=group(bell);
 const profile=[[0,0],[.026,-.016],[.052,-.044],[.061,-.103],[.078,-.126],[.091,-.14],[.091,-.148],[.074,-.148],[.055,-.058],[0,-.021]];
 mesh(bellCup,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32),0xe69231,0,0,0);
 for(const [r,y] of [[.093,-.142],[.067,-.11],[.049,-.038]])
  mesh(bellCup,new T.TorusGeometry(r,.003,6,36),0xffdd86,0,y,0).rotation.x=PI/2;
 oval(bellCup,0,-.151,0,.02,.025,.02,0x883825);
 starlet(bellCup,0,-.078,.064,.024,0xffefb5);
 // Cut a single rectangle into hinged panels once. All the creases meet
 // at the nose. Work out the next crease on the flattened packet, so it
 // also bends the hidden layers of the earlier folds.
 const sheet=group(props,-.067,.037,.516),nose=group(sheet,0,0,-.16);
 const markPivot=group(nose),mark=group(markPivot,-.07,0,.269),leaf=[];
 for(const d of [-1,1]){
  const width=.124,length=.32,bevel=Math.SQRT2-1,keel=.13;
  const axis=k=>new T.Vector3(d*k,0,1).normalize();
  const corner=axis(1),shoulder=axis(bevel),spine=axis(0),wing=axis(keel);
  const first=new T.Quaternion(),second=first.clone(),centre=first.clone(),open=first.clone();
  function divide(points,stage,mask){
   if(stage===3){
    // Each vertex retains its original location on the unfolded sheet.
    const geo=new T.BufferGeometry().setFromPoints(points.map(([x,z])=>new T.Vector3(d*x,0,z)));
    const index=[];
    for(let i=2;i<points.length;i++)index.push(0,i-1,i);
    geo.setIndex(index);
    const panel=mesh(nose,geo,cream,0,0,0);
    const normal=new T.Vector3(),ivory=new T.Color(0xffefcc),shade=new T.Color(0xaf5650);
    leaf.push(()=>{
     const q=panel.quaternion.copy(centre);
     if(mask&4)q.multiply(open);
     if(mask&2)q.multiply(second);
     if(mask&1)q.multiply(first);
     if(d<0&&mask===4)markPivot.quaternion.copy(q);
     normal.set(0,1,0).applyQuaternion(q);
     const light=abs(.81*normal.y-.53*normal.x+.24*normal.z);
     const back=ramp(.24,-.93,normal.y);
     panel.material.color.copy(shade).lerp(ivory,.19+.8*light-(.247+d*.058)*back);
    });
    return;
   }
   function distance([x,z]){
    if(mask&1)[x,z]=[z,x];
    if(mask&2)[x,z]=[(z-x)*Math.SQRT1_2,(z+x)*Math.SQRT1_2];
    return x-z*(stage===0?1:stage===1?bevel:keel);
   }
   const sides=[[],[]];
   for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],u=distance(a),v=distance(b);
    if(u<=1e-8)sides[0].push(a);
    if(u>=-1e-8)sides[1].push(a);
    if(u*v< -1e-14){
     const t=u/(u-v),p=[mix(a[0],b[0],t),mix(a[1],b[1],t)];
     for(const side of sides)side.push(p);
    }
   }
   sides.forEach((side,k)=>{if(side.length>=3)divide(side,stage+1,mask|(k<<stage))});
  }
  leaf.push(t=>{
   const lag=d>0?1.84:0;
   // Leave a hair of clearance between the folded layers. Bring the
   // halves together first, then lay each wing back down over its rail.
   first.setFromAxisAngle(corner,d*(PI-.014)*ramp(2.48+lag,4.02+lag,t));
   second.setFromAxisAngle(shoulder,d*(PI-.038)*ramp(5.78+.19*lag,7.24+.19*lag,t));
   centre.setFromAxisAngle(spine,d*1.422*ramp(7.29,8.39,t));
   open.setFromAxisAngle(wing,-d*1.324*ramp(8.01+.085*lag,9.19+.085*lag,t));
  });
  divide([[0,0],[width,0],[width,length],[0,length]],0,0);
 }
 // The mark rides the rear left wing all the way from the quill to lift-off.
 const star=starlet(mark,0,.001,0,.029,0xe79a2a);star.rotation.x=-PI/2;
 const quill=group(props),feather=group(quill,0,.164,0);
 mesh(quill,new T.CylinderGeometry(.006,.0007,.048,8),brass,0,.024,0);
 mesh(quill,new T.CylinderGeometry(.005,.005,.234,10),ink,0,.159,0);
 for(let i=0;i<19;i++)for(const d of [-1,1]){
  const x=.016*(1-.043*i);
  oval(feather,d*x,i*.008,0,x*.89,.034,.003,i%3===0?0x6da5ac:0x287078).rotation.z=-d*.56;
 }
 const sparks=Array.from({length:30},(_,i)=>starlet(props,0,0,0,.003+i%4*.0013,i%2?brass:0xfff3b7));
 function frame(shot,camera,plane){
  const {page:i,progress:u,t}=shot;
  if(glass)glass.visible=false;
  lens.aspect=camera.aspect;lens.near=i===0||i===6?.68:.065;
  plane.visible=i===6;
  props.visible=i>=2&&i<=5;
  if(i===6){
   const pos=plane.position,toward=ramp(.44,.9,u);
   plane.scale.setScalar(.48-.14*toward);
   plane.updateMatrixWorld(true);
   return look(pos.x+1.43*sin(u*TAU)*(1-toward),pos.y+2.17-1.35*toward,pos.z-4.8+1.35*toward,
    pos.x,pos.y+.27,pos.z+1.5,53-9*toward);
  }
  if(i===0){
   const [x,s]=wonderSurvey[0][0];
   return look(x-57+36*u,63-19*u,-s+129-32*u,x+9-8*u,41,-s+11,55);
  }
  const unit=sky.writingDesk;
  if(!unit)return camera;
  if(props.parent!==unit)unit.add(props);
  bell.visible=i===2;
  bellCup.rotation.z=.46*sin(11*t)*exp(-t*1.06);
  const awake=i===4?t:0,fold=i===5?t:0;
  const drawn=i===5?1:ramp(2.29,4.25,awake);
  const tickle=ramp(5.48,5.89,awake)*ramp(6.94,6.05,awake);
  const rise=ramp(.3,2.9,fold),lift=ramp(8.34,10.2,fold);
  sheet.visible=i>=4||i===3&&t>=7.7;
  sheet.position.set(-.067+.5*(i===3?ramp(9.8,7.7,t):0),.045+.102*rise+.014*tickle+.155*lift,.516+.043*lift);
  sheet.rotation.set(.044+.099*rise+.033*tickle+.126*lift,-.09+.31*rise+.503*lift,
   tickle*.08*sin(awake*17)+.042*sin(fold*5)+.073*lift);
  for(const turn of leaf)turn(fold);
  star.scale.setScalar(drawn*(1+.25*tickle));
  quill.visible=i===4&&t<6;
  const theta=TAU*drawn;
  quill.position.set(-.147+.016*sin(theta),.044+.004*sin(2*theta)+.54*(ramp(2.3,0,t)+ramp(4.26,5.88,t)),.618+.016*cos(theta));
  quill.rotation.set(-.47,0,-.39+.071*sin(2*theta));
  const spread=i===4?awake-3.24:fold-8.42;
  sparks.forEach((m,j)=>{
   const a=2.4*j,k=spread-.047*j,r=k*(.073+.041*sin(j));
   m.visible=k>0&&k<2.7;
   if(!m.visible)return;
   m.position.set((i===4?-.147:-.067)+r*cos(a),sheet.position.y+k*(.041+.15*(j%7)/6),.607+r*sin(a));
   m.scale.setScalar(1.66*sin(k*PI/2.7));m.rotation.z=k;
  });
  props.updateMatrixWorld(true);
  const desk=(...a)=>look(...a,props);
  if(i===2)return desk(-.35+.61*u,.516+.065*sin(PI*u),1.63-.26*u,-.102+.12*u,.279,.325,43);
  if(i===3)return desk(.51-.624*u,.69-.28*u,1.44-.4*u,.041-.092*u,.346-.293*ramp(.45,1,u),.36+.12*u,44);
  if(i===4)return desk(-.234+.207*u,.697-.19*u,.786+.065*u,-.054-.025*u,.069,.526,40);
  return desk(-.173+.21*u,.724-.058*u,.794+.219*u,-.067+.028*lift,.064+.114*rise+.178*lift,.516+.061*lift,43);
 }
 function dispose(){
  nap?.dispose();walnut?.dispose();lampGlow?.dispose();
  if(glass){
   glass.parent.remove(glass);
   glass.traverse(o=>{o.geometry.dispose();o.material.dispose()});
   view.dispose();
  }
  props.parent?.remove(props);
  for(const obj of [props,room])obj.traverse(o=>{
   if(o.shadow){o.shadow.map?.dispose();o.shadow.mapPass?.dispose()}
   if(!o.isMesh)return;
   if(o.isInstancedMesh)o.dispose();
   o.geometry.dispose();
   if(o.material!==sky.bright)o.material.dispose();
  });
 }
 return {frame,nursery,windowView,dispose};
}
