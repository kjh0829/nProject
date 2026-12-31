// Trial input must not read or merge an existing player's game saves.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:39407';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',ANALYTICS:'off'}});
 let b;
 try{
  await new Promise((go,fail)=>app.once('error',fail).listen(39407,'127.0.0.1',go));
  b=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await b.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'ko-KR'});
  p.setDefaultTimeout(12000);
  const errors=[],posts=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.method()==='POST')posts.push(new URL(r.url()).pathname);});
  const shot=async key=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'trial-'+key+'.png')});};
  const fit=async()=>{
   const clipped=await p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]));
   assert(clipped.every(size=>size.every(v=>v<2)),JSON.stringify([p.viewportSize(),clipped]));
  };
  await p.goto(origin+'/?lang=ko');
  await p.evaluate(()=>localStorage.setItem('teum-avatar-v1','untouched'));
  await shot('login');
  await p.tap('#try-stage');await p.waitForSelector('.try-board [data-tip]');await shot('puzzle');await fit();
  for(let i=0;i<6&&await p.locator('.try-board').count();i++){
   if(i)await p.tap('#try-body button:has-text("힌트")');
   const pair=await p.locator('.try-board [data-tip]').evaluateAll(c=>c.map(e=>e.dataset.tryCell));
   assert.equal(pair.length,2);
   for(const j of pair)await p.tap('[data-try-cell="'+j+'"]');
  }
  assert.match(await p.innerText('#try-title'),/완주/);
  await p.waitForSelector('.try-looks>div:nth-child(2) canvas');await shot('looks');await fit();
  await p.tap('#try-body button:has-text("남성복")');
  await p.waitForSelector('.try-looks>div:nth-child(2) canvas');await shot('mens');
  for(const [width,height] of [[667,315],[393,648]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(130);await shot('looks'+width);await fit();
  }
  await p.tap('#try-room header button');await p.waitForSelector('#try-room',{state:'detached'});
  assert.equal(await p.evaluate(()=>localStorage.getItem('teum-avatar-v1')),'untouched');
  assert.deepEqual(posts,[]);
  await p.setViewportSize({width:667,height:315});await p.goto(origin+'/?lang=en');
  await p.tap('#try-stage');await p.waitForSelector('.try-board [data-tip]');await shot('wide');await fit();
  assert.deepEqual(errors,[]);
  assert.deepEqual(posts,[]);
  console.log('PASS guest board, hints, male/female previews, no writes, 320/393/667');
 }finally{await b?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
