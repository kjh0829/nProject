// Disposable member, no external time, login or app data.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
(async()=>{
 process.env.TZ='Asia/Seoul';
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29167';
 const real=Date.now,day=86400000;
 const first=Date.parse('2027-01-11T13:00:00+09:00');
 let now=first;
 Date.now=()=>now;
 const server=createApp({path:':memory:',origin,cloud:true,env:{MEMBER_MODE:'preview',COMMUNITY:'on',ANALYTICS:'off'},login:{}});
 let browser;
 try{
  await new Promise((ok,err)=>server.once('error',err).listen(29167,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const ctx=await browser.newContext({viewport:{width:393,height:680},hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'ko-KR',timezoneId:'America/Los_Angeles'});
  const post=async(path,data)=>{
   const r=await ctx.request.post(origin+'/api/'+path,{headers:{origin},data});
   assert.ok(r.ok(),path+' '+r.status());return r.json();
  };
  const profile=async()=>(await (await ctx.request.get(origin+'/api/profile')).json()).member;
  const act=async(action,...args)=>{
   const {owner,rev}=await profile(),r=await post('wallet',{owner,rev,action,args});
   assert(r.ok,action+' '+r.reason);return r;
  };
  const login={name:'weekTest',password:randomUUID()};
  await post('register',login);
  await act('skipFirstLook');
  await act('switchModel','male');
  await act('setDyes',{top:5,hair:9,tips:8});
  await act('saveLook',2,'데일리',{});
  for(let i=0;i<7;i++){now=first+i*day;await act('claimVisit');}
  const before=(await profile()).value;
  assert.equal(before.routine.total,7);
  now=first+7*day-3600000;
  await ctx.addInitScript(fake=>{const real=Date.now,offset=fake-real();Date.now=()=>real()+offset;},now);
  const errors=[];
  const create=async()=>{
   const p=await ctx.newPage();
   p.setDefaultTimeout(15000);
   p.on('pageerror',e=>errors.push(e.message));
   return p;
  };
  const other=await create(),p=await create();
  // The linked sheet may appear before either tab's D8 receipt arrives.
  const gate=Promise.withResolvers();
  await ctx.route('**/api/wallet',async route=>{await gate.promise;await route.continue();});
  try{
   await Promise.all([p.goto(origin+'/?lang=ko#avatar?daily=1'),other.goto(origin+'/?lang=ko#play')]);
   await p.bringToFront();
   await p.waitForSelector('#dress-code[open] .dress-rule');
  }finally{gate.resolve();}
  for(const tab of [p,other])await tab.waitForFunction(()=>window.runway?.value.routine?.total===8);
  await ctx.unroute('**/api/wallet');
  const after=(await profile()).value;
  assert.equal(after.routine.total,8);assert.equal(after.earned,before.earned+10);
  await other.close();
  const wait=async()=>p.waitForSelector('#dress-code.day-choice[open] canvas');
  await wait();
  // A reconnect can race with a foreground resume on the same handset.
  await ctx.setOffline(true);
  await p.waitForFunction(()=>!navigator.onLine);
  const resumed=p.waitForResponse(r=>r.url()===origin+'/api/wallet'&&r.ok());
  await ctx.setOffline(false);
  await resumed;
  const again=(await profile()).value;
  assert.equal(again.routine.total,8);
  assert.equal(again.earned,after.earned);
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'daily-'+name+'.png')})};
  await wait();
  for(const [width,height,lang] of [[320,568,'ko'],[393,680,'ko'],[568,320,'ko'],[667,315,'en'],[320,568,'en']]){
   await p.setViewportSize({width,height});
   if(!p.url().includes('lang='+lang)){await p.goto(origin+'/?lang='+lang+'#avatar?daily=1');await wait();}
   await p.tap('.day-pair[data-color="1"]');
   await p.waitForSelector('.day-pair[data-color="1"][aria-pressed=true]');
   await p.waitForSelector('#dress-code .mix-model canvas');
   await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
   await shot(lang+width);
   const bad=await p.locator('#dress-code').evaluate(d=>{
    const failures=[];
    if(d.scrollHeight>d.clientHeight+1||d.scrollWidth>d.clientWidth+1)failures.push('scroll '+d.scrollHeight+'/'+d.clientHeight);
    for(const b of d.querySelectorAll('a,button')){
     const r=b.getBoundingClientRect();
     if(r.width<43.9||r.height<43.9||r.left<0||r.right>innerWidth+.1||r.bottom>innerHeight+.1||
        b.scrollWidth>b.clientWidth+1||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))failures.push([b.innerText,r.toJSON()]);
    }
    return failures;
   });
   assert.deepEqual(bad,[],lang+' '+width+' '+JSON.stringify(bad));
   await p.tap('.day-revert');
   assert(await p.isDisabled('#claim-stamp'));
   assert.equal(await p.locator('.day-pair[aria-pressed=true]').count(),0);
  }
  assert.deepEqual((await profile()).value,after);
  await p.tap('.day-pair[data-color="1"]');await p.tap('#claim-stamp');
  await p.waitForFunction(()=>runway.value.stamps?.total===1);
  const won=(await profile()).value;
  assert.equal(won.earned,after.earned+10);assert.equal(won.stamps.palette,1);
  for(const k of ['owned','dyes','equipped','partner','collection'])assert.deepEqual(won[k],before[k]);
  await p.reload();await wait();assert(await p.isDisabled('#claim-stamp'));
  assert.deepEqual((await profile()).value,won);
  // Finish the season in the same account. Replays can still add XP,
  // but the next goal after collecting should be a personal best.
  const {startRound,pairs,advance,calendar}=await import('../docs/fair-core.mjs');
  let round=startRound('daily',calendar().day);
  while(round.status==='playing')round=advance(round,...pairs(round)[0]).next;
  const play={type:'round',mode:'daily',key:round.key,path:round.path};
  for(let serial=0;serial<14;serial++)await act('saveFair',{...play,serial});
  for(let step=0;step<5;step++)await act('saveFair',{type:'pass',step});
  assert.equal((await profile()).value.fair.pass,5);
  await p.goto(origin+'/?lang=ko&session=2#play?xp=1');
  await p.waitForSelector('.xp-hint[href="#play?style=1"]');
  assert.match(await p.innerText('.xp-hint'),/시즌 보상 완료/);
  await shot('season');
  await p.tap('#play [data-fair=daily]');
  await p.waitForSelector('.festival-board');
  await p.evaluate(()=>{
   for(let i=0;i<10;i++){
    document.querySelector('#star-body .gold-btn').click();
    const moves=Array.from(document.querySelectorAll('.festival-board .suggest'));
    if(moves.length!==2)throw Error('Missing hint');
    for(const move of moves)document.querySelector('.festival-board [data-puzzle-index="'+move.dataset.puzzleIndex+'"]').click();
   }
  });
  await p.waitForSelector('.fair-finished .fair-list');
  assert.match(await p.innerText('.fair-milestone'),/다음 목표/);
  assert.match(await p.innerText('.fair-alert'),/시즌 보상 완료/);
  assert.equal((await profile()).value.fair.xp,45);
  await shot('best');
  assert.deepEqual(errors,[]);
  console.log('PASS two-tab D8 attendance by deep link, 2 palettes, preview/undo, one credit, saved looks intact and KO/EN layout');
 }finally{Date.now=real;await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
