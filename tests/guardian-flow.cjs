// Restore legal turns just before an attack, its interruption and the finish.
const assert=require('node:assert/strict');
const path=require('node:path');
module.exports=async function guardianFlow(browser,url,out){
 const {applyMove,bestHint,createCampaignPuzzle}=await import('../docs/puzzle-core.mjs');
 const {order}=await import('../docs/campaign.mjs');
 const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:640},locale:'ko',serviceWorkers:'block'});
 const errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 const shot=name=>p.screenshot({path:path.join(out,'guardian-'+name+'.png')});
 try{
  await p.addInitScript(()=>localStorage.setItem('teum-puzzle-guide-v1',JSON.stringify({move:true,off:true,specials:[]})));
  await p.goto(url+'?lang=ko#home');
  await p.waitForSelector('[data-home-avatar] canvas');
  const wallet=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')));
  const before=await wallet();
  const resources=await p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/\.m?js$/.test(new URL(r.name).pathname)).map(r=>r.encodedBodySize));
  console.log('KO home',resources.length,'scripts',resources.reduce((a,b)=>a+b,0),'bytes');
  const load=async state=>{
   const records=Object.fromEntries(order.slice(0,order.indexOf(state.level)).map(id=>[id,{stars:3,score:500,moves:4}]));
   await p.evaluate(({state,records})=>localStorage.setItem('teum-journey-v1',JSON.stringify({
    version:1,records,slots:{[state.level]:{state,undo:null,restart:null}}
   })),{state,records});
   await p.goto(url+'?lang=ko#challenge?journey='+state.level);
   await p.waitForSelector('#puzzle-board button:enabled');
  };
  await load(createCampaignPuzzle(130));
  await p.waitForSelector('.lesson-cell[data-terrain=lock]');
  assert.match(await p.innerText('#puzzle-live'),/잠긴 조각/);
  await p.waitForSelector('#puzzle-board .lesson-cell');
  await p.screenshot({path:path.join(out,'guardian-lock.png'),animations:'disabled'});
  let s=createCampaignPuzzle(75);
  const play=async pair=>{for(const i of pair)await p.tap('[data-puzzle-index="'+i+'"]');};
  for(let i=0;i<3;i++)s=applyMove(s,...bestHint(s).pair).state;
  await load(s);
  await p.waitForSelector('[data-danger]');
  assert.match(await p.innerText('#puzzle-live'),/덩굴/);
  await shot('danger');
  const at=await p.getAttribute('[data-danger]','data-puzzle-index');
  await play(bestHint(s).pair);
  await p.waitForSelector('#puzzle-undo:enabled');
  await p.tap('#puzzle-undo');
  await p.waitForSelector('[data-danger]');
  assert.equal(await p.getAttribute('[data-danger]','data-puzzle-index'),at);
  s=createCampaignPuzzle(5);
  let hit;
  while(s.status==='playing'){
   const pair=bestHint(s).pair,turn=applyMove(s,...pair);
   if(turn.frames.some(f=>f.bossDown)){hit=s;break;}
   s=turn.state;
  }
  await p.setViewportSize({width:390,height:844});
  await load(hit);
  await p.waitForSelector('.stitch-goal .sewn-sample canvas');
  assert(await p.locator('.stitch-goal').evaluate(el=>{
   const r=el.getBoundingClientRect();
   return el.dataset.sample==='citrus-lane-top'&&el.style.getPropertyValue('--stitched')==='80%'&&
    r.top>=document.querySelector('#puzzle-mission').getBoundingClientRect().bottom&&
    r.bottom<=document.querySelector('#puzzle-board').getBoundingClientRect().top;
  }),'Four of five stages saved, above the board');
  await p.setViewportSize({width:360,height:640});
  await p.waitForSelector('.stitch-goal canvas',{state:'detached'});
  await p.evaluate(()=>{
   const stage=document.querySelector('.puzzle-fx');
   new MutationObserver(()=>{if(stage.querySelector('.guardian-finish'))window.finishSeen=true;}).observe(stage,{childList:true});
  });
  while(s.status==='playing'){
   const pair=bestHint(s).pair;
   await play(pair);
   s=applyMove(s,...pair).state;
   if(s.status==='playing')await p.waitForSelector('#puzzle-hint:enabled');
  }
  await p.waitForSelector('.puzzle-finale[open] .prize-caption');
  await p.waitForSelector('.finish-stage #result-player canvas');
  await p.waitForSelector('.avatar-reward-offer canvas');
  assert(await p.evaluate(()=>window.finishSeen));
  const after=await wallet();
  assert.deepEqual(after.equipped,before.equipped);
  assert.deepEqual(after.owned,before.owned);
  assert.equal(after.claims['journey:5'].amount,80);
  assert(await p.locator('#result-player [data-item^=citrus-lane]').count()>0);
  await p.waitForSelector('.puzzle-finale-tools button:first-child',{state:'hidden'});
  await shot('prize');
  await p.locator('.avatar-reward-offer').first().tap();
  const piece=p.locator('#reward-choice [data-piece]').first();
  await piece.tap();
  const id=await piece.getAttribute('data-piece');
  await p.tap('#reward-choice .choice-confirm');
  await p.waitForSelector('.reward-runway.ready .prize-light canvas',{state:'attached'});
  await p.waitForFunction(()=>document.querySelector('.prize-light canvas')?.getAnimations()
   .some(a=>!a.animationName&&a.currentTime>=870)||!document.querySelector('.prize-light'));
  await shot('receipt');
  await p.waitForSelector('.reward-runway',{state:'detached'});
  const claimed=await wallet();
  assert(claimed.owned.includes(id));
  assert.deepEqual(claimed.equipped,before.equipped);
  assert.deepEqual(errors,[]);
  console.log('Lock, forecast, undo, final hit and preview and confirmed clothing receipt PASS');
 }finally{await p.close();}
};
