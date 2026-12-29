// The distant paintings are made once per viewport. Only the near waves,
// passing islands, birds and points of light move independently.
let skyDay,skyNight,veils,skyHeight,sunRadius,stacks,glints;
function paintSky(night){
 const r=random(night?209:411),Y=skyHeight,X=w*.5,R=sunRadius;
 rect(0,0,w,Y+1,linear(0,0,0,Y,...(night?
   ['#060e2b','#142257','#304584','#6176b8','#95e0e0']:
   ['#161747',[.28,'#413478'],[.5,'#935398'],[.71,'#ff8181'],[.91,'#ffbc74'],'#fff6ad'])));
 const cy=Y-R*(night?1.32:.76);
 glow(X,cy,R*3.5,night?'#64eaff70':'#ff975896');
 if(night){
  for(let j=0;j<4;j++){
   const ht=Y*(.25+.048*j);
   for(let i=0;i<w;i+=2){
    const q=i/w,b=Y*(.56+.14*sin(4*q+j*.42)+.074*cos(10*q+j*.39)+.027*sin(19*q+j*.35));
    const noise=sin(q*107)+sin(q*215)+cos(q*67);
    const col=j==3?'#b390ff':'#52ffe7';
    alpha(.13+.03*noise+.09*cos(8*q+j*.6));
    rect(i,b-ht,2.5,ht+5,linear(0,b-ht,0,b+5,col+'00',[.93,col],col+'00'));
   }
  }
  alpha(1);
 }
 for(let i=0;i<(night?1200:400)*w/h;i++){
  const x=r()*w,y=r()*Y*.81,a=(.45+r()**6*1.5)*clamp(u/620,.6,1.5);
  alpha((night?.2:.12)+r()*.7);
  if(i%23===0)star(x,y,a*3,'#fffad1');else circle(x,y,a*.72,'#fff7df');
 }
 alpha(1);
}
function orb(Y,N){
 const r=random(2589),R=sunRadius,X=w*.5;
 const cy=Y-R*mix(.745,1.32,N),sunR=R*mix(.95,.69,N);
 c.save();c.beginPath();c.rect(0,0,w,Y+1);c.clip();
 for(const night of [false,true]){
  const opacity=night?N:1-N;
  if(opacity<=0)continue;
  alpha(opacity);
  glow(X,cy,sunR*1.9,night?'#87faffad':'#ffcd64');
  glow(X,cy,sunR*1.3,night?'#e7ffff9d':'#fff795ea');
 }
 alpha(1);
 c.save();circle(X,cy,sunR,linear(0,cy-sunR,0,cy+sunR,
  blend([255,254,210],[237,255,250],N),blend([255,248,145],[237,255,250],N),blend([255,171,87],[217,255,248],N)));c.clip();
 if(N){
  alpha(N);
  for(let i=0;i<62;i++){
   const x=(r()-.5)*1.93,y=(r()-.5)*1.92;
   circle(X+x*sunR,cy+y*sunR,r()**3*sunR*.26,'#70d1e721');
  }
 }
 alpha(1-N);
 for(let i=0;i<6;i++)rect(X-R,cy+R*(-.12+i*.144),2*R,R*(.006+i*.006),'#ff895b85');
 c.restore();
 for(let i=0;i<3;i++)circle(X,cy,sunR*(1.13+i*.26),null,'#fffbd522',.8);
 c.restore();
}
function cloudLayer(night){
 const r=random(231),Y=skyHeight,X=w*.5,R=sunRadius;
 // Banks of cloud, built up from shaded, backlit scallops.
 function cloud(x,y,size,alt,side){
  place(x,y,side*size,size);
  const p=new Path2D();
  p.moveTo(-1,0);
  const rim=night?'#9fdafb91':'#ffdb91', shade=night?'#283777':alt?'#b0558c':'#e96b79';
  const phi=r()*8;
  for(let i=0;i<108;i++){
   const t=i/107,x=2*t-1,ht=(.135+.057*sin(12*t+phi)+.029*cos(27*t+phi))*(1-x*x);
   const a=(.02+r()*.097)*(1-x*x+.03);
   const y=-ht*.79+r()*.029;
   const b=a*(.53+.38*r());
   p.moveTo(x+a,y);p.ellipse(x,y,a,b,0,0,TAU);
   p.moveTo(x-.38*a,y-.75*b);p.ellipse(x-.54*a,y-.75*b,.29*a,.29*b,0,0,TAU);
  }
  p.ellipse(0,-.016,.98,.06,0,0,TAU);
  c.fillStyle=rim;c.fill(p);
  c.translate(.005,.008);c.fillStyle=linear(0,-.29,0,.05,night?'#5876ac':'#ff9a80',shade,night?'#324780':'#ff9176');c.fill(p);
  c.translate(.027,.059);c.scale(.83,.91);
  c.fillStyle=linear(0,-.31,0,0,night?'#4f94cd':'#ffad89',night?'#3f598500':'#f7866600');c.fill(p);
  for(let j=0;j<32;j++){
   const a=r()*.28,x=r()*1.9-1;
   oval(x,r()*.12-.065,a,.001+r()*.01,j%3?'#fee9b227':'#fff4c143');
  }
  c.restore();
 }
 for(const s of [-1,1]){
  alpha(night?.27:.74);
  cloud(X+s*w*.502,Y*(s>0?.64:.59),min(w*.36,Y*1.37),1,s);
  cloud(X+s*w*.411,Y*(s>0?.77:.797),min(w*.29,Y*1.16),0,s);
  cloud(X+s*w*.283,Y*(s>0?.858:.92),min(w*.225,Y*.93),0,s);
  alpha(1);
 }
 // Slender streaks of cirrus break up the reflected circle.
 for(let j=0;j<84;j++){
  const x=r()*w,q=.41+.6*r(),len=r()**2*.31*u;
  if(abs(x-X)<R*.96&&q<.91)continue;
  const y=Y*q;
  poly([x-len,y,x-len*.21,y-.002*u,x+len*.4,y-.003*u,x+len,y,x,y+.003*u],j%3?'#fff3bb30':'#ffc6934d');
 }
 for(let layer=0;layer<4;layer++){
  const pts=[-2,Y+3],base=night?['#4272a2','#34558c','#283d77','#1d2a62']:['#ee847c','#cf607e','#984485','#67377a'];
  let drift=0;
  for(let i=0;i<=220;i++){
   const x=i*w/220,v=x/w-.5;
   drift=drift*.82+r()*.042-.021;
   const high=(.06+pow(abs(v*2),.65))*(.168+.074*cos(17*v+layer*2)+.036*sin(37*v+layer*12)+drift+r()*.018);
   pts.push(x,Y-Y*max(0,high*(1.4-.21*layer)-layer*.018));
  }
  pts.push(w+2,Y+3);
  poly(pts,linear(0,Y*.74,0,Y,base[layer],base[layer],night?'#517bb4':'#ff9379'));
 }
 rect(0,Y-1.5,w,2,linear(0,0,w,0,'#fff0b400',night?'#d0ffff':'#fffbbe','#fff0b400'));
}
function pine(x,y,ht,r,dark,warm){
 const b=ht*(.12+r()*.09);
 line(x,y,x,y-ht,dark,max(.002,ht*.034));
 for(let i=0;i<9;i++){
  const v=(i+1)/10,a=x+(r()-.5)*b*.25,l=b*v**.65,t=y-ht*(1-v*.88);
  poly([a,t-ht*.18,a-l,t+ht*.055,a,t,a+l,t+ht*.035],dark);
  poly([a,t-ht*.18,a-l,t+ht*.055,a-l*.47,t],warm);
 }
}
function lightHouse(x,y,s,night){
 place(x,y,s,s);
 const cream=night?'#a0cde0':'#fff4c2',red=night?'#92558a':'#f3664d',blue=night?'#30426d':'#754374';
 poly([-.14,0,-.096,-.66,.096,-.66,.14,0],cream);
 poly([-.128,-.15,.113,-.43,.104,-.56,-.118,-.3],red);
 poly([0,-.66,.096,-.66,.14,0,.025,0],night?'#292c66a6':'#8e4d7994');
 rect(-.035,-.131,.05,.131,blue);rect(-.046,-.531,.035,.066,blue);
 rect(-.115,-.826,.23,.18,blue);rect(-.101,-.808,.187,.139,'#fff49e');
 rect(-.16,-.688,.32,.05,red);rect(-.18,-.663,.36,.02,blue);
 for(let i=-3;i<=3;i++)rect(i*.053,-.766,.006,.083,blue);
 rect(-.166,-.766,.332,.01,blue);
 poly([-.154,-.82,0,-.964,.154,-.82],red,blue,.011);
 line(0,-.93,0,-1.04,blue,.012);circle(0,-1.028,.021,red);
 poly([.12,0,.12,-.14,.25,-.22,.38,-.13,.38,0],cream);
 poly([.1,-.132,.23,-.24,.396,-.143,.396,-.119,.224,-.182],red);
 rect(.232,-.111,.051,.078,'#ffe78e');
 glow(-.038,-.743,.3,'#ffca538a');circle(-.038,-.743,.048,'#fffde1');
 c.restore();
}
// A reusable atlas of irregular, craggy outcrops. Local y=0 is the waterline.
function island(v,night){
 const r=random(1737+v*244);
 const dark=night?'#101944':'#231940',mid=night?'#223470':'#503074',light=night?'#3975a4':'#b14c79';
 const edge=night?'#7ee3e7':'#ffae75';
 const span=v===1?1.02:v===2?.58:.83,top=v===0?.68:v===1?.47:v===2?.98:.41;
 const pts=[-span,0,-span*.87,-.135,-span*.67,-top*.38,-span*.48,-top*.91,-span*.18,-top,span*.2,-top*.93,span*.65,-top*.72,span*.85,-top*.31,span,.002];
 poly(pts,linear(0,-top,0,0,mid,dark,night?'#24235b':'#392054'));
 for(let i=0;i<8;i++){
  const x=pts[i*2],y=pts[i*2+1],x2=pts[i*2+2],y2=pts[i*2+3];
  const z=x2+.03+r()*.14;
  poly([x,y,x2,y2,z,y2*.57,z+.17,0,x+.12,0],i<4?light:mid);
  poly([x,y,x2,y2,x+.033,y*.57,x+.1,0,x+.04,0],i<4?mid:dark);
  poly([x,y,x2,y2,x2-.044,y2*.65,x+.03,y*.75],i<4?edge:dark);
  if(i<4)poly([x2,y2,x2-.01,y2+.175,x2+.155,y2*.48,x2+.11,y2*.83],mid);
 }
 for(let i=0;i<32;i++){
  const x=(r()*2-1)*span,a=.02+r()**3*.144;
  poly([x-a,0,x-a*.42,-a*.84,x+.25*a,-a*.75,x+a,0],i%4?dark:mid);
  poly([x-a,0,x-a*.42,-a*.84,x-a*.27,-a*.79,x-.63*a,0],i%5?mid:light);
 }
 // A continuous tree line with a narrow band of rim light.
 const ridge=[];
 for(let i=0;i<=82;i++){
  const x=(i/82-.48)*span*1.09,y=-top*(1-abs(x/span)*.33);
  ridge.push(x,y-r()*.042);
 }
 ridge.push(span*.59,-top*.5,span*.33,-top*.67,0,-top*.8,-span*.43,-top*.72);
 poly([-span*.63,-top*.44,-span*.52,-top*.83,-span*.23,-top*.85,-span*.42,-top*.41],light);
 poly([span*.32,-top*.85,span*.58,-top*.81,span*.71,-top*.54,span*.45,-top*.37],mid);
 poly(ridge,night?'#458093':'#f28869');
 c.save();c.translate(.008,.014);poly(ridge,dark);c.restore();
 for(let i=0;i<25;i++){
  const x=(r()-.39)*span,y=-top*(.94-abs(x/span)*.31);
  if(v===0&&x<.12)continue;
  pine(x,y,(v===2?.12:.21)*(.39+r()**1.5*1.3),r,dark,night?'#295282':'#913e61');
 }
 if(v===0)lightHouse(-.131,-top+.016,.556,night);
 if(v===1){
  for(let i=0;i<6;i++){
   const x=-span*.33+r()*.099;
   const col=night?'#86fcec':'#ffcdab';
   poly([x,-top*.917,x+.012,-top*.92,x+.04,0,x-.01,0],linear(0,-top,0,0,col+'70',col+'d5',col+'35'));
  }
 }
 if(v===3){
  // An open arch, cut through to the water.
  c.save();c.globalCompositeOperation='destination-out';
  shape('M-.44 .02L-.411 -.12L-.28 -.268L-.04 -.303L.113 -.279L.236 -.161L.314 .02Z','#000');
  c.restore();
  shape('M-.44 0L-.411 -.12L-.28 -.268L-.04 -.303L-.27 -.232L-.37 -.087L-.384 0Z',mid);
  shape('M.314 0L.236 -.161L.113 -.279L.195 -.255L.313 -.13L.36 0Z',light);
 }
 for(let i=0;i<26;i++){
  const x=(r()-.5)*span*2.23,y=r()*.034;
  oval(x,y,.05+.17*r(),.001+r()*.006,i%4?'#ffefc682':edge);
 }
}
function buildLandscape(){
 skyHeight=h*.546;sunRadius=min(.115*h,w*.271);
 skyDay=paint(w,skyHeight,dpr,()=>paintSky(false));
 skyNight=paint(w,skyHeight,dpr,()=>paintSky(true));
 veils=[false,true].map(n=>paint(w,skyHeight,dpr,()=>cloudLayer(n)));
 const res=min(390,round(u*dpr*.55));
 stacks=Array.from({length:4},(_,i)=>[false,true].map(n=>paint(2.6,1.55,res,()=>{
  c.translate(1.3,1.49);island(i,n);
 })));
 const r=random(25);
 glints=Array.from({length:round(clamp(w*1.34,680,2500))},(_,i)=>({
  p:r(),x:r()*2-1,len:.07+r()**2,amp:r(),q:r(),lit:i%3!==1
 }));
}
function sky(y,N,t,cam){
 const x=w/2;
 const dy=y-skyHeight;
 if(N<1)c.drawImage(skyDay,0,dy,w,skyHeight+1);
 if(N){alpha(N);c.drawImage(skyNight,0,dy,w,skyHeight+1);alpha(1)}
 orb(y,N);
 if(N<1){alpha(1-N);c.drawImage(veils[0],0,dy,w,skyHeight+1)}
 if(N){alpha(N);c.drawImage(veils[1],0,dy,w,skyHeight+1)}
 alpha(1);
 if(!quiet)for(let i=0;i<27;i++){
  const a=sin(i*734.3+t*.9)**8;
  if(a<.1)continue;
  const xx=w*(.5+.49*cos(72*i)),yy=y*(.32+.31*sin(i*44));
  alpha(.89*a);star(xx,yy,1+u*.0041,'#fff3c3');
 }
 alpha(1);
 const k=(t+1.53)%11;
 if(k<2.3&&!quiet){
  const xx=x+.37*w-k*.14*w,yy=y*(.12+.29*k);
  alpha(sin(k/2.3*PI));
  poly([xx,yy-1,xx+w*.118,yy-y*.245,xx,yy+1],linear(xx,yy,xx+w*.118,yy-y*.245,'#fff8cf','#fff1ba00'));
  star(xx,yy,u*.007,'#ffffe2');alpha(1);
 }
 // A little flock banking against the sun.
 for(let j=0;j<7;j++){
  const q=quiet?.18:((t*.018+.18)%1);
  const xx=w*(q*1.35-.058)+cos(j*2.34)*u*.094-cam*.02;
  const yy=y-(.52+.28*cos(j*4.4)+.47*sin(q*PI))*sunRadius;
  const l=u*(.006+j*.0019),f=quiet?.4:sin(t*4+j*.8)*.36;
  place(xx,yy,l,l,.23*cos(j+t));
  c.beginPath();c.moveTo(-1,-.36+f);c.quadraticCurveTo(-.44,-.4+f,0,0);c.quadraticCurveTo(.42,-.44+f,1,-.36+f);
  c.quadraticCurveTo(.36,-.26+f,0,.21);c.quadraticCurveTo(-.42,-.26+f,-1,-.36+f);
  fill(blend([112,56,84],[197,231,246],N));c.restore();
 }
}
function ocean(y,N,t,travel,cam){
 const X=w*.5,H=h-y;
 rect(0,y,w,H,linear(0,y,0,h,blend([255,165,112],[70,181,195],N),
  [.12,blend([207,89,128],[33,101,149],N)],[.39,blend([111,54,124],[26,63,112],N)],
  [.72,blend([49,35,95],[20,34,84],N)],'#11183d'));
 const spread=min(h*.43,w*.55);
 place(X,y,spread,H*1.23);
 alpha(1-N);rect(-1,0,2,1,radial(0,0,1,'#ff88469a','#ff945500'));
 if(N){alpha(N);rect(-1,0,2,1,radial(0,0,1,'#58ffe479','#58ffe400'))}
 c.restore();
 const phase=travel*.0023+(quiet?0:t*.011);
 // Long, dark ripples over a wider, rising bed of warm highlights.
 const light=blend([255,225,120],[135,254,255],N),pink=blend([255,122,136],[67,174,221],N);
 for(let j=0;j<glints.length;j++){
  const g=glints[j],v=(g.p+phase)%1,a=v*v;
  const yy=y+H*a,xx=X+g.x*(g.lit?sunRadius*(1.18+a*3.2):w*.61)-cam*a*(g.lit?.018:.22);
  const len=(.12+.95*a)*u*.148*g.len,ht=.35+g.q*(.001+a*.006)*u;
  const bright=abs(xx-X)<sunRadius*(.74+a*.75);
  const flicker=.66+.34*cos(g.q*129+t*(quiet?0:1.76)+v*24);
  if(g.lit){
   alpha((bright?1.16:.64)*flicker*(1-smooth(a*.97)));
   const tint=bright?(j%4?light:'#ffffd7'):pink;
   if(bright&&j%19===0&&flicker>.65)star(xx,yy,(flicker-.65)*u*.031,'#fffbd6');
   poly([xx-len*.56,yy,xx+len*.1,yy-ht*.49,xx+len*.49,yy,xx-len*.19,yy+ht*.54],tint);
  }else{
   alpha(.16+.2*g.amp);
   poly([xx-1.4*len,yy,xx+.5*len,yy-ht*.64,xx+len*1.4,yy+ht*.34,xx+len*.4,yy+ht*.74],j%4?'#181349':pink);
  }
 }
 // The sun path narrows to a thread of light at the horizon.
 for(let i=0;i<136;i++){
  const g=glints[i],p=(phase+g.q)%1,z=p*p*.77;
  const xx=X+g.x*sunRadius*(.48+.79*z),yy=y+H*z;
  const f=.5+.5*sin(g.p*67+(quiet?0:t*2.31)+z*20);
  alpha((1-z*1.25)*f);
  const l=u*(.006+z*.13)*g.len;
  oval(xx,yy,l,.33+u*.0029*p,abs(g.x)<.42?'#fffed7':light);
 }
 alpha(1);
}
function outcrop(x,y,s,side,v,N,fade,t){
 if(x+s*1.27<0||x-s*1.27>w||s<1||fade<=0)return;
 const pair=stacks[v];
 place(x,y,-side*s,s);
 const draw=(img,a)=>{
  if(a<=.005)return;
  alpha(a*fade);c.drawImage(img,-1.3,-1.49,2.6,1.55);
 };
 c.save();c.scale(1,-.43);
 draw(pair[0],.28*(1-N));draw(pair[1],.28*N);
 c.restore();
 if(N<1)draw(pair[0],1);draw(pair[1],N);
 for(let j=0;j<13;j++){
  alpha(.27*fade);
  const x=.98*sin(j*431+v),y=.012+j**1.54*.006;
  oval(x+.05*sin(t+j*4),y,.04+.24*cos(7*j)**2,.002+j*.00041,j%3?N>.5?'#3b74a0':'#d57696':'#ffe5ae');
 }
 if(v===0){
  alpha(fade*(.55+.35*cos(t*2.1)));
  glow(-.153,-1.07,.29,'#ffbe57d4');
  poly([-.145,-1.074,-1.3,-1.1,-1.26,-.94],linear(-.15,0,-1.23,0,'#ffea9289','#ffeab400'));
  circle(-.152,-1.073,.021,'#fffac9');
 }
 c.restore();
}
function landscape(view,N,t,dist){
 const {horizon:y,home,sx}=view,cam=view.path.viewX*sx;
 sky(y,N,t,cam);ocean(y,N,t,dist,cam);
 const banks=1-ramp(.45,.94,g.alt);
 const coast=home||g.id==='harbor'||g.id==='free'||g.id==='home'?1:.28;
 // Project the painted shoreline into the same bends as the 3D course.
 const parts=[];
 for(const side of [-1,1]){
  for(let i=floor((dist-12)/13);i<(dist+128)/13;i++){
   const z=i*13-dist+(side>0?7:0);
   if(z< -8||i<1)continue;
   const a=.5+.5*sin(i*117+side*23),size=2.4+a*3.95;
   const offshore=max(0,cos(i*.89+side*1.1))**2;
   const q=project(view,{x:side*(6.69+2*a+offshore*8.7+size*.74),alt:-.51/heightUnits,z:g.dist+z});
   if(q.depth<2-view.path.D)continue;
   const sc=sx*q.k*size;
   const v=side===-1&&i%15===11?0:(i+(side>0?2:0))%6===2?3:1+Number(cos(i*3.4+side)>.1);
   parts.push([q.x,q.y,sc,side,v,N,ramp(117,12,z)*max(home,banks*coast),t]);
  }
 }
 // The lighthouse and the promontory framing the launch.
 const k=17/max(3,17-dist);
 if(dist<17)for(const side of [-1,1]){
  const a=side<0?.306:.384;
  const sc=min(u*a,w*.245)*k;
  parts.push([w*.5+side*w*(side<0?.369:.441)*k-cam*k*.32,y+k*h*(side<0?.11:.139),sc,side,side<0?0:2,N,1,t]);
  parts.push([w*.5+side*w*.512*k-cam*k*.32,y+k*h*.245,u*.41*k,side,side>0?3:1,N,1,t]);
 }
 parts.sort((a,b)=>a[1]-b[1]);
 for(const p of parts)outcrop(...p);
 // A narrow strip of atmosphere at the vanishing point.
 place(w/2,y,sunRadius*2.1,h*.078);
 alpha(1-N);glow(0,0,1,'#ffe47866');
 if(N){alpha(N);glow(0,0,1,'#abfdff39')}
 c.restore();
 rect(0,0,w,h*.21,linear(0,0,0,h*.21,'#0b0b3b65','#13154100'));
}
