import {raisedHand,forearm} from './studio-pose-hands.mjs';

// Separate left and right registrations are needed: the near elbow is
// visible in full while the opposite sleeve passes behind the rib cage.
const joints={
 woman:[
  {s:[273,296],e:[247,390],w:[190,493],elbow:[192,351],wrist:[184,241]},
  {s:[390,296],e:[419,387],w:[453,490],elbow:[468,357],wrist:[472,246]}
 ],
 man:[
  {s:[249,288],e:[222,389],w:[195,481],elbow:[166,351],wrist:[184,239]},
  {s:[404,285],e:[430,380],w:[451,481],elbow:[481,357],wrist:[469,241]}
 ]
};
const dist=([u,v],[x,y])=>Math.hypot(x-u,y-v);
const angle=([u,v],[x,y])=>Math.atan2(y-v,x-u);
const outline='#392233';
const leftCut=(male,id)=>male?
 'M151 303L257 308Q267 336 262 374L260 431L246 469L225 520H100V303Z':
 'M126 307L285 315Q294 349 285 374L277 430L273 454L'+(id==='top-nocturne'?259:247)+' 488L224 520H90V311Z';
function rightCut(male,fit,id){
 const end='L441 512H560V226L456 236Z';
 if(male)return 'M408 275Q404 342 405 377Q405 426 '+(id==='m-prism-light-top'?410:417)+' 468L419 486L431 504'+end;
 if(fit.upper.type==='blouse')return 'M405 291Q410 341 395 392Q401 423 420 462L423 486L429 505'+end;
 if(fit.upper.type==='open-coat')return 'M398 300Q420 334 405 373Q397 404 418 453L424 484L440 506'+end;
 return 'M396 300Q424 338 408 375Q397 405 419 450L427 482L432 504'+end;
}
function local(ctx,a,b,fn){
 ctx.save();ctx.translate(...a);ctx.rotate(angle(a,b)+Math.PI/2);
 ctx.lineCap=ctx.lineJoin='round';fn();ctx.restore();
}
function sampled(source,[u,v]){
 const {c,density,x,y}=source;
 const pixels=c.getContext('2d').getImageData(Math.round((u-x)*density)-3,Math.round((v-y)*density)-3,7,7).data;
 let r=0,g=0,b=0,n=0;
 for(let j=0;j<pixels.length;j+=4)if(pixels[j+3]>96){
  r+=pixels[j];g+=pixels[j+1];b+=pixels[j+2];n++;
 }
 return n?'rgb('+Math.round(r/n)+','+Math.round(g/n)+','+Math.round(b/n)+')':outline;
}

function topPanel(ctx,source,joint,male,right,bare){
 const {s,e,elbow}=joint;
 const d=dist(s,elbow);
 const r=bare?16:male?20:18;
 local(ctx,elbow,s,()=>{
  const mask=new Path2D(`M-${r} 0L-${r+3} -${d*.76}
   Q-${r+4} -${d+12} 0 -${d+14}Q${r+2} -${d+13} ${r+1} -${d*.73}
   L${r} 0Q${r} ${r*.79} 0 ${r*.79}Q-${r} ${r*.79} -${r} 0Z`);
  ctx.fillStyle=sampled(source,[e[0],e[1]-9]);ctx.fill(mask);
  ctx.save();ctx.clip(mask);
  // On the turned striped tee the far cuff is hidden by the chest.
  // Use the matching exposed sleeve for that panel of the greeting.
  const same=right&&(source.garment.id==='top-stripe'||source.garment.id==='deep-sea-top'||source.garment.id==='kite-field-couture');
  const {e:a,s:b}=same?joints.woman[0]:joint;
  const k=d/dist(b,a);
  ctx.save();ctx.scale(same?-1:1,k);
  ctx.rotate(-angle(a,b)-Math.PI/2);ctx.translate(-a[0],-a[1]);
  source.print(ctx);ctx.restore();
  const fold=ctx.createLinearGradient(-r,0,r,0);
  fold.addColorStop(0,right?'#37152954':'#fff8e535');fold.addColorStop(.47,'#fffaf000');fold.addColorStop(1,right?'#fff9e024':'#38152348');
  ctx.fillStyle=fold;ctx.fill(mask);
  ctx.restore();ctx.strokeStyle='#362131bd';ctx.lineWidth=1.25;ctx.stroke(mask);
 });
}

