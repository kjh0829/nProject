import {ink,pearl,brass,snap} from './womenswear-trim.mjs';

// Pull a crease away from its seam. The ridge catches light from above,
// then rolls under. The far end should dissolve into the photographed cloth.
function crease({c,fill},x,y,u,v,a,h,depth,strength=1){
 const fade=c.createLinearGradient(x,y,a,h);
 fade.addColorStop(0,ink);fade.addColorStop(.45,ink);fade.addColorStop(1,ink+'00');
 const start='M'+x+' '+y+'Q'+u+' '+v+' '+a+' '+h+'Q';
 const lip=d=>start+u+' '+(v+d*depth)+' '+x+' '+y+'Z';
 fill(lip(3.1),fade,.10*strength);
 fill(lip(1.45),fade,.19*strength);
 fill(lip(-.95),pearl,.145*strength);
}

function jeans(b){
 const {fill,line,detail}=b;
 // Keep the rivets and existing gold stitch row clear of the whiskers.
 crease(b,289,507,315,522,349,519,5.2);
 crease(b,404,516,391,523,359,529,4.7);
 fill('M303 511Q319 514 335 510Q318 520 303 511Z',ink,.24);
 line('M313 500Q326 505 336 501L334 510L314 510Z',ink,.37,1.25);
 if(detail)line('M315 505L333 505',brass,.78*detail,1,[2.5,2]);
 // The relaxed knee breaks earlier. Keep the lower leg smoother where
 // the denim is taut and gather only where it meets the shoe.
 fill('M336 544Q352 591 289 715Q332 604 336 544ZM357 548Q392 628 371 690Q367 608 357 548Z',ink,.16);
 crease(b,260,695,272,700,298,695,5,.88);
 crease(b,252,726,287,732,300,714,6);
 crease(b,290,746,280,754,255,751,4,.65);
 crease(b,405,700,391,709,372,705,4);
 crease(b,365,724,380,736,403,728,5,.82);
 crease(b,214,847,224,862,242,861,5);
 crease(b,398,853,387,869,361,865,5);
}

// Separate bib and leg plates are also used on the single-item card.
function overalls(b,part){
 const {line,fill,detail}=b;
 if(part!=='legs'){
  line('M290 295L313 289L316 304L299 310ZM385 289L401 289L407 299L391 300Z',ink,.51,2);
  line('M293 295L312 290L315 303L300 308M387 289L400 290L405 298L392 299',brass,.9,1.6);
  snap(b,306,318,5.7);snap(b,400,307,4.8);
  const pocket='M335 333Q366 328 391 324L395 373L373 390L341 380Z';
  fill('M341 380L373 390L395 373L391 324Q397 343 399 375L374 395Z',ink,.24);
  line('M337 334Q370 329 389 326',pearl,.66,1.6);
  crease(b,319,376,329,373,339,362,4.6,.71);
  crease(b,308,398,328,396,347,415,5,.76);
  crease(b,402,383,387,396,377,418,5,.56);
  fill(pocket,ink,.046);line(pocket,ink,.42,1.5);
  line('M337 340L391 331M345 378L372 387L391 371',pearl,.85,1.6);
  if(detail)line('M339 336L344 377L372 386L391 371L388 328M339 343L388 334',ink,.5*detail,.95,[2.2,2.8]);
  line('M335 333L343 332M385 325L391 324',ink,.66,2.2);
  fill('M303 432Q352 448 402 440L403 445Q350 452 303 432Z',ink,.22);
  line('M309 415Q352 424 399 419M300 431Q352 448 402 440',ink,.34,1.6);
  line('M339 419L333 442L343 444L349 420M399 421L402 441',ink,.42,1.55);
  line('M341 420L336 440M345 438L348 423',pearl,.77,1.8);
  for(const [x,y,r] of [[306,424,5.8],[299,445,5],[292,461,4.2]])snap(b,x,y,r);
 }
 if(part==='bib')return;
 line('M372 445Q375 491 361 516M323 440Q308 461 285 471',ink,.32,1.55);
 if(detail)line('M369 446Q371 491 358 514M326 443Q309 465 286 475',ink,.49*detail,1.1,[3,2.8]);
 // The canvas already has deep drape. Reinforce the valleys at the knee
 // and follow the bent leg with a softer flat-felled seam than the jeans.
 crease(b,285,485,308,475,351,510,6,.75);
 crease(b,414,493,386,499,370,517,4,.85);
 crease(b,275,667,288,679,310,689,6,.72);
 crease(b,264,696,285,710,290,704,4,.61);
 crease(b,412,695,393,708,365,699,5,.72);
 crease(b,367,714,390,731,406,738,6,.66);
 // Keep the far side seam below the hem of the open coat. The near one
 // rolls into view slightly earlier as the knee bends.
 const seam='M278 616Q280 676 251 730Q235 759 228 781Q218 819 211 866M411 630Q403 690 402 718Q394 819 395 869';
 function thread(color){
  const shade=b.c.createLinearGradient(0,630,0,866);
  shade.addColorStop(0,color+'00');shade.addColorStop(.22,color);
  shade.addColorStop(.74,color);shade.addColorStop(1,color+'00');
  return shade;
 }
 line(seam,thread(ink),.27,1.45);
 if(detail){
  b.c.save();b.c.translate(2,0);
  line(seam,thread(pearl),.68*detail,1.2,[3,2.7]);
  b.c.restore();
 }
}

