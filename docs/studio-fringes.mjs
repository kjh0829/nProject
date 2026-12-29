// Keep the original lit crowns and ears. Replace the bangs on the cropped
// exposure, before sampling its colour range or finding the tips for dye.
const cuts={
 'hair-part':part,'hair-comma':comma,'hair-cloud':cloud,'hair-frost':frost
};
export const sculptedFringe=hair=>Object.hasOwn(cuts,hair);

export function shapeFringe(c,hair,x,y,density){
 const sculpt=cuts[hair];
 if(!sculpt)return;
 c.save();
 c.scale(density,density);c.translate(-x,-y);
 c.lineJoin='round';c.lineCap='round';
 function trace(d,ink,width){
  const p=new Path2D(d);
  if(width){c.lineWidth=width;c.strokeStyle=ink;c.stroke(p);}
  else {c.fillStyle=ink;c.fill(p);}
 }
 function lock(d,a,b,shades,rim){
  const g=c.createLinearGradient(...a,...b);
  shades.forEach((tone,i)=>g.addColorStop(i/(shades.length-1),tone));
  trace(d,g);trace(d,rim,.84);
 }
 sculpt(c,trace,lock);
 c.restore();
}

function part(c,trace){
 // Wide inverted V, curved away from the brows. The scalp belongs to
 // the face layer, so this opening also works for every other skin.
 const sweep='M310 151Q322 148 333 133Q340 122 346 122Q352 121 359 130Q367 139 378 142';
 c.save();c.globalCompositeOperation='destination-out';
 trace(sweep+'L368 162H310Z','#000');c.restore();
 trace(sweep,'#341b27cc',.94);
 trace('M313 152Q323 147 335 129Q340 122 345 122Q340 124 335 134Q325 151 313 152Z','#603438');
 trace('M319 144Q326 139 334 126Q331 135 319 144Z M351 122Q361 130 364 134Q359 131 351 122Z','#eaa17d88');
 trace('M334 133Q329 141 321 146M365 135Q370 140 378 140','#412332aa',.65);
 // Extend the near temple to a clean taper.
 trace('M298 149Q302 152 308 151Q303 157 305 176Q302 171 300 166Z','#512931');
 trace('M301 156Q304 153 305 153Q302 164 304 171Z','#985c4c88');
}


function comma(c,trace,lock){
 const shades=['#713831','#bc6d46','#e4a66b','#b9643e','#814033','#552833'];
 const outline='#582939';
 c.save();c.globalCompositeOperation='destination-out';
 trace('M331 132L346 120L366 130L371 152L320 156Z','#000');
 c.restore();
 lock('M348 112C364 104 372 120 371 134C371 146 360 151 354 143C361 145 364 140 360 134C354 127 342 126 348 112Z',
  [359,108],[368,146],shades,outline);
 trace('M353 114Q376 135 363 144Q370 137 353 114Z','#6b302f88');
 trace('M363 116Q372 126 369 135L368 131L367 132Z','#ffdaadaa');
 lock('M349 112C332 101 312 121 322 136C329 146 344 140 347 149C348 153 344 155 339 155C352 159 359 149 352 141C341 130 331 130 349 112Z',
  [324,114],[349,154],shades,outline);
 trace('M340 111C321 122 325 136 338 138Q318 133 328 120Z M340 131Q352 140 352 149Q357 141 340 131Z','#6d332b91');
 trace('M325 132Q333 141 344 140L337 135L337 138Q330 137 325 132Z M347 138Q358 147 347 154Q354 147 347 138Z','#ffca839e');
 trace('M347 110Q319 126 347 140M345 154Q355 150 347 143','#622b2f99',.6);
 trace('M329 128L331 123L332 127L335 124L334 132L333 129L331 132Z','#fff2bd82');
}

function frost(c,trace,lock){
 const shades=['#534d77','#a5a1ca','#e9e8ff','#b6b4dc','#656087'];
 lock('M311 128Q317 136 307 147L305 160L302 156L302 179Q294 155 298 146Z',[297,132],[307,159],shades,'#433755');
 trace('M301 169L297 151L308 137L302 151L302 158L300 156Z','#5b597c99');
 trace('M299 148L310 134L305 147L305 144Z','#fbfcffb3');
 lock('M320 124C337 111 356 123 368 138L360 135L376 156L349 140L354 155Q336 132 320 124Z',
  [342,114],[350,147],shades,'#524369');
 trace('M338 122Q348 125 362 142L352 134L354 138Z M329 123L340 129L338 126L345 132L341 130L347 140Z','#fffef9c7');
 trace('M334 122L343 123L357 132L350 129L362 141Z','#56517870');
 trace('M366 138Q380 147 378 158Q372 153 363 148L372 151Z','#565178');
}

function cloud(c,trace,lock){
 const shades=['#9d4027','#dc7540','#fbb463','#d66129','#863321'];
 const rim='#843729';
 // The tips roll back under the existing forelock, away from both brows.
 lock('M317 118C306 135 319 137 312 148C305 158 297 152 298 145C301 149 305 146 303 141C297 129 303 120 317 118Z',
  [303,119],[313,152],shades,rim);
 trace('M313 122Q308 126 309 132L306 129L306 135Q303 128 313 122Z','#ffe5adc0');
 trace('M313 121Q303 130 309 140Q313 151 301 151','#9a422978',.8);
 lock('M355 114C378 116 380 140 371 150C364 158 354 153 358 144C359 150 365 147 365 143C365 131 353 135 355 114Z',
  [367,114],[357,153],shades,rim);
 trace('M359 119Q359 130 367 132L363 128L366 129Q363 121 359 119Z','#ffe5ad93');
 trace('M357 118C363 136 378 141 364 152','#9c312885',.6);
 trace('M330 142C326 157 310 156 317 146Q317 151 324 145Z','#9b3f25');
 trace('M318 150Q322 154 326 146Q326 154 318 150Z','#f3a05c');
}
