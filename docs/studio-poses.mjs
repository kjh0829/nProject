import {gesture} from './studio-pose-arms.mjs';
import {movingHair} from './studio-hair-motion.mjs';
import {stepPlan} from './studio-pose-step.mjs';

export function studioPose(options){
 return options.framing!=='slot'&&['wave','victory','runway'].includes(options.pose)?options.pose:'idle';
}

// Distances are in the garment camera. The pelvis separates the shoulder
// turn from the planted shoe. Never turn the floor with the upper body.
function turn(ctx,angle){
 ctx.translate(335,516);ctx.rotate(angle);ctx.translate(-335,-516);
}
function buffer(w,h){
 const c=document.createElement('canvas');
 c.width=Math.ceil(w);c.height=Math.ceil(h);
 return c;
}

// Continue the shoulder rotation through the waist. Each band ends on
// the next band's slope so there is no cut across a belt or a long coat.
function torso(ctx,source,legs,arms,angle){
 const mask=new Path2D();
 mask.rect(0,0,680,1060);arms.cut(mask);
 function print(){
  ctx.clip(mask,'evenodd');source.print(ctx);
 }
 ctx.save();
 if(angle){
  ctx.save();turn(ctx,angle);
  ctx.beginPath();ctx.rect(0,0,680,420);ctx.clip();print();ctx.restore();
  for(let i=0;i<6;i++){
   const y=418+i*18,a=angle*(1-i/6),b=angle*(1-(i+1)/6);
   const start=(516-y)*Math.sin(a),end=(498-y)*Math.sin(b);
   const slope=(end-start)/18;
   const fall=Math.sin(b-a)/(Math.cos(b)-slope*Math.sin(b));
   ctx.save();ctx.translate(335+start,y);
   ctx.transform(Math.cos(a),Math.sin(a),slope,1,0,0);
   ctx.beginPath();ctx.moveTo(-240,0);ctx.lineTo(240,0);
   ctx.lineTo(240,20+240*fall);ctx.lineTo(-240,20-240*fall);ctx.clip();
   ctx.translate(-335,-y);print();ctx.restore();
  }
 }
 const from=angle?526:0;
 // A short, closed skirt follows the pelvis, then catches up with
 // the leading leg. Only the free part below the fingertips moves.
 const shift=legs.drift||0;
 const root=shift?Math.max(587,legs.hip-134):legs.hip;
 if(shift){
  ctx.save();
  ctx.translate(0,root);
  ctx.transform(1,0,shift/(legs.hip-root),1,0,0);
  ctx.beginPath();ctx.rect(0,0,680,legs.hip+1-root);ctx.clip();
  ctx.translate(0,-root);print();ctx.restore();
 }
 ctx.beginPath();ctx.rect(0,from,680,root+1-from);
 if(legs.hip<587){
  ctx.rect(0,legs.hip,221,587-legs.hip);
  ctx.rect(435,legs.hip,246,587-legs.hip);
 }
 ctx.clip();print();ctx.restore();
}