function skirt(b,key){
 const {line,fill,detail}=b;
 if(key==='bottom-starlit'){
  fill('M335 482Q329 551 319 602Q327 581 335 482M403 496Q409 545 408 599Q416 557 403 496Z',ink,.42);
  for(const [x,y] of [[346,490],[344,513],[342,537],[395,494],[396,516],[397,538]])snap(b,x,y,5.2);
  line('M335 482Q328 542 319 602M403 496Q409 545 408 599',brass,.82,1.3);
  line('M287 512L304 516L296 546L281 543ZM288 516L299 518L294 542L283 541Z',brass,.68,1.2);
  for(const [x,y] of [[314,588],[367,596],[384,587],[423,581]])line('M'+(x-3)+' '+y+'h6m-3 -4v8',pearl,.85,1.1);
 }else if(key==='bottom-check'){
  // Match the deep returns of the pleats. A straight line would cut
  // across the plaid when the cloth opens towards the waved hem.
  const folds='M306 486Q296 546 277 596M326 488Q321 540 307 599M352 489L347 599M380 490L389 597M410 492L431 594';
  fill('M306 486Q296 546 277 596L267 599Q292 537 306 486M326 488Q321 540 307 599L299 596Q319 523 326 488M349 541L347 599L339 601ZM380 490L389 597L382 600ZM410 492L431 594L423 598Z',ink,.21);
  line(folds,ink,.32,2);
  b.c.save();b.c.translate(2.3,0);line(folds,pearl,.31,1.7);b.c.restore();
  if(detail)line('M247 585Q264 575 279 589T305 592Q319 586 334 594T364 593Q371 590 384 594T410 593Q419 587 433 591T450 586',pearl,.76*detail,1.2,[2,2.5]);
 }else if(key==='bottom-coast'){
  fill('M331 490L315 579L304 578ZM352 541L355 580L344 577ZM401 496L418 579L408 578Z',ink,.33);
  snap(b,348,493,4.4);snap(b,386,495,4.6);
  line('M285 519Q289 524 294 521M293 511L291 524M286 514L296 516M302 485Q297 497 283 503',brass,.87,1.9);
  line('M331 490L315 579M350 502L355 580M401 496L418 579',ink,.44,1.7);
  if(detail)line('M332 494L318 575M403 501L420 574',pearl,.57*detail,1.1,[2.3,3]);
 }else if(key==='bottom-forest'){
  fill('M281 535L309 539L321 516L312 546L286 541ZM404 541L418 544L430 542L421 549L406 546Z',ink,.38);
  line('M267 570L303 582L314 544M404 579L434 581',ink,.38,2.5);
  line('M282 512L321 516L309 539L287 535L272 541M400 519L423 519M400 521L404 541L418 544L430 542',ink,.54,1.8);
  line('M279 511L317 516M401 519L425 520',pearl,.42,1.6);
  if(detail)line('M274 543L267 569L303 580L314 543M402 546L405 578L434 580',pearl,.53*detail,1.2,[2.6,2.5]);
  snap(b,291,530,3.15);snap(b,420,538,2.85);
  line('M284 542L293 545L291 554L282 551ZM420 550L428 547L428 556L420 558Z',brass,.85,1.55);
 }else if(key==='bottom-blossom'){
  fill('M359 513L381 524L393 498L384 531Q372 527 359 513Z',ink,.28);
  fill('M304 495Q294 547 274 592L267 590Q294 542 304 495M325 498Q319 548 310 599L304 598ZM348 497L343 600L337 598ZM384 530L388 599L381 596Z',ink,.145);
  line('M369 491L359 513L381 524L393 498M412 495L416 516',ink,.36,1.6);
  line('M400 506L401 532',brass,.93,1.65);
  for(const y of [508,520,531])snap(b,401,y,2.6,'#ffe2ae');
  if(detail)line('M248 598Q260 586 273 594T300 594T327 595T354 596T381 596T408 594T434 591T452 587',pearl,.83*detail,1.55,[1,2.9]);
 }else if(key==='bottom-cafe'){
  fill('M377 491Q360 527 401 550L397 555Q353 531 377 491Z',ink,.33);
  crease(b,310,515,324,520,351,515,3,.78);
  line('M377 491Q360 527 401 550M389 493Q375 528 404 545M407 493Q419 513 406 524',ink,.39,1.5);
  line('M380 495Q363 524 396 545M404 519Q409 514 403 497',pearl,.74,1.55);
  line('M405 534Q407 527 413 528M415 522Q416 517 420 517',pearl,.78,2.1);
 }else if(key==='bottom-nocturne'){
  line('M275 511Q274 538 255 583M417 519L432 584',pearl,.18,1.5);
  fill('M295 497L312 499Q289 526 265 615Q289 510 295 497M381 504L393 500Q399 545 398 568Z',ink,.2);
  // Open the long satin flutes below the highlights and recess the two
  // rows of gold piping into the turned hem.
  const shade=b.c.createLinearGradient(0,593,0,727);
  shade.addColorStop(0,ink+'00');shade.addColorStop(.55,ink);shade.addColorStop(1,ink+'00');
  fill('M296 579Q277 668 266 736L250 736Q278 652 296 579M338 584Q331 669 326 736L307 736Q328 666 338 584M371 598Q374 690 383 736L366 736ZM403 578Q429 688 433 736L416 736Z',shade,.205);
  b.gleam('M279 725Q307 666 311 594Q309 678 279 725Z',281,710,314,720,.19);
  line('M230 745L458 745M230 752L458 752',ink,.37,1.6);
 }
}

