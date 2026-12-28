const assert=require('node:assert/strict');
const {chromium}=require('playwright');

(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const male=await browser.newPage({viewport:{width:360,height:780},reducedMotion:'reduce'});
  await male.goto((process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/')+'#avatar');
  await male.click('#avatar .model-picker [data-body=male]');
  await male.waitForSelector('#avatar-stage canvas[data-body=male]');
  await male.click('nav a[href="#home"]');
  await male.click('#first-open');
  assert.deepEqual(await male.locator('#first-hair button').evaluateAll(buttons=>buttons.map(b=>b.value)),
   ['hair-part','hair-dandy','hair-comma']);
  await male.click('#first-hair [value=hair-dandy]');
  await male.click('#first-save');
  await male.waitForSelector('#first-dialog',{state:'hidden'});
  await male.reload();
  await male.waitForSelector('[data-home-avatar] canvas[data-body=male]');
  const saved=await male.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')));
  assert.deepEqual([saved.firstHair,saved.equipped.hair,saved.spent],['hair-dandy','hair-dandy',0]);
  await male.click('nav a[href="#avatar"]');
  await male.click('#avatar .model-picker [data-body=female]');
  await male.waitForSelector('#avatar-stage canvas[data-body=female]');
  await male.click('nav a[href="#home"]');
  await male.waitForSelector('[data-home-avatar] canvas[data-body=female]');
  assert(await male.isHidden('#first-open'));
  await male.close();
  console.log('First gift follows the selected character and cannot be claimed twice PASS');
  for(const lang of ['ko','en']){
   const page=await browser.newPage({viewport:{width:lang==='en'?320:390,height:812},reducedMotion:'reduce'});
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   const wallet=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')));
   const url=(process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/')+'?lang='+lang;
   await page.addInitScript(()=>{Date.now=()=>Date.parse('2026-12-31T22:59:59Z');});
   await page.goto(url+'#home');
   await page.click('#first-open');
   await page.setViewportSize(lang==='en'?{width:320,height:568}:{width:360,height:640});
   await page.waitForSelector('#first-portrait canvas');
   assert(await page.evaluate(()=>['#first-portrait canvas','#first-art canvas','#first-save'].every(sel=>{
    const r=document.querySelector(sel).getBoundingClientRect();
    return r.height>0&&r.top>=0&&r.bottom<=innerHeight;
   })),'Both first-look previews and save should fit without scrolling');
   await page.setViewportSize({width:667,height:315});
   await page.waitForFunction(()=>{
    const options=[...document.querySelectorAll('#first-hair button')];
    return options.length===3&&options.concat(document.querySelector('#first-save')).every(b=>{
     const r=b.getBoundingClientRect();
     return r.top>=0&&r.bottom<=innerHeight&&[.15,.85].every(k=>b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height*k)));
    });
   },null,{timeout:6000});
   await page.setViewportSize({width:lang==='en'?320:390,height:812});
   await page.click('#first-hair [value=hair-lilac]');
   await page.click('[aria-controls=first-skin]');
   await page.click('#first-skin [value=porcelain]');
   await page.click('[aria-controls=first-face]');
   await page.click('#first-face [value=calm]');
   await page.click('#first-save');
   await page.waitForSelector('#first-dialog',{state:'hidden'});
   const first=await wallet();
   assert.deepEqual([first.firstHair,first.skin,first.face,first.spent],['hair-lilac','porcelain','calm',0]);
   await page.reload();
   assert(await page.isHidden('#first-open'));
   await page.click('.player-coins');
   await page.click('#earn-dialog a[href="#avatar?view=shop"]');
   await page.click('[data-avatar-slot=hair]');
   await page.click('#rack-toggle');
   await page.waitForSelector('#avatar-items.expanded');
   await page.click('[data-avatar-item=hair-milktea]');
   await page.click('#rack-toggle');
   await page.click('#avatar-go');
   await page.waitForSelector('#earn-dialog[open]');
   const featured=page.locator('#earn-dialog .earn-option').first();
   assert.equal(await featured.getAttribute('href'),'#challenge?quest=1');
   await featured.click();
   await page.waitForSelector('.puzzle-tile');
   await page.goBack();
   await page.waitForSelector('#avatar-stage [data-item=hair-milktea]',{state:'attached'});
   await page.click('#avatar-preview-cancel');
   await page.click('[data-avatar-slot=top]');
   await page.click('[data-avatar-item=top-night]');
   await page.waitForSelector('#avatar-stage.detail canvas');
   await page.click('#avatar-preview-label');
   await page.click('[data-avatar-item=top-mint]');
   await page.waitForSelector('#avatar-stage:not(.detail) canvas');
   await page.click('[data-avatar-slot=hat]');
   await page.click('[data-avatar-item=hat-beret]');
   await page.click('#avatar-go');
   await featured.click();
   await page.waitForSelector('.puzzle-tile');
   for(let i=0;i<10;i++){
    const pair=await page.evaluate(async()=>{
     const state=JSON.parse(localStorage.getItem('teum-quest-v1-1')).run.state;
     return state.status==='playing'?(await import('./puzzle-core.mjs')).bestHint(state).pair:null;
    });
    if(!pair)break;
    for(const at of pair)await page.click('[data-puzzle-index="'+at+'"]');
    await page.waitForFunction(()=>!document.querySelector('#puzzle-hint').disabled||document.querySelector('.puzzle-finale')?.open);
   }
   await page.click('.puzzle-finale[open] .return-look');
   for(const id of ['top-mint','hat-beret'])await page.waitForSelector('#avatar-stage [data-item='+id+']',{state:'attached'});
   const after=await wallet();
   assert.equal(after.earned,30);assert.equal(after.spent,0);assert.deepEqual(after.equipped,first.equipped);
   await page.click('#avatar-item-action');
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).spent===120);
   assert.equal((await wallet()).equipped.hat,'hat-beret');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.evaluate(()=>{
    const records={};
    for(let i=1;i<=5;i++)records[i]={stars:3,score:300,moves:2};
    localStorage.setItem('teum-journey-v1',JSON.stringify({version:1,records,slots:{}}));
   });
   await page.goto(url+'#home');
   await page.click('#gift-dot');
   await page.waitForSelector('[data-availability=claim][aria-pressed=true]');
   assert.equal(await page.locator('.garment.claimable').count(),4);
   await page.locator('.claimable .avatar-item').first().click();
   await page.click('#avatar-item-action');
   await page.locator('#reward-choice [data-piece]').first().click();
   await page.click('#reward-choice .choice-confirm');
   await page.waitForFunction(()=>document.getElementById('gift-dot').textContent==='3');
   assert.equal((await wallet()).spent,120);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(lang,'First gift, rack, back, earned quest, outfit return and explicit checkout PASS');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
