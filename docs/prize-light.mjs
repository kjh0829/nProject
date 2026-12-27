// One short glint per new receipt. Use the rendered silhouette as a matte,
// never repaint the original canvas or export this layer with the outfit.
export function prizeLight(host,slots,delay=300){
 const source=host.querySelector('canvas.avatar-sprite');
 if(!source?.width||!source.height||!host.isConnected||document.body.classList.contains('gentle')||
    matchMedia('(prefers-reduced-motion: reduce)').matches||!host.animate)return;
 const layer=document.createElement('div');
 layer.className='prize-light';
 layer.setAttribute('aria-hidden','true');
 const glint=document.createElement('canvas');
 const scale=Math.min(1,240/source.height,180/source.width);
 glint.width=Math.round(source.width*scale);
 glint.height=Math.round(source.height*scale);
 const ctx=glint.getContext('2d');
 if(!ctx)return;
 ctx.drawImage(source,0,0,glint.width,glint.height);
 ctx.globalCompositeOperation='source-in';
 ctx.fillStyle='#fff4bf';ctx.fillRect(0,0,glint.width,glint.height);
 glint.style.objectPosition=getComputedStyle(source).objectPosition;
 layer.append(glint);
 host.append(layer);
 const y={hat:8,hair:14,accessory:24,top:36,bottom:61,shoes:89};
 for(const [i,slot] of [...new Set(slots)].slice(0,3).entries()){
  const spark=document.createElement('i');
  spark.textContent='✦';
  spark.style.top=(y[slot]??45)+'%';
  spark.style.left=(i%2?65:31)+'%';
  layer.append(spark);
  spark.animate([{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'scale(1.3) rotate(35deg)',offset:.42},
   {opacity:0,transform:'scale(.7) rotate(85deg)'}],{duration:640,delay:delay+140+i*80,fill:'both'});
 }
 const sweep=glint.animate([
  {clipPath:'polygon(0 112%,100% 92%,100% 104%,0 124%)',opacity:0},
  {opacity:.52,offset:.3},{opacity:.38,offset:.65},
  {clipPath:'polygon(0 -14%,100% -34%,100% -22%,0 -2%)',opacity:0}
 ],{duration:980,delay,fill:'both',easing:'ease-in-out'});
 const release=()=>{glint.width=glint.height=0;layer.remove();};
 sweep.finished.then(release,release);
}
