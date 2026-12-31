// Use a real member session against an in-memory cloud server. In particular,
// the bare-head camera must never become a change to the checkout draft.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const port=Number(process.env.STYLE_PORT||29602),origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  p.setDefaultTimeout(10000);
  p.on('dialog',d=>d.accept());
  const tap=s=>p.locator(s).first().tap();
  const wait=ms=>p.waitForTimeout(ms);
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,name+'.png')})};
  const state=()=>p.evaluate(()=>({equipped:runway.value.equipped,partner:runway.value.partner,dyes:runway.value.dyes,
    spent:runway.value.spent,owned:runway.value.owned,looks:runway.value.collection?.looks}));
  const act=(action,...args)=>p.evaluate(async ([action,args])=>{
    const api=await import('/avatar-store.mjs');
    const result=await api[action](...args);
    if(!result.ok)throw Error(action+' '+result.reason);
  },[action,args]);
  const open=async id=>{
   await p.goto(origin+'/#avatar?item='+id);
   await p.locator('#avatar-stage [data-item="'+id+'"]').waitFor({state:'attached'});
   await p.locator('#rp-notice').waitFor({state:'hidden'});
  };
  const ready=async hat=>{
   await p.waitForFunction(hasHat=>{
    const head=document.querySelector('#avatar-zoom-stage canvas');
    return head&&!!head.querySelector('[data-layer=hat]')===hasHat;
   },hat);
  };
  const check=async selector=>{
   const issues=await p.evaluate(q=>{
    const bad=[];
    const box=document.querySelector(q);
    if(box.scrollWidth>box.clientWidth+1||box.scrollHeight>box.clientHeight+1)bad.push(['scroll',q,box.scrollWidth-box.clientWidth,box.scrollHeight-box.clientHeight]);
    const controls=q==='dialog[open]#avatar-zoom-dialog'?'.zoom-modes button,#avatar-zoom-close':'#avatar-items .avatar-item,#rack-color,#avatar-zoom';
    for(const el of box.querySelectorAll(controls)){
     const {width:w,height:h,x,y}=el.getBoundingClientRect();
     if(!w||!h)continue;
     if(w<43.9||h<43.9||x<-.5||y<-.5||x+w>innerWidth+.5||y+h>innerHeight+.5||!el.contains(document.elementFromPoint(x+w/2,y+h/2)))
      bad.push([el.id||el.innerText,w,h,x,y]);
    }
    return bad;
   },selector);
   assert.deepEqual(issues,[],selector);
  };
  await p.goto(origin);
  await p.tap('#open-register');
  await p.fill('#user','stylist94');await p.fill('#pass','test-style-102');await tap('[value=register]');await tap('#join-accept');
  await p.waitForSelector('#rp-gift');await p.waitForFunction(()=>window.runway?.value.routine);
  if(await p.locator('#first-skip').isVisible())await tap('#first-skip');
  await act('purchaseAvatar','hat-blossom');
  await act('equipAvatar','hat','hat-blossom');
  const dyes={hair:9,tips:5,fade:1};
  await act('setDyes',dyes);
  await act('saveLook',2,'모자와 투톤',{});
  const before=await state();
  assert.deepEqual(before.looks[2].dyes,dyes);
  await open('hair-princess');
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[667,315]]){
   await p.setViewportSize({width,height});await wait(230);
   const item='[data-avatar-item="hair-princess"]';
   await p.waitForSelector(item+':not(:disabled)');await tap(item);
   await p.waitForSelector('#avatar-stage canvas');
   await p.waitForSelector('#rack-color');
   await check('.avatar-layout');
   assert.equal(await p.locator('#avatar-items canvas [data-layer=hat]').count(),0);
   const image=()=>p.locator(item+' canvas').evaluate(c=>c.toDataURL());
   const dyed=await image();
   await tap('#rack-color');await p.waitForSelector(item+':not(:disabled)');
   assert.notEqual(await image(),dyed);
   await tap('#rack-color');await p.waitForSelector(item+':not(:disabled)');
   assert.equal(await image(),dyed);
   if(width===390)await shot('style-hair');
   await tap('#avatar-zoom');await ready(true);await check('dialog[open]#avatar-zoom-dialog');
   await tap('#zoom-hat-toggle');await ready(false);
   assert.equal(await p.locator('#avatar-stage [data-item=hat-blossom]').count(),1);
   await tap('#zoom-hair');await ready(false);await check('dialog[open]#avatar-zoom-dialog');
   if(width===360)await shot('style-bare');
   await tap('#avatar-zoom-close');
   await tap('#avatar-zoom');await ready(true);
   await tap('#zoom-hair');await ready(true);
   if(width===390)await shot('style-hat');
   await tap('#avatar-zoom-close');
   assert.deepEqual(await state(),before);
  }
  await p.setViewportSize({width:390,height:844});
  await open('acc-coast');await tap('[data-avatar-item=acc-coast]');
  await p.waitForSelector('#avatar-stage canvas');await check('.avatar-layout');await shot('style-bag');
  await p.reload();await p.waitForSelector('#avatar-stage canvas');
  assert.deepEqual(await state(),before);
  await act('switchModel','male');await act('setDyes',{hair:3,tips:11,fade:2});
  // First use of the second model grants its four starter items once.
  const both=await state();
  const {maleStarter}=await import('../docs/avatar-data.mjs');
  assert.deepEqual(both.owned,[...before.owned,...Object.values(maleStarter).filter(Boolean)]);
  assert.equal(both.spent,before.spent);
  await act('saveLook',3,'남성 투톤',{});
  const saved=await state();
  assert.deepEqual(saved.looks[3].dyes,both.dyes);
  await open('hair-comma');await wait(300);await shot('style-men');
  await open('hat-starlit');await tap('[data-avatar-item=hat-starlit]');
  await tap('#avatar-zoom');await ready(true);await shot('style-men-hat');
  await tap('#zoom-hat-toggle');await ready(false);
  await tap('#avatar-zoom-close');
  // Let the sheet's same-document Back finish before requesting a reload.
  await p.waitForFunction(()=>!history.state?.runwayDialog);
  await p.reload();await p.waitForSelector('#avatar-stage canvas');
  assert.deepEqual(await state(),saved);
  await act('setDyes',{hair:1});
  await act('loadLook',3);
  assert.deepEqual(await state(),saved);
  await act('switchModel','female');await act('setDyes',{hair:6});
  await act('loadLook',2);
  const after=await state();
  for(const key of ['owned','spent'])assert.deepEqual(after[key],saved[key]);
  for(const key of ['equipped','looks','dyes'])assert.deepEqual(after[key],before[key]);
  assert.deepEqual(after.partner.looks,saved.looks);
  assert.deepEqual(after.partner.dyes,saved.dyes);
  assert.deepEqual(errors,[]);
  console.log('PASS mobile headwear, bare preview, original colors, 5 viewports, both models, saved look, dyes and ownership');
 }catch(err){if(browser&&process.env.RUNWAY_SHOTS)await browser.contexts()[0]?.pages()[0]?.screenshot({path:join(process.env.RUNWAY_SHOTS,'error.png')});throw err}
 finally{await browser?.close();app.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
