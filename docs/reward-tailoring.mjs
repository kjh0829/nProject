// Full-sized patterns on the same orthographic camera as the studio photos.
// A jacket's gold stitching, lapels and ornaments stay legible after dyeing.
const houses={
 'citrus-lane':['bolero',0], 'apple-pier':['bolero',1], 'melon-market':['bolero',2], 'lemon-fair':['bolero',3],
 'glass-garden':['mantle',0], 'ivy-maze':['mantle',1], evergreen:['mantle',2], 'rose-gate':['mantle',3],
 'starlight-station':['guard',0], 'brass-tower':['guard',1], 'kite-field':['guard',2], meteor:['guard',3],
 'prism-workshop':['tails',0], 'ribbon-post':['tails',1], 'moon-bridge':['tails',2], aurora:['tails',3],
 'shell-bay':['sail',0], 'coral-reef':['sail',1], 'cocoa-hill':['sail',2], 'snow-lake':['sail',3]
};
const ink='#342034',gold='#ffd580',cream='#fff2d1',shadow='#2d173a77';
function thread(c,color){
 const silk=(x,y,x2,y2,light=false)=>{
  const paint=c.createLinearGradient(x,y,x2,y2);
  const tint=(weight,to)=>'#'+[1,3,5].map(j=>Math.round((1-weight)*parseInt(color.slice(j,j+2),16)+weight*parseInt(to.slice(j,j+2),16)).toString(16).padStart(2,'0')).join('');
  for(const [stop,value] of [[0,tint(.55,ink)],[.16,tint(.2,ink)],[.33,tint(light?.66:.4,cream)],[.46,color],[.7,tint(.41,ink)],[.93,tint(.12,cream)],[1,tint(.5,ink)]])paint.addColorStop(stop,value);
  return paint;
 };
 const fill=(d,f,s=ink,w=1.8)=>{
  const path=new Path2D(d);
  if(f){c.fillStyle=f;c.fill(path)}
  if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(path)}
 };
 const line=(d,s=gold,w=2)=>fill(d,null,s,w);
 const welt=d=>{line(d,ink,5);line(d,gold,2.8);line(d,cream,.85)};
 const stud=(x,y,r=4)=>{
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  c.fillStyle=gold;c.fill();c.strokeStyle=ink;c.lineWidth=1.4;c.stroke();
  c.beginPath();c.arc(x-.25*r,y-.4*r,.42*r,0,Math.PI*2);c.fillStyle=cream;c.fill();
 };
 return {silk,fill,line,welt,stud};
}

function crest(c,b,x,y,style){
 const {fill,line,stud}=b;
 c.save();c.translate(x,y);
 const badge=['M-11 0L-5 -10H6L11 0L5 10H-5Z','M0 -13L4 -4L14 0L4 4L0 14L-4 4L-14 0L-4 -4Z','M-15 -6Q-6 -8 0 0Q8 -9 15 -6L10 6L0 3L-10 6Z','M0 -14Q19 5 0 13Q-19 5 0 -14Z'][style];
 fill(badge,gold);
 stud(0,0,5);
 line('M-3 2L0 -3L3 2Z',ink,2.6);
 c.restore();
}

function hem(c,color,kind,v,male){
 const {silk,fill,line,welt}=thread(c,color);
 const y=(male?680:613)+v*26;
 const wide=kind==='tails';
 const left=wide?173:210,right=wide?492:458;
 const d=`M287 276L396 281Q409 469 ${right} ${y-34}L415 ${y-66}L382 ${y-9}L344 ${y-95}L281 ${y+23}L${left} ${y}Q246 482 287 276Z`;
 fill(d,silk(left,384,right,y-100));
 c.save();c.clip(new Path2D(d));
 for(const x of [210,255,292,365,411,459]){
  fill(`M335 313L${x} ${y+30}L${x+30} ${y+33}Z`,shadow,null);
  line(`M335 313L${x} ${y+30}`,'#fff9e764',2);
 }
 c.restore();
 welt(`M${left+5} ${y-9}L278 ${y+13}L345 ${y-111}L382 ${y-21}L415 ${y-76}L${right-9} ${y-46}`);
}

