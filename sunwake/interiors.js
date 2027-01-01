// A shop's local +Z points to the entrance. The stock, keeper and aisle
// share this survey even in angled houses and the narrow rear of Suncrown.
function shopInterior(shop,id,lot,slot,family,preview=false){
 const {area,heading,A,B,p,deck}=shop;
 const town=area>=0,country=area===-2,narrow=B<4;
 const seed=addressSeed(id,town?832746+id*425+area*4359:country?830:512,slot);
 const r=random(seed^0x31d8439a);
 // Face the existing working wall, leaving the bay window behind the till.
 const side=town?-lot.d*shopLayout(slot+area+id,seed,!slot).working:r()<.5?1:-1;
 const hand=r()<.5?1:-1;
 const ground=deck+(town?.216:country?.13:.151);
 const h=town?1.63:1.28,ceiling=town?8.69:country?5.79:6.55;
 const half=min(3.36,A-(town?2.21:1.61))*(.81+.17*r());
 const shift=hand*(.07+r()*.32);
 const x=narrow?B-.93:town?max(1.98,B-3.91):country?2.53:2.01;
 const width=narrow?.86:town?1.22:1.09;
 const aisle=narrow?1.08:town?(x+width/2+B-1.06)*.5:country?4.34:(x+width/2+B-1.03)*.5;
 const cs=cos(heading),sn=sin(heading);
 const stop=(u,z,look,work)=>({
  x:p.x+cs*side*u-sn*z,s:p.s-sn*side*u-cs*z,y:ground+.008,yaw:look*side-heading,work
 });
 // Short trips between till, packing end and display. The end points
 // stay inside the ledges and leave the whole length of the counter clear.
 const across=narrow?1:-1;
 const stops=[
  stop(aisle,shift+half*(.63+.12*r())*hand,across*PI*.43,true),
  stop(aisle+(r()-.5)*.21,shift,side*.13,false),
  stop(aisle,shift-half*(.68+.11*r())*hand,across*PI*.5,true)
 ];
 // Scale the tea service from Vellum’s feet to the tabletop.
 const desk=shop.id===vellumPost?{aisle:x+1.29,scale:(h+.014)/(1.47-1.024)}:null;
 if(desk)stops[1]=stop(desk.aisle,shift,-PI/2,false);
 // Only the solid cabinet stops a wing. Trays, handles and flowers
 // need no collision tests. Survey it once, independently of draw range.
 if(!preview)flightShell(id,'counter:'+shop.id,p.x,p.s,ground,heading)?.block(side*x,shift,width,2*half,0,h);
 return {seed,side,hand,ground,h,ceiling,half,shift,x,width,narrow,town,country,stops,id,family,desk};
}

