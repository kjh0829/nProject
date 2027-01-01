// Member UI, isolated SQLite. Uses real touch events and the server's checkout.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const port=29523,origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const page=await browser.newPage({isMobile:true,hasTouch:true,locale:'ko-KR',reducedMotion:'reduce',viewport:{width:393,height:648}});
  const errors=[],quotes=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('dialog',dialog=>dialog.accept());
  page.on('request',req=>{
   if(req.url()===origin+'/api/wallet'&&req.method()==='POST'){
    const data=req.postDataJSON();
    if(data.action==='purchaseAndWearAvatar'&&data.quote)quotes.push(data.quote);
   }
  });
  page.setDefaultTimeout(12000);
  const tap=selector=>page.locator(selector).first().tap();
  const studio=async tool=>{
   await tap('#rack-studio-open');
   await tap('.studio-tools button:nth-of-type('+tool+')');
  };
  const snapshot=()=>page.evaluate(()=>{const {owned,spent,equipped,dyes,collection}=runway.value;return {owned,spent,equipped,dyes,looks:collection?.looks}});
  const sizes=[[320,568],[360,640],[390,844],[667,315],[844,390],[393,648]];
  const check=async selector=>{
   for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    const failures=await page.evaluate(async selector=>{
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
     // A resize or a completed avatar render can replace all six rows.
     // Sample the current elements and hit-test them in the same frame.
     const controls=document.querySelectorAll(selector);
     const bad=[];
     if(selector==='[data-load-look]'&&controls.length!==6)bad.push('expected six looks');
     if(!controls.length)bad.push('missing');
     if(document.documentElement.scrollWidth>innerWidth)bad.push('overflow');
     const photo=document.querySelector('.card-ready #outfit-export-preview img')?.getBoundingClientRect();
     for(const e of controls){
      const r=e.getBoundingClientRect();
      if(photo&&(photo.height<80||photo.width<80||(photo.bottom>r.top+.5&&photo.right>r.left+.5)))bad.push('photo overlaps or collapses');
      const x=r.left+r.width/2,y=r.top+r.height/2;
      if(r.width<43.9||r.height<43.9||r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5||
         ![-16,0,16].every(dx=>[-16,0,16].every(dy=>e.contains(document.elementFromPoint(x+dx,y+dy)))))bad.push([e.outerHTML.slice(0,100),r.toJSON(),document.elementFromPoint(x,y)?.outerHTML.slice(0,80)]);
     }
     return bad;
    },selector);
    assert.deepEqual(failures,[],selector+' at '+width+'×'+height+' '+JSON.stringify(failures));
   }
  };
  await page.goto(origin);
  await page.tap('#open-register');
  await page.fill('#user','touchlooks');await page.fill('#pass','test-outfit-152');
  await tap('[value=register]');await tap('#join-accept');await page.waitForSelector('#first-open');await tap('#first-skip');
  await page.waitForFunction(()=>!runway.value.welcomeLook);
  await page.goto(origin+'/?lang=ko#avatar?item=top-mint');
  await page.waitForSelector('#avatar-item-action[data-action=buy]:enabled');
  const initial=await snapshot();
  const cost=await page.evaluate(async()=>(await import('./collection-core.mjs')).outfitPrice(runway.value,{top:'top-mint'}));
  assert(cost>0);
  // Repeating the initial action cannot spend points. The second button arms only after the dialog opens.
  await page.evaluate(()=>{
   document.querySelector('#avatar-item-action').click();
   const buy=document.querySelector('#wear-confirm');
   if(!buy.disabled)throw Error('confirmed too early');
   buy.click();
  });
  await page.waitForSelector('#wear-confirm:enabled');
  await check('#wear-checkout button');
  const balance=await page.evaluate(async()=>(await import('./avatar-core.mjs')).avatarBalance(runway.value));
  assert((await page.innerText('#wear-balance strong')).includes(String(balance-cost)+' P'));
  const back=async(opener,modal)=>{
   const url=page.url();
   await page.evaluate(()=>history.back());
   await page.locator(modal).waitFor({state:'hidden'});
   await page.waitForFunction(selector=>document.activeElement.matches(selector),opener);
   assert.equal(page.url(),url);
  };
  await back('#avatar-item-action','#wear-checkout');
  assert.deepEqual(await snapshot(),initial);
  assert.deepEqual(quotes,[]);
  await tap('[data-avatar-slot=shoes]');await tap('[data-avatar-item=shoes-red]');
  await tap('#avatar-item-detail button[aria-haspopup]');await tap('#avatar-bundle');
  await tap('.rack-price-line span');assert.equal(await page.locator('.rack-price-line').count(),2);
  await page.locator('.rack-price-line button').last().tap();
  await tap('#rack-detail .sheet-head button');
  await tap('#avatar-item-action');await page.waitForSelector('#wear-confirm:enabled');
  await page.evaluate(()=>{const b=document.querySelector('#wear-confirm');b.click();b.click()});
  await page.waitForFunction(()=>runway.value.equipped.top==='top-mint');
  assert.deepEqual(quotes,[cost]);
  assert.equal((await snapshot()).spent,initial.spent+cost);
  await tap('#mix-dye');await tap('.mix-parts [data-part=top]');
  await tap('.mix-swatches [aria-label=체리]');await tap('.mix-global:enabled');
  await tap('#mix-confirm [value=ok]');
  await page.waitForFunction(()=>runway.value.dyes?.top===5);
  await tap('#mix-dye');await tap('.mix-parts [data-part=top]');await tap('.mix-actions>[aria-expanded]');
  await tap('.mix-reset-options button:nth-child(2)');await tap('.mix-actions>.mix-cancel');
  await tap('#mix-dye');await back('#mix-dye','#mix-room');
  assert.equal((await snapshot()).dyes.top,5);
  await studio(3);
  for(let i=0;i<6;i++){
   const name=i?'코디 '+i:'겨울 카페로 떠나는 데이트 코디';
   await page.fill('#collection-look-name',name);
   await tap('[data-save-look="'+i+'"]');
   await page.waitForFunction(i=>runway.value.collection?.looks[i],i);
   await page.waitForFunction(()=>!document.querySelector('#collection-look-name').value);
  }
  const saved=await snapshot();
  await tap('[data-look-mode=load]');
  assert.equal(await page.locator('[data-save-look]').count(),0);
  assert.equal(await page.locator('[data-load-look]').count(),6);
  await check('[data-load-look]');
  await tap('[data-look-mode=save]');await tap('[data-save-look="0"]');
  await page.waitForSelector('.action-confirm[open]');
  await back('[data-save-look="0"]','.action-confirm');
  assert(await page.locator('#fitting-sheet').isVisible());
  assert.deepEqual(await snapshot(),saved);
  await tap('#fitting-sheet [data-dismiss]');
  await studio(2);assert.equal(await page.locator('.locked-scene').count(),0);
  await tap('#available-scenes');assert(await page.locator('.locked-scene:disabled').count()>0);
  await back('#rack-studio-open','#fitting-sheet');
  await studio(4);await tap('#outfit-export-button:enabled');
  await page.waitForSelector('#photo-edit');
  await check('#outfit-export-preview .print-actions>*');
  await tap('#photo-edit');await page.waitForSelector('#outfit-export-button:enabled');
  await tap('#fitting-sheet [data-dismiss]');
  await page.waitForFunction(()=>!history.state?.runwayDialog);
  await page.reload();await page.waitForSelector('.avatar-item:enabled');
  assert.deepEqual(await snapshot(),saved);assert.deepEqual(errors,[]);
  console.log('PASS checkout, price details, dyes, six outfits, backgrounds and rotated photo controls');
 }finally{await browser?.close();app.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
