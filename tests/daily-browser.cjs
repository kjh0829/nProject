const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true});fs.mkdirSync('test-results',{recursive:true});
 try{
  for(const width of [360,390]){
   const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8000/#read');await page.waitForFunction(()=>document.body.dataset.view==='read');
   assert.equal(await page.locator('#legacy-archive,#read-archive,#daily-home,#external-feeds,#daily-note').count(),0);
   const previousDaily=JSON.stringify({version:1,days:{'2026-11-19':{note:'보존 확인용 이전 일기'}}});
   await page.evaluate(v=>localStorage.setItem('teum-daily-v1',v),previousDaily);await page.reload();await page.waitForFunction(()=>document.body.dataset.view==='read');
   assert.equal(await page.evaluate(()=>localStorage.getItem('teum-daily-v1')),previousDaily);
   const overflow=()=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(await overflow(),false,`${width}px read overflow`);
   await page.screenshot({path:`test-results/read-${width}.png`,fullPage:true});
   for(const id of ['play','community','story']){
    await page.goto('http://127.0.0.1:8000/#'+id);await page.waitForSelector('#home');
    assert.equal(new URL(page.url()).hash,'#home');
    assert.equal(await page.locator('#'+id).count(),0);
    assert.equal(await overflow(),false);
   }
   assert.equal(await page.evaluate(()=>localStorage.getItem('teum-daily-v1')),previousDaily);
   await page.goto('http://127.0.0.1:8000/#fire');
   await page.waitForFunction(()=>document.body.dataset.view==='home');
   assert.deepEqual(errors,[],`Browser errors at ${width}px`);await context.close();console.log(`${width}px: no overflow; removed archive, unchanged legacy notes, tabs, retired game/community and retired route fallback passed`);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
