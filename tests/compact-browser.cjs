const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:27928';
 const server=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 await new Promise(resolve=>server.listen(27928,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
 try{
  const p=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true,locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
  p.setDefaultTimeout(7200);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  p.on('dialog',d=>d.accept());
  const go=async(hash,selector)=>{
   await p.evaluate(hash=>location.hash=hash,hash);
   await p.waitForSelector(selector);
   await p.waitForTimeout(200);
  };
  const sizes=[[320,568],[360,640],[375,812],[390,844],[430,932],[667,315]];
  const issues=[];
  async function measure(name,buttons,panels='',minimum=1,fit=true){
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(230);
    // Crossing 860px fetches a new 4- or 6-outfit page. Test the
    // complete grid, including all controls, instead of racing the response.
    if(name==='looks'||name==='plaza'){
     await p.waitForFunction(n=>document.querySelectorAll('#hub .gallery .tile').length===n,height>=860?6:4);
    }
    const failures=await p.evaluate(({buttons,panels,minimum,fit})=>{
     const bad=[];
     const doc=document.documentElement;
     if(doc.scrollWidth>innerWidth+1)bad.push('page width');
     if(fit&&doc.scrollHeight>innerHeight+1)bad.push('page height +'+(doc.scrollHeight-innerHeight));
     if(panels)for(const el of document.querySelectorAll(panels)){
      if(el.clientHeight&&el.scrollHeight>el.clientHeight+1)bad.push((el.id||el.className)+' height +'+(el.scrollHeight-el.clientHeight));
      if(el.clientWidth&&el.scrollWidth>el.clientWidth+1)bad.push((el.id||el.className)+' width +'+(el.scrollWidth-el.clientWidth));
     }
     let visible=0;
     for(const b of document.querySelectorAll(buttons)){
      if(!b.offsetHeight)continue;
      visible++;
      const r=b.getBoundingClientRect();
      if(r.y<0||r.x<0||r.width<43.9||r.height<43.9||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
       !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push((b.id||b.innerText)+' '+[r.x,r.y,r.width,r.height].map(Math.round));
     }
     if(visible<minimum)bad.push('only '+visible+' controls');
     return bad;
    },{buttons,panels,minimum,fit});
    if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,name+width+'.png')});
    if(failures.length)issues.push({name,width,failures});
   }
   await p.setViewportSize({width:375,height:812});
   await p.waitForTimeout(250);
   console.log(name,issues.filter(x=>x.name===name));
  }
  await p.goto(origin);
  await p.tap('#open-register');
  await p.fill('#user','휴대폰테스트');await p.fill('#pass','demo-account-123');
  await p.tap('[value=register]');await p.tap('#join-accept');await p.waitForSelector('#rp-gift');
  const member=await p.evaluate(()=>runway.owner);
  const request=p.request;
  const mail=await request.post(origin+'/api/club',{headers:{origin},data:{owner:member,target:member,action:'mail',amount:2,message:'테스트 선물',reason:'브라우저 검사',request:crypto.randomUUID()}});
  assert(mail.ok());
  await go('hub?tab=rewards','.reward-grid');
  await measure('rewards','#hub .reward-grid a,.reward-top button,#hub .actions a,#rp-dock a','#hub article',14);
  await go('read?profile=1','#pass-name');
  await measure('mine','#rp-profile a,#rp-profile button,#pass-name,#pass-title,#rp-dock a','#read',14);
  for(const [i,selector] of ['.pass-goal','#pass-panel h2:has-text("획득한 칭호")','.pass-stat'].entries()){
   await p.tap('[data-panel="0"]');
   if(i)await p.locator('.pass-tabs button').nth(i).tap();
   await p.waitForSelector(selector);
   if(!i)await measure('awards','.profile-head button','.profile-sheet',4);
   await p.tap('.profile-head>button');
   await p.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
  }
  await p.tap('[data-backup]');await p.waitForSelector('#backup-dialog[open]');await p.tap('#backup-close');
  // The same-URL history entry is removed asynchronously after close().
  await p.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
  await go('avatar?view=shop','.avatar-item:not(:disabled)');
  const shopping='.avatar-tabs button,#avatar-slots button,.avatar-item,.rack-pages button,#rp-dock a,#avatar-preview-label,#avatar-zoom,#mix-dye,#mix-random';
  await measure('rack',shopping,'.avatar-shopping,#avatar-items',25);
  const cdp=await p.context().newCDPSession(p);
  const swipe=async selector=>{
   const {x,y,width,height}=await p.locator(selector).boundingBox();
   for(const [type,ratio] of [['touchStart',.8],['touchMove',.7],['touchMove',.55],['touchMove',.4],['touchMove',.25],['touchMove',.2],['touchEnd',0]]){
    await p.waitForTimeout(40);
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:ratio?[{x:x+width*ratio,y:y+height/2}]:[]});
   }
   await p.waitForTimeout(500);
  };
  await swipe('#avatar-items');
  await p.waitForSelector('.rack-pages span:has-text("2 /")');
  await p.locator('.avatar-item').first().tap();
  await p.waitForSelector('#avatar-before');
  const page=()=>p.locator('.rack-pages .rp-pager span').textContent();
  await p.tap('#avatar-before');await p.tap('#avatar-before');
  assert.match(await page(),/^2 /);
  await measure('preview',shopping+',#avatar-item-detail button,#avatar-go','.avatar-shopping,#avatar-items,#avatar-item-detail',29);
  await p.tap('#avatar-item-detail>button[aria-haspopup]');
  await p.waitForSelector('#rack-detail[open] #avatar-item-name');
  await p.tap('#rack-detail .sheet-head button');await p.tap('#avatar-preview-cancel');
  // Buy a second-page item, then ensure the rack does not jump back to the start.
  assert.match(await page(),/^2 /);
  const garment=p.locator('.avatar-item').nth(1);
  const sku=await garment.getAttribute('data-avatar-item');
  await garment.tap();
  await p.tap('#avatar-item-action');
  await p.tap('#wear-confirm');
  await p.waitForFunction(id=>runway.value.owned.includes(id),sku);
  assert.match(await page(),/^2 /);
  await p.evaluate(()=>document.querySelector('dialog[open]')?.close());
  await p.tap('#filter-toggle');
  await measure('filters','#rack-filters .sheet-head button,.filter-actions button','#rack-filters',3);
  await p.fill('#avatar-search','no_such_outfit');
  await p.tap('#rack-apply');await p.tap('#avatar-empty-shop');await p.waitForSelector('.avatar-item');
  await p.tap('#lookbook-open');await p.waitForSelector('.album-row');
  await measure('book','#lookbook button','#lookbook,.album-list,.album-body',15);
  await swipe('.album-list');
  await p.waitForSelector('#lookbook .rp-pager span:has-text("2 /")');
  const chosen=await p.locator('.album-row').first().getAttribute('data-set');
  await p.locator('.album-row').first().tap();await p.tap('.album-back');
  assert.equal(await p.locator('.album-row').first().getAttribute('data-set'),chosen);
  await p.tap('.album-close');await p.tap('#lookbook-open');
  assert.equal(await p.locator('.album-row').first().getAttribute('data-set'),chosen);
  await p.locator('.album-tabs:not(.album-designs) button').nth(1).tap();
  await p.locator('.album-row').first().tap();
  await p.tap('.album-box');await p.waitForSelector('#theme-box[open]');
  await p.evaluate(()=>document.querySelector('#theme-box').close());
  await p.tap('.album-apply');await p.waitForSelector('#avatar-item-detail');
  await measure('bundle','#avatar-item-detail button,#avatar-go,.avatar-tabs button,.rack-pages button','.avatar-shopping,#avatar-item-detail',8);
  await p.tap('#avatar-preview-cancel');
  await p.locator('.avatar-tabs').getByText('스튜디오').tap();
  await p.locator('.studio-tools').getByText('외모 · 모델').tap();
  await p.waitForSelector('#fitting-sheet[open] #avatar-faces');
  await p.tap('#fitting-sheet [data-dismiss]');
  // The previous dialog restores focus before its transient history entry
  // has been consumed. Let Back finish before requesting a different URL.
  await p.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
  await go('avatar?daily=1','#dress-code[open]');
  await measure('dress','#dress-code button','#dress-code',4);
  await p.tap('#dress-code .mix-head button');
  await p.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
  await go('hub?tab=history','#hub .record-list .row');
  for(const kind of ['stars','closet','points']){
   await p.tap('#hub nav [href$="='+kind+'"]');
   await p.waitForSelector('#hub .record-list>*');
  }
  for(let i=0;i<7;i++){
   const other=await require('playwright').request.newContext({baseURL:origin,extraHTTPHeaders:{origin}});
   try{
    assert((await other.post('/api/register',{data:{name:'코디회원'+i,password:'fixture-123'}})).ok());
    const {owner,currentStyle,week}=await (await other.get('/api/club')).json();
    assert((await other.post('/api/publish',{data:{owner,style:currentStyle}})).ok());
    assert((await other.post('/api/club',{data:{owner,action:'entry',week}})).ok());
   }finally{await other.dispose();}
  }
  await go('hub?tab=social','.gallery .tile');
  await measure('plaza','#hub nav a,.show-head select,.my-style button,#rp-dock a,#hub .gallery button,#hub .rp-pager button','#hub article',17);
  await p.waitForSelector('.gallery .tile');
  await p.tap('#hub .rp-pager [aria-label="다음 페이지"]');
  await p.waitForSelector('#hub .rp-pager span:has-text("2 / 2")');
  const outfit=p.locator('.gallery .art[role=button]').first();
  await outfit.tap();
  await p.waitForSelector('#hub dialog[open] .full-look canvas');
  assert(await p.locator('#hub dialog .look-details p').innerText());
  await p.tap('.look-nav [aria-label="이전 코디"]');
  await p.waitForSelector('.look-nav b:has-text("4 / 7")');
  await p.tap('.look-nav [aria-label="다음 코디"]');
  await p.waitForSelector('.look-nav b:has-text("5 / 7")');
  if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'enlarged.png')});
  await p.tap('#hub #cancel');
  await p.waitForSelector('#hub dialog',{state:'hidden'});
  assert.equal(await p.locator('.gallery .solid').count(),0);
  assert.equal(await p.locator('#hub .rp-pager span').first().innerText(),'2 / 2');
  await outfit.tap();
  await p.tap('.look-nav button[aria-pressed=false]');
  await p.waitForSelector('.gallery .solid');
  await go('hub?tab=social&view=looks','.gallery .actions');
  await measure('looks','#hub nav a,.show-head select,.my-style button,#rp-dock a,#hub .gallery button,#hub .rp-pager button','#hub article',20);
  await p.waitForSelector('.gallery .actions');
  await p.locator('.gallery .actions button[aria-label$=더보기]').first().tap();
  await p.getByRole('button',{name:'친구 신청'}).tap();
  await p.waitForSelector('#hub dialog',{state:'hidden'});
  await p.selectOption('.show-head select','sent');
  await p.waitForSelector('.gallery .tile:only-child');
  await go('hub?tab=manage','#hub input[type=search]');
  await p.fill('#hub input[type=search]','휴대폰테스트');
  await p.waitForSelector('.record-list details:only-child');
  await p.getByText('운영자 작업 기록',{exact:true}).tap();
  await p.waitForSelector('details[open] .record-list .row');
  assert.deepEqual(errors,[]);
  assert.deepEqual(issues,[]);
  console.log('PASS compact pages, profile sheets, shopping, album, studio, daily style, history and plaza');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
