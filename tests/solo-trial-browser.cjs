// Trial input must not read or merge an existing player's game saves.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29407';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',ANALYTICS:'off'}});
 let b;
 try{
  await new Promise((go,fail)=>app.once('error',fail).listen(29407,'127.0.0.1',go));
  b=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await b.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'ko-KR'});
  p.setDefaultTimeout(12000);
  const errors=[],posts=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.method()==='POST')posts.push(new URL(r.url()).pathname);});
  const shot=async key=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'trial-'+key+'.png')});};
  const fit=async()=>{
   const clipped=await p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]));
   const small=await p.evaluate(()=>[...document.querySelectorAll('dialog[open] button')].find(b=>{
    const r=b.getBoundingClientRect();return r.width<43.9||r.height<43.9;
   })?.outerHTML.slice(0,100));
   assert.equal(small,undefined);
   assert(clipped.every(size=>size.every(v=>v<2)),JSON.stringify([p.viewportSize(),clipped]));
  };
  await p.goto(origin+'/?lang=ko');
  await p.evaluate(()=>localStorage.setItem('teum-avatar-v1','untouched'));
  await shot('login');
  assert(await p.isVisible('#landing'));
  assert(await p.locator('#opening-scene img').evaluateAll(imgs=>imgs.length===4&&imgs.every(im=>im.naturalWidth>0)));
  assert(!await p.isVisible('#user'));
  await p.tap('#open-login');
  assert.equal(await p.getAttribute('#pass','autocomplete'),'current-password');
  await p.tap('#show-intro');
  await p.tap('#try-stage');await p.waitForSelector('.try-board [data-tip]');await shot('puzzle');await fit();
  for(let i=0;i<6&&await p.locator('.try-board').count();i++){
   if(i)await p.tap('#try-body button:has-text("힌트")');
   const pair=await p.locator('.try-board [data-tip]').evaluateAll(c=>c.map(e=>e.dataset.tryCell));
   assert.equal(pair.length,2);
   await p.tap('[data-try-cell="'+pair[0]+'"]');
   assert.equal(await p.getAttribute('.try-board [data-tip=next]','data-try-cell'),pair[1]);
   await p.tap('[data-try-cell="'+pair[1]+'"]');
   if(!i){
    const sameBoard=async()=>p.locator('#try-body .goal,#try-body .try-board').evaluateAll(n=>n.map(el=>el.innerHTML));
    const first=await sameBoard();
    assert.match(await p.innerText('#try-body .goal'),/3 \/ 10/);
    await p.tap('#try-body .try-actions button:last-child');await p.waitForSelector('.try-looks canvas');
    await p.tap('.try-looks button[value=dusk]');
    await p.tap('#try-body .back');
    assert.deepEqual(await sameBoard(),first);
    await p.tap('#try-body .try-actions button:last-child');
    await p.tap('#try-room header button');
    assert.deepEqual(await sameBoard(),first);
   }
  }
  assert.match(await p.innerText('#try-title'),/완주/);
  await p.waitForSelector('.try-looks>button:nth-child(2) canvas');await shot('looks');await fit();
  assert.equal(await p.getAttribute('.try-looks button[value=dusk]','aria-pressed'),'true');
  await p.tap('#try-body button:has-text("남성복")');
  await p.waitForSelector('.try-looks>button:nth-child(2) canvas');await shot('mens');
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
  // A wider fallback font can shrink a nominally 44px flex child.
  const wideType=await p.addStyleTag({content:'#try-room h2{letter-spacing:1px}'});
  for(const width of [568,550]){
   await p.setViewportSize({width,height:320});await fit();
   assert(await p.locator('#try-room header button').evaluate(b=>b.getBoundingClientRect().width>=44));
  }
  await wideType.evaluate(el=>el.remove());
  await p.setViewportSize({width:393,height:680});
  await p.tap('#try-body .try-actions button:last-child');
  await p.tap('.models [value=male]');await p.tap('.try-looks [value=dusk]');
  await p.tap('#try-body .press:enabled');
  assert.equal(await p.getAttribute('#pass','autocomplete'),'new-password');
  await p.fill('#user','TrialGuest');await p.fill('#pass','try-styles-test');
  await p.tap('[value=register]');await p.tap('#join-policy');await p.tap('#notice-close');
  await p.tap('#join-cancel');await p.waitForSelector('#join-confirm',{state:'hidden'});
  assert.deepEqual(posts,[]);
  await p.tap('[value=register]');await p.tap('#join-accept');
  await p.waitForSelector('#first-open');
  assert.equal(posts.filter(path=>path==='/api/register').length,1);
  assert.deepEqual(await p.evaluate(()=>runway.trialLook),{set:'dusk',body:'male'});
  assert(await p.evaluate(()=>!runway.value.debut&&!runway.value.firstHair&&!Object.keys(runway.records).length));
  await p.tap('#first-open');
  await p.waitForSelector('#first-sets [value=dusk][aria-pressed=true]');
  await p.reload();await p.waitForSelector('#first-open');
  assert.equal(await p.evaluate(()=>runway.trialLook),undefined);
  assert.deepEqual(errors,[]);
  console.log('PASS guest board, restored progress, male/female choice, cancel and accept, one-time preference without transfer, 320/393/667');
 }finally{await b?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
