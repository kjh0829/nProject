// Keep fitting and comparisons independent of the optional Canvas renderer.
// [cut, comparison family, optional Korean and English display labels].
// Keys in each table are original receipt IDs, including in the theme table.
const regular={
 'shell-bay-shoe':['swell','kicks','물결 슬립온','Wave slip-ons'],
 'moon-bridge-shoe':['cross-flat','kicks','교차끈 플랫','Cross-strap flats'],
 'meteor-shoe':['split-runner','kicks','날개 러너','Wing runners'],
 'apple-pier-shoe':['rubber-cap','kicks','고무코 작업화','Rubber-toe shoes'],
 'cocoa-hill-shoe':['moccasin','kicks','모카신','Moccasins'],
 'brass-tower-shoe':['buckle-oxford','kicks','버클 옥스퍼드','Buckle Oxfords'],
 'shoes-nocturne':['crescent-boot','boots'],
 'starlight-station-shoe':['v-boot','boots','V컷 롱부츠','V-cut boots'],
 'melon-market-shoe':['woven-wedge','heels','웨지힐','Wedges'],
 'lemon-fair-shoe':['t-strap','heels','T스트랩 힐','T-strap heels'],
 'ribbon-post-skirt':['envelope','short-skirt','랩스커트','Wrap skirt'],
 'brass-tower-skirt':['gear','midi-skirt','톱니 미디','Clockwork midi'],
 'kite-field-skirt':['streamer','shorts','연꼬리 쇼츠','Kite shorts'],
 'rose-gate-skirt':['petal-puff','short-skirt','꽃잎 벌룬','Petal puff skirt'],
 'meteor-skirt':['comet-wrap','shorts','사선 랩쇼츠','Wrap shorts'],
 'snow-lake-runway':['quilt','midi-skirt','누빔 벌룬','Quilted puff skirt'],
 'aurora-runway':['rays','shorts','큐롯','Culottes'],
 'shell-bay-skirt':['sailor','shorts','세일러 버뮤다','Sailor Bermudas'],
 'coral-reef-skirt':['scallop-hem','shorts','보드쇼츠','Board shorts'],
 'snow-lake-skirt':['fleece','short-skirt','퍼 미니','Fur-trim mini'],
 'ivy-maze-runway':['pocket','midi-skirt','포켓스커트','Pocket skirt'],
 'prism-workshop-skirt':['facets','shorts','다이아 큐롯','Diamond culottes'],
 'night-sky-skirt':['starmap','long-skirt','별자리 트레인','Star train'],
 'rose-silk-skirt':['silk-fishtail','long-skirt','머메이드','Mermaid skirt'],
 'moon-bridge-top':['moon-collar','tee','겹깃 블라우스','Double collar blouse'],
 'top-nocturne':['puff-knit','tee'],
 'rose-silk-top':['silk-wrap','tee','랩 블라우스','Wrap blouse'],
 'prism-workshop-top':['dolman','tee','돌먼 니트','Dolman knit'],
 'evergreen-top':['vest','tee','니트 조끼','Knit vest'],
 'brass-tower-top':['leather','jacket','가죽 재킷','Leather jacket'],
 'aurora-spotlight':['parka','open-coat','무대 파카','Show parka'],
 'lemon-fair-top':['peplum','jacket','페플럼 재킷','Peplum jacket'],
 'rose-gate-spotlight':['petal-tails','jacket','무대 연미복','Show tailcoat'],
 'aurora-top':['puffer','jacket','숏패딩','Puffer jacket'],
 'evergreen-spotlight':['leaf-hood','jacket','무대 판초','Show poncho'],
 'ribbon-post-couture':['seal','jacket'],
 'kite-field-couture':['breeze','jacket'],
 'starlight-station-gold':['double','jacket','금빛 더블 제복','Golden dress uniform'],
 'kite-field-gold':['flight','jacket','금빛 악대복','Golden band jacket'],
 'shell-bay-couture':['shell','jacket'],
 'evergreen-couture':['fir','jacket'],
 'lemon-fair-spotlight':['maestro','jacket'],
 'kite-field-spotlight':['kite','tee'],
 'meteor-spotlight':['comet','jacket'],
 'lemon-fair-couture':['sorbet','tee'],
 'rose-gate-couture':['gardenia','jacket'],
 'apple-pier-runway':['pomme','midi-skirt','앞치마 벌룬','Apron puff skirt'],
 'lemon-fair-runway':['bermuda-pleats','shorts','주름 버뮤다','Pleated Bermudas'],
 'meteor-runway':['orbit','midi-skirt','사선 랩','Wrap midi'],
 'kite-field-runway':['windmill','midi-skirt','바람개비 미디','Pinwheel midi'],
 'rose-gate-runway':['rosette','midi-skirt','로제트 미디','Rosette midi'],
 'evergreen-runway':['hike','midi-skirt','등산 미디','Hiking midi'],
 'cocoa-hill-runway':['cacao','long-skirt','주름 롱','Pleated maxi'],
 'shell-bay-runway':['tide','midi-skirt','물결 미디','Tidal midi'],
 'coral-reef-runway':['coral','midi-skirt','프릴 미디','Ruffled midi'],
 'aurora-skirt':['polar','long-skirt','플레어 롱','Flared maxi'],
 'aurora-shoe':['zip-ankle','boots']
};
const theme={
 'lemon-fair-top':['fan-sleeve','tee','부채소매 축제복','Fan-sleeve blouse'],
 'brass-tower-runway':['pendulum','long-skirt','나선 롱스커트','Spiral skirt'],
 'bottom-nocturne':['opera','long-skirt','밤하늘 오페라 스커트','Night opera skirt'],
 'shell-bay-couture':['pearl-fan','jacket'],
 'lemon-fair-couture':['cascade','tee'],
 'apple-pier-runway':['gathered','midi-skirt','셔링 미디','Gathered midi'],
 'moon-bridge-runway':['crescent','long-skirt','초승달 롱','Crescent maxi'],
 'lemon-fair-runway':['citrus','midi-skirt','조각 미디','Citrus midi'],
 'aurora-runway':['north','long-skirt','빛결 트레인','Polar train'],
 'glass-garden-shoe':['dew','boots'],
 'deep-sea-shoe':['scallop','heels'],
 'night-sky-shoe':['constellation','boots'],
 'aurora-shoe':['glacier','boots'],
 'rose-silk-shoe':['satin','heels'],
 'evergreen-shoe':['hiking','boots']
};
export function womensCut(item){
 if(!item||item.body==='male')return;
 const spec=item.regular?theme[item.regular]:regular[item.id];
 if(!Array.isArray(spec))return;
 const [cut,family]=spec;
 return {cut,family};
}

