import {finishMensJacket} from './menswear-details.mjs?v=3';
import {trouserFinish} from './trouser-finish.mjs?v=3';
import {shoeDetails} from './wardrobe-shoes.mjs?v=4';
import {finishWomensTop} from './womenswear-details.mjs?v=2';
import {finishWomensBottom} from './womenswear-bottom.mjs';

// Reflected light and seams on the fixed Blender camera. Paths are local to
// the 350 × 800 tailoring window (145,230), independent of crop and zoom.
const ink='#211632', light='#fff7e6', flax='#ffda93';
// Only fixed sewing paths from this module are cached. A row of ribs can
// reuse the same path, at any scale, without retaining a canvas or bitmap.
const paths=new Map();
function path(d){
 if(!paths.has(d))paths.set(d,new Path2D(d));
 return paths.get(d);
}
function brush(c,scale){
 const detail=Math.min(1,Math.max(0,(scale-.32)/.55));
 function fill(d,color,alpha){
  c.globalAlpha=alpha;c.fillStyle=color;c.fill(path(d));
 }
 function line(d,color,alpha,width=1,dash=[]){
  c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;
  c.setLineDash(dash);c.stroke(path(d));
 }
 // A narrow core over a soft field. Use the same light direction for both models.
 function gleam(d,x,y,x2,y2,strength){
  const field=c.createLinearGradient(x,y,x2,y2);
  for(const [t,a] of [[0,0],[.28,.26],[.49,1],[.56,.82],[.73,.34],[1,0]]){
   field.addColorStop(t,'rgba(255,249,232,'+a+')');
  }
  fill(d,field,strength);
 }
 function seam(d,offset=3){
  line(d,ink,.54,2.2);
  c.save();c.translate(offset,1);
  line(d,light,.18,1.6);
  if(detail)line(d,flax,.8*detail,1,[3.4,2.8]);
  c.restore();
 }
 function stud(x,y){
  for(const [r,dy,color] of [[2.65,.5,ink],[2,0,'#bc7439'],[1.8,-.45,flax],[.97,-.9,light]]){
   c.globalAlpha=.9;c.fillStyle=color;c.beginPath();c.arc(x,y+dy,r,0,Math.PI*2);c.fill();
  }
 }
 return {c,detail,fill,line,gleam,seam,stud};
}

// Matte jersey holds light over a broad area. Follow the sleeve heads,
// elbows and pocket instead of painting a glossy stripe across the chest.
function cotton({c,detail,line,fill},tee,bib){
 // The paired overalls shot already includes both straps. Confine sleeve
 // lighting to the sides of the photographed bib (x=278..434).
 if(bib){
  c.beginPath();
  c.rect(0,0,278-145,250);
  c.rect(434-145,0,350-(434-145),250);
  c.clip();
 }
 if(tee){
  fill('M109 89Q115 59 137 46Q119 69 116 99ZM147 89Q153 64 147 46Q157 67 151 78Z',light,.23);
  fill('M151 53Q162 71 146 104L151 81Z',ink,.17);
  if(detail)line('M104 102Q120 114 139 116',ink,.25*detail,1.2,[2,2]);
  return;
 }
 fill('M102 120Q117 55 146 42Q151 85 125 134L127 120L109 156ZM233 39Q258 55 263 84L251 68Z',light,.18);
 fill('M88 169L120 160L101 169L114 169L102 174ZM276 155L298 172L287 158L301 166Z',ink,.18);
 line('M92 175L112 170M280 158L290 166',light,.27,2);
 line('M143 43Q161 68 145 119M241 40Q253 63 269 104',ink,.13,2.3);
 if(bib)return;
 fill('M151 142Q174 151 216 144L186 151L203 152L156 161ZM146 208L180 210L161 213L181 220Z',ink,.115);
 fill('M158 163L194 154L184 162ZM172 209L151 206L167 201ZM185 178L178 214L164 221Z',light,.14);
}

