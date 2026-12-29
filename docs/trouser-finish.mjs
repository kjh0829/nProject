// The pocket flaps, knee folds, side tapes and gaiters are cast into the
// Blender plates. Follow their projected edges before the jacket and shoes
// cover them. Key by the actual cut, including a fallback to an older atlas.
const ink='#180f2b',light='#fff6e5',cool='#c6eaff';
const styles={
 'mens-pants0':'jeans','mens-pants1':'sport','mens-pants2':'cargo','mens-pants3':'dress',
 breeze:'jeans',sprint:'sport',porter:'jeans',concert:'dress',disco:'jeans',parade:'sport',
 ranger:'utility',supply:'utility',
 race:'sport',frost:'sport',dive:'sport',field:'cargo',safari:'cargo',
 messenger:'jeans',skate:'jeans',deck:'jeans',
 watch:'dress',rider:'dress',dress:'dress',hakama:'dress'
};

// Projected folds run from left to right. A short lit lip rolls into a
// deeper shadow on the downward face. Vary the width with fabric weight.
// Coordinates are fixed like the stitches, so the brush can reuse the paths.
function fold({c,fill,detail},x,y,u,v,endX,endY,depth,strength=1){
 // The pulling side carries most of the weight. Fade the free end into
 // the cloth and soften the shadow below the ridge without a canvas blur.
 const right=x>165;
 const fade=c.createLinearGradient(x,y,endX,endY);
 fade.addColorStop(0,right?'#180f2b00':ink);
 fade.addColorStop(.48,ink);
 fade.addColorStop(1,right?ink:'#180f2b00');
 const curve='M'+x+' '+y+'Q'+u+' '+v+' '+endX+' '+endY+'Q';
 const face=weight=>curve+(u+weight*depth*(right?.8:-.8))+' '+(v+depth*weight)+' '+x+' '+y+'Z';
 fill(face(3.4),fade,.10*strength);
 fill(face(1.55),fade,.19*strength);
 fill(face(-.9),light,(.088+.052*detail)*strength);
}

function waist(b,style,cut){
 const denim=cut==='mens-pants0';
 const {c,fill,line,detail,stud,seam}=b;
 // Slightly tilted waistband and underturn. The track cut has elastic
 // instead of the two belt loops and fly button.
 fill('M108 4L211 9L214 28Q163 30 108 24Z',ink,.17);
 line('M109 24Q166 30 215 28',ink,.64,1.9);
 line('M108 26Q174 32 215 30',light,.18,1.4);
 if(style==='sport'){
  if(detail){
   c.save();
   c.lineCap='butt';
   line('M114 15L209 19',light,.16*detail,12,[1.25,4]);
   c.restore();
  }
 }else{
  fill('M132 5L141 6L138 28L128 27ZM194 8L201 8L204 30L196 30Z',ink,.38);
  line('M135 6L131 25M196 9L198 28',light,.25,1.65);
  stud(177,18);
 }
 if(style==='jeans'&&!denim){
  seam('M143 36Q132 56 111 59M187 36L185 65Q185 76 172 79',3);
  seam('M205 39Q206 57 220 65',-3);
 }else if(!denim){
  fill('M143 32L136 51L121 59L121 65L140 54L146 34ZM206 36L212 57L224 67L221 59Z',ink,.24);
  line('M146 34L140 54L126 63M206 41L212 58L220 64M186 36L184 65L176 77',light,.21,1.6);
  if(detail)line('M143 33L136 51L124 58M190 37L188 68L179 82',light,.38*detail,1,[2.5,3]);
 }
 // Draw folds from the pocket opening. Leave the fly, fork and chain
 // attachments clear. Pressed wool barely gathers here.
 const give=style==='dress'?.52:style==='sport'?.78:1;
 fold(b,110,76,129,75,157,84,4.4,give);
 fold(b,179,95,207,85,216,72,3.1,give*.76);
 if(style==='jeans')fold(b,117,77,128,81,145,89,2,.72);
 // The far clasp is cast into the wool. Seat the other end of the chain
 // at the projected first point of the studio braid.
 if(cut==='watch'||cut==='messenger'||cut==='dress')stud(122.1,66.6);
}

