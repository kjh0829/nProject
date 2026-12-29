import {studio,tint,ink,light,brass,silver,skinTone} from './mens-pigment.mjs';

// The ankle rotates toward the camera on the left, and the distant foot
// turns away from the model. Let the actual shoe, not the set, set the crop.
function tuck(c,boot){
  if(!boot)return;
  const {rim,near,far}=boot;
  c.beginPath();c.rect(0,rim-40,680,40-rim);
  for(const x of [near,far]){
    c.moveTo(x-57,rim-41);c.quadraticCurveTo(x-22,rim-17,x-21,rim+13);
    c.lineTo(x+21,rim+13);c.quadraticCurveTo(x+22,rim-17,x+57,rim-41);
    c.closePath();
  }
  c.clip();
}
function band(c,hue,hardware=silver,double=false){
  const {fill,line,silk,stud}=studio(c),seam=tint(hue,-.75);
  const path='M291 446Q340 436 397 439L403 470Q349 469 286 477Z';
  fill(path,silk(283,457,406,452,hue),seam,1.65);
  line('M289 475Q343 467 401 468',light,.92,.65);
  line('M300 445L296 474M386 441L390 467',seam,2);
  for(const [x,y] of [[311,456],[381,452]]){
    stud(x,y,4.9,hardware);
    if(double)stud(x-1,y+21,3.1,hardware);
  }
  line('M348 470Q349 509 341 530M356 472Q356 508 349 518',seam,1.35);
  line('M356 475Q355 506 350 518',light,.82,.63,[3,3]);
}
function calves(c,skin,hue,turned){
  const {fill,line,silk}=studio(c);
  const h=skinTone(skin),edge=tint(h,-.67);
  fill('M239 603Q253 654 238 697C221 733 226 777 215 825L211 870L248 869Q253 819 269 772C282 727 286 692 299 628Z',
    silk(224,734,277,745,h,.18),edge,1.46);
  fill('M352 610C363 645 358 699 360 728Q365 798 370 871L402 870Q400 835 407 788Q414 727 408 701L411 614Z',
    silk(360,740,410,738,h,.19),edge,1.46);
  fill('M237 699Q257 707 271 690Q248 722 239 740Z M359 694Q375 714 399 698L368 725Z','#8a313b2a');
  fill('M238 668L284 681L280 705L256 701L242 696Z M361 662L405 658L406 682L362 684Z','#7033242f');
  line('M241 715Q234 736 232 770M374 739Q378 775 376 790',light,3,.31);
  for(const [path,x,y,k] of [
    ['M217 813Q238 822 260 819Q243 878 241 949L207 948Q206 888 217 813Z',218,813,-1],
    ['M364 813Q389 817 404 812Q400 898 405 948L368 950Q373 916 364 813Z',364,811,1]
  ]){
    const seam=tint(hue,-.72);
    fill(path,k<0?silk(209,873,252,879,hue):silk(366,877,403,874,hue),seam,1.4);
    c.save();c.clip(new Path2D(path));
    for(let i=0;i<10;i++){
      const u=x+i*4.3;
      line('M'+u+' '+y+'q'+k*7+' 51 '+k*12+' 139',ink,1.6,.58);
    }
    const cuff=k<0?'M215 824Q238 833 262 829':'M362 824Q386 829 406 822';
    line(cuff,turned?light:ink,turned?6:2,.8);
    if(turned)line(cuff,hue,2);
    c.restore();
  }
}
function bermuda(c,h,skin,card,boot,pocket,theme){
  const {fill,line,silk,stud}=studio(c),edge=tint(h,-.78);
  tuck(c,boot);
  if(!card)calves(c,skin,pocket?'#456061':'#33364c',theme);
  const back='M342 444L394 444Q417 516 423 552L447 660Q411 682 339 674L335 528Z';
  const front='M296 448L355 449L350 539Q326 607 312 684Q257 696 201 668Q249 572 284 479Z';
  fill(back,silk(336,577,438,562,h,.22),edge,2);
  fill(front,silk(233,546,341,596,h,.25),edge,2);
  fill('M347 533L316 564L286 681L295 685L305 649L340 556Z M345 536L344 671L354 674L359 573L375 657Z M383 467L408 673L423 669L403 547Z M305 465L218 674L234 681L260 631Z','#16142a52');
  fill('M361 469L369 491L384 673L397 673L378 473Z M281 518L245 666L269 558L262 638L317 479L302 486Z M394 485L425 656L431 651Z','#eefff91a');
  const hem='M206 657Q252 681 313 673M340 663Q409 670 444 649';
  line(hem,edge,2,.64);line(hem,light,.9,.44,[4,3]);
  line('M308 474Q257 619 235 680M387 473Q411 573 415 672',edge,2.1,.73);
  line('M312 474Q259 630 238 680M390 473Q415 591 419 670',light,1.2,.45);
  if(pocket){
    // Bellow pocket, curved side entry and a pair of citrus-coloured stays.
    fill('M265 547L301 557L273 634L230 617Z',silk(248,590,288,604,h),edge,1.7);
    fill('M260 540L304 553L295 579L271 580L251 565Z',silk(257,548,298,558,h),edge);
    line('M273 582L259 622L250 618L264 579M402 500Q411 549 424 563',edge,1.6);
    stud(273,568,4,brass);
    if(theme){
      line('M217 647L283 497M430 639L403 510','#fce585',7);
      line(hem,'#fceaab',5,.9);
      for(const x of [379,394])stud(x,635,4,brass);
    }
  }
  band(c,h,pocket?brass:silver,true);
}
const slim=[
  'M296 444L355 442L350 539Q299 655 291 685L292 706L286 716Q268 800 253 850L250 892Q255 908 246 920L246 944L205 945L204 927L199 916L206 888Q217 794 236 714L235 695L245 679L265 557Q275 492 296 444Z',
  'M343 440L393 440Q416 505 419 583L414 677L419 695L414 709Q412 807 407 878L414 901L406 923L406 944L367 944L365 915L360 907L367 880L355 715L350 694L355 662L347 536L334 508Z'
];
const wide=[
  'M294 443L355 442L354 537L323 633L279 817L270 890L269 915L250 963L215 947L176 954L183 919L178 905L193 828Q218 714 233 645Q267 527 294 443Z',
  'M334 442L393 440Q421 529 425 595L438 794L446 899L437 922L441 941L402 935L367 952L344 941L343 920L338 904L338 798L344 641L346 535Z'
];
function longLegs(c,h,shape,gloss=.31){
  const {silk,fill}=studio(c),edge=tint(h,-.72);
  fill(shape[1],silk(shape===wide?334:352,712,shape===wide?432:417,704,h,gloss),edge,1.85);
  fill(shape[0],shape===wide?silk(223,699,312,720,h,gloss):silk(231,733,293,749,h,gloss),edge,1.85);
  fill('M343 510Q339 534 317 564L330 558L298 667L336 564L349 540L364 672L362 555L372 540L350 551Z M300 469L277 516Q291 504 312 505L291 508Z M394 478L413 539L404 536Z','#27152d35');
}
function narrow(c,h){
  const {line,fill}=studio(c),edge=tint(h,-.61);
  longLegs(c,h,slim,.53);
  fill('M247 671L259 685L288 679L250 693L285 704L238 699L258 713L239 766L271 714L286 714L291 699L276 697Z M355 672L387 692L414 681L392 697L410 702L378 703L404 718L366 711L361 730Z M206 889L234 903L248 883L229 908L244 925L205 914L216 906Z M367 883L391 899L407 879L394 905L407 916L363 910L371 901Z','#56397345');
  fill('M261 661L299 518L269 665L280 637L270 686Z M368 549L376 623L370 670L385 682L380 541Z M244 722L269 718L225 804Z M369 731L378 862L391 784L383 817Z','#ffffff5c');
  line('M317 484L264 676M265 710L221 898M382 484L387 676M385 720L389 895',edge,1.02,.47);
  line('M256 678L281 690M250 695L273 703M362 695L393 703M211 901L231 909M368 893L384 906',light,2.5,.84);
  band(c,h);
}
function prism(c,h){
  const {fill,line,gradient}=studio(c),edge=tint(h,-.66);
  longLegs(c,h,wide,.19);
  fill('M284 479L224 766L233 743L224 829L280 562L300 482Z M324 468L268 777L242 889L229 917L266 902L255 882L318 602Z M355 541L343 903L373 871L359 901L393 884L366 856L365 671Z M405 513L403 766L436 894L432 781Z','#190e3354');
  fill('M307 482L252 809L219 903L248 772L262 684L256 707Z M374 484L378 776L397 635L400 779L391 808L415 787L396 567Z','#ffe8ff1c');
  const crumple='M183 916L215 886L254 874L229 889L248 895L265 889L223 919L215 944L202 925L179 949Z M345 927L385 887L419 864L428 893L406 885L371 915L410 907L435 928L399 920L368 950Z';
  fill(crumple,'#170e2d77');
  line('M184 923Q205 897 234 893M212 941Q235 905 262 896M353 919Q404 870 422 873M377 938Q406 913 432 928',light,2,.23);
  line('M178 948L215 941L249 959M347 937L368 947L402 931L437 937',light,1.1,.42,[4,2]);
  const panel='M341 742L422 599L429 705L340 805Z';
  fill(panel,gradient(340,729,430,715,'#805bba','#d0a8ff','#e5cffc','#c5a0ed','#8563ae'),edge);
  fill('M342 742L392 700L368 771Z M390 702L422 602L427 703Z','#fff3f84d');
  line('M342 743L421 602M341 804L428 705',light,1.6,.84);
  band(c,h);
}
// Fit the knee before the bias-cut panels open over the shoe. The deep
// returns on the inner edge catch more light than the pressed front.
const satin=[
  'M295 445L350 442L351 533Q309 608 289 685Q269 768 271 941L208 949L182 939Q211 856 222 764L236 662Q265 504 295 445Z',
  'M341 439L393 438Q420 528 417 666Q418 796 442 930L408 943L346 941Q365 787 355 656L346 540Z'
];
function rose(c,h){
  const {fill,line,gradient,silk,stud}=studio(c),edge=tint(h,-.79);
  longLegs(c,h,satin,.44);
  fill('M339 524L277 657L260 786L258 915L250 894L257 741L279 623Z M362 533Q373 651 366 918L379 798L377 642L386 707L381 576Z','#3411273e');
  fill('M291 490Q271 549 256 654L276 594L282 535L309 514L281 578L319 509Z M389 483L404 624L393 611L405 743L382 577Z','#ffe7f148');
  const far='M411 653Q416 808 405 941L440 930Q418 810 411 653Z';
  const near='M249 672Q207 917 210 948L183 939Q221 828 249 672Z';
  fill(far,silk(404,852,431,848,h,.7),edge,1.05);
  fill(near,silk(190,894,219,899,h,.64),edge,1.05);
  fill('M210 945L235 771L218 918L260 920L240 930Z M347 936L366 765L358 907L397 908L372 922Z','#4111273e');
  line('M313 467Q255 708 226 919M378 464Q392 778 386 923',edge,2.15,.86);
  line('M310 471Q252 707 223 919M375 469Q389 778 383 923',light,1.7,.68);
  line('M188 935L210 944L269 936M348 937L408 939L437 929','#ffcfac',1.8,.95);
  line('M187 931L211 939L270 931M349 932L408 934L437 924',edge,1.25,.78,[3.3,2.8]);
  band(c,h,brass);
  const chain='M272 506Q298 551 340 493M273 506Q297 568 340 493';
  line(chain,edge,2.6,.74);line(chain,'#ffc583',1.7,.95,[3.3,1.4]);
  for(const [x,y] of [[272,506],[340,493],[294,535]])stud(x,y,3.7,brass);
  fill('M290 537L296 533L302 538L296 547Z',gradient(289,541,302,541,'#9f234f','#ffb2b7','#a42568'),brass,1.2);
}
const sport=[
  'M294 446L352 443L351 545Q294 684 298 702Q299 714 288 731L267 844L273 860L255 887L258 900L247 916L203 915L192 894L196 871L193 856L221 726L223 692L245 619L267 533Z',
  'M339 444L394 442L419 526Q432 577 424 678L429 703L423 734L421 841L427 863L419 887L423 898L406 918L364 917L351 887L357 865L350 851L350 749L343 707L348 649L346 537Z'
];
function joggers(c,h,theme){
  const {fill,line,silk}=studio(c),seam=tint(h,-.67);
  longLegs(c,h,sport,.35);
  const tape='M293 470Q257 564 239 692Q235 763 207 865M395 471Q421 565 410 688Q414 779 407 844';
  line(tape,seam,12);line(tape,theme?'#90e3df':'#faf4e0',8);
  if(theme){
    line(tape,ink,2);
    fill('M246 618L283 563L323 617L310 649L285 600L239 655Z M349 600L387 562L421 609L421 650L385 599L349 640Z','#89d9e5bb',seam,1);
    line('M241 638L285 580L316 635M351 617L387 580L420 627',light,2);
  }
  fill('M223 682L288 697L243 699L263 715L227 705L234 728L222 743Z M353 667L380 687L422 678L398 692L426 701L365 694Z M195 854L251 868L270 856L238 886L254 886L234 910L198 894L230 889L205 871Z M351 845L387 868L421 840L398 879L422 879L386 912L358 891L370 876Z','#1212326e');
  line('M249 688L278 693M248 703L273 718M365 687L392 694M209 859L238 868M365 876L382 884',light,2.7,.48);
  for(const [d,x] of [['M202 897Q221 910 252 900L245 944L207 944Z',205],['M361 898Q390 909 411 897L406 944L368 944Z',365]]){
    fill(d,silk(x,906,x+44,906,h),seam,1.6);
    for(let j=0;j<8;j++)line('M'+(x+5+j*4)+' 908l-1 25',ink,1.2,.53);
  }
  band(c,h);
}
const tailored=[
  'M297 442L353 441L350 544L313 662L275 806L250 939L198 942L221 743L235 637L276 496Z',
  'M343 441L393 441Q421 518 423 610L423 723L412 941L362 940L352 734L345 536Z'
];
function work(c,h,theme){
  const {fill,line,silk,stud}=studio(c),edge=tint(h,-.72),accent=theme?'#f3ae61':'#afb695';
  longLegs(c,h,tailored);
  for(const [q,x,y] of [
    ['M251 575L293 580L288 651L273 666L226 657L231 641Z',252,581],
    ['M397 569L433 570L438 669L393 670L388 653Z',410,570]
  ]){
    fill(q,silk(x-13,y+53,x+33,y+65,h),edge,1.8);
    line(q,accent,1,.8,[4,2]);stud(x+7,y+12,3.6,brass);
  }
  line('M240 617L279 626L275 652L233 645Z M416 578L416 654L429 654',edge,2);
  fill('M222 736L241 692L281 703L277 756L230 742Z M360 691L412 679L420 721L409 746L360 756Z','#49352d4a',edge);
  line('M225 731L266 742M368 705L411 699M367 746L407 737',accent,2.7);
  if(theme){
    fill('M400 541Q458 556 438 635L428 635Q447 561 398 555Z',accent,edge);
    line('M292 481L267 546L253 589L276 592',accent,5);
    line('M219 870L253 877M371 886L411 881',accent,8);
    for(let n=0;n<3;n++)stud(248+n*11,640+n*1.5,2.8);
  }
  fill('M227 704L240 690L272 720L243 709L242 734L236 726Z M370 689L407 688L413 718L389 706Z M212 852L239 889L211 877L238 904L208 890Z M369 873L403 895L382 889L410 910L376 906Z','#170f2438');
  line('M246 609L271 615M401 612L414 611M217 757L247 766M385 767L414 758',light,1.4,.44,[2.2,2]);
  line('M225 773L230 819L202 911M365 791L394 858L411 908',light,3,.26);
  band(c,h,brass);
}
function pleats(c,h,theme){
  const {fill,line,stud,silk}=studio(c),edge=tint(h,-.68);
  longLegs(c,h,tailored,.28);
  const knife='M307 473L217 923L277 553Z M323 473L287 664L280 677Z M376 469L399 920L397 571Z M390 471L408 807L411 615Z';
  fill(knife,tint(h,-.41));
  line('M303 477L213 913M321 475L285 658M375 477L397 918M390 478L407 749',light,1.6,.7);
  for(const [p,x] of [['M201 899L259 901L252 938L194 939Z',198],['M358 899L419 893L416 938L357 938Z',359]]){
    fill(p,silk(x,910,x+59,914,h),edge);
    line(p,light,1.2,.7);
  }
  fill('M227 718L274 686L237 699L263 695L240 709L271 716L250 717Z M363 689L414 708L382 699L410 694L372 695Z M207 882L234 893L223 883L246 897L220 894Z M361 872L386 892L412 877L397 890L414 893L378 894Z','#2c172c33');
  line('M233 715L251 711M374 691L404 688M226 891L241 896M373 891L389 894',light,1.55,.45);
  if(theme){
    fill('M278 504L313 515L293 565L259 554Z',silk(262,515,289,532,'#8a503b'),edge);
    line('M269 515L311 524M259 550L290 560L306 519',brass,2);
    stud(287,527,3.8,brass);
    line('M398 482L411 706L404 892',brass,5);
    line('M241 821L232 890M248 813L238 895',brass,2);
  }
  band(c,h,brass);
}
const city={
  'm-bottom-coast':['#3d668e',joggers],
  'm-bottom-cafe':['#ad826a',pleats],
  'm-melon-market-runway':['#3d725d',work],
  'm-lemon-fair-runway':['#847133',bermuda]
};
export function mensTrousers(item){
  const variant=!!item.regular;
  const cityCut=city[item.regular||item.id];
  if(cityCut){
    const [tone,design]=cityCut,short=design===bermuda;
    return {bounds:short?[189,433,267,282]:[180,429,278,529],draw(c,color,skin,card,boot){
      if(short)bermuda(c,color||(variant?'#326f74':tone),skin,card,boot,true,variant);
      else{
        tuck(c,boot);
        design(c,color||(variant?item.color:tone),variant);
      }
    }};
  }
  if(variant)return null;
  if(item.edition==='deep-sea'){
    return {bounds:[192,432,266,270],draw(c,color,skin,card,boot){
      bermuda(c,color||'#35575a',skin,card,boot,false,false);
    }};
  }
  const ice=item.edition==='ice-crystal',glass=item.edition==='prism-light';
  if(!ice&&!glass&&item.edition!=='rose-silk')return null;
  return {bounds:[168,428,288,546],overShoe:!ice,draw(c,color,skin,card,boot){
    tuck(c,boot);
    if(ice)narrow(c,color||'#ede7f0');
    else if(glass)prism(c,color||'#42334f');
    else rose(c,color||'#ae506a');
  }};
}
