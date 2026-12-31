// Only the temporary SQLite instance below receives moves. The drop is a failed
// connection before the daily wallet request reaches the isolated server.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const port=29611,origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const page=await browser.newPage({viewport:{width:393,height:648},locale:'ko-KR',timezoneId:'Asia/Seoul',isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  const errors=[],attempts=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  page.on('request',r=>{
   if(!r.url().endsWith('/api/wallet'))return;
   const {action,args}=r.postDataJSON();
   if(action==='saveFair'&&args[0].type==='round')attempts.push(args[0].mode);
  });
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await page.screenshot({path:process.env.RUNWAY_SHOTS+'/'+name+'.png'});};
  const fits=async()=>{
   for(const [width,height] of [[320,568],[667,315],[393,648]]){
    await page.setViewportSize({width,height});
    const issues=await page.evaluate(async()=>{
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
     const dialog=document.querySelector('#star-fair');
     const bad=[];
     if(dialog.scrollHeight>dialog.clientHeight+1||dialog.scrollWidth>dialog.clientWidth+1)bad.push('overflow');
     for(const b of dialog.querySelectorAll('button')){
      if(!b.offsetWidth)continue;
      const r=b.getBoundingClientRect();
      if(r.width<43.9||r.height<43.9||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(b.textContent);
     }
     return bad;
    });
    assert.deepEqual(issues,[],width+'×'+height+' '+issues);
   }
  };
  const boss='#play [data-fair=boss]',daily='#play [data-fair=daily]',board='#star-fair[open] .festival-board';
  const open=async sel=>{await page.tap(sel);await page.waitForSelector(board);};
  const close=async()=>{await page.tap('#star-close');await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);};
  const turn=async()=>{
   await page.tap('#star-body .gold-btn');
   const pair=await page.locator('.festival-board .suggest').evaluateAll(items=>items.map(e=>e.dataset.puzzleIndex));
   assert.equal(pair.length,2);
   for(const i of pair)await page.tap('.festival-board [data-puzzle-index="'+i+'"]');
  };
  const snapshot=()=>page.evaluate(()=>[
   document.querySelector('.fair-count').innerText,
   Array.from(document.querySelectorAll('.festival-board button'),b=>[b.getAttribute('aria-label'),b.className,b.disabled])
  ]);
  const profile=()=>page.evaluate(async()=>(await (await fetch('/api/profile')).json()).member.value.fair);

  await page.goto(origin+'/?lang=ko');
  await page.tap('#open-register');
  await page.fill('#user','이벤트연결검사');
  await page.fill('#pass','test-round-165');
  await page.tap('[value=register]');await page.tap('#join-accept');
  await page.waitForFunction(()=>window.runway?.value.routine);
  await page.tap('#rp-dock [href="#play"]');
  await page.tap('#play [data-art=events]');
  await open(boss);
  for(let i=0;i<3;i++)await turn();
  const progress=await snapshot();
  assert.match(progress[0],/5수/);
  const draft=await page.evaluate(()=>localStorage.getItem('fair-round-v1'));
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('#play [data-boss-note]')?.innerText.includes('이어하기'));
  await shot('fair-resume');
  await open(boss);
  assert.deepEqual(await snapshot(),progress);
  await shot('fair-restored');
  await page.tap('#star-close');
  await page.tap('#fair-exit button:last-child');
  await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
  assert.equal(await page.evaluate(()=>localStorage.getItem('fair-round-v1')),null);
  await page.goBack();
  await page.waitForSelector('#play:not(.events-only) [data-art=events]');
  await page.goBack();
  await page.waitForSelector('#home:not([hidden])');
  await page.tap('#rp-dock [href="#play"]');
  const rejected=await page.evaluate(async raw=>{
   const {savedRound}=await import('./fair-session.mjs'),{currentFair}=await import('./fair-core.mjs');
   const valid=JSON.parse(raw),f=currentFair(runway.value);
   return [{owner:'different'},{key:valid.key-100},{serial:valid.serial+1},{path:[[1,36]]}].every(change=>{
    localStorage.setItem('fair-round-v1',JSON.stringify({...valid,...change}));
    return !savedRound(f)&&!localStorage.getItem('fair-round-v1');
   });
  },draft);
  assert(rejected);

  await open(daily);
  for(let i=0;i<9;i++)await turn();
  await page.context().setOffline(true);
  await turn();
  const retry='#star-fair[open] [data-fair-retry]:enabled';
  await page.waitForSelector(retry);
  await shot('fair-offline');
  await close();
  await page.tap('#play [data-art=events]');
  await page.tap(boss);
  await page.waitForSelector(retry);
  assert.equal(await page.innerText('#star-title'),'오늘의 퍼즐');
  assert.equal(await page.locator(board).count(),0);
  await fits();await shot('fair-pending');
  assert.equal(await page.evaluate(()=>runway.rewardCount()),1);
  assert(!attempts.includes('boss'));
  await page.route('**/api/wallet',route=>route.request().postDataJSON().action==='saveFair'?route.abort('internetdisconnected'):route.continue());
  await page.context().setOffline(false);
  await page.reload();
  await page.waitForFunction(()=>window.runway?.pendingFair?.()?.mode==='daily');
  await page.tap(boss);
  await page.waitForSelector(retry);
  assert.equal(await page.locator(board).count(),0);
  await page.unroute('**/api/wallet');
  await page.tap(retry);
  await page.waitForFunction(()=>document.querySelector('#star-status').textContent.includes('+20 P'));
  assert.equal(await page.evaluate(()=>runway.rewardCount()),0);
  await shot('fair-settled');
  const dailyDone=await profile();
  assert.equal(dailyDone.serial,1);assert.equal(dailyDone.credit,20);assert(dailyDone.daily>0);
  await open('.fair-notice .gold-btn');
  for(let i=0;i<8;i++)await turn();
  await page.waitForSelector('.fair-finished .gold-btn');
  const damage=Number((await page.innerText('.fair-alert')).match(/피해 (\d+)/)[1]);
  assert(damage>0);assert.equal(attempts.filter(mode=>mode==='boss').length,1);
  await shot('fair-boss-done');
  await page.reload();await page.waitForSelector(boss);
  const saved=await profile();
  assert.equal(saved.damage,damage);assert.equal(saved.serial,2);assert.equal(saved.credit,20);
  assert.equal(saved.daily,dailyDone.daily);
  for(let i=0;i<12&&(await profile()).damage<100;i++){
   await open(boss);
   for(let j=0;j<8&&await page.locator(board).count();j++)await turn();
   await page.waitForSelector('.fair-finished .gold-btn');
   await close();
  }
  const won=await profile();
  assert.equal(won.damage,100);assert.equal(won.credit,100);
  await page.tap(boss);
  await page.waitForSelector('#star-body.fair-notice');
  assert.match(await page.innerText('#star-body'),/다음 보스/);
  await fits();await shot('fair-defeated');
  await page.tap('#star-body.fair-notice .gold-btn');
  await page.waitForURL(url=>url.hash==='#hub?tab=history');
  const list=page.locator('#hub .history-panel .record-list');
  await list.getByText('주간 보스',{exact:true}).first().waitFor();
  await list.getByText('오늘의 퍼즐',{exact:true}).waitFor();
  await shot('fair-history');
  assert.deepEqual(await profile(),won);

  // A connection can fail AFTER the grant too. Abort only the response,
  // then prove that an advanced server serial never pays out a second time.
  await page.tap('#rp-dock [href="#play"]');
  await page.tap('#play [data-art=events]');
  await open('#play [data-fair=season]');
  let dropped=false;
  await page.route('**/api/wallet',async route=>{
   if(dropped||route.request().postDataJSON().action!=='saveFair')return route.continue();
   const response=await route.fetch();
   assert((await response.json()).ok);
   dropped=true;
   return route.abort('internetdisconnected');
  });
  for(let i=0;i<10&&await page.locator(board).count();i++)await turn();
  await page.waitForSelector(retry);
  assert(dropped);
  const granted=await profile();
  assert.equal(granted.serial,won.serial+1);
  await page.tap(retry);
  await page.waitForFunction(()=>!runway.pendingFair()&&document.querySelector('#star-title').textContent==='이벤트 기록 확인');
  assert.equal(attempts.filter(mode=>mode==='season').length,2);
  assert.deepEqual(await page.evaluate(()=>runway.value.fair),granted);
  assert.deepEqual(await profile(),granted);
  await page.tap('#star-body.fair-notice .gold-btn');
  await list.getByText('계절 스테이지',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS valid resume, explicit quit, no stale round, offline lock, reload, retry, boss damage and victory record');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
