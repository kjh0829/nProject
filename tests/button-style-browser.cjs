// The first-look acknowledgement used to obscure both Home actions on phones.
// Use real account saves, with a different in-memory account for each layout.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
const {chromium,webkit}=require('playwright');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:27530';
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{COMMUNITY:'on',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(27530,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  for(const [width,height,lang] of [[320,568,'ko'],[360,640,'ko'],[393,680,'ko'],[390,844,'en'],[667,315,'ko']]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:lang,timezoneId:'Asia/Seoul'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(12000);
   const shot=async n=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'keys-'+n+width+'.png')});};
   const signup=await p.request.post(origin+'/api/register',{headers:{origin,connection:'close'},data:{name:'Fitting'+width,password:randomUUID()}});
   assert(signup.ok());
   // A suggestion registered by another account in this tab must not leak.
   await p.addInitScript(()=>sessionStorage.setItem('rp-trial-look-v1',JSON.stringify({name:'someoneelse',body:'male',set:'dusk'})));
   await p.goto(origin+'/?lang='+lang+'#home');
   await p.waitForSelector('#first-open:enabled');
   await p.tap('#first-open');await p.waitForSelector('#first-save:enabled');
   assert.equal(await p.locator('#first-sets [aria-pressed=true]').getAttribute('value'),'berry');
   await p.tap('#first-sets [value=lagoon]');await p.waitForSelector('#first-save:enabled');
   assert.equal(await p.locator('#first-dialog [data-choice][aria-pressed=true]').count(),5);
   await shot('look');
   const issues=await p.locator('#first-dialog').evaluate(d=>{
    const bad=[];
    for(const b of d.querySelectorAll('button')){
     const r=b.getBoundingClientRect();
     if(!r.width||!r.height)continue;
     if(r.width<43.9||r.height<43.9||b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)
      bad.push([b.id||b.value||b.innerText,r.width,r.height,b.scrollWidth,b.scrollHeight]);
    }
    return bad;
   });
   assert.deepEqual(issues,[],width+' '+JSON.stringify(issues));
   await p.tap('#first-save');
   await p.waitForSelector('#rp-notice:not([hidden])');
   const layout=await p.evaluate(()=>{
    const toast=document.querySelector('#rp-notice').getBoundingClientRect();
    const overlap=b=>Math.max(0,Math.min(b.right,toast.right)-Math.max(b.left,toast.left))*
      Math.max(0,Math.min(b.bottom,toast.bottom)-Math.max(b.top,toast.top));
    const buttons=[...document.querySelectorAll('#home .play-mode-card')];
    for(const el of document.querySelectorAll('#home .home-outfit-link,#home #home-box:not([hidden])'))
     if(overlap(el.getBoundingClientRect()))throw Error('notice covers '+el.textContent);
    return {
     visible:toast.height>0&&toast.top>=0&&toast.bottom<=innerHeight&&toast.left>=0&&toast.right<=innerWidth,
     fit:buttons.every(el=>{
      const b=el.getBoundingClientRect();
      return !overlap(b)&&b.height>=44&&b.width>=44&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
     }),
     motion:getComputedStyle(buttons[0]).transitionDuration,
     shadow:getComputedStyle(buttons[0]).boxShadow!=='none',
     received:window.runway.value.debut.set
    };
   });
   assert.equal(await p.textContent('#rp-notice'),lang==='ko'?'라군 받음':'Lagoon saved');
   await shot('toast');
   assert.deepEqual(layout,{visible:true,fit:true,motion:'0s',shadow:true,received:'lagoon'});
   if(width===320){
    await p.waitForFunction(()=>!history.state?.runwayDialog);
    await p.tap('#rp-dock [href="#play"]');await p.waitForSelector('#play-continue');
    await shot('play');
    await p.tap('#rp-dock [href="#avatar"]');await p.tap('#rack-studio-open');
    await p.waitForSelector('#rack-studio[open] .studio-tools svg');
    await shot('studio');
    await p.tap('#rack-studio .sheet-head button');
   }
   assert.deepEqual(errors,[]);await p.close();
   console.log('PASS',width,height,lang,'first look, no cross-account preference, notice and Home buttons');
  }
  const p=await browser.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true,locale:'ko-KR'});
  await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'KeepLook',password:randomUUID()}});
  await p.goto(origin+'/?lang=ko#home');await p.tap('#first-skip:enabled');await p.waitForSelector('#deferred-look');
  const prior=await p.evaluate(async()=>{
   const {claimAvatarGame}=await import('/avatar-store.mjs');
   const {bestHint,applyMove,createCampaignPuzzle}=await import('/puzzle-core.mjs');
   let state=createCampaignPuzzle(1);
   while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
   if(!(await claimAvatarGame({kind:'journey',state})).ok)throw Error('stage 1 receipt');
   return runway.value.equipped;
  });
  await p.reload();await p.tap('#deferred-look');await p.tap('#first-model [value=male]');
  await p.tap('#first-sets [value=dusk]');await p.waitForSelector('#first-play:enabled');
  assert.match(await p.innerText('#first-play'),/옷장에만/);
  assert.match(await p.innerText('#first-save'),/받고 입기/);
  await p.tap('#first-play');await p.waitForSelector('#rp-notice:not([hidden])');
  await p.reload();await p.waitForSelector('#rp-gift');
  assert.deepEqual(await p.evaluate(()=>runway.value.equipped),prior);
  assert.equal(await p.evaluate(()=>runway.value.debut.set),'dusk');
  assert.equal(await p.evaluate(()=>runway.value.debut.body),'male');
  console.log('PASS deferred gift from Home keeps equipped pieces after stage 1 and reload');
 }finally{await browser?.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
