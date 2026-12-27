// Shoe plates in the studio camera. The turned foot shows its outer counter
// and a foreshortened row of eyelets; the front foot shows the tongue.
const ink='#241931', light='#fff7e8', brass='#ffdc94';

// The women's short shoes are painted plates in the 680 × 1060 camera.
// Put a fold into the cloth either side of the tongue, leaving the ankle,
// lace holes and the existing bow clear. The right heel takes the weight.
function canvasPanels({c,fill,line,gleam,detail}){
 const panels='M198 945L213 948Q204 964 209 987L194 997Z M232 948L247 945L251 997L239 988Q240 961 232 948Z M361 941L394 942Q397 961 429 980L398 991Q381 964 364 975Z';
 fill('M197 944Q222 951 246 944L245 955L233 950L221 952L203 949L199 954Z M360 940Q382 945 409 940L412 947L382 947L365 944Z',ink,.24);
 fill('M199 958L210 967L207 982L201 978L195 992Z M240 958L247 951L250 984L243 974L240 982Z M362 946Q375 954 382 969L390 968L381 974L364 974Z',ink,.20);
 gleam('M202 950L209 951L205 963L200 960Z M366 945L388 948L395 964Q370 958 366 945Z',0,944,0,965,.49);
 if(detail){
  c.save();c.clip(new Path2D(panels));
  for(let i=0;i<18;i++){
   line('M193 953L250 942 M360 950L437 936',ink,.14*detail,.8,[.9,1.5]);
   line('M193 954L250 943 M360 951L437 937',light,.21*detail,.85,[1.2,1.2]);
   c.translate(i%2?.8:-.8,2.5);
  }
  c.restore();
 }
 const seams='M211 951Q205 962 209 986L201 991 M233 950Q240 964 239 987L244 990 M393 945Q397 963 430 980 M381 966L390 975L409 980';
 line(seams,ink,.44,2);
 if(detail)line(seams,light,.78*detail,1,[1.9,2.4]);
 line('M199 942Q221 946 242 942 M363 939Q381 942 405 938',ink,.34,1);
 line('M201 938Q217 936 232 938 M365 934Q375 932 391 933',light,.63,1.5);
}

// The illustrated high tops already contain printed ribbons, enamel, and
// tiny knots. Pick out the seams of their individual quarters and soles.
function printedQuarters({line,fill,gleam,detail},key){
 fill('M192 985Q198 995 204 995L202 1002L193 1000Z M241 995L250 978L252 1006L239 1008Z M358 979Q369 979 376 994L357 993Z M442 996L456 986L458 1000L438 998Z',ink,.25);
 line('M198 1002Q216 1010 243 1003 M361 994Q389 998 413 997',light,.45,1.28);
 if(key==='shoes-lilac'){
  // Perforated knit and a raised flex panel over the heel wedge.
  gleam('M203 988Q221 976 239 989Q215 986 206 999Z M426 978L447 983L434 987Z',0,973,0,1001,.37);
  line('M206 992Q221 987 236 990 M209 995Q220 991 232 994 M427 984L441 987',ink,.45*detail,1.3,[.35,2.7]);
  line('M361 970Q378 966 395 984L407 994 M200 947L212 950 M364 939L381 941',light,.60,1.6);
  line('M363 973Q375 968 393 986L402 994',ink,.33,1.65);
 }else if(key==='shoes-blossom'||key==='shoes-coast'){
  const ribbon=key==='shoes-blossom';
  const facing=ribbon?'M197 988L209 973 M238 969L248 987 M365 968Q378 970 409 989':'M198 998Q217 981 245 997 M366 969L400 988 M420 991Q431 973 449 981';
  line(facing,ink,.45,2.1);
  line(facing,light,.88*detail,.97,[1.55,2.1]);
  if(ribbon){
   gleam('M199 958Q204 949 213 956L206 957Z M228 954Q235 949 241 952L234 954Z M398 952L407 946L404 951Z',0,942,0,962,.57);
   line('M204 939L208 943 M230 940L235 942 M373 935L384 938',light,.73,1.4);
  }else{
   line('M200 943Q205 948 210 948 M363 940Q374 953 389 952',light,.65,1.32);
   gleam('M206 997Q219 988 237 993L216 995Z M429 985Q439 980 448 985L436 986Z',0,978,0,1004,.41);
  }
 }else if(key==='shoes-starlit'){
  // Velvet counter. Keep the light off the book spines and centre star.
  line('M197 998Q213 980 247 995 M364 968Q382 973 401 988 M422 990Q426 977 439 977',brass,.57,1.1);
  gleam('M204 987L210 979L209 985Z M364 974L376 978L385 991L365 988Z',0,968,0,995,.42);
  line('M204 946L208 943 M231 945L236 943 M368 943L380 949',light,.49,1.2);
 }else{
  const hiking=key==='shoes-forest';
  const seam=hiking?'M200 996Q221 1005 242 995 M365 970Q382 971 402 989L428 994':'M199 993Q221 1009 243 992 M366 971Q382 975 401 988L419 994';
  line(seam,ink,.53,2.35);
  line(seam,light,.81*detail,1.18,[1.7,2.25]);
  if(hiking){
   line('M196 1009Q215 1018 245 1009 M363 996Q377 1001 391 1000 M409 1002L451 1000',ink,.56,3,[3.1,4]);
   gleam('M204 988Q215 977 233 983L210 992Z M418 985L431 975L446 981Z',0,974,0,993,.28);
  }else{
   // Plush lining around the rolled cuff, short loops below the leather rim.
   line('M198 946L205 946 M232 946L243 942 M365 947Q373 952 390 951',ink,.36,2.3);
   line('M199 945L205 945 M232 945L242 941 M366 946Q374 950 389 950',light,.84*detail,2.4,[.45,2.6]);
  }
 }
}

