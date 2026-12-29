import {rgb} from './atelier-color.mjs';
import {repairWizard} from './studio-hats.mjs';
import {shapeFringe} from './studio-fringes.mjs';
import {finishHat} from './hat-details.mjs';

const clamp=v=>Math.min(1,Math.max(0,v));
const ease=t=>t*t*(3-2*t);

// Studio camera coordinates, including the perspective of the far eye.
// Work on the face plate before fringe, frames and jewellery are composited.
export function finishFace(pixels,x,y,width,expression,eyes,density=1,male=false){
 const iris=rgb(eyes);
 if(!iris || expression==='calm')return;
 // Each row is the visible iris centre and radii in the 1x fitting frame.
 const tall=expression==='sparkle';
 const regions=male
  ? [[326.6,171.9,4.55,tall?4.45:3.95],[364.7,tall?174.35:174,3.4,tall?3.55:3.1]]
  : [[327,171,6.4,6.3],[365.5,176.7,4.65,6.2]];
 for(const [cx,cy,rx,ry] of regions){
  const left=Math.max(0,Math.floor((cx-rx-x)*density)),right=Math.min(width,Math.ceil((cx+rx-x)*density));
  const top=Math.max(0,Math.floor((cy-ry-y)*density)),bottom=Math.min(pixels.length/(4*width),Math.ceil((cy+ry-y)*density));
  for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
   const a=(x+(i+.5)/density-cx)/rx,b=(y+(j+.5)/density-cy)/ry;
   const k=4*(width*j+i),l=(pixels[k]+2*pixels[k+1]+pixels[k+2])/4;
   // Preserve the ink, catchlights, and gold stars on the bright expression.
   const amount=clamp((1-a*a-b*b)*6)*clamp((210-l)/45)*clamp((l-30)/25);
   for(let c=0;c<3;c++){
    // Dark limbal ring and a soft pool of reflected light below the pupil.
    const rim=1-.26*ease(clamp((a*a+b*b-.42)*2));
    const bounce=clamp(1-a*a*2-(b-.48)**2*9);
    const colour=iris[c]*(.20+l/180)*rim+Math.max(0,l-112)*.83+bounce*[18,21,23][c];
    pixels[k+c]+=amount*(colour-pixels[k+c]);
   }
  }
 }
}

// Five of the earlier bare heads have a temple pin baked into the colour
// plate. Trace the ornaments in the same 680 × 1060 camera as pack_couture,
// leaving the lock beneath the chain and around the ribbon dyeable. The
// fitted heads have no pin and supply their own coverage, as does silver.
const blossom='M279 146Q279 134 284 130L283 119L292 120L300 116L304 123L308 132L302 140L310 150L301 159L296 159L300 168L293 169L288 182L283 171L285 153L279 156Z';
const clips={
 'hair-blossom':blossom,'hair-ribbon':blossom,
 'hair-cafe':'M269 153Q268 142 277 143L285 144Q293 135 300 144Q316 144 312 156L307 166Q298 174 285 172Q271 170 269 153Z',
 'hair-forest':'M273 134Q273 124 285 123L277 115Q287 112 295 122L292 128L294 132L286 134L284 129Z'+
  'M267 149L273 143L276 145L283 142L286 150L281 153L275 158L272 151Z M285 179L285 168L291 165L296 170L294 177Z'+
  'M262 184Q270 176 285 179Q301 180 299 190L293 195L284 190L282 194Q290 202 281 209Q268 211 269 201L264 194Z',
 'hair-starlit':'M285 139L290 137L290 126L294 126L294 131L298 131L300 125L302 125L304 131Q316 135 310 147L306 151L306 164L302 164L301 150L297 175L294 171L297 151L289 146L285 154L280 152L284 143L280 141Z'+
  'M279 181L283 187L279 193L275 189Z'
};
function pinMask(c,hair,x,y,w,h,density){
 c.save();
 c.scale(density,density);c.translate(-x,-y);
 c.globalCompositeOperation='destination-out';
 const pin=new Path2D(clips[hair]);
 c.fill(pin);
 c.lineJoin='round';c.globalAlpha=.4;c.lineWidth=1.4;c.stroke(pin);
 if(hair==='hair-starlit'){
  c.globalAlpha=1;c.lineWidth=2.4;
  c.stroke(new Path2D('M272 151Q259 169 284 157L292 149M272 160Q279 183 294 153M279 170L279 186M286 190L286 205M297 167L301 170M278 152L280 151'));
 }
 c.restore();
 return c.getImageData(0,0,w,h).data;
}

