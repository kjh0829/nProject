const assert=require('node:assert/strict');
const engines=require('playwright');
const fs=require('node:fs');
const base=new URL(process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/');
const engine=process.env.AVATAR_BROWSER||'chromium';
(async()=>{
 const browser=await engines[engine].launch({headless:true});
 fs.mkdirSync('test-results',{recursive:true});
 try{
  for(const [width,lang] of [[360,'ko'],[320,'en'],[390,'ko']]){
   const ctx=await browser.newContext({viewport:{width,height:750},reducedMotion:'reduce',isMobile:true,hasTouch:true});
   const p=await ctx.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const url=new URL(base);
   url.searchParams.set('lang',lang);
   url.hash='home';
   const profile=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('teum-profile-v1')));
   const saves=()=>p.evaluate(()=>['teum-journey-v1','teum-avatar-v1','teum-puzzle-score-v1'].map(k=>localStorage.getItem(k)));
   const tab=i=>p.locator('.pass-tabs button').nth(i).click();
   const check=async()=>{
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(lang==='en')assert.doesNotMatch(await p.innerText('#read'),/[가-힣]/);
   };
   await p.goto(url.href);
   // Attendance can settle before the initial studio manifests arrive.
   // Verify Home rendered before seeding progress and reloading into Profile.
   await p.waitForSelector('[data-home-avatar] canvas');
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1'))?.routine?.total===1);
   await p.evaluate(()=>{
    localStorage.setItem('teum-journey-v1',JSON.stringify({version:1,records:{1:{stars:3,score:540,moves:3}},slots:{}}));
    localStorage.setItem('teum-puzzle-score-v1',JSON.stringify({version:1,best:4500,history:[],run:null}));
   });
   const before=await saves();
   await p.reload();
   await p.click('header .profile-link');
   await p.waitForSelector('#pass-avatar canvas');
   assert.equal(await p.innerText('.pass-level b'),'Lv. 3');
   assert.equal(await p.innerText('.pass-level span'),'60 / 120 XP');
   assert.equal(await p.locator('#award-note').isVisible(),false);
   assert.equal(await profile(),null);
   await check();
   assert.equal(await p.locator('.pass-goal[data-earned=true]').count(),1);
   for(let i=1;i<6;i++){
    await p.locator('.pass-filters button').nth(i).click();
    assert.equal(await p.locator('.pass-goal').count(),5);await check();
   }
   await p.click('#pass-name');
   await p.fill('#pass-input','             ');
   await p.click('#pass-edit [type=submit]');
   await p.waitForSelector('#pass-message');
   await p.fill('#pass-input','<b>Maple</b>');
   await p.click('#pass-edit [type=submit]');
   await p.waitForSelector('#pass-edit',{state:'hidden'});
   assert.equal(await p.innerText('#pass-name strong'),'<b>Maple</b>');
   assert.equal(await p.locator('#pass-name strong b').count(),0);
   await p.click('#pass-title');
   assert.equal(await p.locator('[data-title]').count(),15);
   assert.equal(await p.locator('[data-title]:enabled').count(),3);
   await p.click('[data-title="clears-1"]');
   await p.waitForSelector('[data-title="clears-1"][aria-pressed=true]');
   await check();
   await p.reload();await p.waitForSelector('#pass-avatar canvas');
   assert((await p.innerText('#pass-title')).includes(lang==='ko'?'새싹 여행자':'New Explorer'));
   assert.equal((await profile()).nickname,'<b>Maple</b>');
   assert.deepEqual(await saves(),before);
   await tab(2);await check();
   assert.equal(await p.locator('.pass-stat .pass-meter').count(),6);
   await p.screenshot({path:'test-results/profile-'+engine+'-'+width+'.png',fullPage:true});
   await p.click('#open-settings');
   assert(await p.locator('#profile-sound').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
   await p.click('header nav a[href="#home"]');
   assert.equal(await p.locator('#pass-avatar canvas').count(),0);
   assert.equal(await p.locator('[data-week=daily]').count(),0);
   assert.deepEqual(await saves(),before);
   await p.click('header .profile-link');
   await p.waitForSelector('.pass-goal[data-earned=true]');
   assert.equal(await p.innerText('.pass-level span'),'60 / 120 XP');
   await p.click('header nav a[href="#home"]');
   await p.click('#home [data-menu-journey-action]');
   await p.waitForSelector('.puzzle-tile');
   const move=await p.evaluate(async()=>{
    const {bestHint,applyMove}=await import('./puzzle-core.mjs');
    const s=JSON.parse(localStorage.getItem('teum-journey-v1')).slots[2].state;
    const {pair}=bestHint(s),next=applyMove(s,...pair).state;
    return {pair,points:next.score,chain:next.turns[0]};
   });
   for(const i of move.pair)await p.locator('[data-puzzle-index="'+i+'"]').click();
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-profile-v1')).chain);
   assert(await p.isHidden('#award-note'));
   const peak=await profile();
   assert.equal(peak.chain,move.chain);assert.equal(peak.turnBest,move.points);
   await p.click('#puzzle-settings summary');
   await p.click('#play-menu a[href="#read?profile=1"]');
   await tab(2);await check();
   const other=await ctx.newPage();
   await other.goto(p.url());await other.waitForSelector('#pass-name');
   await p.click('#pass-name');await p.fill('#pass-input','Nova');
   await other.click('#pass-title');
   await Promise.all([p.click('#pass-edit [type=submit]'),other.click('[data-title="triples-1"]')]);
   await p.waitForFunction(()=>document.querySelector('#pass-name strong').textContent==='Nova'&&JSON.parse(localStorage.getItem('teum-profile-v1')).title==='triples-1');
   await other.waitForFunction(()=>document.querySelector('#pass-name strong').textContent==='Nova');
   await other.close();
   assert.equal((await profile()).chain,peak.chain);
   assert.deepEqual(errors,[]);
   await ctx.close();
   console.log(engine,width,lang,'retroactive XP, avatar, safe nickname, title, achievements, automatic attendance, actual puzzle and multi-tab save PASS');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
