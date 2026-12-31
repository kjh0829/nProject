// One in-memory member. Exercise the same swaps before and after a reload.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const {createCampaignPuzzle,bestHint,applyMove,legalMoves}=await import('../docs/puzzle-core.mjs');
 const {order}=await import('../docs/campaign.mjs');
 const origin='http://127.0.0.1:27935';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.on('error',no).listen(27935,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:812},reducedMotion:'reduce',locale:'ko-KR'});
  const errors=[];
  p.on('pageerror',err=>{console.error(err.message);errors.push(p.url()+' · '+err.message)});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  p.on('dialog',d=>d.accept());
  p.setDefaultTimeout(20000);
  const pending=new Set();
  p.on('request',request=>pending.add(request));
  for(const event of ['requestfinished','requestfailed'])p.on(event,request=>pending.delete(request));
  const shot=async tag=>{if(process.env.GAME_OUTPUT)await p.screenshot({path:process.env.GAME_OUTPUT+'/'+tag+'.png'})};
  let visit=0;
  // The map draws before the club read has hydrated the member summary.
  // Wait for that read before replacing its document, including the reload test.
  const memberReady=()=>p.waitForFunction(()=>window.runway?.summary?.level>0);
  // The map starts its wardrobe catalog requests independently of the
  // profile request. Verify the portrait before navigating or reloading.
  const mapReady=async()=>{
   await memberReady();
   await p.waitForSelector('#journey-map .map-player canvas');
  };
  const go=async hash=>{
   // Hydrate server progress after the verified setup claims.
   try{
    await p.goto(origin+'/?lang=ko&visit='+(++visit)+'#'+hash);
   }catch(error){
    console.error('Navigation from',new URL(p.url()).hash,'pending paths',[...pending].map(r=>new URL(r.url()).pathname));
    throw error;
   }
   await p.waitForSelector('#rp-gift',{state:'attached'});
   if(hash==='journey')await mapReady();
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
  const claimStages=async until=>p.evaluate(async until=>{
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
  const advance=async until=>{
   await claimStages(until);
   // These scripted wins bypass the result screen. Check that the last
   // club read has caught up before WebKit replaces the whole document.
   await p.waitForFunction(n=>window.runway.summary?.stats.clears===n,until);
  };
  await p.goto(origin);
  await p.tap('#open-register');
  await p.fill('#user','모바일회원');await p.fill('#pass','test-game-2026');
  await p.tap('[value=register]');await p.tap('#join-accept');await p.waitForSelector('#rp-gift');
  await p.waitForFunction(()=>window.runway?.value.routine);
  await memberReady();
  if(await p.locator('#first-skip').isVisible()){
   await p.tap('#first-skip');
   await p.waitForFunction(()=>window.runway.value.welcomeLook===false);
  }
  // A wide intrinsic SVG could consume the whole first column in the iOS member home.
  await p.waitForSelector('#home-prize');
  await p.waitForSelector('#home [data-home-avatar] canvas');
  for(const [width,height] of [[320,568],[390,844],[667,315],[393,648]]){
   await p.setViewportSize({width,height});
   const issues=await p.evaluate(async stress=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const cards=document.querySelectorAll('#home .home-target #home-prize');
    const badge=document.querySelector('#rp-gift [data-ready]');
    badge.hidden=false;badge.textContent='12';
    const bad=cards.length===1?[]:['missing outfit'];
    if(badge.getBoundingClientRect().right>innerWidth)bad.push('badge');
    const box=e=>e.getBoundingClientRect();
    for(const card of cards){
     const icon=card.querySelector('.sewn-sample'),title=card.querySelector('strong'),note=card.querySelector('small');
     if(stress){
      // Simulate the intrinsic contribution without changing the visible icon.
      icon.style.gridColumn='1';
      const probe=document.createElement('i');
      probe.style.cssText='grid-area:1/1/3/2;width:158px;visibility:hidden';
      card.append(probe);
     }
     const r=box(card),t=box(title);
     if(t.left<box(icon).right||t.height>26||box(note).bottom>t.top+1)bad.push(card.id+' label');
     for(const el of [icon,title,note,card.querySelector('b')]){
      const b=box(el);
      if(!b.width||b.left<r.left||b.right>r.right||b.top<r.top||b.bottom>r.bottom||el.scrollWidth>el.clientWidth+1)bad.push(card.id+' '+el.tagName);
     }
    }
    const stage=box(document.querySelector('#home .catwalk')),prize=box(document.querySelector('#home-prize'));
    const overlap=innerWidth>innerHeight?prize.left<stage.right-1:prize.top<stage.bottom-1;
    if(overlap||Math.abs(prize.width-box(document.querySelector(".home-target")).width)>1||stage.height<innerHeight*.3)bad.push('runway');
    if(document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1)bad.push('overflow');
    return bad;
   },width===393);
   assert.deepEqual(issues,[],'home target '+width+'×'+height+' '+issues.join(', '));
  }
  await p.setViewportSize({width:320,height:568});
  await go('journey');
  await p.waitForSelector('#journey-map .journey-node');
  assert(await p.locator('#journey-map').evaluate(map=>{
   const bounds=map.getBoundingClientRect(),nodes=map.querySelectorAll('.journey-node');
   return nodes.length===5&&[...nodes].every(node=>{
    const rect=node.getBoundingClientRect();
    return rect.top>=bounds.top-1&&rect.bottom<=bounds.bottom+1&&rect.width>=44;
   });
  }),'short route fits in the map');
  await shot('mapSmall');
  await p.setViewportSize({width:375,height:812});
  await go('challenge?journey=1');await finish(1);
  const summary=p.locator('.round-details summary');
  const preview=p.locator('.round-main #result-prize');
  assert.match(await preview.locator('small').innerText(),/첫 신발까지 별 2개/);
  assert.match(await preview.locator('strong').innerText(),/귤빛 슈즈/);
  assert.match(await preview.locator('b').innerText(),/지역 별 3\/5/);
  assert(await preview.evaluate(a=>a.getBoundingClientRect().bottom<=document.getElementById('puzzle-next').getBoundingClientRect().top));
  for(const [width,height] of [[320,568],[375,812],[390,844],[430,932],[667,315]]){
   await p.setViewportSize({width,height});
   await p.waitForTimeout(180);
   assert(await p.locator('.round-sheet').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1),'result '+width);
  }
  await p.setViewportSize({width:320,height:568});
  await largerControls('#puzzle-next,#puzzle-retry,.round-details summary');
  await p.setViewportSize({width:375,height:812});
  await summary.tap();
  assert.match(await p.innerText('#puzzle-result-copy'),/별 단추.*지역 별.*별 토큰/);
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
   await p.waitForSelector('.round-sheet[open] '+(attempt===1?'#puzzle-retry.primary':'.star-help.primary'));
   assert.match(await p.locator('#puzzle-result-undo').innerText(),/연습/);
   if(attempt===2){
    assert.match(await p.innerText('#round-missing'),/첫 지역은 별 제한이 없어요/);
    assert.match(await p.innerText('.star-help'),/힌트로 다시 도전/);
    assert(await p.locator('#puzzle-retry.secondary').isVisible());
    await shot('retry2');
    await summary.tap();
    await p.waitForSelector('.star-help:visible');
    await summary.tap();
   }
   await p.tap(attempt===1?'#puzzle-retry':'.star-help');
   await p.waitForSelector('.round-sheet',{state:'hidden'});
  }
  await finish(2);
  assert.match(await summary.innerText(),/귤빛 슈즈.*받기/);
  await p.waitForTimeout(350);
  await shot('prize2');
  await summary.tap();
  const detailHref=await p.locator('.avatar-reward-offer.just-unlocked').getAttribute('href');
  await summary.tap();
  const choose=p.locator('#round-choose');
  assert.equal(await choose.evaluate(el=>el.href),new URL(detailHref,p.url()).href);
  assert.match(await choose.innerText(),/신발 고르기/);
  // Opening and closing the details can move the action group back to its
  // placeholder. First shoes stay above it in both tap and reading order.
  assert(await choose.evaluate(el=>el.classList.contains('first-shoes')&&
   el.getBoundingClientRect().bottom<=document.getElementById('puzzle-next').getBoundingClientRect().top));
  const fits=selector=>p.locator(selector).evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1);
  for(const [width,height] of [[667,315],[320,568]]){
   await p.setViewportSize({width,height});
   await p.waitForTimeout(180);
   assert(await fits('.round-sheet'),'reward result '+width);
   await shot('shoeResult'+width);
  }
  await choose.tap();
  await p.waitForSelector('#reward-choice[open]');
  const shoe=p.locator('#reward-choice .choice-row button').first();
  const id=await shoe.getAttribute('data-piece');
  const confirm=p.locator('#reward-choice .choice-confirm');
  assert(await confirm.isDisabled());
  assert(await fits('#reward-choice'),'small reward choice');
  const artwork=()=>shoe.locator('canvas[data-body=female]').evaluate(el=>el.toDataURL());
  const original=await artwork();
  await shoe.tap();
  assert.match(await confirm.innerText(),/귤빛 슈즈 받기/);
  await shot('shoeClose');
  await p.locator('input[name=choice-design]').nth(1).tap();
  const themed=await artwork();
  assert(themed!==original,'theme changes the garment');
  await shot('shoeTheme');
  await p.locator('input[name=choice-frame]').nth(1).tap();
  assert(await artwork()!==themed,'full look changes the frame');
  assert.equal(await shoe.getAttribute('aria-pressed'),'true');
  assert(!await p.evaluate(id=>runway.value.owned.includes(id),id));
  await shot('shoeFull');
  await p.setViewportSize({width:667,height:315});
  await p.waitForTimeout(180);
  assert(await fits('#reward-choice'),'landscape reward choice');
  await shot('shoeLandscape');
  await confirm.tap();
  await p.waitForSelector('#confirm-prize[open]');
  assert.match(await p.innerText('#confirm-prize'),/여성복/);
  assert(!await p.evaluate(id=>runway.value.owned.includes(id),id));
  await p.tap('#accept-prize');
  await p.waitForFunction(id=>runway.value.owned.includes(id),id);
  assert.notEqual(await p.evaluate(()=>runway.value.equipped.shoes),id);
  await p.waitForSelector('#reward-choice',{state:'hidden'});
  // Closing the picker starts a separate preview. Verify it finishes
  // before resizing the wardrobe and using the shortcut to stage 3.
  await p.waitForSelector('.reward-runway.ready canvas');
  await p.waitForSelector('.reward-runway',{state:'detached'});
  assert.match(await p.locator('#rp-dock a').nth(1).innerText(),/다음 3/);
  await p.setViewportSize({width:375,height:812});
  await p.waitForSelector('#avatar-stage canvas');
  await p.waitForFunction(async()=>!(await import('./avatar-wardrobe-renderer.mjs?v=44')).avatarCanvasStats().queued);
  await p.locator('#rp-dock a').nth(1).tap();
  await ready();
  assert.equal(await p.locator('#puzzle-title').innerText(),'스테이지 3');
  await p.waitForSelector('#avatar-stage canvas',{state:'detached'});
  await finish(3);
  await advance(5);
  await go('challenge?journey=6');
  assert(await p.evaluate(id=>runway.value.owned.includes(id),id),'claimed shoes persist on direct entry');
  await finish(6,true);
  assert.equal(await p.locator('#puzzle-stars').getAttribute('aria-label'),'별 2개');
  await p.goto(origin+'/#journey');await mapReady();
  await p.reload();await mapReady();await p.waitForSelector('#journey-progress');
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
  // With zero tokens, the frame shows the missing amount first. Its guide
  // must still reach ranking settings without silently opting the player in.
  await p.waitForSelector('.moon-redeem small:has-text("5개 더 필요")');
  await p.tap('.moon-redeem button:has-text("모으는 법")');
  await p.waitForSelector('#hub a[href*="view=ranks"]');
  assert.match(await p.innerText('#fields'),/닉네임과 점수/);
  await p.tap('#hub #cancel');
  await p.waitForFunction(()=>!history.state?.runwayDialog);
  assert.equal(new URL(p.url()).hash,'#hub?tab=history&view=stars');
  assert.match(await p.locator('#rp-stars').getAttribute('aria-label'),/별 토큰/);
  await advance(26);
  await p.setViewportSize({width:320,height:568});
  await go('journey');
  await p.waitForSelector('#journey-progress .map-pan-hint');
  await shot('longMap');
  await p.setViewportSize({width:375,height:812});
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
   await p.setViewportSize({width:320,height:568});
   await p.tap('#puzzle-hint');
   const tiles=p.locator('#puzzle-board .hinted');
   assert.equal(await tiles.count(),2);
   const pair=await tiles.evaluateAll(nodes=>nodes.map(node=>Number(node.dataset.puzzleIndex)));
   assert.equal(await tiles.locator('.swap-direction').getAttribute('data-axis'),pair[1]-pair[0]===1?'row':'column');
   assert(await tiles.evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).outlineStyle==='solid'&&el.getAttribute('aria-label').includes('교환'))));
   if(n===25){
    const path=p.locator('#puzzle-board .gift-path');
    assert(await path.count()>2);
    assert(await path.evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).outlineStyle!=='dashed')));
   }
   await shot('hint'+n);
   if(process.env.GAME_OUTPUT){
    const filter=await p.addStyleTag({content:'#puzzle-board{filter:grayscale(1)}'});
    await shot('hintMono'+n);
    await filter.evaluate(node=>node.remove());
   }
   await p.setViewportSize({width:667,height:315});
   await p.waitForTimeout(180);
   assert(await p.locator('#puzzle-board').evaluate(board=>{
    const box=board.getBoundingClientRect(),tile=board.querySelector('button').getBoundingClientRect();
    return box.top>=0&&box.bottom<=innerHeight+1&&Math.min(tile.width,tile.height)>=30;
   }),'landscape board '+n);
   await shot('landscape'+n);
   await turn(pair);
   await ready();
   await p.setViewportSize({width:375,height:812});
  }
  await p.setViewportSize({width:320,height:568});
  await p.goto(origin+'/?lang=en&play=1#challenge?journey=1&retry=1');
  await p.waitForSelector('#rp-gift',{state:'attached'});
  await p.waitForFunction(()=>window.runway?.records?.[1]?.stars);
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
  // Let the sheet's same-URL history entry unwind before navigating away.
  await p.waitForSelector('#rack-detail',{state:'hidden'});
  await p.waitForFunction(()=>!history.state?.runwayDialog);
  await p.goto(origin+'/?lang=en#home');await memberReady();await p.waitForSelector('#home-prize');
  assert(!/[가-힣]/.test(await p.locator('#home-prize').innerText()));
  await p.tap('#rp-dock a[href*=social]');
  await p.waitForSelector('.contest-draft');
  assert.match(await p.locator('.contest-draft').innerText(),/Your outfit preview/);
  await largerControls('.contest-draft a:visible,#rp-dock a');
  // A complete preview is not permission to claim the unselected rows.
  await go('avatar');
  await p.waitForSelector('#avatar-stage canvas');
  const prior=await p.evaluate(async()=>{
   const {chooseRewards}=await import('/reward-choice.mjs');
   const {itemById}=await import('/avatar-data.mjs');
   const {claimWardrobeRewards}=await import('/avatar-store.mjs');
   const value=runway.value;
   chooseRewards(value,['citrus-lane-top','citrus-lane-skirt'].map(id=>itemById(id)),'귤빛 골목',claimWardrobeRewards);
   return value.equipped;
  });
  await p.locator('[data-piece="m-citrus-lane-top"]').tap();
  await p.waitForSelector('#reward-choice canvas[data-body=male]');
  await shot('multiReward');
  await confirm.tap();
  await p.waitForSelector('#confirm-prize[open]');
  assert.match(await p.innerText('#confirm-prize'),/남성복/);
  assert(!await p.evaluate(()=>runway.value.owned.includes('m-citrus-lane-top')));
  await p.tap('#accept-prize');
  await p.waitForFunction(()=>runway.value.owned.includes('m-citrus-lane-top'));
  assert(await p.evaluate(()=>!['citrus-lane-top','citrus-lane-skirt','m-citrus-lane-skirt'].some(id=>runway.value.owned.includes(id))));
  assert.deepEqual(await p.evaluate(()=>runway.value.equipped),prior);
  assert.deepEqual(errors,[]);
  console.log('PASS region rewards, explicit single and multi claims, stage return, hints, missions, tokens, landscape swaps, English plaza');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
