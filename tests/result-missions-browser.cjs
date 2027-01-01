// Claim only the points offered in the saved result. All accounts and
// transactions, including simulated concurrent and lost replies, are temporary.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const {avatarBalance}=await import('../docs/avatar-core.mjs');
 const {freePlayRange}=await import('../docs/earn.mjs');
 const origin='http://127.0.0.1:29681';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',ANALYTICS:'off',MEMBER_MODE:'fixture'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29681,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const page=await browser.newPage({viewport:{width:390,height:680},hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'ko-KR',timezoneId:'Asia/Seoul'});
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  const post=async(path,data)=>{
   const r=await page.request.post(origin+'/api/'+path,{headers:{origin},data});
   assert.ok(r.ok(),path+' '+r.status());return r.json();
  };
  const get=async path=>(await page.request.get(origin+'/api/'+path)).json();
  const profile=async()=>(await get('profile')).member;
  await post('register',{name:'수령테스트',password:randomUUID()});
  const {owner}=await profile();
  const gift=async()=>post('club',{owner,target:owner,action:'mail',message:'토큰',amount:3,reason:'별도 수령',request:randomUUID(),rev:(await profile()).rev});
  await gift();
  let drop=false;
  await page.route('**/api/club',async route=>{
   const r=route.request();
   if(r.method()==='POST'&&r.postDataJSON().action==='collect'){
    requests.push(r.postDataJSON());
    if(drop){
     const reply=await route.fetch();
     assert(reply.ok());return route.abort('internetdisconnected');
    }
   }
   return route.continue();
  });
  const control=page.locator('dialog[open] .result-mission');
  const measure=async label=>{
   for(const [width,height] of [[320,568],[360,640],[390,680],[430,810],[667,315]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(170);
    const sizes=await control.evaluate(b=>{
     const d=b.closest('dialog'),r=b.getBoundingClientRect();
     return [d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight,
      b.scrollWidth-b.clientWidth,44-r.height,44-r.width,
      b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))?0:99];
    });
    if(process.env.RUNWAY_SHOTS)await page.screenshot({path:join(process.env.RUNWAY_SHOTS,label+width+'.png')});
    assert.ok(sizes.every(x=>x<=1),label+' '+width+' '+sizes);
   }
   await page.setViewportSize({width:390,height:680});
  };
  await page.goto(origin+'/?lang=ko#play');
  await page.waitForSelector('#play [data-fair=daily]');
  assert(await page.evaluate(async()=>(await (await import('/avatar-store.mjs')).setAvatarWish('night-sky-top')).ok));
  await page.tap('#play [data-fair=daily]');
  for(let i=0;i<10;i++){
   await page.tap('#star-body .gold-btn');
   const pair=await page.locator('.festival-board .suggest').evaluateAll(els=>els.map(e=>e.dataset.puzzleIndex));
   assert.equal(pair.length,2);
   for(const j of pair)await page.tap('.festival-board [data-puzzle-index="'+j+'"]');
  }
  await page.waitForSelector('.result-mission:enabled');
  const before=await profile(),hub=await get('club');
  const open=hub.missions.filter(q=>q.n>=q.goal&&!q.claimed&&!q.mail);
  const points=open.reduce((n,q)=>n+q.amount,0);
  const need=hub.pricing.list['night-sky-top']-avatarBalance(before.value)-points;
  assert(need>0);
  assert((await control.innerText()).includes(points+' P 받기'));
  assert((await control.innerText()).includes('수령 후 '+need+'P 부족 · 자유 '+freePlayRange(need)));
  await measure('daily');
  assert.equal(requests.length,0);
  await control.evaluate(b=>{b.click();b.click()});
  await page.waitForFunction(()=>document.querySelector('.result-mission')?.textContent.startsWith('미션 +'));
  await page.waitForSelector('.result-mission:disabled small');
  assert.equal(requests.length,1);
  assert.deepEqual(requests[0].refs,open.map(q=>q.ref));
  assert.equal(avatarBalance((await profile()).value),avatarBalance(before.value)+points);
  assert.equal((await get('club')).stars,hub.stars);
  assert((await get('club')).missions.some(q=>q.mail&&!q.claimed));
  assert((await control.innerText()).includes(need+'P 부족 · 자유 '+freePlayRange(need)));
  await page.tap('.daily-replay');
  await page.waitForSelector('.festival-board');
  assert.equal(await control.count(),0);
  await page.goto(origin+'/?lang=en#challenge?mode=score');
  await page.waitForSelector('[data-puzzle-index="0"]');
  await page.evaluate(async()=>{
   const {createScorePuzzle,applyMove,legalMoves}=await import('/puzzle-core.mjs');
   const {saveScore}=await import('/score-saves.mjs');
   let state=createScorePuzzle(runway.seed,'free-v2');
   while(state.status==='playing')state=applyMove(state,...legalMoves(state.board)[0]).state;
   if(!saveScore({state,undo:null,restart:null,baseline:0}))throw Error('score');
  });
  await page.reload();
  await page.waitForSelector('#puzzle-reopen-result',{state:'attached'});
  await page.waitForTimeout(760);
  if(!await page.locator('dialog.round-sheet[open]').count())await page.tap('#puzzle-reopen-result');
  await page.waitForSelector('.round-sheet[open] .result-mission');
  assert.match(await control.innerText(),/free .*round/);
  await measure('free');
  await page.goto(origin+'/?lang=ko#challenge?journey=1');
  await page.waitForSelector('#puzzle-hint:enabled');
  const turns=await page.evaluate(async()=>{
   const {createCampaignPuzzle,applyMove,bestHint}=await import('/puzzle-core.mjs');
   let state=createCampaignPuzzle(1),path=[];
   while(state.status==='playing'){
    const pair=bestHint(state).pair;path.push(pair);state=applyMove(state,...pair).state;
   }
   return path;
  });
  for(const pair of turns){
   await page.waitForSelector('#puzzle-hint:enabled');
   for(const j of pair)await page.tap('[data-puzzle-index="'+j+'"]');
  }
  await page.waitForSelector('.round-sheet[open] .result-mission:enabled');
  await measure('journey');
  // Simulate another session taking one of the quoted bonuses. The POST
  // succeeds with the remainder but the response never reaches the page.
  const batch=(await get('club')).missions.filter(q=>q.n>=q.goal&&!q.claimed&&!q.mail);
  assert(batch.length>1);
  const wallet=(await profile()).value;
  await post('club',{action:'collect',owner,refs:[batch[0].ref]});
  drop=true;
  await control.tap();
  await page.waitForFunction(()=>document.querySelector('.result-mission')?.textContent.includes('잔액 확인 완료'));
  assert.equal(requests.length,2);
  const expected=avatarBalance(wallet)+batch.reduce((n,q)=>n+q.amount,0);
  assert.equal(avatarBalance((await profile()).value),expected);
  assert.equal(await page.evaluate(()=>runway.value.welcome+runway.value.earned-runway.value.spent),expected);
  assert.equal((await get('club')).stars,hub.stars);
  assert.deepEqual(errors,[]);
  console.log('PASS result missions, free-play range, partial claims, lost acknowledgement and token mail');
 }finally{await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
