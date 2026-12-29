import {raisedHand,forearm} from './studio-pose-hands.mjs';
import {dolman,hoodieShoulder,hoodCuff} from './studio-sleeves.mjs';

// Separate left and right registrations are needed: the near elbow is
// visible in full while the opposite sleeve passes behind the rib cage.
const joints={
 woman:[
  {s:[273,296],e:[247,390],w:[190,493]},
  {s:[390,296],e:[419,387],w:[453,490]}
 ],
 man:[
  {s:[249,288],e:[222,389],w:[195,481]},
  {s:[404,285],e:[430,380],w:[451,481]}
 ]
};
const dist=([u,v],[x,y])=>Math.hypot(x-u,y-v);
const angle=([u,v],[x,y])=>Math.atan2(y-v,x-u);
// The photograph defines both bone lengths. Motion is a change of
// angle around the two sockets, so buttons and embroidery keep their size.
export function raisedArm(male,right,{wave=0,joy=1}={}){
 const {s,e,w}=joints[male?'man':'woman'][right?1:0];
 const sway=right?Math.max(-1,Math.min(1,wave)):0;
 const windup=right?0:1-Math.max(0,Math.min(1,joy));
 const upper=right?(male?.575:.435)+sway*.038:(male?2.645:2.72)-windup*.28;
 const fore=right?(male?.105:.14)+sway*(sway>0?.07:.16):(male?-.21:-.12)+windup*.26;
 const arm=dist(s,e),sleeve=dist(e,w);
 const elbow=[s[0]+Math.cos(upper)*arm,s[1]+Math.sin(upper)*arm];
 const wrist=[elbow[0]+Math.sin(fore)*sleeve,elbow[1]-Math.cos(fore)*sleeve];
 return {s,e,w,elbow,wrist,turn:fore+(right?.016+sway*(sway>0?.09:.165):.1)};
}

const puffs=new Set(['evergreen-spotlight','kite-field-gold','lemon-fair-top','lemon-fair-top-theme']);
const short=new Set(['rose-silk-top','m-deep-sea-top','kite-field-couture','prism-workshop-top',
 'kite-field-spotlight','lemon-fair-couture','rose-gate-couture','shell-bay-couture','evergreen-couture']);
const outline='#392233';
const leftCut=(male,id)=>id==='prism-workshop-top'?
 'M100 265L228 265L252 325L278 400L243 448L224 520H100Z':male?
 'M151 303L257 308Q267 336 262 374L260 431L246 469L225 520H100V303Z':
 'M126 307L285 315Q294 349 285 374L277 430L273 454L'+(id==='top-nocturne'?259:247)+' 488L224 520H90V311Z';
function rightCut(male,fit,{id,trim}){
 const end='L441 512H560V226L456 236Z';
 if(id==='rose-silk-top')return 'M385 252Q407 331 395 392Q401 423 420 462L423 486L429 505'+end;
 if(id==='m-prism-light-top')return 'M390 250Q407 340 405 377Q405 426 410 468L419 486L431 504'+end;
 // The near bead on a scalloped mantle belongs to the moving sleeve.
 if(male&&trim==='mantle-2')return 'M403 266Q400 341 398 377Q405 426 417 468L419 486L431 504'+end;
 if(male)return 'M403 266Q404 342 405 377Q405 426 417 468L419 486L431 504'+end;
 if(fit.upper.type==='blouse')return 'M405 291Q410 341 395 392Q401 423 420 462L423 486L429 505'+end;
 if(fit.upper.type==='open-coat')return 'M398 300Q420 334 405 373Q397 404 418 453L424 484L440 506'+end;
 return 'M396 300Q424 338 408 375Q397 405 419 450L427 482L432 504'+end;
}
function local(ctx,a,b,fn){
 ctx.save();ctx.translate(...a);ctx.rotate(angle(a,b)+Math.PI/2);
 ctx.lineCap=ctx.lineJoin='round';fn();ctx.restore();
}
// The dressed plate is fixed during a take. Read each swatch once.
function sampled(source,[u,v]){
 const tones=source.sleeveTones??=new Map();
 const key=u+','+v;
 if(tones.has(key))return tones.get(key);
 const {c,density,x,y}=source;
 const pixels=c.getContext('2d').getImageData(Math.round((u-x)*density)-3,Math.round((v-y)*density)-3,7,7).data;
 let r=0,g=0,b=0,n=0;
 for(let j=0;j<pixels.length;j+=4)if(pixels[j+3]>96){
  r+=pixels[j];g+=pixels[j+1];b+=pixels[j+2];n++;
 }
 const color=n?'rgb('+Math.round(r/n)+','+Math.round(g/n)+','+Math.round(b/n)+')':outline;
 tones.set(key,color);
 return color;
}

