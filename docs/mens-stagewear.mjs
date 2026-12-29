// Jacket patterns on the original 680 × 1060 camera. Wrist positions follow
// the two separate hand sockets. Cuffs and metal remain visible after dyeing.
import {studio,tint,ink,brass,silver,light} from './mens-pigment.mjs';
import {coatCut} from './mens-coat-cuts.mjs';

const white='#fff2d8',navy='#253353',teal='#69d6cf',red='#ca3d57';
const hem={
 short:'L406 478Q339 493 262 480Z',
 double:'L420 532L350 540L331 502L310 539L246 527Z',
 tapered:'L399 487Q325 520 258 496L269 403Z',
 vest:'L404 507L359 496L326 518L277 487L247 507Z',
 coat:'L456 615L370 596L339 480L304 594L224 627L265 408Z',
 slope:'L413 468L322 537L250 500Z',
 round:'L412 489Q393 556 326 527Q257 542 240 489Z'
};
const drop={
 scholar:'double',dinner:'double',courier:'vest',barista:'vest',
 glide:'slope',lunar:'slope',gate:'coat',ranger:'coat',yacht:'round',
 diver:'tapered',reef:'tapered',flamenco:'vest',regatta:'vest',pilot:'tapered'
};
const creamSleeves=new Set(['league','sailor','parade','glide']);
const formal=new Set(['scholar','courier','barista','dinner','flamenco']);
const brasswork=new Set(['gate','major','band','ranger']);
const highSeas=new Set(['yacht','regatta','diver','reef']);
const wing=new Set(['regatta','glide','major','gate','ranger']);

function cloth(ctx,hue){
 const tools=studio(ctx);
 const seam=tint(hue,-.72);
 const ribbon=(path,color=white,width=4)=>{
  tools.line(path,ink,width+1.8);tools.line(path,color,width);
  tools.line(path,light,.9,.72);
 };
 const panel=(path,x,y,w,h,color=hue,gloss=.3)=>{
  tools.fill(path,tools.silk(x,y,x+w,y+h,color,gloss),tint(color,-.68),1.8);
 };
 return {...tools,ribbon,panel,hue,seam};
}

function lining(ctx,style,hue){
 const {panel,fill,ribbon,star,line}=cloth(ctx,hue);
 const edge=style==='gate'||style==='major'?brass:white;
 if(style==='regatta'||style==='glide'){
  const regatta=style==='regatta';
  const left=regatta?'M311 253Q203 275 129 511Q203 506 279 542L323 365Z':
    'M270 280L150 319L210 384L273 553L311 338Z';
  const right=regatta?'M363 249Q462 260 531 505Q453 469 380 539L338 345Z':
    'M379 276L507 299L434 389L383 551L336 309Z';
  panel(left,143,420,156,44,white);
  panel(right,407,332,97,83,white);
  if(regatta){
   fill('M140 487L264 326L216 476Z M438 324L519 487L452 464Z',hue,tint(hue,-.61));
   ribbon('M138 494Q211 492 277 524M392 519Q451 469 523 495',red,6);
  }else{
   fill('M152 320L248 338L267 513L210 384Z M504 301L418 467L434 386Z',hue);
   line('M150 319L251 339M507 299L408 338',ink,3);
  }
  return;
 }
 const robe=style==='gate',pleat=style==='major';
 const back=robe?'M242 284Q220 501 147 777Q278 714 352 784Q424 727 514 749Q441 537 403 265Z':
  pleat?'M261 463Q221 543 209 676L275 632L323 486L399 658L465 697Q454 532 398 452Z':
  'M253 288Q196 517 144 633L222 602L239 694L355 611L481 661L474 601L515 587L398 284Z';
 panel(back,161,624,324,34,hue,.07);
 ctx.save();ctx.clip(new Path2D(back));
 fill('M271 353L164 767L275 575L256 763L323 570L370 788L391 587L506 752L399 425Z','#18153466');
 line(back,edge,14);line(back,ink,5);
 if(robe)for(const [x,y] of [[179,730],[202,679],[475,708],[450,662]])star(x,y,14,brass);
 ctx.restore();
}