function knit({c,detail,line,fill,gleam},hoodie,bib){
 // Rib pairs follow the elbow and twist at the hem. Suppress the narrow
 // return stroke in small cards instead of putting a grid over every fabric.
 function ribs(path,count,step,strength,rise=0){
  c.save();
  for(let j=0;j<count;j++){
   line(path,ink,strength*(.36+.64*detail),1.55);
   if(detail){
    c.save();c.translate(1.65,0);
    line(path,light,strength*detail*.78,1.15);
    c.restore();
   }
   c.translate(step,rise);
  }
  c.restore();
 }
 if(hoodie){
  ribs('M138 227L139 240',24,5.6,.20,.31);
  ribs('M40 236L37 245',6,5.4,.22,1.55);
  ribs('M291 242L294 252',6,5.1,.22,-1.55);
  line('M137 226L272 233M38 233L73 243M288 241L319 231',ink,.4,1.5);
  fill('M138 146Q170 155 233 146Q166 160 138 153M68 154Q81 161 96 150Q85 168 68 154M270 148L300 162Q281 161 270 148',ink,.21);
  fill('M130 99Q135 131 161 154L140 144ZM252 101L254 135L235 174Q245 144 240 143ZM136 179L175 185L149 189L163 196Z',ink,.14);
  fill('M138 159L190 151L151 164ZM124 82L143 47L133 78ZM143 202L172 207L145 208Z',light,.16);
  line('M111 59Q124 75 119 112M246 45Q256 79 265 100',ink,.18,2.4);
  gleam('M69 136Q98 99 97 58Q112 93 82 134Z',71,100,111,110,.22);
  return;
 }
 if(!bib){
  ribs('M164 68Q176 120 164 163Q157 183 150 213',17,6.1,.103,.95);
  ribs('M152 219L147 246',21,6.05,.20,.65);
  line('M151 216Q196 222 273 232',ink,.25,1.7);
  line('M152 218Q196 224 273 234',light,.33,1);
  fill('M167 169Q181 177 224 177Q186 182 167 169M156 197Q179 201 208 216Q176 205 156 197',light,.14);
 }
 ribs('M127 49Q112 74 98 135Q86 171 46 241',6,5.3,.123,1.3);
 ribs('M268 149Q278 185 297 250',5,4.9,.115,-1.2);
 ribs('M44 249L36 262',6,5,.19,1.9);
 ribs('M294 257L300 273',5,5.2,.20,-1.65);
 line('M44 247L77 259M292 254L318 248',ink,.28,1.8);
}

