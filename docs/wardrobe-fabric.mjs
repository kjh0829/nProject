// The authored studio layers already contain body occlusion and folds. Sample the
// underlying bottom only in the overlap so the new weave never reaches bare skin.
// These printed blocks predate separate metal and lining channels. Use
// their photographed pigments, before dye, to retain the fine embroidery.
// A soft range keeps the thread edges antialiased at either density.
const ramp=t=>Math.min(1,Math.max(0,t));
function trimMask(block){
 switch(block){
  case 'top-blossom': // cream inset, petals, pearl buttons and ribbon
   return (r,g,b,x,y)=>{
    const threads=ramp((g-139)/48)*ramp((59-r+g)/25);
    if(y<253||y>352||x<314||x>397)return threads;
    // Preserve the shaded bow all the way to its knot inside the facing.
    const t=y-257, left=314+.75*t,right=352+1.02*t-.0067*t*t;
    return Math.max(threads,ramp((x-left)/3)*ramp((right-x)/3)*ramp((352-y)/6));
   };
  case 'top-coral':
   return (r,g,b,x,y)=>y<371?ramp((g-125)/53)*ramp((67-r+g)/29):0;
  case 'top-mint':
   return (r,g,b,x,y)=>y<363&&x>324&&x<407?ramp((r-151)/40):0;
  case 'top-coast':case 'bottom-coast':
   return (r,g,b)=>Math.max(ramp((r-103)/74),ramp((r-b-9)/32));
  case 'top-starlit':case 'bottom-starlit':case 'bottom-nocturne':
   return (r,g,b)=>ramp((r-b+11)/35)*ramp((r-68)/55);
  case 'top-forest':case 'bottom-forest':
   return (r,g,b)=>Math.max(ramp((r-g-7)/22),ramp((r-171)/52));
  case 'top-cafe':
   return (r,g,b,x,y)=>Math.max(ramp((r-g-33)/27),
    ramp((g-115)/54)*ramp((105-Math.min((x-331)**2+(y-338)**2,(x-343)**2+(y-332)**2))/39));
  case 'bottom-cafe':
   return (r,g,b,x,y)=>ramp((g-138)/49)*ramp((188-Math.min((x-412)**2+(y-539)**2,(x-421)**2+(y-525)**2))/68);
  case 'bottom-overall':
   return (r,g,b)=>ramp((g-b-24)/36);
  case 'bottom-blossom':
   return (r,g,b)=>ramp((g-145)/54)*ramp((51-r+g)/27);
 }
}
function weave(item,wool,block){
 const rgb=[1,3,5].map(i=>parseInt(item.color.slice(i,i+2),16));
 const gold=item.reward==='gold';
 const mask=trimMask(block);
 return (data,k,x,y)=>{
  const reserve=mask?.(data[k],data[k+1],data[k+2],x,y)||0;
  if(reserve===1)return;
  const light=(data[k]*.3+data[k+1]*.57+data[k+2]*.13)/255;
  // Let the pattern bend with the folds. Use smaller accents on the
  // bodice so the collar and buttons remain the main details.
  const warp=Math.round((light-.5)*5);
  const u=(x+warp+Math.floor(y/32)%2*16)%32-16,v=(y+warp)%32-16;
  const edge=Math.abs(u)+Math.abs(v);
  const glint=gold?(Math.abs(u*v)<8&&edge<10||y%28===0):[
   (x+y)%27<3, u*u+v*v<13, edge===6||edge===7,
   y%30<2||x%30<2,Math.abs(u*v)<6&&edge<8,
   (item.slot==='shoes'?y<943:y<301||y>425)&&Math.abs(u*v)<7&&edge<8
  ][item.pattern];
  const satin=item.custom?Math.max(0,1-Math.abs(light-.78)*6):0;
  const shade=item.custom?1:item.slot==='bottom'?.76:1;
  for(let i=0;i<3;i++){
   const thread=glint?(gold?.72:item.pattern===5?.68:.32):0;
   const base=rgb[i]*shade*(1-thread)+[255,223,144][i]*thread;
   if(wool){
    // Wool is darker than the shirt used by the other colourways. Preserve
    // the turn of the lapel and a sliver of reflected light on dark dyes.
    const dyed=base*(.10+light*1.76)+Math.max(0,light-.35)*95+thread*20;
    data[k+i]+=(dyed-data[k+i])*wool[k]/255;
   }else{
    const dyed=base*(.19+light*.94)+Math.max(0,light-.69)*146+thread*20+satin*(255-base)*.13;
    data[k+i]=Math.round(dyed+(data[k+i]-dyed)*reserve);
   }
  }
 };
}
export async function drawFabric(ctx,bitmap,sprite,upper,finish,pair={}){
 const {fit,lower,bottomSprite,texture,bib,coat,waist,density=1}=pair;
 const hem=fit?.upper.hem;
 const [,x,y,sx,sy,w,h]=sprite;
 const visible=waist&&!bib;
 const cut=document.createElement('canvas');
 cut.width=w;cut.height=h;
 try{
  const c=cut.getContext('2d',{willReadFrequently:true});
  c.drawImage(bitmap,sx,sy,w,h,0,0,w,h);
  // All paired photos share a visibility mask. Its outer patches come from
  // flared skirts intersecting the coat, not from holes in the fabric.
  async function coatPanels(restore){
   const [,left,,,,width]=pair.slit;
   const [sheet,bx,by,tx,ty,bw,bh]=coat;
   const wool=await texture(sheet);
   const start=(fit.join-y)*density;
   c.save();
   c.beginPath();
   if(fit.replaceSkirt)c.rect(0,start,w,h-start);
   else{
    // Preserve the actual centre opening, including exposed legs.
    const a=(left-x)*density,b=a+width*density;
    c.rect(0,start,a,h-start);
    c.rect(b,start,w-b,h-start);
   }
   c.clip();
   if(!restore)c.globalCompositeOperation='destination-out';
   else if(fit.cropSides)c.clearRect(0,0,w,h);
   c.drawImage(wool,tx,ty,bw,bh,(bx-x)*density,(by-y)*density,bw*density,bh*density);
   c.restore();
  }
  if(coat&&fit.restoreHem)await coatPanels(true);
  if(upper||lower){
   const picture=c.getImageData(0,0,w,h),d=picture.data;
   let mask,wool;
   if(upper&&pair.wool){
    // Fitted card and dressed photo have the same origin. The stencil
    // stops at the hem, even when the selected trousers continue below it.
    const [file,wx,wy,u,v,ww,wh]=pair.wool;
    try{
     const stencil=await texture(file);
     c.clearRect(0,0,w,h);
     c.drawImage(stencil,u,v,ww,wh,(wx-x)*density,(wy-y)*density,ww,wh);
     wool=c.getImageData(0,0,w,Math.min(h,wh)).data;
    }catch(error){if(error.name==='AbortError')throw error;}
   }
   if(bottomSprite){
    c.clearRect(0,0,w,h);
    c.imageSmoothingEnabled=false;
    for(const [sheet,bx,by,tx,ty,bw,bh] of (visible?[waist]:[bottomSprite,bib].filter(Boolean))){
     c.drawImage(await texture(sheet),tx,ty,bw,bh,(bx-x)*density,(by-y)*density,bw*density,bh*density);
    }
    // Long skirts, jeans and shorts keep their own silhouette. Clear lower
    // dye only where the coat is opaque, so fabric below the hem still dyes.
    if(coat&&visible&&!fit.cropSides)await coatPanels(false);
    mask=c.getImageData(0,0,w,h).data;
   }
   const a=upper&&weave(upper,wool,pair.upperBlock),b=lower&&weave(lower,null,fit?.replaceSkirt?null:pair.lowerBlock);
   const inset=8*density;
   const bibEnd=coat&&bib ? bib[2]+bib[6] : 0;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=(j*w+i)*4;
    if(!d[k+3])continue;
    // Visibility plates stop at row 660, below the longest coat.
    // The old masks remain a fallback for cached catalogs and tucked bibs.
    const py=y+Math.floor(j/density);
    // In the undyed shot the folded plum wool has more blue than green.
    // Faint strap edges in the separate bib mask can otherwise pass the
    // RGB distance test through the lapels, leaving flecks after dyeing.
    const covered=py<bibEnd && d[k+2]>d[k+1]+8;
    // The centre of a tucked bib includes buttons and seams that differ
    // from the card. Keep the colour test near sleeves and coat lapels.
    const insideBib=bib&&!coat&&i>=inset&&i<w-inset&&mask[k+3]>=128&&
      mask[k+3-inset*4]>=128&&mask[k+3+inset*4]>=128;
    const isBottom=visible ? py>=660||mask[k+3]>=128 : insideBib ||
     !covered&&mask&&mask[k+3]>0&&(py>hem||
     Math.abs(d[k]-mask[k])+Math.abs(d[k+1]-mask[k+1])+Math.abs(d[k+2]-mask[k+2])<58);
    // The fitted theme skirt overlaps the waistband from row 487.
    // Retire the wider underskirt below the overlap, preserving coat fronts.
    if(fit?.replaceSkirt&&isBottom&&py>=fit.join){d[k+3]=0;continue;}
    if(!isBottom&&wool&&!wool[k])continue;
    (isBottom?b:a)?.(d,k,x+Math.floor(i/density),py);
   }
   c.putImageData(picture,0,0);
  }
  if(finish){
   const opening=waist&&(coat||!bib&&!fit.replaceSkirt) ? [await texture(waist[0]),waist] : null;
   finish(c,x,y,density,opening);
  }
  ctx.drawImage(cut,x,y,w/density,h/density);
 }finally{cut.width=cut.height=0;}
}
