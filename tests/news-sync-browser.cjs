// A second open tab must learn about a read without marking any new issue read.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {chromium,webkit}=require('playwright');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29431';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,err)=>app.once('error',err).listen(29431,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const ctx=await browser.newContext({viewport:{width:393,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  const [a,b]=await Promise.all([ctx.newPage(),ctx.newPage()]);
  const res=await a.request.post(origin+'/api/register',{headers:{origin},data:{name:'NewsCheck',password:randomUUID()}});
  assert(res.ok());
  const dot='[data-week=news][data-dot]';
  for(const page of [a,b]){
   page.setDefaultTimeout(10000);
   await page.goto(origin+'/?lang=ko#read');
   await page.waitForSelector(dot,{state:'attached'});
   await page.getByText('언어와 소식',{exact:true}).tap();
   await page.waitForSelector(dot);
  }
  await a.bringToFront();await a.tap(dot);
  for(const page of [a,b])await page.waitForSelector(dot,{state:'detached'});
  const key='teum-updates-last-v1';
  const read=await a.evaluate(k=>localStorage.getItem(k),key);
  assert(read);
  await b.bringToFront();
  await a.evaluate(k=>localStorage.setItem(k,'older-issue'),key);
  await b.waitForSelector(dot);
  // Publish during a same-day absence. The old cached issue must not mask
  // a new release or mark it as read before opening the dialog.
  const latest='next-issue';
  await b.route(/updates\.json/,route=>route.fulfill({json:[
   {id:latest,date:'2026-12-31',ko:['겨울 소식','최신 글'],en:['Winter','Latest issue']}
  ]}));
  await b.evaluate(([k,v])=>localStorage.setItem(k,v),[key,read]);
  await b.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
  await b.waitForSelector(dot);
  assert.equal(await b.evaluate(k=>localStorage.getItem(k),key),read);
  assert(!await b.isVisible('#week-dialog'));
  await b.tap(dot);
  await b.waitForSelector('#week-dialog h3:has-text("겨울 소식")');
  await b.waitForSelector(dot,{state:'detached'});
  assert.equal(await b.evaluate(k=>localStorage.getItem(k),key),latest);
  console.log('PASS news read, cross-tab dot, newer issue and resume');
 }finally{await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
