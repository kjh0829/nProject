// Run only against the in-memory server below. Never spend a member's game moves.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const {createCampaignPuzzle,bestHint,applyMove}=await import('../docs/puzzle-core.mjs');
 const port=29511,origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 const safari=process.env.BROWSER==='webkit';
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await (safari?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const page=await browser.newPage({viewport:{width:393,height:648},isMobile:true,hasTouch:true,locale:'ko-KR',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(20000);
  await page.goto(origin+'/?lang=ko');
  await page.tap('#open-register');
  await page.fill('#user','터치검사');
  await page.fill('#pass','test-gesture-2026');
  await page.tap('[value=register]');await page.tap('#join-accept');
  await page.waitForFunction(()=>window.runway?.summary?.level>0);
  await page.tap('#rp-dock a[href="#play"]');
  const size=async(width,height)=>{
   await page.setViewportSize({width,height});
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  };
  async function visible(selector,min=44){
   const buttons=page.locator(selector);
   assert(await buttons.count(),selector);
   const bad=await buttons.evaluateAll((items,min)=>items.filter(e=>{
    const r=e.getBoundingClientRect();
    return r.width<43.9||r.height<min-.1||r.top<0||r.left<0||r.bottom>innerHeight+1||r.right>innerWidth+1||
     ![.15,.5,.85].every(x=>[.15,.5,.85].every(y=>e.contains(document.elementFromPoint(r.left+x*r.width,r.top+y*r.height))));
   }).map(e=>e.id||e.innerText||e.className),min);
   assert.deepEqual(bad,[],selector+' '+JSON.stringify(page.viewportSize())+' '+bad.join(','));
  }
  async function fits(selector){
   assert(await page.locator(selector).evaluate(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1),selector+' '+JSON.stringify(page.viewportSize()));
  }
  const boss='#play [data-fair=boss]';
  await page.tap('#play [data-art=events]');
  await page.tap(boss);
  await page.waitForSelector('#star-fair[open] .festival-board button');
  await size(667,315);
  await visible('.festival-board button,#star-close,.star-back');
  await visible('#star-body .gold-btn',48);
  await size(393,648);
  const tile=i=>'.festival-board [data-puzzle-index="'+i+'"]';
  const count=()=>page.innerText('.fair-count b:last-child');
  const hint=async()=>{
   await page.tap('#star-body .gold-btn');
   const pair=await page.locator('.festival-board .suggest').evaluateAll(items=>items.map(e=>+e.dataset.puzzleIndex));
   assert.equal(pair.length,2);
   return pair;
  };
  const start=await count();
  assert.equal(start,'8수');
  const pair=await hint();
  const [a,b]=await Promise.all(pair.map(i=>page.locator(tile(i)).boundingBox()));
  const horizontal=pair[1]-pair[0]===1;
  const pos=d=>({x:Math.round((a.x+b.x+a.width)/2+(horizontal?d:0)),y:Math.round((a.y+b.y+a.height)/2+(horizontal?0:d))});
  const cdp=safari?null:await page.context().newCDPSession(page);
  async function seam(px){
   const from=pos(-px/2),to=pos(px/2);
   if(cdp){
    for(const [type,touchPoints] of [['touchStart',[from]],['touchMove',[to]],['touchEnd',[]]]){
     await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    }
   }else{
    const board=page.locator('.festival-board');
    for(const [type,pt] of [['pointerdown',from],['pointermove',to],['pointerup',to]]){
     await board.dispatchEvent(type,{pointerId:7,pointerType:'touch',isPrimary:true,button:0,clientX:pt.x,clientY:pt.y});
    }
   }
  }
  for(const selected of [false,true]){
   if(selected)await page.tap(tile(pair[1]));
   for(const px of [2,4,6,8]){
    await seam(px);
    assert.equal(await count(),start,'drift '+px);
    assert.equal(await page.locator('.festival-board .selected').count(),Number(selected));
   }
  }
  await seam(12);
  await page.waitForFunction(()=>document.querySelector('.fair-count b:last-child').innerText==='7수');
  const after=await page.innerText('.fair-count');
  for(const exit of ['#star-close','.star-back','Escape','Back']){
   if(exit==='Escape')await page.keyboard.press('Escape');
   else if(exit==='Back')await page.goBack();
   else await page.tap(exit);
   await page.waitForSelector('#fair-exit[open]');
   await visible('#fair-exit button',48);
   assert.match(await page.innerText('#fair-exit .fair-resume'),/7수/);
   await page.tap('#fair-exit .fair-resume');
   assert.equal(await page.innerText('.fair-count'),after);
  }
  for(const i of await hint())await page.tap(tile(i));
  assert.equal(await count(),'6수');
  await page.tap('#star-close');
  await page.tap('#fair-exit button:last-child');
  await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
  await page.tap(boss);
  await page.waitForSelector('.festival-board');
  assert.equal(await count(),start);
  await page.tap('#star-close');
  await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);

  await page.goto(origin+'/?lang=ko#challenge?journey=1');
  await page.waitForSelector('#puzzle-hint:enabled');
  for(const dims of [[320,568],[360,640],[390,844],[667,315],[844,390]]){
   await size(...dims);
   await visible('#puzzle-settings summary,#puzzle-hint,#puzzle-undo',48);
   await page.tap('#puzzle-settings summary');
   await page.waitForSelector('#play-menu[open]');
   await fits('#play-menu');
   await visible('#puzzle-restart,#puzzle-music,#puzzle-sound,#play-help summary,.profile-shortcut,#puzzle-stages a',48);
   await page.tap('#play-menu .sheet-head button');
   await page.waitForFunction(()=>!history.state?.runwayDialog);
  }
  await size(393,648);
  const settings=page.locator('#puzzle-settings summary');
  await settings.press('Enter');
  await page.waitForSelector('#play-menu[open]');
  await page.tap('#play-help summary');
  await page.waitForSelector('#play-help[open]');
  await page.goBack();
  await page.waitForSelector('#play-menu[open]',{state:'hidden'});
  assert.equal(new URL(page.url()).hash,'#challenge?journey=1');
  await page.waitForFunction(()=>document.activeElement===document.querySelector('#puzzle-settings summary'));

  // A keyboard tap must not be suppressed by the drag handler's click guard.
  const initial=createCampaignPuzzle(1),first=bestHint(initial).pair;
  const boardTile=i=>page.locator('#puzzle-board [data-puzzle-index="'+i+'"]');
  for(const i of first)await boardTile(i).press('Enter');
  let s=applyMove(initial,...first).state;
  await page.waitForSelector('#puzzle-undo:enabled');
  const before=await page.innerText('#puzzle-score');
  await settings.tap();
  await page.tap('#puzzle-restart');
  await page.waitForFunction(()=>!history.state?.runwayDialog);
  await page.tap('#puzzle-cancel-restart');
  assert.equal(await page.innerText('#puzzle-score'),before);
  assert.equal(await page.innerText('#puzzle-moves'),String(s.moves));
  while(s.status==='playing'){
   await page.waitForSelector('#puzzle-hint:enabled');
   const move=bestHint(s).pair;
   for(const i of move)await page.tap('#puzzle-board [data-puzzle-index="'+i+'"]');
   s=applyMove(s,...move).state;
  }
  await page.waitForSelector('.round-sheet[open] #round-payment[data-status=paid]');
  await fits('.round-sheet');
  await page.tap('.round-details summary');
  await page.waitForSelector('#puzzle-result.show-details');
  await fits('.round-sheet');
  for(const dims of [[320,568],[393,648],[667,315]]){
   await size(...dims);
   await visible('#puzzle-next,#puzzle-retry,#puzzle-share');
  }
  await page.tap('.round-details summary');
  await page.waitForSelector('.finish-stage #puzzle-result-title');
  await fits('.round-sheet');
  await page.tap('#puzzle-next');
  await page.waitForURL('**#challenge?journey=2');
  await page.goto(origin+'/?lang=ko#challenge?mode=score');
  await page.waitForSelector('#puzzle-hint:enabled');
  await page.tap('#puzzle-hint');
  const suggested=await page.locator('#puzzle-board .hinted').evaluateAll(tiles=>tiles.map(e=>e.dataset.puzzleIndex));
  assert.equal(suggested.length,2);
  for(const i of suggested)await boardTile(i).tap();
  await page.waitForSelector('#puzzle-undo:enabled');
  await settings.tap();
  await page.tap('#puzzle-new-round');
  await page.waitForSelector('.action-confirm[open]');
  await page.goBack();
  await page.waitForSelector('.action-confirm[open]',{state:'hidden'});
  assert(await page.isVisible('#play-menu[open]'));
  assert.equal(await page.innerText('#puzzle-moves'),'19');
  await page.tap('#puzzle-new-round');
  await page.tap('.action-confirm [value=ok]');
  await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
  assert.equal(await page.innerText('#puzzle-moves'),'20');
  assert.deepEqual(errors,[]);
  console.log('PASS touch boundaries, boss exit/cancel/back, mobile controls, settings and expanded rewards');
 }finally{await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
