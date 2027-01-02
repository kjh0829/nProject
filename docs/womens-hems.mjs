// Studio camera, 680 × 1060. All hemlines are cut around the photographed
// legs. Only the trains go behind them. The knees, skin tones and shoe rims
// therefore follow the chosen model even when an item is worn off-set.
const pearl='#fffaf3',honey='#ffd982',bronze='#9b5d32',rose='#ff9eaa';
const frost='#ddebff',lilac='#c9bffd',mint='#9ef2d8';

function piping(b,path,width=3,metal=honey){
  b.l(path,-.68,width+2.2,.87);
  b.l(path,metal,width);
  b.l(path,pearl,.94,.87);
}
function twinkle(c,b,x,y,r){
  c.save();c.translate(x,y);c.scale(r/20,r/20);
  b.p('M0 -22L4 -7L15 -15L7 -3L24 0L7 4L15 14L4 7L0 23L-4 7L-15 14L-8 3L-24 0L-7 -4L-15 -15L-4 -7Z',
    b.g(-14,-12,11,18,bronze,honey,pearl,'#ffbb64',bronze),-.68,1.25);
  b.p('M0 -21V0L-4 -6ZM23 0H0L6 -4ZM0 22V0L4 7ZM-23 0H0L-6 4Z',bronze,null,0,.8);
  b.star(0,0,8);b.bead(0,0,3.1,pearl);c.restore();
}
function stars(b,x,y,w,h,n){
  for(let i=0;i<n;i++){
    const u=x+(i*73+15)%w,v=y+(i*i*5+23*i+11)%h;
    b.star(u,v,i%11===0?6.4:i%5===1?3.6:1.65,i%4?pearl:honey);
  }
}
function drape(b,path,origin,ends){
  // Radial folds fan out from the waistband. Each has a dark return, a
  // broad satin highlight and a narrow crease under the turned cloth.
  b.inside(path,()=>{
    for(const [i,[x,y,w]] of ends.entries()){
      const X=origin+(x-origin)*.38,a=i%2===0?.38:.23;
      b.p('M'+X+' 449L'+(x-w)+' '+y+'Q'+x+' '+(y-32)+' '+(x+w)+' '+y+'Z',
        b.g(x-w,y,x+w,y+(x-origin)*.035,-.57,-.19,.13,.31,.05,-.41),null,0,.54);
      b.shade('M'+X+' 452L'+(x-w)+' '+y+'L'+(x-w*.4)+' '+y+'Z',a);
      b.glint('M'+X+' 455L'+(x+1)+' '+y+'L'+(x+w*.34)+' '+y+'Z',a*.69);
    }
  });
}
function rosebud(c,b,x,y,r){
  const {p,g,shade,glint,l}=b;
  c.save();c.translate(x,y);c.scale(r/40,r/40);
  for(let i=0;i<6;i++){
    c.rotate(Math.PI/3);
    p('M-8 6C-37 -1 -37 -39 -13 -37Q14 -50 26 -23Q30 -7 4 7Z',
      g(-9,-41,5,-6,.46,.05,-.32,-.63),-.71,1.6);
    glint('M-24 -21Q-19 -40 15 -34Q-9 -33 -24 -21Z',.46);
  }
  for(let i=0;i<4;i++){
    c.rotate(1.57);
    p('M-20 10Q-34 -1 -18 -23Q3 -34 16 -14Q-2 -17 -1 3Z',g(-11,-24,-4,4,.4,-.21,-.67),-.71,1.55);
  }
  p('M-13 -7Q-2 -24 12 -10Q21 1 4 15Q-13 10 -13 -7Z',g(0,-12,6,12,.07,-.58,-.28));
  shade('M-5 -3C-11 -14 13 -9 7 -4Q4 2 -1 8Z',.75);
  l('M-9 -1Q-13 -13 6 -9Q16 -4 4 2Q-1 3 2 -2',.61,2.1);
  c.restore();
}
function satinBow(c,b,x,y,size){
  const {p,l,g,glint,shade}=b;
  c.save();c.translate(x,y);c.rotate(-.14);c.scale(size/49,size/49);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    p('M2 1Q39 -38 47 -19Q55 5 45 25Q40 35 4 7Z',
      g(18,-20,26,22,.12,.43,.02,-.38,.1),-.7,1.75);
    shade('M7 3Q38 -11 45 14Q25 1 7 6ZM33 -12L8 0L16 -8Z',.62);
    glint('M11 0Q31 -17 42 -8Q29 -12 11 0Z',.47);
    l('M17 8Q35 24 46 20',.52,1.7);
    c.restore();
  }
  p('M-10 -6Q0 -16 9 -7L8 9Q0 15 -10 9Z',g(-9,0,9,1,-.45,.39,-.21,.16,-.57));
  c.restore();
}