// Shoulder pieces project outside the original knitted sleeve. Each pair
// has a near and a foreshortened far side, not mirrored copies.
function jacket(c,color,kind,v,male){
 const b=thread(c,color),{silk,fill,line,welt,stud}=b;
 const satin=silk(243,248,415,330,true),lapel=silk(304,248,393,310);
 if(kind==='bolero'){
  const rise=v*8;
  fill(`M329 252Q296 ${228-rise} 246 265Q205 ${282-rise} 216 346L265 358L292 298L319 318Z M366 253Q417 ${234-rise} 433 278Q457 322 442 343L406 354L382 296Z`,satin);
  welt('M216 340L266 351M408 348L442 337');
  fill('M317 240L267 276Q286 343 279 401Q330 397 357 345L394 402Q410 386 405 291L369 239L356 321Z',lapel);
  fill('M315 242L280 269L305 282L296 294L355 344Z M369 239L398 268L383 278L391 284L356 343Z',cream);
  welt('M279 394Q329 389 355 338L397 397');
  for(let i=0;i<=v;i++)stud(297+9*i,377-6*i,3);
  crest(c,b,355,341,v);
 }else if(kind==='mantle'){
  const y=386+v*24;
  const edge=`M193 ${y}Q228 ${y} 249 ${y-37}L266 ${y+12}Q311 ${y-9} 337 317Q376 ${y-17} 407 ${y}L417 ${y-34}Q439 ${y-5} 469 ${y-2}`;
  const mantle=edge+'Q433 279 405 263L367 241Q350 291 311 244Q245 250 193 '+y+'Z';
  fill(mantle,satin);
  // Keep the folded shadow on the cape at every rotation. The studs
  // may project past the edge and are painted outside this clip.
  const points=[[193,y],[266,y+12],[407,y],[469,y-2]];
  c.save();c.clip(new Path2D(mantle));
  for(const [x,h] of points){
   fill(`M342 270Q${x} ${y-94} ${x} ${h}Q${x+15} ${y-75} 342 270Z`,shadow,null);
  }
  c.restore();
  for(const [x,h] of points)stud(x,h);
  welt(edge);
  fill('M311 245Q327 268 369 241L408 264Q385 305 341 308Q286 298 262 260Z',lapel);
  welt('M266 259Q336 322 404 261');
  crest(c,b,343,298,v);
 }else if(kind==='guard'){
  const drop=305+v*11;
  fill('M252 278L296 267L305 278L275 321L211 345Z M390 270L420 277L457 327L413 307Z',lapel);
  for(let j=0;j<6;j++){
   line(`M${231+j*9} ${285-j*2}v${drop-275-j*1.8} M${402+j*6} ${274+j*3}v${drop-278-j}`,ink,6);
   line(`M${231+j*9} ${285-j*2}v${drop-275-j*1.8} M${402+j*6} ${274+j*3}v${drop-278-j}`,gold,3.2);
  }
  fill('M211 292Q236 256 304 251L293 275L222 304Z M381 254Q425 260 448 298L398 282Z',gold);
  const belt=v%2?'M264 263L285 252L413 419L412 451Z':'M381 257L404 267L288 451L282 419Z';
  fill(belt,cream);
  line(v%2?'M277 261L407 435':'M393 264L288 434',gold,6);
  fill('M281 414Q353 429 409 415L412 443Q356 454 283 442Z',lapel);
  welt('M282 420Q345 433 409 421');
  crest(c,b,353,434,v);
 }else if(kind==='tails'){
  const y=535+v*21;
  fill(`M302 263L278 277Q296 387 275 449L221 ${y}L302 ${y-33}L345 401L368 ${y-12}L450 ${y-42}Q398 417 402 274L373 248L351 371Z`,satin);
  fill('M314 230L245 221L306 291L277 283L349 395Z M365 228L426 218L385 278L409 269L349 395Z',lapel);
  welt(`M247 223L346 388L423 219 M227 ${y-10}L299 ${y-40}L344 393L373 ${y-21}L443 ${y-47}`);
  crest(c,b,348,394,v);
  for(let j=0;j<=v+1;j++)stud(292+4*j,462-j*13,3.4);
 }else{
  const y=339+v*14;
  fill(`M314 244L244 266L198 ${y}Q265 ${y+28} 301 320L350 366L395 315Q424 ${y+10} 458 ${y-8}L422 277L365 244Q349 300 314 244Z`,satin);
  welt(`M202 ${y-7}Q265 ${y+17} 301 311L349 357L395 307Q427 ${y} 455 ${y-15}`);
  fill('M309 242Q332 285 365 243L396 261L351 343L286 265Z',cream);
  fill(`M348 321Q291 290 286 344L327 339L294 ${415+v*19}L335 399L348 337L357 ${415+v*15}L384 401L359 337L390 345Q403 294 348 321Z`,lapel);
  crest(c,b,349,325,v);
 }
}

