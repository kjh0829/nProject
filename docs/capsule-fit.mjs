import {shoeCut} from './mens-shoe-cuts.mjs';
import {trouserCut} from './mens-trouser-cuts.mjs';
import {coatCut} from './mens-coat-cuts.mjs';
import {womensCut} from './womens-cuts.mjs';
// Rack metadata must not pull in the optional Canvas renderer on startup.
// [cut, comparison family, Korean label, English label, also replaces theme]
const patterns={
 'm-ice-crystal-top':['coat','open-coat','비대칭 롱코트','Wrap coat'],
 'm-prism-light-top':['zip','jacket','사선 블루종','Prism blouson'],
 'm-deep-sea-top':['sail','tee','세일러 셔츠','Sailor shirt'],
 'm-ice-crystal-skirt':['slim','slim','슬림 팬츠','Slim trousers'],
 'm-deep-sea-skirt':['bermuda','shorts','플리츠 버뮤다','Pleated Bermudas'],
 'm-prism-light-skirt':['wide','wide','와이드 팬츠','Wide trousers'],
 'm-rose-silk-skirt':['silk','wide','새틴 슬랙스','Satin slacks'],
 'm-bottom-coast':['jogger','tapered','절개 조거','Panel joggers',true],
 'm-bottom-cafe':['pleats','wide','턱 팬츠','Pleated trousers',true],
 'm-melon-market-runway':['work','regular','카펜터 카고','Carpenter cargo pants',true],
 'm-lemon-fair-runway':['utility','shorts','버뮤다 카고','Bermuda cargo shorts',true],
 'm-ice-crystal-shoe':['snow','boots','실드 롱부츠','Shield boots',true],
 'm-deep-sea-shoe':['deck','kicks','투톤 데크화','Deck shoes',true],
 'm-prism-light-shoe':['glass','kicks','플랫폼 스니커즈','Platform sneakers',true],
 'm-rose-silk-shoe':['rose','kicks','벨벳 로퍼','Velvet loafers',true],
 'm-night-sky-shoe':['stars','boots','지퍼 부츠','Zip boots',true],
 'ice-crystal-top':['bolero','jacket'],'deep-sea-top':['wrap','tee'],'prism-light-top':['origami','jacket'],
 'ice-crystal-skirt':['crystal','midi-skirt'],'deep-sea-skirt':['mermaid','long-skirt'],
 'prism-light-skirt':['prism','shorts'],'glass-garden-skirt':['pleats','shorts'],'evergreen-skirt':['wide','pants'],
 'rose-silk-shoe':['rose','heels'],'prism-light-shoe':['glass','heels'],'night-sky-shoe':['stars','heels'],
 'ice-crystal-shoe':['snow','boots'],'deep-sea-shoe':['pearl','heels']
};
export function capsuleFit(item){
 const pattern=patterns[item?.regular||item?.id];
 if(!pattern||item.regular&&!pattern[4]){
  return shoeCut(item)||trouserCut(item)||coatCut(item)||womensCut(item);
 }
 const [cut,family,ko,en]=pattern;
 return {cut,family,ko,en};
}
