// Embroideries over existing shirts. Keep the photograph and its original
// sleeve seams, collar, fasteners and dye mask visible around the appliqué.
import {studio,light,brass,silver,ink,tint} from './mens-pigment.mjs';
const trim={
 'm-top-blossom':'cherry','m-coral-reef-top':'coral','m-lemon-fair-top':'lemon','m-aurora-spotlight':'aurora',
 'm-top-forest':'trail','m-prism-workshop-top':'spectrum','m-snow-lake-top':'snow',
 'm-melon-market-top':'melon','m-evergreen-top':'fir',
 'm-top-cafe':'velvet','m-starlight-station-top':'starlight','m-brass-tower-top':'time',
 'm-meteor-spotlight':'comet','m-shell-bay-top':'wave','m-ivy-maze-top':'ivy',
 'm-meteor-top':'speed','m-night-sky-top':'galaxy'
};
export function jacketTrim(item){
 const motif=trim[item.id];
 if(!motif)return;
 return {bounds:[175,209,307,330],adorn(c,dye){stitch(c,motif,dye||item.color)}};
}
function stitch(c,id,hue){
 const {silk,fill,line,stud,star,oval}=studio(c);
 const dark=tint(hue,-.7),satin=sel=>silk(288,320,360,339,sel);
 const gold=satin('#f4c270'),ivory=satin('#fff9e9');
 const cord=(path,col=brass,w=4)=>{
  line(path,ink,w+2);line(path,col,w);line(path,light,1,.77);
 };
 switch(id){
  case 'cherry':
   line('M298 401Q305 364 337 346L350 328M309 374L304 347',dark,4);
   for(const [x,y,r] of [[319,358,18],[304,345,9],[347,332,11],[300,386,8]]){
    c.save();c.translate(x,y);
    for(let i=0;i<5;i++){
     c.rotate(Math.PI*.4);oval(0,-r*.57,r*.38,r*.6,silk(0,-r,0,0,'#ffe2f3'),'#833a60',1.5);
     line('M0 0V-9','#eb7198',2);
    }
    stud(0,0,4,brass);c.restore();
   }
   break;
  case 'coral':
   fill('M287 342Q312 327 341 347Q352 355 361 351L364 381Q334 356 293 371Z',satin('#44cec9'),dark);
   cord('M289 354Q300 344 319 355T362 365M376 362Q391 371 405 350',light,6);
   for(const [x,y] of [[316,324],[327,313],[302,382]])stud(x,y,5);
   break;
  case 'lemon':
   oval(320,355,30,30,ivory,ink,2);
   oval(320,355,25,25,satin('#facc39'),'#d6a42b');
   for(let i=0;i<8;i++){
    const t=i*Math.PI/4;
    c.beginPath();c.moveTo(320,355);c.lineTo(320+24*Math.cos(t),355+24*Math.sin(t));c.strokeStyle=light;c.lineWidth=2;c.stroke();
   }
   fill('M322 326Q328 306 349 311Q337 328 322 326Z','#7dc687',ink);
   break;
  case 'aurora':
   fill('M288 324L318 375L357 309L322 401L293 362Z',satin('#83fadd'),dark);
   fill('M310 318L323 349L352 307L320 375Z',satin('#ec9bd9'),light);
   star(320,379,15);star(391,340,17);
   break;
  case 'trail':
   fill('M298 380L327 320L353 355L371 335L398 380Z',satin('#285f53'),ink,2);
   fill('M311 354L327 320L350 352L333 343L330 351L323 341Z M358 351L371 335L385 357L370 348Z',ivory,dark);
   cord('M299 386H400',brass);
   break;
  case 'spectrum':
   fill('M291 322L340 371L399 309L398 338L342 396L293 350Z',satin('#b5cbf9'),dark);
   cord('M294 337L342 383L397 326',light,6);
   fill('M342 343L358 364L342 383L326 364Z',satin('#9769cd'),light,2);
   star(343,364,11);break;
  case 'snow':
   c.save();c.translate(346,358);
   for(let i=0;i<6;i++){
    c.rotate(Math.PI/3);cord('M0 0V-37M-9 -28L0 -18L9 -28',silver,5);
   }
   stud(0,0,8);c.restore();break;
  case 'melon':
   fill('M299 343L389 325Q395 373 351 382Q310 390 299 343Z',satin('#83cb89'),dark,2);
   fill('M304 345L383 329Q384 369 348 375Q317 378 304 345Z',satin('#ffd799'),light,3);
   for(let i=0;i<5;i++)oval(321+12*i,351+10*Math.sin(i*.8)-3*i,2.3,4,dark);
   break;
  case 'fir':
   for(const [x,y] of [[310,376],[370,370],[344,388]]){
    c.save();c.translate(x,y);
    fill('M0 -60L-15 -36H-8L-21 -18H-11L-24 0H24L11 -18H21L8 -36H15Z',silk(-19,-32,16,-29,'#388979'),light,2);
    line('M0 -44V3M-8 -19L0 -13L8 -19',light,2);c.restore();
   }
   break;
  case 'velvet':
   fill('M289 303L325 293L348 351L317 320L309 344Z M390 288L408 295L388 327L394 315L374 350Z',satin('#422535'),ink);
   fill('M299 378L340 375L337 390L304 390Z M388 376L405 374L404 388L392 388Z',satin('#653d41'),dark);
   cord('M301 380L338 378M390 378L404 376',brass,2);break;
  case 'starlight':
   fill('M290 313Q312 324 335 315V344Q329 363 315 369Q298 360 294 344Z',satin('#23385b'),brass,3);
   star(314,339,21,gold);star(315,337,10);
   cord('M297 384H337M299 395H339',brass,4);break;
  case 'time':
   cord('M298 339Q313 410 351 354M305 338Q318 387 349 351',brass);
   oval(312,333,17,19,gold,ink,2);oval(312,333,13,15,light,dark);
   line('M312 322V333L319 336',dark,2);stud(312,333,2,brass);
   break;
  case 'comet':
   fill('M287 303Q333 347 354 372Q318 357 294 337Z',satin('#cc5a49'),dark);
   cord('M291 320L341 359M293 338L319 355',brass);
   star(343,362,24);star(340,365,12,brass);break;
  case 'wave':
   fill('M282 342Q311 308 336 339Q345 350 363 342L365 376Q330 365 296 381Z',satin('#52799a'),dark);
   line('M288 348Q312 325 334 350Q348 365 363 354M377 352Q398 346 405 334',light,7);
   line('M294 364Q313 350 334 363T364 367',silver,4);break;
  case 'ivy':
   cord('M300 401Q300 345 347 307',brass,3);
   for(let i=0;i<6;i++){
    c.save();c.translate(301+i*i*1.5,391-i*15);c.scale(i%2?1:-1,1);
    fill('M0 0Q4 -20 27 -18Q25 -1 0 0Z',silk(0,0,25,-18,'#63a979'),light);
    line('M1 -1L19 -13',light);c.restore();
   }
   break;
  case 'speed':
   for(let i=0;i<3;i++)cord('M'+(286+4*i)+' '+(328+18*i)+'L354 '+(282+18*i),i===1?'#ec6759':light,9);
   break;
  case 'galaxy':
   line('M299 284L323 340L302 371L333 403L317 449L348 470',brass,2.5);
   for(const [x,y] of [[299,284],[323,340],[302,371],[333,403],[317,449],[348,470]]){
    star(x,y,15,brass);star(x,y,10);
   }
 }
}
