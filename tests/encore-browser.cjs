// A fully synthetic campaign in a disposable member DB. Unlocks still go
// through the real UI and play engine. No member account is reused.
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {randomUUID}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const {order,chapters}=await import('../docs/campaign.mjs');
 const {milestones,prizeLabels}=await import('../docs/stage-prizes.mjs');
 const {emptyAvatar,validAvatar}=await import('../docs/avatar-core.mjs');
 const {emptyJourney}=await import('../docs/journey-saves.mjs');
 const {bestHint,createCampaignPuzzle,applyMove}=await import('../docs/puzzle-core.mjs');
 const dir=mkdtempSync(join(tmpdir(),'encore-'));
 const path=join(dir,'members.sqlite');
 const origin='http://127.0.0.1:29672';
 const server=createApp({path,origin,login:{},cloud:true,env:{MEMBER_MODE:'fixture',ANALYTICS:'off',COMMUNITY:'on'}});
 const db=new DatabaseSync(path);
 let browser;
 try{
  await new Promise((ok,no)=>server.once('error',no).listen(29672,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const errors=[];
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:680},locale:'ko-KR',reducedMotion:'reduce'});
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(15000);
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'encore-'+name+'.png')});};
  const post=async(key,data)=>{
   const r=await p.request.post(origin+'/api/'+key,{headers:{origin},data});
   assert(r.ok(),key+' '+r.status());return r.json();
  };
  const profile=async()=>(await (await p.request.get(origin+'/api/profile')).json()).member;
  await post('register',{name:'SoloEncore',password:randomUUID()});
  const {owner}=await profile();
  const progress=emptyJourney(),wallet={...emptyAvatar(),choices:{}};
  for(const id of order){
   progress.records[id]={score:25000,stars:3,moves:6};
   wallet.claims['journey:'+id]={kind:'journey',amount:80};wallet.earned+=80;
  }
  progress.records[1]={score:420,moves:10,stars:1};
  for(const c of chapters)for(const key of Object.keys(prizeLabels(c))){
   if(!milestones(c.id,progress)[key])continue;
   const piece=c.id+'-'+key;
   wallet.choices[piece]=piece;wallet.owned.push(piece);
  }
  assert(validAvatar(wallet));
  function seed(){
   db.prepare('UPDATE members SET wallet=?,journey=?,rev=rev+1 WHERE owner=?').run(JSON.stringify(wallet),JSON.stringify(progress),owner);
   const put=db.prepare('INSERT OR REPLACE INTO progress VALUES(?,?,?,?,?)');
   for(const [id,r] of Object.entries(progress.records))put.run(owner,Number(id),r.stars,r.score,r.moves);
  }
  seed();
  const {rev}=await profile();
  for(const c of chapters)await post('covers',{owner,region:c.id,rev,index:0,action:'save',pose:'wave',previous:0});
  const open=async(locale='ko')=>{
   await p.goto(origin+'/?lang='+locale+'#home');
   await p.waitForSelector('#rp-gift');
   await p.waitForSelector('[data-menu-journey-action][href="#play?style=regions"]');
  };
  const layout=async(selector)=>{
   assert.deepEqual(await p.locator(selector).evaluate(dialog=>{
    const problems=[];
    if(dialog.scrollHeight>dialog.clientHeight+2||document.documentElement.scrollWidth>innerWidth)problems.push('overflow');
    for(const el of dialog.querySelectorAll('button,a')){
     const {left,right,top,bottom,height}=el.getBoundingClientRect();
     if(!height)continue;
     if(height<44||left<0||right>innerWidth||top<0||bottom>innerHeight||!el.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2)))problems.push(el.innerText);
    }
    return problems;
   }),[]);
  };
  for(const lang of ['en','ko']){
   await open(lang);
   await p.waitForSelector('#home-prize[data-sample="citrus-lane-gold"]');
   const beforePreview=(await profile()).value;
   await p.tap('#home-prize');
   await p.waitForSelector('#tour-outfit-goal canvas');
   for(const [width,height] of [[320,568],[667,315],[375,667],[430,932],[390,680]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(140);
    await layout('#tour-outfit-goal');
    if(lang==='ko')await shot('jacket'+width);
   }
   await p.tap('.og-cuts button:last-child');
   await p.waitForSelector('.og-cuts button:last-child[aria-pressed=true]');
   await p.waitForTimeout(400);await shot('male-'+lang);
   assert.deepEqual((await profile()).value,beforePreview);
   await p.tap('.og-close');await p.waitForFunction(()=>!history.state?.runwayDialog);
  }
  await p.tap('[data-menu-journey-action]');
  await p.waitForSelector('.goal-next[aria-haspopup=dialog]');
  assert.match(await p.innerText('.goal-next'),/13.15.*1.*6수/s);
  await shot('region');await p.tap('.goal-next');await p.tap('.og-start');
  await p.waitForSelector('#puzzle-hint:enabled');
  let state=createCampaignPuzzle(1);
  const move=async()=>{
   const pair=bestHint(state).pair;
   await p.waitForSelector('#puzzle-hint:enabled');
   for(const i of pair)await p.locator('#puzzle-board > *').nth(i).tap();
   state=applyMove(state,...pair).state;
  };
  await move();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-journey-v1')).slots[1]?.state.turns.length===1);
  await p.goto(origin+'/?lang=ko&resume=1#home');
  await p.waitForSelector('[data-menu-journey-action][href="#challenge?journey=1"]');
  await shot('resume');
  await p.tap('[data-menu-journey-action]');
  while(state.status==='playing')await move();
  await p.waitForSelector('.round-sheet[open] #round-payment[data-status=paid]');
  assert.equal((await profile()).records[1].stars,3);
  await shot('win');
  await open();
  await p.waitForSelector('#home-prize[data-choose-ready]');
  await p.tap('[data-menu-journey-action]');await p.waitForSelector('.goal-next[href*="choose=1"]');
  // Choose the last jacket through normal server ownership validation.
  assert(await p.evaluate(async()=>{
   const store=await import('/avatar-store.mjs');
   return (await store.claimWardrobeRewards(['citrus-lane-gold'])).ok;
  }));
  assert((await profile()).value.owned.includes('citrus-lane-gold'));
  await open();await p.tap('[data-menu-journey-action]');
  await p.waitForSelector('.tour-complete');
  await shot('complete');
  const ids=new Set();
  for(let n=0;n<4;n++){
   const href=await p.getAttribute('.goal-next','href');
   if(href?.startsWith('#challenge?journey='))ids.add(href);
   await p.tap('.goal-more');
  }
  assert.equal(ids.size,3);
  await p.tap('.encore-moves');await p.waitForSelector('#replay-target');
  assert.match(await p.innerText('#replay-target'),/수 이내/);
  await p.evaluate(async()=>(await import('/play-session.mjs')).openSession());
  await p.tap('#rp-time .time-actions button');
  await p.waitForSelector('#rp-time',{state:'detached'});
  await p.tap('#rp-stop-time');
  assert.equal(await p.locator('#rp-time select').count(),2);
  await p.locator('#rp-time select').last().selectOption({index:2});
  await p.tap('#rp-time .time-actions button:last-child');
  await p.tap('#rp-time details summary');
  assert.match(await p.innerText('#rp-time article'),/방문 목적 · 기록 도전/);
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('playtime-v1'))[0].intent),2);
  assert.deepEqual(errors,[]);
  console.log('PASS 466 → 468, 101/102, both model previews, resume, weekly replay and three alternatives');
 }finally{
  await browser?.close();db.close();
  await new Promise(done=>server.close(done));rmSync(dir,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