// Use different shoulder volume, elbow crease and sleeve bands with the
// common inward-facing palms. The short band coat has flared gauntlets.
function sleeves(ctx,b,style){
 const {panel,line,fill,ribbon,stud,hue}=b;
 const puff=['glide','pilot','league','parade','yacht','regatta','timber'].includes(style);
 const coat=brasswork.has(style);
 const color=creamSleeves.has(style)?white:hue;
 const left=puff?'M270 285Q234 241 215 312L193 355L195 377Q157 441 182 465L222 467Q247 447 242 392L273 349Z':
  'M270 294Q244 252 226 300L202 365L201 384L177 460L219 475L243 390L247 377L272 328Z';
 const right=puff?'M397 265Q420 250 438 307L453 353L449 367Q484 431 460 464L429 472Q403 429 411 381L388 333Z':
  'M388 279Q420 258 429 302L449 365L446 378L467 462L430 475L405 393L387 342Z';
 panel(left,210,346,47,14,color);panel(right,397,373,52,-18,color);
 fill('M206 360L219 379L239 370L220 388L202 380L212 374Z M408 369L441 380L424 392L415 388L432 383Z M231 329L241 296L262 312L242 355Z M410 306L428 349L414 344Z','#20183639');
 line('M242 286Q223 312 215 352M210 389Q193 422 191 433M417 285Q432 321 436 349M436 393L449 437',light,3,.43);
 const leftCuff=coat?'M190 412Q209 429 239 412L215 490L175 478Z':'M183 448Q199 454 226 453L214 490L177 479Z';
 const rightCuff=coat?'M411 408Q432 425 457 409L470 475L435 489Z':'M423 452Q445 454 462 441L470 474L434 489Z';
 const cuff=coat?navy:style==='diver'||style==='reef'?ink:hue;
 panel(leftCuff,181,459,40,9,cuff);panel(rightCuff,428,463,40,-13,cuff);
 const stripes=coat?brass:creamSleeves.has(style)||style==='scholar'?white:silver;
 ribbon('M179 474L215 484M435 484L468 469',stripes,4);
 if(coat){
  ribbon('M188 417L211 442L235 419M416 413L441 437L457 414',brass,4);
  stud(202,458,5,brass);stud(445,454,5,brass);
 }else if(puff){
  ribbon('M211 323L251 340M409 336L439 319',hue,10);
  line('M207 330L247 348M412 345L442 326',white,4);
 }else{
  line('M195 441L208 399M450 430L440 398',ink,1.7,.55);
  for(let i=0;i<3;i++){stud(215-2*i,461+7*i,2.5);stud(431+2*i,460+7*i,2.5)}
 }
}

function formalFront(ctx,b,style){
 const {panel,line,fill,ribbon,stud,star,hue}=b;
 const evening=style==='flamenco'||style==='dinner';
 const lapel=evening?navy:style==='barista'?'#a06a4b':hue;
 panel('M288 249L304 242L327 263L358 237L379 253L332 423Z',300,296,61,6,'#f8f7ff');
 panel('M289 251L306 241L327 261L307 287Z M327 261L354 238L371 247L353 284Z',299,260,68,20,light);
 if(evening){
  panel('M303 256L326 266L351 248L352 276L326 269L302 282Z',309,269,38,3,red);
  stud(327,267,6,brass);
 }else{
  panel('M315 265L329 259L340 265L331 281L350 369L333 414L314 380L323 282Z',318,305,27,0,style==='scholar'?red:navy);
  line('M321 310L337 299M318 344L341 328',white,4,.95);
 }
 const collar=evening?
  'M298 244Q213 265 332 414Q427 249 364 234Q348 335 332 387Q309 316 298 244Z':
  'M299 241L264 293L285 291L268 311L331 419L393 301L371 285L390 280L363 236L329 389Z';
 panel(collar,266,301,119,19,lapel,.46);
 ribbon('M295 249L330 403L364 242',evening?brass:silver,2.6);
 line('M331 416L338 509',ink,2.4,.75);
 if(style==='scholar'){
  for(let i=0;i<3;i++)for(const x of [303,365])stud(x,390+43*i,6.8,brass);
  panel('M368 298L392 293L390 326L381 341L365 329Z',370,308,19,18,navy);
  line('M369 309L381 321L391 307',brass,3);star(381,304,6,brass);
  ribbon('M259 437L295 430M371 433L404 440',white,5);
 }else if(style==='barista'){
  panel('M272 353Q340 373 397 338L426 578L347 606L245 574Z',255,463,151,7,'#925631');
  ribbon('M280 360L264 273M381 348L395 267','#61371e',10);
  panel('M278 439L385 426L390 513Q335 544 274 526Z',280,476,108,3,hue);
  line('M277 455L386 442M347 444L350 523M249 561L346 592L423 565',white,2,.76,[4,4]);
  stud(280,364,6,brass);stud(382,354,6,brass);
 }else if(style==='courier'){
  ribbon('M394 262L261 463','#7f4339',18);
  panel('M233 427L309 419L327 509L235 522Z',244,455,63,18,'#954737');
  panel('M228 427L312 416L309 451L275 478L234 461Z',245,455,63,18,'#bd6f44');
  stud(276,469,7,brass);line('M253 488L301 481',light,3);
 }else{
  stud(333,418,6,brass);stud(335,462,6,brass);
  ribbon('M286 423L248 462M369 420L414 449',navy,10);
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3;
   b.oval(374+Math.cos(a)*10,314+Math.sin(a)*10,9,9,i%2?red:'#f56982',ink,1.2);
  }
  stud(374,314,7,brass);
  if(style==='flamenco'){
   panel('M255 392L399 376L394 439L249 458Z',258,408,146,10,red);
   ribbon('M253 426L396 409',brass,3);
   for(let j=0;j<6;j++)stud(267+j*22,410-j*2.6,4,brass);
  }
 }
}

