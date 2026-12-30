// Clouds occupy a real height band. They go below the wings on a climb,
// then momentarily catch the sunlight when the plane drops through them.
function makeAir(T,scene,U,preflight){
 const bank=new T.Group(),r=random(9214);
 const billow=new T.SphereGeometry(1,21,16);
 const veil=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
  vertexShader:`
   varying vec3 normalW;
   varying vec3 pos;
   void main(){
    normalW=normalize(normalMatrix*normal);
    vec4 p=modelMatrix*vec4(position,1.);
    pos=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   varying vec3 normalW;
   varying vec3 pos;
   uniform float night,skies,clock,chill;
   uniform sampler2D grain;
   float vapour(vec2 p){return texture2D(grain,p/256.).g;}
   void main(){
    vec3 N=normalize(normalW);
    float d=length(cameraPosition-pos);
    float alpha=smoothstep(3.,13.,d)*(1.-smoothstep(36.,83.,d))*skies;
    vec2 p=pos.xy+vec2(.534,.319)*pos.z-vec2(.12,.056)*clock;
    float cloud=vapour(p*1.817)*.513+vapour(p*4.19)*.329+vapour(p*10.19)*.158;
    float fringe=N.z*.68+1.83*(cloud-.48);
    float wispy=clamp(vapour(p*.46)+.62*(cloud-.5),0.,1.);
    float light=smoothstep(-.527,.64,N.y+.895*(cloud-.5));
    vec3 silver=mix(vec3(1.,.863,.738),vec3(.953,.986,1.),chill);
    vec3 col=mix(mix(vec3(.664,.388,.619),vec3(.318,.576,.834),chill),silver,light);
    col=mix(col,mix(vec3(.173,.185,.455),vec3(.737,.823,.995),light),night);
    col+=vec3(.236,.154,.091)*(1.-smoothstep(.12,.74,fringe))*light;
    gl_FragColor=vec4(col,alpha*.46*smoothstep(.09,.85,fringe)*wispy);
   }`});
 const cloudBanks=[];
 for(let i=0;i<10;i++){
  const m=new T.Group();
  for(let j=0;j<6;j++){
   const puff=new T.Mesh(billow,veil);
   const crown=sin(PI*j/5);
   puff.position.set(j*1.94-4.85,crown*(.57+r()*1.93),r()*2);
   puff.scale.set(2.14+2.94*r(),.63+crown*(1.43+1.44*r()),2.53);
   m.add(puff);
  }
  cloudBanks.push(m);bank.add(m);
 }
 scene.add(bank);
 preflight.push(cloudBanks[0].children[0]);
 const gulls=seabirds(T,scene,U);
 return (road,country)=>{
  bank.visible=U.skies.value>.016;
  if(bank.visible)cloudBanks.forEach((m,i)=>{
   if(g.bay){
    // Small banks gather in folds between mountains, in world space.
    const p=surveyPosition(g.coast);
    const X=(i%3)*69+23*sin(i*17),S=i*21+23*cos(i*6.71);
    const x=X+210*round((p.x-X)/210),s=S+210*round((p.s-S)/210);
    const base=29+5*sin(i*2.31)+2*cos(i*1.36);
    if(m.userData.x!==x||m.userData.s!==s){
     let peak=groundAt(x,s);
     for(let j=0;j<8;j++)peak=max(peak,groundAt(x+11*sin(j*PI/4),s+11*cos(j*PI/4)));
     m.userData={x,s,clear:peak<base-3};
    }
    m.visible=hypot(x-p.x,s-p.s)<94&&m.userData.clear;
    if(m.visible){
     const q=localPosition({x,s});
     m.position.set(q.x,base,-q.s);
     m.rotation.y=1.5*sin(i*5.3);m.scale.set(1.63,.73,1.44);
    }
    return;
   }
   m.visible=true;m.scale.setScalar(1);
   if(g.coast){
    const s=i*18+180*Math.ceil((road-90-i*18)/180);
    m.position.set(30*sin(i*4.2),19+6*cos(i*2.45),-s);m.rotation.y=1.5*sin(i*5.3);
    return;
   }
   const d=(i*9-road%90+90)%90;
   const pt=station(road+d-8,(i%2?1:-1)*(10.56+2.43*sin(31*i)),country);
   m.position.set(pt.x,5.18+.62*sin(2*i),pt.z);m.rotation.y=-pt.angle;
  });
  gulls(road,country);
 };
}
// Use the projected flight direction as the vanishing point. Let the
// wisps slip past the edges and leave a clear window over the flight path.
function wingWind(a,power){
 const e=g.coast,flow=power*ramp(8,15,e.speed);
 if(!flow||!a.vanish)return;
 const cx=clamp(a.vanish.x,w*.25,w*.75),cy=clamp(a.vanish.y,h*.16,h*.72);
 c.save();
 for(let i=0;i<26;i++){
  const d=i%2?1:-1;
  const t=(i*.61803+e.miles*chartMetres*(.078+.02*sin(i*31)))%1;
  const x=d>0?w:0,y=h*(.5+.67*sin(8.3*i));
  const fraction=.49+.66*t*t;
  const length=(.052+.082*t)*flow;
  const dx=x-cx,dy=y-cy;
  const endX=cx+dx*fraction,endY=cy+dy*fraction;
  const width=clamp(u*.0033,1.22,3.2)*d;
  alpha(flow*sin(PI*t)*(.19+.14*cos(i*12)));
  c.beginPath();
  c.moveTo(endX,endY);
  c.lineTo(endX-dx*length*.42,endY-dy*length*.42+width);
  c.lineTo(endX-dx*length,endY-dy*length);
  fill(i%4?'#e3faff':'#fff3bc');
 }
 c.restore();
}
function slipstream(a){
 const power=g.slip;
 if(!power||quiet||mode!=='fly')return;
 if(g.bay)wingWind(a,power);
 for(const line of a.wingTracks||[]){
  if(!line.visible)continue;
  const {pixels,length}=line;
  for(let k=0;k<12;k++){
   const p=(k*.878+time*1.31)%1,t=p*(length-1),i=Math.floor(t);
   const l=pixels[i],r=pixels[i+1];
   if(!l||!r||!l.f||!r.f)continue;
   const dx=r.x-l.x,dy=r.y-l.y,len=hypot(dx,dy);
   if(len<.01)continue;
   const twirl=sin(14*p+time*4)*p*min(u*.012,len*1.7)/len;
   const x=mix(l.x,r.x,t-i)-dy*twirl,y=mix(l.y,r.y,t-i)+dx*twirl;
   alpha(power*mix(l.f,r.f,t-i)*ramp(1,22,len*length)*.73);
   star(x,y,min(u*.0068,5.7)*(1-.59*p),k%3?'#ffef97':'#bcfffc',time+p);
  }
 }
 alpha(1);
}

