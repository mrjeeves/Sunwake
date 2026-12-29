// A bank of clouds is rendered to a small reusable transparent surface.
// Several banks slide underneath the camera at distinct depths.
let banks;
function buildClouds(){
 banks=Array.from({length:6},(_,n)=>paint(2.4,1.2,min(u*.62*dpr,370),()=>{
  const rand=random(411+n%3);
  c.translate(1.2,.78);
  for(let layer=0;layer<3;layer++){
   const body=new Path2D();
   for(let i=0;i<42;i++){
    const x=i/21-1,y=-.28*(1-x*x)+.105*rand()+layer*.11;
    const r=(.086+.192*rand()*(1-x*x))*(1-.23*layer);
    body.moveTo(x+r*1.26,y);body.ellipse(x,y,r*1.26,r,0,0,TAU);
   }
   const y=-.56+layer*.18;
   const tint=n<3?['#fffcd9','#ffdfcf','#d790b4','#69498700']:['#deffff','#96dcff','#6e8ade','#5148a200'];
   c.fillStyle=linear(0,y,0,y+.68,tint[0],tint[1],tint[2],tint[3]);c.fill(body);
  }
  c.globalCompositeOperation='destination-in';
  rect(-1.2,-.78,2.4,1.2,linear(0,-.55,0,.34,'#fff','#fff','#fff0'));
 }));
}
function cloudSea(a){
 const f=ramp(.49,.86,g.alt)*(1-a.home)*(mode==='landing'?1-ramp(0,.8,g.land):1);
 if(!f)return;
 const y=a.horizon-h*f*.12;
 alpha(f);
 rect(0,y,w,h-y,linear(0,y,0,h,"#ffe9cb00",[.19,blend([255,222,192],[128,196,231],g.N)],blend([173,113,168],[71,87,157],g.N),'#34366b'));
 for(let j=0;j<31;j++){
  const p=(j/31+g.road*.0016)%1,k=.08+p**2*.94;
  const x=w*(.5+sin(j*287)*.68)-a.cam*k*.44;
  const yy=y+k*(h-y)*.94;
  const s=u*(.072+k*.51);
  if(x+s<0||x-s>w)continue;
  const v=f*(.28+.72*p)*ramp(1,.92,p);
  for(let n=0;n<2;n++){
   alpha(v*(n?g.N:1-g.N));c.drawImage(banks[j%3+n*3],x-s,yy-.65*s,2*s,s);
  }
 }
 alpha(1);
}
function windTrails(a){
 const cross=g.bay?g.wind*cos(g.coast.heading):g.wind;
 const gust=abs(cross),speed=ramp(10,21,g.speed);
 const distance=g.bay?g.coast.miles/depthUnits:g.road;
 if(quiet||(!gust&&!speed&&g.level.biome!=='garden'))return;
 for(let i=0;i<45;i++){
  const p=(distance*.022+i*.8147)%1,side=i%2?-1:1;
  if(gust>.1){
   const x=w*(cross>0?p:1-p),y=h*(.17+.77*(i*.379%1))+.054*u*sin(tauWind(i,p));
   alpha(min(.69,gust*.39)*sin(PI*p));
   const d=Math.sign(cross);
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-d*u*.07,y+.016*u,x-d*u*.154,y+.004*u);stroke('#ddefff',1.33);
   if(i%3===0)oval(x,y,u*.011,u*.004,'#ffcf88',p*9);
  }else{
   const x=w*.5+side*w*(.17+.54*p)*(.65+.35*cos(i*97)**2),y=a.horizon+(p*.82+.14)*h*sin(i*43);
   alpha(.57*speed*sin(PI*p));
   line(x,y,mix(x,w/2,p*.134),mix(y,a.horizon,p*.134),'#fffbe1',1.3);
   if(g.level.biome==='garden'){
    alpha(.88*sin(PI*p));oval(x,y,u*.012,u*.005,'#ffc5ce',i+p*6);
   }
  }
 }
 alpha(1);
}
function tauWind(i,p){return i*73+p*7+time}
function flightOverlay(a){
 if(g.flash>0&&!quiet){
  alpha(g.flash*.22);rect(0,0,w,h,'#ffefc4');alpha(1);
 }
 if(mode==='fly'&&g.level.goal){
  const y=min(h*.92,h-37);
  if(g.carry){
   const x=a.x-a.s*.91,py=a.y-a.s*(.53+.042*sin(time*5)),size=max(15,u*.035);
   glow(x,py,size*1.72,'#fff1949d');circle(x,py,size,'#443260c9','#fff2b3',1.5);
   parcel(g.level.pickup,x,py,size*.88);
  }
  for(let i=0;i<3;i++){
   const s=clamp(u*.031,11,21),x=w*.5+(i-1)*s*2.45;
   circle(x,y,s,'#1d154cc4',g.charge>i?'#ffef94':'#e4eefc86',1.4);
   alpha(g.charge>i?1:.29);token(g.level.goal,x,y,s*1.28);alpha(1);
  }
 }
 if(mode==='fly'&&g.level.count){
  const n=g.level.count,j=g.part,y=min(h-13,h*.969),gap=clamp(.049*u,17,34);
  const x=w/2-gap*(n-1)*.5;
  const progress=j+clamp(g.t/g.path.line.at(-1).at);
  for(let k=0;k<n;k++){
   const X=x+k*gap;
   if(k<n-1){
    line(X,y,X+gap,y,'#17113f69',4);
    line(X,y,X+gap*clamp(progress-k),y,'#ffda87',2);
   }
   if(k===j)star(X,y,6,'#fff3aa');
   else circle(X,y,2.6,k<j?'#ffd37b':'#ffffff75');
  }
 }
}
function blossomTree(x,y,s,seed=1){
 place(x,y,s,s);
 shape('M-.14 .03L-.081 -.36L-.4 -.58L-.36 -.61L-.067 -.49L-.11 -.9L.023 -.88L.055 -.48L.37 -.78L.44 -.67L.063 -.296L.169 .033Z','#563054');
 for(let i=0;i<16;i++){
  const x=.62*cos(8*i+seed),y=-.68-.25*sin(34*i+seed)-.23*(1-x*x),r=.19+.085*sin(4*i+.7*seed);
  circle(x,y,r,'#b64877');circle(x,y-r*.26,r*.94,'#ff99ac');
  circle(x-r*.18,y-r*.53,r*.64,'#ffdbcc');
  for(let j=0;j<6;j++){
   const b=j*2.31+i;
   circle(x+r*.79*cos(b),y+r*.69*sin(b),r*.24,j%3?'#ffbbba':'#fff1c6');
  }
 }
 c.restore();
}
function floatingIsland(x,y,s,id,t,seed){
 place(x,y,s,s);
 shape('M-1 0L-.73 .28L-.48 .35L-.24 .79L-.07 .685L.11 .98L.4 .42L.644 .34L1 -.02Z',linear(0,0,0,.95,'#692e69','#764690','#34396d'));
 poly([-.94,0,-.29,.047,-.21,.7,-.5,.288],'#ff977f');
 poly([.29,.02,.04,.82,.594,.12],'#b25d8e');
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const x=side*(.32+.08*i);
  const f=1.51+.4*sin(i+t*.78);
  poly([x,0,x+.041,0,x+.073,f,x-.05,f],linear(0,0,0,f,'#fff9d6','#7adffc91','#d8fbff00'));
 }
 oval(0,0,1,.123,'#fb988a');oval(0,-.047,.92,.113,id==='mills'?'#d5dd88':'#ffce91');
 for(let j=0;j<19;j++){
  const b=j*.61+seed;
  circle(.86*sin(b),-.03+.052*cos(b),.033+.015*cos(3*b),j%3?'#fff2ac':'#ef7986');
 }
 if(id==='mills'){
  poly([-.3,0,-.17,-.96,.17,-.96,.29,0],'#ffe5af');
  poly([.011,0,.02,-.94,.17,-.94,.29,0],'#cc7181');
  poly([-.275,-.93,0,-1.21,.284,-.93],'#d24455');
  rect(-.119,-.28,.13,.28,'#664370');
  place(0,-.81,1,1,.104*g.road+seed);
  for(let i=0;i<4;i++){
   line(0,0,0,-.97,'#673a63',.035);
   poly([0,-.24,0,-.97,.177,-.97,.136,-.4],'#fffad5','#754065',.021);
   rect(.012,-.91,.141,.101,'#fa7661');c.rotate(PI/2);
  }
  circle(0,0,.104,'#ffae63','#8f364c',.021);c.restore();
 }else{
  blossomTree(-.18,-.05,.748+.18*sin(seed),seed);if(seed%3)blossomTree(.533,-.013,.39);
 }
 c.restore();
}
function kite(x,y,s,t,n){
 place(x,y,s,s,.27*sin(t*.96+n));
 const color=['#ff834e','#64edea','#ffec96','#ff89af'][n%4];
 poly([0,-.87,.67,-.22,0,.97,-.67,-.22],color,'#fff1bd',.033);
 poly([0,-.87,0,.97,-.67,-.22],'#9437696e');
 line(-.67,-.22,.67,-.22,'#fff5cb',.025);
 star(0,-.16,.27,'#fffadd');
 for(let j=0;j<22;j++){
  const f=j/22,x=sin(t*3+7*f)*f*.55;
  circle(x,.95+f*1.23,.022,'#fffefa');
  if(j%6===5)poly([x-.13,.87+f*1.23,x+.13,1.03+f*1.23,x+.13,.87+f*1.23,x-.13,1.03+f*1.23],color);
 }
 c.restore();
}
function spire(x,y,s,side,t,seed){
 place(x,y,side*s,s);
 for(let j=0;j<5;j++){
  const a=j*.212-.43,b=.53+.91*(.5+.5*cos(4*j+seed));
  const col=j%2?'#96fcf6':'#ffcf83';
  poly([a-.157,0,a-.182,-b*.83,a+.014,-b,a+.131,-b*.78,a+.17,0],linear(0,-b,0,0,col,'#5c97da','#49407b'),col,.015);
  poly([a+.014,-b,a+.131,-b*.78,a+.17,0,a-.034,-.144],'#723d9b8a');
  poly([a-.167,-b*.815,a+.014,-b,a-.01,-b*.68],'#ffffffb0');
  if(j%2)star(a,-b,.05+.028*cos(t*3+j),'#fff7bb');
 }
 oval(0,0,.72,.032,'#abfff4');
 poly([-.68,0,.68,0,.33,.81,-.15,.72],linear(0,0,0,.8,'#92f8fe5a','#8af6ff00'));
 for(let j=0;j<11;j++)oval(.14*cos(j*5+t),.015+.033*j,.37+.27*sin(j+seed),.006,'#d6fffa6e');
 c.restore();
}
function coral(x,y,s,n,seed){
 place(x,y,s,s);
 c.lineCap='round';
 for(let j=0;j<8;j++){
  const a=sin(j*2.64+seed)*.618,b=.26+.45*(.5+.5*cos(13*j+seed));
  const col=n?j%2?'#3295a1':'#47c9aa':j%2?'#ff977b':'#eb567c';
  const bend=n?.13*sin(j+time*2):0;
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(a*.76,-.06,a+bend,-b);stroke(col,.08);
  for(const d of [-1,1]){
   const p=a+bend+.141*d;
   line(a*.74,-b*.466,p,-b*.73,col,.051);
   line(p,-b*.73,p+bend*.37,-b*.73-.11,col,.055);
   circle(p+bend*.37,-b*.73-.11,.029,n?'#a1fcd4':'#ffe19f');
  }
  circle(a+bend,-b,.048,n?'#82ffe3':'#ffdb94');
 }
 oval(0,0,.786,.036,n?'#65ffc9a8':'#ffd6a69b');c.restore();
}
function fish(x,y,s,t){
 place(x,y,s,s,t);
 oval(0,0,.78,.38,linear(0,-.42,0,.39,'#26d9ea','#1b88b7','#ffedaf'));
 poly([.53,0,1,-.39,1.17,.35],'#54f4ee');
 poly([-.15,0,.544,-.61,.447,-.121],'#befff4');
 circle(-.39,-.035,.085,'#222346');c.restore();
}
function rain(a,f){
 const count=quiet?38:145;
 alpha(f);
 rect(0,0,w,h,linear(0,0,0,h,'#0d173caa','#31134542','#142357a3'));
 for(let i=0;i<count;i++){
  const p=(i*.732+.24*sin(i*986)+1+time*(.48+.1*(i%6)))%1;
  const x=w*((.381966*i-p*.23+2)%1),y=h*p,l=u*(.031+.037*sin(i*36)**2);
  line(x,y,x-l*.44,y+l,i%3?'#cafaff70':'#7ebdff94',1+(i%3)*.32);
 }
 if(g.coat){
  place(a.x,a.y,a.s,a.s,a.bank);
  c.beginPath();c.arc(0,.19,1.16,PI*1.09,PI*1.95);
  stroke(g.seal?'#a9ffffb8':'#a9ffff4a',.023);
  if(g.shimmer>0)circle(0,0,1.12+.77*(1-g.shimmer),'#97ffff33','#d2ffffaa',.034*g.shimmer);
  for(let i=0;i<6;i++){
   const d=PI*(1.12+.123*i),z=(time*2.6+i*.61)%1;
   const x=cos(d)*(1.15+z*.28),y=.19+sin(d)*(1.15+z*.31);
   star(x,y,.081*(1-z),'#defaff');
  }
  c.restore();
 }
 alpha(1);
}
function rainbow(y,f){
 const r=min(w*.404,h*.633);
 for(let i=0;i<7;i++){
  alpha(.43*f);
  c.beginPath();c.arc(w*.5,y,r*(1-i*.041),PI,TAU);
  stroke(['#fd7487','#ffb96d','#fffb9e','#91ffb2','#83e9ff','#888dff','#ed8bff'][i],r*.045);
 }
 alpha(1);
}
function scenery(id,a,amount){
 if(amount<=.001)return;
 const t=time;
 const tint={rise:'#5847b7',shoals:'#ffae63',garden:'#ff849e',kite:'#ff8587',glass:'#4278bd',tide:'#00bfab',squall:'#262154',bow:'#ffdeaa',home:'#512fa8'}[id];
 if(tint){
  alpha(amount);rect(0,0,w,h,linear(0,0,0,h,tint+'27',tint+'0b',tint+'48'));alpha(1);
 }
 if(id==='rain')rain(a,amount);
 if(id==='bow')rainbow(a.horizon+.105*h,amount);
 if(id==='squall'){
  alpha(amount*.44);rect(0,0,w,h,'#312066');alpha(1);
  if(mode==='fly'&&g.level.boss){
   const hit=sin(g.back*PI);
   const boss=world?gateProjection(a,rivalPosition()):null;
   const x=boss?.x??w/2+u*(.05*cos(time*2)-.262*g.turn);
   const y=boss?.y??h*.268+u*(.014*sin(3*t)-.045*hit);
   const puff=abs(g.wind);
   if(!quiet&&puff>.13){
    // The source of the push moves upwind, then blows across the channel.
    for(let i=0;i<4;i++){
     const p=(t*1.39+i*.25)%1;
     const dx=Math.sign(g.wind)*u*(.44+.108*cos(i*13));
     const dy=u*(.29+.11*sin(i*32));
     const X=x+dx*p*p,Y=y+u*.023+dy*(2*p-p*p);
     alpha(sin(PI*p)*puff*.7);
     c.beginPath();c.moveTo(X,Y);
     c.quadraticCurveTo(X-.14*dx*p,Y-.14*dy*(1-p),X-.26*dx*p,Y-.29*dy*(1-p));
     stroke('#bcf5ff',2.5);
     oval(X,Y,.014*u,.005*u,'#ffedab',p*5);
    }
    alpha(1);
   }
   if(!world&&g.level.boss==='cloud')gustFace(x,y,u*(.096+.011*hit),t,puff,g.charge,g.back>.18&&g.back<.6);
   else if(!world)animal(g.level.boss,x,y,u*(.082+.01*hit),t,hit,-.27*g.turn+.27*hit);
   if(g.back>0){
    const p=1-g.back;
    const xx=mix(w*.5+g.replyX*a.sx*.38,x,p),yy=mix(flightY(g.replyAlt),y,p);
    token('pin',xx,yy,u*.11,3);
    for(let i=0;i<8;i++)star(xx+u*.07*cos(7*i+p*4),yy+u*.07*sin(7*i+p*4),.007*u,'#fff690',i);
   }
  }
 }
 if(id==='home'&&world)return;
 if(id==='rise'||id==='bow'||id==='home'){
  for(let i=0;i<55;i++){
   const p=(i*.35+g.road*.0031)%1,x=(.5+.48*sin(i*346))*w;
   const y=(.18+.7*p)*h+.035*u*sin(t+i);
   alpha(sin(p*PI)*amount);
   if(id==='home'){
    place(x,y,u*(.004+.018*p**2));
    glow(0,0,2.47,'#ffc5646b');oval(0,0,.61,.79,'#ffbc63');
    rect(-.4,-.51,.8,.99,'#ffef9f');rect(-.32,.68,.64,.22,'#a24463');c.restore();
   }else star(x,y,u*.0057*(1+.56*cos(i+2*t)),'#fff4b0');
  }
  alpha(1);
 }
 if(id==='home'&&mode==='fly'&&g.id===id){
  const f=ramp(2,13,g.t);
  alpha(f);mother(w*.5+.195*u,a.horizon+.07*u,.085*u,t,0);alpha(1)
 }
 if(id==='shoals'||id==='tide'){
  for(let i=0;i<8;i++){
   const f=(t*.39+i*.381)%1,x=w*(.175+.65*(i%2))+(f-.5)*u*.28;
   const y=h*(.65+.058*(i%5))-.131*u*sin(PI*f);
   alpha(amount*sin(PI*f));
   if(id==='shoals')fish(x,y,.040*u,t*.15+f*2);
   else circle(x,y,.017*u,'#86ffff31','#c2fffbb5',1.1);
  }
  alpha(1);
 }
 if(!['garden','mills','shoals','tide','glass','kite'].includes(id))return;
 for(let i=9;i>=0;i--){
  const z=(i*13-(g.road%130)+130)%130;
  const side=i%2?-1:1;
  const offset=sin(76*i+1.49);
  const {x,y,k}=project(a,{x:side*(10.8+offset*1.93),alt:-.51/heightUnits,z:g.dist+z});
  const s=u*k*(.572+.15*offset);
  alpha(ramp(108,22,z)*ramp(.1,5,z)*amount);
  if(id==='garden'||id==='mills')floatingIsland(x,y-u*(.111+.092*cos(i*53))-.028*u*sin(t+i),s*.69,id,t,i);
  if(id==='glass')spire(x,y,s,side,t,i);
  if(id==='kite')kite(x,y-u*(.21+.15*cos(i+t)),s*.42,t,i);
  if(id==='shoals'||id==='tide')coral(x,y,s*.686,id==='tide',i);
 }
 alpha(1);
}
function biome(a){
 const f=smooth(g.blend);
 if(world){
  const l=g.level;
  if(l.biome==='rain'||l.weather==='rain')rain(a,.61);
  else if(g.gale>.2)rain(a,.484*g.gale);
  if(l.biome==='bow'||l.weather==='bow')rainbow(a.horizon+.107*h,.74);
  if(l.boss)scenery('squall',a,.43);
  if(l.biome==='home'&&g.id==='home')scenery('home',a,.58);
  if(mode==='fly')windTrails(a);
  return;
 }
 cloudSea(a);
 const {biome,weather,boss}=g.level;
 if(g.prevBiome!==biome)scenery(g.prevBiome,a,1-f);
 if(g.prevWeather&&g.prevWeather!==weather)scenery(g.prevWeather,a,(1-f)*.61);
 scenery(biome,a,g.prevBiome===biome?1:f);
 if(weather&&weather!==biome)scenery(weather,a,.61*(g.prevWeather===weather?1:f));
 if(boss&&biome!=='squall')scenery('squall',a,.56);
 if(mode==='fly')windTrails(a);
}
function wake(a){
 const f=ramp(.2,.045,g.alt)*(g.bay?ramp(0,3,g.coast.speed):1);
 for(const d of [-1,1]){
  const x=a.x+d*a.s*.69,y=a.y+.2*a.s;
  alpha(.79*f);
  if(!world)poly([x,y,x+d*.29*u,y+.29*u,x+d*.24*u,y+.28*u],linear(0,y,0,y+u*.29,'#fffcec','#7cecff00'));
  if(!quiet)for(let i=0;i<19;i++){
   const p=(i*.73+time*1.31)%1;
   alpha((1-p)*f);circle(x+d*u*(.22+.086*cos(i*9))*p,y+u*(.24*p-.093*sin(PI*p)*sin(45*i)**2),u*(.002+.004*sin(5*i)**2),'#b0fcff');
  }
 }
 alpha(1);
}
