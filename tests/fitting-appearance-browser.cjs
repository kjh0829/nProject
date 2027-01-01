// Exercise the shipped studio through touch events, with a disposable member.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium}=require('playwright');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29612';
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 await new Promise((ok,no)=>app.once('error',no).listen(29612,'127.0.0.1',ok));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
  const p=await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,
   locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',dialog=>dialog.accept());
  p.setDefaultTimeout(12000);
  const wait=s=>p.waitForSelector(s);
  const tap=s=>p.locator(s).first().tap();
  const wallet=()=>p.evaluate(()=>{
   const {body='female',face,skin,eyeShape='classic',dyes,owned,equipped,spent}=window.runway.value;
   return {body,face,skin,eyeShape,eyes:dyes?.eyes,owned,equipped,spent};
  });
  const feature=async(key,id)=>{
   await tap('[data-avatar-look="'+key+':'+id+'"]');
   await p.waitForFunction(({key,id})=>(window.runway.value[key]||'classic')===id,{key,id});
   await wait('#appearance-art canvas');
   await wait('#avatar-stage canvas');
  };
  const tab=async id=>{
   await tap('#appearance-tabs [aria-controls='+id+']');
   await wait('#appearance-tabs [aria-controls='+id+'][aria-pressed=true]');
  };
  const open=async()=>{
   await tap('#lookbook-open + button');await tap('.studio-tools button');
   await wait('#appearance-art canvas');await wait('#avatar-faces button:last-child canvas');
  };
  const close=async()=>{
   await tap('#fitting-sheet [data-dismiss]');
   await p.waitForFunction(()=>!document.querySelector('#appearance-art canvas'));
  };
  const sizes=[[320,568],[360,640],[390,844],[667,315],[640,360],[844,390]];
  async function measure(width,height,expectedPage){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   const issues=await p.evaluate(expectedPage=>{
    const bad=[];
    const sheet=document.getElementById('fitting-sheet');
    const page=document.querySelector('#appearance-tabs [aria-pressed=true]').getAttribute('aria-controls');
    if(page!==expectedPage)bad.push('expected '+expectedPage+' got '+page);
    for(const el of sheet.querySelectorAll('.sheet-head button,.appearance-actions button,#appearance-tabs button,#'+page+' button')){
     if(!el.offsetHeight)continue;
     const r=el.getBoundingClientRect();
     if(r.width<43.9||r.height<43.9||r.top<0||r.bottom>innerHeight+.5||r.left<0||r.right>innerWidth+.5||
       !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(el.innerText+' clipped');
    }
    const art=document.querySelector('#appearance-art canvas').getBoundingClientRect();
    if(art.height<125||art.width<155)bad.push('small portrait '+[art.width,art.height]);
    for(const el of [sheet,sheet.querySelector('.sheet-content'),document.getElementById(page)]){
     if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)bad.push(el.id+' overflow');
    }
    return bad;
   },expectedPage);
   assert.deepEqual(issues,[],width+'×'+height+' '+issues.join(', '));
  }
  const snap=async name=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,name+'.png')});
  };
  await p.goto(origin);
  await p.tap('#open-register');
  await p.fill('#user','faceStudio');await p.fill('#pass','face-select-103');
  await tap('[value=register]');await tap('#join-accept');await wait('#rp-gift');
  await tap('#first-open');await tap('[aria-controls=first-face]');await wait('#first-face canvas');
  assert.equal(await p.locator('#first-face button').count(),3);
  assert(await p.locator('#first-face button').evaluateAll(bs=>bs.every(b=>parseFloat(getComputedStyle(b).fontSize)>=12)));
  await tap('#first-face [value=sparkle]');await snap('appearance-first');await tap('#first-save');
  await p.waitForSelector('#first-dialog',{state:'hidden'});
  await p.goto(origin+'/#avatar?item=hair-lilac');await wait('#avatar-stage canvas');
  const saved=await wallet();
  assert.equal(saved.face,'sparkle');
  await open();
  const choices='#avatar-faces [data-avatar-look]';
  assert.equal(await p.locator(choices).count(),6);
  assert.equal(await p.locator('#appearance-art canvas [data-item=hair-lilac]').count(),1);
  assert.equal(await p.locator('#avatar-faces canvas [data-item=hair-lilac]').count(),6);
  const bounds=()=>p.locator(choices).first().boundingBox();
  const first=await bounds();
  await feature('face','wink');
  assert.deepEqual(await bounds(),first,'Saving moved the controls');
  await snap('appearance-wink');
  const wearing=await wallet();
  assert.deepEqual(wearing,{...saved,face:'wink'},'Trying on a style changed ownership or the saved outfit');
  await tap('#appearance-compare');await wait('#appearance-art canvas[data-face=sparkle]');
  assert.deepEqual(await wallet(),wearing,'Comparing changed the account');
  await tap('#appearance-compare');await wait('#appearance-art canvas[data-face=wink]');
  await tab('avatar-eye-shapes');await feature('eyeShape','soft');
  await wait('#appearance-art canvas[data-eye-shape=soft]');
  await snap('appearance-soft');
  await tab('avatar-faces');await feature('face','calm');
  await tab('avatar-skins');await feature('skin','ivory');
  await tap('#appearance-dye');await wait('#mix-room[open]');
  await p.evaluate(()=>history.back());
  await p.waitForFunction(()=>!document.querySelector('#mix-room').open&&document.activeElement.id==='appearance-dye');
  assert(await p.locator('#fitting-sheet[open]').isVisible());
  await tap('#appearance-dye');await wait('#mix-room canvas[data-face=smile]');
  assert.equal((await wallet()).face,'calm');
  await snap('appearance-dye');
  await tap('.mix-swatches [value="8"]');await tap('#mix-room .mix-global:enabled');
  assert.match(await p.innerText('#mix-confirm h2'),/여성 모델 · 눈/);
  await tap('#mix-confirm [value=ok]');
  await p.waitForSelector('#mix-room',{state:'hidden'});
  await wait('#appearance-art canvas[data-face=calm]');
  assert.deepEqual(await wallet(),{...saved,face:'calm',eyeShape:'soft',skin:'ivory',eyes:8});
  await tab('avatar-faces');await tap('#fitting-sheet [data-body=male]');
  await wait('#appearance-art canvas[data-body=male]');await feature('face','surprise');
  for(const id of ['avatar-faces','avatar-eye-shapes','avatar-skins','appearance-more']){
   await tab(id);
   for(const [w,h] of sizes){
    await measure(w,h,id);
    if(id==='avatar-faces')await snap('appearance-'+w);
   }
  }
  await tab('avatar-eye-shapes');await feature('eyeShape','sharp');
  await tab('appearance-more');await tap('#fabric-controls .star-choices button:last-child');
  await wait('#fabric-controls[data-fabric="3"]');
  await close();await p.reload();await wait('#avatar-stage canvas[data-body=male]');
  assert.equal((await wallet()).face,'surprise');
  assert.equal((await wallet()).eyeShape,'sharp');
  await open();await tap('#fitting-sheet [data-body=female]');
  await wait('#appearance-art canvas[data-body=female][data-face=calm][data-eye-shape=soft]');
  assert.equal((await wallet()).eyes,8);
  await close();
  await p.setViewportSize({width:390,height:844});
  const beforeHat=await wallet();
  await p.goto(origin+'/#avatar?item=hat-wizard');
  await p.waitForSelector('#avatar-stage canvas [data-item=hat-wizard]',{state:'attached'});
  await open();
  assert.equal(await p.locator('#appearance-art canvas [data-item=hat-wizard]').count(),1);
  assert.equal(await p.locator('#avatar-faces canvas [data-item=hat-wizard]').count(),6);
  await feature('face','chic');
  assert.deepEqual(await wallet(),{...beforeHat,face:'chic'});
  await snap('appearance-hat');
  await close();
  assert.deepEqual(errors,[]);
  console.log('PASS face, eye shape, dye, fabric, compare, try-on, separate models and 24 touch layouts');
 }finally{await browser?.close();app.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
