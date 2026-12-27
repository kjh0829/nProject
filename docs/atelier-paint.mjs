import {rgb} from './atelier-color.mjs';

const clamp=v=>Math.min(1,Math.max(0,v));
const ease=t=>t*t*(3-2*t);

// Studio camera coordinates, including the perspective of the far eye.
// Work on the face plate before fringe, frames and jewellery are composited.
export function finishFace(pixels,x,y,width,expression,eyes,density=1,male=false){
 const iris=rgb(eyes);
 if(!iris || expression==='calm')return;
 // Each row is the visible iris centre and radii in the 1x fitting frame.
 const tall=expression==='sparkle';
 const regions=male
  ? [[326.6,171.9,4.55,tall?4.45:3.95],[364.7,tall?174.35:174,3.4,tall?3.55:3.1]]
  : [[327,171,6.4,6.3],[365.5,176.7,4.65,6.2]];
 for(const [cx,cy,rx,ry] of regions){
  const left=Math.max(0,Math.floor((cx-rx-x)*density)),right=Math.min(width,Math.ceil((cx+rx-x)*density));
  const top=Math.max(0,Math.floor((cy-ry-y)*density)),bottom=Math.min(pixels.length/(4*width),Math.ceil((cy+ry-y)*density));
  for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
   const a=(x+(i+.5)/density-cx)/rx,b=(y+(j+.5)/density-cy)/ry;
   const k=4*(width*j+i),l=(pixels[k]+2*pixels[k+1]+pixels[k+2])/4;
   // Preserve the ink, catchlights, and gold stars on the bright expression.
   const amount=clamp((1-a*a-b*b)*6)*clamp((210-l)/45)*clamp((l-30)/25);
   for(let c=0;c<3;c++){
    // Dark limbal ring and a soft pool of reflected light below the pupil.
    const rim=1-.26*ease(clamp((a*a+b*b-.42)*2));
    const bounce=clamp(1-a*a*2-(b-.48)**2*9);
    const colour=iris[c]*(.20+l/180)*rim+Math.max(0,l-112)*.83+bounce*[18,21,23][c];
    pixels[k+c]+=amount*(colour-pixels[k+c]);
   }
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
   // Use highlights already present in the strand plate, never paint over a hat.
   const spec=clamp((ratio-1.02)*.89);
   const sheen=ease(clamp((ratio-1.12)*2.1))*(1-spec)*(back?.04:.11);
   for(let j=0;j<3;j++){
    const source=data[k+j];
    const color=tone=>{
     const shade=tone*(.17+.65*Math.min(1.12,ratio)**1.29)*Math.min(1,ratio*2);
     const glint=spec*(.45+.24*(1-tone/255))+sheen;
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
