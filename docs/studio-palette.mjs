import {clearFeatures,drawFace} from './studio-face.mjs';
const tints={ivory:[10,24,26],porcelain:[18,37,50],rosy:[18,25,40]};

// A rack of clothes usually repeats the same portrait. Hold at most the
// most recent resting face per density, discarded with its texture sheet.
// Blink crops and previews of other eyes must never overwrite the rest pose.
const recent=new Map();
export function releasePortrait(bitmap){
 for(const [density,last] of recent){
  if(last.bitmap!==bitmap)continue;
  last.canvas.width=last.canvas.height=0;
  recent.delete(density);
 }
}
export function portraitPixels(){
 let n=0;
 for(const {canvas} of recent.values())n+=canvas.width*canvas.height;
 return n;
}
export function studioSkin(ctx,bitmap,rect,skin,face,eyes,density=1,male=false,shape='classic',lids){
 const [,x,y,sx,sy,w,h]=rect;
 const tint=tints[skin];
 if(!tint&&!face){
  ctx.drawImage(bitmap,sx,sy,w,h,x,y,w/density,h/density);
  return;
 }
 const key=face&&!lids?[skin,face,shape,eyes,male,sx,sy].join('/'):'';
 const last=key&&recent.get(density);
 if(last?.bitmap===bitmap&&last.key===key){
  ctx.drawImage(last.canvas,x,y,w/density,h/density);
  return;
 }
 const cut=document.createElement('canvas');
 cut.width=w;cut.height=h;
 let retained=false;
 try{
  const c=cut.getContext('2d',{willReadFrequently:true});
  c.drawImage(bitmap,sx,sy,w,h,0,0,w,h);
  const pixels=c.getImageData(0,0,w,h),p=pixels.data;
  if(tint)for(let n=0;n<p.length;n+=4){
   if(!p[n+3])continue;
   const r=p[n],g=p[n+1],b=p[n+2];
   // Tint the skin plate first. The iris and its light are entirely separate.
   const amount=Math.min(1,Math.max(0,(r-118)/86))*Math.min(1,Math.max(0,(g-76)/72))*Math.min(1,Math.max(0,(r-b)/34));
   for(let j=0;j<3;j++)p[n+j]+=amount*tint[j];
  }
  if(face)clearFeatures(p,x,y,w,density,male);
  c.putImageData(pixels,0,0);
  if(face){
   c.setTransform(density,0,0,density,-x*density,-y*density);
   // Keep stray brush edges off the temple silhouette and the hair behind it.
   c.globalCompositeOperation='source-atop';
   drawFace(c,male,skin,face,shape,eyes,lids);
  }
  ctx.drawImage(cut,x,y,w/density,h/density);
  if(key){
   if(last)last.canvas.width=last.canvas.height=0;
   recent.set(density,{bitmap,key,canvas:cut});
   retained=true;
  }
 }finally{if(!retained)cut.width=cut.height=0;}
}
