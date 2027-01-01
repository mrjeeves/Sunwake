// The plates live inside the standalone file. Unpack each painted square
// into an independent array layer so its mip chain can never bleed across a
// divider. One sampler, independent of the number of props or buildings.
const booksOfPaint=pigmentData.map(data=>{
 const image=new Image();
 image.src='data:image/webp;base64,'+data;
 return image;
});
function pigmentLibrary(T){
 const mobile=matchMedia('(pointer:coarse)').matches;
 const side=mobile?256:384,layers=29;
 function array(pixels,w){
  const t=new T.DataTexture2DArray(pixels,w,w,layers);
  t.format=T.RGBAFormat;t.type=T.UnsignedByteType;
  t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  // The same mip chain supplies roof tiles, street paving and timber.
  // Three clamps this to the driver's limit when the extension is present.
  t.anisotropy=mobile?2:4;
  t.needsUpdate=true;return t;
 }
 // Older webviews may be slow to decode the embedded images. Keep
 // the world playable and lit using its native vertex colors in the meantime.
 const paintBook={value:array(new Uint8Array(layers*4).fill(180),1)},paintLoaded={value:0};
 const cirrus={value:null};
 function install(){
  const sky=new T.Texture(booksOfPaint[2]);
  sky.flipY=false;sky.wrapS=T.MirroredRepeatWrapping;
  sky.minFilter=T.LinearMipmapLinearFilter;sky.needsUpdate=true;
  cirrus.value=sky;
  const page=document.createElement('canvas');
  page.width=side;page.height=side*9;
  const brush=page.getContext('2d',{alpha:false,willReadFrequently:true});
  const data=new Uint8Array(side*side*layers*4);
  booksOfPaint.slice(0,2).forEach((image,i)=>{
   brush.drawImage(image,0,0,page.width,page.height);
   data.set(brush.getImageData(0,0,page.width,page.height).data,i*side*side*36);
  });
  // Four nature studies, then limewash, clay tiles, chestnut and stone.
  // Keep a tiny gutter out of the mip chain. Reuse the same single
  // sampler on mobile, including on the high-detail tree meshes.
  page.height=side;
  for(let i=0;i<8;i++){
   const image=booksOfPaint[6+(i>>2)],w=image.width/2,h=image.height/2;
   brush.drawImage(image,(i&1)*w+3,((i>>1)&1)*h+3,w-6,h-6,0,0,side,side);
   data.set(brush.getImageData(0,0,side,side).data,(18+i)*side*side*4);
  }
  // Four cabinet leaves share one layer. Start with our actual planks,
  // then stain and gild them once, at the resolution of this device.
  cabinetPanels(brush,side,booksOfPaint[1]);
  data.set(brush.getImageData(0,0,side,side).data,26*side*side*4);
  parcelPaper(brush,side);
  data.set(brush.getImageData(0,0,side,side).data,27*side*side*4);
  weatherPrint(brush,side);
  data.set(brush.getImageData(0,0,side,side).data,28*side*side*4);
  page.width=page.height=1;
  paintBook.value.dispose();paintBook.value=array(data,side);paintLoaded.value=1;
 }
 if(booksOfPaint.every(image=>image.complete&&image.naturalWidth))install();
 else Promise.all(booksOfPaint.map(im=>im.decode())).then(install).catch(()=>{});
 return {paintBook,paintLoaded,cirrus};
}
// One filtered plate for outdoor finishes. Red is woven linen, green is
// broken rain trails and flecks, blue is a branching enamel or plaster crack.
// Paint once at load time. The normal mip chain filters all three together.
function weatherPrint(g,side){
 const r=random(57491);
 g.save();g.scale(side/384,side/384);
 g.fillStyle='#740000';g.fillRect(0,0,384,384);
 g.globalCompositeOperation='lighter';
 for(let i=0;i<192;i++){
  g.fillStyle='rgba(74,0,0,'+(.28+.65*r())+')';
  g.fillRect(i*2,0,.93,384);
  g.fillStyle='rgba(51,0,0,'+(.29+.6*r())+')';
  g.fillRect(0,i*2,384,.99);
 }
 for(let i=0;i<89;i++){
  let x=r()*384,y=r()*384;
  for(let j=0;j<18;j++){
   x+=r()*6-3;y+=r()*3.6;
   g.fillStyle='rgba(0,220,0,'+(.09+.57*r())+')';
   g.beginPath();g.ellipse(x,y,.56+3*r(),.75+6*r(),.23*r()-.11,0,TAU);g.fill();
  }
  g.fillStyle='rgba(0,155,0,.24)';
  g.fillRect(x,y-12,1+2*r(),17+46*r());
 }
 function split(x,y,a,count,w){
  g.beginPath();g.moveTo(x,y);
  let fork;
  for(let i=0;i<count;i++){
   const dir=a+(r()-.5)*1.7,len=2+7*r();
   x+=cos(dir)*len;y+=sin(dir)*len;g.lineTo(x,y);
   if(i===4&&count>9)fork=[x,y,dir+1.2,7,w*.64];
  }
  g.lineWidth=w;g.strokeStyle='#0000d8';g.stroke();
  if(fork)split(...fork);
 }
 for(let i=0;i<17;i++)split(35+r()*314,29+r()*326,r()*TAU,9+8*r(),.7+.87*r());
 g.restore();
}
// One plate shared by the whole railway. Each column is a matching set
// of lid, long side and folded end, with the bindings meeting at the edges.
function parcelPaper(g,side){
 const r=random(6312);
 g.save();g.scale(side/384,side/384);
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 function line(x,y,X,Y,w,c){
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=w;g.strokeStyle=c;g.stroke();
 }
 function disc(x,y,r,col){
  g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
 }
 for(let i=0;i<2;i++){
  const ink=i?'#69333a':'#163953',lace=i?'#b53730':'#166774';
  function ribbon(x,y,angle){
   g.save();g.translate(x,y);g.rotate(angle);
   rect(-10,-110,24,220,'#40142871');rect(-10,-110,20,220,lace);
   for(const u of [-8,6])rect(u,-110,2,220,'#ffcf79');
   rect(-5,-110,3,220,'#fff9bc29');g.restore();
  }
  function label(x,y,a){
   g.save();g.translate(x,y);g.rotate(a);
   rect(-30,-17,64,41,'#32153073');rect(-32,-20,64,40,'#fff0ca');
   rect(10,-16,18,21,lace);disc(19,-6,5,'#fff0cb');
   for(let j=0;j<3;j++){
    line(-26,j*9-12,j===2?17:3,j*9-12,2.8,ink);
    line(1,j*4-5,21,j*4-3,1.4,'#35173399');
   }
   g.restore();
  }
  for(const [y,h] of [[0,160],[160,112],[272,112]]){
   g.save();g.translate(i*192,y);
   g.beginPath();g.rect(0,0,192,h);g.clip();
   const paper=g.createLinearGradient(0,0,0,h);
   for(const [p,c] of [[0,'#98694d'],[.06,'#ffecba'],[.16,'#f7cc8b'],[.72,'#d99f66'],[1,'#88513e']])
    paper.addColorStop(p,c);
   rect(0,0,192,h,paper);
   rect(0,0,192,h,i?'#fff3cb6b':'#91432140');
   for(let j=0;j<1300;j++)rect(r()*192,r()*h,1+r()*5,1.3,j%2?'#fff7de39':'#61222221');
   // Scored folds in the ends, with a little shadow under the paper flap.
   if(y===272)for(const u of [0,192])for(const v of [0,h]){
    line(u,v,96,h/2,6,'#63272371');line(u,v-2,96,h/2-2,2,'#fff3c8');
   }
   for(const x of [3,186])rect(x,0,3,h,'#60222073');
   ribbon(96,h/2,0);
   if(!y){
    ribbon(96,h/2,PI/2);
    label(i?47:145,40,i?-.11:.09);
    for(const [radius,c] of [[23,'#70222c'],[20,'#fb8351'],[17,'#b73027']])disc(96,80,radius,c);
    g.fillStyle='#ffdc83';g.beginPath();
    for(let j=0;j<8;j++)g.lineTo(96+cos(j*PI/4)*(j%2?5:13),80+sin(j*PI/4)*(j%2?5:15));
    g.fill();
   }else if(y===160){
    label(i?46:146,55,i?.06:-.1);
    // A winged postmark on the other half of the wrapper.
    const x=i?142:43;
    g.strokeStyle=ink;g.lineWidth=3;g.beginPath();g.arc(x,51,18,0,TAU);g.stroke();
    for(let j=-1;j<=1;j++)line(x+9,50+j*6,x+35,45+j*7,2.7,ink);
    g.fillStyle=ink;g.beginPath();
    g.moveTo(x-12,52);g.lineTo(x+10,41);g.lineTo(x+2,63);g.lineTo(x-2,54);g.fill();
   }
   g.restore();
  }
 }
 g.restore();
}
function cabinetPanels(g,side,planks){
 const gold='#e7b568',shade='#261221',unit=side/320;
 for(let i=0;i<4;i++){
  g.save();
  g.translate((i%2+.5)*side/2,(floor(i/2)+.5)*side/2);
  g.scale(unit,unit);
  const wood=planks.height/9;
  if(i)g.rotate(PI/2);
  g.drawImage(planks,3,i?4:4*wood+4,planks.width-6,wood-8,-80,-80,160,160);
  if(i)g.rotate(-PI/2);
  g.fillStyle=['#0d554540','#50221b68','#761e29ad','#1a3656d9'][i];
  g.fillRect(-80,-80,160,160);
  // Cut a rebate with a lit lower edge and a shadow under the rail.
  const bevel=g.createLinearGradient(0,-80,0,80);
  for(const [t,c] of [[0,'#16071acf'],[.19,'#2109213b'],[.81,'#f69a3e12'],[1,'#290f1a96']])bevel.addColorStop(t,c);
  g.fillStyle=bevel;g.fillRect(-80,-80,160,160);
  g.lineJoin='round';
  for(const [inset,width,color] of [[5,5,shade],[9,2,'#ffc56e96'],[15,6,'#271421a8'],[16,1.6,gold]]){
   const a=80-inset,c=i===1?1:15;
   g.beginPath();g.moveTo(-a+c,-a);
   for(let j=0;j<4;j++){
    g.lineTo(a-c,-a);g.quadraticCurveTo(a-c,-a+c,a,-a+c);
    g.rotate(PI/2);
   }
   g.closePath();g.lineWidth=width;g.strokeStyle=color;g.stroke();
  }
  // Sunwake's little compass flowers, wheat and moon phases.
  g.fillStyle=gold;g.strokeStyle=gold;g.lineWidth=1.65;
  function star(x,y,k){
   g.beginPath();g.moveTo(x,y-k);g.lineTo(x+k*.39,y);
   g.lineTo(x,y+k);g.lineTo(x-k*.39,y);g.fill();
  }
  if(i===3){
   g.beginPath();g.arc(0,0,28,-1.25,1.25,true);
   g.bezierCurveTo(-18,15,-18,-15,8.82,-26.57);g.fill();
   star(19,-3,14);star(33,12,5);star(-34,-23,6);
  }else if(i===2){
   for(let k=0;k<10;k++){
    g.beginPath();g.ellipse(0,-18,3.4,k%2?8:11,0,0,TAU);g.fill();g.rotate(TAU/10);
   }
   g.beginPath();g.arc(0,0,5,0,TAU);g.fill();
  }else if(!i){
   for(const d of [-1,1]){
    g.save();g.scale(d,1);g.beginPath();g.moveTo(-5,34);g.quadraticCurveTo(31,11,27,-20);g.stroke();
    for(let j=0;j<5;j++){
     g.beginPath();g.ellipse(14+3*j+7*sin(j*.76)+(j%2?5:-5),17-9*j,3,9,j%2?.91:-.54,0,TAU);g.fill();
    }
    g.restore();
   }
   star(0,-13,17);
  }
  g.restore();
 }
}
// Source strips are packed top to bottom. A material key travels with a
// triangle, while UVs use the two existing normalized edge-coordinate bytes.
// The same library is sampled in local joinery, world and carriage space.
const paintGLSL=`
 uniform highp sampler2DArray paintBook;
 uniform float paintLoaded;
 vec3 pigmentAt(float layer,vec2 p){
  return texture(paintBook,vec3(p,layer)).rgb;
 }
 // Sample the light and dark of a painting while retaining the local
 // pigments (pink blossoms, blue firs and autumn crowns share a study).
 float inkValue(vec3 c){return dot(c,vec3(.262,.633,.105));}
 vec3 orchard(vec3 col,vec3 leaf,float light,float depth){
  float v=inkValue(leaf);
  float pocket=1.-smoothstep(.21,.42,v);
  float rim=smoothstep(.47,.75,v)*(.34+.66*light);
  vec3 hue=col*(.609+.883*v);
  hue=mix(hue,hue*vec3(.75,.76,.95)+vec3(.047,.042,.086),pocket);
  hue+=vec3(.207,.149,.061)*rim;
  hue+=vec3(.033,.014,.025)*smoothstep(.51,.73,v);
  return mix(col,hue,.96-.28*smoothstep(42.,113.,depth));
 }
 vec3 patina(vec3 paint,vec3 paper,float mid,float strength){
  float v=inkValue(paper);
  return paint*(1.+strength*clamp((v-mid)*1.86,-.76,.86))
        +strength*.31*(paper-vec3(v))*min(1.,inkValue(paint)*2.);
 }
`;

