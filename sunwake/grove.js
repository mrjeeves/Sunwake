// Streamed plots reserve a band in the wind seed. Only those plots have
// a second, whole-tree silhouette waiting behind the individual sprays.
const plotSeed=128;
// Paint little sprays of foliage once, locally. Red carries the value of
// each brush stroke, green the sunlit edge and blue the flower pigment.
function foliagePaint(T,U,common){
 const art=document.createElement('canvas');art.width=1024;art.height=512;
 const c=art.getContext('2d'),r=random(350821);
 const dye=(v,g=0,b=0)=>'rgb('+round(255*clamp(v))+','+round(255*clamp(g))+','+round(255*clamp(b))+')';
 function dab(x,y,rx,ry,angle,v,g,b){
  c.fillStyle=dye(v,g,b);c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fill();
 }
 function stroke(x,y,X,Y,width,v,g=0){
  c.strokeStyle=dye(v,g);c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
 }
 function spray(x,y,s,v){
  for(let i=0;i<6;i++){
   const a=r()*TAU;
   dab(x+cos(a)*s*.48,y+sin(a)*s*.37,s*(.337+.286*r()),s*(.26+.163*r()),a+.35,v+.219*r(),0);
  }
  for(let i=0;i<37;i++){
   const a=TAU*r(),k=s*sqrt(r()),xp=x+cos(a)*k,yp=y+sin(a)*k*.72;
   const top=(y-yp)/s;
   const tone=v+.228*top+r()*.389;
   dab(xp,yp,s*(.081+.168*r()),s*(.035+.078*r()),r()*2.4-.99,tone,tone>.795?r()*.97:0);
  }
 }
 function fir(x,y,w,h,fall){
  for(let d of [-1,1])for(let j=0;j<13;j++){
   const f=j/13,u=w*(1-f)*(.73+r()*.37),z=y-h*f;
   const bright=.23+f*.34+.16*r();
   stroke(x,z,x+u*d,z+u*fall,3,bright);
   for(let i=0;i<17;i++){
    const p=i/17,a=x+u*d*p,b=z+u*fall*p*p;
    const len=(.27+.25*r())*(1-p*.56)*u;
    stroke(a,b,a+d*len*.73,b+len,2+r()*4,bright+.17*r()-.172);
    stroke(a,b,a+d*len*.51,b-len*.412,2+r()*4,bright+.29*r(),r()*.128);
   }
  }
 }
 for(let cell=0;cell<8;cell++){
  c.save();c.translate(256*(cell%4),256*floor(cell/4));c.beginPath();c.rect(5,5,246,246);c.clip();
  if(cell===0||cell===1||cell===7){
   // From across the valley preserve the forks, gaps and asymmetric
   // outer edge of the physical sprays. Paint the shaded ones first.
   for(let j=0;j<9;j++){
    const a=j*2.399+.19*r(),t=j/9,side=cos(a);
    const x=128+side*(91-32*t),y=175-109*t+sin(a)*27;
    const u=128+side*33,v=149-44*t;
    stroke(128,173,u,v,5,.137);stroke(u,v,x,y,3,.18+.29*t);
    for(let k=0;k<5;k++){
     const f=(k+.44)*.215;
     const X=mix(u,x,f)+11*(r()-.5),Y=mix(v,y,f)+21*(r()-.5);
     spray(X,Y,19+17*r()-3*f,.079+.36*t+.179*f+.12*r());
    }
   }
   if(cell===7)for(let j=0;j<215;j++){
    const a=r()*TAU,t=sqrt(r());
    const x=128+78*t*cos(a),y=128+54*t*sin(a),s=1.2+3.61*r();
    for(let k=0;k<5;k++)dab(x+s*cos(1.257*k),y+s*sin(1.257*k),s,s*.76,k,.849,.079,.91);
    dab(x,y,s*.56,s*.56,0,.947,.927);
   }
  }else if(cell===2){
   for(let j=0;j<5;j++)fir(128,169-j*7,89-r()*14,116-7*j,.413);
  }else if(cell===3){
   // Paint each tier from the bottom up. Blue is the snow load, borne
   // on the shoulders of each branch, leaving dark needles underneath.
   stroke(128,249,127,11,5,.21);
   for(let j=0;j<16;j++){
    const k=j/16,h=194-181*k,sp=(1-k)**.84;
    for(const side of [-1,1]){
     const reach=(65+46*r())*sp,fall=reach*(.26+r()*.21);
     const stem=h+8*r(),lift=.25*r()+.42*k;
     stroke(128,stem,128+side*reach,stem+fall,4,.22+lift);
     for(let m=0;m<16;m++){
      const f=m/16,dx=128+side*reach*f,y=stem+fall*f*(1.6-.55*f)+3*r();
      const l=(4+6*r()+8*sp)*(1-.65*f);
      for(let a=0;a<4;a++){
       const z=r(),p=y+z*l;
       stroke(dx,p,dx+side*l*(.51+.61*r()),p+l*(r()*.69-.44*f),1.6+r()*2.5,.08+lift+r()*.27);
      }
      const snow=clamp(.49+.24*k+.27*r()+.17*f);
      dab(dx,y,l*.71,l*.39,side*.48,.51+lift,.012,snow*.58);
      dab(dx,y-l*.17,l*.41,l*(.08+.14*r()),side*.41,.66+lift,.069,snow);
     }
    }
   }
  }else if(cell<6){
   // Clumps: a dark curl under the stalk and a warm, tapered edge.
   // The fronds unfold in pairs instead of a comb of identical spikes.
   for(let i=0;i<91;i++){
    const x=50+151*r(),y=212+22*r(),u=(x-128)*.48+24*(r()-.37);
    const h=37+143*r()**1.6,X=x+u,Y=y-h,v=.16+r()*.38;
    const stem=(f)=>[x+u*f*f,y-h*(f+.17*sin(PI*f))];
    c.fillStyle=dye(v);
    c.beginPath();c.moveTo(x-4,y);c.quadraticCurveTo(x-8,y-h*.71,X,Y);
    c.quadraticCurveTo(x+7,y-h*.63,x+5,y);c.fill();
    if(i%4===0&&cell===4){
     for(let j=0;j<9;j++)for(const d of [-1,1]){
      const t=j/14+.27,[a,b]=stem(t),q=.7*(1-t)+.31;
      dab(a+8*d*q,b-5,15*q,4.3*q,-d*.65,v+.36*t,.04+.17*t);
     }
    }
    const [a,b]=stem(.65);
    stroke(a,b,X,Y,2.09,.88,.26);
    if(cell===5&&i%5===0){
     const size=3+r()*5.4;
     for(let j=0;j<5;j++){
      const a=j*TAU/5+.13*i;
      dab(X+cos(a)*size,Y+sin(a)*size*.62,size*1.17,size*.74,a,.9,.07,.99);
     }
     dab(X,Y,.61*size,.52*size,0,.99,1);
    }
   }
  }else{
   // Four separate drops, with a dark underside, folded leaves, pale
   // veins and a scattering of flowers. Leave sky between the tips.
   for(let j=0;j<12;j++){
    const x=32+64*(j%4),h=(j<4?[206,143,232,169][j]:58+104*r()),phase=TAU*r();
    let X=x,Y=5;
    for(let i=0;i<h;i+=6+5*r()){
     const t=i/h,d=round(i*.12)%2?1:-1,w=(11+6*r())*(1-.56*t);
     const u=x+9*sin(phase+t*4.6),v=i+7;
     stroke(X,Y,u,v,1.9,.27,.025);X=u;Y=v;
     c.save();c.translate(u,v);c.rotate(-d*(.48+.71*r()-.25*t));
     c.scale(w,w);
     const value=.29+.46*r()+.16*(1-t);
     c.fillStyle=dye(value*.63);c.beginPath();c.moveTo(0,0);
     c.bezierCurveTo(-.59,-.38,-.83,.32,.08,1.23);
     c.bezierCurveTo(.32,.81,.99,-.29,.33,-.12);c.fill();
     c.fillStyle=dye(value,.076*r());c.beginPath();c.moveTo(0,0);
     c.bezierCurveTo(-.46,-.23,-.73,.19,.08,1.23);c.fill();
     stroke(.01,.06,.03,.81,.068,.91,.13);c.restore();
     if(j%4===2&&i<h*.62&&r()<.22){
      for(let k=0;k<5;k++)dab(u+3*cos(k*1.257),v+3*sin(k*1.257),2.8,1.7,k*1.257,.97,.12,.99);
      dab(u,v,1.68,1.68,0,.96,.99);
     }
    }
   }
  }
  c.restore();
 }
 const texture=new T.CanvasTexture(art);
 texture.premultiplyAlpha=true;
 const mat=new T.ShaderMaterial({depthWrite:false,uniforms:{...U,sprigs:{value:texture}},side:T.DoubleSide,vertexColors:true,
  vertexShader:common+crownBlend+windField+`
   uniform vec2 chartOffset;
   uniform float canopyWeight;
   attribute vec4 sizeType;
   varying vec2 texCoord;
   varying vec3 tint,wp;
   varying float dist,lightness,kind,painted,plot;
   void main(){
    kind=sizeType.z;
    // The field renderer owns ferns and wildflowers at every distance.
    if(bay>.5&&(kind==4.||kind==5.)){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 centre=(modelMatrix*vec4(position,1.)).xyz;
    float groundRange=distance(cameraPosition.xz,centre.xz);
    plot=step(${plotSeed}.,abs(sizeType.w));
    if(bay>.5&&plot>.5&&groundRange>=178.){gl_Position=vec4(2.,2.,2.,1.);return;}
    float growth=length(modelMatrix[1].xyz);
    painted=abs(sizeType.w)>240.?1.-smoothstep(72.,104.,groundRange):1.;
    vec3 ray=cameraPosition-centre;
    float depth=max(.001,length(ray));
    vec3 eye=ray/depth;
    if(bay>.5){
     // Establish a full-size backdrop before the near branches fade.
     float share=paintedShare(kind,growth*max(sizeType.x,sizeType.y),depth);
     painted*=canopyWeight*min(1.,share*1.16);
     // Scenery trees (river elders, shops, islands) keep these same painted
     // clusters at the forks until the parent takes the branches out of view.
     if(plot>.5){
      float range=groundRange+8.*(fract(sizeType.w*2.07)-.5);
      painted*=(1.-smoothstep(94.,174.,range))*(1.-smoothstep(180.,205.,depth));
     }else if(kind<4.||kind==7.){
      // Keep landmark forks covered even when each spray spans only a
      // few pixels. There is no forest impostor behind these branches.
      growth*=1.+.115*smoothstep(84.,166.,depth);
     }
     // Looking down, low sprays used to become parallel streaks.
     // Transfer that detail into the ground pigment as they recede.
     float low=1.-smoothstep(.82,1.71,growth*sizeType.y);
     float overhead=smoothstep(.34,.82,abs(eye.y));
     painted*=1.-low*overhead*plot;
     growth*=mix(1.13,1.,low);
    }
    // Skip orientation and wind for crowns fully represented in 3D,
    // hidden low sprays, and exhausted tiles.
    if(painted<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 right=vec3(ray.z,0.,-ray.x)/max(.001,groundRange);
    vec2 q=uv-.5;
    float flex=kind==6.?1.-uv.y:uv.y;
    float motion=branchSway(centre.xz+chartOffset,clock,gust)*flex;
    wp=centre+growth*(right*(q.x*sizeType.x)+vec3(0.,q.y*sizeType.y,0.));
    if(kind==6.){
     // A drape stays attached to its ledge, even when viewed from above.
     // Bend the strands out of plane and vary their reach independently.
     float a=fract(sizeType.w)*6.2831853;
     vec2 outwards=normalize((modelMatrix*vec4(sin(a),0.,cos(a),0.)).xz);
     vec2 along=vec2(outwards.y,-outwards.x);
     float wave=sin(sizeType.w+uv.x*15.);
     float fall=flex*(.81+.19*wave);
     float bow=.057+.104*wave+.087*sin(3.14*flex);
     wp=centre;
     wp.xz+=growth*(along*q.x*sizeType.x+outwards*sizeType.x*bow);
     wp.y+=growth*(.5-fall)*sizeType.y;
    }else if(bay>.5&&plot<.5){
     // From high above, world-up cards turn edge-on. Keep the brush
     // strokes in the view plane, each centred on its own branch tip.
     wp=centre+growth*(vec3(q*sizeType.xy,0.)*mat3(viewMatrix));
    }else{
     wp.xz-=eye.xz*q.y*sizeType.y*growth*eye.y*.87;
     wp+=vec3(eye.x,0.,eye.z)*sizeType.y*growth*(.068-.163*dot(q,q));
    }
    texCoord=(vec2(mod(kind,4.),1.-floor(kind*.25))+.008+uv*.984)*vec2(.25,.5);
    wp.xz+=growth*motion*sizeType.y*windFront.xy;
    dist=distance(wp,cameraPosition);
    tint=color;
    lightness=.32*motion+.162*uv.y;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:common+paintGLSL+`
   uniform sampler2D sprigs;
   varying vec2 texCoord;varying vec3 tint,wp;
   varying float dist,lightness,kind,painted,plot;
   void main(){
    if(pilotView.z>0.&&hidesPilot(wp,gl_FragCoord.xy))discard;
    vec4 art=texture2D(sprigs,texCoord);
    float aa=clamp(fwidth(art.a)*.62,.06,.34);
    // Compensate for the transparent margin averaging into tiny leaves
    // in the last mip levels. Retain the open gaps between sprays.
    float cut=.39;
    if(bay>.5&&plot<.5&&(kind<4.||kind==7.))
     cut-=.135*smoothstep(81.,176.,dist);
    float coverage=smoothstep(cut-aa,cut+aa,art.a);
    if(bay<.5)coverage*=1.-smoothstep(136.,205.,dist);
    if(coverage<.003)discard;

    // Recover leaf colours at filtered edges of the transparent atlas.
    art.rgb/=max(.57,art.a);
    float shade=occlusion(wp);
    float value=clamp(art.r+lightness,0.,1.12);
    vec3 deep=vec3(.029,.061,.158)+tint*.202;
    vec3 lit=tint*(.67+.496*value);
    vec3 col=mix(deep,lit,smoothstep(.16,.93,value));
    col+=vec3(.254,.135,.052)*smoothstep(.761,1.096,value);
    if(paintLoaded>.5){
     // Use the atlas coordinates of the crown itself at the far LOD.
     vec2 leafUV=texCoord*vec2(4.,2.);
     col=orchard(col,pigmentAt(19.,vec2(leafUV.x,-leafUV.y)),value,dist);
    }
    // Preserve the copper, cherry and elder washes into the wooded slope.
    float soft=smoothstep(23.,68.,dist);
    col=mix(col,tint*vec3(.58,.631,.728)+vec3(.048,.082,.126),soft*.19);
    float towards=pow(max(0.,dot(normalize(wp-cameraPosition),sunDir)),8.);
    // Broken bands of honey-coloured sunlight across the crowns.
    float branch=sin(.73*wp.x+.4*wp.z+sin(2.2*wp.y))+.65*sin(1.41*wp.z-.63*wp.y);
    float pool=smoothstep(.21,.62,branch+.69*value);
    col=mix(col*vec3(.77,.88,1.04)+vec3(.008,.015,.037),col*vec3(1.11,1.04,.918),pool);
    col+=vec3(.235,.137,.06)*smoothstep(.79,1.01,value)*(.21+towards)*(1.-.58*shade);
    col*=mix(vec3(1.),vec3(.38,.525,.831),night);
    col*=mix(vec3(1.),vec3(.575,.717,.833),.84*shade);
    col+=solar()*art.g*(.546-.27*shade)*(1.-.78*soft);
    vec3 petal=kind>6.5?vec3(1.,.843,.828):mix(vec3(1.,.576,.392),vec3(1.,.982,.773),step(.45,tint.b));
    if(abs(kind-3.)<.1){
     float load=smoothstep(.31,.79,tint.b);
     vec3 fir=mix(vec3(.029,.088,.154),tint*vec3(.79,.97,.85),smoothstep(.12,.91,value));
     fir+=vec3(.127,.104,.041)*art.g;
     vec3 ice=mix(vec3(.419,.58,.791),vec3(1.,.979,.932),min(1.,art.b+.17));
     col=mix(fir,ice,load*smoothstep(.09,.54,art.b+.11*value));
     col*=mix(vec3(1.),vec3(.6,.704,.89),shade)*mix(vec3(1.),vec3(.399,.517,.801),night);
     col+=solar()*(.045+.14*towards)*smoothstep(.74,1.12,value);
    }else{
     float pollen=min(1.,art.b*(1.+soft*.58));
     col=mix(col,petal*mix(vec3(1.),vec3(.4,.52,.8),night),pollen);
    }
    // Violet undersides and small broken crescents of sun on the crowns.
    float skyEdge=smoothstep(.62,.77,art.g+.22*value)*(1.-shade);
    col+=mix(vec3(.028,.012,.046)*(1.-smoothstep(.32,.68,value)),vec3(.128,.092,.023),skyEdge)*(1.-.85*night);
    if(bay>.5&&plot<.5){
     // Roll off bright petals as on the detailed leaves.
     col-=.71*max(vec3(0.),col-.835);
     col=sceneryAir(col,wp,dist);
    }else if(bay>.5){
     // Match the haze and wind-shadow of the land under these crowns.
     // Opaque sunset-coloured trees otherwise read as bright cutouts.
     vec4 air=valleyAir(dist,wp.y,towards);
     col=(col+.053*solar()*towards)*air.w+air.rgb;
    }else{
     float fog=1.-exp(-max(0.,dist-10.)*(.013+.005*storm));
     fog=mix(fog,1.,smoothstep(126.,190.,dist));
     vec3 fogColor=mix(mist()+solar()*.071,mix(vec3(.479,.532,.747),vec3(.16,.226,.491),night),.685*(1.-towards*.87)*(1.-smoothstep(68.,168.,dist)));
     col=mix(col,fogColor,fog);
    }
    gl_FragColor=vec4(col,coverage*painted);
   }`});
 softenGrass(T,mat);
 mat.userData.foliage=true;
 return mat;
}

// Height and spread are baked into both resolutions. The last three
// values glaze the local pigment, including autumn and moonlit plantings.
const coppice=[
 ['oak',1.16,.78,.84,1.04,.96],      // low, scalloped scrub
 ['laurel',.93,1.27,.74,.93,1.17],   // glossy upright spears
 ['elder',1.09,1.18,.89,1.09,.94],   // sprays of cream flowers
 ['willow',1.21,.92,.75,1.12,1.29], // silver fringe
 ['acacia',1.23,.71,1.11,1.15,.77],
 ['hydrangea',1.05,1.12,.68,.96,1.27],
 ['ginkgo',.86,1.16,1.15,1.14,.75],
 ['beech',1.12,1.01,.78,.98,.88],
 ['maple',1.17,.89,1.19,1.01,.81],
 ['birch',.79,1.38,1.01,1.16,1.05],
 ['cedar',1.19,.68,.54,.84,1.19],
 ['cherry',.92,1.07,1.05,1.04,.94]
];
// Street plans predate the railway cuts, road grading and shoreline.
// Sample the finished ground at planting time, including the root flare.
// The tunnel surface rises above the track sampled by groundAt. Keep it clear.
function treeBed(id,x,s,reach){
 const p=surveyPosition({x,s},id),track=railway.trackside(p.x,p.s);
 if(track&&(track.tunnel||track.d<6.2+reach))return null;
 let low=groundAt(p.x,p.s),high=low;
 for(let i=0;i<8;i++){
  const a=i*TAU/8,h=groundAt(p.x+reach*cos(a),p.s+reach*sin(a));
  low=min(low,h);high=max(high,h);
 }
 return low>.08&&high-low<max(.8,.6*reach)?low:null;
}
// Sweep bark around a spine of [x,y,z,radius] samples once at planting.
// Transport the same radial axis through each bend so even a horizontal
// bough has a round section and consecutive sections share their rim.
function bough(T,b,path,col,n=6){
 const axis=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(),v=new T.Vector3();
 const end=path.length-1;
 b.masonry(9);b.shell(n,end);
 let prev;
 for(let j=0;j<=end;j++){
  axis.fromArray(path[min(j+1,end)]).sub(v.fromArray(path[max(0,j-1)])).normalize();
  if(!j||abs(side.dot(axis))>.98){
   if(abs(axis.x)<.8)side.set(1,0,0);else side.set(0,0,1);
  }
  side.addScaledVector(axis,-side.dot(axis)).normalize();
  up.crossVectors(side,axis);
  const ring=[],r=path[j][3];
  for(let i=0;i<n;i++){
   const a=i*TAU/n;
   ring.push(v.fromArray(path[j]).addScaledVector(side,r*cos(a)).addScaledVector(up,r*sin(a)).toArray());
  }
  if(prev)for(let i=0;i<n;i++){
   const k=(i+1)%n;
   b.quad(prev[i],ring[i],ring[k],prev[k],col);
  }
  prev=ring;
 }
 b.masonry(0);
}
function woodland(T,light,book,b,seed,alpine=false){
 const stems=[];
 function stem(x,y,z,X,Y,Z,r,R){stems.push(x,y,z,X,Y,Z,r,R)}
 const r=random(seed),cold=book.landmark==='ice',pink=book.landmark==='pagoda',autumn=[6,19,21].includes(book.index);
 const boughs=cold?['#5898ae','#82b7c3','#c8ebed']:pink?['#e26369','#ff967a','#ffbac6']:
   autumn?['#a4473f','#e98333','#ffba44']:['#23645e','#398765','#7aad57'];
 const grass=cold?'#b5e3ec':autumn?'#b3a54b':'#75a844';
 const bark=cold?'#535877':'#583449',p=[],dims=[],colors=[],paints=new Map();
 const styles=[];
 let crownPadding=8;
 function spray(x,y,z,width,height,color,cell,volume=false,angle,style){
  crownPadding=max(crownPadding,1.22*max(width,height)+.8);
  if(!paints.has(color))paints.set(color,new T.Color(color));
  const tone=paints.get(color);
  let f=r()*87+(alpine===2?2*plotSeed:alpine?plotSeed:0);
  if(angle!=null)f=floor(f)+(angle/TAU+2)%1;
  // The sign identifies coppice without consuming a second random seed.
  if(volume&&cell!==3&&cell!==6)f=-f-1;
  // Keep one byte per planting. The full tree chooses a leaf family once
  // and the detail pass reads it without re-seeding the rest of the tile.
  styles.push(style??(cell===6?2:cell===7?3:cell===4?14:cell===3?1:
    cell===2?8:cell===1?6:0));
  p.push(x,y,z);dims.push(width,height,cell,f);colors.push(tone.r,tone.g,tone.b);
 }
 function bush(x,y,z,s,color=grass,cell=0,variant){
  const index=cell===7?11:variant??floor(12*landHash(floor(x*1.33),floor(z*1.33)));
  const [name,span,rise,red,green,blue]=coppice[index];
  const h=s*rise;
  spray(x,y+h*.33,z,s*1.54*span,h,color,cell,true,null,leavesByName[name]);
  const i=colors.length-3;
  colors[i]*=red;colors[i+1]*=green;colors[i+2]*=blue;
 }
 function flowers(x,y,z,s){
  spray(x,y+s*.381,z,s*1.91,s,r()<.5?'#69a96d':'#7cbb92',cold||r()<.398?4:5);
 }
 function ivy(x,y,z,s,len,angle){
  const a=angle??atan2(x,z),flourish=sin(x*3.42+z*7.06);
  spray(x,y-len*.48,z,s,len,cold?'#84cacc':flourish>.22?'#70ab45':'#379269',6,false,a);
  bush(x,y-.12,z,s*(alpine?.287:.414),cold?grass:flourish>.1?'#7fa147':'#408967',flourish>.8?7:1);
 }
 function firTree(x,y,z,h,snow,near=false){
  const lift=.66*h;
  stem(x,y-.29,z,x,y+1.94*h,z,h*.046,h*.009);
  const tint=snow?(r()>.37?'#497e91':'#38587e'):r()>.46?'#195650':'#305f59';
  const radius=h*(.212+.107*r())*1.065;
  b.limb(x,y-.29,z,h*.046,h*.009,1.94*h+.29,'#483440',6,0,0,.44);
  // Keep a deep evergreen core under the snowy upper tiers. Sweep
  // the larger branches away from the trunk in staggered whorls.
  const mature=near&&alpine&&h>5;
  spray(x,y+lift+.52*h*1.32,z,radius*(mature?1.71:2.18),h*1.082*1.32,tint,3,true);
  if(mature){
   for(let j=0;j<10;j++){
    const t=j/10,a=x*.47+z*.83+2.4*j,dy=lift+1.32*h*(.33+.55*t);
    const len=radius*(.85-.64*t)*(.91+.13*sin(a));
    const dx=cos(a)*len,dz=sin(a)*len;
    b.limb(x,y+dy,z,h*.014,.018,-.27*len,'#553942',4,dx,dz);
    spray(x+dx*.84,y+dy-.24*len,z+dz*.84,len*1.44,len*.66,snow?'#8faaba':'#357364',2,false,null,8);
   }
  }
  // Keep the old seed stream stable when removing the flat side clumps.
  const limbs=near?8:alpine?7:4;
  for(let i=0;i<limbs;i++)r();
 }
 // Trained street trees. Form the first fork above the fascia, then
 // spread a vaulted crown along the shops and out over the walking lane.
 function avenue(x,y,z,clear,span,street,pink=false,rand=r,snow=false){
  const palette=snow?['#35616a','#578885','#a2c7be','#e1eef3']:
   pink?['#a54064','#df7283','#ffa39a','#ffd5b5']:['#21545c','#337a60','#72a446','#b0ca58'];
  const trunk=pink?'#704349':'#684344',radius=clear*.054;
  const lean=street*.9,heel=[x+lean,y+clear,z];
  stem(x,y-.44,z,...heel,radius*1.38,radius*.72);
  // Carry a single leader through the crown. Give every scaffold limb
  // its own collar along it, leaving the sign and shop approach clear.
  const leader=(t,w)=>[heel[0]+span*.086*t*sin(z+1.5),heel[1]+span*t,
   z+span*.105*t*cos(x),radius*w];
  bough(T,b,[[x,y-.44,z,radius*1.38],[x+.07*lean,y+1.14,z,radius*.97],
   [x+lean*.51,y+.55*clear,z+.18*sin(z),radius*.86],leader(0,.72),
   leader(.33,.49),leader(.74,.085)],trunk,9);
  for(let i=0;i<5;i++){
   const a=i*2.4+x,u=cos(a)*radius*2,v=sin(a)*radius*2;
   b.limb(x+u,y-.08,z+v,radius*.55,radius*.33,radius*3,trunk,5,.12*lean-u,-v);
  }
  for(let i=0;i<12;i++){
   const a=i*2.4+z,t=i/12,l=span*(.59-.35*t);
   // Keep the long lateral branches on the pavement side of a tight verge.
   const u=l*(.56*street+(.72-.10*abs(street))*cos(a)),v=sin(a)*l;
   const drop=span*(.42+.51*t+.064*sin(3*a)),w=span*(.69+.36*rand());
   const fork=leader(.012+.35*t,.45-.22*t),bend=.13*sin(a*1.7);
   const tip=[heel[0]+u,heel[1]+drop,heel[2]+v,radius*.06];
   const elbow=(f,h,s)=>[mix(fork[0],tip[0],f)-v*s,mix(fork[1],tip[1],h),
    mix(fork[2],tip[2],f)+u*s,radius*(.42-.3*f-.11*t)];
   const mid=elbow(.65,.56+.1*cos(a),bend);
   bough(T,b,[fork,elbow(.25,.32,.5*bend),mid,tip],trunk,5);
   const [X,Y,Z]=tip,k=floor(i/3);
   spray(X,Y,Z,w*1.23,w*.73,palette[k],pink?7:i%2,true,a);
   spray(X+.12*u,Y+w*.23,Z+.12*v,w,w*.57,palette[min(k+1,3)],pink?7:1);
   if(i<5)spray(mid[0],mid[1]+.16*span,mid[2],w*.82,w*.57,palette[0],pink?7:0,false,a+1.3);
  }
 }
 function tree(x,y,z,h,near=true){
  if(cold)return firTree(x,y,z,h,true,near);
  const pine=(!pink&&!autumn&&r()<(book.landmark==='beacon'?.571:.31));
  const tint=boughs[floor(r()*3)],lean=(r()-.5)*.165*h;
  if(!near){
   stem(x,y-.18,z,x+lean,y+1.79*h,z,h*.057,h*.013);
   b.limb(x,y-.18,z,.057*h,.013*h,h*1.79+.18,bark,6,lean);
   if(pine)spray(x+lean,y+h*1.38,z,h*(.45+r()*.36),h*1.39,tint,3);
   else spray(x+lean,y+h*1.461,z,h*1.33,h*1.26,tint,pink?7:1);
   return;
  }
  const angle=r()*TAU;
  const style=pink?3:autumn?(lean>0?4:10):[0,6,11,12][floor(angle*4/TAU)];
  b.limb(x,y-h*.035,z,h*.057,h*.021,h*1.593,bark,6,lean);
  stem(x,y-h*.035,z,x+lean,y+h*1.558,z,h*.057,h*.021);
  for(let i=0;i<3;i++){
   const a=angle+i*TAU/3;
   b.limb(x+cos(a)*h*.084,y-.032,z+sin(a)*h*.084,h*.044,.012,h*(.186+.009*i),bark,5,-cos(a)*h*.082,-sin(a)*h*.082);
  }
  if(pine){
   b.limb(x+lean,y+h*1.55,z,h*.024,.006,h*.416,bark,5);
   stem(x+lean,y+h*1.55,z,x+lean,y+h*1.966,z,h*.024,.006);
   spray(x+lean,y+h*1.412,z,h*.84,h*1.43,tint,3,true);
   for(let k=0;k<28;k++)r();
  }else{
   for(let k=0;k<8;k++){
    const a=angle+2.4*k,l=h*(.21+.171*r())*(1-.079*k);
    const xx=x+lean+cos(a)*l,zz=z+sin(a)*l;
    const H=h*(1.15+.101*k+.051*r()),w=h*(.379+.159*r())*1.32;
    const joint=h*(.87+.087*k),offset=lean*(joint/h+.035)/1.593;
    b.limb(x+offset,y+joint,z,h*.031,h*.01,H-joint,bark,5,xx-x-offset,zz-z);
    spray(xx,y+H,zz,w*1.232,w,pink?boughs[k<3?0:k<6?1:2]:k<4?boughs[0]:tint,pink?7:k%2,false,null,style);
    spray(xx+.19*w*cos(a),y+H+.183*w,zz+.151*w*sin(a),w*.848,w*.591,tint,pink?7:1,false,null,style);
   }
  }
 }
 function mesh(){
  // Each root is stored just once. The CPU survey and the distant
  // shader read the same arrays after any town lot transforms.
  const geo=new T.InstancedBufferGeometry();
  for(const [name,data,size] of [['position',p,3],['color',colors,3],['sizeType',dims,4]])
   geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(data),size));
  geo.leafStyles=new Uint8Array(styles);
  geo.streamedPlot=!!alpine;
  if(stems.length)geo.stems=new Float32Array(stems);
  geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));
  geo.setIndex([0,1,2,2,1,3]);geo.instanceCount=p.length/3;
  geo.computeBoundingSphere();geo.boundingSphere.radius+=crownPadding;
  const crowns=new T.Mesh(geo,light.foliage);
  crowns.renderOrder=1;
  return crowns;
 }
 function plot(){
  const first=p.length,start=stems.length;
  return transform=>{
   for(let k=first;k<p.length;k+=3)transform(p,k);
   for(let k=start;k<stems.length;k+=8){transform(stems,k);transform(stems,k+3)}
  };
 }
 return {spray,bush,tree,avenue,firTree,flowers,ivy,mesh,grass,plot,stem};
}