function nautical(b,style){
 const {panel,line,ribbon,fill,hue,stud}=b;
 const dive=style==='reef'||style==='diver';
 if(dive){
  panel('M256 273L302 245L358 241L411 266L373 330Q359 385 397 445Q365 487 321 487Q277 461 268 417L292 329Z',263,295,135,26,navy);
  panel('M283 268Q271 241 299 219L314 248L349 241L365 214Q392 246 379 268L338 296Z',288,244,82,0,hue);
  panel('M301 233Q327 249 366 225L367 264L330 293L302 263Z',302,258,63,1,ink);
  for(const d of ['M252 271L289 309Q316 407 274 452','M405 266L367 317Q362 400 401 431']){
   ribbon(d,style==='reef'?'#fd755d':teal,12);
  }
  ribbon('M330 256L332 369',silver,5);
  panel('M324 286L338 284L337 311L323 315Z',322,300,18,2,silver);
  if(style==='reef'){
   fill('M245 263L302 320L235 302L210 329L216 286Z M397 258L440 268L456 324L424 296L372 321Z',teal,navy,3);
   for(let i=0;i<4;i++)line('M276 '+(412+17*i)+'l55 22 56 -31',teal,4);
  }else{
   line('M301 406Q336 443 364 400M304 432Q334 463 365 428',white,3,.9);
   b.oval(369,329,17,17,silver,ink,3);
   b.oval(369,329,13,13,hue,navy);
   line('M360 330Q367 340 379 324',light,3);
  }
  return;
 }
 // A high, overlapping collar, sail-shaped storm flap and a separate
 // pocket panel give the anorak depth with or without a dye.
 panel('M286 237L294 221Q332 241 370 216L380 276L337 325L298 289Z',289,250,90,5,hue,.45);
 ribbon('M295 233Q338 249 371 228',white,4);
 panel('M222 279L291 232L339 319L375 222L447 263L463 337L415 313L340 371L257 325L202 364Z',202,275,255,16,white);
 panel('M280 239L336 280L377 224L394 258L335 338Z',286,262,105,25,hue);
 ribbon('M309 253L339 279L374 232',ink,7);
 ribbon('M337 281L339 383',red,5);stud(339,311,7);
 panel('M270 387L389 375L400 468L251 479Z',258,449,135,-16,hue);
 ribbon('M263 404L391 390',navy,12);
 line('M279 426L263 460M371 413L390 454',white,5);
 if(style==='regatta'){
  panel('M313 255L200 440L302 404Z',230,316,81,5,navy);
  fill('M303 298L241 412L296 393Z',white);
  fill('M234 414L286 342L279 382Z',red);
  ribbon('M376 241L458 340M362 277L427 342',red,7);
 }else{
  fill('M376 269L391 302L375 304Z M371 285L356 309L372 305Z',red,ink,1.3);
  line('M355 312L392 308',navy,4);
 }
}

