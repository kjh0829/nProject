const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch();
 const base=process.env.TOUR_BASE||'http://127.0.0.1:8000/';
 try{
  for(const [width,lang] of [[360,'ko'],[390,'en']]){
   const ctx=await browser.newContext({viewport:{width,height:780},isMobile:true,hasTouch:true,reducedMotion:lang==='ko'?'no-preference':'reduce'});
   const p=await ctx.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(15000);
   const route=hash=>p.evaluate(hash=>{location.hash=hash;},hash);
   const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
   await p.goto(base+'?lang='+lang+'#home');
   await p.waitForSelector('[data-home-avatar] canvas');
   assert.equal(await p.evaluate(()=>localStorage.getItem('teum-playtest-v1')),null);
   assert.equal(await p.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length),0);
   if(lang==='ko'){
    const face=()=>p.evaluate(()=>document.querySelector('[data-home-avatar] canvas').toDataURL());
    const before=await face();
    await p.waitForSelector('[data-home-avatar] .greeting');
    assert.notEqual(await face(),before);
    await p.waitForSelector('.greeting',{state:'detached'});
    assert.equal(await face(),before);
   }
   await route('read');
   await p.click('#playtest summary');
   await p.click('#playtest button');
   await p.click('#offline summary');
   await p.click('#pack-save');
   await p.waitForSelector('#pack-remove',{timeout:60000}).catch(async e=>{throw Error((await p.innerText('#pack-status'))+' '+e);});
   await fits();
   if(lang==='en')assert.doesNotMatch(await p.innerText('#read'),/[가-힣]/);
   await p.evaluate(()=>{
    const records=Object.fromEntries(Array.from({length:4},(_,i)=>[i+1,{score:400,moves:3,stars:2}]));
    localStorage.setItem('teum-journey-v1',JSON.stringify({version:1,records,slots:{}}));
   });
   await ctx.setOffline(true);
   await p.reload({waitUntil:'domcontentloaded'});
   await route('avatar');
   await p.waitForSelector('#avatar-stage canvas');
   const wallet=()=>p.evaluate(()=>localStorage.getItem('teum-avatar-v1'));
   const before=await wallet();
   await p.click('#lookbook-open');
   assert.equal(await p.locator('.album-row').count(),30);
   await fits();
   await p.click('.album-row[data-set=cafe]');
   await p.waitForSelector('#avatar-stage canvas');
   assert.equal(await p.inputValue('#edition-picker'),'cafe');
   assert.equal(await wallet(),before);
   await route('challenge?journey=5');
   await p.waitForSelector('.weak-star');
   await fits();
   await p.click('#puzzle-settings summary');
   await p.click('#puzzle-music');
   assert.equal(await p.getAttribute('#profile-music','aria-pressed'),'true');
   await p.click('#puzzle-settings summary');
   await p.locator('.guide-tile').first().tap();
   await p.locator('.guide-tile').last().tap();
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-journey-v1')).slots[5]?.state.turns.length===1);
   await route('read');
   await p.click('#playtest summary');
   await p.waitForFunction(()=>document.querySelector('#playtest output')?.textContent.match(/1수|1 moves?/));
   await p.click('#playtest button');
   assert.equal(await p.evaluate(()=>localStorage.getItem('teum-playtest-v1')),null);
   await p.click('#offline summary');
   await p.waitForSelector('#pack-remove');
   await p.click('#pack-save');
   await p.waitForFunction(()=>/확인한 뒤|Check your connection/.test(document.getElementById('pack-status').textContent));
   await route('home');
   await p.reload();
   await p.waitForSelector('[data-home-avatar] canvas');
   await ctx.setOffline(false);
   await route('read');await p.click('#offline summary');
   await p.click('#pack-remove');
   await p.waitForSelector('#pack-remove',{state:'hidden'});
   assert.equal(await p.evaluate(async()=>(await caches.keys()).length),0);
   assert(await p.evaluate(()=>JSON.parse(localStorage.getItem('teum-journey-v1')).slots[5].state.turns.length===1));
   assert.deepEqual(errors,[]);
   console.log('PASS',width,lang);
   await ctx.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