// Follow the two pressed ridges in menswear.trousers. The crease on the
// forward leg veers away from the supporting knee. Its break sits higher.
function pressed(b,cut,silk){
 const {c,fill,gleam}=b;
 if(!silk){
  gleam('M121 103C111 126 107 157 101 177Q94 221 87 240Q90 211 93 170Q98 133 121 103Z',83,167,121,176,.17);
  gleam('M199 107Q194 184 198 252Q182 190 199 107Z',172,182,206,182,.135);
 }
 fill('M119 109Q110 148 107 175Q102 213 89 239C98 194 97 156 119 109ZM199 115Q206 166 198 251Q196 157 199 115Z',ink,.24);
 fold(b,74,242,86,248,102,250,3.5,.8);
 fold(b,83,269,91,264,101,259,2,.62);
 fold(b,186,276,203,274,219,266,2.7,.69);
 // End the pressed crease where the calf disappears inside each gaiter.
 c.save();
 c.beginPath();c.rect(0,285,250,cut==='rider'?35:cut==='watch'?126:158);c.clip();
 fill('M77 292Q68 347 55 383Q47 406 39 454C45 400 62 349 77 292ZM196 299Q204 340 196 452Q197 402 196 299Z',ink,.26);
 if(!silk)fill('M77 290Q56 366 43 431Q46 384 77 290ZM196 305Q195 402 196 432Q185 365 196 305Z',light,.09);
 c.restore();
 if(cut==='hakama'){
  // A deeper return on both broad pleats. These fall to the rolled cuff.
  fill('M89 144Q78 216 60 282Q73 231 89 144ZM112 210Q100 305 63 429Q80 355 112 210ZM173 137Q191 271 175 410Q180 293 173 137ZM225 184Q211 277 220 439Q201 356 225 184Z',ink,.27);
  fill('M65 245Q77 203 83 157Q71 201 65 245ZM208 269Q214 376 209 427Q205 364 208 269Z',light,.13);
 }else if(cut!=='rider'&&cut!=='watch'){
  fold(b,26,458,35,465,50,466,3.2,.83);
  fold(b,188,467,204,466,216,459,2.4,.67);
 }
}

// Trace the inside of the reflective tape; break the shine at the knee.
function sport(b,cut){
 const {c,fill,line,gleam,detail}=b;
 c.save();
 // Leave the gold binding and its underturn in front of the stripe.
 if(cut!=='mens-pants1'){
  c.beginPath();
  c.rect(0,0,250,480);
  const race=cut==='race';
  for(const h of race?[153,171]:[194]){
   c.moveTo(74,h-5);
   c.quadraticCurveTo(107,h+17,143,h+17);
   c.lineTo(143,h+24);
   c.quadraticCurveTo(107,h+24,74,h+2);
   c.closePath();
   c.moveTo(170,h+24);
   c.quadraticCurveTo(199,h+24,234,h+1);
   c.lineTo(234,h+8);
   c.quadraticCurveTo(199,h+31,170,h+31);
   c.closePath();
  }
  c.clip('evenodd');
 }
 if(cut!=='dive'){
  line('M94 121Q82 184 77 234M223 128Q227 192 219 256',ink,.27,2.2);
  if(detail)line('M97 121Q84 193 80 234M219 126Q222 199 217 256',light,.44*detail,1.3,[4,3]);
 }
 // Bias the knit sheen toward the raised parts of the moving thigh.
 // Let the light break at the compression folds, clear of the side tape.
 gleam('M130 98Q111 131 103 176Q95 218 78 238Q90 201 92 170Q97 126 130 98Z',82,158,121,167,.225);
 gleam('M192 108Q207 151 194 256Q185 216 189 172Q191 144 192 108Z',179,167,207,168,.16);
 fill('M130 139Q119 219 94 242Q118 195 130 139ZM207 183Q217 225 204 258Q208 242 207 183Z',ink,.16);
 fold(b,99,114,115,118,137,138,3.4,.61);
 fold(b,179,138,195,132,219,113,3.2,.53);
 fold(b,73,240,85,249,106,250,5.2,1.05);
 fold(b,75,253,84,251,91,254,2.2,.72);
 fold(b,79,272,100,260,113,258,3.5,.87);
 fold(b,181,278,198,277,220,265,4.1,.89);
 fold(b,184,288,194,288,209,298,2.7,.74);
 gleam('M84 277Q74 303 65 349Q61 365 42 412Q59 313 84 277Z',39,339,81,348,.225);
 gleam('M188 305Q200 344 191 418Q186 336 188 305Z',177,367,207,366,.15);
 if(cut!=='dive'){
  // Small stacks gather at the elastic ankle. The diving cut lies flat.
  fold(b,30,452,43,446,58,446,3.4,.82);
  fold(b,30,461,41,466,53,466,4.1,1);
  fold(b,185,455,201,458,209,464,2.8,.72);
  fold(b,188,469,199,465,213,461,4.2,.91);
 }else{
  line('M108 110L81 199M204 120L215 210M56 353L34 445M214 356L210 452',cool,.48,2);
  fill('M80 229L116 240L127 213L115 234ZM182 253L217 245L211 232L212 241Z',cool,.21);
 }
 c.restore();
}

