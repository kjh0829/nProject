import {poseFrame} from './studio-movement.mjs';
import {studioPose,poseStage} from './studio-poses.mjs';
import {tailoredParts,partFrame,tailorOrder,drawPart} from './studio-capsules.mjs';
import {accessoryDetails,drawSmallAccessory} from './accessory-details.mjs';
import {outfitFit,upperFit} from './avatar-garment-fit.mjs?v=2';
import {collectionCut} from './collection-cuts.mjs';
import {materialPass} from './wardrobe-materials.mjs?v=11';
import {paintMenswear} from './menswear-paint.mjs?v=5';
import {forBody,garmentSlots,isFor} from './menswear.mjs';
import {finishHair} from './atelier-paint.mjs?v=9';
import {sculptedFringe} from './studio-fringes.mjs';
import {womenCuts,drawWomenHair} from './studio-hair-women.mjs';
import {accessoryCuts,drawAccessory,drawSatchel} from './studio-accessories.mjs';
import {hatCuts,clipCrown,drawHat} from './studio-hats.mjs';
import {palette as ink,roseGold} from './atelier-color.mjs';
import {studioSkin,releasePortrait,portraitPixels} from './studio-palette.mjs?v=10';
import {drawFabric} from './wardrobe-fabric.mjs?v=9';
import {editionById} from './editions.mjs';
import {msg} from './locale.mjs';
// Assembled garment photographs and interchangeable studio details on one Canvas 2D surface.
import {starterOutfit,maleStarter, itemById, longHair, runwayHair, studioSkins as skins, studioFaces as faces} from './avatar-data.mjs';

const root = new URL('./assets/studio-wardrobe/', import.meta.url);
const limits = {texturePixels: 8_000_000, surfacePixels: 1_600_000, dimension: 1600};
// Item IDs also identify old saved outfits and cached pre-studio catalog entries.
const longCuts=new Set([...longHair,...runwayHair].map(cut=>cut.id));
const sheets = new Map();
let manifest, longCatalog, texturePixels = 0, queued = 0, working = 0, purge = false;
let queue = Promise.resolve();
let requests = new AbortController();

function fetchAsset(name) {
  const url=new URL(name,root);
  return fetch(globalThis.runway?.art?.[url.pathname]||url, {signal: requests.signal, mode: 'same-origin'});
}

async function catalog(long, male) {
  const load = async name => {
    const response = await fetchAsset(name);
    if (!response.ok) throw Error(msg('옷장 이미지 목록을 열 수 없어요.'));
    return response.json();
  };
  manifest ??= Promise.all([load('manifest.json?v=38'), load('outfits-v1.json?v=15')])
    .then(([parts, outfits]) => ({...parts,...outfits}))
    .catch(error => { manifest = undefined; throw error; });
  if (!long) return manifest;
  longCatalog ??= Promise.all([manifest,load('long-hair-v2.json?v=10')])
    .then(([base,hair])=>{
      // Retain inventory keys, but never substitute the other head's plates.
      const shared={...base,...hair};
      const fitted={...base};
      for(const [key,plate] of Object.entries(hair)){
        if(key.startsWith('male-hair-'))fitted[key.slice(5)]=plate;
      }
      return {shared,fitted};
    })
    .catch(error=>{longCatalog=undefined;throw error;});
  const {shared,fitted}=await longCatalog;
  return male?fitted:shared;
}

function release(name) {
  const sheet = sheets.get(name);
  texturePixels -= sheet.width * sheet.height;
  sheets.delete(name);
  releasePortrait(sheet);
  sheet.close?.();
}

// Start only the current home outfit's downloads in parallel. Decoding and
// bitmap admission stay in the normal drawing order, under the same pixel cap.
const warming=new Map();
function warm(name){
  if(!name||sheets.has(name)||warming.has(name))return;
  const url=new URL(name,root);
  if(url.origin!==root.origin)return;
  const image=new Image();
  image.src=url.href;
  warming.set(name,image);
}
function stopWarming(){
  for(const image of warming.values())image.removeAttribute('src');
  warming.clear();
}

async function texture(name) {
  if (sheets.has(name)) {
    const hit = sheets.get(name);
    sheets.delete(name);
    sheets.set(name, hit);
    return hit;
  }
  const url = new URL(name, root);
  if (url.origin !== root.origin) throw Error(msg('옷장 이미지를 열 수 없어요.'));
  const signal = requests.signal;
  const image = warming.get(name)||new Image();
  warming.delete(name);
  // Let the browser manage image requests across document navigation.
  const cancel = () => image.removeAttribute('src');
  signal.addEventListener('abort', cancel, {once:true});
  let bitmap;
  try {
    if(!image.src)image.src=url.href;
    await image.decode();
    signal.throwIfAborted();
    bitmap = typeof createImageBitmap === 'function' ? await createImageBitmap(image) : image;
  } catch (error) {
    signal.throwIfAborted();
    throw error;
  } finally {
    signal.removeEventListener('abort', cancel);
  }
  const size = bitmap.width * bitmap.height;
  while (sheets.size && texturePixels + size > limits.texturePixels) release(sheets.keys().next().value);
  sheets.set(name, bitmap);
  texturePixels += size;
  return bitmap;
}

function releaseSheets() {
  for (const name of sheets.keys()) release(name);
  purge = false;
}

export function clearAvatarTextureCache() {
  stopWarming();
  requests.abort();
  requests = new AbortController();
  if (working) purge = true;
  else releaseSheets();
}
export const avatarCanvasStats = () => ({texturePixels, portraitPixels:portraitPixels(), textureCount: sheets.size, working, queued, limits});

function fittedOutfit(input,body) {
  const outfit = {...(body==='male'?maleStarter:starterOutfit)};
  for (const slot of Object.keys(outfit)) {
    const item=itemById(input?.[slot]);
    if (item?.slot===slot && (slot!=='hair'||isFor(item,body))) outfit[slot]=item.id;
  }
  return outfit;
}

// Retain pre-fitted photos for unchanged combinations. A recut style or
// new crown uses its own layers, shared by the picker, stage and export.
const newCrowns=new Set(['hat-blossom','hat-coast','hat-starlit']);
function separateHat({hat,hair}){
  return hat && (newCrowns.has(hat) || womenCuts[hair] || sculptedFringe(hair));
}
function wornHair(outfit){
  return outfit.hat && !separateHat(outfit) ? outfit.hair+'_'+outfit.hat : outfit.hair;
}
function rearHair(hair){
  return (womenCuts[hair]?.back || itemById(hair)?.style==='long') && hair+'-back';
}

