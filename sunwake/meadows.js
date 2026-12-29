// A small cast shared by the whole archipelago. Each warren has a home
// in the world. A passing plane startles the rabbits, then they settle.
function meadowLife(T,sky,scene){
 const root=new T.Group(),bunnies=[],warrens=new Map();
 scene.add(root);root.visible=false;
 function rabbit(coat){
  const fur=facets(T),face=facets(T),cream='#fff2cd',ink='#361e3d';
  // Elliptical profiles for the body, feet, ears, muzzle and catchlights.
  function roundPart(b,x,y,z,a,h,r,color,tilt=0,n=10){
   const point=(j,k)=>{
    const u=k*TAU/n,v=j*PI/7-PI/2;
    return [x+a*cos(u)*cos(v)+tilt*sin(v),y+h*sin(v),z+r*sin(u)*cos(v)];
   };
   for(let k=0;k<n;k++)for(let j=0;j<7;j++){
    const f=.84+.18*j/6;
    if(j)b.tri(point(j,k),point(j+1,k),point(j,k+1),color,f);
    if(j<6)b.tri(point(j,k+1),point(j+1,k),point(j+1,k+1),color,f);
   }
  }
  roundPart(fur,0,.51,-.21,.49,.54,.65,coat,0,14);
  roundPart(fur,0,.47,.15,.395,.42,.38,cream);
  roundPart(fur,0,.54,-.839,.251,.253,.235,cream);
  roundPart(face,0,0,0,.55,.489,.44,coat,0,16);
  for(const d of [-1,1]){
   roundPart(fur,.32*d,.315,-.24,.26,.31,.373,coat);
   roundPart(fur,.24*d,.13,.34,.154,.164,.263,cream);
   roundPart(face,.31*d,.645,-.086,.178,.574,.139,coat,.165*d);
   roundPart(face,.31*d,.665,-.001,.102,.408,.075,'#ffaf9d',.114*d);
   roundPart(face,.268*d,.044,.372,.078,.105,.059,ink);
   roundPart(face,.268*d-.013,.087,.42,.028,.034,.021,'#ffffff',0,6);
   roundPart(face,.352*d,-.078,.321,.08,.043,.027,'#ff9c88',0,6);
   roundPart(face,.108*d,-.13,.355,.185,.157,.135,cream);
  }
  roundPart(face,0,-.069,.49,.06,.037,.041,'#773e50',0,7);
  const body=fur.mesh(sky.rock),head=face.mesh(sky.rock);
  body.add(head);head.position.set(0,.914,.331);
  body.castShadow=head.castShadow=true;
  return body;
 }
 const models=['#ffdda3','#fff5e2','#c49d98'].map(rabbit);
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
 const wings=new T.Mesh(geo,sky.bright);wings.frustumCulled=false;root.add(wings);
 function homes(r){
  const list=[];
  const add=(x,s,d,wet=false)=>{
   list.push({x,s,d,wet,k:list.length,phase:list.length*27.81,at:-100,alert:false});
  };
  if(!r.id){
   const [x,s]=wonderSurvey[0][0];
   for(const [d,z] of [[1,102],[-1,85],[1,63],[-1,40],[1,20],[-1,8]]){
    add(x+d*7.49,s-z,d);
   }
   add(x-25,s-91,-1);add(x+26,s-93,1);
  }
  for(const t of r.towns)for(const [d,z] of [[1,43],[-1,11],[1,-31]]){
   const p=townWorld(t,d*(t.ground?2.84:5.13),z);
   add(p.x,p.s,d,!t.ground);
  }
  return list;
 }
 return ()=>{
  if(!(root.visible=!!g.bay))return;
  if(!warrens.has(region.id))warrens.set(region.id,homes(region));
  const e=g.coast,t=quiet?0:time,id=region.id;
  let j=0,u=0;
  for(const p of warrens.get(id)){
   const dx=e.x-p.x,ds=e.s-p.s;
   if(abs(dx)>54||abs(ds)>54)continue;
   const h=p.h??=localGround(id,p.x,p.s);
   const range=hypot(dx,ds,e.y-h),d=p.d;
   if(range>54)continue;
   if(range<8&&!quiet&&!p.alert){p.at=t;p.alert=true}
   if(range>14)p.alert=false;
   const a=t-p.at,shy=ramp(0,1.13,a)*ramp(6,4,a);
   if(!p.wet&&h>.1&&range<35&&j<4){
    const k=id===2||id===9?1:p.k%3;
    const m=bunnies[j]??=models.map(a=>{const q=a.clone();root.add(q);return q});
    m.forEach((b,i)=>b.visible=i===k);j++;
    const body=m[k],head=body.children[0],x=p.x+1.44*d*shy,s=p.s+1.02*shy;
    const hop=abs(sin(shy*TAU))*.53;
    const lift=localGround(id,x,s);
    body.position.set(x,lift-.04+hop,-s);
    body.scale.setScalar(.85+.14*(p.k%3));
    body.rotation.y=-d*.61+shy*2.49*d;
    body.rotation.x=hop*.28;
    head.rotation.set(.15*sin(3.2*t+p.phase)-.17*shy,.37*sin(t+p.phase),.14*cos(1.83*t+p.phase));
    head.position.y=.918+.029*sin(t*3+p.phase);
   }
   if(id===2||id===9)continue;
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
  for(;j<bunnies.length;j++)for(const b of bunnies[j])b.visible=false;
  wings.visible=u>0;
  if(u){geo.setDrawRange(0,u*verts);coords.needsUpdate=true}
 };
}
