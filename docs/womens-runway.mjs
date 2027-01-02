import {womensCut} from './womens-cuts.mjs';
import {rewardTrim} from './reward-tailoring.mjs';

const pearl='#fff9ed',gold='#ffd586',sea='#9ce0d9',petal='#ef9db2',ice='#d9eafa';
// Each source is painted into the same 680 × 1060 studio camera. Anchor
// sleeves to the arm plate, and keep wide skirts clear of the forward hand.
function medallion(c,b,x,y,r,kind='daisy'){
 c.save();c.translate(x,y);c.scale(r/16,r/16);
 const {g,p,bead,star,l}=b;
 if(kind==='daisy'||kind==='rose'){
  for(let i=0;i<6;i++){
   c.rotate(Math.PI/3);
   p('M-3 0Q-14 -15 -3 -16Q8 -19 5 -9L1 0Z',g(-4,-15,1,-1,kind==='rose'?petal:pearl,.43,-.26),-.65,1.2);
  }
  bead(0,0,5,gold);
 }else if(kind==='leaf'){
  p('M0 15Q-17 9 -12 -4L-5 -2L-8 -13L-3 -9L0 -18L6 -9L8 -13L7 -3L15 -5Q14 9 0 15Z',g(-10,0,13,0,sea,.11,-.23));
  l('M0 17V-12M0 5L-8 -1M0 8L9 0',pearl);
 }else{
  p('M0 -18L14 -4L11 9L0 17L-13 6L-14 -5Z',g(-8,-10,9,14,pearl,sea,.03,-.52));
  l('M-13 -4H13L0 15L-13 -4L1 -14L-5 -4L1 14L5 -4L1 -14',gold);
  star(-5,-5,8);
 }
 c.restore();
}
function bow(c,b,x,y,r){
 c.save();c.translate(x,y);c.scale(r/24,r/24);
 const {g,p,glint,bead}=b;
 p('M-3 0L-20 30L-10 26L-8 33L1 3L15 31L17 24L26 26L3 0Z',g(-11,2,0,24,-.42,.4,.14,-.27));
 p('M0 0Q-32 -31 -26 9Q-20 19 0 1Q31 20 26 -7Q24 -18 0 0Z',g(0,-12,0,11,.22,.57,-.15,.12));
 glint('M-22 -6L-3 1L-21 -2ZM8 1L21 -6L22 -3Z');
 bead(0,1,6,gold);c.restore();
}
function epaulette(c,b,x,y,r,angle){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(r/31,r/31);
 for(let j=-28;j<=25;j+=5)b.l('M'+j+' 0v'+(25+j*.29),gold,3.3);
 b.p('M-32 -4Q-8 -17 31 -3L29 7Q-4 0 -31 9Z',b.g(-25,0,19,4,gold,pearl,gold,'#ac6441'));
 b.bead(19,0,4);c.restore();
}
function highCape(c,b,k){
 if(k==='fir'){
  b.p('M279 290Q198 391 188 637L218 612L244 646L321 465L389 584L416 611L457 592L478 614L439 315Z',b.g(195,485,440,462,-.55,.19,-.61,-.27,-.68,.18,-.44));
  b.l('M202 604L246 449L237 569L275 507M411 469L446 569L453 563L466 591',gold,2.8);
 }else if(k==='comet'||k==='cascade'){
  const d=k==='comet'?'M272 320Q243 518 166 612Q231 610 287 559L257 658Q332 540 343 383L374 517L430 644L419 576L486 601L388 316Z':
   'M259 259Q241 519 174 548Q199 584 259 552Q200 645 252 685Q324 596 343 397L384 411Q412 609 473 622Q500 557 453 461Q444 397 382 258Z';
  b.p(d,b.g(200,507,465,507,-.57,.16,.49,-.31,-.62,-.18,.33,-.43));
  b.l(d,gold,2);b.l('M194 589Q258 515 268 426M427 542L404 420',pearl,2,.8);
  for(let i=0;i<7;i++)b.star(239+i*6,551-i*11,4+i%3);
 }else if(k==='pearl-fan'){
  b.p('M261 287Q212 369 173 504Q193 579 229 554Q235 611 282 589L355 365L393 589Q439 610 442 549Q500 560 504 485L409 282Z',b.g(170,466,520,475,-.4,.33,-.21,-.59,.17,-.23,.24,-.4));
  b.l('M178 491Q195 572 234 542Q245 596 282 578M391 575Q438 594 441 539Q493 549 497 477',ice,4);
 }
}
function shoulders(c,b,k,replaceClasp){
 const {g,p,l,glint,shade,bead,star}=b;
 const shell=k==='shell'||k==='pearl-fan';
 const jacket=k==='comet'||k==='maestro';
 const sleeve=jacket?'M298 263Q269 248 254 286L234 355L205 425L238 446L275 371L304 311ZM367 266Q402 255 420 321L443 415L412 435L372 330Z':
 'M306 261Q265 243 248 285Q230 335 259 359L285 369L312 313ZM364 263Q407 242 425 332L393 352L369 302Z';
 p(sleeve,g(237,334,414,351,-.32,.39,-.28,.21,-.56,.01,-.33));
 if(jacket){
  shade('M225 386L273 315L244 383L251 373L235 413ZM395 332L423 376L412 372L425 407Z');
  glint('M253 307L279 276L256 291L238 351ZM402 305L429 370L407 338Z');
  p('M210 409L245 433L232 459L196 436ZM408 413L440 400L452 429L415 444Z',g(0,408,0,444,.06,-.47,.01,-.23));
  l('M204 426L236 448M415 433L446 420',gold,4);
 }
 const torso='M280 262L309 240Q333 252 357 240L399 262L397 300Q428 338 399 381Q391 402 414 460Q355 473 281 451Q310 404 288 364Q271 327 280 262Z';
 p(torso,g(277,355,419,366,-.45,.07,.41,.03,.28,.11,-.19,-.5));
 shade('M283 320Q291 366 348 365Q330 373 309 368L313 393Q288 358 283 320M408 325Q406 357 366 369L391 367L383 395Q401 368 408 325M296 410L353 434L296 422Z');
 glint('M311 379Q325 395 366 399L328 397ZM374 393Q350 403 338 402L357 406ZM389 305Q404 322 403 335L409 329Z',.29);
 p('M291 427Q337 442 402 434L412 460Q353 471 281 451Z',g(287,439,408,446,-.52,.19,-.08,.31,-.42));
 l('M287 448Q347 463 407 456',gold,2);
 bead(359,451,5,gold);
 if(shell){
  // Fluted shell, cut as one fan with a rolled, pearl-set hem.
  const themed=k==='pearl-fan';
  const tips=themed?[[197,351],[224,382],[261,407],[298,377],[343,408],[386,373],[414,396],[449,361],[474,337]]:
   [[210,342],[246,376],[282,363],[316,393],[348,371],[379,392],[407,362],[436,373],[463,337]];
  p('M209 340Q244 266 312 245L354 245Q431 269 462 341L348 356Z',-.12);
  for(let j=0;j<tips.length-1;j++){
   const [x,y]=tips[j],[u,v]=tips[j+1],cx=(x+u)/2,cy=Math.max(y,v)+32;
   const origin=332+(j-4)*6;
   const side='M'+x+' '+y+'Q'+cx+' '+cy+' '+u+' '+v;
   p(side+'L'+(origin+10)+' 255L'+origin+' 248Z',g(x,y,u,v,-.18,.24,.67,.21,-.28),-.47,1.5);
   l(side,themed?gold:pearl,3.5);
   l('M'+(origin+5)+' 272L'+(x+5)+' '+(y-6),pearl,1.4,.78);
   bead(x,y,4);
  }
  p('M297 253L307 238Q327 249 357 237L383 266L344 301Z',g(303,235,330,292,pearl,ice,.22,pearl));
  medallion(c,b,345,283,15,'gem');
  if(themed){
   for(const x of [271,306,388,426])star(x,344,11);
   // Strings of pearls loop back from the lifted tips to the brooch.
   for(const [x,y] of [[210,350],[464,334]]){
    for(let i=0;i<12;i++){
     const t=i/12;
     bead(x+(345-x)*t,y+(284-y)*t+Math.sin(t*Math.PI)*32,3.5+1.5*Math.sin(t*Math.PI));
    }
   }
  }
 }else if(k==='cascade'){
  // A turned up, citrus-coloured petal sleeve and silk sash for the train.
  p('M289 252L353 318L366 239Q397 237 407 281L390 345L334 397L276 332Z',g(281,266,398,355,-.39,.27,.69,.01,-.49));
  for(let i=0;i<3;i++){
   c.save();c.translate(i*5,-i*21);c.rotate(i*.019);
   const d='M283 286C204 266 202 364 233 373Q242 392 260 376Q285 394 292 368Q321 351 283 286Z';
   p(d,g(210,322,289,325,-.53,.17,.67,.16,-.29,.41,-.23));
   l('M215 340Q219 365 235 368Q242 384 260 370Q283 389 290 361',i%2?gold:pearl,3);
   shade('M238 366L231 337L246 369ZM266 370L271 337L276 361Z');
   c.restore();
  }
  p('M268 251Q293 239 303 256Q363 332 423 295Q455 320 424 336Q424 366 393 358Q369 397 336 350Q294 353 289 309Q251 301 268 251Z',
   g(324,354,354,279,-.37,.27,pearl,'#ffe4a6',.53,-.28));
  l('M268 271Q258 301 293 306Q298 353 338 344Q371 387 393 352Q419 361 421 331Q438 326 432 313',pearl,3.8);
  for(let j=0;j<11;j++)bead(286+j*13,284+80*Math.sin(j*.199)*.58,4.2,pearl);
  p('M394 350Q386 415 311 423Q419 418 409 373Z',g(368,370,396,398,pearl,.33,-.28));
  bow(c,b,391,388,30);medallion(c,b,277,266,22);
 }else if(k==='sorbet'){
  p('M283 258L324 307L366 243L391 263L307 382L287 331Z',g(287,261,365,336,-.44,.11,.58,-.16));
  for(let i=0;i<2;i++){
   c.save();c.translate(i*9,-i*22);
   const d='M241 331C218 314 231 256 270 268Q330 323 407 367Q417 404 381 389Q370 415 345 390Q320 399 309 371Q277 382 270 351Q244 362 241 331Z';
   p(d,g(269,325,303,283,-.46,.34,i%2?pearl:'#fff1b7',.31,-.33));
   shade('M268 350Q271 326 264 307L280 347ZM312 370Q315 352 301 336L327 358ZM357 388L368 363L365 388Z');
   l('M234 309Q229 329 243 333Q244 363 271 350Q283 380 311 368Q324 397 346 387Q367 412 381 385',pearl,2.4);
   c.restore();
  }
  medallion(c,b,264,276,20);
 }else if(k==='fir'){
  p('M302 241Q236 205 232 297L209 363L244 349L252 391L298 352L321 397L351 337L388 386L403 339L439 366L445 318Q426 254 368 230L352 246L335 311Z',g(243,279,436,329,-.45,.12,-.31,.03,.32,-.39));
  l('M246 326L256 377L295 341L319 384L352 328L386 373L401 329L433 357',gold,2.1);
  p('M240 272Q229 207 307 233L337 268L360 221Q416 200 431 283Q407 244 368 253L338 317Q277 252 240 272Z',g(305,226,281,289,-.71,.15,.31,-.35));
  if(!replaceClasp)medallion(c,b,341,312,21,'leaf');
 }else if(k==='gardenia'){
  p('M227 327Q252 256 300 242L342 290L361 243Q415 260 434 329L403 358Q321 395 227 327Z',g(271,249,295,359,.49,.25,.82,-.27,.21));
  for(let i=0;i<12;i++){
   const t=i/11,x=235+188*t,y=327+30*Math.sin(t*Math.PI);
   l('M'+(x-10)+' '+(y-1)+'q8 22 19 6',pearl,4);
   bead(x,y,3);
  }
  for(const [x,y,r] of [[303,301,27],[343,314,20],[371,309,15]])medallion(c,b,x,y,r,'rose');
  bow(c,b,323,365,28);
 }else if(k==='maestro'){
  p('M303 232Q332 240 359 231L372 422L311 411Z',g(302,298,373,301,-.52,-.14,-.4));
  l('M307 239L313 411L372 421L362 235',gold,3);
  for(let j=0;j<5;j++){
   const y=283+26*j;
   l('M308 '+y+'q32 17 62 5',gold,4);bead(309,y,4.8,gold);bead(369,y+5,4.8,gold);
  }
  epaulette(c,b,271,266,33,-.29);epaulette(c,b,399,269,30,.39);
 }else if(k==='kite'){
  p('M287 251L195 279Q224 332 207 389L290 340L337 313L408 344L460 382L473 262L359 242L343 277Z',g(214,291,435,322,-.26,.42,.06,-.17,.26,-.47));
  p('M196 279L291 293L212 381ZM468 271L367 304L454 374Z',g(212,266,428,344,ice,sea,pearl,petal));
  l('M290 252L330 319L358 249M205 284L332 318L470 271',pearl,3);
  bow(c,b,340,302,24);
 }else{
  p('M263 245L309 238L364 322L412 245L389 347L313 425L320 347L243 302Z',g(280,264,364,388,-.63,.33,-.16,.08,-.51));
  p('M220 245L312 267L359 330L261 313ZM363 315L412 244L450 237L405 302Z',g(261,258,392,305,.53,.1,-.46,.58));
  l('M234 251L286 275L330 315M412 249L340 380',gold,4);
  for(const [x,y,r] of [[287,291,18],[311,308,8],[329,318,5],[343,340,12]])star(x,y,r,gold);
 }
}


