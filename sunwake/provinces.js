// The ten seas share a scale and compass, never a scrolling course.
// Each pair of coordinates on the wind chart is a stop in the air mail circuit.
const seas=[
 // books, wind chart X/Y, time of day, current, colour of shallows, local geography
 [[0,23],183,421,0,'Coastal light','#36dcd1','Lantern Sound|Plover Shoal|Homeward Keys|Saltglass|Starfish Point','beacon flower spire balloon'],
 [[1,8,22],133,218,27,'Falling petals','#78ddb0','Copperleaf|Saffron Stair|Inkstone|Redwood Vale|Blackwing','pagoda flower pagoda spire'],
 [[2,9,15],339,111,113,'Snow flurries','#89eeff','Crystal Choir|Pebble Bank|Snowglass|Puffin Shelf|Blue Narrows','ice ice beacon ice'],
 [[3,13,20],549,175,155,'Fireflies','#5ceba3','Willow Mirror|Inkflower|Reed Boats|Frog Isle|Kelp Hollow','lily mushroom lily flower'],
 [[4,11],820,115,13,'Rising air','#fea4b6','Rose Post|Paper Carnival|Loft Gardens|Red Basket|Silk Road','balloon balloon spire beacon'],
 [[5,18],985,282,149,'Moon spores','#ac86ff','Velvet Vault|Midnight Pools|Echo Shelf|Glowcap|Inkwell','mushroom mushroom orrery mushroom'],
 [[6,14],907,493,54,'Honey wind','#ffcf62','Marigold|Rainmaker|Honeycomb|Amber Run|Sunflower Bank','flower flower balloon lily'],
 [[7,16,19],678,566,165,'Shooting stars','#8192ff','Meridian|Moon Gardens|Wild Clock|True North|Starfall','orrery spire orrery ice'],
 [[10,17],457,489,33,'Pearl mist','#37eade','Glass River|Sunken Choir|Otter Keys|Bellmouth|Mirror Pools','bridge lily beacon bridge'],
 [[24,21,12],555,337,8,'High thermals','#78c6ff','Azure Keep|Bridge of Wings|The Rookery|Dove Nest|Skygate','spire beacon spire pagoda']
].map(([chapters,x,y,phase,weather,water,names,models],id)=>{
 const book=books[chapters[0]];
 return {id,chapters,x,y,phase,weather,water,names:names.split('|'),models:models.split(' '),
  name:book.name,book,who:book.hero,short:['Whalesong','Copper Woods','Frostbell','Lantern Marsh','Starling','Velvet Caves','Marigold','Meridian','Glass River','Azure Flock'][id]};
});
// Entry altitude, bearing and shoreline. The home ports frame their
// host with a different sightline on each coast.
const landings=[
 [2.72,-.15,1,14,32,21,15,54],
 [5.8,.29,31,22,-3,12,3,53],
 [11,-.25,0,24,35,14,22,47],
 [1.8,.04,32,19,0,33,27,55],
 [16,.34,33,17,-4,17,18,48],
 [4.1,-.29,1,14,31,28,-4,54],
 [7.1,.21,31,24,-4,22,1,52],
 [14.3,-.34,0,21,36,19,24,47],
 [2.2,.13,-1,21,34,12,4,64],
 [18.4,-.22,1,19,34,30,15,53]
];
// The old chart is the watershed design grid. Only the geography expands.
// Doorways, lanes, wings, collectibles and steering still use flight units.
const seaExtent={x:6,s:35,halfWidth:560,halfLength:652};
const townScale=2;
const easting=x=>2*x-6,northing=s=>2*s-35;
const widePoint=([x,s,...rest])=>[easting(x),northing(s),...rest];
const watercourse=(id,s)=>easting(riverX(id,(s+35)*.5));
const seaKey=i=>i?'sunwake-sea-'+i+'-1':bayKey;
const currentKey='sunwake-world-1';
function lastSea(){
 try{return seas[Number(localStorage.getItem(currentKey))]?.id||0}catch{return 0}
}
const seaRoutes=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,0],[8,9],[9,0],[9,1],[9,3],[9,5],[9,7],[4,9]];
// Hand-placed archipelagos. The same coordinates are used by the physics,
// water, cartography, weather, rest stops and encounter builders.
const shoals=[
 [[-135,-112],[-25,-135],[111,-102],[148,26],[127,157],[16,206],[-100,181],[-136,58]],
 [[-151,-70],[-77,-138],[40,-115],[131,-105],[149,49],[65,191],[-68,214],[-143,118]],
 [[-122,-125],[2,-134],[144,-65],[132,67],[148,181],[21,202],[-114,166],[-142,9]],
 [[-127,-111],[-8,-142],[147,-110],[129,12],[117,150],[8,208],[-95,190],[-147,68]],
 [[-143,-59],[-53,-147],[92,-118],[146,8],[112,188],[-11,197],[-123,202],[-131,90]],
 [[-137,-91],[-8,-129],[124,-125],[146,36],[138,184],[29,196],[-80,178],[-154,50]],
 [[-143,-133],[-38,-107],[99,-138],[150,-2],[112,178],[1,212],[-121,135],[-127,18]],
 [[-133,-64],[-10,-145],[116,-68],[151,60],[128,175],[3,207],[-122,175],[-145,52]],
 [[-126,-132],[-21,-97],[112,-126],[130,4],[141,150],[17,196],[-115,216],[-139,82]],
 [[-126,-121],[-12,-151],[141,-98],[158,44],[126,192],[21,199],[-123,166],[-145,17]]
];
function surveySea(r){
 const j=r.id,ports=shoals[j],{islands,spans,falls,towns,lamps}=geography(j);
 const centers=ports.map(widePoint).map(([x,s])=>({x,s}));
 const clouds=j?centers.map(({x,s},i)=>[x,s,[6,8,12,14,7,6,11,9][i],6+i%4]):
  [[93,105,7,8],[-106,31,9,8],[-26,157,12,8],[86,-67,9,9],[-96,-87,6,7],...centers.map(({x,s},i)=>[x,s,6+i,7])];
 const gust=j?centers[(j+1)%8]:{x:-112,s:33},rain=j?centers[(j+4)%8]:{x:80,s:-85};
 const [y,heading]=landings[j];
 const dock=j?{x:15-16*sin(heading),s:16-16*cos(heading),y,heading}:bayHome;
 const sources=falls.map((v,k)=>springProfile(j,v,k));
 return {...r,islands,falls,sources,spans,towns,lamps,centers,clouds,gust,rain,dock,terrain:landscapes[j]};
}
const waters=seas.map(surveySea);
let region,baySpans,bayIslands,bayFalls;
function useSea(id){
 region=waters[id];baySpans=region.spans;bayIslands=region.islands;bayFalls=region.falls;
}
useSea(0);
function placeBay(family,coast){
 const {islands:bayIslands,spans:baySpans,falls:bayFalls}=coast;
 function anchor(obj,[x,s,angle],scale=1){
  obj.position.set(x,0,-s);obj.rotation.y=-angle;obj.scale.set(scale,1,abs(scale));obj.userData.station=s;
 }
 const expand=(dst,points,first)=>{
  if(dst.length>points.length)dst.length=points.length;
  const n=dst.length;
  for(let i=n;i<points.length;i++){
   const from=first+(i-n)%(n-first),copy=dst[from].clone();
   copy.userData.source=from;dst.push(copy);
  }
 };
 expand(family.crossings,baySpans,1);expand(family.falls,bayFalls,0);
 family.isles.forEach((obj,i)=>{
  const k=bayIslands[i][5]||1;obj.R*=k;anchor(obj.group,bayIslands[i],k);
  obj.group.position.y=bayIslands[i].lift||0;
 });
 family.crossings.forEach((obj,i)=>anchor(obj,baySpans[i]));
 family.falls.forEach((obj,i)=>{
  anchor(obj,bayFalls[i],bayFalls[i][3]);
 });
 for(const [i,v] of family.towns.entries()){
  const {x,s,angle,ground}=coast.towns[i];anchor(v,[x,s,angle]);
  // Scale about the pavement, preserving the alignment of every pier and room.
  v.scale.setScalar(townScale);v.position.y=ground*(1-townScale);
 }

}
// A landmark keeps a single coverage value across the solid silhouette,
// separate glass, foliage, animated pieces and lights. Shared materials
// must return to full strength even if the next draw has no fade at all.
const coastBatches=new WeakMap();
function coastWeight(mesh,weight){
 const mat=mesh.material;
 mat.uniforms.canopyWeight.value=weight;
 mat.uniformsNeedUpdate=true;
}
function setCoastWeight(renderer,scene,camera){
 const weight=camera?.layers.mask===(1<<2)?this.userData.mirrorWeight:this.userData.canopyWeight;
 if(weight<1)coastWeight(this,weight);
}
function restoreCoastWeight(){
 if(this.material.uniforms.canopyWeight.value!==1)coastWeight(this,1);
}
function blendScenery(obj,weight,reflection=1){
 let parts=coastBatches.get(obj);
 if(!parts){
  if(weight===1&&reflection===1)return;
  parts=[];
  obj.traverse(m=>{
   if(!m.material?.uniforms?.canopyWeight)return;
   parts.push(m);
   // The locomotive plume already binds per-engine speed at draw time.
   if(Object.hasOwn(m,'onBeforeRender')){
    const before=m.onBeforeRender;
    m.onBeforeRender=function(...args){before.apply(this,args);setCoastWeight.apply(this,args)};
   }else m.onBeforeRender=setCoastWeight;
   m.onAfterRender=restoreCoastWeight;
  });
  coastBatches.set(obj,parts);
 }
 if(parts.weight===weight&&parts.reflection===reflection)return;
 parts.weight=weight;parts.reflection=reflection;
 for(const m of parts){
  m.userData.canopyWeight=weight;
  m.userData.mirrorWeight=min(weight,reflection);
 }
}
// Share a coverage mask across every layer of a building. Each covered
// sample keeps its own solid depth, so the rooms never show through the
// facade. Only the fractional sample needs a stable screen-space pattern.
const coastSamples={value:1};
const coastGLSL=`
 uniform float canopyWeight,coastSamples;
 float coastCoverage(float weight){
  if(weight>=1.)return 1.;
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float count=floor(weight*coastSamples+noise);
  if(count<1.)discard;
  return count/coastSamples;
 }
`;
function placardPaint(T,map){
 const mat=new T.ShaderMaterial({
  uniforms:{art:{value:map},canopyWeight:{value:1},coastSamples},alphaToCoverage:true,
  vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:coastGLSL+`uniform sampler2D art;varying vec2 st;
   void main(){gl_FragColor=vec4(texture2D(art,st).rgb,coastCoverage(canopyWeight));}`
 });
 mat.map=map;mat.userData.placards=true;
 return mat;
}
function visibleCoast(family,f){
 const close=(obj,limit,band=72)=>{
  const dx=obj.position.x-f.x,ds=obj.position.z+f.s;
  const d=dx*dx+ds*ds;
  obj.visible=d<limit*limit;
  // The sea carries only a faint, broken reflection. Reserve the mirror
  // pass for near silhouettes and keep the main scene fully detailed.
  const reach=min(85,limit-99),near=d<reach*reach;
  if(obj.visible){
   const dist=sqrt(d);
   blendScenery(obj,ramp(limit,limit-band,dist),near?ramp(reach,reach-28,dist):1);
  }
  if(near!==obj.userData.reflected){
   obj.userData.reflected=near;
   obj.traverse(m=>{
    if(!m.isMesh||m.material.transparent||m.material.userData.foliage)return;
    if(near)m.layers.enable(2);else m.layers.disable(2);
   });
  }
 };
 for(const a of family.retreats)close(a,232);
 for(const a of family.gardens)if(a.userData.river)close(a,286,54);else close(a,153,60);
 for(const town of family.towns)close(town,300,94);
 for(const a of family.isles)close(a.group,162);
 for(const obj of family.falls)close(obj,214);
 for(const obj of family.crossings)close(obj,196);
}
