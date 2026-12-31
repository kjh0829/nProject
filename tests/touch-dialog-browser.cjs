// Test the member shell in isolation. VisualViewport here models the space left by the keyboard.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin='http://127.0.0.1:29531';

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const server=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>server.once('error',no).listen(29531,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:393,height:648},locale:'ko-KR',reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  const size=(width,height)=>p.setViewportSize({width,height});
  const settle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const box=sel=>p.locator(sel).boundingBox();
  const focus=sel=>p.waitForFunction(s=>document.activeElement===document.querySelector(s),sel);
  await p.goto(origin+'/?lang=ko');
  await p.tap('#open-register');
  await p.fill('#user','모바일팝업');
  await p.fill('#pass','preview-testing-156');
  await p.tap('[value=register]');await p.tap('#join-accept');
  await p.waitForSelector('#first-skip');
  await p.tap('#first-skip');
  await p.waitForFunction(()=>window.runway?.summary?.level>0);
  for(const view of ['home','play']){
   const trigger=view==='home'?'#rp-dock [href="#play"]':'#play [data-art=quest]';
   await p.tap('#rp-dock a[href="#'+view+'"]');
   const route=p.url();
   for(const close of ['button','back']){
    if(view==='home')await p.evaluate(()=>location.hash='home?quests=1'); // Old bookmarks
    else await p.tap(trigger);
    await p.waitForSelector('#quest-dialog[open] a[data-quest]');
    const r=await box('#quest-dialog button');
    assert(r.y>280&&r.height>=48&&r.width>=48);
    const [first,next]=await p.locator('#quest-dialog a').evaluateAll(links=>links.map(a=>a.getBoundingClientRect().toJSON()));
    assert(first.height>=54&&next.top-first.bottom>=8);
    if(close==='back')await p.goBack();else await p.tap('#quest-dialog button');
    await p.waitForURL(route);
    await focus(trigger);
    assert.equal(p.url(),route);
   }
  }

  await p.tap('#rp-gift');
  await p.tap('.reward-grid [href$="view=week"]');
  const hourly='.mission-rows [href="#play?quests=1"]';
  await p.waitForSelector(hourly);
  const week=p.url();
  for(const close of ['button','back']){
   await p.tap(hourly);
   await p.waitForSelector('#quest-dialog[open]');
   if(close==='button')await p.tap('#quest-dialog button');
   else await p.goBack();
   await focus(hourly);
   await p.waitForFunction(()=>!history.state?.runwayDialog);
   assert.equal(p.url(),week);
  }
  await size(390,844);
  await p.tap('#rp-dock [data-art=me]');
  await p.waitForSelector('#pass-name');
  await p.tap('#pass-name');
  assert((await box('#pass-input')).height>=46);
  const submit=await box('#pass-edit [type=submit]'),cancel=await box('#pass-edit [type=button]');
  assert(cancel.width>=54&&cancel.x-submit.x-submit.width>=8);
  await p.fill('#pass-input','   ');
  await p.tap('#pass-edit [type=submit]');
  await focus('#pass-input');
  assert.equal(await p.inputValue('#pass-input'),'   ');
  await p.fill('#pass-input','별빛런웨이의주인공다람쥐');
  await p.tap('#pass-edit [type=submit]');
  await p.waitForSelector('#pass-edit',{state:'hidden'});
  await settle();
  const name=await box('#pass-name'),title=await box('#pass-title');
  assert(title.y-name.y-name.height>=8);
  await p.touchscreen.tap(title.x+title.width/2,title.y+3);
  await p.waitForSelector('dialog[open] .pass-tabs button:nth-child(2)[aria-pressed=true]');
  await p.goBack();await focus('#pass-title');
  assert.equal(new URL(p.url()).hash,'#read?profile=1');
  await size(393,648);
  await p.tap('#rp-profile [data-panel="0"]');
  await p.tap('.pass-tabs button:nth-child(3)');
  await p.waitForSelector('dialog[open] .stats-more');
  await p.tap('.profile-head > button');
  await focus('#rp-profile [data-panel="0"]');
  await size(375,667);
  await p.tap('#rp-profile [data-panel="0"]');
  await p.waitForSelector('.profile-sheet[open] .pass-goal');
  const reachable=sel=>p.locator(sel).evaluate(target=>{
   const r=target.getBoundingClientRect();
   return target.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  });
  assert(await reachable('.profile-sheet .pass-rules summary'));
  await p.goBack();await focus('#rp-profile [data-panel="0"]');
  await size(393,648);
  await p.tap('#rp-profile [data-backup]');
  await p.waitForSelector('#backup-dialog[open]');
  assert((await box('#move-guide summary')).height>=48);
  const save=await box('#backup-export'),load=await box('#backup-import');
  assert(load.x-save.x-save.width>=12);
  await size(667,315);await settle();
  for(const sel of ['#move-guide summary','#backup-export','#backup-import'])assert(await reachable(sel),sel);
  await p.tap('#move-guide summary');
  assert(await reachable('#move-guide summary'));
  await p.tap('#move-guide summary');
  await size(393,648);await settle();
  await p.goBack();await focus('#rp-profile [data-backup]');

  await p.tap('#rp-profile [href="#hub?tab=account"]');
  const trigger='#hub .account-grid button:nth-child(2)';
  await p.tap(trigger);
  await p.waitForSelector('#hub dialog[open] input');
  for(const [width,height,top] of [[393,648,0],[360,640,60],[320,568,0],[390,844,0]]){
   await size(width,height);
   await p.evaluate(({height,top})=>{
    Object.defineProperties(visualViewport,{height:{configurable:true,value:height-300},offsetTop:{configurable:true,value:top}});
    visualViewport.dispatchEvent(new Event('resize'));
   },{height,top});
   await settle();
   const end=height-300+top;
   for(const q of ['#cancel','#hub dialog footer .solid']){
    const rect=await box(q);
    assert(rect.height>=48&&rect.y>=top&&rect.y+rect.height<=end,JSON.stringify({q,rect,end}));
   }
   for(const field of await p.locator('#hub dialog input').all()){
    await field.focus();await settle();
    const r=await field.boundingBox();
    assert(r.height>=44&&r.y>=top&&r.y+r.height<=end);
    assert(parseFloat(await field.evaluate(e=>getComputedStyle(e).fontSize))>=16);
   }
  }
  await p.evaluate(()=>{
   delete visualViewport.height;delete visualViewport.offsetTop;
   visualViewport.dispatchEvent(new Event('resize'));
  });
  await p.goBack();await focus(trigger);
  assert.equal(new URL(p.url()).hash,'#hub?tab=account');
  await p.tap(trigger);
  await p.tap('#cancel');
  await focus(trigger);
  await p.waitForFunction(()=>!history.state?.runwayDialog);
  await p.goBack();
  await p.waitForURL('**#read?profile=1');
  await p.waitForSelector('#pass-title');
  await settle();
  // A child confirmation can return to the parent or close both in one action.
  const profile=p.url();
  for(const dismiss of ['back','rapid-back','both','parent-first']){
   // Model a real opener. The restored profile URL can precede its focus.
   await p.locator('#pass-title').focus();
   await p.evaluate(async()=>{
    const {guardDialog}=await import('./dialog-back.mjs');
    const open=(id,trigger)=>{
     const d=document.createElement('dialog');
     d.id=id;d.append(document.createElement('button'));
     document.body.append(d);d.showModal();guardDialog(d,trigger);
    };
    open('dialog-test',document.getElementById('pass-title'));
    open('child-test',document.querySelector('#dialog-test button'));
   });
   if(dismiss==='rapid-back'){
    // Deliver the child's queued close after both history traversals.
    await p.evaluate(()=>document.querySelector('#child-test').addEventListener('close',
     e=>e.stopImmediatePropagation(),{capture:true,once:true}));
    await p.goBack();
    await p.goBack();
    await p.evaluate(()=>document.querySelector('#child-test').dispatchEvent(new Event('close')));
    assert.equal(await p.locator('#child-test[open],#dialog-test[open]').count(),0);
   }else if(dismiss==='back'){
    await p.goBack();
    await focus('#dialog-test button');
    await p.goBack();
   }else{
    await p.evaluate(parentFirst=>{
     const dialogs=['child-test','dialog-test'].map(id=>document.getElementById(id));
     for(const d of parentFirst?dialogs.reverse():dialogs)d.close();
    },dismiss==='parent-first');
   }
   await p.waitForFunction(()=>!history.state?.runwayDialog);
   await focus('#pass-title');
   assert.equal(p.url(),profile);
   await p.evaluate(()=>document.querySelectorAll('#child-test,#dialog-test').forEach(d=>d.remove()));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS quest origin, profile controls, backup, visual viewport and modal Back');
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