// Keep the short temple locks independent of the back exposure. Blend the
// endpoint of adjacent locks with a tent kernel to avoid hard columns in
// the tip colour where two curls end at different heights.
function tipLengths(mask,w,h,y,density,root,back){
 const ends=new Float32Array(w),smooth=new Float32Array(w);
 const radius=density*8;
 for(let i=0;i<w;i++){
  for(let j=h-1;j>=0;j--){
   if(mask[4*(j*w+i)+3]>95){ends[i]=y+j/density;break;}
  }
 }
 for(let i=0;i<w;i++){
  let total=0,count=0;
  for(let j=Math.max(0,i-radius);j<=Math.min(w-1,i+radius);j++){
   if(!ends[j])continue;
   const weight=radius+1-Math.abs(i-j);
   total+=ends[j]*weight;count+=weight;
  }
  smooth[i]=Math.max(back?204:98,total/Math.max(count,1)-root);
 }
 return smooth;
}
const cool=[245,241,255];
const portraits=new Set(['hair-peach','hair-lilac','hair-chocolate','hair-silver']);

// The two half-up styles share a high knot on the separate rear exposure.
// In camera coordinates, enter a few pixels inside each fitted brim, then
// follow the back of the head until the ponytail clears the opening.
const tieSeats={
 'hat-beret':[267,155],'hat-blossom':[262,157],'hat-coast':[264,153],
 'hat-starlit':[264,156],'hat-forest':[262,162],'hat-wizard':[255,168],
 'hat-cafe':[271,156],'hat-sprout':[263,164]
};
function tuckKnot(c,[u,v],x,y,density){
 c.save();
 c.scale(density,density);c.translate(-x,-y);
 c.beginPath();c.moveTo(305,96);c.lineTo(305,139);c.lineTo(u,v);
 c.bezierCurveTo(u-19,v+9,248,v+17,238,199);
 c.lineTo(204,199);c.lineTo(204,96);c.closePath();
 c.globalCompositeOperation='source-atop';
 c.strokeStyle='#2d173f8c';c.lineWidth=2.6;c.stroke();
 c.globalCompositeOperation='destination-out';c.fill();
 c.restore();
}
// These earlier exposures share the three fringe constructions in
// couture.py. Keep the small reflected planes on the broad turns of those
// locks. The brighter left plane ends before any attached temple pin.
const curtains=new Set(['hair-coast','hair-milktea','hair-plait','hair-low']);
const hooks=new Set(['hair-forest','hair-bob','hair-princess']);
function fringePlanes(c,hair,x,y){
 const parted=curtains.has(hair),hook=hooks.has(hair);
 const plane=(d,opacity,lit=false)=>{
  c.fillStyle=lit?'#fff4e6':'#210f2a';
  c.globalAlpha=opacity;
  c.fill(new Path2D(d));
 };
 c.save();
 c.globalCompositeOperation='source-atop';
 c.scale(2,2);c.translate(-x,-y);
 // The left sweep rolls under the root, then catches the key light near
 // the brow. Break the reflection where the overlapping lock turns.
 plane('M342 103Q322 115 312 127Q316 117 342 103Z',.44);
 plane('M312 118Q322 109 333 106Q324 111 318 118L319 115Z',.23,true);
 plane('M363 108Q394 129 390 163Q389 129 363 108Z',.4);
 plane('M363 122Q371 123 376 134L370 128L370 131Z',.25,true);
 if(parted||hook){
  plane('M311 157Q346 138 354 123Q348 140 311 157Z',.41);
  plane('M332 134Q342 120 351 122L345 127L349 126L339 135L341 129Z',.36,true);
  if(hook)plane('M354 116Q366 136 357 149Q370 139 354 116Z',.33);
 }else{
  plane('M315 160Q329 154 342 145Q337 153 315 160Z M348 111Q337 131 343 149Q340 128 348 111Z',.45);
  plane('M350 132Q350 124 355 121L355 127L358 125Q358 130 353 134L353 130Z',.36,true);
 }
 c.restore();
}
const luminance=(data,k)=>data[k]*.3+data[k+1]*.57+data[k+2]*.13;
function pigment(tone,channel,shade,spec,sheen){
 const diffuse=tone*shade;
 return diffuse+(cool[channel]-diffuse)*(spec*(.65-tone*.0009)+sheen);
}

