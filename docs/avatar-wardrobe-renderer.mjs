import {materialPass} from './wardrobe-materials.mjs?v=3';
import {paintMenswear} from './menswear-paint.mjs?v=3';
import {forBody,garmentSlots,isFor} from './menswear.mjs';
import {finishHair} from './atelier-paint.mjs?v=2';
import {palette as ink,roseGold} from './atelier-color.mjs';
import {studioSkin} from './studio-palette.mjs?v=4';
import {drawFabric} from './wardrobe-fabric.mjs?v=4';
import {editionById} from './editions.mjs';
import {msg} from './locale.mjs';
// Assembled garment photographs and interchangeable studio details on one Canvas 2D surface.
import {starterOutfit,maleStarter, itemById, longHair, runwayHair, studioSkins as skins, faces} from './avatar-data.mjs';

const root = new URL('./assets/studio-wardrobe/', import.meta.url);
const limits = {texturePixels: 8_000_000, surfacePixels: 1_600_000, dimension: 1600};
// Item IDs also identify old saved outfits and cached pre-studio catalog entries.
const longCuts=new Set([...longHair,...runwayHair].map(cut=>cut.id));
const sheets = new Map();
let manifest, longCatalog, texturePixels = 0, queued = 0, working = 0, purge = false;
let queue = Promise.resolve();
let requests = new AbortController();

function fetchAsset(name) {
  return fetch(new URL(name, root), {signal: requests.signal, mode: 'same-origin'});
}