// Use the same head size regardless of hair length in the rack. The
// larger hair view includes the ends, even when a high hat is worn.
function headFrame(outfit,options,layers){
  const hat=hatCuts[outfit.hat]?.frame;
  const y=hat?Math.min(38,hat[1]-12):58;
  if(options.framing==='portrait'){
    // Compose in the model's camera before the second sitter is mirrored.
    // Keep space for the raised hand even in the rounded corners of a print.
    if(options.upperBody){
      if(options.pose==='wave')return [184,y-12,378,444-y];
      if(options.pose==='victory')return [93,y-24,402,461-y];
      return [150,y-12,370,492-y];
    }
    // The far edge of the woven brim swings right at full shoulder tilt.
    if(outfit.hat==='hat-blossom'&&options.pose==='victory')return [210,y,268,392-y];
    return [202,y,268,392-y];
  }
  if(options.focusSlot==='hat'||options.thumbnail){
    if(hat)return [199,10,270,270];
    return [222,58,224,224];
  }
  const front=womenCuts[outfit.hair]?.front;
  const rear=womenCuts[outfit.hair]?.back;
  const back=layers[outfit.hair+'-back'];
  const bottom=Math.max(276,front?front[1]+front[3]+10:0,rear?rear[1]+rear[3]+10:0,back?back[2]+back[6]+8:0);
  return bottom>300?[166,y,340,bottom-y]:[198,y,274,bottom-y];
}

function propFrame(id){
  // Remove the long shoulder return from the postman's product card.
  if(id==='acc-bag')return [187,422,154,166];
  const card=accessoryCuts[id]?.card;
  if(!card)return;
  const [x,y,w,h]=card,pad=Math.max(4,Math.max(w,h)*.065);
  return [x-pad,y-pad,w+2*pad,h+2*pad];
}

// The guard cuts share two mirrored dress sashes. Position ornaments
// below the fringe on the uncovered half of each jacket.
const guardMounts=new Map([
  ['m-brass-tower-gold',[293,353]],['m-meteor-gold',[293,353]],
  ['m-starlight-station-gold',[380,361]],['m-kite-field-gold',[380,361]]
]);
function pinPosition(pin,outfit,male,fit,coat){
  // The enamel collection and the original photographed brooches have
  // different centres. Fit both on exposed cloth, clear of shoulder fringe,
  // the dress sash and the pocket square. The cape has one shared clasp.
  if(pin?.style==='pin'||pin?.style==='brooch'){
    const mount=outfit.top==='evergreen-couture'?[341,312]:
      outfit.top==='m-top-night'?[289,340]:guardMounts.get(outfit.top);
    if(mount){
      const [x,y]=pin.style==='pin'?[365,308]:[303,291];
      return [mount[0]-x,mount[1]-y];
    }
  }
  const hood=fit.upper.type==='hoodie',long=itemById(outfit.hair)?.style==='long';
  // These front locks reach the left chest. Place the pin just inside
  // their ends, clear of the hood cords and above the kangaroo pocket.
  // The photographed ribbon and the enamel pins use different origins.
  const sideLock=!male&&long&&[
    'hair-chocolate','hair-ebony','hair-mist','hair-low','hair-ribbon','hair-plait'
  ].includes(outfit.hair);
  const brass=!male && itemById(outfit.top)?.edition==='brass-tower';
  if(pin?.style==='brooch'){
    if(brass)return [41,49];
    if(male)return hood?[-19,20]:[-6,6];
    if(hood&&sideLock)return [21,44];
    if(long)return hood?[15,34]:[35,15];
    if(!hood&&(outfit.hair==='hair-lilac'||outfit.hair==='hair-silver'))return [14,17];
    return hood?[-9,19]:[0,0];
  }
  if(pin?.style!=='pin')return [0,0];
  if(brass)return [6,33];
  if(male)return hood?[23,9]:[19,0];
  if(sideLock&&hood)return [-45,26];
  // On an open coat the outer lapel passes under the braid. Fasten the
  // pin to the exposed knit instead, clear of both the lock and the buttons.
  if(sideLock&&(coat||fit.upper.type==='split-jacket'))return [-10,13];
  if(hood)return long?[-60,18]:[-54,-9];
  return [fit.upper.type==='split-jacket'?9:coat?21:long?-17:0,0];
}

