const atlas=$('#atlas'),bookMenu=$('#bookName'),ports=$('#ports');
const albumKey='sunwake-stamps-v1',album=new Set();
try{
 const saved=JSON.parse(localStorage.getItem(albumKey));
 if(Array.isArray(saved))for(const id of saved)if(chapters[id]?.serial)album.add(id);
}catch{}
function stamp(l){
 if(!l.serial||album.has(l.id))return;
 album.add(l.id);
 try{localStorage.setItem(albumKey,JSON.stringify([...album]))}catch{}
}
function visitStop(id){
 const l=chapters[id];
 // Enter upstream of the first landmark. Resume still uses the saved road.
 start({id,x:0,road:0,alt:.34,coat:l.b>0||l.s>4,owl:album.has('kite'),turtle:album.has('tide')},true);
}
function picture(el,fn){
 const old=c;
 c=el.getContext('2d');
 try{c.clearRect(0,0,el.width,el.height);fn()}finally{c=old}
}
function cover(book,target=$('#skyline')){
 const ink=book.color,r=random(book.index+77771);
 picture(target,()=>{
  rect(0,0,1200,194,linear(0,0,0,194,'#33285800',ink+'88'));
  glow(600,172,230,ink+'dc');
  circle(600,148,96,linear(0,51,0,185,'#fff6c0',ink));
  for(let i=0;i<44;i++)star(r()*1200,10+r()*150,1+6*r(),'#fff6dcaa');
  for(let j=0;j<3;j++){
   c.beginPath();c.moveTo(0,200);
   for(let x=0;x<=1200;x+=10)c.lineTo(x,142+20*j+16*sin(.017*x+j+book.index)+12*sin(x*.0123+j)+8*sin(x*.042));
   c.lineTo(1200,200);fill(['#55386d8c','#49366c','#28234d'][j]);
  }
  c.save();c.setLineDash([5,13]);c.beginPath();c.moveTo(224,96);c.bezierCurveTo(345,-33,425,204,600,92);stroke('#fff6c9cb',4);c.restore();
  place(600,96,3.45,3.45,-.34);
  shape('M-21 -7L25 -10L-8 13L-9 2Z','#fff8df');shape('M-9 2L25 -10L-13 10Z','#e76860');c.restore();
  animal(book.hero,178,94,68,1.3,1,.13);
  place(1022,96,-1,1);animal(book.rival,0,0,64,1.6,0,-.16);c.restore();
 });
}
function showBook(i,chosen){
 const book=books[(i+books.length)%books.length];
 bookMenu.value=book.index;$('#bookHeading').textContent=book.name;
 $('#bookIndex').textContent='Chapter '+(book.index+1)+' of '+books.length+'  ▾';
 cover(book);
 ports.replaceChildren();
 function highlight(l){
  for(const button of ports.children)button.setAttribute('aria-pressed',button.dataset.port===l.id);
  $('#portInfo').textContent=(l.side?'Quest ':'Flight ')+l.serial+'  ·  '+crew[l.hero][0]+(album.has(l.id)?'  ✓':'');
  $('#selected').textContent=l.name;
  $('#visit').onclick=()=>visitStop(l.id);
 }
 for(const id of [...book.ids,...book.quests]){
  const l=chapters[id],el=document.createElement('button');
  el.dataset.port=id;
  el.title=(l.side?'Quest ':'Flight ')+l.serial+' · '+l.name+' · '+crew[l.hero][0]+(album.has(id)?' · Complete':'');
  el.setAttribute('aria-label',el.title);
  if(l.side){
   const icon=document.createElement('canvas');
   icon.width=112;icon.height=80;
   picture(icon,()=>animal(l.hero,56,41,l.hero==='pip'?27:32,1.42,.2));
   el.className='quest';el.append(icon);
  }else el.textContent=l.serial;
  if(album.has(id))el.classList.add('stamped');
  el.onclick=()=>highlight(l);ports.append(el);
 }
 highlight(chapters[chosen||book.ids.find(id=>!album.has(id))||book.ids[0]]);
}
function openAtlas(){
 const history=pathHistory(false,false).length+pathHistory(true,false).length;
 $('#atlasPaths').hidden=!history;
 paused=true;controls.reset(!!g.bay);cancelAnimationFrame(frame);volume(false);
 $('#journeyFlight').textContent=checkpoint?'Resume Act I':'Fly Act I';
 $('#actTwo').textContent=readJournal(birdKey)?'Resume Act II':'Fly Act II';
 const id=(mode==='home'||g.id==='free'||g.bay?checkpoint?.id:g.id)||'harbor';
 const count=ids=>ids.filter(id=>album.has(id)).length+' / '+ids.length;
 $('#stamps').textContent=count(mainIds)+' flights   ·   '+count(questIds)+' quests';
 showBook(chapters[id].b,id);
 atlas.showModal();
}
function closeBook(){
 atlas.close();
 if(!panel.open)unfreeze();
}
for(const b of books)bookMenu.add(new Option((b.index===actTwo?'Act II · ':'')+b.name,b.index));
bookMenu.onchange=()=>showBook(+bookMenu.value);
$('#nextBook').onclick=()=>showBook(+bookMenu.value+1);
$('#backBook').onclick=()=>showBook(+bookMenu.value-1);
$('#atlasButton').onclick=openAtlas;
$('#closeBook').onclick=closeBook;
$('#endless').onclick=freeFlight;
$('#stormRun').onclick=()=>start({id:'harbor',part:1,road:130,x:1.65,alt:.24},true);
$('#journeyFlight').onclick=()=>start(checkpoint);
$('#actTwo').onclick=()=>{
 const p=readJournal(birdKey);
 start(p?.migration?p:{id:azure.ids[0],road:0,migration:true,alt:.381,coat:true});
};
atlas.addEventListener('cancel',e=>{e.preventDefault();closeBook()});