function ceremony(b,style){
 const {panel,line,ribbon,fill,hue,star,stud}=b;
 const band=style==='band'||style==='major',gold=style==='ranger'?white:brass;
 if(style==='ranger'){
  panel('M224 306Q218 226 294 209L319 269L358 219Q434 196 449 305L484 381L424 350L407 394L326 361L245 411L229 362L159 410Z',187,277,273,30,hue);
  panel('M264 236L330 281L402 219Q385 273 335 337Q279 312 264 236Z',265,279,128,8,'#41442d');
  ribbon('M175 393L235 345L248 395L324 346L393 371',gold,4);
  for(let i=0;i<3;i++)fill('M329 '+(274+i*17)+'l-21 31 22 -9 26 3Z',white,ink,1.5);
  ribbon('M267 416L399 430','#57391f',27);stud(337,421,13,brass);
  line('M239 580L301 518L329 465L398 519L431 587',gold,6);
  return;
 }
 const bib=band?'M284 259L380 246L366 426L302 440Z':'M269 246L397 241L365 380L326 442L295 384Z';
 panel(bib,282,311,81,10,navy,.12);ribbon(bib,gold,4);
 panel('M298 224Q329 245 365 217L368 251L333 273L299 253Z',301,233,70,-4,hue);
 ribbon('M300 233Q340 253 363 225',gold,5);
 for(let i=0;i<4;i++){
  const y=286+i*38,x=283+i*4;
  const cord='M'+x+' '+y+'q43 23 '+(96-i*7)+' -9';
  ribbon(cord,gold,6.5);stud(x,y,7,gold);stud(x+96-i*7,y-9,7,gold);
 }
 for(const [x,y] of [[248,270],[406,260]]){
  for(let i=0;i<6;i++)ribbon('M'+(x-23+i*8)+' '+y+'l-3 '+(31+4*(i%2)),gold,6);
  b.oval(x,y,34,12,b.silk(x-30,y, x+25,y+8,gold),ink,2);star(x,y,10);
 }
 ribbon('M263 446L401 435',ink,23);ribbon('M264 446L402 436',gold,5);stud(334,441,12,gold);
 if(style==='major'){
  ribbon('M398 270L268 454',red,26);ribbon('M393 278L274 449',brass,4);
  star(378,287,19,white);
 }else if(!band){
  panel('M268 462L327 474L244 611L202 619Z M351 467L401 453L467 589L374 581Z',218,527,241,31,hue);
  ribbon('M206 612L243 599L317 479M361 477L382 570L456 580',gold,5);
 }
}

