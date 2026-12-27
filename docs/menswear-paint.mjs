// Blender bakes three independent light passes. The dye only changes the fabric,
// keeping the collar, piping, metal buttons and laces legible across palettes.
export function paintMenswear(ctx,bitmap,plate,item,override,density=1,finish){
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
  for(let k=0;k<d.length;k+=4){
   if(!d[k+3])continue;
   const r=d[k]/255,g=d[k+1]/255,b=d[k+2]/255;
   const px=x+Math.floor((k/4%w)/density),py=y+Math.floor(k/(4*w*density));
   const u=(px+Math.round(6*r)+Math.floor(py/29)%2*14)%29-14,v=py%29-14;
   const mark=pattern===0?(px+py)%27<2:pattern===1?u*u+v*v<10:pattern===2?Math.abs(u)+Math.abs(v)===6:
    pattern===3?u===0||v===0:pattern===4?Math.abs(u*v)<5&&Math.abs(u)+Math.abs(v)<7:false;
   const thread=mark&&r>.4&&item.slot!=='shoes'?.19:0;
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
