// Seam positions are measured in the 680 x 1060 wardrobe camera. All marks
// are painted on the garment before the hands, accessories and theme cuts.
const ink='#271530',pearl='#fffae8',brass='#edb569';

function snap({c},x,y,r,face=brass){
 c.save();c.translate(x,y);
 for(const [dy,size,color,opacity] of [[1.1,r+.8,ink,.63],[0,r,face,1],[0,r*.69,'#74442f',.62],[-.2,r*.43,face,1]]){
  c.globalAlpha=opacity;c.fillStyle=color;c.beginPath();c.arc(0,dy,size,0,Math.PI*2);c.fill();
 }
 c.globalAlpha=.97;c.fillStyle=pearl;c.beginPath();c.arc(-.29*r,-.42*r,.24*r,0,Math.PI*2);c.fill();
 c.restore();
}
function rib({c,line,detail},edge,step=3){
 line(edge,ink,.37,1.45);
 c.save();c.translate(0,1.55);
 line(edge,pearl,.27,1.2);
 if(detail){
  c.translate(0,1.9);
  line(edge,ink,.28*detail,3.1,[.8,step]);
 }
 c.restore();
}

function hoodie(b,bib){
 const {line,fill,detail}=b;
 // The hood turns towards the far shoulder. Both drawcords start at the
 // actual eyelets and end at the ferrules rather than at equal heights.
 line('M280 262Q293 271 286 310Q277 338 275 359M380 261Q399 275 406 302',ink,.28,1.5);
 line('M281 266Q290 277 284 303M384 263Q397 279 403 297',pearl,.33,1.3);
 rib(b,'M183 476Q193 489 211 495M434 498Q454 495 465 482');
 fill('M229 389Q242 400 263 385Q249 402 232 397L246 401ZM421 387Q434 405 446 412L438 410Q428 408 421 387',ink,.22);
 if(bib)return;
 fill('M290 256Q291 242 300 239L300 248Q317 244 333 250Q348 254 365 243Q350 261 335 259Q313 250 290 256',ink,.145);
 line('M286 259Q276 232 295 234L313 233M347 234Q374 232 353 248',pearl,.43,2.2);
 line('M303 248Q320 246 331 251T357 247L365 242',ink,.23,1.6);
 line('M304 251Q316 249 331 254T361 247',pearl,.24,1.35);
 if(detail)line('M288 259Q282 239 296 238M313 256Q328 264 350 260',ink,.43*detail,1,[2.5,3]);
 for(const [x,y,cord,tip] of [
  [333,273,'M333 273C344 298 363 310 361 352','M361 347L361 353'],
  [355,272,'M355 272C366 299 381 308 386 344','M385 340L386 345']
 ]){
  snap(b,x,y,3.5);
  b.c.save();b.c.translate(1.5,2.25);
  line(cord,ink,.27,3.35);b.c.restore();
  line(cord,'#b59877',1,3.25);line(cord,pearl,.98,2.3);
  line(tip,ink,.79,3.9);line(tip,brass,1,2.95);line(tip,pearl,.7,1);
 }
 const pocket='M345 386Q358 388 386 386L407 459Q371 463 334 457Q339 448 345 386';
 fill(pocket,ink,.057);
 line('M345 386Q341 393 340 426Q339 446 333 457M388 385L406 458Q373 463 333 457',ink,.43,2.35);
 line('M347 387Q343 395 342 426Q341 446 336 455M386 386L403 456M336 455Q356 459 400 456',pearl,.44,1.5);
 if(detail)line(pocket,pearl,.5*detail,.9,[2.5,3.1]);
 line('M345 386Q355 389 388 385',ink,.29,1.5);
 // Keep the upper face of the ribbing just below the curved seam.
 line('M284 455Q357 474 426 478',ink,.25,1.5);
 if(detail)line('M283 464Q339 482 426 487',ink,.22*detail,12,[.9,3.5]);
 fill('M307 432L319 420L312 431L322 429ZM397 425L417 439L403 436L419 448L399 440Z',ink,.16);
 fill('M379 296Q381 301 385 301Q382 303 382 309Q379 304 375 304Q379 301 379 296',pearl,.95);
}

