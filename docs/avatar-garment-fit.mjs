import {capsuleFit} from './capsule-fit.mjs';
// Fit is registered by the photographed block, never by a translated name,
// reward ID or colour. All measurements use the 680 x 1060 studio camera.
import {language} from './locale.mjs';
import {collectionCut} from './collection-cuts.mjs';

const shirt={type:'tee',arms:true,hem:493};
const knit={type:'knit',hem:513};
const hoodie={type:'hoodie',hem:513};
const coat={type:'open-coat',hem:645,opening:[320,410],facingEnd:615};
const jacket={type:'jacket',hem:493};
const blazer={type:'blazer',hem:516};
const uniform={type:'uniform',hem:528};

const tops={
  'top-stripe':shirt,'top-mint':hoodie,'top-night':coat,
  'top-blossom':knit,'top-coast':knit,'top-coral':knit,'top-starlit':knit,
  'top-forest':knit,'top-cafe':knit,
  'mens-jacket0':jacket,'mens-jacket1':jacket,'mens-jacket2':blazer,
  'mens-jacket3':hoodie,'mens-jacket4':uniform
};
const splitFronts=new Set(['look-woman1-watch','look-woman1-ivy','look-woman2-rose']);

const pants={type:'pants',legs:false};
// A trouser can cover the same body layer as another and have a different
// silhouette. Select by the photographed leg, including replacement designs.
const trouserFits={
  'mens-pants0':'tapered','mens-pants1':'tapered','mens-pants2':'regular','mens-pants3':'slim',
  'look-trouser-dress':'slim','look-trouser-dive':'slim',
  'look-trouser-race':'tapered','look-trouser-messenger':'tapered','look-trouser-watch':'tapered',
  'look-trouser-field':'regular','look-trouser-frost':'regular','look-trouser-safari':'regular',
  'look-trouser-rider':'regular','look-trouser-ranger':'regular',
  'look-trouser-breeze':'tapered','look-trouser-sprint':'tapered','look-trouser-porter':'tapered',
  'look-trouser-concert':'wide','look-trouser-disco':'wide','look-trouser-parade':'wide',
  'look-trouser-supply':'wide',
  'look-trouser-skate':'wide','look-trouser-deck':'wide','look-trouser-hakama':'wide'
};
// The photographed skin below a rolled cuff travels with the ankle socket,
// independent of dyes. The item-only thumbnail ends at the cuff.
const cropped={'look-trouser-breeze':850,'look-trouser-sprint':876,'look-trouser-porter':862};
const bells=new Set(['look-trouser-concert','look-trouser-disco','look-trouser-parade']);
const labels=language==='en'
  ? {slim:'Slim fit',tapered:'Tapered',regular:'Regular',wide:'Wide fit'}
  : {slim:'슬림핏',tapered:'테이퍼드핏',regular:'레귤러핏',wide:'와이드핏'};
export function trouserFitLabel(item){
  const fit=lowerFit(item),en=language==='en';
  const pattern=capsuleFit(item);
  if(pattern&&item.slot==='bottom'){
    if(item.body!=='male')return '';
    if(pattern.family==='shorts')return en?'Shorts':'쇼츠';
    if(pattern.family==='flare')return en?'Flared':'플레어핏';
    return labels[pattern.family]||'';
  }
  if(fit?.crop)return en?'Tapered · Crop':'크롭 테이퍼드핏';
  if(fit?.flare)return en?'Wide fit · Flare':'와이드핏 · 부츠컷';
  if(fit?.gusset)return en?'Cargo · '+labels[fit.silhouette]:'카고 · '+labels[fit.silhouette];
  return labels[fit?.silhouette]||'';
}
const shorts={type:'shorts',legs:true};
const bib={type:'overalls',legs:false,bib:'overall-bib',tuck:445};
const mini={type:'short-skirt',legs:true,skirt:true};
const midi={type:'midi-skirt',legs:true,skirt:true};
const long={type:'long-skirt',legs:true,skirt:true};