async function catalog(long, male) {
  const load = async name => {
    const response = await fetchAsset(name);
    if (!response.ok) throw Error(msg('옷장 이미지 목록을 열 수 없어요.'));
    return response.json();
  };
  manifest ??= Promise.all([load('manifest.json?v=23'), load('outfits-v1.json?v=10')])
    .then(([parts, outfits]) => ({...parts,...outfits}))
    .catch(error => { manifest = undefined; throw error; });
  if (!long) return manifest;
  longCatalog ??= Promise.all([manifest,load('long-hair-v2.json?v=8')])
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
  sheet.close?.();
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
  const image = new Image();
  // Let the browser manage image requests across document navigation.
  const cancel = () => image.removeAttribute('src');
  signal.addEventListener('abort', cancel, {once:true});
  let bitmap;
  try {
    image.src = url.href;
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
  requests.abort();
  requests = new AbortController();
  if (working) purge = true;
  else releaseSheets();
}
export const avatarCanvasStats = () => ({texturePixels, textureCount: sheets.size, working, queued, limits});

function fittedOutfit(input,body) {
  const outfit = {...(body==='male'?maleStarter:starterOutfit)};
  for (const slot of Object.keys(outfit)) {
    const item=itemById(input?.[slot]);
    if (item?.slot===slot && (slot!=='hair'||isFor(item,body))) outfit[slot]=item.id;
  }
  return outfit;
}

function wornHair({hair,hat}) {
  return hat ? hair+'_'+hat : hair;
}

const fullFrame = [160, -100, 700, 1640];
function framing(options, outfit, layers, train) {
  if (options.frame || !['portrait','slot'].includes(options.framing)) {
    const [x, y, w, h] = options.frame || fullFrame;
    return [340 + (x-528)*.6183, 1015 + (y-1508)*.6183, w*.6183, h*.6183];
  }
  const back=layers[outfit.hair+'-back'];
  if (options.focusSlot==='hair' && back) {
    const [,x,y,,,w,h]=layers[wornHair(outfit)];
    const left=Math.min(x,back[1])-8, top=Math.min(y,back[2])-8;
    return [left,top,Math.max(x+w,back[1]+back[5])+8-left,Math.max(y+h,back[2]+back[6])+8-top];
  }
  if (outfit.hat && (options.framing === 'portrait' || ['hat','hair'].includes(options.focusSlot))) {
    const [,x,y,,,width,height] = layers[wornHair(outfit)];
    const top = Math.min(47,y-7);
    if (options.framing === 'portrait') return [221,top,237,392-top];
    // Keep the face in the hat card. Hair cards also show the dressed lengths.
    const bottom = options.focusSlot === 'hat' ? 248 : Math.max(248,y+height);
    return [x-9,top,width+18,bottom+7-top];
  }
  if (options.framing === 'portrait') return [221,47,237,345];
  if (options.framing === 'slot') {
    const id = outfit[options.focusSlot];
    if (id && layers[id]) {
      let [,x,y,,,w,h] = layers[id];
      if (train && options.focusSlot==='top') {
        const [,a,b,,,cw,ch]=layers[train];
        w=Math.max(x+w,a+cw)-Math.min(x,a);
        h=Math.max(y+h,b+ch)-Math.min(y,b);
        x=Math.min(x,a);
        y=Math.min(y,b);
      }
      const top = id === 'bottom-overall' ? layers['overall-bib'][2] : y;
      const pad = Math.max(8, Math.max(w,y+h-top)*.065);
      return [x-pad, top-pad, w+2*pad, y+h-top+2*pad];
    }
  }
  return framing({},outfit,layers);
}

function costume(outfit, skin, expression, options, male) {
  if(male){
    const {top,bottom,shoes,hair,accessory}=outfit;
    const perched=itemById(accessory)?.style==='bird';
    if(options.framing==='slot'&&garmentSlots.includes(options.focusSlot))return [outfit[options.focusSlot]];
    return [itemById(hair)?.style==='long'&&hair+'-back',skin+'-hands',skin+'-face-'+expression,
      bottom,shoes,top,!perched&&accessory,wornHair(outfit),perched&&accessory].filter(Boolean);
  }
  const {top, bottom, shoes, accessory} = outfit;
  // The picker shows the garment itself so a long coat cannot obscure a skirt's print.
  if (options.framing === 'slot' && options.focusSlot === 'bottom') {
    return bottom === 'bottom-overall' ? [bottom,'overall-bib'] : [bottom];
  }
  const bareLegs = ['skirt', 'shorts'].includes(itemById(bottom).style);
  const lowShoe = !['boots','star'].includes(itemById(shoes).style);
  const perched = itemById(accessory)?.style === 'bird';
  return [
    // Lengths sit behind the shoulders. The exposed face and the matching
    // pre-fitted hat/fringe keep the same depth order as every studio cut.
    itemById(outfit.hair)?.style==='long' && outfit.hair+'-back',
    bareLegs && skin+'-legs', skin+(top === 'top-stripe' ? '-arms' : '-hands'),
    skin+'-face-'+expression, top+'_'+bottom,
    bottom === 'bottom-denim' && lowShoe && 'denim-cuffs', shoes,
    !perched && accessory, wornHair(outfit), perched && accessory,
  ].filter(Boolean);
}

async function drawShoulderAccessory(ctx, bitmap, sprite, surface, perched, density=1) {
  const [,x,y,sx,sy,w,h] = sprite;
  const [sheet,px,py,tx,ty,pw,ph] = surface;
  const cut = document.createElement('canvas');
  cut.width=w*density; cut.height=h*density;
  try {
    const c=cut.getContext('2d');
    c.scale(density,density);
    c.drawImage(bitmap,sx,sy,w,h,0,0,w,h);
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
    ctx.drawImage(cut,x,y,w,h);
  } finally { cut.width=cut.height=0; }
}

async function paint(value, options) {
  const current = () => {
    if (options.isCurrent && !options.isCurrent()) throw new DOMException('Preview cancelled','AbortError');
  };
  current();
  const equipped = fittedOutfit(options.outfit || value.equipped,value.body);
  const male=value.body==='male';
  for(const slot of garmentSlots)equipped[slot]=forBody(itemById(equipped[slot]),value.body);
  const layers=await catalog(longCuts.has(equipped.hair),male);
  current();
  const outfit = {...equipped},fabric={},tailored={},items={};
  for(const slot of ['top','bottom','shoes']){
    const edition=editionById(outfit[slot])||itemById(outfit[slot]);
    items[slot]=edition;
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
    if(palette)['top','bottom','shoes'].forEach((slot,i)=>{fabric[slot]={slot,color:palette[i],pattern:[0,1,2,4][style]};});
  }
  for(const slot of ['top','bottom','shoes']){
    const color=slot==='top'&&value.dyes?.top===12?roseGold:ink[value.dyes?.[slot]];
    if(color)fabric[slot]={...fabric[slot],slot,color,custom:true};
  }
  const skin = skins.some(s => s.id === value.skin) ? value.skin : 'peach';
  const face = faces.some(f => f.id === value.face) ? value.face : 'smile';
  // A box item keeps its published base and trim for older catalogs.
  // A dedicated uniform replaces the jacket. A cloak covers its fitted knit.
  const top=items.top, pin=itemById(equipped.accessory);
  const cut=top.trim && (male?'mantle-':'cape-')+top.box;
  const train=cut && layers[cut] && layers[cut+'-back'] ? cut+'-back' : null;
  if(train && male)outfit.top=cut;
  let [x,y,w,h] = framing(options, outfit, layers, train);
  const sourceSkin=['ivory','porcelain','rosy'].includes(skin)?'peach':skin;
  const scale = Math.min((options.width || 700)/w, (options.height || 1200)/h,
    limits.dimension/Math.max(w,h), Math.sqrt(limits.surfacePixels/(w*h)));
  const canvas = document.createElement('canvas');
  const width=Math.max(1,Math.round(w*scale)), height=Math.max(1,Math.round(h*scale));
  const crop=options.crop;
  if(crop){
    x+=crop.left*w/width; y+=crop.top*h/height;
    w*=crop.width/width; h*=crop.height/height;
  }
  canvas.width=crop?.width??width;
  canvas.height=crop?.height??height;
  try {
    let ctx = canvas.getContext('2d');
    if (!ctx) throw Error(msg('캐릭터를 그릴 수 없어요.'));
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,-x*canvas.width/w,-y*canvas.height/h);
    const topCard=train && options.framing==='slot' && options.focusSlot==='top';
    const order=topCard ? [outfit.top] : costume(outfit,sourceSkin,face,options,male);
    if(top.trim){
      const body=order.indexOf(male||topCard?outfit.top:outfit.top+'_'+outfit.bottom);
      if(body>=0){
        const front=train?cut:top.trim;
        if(!train||!male)order.splice(body+1,0,front);
        tailored[front]={...top,pattern:null};
        if(train){
          // Inner flaps sit behind the hands, legs and trousers.
          order.unshift(train);
          tailored[train]=tailored[front];
        }
      }
    }
    if(pin?.box)tailored[pin.id]=pin;
    const base=ctx;
    let shoulderHD;
    for (const key of order) {
      const portrait=key.includes('-face-');
      // Old cached catalogs can still use the original wrist sockets.
      const hands=male && key===sourceSkin+'-hands' && !!layers['mens-hands-'+sourceSkin];
      const id=hands?'mens-hands-'+sourceSkin:male && portrait?key+'-male':key;
      const plate=layers[id];
      const [sheet, left, top, sx, sy, width, height] = plate;
      if (left+width <= x || left >= x+w || top+height <= y || top >= y+h) continue;
      current();
      if(options.separate)ctx=options.separate(key,base);
      const capped=outfit.hat && key===wornHair(outfit);
      const dressed=key===outfit.top+'_'+outfit.bottom;
      const finish=materialPass(key,outfit,items,scale);
      const garment=dressed || !!tailored[key];
      const detail=options.zoom || options.highResolution;
      const large=!options.thumbnail && options.framing!=='slot' && scale>1.2;
      // The fitted fringe needs a corresponding hat stencil. The lengths
      // behind the shoulders are independent of the hat and can stay sharp.
      const useHD=portrait || hands || garment ? detail || large :
        (!outfit.hat || key===outfit.hair+'-back' || (capped && layers[key+'-dye@2'])) && (detail || options.frame && scale>1.22);
      const hd=useHD && layers[id+(portrait?'@3':'@2')];
      let bitmap,high=false;
      if (hd) {
        try {bitmap=await texture(hd[0]);high=true;}
        catch(error){if(error.name==='AbortError')throw error;}
      }
      bitmap??=await texture(sheet);
      current();
      if(high && (dressed || key===outfit.top))shoulderHD=hd;
      const propStyle=key===outfit.accessory && itemById(key).style;
      if(tailored[key]){
        const item=tailored[key];
        // The underlayer's woven pattern must not cross the star embroidery.
        const dye=fabric[item.slot];
        const plain=train && (key===cut || key===train) && dye;
        paintMenswear(ctx,bitmap,high?hd:plate,item,plain?{color:dye.color}:dye,high?2:1,finish);
      }else if(key===wornHair(outfit)||key===outfit.hair+'-back'){
        // Bare ponytails can have a separate ribbon stencil too.
        const stencil=layers[key+(high?'-dye@2':'-dye')];
        ctx.save();
        if((capped&&!stencil)||value.dyes?.hair==null&&value.dyes?.tips==null){
          if(high)ctx.drawImage(bitmap,hd[3],hd[4],hd[5],hd[6],left,top,width,height);
          else ctx.drawImage(bitmap,sx,sy,width,height,left,top,width,height);
        }else{
          await finishHair(ctx,bitmap,high?hd:layers[key],stencil,texture,value.dyes,key.endsWith('-back'),high?2:1);
          current();
        }
        ctx.restore();
      }else if(portrait||hands||sourceSkin!==skin&&key.startsWith(sourceSkin+'-')){
        studioSkin(ctx,bitmap,high?hd:plate,skin,portrait?face:null,value.dyes?.eyes,high?(portrait?3:2):1,male);
        if(portrait && options.lids){
          const calm=layers[sourceSkin+'-face-calm'+(male?'-male':'')+(high?'@3':'')];
          const closed=options.lids==='closed' && await texture(calm[0]);
          current();
          options.lowerLids(ctx,()=>studioSkin(ctx,closed,calm,skin,'calm',null,high?3:1,male),male,options.lids==='half');
        }
      }else if(dressed&&(fabric.top||fabric.bottom||finish)){
        await drawFabric(ctx,bitmap,high?hd:plate,fabric.top,finish,{
          lower:fabric.bottom,bottomSprite:layers[outfit.bottom],texture,
          bib:outfit.bottom==='bottom-overall'?layers['overall-bib']:null,
          coat:outfit.top==='top-night',waist:layers[outfit.top+'-waist'],density:high?2:1
        });
        current();
      }else if(topCard && key===outfit.top){
        // The isolated knit has no lower garment to mask.
        await drawFabric(ctx,bitmap,plate,fabric.top,finish);
      }else if(finish || (key===outfit.shoes && fabric.shoes) ||
          (key===outfit.bottom||key==='denim-cuffs'||key==='overall-bib') && fabric.bottom){
        await drawFabric(ctx,bitmap,plate,key===outfit.shoes?fabric.shoes:fabric.bottom,finish);
      }else if (propStyle==='bag' || propStyle==='bird') {
        const perched=propStyle==='bird';
        const surface=perched ? wornHair(outfit) : male?outfit.top:outfit.top+'_'+outfit.bottom;
        // Clip the strap against the same shoulder that actually loaded.
        const hdSurface=!perched && shoulderHD;
        await drawShoulderAccessory(ctx, bitmap, plate, hdSurface || layers[surface], perched, hdSurface?2:1);
        current();
      } else if(high) {
        ctx.drawImage(bitmap,hd[3],hd[4],hd[5],hd[6],left,top,width,height);
      } else {
        ctx.drawImage(bitmap, sx,sy,width,height, left,top,width,height);
      }
    }
    if(crop)return canvas;
    Object.assign(canvas.dataset, {avatarRenderer:'studio-canvas-v1', avatarStyle:'studio-v30',body:value.body||'female',
      avatarFrame:(options.frame || (!['portrait','slot'].includes(options.framing) ? fullFrame :
        [528+(x-340)/.6183, 1508+(y-1015)/.6183, w/.6183, h/.6183])).join(' '), pose:'idle', framing:options.framing || 'full', skin, face});
    for (const [slot,id] of Object.entries(equipped)) {
      if (!id) continue;
      const marker = document.createElement('span');
      marker.hidden = true;
      Object.assign(marker.dataset, {item:id, layer:slot});
      canvas.append(marker);
    }
    return canvas;
  } catch (error) { canvas.width = canvas.height = 0; throw error; }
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
// always return the original resting frame.
export async function prepareAvatarMotion(canvas,value,options){
  const {prepareMotion,lowerLids}=await import('./avatar-motion.mjs');
  const outfit=fittedOutfit(options.outfit||value.equipped,value.body);
  const layers=await catalog(longCuts.has(outfit.hair),value.body==='male');
  if(options.isCurrent && !options.isCurrent())throw new DOMException('Stage hidden','AbortError');
  return prepareMotion(canvas,extra=>renderAvatarCanvas(value,{...options,...extra,lowerLids}),layers,outfit);
}
