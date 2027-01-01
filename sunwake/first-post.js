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
 // A cradle just inside the round window. Light catches the baby's nose
 // before the sneeze. The paws and quilt move together with her breathing.
 let cradle,nap;
 function makeCradle(){
  room.background=new T.Color(0x332139);
  const lamp=new T.PointLight(0xffcf96,.95,9);
  lamp.position.set(-1.5,1.4,1.55);room.add(lamp);
  const moon=new T.DirectionalLight(0xb6dfff,.64);moon.position.set(2,2,-1);room.add(moon);
  room.add(new T.HemisphereLight(0xffebdb,0xf08a65,.47));
  // Fine directional fibres catch the light on the quilt and Tansy's fur.
  // The nursery shares one small, locally woven swatch.
  const fibre=document.createElement('canvas'),k=fibre.getContext('2d');
  fibre.width=512;fibre.height=256;
  k.fillStyle='#fffaf4';k.fillRect(0,0,512,256);
  k.strokeStyle='rgba(95,43,24,.13)';
  for(let j=0;j<15000;j++){
   const x=256+256*sin(j*467.51),y=128+128*sin(j*38.1);
   k.beginPath();k.moveTo(x,y);k.lineTo(x+2.3*sin(j),y+5+3*cos(j));k.stroke();
  }
  nap=new T.CanvasTexture(fibre);
  const soft=(p,...args)=>{
   const m=oval(p,...args,true);m.material.map=nap;return m;
  };
  const nest=group(room);nest.rotation.z=-.155;
  soft(nest,0,-.15,-.38,1.34,1.23,.45,0xffe4b8);
  soft(nest,0,-.15,-.54,1.45,1.34,.47,0xb36d45);
  for(let j=0;j<32;j++){
   const a=j*TAU/32;
   soft(nest,1.29*cos(a),-.145+1.18*sin(a),-.356,.15,.15,.097,0xffdda6);
  }
  soft(nest,0,-.638,.325,.536,.486,.326,0xffd7a0);
  const baby=group(nest,0,.116,0);
  soft(baby,0,0,.26,.728,.612,.504,0xc87641);
  soft(baby,0,-.128,.335,.68,.48,.489,0xffd7a0);
  for(const d of [-1,1])
   soft(baby,d*.277,-.076,.578,.279,.294,.192,0xffd7a0).rotation.z=-d*.34;
  const ears=[];
  for(const d of [-1,1]){
   const ear=group(baby,d*.497,.382,.166);ears.push(ear);
   soft(ear,0,.1,.014,.226,.284,.14,0xcf713b);
   soft(ear,0,.112,.071,.166,.209,.107,0xffac88);
   soft(baby,d*.405,-.178,.695,.118,.059,.034,0xffab82);
   soft(baby,d*.117,-.203,.739,.2,.15,.108,0xffedce);
   const lid=[];
   for(let j=0;j<=6;j++){
    const x=.155+.042*j,y=.028-.046*sin(j*PI/6);
    lid.push([d*x,y,.347+.489*sqrt(1-(x/.68)**2-((y+.128)/.48)**2)]);
   }
   curve(baby,lid,.014,ink);
   curve(baby,[lid[5],lid[6],[d*.439,.063,.677]],.008,ink);
   for(let j=0;j<3;j++)curve(baby,[[d*.25,-.232+j*.038,.795],[d*.49,-.25+j*.06,.748],[d*.74,-.289+j*.093,.645]],.0031,0xffe6b5);
  }
  const nose=soft(baby,0,-.111,.858,.09,.061,.061,0x763337);
  oval(nose,-.25,.32,.96,.24,.135,.09,0xfbba9a);
  curve(baby,[[-.078,-.303,.836],[0,-.321,.834],[.066,-.293,.831]],.009,0x7d493f);
  for(let j=0;j<3;j++)soft(baby,.051*j-.064,.55,.487,.042,.15-.019*j,.05,0xe39454).rotation.z=.71-j*.14;
  const quilt=group(nest,0,-.4,.82);
  soft(quilt,0,-.62,0,1.17,.724,.35,0x347466);
  for(let j=-2;j<=2;j++)soft(quilt,.38*j,-.65,-.07,.348,.71,.38,0x428976);
  const seam=x=>-.016-.088*cos(PI*x);
  for(let j=0;j<3;j++){
   const path=[];
   for(let k=-10;k<=10;k++)path.push([k*.1,seam(k*.1)-.046*j,.29-.204*(k*.1)**2]);
   curve(quilt,path,j===1?.042:.014,j===1?0x326153:0xf9cc76);
  }
  for(let j=-3;j<=3;j++){
   const x=j*.253;
   starlet(quilt,x,seam(x)-.256,.33-.156*x*x,.056,0xffd88a);
  }
  const paw=group(quilt,-.431,.006,.203);
  soft(paw,0,0,0,.162,.108,.091,0xf9af69);
  for(let j=0;j<3;j++)soft(paw,-.068+j*.063,-.061,.049,.041,.083,.059,0xffda99);
  for(let d of [-1,1])for(let j=0;j<6;j++)
   soft(room,d*(1.47+.071*cos(j)),j*.46-1.27,-.8,.13,.28,.13,0x83432c);
  const dust=Array.from({length:21},(_,i)=>starlet(room,sin(i*47)*1.48,0,1.22+.23*cos(i),i%3?.009:.022));
  return (t,u)=>{
   const sneeze=ramp(3.15,4.42,t)-ramp(4.46,4.7,t),bounce=exp(-((t-4.82)**2)/.027);
   baby.rotation.set(-.11*sneeze+.25*bounce,.09*sin(t*.57),.09+.052*sin(t));
   baby.position.y=.116+.012*sin(t*2.25)+.067*sneeze-.1*bounce;
   quilt.position.y=-.425+.018*sin(2.25*t)+.035*bounce;
   nose.scale.y=.061+.012*sin(t*6)*sneeze;
   ears.forEach((ear,j)=>ear.rotation.z=(j?1:-1)*(-.44-.28*sneeze+.38*bounce-.13*sin(t*9)*ramp(7.3,8,t)*ramp(9.6,8.5,t)));
   lamp.intensity=.86+.034*sin(t*4)+.022*sin(t*7);
   dust.forEach((m,i)=>{m.position.y=1.34*sin(i*113+t*.18);m.scale.setScalar(.64+.49*sin(i+t*2.4))});
   look(.68-.97*u,.7-.54*u,4.94-.98*u,0,-.046,.398,43+10*max(0,lens.aspect-1.1));
  };
 }
 function nursery(renderer,shot,ratio){
  lens.aspect=ratio;lens.near=.1;cradle??=makeCradle();cradle(shot.t,shot.progress);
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