function topPanel(ctx,source,joint,male,right,bare){
 const {s,e,elbow}=joint;
 const d=dist(s,elbow);
 const puff=puffs.has(source.garment.id);
 const r=puff?27:source.garment.id==='rose-silk-top'?22:bare?16:male?20:18;
 local(ctx,elbow,s,()=>{
  const mask=new Path2D(puff?
   `M-22 7 Q-55 -43 -29 -${d*.83}Q-10 -${d+31} 17 -${d+9}
    C36 -${d*.78} 49 -45 23 7 Z`:
   `M-${r} 0L-${r+3} -${d*.76}
   Q-${r+4} -${d+12} 0 -${d+14}Q${r+2} -${d+13} ${r+1} -${d*.73}
   L${r} 0Q${r} ${r*.79} 0 ${r*.79}Q-${r} ${r*.79} -${r} 0Z`);
  ctx.fillStyle=sampled(source,[e[0],e[1]-9]);ctx.fill(mask);
  ctx.save();ctx.clip(mask);
  // On the turned striped tee the far cuff is hidden by the chest.
  // Use the matching exposed sleeve for that panel of the greeting.
  const same=right&&(source.garment.id==='top-stripe'||source.garment.id==='deep-sea-top'||source.garment.id==='kite-field-couture');
  const {e:a,s:b}=same?joints.woman[0]:joint;
  const k=same?d/dist(b,a):1;
  ctx.save();ctx.scale(same?-1:1,k);
  ctx.rotate(-angle(a,b)-Math.PI/2);ctx.translate(-a[0],-a[1]);
  source.print(ctx);ctx.restore();
  const fold=ctx.createLinearGradient(-r,0,r,0);
  fold.addColorStop(0,right?'#37152954':'#fff8e535');fold.addColorStop(.47,'#fffaf000');fold.addColorStop(1,right?'#fff9e024':'#38152348');
  ctx.fillStyle=fold;ctx.fill(mask);
  if(puff){
   ctx.strokeStyle='#ffefbd';ctx.lineWidth=2.5;
   ctx.stroke(new Path2D('M-28 -6Q0 -2 27 -6'));
  }
  ctx.restore();ctx.strokeStyle='#362131bd';ctx.lineWidth=1.25;ctx.stroke(mask);
 });
}

