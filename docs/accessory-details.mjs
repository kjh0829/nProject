// Coordinates in the 680 × 1060 camera. Work only on the photographed prop,
// before the shoulder and hair holdouts; the lenses and chain gaps stay clear.
const ink='#2b192c', ivory='#fff9e7', gold='#ffda8e';
function brushes(c,scale){
 const fine=Math.min(1,Math.max(0,(scale-.30)/.8));
 function line(d,col,a,w=1,dash=[]){
  c.globalAlpha=a;c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash);c.stroke(new Path2D(d));
 }
 function fill(d,col,a){
  c.globalAlpha=a;c.fillStyle=col;c.fill(new Path2D(d));
 }
 function dot(x,y,r,col,a){
  c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 return {c,line,fill,dot,fine};
}

function glasses({c,line,dot,fine}){
 // Match the two different rim radii and pitches in wardrobe_glasses.py.
 // The lower wire is translucent plum; the saddle and hinges are brass.
 for(const [x,y,rx,ry,pitch] of [[327,172.5,19.5,14.8,.075],[366.3,176.2,12,13.2,-.22]]){
  c.save();c.translate(x,y);c.transform(1,pitch,0,1,0,0);
  const arc=(a,b,width,color,alpha)=>{
   c.beginPath();c.ellipse(0,0,rx,ry,0,a*Math.PI,b*Math.PI);
   c.globalAlpha=alpha;c.lineWidth=width;c.strokeStyle=color;c.stroke();
  };
  arc(0,2,1.45,'#442534',.81);
  arc(1.07,1.93,1.55,'#2b1b32',.8);
  arc(1.16,1.39,.73,ivory,.68*fine);
  arc(1.43,1.46,.6,ivory,.56*fine);
  arc(.19,.43,.7,'#e19591',.49*fine);
  c.restore();
 }
 line('M346 171.8Q350 168.7 354.5 173.8 M305 168L309 169.4 M377 173.4L380 172',ink,.84,2);
 line('M346 171.4Q350 168.4 354.5 173.5 M305 167.7L309 169 M377 173L380 171.7',gold,.93,.95);
 line('M293 165Q294 162 300 165.4L305 168',ink,.72,1);
 dot(307.3,167.1,.74,ivory,.96);
 dot(378.9,171.5,.62,ivory,.9);
}

function perchedBird({fill,line,dot,fine}){
 // Leave the feet, beak silhouette and the far return of the scarf to the
 // original pattern. A darker underwing separates the folded primaries.
 fill('M249 267Q264 268 279 252Q275 267 259 270Z',ink,.33);
 line('M247 267Q261 270 275 257Q283 246 268 243 M253 255Q260 258 270 254 M245 272L256 268',ink,.65,1.15);
 line('M261 247Q269 240 276 248 M249 265L259 259 M257 264Q264 261 269 257 M241 274L250 270',ivory,.83,1.3);
 if(fine)line('M254 262L261 258 M264 261L269 258 M243 277L252 272 M271 239L273 233',ink,.46*fine,.84);
 line('M270 242Q281 250 288 248L292 250 M284 255Q286 252 289 252',ink,.82,1.5);
 line('M274 244L280 246 M285 247L287 248 M289 253L291 252',ivory,.75,1);
 line('M290 235L294 234',ink,.71,1);
 dot(289.6,252.5,1.2,gold,.94);
}

function camellia({c,line,fill,dot,fine}){
 c.save();c.translate(303,282);
 for(let i=0;i<6;i++){
  // Two alternating rings of rose and opal enamel.
  fill('M8 1Q15 4 16 -1Q15 5 8 5Z','#790e45',.55);
  fill('M9 -2Q12 -6 15 -.7Q12 -3 9 -2Z','#ffb5ab',i>2?.74:.43);
  line('M3 2Q5 5 8 4','#823342',.44,.84);
  dot(7,-3.5,1.05,ivory,i>2?.77:.44);
  c.rotate(Math.PI/3);
 }
 c.restore();
 line('M300 283Q300 278 305 279 M305 295L307 303 M305 310Q305 306 309 306',gold,.84,1.14);
 line('M306 283Q305 286 301 285 M310 310Q309 315 306 313',ink,.44,1.07);
 dot(302,280.7,1.15,ivory,.91);
 dot(306.8,308.6,1.25,ivory,.92);
 if(fine)line('M305 294L307.4 303',ivory,.9*fine,1.35,[.8,2.9]);
}

