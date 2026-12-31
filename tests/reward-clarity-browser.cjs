// The first two stage clears can unlock both points and a separate shoe choice.
const {chromium,webkit}=require('playwright');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29811';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'preview',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29811,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:393,height:680},reducedMotion:'reduce',locale:'ko-KR',timezoneId:'Asia/Seoul'});
  page.setDefaultTimeout(12000);
  const problems=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const created=await page.request.post(origin+'/api/register',{headers:{origin},data:{name:'코디연습',password:randomUUID()}});
  assert.ok(created.ok());
  const check=async (name,sizes=[[320,568],[393,680],[667,315]])=>{
   for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(140);
    const failures=await page.evaluate(()=>{
     const doc=document.documentElement,bad=[],dock=document.querySelector('#rp-dock').getBoundingClientRect();
     if(doc.scrollWidth>innerWidth+1||doc.scrollHeight>innerHeight+1)bad.push(['overflow',doc.scrollWidth,doc.scrollHeight]);
     for(const el of document.querySelectorAll('#hub article :is(button,a)')){
      const r=el.getBoundingClientRect();
      if(!r.width)continue;
      if(r.width<43.9||r.height<43.9||r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1||
         (r.bottom>dock.top&&r.right>dock.left&&r.left<dock.right&&r.top<dock.bottom)||
         !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push([el.innerText,r.x,r.y,r.width,r.height]);
     }
     return bad;
    });
    if(failures.length)problems.push([name,width,failures]);
    if(process.env.RUNWAY_SHOTS)await page.screenshot({path:join(process.env.RUNWAY_SHOTS,name+'-'+width+'.png')});
   }
  };
  await page.goto(origin+'/?lang=ko#home');
  await page.tap('#first-skip');
  await page.waitForFunction(()=>!runway.value.welcomeLook);
  await page.tap('#rp-gift');
  await page.waitForSelector('.reward-grid');
  assert.equal(await page.locator('.reward-actions [href="#journey"]').count(),1);
  assert.equal(await page.locator('.pick-garment').count(),0);
  await check('debut');
  await page.evaluate(async()=>{
   const {claimAvatarGame}=await import('/avatar-store.mjs'),{order}=await import('/campaign.mjs'),{bestHint,applyMove,createCampaignPuzzle}=await import('/puzzle-core.mjs');
   for(const id of order.slice(0,2)){
    let state=createCampaignPuzzle(id);
    while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
    if(!(await claimAvatarGame({kind:'journey',state})).ok)throw Error('claim '+id);
   }
  });
  await page.reload();
  await page.waitForSelector('.pick-garment');
  assert.match(await page.innerText('.claim-total small'),/95 P/);
  assert.match(await page.innerText('.pick-garment'),/신발 고르기/);
  await check('points');
  const missions=async english=>{
   for(const [key,ko,en] of [
    ['day','하루에 1판 완료','Finish 1 game in a day'],
    ['week','월요일','Mon midnight'],
    ['season','오늘의 퍼즐','Daily puzzle'],
    ['set','도감과 상자','Book & boxes'],
    ['mail','첫 코디와 헤어','Choose your first outfit']
   ]){
    await page.tap('.reward-grid [href$="view='+key+'"]');
    await page.waitForSelector('.mission-panel:has-text("'+(english?en:ko)+'")');
    if(key==='season'||key==='week')assert.equal(await page.getAttribute('.weekly-style-link','href'),'#play?style=1');
    await check(key+(english?'-en':''));
    await page.tap('.mission-heading [href="#hub?tab=rewards"]');
    await page.waitForSelector('.reward-grid');
   }
  };
  await missions(false);
  await page.goto(origin+'/?lang=en#hub?tab=rewards');
  await page.waitForSelector('.pick-garment');
  assert.match(await page.innerText('.pick-garment'),/Choose shoes/);
  await check('points-en');
  await missions(true);
  const transaction=page.waitForResponse(r=>r.url()===origin+'/api/club'&&r.request().method()==='POST');
  await page.tap('.claim-total');
  await page.waitForSelector('.recent-claim');
  assert.equal((await (await transaction).json()).points,95);
  await check('receipt-en');
  await page.goto(origin+'/?lang=ko#hub?tab=rewards');
  await page.waitForSelector('.pick-garment');
  assert.equal(await page.locator('.claim-total').count(),0);
  assert.equal(await page.locator('.debut-gift').count(),1);
  await page.setViewportSize({width:320,height:568});
  await page.evaluate(()=>{
   const labels=[...document.querySelectorAll('#hub article :is(b,small,a,button)')];
   const sizes=labels.map(el=>parseFloat(getComputedStyle(el).fontSize));
   labels.forEach((el,i)=>el.style.fontSize=sizes[i]*1.3+'px');
  });
  await check('claimed-large',[[320,568]]);
  const owned=await page.evaluate(()=>runway.value.owned);
  await page.tap('.pick-garment');
  await page.waitForSelector('#reward-choice[open]');
  assert.deepEqual(await page.evaluate(()=>runway.value.owned),owned);
  assert.deepEqual(problems,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS first gift, unclaimed shoes, 95 P, mission cadence, English and Korean reward controls');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
