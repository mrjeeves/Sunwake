// Picture captions give the short, skippable shots a cause and an outcome.
function speech(){
 const l=g.level,hero=l.hero||'pip',who=crew[hero][0],book=books[l.b],rival=crew[book.rival][0];
 const page=g.visit/sceneLength[g.scene]>.505?1:0;
 const text={
  song:['Pip hears Mama calling!','Her song leaves a blue trail.'],
  bluster:['The wind is sweeping Pip away!','Lean into it to lead him back.'],
  adrift:['Pearl is caught in the reef!','Tow her along Mama’s trail.'],
  together:['The last knot came loose!','Pearl wants to swim with you.'],
  fold:['A storm swept Pip away from Mama.','A little paper plane heard his call.'],
  meet:['Pip is looking for Mama.','Will you take him home?'],
  snag:['Oona is tangled in the kite strings!','Gather three feathers to free her.'],
  owl:['Oona is free!','She can soften the wind for you.'],
  net:['Moss is caught in a fishing net.','Skim for shells to cut him loose.'],
  turtle:['Moss can swim again!','Skim low for a second chance.'],
  coat:['The amber melts into your wings.','The rain can’t soak you now.'],
  sneeze:['Nimbus is about to sneeze!','Lean into the wind to calm him.'],
  clear:['The sneezing has stopped.','A rainbow points the way home.'],
  harborlight:['Pip sees a familiar star…','Home at last.'],
  arrival:[who+' has been waiting for you.',book.name+' needs help.'],
  theft:[rival+' snatched the treasure!','Help '+who+' catch up.'],
  challenge:[rival+' is stirring up a gale.','Keep '+who+' in your wake.'],
  truce:[rival+' just needed a friend.','The sky is safe again.'],
  request:[who+' needs a hand.',tasks[l.task]?.[2]||l.name],
  returnGift:[who+' has the treasure back!','A little closer to home.'],
  deliver:['You made it just in time.',who+' is safe again.'],
  restored:['One last delivery for '+who+'.',book.name+' is glowing again.'],
  ambush:['Kiri is guarding her nest.','Dodge her dives through the gold.'],
  dare:['Kiri wants a rematch.','This time, it’s a race!'],
  raceStart:['Keep up with Kiri!','Boost when she pulls ahead.'],
  invite:['You earned a place in the flock.','Join Kiri or fly the coast.'],
  assembly:['There’s a space for you.','Hold the open spot in the V.'],
  coast:['Stay near the flock.','Meet Kiri at the falls.'],
  rejoin:['The flock found you!','One little bird is still missing.'],
  fledge:['The littlest bird takes flight.','A paper plane belongs here too.']
 };
 const speaker=({adrift:'seal',together:'seal',snag:'owl',owl:'owl',net:'turtle',turtle:'turtle',sneeze:'cloud',ambush:'kiri',dare:'kiri',raceStart:'kiri',invite:'kiri',challenge:book.rival,theft:book.rival})[g.scene]||hero;
 return [speaker,text[g.scene]?.[page]||l.name];
}
function trialHelp(item){
 if(isDodge(item))return 'Steer '+(item.x<0?'left':'right')+' into the turquoise lane. The red wall blocks every height. Hold your side until it passes.';
 if(item.kind==='lee')return 'Steer against the wind. Hold inside the blue stream to fill the heart.';
 return 'Follow the moving ribbon. Stay inside until the heart fills to bring your friend to safety.';
}
let callWrap;
function messageBand(who,msg,y,style='story',progress=null,opacity=1){
 const S=clamp(u*.071,43,65),font=clamp(S*.351,15,22);
 c.save();
 c.font=(style==='story'?'bold ':'700 ')+font+'px system-ui';
 let width=min(w-22,c.measureText(msg).width+S*1.53),x=w/2-width*.5;
 let lines;
 if(g.bay&&style==='story'&&y<h*.5){
  // Keep long calls legible on a phone, clear of both the dial and the plane.
  const right=$('#chart').getBoundingClientRect().left-9;
  const tracker=questHud.getBoundingClientRect();
  const left=max(tracker.right,$('#location').getBoundingClientRect().right)+9;
  const room=w>h?max(160,right-left):w-22;
  if(width>room||c.measureText(msg).width>room-S*1.36){
   if(callWrap?.msg!==msg||callWrap.font!==font){
    const words=msg.split(' ');
    let best=Infinity;
    for(let i=1;i<words.length;i++){
     const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ');
     const widest=max(c.measureText(a).width,c.measureText(b).width);
     if(widest<best){best=widest;lines=[a,b]}
    }
    callWrap={msg,font,best,lines};
   }
   lines=callWrap.lines;
   width=min(room,callWrap.best+1.53*S);x=(w-width)/2;
  }
  if(w>h)x=clamp(x,left,right-width);
  else if(tracker.right>x-6)y=max(y,tracker.bottom+S*.55+6);
 }
 if(mode==='fly'&&world){
  // Keep instructions clear of the map, wrapped tools and the two thumbs.
  if(y<h*.5){
   const chart=$('#chart').getBoundingClientRect(),nav=$('header nav').getBoundingClientRect();
   if(x+width>chart.left-6)y=max(y,(g.bay?$('#miniZoom').getBoundingClientRect().bottom:chart.bottom)+S*.5+8);
    if(g.bay){
     const pos=$('#location').getBoundingClientRect();
     if(pos.right>x-6)y=max(y,pos.bottom+S*.5+6);
     if(!rideBrief.hidden&&!rideBrief.classList.contains('catchMode'))y=max(y,rideBrief.getBoundingClientRect().bottom+S*.5+6);
    }
   if(x+width>nav.left-6)y=max(y,nav.bottom+S*.5+8);
  }else{
   for(const sel of ['#flightActions','#dash','#joystick']){
    const box=$(sel).getBoundingClientRect();
    if(box.width&&box.right>x-8&&box.left<x+width+8)y=min(y,box.top-S*.5-9);
   }
  }
 }
 c.globalAlpha=clamp(opacity);
 const tone=style==='alert'?'#ff967e':style==='story'?'#ffe5a6':'#82fff3';
 c.shadowColor='#1d0f4566';c.shadowBlur=14;
 c.beginPath();c.roundRect(x,y-S*.455,width,S*.91,S*.455);
 fill(linear(x,y,x+width,y,'#1e2053ed','#161436d9'));stroke(tone,1.4);
 c.shadowBlur=0;
 const X=x+S*.46;
 circle(X,y,S*.526,'#28234d',tone,2.1);
 if(who==='left'||who==='right'){
  turnArrow(X,y,who==='left'?-1:1,S*.321);
 }else if(who==='safe'){
  place(X,y,S*.33);c.lineCap='round';c.lineJoin='round';
  shape('M-.61 .033L-.136 .497L.66 -.463',null,'#81ffca',.27);
  c.restore();
 }else if(who==='zap'){
  place(X,y,S*.347);
  shape('M.1 -1L-.69 .1H-.15L-.35 1L.78 -.226H.158L.47 -1Z','#ffb461','#fff7ce',.059);
  c.restore();
 }else if(who==='star')star(X,y,S*.359,'#ffe398',.15,.48,5);
 else if(who==='heart')littleHeart(X,y,S*.353);
 else if(who.startsWith('@'))token(who.slice(1),X,y,S*.604);
 else animal(who,X-(who==='pip'?S*.086:0),y,S*(who==='pip'?.31:.372),time,g.joy);
 c.fillStyle='#fff6df';c.textBaseline='middle';c.textAlign='center';
 const labelX=x+width*.5+S*.329;
 if(lines)lines.forEach((str,i)=>c.fillText(str,labelX,y+(i-.5)*font*1.1,width-1.36*S));
 else c.fillText(msg,labelX,y-(progress!==null?S*.071:0),width-1.36*S);
 if(progress!==null){
  const a=x+1.113*S,b=x+width-S*.411;
  c.lineCap='round';
  line(a,y+.246*S,b,y+.246*S,'#c7e2ff50',5);
  line(a,y+.246*S,mix(a,b,progress),y+.246*S,progress===1?'#ffd764':tone,5);
  littleHeart(b,y+.217*S,S*.135);
 }
 c.restore();
 return {left:x-5,top:y-S*.55,right:x+width,bottom:y+S*.55};
}
function turnArrow(x,y,dir,size){
 place(x,y,dir*size,size);
 const d='M-1.2 -.21H-.12V-.57Q-.12 -.73 .03 -.63L.98 -.11Q1.18 0 .98 .11L.03 .63Q-.12 .73 -.12 .57V.21H-1.2L-1.04 0Z';
 c.lineJoin='round';
 shape(d,'#3df1d3','#122441',.27);
 shape(d,linear(0,-.6,0,.5,'#f4ffda','#72ffe6','#10d6b4'),'#fffedc',.089);
 c.restore();
}
function promptTurn(a,dir,safe,what,y){
 const side=dir<0?'LEFT':'RIGHT';
 const verb=controls.input==='touch'?'Slide':controls.input==='mouse'?'Move':'Steer';
 if(!safe){
  // Keep steering horizontal even on sharp bends where the far end
  // of the runway appears on the opposite side of the horizon.
  const bob=quiet?0:.5+.5*sin(time*6.8),size=clamp(u*.066,26,53);
  const x=clamp(a.x+dir*(a.s*1.05+size*(1.44+.33*bob)),size*1.43,w-size*1.43);
  turnArrow(x,a.y+.014*u,dir,size);
 }
 const clear=nextItem().kind==='swoop'?'Clear!  Gold for +1':'Safe!  Hold here';
 messageBand(safe?'safe':dir<0?'left':'right',safe?clear:what+'!  '+verb+' '+side,y,'current');
}
function showDanger(a,o,q,y){
 const dir=Math.sign(o.x),safe=dodgeSafe(o);
 const hazard=project(a,{...o,x:dangerX(o)}),r=hazard.r*o.width/radius;
 const t=quiet?0:time;
 c.save();c.lineCap='round';c.lineJoin='round';
 if(!world){
  rect(hazard.x-r,0,r*2,h,'#ff345952');
  for(const d of [-1,1])line(hazard.x+d*r,0,hazard.x+d*r,h,'#ff976c',4);
  gustFace(hazard.x,hazard.y,r*.646,t,1,0,false);
  const aim=atFlight(a,o.x,g.alt);
  poly([aim.x-a.sx*2,h,aim.x+a.sx*2,h,hazard.x+dir*r*2.4,hazard.y,hazard.x+dir*r,hazard.y],'#39ffd557');
 }
 // This X belongs to the threat, while the direction belongs to the
 // pilot. Never draw the steering cue on the object to be avoided.
 const s=clamp(r*.246,13,29),X=hazard.x,Y=max(y+42,hazard.y-r*.79-s);
 c.globalAlpha=ramp(1,.955,q);
 glow(X,Y,2.2*s,'#ff2649a8');
 place(X,Y,s);
 shape('M-.38 -1H.38L1 -.38V.38L.38 1H-.38L-1 .38V-.38Z','#bd2049','#ffe5cc',.12);
 shape('M-.38 -.38L.38 .38M-.38 .38L.38 -.38',null,'#fff6de',.23);
 c.restore();
 c.globalAlpha=1;
 const b=a.buddy;
 if(b&&g.t>o.begin+.69){
  const f=ramp(.69,1.04,g.t-o.begin),extent=min(34,u*.052);
  c.globalAlpha=f;
  if(!quiet)for(let j=0;j<6;j++){
   const p=(t*.79+j/6)%1,xx=b.x+(p-.5)*extent*2.28;
   star(xx,b.y+extent*(1.24+.13*cos(p*TAU)),sin(p*PI)*extent*.246,'#adfff1',.24);
  }
 }
 c.restore();
 promptTurn(a,dir,safe,o.kind==='bolt'?'Lightning':'Thorns',y);
}
function showCurrent(a,item,q){
 const hero=g.level.pearl?'seal':g.level.hero||'pip';
 if(!world){
  for(let i=29;i>=0;i--){
   const f=clamp(q+i*.013);
   const pt=project(a,{x:lane(item,f),alt:item.alt,z:g.dist+i*1.42});
   oval(pt.x,pt.y+pt.r*.41,pt.r*.96,pt.r*.21,'#58fff440');
  }
 }
 const X=clamp(atFlight(a,lane(item,q),g.alt).x,20,w-20),Y=a.y+a.s*.692;
 if(!item.inside&&!runReady(item)){
  const D=Math.sign(X-a.x),sz=clamp(.046*u,17,36);
  const dx=clamp(a.x+D*(a.s+sz*1.57),sz*1.4,w-sz*1.4);
  turnArrow(dx,Y-a.s*.54,D,sz);
 }
 const pct=clamp(item.held/item.required),left=item.wind>0;
 const off=!item.inside&&pct<1;
 const text=pct===1?'Heart full!':off?(X<a.x?'← Back into blue':'Back into blue →'):
  item.kind==='lee'?(left?'← Lean left against the wind':'Lean right against the wind →'):
  g.level.pearl?'Tow Pearl · '+(g.rescues+1)+' of 2':'Stay in blue to fill the heart';
 messageBand(hero,text,h*.851,'current',pct);
}
function storyArt(a){
 const y=w<650?max(87,h*.135):h<475?58:min(h*.14,106);
 if(inScene()){
  const t=g.visit,len=sceneLength[g.scene];
  messageBand(...speech(),y,'story',null,ramp(.04,.396,t)*ramp(len,len-.245,t));
  return;
 }
 if(mode==='landing'){
  messageBand(g.level.hero,g.level.b?'Stay beside each friend':'Skim beside Mama',y,'story');return;
 }
 if(mode!=='fly')return;
 const o=nextItem();if(!o)return;
 const lesson=g.level.lesson;
 const q=clamp((g.t-g.last.at)/(o.at-g.last.at));
 if(isDodge(o)){
  showDanger(a,o,q,y);
 }else if(o.kind==='swoop'){
  promptTurn(a,Math.sign(o.x),!atRisk(o),'Kiri dives',y);
 }else if(isRun(o)){
  showCurrent(a,o,q);
  if(o.again)messageBand('heart','Try again · Fill the heart',y,'story',null,ramp(.49,.37,q));
  else if(o.kind==='lee'&&q<.32)messageBand('cloud',o.wind>0?'Gust from the left':'Gust from the right',y,'story',null,ramp(.32,.24,q));
  else if(o.rehearse&&q<.31)messageBand('pip','Follow Mama’s song',y,'story',null,ramp(.31,.22,q));
 }else if(o.kind==='fork'){
  const duo=pathInfo({id:g.id});
  messageBand(duo[1][0],g.level.crossing?'Pearl needs help! Go after her?':duo[0][1]+' or '+duo[1][1]+'?',y);
 }else if(g.success>0){
  const msg=lesson==='lightning'?'We made it past the cloud!':g.level.pearl?(g.savedPearl?'Pearl is free!':'One more pull!'):
   lesson==='wake'?'Mama sounds closer!':lesson==='wind'?'Pip is back on course!':'Safe in your wake!';
  messageBand(lesson==='lightning'?'pip':'star',msg,y,'story',null,ramp(0,.48,g.success));
 }
 else if(g.level.goal&&g.t>.21&&g.t<4.76)messageBand('@'+(g.level.pickup||g.level.goal),tasks[g.level.pattern][2],y,'story',null,ramp(.21,.49,g.t)*ramp(4.76,4.37,g.t));
 else{
  const cue=(who,msg,from,to)=>{
   if(g.t>from&&g.t<to)messageBand(who,msg,y,'story',null,ramp(from,from+.31,g.t)*ramp(to,to-.38,g.t));
  };
  if(g.id==='harbor'&&!g.part)cue('pip','Follow solid gold to find Pip',3,7.5);
  if(lesson==='lightning')cue('pip','Storm cloud ahead! Follow me!',4.25,7.47);
  if(lesson==='cross')cue('pip','More clouds! Watch my scarf.',.05,2.49);
  if(lesson==='thorns')cue('pip','Thorn pods! Avoid the red.',.45,4.91);
  if(g.id==='rise'&&!g.part)cue('star','Catch 3 stars to mend a heart',3.51,7.91);
  if(g.id==='shoals'&&!g.part)cue('pip','Follow Pip down to skim',3.82,7.83);
  if(g.id==='shoals'&&g.part===3)cue('pip','Twin rings! Pick either one.',.12,4.02);
  if(g.id==='mills'&&!g.part)cue('@pin','Fly through the pinwheels',.48,4.37);
 }
}