// Hem endpoints on the near and far sides, width at the hem, number of
// pleats, depth of scalloping. Each layer narrows independently at the waist.
const drapes={
 pomme:[632,646,115,7,3],orbit:[726,582,109,5,2],windmill:[606,665,128,8,5],
 rosette:[690,670,109,6,9],hike:[687,706,86,4,1],cacao:[801,819,120,9,2],
 tide:[605,691,108,6,5],coral:[688,644,120,8,8],polar:[751,811,124,8,2],
 gathered:[679,717,124,6,8],crescent:[773,821,105,5,5],citrus:[690,700,134,10,4],
 north:[828,720,127,7,3]
};
function skirt(c,b,k,band){
 const {g,p,l,shade,glint,bead,star,inside}=b;
 if(k==='bermuda-pleats'){
  const d='M290 437Q351 435 408 445Q431 512 439 660L343 667L341 588L318 670L220 650Q262 519 290 437Z';
  p(d,g(238,555,442,595,-.49,.04,.44,.03,-.44,-.08,.28,.02,-.4));
  inside(d,()=>{
   for(const [x,y] of [[288,245],[310,274],[331,305],[371,369],[392,400],[409,430]]){
    p('M'+x+' 461L'+y+' 674h-15Z',g(y-15,622,y+7,625,-.67,-.22,.34),null);
    l('M'+x+' 465L'+y+' 673',.63,2.2);
   }
   shade('M339 499L360 479L362 524L350 565L352 525L335 541Z');
   l('M222 628L328 648M341 643L444 635',-.52,18);
   l('M222 628L328 648M341 643L444 635',pearl,11);
   l('M222 628L328 648M341 643L444 635',.08,5);
  });
  l('M289 468Q293 495 267 506M389 472L416 501M352 466L349 555',-.57,2.3);
  band(b);bow(c,b,391,476,19);return;
 }
 const [left,right,width,n,depth]=drapes[k],balloon=k==='pomme';
 const layer=(height,tilt,span,pleats,accent)=>{
  function hem(t){
   return [341+span*(2*t-1),453+height*((left-453)*(1-t)+(right-453)*t)+tilt*(2*t-1)
    +22*t*(1-t)-depth*Math.cos(t*Math.PI*2*pleats)];
  }
  const xy=t=>hem(t).map(x=>x.toFixed(2)).join(' ');
  const line='M'+xy(0)+Array.from({length:pleats*9},(_,i)=>'L'+xy((i+1)/(pleats*9))).join('');
  const shape=line+'Q'+(balloon?506:426)+' 533 408 443L290 435Q'+(balloon?190:270)+' 520 '+xy(0)+'Z';
  p(shape,g(341-span,590,341+span,586,-.55,-.15,.22,.53,.07,-.32,.26,-.4));
  inside(shape,()=>{
   for(let i=0;i<pleats;i++){
    const t=i/pleats,u=(i+1)/pleats,x=290+t*120;
    const [a,y]=hem(t),[z,v]=hem(u),dx=z-a;
    const pleat='M'+x+' 438Q'+(a+.36*(x-a))+' '+((y+440)/2)+' '+a+' '+(y+3)+'L'+z+' '+(v+4)+'L'+(x+125/pleats)+' 438Z';
    p(pleat,g(a,y,z,v,-.58,i%2?-.18:.08,.33,.21,-.28),null,0,.71);
    glint('M'+(a+dx*.23)+' '+(y-9)+'L'+(x+3)+' 482L'+(a+dx*.43)+' '+(y-10)+'Z',accent ? .42 : .22);
    l('M'+x+' 463L'+a+' '+(y-5),-.48,i%3===1?2:1,.38);
    if(k==='polar'||k==='north'||k==='orbit'){
     star(a+dx*.5,y-26,6+i%3);
     star(a+dx*.72,y-54-i%3*20,3.4,ice);
    }
   }
   c.save();c.translate(0,-10);l(line,accent?gold:pearl,2.6,.95);c.restore();
   c.save();c.translate(0,-15);l(line,accent?pearl:gold,1.3,.88);c.restore();
  });
  l(shape,-.71,1.75);
 };
 layer(1,0,width,n,false);
 if(balloon||k==='gathered'){
  if(!balloon)layer(.68,-44,114,6,true);
  const d=balloon?'M280 465Q342 485 409 467L428 587Q408 621 367 607Q333 635 300 605Q252 615 250 578Z':
   'M282 467Q356 494 410 460L409 563L380 597L337 574L292 593L274 556Z';
  p(d,g(268,499,427,545,ice,pearl,'#efd8ce',pearl,'#debbaa'));
  shade('M289 487L266 567L291 525L277 546ZM404 495L407 565L393 539Z',.17);
  for(const x of [292,370]){
   p('M'+x+' 511h33v32q-13 21 -33 0Z',g(x,512,x,559,.51,.07,-.32));
   l('M'+x+' 516h33',pearl,3);
   c.save();c.translate(x+16,535);
   p('M0 -5C-21 -17 -9 16 0 9C7 14 18 -15 0 -5Z','#ce414f',-.71,1.2);
   p('M0 -5Q0 -16 10 -13Q9 -7 0 -5Z','#63aa7b',-.57,1);c.restore();
  }
  l('M273 565Q331 602 409 568',.03,3.8);
 }else if(k==='rosette'||k==='coral'||k==='citrus'){
  layer(.72,k==='rosette'?-18:19,width*.94,n-1,true);
  if(k==='coral'||k==='rosette')layer(.42,k==='rosette'?12:-11,width*.85,n-2,false);
  if(k==='rosette'){
   // Rose garland pinned low enough to remain visible under a tucked shirt.
   l('M298 468Q327 591 413 489',-.48,7);
   l('M298 468Q327 591 413 489',gold,3);
   for(const [x,y,r] of [[312,501,11],[331,522,14],[353,528,17],[377,521,14],[398,506,11]])medallion(c,b,x,y,r,'rose');
  }
  if(k==='citrus'){
   for(let j=0;j<7;j++){
    const angle=(j-3)*.51;
    c.save();c.translate(358,474);c.rotate(angle);
    p('M-4 6L-25 101Q-8 111 25 103L4 6Z',g(0,0,10,105,-.08,.42,'#ffc752'),pearl,2.5);
    glint('M0 16L-8 90L0 88Z');c.restore();
   }
  }
 }else if(k==='hike'){
  p('M267 510L323 510L313 602L260 614ZM373 521L425 518L427 610L376 612Z',g(272,520,283,599,-.33,.32,-.13,-.35));
  p('M265 510L326 508L323 536L295 546L263 532ZM370 519L429 517L429 541L401 554L371 542Z',.28);
  bead(298,534,4,gold);bead(399,542,4,gold);
  l('M333 463L327 688M363 472L371 692',-.48,3);
  medallion(c,b,292,575,17,'leaf');
 }else if(k==='windmill'||k==='tide'||k==='polar'||k==='north'){
  layer(k==='north' ? .53 : .69,k==='windmill'?-67:k==='tide'?-49:k==='north'?81:-62,width*.90,n-2,true);
  if(k==='windmill'){
   p('M303 456L395 541L357 568L311 524L228 601L261 518Z',g(291,470,333,594,-.43,ice,.46,.15));
   p('M303 459L341 551L311 524L272 529Z',g(295,484,313,543,sea,ice,-.33));
   l('M306 474L358 556L383 541M298 481L271 531L241 579',gold,3);
   bow(c,b,305,475,18);
  }
  if(k==='polar')for(let i=0;i<4;i++)l('M274 '+(611+i*7)+'Q352 '+(557+i*9)+' 429 '+(587+i*5),i%2?sea:pearl,3);
 }else{
  const wrap=k==='orbit'?'M292 449L417 466Q417 532 285 654L250 693Q247 574 292 449Z':
   k==='cacao'?'M290 447L405 456L433 685L312 739L248 705Z':'M290 450L405 458L432 671Q395 750 239 739Z';
  p(wrap,g(268,555,423,599,-.36,.36,.02,-.29,.05,-.44));
  if(k==='cacao'){
   inside(wrap,()=>{
    for(let i=0;i<14;i++){
     l('M196 '+(453+i*30)+'l252 103',gold,2,.8);
     l('M220 '+(511+i*30)+'l257 -136',pearl,3,.66);
    }
   });
  }else{
   const seam=k==='orbit'?'M404 481Q399 534 260 661':'M421 655Q377 733 244 727';
   l(seam,gold,4);l(seam,pearl,1.35);
   if(k==='orbit'){
    star(318,540,22);star(339,532,11);star(310,565,7,gold);
    l('M287 550Q354 459 379 491Q391 504 351 538',pearl,2.6);
   }else{
    p('M351 596C274 562 283 683 358 642Q306 642 351 596Z',gold,pearl,1);
    star(349,623,15);star(366,611,6);
   }
  }
 }
 band(b);
 if(k==='pomme'||k==='gathered'||k==='tide')bow(c,b,303,473,22);
 else if(k==='rosette'||k==='hike')medallion(c,b,355,467,17,k==='hike'?'leaf':'rose');
 else bead(359,461,5,gold);
}


