// A short climb above the coast. Two bent approaches keep all three
// landmarks in view without drawing a lane through the sky.
const gardenTitles=['The sleeping wind','Cedar in the sky','The snow cranes','Bells of the dunes','A ribbon for Rose',
 'The hollow sun','A feather of frost','Star orchard','The rainmaker','Spring returns'];
function gardenPath(id,chart,roofs=[]){
 const a=[-.16,1.15,-.51,-1.15,.48,.92,.32,-.91,.76,-.45][id];
 let x=13,s=12;
 const path=[];
 for(let k=0;k<3;k++){
  const dir=a+[0,.66,-.36][k]*(id%2?-1:1),span=[64,43,55][k]+(id*3+k*5)%13;
  x+=span*sin(dir);s+=span*cos(dir);
  chart.update({x,s});
  // The gate is a point, but its roots, side gardens and loose stones
  // hang down over nearby rooftops. Survey the whole cluster.
  let top=0;
  for(let i=-16;i<=16;i+=4)for(let j=-16;j<=16;j+=4){
   if(i*i+j*j<=17*17)top=max(top,chart.floorAt(x+i,s+j,false,false,true));
  }
  for(const o of roofs)if(hypot(x-o.x,s-o.s)<o.radius+17)top=max(top,o.top);
  const y=min(62+5*k,max([26,40,57][k]+id%4,top+18,k?path[k-1][2]+5:0));
  path.push([x,s,y,dir]);
 }
 // Ease the climb when a high rooftop has lifted a later gate.
 for(let i=1;i>=0;i--)path[i][2]=max(path[i][2],path[i+1][2]-19);
 return path;
}
function skyClue(k){return ['Pass between the red pillars above the clouds.','Hover by the star under the second gate until it chimes.',compactFlight()?'Tap the wind button just before the last gate.':'Tap Shift just before the last gate.'][k]}
function gardenHit(v,p,e,d,prev){
 const stage=siteCount(v,p.site),yd=e.y-p.y;
 if(abs(yd)>5||d>6)return false;
 if(stage!==p.index){notice(v,'sleep'+p.index,'Wake the lower gate first',p.site);return false}
 const sn=sin(p.angle),cs=cos(p.angle);
 const across=(e.x-p.x)*cs-(e.s-p.s)*sn;
 const along=(e.x-p.x)*sn+(e.s-p.s)*cs;
 const before=(prev.x-p.x)*sn+(prev.s-p.s)*cs;
 const near=abs(across)<2.63&&yd<2.45&&yd>-3;
 if(p.index===1){
  if(!near||abs(along)>2.6||abs(e.speed)>2||abs(e.sideSpeed||0)>2||abs(e.dy||0)>1){
   v.rest=null;notice(v,'rest',skyClue(1),p.site);return false;
  }
  if(!v.rest||e.age-v.rest.at>.16)v.rest={start:e.age};
  v.rest.at=e.age;
  const t=e.age-v.rest.start;
  if(t>=1.35){v.rest=null;return true}
  const chime=floor(t*3);
  if(chime!==v.rest.chime){
   v.rest.chime=chime;bell(2+chime);flyReceipt(v,'✦ '.repeat(chime+1)+'· '.repeat(5-chime),true);
  }
  return false;
 }
 if(near&&before*along<=0&&abs(before-along)>.00001){
  if(!p.index||e.rush)return true;
  notice(v,'launch',e.slow?slowGateHint.text:skyClue(2),p.site);
 }else if(d<5.5&&!(p.index===2&&rideRelaxed()))notice(v,'gate'+p.index,p.index===2&&e.slow?slowGateHint.text:skyClue(p.index),p.site);
 return false;
}
// The little pieces break off the same rock as the larger gardens.
// Keep a shared outline through the rock strata, then split off the
// turf so the grass catches the sun without rounding the cliff edge.
// Enclose the actual rim and point, including the leaning base, in a
// small set of supporting planes. Nothing extends down to the sea.
function shelfHull(rim,x,y,z,w,h,lean,turn,small){
 const points=rim.flat();
 points.push([x,y,z],[x+w*lean,y-h,z+w*turn]);
 const planes=[];
 function support(a,b,c){
  const length=hypot(a,b,c);
  a/=length;b/=length;c/=length;
  let end=-Infinity;
  for(const p of points)end=max(end,a*p[0]+b*p[1]+c*p[2]);
  planes.push({a,b,c,end});
 }
 support(0,1,0);support(0,-1,0);
 const count=small?8:16;
 for(let i=0;i<count;i++){
  const a=cos(TAU*i/count),c=sin(TAU*i/count);
  support(a,0,c);
  for(const k of small?[1,-.84,-1.6]:[2,.56,-.41,-.86,-1.46,-2.2]){
   support(a,(k+lean*a+turn*c)*w/h,c);
  }
 }
 return {planes,x,y,z,r:w*1.85,depth:1.28*h+.1*w};
}
function driftingShelf(b,trees,r,x,y,z,w,h,small=false,spring=false){
 const slices=small?9:28,phase=r()*TAU,lean=(r()-.5)*.66,turn=(r()-.5)*.48;
 const frost=b.winter;
 const rim=[],slate=frost?['#475277','#697999','#63759c','#7183a1','#91a2b8']:
  ['#796e83','#918390','#897d8b','#847987','#978693'];
 const levels=small?[[.19,.92],[.64,.58],[1,.17],[.96,.08]]:
  [[.17,.96],[.43,.79],[.68,.56],[.81,.39],[.92,.25],[.9,.19],[1,.113],[.98,.056]];
 for(let i=0;i<slices;i++){
  const a=TAU*(i+.34*r())/slices,u=cos(a),v=sin(a);
  const bank=spring&&v>.80;
  const radius=bank?.975:1+.081*sin(a*3+phase)+.063*cos(a*5-phase)+.105*(r()-.5);
  const pitch=.127*sin(a*2+phase)+.07*cos(4*a);
  const row=levels.map(([m,d])=>{
   const depth=d*(1+pitch+.14*(r()-.5));
   const size=radius*(m+(bank?-.034:.13*(r()-.5)));
   return [x+w*(size*u+lean*depth),y-h*depth,z+w*(size*v+turn*depth)];
  });
  row.push([x+w*radius*.944*u,y-(bank?.06:.019+r()*.076)*w,z+w*radius*.944*v],
           [x+w*radius*.81*u,y+(bank?-.012:.004+.02*r())*w,z+w*radius*.81*v]);
  rim.push(row);
 }
 const rows=levels.length;
 b.shelves.push(shelfHull(rim,x,y,z,w,h,lean,turn,small));
 // Keep the pigments on individual outcrops, not horizontal rings.
 // The same draw carries the airborne shale and the mossy top.
 b.masonry(82);
 b.shell(slices,rows-1);
 for(let j=0;j<rows-1;j++)for(let i=0;i<slices;i++){
  const a=rim[i],d=rim[(i+1)%slices];
  const vein=sin(phase+TAU*i/slices*3+.33*j)+.42*cos(i*.96-.41*j);
  b.quad(a[j],a[j+1],d[j+1],d[j],slate[clamp(round(2+1.45*vein),0,4)],.79+.18*j/rows+.14*r());
 }
 for(let i=0;i<slices;i++){
  const a=rim[i],d=rim[(i+1)%slices];
  b.masonry(82);
  b.tri([x+w*lean,y-h,z+w*turn],a[0],d[0],slate[0]);
  b.masonry(frost?50:3);
  b.quad(a[rows-1],a[rows],d[rows],d[rows-1],frost?'#92afd2':'#577859');
  b.quad(a[rows],a[rows+1],d[rows+1],d[rows],frost?'#e1f2ff':'#89ad60');
  b.tri([x,y,z],d[rows+1],a[rows+1],frost?'#f5faff':'#a2c66b');
 }
 b.masonry(0);
 if(small){
  if(frost)return;
  if(w>.39)trees.bush(x,y,z,.64*w,'#76a669');
  if(w>.63)trees.ivy(x,y,z+w*.87,w*.72,h*.88);
  return;
 }
 // Break up the long faces with ribs, pools of vegetation and long
 // hanging roots. Use the actual rim vertices as planting positions.
 for(let i=0;i<slices;i++){
  const edge=rim[i], [X,Y,Z]=edge[rows];
  if(spring&&Z>z+w*.44&&abs(X-x)<1.5)continue;
  const dx=(X-x)/w,dz=(Z-z)/w;
  const size=.52+r()*.68;
  if(r()<.37){
   const [a,c,d]=edge[2+floor(4*r())];
   driftingShelf(b,trees,r,a,c,d,w*(.093+.107*r()),h*(.15+r()*.33),true);
   b.masonry(0);
  }
  if(i%2){
   const drop=h*(.23+r()*.64);
   if(frost){
    b.masonry(50);
    for(let j=-1;j<=1;j++){
     const l=drop*(.23+.075*cos(i*9+j*2));
     b.drum(X-dz*j*.15,Y-l,Z+dx*j*.15,.012,.094,l+.09,'#a4ddfb',5);
    }
    b.masonry(0);
   }else trees.ivy(X+dx*.21,Y+.07,Z+dz*.21,size*1.36,drop);
  }
  if(i%3===0){
   const len=h*(.3+.56*r());
   if(frost)continue;
   let prev=[X,Y,Z];
   for(let t=1;t<=6;t++){
    const bend=sin(t*.76+i)*.18;
    const p=[X+dx*.33+dz*bend,Y-len*t/6,Z+dz*.33-dx*bend];
    timber(b,prev,p,.114-.015*t,'#65484b');
    if(t===2||t===4)trees.bush(...p,.6*size,'#539154');
    prev=p;
   }
  }
  const [a,c,d]=edge[rows+1];
  if(frost){
   if(i%4===1)trees.bush(a,c-.09,d,size*.72,'#88b6cc');
   continue;
  }
  trees.bush(a,c-.073,d,size,i%4?'#65984b':'#397251');
  if(i%3===1)trees.flowers(a,c+.15,d,.59);
 }
}
function windGardens(T,scene,sky){
 const gardens=[];
 // The same spring surface bends over the rim into the falling water.
 const rain=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
  uniforms:{t:{value:0},night:sky.U.night,grain:sky.U.grain,canopyWeight:sky.U.canopyWeight},vertexShader:`
   uniform float t;varying vec2 st;
   void main(){
    st=uv;vec3 p=position;
    p.x+=uv.y*(1.7*uv.y+.61*sin(t*.84+uv.y*7.)+.67*(uv.x-.5));
    p.z+=1.38*(1.-exp(-uv.y*11.))+.43*uv.y*cos(uv.y*13.+t);
    p.z+=.109*sin(uv.x*13.+uv.y*2.)+.056*cos(uv.x*26.+uv.y*5.-.84*t);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec2 st;uniform float t,night,canopyWeight;uniform sampler2D grain;
   float wash(vec2 p){return texture2D(grain,p/256.).g;}
   void main(){
    float y=st.y, travel=sqrt(y+.028)-.39*t;
    float x=st.x+.028*sin(8.*st.x+12.*y-.95*t);
    float drift=wash(vec2(6.*x,9.*travel));
    x+=(drift-.5)*(.052+.135*y);
    float run=wash(vec2(x*17.,travel*6.));
    float thread=wash(vec2(x*65.+drift,travel*22.));
    float spray=wash(vec2(x*142.,travel*97.));
    float silk=.5*run+.32*thread+.18*spray;
    float edge=abs(x-.5)+.16*(.54-silk);
    float veil=(1.-smoothstep(.31,.48,edge))*(1.-smoothstep(.28,1.,y+.33*(.57-silk)));
    veil*=smoothstep(-.024,-.004,y);
    float crest=1.-smoothstep(.002,.08,y+.051*(.63-spray));
    float white=smoothstep(.46,.81,silk+.14*(drift-.5)+.18*crest);
    vec3 water=mix(vec3(.135,.51,.625),vec3(.48,.818,.853),run);
    vec3 c=mix(water,vec3(.93,.982,1.),white*.93+.06*crest);
    float foam=smoothstep(.68,.94,spray)*smoothstep(.35,.72,thread);
    gl_FragColor=vec4((c+.136*foam)*mix(vec3(1.),vec3(.41,.68,.94),night),
                     canopyWeight*veil*min(.96,.37+.26*silk+.29*white+.13*crest+.21*foam));
   }`});
 function build(k,winter){
  const root=new T.Group(),b=facets(T,false,true),j=facets(T),r=random(819+k*731);
  b.shelves=[];b.winter=winter;
  const trees=woodland(T,sky,{landmark:'pagoda',index:1},b,134+k);
  const sides=k===1?-1:1;
  const bark='#503248',gold='#ffcf64',red='#c33a30',trim='#273452';
  const y=-3.52;
  driftingShelf(b,trees,r,0,y,0,5.1,6.6+k);
  driftingShelf(b,trees,r,7.4*sides,y+1.28,-3.1,3.2,8.7,false,true);
  driftingShelf(b,trees,r,-7.4*sides,y-3.2,3.1,2.3,4.7);
  const tree=(...p)=>winter?trees.firTree(...p,true,true):trees.tree(...p);
  tree(7.6*sides,y+1.28,-3.3,7.4);
  tree(-7.4*sides,y-3.2,3.1,3.9);
  tree(-3.5*sides,y,-1.67,4.8);
  for(let i=0;i<32;i++){
   const z=r()*7-3.5,x=(r()>.5?1:-1)*(1.6+r()*1.75);
   const size=.32+.45*r();
   if(!winter)trees.bush(x,y,z,size,i%3?'#91c35d':'#dc6780',i%3?0:7);
   else if(i%4===0)trees.bush(x,y-.04,z,size*.84,'#729ab3');
  }
  for(let n=0;n<10;n++){
   const a=(n+.45*r())*TAU/10,m=11.5+r()*4;
   const f=.23+r()*.73,yy=-6-r()*9;
   driftingShelf(b,trees,r,m*sin(a),yy,m*cos(a),f,f*(1.29+1.47*r()),true);
  }
  // Stone steps, lacquered timber and brass sleeves.
  b.masonry(38);
  for(let n=-5;n<=5;n++)b.box(0,y+.014,-n*.8,2.65+sin(n)*.11,.11,.774,n%2?'#b5999a':'#bca7a0');
  for(const side of [-1,1]){
   const x=side*2.94;
   b.masonry(4);
   b.drum(x,y,0,.275,.19,6.94,red,16,-side*.25);
   b.masonry(0);
   b.drum(x,y,0,.41,.33,.65,trim);
   b.drum(x,y+.65,0,.34,.28,.09,gold);
   for(const h of [.83,5.83,6.63])b.drum(x-h*side*.036,y+h,0,.32-h*.015,.32-h*.015,.067,gold,16);
   b.box(x-side*.24,2.77,0,.58,.22,.62,gold);
   b.box(x-side*.24,2.99,0,.78,.18,.77,bark);
   b.box(x-side*.24,3.15,0,.98,.094,.83,gold);
   for(let i=0;i<3;i++){
    const z=(i-1)*2.13;
    b.drum(side*1.66,y,z,.12,.094,.8,bark,6);
    j.drum(side*1.66,y+.8,z,.145,.15,.27,'#ffcb73');
    b.drum(side*1.66,y+1.07,z,.22,.053,.15,trim);
   }
  }
  b.masonry(4);
  b.box(0,2.51,0,7.39,.235,.23,red);
  b.box(0,3.22,0,8.37,.254,.46,red);
  b.masonry(0);
  b.box(0,2.36,0,.91,1.27,.35,gold);
  b.box(0,2.43,0,.78,1.13,.38,trim);
  // A swept ridge and two continuous gilded eaves. The chimes only
  // hang at the outer edges of the opening, clear of the star.
  for(const side of [-1,1]){
   const z=side*.2;
   j.quad([0,3.38,z],[.27,2.99,z],[0,2.6,z],[-.27,2.99,z],gold);
   for(let i=0;i<3;i++){
    const x=side*(1.32+i*.47),drop=.32+.22*i,h=2.51-drop;
    b.drum(x,h,0,.019,.019,drop,gold,6);
    j.drum(x,h-.21,0,.133,.057,.21,'#ffd577',12);
    b.drum(x,h-.25,0,.17,.14,.054,gold,12);
    b.drum(x,h-.34,0,.038,.038,.11,bark,6);
    b.box(x,h-.64,0,.082,.32,.026,i===1?'#eb5751':'#fff0b6');
   }
  }
  const ridge=i=>{
   const x=i*.24,h=3.44+.62*(x/4.8)**4;
   return [[x,h,-.74],[x,h+.09,-.74],[x,h+.13,-.74],[x,h+.36,-.11],
    [x,h+.44,-.085],[x,h+.44,.085],[x,h+.36,.11],[x,h+.13,.74],[x,h+.09,.74],[x,h,.74]];
  };
  const glaze=[trim,gold,'#365576',trim,gold,trim,'#365576',gold,trim,bark];
  for(let i=-20;i<20;i++){
   const a=ridge(i),d=ridge(i+1);
   for(let l=0;l<a.length;l++){
    const m=(l+1)%a.length;
    b.quad(a[l],a[m],d[m],d[l],winter&&l>=2&&l<=6?'#d8efff':glaze[l],i%2?.97:1);
   }
   if(i%2===0)for(const [l,m] of [[2,3],[6,7]])timber(b,a[l],a[m],.058,trim);
  }
  for(const side of [-1,1]){
   const row=ridge(side*20);
   for(let i=0;i<9;i++)timber(b,row[i],row[i+1],.069,gold);
   b.quad(row[0],row[2],row[7],row[9],trim);
   b.quad(row[2],row[4],row[5],row[7],trim);
  }
  const garden=b.mesh(sky.rock);
  root.add(garden,j.mesh(sky.bright),trees.mesh());
  const stream=new T.PlaneGeometry(2.74,16,14,36);
  // Share the lip vertices with the run of water back to the spring.
  const pos=stream.attributes.position,uv=stream.attributes.uv;
  for(let i=0;i<pos.count;i++){
   const u=uv.getX(i),v=1-uv.getY(i),t=max(0,(v-1/9)*1.125);
   pos.setXYZ(i,(u-.5)*(v<1/9?1.26+13.32*v:2.74),-t*16,min(0,v*18-2));
   // Carry the current across the upper pool, too.
   uv.setY(i,t-.024*max(0,1-v*9));
  }
  const fall=new T.Mesh(stream,rain);
  fall.position.set(7.4*sides,y+1.37,-.04);root.add(fall);
  const wish=facets(T);
  for(let n=0;n<8;n++){
   const a=TAU*n/8,m=n%2?.33:.69,pt=(a,h)=>[sin(a)*h,cos(a)*h,0];
   wish.tri([0,0,.13],pt(a,m),pt(a+PI/4,n%2?.69:.33),n%2?'#ffc133':'#fff4ac');
   wish.tri([0,0,-.13],pt(a+PI/4,n%2?.69:.33),pt(a,m),n%2?'#ffc133':'#fff4ac');
  }
  const puff=blossomDrift(T,sky,819+k*731,winter?['#edfaff','#badeff','#ffffff']:['#ffa6b2','#ffbdcd','#fff2be'],true);
  const spark=wish.mesh(sky.bright);
  root.add(puff,spark);scene.add(root);
  return {root,puff,spark,shelves:b.shelves};
 }
 return ()=>{
  const site=g.bay?.byId?.heights;
  // A saved flight or an approach from the far side can load gate 3
  // before gates 1 and 2. Only hide the gates already built.
  for(const el of gardens)if(el)el.root.visible=false;
  if(!site)return;
  rain.uniforms.t.value=quiet?0:time;
  const count=siteCount(g.bay,site);
  for(const p of site.points){
   const k=p.index,dist=hypot(g.coast.x-p.x,g.coast.s-p.s);
   if(dist>202)continue;
   const id=g.bay.region.id,winter=id===2||id===9&&p.y>18||id===7&&p.y>25;
   const {root,puff,spark,shelves}=gardens[k+(winter?3:0)]??=build(k,winter);
   const cells=flightChart(g.bay.region.id).cells;
   const rocks=cells.gardens??=[];
   if(rocks[k]?.site!==p)rocks[k]={site:p,shelves};
   root.visible=true;root.position.set(p.x,p.y,-p.s);root.rotation.y=-p.angle;
   blendScenery(root,ramp(202,122,dist));
   spark.visible=inProgress(g.bay,site)&&k===count;spark.position.y=quiet?0:.21*sin(time*2);
   spark.rotation.y=quiet?0:time*1.25;
   puff.visible=dist<43;
  }
 };
}
