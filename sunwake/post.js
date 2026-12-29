// The map, quest drawer and storybook share two poses of the actual cast.
// Bake with qa/friends.cjs --bake. No extra WebGL contexts on the phone.
const faceIndex=['fox','rabbit','otter','cat','panda','bat','bee','moth','turtle','squid','owl','kiri','puffin','rook','seal','pip','cloud','mother'];
function animal(id,x,y,s,t=time,happy=0,bank=0,flip=1){
 const page=booksOfPaint[5],i=faceIndex.indexOf(id);
 if(!s)return;
 const drift=quiet?0:.049*sin(t*2.86);
 const scale=(i>=10&&i<=13?3.13:2.81)*s;
 place(x,y,flip,1,bank+drift);
 if(i>=0&&page?.naturalWidth){
  const cell=page.naturalWidth/6;
  c.drawImage(page,cell*(i%6),cell*(floor(i/6)+(happy>.71?3:0)),cell,cell,-scale*.5,-scale*.5,scale,scale);
 }else star(0,0,s*.72,'#ffde89');
 c.restore();
}
function parcel(kind,x,y,s,t=time){
 place(x,y,s,s);c.lineCap='round';c.lineJoin='round';
 const gold='#ffd674',milk='#fffbe1',peach='#ff8969',night='#64395f';
 if(kind==='lamp'||kind==='flame'){
  if(kind==='lamp'){
   rect(-.56,-.55,1.12,1.12,'#354675');rect(-.484,-.44,.968,.89,'#ffae53');
   poly([-.763,-.411,0,-.96,.763,-.411],peach,milk,.06);rect(-.642,.507,1.284,.18,gold);
  }
  const a=kind==='lamp'?.55:1;
  c.scale(a,a);
  shape('M0 .717C-1.12 .595 -.338 -.359 -.063 -.943Q-.012 -.16 .373 -.339Q.972 .559 0 .717Z',gold,milk,.067);
  oval(0,.319,.242,.326,milk);
 }else if(kind==='drop'){
  shape('M0 -.939C-.145 -.512 -.64 -.117 -.64 .148A.64 .64 0 1 0 .64 .148Q.62 -.107 0 -.939Z','#37ccef',milk,.081);
  oval(-.24,.125,.097,.225,milk,.36);
 }else if(kind==='bloom'){
  for(let i=0;i<6;i++){oval(0,.49,.295,.438,'#ff88ad');c.rotate(PI/3)}
  circle(0,0,.381,gold,milk,.084);
 }else if(kind==='key'){
  circle(-.27,-.31,.403,null,gold,.221);line(0,.01,.68,.71,gold,.22);line(.629,.6,.823,.394,gold,.204);
  circle(-.27,-.31,.278,null,milk,.052);
 }else if(kind==='lock'){
  circle(0,-.27,.445,null,milk,.173);
  rect(-.653,-.193,1.306,.91,gold);circle(0,.067,.158,night);rect(-.1,.073,.2,.38,night);
 }else if(kind==='cargo'||kind==='mail'){
  if(kind==='mail'){line(0,-.1,0,.84,night,.183);circle(0,-.241,.818,'#5dcbe2',milk,.053);c.translate(0,-.18);c.scale(.69,.69)}
  rect(-.864,-.584,1.728,1.163,milk);
  poly([-.86,-.58,.86,-.58,0,.18],'#ffe4b4',peach,.053);littleHeart(0,.093,.213);
 }else if(kind==='egg'||kind==='nest'){
  oval(0,-.02,.566,.78,'#fff0b7');
  circle(-.168,-.18,.146,'#ffae72');circle(.17,.169,.139,'#ffae72');
  if(kind==='nest'){
   shape('M-.936 .002Q0 .421 .936 .002Q.864 .819 0 .766Q-.847 .789 -.936 .002Z','#bc5c41',gold,.087);
   line(-.692,.425,.481,.258,gold,.089);
  }
 }else if(kind==='note'){
  line(.461,-.65,.461,.255,milk,.17);line(-.335,-.476,-.335,.523,milk,.17);line(-.335,-.555,.461,-.73,milk,.26);
  oval(-.545,.523,.341,.263,gold,-.55);oval(.253,.295,.341,.263,gold,-.55);
 }else if(['shell','pin','feather','amber'].includes(kind))token(kind,0,0,1.47,1);
 else star(0,0,.838,milk,.42,.45,5);
 c.restore();
}
function allyPower(leg){
 if(!leg.hero||!leg.b&&!leg.side)return '';
 const id=leg.hero;
 return ['rabbit','moth','bee','bat','puffin'].includes(id)?'guide':
  ['pip','seal','turtle','otter','squid'].includes(id)?'wave':
  ['cloud','owl','rook'].includes(id)?'wind':'guard';
}
