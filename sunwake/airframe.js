function makeGlider(T,light){
 const fuselage=new T.Group(),sails=[],tips=[],hinges=[];
 const hull=facets(T),nose=[0,.115,-1.52],keel=[0,-.293,.972];
 const pivot=new T.Vector3(...nose),ridge=[0,.068,.771];
 const red='#f74732',cream='#fffadd',gold='#ffc558';
 for(let d of [-1,1]){
  const b=facets(T),tip=[d*1.081,.093,.606],crease=[.136*d,.013,.818],edge=[d*.409,.031,.785];
  // Cut the stripes into the paper. No overlapping decals on the wing.
  const point=(p,q,t)=>p.map((v,i)=>mix(v,q[i],t)),base=d>0?'#fff0cd':'#ffffef';
  b.tri(nose,edge,crease,d>0?'#ffd2a3':'#ffeac2');
  // Both sides of the fold share a single stationary seam. The moving
  // paper ends there, even when the two wings bend by different amounts.
  hinges.push(new T.Vector3(...crease).sub(pivot).normalize());
  hull.tri(nose,crease,ridge,d>0?'#ab3434':'#ed5636');
  hull.tri(nose,keel,crease,d>0?'#a0383c':'#e05742');
  hull.tri(crease,keel,ridge,d>0?'#8a2230':'#c53a2e');
  b.tri(tip,point(tip,nose,.188*.654),point(tip,edge,.188),red);
  for(let [start,end,color] of [[.188,.248,cream],[.248,.285,red],[.285,.325,base],[.325,.346,gold]])
   b.quad(point(tip,edge,start),point(tip,nose,start*.654),point(tip,nose,end*.654),point(tip,edge,end),color);
  b.quad(point(tip,edge,.346),point(tip,nose,.346*.654),nose,edge,base);
  // A turned-under hem along the trailing edge, visible on a hard bank.
  const down=p=>[p[0],p[1]-.022,p[2]-.006];
  b.quad(crease,edge,down(edge),down(crease),'#cf904e');
  b.quad(edge,tip,down(tip),down(edge),'#eeba73');
  const sail=b.mesh(light.bright);
  const ink=sail.geometry.attributes.color,pos=sail.geometry.attributes.position;
  for(let k=0;k<pos.count;k++){
   const aft=ramp(-1.5,.95,pos.getZ(k)),across=abs(pos.getX(k));
   const crease=aft*ramp(.39,.11,across);
   ink.setXYZ(k,ink.getX(k)*(1-.11*crease),ink.getY(k)*(1-.18*crease-.05*aft),ink.getZ(k)*(1-.16*aft));
  }
  sail.geometry.setAttribute('masonry',new T.Float32BufferAttribute(new Float32Array(pos.count).fill(-1),1));
  sails.push(sail);fuselage.add(sail);
  tips.push(new T.Vector3(...tip));
 }
 const spine=hull.mesh(light.bright);
 const count=spine.geometry.attributes.position.count;
 spine.geometry.setAttribute('masonry',new T.Float32BufferAttribute(
  Float32Array.from({length:count},(_,k)=>k%9<3?-2:0),1));
 fuselage.add(spine);
 // The postmasters gild the tips after the last letter.
 const paper=sails.map(s=>s.geometry);
 const gilded=paper.map(geo=>{
  const out=geo.clone(),colors=out.attributes.color;
  for(let i=0;i<colors.count;i++){
   const r=colors.getX(i),b=colors.getZ(i);
   const tint=new T.Color(b<.25?0xffc544:r<.88?0x204577:b>.91?0xbafffc:0x58cddf);
   colors.setXYZ(i,tint.r,tint.g,tint.b);
  }
  return out;
 });
 function livery(gold){sails.forEach((s,i)=>s.geometry=(gold?gilded:paper)[i])}
 // Each wing rotates around the actual long crease. The nose stays sealed.
 function flex(m,i,lift){
  m.quaternion.setFromAxisAngle(hinges[i],(i?1:-1)*lift);
  m.position.copy(pivot).applyQuaternion(m.quaternion).negate().add(pivot);
 }
 // The ridge itself rises a little from the trailing edge to the nose.
 const creasePitch=atan2(nose[1]-ridge[1],ridge[2]-nose[2]);
 return {fuselage,sails,tips,livery,flex,creasePitch};
}
function gates(T,light){
 const set=[],jewel=facets(T);
 for(let j=0;j<4;j++){
  const p=k=>[.121*sin(k*PI/2),.183*cos(k*PI/2),0];
  jewel.tri([0,0,.132],p(j),p(j+1),j===1?'#ff7b18':'#ffe768');
 }
 const base=new T.TorusGeometry(1,.059,10,72),trim=new T.TorusGeometry(1.082,.009,5,64);
 const edge=new T.TorusGeometry(.917,.006,5,64);
 const crystal=jewel.mesh(light.bright);
 const gold=new T.MeshPhongMaterial({color:0xffad27,emissive:0xac4411,specular:0xfffcac,shininess:24});
 const fine=new T.MeshBasicMaterial({color:0xfff6ab});
 // Keep the road ahead readable, with only the next gate solid. These
 // broken gold arcs use the same geometry and position as the future rim.
 const preview=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{},
  vertexShader:`
   varying float arc;
   void main(){
    arc=uv.x;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying float arc;
   void main(){
    float cut=abs(fract(arc*8.+.5)-.5);
    float glow=1.-smoothstep(.22,.315,cut);
    float fade=1.-smoothstep(35.,79.,1./gl_FragCoord.w);
    gl_FragColor=vec4(1.,.861,.491,.74*glow*fade);
   }`
 });
 for(let j=0;j<12;j++){
  const group=new T.Group(),lit=new T.Group(),hint=new T.Mesh(base,preview);
  group.add(lit,hint);
  lit.add(new T.Mesh(base,gold),new T.Mesh(trim,fine),new T.Mesh(edge,fine));
  for(let i=0;i<4;i++){
   const diamond=crystal.clone(),t=i*PI*.5;
   diamond.position.set(sin(t),cos(t),.03);diamond.rotation.z=-t;lit.add(diamond);
  }
  set.push({group,lit,hint});
 }
 return set;
}

