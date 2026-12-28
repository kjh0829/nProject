const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const {emptyAvatar,grantAvatarReward}=await import('../docs/avatar-core.mjs');
 const wallet=grantAvatarReward(emptyAvatar(),{id:'journey:1',kind:'journey',amount:80}).value;
 const progress={version:1,records:{},slots:{}};
 for(let id=1;id<=4;id++)progress.records[id]={stars:3,score:300,moves:2};
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']}:{})});
 try{for(const width of [360,390,1200]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({wallet,progress})=>{
   if(!localStorage.getItem('teum-avatar-v1'))localStorage.setItem('teum-avatar-v1',JSON.stringify(wallet));
   if(!localStorage.getItem('teum-journey-v1'))localStorage.setItem('teum-journey-v1',JSON.stringify(progress));
  },{wallet,progress});
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')));
  await page.goto('http://127.0.0.1:8000/#avatar');await page.waitForSelector('.avatar-item');
  await page.click('[data-avatar-tab=shop]');
  await page.locator('[data-avatar-item="top-mint"]').click();
  await page.locator('[data-avatar-slot="hat"]').click();await page.locator('[data-avatar-item="hat-beret"]').click();
  await page.waitForSelector('#avatar-stage [data-item="top-mint"]',{state:'attached'});
  assert.equal(await page.locator('#avatar-stage [data-item="top-mint"]').count(),1);
  assert.match(await page.locator('#avatar-item-action').innerText(),/120 P/);
  assert.equal((await read()).spent,0);
  await page.locator('#avatar-item-action').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).spent===120);
  assert.equal((await read()).equipped.hat,'hat-beret');assert.equal((await read()).equipped.top,'top-mint');
  await page.locator('[data-sheet=collection-looks]').click();await page.locator('#collection-look-name').fill('산책 코디');
  await page.locator('[data-save-look="0"]').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).collection?.looks?.[0]?.name==='산책 코디');
  await page.click('#fitting-sheet [data-dismiss]');await page.locator('#avatar-remove').click();await page.click('#avatar-item-action');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).equipped.hat===null);
  await page.waitForFunction(()=>document.querySelector('#avatar-stage canvas')&&!document.querySelector('#avatar-stage [data-item="hat-beret"]'));
  await page.click('[data-sheet=collection-looks]');await page.locator('[data-load-look="0"]').click();
  await page.waitForSelector('#avatar-stage [data-item="hat-beret"]',{state:'attached'});
  assert.equal((await read()).equipped.hat,'hat-beret');assert.equal((await read()).spent,120);
  await page.reload();await page.waitForSelector('.avatar-item');assert.equal((await read()).collection.looks[0].name,'산책 코디');
  await page.click('[data-avatar-tab=shop]');await page.locator('[data-avatar-slot="hair"]').click();await page.locator('[data-avatar-item="hair-silver"]').click();assert(await page.isHidden('#avatar-wish'));
  await page.click('[data-favorite=hair-silver]');await page.locator('#avatar-wish').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).collection.wish==='hair-silver');
  await page.locator('[data-sheet=collection-prizes]').click();assert.equal(await page.locator('[data-background="citrus-lane"]').isDisabled(),true);
  await page.click('#fitting-sheet [data-dismiss]');await page.locator('header nav a[href="#home"]').click();
  assert.match(await page.locator('#home [data-wish-target]').innerText(),/50 P/);
  await page.waitForSelector('[data-home-avatar] [data-item="hat-beret"]',{state:'attached'});
  assert.equal(await page.locator('[data-home-avatar] [data-item="hat-beret"]').count(),1);
  await page.waitForSelector('[data-home-avatar] > canvas');
  assert.equal(await page.locator('[data-home-avatar] > canvas').getAttribute('data-avatar-frame'),'160 -100 700 1640');
  assert.equal(await page.locator('[data-home-avatar] svg').count(),0);
  await page.goto('http://127.0.0.1:8000/#challenge?journey=5');await page.waitForSelector('.puzzle-tile');
  for(let n=0;n<25&&await page.locator('#puzzle-result').isHidden();n++){
   const pair=await page.evaluate(async()=>{const {bestHint}=await import('./puzzle-core.mjs');return bestHint(JSON.parse(localStorage.getItem('teum-journey-v1')).slots[5].state).pair;});
   for(const at of pair)await page.locator(`[data-puzzle-index="${at}"]`).click();
   await page.waitForFunction(()=>!document.getElementById('puzzle-hint').disabled||!document.getElementById('puzzle-result').hidden);
  }
  assert.equal(await page.locator('#puzzle-region-prize').isVisible(),true);
  assert.match(await page.locator('#puzzle-region-prize').innerText(),/첫 편지 배달부/);
  assert.match(await page.locator('#puzzle-result [data-wish-target]').innerText(),/지금 구매/);
  await page.locator('#puzzle-region-prize .collection-prize-copy a').click();await page.waitForSelector('[data-background="citrus-lane"]:enabled');
  await page.locator('[data-background="citrus-lane"]').click();
  await page.waitForSelector('.avatar-room[data-collection-background="citrus-lane"]');
  assert.equal((await read()).collection.background,'citrus-lane');assert.equal((await read()).spent,120);
  await page.click('#fitting-sheet [data-dismiss]');await page.locator('header nav a[href="#home"]').click();
  assert.equal(await page.locator('#home .avatar-entry').getAttribute('data-collection-background'),'citrus-lane');
  assert.equal(await page.locator('#star-pet,.collection-room-prop').count(),0);
  assert.match(await page.locator('#home-region-badge').innerText(),/첫 편지 배달부/);
  await page.screenshot({path:`test-results/collection-home-${width}.png`,fullPage:true});
  await page.locator('#home [data-wish-target] a').first().click();await page.waitForSelector('#avatar-stage [data-item="hair-silver"]',{state:'attached'});
  assert.match(await page.locator('#avatar-item-action').innerText(),/120 P/);
  assert.equal(await page.locator('#avatar-item-action').isEnabled(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.deepEqual(errors,[]);await context.close();
  console.log(width+'px wish/shortfall, multi-slot purchase/equip, look save/load/reload, full-body home and real region-clear background/without ornaments PASS');
 }
 const page=await browser.newPage({viewport:{width:390,height:900},reducedMotion:'reduce'});
 const complete={version:1,records:{},slots:{}};
 for(let id=1;id<=100;id++)complete.records[id]={stars:3,score:300,moves:2};
 await page.addInitScript(progress=>localStorage.setItem('teum-journey-v1',JSON.stringify(progress)),complete);
 await page.goto('http://127.0.0.1:8000/#avatar');await page.waitForSelector('.avatar-item');
 const wardrobe='http://127.0.0.1:8000/#avatar?view=wardrobe';
 await page.evaluate(async()=>{
  const {purchaseAndWearAvatar,claimWardrobeRewards}=await import('./avatar-store.mjs');
  await purchaseAndWearAvatar({top:'top-mint'});
  await claimWardrobeRewards(['citrus-lane-top','glass-garden-top']);
  await purchaseAndWearAvatar({top:'glass-garden-top'});
 });
 await page.goto(wardrobe);
 await page.waitForSelector('#avatar-stage [data-item="glass-garden-top"]',{state:'attached'});
 const original=await page.evaluate(()=>localStorage.getItem('teum-avatar-v1'));
 const cards=()=>page.locator('.avatar-item').evaluateAll(items=>items.map(b=>b.dataset.avatarItem));
 assert.deepEqual(await cards(),['glass-garden-top','top-stripe','top-mint','citrus-lane-top']);
 await page.click('[data-avatar-tab=shop]');
 assert(!(await cards()).includes('glass-garden-top'));
 assert(await page.isHidden('#avatar-availability'));
 await page.click('#filter-toggle');
 await page.click('[data-availability=rewards]');
 await page.click('#filter-toggle');
 assert.equal(await page.innerText('#filter-toggle'),'도전 보상');
 await page.click('#lookbook-open');await page.click('.album-row[data-set=night-sky]');
 await page.click('[data-avatar-slot=shoes]');
 await page.click('[data-avatar-tab=wardrobe]');
 await page.click('[data-avatar-slot=top]');
 assert(await page.isHidden('#avatar-item-detail'));
 assert.equal(await page.innerText('#avatar-preview-label'),'저장된 내 모습');
 assert.equal(await page.evaluate(()=>localStorage.getItem('teum-avatar-v1')),original);
 for(const id of ['top-mint','citrus-lane-top']){
  await page.click('[data-favorite="'+id+'"]');
  await page.waitForSelector('[data-favorite="'+id+'"][aria-pressed=true]');
 }
 await page.reload();
 await page.click('#favorite-filter');
 assert.deepEqual(await cards(),['top-mint','citrus-lane-top']);
 await page.click('[data-avatar-item=top-mint]');
 await page.waitForSelector('#avatar-stage [data-item="top-mint"]',{state:'attached'});
 assert(await page.locator('#avatar-item-action').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).equipped.top),'glass-garden-top');
 await page.click('#avatar-preview-cancel');
 await page.click('[data-avatar-tab=shop]');
 assert(await page.isHidden('#avatar-availability'));
 await page.click('#filter-toggle');
 await page.click('[data-availability=rewards]');
 await page.click('#filter-toggle');
 assert.equal(await page.innerText('#filter-toggle'),'도전 보상');
 await page.click('[data-avatar-item=citrus-lane-gold]');
 assert.equal(await page.innerText('#avatar-item-action'),'보상 선택');
 await page.click('#avatar-item-action');
 await page.click('[data-piece="citrus-lane-gold"]');
 await page.click('#reward-choice .choice-confirm');
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).owned.includes('citrus-lane-gold'));
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).equipped.top),'glass-garden-top');
 await page.click('[data-sheet=collection-looks]');
 // Web Locks grant the save asynchronously. Wait for each commit before navigation.
 for(let i=0;i<3;i++){
  await page.click('[data-save-look="'+i+'"]');
  await page.waitForFunction(index=>!!JSON.parse(localStorage.getItem('teum-avatar-v1')).collection.looks[index],i);
 }
 const nameOfFirst=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).collection.looks[0].name);
 const savedName=await nameOfFirst();
 await page.waitForFunction(()=>document.getElementById('collection-look-name').value==='');
 await page.fill('#collection-look-name','A & B');
 await page.click('[data-save-look="0"]');
 await page.click('.action-confirm [value=cancel]');
 assert.equal(await nameOfFirst(),savedName);
 await page.click('[data-save-look="0"]');
 await page.click('.action-confirm [value=ok]');
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).collection.looks[0].name==='A & B');
 await page.reload();
 assert.equal(await page.innerText('#looks-count'),'3/6');
 assert.equal(await nameOfFirst(),'A & B');
 console.log('Owned regional tops, passive browsing, favorite persistence, sticky action, free reward and all three slots PASS');
 await page.locator('[data-sheet=collection-prizes]').click();
 for(const id of ['citrus-lane','glass-garden','starlight-station','prism-workshop']){
  await page.locator('[data-background="'+id+'"]').click();
  await page.waitForFunction(id=>document.querySelector('.avatar-room')?.dataset.collectionBackground===id,id);
  assert.equal(await page.locator('.avatar-room .collection-room-prop').count(),0);
 }
 await page.click('#fitting-sheet [data-dismiss]');await page.locator('header nav a[href="#home"]').click();
 assert.match(await page.locator('#home-region-badge').innerText(),/빛의 장인/);
 await page.screenshot({path:'test-results/collection-starlight-home.png',fullPage:true});
 await page.evaluate(async()=>{
  const {emptyAvatar,grantAvatarReward,dressAvatar,wishAvatar}=await import('./avatar-core.mjs');
  let value=grantAvatarReward(emptyAvatar(),{id:'journey:100',kind:'journey',amount:80}).value;
  value=dressAvatar(value,{hat:'hat-beret'}).value;
  value=wishAvatar(value,'hat-wizard').value;
  localStorage.setItem('teum-avatar-v1',JSON.stringify(value));
 });
 await page.reload();await page.waitForSelector('#home [data-wish-target] a');
 await page.locator('#home [data-wish-target] a').first().click();
 await page.waitForSelector('#earn-dialog a[href="#challenge?mode=score"]');
 await page.close();console.log('All four regional bundles, badges without room ornaments and repeatable point route after completion PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