// The envelope flap passes beneath the pale sash. One free tail clears the
// forward knee, and the second curls back under the bow.
function ribbon(c,b,band){
  const {p,g,l,glint,shade}=b;
  p('M291 437L409 444Q448 499 417 629Q337 658 257 620Q251 522 291 437Z',g(304,546,331,645,-.55,-.73,-.35));
  p('M321 457L410 445Q447 520 410 645Q317 609 272 515Z',g(350,508,423,609,-.56,-.13,.32,-.28,.15));
  p('M291 440L408 446Q437 513 428 547Q366 618 258 646Q247 557 291 440Z',
    g(280,482,363,606,-.43,-.15,.17,-.12,.23,.04,-.28));
  shade('M275 506Q308 547 390 532Q336 564 263 567L312 553L268 555Z M258 630Q358 585 413 529L424 539Q363 599 258 640Z');
  glint('M277 601Q361 561 391 527Q358 569 277 601ZM271 565Q311 545 357 546Q325 549 271 565Z',.27);
  l('M260 640Q361 610 427 543',.46,1.4);
  band(b);
  const sash='M280 486Q357 483 415 461Q440 513 434 566Q371 520 280 498Z';
  p(sash,g(350,471,333,535,'#efc4be',pearl,'#e7c3bb',pearl,'#f1d6ce','#bd8b8b'));
  shade('M291 490Q380 485 408 484L303 494Q402 505 431 533Q371 504 293 498Z',.19);
  l('M292 493Q386 502 430 530','#b77276',1.4);
  p('M276 478C250 524 204 630 225 680Q242 684 229 731L266 689Q246 656 279 512Z',
    g(218,610,269,619,-.47,.12,.32,-.21,-.48));
  p('M273 486Q245 509 222 551Q240 572 257 569L268 625L283 595Q272 558 293 510L305 580Q330 584 343 563Q301 496 273 486Z',
    g(231,545,341,545,-.44,.28,-.29,.04,-.43,.27,-.28));
  shade('M232 555Q254 535 258 567ZM307 576Q321 546 342 565Z',.6);
  glint('M235 624L252 577L238 660ZM295 498L315 562L314 534Z',.36);
  // Anchor the knot on the pale sash, inside the turn of the free hand
  // and below both the short tee and the puffed cuff.
  satinBow(c,b,299,501,40);
}

function petals(c,b,band){
  const {p,g,shade,glint,l}=b;
  const base='M290 437L409 445C411 503 481 595 455 624Q441 650 405 643Q374 664 333 646Q289 659 267 638Q213 635 220 579Q223 525 290 437Z';
  p(base,g(220,584,465,588,-.6,.09,-.46,-.75,-.24,-.61,.15,-.43));
  for(const [x,y,a,w,h] of [
    [261,532,.45,34,94],[392,535,-.46,43,100],[373,524,-.17,43,121],[300,526,.18,46,113],
    [341,503,.06,56,135],[277,475,.64,35,111],[379,478,-.39,39,109],
    [364,468,-.31,39,104],[334,460,.28,41,117]
  ]){
    c.save();c.translate(x,y);c.rotate(a);c.scale(w/42,h/98);
    const d='M0 -8C-35 16 -57 54 -27 80Q-7 87 -3 99Q16 88 30 77Q58 48 7 -7Z';
    p(d,g(-17,7,18,89,-.6,-.29,.03,.22,.39,-.2),-.65,1.4);
    shade('M0 2Q-1 50 -21 77Q-31 55 -13 21L-15 63ZM6 3Q17 41 29 67Q50 43 6 3Z',.3);
    glint('M6 23Q2 72 -10 80Q15 67 6 23Z',.22);
    l('M-28 77Q-9 87 -4 95Q20 78 29 78',.59,1.4);
    c.restore();
  }
  band(b);
  rosebud(c,b,390,491,36);
}

