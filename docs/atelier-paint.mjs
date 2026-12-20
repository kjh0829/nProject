import {rgb} from './atelier-color.mjs';

const clamp=v=>Math.min(1,Math.max(0,v));
const ease=t=>t*t*(3-2*t);

// Studio camera coordinates, including the perspective of the far eye.
// Work on the face plate before fringe, frames and jewellery are composited.
export function finishFace(pixels,x,y,width,expression,eyes){
 const iris=rgb(eyes);
 for(let k=0;k<pixels.length;k+=4){
  if(!pixels[k+3])continue;
  const u=x+(k/4)%width+.5,v=y+Math.floor(k/(4*width))+.5;
  if(v<158||v>202)continue;
  const near=u<348;
  const a=(u-(near?327:365.5))/(near?6.5:4.7),b=(v-(near?171:176.7))/6.3;
  const r=a*a+b*b;
  if(expression!=='calm'&&r<1){
   const l=(pixels[k]+2*pixels[k+1]+pixels[k+2])/4;
   const amount=clamp((1-r)*5)*clamp((220-l)/42)*clamp((l-22)/34);
   const spark=clamp(1-((a-.29)**2+(b+.33)**2)*15);
   for(let j=0;j<3;j++){
    const original=pixels[k+j];
    const color=iris?iris[j]*(.20+l/180)+Math.max(0,l-112)*.83:original;
    pixels[k+j]=original+amount*(color-original)+spark*(255-original)* .62;
   }
  }else{
   const flush=clamp(1-((u-(near?317:371))/10)**2-((v-(near?185:188))/5.3)**2);
   if(!flush)continue;
   const amount=.10*flush**2*clamp((pixels[k]-pixels[k+2])/32);
   pixels[k]+=(253-pixels[k])*amount;
   pixels[k+1]+=(107-pixels[k+1])*amount;
   pixels[k+2]+=(135-pixels[k+2])*amount;
  }
 }
}

// A single, short-lived plate at source resolution. The hat stencil comes
// from the exact fitted front panel, including the shadow below the band.
export async function finishHair(ctx,bitmap,sprite,stencil,texture,dyes,back,density=1){
 const [,x,y,sx,sy,w,h]=sprite;
 const root=rgb(dyes?.hair),tips=rgb(dyes?.tips);
 const cut=document.createElement('canvas');
 cut.width=w;cut.height=h;
 try{
  const c=cut.getContext('2d',{willReadFrequently:true});
  c.drawImage(bitmap,sx,sy,w,h,0,0,w,h);
  const pixels=c.getImageData(0,0,w,h),data=pixels.data;
  let mask;
  if(stencil){
   const [sheet,mx,my,tx,ty,mw,mh]=stencil;
   c.clearRect(0,0,w,h);
   c.drawImage(await texture(sheet),tx,ty,mw,mh,mx-x,my-y,mw,mh);
   mask=c.getImageData(0,0,w,h).data;
  }
  let sum=0,n=0;
  for(let k=0;k<data.length;k+=4){
   if((mask||data)[k+3]<190)continue;
   sum+=data[k]*.3+data[k+1]*.57+data[k+2]*.13;n++;
  }
  const mid=Math.max(32,sum/Math.max(n,1));
  // Estimate the tips independently on each lock. Sample the exposed contour
  // locally, keeping the short temple locks independent of the back exposure.
  const ends=new Float32Array(w),smooth=new Float32Array(w);
  if(tips){
   for(let i=0;i<w;i++){
    for(let j=h-1;j>=0;j--){
     if((mask||data)[4*(j*w+i)+3]>95){ends[i]=y+j/density;break;}
    }
   }
   for(let i=0;i<w;i++){
    let total=0,count=0;
    for(let j=Math.max(0,i-density*6);j<=Math.min(w-1,i+density*6);j++){
     if(ends[j]){total+=ends[j];count++;}
    }
    smooth[i]=total/Math.max(count,1);
   }
  }
  const start=[.46,.26,.66][dyes.fade??0];
  for(let k=0;k<data.length;k+=4){
   if(!data[k+3])continue;
   const weight=mask?clamp(mask[k+3]/data[k+3]):1;
   if(!weight)continue;
   const i=k/4%w,py=y+Math.floor(k/(4*w))/density;
   const rootY=back?145:101;
   const progress=(py-rootY)/Math.max(back?204:98,smooth[i]-rootY);
   const mix=tips?ease(clamp((progress-start)/(1-start))):0;
   const light=data[k]*.3+data[k+1]*.57+data[k+2]*.13;
   const ratio=light/mid;
   const spec=clamp((ratio-1.02)*.89);
   for(let j=0;j<3;j++){
    const source=data[k+j];
    const color=tone=>{
     const shade=tone*(.17+.65*Math.min(1.12,ratio)**1.29)*Math.min(1,ratio*2);
     const glint=spec*(.45+.24*(1-tone/255));
     return shade+( [245,241,255][j]-shade)*glint;
    };
    let target=root?color(root[j]):source;
    if(mix)target+=(color(tips[j])-target)*mix;
    data[k+j]=source+weight*(target-source);
   }
  }
  c.putImageData(pixels,0,0);
  ctx.drawImage(cut,x,y,w/density,h/density);
 }finally{cut.width=cut.height=0;}
}
