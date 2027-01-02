// Run the real member mirror with no retained accounts, network or purchased gear.
const {chromium,webkit}=require('playwright');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29802';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{MEMBER_MODE:'fixture',ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29802,'127.0.0.1',ok));
  browser=process.env.BROWSER==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:680},locale:'ko-KR',reducedMotion:'no-preference'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(25000);
  const account=await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'거울테스트',password:randomUUID()}});
  assert.ok(account.ok());
  const wallet=async()=>(await (await p.request.get(origin+'/api/profile')).json()).member.value;
  const tap=q=>p.locator(q).first().tap();
  const shot=async tag=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'mirror-'+tag+'.png')})};
  const ready=(pose='idle')=>p.waitForSelector('#avatar-zoom-stage canvas[data-avatar-render-state=ready][data-pose='+pose+']');
  await p.goto(origin+'/?lang=ko#avatar');
  await p.waitForSelector('#avatar-stage canvas[data-avatar-render-state=ready]');
  if(await p.isVisible('#first-skip'))await tap('#first-skip');
  await p.waitForFunction(()=>!document.querySelector('dialog[open]')&&window.runway?.value.routine);
  const before=await wallet();
  await p.evaluate(()=>{
   const stage=document.getElementById('avatar-zoom-stage');
   window.takes=[];window.gaps=[];window.seenFrames=0;
   new MutationObserver(changes=>{
    for(const {target} of changes){
     if(target.dataset.gesture)window.takes.push(target.dataset.gesture);
    }
   }).observe(stage,{subtree:true,attributes:true,attributeFilter:['data-gesture']});
   new MutationObserver(()=>{
    const art=stage.querySelector('canvas');
    if(art?.width)window.seenFrames++;
    if(stage.closest('dialog').open&&window.seenFrames&&!art?.width)window.gaps.push(stage.textContent);
   }).observe(stage,{subtree:true,childList:true});
  });
  await tap('#avatar-zoom');await tap('#zoom-full');await ready();
  for(const [width,height] of [[320,568],[360,640],[430,800],[667,315],[390,680]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(170);
   await shot(width);
   const checks=await p.evaluate(()=>{
    const q=document.querySelector('#avatar-zoom-dialog'),stage=document.querySelector('#avatar-zoom-stage');
    const buttons=[...q.querySelectorAll('button')].filter(b=>b.offsetWidth);
    const issues=buttons.filter(b=>{
     const {x,y,width:w,height:h}=b.getBoundingClientRect();
     return w<43.9||h<43.9||x<-.5||x+w>innerWidth+.5||y<-.5||y+h>innerHeight+.5||
      !b.contains(document.elementFromPoint(x+w/2,y+h/2));
    }).map(b=>[b.textContent,b.offsetWidth,b.offsetHeight]);
    return [buttons.length,issues,q.scrollHeight-q.clientHeight,q.scrollWidth-q.clientWidth,stage.offsetHeight];
   });
   assert(checks[0]>=8&&!checks[1].length&&checks[2]<=1&&checks[3]<=1&&checks[4]>(width>height?height*.75:height*.42),width+' '+JSON.stringify(checks));
  }
  const button=id=>'#mirror-poses [data-mirror-pose='+id+']';
  for(const [i,pose] of ['runway','runway','wave','victory'].entries()){
   await tap(button(pose));
   await p.waitForFunction(([n,kind])=>takes[n]===kind,[i,pose]);
   await ready(pose);
   if(i!==2){
    await p.waitForFunction(()=>!document.querySelector('#avatar-zoom-stage [data-gesture]'));
    await shot(pose);
   }
  }
  await p.evaluate(()=>{
   for(const id of ['wave','runway','idle','victory','idle']){
    document.querySelector('[data-mirror-pose='+id+']').click();
   }
  });
  await ready();assert.deepEqual(await p.evaluate(()=>gaps),[]);
  await tap('#zoom-hair');await p.waitForSelector('#mirror-poses',{state:'hidden'});
  await tap('#zoom-full');await ready();
  await tap(button('runway'));await p.waitForSelector('#avatar-zoom-stage [data-gesture]');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForSelector('[data-gesture]',{state:'detached'});
  const n=await p.evaluate(()=>takes.length);
  await tap(button('wave'));await ready('wave');
  assert.equal(await p.evaluate(()=>takes.length),n);
  await tap('#avatar-zoom-close');
  await p.waitForFunction(()=>!document.querySelector('#avatar-zoom-stage canvas')&&!history.state?.runwayDialog);
  await tap('#avatar-zoom');await ready();
  assert.equal(await p.getAttribute(button('idle'),'aria-pressed'),'true');
  assert.equal(await p.evaluate(async()=>(await import('./avatar-runtime.mjs?canvas=studio-wrap-v20')).avatarPreviewStats().motionPixels),0);
  assert.deepEqual(await wallet(),before);assert.deepEqual(errors,[]);
  console.log('PASS full mirror, five phone sizes, replay, successive poses, no blank frames, reduced motion and unchanged wallet');
 }finally{await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