// Two linked shots. Mama's call travels down the inlet and leaves a
// luminous wake. The next shot repeats its framing so the gust is legible.
function lessonShot(a,t,wind){
 const centre=w*.5,len=sceneLength[g.scene],exit=ramp(len-1.09,len,t);
 const rise=wind?1:ramp(2.23,3.93,t),drift=wind?ramp(.81,2.47,t):0;
 const bank=wind?ramp(2.61,4.2,t):rise;
 const shove=drift-bank,turn=sin(PI*bank),reach=rise*(1-exit);
 const sourceX=centre-.128*u,sourceY=h*.389;
 const bend=p=>centre+u*(-.128+.14*p+.116*sin(p*PI*1.79)*sin(p*PI));
 const low=mix(sourceY,h*.89,rise),dy=h*.89-sourceY;
 c.save();c.lineJoin='round';c.lineCap='round';
 if(!wind){
  for(let j=0;j<4;j++){
   const k=clamp((t-.32-.39*j)/2.94),r=u*(.035+.31*k);
   c.globalAlpha=sin(PI*k)*.76;
   c.beginPath();c.ellipse(sourceX,sourceY+.047*u*k,r,r*.142,0,0,TAU);
   stroke('#8afff7',.0036*u);
  }
 }
 c.globalAlpha=reach;
 if(reach>0){
  if(world)a.song={rise,reach,bend,sourceY,dy};
  else{
   c.beginPath();
   for(const side of [-1,1]){
    for(let i=0;i<=66;i++){
     const p=(side===1?1-i/66:i/66)*rise;
     c.lineTo(bend(p)+side*u*(.012+.157*p*p),sourceY+p*dy);
    }
   }
   fill(linear(0,sourceY,0,low,'#f4ffe5a6','#29efee95','#03fbe800'));
   stroke('#acfffe',.0041*u);
  }
  for(let i=0;i<44;i++){
   const p=((t*.439+i*.38196)%1)*rise;
   const x=bend(p)+sin(i*71)*u*.151*p*p;
   if(p>.54)continue;
   const y=sourceY+p*dy;
   star(x,y,u*(.004+.012*p)*sin(PI*p),'#fff9cf',i+t);
  }
 }
 c.globalAlpha=wind?reach:ramp(.19,1.13,t)*(1-exit);
 glow(sourceX,sourceY,u*.177,'#77ffffce');
 star(sourceX,sourceY,u*(.044+.007*sin(5*t)),'#fffabf',.15,.35,5);
 c.restore();
 const flyX=mix(centre+u*((wind?-.045:-.196+.155*rise)+shove*.246),a.x,exit);
 const flyY=mix(h*.695+u*(.013*sin(3.4*t)-.062*turn),a.y,exit);
 const flap=.056*sin(2.6*t),tilt=mix(flap+(wind?.39*sin(PI*drift)-.67*turn:.32*turn),a.bank,exit);
 const px=mix(centre+u*((wind?.18:.159)+shove*.127-.04*turn),a.x+.208*u,exit);
 const py=mix(h*.56+u*(.027*cos(t*3.25)-.069*turn-.099*shove),a.y+.032*u,exit);
 const r=mix(u*(wind?.097:.123-.041*rise),u*.05,exit);
 const s=mix(u*.121,a.s,exit),joy=bank*(1-exit);
 if(world){
  a.pup=[px,py,r,.97+.14*bank,.127+tilt,.092,joy,1.09,-1];
  a.paper=[flyX,flyY,s,tilt];
 }else{
  pip(px,py,r/69,time,tilt,joy);planeArt(flyX,flyY,s,tilt);
 }
 if(!wind&&t<3)memoryBubble(px-.061*u,py-u*.154,.11*u,ramp(.41,1.12,t)*ramp(2.99,2.39,t));
 if(wind){
  const breeze=drift*(1-exit);
  for(let i=0;i<26;i++){
   const p=(t*.561+.68*i)%1;
   const x=mix(-.05*w,w*1.14,p),y=h*(.22+.637*(.387*i%1))+.037*u*sin(9*p+i);
   if(abs(y-py)<r*.94&&abs(x-px-u*.108)<r*2.6)continue;
   c.save();c.globalAlpha=sin(p*PI)*breeze;
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-u*.079,y+.013*u,x-.218*u,y+.008*u*cos(11*p));stroke('#efffff',u*.0037);
   if(i%3===0)oval(x,y,.018*u,.007*u,'#ffdb88',13*p);
   c.restore();
  }
  if(t>2.46&&t<4.33)turnArrow(flyX-u*(.242+.046*bank),flyY,-1,u*.071*sin(PI*(t-2.46)/1.87));
 }
 if(joy>.08)littleHeart(px-.058*u,py-r*1.33,.032*u*joy);
}
function pearl(a,x,y,s,angle,happy){
 if(world)a.pearl={x,y,s,angle,happy};
 else animal('seal',x,y,s,time,happy,angle);
}
function towPearl(a){
 const o=nextItem(),tow=o?.kind==='tow';
 const freed=g.savedPearl;
 const x=max(.086*u,a.x-.211*u),y=min(h*.776,a.y+.095*u+.012*u*sin(time*4.1));
 if(!freed){
  c.save();c.lineCap='round';c.beginPath();c.moveTo(a.x-a.s*.21,a.y+a.s*.341);
  c.quadraticCurveTo((x+a.x)*.5,y+u*.039,x+u*.035,y+u*.016);
  stroke('#4622448a',5);stroke(tow&&o.inside?'#83fff7':'#ffde92',2.15);
  c.restore();
 }
 pearl(a,x,y,.069*u,.15*sin(time*3.62),freed?.9:g.joy);
}
function pearlShot(a,t,safe){
 const r=u*.156,exit=safe?ramp(.77,2.45,t):0;
 const x=.5*w+r*(safe?.963:.64),y=h*.548+r*(.086*sin(t*3.42)-1.03*sin(exit*PI));
 const X=w*.5-r*(1.349-.237*sin(t*1.4)),Y=h*.582+.132*r*sin(3.6*t);
 if(world)a.pup=[X,Y,r*.879,1.166,-.134,.041,safe?1:0,1.12,1];
 else pip(X,Y,r/76,time,-.16,safe?1:0);
 pearl(a,x,y,r,-.178+.373*sin(t*2.76),exit);
 ripples(x,h*.726,r*1.68,time,g.N);
 const strength=safe?1-ramp(.43,1.771,t):1;
 if(strength>.001){
  c.save();c.globalAlpha=strength;
  for(let j=0;j<3;j++){
   const R=(1.162+(1-strength)*.95)*r,bend=.18*sin(2.25*t+j);
   const px=x+(j-1)*(1-strength)*r*2.3,py=h*.542+r*(.16*sin(t*3.42)+.051*j);
   c.beginPath();c.ellipse(px,py,R,R*(.695+.095*j),bend+j*PI/3,0,TAU);stroke('#401b49',5);stroke('#fc777e',2.4);
   for(let i=0;i<9;i++){
    const a=i*TAU/9,v=a+bend+j*PI/3;
    const dx=cos(a)*R,dy=sin(a)*R*(.695+.095*j),q=bend+j*PI/3;
    star(px+dx*cos(q)-dy*sin(q),py+dx*sin(q)+dy*cos(q),r*.137,'#ffba8a',v,.32);
   }
  }
  c.restore();
 }
 if(safe){
  for(let j=0;j<14;j++){
   const q=(t*.31+j*.284)%1;
   star(x+cos(j*3.4)*r*(1+q*1.21),y-q*r*2.13,r*.123*sin(q*PI)*exit,'#ffe88c',q);
  }
  littleHeart(w*.5,h*.414,r*.387*exit);
 }else if(t>1.16){
  c.save();c.globalAlpha=ramp(1.15,1.72,t);
  circle(x+r*.836,y-r*1.04,r*.327,'#9f2649','#ffe4af',2);
  c.fillStyle='#fff1ce';c.font='bold '+.49*r+'px system-ui';
  c.textAlign='center';c.fillText('!',x+r*.836,y-r*.862);c.restore();
 }
}