// Each sample stays where the wing actually passed. Extrude perpendicular
// to the apparent direction of travel, even through a bank or a steep climb.
function makeWakeLines(T,scene,preflight){
 const count=48;
 let last,then;
 const trails=[0,1].map(()=>{
  const geometry=new T.BufferGeometry(),index=[];
  const attribute=n=>new T.BufferAttribute(new Float32Array(2*count*n),n).setUsage(T.DynamicDrawUsage);
  const pos=attribute(3),across=attribute(3),weight=attribute(1);
  geometry.setAttribute('position',pos);geometry.setAttribute('across',across);geometry.setAttribute('weight',weight);
  for(let i=2;i<2*count;i+=2)index.push(i-2,i-1,i,i-1,i+1,i);
  geometry.setIndex(index);
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{trailTint:{value:new T.Vector3(1,.936,.704)}},
   vertexShader:`
    attribute vec3 across;attribute float weight;
    varying float fade,edge;
    void main(){
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position+across,1.);
     edge=gl_VertexID%2==0?-1.:1.;fade=weight;
    }`,
   fragmentShader:`
    uniform vec3 trailTint;
    varying float fade,edge;
    void main(){
     gl_FragColor=vec4(trailTint,fade*fade*(1.-smoothstep(.25,1.,abs(edge)))*.739);
    }`});
  const ribbon=new T.Mesh(geometry,material);ribbon.frustumCulled=false;
  scene.add(ribbon);
  const history=Array.from({length:count},()=>({p:new T.Vector3(),t:0,s:0}));
  const pixels=Array.from({length:count},()=>({x:0,y:0,f:0}));
  return {ribbon,history,pos,across,weight,n:0,pixels,length:0,visible:false};
 });
 preflight.push(trails[0].ribbon);
 const tangent=new T.Vector3(),eye=new T.Vector3(),toward=new T.Vector3();
 // At the paper plane's scale one Swoop frame can travel all the way
 // through the near plane. Interpolate the actual flight path, so even
 // that single frame gets a smooth curve and a fully transparent tail.
 const steps=16,samples=Array.from({length:steps+1},()=>({p:new T.Vector3(),fade:0}));
 function sampleFlight(path,camera,D,wingClip){
  const {history,n}=path;
  let used=0,distance=0,from=0;
  for(let k=1;k<n&&used<=steps;k++){
   const a=history[k-1],b=history[k];
   distance+=a.p.distanceTo(b.p);
   const to=max(distance/(D*.232),(time-b.t)/.23);
   if(to<=from)continue;
   while(used<=steps&&used/steps<=to){
    const age=used/steps,point=samples[used++];
    const p=point.p.lerpVectors(a.p,b.p,(age-from)/(to-from));
    const depth=-toward.copy(p).applyMatrix4(camera.matrixWorldInverse).z;
    point.fade=(1-age*age)*ramp(.018,.106,(depth-wingClip)/D);
   }
   from=to;
  }
  if(used)samples[used-1].fade=0;
  return used;
 }
 return (glider,camera,road,D,home,wingClip)=>{
  eye.setFromMatrixPosition(camera.matrixWorld);
  const active=!quiet&&glider.fuselage.visible&&home<1&&(!g.bay||g.coast.speed>.1);
  const surge=g.bay?g.slip:0;
  for(const [i,path] of trails.entries()){
   const {ribbon,history,pos,across,weight}=path;
   const tint=ribbon.material.uniforms.trailTint.value;
   if(g.bay&&trailIndex===7){
    const t=.5+.5*sin(3.67*time+.86*i);
    tint.set(1,.26+.57*t,.218+.236*(1-t));
   }else if(g.bay&&trailIndex===opalTrail){
    const phase=time*1.86+i*PI;
    tint.set(.7+.3*cos(phase),.75+.25*cos(phase+2.094),.78+.22*cos(phase-2.094));
   }else tint.fromArray(trailPaint[g.bay?trailIndex:0]);
   path.visible=ribbon.visible=false;
   if(!active||last!==g||time-then>.18||road<history[0].s)path.n=0;
   if(!active)continue;
   if(!path.n||time-history[0].t>(g.bay?0:.008)){
    history.unshift(history.pop());
    path.n=min(count,path.n+1);
   }
   const head=history[0];
   head.p.copy(glider.tips[i]);
   head.p.applyMatrix4(glider.sails[i].matrixWorld);head.s=road;head.t=time;
   // At full speed the paper can travel several camera lengths per frame.
   // Reject warps, not a normal step at low frame rates.
   const jump=g.bay?max(D*1.5,.22+max(28,1.5*g.coast.speed/chartMetres)*(time-then)):4;
   if(path.n>1&&head.p.distanceToSquared(history[1].p)>jump*jump)path.n=1;
   if(path.n<2)continue;
   const points=g.bay?samples:history;
   const n=g.bay?sampleFlight(path,camera,D,wingClip):path.n;
   if(n<2)continue;
   let j=0;
   for(;j<n;j++){
    const {p,t,s,fade}=points[j];
    const age=g.bay?0:max((time-t)/.495,(road-s)/(.648*D));
    const f=(g.bay?fade:clamp(1-age))*(1-home);
    const width=g.bay?wingRadius*(.045+.017*surge)*(.36+.64*f):j===0?.003:.009+.021*f;
    if(g.slip){
     const pt=path.pixels[j];
     toward.copy(p).project(camera);
     pt.x=w*(.5+toward.x*.5);pt.y=h*(.5-toward.y*.5);
     pt.f=abs(toward.z)<=1?f:0;
    }
    tangent.subVectors(points[max(0,j-1)].p,points[min(n-1,j+1)].p);
    tangent.cross(toward.subVectors(eye,p)).normalize().multiplyScalar(width);
    for(let k=0;k<2;k++){
     const idx=2*j+k,d=k*2-1;
     pos.setXYZ(idx,p.x,p.y,p.z);
     across.setXYZ(idx,d*tangent.x,d*tangent.y,d*tangent.z);
     weight.setX(idx,f);
    }
    if(age>=1){j++;break}
   }
   ribbon.geometry.setDrawRange(0,6*(j-1));
   pos.needsUpdate=across.needsUpdate=weight.needsUpdate=true;
   ribbon.visible=true;path.visible=!!g.slip;path.length=j;
  }
  last=g;then=time;
  return trails;
 };
}
