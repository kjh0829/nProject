const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const width of [320,390]){
   const page=await browser.newPage({viewport:{width,height:610},reducedMotion:'reduce'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const at=(view,y)=>page.waitForFunction(({view,y})=>document.body.dataset.view===view&&Math.abs(scrollY-y)<3,{view,y});
   const nextFrame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   await page.goto('http://127.0.0.1:8000/#arcade');
   await at('home',0);
   assert.equal(await page.locator('#arcade,#home-demo,#game-more-modes,#avatar-reference-menu,#challenge-history').count(),0);
   assert.equal(await page.locator('a[href="#lab"],a[href="#story"],#home a[href*="daily="]').count(),0);
   await page.waitForSelector('#home [data-quest="3"]');
   await nextFrame();
   await page.evaluate(()=>scrollTo({top:100,behavior:'instant'}));
   await nextFrame();
   const y=await page.evaluate(()=>scrollY);
   assert(y>0);
   await page.locator('header .profile-link').click();
   await at('read',0);
   await page.click('#open-settings');await page.locator('#profile-sound').click();
   assert.equal(await page.locator('#profile-sound').getAttribute('aria-pressed'),'true');
   assert.equal(await page.evaluate(()=>localStorage.getItem('teum-puzzle-sound')),'on');
   await page.goBack();await page.waitForSelector('#open-settings');await page.goBack();await at('home',y);
   await page.goForward();await at('read',0);
   await page.locator('header nav a[href="#journey"]').click();
   await at('journey',0);
   await page.locator('#journey-continue').click();
   await at('challenge',0);
   await page.locator('#puzzle-settings summary').click();
   assert.equal(await page.locator('#puzzle-sound').getAttribute('aria-pressed'),'true');
   const save=()=>page.evaluate(()=>localStorage.getItem('teum-journey-v1'));
   const before=await save();
   await page.locator('.puzzle-how').click();
   await page.waitForSelector('#read #profile-help[open] p');
   await page.goBack();await at('challenge',0);
   assert.equal(await save(),before);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(width+'px old menu fallback, tab scroll restoration, settings sync, help and back PASS');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
