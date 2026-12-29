// The same parcel can be stolen, passed between friends and finally put
// to work. Nothing about a reward depends on watching the animation.
const letterScenes={arrival:6.7,theft:6,challenge:4.7,truce:6.4,request:5.6,deliver:6.8,returnGift:5.2,restored:8.5};
Object.assign(sceneLength,letterScenes);
function dispatchScene(a,t,id){
 const l=g.level,book=books[l.b],hero=l.hero,rival=book.rival;
 const x=w*.5,y=h*.564,s=min(u,w*.91);
 const q=ramp(0,1.27,t),arrive=ramp(.17,2,t),lift=sin(PI*arrive);
 const end=sceneLength[id],leave=ramp(end-1.37,end,t);
 const success=['deliver','restored','truce','returnGift'].includes(id);
 const relic=l.side?l.task:book.relic;
 const gift=tasks[relic][1]||relic;
 const jump=ramp(1.81,3.86,t);
 const happy=ramp(3.43,4.13,t);
 const X=mix(x-.173*s,x-.243*s,jump),Y=y+.065*s;
 const friendX=x+.179*s,friendY=y+.022*s-.019*s*sin(2.95*t);
 const px=mix(a.x,X,q),py=mix(a.y,Y,q);
 if(id==='arrival'||id==='request'){
  const request=id==='request',left=x-.21*s,midY=y-.032*s;
  const lost=ramp(.9,2.77,t);
  if(!request){
   const dx=mix(x+.19*s,x-.74*s,lost);
   const dy=y-(.141+.083*sin(PI*lost))*s;
   animal(rival,dx,dy,.078*s,time,0,-.25);
   parcel(relic,mix(friendX,dx,ramp(.4,1.3,t)),dy+.074*s,.044*s);
   for(let j=0;j<8;j++)star(dx+s*(.124+.036*j),dy+sin(time*3+j)*.024*s,.007*s,'#ffef92');
  }else if(relic==='egg'){
   ripples(friendX,friendY+s*.138,s*.13,time,g.N);
   parcel('nest',friendX,friendY+s*.116,s*.054);
  }else if(relic==='feather'||relic==='pin'){
   kite(friendX+.143*s,y-.13*s,s*.081,time,l.b);
   for(let j=-1;j<=1;j++)line(friendX-.098*s,friendY+j*.045*s,friendX+.129*s,friendY+(.06+j*.041)*s,'#ffda98',1.6);
  }
  animal(hero,friendX,friendY,s*.103,time,0,.09*sin(3*t));
  planeArt(mix(px,left,arrive),mix(py,midY,arrive)-lift*s*.07,s*.113,.22);
  const f=ramp(request?.17:2.36,request?1:3,t)*ramp(end,end-.64,t);
  if(f>0){
   const bx=x+.021*s,by=y-.181*s;
   alpha(f);
   circle(bx,by,s*.105,'#221c4ac7','#fff2ca',1.9);
   circle(bx+.082*s,by+.087*s,s*.015,'#fff5cf');
   circle(bx+.108*s,by+.107*s,s*.009,'#fff5cf');
   parcel(gift,bx,by,s*.079);alpha(1);
  }
 }else if(id==='theft'||id==='challenge'){
  const f=ramp(1.03,3.47,t);
  const ax=x+(.208-.34*f)*s,ay=y-s*(.17+.072*sin(f*PI));
  animal(hero,friendX,friendY+s*.054,s*.075,time,0,.16);
  planeArt(px-.049*s*sin(f*PI),py,.117*s,-.37*sin(PI*f));
  animal(rival,ax,ay,.109*s,time,0,-.193);
  if(id==='theft')parcel(relic,mix(friendX,ax,f),mix(friendY-.077*s,ay+.109*s,f),.057*s);
  else token('pin',ax,ay+s*.142,s*.092,-1);
  for(let j=0;j<12;j++){
   const p=(j*.431+t*.74)%1;
   alpha(.69*sin(PI*p));const xx=ax+s*.481*p,yy=ay+s*(.073+.049*cos(17*j));
   line(xx,yy,xx-.08*s,yy-.01*s,'#fff6da',2);alpha(1);
  }
 }else if(success){
  const finale=id==='restored',peace=id==='truce';
  let recipient=peace?rival:hero;
  const dx=mix(px+.018*s,friendX-.058*s,jump),dy=mix(py-.12*s,friendY-.069*s,jump)-sin(PI*jump)*s*.179;
  if(finale){
   rainbow(h*.681,arrive);
   animal(rival,x-.009*s,y-.198*s,s*.084,time,happy,-.064);
   if(l.b===actTwo-1){
    for(let i=0;i<5;i++)animal(['fox','seal','moth','rabbit','bee'][i],x+s*(i-2)*.157,y+s*(.203+.014*sin(time*3+i)),.045*s,time,1);
   }
  }
  if(peace)animal(hero,x-.247*s,y-.156*s,s*.071,time,happy);
  const sway=sin(jump*PI);
  planeArt(px,py-.04*s*sway,s*.119,.19-.33*sway);
  animal(recipient,friendX,friendY-s*.07*sway,s*.104,time,happy,-.097);
  if(happy<1){
   alpha(1-happy);parcel(peace?'pin':gift,dx,dy,.057*s);alpha(1);
  }
  if(happy>0){
   const item=tasks[relic][0];
   if(peace)hearts(friendX,friendY-s*.141,.028*s,(t-3.12)/3);
   else if(relic==='egg')animal('puffin',friendX-.126*s,friendY+.064*s,.047*s*happy,time,1);
   else if(relic==='bloom')for(let i=0;i<7;i++)
    parcel('bloom',x+s*(i-3)*.113,y+s*(.151+.02*cos(i)),.046*s*happy);
   else if(relic==='note'||relic==='lamp'){
    for(let i=0;i<9;i++){
     const z=(i*.143+t*.28)%1;
     alpha(sin(PI*z)*happy);
     parcel(item,friendX+s*.26*sin(31*i),friendY-s*(.04+.322*z),s*.033);
    }
    alpha(1);
   }else if(relic==='key'){
    for(let i=0;i<5;i++)animal('bee',x+s*(.149-.09*i),y-s*(.19+.037*sin(i+t*4)),s*.027*happy,time,1);
   }else if(relic==='feather')kite(x+s*.27,y-s*(.109+.11*happy),s*.084,time,l.b);
   else if(relic==='shell')ripples(friendX,friendY+.097*s,s*.192,time,g.N);
   else parcel(item,x,y-.136*s,.062*s*happy);
   if(!peace)hearts(friendX,friendY-s*.123,.023*s,(t-3.53)/3.1);
   for(let j=0;j<20;j++){
    const p=(j*.373+t*.242)%1;
    star(x+s*.381*cos(j*14),y+s*(.16-.52*p),s*.011*sin(p*PI),'#ffeba1',t+j);
   }
  }
 }
 if(!quiet&&leave>0){alpha(leave*.115);rect(0,0,w,h,'#fff4c8');alpha(1)}
}
function letterScore(was,t){
 const l=g.level,mark=x=>was<x&&t>=x;
 if(mark(.44))phrase((l.b%4)-2);
 if(mark(1.64))chirp();
 if(mark(2.29))tone(4,.11,1.47,0,l.side?1.38:.68,.18);
 if(mark(3.71)){
  bell(7+l.b%4);
  if(['deliver','restored','truce','returnGift'].includes(g.scene))phrase(3);
 }
 if(mark(5.65)&&g.scene==='restored')whaleCall();
}
