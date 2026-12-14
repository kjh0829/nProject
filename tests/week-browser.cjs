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
  const open=tab=>p.locator('[data-week="'+tab+'"]').click(),close=()=>p.click('#week-close');
  const claim=key=>p.locator('[data-week-action="'+key+'"]');
  const snapshot=async name=>{
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
    (!document.querySelector('#week-dialog').open||document.querySelector('#week-dialog').scrollWidth<=document.querySelector('#week-dialog').clientWidth)));
   if(lang==='en')assert(!/[가-힣]/.test(await p.innerText('#week-dialog')));
   await p.screenshot({path:'test-results/week-'+name+'-'+width+'.png'});
  };
  await p.waitForSelector('[data-week="news"][data-dot]');
  await p.waitForSelector('[data-home-avatar] canvas');
  assert(!requests.some(s=>/\/(cart|meals|meal-solo|story|community|quick-match|lab)\.(mjs|css)/.test(s)));
  assert(await p.locator('[data-menu-score-label]').innerText(),'Play links must be initialized in both languages');
  const initial=await wallet();
  await snapshot('home');
  await open('news');await snapshot('news');await close();
  await p.reload();await p.waitForSelector('[data-week="daily"]');
  assert.equal(await p.locator('[data-week="news"][data-dot]').count(),0);
  await open('daily');
  await snapshot('daily');
  const other=await c.newPage();
  await other.goto(url);await other.click('[data-week="daily"]');
  await other.waitForSelector('[data-week-action="checkin"]:enabled');
  await Promise.all([p,other].map(page=>page.evaluate(()=>document.querySelector('[data-week-action="checkin"]').click())));
  await waitForTotal(1);
  await p.waitForSelector('[data-week-action="checkin"]:disabled');
  await other.close();
  assert.equal((await wallet()).earned,10);
  for(let d of [1,3]){
   await changeDay(d);
   await claim('checkin').click();await waitForTotal(d===1?2:3);
  }
  await close();await open('goals');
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
  await changeDay(7);
  assert.equal(await image(),saved);
  await open('goals');
  assert.equal(await p.locator('.week-goal progress').evaluateAll(b=>b.reduce((a,v)=>a+v.value,0)),0);
  await close();
  let total=3;
  for(const d of [7,8,9,11]){
   await changeDay(d);await open('daily');await claim('checkin').click();
   await waitForTotal(++total);await close();
  }
  assert.equal((await wallet()).earned,140);
  assert.deepEqual(errors,[]);
  await c.close();
  console.log(width,lang,'deferred loads, concurrent daily claim, weekly claim, free trial, Monday reset and news PASS');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
