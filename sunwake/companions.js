// The storybook and atlas use baked portraits
// of these same animals. Only build a rig when a companion first arrives.
function troupe(T,scene,sky,camera){
 const front=new T.Vector3(0,0,1),heading=new T.Vector3(),turn=new T.Quaternion();
 const actors=new Map();
 let spare;
 function prime(){
  spare??=skyBird(T,'kiri',0,sky);
  return spare.root;
 }
 function build(id){
  if(id==='seal'||id==='soloist')return pearlCompanion(T,sky,scene,id==='soloist');
  if(id==='cloud')return cloudCompanion(T,sky,scene);
  if(['kiri','owl','puffin','rook'].includes(id)){
   const bird=id==='kiri'&&spare?spare:skyBird(T,id,actors.size*1.817,sky);
   if(bird===spare)spare=null;
   scene.add(bird.root);return bird;
  }
  if(id==='pip'||id==='mother'){
   const {actor:root,swim}=whaleRig(T,sky,id==='mother');scene.add(root);
   return {root,animate:(t,joy,roll)=>swim(t,joy,1.17,.067,.094)};
  }
  return paintedFriend(T,scene,sky,id);
 }
 function put(id,x,y,z,s,yaw,roll,joy,key=id,pitch=0){
  key=id+'/'+key;
  if(!actors.has(key))actors.set(key,build(id));
  const {root,animate}=actors.get(key);
  root.position.set(x,y,z);
  if(camera){
   // Framed portraits for the storybook and the towed seal.
   root.rotation.set(-.06+.072*sin(time*3),yaw,roll);
   heading.subVectors(camera.position,root.position).normalize();
   root.quaternion.premultiply(turn.setFromUnitVectors(front,heading));
  }else root.rotation.set(-pitch,PI-yaw,roll,'YXZ');
  root.visible=true;root.scale.setScalar(s*(1+.054*joy));
  animate(time,joy,roll);
  return root;
 }
 return {put,prime,hide(){for(const o of actors.values())o.root.visible=false}};
}
