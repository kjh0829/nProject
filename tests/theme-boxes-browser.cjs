const assert=require('node:assert/strict');
const engines=require('playwright');
(async()=>{
 const browser=await engines[process.env.AVATAR_BROWSER||'chromium'].launch({headless:true});
 try{
  for(const lang of ['ko','en']){
   const page=await browser.newPage({viewport:{width:lang==='ko'?390:320,height:lang==='ko'?780:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const failures=[];
   page.on('pageerror',e=>failures.push(e.message));
   page.on('response',r=>{if(r.status()>=400&&r.url().includes('/studio-wardrobe/'))failures.push(r.url());});
   const url=new URL(process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/');
   url.searchParams.set('lang',lang);
   const go=hash=>page.goto(url.href+hash);
   const wallet=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')));
   const fits=async()=>{
    assert(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open]')].every(n=>n.scrollWidth<=n.clientWidth+1)));
    if(lang==='en')assert.doesNotMatch(await page.innerText('#theme-box'),/[가-힣]/);
   };
   await go('#journey');
   await page.click('.region-gift summary');
   await page.click('.region-gift [data-theme-box="citrus-lane"]');
   await page.waitForSelector('#theme-box canvas');
   assert(!await page.isVisible('.bx-open'));
   await fits();
   await page.click('.bx-close');
   await page.evaluate(async()=>{
    const {grantAvatarReward,emptyAvatar}=await import('./avatar-core.mjs');
    const {claimWardrobeRewards}=await import('./avatar-store.mjs');
    const records={};let v=emptyAvatar();
    for(let i=1;i<=5;i++){
     records[i]={stars:3,moves:2,score:700};
     v=grantAvatarReward(v,{kind:'journey',id:'journey:'+i,amount:80}).value;
    }
    localStorage.setItem('teum-avatar-v1',JSON.stringify(v));
    localStorage.setItem('teum-journey-v1',JSON.stringify({version:1,records,slots:{}}));
    await claimWardrobeRewards(['citrus-lane-top','citrus-lane-shoe','m-citrus-lane-skirt','m-citrus-lane-gold']);
   });
   await go('#home');
   await page.click('#home-box');
   await fits();
   const before=await wallet();
   assert.equal(await page.locator('.bx-item').count(),7);
   const initial=page.viewportSize();
   await page.setViewportSize({width:320,height:568});
   await page.waitForSelector('.bx-item:nth-child(7) canvas');
   await page.waitForFunction(()=>{
    const box=document.querySelector('#theme-box');
    return box.scrollTop===0&&box.querySelector('.bx-rule').getBoundingClientRect().bottom<=
     box.querySelector('.bx-actions').getBoundingClientRect().top+1;
   });
   await page.setViewportSize({width:667,height:315});
   await page.waitForFunction(()=>{
    const options=[...document.querySelectorAll('.bx-item')];
    return options.length===7&&options.concat(document.querySelector('.bx-actions button')).every(b=>{
     const r=b.getBoundingClientRect();
     return r.top>=0&&r.bottom<=innerHeight&&[.15,.85].every(k=>b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height*k)));
    });
   },null,{timeout:6000});
   await page.setViewportSize(initial);
   await page.click('[data-box-item=m-citrus-lane-top]');
   await page.waitForSelector('#theme-box canvas[data-body=male]');
   await page.click('.bx-star');
   // The first favorite creates collection only once the async wallet write commits.
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1'))?.collection?.favorites?.includes('m-citrus-lane-top'));
   // Keep the RNG stub inside this isolated browser context.
   await page.evaluate(()=>{Math.random=()=>0;});
   await page.click('.bx-open');
   await page.waitForSelector('#theme-box.revealed');
   assert.equal((await wallet()).spent,0);
   await page.click('.bx-back');
   await page.click('.bx-open');
   await page.click('.bx-back');
   assert.equal((await wallet()).spent,0);
   for(let k=1;k<=2;k++){
    await page.click('.bx-open');
    await page.click('.bx-confirm');
    await page.waitForSelector('#theme-box.revealed');
    const w=await wallet();
    assert.equal(w.spent,k*120);
    assert.equal(w.boxes['citrus-lane-couture'].repeats,k);
    await page.click('.bx-back');
   }
   await page.click('[data-box-item=m-citrus-lane-top]');
   await page.click('.bx-pick');
   await fits();
   await page.click('.bx-confirm');
   await page.waitForSelector('#theme-box.revealed');
   const picked=await wallet();
   assert.equal(picked.boxes['m-citrus-lane-top'].via,'pick');
   assert.equal(picked.spent,240);
   assert.deepEqual(picked.choices,before.choices);
   assert.deepEqual(picked.equipped,before.equipped);
   await page.click('.bx-try');
   await page.waitForSelector('#avatar-stage [data-item=m-citrus-lane-top]',{state:'attached'});
   await page.click('#avatar-item-action');
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).equipped.top==='m-citrus-lane-top');
   await page.reload();
   assert.deepEqual((await wallet()).boxes,picked.boxes);
   await page.click('#lookbook-open');
   assert.equal(await page.locator('.album-box').count(),20);
   await page.click('.album-box[data-theme-box="evergreen"]');
   await page.waitForSelector('#theme-box canvas');
   await fits();
   assert(!await page.isVisible('.bx-open'));
   await page.click('.bx-close');
   await page.click('.album-box[data-theme-box="citrus-lane"]');
   await page.waitForSelector('#theme-box canvas');
   await fits();
   assert.deepEqual(failures,[]);
   console.log(lang,'locked region, free gift, duplicate ribbons, choice, return, album and reload PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
