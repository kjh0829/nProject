import {itemById,owns} from './avatar-data.mjs';
import {avatarBalance} from './avatar-core.mjs';
import {targetFor} from './debut.mjs';
import {salePrice} from './collection-core.mjs';
import {boxGoal,ribbonPrice} from './theme-boxes.mjs';
import {isFor} from './menswear.mjs';
import {language} from './locale.mjs';
const t=(ko,en)=>language==='en'?en:ko;

// One display model for Home and My goals. Use the signed-in member's
// current price list, including explicit nulls. A wish is never a purchase.
export function collectionGoal(wallet,progress){
 const target=targetFor(wallet);
 const missing=target&&Object.values(target.outfit).filter(id=>id&&!owns(wallet.owned,id));
 const item=itemById(target?missing[0]:wallet.collection?.wish);
 if(!item||owns(wallet.owned,item.id))return null;
 if(item.reward||item.box){
  const box=boxGoal(wallet,progress,item.id);
  if(!box)return null; // Normal region rewards use the star / stage card.
  const {free,unlocked,canPick,ribbons}=box;
  const needed=t('리본 '+ribbons+'/'+ribbonPrice,'Ribbons '+ribbons+'/'+ribbonPrice);
  const action=!unlocked?t('지역 완주 필요','Clear region'):free?t('첫 상자 무료','Free box'):
   canPick?t('확정 선택 가능','Pick now'):box.freeReady>=box.need?t('무료 '+box.need+'곳 후 선택','Pick after '+box.need+' free'):
   box.choose?t('두 벌 중 선택','Choose 1 of 2'):box.freeReady?t('무료 상자 '+box.freeReady+'곳',box.freeReady+' free') :t('테마 상자','Theme box');
  return {item,label:item.name,href:'#avatar?boxGoal='+encodeURIComponent(item.id),
   caption:action,amount:needed,detail:action+' · '+needed,kind:'box'};
 }
 if(!isFor(item,wallet.body))return null;
 const price=target?target.cost:salePrice(item);
 if(price===0)return null;
 const need=price===null?null:Math.max(0,price-avatarBalance(wallet));
 const label=target&&missing.length>1?item.name+t(' 외 '+(missing.length-1)+'벌',' +'+(missing.length-1)):item.name;
 const caption=price===null?t('판매 중지','Unavailable'):price+' P';
 const amount=price===null?t('확인','Details'):need?t(need+' P 더',need+' P short'):t('구매 가능','Ready');
 const detail=price===null?caption:caption+' · '+amount;
 return {item,label,caption,amount,detail,kind:'shop',price,need,
  href:target?'#avatar?goal=1':'#avatar?item='+encodeURIComponent(item.id)};
}
