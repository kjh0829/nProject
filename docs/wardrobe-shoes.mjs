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
 else if(key==='shoes-red'||key==='shoes-star')heeledBoots(tools,key==='shoes-red');
 else if(key.startsWith('shoes-'))runners(tools,key,item.regular);
 c.restore();
}