// A small collection of joinery and stock. Use the hand-painted plates
// for detail inside a silhouette (the spines, address tabs and marquetry).
// Shelves, turned pottery, food, book covers and lamp shades have depth.
function cabinetDoor(batch,a,b,c,d,style){
 const u=(style&1)*.5+.005,v=(style>>1)*.5+.005;
 batch.inlay(a,b,c,d,26,u,v,u+.49,v+.49);
}
function shopPieces(b,seed,accent){
 const r=random(seed),brass='#e5a449',cream='#ffeac4',ink='#442338',wood='#713633',jade='#116263';
 const dyes=[accent,jade,'#a73f3b','#36547b','#d38342',cream];
 const dye=()=>dyes[floor(r()*dyes.length)];
 function box(x,y,z,w,h,l,col,mat=col===brass?89:col===ink||col===wood?19:90){
  b.masonry(mat);b.box(x,y,z,w,h,l,col,'both');b.masonry(0);
 }
 const disk=(x,y,z,a,c,h,col,n=10)=>(col===brass?b.brass:col===ink||col===wood?b.post:b.satin)(x,y,z,a,c,h,col,n);
 function front(x,y,z,w,h,plate,u=0,v=0,U=1,V=1){
  const p=(i,j)=>[x,y+h*j,z+w*i*Math.sign(x)];
  b.inlay(p(-.5,1),p(.5,1),p(.5,0),p(-.5,0),plate,u,v,U,V);
 }
 function cloth(x,y,z,w,l,plate,tint='#fff8e8'){
  const p=(i,j)=>[x+w*i,y,z+l*j];
  b.inlay(p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5),plate,0,0,1,1,tint);
 }
 let piece=0;
 function bureau(x,y,z,w,h,l,stock){
  // Keep the work surface, back and toe kick inside the surveyed footprint.
  // A separate sequence keeps the stock and keeper's route deterministic.
  const sign=Math.sign(x),F=x-sign*w*.5;
  const style=(seed+piece++*3)&3;
  const stain=['#185458','#7a3921','#783235','#293e58'][style];
  const H=h-.34,L=l-.14;
  box(x+sign*.082,y+.094,z,w-.22,h-.26,l-.09,wood);
  box(x,y,z,w-.044,.136,l,ink);
  box(x,y+.122,z,w-.01,.061,l-.026,stain,19);
  box(x,y+h-.168,z,w+.022,.061,l+.034,stain,19);
  box(x,y+h-.119,z,w+.039,.031,l+.056,brass);
  box(x,y+h-.088,z,w+.09,.088,l+.1,'#b97247',19);
  const bays=max(1,round(L/(1.83*H)));
  const span=L/bays,base=y+.18;
  const dresser=stock===1&&(style===1||style===2);
  for(let i=0;i<=bays;i++){
   const Z=z-L*.5+span*i;
   box(F+sign*.073,base,Z,.177,H,.121,stain,19);
   box(F+sign*.069,base+H-.096,Z,.201,.073,.136,brass);
  }
  for(let i=0;i<bays;i++){
   const Z=z-L*.5+span*(i+.5),width=span-.115;
   const middle=bays%2&&i===(bays>>1);
   if(stock!==1&&(middle||bays%2===0&&i===(bays>>1)-1)){
    // Recess a single shelf of mail or bindings between solid doors.
    const books=stock===3;
    front(F+sign*.181,base,Z,width,H,stock,0,0,books?1:.665,books?.485:.333);
    box(F+sign*.08,base,Z,.23,.064,width,wood);
    box(F-sign*.023,base+.06,Z,.035,.026,width,brass);
    continue;
   }
   if(middle&&bays>=3){
    front(F+sign*.064,base,Z,width,H,0);
    continue;
   }
   const height=dresser?H*.7:H;
   if(dresser){
    box(F+sign*.094,base+height,Z,.21,H-height,width,wood);
    front(F-sign*.016,base+height+.018,Z,width-.042,H-height-.036,9,.1,.012,.9,.151);
    box(F-sign*.042,base+height+(H-height)*.44,Z,.081,.05,min(.32,width*.41),brass);
   }
   const n=width<1.13?1:2;
   for(let j=0;j<n;j++){
    const len=width/n,mid=Z+len*(j-(n-1)*.5);
    box(F+sign*.112,base,mid,.147,height,len-.013,ink);
    const pt=(u,v)=>[F+sign*.029,base+v,mid+sign*u*(len-.032)];
    cabinetDoor(b,pt(-.5,height-.013),pt(.5,height-.013),pt(.5,.012),pt(-.5,.012),style);
    const pull=mid+(j?-1:1)*(len*.5-.123);
    box(F+sign*.022,base+height*.52,pull,.035,.159,.074,'#9d632f',89);
    b.brass(F-sign*.012,base+height*.564,pull,.056,.048,.067,brass,7);
   }
  }
 }
 function books(x,y,z,w,l,n){
  for(let i=0;i<n;i++){
   const X=x+.055*sin(i*4),Z=z+.066*cos(i*2),Y=y+i*.158;
   const color=dye();
   box(X,Y+.019,Z,w-.047,.121,l-.046,cream);
   for(const a of [0,.14])box(X,Y+a,Z,w,.018,l,color);
   box(X-Math.sign(x)*(w*.5-.015),Y+.019,Z,.042,.121,l,color);
  }
 }
 function letter(x,y,z,k){
  box(x,y,z,.74*k,.049*k,.5*k,cream);
  const P=(u,v,h)=>[x+u*k,y+h*k,z+v*k];
  b.masonry(90);
  b.tri(P(-.37,-.25,.051),P(.37,-.25,.051),P(0,.098,.051),'#d99457');
  b.tri(P(-.36,-.25,.053),P(.36,-.25,.053),P(0,.065,.053),'#ffefc6');
  b.masonry(0);
  disk(x,y+.054*k,z+.029*k,.076*k,.064*k,.023*k,'#b82735');
 }
 function parcel(x,y,z,k){
  const h=k*(.43+.19*r());
  box(x,y,z,.83*k,h,.68*k,r()<.6?'#c88551':jade,19);
  box(x,y+.002,z,.846*k,h+.01,.068*k,cream);
  box(x,y+.003,z,.074*k,h+.024,.695*k,accent);
  disk(x,y+h+.028,z,.101*k,.074*k,.065*k,brass,8);
 }
 function pot(x,y,z,k,c=dye()){
  b.ceramic(x,y,z,.196*k,.283*k,.36*k,c,10,0,.68);
  b.ceramic(x,y+.36*k,z,.283*k,.16*k,.17*k,c,10,.68,1);
  disk(x,y+.53*k,z,.172*k,.181*k,.061*k,brass);
  b.ceramic(x,y+.591*k,z,.174*k,.049*k,.081*k,c);
  disk(x,y+.073*k,z,.225*k,.237*k,.041*k,brass);
 }
 function flowers(x,y,z,k){
  b.ceramic(x,y,z,.155*k,.245*k,.292*k,jade,10,0,.5);
  b.ceramic(x,y+.292*k,z,.245*k,.12*k,.29*k,accent,10,.5,1);
  disk(x,y+.582*k,z,.14*k,.164*k,.074*k,brass);
  const at=(u,v,w)=>[x+k*u,y+k*v,z+k*w];
  // Use the produce's fine speckle and dew on the cut stems and petals.
  b.masonry(99);
  for(let i=0;i<7;i++){
   const a=i*2.4,X=.33*cos(a),Z=.36*sin(a),h=.94+.42*r();
   const p=at(X,h,Z);
   timber(b,at(0,.64,0),p,k*.026,'#487751');
   const root=at(0,.65,0),mid=at(Z*.79,.778,-X*.7),tip=at(Z*1.49,.901+.085*sin(5*a),-X*1.32);
   for(const d of [-1,1]){
    const edge=at(Z*.76+X*.29*d,.749,-X*.69+Z*.29*d);
    b.quad(root,mid,tip,edge,d<0?'#74a849':'#458055');
   }
   const col=[cream,'#ff9688','#ffc151'][i%3];
   for(let j=0;j<6;j++){
    const t=j*TAU/6+a;
    const petal=(u,r,v)=>at(X+r*cos(t+u),h+v-r*.58*cos(t+u),Z+r*sin(t+u));
    const left=petal(-.59,.107,.032),right=petal(.59,.107,.032);
    b.tri(p,left,right,col,.81);
    b.quad(left,petal(-.26,.166,.075),petal(.26,.166,.075),right,col);
   }
   disk(...p,.055*k,.043*k,.074*k,brass,5);
  }
  b.masonry(0);
 }
 function buns(x,y,z,k){
  box(x,y,z,.93*k,.073,.89*k,wood,19);
  for(const d of [-1,1])box(x+d*.443*k,y+.063,z,.054*k,.106,.87*k,brass);
  for(let j=0;j<4;j++){
   const X=x+(j%2-.5)*.414*k,Z=z+((j>>1)-.5)*.405*k;
   b.masonry(91);
   b.drum(X,y+.074,Z,.174*k,.2*k,.12*k,'#bd5b28',10);
   b.drum(X,y+.074+.12*k,Z,.2*k,.162*k,.083*k,'#d67b33',10);
   b.drum(X,y+.074+.203*k,Z,.162*k,.088*k,.043*k,'#ffc363',10);
   b.masonry(0);
   for(const d of [-1,1])box(X+.049*k*d,y+.074+.244*k,Z,.02*k,.013*k,.112*k,cream);
  }
 }
 function cup(x,y,z,k){
  b.ceramic(x,y,z,.19*k,.238*k,.051*k,cream);
  b.ceramic(x,y+.05*k,z,.089*k,.146*k,.182*k,cream);
  disk(x,y+.232*k,z,.149*k,.15*k,.016*k,brass);
  disk(x,y+.248*k,z,.129*k,.132*k,.004*k,wood);
  disk(x+.155*k,y+.096*k,z,.04*k,.063*k,.099*k,cream,6);
 }
 function lamp(x,y,z,top,id){
  disk(x,y+.12,z,.026,.026,top-y-.12,ink,6);
  b.hood(x,y+.22,z,.39,.135,.224,accent,10);
  disk(x,y+.192,z,.392,.398,.035,brass);
  b.glass(x,y-.255,z,.248,.305,.447,'#ffe39a',10);
  b.brass(x,y-.31,z,.282,.272,.058,ink);
  disk(x,y-.423,z,.024,.109,.116,brass);
  b.ember(x,y-.061,z,4.58,1.04,id);
 }
 return {r,dye,brass,cream,ink,wood,jade,box,disk,front,cloth,bureau,books,letter,parcel,pot,flowers,buns,cup,lamp};
}

