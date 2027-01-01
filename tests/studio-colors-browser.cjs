// Separate fixture, including one owned cut and one unlocked seasonal fabric.
const assert=require('node:assert/strict');
const {mkdtempDisposableSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {randomUUID}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const {chromium,webkit}=require('playwright');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const {buyAvatarItem,emptyAvatar,validAvatar}=await import('../docs/avatar-core.mjs');
 const {emptyFair}=await import('../docs/fair-core.mjs');
 const temp=mkdtempDisposableSync(join(tmpdir(),'rp-colors-'));
 const path=join(temp.path,'fixture.sqlite'),port=29932,origin='http://127.0.0.1:'+port;
 const app=createApp({path,origin,login:{},cloud:true,env:{MEMBER_MODE:'fixture',COMMUNITY:'on',ANALYTICS:'off'}});
 const db=new DatabaseSync(path);
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(port,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  p.setDefaultTimeout(18000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const tap=sel=>p.locator(sel).first().tap();
  const wait=sel=>p.waitForSelector(sel);
  const shot=async file=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'color-'+file+'.png')});
  };
  const member=async()=>(await (await p.request.get(origin+'/api/profile')).json()).member;
  const fit=async (name,container)=>{
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   const issues=await p.locator(container).evaluate(el=>{
    const bad=[];
    if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)bad.push('overflow '+(el.scrollHeight-el.clientHeight));
    const choices=el.querySelector('.mix-tools');
    if(choices&&choices.scrollHeight>choices.clientHeight+1)bad.push('palette '+(choices.scrollHeight-choices.clientHeight));
    for(const b of el.querySelectorAll('button')){
     const r=b.getBoundingClientRect();
     if(!r.height||getComputedStyle(b).visibility==='hidden'||b.closest('[inert]'))continue;
     if(r.width<43.9||r.height<43.9||r.left<-.5||r.top<-.5||r.bottom>innerHeight+.5||r.right>innerWidth+.5||
      !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))bad.push([b.textContent,r.width,r.height,r.x,r.y]);
    }
    return bad;
   });
   await shot(name);assert.deepEqual(issues,[],name+' '+JSON.stringify(issues));
  };
  assert.ok((await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'원단검사',password:randomUUID()}})).ok());
  const {owner}=await member();
  const dyes={top:5,bottom:7,shoes:0,hair:1,tips:9,fade:1};
  const value={...buyAvatarItem(emptyAvatar(),'top-mint').value,fair:{...emptyFair(),unlocked:65},dyes};
  assert.ok(validAvatar(value));
  db.prepare('UPDATE members SET wallet=?,rev=rev+1 WHERE owner=?').run(JSON.stringify(value),owner);
  await p.goto(origin+'/?lang=ko#avatar?item=top-mint');
  await wait('#avatar-item-action:enabled');
  await tap('#mix-dye');await tap('.mix-parts [data-part=tips]');await wait('.mix-primary:enabled');
  await fit('tips','#mix-room');
  await tap('.mix-fade button:last-child');await tap('.mix-compare');
  await wait('.mix-before canvas');await wait('.mix-pair .mix-model:last-of-type canvas');
  await fit('compare','#mix-room');
  for(const [width,height] of [[360,640],[390,680],[667,315],[320,568]]){
   await p.setViewportSize({width,height});await fit('pair-'+width,'#mix-room');
  }
  assert.ok(await p.isDisabled('.mix-primary'));assert.ok(await p.isDisabled('.mix-global'));
  await tap('.mix-compare');await tap('.mix-parts [data-part=top]');await tap('.mix-swatches [value="6"]');
  await tap('.mix-primary:enabled');await wait('#avatar-stage canvas');
  assert.deepEqual((await member()).value.dyes,dyes);
  await tap('#mix-dye');await wait('.mix-swatches [value="6"][aria-pressed=true]');
  await tap('.mix-global:enabled');
  assert.match(await p.innerText('#mix-confirm h2'),/여성 모델 · 끝 색 · 상의/);
  await fit('confirm','#mix-confirm');await tap('#mix-confirm [value=cancel]');
  await wait('.mix-global:enabled');assert.deepEqual((await member()).value.dyes,dyes);
  await tap('.mix-actions>.mix-cancel');await tap('#avatar-preview-cancel');
  // The default scope stays local even on an already worn garment.
  await tap('#mix-dye');await tap('.mix-swatches [value="8"]');
  assert.equal(await p.innerText('.mix-primary'),'이 코디에만');
  await tap('.mix-primary:enabled');
  await wait('#avatar-preview-cancel');
  assert.deepEqual((await member()).value.dyes,dyes);
  await tap('#avatar-preview-cancel');
  await tap('[data-avatar-slot=hat]');await tap('#mix-dye');
  assert.equal(await p.locator('.mix-parts [aria-pressed=true]').count(),0);
  assert.ok(await p.isDisabled('.mix-primary'));
  await tap('.mix-parts [data-part=top]');await tap('.mix-swatches [value="6"]');
  let writes=0;
  await p.route('**/api/wallet',async route=>{
   const {action,args}=route.request().postDataJSON();
   if(action!=='setDyes'&&!(action==='saveFair'&&args[0]?.type==='style'))return route.continue();
   writes++;
   const result=await route.fetch();
   assert.ok(result.ok());
   await route.abort('internetdisconnected');
  });
  await p.route('**/api/profile',r=>r.abort('internetdisconnected'),{times:1});
  await tap('.mix-global:enabled');
  assert.match(await p.innerText('#mix-confirm h2'),/여성 모델 · 상의/);
  await tap('#mix-confirm [value=ok]');await p.waitForFunction(()=>document.querySelector('.mix-primary').textContent==='다시 확인');
  await shot('retry');await tap('.mix-primary:enabled');
  await p.waitForFunction(()=>!document.querySelector('#mix-room').open&&runway.value.dyes?.top===6);
  assert.equal(writes,1);
  const checked=await member(),before=checked.value;
  assert.deepEqual(before.dyes,{...dyes,top:6});
  await tap('#mix-dye');await tap('.mix-parts [data-part=top]');
  await tap('.mix-actions>[aria-expanded]');await tap('.mix-previous');
  assert.equal(await p.locator('.mix-swatches [aria-pressed=true]').getAttribute('value'),String(dyes.top??-1));
  await tap('.mix-actions>.mix-cancel');
  assert.equal((await member()).rev,checked.rev);assert.equal(writes,1);
  await tap('#rack-studio-open');await tap('.studio-tools button');
  await tap('#appearance-tabs [aria-controls=appearance-more]');
  await wait('#fabric-controls .star-choices');
  await tap('#fabric-controls .star-choices button:first-child');
  assert.equal((await member()).rev,checked.rev);
  assert.equal(writes,1);
  await tap('#fabric-controls .star-choices button:last-child');
  assert.ok(!await p.isVisible('#fabric-apply'));
  await tap('#fabric-controls .star-choices button:nth-child(2)');
  await wait('#fabric-apply');await wait('#appearance-art canvas');
  await fit('fabric','#appearance-more');
  for(const [width,height] of [[360,640],[390,680],[667,315],[320,568]]){
   await p.setViewportSize({width,height});await fit('fabric-'+width,'#appearance-more');
  }
  await tap('#appearance-compare');assert.ok(!await p.isVisible('#fabric-apply'));
  await tap('#appearance-compare');await tap('#fabric-apply');
  await p.waitForFunction(()=>document.querySelector('#fabric-apply').textContent.includes('되돌리기'));
  const after=(await member()).value;
  assert.equal(after.fair.style,1);assert.deepEqual(after.dyes,{hair:1,tips:9,fade:1});
  await fit('undo','#appearance-more');await tap('#fabric-apply');
  await p.waitForFunction(()=>runway.value.fair.style===0&&!document.querySelector('#fabric-apply').offsetHeight);
  const restored=(await member()).value;
  assert.equal(writes,3);assert.deepEqual(restored,before);

  // A fixed full-length dye gradient once left almost no tip color on the
  // default short fringe. Compare the actual portrait pixels at each setting.
  const fades=await p.evaluate(async()=>{
   const {runwayLooks}=await import('./runway-core.mjs');
   const {detailFrame}=await import('./mix-room.mjs');
   const {createAvatarImage}=await import('./avatar-runtime.mjs?canvas=studio-wrap-v20');
   const counts=[];
   for(const model of runwayLooks(runway.value)){
    const frame=detailFrame('tips',model.equipped);
    async function pixels(dyes){
     const canvas=await createAvatarImage({...model,dyes},{width:560,height:560,frame});
     try{return canvas.getContext('2d').getImageData(0,0,560,560).data}
     finally{canvas.width=canvas.height=0}
    }
    const solid=await pixels({hair:1}),levels=[];
    for(const fade of [2,0,1]){
     const colored=await pixels({hair:1,tips:9,fade});
     let visible=0;
     for(let i=0;i<solid.length;i+=4){
      if(solid[i+3]>200&&Math.abs(solid[i+1]-colored[i+1])>=40)visible++;
     }
     levels.push(visible);
    }
    counts.push(levels);
   }
   return counts;
  });
  assert.equal(fades.length,2);
  for(const [ends,mid,high] of fades)assert(ends>300&&ends<mid&&mid<high,JSON.stringify(fades));
  assert.deepEqual(errors,[]);
  console.log('PASS dye scope, two previews, unsupported slots, lost response, fabric preview, exact undo and tip coverage',fades);
 }finally{db.close();await browser?.close();app.close();temp.remove()}
})().catch(e=>{console.error(e);process.exitCode=1});
