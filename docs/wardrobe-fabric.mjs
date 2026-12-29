// The authored studio layers already contain body occlusion and folds. Sample the
// underlying bottom only in the overlap so the new weave never reaches bare skin.
// These printed blocks predate separate metal and lining channels. Use
// their photographed pigments, before dye, to retain the fine embroidery.
// A soft range keeps the thread edges antialiased at either density.
const ramp=t=>Math.min(1,Math.max(0,t));
function trimMask(block){
 switch(block){
  // Leather, gold and the pale laces share a single photographic plate.
  // Keep the enamel and buckles distinct even under a deep dye.
  case 'shoes-red':
   return (r,g,b,x,y)=>y>919&&y<954?ramp((g-75)/65)*ramp((r-b-29)/34):0;
  case 'shoes-star':
   return (r,g,b,x,y)=>y>922&&y<968?Math.max(ramp((g-b-36)/16),ramp((b-g-6)/22)):0;
  case 'shoes-starlit':case 'shoes-coast':
   return (r,g,b)=>Math.max(ramp((r-b-11)/34),ramp((g-119)/72));
  case 'shoes-lilac':
   return (r,g,b,x,y)=>y>941&&y<989?ramp((g-185)/36):0;
  case 'shoes-canvas':
   return (r,g,b,x,y)=>y>945&&y<987?ramp((g-208)/24)*ramp((26-r+g)/17):0;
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
    // The highlights inside the leather elbow patch are almost as pale
    // as the wool. Keep its centre intact and taper at the stitch line.
    ramp((y-383)/5)*ramp((473-y)/7)*ramp((9-Math.abs(x-242+.44*(y-391)))/4),
    ramp((g-115)/54)*ramp((105-Math.min((x-331)**2+(y-338)**2,(x-343)**2+(y-332)**2))/39));
  case 'bottom-cafe':
   return (r,g,b,x,y)=>ramp((g-138)/49)*ramp((188-Math.min((x-412)**2+(y-539)**2,(x-421)**2+(y-525)**2))/68);
  case 'bottom-overall':
   return (r,g,b)=>ramp((g-b-24)/36);
  case 'bottom-blossom':
   return (r,g,b)=>ramp((g-145)/54)*ramp((51-r+g)/27);
 }
}
// Use the fixed camera origin even when the item card and the outfit are
// cropped differently. The sleeve grain follows each sloping forearm.
// Pleats fan out from the belt. Keep the print continuous around the hem.
function clothPrint(block,pattern,gold){
 if(!gold&&(!Number.isInteger(pattern)||pattern<0||pattern>5))return;
 const top=block?.startsWith('top-'),short=block==='top-stripe';
 const long=block==='bottom-nocturne';
 const legs=block==='bottom-denim'||block==='bottom-overall'||block==='bottom-lilac';
 const shoe=block?.startsWith('shoes-');
 return (x,y,light)=>{
  if(pattern===5&&!gold&&(shoe?y>=943:y>=301&&y<=425))return 0;
  let u=x,v=y;
  if(top){
   const near=x<340;
   const axis=near?265-.38*(y-302):401+.238*(y-300);
   const sleeve=y>258&&y<(short?332:501)&&(near?x<Math.min(283,axis+23):x>Math.max(406,axis-16));
   if(sleeve){
    const dx=x-axis;
    u=dx+224+.00042*dx**3;
    v+=dx*(near?-.39:.23)+.006*dx*dx;
   }else{
    const dx=x-347-7*ramp((y-273)/110);
    const taper=1+.085*ramp(1-Math.abs(y-418)/89);
    u=350+dx*taper+.000025*dx**3;
    v+=.07*dx-.0009*dx*dx;
   }
  }else if(!shoe){
   if(legs){
    const step=ramp((y-498)/85);
    const near=x<348;
    const tilt=near?-.19:.038;
    u-=tilt*Math.max(0,y-522);
    v+=step*tilt*(x-(near?309:382));
   }else{
    const fall=ramp((y-472)/(long?260:128));
    const offset=x-354+10*fall;
    const width=1+(long?.49:.34)*fall;
    u=354+offset/width;
    v+=.052*offset-.00095*offset*offset+fall*2.1*Math.sin((u-342)*.225);
   }
  }
  const shift=3.3*(light-.5);
  u+=shift;v-=shift*.74;
  if(!gold){
   if(pattern===0)return ramp(1.85-Math.abs((u+v+13.5)%27-13.5));
   if(pattern===3)return ramp(1.52-Math.min(Math.abs((u+15)%30-15),Math.abs((v+15)%30-15)));
  }
  const dx=Math.abs((u+Math.floor(v/32)%2*16)%32-16),dy=Math.abs(v%32-16);
  if(gold)return Math.max(ramp(1.08-Math.abs((v+14)%28-14)),ramp((10-dx*dy)/4)*ramp(10-dx-dy));
  if(pattern===1)return ramp((16-dx*dx-dy*dy)/6);
  if(pattern===2)return ramp(1.45-Math.abs(dx+dy-6.5));
  return ramp((8-dx*dy)/4)*ramp(8-dx-dy);
 };
}