function pullover(b,key,bib){
 const {fill,line,detail}=b;
 if(key==='top-stripe'){
  rib(b,'M300 256Q320 280 357 255',2.6);
  line('M242 329Q260 342 286 346',pearl,.55,1.55);
  line('M281 269Q312 293 286 344',ink,.23,1.3);
  if(!bib)line('M292 468Q355 487 424 481',ink,.4,1.1,[3,2]);
  return;
 }
 // The sleeves turn in opposite directions at the two wrists.
 const cuffs='M186 478Q205 481 218 492M436 486Q447 482 465 480';
 if(key!=='top-coast'&&key!=='top-starlit')rib(b,cuffs);
 else line(cuffs,pearl,.41,1.35);
 line('M255 389Q233 404 223 398M451 413Q433 411 420 401',ink,.26,1.45);
 if(bib)return;
 if(key!=='top-coral'){
  line('M289 458Q344 471 424 474',ink,.28,1.6);
  if(detail)line('M292 462Q355 478 423 478',pearl,.41*detail,1,[2.2,2.6]);
 }
 if(key==='top-coral'){
  rib(b,'M301 258Q329 281 356 260',2.4);
  line('M299 266Q325 291 360 267',ink,.25,1.4);
  line('M281 274Q313 289 297 341',ink,.31,1.7);
  line('M283 278Q309 294 294 344',pearl,.31,1.5);
 }else if(key==='top-blossom'){
  // The facing turns off-centre as the cardigan wraps the bust.
  line('M312 261C331 298 370 307 384 357Q379 388 382 423L383 489M354 257Q399 304 393 353',ink,.42,1.6);
  line('M314 261C337 299 373 309 386 357M356 256Q401 299 395 349M385 362Q381 396 385 426L386 487',pearl,.48,1.25);
  line('M348 289Q352 284 360 290Q369 278 376 292L361 291L379 306M358 291Q355 298 351 296',ink,.47,1.45);
  snap(b,359,290,3.1,'#ffe3ad');
  for(const [x,y] of [[383,362],[381,389],[381,414],[384,438],[384,464],[382,480]])snap(b,x,y,3.9,'#ffe0ab');
  line('M314 436L356 438M401 446L426 443',ink,.41,1.8);
  snap(b,335,437,3.4);snap(b,415,443,3.1);
 }else if(key==='top-coast'){
  line('M280 271L310 265Q337 293 369 298Q389 292 396 280',ink,.51,1.5);
  line('M282 268L310 262Q339 290 370 295Q383 290 394 279',pearl,.56,1.5);
  line('M367 310Q367 329 380 348M375 311Q400 332 401 350',pearl,.49,1.55);
  snap(b,371,301,6.3);
  line('M273 309L269 325M264 313L279 316M261 318Q266 334 280 322',brass,.92,1.5);
 }else if(key==='top-starlit'){
  line('M302 256Q331 278 356 276L365 286',brass,.78,1.25);
  snap(b,361,291,7.7,'#dda951');
  fill('M360 284L366 291L362 297L356 291Z','#5b368b',1);
  fill('M360 285L361 292L357 291Z','#e1d6ff',.95);
  line('M297 471Q367 489 423 484',brass,.82,1.3);
  for(const [x,y] of [[281,297],[272,330],[253,373],[242,403],[231,431],[222,455],[377,321]]){
   line('M'+(x-3)+' '+y+'h6m-3 -4v8',pearl,.85,1.1);
  }
 }else if(key==='top-forest'){
  line('M343 252Q338 283 379 316C410 347 376 392 383 480',ink,.68,3.8);
  line('M343 252Q338 283 379 316C410 347 376 392 383 480',brass,.84,1.4,[1.3,1.7]);
  line('M318 401L332 401L332 412L317 412Z',brass,.95,1.8);
  line('M313 423L361 425L357 460L311 457ZM313 432L333 437L360 433M401 429L421 431L423 461L405 463Z',ink,.48,1.4);
  if(detail)line('M315 441L314 454L354 457L356 442M406 448L409 458L422 457',pearl,.62*detail,1,[2,2.6]);
  snap(b,334,431,3);snap(b,416,437,2.85);
 }else if(key==='top-cafe'){
  rib(b,'M299 251Q322 272 357 264',2.2);
  line('M310 280Q317 280 325 289Q317 287 309 297M335 290Q342 287 345 294Q343 282 337 280',ink,.48,1.4);
  snap(b,331,287,5.6);
  snap(b,325,454,3.9);snap(b,323,471,3.9);
  line('M313 450L311 472Q308 480 319 481L331 480',pearl,.64,1,[2,2]);
 }
}

