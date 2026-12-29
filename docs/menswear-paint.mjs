// Project a repeat in studio units. The front hangs from the turned
// shoulders, the near trouser leg swings out, and the sleeve has its own
// grain. Small light-dependent offsets carry the print around the folds.
function wovenThread(pattern,x,y,r,upper){
 let axis,half,tilt;
 if(upper){
  const centre=329+.10*(y-268);
  const side=x<centre?-1:1;
  if(Math.abs(x-centre)>74){
   axis=330+side*(79+.32*(y-298));
   half=22;tilt=side*.26;
  }else{
   axis=centre;half=71;tilt=.065;
  }
 }else{
  const near=x<344;
  axis=near?319-.20*(y-454):371+.038*(y-454);
  half=35;tilt=near?-.18:.035;
 }
 const t=Math.max(-1,Math.min(1,(x-axis)/half));
 const bend=t*t;
 const warp=x-axis+336+half*.16*t*bend+2*(r-.68);
 const weft=y+tilt*(x-axis)+half*.066*bend-2.8*(r-.68);
 // Coverage in a one-unit footprint keeps thin edges soft in both atlases.
 if(pattern===0)return Math.max(0,1.42-Math.abs((warp+weft+13.5)%27-13.5));
 const offset=pattern===3?0:Math.floor(weft/29)%2*14.5;
 const u=Math.abs((warp+offset)%29-14.5),v=Math.abs(weft%29-14.5);
 if(pattern===1)return Math.min(1,Math.max(0,(13-u*u-v*v)/6));
 if(pattern===2)return Math.max(0,1.18-Math.abs(u+v-6));
 if(pattern===3)return Math.max(0,1.06-Math.min(u,v));
 return Math.min(1,Math.max(0,7-u-v),Math.max(0,(6.5-u*v)/3));
}

// Blender bakes three independent light passes. The dye only changes the fabric,
// keeping the collar, piping, metal buttons and laces legible across palettes.
export function paintMenswear(ctx,bitmap,plate,item,override,density=1,finish,ankle){
 const [,x,y,sx,sy,w,h]=plate;
 const cut=document.createElement('canvas');
 cut.width=w;cut.height=h;
 try{
  const c=cut.getContext('2d',{willReadFrequently:true});
  c.drawImage(bitmap,sx,sy,w,h,0,0,w,h);
  const image=c.getImageData(0,0,w,h), d=image.data;
  const color=override?.color||item.color;
  const dye=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  const weight=override||!item.edition&&!item.theme?1:item.slot==='bottom'?.56:item.slot==='shoes'?.79:.96;
  const pearl=[255,249,232],metal=[255,203,100],reflection=[0,42,109],pattern=override?.pattern??item.pattern;
  const skin=ankle?.skin&&[1,3,5].map(i=>parseInt(ankle.skin.slice(i,i+2),16));
  const upper=item.slot==='top';
  const print=item.body==='male' && (upper||item.slot==='bottom') &&
   Number.isInteger(pattern) && pattern>=0 && pattern<=4;
  for(let k=0;k<d.length;k+=4){
   if(!d[k+3])continue;
   const r=d[k]/255,g=d[k+1]/255,b=d[k+2]/255;
   // The studio photographed the exposed leg in the pearl channel. Keep
   // the rolled hem opaque, cast a short shadow under it and hide skin on cards.
   if(ankle && y+Math.floor(k/4/w)/density>=ankle.start+1){
    if(!skin){d[k+3]=0;continue;}
    const below=y+Math.floor(k/4/w)/density-ankle.start;
    const shade=(.24+g*.84)*Math.min(1,.64+below*.034);
    for(let i=0;i<3;i++)d[k+i]=skin[i]*shade;
    continue;
   }
   let thread=0;
   if(print && r>.4 && r>g && r>b){
    const px=x+(k/4%w+.5)/density,py=y+(Math.floor(k/(4*w))+.5)/density;
    thread=.20*wovenThread(pattern,px,py,r,upper);
   }
   const sheen=override?.custom?Math.max(0,1-Math.abs(r-.76)*6)*9:0;
   const shine=Math.max(0,r-.75)*84+sheen;
   // Both collections bake buttons and braid into the blue pass. Bronze
   // shadow and a narrow warm-white return follow the photographed relief.
   // Keep the antialiased pearl and dyed cloth edges out of the highlight.
   const gold=b>r&&b>g;
   const brass=gold?b*(.69+.31*b):b;
   const glint=gold?Math.max(0,(b-.78)/.22):0;
   for(let i=0;i<3;i++){
    const cloth=weight*dye[i]*(1-thread)+metal[i]*thread;
    d[k+i]=cloth*r*1.12+pearl[i]*g+metal[i]*brass+reflection[i]*glint*glint+shine;
   }
  }
  c.putImageData(image,0,0);
  finish?.(c,x,y,density);
  ctx.drawImage(cut,x,y,w/density,h/density);
 }finally{cut.width=cut.height=0;}
}
