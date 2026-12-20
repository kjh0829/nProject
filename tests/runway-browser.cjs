const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
(async()=>{
 const b=await ({chromium,webkit})[process.env.AVATAR_BROWSER||'chromium'].launch({headless:true});
 try{
  const p=await b.newPage({viewport:{width:375,height:740},isMobile:true,hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto((process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/')+'#avatar');
  const current=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('teum-avatar-v1')));
  const switchTo=async body=>{
   await p.click('#avatar .model-picker [data-body="'+body+'"]');
   await p.waitForSelector('#avatar-stage canvas[data-body="'+body+'"]');
  };
  await p.waitForSelector('#avatar-stage canvas');
  const before=await current();
  await p.click('#avatar-zoom');
  await p.click('#zoom-hair');
  await p.waitForFunction(()=>document.querySelector('#avatar-zoom-stage canvas')?.dataset.avatarFrame.split(' ')[2]<400);
  await p.click('#avatar-zoom-close');
  await switchTo('male');
  assert.equal((await current()).equipped.hair,'hair-part');
  await p.click('#runway-day');
  const rules=await p.evaluate(async()=> (await import('./runway-core.mjs')).dressCode({}).rules);
  for(const [i,rule] of rules.entries()){
   const btn=p.locator('.dress-rule').nth(i);
   assert.doesNotMatch(await btn.innerText(),/undefined/);
   await btn.click();
   await p.click('#mix-room .mix-swatches button[value="'+rule.index+'"]');
   await p.click('#mix-room .mix-primary');
   await p.waitForSelector('#mix-room',{state:'hidden'});
   assert.equal((await current()).dyes[rule.slot],rule.index);
  }
  await p.click('#claim-stamp');
  await p.waitForSelector('#claim-stamp:disabled');
  await p.click('#dress-code .mix-head button');
  assert.equal((await current()).stamps.total,1);
  await switchTo('female');
  assert.deepEqual((await current()).equipped,before.equipped);
  assert.equal((await current()).spent,before.spent);
  await p.reload();
  await p.waitForSelector('#avatar-stage canvas[data-body="female"]');
  await p.click('[data-sheet="outfit-export"]');
  await p.click('#duo-toggle');
  await p.waitForSelector('.duo-figures canvas[data-body="male"]');
  await p.click('#outfit-export-button');
  await p.waitForFunction(()=>document.querySelector('#outfit-export-preview img')?.naturalWidth===900);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('Mobile switch, colors, stamp, restore, duo PNG PASS');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
