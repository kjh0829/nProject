import {validDyes} from './atelier-color.mjs';
const keys=['hair','tips','fade','eyes','top','bottom','shoes'];
import {adaptOutfit,adaptHair} from './outfit-choices.mjs';
import {matchingOutfit} from './menswear.mjs';
import {validOutfit} from './collection-core.mjs';
import {avatarSlots,validAppearance} from './avatar-data.mjs';
import {catalog} from './wardrobe-core.mjs';
const ids=catalog.map(i=>i.id);
export function styleCode(wallet){
 const parts=avatarSlots.map(({id})=>wallet.equipped[id]||'');
 const style=wallet.fair?.style||0;
 // Keep previously published AK1–AK3 codes byte-for-byte stable for classic looks.
 const shaped=wallet.eyeShape&&wallet.eyeShape!=='classic';
 if(shaped||style||keys.some(k=>wallet.dyes?.[k]!=null)){
  const finish=keys.map(k=>wallet.dyes?.[k]?.toString(16)??'-').join('')+style;
  const prefix=shaped?['AK4',wallet.body||'female',finish,wallet.eyeShape]:['AK3',wallet.body||'female',finish];
  return [...prefix,wallet.skin,wallet.face,...parts].join('.');
 }
 return (wallet.body==='male'?'AK2.male.':'AK1.')+[wallet.skin,wallet.face,...parts].join('.');
}
export function decodeStyle(text){
 if(typeof text!=='string'||text.length>260)return null;
 const fields=text.trim().split('.');
 const version=fields.shift();
 const styled=version==='AK3'||version==='AK4';
 const body=styled&&fields.shift();
 const finish=styled&&fields.shift();
 const shape=version==='AK4'?{eyeShape:fields.shift()}:{};
 const male=version==='AK2'&&fields.shift()==='male';
 const [skin,face,...items]=fields;
 if((version!=='AK1'&&!styled&&!male)||items.length!==avatarSlots.length||!validAppearance({skin,face,...shape}))return null;
 const equipped=Object.fromEntries(avatarSlots.map(({id},i)=>[id,items[i]||null]));
 if(!validOutfit(equipped,ids))return null;
 if(styled){
  if(!['male','female'].includes(body)||!/^[-0-9a-c]{7}[0-3]$/.test(finish)||!matchingOutfit(equipped,body))return null;
  const dyes={};
  keys.forEach((k,i)=>{if(finish[i]!=='-')dyes[k]=parseInt(finish[i],16);});
  return validDyes(dyes)?{skin,face,...shape,body,equipped,dyes,fair:{style:Number(finish[7])}}:null;
 }
 if(male)return {skin,face,body:'male',equipped:adaptHair(adaptOutfit(equipped,'male'),'male')};
 const fitted=adaptHair(equipped,'female');
 return matchingOutfit(fitted,'female')?{skin,face,equipped:fitted}:null;
}
export const grade=item=>item.reward==='gold'||item.price>=300?2:item.reward||item.price>=120?1:0;
