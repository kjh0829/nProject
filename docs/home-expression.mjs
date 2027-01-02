// A single visible stage owns its small, disposable motion buffers. The
// static canvas stays authoritative for fitting, comparison and downloads.
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
// Keep both entry points available to a tab with a cached collection UI.
export function rest(canvas,motion){
 if(!canvas)return;
 if(canvas.width)motion?.restore();
 canvas.classList.remove('greeting');
}
export function greet(canvas,prepare){
 if(typeof prepare!=='function')return;
 const dialog=canvas.closest('dialog');
 let timer,frame,motion,visible=false,live=false,generation=0;
 const reduced=()=>quiet.matches||document.body.classList.contains('gentle');
 const allowed=()=>visible&&canvas.isConnected&&canvas.width&&!document.hidden&&!reduced()&&
   (dialog?dialog.open:!document.querySelector('dialog[open]'));
 function stop(){
  generation++;
  live=false;
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  rest(canvas,motion);
  motion?.close();
  motion=null;
 }
 function play(){
  if(!allowed()){stop();return;}
  const compact=document.documentElement.classList.contains('compact-fx');
  const start=performance.now(),duration=1900;
  const blinkAt=420+Math.random()*680;
  let last=-Infinity,previous=-1,showing=false;
  function tick(now){
   if(!allowed()){stop();return;}
   const elapsed=Math.max(0,now-start);
   if(elapsed>=duration){
    rest(canvas,motion);
    timer=setTimeout(play,(compact?4250:2100)+Math.random()*1900);
    return;
   }
   const t=elapsed-blinkAt;
   const lid=!motion.blink||t<0||t>=190?0:t<45||t>=126?1:2;
   if(lid!==previous||now-last>=(compact?65:38)){
    try{motion.draw(elapsed/duration,lid);}catch{stop();return;}
    if(!showing && (lid||elapsed>=500)){
     canvas.classList.add('greeting');
     showing=true;
    }
    previous=lid;
    last=now;
   }
   frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 async function build(){
  // A late gesture can still own the eyes and hair on slow devices.
  // Read the stable photograph only after that animation has settled.
  if(canvas.dataset.gesture&&allowed()){timer=setTimeout(build,120);return;}
  const token=generation;
  try{
   const ready=await prepare(()=>token===generation&&allowed());
   if(token!==generation||!allowed()||!ready.active){
    ready.close();
    return;
   }
   motion=ready;
   play();
  }catch{
   // An optional eyelid or lock must never disable an otherwise usable look.
   if(token===generation)stop();
  }
 }
 function update(){
  if(allowed()){
   if(!live){
    live=true;
    // Let rapid try-ons settle and visible cards finish first.
    timer=setTimeout(build,1300);
   }
  }else if(live)stop();
 }
 const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();});
 visibility.observe(canvas);
 const changes=new MutationObserver(update);
 changes.observe(document.body,{attributes:true,attributeFilter:['class']});
 changes.observe(document.documentElement,{attributes:true,subtree:true,attributeFilter:['open']});
 quiet.addEventListener('change',update);
 return {
  get pixels(){return motion?.pixels||0;},
  dispose(){
   visibility.disconnect();
   changes.disconnect();
   quiet.removeEventListener('change',update);
   stop();
  }
 };
}
