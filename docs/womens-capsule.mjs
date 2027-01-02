import {womensBlouses} from './womens-blouses.mjs';
import {womensHems,foldTravel,movingHem} from './womens-hems.mjs';
import {womensFootwear} from './womens-footwear.mjs';
import {womensRunway} from './womens-runway.mjs';
// The studio camera uses 680 × 1060 units. Paths are in those coordinates
// so a cuff, pearl or pleat stays registered from rack card to detail shot.
const entries={
 'ice-crystal-top':{bounds:[187,214,300,277],draw:frostTop},
 'deep-sea-top':{bounds:[178,230,313,265],draw:tideTop},
 'prism-light-top':{bounds:[207,219,263,272],draw:prismTop},
 'ice-crystal-skirt':{bounds:[205,428,279,261],draw:frostSkirt},
 'deep-sea-skirt':{bounds:[170,428,320,459],back:tideTrain,draw:tideSkirt,overBoot:true},
 'prism-light-skirt':{bounds:[218,430,262,267],draw:(...a)=>culottes(true,...a)},
 'glass-garden-skirt':{bounds:[218,430,262,270],draw:(...a)=>culottes(false,...a)},
 'evergreen-skirt':{bounds:[149,430,307,554],pants:true,overShoe:true,draw:denim},
 'ice-crystal-shoe':{bounds:[178,798,288,225],rim:[818,244,380],draw:snowBoots},
 'deep-sea-shoe':{bounds:[178,888,288,135],draw:(...a)=>heels('sea',...a)},
 'prism-light-shoe':{bounds:[178,888,288,135],draw:(...a)=>heels('glass',...a)},
 'rose-silk-shoe':{bounds:[178,888,288,135],draw:(...a)=>heels('rose',...a)},
 'night-sky-shoe':{bounds:[178,888,288,135],draw:(...a)=>heels('sky',...a)}
};
const tools={atelier,band,litSkin};
export function womensCapsule(item){
 if(!item||item.body==='male')return null;
 if(!item.regular&&Object.hasOwn(entries,item.id))return entries[item.id];
 const make=item.slot==='top'?womensBlouses:item.slot==='bottom'?womensHems:womensFootwear;
 return make(item,tools)||womensRunway(item,tools);
}

