// Move each dressed leg with its own shoe, laces and ankle. The shared
// camera is 680 × 1060. All measurements below are in that camera.
const ankle=936,heelAngle=.235;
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
 // Measure the gaps and the back sole in one read, at the same scale
 // regardless of the phone's pixel density.
 const w=332,h=399,depth=504;
 const q=document.createElement('canvas');q.width=w;q.height=depth;
 const copy=q.getContext('2d');
 copy.drawImage(c,(160-source.x)*density,(526-source.y)*density,w*density,depth*density,0,0,w,depth);
 const a=copy.getImageData(0,0,w,depth).data;
 q.width=q.height=0;
 const split=[],gaps=[];
 for(let y=0;y<h;y++){
  let best=0,mid=0;
  for(let j=0;j<w;){
   if(a[4*(y*w+j)+3]>=110){j++;continue}
   const left=j;
   while(j<w&&a[4*(y*w+j)+3]<110)j++;
   if(left<2||j>=w-1||j-left<best||j<138||left>208)continue;
   best=j-left;mid=160+(j+left)/2;
  }
  split.push(mid);gaps.push(best);
 }
 let start=0;
 for(let j=0;j<h-13;j++)if(!split[j]&&!split[j+1]&&!split[j+2])start=j+3;
 // Keep flared and rolled shorts together until the legs clear the hem.
 const broad=a.subarray((54*w+47)*4,(54*w+68)*4).some((v,j)=>j%4===3&&v>80);
 start=Math.min(374,Math.max(start,(source.hemPivot||0)-526,
   fit.lower.type==='shorts'||broad?61:male?10:34));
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
 // Thick cuffs and raised decorations compete for space near the ankle.
 // A puff at the knee calls for a local bend, not a wide stance.
 function gap(y,n){
  let sum=0;
  for(let r=y-526;r<y-526+n;r++)sum+=gaps[r];
  return sum/n;
 }
 const visible=unit((705-hip)/70);
 const cuff=visible*smooth(unit((98-gap(855,66))/42));
 const knee=visible*smooth(unit((58-gap(740,55))/22));
 // Sample the rear outsole as it rolls onto the ball of the foot.
 const sole=[];
 for(let x=320;x<486;x++){
  for(let y=depth-1;y>=445;y--)if(a[4*(y*w+x-160)+3]>125){
   sole.push([x-390,y+526-ankle]);break;
  }
 }
 // The camera may put a high heel several pixels above or below the
 // canvas sneaker. Ground the roll on that shoe's own resting profile.
 const floor=sole.length?contact(sole,0).y:male?1008:1007;
 return {hip,near:cut(true),far:cut(false),cuff,knee,sole,floor,shaft:fit.bootHeight||0};
}

function station(joints,y,n){
 for(let j=1;j<joints.length;j++){
  const a=joints[j-1],b=joints[j];
  if(y<=b[0])return a[n]+(b[n]-a[n])*unit((y-a[0])/(b[0]-a[0]));
 }
 return joints.at(-1)[n];
}

// The turning shoe has its own sole profile. Small, rounded soles need
// less heel lift than a thick platform to keep the toe on the ground.
function contact(points,angle){
 const sin=Math.sin(angle),cos=Math.cos(angle);
 let low=-Infinity,ball=0;
 for(const [x,y] of points){
  const h=sin*x+cos*y;
  if(h>low){low=h;ball=cos*x-sin*y}
 }
 return {x:390+ball,y:ankle+low};
}

function progress(cut,step,trial){
 const span=1-.4*cut.cuff;
 const swing=unit(step/.86);
 const heel=trial?0:smooth(unit((step-.46)/.54));
 const rise=trial?38*step:24*Math.sin(Math.PI*swing)**2;
 const advance=trial?step*1.34:smooth(swing);
 const transfer=trial?0:smooth(unit((step-.76)/.24));
 return {span,advance,heel,rise,transfer};
}

function legTrack(cut,male,front,joy,motion){
 const {hip,knee,shaft}=cut;
 const {span,advance,heel,rise,transfer}=motion;
 const joints=stations[male?1:0],n=front?1:2;
 const origin=station(joints,hip,n),range=station(joints,ankle,n)-origin;
 const width=unit((932-hip)/(male?336:309));
 const bend=Math.max(hip,690);
 // The heel travels around the forefoot. Counter the ankle rotation
 // during support, leaving a short foreshortened roll after transfer.
 const reach=front?36+advance*(male?42:48)*span:-18+heel*8-13*transfer*span;
 const pitch=width*(front?(.205-.045*shaft)*joy:heelAngle*heel);
 const rearLift=!front&&pitch&&cut.sole.length?contact(cut.sole,pitch).y-cut.floor:0;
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
  // A padded knee needs clearance only near the joint. Let the ankle
  // return to its normal path before the heel starts to roll.
  const bendOut=(front?-1:1)*knee*6*(front?advance:heel)*(1-smooth(unit((y-780)/110)));
  const lead=front?(7-4*shaft)*rise/24:0;
  const dx=width*(rest+(cheer-rest)*joy+(lead+bendOut)*Math.sin(Math.PI*travel));
  const lift=front?width*(45*joy*flex+rise*smooth(unit(travel*1.28))):
                    rearLift*smooth(travel);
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
 // A stiff boot tilts from below the knee. Preserve the neutral stance
 // at both ends of a try-on and blend the correction into the first step.
 const stiffness=shaft*(joy||(front?unit(advance+rise/24):heel));
 if(stiffness&&hip<748){
  const j=result.findIndex(a=>a.y>=714),start=result[j],end=result.at(-1);
  for(let i=j+1;i<result.length-1;i++){
   const joint=result[i],t=(joint.y-start.y)/(end.y-start.y);
   for(const key of ['dx','lift','angle']){
    joint[key]+=stiffness*(start[key]+t*(end[key]-start[key])-joint[key]);
   }
  }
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
 const cut=source.legCut??=measure(source,male,fit);
 const {hip,near,far}=cut;
 const motion=progress(cut,step,source.motion?.pose==='idle');
 const leading=legTrack(cut,male,true,joy,motion);
 const trailing=legTrack(cut,male,false,joy,motion);
 // Keep both thighs attached to a swaying short hem. Ease to zero
 // above the ankle, leaving the contact point of each shoe unchanged.
 const drift=source.hemDrift?.(hip)||0;
 if(drift)for(const track of [leading,trailing])for(const joint of track){
  joint.dx+=drift*(1-smooth(unit((joint.y-hip)/Math.min(155,ankle-hip))));
 }
 function sole(x,y){
  const front=x<310;
  const {dx,lift,angle}=(front?leading:trailing).at(-1);
  if(front)return [x+dx-Math.sin(angle)*(y-ankle),y,Math.max(.28,1-lift*.026)];
  if(!angle||!cut.sole.length)return [x+dx,y,1];
  const toe=contact(cut.sole,angle);
  const roll=angle/heelAngle;
  return [x+dx+(toe.x-x)*roll,y+(toe.y-lift+2-y)*roll,1-lift*.009];
 }
 return {hip,drift,sole,draw(ctx){
  limb(ctx,source,far,trailing,390);
  limb(ctx,source,near,leading,224);
 }};
}
