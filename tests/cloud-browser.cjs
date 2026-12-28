const {chromium}=require('playwright');
const {mkdtempSync,rmSync,mkdirSync}=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 mkdirSync('trial-data',{recursive:true,mode:0o700});
 const dir=mkdtempSync('trial-data/phone-');
 mkdirSync(dir+'/backups');
 const opts={path:dir+'/db.sqlite',origin:'http://127.0.0.1:37917',login:{},env:{ANALYTICS:'off'},cloud:true};
 const app=createApp(opts);
 let browser;
 try{
  await new Promise((ok,no)=>app.on('error',no).listen(37917,'127.0.0.1',ok));
  browser=await chromium.launch({executablePath:'/usr/bin/chromium'});
  const p=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true,locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())});
  p.on('dialog',d=>d.accept());
  await p.goto(opts.origin);
  await p.fill('#user','런웨이');
  await p.fill('#pass','phone-trial-55');
  await p.tap('button[value=register]');
  await p.waitForSelector('#home');
  await p.waitForFunction(()=>window.runway?.value.routine);
  console.log('home',await p.evaluate(()=>[runway.rev,runway.name,document.body.innerText.slice(0,120)]));
  await p.evaluate(()=>location.hash='challenge?journey=1');
  await p.waitForSelector('[data-puzzle-index="0"]');
  const pairs=await p.evaluate(async()=>{
   const {createCampaignPuzzle,bestHint,applyMove}=await import('/puzzle-core.mjs');
   let state=createCampaignPuzzle(1),path=[];
   while(state.status==='playing'){
    const pair=bestHint(state).pair;path.push(pair);state=applyMove(state,...pair).state;
   }
   return path;
  });
  for(const pair of pairs)for(const i of pair)await p.tap('[data-puzzle-index="'+i+'"]');
  await p.waitForFunction(()=>runway.value.claims['journey:1']);
  await p.reload();
  await p.waitForFunction(()=>runway.value.claims['journey:1']);
  assert.equal(await p.evaluate(()=>runway.value.claims['journey:1'].amount),80);
  await p.goto(opts.origin+'/admin');
  await p.waitForSelector('#history .row');
  await p.tap('#backup');await p.waitForSelector('#files .row');
  await p.goto(opts.origin+'/#read');
  await p.locator('.profile-options button').filter({hasText:'로그아웃'}).first().tap();
  await p.waitForSelector('#user');
  assert.deepEqual(errors,[]);
  console.log('PASS mobile signup, home, puzzle, reward, reload, admin, backup, logout');
 }finally{await browser?.close();app.close();rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