// The gate bursts into individual sparks on contact. Never leave a
// second, intact hoop between the plane and the camera.
function makeRingWake(T,scene){
 const life={value:0};
 const light=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  blending:T.AdditiveBlending,uniforms:{life},
  vertexShader:`
   varying vec2 p;
   void main(){
    p=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform float life;varying vec2 p;
   void main(){
    float t=1.-life;
    float r=length(p);
    float a=atan(p.y,p.x);
    float sector=floor(a*9.549297);
    float seed=fract(sin(sector*52.341)*897.12);
    float phase=fract(a*9.549297)-.5;
    vec2 d=vec2(phase*.11,r-1.-(.21+.51*seed)*t);
    float spark=1.-smoothstep(.002,.023,abs(d.x)*1.83+abs(d.y)*.68);
    float sparks=(1.-smoothstep(.27,.91,t))*spark*(.42+seed);
    vec3 col=mix(vec3(.77,1.,.859),vec3(1.,.823,.378),smoothstep(.0,.32,t));
    gl_FragColor=vec4(col,life*sparks);
   }`});
 const wake=new T.Mesh(new T.RingGeometry(.78,1.81,88),light);
 scene.add(wake);
 return a=>{
  if(g.bay){
   const hit=g.bay.ringHit;
   wake.visible=!!hit&&!quiet&&g.coast.age-hit.at<.55;
   if(!wake.visible)return;
   const p=hit.p;
   wake.position.set(p.x,p.y,-p.s);wake.rotation.y=-p.angle;
   wake.scale.setScalar(1.91);life.value=1-(g.coast.age-hit.at)/.55;
   return;
  }
  wake.visible=mode==='fly'&&!quiet&&g.pass>0&&g.ringHit;
  if(!wake.visible)return;
  const q=gatePlace(a,g.last);
  wake.position.set(q.x,q.y,q.z);wake.rotation.y=-q.angle;
  wake.scale.setScalar(radius);
  const k=gateProjection(a,g.last).k;
  life.value=g.pass*ramp(4.3,2.15,k);
  wake.visible=life.value>0;
 };
}
