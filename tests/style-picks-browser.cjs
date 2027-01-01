// Private, throwaway wardrobe. Exercise the real member server and avoid
// bypassing item ownership, price checks or daily reward validation.
const {chromium,webkit}=require('playwright');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29933';
 const real=Date.now,first=Date.parse('2027-02-15T13:00:00+09:00');
 let now=first;
 Date.now=()=>now;
 const server=createApp({path:':memory:',origin,cloud:true,login:{},env:{MEMBER_MODE:'preview',COMMUNITY:'on',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((ok,no)=>server.once('error',no).listen(29933,'127.0.0.1',ok));
  browser=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const p=await browser.newPage({viewport:{width:390,height:680},locale:'ko-KR',timezoneId:'Asia/Seoul',hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(18000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const shot=async label=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'picks-'+label+'.png')})};
  const post=async(route,data)=>{
   const r=await p.request.post(origin+'/api/'+route,{headers:{origin},data});
   assert(r.ok(),route+' '+r.status());return r.json();
  };
  const member=async()=>(await (await p.request.get(origin+'/api/profile')).json()).member;
  const act=async(action,...args)=>{
   const {owner,rev}=await member();
   const result=await post('wallet',{owner,rev,action,args});
   assert(result.ok,action+' '+result.reason);
  };
  await post('register',{name:'pickTest',password:randomUUID()});
  await act('skipFirstLook');
  // Check in on day eight before the original seven-day session expires.
  for(let i=0;i<8;i++){now=first+i*86400000-(i===7?3600000:0);await act('claimVisit');}
  await act('saveLook',1,'산책',{});
  for(const key of ['shoes-red','bottom-lilac','top-mint']){now+=1000;await act('purchaseAvatar',key);}
  const before=await member();
  assert(before.acquired['top-mint']>before.acquired['shoes-red']);
  await p.addInitScript(fake=>{const t=Date.now,d=fake-t();Date.now=()=>t()+d;},now);
  await p.goto(origin+'/?lang=ko#avatar');
  const tap=selector=>p.locator(selector).first().tap();
  const layout=async(root,name)=>{
   await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
   await shot(name);
   const bad=await p.locator(root).evaluate(dialog=>{
    const issues=[];
    if(dialog.scrollWidth>dialog.clientWidth+1||dialog.scrollHeight>dialog.clientHeight+1)issues.push(['scroll',dialog.scrollWidth,dialog.clientWidth,dialog.scrollHeight,dialog.clientHeight]);
    for(const el of dialog.querySelectorAll('button,a')){
     const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
     if(r.width<43.9||r.height<43.9||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
       el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1||
       !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push([el.innerText,r.toJSON()]);
    }
    return issues;
   });
   assert.deepEqual(bad,[],name);
  };
  await p.waitForSelector('#avatar-stage canvas');
  await tap('#filter-toggle');
  await p.selectOption('#avatar-sort','recent');await shot('recent');await tap('#rack-apply');
  const firstCard=p.locator('.avatar-item').first();
  assert.equal(await firstCard.getAttribute('data-avatar-item'),'top-mint');
  await tap('#filter-toggle');await p.selectOption('#avatar-sort','unused');await tap('#rack-apply');
  assert.equal(await p.locator('.avatar-item').count(),1);
  await tap('.avatar-item:enabled');await shot('mirror');
  await tap('#rack-style-picks');
  await p.waitForSelector('.picks-art canvas');
  await p.waitForSelector('.picks-mini canvas');
  assert.equal(await p.locator('.picks-info strong').innerText(),'민트 후디');
  assert.equal(await p.locator('.picks-choice').count(),2);
  for(const width of [390,320,360,667]){
   await p.setViewportSize({width,height:width===667?315:width===390?680:width===320?568:640});
   await layout('#style-picks','style'+width);
  }
  await tap('.picks-choice:nth-child(2)');await tap('.picks-compare');
  assert(await p.isDisabled('.picks-save'));
  await tap('.picks-compare');await tap('.picks-save');
  await p.waitForSelector('[data-save-look]');
  await tap('#fitting-sheet [data-dismiss]');
  assert.deepEqual((await member()).value,before.value);
  await p.setViewportSize({width:320,height:568});
  await p.goto(origin+'/?lang=ko&step=daily#avatar?daily=1');
  await tap('.day-pair[data-color="1"]');await tap('#claim-stamp');
  await p.waitForSelector('.day-style-picks:enabled');
  const stamped=(await member()).value;
  assert.equal(stamped.earned,before.value.earned+10);
  assert.deepEqual(stamped.equipped,before.value.equipped);
  await layout('#dress-code','daily');
  await tap('.day-style-picks');
  await p.waitForSelector('.picks-art canvas');
  await layout('#style-picks','palette');
  await tap('.picks-preview');await p.waitForSelector('#avatar-preview-cancel');
  assert.deepEqual((await member()).value,stamped);
  await tap('#avatar-preview-cancel');
  await p.goto(origin+'/?lang=en#avatar?daily=1');
  await p.waitForSelector('#dress-code[open] .day-style-picks');
  await p.waitForSelector('#dress-code .mix-model canvas');
  await layout('#dress-code','done');
  await p.setViewportSize({width:568,height:320});
  await layout('#dress-code','done-wide');
  await p.setViewportSize({width:320,height:568});
  await tap('.day-style-picks');await p.waitForSelector('.picks-art canvas');
  await layout('#style-picks','english');
  assert.doesNotMatch(await p.innerText('#style-picks'),/[가-힣]/);
  await p.evaluate(()=>history.back());
  await p.waitForSelector('#style-picks',{state:'hidden'});
  await p.waitForSelector('#dress-code[open]');
  await tap('.day-style-picks');await tap('.picks-dye:enabled');
  await p.waitForSelector('#mix-room[open] .mix-model canvas');
  assert.equal(await p.innerText('#mix-room .mix-primary'),'This look');
  await tap('#mix-room .mix-head button');
  await tap('#avatar-preview-cancel');
  assert.deepEqual((await member()).value,stamped);
  assert.deepEqual(errors,[]);
  console.log('PASS owned styles, filter order, saved look handoff and daily stamp preservation');
 }finally{await browser?.close();server.close();Date.now=real}
})().catch(e=>{console.error(e);process.exitCode=1});
