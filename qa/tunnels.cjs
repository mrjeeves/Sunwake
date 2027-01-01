// Same survey, camera and clock for the archived release and the working game.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
function fixture(){
 const next=requestAnimationFrame;window.requestAnimationFrame=f=>f===tick?0:next(f);
 sound=false;resize();draw();
 window.ready=Promise.all(booksOfPaint.map(i=>i.decode()));
 // Also test the stretches between the photographed portals. One track
 // can run in daylight right next to (or on top of) another tunnel.
 window.checkRailTerrain=()=>{
  const grid=new Map(),pts=railway.points;
  const height=(x,s)=>{
   const k=x+s*65536;
   if(!grid.has(k))grid.set(k,railway.hills.surface(x,s,worldGround(x,s)));
   return grid.get(k);
  };
  let total=0;
  for(let i=0;i<pts.length;i++){
   const p=pts[i];
   if(!!p.bore!==!!pts[i-1]?.bore||!!p.bore!==!!pts[i+1]?.bore)continue;
   const r=railway.at(p.distance);
   for(const u of [-1.8,0,1.8]){
    const X=r.x-u*r.sn,S=r.s+u*r.c,x=2*floor(X/2),s=2*floor(S/2);
    // Split cells at the retaining wall need the mesh ray test below.
    if(railway.hills.mouth(x,s))continue;
    const h=landHeight(height(x,s),height(x+2,s),height(x,s+2),height(x+2,s+2),(X-x)/2,(S-s)/2);
    if(!Number.isFinite(h)||(p.bore?h-p.y<5.1:h>p.y+.1))
     throw Error('Rail terrain clearance '+[i,X,S,u,p.y,h,!!p.bore]);
    total++;
   }
  }
  return total;
 };
 window.sites=id=>{
  const pts=railway.points;
  return pts.flatMap((p,i)=>{
   const start=p.bore&&!pts[i-1].bore,end=!p.bore&&pts[i-1]?.bore;
   if(!start&&!end)return [];
   const pos=localPosition(p,id);
   if(abs(pos.x)>570||abs(pos.s)>664)return [];
   const sign=start?1:-1,axis=railway.at(p.distance);
   return [{i,sign,x:round(pos.x),s:round(pos.s),h:round(p.y),bearing:round(atan2(sign*axis.c,sign*axis.sn)*180/PI+360)%360}];
  });
 };
 window.shoot=(id,gate,view,cab)=>{
  if(g.bay?.region.id!==id)bayStart(true,id);
  const {i,sign}=gate;
  // The archived build predates the shared post dimensions.
  const d=i==null?railStops[id].distance+sign*(express.mouth??17.7):railway.points[i].distance;
  const pos=(offset,h,z)=>{
   const p=railway.at(d+sign*offset),local=localPosition(p);
   return {x:local.x-p.sn*z*sign,s:local.s+p.c*z*sign,y:p.y+h};
  };
  const [u,h,z,focus,y,light=.135,engine=-190]=view;
  railClock=railway.timeAt(cab?railStops[id].distance-10:d+engine);timetableAt=undefined;
  const driver=coachPose(0,0);
  const carPoint=([x,y,z])=>railFrame(driver,x,z,y-express.centre);
  const at=cab?carPoint(cab[0]):pos(u,h,z),to=cab?carPoint(cab[1]):pos(focus,y,0),e=g.coast;
  const heading=atan2(to.x-at.x,to.s-at.s),pitch=atan2(to.y-at.y,hypot(to.x-at.x,to.s-at.s));
  Object.assign(g.bay,{launched:true,say:null,pilot:null,quest:null,pin:null,trainView:null,phase:15});
  Object.assign(e,at,{target:at.y,heading,viewpoint:{...at,tilt:pitch},speed:0,vertical:0,aimPitch:0,heldPitch:0,age:11,look:0,turn:0,yaw:0,coach:null,attitude:null});
  g.N=light;time=6;syncWilds(e);
  for(let j=0;j<24;j++)e.chart.update(e);
  for(let j=0;j<4;j++)draw();
  const {renderer,camera,scene,lightPass,glider,family,clipRange}=world.inspect();
  // A ray through the opening doesn't test the pilot's terrain sampler,
  // the swept wing or the trunks added by the streaming renderer.
  for(const h of [1.55,2.52])for(const z of [-.65,0,.65]){
   const end=i==null?express.postEnd-express.mouth+1:9;
   for(const dir of [1,-1]){
    for(let x=-2;x<end;x+=.33){
     const a=pos(x,h,z),b=pos(x+.33,h,z);
     const from=dir>0?a:b,to=dir>0?b:a,pilot={...to,chart:e.chart};
     const y=clearPassage(pilot,from,to.y,true);
     if(pilot.blocked||abs(y-to.y)>.001){
      throw Error('Flight blocked '+JSON.stringify({id,i,sign,h,z,x,dir,from,kind:pilot.contact,ground:e.chart.floorAt(to.x,to.s,true,true)}));
     }
    }
   }
  }
  if(i==null){
   const start=pos(3,2,0);
   for(const [h,z] of [[5,0],[2,2],[2,-2]]){
    const pilot={...pos(3,h,z),chart:e.chart};
    clearPassage(pilot,start,pilot.y,true);
    if(!pilot.blocked)throw Error('Missing tunnel wall '+[id,sign,h,z]);
   }
   if(e.chart.floorAt(start.x,start.s,true,true,false,start.y+10)<start.y+1)
    throw Error('Missing tunnel roof '+[id,sign]);
  }
  // Test the rendered masonry along both flanks of the train and over
  // the stack. A flight shell can be open even if the visual mesh isn't.
  const walls=[];
  if(i==null)walls.push(...family.crossings[0].children.filter(m=>m.isMesh&&!m.geometry.isInstancedBufferGeometry));
  scene.traverseVisible(m=>{if(m.userData.boreTest)walls.push(m)});
  if(!walls.length)throw Error('No rail meshes');
  const land=[];
  scene.traverseVisible(m=>{
   if(!m.geometry?.attributes.wideSlope||!m.layers.test(camera.layers))return;
   const box=new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position).applyMatrix4(m.matrixWorld);
   if(box.distanceToPoint(new THREE.Vector3(at.x,at.y,-at.s))<60)land.push(m);
  });
  let cover=0;
  const sections=new Map();
  for(const part of window.baseline?walls.flatMap(m=>m.children):land){
   const a=part.geometry?.attributes;
   if(!a?.climate)continue;
   for(const key of ['position','normal','color','meadow','climate',...(window.baseline?[]:['wideSlope'])]){
    if(!a[key].array.every(Number.isFinite))throw Error('Invalid tunnel hillside '+key+' at '+[id,i]);
   }
   if(a.wideSlope)for(let k=0;k<a.position.count;k++){
    const key=[a.position.getX(k)+part.matrixWorld.elements[12],a.position.getY(k),a.position.getZ(k)+part.matrixWorld.elements[14]].join(',');
    const shade=[a.normal,a.wideSlope,a.climate].flatMap(p=>Array.from(p.array.subarray(k*p.itemSize,(k+1)*p.itemSize)));
    const seam=sections.get(key);
    if(seam&&shade.some((v,l)=>abs(v-seam[l])>1e-5))throw Error('Split lighting on tunnel roof '+key);
    sections.set(key,shade);
   }
   cover+=a.position.count;
  }
  if(i!=null&&!cover)throw Error('Missing tunnel hillside');
  const ray=new THREE.Raycaster();
  const vec=p=>new THREE.Vector3(p.x,p.y,-p.s);
  if(i!=null&&!window.baseline){
   // Cast against the visible landscape, including both sides of a
   // streamed tile seam. A second hit below the hill would be a trench.
   if(walls.some(w=>w.children.some(m=>m.geometry?.attributes.climate)))
    throw Error('Separate rail roof still attached');
   const axis=railway.at(d);
   const down=new THREE.Vector3(0,-1,0);
   for(const u of [.002,2.37,5.83,10.71,17.13])for(let z=-11.91;z<12;z+=.47){
    const a=pos(u<.01?0:u,90,z);
    if(u<.01){a.x+=u*axis.c*sign;a.s+=u*axis.sn*sign}
    ray.set(vec(a),down);ray.far=110;
    const hits=ray.intersectObjects(land,false);
    const h=hits[0]?.point.y;
    if(!hits.length||abs(h-hits.at(-1).point.y)>.002)
     throw Error('Broken terrain at '+[id,i,u,z,h,hits.at(-1)?.point.y]);
    if(abs(z)<2.28&&h<a.y-90+5.1)
     throw Error('Exposed vault '+[id,i,u,z,h]);
    if(u<.01&&abs(z)<4.96&&abs(h-axis.y-tunnelLip(abs(z)))>.09)
     throw Error('Gap over portal '+[id,i,z,h,axis.y+tunnelLip(abs(z))]+' '+JSON.stringify(['a','b','c'].map(k=>{
      const hit=hits[0],v=new THREE.Vector3().fromBufferAttribute(hit.object.geometry.attributes.position,hit.face[k]).applyMatrix4(hit.object.matrixWorld);
      const x=v.x-a.x,s=-v.z-a.s;
      return [u+sign*(axis.c*x+axis.sn*s),z+sign*(axis.c*s-axis.sn*x),v.y-axis.y];
     })));
   }
  }
  if(i==null&&express.postEnd!=null){
   // A clear arch alone doesn't prove that its two rails meet the
   // streamed track. Sample the actual steel tops across both joints.
   for(const side of [-1,1])for(let k=-12;k<=12;k++){
    const offset=express.postEnd-express.mouth+k*.25+.015;
    const a=pos(offset,.25,side*express.gauge);
    ray.set(vec(a),new THREE.Vector3(0,-1,0));ray.far=.31;
    const top=ray.intersectObjects(walls,false)[0];
    if(!top||abs(top.distance-.25)>.012)throw Error('Broken rail '+[id,sign,side,offset,top?.distance]);
   }
  }
  for(const [z,h] of [[-1.075,1.91],[1.075,1.91],[0,3.24]]){
   for(let j=-1;j<(i==null?14:10);j++){
    const a=vec(pos(j,h,z)),dir=vec(pos(j+1,h,z)).sub(a);
    ray.far=dir.length();ray.set(a,dir.normalize());
    const hit=ray.intersectObjects(walls.concat(land),false)[0];
    if(hit){
     const m=hit.object,attr=m.geometry.attributes;
     const corners=['a','b','c'].map(k=>new THREE.Vector3().fromBufferAttribute(attr.position,hit.face[k]).toArray().map(x=>x.toFixed(2)));
     throw Error('Blocked track '+[id,i,j,z,h]+': '+JSON.stringify({corners,paint:attr.masonry?.getX(hit.face.a)}));
    }
   }
  }
  const lens=camera.clone();lens.position.set(at.x,at.y,-at.s);
  if(cab){lens.near=.027;lens.updateProjectionMatrix()}
  lens.lookAt(to.x,to.y,-to.s);lens.updateMatrixWorld(true);
  const visible=glider.fuselage.visible;glider.fuselage.visible=false;
  if(cab){
   let driverVisible=false;
   scene.traverseVisible(obj=>{
    const attrs=obj.geometry?.attributes;
    if(!attrs?.sole)return;
    for(let i=0;i<obj.geometry.instanceCount;i++){
     for(const a of ['foot','pose','act','sole']){
      const v=new THREE.Vector4().fromBufferAttribute(attrs[a],i);
      if(!v.toArray().every(Number.isFinite))throw Error('Invalid '+a+' on train');
     }
     if(attrs.act.getX(i)===4&&attrs.pattern.getX(i)===1)driverVisible=true;
    }
   });
   if(!driverVisible)throw Error('Driver absent');
  }
  // The photo camera has its own projection and near plane. Project the
  // fixtures from that lens before compositing against its depth buffer.
  const before=clipRange.clone();
  clipRange.set(lens.near,lens.far);
  lightPass.prepare(scene,lens,null);
  lightPass.render(scene,lens);
  clipRange.copy(before);
  const url=renderer.domElement.toDataURL('image/jpeg',.95);
  glider.fuselage.visible=visible;
  const gl=renderer.getContext().getError();
  const triangles=walls.reduce((sum,m)=>sum+m.geometry.attributes.position.count/3,0);
  return {url,gl,triangles,meshes:walls.length};
 };
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const mobile=!!process.env.MOBILE;
  const p=await b.newPage({offline:true,viewport:mobile?{width:844,height:390}:{width:1100,height:670},isMobile:mobile,hasTouch:mobile});
  const errors=[];
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  p.on('console',m=>{if(m.type()==='error'&&/shader|webgl/i.test(m.text()))errors.push(m.text().slice(0,260))});
  const src=process.env.BASE?fs.readFileSync('Sunwake.html','utf8'):require('../sunwake/build.cjs');
  const body=src.replace('return {resize,draw,locate};','return {resize,draw,locate,inspect:()=>({renderer,camera,scene,lightPass,glider,family,clipRange:U.clipRange.value})};')
   .replace('tunnels.cap(m);','tunnels.cap(m);m.userData.boreTest=true;')
   .replace('resize();frame=requestAnimationFrame(tick);',()=> 'window.baseline='+!!process.env.BASE+';('+fixture.toString()+')();');
  await p.route('https://rail.test/',r=>r.fulfill({contentType:'text/html',body}));await p.goto('https://rail.test/');await p.evaluate(()=>window.ready);
  const label=process.argv[2]||'rail';
  if(!process.env.BASE&&process.env.GATE==='all')
   console.log(await p.evaluate(()=>checkRailTerrain()),'railway terrain probes passed');
  fs.mkdirSync('output/Sunwake-review',{recursive:true});
  const views={mouth:[-10,3.35,-3,0,2.45],dusk:[-12,5,3,0,2.3,.72],vault:[3.4,1.54,.04,13,2.05],train:[-12,2.1,1.8,1,2,.1,-1],post:[-10,2.77,-.82,0,2.34],back:[-10,2.77,.82,0,2.34],exit:[4,1.65,.5,-4,1.87],
   ridge:[-27,24,5,15,7,.18],slope:[-14,16,5,9,10,.19],crest:[12,34,-14,16,8,.19],bend:[-20,16,13,8,12,.21],
   approach:[15,4.6,2.55,7.9,1.4,.26,-110],departure:[16,5.85,2.85,8,1.5,.24,-5]};
  const cab={
   cab:[[-1.91,2.17,-.71],[-.7,1.85,.16]],
   side:[[-1.84,1.97,-1.53],[-1.23,1.91,.23]],
   lookout:[[-1.01,2.11,.47],[4,2.38,.51]],
   engine:[[4.8,3.03,-4.55],[.15,1.53,0]]
  };
  for(const id of (process.env.ZONES||'0').split(',').map(Number)){
   const all=await p.evaluate(id=>sites(id),id);
   console.log('region',id,all.length,'portals');
   if(process.env.SITES)console.log(JSON.stringify(all));
   const gates=process.env.GATE==='all'?all.map((_,i)=>i):(process.env.GATE||'0').split(',');
   for(const site of gates)for(const key of (process.env.VIEWS||Object.keys(views).join(',')).split(',')){
    const gate=key==='post'||cab[key]?{sign:1}:['back','approach','departure'].includes(key)?{sign:-1}:all[+site];
    assert(gate);
    const result=await p.evaluate(args=>shoot(...args),[id,gate,views[key]||views.post,cab[key]]).catch(err=>{
     if(process.env.GATE!=='all')throw err;
     console.error('region',id,'gate',site,err.message.split('\n')[0]);process.exitCode=1;
    });
    if(!result)continue;
    assert.equal(result.gl,0);assert.deepEqual(errors,[]);
    if(process.env.STATS)console.log(key,result.meshes,'meshes',result.triangles,'triangles');
    const prefix=label+'-'+id+(gates.length>1?'-'+site:'');
    if(!process.env.NO_SHOTS)fs.writeFileSync('output/Sunwake-review/'+prefix+'-'+key+'.jpg',Buffer.from(result.url.split(',')[1],'base64'));
   }
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err.stack.slice(0,800));process.exitCode=1});