// A site belongs to the structure, not to the camera's current region.
// Read the three noise channels together. Broken patches settle into
// the shadowed joints of the painted tiles, preserving their silhouettes.
const roofWearGLSL=`
 varying vec2 siteData;
 float years(float key){return key<.5?.43:mod(key,32.)/31.;}
 vec3 seasonTiles(vec3 tiles,vec2 p,float fall,float value,float d){
  if(d>124.)return tiles;
  float key=floor(siteData.x+.5),age=years(key),zone=floor(key/32.);
  vec2 q=p+vec2(.37,.69)*key;
  vec3 patchwork=texture2D(grain,q/256.).rgb;
  vec3 speck=texture2D(grain,q*vec2(6.7,4.6)/256.).rgb;
  float valley=1.-smoothstep(.19,.56,value);
  float drip=smoothstep(.61,1.,fall);
  float cover=.47*patchwork.g+.27*speck.r+.19*valley+.13*drip+.2*age;
  float crust=smoothstep(.69,.81,cover+(zone==1.?.07:0.));
  float repair=smoothstep(.68,.79,patchwork.r+.16*speck.b)*(.35+.65*age);
  vec3 fresh=tiles*vec3(.81,.82,.91)+vec3(.014,.021,.053);
  vec3 stain=zone==4.?vec3(.81,.9,1.):
    zone==3.?vec3(.94,.63,.39):zone==2.?vec3(.37,.64,.54):vec3(.46,.58,.26);
  vec3 col=mix(tiles,fresh,repair);
  col*=1.-age*(.21*patchwork.b+.19*drip*speck.r);
  col+=vec3(.18,.134,.092)*age*smoothstep(.53,.94,patchwork.b+speck.g*.19)*value;
  col=mix(col,stain*(.26+.79*value),crust*(.19+.55*age));
  return mix(tiles,col,1.-smoothstep(56.,124.,d));
 }
`;