// Describe the actual cut on both racks. The same receipt may have two
// silhouettes, so a theme never inherits its regular edition's cut name.
const boutique={
 'glass-garden-skirt':['주름 큐롯','Pleated culottes'],
 'evergreen-skirt':['와이드 데님','Wide jeans'],
 'deep-sea-skirt':['인어 스커트','Mermaid skirt'],
 'ice-crystal-skirt':['크리스털 미디','Crystal midi'],
 'prism-light-skirt':['조각 큐롯','Panel culottes']
};
const photographed={
 tennis:['테니스 스커트','Tennis skirt'],apron:['앞치마 미니','Apron mini'],
 parcel:['봉투 미니','Parcel mini'],petal:['꽃잎 미디','Petal midi'],
 prism:['조각 미디','Panel midi'],ripple:['물결 미디','Ripple midi'],
 panel:['배색 미디','Two-tone midi'],flame:['불꽃 미디','Flame midi'],
 gown:['가운 스커트','Gown skirt'],frost:['서리 롱스커트','Frost maxi'],
 clock:['기어 롱스커트','Gear maxi'],moon:['초승달 롱','Crescent maxi'],
 cascade:['캐스케이드','Cascade skirt'],ball:['볼가운','Ball gown'],
 pine:['플레어 롱','Flared maxi'],veil:['베일 롱스커트','Veiled maxi']
};
export function womensName(item,motif,part,english){
 const themeView=!!part;
 const spec=(themeView?theme:regular)[item.id];
 let label=spec?.slice(2)??(!themeView&&boutique[item.id]);
 if(!label?.length&&item.slot==='bottom'&&item.edition){
  const block=part?.replace('look-skirt-','');
  label=photographed[block]||(item.base==='bottom-lilac'?['쇼츠','Shorts']:['미니스커트','Mini skirt']);
 }
 if(!label?.length)return;
 const runway=item.reward==='runway'?(english?'Runway ':'런웨이 '):'';
 return (motif?motif+' ':'')+runway+label[Number(english)];
}
