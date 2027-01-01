import assert from 'node:assert/strict';
import {emptyAvatar} from '../docs/avatar-core.mjs';
import {changeModel} from '../docs/runway-core.mjs';
import {stylePicks} from '../docs/style-picks.mjs';
import {catalog,wearables,mixPool,hasRegionPin,visibleItems} from '../docs/wardrobe-core.mjs';
import {regularId} from '../docs/avatar-data.mjs';
import {validOutfit} from '../docs/collection-core.mjs';
import {isFor,matchingOutfit} from '../docs/menswear.mjs';

let checked=0;
for(const body of ['female','male']){
 const starter=changeModel(emptyAvatar(),body).value;
 const prefix=body==='male'?'m-':'',top=prefix+'evergreen-couture';
 const shop=mixPool(starter,true);
 assert(shop.some(i=>i.id===prefix+'top-mint'));
 assert(!shop.some(i=>i.id===top||i.id===prefix+'evergreen-skirt'||i.id==='evergreen-jewel'));
 assert(mixPool(starter).every(i=>starter.owned.includes(regularId(i.id))));
 assert.equal(stylePicks(starter,starter.equipped,'top').length,1);
 assert.deepEqual(stylePicks(starter,{...starter.equipped,top},'top'),[]);
 assert(!hasRegionPin(starter,'evergreen'));
 const value={...starter,owned:catalog.map(i=>i.id)};
 const before=structuredClone(value);
 for(const item of wearables.filter(i=>isFor(i,body))){
  const options=stylePicks(value,{...value.equipped,[item.slot]:item.id},item.slot);
  assert.equal(options.length,3,item.id);
  for(const {outfit} of options){
   assert.equal(outfit[item.slot],item.id);
   assert(validOutfit(outfit,value.owned));
   assert(matchingOutfit(outfit,body));
  }
  assert.equal(new Set(options.map(({outfit})=>[outfit.top,outfit.bottom,outfit.hair,outfit.shoes].map(regularId).join())).size,3);
  checked++;
 }
 assert.deepEqual(value,before);
 assert(hasRegionPin(value,'evergreen'));
 const rack={value,tab:'wardrobe',query:'',slot:'accessory'};
 assert.deepEqual(visibleItems({...rack,group:'evergreen'}).map(i=>i.id),['evergreen-jewel']);
 const other=prefix+'top-mint';
 const acquired={[top]:500,[other]:1000};
 const read=(options={})=>visibleItems({...rack,slot:'top',sort:'recent',acquired,...options});
 assert.deepEqual(read().slice(0,2).map(i=>i.id),[other,top]);
 assert.equal(read({acquired:{}}).at(-1).id,top);
 assert.equal(read({acquired:{[prefix+'evergreen-top']:1200},themed:true})[0].regular,prefix+'evergreen-top');
 const used=prefix+'evergreen-top';
 const saved={...value,collection:{looks:[{equipped:{top:used+'-theme'}}]},partner:{looks:[{equipped:{accessory:'evergreen-jewel'}}]}};
 assert(!read({value:saved,sort:'unused'}).some(i=>i.id===used));
 assert(!read({value:saved,sort:'unused',themed:true}).some(i=>i.regular===used));
 assert(!visibleItems({...rack,value:saved,sort:'unused'}).some(i=>i.id==='evergreen-jewel'));
 const daily={...starter,owned:[...starter.owned,other],collection:{looks:[{equipped:starter.equipped}]}};
 const picks=stylePicks(daily,starter.equipped,null,{top:6,shoes:0});
 assert.equal(picks[0].outfit.top,other);
 const pin={...daily,owned:[...starter.owned,'evergreen-jewel']};
 assert.equal(stylePicks(pin,starter.equipped,null,{top:6,shoes:0})[0].outfit.accessory,'evergreen-jewel');
}
console.log('PASS',checked,'owned anchors, regional pins, acquisition date order, saved looks and daily palette');