// A soft back flounce is a separate layer. On the dressed model the leg
// plate occludes its inner lining without cutting away the luminous edges.
function flounce(c,b,x,y,scale,side,cool){
  const {p,g,l,glint,shade,inside}=b;
  c.save();c.translate(x,y);c.scale(scale*side,scale);
  const turn='M2 5C-38 29 -37 54 -62 105Q-104 159 -86 193Q-53 215 -71 243Q-119 294 -77 316Q-46 327 -67 380Q-14 334 -19 305C-43 267 25 237 1 185Q-23 171 19 125Q29 64 2 5Z';
  const a=cool?mint:lilac;
  p(turn,g(-53,7,-31,365,-.3,.42,lilac,-.21,a,.67,lilac,.91),-.51,1.45,.89);
  inside(turn,()=>{
    shade('M-88 193Q-80 143 1 161Q-18 193 -35 222Q-52 200 -88 193ZM-99 303Q-69 266 -21 281Q-24 298 -6 321Q-81 292 -99 303Z',.35);
    glint('M-47 40Q-48 124 -91 175Q-28 125 -29 29ZM-53 205Q-61 267 -89 280Q-17 244 -17 161ZM-31 302L-78 375L-31 337Z',.51);
    if(!cool)stars(b,-85,62,78,236,28);
    for(const d of ['M-86 190Q-65 226 0 169','M-105 305Q-68 279 -15 306','M-68 379Q-40 315 -85 312']){
      l(d,honey,2.35);l(d,pearl,.9);
    }
  });
  l(turn,honey,1.5,.8);
  c.restore();
}
function galaxyBack(c,b){
  const {p,g,l,inside}=b;
  const d='M293 441L402 446C434 487 486 664 478 775Q445 805 407 767Q383 746 351 766Q282 740 253 773Q212 797 189 780Q219 584 293 441Z';
  p(d,g(336,507,332,781,-.75,-.46,.35,lilac,.72),-.62,1.5,.82);
  drape(b,d,343,[[207,826,39],[279,798,45],[346,794,46],[394,795,29],[448,815,48]]);
  inside(d,()=>stars(b,211,571,231,218,55));
  l(d,honey,1.8,.85);
  flounce(c,b,278,492,1.09,1,false);
  flounce(c,b,403,491,1.03,-1,false);
}
function galaxy(c,b,band){
  const {p,g,l,shade,glint,inside,bead}=b;
  const lower='M284 450L410 444L448 603Q354 635 241 602Z';
  p(lower,g(262,585,446,590,-.73,-.45,-.71,-.49,-.69));
  const skirt='M290 436L406 445C417 494 446 530 461 610C455 632 437 590 422 606Q412 620 393 604Q375 595 365 609Q351 619 338 608Q318 591 304 607Q284 619 272 604Q251 594 234 620Q215 598 248 533Z';
  p(skirt,g(234,533,452,570,-.47,.34,-.52,.1,-.27,.17,-.45,.2,-.53));
  drape(b,skirt,343,[[228,654,27],[262,632,26],[312,634,24],[357,632,32],[405,634,27],[459,648,32]]);
  inside(skirt,()=>{
    shade('M261 582Q317 531 353 461L332 480L333 464ZM426 612L375 470L396 568L392 499Z');
    stars(b,222,455,249,155,68);
    glint('M298 478L241 597L268 553ZM353 483L342 600L359 567Z',.18);
  });
  band(b);
  const chain='M257 538Q305 575 412 485';
  piping(b,chain,4);
  twinkle(c,b,295,545,13);
  twinkle(c,b,406,484,25);
  l('M406 501L411 546',honey,2);
  for(let i=0;i<4;i++)bead(407+i,511+i*8,2.8,honey);
  twinkle(c,b,411,547,8);
}
// The satin hides both knees. The advancing shin lifts one side of the
// hem, then the lining catches up. Keep the rose and waist in register.
function hemTravel(motion){
  if(motion?.pose==='runway')return Math.max(0,Math.min(1,motion.step??1));
  if(motion?.pose==='victory')return .63*Math.max(0,Math.min(1,motion.joy??1));
  if(motion?.pose==='idle'&&motion.step<1)return .32*motion.step;
  return 0;
}
// The shin lifts the leading fold first. Loose linings keep moving
// through the last part of the step. Static cards have neither signal.
export function foldTravel(frame,lining=false){
  const t=hemTravel(frame);
  if(lining)return Math.max(0,t+Math.min(0,frame?.trail||0)*4);
  return frame?.pose==='runway'?t*(1.6-.6*t):t;
}
// Draw only the loose fabric in front of the legs. The fitted portion
// stays under jackets and the leg split starts at the opaque knee panel.
export function movingHem(c,motion,pivot,paint,joint=700){
  motion.drape.pivot=pivot;
  motion.drape.front=(ctx,frame)=>{
    ctx.save();
    ctx.beginPath();ctx.rect(133,joint-2,404,959-joint);ctx.clip();
    paint(ctx,frame);
    ctx.restore();
  };
  c.beginPath();c.rect(133,420,404,joint-420);c.clip();
}
function roseBack(c,b,motion){
  // The trail eases out after the foot lands. Delay only the lining.
  const t=foldTravel(motion,true);
  const lining=`M${197-6*t} ${857-16*t}
    Q${174+32*t} ${921-49*t} ${271-22*t} ${923-47*t}
    Q${314-10*t} ${954-70*t} ${355+11*t} ${926+3*t}
    Q439 ${947+6*t} ${466-t} ${906+6*t}
    Q495 904 ${487+11*t} ${868+3*t}L408 809L247 805Z`;
  b.p(lining,b.g(209,870,460,886,-.71,-.36,-.65,-.34,-.72,-.45,-.67));
}
function satinSkirt(b,rim,t){
  const {p,g,l,glint,shade,inside}=b;
  // A tall boot's outer tip must stay inside the silhouette as the
  // satin rises. Keep the original contour on a standalone skirt card.
  const ease=rim?.rim<=818?10:0;
  // The seam at y=700 stays still beneath long coat fronts.
  const satin=`M291 437L409 446Q443 497 423 626
    C421 652 420 677 422 700
    C${427+4*t} 765 ${448+9*t} ${817+2*t} ${481+17*t} ${861+15*t}
    Q${500+17*t} ${886+28*t} ${465-t} ${897+14*t}
    C430 ${874+23*t} ${431-4*t} ${919+16*t} ${393-11*t} ${914+7*t}
    C${352-17*t} 908 ${374-23*t} ${937-44*t} ${314-5*t} ${930-44*t}
    C${271+11*t} ${923-43*t} ${297-7*t} ${906-53*t} ${250+6*t} ${914-57*t}
    C${218-10*t} ${916-55*t} ${219+3*t} ${884-64*t} ${190-6*t} ${900-52*t}
    Q${161+2*t} ${863-30*t} ${194-ease} ${814-18*t}
    C${205+12*t-ease} ${797-32*t} ${234+7*t-.57*ease} ${753-17*t} ${249-.25*ease} 700
    C${257-.14*ease} 673 261 644 258 615Q247 518 291 437Z`;
  p(satin,g(258,532,420,554,-.32,.03,.34,-.21,-.43,.05,.38,-.51));
  inside(satin,()=>{
    p('M177 864Q268 829 380 569L507 879L424 965L163 956Z',g(193,855,488,893,-.46,.24,-.29,-.61,.21,.47,.01,-.57,.13,.45,-.26),null);
    shade('M214 930Q260 851 314 705L259 879L287 932ZM315 938Q356 803 361 641L374 779L357 924ZM402 764L423 892L456 853Z',.55);
    glint('M181 877Q253 840 319 683Q289 786 212 901ZM300 922Q315 842 350 725L335 897ZM378 751Q401 826 437 870L418 885Z',.31);
    for(const [x,y,k] of [[244,711,.51],[237,636,.46],[238,586,.3],[240,535,.28],[253,490,.22]]){
      const f='M403 470Q327 '+(y+26)+' '+x+' '+y+'Q334 '+(y+1)+' 403 470Z';
      shade(f,k);l('M403 473Q337 '+(y+3)+' '+x+' '+(y-9),.53,1.2,.83);
    }
  });
  l(satin,-.66,1.8);
}