function weave(item,wool,block){
 const rgb=[1,3,5].map(i=>parseInt(item.color.slice(i,i+2),16));
 const gold=item.reward==='gold';
 const mask=trimMask(block),print=clothPrint(block,item.pattern,gold);
 return (data,k,x,y)=>{
  const reserve=mask?.(data[k],data[k+1],data[k+2],x,y)||0;
  if(reserve===1)return;
  const light=(data[k]*.3+data[k+1]*.57+data[k+2]*.13)/255;
  const thread=print?print(x,y,light)*(gold?.72:item.pattern===5?.68:.32):0;
  const satin=item.custom?Math.max(0,1-Math.abs(light-.78)*6):0;
  const shade=item.custom?1:item.slot==='bottom'?.76:1;
  for(let i=0;i<3;i++){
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
 const {fit,lower,bottomSprite,texture,bib,bibFit,coat,waist,density=1}=pair;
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
    if(bibFit){
     const [name,bx,by,u,v,bw,bh]=bibFit;
     // Restrict the card outline to the bib visible in the posed photo.
     // The rest of the trousers continue below this cropped stencil.
     const dx=(bx-x)*density,dy=(by-y)*density;
     const visibleBib=await texture(name).catch(error=>{
      if(error.name==='AbortError')throw error;
     });
     if(visibleBib){
      c.save();
      c.beginPath();c.rect(dx,dy,bw*density,bh*density);c.clip();
      c.globalCompositeOperation='destination-in';
      c.drawImage(visibleBib,u,v,bw,bh,dx,dy,bw*density,bh*density);
      c.restore();
     }
    }
    mask=c.getImageData(0,0,w,h).data;
   }
   const a=upper&&weave(upper,wool,pair.upperBlock),b=lower&&weave(lower,null,fit?.replaceSkirt?null:pair.lowerBlock);
   const hoodieBib=bib&&pair.upperBlock==='top-mint';
   const edge=(hoodieBib||bibFit)&&new Uint8ClampedArray(4);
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
    // The solo bib extends behind the far sleeve of the hooded pullover.
    // Its *undeyed* mint and cream passes separate at the turned side seams.
    // Inspect the original plate before applying either user-selected dye.
    if(edge&&py<445&&(x+i/density<322||x+i/density>390)&&mask[k+3]){
     // Mint and cream differ by about -40 and +18 in the red-green
     // channel. Knits already have an antialiased visibility stencil.
     const coverage=hoodieBib?ramp((d[k]-d[k+1]+34)/49):mask[k+3]/255;
     const u=x+(i+.5)/density,v=y+(j+.5)/density;
     if(coverage===0){a?.(d,k,u,v);continue;}
     if(coverage<1){
      for(let n=0;n<3;n++)edge[n]=d[k+n];
      a?.(d,k,u,v);
      b?.(edge,0,u,v);
      for(let n=0;n<3;n++)d[k+n]+=(edge[n]-d[k+n])*coverage;
      continue;
     }
    }
    const isBottom=visible ? py>=660||mask[k+3]>=128 :
     bibFit&&py<bibFit[2]+bibFit[6] ? mask[k+3]>=128 : insideBib ||
     !covered&&mask&&mask[k+3]>0&&(py>hem||
     Math.abs(d[k]-mask[k])+Math.abs(d[k+1]-mask[k+1])+Math.abs(d[k+2]-mask[k+2])<58);
    // The fitted theme skirt overlaps the waistband from row 487.
    // Retire the wider underskirt below the overlap, preserving coat fronts.
    if(fit?.replaceSkirt&&isBottom&&py>=fit.join){
     // Keep the opaque backing behind antialiased wool edges. Clearing
     // both the foreground and the lining exposes a thin line of skin.
     if(!coat||(fit.lower.type==='short-skirt'&&py>=600&&mask[k+3]===255))d[k+3]=0;
     continue;
    }
    if(!isBottom&&wool&&!wool[k])continue;
    (isBottom?b:a)?.(d,k,x+(i+.5)/density,y+(j+.5)/density);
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
