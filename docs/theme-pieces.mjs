// A collection adds two outfits cut on different forms and one shared jewel.
// IDs, palettes and cuts are independent of campaign order and UI language.
import {language} from './locale.mjs';
import {editionById} from './editions.mjs';
const designs=[
 ['citrus-lane',0,'ea7131','245958','귤빛 케이프','Citrus cape','과수원 워크 재킷','Orchard jacket','귤꽃','Orange blossom'],
 ['glass-garden',1,'308b76','226079','이슬 숄','Dewdrop shawl','온실 정원사 코트','Gardener coat','유리 잎','Glass leaf'],
 ['starlight-station',2,'584589','353976','은하 망토','Galaxy cloak','별빛 차장 제복','Conductor uniform','북극성','Polaris'],
 ['prism-workshop',3,'c14c87','674791','분광 숄','Spectrum shawl','세공사 재킷','Gemsmith jacket','프리즘','Prism'],
 ['shell-bay',4,'3298b1','346793','진주 물결 케이프','Pearl tide cape','요트 클럽 아노락','Yacht club anorak','조가비','Seashell'],
 ['apple-pier',0,'bf4044','4d703d','사과꽃 케이프','Apple blossom cape','부두 재킷','Pier jacket','홍옥','Ruby apple'],
 ['snow-lake',1,'5888c1','414f77','서리 숄','Frost shawl','빙호 코트','Frost lake coat','눈 결정','Snow crystal'],
 ['ribbon-post',3,'d25373','805070','편지 봉투 숄','Envelope shawl','우편 배달 재킷','Courier jacket','매듭','Ribbon knot'],
 ['brass-tower',2,'ab692e','573731','황동 망토','Brass cloak','시계공 제복','Clockmaker uniform','톱니별','Clock star'],
 ['moon-bridge',4,'685baf','404e9b','초승달 케이프','Crescent cape','야경 후디','Nightscape hoodie','보름달','Full moon'],
 ['melon-market',0,'79ac58','287d69','멜론 크림 케이프','Melon cream cape','시장지기 재킷','Market jacket','풋멜론','Young melon'],
 ['ivy-maze',1,'317254','204a45','담쟁이 숄','Ivy shawl','미로 안내인 코트','Maze guide coat','덩굴','Vine'],
 ['coral-reef',4,'dd6a60','26658b','산호 케이프','Coral cape','잠수부 후디','Diver hoodie','산호초','Reef'],
 ['cocoa-hill',0,'935444','543234','초콜릿 케이프','Chocolate cape','로스터 재킷','Roaster jacket','카카오','Cacao'],
 ['aurora',2,'5487a9','24556c','극광 망토','Polar cloak','오로라 제복','Aurora uniform','극지성','Polar star'],
 ['kite-field',3,'5786cf','b34738','바람결 숄','Breeze shawl','곡예사 재킷','Acrobat jacket','종이연','Paper kite'],
 ['rose-gate',1,'b02f61','612843','장미 레이스 숄','Rose lace shawl','문지기 코트','Gatekeeper coat','겹장미','Rose bloom'],
 ['meteor',2,'633c99','373760','별똥별 망토','Shooting star cloak','관측단 제복','Stargazer uniform','혜성','Comet'],
 ['lemon-fair',3,'d69526','34998a','레몬 셔벗 숄','Sorbet shawl','축제 악대 재킷','Festival band jacket','레몬꽃','Lemon blossom'],
 ['evergreen',4,'447350','2d534f','상록 케이프','Evergreen cape','숲지기 후디','Ranger hoodie','솔잎','Pine needle'],
];
export const themePieces=designs.flatMap(([region,cut,cloth,contrast,...names])=>{
 const label=i=>names[i*2+Number(language==='en')];
 const {color,pattern,effect}=editionById(region+'-top');
 const top={id:region+'-couture',slot:'top',price:0,box:region,edition:region,pattern,effect,
   color:'#'+cloth,base:'top-'+['blossom','coast','starlit','cafe','forest'][cut],name:label(0),trim:'cape-'+cut};
 return [top,{...top,id:'m-'+top.id,source:top.id,body:'male',name:label(1),color:'#'+contrast,
    base:undefined,plate:'mens-jacket'+[0,2,4,1,3][cut],trim:'mantle-'+cut},
   {id:region+'-jewel',box:region,price:0,slot:'accessory',style:'pin',color,
    name:label(2)+(language==='en'?' brooch':' 브로치')}];
});
