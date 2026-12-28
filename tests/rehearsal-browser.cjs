// Two independent browsers and one private file database. No OAuth or external service.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {join}=require('node:path');
const dir=mkdtempSync(join(require('node:os').tmpdir(),'runway-test-'));
(async()=>{
 const {rehearsal}=await import('../scripts/try-runway.mjs');
 const listener=require('node:net').createServer();
 await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const origin='http://127.0.0.1:'+port;
 const {app}=rehearsal(dir,origin);
 await new Promise(resolve=>app.listen(port,'127.0.0.1',resolve));
 const browser=await chromium.launch();
 const errors=[];
 async function login(width,height){
  const p=await browser.newPage({viewport:{width,height},locale:'ko',isMobile:true,hasTouch:true,serviceWorkers:'block'});
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  p.action=name=>p.locator('.online button').filter({hasText:name}).first().tap();
  p.capture=async n=>{
   await p.waitForTimeout(200);
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,n+'.png')});
  };
  await p.goto(origin+'/?lang=ko&account=1#read');
  await p.capture('login'+width);
  await p.action('시험 계정 A');
  await p.waitForSelector('.online .cloud-main');
  await p.capture('account'+width);
  return p;
 }
 try{
  const a=await login(390,844),b=await login(320,568);
  for(const p of [a,b]){
   await p.action('기록 비교');
   await p.waitForSelector('.online button:has-text("서버에 덮어쓰기")');
   await p.capture('compare'+p.viewportSize().width);
   assert(await p.locator('.online .cloud-main').evaluate(e=>{
    const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }),'Comparison in view');
  }
  await a.action('서버에 덮어쓰기');await a.waitForSelector('.cloud-mail');
  await b.action('서버에 덮어쓰기');await b.waitForSelector('.online button:has-text("최신 기록")');
  await b.capture('stale');
  assert.equal(await b.locator('.online output').textContent(),'');
  assert.equal(await b.locator('.online button:has-text("덮어쓰기")').count(),0);
  await b.action('최신 기록');await b.waitForSelector('.online button:has-text("기기에 덮어쓰기")');await b.capture('refreshed');
  b.once('dialog',d=>d.accept());await b.action('기기에 덮어쓰기');await b.waitForSelector('.cloud-mail');
  await a.action('선물함');await a.waitForSelector('.online button:has-text("받기")');await a.capture('mail');
  await a.action('받기');await a.waitForSelector('.online strong:has-text("받음")');await a.action('뒤로');
  await a.action('친구 · 코디');await a.waitForSelector('.online .look-visit canvas');
  await a.capture('gallery');
  assert.match(await a.locator('.rank-table').innerText(),/일별 최고점/);
  await a.action('오늘');assert.match(await a.locator('.rank-table').innerText(),/세계 순위/);
  await a.locator('.look-visit').first().tap();await a.waitForSelector('.online .star-model canvas');await a.capture('visit');
  await a.action('투표');await a.waitForSelector('.look-visit:has-text("♥ 1")');
  await a.action('뒤로');await a.action('시즌 순위');await a.waitForSelector('.look-visit canvas');await a.capture('season');
  await a.action('뒤로');await a.action('기록 비교');
  a.once('dialog',d=>d.accept());await a.action('자동 업로드 시작');
  await a.waitForSelector('.online button:has-text("업로드 끄기")');
  const revision=()=>a.evaluate(async()=>(await(await fetch('/api/save')).json()).revision);
  const before=await revision();
  const saved=a.waitForResponse(r=>r.url()===origin+'/api/save'&&r.request().method()==='POST');
  assert(await a.evaluate(async()=> (await (await import('./avatar-store.mjs')).toggleFavorite('hair-lilac')).ok));
  assert.equal((await saved).status(),200);
  assert.equal(await revision(),before+1);await a.action('업로드 끄기');
  await b.action('기록 비교');
  b.once('dialog',d=>d.accept());await b.action('기기에 덮어쓰기');await b.waitForSelector('.cloud-mail');
  assert(await b.evaluate(async()=> (await import('./avatar-store.mjs')).readAvatar().value.collection.favorites.includes('hair-lilac')));
  assert.deepEqual(errors,[]);
  console.log('Trial A/B, 320px transfer, stale rejection, comparison, restore, mail, ranking, visit, vote, season and autosave PASS');
 }finally{await browser.close();await new Promise(r=>app.close(r));rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