// A live stage can replay a short gesture from the same dressed plate.
// Still exports and wardrobe cards never retain these buffers.
export function poseStage(ctx,motion,male,skin,fit,garment,ground,receive,hair,head){
 const pose=motion.pose==='idle'?'stance':motion.pose;
 // A free hem can straddle the legs without baking either end pose
 // into the static body and back plates. Stills use the same passes.
 const drape=motion.drape={};
 const camera=ctx.getTransform();
 const x=100,y=174,width=460,height=866;
 const density=Math.min(1600/height,Math.max(1,camera.a));
 const c=buffer(width*density,height*density);
 const layer=c.getContext('2d',{willReadFrequently:true});
 layer.setTransform(density,0,0,density,-x*density,-y*density);
 const source={c,x,y,density,skin,garment,hair,motion,print(target){
  target.drawImage(c,x,y,c.width/density,c.height/density);
 }};
 if(!male&&(fit.lower.skirt||fit.lower.type==='skirt')){
  source.hemDrift=hip=>{
   // Independent linings and trains already have their own cloth pass.
   if(drape.pivot||hip<=595)return 0;
   const {step,pose,trail,joy}=source.motion;
   const length=Math.min(1,(hip-595)/85);
   const drive=pose==='runway'?Math.sin(Math.PI*step)*4.4+trail*43:
    pose==='victory'?-Math.sin(Math.PI*joy)*3.8:
    pose==='idle'?(step<1?step*6:trail*155):0;
   return Math.abs(drive)<.001?0:length*drive;
  };
 }
 turn(ctx,motion.tilt);
 const screen=ctx.getTransform();
 const locks=receive&&head?movingHair(ctx,screen,head):null;
 let bag,bagCut,ornament,front,back,assembled=false,handedOff=false,closed=false;
 if(receive){
  front=buffer(ctx.canvas.width,ctx.canvas.height).getContext('2d');
  front.setTransform(screen);
 }
 function project(image,frame,behind){
  ctx.save();
  const delta=frame.tilt-motion.tilt;
  if(delta||behind&&frame.trail){
   ctx.setTransform(camera);
   turn(ctx,delta);
   if(behind&&frame.trail){
    // Keep the face and back hair rigid while the loose train follows.
    ctx.save();ctx.beginPath();ctx.rect(-400,-200,1500,717);ctx.clip();
    const inverse=camera.inverse();
    ctx.transform(inverse.a,inverse.b,inverse.c,inverse.d,inverse.e,inverse.f);
    ctx.drawImage(image,0,0);ctx.restore();
    ctx.beginPath();ctx.rect(-400,516,1500,700);ctx.clip();
    ctx.transform(1,0,frame.trail,1,-frame.trail*516,0);
   }
   const m=camera.inverse();
   ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
  }else ctx.resetTransform();
  ctx.drawImage(image,0,0);
  ctx.restore();
 }
 function dressed(frame){
  source.motion=frame;
  source.hemPivot=drape.pivot;
  const arms=gesture(source,pose,male,fit);
  const legs=stepPlan(source,pose==='stance'&&frame.step<1?'runway':pose,male,fit);
  ctx.save();
  try{
   ctx.setTransform(camera);
   drape.lining?.(ctx,frame);
   ground?.(legs.sole);
   ctx.save();turn(ctx,frame.tilt);arms.behind(ctx);ctx.restore();
   torso(ctx,source,legs,arms,frame.tilt);
   legs.draw(ctx);
   drape.front?.(ctx,frame);
   turn(ctx,frame.tilt);
   arms.front(ctx);
   return arms;
  }finally{ctx.restore()}
 }
 function draw(frame){
  if(locks){
   ctx.save();
   ctx.setTransform(camera);
   turn(ctx,frame.tilt);
   locks.behind(frame);
   ctx.restore();
  }
  const arms=dressed(frame);
  ctx.save();
  try{
   ctx.setTransform(camera);
   turn(ctx,frame.tilt);
   bag?.(ctx,frame);
   if(locks?.perched)locks.ahead(frame);
   project(front.canvas,frame,false);
   if(locks&&!locks.perched)locks.ahead(frame);
   ornament?.(ctx,frame);
   arms.finish(ctx);
  }finally{ctx.restore()}
 }
 let arms;
 function assemble(){
  if(assembled)return;
  assembled=true;
  if(front){
   back=buffer(ctx.canvas.width,ctx.canvas.height);
   back.getContext('2d').drawImage(ctx.canvas,0,0);
   return;
  }
  // In a still, front hair and props are painted directly between the
  // upper arm pass and the raised wrist.
  arms=dressed(motion);
 }
 function dispose(){
  if(closed)return;
  closed=true;
  locks?.close();
  for(const part of [c,back,front?.canvas,bagCut])if(part)part.width=part.height=0;
 }
 return {
  body:layer,front:front||ctx,assemble,headLayer:locks?.layer,
  setOrnament:front?paint=>{ornament=paint}:null,
  setBag:front?(paint,cut)=>{bag=paint;bagCut=cut}:null,
  finish(){
   assemble();
   if(!front){arms.finish(ctx);return;}
   draw(motion);
   receive({
    pixels:(locks?.pixels||0)+c.width*c.height+back.width*back.height*2+(bagCut?bagCut.width*bagCut.height:0),
    draw(frame=motion){
     if(closed)return;
     ctx.save();ctx.resetTransform();ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
     project(back,frame,true);ctx.restore();draw(frame);
    },
    close:dispose
   });
   handedOff=true;
  },
  close(){if(!handedOff)dispose()}
 };
}