// Lay a counter in three bays. Mirror the packing end, vary the heights
// and reserve the space across from the till for a customer or a letter.
// The cup and the keeper share a local frame, including the lift to his lips.
function teaService(b){
 const cream='#ffecd0',gold='#efac4c';
 const face=(x,y,z)=>[-1.54+.9659*x+.2588*z,y,.363+.9659*z-.2588*x];
 // Turn the foot, bowl, rolled lip and tea as one continuous profile.
 const goldBand='#ffc24c',blue='#28508e',white='#ffefd0';
 const profile=[
  [0,1.517,cream],[.051,1.517,cream],[.054,1.51,gold],[.063,1.512,gold],
  [.065,1.518,white],[.123,1.526,white],[.157,1.54,blue],[.161,1.548,goldBand],
  [.157,1.552,goldBand],[.151,1.55,blue],[.138,1.546,blue],[.136,1.545,gold],
  [.086,1.533,white],[.051,1.532,white],[.049,1.539,white],[.047,1.54,gold],
  [.04,1.545,white],[.052,1.554,white],[.063,1.575,white],[.069,1.602,white],
  [.07,1.609,goldBand],[.071,1.638,blue],[.072,1.641,goldBand],[.074,1.65,white],
  [.075,1.654,goldBand],[.072,1.655,goldBand],[.068,1.645,white],
  [.067,1.644,'#94321e'],[0,1.644,'#94321e']
 ];
 b.masonry(48);
 const ring=(i,j)=>face(.194+profile[j][0]*sin(i*TAU/44),profile[j][1],.382+profile[j][0]*cos(i*TAU/44));
 for(let j=1;j<profile.length;j++)for(let i=0;i<44;i++)
  b.quad(ring(i,j-1),ring(i+1,j-1),ring(i+1,j),ring(i,j),profile[j][2]);
 const handle=(i,j)=>{
  const a=i*PI/19-.12,r=.031+.006*cos(j*TAU/9);
  return face(.25+r*1.29*sin(a),1.6+r*cos(a),.382+.006*sin(j*TAU/9));
 };
 for(let i=0;i<21;i++)for(let j=0;j<9;j++)
  b.quad(handle(i,j),handle(i+1,j),handle(i+1,j+1),handle(i,j+1),j===0?goldBand:cream);
 b.masonry(0);
}
function furnishShop(T,sky,shop){
 const {room,trade,A,B}=shop;
 const {seed,side,hand,shift,half,width,h,town,country,narrow,ceiling,id,family}=room;
 const b=facets(T,true),accent=['#983247','#147471','#ad4831','#36477d'][trade];
 const {r,dye,brass,cream,ink,wood,jade,box,disk,front,cloth,bureau,books,letter,parcel,pot,flowers,buns,cup,lamp}=shopPieces(b,seed^0x2f3a,accent);
 const X=side*room.x,L=2*half;
 const plate=family?1:[2,1,1,3][trade];
 const k=min(width/1.05,half/1.97,1.1);
 const near=shift+half*hand*.685,far=shift-half*hand*.685;
 const work=h+.014;
 bureau(X,0,shift,width,h,L,plate);
 cloth(X,h+.011,shift,width*.76,L*.92,trade===3?4:6);
 function inkstand(x,y,z){
  disk(x,y,z,.14,.16,.17,ink,8);
  disk(x,y+.17,z,.16,.089,.08,brass,8);
  const q=(u,v,w)=>[x+side*u,y+v,z+w];
  timber(b,q(0,.19,0),q(.19,1.03,.29),.023,brass);
  const p=q(.049,.427,.077),t=q(.19,1.03,.29);
  b.quad(p,q(.073,.684,.028),t,q(.127,.751,.192),cream);
  b.quad(p,q(.127,.751,.192),t,q(.158,.763,.34),'#e0a05d');
 }
 function reading(x,y,z,s){
  box(x,y,z,.72*s,.066,.975*s,accent);
  for(const d of [-1,1]){
   const q=(i,j,lift=0)=>[x+s*i,y+.07+.095*abs(j)+lift,z+d*s*j];
   b.quad(q(-.33,0),q(.33,0),q(.33,.46),q(-.33,.46),cream);
   for(let j=1;j<=5;j++){
    const f=j*.067;
    b.quad(q(-.218,f,.004),q(.202,f,.004),q(.202,f+.018,.004),q(-.218,f+.018,.004),'#8b5d44');
   }
  }
 }
 function tier(x,y,z,s){
  disk(x,y,z,.265*s,.089*s,.15*s,accent);
  disk(x,y+.15*s,z,.069*s,.16*s,.31*s,brass);
  b.ceramic(x,y+.46*s,z,.39*s,.48*s,.096*s,cream,16);
  disk(x,y+.556*s,z,.48*s,.475*s,.031*s,brass,16);
  b.masonry(91);b.drum(x,y+.587*s,z,.325*s,.293*s,.28*s,'#ce6241',16);b.masonry(0);
  disk(x,y+.717*s,z,.319*s,.318*s,.025*s,cream,16);
  disk(x,y+.867*s,z,.311*s,.269*s,.083*s,cream,16);
  for(let j=0;j<5;j++){
   const a=j*TAU/5;
   disk(x+s*.204*cos(a),y+.95*s,z+s*.204*sin(a),.067*s,.028*s,.105*s,'#c52933',7);
  }
 }
 function packed(x,y,z,s){
  parcel(x,y,z,s);letter(x,y,z+.63*s,.8*s);
 }
 // The country signs describe finer trades than the four errand types.
 if(family==='wool'){
  for(let j=0;j<4;j++){
   box(X,work+j*.147,near,.78*k,.143,.85*k,dye());
   cloth(X,work+j*.147+.145,near,.77*k,.84*k,j%2?4:6);
  }
  for(let j=-1;j<=1;j++){
   const z=shift+j*.37;
   disk(X,work,z,.181,.181,.42,dye());
   for(const y of [work,work+.42])disk(X,y,z,.193,.193,.04,brass);
  }
  parcel(X,work,far,k);
 }else if(family==='candles'){
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const x=X+.26*j,z=shift+.27*i,t=.36+r()*.49;
   disk(x,work,z,.117,.107,t,i?cream:brass);
   disk(x,work+t,z,.016,.012,.05,ink,5);
  }
  pot(X,work,near,k);parcel(X,work,far,k);
 }else if(family==='fish'||family==='farm'||family==='spice'){
  for(const z of [near,shift,far]){
   box(X,work,z,.94,.1,1.08,wood,19);
   for(const d of [-1,1])box(X+d*.44,work+.09,z,.072,.18,1.05,brass);
   const paint=family==='farm'?['#d7462e','#fc9c24','#8fa233'][[near,shift,far].indexOf(z)]:dye();
   for(let i=-1;i<=1;i++){
    const Z=z+.32*i;
    if(family==='fish'){
     b.stone(X,work+.106,Z,.145,.171,'#66adc0',8);
     b.drum(X,work+.154,Z,.088,.023,.073,'#b8ede2',8,.293);
     b.tri([X-.07,work+.212,Z],[X-.32,work+.254,Z-.11],[X-.32,work+.254,Z+.11],jade);
    }else if(family==='farm'){
     for(let j=-1;j<=1;j++)disk(X+.241*j,work+.101,Z,.12,.083,.21,paint,7);
    }else pot(X,work+.106,Z,.59,paint);
   }
  }
 }else if(trade===0){
  goods(b,b,X,work,far,k,0,-side);
  parcel(X,work,near,k);
  const writing=shop.id===vellumPost;
  letter(X,work,shift-(writing?.23:0),k);inkstand(X,work,shift+(writing?-1.13:.49)*k);
 }else if(trade===1){
  goods(b,b,X,work,shift,k,1,-side);
  if(family==='stars')reading(X,work,far,k);
  else if(seed%3===1)tier(X,work,far,.84*k);
  else flowers(X,work,far,.79*k);
  for(const d of [-1,1])cup(X-.098*side,work,near+d*.255*k,k);
 }else if(trade===2){
  buns(X,work,near,k);tier(X,work,shift,k);
  if(r()<.51)buns(X,work,far,k);
  else for(const d of [-1,1])pot(X,work,far+d*.26*k,.83*k,d>0?cream:accent);
 }else{
  books(X,work,far,.77*k,.981*k,3+floor(4*r()));
  reading(X,work,shift,k);
  if(r()<.59)books(X,work,near,.767*k,.91*k,3);
  else flowers(X,work,near,.72*k);
 }

 // Suspended rail, pendant lamps and the shop clock over the bay.
 const bar=h+(town?3.67:3.12);
 box(X,bar,shift,.17,.17,L+.19,ink,19);
 for(const d of [-1,1]){
  const z=shift+d*.76*half;
  disk(X,bar+.17,z,.038,.038,ceiling-bar-.17,brass,6);
  lamp(X,bar-.92-.28*r(),z,bar,id);
 }
 // At a glance from the doorway, a row of drying letters, a tea
 // shop's hanging cups or the café's little constellation mobile.
 if(trade===0&&!family){
  for(let j=-1;j<=1;j++){
   const z=shift+.52*j,y=bar-.38-.13*r();
   disk(X,y,z,.024,.024,bar-y,brass,5);
   box(X,y-.259,z,.037,.301,.42,cream);
   const p=(u,h)=>[X-side*.024,y+h,z+u];
   b.tri(p(-.205,.04),p(.205,.04),p(0,-.139),'#c37332');
   b.tri(p(-.158,.042),p(.158,.042),p(0,-.099),'#fff5cf');
   box(X,y,z,.078,.109,.046,accent);
  }
 }else if(trade===1&&family!=='spice'){
  for(let j=-2;j<=2;j++){
   const z=shift+.394*j,y=bar-.44-.082*cos(j*TAU/5);
   disk(X,y,z,.018,.018,bar-y,brass,5);
   if(family==='stars'){
    b.stone(X,y-.195,z,.148,.279,j%2?brass:cream,10);
   }else{
    disk(X,y-.166,z,.152,.084,.205,j%2?jade:cream);
    disk(X,y-.184,z,.16,.153,.029,brass);
    disk(X-side*.131,y-.115,z,.046,.059,.081,brass,6);
   }
  }
 }
 const face=side*(B-(town?.34:.59)),cy=town?6.27:ceiling-1.68;
 box(face+side*.12,cy+.66,0,.38,ceiling-cy-.66,.61,wood,19);
 box(face,cy,0,.244,1.54,1.45,wood,19);
 front(face-side*.13,cy+.067,0,1.32,1.37,5);
 for(const y of [cy-.083,cy+1.54]){
  box(face,y,0,.36,.085,1.68,brass);
  box(face,y+.085,0,.37,.077,1.77,ink,19);
 }
 if(town){
  // A bench below the window and a fitted workshop already span the
  // long walls. Use the short returns for the reserve stock.
  for(const d of [-1,1]){
   const x=side*(B-3.04),z=d*(A-.829);
   bureau(x,0,z,1.21,1.36,1.02,plate);
   if(d===hand)flowers(x,1.36,z,1.17);
   else if(trade===3)books(x,1.36,z,.84,.809,5);
   else if(trade===0)parcel(x,1.36,z,1.04);
   else pot(x,1.36,z,1.32);
  }
 }else{
  // Keep a lane down the middle in both directions. Fit a reading
  // bench or a parcel cabinet under the windows opposite the till.
  const x=-side*(B-(country?2.55:1.06)),z=hand*min(1.75,A*.35);
  if(family&&family!=='stars'){
   bureau(x,0,0,1.04,1.18,2*abs(z)+1.62,1);
   for(const a of [-z,z])packed(x,1.18,a,.87);
   for(let i=-1;i<=1;i++)pot(x,1.18,i*.57,.91,i?jade:cream);
  }else if(trade===0||trade===2){
   bureau(x,0,0,1.04,1.097,2*abs(z)+1.32,plate);
   for(const a of [-z,z])trade===2?buns(x,1.097,a,.91):packed(x,1.097,a,.94);
   flowers(x,1.097,0,1.34);
  }else{
   const w=narrow?.884:1.15;
   box(x,0,z,w,.55,2.47,wood,19);
   box(x,.55,z,w+.04,.246,2.52,accent);
   cloth(x,.801,z,w,2.49,4);
   box(x-side*w*.43,.75,z,.165,.956,2.53,wood,19);
   front(x-side*(w*.43-.09),.81,z,2.46,.876,4);
   for(const d of [-1,1])box(x,.76,z+d*1.22,w,.396,.161,ink,19);
   disk(x,0,-z,.533,.184,.915,wood);
   disk(x,.915,-z,.779,.78,.137,brass,14);
   disk(x,1.052,-z,.805,.805,.069,wood,14);
   if(trade===1)goods(b,b,x,1.122,-z,.836,1,side);
   else books(x,1.122,-z,.774,.921,4);
  }
 }
 // A wall of pigeonholes behind the writing desk. Keep the clock above it.
 if(shop.id===vellumPost){
  const x=side*(B-.54);
  box(x,0,0,.16,4.72,2*A-.32,ink,19);
  for(let j=-5;j<=5;j++){
   box(x-side*.14,0,j*.92,.33,4.65,.066,wood);
   if(j===5)break;
   for(let row=0;row<6;row++){
    const y=row*.75,z=(j+.5)*.92;
    box(x-side*.14,y,z,.39,.065,.94,wood);
    box(x-side*.344,y+.044,z,.034,.076,.86,brass);
    if(r()<.18)continue;
    const count=1+floor(r()*4);
    for(let n=0;n<count;n++)box(x-side*.224,y+.1+n*.083,z+.085*(r()-.5),.298,.074,.55+.19*r(),n%3===2?jade:cream);
    box(x-side*.39,y+.098,z,.025,.083*count,.088,accent);
   }
  }
 }
 const mesh=b.mesh(sky.rock);
 mesh.name='Shop · '+shop.name;
 mesh.position.set(shop.p.x,room.ground,-shop.p.s);
 mesh.rotation.y=-shop.heading;
 if(shop.id===vellumPost){
  const tray=facets(T);teaService(tray);
  const desk=new T.Group(),service=tray.mesh(sky.enamel);
  desk.name='Vellum’s desk';service.name='Bergamot service';
  desk.add(service);desk.userData.service=service;
  desk.scale.setScalar(room.desk.scale);
  desk.rotation.y=-side*PI/2-PI/12;
  const pivot=new T.Vector3(-1.54,1.024,.363).multiplyScalar(desk.scale.x).applyQuaternion(desk.quaternion);
  desk.position.set(side*room.desk.aisle,0,shift).sub(pivot);
  mesh.add(desk);mesh.userData.desk=desk;
 }
 return mesh;
}

