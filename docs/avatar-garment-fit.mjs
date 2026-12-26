// Fit is registered by the photographed block, never by a translated name,
// reward ID or colour. All measurements use the 680 x 1060 studio camera.
import {collectionCut} from './collection-cuts.mjs';

const shirt={type:'tee',arms:true,hem:493};
const knit={type:'knit',hem:513};
const hoodie={type:'hoodie',hem:513};
const coat={type:'open-coat',hem:645,opening:[320,410],
  // pivot, width under the panel, row where the folds start to spread
  folds:[[320,.82,630],[380,.51,615]]};
const jacket={type:'jacket',hem:493};
const blazer={type:'blazer',hem:516};
const uniform={type:'uniform',hem:539};

const tops={
  'top-stripe':shirt,'top-mint':hoodie,'top-night':coat,
  'top-blossom':knit,'top-coast':knit,'top-coral':knit,'top-starlit':knit,
  'top-forest':knit,'top-cafe':knit,
  'mens-jacket0':jacket,'mens-jacket1':jacket,'mens-jacket2':blazer,
  'mens-jacket3':hoodie,'mens-jacket4':uniform
};
const splitFronts=new Set(['look-woman1-watch','look-woman1-ivy','look-woman2-rose']);

const pants={type:'pants',legs:false};
const shorts={type:'shorts',legs:true};
const bib={type:'overalls',legs:false,bib:'overall-bib',tuck:445};
const mini={type:'short-skirt',legs:true,skirt:true,release:676};
const midi={type:'midi-skirt',legs:true,skirt:true,release:703};
const long={type:'long-skirt',legs:true,skirt:true,release:734};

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
  return {upper,lower,replaceSkirt,restoreHem,
    cropSides:restoreHem && (replaceSkirt || lower.type==='short-skirt'),
    // In the paired photo the original hem ends just below the new waistband.
    join:510};
}

// Keep the same framing when changing a dye or switching between a
// regular item and a decorated version of the same length.
export function garmentFrame(item){
  if(item?.slot==='top'){
    if(item.body==='male')return [135,64,385,553];
    return upperFit(item)?.opening?[155,68,361,602]:[155,68,361,556];
  }
  switch(lowerFit(item)?.type){
    case 'overalls': return [155,219,360,750];
    case 'pants': return [145,382,375,594];
    case 'long-skirt': return [145,365,375,536];
    case 'midi-skirt': return [157,360,366,409];
    default: return [168,360,345,343];
  }
}
