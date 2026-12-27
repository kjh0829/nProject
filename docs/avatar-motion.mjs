// Reuse the closed portrait for the same head and skin. The half step
// follows the upper lash, and tapers to zero before either brow or cheek.
// Work before glasses, bangs and hat charms enter the composition.
export function lowerLids(ctx,drawClosed,male,half){
 const {a,d,e,f}=ctx.getTransform();
 const {width:w,height:h}=ctx.canvas;
 const open=ctx.getImageData(0,0,w,h).data;
 if(!half)drawClosed();
 const result=ctx.getImageData(0,0,w,h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=(i+.5-e)/a,y=(j+.5-f)/d;
  const near=x<351;
  const left=near?(male?309:305):(male?356:358);
  const right=near?(male?342:344):379;
  const u=clamp((x-left)/(right-left));
  // Follow the raised inner corner of the shorter far lid in portrait-ink.svg.
  // End the transition below the brow and above the cheek on both sides.
  const top=near?(male?161+3*u:155+5*u*u)
   :male?163.5+2.5*(1-u)**2:161+4*(1-u)**2;
  const bottom=near?182:male?184:187;
  const feather=clamp(Math.min(x-left,right-x,y-top,bottom-y)/1.7);
  const k=(j*w+i)*4;
  if(!half){
   for(let c=0;c<4;c++)result.data[k+c]=open[k+c]+(result.data[k+c]-open[k+c])*feather;
  }else if(feather){
   const hinge=near?176:male?177.5:181;
   const travel=Math.min((y-top)*.47,(hinge-y)*.76);
   const shift=feather*Math.max(-1,travel)*Math.min(1,(bottom-y)/3);
   const line=Math.min(h-1,Math.max(0,j-d*shift));
   const first=(Math.floor(line)*w+i)*4,next=line>=h-1?first:first+w*4;
   for(let c=0;c<4;c++)result.data[k+c]=open[first+c]+(open[next+c]-open[first+c])*(line%1);
  }
 }
 ctx.putImageData(result,0,0);
}
const bottom=rect=>rect[2]+rect[6];
const clamp=t=>Math.max(0,Math.min(1,t));
function drop(canvas){canvas.width=canvas.height=0;}

