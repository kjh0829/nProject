const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');

(async()=>{
 process.env.TZ='Asia/Seoul';
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:27937';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.on('error',no).listen(27937,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const admin=await browser.newContext();
  const reg=await admin.request.post(origin+'/api/register',{headers:{origin},data:{name:'tempadmin',password:'sample-setup-4290'}});
  assert.ok(reg.ok());
  await admin.close();
  const c=await browser.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true,locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
  const p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:process.env.RUNWAY_SHOTS+'/'+name+'.png'});};
  const go=hash=>p.evaluate(h=>location.hash=h,hash);
  const api=path=>p.evaluate(async path=>(await fetch('/api/'+path)).json(),path);
  const fit=async()=>assert.deepEqual(await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]),[0,0]);
  const text=s=>p.getByText(s,{exact:true});
  await p.goto(origin+'/?lang=en');
  await p.tap('#open-login');await p.tap('#switch');
  await p.locator('#no-code summary').press('Enter');
  assert.equal(await p.locator('#no-code').evaluate(el=>el.open),true);
  await p.goto(origin+'/?lang=ko');
  await p.tap('#open-register');
  await p.fill('#user','순위확인');await p.fill('#pass','test-rank-no-user');await p.tap('[value=register]');await p.tap('#join-accept');
  await p.waitForSelector('#rp-gift');
  if(await p.locator('#first-skip').isVisible())await p.tap('#first-skip');
  assert.equal(await p.evaluate(()=>!!runway.admin),false);
  for(const path of ['/','/api/club']){
   const res=await c.request.get(origin+path);
   assert.equal(res.status(),200);assert.match(res.headers()['cache-control'],/no-store/);
  }
  const asset=await c.request.get(origin+'/member-rank.mjs',{headers:{'accept-encoding':'gzip'}});
  assert.equal(asset.headers()['content-encoding'],'gzip');
  const fresh=await c.request.get(origin+'/member-rank.mjs',{headers:{'if-none-match':asset.headers().etag}});
  assert.equal(fresh.status(),304);
  await go('hub?tab=social&view=ranks');
  await text('이 기기에서 순위 참가').tap();
  await text('이 기기의 점수 제출 중지').waitFor();
  async function play(){
   await go('play');
   await p.tap('#play [data-fair=daily]');
   for(let i=0;i<10;i++){
    await p.tap('#star-body .gold-btn');
    const pair=await p.locator('.festival-board .suggest').evaluateAll(els=>els.map(e=>e.dataset.puzzleIndex));
    assert.equal(pair.length,2);
    for(const j of pair)await p.tap('.festival-board [data-puzzle-index="'+j+'"]');
    if(i<9)assert.equal(await p.innerText('.fair-count b:last-child'),(9-i)+'수');
   }
   await p.waitForSelector('.fair-finished .gold-btn');
  }
  await play();
  await p.waitForFunction(()=>runway.rankNote?.includes('등록 완료'));
  assert.equal((await api('community?section=ranks&period=day')).mine.placement,1);
  assert.equal((await api('club')).stars,1);
  await fit();
  await p.tap('.fair-finished .fair-list');
  let interrupted=false;
  await p.route('**/api/score',r=>{interrupted=true;return r.abort('internetdisconnected');},{times:1});
  await play();
  await p.waitForFunction(()=>localStorage.keys().some(k=>k.startsWith('pending-rank:')));
  assert.ok(interrupted);
  await c.setOffline(true);await c.setOffline(false);
  await p.waitForFunction(()=>runway.rankNote?.includes('등록 완료')&&!localStorage.keys().some(k=>k.startsWith('pending-rank:')));
  await p.reload();await p.waitForSelector('#rp-gift');
  const club=await api('club');
  assert.equal(club.stars,1);
  assert.equal(club.missions.find(q=>q.ref.startsWith('week:')).n,2);
  await p.setViewportSize({width:320,height:568});
  await go('hub?tab=rewards&view=week');
  await p.waitForSelector('.mission-panel .expiring');
  await shot('smallweek');await fit();
  await go('hub?tab=account');
  await text('내 신고 내역').waitFor();await shot('myaccount');await fit();
  await text('기기 이전').tap();
  await text('기록 비교').tap();
  await text('기록 비교 · 기기 이전').tap();
  await p.waitForSelector('.online .cloud-card',{timeout:5500}).catch(async e=>{
   await shot('transfer-error');console.error(await p.locator('.online').innerText());throw e;
  });
  assert.equal(await p.locator('.online .cloud-card').count(),2);
  await shot('transfer');
  const saved=p.waitForResponse(r=>r.url().endsWith('/api/save')&&r.request().method()==='POST');
  await text('기기 → 서버에 덮어쓰기').tap();
  assert.equal((await saved).ok(),true);
  const other=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,locale:'ko-KR',reducedMotion:'reduce'});
  const logged=await other.request.post(origin+'/api/login',{headers:{origin},data:{name:'순위확인',password:'test-rank-no-user'}});
  assert.equal(logged.ok(),true);
  const second=await other.newPage();
  second.setDefaultTimeout(10000);
  await second.goto(origin+'/#hub?tab=account');
  if(await second.locator('#first-skip').isVisible())await second.tap('#first-skip');
  await second.getByText('기기 이전',{exact:true}).tap();
  await second.getByText('기록 비교',{exact:true}).tap();
  await second.getByText('기록 비교 · 기기 이전',{exact:true}).tap();
  await second.getByText('서버 → 기기에 덮어쓰기',{exact:true}).waitFor();
  assert.deepEqual(await second.evaluate(()=>[runway.value.earned,localStorage.getItem('star-rank')]),[await p.evaluate(()=>runway.value.earned),null]);
  await other.close();
  assert.deepEqual(errors,[]);
  console.log('PASS keyboard, cache isolation, ordinary member, rank retry, one token, transfer comparison');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