// In camera space, so the near and far heels stay on the floor even when
// the mirror changes aspect ratio. Keep the export and fitting masks clear.
function groundShoes(ctx,male,step){
  const soles=male?[[224,1018,41],[405,1008,54]]:[[224,1018,38],[405,1007,54]];
  for(const [x,y,span] of soles){
    ctx.save();
    const [px,py,alpha=1]=step?step(x,y):[x,y];
    ctx.translate(px,py);ctx.globalAlpha*=alpha;
    ctx.scale(span*1.32,10);
    const ink=ctx.createRadialGradient(0,0,0,0,0,1);
    ink.addColorStop(0,'rgba(64,26,59,.40)');
    ink.addColorStop(.58,'rgba(88,39,62,.17)');
    ink.addColorStop(1,'rgba(109,49,78,0)');
    ctx.fillStyle=ink;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
}
const fullFrame = [160, -100, 700, 1640];
function framing(options, outfit, layers, train, cuts, fit, cape) {
  if (options.frame || !['portrait','slot'].includes(options.framing)) {
    const [x, y, w, h] = options.frame || fullFrame;
    return [340 + (x-528)*.6183, 1015 + (y-1508)*.6183, w*.6183, h*.6183];
  }
  if(options.framing==='portrait'||['hair','hat'].includes(options.focusSlot))return headFrame(outfit,options,layers);
  if(options.focusSlot==='accessory'){
    const frame=propFrame(outfit.accessory);
    if(frame)return frame;
  }
  if (options.framing === 'slot') {
    const id = outfit[options.focusSlot];
    if (id && layers[id]) {
      let [,x,y,,,w,h] = layers[id];
      const cut=cuts[options.focusSlot];
      for(const extra of [cut?.part,cut?.back,options.focusSlot==='top'&&train,cape]){
        if(!extra||extra===id)continue;
        const [,a,b,,,cw,ch]=layers[extra];
        w=Math.max(x+w,a+cw)-Math.min(x,a);
        h=Math.max(y+h,b+ch)-Math.min(y,b);
        x=Math.min(x,a);
        y=Math.min(y,b);
      }
      // The sash on the dew shawl extends below its photographed hem.
      if(cape==='cape-1')h=Math.max(h,548-y);
      if(options.focusSlot==='bottom'&&fit.lower.crop)h=fit.lower.crop+3-y;
      const top = options.focusSlot==='bottom' && fit.lower.bib ? layers[fit.lower.bib][2] : y;
      const pad = Math.max(8, Math.max(w,y+h-top)*.065);
      return [x-pad, top-pad, w+2*pad, y+h-top+2*pad];
    }
  }
  return framing({},outfit,layers);
}

function costume(outfit, skin, expression, options, male, fit) {
  // Every rack card starts with just its own plate. A crop of the full
  // outfit can include another garment, the model's skin or a handbag.
  if(options.framing==='slot' && garmentSlots.includes(options.focusSlot)){
    const slot=options.focusSlot;
    return slot==='bottom'&&fit.lower.bib ? [outfit.bottom,fit.lower.bib] : [outfit[slot]];
  }
  if(options.framing==='slot' && options.focusSlot==='accessory' && outfit.accessory)return [outfit.accessory];
  if(male){
    const {top,bottom,shoes,hair,accessory}=outfit;
    const perched=itemById(accessory)?.style==='bird';
    return [rearHair(hair),skin+'-hands',skin+'-face-'+expression,
      bottom,shoes,top,!perched&&accessory,wornHair(outfit),perched&&accessory].filter(Boolean);
  }
  const {top, bottom, shoes, accessory} = outfit;
  const lowShoe = !['boots','star'].includes(itemById(shoes).style);
  const perched = itemById(accessory)?.style === 'bird';
  return [
    // Lengths sit behind the shoulders. The exposed face and the matching
    // pre-fitted hat/fringe keep the same depth order as every studio cut.
    rearHair(outfit.hair),
    fit.lower.legs && skin+'-legs', skin+(fit.upper.arms ? '-arms' : '-hands'),
    skin+'-face-'+expression, top+'_'+bottom,
    lowShoe && fit.lower.cuff, shoes,
    !perched && accessory, wornHair(outfit), perched && accessory,
  ].filter(Boolean);
}

// A thick plait occupies the old perch. Move the feet with the rail and
// fasten its inner end to the sleeve, rather than the moving lock.
const outerPerch=hair=>hair==='hair-plait'||hair==='hair-ribbon';
function shoulderClasp(ctx,outer){
  ctx.save();
  ctx.lineCap='round';
  const stem=new Path2D(outer?'M219 287Q240 282 256 291L267 298':'M262 278Q278 273 297 278L307 284');
  for(const [color,width] of [['#743e31',4],['#ffc472',2]]){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(stem);
  }
  ctx.lineWidth=1;
  ctx.fillStyle='#f8bf61';
  if(outer){
    ctx.strokeStyle='#81452d';
    ctx.beginPath();ctx.arc(267,298,4.6,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#fff1ae';ctx.beginPath();ctx.arc(266,297,2,0,Math.PI*2);ctx.fill();
    ctx.restore();
    return;
  }
  const leaves=new Path2D('M293 277Q295 269 304 271Q301 278 293 277 M300 280Q309 276 315 282Q307 285 300 280 M300 280Q293 281 294 288Q300 287 300 280');
  ctx.strokeStyle='#81452d';
  ctx.fill(leaves);ctx.stroke(leaves);
  ctx.fillStyle='#fff1ae';
  ctx.fill(new Path2D('M294 276L301 272L297 276 M302 280L311 281L306 282'));
  ctx.restore();
}

async function drawShoulderAccessory(ctx, bitmap, sprite, surface, perched, density=1, finish, scale=1, male, motion, setBag, sash) {
  const [,x,y,sx,sy,w,h] = sprite;
  const [sheet,px,py,tx,ty,pw,ph] = surface;
  const cut = document.createElement('canvas');
  let retained=false;
  const sample=perched?Math.min(3,Math.ceil(scale)):density;
  cut.width=w*sample; cut.height=h*sample;
  try {
    const c=cut.getContext('2d');
    c.scale(sample,sample);
    c.drawImage(bitmap,sx,sy,w,h,0,0,w,h);
    finish?.(c,x,y,1);
    c.beginPath();
    if (perched) {
      // The near foot grips the front of the sleeve. A long curl can pass
      // over the far toes where they turn back under the belly.
      c.moveTo(275-x,269-y);
      c.quadraticCurveTo(281-x,270-y,288-x,266-y);
      c.lineTo(288-x,h);
      c.lineTo(276-x,h);
      c.closePath();
    } else {
      // Only the strap return wraps behind the shirt. Keep the hanging
      // satchel whole even where it extends past the hip silhouette.
      c.rect(0,0,w,278-y);
    }
    c.clip();
    c.globalCompositeOperation=perched ? 'destination-out' : 'destination-in';
    c.drawImage(await texture(sheet),tx,ty,pw,ph,px-x,py-y,pw/density,ph/density);
    if(perched)ctx.drawImage(cut,x,y,w,h);
    else if(setBag){
      setBag((target,frame)=>drawSatchel(target,cut,x,y,w,h,male,frame,sash),cut);
      retained=true;
    }else drawSatchel(ctx,cut,x,y,w,h,male,motion,sash);
  } finally { if(!retained)cut.width=cut.height=0; }
}

// A cut belongs to a single equipped slot, even when all three come from
// different sets. Old cached manifests can still use the original garment.
function fitCollection(items,outfit,layers,tailored,fabric,male){
  const cuts={};
  for(const slot of garmentSlots){
    const item=items[slot],cut=item.regular&&collectionCut(item);
    if(!cut || (cut.part&&!layers[cut.part]) || (cut.back&&!layers[cut.back]))continue;
    cuts[slot]=cut;
    const color=fabric[slot]?.custom||fabric[slot]?.fair?fabric[slot].color:cut.color;
    const piece={slot,color,pattern:null};
    for(const key of [cut.part,cut.back])if(key)tailored[key]=piece;
    if(male){
      if(slot==='bottom')outfit.bottom=cut.part;
      else {
        if(cut.lining&&layers[cut.lining])outfit.top=cut.lining;
        tailored[outfit[slot]]={...item,color,pattern:null};
      }
    }else if(item.base){
      fabric[slot]={slot,color,custom:fabric[slot]?.custom};
    }
  }
  return cuts;
}

function dressCollection(order,cuts,outfit,male,fit,rim){
  const pair=outfit.top+'_'+outfit.bottom;
  const upper=male||!order.includes(pair)?outfit.top:pair;
  const lower=male||!order.includes(pair)?outfit.bottom:pair;
  function after(key,part){
    const i=order.indexOf(key);
    if(part && i>=0)order.splice(i+1,0,part);
  }
  if(cuts.top && order.includes(upper)){
    after(upper,cuts.top.part);
    if(cuts.top.back)order.unshift(cuts.top.back);
  }
  if(!male)after(lower,cuts.bottom?.part);
  // Flares break over low shoes and ankle boots. Taller shafts take
  // precedence and receive the same tucked cuff as straight trousers.
  if(fit.lower.flare && !rim && order.includes(lower) && order.includes(outfit.shoes)){
    order.splice(order.indexOf(outfit.shoes),1);
    order.splice(order.indexOf(lower),0,outfit.shoes);
  }
  after(outfit.shoes,cuts.shoes?.part);
}

// The Blender exposure uses the same posed meshes as the dyeable colour
// passes. Project both channels after cloth finishing, before the shoes.
// Red holds out the covered trousers, green carries the near-contact shade.
function dressTrouser(sheet,plate,finish){
  const [,x,y,u,v,w,h]=plate;
  return (ctx,left,top,density)=>{
    finish?.(ctx,left,top,density);
    const dx=(x-left)*density,dy=(y-top)*density;
    const cloth=ctx.getImageData(dx,dy,w,h);
    ctx.drawImage(sheet,u,v,w,h,dx,dy,w,h);
    const mask=ctx.getImageData(dx,dy,w,h).data;
    const pixels=cloth.data;
    for(let i=0;i<mask.length;i+=4){
      if(!pixels[i+3])continue;
      pixels[i+3]*=1-mask[i]/255;
      const shade=mask[i+1]/255;
      pixels[i]*=1-shade;
      pixels[i+1]*=1-shade;
      pixels[i+2]*=1-.86*shade;
    }
    ctx.putImageData(cloth,dx,dy);
  };
}

// Tuck wide trousers into the photographed boot shaft. The slot preview
// keeps the original hem. Rim heights follow collection.py shoes().
const bootRims={
  'look-boot-guard':[797,249],'look-boot-winter':[841,238],
  'look-boot-dance':[865,232],'look-boot-hike':[900,226],
  'look-shoe-guard':[797,240,379],'look-shoe-winter':[841,233,379],
  'look-shoe-dance':[865,230,379],'look-shoe-hike':[900,224,379]
};
function tuckTrouser([rim,near,far=386],finish){
  return (ctx,left,top,density,opening)=>{
    finish?.(ctx,left,top,density,opening);
    ctx.save();
    ctx.scale(density,density);
    ctx.translate(-left,-top);
    ctx.globalCompositeOperation='destination-in';
    ctx.beginPath();
    ctx.rect(0,rim-28,680,28-rim);
    for(const leg of [near,far]){
      const width=rim===900?23:rim===865?25:28;
      ctx.moveTo(leg-65,rim-29);
      ctx.quadraticCurveTo(leg-width-2,rim-14,leg-width,rim);
      ctx.lineTo(leg-width+2,rim+10);
      ctx.lineTo(leg+width-2,rim+10);
      ctx.lineTo(leg+width,rim);
      ctx.quadraticCurveTo(leg+width+2,rim-14,leg+65,rim-29);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  };
}

// The women's tall shaft replaces the base collar and buckle. Stop inside
// its lower band (y=950) and follow the turned instep below the strap.
function underBootShaft(finish){
  return (ctx,left,top,density)=>{
    finish?.(ctx,left,top,density);
    ctx.save();
    ctx.scale(density,density);
    ctx.translate(-left,-top);
    ctx.globalCompositeOperation='destination-in';
    ctx.beginPath();
    ctx.moveTo(0,946);
    ctx.lineTo(406,946);
    ctx.quadraticCurveTo(412,956,470,979);
    ctx.lineTo(470,1060);
    ctx.lineTo(0,1060);
    ctx.fill();
    ctx.restore();
  };
}

// The overlaid skirt passes behind the two open coat fronts. A tucked
// overall bib passes in front of the shirt, including its new yoke.
async function conceal(layer,opening,fit,finish){
  const [sheet,x,y,sx,sy,w,h]=layer;
  const bitmap=await texture(sheet);
  const aperture=opening && await texture(opening[0]);
  return (ctx,left,top,density)=>{
    finish?.(ctx,left,top,density);
    ctx.save();
    ctx.globalCompositeOperation='destination-out';
    if(!aperture){
      // The bib exposure fades at the waistband. Keep split jacket tails
      // tucked all the way into the trousers instead of fading back in.
      if(fit.lower.bib)ctx.clearRect(0,(fit.lower.tuck-top)*density,ctx.canvas.width,ctx.canvas.height);
      ctx.drawImage(bitmap,sx,sy,w,h,(x-left)*density,(y-top)*density,w*density,h*density);
    }else{
      // The isolated coat also contains its back lining. Only the two
      // fronts should obscure the skirt through the waist and open hem.
      const mask=document.createElement('canvas');
      mask.width=w;mask.height=h;
      try{
        const m=mask.getContext('2d',{willReadFrequently:true});
        const [,a,b,u,v,r,s]=opening;
        // Hip trims are short enough to be entirely inside the coat.
        if(fit.replaceSkirt)m.drawImage(bitmap,sx,sy,w,h,0,0,w,h);
        else m.fillRect(0,0,w,h);
        m.globalCompositeOperation='destination-out';
        m.drawImage(aperture,u,v,r,s,a-x,b-y,r,s);
        if(fit.replaceSkirt){
          // The visibility photo mixes several original skirt prints.
          // Pale embroidery can give a partial value inside the slit.
          // A replacement skirt is opaque between the two coat fronts.
          // Match the same half-coverage edge used to clear the old skirt.
          const first=fit.join-b;
          const end=Math.min(s,fit.upper.facingEnd-b);
          const slit=m.getImageData(a-x,b-y+first,r,end-first);
          for(let row=0;row<slit.height;row++){
            const start=row*r*4;
            let l=0,h=r-1;
            while(l<=h&&slit.data[start+4*l+3]>=128)l++;
            while(h>=l&&slit.data[start+4*h+3]>=128)h--;
            if(h>l+1)slit.data.fill(0,start+4*(l+1),start+4*h);
          }
          m.putImageData(slit,a-x,b-y+first);
        }
        ctx.drawImage(mask,(x-left)*density,(y-top)*density,w*density,h*density);
      }finally{mask.width=mask.height=0;}
    }
    ctx.restore();
  };
}

async function paint(value, options) {
  const current = () => {
    if (options.isCurrent && !options.isCurrent()) throw new DOMException('Preview cancelled','AbortError');
  };
  current();
  const equipped = fittedOutfit(options.outfit || value.equipped,value.body);
  const male=value.body==='male';
  for(const slot of garmentSlots)equipped[slot]=forBody(itemById(equipped[slot]),value.body);
  const plates=await catalog(longCuts.has(equipped.hair),male);
  // QA tracks reads (including absent optional plates) on the actual draw path.
  const layers=options.observePlate ? new Proxy(plates,{get(target,key){
    options.observePlate(key);
    return target[key];
  }}) : plates;
  current();
  const outfit = {...equipped},fabric={},tailored={},items={};
  for(const slot of ['top','bottom','shoes']){
    const edition=editionById(outfit[slot])||itemById(outfit[slot]);
    items[slot]=edition;
    if(edition.regular)outfit[slot]=edition.regular;
    if(male){
      tailored[edition.plate]=edition;
      outfit[slot]=edition.plate;
    }else if(edition?.base){fabric[slot]=edition;outfit[slot]=edition.base;}
  }
  // Festival dyes reuse the original paired garment masks and studio lighting.
  const style=value.fair?.style;
  if(style&&options.framing!=='slot'&&!options.thumbnail&&
    ['top','bottom','shoes'].every(slot=>equipped[slot]===value.equipped?.[slot])){
    const palette=[null,['#42bba0','#364b89','#78d7bd'],['#ff845b','#ad4255','#ffbd72'],['#523476','#252042','#ae85ed']][style];
    if(palette)['top','bottom','shoes'].forEach((slot,i)=>{fabric[slot]={slot,color:palette[i],pattern:[0,1,2,4][style],fair:true};});
  }
  for(const slot of ['top','bottom','shoes']){
    const color=slot==='top'&&value.dyes?.top===12?roseGold:ink[value.dyes?.[slot]];
    if(color)fabric[slot]={...fabric[slot],slot,color,custom:true};
  }
  const parts=tailoredParts(items,male);
  const cuts=fitCollection(items,outfit,layers,tailored,fabric,male);
  // Replacements own the whole layer, including any shaft or trim.
  for(const [slot,part] of Object.entries(parts))if(part.draw)delete cuts[slot];
  const rim=parts.shoes?.rim||bootRims[cuts.shoes?.part];
  const skin = skins.some(s => s.id === value.skin) ? value.skin : 'peach';
  const face = faces.some(f => f.id === value.face) ? value.face : 'smile';
  const eyeShape=['soft','sharp'].includes(value.eyeShape)?value.eyeShape:'classic';
  // A box item keeps its published base and trim for older catalogs.
  // A dedicated uniform replaces the jacket. A cloak covers its fitted knit.
  const top=items.top, pin=itemById(equipped.accessory);
  // A fully tailored box top owns both its front and back. A trim alone
  // still uses the original coat lining, sleeves and accessory anchors.
  const trim=!parts.top?.draw && top.trim;
  const cut=trim && (male?'mantle-':'cape-')+top.box;
  const train=cut && layers[cut] && layers[cut+'-back'] ? cut+'-back' : null;
  if(train && male)outfit.top=cut;
  const fit=outfitFit(items,cuts);
  // Tall shafts bridge most of the calf. Ankle cuffs can flex freely.
  if(rim)fit.bootHeight=Math.max(0,Math.min(1,(904-rim[0])/74));
  const card=options.framing==='slot'&&garmentSlots.includes(options.focusSlot);
  const propCard=options.framing==='slot' && options.focusSlot==='accessory';
  const isolated=card&&parts[options.focusSlot];
  // Box trims follow the photographed cape and its optional train.
  // Their shared paint bounds include empty room for the longest design.
  const plateCape=card&&options.focusSlot==='top'&&!male&&trim&&(train?cut:trim);
  if(!male&&parts.top?.draw)fit.upper={type:'blouse',arms:true,hem:480};
  if(!male&&parts.bottom?.draw)fit.lower={type:parts.bottom.pants?'pants':'skirt',legs:!parts.bottom.pants};
  if(parts.bottom?.draw)fit.lower={...fit.lower,flare:false};
  let [x,y,w,h] = isolated&&!plateCape&&!options.frame?partFrame(isolated):framing(options,outfit,layers,train,cuts,fit,plateCape);
  const sourceSkin=['ivory','porcelain','rosy'].includes(skin)?'peach':skin;
  const scale = Math.min((options.width || 700)/w, (options.height || 1200)/h,
    limits.dimension/Math.max(w,h), Math.sqrt(limits.surfacePixels/(w*h)));
  const canvas = document.createElement('canvas');
  const width=Math.max(1,Math.round(w*scale)), height=Math.max(1,Math.round(h*scale));
  const crop=options.crop;
  // The full fitting stage uses the new stance. Slot photographs and
  // small custom cut-outs stay in the original garment camera.
  const full=(options.framing||'full')==='full'&&(h>=900||options.fitting);
  if(crop){
    x+=crop.left*w/width; y+=crop.top*h/height;
    w*=crop.width/width; h*=crop.height/height;
  }
  canvas.width=crop?.width??width;
  canvas.height=crop?.height??height;
  const pose=studioPose(options);
  let stage;
  try {
    let ctx = canvas.getContext('2d');
    if (!ctx) throw Error(msg('캐릭터를 그릴 수 없어요.'));
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,-x*canvas.width/w,-y*canvas.height/h);
    if(options.floor&&!full&&pose==='idle')groundShoes(ctx,male);
    const topCard=card&&options.focusSlot==='top';
    // Hide the overalls' bib mask on a standalone shirt or knit.
    const finishFit=topCard?{...fit,lower:{}}:fit;
    // Features are painted separately over a common closed-eye head.
    const order=costume(outfit,sourceSkin,'calm',options,male,fit);
    // The open Blender front carries its real hem and empty slit. Dress the
    // skirt in the same coordinates as the picker, including any hip trim,
    // then lay the wider wool over it. Never squeeze or crop its side folds.
    const joint=outfit.top+'_'+outfit.bottom;
    const pairIndex=order.indexOf(joint);
    const drape=pairIndex>=0 && fit.coatFront && layers[fit.coatFront] && fit.coatFront;
    const split=pairIndex>=0&&(parts.top?.draw||parts.bottom?.draw);
    if(drape||split)order.splice(pairIndex,1,outfit.bottom,outfit.top);
    dressCollection(order,cuts,outfit,male,fit,rim);
    if(split&&fit.lower.bib)order.splice(order.indexOf(outfit.top)+1,0,fit.lower.bib);
    if(trim){
      const body=order.indexOf(order.includes(joint)?joint:outfit.top);
      if(body>=0){
        const front=train?cut:trim;
        if(!train||!male)order.splice(body+1,0,front);
        tailored[front]={...top,pattern:null};
        if(train){
          // Inner flaps sit behind the hands, legs and trousers.
          order.unshift(train);
          tailored[train]=tailored[front];
        }
      }
    }
    const custom=tailorOrder(order,{parts,outfit,cuts,front:train?cut:trim,card,focus:options.focusSlot,rim});
    const skinColor=skins.find(s=>s.id===skin).color;
    if(pin?.box)tailored[pin.id]=pin;
    const studio=ctx;
    const motion=poseFrame(pose,options.movement);
    const sash=guardMounts.has(equipped.top);
    motion.replaceClasp=!card&&equipped.top==='evergreen-couture'&&(pin?.style==='pin'||pin?.style==='brooch');
    if(full||pose!=='idle'){
      const dyed=fabric.top?.custom||fabric.top?.fair;
      stage=poseStage(studio,motion,male,skin,fit,dyed?{...items.top,color:fabric.top.color}:items.top,
        options.floor?step=>groundShoes(studio,male,step):null,crop?null:options.onPoseRig,equipped.hair,
        {hair:outfit.hair,hat:outfit.hat,accessory:pin?.style,key:wornHair(outfit),layers});
    }
    const fittedDenim=outfit.bottom==='bottom-denim' && ['tee','knit'].includes(fit.upper.type);
    const waist=(fittedDenim && layers['fitted-denim-waist']) || layers[outfit.top+'-waist'];
    const coat=fit.upper.opening && waist && layers[outfit.top];
    const bottom=layers[outfit.bottom];
    // Mask only the actual opening between the panels of an open outer layer.
    let slit;
    if(coat){
      const [left,right]=fit.upper.opening;
      slit=[waist[0],left,waist[2],waist[3]+left-waist[1],waist[4],right-left,waist[6]];
    }
    const bib=fit.lower.bib && layers[fit.lower.bib];
    const paired=!male && order.includes(joint);
    let shoulderHD;
    const separate=separateHat(outfit);
    const hatFit=outfit.hat==='hat-sprout' ?
      (fit.upper.type==='hoodie'||male&&['jacket','uniform'].includes(fit.upper.type))?'collar':null :
      outfit.accessory==='acc-glasses'?'glasses':null;
    const [dx,dy]=propCard?[0,0]:pinPosition(pin,equipped,male,fit,coat);
    const hdHead=options.zoom || options.highResolution || options.frame && scale>1.22;
    function resolveLayer(key){
      const portrait=key.includes('-face-');
      // Old cached catalogs can still use the original wrist sockets.
      const hands=male && key===sourceSkin+'-hands' && !!layers['mens-hands-'+sourceSkin];
      // Capes have their own two ties. Keep the same lower exposure but
      // use a hood with empty eyelets underneath the shoulder piece.
      const coveredHood=key==='mens-jacket3' && trim==='mantle-4' && layers['mens-jacket3-yoke'];
      const openFront=drape && key===outfit.top;
      const id=openFront?drape:hands?'mens-hands-'+sourceSkin:male && portrait?key+'-male':coveredHood?'mens-jacket3-yoke':key;
      const plate=layers[id];
      const capped=key===wornHair(outfit)&&outfit.hat&&!separate;
      const rear=key===outfit.hair+'-back';
      const garment=key===joint || openFront || !!tailored[key];
      const detail=options.zoom || options.highResolution;
      const large=!options.thumbnail && options.framing!=='slot' && scale>1.2;
      // The fitted fringe needs a corresponding hat stencil. The lengths
      // behind the shoulders are independent of the hat and can stay sharp.
      const useHD=portrait || hands || key===sourceSkin+'-hands' || key===sourceSkin+'-arms' || garment ? detail || large :
        (!outfit.hat || separate || rear || (capped && layers[key+'-dye@2'])) && hdHead;
      const hd=useHD && layers[id+(portrait?'@3':'@2')];
      return {portrait,hands,openFront,id,plate,hd};
    }
    if(options.warmHome){
      for(const key of order){
        if(custom[key]||key===outfit.accessory&&accessoryCuts[key])continue;
        if((key===wornHair(outfit)||key===outfit.hair+'-back')&&womenCuts[outfit.hair])continue;
        const {hd,plate}=resolveLayer(key);
        warm((hd||plate)?.[0]);
      }
      if(paired){warm(waist?.[0]);warm(bottom?.[0]);}
    }
    for (const key of order) {
      const foreground=key===wornHair(outfit)||key===outfit.accessory;
      if(foreground)stage?.assemble();
      const base=stage?.headLayer?.(key)||(stage&&foreground?stage.front:!stage||key===outfit.hair+'-back'||key.includes('-face-')||key===train||
        key===cuts.top?.back||key==='pattern-top-back'||key==='pattern-bottom-back'
        ?studio:stage.body);
      if(custom[key]){
        current();
        drawPart(base,custom[key],fabric,skinColor,card,rim,motion);
        continue;
      }
      const head=key===wornHair(outfit),rear=key===outfit.hair+'-back';
      const piece=key===outfit.accessory && accessoryCuts[key];
      if(piece&&stage?.setBag&&pin?.style==='bag'){
        // The upper strap uses source-atop against the actual shoulder.
        stage.setBag((target,frame)=>drawAccessory(target,key,male,false,frame,sash));
        continue;
      }
      const offset=key===outfit.accessory?dx:0,lift=key===outfit.accessory?dy:0;
      if(piece || (head||rear)&&womenCuts[outfit.hair]){
        current();
        const layer=options.separate?.(key,base)||base;
        layer.save();
        if(piece){
          layer.translate(offset,lift);
          drawAccessory(layer,key,male,propCard,motion,sash);
        }else{
          if(separate)clipCrown(layer,outfit.hat,outfit.hair,male);
          drawWomenHair(layer,outfit.hair,rear,value.dyes||{},outfit.hat);
        }
        layer.restore();
        if(head&&separate)await drawHat(layer,outfit.hat,outfit.hair,male,layers,texture,hdHead,stage?.setOrnament,hatFit);
        current();
        continue;
      }
      const {portrait,hands,openFront,id,plate,hd}=resolveLayer(key);
      const [sheet, left, top, sx, sy, width, height] = plate;
      // Pin the jewellery to the outer fabric, clear of ties and drawstrings.
      // Product cards keep the origin of the isolated enamel plate.
      const clasp=key===outfit.accessory && pin?.style==='pin';
      const capped=head && outfit.hat && !separate;
      // A tall hat may be visible in a crop which misses the bare bangs.
      if(!stage&&!(head&&separate)&&(left+offset+width<=x||left+offset>=x+w||top+lift+height<=y||top+lift>=y+h))continue;
      current();
      ctx=options.separate?.(key,base)||base;
      const dressed=key===joint;
      let finish=materialPass(key,outfit,items,scale,finishFit);
      if(fit.replaceSkirt && key===outfit.bottom){
        // Keep the fitted waistband on the card and under open coat fronts.
        finish=(c,x,y,density)=>c.clearRect(0,(fit.join-y)*density,c.canvas.width,c.canvas.height);
      }
      if(rim && !card){
        // Women's legs are part of the paired photo; rolled cuffs can also
        // have their own layer beneath a tall boot on a low shoe base.
        const leg=male?key===outfit.bottom:
          ((dressed || split && key===outfit.bottom) && !fit.lower.legs) || key===fit.lower.cuff;
        if(leg)finish=tuckTrouser(rim,finish);
        if(!male && key===outfit.shoes)finish=underBootShaft(finish);
      }
      if(paired){
        // Use the shirt's actual asymmetric hem and cuffs over theme belts.
        if(key===cuts.bottom?.part)finish=await conceal(layers[outfit.top],slit,fit,finish);
        if(key===cuts.top?.part && bib)finish=await conceal(bib,null,fit,finish);
      }
      let bitmap,high=false;
      if (hd) {
        try {bitmap=await texture(hd[0]);high=true;}
        catch(error){if(error.name==='AbortError')throw error;}
      }
      bitmap??=await texture(sheet);
      current();
      if(high && (dressed || key===outfit.top))shoulderHD=hd;
      if(male && !parts.top?.draw && key===outfit.bottom && order.includes(outfit.top)){
        // Resolve after special uniforms, lining replacements and HD fallback.
        const pair=layers['wear-'+outfit.top+'_'+key+(high?'@2':'')];
        if(pair && y<pair[2]+pair[6]/(high?2:1) && y+h>pair[2]){
          // A pre-update offline pack can have both pieces but no joint atlas.
          let exposure;
          try{exposure=await texture(pair[0]);}
          catch(error){if(error.name==='AbortError')throw error;}
          current();
          if(exposure)finish=dressTrouser(exposure,pair,finish);
        }
      }
      // Remove just the resting hand before the coat or skirt is painted.
      // Keep the photographed forearm available to the raised cuff.
      const omitHand=stage&&(pose==='wave'||pose==='victory')&&
        (key===sourceSkin+'-hands'||key===sourceSkin+'-arms');
      if(omitHand){
        ctx.save();ctx.beginPath();ctx.rect(0,0,680,506);
        ctx.rect(pose==='wave'?0:337,504,343,100);ctx.clip();
      }
      const propStyle=key===outfit.accessory && itemById(key).style;
      const propFinish=propStyle&&!clasp&&accessoryDetails(key,scale);
      if(tailored[key]){
        const item=tailored[key];
        // The underlayer's woven pattern must not cross the star embroidery.
        const dye=key.startsWith('look-')?null:fabric[item.slot];
        const plain=train && (key===cut || key===train) && dye;
        if(clasp){
          ctx.save();
          ctx.translate(offset,lift);
          ctx.shadowOffsetY=1.65*scale;
          ctx.shadowOffsetX=.7*scale;
          ctx.shadowBlur=1.5*scale;
          ctx.shadowColor='rgba(39,17,29,.42)';
        }
        const ankle=male && key===outfit.bottom && fit.lower.crop
          ? {start:fit.lower.crop,skin:options.framing==='slot' ? null : skins.find(s=>s.id===skin).color} : null;
        paintMenswear(ctx,bitmap,high?hd:plate,item,plain?{color:dye.color}:dye,high?2:1,finish,ankle);
        if(clasp)ctx.restore();
      }else if(propStyle==='glasses'||propStyle==='brooch'){
        ctx.save();ctx.translate(offset,lift);
        drawSmallAccessory(ctx,bitmap,plate,propFinish,scale);
        ctx.restore();
      }else if(head||rear){
        // Bare ponytails can have a separate ribbon stencil too.
        const stencil=layers[key+(high?'-dye@2':'-dye')];
        ctx.save();
        if(separate)clipCrown(ctx,outfit.hat,outfit.hair,male);
        if(capped&&!stencil){
          if(high)ctx.drawImage(bitmap,hd[3],hd[4],hd[5],hd[6],left,top,width,height);
          else ctx.drawImage(bitmap,sx,sy,width,height,left,top,width,height);
        }else{
          await finishHair(ctx,bitmap,high?hd:layers[key],stencil,texture,value.dyes,rear,high?2:1,outfit.hair,capped||rear?outfit.hat:null,male,capped?hatFit:null);
          current();
        }
        ctx.restore();
        if(head&&separate){
          await drawHat(ctx,outfit.hat,outfit.hair,male,layers,texture,hdHead,stage?.setOrnament,hatFit);
          current();
        }
      }else if(portrait||hands||sourceSkin!==skin&&key.startsWith(sourceSkin+'-')){
        // The sprout bonnet has a lower crown than the bare scalp.
        // End the face inside solid cloth, including the blinking exposure.
        const bonnet=portrait && outfit.hat==='hat-sprout';
        if(bonnet){
          ctx.save();
          ctx.beginPath();ctx.rect(left,112,width,top+height-112);ctx.clip();
        }
        studioSkin(ctx,bitmap,high?hd:plate,skin,portrait?face:null,value.dyes?.eyes,
          high?(portrait?3:2):1,male,eyeShape,options.lids);
        if(bonnet)ctx.restore();
      }else if(dressed&&(fit.restoreHem||fabric.top||fabric.bottom||finish)){
        await drawFabric(ctx,bitmap,high?hd:plate,fabric.top,finish,{
          fit,lower:fabric.bottom,bottomSprite:bottom,texture,bib,coat,slit,
          // Split jackets keep the same pullover sleeve beneath the facing.
          bibFit:bib && upperFit(items.top,null)?.type==='knit' && layers['knit-bib-visibility'],
          upperBlock:outfit.top,lowerBlock:outfit.bottom,
          wool:coat && layers['top-night-wool'+(high?'@2':'')],
          waist:slit && fit.cropSides?slit:waist,density:high?2:1
        });
        current();
      }else if((split || topCard || openFront) && key===outfit.top){
        await drawFabric(ctx,bitmap,high?hd:plate,fabric.top,finish,{
          texture,upperBlock:outfit.top,density:high?2:1,wool:coat && layers[id+'-wool'+(high?'@2':'')]
        });
      }else if(finish || (key===outfit.shoes && fabric.shoes) ||
          (key===outfit.bottom||key===fit.lower.cuff||key===fit.lower.bib) && fabric.bottom){
        await drawFabric(ctx,bitmap,plate,key===outfit.shoes?fabric.shoes:fabric.bottom,finish,
          {upperBlock:key===outfit.shoes?key:outfit.bottom});
      }else if (propStyle==='bag' || propStyle==='bird') {
        if(propCard){
          drawSmallAccessory(ctx,bitmap,plate,propFinish,scale);
          continue;
        }
        const perched=propStyle==='bird';
        if(perched && itemById(outfit.hair)?.style==='long'){
          const outer=outerPerch(outfit.hair);
          shoulderClasp(ctx,outer);
          if(outer){ctx.save();ctx.translate(-27,8);}
          drawSmallAccessory(ctx,bitmap,plate,propFinish,scale);
          if(outer)ctx.restore();
          continue;
        }
        const surface=perched ? wornHair(outfit) : male?outfit.top:outfit.top+'_'+outfit.bottom;
        // Clip the strap against the same shoulder that actually loaded.
        const hdSurface=!perched && shoulderHD;
        await drawShoulderAccessory(ctx, bitmap, plate, hdSurface || layers[surface], perched, hdSurface?2:1, propFinish, scale, male, motion, stage?.setBag,sash);
        current();
      } else if(high) {
        ctx.drawImage(bitmap,hd[3],hd[4],hd[5],hd[6],left,top,width,height);
      } else {
        ctx.drawImage(bitmap, sx,sy,width,height, left,top,width,height);
      }
      if(omitHand)ctx.restore();
    }
    stage?.finish();
    if(crop)return canvas;
    Object.assign(canvas.dataset, {avatarRenderer:'studio-canvas-v1', avatarStyle:'studio-v47',body:value.body||'female',
      avatarFrame:(options.frame || (!['portrait','slot'].includes(options.framing) ? fullFrame :
        [528+(x-340)/.6183, 1508+(y-1015)/.6183, w/.6183, h/.6183])).join(' '), pose, framing:options.framing || 'full', skin, face,eyeShape});
    for (const [slot,id] of Object.entries(equipped)) {
      if (!id) continue;
      const marker = document.createElement('span');
      marker.hidden = true;
      Object.assign(marker.dataset, {item:id, layer:slot});
      canvas.append(marker);
    }
    return canvas;
  } catch (error) { canvas.width = canvas.height = 0; throw error; }
  finally { stopWarming();stage?.close(); }
}

export function renderAvatarCanvas(value = {}, options = {}) {
  queued++;
  const task = queue.then(async () => {
    working++;
    try { return await paint(value, options); }
    finally {
      working--; queued--;
      if (purge) releaseSheets();
    }
  });
  queue = task.catch(() => {});
  return task;
}

// Only live stages request these crops. Direct renders, including exports,
// keep the selected pose and expression without an animated blink.
export async function prepareAvatarMotion(canvas,value,options){
  const {prepareMotion}=await import('./avatar-motion.mjs?v=4');
  const outfit=fittedOutfit(options.outfit||value.equipped,value.body);
  const layers=await catalog(longCuts.has(outfit.hair),value.body==='male');
  if(options.isCurrent && !options.isCurrent())throw new DOMException('Stage hidden','AbortError');
  const cut=womenCuts[outfit.hair];
  // Supply motion with the same bounds as the active artwork, including
  // short cuts with a separate nape and braids in front of the shoulders.
  let bounds=layers;
  const leafClasp=outfit.accessory==='acc-bird'&&itemById(outfit.hair)?.style==='long';
  if(cut||separateHat(outfit)||leafClasp){
    bounds=Object.create(layers);
    const box=([x,y,w,h])=>[null,x,y,0,0,w,h];
    if(cut){
      bounds[outfit.hair]=box(cut.front);
      bounds[outfit.hair+'-back']=box(cut.back);
    }
    if(leafClasp){
      const [,x,y,,,w,h]=layers['acc-bird'];
      bounds['acc-bird']=box(outerPerch(outfit.hair)?[x-27,y+8,Math.max(w,300-x),Math.max(h,296-y)]:
        [x,y,Math.max(w,317-x),Math.max(h,290-y)]);
    }
    if(outfit.hat)bounds[outfit.hair+'_'+outfit.hat]=bounds[outfit.hair];
  }
  return prepareMotion(canvas,extra=>renderAvatarCanvas(value,{...options,...extra}),bounds,outfit);
}