function sleeve(ctx,source,joint,male,right,bare){
 const {e,w,elbow,wrist}=joint;
 const d=dist(e,w);
 // Elbow-length styles expose the forearm between their turned hem
 // and the hand. Keep the actual cuff exposure with the upper sleeve.
 const length={'ice-crystal-top':.29,'moon-bridge-top':.44,
  'prism-light-top':.45,'deep-sea-top':.72,'meteor-spotlight':.47,'lemon-fair-spotlight':.47}[source.garment.id]||1;
 const lantern=source.garment.id==='top-nocturne';
 const r=male?20:18,u=male?17:16;
 raisedHand(ctx,{x:wrist[0],y:wrist[1],rotation:joint.turn,male,skin:source.skin,greeting:right});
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
  const mask=new Path2D(lantern?
    `M-19 ${start}l-4 12C-51 -99 -55 -17 -21 1Q0 30 24 4C47 -15 49 -79 23 ${start+14}L19 ${start}Z`:
    `M-${u} ${start}Q-${r+3} -${d*.55} -${r+1} -39
    Q-${r+3} -19 -${r} 3Q-${r-2} ${r} 0 ${r}Q${r} ${r} ${r} 4
    Q${r+4} -34 ${u} ${start}Q0 ${start+2} -${u} ${start}Z`);
  ctx.fillStyle=sampled(source,[(e[0]+w[0])/2,(e[1]+w[1])/2]);ctx.fill(mask);
  ctx.save();ctx.clip(mask);
  ctx.save();
  ctx.rotate(-angle(e,w)-Math.PI/2);ctx.translate(-e[0],-e[1]);source.print(ctx);
  ctx.restore();
  const beam=ctx.createLinearGradient(-r,0,r,0);
  beam.addColorStop(0,'#4d253d40');beam.addColorStop(.22,'#fffde516');
  beam.addColorStop(.37,'#fff5e825');beam.addColorStop(.68,'#ffe9c800');beam.addColorStop(1,'#4c1e3555');
  ctx.fillStyle=beam;ctx.fill(mask);
  if(source.garment.id==='m-top-mint')hoodCuff(ctx,source.garment.color,start);
  if(lantern){
   ctx.strokeStyle='#ffdc95';ctx.lineWidth=3;
   ctx.stroke(new Path2D('M-24 '+(start+8)+'h48'));
  }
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
// Find an unbroken channel of air between the resting hand and the
// skirt. The amount of clearance controls the excursion. When cloth
// touches the fingers the underlying plate cannot be separated safely.
function runwayArm(source,male,fit){
 const {x,y,density,c,garment}=source;
 const wide=fit.upper.type==='blouse'||garment.id==='m-prism-light-top';
 const left=male?212:208;
 const strip=c.getContext('2d').getImageData(Math.floor((left-x)*density),
  Math.floor((502-y)*density),Math.ceil(26*density),Math.ceil(84*density));
 const {width,height,data}=strip;
 let longest=0,edge=0,clear=0;
 for(let u=0;u<width;u++){
  let empty=true;
  for(let v=0;v<height;v++)if(data[4*(v*width+u)+3]>90){empty=false;break}
  clear=empty?clear+1:0;
  if(clear>longest){longest=clear;edge=u+1}
 }
 const gap=longest/density;
 if(gap<2)return null;
 const seam=left+(edge-longest/2)/density;
 const range=(wide?.052:.087)*Math.min(1,.3+gap/16);
 // For balloon sleeves, preserve the volume above the wrist. Shift
 // only the hand where the original cuff has room for a small turn.
 // Keep the red waist sash out of the flamenco jacket's moving sleeve.
 const upper=garment.id==='m-rose-gate-spotlight'?'M130 365H254L246 391L239 432':
  male?'M130 365H262L245 438':'M127 369H290L268 428';
 const mask=new Path2D((wide?'M127 485H'+(seam+2):upper)+'L'+seam+' 502V585H127Z');
 const px=wide?(male?194:190):male?235:259;
 const py=wide?485:365;
 return {mask,draw(ctx){
  const excursion=range*(.28+.72*(source.motion?.step??1));
  ctx.save();ctx.translate(px,py-(wide?1:4));ctx.rotate(excursion);
  ctx.translate(-px,-py);ctx.clip(mask);source.print(ctx);
  ctx.restore();
 }};
}

export function gesture(source,pose,male,fit){
 const right=pose==='wave',raised=right||pose==='victory';
 const joint=raised?raisedArm(male,right,source.motion):null;
 const {id,color}=source.garment;
 const remove=raised?new Path2D(right?rightCut(male,fit,source.garment):leftCut(male,id)):null;
 const prism=id==='prism-workshop-top';
 const bare=fit.upper.type==='tee'||short.has(id)||puffs.has(id);
 let swing;
 return {
  behind(ctx){if(right&&!prism)topPanel(ctx,source,joint,male,true,bare)},
  cut(path){
   if(raised){path.addPath(remove);return}
   if(pose!=='runway')return;
   if(source.armCut===undefined)source.armCut=runwayArm(source,male,fit);
   swing=source.armCut;
   if(swing)path.addPath(swing.mask);
  },
  front(ctx){
   if(raised&&!right&&!prism)topPanel(ctx,source,joint,male,false,bare);
   swing?.draw(ctx);
  },
  finish(ctx){
   if(!raised)return;
   if(prism)dolman(ctx,color,joint,right,false);
   if(right&&id==='m-top-mint')hoodieShoulder(ctx,color);
   sleeve(ctx,source,joint,male,right,bare);
   if(prism)dolman(ctx,color,joint,right,true);
  }
 };
}
