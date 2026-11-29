// Transparent orthographic studio renders, composed in one small Canvas 2D surface.
import {starterOutfit, itemById, skins, faces} from './avatar-data.mjs';

const root = new URL('./assets/studio-wardrobe/', import.meta.url);
const limits = {texturePixels: 8_000_000, surfacePixels: 1_600_000, dimension: 1600};
const sheets = new Map();
let manifest, texturePixels = 0, queued = 0, working = 0, purge = false;
let queue = Promise.resolve();

function catalog() {
  manifest ??= fetch(new URL('manifest.json?v=1', root)).then(response => {
    if (!response.ok) throw Error('옷장 이미지 목록을 열 수 없어요.');
    return response.json();
  }).catch(error => { manifest = undefined; throw error; });
  return manifest;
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
  const response = await fetch(new URL(name, root));
  if (!response.ok) throw Error('옷장 이미지를 열 수 없어요.');
  const blob = await response.blob();
  let bitmap;
  if (typeof createImageBitmap === 'function') bitmap = await createImageBitmap(blob);
  else {
    const url = URL.createObjectURL(blob);
    try {
      bitmap = new Image();
      bitmap.src = url;
      await bitmap.decode();
    } finally { URL.revokeObjectURL(url); }
  }
  const size = bitmap.width * bitmap.height;
  while (sheets.size && texturePixels + size > limits.texturePixels) release(sheets.keys().next().value);
  sheets.set(name, bitmap);
  texturePixels += size;
  return bitmap;
}

export function clearAvatarTextureCache() {
  if (working) { purge = true; return; }
  for (const name of sheets.keys()) release(name);
  purge = false;
}
export const avatarCanvasStats = () => ({texturePixels, textureCount: sheets.size, working, queued, limits});

function fittedOutfit(input) {
  const outfit = {...starterOutfit};
  for (const slot of Object.keys(outfit)) {
    if (itemById(input?.[slot])?.slot === slot) outfit[slot] = input[slot];
  }
  return outfit;
}

const fullFrame = [160, -100, 700, 1640];
function framing(options, outfit, layers) {
  if (options.frame || !['portrait','slot'].includes(options.framing)) {
    const [x, y, w, h] = options.frame || fullFrame;
    return [340 + (x-528)*.6183, 1015 + (y-1508)*.6183, w*.6183, h*.6183];
  }
  if (options.framing === 'portrait') return [221, 47, 237, 345];
  if (options.framing === 'slot') {
    const id = outfit[options.focusSlot];
    if (id && layers[id]) {
      const [,x,y,,,w,h] = layers[id];
      const top = id === 'bottom-overall' ? layers['overall-bib'][2] : y;
      const pad = Math.max(8, Math.max(w,y+h-top)*.065);
      return [x-pad, top-pad, w+2*pad, y+h-top+2*pad];
    }
  }
  return framing({},outfit,layers);
}

function costume(outfit, skin, expression) {
  const {top, bottom, hair, hat, shoes, accessory} = outfit;
  const legs = ['skirt', 'shorts'].includes(itemById(bottom).style);
  const lowShoe = !['boots','star'].includes(itemById(shoes).style);
  return [
    legs && skin+'-legs', top === 'top-stripe' && skin+'-arms', skin+'-hands',
    skin+'-face-'+expression, bottom, bottom === 'bottom-denim' && lowShoe && 'denim-cuffs', shoes,
    top === 'top-night' && 'coat-knit', top !== 'top-night' && top,
    bottom === 'bottom-overall' && 'overall-bib', top === 'top-night' && top,
    accessory, hair+(hat ? '-capped' : ''), hat,
  ].filter(Boolean);
}

async function paint(value, options) {
  const current = () => {
    if (options.isCurrent && !options.isCurrent()) throw new DOMException('Preview cancelled','AbortError');
  };
  current();
  const layers = await catalog();
  const outfit = fittedOutfit(options.outfit || value.equipped);
  const skin = skins.some(s => s.id === value.skin) ? value.skin : 'peach';
  const face = faces.some(f => f.id === value.face) ? value.face : 'smile';
  const [x,y,w,h] = framing(options, outfit, layers);
  const scale = Math.min((options.width || 700)/w, (options.height || 1200)/h,
    limits.dimension/Math.max(w,h), Math.sqrt(limits.surfacePixels/(w*h)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w*scale));
  canvas.height = Math.max(1, Math.round(h*scale));
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('캐릭터를 그릴 수 없어요.');
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,-x*canvas.width/w,-y*canvas.height/h);
    for (const key of costume(outfit, skin, face)) {
      const [sheet, left, top, sx, sy, width, height] = layers[key];
      if (left+width <= x || left >= x+w || top+height <= y || top >= y+h) continue;
      current();
      const bitmap = await texture(sheet);
      current();
      ctx.save();
      if (outfit.bottom === 'bottom-overall' && key === outfit.top && key !== 'top-night') {
        // The bib waistband covers the tucked body panel. The sleeve cuffs hang freely.
        const tuck = new Path2D('M0 0H680V1060H0Z M269 516L280 458Q342 446 426 467L433 516Z');
        ctx.clip(tuck, 'evenodd');
      }
      ctx.drawImage(bitmap, sx,sy,width,height, left,top,width,height);
      ctx.restore();
    }
    Object.assign(canvas.dataset, {avatarRenderer:'studio-canvas-v1', avatarStyle:'studio-v22',
      avatarFrame:(options.frame || (!['portrait','slot'].includes(options.framing) ? fullFrame :
        [528+(x-340)/.6183, 1508+(y-1015)/.6183, w/.6183, h/.6183])).join(' '), pose:'idle', framing:options.framing || 'full', skin, face});
    for (const [slot,id] of Object.entries(outfit)) {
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
      if (purge) clearAvatarTextureCache();
    }
  });
  queue = task.catch(() => {});
  return task;
}
