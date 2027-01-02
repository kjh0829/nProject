// The hand on the left of the women's plate curves towards the fingertips.
// These landmarks are in the same 680 × 1060 camera as the sleeve sockets.
// Stay outside the fingers even when there is daylight between them.
const outsideHand=[
 [460,243],[475,234],[486,226],[497,216],[501,211],[510,206],
 [517,204],[526,201],[540,198],[566,196],[584,189]
];
const alphaLimit=90;

// Return a continuous cut through transparent pixels. Reject paths that
// would have to cross cloth or jump from one side of a decoration to another.
function contour(pixels,density,top){
 const {width,height,data}=pixels;
 const path=new Path2D();
 path.moveTo(103,top);
 let previous,segment=1;
 for(let row=Math.ceil((top-460)*density);row<height;row++){
  const y=460+row/density;
  while(y>outsideHand[segment][0])segment++;
  const [ay,ax]=outsideHand[segment-1],[by,bx]=outsideHand[segment];
  const guide=ax+(bx-ax)*(y-ay)/(by-ay);
  let pick,cost=Infinity;
  for(let i=0;i<width;){
   const start=i;
   while(i<width&&data[4*(row*width+i)+3]<=alphaLimit)i++;
   const span=(i-start)/density;
   if(span>=1){
    const margin=Math.min(span/2,3);
    const x=Math.max(166+start/density+margin,Math.min(166+i/density-margin,guide));
    const delta=Math.abs(x-guide);
    const jump=previous===undefined?0:Math.abs(x-previous);
    const score=delta+.28*jump;
    if(delta<14&&jump<9&&score<cost&&(y<525||x>=188)){
     cost=score;pick=x;
    }
   }
   i++;
  }
  if(pick===undefined)return null;
  previous=pick;
  path.lineTo(pick,y);
 }
 path.lineTo(103,584);
 path.closePath();
 return path;
}

// Each station describes height, sideways travel, lift and rotation. Below
// the last station the hand is a rigid part, including the watch and nails.
const forearm=[[460,0,0,0],[469,.36,.12,.013],[479,1.6,.54,.043],[492,4,1.34,.098],[506,6.6,2.34,.159]];
const cuff=[[485,0,0,0],[495,.42,.35,.04],[506,1.85,.8,.12],[514,3.15,1.55,.159]];
const wrist=[[504,0,0,0],[509,.35,.25,.07],[517,1.7,.6,.159]];

function curvedSwing(source,wide){
 const {x,y,density:d,c}=source;
 const pixels=c.getContext('2d').getImageData(Math.round((166-x)*d),Math.round((460-y)*d),
  Math.ceil(100*d),Math.ceil(124*d));
 // A fluffy cuff can touch a petal. In that case keep the entire cuff still.
 const arm=contour(pixels,d,460);
 const mask=arm||contour(pixels,d,504);
 if(!mask)return null;
 return arm?bend(source,arm,forearm,196,wide?.75:1,2.55)
           :bend(source,mask,wrist,189,1,3.9);
}

function bend(source,mask,rows,pivot,range,join){
 return {mask,draw(ctx){
  const step=source.motion?.step??1;
  const turn=range*step;
  const overlap=(.75+join)*step;
  for(let i=0;i<rows.length;i++){
   const [y,dx,dy,phi]=rows[i],angle=phi*turn;
   const next=rows[i+1];
   ctx.save();
   ctx.translate(pivot-dx*turn,y-dy*turn-overlap);
   if(next){
    // End each strip at the angle where the next strip begins.
    const [end,ex,ey,beta]=next,h=end-y;
    const shear=(dx-ex)*turn/h,scale=1+(dy-ey)*turn/h;
    const slope=Math.sin(beta*turn-angle)/(scale*Math.cos(beta*turn)-shear*Math.sin(beta*turn));
    ctx.transform(Math.cos(angle),Math.sin(angle),shear,scale,0,0);
    ctx.beginPath();ctx.moveTo(-100,0);ctx.lineTo(100,0);
    ctx.lineTo(100,h+1.15+100*slope);ctx.lineTo(-100,h+1.15-100*slope);ctx.clip();
   }else{
    ctx.rotate(angle);
    ctx.beginPath();ctx.rect(-110,0,220,110);ctx.clip();
   }
   ctx.translate(-pivot,-y);
   ctx.clip(mask);source.print(ctx);ctx.restore();
  }
 }};
}

// Find an unbroken channel of air between the resting hand and the
// skirt. The amount of clearance controls the excursion. When cloth
// touches the fingers the underlying plate cannot be separated safely.
export function runwayArm(source,male,fit){
 const {x,y,density,c,garment}=source;
 const wide=fit.upper.type==='blouse'||garment.id==='m-prism-light-top';
 const left=male?212:208;
 const strip=c.getContext('2d').getImageData(Math.floor((left-x)*density),
  Math.floor((502-y)*density),Math.ceil(26*density),Math.ceil(84*density));
 const {width,height,data}=strip;
 let longest=0,edge=0,clear=0;
 for(let u=0;u<width;u++){
  let empty=true;
  for(let v=0;v<height;v++)if(data[4*(v*width+u)+3]>alphaLimit){empty=false;break}
  clear=empty?clear+1:0;
  if(clear>longest){longest=clear;edge=u+1}
 }
 const gap=longest/density;
 // Most outfits have a straight gap. Only scan the full contour for a
 // close-fitting skirt, pocket or coat on the women's plate.
 if(gap<2)return male?null:curvedSwing(source,wide);
 const seam=left+(edge-longest/2)/density;
 const room=Math.min(1,.3+gap/16);
 // For balloon sleeves, preserve the volume above the wrist. Shift
 // only the hand where the original cuff has room for a small turn.
 // Keep the red waist sash out of the flamenco jacket's moving sleeve.
 const upper=garment.id==='m-rose-gate-spotlight'?'M130 365H254L246 391L239 432':
  garment.id==='m-deep-sea-top'?'M130 361H268L257 394L245 438':
  male?'M130 365H262L245 438':'M127 369H290L268 428';
 const mask=new Path2D((wide?'M127 485H'+(seam+2):upper)+'L'+seam+' 502V585H127Z');
 if(wide)return bend(source,mask,cuff,male?194:190,.75+.2*room,3.2);
 const px=male?235:259;
 const py=365;
 return {mask,draw(ctx){
  // Start in the exact resting socket. Lift the cuff as the arm swings,
  // so the first sample cannot jump to an already raised wrist.
  const step=source.motion?.step??1;
  const excursion=.087*room*step;
  ctx.save();ctx.translate(px,py-4*step);ctx.rotate(excursion);
  ctx.translate(-px,-py);ctx.clip(mask);source.print(ctx);
  ctx.restore();
 }};
}
