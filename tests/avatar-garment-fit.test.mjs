import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {wearables} from '../docs/wardrobe-core.mjs';
import {itemById} from '../docs/avatar-data.mjs';
import {collectionCut} from '../docs/collection-cuts.mjs';
import {upperFit,lowerFit,outfitFit,garmentFrame,trouserFitLabel} from '../docs/avatar-garment-fit.mjs';

const atlas=name=>JSON.parse(readFileSync(new URL('../docs/assets/studio-wardrobe/'+name+'.json',import.meta.url)));
const plates=atlas('manifest'),pairs=atlas('outfits-v1');
const block=i=>i.plate||i.base||i.regular||i.id;
const cut=i=>i.regular?collectionCut(i):null;
const gown=itemById('starlight-station-skirt-theme');
const coat=itemById('top-night');
assert.equal(lowerFit(gown).type,'long-skirt');
assert.equal(lowerFit(itemById('bottom-starlit-theme')).type,'short-skirt');
assert.equal(lowerFit(itemById('glass-garden-skirt-theme')).type,'midi-skirt');
assert.equal(upperFit(itemById('brass-tower-top-theme')).type,'split-jacket');
// The base garment must remain wearable while the overlay is unavailable.
const fallback=outfitFit({top:coat,bottom:gown},{});
assert.equal(fallback.lower.type,'short-skirt');
assert.ok(fallback.cropSides&&!fallback.replaceSkirt);

// Fit labels follow photographed replacements, never the source garment name.
const moon=itemById('m-moon-bridge-skirt-theme');
assert.equal(lowerFit(moon).silhouette,'wide');
assert.equal(lowerFit(moon,null).silhouette,'slim');
assert.equal(trouserFitLabel(moon),'와이드핏');
assert.equal(trouserFitLabel(gown),'');
assert.equal(trouserFitLabel(coat),'');
assert.equal(trouserFitLabel(itemById('m-top-stripe')),'');
const fits=new Map();
for(const item of wearables.filter(i=>i.body==='male'&&i.slot==='bottom')){
  assert.ok(trouserFitLabel(item),'Missing trouser label '+item.id);
  const id=cut(item)?.part||block(item), style=lowerFit(item).silhouette;
  if(fits.has(id))assert.equal(style,fits.get(id));
  fits.set(id,style);
  assert.equal(lowerFit(item,null).silhouette,lowerFit(itemById(item.regular||item.id)).silhouette);
}
assert.deepEqual(new Set(fits.values()),new Set(['slim','tapered','regular','wide']));
assert.deepEqual(new Set(fits.keys()),new Set(Object.keys(plates).filter(k=>/^(mens-pants|look-trouser-)/.test(k)&&!k.includes('@'))));

let combinations=0;
const types=new Set();
for(const body of ['female','male']){
  const items=slot=>wearables.filter(i=>(i.body||'female')===body&&i.slot===slot);
  const tops=items('top'),bottoms=items('bottom');
  assert.ok(tops.length&&bottoms.length);
  for(const item of [...tops,...bottoms]){
    const profile=item.slot==='top'?upperFit:lowerFit;
    assert.ok(profile(item,null)?.type,'Unregistered base '+block(item));
    assert.ok(profile(item)?.type,'Unregistered cut '+item.id);
    const opening=profile(item).opening;
    if(opening){
      const [,x,,,,width]=plates[block(item)+'-waist'];
      assert.ok(x<=opening[0]&&opening[0]<opening[1]&&opening[1]<=x+width,item.id);
    }
    for(const id of [block(item),cut(item)?.part,profile(item).bib].filter(Boolean)){
      assert.ok(plates[id],'Missing studio layer '+id);
      if(item.slot!=='bottom')continue;
      const [,x,y,,,w,h]=plates[id], [left,top,width,height]=garmentFrame(item);
      assert.ok(x>=left&&y>=top&&x+w<=left+width&&y+h<=top+height,'Clipped '+item.id+' / '+id);
    }
  }
  for(const top of tops)for(const bottom of bottoms){
    const fit=outfitFit({top,bottom},{top:cut(top),bottom:cut(bottom)});
    const pair=block(top)+'_'+block(bottom);
    if(body==='female')assert.ok(pairs[pair],pair);
    assert.equal(fit.restoreHem,!!(fit.upper.opening&&fit.lower.skirt),pair);
    assert.equal(fit.replaceSkirt,!!cut(bottom)?.part?.startsWith('look-skirt-'),pair);
    if(fit.restoreHem)assert.ok(fit.lower.release>fit.upper.hem,pair);
    if(fit.lower.bib)assert.ok(fit.lower.tuck<fit.upper.hem,pair);
    types.add(body+'/'+fit.upper.type+'/'+fit.lower.type);
    combinations++;
  }
}
console.log('Studio garment fit PASS',combinations,'outfits across',types.size,'type pairs');