function mermaid(c,b,band,motion,rim){
  const {p,g,l,shade}=b;
  satinSkirt(b,rim,hemTravel(motion));
  band?.(b);
  const cascade='M398 475C438 522 415 545 441 577Q458 614 418 624Q388 639 418 690Q435 715 402 744Q373 760 400 807C355 779 358 747 381 703Q398 682 373 648Q331 588 373 544Z';
  p(cascade,g(359,582,444,579,-.53,.35,-.09,-.46,.18,.48,-.14),-.72,2);
  shade('M377 541Q375 599 435 585Q360 629 377 541ZM378 656Q391 678 417 685L391 699ZM380 725L404 749Q367 741 399 794Q364 764 380 725Z',.57);
  l('M375 550C350 590 391 603 434 589M376 650Q366 660 414 689M381 710Q377 745 412 731',.75,1.8);
  if(band)rosebud(c,b,393,481,34);
}

// The trousers use the same turned thigh as the studio. The gap opens near
// the inner knee; none of the shorts paint their own leg or sock.
function shorts(b,shape,left,right){
  const {p,g,l,inside,shade,glint}=b;
  p(shape,g(left,531,right,562,-.54,-.15,.27,.06,-.27,-.58,-.06,.26,.01,-.38));
  inside(shape,()=>{
    shade('M350 518L318 564L335 552L319 609L351 543L351 675L376 587L362 605L362 551L386 523L362 537ZM299 467L253 602L269 533L248 550L280 513ZM397 475L424 567L403 534Z');
    glint('M278 532Q291 522 314 483L290 506ZM295 528L275 648L293 583L284 619L314 521ZM373 536L380 672L398 620L391 549L385 589Z',.26);
    l('M355 468L349 550M366 471Q371 525 351 531M303 460Q304 496 262 516M396 466Q410 503 446 519',-.64,1.7);
    l('M359 472L353 526M309 469Q303 508 265 521M391 470Q407 509 440 525',.58,1.4);
  });
}
function meteor(c,b,band){
  const {p,g,l,inside,glint,shade,bead}=b;
  const base='M290 437L409 444Q422 500 461 619Q420 645 349 638L346 553L318 632Q271 637 227 606Z';
  shorts(b,base,229,452);
  piping(b,'M228 601Q277 630 318 625M350 633Q411 638 459 614',2);
  const edge='M210 555Q218 582 239 573Q201 622 223 641Q244 646 224 675Q197 709 222 762Q224 719 243 714L271 639L361 510Z';
  p(edge,g(207,652,278,660,-.47,.47,.04,-.51,.16,-.38),-.62);
  glint('M219 751Q221 655 258 624Q218 703 219 751Z',.4);
  const wrap='M289 441L407 445C413 493 426 519 448 548Q398 526 352 574Q345 589 316 591Q283 592 281 635Q269 665 242 660Q215 672 220 721C191 644 245 634 207 587Q263 536 289 441Z';
  p(wrap,g(238,557,356,663,-.48,-.1,.31,-.15,-.48,.1,.43,-.38));
  inside(wrap,()=>{
    shade('M405 477Q330 522 286 651Q286 615 304 577L268 615ZM228 580L215 661L255 550ZM423 533L401 490L407 560Z',.38);
    const orbit='M393 476Q305 538 263 595';
    for(const [w,a] of [[37,.1],[23,.17],[13,.24],[5,.9]])l(orbit,g(257,594,392,476,pearl,'#fbb99d',lilac,.53),w,a);
    glint('M302 568L260 606L278 572L311 550L272 585Z',.92);
    stars(b,210,474,212,181,65);
    twinkle(c,b,263,591,11);
    twinkle(c,b,321,559,6);
  });
  l(wrap,honey,2);
  band(b);
  twinkle(c,b,398,478,22);
  l('M398 494L402 537M411 488L424 526',honey,2);
  for(let i=0;i<3;i++)bead(399+i,501+9*i,2.7,honey);
  twinkle(c,b,402,532,7);twinkle(c,b,423,523,5);
}
function auroraBack(c,b){
  flounce(c,b,272,465,1.03,1,true);
  flounce(c,b,412,477,1,-1,true);
}
function aurora(c,b,band){
  const {p,g,l,inside,bead}=b;
  const d='M290 439L407 444Q434 502 457 644Q412 662 349 653L344 566L328 645Q272 643 227 625Q262 520 290 439Z';
  shorts(b,d,222,446);
  inside(d,()=>{
    // Fine, tapering vertical rays along two swept arcs, not a flat stripe.
    for(const [x,y,a] of [[226,606,1],[346,592,.91]]){
      c.save();c.translate(x,y);c.scale(a,a);
      const veil=g(1,-33,105,-81,lilac,mint,'#ffefae',mint,'#9fc8ff');
      for(let i=0;i<44;i++){
        const u=i*2.7,v=Math.sin(i*.155)*16-1.25*i;
        const h=18+60*Math.sin(Math.PI*i/44)**2;
        p('M'+u+' '+v+'l'+(11+6*Math.sin(i))+' '+(-h)+'l-7 '+(h*.72)+'L'+(u+4)+' '+(v-1)+'Z',veil,null,0,.28+.22*Math.sin(i*.35)**2);
      }
      l('M0 0C42 17 52 -67 89 -56Q109 -46 118 -51',mint,3,.63);
      c.restore();
    }
    stars(b,239,487,197,138,40);
  });
  l('M231 618Q273 636 328 636M350 645Q409 655 453 638',.54,1.8);
  band(b);
  for(const [x,y,k] of [[285,459,1],[411,465,-1]]){
    c.save();c.translate(x,y);c.scale(k===1?1:-.51,1);
    const d='M-5 0Q-69 34 -69 82Q-52 56 -19 68L7 4Z';
    p(d,g(-61,18,-23,71,lilac,pearl,mint,.16),-.52,1.5,.9);
    l(d,honey,1.6);bead(0,0,5,mint);c.restore();
  }
}
function kite(c,b,band){
  const {p,l,g,glint,bead}=b;
  const d='M290 436L409 444C433 477 416 537 478 600L442 624L417 610L390 629L345 619L341 559L321 616L284 620L256 605L222 610L204 582Z';
  shorts(b,d,201,471);
  drape(b,d,341,[[218,635,33],[257,640,32],[293,644,26],[334,642,18],[374,651,24],[411,655,28],[463,631,26]]);
  piping(b,'M212 577L224 598L259 594L284 609L317 606M349 611L390 619L416 600L440 614L472 594',4,pearl);
  band(b);
  for(const [i,path] of [
    'M385 466Q472 545 405 621T436 748L414 710L393 725C349 663 454 589 385 466Z',
    'M394 470Q458 498 443 565Q425 653 471 665L454 644L482 649C441 607 461 524 394 470Z'
  ].entries()){
    p(path,g(373,570,475,585,-.42,i?pearl:.29,i?mint:.04,-.34,.1),-.63,1.5);
    l(path,honey,1.4);
  }
  p('M391 459L412 482L391 517L370 482Z',g(372,486,411,481,.05,.57,mint),-.67);
  glint('M391 460L391 482L372 482ZM392 483L409 483L392 515Z',.84);
  l('M391 459V517M372 482H411',-.47,1.6);bead(391,482,4,honey);
}
function sailor(c,b,band){
  const {p,g,l,bead}=b;
  const shape='M290 438L407 445Q434 507 448 693L340 702L343 566L309 699L210 676Q245 531 290 438Z';
  shorts(b,shape,204,437);
  p('M304 463L388 468L403 533Q358 548 282 526Z',g(294,488,403,510,-.26,.21,.03,-.27),-.59,1.8);
  l('M306 465L289 521Q355 540 397 528L386 467',pearl,2);
  for(const x of [307,382])for(let i=0;i<2;i++)bead(x+(x===307?-4:4)*i,483+i*22,5.6,honey);
  l('M305 538L267 677M378 542L387 685',-.44,3.9);
  l('M308 538L270 677M381 542L390 685',.53,1.8);
  for(const offset of [0,12]){
    c.save();c.translate(0,offset);
    piping(b,'M218 651L310 673M344 676L442 668',offset?4:9,pearl);c.restore();
  }
  band(b);
  p('M334 465L345 494L350 484L361 492L353 466Z',g(329,475,363,478,'#ab354a',rose,'#852c44'));
  bead(344,465,5,honey);
}
function coral(c,b,band){
  const {p,g,l,inside,bead}=b;
  const d='M290 439L408 445Q423 483 451 569Q450 595 416 591Q400 612 376 597Q353 604 346 587L344 552L330 582Q318 601 296 585Q271 598 259 577Q223 577 227 548Z';
  shorts(b,d,223,447);
  inside(d,()=>{
    p('M305 453Q257 521 294 604L210 581L289 452ZM386 460Q420 507 397 609L459 586L411 452Z',
      g(235,540,436,567,mint,'#429eaf',.25,'#499caf',mint),pearl,3);
    for(let i=0;i<8;i++){
      const x=238+i*29;
      l('M'+x+' 527q12 14 27 0M'+x+' 542q12 14 27 0',pearl,2.5,.93);
    }
    piping(b,'M223 545Q234 569 263 569Q271 590 294 578Q317 593 333 571M343 568Q355 597 376 588Q399 600 414 582Q439 588 456 556',5,pearl);
  });
  band(b);
  const knot='M347 469Q351 449 366 464Q381 490 347 469Q324 446 319 476Q323 489 347 469L333 516M347 470L362 502';
  piping(b,knot,4,pearl);bead(332,516,4,honey);bead(362,502,4,honey);
}
function prism(c,b,band){
  const {p,g,l,glint,shade,bead}=b;
  const d='M290 436L409 444Q439 560 464 657L389 720L346 697L341 571L319 699L268 710L205 649Z';
  shorts(b,d,221,446);
  for(const [i,[x,y,w,h,a]] of [[263,559,48,104,.31],[406,571,49,113,-.26],[339,552,60,106,.06]].entries()){
    c.save();c.translate(x,y);c.rotate(a);c.scale(w/55,h/110);
    const panel='M0 -110L55 12L0 110L-55 12Z';
    c.save();c.translate(0,10);shade(panel,.46);c.restore();
    p(panel,g(-50,36,36,-74,-.57,-.07,.52,.11,-.36),-.72,2.4);
    p('M0 -109L0 12L-55 12Z',g(0,-103,-5,22,.14,i===1?mint:lilac,.09),null);
    p('M0 12L54 12L0 108Z',g(3,10,4,111,i===0?rose:mint,-.32),null);
    glint('M-48 7L0 -98L-16 -44Z',.42);
    l('M0 -106L0 107M-52 12H52',pearl,1.9);l(panel,honey,1.7);
    bead(0,12,6,pearl);c.restore();
  }
  band(b);
}