// Material relief in world units. The screen derivatives supply a local
// tangent plane even for mirrored UVs, animated sleeves and curved panels.
// Height comes from the existing colour plates and procedural brushwork.
// A bounded slope and the mip-filtered height keep distant glints stable.
const finishGLSL=`
 vec3 raised(vec3 N,vec3 P,float height,float amount){
  vec3 a=dFdx(P),b=dFdy(P),u=cross(b,N),v=cross(N,a);
  float area=dot(a,u);
  vec3 tilt=(u*dFdx(height)+v*dFdy(height))*sign(area)*amount;
  float scale=inversesqrt(max(1.e-22,area*area+6.25*dot(tilt,tilt)));
  return normalize(N-tilt*scale);
 }
 // Each face carries a rectangle and a pair of independent fillet radii.
 // Project the light onto a quarter round along either edge. Both faces
 // meet at the same 45 degree normal, including on the bottom of a beam.
 vec3 rollEdge(vec3 N,vec3 P,vec4 face,float reach){
  vec2 a=dFdx(face.xy),b=dFdy(face.xy);
  vec3 dx=dFdx(P),dy=dFdy(P);
  if(max(face.z,face.w)==0.||reach<=0.)return N;
  vec2 q=face.xy-.5;
  vec2 w=max(vec2(.0001),face.zw);
  vec2 f=sign(q)*smoothstep(vec2(.5)-w,vec2(.5),abs(q))*step(vec2(.0001),face.zw);
  vec3 x=dx*b.y-dy*a.y,y=dy*a.x-dx*b.x;
  float det=sign(a.x*b.y-a.y*b.x);
  x*=inversesqrt(max(1.e-22,dot(x,x)));
  y*=inversesqrt(max(1.e-22,dot(y,y)));
  return normalize(N+reach*det*(x*f.x+y*f.y));
 }
 float floss(vec2 uv){
  vec2 thread=texture2D(grain,uv/256.).rg-.5;
  return thread.x+.52*thread.y;
 }
`;
