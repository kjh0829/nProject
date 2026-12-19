const engines=require('playwright');
const assert=require('node:assert/strict');
const base=new URL('.',process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/').href;
(async()=>{
 const browser=await engines[process.env.AVATAR_BROWSER||'chromium'].launch({headless:true});
 try{
 for(const [width,lang] of [[360,'ko'],[390,'en'],[320,'en']]){
  const c=await browser.newContext({viewport:{width,height:740},timezoneId:'Asia/Seoul',reducedMotion:'reduce',hasTouch:true,isMobile:true});
  const start=Date.parse('2026-12-13T15:00Z');
  await c.addInitScript(start=>{Date.now=()=>Number(sessionStorage.getItem('week-date')||start);},start);
  const url=base+'?lang='+lang+'#home',p=await c.newPage(),requests=[],errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>requests.push(r.url()));
  p.setDefaultTimeout(14000);
  await p.goto(url);
  const wallet=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')));
  const waitForTotal=n=>p.waitForFunction(n=>JSON.parse(localStorage.getItem('teum-avatar-v1'))?.routine?.total===n,n);
  const changeDay=async day=>p.evaluate(now=>{sessionStorage.setItem('week-date',now);window.dispatchEvent(new Event('pageshow'));},start+86400000*day);
  const open=async()=>{await p.click('#star-open');await p.locator('.star-tabs button').nth(1).click();},close=()=>p.click('#star-close');
  const claim=key=>p.locator('[data-week-action="'+key+'"]');
  const snapshot=async name=>{
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
    (!document.querySelector('#week-dialog').open||document.querySelector('#week-dialog').scrollWidth<=document.querySelector('#week-dialog').clientWidth)));
   if(lang==='en')assert(!/[가-힣]/.test(await p.innerText('#week-dialog')));
   await p.screenshot({path:'test-results/week-'+name+'-'+width+'.png'});
  };
  await waitForTotal(1);
  await p.waitForSelector('[data-home-avatar] canvas');
  assert(!requests.some(s=>/\/(cart|meals|meal-solo|story|community|quick-match|lab)\.(mjs|css)/.test(s)));
  assert(await p.locator('[data-menu-score-label]').innerText(),'Play links must be initialized in both languages');
  const initial=await wallet();
  await snapshot('home');
  await p.click('header .profile-link');await p.click('#open-settings');
  await p.waitForSelector('[data-week="news"][data-dot]');
  await p.click('[data-week=news]');await snapshot('news');await p.click('#week-close');
  await p.reload();await p.waitForSelector('[data-week=news]');
  assert.equal(await p.locator('[data-week="news"][data-dot]').count(),0);
  await p.click('header nav a[href="#home"]');
  assert.equal((await wallet()).earned,10);
  const other=await c.newPage();
  await other.goto(url);
  await Promise.all([p,other].map(page=>page.evaluate(now=>{
   sessionStorage.setItem('week-date',now);window.dispatchEvent(new Event('pageshow'));
  },start+86400000)));
  await waitForTotal(2);await other.close();
  assert.equal((await wallet()).earned,20);
  await changeDay(3);await waitForTotal(3);
  assert.equal(await p.getAttribute('#star-open','data-tab'),'pass');
  await open();
  await p.waitForSelector('.week-art canvas');
  await snapshot('goals');
  await claim('days').click();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).routine.paid===1);
  assert.equal((await wallet()).earned,60);
  const image=()=>p.locator('[data-home-avatar] canvas').evaluate(c=>c.toDataURL());
  const saved=await image();
  await claim('trial').click();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')).routine.trial);
  await close();
  assert.notEqual(await image(),saved);
  assert.deepEqual((await wallet()).owned,initial.owned);
  assert.deepEqual((await wallet()).equipped,initial.equipped);
  await p.reload();await p.waitForSelector('[data-home-avatar] canvas');
  assert.notEqual(await image(),saved);
  await changeDay(7);await waitForTotal(4);await p.waitForTimeout(250);
  assert.equal(await image(),saved);
  await open();
  assert.equal(await p.locator('.week-goal progress').evaluateAll(b=>b.reduce((a,v)=>a+v.value,0)),1);
  await close();
  let total=4;
  for(const d of [8,9,11]){
   await changeDay(d);
   await waitForTotal(++total);
  }
  assert.equal((await wallet()).earned,140);
  await changeDay(18);await waitForTotal(8);
  assert.equal((await wallet()).earned,190);
  await p.reload();await p.waitForSelector('[data-home-avatar] canvas');
  assert.equal((await wallet()).earned,190);
  assert.deepEqual(errors,[]);
  await c.close();
  console.log(width,lang,'deferred loads, concurrent daily claim, weekly claim, free trial, Monday reset and news PASS');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
