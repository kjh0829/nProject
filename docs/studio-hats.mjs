import {finishHat} from './hat-details.mjs';

// In the same 680 × 1060 coordinates as the studio. A frame includes the
// brim, hanging ribbons and tassels. The portrait crop also needs the chin.
export const hatCuts={
 'hat-beret':{frame:[247,76,168,142],seam:'M198 207Q249 180 268 142Q325 112 395 124Q410 151 451 194'},
 'hat-sprout':{frame:[246,78,176,187],seam:'M203 223Q248 198 271 143Q307 101 360 118Q388 119 399 143Q406 170 453 213'},
 'hat-wizard':{frame:[227,28,211,170],seam:'M196 210Q252 174 265 146Q282 132 294 131Q338 123 400 144Q431 175 465 214'},
 'hat-forest':{frame:[245,60,178,133],seam:'M183 219Q250 204 265 134Q317 108 371 121Q391 129 404 149Q422 190 482 211'},
 'hat-cafe':{frame:[253,26,162,176],seam:'M204 219Q259 180 277 142Q321 111 390 128Q406 160 452 195'},
 'hat-blossom':{frame:[218,38,232,152],lift:10,
  seam:'M192 215Q222 202 231 157Q256 112 391 106Q422 143 459 205'},
 'hat-starlit':{frame:[220,22,226,177],
  seam:'M194 215C251 195 247 160 276 131Q326 106 392 116Q401 146 436 190',
  tied:'M183 216Q237 208 242 175C241 149 261 158 276 124Q323 102 392 116Q410 160 441 193',
  short:'M221 202Q278 168 277 130Q330 95 390 111Q395 150 436 190'},
 'hat-coast':{frame:[240,38,203,163],lift:9,
  seam:'M203 221C244 183 246 141 275 113Q324 87 395 114Q412 146 464 194',
  tied:'M183 216Q237 208 242 175C241 149 261 158 278 114Q324 87 395 114Q412 146 464 194'}
};

// Apply to each hair exposure only. The mask returns to the side locks
// below the temples, leaving long hair free to fan across the shoulders.
export function clipCrown(ctx,hat,hair,male){
 const cut=hatCuts[hat];
 if(!cut)return;
 const tied=['hair-silver','hair-moon','hair-ribbon'].includes(hair);
 const contact=tied?cut.tied:male?cut.short:null;
 const arc=(contact||cut.seam)+'L700 380V1100H-20V380Z';
 ctx.clip(new Path2D(arc));
}

// Old fitted plates can have a small triangular lock ABOVE the left
// brim of the pointed hat. Recover the actual cloth coverage rather than
// cutting away the gold piping, which shifts with the hairstyle.
export function repairWizard(c,[,x,y,,,w,h],density,mask){
 const left=Math.max(0,(266-x)*density),top=Math.max(0,(118-y)*density);
 const right=Math.min(w,(299-x)*density),bottom=Math.min(h,(132-y)*density);
 if(right<=left||bottom<=top)return;
 const patch=c.getImageData(left,top,right-left,bottom-top);
 let j=3;
 for(let row=top;row<bottom;row++){
  for(let col=left;col<right;col++,j+=4){
   const alpha=mask[4*(row*w+col)+3];
   if(alpha<13)continue;
   patch.data[j]-=alpha;
   // Do not leave a coloured fringe where the embroidered edge is
   // antialiased against the lock. Sample the cloth a row below.
   if(!patch.data[j])continue;
   const n=j+4*(right-left);
   if(n<patch.data.length&&patch.data[n]>235&&mask[4*((row+1)*w+col)+3]<14){
    for(let i=1;i<=3;i++)patch.data[j-i]=patch.data[n-i];
   }else if(alpha>84)patch.data[j]=0;
  }
 }
 c.putImageData(patch,left,top);
}