function sleeve(ctx,source,joint,male,right,bare){
 const {e,w,elbow,wrist}=joint;
 const d=dist(elbow,wrist),rotation=angle(elbow,wrist)+Math.PI/2;
 const stretch=d/dist(e,w);
 // Elbow-length styles expose the forearm between their turned hem
 // and the hand. Keep the actual cuff exposure with the upper sleeve.
 const length={'ice-crystal-top':.29,'moon-bridge-top':.44,
  'prism-light-top':.45,'deep-sea-top':.72}[source.garment.id]||1;
 const r=male?20:18,u=male?17:16;
 raisedHand(ctx,{x:wrist[0],y:wrist[1],rotation:rotation+(right?.078:.07),male,skin:source.skin,greeting:right});
 local(ctx,elbow,wrist,()=>{
  if(bare||length<1)forearm(ctx,source.skin,d,male);
  if(bare){
   if(male){
    // Preserve both the brass watch and braided band at their respective
    // wrist sockets, isolated from the sailor sleeve at the elbow.
    ctx.save();ctx.translate(0,-d+9);
    ctx.rotate(-angle(e,w)-Math.PI/2);
    ctx.translate(right?-448:-198,right?-473:-477);
    ctx.clip(new Path2D(right?'M428 466L460 458L466 477L437 487Z':'M184 465L219 472L212 489L180 481Z'));
    source.print(ctx);ctx.restore();
   }
   return;
  }
  const start=-d*length;
  const mask=new Path2D(`M-${u} ${start}Q-${r+3} -${d*.55} -${r+1} -39
    Q-${r+3} -19 -${r} 3Q-${r-2} ${r} 0 ${r}Q${r} ${r} ${r} 4
    Q${r+4} -34 ${u} ${start}Q0 ${start+2} -${u} ${start}Z`);
  ctx.fillStyle=sampled(source,[(e[0]+w[0])/2,(e[1]+w[1])/2]);ctx.fill(mask);
  ctx.save();ctx.clip(mask);
  ctx.save();
  ctx.scale(1,stretch);
  ctx.rotate(-angle(e,w)-Math.PI/2);ctx.translate(-e[0],-e[1]);source.print(ctx);
  ctx.restore();
  const beam=ctx.createLinearGradient(-r,0,r,0);
  beam.addColorStop(0,'#4d253d40');beam.addColorStop(.22,'#fffde516');
  beam.addColorStop(.37,'#fff5e825');beam.addColorStop(.68,'#ffe9c800');beam.addColorStop(1,'#4c1e3555');
  ctx.fillStyle=beam;ctx.fill(mask);
  const shade=ctx.createLinearGradient(0,-25,0,r);
  shade.addColorStop(0,'#2b112100');shade.addColorStop(1,'#2b112162');
  ctx.fillStyle=shade;ctx.fill(mask);
  if(length===1){
   ctx.fillStyle='#1c102920';ctx.fill(new Path2D('M-24 -14L12 -1L-26 -6ZM20 -26L-9 -16L22 -20Z'));
   ctx.fillStyle='#ffefd827';ctx.fill(new Path2D('M-17 -12L10 0L-14 -8Z M20 -26L-10 -16L23 -24Z'));
  }
  ctx.restore();
  ctx.strokeStyle='#342035cc';ctx.lineWidth=1.42;ctx.stroke(mask);
 });
}
export function gesture(source,pose,male,fit){
 const right=pose==='wave',raised=pose!=='runway';
 const joint=joints[male?'man':'woman'][right?1:0];
 const id=source.garment.id;
 const remove=new Path2D(right?rightCut(male,fit,id):leftCut(male,id));
 const bare=fit.upper.type==='tee'||['rose-silk-top','m-deep-sea-top','kite-field-couture'].includes(id);
 // The leading leg takes the opposite arm forward. Swing the sleeve
 // from just above the elbow while preserving the actual hand and cuff.
 let swing=!raised&&fit.upper.type!=='blouse'&&id!=='m-prism-light-top';
 const move=new Path2D(male?
  'M130 365H262L245 438L224 509L218 584H130Z':
  'M127 369H290L268 428L228 494L213 585H127Z');
 return {
  behind(ctx){if(raised&&right)topPanel(ctx,source,joint,male,true,bare)},
  cut(path){
   if(raised){path.addPath(remove);return}
   if(!swing)return;
   // A bow or a full overskirt can reach into the hand clearance.
   // Let the leading arm hang straight on those looks.
   const {x,y,density,c}=source;
   const strip=c.getContext('2d').getImageData(Math.floor((219-x)*density),Math.floor((502-y)*density),
    Math.ceil(8*density),Math.ceil(87*density)).data;
   for(let i=3;i<strip.length;i+=4)if(strip[i]>90){swing=false;return}
   path.addPath(move);
  },
  front(ctx){
   if(raised&&!right)topPanel(ctx,source,joint,male,false,bare);
   if(swing){
    const x=male?235:259;
    ctx.save();ctx.translate(x,361);ctx.rotate(.087);ctx.translate(-x,-365);
    ctx.clip(move);source.print(ctx);ctx.restore();
   }
  },
  finish(ctx){if(raised)sleeve(ctx,source,joint,male,right,bare)}
 };
}
