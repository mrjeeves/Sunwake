// Small, temporary sets for the two macro shots that cannot be filmed with
// the chase camera. All the other shots use Suncrown and the actual post office.
function storybook(T,sky){
 const lens=new T.PerspectiveCamera(44,1,.009,680),target=new T.Vector3();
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
 function look(x,y,z,X,Y,Z,fov,parent){
  lens.position.set(x,y,z);target.set(X,Y,Z);
  if(parent){lens.position.applyMatrix4(parent.matrixWorld);target.applyMatrix4(parent.matrixWorld)}
  lens.fov=fov;lens.lookAt(target);lens.updateProjectionMatrix();lens.updateMatrixWorld(true);
  return lens;
 }
 // The family and the desk exist only while the book is open.
 let cradle,nap;
 function makeCradle(){
  room.background=new T.Color(0x42212d);
  const lamp=new T.PointLight(0xffcf96,1.08,8);
  lamp.position.set(-1.72,1.22,1.96);room.add(lamp);
  const moon=new T.DirectionalLight(0xffe0b5,1.07);moon.position.set(-1,1,-.84);room.add(moon);
  room.add(new T.HemisphereLight(0xf4edff,0xffc8b2,.859));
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
   const coat=new T.Color(chestnut),bib=new T.Color(0xffdfb8),rose=new T.Color(0xf89579);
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
   const nose=soft(head,0,-.173,z,.061,.04,.032,adult?0x683333:0xda7166);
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
  const baby=squirrel(false),mum=squirrel(true);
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
  soft(room,.249,-.57,.04,.59,.545,.384,0xffe0b3);
  const quilt=group(room,.116,-.766,.234);
  quilt.rotation.z=.18;
  soft(quilt,0,-.234,0,1.065,.748,.584,0x749b75);
  const edge=x=>.133+.15*cos(x*2.28);
  const border=[],thread=[];
  for(let j=-10;j<=10;j++){
   const x=.094*j;
   border.push([x,edge(x),.465-.331*x*x]);
   thread.push([x,edge(x)-.241+.037*sin(10*x),.62-.302*x*x]);
  }
  curve(quilt,border,.068,0xabc18c);
  curve(quilt,border.map(([x,y,z])=>[x,y+.014,z+.065]),.009,0xffdf99);
  curve(quilt,thread,.009,0xe5b85c);
  for(let j=-4;j<=4;j++){
   const [x,y,z]=thread[10+j*2];
   if(j%2){
    for(let v=0;v<5;v++)tuft(quilt,x+.043*sin(v*TAU/5),y+.043*cos(v*TAU/5),z,.021,.043,0xfff4d1,-v*TAU/5);
    oval(quilt,x,y,z+.027,.026,.026,.02,0xf9b040);
   }else for(const d of [-1,1])tuft(quilt,x+d*.032,y+d*.047,z,.023,.061,0x476d51,-.65);
  }
  soft(room,.667,-1.26,-.459,1.16,.83,.81,0xb8764d);
  tuft(room,.811,-.912,.708,.27,.782,0xb56b47,-1.16);
  for(let j=0;j<3;j++)tuft(room,.18+.023*j,-1.079-.072*j,.749,.068,.16,0xd09467,-1.61+j*.18);
  mesh(room,cube,0x723f36,0,-1.362,.159).scale.set(7,.239,2.55);
  mesh(room,cube,0xaa663c,0,-1.253,1.387).scale.set(7,.033,.161);
  const paw=group(room),arm=soft(room,0,0,0,.216,.082,.078,0xe29652);
  soft(paw,0,0,0,.137,.083,.079,0xf3af79);
  for(let j=0;j<3;j++)tuft(paw,-.085-.018*sin(PI*j/2),.039*(j-1),.039,.024,.078,0xffca9d,1.29+.1*j);
  // A shaded reading lamp, walnut panelling and the two hinged casements.
  for(let j=-5;j<=5;j++){
   const board=mesh(room,cube,0,0,0,0,new T.MeshStandardMaterial({color:j%2?0x673127:0x783e30,map:nap}));
   board.position.set(j*.6,.1,-2);board.scale.set(.593,6,.16);
  }
  const shade=group(room,-1.31,.708,-.827);
  mesh(shade,new T.CylinderGeometry(.195,.411,.496,24),0xffce7a,0,0,0);
  for(let j=0;j<14;j++){
   const a=j*TAU/14;
   oval(shade,.379*cos(a),-.232,.379*sin(a),.087,.051,.084,0xffed9d);
   curve(shade,[[.202*cos(a),.248,.202*sin(a)],[.31*cos(a),0,.31*sin(a)],[.41*cos(a),-.216,.41*sin(a)]],.006,0xe79146);
  }
  for(const y of [-.76,-.411,.248])soft(shade,0,y,0,.095,.133,.094,brass);
  mesh(shade,new T.CylinderGeometry(.029,.054,1.84,12),0xb7682c,0,-1.15,0);
  soft(shade,0,-1.903,0,.257,.139,.237,0xb66723);
  const panes=[];
  // The round window has a shallow wood reveal and a brass lip.
  mesh(room,new T.RingGeometry(1.73,6,80),0x30202d,0,.204,1.512);
  mesh(room,new T.TorusGeometry(1.827,.212,14,80),0,0,.204,1.42,
   new T.MeshStandardMaterial({color:0x853e30,map:nap,roughness:.85}));
  for(const r of [1.672,1.939])mesh(room,new T.TorusGeometry(r,.018,8,80),0xcd844e,0,.204,1.592);
  for(const d of [-1,1]){
   for(let j=0;j<9;j++){
    const a=.32+.116*j,r=1.79+.041*cos(j*PI);
    tuft(room,d*r*cos(a),.204-r*sin(a),1.633,.05,.138,j%2?0x869361:0x526447,d*(.6*(j%2?1:-1)-a));
    if(j%3===1)starlet(room,d*1.83*cos(a),.204-1.83*sin(a),1.694,.067,0xffcc80);
   }
  }
  for(const d of [-1,1]){
   const pane=group(room,d*1.64,0,1.433);
   const glass=mesh(pane,cube,0,-d*.82,0,0,new T.MeshBasicMaterial({transparent:true,opacity:.156,color:0xfcd388,depthWrite:false}));
   glass.scale.set(1.64,4,.009);
   mesh(pane,cube,0x552536,-d*.837,0,0).scale.set(.048,4,.07);
   mesh(pane,cube,0x512339,-d*.82,.559,0).scale.set(1.64,.048,.075);
   starlet(pane,-d*.837,.559,.043,.102,brass);
   panes.push(pane);
  }
  const dust=Array.from({length:22},(_,j)=>starlet(room,sin(j*47)*1.74,0,.572+.16*cos(j),j%3?.006:.013));
  // Profile of the same glider at a child's eye level. The star sits at
  // the outer crease, directly beneath the fingertips at full extension.
  const wing=group(room);
  const nose=[.45,.018,0],tail=[-.65,-.08,0];
  function paperFace(a,b,c,tint){
   mesh(wing,new T.BufferGeometry().setFromPoints([a,b,c].map(p=>new T.Vector3(...p))),tint,0,0,0);
  }
  for(const d of [-1,1]){
   const tip=[-.58,.089,.589*d],stripe=[-.591,.077,.534*d];
   paperFace(nose,tip,stripe,0xe15e3d);paperFace(nose,stripe,tail,cream);
   paperFace(nose,tail,[-.625,-.228,.01*d],d>0?0xc58151:0xba4636);
  }
  const seal=group(wing,.203,-.042,.171);
  starlet(seal,0,0,0,.112,0xb85826);
  starlet(seal,0,0,.004,.091,0xffcc36);
  const glow=new T.PointLight(0xffc854,0,1.3);room.add(glow);
  const wink=(t,at)=>exp(-(((t-at)/.094)**2));
  return ({page:i,t,progress:u})=>{
   const early=i===1,landing=i===7,listening=i===8,errand=i===9;
   const inhale=early?ramp(3.22,4.32,t)*ramp(4.6,4.37,t):0;
   const sneeze=early?exp(-((t-4.76)**2)/.027):0;
   const touch=landing?ramp(3.83,7.48,t):listening?1-ramp(.54,2.81,t):0;
   const peek=listening?ramp(5.74,7.32,t):errand?1:0;
   const twitch=listening?[10.29,11.49,12.76].reduce((s,v)=>s+exp(-(((t-v)/.156)**2)),0):0;
   const cuddle=landing?ramp(4,8,t):listening?1-ramp(2.5,6.7,t):0;
   const breathe=.018*sin(2.18*t);
   baby.head.position.set(.192+.055*touch,.017+breathe+.088*inhale-.093*sneeze+.056*peek,.305);
   baby.head.rotation.set(-.036+.289*sneeze-.113*inhale-.161*peek,-.351-.107*touch-.108*peek+.048*sin(.91*t),.06-.081*touch+.045*sin(t));
   baby.ears.forEach((ear,j)=>ear.rotation.z=(j?1:-1)*(-.43-.28*inhale+.41*sneeze+(j?.47:-.1)*twitch-.044*sin(t*4.7)));
   baby.blink(early?ramp(5.33,6.02,t)*ramp(9.34,8.47,t)*(1-wink(t,7.69)):peek*(1-wink(t,9.68)-wink(t,3.17)));
   mum.head.position.set(.742,1.244-.033*cuddle+.021*sin(t*1.58),-.323);
   mum.head.rotation.set(.242+.036*cuddle-.197*peek+.03*sin(t*1.63),-.459-.122*peek,.092+.11*cuddle);
   mum.ears.forEach((ear,j)=>ear.rotation.z=j?-.53:.46);
   mum.blink((early?0:1-cuddle)*(1-wink(t,3.19)-wink(t,8.1)-wink(t,13.2)));
   clasp.rotation.z=-.39+.034*sin(t*2);
   quilt.position.y=-.766+breathe+.05*sneeze;
   const x=-.174-.273*touch,y=-.456+.163*touch+breathe*(1-touch);
   paw.position.set(x,y,.872+.21*touch);paw.rotation.z=-.24+.34*touch;
   arm.position.set((x+.023)*.5,(y-.434)*.5,.786+.21*touch);
   arm.rotation.z=-.286*touch;arm.scale.x=(.05-x)*.586;
   const present=landing?ramp(2.18,5.38,t):1;
   const depart=errand?ramp(5.68,11.35,t):0;
   wing.visible=!early;
   wing.position.set(-.836-1.72*(1-present)-2.19*depart,-.345+.034*sin(2*t)*(1-touch)+.737*depart,.759);
   wing.rotation.set(-.713+.105*sin(t*1.54)*(1-touch),-.19*depart,-.098+.56*depart);
   const light=landing?ramp(7.24,8.37,t)*ramp(9.39,8.53,t):0;
   glow.intensity=light*.27;glow.position.set(-.587,-.281,1.181);
   seal.scale.setScalar(1+.36*light);
   for(const [j,pane] of panes.entries()){
    const swing=landing?ramp(1.48,3.46,t):errand?1-ramp(12.23,14.77,t):1;
    pane.visible=swing<.999;
    pane.rotation.y=(j===0?-1:1)*swing*PI*.52;
   }
   lamp.intensity=.47+.033*sin(t*4)+.027*sin(t*7);
   dust.forEach((m,j)=>{m.position.y=1.5*sin(j*113+t*.16);m.scale.setScalar(.62+.5*sin(j+t*2.31))});
   if(early)return look(.25-.616*u,.25-.19*u,4.82-.439*u,.138,.161,.423,37);
   if(landing)return look(-.12-.014*u,.328,5.92-.886*u,-.025,.36-.043*u,.53,42);
   if(listening)return look(-.194+.284*u,.183+.111*u,4.832-.451*u,.051+.12*u,.246+.083*u,.52,38);
   look(-.124+.124*u,.416,5.88+1.1*u,.085-.085*u,.46-.19*u,.26,41);
  };
 }
 function nursery(renderer,shot,ratio){
  lens.aspect=ratio;lens.near=.1;cradle??=makeCradle();cradle(shot);
  renderer.setRenderTarget(null);renderer.render(room,lens);
 }
 // The miniature is parented to Vellum's desk. Distances here are in the
 // tea service's local units. Use the same axes as the saucer.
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
 const sheet=group(props,-.067,.037,.516),mark=group(sheet,-.07,0,.109);
 // Fold first at the diagonals of the two front corners, then narrow
 // the shoulders about the nose. Every vertex turns about a fixed crease.
 const folds=[];
 for(let d of [-1,1]){
  const nose=[0,0,-.16],tip=[d*.124,0,-.16],side=[d*.124,0,-.036],tail=[d*.124,0,.16];
  const fold=(parent,points,tint,axis)=>{
   const geo=new T.BufferGeometry().setFromPoints(points.map(([x,y,z])=>new T.Vector3(x,y,z+.16)));
   const part=mesh(parent,geo,tint,0,0,parent===sheet?-.16:0);
   const hinge=new T.Vector3(axis[0],0,axis[2]+.16).normalize();
   const flat=new T.Color(tint),turned=new T.Color(0xd49a69);
   return angle=>{
    part.quaternion.setFromAxisAngle(hinge,d*angle);
    part.material.color.copy(flat).lerp(turned,ramp(0,1.53,angle));
   };
  };
  fold(sheet,[nose,tail,[0,0,.16]],cream,tail);
  const edge=group(sheet,0,0,-.16);
  fold(edge,[nose,side,tail],0xf6dfb9,tail);
  const corner=fold(edge,[nose,tip,side],0xfae8c6,side);
  const axis=new T.Vector3(tail[0],0,.32).normalize();
  folds.push((a,b)=>{
   corner(a*3.114);
   edge.quaternion.setFromAxisAngle(axis,d*b*3.104);
  });
 }
 const star=starlet(mark,0,.002,0,.029,0xe79a2a);star.rotation.x=-PI/2;
 const quill=group(props),feather=group(quill,0,.164,0);
 mesh(quill,new T.CylinderGeometry(.006,.0007,.048,8),brass,0,.024,0);
 mesh(quill,new T.CylinderGeometry(.005,.005,.234,10),ink,0,.159,0);
 for(let i=0;i<19;i++)for(const d of [-1,1]){
  const x=.016*(1-.043*i);
  oval(feather,d*x,i*.008,0,x*.89,.034,.003,i%3===0?0x6da5ac:0x287078).rotation.z=-d*.56;
 }
 const sparks=Array.from({length:30},(_,i)=>starlet(props,0,0,0,.003+i%4*.0013,i%2?brass:0xfff3b7));
 const paper=makeGlider(T,sky);
 props.add(paper.fuselage);
 function frame(shot,camera,plane){
  const {page:i,progress:u,t}=shot;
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
  const rise=ramp(.3,2.9,fold),narrow=ramp(6.72,8.18,fold);
  sheet.visible=(i>=4||i===3&&t>=7.7)&&narrow<.99;
  sheet.position.set(-.067+.5*(i===3?ramp(9.8,7.7,t):0),.045+.117*rise+.014*tickle,.516);
  sheet.rotation.set(.044+.099*rise+.033*tickle,-.09+.23*rise,tickle*.08*sin(awake*17)+.047*sin(fold*5));
  for(let j=0;j<2;j++)folds[j](ramp(2.82+j*2.13,4.39+j*2.13,fold),narrow);
  star.scale.setScalar(drawn*(1+.25*tickle));
  quill.visible=i===4&&t<6;
  const theta=TAU*drawn;
  quill.position.set(-.147+.016*sin(theta),.044+.004*sin(2*theta)+.54*(ramp(2.3,0,t)+ramp(4.26,5.88,t)),.618+.016*cos(theta));
  quill.rotation.set(-.47,0,-.39+.071*sin(2*theta));
  const lift=ramp(7.6,9.6,fold);
  paper.fuselage.visible=narrow>=.99;
  paper.fuselage.scale.setScalar(.118+.054*lift);
  paper.fuselage.position.set(-.067,.171+.229*lift,.526+.085*lift);
  paper.fuselage.rotation.set(.119+.135*lift,.14-.8*lift,-.24*lift);
  paper.sails.forEach((m,j)=>paper.flex(m,j,.78*ramp(9,8,fold)+.055*sin(t*5)));
  const spread=i===4?awake-3.24:fold-7.31;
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
  return desk(-.035+.199*u,.644-.173*u,.842+.299*u,-.057,.081+.122*rise+.151*lift,.516,46);
 }
 function dispose(){
  nap?.dispose();
  props.parent?.remove(props);
  for(const obj of [props,room])obj.traverse(o=>{
   if(!o.isMesh)return;
   o.geometry.dispose();
   if(o.material!==sky.bright)o.material.dispose();
  });
 }
 return {frame,nursery,dispose};
}
