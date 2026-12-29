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
 const side=mobile?256:384,layers=26;
 function array(pixels,w){
  const t=new T.DataTexture2DArray(pixels,w,w,layers);
  t.format=T.RGBAFormat;t.type=T.UnsignedByteType;
  t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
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
  page.width=page.height=1;
  paintBook.value.dispose();paintBook.value=array(data,side);paintLoaded.value=1;
 }
 if(booksOfPaint.every(image=>image.complete&&image.naturalWidth))install();
 else Promise.all(booksOfPaint.map(im=>im.decode())).then(install).catch(()=>{});
 return {paintBook,paintLoaded,cirrus};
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
 // A rake of tapered pencil strokes. The spacing is in surface units,
 // with a filtered edge and an early fade before a stroke gets subpixel.
 float scumble(vec2 p,float wash){
  float line=p.y+.34*p.x+.53*wash+.25*sin(p.x*.47+p.y*.19);
  float aa=max(.014,.61*fwidth(line));
  float width=.135*(1.-smoothstep(.09,.43,aa));
  float stroke=1.-smoothstep(width*.29,width+aa,abs(fract(line)-.5));
  float ink=smoothstep(.49,.83,wash+.23*sin(p.x*.35+floor(line)*1.7));
  return stroke*ink*(1.-smoothstep(.12,.46,aa));
 }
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