function lightLocks(data,mask,w,h,y,density,hair,back,male,dyes){
 const root=rgb(dyes?.hair),tips=rgb(dyes?.tips);
 const rootY=back?145:101;
 const lengths=tips&&tipLengths(mask||data,w,h,y,density,rootY,back);
 const start=[.46,.26,.66][dyes?.fade??0];
 let sum=0,sum2=0,n=0;
 for(let k=0;k<data.length;k+=4){
  if((mask||data)[k+3]<190)continue;
  const light=luminance(data,k);
  sum+=light;sum2+=light*light;n++;
 }
 if(!n)return;
 const mid=sum/n,spread=Math.max(15,Math.sqrt(Math.max(0,sum2/n-mid*mid)));
 // A pale cut can have the same range of values as a dark cut. Use its
 // native contrast in the dye transfer instead of dividing by white alone.
 const exposure=1/Math.max(36,.47*mid+1.58*spread);
 const inked=male||portraits.has(hair);
 // The portrait sculpts have their own ink pass. On the earlier, softer
 // plates, find troughs across the broad locks from the actual lighting.
 // Store only one row, so edits on the left never bias the right half.
 const row=inked||density===1?null:new Float32Array(w);
 const span=density*3;
 const strength=density===2?(inked?.94:1):.36;
 for(let j=0;j<h;j++){
  const py=y+j/density;
  const offset=4*j*w;
  if(row)for(let i=0;i<w;i++)row[i]=luminance(data,offset+i*4);
  for(let i=0;i<w;i++){
   const k=offset+i*4;
   if(!data[k+3])continue;
   const weight=mask?clamp(mask[k+3]/data[k+3]):1;
   if(!weight)continue;
   const light=row?row[i]:luminance(data,k);
   const bend=(light-mid)/spread;
   let hollow=0,edge=0;
   if(row){
    if(i>=span&&i+span<w&&data[k-4*span+3]>245&&data[k+4*span+3]>245){
     hollow=ease(clamp((Math.min(row[i-span],row[i+span])-light)/16));
    }
    // Follow only the actual alpha edge, never add ink over skin or fabric.
    if(i>=density&&i<w-density&&j>=density&&j<h-density){
     edge=1-Math.min(data[k+3-density*4],data[k+3+density*4],
                     data[k+3-w*density*4],data[k+3+w*density*4])/255;
    }
   }
   const peak=ease(clamp((bend-.38)*.76));
   const shadow=ease(clamp((.12-bend)*.94));
   const roll=strength*(peak*(back?7:11)-shadow*9-12*hollow);
   const shadeEdge=edge*.47;
   const gain=roll>0?(255-light)/165:Math.min(1,light/76);
   // Subpixel strands in the downsampled plate have already been inked.
   // Keep their contrast restrained rather than drawing a second border.
   let relief=roll*gain;
   if(density===1)relief=Math.max(-2.7,Math.min(2.7,relief));
   const mix=tips?ease(clamp(((py-rootY)/lengths[i]-start)/(1-start))):0;
   let spec,shade,sheen;
   if(root||mix){
    const ratio=Math.max(.1,1+(light-mid)*exposure);
    spec=clamp((ratio-1.04)*.72);
    shade=(.17+.65*Math.min(1.12,ratio)**1.29)*clamp(ratio*2);
    sheen=peak*(back?.05:.1)*(1-spec);
   }
   for(let c=0;c<3;c++){
    const source=data[k+c];
    let value=root?pigment(root[c],c,shade,spec,sheen):source;
    if(mix)value+=mix*(pigment(tips[c],c,shade,spec,sheen)-value);
    // Let the original hue carry through the lighter side of the fold.
    value+=relief*(roll<0&&c===2?.74:1)-shadeEdge*Math.max(0,value-22);
    data[k+c]=source+weight*(value-source);
   }
  }
 }
}

// A single, short-lived plate at source resolution. The hat stencil comes
// from the exact fitted front panel, including the shadow below the band.
export async function finishHair(ctx,bitmap,sprite,stencil,texture,dyes,back,density=1,hair,hat,male){
 const [,x,y,sx,sy,w,h]=sprite;
 const cut=document.createElement('canvas');
 cut.width=w;cut.height=h;
 try{
  const c=cut.getContext('2d',{willReadFrequently:true});
  c.drawImage(bitmap,sx,sy,w,h,0,0,w,h);
  if(male&&!back&&!hat)shapeFringe(c,hair,x,y,density);
  const pixels=c.getImageData(0,0,w,h);
  let mask;
  if(stencil){
   const [sheet,mx,my,tx,ty,mw,mh]=stencil;
   c.clearRect(0,0,w,h);
   c.drawImage(await texture(sheet),tx,ty,mw,mh,(mx-x)*density,(my-y)*density,mw,mh);
   mask=c.getImageData(0,0,w,h).data;
  }else if(!hat&&!back&&clips[hair]){
   mask=pinMask(c,hair,x,y,w,h,density);
  }
  lightLocks(pixels.data,mask,w,h,y,density,hair,back,male,dyes);
  c.putImageData(pixels,0,0);
  if(back&&tieSeats[hat]&&(hair==='hair-moon'||hair==='hair-ribbon'))tuckKnot(c,tieSeats[hat],x,y,density);
  if(density===2&&!male&&!hat&&!back&&!portraits.has(hair))fringePlanes(c,hair,x,y);
  if(!back&&hat&&mask)finishHat(c,hat,hair,sprite,density,mask,male,pixels);
  if(hat==='hat-wizard'&&!back&&mask)repairWizard(c,sprite,density,mask);
  ctx.drawImage(cut,x,y,w/density,h/density);
 }finally{cut.width=cut.height=0;}
}
