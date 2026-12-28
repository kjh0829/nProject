const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']}:{})});
 try {
  await checkQuickSwaps(browser);
  for(const width of [360,390]){
   const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8000/#challenge?journey=1');await page.waitForSelector('.puzzle-tile');
   assert.equal(await page.locator('.puzzle-guide').isVisible(),true);
   const {pair,expected}=await page.evaluate(async()=>{
    const {legalMoves,applyMove}=await import('./puzzle-core.mjs');const state=JSON.parse(localStorage.getItem('teum-journey-v1')).slots[1].state;
    const pair=legalMoves(state.board).find(([a,b])=>b-a===6);return {pair,expected:applyMove(state,...pair).state};
   });
   assert(pair);
   await page.locator('#puzzle-board').scrollIntoViewIfNeeded();
   const a=await page.locator(`[data-puzzle-index="${pair[0]}"]`).boundingBox(),b=await page.locator(`[data-puzzle-index="${pair[1]}"]`).boundingBox();
   const cdp=await context.newCDPSession(page);
   const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
   const position=()=>page.evaluate(()=>{
    const {x,y,width,height}=document.getElementById('puzzle-board').getBoundingClientRect();
    return [x,y,width,height,scrollX,scrollY,document.getElementById('challenge').scrollTop];
   });
   const origin=await position();
   await checkZoom(page,cdp,a,b);
   assert.deepEqual(await position(),origin);
   assert.equal(await page.locator('#puzzle-moves').innerText(),'12');
   await touch('touchStart',a.x+a.width/2,a.y+a.height/2);
   await touch('touchMove',a.x+a.width/2,b.y+b.height/2);
   await page.waitForSelector('.is-dragging');
   assert.match(await page.locator('.is-dragging').evaluate(el=>el.style.transform),/translate/);
   assert.equal(await page.locator('.drag-target').count(),1);
   assert.deepEqual(await position(),origin);
   assert.equal(await page.locator('#puzzle-moves').innerText(),'12');
   await touch('touchEnd',0,0);
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-journey-v1')).slots[1].state.moves===11&&!document.getElementById('puzzle-hint').disabled);
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('teum-journey-v1')).slots[1].state),expected);
   assert.equal(await page.locator('.is-dragging,.drag-target').count(),0);
   assert.deepEqual(await position(),origin);
   await checkSurface(page,touch,position,width);
   await page.setViewportSize({width,height:844});
   await page.reload();await page.waitForSelector('.puzzle-tile');
   assert(!(await page.locator('.puzzle-guide').innerText()).includes('표시된 두 조각'));
   await page.goto('http://127.0.0.1:8000/#avatar?view=shop');await page.waitForSelector('.avatar-item');await page.click('#filter-toggle');
   await page.locator('#avatar-search').fill('민트');assert.equal(await page.locator('.avatar-item').count(),1);
   await page.locator('#avatar-search').fill('');await page.click('[data-availability=affordable]');
   const ids=await page.locator('.avatar-item').evaluateAll(els=>els.map(el=>el.dataset.avatarItem));
   const expectedIds=await page.evaluate(async()=>{const{catalog}=await import('./wardrobe-core.mjs');const v=JSON.parse(localStorage.getItem('teum-avatar-v1'));const balance=v.welcome+v.earned-v.spent;return catalog.filter(i=>i.slot==='top'&&!i.box&&(i.body||'female')===(v.body||'female')&&!i.reward&&!v.owned.includes(i.id)&&i.price<=balance).map(i=>i.id);});
   assert.deepEqual(ids,expectedIds);
   await page.click('[data-availability=all]');await page.locator('#avatar-sort').selectOption('price-up');await page.click('#rack-apply');
   const prices=await page.locator('.garment:not(.locked):not(.claimable) .avatar-item small').allTextContents();const numbers=prices.map(t=>parseInt(t));assert.deepEqual(numbers,[...numbers].sort((a,b)=>a-b));
   await page.click('[data-sheet=outfit-export]');await page.locator('#outfit-card-name').fill('나의 별빛');await page.locator('#outfit-export-button').click();
   await page.waitForSelector('#outfit-export-preview img');
   const size=await page.locator('#outfit-export-preview img').evaluate(async image=>{await image.decode();return [image.naturalWidth,image.naturalHeight]});assert.deepEqual(size,[900,1200]);
   const download=page.waitForEvent('download');await page.locator('#outfit-export-preview a[download]').click();assert.equal((await download).suggestedFilename(),'runway-pop-outfit.png');
  await page.click('#fitting-sheet [data-dismiss]');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.deepEqual(errors,[]);await context.close();console.log(width+'px real touch drag, one move, first guide persistence, search/affordability/sort and 900×1200 PNG download PASS');
  }
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await page.addInitScript(()=>{
   const records={};for(let id=1;id<=15;id++)records[id]={stars:3,score:300,moves:2};
   localStorage.setItem('teum-journey-v1',JSON.stringify({version:1,records,slots:{}}));
   localStorage.setItem('teum-puzzle-guide-v1',JSON.stringify({move:true,specials:[],off:false}));
  });
  await page.goto('http://127.0.0.1:8000/#challenge?journey=16');await page.waitForSelector('.puzzle-tile');
  assert.match(await page.locator('#puzzle-mission').innerText(),/번개 만들기/);
  for(let n=0;n<16&&await page.locator('#puzzle-result').isHidden();n++){
   const pair=await page.evaluate(async()=>{const {bestHint}=await import('./puzzle-core.mjs');return bestHint(JSON.parse(localStorage.getItem('teum-journey-v1')).slots[16].state).pair;});
   for(const at of pair)await page.locator(`[data-puzzle-index="${at}"]`).click();
   await page.waitForFunction(()=>!document.getElementById('puzzle-hint').disabled||!document.getElementById('puzzle-result').hidden);
  }
  assert.match(await page.locator('#puzzle-mission').innerText(),/1 \/ 1/);
  assert.equal(await page.locator('#puzzle-next').getAttribute('href'),'#challenge?journey=17');
  await page.goto('http://127.0.0.1:8000/#home');
  await page.evaluate(()=>localStorage.setItem('teum-puzzle-score-v1',JSON.stringify({version:1,best:2500,history:[{seed:'score-c',score:2000},{seed:'score-b',score:2500},{seed:'score-a',score:1000}],run:null})));
  await page.goto('http://127.0.0.1:8000/#challenge?mode=score');await page.waitForSelector('.puzzle-tile');
  assert.match(await page.locator('#score-chase').innerText(),/2,500점/);
  assert(await page.locator('#puzzle-score-history').isHidden());
  await page.goto('http://127.0.0.1:8000/#read?profile=1');
  await page.locator('.pass-tabs button').nth(2).click();
  const history=page.locator('[data-score-history]');
  assert(await history.isVisible());
  assert.equal(await history.locator('li').count(),3);
  assert.deepEqual(await history.locator('li>span').allTextContents(),['1,000','2,500','2,000']);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.close();console.log('New mission stage/unlock and honest baseline/recent history PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});


// Chromium may retarget a gap to a nearby button. Reproduce the disabled
// interval during a cascade so the board itself really receives the gesture.
async function checkSurface(page,touch,position,width){
 const board=page.locator('#puzzle-board');
 await page.setViewportSize({width,height:568});
 const swipe=async(x,y)=>{
  await touch('touchStart',x,y);
  for(let step=1;step<=6;step++)await touch('touchMove',x,y-14*step);
  await touch('touchEnd');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 };
 for(const landscape of [false,true]){
  if(landscape)await page.setViewportSize({width:740,height:width});
  const start=await position();
  const [x,y,w,h]=start;
  const edge=await board.locator('button').nth(17).boundingBox();
  const cy=edge.y+edge.height/2;
  await touch('touchStart',edge.x+edge.width/2,cy);
  await touch('touchMove',page.viewportSize().width-1,cy);
  await page.waitForSelector('.is-dragging');
  const held=await page.locator('.is-dragging').boundingBox();
  assert(held.x+held.width<=x+w,'edge tile escaped the board');
  await touch('touchEnd');
  assert.deepEqual(await position(),start);
  await board.evaluate(el=>{for(const tile of el.children)tile.disabled=true;});
  await swipe(x+w/2,y+h/2);
  assert.deepEqual(await position(),start,'drag during cascade scrolled the board');
  assert.equal(await page.locator('#puzzle-moves').innerText(),'11');
  await board.evaluate(el=>{for(const tile of el.children)tile.disabled=false;});
  await swipe(3,y+h/2);
  assert.deepEqual(await position(),start,'swiping beside the board shifted the phone view');
 }
 assert.equal(await page.evaluate(()=>scrollY),0);
 console.log(width+'px mobile stage stays fixed during drags inside and outside the board, including landscape PASS');
}

// Real two-contact input. Start the second contact outside the board after
// dragging past the swap threshold, then try a normal pinch and a double tap.
async function checkZoom(page,cdp,a,b){
 const first={id:1,x:a.x+a.width/2,y:a.y+a.height/2};
 const moved={...first,y:b.y+b.height/2};
 const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const scale=()=>page.evaluate(()=>visualViewport.scale);
 const initial=await scale();
 await send('touchStart',first);
 await send('touchMove',moved);
 await page.waitForSelector('.is-dragging',{timeout:2500});
 await send('touchStart',moved,{id:2,x:150,y:24});
 await send('touchEnd');
 assert.equal(await page.locator('.is-dragging,.drag-target').count(),0);
 const board=await page.locator('#puzzle-board').boundingBox();
 const x=board.x+board.width/2,y=board.y+board.height/2;
 for(let d=20;d<=120;d+=10){
  await send(d===20?'touchStart':'touchMove',{id:1,x:x-d,y},{id:2,x:x+d,y});
  await page.waitForTimeout(18);
 }
 await send('touchEnd');
 for(let tap=0;tap<2;tap++){
  await send('touchStart',first);
  await send('touchEnd');
  await page.waitForTimeout(65);
 }
 await page.waitForTimeout(320);
 assert.equal(await scale(),initial,'Pinching or double tapping zoomed the stage');
 assert.equal(await page.locator('.puzzle-tile.selected').count(),0);
}

// Fast gestures can start and finish on different cells without a move event,
// or move only a few pixels when the finger starts beside a cell boundary.
async function checkQuickSwaps(browser){
 const page=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto('http://127.0.0.1:8000/#challenge?journey=1');
  await page.waitForSelector('.puzzle-tile');
  const {first,second,bad,expected,initial}=await page.evaluate(async()=>{
   const {legalMoves,applyMove}=await import('./puzzle-core.mjs');
   const board=document.querySelector('#puzzle-board'),cols=Number(board.dataset.cols);
   const initial=JSON.parse(localStorage.getItem('teum-journey-v1')).slots[1].state;
   const [a,b]=legalMoves(initial.board).find(([i,j])=>j-i===cols);
   const c=initial.board.findIndex((_,i)=>i%cols!==cols-1&&!applyMove(initial,i,i+1).valid);
   const point=i=>{
    const r=board.children[i].getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2,top:r.top,bottom:r.bottom};
   };
   return {initial,first:point(a),second:point(b),bad:[point(c),point(c+1)],expected:applyMove(initial,a,b).state};
  });
  const cdp=await page.context().newCDPSession(page);
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
  async function tap(point,jitter=0){
   await touch('touchStart',point.x,point.y);
   if(jitter)await touch('touchMove',point.x+jitter,point.y);
   await touch('touchEnd');
  }
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('teum-journey-v1')).slots[1].state);
  const ready=()=>page.waitForFunction(()=>!document.getElementById('puzzle-hint').disabled);
  async function check(label){
   await ready();
   assert.deepEqual(await read(),expected,label);
   assert.equal(await page.locator('.puzzle-tile.selected,.is-dragging,.drag-target').count(),0,label);
   await page.evaluate(()=>document.getElementById('puzzle-undo').click());
   assert.deepEqual(await read(),initial);
  }
  await tap(bad[0]);await tap(bad[1]);await ready();
  assert.deepEqual(await read(),initial,'invalid swap must not consume a move');
  await tap(first);await tap(second);await check('rapid separate taps');
  await tap(first,10);await tap(second,-10);await check('tap jitter inside each tile');
  assert(second.top-first.bottom+10<22);
  await touch('touchStart',first.x,first.bottom-5);
  await touch('touchMove',second.x,second.top+5);
  await touch('touchEnd');
  await check('short cross-boundary drag');
  await page.mouse.move(first.x,first.y);
  await page.mouse.down();
  await cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:second.x,y:second.y,button:'left',clickCount:1});
  await check('different up cell with no pointermove');
  assert.deepEqual(errors,[]);
  console.log('Fast taps, jitter, short crossing, no intermediate move and unmatched swap recovery PASS');
 }finally{await page.close();}
}
