// Fixed Wren Post approach and meadow passes, rendered with the game camera.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
function rig(){
 const raf=requestAnimationFrame;
 window.requestAnimationFrame=f=>f===tick?0:raf(f);
 sound=false;resize();draw();
 window.ready=Promise.all(booksOfPaint.map(img=>img.decode()));
 window.checkCoast=()=>{
  const count=()=>world.scene.getObjectByName('Garden meadow0').geometry.instanceCount;
  const run=(n,dt)=>{
   for(let i=0;i<n;i++)world.draw.pace(dt);
   draw();return count();
  };
  return [count(),run(800,1/60),run(174,1/30),run(2000,1/60)];
 };
 window.checkCourts=()=>{
  let count=0;
  for(const a of region.hollows){
   if(a.style==='inn')continue;
   let group;
   world.scene.traverse(o=>{
    if(o.userData.animate&&o.position.x===a.x&&o.position.z===-a.s)group=o;
   });
   // Match the centre of each rendered cap to its point light. A post
   // with a missing wrap or the right material on a neighbour must fail.
   const parts=new Map(),sources=new Set(),key=(x,z)=>round(x*100)+','+round(z*100);
   for(const m of group.children){
    const f=m.userData.fires||[];
    for(let j=0;j<f.length;j+=7)if(abs(f[j+1]-.81)<.001&&abs(f[j+3]-3.34)<.001){
     if(a.style==='spire'&&hypot(f[j],f[j+2])<8.95)throw Error(a.name+' obstructed dial');
     sources.add(key(f[j],f[j+2]));
    }
    if(!m.geometry?.attributes.masonry)continue;
    const {position:p,masonry,bevel}=m.geometry.attributes;
    for(let j=0;j<p.count;j++){
     const kind=masonry.getX(j);
     if(kind!==38&&kind!==88&&kind!==86&&kind!==87)continue;
     if(kind!==38&&!(bevel?.getW(j)>0))throw Error(a.name+' missing lantern UVs');
     const at=key(p.getX(j),p.getZ(j));
     if(!parts.has(at))parts.set(at,new Set());
     parts.get(at).add(kind);
    }
   }
   if(sources.size!==22)throw Error(a.name+' missing guide lights');
   for(const at of sources)if(parts.get(at)?.size!==4)throw Error(a.name+' incomplete lamp '+at);
   count+=sources.size;
  }
  return count;
 };
 // Trace from the aisle through each reed, hood and crest. The first
 // surface behind the fitting must be the etched shaft, never another
 // plate or a coplanar sliver. Exclude the reflection copy of the pipes.
 function checkMouths(group){
  const T=THREE,ray=new T.Raycaster(),point=new T.Vector3(),vertex=new T.Vector3();
  const meshes=group.children.filter(m=>m.layers.test(ray.layers)&&m.geometry?.attributes.masonry);
  const finish=hit=>hit?.object.geometry.attributes.masonry.getX(hit.face.a);
  const mouths=new Set();
  for(const m of meshes){
   const {position,masonry}=m.geometry.attributes;
   for(let j=0;j<position.count;j+=3){
    if(masonry.getX(j)!==17)continue;
    point.set(0,0,0);
    for(let i=0;i<3;i++)point.add(vertex.fromBufferAttribute(position,j+i));
    point.multiplyScalar(1/3);
    mouths.add(Math.sign(point.x)*(10+round(Math.atan(point.z/point.x)/.26)));
    ray.ray.direction.set(point.x,0,point.z).transformDirection(group.matrixWorld);
    for(const [rise,kinds] of [[0,[17]],[.49,[89]],[.89,[89,90]]]){
     ray.ray.origin.copy(point);ray.ray.origin.y+=rise;
     ray.ray.origin.applyMatrix4(group.matrixWorld).addScaledVector(ray.ray.direction,-2);
     const [front,pipe]=ray.intersectObjects(meshes,false);
     if(!kinds.includes(finish(front))||finish(pipe)!==92||pipe.distance-front.distance<.03)
      throw Error('Missing or overlapping organ mouth '+[point.x,point.y,point.z,rise,finish(front),finish(pipe)]);
    }
   }
  }
  if(mouths.size!==18)throw Error('Expected 18 organ mouths, got '+mouths.size);
 }
 window.checkOrgan=()=>{
  const keys=world.scene.getObjectByName('Organ keys');
  checkMouths(keys.parent);
  const v=g.bay,e=g.coast,site=v.pages.find(a=>a.design==='pipes');
  const p=site.points[0],scale=keys.parent.scale.x;
  const cells=flightCharts.get(region.id).cells;
  for(const side of [-1,1]){
   const along={t:2},across={t:2};
   airContact(cells,p.x+side*2*scale,p.s-19*scale,p.y,0,38*scale,0,along);
   airContact(cells,p.x,p.s,p.y,side*19*scale,0,0,across);
   if(along.t<=1||across.t>1)throw Error(site.name+' passage or pipe collision');
  }
  const pos=keys.geometry.attributes.position,start=pos.array.slice(),version=pos.version;
  draw();
  if(pos.version!==version)throw Error('Idle organ uploading vertices');
  v.souvenir={place:site.folio,p,at:e.age-1.5,heading:0,pace:1};
  draw();
  const played=start.some((n,i)=>pos.array[i]<n-.12);
  v.souvenir=null;draw();
  if(!played||!start.every((n,i)=>n===pos.array[i]))throw Error('Stuck organ keys');
  return site.name;
 };
 window.checkVerge=()=>{
  const {geometry,material}=world.scene.getObjectByName('Garden meadow4');
  const sheet=material.uniforms.lanes.value;
  const wear=Array.from({length:10},(_,i)=>laneWear(sheet,109+i,-351));
  let shoulders=0;
  for(let i=0;i<geometry.instanceCount;i++)if(geometry.attributes.root.getW(i)<0)shoulders++;
  return {wear,shoulders};
 };
 // Simulate the full range of the budget controller at a fixed camera.
 // Check every instance attribute, not just the number of stems.
 window.steadyMeadow=()=>{
  const {scene,sky}=world,initial=sky.fieldScale,tier=sky.quality;
  for(let i=0;i<160&&sky.terrain.uniforms.apron.value>0;i++)draw();
  if(sky.terrain.uniforms.apron.value>0)throw Error('Still streaming the meadow');
  const plots=['meadow1','meadow2','meadow3','meadow4','meadow5',
   'meadow2 outer','meadow3 outer','meadow4 outer','meadow5 outer','sorrel','florets',
   'shrubs','brush','shoots','bough','sprays','tips','fir','fans','needles','ivy','fern','flowers','bracken'].map(name=>
   scene.getObjectByName('Garden '+name).geometry);
  const planted=geo=>geo.attributes.root.data.array.subarray(0,geo.instanceCount*12);
  const baseline=plots.map(geo=>planted(geo).slice());
  for(const i of [1,2,3,4]){
   const near=plots[i],far=plots[i+4],keys=new Set();
   if(!far.instanceCount||far.index.count>=.61*near.index.count)throw Error('Missing lighter meadow geometry');
   for(const name of ['position','bend','stretch']){
    const a=near.attributes[name].array,b=far.attributes[name].array;
    if(a.length!==b.length||a.some((v,k)=>v!==b[k]))throw Error('Different blade roots or wind at distance');
   }
   for(const geo of [near,far]){
    const a=planted(geo);
    for(let j=0;j<a.length;j+=12){
     const key=a[j]+','+a[j+1];
     if(keys.has(key))throw Error('Double rendered grass '+key);
     keys.add(key);
    }
   }
  }
  try{
   for(const scale of [1.32,.68,1]){
    sky.fieldScale=scale;sky.quality=scale<1?2:0;draw();
    for(const [i,geo] of plots.entries()){
     const a=planted(geo),b=baseline[i];
     // Under load the finest blades, shoots and tips have a shorter
     // fade radius. Every survivor must be an original root, with the
     // same shape and pigment. Only its fade weight may decrease.
     if(scale<1&&[4,8,13,16,19].includes(i)){
      if(b.length&&(!a.length||a.length>b.length))throw Error('Invalid fine batch '+i);
      let k=0;
      for(let j=0;j<a.length;j+=12){
       while(k<b.length&&(b[k]!==a[j]||b[k+1]!==a[j+1]))k+=12;
       if(k>=b.length||a.subarray(j,j+11).some((v,l)=>v!==b[k+l])||
          a[j+11]>b[k+11]||a[j+11]<0)throw Error('Moved detail root '+[i,j,k]);
       k+=12;
      }
      continue;
     }
     if(a.length!==b.length||a.some((v,j)=>v!==b[j]))throw Error('Meadow shifted under load in patch '+i);
    }
   }
  }finally{sky.fieldScale=initial;sky.quality=tier;draw()}
  return baseline.map(a=>a.length/12);
 };
 // Exercise the actual wind function across a gust. A fixed camera
 // alone can't distinguish a bend from a change of blade length.
 window.checkBend=()=>{
  const gl=document.createElement('canvas').getContext('webgl2');
  const program=gl.createProgram();
  function shader(type,src){
   const s=gl.createShader(type);
   gl.shaderSource(s,'#version 300 es\nprecision highp float;\n#define texture2D texture\n'+src);
   gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s);gl.deleteShader(s);
  }
  shader(gl.VERTEX_SHADER,meadowFootprint+grassBend+`
   out vec3 p;
   uniform float offsetX;
   uniform vec2 weatherPoint;
   void main(){
    int i=gl_VertexID%3;
    vec2 lean;
    if(gl_VertexID<12){
     vec3 foot=vec3(gl_VertexID<3?-offsetX:offsetX,gl_VertexID>=9?3.:0.,gl_VertexID<6||gl_VertexID>=9?-.5:-4.);
     lean=grassPrint(foot).xy;
    }else{
     // Same wind and blade length for each profile at ten times.
     int sampleId=gl_VertexID/3-4,kind=sampleId%6;
     vec2 wind=meadowBreeze(vec2(1.,2.),.63,float(sampleId/6)*.37,.5).xy;
     float flex=stemFlex(kind==0?.08:kind==1?.78:.98,kind>=2?1.:0.,kind==3?1.:0.,.5);
     lean=leafWind(wind,kind==4?.235:flex,kind==5?1.:0.);
    }
    p=arcAt(lean,i==0?0.:i==1?.54:1.,.54);
    if(gl_VertexID==0)p=vec3(fullBedFade(1.38,1.),fullBedFade(1.535,1.),fullBedFade(1.69,1.));
    if(gl_VertexID==3||gl_VertexID==6){
     bool fine=gl_VertexID==3;
     float base=fine?17.:25.,r=rankedRange(base,.4);
     float d=bedReach(sqrt(meadowRange2(289.,22.)),sqrt(773.),fine);
     p=vec3(r,d,fullBedFade(d,r));
    }
    if(gl_VertexID==192)p=vec3(windPressure(weatherPoint,0.),
     branchSway(weatherPoint,1.,0.),length(meadowBreeze(weatherPoint,.63,1.,.5).xy));
    gl_Position=vec4(p,1.);
   }`);
  shader(gl.FRAGMENT_SHADER,'out vec4 c;void main(){c=vec4(1.);}');
  gl.transformFeedbackVaryings(program,['p'],gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const U={},track=grassTrail(THREE,U,()=>0);
  const map=U.grassWake.value,{width,height,data}=map.image;
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
   gl.texParameteri(gl.TEXTURE_2D,f,gl.LINEAR);
  const points=new Float32Array(9*64+3),buffer=gl.createBuffer();
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buffer);
  gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,points.byteLength,gl.STREAM_READ);
  gl.enable(gl.RASTERIZER_DISCARD);
  function probe(parted,label,x=.29){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
   gl.uniform3fv(gl.getUniformLocation(program,'wakeCentre'),U.wakeCentre.value.toArray());
   gl.uniform1f(gl.getUniformLocation(program,'offsetX'),x);
   gl.beginTransformFeedback(gl.POINTS);
   gl.drawArrays(gl.POINTS,0,points.length/3);
   gl.endTransformFeedback();
   gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,points);
   if(gl.getError())throw Error('Wind readback failed');
   if(points[0]!==1||Math.abs(points[1]-.5)>.0001||points[2]!==0)throw Error('Short grass plateau');
   points.fill(0,0,3);
   for(const [i,base,vertical] of [[9,17,plantFineFloor],[18,25,plantBodyFloor]]){
    const dist2=max(meadowRange2(289,22),773*vertical**2);
    if(abs(points[i]-base*.832)>.0001||abs(points[i+1]**2-dist2)>.001||
       abs(points[i+2]-plantFade(dist2,base,.4))>.0001)throw Error('Grass and foliage diverged');
    points.fill(0,i,i+3);
   }
   if((parted?points[6]>-.55||points[15]<.55:points[6]||points[15])||points[24]||points[33])
    throw Error(label+' '+points.slice(0,36));
  }
  for(const fps of [30,120]){
   const fly=(x,z,t,y=.1,id=3)=>track({x,y,z},t,id);
   for(let i=0;i<=fps/2;i++)fly(0,i*4/fps-2,i/fps);
   probe(true,'Split');
   probe(false,'Pressing adjacent grass',.72);
   const version=map.version;
   fly(0,0,.51);
   if(map.version!==version)throw Error('Hover re-uploaded the same trail');
   fly(0,0,8);
   probe(true,'Hover');
   track({x:63,z:99,y:3},8.01,3,false);
   probe(true,'Cutaway');
   fly(4,0,8.2);fly(4,4,8.4);fly(0,4,8.6);fly(0,0,8.8);
   probe(true,'Loop');
   fly(0,-.5,8.94,1.09);
   probe(true,'Lighter pass');
   fly(0,0,9,4);
   probe(true,'Low overflight');
   fly(-19,0,10,4);fly(0,0,11,4);
   probe(false,'Left drawing area');
   fly(0,-.5,11.1);fly(0,19,11.5,4);fly(0,0,11.9,4);
   probe(false,'Left drawing area on second axis');
   fly(0,-.5,12);probe(true,'Stationary footprint');
   fly(0,0,13,16);fly(0,0,14,4);
   probe(false,'Climbed away');
   fly(0,-.5,15);fly(0,0,16,4,7);
   probe(false,'Chart change');
   fly(0,-.5,17);fly(64,0,18);fly(0,0,19,4);
   probe(false,'Teleport');
   fly(0,-.5,20);fly(0,0,21,0,null);
   probe(false,'Left flight');

   // One stroke ages while a second spot stays under the glider.
   // The sky advances one degree per four game minutes.
   const life=skyDaySeconds*10/1440,frames=round(life*fps);
   if(abs(advanceSky(0,life)*4-10)>1e-5)throw Error('Grass recovery clock');
   const strength=x=>data[((height-2)*width+x*wakeDensity)*4+3];
   fly(0,-.5,22);
   const full=strength(0),idle=map.version;
   fly(0,-.5,22+2*life);
   if(!full||map.version!==idle)throw Error('Idle footprint changed');
   probe(true,'Long hover');
   const start=22+2*life;
   for(let i=1;i<=frames;i++){
    fly(3,-.5,start+i/fps);
    if(i%(frames/4)===0){
     const expected=[1,.84375,.5,.15625,0][4*i/frames];
     if(abs(strength(0)/full-expected)>.01||strength(3)!==full)
      throw Error('Recovery at '+fps+' fps, frame '+i+': '+strength(0)+' / '+strength(3));
    }
   }
   probe(false,'Regrown');
   fly(0,-.5,start+life+.5);
   probe(true,'Fresh pass');
   track({x:0,z:0,y:0},start+life*1.5,3,false);
   if(abs(strength(3)/full-.5)>.01||strength(0)<=strength(3))throw Error('Independent strokes');
   track({x:0,z:0,y:0},start+life*2+1,3,false);
   probe(false,'Recovery during cutaway');
   if(data.some(Boolean))throw Error('Residual pressure after recovery');
   const cleared=map.version;
   fly(1,2,start+life*2+2,4);
   if(map.version!==cleared)throw Error('Uploading a recovered meadow');
  }
  const front=gl.getUniformLocation(program,'windFront'),train=gl.getUniformLocation(program,'windTrain');
  gl.uniform4f(front,.8,.6,2.,1);
  gl.uniform4f(train,26,.6,.3,1);
  function motion(cross,power){
   gl.uniform2f(gl.getUniformLocation(program,'meadowWind'),cross,power);
   probe(false,'Wind profile');
   return Array.from({length:6},(_,kind)=>{
    let sum=0,lo=Infinity,hi=-Infinity;
    for(let i=(4+kind)*9+6;i<points.length;i+=6*9){
     sum+=points[i]**2+points[i+1]**2;
     lo=Math.min(lo,points[i]);hi=Math.max(hi,points[i]);
    }
    if(power&&hi-lo<.02)throw Error('Unmoving wind profile '+kind);
    if(!power&&cross&&lo*cross<=0)throw Error('Crosswind direction lost');
    return Math.sqrt(sum/10);
   });
  }
  const still=motion(0,0),normal=motion(.078,1),gust=motion(.45,1.65);
  motion(-.36,0);
  if(still.some(x=>x!==0)||!normal.every((x,i)=>gust[i]>x))throw Error('Wind strength ignored');
  const [low,fine,head,coarse,clover,pressed]=normal;
  if(!(clover<low&&low*1.5<coarse&&coarse<fine*.85&&head>1.25*fine&&pressed<low))
   throw Error('Grass profiles lost their different responses '+normal);
  // Probe the same wave at successive points on the ground and in the
  // foliage. Fixed world positions must see the echoes travel past them.
  const A=new THREE.Vector4(),B=new THREE.Vector4();
  const weather={windFront:{value:A},windTrain:{value:B}};
  const pos=gl.getUniformLocation(program,'weatherPoint');
  function sample(t,d,quiet=false){
   valleyWind(weather,t,0,quiet);
   gl.uniform4fv(front,A.toArray());gl.uniform4fv(train,B.toArray());
   gl.uniform2f(pos,A.x*d,A.y*d);
   probe(false,'Weather');
   return points.slice(-3);
  }
  gl.uniform2f(gl.getUniformLocation(program,'meadowWind'),0,1);
  const waves=[];
  for(let cycle=0;cycle<6;cycle++){
   const t=26*cycle+6;
   valleyWind(weather,t,0,false);
   const centre=A.z,peak=A.w,delay=B.x/A.speed;
   const head=sample(t,centre),lee=sample(t,centre+47),echo=sample(t+delay,centre);
   const following=sample(t+1,centre+A.speed);
   if(abs(head[0]-peak)>.0001||!head[1]||!head[2]||lee.some(Boolean)||
      abs(echo[0]-peak*B.y)>.001||abs(following[0]-peak)>.0001)throw Error('Broken wind train '+[head,lee,echo,following]);
   if(sample(t,centre,true).some(Boolean))throw Error('Reduced motion');
   for(const lull of [25.1,25.5,25.9]){
    const at=26*cycle+lull;
    valleyWind(weather,at,0,false);
    if(A.w||sample(at,A.z).some(Boolean))throw Error('Wind never rests');
   }
   waves.push([+peak.toFixed(2),+delay.toFixed(2),+A.finish.toFixed(2)]);
  }
  if(new Set(waves.map(w=>w[1])).size<3)throw Error('Repetitive echo timing');
  gl.deleteTexture(tex);gl.deleteBuffer(buffer);gl.deleteProgram(program);
  let err=0;
  for(let i=0;i<points.length-3;i+=9){
   const [x,y,z,u,v,w,a,b,c]=points.subarray(i,i+9);
   err=Math.max(err,Math.hypot(x,y,z),Math.abs(Math.hypot(u,v,w)-.54),Math.abs(Math.hypot(a-u,b-v,c-w)-.46));
  }
  return {err,normal,gust,waves};
 };
 window.woodViews=Object.entries(woodWalks).map(([id,w])=>[w.x,w.s,1.1,4,.09,.14,+id]);
 // A flat field isolates changes of direction or height caused by the
 // tree solver itself. Test a late tile, a small opening and an unload.
 window.checkOpening=()=>{
  const T=THREE,index=standingTimber(T),m=new T.Group(),id=-1;
  const place=(i,x,s)=>({x,s,floor:1,y:1.86,raw:1.86,d:i*.46});
  const way=Array.from({length:81},(_,i)=>place(i,0,i*.46));
  const route={way,index:0,last:80,revision:0};
  m.position.set(0,1,-10);m.updateMatrixWorld();
  index.begin(id);index.add(m,[0,0,0,0,14,0,.52,.18,2,0,0,2,14,0,.52,.18]);index.finish();
  const {cells}=flightCharts.get(id);
  if(!trailObstructed(route,id))throw Error('Missed newly streamed wood');
  if(!forestPass(way,0,80,cells.trees,place,.38))throw Error('Missing detour');
  gradeTrail(way,0,80,way[80].d,1.86);
  route.revision=-1;
  if(trailObstructed(route,id)||way.some((p,i)=>Math.abs(p.y-1.86)>.001||i>40&&p.x))
   throw Error('Climbed or zigzagged out of an open grove');
  index.begin(id);index.finish();
  if(cells.trees.size)throw Error('Stale trunk on unload');
  flightCharts.delete(id);
 };
 window.checkWoods=()=>{
  const v=g.bay,e=g.coast,id=region.id,{cells}=flightCharts.get(id),trees=cells.trees;
  const group=new Set();
  for(const items of trees.values())for(const stem of items)
   if(Math.hypot(stem.x-e.x,stem.s-e.s)<44)group.add(stem);
  if(!group.size)throw Error('No collision survey for '+id);
  let swept=0,near=0;
  for(const p of group){
   const h=(p.hi-p.lo)*.5,y=p.lo+h,x=p.x+h*p.dx,s=p.s+h*p.ds;
   const r=p.r+p.dr*h,hit={t:2};
   sweepStem(p,x-r-2,s,y,2*r+4,0,0,hit,wingRadius);
   if(Math.abs(hit.t*(2*r+4)-(2-wingRadius))>.00001||hit.x>=0)throw Error('Missed trunk '+id);
   hit.t=2;sweepStem(p,x-r-2,s,p.hi+1,2*r+4,0,0,hit,wingRadius);
   if(hit.t<2)throw Error('Invisible wall over tree');
   swept++;
   if(r<.02||near>=12)continue;
   const test={x:x+r+.25,s,y};
   clearPassage(test,{x:x-r-.25,s,y},y);
   if(!test.blocked||test.x>x+r-.001)throw Error('Flight passed through wood '+id);
   near++;
  }
  // Ride the actual interpolant across and out of a planted forest.
  const issues=[],legs=[];
  let run;
  for(const [dx,ds] of [[0,61],[32,19],[-34,11],[7,-39],...Array.from({length:12},(_,i)=>[45*Math.cos(i*.524),45*Math.sin(i*.524)])]){
   const x=e.x+dx,s=e.s+ds,y=e.chart.floorAt(x,s,true,true,true)+.86;
   const q={kind:'letter',site:{kind:'post'},p:{x,s,y},distance:hypot(dx,ds)};
   const path=layFireflyPath(v,e,q),way=path.way,last=way[path.last];
   let a=way[0],i=0,low=0;
   for(let arc=.21;arc<last.arc+.21;arc+=.21){
    const b=trailPoint(path,arc,i),hit={t:2};i=b.i;
    airContact(cells,a.x,a.s,a.y,b.x-a.x,b.s-a.s,b.y-a.y,hit);
    if(hit.kind==='tree'){issues.push({dx,ds,i});break}
    a=b;
   }
   for(const pt of way)if(pt.y-pt.floor<1.8)low++;
   legs.push(Math.round(100*low/way.length));
   if(!run&&low>=.94*way.length)run={q,path};
  }
  const {q,path}=run,r={speed:0,chain:0,number:0};
  const saved=rideMode;rideMode=0;
  q.path=path;v.firefly=q;v.threadFlight=r;
  trailLeg(v,e,q,r);
  const goal=path.way[path.last].arc-2;
  for(let i=0;i<1100&&r.arc<goal;i++){
   const dt=1/30;
   e.age+=dt;
   flyTrail(e,{x:e.x,s:e.s,y:e.y},null,false,1,dt);
   if(e.blocked||!v.threadFlight)throw Error('Ride stopped in '+id+' at '+r.arc+' '+e.contact);
  }
  if(r.arc<goal)throw Error('Ride stalled in '+id);
  v.threadFlight=v.firefly=null;rideMode=saved;
  return {id,swept,near,legs:legs.length,flown:Math.round(r.arc),issues};
 };
 window.checkJoinery=()=>{
  const designs=new Set(),T=window.THREE;
  // Each pier face has two side triangles and a planar cap. The last
  // face must reach one full turn without switching projection axes.
  const supports=facets(T);
  supports.masonry(38);
  supports.drum(318,-1,-284,1.785,1.296,8,'#83717a',10);
  supports.post(316,0,-284,.31,.19,3,'#784444',7);
  const pier=supports.mesh(null).geometry,uv=pier.attributes.bevel;
  for(const [start,n] of [[0,10],[90,7]])for(let j=0;j<n;j++){
   const base=start+9*j;
   for(const [k,side] of [0,0,1,1,0,1].entries()){
    const idx=4*(base+k);
    if(!uv.normalized||uv.array[idx]!==Math.round(255*(j+side)/n)||!uv.array[idx+1])throw Error('Stretched column');
   }
   if(uv.getY(base+6))throw Error('Wrapped cap');
  }
  pier.dispose();
  // Check the actual batched houses, including fences and upper storeys.
  // Glass lights, labels and foliage have their own shaders.
  for(const [id,plan] of postRoads.entries())for(const i of plan.lots.keys()){
   const lot=roadsideLot(T,world.sky,id,i);
   const walls=lot.children.find(m=>m.material===world.sky.rock);
   const tag=id+'/'+i+' '+roadsideName(id,i);
   const finish=walls?.geometry.attributes.masonry;
   if(!finish||finish.count!==walls.geometry.attributes.position.count||finish.array.includes(0))
    throw Error('Unfinished roadside surface at '+tag);
   for(const kind of [19,38,94])if(!finish.array.includes(kind))throw Error('Missing finish '+kind+' at '+tag);
   if(plan.lots[i][4]==='shop'&&(!finish.array.includes(96)||!finish.array.includes(98)))
    throw Error('Unfinished awning at '+tag);
   // Aim through the painted name from flight height, both sides of
   // the drive and above the porch. The ridge, finial and canvas are
   // part of the same batch, even on rotated plots.
   if(['shop','estate'].includes(plan.lots[i][4])){
    const board=lot.children.find(m=>m.userData.letters);
    if(!board)throw Error('Missing nameboard at '+tag);
    lot.updateMatrixWorld(true);
    board.geometry.computeBoundingBox();
    const {min:lo,max:hi}=board.geometry.boundingBox;
    for(const [x,h] of [[0,1.6],[-5,2.5],[5,2.5],[0,10]]){
     const eye=lot.localToWorld(new T.Vector3(x,h,hi.z+5));
     for(const u of [.14,.5,.86])for(const v of [.25,.5,.75]){
      const target=board.localToWorld(new T.Vector3(mix(lo.x,hi.x,u),mix(lo.y,hi.y,v),hi.z));
      const ray=new T.Raycaster(eye,target.clone().sub(eye).normalize(),0,eye.distanceTo(target));
      if(ray.intersectObject(walls).length)throw Error('Obstructed nameboard at '+tag+' from '+[x,h]);
     }
    }
   }
   walls.geometry.dispose();
  }
  for(const seed of [0,1,2,3]){
   const b=facets(T,true),shop=shopPieces(b,seed,'#934328');
   for(const side of [-1,1]){
    shop.bureau(side*2,0,0,1.22,1.63,6.2,1);
    shop.bureau(side*4,0,0,1.04,1.18,3.85,2);
    shop.bureau(side*6,0,0,.86,1.28,1.02,3);
   }
   goods(b,b,2,1.63,0,1,0,1);
   shop.lamp(0,2.9,0,4,6);
   b.masonry(19);
   b.glass(0,1,0,.2,.28,.4,'#fff0ac',8);
   b.box(0,0,0,1,1,1,'#664422');
   const geo=b.mesh(null).geometry,{masonry,bevel,position}=geo.attributes;
   if(!position.array.every(Number.isFinite)||position.count!==bevel.count||
    masonry.count!==position.count||masonry.getX(masonry.count-1)!==19)throw Error('Invalid fixture batch');
   if(masonry.array.includes(21))throw Error('Repeated drawer sheet');
   for(const kind of [22,46,86,87,89])if(!masonry.array.includes(kind))throw Error('Missing finish '+kind);
   for(let i=0;i<masonry.count;i++)if(masonry.getX(i)===46){
    const [u,v]=bevel.array.subarray(4*i,4*i+2);
    designs.add((u>=128?1:0)+(v>=128?2:0));
   }
   geo.dispose();
  }
  return designs.size;
 };
 window.bank=([x,s,alt,deg,dip,night=.132,id=0,phase=45])=>{
  if(!g.bay||region.id!==id)bayStart(true,id);
  controls.reset();
  const v=g.bay,e=g.coast,y=localGround(id,x,s)+alt,heading=deg*PI/180;
  Object.assign(v,{launched:true,say:null,quest:null,pin:null,pilot:null,phase});
  Object.assign(e,{x,s,y,target:y,heading,speed:0,vertical:0,attitude:null,aimPitch:0,look:0,
    viewpoint:{x,s,y,tilt:-dip},age:11,coach:null});
  time=48;g.N=night;syncWilds(e);
  for(let i=0;i<24;i++)e.chart.update(e);
  for(let i=0;i<4;i++)draw();
  if(window.shore){
   for(let i=0;i<150&&world.sky.terrain.uniforms.apron.value>0;i++)draw();
   if(world.sky.terrain.uniforms.apron.value>0)throw Error('Unfinished coastal tiles');
  }
  const {renderer,scene}=world,info=renderer.info;
  // Production spreads the wood over several frames as we approach.
  if(id===0&&bellsongPlot(x,s)){
   for(let i=0;i<160&&!scene.getObjectByName('Bellsong Wood');i++)draw();
   const beds=[],outer=[];
   scene.traverse(m=>{
    if(m.name==='Bellsong grass')beds.push(m);
    if(m.name==='Bellsong grass outer')outer.push(m);
   });
   if(beds.length!==3||!beds.some(m=>m.geometry.instanceCount))throw Error('Missing Bellsong grass');
   for(const {geometry:geo} of beds)
    if(geo.attributes.position.count*9!==geo.index.count*5)throw Error('Unbent Bellsong grass');
   if(outer.length!==2||outer.some(({geometry:g})=>g.attributes.position.count*3!==g.index.count*5))
    throw Error('Missing outer grass in Bellsong');
   for(const {geometry:g} of [...beds,...outer])
    if(g.instanceCount>g.attributes.place.count)throw Error('Bellsong patch capacity exceeded');
  }
  info.autoReset=false;info.reset();draw();
  const tri=info.render.triangles,calls=info.render.calls;
  info.autoReset=true;
  const instances=name=>scene.getObjectByName('Garden '+name).geometry.instanceCount;
  const meadow=name=>instances(name)+(scene.getObjectByName('Garden '+name+' outer')?.geometry.instanceCount||0);
  return {id,x,s,y,tri,calls,shrubs:instances('shrubs'),shoots:instances('shoots'),grass:meadow('meadow4'),
   fine:meadow('meadow5'),flowers:instances('florets')+instances('flowers'),gl:renderer.getContext().getError()};
 };
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const mobile=!!process.env.MOBILE,errors=[];
  const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1168,height:704},hasTouch:mobile,isMobile:mobile,offline:true});
  const html=process.env.BASE?fs.readFileSync(process.env.BASE,'utf8'):require('../sunwake/build.cjs');
  const body=html.replace('return {resize,draw,locate};','return {resize,draw,locate,renderer,scene,sky};')
    .replace('resize();frame=requestAnimationFrame(tick);',()=> '('+rig.toString()+')();');
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-530))});
  await p.route('https://wren.test/',r=>r.fulfill({contentType:'text/html',body}));
  await p.goto('https://wren.test/');await p.evaluate(()=>window.ready);
  await p.click('#go');
  if(await p.locator('#firstPost[open]').count())await p.click('#postSkip');
  await p.addStyleTag({content:'#sunwakeApp > :not(#world):not(#view){visibility:hidden!important}#world{visibility:visible!important}#chart{display:none!important}*{transition:none!important}'});
  fs.mkdirSync('output',{recursive:true});
  // Survey coordinates, height above local terrain, bearing, dip, time and zone.
  const joinery=process.argv[2]==='joinery',verge=process.argv[2]==='verge';
  if(joinery)assert.equal(await p.evaluate(()=>checkJoinery()),4);
  if(verge){
   const {err,normal,gust,waves}=await p.evaluate(()=>checkBend());
   assert(err<.00001,'Wind must bend the grass at fixed segment lengths');
   console.log('Wind peak, echo delay, calm onset',waves);
   console.log('RMS tip offset in blade lengths',normal.map((x,i)=>x.toFixed(3)+' / '+gust[i].toFixed(3)));
  }
  const organs=process.argv[2]==='organs';
  const bridges=process.argv[2]==='bridges';
  const courts=process.argv[2]==='courts',checked=new Set();
  const woods=process.argv[2]==='woods';
  if(woods)await p.evaluate(()=>checkOpening());
  const shore=process.argv[2]==='shore';
  if(shore)await p.evaluate(()=>window.shore=true);
  const views=process.env.POSES?JSON.parse(process.env.POSES):bridges?[
   // Marigold from each bank and the water, then the pier, the inside
   // of the harbour bend and the highest approach in the snow.
   [-28,-98,2.7,126,.43,.18,6],[-10.53,-120.37,4,-14.58,.52,.16,6],
   [-31,-108,4,75,.25,.16,6],[-19,-107,4,-156.8,.52,.16,0],
   [-325,245.17,4,-147.73,.52,.16,0],[257,192,4,-66.8,.52,.16,2]
  ]:courts?[
   [-193.33,174.18,1.57,140,.235,.13,6],[-193.33,174.18,1.57,140,.235,.96,6],
   [-187,188,6.5,165,.33,.17,6],[10,267,33,38,.11,.91,0],
   [91,196,9,87,.09,.14,1],[53,299,18,126,.12,.17,2],
   ...[3,4,5,7,8,9].map(id=>[0,0,11,0,.2,.15,id])
  ]:woods?
   await p.evaluate(()=>woodViews):shore?[
   [-83,-317,6,92,.065,.14,6],[-72,-319,8,108,.11,.14,6],
   [-60,-318,6,96,.085,.14,6],[-55,-343,16,124,.45,.14,6]
  ]:organs?[
   [-61,-85,17,6,.01,.11,6],[-65,-84,18,11,.03,.96,6,174],
   [-346,56,15,0,-.04,.21,1],[-356,410,24,0,-.04,.11,2],
   [-66,-484,17,0,0,.24,3],[-206,36,17,0,0,.77,5,212],[44,-484,17,0,0,.22,9],
   [-60,-45,11,61,.39,.14,6],[-53,-45,11,73,.22,.14,6],
   [-46,-40,10.84,68,.01,.14,6],[-47,-35,10.45,118,.07,.94,6]
  ]:verge?[
   [114,349,1.33,18,.31,.18,6],[116,362,2.5,17,.8,.17,6],
   [109,361,2.9,221,.64,.154,6],[112,360,5,22,1.14,.15,6],[-43,395,2.6,8,.32,.16,0]
  ]:joinery?[
   // Sunflower Bank in daylight and at night, then both faces of the Blue Basket.
   [316,-284,3,96,.24,.132,6],[318,-284,2.4,106,.14,.84,6],
   [320,-285,3.6,97,.485,.14,6],[328,-284,2.61,145,.18,.164,6],
   [109.64,390.87,2.5,-134,.12,.132,6],[109.64,390.87,2.5,44,.12,.132,6]
  ]:[
   [-21,-96,7.04,197,.315],[-21,-99,1.57,197,.305],[-22,-101,1.4,197,.36],
   [-21,-96,5.25,197,.23],[-21,-96,7.04,197,.315,.84],
   // Low over Whalesong, then cross the sunlit ridge in Marigold.
   [222,187,4.14,126,.84],[-22,188,6,48,.55,.132,6],
   [-22,188,1.7,48,.85,.132,6],[-22,188,10,48,.7,.132,6]
  ];
  for(const [i,pose] of views.entries()){
   const result=await p.evaluate(a=>bank(a),pose);
   if(courts&&!checked.has(result.id)){
    result.lamps=await p.evaluate(()=>checkCourts());
    checked.add(result.id);
   }
   if(woods){
    const check=await p.evaluate(()=>checkWoods());
    console.log(JSON.stringify(check));
    if(check.issues.length||!check.near)process.exitCode=1;
    assert.deepEqual(errors,[]);continue;
   }
   if(shore&&i===0){
    const counts=await p.evaluate(()=>checkCoast());
    console.log('Coastal grass patches',counts);
    const [base,wide,low,again]=counts;
    assert(wide>base&&low<base&&again===wide,'Field distance must change the drawn plants');
   }
   if(organs)result.site=await p.evaluate(()=>checkOrgan());
   console.log(JSON.stringify(result));
   assert.deepEqual(errors,[]);assert(!result.gl&&result.tri>10000);
   if(!process.env.POSES&&joinery&&(i===2||i===3))
    assert(result.grass&&result.fine&&result.flowers,'Bare station banks');
   if(!process.env.POSES&&verge&&i===0){
    console.log('Stable meadow',await p.evaluate(()=>steadyMeadow()));
    const {wear,shoulders}=await p.evaluate(()=>checkVerge());
    assert(shoulders&&result.grass&&result.fine,'Missing individual verge blades');
    assert(wear[0]===1&&wear.at(-1)===0&&wear.filter(v=>v>0&&v<1).length>=3&&
     wear.every((v,j)=>!j||v<=wear[j-1]),'Missing gradual transition along the Blue Basket approach '+wear);
   }
   if(!process.env.POSES&&!joinery&&!verge&&!organs&&!shore&&!courts&&!bridges){
    if(i<5)assert(result.shrubs>0&&result.shoots>0,'Missing bank detail');
    else{
     assert(result.grass&&result.flowers,'Missing meadow or flowers');
     if(pose[2]<7)assert(result.fine,'Missing close grass');
    }
   }
   if(courts&&i>=6)continue;
   const prefix=(joinery||verge||organs||shore||courts||bridges)&&mobile?process.argv[2]+'-touch':process.argv[2]||'bank';
   await p.screenshot({path:'output/'+prefix+'-'+i+'.jpg',quality:95});
  }
  if(courts&&!process.env.POSES)assert.equal(checked.size,10);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