// Compression at the ankle travels diagonally into the raised heel. The
// lighter star boot has soft pearl leather; the red one has a firmer shaft.
function ankleLeather({line,fill,gleam,detail},cherry){
 const hard=cherry?.33:.21;
 fill('M197 935Q204 949 222 953L207 953L198 949Z M244 941Q238 952 227 958L240 955L247 969Z M364 927Q380 938 395 938L382 944L399 948Q375 947 365 940Z',ink,hard);
 fill('M198 963Q207 962 216 956L210 963L222 963L198 971Z M364 960Q380 961 393 950L390 960L399 964Q378 963 365 969Z',ink,hard*.80);
 fill('M234 961Q246 981 238 1004L252 996L250 972Z M372 969L391 982L401 991L382 983Z',ink,.24);
 gleam('M202 935Q207 947 218 950L205 948Z M368 923Q373 932 387 934Q373 934 368 932Z',0,920,0,956,cherry?.49:.3);
 line('M200 957Q211 955 216 951 M369 956Q377 958 386 952',light,cherry?.37:.54,1.35);
 line('M201 998Q215 1010 237 1006 M361 969Q372 973 380 981 M391 989Q416 1004 447 995',ink,.52,1.44);
 if(detail)line('M201 1000Q215 1012 237 1008 M364 973L376 981 M396 994Q418 1004 447 997',light,.56*detail,1,[1.5,2.3]);
 if(cherry){
  line('M201 888L203 898 M364 884Q375 890 384 890 M399 885L405 883',light,.43,1.4);
  gleam('M208 904L212 899L214 908L208 910Z M360 897L366 895L367 905L361 902Z',0,891,0,915,.43);
  line('M205 923Q216 929 233 935 M382 928Q384 937 394 944',ink,.42,1.4);
  if(detail)line('M205 924Q216 930 232 936 M381 929Q383 938 392 944',light,.47*detail,.95,[1.9,2.35]);
 }else{
  gleam('M198 891L211 894L209 912L201 908Z M363 887L370 889L373 904L365 900Z',0,884,0,913,.5);
  fill('M236 888L244 883L245 903L236 911L239 899Z M399 883L407 885L404 905L399 900Z',ink,.20);
  line('M201 889Q220 890 232 885 M363 884Q379 886 395 883 M210 946L216 943',light,.73,1.44);
  gleam('M213 975Q225 966 236 972L218 979Z M394 954Q419 977 438 976L428 979L403 969Z',0,958,0,986,.32);
 }
}

