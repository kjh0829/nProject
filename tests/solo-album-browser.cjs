// Exercise a private synthetic member. Save and remove covers without changing
// the wallet or either model's six clothing slots.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:28207';
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{MEMBER_MODE:'preview',ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.on('error',no).listen(28207,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const options={isMobile:true,hasTouch:true,locale:'ko-KR',viewport:{width:393,height:648},reducedMotion:'reduce'};
  const p=await browser.newPage(options),errors=[];
  p.setDefaultTimeout(15000);
  p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message));
  const wait=s=>p.waitForSelector(s);
  const shot=async name=>{
   if(process.env.SOLO_OUTPUT)await p.screenshot({path:process.env.SOLO_OUTPUT+'/'+name+'.png'});
  };
  const check=async name=>{
   for(const [width,height] of [[320,568],[667,315],[393,648]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(150);
    const bad=await p.evaluate(()=>{
     const panel=document.querySelector('#solo-album[open]')||document.querySelector('#prize-continue')||document.querySelector('#home-prize');
     const rect=panel.getBoundingClientRect();
     const issues=[];
     if(panel.scrollWidth>panel.clientWidth+1||panel.scrollHeight>panel.clientHeight+1||rect.bottom>innerHeight+1)issues.push('panel overflow');
     for(const item of panel.querySelectorAll('a,button,select')){
      const r=item.getBoundingClientRect();
      if(!r.width)continue;
      if(r.height<43.9||r.width<43.9||r.bottom>innerHeight+1||r.top<0||
         !item.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push(item.textContent);
     }
     return issues;
    });
    await shot(name+width);
    assert.deepEqual(bad,[],name+' '+width+' overflow or inaccessible button');
   }
  };
  const visit=async who=>{
   const r=await who.request.post(origin+'/api/register',{headers:{origin},data:{name:who===p?'단독모델':'다른모델',password:'fixture-only-207'}});
   assert(r.ok());
   await who.goto(origin+'/?lang=ko#home');
   await who.waitForFunction(()=>window.runway?.value.routine);
   assert.equal(await who.evaluate(()=>runway.admin),false);
  };
  const claim=async n=>p.evaluate(async n=>{
   const {claimAvatarGame}=await import('/avatar-store.mjs');
   const {order}=await import('/campaign.mjs');
   const {bestHint,applyMove,createCampaignPuzzle}=await import('/puzzle-core.mjs');
   for(const id of order.slice(0,n)){
    if(runway.records[id])continue;
    let s=createCampaignPuzzle(id);
    while(s.status==='playing')s=applyMove(s,...bestHint(s).pair).state;
    if(!(await claimAvatarGame({kind:'journey',state:s})).ok)throw Error('claim '+id);
   }
  },n);
  const open=region=>p.evaluate(async region=>(await import('/solo-studio.mjs')).openAlbum(region),region);
  const close=async()=>{
   await p.tap('#solo-album .solo-close');
   await p.waitForFunction(()=>!document.querySelector('#solo-album')&&!history.state?.runwayDialog);
  };
  const wallet=()=>p.evaluate(()=>runway.value);
  const list=who=>who.evaluate(async()=>(await (await fetch('/api/covers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({owner:runway.owner,action:'list'})})).json()).covers);
  await visit(p);await wait('#first-skip:enabled');await p.tap('#first-skip');
  await p.waitForFunction(()=>!runway.value.welcomeLook);
  await open();await wait('#solo-album canvas');assert.equal(await p.locator('#solo-album .solo-primary').count(),0);
  await check('practice');await close();
  await claim(2);
  await p.reload();await wait('#home-prize[data-choose-ready] canvas');
  await check('unclaimed');
  await p.tap('#home-prize');await wait('#reward-choice[open] canvas');
  await p.tap('#reward-choice [data-piece="m-citrus-lane-shoe"]');
  await p.tap('#reward-choice .choice-confirm');
  await wait('#confirm-prize[open]');
  assert.match(await p.innerText('#confirm-prize'),/남성복/);
  await p.tap('#confirm-prize [value=cancel]');
  await p.waitForSelector('#confirm-prize',{state:'detached'});
  assert(!(await wallet()).owned.includes('m-citrus-lane-shoe'));
  await p.tap('#reward-choice .choice-confirm');
  await p.tap('#accept-prize');
  await wait('#prize-continue');
  assert.notEqual((await wallet()).body,'male');
  await check('receipt');
  await p.tap('#prize-continue button');await wait('#puzzle-hint:enabled');
  assert.match(p.url(),/#challenge\?journey=3/);
  assert.equal((await wallet()).equipped.shoes,'m-citrus-lane-shoe');
  await claim(4);
  async function finishRegion(player){
   await player.goto(origin+'/?lang=ko&visit=1#challenge?journey=5');
   const {createCampaignPuzzle,bestHint,applyMove}=await import('../docs/puzzle-core.mjs');
   let s=createCampaignPuzzle(5);
   while(s.status==='playing'){
    await player.waitForSelector('#puzzle-hint:enabled');
    const pair=bestHint(s).pair;
    for(const i of pair)await player.tap('[data-puzzle-index="'+i+'"]');
    s=applyMove(s,...pair).state;
   }
   await player.waitForSelector('.round-sheet[open] #round-payment[data-status=paid]');
  }
  await finishRegion(p);
  await p.tap('button#round-choose');await wait('#solo-album[data-mode=edit] canvas');
  await p.tap('#solo-album .solo-close');
  await p.waitForFunction(()=>!document.querySelector('#solo-album')&&document.querySelector('.round-sheet[open]'));
  await p.tap('.round-sheet .result-dismiss');
  await p.waitForFunction(()=>!history.state?.runwayDialog);
  await p.evaluate(async()=>{
   const {setDyes,saveLook}=await import('/avatar-store.mjs');
   if(!(await setDyes({top:4})).ok||!(await saveLook(5,'나만의 코디',{})).ok)throw Error('could not set up saved outfit');
  });
  await p.goto(origin+'/?lang=ko&visit=2#home');
  await wait('#home [data-home-avatar] canvas');
  const before=await wallet();
  await open('citrus-lane');
  await p.selectOption('#solo-album select','1');
  await p.tap('#solo-album [data-pose=runway]');
  await wait('#solo-album .solo-primary:enabled');
  await check('editor');
  await p.tap('#solo-album .solo-primary');await wait('#solo-album[data-mode=detail] canvas');
  await check('saved');
  const [cover]=await list(p);
  assert.equal(cover.pose,'runway');assert.equal(cover.look.dyes.top,4);
  assert.equal(cover.look.equipped.shoes,'m-citrus-lane-shoe');assert.equal(cover.look.name,undefined);
  const second=await browser.newPage(options);await visit(second);
  assert.deepEqual(await list(second),[]);
  // Prepare four one-star clears with ordinary moves. No admin unlock,
  // direct save edits, or client-supplied reward counts are used.
  await second.evaluate(async()=>{
   const {claimAvatarGame}=await import('/avatar-store.mjs');
   const {createCampaignPuzzle,applyMove,starsFor,bestHint,legalMoves}=await import('/puzzle-core.mjs');
   for(const [n,seed] of [91,4,4,3].entries()){
    let s=createCampaignPuzzle(n+1),random=seed;
    while(s.status==='playing'){
     const pairs=legalMoves(s.board);
     random=(Math.imul(random,1664525)+1013904223)>>>0;
     const pair=n&&s.moves<=5?bestHint(s).pair:pairs[random%pairs.length];
     s=applyMove(s,...pair).state;
    }
    if(starsFor(s)!==1||!(await claimAvatarGame({kind:'journey',state:s})).ok)throw Error('one-star fixture '+n);
   }
  });
  await finishRegion(second);
  const choose=second.locator('#round-choose.first-shoes');
  assert(await choose.isVisible());
  assert.equal(await second.locator('#round-cover').isVisible(),false);
  await second.tap('.round-sheet .round-details summary');
  await second.tap('#round-cover');
  await second.waitForSelector('#solo-album[data-mode=edit] canvas');
  await second.close();
  await close();await p.reload();await wait('#home [data-home-avatar] canvas');
  await open();await wait('.solo-grid canvas');
  await check('gallery');
  await p.tap('[data-region=citrus-lane].solo-tile');await wait('#solo-album[data-mode=detail] canvas');
  await p.tap('#solo-album .solo-buttons button:nth-child(2)');
  await p.selectOption('#solo-album select','2');
  await p.tap('#solo-album [data-pose=victory]');await p.tap('#solo-album .solo-primary:enabled');
  await p.tap('.action-confirm [value=ok]');await wait('#solo-album[data-mode=detail] canvas');
  assert.equal((await list(p))[0].look.body,'female');
  await p.tap('#solo-album .solo-delete');await p.tap('.action-confirm [value=ok]');
  await wait('.solo-grid');assert.deepEqual(await list(p),[]);
  await close();
  assert.deepEqual(await wallet(),before);
  assert.deepEqual(errors,[]);
  console.log('PASS solo reward, model switch, private album practice, save, reconnect, retake, delete and account isolation.');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
