// Studio blocks are assigned by permanent set ID. Each row is the women's
// and men's front, lower cut, footwear, then their respective fabric colours.
// A fourth optional cut is a back panel. It always hangs behind the hands.
const styles={
 'citrus-lane':  ['1-orchard tennis lace','1-sport sprint wing','f59c44 3c6370 fff4dd','e98739 31545c f6ecdd'],
 'glass-garden': ['1-garden petal petal','1-utility ranger hike','318771 7fc7a0 f2dfbc','327869 535e45 975933'],
 'starlight-station':['1-star gown star','1-officer concert buckle','574c94 403974 524377','3e416a 292e4c 423344'],
 'prism-workshop':['1-art prism wing','1-pilot skate wing','bd68a9 7553ae d45383','673f86 483768 d26494'],
 'shell-bay':    ['1-sail cravat strap','1-navy breeze strap','288a9f 195676 f5e3b6','21658d dbded1 314566'],
 'apple-pier':   ['1-apron apron lace','1-deck supply hike','ab3845 bd3847 93433b','476644 393654 954836'],
 'snow-lake':    ['1-snow frost winter','1-frost frost winter','79a3d2 4d76a8 5c749e','6d8fbe 304c76 b5c8cd'],
 'ribbon-post':  ['1-ribbon parcel petal ribbon','1-courier messenger buckle','c74768 84435d b64961','985364 343751 704334'],
 'brass-tower':  ['1-watch clock buckle','1-watch watch guard split','a46033 604044 784535','724728 414156 503835'],
 'moon-bridge':  ['1-wave moon dance veil','1-tails hakama dance split','605295 3e4284 433567','42416c 3a385e 514772'],
 'melon-market': ['1-chef apron strap','1-apron porter lace','5b9e58 3b7860 e6b261','468578 37565b c09155'],
 'ivy-maze':     ['1-ivy panel hike','1-ranger safari guard leaf','21735d 365542 815233','285347 504636 644636'],
 'coral-reef':   ['2-tide flare wing','2-dive dive wing','e76267 16758e e05e4e','257591 24466b fc8553'],
 'cocoa-hill':   ['2-corset ripple buckle','2-chef messenger strap','875347 643e42 743f38','955943 48343a 854d37'],
 aurora:         ['2-polar cascade winter crystal','2-polar supply winter wing','5e89bf 7165b0 a5cde2','337498 303f69 46769b'],
 'kite-field':   ['2-wind flame wing breeze','2-wind ranger wing breeze','4675b9 d85a47 cb493b','437eb0 384675 c84d3a'],
 'rose-gate':    ['2-rose ball petal petal','2-duke rider guard royal','ab3558 89254d b63353','78304f 422a43 442539'],
 meteor:         ['2-comet prism star comet','2-comet race star comet','563f89 7055ad 544384','413f77 303453 564a90'],
 'lemon-fair':   ['2-sun tennis lace','2-sun breeze strap','e5a42c 318e8d ebc156','df973a 346d70 d58426'],
 evergreen:      ['2-leaf pine hike leaf','2-guard field guard sabre','436946 2e5847 654132','295e4e 524537 644232'],
 'rose-silk':    ['2-bow veil dance','2-rose original buckle','c6486b a43260 e97993','933956 693750 55313d'],
 'deep-sea':     ['2-blade cascade strap wing','2-blade dive wing flight','216c89 204266 257691','254f71 243453 35869a'],
 'ice-crystal':  ['2-frost frost winter crystal','2-snow frost winter crystal','73a4cf 9ec9eb 95bfd7','5783ac 4c6093 81afd1'],
 'prism-light':  ['3-gear flame wing','3-art disco wing','764b97 bd68ae 79489b','685797 373461 8852b7'],
 'night-sky':    ['3-royal gown star royal','3-royal parade star royal','3a376c 28264f 373664','30355d 28273c 3a395a'],
 blossom:        ['3-bloom bow petal','3-garden concert petal','df7394 9b4f70 e48aa0','b44965 654557 9c4c61'],
 coast:          ['3-sport cravat strap','3-school sprint lace','29658e 283e66 447ca4','236089 3d5470 f1e5cc'],
 starlit:        ['3-school lace star','3-gala watch star','4f5187 3c355e 48466c','363758 333049 473655'],
 forest:         ['3-ranger utility guard','3-harness ranger hike','758349 3e6145 875739','637744 464839 774838'],
 cafe:           ['3-scarf purse winter','3-muffler messenger winter','ad7259 664752 8c5143','956453 493943 66453b'],
 nocturne:       ['2-lace flare dance','3-star dress star','765a98 57488c 43345e','413463 3b395b 403853']
};

