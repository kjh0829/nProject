// Shoe plates in the studio camera. The turned foot shows its outer counter
// and a foreshortened row of eyelets; the front foot shows the tongue.
const ink='#241931', light='#fff7e8', brass='#ffdc94';

function canvas({fill,line,detail},trimmed){
 // The canvas and its laces share a dye. Recess the tongue and pick out the
 // actual crossing cords so both the undyed ivory and dark colours read.
 fill('M211 960Q223 956 234 960L238 990Q226 986 214 991Z M397 954L404 952Q418 961 448 976L442 981Z',ink,.23);
 line('M210 959L213 990M235 960L239 990M397 955Q424 972 440 981',ink,.38,1.3);
 const lace='M213 964L236 972L214 980L237 988M234 964L214 972L236 980L215 988 M403 955L416 958L411 963L428 965L423 970L440 971L436 977L446 977';
 line(lace,ink,.38,3.9);
 line(lace,light,trimmed?.64:.94,2.1);
 if(!trimmed){
  const bow='M223 963C212 952 203 962 223 963C234 951 243 961 223 963 M410 956C407 946 391 951 410 956C412 946 423 957 410 956';
  line(bow,ink,.43,3.8);
  line(bow,light,.95,2.1);
 }
 if(detail){
  const eyes='M212 964L215 989M235 964L237 989M402 956L436 977';
  line(eyes,ink,.7*detail,2.8,[.3,7.7]);
  line(eyes,brass,.96*detail,1.5,[.3,7.7]);
 }
 fill('M359 944Q378 950 382 970L393 996L356 994Q372 976 359 944Z',ink,.13);
 line('M358 979Q371 972 380 977L398 995 M199 992Q220 1004 244 992 M409 986Q432 988 449 991',ink,.38,1.5);
 if(detail)line('M358 982Q371 975 378 980L393 995 M200 994Q220 1007 243 995',light,.85*detail,1,[2,2]);
}

function runners(tools,key,trimmed){
 const {fill,line,gleam,detail}=tools;
 if(key==='shoes-canvas')canvas(tools,trimmed);
 else{
  // The painted high-tops have a thick rubber wedge at the heel.
  fill('M357 992Q359 978 363 975Q376 978 384 997Z M193 977Q195 998 214 1009L199 1006Z',ink,.17);
  gleam('M360 994L364 976L376 979L370 996Z',356,984,375,986,.4);
 }
 // Follow the rubber edge below the existing illustrations. The hiking
 // sole is not smooth; let its moulded tread interrupt the reflected light.
 const trail=key==='shoes-forest';
 fill('M193 1003Q222 1015 253 1004L243 1021H196Z M355 994Q398 1004 457 996L448 1013H356Z',ink,.22);
 const welt='M196 1005Q220 1014 250 1007M357 995Q393 1001 453 998';
 line(welt,light,trail?.24:.47,1.6,trail?[5,4]:[]);
 if(detail)line('M200 1012Q222 1017 245 1013M361 1000Q402 1006 448 1003',ink,.37*detail,1.3,[2.5,2]);
 gleam('M199 992Q216 982 241 993L226 998Z M415 986Q428 980 448 989L435 989Z',214,980,217,1001,.36);
}

function heeledBoots({fill,line,gleam,detail},cherry){
 // Turn the block heel under the arch, leaving the cut-out transparent.
 fill('M367 978Q372 981 383 987L383 1006L372 1005Z M191 985Q195 1001 224 1012L202 1017Z',ink,.28);
 gleam('M359 976L368 980L366 1001H361Z',357,983,369,983,.44);
 line('M198 1004Q216 1016 245 1011 M360 1000L376 1001 M387 993Q404 1004 450 1000',light,.39,1.35);
 if(cherry){
  const strap='M202 917Q215 915 233 906 M379 911Q390 915 406 918';
  line(strap,ink,.46,1.9);
  if(detail)line(strap,brass,.85*detail,1,[2,2.5]);
  line('M197 921L196 911L203 912L203 921Z M370 913L372 905L380 907L378 916Z',brass,.84,1.4);
 }else{
  const rays='M203 912L223 924 M201 939L220 932 M363 906L393 918 M374 934L394 923';
  line(rays,ink,.4,3);
  line(rays,brass,.88,1.6);
  line('M226 934L225 946 M405 926L412 940',brass,.82,1.4);
  line('M226 928L228 926 M400 918L402 921 M224 951L225 954 M414 945L415 948',light,.86,1.5);
 }
}

