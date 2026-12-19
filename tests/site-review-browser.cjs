const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']}: {})});
 try{for(const width of [320,360,390,1200]){
  const page=await browser.newPage({viewport:{width,height:850}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8000/');
  await page.waitForFunction(()=>document.querySelector('[data-menu-reward]').textContent.includes('80'));
  const expected=['#home','#journey','#avatar'];
  assert.deepEqual(await page.locator('header nav a').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),expected);
  assert.equal(await page.locator('.bottom-nav').count(),0);
  assert.equal(await page.locator('#home .hub-card,#home #meal-feed,#home a[href="#cart"],#home a[href="#fire"]').count(),0);
  const homeChoices = page.locator('#home .avatar-entry, #home .play-mode-card');
  assert.equal(await homeChoices.count(),3);
  for (const choice of await homeChoices.all()) {
   const bounds = await choice.boundingBox();
   assert(bounds && bounds.y >= 0 && bounds.y + bounds.height <= 850, 'Outfit and both game modes should be visible on entry');
  }
  assert.equal(await page.locator('#home [data-menu-journey-action]').getAttribute('href'),'#challenge?journey=1');
  {const route='home';
   assert.deepEqual(await page.locator('#'+route+' .play-mode-card>strong').allTextContents(),['스테이지 1','자유 플레이']);
   assert.equal(await page.locator('#'+route+' [data-menu-score-action]').getAttribute('href'),'#challenge?mode=score');
   assert.equal(await page.locator('#'+route+' .play-mode-grid').evaluate(el=>!!el.closest('details')),false);
  }
  assert.equal(await page.locator('#meal-feed-grid .meal-card').count(),0);
  assert.equal(await page.locator('.hero,.strip,.meal-hero-visual,.meal-bottom-banner').count(),0);
  const nav='header nav';
  for(const a of await page.locator(nav+' a').all()){const box=await a.boundingBox();assert(box.width>=43.9&&box.height>=43.9);}
  await page.screenshot({path:`test-results/review-home-${width}.png`,fullPage:true});
  for(const route of ['journey','avatar','read','home']){
   await page.locator(route==='read'?'header .profile-link':nav+` a[href="#${route}"]`).click();
   await page.waitForFunction(route=>document.body.dataset.view===route,route);
   assert.equal(await page.locator(route==='read'?'header .profile-link':nav+` a[href="#${route}"]`).getAttribute('aria-current'),'page');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' overflow '+width);
  }
  // Actually play one move; returning home must resume without changing any save.
  await page.locator('#home [data-menu-journey-action]').click();await page.waitForSelector('.puzzle-tile');
  const pair=await page.evaluate(async()=>{const {bestHint}=await import('./puzzle-core.mjs');return bestHint(JSON.parse(localStorage.getItem('teum-journey-v1')).slots[1].state).pair;});
  for(const i of pair)await page.locator(`[data-puzzle-index="${i}"]`).click();
  await page.waitForFunction(()=>!document.getElementById('puzzle-hint').disabled);
  const saved=await page.evaluate(()=>localStorage.getItem('teum-journey-v1'));
  await page.locator(nav+' a[href="#home"]').click();
  assert((await page.locator('#home [data-menu-journey-action]').textContent()).includes('이어하기'));
  await page.locator('header .profile-link').click();
  await page.waitForSelector('#pass-avatar canvas');assert.equal(await page.locator('[data-menu-progress]').count(),0);
  assert.equal(await page.locator('#life-tools,#fire,#fire-life,a[href^="#fire"],a[href*="journal/"]').count(),0);
  assert.equal(await page.locator('#legacy-archive,#food-tools-archive,#read-archive,#prototype-archive,#daily-home,#external-feeds').count(),0);
  assert.equal(await page.locator('#read a[href="#saved-meals"],#read a[href="#community"],#read a[href="#play"]').count(),0);
  assert.equal(await page.locator('#read .score-history-details').count(),0);
  await page.click('#open-settings');await page.locator('#profile-help summary').click();
  assert(await page.locator('#profile-help p').first().isVisible());
  assert.equal(await page.evaluate(()=>localStorage.getItem('teum-journey-v1')),saved);
  await page.locator('header .profile-link').click();await page.screenshot({path:`test-results/review-records-${width}.png`,fullPage:true});
  // Existing direct addresses continue to resolve and select their new parent tab.
  for(const [route,tab]of [['cart','home'],['avatar?view=reference','avatar'],['journey','journey']]){
   await page.goto('http://127.0.0.1:8000/#'+route);await page.waitForFunction(v=>document.body.dataset.view===v,tab);
   assert.equal(await page.locator(tab==='read'?'header .profile-link':nav+` a[href="#${tab}"]`).getAttribute('aria-current'),'page');
  }
  assert.equal(await page.locator('#avatar-reference-menu').count(),0);
  assert.deepEqual(errors,[]);await page.close();
  console.log(width+'px three tabs, real resume, settings, removed archive, old links, save preservation and touch targets PASS');
 }
 // Returning after a clear should enter the next unlocked level without rewriting saves.
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto('http://127.0.0.1:8000/');
 const progress=JSON.stringify({version:1,records:{1:{stars:3,score:500,moves:3}},slots:{}});
 await page.evaluate(v=>localStorage.setItem('teum-journey-v1',v),progress);
 await page.reload();await page.waitForFunction(()=>document.querySelector('#home [data-menu-journey-action]').getAttribute('href')==='#challenge?journey=2');
 assert((await page.locator('#home [data-menu-journey-label]').textContent()).includes('스테이지 2'));
 await page.locator('header .profile-link').click();await page.waitForSelector('#pass-avatar canvas');assert.equal(await page.locator('.pass-goal[data-earned=true]').count()>0,true);
 assert.equal(await page.evaluate(()=>localStorage.getItem('teum-journey-v1')),progress);
 await page.close();console.log('Returning cleared stage selects next unlocked stage and preserves save PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
