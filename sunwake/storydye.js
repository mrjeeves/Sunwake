// Pair a material and a palette with each creature. Their paint is generated
// in the rest pose, using the same grain, ink and sunlight as Pip and Pearl.
// Each rigid group is baked together so stripes, cuffs, ears and paws don't
// cost a draw call per ornament.
const animalBooks={
 // family, outer coat, inner, livery, iris
 fox:[0,0xda6236,0xffe6ba,0x125962,0x61ddca],
 rabbit:[1,0xeba887,0xffefd7,0x993644,0xaf94ec],
 otter:[2,0x996257,0xffdc9c,0x155b77,0x72c8ea],
 cat:[3,0x66628e,0xffead2,0x573675,0x85e1ac],
 panda:[4,0xb64435,0xffe2b3,0x1f535c,0xf7ac45],
 bat:[5,0x655589,0xffdeb5,0x763955,0xc89aff],
 bee:[6,0xf29d36,0xffedb2,0x533049,0x80dcd6],
 moth:[7,0xbf73ac,0xffeed2,0x34468c,0x77dcf6],
 turtle:[8,0x55b99a,0xffe8ad,0x126762,0xffba49],
 squid:[9,0xd66193,0xffcca7,0x743e71,0x8be1e7]
};
function storyDye(T,sky,palette){
 const rgb=n=>new T.Vector3(n>>16,(n>>8)&255,n&255).multiplyScalar(1/255);
 const [family,coat,bib,coat2,lens]=palette;
 const U={sunDir:sky.U.sunDir,night:sky.U.night,grain:sky.U.grain,
  species:{value:family},fur:{value:rgb(coat)},paper:{value:rgb(bib)},vest:{value:rgb(coat2)},iris:{value:rgb(lens)},
  tide:{value:0},blink:{value:0},cheer:{value:0},gaze:{value:0},mature:{value:0}};
 const paint=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:`
  attribute vec4 tint;
  varying vec4 pigment;
  varying vec3 localP,worldN,eye;
  varying vec2 st;
  void main(){
   localP=position;st=uv;
   pigment=tint;
   worldN=(vec4(normalMatrix*normal,0.)*viewMatrix).xyz;
   eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:marineInk+finishGLSL+`
   varying vec4 pigment;
   uniform float species;
   uniform vec3 fur,paper,vest,iris;
   float line(float d,float w){return mark(abs(d),w);}
   vec3 visage(vec3 c,vec3 p,float fuzz){
    vec2 q=vec2(abs(p.x),p.y),z=q-vec2(.299,.155);
    float crest=.271-length(vec2((q.x-.245)*.71,(q.y-.183)*.931));
    float jaw=.049-.327*q.x+.118*sin(q.x*5.65);
    float muzzle=1.-smoothstep(.83,1.11,length((q-vec2(.134,-.104))/vec2(.277,.203))+fuzz);
    float mask=smoothstep(-.049,.042,crest+fuzz);
    if(species==0.||species==4.){
     float edge=jaw+.16*smoothstep(.391,.734,q.x)-.103*exp(-12.*q.x);
     c=mix(c,paper,smoothstep(-.03,.061,edge-q.y+fuzz));
     float streak=length(vec2((z.x+.395*z.y)/.076,(z.y-.228)/.149));
     c=mix(c,paper,.961*(1.-smoothstep(.7,1.19,streak+fuzz)));
     if(species==4.)c=mix(c,vec3(.294,.135,.176),.89*oval(vec2(z.x-.197*z.y,z.y),vec2(.221,.249)));
    }else if(species==3.){
     float stripe=abs(abs(p.x)+.101*sin(5.*q.y)-.17);
     float blaze=.08-.41*p.y+fuzz;
     c=mix(c,vest,.73*(1.-smoothstep(.02,.051,stripe))*smoothstep(.335,.664,q.y));
     c=mix(c,paper,smoothstep(-.086,.044,blaze-q.x));
    }else if(species==8.){
     c=mix(c,paper,1.-smoothstep(-.049,.024,q.y-jaw-.041+fuzz));
     c=mix(c,vest,.5*mask);
    }else{
     float blend=species==2.?.28:species==5.?.84:species==9.?.196:.923;
     c=mix(c,paper,mask*blend);
     c=mix(c,paper,1.-smoothstep(-.06,.049,q.y-jaw+.061+fuzz));
    }
    c=mix(c,paper,muzzle);
    if(species==1.)c=mix(c,paper,.81*smoothstep(.497,.721,q.y));
    if(species==7.||species==9.||species==5.){
    c=mix(c,paper,gem((q-vec2(.0,.574))*vec2(1.,.71),.065));
    c=mix(c,mix(iris,cream,.49),gem((q-vec2(.093,.602))*vec2(1.,.727),.037));
    }
    if(species==8.||species==9.){
     for(int j=0;j<3;j++){
      float k=float(j);
      c=mix(c,cream,.78*disc(q-vec2(.206+.091*k,.565-.034*k),.037-.005*k));
     }
    }
    float arch=z.y-.249+2.94*z.x*z.x+.132*z.x-.015*cheer;
    c=mix(c,ink,.92*disc(vec2(arch,max(0.,abs(z.x)-.068)),.016));
    c=cheeks(c,(q-vec2(.435,-.033))/vec2(.153,.078),.974);
    c=portraitEye(c,vec2(sign(p.x)*z.x,z.y)/.151,max(blink,smoothstep(.69,.988,cheer)),sign(p.x),iris);
    bool mammal=species<6.;
    float mouth=mammal?q.y+.113-5.71*(q.x-.071)*(q.x-.071):q.y+.085-2.31*q.x*q.x;
    c=mix(c,ink,disc(vec2(mouth,max(0.,q.x-.134)),.014));
    float smile=oval(q-vec2(0.,-.108),vec2(.082,.013+.084*cheer));
    c=mix(c,mix(ink,vec3(1.,.427,.397),smoothstep(.104,.17,-q.y)),smile);
    if(mammal){
     vec2 nose=q-vec2(0.,-.026);
     float pad=oval(nose,vec2(clamp(.073+.46*nose.y,.032,.095),.053));
     c=mix(c,species==1.?vec3(.679,.246,.245):ink,pad);
     c=mix(c,cream,.71*oval(p.xy-vec2(-.016,.0),vec2(.022,.009)));
     float dots=disc(q-vec2(.166,-.081),.011)+disc(q-vec2(.223,-.114),.011)+disc(q-vec2(.182,-.15),.009);
     c=mix(c,ink,.487*dots);
    }
    return c;
   }
   void main(){
    vec3 p=localP,N=normalize(worldN),V=normalize(eye);
    if(dot(N,V)<0.)N=-N;
    float part=floor(pigment.w+.5);
    vec2 uv=vec2(p.x+.583*p.z,p.y-.73*p.z-.11*abs(p.x));
    float dye=wash(uv*vec2(16.1,9.3));
    float silk=floss(uv*vec2(211.,123.));
    float stroke=floss(uv*vec2(87.,28.)+dye*.55);
    float fuzz=.029*stroke+.045*dye;
    vec3 c=pigment.xyz;
    float metal=part==5.?1.:0.;
    if(part==1.){
     c=mix(fur,fur*vec3(.76,.689,.997),smoothstep(.39,.826,p.y)*.69);
     if(p.z>.175)c=visage(c,p,fuzz);
    }else if(part==2.){
     float seam=abs(p.x)-.162-.367*(p.y+.485);
     float lapel=line(seam,.057);
     float braid=line(abs(seam)-.051,.008);

     float front=smoothstep(.0,.22,p.z);
     float hem=line(st.x-.172,.012);
     float crossThread=sin(p.x*211.)*sin(p.y*163.);
     c=vest*(.891+.223*st.x+.17*dye+.043*crossThread);
     c=mix(c,paper,front*(1.-smoothstep(-.053,-.039,seam)));
     c=mix(c,vest*1.418,front*lapel*.82);
     float petals=gem(vec2(fract(st.y*19.)-.5,(st.x-.278)*5.),.263);
     metal=max(max(hem,front*braid),.62*petals);
     if(species==6.){
      float stripe=smoothstep(-.14,.24,sin(23.*st.x+.6*cos(6.283*st.y)));
      c=mix(fur,vest,.94*stripe);
      metal*=.14;
     }else if(species==8.){
      c=mix(paper,fur,.47+.18*cos(21.*p.x));
      metal*=.23;
     }else if(species==3.||species==2.){
      float lace=1.-smoothstep(.045,.064,abs(sin(39.*p.y+11.*p.x)));
      c=mix(c,iris,.39*lace);
     }
    }else if(part==3.){
     metal=line(abs(st.x-.5)-.332,.042);
     c*=1.+.151*cos(st.y*39.+st.x*5.);
    }else if(part==4.){
     vec2 q=st-vec2(.53,.5);
     float b=st.y+.163*sin(3.14*st.x);
     float vein=line(sin(19.*b+q.x*3.),.077);
     float band=1.-smoothstep(.049,.103,min(st.y,1.-st.y));
     float eyelet=length((st-vec2(.669,.511))*vec2(1.371,1.));
     c=mix(c,iris,.21+.457*st.x+.167*dye);
     c=mix(c,cream,.62*vein+.22*band);
     if(species==7.){
      c=mix(c,vest,disc(vec2(eyelet,0.),.232));
      c=mix(c,iris,disc(vec2(eyelet,0.),.173));
      c=mix(c,cream,gem(q-vec2(.139,0.),.148));
      metal=line(eyelet-.209,.017);
     }else if(species==5.)c=mix(c,vest,.59*band);
     else c+=.18*(.5+.5*sin(17.*q.x+8.*q.y+.4*tide+vec3(0.,2.,4.)));
    }else if(part==6.){
     if(species==0.)c=mix(c,paper,smoothstep(.703,.771,st.x+fuzz));
     if(species==4.||species==3.)c=mix(c,vest,.73*smoothstep(-.16,.17,sin(25.*st.x+fuzz)));
    }else if(part==7.){
     vec2 a=vec2(p.x,p.y+.351)*3.754;
     a.x+=.5*floor(a.y);
     vec2 cell=abs(fract(a)-.5);
     c*=.911+.14*sin(2.*floor(a.x)+1.81*floor(a.y));
     float d=max(cell.x,cell.y*.817+.393*cell.x);
     metal=.73*line(d-.404,.026);
     c=mix(c,mint,.539*gem(cell,.134));
    }
    N=raised(N,-eye,.00097*silk+.0026*dye+.0014*stroke+.0017*metal,1.-smoothstep(3.,12.,length(eye)));
    float up=.5+.5*N.y;
    float rim=pow(clamp(1.-dot(V,N),0.,1.),2.6);
    vec3 L=normalize(sunDir+vec3(-.195,.693,.19));
    float sun=smoothstep(-.898,.946,dot(L,N));
    float glint=pow(max(0.,dot(N,normalize(V+L))),24.);
    vec3 light=mix(vec3(.656,.526,.754),vec3(1.081,1.021,.991),.235+.352*up+.471*sun);
    vec3 gold=alloy(up,sun,rim,glint);
    c*=light*(1.+.125*dye+.059*silk+.077*stroke);
    c=mix(c,gold,metal);
    c+=rim*(vec3(.161,.225,.352)+vec3(.287,.13,.036)*sun);
    c+=vec3(.111,.081,.045)*glint;
    c*=mix(vec3(1.),vec3(.756,.803,.979),night);
    gl_FragColor=vec4(c,1.);
   }`});
 return {paint,U};
}
function paintedFriend(T,scene,sky,id,walking=false){
 const palette=animalBooks[id],[species,fur,paper,vest]=palette;
 const {paint,U}=storyDye(T,sky,palette),{profile}=sculpt(T);
 const root=new T.Group(),joints=[],feet=[];
 scene.add(root);
 const mammal=species<6,fly=species>=5&&species<=7,bee=species===6,moth=species===7,turtle=species===8,inky=species===9;
 function batch(parent=root,x=0,y=0,z=0){
  const geo=new T.BufferGeometry(),mesh=new T.Mesh(geo,paint);
  mesh.position.set(x,y,z);parent.add(mesh);
  const P=[],uv=[],index=[],tint=[];
  function grid(n,m,col,k,point,open=false){
   const first=P.length/3,size=open?m+1:m;
   for(let i=0;i<=n;i++)for(let j=0;j<size;j++){
    const t=i/n,s=j/m;
    P.push(...point(t,s*TAU,s));uv.push(t,s);
    tint.push((col>>16)/255,((col>>8)&255)/255,(col&255)/255,k);
    if(i<n&&j<m){
     const a=first+i*size+j,b=first+i*size+(j+1)%size;
     index.push(a,b,a+size,a+size,b,b+size);
    }
   }
  }
  function bead(x,y,z,w,h,r,col,k=0,rot=0,n=14){
   grid(max(6,round(n*.587)),n,col,k,(f,a)=>{
    const s=sin(f*PI),X=w*s*sin(a),Y=-h*cos(f*PI);
    return [x+X*cos(rot)-Y*sin(rot),y+X*sin(rot)+Y*cos(rot),z+r*s*cos(a)];
   });
  }
  joints.push(()=>{
   geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setAttribute('tint',new T.Float32BufferAttribute(tint,4));
   geo.setIndex(index);geo.computeVertexNormals();
  });
  return {mesh,grid,bead};
 }
 const body=batch(),face=batch(body.mesh),paws=[],tendrils=[];
 const gold=0xffbf49,straw=0xffefba,rose=0xe9857d;
 const cheeks=species===4||species===0?.814:bee?.667:.74;
 const skull=[[-.402,.005,.005],[-.338,.376,.353],[-.218,.606,.541],[-.037,cheeks,.624],
  [.237,cheeks*.963,.588],[.481,.611,.481],[.673,.438,.343],[.777,.222,.203],[.813,.003,.003]];
 face.grid(39,58,fur,1,(t,a)=>{
  const [y,w,z]=profile(skull,t),x=w*sin(a);
  const pad=exp(-34*(abs(x)-.076)**2-43*(y+.08)**2);
  return [x,y+(inky?.208:turtle?-.058:0)*t**4,z*cos(a)+.025+(mammal?.129:.049)*max(0,cos(a))*pad];
 });
 for(const d of [-1,1]){
  if(mammal){
   const roundEar=[1,2,4].includes(species),h=[.61,.937,.298,.513,.397,.657][species];
   const w=species===1?.174:species===2?.197:.233;
   const x=[.409,.27,.542,.431,.434,.396][species];
   const y=[.464,.612,.385,.482,.475,.427][species];
   const tilt=[.224,.187,.104,.18,.178,.332][species];
   face.grid(25,22,fur,0,(t,a)=>{
    const v=roundEar?sqrt(max(0,1-(t*2-1)**2)):sin(PI*pow(t,.65))**.85*(1.67-.85*t);
    return [d*(x+tilt*t)+w*sin(a)*v,y+t*h-.089,.035+.14*v*cos(a)-.135*t*t];
   });
   face.grid(18,13,species===2||species===4?vest:rose,0,(f,a)=>{
    const t=.264+.621*f,r=sin(PI*f)**.619;
    const v=roundEar?sqrt(max(0,1-(t*2-1)**2)):sin(PI*pow(t,.65))**.85*(1.67-.85*t);
    return [d*(x+tilt*t)+w*.578*sin(a)*v*r,y+t*h-.089,.018+.14*v-.135*t*t+.049*r*cos(a)];
   });
   if(species!==5)for(let i=0;i<3;i++)face.grid(10,5,paper,0,(t,a)=>{
    const r=.008-.006*t;
    return [d*(.207+t*(.636-i*.051)),-.066-i*.043+t*(.138-.096*i)-.072*t*t+r*cos(a),.647-.19*t-.011*i+r*sin(a)];
   });
  }else if(bee||moth){
   face.grid(16,7,vest,0,(t,a)=>[d*(.189+.217*t*t)+.019*cos(a),.714+t*.43,.032+.025*sin(a)]);
   face.bead(d*.406,1.144,.032,.061,.077,.062,straw,5);
   if(moth)for(let j=0;j<5;j++)face.bead(d*(.331+.028*j),1.003+.043*j,.029,.021,.085,.029,paper,0,-.973*d);
  }
 }
 // Silhouettes carry the profession before a nameplate appears.
 const hat=(rows,dye,lean,x=0,depth=.067)=>{
  face.grid((rows.length-1)*3,32,dye,0,(t,a)=>{
   const [y,w,r]=profile(rows,t);
   return [x+w*sin(a),y+lean*w*sin(a),depth+r*cos(a)];
  });
 };
 function jewel(x,y,z,r,c,n){
  for(let j=0;j<n;j++){
   const a=j*TAU/n;
   face.bead(x+.523*r*sin(a),y+.523*r*cos(a),z,.372*r,.593*r,.22*r,c,0,-a,10);
  }
  face.bead(x,y,z+.021,.376*r,.376*r,.028,gold,5);
 }
 function ring(x,y,z,r,w,rot=0){
  face.grid(29,7,gold,5,(t,a)=>{
   const b=TAU*t,s=(r+w*cos(a))*sin(b);
   return [x+s*cos(rot),y+(r+w*cos(a))*cos(b),z-s*sin(rot)+w*sin(a)];
  });
 }
 if(id==='fox'){
  hat([[.657,.288,.297],[.701,.376,.437],[.727,.324,.354],[.797,.299,.269],[.851,.324,.276],[.903,.216,.229],[.914,.013,.012]],vest,-.167,.042);
  face.bead(.052,.793,.419,.061,.057,.029,gold,5);
  face.bead(.096,.802,.417,.066,.016,.014,paper,0,.487);
  face.bead(.001,.827,.417,.066,.016,.014,paper,0,-.482);
  face.bead(.391,.936,.156,.071,.203,.054,straw,0,-.417);
 }else if(id==='rabbit'){
  for(const d of [-1,1])face.bead(-.362+d*.095,.727,.254,.127,.091,.059,0xac284a,0,d*.398);
  jewel(-.362,.727,.31,.082,paper,6);
 }else if(id==='otter'){
  hat([[.668,.34,.268],[.71,.437,.412],[.761,.457,.377],[.868,.297,.254],[.873,.013,.017]],0x972940,.091,-.082);
  face.bead(-.126,.912,.066,.067,.073,.067,gold,5);
  for(const d of [-1,1]){
   ring(d*.297,.149,.654,.184,.012,d*.271);
   face.bead(.552*d,.171,.446,.14,.009,.101,gold,5);
  }
  face.bead(0,.16,.71,.122,.013,.013,gold,5);
 }else if(id==='cat'){
  hat([[.711,.014,.018],[.741,.498,.51],[.779,.526,.493],[.803,.321,.344],[.834,.303,.299],[.974,.203,.203],[1.19,.013,.016]],0x252045,-.163,.106);
  ring(.155,.864,.364,.081,.014);
  face.bead(.202,.886,.389,.063,.063,.024,0x252045);
  face.bead(.183,.903,.414,.022,.022,.018,gold,5);
  for(let j=0;j<3;j++)face.bead(.521,.784-.068*j,.261,.014,.041,.012,gold,5);
  face.bead(.521,.551,.264,.048,.076,.043,0x65f2ef);
 }else if(id==='panda'){
  for(const d of [-1,1])face.bead(-.304+d*.104,.881,.083,.081,.197,.043,0x77ae68,0,-d*.842);
  jewel(-.361,.749,.274,.166,straw,7);
 }else if(id==='bat'){
  for(const d of [-1,1])ring(d*.647,.55,.072,.083,.013);
  ring(-.305,.151,.653,.199,.015,-.214);
  for(let j=0;j<8;j++)face.bead(-.493-.011*sin(j),.075-j*.047,.61,.014,.029,.015,gold,5);
 }else if(bee){
  jewel(.453,.66,.237,.185,straw,7);
 }else if(turtle){
  hat([[.604,.46,.437],[.643,.797,.652],[.686,.797,.651],[.691,.386,.352],[.734,.374,.333],[.899,.313,.251],[.922,.028,.033]],0xdb9851,.085);
  hat([[.711,.387,.36],[.754,.391,.352],[.791,.374,.338]],0x94312a,.085);
  face.bead(.369,.899,.219,.067,.207,.054,vest,0,-.661);
  jewel(.376,.798,.28,.11,paper,5);
 }
 if(inky){
  face.bead(0,.943,.02,.336,.086,.309,vest,0,0,26);
  for(let j=0;j<7;j++){
   const a=j*TAU/7;
   face.bead(.256*sin(a),1.061,.253*cos(a),.078,.156,.092,gold,5,-.42*sin(a));
   face.bead(.301*sin(a),1.179,.279*cos(a),.038,.042,.038,straw);
  }
 }
 if(!inky){
  const chest=[[-.902,.071,.115],[-.846,.33,.29],[-.674,.49,.413],[-.459,.52,.451],[-.243,.457,.419],[-.18,.173,.21]];
  body.grid(21,48,vest,2,(t,a)=>{
   const [y,w,r]=profile(chest,t);
   return [w*sin(a),y,r*cos(a)-.033];
  });
  for(let j=0;j<2;j++)body.bead(0,-.656-.114*j,.388-.062*j,.027,.029,.023,gold,5);
  if(turtle)body.bead(0,-.34,-.29,.779,.611,.481,vest,7,0,36);
 }
 // Recessed collar, scalloped edge and enamel insignia.
 body.grid(9,48,vest,3,(t,a)=>{
  const r=.412+.159*t+.059*sin(PI*t);
  return [r*sin(a),-.211-.186*t-.069*cos(a)+.028*cos(a*10.)*t,r*.906*cos(a)+.026];
 });
 body.bead(0,-.481,.561,.122,.122,.032,gold,5,0,24);
 body.bead(0,-.481,.583,.096,.096,.034,vest,0,0,22);
 for(let k=0;k<(moth||bee?5:4);k++){
  const a=k*TAU/(moth||bee?5:4);
  body.bead(.039*sin(a),-.481+.039*cos(a),.617,.021,.041,.011,straw,0,-a,9);
 }
 body.bead(0,-.481,.626,.026,.026,.013,gold,5);
 if(bee||moth||species===1)for(const d of [-1,1])body.bead(.15*d,-.485,.514,.128,.075,.046,rose,3,.36*d);
 if(mammal&&species!==5){
  const tail=batch(body.mesh,.239,-.559,-.267);tendrils.push(tail.mesh);
  const path=[[0,.036,.073],[.18,-.132,.174],[.463,-.159,.191],[.736,.033,.186],[.833,.347,.141],[.691,.541,.003]];
  if(species===1)tail.bead(.186,.003,-.076,.23,.241,.207,paper,0,0,19);
  else tail.grid(25,19,fur,6,(t,a)=>{
   const [x,y,r]=profile(path,t),w=r*(species===3?.662:species===4?1.31:1);
   const turn=PI*.93*t-.619;
   return [x-w*sin(a)*sin(turn),y+w*sin(a)*cos(turn),-.176*t+w*cos(a)];
  });
 }
 if(inky)for(let i=-2;i<=2;i++){
  const arm=batch(body.mesh,.226*i,-.232,-.03);tendrils.push(arm.mesh);
  arm.grid(22,14,fur,0,(t,a)=>{
   const angle=t*1.52-.152,r=.134*sqrt(1-t*t);
   return [(i<0?-1:1)*(.252*t*t+r*cos(angle)*sin(a)),-.612*sin(t*1.927)+r*sin(angle)*sin(a),.384*t*t+r*cos(a)];
  });
  for(let j=0;j<3;j++)arm.bead((i<0?-1:1)*(.097+j*.031),-.531-j*.04,.224+.049*j,.032,.027,.031,paper);
 }
 for(const d of [-1,1]){
  if(inky)break;
  if(!fly){
   const foot=walking?batch(body.mesh):body;
   if(walking)feet.push(foot.mesh);
   foot.bead(d*.244,-.856,.087,.169,.12,.217,turtle?fur:0x553342,0,0,19);
  }
  const wing=batch(body.mesh,d*.428,-.347,fly?-.327:.072);paws.push(wing.mesh);
  if(fly){
   for(let i=0;i<(species===5?1:2);i++){
    const length=species===5?1.246:moth?1.077:.881;
    const tint=bee?0x9de4ed:moth?(i?0x89abeb:0xfa91af):0x826abc;
    wing.grid(30,15,tint,4,(t,a,f)=>{
     const r=sin(PI*pow(t,1.16))**.618;
     let y=(i?-.225:.45)*t+(f-.5)*r*(bee?.571:.899);
     if(species===5)y=mix(-.319+.542*t*t+.223*abs(sin(3*PI*t)),.618*sin(t*1.73),f);
     return [d*t*length*(i?.824:1),y,.109*r*sin(PI*f)-.016*i+.043*sin(12.1*t)];
    },false);
   }
  }else if(turtle){
   wing.grid(23,18,fur,7,(t,a)=>{
    const r=.207*pow(sin(PI*t),.536);
    return [d*(.711*t+.441*r*sin(a)),-.39*t+r*sin(a),.119*t+r*.556*cos(a)];
   });
   for(let j=0;j<4;j++)wing.bead(d*(.212+.102*j),-.082-j*.049,.152,.048,.032,.023,paper);
  }else{
   const reach=.261;
   wing.grid(19,16,fur,0,(t,a)=>{
    const r=sin(t*PI)**.56*.152,k=.86;
    return [d*(reach*t+r*sin(a)*k),-.449*t+r*sin(a)*(1.-k),.188*t+r*cos(a)];
   });
   wing.bead(d*reach*.82,-.373,.167,.139,.127,.132,paper);
   for(let i=0;i<3;i++)wing.bead(d*(reach*.866+.076*(i-1)),-.447,.216,.044,.063,.061,paper);
  }
 }
 for(const bake of joints)bake();
 function animate(t,joy,roll,walk){
  if(quiet)t=1.6;
  for(let j=0;j<feet.length;j++){
   const phase=(walk?.stride||0)+j*PI,pace=quiet?0:walk?.pace||0;
   feet[j].position.set(0,.111*pace*max(0,sin(phase)),.16*pace*cos(phase));
  }
  const u=t+species*.853;
  U.gaze.value=.76*sin(1.373*u);
  U.blink.value=ramp(.127,.012,abs(u%4.46-2.151));
  U.cheer.value=joy;U.tide.value=t;
  face.mesh.rotation.set(.063*sin(2.5*u)+.076*joy,.168*sin(1.337*u),.084*cos(u*2.016)-.174*roll);
  for(let i=0;i<paws.length;i++){
   const wing=paws[i],d=i?1:-1;
   if(fly){
    const beat=u*(bee?23:moth?6.2:5.11);
    wing.rotation.z=d*(.136+.294*sin(beat));
    wing.rotation.y=d*(.061+.599*cos(beat));
   }else wing.rotation.z=d*(.091+.137*sin(u*3.4+i)+joy*(i?1.8:.23));
  }
  for(let i=0;i<tendrils.length;i++)tendrils[i].rotation.z=.166*sin(u*2.713+i*.722);
 }
 return {root,animate};
}
