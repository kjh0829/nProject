const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29654';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',ANALYTICS:'off',MEMBER_MODE:'preview'}});
 let b;
 try{
  await new Promise((go,fail)=>app.once('error',fail).listen(29654,'127.0.0.1',go));
  b=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await b.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'ko-KR',timezoneId:'Asia/Seoul'});
  p.setDefaultTimeout(14000);
  const errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.method()==='POST'&&/playtime|play-session/.test(r.url()+' '+r.postData()))requests.push(r.url());});
  const shot=async key=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'time-'+key+'.png')});};
  const go=hash=>p.evaluate(h=>location.hash=h,hash);
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('playtime-v1')));
  const reg=await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'시간테스트',password:require('node:crypto').randomUUID()}});
  assert(reg.ok());
  const open=async()=>{
   await p.waitForSelector('#read .rp-preferences summary');
   if(!await p.isVisible('#rp-time-open'))await p.tap('#read .rp-preferences summary');
   await p.tap('#rp-time-open');
   await p.waitForSelector('#rp-time[open]');
  };
  const fit=async label=>{
   await p.waitForTimeout(180);
   const data=await p.evaluate(()=>{
    const d=document.querySelector('#rp-time[open]');
    const q=d||document.querySelector('header');
    const list=[...q.querySelectorAll('button:not([hidden]),select')].filter(e=>e.offsetWidth);
    const box=q.getBoundingClientRect();
    return [document.documentElement.scrollWidth-innerWidth,box.bottom-innerHeight,-box.top,
      ...(d?[d.scrollHeight-d.clientHeight,d.querySelector('.time-content').scrollHeight-d.querySelector('.time-content').clientHeight]:[]),
      ...list.flatMap(el=>[44-el.offsetHeight,el.scrollWidth-el.clientWidth,el.getBoundingClientRect().right-innerWidth])];
   });
   assert(data.every(n=>n<=1),label+' '+data);
  };
  try{
   await p.goto(origin+'/?lang=ko#read');
   await p.waitForSelector('#backup-open');
   assert.equal(await read(),null);
   assert(!await p.isVisible('#rp-stop-time'));
   await open();
   await fit('start');await shot('start');
   await p.goBack();await p.waitForSelector('#rp-time',{state:'detached'});
   await open();
   await p.tap('#rp-time .time-actions button');
   await p.waitForSelector('#home:visible');
   await p.waitForSelector('#rp-stop-time');
   assert.match(await p.innerText('[data-menu-journey-action]'),/약 1분/);
   assert.equal(await read(),null);
   await fit('home');await p.waitForTimeout(650);await shot('home');
   await p.evaluate(async()=>{
    const store=await import('/avatar-store.mjs');
    if(!(await store.setAvatarWish('rose-silk-top')).ok)throw Error('wish');
   });
   await go('#play');
   await p.tap('#play [data-fair=daily]');
   for(let i=0;i<10;i++){
    await p.tap('#star-body .gold-btn');
    const pair=await p.locator('.festival-board .suggest').evaluateAll(els=>els.map(e=>e.dataset.puzzleIndex));
    assert.equal(pair.length,2);
    for(const j of pair)await p.tap('.festival-board [data-puzzle-index="'+j+'"]');
   }
   await p.waitForSelector('.daily-next');
   assert.match(await p.innerText('.daily-next'),/목표 의상까지 첫 승/);
   await shot('daily');
   await p.tap('.daily-next');
   await p.waitForSelector('#puzzle-board:visible');
   assert.match(p.url(),/#challenge\?journey=1$/);
   await p.waitForTimeout(300);
   await go('#home');
   await p.waitForSelector('#rp-today:visible');
   await shot('today');
   await go('#avatar');
   await p.waitForSelector('#avatar:visible');
   await p.waitForTimeout(350);
   await go('#home');
   await p.tap('#rp-stop-time');
   assert.equal(await read(),null);
   await p.selectOption('#rp-time select',{index:1});
   for(const [width,height] of [[320,568],[360,600],[390,680],[393,648],[667,315]]){
    await p.setViewportSize({width,height});
    await fit('report '+width);await shot('report'+width);
   }
   await p.tap('#rp-time .time-actions button:last-child');
   await p.waitForSelector('#rp-time details');
   const [record]=await read();
   assert.equal(record.reason,1);
   assert.equal(record.first,'daily');
   assert(record.times.daily>0&&record.times.tour>0&&record.times.style>0,JSON.stringify(record));
   await p.setViewportSize({width:390,height:680});
   await p.goto(origin+'/?lang=en#read');
   await open();
   await p.tap('#rp-time summary');
   await shot('history');
   await p.tap('#rp-time details button');
   await p.tap('#rp-time details button');
   assert.equal(await read(),null);
   await p.tap('#rp-time .time-actions button');
   await p.waitForSelector('#home:visible');
   await p.tap('#rp-stop-time');
   await fit('english');
   await p.tap('#rp-time .time-actions button:first-child');
   await p.waitForSelector('#rp-time',{state:'detached'});
   assert.equal(await read(),null);
   assert(await p.isVisible('#rp-level'));
   assert.deepEqual(requests,[]);
   assert.deepEqual(errors,[]);
   console.log('PASS voluntary playtime, no upload, daily to tour, home, back, save, delete, discard KO/EN 320–667');
  }catch(e){
   console.error(p.url(),errors);
   await shot('failure');throw e;
  }
 }finally{await b?.close();app.closeAllConnections();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