function twill(b,cut){
 const {line,fill,detail}=b;
 // The base jeans already have a denim wash and twin side seams. Here the
 // stiff weft catches in short fans at the knee and at the back of the turn.
 if(cut==='mens-pants0'){
  fold(b,76,246,91,247,107,240,2.8,.51);
  fold(b,73,266,91,257,108,261,4.3,.66);
  fold(b,188,257,202,264,217,263,3.8,.59);
  fold(b,100,113,114,118,136,137,4.4,.54);
 }else{
  fill('M110 178Q94 209 83 242Q87 214 110 178ZM189 158Q207 218 191 261Q193 201 189 158Z',cool,.115);
  fill('M74 228Q69 270 41 364Q66 263 74 228ZM225 203L217 403Q218 305 225 203Z',ink,.25);
  fold(b,70,241,89,248,103,249,5.5,.75);
  fold(b,71,268,89,271,111,258,4.3,.69);
  fold(b,184,276,204,272,224,266,4.2,.7);
 }
 if(cut==='deck')fold(b,100,113,114,118,136,137,4.2,.48);
 fold(b,180,139,203,128,215,113,4,.55);
 fill('M69 280Q62 338 43 383Q57 335 69 280ZM189 314Q198 367 188 410Q190 368 189 314Z',cool,.093);
 fill('M88 277Q87 313 59 393Q75 334 88 277ZM210 295Q220 376 204 430Q212 384 210 295Z',ink,.135);
 fold(b,30,427,45,434,60,431,4.5,.94);
 fold(b,181,447,196,439,215,440,4.3,.72);
 if(cut==='skate'||cut==='deck'){
  fold(b,36,448,46,440,68,434,4.6,.78);
  fold(b,182,427,204,429,221,439,4.4,.75);
 }else{
  fold(b,32,456,42,461,56,462,4.1,.94);
  fold(b,186,468,205,466,215,459,3.4,.89);
 }
 if(detail)line('M76 271L85 268M79 274L83 273M35 432L43 435M185 445L197 442M196 447L206 444',cool,.23*detail,1.05);
}

// Cotton canvas holds a box pleat beneath the pocket. Tension starts below
// the gusset, turns over the raised knee and releases into a broad soft fold.
function cargo(b){
 const {fill}=b;
 fill('M111 176Q99 200 83 235Q89 206 111 176ZM191 189Q202 204 191 258Q187 207 191 189Z',light,.095);
 fill('M84 170Q103 181 120 158Q112 176 96 182Q92 182 85 196ZM199 176Q217 185 224 172Q221 188 208 185L190 198Z',ink,.15);
 fold(b,92,183,111,176,120,158,4.8,.74);
 fold(b,183,203,195,189,220,180,4.8,.63);
 fold(b,71,239,82,247,110,253,7,1.04);
 fold(b,81,272,95,263,115,255,5,.78);
 fold(b,185,277,204,274,220,265,5.2,.86);
 fold(b,181,282,194,290,211,298,3.7,.68);
 fill('M85 270Q60 328 50 401Q42 376 65 308ZM184 308Q194 323 190 396Q183 366 184 308Z',light,.085);
 fill('M102 276Q74 321 62 406Q78 355 82 329ZM211 308Q220 348 206 430Q210 369 211 308Z',ink,.15);
 fold(b,28,448,48,449,63,435,4.2,.86);
 fold(b,28,458,41,465,54,465,5.2,.97);
 fold(b,186,468,206,465,216,457,4.8,.85);
}

