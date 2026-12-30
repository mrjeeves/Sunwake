// A native cursor stays on the tip even when a busy scene misses a frame.
// The same folded paper and enamel appear on the HUD and in the world.
function foldedPointer(active,pressed=false){
 const colour=active?['#e9ffef','#70ffdf','#16c1be','#08567a']:['#fffef3','#ffe39a','#ffb94c','#bb5734'];
 const [paper,light,body,shade]=colour;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="46" height="46" viewBox="0 0 46 46">
 <defs>
 <linearGradient id="wing" x1="0" y1="0" x2=".62" y2="1"><stop stop-color="white"/><stop offset=".57" stop-color="${paper}"/><stop offset="1" stop-color="${light}"/></linearGradient>
 <linearGradient id="fold" x1="0" y1=".28" x2="1" y2=".2"><stop stop-color="${light}"/><stop offset="1" stop-color="${shade}"/></linearGradient>
 </defs>
 <g transform="translate(3 3) scale(${pressed?.86:1})" stroke-linejoin="round" stroke-linecap="round">
 <path d="M0 2L37 20 22 24 16 39Z" fill="#15132b" opacity=".48" stroke="#15132b" stroke-width="4"/>
 <path d="M0 0L37 18 22 22 16 37Z" fill="${body}" stroke="#2c203f" stroke-width="5"/>
 <path d="M0 0L37 18 22 22 16 37Z" fill="url(#wing)" stroke="#fff7d3" stroke-width="2"/>
 <path d="M0 0L22 22 16 37Z" fill="url(#fold)"/>
 <path d="M0 0L37 18 22 22Z" fill="url(#wing)"/>
 <path d="M37 18L22 22 18 16Z" fill="${body}"/>
 <path d="M0 0L18 16 25 26 16 19Z" fill="${active?'#0d5176':'#982d38'}"/>
 <path d="M0 0L18 16 25 26 19 20Z" fill="${active?'#12bda7':'#ef6645'}"/>
 <path d="M1 1L19 20 16 36" fill="none" stroke="${light}" stroke-width="1.15"/>
 <path d="M29 14L31 19M10 28L15 31" fill="none" stroke="${shade}" stroke-width="1.6"/>
 <path d="M18 13L19.5 17 23 18 19.5 19 18 23 17 19 13 18 17 17Z" fill="#fffad2"/>
 ${active?'<path d="M33 26Q34 32 40 33Q34 34 33 40Q32 34 26 33Q32 32 33 26Z" fill="#82ffe2" stroke="#1a2648" stroke-width="3"/><path d="M33 26Q34 32 40 33Q34 34 33 40Q32 34 26 33Q32 32 33 26Z" fill="white" stroke="#80fadb" stroke-width="1.7"/>':''}
 </g></svg>`;
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'") 3 3, '+(active?'pointer':'default');
}
for(const [key,hot,down] of [['quill',false,false],['offer',true,false],['press',true,true]]){
 document.documentElement.style.setProperty('--'+key,foldedPointer(hot,down));
}
const wisp={x:0,y:0,active:false,trail:[],speaker:null};
function highlightSpeaker(a,marker=null){
 if(a===wisp.speaker&&marker===wisp.marker)return;
 wisp.marker=marker;
 wisp.speaker=a;
 canvas.classList.toggle('speaker',!!(a||marker));
 chatButton.classList.toggle('lit',!!a);
 if(a||marker)wisp.trail.length=0;
}
function followWisp(e){
 if(e.pointerType!=='mouse'||e.buttons&&g?.bay)return;
 wisp.active=true;wisp.x=e.clientX;wisp.y=e.clientY;
}
for(const name of ['pointerenter','pointermove','pointerup'])canvas.addEventListener(name,followWisp);
function hideWisp(){wisp.active=false;wisp.trail.length=0;highlightSpeaker(null)}
for(const name of ['pointerleave','pointercancel'])canvas.addEventListener(name,hideWisp);
window.addEventListener('blur',hideWisp);
document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')hideWisp()},true);
function drawWisp(){
 canvas.classList.toggle('greeting',!!(mode==='home'&&!paused&&wisp.active&&canGreet(wisp.x,wisp.y)));
 if(!wisp.active||paused||!canSteer()||controls.look.active){highlightSpeaker(null);return}
 const {x,y,trail}=wisp,site=speakerAt(x,y);
 const marker=site?null:flightTargetAt(x,y)||companionAt(x,y);
 highlightSpeaker(site,marker);
 if(site||marker){
  // Tiny highlights on either side leave the click point unobscured.
  if(!quiet){
   const pulse=sin(4*time);
   star(x-8,y+9,3.7+pulse,'#b8ffec',.18);
   star(x+10,y-6,2.8-pulse,'#fff5c7',-.2);
  }
  return;
 }
 if(quiet)return;
 // A short glint follows the back of the fold, never the hotspot.
 if(!trail.length||hypot(x-trail.at(-1).x,y-trail.at(-1).y)>9)trail.push({x,y,t:time});
 while(trail.length&&(trail[0].t<time-.16||trail.length>9))trail.shift();
 for(let i=0;i<trail.length-1;i++){
  const pt=trail[i],p=clamp(1-(time-pt.t)/.16);
  alpha(.62*p);star(pt.x+21,pt.y+21,4.8*p,'#fff0a8',pt.t*7);
 }
 alpha(1);
}
