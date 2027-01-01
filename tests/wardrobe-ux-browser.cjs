const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29862';
 const server=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>server.once('error',no).listen(29862,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const admin=await browser.newContext();
  assert.ok((await admin.request.post(origin+'/api/register',{headers:{origin},data:{name:'shopAdmin',password:'sample-shop-92'}})).ok());
  await admin.close();
  const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce',timezoneId:'Asia/Seoul',locale:'ko-KR'});
  const errors=[];
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  const tap=selector=>p.locator(selector).first().tap();
  const wait=ms=>p.waitForTimeout(ms);
  const shot=async name=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'rack-'+name+'.png')});
  };
  const fit=async name=>{
   await wait(180);await shot(name);
   const issues=await p.evaluate(()=>{
    const bad=[];
    const layout=document.querySelector('.avatar-layout');
    if(layout.scrollHeight-layout.clientHeight>1)bad.push('scroll '+(layout.scrollHeight-layout.clientHeight));
    for(const el of document.querySelectorAll('.avatar-shopping button,.avatar-shopping #avatar-go,.rack-pages button')){
     const {x,y,width,height}=el.getBoundingClientRect();
     if(!height||!width)continue;
     const key=el.id||el.textContent;
     if(x<-.5||y<-.5||width<43.9||height<43.9||x+width>innerWidth+.5||y+height>innerHeight+.5||
       !el.contains(document.elementFromPoint(x+width/2,y+height/2)))bad.push(key+' '+[x,y,width,height].map(Math.round));
    }
    return bad;
   });
   if(issues.length)errors.push([name,issues]);
  };
  const item='.avatar-item:not(:disabled)';
  const ids=()=>p.locator('.avatar-item').evaluateAll(els=>els.map(e=>e.dataset.avatarItem));
  const state=()=>p.evaluate(()=>({worn:runway.value.equipped,colors:runway.value.dyes,spent:runway.value.spent,favs:runway.value.collection?.favorites||[]}));
  await p.goto(origin);
  await p.tap('#open-register');
  await p.fill('#user','shopPlayer');await p.fill('#pass','sample-shop-38');await tap('[value=register]');await tap('#join-accept');
  await p.waitForSelector('#rp-gift');if(await p.locator('#first-skip').isVisible())await tap('#first-skip');
  await p.evaluate(()=>location.hash='avatar?view=shop');
  await p.locator('#rp-notice').waitFor({state:'hidden'});
  await p.waitForSelector(item);
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[667,315]]){
   await p.setViewportSize({width,height});await wait(200);
   for(const slot of ['top','shoes']){
    await tap('[data-avatar-slot="'+slot+'"]');
    await p.waitForSelector(item);
    const id=(await ids())[0];
    for(const ratio of [.5,.23,.77]){
     const b=await p.locator('.avatar-item-art').first().boundingBox();
     await p.touchscreen.tap(Math.round(b.x+ratio*b.width),Math.round(b.y+b.height/2));
     await p.waitForSelector('#rack-heart[data-favorite="'+id+'"]');
     assert.deepEqual((await state()).favs,[]);
    }
    await fit(slot+width);
    await tap('#avatar-preview-cancel');
   }
  }
  await p.setViewportSize({width:320,height:568});
  await tap('[data-avatar-slot=top]');
  await tap('.garment.on-sale .avatar-item');
  const id=await p.locator('#rack-heart').getAttribute('data-favorite');
  const price=await p.evaluate(k=>runway.pricing.list[k],id);
  await tap('#rack-heart');
  await p.waitForSelector('#rack-heart[aria-pressed=true]');
  await tap('.garment.on-sale .avatar-item');
  await p.waitForSelector('#rack-heart[aria-pressed=true]');
  assert.deepEqual((await state()).favs,[id]);
  await tap('#avatar-item-action');
  await tap('#wear-confirm');
  await p.waitForFunction(k=>runway.value.equipped.top===k,id);
  assert.equal((await state()).spent,price);
  await p.waitForSelector('#avatar-status.purchase-saved:not(:empty)');
  await shot('purchase');
  assert.equal(await p.locator('#star-banner:visible,.reward-runway:visible').count(),0);
  // Save a model color on the purchased item, before previewing a second
  // unowned top. The latter now accepts temporary colors only.
  await tap('#mix-dye');
  await tap('button[aria-label=체리]');
  await tap('.mix-global:enabled');await tap('#mix-confirm [value=ok]');
  await p.waitForFunction(()=>runway.value.dyes?.top===5);
  await tap(item);
  assert.equal(await p.locator('#avatar-status').textContent(),'');
  await fit('single-short');
  await tap('[data-avatar-slot=bottom]');
  await tap(item);
  await fit('total');
  const bill=p.locator('#avatar-item-detail button[aria-haspopup]:not(#rack-save-look)');
  // The weekly sale rotates. Nocturne bottoms have a higher base price.
  const sale=await p.evaluate(()=>runway.pricing.list[document.getElementById('rack-heart').dataset.favorite]);
  const total=60+sale;
  assert.ok((await bill.innerText()).includes('2벌 '+total+'P · '+(total+price-110)+'P 부족'));
  await bill.tap();await tap('#avatar-bundle');await shot('prices');
  const prices=await p.locator('#avatar-item-name').innerText();
  assert.match(prices,/60 P/);
  assert.ok(prices.includes(sale+' P ('+sale/4+' P 할인)'));
  await tap('#rack-detail .sheet-head button');await tap('#avatar-preview-cancel');
  await tap('#filter-toggle');
  await p.selectOption('#avatar-sort','price-up');await tap('#rack-apply');
  await tap('.rack-pages [aria-label="다음 페이지"]');
  await fit('sorted');
  await tap(item);await fit('sorted-selected');await tap('#avatar-preview-cancel');
  const before=await state(),order=await ids();
  await tap('#lookbook-open');
  await p.locator('.album-tabs:not(.album-designs) button').nth(1).tap();
  await tap('.album-row');await shot('collection');await tap('.album-apply');
  await p.waitForSelector('#rack-color[aria-pressed=true]');
  await wait(1400);await fit('original');
  assert.equal(await p.locator('.item-mark').count(),0);
  await tap('#rack-color');
  await fit('dyed');
  assert.ok(await p.locator('.item-mark').count());
  await tap('#avatar-preview-cancel');
  assert.deepEqual(await state(),before);assert.deepEqual(await ids(),order);
  assert.equal(await p.locator('#avatar-sort').inputValue(),'price-up');
  await fit('restored');
  await tap('#avatar-undo');
  assert.notEqual(await p.locator('#edition-picker').inputValue(),'');
  await tap('#avatar-preview-cancel');
  assert.deepEqual(await ids(),order);
  await tap('#filter-toggle');
  await p.selectOption('#edition-picker','citrus-lane');
  await p.waitForSelector('#rack-clear');
  await fit('filtered');
  await tap('#filter-toggle');
  assert.ok((await p.locator('#edition-set').boundingBox()).height>=44);
  await shot('sheet');await tap('#rack-apply');await tap('#rack-clear');
  assert.equal(await p.locator('#edition-picker').inputValue(),'');
  assert.equal(await p.locator('#avatar-slots button:visible').count(),6);
  await tap('[data-avatar-tab=wardrobe]');
  await tap('[data-avatar-slot=top]');
  await tap('.garment:not(.worn) .avatar-item');
  await tap('#rack-color');
  await p.waitForSelector('#rack-color[aria-pressed=true]');
  await fit('confirm');
  await tap('#avatar-item-action');
  await p.waitForSelector('#rack-color[aria-pressed=false]');
  await fit('apply');
  assert.deepEqual(await state(),before);
  await tap('#avatar-item-action');
  await p.waitForFunction(last=>runway.value.equipped.top!==last,id);
  assert.deepEqual((await state()).colors,before.colors);
  assert.equal((await state()).spent,before.spent);
  await p.goto(origin+'/?lang=en#avatar?view=shop');
  await p.waitForSelector(item);
  await tap(item);
  await tap('[data-avatar-slot=bottom]');
  await tap(item);
  await fit('en');
  await tap('#filter-toggle');
  await p.selectOption('#avatar-sort','price-up');await tap('#rack-apply');
  await fit('en-filter');
  await p.setViewportSize({width:667,height:315});await wait(200);
  await fit('en-horizontal');
  assert.deepEqual(errors,[]);
  console.log('PASS garment touch targets, favorite, purchase receipt, color preview, restored rack, price breakdown');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
