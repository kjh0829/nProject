// Isolated journey. Synthetic move sequences exercise exact star thresholds,
// never an estimate of how likely players are to reach them.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
const {chromium,webkit}=require('playwright');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const {createCampaignPuzzle,bestHint,applyMove,legalMoves,starsFor}=await import('../docs/puzzle-core.mjs');
 const origin='http://127.0.0.1:28625';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'fixture',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(28625,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:393,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  const errors=[];
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  p.setDefaultTimeout(25000);
  const reply=await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'별연습',password:randomUUID()}});
  assert(reply.ok());
  const ready=()=>p.waitForSelector('#puzzle-hint:enabled');
  const check=async(label)=>{
   for(const [width,height] of [[320,568],[667,315],[393,680]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(180);
    const problems=await p.locator('.round-sheet[open]').evaluate(d=>{
     const bad=[];
     if(d.scrollHeight>d.clientHeight+1||d.scrollWidth>d.clientWidth+1)bad.push([d.clientHeight,d.scrollHeight,d.clientWidth,d.scrollWidth]);
     for(const el of d.querySelectorAll('button,a,summary')){
      const r=el.getBoundingClientRect();
      if(!r.width||el.closest('details:not([open]) .round-more'))continue;
      if(r.width<43.9||r.height<43.9||el.scrollWidth>el.clientWidth+1||
         !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push([el.id||el.tagName,r.x,r.y,r.width,r.height]);
     }
     return bad;
    });
    if(process.env.GAME_OUTPUT)await p.screenshot({path:join(process.env.GAME_OUTPUT,label+'-'+width+'.png')});
    assert.deepEqual(problems,[],label+' '+width);
   }
  };
  const play=async(id,expected,seed)=>{
   let s=createCampaignPuzzle(id),n=id*65536+seed,sawSpecial=false;
   while(s.status==='playing'){
    await ready();
    if(s.turns.length&&await p.locator('.puzzle-guide').isVisible())sawSpecial=true;
    const moves=legalMoves(s.board);n=(Math.imul(n,1664525)+1013904223)>>>0;
    const pair=seed==null?bestHint(s).pair:moves[Math.floor(n/2**32*moves.length)];
    await p.tap('[data-puzzle-index="'+pair[0]+'"]');
    await p.waitForSelector('.puzzle-tile.selected[data-puzzle-index="'+pair[0]+'"]');
    await p.tap('[data-puzzle-index="'+pair[1]+'"]');
    s=applyMove(s,...pair).state;
    await p.waitForFunction(turns=>Number(document.getElementById('puzzle-moves').textContent)===turns,s.moves);
   }
   assert.equal(starsFor(s),expected);
   await p.waitForSelector(expected?'.round-sheet[open] #round-payment[data-status=paid]':'.round-sheet[open] #puzzle-retry');
   return sawSpecial;
  };

  await p.goto(origin+'/?lang=ko#challenge?journey=1');
  await ready();
  await p.locator('.guide-tile').first().tap();
  assert.equal(await p.locator('.guide-tile').count(),1);
  assert.match(await p.innerText('.puzzle-guide'),/옆 조각/);
  await p.tap('.puzzle-tile.selected');
  await p.waitForSelector('.guide-tile[data-guide-arrow]');
  await p.tap('.puzzle-guide button');
  assert(await play(1,2,9),'Skipping a move lesson must not skip the first special.');
  assert.match(await p.innerText('.round-main #result-prize'),/첫 신발까지 별 3개/);
  await p.waitForSelector('.round-main #result-prize canvas');
  await p.waitForSelector('#result-player canvas');
  await check('first');
  await p.tap('#puzzle-retry');
  await play(1,3);
  assert.match(await p.innerText('#round-score small'),/지역 별 \+1/);
  assert.match(await p.innerText('#round-payment'),/이미 지급/);
  assert.match(await p.innerText('#round-payment'),/완주 미션 \+1/);
  assert.match(await p.innerText('.round-main #result-prize'),/지역 별 3\/5/);
  await check('improvement');
  await p.tap('#puzzle-next');
  await play(2,1,2);
  assert.match(await p.innerText('.round-main #result-prize'),/첫 신발까지 별 1개/);
  assert.equal(await p.locator('#round-choose').count(),0);
  await p.tap('#puzzle-retry');
  await play(2,2,1);
  assert.match(await p.innerText('#round-choose'),/신발 고르기/);
  assert.equal(await p.locator('.round-main #result-prize').count(),0);
  await check('threshold');
  console.log('Korean first lesson, special tutorial, replay gain, 4 vs 5 stars pass');

  await p.evaluate(async()=>{
   const {claimAvatarGame}=await import('/avatar-store.mjs');
   const {createCampaignPuzzle,bestHint,applyMove}=await import('/puzzle-core.mjs');
   for(let id=3;id<=5;id++){
    let state=createCampaignPuzzle(id);
    while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
    if(!(await claimAvatarGame({kind:'journey',state})).ok)throw Error('setup '+id);
   }
   // Start with one failed attempt. The next full mobile run is the second.
   sessionStorage.setItem('star-practice',JSON.stringify({j6:1}));
  });
  await p.waitForFunction(()=>window.runway.summary?.stats.clears===5);
  await p.goto(origin+'/?lang=en#challenge?journey=6');
  await play(6,0,84);
  assert.match(await p.innerText('.star-help.primary'),/max ★2/);
  await check('guided');
  await p.tap('.star-help');
  await ready();
  assert.equal(await p.locator('.hinted').count(),2);
  await p.locator('.hinted').first().tap();
  assert.equal(await p.locator('.hinted').count(),1);
  await p.tap('.puzzle-tile.selected');
  await play(6,3);
  await p.waitForFunction(()=>window.runway.records[6]?.stars===2);
  assert.match(await p.getAttribute('#puzzle-stars','aria-label'),/2/);
  assert.equal(await p.locator('.star-help:visible').count(),0);
  await check('assisted');
  assert.deepEqual(errors,[]);
  console.log('English guided retry, visible cap, verified two-star result pass');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
