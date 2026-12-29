import {themePieces} from './theme-pieces.mjs';
import {tailor,mensHair,defaultHair,themeGarmentName} from './menswear.mjs';
import {editionById,editionItems,editions,editionName} from './editions.mjs';
import {collectionCut} from './collection-cuts.mjs';
import {language,msg} from './locale.mjs';
export const avatarSlots=[{id:'hair',name:msg('머리')},{id:'hat',name:msg('모자')},{id:'top',name:msg('상의')},{id:'bottom',name:msg('하의')},{id:'shoes',name:msg('신발')},{id:'accessory',name:msg('소품')}];
export const skins=[{id:'peach',name:msg('복숭아빛'),color:'#f4c8a2'},{id:'honey',name:msg('꿀빛'),color:'#c99262'},{id:'cocoa',name:msg('코코아빛'),color:'#8e5e49'},{id:'rose',name:msg('장밋빛'),color:'#f4d6c4'}];
export const faces=[{id:'smile',name:msg('방긋')},{id:'sparkle',name:msg('반짝')},{id:'calm',name:msg('느긋')}];
// The original three portraits are also the atlas QA set and first-look choices.
export const studioFaces=[...faces,{id:'wink',name:msg('윙크')},{id:'chic',name:msg('시크')},{id:'surprise',name:msg('깜짝')}];
export const eyeShapes=[{id:'classic',name:msg('기본형')},{id:'soft',name:msg('다정한 눈매')},{id:'sharp',name:msg('또렷한 눈매')}];
// Version 1 saves predate eyeShape. Read them without migrating the wallet.
export const validAppearance=v=>studioSkins.some(s=>s.id===v.skin)&&studioFaces.some(f=>f.id===v.face)&&
 (v.eyeShape===undefined||eyeShapes.some(i=>i.id===v.eyeShape));