// The gold, encore and box releases have different construction from the
// regular pieces. The station uniform has its own fitted front AND train.
const finale={
 'citrus-lane':['3-puff flight','3-orchard split','breeze'],
 'glass-garden':['2-leaf petal','3-garden leaf','leaf'],
 'starlight-station':['3-royal wing','3-gala royal',null],
 'prism-workshop':['2-blade crystal','3-armour crystal','crystal'],
 'shell-bay':['2-tide veil','1-officer flight','wing','petal','supply'],
 'apple-pier':['3-bloom petal','3-orchard sabre','petal','tennis','porter'],
 'snow-lake':['2-frost crystal','2-scarf wing','veil','ball','rider'],
 'ribbon-post':['3-courier ribbon','1-tails ribbon','ribbon','parcel','watch'],
 'brass-tower':['3-gear split','3-gear split','split','gown','skate'],
 'moon-bridge':['2-lace veil','3-star veil','veil','cravat','messenger'],
 'melon-market':['3-sugar breeze','2-chef breeze','breeze','panel','ranger'],
 'ivy-maze':['1-garden leaf','3-harness leaf','leaf','pine','deck'],
 'coral-reef':['1-wave wing','1-navy wing','wing','ripple','disco'],
 'cocoa-hill':['1-chef split','1-watch sabre','split','apron','field'],
 aurora:['1-snow veil','2-blade crystal','crystal','veil','deck','3-gala','1-frost'],
 'kite-field':['1-art breeze','2-comet flight','flight','prism','race','3-sport','1-pilot'],
 'rose-gate':['2-bow royal','2-rose royal','petal','petal','frost','1-ribbon','3-gala'],
 meteor:['3-gala comet','3-armour comet','comet','utility','watch','1-star','3-gear'],
 'lemon-fair':['3-bolero ribbon','3-rider ribbon','ribbon','flame','supply','3-puff','2-wind'],
 evergreen:['3-ranger leaf','2-duke leaf','sabre','clock','messenger','1-ivy','1-utility']
};

export function collectionCut(item){
 const id=item.edition||item.theme, design=styles[id];
 if(!design)return null;
 const male=item.body==='male',i=male?1:0;
 let [front,lower,shoes,back]=design[i].split(' ');
 const [jacket,bottom,foot]=design[2+i].split(' ').map(c=>'#'+c);
 const alt=finale[id];
 if(item.slot==='bottom'){
  if(item.reward==='runway')lower=alt[3+i];
  if(lower==='original')return null;
  const block=male?'trouser':['purse','utility','cravat','bow','lace','flare'].includes(lower)?'hip':'skirt';
  return {part:'look-'+block+'-'+lower,color:item.reward==='runway'?jacket:bottom};
 }
 if(item.slot==='shoes'){
  return {part:'look-'+(male?'boot-':'shoe-')+shoes,color:foot};
 }
 if(item.slot!=='top')return null;
 const lining=male?item.plate.replace('mens-jacket','look-jacket-'):null;
 if(item.box){
  if(!alt[2])return null;
  return {lining,back:'look-train-'+alt[2],color:item.color};
 }
 if(item.reward==='gold')[front,back]=alt[i].split(' ');
 if(item.reward==='spotlight'){front=alt[5+i];back=male?'flight':'ribbon';}
 return {lining,part:'look-'+(male?'man':'woman')+front,back:back&&'look-train-'+back,
   color:item.reward==='spotlight'?bottom:jacket};
}
