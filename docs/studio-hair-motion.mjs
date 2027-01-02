// Hair follows the turn, then its free ends settle. The cropped plates use
// the stage's pixel grid so the final photograph needs no resampling.
import {womenCuts} from './studio-hair-women.mjs';

const atlasBox=p=>p&&[p[1],p[2],p[5],p[6]];
const clamp=t=>Math.max(0,Math.min(1,t));

// A plait resists bending near its tie. Loose hair starts following sooner.
// Do not move a lock into the fist on its way up or float it across a pin.
function offset(frame,lock,u){
 const t=frame.time;
 const phase=clamp((t-lock.lag*u)/(1-lock.lag*u));
 const pulse=Math.sin(phase*Math.PI)**1.5;
 const wave=frame.pose==='wave';
 const amount=wave?.35:frame.pose==='victory'?-1:frame.pose==='runway'?.85:-.53;
 const flex=lock.plait?u*u*u:u*u;
 return amount*lock.span*flex*pulse*Math.sin(Math.PI*(wave?3:2)*phase);
}

function surface(ctx,m,[x,y,w,h]){
 const {a,b,c,d,e,f}=m;
 const left=Math.max(0,Math.floor(a*x+Math.min(c*y,c*(y+h))+e)-3);
 const top=Math.max(0,Math.floor(d*y+Math.min(b*x,b*(x+w))+f)-3);
 const right=Math.min(ctx.canvas.width,Math.ceil(a*(x+w)+Math.max(c*y,c*(y+h))+e)+3);
 const bottom=Math.min(ctx.canvas.height,Math.ceil(d*(y+h)+Math.max(b*x,b*(x+w))+f)+3);
 if(right<=left||bottom<=top)return null;
 const canvas=document.createElement('canvas');
 canvas.width=right-left;canvas.height=bottom-top;
 const target=canvas.getContext('2d');
 target.setTransform(a,b,c,d,e-left,f-top);
 return {canvas,target,left,top};
}

function paint(ctx,part,frame){
 if(!part)return;
 const {canvas,left,top,span,root,length}=part;
 if(!span||!(frame.time>0&&frame.time<1)){
  ctx.drawImage(canvas,left,top);
  return;
 }
 // Split only at integer source rows. Extend the internal edges slightly
 // when the head rotates so two adjacent strips never reveal the background.
 const {width:w,height:h}=canvas;
 const start=Math.max(0,Math.min(h,Math.floor(root)));
 if(start)ctx.drawImage(canvas,0,0,w,start,left,top,w,start);
 const stride=Math.max(1,Math.ceil(length/7));
 const shift=y=>offset(frame,part,clamp((y-root)/length));
 for(let y=start;y<h;y+=stride){
  const end=Math.min(y+stride,h),dx=shift(y);
  const edge=y?Math.min(.55,y):0;
  ctx.save();
  ctx.translate(left+dx,top+y);
  ctx.transform(1,0,(shift(end)-dx)/(end-y),1,0,0);
  ctx.drawImage(canvas,0,y-edge,w,end-y+edge,0,-edge,w,end-y+edge);
  ctx.restore();
 }
}

// The rear length sits above the coat lining and under the face. Front
// locks cover pins but stay behind the perched bird and raised fingers.
// No plates are allocated for photos, reduced motion or short fringe.
export function movingHair(ctx,screen,{hair,hat,accessory,key,layers}){
 const cut=womenCuts[hair],plait=hair==='hair-plait';
 const tied=plait||hair==='hair-twins'||hair==='hair-low'||hair==='hair-silver';
 const front=cut?.front||atlasBox(layers[hair]);
 const rear=cut?.back||atlasBox(layers[hair+'-back']);
 const root=hat==='hat-sprout'?273:225;
 const backRoot=hair==='hair-wolf'?214:225;
 let pixels=0;
 function allocate(box,anchor,span,lag){
  if(!box||box[1]+box[3]<=anchor+15)return;
  const [x,y,w,h]=box;
  const end=y+h;
  // Only the front plate may also contain a fitted hat and ribbons.
  const rect=hat&&box===front?[Math.min(x,192),0,Math.max(x+w,470)-Math.min(x,192),Math.max(275,end)]:box;
  const part=surface(ctx,screen,rect);
  if(!part)return;
  pixels+=part.canvas.width*part.canvas.height;
  if(span){
   part.root=screen.d*anchor+screen.b*(x+w*.5)+screen.f-part.top;
   part.length=screen.d*(end-anchor);
   part.span=screen.a*span*Math.min(1,(end-anchor)/140);
   part.lag=lag;
  }
  return part;
 }
 // Keep the upper braid still over the lapel whether or not a pin is worn.
 const near=allocate(front,root,plait?14:tied?10:7,plait?.105:.065);
 if(near)near.plait=plait;
 const far=allocate(rear,backRoot,tied?14:11,tied?.16:.12);
 if(!near&&!far)return null;
 const face=far&&allocate([276,86,116,210],0,0,0);
 const inverse=screen.inverse();
 function place(part,frame){
  if(!part)return;
  ctx.save();
  ctx.transform(inverse.a,inverse.b,inverse.c,inverse.d,inverse.e,inverse.f);
  paint(ctx,part,frame);
  ctx.restore();
 }
 return {
  pixels,perched:accessory==='bird',
  layer(id){
   if(id===key)return near?.target;
   if(id===hair+'-back')return far?.target;
   if(id.includes('-face-'))return face?.target;
  },
  behind(frame){place(far,frame);place(face,frame)},
  ahead(frame){place(near,frame)},
  close(){for(const part of [far,face,near])if(part)part.canvas.width=part.canvas.height=0}
 };
}
