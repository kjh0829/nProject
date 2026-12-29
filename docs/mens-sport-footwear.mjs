import {tint,light,ink,silver,brass} from './mens-pigment.mjs';
import {cream,tan,coal,porcelain,cobbler} from './mens-footcraft.mjs';

// The left last is seen head-on through the vamp. The right foot shows
// the moulded sidewall, instep and heel in three-quarter profile.
function trainers(c,h,cut,theme){
  const {fill,line,oval,silk,gradient,local,cord,band,lace,stud,star,seam,lit,shade}=cobbler(c,h);
  const edge=tint(h,-.75);
  const low='M197 944L199 924Q200 915 211 925Q225 932 240 924Q252 916 253 932L253 955Q261 979 256 999Q228 1014 192 999Q188 978 197 944Z M357 970L359 930Q360 918 366 921Q381 934 401 921Q410 917 410 927L415 942Q423 958 442 965Q457 971 456 988Q421 1000 388 989L357 983Z';
  const lowTongue='M207 967L209 927Q208 914 222 914Q238 912 239 927L240 967Z M397 949L388 929Q386 915 400 911Q409 908 416 928L431 952Z';
  const toe='M193 985Q199 964 225 968Q252 967 257 988L257 1001Q223 1013 191 1000Z M423 992Q423 977 441 966Q461 970 456 991Q442 995 423 992Z';
  function upper(path=low,hue=h){
    for(const [i,p] of path.split(' M').entries()){
      fill(i?'M'+p:p,i?silk(360,971,449,941,hue,.34):silk(191,978,259,981,hue,.34),tint(hue,-.73),1.8);
    }
  }
  function rubber(path,color){
    fill(path,gradient(0,974,0,1018,tint(color,-.47),color,tint(color,.34),color,tint(color,-.19)),tint(color,-.78),1.9);
  }
  function foxing(color=cream){
    rubber('M191 992Q218 1007 257 993L258 1009C253 1023 193 1023 191 1009Z M357 971Q371 969 393 979Q424 990 456 978L458 993Q458 1005 423 1006L366 999Q354 998 357 971Z',color);
    line('M193 995Q221 1008 256 996M359 974Q379 975 394 982Q428 992 455 982',light,1.5);
    line('M193 1008Q223 1022 256 1008M358 988Q384 994 411 998Q445 1001 456 992',edge,2);
  }
  function piping(){
    cord('M200 931Q208 949 221 956Q247 950 252 932M362 929Q391 947 402 924',cream,4);
  }
  if(cut==='velcro'){
    const face=theme?h:porcelain;
    upper(low,face);upper(lowTongue,face);
    line('M197 980L205 936M251 979L243 932M369 926Q378 952 406 970L403 982',shade,1.6);
    line('M199 981L207 936M249 979L241 932M370 929Q381 951 408 969L405 982',light,1.2,.95,[2,2]);
    upper(toe,porcelain);
    for(let j=-2;j<=2;j++)line('M'+(224+6*j)+' 970Q'+(223+9*j)+' 976 '+(223+11*j)+' 996','#ab8376',1,.59);
    band(223,940,59,18,-.04);band(223,962,51,15,-.07);
    band(405,939,45,18,-.28);band(418,956,42,15,-.35);
    if(theme){
      for(const [x,y,a] of [[198,964,-1.24],[374,961,-.3]]){
        local(x,y,a,()=>{
          fill('M-16 5A16 16 0 0 1 16 5Z',silk(-16,2,16,0,h,.52),cream,2.1);
          line('M0 4V-10M0 4L-11 -5M0 4L11 -5',cream,2);
        });
      }
    }
    foxing(theme?cream:tan);
    for(const [a,b,y] of [[194,256,999],[360,455,980]]){
      for(let x=a;x<b;x+=3.3){
        const t=(x-a)/(b-a),v=y+(a===194?6*t*(1-t)*4:13*t+3.3*Math.sin(3.9*t));
        line('M'+x+' '+v+'v6',shade,1,.44);
        line('M'+(x+1)+' '+v+'v6',light,.9,.72);
      }
    }
    line('M203 945Q221 938 246 943M405 947L423 942',shade,2,.6);
    return;
  }
  if(cut==='wedge'){
    // Low rear prism cut away at the waist, tapering to a narrow toe.
    const sole='M192 982L224 995L257 981L261 1004L230 1019L208 1017L188 1004Z M356 961L410 979L461 978L459 994L442 1004L408 1005L391 996L380 995L376 1003L355 1000L350 976Z';
    rubber(sole,h);
    c.save();c.clip(new Path2D(sole));
    for(const [start,end] of [[186,261],[346,466]]){
      const slope=start===186?0:.14;
      for(let x=start;x<end;x+=22){
        const y=(start===186?989:963)+(x-start)*slope;
        fill('M'+x+' '+y+'l22 3 -11 25Z',gradient(x,y,x+20,y+15,shade,h,light),lit,1.2);
        fill('M'+x+' '+y+'l11 28 -19 12Z',gradient(x,y,x+8,y+34,light,h,shade),light,.9);
      }
    }
    c.restore();
    upper('M193 987L197 943L193 912L219 922L254 903L250 940L257 984L224 1007Z M356 966L351 901L381 925L410 897L419 938L461 980L414 989Z');
    fill('M202 941L222 884L241 938L224 992Z M388 929L412 887L423 939L450 976L406 955Z',silk(206,940,225,936,h),edge,2);
    fill('M193 986L234 942L219 974L225 985L207 980Z M359 910L419 954L390 949L420 982L377 956Z',cream,edge,1.7);
    for(const [x,y,a] of [[225,949,-.34],[406,942,.28]]){
      local(x,y,a,()=>{
        fill('M-34 -7Q-23 -18 0 -15L33 -8L27 14L-31 7Z',gradient(-29,0,24,-1,h,light,h,shade,lit),edge,2);
        line('M-32 -7Q-20 -16 -1 -13L31 -7',light,1.6);
        if(theme)fill('M-12 0L-4 -27L15 -5L3 16Z',gradient(-7,-13,13,4,h,light,shade),silver,2);
      });
    }
    line('M190 986L224 1008L258 985M355 966L414 990L460 981',light,2);
    return;
  }
  if(cut==='reef'){
    const mesh=theme?h:'#236886',foam=theme?h:'#58bdc1';
    const neoprene='M194 980Q202 961 202 941L202 897Q224 903 246 896L246 941Q258 971 256 992Q257 1007 224 1009Q189 1005 194 980Z M359 973Q369 947 363 902Q383 904 405 893L407 925Q422 960 452 968Q470 978 457 996Q439 1011 405 991Q384 981 368 991Q352 988 359 973Z';
    for(const [x,y,k] of [[203,918,-1],[364,918,-1]]){
      local(x,y,0,()=>{
        fill('M0 12Q-18 -42 -4 -41Q4 -41 6 0Z',silk(-10,0,5,0,h),edge);
        line('M-5 -34L-3 -12',lit,1.5);
      },-k);
    }
    upper(neoprene,mesh);
    c.save();c.clip(new Path2D(neoprene));
    for(let j=0;j<7;j++)line('M188 '+(933+j*9)+'l80 6M352 '+(927+j*9)+'l108 28',light,2,.41,[1.1,3.2]);
    for(let x of [203,365])for(let k=0;k<10;k++)line('M'+(x+k*4.3)+' 892l1 38',foam,1.6,.71);
    c.restore();
    const cage='M199 949Q203 939 218 944Q255 964 255 995M192 993Q196 970 223 964Q248 957 248 939M197 985Q223 967 253 985M358 971C354 943 383 924 402 940C415 953 398 977 386 960C361 922 353 984 375 975C398 965 391 932 431 960L449 975M418 953Q400 979 426 995';
    line(cage,ink,11);line(cage,h,8.6);line(cage,lit,2,.89);
    line('M200 929Q224 936 247 928M363 930Q389 933 403 921',light,1.65,.7,[1,2]);
    line('M198 967Q200 948 219 952M242 959Q239 967 225 967M359 968Q363 947 379 940M399 948Q418 931 446 974',light,1.46,.85);
    rubber('M190 990Q225 1010 258 990L257 1004Q251 1015 245 1011Q220 1025 202 1011Q189 1015 190 990Z M354 974Q370 962 389 974T428 984Q456 992 463 980Q469 1002 443 1005Q427 1007 402 993C387 986 382 1007 359 994Z',foam);
    cord('M192 999Q224 1018 255 999M358 982Q373 975 388 982Q428 1003 460 991',theme?light:lit,2.5);
    if(theme){
      const branches='M200 964Q187 946 189 920M188 935L179 926M193 948L203 928M363 969Q352 955 350 930M351 946L341 937M359 957L366 936';
      cord(branches,h,5.5);
    }
    return;
  }
  if(cut==='wing'){
    upper('M193 983L194 930L210 918L246 920L254 938L260 989Q241 1010 197 1001Z M353 972L357 914Q375 920 403 915L421 946Q430 956 449 965Q463 972 464 982Q433 1002 412 988L386 980Z');
    upper(lowTongue);
    rubber('M190 981Q206 1008 259 982L260 1000Q257 1019 224 1019C184 1019 189 998 190 981Z M350 964Q357 976 390 970Q412 972 424 983Q443 987 465 976Q462 1002 437 1004Q413 1004 396 995C371 983 351 1015 350 964Z',porcelain);
    line('M193 1002Q213 1026 256 1005M352 984Q358 996 375 990T414 996Q442 1006 461 987',shade,4);
    fill('M197 983Q221 957 207 950L224 971L247 943L244 961L258 986L226 976Z M363 961C401 966 387 933 415 958L391 952L406 966Q422 950 457 973L426 967L403 978Z',porcelain,edge);
    line('M203 980Q224 960 248 979M363 959Q394 941 403 965Q441 952 459 970',shade,1.4,.94,[2,1.7]);
    line('M196 974Q207 965 202 950M200 986Q224 997 250 984M394 961Q417 929 422 950',lit,1.8);
    lace(223,928,4,9,14,0);lace(403,928,4,8,12,4);
    for(const [x,y,k] of [[201,966,-1],[378,965,-1]]){
      local(x,y,0,()=>{
        fill('M-6 0Q-4 -26 16 -42Q31 -57 36 -75Q42 -52 28 -38L44 -50Q48 -32 30 -22L42 -27Q38 -10 15 -9Z',gradient(0,0,25,-65,lit,light,cream,light),edge,1.8);
        line('M-4 -1Q5 -29 30 -39M1 -6Q13 -20 33 -24',tint(h,-.35),1.5);
        fill('M-4 -4Q-2 -31 19 -44Q5 -19 -4 -4Z M3 -11Q17 -29 42 -44Q22 -23 3 -11Z',tint(h,.49),null,1,.6);
        line('M1 -13Q16 -39 27 -49M10 -12L31 -20',light,2.1);
        if(theme){
          fill('M10 -16Q20 -37 50 -31L37 -19L51 -18Q35 -5 9 -9Z',silk(7,0,52,-4,h,.5),edge);
          star(8,-17,11,brass);
        }
      },k);
    }
    return;
  }
  upper();
  if(cut==='slipon'){
    fill('M198 922L220 939L252 922L241 968L221 979L204 959Z M362 924L403 932L421 955L391 967Z',silk(218,917,224,960,coal),seam);
    upper('M194 986L196 934L222 962L252 935L257 993L229 1008L194 1000Z M359 968L361 922L392 956L415 937L431 960Q456 963 456 989L421 997Z');
    cord('M196 933L222 961L252 934M362 924L392 956L416 938',cream,3);
    line('M197 945L222 969L249 945M365 934L392 963L416 945',lit,1.7,.91,[2,2]);
    line('M196 978Q221 993 246 968M371 960Q392 976 421 965',light,2,.43);
    if(theme){
      fill('M191 944L222 970L253 945L257 961L222 986L189 959Z M353 938L392 966L417 947L423 956L398 979L352 954Z',silk(200,948,245,948,h,.51),lit);
      line('M197 951L221 976L248 953M360 948L396 973L417 956',light,1.5,.83,[3,3]);
    }
    rubber('M192 995Q226 1009 258 994Q262 1018 225 1018Q186 1018 192 995Z M356 980L401 987Q441 994 458 981Q458 1009 413 1003L363 995Q355 995 356 980Z',cream);
    return;
  }
  upper(lowTongue);
  if(cut==='swell'){
    line('M216 950L213 931M394 930L401 943',lit,2.2);
    line('M200 969Q222 957 248 969M366 931Q391 964 406 949',shade,1.8,.95,[2,3]);
    const water='M190 984Q204 971 224 985Q242 997 259 978L257 1001Q246 1015 224 1002Q207 993 191 1004Z M356 968C381 926 416 995 455 972Q447 994 427 989C403 983 384 957 356 989Z';
    fill(water,gradient(0,956,0,1008,light,lit,porcelain,h),edge);
    cord('M197 956Q218 936 250 954M365 944Q381 953 397 939Q410 931 419 939',cream,8);
    rubber('M191 1003Q212 989 227 1001Q244 1011 256 995Q245 1025 223 1015Q195 1021 191 1003Z M356 981Q368 960 397 978Q443 1001 457 978Q456 1010 417 999C367 972 366 1013 356 981Z',porcelain);
    if(theme)for(const [x,y] of [[200,960],[379,957]]){
      local(x,y,-.48,()=>{
        fill('M0 9Q-27 -6 -17 -20Q-10 -27 -7 -22Q0 -31 8 -24Q25 -23 15 -5Z',silk(-17,0,19,0,h,.79),brass,1.7);
        line('M0 7L-13 -18M0 7V-24M0 7L11 -17',light,1.8);
        stud(0,6,5,porcelain);
      });
    }
    return;
  }
  if(cut==='cap'){
    const guard='M189 993Q190 950 226 950Q257 950 260 997L259 1007Q225 1029 189 1008Z M400 989Q418 940 442 960Q464 964 465 993Q449 1014 401 1000Z';
    rubber(guard,cream);
    line('M198 984Q221 951 249 979M412 985Q436 955 456 976',tan,2,.61,[2,2]);
    band(224,933,55,20,-.04);band(402,935,49,21,-.31);
    if(theme){
      band(224,959,69,12,.08);band(422,956,53,12,-.33);
      stud(196,958,6,brass);stud(402,961,6,brass);
    }
    rubber('M188 991Q221 1005 260 990V1009Q226 1029 188 1008Z M356 971L398 979Q437 995 465 981V996Q445 1013 413 1004L355 996Z',tan);
    line('M191 1000Q225 1013 257 998M358 984Q445 1009 463 989',light,2.2);
    return;
  }
  if(cut==='canvas'){
    piping();upper(toe,porcelain);
    lace(224,931,5,8,16,0);lace(400,928,5,8,14,5);
    line('M198 955L197 977M250 953L253 978M378 939L402 978',light,1.75,.8,[3,2]);
    if(theme){
      cord('M202 931Q184 916 186 933Q194 947 215 931Q187 955 195 966M389 934Q351 912 359 934Q365 946 399 936L371 964',cream,3.5);
      stud(212,932,5,brass);stud(396,936,5,brass);
    }
    foxing();
    return;
  }
  // Classic tennis last: broad flat tongue, striped quarters, perforated toe.
  fill('M194 983Q208 953 204 938L225 973L244 938Q240 956 256 978Q220 962 194 983Z M365 933L406 973L391 971L360 952Z M388 940L416 968L409 969Z',cream,seam);
  lace(224,932,3,11,13,0,lit,3.9);lace(404,928,3,10,12,4,lit,3.9);
  for(let j=0;j<2;j++)for(let i=-2;i<=2;i++){
    oval(224+i*6,978+6*j+i*i,1.4,1.5,shade);oval(438+i*4,972+j*5+i,1.2,1.3,shade);
  }
  foxing(porcelain);
}
const sportCuts={
  court:910,canvas:909,velcro:908,wedge:880,reef:873,wing:887,slipon:915,swell:907,cap:907
};
export function sportFootwear(cut,item){
  const y=sportCuts[cut];
  if(!y)return;
  return {bounds:[cut==='wing'?144:173,y,cut==='wing'?327:298,1026-y],
    draw(c,color){trainers(c,color||item.color,cut,!!item.regular)}};
}
