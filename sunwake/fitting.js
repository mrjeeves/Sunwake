// The numbers are landmarks on the 512-unit painting cells. Widths are
// half-extents. Cheek and crown have independent profiles for each animal.
// cx, cy, rx, ry, cheek expansion, eye line, eye x, nose y, muzzle depth,
// ear centre (x,y), painted radii, tip lean, head width, height, depth
const facePatterns=[
 [259,270,191,174,.22,263,92,318,.097,167,160,64,80,.32,.271,.237,.216],
 [257,282,169,166,.39,270,99,340,.086,109,90,49,134,.41,.252,.237,.215],
 [258,274,197,172,.31,279,87,357,.144,151,128,57,118,.51,.278,.242,.219],
 [258,257,216,182,.14,230,109,265,.115,196,191,30,35,.28,.291,.246,.223],
 [257,286,175,167,.39,280,109,356,.101,125,119,46,106,.24,.268,.23,.213],
 [259,260,207,175,.122,262,105,344,.118,157,137,43,59,.44,.258,.228,.222]
];
const livery=['#242440','#244125','#a6442a','#50203d','#143355','#201c2f'];
const postalSpecies={rabbit:[1,0],fox:[2,1],otter:[3,4]};
// Nape, crown and cheek in the same display space as the portrait plates.
const mantle=[
 [0xb86d36,0xda9052,0xfac58b],[0xdfb690,0xf2cfac,0xffeed8],
 [0xaf4820,0xd86727,0xffe4cb],[0x7f4934,0xa26a46,0xe9b27f],
 [0xa33e1d,0xcb6735,0xf6c194],[0xe9c6b5,0xffeee3,0xffe7d9]
];
function fittedAnimal(T,species,near,aloft){
 const [cx,cy,rx,ry,puff,eyes,ex,ny,snout,earX,earY,ew,eh,lean,W,H,D]=facePatterns[species];
 const joins=[];
 const p=[],ink=[],surface=[],bones=[],faces=[],J=.84;
 const mouse=species===0,bunny=species===1,fox=species===2,otter=species===3,squirrel=species===4,erm=species===5;
 const eyeY=J+(cy-eyes)*H/ry,eyeX=ex*W/rx,noseY=J+(cy-ny)*H/ry;
 // All pieces are indexed, including fingertips and hems. Joint, side and
 // expression weights travel in the vertex stream, not a skeleton texture.
 function grid(n,m,joint,side,type,col,at,reverse=false){
  const start=p.length/3,colour=new T.Color(col);
  if(n>=6&&type!==7&&joint!==11)joins.push(start,n,m);
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const [x,y,z,a=0,b=0,d=1,eye=0,tip=0,axis=side]=at(i/n,j/m);
   p.push(x,y,z);surface.push(a,b,type,d);
   ink.push(colour.r,colour.g,colour.b);bones.push(joint,axis,eye,tip);
   if(i&&j){
    const l=start+j*(n+1)+i,k=l-n-1;
    if(reverse)faces.push(k-1,l-1,k,k,l-1,l);
    else faces.push(k-1,k,l-1,k,l,l-1);
   }
  }
 }
 function oval(x,y,z,w,h,r,col,bone=0,d=0,n=9,slant=0,material=0){
  grid(near?n:6,near?max(4,floor(n*.64)):4,bone,d,material,col,(u,v)=>{
   const a=u*TAU,b=PI*(v-.5),q=cos(b),s=sin(b);
   return [x+w*sin(a)*q+slant*s,y+h*s,z+r*cos(a)*q,u,v,.84+.16*v];
  });
 }
 const fur=furs[species][0],cream=furs[species][1],gold='#eaa544',shadow='#35213a',leather='#442337';
 const bell=v=>Math.exp(-v*v);
 function facial(u,v){
  const lat=PI*(v-.5),l=sin(lat),m=cos(lat),a=(u-.5)*TAU,c=cos(a),f=sin(a);
  const bulge=1+puff*.66*bell((l+.31)*2.29);
  const x=W*f*m*bulge,y=J+H*l;
  const eye=bell((abs(x)-eyeX)/.048)*bell((y-eyeY)/.055)*ramp(.24,.75,c);
  const pad=bell((abs(x)-.039)/.081)*bell((y-noseY+.019)/.066);
  const nose=bell(x/(otter?.061:.033))*bell((y-noseY)/.031);
  const z=D*m*c+ramp(0,.85,c)*(snout*(.50*pad+.53*bell(x/.09)*bell((y-noseY)/.085))+.017*nose)
         +.021*eye+.019*bell((l+.41)*3)*c;
  // A second chart combs out from just above the eyes to the nape.
  // Fold across the midline so no triangle crosses a texture wrap. The
  // head has no left/right joint or ear weight, so reuse those two slots.
  const q=c*m;
  const across=Math.atan2(abs(f)*m,l+.22*q+1.72*min(q,0)**2)/PI;
  const along=Math.acos(clamp(.916515*c*m+.4*l,-1,1))/PI;
  return [x,y,z,cx+f*m*rx*bulge,cy-ry*l,.94+.06*m,eye,along+.046*f*m,across];
 }
 grid(near?76:28,near?50:17,3,0,1,fur,facial);
 // Use the existing vertex tint for the soft colour transitions off the
 // face. The portrait alone can't supply the sides or back of a head.
 const [base,crown,chin]=mantle[species];
 for(let i=0;i<p.length;i+=3){
  const y=(p[i+1]-J)/H,z=p[i+2]/D;
  const light=ramp(-.7,.93,y)*.7+.3*ramp(-.87,.55,z);
  const bib=ramp(.17,-.25,y-.12*z)*ramp(-.81,.31,z);
  for(let k=0;k<3;k++){
   const shift=16-8*k;
   ink[i+k]=mix(mix(base>>shift&255,crown>>shift&255,light),chin>>shift&255,bib)/255;
  }
 }
 // Cup the pinna and turn the ears back a little. The rabbit's taller
 // tips borrow matching fur at the edge of its plate.
 for(const d of [-1,1]){
  const r=[.117,.078,.104,.048,.073,.066][species],h=[.122,.195,.166,.053,.145,.081][species];
  const X=[.215,.144,.198,.259,.183,.197][species],Y=[.982,1.112,1.022,.925,1.031,1.001][species];
  grid(near?26:10,near?21:7,7,d,2,fur,(u,v)=>{
   const a=TAU*u,l=2*v-1,taper=fox||squirrel?1-.67*l:1;
   const s=sqrt(max(0,1-l*l)),x=sin(a)*s*taper,c=cos(a)*s;
   let U=earX+ew*sin(a)*s*taper*d+lean*l*eh,V=earY-l*eh;
   if(bunny)V=max(6,V);
   const depth=.046*c-(c>0?.037*bell(l*1.89)*bell(x*2.4):0);
   return [d*X+x*r+d*lean*h*l,Y+l*h,-.035+depth-.038*l,cx+d*U,V,.88+.12*v,0,c];
  });
  if(near)for(let i=0;i<4;i++){
   const start=.064+i*.007,drop=i*.021-(otter?.012:.034);
   const y=noseY-(otter?.035:.006)-.012*i;
   const l=(y-J)/H,w=W*sqrt(1-l*l)*(1+puff*.66*bell((l+.31)*2.29));
   const q=facial(.5+Math.asin(start/w)/TAU,.5+Math.asin(l)/PI);
   grid(12,1,3,d,7,'#ffe5bd',(u,v)=>[
    d*(start+u*(.254+.031*sin(i*15))),y-u*drop+.012*sin(u*PI)+(.0027-.002*u)*(v-.5),q[2]-.006-u*u*.058+.028*u,0,0,.86-u*.19
   ],d<0);
  }
 }
 // Narrow peak, piped band and polished regimental badge. Hats share
 // the head joint. Their crowns nest between the ears.
 // The three lead couriers keep their field insignia when they put on
 // a formal coat. Their little fixtures turn with the head and ears.
 if(aloft&&fox){
  oval(.073,1.041,.056,.186,.055,.16,'#184947',3,0,24,.037);
  oval(.064,1.024,.149,.168,.013,.113,'#163f3d',3,0,21);
  oval(.056,1.062,.203,.023,.023,.009,gold,3,0,11,0,5);
  for(const d of [-1,1])oval(.061+.022*d,1.064,.205,.019,.006,.008,cream,3,0,10,.01*d);
  oval(.176,1.088,.148,.027,.071,.014,cream,3,0,17,.029);
 }
 if(aloft&&otter){
  oval(-.033,1.047,.023,.202,.062,.171,'#8f2836',3,0,25,.024);
  oval(.022,1.11,.075,.024,.023,.024,gold,3,0,11,0,5);
  for(const d of [-1,1]){
   grid(near?32:14,7,3,d,5,gold,(u,v)=>{
    const a=u*TAU,b=v*TAU,r=.076+.005*cos(b);
    return [d*(eyeX+r*cos(a)),eyeY+r*sin(a),.237-.037*cos(a)+.005*sin(b)];
   });
   oval(d*.229,eyeY+.006,.107,.009,.007,.105,gold,3,0,9,0,5);
  }
  oval(0,eyeY+.004,.274,.075,.005,.005,gold,3,0,11,0,5);
 }
 if(aloft&&bunny){
  for(const d of [-1,1])oval(-.115+d*.04,1.044,.137,.052,.035,.019,'#b22c4b',3,0,14,.015*d);
  for(let i=0;i<6;i++)oval(-.115+.022*sin(i*PI/3),1.044+.022*cos(i*PI/3),.16,.017,.017,.011,cream,3,0,10);
  oval(-.115,1.044,.173,.016,.016,.012,gold,3,0,10,0,5);
 }
 if(!erm&&!aloft){
  const brim=[[1.004,.169],[1.019,.186],[1.026,.189],[1.057,.187],[1.062,.192],[1.099,.226],[1.125,.218],[1.152,.146],[1.158,.001]];
  grid(near?33:16,8,4,0,8,0xffffff,(u,v)=>{
   const a=TAU*u,[y,r]=brim[round(v*8)],x=r*sin(a);
   return [x,y+.042*x,r*cos(a)*.924,u,v,.8+.15*v];
  });
  oval(0,1.019,.144,.181,.013,.128,'#191326',4,0,18,.002,9);
  oval(0,1.075,.197,.031,.031,.013,gold,4,0,13,0,5);
  if(near)oval(0,1.075,.206,.022,.022,.007,'#763729',4,0,11);
  for(const d of [-1,1]){
   oval(d*.176,1.039,.041,.013,.014,.017,gold,4,0,8,0,5);
   if(near)oval(.004*d,1.075,.212,.004,.019,.002,gold,4,0,8,.01*d,5);
  }
 }
 // A tailored pear-shaped coat with a rounded hem, a high collar and a
 // separate, articulated sleeve. Front panels have a true cylindrical UV.
 const bands=[[.232,.163,.139],[.247,.203,.17],[.268,.21,.181],[.315,.202,.18],[.374,.19,.166],[.436,.17,.153],[.5,.169,.146],[.555,.199,.146],[.593,.166,.136],[.619,.124,.116],[.669,.108,.107]];
 const sampleBand=sculpt(T).profile;
 grid(near?56:22,(bands.length-1)*(near?3:1),0,0,3,0xffffff,(u,v)=>{
  const [y,w,r]=sampleBand(bands,v),a=(u-.5)*TAU;
  const x=w*sin(a),z=r*cos(a);
  return [x,y,z,.5+a*.428,(.622-y)/.386,.89+.11*sin(v*PI)];
 });
 oval(0,.252,0,.191,.035,.153,shadow);
 oval(0,.621,0,.124,.08,.114,cream,0,0,12);
 // The steward leans on one paw and serves with the other. Cut his
 // sleeves from inside the coat, over the shoulders and round the elbows.
 // Each cross section is [forward, out, up, width, depth] in coat space.
 function serviceSleeve(d){
  const tray=d>0,X=tray ? .196 : .209,Y=tray ? .442 : .438;
  const profile=[
   [-.081,.112,.526,.018,.024],[-.065,.147,.527,.060,.060],
   [-.039,.168,.523,.079,.079],[-.004,.181,.518,.084,.087],
   [.033,.194,.509,.082,.090],[.067,.205,.491,.079,.087],
   [.099,.213,.469,.078,.082],[.125,.216,.455,.082,.080],
   [.144,.216,.447,.075,.076],[.162,.215,.441,.081,.079],
   [.182,.213,.439,.078,.076],[.196,.211,.437,.073,.074],
   [.213,.208,.436,.076,.075],[.237,X+.004,Y-.002,.071,.072],
   [.258,X+.002,Y,.072,.071],[.268,X,Y,.076,.074],
   [.284,X,Y,.076,.074],[.291,X,Y,.072,.071],[.296,X,Y,.056,.056]
  ];
  const round=near?36:16;
  grid(round,(profile.length-1)*(near?2:1),12,d,4,0xffffff,(u,v)=>{
   const [z,x,y,rx,ry]=sampleBand(profile,v);
   const a=u*TAU,pleat=1+.032*sin(5*a+z*37)*sin(PI*v);
   return [d*x+rx*cos(a)*pleat,y+ry*sin(a)*pleat,z,u,v,.91+.08*sin(a)];
  });
  // Separate gold braid and turned linen at the wrist. Keep the
  // cuff, fingertips and china rigid together beyond the last fold.
  function band(rows,col,kind){
   grid(round,rows.length-1,12,d,kind,col,(u,v)=>{
    const [z,r]=rows[Math.round(v*(rows.length-1))];
    return [d*X+r*cos(u*TAU),Y+r*sin(u*TAU),z,u,v,.95];
   });
  }
  band([[.273,.074],[.275,.078],[.281,.078],[.283,.074]],gold,5);
  band([[.29,.061],[.299,.067],[.321,.066],[.328,.061],[.329,.042]],'#fff0d4',0);
  if(near){
   for(const z of [.225,.25])oval(d*(X+.06),Y+.043,z,.009,.009,.009,gold,12,d,10,0,5);
   oval(d*(X+.059),Y+.026,.311,.009,.01,.009,gold,12,d,10,0,5);
  }
  // The left palm rests flat. The other opens just beneath the saucer.
  oval(d*X,Y,.365,.067,.055,.078,fur,12,d,18,0,6);
  for(let j=-1;j<=1;j++){
   const z=.418-.009*abs(j);
   oval(d*X+.033*j,Y+(tray ? .014 : -.018),z,.025,.032,.031,fur,12,d,13,0,6);
  }
  oval(d*(X-.055),Y+(tray ? .022 : -.012),.382,.027,.032,.042,fur,12,d,13,0,6);
 }
 // A seated ermine. The thigh tucks under the curved hem. The boot
 // soles rest on the runner while the paws remain free to serve tea.
 function breeches(d){
  const x=d*.096;
  oval(x,.224,.079,.083,.079,.144,'#342543',0,d,16);
  oval(x,.199,.183,.078,.071,.073,'#42304d',0,d,15);
  const gaiter=[[.033,.065,.079,.204],[.084,.069,.076,.196],[.109,.059,.065,.184],[.14,.061,.066,.179],
   [.16,.068,.071,.182],[.179,.068,.074,.182],[.19,.066,.066,.182]];
  grid(near?20:10,gaiter.length-1,0,d,10,'#542c2a',(u,v)=>{
   const [y,w,r,z]=gaiter[round(v*(gaiter.length-1))],a=u*TAU;
   return [x+w*sin(a),y,z+r*cos(a),u,v];
  });
  oval(x,.034,.231,.078,.054,.12,'#562a2d',0,d,19,.002,10);
  oval(x,.002,.236,.079,.016,.122,'#24142a',0,d,17);
  oval(x,.155,.184,.071,.014,.073,'#81402d',0,d,16,0,10);
  oval(x,.086,.251,.059,.017,.023,leather,0,d,13,0,10);
  oval(x,.089,.272,.025,.014,.007,gold,0,d,12,0,5);
  oval(x,.089,.279,.016,.008,.002,leather,0,d,9);
  oval(x,.151,.257,.009,.009,.007,gold,0,d,9,0,5);
 }
 if(erm){
  // A dark-tipped tail curls past the seat rail, clear of the gangway.
  const path=[[0,.294,-.106,.033],[.084,.279,-.182,.034],[.132,.269,-.256,.039],
   [.191,.162,-.268,.046],[.234,.087,-.235,.046],[.27,.067,-.158,.042],[.298,.071,-.132,.001]];
  const interp=sculpt(T).profile;
  grid(near?16:8,near?28:12,0,0,6,fur,(u,v)=>{
   const [x,y,z,r]=interp(path,v),a=u*TAU;
   return [x+r*sin(a),y+r*cos(a)*(1-v*1.62),z+r*cos(a)*sin(PI*v*.72),u,v];
  });
 }
 for(const d of [-1,1]){
  if(erm){breeches(d);serviceSleeve(d);continue}
  oval(.091*d,.178,0,.069,.144,.069,'#3a2938',1,d);
  oval(.091*d,.063,.031,.082,.06,.118,leather,1,d,12);
  if(near){
   oval(.091*d,.027,.036,.084,.017,.119,shadow,1,d,11);
   oval(.091*d,.101,.101,.039,.016,.012,gold,1,d,10,0,5);
   oval(.091*d,.102,.112,.031,.009,.006,leather,1,d,8);
   oval(.091*d,.124,0,.073,.013,.074,'#684133',1,d,13);
  }
  // Sleeve in bind pose. Forearms bend separately when greeting a pilot.
  oval(.183*d,.445,.015,.072,.129,.076,0xffffff,2,d,13,-.021*d,4);
  oval(.204*d,.362,.034,.072,.039,.075,0xffffff,2,d,12,0,4);
  oval(.204*d,.357,.035,.073,.009,.077,gold,2,d,12,0,5);
  oval(.204*d,.337,.04,.066,.023,.07,'#ffebbc',2,d,12);
  oval(.203*d,.286,.055,.06,.064,.058,fur,2,d,13,0,6);
  if(near){
   for(let j=-1;j<2;j++){
    oval(.203*d+j*.028,.242+.007*j*j,.071,.021,.034,.031,fur,2,d,9,0,6);
    oval(.203*d+j*.028,.24+.007*j*j,.099,.012,.013,.006,mouse?'#cc7971':'#683b32',2,d,8);
   }
   oval(.164*d,.284,.081,.026,.042,.029,fur,2,d,8,.009*d,6);
   oval(.203*d,.287,.11,.027,.021,.006,mouse?'#cc7971':'#683b32',2,d);
  }
 }
 // Tail grows from the lower spine, including the squirrel's curled plume.
 if(!erm)grid(near?13:7,near?19:7,8,0,6,fur,(u,v)=>{
  const a=u*TAU,phase=v*2.44,size=sqrt(max(0,sin(PI*v)));
  const r=size*[.016,.073,.091,.049,.132][species],lo=bunny||otter||mouse;
  return [r*sin(a)+(bunny?0:.28)*sin(phase),.26+v*(lo?(bunny?.16:-.167):.51),-.118-(lo?(bunny?.06:.42)*v:.207*sin(phase))+r*cos(a),u,v,.87+.13*v];
 });
 if(aloft){
  // A hovering courier stands on the spine of a folded letter. Its flap
  // drapes over the leading edge and the wax seal faces the approaching pilot.
  const paper='#fff2c9',lining='#c87540',pale='#ffdaa1';
  const W=.293;
  grid(2,1,10,0,0,paper,(u,v)=>[(u-.5)*W*2,.001,.16-v*.321]);
  for(const d of [-1,1]){
   grid(1,1,10,0,0,pale,(u,v)=>[d*W,-.088+v*.089,(u-.5)*.321],d>0);
   grid(2,1,10,0,0,pale,(u,v)=>[(u-.5)*W*2,-.088+v*.089,d*.16],d<0);
   grid(2,1,10,0,0,lining,(u,v)=>[(u-.5)*W*2,-.084+v*.009,d*.161],d<0);
   grid(1,1,10,0,0,paper,(u,v)=>[u*d*W,-.085*(1-u)*(1-v)+.002,.164+v*.003],d<0);
   grid(1,1,10,0,5,gold,(u,v)=>[u*d*W,-.083*(1-u)+.001+v*.006,.168],d<0);
   for(let i=0;i<3;i++){
    // The pinions open in sequence and twist toward their tips.
    grid(near?12:6,4,11,d,0,i===2?'#ffdf91':i===1?'#ffeac3':'#fff9df',(u,v)=>{
     const w=sin(PI*u)**.58;
     const x=.243+(.302-i*.051)*u;
     const y=-.047+(.137-.071*i)*u+.069*u*u+(.5-v)*.098*w;
     return [d*x,y,-.064+.087*i+.033*w*sin(v*PI)-.08*u,0,0,.88+.12*w];
    },d>0);
   }
  }
  grid(1,1,10,0,0,lining,(u,v)=>[(u-.5)*W*2,-.088,(v-.5)*.322]);
  oval(0,-.056,.171,.045,.046,.014,'#ae2431',10,0,14);
  oval(0,-.055,.178,.035,.035,.011,'#ed4933',10,0,14);
  for(let j=0;j<10;j++){
   const r=j%2?.011:.026,R=j%2?.026:.011;
   const a=j*PI/5,b=(j+1)*PI/5;
   grid(1,1,10,0,5,gold,(u,v)=>[mix(sin(a)*r,sin(b)*R,u)*v,-.055+mix(cos(a)*r,cos(b)*R,u)*v,.191]);
  }
 }
 const geo=new T.InstancedBufferGeometry();
 geo.setIndex(faces);geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('cloth',new T.Float32BufferAttribute(surface,4));geo.setAttribute('bone',new T.Float32BufferAttribute(bones,4));
 geo.setAttribute('ink',new T.Float32BufferAttribute(ink,3));geo.computeVertexNormals();
 // Texture charts split at the back of each ring. Carry the averaged
 // normal across that split, leaving the two UV coordinates independent.
 const normal=geo.attributes.normal.array;
 for(let i=0;i<joins.length;i+=3){
  const n=joins[i+1],m=joins[i+2];
  for(let j=0;j<=m;j++){
   const a=3*(joins[i]+j*(n+1)),b=a+3*n;
   if(abs(p[a]-p[b])+abs(p[a+1]-p[b+1])+abs(p[a+2]-p[b+2])>1.e-5)continue;
   const x=normal[a]+normal[b],y=normal[a+1]+normal[b+1],z=normal[a+2]+normal[b+2];
   const f=1/max(1.e-8,hypot(x,y,z));
   normal[a]=normal[b]=x*f;normal[a+1]=normal[b+1]=y*f;normal[a+2]=normal[b+2]=z*f;
  }
 }
 return geo;
}
// Cloth and fur share a pair of compressed plates across every world and coach.
function tailor(T,sky){
 const uniform={...sky.U,readyToDress:{value:0}};
 const plates=booksOfPaint.slice(3,5);
 for(const [i,name] of ['faces','silk'].entries()){
  const t=new T.Texture(plates[i]);t.flipY=false;
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  uniform[name]={value:t};
 }
 function ready(){
  for(const n of ['faces','silk'])uniform[n].value.needsUpdate=true;
  uniform.readyToDress.value=1;
 }
 if(plates.every(i=>i.complete&&i.naturalWidth))ready();
 else Promise.all(plates.map(i=>i.decode())).then(ready).catch(()=>{});
 const clothShader=new T.ShaderMaterial({side:T.DoubleSide,uniforms:uniform,
 vertexShader:sky.common+`
 attribute vec4 bone,cloth,foot,pose,act,pattern,trim,sole;
 attribute vec3 ink;
 varying vec4 tex,fabric,look;
 varying vec3 P,N,dye,local;
 varying float gaze,blink,boneTip,presence;
 vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c)*p;}
 void main(){
  float part=bone.x,side=bone.y,kind=cloth.z,walk=pose.z,beat=pose.x*6.2831853;
  presence=sole.z;
  float k=act.x,h=act.y,t=clock+act.w,species=pattern.x;
  vec3 p=position,n=normal;
  float hello=.155+.155*sin(clock*1.83)+salute*1.65;
  float curl=trim.x;
  tex=cloth;local=kind==1.?vec3(bone.yw,p.z):p;
  look=vec4(pattern.yzw,species);
  fabric=vec4(k,trim.y,trim.z,trim.w);dye=ink;
  // Only garments need a livery index. Fur uses the figure's scale to
  // retire fine grain at the same apparent size on couriers and riders.
  if(kind==1.||kind==2.||kind==6.||kind==7.)fabric.x=h;
  float work=max(0.,-pose.y);
  float greet=max(0.,pose.y)*(.45+.55*smoothstep(-.15,.34,sin(t*1.47)));
  blink=1.-smoothstep(.027,.129,abs(mod(t,3.83)-.39));
  gaze=bone.z;boneTip=bone.w;
  if(part==1.){
   // During stance the sole travels backward by precisely the distance
   // the hips advance. The other shoe clears the paving on its return.
   float phase=fract(pose.x+step(0.,side)*.5);
   float swing=max(0.,phase*2.-1.);
   float lift=sin(3.14159265*swing);
   float reach=sole.x*(.25-phase+smoothstep(.5,1.,phase));
   float ankle=1.-smoothstep(.128,.313,p.y);
   float roll=-atan(sole.y)+.135*lift*walk*(.5-swing);
   p.yz=rot(p.yz-vec2(.01,.032),roll*ankle)+vec2(.01,.032);
   p.z+=reach*ankle;
   p.y+=ankle*(sole.y*reach+.071*walk*lift*lift);
   roll*=ankle;
   if(sole.w!=0.){
    // Rotate each planted foot back against the body's pivot until
    // its partner has settled, then lift it to take the next step.
    float f=fract(abs(sole.w));
    float stepTime=clamp(2.*f-step(side*sign(sole.w),0.),0.,1.);
    float pivot=(f-smoothstep(0.,1.,stepTime))*sign(sole.w)*1.047198*ankle;
    p.xz=rot(p.xz,pivot);n.xz=rot(n.xz,pivot);
    p.y+=.044*ankle*sin(3.141593*stepTime);
   }
   if(act.z>0.){p.yz=rot(p.yz-vec2(.29,0.),-1.31*act.z)+mix(vec2(.29,0.),vec2(.252,.075),act.z);roll-=1.31*act.z;}
   n.yz=rot(n.yz,roll);
  }
  if(part==2.){
   vec3 pivot=vec3(side*.176,.539,0.);
   float a=-side*walk*.52*cos(beat)-.19-work*(.99+.23*sin(3.36*t+side));
   float b=side*(.115+step(.5,side)*greet*(2.17+.41*sin(t*7.))+.056*sin(t*2.5));
   vec3 arm=p-vec3(side*.176,.539,0.);
   arm.yz=rot(arm.yz,a);n.yz=rot(n.yz,a);
   arm.xy=rot(arm.xy,b);n.xy=rot(n.xy,b);p=arm+pivot;
  }
  if(part==12.){
   // Invert the 15 degree carriage yaw and the rig scale so the wrist
   // follows the china's carriage-space displacement, even round bends.
   vec3 shift=(side>0.?vec3(-.2588*.036,.071,.9659*.036):vec3(0.,-.007,0.))*hello/.993;
   float f=clamp((p.z-.031)/.229,0.,1.);
   float slope=6.*f*(1.-f)/.229;
   p+=shift*(f*f*(3.-2.*f));
   n.z=(n.z-slope*dot(n.xy,shift.xy))/(1.+slope*shift.z);
   n=normalize(n);
  }
  if(part==11.){
   float dist=abs(p.x)-.253;
   p.y+=dist*(.43*sin(t*5.53-2.7*p.z)-.053);
   p.z+=.11*dist*sin(t*5.53+1.27);
  }
  if(part==8.){
   float sw=.29*sin(t*2.17)+.22*walk*sin(beat);
   p.xz=rot(p.xz,sw);n.xz=rot(n.xz,sw);
   p=mix(p,vec3(0.,.29,0.),act.z);
  }
  if(part==4.){
   if(k!=0.&&k!=4.)p=vec3(0.,.84,0.);
   p.xy=rot(p.xy-vec2(0.,.94),-.093)+vec2(-.014,.949);
   n.xy=rot(n.xy,-.093);
  }
  if(part==3.||part==7.||part==4.){
   if(part==7.){
    float flick=side*(.185*sin(t*11.1+side)*pow(max(0.,cos(t*2.31+side)),11.)+.037*sin(t*2.75));
    vec2 hub=vec2(side*.179,.929);
    p.xy=rot(p.xy-hub,flick)+hub;n.xy=rot(n.xy,flick);
   }
   p.z-=.014*bone.z*blink;
   float nod=pose.w+.113*cos(1.82*t)+.032*sin(t*3.2);
   float tilt=.045*sin(2.38*t)+.103*greet+.193*curl;
   float pitch=.036*sin(t*2.23)+.11*curl-(species==2.?.18:.094)+work*(.24+.052*sin(3.36*t));
   if(species==5.)pitch+=.118*salute;
   p.y-=.63;
   p.yz=rot(p.yz,pitch);n.yz=rot(n.yz,pitch);
   p.xz=rot(p.xz,nod);n.xz=rot(n.xz,nod);
   p.xy=rot(p.xy,tilt);n.xy=rot(n.xy,tilt);
   p.y+=.612+.005*cos(2.69*t);
  }
  if(part!=1.)p.y+=(.004*sin(2.19*t)+.003*sin(3.16*t))*smoothstep(.29,.59,p.y)*(part==12.?1.-smoothstep(.03,.24,position.z):1.);
  if(part!=1.){
   p.y+=.019*walk*sin(beat)*sin(beat);
   p.x-=.016*walk*sin(beat)*smoothstep(.22,.59,p.y);
  }
  // Shift the shoulders out of a close fly-through, not the seated hips.
  if(species==5.){
   float h=smoothstep(.262,.414,position.y);
   p.xz+=vec2(-.162,-.149)*curl*h;
   p.y-=.061*curl*smoothstep(.531,.869,p.y);
  }
  p.xz=rot(p.xz,-foot.w);n.xz=rot(n.xz,-foot.w);
  N=n; P=p*h+foot.xyz;
  if(species==5.)P.y+=.007*hello*smoothstep(.257,.372,position.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,fragmentShader:sky.common+paintGLSL+finishGLSL+`
 uniform sampler2D faces,silk;
 uniform float readyToDress;
 varying vec4 tex,fabric,look;
 varying vec3 P,N,dye,local;
 varying float gaze,blink,boneTip,presence;
 vec2 tile(float layer,vec2 uv){
  return (vec2(mod(layer,3.),floor(layer/3.))+clamp(uv,vec2(.012),vec2(.988)))/vec2(3.,2.);
 }
 void main(){
  // Distant figures dissolve into the haze without shrinking their legs.
  if(presence<1.&&presence<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
  vec3 n=normalize(N+vec3(0.,.00001,0.)),v=normalize(cameraPosition-P);
  float kind=floor(tex.z+.5),s=floor(look.w+.5),d=length(cameraPosition-P),k=floor(fabric.x+.5);
  bool hair=kind==1.||kind==2.||kind==6.||kind==7.;
  float wet=0.,brass=kind==5.?1.:0.;
  float view=clamp(dot(v,n),0.,1.);
  float portrait=1.;
  vec3 paint=dye;
  if(kind==1.||kind==2.){
   vec2 uv=tex.xy;
   vec2 delta=vec2(abs(uv.x-look.x)-look.z,uv.y-look.y);
   float socket=1.-smoothstep(.81,1.29,length(delta/vec2(32.,36.)));
   // Eyelids pull over shaped corneas. Fur is sampled just above the lid.
   if(kind==1.){
    float lid=1.-smoothstep(-1.,3.,abs(delta.y-3.)-39.+blink*43.);
    float move=socket*smoothstep(.0,.29,blink);
    vec3 eye=texture2D(faces,tile(s,uv/512.)).rgb;
    paint=eye;
    if(blink>0.){
     vec3 cover=texture2D(faces,tile(s,(uv-vec2(0.,40.+delta.y*.74))/512.)).rgb;
     float line=smoothstep(.88,.97,blink)*(1.-smoothstep(1.,3.4,abs(delta.y-3.+.008*delta.x*delta.x)));
     paint=mix(eye,mix(cover,vec3(.16,.07,.073),line),move*(1.-lid));
    }
    portrait=smoothstep(.063,.161,local.z);
    wet=gaze*(1.-blink);
    if(s==5.)paint=mix(paint,vec3(.99,.866,.74),.021);
   }else{
    vec3 inner=texture2D(faces,tile(s,uv/512.)).rgb;
    float hollow=smoothstep(.08,.42,boneTip);
    paint=mix(dye,inner,hollow);
   }
   paint=mix(dye,paint,readyToDress*portrait);
  }else if(kind==3.||kind==4.){
   vec2 uv=tex.xy;
   vec3 weave=texture2D(silk,tile(k,vec2(.068,.759)+.041*sin(local.xy*43.))).rgb;
   float nap=dot(weave,vec3(.26,.63,.11));
   paint=fabric.yzw*(.65+min(nap,.6)*1.2);
   // Short folds of wool catch warm highlights above the piping.
   if(kind==4.){
    float seam=s==5.?.628-local.z:local.y;
    float cuff=smoothstep(.36,.383,seam)*(1.-smoothstep(.43,.49,seam));
    float fold=.5+.5*sin(156.*seam+2.41*sin(29.*local.x-20.*seam));
    float braid=1.-smoothstep(.002,.0034,abs(seam-.379-.005*sin(240.*local.x)));
    paint*=1.-cuff*.36*fold;
    paint=mix(paint,vec3(.87,.592,.302),braid*.83);
   }
   if(kind==3.){
    float show=1.-smoothstep(.41,.5,abs(uv.x-.5));
    vec3 coat=texture2D(silk,tile(k,uv)).rgb;
    paint=mix(paint,coat,show*readyToDress);
    brass=smoothstep(.42,.75,coat.r)*smoothstep(.12,.35,coat.r-coat.b)*show;
   }
  }else if(kind==8.){
   float band=smoothstep(.14,.18,tex.y)*(1.-smoothstep(.25,.32,tex.y));
   paint=fabric.yzw*(.74+.36*tex.y+.12*sin(18.85*tex.x));
   paint=mix(paint,vec3(1.,.703,.276)*(.743+.25*sin(tex.x*117.)),band);
   brass=band;
  }else if(kind==6.){
   vec2 lockUV=vec2(look.x,look.y-97.)+vec2(89.*sin(tex.x*6.283),76.*(tex.y-.5));
   paint=mix(dye,texture2D(faces,tile(s,lockUV/512.)).rgb,.87*readyToDress);
   if(s==2.&&local.z<0.)paint=mix(paint,vec3(.99,.883,.717),smoothstep(.66,.81,tex.y));
  }
  // Dye, satin nap and sleeve braid follow the cloth, including around
  // the back seam. Work in bind space so fibres never crawl when walking.
  float velvet=kind==3.||kind==4.?1.:0.;
  vec2 swatch=vec2(local.x+.784*local.z,local.y-local.z*.522);
  float weave=0.;
  float napMask=hair?1.-smoothstep(1.12,3.9,d/max(.01,fabric.x)):1.-smoothstep(2.9,10.,d);
  float relief=.00068*inkValue(paint);
  if(velvet>.5){
   weave=floss(swatch*vec2(247.,74.));
   vec2 thread=vec2(tex.x*121.,local.y*84.+local.z*118.);
   float warp=sin(6.283*thread.x)*sin(6.283*thread.y);
   float damask=floss(swatch*vec2(21.,29.)+.42*weave);
   float cut=smoothstep(.45,.85,abs(tex.x-.5)*2.);
   float hem=abs(local.y-.269);
   float piping=kind==3.?1.-smoothstep(.002,.0042,hem):0.;
   paint*=1.07+.143*damask+.093*weave*napMask;
   paint+=vec3(.031,.019,.045)*(.7+.38*damask);
   if(kind==3.){
    // Back yoke and paired darts, including on the seat-facing side.
    float back=smoothstep(.067,.117,-local.z);
    float pipingBack=1.-smoothstep(.0014,.0038,abs(local.y-.474-2.22*local.x*local.x));
    float stitches=.5+.5*sin(284.*local.x);
    paint=mix(paint,vec3(.847,.512,.21),back*pipingBack*(.38+.44*stitches));
    relief+=.00081*pipingBack*back;
    float seam=1.-smoothstep(.001,.004,abs(abs(local.x)-(.122+.033*cos(12.1*local.y))));
    paint*=1.-.29*seam*cut;
    paint=mix(paint,vec3(.773,.445,.178),.72*piping);
    brass=max(brass,.77*piping);
   }
   relief+=.00013*weave+.000072*warp*napMask+.0007*damask+.0008*piping;
  }else if(hair&&kind!=7.){
   // Two filtered reads of the existing grain map. Broad locks gently
   // bend the finer strokes. Both levels mip away as the camera recedes.
   float coat=kind==1.?1.-portrait:1.;
   relief*=.41;
   if(napMask*coat>0.){
    vec2 comb=kind==1.?local.xy*vec2(343.,39.):swatch*vec2(451.,59.);
    vec2 lock=texture2D(grain,comb*vec2(.195,.56)/256.).rg-.5;
    vec2 fiber=texture2D(grain,(comb+vec2(2.67*lock.y,0.))/256.).rg-.5;
    float stroke=(.62*lock.x+fiber.x+.39*fiber.y)*coat*(1.-wet);
    paint*=1.+.182*stroke*napMask;
    relief+=.00032*stroke;
   }
   if(kind==6.&&s==5.&&local.z<0.)paint=mix(paint,vec3(.127,.083,.154),smoothstep(.656,.746,tex.y));
  }else if(kind==10.){
   weave=floss(swatch*vec2(247.,74.));
   float burnish=floss(swatch*27.);
   paint=vec3(.284,.109,.107)*(.92+.27*burnish+.06*weave);
   relief+=.00009*weave;
  }
  n=raised(n,P,relief,napMask);
  // Let the tiny ridges catch light without breaking up the silhouette.
  float grazing=view;
  view=clamp(dot(v,n),0.,1.);
  float rim=pow(1.-(hair?grazing:view),2.58);
  vec3 L=normalize(sunDir),H=normalize(v+L);
  float sun=dot(L,n),shade=occlusion(P),up=n.y*.5+.5;
  float key=smoothstep(-.58,.97,sun)*(1.-.82*shade)*(1.-night*.84);
  float vellum=step(4.5,s);
  float lamp=(.5+.5*dot(n,vec3(-.677,.29,.59)))*(.7+.3*up);
  vec3 lit=mix(vec3(.71,.625,.68),vec3(.998,.952,1.06),up);
  lit*=mix(vec3(1.),vec3(.52,.56,.78),night);
  lit+=vec3(.32,.259,.129)*key;
  lit+=vec3(.249,.16,.067)*lamp*(night+.21+vellum*.22);
  float bounce=smoothstep(-.2,.84,dot(n,normalize(v+vec3(-.33,.32,0.))));
  vec3 col=paint*tex.w*(lit+.086*bounce);
  float sunlit=.31+.69*smoothstep(-.58,.43,sun);
  if(kind==3.||kind==4.){
   col*=.96-.23*smoothstep(.51,.608,local.y);
   col+=vec3(.076,.052,.036)*rim;
  }
  if(velvet>.5){
   float velvetLight=pow(max(0.,dot(n,normalize(v+vec3(-.57,.49,.68)))),6.);
   col+=vec3(.073,.064,.115)*velvetLight*(.76+.22*weave);
   col+=vec3(.133,.089,.046)*pow(1.-view,3.14);
  }
  if(kind==10.)col+=vec3(.336,.188,.119)*pow(max(0.,dot(n,normalize(v+vec3(.51,.47,.8)))),23.);
  if(hair&&s==5.){
   float pool=.5+.5*dot(n,normalize(vec3(-.69,.43,.21)));
   col*=mix(vec3(.74,.749,.86),vec3(1.07,1.11,1.13),pool);
   col*=vec3(.877,.885,.906)+key*.052;
   col+=.102*vec3(1.,.68,.345)*pow(1.-grazing,1.41);
  }
  col+=vec3(1.,.751,.437)*rim*sunlit*(hair?.37:.137)*(1.-.44*shade);
  // Roll off the brightest values before the carriage bloom pass so that
  // ivory coats still have visible brushwork on the sun-facing side.
  if(hair){
   vec3 high=max(col-.79,vec3(0.));
   col-=high*high/(high+.296);
  }
  col+=brass*(.7*pow(max(0.,dot(n,H)),21.)+.34*pow(view,12.))*vec3(1.,.698,.27);
  if(wet>.001){
   float shine=pow(max(0.,dot(n,normalize(v+vec3(-.37,.4,.04)))),88.);
   col+=wet*(shine*.65+vec3(.198,.236,.305)*pow(1.-view,1.44));
  }
  if(kind==7.)col=mix(col,vec3(1.,.858,.642),.57);
  gl_FragColor=vec4(mix(col,mist(),.36*smoothstep(14.,68.,d)+.48*smoothstep(70.,170.,d)),1.);
 }`});
 return clothShader;
}
