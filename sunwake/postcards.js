function paperSwifts(T,sky,scene){
 const geo=new T.BufferGeometry(),N=7,faces=7;
 const coords=new T.BufferAttribute(new Float32Array(N*faces*9),3).setUsage(T.DynamicDrawUsage);
 const colours=[];
 for(let i=0;i<N;i++)for(const col of ['#ff8769','#fff4b9','#fffdfa','#ffc455','#fff4b9','#fffdfa','#ffc455']){
  const c=new T.Color(col);
  for(let n=0;n<3;n++)c.toArray(colours,colours.length);
 }
 const up=new Float32Array(coords.array.length);
 for(let i=1;i<up.length;i+=3)up[i]=1;
 geo.setAttribute('normal',new T.BufferAttribute(up,3));
 geo.setAttribute('masonry',new T.BufferAttribute(new Float32Array(coords.count),1));
 geo.setAttribute('position',coords);geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 const flock=new T.Mesh(geo,sky.bright);flock.frustumCulled=false;flock.visible=false;scene.add(flock);
 return (v,e)=>{
  const post=v?.souvenir,t=post?e.age-post.at:10;
  flock.visible=!!post&&!quiet&&t>=0&&t<3.48;
  if(!flock.visible)return;
  const {p,heading,pace}=post;
  flock.position.set(p.x,p.y,-p.s);flock.rotation.y=-heading;
  let idx=0;
  for(let i=0;i<N;i++){
   const u=max(0,t-.069*i),d=i%2?-1:1,beat=sin(u*11+i);
   const forward=(1-exp(-2.9*u))*(1.4+i*.45)+u*max(3.52,pace);
   const x=(i?d:0)*(u*(.93+.119*i)+.37*sin(3*u+i)+u*u*.65);
   const y=.11*beat+u*(i===0?1.46:.27+i*.081)+.51*u*u;
   const k=ramp(0,.51,u)*ramp(3,1.63,u)*(.36+.065*(i%3));
   const point=(a,h,b)=>coords.setXYZ(idx++,x+a*k,y+h*k,-forward+b*k);
   point(0,.16,-.77);point(0,-.18,.58);point(.18,0,.24);
   for(const s of [-1,1]){
    const hinge=()=>point(.56*s,.26+.18*beat,-.13);
    const tip=()=>point(1.15*s,.34+.64*beat,.31);
    point(0,.16,-.77);point(0,-.18,.58);hinge();
    hinge();point(0,-.18,.58);tip();
    point(0,-.18,.58);point(.28*s,.03,.85);tip();
   }
  }
  coords.needsUpdate=true;
 };
}
function magicMail(T,sky,scene){
 // A flock folds out of the letter. A single dynamic mesh carries both
 // wings of every bird. They coast ahead, then peel off the player's line.
 const birds=paperSwifts(T,sky,scene);
 const published=new Map(),letters=[];
 const cover=facets(T);
 cover.box(0,-.84,0,2.57,1.68,.19,'#ffbd52');
 cover.box(0,-.72,0,2.37,1.44,.22,'#fff3cc');
 for(const s of [-1,1]){
  const z=.134*s;
  cover.tri([-1.18,.69,z],[0,-.22,z],[1.18,.69,z],'#efa356');
  cover.tri([-1.18,.69,z+.01*s],[0,-.09,z+.01*s],[1.18,.69,z+.01*s],'#fff6d2');
  cover.stone(0,-.33,.182*s,.266,.52,'#dd3e45',12);
  cover.stone(0,-.14,.43*s,.089,.16,'#ffe398',8);
 }
 for(let i=0;i<9;i++){
  const a=TAU*i/9,x=1.95*cos(a),y=1.41*sin(a);
  cover.quad([x-.1,y,0],[x,y+.23,0],[x+.1,y,0],[x,y-.23,0],'#ffdf66');
 }
 const postcard=cover.mesh(sky.bright);
 const passenger=new T.Vector3();
 return ()=>{
  const v=g.bay,keep=new Set(),t=quiet?0:time;
  let count=0;
  birds(v,g.coast);
  if(v){
   const e=g.coast,id=region.id;
   v.ferryGuest=null;
   for(const [j,[x,s]] of wonderSurvey[id].entries()){
    const d=hypot(x-e.x,s-e.s);
    const limit=j===0&&!id?350:j?192:246;
    const key=id*10+j;
    // Retain a hidden landmark for a short turn back across the edge.
    // A large build (especially the castle) should not repeat each frame.
    if(d>=limit){
     const previous=published.get(key);
     if(previous&&d<limit+24){previous.group.visible=false;keep.add(key)}
     continue;
    }
    keep.add(key);
    if(!published.has(key)){
     const K=cityWorks(T,sky,id,j);
     buildWonder(K,gazette[id][j][1]);
     const el=K.finish();
     if(K.ferry)el.ferry=K.ferry;
     el.group.position.set(x,wonderRise(id,j),-s);
     el.group.scale.setScalar(!j&&id?1.55:1);
     scene.add(el.group);published.set(key,el);
    }
    const obj=published.get(key),mirror=j||id?69:145,near=d<mirror;
    obj.group.visible=true;
    blendScenery(obj.group,ramp(limit,limit-(j?72:id?90:108),d),near?ramp(mirror,mirror-28,d):1);
    if(obj.near!==near){
     obj.near=near;
     obj.group.traverse(m=>{if(m.isMesh&&!m.userData.noMirror&&!m.material.userData.foliage){
      if(near)m.layers.enable(2);else m.layers.disable(2);
     }});
    }
    const age=v.souvenir?.place===j?e.age-v.souvenir.at:999;
    const dispatch=v.dispatch;
    obj.tick(t,quiet?0:sin(PI*clamp(age/3.1)),!quiet&&dispatch?.place===j?e.age-dispatch.at:999);
    if(obj.ferry&&near){
     const ship=obj.ferry;
     ship.updateWorldMatrix(true,false);
     ship.localToWorld(passenger.set(3.86,1.90,.16));
     passenger.yaw=ship.rotation.y+.89;
     passenger.height=ship.scale.x*obj.group.scale.x*1.13;
     v.ferryGuest=passenger;
    }
   }
   for(const a of v.pages){
    if(hasCard(v,a))continue;
    const p=a.points[0],d=hypot(e.x-p.x,e.y-p.y,e.s-p.s);
    if(d>80)continue;
    if(!letters[count]){const obj=postcard.clone();letters.push(obj);scene.add(obj)}
    const m=letters[count++];m.visible=true;
    blendScenery(m,ramp(80,53,d));
    m.position.set(p.x,p.y+.22*sin(t*2+p.x),-p.s);
    m.rotation.set(.11,atan2(e.x-p.x,p.s-e.s),.093*sin(t*2+p.s));
   }
  }
  for(let i=count;i<letters.length;i++)letters[i].visible=false;
  for(const [key,obj] of published)if(!keep.has(key)){
   scene.remove(obj.group);obj.group.traverse(m=>{m.geometry?.dispose();if(m.userData.letters){m.material.map.dispose();m.material.dispose()}});published.delete(key);
  }
 };
}
function fieldPost(v,e,prev){
 let closest=Infinity,place=null;
 for(const a of v.pages){
  const p=a.points[0],d=hypot(p.x-e.x,p.s-e.s,p.y-e.y);
  if(d<closest){closest=d;place=a}
  if(v.pin===a&&hasCard(v,a)&&d<4){v.pin=null;v.pilot=null}
  const known=hasCard(v,a);
  if(a.post){
   // A crossing rings once, even when the pilot hovers under the bell.
   // Later mail runs can be signalled without paying for a duplicate card.
   if(d>5)v.underBell=false;
   if(v.underBell||!touched(e,prev,p,2.6))continue;
   v.underBell=true;
   if(known&&v.dispatch&&e.age-v.dispatch.at<4.5)continue;
   v.dispatch={place:a.folio,at:e.age};
   if(known){bell(5);continue}
  }else if(known||!touched(e,prev,p,2.6))continue;
  v.log.cards=(v.log.cards||0)|(1<<a.folio);
  const n=cardCount(v),all=n===v.pages.length;
  const bonus=all?50:8,first=all&&!fullAlbums;
  if(all){
   fullAlbums|=1<<region.id;save('fullAlbums',fullAlbums);
   if(first){trailIndex=opalTrail;save('wingTrail',trailIndex)}
  }
  g.score=v.log.spark+=bonus;score();g.shimmer=.92;g.joy=1.62;
  v.souvenir={at:e.age,p,heading:e.heading,pace:e.speed/chartMetres,place:a.folio>=6?0:a.folio};
  v.stampAt=e.age;
  if(v.pin===a){v.pin=null;v.pilot=null}
  bell(4+n%4);
  if(!quiet){const pos=stage();scatter(pos.x,pos.y,'#ffd97b',28,u*.24)}
  flyReceipt(v,'✉  '+(first?'Opal trail unlocked!':all?'Full set!':n+' / '+v.pages.length+' postcards')+'  ·  +'+bonus);
  baySay('star',a.post?a.post.name+' · '+a.post.reply:a.memory,4.5,a);storeBay();
  return;
 }
 if(place&&closest<36){
  if(v.lastPlace!==place&&(!v.say||e.age-v.say.at>v.say.duration)&&!hasPrize(v,e)){
   v.lastPlace=place;
   if(!hasCard(v,place))baySay('star',place.name+'  ·  '+place.hint,3.75,place);
   else baySay('star',place.name,2.2,place);
  }
 }else v.lastPlace=null;
}
function scenicEntry(site){
 const p=site.points[0],major=site.folio===0;
 if(!region.id&&major)return {x:p.x,s:p.s-123,y:p.y,heading:0};
 if(site.folio>=6){
  const [dx,dz,dy]=[[0,24,0],[0,26,0],[0,18,0],[0,18,0],[0,32,0]][site.folio-6];
  return {x:p.x+dx,s:p.s-dz,y:p.y+dy,heading:0};
 }
 return {x:p.x,s:p.s-(major?53:26),y:p.y,heading:0};
}
function visitCapital(){
 if(!world||mode!=='home')return;
 bayStart(true,0);
 const v=g.bay,a=v.byId.wonder0;
 startApproach(a,scenicEntry(a));v.launched=true;
 baySay('star','Suncrown  ·  Follow the royal road up to the castle gates.',4.4,a);
}
$('#capital').onclick=visitCapital;
function postcardInk(el,a,found){
 const style=a.design;
 picture(el,()=>{
  circle(56,56,55,'#112643');circle(56,56,52,radial(36,32,80,found?'#ffc76c':'#468b9d',found?'#c24b60':'#302852'));
  circle(56,56,47,null,found?'#fff5c0':'#8cd3db',2);
  const col=found?'#fff7d3':'#ffdc94';
  place(56,56,1,1);
  const stamp={
   market:'M-29 25V-3H-22V8H22V-3H29V25H-29ZM-34-9L-23-27H23L34-9Q32 2 21-5Q13 2 7-5Q0 2-7-5Q-13 2-21-5Q-32 2-34-9Z',
   library:'M-32-23Q-12-27-3-17V25Q-12 17-32 18ZM32-23Q12-27 3-17V25Q12 17 32 18Z',
   ribs:'M-31 21Q-33-18-2-28V-19Q-26-9-26 21ZM31 21Q33-18 2-28V-19Q26-9 26 21ZM-18 23Q-19-2-2-10V-2Q-12 4-12 23ZM18 23Q19-2 2-10V-2Q12 4 12 23Z',
   castle:'M-32 26V-16H-26V-8H-20V-16H-14V1H-8V-19L0-34L8-19V1H14V-16H20V-8H26V-16H32V26H9V15C9 1-9 1-9 15V26Z',
   orbit:'M0 -33 6 -7 33 0 6 7 0 33 -6 7 -33 0 -6 -7Z',
   temple:'M-32 22 -11 9 -25 9 -9 -4 -22 -4 0 -29 22 -4 9 -4 25 9 11 9 32 22Z',
   lotus:'M0 20Q-29 21-33-7Q-17-6-10 1Q-13-13 0-27Q13-13 10 1Q17-6 33-7Q29 21 0 20Z',
   ship:'M-34 8H34L21 24H-21ZM-4 4H-29L-4-29ZM2-27L28 3H2Z',
   balloon:'M-6 14C-8 2-25 0-23-14C-22-39 22-39 23-14C25 0 8 2 6 14ZM-7 18H7V28H-7Z',
   pipes:'M-28 24V-4L-20-17L-12-4V15H-8V-21L0-34L8-21V15H12V-4L20-17L28-4V24Z',
   gate:'M-31-20H31V-12H21V25H12V-4H-12V25H-21V-12H-31Z',
   bell:'M-29 17C-13 5-26-20-4-24V-31H4V-24C26-20 13 5 29 17ZM-8 21H8Q0 38-8 21Z'
  };
  if(style==='wheel'||style==='mill'){
   for(let i=0;i<8;i++){c.rotate(PI/4);shape('M-2 -1 -4 -30 6 -31 3 -7Z',col)}
   circle(0,0,7,col);if(style==='wheel')circle(0,0,25,null,col,4);
  }else if(style==='jelly'||style==='dragon'){
   shape('M-27 5Q-27-26 0-26Q27-26 27 5Q0 27-27 5Z',col);
   for(const d of [-1,1])circle(10*d,-2,3,'#472849');
   if(style==='jelly')for(let i=-2;i<=2;i++)line(i*9,9,i*9+2,21+(i%2===0?5:0),col,4);
   else for(let i=0;i<4;i++)circle(i*6-4,i*3+18,8-i,col);
  }else shape(stamp[style]||({garden:stamp.lotus,dock:stamp.ship})[style]||stamp.orbit,col);
  c.restore();
 });
}
function showWonders(v,list){
 const count=cardCount(v);
 const distance=a=>courseTo(a.points[0]).distance;
 const pages=v.pages.slice().sort((a,b)=>logOrder==='near'?distance(a)-distance(b):a.name.localeCompare(b.name));
 for(const a of pages){
  const known=hasCard(v,a),d=courseTo(a.points[0]);
  const row=mapRow(list,a.id,a.name,(known?'✓  Postcard  ·  ':a.label+'  ·  ')+d.name+'  '+shortDistance(d.distance),'star',()=>{
   logY=list.scrollTop;chooseBaySite(a);
  });
  postcardInk(row.querySelector('canvas'),a,known);
  row.classList.toggle('pinned',v.pin===a);
  const read=document.createElement('button');read.className='quickVisit';
  read.textContent='Visit';read.setAttribute('aria-label','Visit '+a.name);
  read.onclick=()=>startApproach(a,scenicEntry(a));row.append(read);
 }
 $('#bayCount').textContent=region.short+'  ·  '+count+' / '+v.pages.length+' postcards';
 list.scrollTop=logY;
}
function albumRow(v,list){
 const button=document.createElement('button');
 button.className='openAlbum';
 button.innerHTML='<canvas width="112" height="112"></canvas><span><b></b><small></small></span><i>›</i>';
 postcardInk(button.firstChild,v.pages[0],true);
 button.querySelector('b').textContent=v.pages[0].name+'  ·  Wonders';
 button.querySelector('small').textContent=cardCount(v)+' / '+v.pages.length+' postcards  ·  Explore '+region.short;
 button.onclick=()=>{logY=0;$('#ledgerState').value='wonders';showPanel('log')};
 list.prepend(button);
}
