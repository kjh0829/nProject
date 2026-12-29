// Move each dressed leg with its own shoe, laces and ankle. The shared
// camera is 680 × 1060. All measurements below are in that camera.
const ankle=936;
const stations=[
 [[557,0,0],[593,3,-9],[623,9,-19],[664,21,-35],[694,36,-45],
  [719,51,-53],[744,67,-60],[773,79,-66],[799,88,-72],[850,100,-83],[897,107,-95],[936,109,-98]],
 [[536,0,0],[562,2,-3],[588,9,-11],[630,19,-22],[676,30,-35],
  [707,42,-42],[738,51,-48],[783,67,-61],[834,83,-75],[875,95,-87],[908,100,-94],[936,101,-96]]
];
const unit=n=>Math.max(0,Math.min(1,n));
const smooth=t=>t*t*(3-2*t);

// Find the actual space between the thighs, below a skirt or coat. This
// mask is independent of pose, so a moving leg never cuts into the hem.
function measure(source,male,fit){
 const {c,density}=source;
 const w=332,h=399;
 const q=document.createElement('canvas');q.width=w;q.height=h;
 const copy=q.getContext('2d');
 copy.drawImage(c,(160-source.x)*density,(526-source.y)*density,w*density,h*density,0,0,w,h);
 const a=copy.getImageData(0,0,w,h).data;
 q.width=q.height=0;
 const split=[];
 for(let y=0;y<h;y++){
  let best=0,mid=0;
  for(let j=0;j<w;){
   if(a[4*(y*w+j)+3]>=110){j++;continue}
   const left=j;
   while(j<w&&a[4*(y*w+j)+3]<110)j++;
   if(left<2||j>=w-1||j-left<best||j<138||left>208)continue;
   best=j-left;mid=160+(j+left)/2;
  }
  split.push(mid);
 }
 let start=0;
 for(let j=0;j<h-13;j++)if(!split[j]&&!split[j+1]&&!split[j+2])start=j+3;
 // Keep flared and rolled shorts together until the legs clear the hem.
 const broad=a.subarray((54*w+47)*4,(54*w+68)*4).some((v,j)=>j%4===3&&v>80);
 start=Math.min(374,Math.max(start,fit.lower.type==='shorts'||broad?61:male?10:34));
 const hip=start+526;
 function cut(front){
  const edge=front?88:591;
  const path=new Path2D();
  path.moveTo(edge,hip);
  let last=split[start]||split[start+2]||332;
  for(let y=start;y<h;y+=5){
   if(split[y])last=split[y];
   path.lineTo(last,y+526);
  }
  path.lineTo(last,1056);path.lineTo(edge,1056);
  // The hanging hands stay with the arms, independent of the leg.
  if(hip<587){
   path.lineTo(edge,587);
   const inner=front?221:435;
   path.lineTo(inner,587);path.lineTo(inner,hip);
  }
  path.closePath();
  return path;
 }
 return {hip,near:cut(true),far:cut(false)};
}

function station(joints,y,n){
 for(let j=1;j<joints.length;j++){
  const a=joints[j-1],b=joints[j];
  if(y<=b[0])return a[n]+(b[n]-a[n])*unit((y-a[0])/(b[0]-a[0]));
 }
 return joints.at(-1)[n];
}

// Shift the feet inwards in the fitting room. On the runway the leading
// foot comes towards the centre but the trailing toe is still visible.
// Interpolate from that same resting stance, including the support leg.
function legTrack(hip,male,front,joy,step){
 const joints=stations[male?1:0],n=front?1:2;
 const origin=station(joints,hip,n),range=station(joints,ankle,n)-origin;
 const width=unit((932-hip)/(male?336:309));
 const bend=Math.max(hip,690);
 const reach=front?36+step*(male?42:48):-18-step*(male?21:24);
 const pitch=width*(front?.205*joy:.235*step);
 // A long dress can hide the shin past the normal pivot. Keep the
 // shared hem horizontal all the way to its last solid row.
 const pivot=Math.max(748,hip),turn=Math.min(151,ankle-pivot);
 const result=[];
 function add(y){
  const travel=(y-hip)/(ankle-hip);
  const k=(station(joints,y,n)-origin)/range;
  const t=unit((y-bend)/(ankle-bend)),flex=t*t*(2-t);
  const rest=reach*k;
  const cheer=front?-34*flex:-29*travel;
  const dx=width*(rest+(cheer-rest)*joy);
  const lift=width*(front?45*joy*flex:30*step*smooth(travel));
  const angle=pitch*unit((y-pivot)/turn);
  result.push({y,dx,lift,angle});
 }
 add(hip);
 if(front&&joy){
  if(bend>hip)add(bend);
  for(const t of [.17,.36,.5,.58,.66,.74,.82,.9,.96])add(bend+t*(ankle-bend));
  add(ankle);
 }else{
  for(const [y] of joints)if(y>hip)add(y);
 }
 return result;
}

// Clip each band to the angle of the next one. A horizontal crop would
// open a wedge at the outside of the turning calf, particularly on boots.
function limb(ctx,source,mask,leg,pivot){
 const bleed=Math.min(3,1.15/Math.max(.1,ctx.getTransform().a));
 for(let j=0;j<leg.length;j++){
  const a=leg[j],b=leg[j+1];
  ctx.save();
  ctx.translate(pivot+a.dx,a.y-a.lift);
  if(b){
   const run=b.y-a.y,slope=(b.dx-a.dx)/run,scale=1-(b.lift-a.lift)/run;
   const fall=Math.sin(b.angle-a.angle)/(scale*Math.cos(b.angle)-slope*Math.sin(b.angle));
   ctx.transform(Math.cos(a.angle),Math.sin(a.angle),slope,scale,0,0);
   ctx.beginPath();ctx.moveTo(-150,0);ctx.lineTo(150,0);
   ctx.lineTo(150,run+bleed+150*fall);ctx.lineTo(-150,run+bleed-150*fall);
   ctx.clip();
  }else{
   // Keep the heel and toe together around the actual ankle of each leg.
   ctx.rotate(a.angle);
   ctx.beginPath();ctx.rect(-150,0,300,124);ctx.clip();
  }
  ctx.translate(-pivot,-a.y);
  ctx.clip(mask);
  source.print(ctx);
  ctx.restore();
 }
}

export function stepPlan(source,pose,male,fit){
 const joy=pose==='victory'?unit(source.motion?.joy??1):0;
 const step=pose==='runway'?unit(source.motion?.step??1):0;
 // A single dressed plate can be reused for every animation sample.
 const {hip,near,far}=source.legCut??=measure(source,male,fit);
 const leading=legTrack(hip,male,true,joy,step);
 const trailing=legTrack(hip,male,false,joy,step);
 function sole(x,y){
  const front=x<310;
  const {dx,lift,angle}=(front?leading:trailing).at(-1);
  // A raised shoe leaves a lighter shadow on the floor. Move the back
  // contact towards the ball of the foot as the heel comes up.
  const offset=front?-Math.sin(angle)*(y-ankle):lift*.36;
  return [x+dx+offset,y-(front?0:lift*.5),1-lift*.014];
 }
 return {hip,sole,draw(ctx){
  limb(ctx,source,far,trailing,390);
  limb(ctx,source,near,leading,224);
 }};
}
