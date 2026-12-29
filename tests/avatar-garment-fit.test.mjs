import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {wearables,visibleItems} from '../docs/wardrobe-core.mjs';
import {itemById} from '../docs/avatar-data.mjs';
import {tailoredParts} from '../docs/studio-capsules.mjs';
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
assert.equal(fallback.coatFront,'top-night-bell');
assert.equal(outfitFit({top:coat,bottom:gown},{bottom:cut(gown)}).coatFront,'top-night-flare');
assert.equal(outfitFit({top:coat,bottom:itemById('bottom-denim')},{}).coatFront,null);
for(const style of ['top-night-flare','top-night-bell']){
  for(const suffix of ['','@2']){
    const panel=plates[style+suffix],mask=plates[style+'-wool'+suffix];
    assert.deepEqual(panel.slice(1),plates['top-night'+suffix].slice(1));
    assert.deepEqual(mask.slice(1),panel.slice(1));
    for(const [file] of [panel,mask])
      assert.ok(existsSync(new URL('../docs/assets/studio-wardrobe/'+file,import.meta.url)),file);
  }
}

// Fit labels follow photographed replacements, never the source garment name.
const moon=itemById('m-moon-bridge-skirt-theme');
assert.equal(lowerFit(moon).silhouette,'wide');
assert.equal(lowerFit(moon,null).silhouette,'slim');
assert.equal(trouserFitLabel(moon),'와이드핏');
assert.equal(trouserFitLabel(gown),'');
assert.equal(trouserFitLabel(coat),'');
assert.equal(trouserFitLabel(itemById('m-top-stripe')),'');
assert.equal(trouserFitLabel(itemById('m-citrus-lane-skirt')),'쇼츠');
assert.equal(trouserFitLabel(itemById('m-night-sky-skirt')),'플레어핏');
assert.equal(itemById('m-night-sky-skirt').price,400);
assert.ok(itemById('m-brass-tower-skirt-theme').name.endsWith('황동 회중시계 팬츠'));

// The detail crop includes both the cuff and the entire sole. A theme
// can add a boot shaft to a low shoe without changing its receipt.
for(const item of wearables.filter(i=>i.slot==='shoes')){
  const part=tailoredParts({shoes:item},item.body==='male').shoes;
  const [left,top,width,height]=garmentFrame(item);
  const bounds=part?.bounds?[part.bounds]:[];
  if(!part?.draw)for(const key of [block(item),cut(item)?.part].filter(Boolean)){
    const [,x,y,,,w,h]=plates[key];
    bounds.push([x,y,w,h]);
  }
  assert.ok(bounds.length,item.id);
  for(const [x,y,w,h] of bounds)
    assert.ok(x>=left&&y>=top&&x+w<=left+width&&y+h<=top+height,'Shoe detail clipped '+item.id);
}
// A long train or wide sleeve must fit the dye-room crop as well as the
// standalone preview. Camera coordinates are shared by both renderers.
for(const item of wearables.filter(i=>!i.body&&['top','bottom'].includes(i.slot))){
  const part=tailoredParts({[item.slot]:item},false)[item.slot];
  if(!part?.draw)continue;
  const [left,top,width,height]=garmentFrame(item);
  const [x,y,w,h]=part.bounds;
  assert.ok(x>=left&&y>=top&&x+w<=left+width&&y+h<=top+height,'Clipped custom cut '+item.id);
}
const women=wearables.filter(i=>!i.body&&i.slot==='bottom'&&i.edition);
assert.ok(women.length>=82);
for(const item of women){
  assert.ok(!item.name.endsWith('하의')&&!item.name.includes('undefined'),item.id);
  const value={owned:[item.regular||item.id],equipped:{},body:'female'};
  for(const query of [item.name,item.legacyName]){
    assert.ok(query,item.id);
    const matches=visibleItems({value,tab:'wardrobe',slot:'bottom',themed:!!item.regular,query});
    assert.ok(matches.some(i=>i.id===item.id),item.id+' / '+query);
  }
}
assert.equal(itemById('ribbon-post-skirt').name,'리본 랩스커트');
assert.equal(itemById('aurora-runway').name,'오로라 런웨이 큐롯');
assert.notEqual(itemById('lemon-fair-top-theme').name,'테마 · '+itemById('lemon-fair-top').name);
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

// Every worn lining (including the conductor's replacement front) needs
// the matched exposure. A dye, hat or theme ID must not select another one.
const linings=Object.keys(plates).filter(k=>/^(mens-jacket|look-jacket-)\d+$/.test(k)||k==='mantle-starlight-station');
const available=new Set();
for(const top of linings)for(const bottom of fits.keys()){
  const id='wear-'+top+'_'+bottom;
  available.add(id);
  const a=pairs[id], b=pairs[id+'@2'];
  assert.ok(a&&b,'Missing assembled menswear '+id);
  assert.deepEqual(b.slice(1,3),a.slice(1,3));
  assert.deepEqual(b.slice(3),a.slice(3).map(v=>v*2));
  for(const plate of [a,b]){
    assert.ok(existsSync(new URL('../docs/assets/studio-wardrobe/'+plate[0],import.meta.url)),id);
  }
}
assert.ok(linings.length>=11 && fits.size>=16);
assert.deepEqual(new Set(Object.keys(pairs).filter(k=>k.startsWith('wear-')&&!k.includes('@'))),available);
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
    else {
      const lining=top.trim && plates['mantle-'+top.box+'-back']?'mantle-'+top.box:cut(top)?.lining||block(top);
      assert.ok(available.has('wear-'+lining+'_'+(cut(bottom)?.part||block(bottom))),pair);
    }
    assert.equal(fit.restoreHem,!!(fit.upper.opening&&fit.lower.skirt),pair);
    assert.equal(fit.replaceSkirt,!!cut(bottom)?.part?.startsWith('look-skirt-'),pair);
    if(fit.restoreHem)assert.ok(plates[fit.coatFront]&&plates[fit.coatFront+'-wool'],pair);
    else assert.equal(fit.coatFront,null,pair);
    if(fit.lower.bib)assert.ok(fit.lower.tuck<fit.upper.hem,pair);
    types.add(body+'/'+fit.upper.type+'/'+fit.lower.type);
    combinations++;
  }
}
console.log('Studio garment fit PASS',combinations,'outfits across',types.size,'type pairs');