// Tonal stops are relative to the chosen bolt. Metal, opal and lace retain
// their own light so the trim reads even on white or midnight dyes.
const pearl='#fffdf8',silver='#d6e7f6',gold='#fbc972',rose='#f794ae';
// Swatches describe the palette menu. Match the photographed leg midtones,
// including the three warm offsets in studio-palette.mjs, on exposed feet.
function litSkin(skin){
 return ({'#f4c8a2':'#f7b192','#c99262':'#dc8762','#8e5e49':'#aa5d43','#f4d6c4':'#f8a99b',
  '#ffe0bc':'#ffc9ac','#fff0df':'#ffd6c4','#ffe1d8':'#ffcaba'})[skin]||skin;
}
function tint(base,t){
 const c=[1,3,5].map(i=>Number.parseInt(base.slice(i,i+2),16));
 const target=t<0?[18,12,42]:[255,255,254];
 return '#'+c.map((v,i)=>Math.round(v+(target[i]-v)*Math.abs(t)).toString(16).padStart(2,'0')).join('');
}
function atelier(c,base){
 const ink=tint(base,-.79);
 const tone=v=>typeof v==='number'?tint(base,v):v;
 function g(x,y,u,v,...stops){
  const paint=c.createLinearGradient(x,y,u,v);
  stops.forEach((s,i)=>paint.addColorStop(i/(stops.length-1),tone(s)));
  return paint;
 }
 function p(d,paint,edge=ink,w=2,a=1){
  const shape=new Path2D(d);
  c.save();c.lineCap='round';c.lineJoin='round';c.globalAlpha*=a;
  if(paint!==null){c.fillStyle=tone(paint);c.fill(shape);}
  if(edge!==null){c.lineWidth=w;c.strokeStyle=tone(edge);c.stroke(shape);}
  c.restore();
 }
 const l=(d,edge=ink,w=1.5,a=1)=>p(d,null,edge,w,a);
 const shade=(d,a=.34)=>p(d,ink,null,0,a);
 const glint=(d,a=.62)=>p(d,pearl,null,0,a);
 function inside(path,fn){c.save();c.clip(new Path2D(path));fn();c.restore();}
 function bead(x,y,r=3,col=pearl){
  const v=c.createRadialGradient(x-r*.3,y-r*.5,.01,x,y,r);
  v.addColorStop(0,pearl);v.addColorStop(.53,col);v.addColorStop(1,tint(col,-.43));
  c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=v;c.fill();
  c.strokeStyle=ink;c.lineWidth=Math.min(1,r*.28);c.stroke();c.restore();
 }
 function star(x,y,r=5,col=pearl){
  p('M'+x+' '+(y-r)+'l'+r*.21+' '+r*.79+' '+r*.62+' '+r*.21+' '+(-r*.62)+' '+r*.21+' '+(-r*.21)+' '+r*.79+' '+(-r*.21)+' '+(-r*.79)+' '+(-r*.62)+' '+(-r*.21)+' '+r*.62+' '+(-r*.21)+'Z',col,null);
 }
 return {p,l,g,shade,glint,inside,star,bead,ink,tone};
}
function snow(c,b,x,y,r){
 c.save();c.translate(x,y);c.scale(r/30,r/30);
 for(let i=0;i<6;i++){
  c.rotate(Math.PI/3);
  const d='M0 0V-29M-8 -15L0 -21L8 -15M-7 -7L0 -13L7 -7M0 -13L11 -6';
  b.l(d,-.54,3.4,.67);b.l(d,pearl,1.95);
  b.bead(0,-29,2.2);
 }
 b.bead(0,0,5,silver);c.restore();
}
function fur(c,b,x,y,angle,w,h){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(w/80,h/22);
 const d='M-41 -8L-35 -11L-30 -9Q-20 -16 -16 -10Q-10 -14 -6 -9Q4 -15 12 -10Q22 -15 25 -10Q34 -14 39 -9L42 -2L39 1L42 4L38 10L33 8L30 12Q22 9 20 13Q12 9 7 12L2 10Q-8 15 -11 10Q-15 14 -24 9Q-32 13 -35 8L-40 8L-39 3L-43 -2Z';
 b.p(d,b.g(0,-11,0,11,silver,pearl,pearl,'#d8def1','#aeaac7'),-.46,1.4);
 for(let i=0;i<13;i++){
  const X=-38+i*6,Y=(i*17%7)-4;
  b.l('M'+X+' '+Y+'q2 -7 6 -5',pearl,2);
  b.l('M'+X+' '+(Y+6)+'l'+(i%3+1)+' -3',-.47,.9,.34);
 }
 c.restore();
}
function frostTop(c,color){
 const b=atelier(c,color||'#9dbae6'),{p,l,g,glint,shade}=b;
 // Left arm is nearer the viewer. Wide cuffs roll away across each elbow.
 p('M307 259Q273 256 264 279Q254 303 248 340Q233 366 200 389L267 424Q276 382 282 363L304 312Z',g(232,358,278,373,-.36,.1,.62,.02,-.51));
 p('M373 258Q405 255 412 286L422 342L465 392L409 421Q406 378 395 353L372 315Z',g(401,356,448,340,-.5,-.12,.53,.12,-.35));
 shade('M210 388L251 344L228 390ZM245 399L262 348L254 395ZM270 319L286 283L277 332ZM409 383L415 346L436 396ZM429 360L453 388L448 392Z');
 glint('M255 320Q261 263 281 266L265 283ZM236 390L255 344L243 380ZM424 359L450 392L440 389ZM388 266Q407 265 410 295Z');
 fur(c,b,232,402,.41,83,24);fur(c,b,436,405,-.4,71,22);
 const bodice='M310 248Q333 257 354 246L395 263Q390 287 408 313C428 347 400 364 398 390Q393 409 410 458L284 450Q308 404 291 379Q274 348 279 316Q287 277 280 265Z';
 p(bodice,g(280,331,418,347,-.32,.22,.54,.02,.34,.5,-.16,-.47));
 shade('M288 309Q295 369 348 362Q316 371 304 367L312 390Q305 383 301 380L304 397Q291 362 288 357ZM358 365Q404 361 412 333L397 362L392 388L387 373Z');
 l('M321 290C284 362 331 361 312 445M380 301C413 359 370 363 394 446',-.32,1.5);
 l('M322 292C288 362 334 363 315 443M378 303C409 360 368 363 391 445',.81,1.4);
 glint('M320 429Q342 417 383 422Q352 429 337 435L343 429ZM330 409L368 404L347 409ZM393 310Q405 318 407 332L403 329Z');
 p('M306 249Q306 233 311 232L347 231Q360 229 363 253L383 281L357 272L343 292L325 270L299 277Z',g(308,239,366,239,-.28,.62,0,.45,-.4));
 snow(c,b,351,331,36);
 snow(c,b,291,282,13);snow(c,b,385,282,12);
 for(const d of ['M311 239Q339 236 339 256C329 285 288 305 295 353','M355 237Q343 242 347 260C362 285 403 301 399 348']){
  l(d,-.43,20,.78);l(d,g(0,258,0,349,silver,pearl,silver),16);
 }
 for(let i=0;i<14;i++){
  const t=i/13;
  for(const x of [338-48*t+3*Math.cos(t*5),348+55*t-5*Math.cos(t*4)]){
   glint('M'+(x-4)+' '+(254+t*88)+'l4 -6l5 6l-4 -2Z',.95);
   const x0=x+(i%2?-4:4),y=253+t*88;
   l('M'+x0+' '+y+'l-2 3l2 1l-3 3',-.33,1,.38);
   if(i%2)b.star(x,255+t*88,6);
  }
 }
 p('M291 429Q355 436 402 433L409 449Q360 455 286 443Z',g(293,430,407,448,-.32,.69,.25,.78,-.25),-.46,1.6);
 l('M308 433L330 440L360 434L385 444L400 439',silver,1.4);
 b.bead(362,441,6,silver);b.star(360,439,8);
 for(const [x,y] of [[306,303],[320,288],[390,298],[296,330],[396,329]])b.star(x,y,5);
}
function tideTop(c,color,skin='#f4c8a2',card){
 skin=litSkin(skin);
 const b=atelier(c,color||'#1c667b'),{p,g,l,glint,shade,inside}=b;
 // Organza has transparent centres with opaque turned seams.
 const chiffon=g(227,364,285,398,'#ebe1da','#fffbea','#eee0d8',pearl,'#d4c7cd');
 const left='M288 261Q262 253 251 279C235 316 241 338 210 378Q175 426 221 454Q261 467 269 404L294 330Z';
 const right='M374 260Q404 245 415 293L434 361Q488 422 446 454Q403 476 405 382L384 352Z';
 for(const d of [left,right]){
  p(d,chiffon,'#695869',1.8,card ? .88 : .61);
  // Blend in above the separate forearm plate; the organza is opaque where
  // it is gathered and progressively sheer farther down the sleeve.
  const puff=c.createLinearGradient(0,286,0,357);
  puff.addColorStop(0,'#fffaf8');puff.addColorStop(.28,'#f2eae4');
  puff.addColorStop(.76,'#e9e1e522');puff.addColorStop(1,'#e5e0ec00');
  p(d,puff,null);
  inside(d,()=>{
   shade('M265 270Q222 379 215 380Q253 342 265 270M222 451Q254 421 263 355L258 403Q255 442 222 451M400 293Q411 378 430 432L417 377L447 429ZM440 378Q475 443 432 445Q462 444 448 413Z',.21);
   glint('M225 388Q255 312 259 311Q249 370 225 388M203 421Q212 381 235 368L212 409L214 432ZM242 426L268 368L257 410L264 409L240 442ZM406 269Q420 333 419 372L408 324ZM432 371Q473 422 440 442Q459 426 432 371',.85);
   l('M212 447Q206 432 223 403Q252 361 260 298M450 448Q456 408 430 385L410 302',pearl,2);
  });
 }
 p('M210 437L241 449L236 463L205 450ZM417 448L447 438L453 451L422 464Z',g(0,437,0,463,'#bdadab',pearl,'#ddd8dc'),'#765969',1.4);
 const chest='M306 251L355 277L367 248Q389 249 391 267L392 291Q426 333 405 360C382 399 405 416 410 462L283 454Q310 409 290 373L268 292Q267 275 306 251Z';
 p(chest,g(274,343,416,325,-.56,-.12,.18,-.08,-.29,.08,.3,-.21,-.58));
 const neck='M302 254L318 250L351 248Q358 253 367 252L352 305Z';
 p(neck,card?g(308,256,366,274,-.68,-.14,-.53):g(337,246,337,300,skin,skin,tint(skin,.12),tint(skin,-.11)),null);
 if(card)l('M302 254L318 250L351 248Q358 253 367 252',-.71);
 else{
  l('M351 248Q358 253 367 252',tint(skin,-.73),1.4);
  l('M322 260Q333 260 337 265M352 265L361 259',tint(skin,-.4),1.15,.68);
  glint('M322 259Q335 260 337 265L334 264Z',.51);
 }
 l('M352 305L367 252',-.68,1.7);
 shade('M351 310Q380 348 385 423L367 363L321 345L364 350ZM295 377Q334 393 384 423Q344 416 304 418L323 411L298 403ZM377 316Q398 335 404 307L393 288L386 304Z');
 glint('M307 373Q371 387 385 421L365 401L327 388ZM317 365Q364 366 379 389L361 379ZM391 349Q409 330 394 309Q423 334 391 349ZM312 421Q351 416 364 426L341 424Z',.34);
 l('M369 258Q358 293 336 305M374 258Q366 284 358 293',.48,1.7);
 const ruffle='M268 282C255 251 277 232 304 250C327 268 368 318 384 366L389 401Q381 367 360 365C329 361 370 332 325 336C292 342 324 313 293 310C265 310 278 285 268 282Z';
 p(ruffle,g(286,278,349,361,.83,.01,.69,.98,.23,.81,.18),-.63,2);
 shade('M267 272C289 271 270 309 300 307L318 308Q299 296 313 275Q289 297 267 272M315 331L351 328Q325 317 337 304L331 303ZM347 358Q355 345 372 356L362 361Z',.54);
 l('M272 278C279 306 274 307 295 309C322 309 298 342 326 334Q354 329 351 353Q350 362 365 363',pearl,2.7);
 p('M294 411Q340 422 388 409L401 428L404 445Q347 456 285 444Z',g(292,433,390,424,-.41,.12,-.18,-.52,.13,-.36));
 l('M296 365Q316 386 356 398M370 402L386 413',.42,1.1);
 l('M293 382Q330 405 362 416M389 368L391 410',-.67,1.45);
 l('M294 416L352 427L382 418M295 440Q348 443 380 428',.39,1.8);
 for(let i=0;i<4;i++)b.bead(356+i*7,427-i*1.4,2.2+i*.31);
 b.bead(388,427,8);b.star(385,423,7);
}

