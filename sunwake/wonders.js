// Store the facet's position from edge to edge and root to tip in the
// same two bytes used by illustrated inlays. All facets stay in one batch.
function tideCrystal(b,x,y,z,r,h,leanX,leanZ,angle,shade=0){
 const facets=6,turn=TAU/facets;
 const colours=['#7768be','#409fbc','#3a83bc','#7589f6','#69deda','#559ddf'];
 const point=(i,t,radius)=>{
  const phase=angle+turn*i,R=r*radius*(1+.067*cos(phase*3+.7));
  return [x+leanX*t+R*cos(phase),y+h*t,z+leanZ*t+R*sin(phase)];
 };
 const crown=i=>.734+.061*sin(angle+turn*i+.41);
 const peak=point(0,1,0);
 for(let i=0;i<facets;i++){
  const a=crown(i),c=crown(i+1),tint=colours[(i+shade)%facets];
  const P=point(i,a,.765),Q=point(i+1,c,.765);
  b.inlay(point(i,0,1),point(i+1,0,1),Q,P,40,0,0,1,.738,tint);
  b.inlay(P,Q,peak,peak,40,0,.738,1,1,colours[(i+shade+2)%6]);
 }
}
// Oversized flowers, toadstool houses and frost formations. The same
// silhouettes echo the small plants and rock formations along each bank.
function wonders(T,b,light,group,spin,town,grove,book,y,r,onWalk){
 const {box,drum,tri,quad,stone}=b,type=book.landmark;
 const gold='#ffdc6a',wood='#553250',ivory='#ffe5c9',orange='#ff773e',jade='#268378',slate='#263553',coral=book.color;
 if(type==='ice'){
  for(let j=0;j<24;j++){
   const a=j*2.4,d=j===0?0:j<8?1.031:1.36+r()*.587;
   const x=cos(a)*d,z=sin(a)*d,h=j===0?7.787:j<8?2.694+r()*3.267:1.266+r()*1.303;
   const w=j===0?1.019:j<8?.587:.347;
   tideCrystal(b,x,y-.12,z,w,h+.12,x*.93+.12,z*.494-.08,a,j%6);
   if(j<8)b.ember(x*1.45,y+h*.58,z*1.23,h*.95,.85,book.index,1);
  }
  for(let j=0;j<27;j++){
   const a=j*2.399,r=2.39+.51*sin(j*15),h=.44+.49*(1+sin(j*74));
   if(onWalk(cos(a)*r,sin(a)*r,.67))continue;
   tideCrystal(b,cos(a)*r,y-.17,sin(a)*r,.178,h,.36*cos(a),.36*sin(a),a,j%6);
   if(j%3===0)grove.flowers(cos(a)*r,y,sin(a)*r,.54);
  }
 }else if(type==='mushroom'){
  for(let j=0;j<3;j++){
   const x=(j-1)*2.3,z=j===1?-.876:1.15,s=j===1?1.121:j?.531:.464;
   const p=(u,h,k)=>[x+s*u,y+s*h,z+s*k];
   const curve=h=>.22*sin(h*1.28+j)*sin(PI*h/3.45);
   const ring=(a,R,H)=>p(curve(H)+R*cos(a),H,R*sin(a));
   // Bent stems grow from a fluted foot. A rolled lip turns back
   // underneath the cap into the luminous radial gills.
   const rings=[[-.23,1.11],[.01,1.05],[.36,.88],[.95,.755],[1.58,.697],[1.99,.699],[2.36,.836],[2.62,1.025]];
   const n=j===1?36:24,step=TAU/n;
   const stalk=(a,k)=>ring(a,rings[k][1]+.05*sin(a*6+k*.32)/(1+k*.44),rings[k][0]);
   b.shell(n,rings.length-1);
   for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){
    const a=i*step;
    b.inlay(stalk(a,k),stalk(a,k+1),stalk(a+step,k+1),stalk(a+step,k),43,k/7,i/n,(k+1)/7,(i+1)/n,ivory);
   }
   const cap=j===1?(book.index%2?'#ba5786':'#c45763'):j===0?'#eb794f':'#7772db';
   const hood=(a,t)=>{
    const u=t*PI/2,e=cos(u),R=2.42*e*(1+.039*sin(3*a+j)+.021*cos(7*a+.6));
    const h=3.17+1.98*sin(u)+e*(.115*sin(4*a+j)+.067*cos(7*a)-.14*cos(a));
    return p(.29*t+R*cos(a),h,.12*t+R*sin(a));
   };
   const gill=(a,t)=>{
    const A=ring(a,.91,2.53),B=hood(a,0);
    return A.map((v,i)=>mix(v,B[i],t)-(i===1?s*.097*sin(t*PI):0));
   };
   b.shell(n,3);
   for(let k=0;k<3;k++)for(let i=0;i<n;i++){
    const a=i*step;
    b.inlay(gill(a,k/3),gill(a,(k+1)/3),gill(a+step,(k+1)/3),gill(a+step,k/3),42,k/3,i/n,(k+1)/3,(i+1)/n,gold);
   }
   b.shell(n,10);
   for(let k=0;k<10;k++)for(let i=0;i<n;i++){
    const a=i*step;
    b.inlay(hood(a,k/10),hood(a,(k+1)/10),hood(a+step,(k+1)/10),hood(a+step,k/10),41,k/10,i/n,(k+1)/10,(i+1)/n,cap);
   }
   for(let k=0;k<8;k++){
    const a=k*PI/4+.21;
    const A=gill(a,.73),B=A.slice();B[1]-=s*(.42+.13*cos(a*3));
    timber(b,A,B,s*.023,wood);
    drum(...B,.083*s,.164*s,.07*s,wood,8);
    const C=B.slice();C[1]-=.264*s;
    b.masonry(17);stone(...C,.117*s,.27*s,'#fff0ac',10);b.masonry(0);
    b.ember(...C,1.67*s,1.09,book.index,k%2);
    if(k%2===0){
     const at=(u,v,d)=>p(curve(1.69)+d*cos(a)-u*sin(a),1.69+v,d*sin(a)+u*cos(a));
     const rim=(q,R,d)=>at(R*cos(q),R*sin(q),d);
     for(let i=0;i<16;i++){
      const t=i*PI/8,T=t+PI/8;
      b.masonry(17);tri(at(0,0,.827),rim(t,.239,.827),rim(T,.239,.827),gold);b.masonry(0);
      timber(b,rim(t,.245,.836),rim(T,.245,.836),s*.07,wood);
     }
     for(let i=0;i<2;i++)timber(b,rim(PI*i*.5,.24,.85),rim(PI*i*.5+PI,.24,.85),s*.029,wood);
    }
   }
   // A pointed, bentwood porch beneath the cap.
   const door=(u,h,d)=>p(u+curve(.6),h,d);
   for(let k=0;k<9;k++){
    const point=(i,h)=>door((i/9-.5)*.78,h?(1.14-.31*pow(abs(i/4.5-1),2)):.01,1.072);
    b.masonry(19);quad(point(k,0),point(k,1),point(k+1,1),point(k+1,0),jade);b.masonry(0);
    timber(b,point(k,1),point(k+1,1),.081*s,wood);
   }
   for(const d of [-1,1])timber(b,door(d*.39,0,1.07),door(d*.39,.86,1.07),.087*s,wood);
   stone(...door(.187,.455,1.124),s*.055,s*.112,gold);
   for(let k=0;k<3;k++)drum(...p(0,-.16-k*.067,1.12+k*.24),s*(.47+.08*k),s*(.47+.08*k),.24*s,'#916772',12,0,0,.48);
   grove.flowers(...p(-.644,0,.957),s*.648);
  }
 }else if(type==='lily'||type==='flower'){
  const lily=type==='lily';
  for(let j=0;j<3;j++){
   const x=1.773*(j-1),z=j%2?-.392:.286,s=j===1?1:.574,h=s*(lily?1.496:4.653);
   drum(x,y-.121,z,s*.317,s*.106,h+.18,'#478846',10);
   const bloom=facets(T);
   function petal(a,len,w,bend,start,base,m){
    // Tangent and radial curvature are controlled separately so petals cup.
    function p(t,v){
     const R=start+t*len,L=w*(.094+Math.max(0,sin(t*PI))**.527)*v;
     return [s*(R*cos(a)-L*sin(a)),s*(m+t*bend+ .348*t*t-.116*sin(t*PI)+v*v*.17*sin(t*PI)),s*(R*sin(a)+L*cos(a))];
    }
    for(let k=0;k<6;k++)for(let i=-1;i<1;i++){
     const t=k/6,d=t+1/6;
     bloom.inlay(p(t,i),p(t,i+1),p(d,i+1),p(d,i),m<0?45:44,(i+1)/2,t,(i+2)/2,d,base);
    }
   }
   for(let i=0;i<7;i++)petal(i*2.399,1.916,.658,-.496,.128,'#177b70',-.716);
   for(let i=0;i<12;i++){
    petal(i*PI/6,2.166,.672,.389,.181,lily?'#cc3c83':'#e94734',0);
    petal(i*PI/6+.268,1.298,.525,1.268,.28,lily?'#e8669e':'#f37624',.092);
   }
   bloom.stone(0,-.12*s,0,.816*s,1.416*s,gold,14);
   for(let k=0;k<23;k++){
    const a=k*2.4,d=.195+.019*k,v=s*(1.333+r()*.331);
    bloom.drum(s*d*cos(a),.47*s,s*d*sin(a),.033*s,.024*s,v-.47*s,orange,5);
    bloom.stone(s*d*cos(a),v,s*d*sin(a),.103*s,.216*s,'#fff597',7);
   }
   const head=bloom.mesh(light.rock);head.position.set(x,y+h,z);
   group.add(head);spin.push([head,'nod',j*2.17]);
  }
 }else if(type==='balloon'){
  town.house(0,0,y,3.148);
  const bag=facets(T,false,true);
  letterBalloon(bag,['#a33443','#206671','#4c538c'][book.index%3]);
  const a=bag.mesh(light.rock);a.position.y=y+6.97;group.add(a);spin.push([a,'lift',a.position.y]);
 }else if(type==='orrery'){
  clockworkMoon(T,light,group,spin,b,0,y,.79,book.index===5?1:0);
 }else{
  // Shrine on the island approach to the lantern suspension bridge.
  for(let d of [-1,1]){
   drum(d*1.651,y-.153,0,.353,.21,4.982,'#eb4431',12);
   drum(d*1.651,y-.18,0,.422,.374,.91,wood,10);
   drum(d*1.651,y+.686,0,.38,.38,.161,gold,12);
   box(d*1.651,y+4.316,0,.753,.237,.939,wood);
   stone(d*2.39,y+3.183,0,.296,.731,orange,12);
   drum(d*2.39,y+3.846,0,.053,.043,.842,wood,6);
   stone(d*2.39,y+3.062,0,.094,.217,gold);
  }
  box(0,y+3.506,0,4.591,.256,.463,'#ed583c');
  box(0,y+3.677,0,.609,1.061,.444,gold);
  box(0,y+3.787,0,.482,.843,.464,jade);
  // Continuous fascia with shared corners instead of overlapping beam caps.
  for(const [t,width,height,col] of [[-.19,.846,.381,'#df4226'],[.191,1.12,.075,gold],[.266,1.426,.247,slate]]){
   function section(k){
    const x=k*.266,Y=y+4.76+.512*(k/12)**4+t,d=width*.5;
    return [[x,Y,-d],[x,Y+height,-d],[x,Y+height,d],[x,Y,d]];
   }
   b.quad(...section(-12),col);b.quad(...section(12),col);
   for(let k=-12;k<12;k++){
    const left=section(k),right=section(k+1);
    for(let j=0;j<4;j++){
     const next=(j+1)%4;
     if(j===1&&col!==slate)continue;
     b.quad(left[j],right[j],right[next],left[next],col);
    }
   }
  }
  town.garden(y-.135,4.984);
 }
}