// The women's overlays have their own camera positions and a shallower
// line from calf to ankle. Keep the tall shaft behind its braid and studs.
function fittedGaiters({line,fill,gleam,detail},kind){
 const winter=kind==='winter',guard=kind==='guard';
 if(winter||guard){
  if(winter){
   fill('M202 853Q228 860 264 849L259 861L245 859L234 864L204 858Z M346 851Q380 862 411 852L411 861L389 860L374 863L349 858Z',ink,.26);
   gleam('M214 860L235 858Q222 874 221 907L209 917Z M361 858L376 862L373 908L365 915Z',0,844,0,914,.32);
   fill('M254 861L261 856L246 910L234 915L242 904L235 907Z M397 865L411 859L408 918L396 909L402 903L396 905Z',ink,.19);
   line('M204 875Q228 882 255 872 M354 872Q380 883 406 876',ink,.36,1.5);
   if(detail)line('M205 877Q228 884 254 874 M355 874Q380 885 405 878',light,.75*detail,1.2,[2.4,2.35]);
  }else{
   fill('M212 810Q238 816 273 805L272 817L249 817L232 820L212 817Z M347 805Q379 817 411 810L410 818L386 817L378 820L349 815Z',ink,.56);
   gleam('M236 816L250 815Q229 865 217 911Q220 860 236 816Z M356 814L377 816Q370 832 370 889L364 908Q364 852 356 814Z',0,790,0,914,.28);
   line('M237 823Q230 845 226 868 M362 818Q366 841 365 867',light,.25,1.36);
   line('M261 824L253 866 M404 819L404 861','#c9dafe',.20,1.15);
   if(detail)line('M217 806Q236 811 258 804 M357 804Q379 811 402 807',light,.61*detail,1,[2,2.5]);
  }
  fill('M198 900Q217 913 245 900L239 906L215 911L198 906Z M360 908L379 911L408 898Q402 906 379 915L364 913Z',ink,winter?.21:.50);
  gleam('M202 897Q215 907 239 900Q223 908 208 905Z M365 905Q383 911 405 897Q395 910 369 909Z',0,891,0,917,.30);
  line('M213 925Q231 930 243 921 M361 920Q371 927 389 925',ink,.41,1.75);
  line('M216 927Q231 931 242 924 M364 923Q377 928 387 927',light,.32,1.35);
 }else{
  const hike=kind==='hike';
  const quarters=hike?'M204 918L204 940 M239 917L239 941 M366 918L366 939 M402 918L402 940':'M204 882L202 928 M241 883L239 930 M364 883L365 931 M400 883L403 927';
  line(quarters,ink,.47,2.12);
  if(detail)line(quarters,light,.72*detail,1,[2,2.6]);
  if(hike){
   gleam('M200 916L202 917L203 937L199 941Z M360 916L364 917L364 937L360 940Z',0,914,0,939,.40);
  }else{
   gleam('M208 882L215 885Q210 889 206 927Z M367 884L371 886L372 922L368 930Z',0,876,0,933,.55);
   fill('M195 927L219 933L239 927L224 936L198 934Z M361 925Q381 937 410 927L406 934L378 936Z',ink,.19);
   line('M201 941L214 942M231 942L240 939 M365 940L383 942M400 941L406 938',light,.68,1.53);
  }
 }
}

function womensTrim(tools,key){
 const kind=key.slice('look-shoe-'.length);
 const {line,fill,gleam,detail}=tools;
 if(['guard','winter','dance','hike'].includes(kind))fittedGaiters(tools,kind);
 if(['lace','petal','dance'].includes(kind)){
  line('M208 957L213 959 M228 959L233 957 M381 957L386 959 M402 959L407 957',ink,.36,1.15);
  line('M207 952L211 953 M229 953L233 952 M381 952L385 953 M403 953L407 952',light,.87,1.2);
  gleam('M213 966L217 963L215 968L211 969Z M402 963L406 966L405 969Z',0,961,0,971,.45);
 }else if(kind==='wing'){
  line('M190 945L201 954 M415 944L405 953 M195 965L202 970 M408 965L404 969',light,.86,1.1);
  line('M191 947L197 951 M413 947L407 951',ink,.28,1.2);
 }else{
  gleam('M217 948Q229 949 242 944L240 949L218 954Z M362 944Q375 949 388 949L387 955L364 950Z',0,941,0,956,.40);
  if(detail)line('M218 954Q231 953 241 949 M364 950Q375 954 386 954',light,.52*detail,1,[2,2.25]);
  if(kind==='buckle'){
   // Recess the leather behind the plated rectangular frame.
   fill('M212 963L226 963L226 965L212 967Z M386 963H400V965L386 967Z',ink,.39);
   line('M213 968L221 968 M387 968L395 968',light,.36,1.3);
  }
 }
}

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
 if(key==='shoes-canvas'){
  canvasPanels(tools);canvas(tools,trimmed);
 }
 else{
  printedQuarters(tools,key);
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

function heeledBoots(tools,cherry){
 const {fill,line,gleam,detail}=tools;
 ankleLeather(tools,cherry);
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
 else if(key.startsWith('look-shoe-'))womensTrim(tools,key);
 else if(key==='shoes-red'||key==='shoes-star')heeledBoots(tools,key==='shoes-red');
 else if(key.startsWith('shoes-'))runners(tools,key,item.regular);
 c.restore();
}