// Individual padded channels catch the light above each stitched seam.
// A narrow A-line with a fur facing and a round bell use different patterns.
function snowMini(c,b,band){
  const {p,l,g,inside,bead}=b;
  const d='M290 437L407 444Q438 511 453 595Q353 631 234 580Q257 496 290 437Z';
  p(d,g(242,526,441,557,-.33,.26,.66,.22,-.27));
  inside(d,()=>{
    for(let j=0;j<5;j++)for(let i=0;i<6;i++){
      const x=222+47*i+(j%2?23:0),y=470+j*31;
      c.save();c.translate(x,y);c.rotate(.12);
      const tile='M0 -31Q17 -3 24 0Q11 11 0 31Q-8 15 -24 0Q-6 -16 0 -31Z';
      p(tile,g(-7,-23,8,25,.13,.62,.24,-.18),-.28,1.3);
      l('M-20 0L-1 -26L20 0',.83,1.3);c.restore();
    }
    piping(b,'M300 468L274 572M395 470L418 583',5,frost);
  });
  // The fleece binding rolls over the lower edge, below the zipper pulls.
  p('M233 555Q333 595 453 569L459 600Q353 635 227 587Z',g(327,574,326,616,pearl,frost,'#a9b8d4'));
  for(let i=0;i<=19;i++){
    const x=236+i*11.3,y=571+i*3.9-i*i*.164;
    c.save();c.translate(x,y);c.rotate(i*.8);
    p('M-10 0Q-16 -10 -5 -12Q3 -20 9 -7Q17 2 9 8Q4 16 -6 10Q-15 8 -10 0Z',g(-8,-10,4,12,pearl,pearl,frost,'#a9acca'),-.37,1,.95);
    l('M-7 -1L-2 -6L5 -4',pearl,1.6);c.restore();
  }
  band(b);
  for(const [x,y] of [[296,484],[398,487]]){
    l('M'+x+' '+y+'v22',-.67,7);l('M'+x+' '+y+'v21',frost,4);bead(x,y+20,4);
  }
}
function snowBell(c,b,band){
  const {g,p,l,shade,glint,bead,star,inside}=b;
  const d='M291 438L408 444C424 490 448 506 444 555Q485 603 472 638Q467 697 419 697C366 722 333 708 315 701Q253 717 235 681Q179 652 208 596Q200 550 248 524Q261 479 291 438Z';
  p(d,g(213,563,473,582,-.48,.14,.55,-.26,.21,.47,-.42));
  inside(d,()=>{
    for(let j=0;j<3;j++){
      const y=445+j*85;
      c.save();c.translate(0,y);
      const row='M178 0Q327 52 495 14L505 89Q356 143 172 77Z';
      p(row,g(338,26,330,109,-.3,.37,.74,.34,-.19),-.43,2.5);
      l('M182 71Q337 130 494 85',pearl,2.4,.92);
      shade('M292 102L252 57L286 93L309 83ZM374 109L389 64L406 63ZM425 97L457 53L451 88Z',.23);
      glint('M213 39Q287 66 302 51L226 63ZM326 57L411 41L377 59Z',.46);
      c.restore();
    }
    for(const [x,y] of [[275,564],[391,530],[368,647],[242,628],[432,586]]){
      c.save();c.translate(x,y);
      for(let i=0;i<6;i++){
        c.rotate(Math.PI/3);l('M0 0V-18M-5 -11L0 -7L5 -11',-.65,4,.48);
        l('M0 0V-18M-5 -11L0 -7L5 -11',pearl,2.2);star(0,-17,3.6);
      }
      bead(0,0,4);c.restore();
    }
  });
  l('M248 682Q328 709 438 683',-.56,5);l('M248 682Q328 709 438 683',frost,2);
  band(b);twinkle(c,b,362,468,10);
}
function ivy(c,b,band){
  const {g,p,l,bead,glint,shade}=b;
  const body='M289 438L408 445Q443 558 433 707L371 715L346 679L306 710L223 695Q248 533 289 438Z';
  p(body,g(243,589,441,612,-.39,.19,-.1,.24,-.28));
  shade('M323 464L264 690L277 688L332 516ZM366 467L391 710L381 705L365 538ZM352 675L310 703L328 633Z');
  glint('M297 470L260 630L300 523L266 683L324 478ZM372 471L380 580L380 511L403 668L392 478Z',.2);
  l('M349 466L328 641L349 680M342 687L310 698L227 685M366 702L429 695','#d3c38c',2);
  for(const [x,y,k] of [[254,551,-1],[400,535,1]]){
    c.save();c.translate(x,y);c.rotate(-.12*k);
    const bag='M-38 4H38V100L20 120H-38Z';
    c.save();c.translate(1,7);shade(bag,.56);c.restore();
    p(bag,g(-39,56,37,58,-.44,.07,.21,-.37));
    p('M7 2V106L17 114L27 106V4Z',g(6,57,25,57,-.39,.18,-.13),-.56);
    p('M-44 -7L42 -7L40 30L2 42L-42 31Z',g(0,-7,0,42,.25,.07,-.35));
    l('M-38 26L3 36L37 25M-32 40V110H17','#dbc799',1.9);
    bead(0,22,6,honey);
    if(k===1){
      p('M-16 91Q-30 73 -17 61Q-9 78 -16 91ZM-12 77Q-12 58 2 54Q3 70 -12 77Z','#aec77c',-.55,1.5);
      l('M-15 99Q-11 68 0 59',pearl,1.4);
    }
    c.restore();
  }
  band(b);
  piping(b,'M283 459L415 468',10,bronze);
  p('M331 448L368 451L365 474L329 471Z','#845039',honey,4);
  l('M352 453V465',honey,4);
}
function clockDial(c,b,x,y,r){
  const {p,l,g,bead}=b;
  c.save();c.translate(x,y);c.scale(r/32,r/32);
  for(let j=0;j<12;j++){
    c.rotate(Math.PI/6);
    p('M-5 -27V-34L5 -34V-27Z',honey,-.65,1.4);
  }
  bead(0,0,30,honey);bead(0,0,24,pearl);
  for(let j=0;j<12;j++){c.rotate(Math.PI/6);l('M0 -21L0 -17',bronze,j%3?1.6:3.4)}
  l('M-12 -6L0 0L11 -13',-.77,3.1);
  p('M-3 0L0 3L4 0L0 -4Z',g(-2,0,3,0,honey,bronze));
  c.restore();
}
function brass(c,b,band){
  const {g,p,l,inside,bead}=b;
  // Square-cut teeth follow a shallow arc. Each is part of the hem itself.
  let rim='M220 707';
  for(let i=0;i<7;i++){
    const x=220+i*34,y=710+Math.sin(Math.PI*i/7)*11;
    rim+='L'+x+' '+y+'v16h21v-16h13';
  }
  const d=rim+'Q444 519 409 444L291 437Q236 578 220 707Z';
  p(d,g(214,601,468,624,-.54,.07,.35,-.34,.01,.28,-.44));
  drape(b,d,347,[[227,789,30],[287,779,40],[343,774,34],[402,775,33],[449,776,30]]);
  inside(d,()=>{
    p('M215 666Q345 705 465 668V780H205Z',g(227,702,453,710,-.62,-.23,-.55,-.13,-.55),honey,3);
    piping(b,'M224 662Q349 698 458 661',4);
    for(let j=0;j<7;j++)bead(230+34*j,702+Math.sin(Math.PI*j/7)*12,4,honey);
    l('M285 474Q342 527 429 506M279 489Q342 557 427 508',bronze,4);
  });
  piping(b,rim,2);
  band(b);
  const chain='M303 470Q316 588 403 465Q360 568 401 593';
  l(chain,bronze,6);l(chain,honey,4);
  for(let j=0;j<9;j++)bead(392+Math.cos(j*.56)*6,516+j*9,2.5,honey);
  clockDial(c,b,399,614,27);
}
function nocturneBack(c,b,motion){
  const travel=foldTravel(motion,true);
  const {p,g,l,star,inside}=b;
  for(const [x,s] of [[344,1],[339,-1]]){
    c.save();c.translate(x,0);c.scale(s,1);
    const t=travel*(s<0?1:-.37);
    c.transform(1,0,t*.02,1-.04*t,-.02*t*516,.04*t*516);
    const d='M-38 461L62 453Q101 593 120 743Q125 853 178 919Q87 933 35 864Q69 783 8 699Z';
    p(d,g(13,642,149,847,-.77,-.5,-.22,-.63,-.41,.13,-.63));
    inside(d,()=>{
      l('M54 523L76 787L132 915M66 489L96 776L146 912',lilac,2.5);
      for(let j=0;j<11;j++)star(64+((j*19)%58),752+(j*29)%157,3+j%5);
    });
    piping(b,'M35 864Q90 931 178 919',3,lilac);c.restore();
  }
}
function nocturne(c,b,band,motion){
  const {p,g,l,bead,inside}=b;
  const d='M292 438L406 446Q415 530 455 677Q353 803 221 710Q275 557 292 438Z';
  p(d,g(238,574,437,630,-.52,.18,-.36,-.52,.07,.35,-.44));
  drape(b,d,338,[[234,774,39],[295,780,32],[344,800,31],[415,777,34],[456,741,27]]);
  inside(d,()=>{
    stars(b,234,535,218,183,59);
    l('M212 690Q343 789 452 659',lilac,3.2);
    l('M214 683Q343 782 454 649',pearl,1.6);
  });
  // Paired opera panels open at the knees and split into separate tails.
  for(const [x,sign] of [[346,1],[342,-1]]){
    c.save();c.translate(x,0);c.scale(sign,1);
    // Opening the two tails by different amounts reveals the near boot.
    const t=foldTravel(motion)*(sign<0?1:-.44);
    const edge=`${164+12*t} ${859-29*t}`,inner=`${91+13*t} ${808-21*t}`;
    // Split the original quadratic curves at the join. Changes below
    // the knee cannot leave a step in the piping above it.
    const panel=`M0 455L62 445Q100.4 577 129.44 699.64Q148.8 781.4 ${edge}
      Q${131+9*t} ${875-24*t} ${inner}Q86 747 68.75 697.75Q51.5 648.5 22 611Q7 551 0 455Z`;
    p(panel,g(24,681,127,634,-.67,-.18,.27,-.24,-.61),-.58);
    piping(b,`M0 466Q7 551 22 611Q51.5 648.5 68.75 697.75Q86 747 ${inner}Q${131+9*t} ${875-24*t} ${edge}`,4,lilac);
    l(`M54 469Q57.65 544.92 98.60 700.24Q113.75 757.69 ${134+11*t} ${826-24*t}`,.48,2.5,.77);c.restore();
  }
  if(!band)return;
  band(b);
  const chain='M273 511Q341 564 418 501';
  piping(b,chain,3);
  p('M354 522C318 500 302 561 349 566Q363 567 374 552C341 565 327 532 354 522Z',g(327,515,363,564,pearl,honey,bronze),-.6,1);
  b.star(354,536,11);bead(337,573,4,pearl);
}
function pendulumBack(c,b,motion){
  const t=foldTravel(motion,true);
  b.p(`M300 574L431 518L${487+6*t} ${833+11*t}Q398 892 300 ${806-24*t}Q245 ${757-13*t} 196 ${797-30*t}Z`,
    b.g(190,787,471,744,-.64,-.28,-.54,-.11,-.61,.14,-.53));
}
function pendulum(c,b,band,motion){
  const t=foldTravel(motion);
  const {p,g,l,shade,bead}=b;
  const d=`M291 436L408 444L444 578Q477 679 470 ${800+8*t}Q421 839 284 ${798-23*t}L223 ${765-20*t}Q254 503 291 436Z`;
  p(d,g(224,621,457,662,-.43,.21,-.36,.19,-.48));
  drape(b,d,343,[[226,825,31],[291,832,48],[371,859,32],[429,855,39],[467,836,27]]);
  // The lower spiral winds beneath the higher binding at each return.
  for(const [x,y,s] of [[230,677,1.1],[245,586,1],[251,500,.87]]){
    c.save();c.translate(x,y);c.scale(s,s);
    if(y===677)c.transform(1,.09*t,0,1-.1*t,0,-17*t);
    const spiral='M0 -5Q62 -28 171 18Q235 43 243 133Q218 109 180 121Q100 111 4 39Q-19 24 0 -5Z';
    p(spiral,g(70,-16,43,88,-.43,.02,.38,-.24,-.46),-.64);
    shade('M9 4Q76 -10 184 46Q98 16 9 4ZM132 77Q196 119 237 120L222 114Q210 80 190 78Z',.38);
    piping(b,'M4 39Q100 111 180 121Q218 109 243 133',3.3);
    l('M2 32Q97 103 177 114Q212 103 239 124',.54,2.1);c.restore();
  }
  if(band)band(b);
  const chain='M296 470Q295 560 405 472Q384 541 423 595L416 699';
  piping(b,chain,5);
  for(let n=0;n<10;n++)bead(422-n*.65,600+n*10,3.8,honey);
  if(band)clockDial(c,b,411,553,23);
  p('M418 675L437 716L415 759L393 716Z',g(395,710,435,710,bronze,honey,pearl,honey,bronze),-.67,2.8);
  p('M418 688L415 746L431 715Z',bronze,bronze,1);b.star(403,715,9);
}

