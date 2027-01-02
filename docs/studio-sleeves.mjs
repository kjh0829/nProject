// A cape lifts from the shoulder seam. Cut the loose side from the
// dressed plate along its own hem, preserving the original embroidered
// points and registered dye. The inside edge stays on the bodice.
const drapedHems={
 'evergreen-couture':['L290 360L251 393L243 350L207 365','L392 378L403 341L442 369'],
 'rose-gate-couture':['L290 365L246 351L222 338','L392 365L414 351L440 337'],
 'kite-field-spotlight':['L290 341L205 389','L392 337L408 345L461 383'],
 'shell-bay-couture':['L290 389Q286 380 282 366Q264 411 246 379Q228 411 208 344',
  'L392 403Q400 398 407 365Q421 408 436 376Q450 408 466 338'],
 'shell-bay-couture-theme':['L290 407Q276 441 261 410Q242 442 224 385Q210 417 194 351',
  'L392 398Q403 425 414 399Q432 431 449 364Q461 396 476 338']
};
export function capeWing(source,{s,elbow},right){
 const hem=drapedHems[source.garment.id];
 if(!hem)return;
 const side=right?1:-1;
 const seam=right?392:290;
 const lift=Math.max(0,96-(elbow[1]-s[1]));
 const panel=new Path2D('M'+seam+' 205'+hem[+right]+(right?'L480 205Z':'L177 205Z'));
 const cut=right?'M393 204V300L397 300Q428 338 399 381Q391 402 414 460L435 509H557V204Z':
  'M289 204V369L278 423L252 478L225 520H100V204Z';
 return {cut,draw(ctx){
  ctx.save();ctx.translate(seam,0);
  ctx.transform(1+lift*.002,-side*lift*.006,0,1,0,0);
  ctx.translate(-seam,0);
  ctx.clip(panel);source.print(ctx);
  ctx.restore();
 }};
}

// Special panels use the same dyed bolt as the torso. Metallic braid,
// opal insets and stitching stay visible on dark and pale swatches.
function bolt(ctx,color){
 const rgb=[1,3,5].map(k=>parseInt(color.slice(k,k+2),16));
 function tone(v){
  if(typeof v==='string')return v;
  const target=v<0?[18,12,42]:[255,255,254];
  return 'rgb('+rgb.map((p,i)=>Math.round(p+(target[i]-p)*Math.abs(v))).join(',')+')';
 }
 function blend(x,y,u,v,...stops){
  const g=ctx.createLinearGradient(x,y,u,v);
  stops.forEach((a,i)=>g.addColorStop(i/(stops.length-1),tone(a)));
  return g;
 }
 function panel(path,paint,line=-.69,width=1.65){
  const shape=new Path2D(path);
  if(paint!==null){ctx.fillStyle=paint;ctx.fill(shape)}
  if(line!==null){ctx.strokeStyle=tone(line);ctx.lineWidth=width;ctx.stroke(shape)}
 }
 return {blend,panel};
}

// The lower diamond wraps around the bent elbow. Its far face goes
// behind the skin and the turned edge closes over it after the arm.
export function dolman(ctx,color,{s,elbow},right,lip){
 ctx.save();
 ctx.translate(...s);
 if(!right)ctx.scale(-1,1);
 const dx=Math.abs(elbow[0]-s[0]),dy=elbow[1]-s[1];
 ctx.rotate(Math.atan2(dy,dx)-.435);
 ctx.translate(-390,-296);
 ctx.lineJoin=ctx.lineCap='round';
 const {blend,panel}=bolt(ctx,color);
 if(lip){
  panel('M447 332Q476 361 498 345L500 354L459 409Z',blend(450,367,502,347,.13,.58,-.28));
  panel('M450 338L459 405L496 354',null,'#fff4d6',1.8);
 }else{
  panel('M410 260Q456 279 491 304L500 353L459 409L387 374Z',
   blend(401,289,483,369,-.38,.13,.55,-.18,-.44));
  panel('M410 260L491 304L447 332Z','#fff0ed87',null);
  panel('M411 262L447 332L388 373Z','#582e7577',null);
  panel('M448 333L498 352L459 408L388 373Z',blend(389,353,482,373,'#cce7ff','#a8ebdf','#fffaf5','#f48398'));
  panel('M421 267L448 333L492 307M448 333L459 407L388 373Z',null,'#fff1dc',2.2);
  panel('M430 318L433 327L442 330L433 333L430 342L427 333L418 330L427 327Z','#fffbe3',null);
 }
 ctx.restore();
}

export function hoodieShoulder(ctx,color){
 ctx.save();
 const {blend,panel}=bolt(ctx,color);
 panel('M391 260Q411 263 432 288L413 301L398 305Q399 277 391 260Z',blend(392,274,428,286,-.51,-.22,.17),null);
 panel('M391 260Q410 263 433 288M399 265Q398 290 411 309',null,-.67,1.3);
 ctx.restore();
}

export function hoodCuff(ctx,color,start){
 const {blend}=bolt(ctx,color);
 ctx.save();ctx.translate(0,start);
 ctx.fillStyle=blend(-19,0,20,0,-.57,-.18,-.11,-.47);ctx.fillRect(-23,0,46,16);
 ctx.fillStyle='#f8f7ea40';
 for(let m=-17;m<19;m+=3)ctx.fillRect(m,3,1.5,11);
 ctx.fillStyle=blend(-19,0,20,0,'#854934','#f5c37c','#f9d289','#ffe2b1','#9f5831');
 ctx.fillRect(-23,2,46,4);ctx.restore();
}

// Finish a shortened sleeve at its own edge, not at the resting wrist
// printed on the source plate. Work inside the moving sleeve's clip.
export function turnedCuff(ctx,id,start,lip){
 ctx.save();ctx.translate(0,start);
 const organza=id==='deep-sea-top',snow=id==='ice-crystal-top';
 const rise=snow?11:organza?10:5;
 const trim=ctx.createLinearGradient(-lip,0,lip,0);
 const metallic=id==='meteor-spotlight'||id==='lemon-fair-spotlight';
 const colors=metallic?['#935435','#ffdaa2','#fffae2','#e9a951','#8c4e31']:
  ['#8e85a8','#f6f5fe','#fffefa','#e0e1f7','#8f87a6'];
 colors.forEach((color,i)=>trim.addColorStop(i/4,color));
 ctx.fillStyle=trim;
 ctx.strokeStyle='#49345799';ctx.lineWidth=1.1;
 ctx.beginPath();ctx.moveTo(-lip-1,-1);ctx.lineTo(lip+1,-1);ctx.lineTo(lip+1,rise);
 if(snow){
  for(let x=lip+1;x>-lip;x-=9)ctx.quadraticCurveTo(x-4.5,rise+6,x-9,rise);
 }else ctx.quadraticCurveTo(0,rise+4,-lip-1,rise);
 ctx.closePath();ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.moveTo(-lip,3);ctx.quadraticCurveTo(0,7,lip,3);
 ctx.strokeStyle='#fff9ea';ctx.stroke();
 ctx.restore();
}