// Hem paths sampled from the overlapping sections in collection.skirt.
// A narrow contact and a softer cast shadow sit just below the piping,
// leaving the photographed flutes and the metal thread intact.
const apron='M290 584Q301 601 312 598Q323 612 334 606Q345 617 356 608Q367 615 378 603Q389 607 400 592';
const overlaps={
 apron,parcel:apron,
 petal:'M241 632Q268 646 293 627Q318 639 341 617Q364 627 389 602Q414 609 441 583',
 prism:'M249 575Q282 600 312 604Q341 625 370 625Q400 641 433 636',
 frost:'M240 663Q262 677 282 657Q303 669 322 647Q341 658 360 635Q379 644 400 619Q420 626 442 600',
 cascade:'M240 685Q267 698 293 676Q318 686 341 661Q364 669 389 642Q415 647 442 618',
 ripple:'M245 609Q271 626 295 609Q319 625 341 605Q363 618 387 597Q411 607 437 583',
 flame:'M244 608Q265 621 285 615Q304 627 323 620Q341 629 359 621Q378 629 397 619Q417 626 438 615',
 ball:'M224 661Q244 685 264 676Q285 699 304 689Q323 710 341 699Q359 720 378 708Q397 727 418 714Q438 732 458 718M246 629Q266 641 286 627Q305 637 323 622Q341 631 359 614Q377 621 396 602Q416 608 436 588',
 gown:'M259 571Q277 609 295 629Q315 645 334 666Q355 692 377 721Q402 747 428 770Q442 783 456 784',
 veil:'M260 561Q278 592 296 614Q316 631 335 651Q355 671 376 700Q407 743 425 751Q438 763 452 765',
 moon:'M260 580Q277 611 295 630Q315 646 335 656Q355 671 376 690Q401 710 426 713Q439 714 453 710',
 clock:'M260 563Q279 593 296 607Q315 620 335 630Q355 638 376 658Q398 674 424 675Q436 682 450 675'
};

