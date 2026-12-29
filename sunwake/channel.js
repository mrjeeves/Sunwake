// Coordinates use distance down the channel and signed distance across it.
// A station is the same place in the world from every viewpoint.
const radius=1.23,heightUnits=6.35,depthUnits=.68;
function channel(s,b=0){
 const p=b*1.6487;
 const a=s*.047+p+.31*sin(.012*s+p),v=s*.021-.211*sin(.041*s+p)+p*.71;
 const x=8.95*cos(a)+6.28*cos(v)+2.1*cos(.073*s+p*3.441);
 const dx=-8.95*sin(a)*(.047+.00372*cos(.012*s+p))
          -6.28*sin(v)*(.021-.008651*cos(.041*s+p))-.1533*sin(.073*s+p*3.441);
 const angle=atan2(dx,1);
 return {s,x,angle,c:cos(angle),sine:sin(angle)};
}
function station(s,lateral=0,b=0){
 const f=channel(s,b);
 return {x:f.x+lateral*f.c,z:-s+lateral*f.sine,angle:f.angle};
}
function chase(dt){
 // The controls can change direction immediately. The camera has its own
 // slower, critically damped suspension and never moves the islands.
 const follow=(key,vel,target,hz)=>{
  const v=g[vel]||0,err=(g[key]??target)-target,k=(v+hz*err)*dt,decay=exp(-hz*dt);
  g[key]=target+(err+k)*decay;
  g[vel]=(v-hz*k)*decay;
 };
 follow('followX','velocityX',g.x*.43,quiet?4.5:6.8);
 follow('followAlt','velocityAlt',g.alt,7.25);
 follow('sway','velocityBank',g.roll,4.5);
}
function viewFrame(a){
 const b=g.level?.b||0,road=g.road*depthUnits;
 const frame=channel(road,b);
 const D=.866025404*h/a.sx;
 const curve=channel(road+7,b).angle-channel(road-7,b).angle;
 const bank=quiet?0:clamp(-.102*curve-.027*(g.sway||0),-.053,.053)*(1-a.home);
 const cs=cos(bank),sn=sin(bank);
 const amount=mode==='landing'||mode==='meet'?0:1-a.home;
 const viewX=mix(.62*g.x,clamp(g.followX??0,g.x-3.15,g.x+3.15),amount);
 const high=.51+heightUnits*g.alt;
 const viewY=high+(a.y-a.horizon)/a.sx+amount*clamp(((g.followAlt??g.alt)-g.alt)*2.52,-.58,.58);
 const px=(a.x-.5*w)/a.sx+g.x*.62;
 const cx=px-viewX,cy=high-viewY;
 a.x=w*.5+(cs*cx+sn*cy)*a.sx;
 a.y=a.horizon-(cs*cy-sn*cx)*a.sx;
 a.bank+=clamp(.58*curve,-.161,.161)*amount;
 a.path={b,road,frame,D,bank,cs,sn,viewX,viewY,high,px};
 return a;
}
function gatePlace(a,obj,sign=1){
 // The painted title shoreline is drawn before a level is selected.
 const b=g.level?.b||0,road=g.road*depthUnits;
 const at=road+(obj.z-g.dist)*depthUnits;
 const pt=station(at,sign*obj.x,b);
 pt.y=.51+heightUnits*obj.alt;
 return pt;
}
function atFlight(a,x,alt){
 return gateProjection(a,{x,alt,z:g.dist});
}
function gateProjection(a,obj){
 const {frame:f,D,cs,sn,viewX,viewY,boom=D,dip=0}=a.path;
 const gate=gatePlace(a,obj);
 const dx=gate.x-f.x,dz=gate.z+f.s;
 const z=f.sine*dx-f.c*dz+boom,v=gate.y-viewY;
 const depth=z*cos(dip)-v*sin(dip)-D;
 const x=dx*f.c+dz*f.sine-viewX,y=v*cos(dip)+z*sin(dip);
 const k=D/max(1,D+depth);
 return {x:w*.5+(cs*x+sn*y)*a.sx*k,y:a.horizon-(cs*y-sn*x)*a.sx*k,
  r:a.sx*radius*k,k,depth};
}