function casual(b,style){
 const {panel,line,fill,stud,star,ribbon,hue}=b;
 const hood=style==='glide'||style==='parade';
 const trim=style==='pilot'?'#ef9b43':style==='lunar'?silver:white;
 if(hood){
  panel('M261 304Q206 232 304 215Q310 259 330 264L366 214Q451 214 408 295L329 362Z',252,268,141,12,hue);
  panel('M291 211Q297 266 382 275L328 345Q252 270 291 211Z',269,276,90,20,white);
  panel('M367 207Q368 250 297 292L340 350Q423 253 367 207Z',303,274,92,2,hue);
  line('M314 323L299 385M351 337L357 397',ink,8);
  ribbon('M314 323L299 385M351 337L357 397',trim,4);stud(297,384,6);stud(357,396,6);
 }else{
  panel('M298 239Q331 277 363 229L387 257L335 312L277 259Z',277,255,105,6,navy);
  ribbon('M291 242Q334 318 374 232',trim,8);
  ribbon('M334 288L333 481',navy,8);
  line('M335 289L334 482',silver,3);
 }
 if(style==='league'){
  panel('M355 316L388 297L402 318L382 366L354 362Z',351,323,46,9,white);
  fill('M368 318L381 313L392 348L382 351L378 342L367 345L364 353L356 350Z',hue,ink,1);
  for(let i=0;i<5;i++)stud(334,313+36*i,5);
  ribbon('M282 389L258 443M376 382L407 420',white,9);
 }else if(style==='pilot'){
  panel('M272 263L297 228L333 277L363 228L402 250L357 318L333 290L299 324Z',267,276,133,22,white);
  for(const x of [261,350]){
   panel('M'+x+' 363l55 -7 4 72 -53 7Z',x,380,59,8,hue);
   line('M'+x+' 382l55 -8',ink,4);
   stud(x+27,374,5);
  }
  ribbon('M273 281L392 441',navy,13);ribbon('M355 376L377 410',trim,11);
 }else if(style==='lunar'){
  panel('M285 233L419 318L416 467L329 518L309 448L379 335L245 287Z',275,301,131,32,hue,.43);
  ribbon('M250 287L379 332L306 453',silver,8);
  fill('M294 323A24 24 0 1 0 316 356A24 24 0 0 1 294 323Z',white);
  star(306,333,10);star(362,407,12);
 }else if(style==='sailor'){
  panel('M218 298L294 230L335 345L366 229L445 286L397 308L338 391L250 322Z',237,304,170,12,white);
  ribbon('M225 296L260 313L336 374L404 294L440 284',navy,7);
  panel('M337 348L353 362L327 394L286 473L321 375L344 442L362 400Z',288,390,67,9,red);
  stud(338,363,9,brass);
 }else if(style==='timber'){
  panel('M281 250L343 305L368 227L393 257L377 319L339 290L294 322Z',287,285,84,9,navy);
  for(let j=0;j<3;j++)ribbon('M277 '+(350+41*j)+'l106 -13','#633319',11);
  panel('M355 339L395 332L400 386L381 405L356 392Z',363,380,36,9,navy);
  stud(377,350,5,brass);
 }else if(style==='glide'){
  panel('M242 346L314 410L416 329L404 400L323 480L250 406Z',264,416,130,17,navy);
  ribbon('M250 372L318 440L410 363',teal,9);
 }else{
  panel('M285 370L305 414L356 416L384 366L416 462L242 473Z',260,388,133,12,white);
  b.oval(332,439,26,23,'#ffc951',ink,2);b.oval(349,414,14,6,'#339766',ink);
 }
 if(!['glide','lunar'].includes(style))ribbon('M264 465Q327 476 402 463',trim,10);
}

function jacket(ctx,style,hue){
 const b=cloth(ctx,hue),edge=drop[style]||'short';
 sleeves(ctx,b,style);
 const path='M295 240L309 233Q328 257 350 232L361 230L410 267Q399 319 405 373L397 403'+hem[edge]+'L260 374Q267 328 243 276Z';
 b.panel(path,246,343,165,14,hue,.26);
 ctx.save();ctx.clip(new Path2D(path));
 b.fill('M251 301L281 365L268 383L277 407L292 432L268 421L241 491Z M409 299L381 340L393 351L375 407L412 378Z M243 456L294 461L265 439L327 457L296 466L340 481L246 501Z','#2622444d');
 b.fill('M298 267L323 417L303 387L281 356Z M355 377L394 299L370 322L393 288Z M248 452L271 444L321 478L285 469Z','#ffffff28');
 if(style==='timber'){
  for(let i=0;i<6;i++)b.line('M'+(250+31*i)+' 248l10 233 M226 '+(287+32*i)+'l216 -20',navy,11,.51);
 }
 // A narrow reflected edge separates the side seam from the sleeve.
 b.line('M252 315Q282 382 257 444M400 326Q381 343 397 405',b.seam,3,.58);
 b.line('M257 315Q287 382 262 444M396 326Q377 343 393 405',light,1.5,.46);
 b.line(path,b.seam,4);
 ctx.restore();
 if(formal.has(style))formalFront(ctx,b,style);
 else if(highSeas.has(style))nautical(b,style);
 else if(brasswork.has(style))ceremony(b,style);
 else casual(b,style);
}

export function stageJacket(item){
 const style=coatCut(item)?.cut;
 if(!style)return;
 const back=wing.has(style),low=style==='gate'?801:back?727:style==='barista'?627:562;
 return {bounds:[back?114:149,185,back?434:348,low-185],
  draw:(ctx,dye)=>jacket(ctx,style,dye||item.color),
  back:back?(ctx,dye)=>lining(ctx,style,dye||item.color):null};
}
