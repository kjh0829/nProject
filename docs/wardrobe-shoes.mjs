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

function mensShoes({fill,line,gleam,detail},key){
 const low=key==='mens-kicks0', loafer=key==='mens-kicks2';
 // Model the turn from the toe into the welt. A rubber foxing band on
 // the low tops, a fine recessed stitch on leather.
 fill('M195 980Q206 998 223 998L199 1001Q200 1011 206 1016H193Z M246 979Q252 994 258 995L257 1015L241 1015Q259 1000 246 979Z M367 969Q381 986 396 989L380 990Q378 996 388 1006H366Z M423 988Q447 987 457 984V1011H434Q452 1004 448 993Z',ink,.24);
 const welt='M197 997Q224 1001 257 997 M369 989Q404 993 453 989';
 line(welt,ink,.67,2.6);
 line('M199 999Q224 1004 254 999 M371 991Q404 996 450 991',light,low?.8:.52,1.35,low?[]:[2.1,2.4]);
 gleam('M200 1005L251 1008L240 1013H209Z M374 996L445 998L420 1004H378Z',215,987,223,1022,low?.35:.16);
 if(loafer){
  // Rolled apron and the shadow cast by the metal bit.
  line('M210 974Q226 979 241 972 M373 970Q393 975 414 968',ink,.66,2.5);
  line('M210 962Q217 951 235 958L238 967 M375 956Q386 948 398 957L410 964',light,.37,1.5);
  line('M219 971L222 972M229 971L232 970 M392 968L396 968M404 968L408 967',light,.85,1.6);
 }else{
  // Sink the lace facings into the quarters, then follow the seam into
  // the heel. Avoid adding another row of laces over the rendered ones.
  const quarters='M211 946Q205 965 211 981L200 988 M239 946Q239 970 246 981L253 987 M371 946Q375 960 386 975L377 978 M402 946Q406 965 421 973L443 982';
  line(quarters,ink,.52,2.3);
  if(detail)line(quarters,light,.68*detail,1,[2.5,2.6]);
  gleam('M202 949L207 952L205 975L200 983Z M421 967L446 981L423 976Z',201,948,206,985,.38);
 }
}

export function shoeDetails(tools,key,item){
 const {c}=tools;
 c.save();c.translate(-145,-230);
 if(key.startsWith('mens-kicks'))mensShoes(tools,key);
 else if(key==='shoes-red'||key==='shoes-star')heeledBoots(tools,key==='shoes-red');
 else if(key.startsWith('shoes-'))runners(tools,key,item.regular);
 c.restore();
}