export function finishWomensTop(b,key,bib){
 b.c.save();b.c.translate(-145,-230);
 if(bib){
  b.c.beginPath();b.c.rect(158,220,119,295);b.c.rect(435,220,42,295);b.c.clip();
 }
 if(key==='top-mint')hoodie(b,bib);
 else pullover(b,key,bib);
 b.c.restore();
}

// Separate bib and leg plates are also used on the single-item card.
function overalls(b,part){
 const {line,fill,detail}=b;
 if(part!=='legs'){
  line('M290 295L313 289L316 304L299 310ZM385 289L401 289L407 299L391 300Z',ink,.51,2);
  line('M293 295L312 290L315 303L300 308M387 289L400 290L405 298L392 299',brass,.9,1.6);
  snap(b,306,318,5.7);snap(b,400,307,4.8);
  const pocket='M335 333Q366 328 391 324L395 373L373 390L341 380Z';
  fill(pocket,ink,.046);line(pocket,ink,.42,1.5);
  line('M337 340L391 331M345 378L372 387L391 371',pearl,.85,1.6);
  if(detail)line('M339 336L344 377L372 386L391 371L388 328M339 343L388 334',ink,.5*detail,.95,[2.2,2.8]);
  line('M335 333L343 332M385 325L391 324',ink,.66,2.2);
  line('M309 415Q352 424 399 419M300 431Q352 448 402 440',ink,.34,1.6);
  line('M339 419L333 442L343 444L349 420M399 421L402 441',ink,.42,1.55);
  line('M341 420L336 440M345 438L348 423',pearl,.77,1.8);
  for(const [x,y,r] of [[306,424,5.8],[299,445,5],[292,461,4.2]])snap(b,x,y,r);
 }
 if(part==='bib')return;
 line('M372 445Q375 491 361 516M323 440Q308 461 285 471',ink,.32,1.55);
 if(detail)line('M369 446Q371 491 358 514M326 443Q309 465 286 475',ink,.49*detail,1.1,[3,2.8]);
 fill('M283 486Q302 475 347 509L321 498L335 505Q302 486 283 486M411 495L374 516L386 504Z',ink,.105);
}

