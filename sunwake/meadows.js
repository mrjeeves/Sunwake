// Butterflies rise from the verges as the glider passes. Rabbits are
// townspeople and couriers, drawn by the resident and story systems.
function meadowLife(T,sky,scene){
 const patches=new Map();
 // A single mesh for the butterflies. Paired fore- and hindwings fold
 // about a shared thorax, with a dark scalloped rim and pale eyespots.
 const N=24,geo=new T.BufferGeometry(),pos=[],cols=[],parts=[];
 const rim=[[0,-.31],[.67,-.74],[1,-.68],[.98,-.27],[.64,.003],[.83,.29],[.7,.61],[.36,.76],[.11,.47],[0,.35]];
 for(let k=0;k<N;k++){
  const [ink,hue,mark]=[['#6c304a','#ff9143','#fff4ba'],['#27375b','#5ddde7','#fff7d4'],['#643e72','#f89bc6','#ffffda'],['#995636','#ffdb51','#fffbc7']][k%4];
  for(const d of [-1,1]){
   const wing=(i,t)=>{const [x,z]=rim[i%rim.length];return [d*mix(.29,x,t),z*t]};
   const tri=(a,p,q,color)=>{
    const L=new T.Color(color);
    for(const [x,z] of [a,p,q]){parts.push(x,z);pos.push(0,0,0);cols.push(L.r,L.g,L.b)}
   };
   for(let i=0;i<rim.length;i++){
    tri(wing(i,1),wing(i+1,1),wing(i,.78),ink);
    tri(wing(i,.78),wing(i+1,1),wing(i+1,.78),ink);
    tri(wing(i,.78),wing(i+1,.78),[.05*d,0],i===1||i===5?mark:hue);
   }
  }
 }
 const verts=pos.length/3/N,coords=new T.BufferAttribute(new Float32Array(pos),3).setUsage(T.DynamicDrawUsage);
 for(let i=1;i<pos.length;i+=3)pos[i]=1;
 geo.setAttribute('normal',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('position',coords);geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 const wings=new T.Mesh(geo,sky.bright);wings.frustumCulled=false;wings.visible=false;scene.add(wings);
 function homes(r){
  const list=[];
  const add=(x,s,wet=false)=>{
   list.push({x,s,wet,phase:list.length*27.81,at:-100,alert:false});
  };
  if(!r.id){
   const [x,s]=wonderSurvey[0][0];
   for(const [d,z] of [[1,102],[-1,85],[1,63],[-1,40],[1,20],[-1,8]]){
    add(x+d*7.49,s-z);
   }
   add(x-25,s-91);add(x+26,s-93);
  }
  for(const t of r.towns)for(const [d,z] of [[1,43],[-1,11],[1,-31]]){
   const p=townWorld(t,d*(t.ground?2.84:5.13),z);
   add(p.x,p.s,!t.ground);
  }
  return list;
 }
 return ()=>{
  wings.visible=false;
  if(!g.bay||region.id===2||region.id===9)return;
  const e=g.coast,t=quiet?0:time,id=region.id;
  if(!patches.has(id))patches.set(id,homes(region));
  let u=0;
  for(const p of patches.get(id)){
   if(u===N)break;
   const dx=e.x-p.x,ds=e.s-p.s;
   if(abs(dx)>54||abs(ds)>54)continue;
   const h=p.h??=localGround(id,p.x,p.s);
   const range=hypot(dx,ds,e.y-h);
   if(range>54)continue;
   if(range<8&&!quiet&&!p.alert){p.at=t;p.alert=true}
   if(range>14)p.alert=false;
   const a=t-p.at;
   const burst=ramp(0,.62,a)*ramp(3.77,1.2,a),scale=ramp(54,35,range);
   for(let i=0;i<5&&u<N;i++,u++){
    const phase=p.phase+4.93*i,beat=t*(1.42+.06*i)+phase;
    const x=p.x+(1.95+burst*1.85)*sin(beat)+cos(phase)*2.1;
    const z=-p.s+2.34*cos(beat)+2*sin(phase);
    const y=max(h,p.wet?1.99:0)+1.44+.55*sin(beat*2.13)+i*.29+burst*(1+i*.54);
    const yaw=beat-PI/2,flap=.44+.86*sin(t*21.7+phase),size=scale*(.24+.035*i);
    const X=cos(flap)*size,Y=sin(flap)*size,A=cos(yaw),B=sin(yaw);
    for(let n=u*verts;n<(u+1)*verts;n++){
     const dx=parts[n*2],dz=parts[n*2+1]*size;
     coords.setXYZ(n,x+X*A*dx+B*dz,y+Y*abs(dx),z-X*B*dx+A*dz);
    }
   }
  }
  wings.visible=u>0;
  if(u){geo.setDrawRange(0,u*verts);coords.needsUpdate=true}
 };
}
