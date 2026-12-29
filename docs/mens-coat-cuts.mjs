// Match a receipt, not the underlying jacket plate. Some theatre costumes
// have a second front and lining when the same owner's theme is selected.
const regular={
 'm-top-starlit':['scholar','blazer','더블 블레이저','Double blazer'],
 'm-top-coast':['sailor','jacket','세일러 블루종','Sailor bomber'],
 'm-apple-pier-top':['league','jacket','레터맨 재킷','Letterman jacket'],
 'm-kite-field-top':['pilot','jacket','플라이트 재킷','Flight jacket'],
 'm-moon-bridge-top':['lunar','jacket','초승달 재킷','Crescent jacket'],
 'm-rose-gate-spotlight':['flamenco','blazer','플라멩코 재킷','Flamenco jacket'],
 'm-kite-field-spotlight':['glide','hoodie','글라이더 후디','Glider hoodie'],
 'm-lemon-fair-spotlight':['parade','hoodie','퍼레이드 후디','Parade hoodie'],
 'm-rose-gate-top':['dinner','blazer','숄칼라 턱시도','Shawl tuxedo'],
 'm-ribbon-post-top':['courier','blazer','메신저 블레이저','Messenger blazer'],
 'm-cocoa-hill-top':['barista','blazer','앞치마 블레이저','Apron blazer'],
 'm-evergreen-spotlight':['timber','jacket','버팔로 체크 재킷','Buffalo check jacket'],
 'm-shell-bay-couture':['yacht','hoodie'],
 'm-coral-reef-couture':['diver','hoodie'],
 'm-evergreen-couture':['ranger','hoodie'],
 'm-lemon-fair-couture':['band','uniform'],
 'm-rose-gate-couture':['gate','open-coat']
};
const costumes={
 'm-shell-bay-couture':['regatta','hoodie'],
 'm-coral-reef-couture':['reef','hoodie'],
 'm-lemon-fair-couture':['major','uniform']
};
export function coatCut(item){
 const spec=item?.regular?costumes[item.regular]:regular[item?.id];
 if(!Array.isArray(spec))return;
 const [cut,family,ko,en]=spec;
 return {cut,family,ko,en};
}
