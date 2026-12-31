// Leave the same rewards page open through both KST boundaries with a fast phone clock.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 process.env.TZ='Asia/Seoul';
 const {createApp}=await import('../server/main.mjs');
 const {startRound,advance,pairs,calendar}=await import('../docs/fair-core.mjs');
 const origin='http://127.0.0.1:27939';
 const real=Date.now;
 let offset=Date.parse('2026-12-27T23:58:00+09:00')-real();
 Date.now=()=>real()+offset;
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.on('error',no).listen(27939,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const c=await browser.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true,locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
  const post=async(path,data)=>{
   const res=await c.request.post(origin+'/api/'+path,{headers:{origin},data});
   assert.ok(res.ok(),path);return res.json();
  };
  await post('register',{name:'clockPlayer',password:'test-clock-023'});
  const {day}=calendar();
  let s=startRound('daily',day);
  while(s.status==='playing')s=advance(s,...pairs(s)[0]).next;
  for(let serial=0;serial<5;serial++){
   const {member:{owner,rev}}=await (await c.request.get(origin+'/api/profile')).json();
   const result=await post('wallet',{owner,rev,action:'saveFair',args:[{type:'round',mode:'daily',key:day,path:s.path,serial}]});
   assert.ok(result.ok);
  }
  const p=await c.newPage();
  p.setDefaultTimeout(10000);
  await p.clock.install();
  await p.goto(origin+'/?lang=ko#hub?tab=rewards&view=day');
  await p.waitForSelector('.mission-panel .expiring');
  await p.clock.setSystemTime(new Date(Date.now()+2*86400000));
  const roll=async ms=>{
   offset+=ms;await p.clock.fastForward(ms);
   await p.locator('.mission-panel .expiring').filter({hasText:'마감 후 보관'}).waitFor();
  };
  await roll(180000);
  await p.evaluate(()=>location.hash='hub?tab=rewards&view=week');
  await p.getByText('주간 목표',{exact:true}).waitFor();
  await p.waitForSelector('.mission-panel .expiring');
  await roll(9*3600000);
  const res=p.waitForResponse(r=>r.url().endsWith('/api/club')&&r.request().method()==='POST');
  await p.locator('.reward-top button').tap();
  assert.equal((await (await res).json()).points,110);
  console.log('PASS open rewards across midnight, Monday 09:00 and 110 P collection');
 }finally{Date.now=real;await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
