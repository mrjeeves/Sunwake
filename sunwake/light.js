// Make a small pyramid of the actual light in the view. The wider taps
// carry sunlight across the silhouettes without softening the HUD or text.
function finishLight(T,renderer,U,stageScene){
 // The default framebuffer sees only a fullscreen triangle pair. Sample
 // the actual geometry here. Depth must resolve too, for fog and lanterns.
 const small=matchMedia('(pointer:coarse)').matches;
 const gl=renderer.getContext();
 const supported=format=>gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)||[];
 const colour=supported(gl.RGBA8),depth=supported(gl.DEPTH_COMPONENT24);
 const samples=(small?[2,4]:[4,2]).find(n=>colour.includes(n)&&depth.includes(n))||0;
 const view=new T.WebGLMultisampleRenderTarget(1,1,{generateMipmaps:true,
  minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
 // The paper-scale camera looks across hundreds of units of shallow
 // coastline. Use WebGL2's 24-bit depth so sand and sea stay distinct.
 view.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
 const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 // Integrate the air once at reduced resolution after all opaque plants
 // have written depth. No history buffer, so a fast bank leaves no trails.
 const air=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});
 const sunSpots=Array.from({length:5},()=>new T.Vector3());

 const sunPath=new T.Matrix4(),priorPath=new T.Matrix4(),lens=new T.Vector4(),direction=new T.Vector3();
 const scatter=new T.Scene(),sheet=new T.PlaneGeometry(2,2);
 const fog=new T.ShaderMaterial({
  depthWrite:false,depthTest:false,
  uniforms:{openings:{value:sunSpots},clearing:U.clearing,clock:U.clock,radiance:{value:view.texture},depthPage:{value:view.depthTexture},shadowMap0:U.shadowMap0,clipRange:U.clipRange,
   shadowMap1:U.shadowMap1,shadowMix:U.shadowMix,priorPath:{value:priorPath},
   sunPath:{value:sunPath},lens:{value:lens},sunEye:{value:direction},understory:U.understory},
  vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 st;
   uniform mat4 sunPath,priorPath;
   uniform sampler2D shadowMap1;
   uniform float shadowMix;
   uniform vec3 sunEye;
   uniform vec4 lens;
   uniform vec2 clipRange;
   uniform float understory,clearing,clock;
   uniform vec3 openings[5];
   // The marked woods have a handful of openings in the overhead foliage.
   // Intersect a view ray with the column of air above each sunlit patch.
   // Its length is bounded by opaque depth, including other branches.
   float skylights(vec3 ray,float farLimit){
    vec3 lateral=ray-sunEye*dot(ray,sunEye);
    float side=max(.002,dot(lateral,lateral)),gain=inversesqrt(side);
    vec3 across=normalize(cross(sunEye,vec3(.0,1.,.0)));
    float signal=0.;
    for(int i=0;i<5;i++){
     vec3 p=openings[i];
     float t=dot(p,lateral)/side;
     if(t<.05||t>farLimit+3.)continue;
     vec3 hit=ray*t-p;
     float h=dot(hit,sunEye);
     if(h< -1.6||h>23.)continue;
     float w=(1.28-.033*h)*(.9+.237*cos(float(i)*2.4));
     float r=length(hit-sunEye*h)/w;
     if(r>3.15)continue;
     float stripe=dot(hit,across)+.048*sin(clock*.59+float(i));
     float air=.4*exp(-r*r*1.84)+.243*exp(-r*r*.356);
     air*=.68+.22*cos(8.8*stripe)+.1*cos(16.21*stripe+.64);
     float height=smoothstep(-1.3,1.1,h)*(1.-smoothstep(10.,22.,h));
     float edge=smoothstep(-1.5,.79,farLimit-t)*smoothstep(.4,2.1,t);
     signal+=air*height*edge*exp(-.027*t);
    }
    return signal*min(1.16,.75*gain);
   }
   uniform sampler2D radiance,shadowMap0,depthPage;
   void main(){
    float z=texture2D(depthPage,st).r;
    float range=clipRange.x/(1.-z*(1.-clipRange.x/clipRange.y));
    vec3 ray=vec3(st*lens.xy+lens.zw,-1.);
    float L=length(ray);
    ray/=L;
    float end=min(48.,range*L);
    float mu=max(0.,dot(ray,sunEye));
    vec3 first=sunPath[3].xyz*.5+.5,stepS=(mat3(sunPath)*ray)*.5;
    vec3 last=priorPath[3].xyz*.5+.5,stepP=(mat3(priorPath)*ray)*.5;
    float j=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    const int steps=${small?15:23};
    float amount=0.,blocked=0.;
    for(int i=0;i<steps;i++){
     float u=(float(i)+.084+.832*j)/float(steps);
     float d=end*u*(.31+.69*u);
     vec3 p=first+d*stepS;
     float hit=textureLod(shadowMap0,p.xy,0.).r;
     float sh=smoothstep(.00007,.00078,p.z-hit);
     if(shadowMix<1.){
      vec3 old=last+d*stepP;
      sh=mix(smoothstep(.00007,.00078,old.z-textureLod(shadowMap1,old.xy,0.).r),sh,shadowMix);
     }
     float w=end*(.31+1.38*u)/float(steps);
     w*=.094*exp(-.094*d)*smoothstep(.2,2.,d);
     amount+=(1.-sh)*w;
     blocked+=sh*w;
    }
    float phase=.126+.52*pow(mu,3.)+.354*pow(mu,16.);
    float brightness=phase*amount*(.224+1.49*understory);
    // Forward scattering is strongest at gaps where the visible sky
    // breaks through. Follow the projected sun from this exact camera.
    // Bright paint and the near plane cannot seed rays on their own.
    float glints=0.;
    if(understory>.02&&sunEye.z<-.21&&mu>.18){
     vec2 sun=(-sunEye.xy/sunEye.z-lens.zw)/lens.xy;
     vec2 spoke=sun-st;
     float visibility=0.;
     const int taps=${small?10:16};
     for(int i=0;i<taps;i++){
      float k=(float(i)+.28+.44*j)/float(taps);
      vec2 probe=st+spoke*(.17+.812*k);
      vec3 c=textureLod(radiance,clamp(probe,vec2(.002),vec2(.998)),1.49).rgb;
      float gap=smoothstep(.637,.956,dot(c,vec3(.38,.55,.07)));
      vec2 edge=abs(probe-.5);
      gap*=1.-smoothstep(.473,.5,max(edge.x,edge.y));
      visibility+=gap*(.42+.58*k);
     }
     glints=visibility/float(taps)*understory*smoothstep(.19,.91,mu)*smoothstep(1.6,10.,range);
    }
    if(clearing>.0)glints+=clearing*skylights(ray,end)*.77;
    gl_FragColor=vec4(brightness,blocked,glints,log2(1.+range)*.104);
   }`
 });
 scatter.add(new T.Mesh(sheet,fog));
 const shader=new T.ShaderMaterial({
  depthWrite:false,depthTest:false,uniforms:{air:{value:air.texture},understory:U.understory,storm:U.storm,altitude:{value:0},clipRange:U.clipRange,depthPage:{value:view.depthTexture},film:{value:view.texture},focusTea:U.focusTea,night:U.night,chill:U.chill},
  vertexShader:`
   varying vec2 st;
   void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
  `,fragmentShader:`
   uniform sampler2D film,depthPage;
   uniform vec4 lampAxis,lens;
   uniform vec3 pilotView;
   uniform vec4 shelf;
   uniform float night,chill,understory,storm,altitude,focusTea;
   uniform sampler2D air;
   uniform vec2 clipRange;
   varying vec2 st;
   // Reconstruct light only from taps at compatible depths. In particular
   // the plane and nearby twigs must not inherit light from open sky.
   vec3 veil(float z){
    vec2 size=vec2(textureSize(air,0)),p=st*size-.5;
    float key=log2(1.+clipRange.x/(1.-z*(1.-clipRange.x/clipRange.y)))*.104;
    vec2 uv=(floor(p)+.5)/size,f=fract(p);
    vec4 a=texture2D(air,uv),b=texture2D(air,uv+vec2(1.,0.)/size);
    vec4 c=texture2D(air,uv+vec2(0.,1.)/size),d=texture2D(air,uv+1./size);
    vec4 delta=vec4(a.w,b.w,c.w,d.w)-key;
    vec4 w=vec4(1.-f.x,f.x,1.-f.x,f.x)*vec4(1.-f.y,1.-f.y,f.y,f.y)/(1.+delta*delta*1550.);
    vec3 local=(w.x*a.rgb+w.y*b.rgb+w.z*c.rgb+w.w*d.rgb)/max(.19,dot(w,vec4(1.)));
    vec4 diffuse=textureLod(air,st,1.37);
    return mix(local,diffuse.rgb,.76*(1.-smoothstep(.022,.105,abs(diffuse.a-key))));
   }
   float value(vec3 x){return dot(x,vec3(.245,.66,.095));}
   vec3 soft(vec3 x){return x*smoothstep(.54,.91,value(x));}
   // Symmetric pairs cancel on smooth slopes. Only small, nearby
   // changes in depth leave a soft shadow where two surfaces meet.
   float corner(vec2 offset,float z,float inv){
    vec2 dz=(vec2(texture2D(depthPage,st+offset).r,texture2D(depthPage,st-offset).r)-z)*inv;
    float bend=max(0.,-dz.x-dz.y);
    float span=max(abs(dz.x),abs(dz.y));
    return smoothstep(.002,.055,bend)*(1.-smoothstep(.075,.32,span));
   }
   void main(){
    vec4 filmSample=texture2D(film,st);
    vec3 c=filmSample.rgb;
    vec3 medium=texture2D(film,st,1.47).rgb;
    vec3 wash=texture2D(film,st,3.88).rgb;
    vec3 wide=texture2D(film,st,5.37).rgb;
    // Edge-aware subpixel resolve. Use the local edge tangent so a cable,
    // a wingtip or a branch can stay narrow while the view moves.
    vec2 px=1./vec2(textureSize(film,0));
    vec3 a=texture2D(film,st+px*vec2(-.56,-.56)).rgb;
    vec3 b=texture2D(film,st+px*vec2(.56,-.56)).rgb;
    vec3 d=texture2D(film,st+px*vec2(-.56,.56)).rgb;
    vec3 e=texture2D(film,st+px*vec2(.56,.56)).rgb;
    vec2 grad=vec2(value(b+e-a-d),value(d+e-a-b));
    float slope=length(grad);
    // The two edges of a hairline cancel in the first derivative.
    // Detect the ridge with the same four taps, and smooth along its
    // quieter diagonal when the regular edge direction is ambiguous.
    vec2 bend=abs(.5*vec2(value(a+e),value(b+d))-value(c));
    float hair=smoothstep(.035,.24,max(bend.x,bend.y)-.17*slope);
    float diagonal=bend.y-bend.x;
    vec2 tangent=vec2(-grad.y,grad.x)/(slope+.029);
    vec2 along=.7071*vec2(1.,sign(diagonal));
    if(tangent.x<0.)tangent=-tangent;
    tangent=mix(tangent,along,(1.-smoothstep(.016,.21,slope))*smoothstep(.01,.09,abs(diagonal)));
    tangent*=px*(.61+.38*hair);
    float span=max(hair,smoothstep(.047,.36,slope+abs(value(c-medium))));
    vec3 fringe=(texture2D(film,st+tangent).rgb+texture2D(film,st-tangent).rgb)*.5;
    c=mix(c,.142*(a+b+d+e)+.432*fringe,(.64+.21*hair)*span);
    float z=texture2D(depthPage,st).x;
    vec3 v=veil(z);
    if(shelf.z>0.){
     // Dim the landscape before adding scattered light, leaving bright
     // windows, the sun and the HUD legible under a passing rain bank.
     float clear=smoothstep(.69,.96,value(c));
     float amount=shelf.z*(1.-.76*clear)*(1.-.56*night)*(1.-.32*shelf.w);
     c*=mix(vec3(1.),vec3(.51,.588,.741),amount);
     c+=vec3(.823,.64,.382)*amount*shelf.w*(1.-night)*v.x*.39;
    }
    float day=(1.-night)*(1.-.73*storm)*smoothstep(-.65,.22,altitude);
    vec3 sun=mix(vec3(1.,.679,.346),vec3(1.,.872,.64),chill);
    float beam=(v.x*.693+v.z*1.134)*(1.-.52*smoothstep(.6,.91,value(c)));
    vec3 mist=mix(vec3(.394,.428,.662),vec3(.64,.615,.76),v.x);
    c=mix(c,mist,day*v.y*(.055+.231*understory));
    c+=(1.-c*.864)*sun*day*beam*.91;
    c+=vec3(.13,.052,.013)*day*(v.z+pow(v.x,2.4));
    c+=night*vec3(.067,.117,.238)*v.x;
    if(z<.996){
     float inv=1./(1.-z+clipRange.x/clipRange.y);
     vec2 span=px*clamp(10.5-clipRange.x*inv*.19,3.2,10.5);
     float ao=corner(vec2(span.x,0.),z,inv)+corner(vec2(0.,span.y),z,inv);
     ao+=corner(span*.48,z,inv)+corner(span*vec2(-.48,.48),z,inv);
     c*=1.-vec3(.047,.045,.032)*ao*(.29+.71*filmSample.a)*smoothstep(.004,.015,1.-z);
    }
    if(focusTea>.5){
     float depth=clipRange.x/(1.-z*(1.-clipRange.x/clipRange.y));
     float blur=smoothstep(1.68,3.26,depth/focusTea);
     vec3 softFocus=textureLod(film,st,3.4).rgb;
     c=mix(c,softFocus,.86*blur);
     c*=1.-.32*smoothstep(.19,.71,length(st-.5));
    }
    float l=value(c);
    // A cool penumbra on the shaded side of a high-contrast edge.
    float edge=clamp(value(medium)-l,0.,.29);
    c+=vec3(.012,.011,.028)*edge;
    c=mix(c,medium,.084*span);
    // Night vision adapts slowly through dusk. Keep the paper glider,
    // starlight and bright glass readable. The local lamp pass follows
    // this grade, so lanterns can still put amber back on blue stone.
    float midnight=smoothstep(.55,.96,night);
    float luminous=smoothstep(.49,.91,l);
    c*=mix(vec3(1.),vec3(.515,.608,.746),midnight*(1.-luminous));
    vec3 cool=mix(vec3(.119,.168,.283),vec3(.054,.073,.168),night);
    c=mix(c,cool,.104*(1.-smoothstep(.05,.62,l)));
    // The glider carries a hooded lamp. Reuse the visible surface and
    // its depth, so water, foliage and walls can catch the same beam.
    if(lampAxis.w>0.){
     float depth=clipRange.x/(1.-z*(1.-clipRange.x/clipRange.y));
     vec3 toHit=vec3(st*lens.xy+lens.zw,-1.)*depth-pilotView;
     float reach=dot(toHit,lampAxis.xyz);
     float radial=max(0.,dot(toHit,toHit)-reach*reach);
     float width=.69+.52*max(0.,reach);
     float cone=radial/(width*width);
     float halo=(1.-smoothstep(.04,1.38,cone))*.42+.58*exp2(-6.*cone);
     float power=halo*smoothstep(.36,1.52,reach)*(1.-smoothstep(5.,35.,reach));
     vec3 amber=vec3(1.,.798,.496)*(.43+1.53*filmSample.rgb);
     c+=amber*power*(.34+.84*night)*max(vec3(0.),1.-1.06*c);
    }
    vec3 light=mix(vec3(1.,.819,.614),vec3(.799,.925,1.),max(night,chill*.79));
    c+=light*(soft(wash)*.138+soft(wide)*.103)*(1.-c*.62);
    vec3 curve=c*c*(3.-2.*c);
    c=mix(c,curve,.104);
    c+=vec3(.029,.005,-.016)*smoothstep(.59,.87,l)*(1.-max(night,chill));
    c=mix(vec3(value(c)),c,.968);
    // A soft shoulder rolls white cloud edges into paper and peach.
    vec3 hi=max(vec3(0.),c-.805);
    c=c-hi+hi/(1.+hi*1.53);
    vec2 r=st-.5;
    c*=1.-.18*dot(r,r);
    c+=.004*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);
    gl_FragColor=vec4(c,1.);
   }
  `});
 shader.uniforms.shelf=U.shelf;
 shader.uniforms.lens={value:lens};
 shader.uniforms.pilotView=U.pilotView;
 const lampAxis=new T.Vector4(0,0,0,0),aim=new T.Vector3();
 shader.uniforms.lampAxis={value:lampAxis};
 screen.add(new T.Mesh(sheet,shader));
 const lanterns=lamplight(T,screen,U,view,lens,small,stageScene);
 return {
  prelink(){renderer.compile(scatter,ortho);renderer.compile(screen,ortho)},
  resize(w,h,allowSamples){
   // Some phone drivers only expose 4x. Limit extra colour + depth
   // storage there to ~36 MiB and leave reflections and shadow maps alone.
   const count=allowSamples&&(!small||w*h*samples<=4608000)?samples:0;
   if(view.samples!==count){
    // r128 switches on the type flag, even with samples set to zero.
    // Free both attachments before changing paths. The uniforms still
    // reference the same colour and depth texture objects after resize.
    view.dispose();
    view.isWebGLMultisampleRenderTarget=count>0;
    view.samples=count;
   }
   view.setSize(max(1,w),max(1,h));
   const ratio=min(small?.31:.362,(small?380:564)/max(w,1));
   air.setSize(max(1,round(w*ratio)),max(1,round(h*ratio)));
  },
  prepare(scene,camera,pilot){
   const m=camera.projectionMatrix.elements;
   lens.set(2/m[0],2/m[5],(m[8]-1)/m[0],(m[9]-1)/m[5]);
   lampAxis.w=0;
   if(pilot&&headlightOn){
    const pitch=(pilot.attitude?.pitch||0)-.19,cp=cos(pitch);
    aim.set(sin(pilot.heading)*cp,sin(pitch),-cos(pilot.heading)*cp).transformDirection(camera.matrixWorldInverse);
    lampAxis.set(aim.x,aim.y,aim.z,1);
   }
   lanterns(scene,camera);
  },
  render(scene,camera){
   renderer.setRenderTarget(view);
   coastSamples.value=view.samples||1;
   renderer.render(scene,camera);
   coastSamples.value=1;
   sunPath.multiplyMatrices(U.shadowVP.value,camera.matrixWorld);
   priorPath.multiplyMatrices(U.previousSun.value,camera.matrixWorld);
   direction.copy(U.sunDir.value).transformDirection(camera.matrixWorldInverse);
   shader.uniforms.altitude.value=camera.matrixWorld.elements[13];
   if(U.clearing.value>0)for(let i=0;i<5;i++){
    sunSpots[i].copy(U.openingsWorld.value[i]).applyMatrix4(camera.matrixWorldInverse);
   }
   renderer.setRenderTarget(air);
   renderer.render(scatter,ortho);
   renderer.setRenderTarget(null);
   renderer.render(screen,ortho);
  }
 };
}