function ribbon({c,line,fill,dot}){
 c.save();c.translate(304,283);
 for(let side=0;side<2;side++){
  // Gather the knot into the loop. The tail emerges behind the fold.
  fill('M5 0Q15 -5 18 -2Q17 4 6 4Z M4 6Q6 13 14 26L5 10Z',ink,.66);
  fill('M5 -3Q13 -10 20 -4Q15 -6 12 -3L8 -2L10 -4Z M6 7Q12 9 14 21L11 17L11 15Z','#b5b4f0',side?.41:.63);
  line('M7 2Q14 5 19 -.5 M3 8Q6 19 13 25',gold,.58,.86);
  c.scale(-1,1);
 }
 c.restore();
 line('M299 283Q300 275 307 278',gold,.98,1.3);
 line('M307 283Q307 288 302 287','#9c6137',.55,1.2);
 dot(302.8,281.4,1.34,ivory,.98);
}

// Each satchel has its own flap depth, gusset and clasp. Follow the six
// original illustrations, including the compass, pages and bell charms.
const flaps={
 'acc-bag':['M228 500Q232 511 243 518 M255 525Q278 523 283 510',
  'M288 487Q286 519 281 550Q277 571 252 570','M243 525L249 525 M293 475Q290 486 298 495 M245 493L253 495L256 487 M301 540L304 536'],
 'acc-blossom':['M230 493L235 499 M278 511Q296 503 299 484',
  'M301 489L300 543Q298 570 279 571','M254 518L259 518 M308 453Q303 464 312 473 M240 500Q247 496 253 502 M320 520L323 518'],
 'acc-coast':['M227 485L237 496 M281 511L300 501',
  'M303 485L303 550Q302 571 281 571','M252 508L256 508 M308 453Q302 466 311 473 M254 480Q256 473 262 473 M312 536Q313 541 318 542'],
 'acc-starlit':['M225 493L246 506 M262 509L284 507Q292 506 295 490',
  'M306 468L303 559Q302 573 294 570','M248 505L254 505 M310 449Q304 460 312 468 M248 470L258 472L261 459 M327 528L332 520'],
 'acc-forest':['M225 489Q227 498 231 501 M245 507L265 511 M278 514Q295 509 297 496',
  'M300 483L298 549Q298 570 279 571','M233 509L238 509 M268 517L274 518 M309 449Q304 461 311 470 M312 514Q312 503 320 501'],
 'acc-cafe':['M226 495L234 501 M277 514Q296 512 300 493',
  'M303 490L303 550Q302 572 278 572','M249 525L256 525 M307 450Q302 464 310 470 M251 460Q260 466 269 459 M320 505L327 502']
};

function satchel({c,line,fill,fine},key){
 const [flap,side,metal]=flaps[key],plain=key==='acc-bag';
 const strap=plain?'M382 247Q374 267 377 284L381 312L378 321 M369 350L331 430':
  'M381 247Q374 267 376 284L378 310 M368 344L338 409';
 // Round the leather where it rolls over the shoulder. Recess the tongue
 // beneath the rectangular brass slide without repeating the printed trim.
 line(strap,ink,.15,16);
 c.save();c.translate(-4,0);
 line(strap,ivory,.15,5.8);
 if(fine)line(strap,ivory,.48*fine,.86,[2.6,3.4]);
 c.restore();
 fill(plain?'M373 311L388 314L384 329L372 320Z':'M368 306L388 314L385 324Z',ink,.19);
 line(plain?'M365 342L377 350L384 332':'M362 335L376 346L384 326',ink,.46,1.65);
 line(plain?'M364 337L371 320L380 326':'M362 331L370 310L380 320',gold,.79,1.5);
 line(plain?'M370 321L374 322':'M369 312L372 315',ivory,.94,1.8);
 line(flap,ink,.38,2.15);
 line(side,ink,.33,2.1);
 c.save();c.translate(-1,-2);
 line(flap,ivory,.41,1.24);
 line(side,ivory,.28,1.3);
 c.restore();
 line(metal,ivory,.68,1.18);
}

export function accessoryDetails(key,scale){
 const draw=flaps[key]?satchel:key==='acc-glasses'?glasses:key==='acc-bird'?perchedBird:
  key==='acc-camellia'?camellia:key==='acc-satin'?ribbon:null;
 if(!draw)return;
 return (c,x,y,density)=>{
  c.save();
  c.scale(density,density);c.translate(-x,-y);
  c.globalCompositeOperation='source-atop';
  c.lineJoin='round';c.lineCap='round';
  draw(brushes(c,scale),key);
  c.restore();
 };
}

// The tiny enamel and wire plates have no native HD atlas. Keep the original
// alpha and give their finer engraved lines enough room at portrait scale.
export function drawSmallAccessory(ctx,bitmap,plate,finish,scale){
 const [,x,y,sx,sy,w,h]=plate;
 const density=scale<=1?1:Math.min(3,Math.ceil(scale));
 const tile=document.createElement('canvas');
 tile.width=w*density;tile.height=h*density;
 try{
  const c=tile.getContext('2d');
  c.drawImage(bitmap,sx,sy,w,h,0,0,tile.width,tile.height);
  finish?.(c,x,y,density);
  ctx.drawImage(tile,x,y,w,h);
 }finally{tile.width=tile.height=0;}
}
