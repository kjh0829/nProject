import {adaptOutfit,adaptHair} from './outfit-choices.mjs';
import {matchingOutfit} from './menswear.mjs';
import {validOutfit} from './collection-core.mjs';
import {avatarSlots,studioSkins,faces} from './avatar-data.mjs';
import {catalog} from './wardrobe-core.mjs';
const ids=catalog.map(i=>i.id);
export function styleCode(wallet){
 const parts=avatarSlots.map(({id})=>wallet.equipped[id]||'');
 return (wallet.body==='male'?'AK2.male.':'AK1.')+[wallet.skin,wallet.face,...parts].join('.');
}
export function decodeStyle(text){
 if(typeof text!=='string'||text.length>260)return null;
 const fields=text.trim().split('.');
 const version=fields.shift();
 const male=version==='AK2'&&fields.shift()==='male';
 const [skin,face,...items]=fields;
 if((version!=='AK1'&&!male)||items.length!==avatarSlots.length||!studioSkins.some(s=>s.id===skin)||!faces.some(f=>f.id===face))return null;
 const equipped=Object.fromEntries(avatarSlots.map(({id},i)=>[id,items[i]||null]));
 if(!validOutfit(equipped,ids))return null;
 if(male)return {skin,face,body:'male',equipped:adaptHair(adaptOutfit(equipped,'male'),'male')};
 const fitted=adaptHair(equipped,'female');
 return matchingOutfit(fitted,'female')?{skin,face,equipped:fitted}:null;
}
export const grade=item=>item.reward==='gold'||item.price>=300?2:item.reward||item.price>=120?1:0;
