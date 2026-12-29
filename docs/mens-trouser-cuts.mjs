// Item IDs are the existing receipts. A second design can have a completely
// different fit from its source without creating a second shop entry.
// [drawing, comparison family, Korean and English garment suffixes]
const regular={
  'm-citrus-lane-skirt':['runner','shorts','러닝 쇼츠','Running shorts'],
  'm-brass-tower-skirt':['riding','tapered','승마 바지','Riding breeches'],
  'm-night-sky-skirt':['astral','flare','별자리 트임 부츠컷','Constellation split flares'],
  'm-apple-pier-skirt':['balloon','wide','벌룬 카고','Balloon cargo pants'],
  'm-snow-lake-skirt':['down','regular','패딩 팬츠','Puffer pants'],
  'm-coral-reef-skirt':['surf','slim','7부 서프 팬츠','Surf capris'],

  'm-moon-bridge-skirt':['moon','wide','딥 턱 정장 팬츠','Deep pleat trousers'],
  'm-coral-reef-runway':['vent','tapered','옆트임 크롭 팬츠','Side-slit crops'],
  'm-meteor-runway':['meteor','wide','사선 랩 팬츠','Wrap trousers'],
  'm-prism-workshop-skirt':['facet','tapered','각진 패널 진','Faceted jeans'],
  'm-cocoa-hill-skirt':['cuff','tapered','와이드 롤업 진','Wide-cuff jeans'],
  'm-lemon-fair-skirt':['ankle','slim','발목 진','Ankle jeans'],
  'm-ivy-maze-runway':['curve','tapered','곡선 절개 진','Curved seam jeans'],

  'm-kite-field-skirt':['parachute','wide','낙하산 팬츠','Parachute pants'],
  'm-cocoa-hill-runway':['creases','regular','앞주름 작업복 바지','Pleat-front work pants'],
  'm-glass-garden-skirt':['garden','shorts','원예 카고 쇼츠','Garden shorts'],
  'm-ivy-maze-skirt':['ranger','tapered','스트랩 카고','Strap cargo pants'],
  'm-shell-bay-runway':['sailor','wide','세일러 팬츠','Sailor trousers'],
  'm-ribbon-post-skirt':['tie','tapered','매듭 조거 진','Tie-cuff jogger jeans'],
  'm-apple-pier-runway':['tool','regular','툴 포켓 진','Tool-pocket jeans'],
  'm-kite-field-runway':['breeze','flare','트임 플레어 진','Godet jeans'],
  'm-aurora-skirt':['polar','regular','방풍 지퍼 팬츠','Zip wind pants'],
  'm-evergreen-skirt':['hiker','tapered','무릎 덧댐 카고','Hiking cargo pants'],
  'm-ribbon-post-runway':['parcel','wide','메신저 카고','Messenger cargos'],
  'm-bottom-blossom':['picnic','wide','주름 큐롯','Pleated culottes'],
  'm-bottom-starlit':['campus','slim','옆줄 슬랙스','Braid-trim slacks'],
  'm-bottom-nocturne':['waltz','flare','댄스 슬랙스','Dance trousers'],
  'm-rose-gate-skirt':['petal','regular','꽃잎 랩 슬랙스','Petal wrap slacks'],
  'm-brass-tower-runway':['rails','tapered','버클 조거','Buckle joggers'],
  'm-moon-bridge-runway':['crescent','regular','초승달 트랙 팬츠','Crescent track pants'],
  'm-snow-lake-runway':['ski','flare','스키 팬츠','Ski trousers'],
  'm-meteor-skirt':['speed','slim','스프린트 레깅스','Sprint leggings'],
  'm-aurora-runway':['drift','wide','배럴 진','Barrel jeans'],
  'm-evergreen-runway':['climb','shorts','클라이밍 데님 쇼츠','Climbing shorts']
};
// Retain one original in each of the 15 groups of matching theme plates.
const theme={
  'm-ice-crystal-skirt':['guard','regular','각진 보호대 팬츠','Guard trousers'],
  'm-deep-sea-skirt':['dive','slim','잠수복 팬츠','Diving suit pants'],
  'm-prism-light-skirt':['spectrum','flare','사선 플레어','Bias flares'],
  'm-bottom-starlit':['scholar','wide','플리츠 정장 바지','Scholar pleats'],
  'm-ribbon-post-runway':['knots','tapered','매듭 바지','Knotted trousers'],
  'm-meteor-runway':['trail','flare','꼬리별 플레어','Comet flares'],
  'm-cocoa-hill-skirt':['baker','regular','앞치마 팬츠','Baker trousers'],
  'm-moon-bridge-runway':['lantern','wide','등불 바지','Lantern trousers'],
  'm-evergreen-runway':['scout','tapered','스카우트 팬츠','Scout pants'],
  'm-glass-garden-skirt':['sprout','wide','배기팬츠','Harem pants'],
  'm-kite-field-skirt':['glider','shorts','글라이더 쇼츠','Glider shorts'],
  'm-aurora-skirt':['rays','flare','폴라 플레어','Polar flares'],
  'm-shell-bay-runway':['reef','shorts','다이빙 쇼츠','Diving shorts'],
  'm-rose-gate-runway':['bloom','wide','봉오리 팬츠','Rosebud pants'],
  'm-starlight-station-skirt':['uniform','tapered','역무원 제복 팬츠','Conductor trousers'],
  'm-brass-tower-runway':['forge','wide','대장장이 작업복 바지','Forge trousers'],
  'm-lemon-fair-skirt':['slice','regular','웨지 크롭 팬츠','Wedge crops'],
  'm-apple-pier-runway':['harvest','regular','수확 앞치마 팬츠','Harvest apron pants'],
  'm-snow-lake-runway':['rink','slim','스케이트 팬츠','Ice skating pants'],
  'm-kite-field-runway':['pilot','tapered','비행복 바지','Flight trousers'],
  'm-cocoa-hill-runway':['chaps','flare','웨스턴 팬츠','Western trousers'],
  'm-aurora-runway':['ripple','wide','물결 플리츠','Ripple pleats']
};

export function trouserCut(item){
  const id=item?.id;
  const source=item?.regular||(id?.endsWith('-theme')&&id.slice(0,-6));
  const entry=source?theme[source]:regular[id];
  if(!Array.isArray(entry))return;
  const [cut,family,ko,en]=entry;
  return {cut,family,ko,en};
}
