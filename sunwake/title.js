// The menu camera glides just above the starting inlet. Keep the menu's
// clock and framing independent of the saved flight and the tea close-up.
const titleTargets={plane:null,train:[]};
function titleFlight(a){
 const t=quiet?0:time,wide=ramp(.62,1.56,w/h);
 titleTargets.train.length=0;
 if(world){
  const drift=sin(t*.194),swell=sin(t*.269);
  const angle=mix(.032,-.066,wide)+(.018+.027*wide)*drift;
  const x=bayHome.x+.74*sin(t*.26),s=bayHome.s+2.3*sin(t*.218);
  const high=bayHome.y+2.67+.64*swell;
  a.x=w*.5-u*(.026+.064*wide)+u*.027*drift;
  // Let the sun clear the wordmark in portrait. On a short phone,
  // leave a strip of open water between the tail and Start.
  a.horizon=h*mix(.556,.505,wide);
  a.y-=u*.047*ramp(462,315,h);
  a.s*=1-.074*ramp(416,318,h);
  a.bank+=.078*cos(t*.33);
  Object.assign(a.path,{high,viewY:high+(a.y-a.horizon)/a.sx,px:(a.x-w*.5)/a.sx,
   road:s,frame:{x,s,c:cos(angle),sine:sin(angle),angle}});
 }
 titleTargets.plane=a;
 return a;
}
function coverTarget(x,y){
 const a=titleTargets.plane;
 if(!a||teaVisit)return;
 if(hypot((x-a.x)/1.32,y-a.y)<a.s*.88)return 'go';
 for(const car of titleTargets.train)if(hypot(x-car.x,y-car.y)<max(17,h*.024))return 'tea';
}
function canGreet(x,y){return !!coverTarget(x,y)}
function greet(x,y){
 const id=coverTarget(x,y);
 if(id)$('#'+id).click();
}