const amethyst='#b18adb';
const opal=['#ffc9df','#ffe9a5','#9adbd6','#fe9989','#d2b5f2'];
function prismTop(c,color,skin,card){
 const {p,g,l,glint,shade,bead,star}=atelier(c,color||amethyst);
 p('M260 269L319 247L379 250L430 275L413 332Q395 371 399 403L417 458L282 451Q306 404 288 367L268 337Z',g(285,340,410,325,-.49,.22,.64,.21,.43,-.18),-.71);
 p('M310 248L368 246L389 291L379 427L334 430L320 322Z',g(334,330,382,328,'#c6bfd3',pearl,'#fcf0e8',silver));
 if(!card){
  p('M315 245L348 245Q352 249 361 252L371 277Q352 287 332 274Z',litSkin(skin),null);
  l('M351 247Q356 252 363 252',-.69,1.6);
  l('M331 274Q353 287 371 277',-.53,1.45);
 }
 p('M285 265L250 284L232 375L215 425L264 441L295 324ZM388 270L414 280L433 357L451 406L410 437L378 316Z',g(227,368,278,388,-.24,.2,.54,.04,-.4));
 shade('M221 408L256 355L246 351L270 333L265 309L296 306L250 406L239 430ZM402 315L422 373L431 377L435 393L422 391L411 409L405 381L416 389L392 359Z');
 glint('M224 405L249 352L254 358ZM244 414L271 350L277 347ZM427 383L404 320L429 362L425 363ZM418 403L452 405L425 380Z',.42);
 p('M304 249L226 245L263 340L280 302L299 316Z',g(238,244,288,308,.47,-.36,.35,-.08));
 p('M367 250L447 260L412 339L395 297L379 315Z',g(391,247,442,308,.67,.03,-.4));
 glint('M227 246L303 250L278 298ZM442 261L374 251L403 300Z',.57);
 shade('M228 249L275 299L264 334ZM444 263L401 299L411 327Z',.43);
 p('M282 281L311 253L352 331L343 419L293 414Q304 395 288 367L274 328Z',g(277,315,351,306,-.21,.36,.63,.15));
 p('M368 248L390 269L418 327L398 375L404 427L375 422L377 338Z',g(374,323,415,317,.27,.6,.05,-.38));
 l('M288 298Q311 340 310 364L311 413M396 349L390 422',-.33);
 p('M310 230L278 293L378 354L334 285Z',g(304,249,321,313,opal[0],rose,opal[1]));
 p('M278 293L378 354L334 285Z',g(322,289,342,336,'#fff6c8','#f2bf82'),-.45,1.4);
 p('M357 235L378 354L408 302L391 293L406 284Z',g(378,251,398,325,-.14,.58,.17,-.09));
 p('M364 255L407 302L379 347Z',.43,-.37,1.3);
 p('M259 348L274 328L271 361L242 398ZM409 356L414 347L427 383Z',.52,-.23,1.05,.76);
 p('M260 253L295 251L280 288ZM402 298L426 283L440 266Z',.89,null,0,.31);
 l('M287 295L324 347L310 397M384 368L390 413',-.34,1.25);
 l('M287 295L323 349L308 396M388 365L393 412',.68,1.1);
 l('M322 286L338 291L350 313M384 300L400 304L377 329',pearl,1.25);
 l('M229 246L303 249M286 294L334 288L372 348M371 258L400 289M405 409L443 395M229 401L259 415',pearl,1.6);
 p('M294 418L401 426L413 459L284 450Z',g(290,437,406,447,-.34,.34,.09,.26,-.34));
 l('M303 420L298 448M386 426L389 456',-.45,3);
 bead(363,442,6,gold);bead(383,368,3,gold);star(360,439,7);
 star(277,295,7);star(439,269,6);star(382,352,6);
}