function knot(b,x,y,r){
 const {c,fill,line}=b;
 c.save();c.translate(x,y);c.scale(r/22,r/22);
 fill('M-22 -3Q-11 -5 -4 -1L-5 3ZM6 -1Q13 -6 21 -3L5 3ZM-14 7L-5 4L-13 13ZM6 3L16 8L11 13Z',ink,.34);
 line('M-20 -5Q-15 -7 -8 -4M8 -5L17 -8',pearl,.6,1.2);
 c.restore();
 snap(b,x,y,r*.196);
}

function utility({c,fill,line,detail},x,y,scale,lean){
 c.save();c.transform(scale,0,lean,1,x,y);
 fill('M-22 28L3 37L23 29L22 35Q5 49 -22 34Z',ink,.35);
 line('M-20 7L-22 20M-19 30L-19 64',pearl,.31,1.2);
 if(detail)line('M-20 7L-21 20L-6 26M9 27L21 22L22 10M-17 36L-18 63L4 69L17 63L18 36',pearl,.6*detail,1,[2.7,2.6]);
 line('M-3 31L6 31M-3 32L-3 36',pearl,.86,1.25);
 c.restore();
}

function collection(b,kind,hip){
 const {c,fill,line,detail}=b;
 if(hip){
  if(kind==='utility'){
   utility(b,298,507,1,-.145);utility(b,410,513,.715,.084);
  }else if(kind==='purse'){
   b.gleam('M287 511L334 515L332 535L308 542L285 532Z',284,520,322,529,.26);
   fill('M287 536L307 544L331 537L330 541L308 551Z',ink,.38);
   if(detail)line('M290 515L287 530L304 536M316 535L330 531L331 519M293 541L292 556L307 562L325 558L325 541',pearl,.69*detail,1.1,[2.4,2.4]);
   snap(b,310,538,3.3);
  }else if(kind==='bow'||kind==='cravat')knot(b,kind==='bow'?297:394,503,22);
  else if(kind==='lace'||kind==='flare'){
   fill('M280 500Q308 504 328 505L321 513Q297 505 278 508ZM377 508L426 508L427 517Q408 511 379 516Z',ink,.27);
   fill('M316 510Q302 518 287 543Q296 521 316 510M397 512Q409 522 418 552Q406 523 397 512Z',pearl,.22);
  }
  return;
 }
 const hem=overlaps[kind];
 if(hem){
  c.save();c.translate(0,2.5);
  line(hem,ink,.19,4);
  c.translate(0,1.4);line(hem,ink,.12,6.6);
  c.translate(0,1.5);line(hem,ink,.065,9.2);
  c.restore();
  if(hem===apron){
   fill('M393 503L401 592L407 589Z',ink,.27);
   if(detail)line('M302 527L293 583M389 508L397 589',ink,.4*detail,.95,[3,2.2]);
  }
 }
 const bow=['petal','parcel','apron','ball','ripple'].includes(kind);
 const belt=bow?'M279 495L289 496M330 502Q370 506 427 503':'M279 495Q312 501 351 503M363 504Q398 505 427 503';
 line(belt,ink,.39,4);
 if(bow)knot(b,310,499,17);
 else line('M354 497L357 493L358 495',pearl,.88,1.05);
}

export function finishWomensBottom(b,key,part){
 b.c.save();b.c.translate(-145,-230);
 if(key.startsWith('look-skirt-'))collection(b,key.slice(11),false);
 else if(key.startsWith('look-hip-'))collection(b,key.slice(9),true);
 else if(key==='bottom-overall')overalls(b,part);
 else if(key==='bottom-lilac'){
  crease(b,270,534,292,560,309,552,5,.82);
  crease(b,346,554,326,575,292,577,4,.8);
  crease(b,355,561,375,541,395,541,5,.72);
  b.fill('M269 585Q305 595 347 588L347 582Q305 591 269 585M350 583Q389 594 424 582Q389 587 350 578Z',ink,.24);
  b.line('M301 485Q297 516 274 534M330 492L323 543M354 487Q359 529 353 548M402 491Q398 529 402 544',ink,.36,1.5);
  b.line('M304 488Q301 517 278 535M332 496L325 537M403 496L405 544',pearl,.48,1.55);
  const cuff='M269 585Q305 595 347 588M350 583Q389 594 424 582';
  b.line(cuff,ink,.47,1.9);
  b.c.translate(0,2);b.line(cuff,pearl,.55,1.25);
  if(b.detail){b.c.translate(0,3);b.line(cuff,ink,.4*b.detail,1,[3,2.4]);}
 }else if(key==='bottom-denim')jeans(b);
 else skirt(b,key);
 b.c.restore();
}
