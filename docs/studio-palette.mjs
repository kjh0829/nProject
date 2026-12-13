// The back sections come from the orthographic studio camera. Keep the front
// and the fitted hat together, preserving the original millinery and eye line.
const pigments=[
 [ [40,21,32],[93,47,40],[144,83,65],[251,197,142] ],
 [ [15,12,32],[30,30,51],[54,57,87],[156,165,198] ],
 [ [75,41,42],[155,97,76],[221,179,128],[255,247,205] ],
 [ [92,24,61],[174,64,107],[230,120,152],[255,221,218] ],
 [ [58,30,77],[98,65,131],[162,131,196],[239,223,255] ]
];
const tints={ivory:[10,24,26],porcelain:[18,37,50],rosy:[18,25,40]};
export function studioTint(ctx,bitmap,rect,hair,skin,hatMask){
 const [,x,y,sx,sy,w,h]=rect;
 const cut=document.createElement('canvas');
 cut.width=w;cut.height=h;
 try{
  const c=cut.getContext('2d',{willReadFrequently:true});
  const sample=([,left,top,u,v,sw,sh])=>{
   c.clearRect(0,0,w,h);
   c.drawImage(bitmap,u,v,sw,sh,left-x,top-y,sw,sh);
   return c.getImageData(0,0,w,h);
  };
  const pixels=sample(rect),p=pixels.data;
  // The same hat is present in two hair plates. Protect matching opaque pixels.
  const other=hatMask&&sample(hatMask).data;
  const ramp=hair&&pigments[hair.index],tint=tints[skin];
  for(let n=0;n<p.length;n+=4){
   if(!p[n+3])continue;
   const r=p[n],g=p[n+1],b=p[n+2];
   if(ramp){
    if(other&&other[n+3]&&Math.abs(r-other[n])+Math.abs(g-other[n+1])+Math.abs(b-other[n+2])<65)continue;
    const v=Math.min(2.999,(r*.32+g*.5+b*.18)/83),k=Math.floor(v);
    for(let j=0;j<3;j++)p[n+j]=ramp[k][j]+(ramp[k+1][j]-ramp[k][j])*(v-k);
   }else{
    // Select warm skin midtones only. Do not lift outlines, lips or eyes.
    const amount=Math.min(1,Math.max(0,(r-118)/86))*Math.min(1,Math.max(0,(g-76)/72))*Math.min(1,Math.max(0,(r-b)/34));
    for(let j=0;j<3;j++)p[n+j]+=amount*tint[j];
   }
  }
  c.putImageData(pixels,0,0);
  ctx.drawImage(cut,x,y);
 }finally{cut.width=cut.height=0;}
}