// Short-lived crops share the exact pixel grid of the visible canvas. Build
// them once on the serial studio queue, never decode or repaint clothes at
// animation frame rate.
export async function prepareMotion(canvas,render,layers,outfit){
 const ctx=canvas.getContext('2d');
 const {a,d,e,f}=ctx.getTransform();
 const buffers=[];
 const patches=[];
 const close=()=>{for(const c of buffers)drop(c);buffers.length=patches.length=0;};
 function area(x,y,r,b){
  const left=Math.max(0,Math.floor(a*x+e)),top=Math.max(0,Math.floor(d*y+f));
  const width=Math.min(canvas.width,Math.ceil(a*r+e))-left;
  const height=Math.min(canvas.height,Math.ceil(d*b+f))-top;
  if(width<=0||height<=0)return null;
  const original=ctx.getImageData(left,top,width,height);
  const restore=()=>ctx.putImageData(original,left,top);
  const patch={left,top,width,height,restore,original};
  patches.push(patch);
  return patch;
 }
 async function capture(crop,extra){
  const result=await render({crop,...extra});
  buffers.push(result);
  return result;
 }
 try{
  const eyes=canvas.dataset.face!=='calm' && area(303,154,381,187);
  let shut,half;
  if(eyes){
   shut=await capture(eyes,{lids:'closed'});
   half=await capture(eyes,{lids:'half'});
  }
  const hair=outfit.hair,back=layers[hair+'-back'];
  const front=layers[outfit.hat?hair+'_'+outfit.hat:hair];
  // Keep the crown, eyes and hat attachments anchored. A short cut only
  // moves at the near temple. A long cut has a separate, slower rear layer.
  const end=bottom(layers[hair]);
  // A cropped fringe can still have a separate nape on both sides of the jaw.
  const short=!back && end<=211;
  // The fitted ribbon can hang below the loose hat's card. The cropped
  // cut includes that drop, without including a long wave in the anchor.
  const band=outfit.hat?bottom(layers['hair-cocoa_'+outfit.hat])+5:0;
  const root=Math.max(short?174:197,band,outfit.accessory==='acc-glasses'?193:0);
  const moving=end-root>8;
  const start=moving?Math.min(root,back?225:root):225;
  const lowest=Math.max(moving?end:0,back?bottom(back):0);
  const tips=lowest>start && area(Math.min(front[1],back?.[1]??Infinity)-10,start,
    short?302:Math.max(front[1]+front[5],back?back[1]+back[5]:0)+10,lowest+3);
  let body;
  const parts={};
  if(tips){
   // Preserve the foreground pet and body between the two hair passes.
   const separate=(key,base)=>{
    const role=key===hair+'-back'?'rear':key===hair||key===hair+'_'+outfit.hat?'front':
      key==='acc-bird'?'bird':null;
    if(!role)return base;
    const part=document.createElement('canvas');
    part.width=tips.width;
    const edge=role==='rear'?bottom(back):role==='front'?bottom(front):bottom(layers[key]);
    part.height=Math.min(tips.height,Math.max(1,Math.ceil(edge*d+f)-tips.top+1));
    buffers.push(part);
    parts[role]=part;
    const c=part.getContext('2d');
    c.setTransform(base.getTransform());
    return c;
   };
   body=await capture(tips,{separate});
   // The viewport crop may sample a different texel on a fine seam. Use
   // the original opaque garment wherever no front lock needs removing.
   if(parts.rear){
    const {width,height,original}=tips;
    const base=body.getContext('2d'),fixed=base.getImageData(0,0,width,height);
    const fringe=parts.front?.getContext('2d').getImageData(0,0,width,parts.front.height).data;
    const bird=parts.bird?.getContext('2d').getImageData(0,0,width,parts.bird.height).data;
    const dst=new Uint32Array(fixed.data.buffer),src=new Uint32Array(original.data.buffer);
    for(let k=0;k<dst.length;k++){
     const alpha=4*k+3;
     if(fixed.data[alpha]===255 && !fringe?.[alpha] && !bird?.[alpha])dst[k]=src[k];
    }
    base.putImageData(fixed,0,0);
   }
  }
  let previousLid=0;
  const restore=()=>{
   for(const patch of patches)patch.restore();
   previousLid=0;
  };
  function swing(part,from,to,amplitude,t,lag){
   // A damped wave travels from the free lock's anchor to its tip.
   const anchor=from*d+f-tips.top,length=(to-from)*d;
   const steps=Math.min(part.height,16,Math.max(3,Math.ceil(part.height/22)));
   const offset=y=>{
    const u=clamp((y-anchor)/length);
    const phase=t-lag*u;
    return amplitude*a*u*u*Math.sin(phase*2*Math.PI)*Math.sin(t*Math.PI)**2;
   };
   for(let i=0;i<steps;i++){
    const y=Math.round(part.height*i/steps),b=Math.round(part.height*(i+1)/steps);
    if(b===y)continue;
    const dx=offset(y),slope=(offset(b)-dx)/(b-y);
    ctx.setTransform(1,0,slope,1,tips.left+dx,tips.top+y);
    ctx.drawImage(part,0,y,part.width,b-y,0,0,part.width,b-y);
   }
  }
  function draw(t,lid){
   ctx.save();
   try{
    if(tips){
     const {left,top,width,height}=tips;
     ctx.resetTransform();
     ctx.beginPath();ctx.rect(left,top,width,height);ctx.clip();
     ctx.clearRect(left,top,width,height);
     if(parts.rear)swing(parts.rear,225,bottom(back),7,t,.18);
     ctx.resetTransform();
     ctx.drawImage(body,left,top);
     if(parts.front){
      if(moving)swing(parts.front,root,end,short?1.6:end<250?2.8:5,t,.09);
      else ctx.drawImage(parts.front,left,top);
     }
     ctx.resetTransform();
     if(parts.bird)ctx.drawImage(parts.bird,left,top);
    }
   }finally{ctx.restore();}
   if(eyes && lid!==previousLid){
    previousLid=lid;
    if(!lid)eyes.restore();
    else{
     ctx.save();
     try{
      ctx.resetTransform();
      ctx.clearRect(eyes.left,eyes.top,eyes.width,eyes.height);
      ctx.drawImage(lid===2?shut:half,eyes.left,eyes.top);
     }finally{ctx.restore();}
    }
   }
  }
  return {draw,restore,close,active:!!(eyes||tips),blink:!!eyes,
    pixels:buffers.reduce((n,c)=>n+c.width*c.height,0)+patches.reduce((n,p)=>n+p.width*p.height,0)};
 }catch(error){close();throw error;}
}
