// CSS starts the spinner before the engine arrives.
const daybreak=(()=>{
 const cover=document.getElementById('daybreak'),app=document.getElementById('sunwakeApp');
 const line=cover.querySelector('.thread i'),note=cover.querySelector('span');
 let active=true,prepared=false;
 function advance(fraction,text){
  line.style.transform='scaleX('+fraction+')';
  if(text&&note.textContent!==text)note.textContent=text;
 }
 function failed(){
  if(!active)return;
  cover.classList.add('failed');
  note.textContent='Sunwake couldn’t start.';
  const retry=cover.querySelector('button');
  retry.hidden=false;retry.onclick=()=>location.reload();
 }
 window.addEventListener('error',failed);
 advance(.12,'Painting the sky…');
 return {
  get active(){return active},
  advance,
  // Reuse the coast builder's resumable work. Finish a region already
  // selected by an AMS invitation without returning to the menu.
  preparing(){
   if(prepared||!world||mode!=='home'||g.bay)return false;
   prepared=world.draw.prepareRegion(region.id,22,advance);
   if(prepared)advance(.91,'Lighting the harbour…');
   return true;
  },
  finish(){
   if(!active)return;
   active=false;
   window.removeEventListener('error',failed);
   app.inert=false;
   advance(1);
   cover.setAttribute('aria-hidden','true');
   cover.classList.add('ready');
   // Only the cover fades. The live scene and controls are already usable.
   if(quiet)cover.remove();else setTimeout(()=>cover.remove(),350);
  }
 };
})();