// The low top keeps a dry canvas quarter and smooth vulcanised rubber.
// Confine the short woven strokes to the panels outside the gold eyelets.
function canvasQuarters({c,line,fill,gleam,detail}){
 const cloth='M202 942L210 944Q205 963 210 979L200 987Z M241 945Q243 970 246 979L254 987L248 949Z M363 944L370 945Q375 962 381 972L371 969Z M403 945Q409 966 431 977L420 963Z M205 988Q227 979 247 988L245 995Q226 999 207 995Z M391 980Q411 974 437 981L441 987Q411 988 392 986Z';
 fill(cloth,'#c9ddff',.055);
 if(detail){
  c.save();
  c.clip(new Path2D(cloth));
  for(let j=0;j<20;j++){
   line('M193 955L260 933 M354 954L452 934',light,.115*detail,.81,[1.2,1.6]);
   line('M193 956L260 934 M354 955L452 935',ink,.09*detail,.7);
   c.translate(j%2?-.95:.95,2.5);
  }
  c.restore();
 }
 gleam('M205 988Q224 981 246 989L239 993Q217 990 205 995Z',210,980,217,997,.18);
 gleam('M385 981Q404 974 438 982L421 985Q399 980 385 985Z',399,975,402,987,.19);
 line('M205 990Q226 979 248 990 M386 983Q408 974 439 983',light,.49*detail,1,[1.7,2.15]);
 // A narrow ridged wall below the foxing, following the rolled sole.
 c.save();c.lineCap='butt';
 line('M205 1008Q228 1011 248 1008 M377 997Q406 1003 445 1000',ink,.27*detail,2,[1.1,2.2]);
 c.restore();
 line('M203 937Q222 942 243 938 M365 936Q383 941 404 940',light,.37,1.17);
}

function bootLeather({line,fill,gleam,detail}){
 // Padded opening and two compression folds where the shaft meets the
 // tongue. The planted foot bends towards the right, away from the key.
 fill('M201 915Q225 920 248 915L245 924Q227 917 202 921Z M363 914Q380 920 410 917L407 924Q384 922 364 919Z',ink,.38);
 line('M202 910Q226 915 245 910 M364 909Q383 914 406 913',light,.49,1.2);
 gleam('M206 918L211 919L209 936L205 942Z',205,916,211,921,.4);
 gleam('M367 917L371 918L372 934L367 939Z',365,916,374,920,.35);
 gleam('M378 919L389 920L400 946L390 942L385 932Z',378,917,382,947,.19);
 fill('M242 918Q237 937 230 943L234 942L241 933L245 946L248 918Z M402 920L396 932L400 931Q395 939 390 943L398 940L406 948L409 921Z',ink,.27);
 fill('M202 941Q209 946 231 941Q217 946 206 945L215 948Q202 946 202 941Z M365 939Q373 944 393 939Q381 945 367 943L376 947L368 945Z',ink,.38);
 line('M206 940Q212 943 223 941 M369 939Q375 942 386 939',light,.34,1.3);
 line('M205 915Q227 918 244 915 M366 914Q384 918 405 917',light,.36*detail,.97,[1.6,2.05]);
 line('M245 954Q245 963 249 972 M405 952Q409 960 419 966', '#c0cdec',.3,1.06);
}

