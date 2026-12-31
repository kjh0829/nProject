// One private player, one model, no operator grants or production data.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29664';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'preview',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29664,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:393,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  p.setDefaultTimeout(18000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  const created=await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'상자경로',password:randomUUID()}});
  assert(created.ok());
  await p.goto(origin+'/?lang=ko#home');
  await p.waitForFunction(()=>window.runway?.value.routine);
  await p.evaluate(async()=>{
   const api=await import('/avatar-store.mjs');
   const {createCampaignPuzzle,bestHint,applyMove}=await import('/puzzle-core.mjs');
   async function save(name,arg){
    const result=await api[name](arg);
    if(!result.ok)throw Error(name+' '+result.reason);
   }
   await save('saveFirstLook',{body:'female',hair:'hair-peach',skin:'peach',face:'smile',set:'berry'});
   for(let id=1;id<=5;id++){
    let state=createCampaignPuzzle(id);
    while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
    await save('claimAvatarGame',{kind:'journey',state});
   }
   await save('claimWardrobeRewards',['citrus-lane-skirt','citrus-lane-top','citrus-lane-gold']);
   // Spend down to exactly 90 P using the active prices, without operator grants.
   const {catalog}=await import('/wardrobe-core.mjs'),{salePrice}=await import('/collection-core.mjs');
   const {avatarBalance}=await import('/avatar-core.mjs');
   const gap=avatarBalance(runway.value)-90,combinations=new Map([[0,[]]]);
   for(const it of catalog.filter(i=>!i.reward&&!i.box&&!i.body&&!runway.value.owned.includes(i.id)&&salePrice(i)>0)){
    for(const [n,items] of [...combinations]){
     const amount=n+salePrice(it);
     if(amount<=gap&&(!combinations.has(amount)||combinations.get(amount).length>items.length+1))
      combinations.set(amount,[...items,it.id]);
    }
   }
   for(const id of combinations.get(gap))await save('purchaseAvatar',id);
   if(avatarBalance(runway.value)!==90)throw Error('wrong balance');
  });
  const tap=s=>p.tap(s);
  const shot=async file=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'collection-'+file+'.png')});
  };
  const sizes=async(selector,name)=>{
   for(const [width,height] of [[320,568],[360,640],[667,315],[393,680]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(180);
    await shot(name+width);
    const rect=await p.locator(selector).evaluate(el=>{
     const r=el.getBoundingClientRect();
     return [el.scrollWidth-el.clientWidth,-r.left,r.right-innerWidth,r.bottom-innerHeight,-r.top,44-r.height];
    });
    assert(rect.every(n=>n<=1),name+width+' '+rect);
   }
  };
  await p.goto(origin+'/?lang=ko&test=pick#avatar?item=citrus-lane-shoe&choose=1');
  await p.waitForSelector('#reward-choice[open]');
  await tap('[data-piece="m-citrus-lane-shoe"]');
  await tap('[data-piece="citrus-lane-shoe"]');
  await tap('.choice-confirm');await tap('#accept-prize');
  await p.waitForSelector('#prize-continue');
  await sizes('#prize-continue','prize');
  await tap('#prize-continue button:first-of-type');
  await p.waitForFunction(()=>runway.value.equipped.shoes==='citrus-lane-shoe');
  await tap('#lookbook-open');
  await tap('#lookbook .album-stats summary');
  assert.match(await p.innerText('.album-owned'),/\/227/);
  await tap('.album-owned button');
  assert.match(await p.innerText('.album-owned'),/\/404/);
  await sizes('#lookbook .album-owned','counts');
  await tap('#lookbook .album-close');
  // The dialog consumes a history entry asynchronously. Finish that Back
  // first so it cannot cancel the next navigation on a slower device.
  await p.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
  const id='m-citrus-lane-shoe',target='[data-box-item="'+id+'"]';
  await p.evaluate(id=>{location.hash='avatar?boxGoal='+id;},id);
  await p.waitForSelector('.bx-costs');
  assert.match(await p.innerText('.bx-costs'),/0%/);
  await tap('.bx-open');await tap('.bx-back');
  await p.waitForSelector(target+'[aria-pressed=true]');
  assert.match(await p.innerText('.bx-costs'),/1\/7/);
  await tap('.bx-open');
  await p.waitForSelector('.earn-box-back');
  assert.match(await p.innerText('#earn-dialog'),/30 P 더 필요/);
  await shot('earn');
  const spent=await p.evaluate(()=>runway.value.spent);
  await tap('.earn-option[href="#hub?tab=rewards"]');
  await p.waitForSelector('.reward-box-return');
  await sizes('.reward-box-return','rewards');
  await tap('.reward-box-return');
  await p.waitForSelector('#theme-box[open] '+target+'[aria-pressed=true]');
  assert.equal(await p.evaluate(()=>runway.value.spent),spent);
  await tap('.bx-open');
  await p.waitForSelector('.earn-box-back');
  await tap('.earn-option[href*="mode=score"]');
  for(let i=0;i<20;i++){
   await p.waitForSelector('#puzzle-hint:enabled');
   await p.evaluate(()=>{
    const board=document.getElementById('puzzle-board');
    document.getElementById('puzzle-hint').click();
    const pair=[...board.children].map((el,i)=>el.matches('.hinted')?i:null).filter(i=>i!==null);
    if(pair.length!==2)throw Error('missing hint');
    pair.forEach(i=>board.children[i].click());
   });
  }
  await p.waitForSelector('.round-sheet[open] .round-box-return');
  await sizes('.round-box-return','return');
  const checks=[];
  p.on('request',req=>{if(req.url().includes('/api/profile'))checks.push(req.url());});
  await tap('.round-box-return');
  await p.waitForSelector('#theme-box[open] '+target+'[aria-pressed=true]');
  assert(checks.length>0);
  assert.equal(await p.evaluate(()=>runway.value.spent),spent);
  await p.waitForSelector('.bx-item[aria-pressed=true] canvas');
  await shot('review');
  await tap('.bx-open');await p.waitForSelector('.bx-confirm');
  await tap('.bx-back');
  const owned=await p.evaluate(()=>Object.keys(runway.value.boxes)[0]);
  await tap('[data-box-item="'+owned+'"]');
  assert.match(await p.innerText('.bx-rule'),/이미 보유/);
  assert.equal(await p.locator('.bx-open,.bx-confirm,.bx-pick').count(),0);
  await tap('.bx-back');await p.waitForSelector('.bx-open');
  assert.equal(await p.evaluate(()=>runway.value.spent),spent);
  assert.deepEqual(errors,[]);
  console.log('PASS model and combined counts, prize, 90 P → free play → same live box, no auto spend');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
