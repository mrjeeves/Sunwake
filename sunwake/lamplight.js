// A pair of lamp glazes for each region. Light is attached to a fixture,
// so a train, travelling region, or rotated facade can use the same pass.
const glazes=[
 [0xffa044,0x59dfd4],[0xff6b37,0xffb042],[0xff9137,0x8ce8ff],
 [0xffcc55,0x63f7bd],[0xff7528,0xff4682],[0x52efea,0xcf78ff],
 [0xffb13b,0xff6e24],[0x969dff,0xffb35e],[0x76f0fb,0xffab65],[0xffad57,0xbaacff]
];
function lamplight(T,screen,U,view,lens,small,stageScene){
 // A single instanced draw. Reconstruct the visible surface from the
 // main depth page only under each lamp, including water and the glider.
 const budget=small?576:864,pools=small?90:190,geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 geo.setIndex([0,1,2,0,2,3]);
 const buffer=name=>{
  const attr=new T.InstancedBufferAttribute(new Float32Array(budget*4),4);
  attr.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,attr);return attr;
 };
 const source=buffer('source'),radiance=buffer('radiance');
 const upView=new T.Vector3();
 const bounce=new T.InstancedBufferAttribute(new Float32Array(3*budget),3);
 bounce.setUsage(T.DynamicDrawUsage);geo.setAttribute('bounce',bounce);
 const mat=new T.ShaderMaterial({depthWrite:false,depthTest:false,transparent:true,blending:T.AdditiveBlending,
  uniforms:{clipRange:U.clipRange,lens:{value:lens},depthPage:{value:view.depthTexture},film:{value:view.texture},upView:{value:upView}},
  vertexShader:`
   attribute vec4 source,radiance;
   uniform vec4 lens;
   uniform vec2 clipRange;
   uniform sampler2D depthPage;
   varying vec4 glow,lamp;
   varying vec2 coord;
   attribute vec3 bounce;
   varying float wash,fan,aperture;
   float visibleGlass(vec2 uv){
    float t=texture2D(depthPage,uv).r;
    float limit=clipRange.x/(1.-t*(1.-clipRange.x/clipRange.y));
    return smoothstep(-.164,-.052,(limit+source.z)/source.w);
   }
   void main(){
    lamp=source;glow=radiance;wash=bounce.x;fan=bounce.z;
    // Tight projected sphere bounds. When the camera enters the volume,
    // let the depth test below shade the whole visible part of the pool.
    float d=-lamp.z;
    float radius=lamp.w*(fan!=0. ? .7 : mix(.36,1.,smoothstep(0.,.2,wash)));
    vec2 lo=vec2(0.),hi=vec2(1.);
    if(d>radius){
     float q=d*d-radius*radius;
     vec2 centre=(lamp.xy*d/q-lens.zw)/lens.xy;
     vec2 r=radius*sqrt(q+lamp.xy*lamp.xy)/(q*lens.xy);
     lo=clamp(centre-r,0.,1.);hi=clamp(centre+r,0.,1.);
    }else{
     // Only the part of the sphere in front of the near plane can
     // illuminate a pixel. Limit overdraw as we pass a row of lights.
     float back=max(0.,clipRange.x-d);
     float span=sqrt(max(0.,radius*radius-back*back));
     vec2 a=lamp.xy-span,b=lamp.xy+span;
     float farZ=max(clipRange.x,d+radius);
     lo=clamp((min(a/clipRange.x,a/farZ)-lens.zw)/lens.xy,0.,1.);
     hi=clamp((max(b/clipRange.x,b/farZ)-lens.zw)/lens.xy,0.,1.);
    }
    // Test the glass once per vertex instead of gating every pixel
    // on a single depth sample that can jump from leaf to sky.
    aperture=0.;
    if(fan==0.&&d>.5*clipRange.x){
     vec2 pupil=(lamp.xy/d-lens.zw)/lens.xy;
     float width=min(lamp.w/d,1.85);
     vec2 edge=max(abs(pupil-.5)-.5,vec2(0.))*lens.xy;
     float open=1.-smoothstep(.04,.32,length(edge)/width);
     if(open>0.){
      vec2 r=.042*width/lens.xy;
      vec2 h=vec2(r.x,0.),v=vec2(0.,r.y);
      float glass=.32*visibleGlass(pupil)+.17*(visibleGlass(pupil+h)+visibleGlass(pupil-h)
                                              +visibleGlass(pupil+v)+visibleGlass(pupil-v));
      aperture=glass*open*smoothstep(.5*clipRange.x,clipRange.x,d);
     }
    }
    coord=mix(lo,hi,position.xy*.5+.5);
    gl_Position=vec4(coord*2.-1.,.1,1.);
   }`,fragmentShader:`
   uniform sampler2D depthPage,film;
   uniform vec2 clipRange;
   uniform vec4 lens;
   varying vec4 glow,lamp;
   varying vec2 coord;
   uniform vec3 upView;
   varying float wash,fan,aperture;
   float depth(vec2 uv){
    float t=texture2D(depthPage,uv).r;
    return clipRange.x/(1.-t*(1.-clipRange.x/clipRange.y));
   }
   void main(){
    vec3 ray=vec3(coord*lens.xy+lens.zw,-1.);
    vec3 here=ray*depth(coord);
    vec3 delta=(lamp.xyz-here)/lamp.w;
    float d2=dot(delta,delta);
    float pool=0.;
    if(wash>0.){
     vec3 dx=dFdx(here),dy=dFdy(here);
     vec3 normal=normalize(cross(dx,dy)+vec3(1.e-8));
     if(fan!=0.){
      // Shielded fittings paint a widening fan on the wall. There is
      // no visible bulb in midair and no halo in the water mirror.
      float along=dot(delta,upView)*fan;
      float h=.5-along;
      float radial=max(0.,d2-along*along);
      if(h<=0.||h>=1.||radial>.24)discard;
      // Feather depth discontinuities where thin leaves and roof
      // silhouettes could otherwise catch individual hot pixels.
      float edge=(abs(dx.z)+abs(dy.z))/lamp.w;
      float width=.175+.305*h;
      float incidence=dot(delta-.5*fan*upView,normal)*inversesqrt(.003+radial+h*h);
      float beam=exp2(-1.52*radial/(width*width))*smoothstep(.0,.119,h);
      beam*=(1.-smoothstep(.31,1.,h))*(1.-smoothstep(.13,.24,radial));
      beam*=smoothstep(-.07,.145,incidence)*(.68+.53*max(0.,incidence));
      beam*=1.-smoothstep(.072,.41,edge);
      if(beam<.003)discard;
      vec3 surface=texture2D(film,coord).rgb;
      gl_FragColor=vec4(glow.rgb*glow.w*wash*beam*(.42+1.18*surface)*(1.-.85*surface),1.);
      return;
     }
     float cosI=dot(delta,normal)*inversesqrt(.002+d2);
     float fade=max(0.,1.-d2);
     pool=wash*fade*fade*(.14+1.04*max(0.,cosI))/(1.+2.42*d2);
    }
    // Keep the nearby bulb bright but cap its angular spread. Occlusion
    // of the bulb never switches off the light falling on the street.
    float halo=0.,core=0.;
    if(aperture>0.){
     vec3 L=lamp.xyz-ray*max(0.,dot(ray,lamp.xyz))/dot(ray,ray);
     float width=min(lamp.w,-1.85*lamp.z);
     float r2=dot(L,L)/(width*width);
     float visibility=aperture*smoothstep(-.17,.01,delta.z);
     halo=(.69*exp(-164.*r2)+.14*exp(-30.*r2))*visibility;
     core=exp(-810.*r2)*visibility;
    }
    if(pool+halo+core<.002)discard;
    vec3 albedo=texture2D(film,coord).rgb;
    vec3 spill=glow.rgb*(pool*(.67+.76*albedo)+halo);
    spill+=mix(glow.rgb,vec3(1.,.92,.7),.45)*core*.5;
    gl_FragColor=vec4(spill*glow.w*(1.-.74*albedo),1.);
   }`});
 const light=new T.Mesh(geo,mat);light.frustumCulled=false;light.renderOrder=5;screen.add(light);
 // Render the glass itself into the existing half-size water mirror.
 // Opaque quays and boats depth-test it before waves break up the image.
 // Reuse the same instances, including the carriage and skiff transforms.
 const worldFromEye=new T.Matrix4();
 const reflection=new T.Mesh(geo,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthTest:true,depthWrite:false,
  uniforms:{worldFromEye:{value:worldFromEye}},
  vertexShader:`
   uniform mat4 worldFromEye;
   attribute vec4 source,radiance;
   attribute vec3 bounce;
   varying vec2 uvLamp;
   varying vec4 shine;
   void main(){
    vec4 p=viewMatrix*worldFromEye*vec4(source.xyz,1.);
    uvLamp=position.xy;
    float strength=bounce.y*smoothstep(0.,1.,-p.z)*(1.-smoothstep(54.,108.,-p.z));
    shine=vec4(radiance.rgb,radiance.w*strength);
    p.z+=source.w*.071;
    p.xy+=uvLamp*source.w*vec2(.31,.48);
    gl_Position=strength>0.?projectionMatrix*p:vec4(2.,2.,2.,1.);
   }`,
  fragmentShader:`
   varying vec2 uvLamp;
   varying vec4 shine;
   void main(){
    float d2=dot(uvLamp,uvLamp);
    float disk=.55*exp(-5.*d2)+1.74*exp(-19.*d2);
    gl_FragColor=vec4(shine.rgb*disk*shine.a,1.);
   }`
 }));
 reflection.frustumCulled=false;reflection.layers.set(2);reflection.renderOrder=4;
 stageScene.add(reflection);
 const beams=signalBeams(T,screen,U,view,lens);
 const model=new T.Matrix4(),pool=[],order=[];
 // Signed distance to each side of the off-axis camera. The glider's
 // horizon moves, and a phone held sideways has much wider side planes.
 let left,right,bottom,top,invL,invR,invB,invT,near;
 function collect(obj){
  const list=obj.userData.fires;if(!list)return;
  model.multiplyMatrices(eye,obj.matrixWorld);
  const m=model.elements,scale=model.getMaxScaleOnAxis();
  if(obj.userData.lens!=null)beams.add(m,list,obj.userData.lens);
  for(let i=0;i<list.length;i+=7){
   const X=list[i],Y=list[i+1],Z=list[i+2],radius=list[i+3]*scale;
   const z=m[2]*X+m[6]*Y+m[10]*Z+m[14];
   if(z+near>=radius||z<=-263)continue;
   const kind=list[i+6],fan=kind&2?1:kind&4?-1:0;
   const reach=fan?min(221,67+radius*10):263;
   if(-z>=reach)continue;
   const x=m[0]*X+m[4]*Y+m[8]*Z+m[12],y=m[1]*X+m[5]*Y+m[9]*Z+m[13];
   // Test the entire pool, including its last visible crescent when
   // the bulb is behind the eye. A wall wash fits a smaller sphere.
   const extent=fan?.7*radius:max(radius,-z*angular);
   const edge=max(z+near,(-x-z*left)*invL,(x+z*right)*invR,(-y-z*bottom)*invB,(y+z*top)*invT);
   if(edge>=extent)continue;
   const f=pool[order.length]??(pool[order.length]={});
   f.x=x;f.y=y;f.z=z;f.radius=radius;f.fan=fan;f.reflect=!fan&&obj.layers.test(reflection.layers)?1:0;
   const id=list[i+5]<0?region.id:list[i+5];
   f.hue=(glazes[id]||glazes[0])[kind&1];
   const strength=fan?wallLight:.63+.13*U.storm.value+.52*U.night.value+(id===5?.17:0);
   f.power=list[i+4]*ramp(reach,reach*.60,-z)*strength*(obj.userData.canopyWeight??1);
   if(obj.material.uniforms?.trackPass?.value){
    const centre=U.horizon.value;
    f.power*=ramp(206,134,hypot(X-centre.x,Z-centre.y));
   }
   // Ease a departing pool out of contention instead of evicting an
   // entire rank of other lights the instant it crosses a screen edge.
   f.priority=radius*f.power*(fan?.81:1)*(1-ramp(.48,1,edge/extent))/(2+sqrt(x*x+y*y+z*z));
   order.push(f);
  }
 }
 let eye,wallLight,angular;
 return (scene,camera)=>{
  worldFromEye.copy(camera.matrixWorld);
  beams.begin(camera);
  eye=camera.matrixWorldInverse;upView.setFromMatrixColumn(eye,1);
  near=camera.near;left=lens.z;right=left+lens.x;bottom=lens.w;top=bottom+lens.y;
  invL=1/sqrt(1+left*left);invR=1/sqrt(1+right*right);
  invB=1/sqrt(1+bottom*bottom);invT=1/sqrt(1+top*top);
  angular=.016+.011*U.night.value;
  wallLight=.14+.95*ramp(.29,.96,U.night.value)+.11*U.storm.value;
  order.length=0;scene.traverseVisible(collect);
  beams.finish();
  let cutoff=0;
  if(order.length>pools){
   order.sort((a,b)=>b.priority-a.priority);
   cutoff=order[pools].priority;
   // A wash outside the pool budget has no bulb. Remove those entries
   // before finding the last visible lamp, so distant streets stay lit.
   let keep=pools;
   for(let i=pools;i<order.length;i++)if(!order[i].fan)order[keep++]=order[i];
   order.length=keep;
  }
  const last=order.length>budget?order[budget].priority:0;
  let count=0;
  for(let k=0;k<order.length&&count<budget;k++){
   const f=order[k],c=f.hue;
   // Keep the nearest pools within the old fill budget. Hundreds of
   // smaller lights on distant streets share the same draw and depth page.
   const weight=k>=pools?0:cutoff?ramp(cutoff,cutoff*1.36,f.priority):1;
   if(f.fan&&!weight)continue;
   const i=count++;
   bounce.setXYZ(i,f.fan?weight:weight*ramp(102,61,-f.z),f.reflect,f.fan);
   source.setXYZW(i,f.x,f.y,f.z,f.fan?f.radius:max(f.radius,-f.z*angular));
   const fade=last?ramp(last,last*1.16,f.priority):1;
   radiance.setXYZW(i,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,f.power*fade);
  }
  geo.instanceCount=count;light.visible=reflection.visible=!!count;
  bounce.needsUpdate=true;
  source.needsUpdate=radiance.needsUpdate=true;
 };
}