function boxed(c,color,region,male){
 const b=thread(c,color),{silk,fill,line,welt,stud}=b;
 const satin=silk(253,284,423,353,true),band=silk(299,434,397,426);
 if(male){
  if(region==='citrus-lane'){
   fill('M282 369L332 371L330 434L300 441L280 427Z M369 365L405 360L412 421L398 431L374 429Z',satin);
   welt('M282 381L307 390L330 381 M371 380L395 386L405 376');
   stud(308,393);stud(394,389);
  }else if(region==='melon-market'){
   fill('M278 411Q358 424 409 411L455 552L336 598L243 552Z',satin);
   welt('M246 544L334 588L449 546');
   fill('M318 452H399L402 518L321 531Z',band);
   line('M318 462H398 M363 464V523',cream,3);
   fill('M277 410Q345 422 408 409L413 431Q352 447 272 431Z',cream);
  }else if(region==='glass-garden'){
   fill('M271 406L409 414L412 439L270 429Z',ink);
   for(const x of [262,294,376]){
    fill(`M${x} 414h32l5 64l-18 13l-23 -8Z`,band);
    stud(x+14,426);
   }
   welt('M296 423L284 388 M315 414L309 390');
   crest(c,b,349,424,0);
  }else{
   fill('M286 315L336 355L398 326L425 516L304 572L271 490L337 398Z',satin);
   welt('M398 334L318 398L304 560 M310 562L418 512');
   for(let j=0;j<4;j++)stud(334-3*j,417+28*j);
  }
 }else if(region==='citrus-lane'){
  fill('M221 320Q202 385 289 391L329 371Q368 402 438 368L433 325Q360 350 330 338Q279 315 221 320Z',satin);
  welt('M220 346Q248 396 329 364Q389 397 438 355');
  crest(c,b,329,359,0);
 }else if(region==='melon-market'){
  for(let j=1;j>=0;j--){
   const y=320+j*49;
   fill(`M225 ${y-31}Q339 ${y+3} 427 ${y-30}L${448+j*12} ${y+38}q-15 29 -42 7q-17 20 -44 5q-18 25 -48 4q-21 21 -51 1q-17 20 -40 -5q-30 21 -32 -9Z`,j?cream:satin);
   for(let i=0;i<6;i++)line(`M${243+i*34} ${y}l${(i-2)*7} 46`,shadow,4);
  }
  crest(c,b,331,330,2);
 }else if(region==='glass-garden'){
  fill('M394 274Q375 358 261 399L227 543L310 488Q288 421 405 309Z',satin);
  welt('M398 297Q291 403 293 477L239 529');
  crest(c,b,316,388,3);
 }else{
  for(const [x,y] of [[225,426],[271,392],[341,432],[395,395],[458,436]]){
   fill(`M333 293Q${x-51} 332 ${x} ${y}Q${x+42} 338 333 293Z`,satin);
   line(`M332 301L${x} ${y-8}`,gold,2.8);
  }
  crest(c,b,334,309,3);
 }
}

