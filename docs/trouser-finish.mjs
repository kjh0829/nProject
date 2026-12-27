// The pocket flaps, knee folds, side tapes and gaiters are cast into the
// Blender plates. Follow their projected edges before the jacket and shoes
// cover them. Key by the actual cut, including a fallback to an older atlas.
const ink='#180f2b',light='#fff6e5',cool='#c6eaff';
const styles={
 'mens-pants0':'jeans','mens-pants1':'sport','mens-pants2':'cargo','mens-pants3':'dress',
 race:'sport',frost:'sport',dive:'sport',field:'cargo',safari:'cargo',
 messenger:'jeans',skate:'jeans',deck:'jeans',
 watch:'dress',rider:'dress',dress:'dress',hakama:'dress'
};

function waist({c,fill,line,detail,stud,seam},style,denim){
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
 fill('M108 79Q135 70 159 77L141 77L155 83ZM179 91L211 74L198 84L205 83Z',ink,.14);
 fill('M111 81Q132 82 147 85L128 88ZM180 95L205 86L192 94Z',light,.085);
}

// The near leg flexes higher and swings out. Keep the two highlights
// interrupted at their own knees and the crease on the load-bearing leg.
function pressed({fill,line,gleam},wide,silk){
 if(!silk){
  gleam('M128 92Q125 179 92 242L94 182Z',90,164,123,171,.22);
  gleam('M194 96Q212 168 201 264Q183 203 194 96',176,185,210,185,.18);
 }
 fill('M128 94L139 115Q123 203 94 244ZM208 90Q232 168 207 255Z',ink,.16);
 fill('M116 126L126 100Q112 187 89 233ZM204 105L205 251L199 165Z',light,.11);
 if(wide){
  fill('M98 150L70 244L80 246ZM112 204L90 276L81 367L107 273ZM177 129L184 261L191 202ZM226 165L214 275L221 401Z',ink,.23);
  line('M79 234L94 168M184 239L183 202M213 293L217 381',light,.19,2);
 }
}

// Trace the inside of the reflective tape; break the shine at the knee.
function sport({c,fill,line,gleam,detail},cut){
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
 gleam('M112 104L138 93Q114 204 86 237Z',81,196,124,204,.22);
 gleam('M186 103Q216 140 204 258L192 247Z',177,157,219,158,.19);
 fill('M100 120L114 110L81 238ZM219 190L214 251L206 257Z',cool,.15);
 if(cut==='dive'){
  line('M108 110L81 199M204 120L215 210M56 353L34 445M214 356L210 452',cool,.48,2);
  fill('M80 229L116 240L127 213L115 234ZM182 253L217 245L211 232L212 241Z',cool,.21);
 }
 c.restore();
}

function twill({line,fill,detail},denim){
 // The studio jeans already carry a double side seam and bleached knees.
 // Let the wider cuts keep their own cuff, pocket and knee silhouette.
 if(!denim){
  fill('M104 177Q102 219 85 238L88 219ZM189 162Q209 190 195 260L186 222Z',cool,.12);
  line('M74 228Q69 270 41 364M225 203L217 403',ink,.25,1.8);
 }
 fill('M57 324Q37 415 36 439L46 416ZM190 334L188 421Q196 389 190 334Z',cool,.105);
 fill('M28 426Q46 435 58 434L39 438L55 443ZM185 445L216 441L201 448Z',ink,.25);
 if(detail)line('M47 325L62 319M51 329L60 326M31 432L43 435M189 358L200 354M187 363L194 360M201 447L209 445',cool,.34*detail,1.1);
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
   fill('M-16 19L0 23L14 17L3 25L-1 24L-6 32L-15 27Z',light,.16);
   line('M-14 2L13 -1M-14 16L0 19L12 15',light,.33,1.6);
   if(detail)line('M-13 5L12 2',light,.37*detail,1,[2,3]);
  }else{
   if(near)c.transform(1,.035,-.26,1.04,111,110);
   else c.transform(.74,.035,0,1.05,213,115);
   fill('M-13 22L0 26L11 21L5 29L0 28L-4 51L-6 27Z',light,.16);
   line('M-12 2L11 1M-12 18L0 22L11 17M-11 54L0 57L10 53L11 25',light,.25,1.4);
   if(detail)line('M-10 5L10 4',light,.37*detail,1,[2,3]);
  }
  c.restore();
 }
}

function gaiters({gleam,line,fill},short){
 // The near gaiter follows the calf. Keep the shine inside its tapered welt.
 if(short){
  gleam('M32 432L51 432L34 459L26 462Z',20,441,45,450,.31);
  line('M31 426L63 427M185 426L211 427',light,.25,1.7);
 }else{
  gleam('M47 336L66 337Q54 411 34 449L28 431Z',29,388,66,401,.29);
  gleam('M183 336L199 337L196 447L186 415Z',172,390,206,388,.24);
  line('M80 339Q67 395 60 432M215 339L218 423',light,.14,2.3);
 }
 fill('M23 460L53 450L34 458L44 458L24 462ZM182 456L218 459L205 462Z',light,.14);
 line('M22 463Q42 461 61 463M181 464Q196 462 220 464',light,.25,1.5);
}

export function trouserFinish(b,key,item){
 const cut=key.replace('look-trouser-',''),style=styles[cut];
 if(!style)return;
 const {c,line,fill,detail}=b;
 const denim=key==='mens-pants0',boots=cut==='rider'||cut==='watch';
 c.save();
 // Origin of the trouser crop (185,430) relative to the material window.
 c.translate(40,200);
 waist(b,style,denim);
 if(style==='dress')pressed(b,cut==='hakama',item.edition==='rose-silk');
 if(style==='sport')sport(b,cut);
 if(style==='jeans')twill(b,denim);
 if(style==='cargo'||cut==='messenger'||cut==='skate')
  pockets(b,['safari','messenger','skate'].includes(cut),cut==='safari');
 if(!denim){
  // Tension across the bending knee, then the long fall of the calf.
  fill('M76 242Q88 249 110 253L85 252L98 256L81 253ZM113 264L93 278L99 270ZM182 277Q209 271 221 266L206 275L212 277L193 279ZM190 287L211 298L197 296Z',ink,.21);
  line('M78 242L101 249M93 263L110 260M188 276L216 267M185 286L204 295',light,.18,1.6);
  if(!boots){
   fill('M86 261L60 369L62 332L42 391L71 274ZM199 301Q202 360 195 390L185 314Z',cool,style==='sport'?.13:.085);
   fill('M86 291Q79 381 41 445ZM202 315Q225 367 203 453Z',ink,.15);
  }
 }
 if(boots)gaiters(b,cut==='watch');
 if(detail)line('M21 489Q40 493 60 490M182 490Q202 493 219 490',light,.45*detail,1.25,[3,2.4]);
 c.restore();
}
