function plane(x,y,s,bank,t,starred,home=0){
 // Hinges at the keel. Foreshorten the far wing a little on a bank.
 place(x,y,s,s,bank);
 const nose=.68+home*.21, tail=.48+home*.08;
 const tip=home*.37;
 const wingTip=.12;
 c.lineJoin='round';
 for(const side of [-1,1]){
  const a=side*(1-.13*abs(bank)),e=side<0;
  const end=a+tip*.025,b=.33*a;
  const top=linear(0,-nose,b,.22,e?'#fffddd':'#fff9cd',e?'#fffdf5':'#ffe6ba',e?'#ffefdd':'#fdbd91');
  poly([tip,-nose,end,wingTip,b,.28,0,.15],top,'#fff5cf',.012);
  // Vermilion tips, parallel pinstripe and a pale reflected edge.
  for(const [lower,upper] of [[0,.22],[.269,.307]]){
   const j=lower,k=upper;
   poly([mix(end,b,j),mix(wingTip,.28,j),mix(end,tip,j*.72),mix(wingTip,-nose,j*.72),
    mix(end,tip,k*.72),mix(wingTip,-nose,k*.72),mix(end,b,k),mix(wingTip,.28,k)],
    e?'#ff6a4c':'#ef5043');
  }
  poly([tip,-nose,b,.28,a*.119,.17],linear(tip,-nose,0,.26,'#ffe4c4',e?'#d79fbc':'#fa945a'));
  poly([tip,-nose,a*.119,.17,0,tail],linear(0,-.6,0,tail,e?'#e4907e':'#a14464',e?'#ff6048':'#662345'));
  line(tip,-nose,end,wingTip,'#fffbdc',.014);
  line(tip,-nose,b,.28,'#fffae4',.009);
  star(end,wingTip,.035+.013*sin(4*t),'#fffef8');
  glow(end,wingTip,.113,'#fff4a7b0');
 }
 if(starred){
  const sy=-nose*.07;
  glow(tip*.37,sy,.32,'#ffdf5ee6');
  star(tip*.37,sy,.113,'#ffb02e',0,.44,5);
  star(tip*.37,sy,.08,'#fffdd5',0,.38,5);
 }
 c.restore();
}
function wingTrail(x,y,s,bank,t,turn,home,N){
 if(quiet)return;
 for(const side of [-1,1]){
  const a=side*(1-.13*abs(bank))+.009*home;
  const xx=x+s*(cos(bank)*a-sin(bank)*.12);
  const yy=y+s*(cos(bank)*.12+sin(bank)*a);
  const len=u*(.47+.25*home);
  const drift=u*(-.63*home+side*.19-turn*.4);
  const wid=u*(.006+.005*home);
  const col=N>.55?'#b8f9ff':'#fff3c0';
  c.beginPath();c.moveTo(xx,yy);
  c.bezierCurveTo(xx+drift*.32,yy+len*.32,xx+drift*.37,yy+len*.31,xx+drift,yy+len*.74);
  c.bezierCurveTo(xx+drift*.37+wid*2,yy+len*.31,xx+drift*.32+wid*1.4,yy+len*.32,xx,yy);
  fill(linear(0,yy,0,yy+len*.7,col+'ea',col+'72',col+'00'));
  for(let i=0;i<16;i++){
   const q=((i*.322+t*.83)%1);
   const xx2=xx+q*drift+sin(143*i+q*6)*q*u*.063;
   const yy2=yy+len*q*.77;
   alpha(1-q);star(xx2,yy2,(.002+cos(i*2)**8*.006)*u,col,t+i);
  }
  alpha(1);
 }
}
function pip(x,y,size,t,angle=0,happy=0,flip=1){
 animal('pip',x,y,68*size,t,happy,angle,flip);
}
function ripples(x,y,r,t,n){
 place(x,y,r,r*.18);
 oval(0,0,.92,.69,'#140d4052');
 for(let j=0;j<3;j++){
  const p=(j/3+t*.41)%1;
  alpha(.71*(1-p));
  c.beginPath();c.arc(0,0,.45+p,.07,PI*.94);
  stroke(n>.5?'#a3fffa':'#ffdeb3',.046);alpha(1);
 }
 c.restore();
}
function hoop(x,y,r,t,bright,N){
 place(x,y,r,r);
 circle(0,0,1,null,'#fff3ab40',.27);
 circle(0,0,1,null,'#ad4136',.132);
 circle(0,0,1,null,linear(0,-1,0,1,'#fff195','#ff9b25','#fff297'),.109);
 circle(0,0,1.005,null,'#fffde0',.046);
 if(bright){
  circle(0,0,1.124,null,'#fff2c8b5',.014);
  circle(0,0,.89,null,'#ffde9c99',.013);
 }
 for(let j=0;j<4;j++){
  poly([-.103,-1,0,-1.188,.103,-1,0,-.835],'#ffbc37','#fffbe0',.026);
  if(bright){
   glow(0,-1,.24,'#ffdf6ca2');
   star(0,-1,.073,'#fffde4');
  }
  c.rotate(PI/2);
 }
 star(0,0,.14+.033*sin(t*4),'#fff5b8');
 if(bright&&!quiet){
  c.rotate(t*.93);
  star(1,0,.161,'#ffffd3');
  star(-1,0,.09,'#fffce6');
 }
 c.restore();
}
