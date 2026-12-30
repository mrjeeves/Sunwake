function compactFlight(){return body.classList.contains('twin')}
function slowSwitch(e){
 const gear=$('#drift'),on=!!e?.slow||rideRelaxed();
 gear.setAttribute('aria-checked',String(on));gear.setAttribute('aria-pressed',String(on));
 const name=g.bay?'Relax':'Glide';
 gear.title=rideRelaxed()?'Relax · Ride games use 30 m/s · Turn off Relax and games':name+' · '+(g.bay?.threadFlight?trailSlow:slowFlight)+' m/s · '+(on?'Switch to cruise':'Pauses Swoop');
 gear.setAttribute('aria-label',name);
 gear.querySelector('span').textContent=name;
}
function shortDistance(n){return n>=1000?(n/1000).toFixed(1)+' km':round(n)+' m'}
function edgeNote(text,opacity=1,bottom=false){
 if(!questRows.hidden)return;
 c.save();c.globalAlpha=opacity;
 const portrait=w<h;
 const cap=bottom?w-26:portrait?w-22:w-2*max(92,w*.185);
 c.font='bold 14px system-ui';c.textAlign='center';c.textBaseline='middle';
 const lines=[''];
 for(const word of text.split(' ')){
  const i=lines.length-1;
  if(c.measureText(lines[i]+' '+word).width>cap-22&&i===0)lines.push(word);
  else lines[i]+=(lines[i]?' ':'')+word;
 }
 const width=min(cap,max(...lines.map(l=>c.measureText(l).width))+24),height=lines.length*17+11;
 let top=bottom?h-(portrait?157:66)-height:portrait?max(127,h*.125):max(56,h*.15);
 // The portrait throttle, lamp and coach stack above the sticks. Keep
 // the whole touch target clear as the controls fold or the phone rotates.
 if(bottom){
  for(const selector of ['#flightActions','#drift','#wingmates','#tapCoach','#ridePlay']){
   const b=$(selector).getBoundingClientRect();
   if(b.height&&b.width&&b.left<(w+width)/2&&b.right>(w-width)/2&&b.top>h/2)
    top=min(top,b.top-height-12);
  }
 }
 if(!bottom&&!rideBrief.hidden&&!rideBrief.classList.contains('catchMode'))top=max(top,rideBrief.getBoundingClientRect().bottom+5);
 const x=w/2;
 c.beginPath();c.roundRect(x-width/2,top,width,height,14);fill('#101e3dde');
 c.fillStyle=bottom?'#ffe2a1':'#fffaef';
 lines.forEach((l,i)=>c.fillText(l,x,top+14+i*17,width-16));
 c.restore();return {left:x-width/2,right:x+width/2,top,bottom:top+height};
}
const trailNames=['Sunlight','Sea glass','Peach bloom','Wisteria','Northern lights','Sunbird','Opal','Lantern silk'];
const trailPaint=[[1,.936,.704],[.25,1,.9],[1,.46,.64],[.78,.57,1],[.45,.8,1],[1,.65,.2],[.64,1,.92],[1,.29,.106]];
const trailGoals=[0,1,3,6,10,15],opalTrail=trailNames.indexOf('Opal');
let fullAlbums=read('fullAlbums');
let trailIndex=clamp(read('wingTrail'),0,trailPaint.length-1)|0;
function trailMenu(){
 const n=read('totalSeals'),locked=i=>i===7?!read('lanternInk'):i===opalTrail?!fullAlbums:n<trailGoals[i];
 show(region.short,'Wing trails','<div class="wingList">✦ '+n+' seals across all zones<br>Earn seals for new colours. Complete one zone’s postcard set for the shifting Opal trail.</div>','Keep flying',resume,
  trailNames.map((title,i)=>[(i===trailIndex?'✓ ':'')+title+(locked(i)?' · '+(i===7?'Shop errand':i===opalTrail?'Postcards':trailGoals[i]):''),()=>{
   if(locked(i))return;
   trailIndex=i;save('wingTrail',i);bell(i+3);resume();
  }]));
 [...$('#options').children].forEach((el,i)=>{el.disabled=locked(i);el.style.borderBottom='3px solid rgb('+trailPaint[i].map(v=>round(v*255)).join(',')+')'});
}
function sealValue(v,step){
 const story=v.chains.find(t=>t.steps.includes(step));
 return story.steps.every(a=>a===step||questDone(v,a))?40:5+min(10,2*step.points.length);
}
function sealQuest(v,step){
 const chain=v.chains.find(t=>t.steps.includes(step));
 const total=chain.steps.length,done=chain.steps.filter(a=>questDone(v,a)).length;
 const prize=sealValue(v,step);
 v.log.seals=(v.log.seals||0)+1;
 const n=read('totalSeals')+1;save('totalSeals',n);
 const unlock=trailGoals.indexOf(n);
 if(unlock>0&&trailIndex<opalTrail){trailIndex=unlock;save('wingTrail',unlock)}
 g.score=v.log.spark+=prize;score();
 // Give reunions the whole screen before presenting their seal.
 const reveal=g.coast.age+(step===v.byId.home?3.6:0);
 if(v.say?.at===g.coast.age&&step!==v.byId.home)v.say.at+=3.05;
 v.prize={at:reveal,who:patron(v,step)||region.who,bonus:prize,
  title:done===total?chain.name+' complete':questName(v,step),
  label:unlock>0?trailNames[unlock]+' trail unlocked':done+' / '+total+'  ·  '+chain.name};
 g.joy=1.5;g.shimmer=1;v.stampAt=g.coast.age;
 bell(done===total?10:7);
 if(!quiet)questCurrent.animate?.([{filter:'brightness(1.8)'},{filter:'brightness(1)'}],{duration:900});
}
function hasPrize(v,e){return v.prize&&e.age>=v.prize.at&&e.age-v.prize.at<3.05}
function drawSeal(v,e){
 const p=v.prize,t=e.age-p.at,k=ramp(0,.23,t)*ramp(3.05,2.69,t);
 const width=min(317,w-26),x=w/2,y=compactFlight()?(h>w?142:80):h*.205;
 c.save();c.translate(x,y-(quiet?0:12*(1-k)));c.globalAlpha=k;
 const grad=c.createLinearGradient(-width/2,0,width/2,0);
 grad.addColorStop(0,'#25234bf5');grad.addColorStop(.8,'#192341f5');grad.addColorStop(1,'#542e50f5');
 c.beginPath();c.roundRect(-width/2,-26,width,52,24);fill(grad);stroke('#ffe4a3',1.5);
 c.save();c.translate(-width/2+25,0);
 for(let i=0;i<12;i++){c.rotate(PI/6);oval(0,-16,4,5,'#ffca69')}
 circle(0,0,16,'#ba494d','#fff4c1',1.3);star(0,0,11,'#ffe6a1',quiet?0:t*.4);c.restore();
 c.textAlign='left';c.textBaseline='middle';c.font='bold 15px system-ui';c.fillStyle='#fff7de';
 c.fillText(p.title,50-width/2,-9,width-119);
 c.fillStyle='#8df5da';c.font='bold 13px system-ui';c.fillText(p.label,50-width/2,10,width-80);
 c.fillStyle='#ffdf85';c.textAlign='right';c.font='bold 16px system-ui';c.fillText('+'+p.bonus+' ✦',width/2-14,-8);
 c.restore();
}
// Story cues and freely pinned places share one marker slot.
function questSky(v,e,a,caption){
 if(hasPrize(v,e)){drawSeal(v,e);return}
 if(v.firefly)return drawFirefly(v.firefly,a,e,caption);
 const exploring=v.pin?.folio!=null;
 if(!questRows.hidden||!exploring&&(!v.quest||localGuide(v)!==questTarget(v))||v.trainView||e.coach||v.reunion&&e.age-v.reunion<4)return;
 const target=exploring?v.pin:questTarget(v),p=bayPoint(v,target),q=world.locate(p);
 const d=hypot(e.x-p.x,e.y-p.y,e.s-p.s),mobile=compactFlight();
 const m=metres(d),course=courseTo(p,e),f=course.dir-controls.look.orbit;
 const angle=atan2(sin(f),cos(f));
 const diff=p.y-e.y,alt=abs(diff)<1.25?'':diff>0?' ↑':' ↓';
 const visit=visitTarget(v,target);
 const label=(visit?(returning(v,target)?'↩ ':'! ')+giverName(v,target)+' · ':'◆ ')+course.name+' '+shortDistance(m)+alt;
 if(mobile&&!exploring&&focusCard.line.textContent!==label)focusCard.line.textContent=label;
 if(d<4.6||!Number.isFinite(q.x+q.y)||visit&&d<=32&&q.depth>0&&q.x>22&&q.x<w-22&&q.y>60&&q.y<h*.8)return;
 const inset=mobile?23:34;
 const minY=h*.25,maxY=h*.74;
 const off=q.depth<.01||q.x<inset||q.x>w-inset||q.y<minY||q.y>maxY;
 let x=clamp(q.x,inset,w-inset),y=clamp(q.y,minY,maxY);
 if(q.depth<=0){x=angle<0?inset:w-inset;y=h*.48}
 if(off&&x===inset)y=clamp(y,h*.32,h*.61);
 if(off&&x===w-inset)y=clamp(y,max(87,h*.31),h*.61);
 if(!off)y-=16;
 c.save();c.translate(x,y);c.globalAlpha=ramp(4.6,9.2,d);
 if(c.globalAlpha>.15)markFlightTarget(target,x,y,16,16);
 const pulse=quiet?0:sin(time*3.1);
 glow(0,0,21+2*pulse,'#ffcf517a');
 if(off){
  c.save();c.rotate(q.depth<0?Math.sign(angle)*PI/2:atan2(q.x-x,y-q.y));
  shape('M0 -13L10 6 0 2 -10 6Z','#ffda64','#633343',2);c.restore();
 }else{
  c.translate(0,pulse*2);
  shape('M0 -13 10 0 0 13 -10 0Z','#ffcb62','#5a3042',2);
  shape('M0 -8 6 0 0 8 -6 0Z','#783859','#fffbe4',1.5);
  star(0,0,4,'#fff4b7',0,.45);
 }
 if(!mobile&&d>10&&(!caption||y>h*.18+49)){
  c.font='bold 14px system-ui';c.textBaseline='middle';c.textAlign='center';
  const text=shortDistance(m)+alt,span=c.measureText(text).width+14;
  const tx=clamp(x,span*.5+4,w-span*.5-4)-x;
  if(c.globalAlpha>.15)markFlightTarget(target,x+tx,y-29,span/2,11);
  c.beginPath();c.roundRect(tx-span/2,-40,span,22,10);fill('#132341e0');c.fillStyle='#ffe397';c.fillText(text,tx,-29);
 }
 c.restore();
}
