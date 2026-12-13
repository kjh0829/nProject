// The authored studio layers already contain body occlusion and folds. Sample the
// underlying bottom only in the overlap so the new weave never reaches bare skin.
function weave(item){
 const rgb=[1,3,5].map(i=>parseInt(item.color.slice(i,i+2),16));
 const gold=item.reward==='gold';
 return (data,k,x,y)=>{
  const light=(data[k]*.3+data[k+1]*.57+data[k+2]*.13)/255;
  const u=(x+Math.floor(y/32)%2*16)%32-16,v=y%32-16;
  const edge=Math.abs(u)+Math.abs(v);
  const glint=gold?(Math.abs(u*v)<8&&edge<10||y%28===0):[
   (x+y)%27<3, u*u+v*v<13, edge===6||edge===7,
   y%30<2||x%30<2,Math.abs(u*v)<6&&edge<8
  ][item.pattern];
  const shade=item.slot==='bottom'?.68:1;
  for(let i=0;i<3;i++){
   const base=glint?[255,223,144][i]:rgb[i]*shade;
   data[k+i]=Math.round(base*(.23+light*.87)+Math.max(0,light-.67)*164+(glint?24:0));
  }
 };
}
export async function drawFabric(ctx,bitmap,sprite,upper,lower,bottomSprite,texture){
 const [,x,y,sx,sy,w,h]=sprite;
 const cut=document.createElement('canvas');
 cut.width=w;cut.height=h;
 try{
  const c=cut.getContext('2d',{willReadFrequently:true});
  c.drawImage(bitmap,sx,sy,w,h,0,0,w,h);
  const picture=c.getImageData(0,0,w,h),d=picture.data;
  let mask;
  if(bottomSprite){
   const [sheet,bx,by,tx,ty,bw,bh]=bottomSprite;
   c.clearRect(0,0,w,h);
   c.drawImage(await texture(sheet),tx,ty,bw,bh,bx-x,by-y,bw,bh);
   mask=c.getImageData(0,0,w,h).data;
  }
  const a=upper&&weave(upper),b=lower&&weave(lower);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=(j*w+i)*4;
   if(!d[k+3])continue;
   const isBottom=mask&&mask[k+3]>0&&(y+j>513||
    Math.abs(d[k]-mask[k])+Math.abs(d[k+1]-mask[k+1])+Math.abs(d[k+2]-mask[k+2])<58);
   (isBottom?b:a)?.(d,k,x+i,y+j);
  }
  c.putImageData(picture,0,0);
  ctx.drawImage(cut,x,y);
 }finally{cut.width=cut.height=0;}
}
