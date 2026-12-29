const engine=process.env.AVATAR_BROWSER||'chromium';
const base=process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/';
const assert=require('node:assert/strict');
(async()=>{
 const b=await require('playwright')[engine].launch();
 try{
  for(const [lang,width] of [['ko',360],['en',320]]){
   const p=await b.newPage({viewport:{width,height:740},reducedMotion:'reduce',isMobile:true,hasTouch:true});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
   const url=new URL(base);url.searchParams.set('lang',lang);url.hash='home';
   await p.goto(url.href);
   const check=async()=>{
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.getElementById('star-fair').scrollWidth<=document.getElementById('star-fair').clientWidth));
    if(lang==='en')assert.doesNotMatch(await p.innerText('#star-fair'),/[가-힣]/);
   };
   const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')));
   await p.click('#star-open');await p.waitForSelector('.star-entry');await check();
   assert.equal(await p.locator('.star-entry').count(),3);
   assert.equal(await p.locator('.star-tabs button').count(),2);
   assert.equal(await p.locator('#star-pet,#style-open,[data-mode=endless],.star-choices').count(),0);
   for(const mode of ['daily','season','boss']){
    await p.click('[data-mode="'+mode+'"]');await check();
    for(let i=0;i<10;i++){
     await p.click('#star-body .gold-btn');
     const marks=await p.locator('.festival-board .suggest').evaluateAll(els=>els.map(e=>e.dataset.puzzleIndex));
     assert.equal(marks.length,2);
     for(const mark of marks)await p.tap('.festival-board [data-puzzle-index="'+mark+'"]');
     if(await p.locator('.festival-board button:enabled').count()===0)break;
    }
    await p.waitForSelector('.fair-alert + button');await p.click('.star-back');
   }
   const w=await read();
   assert.equal(w.fair.serial,3);assert(w.fair.damage>0&&w.fair.run===0);
   await p.locator('.star-tabs button').nth(1).click();await check();
   await p.click('.star-step:enabled');
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).fair.pass===1);
   await p.click('#star-close');
   await p.click('header nav a[href="#avatar"]');
   await p.click('[data-sheet=avatar-base-look]');
   await p.click('[aria-controls=appearance-more]');
   await p.waitForSelector('#fabric-tools .star-choices');
   assert.equal(await p.locator('#fabric-tools .star-choices button').count(),4);
   await p.locator('#fabric-tools .star-choices button').nth(3).click();
   await p.waitForSelector('#fabric-tools canvas');
   assert.equal((await read()).fair.style,0);
   await p.click('#fitting-sheet [data-dismiss]');
   await p.click('[data-sheet=outfit-export]');
   const before=await read();
   await p.fill('.star-tools input','AK1.ivory.smile.hair-cocoa..top-mint.bottom-denim.shoes-canvas.');
   await p.locator('.star-tools button').last().click();
   await p.waitForSelector('.star-model [data-item=top-mint]',{state:'attached'});
   assert.deepEqual(await read(),before);
   await p.reload();await p.waitForSelector('#avatar-stage canvas');assert.deepEqual((await read()).fair,before.fair);
   assert.deepEqual(errors,[]);console.log('PASS',lang,width);
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