// Original and theme IDs are explicit. Unlisted items retain their existing
// pattern, dye recipe, slot framing and original plate.
const hems={
  'ribbon-post-skirt':[[202,430,242,310],'#b02e57',ribbon],
  'brass-tower-skirt':[[211,430,256,318],'#895133',brass],
  'kite-field-skirt':[[194,430,297,327],'#4c78c4',kite],
  'rose-gate-skirt':[[204,429,286,247],'#ac2850',petals],
  'meteor-skirt':[[193,429,276,342],'#673884',meteor],
  'snow-lake-runway':[[191,429,303,295],'#7fa4d4',snowBell],
  'aurora-runway':[[155,428,371,442],'#27557b',aurora,auroraBack],
  'shell-bay-skirt':[[202,430,254,279],'#276785',sailor],
  'coral-reef-skirt':[[219,429,241,188],'#ea7166',coral],
  'snow-lake-skirt':[[217,429,253,192],'#a6c1e5',snowMini],
  'ivy-maze-runway':[[193,430,285,297],'#3d7053',ivy],
  'prism-workshop-skirt':[[192,428,294,305],'#7a5299',prism],
  'night-sky-skirt':[[146,428,383,490],'#303976',galaxy,galaxyBack],
  'rose-silk-skirt':[[162,428,345,515],'#a32a54',mermaid,roseBack],
  'bottom-nocturne-theme':[[152,428,374,513],'#47375e',nocturne,nocturneBack],
  'brass-tower-runway-theme':[[180,428,330,451],'#8a4f32',pendulum,pendulumBack]
};
export function womensHems(item,{atelier,band}){
  if(!Object.hasOwn(hems,item?.id))return null;
  const [bounds,tone,front,train]=hems[item.id];
  return {bounds,overBoot:front===mermaid||front===nocturne||front===pendulum,
    back:train&&((c,dye,skin,card,rim,motion)=>{
      const color=dye||tone;
      if((train===roseBack||train===nocturneBack||train===pendulumBack)&&!card&&motion?.drape){
        motion.drape.lining=(ctx,frame)=>train(ctx,atelier(ctx,color),frame);
      }else train(c,atelier(c,color),card?null:motion);
    }),
    draw(c,dye,skin,card,rim,motion){
      const color=dye||tone;
      const pivot=front===mermaid?820:front===nocturne?731:front===pendulum?749:0;
      if(pivot&&!card&&motion?.drape){
        movingHem(c,motion,pivot,(ctx,frame)=>front(ctx,atelier(ctx,color),null,frame,rim),front===pendulum?635:700);
      }
      front(c,atelier(c,color),band,card||motion?.drape?.pivot?null:motion,rim);
    }};
}
