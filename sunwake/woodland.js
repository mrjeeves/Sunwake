// At the far side of a valley a whole stand occupies a few dozen pixels.
// Draw the crowns on the coarse terrain grid with the same ink as the last
// individual tree layer. Only update the batch when a tile enters or leaves.
function ridgeForest(T,sky,scene){
 const ridgeEnd={value:0},apron={value:0};
 const material=new T.ShaderMaterial({side:T.DoubleSide,
  uniforms:{...sky.U,sprigs:sky.foliage.uniforms.sprigs,apron,ridgeEnd,edgePass:{value:false}},
  vertexShader:sky.common+`
   attribute vec4 stand,hue;
   uniform float apron,ridgeEnd;
   uniform bool edgePass;
   uniform vec2 chartOffset;
   varying vec3 tint,ridgeMist;
   varying vec2 st,uvTree;
   varying float sun,bloom,opacity;
   void main(){
    vec3 hub=stand.xyz-vec3(chartOffset.x,0.,chartOffset.y);
    vec3 look=hub-cameraPosition;
    float range=length(look.xz),d=length(look);
    look/=max(.01,d);
    // Stagger the outer edge by world root, independent of which tile
    // or camera angle first brought this tree into view.
    float rank=fract(dot(stand.xz,vec2(.754878,.56984)));
    float entry=(ridgeEnd-24.*rank-d)/88.;
    float veil=smoothstep(0.,1.,entry);
    opacity=smoothstep(120.,152.,range+apron+8.*(rank-.5))*veil;
    if(opacity<.005||(opacity<1.)!=edgePass){gl_Position=vec4(2.,2.,2.,1.);return;}
    float kind=floor(hue.w),fir=1.-step(.5,abs(3.-kind));
    // Only the outer horizon changes size. Start with a quiet silhouette
    // and finish the last third of its growth over 66 world units.
    float h=stand.w*mix(.64,1.,smoothstep(0.,.75,entry));
    vec2 right=normalize(vec2(-look.z,look.x)+.0001);
    float wide=.44+fract(hue.w);
    hub.y-=1.4;
    hub.xz+=right*position.x*h*wide;
    hub.y+=position.y*h;
    hub.xz+=look.xz*look.y*position.y*h*.84;
    // The lower quarter carries a tapered stem. Conifers keep the
    // downward branches already painted into their atlas cell.
    uvTree=vec2(position.x,(position.y-.22*(1.-fir))/(.78+.22*fir));
    st=vec2((mod(kind,4.)+.5+position.x*.968)*.25,.51+uvTree.y*.48-.5*step(4.,kind));
    sun=pow(max(0.,dot(look,sunDir)),8.);
    vec4 sky=valleyAir(d,hub.y,sun);
    float side=position.x*dot(right,sunDir.xz);
    float bounce=.39+.66*position.y+.29*side;
    bloom=step(6.5,kind)*sky.w*(1.-night*.68);
    ridgeMist=sky.rgb;
    tint=(hue.rgb*vec3(.86,.98,.91)+vec3(.032,.055,.082))*sky.w*
      mix(vec3(1.),vec3(.39,.53,.79),night)*bounce;
    gl_Position=projectionMatrix*viewMatrix*vec4(hub,1.);
   }`,
  fragmentShader:`
   uniform sampler2D sprigs;
   varying vec3 tint,ridgeMist;
   varying vec2 st,uvTree;
   varying float sun,bloom,opacity;
   void main(){
    vec4 ink=texture2D(sprigs,st);
    float cover=uvTree.y<0.?0.:smoothstep(.17,.41,ink.a);
    if(cover<.995){
     float trunk=abs(uvTree.x-.048*(uvTree.y+.28));
     if(uvTree.y<=.49&&trunk<=.029-.036*uvTree.y){
      gl_FragColor=vec4(ridgeMist+tint*vec3(.68,.37,.46),opacity);
      return;
     }
     if(cover<.025)discard;
    }
    ink.rgb/=max(.48,ink.a);
    vec3 flower=vec3(.49,.341,.33)*ink.b*bloom;
    gl_FragColor=vec4(ridgeMist+tint*(.52+.83*ink.r+.22*sun+.23*ink.g)+flower,opacity*cover);
   }`});
 softenGrass(T,material);
 // A translucent crown drawn first used to erase the woodland behind it
 // from the depth buffer. Draw solid trees first, then composite both fade
 // bands against that depth. Reuse one program, instance table and upload.
 const veil=new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,
  uniforms:{...material.uniforms,edgePass:{value:true}},
  vertexShader:material.vertexShader,fragmentShader:material.fragmentShader});
 softenGrass(T,veil);
 const colours=woodlots.map((forms,id)=>{
  const inks={};
  for(const form of new Set([...forms,'willow','cedar'])){
   const paint=biomePaint[id];
   const palette=id===2||id===9?[paint[6],paint[7],id===2?'#dfedfe':'#9bc5c1']:crownInks(id,form);
   inks[form]=palette.map(t=>new T.Color(t));
  }
  return inks;
 });
 function seed(mesh,pos,ids,n,origin){
  const roots=[];
  for(let k=n+1;k<ids.length;k++){
   if(k%n===0)continue;
   const id=ids[k],ice=id===2||id===9;
   const y=pos[3*k+1],w=pos[3*(k-1)+1],s=pos[3*(k-n)+1],sw=pos[3*(k-n-1)+1];
   const lo=min(y,w,s,sw),hi=max(y,w,s,sw);
   if(hi<.7||lo>(ice?24:id===4?7:22)||hi-lo>9.5)continue;
   const x=pos[k*3],z=pos[k*3+2],X=x+origin.x-6,S=-z+origin.s-35;
   const zone=zoneAt(X-3,S-3);
   if(zone){
    const region=waters[zone.id],lx=X-zone.x+3,ls=S-zone.s+32;
    if(inWonder(region,lx,ls)||region.towns.some(t=>abs(t.x-lx)<34&&abs(t.s-ls)<34))continue;
   }
   // Each six-metre triangle pair covers nine of the near field's
   // planting cells. Recover their actual roots, then resample only
   // elevation on this mesh. Tiny understorey stays in the ground dye.
   for(let j=0;j<9;j++){
    const U=X-6+2*(j%3),V=S-6+2*floor(j/3),u=U*.5,v=V*.5;
    const m=landHash(u,v);
    if(m<.16||id===4&&m<=.74)continue;
    const jitter=landHash(v+13,u);
    if(jitter<.2&&(m>=.52||ice))continue;
    const dx=landHash(5*v,u),ds=landHash(-u,v),a=(X-U-2*dx)/6,b=(S-V-2*ds)/6;
    const floorY=y*(1-max(a,b))+sw*min(a,b)+(a>b?w:s)*abs(a-b);
    if(floorY<(ice?.4:1.14)||floorY>(ice?24:22))continue;
    const patch=detailHill(U+12,V,13);
    let H,form;
    if(ice){
     const seed=ramp(.39,1.82,floorY)*ramp(id===2?18:24,id===2?9:15,floorY)*ramp(.18,.65,patch+.17*jitter);
     if(m<=1-.86*seed)continue;
     H=(1.19+3.68*jitter)*(.52+.48*seed);
     form='cedar';
    }else if(id===4){
     if(patch<=.52||jitter<=.74||floorY>=7)continue;
     H=3+3.4*dx;form='acacia';
    }else{
     const flow=woodlandFlow(U,V,patch);
     if(m<.52&&patch+.14*flow>.54){
      H=woodlandHeight(id,jitter);
      form=woodlot(id,floorY,(.87*patch+.26*jitter+.14*dx+.19*flow+.05)%1);
     }else{
      if(m<(id===1?.36:.52)||patch<(id===6?.7:.32)||floorY>20)continue;
      H=(1.56+3.35*jitter)*ramp(.45,2.6,floorY);
      form=!id&&m>.78?'cedar':woodlot(id,floorY,(patch+.11*flow+.24*jitter+1)%1);
     }
    }
    // Keep the same cuts through the trees for roads, stations and trains.
    if(zone){
     const key=roadKey(U-zone.x+6,V-zone.s+35);
     if(roadBed(zone.id).get(key)?.clear||stationMargins(zone.id).get(key)<4.8)continue;
    }
    if(railway.trackside(U+2*dx,V+2*ds)?.d<6.2)continue;
    const fir=form==='cedar',kind=fir?3:form==='cherry'?7:jitter>.41?1:0;
    const height=H*(fir?1.19:1.26);
    const span=form==='birch'||form==='poplar'?.62:fir?.71:form==='acacia'?1.31:1.13;
    const inks=colours[id][form],dark=inks[dx<.44?0:1],bright=inks[dx<.44?1:2];
    const tint=.15+.61*ds;
    // The fractional part holds the crown aspect without another attribute.
    roots.push(x+origin.x-6*a,floorY,z-origin.s+6*b,height,
      mix(dark.r,bright.r,tint),mix(dark.g,bright.g,tint),mix(dark.b,bright.b,tint),kind+span*(.92+.16*ds)-.44);
   }
  }
  if(roots.length){
   mesh.geometry.computeBoundingSphere();
   mesh.geometry.ridge=new Float32Array(roots);
  }
 }
 function ridgeGeometry(){
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],3));
  geo.setIndex([0,1,2,2,1,3]);
  return geo;
 }
 const forest=new T.Mesh(ridgeGeometry(),material),sphere=new T.Sphere();
 const fringe=new T.Mesh(forest.geometry,veil);
 fringe.name='Garden ridge fade';fringe.renderOrder=.81;
 fringe.frustumCulled=false;forest.add(fringe);
 forest.name='Garden ridge';forest.renderOrder=.8;
 forest.frustumCulled=false;forest.visible=false;scene.add(forest);
 let table,count=0,dirty=false;
 let lastTime;
 const selected=[];
 function gather(mesh,eye,frustum){
  const {ridge,boundingSphere}=mesh.geometry;
  sphere.copy(boundingSphere).applyMatrix4(mesh.matrixWorld);sphere.radius+=18;
  if(!frustum.intersectsSphere(sphere))return;
  const d=(sphere.center.x-eye.x)**2+(sphere.center.z-eye.z)**2;
  if(d>(ridgeEnd.value+sphere.radius)**2)return;
  if(selected[count]!==ridge){selected[count]=ridge;dirty=true}
  count++;
 }
 function flush(){
  // The relief can catch up by an entire tile in one frame. Let the
  // temporary woodland recede gradually even when the queue empties.
  const cover=min(45,sky.terrain.uniforms.apron.value);
  const dt=lastTime==null?0:clamp(time-lastTime,0,.05);
  apron.value=lastTime==null?cover:clamp(cover,apron.value-dt*30,apron.value+dt*30);
  lastTime=time;
  forest.visible=count>0;
  if(count!==selected.length){selected.length=count;dirty=true}
  count=0;
  if(!dirty||!forest.visible)return;
  dirty=false;
  let size=0;
  for(const data of selected)size+=data.length;
  let geo=forest.geometry;
  if(!table||table.array.length<size){
   // Three caches uploads by geometry for the frame. A larger table
   // needs a new binding even if a second view draws in the same frame.
   if(table){
    geo.dispose();
    geo=fringe.geometry=forest.geometry=ridgeGeometry();
   }
   const floats=2**Math.ceil(Math.log2(max(8192,size)));
   table=new T.InstancedInterleavedBuffer(new Float32Array(floats),8,1).setUsage(T.DynamicDrawUsage);
   geo.setAttribute('stand',new T.InterleavedBufferAttribute(table,4,0));
   geo.setAttribute('hue',new T.InterleavedBufferAttribute(table,4,4));
  }
  let offset=0;
  for(const data of selected){table.array.set(data,offset);offset+=data.length}
  geo.instanceCount=offset/8;
  table.updateRange.offset=0;table.updateRange.count=offset;table.needsUpdate=true;
 }
 return {seed,gather,flush,ridgeEnd};
}

