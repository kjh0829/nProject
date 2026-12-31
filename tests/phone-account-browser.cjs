// Private phone routes. New in-memory account for every run, never the preview DB.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin='http://127.0.0.1:29056';

function fit({controls,top,bottom}){
 const doc=document.documentElement,issues=[];
 if(doc.scrollWidth>innerWidth+1||doc.scrollHeight>innerHeight+1)issues.push('page '+doc.scrollWidth+'×'+doc.scrollHeight);
 const visible=[...document.querySelectorAll(controls)].filter(e=>e.offsetHeight);
 if(!visible.length)issues.push('empty screen');
 for(const e of visible){
  const r=e.getBoundingClientRect();
  const label=e.id||e.innerText;
  if(r.width<43.9||r.height<43.9)issues.push('small '+label);
  if(r.top<top-1||r.bottom>innerHeight-bottom+1||r.left<0||r.right>innerWidth+1)issues.push('outside '+label);
  if(e.scrollWidth>e.clientWidth+1)issues.push('text '+label);
  for(const y of [r.top+4,r.top+r.height/2,r.bottom-4]){
   if(!e.contains(document.elementFromPoint(r.left+r.width/2,y)))issues.push('covered '+label);
  }
 }
 return issues;
}

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29056,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:667,height:315},locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  const check=async(name,controls,top=0,bottom=0)=>{
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
   assert.deepEqual(await p.evaluate(fit,{controls,top,bottom}),[],name);
  };
  const navigate=async(hash,ready)=>{
   await p.evaluate(h=>location.hash=h,hash);
   await p.waitForSelector(ready);
   await p.waitForFunction(()=>scrollY===0);
  };
  const login='#access input,#access button,#lang';
  await p.goto(origin);
  await check('intro','#landing button,#open-lang');
  await p.tap('#open-login');
  await check('login',login);
  await p.tap('#switch');
  await check('password reset',login+',#no-code summary');
  await p.tap('#switch');
  await p.setViewportSize({width:320,height:568});
  await check('portrait login',login);
  const name='런웨이팝'.repeat(6);
  await p.fill('#user',name);await p.fill('#pass','preview-testing-147');
  await p.tap('[value=register]');await p.tap('#join-accept');await p.waitForSelector('#first-open');
  await p.tap('#first-open');await p.tap('#first-save:enabled');
  await p.waitForFunction(()=>window.runway?.value&&!runway.value.welcomeLook&&!document.querySelector('dialog[open]'));
  await navigate('read','#backup-open[data-state=saved]');
  assert((await p.locator('.member-account strong').innerText()).includes(name));
  assert.match(await p.locator('#backup-overview').getAttribute('title'),/마지막 자동 백업/);
  const settings='.member-account a,.member-account button,#open-pass,#backup-open,.profile-options>details>summary,#rp-dock a';
  await check('long member ID',settings);
  await p.setViewportSize({width:667,height:315});
  await check('settings after rotation',settings);
  await navigate('hub?tab=history','.history-panel .receipt');
  const rows=p.locator('.history-panel .record-list .row');
  assert.equal(await rows.count(),3);
  await check('three transactions','.history-panel .receipt summary,#hub article>nav a,#rp-dock a');
  const receipt=p.locator('.history-panel .receipt');
  await receipt.locator('summary').tap();
  await receipt.locator(':scope > small').first().waitFor();
  assert.equal(await receipt.locator(':scope > small').count(),4);
  assert(!/hair-|top-|bottom-|shoes-/.test(await receipt.innerText()));
  await receipt.locator('summary').tap();
  await p.tap('#hub nav a[href$="view=stars"]');
  await p.waitForSelector('.history-panel .record-list p');
  await check('token balance','.history-panel a,#hub nav a,#rp-dock a');

  // viewport-fit=cover only reserves room when the host supplies nonzero insets.
  await p.setViewportSize({width:390,height:844});
  const cdp=await p.context().newCDPSession(p);
  await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:47,bottom:34,left:0,right:0}});
  for(const [route,selector] of [['hub?tab=rewards','.reward-grid a'],['read?profile=1','#rp-profile .rp-tools a'],['read','#backup-open']]){
   await navigate(route,selector);
   await check(route+' safe area',selector+',#rp-gift,#rp-dock a',47,34);
   assert(await p.locator('body>header').evaluate(e=>e.getBoundingClientRect().top>=47));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS login, reset, rotated settings, itemized transactions, tokens and safe areas');
 }finally{await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
