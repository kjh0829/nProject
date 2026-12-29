import {shoeCut} from './mens-shoe-cuts.mjs';
import {sportFootwear} from './mens-sport-footwear.mjs';
import {dressFootwear} from './mens-dress-footwear.mjs';
import {bootFootwear} from './mens-boot-footwear.mjs';
import {studio,tint,ink,light,silver,brass} from './mens-pigment.mjs';

// Both toes and both heels meet the same floor. The nearer shoe faces
// the camera, while the far side exposes the arch and outside quarter.
const ivory='#fff7e5',ocean='#313955';
function rubber(c,h,sport=false){
  const {fill,line,gradient}=studio(c),edge=tint(h,-.77);
  const near='M195 986Q220 999 257 986L258 1008Q256 1020 226 1019Q190 1019 194 1007Z';
  const far='M363 967L453 980L455 998Q448 1011 413 1010L382 1004L379 1001L378 1005L363 1003Z';
  fill(near,gradient(193,1006,257,1004,tint(h,-.42),h,tint(h,.36),h,tint(h,-.5)),edge,1.75);
  fill(far,gradient(364,995,455,997,h,tint(h,-.36),tint(h,.16),h,tint(h,-.26)),edge,1.75);
  for(const p of ['M195 1005Q226 1013 257 1004','M364 993Q388 997 409 1001Q444 1005 453 995']){
    line(p,edge,3.2);line(p,light,1.1,.98);
  }
  if(sport){
    line('M197 1012Q224 1020 255 1011M365 1001L381 1002M394 1005Q436 1014 452 1001',ink,3,.7,[4,3]);
  }
}
function heel(c,h,high){
  const {fill,line,silk,gradient}=studio(c),edge=tint(h,-.74);
  const front='M197 981L255 987L256 1007Q250 1020 223 1018Q192 1018 196 1002Z';
  const side='M363 965L450 978Q455 996 450 1006L425 1010L406 1007Q398 991 388 992L387 1000L364 997Z';
  fill(front,silk(198,997,254,997,h),edge,1.8);
  fill(side,gradient(363,991,452,989,h,tint(h,-.49),h,tint(h,.18),h),edge,1.65);
  line('M198 1006Q227 1016 254 1006M365 988L388 990Q403 991 407 1003Q421 1009 449 1000',edge,3.6);
  line('M198 1005Q226 1014 254 1005M366 987L388 989Q405 991 409 1002Q428 1007 450 998',light,1.12,.8);
  if(high){
    line('M198 1011Q222 1020 252 1011M366 994L386 997M410 1005Q428 1011 450 1004',ink,4,.7,[5,3]);
  }
}
function lace(c,x,y,skew,w,h,n,thread=light,ring=brass){
  const {line,stud}=studio(c);
  c.save();c.translate(x,y);c.transform(1,-.067,skew,1,0,0);
  for(let j=0;j<n;j++){
    const u=w+j*.35,v=h*j;
    for(const d of [-1,1]){
      stud(d*u,v,2.3,ring);
      const s='M'+d*u+' '+v+'L'+(-d*(u+.3))+' '+(v+h);
      line(s,'#1b173566',4.5);line(s,thread,2.55);
    }
  }
  c.restore();
}
function deck(c,color,theme){
  const h=color||ocean,{fill,line,silk,stud}=studio(c),edge=tint(h,-.74);
  rubber(c,ivory);
  const a='M199 928Q226 944 252 930L250 952L253 967Q263 983 256 999Q226 1011 194 998Q190 987 200 964Q204 948 199 928Z';
  const b='M358 929Q383 936 411 928L416 952L429 961Q457 969 454 990Q439 1002 401 994L364 986Q359 960 358 929Z';
  fill(a,silk(195,961,259,964,h),edge,1.8);
  fill(b,silk(358,967,452,954,h),edge,1.8);
  fill('M200 931L211 936L212 964L198 981L202 959Z M241 937L251 933L248 962L251 976L241 964Z M360 934L369 936L375 965L404 978L428 964Q444 969 447 974L423 990L364 978Z',silk(369,965,441,970,'#f4ebdf'),edge,1.3);
  fill('M201 978Q211 962 224 969Q239 964 251 979Q245 993 228 992Q209 994 201 978Z',silk(201,979,250,976,'#fff9ed'),edge);
  fill('M368 939L386 936L414 955L424 961L404 975L374 961Z',silk(375,965,394,947,'#fff9ea'),edge);
  fill('M210 963L213 944Q225 925 238 944L240 963Q226 972 210 963Z M376 942L393 931L421 956L406 964Z',silk(210,960,241,957,h),edge);
  line('M196 993Q225 1005 255 993M366 982Q427 1002 451 986',ivory,1.3,.94,[2.6,2]);
  line('M199 927Q223 944 252 929M359 928Q386 940 409 927',edge,4.2);
  line('M200 927Q223 944 251 929M359 928Q386 940 409 927',light,2);
  // Piped aprons follow the turn of the toe. Keep the canvas panel soft.
  line('M198 984Q224 1000 251 984M365 943L368 970L397 982L432 987',edge,2.3,.68);
  line('M199 986Q226 1001 252 985M368 959L371 971L395 981',light,1.3,.87);
  line('M207 981Q219 970 237 975M392 967L399 972L415 960',light,2.1,.79);
  fill('M361 937Q375 948 370 966L366 957L362 962Z M244 954L249 957L254 971L250 969Z','#22203a50');
  lace(c,225,943,0,12,6.6,3,light,silver);
  lace(c,389,940,1.11,11,6.3,3,ivory,silver);
  if(theme){
    // Leather storm flaps and brass deck cleats.
    fill('M194 959Q220 952 248 956L248 971Q215 966 198 977Z M370 951L408 935L421 947L383 966Z',
      silk(202,956,208,975,'#459c98'),edge);
    line('M200 964Q222 959 247 962M376 955L413 940',brass,2.35);
    for(const [x,y] of [[207,965],[240,963],[383,956],[411,941]])stud(x,y,3.2,brass);
    line('M366 975Q381 967 396 980Q408 987 419 981',h,3.2);
  }
}
function refractions(c,d,x,y,w){
  const {fill,line,gradient}=studio(c);
  c.save();c.clip(new Path2D(d));
  const colors=['#ff969f','#dac0f7','#fee282','#79d9dc','#a597ff','#f9b3bf'];
  fill(d,gradient(x,y,x+w,y+18,...colors));
  for(let i=0;i<8;i++){
    const a=x+w*i/7,b=a+w/7,k=i%2!==0;
    const p='M'+a+' '+(k?y+21:y-4)+'L'+(b-.5)+' '+(k?y-4:y+21)+'L'+(b+4)+' '+(y+11)+'Z';
    fill(p,k?'#fafbff77':'#543f932c','#fdf9f1b3',1);
  }
  c.restore();line(d,ink,1.32);
}
function platforms(c,color,theme){
  const {fill,line,silk,gradient,stud,star}=studio(c);
  const h=color||'#746793',edge=tint(h,-.72);
  const fore='M190 976L261 976Q269 997 262 1013Q226 1025 190 1013L187 998Z';
  const profile='M355 964L463 967L465 996Q461 1011 419 1011L393 1007L384 1000L361 1000Z';
  fill(fore,silk(186,1001,265,1000,'#e9dff1'),edge,1.8);
  fill(profile,silk(356,993,460,994,'#e5dfef'),edge,1.8);
  refractions(c,'M190 990Q225 1000 262 990L262 1008Q226 1020 191 1009Z',190,992,72);
  refractions(c,'M361 979L390 981Q432 996 464 982L461 997Q448 1009 411 1004L387 997L363 996Z',360,983,103);
  const front='M197 924Q216 933 230 919L254 924L252 946L260 966Q269 978 260 986Q230 999 191 986Q184 975 195 958L202 943Z';
  const side='M355 923L373 918L409 924L422 947L452 953Q466 959 463 976Q450 992 413 983Q369 972 356 975L361 951Z';
  fill(front,silk(187,966,265,964,h),edge,1.9);
  fill(side,silk(355,957,463,957,h),edge,1.9);
  fill('M193 983Q192 968 201 961L207 969L217 963L239 964L250 975L254 963Q264 975 259 982L242 980L233 973L212 973L208 980Z',
    gradient(194,967,251,981,'#9c8cb4','#fff5ff','#d5c6eb','#c3acdb'),edge,1.12);
  fill('M359 930L386 954L405 962L421 947L435 952L414 974L390 966L376 950L363 949Z',
    gradient(358,936,434,967,silver,'#fff5ff','#cab7ec'),edge);
  fill('M204 947L200 929L215 934L222 947L234 934L251 931L247 947L236 962L211 963Z',tint(h,-.3),edge);
  line('M199 955L205 944L212 955M364 962L379 955L389 967M429 971L450 962L458 968',light,3.6);
  lace(c,225,935,.07,13,7,4,light,silver);lace(c,391,928,1,12,7,4,light,silver);
  line('M192 982Q219 991 257 984M359 970Q388 970 413 979Q431 984 449 979',light,1.3,.89,[2.5,2]);
  line('M198 971L203 976L208 968L217 970M372 951L380 966L401 966M443 965L453 959L459 967',edge,1.6,.9);
  line('M222 980L249 978M388 971L409 976M438 978L451 973',light,2.3,.74);
  if(theme){
    // Split prismatic fins lift clear of the upper without lengthening the toe.
    for(const [x,y,k] of [[198,952,-1],[250,955,1],[367,951,-1]]){
      c.save();c.translate(x,y);c.scale(k,1);
      fill('M0 10L23 -30L16 1L25 -4L13 16Z',gradient(0,13,21,-27,'#ffe39f','#9ef2dc','#e1c3ff'),edge);
      line('M1 10L21 -23L13 10L22 0',light,1.48);stud(5,7,4);c.restore();
    }
    star(219,994,7);star(433,988,6);
  }
}
function ice(c,color,theme){
  const h=color||'#efebf6',edge=tint(h,-.67),{fill,line,gradient,silk,stud,star}=studio(c);
  heel(c,'#9c98a5',true);
  const left='M211 791Q235 779 276 789Q263 839 253 879L245 918L249 952Q261 974 256 1001Q225 1014 196 1000Q191 978 202 953L207 914L207 869Z';
  const right='M354 786Q389 776 417 787L413 837L407 906L412 939Q419 956 436 963Q457 971 452 993Q432 1005 402 990L383 984L362 983L365 931L359 861Z';
  fill(left,silk(205,889,260,898,h,.66),edge,1.9);
  fill(right,silk(358,879,415,876,h,.7),edge,1.9);
  fill('M213 809L233 837L220 901L221 929L211 940L219 962L207 957L214 939L208 929Z M264 813L240 835L228 898L232 886L234 920L247 864Z M362 827L385 853L370 851L383 909L367 896Z M395 895L413 842L405 920L390 926L407 938L387 943L395 953L368 937Z','#6152754d');
  line('M226 829L220 905L214 952M391 830L391 922L398 961',edge,1.45,.67);
  line('M232 831L226 894M396 827L397 911M377 876L381 927',light,1.5,.96);
  // Two separate greaves follow the bent knee and the distant shin.
  for(const [x,y,flip] of [[240,789,1],[386,783,-1]]){
    c.save();c.translate(x,y);c.transform(flip,0,flip===1?-.1:.04,1,0,0);
    const metal=gradient(-28,4,27,24,'#7a7491','#fffbdc','#9b94ad','#e1f0ff','#fff9ff','#756d91');
    fill('M-33 1L-8 -11L15 -6L31 2L15 27L-5 57L-24 28Z',metal,edge,1.55);
    fill('M-26 4L-8 -5L22 3L-4 46Z',silk(-24,20,24,18,silver,.5),edge,1.22);
    fill('M-8 -4L-4 46L6 13Z',light);
    line('M-31 2L-5 55L30 3',light,1.35);
    if(theme){
      fill('M-29 17L-44 -16L-18 0L-12 -30L8 -5L30 -20L26 9L-3 35Z',gradient(-36,-13,31,17,'#6797ed','#c4efff','#667bcb','#cedcff'),edge);
      line('M-42 -13L-5 28L-10 -25L-2 12L28 -17',light,1.5);
      star(0,8,13);stud(-2,33,3.8);
    }
    c.restore();
  }
  line('M211 827Q215 855 209 875M250 866L234 902L248 887M376 854L379 875L372 864M403 838L394 898',
    light,2.4,.97);
  line('M212 811L213 850L205 886M255 847L241 884M369 840L370 874M397 879L403 890',edge,1.25,.66,[4,3]);
  const strap='M204 904L251 911L248 925L203 920Z M362 907Q382 908 406 902L409 914L361 921Z';
  fill(strap,gradient(203,903,209,926,'#7e7692','#f4f4ff','#ab9ab1'),edge);
  line('M214 907L210 922M220 908L218 922M381 907L383 920M390 907L391 919',edge,3);
  for(const x of [214,247,367,406])stud(x,914,4);
  fill('M197 984Q208 955 240 967L255 985L242 980L221 983Z M394 973L412 954L437 965L423 963L413 977Z',
    gradient(200,968,233,986,light,'#d1c6dc',light),edge,1);
  line('M199 992Q221 1003 253 994M409 981Q435 996 448 984',light,2.65);
  line('M198 990Q227 999 254 985M365 972L386 977Q400 984 409 989',edge,1.38,.82,[2,2.8]);
  line('M207 949L238 942L252 967M412 955L388 943L384 965L412 978',edge,1.4,.48);
  fill('M210 925L209 960L216 947L223 960L246 949L227 950Z M376 939L380 953L394 959L387 969L397 973L393 949Z','#88749455');
  if(theme)for(const [x,y] of [[219,874],[229,859],[397,871],[386,854]])star(x,y,6,'#7095d1');
}
function loafers(c,color,theme){
  const h=color||'#8f2d51',edge=tint(h,-.73),{fill,line,gradient,silk,oval,stud}=studio(c);
  heel(c,theme?'#713548':'#3c2536',false);
  const a='M201 931Q228 946 251 931L249 956Q260 974 255 1000Q233 1009 196 1001Q190 974 201 955Z';
  const b='M359 929Q380 941 411 931L420 950L435 955Q456 969 458 990Q445 1002 408 993L386 980L363 983Z';
  fill(a,silk(194,976,257,972,h,.47),edge,1.74);
  fill(b,silk(359,965,456,947,h,.43),edge,1.74);
  const vamp='M203 985Q203 973 211 964L210 952Q225 942 241 951L243 967Q251 975 248 986Q227 993 203 985Z M375 953L400 939L420 950Q449 960 450 977Q428 987 394 969Z';
  fill(vamp,gradient(210,952,215,990,h,tint(h,.26),h,tint(h,-.33),h),edge,2.3);
  line(vamp,'#fff3e5',.88,.69,[3,2.3]);
  line('M201 994Q229 1001 253 994M365 976Q382 970 403 984Q424 996 455 984',brass,2.1);
  line('M199 977L211 956M238 959Q249 967 251 982M368 952L382 956L407 974Q424 983 443 979',light,1.56,.58);
  line('M378 951L398 937L411 946M202 937Q226 948 250 936',edge,2.15,.65);
  const link=gradient(219,952,225,967,brass,light,'#ae6935',brass);
  for(const [x,y,angle] of [[226,961,-.08],[404,957,-.51]]){
    c.save();c.translate(x,y);c.rotate(angle);
    line('M-21 1L20 1',edge,8);line('M-21 0L20 0',link,4);
    for(const i of [-12,12]){
      oval(i,.75,5.6,5.8,'#3212227a',brass,2.5);stud(i*1.54,0,2.4,brass);
    }
    const count=theme?6:4;
    for(let i=0;i<count;i++){
      c.rotate(2*Math.PI/count);
      fill(theme?'M0 3Q-18 -10 -6 -15Q7 -18 6 -10Z':'M0 3Q-13 -7 -4 -10Q6 -10 4 -3Z',
        gradient(-6,-13,4,-2,'#ffe3d8','#e69d9d','#a9355c'),edge,1);
    }
    stud(0,0,4.7,brass);
    if(theme){
      fill('M-9 4L-3 3L-6 22L-15 18Z M5 6L9 3L19 16L10 20Z',silk(-12,14,9,9,h,.66),edge);
      line('M-13 15L-7 18M11 16L16 14',brass,1.5);
    }
    c.restore();
  }
}
function midnight(c,color,theme){
  const h=color||'#243568',edge=tint(h,-.81),{fill,line,silk,gradient,stud,star}=studio(c);
  heel(c,'#24233c',false);
  const fore='M200 870L249 864L260 881L249 934L255 966Q260 980 256 996Q230 1014 195 1000Q190 976 198 958L205 934Z';
  const side='M355 868L379 854L414 865L407 925L414 942Q425 959 444 963Q465 973 457 990Q435 1006 401 988L387 982L362 983L365 924Z';
  fill(fore,silk(193,933,257,942,h,.36),edge,1.75);
  fill(side,silk(353,933,429,922,h,.34),edge,1.75);
  fill('M204 895L243 912L213 917L226 926L208 941L217 941L202 968L205 941Z M360 902L391 914L368 921L392 934L368 944L392 951L366 966Z','#0e0e325c');
  const bands='M199 868L239 856L260 873L250 908L226 891L205 897Z M352 880L360 861L388 853L415 866L410 895L397 882L360 902Z';
  fill(bands,gradient(209,858,215,905,tint(h,.42),h,tint(h,-.38)),edge,1.8);
  line('M202 871L226 886L256 874M355 876L386 868L413 868',brass,2.6);
  line('M209 970Q226 958 245 969L235 948L224 958L212 945M377 913L382 947L415 966L410 956L439 965','#e9b85e',1.25);
  for(const [x,y,r] of [[226,884,9],[394,872,10],[209,969,4],[235,949,5],[224,958,3],[382,947,4],[413,965,4],[377,914,5]]){
    star(x,y,r+2,edge);star(x,y,r,brass);stud(x,y,r*.32,brass);
  }
  const zip='M383 886Q382 925 398 959';
  line(zip,edge,5.8);line(zip,silver,2.45,.87,[1.5,1.8]);
  line('M383 884L387 900',ink,6.5);line('M383 884L387 900',brass,4);
  stud(383,884,3.1,brass);
  // Recessed counter seam, piping and a small constellation across the vamp.
  line('M205 906L209 938Q205 965 198 976M246 924L243 943L252 962M370 901L371 953L400 976',
    edge,2.4);
  line('M206 907L210 938L204 965M244 926L243 940L250 956M374 896L375 951L403 975',
    '#c9bcd6',1.1,.76,[3,2]);
  line('M199 990Q219 973 252 987M408 972Q413 963 422 959M376 924L391 920',light,1.8,.44);
  fill('M232 905L221 939L227 944L221 953L236 943L231 935L242 918Z M398 919L383 936L406 935L394 939L412 949Z M425 983Q452 984 450 975Q433 980 421 971Z','#c0dfff2b');
  line('M197 994Q224 1005 255 991M367 978Q383 972 404 984Q426 996 454 984',brass,1.65);
  if(theme){
    for(const [x,y,k] of [[205,881,-1],[407,873,1]]){
      c.save();c.translate(x,y);c.scale(k,1);
      fill('M-4 14L14 -35L17 -15L31 -19L21 1L26 9L7 21Z',silk(-4,9,25,-9,h),brass);
      line('M-3 14L13 -17L12 -1L26 -14L10 8',silver,1.45);
      star(3,9,12,light);stud(1,9,4,brass);c.restore();
    }
  }
}
const shoes={
  'ice-crystal':{paint:ice,bounds:[180,742,285,287],rim:[790,242,386]},
  'deep-sea':{paint:deck,bounds:[188,913,274,114]},
  'prism-light':{paint:platforms,bounds:[165,891,306,137]},
  'night-sky':{paint:midnight,bounds:[166,830,302,197],rim:[872,231,386]},
  'rose-silk':{paint:loafers,bounds:[187,919,278,108]}
};
// Some of the older cropped trouser plates end just above a low-cut
// vamp. Only the inside of the opening can show through that gap.
// This pass sits behind the legs and is never present on a shoe card.
function lining(c,color,skin,card){
  if(card)return;
  const {fill,silk}=studio(c);
  const h=color||'#55435b';
  fill('M207 919L240 920L243 949H206Z',silk(206,936,243,936,h),ink);
  fill('M368 920H403L406 948H367Z',silk(368,936,406,936,h),ink);
}
export function mensFootwear(item){
  const style=shoes[item.edition];
  if(!style){
    const fit=shoeCut(item);
    if(!fit)return null;
    const {cut}=fit;
    if(fit.family==='boots')return bootFootwear(cut,item);
    const sneaker=sportFootwear(cut,item);
    if(sneaker)return sneaker;
    const dress=dressFootwear(cut,item);
    return {...dress,back:lining};
  }
  const {paint,bounds,rim}=style;
  const back=paint===loafers||paint===deck?lining:undefined;
  return {bounds,rim,back,draw(c,color){paint(c,color,!!item.regular);}};
}
