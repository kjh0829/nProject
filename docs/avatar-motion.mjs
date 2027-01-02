// Blinks use the portrait painter with a fixed iris behind the moving lid.
const bottom=rect=>rect[2]+rect[6];
const clamp=t=>Math.max(0,Math.min(1,t));
function drop(canvas){canvas.width=canvas.height=0;}

// The near and far ear sit under different edges of the same hat. These
// are the first free rows below the fitted brim, ties or tassel in the
// portrait camera. The bonnet covers both ears down to its chin ribbons.
const temples={
 'hat-beret':[215,149], 'hat-sprout':[232,232],
 'hat-wizard':[180,194], 'hat-blossom':[159,181],
 'hat-coast':[196,155], 'hat-starlit':[151,192],
 'hat-forest':[190,188], 'hat-cafe':[197,157]
};

// Short-lived crops share the exact pixel grid of the visible canvas. Build
// them once on the serial studio queue, never decode or repaint clothes at
// animation frame rate.
export async function prepareMotion(canvas,render,layers,outfit){
 const ctx=canvas.getContext('2d');
 const {a,b:turn,c:skew,d,e,f}=ctx.getTransform();
 const buffers=[];
 const patches=[];
 const close=()=>{for(const c of buffers)drop(c);buffers.length=patches.length=0;};
 function area(x,y,r,b){
  const low=Math.min(skew*y,skew*b),high=Math.max(skew*y,skew*b);
  const left=Math.max(0,Math.floor(a*x+e+low)),top=Math.max(0,Math.floor(d*y+f+Math.min(turn*x,turn*r)));
  const width=Math.min(canvas.width,Math.ceil(a*r+e+high))-left;
  const height=Math.min(canvas.height,Math.ceil(d*b+f+Math.max(turn*x,turn*r)))-top;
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
  const eyes=canvas.dataset.face!=='calm' && area(302,151,381,189);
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
  const fixed=Math.max(short?174:197,outfit.accessory==='acc-glasses'?193:0);
  const sides=!back&&(short||hair==='hair-peach')&&temples[outfit.hat]?.map(y=>Math.max(y,fixed));
  const root=sides?Math.min(...sides):Math.max(fixed,band);
  const moving=end-root>8;
  const start=moving?Math.min(root,back?225:root):225;
  const lowest=Math.max(moving?end:0,back?bottom(back):0);
  const leftEdge=Math.min(front[1],back?.[1]??Infinity)-10;
  const rightEdge=short&&!sides?302:Math.max(front[1]+front[5],back?back[1]+back[5]:0)+10;
  const tips=lowest>start&&area(leftEdge,start,rightEdge,lowest+3);
  // Clip each temple outside the lenses on the rotated screen. Do not
  // redraw a covered side, the bridge, or the ribbon crossing the chin.
  const locks=[];
  if(tips&&sides){
   for(const [i,y] of sides.entries()){
    const edge=Math.round((i?383:300)*a+e+(i?Math.max:Math.min)(skew*start,skew*lowest));
    const l=i?Math.max(edge,tips.left):tips.left;
    const r=i?tips.left+tips.width:Math.min(edge,tips.left+tips.width);
    const x=turn<0?(i?383:leftEdge):(i?rightEdge:300);
    const top=Math.ceil(y*d+f+turn*x);
    if(end-y>8&&r>l&&top<tips.top+tips.height)locks.push({l,r,top,x,y});
   }
  }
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
    // A victory pose rotates the crop. Project the lower corners just
    // like area() does. A combined crown can also extend past the hair.
    const edge=role==='rear'?bottom(back):role==='front'?Math.max(bottom(front),band):bottom(layers[key]);
    const last=Math.ceil(edge*d+f+Math.max(turn*leftEdge,turn*rightEdge));
    part.height=Math.min(tips.height,Math.max(1,last-tips.top+2));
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
  function swing(part,from,to,amplitude,t,lag,anchorX=335){
   // A damped wave travels from the free lock's anchor to its tip.
   const anchor=from*d+f+turn*anchorX-tips.top,length=(to-from)*d;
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
  function paintTips(t,lock){
   ctx.save();
   try{
     const {left,top,width,height}=tips;
     ctx.resetTransform();
     ctx.beginPath();
     if(lock)ctx.rect(lock.l,lock.top,lock.r-lock.l,height);
     else ctx.rect(left,top,width,height);
     ctx.clip();
     ctx.clearRect(left,top,width,height);
     if(parts.rear)swing(parts.rear,225,bottom(back),7,t,.18);
     ctx.resetTransform();
     ctx.drawImage(body,left,top);
     if(parts.front){
      if(moving)swing(parts.front,lock?.y??root,end,short?1.6:end<250?2.8:5,t,.09,lock?.x);
      else ctx.drawImage(parts.front,left,top);
     }
     ctx.resetTransform();
     if(parts.bird)ctx.drawImage(parts.bird,left,top);
   }finally{ctx.restore();}
  }
  function draw(t,lid){
   if(tips){
    if(sides){for(const lock of locks)paintTips(t,lock);}
    else paintTips(t);
   }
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