// The rim data are also used by the trouser layer to tuck its cuffs.
const shafts={
 'zip-ankle':[879,229,381],dew:[833,242,380],glacier:[802,248,379],
 constellation:[771,254,378],hiking:[894,228,381]
};
function shoe(c,b,k,skin,card){
 const {p,l,g,shade,glint,star,bead}=b;
 const dew=k==='dew',glacier=k==='glacier',hike=k==='hiking',high=k==='constellation',satin=k==='satin';
 const shaft=shafts[k],heel=high||glacier||k==='zip-ankle',flat=satin||k==='scallop';
 const hardware=high||hike?gold:pearl;
 const side=flat?'M363 939Q379 944 401 960Q438 965 452 987Q467 1010 419 1009L359 993Q351 971 363 939Z':
  'M358 934L401 932Q418 964 445 973Q463 984 454 1003L410 1005L357 982Z';
 const front=flat?'M200 949Q221 935 240 945Q253 974 250 998Q243 1024 203 1010Q187 1004 193 980Z':
  'M198 932L245 934Q259 984 249 1002Q235 1025 199 1011Q183 993 198 932Z';
 if(heel)p('M357 965L389 980L377 1005L361 1005Z',g(358,968,384,973,-.6,.32,-.12,-.66));
 p(side,g(363,947,431,979,-.42,.08,.34,-.26,.27,-.43));
 p(front,g(189,968,251,979,-.52,.06,.44,.04,-.26,.06,-.47));
 if(shaft){
  const [y,a,z]=shaft;
  for(const [x,u,isFar] of [[a,220,false],[z,381,true]]){
   const r=dew?37:hike?33:high?29:31;
   const lip=glacier?'Q'+x+' '+(y-36)+' '+(x+r)+' '+(y+10):'Q'+x+' '+(y-8)+' '+(x+r)+' '+(y+1);
   const opening='M'+(x-r)+' '+y+lip;
   const d=opening+'L'+(u+23)+' 942Q'+u+' 967 '+(u-23)+' 943Z';
   p(d,g(x-r,y,x+r,y+x-u,-.46,.11,.49,.13,-.17,-.36,.12,-.56));
   shade('M'+(u-20)+' 943l34 -14l-28 5l-6 -8l41 -3l-32 -3Z',.27);
   l(opening,hardware,4);
   if(dew){
    c.save();c.translate(0,11);l(opening,-.61,16);l(opening,sea,12);c.restore();
    medallion(c,b,x-4,y+24,15);
    glint('M'+(x-19)+' '+(y+28)+'l'+(u-x)+' 47l8 -41Z');
   }else if(high){
    for(let i=0;i<3;i++){
     const px=x+(u-x)*(i+.65)/3,py=y+32+i*43;
     star(px+(i%2?11:-5),py,14-i*3,gold);star(px-12,py+16,5);
    }
    l('M'+(x-5)+' '+(y+32)+'l'+(isFar?16:8)+' 43l'+(isFar?-16:-24)+' 43',pearl,1.8);
    l('M'+(x-r)+' '+(y+9)+'l42 19l16 -17',gold,3.2);
   }else if(glacier){
    p('M'+(x-r-5)+' '+(y+4)+'l19 -23l21 23l37 -18l-6 36l-20 22l-45 -12Z',g(x-28,y,x+24,y,ice,sea,.23,pearl));
    l('M'+(x-13)+' '+(y-18)+'l10 44l37 -35',.03,2);
    l('M'+(x+15)+' '+(y+31)+'L'+(u-18)+' 909',pearl,8);
    medallion(c,b,u-10,913,13,'gem');
   }else if(hike){
    c.save();c.translate(0,9);l(opening,-.74,26);l(opening,'#d0a16c',20);c.restore();
    for(const t of [914,937,955]){
     const strap='M'+(u-28)+' '+(t-4)+'l58 9';
     l(strap,-.75,13);l(strap,-.25,9);bead(u+12,t+2,4,gold);
    }
   }else{
    const zip='M'+(x+17)+' '+(y+4)+'L'+(u-12)+' 942';
    l(zip,-.73,9);l(zip,pearl,4);bead(x+13,y+10,5,gold);
    star(x-13,y+23,9);
   }
  }
 }else{
  const sole=g(0,935,0,987,-.52,.02,.26,-.32);
  if(card)p('M202 953Q216 939 238 950L241 969L200 965ZM365 943L410 964L390 976L363 967Z',sole);
  else{
   p('M205 936Q200 953 198 966Q218 981 245 967Q237 945 236 935M368 935L368 964Q396 980 404 985L433 976Q408 961 398 935',g(0,938,0,969,skin,skin,.56),-.69,1.42);
  }
  if(satin){
   for(const d of ['M202 887L236 913L202 935L238 956M238 887L203 913L236 935L199 956',
    'M362 879L397 909L366 934L399 952M397 880L363 910L397 934L369 962']){
    l(d,-.54,7);l(d,petal,4.8);
   }
   bow(c,b,221,891,13);bow(c,b,382,884,13);
  }else{
   const contour='M194 976Q201 957 212 969Q219 948 230 969Q242 958 247 977M399 981Q401 969 410 971Q414 952 427 969Q440 965 445 977';
   l(contour,-.58,9);l(contour,sea,6);
   for(let i=0;i<3;i++){bead(202+i*17,978,5);bead(405+i*13,981-i*4,5);}
  }
 }
 if(!flat){
  l('M198 968Q224 959 244 970M398 985Q413 972 420 969',-.5,2);
  glint('M198 986Q209 968 234 977Q212 975 203 991ZM415 984Q423 973 441 985Z');
 }
 if(satin){
  medallion(c,b,224,976,13,'rose');medallion(c,b,419,977,13,'rose');
 }
 const rubber=hike||dew?-.65:heel?-.44:-.38;
 p('M191 994Q220 1010 252 992L250 1006Q228 1029 194 1009Z',rubber);
 p(heel?'M379 975Q430 1008 457 991L454 1003Q419 1016 391 991Z':'M358 984Q410 998 455 989L455 1005Q416 1019 357 999Z',rubber);
 l(heel?'M400 990Q420 1004 452 997':'M360 989Q410 1002 453 994',hardware,2);
 l('M195 1000Q217 1015 249 999',hardware,2);
 if(hike||dew)for(const [x,n,y] of [[199,5,1008],[363,9,1000]]){
  for(let j=0;j<n;j++){
   const height=y+6*Math.sin(j/(n-1)*Math.PI);
   p('M'+(x+j*10)+' '+height+'h7l-1 6h-7Z',-.6,-.8,1.5);
  }
 }
}