export const avatarItems=[
{id:'hair-cocoa',slot:'hair',name:msg('코코아 숏컷'),price:0,style:'short',color:'#664b45'},
{id:'hair-peach',slot:'hair',name:msg('복숭아 단발'),price:70,style:'bob',color:'#d88e8b'},
{id:'hair-lilac',slot:'hair',name:msg('라일락 웨이브'),price:100,style:'wave',color:'#a491c6'},
{id:'hair-silver',slot:'hair',name:msg('달빛 묶음머리'),price:120,style:'ponytail',color:'#c6ccd8'},
{id:'hat-beret',slot:'hat',name:msg('크림 베레모'),price:60,style:'beret',color:'#eee0b9'},
{id:'hat-sprout',slot:'hat',name:msg('새싹 보닛'),price:90,style:'sprout',color:'#90af88'},
{id:'hat-wizard',slot:'hat',name:msg('별빛 마법 모자'),price:150,style:'wizard',color:'#8370aa'},
{id:'top-stripe',slot:'top',name:msg('크림 줄무늬'),price:0,style:'stripe',color:'#f2e8ca'},
{id:'top-mint',slot:'top',name:msg('민트 후디'),price:60,style:'hoodie',color:'#9ac3b4'},
{id:'top-coral',slot:'top',name:msg('코랄 니트'),price:80,style:'knit',color:'#df9a90'},
{id:'top-night',slot:'top',name:msg('밤하늘 코트'),price:140,style:'coat',color:'#75628c'},
{id:'bottom-denim',slot:'bottom',name:msg('산책 데님'),price:0,style:'pants',color:'#7c94ad'},
{id:'bottom-lilac',slot:'bottom',name:msg('라일락 반바지'),price:50,style:'shorts',color:'#b3a1c8'},
{id:'bottom-check',slot:'bottom',name:msg('체크 스커트'),price:80,style:'skirt',color:'#bb8b92'},
{id:'bottom-overall',slot:'bottom',name:msg('우유빛 멜빵'),price:100,style:'overall',color:'#e5d8b9'},
{id:'shoes-canvas',slot:'shoes',name:msg('기본 캔버스'),price:0,style:'canvas',color:'#ded9ce'},
{id:'shoes-red',slot:'shoes',name:msg('체리 부츠'),price:50,style:'boots',color:'#b9646b'},
{id:'shoes-lilac',slot:'shoes',name:msg('구름 운동화'),price:70,style:'sneakers',color:'#ae9ec7'},
{id:'shoes-star',slot:'shoes',name:msg('별가루 부츠'),price:100,style:'star',color:'#d6b86f'},
{id:'acc-bag',slot:'accessory',name:msg('별 편지 가방'),price:80,style:'bag',color:'#b98260'},
{id:'acc-glasses',slot:'accessory',name:msg('동그란 안경'),price:60,style:'glasses',color:'#68516e'},
{id:'acc-bird',slot:'accessory',name:msg('두리 친구'),price:160,style:'bird',color:'#e4bf72'},
{"id":"hair-blossom","slot":"hair","name":msg("벚꽃 소풍 단발"),"price":90,"style":"bob","color":"#ce879c","theme":"blossom"},
{"id":"hat-blossom","slot":"hat","name":msg("벚꽃 소풍 모자"),"price":70,"style":"beret","color":"#ce879c","theme":"blossom"},
{"id":"top-blossom","slot":"top","name":msg("벚꽃 소풍 상의"),"price":90,"style":"knit","color":"#ce879c","theme":"blossom"},
{"id":"bottom-blossom","slot":"bottom","name":msg("벚꽃 소풍 스커트"),"price":70,"style":"skirt","color":"#ce879c","theme":"blossom"},
{"id":"shoes-blossom","slot":"shoes","name":msg("벚꽃 소풍 운동화"),"price":60,"style":"sneakers","color":"#ce879c","theme":"blossom"},
{"id":"acc-blossom","slot":"accessory","name":msg("벚꽃 소풍 가방"),"price":80,"style":"bag","color":"#ce879c","theme":"blossom"},
{"id":"hair-coast","slot":"hair","name":msg("바다 산책 단발"),"price":90,"style":"bob","color":"#426384","theme":"coast"},
{"id":"hat-coast","slot":"hat","name":msg("바다 산책 모자"),"price":70,"style":"beret","color":"#426384","theme":"coast"},
{"id":"top-coast","slot":"top","name":msg("바다 산책 상의"),"price":90,"style":"knit","color":"#426384","theme":"coast"},
{"id":"bottom-coast","slot":"bottom","name":msg("바다 산책 스커트"),"price":70,"style":"skirt","color":"#426384","theme":"coast"},
{"id":"shoes-coast","slot":"shoes","name":msg("바다 산책 운동화"),"price":60,"style":"sneakers","color":"#426384","theme":"coast"},
{"id":"acc-coast","slot":"accessory","name":msg("바다 산책 가방"),"price":80,"style":"bag","color":"#426384","theme":"coast"},
{"id":"hair-starlit","slot":"hair","name":msg("별빛 도서관 단발"),"price":90,"style":"bob","color":"#333958","theme":"starlit"},
{"id":"hat-starlit","slot":"hat","name":msg("별빛 도서관 모자"),"price":70,"style":"beret","color":"#333958","theme":"starlit"},
{"id":"top-starlit","slot":"top","name":msg("별빛 도서관 상의"),"price":90,"style":"knit","color":"#333958","theme":"starlit"},
{"id":"bottom-starlit","slot":"bottom","name":msg("별빛 도서관 스커트"),"price":70,"style":"skirt","color":"#333958","theme":"starlit"},
{"id":"shoes-starlit","slot":"shoes","name":msg("별빛 도서관 운동화"),"price":60,"style":"sneakers","color":"#333958","theme":"starlit"},
{"id":"acc-starlit","slot":"accessory","name":msg("별빛 도서관 가방"),"price":80,"style":"bag","color":"#333958","theme":"starlit"},
{"id":"hair-forest","slot":"hair","name":msg("숲속 탐험 단발"),"price":90,"style":"bob","color":"#7d8a62","theme":"forest"},
{"id":"hat-forest","slot":"hat","name":msg("숲속 탐험 모자"),"price":70,"style":"beret","color":"#7d8a62","theme":"forest"},
{"id":"top-forest","slot":"top","name":msg("숲속 탐험 상의"),"price":90,"style":"knit","color":"#7d8a62","theme":"forest"},
{"id":"bottom-forest","slot":"bottom","name":msg("숲속 탐험 스커트"),"price":70,"style":"skirt","color":"#7d8a62","theme":"forest"},
{"id":"shoes-forest","slot":"shoes","name":msg("숲속 탐험 운동화"),"price":60,"style":"sneakers","color":"#7d8a62","theme":"forest"},
{"id":"acc-forest","slot":"accessory","name":msg("숲속 탐험 가방"),"price":80,"style":"bag","color":"#7d8a62","theme":"forest"},
{"id":"hair-cafe","slot":"hair","name":msg("겨울 카페 단발"),"price":90,"style":"bob","color":"#d1b89b","theme":"cafe"},
{"id":"hat-cafe","slot":"hat","name":msg("겨울 카페 모자"),"price":70,"style":"beret","color":"#d1b89b","theme":"cafe"},
{"id":"top-cafe","slot":"top","name":msg("겨울 카페 상의"),"price":90,"style":"knit","color":"#d1b89b","theme":"cafe"},
{"id":"bottom-cafe","slot":"bottom","name":msg("겨울 카페 스커트"),"price":70,"style":"skirt","color":"#d1b89b","theme":"cafe"},
{"id":"shoes-cafe","slot":"shoes","name":msg("겨울 카페 운동화"),"price":60,"style":"sneakers","color":"#d1b89b","theme":"cafe"},
{"id":"acc-cafe","slot":"accessory","name":msg("겨울 카페 가방"),"price":80,"style":"bag","color":"#d1b89b","theme":"cafe"}
];
// Studio-only additions have their own 3D plates, outside the historical SVG atlas.
export const longHair=[
 ['chocolate','초콜릿 롱 웨이브',100],
 ['ebony','흑단 생머리',100],
 ['milktea','밀크티 롱 웨이브',120],
 ['twins','벚꽃 트윈테일',120],
 ['moon','달빛 반묶음',140]
].map(([key,name,price])=>({id:'hair-'+key,slot:'hair',name:msg(name),price,style:'long'}));
// Studio-only cuts and enamel pins never enter the retired SVG renderer.
export const nocturne=[
 {id:'top-nocturne',slot:'top',name:msg('별자수 니트'),price:90,style:'knit',color:'#eed9f1',base:'top-blossom',pattern:5,theme:'nocturne'},
 {id:'bottom-nocturne',slot:'bottom',name:msg('밤하늘 롱스커트'),price:100,style:'skirt',color:'#8270bb',theme:'nocturne'},
 {id:'shoes-nocturne',slot:'shoes',name:msg('달빛 앵클부츠'),price:60,style:'boots',color:'#705992',base:'shoes-red',pattern:5,theme:'nocturne'},
 {id:'acc-camellia',slot:'accessory',name:msg('동백꽃 브로치'),price:40,style:'brooch',color:'#db4979'},
 {id:'acc-satin',slot:'accessory',name:msg('진주 리본 브로치'),price:40,style:'brooch',color:'#3d315f'}
];
// Shared cuts. No gender gate on purchases or styling.
export const runwayHair=[
 {id:'hair-mist',slot:'hair',name:msg('안개꽃 시스루 웨이브'),price:90,style:'long'},
 {id:'hair-princess',slot:'hair',name:msg('밤비단 히메컷'),price:110,style:'long'},
 {id:'hair-hush',slot:'hair',name:msg('헤이즐 허쉬컷'),price:80,style:'long'},
 {id:'hair-low',slot:'hair',name:msg('아몬드 로우 포니'),price:90,style:'long'},
 {id:'hair-ribbon',slot:'hair',name:msg('장미 리본 반묶음'),price:130,style:'long'},
 {id:'hair-plait',slot:'hair',name:msg('꿀빛 양갈래 땋은 머리'),price:120,style:'long'},
 {id:'hair-bob',slot:'hair',name:msg('잉크 보브컷'),price:70,style:'bob'},
 {id:'hair-aurora',slot:'hair',name:msg('오로라 장발'),price:160,style:'long'},
 ...mensHair,
];
export const studioItems=[...avatarItems,...longHair,...nocturne,...runwayHair];
export const studioSkins=[...skins,
 {id:'ivory',name:msg('아이보리'),color:'#ffe0bc'},
 {id:'porcelain',name:msg('도자기빛'),color:'#fff0df'},
 {id:'rosy',name:msg('로지 화이트'),color:'#ffe1d8'}
];
export function itemById(id){
 const standard=studioIndex.get(id);
 if(standard)return standard;
 const variant=editionById(id);
 if(variant)return {...avatarItems.find(i=>i.id===variant.base),...variant};
}
export const starterOutfit={hair:defaultHair(),hat:null,top:'top-stripe',bottom:'bottom-denim',shoes:'shoes-canvas',accessory:null};

