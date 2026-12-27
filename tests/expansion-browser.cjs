const assert=require('node:assert/strict');
const engines=require('playwright');
(async()=>{
 const browser=await engines[process.env.AVATAR_BROWSER||'chromium'].launch({headless:true});
 try{
  const base=process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/';
  const page=await browser.newPage({viewport:{width:320,height:780}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url());
  const get=k=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),k);
  await page.goto(base+'#avatar?item=citrus-lane-top');
  await page.waitForSelector('#avatar-stage canvas');
  assert(await page.isDisabled('#avatar-item-action'));assert(await page.isVisible('#avatar-go'));
  await page.evaluate(()=>{
   const records=Object.fromEntries(Array.from({length:35},(_,i)=>[i+1,{stars:3,score:450,moves:2}]));
   localStorage.setItem('teum-journey-v1',JSON.stringify({version:1,records,slots:{}}));
  });
  await page.reload();
  await page.click('#edition-set');
  await page.waitForSelector('#avatar-stage [data-item="citrus-lane-shoe"]',{state:'attached'});
  await page.click('#avatar-item-action');
  for(const slot of ['top','skirt','shoe'])await page.click('[data-piece="citrus-lane-'+slot+'"]');
  await page.click('#reward-choice .choice-confirm');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).owned.includes('citrus-lane-shoe'));
  assert.equal((await get('teum-avatar-v1')).equipped.shoes,'shoes-canvas');
  await page.click('#lookbook-open');await page.click('.album-row[data-set=citrus-lane]');
  await page.click('#avatar-item-action');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).equipped.shoes==='citrus-lane-shoe');
  await page.waitForFunction(()=>location.hash==='#avatar');
  await page.reload();
  await page.waitForSelector('#avatar-stage [data-item="citrus-lane-skirt"]',{state:'attached'});
  const regular=await get('teum-avatar-v1');
  await page.click('#lookbook-open');
  await page.click('.album-designs button:last-child');
  await page.click('.album-row[data-set=citrus-lane]');
  await page.waitForSelector('#avatar-stage [data-item="citrus-lane-top-theme"]',{state:'attached'});
  assert.deepEqual(await get('teum-avatar-v1'),regular);
  await page.click('[data-avatar-slot=bottom]');
  await page.click('[data-design=regular]');
  await page.waitForSelector('#avatar-stage [data-item="citrus-lane-skirt"]',{state:'attached'});
  await page.click('#avatar-item-action');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).equipped.shoes==='citrus-lane-shoe-theme');
  await page.reload();
  await page.waitForSelector('#avatar-stage [data-item="citrus-lane-top-theme"]',{state:'attached'});
  const mixed=await get('teum-avatar-v1');
  assert.equal(mixed.equipped.bottom,regular.equipped.bottom);
  for(const key of ['spent','purchases','owned','choices'])assert.deepEqual(mixed[key],regular[key]);
  await fits();
  await page.click('#lookbook-open');await page.click('.album-row[data-set=night-sky]');
  // The compact checkout separates total price from the outstanding balance.
  assert(await page.isVisible('#avatar-bundle'));
  assert.match(await page.innerText('#avatar-bundle'),/1200 P/);
  const balance=await page.evaluate(async()=>{
   const {avatarBalance}=await import('./avatar-core.mjs');
   return avatarBalance(JSON.parse(localStorage.getItem('teum-avatar-v1')));
  });
  assert.equal(await page.innerText('#avatar-item-description'),(1200-balance)+' P 부족');
  await page.click('#avatar-bundle');
  assert.equal(await page.locator('#avatar-item-name button').count(),3);
  await page.click('#avatar-bundle');
  assert(await page.isDisabled('#avatar-item-action'));assert(await page.isVisible('#avatar-go'));
  await fits();
  await page.goto(base+'#challenge?journey=36');
  await page.waitForSelector('#puzzle-board [data-terrain="gift"]');
  await fits();
  await page.evaluate(()=>{
   window.fullSetSeen=false;window.guardianSeen=false;
   new MutationObserver(()=>{
    if(document.querySelector('.outfit-sparkle.complete'))window.fullSetSeen=true;
    if(document.querySelector('.guardian-cheer svg'))window.guardianSeen=true;
    const skip=document.querySelector('.encore-skip');
    if(skip){
     window.beforeSkip=JSON.parse(localStorage.getItem('teum-journey-v1')).records[36];
     skip.click();
    }
   }).observe(document.querySelector('#challenge'),{childList:true,subtree:true});
  });
  for(let n=0;n<22;n++){
   if(await page.isVisible('#puzzle-result'))break;
   const pair=await page.evaluate(async()=>{
    const {bestHint}=await import('./puzzle-core.mjs');
    return bestHint(JSON.parse(localStorage.getItem('teum-journey-v1')).slots[36].state).pair;
   });
   for(const i of pair)await page.click('[data-puzzle-index="'+i+'"]');
   await page.waitForFunction(()=>!document.querySelector('#puzzle-hint').disabled||!document.querySelector('#puzzle-result').hidden);
  }
  await page.waitForSelector('#result-player canvas');
  assert(await page.evaluate(()=>window.fullSetSeen&&window.guardianSeen));
  const record=(await get('teum-journey-v1')).records[36];
  assert.equal(record.stars,3);
  assert.deepEqual(await page.evaluate(()=>window.beforeSkip),record);
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).earned===80);
  await fits();
  if(process.env.EXPANSION_SHOT)await page.screenshot({path:process.env.EXPANSION_SHOT});
  await page.reload();
  await page.waitForSelector('#result-player canvas');
  assert.equal((await get('teum-avatar-v1')).earned,80);
  await page.goto(base+'#journey');
  await page.waitForSelector('.map-player canvas');
  await Promise.all([page.waitForNavigation(),page.locator('[data-language]').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change'));},'en')]);
  await page.waitForSelector('.map-player canvas');
  assert.doesNotMatch(await page.innerText('#journey'),/[가-힣]/);
  await fits();
  await page.goto(base+'#avatar?item=night-sky-top');
  await page.waitForSelector('#avatar-stage canvas');
  await page.click('#edition-set');
  assert.doesNotMatch(await page.innerText('#avatar'),/[가-힣]/);
  await fits();
  assert.deepEqual(errors,[]);
  console.log('Regional set, preview, delivery stage, burst, skipped finish, reload, English and 320px PASS');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
