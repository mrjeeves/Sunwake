// All the little faces share a blink but have their own wing and fin rhythms.
function eye(x,y,r,happy=false){
 if(happy||(!quiet&&time%4.9>4.76)){
  c.beginPath();c.arc(x,y+r*.36,r,.11*PI+PI,1.89*PI);stroke('#262141',r*.53);
 }else{
  oval(x,y,r,r*1.17,'#252443');
  circle(x-r*.27,y-r*.39,r*.42,'#fffde6');circle(x+r*.42,y+r*.3,r*.19,'#91f2ff');
 }
}
function owl(x,y,s,t,joy=0){animal('owl',x,y,s,t,joy)}
function turtle(x,y,s,t,joy=0){animal('turtle',x,y,s,t,joy)}
function mother(x,y,s,t,joy=0){animal('mother',x,y,s,t,joy)}
function memoryBubble(x,y,s,f){
 const bx=clamp(x+s*1.09,s,w-s);
 alpha(f);circle(bx,y-s*.86,s*.89,'#312361ac','#fff2d5',1.65);
 circle(x+.24*s,y+.1*s,s*.096,'#fffde3');circle(x+.414*s,y-.14*s,s*.143,'#fffde3');
 mother(bx-.058*s,y-s*.87,s*.554,time,.71);
 littleHeart(bx+s*.22,y-1.31*s,s*.117);alpha(1);
}
function companions(a){
 if(g.owl)owl(max(u*.09,a.x-.188*u),a.y+.033*u+sin(time*3)*u*.014,.042*u,time,g.joy*1.83);
 if(g.turtle){
  const high=ramp(.26,.78,g.alt);
  const y=mix(a.y+u*.153,h*.87,high);
  if(high>.16)circle(a.x,y,u*.054,'#5bfeff33','#bafcffb8',1.5);
  turtle(a.x,y,u*.04,time,g.joy*1.4);
 }
}
function gustFace(x,y,s,t,puff,cleared,smile,pink=false){
 place(x,y,s,s,quiet?0:.057*sin(2*t)+puff*.054);
 const cream=pink?linear(0,-1,0,.84,'#ffdec0','#ff929a','#ec6083','#ac416b'):
  linear(0,-1,0,.84,'#fff5cd','#d0e7fd','#ac9be9','#7660b2');
 const silk=pink?'#287686':'#584c96',gold='#ffd274',ivory='#fff4d9';
 shape('M-.53 .59Q-.988 .964 -1.455 .545Q-1.193 1.09 -.757 .818L-1.205 1.078Q-.704 1.099 -.376 .803Z',silk,gold,.024);
 oval(0,.664,.824,.215,silk);stroke(gold,.043);
 for(const d of [-1,1]){
  place(0,0,d,1);
  shape('M.71 -.329Q1.04 -.886 1.426 -1.032Q1.41 -.751 1.197 -.564Q1.416 -.78 1.573 -.776Q1.546 -.552 1.312 -.381Q1.592 -.571 1.754 -.537Q1.61 -.145 1.153 -.032Z',ivory,gold,.042);
  c.restore();
 }
 const outline='M-1.12 .494C-1.86 .495 -1.892 -.379 -1.139 -.397Q-1.055 -.933 -.532 -.833C-.613 -1.405 .247 -1.357 .463 -.846Q1.026 -.956 1.146 -.396C1.894 -.414 1.934 .474 1.16 .47Q.842 .894 .45 .633Q0 .822 -.413 .636Q-.863 .867 -1.12 .494Z';
 shape(outline,cream,ivory,.036);
 for(const d of [-1,1]){
  place(0,0,d,1);
  shape('M1.011 .083C1.142 -.197 1.436 -.083 1.347 .104Q1.264 .211 1.209 .113',null,ivory,.035);
  oval(.608,.108,.174+.039*puff,.095,'#fc8597');
  circle(.708,.075,.021,ivory);
  eye(.354,-.066,.135,smile||puff>.76);
  shape('M.231 -.34 Q.342 -.413 .461 -.352',null,'#5c355d',.031);
  c.restore();
 }
 if(!smile)oval(0,.128,.093+.025*puff,.076+.062*puff,'#40223e');
 else shape('M-.121 .1Q0 .266 .121 .1',null,'#443373',.042);
 circle(0,.746,.165,'#ac392c',gold,.043);star(0,.746,.131,ivory,0,.46);
 star(.604,-.564,.206,gold,0,.42);star(.764,-.717,.076,ivory);
 for(let i=cleared;i<3;i++){
  const x=(i-1)*.22,y=-.06+sin(t*6+i)*.037;
  star(x,y,.18,'#ff9c47',t*.62+i,.68,9);
  star(x,y,.147,'#fff1a5',t*.62+i,.71,9);
  circle(x,y,.068,'#ffb33d');
 }
 c.restore();
}
function token(kind,x,y,r,spin=0){
 if(!['skim','pin','amber','feather','shell'].includes(kind)){
  parcel(kind,x,y,r*.61);return;
 }
 place(x,y,r,r);
 if(kind==='skim'){
  for(let i=0;i<2;i++){
   place(0,i*.192-.06);
   shape('M-.47 -.07Q-.24 -.252 0 -.07T.47 -.07',null,'#caffff',.074);c.restore();
  }
 }else if(kind==='pin'){
  c.rotate(time*(spin||1)*3.76);
  for(let i=0;i<4;i++){
   shape('M0 0Q-.172 -.25 -.492 -.525L.08 -.587L.256 -.277Z',i%2?'#59e4dd':'#ff8497','#fff7bd',.028);
   c.rotate(PI/2);
  }
  circle(0,0,.11,'#fffed4');
 }else if(kind==='amber'){
  shape('M0 -.598C-.092 -.35 -.403 -.114 -.403 .13A.403 .403 0 1 0 .403 .13Q.398 -.085 0 -.598Z',linear(0,-.6,0,.56,'#fffead','#ffab33','#ee6047'),'#fff8ce',.044);
  oval(-.2,.106,.066,.128,'#fff3b9',.54);
 }else if(kind==='feather'){
  shape('M-.31 .33Q-.624 -.55 .49 -.62Q.588 -.157 .147 .04L.344 .04Q.15 .397 -.31 .33Z','#ffb777','#fff4bb',.044);
  line(-.42,.54,.28,-.339,'#fffbd8',.06);
 }else if(kind==='shell'){
  shape('M0 .44Q-.811 .127 -.418 -.223Q-.49 -.49 -.181 -.365Q0 -.659 .184 -.365Q.496 -.485 .423 -.203Q.842 .11 0 .44Z','#ff95b3','#fff4d7',.047);
  for(let i=-1;i<=1;i++)line(0,.36,i*.31,-.22,'#fff4dc',.037);
 }
 c.restore();
}
