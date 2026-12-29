import {studio,ink,light,silver,brass} from './mens-pigment.mjs';
import {rewardTrim} from './reward-tailoring.mjs';

// These are fittings on the existing jacket plates. Keep the original
// bolero, mantle, lining and cuff positions when the player changes dye.
const embroidery={
 'm-apple-pier-gold':'apple',
 'm-melon-market-gold':'market',
 'm-lemon-fair-gold':'parade',
 'm-ribbon-post-couture':'post',
 'm-kite-field-couture':'kite',
 'm-cocoa-hill-couture':'roast',
 'm-aurora-couture':'borealis',
 'm-meteor-couture':'orbit'
};
const scarlet='#b42b43',teal='#71dad6',pearl='#fff1cc';
function dress(c,hue,style){
 const {gradient,silk,fill,line,stud,star,oval}=studio(c);
 const braid=(d,w=5,color=brass)=>{
  line(d,ink,w+3);line(d,color,w);line(d,light,1.2,.8);
 };
 const metal=gradient(269,277,359,349,brass,pearl,'#ae672e',brass,light);
 if(style==='apple'){
  // Woven fruit patch on the turned-up shoulder.
  fill('M224 340Q241 287 276 277L291 304Q254 319 258 351Z',silk(230,282,281,330,hue,.53),ink);
  braid('M225 335L258 347M233 320L263 332',4);
  fill('M303 328C268 300 261 356 285 367Q300 374 307 369C345 377 347 302 303 328Z',gradient(271,315,340,355,ink,scarlet,'#f69472',scarlet,'#751638'),brass,3);
  fill('M303 327Q305 301 331 305Q327 321 303 327Z','#36856a',pearl,2);
  line('M303 329L296 310',brass,5);
  line('M282 342Q282 330 291 331',light,4);
  braid('M308 373Q346 405 385 364',4);
  for(const [x,y] of [[307,372],[347,386],[386,364]])stud(x,y,5,brass);
 }else if(style==='market'){
  // Diamond quilting with horn toggles and a narrow standing collar.
  fill('M318 273L353 326L372 270L393 385L365 412L313 397Z',silk(313,295,390,311,hue,.61),ink);
  for(let j=0;j<3;j++){
   const y=339+j*22;
   braid('M321 '+y+'q34 16 60 -2',7,teal);
   for(const x of [324,379])stud(x,y-1,6,brass);
  }
  fill('M251 292L268 307L251 326L232 308ZM418 294L433 307L418 326L401 308Z',metal,ink,2);
  for(const x of [251,418])stud(x,308,7,teal);
 }else if(style==='parade'){
  for(const [x,angle] of [[252,-.32],[417,.41]]){
   c.save();c.translate(x,278);c.rotate(angle);
   for(let i=-28;i<=28;i+=7){
    braid('M'+i+' 3v'+(38-Math.abs(i)*.4),4);
    stud(i,41-Math.abs(i)*.4,3,brass);
   }
   fill('M-36 -8Q0 -22 36 -6L34 10Q-6 2 -35 13Z',gradient(-36,0,36,0,brass,light,brass,'#874027'),ink);
   stud(8,-1,6);c.restore();
  }
  braid('M253 302Q287 414 348 346M258 303Q301 392 343 341',4,pearl);
  star(296,361,14);
 }else if(style==='post'){
  // Postal sash and a folded, wax-sealed envelope.
  braid('M393 272Q355 356 272 402',34);
  line('M393 272Q355 356 272 402',hue,27);
  line('M393 272Q355 356 272 402',pearl,3,1,[7,6]);
  c.save();c.translate(308,375);c.rotate(-.22);
  fill('M-42 -26H42V28H-42Z',gradient(-36,-25,35,24,pearl,light,'#d39968'),ink,2);
  line('M-41 26L0 -7L41 26',brass,3);
  fill('M-42 -26L0 6L42 -26Z',light,ink,2);
  stud(0,5,10,scarlet);c.restore();
 }else if(style==='kite'){
  fill('M280 270L351 322L397 257L439 326L371 305L360 387L320 306L237 339Z',silk(250,266,430,357,hue,.71),ink,2);
  fill('M245 332L282 278L314 301ZM378 299L395 267L427 316Z',gradient(261,298,424,300,teal,light,pearl,'#f29884'),brass,3);
  braid('M283 274L356 367L395 267',4);
  fill('M350 299L379 333L358 388L323 333Z',metal,ink);
  fill('M350 306L357 374L331 333Z',teal,pearl);
  star(351,331,16);
 }else if(style==='roast'){
  fill('M280 277L303 271L315 336L382 331L391 272L411 286L398 428L290 433Z',
   gradient(285,318,406,324,ink,'#8a472d','#c18355','#6b372b',ink),ink,2);
  line('M287 283L297 426L392 420L404 281M302 358L390 351',pearl,2,1,[4,4]);
  fill('M310 365L381 358L379 399L345 412L311 405Z',silk(310,362,378,394,hue),brass,2);
  for(const x of [304,391])stud(x,342,6,brass);
  oval(346,383,12,16,metal,ink,2);
  line('M348 368Q336 379 348 382Q356 390 344 398',ink,3);
 }else if(style==='borealis'){
  fill('M283 255L354 308L396 249L441 304L397 294L362 367L307 302L237 312Z',
   gradient(264,264,398,315,ink,teal,silver,light,teal,hue),ink,2);
  braid('M253 304L304 292L361 351L398 283L430 300',3,silver);
  for(let i=0;i<5;i++){
   const y=321-i*4,x=292-i*7;
   braid('M'+x+' '+y+'l13 28',5,silver);
  }
  for(let j=0;j<6;j++){
   c.save();c.translate(357,309);c.rotate(Math.PI*j/3);
   braid('M0 0V-25M-8 -21L0 -12L8 -21',2.8,silver);
   c.restore();
  }
  stud(357,309,7,teal);
 }else{
  braid('M264 281Q351 328 391 430',25);
  line('M264 281Q351 328 391 430',hue,17);
  for(const [x,y] of [[284,294],[305,308],[329,330],[353,358],[378,403]])star(x,y,11,pearl);
  c.save();c.translate(374,304);c.rotate(-.42);
  oval(0,0,25,25,gradient(-8,-21,9,21,pearl,silver,hue,ink),brass,2);
  line('M-24 -9C-99 -4 -12 25 42 6Q58 0 24 -8',brass,5);
  star(1,-10,12);star(45,-22,9);c.restore();
 }
}
export function festivalTrim(item){
 const style=embroidery[item?.id];
 if(!style||item.regular)return null;
 const existing=rewardTrim(item);
 return {...existing,bounds:existing?.bounds||[133,196,402,371],
  adorn(ctx,dye,skin,card,options){
   existing?.adorn?.(ctx,dye,skin,card,options);
   ctx.save();
   dress(ctx,dye||item.color,style);
   ctx.restore();
  }
 };
}