// The following garments keep their original fitted plates. Larger woven
// panels, fastenings and cuffs are intentionally not dyed with the ground.
const trims={
 'meteor-top':'meteor','starlight-station-top':'station','apple-pier-top':'patch',
 'ribbon-post-top':'bow','glass-garden-top':'ivy','shell-bay-top':'navy',
 'snow-lake-top':'mitt','melon-market-top':'chef','ivy-maze-top':'vine',
 'kite-field-top':'fold','rose-gate-top':'roses','coral-reef-top':'reef',
 'cocoa-hill-top':'placket','night-sky-top':'midnight','apple-pier-gold':'rosette',
 'melon-market-gold':'tassel','brass-tower-couture':'clock','moon-bridge-couture':'luna',
 'apple-pier-couture':'apple','aurora-couture':'halo','moon-bridge-gold-theme':'moon'
};
const panels={
 'starlight-station-skirt':'envelope','apple-pier-skirt':'apron','melon-market-skirt':'sun',
 'cocoa-hill-skirt':'patch','ivy-maze-skirt':'vine','lemon-fair-skirt':'lemon',
 'ribbon-post-runway':'ribbon','brass-tower-runway':'key','night-sky-skirt':'night',
 'moon-bridge-runway':'moon','moon-bridge-skirt':'lace','melon-market-runway':'tucks'
};
const fastenings={
 'prism-workshop-shoe':'prism','ribbon-post-shoe':'ribbon','ivy-maze-shoe':'spats',
 'snow-lake-shoe':'snow','glass-garden-shoe':'leaves','coral-reef-shoe':'reef',
 'kite-field-shoe':'wings','rose-gate-shoe':'rose','evergreen-shoe':'velcro'
};
function shoulderTrim(c,b,k){
 const {p,l,bead,g,star}=b;
 if(k==='rosette'||k==='tassel'||k==='moon'){
  if(k==='rosette'){
   medallion(c,b,305,317,24,'rose');bow(c,b,313,348,18);
  }else if(k==='tassel'){
   for(const [x,s] of [[284,-1],[398,1]]){
    l('M'+x+' 297l'+(s*8)+' 57',gold,9);
    p('M'+(x+s*8)+' 337l-14 31h32Z',pearl);
    bead(x+s*8,339,8,gold);
   }
  }else{
   p('M392 274C327 254 322 345 386 338Q356 356 328 328Q296 256 392 274Z',gold);
   star(374,297,16);
  }
  return;
 }
 if(k==='patch'||k==='chef'||k==='placket'){
  const bib=k==='patch'?'M303 277L325 284L318 326L374 328L381 280L395 288L380 432L300 425Z':
   k==='chef'?'M307 274L393 298L384 411L311 408Z':'M322 256L372 260L392 430L314 426Z';
  p(bib,g(301,310,403,325,-.29,.36,k==='chef'?pearl:.09,-.36));
  if(k==='patch'){
   l('M310 286L306 417L373 424L387 289',gold,2.4);
   l('M344 327L339 367',-.5,2.8);
   p('M313 363L370 366L367 403L336 413L309 400Z',.48);l('M313 371L370 374',pearl,3);
   bead(314,335,5,gold);bead(377,339,5,gold);
   p('M344 380C320 361 316 407 344 401C369 407 366 359 344 380Z','#be313f',gold,2.5);
   p('M343 380Q347 368 356 373Q351 381 343 380Z',sea,pearl,1.4);
   l('M329 391Q327 384 335 383',pearl,2.4);
  }else for(let j=0;j<5;j++){
   if(!j){
    l(k==='chef'?'M310 285L382 306M311 394L379 400':'M328 265L321 419L384 423L367 267',gold,2.5);
    if(k==='chef'){
     l('M336 321L351 384M350 321L334 383M331 325L335 341L340 325M355 325L351 341L346 324',-.5,3.2);
     bead(343,351,6,gold);
    }
   }
   const y=295+j*24;
   if(k==='placket')l('M318 '+y+'l63 24m-65 -1l60 -24',pearl,3);
   for(const x of [322,373])bead(x,y,5,k==='chef'?b.ink:gold);
  }
 }else if(k==='bow'||k==='ivy'||k==='roses'||k==='apple'){
  p('M274 270L309 251Q303 275 346 293Q366 288 362 248L403 271Q409 324 347 313Q289 336 274 270Z',g(280,255,299,319,ice,pearl,.57));
  if(k==='roses'){
   for(const [x,y] of [[299,302],[335,315],[375,307]])medallion(c,b,x,y,19,'rose');
  }else if(k==='ivy'){
   for(const x of [302,347,383])medallion(c,b,x,x===347?315:298,18,'leaf');
  }else if(k==='apple'){
   p('M345 311C304 279 307 354 346 350C385 359 381 281 345 311Z','#b83446',gold,3);
   l('M346 313L339 298',b.ink,4);medallion(c,b,355,300,12,'leaf');
  }else bow(c,b,348,305,39);
 }else if(k==='navy'||k==='fold'||k==='mitt'||k==='halo'||k==='reef'){
  const d=k==='mitt'?'M282 252Q338 275 395 257L407 309L374 328L360 395L312 381L320 316L275 301Z':
   k==='fold'?'M261 268L316 258L358 315L365 252L424 291L361 353Z':
   k==='halo'?'M242 315Q296 302 309 244L364 241Q388 302 434 310L404 333L348 308L274 334Z':
   k==='reef'?'M269 271Q315 296 354 259L406 299Q399 360 371 336Q342 373 312 339Q269 357 269 271Z':
   'M267 269L307 249L353 347L374 257L413 287L357 374Z';
  p(d,g(318,251,349,352,k==='halo'?sea:pearl,k==='reef'?petal:.22,-.42,.27));
  if(k==='fold'){
   p('M263 267L318 257L358 315L366 253L422 291L374 302L360 342Z',g(310,283,415,327,.57,.11,-.43,.61));
   l('M301 277L358 326L402 285',gold,2.7);
  }
  l(d,pearl,2);
  if(k==='navy')bow(c,b,352,337,25);
  if(k==='fold'||k==='halo')medallion(c,b,355,311,17,'gem');
  if(k==='mitt'){
   l('M286 261Q347 285 392 264M287 271Q347 293 394 274',ice,3);
   for(let i=0;i<5;i++)star(299+i*23,287+13*Math.sin(i*.73),11-i%2*4);
   for(let i=0;i<6;i++)l('M'+(314+i*8)+' '+(377+i*2)+'l-4 26',pearl,4);
   l('M321 352L366 365M318 361L364 373',pearl,3);
  }
  if(k==='reef')for(let i=0;i<8;i++)bead(282+i*16,313+Math.sin(i*.42)*22,5);
 }else{
  const night=k==='midnight'||k==='luna';
  const diagonal=k==='station'||k==='clock'||k==='vine';
  const d=diagonal?'M277 281Q346 361 401 382':'M393 269Q335 358 291 369';
  l(d,-.76,31);l(d,night?gold:.23,26);l(d,night?-.48:pearl,17);
  if(k==='vine')for(let i=0;i<5;i++)medallion(c,b,292+i*22,294+i*20,12,'leaf');
  else if(k==='clock'){
   bead(348,346,26,gold);bead(348,346,21);
   l('M347 330V346L359 353',b.ink,3.5);
  }else if(k==='luna'){
   p('M341 279Q308 355 380 330Q361 365 327 346Q296 302 341 279Z',pearl,gold,3);
  }else if(k==='station'){
   epaulette(c,b,281,267,30,-.19);medallion(c,b,362,366,19,'gem');
  }else{
   l('M374 266L338 327L289 349L314 332Z',gold,2.1);
   for(let i=0;i<4;i++)star(319+i*18,349-i*19,21-i*3,night?pearl:gold);
   if(night)epaulette(c,b,389,264,28,.2);
  }
 }
}
function skirtTrim(c,b,k){
 const {p,l,g,star,bead}=b;
 if(k==='ribbon'||k==='lace'||k==='tucks'){
  if(k==='ribbon')bow(c,b,329,535,33);
  if(k==='lace')for(let i=0;i<10;i++){
   const x=263+i*16,y=547+Math.sin(i/2.8)*13;
   l('M'+x+' '+y+'q7 30 16 1',pearl,5);bead(x,y,4);
  }
  if(k==='tucks')l('M282 504Q337 533 398 510',gold,4);
  if(k==='tucks')for(let i=0;i<6;i++){
   const x=285+i*22;
   const y=505+16*Math.sin(i*.56);
   p('M'+x+' '+y+'l'+(i-4)*4+' 39l19 2Z',g(x-11,553,x+12,553,-.42,pearl,.21),-.45);
   bead(x,y,4,gold);
  }
 }else if(k==='apron'||k==='envelope'||k==='patch'||k==='lemon'){
  const d=k==='apron'?'M296 500L383 505L406 571Q339 604 276 564Z':
   k==='patch'?'M284 523H333L320 571L274 566ZM372 516L414 525L420 572L375 564Z':
   k==='envelope'?'M276 510L409 520L357 580L274 546Z':'M301 518Q349 568 404 522Q385 603 301 518Z';
  p(d,g(292,544,410,531,k==='lemon'?gold:.35,pearl,k==='lemon'?gold:.48));
  l(d,gold,2);
  if(k==='envelope'){
   p('M276 510L409 520L356 549L276 520Z',g(301,514,387,545,-.32,.63,-.42),gold);
   l('M283 543L352 573L393 531',-.39,1.9);
   medallion(c,b,356,546,13,'gem');
  }
  if(k==='patch'){
   l('M284 533L304 548L328 540M374 533L395 547L415 541',-.45,3);
   l('M284 529L304 544L328 536M374 529L395 543L415 537',pearl,2);
   for(const x of [304,395])bead(x,542,5,gold);
  }
  if(k==='apron'){
   l('M295 512Q333 530 386 515M281 555Q343 596 402 562',-.39,3);
   l('M281 561Q343 602 404 568',gold,3);
   medallion(c,b,308,552,14,'rose');medallion(c,b,373,553,14,'rose');
  }
  if(k==='lemon'){
   for(const x of [357,368,379,390])l('M364 542L'+x+' 559',.04,2.5);
   l('M329 535Q375 570 400 530',gold,3.2);
  }
 }else{
  const d=k==='moon'?'M294 515Q340 551 403 522':'M284 519Q330 584 421 525';
  l(d,-.64,7);l(d,gold,4);
  if(k==='vine')for(let i=0;i<5;i++)medallion(c,b,295+i*28,535+Math.sin(i*.8)*20,12,'leaf');
  if(k==='night')for(let i=0;i<5;i++)star(294+i*27,534+Math.sin(i*.8)*21,12,gold);
  if(k==='sun')medallion(c,b,355,552,18);
  if(k==='key'){bead(306,545,10,gold);l('M306 550V577h9M306 568h8',gold,4);}
  if(k==='moon')bow(c,b,353,543,18);
 }
}
function shoeTrim(c,b,k){
 const {p,l,g,bead}=b;
 for(const [x,y,side] of [[221,963,-1],[396,955,1]]){
  c.save();c.translate(x,y);if(side===1)c.rotate(.39);
  if(k==='ribbon'||k==='leaves'||k==='rose'){
   if(k==='ribbon')bow(c,b,0,-7,29);
   else medallion(c,b,0,-4,22,k==='leaves'?'leaf':'rose');
  }else if(k==='spats'||k==='snow'){
   const d=k==='snow'?'M-33 -63Q-19 -83 -10 -71Q1 -88 12 -73Q25 -83 36 -60L25 -39L-29 -40Z':
    'M-30 -39L29 -51L24 -12L5 3L-28 -10Z';
   p(d,g(-30,-46,30,-41,-.38,.42,pearl,.37,-.31));l(d,pearl,2.5);
   if(k==='snow')b.star(-side*12,-60,13,pearl);
   else l('M-29 -29L26 -41M-27 -26L26 -38',gold,2.2);
   for(const dy of [-17,-28])bead(side*15,k==='spats'?dy:dy-29,4,gold);
  }else if(k==='velcro'){
   for(let i=0;i<2;i++){
    const d='M-24 '+(i*15-11)+'l49 -7';
    l(d,-.69,14);l(d,g(-21,-14,24,-16,.44,pearl,.34),10.4);
    bead(side*17,i*15-(side>0?17:12),3.4,gold);
   }
  }else{
   c.scale(side,1);
   const d=k==='wings'?'M-7 6L46 -40L40 -17L56 -27L43 -1L49 -3L29 10Z':
    k==='prism'?'M-20 1L5 -29L29 -12L12 9L-22 17Z':
    'M-18 -9Q-16 -37 3 -19Q12 -39 22 -18Q40 -29 34 -4L-15 9Z';
   p(d,g(0,5,11,-21,sea,k==='reef'?petal:pearl,.08),-.69);
   l('M-4 0L20 -14',pearl,3);bead(-7,1,5,gold);
  }
  c.restore();
 }
}


