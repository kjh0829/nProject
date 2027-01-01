// Real touch events and a delayed acknowledgement, confined to this process.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const {createCampaignPuzzle,bestHint,applyMove}=await import('../docs/puzzle-core.mjs');
 const port=Number(process.env.RESUME_WARDROBE_PORT||29621),origin='http://127.0.0.1:'+port;
 const server=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>server.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:393,height:648},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  const errors=[];
  p.setDefaultTimeout(10000);
  p.on('dialog',d=>d.accept());
  p.on('pageerror',e=>errors.push(e.message));
  const tap=selector=>p.locator(selector).first().tap();
  const shot=async name=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'resume-'+name+'.png')});
  };
  const focus=q=>p.waitForFunction(s=>document.activeElement===document.querySelector(s),q);
  const settled=()=>p.waitForFunction(()=>!history.state?.runwayDialog);
  const back=async(dialog,opener)=>{
   await p.waitForSelector(dialog+'[open]');
   const url=p.url();
   await p.goBack();
   await p.waitForSelector(dialog+'[open]',{state:'hidden'});
   assert.equal(p.url(),url,dialog);
   await focus(opener);
  };
  await p.goto(origin+'/?lang=ko');
  await p.tap('#open-register');
  await p.fill('#user','코디검사');
  await p.fill('#pass','wardrobe-session-161');
  await tap('[value=register]');await tap('#join-accept');await tap('#first-skip');
  await p.waitForFunction(()=>window.runway?.value&&!runway.value.welcomeLook);
  await tap('#rp-dock [href="#avatar"]');
  await p.waitForSelector('.avatar-item:enabled');
  await tap('[data-avatar-tab=shop]');await tap('[data-avatar-slot=top]');
  await tap('[data-avatar-item=top-mint]');
  const selection='.avatar-item.selected[data-avatar-item=top-mint]';
  for(const [opener,dialog] of [['#filter-toggle','#rack-filters'],['#avatar-item-detail button[aria-haspopup]','#rack-detail'],
    ['#rack-studio-open','#rack-studio'],['#mix-random','#mix-room'],['#avatar-zoom','#avatar-zoom-dialog'],['#lookbook-open','#lookbook']]){
   await tap(opener);
   await back(dialog,opener);
   assert(await p.isVisible(selection),dialog);
   await settled();
  }
  await shot('selection');
  await tap('#lookbook-open');await tap('.album-row');await tap('.album-compare');
  await back('#garment-compare','.album-compare');
  await back('#lookbook','#lookbook-open');
  await tap('#mix-dye');await tap('.mix-parts [data-part=top]');await tap('.mix-swatches [aria-label=체리]');
  const reset='.mix-actions>[aria-expanded]';
  await tap(reset);await p.goBack();await focus(reset);
  assert.equal(await p.getAttribute(reset,'aria-expanded'),'false');
  assert.equal(await p.getAttribute('[aria-label=체리]','aria-pressed'),'true');
  await shot('reset-back');
  await tap(reset);await p.keyboard.press('Escape');await focus(reset);
  await back('#mix-room','#mix-dye');
  assert.equal(await p.evaluate(()=>runway.value.dyes?.top),undefined);

  // Shop try-on colors must not start a wallet request. Leave the fitting
  // before exercising the model-wide save and delayed acknowledgement.
  await tap('#mix-dye');await tap('.mix-swatches [aria-label=체리]');
  assert.equal(await p.locator('.mix-global').count(),0);
  await tap('#mix-room .mix-primary:enabled');await settled();
  assert.equal(await p.evaluate(()=>runway.value.dyes?.top),undefined);
  await tap('#avatar-preview-cancel');
  // Keep the first response in transit while a second editor opens.
  let release,confirmed,calls=0;
  const untilRelease=new Promise(done=>release=done);
  const firstSaved=new Promise(done=>confirmed=done);
  await p.route('**/api/wallet',async route=>{
   if(route.request().postDataJSON().action!=='setDyes'||++calls>1)return route.continue();
   const response=await route.fetch();
   confirmed();await untilRelease;
   await route.fulfill({response});
  });
  await tap('#mix-dye');await tap('.mix-parts [data-part=eyes]');await tap('.mix-swatches [value="8"]');
  await tap('.mix-parts [data-part=top]');await tap('.mix-swatches [aria-label=체리]');
  await tap('.mix-global:enabled');await tap('#mix-confirm [value=ok]');
  try{
   await firstSaved;
   assert.match(await p.innerText('.mix-primary'),/저장 중/);
   assert(await p.isDisabled('.mix-primary'));
   await shot('saving');
   await tap('#mix-room .mix-head button');await settled();
   await tap('#mix-dye');await tap('.mix-parts [data-part=eyes]');
   assert.equal(await p.getAttribute('.mix-swatches [value="8"]','aria-pressed'),'true');
   await tap('.mix-parts [data-part=top]');
   await tap('.mix-swatches [aria-label=라일락]');
  }finally{release();}
  await p.waitForFunction(()=>runway.value.dyes?.top===5);
  assert(await p.isVisible('#mix-room[open]'));
  assert.equal(await p.getAttribute('[aria-label=라일락]','aria-pressed'),'true');
  await shot('second');
  await tap('.mix-global:enabled');await tap('#mix-confirm [value=ok]');
  await p.waitForFunction(()=>runway.value.dyes?.top===6);
  await settled();assert.equal(calls,2);
  await p.reload();await p.waitForSelector('.avatar-item:enabled');
  assert.equal(await p.evaluate(()=>runway.value.dyes.top),6);
  assert.equal(await p.evaluate(()=>runway.value.dyes.eyes),8);
  await tap('#rp-dock [href="#home"]');await tap('#home-prize');await tap('#mix-random');
  const note=await p.innerText('.mix-note');
  assert.match(note,/별 5개로 획득/);assert(!note.includes('0 P'));
  await shot('reward');
  await back('#mix-room','#mix-random');

  // A reload dismisses the native dialogs. The next Back leaves the
  // current page once, including when two transient sheets were open.
  await tap('#lookbook-open');await tap('.album-row');await tap('.album-compare');
  await p.waitForSelector('#garment-compare[open]');
  await p.reload();await p.waitForSelector('.avatar-item:enabled');
  await settled();assert.match(p.url(),/#avatar/);
  await p.goBack();await p.waitForFunction(()=>document.body.dataset.view==='home');

  // Native Back and the X both dismiss a completed stage without leaving it.
  await p.goto(origin+'/?lang=ko#challenge?journey=1');
  let state=createCampaignPuzzle(1);
  while(state.status==='playing'){
   await p.waitForSelector('#puzzle-hint:enabled');
   const pair=bestHint(state).pair;
   for(const i of pair)await tap('#puzzle-board [data-puzzle-index="'+i+'"]');
   state=applyMove(state,...pair).state;
  }
  await p.waitForSelector('.round-sheet[open] #round-payment[data-status=paid]');
  await tap('.round-details summary');
  await back('.round-sheet','#puzzle-reopen-result');
  await shot('result-back');
  await tap('#puzzle-reopen-result');await tap('.result-dismiss');await settled();
  await tap('#puzzle-reopen-result');await tap('#puzzle-next');
  await p.waitForURL(/#challenge\?journey=2$/);
  await p.goBack();await p.waitForURL(/#challenge\?journey=1$/);
  assert.deepEqual(errors,[]);
  console.log('PASS six modal triggers, nested Back, delayed dye save, reward price, stage result');
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
