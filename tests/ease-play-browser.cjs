// Home, Play, pause and quest details on a disposable account. Keep the server
// on loopback. No saved player state is imported or written to disk.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const port=29831,origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const page=await browser.newPage({viewport:{width:393,height:648},isMobile:true,hasTouch:true,locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const size=async(width,height)=>{await page.setViewportSize({width,height});await settle();};
  const shot=async name=>{
   if(process.env.RUNWAY_SHOTS)await page.screenshot({path:join(process.env.RUNWAY_SHOTS,'ease-'+name+'.png')});
  };
  const tap=sel=>page.tap(sel);
  const visible=sel=>page.waitForSelector(sel);
  const check=async(scope,targets)=>{
   const issues=await page.evaluate(({scope,targets})=>{
    const root=document.querySelector(scope),problems=[];
    if(root.scrollHeight>root.clientHeight+1||root.scrollWidth>root.clientWidth+1)problems.push([scope,root.scrollHeight-root.clientHeight]);
    for(const el of root.querySelectorAll(targets)){
     const r=el.getBoundingClientRect();
     if(!r.width)continue;
     if(r.width<43.9||r.height<43.9||r.y<0||r.bottom>innerHeight+1||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))problems.push(el.textContent);
    }
    return problems;
   },{scope,targets});
   assert.deepEqual(issues,[],scope+' '+JSON.stringify(page.viewportSize())+' '+JSON.stringify(issues));
  };
  const turn=async(fair=false)=>{
   const board=fair?'.festival-board':'#puzzle-board';
   await tap(fair?'#star-body .gold-btn:enabled':'#puzzle-hint:enabled');
   const pair=await page.locator(board+(fair?' .suggest':' .hinted')).evaluateAll(items=>items.map(e=>e.dataset.puzzleIndex));
   assert.equal(pair.length,2);
   for(const i of pair)await tap(board+' [data-puzzle-index="'+i+'"]');
  };
  const boss='#play [data-fair=boss]',free='#play [data-menu-score-action]';
  const dock=key=>tap('#rp-dock [href="#'+key+'"]');
  const board='.festival-board';
  const closed=()=>page.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
  const serverFair=()=>page.evaluate(async()=>(await (await fetch('/api/profile')).json()).member.value.fair);
  const snapshot=()=>page.evaluate(()=>[document.querySelector('.fair-count').innerText,...[...document.querySelectorAll('.festival-board button')].map(e=>e.ariaLabel+' '+e.className)]);
  await page.goto(origin+'/?lang=ko');
  await page.tap('#open-register');
  await page.fill('#user','이어하기모바일');
  await page.fill('#pass','isolated-game-180');
  await tap('[value=register]');await tap('#join-accept');
  await page.waitForFunction(()=>window.runway?.value.routine);
  await tap('#first-skip');await page.waitForFunction(()=>!runway.value.welcomeLook);
  await dock('play');
  assert.match(await page.innerText(free),/20수.*40~80/);
  await tap(free);
  for(let i=0;i<5;i++)await turn();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-puzzle-score-v1'))?.run?.state.moves===15);
  await page.goBack();await visible(free);
  assert.match(await page.innerText(free),/이어하기 · 15수/);
  await shot('play');
  await dock('home');
  assert.match(await page.innerText('#home [data-menu-score-summary]'),/이어하기 · 15수/);
  await dock('play');
  await tap(free);
  await visible('#puzzle-hint:enabled');
  assert.match(await page.innerText('#puzzle-moves'),/15/);
  await page.goBack();await visible(free);
  await tap('#rp-gift');
  await visible('.reward-grid a[href$="view=season"]');
  await dock('play');
  await tap('#play [data-art=events]');

  await tap(boss);await visible(board);
  for(let i=0;i<3;i++)await turn(true);
  const before=await snapshot();
  assert.match(before[0],/5수/);
  const serial=(await serverFair()).serial;
  await tap('#star-close');await visible('.fair-pause');
  for(const dims of [[320,568],[667,315],[393,648]]){
   await size(...dims);await check('#fair-exit','button');
  }
  await shot('pause');
  // Device storage is unavailable. The confirmation must leave the board intact.
  await page.evaluate(()=>{
   window.restoreSet=localStorage.setItem;
   localStorage.setItem=(k,v)=>{if(k==='fair-round-v1')throw Error('quota');window.restoreSet(k,v);};
  });
  await tap('.fair-pause');
  assert.match(await page.innerText('#fair-exit-note'),/확인할 수 없어요/);
  assert.deepEqual(await snapshot(),before);
  await page.evaluate(()=>{localStorage.setItem=window.restoreSet;});
  await tap('.fair-pause');await closed();
  assert.equal((await serverFair()).serial,serial);
  assert.match(await page.innerText(boss),/이어하기 · 5수/);
  await shot('resume');
  await page.reload();await tap(boss);await visible(board);
  assert.deepEqual(await snapshot(),before);
  await shot('restored');
  await page.context().setOffline(true);
  for(let i=0;i<5;i++)await turn(true);
  await visible('[data-fair-retry]');
  assert.equal(await page.locator('.fair-actions').count(),0);
  await page.context().setOffline(false);
  await visible('.fair-actions .gold-btn');
  const first=await serverFair();
  assert.equal(first.serial,serial+1);assert(first.damage>0&&first.damage<100);
  assert.match(await page.innerText('.fair-actions .gold-btn'),new RegExp('체력 '+(100-first.damage)));
  for(const dims of [[320,568],[667,315],[393,648]]){
   await size(...dims);await check('#star-fair','button');
  }
  await shot('attack');await tap('.fair-actions .gold-btn');await visible(board);
  assert.match((await snapshot())[0],new RegExp('체력 '+(100-first.damage)));
  assert.match((await snapshot())[0],/8수/);
  for(let n=0;n<12;n++){
   for(let i=0;i<8&&await page.locator(board).count();i++)await turn(true);
   await visible('.fair-actions .gold-btn');
   if((await serverFair()).damage===100)break;
   await tap('.fair-actions .gold-btn');await visible(board);
  }
  assert.equal((await serverFair()).damage,100);
  assert.match(await page.innerText('#star-body'),/다음 보스/);
  assert.doesNotMatch(await page.innerText('#star-body'),/다시 공격/);
  await shot('won');await tap('.fair-actions .gold-btn');await closed();
  await tap('#play [data-art=quest]');await tap('#quest-dialog a[data-quest="1"]');
  for(let i=0;i<9;i++){
   await turn();
   // The winning move is saved before the cascade and result sheet finish.
   // Short hourly boards can end before the ninth hint.
   await page.waitForFunction(n=>{
    if(document.querySelector('.round-sheet[open]'))return true;
    const state=JSON.parse(localStorage.getItem('teum-quest-v1-1'))?.run?.state;
    return state?.turns.length>=n&&state.status==='playing'&&document.querySelector('#puzzle-hint:enabled');
   },i+1);
   if(await page.locator('.round-sheet[open]').count())break;
  }
  await visible('.round-sheet[open] .round-details summary');
  await tap('.round-details summary');
  await visible('.show-details #puzzle-result-objectives');
  assert.equal(await page.locator('.finish-stage:visible').count(),0);
  await visible('#round-payment:not(:empty)');
  for(const dims of [[320,568],[375,540],[393,648],[667,315]]){
   await size(...dims);
   await check('.round-sheet','#puzzle-next,.result-dismiss,summary');
   await check('.round-details','summary');
   await shot('details'+dims[0]);
  }
  await tap('.round-details summary');await visible('.finish-stage #puzzle-result-title');
  assert.equal(await page.locator('#puzzle-result-objectives:visible').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS shared free-play progress, verified pause, unsaved barrier, attack from server HP, boss reset and mobile quest detail');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
