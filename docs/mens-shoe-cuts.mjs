// The rack, search and fit comparisons use these cuts without loading Canvas.
const lasts={
  'm-shoes-canvas':['court','kicks','코트화','Court sneakers'],
  'm-shoes-red':['lace','boots','레이스업 부츠','Lace-up boots'],
  'm-shoes-lilac':['penny','kicks','페니 로퍼','Penny loafers'],
  'm-shoes-star':['chelsea','boots','첼시 부츠','Chelsea boots'],
  'm-shoes-blossom':['petal','kicks','꽃잎 플랫','Petal flats'],
  'm-shoes-coast':['canvas','kicks','캔버스 스니커즈','Canvas sneakers'],
  'm-shoes-starlit':['oxford','kicks','옥스퍼드화','Oxfords'],
  'm-shoes-forest':['hiker','boots','등산화','Hiking boots'],
  'm-shoes-cafe':['moccasin','kicks','시어링 모카신','Shearling moccasins'],
  'm-shoes-nocturne':['spat','boots','스패츠 부츠','Spat boots'],
  'm-citrus-lane-shoe':['velcro','kicks','투 스트랩 스니커즈','Double-strap sneakers'],
  'm-glass-garden-shoe':['wellies','boots','정원 장화','Garden boots'],
  'm-starlight-station-shoe':['point','kicks','포인티드 로퍼','Pointed loafers'],
  'm-prism-workshop-shoe':['wedge','kicks','쐐기굽 스니커즈','Wedge sneakers'],
  'm-shell-bay-shoe':['swell','kicks','웨이브솔 스니커즈','Wave-sole sneakers'],
  'm-apple-pier-shoe':['workboot','boots','작업화','Work boots'],
  'm-snow-lake-shoe':['fur','boots','퍼 부츠','Fur boots'],
  'm-ribbon-post-shoe':['bow','kicks','매듭 로퍼','Bow loafers'],
  'm-brass-tower-shoe':['riding','boots','황동 버클 승마화','Brass riding boots'],
  'm-moon-bridge-shoe':['monk','kicks','몽크 스트랩 슈즈','Monk straps'],
  'm-melon-market-shoe':['slipon','kicks','브이컷 슬립온','V-cut slip-ons'],
  'm-ivy-maze-shoe':['trellis','boots','교차 끈 하프부츠','Cross-laced boots'],
  'm-coral-reef-shoe':['reef','kicks','아쿠아슈즈','Water shoes'],
  'm-cocoa-hill-shoe':['tassel','kicks','태슬 로퍼','Tassel loafers'],
  'm-aurora-shoe':['diagonal','boots','사선 지퍼 부츠','Asymmetric zip boots'],
  'm-kite-field-shoe':['wing','kicks','날개 러너','Wing runners'],
  'm-rose-gate-shoe':['brogue','kicks','윙팁 구두','Wingtip brogues'],
  'm-meteor-shoe':['comet','boots','레이싱 부츠','Racing boots'],
  'm-lemon-fair-shoe':['cap','kicks','고무코 스니커즈','Rubber-toe sneakers'],
  'm-evergreen-shoe':['fold','boots','폴드오버 부츠','Fold-over boots']
};
export function shoeCut(item){
  const shape=lasts[item?.regular||item?.id];
  if(!shape)return;
  const [cut,family,ko,en]=shape;
  return {cut,family,ko,en};
}
