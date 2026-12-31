// Member-only recovery. Drop the *response* after a committed purchase, then
// restore an older file containing a different wallet. All accounts are disposable.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const port=29641,origin='http://127.0.0.1:'+port;
 const server=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>server.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const p=await browser.newPage({isMobile:true,hasTouch:true,locale:'ko-KR',reducedMotion:'reduce',viewport:{width:393,height:648}});
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,name+'.png')});};
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  p.setDefaultTimeout(12000);
  await p.goto(origin+'/?lang=ko');
  await p.tap('#open-register');
  await p.fill('#user','기기복원테스트');await p.fill('#pass','member-test-165');
  await p.tap('[value=register]');await p.tap('#join-accept');await p.tap('#first-skip');
  await p.waitForFunction(()=>window.runway?.summary?.level>0&&!runway.value.welcomeLook);
  const session=await p.context().newCDPSession(p);
  const resize=async(width,height,left=0,bottom=0)=>{
   await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left,right:left,top:0,bottom,leftMax:left,rightMax:left,topMax:0,bottomMax:bottom}});
   await p.setViewportSize({width,height});
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  };
  for(const [w,h,edge] of [[844,390],[849,393],[850,393],[852,393],[932,430],[956,440],[852,330,59],[852,393,59]]){
   await resize(w,h,edge,edge?21:0);
   const measurements=await p.evaluate(()=>{
    const box=document.querySelector('#home .avatar-entry').getBoundingClientRect();
    const item=document.querySelector('#home-prize'),r=item.getBoundingClientRect();
    return [box.height,item.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),document.documentElement.scrollWidth-innerWidth];
   });
   assert(measurements[0]>=120&&measurements[1]&&measurements[2]<=0,JSON.stringify({w,h,measurements}));
  }
  await shot('home852');
  const box=await p.locator('#home-prize').boundingBox();
  await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  await p.waitForURL(url=>url.hash.startsWith('#avatar?item='));
  await resize(393,648);
  const file=await p.evaluate(async()=>{
   const {pack}=await import('./backup-core.mjs');
   const {readSlots}=await import('./backup-guard.mjs');
   const slots=readSlots(localStorage);
   slots['teum-profile-v1']=JSON.stringify({version:1,nickname:'예전이름',title:null,chain:4,turnBest:750});
   return pack(slots);
  });
  const profile=async()=>{const r=await p.request.get(origin+'/api/profile');assert(r.ok());return (await r.json()).member;};
  const start=await profile();
  assert(!start.value.owned.includes('top-mint'));
  await p.goto(origin+'/?lang=ko#avatar?item=top-mint');
  await p.tap('#avatar-item-action[data-action=buy]:enabled');
  await p.waitForSelector('#wear-confirm:enabled');
  let payments=0,down=true;
  await p.route('**/api/profile',route=>down?route.abort('internetdisconnected'):route.continue());
  await p.route('**/api/wallet',async route=>{
   const order=route.request().postDataJSON();
   if(order.action!=='purchaseAndWearAvatar')return route.continue();
   payments++;
   const response=await route.fetch();
   assert((await response.json()).ok);
   await route.abort('internetdisconnected');
  });
  await p.tap('#wear-confirm');
  await p.waitForSelector('[data-action=check]:enabled');
  const paid=await profile();
  assert.equal(paid.value.spent-start.value.spent,60);
  assert.equal(paid.value.equipped.top,'top-mint');
  await shot('check-payment');
  await p.tap('[data-action=check]');
  await p.waitForSelector('[data-action=check]:enabled');
  assert.equal(payments,1);
  down=false;
  await p.evaluate(()=>window.dispatchEvent(new Event('online')));
  await p.waitForFunction(()=>!runway.purchasePending()&&runway.value.equipped.top==='top-mint'&&
   document.querySelector('.player-coins b').innerText.includes('50'));
  await p.waitForSelector('#avatar-status.purchase-saved');
  assert.equal(await p.locator('#star-banner:visible').count(),0);
  for(const [w,h] of [[393,648],[852,393],[393,648]]){
   await resize(w,h);
   const toast=await p.locator('#avatar-status').boundingBox(),coins=await p.locator('.player-coins b').boundingBox();
   assert(toast&&toast.y>=0&&toast.y+toast.height<=h&&(!coins||toast.y>=coins.y+coins.height));
   await shot(w===393?'paid':'paid-landscape');
  }
  assert.equal(payments,1);
  assert.equal((await profile()).value.spent,paid.value.spent);
  await p.unroute('**/api/wallet');await p.unroute('**/api/profile');
  // Give the new look an actual dye and a saved slot before restoring old files.
  await p.evaluate(async()=>{
   const {setDyes,saveLook}=await import('./avatar-store.mjs');
   if(!(await setDyes({top:5})).ok||!(await saveLook(2,'체리 후디',{})).ok)throw Error('look not saved');
  });
  const saved=await profile();
  assert.equal(saved.value.dyes.top,5);
  const checkAccount=async()=>{
   const serverMember=await profile();
   const local=await p.evaluate(()=>[runway.value,JSON.parse(localStorage.getItem('teum-avatar-v1'))]);
   for(const v of [serverMember.value,...local]){
    for(const k of ['equipped','owned','dyes','collection','spent','earned'])assert.deepEqual(v[k],saved.value[k],k);
   }
  };
  await p.goto(origin+'/?lang=ko#read?profile=1');
  await p.tap('#rp-profile [data-backup]');
  await p.waitForSelector('#backup-main');
  await p.setInputFiles('#backup-file',{name:'older.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))});
  await p.waitForSelector('#backup-review:not([hidden])');
  const info=await p.innerText('#backup-review');
  assert.match(info,/계정에 유지 · 50 P · 의상 5벌/);
  assert.doesNotMatch(info,/110 P|모두 교체|예전이름/);
  await shot('member-restore');
  await p.tap('#backup-confirm:enabled');
  await p.waitForSelector('#backup-main:not([hidden])');
  assert.match(await p.innerText('.backup-status'),/50 P · 의상 5벌/);
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('teum-profile-v1')).chain),4);
  await checkAccount();await shot('member-restored');
  await p.tap('#backup-history [data-copy=undo]');
  await p.tap('#backup-confirm:enabled');
  await p.waitForSelector('#backup-main:not([hidden])');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('teum-profile-v1'))?.chain||0),0);
  await checkAccount();
  await p.reload();await p.waitForSelector('#pass-name');await checkAccount();
  assert.deepEqual(errors,[]);
  console.log('PASS landscape 849/850, safe area touch, lost purchase response, single charge, transfer and undo with dyes and saved look');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
