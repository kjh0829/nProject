const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29436';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'fixture',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29436,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const errors=[];
  const make=async()=>{
   const p=await browser.newPage({viewport:{width:393,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
   p.on('pageerror',e=>errors.push([p.url(),e.message]));
   p.setDefaultTimeout(15000);return p;
  };
  const post=async(p,route,data)=>{
   const r=await p.request.post(origin+'/api/'+route,{headers:{origin},data});
   assert(r.ok(),route+' '+r.status());return r.json();
  };
  const profile=async p=>(await (await p.request.get(origin+'/api/profile')).json()).member;
  const shot=async(p,name)=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'tour-'+name+'.png')});
  };
  const a=await make();
  await post(a,'register',{name:'SoloTester',password:randomUUID()});
  const {owner}=await profile(a);
  await a.goto(origin+'/?lang=ko#avatar?item=citrus-lane-gold');
  await a.waitForSelector('#avatar-stage canvas');
  const info=a.locator('#avatar-item-detail>button[aria-haspopup=dialog]').first();
  await info.tap();
  await a.waitForSelector('#rack-detail #avatar-wish:enabled[aria-pressed=false]');
  assert.match(await a.innerText('#avatar-wish'),/이 옷을 목표로/);
  await a.tap('#avatar-wish');
  // A new member has no collection until the first wish is saved. Wait
  // for the server-backed rerender before inspecting the new record.
  await a.waitForSelector('#rack-detail #avatar-wish:enabled[aria-pressed=true]');
  assert.equal(await a.evaluate(()=>runway.value.collection.wish),'citrus-lane-gold');
  assert.equal((await profile(a)).value.collection.wish,'citrus-lane-gold');
  await shot(a,'pin');
  await a.evaluate(()=>{location.hash='home'});
  await a.waitForSelector('#home-prize[data-pinned] canvas');
  assert.match(await a.innerText('#home-prize'),/0\/15/);
  assert(!await a.isVisible('#home [data-wish-target]'));
  assert(!(await profile(a)).value.owned.includes('citrus-lane-gold'));
  await shot(a,'home');
  const admin=(action,extra={})=>post(a,'club',{owner,action,reason:'재도전 모바일 시험',request:randomUUID(),...extra});
  const {name,password}=await admin('tester');
  const p=await make();
  await post(p,'login',{name,password});
  const player=await profile(p);
  assert(player.testing);
  await admin('unlock',{target:player.owner,amount:25,rev:player.rev});
  await p.goto(origin+'/?lang=ko#home');
  await p.waitForSelector('#rp-gift');
  // Changing the query below reloads the document so star-practice is
  // read on boot. WebKit cancels /api/club if we leave on the shell alone.
  // Wait for the matching server summary on Home before leaving it.
  await p.waitForFunction(()=>window.runway.tokenSummary?.rev===window.runway.rev);
  await p.evaluate(()=>{sessionStorage.setItem('star-practice',JSON.stringify({j7:1,j18:1}))});
  // The check-in can schedule one more summary after the first response.
  await p.waitForLoadState('networkidle');
  await p.goto(origin+'/?lang=ko&retry=1#challenge?journey=7');
  for(const n of [7,18]){
   if(n!==7)await p.evaluate(n=>{location.hash='#challenge?journey='+n},n);
   await p.waitForSelector('.guide-tile[data-guide-arrow]');
   assert.equal(await p.locator('.guide-tile').count(),2);
   assert.match(await p.innerText('.puzzle-guide'),n===7?/얼음/:/5개/);
   await shot(p,'lesson'+n);
   if(n===18){
    const example=await p.locator('.guide-tile').evaluateAll(tiles=>tiles.map(t=>t.dataset.puzzleIndex));
    await p.tap('[data-puzzle-index="'+example[0]+'"]');
    await p.waitForSelector('[data-puzzle-index="'+example[0]+'"].selected');
    await p.tap('[data-puzzle-index="'+example[1]+'"]');
    await p.waitForSelector('.puzzle-guide:has-text("무지개 만들기")');
    assert.equal(await p.locator('.guide-tile[data-guide-arrow]').count(),2);
    await shot(p,'rainbow');
   }
   await p.tap('.puzzle-guide button');
   assert.equal(await p.locator('.guide-tile').count(),0);
  }
  const route=await p.evaluate(async()=>{const {stageMapLink}=await import('/stage-entry.mjs');return stageMapLink(101)});
  // The first move of lesson 18 refreshes /api/club. Use the in-app map
  // transition so the document serving that request stays alive.
  await p.evaluate(hash=>{location.hash=hash},route);
  await p.tap('.journey-overview .board-preview');
  await p.waitForSelector('.delivery-steps');
  assert.match(await p.innerText('.stage-zoom'),/클로버 75개/);
  assert.match(await p.innerText('.stage-zoom'),/24수/);
  await shot(p,'level25');
  await p.tap('.zoom-play');
  await p.waitForSelector('#puzzle-hint:enabled');
  const path=await p.evaluate(async()=>{
   const {createCampaignPuzzle,bestHint,applyMove}=await import('/puzzle-core.mjs');
   let s=createCampaignPuzzle(101),path=[];
   while(s.status==='playing'){
    const pair=bestHint(s).pair;
    s=applyMove(s,...pair).state;
    path.push(pair);
   }
   return path;
  });
  for(const [i,j] of path){
   await p.waitForSelector('#puzzle-hint:enabled');
   await p.tap('[data-puzzle-index="'+i+'"]');
   await p.waitForSelector('.selected[data-puzzle-index="'+i+'"]');
   await p.tap('[data-puzzle-index="'+j+'"]');
  }
  await p.waitForSelector('.round-sheet[open] .prize-caption');
  await p.waitForSelector('#round-payment[data-status=paid]');
  assert.equal((await profile(p)).records[101].stars,3);
  for(const [width,height] of [[320,568],[667,315],[393,680]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
   const bad=await p.locator('.round-sheet[open]').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight]);
   await shot(p,'earned'+width);
   assert(bad.every(n=>n<=1),JSON.stringify([width,bad]));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS personal region target, retry lessons, map 25, verified new board and mobile prize preview');
 }finally{await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
