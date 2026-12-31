// Private, isolated account. Keep all display data and receipts in memory.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium,webkit}=require('playwright');

(async()=>{
 process.env.TZ='Asia/Seoul';
 const {createApp}=await import('../server/main.mjs');
 const port=29220,origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((resolve,reject)=>app.once('error',reject).listen(port,'127.0.0.1',resolve));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const admin=await browser.newContext();
  const base={width:393,height:648};
  const p=await browser.newPage({viewport:base,isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR',timezoneId:'Asia/Seoul'});
  p.setDefaultTimeout(12000);
  const tap=selector=>p.tap(selector),show=selector=>p.waitForSelector(selector);
  const shot=name=>process.env.RUNWAY_SHOTS?p.screenshot({path:join(process.env.RUNWAY_SHOTS,'flow-'+name+'.png')}):null;
  const go=async(hash,selector)=>{
   await p.evaluate(h=>location.hash=h,hash);
   await show(selector);
  };
  const post=async(context,route,data)=>{
   const response=await context.request.post(origin+'/api/'+route,{headers:{origin},data});
   assert.ok(response.ok(),route+' '+response.status());
   return response.json();
  };
  const profile=async c=>(await (await c.request.get(origin+'/api/profile')).json()).member;
  const register=async(c,name)=>{
   await post(c,'register',{name,password:'testing-member-188'});
   return profile(c);
  };
  const {owner}=await register(admin,'운영자');
  const m=await register(p,'검수회원');
  const gift=amount=>post(admin,'club',{owner,target:m.owner,action:'mail',amount,request:crypto.randomUUID(),message:'축하합니다',reason:'시험 지급'});
  for(const path of ['club','records?kind=points','community?section=week']){
   const wrong=await p.request.get(origin+'/api/'+path,{headers:{'X-Player':owner}});
   assert.equal(wrong.status(),403);
  }
  for(const action of ['claimVisit','skipFirstLook']){
   const {rev}=await profile(p);
   assert.ok((await post(p,'wallet',{owner:m.owner,rev,action,args:[]})).ok);
  }
  const errors=[],reads=[],writes=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{
   if(r.url()!==origin+'/api/club')return;
   if(r.method()==='GET')reads.push(r);
   else writes.push(r.postDataJSON().action);
  });
  await p.goto(origin+'/?lang=ko');
  await p.waitForFunction(()=>window.runway?.summary?.level>0);
  const start=reads.length;
  for(const tab of ['play','journey','play','home'])await go(tab,'#'+tab+':visible');
  assert.equal(reads.length,start,'ordinary navigation should reuse the fresh summary');

  // Hold the summary. Each independent list should already start loading and
  // only the last route should render once the shared response arrives.
  const gate=Promise.withResolvers();
  await p.route('**/api/club',async r=>{await gate.promise;await r.continue();});
  try{
   for(const [tab,url] of [['social','community?'],['social&view=friends','community?'],['history','records?']]){
    const list=p.waitForRequest(r=>r.url().startsWith(origin+'/api/'+url));
    await p.evaluate(t=>location.hash='hub?tab='+t,tab);
    await list;
   }
   assert.equal(reads.length,start+1);
  }finally{gate.resolve();}
  await show('.history-panel .record-list .row');await p.unroute('**/api/club');
  assert.equal(await p.locator('.showcase').count(),0);

  // An operator gift changes mission data even when the wallet rev is equal.
  const mail='.reward-grid [href$="view=mail"]';
  const resume=()=>p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await go('hub?tab=rewards',mail);
  await p.focus(mail);await gift(2);await resume();
  await show('.claim-total:has-text("+2 토큰")');
  assert.equal(await p.textContent('#rp-gift [data-ready]'),'1');
  assert(await p.evaluate(s=>document.activeElement.matches(s),mail));
  await shot('rewards');
  await gift(3);await tap('#rp-gift');
  await show('.claim-total:has-text("+5 토큰")');
  await tap(mail);await show('.mission-rows [data-claim]');
  // A quick double action across the total and a row must post only once.
  await p.evaluate(()=>{document.querySelector('.claim-total').click();document.querySelector('.mission-rows [data-claim]').click();});
  await show('.recent-claim');
  assert.deepEqual(writes,['collect']);
  assert.equal(await p.textContent('#rp-stars'),'5');
  await p.waitForSelector('#rp-gift [data-ready]',{state:'hidden'});

  // Keep the same page and focus during a background reward refresh.
  const earn='.mission-panel [href="#play?xp=1"]';
  await go('hub?tab=rewards&view=season',earn);
  await tap('.mission-pager button:last-child');
  await show('.mission-pager span:has-text("2 /")');
  const control='.mission-pager button:first-child';
  await p.focus(control);await gift(1);await resume();
  await show('.claim-total:has-text("+1 토큰")');
  assert.match(await p.innerText('.mission-pager span'),/^2 /);
  assert(await p.evaluate(s=>document.activeElement.matches(s),control));
  await tap(earn+':visible');await show('#play.xp-only');
  for(const [width,height] of [[320,568],[360,640],[390,844],[667,315],[393,648]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const layout=await p.evaluate(()=>{
    const cards=[...document.querySelectorAll('.rp-games>*')].filter(el=>el.offsetWidth);
    return [document.documentElement.scrollWidth<=innerWidth,document.documentElement.scrollHeight<=innerHeight+1,...cards.map(el=>{
     const r=el.getBoundingClientRect();
     return r.height>=44&&r.width>=44&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))&&el.dataset.fair;
    })];
   });
   assert.deepEqual(layout,[true,true,'daily','boss','season'],width+'px');
  }
  await shot('xp');
  await tap('#play [data-fair=daily]');await show('.festival-board');
  await tap('#star-close');await p.waitForSelector('#star-fair',{state:'hidden'});
  await tap('#play .rp-heading a');await show('#play:not(.xp-only) [data-art=dice]');
  assert.equal(await p.locator('.rp-games>*:visible').count(),5);

  // Finish a real server-seeded score run, then launch its weekly second round.
  await p.goto(origin+'/?lang=ko#challenge?mode=score');
  await show('#puzzle-board .puzzle-tile');
  await p.evaluate(async()=>{
   const {createScorePuzzle,applyMove,legalMoves}=await import('/puzzle-core.mjs');
   let state=createScorePuzzle(runway.seed,'free-v2');
   while(state.status==='playing')state=applyMove(state,...legalMoves(state.board)[0]).state;
   const {saveScore}=await import('/score-saves.mjs');
   if(!saveScore({state,undo:null,restart:null,baseline:0}))throw Error('save score');
  });
  await p.reload();
  await p.waitForFunction(()=>runway.value.routine?.counts[2]===1&&!runway.pendingScore?.());
  await go('hub?tab=rewards&view=week','.mission-pager');
  const free='[aria-label="자유 플레이 이동"]';
  if(!await p.isVisible(free))await tap('.mission-pager button:last-child');
  assert.equal(await p.getAttribute(free,'href'),'#challenge?mode=score&round=new');
  await tap(free);await show('#puzzle-hint:enabled');
  assert.equal(await p.innerText('#puzzle-moves'),'20');
  await shot('round');
  // An unfinished run must keep its seed and moves when the same link is used.
  await tap('#puzzle-hint:enabled');
  const moves=await p.locator('#puzzle-board .hinted').evaluateAll(items=>items.map(e=>e.dataset.puzzleIndex));
  assert.equal(moves.length,2);
  for(const cell of moves)await tap('#puzzle-board [data-puzzle-index="'+cell+'"]');
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('teum-puzzle-score-v1')).run.state.moves===19);
  const seed=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('teum-puzzle-score-v1')).run.state.seed);
  const original=await seed();
  await go('hub?tab=rewards&view=week','.mission-pager');
  if(!await p.isVisible(free))await tap('.mission-pager button:last-child');
  assert.equal(await p.getAttribute(free,'href'),'#challenge?mode=score');
  await tap(free);await show('#puzzle-hint:enabled');
  assert.equal(await p.innerText('#puzzle-moves'),'19');
  assert.equal(await seed(),original);
  await p.goto(origin+'/?lang=en#hub?tab=rewards&view=season');
  await show('.mission-panel a:has-text("Earn XP")');
  await tap(earn+':visible');await show('.xp-hint:has-text("Season XP")');
  assert.deepEqual(errors,[]);
  console.log('PASS shared summary, concurrent lists, owner checks, open reward sync, single claim, season XP and weekly new/resumed rounds');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