function apronLeather({line,fill,gleam,detail}){
 // Polished raised seam around the bit. The right saddle foreshortens
 // round the instep. Keep the original studs and their gold connecting bar.
 line('M204 936Q223 942 245 937 M366 936Q381 940 405 940',light,.5,1.26);
 fill('M205 944Q220 949 246 943L243 954L232 950L219 950Z M364 943Q390 950 407 944L407 952Q384 946 372 953Z',ink,.28);
 gleam('M207 945Q214 948 233 948L218 951L208 957Z M369 945Q385 948 392 946L380 950L374 956Z',0,942,0,955,.41);
 gleam('M212 966Q219 952 237 963L235 966Q220 964 212 968Z M375 965Q380 952 391 958L402 965Q385 961 375 965Z',0,954,0,970,.31);
 fill('M211 974L225 977L239 973L237 979L223 981L212 980Z M375 972L391 975L409 971L415 976Q390 973 379 976Z',ink,.32);
 line('M211 973L215 978Q226 981 238 978 M376 971Q385 978 410 975',light,.54*detail,1,[1.4,2]);
 line('M205 963L205 958Q205 950 209 947 M367 965Q366 954 369 949',light,.53,1.08);
}

function tallLeather({line,fill,gleam,detail},winter){
 // The two shafts have different axes, as does the light reflected along
 // each. Leave the existing buttons, pearls, and the rim piping exposed.
 if(winter){
  fill('M209 853Q238 862 268 852L264 860L255 859L244 863L211 858Z M355 850Q391 861 417 851L416 859Q386 865 357 856Z',ink,.27);
  gleam('M225 860Q214 894 215 913L225 903L235 860Z M368 859L370 913L379 918L380 862Z',0,845,0,904,.31);
  fill('M249 864Q248 889 236 909L247 901L242 920L251 914L266 859Z M403 862L398 889L403 885L400 910L411 915L418 859Z',ink,.17);
  line('M211 873Q235 880 254 871 M361 872Q386 879 411 872',ink,.32*detail,1.48,[2.4,2.6]);
  line('M212 875Q235 882 254 873 M361 874Q386 881 411 874',light,.87*detail,1.2,[2.4,2.6]);
 }else{
  fill('M220 810Q250 815 278 804L274 817L260 816L226 820Z M356 804Q384 815 416 810L415 817L389 816L358 813Z',ink,.62);
  gleam('M241 813Q250 813 254 817Q235 851 225 889L218 909Q226 859 241 813Z',240,798,228,908,.24);
  gleam('M365 813Q373 817 381 816Q373 840 375 885L368 908Q372 858 365 813Z',370,800,370,898,.2);
  line('M242 820Q232 846 227 864 M369 821Q372 836 371 860',light,.23,1.1);
  line('M265 831L251 863 M409 832L407 867','#c9dafe',.17,1.4);
  line('M224 806Q242 811 259 807 M363 804Q382 810 400 808',light,.55*detail,1.1,[2.6,2.6]);
 }
 // Fold over the inner ankle, just above the strap.
 fill('M202 913Q222 923 245 910L238 917L223 920L204 918Z M363 913Q383 925 409 913Q398 925 373 920Z',ink,winter?.16:.49);
 gleam('M204 911Q223 918 240 911Q228 919 207 915Z M366 913Q384 918 405 912Q383 921 370 917Z',0,904,0,924,.29);
 line('M205 934Q212 938 228 937 M366 933Q378 938 391 936',light,.22,1.25);
}