// One draw per furnished shop, sharing the world's material and plates.
// Assemble the nearest first. Keep a margin behind the pilot on a turn.
function shopFurnishings(T,sky,scene){
 const live=new Map();
 let active,post;
 // Title visits use the same room without registering a second collision
 // volume or touching the player's position, journal or train clock.
 function visitPost(){
  if(post)return post;
  const lot=crownLots()[0];
  const shop={...crownAddress(lot),id:vellumPost,name:lot.name,area:-1,trade:0,A:lot.w/2,B:lot.depth/2};
  shop.room=shopInterior(shop,0,lot,0,null,true);
  post=furnishShop(T,sky,shop);scene.add(post);
  return post;
 }
 const distance=(a,e)=>(a.p.x-e.x)**2+(a.p.s-e.s)**2+(a.p.y-e.y)**2;
 return (v,e)=>{
  const address=v?.byId?.[vellumPost]?.shop;
  const atPost=teaVisit||address&&e&&distance(address,e)<52*52;
  if(atPost)visitPost();
  if(post)post.visible=!!atPost;
  sky.writingDesk=atPost?post.userData.desk:null;
  if(atPost)sky.writingDesk.userData.service.visible=!v?.firstPost;
  for(const [a,mesh] of live)if(active!==v||!e||distance(a,e)>52*52){
   scene.remove(mesh);mesh.geometry.dispose();live.delete(a);
  }
  active=v;
  if(!v?.stores||!e)return;
  let closest,range=40*40;
  for(const a of v.stores){
   if(a===address||abs(a.p.x-e.x)>40||abs(a.p.s-e.s)>40||live.has(a))continue;
   const d=distance(a,e);
   if(d<range){range=d;closest=a}
  }
  if(closest){
   const mesh=furnishShop(T,sky,closest);
   live.set(closest,mesh);scene.add(mesh);
  }
 };
}
