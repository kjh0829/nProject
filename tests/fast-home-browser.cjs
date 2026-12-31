// Exercise the actual browser cache (Playwright routing would disable it).
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {join}=require('node:path');
(async()=>{
 process.env.TZ='Asia/Seoul';
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29206';
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{COMMUNITY:'on',ANALYTICS:'off'}});
 const requests=[],errors=[];
 const [serve]=app.listeners('request');
 const gate=Promise.withResolvers();
 let pause=true,browser;
 app.removeListener('request',serve);
 app.on('request',async(req,res)=>{
  requests.push(req.url);
  if(pause&&req.url.startsWith('/member-ui.mjs?'))await gate.promise;
  return serve(req,res);
 });
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29206,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const p=await browser.newPage({viewport:{width:393,height:648},locale:'ko-KR',isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  p.setDefaultTimeout(18000);
  const post=async(path,data)=>{
   const r=await p.request.post(origin+'/api/'+path,{headers:{origin},data});
   assert.equal(r.status(),200);return r.json();
  };
  const register=async name=>{
   await post('register',{name,password:'example-fast-home'});
   const profile=await p.request.get(origin+'/api/profile');
   assert.match(profile.headers()['cache-control'],/no-store/);
   return (await profile.json()).member;
  };
  const member=await register('하늘코디');
  await post('wallet',{owner:member.owner,rev:member.rev,action:'skipFirstLook',args:[]});
  const get=()=>p.goto(origin+'/?lang=ko',{waitUntil:'commit'});
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,name+'.png')})};
  const positions=()=>p.evaluate(()=>[...document.querySelectorAll('#home .play-mode-card,#home .rp-shortcuts>*')].map(el=>{
   const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height];
  }));
  const ready=async()=>{
   await p.waitForSelector('#home .rp-shortcuts:not([inert])');
   await p.waitForSelector('[data-home-avatar] canvas');
   await p.waitForSelector('#home-prize:not([hidden])');
   await p.waitForFunction(()=>window.runway.summary?.level>0);
  };
  const home=await get();
  assert.match(home.headers()['cache-control'],/no-store/);
  await p.waitForSelector('#home .rp-shortcuts[inert]');
  const before=await positions();
  assert.equal(before.length,7);
  await shot('waiting');
  pause=false;gate.resolve();
  await ready();await p.waitForTimeout(300);
  const after=await positions();
  assert.ok(before.every((r,i)=>r.every((v,j)=>Math.abs(v-after[i][j])<=1)),JSON.stringify({before,after}));
  assert.equal(requests.filter(x=>/\.css\?rp=/.test(x)).length,1);
  assert.ok(requests.filter(x=>x.includes('.mjs')).every(x=>x.includes('?rp=')));
  const asset=requests.find(x=>x.startsWith('/avatar-store.mjs?rp='));
  assert.ok(asset);
  const wallet=await p.request.get(origin+asset);
  assert.match(wallet.headers()['cache-control'],/immutable/);
  assert.match(await wallet.text(),/\/api\/wallet/);
  const old=await p.request.get(origin+'/avatar-store.mjs?rp=outdated');
  assert.doesNotMatch(old.headers()['cache-control'],/immutable/);
  assert.ok(await p.evaluate(async()=>await import('./avatar-store.mjs')===await import(runway.imports['/avatar-store.mjs'])));
  const parallel=await p.evaluate(()=>{
   const files=performance.getEntriesByType('resource').filter(e=>e.name.includes('studio-wardrobe/')&&e.name.endsWith('.webp'));
   return files.filter(e=>e.startTime<Math.min(...files.map(f=>f.responseEnd))).length;
  });
  assert.ok(parallel>=2,'outfit sheets should start together, got '+parallel);
  await shot('home');
  await p.goto('about:blank');
  requests.length=0;
  await get();await ready();await p.waitForTimeout(300);
  assert.equal(requests.filter(x=>/\.m?js\?|\.css\?/.test(x)).length,0);
  assert.ok(requests.some(x=>x.startsWith('/api/club')));
  console.log('Home cache revisit',requests.length,'requests,',parallel,'parallel sheets');
  for(const width of [320,360,390,393]){
   await p.setViewportSize({width,height:width===320?568:648});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1));
   assert.ok(await p.evaluate(()=>{
    const note=document.querySelector('#home [data-art=gift] small');
    note.style.letterSpacing='0.8px';
    const fits=note.scrollWidth<=note.clientWidth+1;
    note.style.letterSpacing='';
    return fits;
   }),'gift text overflow at '+width);
   if(width===320)await shot('gift320');
  }
  await p.goto('about:blank');await p.context().clearCookies();
  const second=await register('초록코디');
  // Slow modules must not expose a working-looking skip button too soon.
  const bind=Promise.withResolvers();
  await p.route('**/fitting-tools.mjs?*',async route=>{await bind.promise;await route.continue()});
  await p.goto(origin+'/?lang=en',{waitUntil:'commit'});
  try{
   await p.waitForSelector('#welcome-look[inert]');
   assert.ok(await p.locator('#first-skip').isHidden());
  }finally{bind.resolve();}
  await p.waitForSelector('#welcome-look:not([inert])');
  await p.waitForSelector('#rp-gift');await p.waitForSelector('#first-open');
  assert.equal(await p.evaluate(()=>runway.owner),second.owner);
  assert.equal(await p.evaluate(()=>document.documentElement.dataset.startLanguage),'en');
  assert.ok((await p.locator('#rp-dock').innerText()).includes('Play'));
  await p.tap('#first-skip');
  await p.waitForFunction(()=>!runway.value.welcomeLook);
  assert.deepEqual(errors,[]);
  console.log('PASS stable home, member cache, single wallet, version rollover, layout and language switch');
 }finally{gate.resolve();await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
