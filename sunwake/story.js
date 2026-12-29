// Wordless interludes. Entering/exiting a shot changes story state only in
// endScene(), so watching and skipping give exactly the same rewards.
const sceneLength={song:6.6,bluster:5.9,adrift:4.88,together:5.27,fold:6.4,meet:6,snag:4.2,owl:5.2,coat:5.4,net:4.4,turtle:5.2,sneeze:5,clear:5.8,harborlight:9.6};
function drawFork(a,item){
 const q=clamp((g.t-g.last.at)/(item.at-g.last.at)),chosen=g.x>1;
 const x=.5*w,y=.47*h;
 const owlPath=g.level.branch==='kite';
 const r=u*(.085+.039*smooth(q));
 const dx=min(.267*w,.282*u);
 alpha(ramp(0,.12,q));
 for(const side of [-1,1]){
  const active=chosen===(side>0);
  const col=side<0?'#ffcf6b':'#72fff3';
  const xx=x+side*dx;
  const yy=y+side*(owlPath?-.03:.056)*u;
  for(let j=0;j<12;j++){
   const k=(j/12+time*.52)%1;
   const v=1-k;
   circle(mix(xx,a.x,k),mix(yy,a.y,k),u*.005*(.65+v),active?col:'#ffffff63');
  }
  circle(xx,yy,r,'#181645c9',col,active?4:1.7);
  if(active){
   circle(xx,yy,r*1.14,null,'#fff9dda8',1.3);
   star(xx,yy-r*1.12,u*.018,col);
  }
  const who=pathInfo({id:g.id})[side<0?0:1][0];
  if(g.id===azure.ids[1]&&side>0){
   for(const d of [-1,1])animal('puffin',xx+d*r*.488,yy-r*.335,r*.277,time,.12,-d*.25);
   animal(who,xx,yy+.161*r,.484*r,time,.12,.03);
  }else animal(who,xx-(who==='pip'?r*.14:0),yy,.593*r,time,.12,.045);
  if(side>0)littleHeart(xx+r*.73,yy-r*.73,r*.219);
  place(xx,yy+1.43*r,side*r,r);
  shape('M-.22 -.078H.035V-.197L.277 0L.035 .197V.078H-.22Z',col);
  c.restore();
 }
 alpha(1);
}
function scoreScene(was,t){
 if(g.scene in birdScenes){
  if(was<.65&&t>=.65)chirp();
  if(was<1.94&&t>=1.94)whistle(1);
  if(was<3.28&&t>=3.28)phrase(g.scene==='ambush'?-1:3);
  return;
 }
 if(g.scene in letterScenes){letterScore(was,t);return}
 const moment=x=>was<x&&t>=x;
 if(g.scene==='song'){
  if(moment(.46))whaleCall();
  if(moment(1.9))chirp();
  if(moment(2.79))bell(11);
  if(moment(3.17))whistle(0);
  if(moment(4.77))phrase(3);
 }else if(g.scene==='bluster'){
  if(moment(.65)||moment(1.67))whistle(1);
  if(moment(2.39))chirp();
  if(moment(3.17))whistle(-1);
  if(moment(4.29))bell(9);
 }else if(g.scene==='fold'){
  if(moment(.57))whaleCall();
  if(moment(1.41))whistle(1);
  if(moment(3.14))chirp();
  if(moment(4.29)||moment(4.82))tone(4,.14,.3,0,1.78);
  if(moment(5.26))phrase(1);
 }else if(g.scene==='harborlight'){
  if(moment(.44))whaleCall();
  if(moment(1.31))chirp();
  if(moment(2.29))splash();
  if(moment(3.83))phrase(1);
  if(moment(5.7))whaleCall();
  if(moment(7.41))phrase(3);
 }else if(g.scene==='sneeze'||g.scene==='clear'){
  if(moment(.57)||moment(1.35))whistle(1);
  if(moment(2.03)){tone(-1,.23,.82,0,.28);whistle(-1)}
  if(moment(3.18)&&g.scene==='clear')phrase(4);
 }else{
  if(moment(.69))chirp();
  if(moment(1.97)){
   bell(8);
   if(g.scene==='coat')splash();
  }
  if(moment(2.57)&&!['snag','net'].includes(g.scene))phrase(2);
 }
}
function storyFrame(t,duration){
 const f=ramp(0,.71,t)*ramp(duration,duration-.62,t);
 alpha(f);rect(0,0,w,h*.054,'#171334ce');rect(0,h*.946,w,h*.055,'#171334ce');
 rect(0,0,w,h,radial(w*.5,h*.56,max(w,h)*.63,'#110c3400','#100c376b'));alpha(1);
}
function hearts(x,y,s,q){
 if(q<=0||q>=1)return;
 for(let i=0;i<3;i++){
  const p=clamp((q-i*.14)/.68);
  if(p>0&&p<1)littleHeart(x+(i-1)*s*2.2,y-s*3.6*p,s*sin(PI*p)**.5);
 }
}
function prologue(a,t){
 const x=w*.5,y=h*.55,f=ramp(1.2,3.3,t),fold=ramp(3.7,5.53,t),launch=ramp(5.44,6.4,t);
 // Two matching gold stars, pulled apart by a passing squall.
 const scale=1-ramp(2.92,4,t);
 if(scale>0){
  const xx=x-u*.166-u*.24*f;
  alpha(scale);
  if(world){
   a.mother=[xx-.204*u*(1-scale),y+.036*u+.23*u*(1-scale),.147*u*scale,.844-.156*f,.04+.34*f,.21,1-f,-.67];
   a.pup=[x+u*(.047+.419*f),y+.124*u-.358*u*f,u*.086*scale,1.03-.218*f,.04-.5*f,.155,1-f,1.71,-1];
  }else{
   mother(xx,y+u*.095,u*.156,time,1-f);
   pip(x+u*.064+u*.35*f,y+.097*u-.25*u*f,u*.00102,time,-.22-.42*f,1-f);
  }
  if(f>0){
   for(let i=0;i<18;i++){
    const p=(i*.39+t*.74)%1;
    alpha(sin(p*PI)*scale*sin(f*PI));
    const X=x+(p-.45)*u,Y=y-.05*u+u*.14*sin(19*i);
    line(X,Y,X-u*.174,Y+.025*u,'#fff6d6',1.86);
   }
  }
  alpha(1);
 }
 if(t<2.4)return;
 const l=ramp(2.41,3.74,t);
 const px=mix(x,a.x,launch),py=mix(h*.968,h*.561,l)+(a.y-h*.561)*launch;
 const s=mix(u*.21,a.s,launch);
 place(px,py,s,s,mix(-.075,a.bank,launch));
 const p=ramp(0,.53,fold),q=ramp(.44,1,fold);
 alpha(1-ramp(.81,1,fold));
 for(const d of [-1,1]){
  const corner=1-.99*p;
  poly([0,-.79,d*corner,-.79,d*(1-q*.054),.04,d*(1-.69*q),.79-.5*q,0,.79-.55*q],d<0?'#fffeec':'#ffdfac','#fffada',.012);
  poly([0,-.79,d*(1-corner)*.9,.04,d*corner,-.79],'#fff4ce');
 }
 if(fold<.65){
  alpha(ramp(.65,.28,fold));
  for(let i=0;i<16;i++)circle(-.72+i*.092,.16*sin(i*.31),.014,'#d58767');
  star(-.67,.01,.15,'#f68c42',.2,.48,5);
  littleHeart(.693,-.175,.149);
  shape('M-.81 .52Q-.651 .39 -.483 .52T-.151 .52T.181 .52T.513 .52T.845 .52',null,'#e29778',.029);
 }
 c.restore();
 if(fold>.73){
  alpha(ramp(.73,.98,fold));planeArt(px,py,s,a.bank*launch,launch,false);alpha(1);
 }
}
function rescueShot(a,t,id){
 const isBird=id==='owl'||id==='snag',freed=id==='owl'||id==='turtle';
 const f=ramp(0,1.23,t),q=freed?ramp(.55,2.04,t):0,joy=ramp(1.74,2.44,t);
 const depart=freed?ramp(3.61,5.18,t):0;
 const x=w*.5+u*.139,y=h*.523+.018*u*cos(t*3);
 const ax=mix(a.x,w*.5-u*.172,f*(1-depart)),ay=mix(a.y,h*.633,f*(1-depart));
 const bx=mix(x,ax-u*.164,depart);
 const by=mix(y+.062*u-.13*u*q,a.y+.037*u,depart);
 const scale=mix(.112,.044,depart)*u;
 if(isBird){
  const flyaway=freed?ramp(1.33,4.1,t):0;
  place(x+u*.131+u*.39*flyaway,y-u*.182-u*.528*flyaway,1,1,.66*flyaway);
  kite(0,0,u*.11,time,2);
  c.restore();
  place(x,y,u,u);
  c.beginPath();c.moveTo(.131,-.094);c.bezierCurveTo(.126,.015,-.141,-.05*q,.076+.17*q,.143-.253*q);
  stroke('#ffe9ad',.004);c.restore();
 }else{
  ripples(x,y+.13*u,u*.191,time,1);
  if(freed){
   // The freed turtle blows a traveling air bubble for the climb.
   for(let i=0;i<7;i++){
    const p=(i*.136+t*.57)%1;
    alpha(sin(PI*p)*q);
    circle(x+u*.142*cos(i*42+p),y+u*(.19-.43*p),u*(.011+.008*sin(i)),'#b7ffff55','#ccffff',1);
   }
   alpha(1);
   const r=u*.163*q;
   circle(bx,by,r,'#92ffff27','#c6ffffad',1.6);
   oval(bx-r*.56,by-r*.737,r*.174,r*.039,'#fffef9',-.53);
  }
 }
 if(isBird)owl(bx,by,scale,time,joy*q);else turtle(bx,by,scale,time,joy*q);
 // Three bonds on the kite thread or fishing net split as the plane passes.
 alpha(1-q);
 place(x,y+.051*u,.13*u);
 for(let i=-1;i<=1;i++){
  const k=.53*i;
  line(-1-q,k-.48,1+q,k+.48,'#482e59',.065);
  line(-1-q,k-.48,1+q,k+.48,'#ffe9b4',.026);
  if(!isBird)line(k-.42,-1,k+.42,1,'#ffe9bf',.044);
  token(isBird?'feather':'shell',k,k*.5,.404);
 }
 c.restore();alpha(1);
 if(!freed)token(isBird?'feather':'shell',x-u*.164,y-u*.127,u*.127);
 if(freed){
  hearts(bx,by-scale,u*.029,(t-1.6)/2.26);
  const gift=ramp(2.02,3.328,t);
  const tx=mix(bx,ax,gift),ty=mix(by,ay,gift)-u*.205*sin(gift*PI);
  if(gift>0&&gift<1){
   alpha(sin(gift*PI));
   token(isBird?'feather':'shell',tx,ty,u*.124);
   alpha(1);
  }
  if(gift===1){
   const v=ramp(3.328,4.236,t);
   alpha(1-v);circle(ax,ay,u*(.044+.122*v),null,isBird?'#fff6ba':'#92ffff',2);
   alpha(1);
  }
 }
 if(world){
  a.pup=[ax-u*.023,ay+u*.125,u*.06,.937,-.014,.126,joy*q,1.05];
  a.paper=[ax,ay,mix(a.s,u*.139,f*(1-depart)),.29*f];
 }else{
  pip(ax-u*.023,ay+u*.125,u*.00085,time,-.09,joy*q);
  planeArt(ax,ay,mix(a.s,u*.139,f*(1-depart)),.29*f);
 }
}
function coatShot(a,t){
 const f=ramp(0,1.12,t)*ramp(5.4,4.23,t),join=ramp(1,2.23,t);
 const x=mix(a.x,.5*w,f),y=mix(a.y,h*.55,f);
 for(let i=0;i<3;i++){
  const v=i*TAU/3+time*1.24;
  alpha(1-join);token('amber',x+cos(v)*u*.251*(1-join),y+sin(v)*u*.221*(1-join),.104*u);
 }
 alpha(1);
 if(world){
  a.paper=[x,y,mix(a.s,u*.173,f),.22*sin(t*2)];
  a.pup=[x+u*.249,y+u*.084,u*.073,.918,.048,.189,join,1.07];
 }else{
  planeArt(x,y,mix(a.s,u*.191,f),.22*sin(t*2),0,join>.66);
  pip(x+u*.246,y+u*.084,u*.001,time,-.16,join);
 }
 if(t>1.81){
  const p=ramp(1.81,2.82,t);
  alpha((1-ramp(3.57,4.79,t))*p);
  glow(x,y,u*.312,'#affff844');
  circle(x,y,u*(.04+.22*p),null,'#8cfff5',2.2);
  for(let i=0;i<18;i++){
   const d=i*TAU/18+t;
   star(x+u*.259*p*cos(d),y+u*.259*p*sin(d),u*(.006+.005*cos(i*6+t*3)),'#fffacc',t);
  }
  alpha(1);
 }
}
function windShot(a,t,clear){
 const q=ramp(1.84,2.88,t);
 const x=w*.5+u*.09,y=h*.418;
 if(clear)rainbow(h*.69,q);
 const size=u*(.172+.036*sin(t*4)*sin(q*PI));
 const pollen=clear?3:3-floor(3*ramp(.06,1.52,t));
 gustFace(x,y,size,t,sin(q*PI),pollen,clear&&q>.71);
 if(!clear)for(let j=0;j<pollen;j++){
  const v=clamp((1.43-j*.376-t)/1.1);
  star(x+(.4*v+.037*(j-1))*u,y-u*(.04+.095*sin(v*PI)),u*.028,'#ffcf68',t*3,.61,8);
 }
 if(clear)hearts(x,y-u*.166,u*.028,(t-2.49)/2.7);
 for(let i=0;i<18;i++){
  const p=(i*.618+q)%1;
  alpha(sin(PI*q));
  const xx=x+u*(p-.52)*.79,yy=y+u*(.1+.2*sin(i*83));
  if(clear)star(xx,yy,u*.018,'#ffea88',4*q,.57,7);
  else line(xx,yy,xx+u*.097,yy+u*.037,'#eeffff',2);
 }
 alpha(1);
 const xx=w*.5-.179*u-u*.094*sin(PI*q);
 if(world){
  a.pup=[xx+u*.209,h*.716,u*.079,.96,.11-.44*sin(q*PI),.152,clear?q:0,.99];
  a.paper=[xx,h*.67,u*.122,-.46*sin(q*PI)];
 }else{
  pip(xx+u*.184,h*.716,.00117*u,time,-.11+.44*sin(q*PI),clear?q:0);
  planeArt(xx,h*.67,u*.122,-.46*sin(q*PI));
 }
 if(!clear&&t>2.47)token('pin',x,y+.172*u,.108*u,1);
}
function drawLanding(a){
 const x=w*.5+a.sx*.38*berth,y=flightY(.04);
 const s=min(u*.115,w*.11);
 if(world){
  a.mother=[w*.5+u*.128,h*.577,u*.149,.869,.032,.17,g.held,-.36];
  a.pup=[a.x+u*.172,a.y+.041*u,.058*u,.945,-.057,.166,g.held,1.54,-1];
 }else mother(w*.5+u*.185,h*.595,u*.173,time,g.held);
 const pulse=.5+.5*sin(time*3);
 alpha(.44+.28*pulse);oval(x,y,s*1.37,s*.436,'#90ffe4a1');alpha(1);
 place(x,y,s,s*.41);
 circle(0,0,1.13,null,'#d8fff7',.042);
 circle(0,0,1.38+pulse*.22,null,'#89ffffb0',.026);c.restore();
 const cy=y-.207*u;
 if(abs(g.x-berth)>1.24){
  const d=Math.sign(x-a.x);
  for(let i=0;i<3;i++){
   const f=(i/3+time*.64)%1;
   place(mix(a.x,x,f),cy+.041*u,u*.026*d,.026*u);
   shape('M-.57 -.66L.13 0L-.57 .66',null,'#ffedb3',.31);c.restore();
  }
 }
 if(g.held>0)littleHeart(x,cy,u*.034*sqrt(g.held));
 if(!g.held){
  alpha(.467);littleHeart(x,cy,u*.026);alpha(1);
 }
 circle(x,cy,u*.042,null,'#ffe497a3',1.8);
 c.beginPath();c.arc(x,cy,u*.042,-PI/2,-PI/2+TAU*g.held);stroke('#fffacd',3);
 if(!g.held&&g.alt>.134){
  for(let i=0;i<2;i++){
   place(x,cy+u*(.055+.03*i+.022*pulse),u*.025);
   shape('M-1 0L0 .57L1 0',null,'#ffeaa4',.25);c.restore();
  }
 }
 // Droplets hang in the air, but your thumb still has full control.
 if(!quiet)for(let i=0;i<45;i++){
  const v=(g.summon*.52+i*.751)%1;
  const xx=x+u*(.09+.3*v)*cos(44*i),yy=y-u*.37*sin(v*PI)*(.5+.5*sin(19*i));
  alpha(.83*sin(PI*v));circle(xx,yy,u*(.003+.005*sin(i)*sin(i)),'#c1fffdac','#eeffff',.85);
 }
 alpha(1);
}
function goodbye(a,t){
 const hop=ramp(.58,3.57,t),swim=ramp(5.7,9.36,t);
 const mx=w*.5+u*(.172-.107*hop-.67*swim-(world?.114*ramp(1.28,.89,w/h):0)),my=h*.588+.014*u*sin(t*2.65)+.104*u*swim;
 const whaleSize=u*(.191+.028*hop-.115*swim);
 if(!world)ripples(mx,my+.101*u,whaleSize*1.47,time,1);
 if(world)a.mother=[mx,my-u*(.048+.017*hop),whaleSize*.837,.839-.095*swim+.121*hop,.021+.011*hop,.177,ramp(3.3,4.36,t)*ramp(6.55,5.1,t),-.27];
 else mother(mx,my,whaleSize,time,ramp(3.3,4.36,t));
 const px=mix(a.x+u*.189,mx-.179*u,hop),py=mix(a.y+.049*u,my+.077*u,hop)-sin(PI*hop)*u*(world?.176:.235);
 if(world)a.pup=[px+.137*u*hop,py+.031*u*hop,u*(.058+.026*hop-.032*swim),.92+.16*hop,.137-.41*sin(hop*PI),.151,ramp(3.2,4,t)*ramp(6.66,5.2,t),2.29];
 else pip(px,py,u*(.00077+.00036*hop-.00039*swim),time,-.245+.45*sin(hop*PI),ramp(3.2,4,t));
 hearts(mx-.084*u,my-.104*u,u*.03,(t-3.19)/2.69);
 const ax=mix(a.x,.5*w+u*.189,ramp(.12,3.39,t))-.127*u*swim;
 const ay=mix(a.y,.365*h,ramp(.25,3.6,t))-.09*h*swim;
 if(world)a.paper=[ax,ay-u*.046*hop,a.s*(1-.41*swim),.42*sin(t*.93)];
 else planeArt(ax,ay,a.s*(1-.41*swim),.42*sin(t*.93));
 if(g.owl)owl(ax+u*.165,ay+.023*u,u*.047,time,1);
 if(g.turtle)turtle(ax+.073*u,h*.763,u*.053,time,1);
}
function drawScene(a){
 const t=g.visit,id=g.scene;
 storyFrame(t,sceneLength[id]);
 if(id in birdScenes)birdShot(a,t,id);
 if(id in letterScenes)dispatchScene(a,t,id);
 if(id==='adrift'||id==='together')pearlShot(a,t,id==='together');
 if(id==='song'||id==='bluster')lessonShot(a,t,id==='bluster');
 if(id==='fold')prologue(a,t);
 if(id==='net'||id==='snag'||id==='owl'||id==='turtle')rescueShot(a,t,id);
 if(id==='coat')coatShot(a,t);
 if(id==='sneeze'||id==='clear')windShot(a,t,id==='clear');
 if(id==='harborlight')goodbye(a,t);
}