// First travel reward. The high collar, wrap front and tongue are three
// separate layers, so players see a change after each individual award.
function orchard(item){
 const male=item.body==='male';
 const bounds={top:[157,211,353,330],bottom:[229,413,238,225],shoes:[171,856,317,181]};
 if(male&&item.slot!=='top')return null;
 return {bounds:bounds[item.slot],adorn(c,dye){
  const {silk,fill,line,welt,stud}=thread(c,dye||item.color);
  const green='#225b51',orange=silk(270,281,411,341,true);
  if(item.slot==='shoes'){
   for(const [x,y] of [[222,927],[380,919]]){
    c.save();c.translate(x,y);
    fill('M-31 21L-24 -35L20 -35L31 21Q5 34 -31 21Z',silk(-30,0,32,0));
    fill('M-30 -34Q0 -26 26 -34L28 -18Q0 -11 -30 -18Z',cream);
    welt('M-17 14L15 -9M-14 -9L18 14');
    stud(0,-25,5);c.restore();
   }
  }else if(item.slot==='bottom'){
   fill('M282 475L418 478L450 596L298 631L251 586Z',orange);
   fill('M282 475L292 493L326 610L298 631L251 586Z',shadow,null);
   line('M276 508L309 612L437 585 M333 499L359 594 M381 497L399 586','#fff2d176',2);
   welt('M420 499L258 579L298 624L448 590');
   fill('M366 508L423 511L429 563L378 577Z',green);
   welt('M367 516L401 532L424 518');
   stud(401,535);
  }else{
   fill('M312 240L258 265L282 384L275 436Q351 462 412 428L407 378L412 269L372 245L353 296Z',orange);
   fill('M315 232L348 291L287 258L299 298L352 323L391 290L397 253L352 289L369 236L395 248L353 314L292 252Z',cream);
   fill('M275 418Q335 439 411 414L414 443Q344 464 273 445Z',green);
   welt('M350 304L359 449M283 437Q344 451 407 432');
   line('M288 399L320 371M383 369L403 393',ink,9);
   line('M288 399L320 371M383 369L403 393',cream,4);
   fill('M307 306Q300 280 276 296Q282 312 307 306Z',green);
   stud(311,321,15);
   stud(351,314,5);
  }
 }};
}

const maleField=new Set(['m-aurora-top','m-glass-garden-top']);
function fieldJacket(item){
 const frost=item.edition==='aurora';
 return {bounds:[160,200,346,frost?338:421],adorn(c,dye){
  const {fill,line,welt,silk,stud}=thread(c,dye||item.color);
  if(frost){
   // The insulated vest sits over a hoodie. Break broad baffles at
   // the centre zip so the edge light follows the turn of each panel.
   fill('M296 256L246 287L263 339L260 488Q343 508 427 481L419 336L429 281L373 245Z',silk(251,319,423,303,true));
   for(let y=303;y<=459;y+=51){
    const block=`M267 ${y}Q327 ${y+13} 415 ${y-4}q18 29 1 51Q346 ${y+66} 268 ${y+50}q-18 -23 -1 -50Z`;
    fill(block,silk(327,y,330,y+54,true));
    line(`M278 ${y+17}q37 2 56 2m44 -2l24 -3`,'#fff8fc85',3.3);
   }
   fill('M271 247Q332 277 399 237L414 289Q352 328 259 291Z',cream);
   welt('M349 304L363 508');stud(350,319,6);
  }else{
   fill('M271 262L289 252L326 386L414 268L422 289L342 419L280 466Z',cream);
   fill('M274 378L379 361L418 434L438 560L365 594L247 563L282 434Z',silk(252,481,446,451,true));
   welt('M279 385L377 369M253 555L364 585L431 554');
   fill('M287 465L380 456L393 527L299 535Z',silk(307,462,350,535));
   line('M292 479L383 469M352 475L360 529',cream,2);
   stud(290,396);stud(369,384);
   fill('M330 443Q286 435 302 403Q332 410 330 443Q366 439 352 397Q325 420 330 443Z','#e1efad');
  }
 }};
}

export function rewardTrim(item){
 if(!item.regular&&maleField.has(item.id))return fieldJacket(item);
 if(!item.regular&&!item.box&&item.edition==='citrus-lane'&&['top','skirt','shoe'].includes(item.reward))return orchard(item);
 const male=item.body==='male';
 const color=item.color;
 if(item.slot==='top'&&item.reward==='gold'&&!item.regular){
  const [kind,v]=houses[item.edition];
  const long=kind==='tails'||kind==='guard'&&v%2===1;
  return {bounds:[160,200,340,long?600:345],
   adorn:(c,dye)=>jacket(c,dye||color,kind,v,male),
   back:long?(c,dye)=>hem(c,dye||color,kind,v,male):null};
 }
 if(item.box&&item.slot==='top'&&['citrus-lane','melon-market','glass-garden','ivy-maze'].includes(item.box)){
  return {bounds:[150,205,360,item.regular?630:410],adorn:(c,dye)=>boxed(c,dye||color,item.box,male)};
 }
 return null;
}
