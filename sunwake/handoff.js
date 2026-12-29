// The longer arcs end with a playable hand-off. Horizontal position and
// altitude follow the same steering conventions as the rest of the flight.
const vigils={
 0:[['pip',-2.48,.04]],
 2:[['seal',-2.5,.2],['bat',.19,.46],['seal',2.34,.74]],
 4:[['panda',2.49,.73],['rabbit',-1.87,.43]],
 6:[['bee',-2.72,.22],['rabbit',1.98,.18]],
 9:[['puffin',2.44,.28],['puffin',-1.93,.69]],
 12:[['fox',-2.11,.44],['rook',1.94,.76]],
 14:[['bee',1.86,.23],['cloud',-2.28,.72],['bee',2.41,.17]],
 17:[['bat',1.99,.52],['seal',-2.49,.08]],
 20:[['turtle',-1.88,.08],['pip',2.26,.19]],
 21:[['owl',-2.4,.72],['puffin',2.37,.49]],
 23:[['rook',2.47,.61],['owl',-.53,.37],['pip',-2.51,.05]]
};
function roost(){return vigils[g.level.b][g.perch]}
function passGift(){
 const l=g.level,shots=vigils[l.b];
 if(!l.b){splash();beginScene('harborlight');return}
 const a=stage();scatter(a.x,a.y,'#ffefaa',28,.48*u);chirp();
 if(g.perch+1===shots.length){beginScene('restored');return}
 g.perch++;g.held=0;g.slow=.52;g.land=0;
}
function drawHandoff(a){
 const [who,x,alt]=roost(),book=books[g.level.b];
 const xx=w/2+a.sx*.38*x,yy=flightY(alt);
 const s=min(u*.084,w*.09);
 const friendY=yy-2.52*s;
 const fill=g.held;
 // The charged parcel peels away from the wing, then lands in their paws.
 const f=smooth(fill),bump=sin(f*PI);
 const dx=mix(a.x-s,a.x+(xx-a.x)*f,f),dy=mix(a.y+.41*s,friendY+.6*s,f)-.84*s*bump;
 glow(xx,yy,s*2.24,'#81fada80');
 circle(xx,yy,s*1.31,null,'#fff7d7aa',1.7);
 c.beginPath();c.arc(xx,yy,s*1.31,-PI/2,-PI/2+TAU*fill);stroke('#a1fff4',s*.133);
 const pulse=1+.047*sin(time*3.2);
 animal(who,xx,friendY-.244*s*bump,s*.85*pulse,time,fill,.138*sin(time));
 parcel(tasks[book.relic][1]||book.relic,dx,dy,.48*s);
 for(let i=0;i<12;i++){
  const p=(i/12+g.summon*.42)%1;
  star(mix(a.x,xx,p),mix(a.y,yy,p),.067*s*sin(p*PI),'#fffcba',time*.5);
 }
 const row=vigils[g.level.b];
 for(let i=0;i<row.length;i++){
  const bx=w*.5+u*.069*(i-(row.length-1)*.5);
  if(i<g.perch)littleHeart(bx,.918*h,.019*u);
  else circle(bx,.918*h,.014*u,i===g.perch?'#ffdc68':'#251944ac','#ffe4a8',1.3);
 }
}
