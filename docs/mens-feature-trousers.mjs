// Six signature outfits. The two knees and feet are staggered, so inseams,
// hems and pockets are drawn separately in the posed studio coordinates.
import {studio,tint,light,brass,skinTone} from './mens-pigment.mjs';

const shade='#23163449',glow='#fffaf444';
function cloth(c,h,near,far,gloss=.25){
  const {fill,silk,line}=studio(c),edge=tint(h,-.73);
  fill(far,silk(342,696,426,693,h,gloss),edge,2.1);
  fill(near,silk(221,675,312,699,h,gloss),edge,2.1);
  c.save();c.clip(new Path2D(near+far));
  fill('M351 521L319 547L288 657L326 579L304 665L347 548L371 728L363 555L378 544L359 546Z M287 454L266 505L311 477L289 509L305 503L275 521Z M394 455L413 532L386 514L402 520Z',shade);
  line('M289 477L270 531M397 472Q399 501 412 520',edge,2,.67);
  line('M292 478Q282 517 271 533M395 474Q396 505 412 523',light,1.45,.5);
  c.restore();
  return new Path2D(near+far);
}
function lace(c,x,y,h,tip){
  const {line,stud}=studio(c);
  c.save();c.translate(x,y);
  const edge=tint(h,-.72);
  for(const d of [
    'M0 0Q-21 -13 -28 13Q-34 39 2 1Q24 -13 28 16Q27 33 0 0',
    'M4 1Q11 15 8 61M-3 1Q-13 29 -13 68'
  ]){
    line(d,edge,8);line(d,h,5.4);line(d,light,1,.57);
  }
  line('M8 58L8 66M-13 65L-14 73',edge,7);
  line('M8 58L8 66M-13 65L-14 73',tip,4.2);
  stud(0,1,5,h);
  c.restore();
}
function runner(c,h){
  const {fill,line,silk}=studio(c),edge=tint(h,-.69),cream='#ffefd6';
  cloth(c,h,
    'M289 446L354 440L350 541Q325 579 311 642Q250 639 214 601Q248 535 266 493Z',
    'M341 440L395 441Q422 512 440 600Q414 625 356 633L342 538Z',.39);
  fill('M249 531L223 599L215 615Q208 586 249 531Z M425 532L438 611Q451 604 425 532Z',tint(h,-.48),edge);
  fill('M298 464Q305 505 243 596Q283 550 322 480L297 571L334 478L315 548L344 526L345 470Z M372 467L403 592L390 527L414 582L393 484Z',shade);
  fill('M280 508L241 585L284 529L269 570L321 476Z M364 470L388 605L380 539L395 566Z M384 469L422 580L409 514Z',glow);
  const binding='M293 455C280 495 220 568 228 593Q234 612 313 633M393 454Q424 543 428 583Q433 607 355 624';
  line(binding,edge,13);line(binding,cream,10);line(binding,h,3.6);line(binding,light,1.4);
  const b='M291 443Q344 437 396 439L403 467Q344 464 280 476Z';
  fill(b,silk(285,454,397,454,h),edge);
  c.save();c.clip(new Path2D(b));
  for(let x=289;x<407;x+=6){
    const d='M'+x+' 438q-6 16 -4 40';
    line(d,edge,2,.5);line('M'+(x+2)+' 439q-6 14 -4 44',light,1.45,.45);
  }
  line('M277 459L404 451M276 466L407 459',edge,2.1,.64);
  c.restore();lace(c,347,477,'#236953',brass);
}
function riding(c,h){
  const {line,fill,silk,gradient,oval,stud}=studio(c),e=tint(h,-.75);
  cloth(c,h,
    'M294 444L352 440L349 539Q307 630 294 699L282 732L255 849L246 948L204 948Q212 872 226 797L244 702C246 668 208 654 235 561Q250 492 294 444Z',
    'M342 440L396 441C424 489 456 555 449 608Q446 645 407 704Q419 770 406 836L405 948L366 948Q372 868 357 742Q355 688 361 660L348 541Z',.24);
  fill('M244 592Q220 619 253 671L245 711L250 687L276 626L252 668Z M266 654Q288 646 317 569L284 685Z M418 561L399 653L433 611L402 677L381 693Z M365 692L390 670L370 697L406 702L365 708Z',shade);
  fill('M280 529Q261 604 249 614L233 605Q245 619 274 512Z M403 501L435 590L419 581L409 645Z M382 701L404 713L399 775Z',glow);
  const patches='M293 680Q244 727 221 844L200 955H255Z M359 664Q401 695 413 780L415 953L364 951Z';
  c.save();c.clip(new Path2D('M294 680L230 786L205 948H246L259 840L284 728Z M359 673L406 722L408 786L401 947H367Z'));
  fill(patches,silk(227,776,265,784,h,.08));
  c.restore();
  const knee='M295 676Q250 719 224 823M359 666Q401 698 410 776';
  line(knee,e,4.9);line(knee,light,1.7,.59);
  line('M294 471Q214 586 251 671L244 716M398 465Q447 583 425 645L406 692',e,1.85,.9);
  line('M246 706L267 698M247 711L273 704M364 688L386 678M370 700L398 705',light,1.55,.44);
  // Suspension point, chain and enamel pocket watch on the outside of the thigh.
  const chain='M384 467Q423 526 398 542Q405 577 444 587';
  line(chain,e,7);line(chain,brass,5,.95,[3,2]);line(chain,light,1.3,.96,[2,3]);
  stud(397,533,5,brass);
  stud(401,556,20,brass);
  oval(401,556,15,15,gradient(402,542,406,573,'#fffbee','#faeacc','#fffefa'),e,1.4);
  line('M395 546L401 556L410 555M400 543L400 545M401 567L401 569M388 556L390 556',e,1.9);
}
function astral(c,h,skin,card){
  const {fill,line,silk,star}=studio(c),e=tint(h,-.76);
  if(!card){
    const mid=skinTone(skin);
    fill('M210 846H245L235 934L208 937Z',silk(202,862,248,864,mid,.13));
    fill('M371 830H401L405 934L368 933Z',silk(363,860,404,861,mid,.17));
  }
  cloth(c,h,
    'M296 443L353 441L351 541C307 626 287 666 277 733Q266 808 287 953Q257 964 230 954L235 818Q211 886 203 957Q167 959 151 938C186 894 210 817 230 702Q255 523 296 443Z',
    'M342 440L394 441Q426 522 413 700Q411 824 463 943Q438 959 407 951L379 816L375 955Q353 966 320 946C353 834 366 750 354 630L346 538Z',.27);
  fill('M302 496L243 693L228 820L247 761L228 878L277 676L271 662L313 524Z M261 788L246 940L272 953L259 910Z M187 923L207 906L226 805Z M382 522L369 677L362 889L391 692L378 784L404 530Z M344 949L371 885L361 925Z M422 815L421 930L453 943Z',shade);
  fill('M262 683L230 789L247 707L275 642L289 566L258 614L294 530L280 537L308 493Z M222 815L201 870L187 945Z M266 815L255 924L273 938Z M368 486L387 604L386 555L398 626L398 525Z M347 934L362 931L374 795Z M400 776L410 917L435 941Z',glow);
  line('M318 478Q271 655 235 818L230 954M374 472L379 816L375 952',e,2,.82);
  line('M315 477Q268 655 232 818L200 954M377 472L382 816L410 951',light,1.6,.47);
  line('M153 934Q179 949 203 950M231 949Q265 956 286 948M324 941Q353 956 374 949M406 946Q434 952 461 938',light,1.4,.48,[4,3]);
  const stars=[[396,551,10],[388,594,15],[367,625,8],[378,677,11],[407,740,16],[395,776,6]];
  line('M396 551Q390 608 367 625L378 677L407 740L395 776','#ffe1b6',2,.91);
  for(const [x,y,r] of stars){
    // At the outer knee the satellite star sits inside the side seam.
    star(x,y,r*1.3,'#f7c99864');star(x,y,r);star(x+(x===407?-11:11),y-12,3,'#ffe2bb');
  }
}
function balloon(c,h){
  const {fill,line,silk,stud}=studio(c),e=tint(h,-.77);
  const legs=cloth(c,h,
    'M294 442L351 441L351 542C320 627 319 688 299 729L313 744Q315 778 271 803L250 861L194 856L201 823Q166 775 187 725Q218 675 221 607L255 504Z',
    'M341 441L396 441Q424 494 443 647L466 723Q467 763 437 812L415 853L356 857Q345 804 327 770L333 721Q345 692 343 650L346 544Z');
  c.save();c.clip(legs);
  fill('M287 493L228 666L240 660L198 741L245 697L257 610L246 638Z M272 673L284 705L225 751L270 724L246 818L308 739L279 786L275 812L304 761L285 772L299 740Z M206 732Q176 783 232 842L221 816L226 798Z M381 651L353 713L354 745L395 794L371 740L411 699L371 716Z M428 674L401 830L457 732L425 766L445 733Z',shade);
  fill('M216 689L247 676L203 726L242 704L188 753Z M236 837L255 781L243 820L271 789L279 745L252 758Z M412 730L397 805L421 775L438 746L463 735L411 749Z M345 761L375 791L379 832Z',glow);
  const knee='M216 672Q258 690 308 685M193 734Q234 693 298 724M341 676L449 655M332 723Q385 689 460 714';
  line(knee,e,4);line(knee,'#e8d39a',1,.88,[3,2]);
  c.restore();
  const leather='M255 524Q215 593 261 564L279 507';
  line(leather,e,12);line(leather,'#bf493d',8);stud(254,520,5,brass);stud(278,508,5,brass);
  fill('M384 548L448 539L460 658L398 675L382 658Z','#23152896');
  fill('M381 543L446 530L457 650L391 662L380 648Z',silk(381,588,451,577,h),e,2.6);
  fill('M391 545L398 652L409 647L399 541Z M430 545L443 651L455 647L447 635Z',shade,e);
  fill('M376 546L448 529L453 561L437 573L380 580Z',silk(382,564,449,546,h,.43),e,2);
  for(const [x,y] of [[391,565],[436,555]])stud(x,y,5,brass);
  for(const [path,x] of [['M191 815Q217 823 270 819L257 859Q222 870 192 853Z',194],['M346 816Q390 819 432 808L420 852Q384 862 357 858Z',350]]){
    fill(path,silk(x,825,x+78,827,'#bfa788',.34),e,2);line(path,light,.95,.66,[4,2]);
  }
}
function down(c,h){
  const {fill,line,silk,gradient}=studio(c),e=tint(h,-.56);
  const near='M294 444L352 440L350 545Q344 579 326 598Q329 642 302 661L284 731Q290 770 265 806Q278 848 249 875Q266 911 244 944H204Q176 925 186 871Q171 838 187 793Q169 758 205 706L222 640Q214 607 245 578Q235 549 273 497Z';
  const far='M342 439L396 441L412 488Q450 545 432 576Q450 612 436 649L431 712Q456 762 438 798Q450 838 425 869Q442 909 407 943H361Q332 918 345 871Q317 842 330 807Q313 764 342 717L340 657Q327 611 345 585Q330 556 339 521Z';
  cloth(c,h,near,far,.6);
  c.save();c.clip(new Path2D(near+far));
  for(const [x,y,w,t] of [[244,585,100,14],[191,791,90,16],[184,863,71,12],[202,933,55,5],[343,582,96,-7],[329,801,118,-6],[338,873,94,-5],[341,938,80,-2]]){
    c.save();c.translate(x,y);c.rotate(Math.atan2(t,w));
    fill('M-18 -67L'+(w+11)+' -67v64Q40 -9 -17 0Z',gradient(0,-65,0,0,'#50659271','#feffff7f','#fcfcff47','#687bb282'));
    const stitch='M-16 0Q34 -7 '+(w+16)+' 0';
    line(stitch,e,3.5,.61);line(stitch,light,1.5,.9,[3,2]);c.restore();
  }
  const pads='M218 625Q283 632 309 674L281 758Q256 727 202 714Z M339 656Q373 630 439 628L440 736Q375 720 342 754Z';
  fill(pads,silk(174,675,332,711,'#5875a8',.38),e,2);
  line(pads,light,2.4,.95);
  fill('M261 586L279 565L270 587L298 596L276 596L267 615Z M202 772L200 792L230 793L206 810Z M402 547L397 579L424 587L401 589L397 618L388 581Z M410 769L397 804L414 802L394 824L391 800Z',shade);
  const zip='M293 461Q241 572 245 589L210 708Q197 758 201 799L197 863L210 936M394 468Q424 534 419 606L420 719L425 799L417 868L393 945';
  line(zip,e,9,.75);line(zip,light,5);line(zip,e,2.3,.85,[1,3]);
  c.restore();
}
function surf(c,h){
  const {fill,line}=studio(c),e=tint(h,-.67),pink='#ff7581',aqua='#54c6d1';
  const near='M294 445L352 441L350 544Q296 655 291 703Q278 756 266 796Q238 801 217 788Q225 735 241 697Q256 533 294 445Z';
  const far='M342 440L394 440Q432 530 409 686Q420 750 408 788Q380 801 362 792Q358 741 357 680L347 544Z';
  cloth(c,h,near,far,.29);
  c.save();c.clip(new Path2D(near+far));
  for(const [panel,color] of [
    ['M269 488Q274 501 333 576L310 630Q284 561 245 550Z M411 730L374 810L425 808Z',pink],
    ['M355 694Q416 627 427 559V628Q409 648 356 757Z M255 666L240 785L208 768Z',aqua]
  ]){
    fill(panel,color,light,2.7);line(panel,e,1,.78);
  }
  fill('M322 551L277 674L297 596L276 649L302 559Z M350 521L368 704L393 653L364 682L376 568Z',shade);
  line('M286 473Q255 531 251 586L247 687L255 740L242 801M396 465Q416 569 402 634L369 715L377 804',light,1.6,.63);
  line('M212 781Q244 797 279 786M356 785Q383 794 418 778',e,2.4);
  c.restore();
}
export const featureTrousers={
  runner:{paint:runner,tone:'#f87b2e',end:645,sock:'#f9f2d7'},
  riding:{paint:riding,tone:'#304756',end:950},
  astral:{paint:astral,tone:'#46365e',end:969,overShoe:true},
  balloon:{paint:balloon,tone:'#626343',end:871,sock:'#413945'},
  down:{paint:down,tone:'#c7cdea',end:950},
  surf:{paint:surf,tone:'#293659',end:805,sock:'#45b6be',lace:true}
};
export function surfLace(c,h){lace(c,347,463,h,'#ff7b82');}
