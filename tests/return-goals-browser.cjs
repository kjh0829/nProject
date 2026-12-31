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
  const fair=async()=>(await (await p.request.get(origin+'/api/profile')).json()).member.value.fair;
  const register=await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'solotour',password:randomUUID()}});
  assert(register.ok());
  await open('ko#home');
  await p.waitForSelector('#home-prize canvas');
  assert.match(await p.innerText('#home-prize'),/별 5개 더/);
  await p.evaluate(async()=>{
   const {claimAvatarGame}=await import('/avatar-store.mjs');
   const {order}=await import('/campaign.mjs');
   const {bestHint,applyMove,createCampaignPuzzle}=await import('/puzzle-core.mjs');
   for(const id of order.slice(0,5)){
    let state=createCampaignPuzzle(id);
    while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
    if(!(await claimAvatarGame({kind:'journey',state})).ok)throw Error('clear '+id);
   }
  });
  await open('ko&reload=1#play?style=regions');
  await p.waitForSelector('button.goal-next');
  assert.match(await p.innerText('.goal-next'),/귤빛 골목.*화보/);
  await shot('cover');await p.tap('.goal-next');
  await p.tap('#solo-album .solo-primary:enabled');
  await p.waitForSelector('#solo-album[data-mode=detail]');
  await p.tap('#solo-album .solo-close');
  await p.waitForSelector('a.goal-next');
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
  await p.tap('#star-close');await p.waitForSelector('#star-fair',{state:'hidden'});
  await p.tap('#play [data-fair=boss]');await round();await p.waitForSelector('.fair-actions .gold-btn');
  const damage=(await fair()).damage;
  assert(damage>0&&damage<100);
  await open('en#play?style=regions');await p.waitForSelector('button.goal-next');
  assert.match(await p.innerText('.goal-next'),new RegExp('HP '+(100-damage)+' / 100'));
  await shot('boss');await p.tap('.goal-next');await p.waitForSelector('.festival-board');
  assert.deepEqual(errors,[]);
  console.log('PASS home countdown, missing cover, saved season continuation and live boss HP in Korean and English');
 }finally{await browser?.close();app.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