// Static wood uses one indexed mesh per terrain tile. Keeping actual
// positions also lets the existing depth pass cast accurate branch shadows.
function heartwood(T,sky){
 const material=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:sky.U,
  vertexShader:sky.common+`
   uniform vec2 chartOffset;
   attribute float rootWet;
   varying float damp,opacity;
   varying vec3 wp,bark,N,grainPoint;
   void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    float reach=distance(wp.xz,cameraPosition.xz);
    grainPoint=wp+vec3(chartOffset.x,0.,chartOffset.y);
    opacity=1.-smoothstep(139.,174.,reach);
    N=normal;
    bark=color;damp=rootWet;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:sky.common+`
   varying vec3 wp,bark,N,grainPoint;
   varying float damp,opacity;
   void main(){
    if(opacity<.01)discard;
    if(hidesPilot(wp,gl_FragCoord.xy))discard;
    vec3 normal=normalize(N),eye=wp-cameraPosition;
    float d=length(eye);
    eye/=max(.001,d);
    float light=.49+.51*dot(sunDir,normal);
    float shade=d<80.?occlusion(wp+normal*.042)*(1.-smoothstep(61.,80.,d)):0.;
    float sun=(1.-shade)*smoothstep(.17,.91,light);
    vec3 col=bark;
    if(d<53.){
     // Scumbled lengthwise washes, cross scars on birches and moss
     // creeping up the cooler side. Anchor both projections in the chart.
     vec2 p=grainPoint.xz;
     float y=grainPoint.y;
     float drift=n(p*3.16+vec2(.56,1.07)*y);
     float ridge=n(vec2(p.x*.84+p.y,y*.19)*17.+drift*1.55);
     float flake=n(vec2(p.y-.62*p.x,y*.116)*32.+drift);
     float split=smoothstep(.54,.76,.49*ridge+.39*flake+.12*drift);
     vec3 dye=col*(.64+.47*ridge+.27*flake+.25*drift-.52*split);
     dye+=vec3(.144,.082,.041)*smoothstep(.51,.74,ridge-.35*split);
     if(bark.g>.51)dye*=1.-.67*smoothstep(.62,.78,n(p*5.+vec2(0.,y*39.))*.63+.37*drift);
     // A slanted projection alone made mirrored stripes on vertical
     // trunks. Warp it with the existing grain in the bark, keeping
     // separate patches of velvet moss and pale lichen at its edges.
     vec3 speck=texture2D(grain,(p*23.+y*vec2(14.,-17.)+vec2(drift,ridge)*3.6)/256.).rgb;
     float fleck=.58*speck.r+.42*speck.g;
     // Slender dry streaks turn around the trunk. The darker lip
     // sits just under the sunward edge of the same strip of bark.
     vec2 fibre=vec2(p.x-p.y*.63,.17*y)*58.+vec2(1.69*drift,flake);
     float furrow=n(fibre);
     float splitLip=smoothstep(.52,.78,.69*furrow+.31*ridge);
     dye+=((.077+.074*light)*smoothstep(.41,.58,furrow)-.193*splitLip)
          *vec3(1.,.79,.61)*(1.-smoothstep(5.,23.,d));
     float moss=smoothstep(.53,.76,.5*drift+.17*flake+.12*ridge+.21*fleck+.21*normal.y-.12*light+.206*damp);
     vec3 lichen=mix(vec3(.067,.235,.179),vec3(.548,.695,.249),smoothstep(.29,.86,.56*flake+.31*ridge+.29*speck.b));
     dye=mix(dye,lichen*(.53+.36*drift+.35*fleck),moss*(bark.g>.51?.47:.93));
     dye+=moss*vec3(.169,.186,.093)*smoothstep(.59,.83,speck.b+.16*ridge);
     col=mix(col,dye,1.-smoothstep(19.,53.,d));
    }
    col=col*mix(vec3(.56,.6,.62),vec3(1.19,.95,.76),sun)+vec3(.043,.052,.094);
    float rim=1.-abs(dot(eye,normal));
    col+=solar()*(.035+.16*rim*rim)*sun;
    col*=mix(vec3(1.),vec3(.39,.52,.77),night);
    vec4 air=valleyAir(d,wp.y,pow(max(0.,dot(eye,sunDir)),8.));
    gl_FragColor=vec4(col*air.w+air.rgb,opacity);
   }`});
 softenGrass(T,material);
 return material;
}
function branchWood(T,material){
 const p=[],normal=[],tint=[],damp=[],tiers=[[],[],[],[]],colours=new Map(),rings=[];
 function limb(x,y,z,r,tip,h,ink,sides,dx=0,dz=0,wet=0){
  const radius=max(r,tip),main=sides>=5&&radius>.096&&h>radius*2.16;
  const count=sides>=9?9:main&&radius>.17?6:radius>.106?4:3;
  const ix=tiers[main?0:radius>.11&&sides!==3?1:2];
  const rim=rings[count]??=Array.from({length:count},(_,i)=>[cos(TAU*i/count),sin(TAU*i/count)]);
  if(!colours.has(ink))colours.set(ink,new T.Color(ink));
  const c=colours.get(ink),red=round(c.r*255),green=round(c.g*255),blue=round(c.b*255);
  const base=p.length/3;
  // Rotate the cross section onto leaning limbs. Upright trunks keep
  // level joints so that adjacent segments meet along the same ring.
  const length=sqrt(dx*dx+dz*dz+h*h)||1;
  const ax=dx/length,ay=h/length,az=dz/length;
  const tilt=ay<.81,inv=1/max(.001,1+ay);
  // At treeline retain just a triangular section through the actual
  // trunk rings. Reusing the vertices costs only six indices per side.
  if(main)for(let k=0;k<3;k++){
   const a=base+2*floor(k*count/3),b=base+2*floor((k+1)%3*count/3);
   tiers[3].push(a,a+1,b,b,a+1,b+1);
  }
  for(let k=0;k<count;k++){
   const [u,v]=rim[k],lean=u*ax+v*az;
   const U=tilt?u-ax*lean*inv:u,V=tilt?v-az*lean*inv:v,W=tilt?-lean:0;
   const taper=(r-tip)/length;
   const ny=tilt?W+taper*ay:(taper-lean)/ay;
   const nx=tilt?U+taper*ax:U,nz=tilt?V+taper*az:V;
   const unit=127/sqrt(nx*nx+ny*ny+nz*nz);
   const a=base+2*k,b=base+2*((k+1)%count);
   // Give larger trunks an uneven, fluted cross section. The angular
   // phase stays fixed across the rings so adjoining lengths meet.
   const flute=count<6?1:1+.085*(u*u-v*v)+.064*v*(3*u*u-v*v);
   ix.push(a,a+1,b,b,a+1,b+1);
   p.push(x+U*r*flute,y+W*r*flute,z+V*r*flute,x+dx+U*tip*flute,y+h+W*tip*flute,z+dz+V*tip*flute);
   const X=round(unit*nx),Y=round(unit*ny),Z=round(unit*nz);
   normal.push(X,Y,Z,X,Y,Z);
   tint.push(red,green,blue,red,green,blue);
   damp.push(round(wet*255),round(wet*79));
  }
 }
 function mesh(){
  if(!p.length)return null;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('normal',new T.Int8BufferAttribute(normal,3,true));
  geo.setAttribute('color',new T.Uint8BufferAttribute(tint,3,true));
  geo.setAttribute('rootWet',new T.Uint8BufferAttribute(damp,1,true));
  geo.setIndex(tiers[0].concat(tiers[1],tiers[2],tiers[3]));
  geo.setDrawRange(0,geo.index.count-tiers[3].length);
  const tree=new T.Mesh(geo,material);
  tree.name='Garden bark';
  tree.userData.full=geo.drawRange.count;tree.userData.far=tiers[3].length;
  tree.userData.trunk=tiers[0].length;tree.userData.limbs=tiers[0].length+tiers[1].length;
  return tree;
 }
 return {limb,mesh};
}

// From the air, the outline comes from the scaffold: reach, lobe width,
// lobe depth, first fork, taper, sweep in the prevailing wind and girth.
const treeHabits={
 oak:    [.37,.69,.77,.51,.54,.04,.054],
 cherry: [.34,.66,.63,.48,.65,.08,.044],
 maple:  [.34,.69,.52,.43,.73,.03,.042],
 birch:  [.15,.38,1.31,.47,.54,.06,.023],
 beech:  [.29,.68,.91,.46,.59,.02,.046],
 poplar: [.12,.31,1.78,.39,.59,.02,.022],
 cedar:  [.26,.65,.37,.38,.83,.13,.035],
 willow: [.32,.67,.68,.57,.59,.05,.055],
 ginkgo: [.25,.51,.88,.36,.41,.02,.033],
 acacia: [.42,.76,.44,.72,.29,.14,.051],
 laurel: [.19,.54,1.12,.41,.73,.05,.036],
 elder:  [.32,.57,.72,.37,.38,.07,.041]
};
// Patches of the same species share a skyline. Give each valley dominant
// species and a few companion trees along the boundary of a stand.
const woodlots=[
 ['cedar','cedar','acacia','laurel','cherry','beech','oak','birch'],
 ['maple','ginkgo','birch','cherry','maple','oak','cedar','ginkgo'],
 ['cedar'],['willow','elder','willow','acacia','laurel','oak'],
 ['acacia'],['elder','willow','laurel','willow','cherry'],
 ['poplar','birch','cherry','oak','acacia','beech','elder','laurel'],
 ['cherry','maple','cherry','elder','ginkgo','birch'],
 ['willow','beech','willow','poplar','oak','elder'],['cedar']
];
// Shade pigment, sun pigment, three coppice habits. These follow the
// planting coordinates even across a seam between two active charts.
const underwood=[
 ['#207456','#94c849',0,1,3], ['#924033','#f2a83e',8,7,6],
 ['#286069','#a9dae0',10,10,3], ['#177660','#98d359',3,2,1],
 ['#597954','#c4af62',4,4,0], ['#545394','#ac86dc',5,1,2],
 ['#4f8a3b','#d2c651',2,4,7], ['#5a6399','#b794dd',11,5,9],
 ['#16725e','#81b979',3,1,5], ['#286052','#6ba57a',10,0,9]
];
function woodlandFlow(X,S,patch){
 return sin(S*.139+X*.251+patch*13+.58*sin(X*.32));
}
function woodlandHeight(id,jitter){
 return (2.87+5.04*jitter)*(id===1||id===3||id===8?1.3:1);
}
function woodlot(id,y,habitat){
 const stand=woodlots[id];
 if(y<2.7&&habitat<.65&&(id===0||id===3||id===8))return 'willow';
 return stand[min(stand.length-1,floor(habitat*stand.length))];
}
// The silhouettes on the far ridge and the full trees share a palette.
function crownInks(id,form){
 const paint=biomePaint[id],cherry=form==='cherry',pale=form==='birch',pine=form==='cedar',weeping=form==='willow';
 return id===4?['#415d49','#91a642','#d1c974']:cherry?(id===7?['#895bbc','#b58bd7','#caa3e9']:['#bf5462','#e87b87','#ffbcba']):
  id===7||id===5?[paint[6],paint[7],id===7?'#d8c5fb':'#ffb1d5']:
  pale?(id===1?['#bf6527','#f4ac2e','#ffcc53']:['#69903c','#9cb946','#cae26b']):
  form==='maple'?['#903340','#d84c28','#f78131']:
  form==='ginkgo'?['#b05419','#ea9823','#ffda58']:
  pine?['#184b50','#27665a','#568b63']:
  weeping?['#166659','#3b9e5c','#95cf57']:
  id===1?['#884032','#ca6124','#f49a28']:
  form==='oak'?['#15504b','#338450','#90c345']:
  form==='elder'?['#215d51','#49a566','#a2d36b']:
  form==='acacia'?['#365e42','#789834','#cccf52']:
  form==='laurel'?['#17495a','#247e62','#71b953']:
  [paint[6],form==='poplar'?'#629e39':'#479650','#a8d852'];
}
function wildTree(b,grove,id,x,y,z,H,seed,habitat,hero=false,inward=0,soil=null,aisle=null){
 const r=random(56871+floor(seed*810515)),phase=TAU*r();
 const form=hero&&id===3&&seed<.67?'willow':hero&&id===7&&seed<.61?'cherry':
  hero&&id===8&&seed<.58?'poplar':woodlot(id,y,habitat),style=leavesByName[form];
 const [reach,spread,tall,level,taper,sweep,girth]=treeHabits[form];
 const pale=form==='birch',spire=pale||form==='poplar',pine=form==='cedar',weeping=form==='willow';
 const cherry=form==='cherry';
 const spray=(x,y,z,w,h,col,kind=1)=>grove.spray(x,y,z,w,h,col,cherry?7:kind,false,null,style);
 const tones=crownInks(id,form);
 const bark=pale?'#dcccb4':weeping?'#574346':cherry?'#673947':pine?'#704542':r()>.52?'#704244':'#533946';
 const width=girth*H*(.87+.39*r());
 const bend=(spire?.07:pine?.19:id===4?.32:.14)*H,turn=.55+r()*.84;
 const trunk=(t)=>{
  const swing=bend*(sin(4.8*t+turn)-sin(turn))*.35;
  return [x+t*bend*(inward+.48*cos(phase))+swing,y+t*H,z+t*bend*.79*sin(phase)-.64*swing];
 };
 const moisture=id===4?0:id===3||id===8||id===5?1:.79;
 const twig=(u,v,a,c,N=4,col=bark)=>b.limb(...u,a,c,v[1]-u[1],col,N,v[0]-u[0],v[2]-u[2],moisture*clamp(1-(u[1]-y)*.46));
 let last=trunk(0);last[1]-=max(.33,width*1.49);
 const segments=hero?8:H>6?4:3;
 for(let i=0;i<segments;i++){
  const p=i/segments,t=(i+1)/segments;
  const radius=u=>width*(1.01-.9*u+.59*max(0,1-u*segments));
  const next=trunk(t*.93);
  grove.stem(...last,...next,radius(p),radius(t));
  twig(last,next,radius(p),radius(t),hero?10:5);last=next;
 }
 if(hero||(!spire&&H>6)){
  const foot=trunk(.157);
  for(let j=0;j<(hero?6:3);j++){
   const a=j*2.4+phase,l=width*(1.89+1.97*r());
   const start=[x+l*cos(a),y-.19,z+l*sin(a)];
   if(soil){
    const h=soil(start[0],start[2]);
    if(Math.abs(h-y)>1.1)continue;
    start[1]=Math.min(y,h)-.15;
   }
   const mid=[mix(x,start[0],.41),y+H*.039,mix(z,start[2],.41)];
   if(hero){
    // Curl the root along the actual bank, with a pocket of fern or
    // flowering wood sorrel where the exposed wood meets the earth.
    const X=mix(start[0],mid[0],.57)+.22*width*sin(a);
    const Z=mix(start[2],mid[2],.57)-.22*width*cos(a);
    const bed=soil?soil(X,Z):y;
    const knee=[X,min(mid[1],bed+.16*width),Z];
    twig(start,knee,.028,width*.29,5);
    twig(knee,mid,width*.32,width*.57,5);
    twig(mid,foot,width*.61,width*.48,6);
    if(j%2===1){
     grove.bush(X,bed-.08,Z,.5+.16*sin(phase+j),underwood[id][0],0,underwood[id][2+j%3]);
     grove.spray(X+.19*cos(a),bed+.24,Z+.19*sin(a),.83,.73,underwood[id][1],j===3||id===4?5:4);
    }
   }else twig(start,foot,.033,width*.51,4);
  }
 }
 // Arch the inner forks towards the light over a woodland path. Prune
 // at planting time, so the opening is the same from either direction.
 function arch(point,radius,drop){
  if(!aisle)return;
  const offset=abs(point[0]-aisle.x+.08*(point[2]-z));
  const lift=ramp(radius+1.98,radius+.37,offset);
  point[1]+=lift*max(0,aisle.y+drop-point[1]);
 }
 // Old side branches dip under the crown before turning back up.
 // Short curtains of leaves hang from the outer, low forks.
 if(hero){
  const angle=phase*5.31;
  for(let k=0;k<3;k++){
   const t=.246+.082*k+.06*sin(phase),joint=trunk(t),a=angle+2.4*k;
   const reach=H*(.169+.077*cos(a)),dz=sin(a)*reach;
   let dx=cos(a)*reach;
   if(aisle&&dx*inward>0)dx*=clamp((abs(joint[0]-aisle.x)-2.28)/max(.1,abs(dx)),.19,1);
   const elbow=[joint[0]+.379*dx,joint[1]+.11*H,joint[2]+.47*dz];
   const tip=[joint[0]+dx,elbow[1]+.039*H,joint[2]+dz];
   const split=[tip[0]+dz*.45,tip[1]+.058*H,tip[2]-.45*dx];
   const crook=[joint[0]+dx*.166,joint[1]+H*.073,joint[2]+dz*.18];
   const wrist=[elbow[0]+dx*.349,elbow[1]+H*.015,elbow[2]+dz*.29];
   twig(joint,crook,width*.49,width*.399,6);
   twig(crook,elbow,width*.41,width*.289,6);
   twig(elbow,wrist,width*.306,width*.223,6);
   twig(wrist,tip,width*.23,width*.126,6);
   const sprig=[wrist[0]+.194*dz,wrist[1]+.044*H,wrist[2]-.216*dx];
   twig(wrist,sprig,width*.127,.023,4);
   spray(...sprig,1.58,.92,tones[1]);
   twig(tip,split,width*.138,.019,5);
   spray(...split,2.89,1.37,tones[1]);
   spray(...tip,2.36,1.32,tones[0]);
   if(cos(a)*inward<.08&&!spire&&id!==4){
    grove.spray(tip[0],tip[1]-.69,tip[2],1.41,1.84,tones[1],6);
   }
  }
 }
 // Distinct silhouettes. Narrow vertical sails on the birch and poplar,
 // horizontal windswept tiers on cedar, radiating fans on maples.
 const arms=hero?8:spire?4:pine?6:5;
 for(let j=0;j<arms;j++){
  const t=j/arms,a=j*2.4+phase+(r()-.5)*.53;
  const start=hero?max(.61,level):level;
  const height=mix(start,.985,t);
  const joint=height-(hero?.248:.195)+.064*r();
  const p=trunk(joint),hub=trunk(height);
  const reachK=reach*(1-taper*t)*(.75+.48*r())*H;
  const X=reachK*cos(a)+sweep*t*H,Z=reachK*sin(a),h=H*(height+.065*(r()-.5));
  const end=[hub[0]+X,y+h,hub[2]+Z];
  const d=H*spread*(.88+.31*r())*(1-.43*taper*t)*(hero?.79:1);
  if(aisle)arch(end,d*.41,d*tall*.39);
  const elbow=[mix(p[0],end[0],.53)+Z*.2,mix(p[1],end[1],pine?.83:.44),mix(p[2],end[2],.53)-X*.18];
  if(hero){
   twig(p,elbow,width*.52,width*.327,5);
   twig(elbow,end,width*.342,width*.078,4);
   if(j%2===0){
    const fork=[elbow[0]+.83*Z,elbow[1]+H*.094,elbow[2]-.83*X];
    arch(fork,H*.16,H*.09);
    twig(elbow,fork,width*.24,width*.066,4);
    spray(...fork,H*.408,H*.239,tones[1]);
   }
  }else if(j===0||j===2&&H>6||weeping&&H>6){
   // Long outside arms crook upwards from a shaded elbow. The lower
   // fan grows at that joint, shared by the near leaves and far paint.
   twig(p,elbow,width*.55,width*.32,5);
   twig(elbow,end,width*.34,width*.071,4);
   if(!j&&H>4.5)spray(...elbow,d*.6,d*tall*.53,tones[0]);
  }else twig(p,end,width*.51,width*.071,4);
  const shade=tones[t<.26?0:t<.79?1:2];
  spray(...end,d,tall*d,shade,j%2);
  if(weeping&&j<(hero?8:3)){
   const fall=min(H*(id===3?.67:.48),(end[1]-y)*.86)*(.74+.37*r());
   grove.spray(end[0]+.26*X,end[1]-fall*.41,end[2]+.26*Z,d*.57,fall,shade,6,false,a);
   if(hero&&j%2===0)grove.spray(end[0]-.13*Z,end[1]-fall*.33,end[2]+.13*X,d*.38,fall*.76,tones[2],6,false,a+.62);
  }else if(hero&&j%3===1){
   spray(end[0]+X*.29,end[1]-.194*d,end[2]+Z*.29,d*.52,.36*d,tones[0],0);
  }
 }
}

// Long openings between two uneven banks. The corridor can be followed
// either way and goes back into normal woodland on every side.
function* treesOnWalk(id,walk,x,s){
 for(let side of [-1,1])for(let j=0;j<18;j++){
  const r=random(7823+id*571+j*53+side*19);
  const t=-31+4.65*j+r()*2.91;
  const dx=t*.08+.73*sin(.19*t)+side*((id===2||id===9?4.63:3.26)+2.75*r());
  const X=walk.x+dx,S=walk.s+t;
  if(x!=null&&(X<x||X>=x+60||S<s||S>=s+60))continue;
  const height=localGround(id,X,S);
  if(height<.62||height>walk.y+2.1)continue;
  const wind=id===9,ice=id===2,arid=id===4;
  if((arid&&j%3!==+(side===1))||((ice||wind)&&j%4===1))continue;
  // Terrain can change underneath the named walks as towns expand.
  const Q=surveyPosition({x:X,s:S},id),R=waters[id];
  if(onRoad(id,X,S)||inWonder(R,X,S)||railway.trackside(Q.x,Q.s)?.d<6.4||
     R.landmarkClearings?.some(p=>hypot(X-p.x,S-p.s)<p.radius))continue;
  const h=max(walk.y+3.51-height,(arid?4.61:7.93)+(arid?4.51:6.36)*r()+.34*(walk.y-height));
  if((id===3||id===7||id===8)&&j%5===(side>0?1:3))continue;
  if(id===5&&j%5===2)continue;
  yield {X,S,height,h,side,j,t,r};
 }
}
function oldGrowth(b,grove,id,walk,x,s,at){
 let planted=false;
 const ice=id===2,wind=id===9;
 for(const {X,S,height,h,side,j,t,r} of treesOnWalk(id,walk,x,s)){
  if(ice||wind){
   // Staggered spires and a second generation of young firs. Never
   // transplant broadleaf crowns, flowers or hanging vines onto snow.
   grove.firTree(X+at.x,height-.12,-S-at.s,h*(wind?.84:.93),ice||height>13,true);
   grove.bush(X+at.x,height,-S-at.s,.83+.64*r(),underwood[id][0],0,10);
   planted=true;continue;
  }
  wildTree(b,grove,id,X+at.x,height,-S-at.s,h,r(),(.28*side+.137*j+1.02+.14*r())%1,true,-.58*side,
   (x,z)=>localGround(id,x-at.x,-z-at.s),{x:walk.x+at.x+t*.08,y:walk.y+4.64});
  planted=true;
 }
 return planted;
}