// The top sixteen units of a waist run underneath both the new cropped
// jackets and the existing longer, fitted shirts.
function band(b){
 b.p('M290 436Q346 440 409 444L419 472Q347 470 282 462Z',b.g(286,441,418,454,-.35,.14,.36,.03,-.28),-.61,1.9);
 b.l('M291 441Q332 446 407 448M285 460Q340 467 413 468',.63,1.35);
}
function frostSkirt(c,color){
 const b=atelier(c,color||'#abc2ee'),{p,g,l,inside,glint,shade,star}=b;
 const fold='M292 434Q347 440 409 443Q438 535 478 606L437 663L397 631L337 675L287 631L247 661L216 598Q262 537 292 434Z';
 p(fold,g(240,509,445,604,-.34,.07,.64,-.02,.82,.1,-.37));
 inside(fold,()=>{
  const layers=[
   [[270,516],[223,599],[245,661],[285,631],[339,676],[396,632],[439,664],[477,603],[428,503]],
   [[274,467],[222,580],[275,619],[337,585],[390,628],[442,598],[459,562],[418,474]],
   [[295,443],[247,543],[275,567],[344,513],[380,564],[440,532],[407,443]]
  ];
  for(const [j,row] of layers.entries()){
   const path='M290 430L'+row.map(v=>v.join(' ')).join('L')+'L410 430Z';
   c.save();c.translate(0,9);shade(path,.41);c.restore();
   p(path,g(273,461,403,626,.08,.61,.02,-.18,.51),-.36,1.8);
   for(let i=1;i<row.length;i++){
    const [x,y]=row[i-1],[u,v]=row[i],a=307+i*10,h=438+4*i;
    const d='M'+a+' '+h+'L'+x+' '+y+'L'+u+' '+v+'Z';
    p(d,g(x,y,u,v,i%2 ? .76 : -.29,(i+j)%3===0?'#f2d6ef':.33,i%2?-.16:.62),null,0,.79);
    const X=x*.7+u*.3,Y=y*.7+v*.3;
    glint('M'+X+' '+Y+'L'+a+' '+h+'L'+(X+5)+' '+(Y-5)+'Z',.68);
   }
   l(path,pearl,2.1);
  }
  for(let i=0;i<26;i++)star(230+((47*i)%220),470+((83*i)%178),3+i%5);
 });
 l(fold,-.62,1.5);band(b);
 snow(c,b,359,458,8);
}
function tideTrain(c,color,skin,card,rim,motion){
 if(!card&&motion?.drape){
  motion.drape.lining=(ctx,frame)=>tideLining(ctx,color,foldTravel(frame,true));
  return;
 }
 tideLining(c,color,0);
}
function tideLining(c,color,t){
 const {p,g}=atelier(c,color||'#196079');
 const tail=`M213 759Q203 ${802-21*t} 218 ${830-30*t}Q238 ${862-33*t} 289 ${844-21*t}Q339 886 366 ${863+4*t}Q444 ${891+8*t} 465 816L416 727L326 710Z`;
 p(tail,g(216,824,445,836,-.66,-.22,-.69,-.37,-.7,-.25,-.61));
}
function tideSkirt(c,color,skin,card,rim,motion){
 if(!card&&motion?.drape){
  movingHem(c,motion,781,(ctx,frame)=>tidePanel(ctx,color,.59*foldTravel(frame)),680);
 }
 tidePanel(c,color,0);
}
function tidePanel(c,color,t){
 const b=atelier(c,color||'#196079'),{p,l,g,glint,shade,inside}=b;
 const d=`M291 435L408 441Q441 495 420 611Q404 692 454 761Q510 ${832+10*t} 439 ${839+9*t}C409 ${844+10*t} 420 816 378 822C347 824 353 ${852-14*t} 317 ${841-14*t}C284 ${828-18*t} 312 ${799-26*t} 264 ${811-26*t}C222 ${832-25*t} 182 ${832-26*t} 193 ${784-22*t}C203 ${743-8*t} 279 748 269 616Q257 504 291 435Z`;
 p(d,g(264,568,427,578,-.53,-.21,.02,.18,-.12,-.31,-.57,.17,-.36,-.61));
 inside(d,()=>{
  shade('M274 502Q350 487 396 441L341 469L320 468L340 470ZM280 660Q319 620 390 502Q346 614 280 682ZM370 534Q301 617 291 620ZM368 477Q307 529 269 548L279 556Q331 525 368 477ZM402 493L418 541L408 634Z');
  glint('M276 516Q337 501 382 455Q328 500 277 509ZM289 555C339 531 350 522 385 470Q350 531 289 559ZM322 630Q366 577 379 537Q368 582 340 601ZM416 596Q427 546 416 521L417 546Z',.28);
  p('M179 767C226 706 374 692 407 535L492 825L456 881L178 864Z',g(213,765,440,811,-.49,.03,-.36,-.6,-.2,.27,-.35,-.12,.25,-.57),null);
  shade('M230 849L329 708L267 800L290 844ZM323 838L379 654L360 830ZM404 853L403 675L449 799Z',.39);
  glint('M257 842Q299 783 351 700Q302 796 295 844ZM336 855L385 690L356 853ZM419 832Q416 717 404 662L415 707L431 835Z',.24);
 });
 const wave=`M394 453C449 492 427 542 409 599Q370 682 298 715C260 735 184 ${751-11*t} 193 ${794-22*t}C199 ${818-22*t} 212 ${766-19*t} 238 ${780-22*t}C273 ${796-23*t} 259 ${824-24*t} 296 ${815-23*t}C330 ${803-21*t} 274 750 336 736C377 723 386 743 364 773C349 798 394 ${827+5*t} 420 ${801+6*t}C438 ${781+7*t} 461 ${780+7*t} 474 ${808+8*t}Q470 774 447 742C415 694 419 646 427 562Q438 486 394 453Z`;
 p(wave,g(231,728,428,813,.21,.55,.08,-.31,.29,.51,-.14,-.37,.14,.42,-.09));
 inside(wave,()=>{
  glint('M224 777C340 708 364 689 407 588Q382 689 254 792ZM283 791Q324 720 370 693L318 738ZM354 782Q398 702 410 640Q407 715 372 814ZM429 808L408 673L415 758L449 796Z',.48);
  shade('M233 785Q361 687 413 570Q397 676 257 796ZM286 819L353 715Q306 748 304 830ZM358 828L401 700L392 815ZM440 782L421 722L458 802Z',.32);
 });
 l(wave,pearl,2.4);
 band(b);
 const r='M388 440C369 497 321 520 371 549C410 578 349 593 397 613C418 620 409 640 382 672C471 622 395 540 415 502C428 480 405 456 388 440Z';
 p(r,g(344,545,430,553,.43,.15,-.19,-.53,.17,.49));
 shade('M374 540Q407 549 394 579L412 565Q405 538 384 511ZM412 633L392 659L423 608L407 568Z');
 l('M388 443C369 497 321 520 371 549C410 578 349 593 397 613Q415 620 403 639',pearl,2.5);
 b.bead(392,467,5);
}
function culottes(prism,c,color){
 const b=atelier(c,color||(prism?amethyst:'#579682')),{p,l,g,glint,shade,bead}=b;
 const d='M289 436L411 443C433 495 433 577 462 668Q403 690 342 669L344 584L333 670Q280 683 219 650Q265 542 289 436Z';
 p(d,g(229,573,462,606,-.59,-.22,.19,.41,-.15,.09,-.42,.06,.33,.01,-.52));
 shade('M280 500L236 649L256 653L292 494ZM310 508L287 663L299 668ZM356 485L329 630L344 584L354 631L385 531L365 552L354 529ZM399 518L431 670L444 668Z');
 glint('M287 512L261 657L269 657ZM327 492L301 668L316 669ZM367 560L352 661L366 650ZM389 523L406 665L416 662Z',.37);
 l('M358 464L354 544L344 584M363 466Q374 538 354 542M398 470Q403 500 426 508M317 465Q300 501 269 510',-.59,1.75);
 if(prism){
  const facets=[
   ['M229 624L255 559L310 619L251 659Z',2],['M255 559L345 494L310 619Z',1],['M310 619L333 670L273 668Z',3],
   ['M381 465L407 468L411 550Z',1],['M407 469L427 526L411 550Z',2],
   ['M411 550L435 571L451 638L427 672Z',3],['M411 550L426 672L369 675Z',0]
  ];
  for(const [shape,i] of facets)p(shape,g(280,546,414,617,opal[i],tint(opal[i],.6),opal[i]),-.54,1.7);
  glint('M267 566L340 500L294 587ZM295 629L304 636L276 662ZM414 567L436 604L426 656ZM370 673L411 553L397 668Z');
  l('M255 561L308 619L344 495M370 673L410 555L426 671',pearl,1.8);
 }else{
  for(const [x,y,u,v] of [[307,464,251,654],[326,465,285,661],[385,465,393,676],[401,462,433,670]]){
   l('M'+x+' '+y+'L'+u+' '+v,-.59,3,.68);l('M'+(x+3)+' '+y+'L'+(u+3)+' '+v,.57,1.65);
  }
  l('M224 638Q273 666 335 658M344 656Q405 676 457 656',-.38,7);
  l('M226 637Q273 663 335 655M344 654Q405 673 456 653',.68,1.3);
  for(const x of [317,375])for(const y of [482,502])bead(x,y,4,gold);
 }
 l(d,-.67);band(b);
 bead(357,461,4,gold);b.star(355,459,4);
}

