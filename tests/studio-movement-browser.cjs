// Use a new member on an in-memory trial instance. Measure the actual
// playing canvases, not a second animation engine or a prerecorded clip.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29172';
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29172,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ko-KR',reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.addInitScript(()=>{
   window.takes=[];
   new MutationObserver(changes=>{
    for(const {target} of changes){
     if(!target.dataset.gesture)continue;
     const mark={kind:target.dataset.gesture,host:target.parentElement?.id,frames:0,different:0};
     takes.push(mark);
     const small=document.createElement('canvas');
     small.width=90;small.height=178;
     const ctx=small.getContext('2d',{willReadFrequently:true});
     let last;
     function observe(){
      if(!target.isConnected||!target.dataset.gesture||!target.width){mark.done=true;return;}
      ctx.clearRect(0,0,90,178);ctx.drawImage(target,0,0,90,178);
      const data=ctx.getImageData(0,0,90,178).data;
      if(last&&data.some((v,i)=>Math.abs(last[i]-v)>12))mark.different++;
      last=data;mark.frames++;
      requestAnimationFrame(observe);
     }
     observe();
    }
   }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-gesture']});
  });
  const shot=async label=>{
   if(process.env.RUNWAY_SHOTS)await page.screenshot({path:join(process.env.RUNWAY_SHOTS,'move-'+label+'.png')});
  };
  const tap=selector=>page.locator(selector).first().tap();
  const count=()=>page.evaluate(()=>takes.length);
  const played=async(kind,from,label)=>{
   await page.waitForFunction(([kind,from])=>takes.slice(from).some(t=>t.kind===kind),[kind,from]);
   await shot(label);
   await page.waitForFunction(([kind,from])=>takes.slice(from).some(t=>t.kind===kind&&t.done),[kind,from]);
   const take=await page.evaluate(([kind,from])=>takes.slice(from).findLast(t=>t.kind===kind),[kind,from]);
   assert(take.different>=2,JSON.stringify(take));
  };
  const wallet=()=>page.evaluate(()=>runway.value);
  const memory=()=>page.evaluate(async()=>(await import('/avatar-runtime.mjs?canvas=studio-wrap-v20')).avatarPreviewStats());
  await page.goto(origin);
  await page.tap('#open-register');
  await page.fill('#user','motion120');await page.fill('#pass','motion-fixture-120');
  await tap('[value=register]');await tap('#join-accept');
  await page.waitForFunction(()=>window.runway?.value.routine);
  await played('wave',0,'home');
  await page.goto(origin+'/#avatar?view=shop');
  await page.waitForSelector('#avatar-stage canvas');
  const original=await wallet();
  for(const [slot,kind] of [['top','fit'],['shoes','shoes']]){
   await tap('[data-avatar-slot='+slot+']');
   const button=page.locator('[data-avatar-item]:not([disabled]):not([data-avatar-item="'+original.equipped[slot]+'"])').first();
   const start=await count();
   await button.tap();
   await played(kind,start,kind);
  }
  assert.deepEqual(await wallet(),original);
  const begin=await count();
  await page.goto(origin+'/#avatar?daily=1');
  await page.waitForSelector('#dress-code[open] canvas[data-pose=runway]');
  await played('runway',begin,'daily');
  await tap('#dress-code .mix-head button');
  await tap('#lookbook-open + button');await tap('.studio-tools button:nth-of-type(4)');
  await page.waitForSelector('.photo-live[aria-busy=false] canvas');
  await tap('[data-photo-tool=pose]');
  const shooting=await count();
  await tap('[data-photo-value=victory]');
  await played('victory',shooting,'victory');
  const before=await count();
  await tap('[data-photo-value=runway]');
  await page.waitForFunction(n=>takes.length>n,before);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForSelector('[data-gesture]',{state:'detached'});
  await tap('[data-photo-value=wave]');
  await page.waitForSelector('.photo-live[aria-busy=false] canvas');
  assert.equal(await count(),before+1);
  assert.deepEqual(await wallet(),original);
  await tap('#fitting-sheet [data-dismiss]');
  // Closing both studio layers unwinds their same-URL history entries.
  await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
  await tap('#rp-dock [href="#home"]');
  await page.waitForURL(url=>url.hash==='#home');
  await page.waitForSelector('[data-home-avatar] canvas[data-pose=wave]');
  assert.equal(await count(),before+1);
  assert.equal((await memory()).motionPixels,0);
  await page.evaluate(()=>document.body.classList.add('gentle'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(origin+'/#avatar?daily=1');
  await page.waitForSelector('#dress-code[open] canvas[data-pose=runway]');
  assert.equal(await count(),before+1);
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  assert.deepEqual(await memory(),{activePreviews:0,motionPixels:0,canvasPixels:0});
  assert.deepEqual(errors,[]);
  console.log('PASS',await page.evaluate(()=>takes),'preview-only, reduced motion, stage cleanup');
 }finally{await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
