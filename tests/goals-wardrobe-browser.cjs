// A pinned shop piece, album, weekly trial and box, all from one disposable account.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29754';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'preview',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29754,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:393,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  p.setDefaultTimeout(18000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  assert((await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'ClosetGoal',password:randomUUID()}})).ok());
  const open=async(hash,lang='ko')=>{
   await p.goto(origin+'/?lang='+lang+hash);
   await p.waitForFunction(()=>window.runway?.value.routine);
  };
  const shot=async name=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'closet-'+name+'.png')});
  };
  await open('#home');
  await p.evaluate(async()=>{
   const api=await import('/avatar-store.mjs');
   const look={body:'female',hair:'hair-peach',skin:'peach',face:'smile',set:'dusk'};
   for(const [action,payload] of [['saveFirstLook',look],['toggleFavorite','rose-silk-top'],['setAvatarWish','rose-silk-top']]){
    const result=await api[action](payload);
    if(!result.ok)throw Error(action+' '+result.reason);
   }
  });
  const original=()=>p.evaluate(()=>[runway.value.owned,runway.value.equipped,runway.value.spent,runway.value.dyes,runway.value.body]);
  const before=await original();
  const banner=p.locator('body > #star-banner');
  if(await banner.isVisible()){
   assert((await banner.boundingBox()).height<100);
   await banner.waitFor({state:'hidden'});
  }
  for(const [width,height,lang] of [[393,680,'ko'],[320,568,'ko'],[667,315,'ko'],[320,568,'en'],[667,315,'en']]){
   await p.setViewportSize({width,height});
   const size=lang+width;
   await open('#home',lang);
   const card='#home-prize[data-wish-kind="shop"]';
   await p.waitForSelector(card+' canvas');
   const price=await p.evaluate(()=>runway.pricing.list['rose-silk-top']??300);
   const short=await p.evaluate(async price=>price-(await import('/avatar-core.mjs')).avatarBalance(runway.value),price);
   const text=await p.innerText(card);
   assert(text.includes(price+' P')&&text.includes(short+' P'),text);
   await shot('wish-'+size);
   if(width===393){
    await p.tap(card);
    await p.waitForSelector('#avatar-item-detail');
    await open('#play?style=regions');
    await p.waitForSelector('a.goal-next[href*="rose-silk-top"]');
    assert((await p.innerText('.goal-next')).includes(short+' P'));
    await shot('goal');
   }
   await open('#avatar?book=starlit',lang);
   await p.waitForSelector('#lookbook .album-mission');
   assert.match(await p.innerText('#lookbook .album-ratio'),/3\/3/);
   assert.match(await p.innerText('#lookbook .album-route'),/3\/6.*\d+ P/s);
   await shot('album-'+size);
   const issues=await p.evaluate(()=>{
    const body=document.querySelector('#lookbook .album-body');
    const issues=[];
    if(body.scrollHeight>body.clientHeight+1)issues.push(['album',body.scrollHeight,body.clientHeight]);
    for(const el of document.querySelectorAll('#lookbook .album-choice button:not([hidden])')){
     const r=el.getBoundingClientRect();
     if(r.left<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||r.height<44||el.scrollWidth>el.clientWidth+1)
      issues.push([el.innerText,r.left,r.top,r.width,r.height]);
    }
    return issues;
   });
   assert.deepEqual(issues,[],size+' '+JSON.stringify(issues));
   await p.tap('.album-mission');
   await p.waitForSelector('#avatar-item-detail');
   assert.match(p.url(),/item=.*starlit/);
   assert.deepEqual(await original(),before);
  }
  await p.setViewportSize({width:393,height:680});
  await open('#hub?tab=rewards&view=week');
  await p.waitForSelector('.mission-trial button');
  const href=await p.getAttribute('.mission-trial a','href');
  assert.equal(href,await p.evaluate(()=>'#avatar?book='+runway.pricing.themeId));
  await p.tap('.mission-trial button');
  await p.waitForSelector('.mission-trial button:has-text("체험 종료")');
  await shot('trial');
  await p.tap('.mission-trial a');
  await p.waitForSelector('#lookbook .album-mission');
  assert.deepEqual(await original(),before);
  await p.tap('#lookbook .album-close');
  const box=await p.evaluate(async()=>{
   const id=(await import('/theme-pieces.mjs')).themePieces[0].id;
   if(!(await (await import('/avatar-store.mjs')).setAvatarWish(id)).ok)throw Error('box wish');
   return id;
  });
  await open('#home');
  await p.tap('#home-prize[data-wish-kind="box"]');
  await p.waitForSelector('#theme-box [aria-pressed=true][data-box-item="'+box+'"]');
  assert.deepEqual(await original(),before);
  assert.deepEqual(errors,[]);
  console.log('PASS shop wishes, album progress and prices, trial, box route, unchanged wardrobe');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