function themedShoes(tools,key){
 const {line,fill,gleam,detail}=tools;
 const kind=key.slice('look-boot-'.length);
 if(kind==='guard'||kind==='winter')tallLeather(tools,kind==='winter');
 if(kind==='dance'||kind==='hike'){
  const hike=kind==='hike';
  const sides=hike?'M210 915L210 939 M240 916L240 939 M371 916L371 940 M401 916L401 940':'M213 882Q209 903 209 931 M244 882Q240 902 240 931 M371 882L371 930 M401 882L401 932';
  line(sides,ink,.39,2.3);
  line(sides,light,.65*detail,1.05,[2,2.5]);
  if(hike)gleam('M205 916L210 917L208 938L203 943Z M367 915L370 916L370 941L365 938Z',0,912,0,942,.28);
  else gleam('M208 882L212 882Q207 909 207 941L202 937Z M365 881L370 880L368 938L363 943Z',0,876,0,930,.64);
 }
 if(['strap','buckle','star','guard','winter','hike'].includes(kind)){
  gleam('M221 949Q230 949 244 944L242 949L222 954Z M366 944Q380 949 389 949L389 955L368 950Z',0,942,0,955,.31);
  line('M222 954Q235 953 245 949 M366 950Q375 954 388 954',light,.53*detail,1,[2,2.3]);
 }
 if(kind==='lace'||kind==='petal'||kind==='dance'){
  // The winter-white bow turns under itself at the lower edge.
  line('M215 957L220 959 M232 960L237 957 M380 957L386 959 M398 960L403 957',ink,.31,1.54);
  line('M214 952L218 953 M234 953L237 952 M380 952L384 953 M400 953L403 952',light,.83,1.19);
 }else if(kind==='wing'){
  line('M198 946L206 953 M413 946L405 953 M204 966L207 968 M407 966L404 968',light,.86,1.2);
  line('M199 950L204 955 M412 949L407 954',ink,.3,1.36);
 }
}

function mensShoes(tools,key){
 const {fill,line,gleam,detail}=tools;
 const low=key==='mens-kicks0', loafer=key==='mens-kicks2';
 if(low)canvasQuarters(tools);
 else if(loafer)apronLeather(tools);
 else bootLeather(tools);
 // Model the turn from the toe into the welt. A rubber foxing band on
 // the low tops, a fine recessed stitch on leather.
 fill('M198 978Q205 994 221 998L200 996Q201 1009 209 1015H197Z M244 979Q249 992 255 995L255 1015L243 1015Q253 1001 244 979Z M368 968Q377 984 396 991L376 988Q377 998 389 1006H365Z M424 990Q445 990 451 985V1011H434Q448 1003 445 992Z',ink,.19);
 const welt='M200 997Q227 1002.6 254 997 M373 988Q410 994 449 990';
 line(welt,ink,.66,2.15);
 line('M201 999Q227 1005 252 999 M375 990Q411 996 448 992',light,low?.74:.41,1.2,low?[]:[1.9,2.6]);
 gleam('M202 1003L250 1007L240 1010H209Z M377 994L445 997L420 1001H380Z',215,991,223,1022,low?.26:.13);
 if(loafer){
  // Return the raised apron around the bit. Keep its foreshortened
  // side on the same slant as the turned quarter in the studio plate.
  line('M210 973Q226 978 240 972 M373 970Q395 975 412 968',ink,.49,1.9);
  line('M212 961Q221 950 233 958L238 968 M373 956Q382 949 395 956L409 966',light,.28,1.35);
  line('M217 971L219 972M232 971L234 970 M390 968L393 968M404 968L407 967',light,.74,1.35);
 }else{
  // Sink the lace facings into the quarters, then follow the seam into
  // the heel. Avoid adding another row of laces over the rendered ones.
  const quarters='M211 946Q205 965 211 980L202 987 M239 946Q239 969 245 981L251 987 M371 946Q375 960 386 975L377 978 M402 946Q406 965 421 973L441 982';
  line(quarters,ink,.52,2.3);
  if(detail)line(quarters,light,.68*detail,1,[2.5,2.6]);
  gleam('M202 949L207 952L205 975L200 983Z M421 967L446 981L423 976Z',201,948,206,985,.38);
 }
}

export function shoeDetails(tools,key,item){
 const {c}=tools;
 c.save();c.translate(-145,-230);
 if(key.startsWith('mens-kicks'))mensShoes(tools,key);
 else if(key.startsWith('look-boot-'))themedShoes(tools,key);
 else if(key==='shoes-red'||key==='shoes-star')heeledBoots(tools,key==='shoes-red');
 else if(key.startsWith('shoes-'))runners(tools,key,item.regular);
 c.restore();
}