const bottoms={
  'bottom-denim':{...pants,cuff:'denim-cuffs'},'bottom-lilac':shorts,'bottom-overall':bib,
  'bottom-check':mini,'bottom-blossom':mini,'bottom-coast':mini,
  'bottom-starlit':mini,'bottom-forest':mini,'bottom-cafe':mini,'bottom-nocturne':long,
  'mens-pants0':pants,'mens-pants1':pants,'mens-pants2':pants,'mens-pants3':pants
};
// Full theme skirts replace the silhouette. Belts, pockets and bows keep it.
const skirts={
  tennis:mini,apron:mini,parcel:mini,
  petal:midi,prism:midi,ripple:midi,panel:midi,flame:midi,
  gown:long,frost:long,clock:long,moon:long,cascade:long,ball:long,pine:long,veil:long
};

// The widest pleats sit at different heights. Choose by the actual
// photographed block, not the length or the colourway of the dress.
const fullSkirts=new Set([
  'bottom-check','bottom-blossom','bottom-coast','bottom-starlit',
  'look-skirt-ball','look-skirt-cascade','look-skirt-petal','look-skirt-prism',
  'look-skirt-ripple','look-skirt-tennis'
]);

const block=item=>item.plate||item.base||item.regular||item.id;
const design=item=>item?.regular?collectionCut(item):null;

export function upperFit(item,cut=design(item)){
  if(!item)return;
  const base=tops[block(item)];
  if(base && splitFronts.has(cut?.part))return {...base,type:'split-jacket',hem:530};
  return base;
}

export function lowerFit(item,cut=design(item)){
  if(!item)return;
  const part=cut?.part;
  if(item.body==='male'){
    const base=bottoms[block(item)];
    const silhouette=trouserFits[part||block(item)];
    return base && silhouette && {...base,silhouette,crop:cropped[part],flare:bells.has(part),
      gusset:part==='look-trouser-ranger'||part==='look-trouser-supply'};
  }
  if(!part?.startsWith('look-skirt-'))return bottoms[block(item)];
  const skirt=skirts[part.slice('look-skirt-'.length)];
  return skirt && {...skirt,overlay:true};
}

// During rendering use only the cuts that actually loaded. A cached atlas
// without the theme overlay still has the shape of the original garment.
export function outfitFit(items,cuts){
  const upper=upperFit(items.top,cuts.top||null);
  const lower=lowerFit(items.bottom,cuts.bottom||null);
  const replaceSkirt=!!lower.overlay;
  const restoreHem=!!(upper.opening && lower.skirt);
  const skirt=replaceSkirt?cuts.bottom.part:block(items.bottom);
  const coatFront=restoreHem ? block(items.top)+(fullSkirts.has(skirt)?'-bell':'-flare') : null;
  return {upper,lower,replaceSkirt,coatFront,restoreHem,
    // The older, assembled photos are a fallback for cached atlases.
    cropSides:restoreHem && (replaceSkirt || lower.type==='short-skirt'),
    // In the paired photo the original hem ends just below the new waistband.
    join:510};
}

// Keep the same framing when changing a dye or switching between a
// regular item and a decorated version of the same length.
export function garmentFrame(item){
  const pattern=capsuleFit(item);
  if(item?.slot==='shoes'){
    // Keep both turned toes and the highest boot cuff in the same crop.
    if(pattern?.cut==='riding')return [133,647,376,403];
    if(pattern?.family==='boots'||item.style==='boots'||design(item)?.part==='look-shoe-guard')return [135,711,381,341];
    return [129,820,389,228];
  }
  if(item?.slot==='top'){
    if(pattern?.cut==='coat'||item.reward==='gold'||item.box)return [102,20,456,844];
    // Include hat crowns, cuffs and the seam below the jacket.
    if(item.body==='male')return [116,20,426,608];
    if(pattern)return [102,20,456,700];
    return upperFit(item)?.opening?[136,20,386,668]:[136,20,386,610];
  }
  if(item?.slot==='bottom'&&pattern){
    if(item.body!=='male'&&pattern.cut==='rays')return [110,310,444,590];
    if(item.body!=='male'&&['shorts','short-skirt','midi-skirt'].includes(pattern.family))return [110,310,444,480];
    return [110,310,444,750];
  }
  switch(lowerFit(item)?.type){
    // Keep both soles and enough torso to judge the waist on full-length pieces.
    case 'overalls': return [130,210,398,850];
    case 'pants': return [123,330,412,730];
    case 'long-skirt': return [134,330,390,730];
    case 'midi-skirt': return [134,330,390,439];
    default: return [134,330,390,373];
  }
}
