import {finishFace} from './atelier-paint.mjs?v=2';
const tints={ivory:[10,24,26],porcelain:[18,37,50],rosy:[18,25,40]};
export function studioSkin(ctx,bitmap,rect,skin,face,eyes,density=1,male=false){
 const [,x,y,sx,sy,w,h]=rect;
 const tint=tints[skin];
 if(!tint && (eyes==null || face==='calm')){
  ctx.drawImage(bitmap,sx,sy,w,h,x,y,w/density,h/density);
  return;
 }
 const cut=document.createElement('canvas');
 cut.width=w;cut.height=h;
 try{
  const c=cut.getContext('2d',{willReadFrequently:true});
  c.drawImage(bitmap,sx,sy,w,h,0,0,w,h);
  const pixels=c.getImageData(0,0,w,h),p=pixels.data;
  if(tint)for(let n=0;n<p.length;n+=4){
   if(!p[n+3])continue;
   const r=p[n],g=p[n+1],b=p[n+2];
   // Select warm skin midtones only. Do not lift outlines, lips or eyes.
   const amount=Math.min(1,Math.max(0,(r-118)/86))*Math.min(1,Math.max(0,(g-76)/72))*Math.min(1,Math.max(0,(r-b)/34));
   for(let j=0;j<3;j++)p[n+j]+=amount*tint[j];
  }
  if(face)finishFace(p,x,y,w,face,eyes,density,male);
  c.putImageData(pixels,0,0);
  ctx.drawImage(cut,x,y,w/density,h/density);
 }finally{cut.width=cut.height=0;}
}
