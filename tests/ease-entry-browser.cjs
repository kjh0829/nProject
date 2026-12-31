// Dropped acknowledgements are not negative receipts. All requests here go to
// the in-memory service, including the successful writes whose responses we lose.
const {chromium}=require('playwright');
const {join}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const port=29710,origin='http://127.0.0.1:'+port;
 const server=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>server.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const errors=[];
  async function start(name){
   const page=await browser.newPage({viewport:{width:393,height:648},locale:'ko-KR',hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   page.setDefaultTimeout(18000);
   await page.goto(origin+'/?lang=ko');
   await page.tap('#open-register');
   await page.fill('#user',name);await page.fill('#pass','new-member-180');
   return page;
  }
  const p=await start('첫코디A');
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,name+'.png')});};
  const until=fn=>p.waitForFunction(fn);
  const back=async()=>{await p.goBack();await until(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);};
  const profile=async()=> (await (await p.request.get(origin+'/api/profile')).json()).member;
  let registrations=0;
  await p.route('**/api/register',async route=>{
   registrations++;
   assert.ok((await route.fetch()).ok());
   // No cookie reached this browser. A lost response cannot authorize a retry.
   await p.context().clearCookies();
   await route.abort('internetdisconnected');
  });
  await p.tap('[value=register]');await p.tap('#join-accept');
  await p.waitForSelector('button[value=login]:enabled:has-text("로그인해 보기")');
  assert.match(await p.innerText('#access output'),/먼저 로그인/);
  await shot('entry-register');
  await p.tap('[value=login]');
  await p.waitForSelector('#first-open');
  await until(()=>window.runway?.summary?.level>0);
  assert.equal(registrations,1);

  let attempts=0,down=false;
  await p.route('**/api/profile',route=>down?route.abort('internetdisconnected'):route.continue());
  await p.route('**/api/wallet',async route=>{
   const input=route.request().postDataJSON();
   if(input.action!=='saveFirstLook')return route.continue();
   attempts++;
   if(attempts===2){
    assert.equal(input.args[0].set,'lagoon');
    assert.ok((await (await route.fetch()).json()).ok);
    down=true;
   }
   await route.abort('internetdisconnected');
  });
  await p.tap('#first-open');await p.tap('#first-sets [value=lagoon]');
  await p.tap('#first-save:enabled');
  await until(()=>document.querySelector('#first-state').innerText.includes('미지급'));
  assert.equal((await profile()).value.debut,undefined);
  await shot('entry-unpaid');
  await p.tap('#first-save:enabled');
  await until(()=>document.querySelector('#first-state').innerText.includes('연결 후'));
  assert.equal((await profile()).value.debut.set,'lagoon');
  assert(await p.isDisabled('#first-sets [value=dusk]'));
  await shot('entry-check');
  await p.tap('#first-save:enabled');
  await until(()=>!document.querySelector('#first-save').disabled);
  assert.equal(attempts,2);
  down=false;await p.evaluate(()=>dispatchEvent(new Event('online')));
  await until(()=>!document.querySelector('#first-dialog').open&&runway.value.debut?.set==='lagoon');
  await p.waitForSelector('#rp-notice:has-text("라군")');
  await shot('entry-received');
  assert.equal(attempts,2);
  await p.unroute('**/api/profile');await p.unroute('**/api/wallet');
  await until(()=>!history.state?.runwayDialog);
  await p.reload();await p.waitForSelector('#rp-gift');
  assert.equal((await profile()).value.equipped.top,'top-mint');
  assert(!await p.isVisible('#first-open'));
  await p.tap('#rp-dock a[href="#play"]');await p.waitForSelector('#play:not([hidden])');
  await p.evaluate(()=>location.hash='avatar?view=shop');await p.waitForSelector('#avatar-items button');
  await p.tap('.player-coins');await p.waitForSelector('#earn-dialog[open]');await back();
  assert.equal(new URL(p.url()).hash,'#avatar?view=shop');
  assert(await p.isVisible('#avatar-items button'));
  await shot('entry-shop');
  await p.goBack();await p.waitForSelector('#play:not([hidden])');
  await p.close();

  // Response body lost, but an authentic cookie and matching profile are available.
  const b=await start('첫코디B');
  await b.route('**/api/register',async r=>{
   const response=await r.fetch();
   await r.fulfill({response,body:'{'});
  });
  await b.tap('[value=register]');await b.tap('#join-accept');await b.waitForSelector('#first-open');
  await b.tap('#first-skip');await b.waitForSelector('#welcome-look[hidden]',{state:'attached'});
  await b.reload();
  await b.waitForSelector('#deferred-look:has-text("첫 코디")');
  assert(!await b.isVisible('#rp-gift [data-ready]'));
  for(const width of [320,393]){
   await b.setViewportSize({width,height:width===320?568:648});
   assert(await b.locator('#deferred-look').evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1));
  }
  if(process.env.RUNWAY_SHOTS)await b.screenshot({path:join(process.env.RUNWAY_SHOTS,'entry-later.png')});
  await b.tap('#rp-gift');await b.tap('.debut-gift');await b.waitForSelector('#first-save:enabled');
  await b.goBack();await b.waitForSelector('#first-dialog',{state:'hidden'});
  assert.equal(new URL(b.url()).hash,'#hub?tab=rewards');
  await b.tap('.debut-gift');await b.tap('#first-play:enabled');
  await b.waitForFunction(()=>!document.querySelector('dialog[open]')&&!!runway.value.debut);
  await b.tap('#rp-dock a[href="#home"]');
  await b.waitForSelector('#home:not([hidden])');
  assert.doesNotMatch(await b.innerText('#deferred-look'),/첫 코디/);
  assert.equal(await b.evaluate(()=>runway.value.equipped.top),'top-stripe');
  await b.close();
  const c=await start('첫코디C');
  await c.tap('[value=register]');await c.tap('#join-accept');await c.tap('#first-open');await c.tap('#first-play:enabled');
  await c.waitForURL(url=>url.hash==='#challenge?journey=1');
  await c.goBack();await c.waitForSelector('#home:not([hidden])');
  assert(!await c.isVisible('#first-dialog'));
  assert.deepEqual(errors,[]);
  console.log('PASS sign-up with and without session, lost gift receipt, exact first look, later gift, Back and play');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
