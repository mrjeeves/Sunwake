// Only the AMS page has a room port. The public game stays self-contained.
// Peers are guests in the same survey coordinates, never save authorities.
const roomFlight=(()=>{
 const api=window.ams,available=!!(api?.on&&api?.send);
 const crewButton=$('#wingmates'),peers=new Map();
 const names=['Clover','Poppy','Flint','Kite','Teal','Mochi','Sunny','Sora','Fig','Pipkin','Lark','Fern'];
 const colors=['#80ffef','#ffa9c7','#ffdc86','#d5baff','#92d5ff','#fff5ba'];
 const id=Math.floor(Math.random()*65536);
 // An AMS seat keeps its colour and call sign across a repaired channel.
 const callSign=seat=>[...seat].reduce((h,c)=>(h*31+c.charCodeAt(0))&65535,7);
 const now=()=>performance.now()*.001;
 const wrap=x=>atan2(sin(x),cos(x));
 let active=false,clock=0,sequence=0,wave=0,partyTime=0,lastZone=-1;
 let legacy=false;
 const drop=available&&typeof api.sendTo==='function'?dropInFlight(api,peers,refresh,sendPose,ingest,now):null;
 // AMS owns chat, mic permissions, PTT, playback and audience selection.
 // This is local scene data only. No additions to the gameplay protocol.
 const radio=drop&&typeof api.social?.setScene==='function'?flightRadio():null;
 function flightRadio(){
  const radius=320,voices=new Map();
  let me=null,joined=false,speaking=false,published=false,next=0;
  const point=(p,y)=>[p.x*chartMetres,y*chartMetres,p.s*chartMetres];
  const ready=()=>me&&active&&(drop.current?drop.ready&&drop.current.me===me:legacy);
  function clear(){
   if(!published)return;
   published=false;
   api.social.setScene(null);
  }
  function update(force=false){
   if(!ready()||document.hidden||mode!=='fly'||!g.bay||!g.coast)return clear();
   const t=now();
   if(!force&&published&&t<next)return;
   // Paused pilots still exchange poses. Use the last accepted position
   // because rendering and its interpolator stop while a menu is open.
   const players=[];
   for(const [id,p] of peers){
    if(!voices.has(id)||!p.goal||t-p.seen>1.5)continue;
    players.push({id,position:point(p.goal,p.goal.y)});
   }
   const e=g.coast;
   next=t+(joined?.095:.45);
   published=true;
   api.social.setScene({position:point(surveyPosition(e),e.y),radius,players});
  }
  function paint(){
   const live=ready()&&joined;
   crewButton.classList.toggle('onAir',!!(live&&speaking));
   const info=$('#crewRadio');
   if(!info)return;
   info.hidden=!ready();
   info.textContent=(live?(speaking?'You’re speaking. ':'Voice joined. '):'')+
    'Open Game chat in AMS to message your crew or '+(live?'use Hold to talk.':'join voice muted.')+
    ' Nearby fades out at '+radius+' m.';
   for(const btn of document.querySelectorAll('#options [data-pilot]')){
    const talking=!!(live&&voices.get(btn.dataset.pilot)?.speaking);
    btn.classList.toggle('onAir',talking);
    btn.setAttribute('aria-label',btn.textContent+(talking?' · Speaking':''));
   }
  }
  api.on('social',state=>{
   // AMS can replay social and session in either order. Changing the
   // scene can itself trigger social, so throttle updates on speech.
   const changed=me!==state?.me||joined!==!!state?.joined;
   me=state?.me||null;joined=!!state?.joined;speaking=!!state?.speaking;
   voices.clear();
   for(const p of state?.players||[])if(p.id!==me&&p.ready)voices.set(p.id,p);
   update(changed);paint();
  });
  document.addEventListener('visibilitychange',()=>update(true));
  window.addEventListener('pagehide',clear);
  return {update,paint,clear,talking:id=>joined&&voices.get(id)?.speaking};
 }
 function refresh(reset=false){
  if(drop?.current)legacy=false;
  active=!!drop?.current||legacy;
  if(reset){peers.clear();partyTime=wave=clock=0;lastZone=-1}
  radio?.update(true);radio?.paint();
  sync();
 }
 function sync(){
  crewButton.hidden=!active||!g?.bay||mode!=='fly';
  const text='✈  '+(peers.size+1);
  if(crewButton.textContent!==text)crewButton.textContent=text;
 }
 function ingest(msg){
  const who=msg?.from,data=msg?.data;
  if(!active||typeof who!=='string'||!who||who.length>180||!Array.isArray(data)||data.length!==12||!data.every(Number.isFinite))return;
  const [v,seq,colour,zone,x,s,y,heading,pitch,bank,glow,flag]=data;
  if(v!==1||![seq,colour,zone].every(Number.isSafeInteger)||zone<0||zone>9||colour<0||colour>65535||seq<0||
     abs(x)>12000||abs(s)>12000||y<0||y>90||abs(pitch)>2||abs(heading)>3.15||abs(bank)>3.15||glow<0||glow>1||flag<0||flag>2)return;
  const key=drop?.current?callSign(who):colour;
  let peer=peers.get(who);
  if(!peer&&peers.size>=5)return;
  const t=now();
  if(peer&&peer.key===key&&seq<=peer.seq&&t-peer.seen<3)return;
  const next={x,s,y,heading,pitch,bank};
  if(!peer||peer.key!==key||t-peer.seen>1.2||hypot(peer.x-x,peer.s-s,peer.y-y)>16){
   peer={key,name:names[key%names.length],ink:colors[key%colors.length],...next};
   peers.set(who,peer);sync();
  }
  const prev=peer.goal,span=clamp(t-(peer.seen??t),.066,.32);
  peer.velocity=prev?{x:clamp((x-prev.x)/span,-12,12),s:clamp((s-prev.s)/span,-12,12),y:clamp((y-prev.y)/span,-8,8)}:{x:0,y:0,s:0};
  if(flag&&flag!==peer.flag)peer.event=t;
  Object.assign(peer,{seq,zone,goal:next,seen:t,glow,flag});
 }
 if(available){
  // Opt in on shells that can offer a return after the old frame closed.
  // The room number and the decision to reconnect stay in AMS.
  if(drop&&typeof api.rememberRoom==='function')api.rememberRoom();
  api.on('message',m=>{if(drop?.current){if(m)drop.message(m)}else if(legacy)ingest(m)});
  api.on('state',s=>{
   if(drop?.current)return;
   legacy=!!s?.connected;
   refresh(!legacy);
  });
  api.on('error',()=>{
   if(drop?.current)drop.error();
   else if(g?.bay)flyReceipt(g.bay,'Check the AMS room',false);
  });
  if(drop){
   // Replay may arrive while the title and WebGL scene are initializing.
   // Remain reachable even when a menu has stopped requestAnimationFrame.
   api.on('session',s=>queueMicrotask(()=>{
    if(world===undefined&&s?.id)openSky();
    drop.session(s);
   }));
   setInterval(()=>{drop.poll();radio?.update()},500);
  }
 }
 function step(dt){
  if(!active||drop?.current&&!drop.ready)return;
  const t=now(),e=g.coast,v=g.bay,here=surveyPosition(e);
  if(lastZone!==region.id){partyTime=0;lastZone=region.id}
  let alongside=false;
  for(const [who,p] of peers){
   const age=t-p.seen;
   if(age>5){peers.delete(who);sync();continue}
   const f=1-exp(-16*dt);
   for(const key of ['x','s','y'])p[key]=mix(p[key],p.goal[key]+p.velocity[key]*min(.175,age+.04),f);
   for(const key of ['heading','pitch','bank'])p[key]+=wrap(p.goal[key]-p[key])*f;
   const dist=hypot(p.x-here.x,p.s-here.s,p.y-e.y);
   if(age<.6&&dist<5&&e.speed>7&&cos(p.heading-e.heading)>.8&&hypot(p.velocity.x,p.velocity.s)>1)alongside=true;
  }
  partyTime=alongside?partyTime+dt:max(0,partyTime-dt*1.6);
  if(partyTime>4&&!v.log.pair){
   v.log.pair=true;g.score=v.log.spark+=25;score();storeBay();
   v.stampAt=e.age;v.prize={at:e.age,title:'Wing to wing',label:'Formation seal  ·  '+region.short,bonus:25};bell(9);
  }
  clock-=dt;
  if(clock>0)return;
  clock+=.1;sync();sendPose();
 }
 function sendPose(){
  if(!g.bay||!g.coast||!active||drop?.current&&!drop.ready)return;
  const t=now(),e=g.coast,v=g.bay,here=surveyPosition(e);
  const pose=e.attitude,round3=n=>round(n*1000)/1000;
  const key=drop?.current?callSign(drop.current.me):id;
  const packet=[1,++sequence,key,region.id,here.x,here.s,e.y,wrap(e.heading),pose?.pitch||0,wrap((pose?.roll||0)+(pose?.lean||0)),g.slip||0,t<wave?1:hasPrize(v,e)?2:0].map(round3);
  if(drop?.current)drop.broadcast(packet);
  else try{api.send(packet)}catch{clock=1}
  radio?.update();
 }
 return {peers,step,sync,available,drop,radio,get active(){return active},wave(){wave=now()+2.4;drop?.wave()},
  get name(){return names[(drop?.current?callSign(drop.current.me):id)%names.length]},get time(){return now()}};
})();
// Try a short fan behind the leader. Test the same swept walls used for
// manual flight, so a nearby window, roof or ledge can't swallow a guest.
function joinAnchor(e,anchor,seat=1){
 const [X,S,Y,a]=anchor,dx=sin(a),ds=cos(a);
 e.chart.update({x:X,s:S,y:Y});
 const walls=flightCharts.get(region.id)?.cells.get(roomCell(X,S))||[];
 for(let k=0;k<10;k++){
  const i=(k+seat)%10,z=.58+.28*floor(i/2),side=(i%2?1:-1)*(.19+.07*floor(i/2));
  const x=X-z*dx+side*ds,s=S-z*ds-side*dx;
  const y=max(.5,Y,e.chart.floorAt(x,s,true,true)+.15);
  if(y>83||y>Y+.68)continue;
  const hit={t:2};
  for(const p of walls)sweepSpace(p,X,S,Y,x-X,s-S,y-Y,hit);
  if(hit.t<=1)continue;
  return {x,s,y,target:y,heading:a};
 }
 // A narrow room can have no clear approach. The leader's own position
 // is traversable, and planes cannot collide with one another.
 const y=clamp(max(Y,e.chart.floorAt(X,S,true,true)+.12),.5,83);
 return {x:X,s:S,y,target:y,heading:a};
}
function gatherAt(peer){
 if(!peer||!roomFlight.active||roomFlight.time-peer.seen>5){resume();return}
 if(region.id!==peer.zone)bayStart(true,peer.zone);
 const e=g.coast,v=g.bay,a=peer.heading,pos=localPosition(peer);
 controls.reset();
 Object.assign(e,joinAnchor(e,[pos.x,pos.s,peer.y,a]),{speed:0,reverse:false,aimPitch:peer.pitch,heldPitch:peer.pitch,dy:0,yaw:0,attitude:null,coach:null,dodge:null,burst:0});
 e.chart.update(e);
 v.pilot=null;v.trainView=null;v.course=null;v.launched=true;
 storeBay();resume();canvas.focus({preventScroll:true});
}
function crewMenu(){
 const pilots=[...roomFlight.peers];
 const opts=pilots.map(([id,p])=>['Meet '+p.name+' · '+seas[p.zone].short,()=>gatherAt(roomFlight.peers.get(id))]);
 const drop=roomFlight.drop;
 if(roomFlight.active&&(!drop?.current||drop.ready))opts.push(['Wave ♥',()=>{roomFlight.wave();resume()}]);
 const hint=drop?.current&&!drop.ready?(drop.current.phase==='reconnecting'?'AMS is reconnecting. You can keep flying.':'Keep flying while friends join through Play together.') :
  roomFlight.active?'Meet a pilot or fly side by side for four seconds to earn a formation seal.'+(drop?.current?' Answer a wave within 12 seconds to light up the crew’s wings.':''):'Use Play together in AMS to host or join a live room. Invite friends running the same version of Sunwake.';
 show('Your call sign · '+roomFlight.name,'Flight crew','<div class="wingList">'+
  hint+(roomFlight.radio?'<div id="crewRadio" hidden></div>':'')+'</div>','Keep flying',resume,opts);
 if(roomFlight.radio){
  const buttons=$('#options').children;
  pilots.forEach(([id],i)=>buttons[i].dataset.pilot=id);
  roomFlight.radio.paint();
 }
}
$('#wingmates').onclick=crewMenu;
// Use one projection for the crew label and its paper model. A real 16 cm
// sheet is already subpixel at 122 m. Enlarge only the rendered copy as
// the wings shrink, leaving room coordinates and formation distances alone.
const crewRange=200;
function flightPartners(T,scene,sky,camera){
 const rigs=[];
 // Share a single little star between all crews. Mount the lights on
 // the moving wing tips so scenery occludes them along with the paper.
 let lightMap;
 function wingLights(rig){
  if(!lightMap){
   lightMap=new T.CanvasTexture(paint(64,64,1,()=>{
    glow(32,32,32,'#ffffff93');
    glow(32,32,13,'#ffffffec');
    star(32,32,16,'#ffffff',PI/4,.19);
   }));
  }
  const material=new T.SpriteMaterial({map:lightMap,depthWrite:false});
  rig.lamps=rig.sails.map((wing,i)=>{
   const light=new T.Sprite(material);light.position.copy(rig.tips[i]);
   light.scale.setScalar(.84);wing.add(light);
   return light;
  });
  return material;
 }
 return ()=>{
  let i=0;
  const signal=roomFlight.drop?.lights();
  const left=signal?.lit?signal.until-roomFlight.time:0;
  const glow=left>0?ramp(0,.7,left)*ramp(8,7.4,left)*(quiet?.62:.73+.27*sin(left*4)):0;
  if(g.bay&&roomFlight.active)for(const p of roomFlight.peers.values()){
   const q=localPosition(p),d=hypot(q.x-g.coast.x,q.s-g.coast.s,p.y-g.coast.y);
   p.badge=null;
   if(d>crewRange||d<.044)continue;
   const screen=world.locate({x:q.x,s:q.s,y:p.y});
   if(screen.depth<=0)continue;
   const focal=h*.5*camera.projectionMatrix.elements[5];
   const span=2*wingRadius*focal/screen.depth;
   const target=clamp(h*.061,34,48)/(1+d*.006);
   // A soft shoulder avoids a pop as the other pilot pulls alongside.
   const blend=max(0,1-abs(span-target)/(.24*target));
   const display=max(target,span)+.06*target*blend*blend;
   const magnify=mix(1,display/span,ramp(.16,.58,d));
   p.badge={...screen,span:span*magnify,d};
   if(!rigs[i]){
    const rig=makeGlider(T,sky);
    rig.lights=wingLights(rig);
    scene.add(rig.fuselage);rigs.push(rig);
   }
   const rig=rigs[i++],model=rig.fuselage;
   if(rig.color!==p.ink){
    rig.color=p.ink;
    const dye=new T.Color(p.ink);
    rig.lights.color.copy(dye).lerp(new T.Color(0xffffff),.28);
    for(const wing of rig.sails){
     const attr=wing.geometry.attributes.color;
     for(let k=0;k<attr.count;k++){
      const t=wing.geometry.attributes.position.getX(k);
      if(abs(t)>.67)attr.setXYZ(k,dye.r,dye.g,dye.b);
     }
     attr.needsUpdate=true;
    }
   }
   rig.lights.opacity=.88+.12*max(p.glow,glow);
   for(const lamp of rig.lamps)lamp.scale.setScalar(.84+1.22*glow);
   model.visible=true;model.position.set(q.x,p.y,-q.s);
   model.scale.setScalar(paperScale*magnify);
   model.rotation.set(p.pitch,-p.heading,-p.bank,'YXZ');model.rotateX(-rig.creasePitch);
   rig.sails.forEach((s,j)=>rig.flex(s,j,.04+.052*p.glow+.14*(1-1/magnify)));
  }
  for(;i<rigs.length;i++)rigs[i].fuselage.visible=false;
 };
}
function crewHud(v,e,a){
 if(!roomFlight.active)return;
 c.save();c.textAlign='center';c.textBaseline='middle';c.font='bold 13px system-ui';
 const drop=roomFlight.drop,lights=drop?.lights();
 if(lights){
  const left=lights.until-roomFlight.time;
  if(lights.lit){
   c.save();c.globalAlpha=ramp(0,1,left);
   for(let i=0;i<(quiet?8:22);i++){
    const t=(i*.618+(quiet?0:(8-left)*.54))%1,side=i%2?1:-1;
    const x=a.x+side*a.s*(.67+t*.81+.12*sin(i*5+t*6)),y=a.y+a.s*(.08+t*(1.05+.42*cos(i)));
    star(x,y,(2+i%5)*sin(t*PI),i%3?'#ffe18b':'#affff6',t*1.8,.27);
   }
   c.restore();
  }else{
   const label=lights.by===drop.current.me?'♥  Wave sent':'♥  Wave back in Flight crew';
   const x=w*.5,y=max(62,h*.23),width=c.measureText(label).width+25;
   c.beginPath();c.roundRect(x-width*.5,y-13,width,26,13);fill('#132440e6');
   c.fillStyle='#ffdf98';c.fillText(label,x,y);
  }
 }
 const placed=[];
 for(const [id,p] of roomFlight.peers){
  const q=p.badge;
  if(!q||q.x<10||q.x>w-10||q.y<12||q.y>h-10)continue;
  const {d,span}=q;
  const age=roomFlight.time-(p.event??-100);
  const text=(age<2.4?(p.flag===1?'♥ ':'✦ '):'')+p.name+(d>2?'  '+shortDistance(metres(d)):'');
  const speaking=roomFlight.radio?.talking(id);
  const width=c.measureText(text).width+(speaking?34:16),x=clamp(q.x,width/2+5,w-width/2-5);
  let y=q.y-14-.49*span;
  if(abs(x-a.x)<width/2+a.s&&abs(y-a.y)<a.s)y=a.y-a.s-19;
  // Stack mixed-width call signs clear of the whole formation.
  for(const peer of roomFlight.peers.values()){
   const b=peer.badge;
   if(!b||b===q)continue;
   if(abs(b.x-x)<width/2+b.span*.6&&abs(b.y-y)<12+b.span*.49)y=b.y-14-b.span*.49;
  }
  for(let i=0;i<placed.length;i++){
   const prev=placed[i];
   if(abs(prev.x-x)<(prev.width+width)/2+3&&abs(prev.y-y)<22){y=prev.y-23;i=-1}
  }
  if(y<15)continue;
  placed.push({x,y,width});
  c.beginPath();c.roundRect(x-width/2,y-10,width,20,10);fill('#132440dd');
  if(speaking){
   c.lineWidth=1.5;c.strokeStyle='#99ffe0';c.stroke();c.fillStyle='#99ffe0';
   for(let j=0;j<5;j++){
    const height=quiet?[4,8,12,8,4][j]:4+8*abs(sin(j*1.4+roomFlight.time*9));
    c.fillRect(x-width/2+8+j*3,y-height/2,2,height);
   }
  }
  c.fillStyle=p.ink;c.fillText(text,x+(speaking?9:0),y);
  if(age<2.4&&p.flag===1)littleHeart(q.x+span*.59,q.y-7-14*age,7,'#ffb6c7');
 }
 c.restore();
}