// The original fitting sheets store the visible locks as a separate dye
// stencil. Subtract that contribution at native density to reuse both the
// moving seam and the lace, embroidery and metalwork of a fitted crown.
async function front(ctx,hat,hair,male,layers,texture,density,fit){
 const key=hair+'_'+hat,tag=density===2?'@2':'';
 const plate=layers[key+tag],stencil=layers[key+'-dye'+tag];
 if(!plate||!stencil){
  if(density===2)return front(ctx,hat,hair,male,layers,texture,1,fit);
  throw Error('Missing hat exposure '+key);
 }
 const [file,x,y,u,v,w,h]=plate;
 const [sheet,mx,my,a,b,mw,mh]=stencil;
 const surface=document.createElement('canvas');
 surface.width=w;surface.height=h;
 try{
  const c=surface.getContext('2d',{willReadFrequently:true});
  c.drawImage(await texture(sheet),a,b,mw,mh,(mx-x)*density,(my-y)*density,mw,mh);
  const mask=c.getImageData(0,0,w,h).data;
  c.clearRect(0,0,w,h);
  c.drawImage(await texture(file),u,v,w,h,0,0,w,h);
  finishHat(c,hat,hair,plate,density,mask,male);
  const pixels=c.getImageData(0,0,w,h),data=pixels.data;
  for(let i=3;i<data.length;i+=4)data[i]-=mask[i];
  c.putImageData(pixels,0,0);
  fitHeadpiece(c,plate,density,hat,hair,fit);
  ctx.drawImage(surface,x,y,w/density,h/density);
 }finally{surface.width=surface.height=0;}
}

// Apply after finishing the fitted or separate textile, in the same
// camera as its dye mask. Sample only the relevant part of the exposure.
// No re-positioning of the lenses or face, even during a blink.
export function fitHeadpiece(c,[,x,y,,,w,h],d,hat,hair,fit){
 const bow=fit==='collar'&&hat==='hat-sprout';
 const knit=fit==='glasses'&&hat==='hat-cafe'&&hair==='hair-cloud';
 const lock=fit==='glasses'&&hat==='hat-beret'&&hair==='hair-hush';
 if(!bow&&!knit&&!lock)return;
 const [l,t,r,b]=bow?[297,228,384,288]:[257,118,355,226];
 const left=Math.max(0,(l-x)*d),top=Math.max(0,(t-y)*d);
 const width=Math.min(w-left,(r-l)*d),height=Math.min(h-top,(b-t)*d);
 if(width<=0||height<=0)return;
 const original=c.getImageData(left,top,width,height),src=original.data;
 const result=c.createImageData(width,height),dst=result.data;
 const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 // Inverse displacement with smooth falloff and premultiplied alpha.
 for(let row=0;row<height;row++){
  const v=y+(top+row)/d;
  const lift=bow?ease((v-228)/22)*(1-ease((v-255)/33)):
   ease((v-(knit?140:125))/(knit?28:33))*(1-ease((v-186)/40));
  for(let col=0;col<width;col++){
   const u=x+(left+col)/d;
   const local=lift*(bow?ease((u-297)/19)*ease((384-u)/20):
    ease((u-257)/40)*ease((355-u)/36));
   // Fold only the hanging tails of the bonnet below the knot.
   // Pull the coffee charms or loose fringe away from the near rim.
   const sx=col+d*(bow?0:knit?14:9)*local;
   const sy=row+d*(bow?10:knit?3:11)*local;
   const j=(row*width+col)*4;
   if(sx<0||sy<0||sx>=width||sy>=height)continue;
   const a=Math.floor(sx),b=Math.floor(sy),fx=sx-a,fy=sy-b;
   const h=(b*width+a)*4,k=a+1<width?h+4:h,step=b+1<height?width*4:0;
   const tl=src[h+3]*(1-fx)*(1-fy),tr=src[k+3]*fx*(1-fy);
   const bl=src[h+step+3]*(1-fx)*fy,br=src[k+step+3]*fx*fy;
   const alpha=tl+tr+bl+br;
   if(!alpha)continue;
   dst[j+3]=alpha;
   for(let n=0;n<3;n++)
    dst[j+n]=(src[h+n]*tl+src[k+n]*tr+src[h+step+n]*bl+src[k+step+n]*br)/alpha;
  }
 }
 c.putImageData(result,left,top);
}

