// Mobile menu across a first visit, a real saved tour and a test-only late tour.
// Isolated preview process. Never reads the running server or the cloud database.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
const {chromium,webkit}=require('playwright');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29567';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'fixture',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29567,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const errors=[],issues=[];
  const make=async()=>{
   const p=await browser.newPage({viewport:{width:393,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR',timezoneId:'Asia/Seoul'});
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);return p;
  };
  const post=async(p,route,data)=>{
   const reply=await p.request.post(origin+'/api/'+route,{data,headers:{origin}});
   assert(reply.ok(),route+' '+reply.status());return reply.json();
  };
  const profile=async p=>(await (await p.request.get(origin+'/api/profile')).json()).member;
  const page=await make();
  const dock=key=>page.tap('#rp-dock [href="#'+key+'"]');
  const size=async(p,name,sizes=[[320,568],[393,680],[667,315],[844,390]])=>{
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(180);
    const problems=await p.evaluate(()=>{
     const bad=[],root=document.documentElement;
     if(root.scrollWidth>innerWidth+1||root.scrollHeight>innerHeight+1)bad.push('page '+root.scrollWidth+'x'+root.scrollHeight);
     const view=document.body.dataset.view;
     const modes=document.querySelector('#play').classList;
     const visible=selector=>[...document.querySelectorAll(selector)].filter(e=>e.offsetWidth);
     if(view==='play'){
      const total=modes.contains('xp-only')?3:modes.contains('events-only')?2:5;
      if(visible('.rp-games>*').length!==total)bad.push('games');
     }
     for(const el of visible('header .player-tools a, header a.logo,#'+view+' :is(a,button),#rp-dock a')){
      const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      if(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5||r.height<43.9||r.width<43.9||
         !el.contains(hit)||el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)
       bad.push([el.id||el.innerText,r.x,r.y,r.width,r.height,el.scrollWidth,el.scrollHeight,hit?.id]);
     }
     return bad;
    });
    if(problems.length)issues.push([name,width,problems]);
    if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'menu-'+name+'-'+width+'.png')});
   }
   await p.setViewportSize({width:393,height:680});
  };
  const solve=async(p,indices)=>p.evaluate(async indices=>{
   const {claimAvatarGame}=await import('/avatar-store.mjs');
   const {order}=await import('/campaign.mjs');
   const {bestHint,applyMove,createCampaignPuzzle}=await import('/puzzle-core.mjs');
   for(const index of indices){
    let state=createCampaignPuzzle(order.at(index));
    while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
    if(state.status!=='won'||!(await claimAvatarGame({kind:'journey',state})).ok)throw Error('stage '+index);
   }
  },indices);
  await post(page,'register',{name:'여행준비',password:randomUUID()});
  await page.goto(origin+'/?lang=ko#home');
  await page.waitForSelector('#first-skip');await page.waitForSelector('[data-home-avatar] canvas');
  assert.match(await page.innerText('#home-prize'),/지역 별/);
  await size(page,'first');
  await page.tap('#first-skip');await page.waitForSelector('#deferred-look');
  await page.tap('#deferred-look');await page.waitForSelector('#first-save:enabled');
  await page.goBack();await page.waitForSelector('#first-dialog',{state:'hidden'});
  assert.equal(new URL(page.url()).hash,'#home');
  await solve(page,[0,1]);await page.reload();
  await page.waitForSelector('#home-prize[data-choose-ready]');
  assert.match(await page.innerText('#home-prize'),/신발/);
  await page.waitForSelector('#rp-gift [data-ready]:visible');
  await size(page,'return');
  const snapshot=await profile(page);
  for(const lang of ['ko','en']){
   await page.goto(origin+'/?lang='+lang+'#home');await page.waitForSelector('#deferred-look');
   await dock('play');await page.waitForSelector('#play-stage:not(:empty)');
   assert.match(await page.innerText('#play-stage'),lang==='ko'?/스테이지 3/:/Stage 3/);
   assert.equal(await page.getAttribute('#play-continue','href'),await page.getAttribute('[data-menu-journey-action]','href'));
   assert.equal(await page.locator('.season-mark:visible').count(),1);
   assert.equal(await page.locator('#play .rp-heading a:visible').count(),1);
   await size(page,'play-'+lang);
   await page.tap('[data-art=events]');await page.waitForSelector('#play.events-only [data-fair=season]');
   assert.equal(await page.locator('.season-mark:visible').count(),2);
   await size(page,'events-'+lang);
   await page.goBack();await page.waitForSelector('#play-continue');
   await page.tap('#play-continue');await page.waitForSelector('#puzzle-hint:enabled');
   assert.match(new URL(page.url()).hash,/^#challenge\?journey=/);
   await page.goBack();await page.waitForSelector('#play-map');
   await page.evaluate(()=>location.hash='play?xp=1');await page.waitForSelector('#play.xp-only [data-fair=boss]');
   await size(page,'xp-'+lang);
  }
  const after=await profile(page);
  assert.deepEqual(after.records,snapshot.records);
  assert.deepEqual(after.value,snapshot.value);
  // Only the preview's dedicated tester may unlock the late region.
  const admin=(action,extra={})=>post(page,'club',{owner:snapshot.owner,action,reason:'모바일 목표 확인',request:randomUUID(),...extra});
  const {name,password}=await admin('tester');
  const late=await make();
  await post(late,'login',{name,password});
  const player=await profile(late);
  assert(player.testing);
  await admin('unlock',{target:player.owner,amount:156,rev:player.rev});
  await late.goto(origin+'/?lang=ko#play');
  await late.waitForSelector('#play-continue:has-text("156")');
  await size(late,'late');
  await solve(late,[-1]);
  await late.reload();await late.waitForSelector('#play-continue[href="#play?style=regions"]');
  assert.equal(Object.keys((await profile(late)).records).length,156);
  await late.tap('#play-continue');await late.waitForSelector('.style-item strong');
  assert.equal(await late.locator('#style-goals .style-item strong').count(),6);
  assert.equal(await late.locator('#style-goals .goal-unlock').count(),0);
  if(process.env.RUNWAY_SHOTS)await late.screenshot({path:join(process.env.RUNWAY_SHOTS,'menu-complete.png')});
  await late.tap('#rp-dock [href="#home"]');await late.waitForSelector('[data-menu-journey-action][href="#play?style=regions"]');
  assert.deepEqual(errors,[]);
  assert.deepEqual(issues,[],JSON.stringify(issues));
  console.log('PASS mobile home, later gift, returning tour, events, season XP, late region and 156-stage completion');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
