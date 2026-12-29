import {gesture} from './studio-pose-arms.mjs';
import {stepPlan} from './studio-pose-step.mjs';

// Keep the original head, hair, accessories and backdrop in the destination
// camera. Pose only the clothed body between the two hair exposures. This
// also gives a portrait crop access to the original elbows and wrists.
export function studioPose(options){
 return options.framing!=='slot'&&['wave','victory','runway'].includes(options.pose)?options.pose:'idle';
}
export function poseStage(ctx,pose,male,skin,fit,garment,ground){
 // Include tall collars. The temporary plate uses the same maximum
 // edge as the studio and stays below its 1.6 million pixel budget.
 const x=100,y=174,width=460,height=866;
 const density=Math.min(1600/height,Math.max(1,ctx.getTransform().a));
 const c=document.createElement('canvas');
 c.width=Math.ceil(width*density);c.height=Math.ceil(height*density);
 const layer=c.getContext('2d');
 layer.setTransform(density,0,0,density,-x*density,-y*density);
 const source={c,x,y,density,skin,garment,print(target){target.drawImage(c,x,y,c.width/density,c.height/density)}};
 const arms=gesture(source,pose,male,fit);
 let dressed=false;
 function assemble(){
  if(dressed)return;
  dressed=true;
  const legs=stepPlan(source,pose,male,fit);
  ground?.(legs?.sole);
  arms.behind(ctx);
  ctx.save();
  const mask=new Path2D();
  mask.rect(0,0,680,1060);
  arms.cut(mask);ctx.clip(mask,'evenodd');
  if(legs){
   ctx.beginPath();ctx.rect(0,0,680,legs.hip+1);
   if(legs.hip<587){
    ctx.rect(0,legs.hip,221,587-legs.hip);
    ctx.rect(435,legs.hip,246,587-legs.hip);
   }
   ctx.clip();
  }
  source.print(ctx);
  ctx.restore();
  legs?.draw(ctx);
  arms.front(ctx);
 }
 return {
  body:layer,assemble,
  finish(){assemble();arms.finish(ctx)},
  close(){c.width=c.height=0}
 };
}