function denim(c,color,skin,card,rim){
 const b=atelier(c,color||'#456d98'),{p,l,g,glint,shade,inside,bead}=b;
 const thread='#dabf96';
 const front='M289 436Q349 438 410 444C435 519 419 565 425 662L431 754L433 928Q442 941 437 965Q400 979 333 960L330 748L340 575L299 715Q272 829 272 926L275 961Q249 975 165 960L168 921Q171 850 207 729L264 525Q268 480 289 436Z';
 // Seat the denim inside the actual boot top. Wide legs fall over low shoes.
 function panel(path){
  p(path,g(216,682,418,733,-.34,-.03,.23,-.15,-.51,-.18,.06,.28,-.16,-.4));
  inside(path,()=>{
   shade('M296 506Q302 567 242 694L264 633L275 571L254 609ZM319 516Q316 570 283 648Q305 591 304 552ZM374 515L334 566L368 543L353 589L389 551L366 559ZM388 564L372 735L356 874L353 724ZM396 580L420 719L407 688L420 729L411 767L408 656ZM222 715L191 881L182 904L202 811L181 861L214 750Z');
   glint('M283 527Q291 556 259 624Q282 552 283 527ZM304 548L263 676L302 579L297 583ZM319 524Q334 548 310 574L322 553ZM381 555L404 723L387 688L391 720L381 668ZM407 508L408 625L401 575ZM258 726Q221 849 238 904Q212 826 247 753ZM351 814L376 875L363 855L386 885L364 879Z',.17);
   for(let y=485;y<975;y+=7)l('M160 '+y+'l282 -17',.66,1,.055);
   if(!rim){
    shade('M163 947L241 925L190 945L232 949L266 927L274 938L226 960ZM339 942L374 929L395 936L427 900L417 923L436 924L389 951ZM363 893L342 883L343 872L407 913Z',.48);
    glint('M165 939L216 918L188 939ZM196 957L253 949L235 955ZM347 910L375 924L352 918ZM390 932L423 900L403 928Z',.29);
    l('M166 950Q214 966 274 952M332 951Q396 965 438 955',thread,1.6);
   }
   l('M279 476C258 590 228 665 210 744Q180 867 173 953M414 470Q417 607 418 685L425 959',thread,1.6,.83);
   l('M292 484C255 627 247 677 223 740M353 567L339 705M327 574Q300 638 282 732',-.57,1.6,.63);
  });
 }
 if(rim){
  const {near,far,rim:y}=rim;
  const side='M289 436Q349 438 410 444C435 519 419 565 425 662Q430 741 '+(far+23)+' '+(y+12)+'h-46L335 682L340 575L299 715Q'+(near+29)+' '+(y-16)+' '+(near+23)+' '+(y+12)+'h-46L209 741L264 525Q268 480 289 436Z';
  panel(side);
 }else panel(front);
 band(b);
 p('M284 465L321 468Q317 507 270 511ZM390 470L419 472L426 507Q392 509 390 470Z',g(270,462,272,510,-.49,.13),-.48,2.2);
 l('M320 468Q318 513 269 516M385 469Q388 508 425 512M360 469V532Q380 529 381 473',thread,1.7);
 for(const x of [312,398])p('M'+x+' 444l7 1l-3 31l-8 -2Z',-.11,-.59,1.3);
 for(const [x,y] of [[277,506],[315,475],[396,478],[421,502],[362,456]])bead(x,y,x===362?5:3,gold);
}

