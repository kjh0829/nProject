// A single private test profile receives a fixture gift. No paid orders,
// real accounts, real database files or real operator actions.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29546';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,
  env:{COMMUNITY:'on',MEMBER_MODE:'fixture',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29546,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:393,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(15000);
  const api=async(route,data)=>{
   const r=await p.request.fetch(origin+'/api/'+route,{method:data?'POST':'GET',headers:{origin},data});
   assert(r.ok(),route+' '+r.status());return r.json();
  };
  const shot=async file=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'box-'+file+'.png')});
  };
  const profile=async()=>(await api('profile')).member;
  await api('register',{name:'수집과리본',password:randomUUID()});
  const {owner}=await profile();
  const club=(action,opts)=>api('club',{action,owner,request:randomUUID(),...opts});
  await club('mail',{amount:6,target:owner,message:'리본 시험',reason:'모바일 검사'});
  const gift=(await api('club')).missions.find(q=>q.mail);
  await club('collect',{refs:[gift.ref]});
  await p.goto(origin+'/?lang=ko#home');
  await p.waitForFunction(()=>window.runway?.value.routine);
  await p.evaluate(async()=>{
   const api=await import('/avatar-store.mjs');
   const {createCampaignPuzzle,applyMove,bestHint}=await import('/puzzle-core.mjs');
   const {boxState}=await import('/theme-boxes.mjs');
   const {chapters}=await import('/campaign.mjs');
   for(let id=1;id<=20;id++){
    let state=createCampaignPuzzle(id);
    while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
    if(!(await api.claimAvatarGame({kind:'journey',state})).ok)throw Error('journey '+id);
   }
   if(!(await api.claimWardrobeRewards(['shoe','skirt','top','gold'].map(k=>'citrus-lane-'+k))).ok)throw Error('reward');
   for(const {id:region} of chapters.slice(0,4)){
    const {key}=boxState(runway.value,runway,region);
    if(!(await api.openThemeBox({region,key,kind:'free'})).ok)throw Error('open '+region);
   }
  });
  const target='m-citrus-lane-shoe';
  const go=async lang=>{
   await p.goto(origin+'/?lang='+lang+'&target=1#avatar?boxGoal='+target);
   await p.waitForSelector('#theme-box[open] .bx-goal');
   await p.waitForSelector('.bx-item[aria-pressed=true] canvas');
   assert.match(await p.innerText('.bx-rule'),/1\/7/);
  };
  const check=async selector=>{
   const bad=await p.locator(selector).evaluateAll(nodes=>nodes.filter(el=>{
    const r=el.getBoundingClientRect();
    return r.width<43.9||r.height<43.9||r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
      el.scrollWidth>el.clientWidth+1||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }).map(el=>[el.innerText,el.getBoundingClientRect().toJSON()]));
   assert.deepEqual(bad,[],selector);
  };
  const closed=()=>p.waitForFunction(()=>!document.querySelector('#ribbon-routes[open]')&&!history.state?.runwayDialog);
  for(const lang of ['en','ko']){
   await go(lang);
   for(const [width,height] of [[320,568],[568,320],[667,315],[393,680]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
    await shot(lang+width);
    await check('#theme-box .bx-intent button,#theme-box .bx-ways,#theme-box .bx-open');
    await p.tap('.bx-ways');
    await p.waitForSelector('#ribbon-routes .ribbon-money');
    assert.match(await p.innerText('.ribbon-money'),/6 → 1/);
    await shot('trade-'+lang+width);
    await check('#ribbon-routes button');
    await p.tap('.ribbon-tabs button:nth-child(2)');
    await shot('free-'+lang+width);
    await check('#ribbon-routes button');
    await p.tap('.ribbon-tabs button:nth-child(3)');
    assert.match(await p.innerText('.ribbon-body'),/1\/7/);
    await shot('odds-'+lang+width);
    await check('#ribbon-routes button');
    await p.tap('#ribbon-routes .bx-close');await closed();
   }
  }
  await p.tap('.bx-goal');
  await p.waitForSelector('.bx-goal[aria-pressed=true]');
  assert.equal((await profile()).value.collection.wish,target);
  await p.tap('.bx-ways');
  await p.tap('.ribbon-action');
  await p.tap('.ribbon-confirm button:first-child');
  assert.equal((await api('ribbon',{owner,action:'quote'})).stars,6);
  await p.tap('.ribbon-action');
  await shot('confirm');
  let traded=0;
  await p.route('**/api/ribbon',async route=>{
   if(route.request().postDataJSON().action!=='exchange')return route.continue();
   traded++;
   const credited=await route.fetch();
   assert(credited.ok());
   return route.abort('internetdisconnected');
  });
  await p.tap('.ribbon-confirm .ribbon-action');
  await p.waitForSelector('.ribbon-body strong:has-text("이번 주 교환 완료")');
  await shot('paid');
  await p.tap('.ribbon-action');await closed();
  await p.waitForSelector('.bx-pick:enabled');
  await shot('pick');
  await p.tap('.bx-pick');await p.tap('.bx-confirm');
  await p.waitForSelector('.bx-try');
  assert((await profile()).value.owned.includes(target));
  const after=await api('ribbon',{owner,action:'quote'});
  assert.equal(after.ribbons,0);assert.equal(after.stars,1);
  assert.equal(traded,1,'Never repeat a spend after losing the response');
  await p.goto(origin+'/?lang=ko&ledger=1#hub?tab=history&view=stars');
  await p.waitForSelector('.weekly-ribbon-link');
  await p.tap('.weekly-ribbon-link');
  await p.waitForSelector('.ribbon-body strong:has-text("이번 주 교환 완료")');
  assert.deepEqual(errors,[]);
  console.log('PASS paid odds, pin, quoted weekly trade, cancel, choice and ledger on KO/EN mobile');
 }finally{await browser?.close();app.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
