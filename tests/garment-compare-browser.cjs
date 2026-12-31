// Exercise the member UI without touching the trial website or a disk wallet.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const port=Number(process.env.COMPARE_PORT||29863),origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:568},reducedMotion:'reduce',locale:'ko-KR',timezoneId:'Asia/Seoul'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  p.setDefaultTimeout(10000);
  p.on('dialog',d=>d.accept());
  const tap=s=>p.locator(s).first().tap();
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,name+'.png')});};
  const view=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(160);};
  const wallet=()=>p.evaluate(()=>({equipped:runway.value.equipped,partner:runway.value.partner,owned:runway.value.owned,spent:runway.value.spent,dyes:runway.value.dyes,choices:runway.value.choices}));
  const go=async(item,lang='ko')=>{
   await p.goto(origin+'/?lang='+lang+'#avatar?item='+item);
   await p.waitForSelector('#avatar-stage canvas');
  };
  const compare='#garment-compare',rack='#rack-detail',info='#avatar-item-detail button[aria-haspopup=dialog]';
  const ready=async root=>{
   await p.waitForFunction(root=>document.querySelectorAll(root+' .compare-art canvas').length===2,root);
   const frames=await p.locator(root+' .compare-art canvas').evaluateAll(art=>art.map(el=>el.dataset.avatarFrame));
   assert.equal(frames[0],frames[1]);
  };
  const check=async(root,label)=>{
   await ready(root);await shot(label);
   const problems=await p.locator(root).evaluate(node=>{
    const issues=[];
    for(const el of [node,...node.querySelectorAll('.rack-content,.garment-comparison,.compare-side,button,select')]){
     const b=el.getBoundingClientRect();
     if(!b.height||!b.width)continue;
     if(el.scrollWidth>el.clientWidth+1)issues.push('width '+el.className);
     if(el.matches('button,select')&&(b.height<43.9||b.width<43.9||b.left<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5||b.top<-.5))issues.push('touch '+el.textContent);
     if(el.matches('dialog,.rack-content')&&el.scrollHeight>el.clientHeight+1)issues.push('height '+el.id);
    }
    return issues;
   });
   assert.deepEqual(problems,[],label);
  };
  const item=(root,slot)=>p.locator(root+' .compare-art [data-layer='+slot+']').evaluateAll(nodes=>nodes.map(n=>n.dataset.item));
  await p.goto(origin);
  await p.tap('#open-register');
  await p.fill('#user','compareUser');await p.fill('#pass','test-designs-74');
  await tap('[value=register]');await tap('#join-accept');await p.waitForSelector('#rp-gift');
  await p.waitForFunction(()=>window.runway?.value.routine);
  if(await p.locator('#first-skip').isVisible())await tap('#first-skip');
  const original=await wallet();
  for(const name of ['ice-crystal','deep-sea','prism-light']){
   await p.goto(origin+'/#avatar?book='+name);
   if(name==='ice-crystal')await p.reload();
   await p.waitForSelector('#lookbook .album-info canvas [data-item="'+name+'-top"]',{state:'attached'});
   await tap('.album-compare');
   await check(compare,'linked-'+name);
   assert.equal((await item(compare,'top'))[0],name+'-top');
   await p.selectOption('.compare-body','male');
   await check(compare,'linked-male-'+name);
   assert.equal((await item(compare,'top'))[0],'m-'+name+'-top');
   await p.selectOption('.compare-slot','bottom');
   await check(compare,'linked-male-pants-'+name);
   assert.equal((await item(compare,'bottom'))[0],'m-'+name+'-skirt');
   await p.keyboard.press('Escape');
   await tap('.album-close');
  }
  assert.deepEqual(await wallet(),original);
  // Deep links show the requested model and keep that choice local.
  for(const name of ['citrus-lane','brass-tower','night-sky','apple-pier','snow-lake','coral-reef','prism-workshop','kite-field']){
   await p.goto(origin+'/#avatar?book='+name+'&compare=male');
   if(name==='citrus-lane')await p.reload();
   await check(compare,'pair-'+name);
   assert.equal((await item(compare,'bottom'))[0],'m-'+name+'-skirt');
   assert.equal((await item(compare,'shoes'))[0],'m-'+name+'-shoe');
   await p.selectOption('.compare-slot','shoes');
   await check(compare,'pair-shoes-'+name);
   await tap(compare+' .compare-switch button:nth-child(2)');
   await check(compare,'pair-theme-'+name);
   assert.equal((await item(compare,'shoes'))[0],'m-'+name+'-shoe-theme');
   if(name==='citrus-lane')await p.keyboard.press('Escape');
   else await tap(compare+' header button');
   await p.waitForSelector(compare,{state:'detached'});
   assert.equal(await p.locator('dialog[open]').count(),0);
  }
  assert.deepEqual(await wallet(),original);
  // Compare women's base and theme designs at phone sizes. Looking at an
  // unowned long train or alternate shoe must not commit to either model.
  for(const [name,w,h] of [['ribbon-post',320,568],['night-sky',360,640],
    ['rose-silk',390,844],['meteor',430,932],['moon-bridge',667,315]]){
   await view(w,h);
   await p.goto(origin+'/#avatar?book='+name+'&compare=female');
   await check(compare,'women-'+name);
   for(const [slot,suffix] of [['bottom','skirt'],['shoes','shoe']]){
    await p.selectOption('.compare-slot',slot);
    await check(compare,'women-'+name+'-'+slot);
    assert.equal((await item(compare,slot))[0],name+'-'+suffix);
   }
   await tap(compare+' .compare-switch button:nth-child(2)');
   await check(compare,'women-theme-'+name);
   assert.equal((await item(compare,'shoes'))[0],name+'-shoe-theme');
   await tap(compare+' header button');
   await p.waitForSelector(compare,{state:'detached'});
  }
  assert.deepEqual(await wallet(),original);
  await view(320,568);
  await go('rose-silk-top');
  const initial=await wallet();
  await shot('shop');await tap(info);
  await check(rack,'shop-original');
  const first=await item(rack,'top');
  assert.equal(first[0],'rose-silk-top');assert(initial.owned.includes(first[1]));
  await tap(rack+' .compare-switch button:nth-child(2)');
  for(const [w,h] of [[320,568],[360,640],[390,844],[667,315]]){
   await view(w,h);await check(rack,'shop-theme-'+w);
   assert.equal((await item(rack,'top'))[0],'rose-silk-top-theme');
  }
  await tap(rack+' .sheet-head button');
  assert.deepEqual(await wallet(),initial);
  await p.waitForSelector('#avatar-stage canvas [data-item="rose-silk-top"]',{state:'attached'});
  await view(320,568);
  await tap('#lookbook-open');await tap('.album-row');
  await tap('.album-designs button:nth-child(2)');await p.waitForSelector('.album-info canvas');
  await shot('album-theme');
  await tap('.album-compare');await check(compare,'album-comparison');
  await p.selectOption('.compare-slot','shoes');
  await check(compare,'album-shoes');
  await p.keyboard.press('Escape');await p.waitForSelector('#garment-compare',{state:'hidden'});
  assert(await p.locator('#lookbook').isVisible());
  await tap('.album-close');
  assert.deepEqual(await wallet(),initial);
  // Earn the shoe without manually granting a test item.
  await p.evaluate(async()=>{
   const {claimAvatarGame}=await import('/avatar-store.mjs');
   const {saveJourney}=await import('/journey-saves.mjs');
   const {bestHint,applyMove,createCampaignPuzzle}=await import('/puzzle-core.mjs');
   for(const id of [1,2]){
    let state=createCampaignPuzzle(id);
    while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
    if(!saveJourney({state,undo:null,restart:null}))throw Error('save '+id);
    if(!(await claimAvatarGame({kind:'journey',state})).ok)throw Error('setup '+id);
   }
  });
  await go('citrus-lane-shoe&choose=1&fromStage=2');
  await p.waitForSelector('#reward-choice canvas[data-body=male]');
  const unclaimed=await wallet();
  await tap('[data-piece="m-citrus-lane-shoe"]');
  await tap('input[name=choice-design][value="1"]');await shot('reward');
  await tap('.choice-compare');
  await check(compare,'reward-male');
  assert.equal((await item(compare,'shoes'))[0],'m-citrus-lane-shoe-theme');
  await p.selectOption('.compare-body','female');
  await check(compare,'reward-female');
  assert.equal((await item(compare,'shoes'))[0],'citrus-lane-shoe-theme');
  await view(390,844);await check(compare,'reward-390');
  await tap(compare+' .compare-switch:last-child button:nth-child(2)');
  await check(compare,'reward-full-390');
  await tap(compare+' .compare-switch:last-child button:first-child');
  await view(667,315);await check(compare,'reward-landscape');
  await tap(compare+' header button');
  assert.equal(await p.locator('[data-piece="m-citrus-lane-shoe"]').getAttribute('aria-pressed'),'true');
  assert.deepEqual(await wallet(),unclaimed);
  await tap('.choice-confirm');
  await p.waitForSelector('#confirm-prize[open]');
  assert.match(await p.innerText('#confirm-prize'),/남성복/);
  assert.deepEqual(await wallet(),unclaimed);
  await tap('#accept-prize');
  await p.waitForFunction(()=>runway.value.owned.includes('m-citrus-lane-shoe'));
  assert.deepEqual((await wallet()).equipped,initial.equipped);
  assert(!(await wallet()).owned.includes('citrus-lane-shoe'));
  await view(320,568);await go('top-coast','en');await tap(info);
  await check(rack,'english-shop');
  assert.doesNotMatch(await p.locator(rack+' .garment-comparison').innerText(),/[가-힣]/);
  await tap(rack+' .sheet-head button');
  await tap('#lookbook-open');await tap('.album-row');await tap('.album-compare');
  await check(compare,'english-set');
  assert.doesNotMatch(await p.locator(compare).innerText(),/[가-힣]/);
  await tap(compare+' header button');
  await view(390,844);
  await tap('.album-apply');await tap(info);
  await check(rack,'english-bundle');
  await p.selectOption('.compare-slot','top');
  await check(rack,'english-bundle-top');
  assert.deepEqual(errors,[]);
  console.log('PASS same-scale shop, set, reward and owned look comparison, rotation, no unwanted purchase or claim, Korean/English');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