// Use the main swatch for the garment only. Lining and hardware retain
// their contrast and highlights when the player previews a new dye.
export function womensRunway(item,{atelier,band,litSkin}){
 const design=womensCut(item),k=design?.cut;
 const {id,slot}=item;
 if(k){
  const swatch=(c,color)=>atelier(c,color||item.color);
  if(slot==='top'){
   const train=['pearl-fan','fir','comet','cascade'].includes(k);
   return {
    bounds:train?[151,200,365,496]:[177,208,314,275],
    draw:(c,color,skin,card,rim,motion)=>shoulders(c,swatch(c,color),k,motion?.replaceClasp),
    back:train?(c,color)=>highCape(c,swatch(c,color),k):undefined
   };
  }
  if(slot==='bottom'){
   const hem=k==='bermuda-pleats'?670:Math.max(drapes[k][0],drapes[k][1]);
   return {bounds:[191,428,306,hem-400],overBoot:design.family==='long-skirt',tuckCuff:k==='cacao'||k==='north',
    draw:(c,color)=>skirt(c,swatch(c,color),k,band)};
  }
  const rim=shafts[k],y=rim?rim[0]-25:858;
  return {bounds:[168,y,308,1029-y],rim,
   draw:(c,color,skin,card)=>shoe(c,swatch(c,color),k,litSkin(skin),card)};
 }
 const accent=trims[id]||panels[id]||fastenings[id];
 if(!accent)return null;
 const existing=rewardTrim(item);
 const bounds=slot==='shoes'?[163,853,326,180]:slot==='bottom'?[228,416,236,216]:
  item.base==='top-night'||item.regular||item.box?[135,191,405,590]:[153,207,343,339];
 return {
  ...existing,bounds:existing?.bounds||bounds,
  adorn(c,color,skin,card,options){
   existing?.adorn?.(c,color,skin,card,options);
   const b=atelier(c,color||item.color);
   if(slot==='shoes')shoeTrim(c,b,accent);
   else if(slot==='bottom')skirtTrim(c,b,accent);
   else shoulderTrim(c,b,accent);
  }
 };
}
