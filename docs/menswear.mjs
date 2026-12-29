import {capsuleFit} from './capsule-fit.mjs';
// Permanent item IDs are paired by source, never by the translated name.
import {language,msg} from './locale.mjs';
const t=(ko,en)=>language==='en'?en:ko;
export const garmentSlots=['top','bottom','shoes'];
const cuts={
 top:['jacket',t(['블루종','바시티 재킷','타이 블레이저','후디','금장 제복'],['Blouson','Varsity jacket','Blazer & tie','Hoodie','Gala coat'])],
 bottom:['pants',t(['테이퍼드 진','트랙 팬츠','카고 팬츠','슬랙스'],['Tapered jeans','Track pants','Cargo pants','Slacks'])],
 shoes:['kicks',t(['로우탑','레이스업 부츠','로퍼'],['Low tops','Lace-up boots','Loafers'])]
};
const trouserNames={
 'look-trouser-watch':t('시계 장식 팬츠','Watch trousers'),
 'look-trouser-hakama':t('와이드 플리츠','Wide pleats'),
 'look-trouser-frost':t('방한 팬츠','Winter trousers'),
 'look-trouser-safari':t('사파리 카고','Safari cargo pants'),
 'look-trouser-field':t('필드 팬츠','Field trousers'),
 'look-trouser-dive':t('슬림 팬츠','Slim trousers'),
 'look-trouser-skate':t('스케이트 팬츠','Skater pants'),
 'look-trouser-dress':t('드레스 팬츠','Dress trousers'),
 'look-trouser-messenger':t('절개 팬츠','Panel trousers'),
 'look-trouser-rider':t('라이딩 팬츠','Riding trousers'),
 'look-trouser-deck':t('와이드 팬츠','Wide trousers'),
 'look-trouser-race':t('레이싱 팬츠','Racing trousers'),
 'look-trouser-breeze':t('롤업 크롭 진','Cuffed crop jeans'),
 'look-trouser-sprint':t('크롭 트랙 팬츠','Cropped track pants'),
 'look-trouser-porter':t('포켓 크롭 진','Pocket crop jeans'),
 'look-trouser-ranger':t('플리츠 카고','Pleated cargo pants'),
 'look-trouser-supply':t('와이드 카고','Wide cargo pants'),
 'look-trouser-concert':t('부츠컷 슬랙스','Bootcut slacks'),
 'look-trouser-disco':t('부츠컷 진','Bootcut jeans'),
 'look-trouser-parade':t('금장 부츠컷','Gilt bootcuts')
};
// Retain the original motif and award prefix, even when a theme changes the cut.
export function themeGarmentName(item,part){
 if(!item.plate)return item.name;
 if(item.id==='m-brass-tower-skirt')return t('황동 회중시계 팬츠','Brass pocket-watch trousers');
 const fit=capsuleFit(item);
 const theme=capsuleFit({...item,regular:item.id,id:item.id+'-theme'});
 // Box costumes carry a complete localized title rather than a suffix.
 if(item.box||(!fit&&!theme&&!trouserNames[part]))return item.name;
 const original=cuts[item.slot][1][Number(item.plate.at(-1))];
 const suffix=fit?t(fit.ko,fit.en):original;
 const name=theme?t(theme.ko,theme.en):trouserNames[part]||original;
 return item.name.slice(0,-suffix.length)+name;
}
const themes={
 blossom:[1,3,2],coast:[0,1,0],starlit:[2,3,2],forest:[3,2,1],cafe:[2,0,2],nocturne:[4,3,1],
 'citrus-lane':[1,1,0],'glass-garden':[0,2,1],'starlight-station':[2,3,2],'prism-workshop':[3,0,0],
 'shell-bay':[0,0,0],'apple-pier':[1,2,1],'snow-lake':[3,1,1],'ribbon-post':[2,0,2],
 'brass-tower':[2,3,1],'moon-bridge':[0,3,2],'melon-market':[3,0,0],'ivy-maze':[0,2,1],
 'coral-reef':[1,1,0],'cocoa-hill':[2,0,2],aurora:[3,2,1],'kite-field':[1,2,0],
 'rose-gate':[2,3,2],meteor:[0,1,1],'lemon-fair':[1,0,0],evergreen:[3,2,1],
 'rose-silk':[2,3,2],'deep-sea':[0,1,0],'ice-crystal':[3,2,1],'prism-light':[1,0,0],'night-sky':[4,3,1]
};
const plain={
 'top-stripe':[0,'#466787','인디고','Indigo'],'top-mint':[3,'#539d94','민트','Mint'],
 'top-coral':[1,'#b94754','체리','Cherry'],'top-night':[2,'#383856','네이비','Navy'],
 'bottom-denim':[0,'#425270','워시드','Washed'],'bottom-lilac':[1,'#7879ac','라일락','Lilac'],
 'bottom-check':[3,'#504258','플럼','Plum'],'bottom-overall':[2,'#84755b','샌드','Sand'],
 'shoes-canvas':[0,'#60718c','클래식','Classic'],'shoes-red':[1,'#883939','체리','Cherry'],
 'shoes-lilac':[2,'#6a547e','라일락','Lilac'],'shoes-star':[1,'#9b6937','황혼','Dusk']
};
const seed=id=>[...id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,17);
export function tailor(items,sets){
 const byId=new Map(sets.map(s=>[s.id,s]));
 return items.filter(it=>garmentSlots.includes(it.slot)).map(it=>{
  const {id,slot,price,theme,edition,reward,effect}=it;
  const group=theme||edition, set=byId.get(group), basic=plain[id];
  const [prefix,names]=cuts[slot], n=seed(group||id);
  const index=basic?.[0]??themes[group]?.[garmentSlots.indexOf(slot)]??n%(reward&&slot==='top'?4:names.length);
  const cut=reward==='gold'?4:reward==='spotlight'?(index+2)%4:reward==='runway'?(index+2)%4:index;
  const motif=basic?t(basic[2],basic[3]):set?.motif||set?.name||msg('밤의 왈츠');
  const accent=reward==='spotlight'?t('무대 ','Show '):reward==='runway'?t('런웨이 ','Runway '):'';
  const fit=capsuleFit({id:'m-'+id});
  return {id:'m-'+id,source:id,body:'male',slot,price,theme,edition,reward,effect,
   name:motif+' '+accent+(fit?t(fit.ko,fit.en):names[cut]),style:slot==='bottom'?'pants':slot==='shoes'&&cut===1?'boots':prefix,
   plate:'mens-'+prefix+cut,color:basic?.[1]||set?.color||it.color,
   pattern:basic?null:it.pattern??n%5};
 });
}
// Hair IDs predate the separate wardrobes. Keep receipts and style codes stable.
export const mensHair=[
 {id:'hair-part',slot:'hair',body:'male',name:msg('내추럴 가르마'),price:0,style:'short'},
 {id:'hair-shadow',slot:'hair',body:'male',name:msg('미드나잇 섀도펌'),price:80,style:'short'},
 {id:'hair-dandy',slot:'hair',body:'male',name:msg('블루 댄디컷'),price:70,style:'short'},
 {id:'hair-comma',slot:'hair',body:'male',name:msg('모카 애즈펌'),price:90,style:'short'},
 {id:'hair-frost',slot:'hair',body:'male',name:msg('서리빛 은발'),price:120,style:'short'},
 {id:'hair-ronin',slot:'hair',body:'male',name:msg('바람결 장발'),price:130,style:'long'},
 {id:'hair-pomade',slot:'hair',body:'male',name:msg('에스프레소 포마드'),price:80,style:'short'},
 {id:'hair-cloud',slot:'hair',body:'male',name:msg('살구 구름펌'),price:90,style:'short'},
 {id:'hair-merlot',slot:'hair',body:'male',name:msg('와인 언밸런스컷'),price:100,style:'short'},
 {id:'hair-wolf',slot:'hair',body:'male',name:msg('애시 울프컷'),price:120,style:'long'},
];
const maleCuts=new Set(mensHair.map(item=>item.id));
export const defaultHair=body=>body==='male'?'hair-part':'hair-cocoa';
export const matchingHair=(id,body)=>typeof id==='string'&&maleCuts.has(id)===(body==='male');
export function isFor(item,body){
 if(item?.slot==='hair')return matchingHair(item.id,body);
 return !garmentSlots.includes(item?.slot)||(item.body||'female')===(body||'female');
}
export function forBody(item,body){
 if(!item||isFor(item,body))return item?.id;
 if(item.slot==='hair')return undefined;
 return body==='male'?'m-'+item.id:item.source;
}
export function matchingGarments(outfit,body){
 return garmentSlots.every(k=>typeof outfit?.[k]==='string'&&outfit[k].startsWith('m-')===(body==='male'));
}
export function matchingOutfit(outfit,body){
 return matchingGarments(outfit,body)&&matchingHair(outfit.hair,body);
}