function pockets({c,fill,line,detail},patch,both){
 // Project the flap centres after menswear.stride(), relative to (185,430).
 // The far pocket is foreshortened. The inset flap also turns with the thigh.
 for(const near of [true,false]){
  if(!near&&!both&&patch)continue;
  c.save();
  if(patch){
   if(near)c.transform(1,.035,-.17,1.03,107,107);
   else c.transform(.72,.035,-.03,1.02,216,113);
   fill('M-16 19Q-2 25 14 17L12 23Q0 26 -16 22ZM-13 60Q6 69 15 57Q13 71 3 71Z',ink,.28);
   fill('M-13 22Q-7 34 -11 55Q-5 49 -4 31ZM3 55Q11 43 10 26Q16 46 3 55Z',light,.09);
   fill('M-16 19L0 23L14 17L3 25L-1 24L-6 32L-15 27Z',light,.16);
   line('M-14 2L13 -1M-14 16L0 19L12 15',light,.33,1.6);
   if(detail)line('M-13 5L12 2',light,.37*detail,1,[2,3]);
  }else{
   if(near)c.transform(1,.035,-.26,1.04,111,110);
   else c.transform(.74,.035,0,1.05,213,115);
   fill('M-14 20L0 24L12 19L11 24L1 29L-13 25ZM0 28L7 53L0 56Z',ink,.32);
   fill('M-13 22L0 26L11 21L5 29L0 28L-4 51L-6 27Z',light,.16);
   line('M-12 2L11 1M-12 18L0 22L11 17M-11 54L0 57L10 53L11 25',light,.25,1.4);
   if(detail)line('M-10 5L10 4',light,.37*detail,1,[2,3]);
  }
  c.restore();
 }
}

function gaiters(b,short){
 const {gleam,line,fill}=b;
 // The edge of each leather cuff casts a narrow shadow. Its brushed return
 // curves over the calf and loses its shine in the crease above the shoe.
 if(short){
  gleam('M31 433Q40 437 51 433Q38 451 26 460Q26 443 31 433Z',18,435,52,454,.26);
  gleam('M183 435Q194 438 202 435L193 453Q185 449 183 435Z',172,437,211,450,.17);
  line('M35 427Q48 430 63 428M185 427Q196 429 210 428',light,.19,1.4);
 }else{
  gleam('M50 338Q56 341 69 340C59 362 58 411 35 445Q31 414 50 338Z',19,374,77,386,.25);
  gleam('M181 342Q188 345 202 342C193 375 201 414 190 442Q178 405 181 342Z',167,375,205,374,.19);
  fill('M79 343Q64 386 60 425Q59 391 79 343ZM215 344Q220 382 216 427Z',light,.12);
 }
 fold(b,23,457,36,451,57,451,3.9,.88);
 fold(b,182,452,204,460,220,455,3.7,.76);
 line('M22 463Q42 461 61 463M181 464Q196 462 220 464',light,.22,1.5);
}

export function trouserFinish(b,key,item){
 const cut=key.replace('look-trouser-',''),style=styles[cut];
 if(!style)return;
 const {c,line,detail}=b;
 const boots=cut==='rider'||cut==='watch';
 c.save();
 // Origin of the trouser crop (185,430) relative to the material window.
 c.translate(40,200);
 waist(b,style,cut);
 // Exposed ankles are finished by the skin pass, never by denim or seam tools.
 if(['breeze','sprint','porter'].includes(cut)){
  c.beginPath();c.rect(-40,0,310,390);c.clip();
 }
 if(style==='dress')pressed(b,cut,item.edition==='rose-silk');
 if(style==='sport')sport(b,cut);
 if(style==='jeans')twill(b,cut);
 if(style==='cargo')cargo(b);
 if(style==='cargo'||cut==='messenger'||cut==='skate')
  pockets(b,['safari','messenger','skate'].includes(cut),cut==='safari');
 if(boots)gaiters(b,cut==='watch');
 if(detail)line('M21 489Q40 493 60 490M182 490Q202 493 219 490',light,.45*detail,1.25,[3,2.4]);
 c.restore();
}
