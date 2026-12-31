// A fresh member on a small phone. No real session or persistent database.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29872';
 const server=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise(resolve=>server.listen(29872,'127.0.0.1',resolve));
  browser=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const errors=[];
  const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,locale:'ko-KR',reducedMotion:'reduce'});
  page.setDefaultTimeout(15000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('dialog',d=>d.accept());
  const tap=sel=>page.locator(sel).first().tap();
  const shot=async file=>{
   if(process.env.RUNWAY_SHOTS)await page.screenshot({path:join(process.env.RUNWAY_SHOTS,file+'.png'),scale:'css'});
  };
  const show=async (hash,selector)=>{
   await page.evaluate(h=>location.hash=h,hash);
   await page.waitForSelector(selector);
  };
  const fits=async selector=>{
   const bad=await page.locator(selector).evaluateAll(nodes=>nodes.filter(n=>{
    const r=n.getBoundingClientRect();
    return r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }).map(n=>n.outerHTML.slice(0,75)));
   assert.deepEqual(bad,[],selector);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  const get=async path=>(await page.request.get(origin+'/api/'+path)).json();
  const post=async (path,data)=>page.request.post(origin+'/api/'+path,{headers:{origin},data});
  await page.goto(origin+'/?lang=ko');
  await page.tap('#open-register');
  await page.fill('#user','코디테스트');await page.fill('#pass','isolated-looks-123');
  await tap('[value=register]');await tap('#join-accept');await page.waitForSelector('#first-open');
  await page.waitForSelector('[data-home-avatar] canvas');
  await fits('#first-open,#first-skip,#home-prize,.play-mode-stage,#rp-dock a');
  assert(await page.locator('#home-prize strong').evaluate(n=>n.clientWidth>25&&n.clientHeight>10));
  await shot('first-home');
  const start=(await get('profile')).member;
  await tap('#first-skip');
  await page.waitForFunction(()=>window.runway.value.welcomeLook===false);
  await page.reload();await page.waitForSelector('#rp-gift');
  assert(await page.isHidden('#first-open'));
  await show('hub?tab=social&view=season','.my-style button');
  await tap('.my-style button');await page.waitForSelector('.entry-selected canvas');
  await tap('#hub footer .solid');await page.waitForSelector('.my-style button:nth-of-type(2)');
  const initial=await get('club');
  assert.equal(initial.style,initial.currentStyle);
  await tap('#rp-gift');await page.waitForSelector('.debut-gift');
  await fits('.debut-gift');await shot('gift');
  await tap('.debut-gift');await page.waitForSelector('#first-play:enabled');
  await tap('#first-sets button[value=dusk]');await tap('#first-hair button[value=hair-lilac]');
  await page.waitForSelector('#first-save:enabled');await fits('#first-play,#first-save');
  await shot('first-choice');await tap('#first-save');
  await page.waitForFunction(()=>window.runway.value.firstHair==='hair-lilac');
  await page.waitForSelector('.debut-gift',{state:'detached'});
  const earned=(await get('profile')).member;
  assert.equal(earned.value.owned.length,start.value.owned.length+4);
  const retry=await post('wallet',{owner:earned.owner,rev:earned.rev,action:'saveFirstLook',args:[{body:'female',hair:'hair-peach',set:'berry',face:'smile',skin:'peach'}]});
  assert.equal((await retry.json()).ok,false);
  await show('home','#home [data-home-avatar] canvas');
  await page.waitForSelector('#rp-gift [data-ready]:visible');
  assert.equal(await page.locator('[data-ready]:visible').count(),1);
  await shot('style-home');
  await show('hub?tab=social&view=season','.my-style .art canvas');
  const changed=await get('club');
  assert.notEqual(changed.style,changed.currentStyle);
  const top=sel=>page.locator(sel+' canvas [data-layer=top]').getAttribute('data-item');
  assert.equal(await top('.my-style'),'top-stripe');
  await tap('.show-head button');await page.waitForSelector('.show-head button:nth-of-type(2)');
  await tap('.show-head button');await page.waitForSelector('.entry-looks > :nth-child(2) canvas');
  assert.equal(await top('.entry-selected'),'top-stripe');
  assert.equal(await top('.entry-looks > :nth-child(2)'),'top-starlit');
  await fits('#fields button,#hub footer button');await shot('season-choice');
  // Another device publishes between preview and confirmation.
  assert((await post('publish',{owner:start.owner,style:changed.currentStyle})).ok());
  const blocked=page.waitForResponse(r=>r.url().endsWith('/api/season')&&r.request().method()==='POST');
  await tap('#hub footer .solid');assert.equal((await blocked).status(),409);
  await page.waitForSelector('#hub [role=alert]:not(:empty)');
  assert.equal((await get('season')).entered,false);
  await page.reload();await page.waitForSelector('.show-head button:nth-of-type(2)');
  await tap('.show-head button');await page.waitForSelector('.entry-selected canvas');
  assert.equal(await top('.entry-selected'),'top-starlit');
  await tap('#hub footer .solid');await page.waitForSelector('.gallery .art canvas');
  assert.equal(await top('.gallery .tile'),'top-starlit');
  await show('avatar?view=shop','.avatar-item');
  await page.locator('.avatar-tabs').getByText('스튜디오').tap();
  await page.getByRole('button',{name:/사진 내보내기/}).tap();
  await page.waitForSelector('.photo-live canvas');
  await page.fill('#outfit-card-name','별빛 화보');
  await tap('.photo-live');await page.waitForSelector('#photo-enlarged canvas');
  assert.match(await page.locator('#photo-enlarged h2').innerText(),/별빛 화보/);
  await fits('#photo-enlarged canvas,#photo-enlarged button');await shot('photo-detail');
  await tap('#photo-enlarged button');assert.equal(await page.inputValue('#outfit-card-name'),'별빛 화보');
  assert.deepEqual(errors,[]);
  console.log('PASS mobile welcome, deferred gift, single badge, stale and confirmed season entries, enlarged photo');
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
