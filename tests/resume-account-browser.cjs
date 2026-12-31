// Isolated mobile account checks. Only testing state is in this process.
const {chromium}=require('playwright');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const origin='http://127.0.0.1:29632';

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29632,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const size={width:393,height:648};
  const p=await browser.newPage({viewport:size,isMobile:true,hasTouch:true,locale:'ko-KR',reducedMotion:'reduce'});
  const errors=[],writes=[];
  const shot=label=>process.env.RUNWAY_SHOTS?p.screenshot({path:join(process.env.RUNWAY_SHOTS,'account-'+label+'.png')}):null;
  const hash=target=>p.evaluate(h=>location.hash=h,target);
  const settle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const account=async()=>{
   await hash('hub?tab=account');
   await p.waitForSelector('#hub .account-panel');
  };
  p.setDefaultTimeout(9500);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  p.on('request',r=>{
   if(r.method()==='POST'&&r.url()===origin+'/api/club')writes.push(r.postDataJSON().action);
  });
  // Use the ordinary account to avoid accidentally testing only admin controls.
  const password='isolated-pass-165',name='테스트회원';
  const admin=await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'임시운영자',password}});
  assert(admin.ok());
  await p.context().clearCookies();
  await p.goto(origin+'/?lang=ko');
  await p.tap('#open-register');
  await p.fill('#user',name);await p.fill('#pass',password);
  await p.tap('[value=register]');await p.tap('#join-accept');await p.tap('#first-skip');
  await p.waitForFunction(()=>window.runway?.value&&!runway.value.welcomeLook);
  await account();
  assert.equal(await p.evaluate(()=>Boolean(runway.admin)),false);

  await p.context().setOffline(true);
  await p.tap('#rp-gift');
  await p.waitForSelector('#hub [data-retry-read]');
  assert.match(await p.innerText('#hub article'),/연결/);
  assert.doesNotMatch(await p.innerText('#hub article'),/Failed to fetch/);
  await shot('offline');
  await p.context().setOffline(false);
  await p.waitForSelector('#hub .reward-grid');
  assert.equal(await p.locator('#hub [data-retry-read]').count(),0);
  assert.deepEqual(writes,[]);

  // A 300px virtual keyboard leaves just 268px. The invalid field and the
  // correction message both need to be visible after submitting.
  await account();
  await p.tap('#hub .account-grid button:nth-child(2)');
  const repeat='#fields label:nth-child(3) input';
  await p.fill('#fields label:nth-child(1) input',password);
  await p.fill('#fields label:nth-child(2) input',password+'A');
  await p.fill(repeat,password+'B');
  await p.setViewportSize({width:320,height:568});
  await p.evaluate(()=>{
   Object.defineProperties(visualViewport,{height:{configurable:true,value:268},offsetTop:{configurable:true,value:0}});
   visualViewport.dispatchEvent(new Event('resize'));
  });
  const submit='#hub dialog footer .solid';
  await p.tap(submit);
  await p.waitForSelector('#hub [aria-invalid=true]');
  await settle();
  assert.match(await p.innerText('#hub [role=alert]'),/일치/);
  assert(await p.locator(repeat).evaluate(input=>{
   const r=input.getBoundingClientRect(),a=document.querySelector('#hub [role=alert]').getBoundingClientRect();
   const region=document.querySelector('#fields').getBoundingClientRect();
   const bottom=document.querySelector('#hub footer').getBoundingClientRect().bottom;
   return input===document.activeElement&&r.top>=region.top&&r.bottom<=region.bottom&&r.bottom<=a.top&&bottom<=268;
  }));
  await shot('mismatch');
  await p.fill(repeat,password+'A');
  assert.equal(await p.innerText('#hub [role=alert]'),'');
  await p.evaluate(()=>{
   delete visualViewport.height;delete visualViewport.offsetTop;
   visualViewport.dispatchEvent(new Event('resize'));
  });
  await p.tap('#cancel');
  await p.waitForFunction(()=>!history.state?.runwayDialog);
  await p.setViewportSize(size);

  // Hold a real write until after Back. Its status is visible and the action
  // cannot be posted a second time while the server is responding.
  const held=Promise.withResolvers();
  await p.route('**/api/club',async route=>{
   if(route.request().method()==='POST')await held.promise;
   await route.continue();
  });
  await p.tap('#hub .account-grid button:first-child');
  await p.fill('#fields input','새닉네임');
  await p.tap(submit);
  await p.waitForSelector('#hub dialog[open] footer .solid:disabled');
  assert.match(await p.innerText(submit),/처리 중/);
  await p.goBack();
  await shot('saving');
  assert(await p.isVisible('#hub dialog[open]'));
  held.resolve();
  await p.waitForSelector('#hub dialog[open]',{state:'hidden'});
  await p.waitForFunction(()=>document.querySelector('#hub .account-panel h2')?.innerText==='새닉네임');
  await p.unroute('**/api/club');
  assert.deepEqual(writes,['nick']);

  // A failed write should keep the draft but never auto-submit on reconnect.
  await p.tap('#hub .account-grid button:first-child');
  await p.fill('#fields input','나중에저장');
  await p.context().setOffline(true);
  await p.tap(submit);
  await p.waitForSelector('#hub dialog [role=alert]:not(:empty)');
  assert.match(await p.innerText('#hub dialog [role=alert]'),/결과를 확인하지/);
  assert.equal(await p.inputValue('#fields input'),'나중에저장');
  const fresh=p.waitForResponse(r=>r.url()===origin+'/api/club'&&r.request().method()==='GET'&&r.ok());
  await p.context().setOffline(false);
  await fresh;
  assert.deepEqual(writes,['nick','nick']);
  assert.equal(await p.inputValue('#fields input'),'나중에저장');
  await p.tap('#cancel');
  await p.waitForFunction(()=>!history.state?.runwayDialog);

  const owner=await p.evaluate(()=>runway.owner);
  const recovery=await p.request.post(origin+'/api/club',{headers:{origin,'x-player':owner},data:{owner,action:'recovery',password}});
  assert(recovery.ok());
  const {code}=await recovery.json();
  await hash('read');
  const logout='.member-account button:not(.sync-state)';
  await p.waitForSelector(logout);
  await p.context().setOffline(true);
  await p.tap(logout);
  await p.waitForSelector('#logout-status[open] button');
  assert.match(await p.innerText('#logout-status'),/확인하지 못했어요/);
  await shot('logout');
  await p.context().setOffline(false);
  await settle();
  assert(await p.isVisible('#logout-status[open]'));
  await p.tap('#logout-status button:first-of-type');
  await p.waitForSelector('#user');
  assert.equal((await (await p.request.get(origin+'/api/profile')).json()).member,null);

  // A delayed reset response must leave the login form ready, even if the
  // player tries to switch modes while waiting.
  await p.tap('#switch');
  await p.fill('#user',name);await p.fill('#pass',password+'2');await p.fill('#code',code);
  const release=Promise.withResolvers();
  await p.route('**/api/reset',async route=>{
   const response=await route.fetch();
   await release.promise;
   await route.fulfill({response});
  });
  await p.tap('[value=reset]');
  await p.waitForSelector('[value=reset]:disabled');
  assert(await p.isDisabled('#switch'));
  await p.locator('#switch').evaluate(b=>b.click());
  assert(await p.isVisible('#recover'));
  release.resolve();
  await p.waitForSelector('[value=login]:enabled');
  assert.equal(await p.inputValue('#code'),'');
  assert.equal(await p.inputValue('#pass'),'');
  assert(!await p.isVisible('#recover'));
  assert.match(await p.innerText('#access output'),/새 비밀번호로 로그인/);
  await shot('reset');
  await p.fill('#pass',password+'2');await p.tap('[value=login]');
  await p.waitForFunction(()=>window.runway?.owner);
  assert.equal(await p.evaluate(()=>runway.owner),owner);
  // The server may already have ended the session when the response was lost.
  await hash('read');
  await p.route('**/api/logout',async route=>{
   await route.fetch();
   await route.abort();
  },{times:1});
  await p.tap(logout);
  await p.waitForSelector('#logout-status[open] button');
  assert.equal((await (await p.request.get(origin+'/api/profile')).json()).member,null);
  await p.tap('#logout-status button:first-of-type');
  await p.waitForSelector('#user');
  assert.deepEqual(errors,[]);
  console.log('PASS reconnect, keyboard mismatch, slow nickname, offline sign-out retry and reset race');
 }finally{await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