function snowBoots(c,color){
 const b=atelier(c,color||'#8eacdc'),{p,l,g,shade,glint,bead}=b;
 const heel=g(354,967,389,974,-.75,-.32,.56,-.42,-.7);
 p('M355 962L382 966L381 1004Q373 1011 358 1004Z',heel);
 p('M191 988L243 998L244 1011Q219 1020 195 1009Z',-.54);
 const far='M347 822Q349 880 358 924Q346 959 363 973L409 1002Q439 1014 453 998Q458 981 425 964Q411 952 404 932L407 823Z';
 const near='M215 824L274 820Q250 906 243 939Q255 972 250 994Q241 1019 197 1006Q184 995 191 968Q202 928 207 880Z';
 for(const [side,d] of [[false,near],[true,far]]){
  p(d,side?g(350,869,405,863,-.42,.01,.67,.17,-.26,.15):g(205,867,261,883,-.43,.07,.71,.05,-.3,.29,-.58));
  b.inside(d,()=>{
   shade('M211 830L277 828L269 859L226 842L204 859ZM348 831L407 836L410 855L384 848L354 859ZM197 944L221 935L248 937L206 944L233 951L199 952L215 960L194 965ZM355 910L403 896L363 913L406 919L388 930L418 925L371 939L399 941L388 952L352 943Z',.36);
   glint('M207 890L215 855L207 917ZM230 921L244 864L236 922ZM356 855L366 897L361 850ZM360 918L382 915L372 921ZM377 949L407 943L389 949Z',.49);
  });
  const seam=side?'M362 844L367 925M401 843L404 925':'M221 844L204 925M264 844L246 925';
  l(seam,-.58,1.7);l(seam,.69,.7);
  for(let i=0;i<6;i++){
   const x=side?382+i*.7:243-i*3.65,y=845+i*18,delta=side ? .7 : -3.65;
   if(i<5){
    const cords='M'+(x-15)+' '+y+'l'+(30+delta)+' 18 M'+(x+15)+' '+y+'l'+(-30+delta)+' 18';
    l(cords,-.47,5);l(cords,pearl,3.1);
   }
   for(const k of [-1,1])bead(x+15*k,y,3.35,silver);
  }
 }
 p('M191 977Q222 945 249 977L248 999Q217 1011 192 999ZM399 993Q408 965 425 965Q455 981 453 999Q441 1008 418 1002Z',g(223,961,222,1002,.18,.82,.38,-.29),-.51,1.7);
 p('M190 992Q219 1014 250 991L249 1004Q228 1027 192 1009ZM376 974Q429 1012 454 995L453 1005Q429 1019 391 994Z',g(190,996,189,1018,-.28,.62,-.58),-.76);
 glint('M199 983Q215 965 239 974Q216 970 206 985ZM405 985L425 980L443 986L420 984Z',.85);
 l('M201 973Q220 954 245 972M404 996Q413 974 430 970',.72,1.3);
 l('M196 995Q218 1009 245 995M411 995Q430 1004 450 996',pearl,1.9);
 fur(c,b,244,826,.08,75,31);fur(c,b,380,826,-.09,76,31);
 for(const [x,y] of [[237,847],[380,847]]){
  c.save();c.translate(x,y);
  p('M0 0C-22 -26 -35 11 -5 6L-15 30L1 8L18 25L8 5C30 13 31 -20 2 0Z',g(-13,-5,5,9,.16,.76,.24),-.59,1.4);
  shade('M-4 3Q-24 -7 -18 4ZM5 2L19 -5L18 2Z',.51);
  bead(0,2,4);c.restore();
 }
 snow(c,b,225,828,12);snow(c,b,361,826,12);
}
function heels(style,c,color,skin='#f4c8a2',card){
 skin=litSkin(skin);
 const sea=style==='sea',roseShoe=style==='rose',sky=style==='sky';
 const b=atelier(c,color||({sea:'#bce1df',rose:'#c33f66',sky:'#524685',glass:'#b693de'})[style]);
 const {p,l,g,shade,glint,bead,star,ink}=b;
 const trim=sky||roseShoe?gold:pearl;
 const leather=g(380,965,440,983,-.55,.04,.42,.08,-.24,.17);
 const sole=sky?gold:sea?'#ccad80':b.tone(-.61);
 // The far foot points away from the camera. This heel lands eleven units
 // above the closer toe, in the middle of the photographed ground shadow.
 p(roseShoe?'M356 954L380 965L369 1004L361 1005Z':'M356 955L382 967L382 1001L363 1004Z',g(356,969,382,968,-.59,.12,.72,-.29,-.58));
 p('M197 971L245 967L239 1010L200 1008Z',g(192,979,249,983,-.72,.03,-.44,-.68));
 const near='M202 940Q219 936 238 944L252 989Q253 1013 225 1015Q188 1013 191 991Z';
 const far='M361 937L391 950Q395 959 430 973Q452 977 457 994Q459 1010 428 1008C398 1008 393 978 361 974Q347 968 361 937Z';
 p(far,leather);p(near,g(193,966,245,969,-.44,.04,.61,.1,-.24));
 const lining=g(373,932,371,977,-.61,-.08,.26,-.21);
 const skinTone=g(0,933,0,991,skin,tint(skin,-.024),tint(skin,.07),skin);
 const insert='M201 942Q220 935 236 945L242 966Q220 978 199 967ZM366 935Q378 935 385 938Q397 958 433 973Q410 981 393 965L369 956Z';
 const foot='M205 935Q201 949 200 966Q220 978 241 968Q242 957 236 934M368 934L369 956Q393 963 405 972L433 973Q416 969 398 935';
 const open='M205 935Q201 947 200 971Q221 965 242 973Q240 951 236 934M368 934L367 956Q392 962 415 984L435 978Q407 951 398 935';
 if(card)p(insert,lining,-.52,1.55);
 else{
  p(sea?open:foot,skinTone,ink,1.35);
  shade('M368 938Q369 953 380 957L368 956ZM203 954L204 941L205 949L202 965Z',.18);
  glint('M208 947Q211 953 207 967L204 964ZM393 948L410 963L406 963Z',.20);
 }
 if(sea){
  l('M203 925L201 946M366 920L360 943',ink,7);
  l('M203 925L201 946M366 920L360 943',silver,4);
  if(!card){
   p('M200 970Q205 968 238 971L243 991Q241 1003 229 999Q216 1003 199 995ZM410 984Q414 974 427 969L451 986Q445 1000 423 995Z',skinTone,ink,1.4);
   glint('M206 988L218 986L235 990L221 988L216 990ZM426 989L444 985Q441 988 426 992Z',.30);
  }
  for(let i=0;i<5;i++){
   const x=201+i*8,y=994-Math.abs(i-2)*.95;
   if(!card){
    if(i){
     l('M'+(x-4)+' '+(y+3)+'l-1 -5M'+(420+i*5.4)+' '+(996-i*.84)+'l-2 -4',tint(skin,-.28),1);
    }
    l('M'+x+' '+y+'l3 .3',tint(skin,.48),2.2);
   }
   bead(x+3,y-15,5.3);bead(415+i*5,985-i*3.1,5.2);
  }
 }else{
  p('M191 987Q210 962 248 983Q257 1006 232 1010Q204 1014 191 996ZM400 987L419 968Q455 973 455 998Q440 1008 410 1000Z',g(420,971,423,1004,.47,.17,.42,-.28),-.51,1.4);
  glint('M203 987Q216 972 233 984Q211 982 204 993ZM421 978Q432 973 444 985L431 982Z',.83);
 }
 p('M191 995Q223 1012 252 992L250 1004Q243 1018 224 1018Q201 1018 192 1008ZM381 977Q430 1012 457 990L456 1000Q441 1018 407 999Z',sole,-.81,1.9);
 l('M192 998Q221 1017 251 997M411 997Q435 1008 454 998',trim,1.8);
 if(roseShoe){
  for(const [x,y] of [[220,977],[421,975]]){
   c.save();c.translate(x,y);
   p('M0 1Q-17 -15 -21 -8L-19 7Z M0 1L17 -12Q24 -14 21 6Z',g(-15,-7,-10,9,.47,-.27,.1),-.74,1.5);
   for(let i=0;i<6;i++){c.rotate(1.047);p('M0 0Q-16 -9 -6 -11Q3 -13 6 -5Z',g(-9,-11,1,0,.5,-.07,-.35),-.58,1);}
   bead(0,0,4,gold);c.restore();
  }
 }
 if(!roseShoe){
  const strap=sea?'M201 924Q216 928 236 924M361 918Q379 921 399 916':'M199 952Q220 945 241 953M373 958Q389 954 398 944';
  l(strap,ink,10);l(strap,sea?pearl:.15,7);l(strap,.67,1.6);
  bead(202,sea?924:952,5,trim);bead(sea?366:380,sea?918:956,5,trim);
 }
 if(sky){
  l('M202 898L237 922L200 948M235 898L201 922L237 946M366 896L398 916L375 953M398 894L365 919L393 947',-.65,6);
  l('M202 898L237 922L200 948M235 898L201 922L237 946M366 896L398 916L375 953M398 894L365 919L393 947',gold,3.6);
  l('M202 898Q218 902 236 898M366 896Q387 899 398 894',ink,6);
  l('M202 898Q218 902 236 898M366 896Q387 899 398 894',gold,3);
  for(const [x,y] of [[220,979],[425,974]]){star(x,y,13,gold);star(x,y,7);}
 }
}