export const avatarThemes=[
  {
    "id": "blossom",
    "name": msg("벚꽃 소풍"),
    "color": "#ce879c"
  },
  {
    "id": "coast",
    "name": msg("바다 산책"),
    "color": "#426384"
  },
  {
    "id": "starlit",
    "name": msg("별빛 도서관"),
    "color": "#333958"
  },
  {
    "id": "forest",
    "name": msg("숲속 탐험"),
    "color": "#7d8a62"
  },
  {
    "id": "cafe",
    "name": msg("겨울 카페"),
    "color": "#d1b89b"
  }
];

export const mensItems=tailor([...studioItems,...editionItems],[...avatarThemes,...editions]);
const studioIndex=new Map([...studioItems,...mensItems,...themePieces].map(item=>[item.id,item]));
export const maleStarter={...starterOutfit,hair:defaultHair('male'),top:'m-top-stripe',bottom:'m-bottom-denim',shoes:'m-shoes-canvas'};

// A design is a wearable ID, never a second purchase or reward receipt.
// Only pieces that actually have an additional cut get a companion.
export const themedItems=[];
for(const source of [...studioItems,...editionItems,...mensItems,...themePieces]){
 const cut=collectionCut(source);
 if(!cut)continue;
 const original=itemById(source.id);
 const prefix=language==='en'?'Theme · ':'테마 · ';
 const name=source.body==='male'?themeGarmentName(original,cut.part):
   (cut.part&&editionName(original,cut.part))||original.legacyName||original.name;
 const item={...original,id:source.id+'-theme',regular:source.id,name:prefix+name};
 if(!source.body&&(original.legacyName||name!==original.name))item.legacyName=prefix+(original.legacyName||original.name);
 if(source.source)item.source=source.source+'-theme';
 studioIndex.set(item.id,item);
 themedItems.push(item);
}
export const regularId=id=>studioIndex.get(id)?.regular??id;
export function designId(id,themed){
 const base=regularId(id);
 return themed&&studioIndex.has(base+'-theme')?base+'-theme':base;
}
// A wallet contains regular IDs. Drafts used for slot validation can
// instead contain their exact wearable IDs, without any wallet attached.
export const owns=(owned,id)=>owned.includes(id)||(studioIndex.has(id)&&owned.includes(regularId(id)));