// Small front details are made in camera space. No intermediate texture or
// screen-space blur is needed, even for a full-resolution studio portrait.
const light='#fff9e4',gold='#ffda87',brown='#734226',ink='#30223c';
function tools(c){
 const gradient=(x,y,u,v,...colors)=>{
  const g=c.createLinearGradient(x,y,u,v);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
 };
 const edge=(d,col,w=1)=>{
  c.strokeStyle=col;c.lineWidth=w;c.stroke(d instanceof Path2D?d:new Path2D(d));
 };
 const fill=(d,col,line=ink,w=1.25)=>{
  const path=d instanceof Path2D?d:new Path2D(d);
  c.fillStyle=col;c.fill(path);if(line)edge(path,line,w);
 };
 const oval=(x,y,w,h,...style)=>{
  const d=new Path2D();d.ellipse(x,y,w,h,0,0,Math.PI*2);fill(d,...style);
 };
 const metal=(d,w)=>{
  edge(d,'#5d341d',w+1.8);edge(d,'#d98839',w+.5);
  edge(d,gold,w*.76);edge(d,light,w*.28);
 };
 const jewel=(x,y,r)=>{
  c.save();c.translate(x,y);c.scale(r,r);
  oval(0,0,1,1,gradient(-.5,-.8,.6,1,'#8b4425',gold,light,'#bf6f27','#7d4226'),brown,.17);
  oval(0,0,.76,.76,gradient(-.4,-.6,.5,.7,light,gold,'#d7852f','#ffdda3'),brown,.1);
  oval(-.28,-.32,.23,.19,'#fffef0',null);c.restore();
 };
 const star=(x,y,r)=>{
  c.save();c.translate(x,y);c.scale(r,r);
  fill('M0 -1.22L.25 -.22L1.1 0L.23 .23L0 1.18L-.22 .24L-1.1 0L-.23 -.24Z',
   gradient(-.45,-.83,.25,.85,light,gold,'#c07d33',gold),brown,.07);
  fill('M0 0L.02 -1.1L-.18 -.17L-.97 0ZM0 0L0 1.1L.17 .19L1 0Z',light,null);c.restore();
 };
 return {g:gradient,l:edge,p:fill,o:oval,metal,jewel,star};
}

