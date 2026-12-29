// Articulate each leg *before* the front overlap. The source includes
// skin, cuffs, socks, shoe straps and laces fitted by the ordinary studio
// renderer. The shoe and its ankle patch travel as a single rigid unit.
export function stepPlan(source,pose,male,fit){
 if(pose==='wave')return;
 const {c,density}=source;
 // Follow the actual space between the thighs. A long hem or a train
 // may keep the legs hidden well past the knee. Leave the fabric intact.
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
 // Start at the last unbroken row of the skirt, not at a slit in the bodice.
 let start=0;
 for(let j=0;j<h-13;j++)if(!split[j]&&!split[j+1]&&!split[j+2])start=j+3;
 // Keep flared and rolled shorts together until the legs clear the hem.
 const broad=[...a.slice((54*w+47)*4,(54*w+68)*4)].some((v,j)=>j%4===3&&v>80);
 start=Math.min(374,Math.max(start,fit.lower.type==='shorts'||broad?61:male?10:34));
 const hip=start+526;
 const width=Math.min(1,(932-hip)/(male?336:309));
 const victory=pose==='victory';
 const anchorX=split[start]||split[start+2]||332;
 const near=[],far=[];
 let last=anchorX;
 for(let y=start;y<h;y+=5){
  if(split[y])last=split[y];
  near.push([last,y+526]);far.push([last,y+526]);
 }
 // Joint stations are measured separately for the two bodies. The
 // leading ankle is just past the centre of the original stance. The
 // back heel leaves the floor; the ball of the foreground foot stays put.
 const ankle=936;
 const stride=width*(male?101:109);
 const back=width*(male?-96:-98);
 function sole(x,y){
  if(x>=310)return victory?[x,y]:[x+back,y-width*49];
  if(!victory)return [x+stride,y];
  const pitch=.26*width;
  return [x-40*width+Math.sin(pitch)*(y-ankle),y-26*width+(Math.cos(pitch)-1)*(y-ankle)];
 }
 const joints=male?
  [[536,0,0],[562,2,-3],[588,9,-11],[630,19,-22],[676,30,-35],
   [707,42,-42],[738,51,-48],[783,67,-61],[834,83,-75],[875,95,-87],[908,100,-94],[936,101,-96]]:
  [[557,0,0],[593,3,-9],[623,9,-19],[664,21,-35],[694,36,-45],
   [719,51,-53],[744,67,-60],[773,79,-66],[799,88,-72],[850,100,-83],[897,107,-95],[936,109,-98]];
 function station(y,n){
  for(let j=1;j<joints.length;j++){
   const a=joints[j-1],b=joints[j];
   if(y<=b[0])return a[n]+(b[n]-a[n])*Math.max(0,(y-a[0])/(b[0]-a[0]));
  }
  return joints.at(-1)[n];
 }
 function limb(ctx,front){
  const path=front?near:far,edge=front?88:591;
  const mask=new Path2D();
  mask.moveTo(edge,hip);
  for(const p of path)mask.lineTo(...p);
  mask.lineTo(last,1056);mask.lineTo(edge,1056);
  if(hip<587){
   mask.lineTo(edge,587);
   const inner=front?221:435;
   mask.lineTo(inner,587);mask.lineTo(inner,hip);
  }
  mask.closePath();
  const leg=[];
  const key=(y,dx,lift=0)=>leg.push({y,dx,lift});
  key(hip,0);
  if(victory){
   if(front){
    const bend=Math.max(hip,682);
    if(bend>hip)key(bend,0);
    for(const t of [.17,.36,.50,.58,.66,.74,.82,.9,.96,1]){
     const curve=t*t*(3-2*t);
     key(bend+t*(ankle-bend),width*(-44*curve+4*Math.max(0,(t-.9)/.1)),26*width*curve);
    }
   }
  }else{
   const reach=front?stride:back,n=front?1:2;
   const origin=station(hip,n),range=station(ankle,n)-origin;
   for(const [y] of joints){
    if(y<=hip)continue;
    const t=(y-hip)/(ankle-hip);
    const k=(station(y,n)-origin)/range;
    key(y,reach*k,front?0:width*49*t*t*(3-2*t));
   }
  }
  const heel=leg.at(-1);
  key(1050,heel.dx,heel.lift);
  for(let j=1;j<leg.length;j++){
   const a=leg[j-1],b=leg[j],run=b.y-a.y,slope=(b.dx-a.dx)/run;
   const step=1-(b.lift-a.lift)/run;
   // The cheering heel lifts. Rotate the ankle and shoe about the same
   // pivot, leaving the toe lower than the heel in the final exposure.
   const angle=victory&&front?-.26*width*Math.max(0,Math.min(1,(a.y-807)/110)):0;
   ctx.save();
   ctx.translate(224+a.dx,a.y-a.lift);
   if(a.y===ankle)ctx.rotate(angle);
   else ctx.transform(Math.cos(angle),Math.sin(angle),slope,step,0,0);
   ctx.translate(-224,-a.y);
   ctx.clip(mask);
   ctx.beginPath();ctx.rect(86,a.y,510,run+(victory?3.4:1.1));ctx.clip();
   source.print(ctx);
   ctx.restore();
  }
 }
 return {hip,sole,draw(ctx){
  limb(ctx,false);
  limb(ctx,true);
 }};
}