function skirt(b,key){
 const {line,fill,detail}=b;
 if(key==='bottom-starlit'){
  for(const [x,y] of [[346,490],[344,513],[342,537],[395,494],[396,516],[397,538]])snap(b,x,y,5.2);
  line('M335 482Q328 542 319 602M403 496Q409 545 408 599',brass,.82,1.3);
  line('M287 512L304 516L296 546L281 543ZM288 516L299 518L294 542L283 541Z',brass,.68,1.2);
  for(const [x,y] of [[314,588],[367,596],[384,587],[423,581]])line('M'+(x-3)+' '+y+'h6m-3 -4v8',pearl,.85,1.1);
 }else if(key==='bottom-check'){
  // Match the deep returns of the pleats. A straight line would cut
  // across the plaid when the cloth opens towards the waved hem.
  const folds='M306 486Q296 546 277 596M326 488Q321 540 307 599M352 489L347 599M380 490L389 597M410 492L431 594';
  line(folds,ink,.32,2);
  b.c.save();b.c.translate(2.3,0);line(folds,pearl,.31,1.7);b.c.restore();
  if(detail)line('M247 585Q264 575 279 589T305 592Q319 586 334 594T364 593Q371 590 384 594T410 593Q419 587 433 591T450 586',pearl,.76*detail,1.2,[2,2.5]);
 }else if(key==='bottom-coast'){
  snap(b,348,493,4.4);snap(b,386,495,4.6);
  line('M285 519Q289 524 294 521M293 511L291 524M286 514L296 516M302 485Q297 497 283 503',brass,.87,1.9);
  line('M331 490L315 579M350 502L355 580M401 496L418 579',ink,.44,1.7);
  if(detail)line('M332 494L318 575M403 501L420 574',pearl,.57*detail,1.1,[2.3,3]);
 }else if(key==='bottom-forest'){
  line('M282 512L321 516L309 539L287 535L272 541M400 519L423 519M400 521L404 541L418 544L430 542',ink,.54,1.8);
  line('M279 511L317 516M401 519L425 520',pearl,.42,1.6);
  if(detail)line('M274 543L267 569L303 580L314 543M402 546L405 578L434 580',pearl,.53*detail,1.2,[2.6,2.5]);
  snap(b,291,530,3.15);snap(b,420,538,2.85);
  line('M284 542L293 545L291 554L282 551ZM420 550L428 547L428 556L420 558Z',brass,.85,1.55);
 }else if(key==='bottom-blossom'){
  line('M369 491L359 513L381 524L393 498M412 495L416 516',ink,.36,1.6);
  line('M400 506L401 532',brass,.93,1.65);
  for(const y of [508,520,531])snap(b,401,y,2.6,'#ffe2ae');
  if(detail)line('M248 598Q260 586 273 594T300 594T327 595T354 596T381 596T408 594T434 591T452 587',pearl,.83*detail,1.55,[1,2.9]);
 }else if(key==='bottom-cafe'){
  line('M377 491Q360 527 401 550M389 493Q375 528 404 545M407 493Q419 513 406 524',ink,.39,1.5);
  line('M380 495Q363 524 396 545M404 519Q409 514 403 497',pearl,.74,1.55);
  line('M405 534Q407 527 413 528M415 522Q416 517 420 517',pearl,.78,2.1);
 }else if(key==='bottom-nocturne'){
  line('M275 511Q274 538 255 583M417 519L432 584',pearl,.18,1.5);
  fill('M295 497L312 499Q289 526 265 615Q289 510 295 497M381 504L393 500Q399 545 398 568Z',ink,.2);
 }
}

export function finishWomensBottom(b,key,part){
 b.c.save();b.c.translate(-145,-230);
 if(key==='bottom-overall')overalls(b,part);
 else if(key==='bottom-lilac'){
  b.line('M301 485Q297 516 274 534M330 492L323 543M354 487Q359 529 353 548M402 491Q398 529 402 544',ink,.36,1.5);
  b.line('M304 488Q301 517 278 535M332 496L325 537M403 496L405 544',pearl,.48,1.55);
  const cuff='M269 585Q305 595 347 588M350 583Q389 594 424 582';
  b.line(cuff,ink,.47,1.9);
  b.c.translate(0,2);b.line(cuff,pearl,.55,1.25);
  if(b.detail){b.c.translate(0,3);b.line(cuff,ink,.4*b.detail,1,[3,2.4]);}
 }else if(key==='bottom-denim'){
  b.fill('M294 507Q311 513 331 517L306 515L319 520ZM359 530Q373 521 404 517L381 524Z',ink,.19);
  b.line('M313 500Q326 505 336 501L334 510L314 510Z',ink,.37,1.25);
  if(b.detail)b.line('M315 505L333 505',brass,.78*b.detail,1,[2.5,2]);
 }else skirt(b,key);
 b.c.restore();
}