// Wicker runs around each tilted oval. Opposed diagonal stitches cross at
// the joins; the flat crown spirals inward while the brim has an open centre.
function wicker(c,b,x,y,w,h,count){
 const {l}=b;
 let weave='',shine='';
 for(let ring=0;ring<count;ring++){
  const u=w*(1-ring/(count+.4)),v=h*(1-ring/(count+.4));
  const path=new Path2D();path.ellipse(x,y,u,v,0,0,Math.PI*2);
  l(path,'#9b552d88',.72);
  const n=Math.max(8,Math.round(u*.59));
  for(let j=0;j<n;j++){
   const angle=(j+ring*.5)*2*Math.PI/n;
   const start=x+u*Math.cos(angle),top=y+v*Math.sin(angle);
   const end=x+(u-w/(count+.4))*Math.cos(angle+Math.PI/n);
   const base=y+(v-h/(count+.4))*Math.sin(angle+Math.PI/n);
   const left=x+(u-w/(count+.4))*Math.cos(angle-Math.PI/n);
   const bottom=y+(v-h/(count+.4))*Math.sin(angle-Math.PI/n);
   weave+='M'+left+' '+bottom+'L'+start+' '+top+'L'+end+' '+base;
   shine+='M'+(start+1)+' '+top+'L'+(end+1)+' '+base;
  }
  if(u<.48*w&&w>85)break;
 }
 l(weave,'#a3653588',.7);l(shine,'#fff5cdca',.8);
}
function cherry(c,b,x,y,r,turn){
 const {o,g,l,p}=b;
 c.save();c.translate(x,y);c.rotate(turn);c.scale(r/20,r/20);
 for(let k=0;k<5;k++){
  c.rotate(Math.PI*.4);
  p('M0 2C-11 -6 -10 -20 -4 -20Q-2 -20 0 -17Q4 -23 8 -17Q12 -9 0 2Z',
   g(1,-20,0,0,'#fffaf1','#ffdad6','#ffc7bf','#ec8a8b'), '#9b4d4a',.76);
  p('M-1 -3Q-8 -12 -5 -17Q-6 -10 -1 -3M1 -3Q4 -12 7 -14Q4 -9 1 -3','#fff7ecde',null);
  l('M-6 -17Q-2 -21 -1 -16M2 -18Q7 -22 8 -13','#fff9e6',1.05);
 }
 for(let k=0;k<10;k++){
  c.rotate(Math.PI*.2);
  const n=k%2===0?-6:-9;
  l('M0 1L0 '+n,'#b96935',.85);
  o(0,n,.89,1.05,gold,'#9d562d',.49);
 }
 o(0,0,2.2,2.2,'#fff6cd','#b85a2e',.79);c.restore();
}
function blossom(c,b,register){
 const {p,g,l,o}=b;
 const edge='#864730',red='#852f40';
 c.save();c.translate(332,111);c.rotate(-.168);c.translate(-332,-111);
 // Turned underside and honey-coloured binding.
 o(332,130,108,30,g(239,125,431,128,'#bf7d3a','#634029','#a4572b','#ce954d'),brown,1.45);
 o(332,127,108,30,g(301,95,319,164,'#af672e','#ffe2a7','#fff2c8','#dc9b57','#ffe4b2'),edge,1.2);
 wicker(c,b,332,127,107,29,7);
 o(331,127,74,18,'#7d412187',null);
 const crown='M265 126L268 77L393 77L399 127C390 150 274 151 265 126Z';
 p(crown,g(263,92,400,91,'#915222','#e4a35c','#fff5c6','#fbc982','#ac622e'),edge,1.3);
 c.save();c.clip(new Path2D(crown));
 for(let n=-2;n<14;n++){
  const u=255+n*12;
  l('M'+u+' 81l29 30m-30 1l29 -28','#8e482da6',.84);
  l('M'+u+' 84l29 30m-30 1l29 -28','#fff1bfc9',1.02);
 }
 for(let n=0;n<4;n++)l('M262 '+(78+n*7)+'q56 36 137 2','#b26b3b97',.72);
 c.restore();
 o(330.5,77,62.5,19.5,g(275,57,345,102,'#e4a557','#fff3ce','#ffdb9e','#fff0c6'),edge,1.25);
 wicker(c,b,330.5,77,61.6,18.4,5);
 // Satin traverses the cylinder. The loop on the far side is tucked
 // behind the full flowers; only its two pointed ends hang off the brim.
 p('M266 101C280 123 383 125 397 100L399 126C382 149 280 150 264 126Z',
  g(265,90,397,111,'#78313c','#d56877','#f6a1a7','#ffd6c8','#c84e6b','#762d40'),red,1.5);
 l('M267 103C285 123 368 124 394 106M266 125Q277 139 315 140','#fff3ddd9',1.18);
 p('M283 119Q310 123 315 139L298 136Z','#ffedcc72',null);
 c.restore();
 pendant(c,b,register,10,blossomTie);
}
function blossomTie(c,b,angle){
 const {p,g,l}=b,red='#852f40';
 c.save();c.translate(378,120);c.rotate(angle);c.translate(-378,-120);
 p('M379 119Q418 123 439 162L425 159L419 175Q414 143 378 125Z',
  g(429,138,406,153,'#9e3a55','#ffc2b4','#ec7680','#9a364e'),red,1.3);
 p('M377 119C392 126 416 147 408 187L398 178L388 185Q396 141 377 119Z',
  g(389,158,411,154,'#ab405b','#ffbdaf','#eb808a','#b94b64'),red,1.3);
 l('M385 124Q425 140 435 157M390 181Q398 149 383 130M391 181L398 175L407 183','#ffe3cb',1);
 c.restore();
 for(const [x,y,t] of [[373,113,-.92],[391,104,-.31],[394,108,1.67],[373,118,-2.15],[370,121,-2.55]]){
  c.save();c.translate(x,y);c.rotate(t);
  p('M0 0Q-9 -9 -1 -26Q10 -11 0 0Z',g(-6,-12,6,-12,'#444923','#a5a34e','#62631e'),brown,1);
  l('M0 -1L-1 -23','#ebcf74',.77);c.restore();
 }
 for(const [x,y,t] of [[352,123,-1.8],[411,99,.98],[410,124,1.94],[384,80,-.15]]){
  c.save();c.translate(x,y);c.rotate(t);
  p('M-2 0Q-11 -8 0 -11Q8 -9 2 0Z',g(-4,-8,4,-2,'#f77b7f','#fff5d9','#f48480'),red,.95);
  p('M0 2L-4 -4L1 -2L4 -4L2 2Z','#6f7736',brown,.8);c.restore();
 }
 cherry(c,b,393,98,17,.3);cherry(c,b,371,116,21,-.27);
}
function laurel(c,b,x,y,turn,side=1,size=1){
 const {p,g,l}=b;
 c.save();c.translate(x,y);c.rotate(turn);c.scale(side*size,size);
 l('M0 0Q-16 -5 -19 -23','#673722',2.3);
 l('M0 0Q-16 -5 -19 -23',gold,1.15);
 for(let k=0;k<4;k++){
  c.save();c.translate(-4-6*k+k*k*.55,-2.1-2*k-k*k*.85);c.rotate(.14*k);
  p('M0 0Q-7 1 -11 -6Q-2 -5 0 0ZM.3 -.2Q-4 -4 0 -11Q3 -5 .3 -.2Z',
   g(-6,-10,0,0,'#ca7835','#fff1ba','#db963f','#a66026'),brown,.52);
  l('M-9 -5L0 0L0 -8',light,.62);c.restore();
 }
 c.restore();
}
// Only the loose ends move. The brim, knot, clip and face keep the
// studio registration. The wave hand is nearest on the negative swing.
function pendant(c,b,register,lift,paint){
 if(!register){paint(c,b,0);return;}
 register((ctx,frame)=>{
  const t=frame.time;
  const active=t>0&&t<1&&frame.pose!=='idle';
  const amplitude=frame.pose==='wave'?.041:frame.pose==='victory'?.098:.078;
  const angle=active?amplitude*Math.sin(Math.PI*2.45*t)*Math.sin(Math.PI*t)**1.28:0;
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  ctx.translate(0,-lift);
  paint(ctx,tools(ctx),angle);
  ctx.restore();
 });
}
function starlit(c,b,register){
 const {p,g,l,o,metal,jewel,star}=b;
 const night='#201831';
 // A fitted skullcap, the book block and the foiled front cover are
 // independent planes. The shorter lower edge tilts with the head.
 p('M270 87L397 75L398 128C395 145 305 158 270 138Z',
  g(268,132,398,120,night,'#54436b','#393154','#221931','#4e456e','#170e26'),night,1.6);
 p('M277 117L276 135Q286 141 300 140L288 133ZM337 129Q367 119 393 88L383 128L389 108L361 137Z','#1514297a',null);
 l('M270 131C309 156 389 136 396 122',gold,1.85);
 l('M275 134C312 158 390 137 394 125','#ba8148',.78);
 laurel(c,b,313,140,-.23,1,.78);laurel(c,b,357,134,.13,-1,.8);
 p('M232 96L334 51L421 87L341 137Z',g(253,108,410,101,'#36273f','#736294','#171228','#4d395f'),ink,2);
 l('M235 96L341 132L419 86',gold,1.2);
 p('M235 81L417 71L417 86L341 131L235 95Q241 88 235 81Z',
  g(329,109,343,136,'#92632c','#fcd190','#fff3c6','#ba7233'),ink,1.5);
 p('M341 112L417 72L417 86L341 130Z',g(366,117,355,99,'#682f21','#edb972','#fff1c2','#9c6439'),brown,.9);
 for(let j=0;j<3;j++){
  const v=j*3;
  l('M239 '+(86+v)+'L341 '+(119+v)+'L415 '+(78+v),j===1?light:'#7f441cbd',.8);
 }
 const cover='M228 75Q226 78 232 81L341 119L420 74Q425 71 420 68L331 30Q328 28 324 30Z';
 c.save();c.translate(0,4);p(cover,'#302038',ink,2);c.restore();
 p(cover,g(258,54,404,109,'#231938','#574872','#2d2644','#493566','#291d42'),ink,1.6);
 p('M231 77L327 31L350 41L295 93ZM321 103L365 48L374 52L330 107Z','#d6dafa12',null);
 l('M231 77L341 116L420 70L327 30Z','#c58549',1.45);
 l('M238 77L340 111L413 70L327 34Z','#ffe799',1.12);
 l('M242 77L340 109L408 70L327 36Z','#e6a154a6',.7);
 for(const [x,y,t] of [[251,77,1.49],[326,43,3.07],[340,103,-.04],[398,70,-1.6]]){
  c.save();c.translate(x,y);c.rotate(t);c.scale(.58,.6);
  l('M-10 -5Q-5 -8 0 0Q4 -7 10 -6M-6 -4Q-8 -9 -10 -9M5 -5Q6 -9 9 -9',gold,1.42);
  star(0,-5,2.7);c.restore();
 }
 laurel(c,b,329,90,-.25,1,1.26);laurel(c,b,331,89,.32,-1,.91);
 const crescent='M342 49C309 49 310 78 335 79Q353 80 359 68C335 79 317 58 342 49Z';
 p(crescent,g(325,49,340,79,'#cc8045','#fff1ba','#e5a24c','#ffdc8a'),brown,1.08);
 l('M340 49C312 51 312 77 338 78Q352 77 357 70',light,.98);
 for(const [x,y,r] of [[295,64,3],[308,51,2.4],[316,89,1.8],[349,60,5],[373,66,3],[368,79,2],[332,98,1.8]]){
  star(x,y,r);
 }
 for(const [x,y] of [[279,72],[301,55],[295,86],[308,79],[349,51],[374,61],[385,69],[364,77],[358,88],[345,85],[343,99]]){
  o(x,y,.91,.73,light,null);
 }
 // A brass clip over the fore edge and a faceted eight-pointed star.
 metal('M402 64Q421 64 421 76L421 91Q419 96 417 96',4.7);
 pendant(c,b,register,0,tassel);
}
function tassel(c,b,angle){
 const {p,g,l,o,jewel,metal,star}=b;
 c.save();c.translate(417,94);c.rotate(angle);c.translate(-417,-94);
 for(let k=0;k<5;k++){
  o(417,95+k*4,k%2?1.1:2.1,3,g(415,92,419,92,brown,gold,light,'#b26724'),brown,.65);
 }
 jewel(417,111,5);
 p('M417 114L421 122L434 120L426 128L434 134L421 133L417 142L413 133L400 135L408 128L400 121L413 123Z',
  g(406,119,426,135,light,'#f8c165','#cb7f2f',gold),brown,1.3);
 p('M417 128L418 119L413 124L404 123ZM417 128L429 133L424 128L430 122ZM417 128L414 132L417 139Z',light,null);
 star(417,128,9);
 p('M413 149Q422 154 426 177L424 185L421 178L420 188Q401 190 391 179Q405 166 413 149Z',
  g(400,173,428,178,'#2a1c40','#796795','#26213f','#54426e','#1d142f'),ink,1.3);
 l('M415 153Q414 169 397 183M416 154Q417 175 402 185M417 154Q421 175 411 188M419 153Q427 171 420 181',ink,1.1);
 l('M411 158L395 179M417 157Q419 174 410 184M419 154Q423 161 423 170','#c2abd8ad',1.24);
 jewel(417,148,6);metal('M411 152Q416 154 423 152',2.6);c.restore();
}
function coast(c,b){
 const {p,g,l,o,metal,jewel}=b;
 const cream='#fff7e7',blue='#211e37';
 // A soft ivory top separates from the structured navy headband. The
 // dark peak sits below the cord and reflects the same key light.
 p('M273 148Q243 132 254 107C266 80 343 46 389 63Q413 72 410 91L397 127Z',
  g(254,119,408,89,'#916a5e','#f0d2bb','#fff8e9','#fffdf1','#dec5b0','#fff0d4','#af816c'),ink,1.65);
 p('M255 107C282 74 353 49 387 63Q403 70 408 82Q373 63 311 103Q260 140 255 107Z',
  g(277,76,298,115,'#b18b79','#e7ccbb','#fffaf1','#f0d6c0'),'#714944',1.1);
 p('M262 105Q296 68 366 62Q314 72 285 99L300 80ZM306 100L358 66Q345 67 329 76Z','#fffdf7c2',null);
 l('M255 113Q266 128 310 108C341 92 386 72 408 86',cream,2);
 p('M266 139C299 103 397 78 407 95L405 101C381 89 296 114 272 146Z',
  g(269,137,401,94,blue,'#665577',blue,'#6c6181',blue),blue,.9);
 p('M276 143Q316 105 402 108L396 129Q335 128 288 160Z',
  g(285,129,405,110,blue,'#504763','#111025','#695b71','#24182c'),ink,1.45);
 l('M283 148Q319 115 399 114','#ffe4bd',1.62);
 const peak='M297 144Q327 124 396 119Q426 126 434 141C434 157 377 164 354 158Q324 152 297 144Z';
 p(peak,g(302,142,432,129,'#211825','#1f1835','#504363','#b5a0b7','#473750','#201730','#4a3342'),ink,1.74);
 p('M364 130L379 153L390 152L370 130ZM380 128L401 153L393 152Z','#fffbeb64',null);
 metal('M304 144C356 164 423 157 432 140',1.7);
 l('M366 157Q413 159 429 147','#100f23',1.1);
 // Twisted rope has alternating highlights, with a loop by each button.
 const cord='M283 145Q337 122 398 120';
 metal(cord,6.1);
 for(let k=0;k<18;k++){
  const t=(k+.4)/18;
  c.save();c.translate(283+108*t+7*t*t,145-46*t+21*t*t);
  c.rotate(-.4+t*.32);
  l('M3 -2.6Q1 -2 -2.8 2.6','#914821',1.1);
  l('M2 -2.9Q-1 -2 -4 2.1',light,1.06);c.restore();
 }
 c.save();c.translate(355,100);c.rotate(-.16);
 laurel(c,b,-1,22,.04,1,.89);laurel(c,b,0,22,-.04,-1,.89);
 metal('M0 -9V17M-9 -2H9M-15 6Q-12 14 0 18Q12 15 15 6',3.9);
 p('M-11 10L-15 2L-20 11ZM11 10L15 2L20 10ZM0 17L4 18L0 22L-4 18Z',
  g(-17,4,17,20,'#d49333',light,gold),brown,.7);
 o(0,-10,5.6,5.6,g(0,-17,0,-4,light,gold,'#b9692c'),brown,1.2);
 o(0,-10,2.4,2.4,blue,light,.9);c.restore();
 // Pleated silk cockade with woven cream edging and two split ends.
 p('M292 144Q266 151 258 184L275 178L279 189Q291 165 298 147Z',
  g(264,162,293,176,'#d7ab78',cream,blue,'#604963',blue),ink,1.3);
 p('M291 144Q281 169 278 197L291 188L302 202Q301 175 299 144Z',
  g(277,187,305,194,cream,'#e5b98b',blue,'#6e5876',blue,cream),ink,1.42);
 l('M294 147Q287 163 283 189M297 149L299 193M266 176L288 149','#ffebc6',1.5);
 p('M293 141Q259 121 252 137Q245 165 258 166Q275 163 293 145Z',
  g(253,128,266,165,blue,'#836780',cream,'#51425f',blue,'#d5a377','#fff4d7',blue),ink,1.51);
 l('M252 139Q259 126 288 140M253 161Q266 150 290 145',cream,1.24);
 p('M286 136Q293 132 298 137L299 150L289 151Z',g(284,144,300,140,blue,cream,'#edc08e',blue));
 jewel(298,143,8.3);jewel(399,120,5.1);
}
const tailored={'hat-blossom':blossom,'hat-starlit':starlit,'hat-coast':coast};

export async function drawHat(ctx,hat,hair,male,layers,texture,hd,register,fit){
 const shape=tailored[hat];
 if(!shape){
  if(hd){
   try{return await front(ctx,hat,hair,male,layers,texture,2,fit)}
   catch(error){if(error.name==='AbortError')throw error}
  }
  return front(ctx,hat,hair,male,layers,texture,1,fit);
 }
 ctx.save();
 try{
  ctx.lineCap='round';ctx.lineJoin='round';
  if(hair==='hair-silver'&&hatCuts[hat].tied){
   ctx.strokeStyle='#362344a0';ctx.lineWidth=1.12;
   ctx.stroke(new Path2D('M242 175C241 149 261 158 275 130'));
  }
  ctx.translate(0,-(hatCuts[hat].lift||0));
  shape(ctx,tools(ctx),register);
 }finally{ctx.restore()}
}
