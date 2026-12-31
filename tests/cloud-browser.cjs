const {join}=require('node:path');
const {chromium}=require('playwright');
const {mkdtempSync,rmSync,mkdirSync}=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 mkdirSync('trial-data',{recursive:true,mode:0o700});
 const dir=mkdtempSync('trial-data/phone-');
 mkdirSync(dir+'/backups');
 const opts={path:dir+'/db.sqlite',origin:'http://127.0.0.1:27917',login:{},env:{MEMBER_MODE:'fixture',ANALYTICS:'off'},cloud:true};
 const app=createApp(opts);
 let browser;
 try{
  await new Promise((ok,no)=>app.on('error',no).listen(27917,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const p=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true,locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())});
  p.on('dialog',d=>d.accept());
  await p.goto(opts.origin);
  await p.tap('#open-register');
  await p.fill('#user','런웨이');
  await p.fill('#pass','phone-trial-55');
  await p.tap('button[value=register]');await p.tap('#join-accept');
  await p.waitForSelector('#home');
  await p.waitForFunction(()=>window.runway?.value.routine);
  console.log('home',await p.evaluate(()=>[runway.rev,runway.name,document.body.innerText.slice(0,120)]));
  await p.evaluate(()=>location.hash='challenge?journey=1');
  await p.waitForSelector('[data-puzzle-index="0"]');
  const pairs=await p.evaluate(async()=>{
   const {createCampaignPuzzle,bestHint,applyMove}=await import('/puzzle-core.mjs');
   let state=createCampaignPuzzle(1),path=[];
   while(state.status==='playing'){
    const pair=bestHint(state).pair;path.push(pair);state=applyMove(state,...pair).state;
   }
   return path;
  });
  const sizes=[[375,812],[320,568],[360,640],[390,844],[430,932],[667,315]];
  async function measure(type){
   const dialog=p.locator('dialog.round-sheet[open]');
   await dialog.waitFor({state:'visible'});
   await p.waitForTimeout(700);
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(210);
    const view=await dialog.evaluate(d=>{
     const controls=d.querySelectorAll('.result-actions>*,.result-dismiss,.round-details summary');
     const missed=[...controls].filter(el=>{
      const r=el.getBoundingClientRect();
      if(!r.height)return false;
      return r.height<43||r.bottom>innerHeight||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
     }).map(el=>el.id||el.tagName);
     return [d.scrollHeight-d.clientHeight,d.scrollWidth-d.clientWidth,missed];
    });
    console.log(type,width,...view);
    if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,type+width+'.png')});
    assert.deepEqual(view,[0,0,[]],type+width);
   }
   await p.setViewportSize({width:375,height:812});
  }
  // A disconnected win must survive a reload. Only one grant may reach the ledger.
  await p.context().setOffline(true);
  for(const pair of pairs)for(const i of pair)await p.tap('[data-puzzle-index="'+i+'"]');
  await p.waitForSelector('#round-payment[data-status=pending]');
  await measure('pending');
  const before=await p.locator('#puzzle-next').boundingBox();
  await p.context().setOffline(false);
  await p.waitForFunction(()=>runway.value.claims['journey:1']);
  await p.waitForSelector('#round-payment[data-status=paid]');
  assert.equal(await p.locator('#round-payment').textContent(),'+80 P');
  assert.deepEqual(await p.locator('#puzzle-next').boundingBox(),before);
  await measure('stage');
  await p.waitForSelector('#result-player canvas[data-pose=victory][data-face=sparkle]');
  assert.equal(await p.locator('#avatar-render-notice').count(),0);
  await p.tap('.round-details summary');
  await p.waitForSelector('.avatar-reward-header');
  await p.tap('.round-details summary');
  await p.reload();
  await p.waitForFunction(()=>runway.value.claims['journey:1']);
  assert.equal(await p.evaluate(()=>runway.value.claims['journey:1'].amount),80);
  // Return to an online saved result with the normal outfit recommendations.
  await p.waitForTimeout(650);
  if(!await p.locator('dialog.round-sheet[open]').count())await p.tap('#puzzle-reopen-result');
  await p.tap('.round-details summary');
  await p.waitForSelector('.avatar-reward-offers');
  await p.tap('.round-details summary');
  await p.tap('.result-dismiss');
  const backupA=await p.evaluate(async()=>{
   const {checkpoint}=await import('/backup-history.mjs');
   return (await checkpoint(localStorage)).latest;
  });
  const uploaded=await p.evaluate(async copy=>{
   const response=await fetch('/api/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:runway.owner,revision:0,copy})});
   return response.status;
  },backupA);
  assert.equal(uploaded,200);
  async function reopen(type){
   await p.reload();
   await p.waitForTimeout(750);
   if(!await p.locator('dialog.round-sheet[open]').count())await p.tap('#puzzle-reopen-result');
   await measure(type);
  }
  await p.goto(opts.origin+'/?lang=ko#challenge?mode=score');
  await p.waitForSelector('[data-puzzle-index="0"]');
  await p.evaluate(async()=>{
   const {createScorePuzzle,applyMove,legalMoves}=await import('/puzzle-core.mjs');
   let s=createScorePuzzle(runway.seed,'free-v2');
   while(s.status==='playing')s=applyMove(s,...legalMoves(s.board)[0]).state;
   const {saveScore}=await import('/score-saves.mjs');
   if(!saveScore({state:s,undo:null,restart:null,baseline:0}))throw Error('save score');
  });
  await reopen('score');
  await p.goto(opts.origin+'/#challenge?journey=1');
  await p.waitForSelector('[data-puzzle-index="0"]');
  await p.evaluate(async()=>{
   const {createCampaignPuzzle,applyMove,legalMoves}=await import('/puzzle-core.mjs');
   const {saveJourney}=await import('/journey-saves.mjs');
   let s=createCampaignPuzzle(1),undo;
   while(s.status==='playing'){
    undo=s;
    s=legalMoves(s.board).map(pair=>applyMove(s,...pair).state).sort((a,b)=>a.collected-b.collected||a.score-b.score)[0];
   }
   if(s.status!=='lost'||!saveJourney({state:s,undo}))throw Error('not lost');
  });
  await reopen('lost');
  await p.tap('#puzzle-result-undo');
  await p.waitForSelector('dialog.round-sheet',{state:'hidden'});
  // Drop the response AFTER the server has committed the next reward.
  let dropped=false;
  await p.route('**/api/wallet',async route=>{
   const payload=route.request().postDataJSON();
   if(payload.action==='claimAvatarGame'&&payload.args[0].kind==='stage'){
    if(!dropped){await route.fetch();dropped=true;}
    return route.abort();
   }
   await route.continue();
  });
  await p.evaluate(async()=>{
   const {createPuzzle,bestHint,applyMove}=await import('/puzzle-core.mjs');
   const {claimAvatarGame}=await import('/avatar-store.mjs');
   let s=createPuzzle(1);
   while(s.status==='playing')s=applyMove(s,...bestHint(s).pair).state;
   const result=await claimAvatarGame({kind:'stage',state:s});
   if(result.reason!=='pending')throw Error('Missing pending replay');
  });
  assert(dropped);
  await p.unroute('**/api/wallet');
  await p.goto(opts.origin+'/?refresh=1#home');
  await p.waitForFunction(()=>window.runway?.value.claims['stage:1']&&!localStorage.keys().some(k=>k.startsWith('reward:')));
  const grants=await p.evaluate(async()=> (await (await fetch('/api/admin')).json()).history.filter(h=>h.action==='claimAvatarGame'&&h.detail==='stage:1').length);
  assert.equal(grants,1);
  await p.tap('#rp-dock [href="#play"]');
  await p.tap('#play [data-fair=daily]');
  for(let i=0;i<10;i++){
   await p.tap('#star-body .gold-btn');
   const pair=await p.locator('.festival-board .suggest').evaluateAll(els=>els.map(e=>e.dataset.puzzleIndex));
   assert.equal(pair.length,2);
   for(const j of pair)await p.tap('.festival-board [data-puzzle-index="'+j+'"]');
  }
  await p.waitForSelector('.fair-finished .gold-btn');
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   await p.waitForTimeout(150);
   const overflow=await p.locator('#star-fair').evaluate(d=>d.scrollHeight-d.clientHeight);
   assert.equal(overflow,0,'daily '+width);
  }
  await p.setViewportSize({width:375,height:812});
  await p.tap('.fair-finished .fair-list');
  await p.tap('#rp-gift');
  const all=p.locator('.reward-top button:not(.debut-gift):not(:disabled)');
  await all.waitFor();
  const beforeBatch=await p.evaluate(()=>runway.value.earned);
  await all.tap();
  await p.waitForFunction(n=>runway.value.earned>n,beforeBatch);
  // Bulk collection must not choose the member's one-time outfit on their behalf.
  await p.waitForSelector('.reward-top .debut-gift');
  assert.equal(await all.count(),0);
  const earned=await p.evaluate(()=>runway.value.earned);
  await p.reload();await p.waitForSelector('.reward-top .debut-gift');
  assert.equal(await all.count(),0);
  assert.equal(await p.evaluate(()=>runway.value.earned),earned);
  assert.equal(await p.evaluate(()=>runway.value.firstHair),undefined);
  await p.goto(opts.origin+'/admin');
  await p.getByText('거래와 활동',{exact:true}).tap();
  await p.waitForSelector('#history .row');
  await p.waitForSelector('#files .row');
  await Promise.all([p.waitForEvent('load'),p.tap('#backup')]);
  await p.waitForSelector('#files .row');
  assert.match(await p.locator('#files').innerText(),/회원 1명/);
  await p.goto(opts.origin+'/#read');
  await p.locator('.profile-options button').filter({hasText:'로그아웃'}).first().tap();
  await p.waitForSelector('#user');
  await p.fill('#user','런웨이B');
  await p.fill('#pass','phone-trial-55');
  await p.tap('button[value=register]');await p.tap('#join-accept');
  await p.waitForFunction(()=>window.runway?.value.routine);
  assert.equal(await p.evaluate(async copy=>{
   const {verify}=await import('/backup-core.mjs');
   const {checkpoint}=await import('/backup-history.mjs');
   const history=await checkpoint(localStorage);
   if(history.latest.owner!==runway.owner||history.previous?.owner===copy.owner)return 'mixed';
   try{await verify(copy);return 'accepted';}catch(e){return e.message;}
  },backupA),'account');
  assert.deepEqual(errors,[]);
  console.log('PASS mobile signup, home, puzzle, reward, reload, admin, backup, logout');
 }finally{await browser?.close();app.close();rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