// Double topstitching, brass rivets, fold shadows and directional fading.
function denim({c,detail,seam,stud,fill,gleam,line},male){
 // Bleached diagonal twill breaks up near the bends. Fade it out in the
 // shop cards and keep it inside the knee rather than the outside seam.
 function wear(x,y,angle,strength){
  c.save();
  c.translate(x,y);c.rotate(angle);
  const wash=c.createRadialGradient(0,0,0,0,0,21);
  wash.addColorStop(0,'rgba(235,245,255,.26)');
  wash.addColorStop(1,'rgba(235,245,255,0)');
  c.scale(1,1.95);
  c.globalAlpha=strength;c.fillStyle=wash;c.fillRect(-21,-21,42,42);
  if(detail){
   c.scale(1,1/1.95);
   line('M-9 -11L3 -16M-2 -11L8 -15M-14 -2L-6 -5M-12 1L4 -5M1 0L12 -5M-5 6L13 -1M-8 11L6 6',light,.16*detail*strength,1);
  }
  c.restore();
 }
 if(male){
  // The fly follows the turned jacket. The far leg is carrying the
  // weight, while the near seam bends out towards the relaxed foot.
  seam('M170 243Q163 258 145 267',3);
  seam('M249 247Q249 260 262 268',-3);
  seam('M224 241L223 274L210 286',-3);
  seam('M135 279Q124 355 108 449C102 495 71 586 66 674');
  seam('M259 279Q269 370 264 468L255 674',-3);
  stud(147,269);stud(260,269);
  wear(139,432,.22,.85);wear(238,444,.01,.57);
  gleam('M139 284Q184 289 157 359L122 451Q122 325 139 284',118,330,175,346,.17);
  gleam('M214 293Q247 273 248 292Q256 354 246 449L228 430Z',206,345,262,341,.145);
  fill('M124 474L152 462Q134 501 127 539L132 489ZM215 499L224 475Q225 526 220 591ZM87 652L105 649L91 656Z',ink,.18);
  fill('M108 477L122 472L87 590ZM233 485L240 491L232 601Z',light,.105);
  fill('M111 458L146 443L130 456L141 458L117 462M221 450L260 466L228 463L245 475L225 462',ink,.27);
  line('M114 463L138 461M221 451L244 461',light,.28,1.6);
 }else{
  seam('M197 263Q180 277 151 267',-2);
  seam('M256 264Q266 277 276 270',-2);
  seam('M237 262L238 283L230 291',-3);
  seam('M140 271C109 343 158 402 111 487C73 548 82 588 67 646');
  seam('M277 285Q268 371 262 460L253 645',-3);
  stud(153,267);stud(195,264);stud(258,266);
  wear(146,459,.29,.85);wear(235,467,.02,.57);
  gleam('M157 281Q205 294 169 367Q154 419 127 457Q150 401 138 351Q135 312 157 281Z',133,323,192,334,.17);
  gleam('M218 318Q247 283 260 287L261 344L238 449Q225 416 218 318',210,350,262,346,.15);
  fill('M117 511L136 503L110 560L119 524ZM212 542L220 500L221 574ZM87 623L105 617L91 625Z',ink,.19);
  fill('M105 510L117 504L81 583ZM228 514L236 522L228 601Z',light,.12);
  fill('M108 493L143 469L118 492L136 491L110 501M219 481L259 496L227 492L248 504L220 494',ink,.24);
  line('M109 503L128 496M221 482L245 492',light,.31,1.5);
 }
}

function silkSkirt({c,line,fill},long){
 // The folds fan out from the waistband. A soft lobe moves along each
 // fold, with a shorter, brighter return where it turns toward the light.
 const length=long?227:90;
 c.save();
 c.translate(0,258);
 c.scale(1,length/100);
 function lobe(x,drift,y,w,h,alpha,shade=false){
  c.save();
  c.transform(1,0,drift/100,1,x,0);
  c.translate(0,y);c.scale(w,h);
  const color=shade?'35,13,51':'255,249,238';
  const grad=c.createRadialGradient(0,0,0,0,0,1);
  for(const [t,a] of [[0,1],[.3,.72],[.67,.21],[1,0]])grad.addColorStop(t,'rgba('+color+','+a+')');
  c.fillStyle=grad;c.globalAlpha=alpha;
  c.fillRect(-1,-1,2,2);
  c.restore();
 }
 for(const [x,drift,w,y] of [[150,-38,13,63],[174,-18,16,46],[214,1,21,56],[253,17,14,42],[273,29,10,68]]){
  lobe(x-w*.72,drift,53,w*.60,46,.37,true);
  lobe(x,drift,y,w,Math.min(y,100-y),.46);
  lobe(x-w*.14,drift,y-4,w*.23,19,.35);
  lobe(x+3,drift,y+9,w*.35,4,.28);
 }
 c.restore();
 if(long){
  fill('M131 387Q149 366 165 365L153 372ZM205 374Q218 365 230 369L216 370Z',light,.17);
  line('M143 380L137 402M211 355L210 383M257 321L260 344',light,.2,1.25);
 }
}
function satin({gleam,fill},male,lower,bib=false){
 if(male&&lower){
  gleam('M149 306L180 284L146 441L127 484Z',126,366,172,377,.38);
  gleam('M207 292L234 287L249 472L222 434Z',197,343,251,337,.32);
  gleam('M133 491L87 655L72 679L108 544Z',71,605,102,609,.28);
  gleam('M220 481L240 503L236 678L222 618Z',208,570,243,569,.28);
 }else if(male){
  gleam('M128 75L211 190L159 114Z',148,138,163,129,.60);
  gleam('M229 67L222 142L247 76Z',210,110,231,117,.52);
  gleam('M65 135Q78 53 108 42L83 119Z',64,91,101,103,.48);
  gleam('M257 50Q300 61 296 133L277 110Z',257,75,295,68,.46);
  fill('M55 187L75 159L50 226M290 159L303 204L315 222',light,.24);
 }else{
  gleam('M78 130L123 64L89 143L66 158Z',73,111,113,131,.49);
  gleam('M86 170Q62 214 41 226L57 198Z',44,193,78,212,.42);
  gleam('M274 157L304 195L321 245L292 212Z',277,213,318,192,.45);
  if(!bib)gleam('M170 76L223 121L195 112Z M154 164L208 121L190 149Z',179,123,206,154,.37);
 }
}

