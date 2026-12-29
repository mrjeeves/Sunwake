const $=s=>document.querySelector(s),canvas=$('#view');
const {PI,cos,sin,max,min,abs,round,floor,exp,sqrt,hypot,pow,atan2}=Math, TAU=PI*2;
const clamp=(a,b=0,d=1)=>max(b,min(a,d)),mix=(a,b,t)=>a+(b-a)*t;
function smooth(t){t=clamp(t);return t*t*(3-2*t)}
const ramp=(a,b,x)=>smooth((x-a)/(b-a));
function random(seed){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
}
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;
let w,h,u,dpr,c;
function resizeView(){
 w=max(1,canvas.clientWidth);h=max(1,canvas.clientHeight);u=min(w,h);
 dpr=min(2,devicePixelRatio||1,sqrt(2900000/(w*h)));
 canvas.width=round(w*dpr);canvas.height=round(h*dpr);
 c=canvas.getContext('2d');
 c.setTransform(dpr,0,0,dpr,0,0);
}
function paint(width,height,scale,fn){
 const img=document.createElement('canvas'),prev=c;
 img.width=Math.ceil(width*scale);img.height=Math.ceil(height*scale);
 c=img.getContext('2d');c.scale(scale,scale);
 fn();c=prev;return img;
}
function stops(g,colors){
 colors.forEach((v,i)=>Array.isArray(v)?g.addColorStop(...v):g.addColorStop(i/(colors.length-1),v));return g;
}
const linear=(x,y,xx,yy,...s)=>stops(c.createLinearGradient(x,y,xx,yy),s);
const radial=(x,y,r,...s)=>stops(c.createRadialGradient(x,y,0,x,y,r),s);
function place(x,y,a=1,b=a,turn=0){c.save();c.translate(x,y);if(turn)c.rotate(turn);c.scale(a,b)}
function rect(x,y,a,b,col){c.fillStyle=col;c.fillRect(x,y,a,b)}
function fill(col){c.fillStyle=col;c.fill()}
function stroke(col,lw=1){c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
function line(x,y,xx,yy,col,lw=1){c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);stroke(col,lw)}
function circle(x,y,r,col,edge,sw=1){
 c.beginPath();c.arc(x,y,max(0,r),0,TAU);
 if(col)fill(col);if(edge)stroke(edge,sw);
}
function oval(x,y,a,b,col,angle=0){c.beginPath();c.ellipse(x,y,a,b,angle,0,TAU);fill(col)}
function glow(x,y,r,col){if(r>0)rect(x-r,y-r,r*2,r*2,radial(x,y,r,col,col.slice(0,7)+'00'))}
function poly(points,col,edge,lw=1){
 c.beginPath();c.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.closePath();fill(col);if(edge)stroke(edge,lw);
}
const paths=new Map();
function shape(d,col,edge,lw=1){
 if(!paths.has(d))paths.set(d,new Path2D(d));
 const p=paths.get(d);
 if(col){c.fillStyle=col;c.fill(p)}
 if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke(p)}
}
function star(x,y,r,col,turn=0,thin=.23,n=4){
 c.beginPath();
 for(let i=0;i<2*n;i++){
  let a=turn+PI*i/n,d=r*(i%2?thin:1);
  c.lineTo(x+cos(a)*d,y+sin(a)*d);
 }
 c.closePath();fill(col);
}
function alpha(a){c.globalAlpha=clamp(a)}
function blend(from,to,t){
 return 'rgb('+from.map((x,i)=>round(mix(x,to[i],t))).join(',')+')';
}
