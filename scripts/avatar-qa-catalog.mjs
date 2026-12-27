import {avatarItems,avatarSlots,faces,itemById,longHair,maleStarter,mensItems,nocturne,runwayHair,
 starterOutfit,studioSkins,themedItems} from '../docs/avatar-data.mjs';
import {editionItems} from '../docs/editions.mjs';
import {themePieces} from '../docs/theme-pieces.mjs';
import {wearables} from '../docs/wardrobe-core.mjs';
import {isFor} from '../docs/menswear.mjs';
import {avatarProfiles} from '../docs/avatar-profiles.mjs';
import {avatarLayers} from '../docs/avatar-layers.mjs';
import {buildAvatarQaPlan} from '../docs/avatar-qa.mjs';
import {hash} from './avatar-qa-inputs.mjs';

export function studioPlan(items=wearables){
 const slots=avatarSlots.map(s=>s.id),cases=new Map(),pairs={},covered=new Set();
 const ids=new Set(items.map(i=>i.id));
 if(ids.size!==items.length)throw Error('Duplicate wearable');
 if(items===wearables){
  for(const group of [avatarItems,longHair,nocturne,runwayHair,editionItems,mensItems,themePieces,themedItems])
   for(const {id} of group)if(!ids.has(id))throw Error('Missing in wardrobe: '+id);
 }
 for(const item of items){
  if(!/^[a-z0-9-]+$/.test(item.id)||!slots.includes(item.slot)||
    (items===wearables&&itemById(item.id)?.slot!==item.slot))throw Error('Invalid wearable: '+item.id);
 }
 for(const body of ['female','male']){
  const starter=body==='male'?maleStarter:starterOutfit;
  const by=slot=>items.filter(i=>i.slot===slot&&isFor(i,body));
  const {top,bottom,shoes,hair,hat,accessory}=Object.fromEntries(slots.map(slot=>{
   const list=by(slot);
   if(!list.length||starter[slot]&&!list.some(i=>i.id===starter[slot]))throw Error('Missing slot or starter: '+body+' '+slot);
   return [slot,list];
  }));
  const add=(group,patch,skin='peach',face='smile',focus=null)=>{
   const outfit={...starter,...patch},look={body,skin,face};
   const key=JSON.stringify([outfit,look,focus]);
   const name=body+'/'+group;
   pairs[name]=(pairs[name]||0)+1;
   if(cases.has(key)){cases.get(key).groups.push(group);return;}
   cases.set(key,{id:'studio-'+hash(key).slice(0,24),look,outfit,focus,groups:[group]});
  };
  // Every public design, even a reward, colour variant or alternate cut, gets
  // its own slot preview and a full outfit. No representative sampling.
  for(const slot of slots)for(const item of by(slot)){
   covered.add(item.id);
   add('card',{[slot]:item.id},undefined,undefined,slot);
   add('outfit',{[slot]:item.id});
  }
  for(const a of top){
   for(const b of bottom)add('top-bottom',{top:a.id,bottom:b.id});
   for(const c of accessory)add('top-accessory',{top:a.id,accessory:c.id});
   for(const s of studioSkins)for(const f of faces)add('top-look',{top:a.id},s.id,f.id);
  }
  for(const b of bottom)for(const s of shoes)add('bottom-shoes',{bottom:b.id,shoes:s.id});
  for(const shoe of shoes)for(const s of studioSkins)add('shoe-skin',{shoes:shoe.id},s.id);
  for(const h of hair){
   for(const cap of [null,...hat])for(const f of faces)add('hair-hat',{hair:h.id,hat:cap?.id??null},undefined,f.id);
   for(const c of accessory)for(const f of c.style==='glasses'?faces:[faces[0]])
    add('hair-accessory',{hair:h.id,accessory:c.id},undefined,f.id);
   for(const s of studioSkins)add('hair-skin',{hair:h.id},s.id);
  }
 }
 if(covered.size!==ids.size)throw Error('Wearable without a body or test');
 return {cases:[...cases.values()],itemCount:ids.size,pairCounts:pairs};
}

export function catalogs(){
 return {atlas:buildAvatarQaPlan(),studio:studioPlan()};
}

const low=avatarItems.find(i=>i.slot==='shoes'&&!avatarProfiles[avatarLayers[i.id].profile].boot);
export function dependencies(test,suite,layers=avatarLayers){
 const ids=new Set(Object.values(test.outfit).filter(Boolean));
 if(suite==='atlas'){
  // inspectAvatarCase also renders the first low shoe to check boot openings.
  if(avatarProfiles[layers[test.outfit.shoes].profile].boot)ids.add(low.id);
 }else{
  for(const id of ids){
   const item=itemById(id);
   for(const base of [item?.source,item?.base,item?.regular])if(base&&itemById(base))ids.add(base);
  }
 }
 return [...ids].sort();
}