function leather({gleam,fill,line},male,loafers){
 if(male){
  // A soft reflected arc over the curved leather and a short specular
  // edge. Move the second highlight towards the toe on the turned foot.
  gleam('M55 763Q78 732 108 760Q111 771 86 768Q62 769 55 763Z',71,742,91,774,loafers?.42:.74);
  gleam('M229 753Q264 731 301 750L294 757Q260 747 239 758Z',253,729,268,764,loafers?.28:.42);
  gleam('M62 765Q77 750 99 761C84 758 75 763 68 766Q62 768 62 765Z',80,754,80,771,loafers?.38:.27);
  gleam('M271 749Q284 745 297 754Q286 751 279 751Q273 751 271 749Z',287,744,284,756,loafers?.40:.30);
  line('M69 761Q76 757 83 758M278 749Q283 748 286 750',light,loafers?.41:.27,1.12);
  fill('M54 731Q64 751 72 749L57 755ZM221 739L229 734L242 749L230 744Z',ink,.24);
  gleam('M57 721L65 712L64 741L57 750ZM218 701L230 710L226 733L218 715Z',0,707,0,746,.34);
  line('M58 754Q61 750 66 747',light,.25,1.28);
  if(!loafers)gleam('M58 692L71 696L64 725L58 717Z M225 692L239 698L232 720L225 710Z',69,694,61,721,.34);
 }else{
  gleam('M58 760Q73 738 101 757Q82 752 79 766Q76 762 58 760Z',77,745,71,779,.42);
  gleam('M258 737Q286 747 302 763L281 761L263 752Z',284,742,275,762,.54);
  fill('M62 757Q71 750 87 754L79 755L75 758ZM272 749L285 753L290 758L278 754Z',light,.63);
  line('M58 763Q75 781 99 774M257 757Q277 771 301 767',ink,.34,1.4);
  line('M56 733Q56 724 62 715M258 718Q273 739 289 744M59 753Q64 748 75 747',light,.32,1.7);
  fill('M56 733L86 729L71 735L77 736L53 742ZM239 721L257 727L250 731L270 745Z',ink,.21);
  gleam('M67 715L75 708Q73 726 80 742L73 735L69 737Z',61,724,81,722,.32);
 }
}

// The top is photographed together with the skirt or jeans. Use the studio's
// visibility plate to keep the lower material behind the shirt or coat.
function underHem(c,draw,scale,density,[sheet,[,x,y,sx,sy,w,h]]){
 const tile=document.createElement('canvas');
 tile.width=275*density;tile.height=400*density;
 try{
  const g=tile.getContext('2d');
  g.lineCap='round';g.lineJoin='round';
  g.scale(density,density);g.translate(-40,-250);
  draw(brush(g,scale));
  g.globalAlpha=1;g.globalCompositeOperation='destination-in';
  g.beginPath();g.rect(40,250,275,180);g.clip();
  g.drawImage(sheet,sx,sy,w,h,x-145,y-230,w,h);
  c.drawImage(tile,40,250,275,400);
 }finally{tile.width=tile.height=0;}
}

