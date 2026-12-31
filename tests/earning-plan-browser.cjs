// Real touch targets, receipts and read-only previews with an isolated SQLite member.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29651';
 // Keep the same weekly sale and the same hourly quests in every run.
 const real=Date.now,offset=Date.parse('2026-12-31T09:45:00Z')-real();
 Date.now=()=>real()+offset;
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'preview',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29651,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:393,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  p.setDefaultTimeout(18000);
  await p.addInitScript(ms=>{const real=Date.now;Date.now=()=>real()+ms;},offset);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  assert((await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'EarnCheck',password:randomUUID()}})).ok());
  const shot=async name=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'earn-'+name+'.png')});
  };
  const open=async(lang='ko')=>{
   await p.goto(origin+'/?lang='+lang+'#avatar?item=rose-silk-top');
   await p.waitForFunction(()=>window.runway?.value.routine);
   await p.waitForSelector('#avatar-go:visible');
   await p.tap('#avatar-go');
   await p.waitForSelector('#earn-dialog[open] .earn-plan');
  };
  const close=async()=>{
   await p.tap('#earn-dialog [data-dismiss]');
   await p.waitForFunction(()=>!document.querySelector('#earn-dialog[open]')&&!history.state?.runwayDialog);
  };
  const profile=async()=>(await (await p.request.get(origin+'/api/profile')).json()).member.value;
  const layouts=async lang=>{
   for(const [width,height] of [[320,568],[360,640],[390,844],[393,680],[568,320],[667,315]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
    const bad=await p.locator('#earn-dialog').evaluate(d=>{
     const list=[];
     if(d.scrollHeight>d.clientHeight+1||d.scrollWidth>d.clientWidth+1)list.push([d.scrollHeight,d.clientHeight,d.scrollWidth,d.clientWidth]);
     for(const link of d.querySelectorAll('a,button')){
      const r=link.getBoundingClientRect();
      if(r.width<43.9||r.height<43.9||!link.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))list.push([link.innerText,r.width,r.height]);
     }
     return list;
    });
    await shot(lang+width);
    if(bad.length)errors.push([lang,width,bad]);
   }
   await p.setViewportSize({width:393,height:680});
  };
  await open();
  const first='#earn-dialog .earn-option:first-of-type';
  assert.equal(await p.getAttribute(first,'href'),'#challenge?journey=1');
  assert.match(await p.innerText('.earn-plan'),/3판.*240 P/s);
  assert.match(await p.innerText('#earn-dialog [href*="mode=score"]'),/5판/);
  await shot('new');
  await p.tap(first);
  await p.waitForSelector('#puzzle-hint:enabled');
  await p.evaluate(async()=>{
   const {createCampaignPuzzle,bestHint,applyMove}=await import('/puzzle-core.mjs');
   const {claimAvatarGame}=await import('/avatar-store.mjs');
   const {saveJourney}=await import('/journey-saves.mjs');
   let state=createCampaignPuzzle(1);
   while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
   if(!saveJourney({state}))throw Error('save first win');
   if(!(await claimAvatarGame({kind:'journey',state})).ok)throw Error('first win');
  });
  const won=await profile();
  for(const lang of ['ko','en']){
   await open(lang);
   assert.equal(await p.getAttribute(first,'href'),'#hub?tab=rewards');
   assert.equal(await p.locator('.earn-option[href*="journey=1"]').count(),0);
   assert.equal(await p.locator('.earn-option[href*="journey=2"]:visible').count(),1);
   await layouts(lang);
   assert.deepEqual(await profile(),won);
   if(lang==='ko')await close();
  }
  await p.tap(first);
  await p.waitForSelector('#hub .claim-total');
  assert.deepEqual(await profile(),won);
  await p.tap('#hub .claim-total');
  await p.waitForFunction(old=>window.runway.value.earned>old,won.earned);
  await open();
  assert.equal(await p.locator('.earn-option[href*="tab=rewards"]').count(),0);
  assert.equal(await p.getAttribute(first,'href'),'#challenge?quest=3');
  await close();
  await p.context().setOffline(true);
  try{
   await p.tap('#avatar-go');
   await p.waitForSelector('#earn-dialog[open] .earn-plan');
   assert.match(await p.innerText('#earn-dialog'),/최근 가격 기준/);
   assert.equal(await p.locator('.earn-option[href*="tab=rewards"]').count(),0);
  }finally{await p.context().setOffline(false);}
  assert.deepEqual(errors,[]);
  console.log('PASS available first wins, unclaimed P, travel, claim, offline and bilingual mobile fitting targets');
 }finally{Date.now=real;await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
