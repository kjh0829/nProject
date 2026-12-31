// Mobile preview only. No real members, contact address or outgoing requests.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const port=29182,origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on',
  PUBLIC_SUPPORT_EMAIL:'team@example.invalid',PUBLIC_OPERATOR:'Runway <QA>',PUBLIC_PRIVACY:'Example disclosure.'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.on('error',no).listen(port,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const mobile={isMobile:true,hasTouch:true,viewport:{width:320,height:568},locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'};
  const staff=await browser.newPage(mobile),p=await browser.newPage(mobile),errors=[];
  for(const page of [staff,p]){
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(15000);
  }
  const shot=async file=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:process.env.RUNWAY_SHOTS+'/'+file+'.png'});
  };
  const password='qa-password-207',name='비공개검사';
  const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const admin=await staff.request.post(origin+'/api/register',{headers:{origin},data:{name:'시험운영자',password}});
  assert.ok(admin.ok());
  for(const lang of ['en','ko']){
   await p.goto(origin+'/?lang='+lang);
   await p.tap('#open-login');await p.tap('#access-policy');
   await p.tap('#member-terms details:nth-of-type(2) summary');
   assert.match(await p.innerText('#member-terms'),/Runway <QA>/);
   assert.match(await p.innerText('#member-terms'),/Example disclosure/);
   assert.equal(await p.getAttribute('#member-terms a','href'),'mailto:team@example.invalid');
   await fit();await shot('privacy-'+lang);
   await p.tap('#notice-close');
   await p.waitForFunction(()=>!history.state?.runwayDialog);
  }
  await p.fill('#user',name);await p.fill('#pass',password);
  await p.tap('[value=register]');await p.tap('#join-accept');await p.tap('#first-skip');
  await p.evaluate(()=>location.hash='hub?tab=account');
  await p.tap('#hub .account-name .button');
  await p.getByText('문의하기',{exact:true}).tap();
  const message='첫 화면이 열리지 않아요. <b>내용 확인</b>';
  await p.fill('#fields textarea',message);
  await fit();await shot('new-case');
  await p.tap('#hub footer .solid');
  const ref=p.locator('#hub .support-case summary').first();
  await ref.waitFor();
  const ticket=(await ref.innerText()).match(/RP-[A-F0-9]{12}/)[0];
  await ref.tap();
  assert.equal(await p.innerText('.support-case p'),message);
  assert.equal(await p.locator('.support-case p b').count(),0);
  await staff.goto(origin+'/#hub?tab=manage');
  await staff.locator('summary').filter({hasText:'비공개 문의 · 1'}).tap();
  await staff.locator('.support-case summary').filter({hasText:ticket}).tap();
  await staff.getByText('답변 작성',{exact:true}).tap();
  await staff.fill('#fields textarea','연결 상태를 확인해 주세요.');
  await staff.tap('#hub footer .solid');
  await staff.locator('summary').filter({hasText:'비공개 문의 · 0'}).waitFor();
  await p.getByText('새로고침',{exact:true}).tap();
  await p.locator('summary').filter({hasText:'답변 완료'}).tap();
  await p.getByText('연결 상태를 확인해 주세요.',{exact:true}).waitFor();
  await fit();await shot('case-reply');
  await p.tap('#hub .account-name a');
  await p.getByText('회원 탈퇴 예약',{exact:true}).tap();
  await p.fill('#fields input',password);
  await p.tap('#hub footer .solid');
  await p.waitForSelector('#access');
  for(const cancel of [false,true]){
   await p.fill('#user',name);await p.fill('#pass',password);
   p.once('dialog',d=>cancel?d.accept():d.dismiss());
   await p.tap('[value=login]');
   if(!cancel){
    await p.getByText('탈퇴 예약을 유지합니다.',{exact:true}).waitFor();
    assert.equal((await (await p.request.get(origin+'/api/profile')).json()).member,null);
   }
  }
  await p.waitForSelector('#rp-gift');
  assert.equal(await p.evaluate(()=>runway.name),name);
  assert.deepEqual(errors,[]);
  console.log('PASS mobile bilingual terms, private support and reply, explicit account restoration');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