// Return a finish for this exact cut. Dyes replace the pigment, never the
// identity of the material. Normal and detail plates share camera coordinates.
export function materialPass(key,outfit,items,scale,fit){
 const paired=key===outfit.top+'_'+outfit.bottom;
 const upper=paired||key===outfit.top,lower=paired||key===outfit.bottom;
 const bib=!!fit.lower.bib;
 let front,back;
 if(upper){
  if(items.top.edition==='rose-silk'&&['top-blossom','mens-jacket2','look-jacket-2'].includes(outfit.top))front=b=>satin(b,!!items.top.plate,false,bib);
  else if(outfit.top==='top-mint'||outfit.top==='top-stripe')front=b=>cotton(b,outfit.top==='top-stripe',paired&&bib);
  else if(outfit.top==='top-coral')front=b=>knit(b,false,bib);
  else if(['mens-jacket3','look-jacket-3'].includes(outfit.top))front=b=>knit(b,true,false);
 }
 if(lower){
  if(outfit.bottom==='bottom-denim'||outfit.bottom==='mens-pants0')back=b=>denim(b,!!items.bottom.plate);
  else if(outfit.bottom==='bottom-nocturne')back=b=>silkSkirt(b,true);
  else if(items.bottom.edition==='rose-silk'){
   if(outfit.bottom==='mens-pants3')back=b=>satin(b,true,true);
   if(outfit.bottom==='bottom-blossom')back=b=>silkSkirt(b,false);
  }
 }
 // Follow the actual hem on paired photos, including the sloping rib of
 // the hoodie. Overalls sit in front, except under the two coat panels.
 if((lower||key===fit.lower.bib)&&outfit.bottom.startsWith('bottom-')&&!fit.replaceSkirt){
  const base=back,part=paired?'whole':key===fit.lower.bib?'bib':'legs';
  back=b=>{base?.(b);finishWomensBottom(b,outfit.bottom,part);};
 }
 const jacket=upper&&(key.startsWith('mens-jacket')||key.startsWith('look-jacket-'));
 const blouse=upper&&outfit.top.startsWith('top-')&&outfit.top!=='top-night';
 const trousers=lower&&items.bottom.plate;
 if(key.startsWith('look-skirt-')||key.startsWith('look-hip-'))back=b=>finishWomensBottom(b,key,'legs');
 const shoes=key===outfit.shoes||key.startsWith('look-boot-')||key.startsWith('look-shoe-');
 if(shoes){
  if(key==='shoes-red'||key==='shoes-star')front=b=>leather(b,false,false);
  if(key==='mens-kicks1'||key==='mens-kicks2')front=b=>leather(b,true,key==='mens-kicks2');
 }
 if(!front&&!back&&!jacket&&!blouse&&!trousers&&!shoes)return;
 return (c,x,y,density,opening)=>{
  c.save();
  c.globalCompositeOperation='source-atop';
  c.scale(density,density);c.translate(145-x,230-y);
  c.lineJoin='round';c.lineCap='round';
  const tools=brush(c,scale);
  if(back&&paired&&(opening||fit.upper?.opening)){
   if(opening)underHem(c,back,scale,density,opening);
  }
  else back?.(tools);
  if(trousers)trouserFinish(tools,outfit.bottom,items.bottom);
  front?.(tools);
  if(blouse)finishWomensTop(tools,outfit.top,paired&&bib);
  if(jacket)finishMensJacket(tools,key,items.top.trim);
  if(shoes)shoeDetails(tools,key,items.shoes);
  c.restore();
 };
}
