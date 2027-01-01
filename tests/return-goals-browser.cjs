// All claims and cover saves are real requests against a disposable member.
const {chromium,webkit}=require('playwright');
const {randomUUID}=require('node:crypto');
const assert=require('node:assert/strict');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29429';
 const app=createApp({origin,path:':memory:',cloud:true,login:{},env:{MEMBER_MODE:'preview',COMMUNITY:'on',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((resolve,reject)=>app.once('error',reject).listen(29429,'127.0.0.1',resolve));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:568},locale:'ko-KR',reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  p.setDefaultTimeout(15000);
  const shot=async key=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:process.env.RUNWAY_SHOTS+'/return-'+key+'.png'});};
  const open=async route=>{await p.goto(origin+'/?lang='+route);await p.waitForSelector('#rp-gift');};
  const closed=async()=>p.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
  const fair=async()=>(await (await p.request.get(origin+'/api/profile')).json()).member.value.fair;
  const register=await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'solotour',password:randomUUID()}});
  assert(register.ok());
  await open('ko#home');
  await p.waitForSelector('#home-prize canvas');
  assert.match(await p.innerText('#home-prize'),/별 5개 더/);
  // Exercise all full-price and themed boutique cuts against the exact same
  // offer function. Pricing checks here do not spend or award any points.
  const wishlistErrors=await p.evaluate(async()=>{
   const {suggestedItems}=await import('/avatar-rewards.mjs?canvas=studio-wrap-v21');
   const {wearables}=await import('/wardrobe-core.mjs');
   const {emptyAvatar}=await import('/avatar-core.mjs');
   const {regularId}=await import('/avatar-data.mjs');
   const errors=[];
   const boutiques=wearables.filter(i=>i.edition&&!i.box&&!i.reward&&i.price>0);
   if(boutiques.filter(i=>!i.regular).length!==30||boutiques.filter(i=>i.regular).length!==29)errors.push('missing boutiques '+boutiques.length);
   for(const item of boutiques){
    const value={...emptyAvatar(),body:item.body||'female',earned:1000,collection:{wish:item.id,looks:[]}};
    if(suggestedItems(value)[0]?.id!==item.id)errors.push(item.id);
    value.owned.push(regularId(item.id));
    if(suggestedItems(value).some(i=>regularId(i.id)===regularId(item.id)))errors.push('owned '+item.id);
   }
   const prices=runway.pricing;
   try{
    const value={...emptyAvatar(),earned:140,collection:{wish:'rose-silk-top-theme',looks:[]}};
    for(const [price,expected] of [[null,false],[241,false],[240,true]]){
     runway.pricing={list:{'rose-silk-top':price}};
     if((suggestedItems(value)[0]?.id===value.collection.wish)!==expected)errors.push('price '+price);
    }
   }finally{runway.pricing=prices;}
   return errors;
  });
  assert.deepEqual(wishlistErrors,[]);
  async function clear(from,to){
   await p.evaluate(async([from,to])=>{
    const {claimAvatarGame}=await import('/avatar-store.mjs');
    const {order}=await import('/campaign.mjs');
    const {bestHint,applyMove,createCampaignPuzzle}=await import('/puzzle-core.mjs');
    for(const id of order.slice(from,to)){
     let state=createCampaignPuzzle(id);
     while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
     if(!(await claimAvatarGame({kind:'journey',state})).ok)throw Error('clear '+id);
    }
   },[from,to]);
  }
  await clear(0,2);
  await p.evaluate(async()=>{
   const store=await import('/avatar-store.mjs');
   if(!(await store.setAvatarWish('citrus-lane-shoe')).ok)throw Error('pin');
  });
  await open('ko&pin=1#play?style=regions');
  await p.waitForSelector('a.goal-next');
  assert.match(await p.getAttribute('.goal-next','href'),/citrus-lane-shoe&choose=1/);
  await p.evaluate(async()=>{
   const store=await import('/avatar-store.mjs');
   if(!(await store.claimWardrobeRewards(['citrus-lane-shoe'])).ok)throw Error('shoe');
   // The 300 P top now costs 240 P as this week's wish. Spend exactly
   // the 60 P discount first so stage 3 still crosses the same threshold.
   if(!(await store.purchaseAvatar('hat-beret')).ok)throw Error('beret');
   if(!(await store.toggleFavorite('rose-silk-top')).ok)throw Error('favorite');
   if(!(await store.setAvatarWish('rose-silk-top')).ok)throw Error('wish');
   const {avatarBalance}=await import('/avatar-core.mjs');
   const price=runway.pricing.list['rose-silk-top'],balance=avatarBalance(runway.value);
   if(price!==240||balance>=price||balance+80<price)throw Error('wish price threshold');
  });
  await p.goto(origin+'/?lang=ko&gift=1#challenge?journey=3');
  const moves=await p.evaluate(async()=>{
   const {createCampaignPuzzle,applyMove,legalMoves,starsFor}=await import('/puzzle-core.mjs');
   let state=createCampaignPuzzle(3),n=3*65536+1;
   const pairs=[];
   while(state.status==='playing'){
    n=(Math.imul(n,1664525)+1013904223)>>>0;
    const moves=legalMoves(state.board),pair=moves[Math.floor(n/2**32*moves.length)];
    pairs.push(pair);state=applyMove(state,...pair).state;
   }
   if(starsFor(state)!==2)throw Error('third clear should not yet unlock a skirt');
   return pairs;
  });
  for(const [a,b] of moves){
   await p.waitForSelector('#puzzle-hint:enabled');
   await p.tap('[data-puzzle-index="'+a+'"]');
   await p.waitForSelector('.puzzle-tile.selected[data-puzzle-index="'+a+'"]');
   await p.tap('[data-puzzle-index="'+b+'"]');
  }
  await p.waitForSelector('.round-sheet[open] #round-payment[data-status=paid]');
  assert.match(await p.innerText('.round-details summary'),/장미 비단 랩 블라우스.*지금 구매 가능/);
  assert.equal(await p.locator('.avatar-reward-offer').first().getAttribute('data-reward-item'),'rose-silk-top');
  assert.equal(await p.locator('.round-sheet[open]').evaluate(d=>d.scrollHeight-d.clientHeight),0);
  await p.waitForSelector('#result-player canvas');
  await p.waitForTimeout(650);await shot('boutique');
  await p.tap('.round-details summary');await p.waitForSelector('.avatar-reward-offer');
  await p.waitForTimeout(220);await shot('boutique-details');
  await clear(3,5);
  await open('ko&reload=1#play?style=regions');
  await p.waitForSelector('a.goal-next[href*="rose-silk-top"]');
  assert.match(await p.innerText('.goal-next'),/장미 비단 랩 블라우스.*구매 가능/s);
  await shot('wish-goal');
  await p.tap('.goal-more');
  assert.match(await p.innerText('.goal-next'),/14\/15.*스테이지 3/s);
  await p.tap('.goal-more');
  await p.waitForSelector('button.goal-next');
  assert.match(await p.innerText('.goal-next'),/귤빛 골목.*화보/);
  await p.tap('.goal-more');
  assert.match(await p.innerText('.goal-next'),/스테이지 6/);
  assert.equal(await p.evaluate(()=>runway.value.collection.wish),'rose-silk-top');
  await p.evaluate(async()=>{
   const store=await import('/avatar-store.mjs');
   if(!(await store.setAvatarWish(null)).ok)throw Error('clear boutique goal');
  });
  await p.reload();await p.waitForSelector('a.goal-next');
  assert.match(await p.innerText('.goal-next'),/14\/15.*★2 → ★3/s);
  await shot('one-star');await p.tap('.goal-more');
  await p.waitForSelector('button.goal-next');
  await shot('cover');await p.tap('.goal-next');
  await p.tap('#solo-album .solo-primary:enabled');
  await p.waitForSelector('#solo-album[data-mode=detail]');
  await p.tap('#solo-album .solo-close');
  await closed();
  await p.waitForSelector('a.goal-next');
  assert.match(await p.innerText('.goal-next'),/14\/15/);
  await p.tap('.goal-more');
  assert.match(await p.innerText('.goal-next'),/스테이지 6/);
  const round=async()=>{
   await p.waitForSelector('.festival-board');
   // Use the same displayed hints as touch input. A round may end early.
   await p.evaluate(()=>{
    for(let i=0;i<10&&document.querySelector('.festival-board');i++){
     document.querySelector('#star-body .gold-btn').click();
     const pair=Array.from(document.querySelectorAll('.festival-board .suggest'),n=>n.dataset.puzzleIndex);
     if(pair.length!==2)throw Error('Missing hint');
     for(const index of pair)document.querySelector('.festival-board [data-puzzle-index="'+index+'"]').click();
    }
   });
  };
  await open('en#play?events=1');
  await p.tap('#play [data-fair=season]');
  let resume;
  const hold=new Promise(resolve=>{resume=resolve;});
  await p.route('**/api/wallet',async route=>{
   if(route.request().postDataJSON().action==='saveFair')await hold;
   return route.continue();
  });
  await round();await p.waitForSelector('.fair-finished');
  assert.equal(await p.locator('.fair-actions').count(),0);
  resume();await p.waitForSelector('.fair-actions .gold-btn');
  const after=await fair();
  assert.equal(after.serial,1);
  assert.doesNotMatch(await p.innerText('#star-fair'),/[가-힣]/);
  assert.match(await p.innerText('.fair-actions .gold-btn'),after.stages?/Start stage 2/:/Retry stage/);
  assert.match(await p.innerText('.fair-alert'),after.stages?/XP\s\+3/:/XP\s\+1/);
  await shot('season');await p.tap('.fair-actions .gold-btn');await p.waitForSelector('.festival-board');
  assert.equal((await fair()).serial,1);
  await p.tap('#star-close');await closed();
  await p.tap('#play [data-fair=boss]');await round();await p.waitForSelector('.fair-actions .gold-btn');
  const damage=(await fair()).damage;
  assert(damage>0&&damage<100);
  await p.tap('#star-close');await closed();
  const pin=async id=>p.evaluate(async id=>{
   const store=await import('/avatar-store.mjs');
   if(!(await store.setAvatarWish(id)).ok)throw Error('set goal');
  },id);
  await pin('aurora-spotlight');
  await open('ko&pin=2#play?style=regions');
  await p.waitForSelector('a.goal-next');
  assert.match(await p.innerText('.goal-next'),/97번부터/);
  await shot('prerequisite');await p.tap('.goal-more');
  assert.match(await p.innerText('.goal-next'),/주간 보스/);
  await pin(null);
  await open('en#play?style=regions');await p.waitForSelector('button.goal-next');
  assert.match(await p.innerText('.goal-next'),new RegExp('HP '+(100-damage)+' / 100'));
  await shot('boss');
  await p.tap('.goal-more');
  await p.reload();await p.waitForSelector('a.goal-next');
  assert(!/Weekly boss/.test(await p.innerText('.goal-next')));
  for(let i=0;i<5&&!await p.isVisible('button.goal-next');i++)await p.tap('.goal-more');
  assert.match(await p.innerText('.goal-next'),new RegExp('HP '+(100-damage)+' / 100'));
  await p.tap('.goal-next');await p.waitForSelector('.festival-board');
  assert.deepEqual(errors,[]);
  console.log('PASS home countdown, boutique wishes, regional pin, missing cover, saved season continuation and live boss HP in Korean and English');
 }finally{await browser?.close();app.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
