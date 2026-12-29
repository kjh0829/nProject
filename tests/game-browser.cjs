// One in-memory member. Exercise the same swaps before and after a reload.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const {createCampaignPuzzle,bestHint,applyMove,legalMoves}=await import('../docs/puzzle-core.mjs');
 const {order}=await import('../docs/campaign.mjs');
 const origin='http://127.0.0.1:37935';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.on('error',no).listen(37935,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:812},reducedMotion:'reduce',locale:'ko-KR'});
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  p.on('dialog',d=>d.accept());
  p.setDefaultTimeout(10000);
  const shot=async tag=>{if(process.env.GAME_OUTPUT)await p.screenshot({path:process.env.GAME_OUTPUT+'/'+tag+'.png'})};
  let visit=0;
  const go=async hash=>{
   // Hydrate server progress after the verified setup claims.
   await p.goto(origin+'/?lang=ko&visit='+(++visit)+'#'+hash);
   await p.waitForSelector('#rp-gift',{state:'attached'});
  };
  // Increase the rendered text, including labels that use explicit px sizes.
  async function largerControls(selector){
   const controls=p.locator(selector);
   const sizes=await controls.evaluateAll(nodes=>nodes.map(e=>parseFloat(getComputedStyle(e).fontSize)));
   assert(sizes.length);
   await controls.evaluateAll((nodes,sizes)=>nodes.forEach((e,i)=>e.style.setProperty('font-size',sizes[i]*1.3+'px','important')),sizes);
   for(const control of await controls.all()){
    await control.tap({trial:true});
    assert(await control.evaluate(e=>e.scrollWidth<=e.clientWidth+1),await control.innerText());
   }
  }
  const ready=async()=>p.waitForSelector('#puzzle-hint:enabled');
  const turn=async pair=>{
   for(const i of pair)await p.tap('[data-puzzle-index="'+i+'"]');
  };
  const finish=async(id,hints=false)=>{
   let s=createCampaignPuzzle(id);
   while(s.status==='playing'){
    await ready();
    if(hints&&s.turns.length<2)await p.tap('#puzzle-hint');
    const pair=bestHint(s).pair;
    await turn(pair);
    s=applyMove(s,...pair).state;
   }
   await p.waitForSelector('.round-sheet[open] #round-payment[data-status=paid]');
  };
  const advance=async until=>p.evaluate(async until=>{
   const {claimAvatarGame}=await import('/avatar-store.mjs');
   const {order}=await import('/campaign.mjs');
   const {bestHint,applyMove,createCampaignPuzzle}=await import('/puzzle-core.mjs');
   for(const level of order.slice(0,until)){
    if(runway.records[level])continue;
    let state=createCampaignPuzzle(level);
    while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
    if(!(await claimAvatarGame({kind:'journey',state})).ok)throw Error('setup '+level);
   }
  },until);
  await p.goto(origin);
  await p.fill('#user','모바일회원');await p.fill('#pass','test-game-2026');
  await p.tap('[value=register]');await p.waitForSelector('#rp-gift');
  await p.waitForFunction(()=>window.runway?.value.routine);
  if(await p.locator('#first-skip').isVisible())await p.tap('#first-skip');
  await go('challenge?journey=1');await finish(1);
  const summary=p.locator('.round-details summary');
  assert.match(await summary.innerText(),/귤빛 슈즈.*별 2개/);
  for(const [width,height] of [[320,568],[375,812],[390,844],[430,932],[667,315]]){
   await p.setViewportSize({width,height});
   await p.waitForTimeout(180);
   assert(await p.locator('.round-sheet').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1),'result '+width);
  }
  await p.setViewportSize({width:320,height:568});
  await largerControls('#puzzle-next,#puzzle-retry,.round-details summary');
  await p.setViewportSize({width:375,height:812});
  await summary.tap();
  await p.tap('#result-prize');
  await p.waitForSelector('#avatar .avatar-item');
  assert.match(await p.locator('#rp-dock a').nth(1).innerText(),/다음 2/);
  await p.locator('#rp-dock a').nth(1).tap();
  await ready();
  // The review's stage 2 path has no winning last move.
  for(let attempt=1;attempt<=2;attempt++){
   let s=createCampaignPuzzle(2),seed=2*65536+5;
   while(s.status==='playing'){
    await ready();
    const moves=legalMoves(s.board);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const pair=moves[Math.floor(seed/2**32*moves.length)];
    await turn(pair);
    s=applyMove(s,...pair).state;
   }
   await p.waitForSelector('.round-sheet[open] #puzzle-retry.primary');
   assert.match(await p.locator('#puzzle-result-undo').innerText(),/연습/);
   if(attempt===2){
    assert.match(await summary.innerText(),/힌트로 재도전/);
    await shot('retry2');
    await summary.tap();
    await p.waitForSelector('.star-help:visible');
    await summary.tap();
   }
   await p.tap('#puzzle-retry');
   await p.waitForSelector('.round-sheet',{state:'hidden'});
  }
  await finish(2);
  assert.match(await summary.innerText(),/귤빛 슈즈.*받기/);
  await p.waitForTimeout(350);
  await shot('prize2');
  await summary.tap();
  await p.tap('.avatar-reward-offer.just-unlocked');
  await p.waitForSelector('#reward-choice[open]');
  const shoe=p.locator('#reward-choice .choice-row button').first();
  const id=await shoe.getAttribute('data-piece');
  assert(!await p.evaluate(id=>runway.value.owned.includes(id),id));
  await shoe.tap();await p.tap('#reward-choice .choice-confirm');
  await p.waitForFunction(id=>runway.value.owned.includes(id),id);
  assert.notEqual(await p.evaluate(()=>runway.value.equipped.shoes),id);
  await p.waitForSelector('#reward-choice',{state:'hidden'});
  assert.match(await p.locator('#rp-dock a').nth(1).innerText(),/다음 3/);
  await advance(5);
  await go('challenge?journey=6');await finish(6,true);
  assert.equal(await p.locator('#puzzle-stars').getAttribute('aria-label'),'별 2개');
  await p.goto(origin+'/#journey');
  await p.reload();await p.waitForSelector('#journey-progress');
  assert.equal(await p.evaluate(()=>runway.records[6].stars),2);
  assert.match(await p.locator('#journey-progress').innerText(),/지역 별 2\/15/);
  await p.waitForFunction(()=>window.runway.summary?.level>1);
  assert.equal(await p.locator('#rp-stars').textContent(),'0');
  await p.waitForTimeout(380);
  await shot('map');
  await go('hub?tab=rewards&view=week');
  await p.waitForSelector('.count-rule');
  assert.match(await p.locator('.count-rule').innerText(),/첫 성공/);
  await go('hub?tab=history&view=stars');
  await p.waitForSelector('#hub a[href*="view=ranks"]');
  assert.match(await p.locator('#rp-stars').getAttribute('aria-label'),/별 토큰/);
  await advance(26);
  for(const [n,selector] of [[25,'.gift-path .delivery-exit'],[27,'.phase-weak']]){
   const id=order[n-1];
   await go('challenge?journey='+id);
   let state=createCampaignPuzzle(id);
   while(state.status==='playing'){
    await ready();
    if(await p.locator(selector).count())break;
    const pair=bestHint(state).pair;
    await turn(pair);
    state=applyMove(state,...pair).state;
   }
   assert(await p.locator(selector).count(),'stage '+n);
   await p.waitForTimeout(750);
   const notice=p.locator('#puzzle-live');
   await notice.waitFor({state:'visible'});
   assert.match(await notice.innerText(),n===25?/출구/:/약점/);
   // Danger and the phase change may be visible at the same time.
   assert.equal(await notice.evaluate(e=>getComputedStyle(e).color),'rgb(51, 35, 67)');
   await shot('stage'+n);
  }
  await p.setViewportSize({width:320,height:568});
  await p.goto(origin+'/?lang=en&play=1#challenge?journey=1&retry=1');
  await finish(1);
  assert.equal(await p.locator('#round-payment').innerText(),'Already paid');
  assert(!/[가-힣]/.test(await p.locator('.round-sheet').innerText()),await p.locator('.round-sheet').innerText());
  await largerControls('#puzzle-next,#puzzle-retry,.round-details summary');
  await shot('enReplay');
  await p.goto(origin+'/?lang=en#avatar?view=shop');
  await p.waitForSelector('.avatar-item');
  assert(!/[가-힣]/.test(await p.locator('.avatar-tabs').innerText()));
  await shot('shopEnglish');
  const fullName=await p.locator('.avatar-item strong').first().textContent();
  await p.locator('.avatar-item').first().tap();
  await p.locator('#avatar-item-detail button[aria-haspopup=dialog]').first().tap();
  await p.waitForSelector('#rack-detail[open]');
  assert((await p.locator('#avatar-item-name').innerText()).includes(fullName));
  await largerControls('#rack-detail .sheet-head button:visible');
  await p.tap('#rack-detail .sheet-head button');
  await p.goto(origin+'/?lang=en#home');await p.waitForSelector('#sale-link');
  assert(!/[가-힣]/.test(await p.locator('.rp-shortcuts').innerText()));
  await p.tap('#rp-dock a[href*=social]');
  await p.waitForSelector('.contest-draft');
  assert.match(await p.locator('.contest-draft').innerText(),/Your outfit preview/);
  await largerControls('.contest-draft a:visible,#rp-dock a');
  assert.deepEqual(errors,[]);
  console.log('PASS region rewards, stage return, hint persistence, missions, tokens, stage 25 and 27, English plaza');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
