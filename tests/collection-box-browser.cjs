// Actual mobile controls, with legacy wallets seeded only in a disposable DB.
const {chromium,webkit}=require('playwright');
const {DatabaseSync}=require('node:sqlite');
const {mkdtempDisposableSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {randomUUID}=require('node:crypto');
const assert=require('node:assert/strict');
const {join}=require('node:path');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const {chapters,order}=await import('../docs/campaign.mjs');
 const {emptyJourney}=await import('../docs/journey-saves.mjs');
 const {prizeLabels}=await import('../docs/stage-prizes.mjs');
 const {emptyAvatar,validAvatar,avatarBalance}=await import('../docs/avatar-core.mjs');
 const {boxState,boxLedger,openBox}=await import('../docs/theme-boxes.mjs');
 const dir=mkdtempDisposableSync(join(tmpdir(),'rp-collection-'));
 const path=join(dir.path,'check.sqlite'),origin='http://127.0.0.1:29784';
 const app=createApp({path,origin,login:{},cloud:true,env:{MEMBER_MODE:'fixture',COMMUNITY:'on',ANALYTICS:'off'}});
 const db=new DatabaseSync(path);
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29784,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:390,height:680},hasTouch:true,isMobile:true,locale:'ko-KR',reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(14000);
  const reg=await p.request.post(origin+'/api/register',{headers:{origin},data:{name:'리본과선택',password:randomUUID()}});
  assert.ok(reg.ok());
  const member=async()=>(await (await p.request.get(origin+'/api/profile')).json()).member;
  const {owner}=await member();
  const id='m-evergreen-couture',region='evergreen',journey=emptyJourney();
  let v={...emptyAvatar(),choices:{},collection:{wish:id,looks:Array(6).fill(null),background:'studio'}};
  for(const key of order){
   journey.records[key]={score:17010,stars:3,moves:6};
   v.claims['journey:'+key]={kind:'journey',amount:80};v.earned+=80;
   db.prepare('INSERT INTO progress VALUES(?,?,?,?,?)').run(owner,key,3,17010,6);
  }
  for(const c of chapters)for(const key of Object.keys(prizeLabels(c))){
   const item=c.id+'-'+key;
   v.choices[item]=item;v.owned.push(item);
  }
  function grant(place,kind,target){
   const s=boxState(v,journey,place),index=target?s.draw.findIndex(i=>i.id===target):0;
   assert.ok(index>=0);
   const result=openBox(v,journey,{region:place,kind,key:s.key,id:target},()=>(index+.5)/s.draw.length);
   assert.ok(result.ok);v=result.value;
  }
  const seed=()=>{
   assert.ok(validAvatar(v));
   db.prepare('UPDATE members SET wallet=?,journey=?,rev=rev+1 WHERE owner=?').run(JSON.stringify(v),JSON.stringify(journey),owner);
  };
  const show=async lang=>{
   await p.goto(origin+'/?lang='+lang+'&case='+randomUUID()+'#avatar?boxGoal='+id);
   await p.waitForSelector('.bx-item[aria-pressed=true] canvas');
   if(lang==='en')assert.doesNotMatch(await p.innerText('#theme-box'),/[가-힣]/);
  };
  const shot=async name=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'collect-'+name+'.png')});
  };
  async function layout(label){
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const bad=await p.locator('#theme-box[open]').evaluate(box=>{
    const issues=[];
    if(box.scrollWidth>box.clientWidth+1||box.scrollHeight>box.clientHeight+1)issues.push(['overflow',box.scrollHeight,box.clientHeight]);
    for(const b of box.querySelectorAll('.bx-actions button,.bx-close,.bx-ways,.bx-intent button')){
     const r=b.getBoundingClientRect();
     if(r.width<43.9||r.height<43.9||r.right>innerWidth+.5||r.bottom>innerHeight+.5||b.scrollWidth>b.clientWidth+1||
        !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))issues.push([b.textContent,r.toJSON()]);
    }
    return issues;
   });
   await shot(label);assert.deepEqual(bad,[],label);
  }
  const tap=selector=>p.tap('#theme-box[open] '+selector);
  for(const c of [region,...chapters.slice(0,3).map(c=>c.id)])grant(c,'free');
  seed();
  for(const lang of ['en','ko']){
   await show(lang);
   assert.match(await p.innerText('.bx-costs'),/2\/10/);
   assert.match(await p.innerText('.bx-costs'),/20%/);
   assert.match(await p.innerText('.bx-advice'),/0 P/);
   for(const [width,height] of [[320,568],[360,640],[430,932],[667,315],[390,680]]){
    await p.setViewportSize({width,height});await layout(lang+width);
   }
  }
  const start=(await member()).value;
  await tap('.bx-free');await tap('.bx-open');await p.waitForSelector('.bx-return');
  assert.equal(boxLedger((await member()).value).ribbons,5);
  await tap('.bx-return');
  assert.equal(await p.getAttribute('.bx-item[aria-pressed=true]','data-box-item'),id);
  await tap('.bx-pick');assert.match(await p.innerText('.bx-note'),/5 → 0/);
  await tap('.bx-back');assert.equal(boxLedger((await member()).value).ribbons,5);
  await tap('.bx-pick');await tap('.bx-confirm');await p.waitForSelector('.bx-try');
  const picked=(await member()).value;
  assert.ok(picked.owned.includes(id));assert.equal(avatarBalance(picked),avatarBalance(start));
  assert.equal(boxLedger(picked).ribbons,0);

  // A second fixture on the same account with just two missing items and
  // all free boxes used. Only the isolated fixture resets, never a real save.
  for(const c of chapters)if(boxState(v,journey,c.id).free)grant(c.id,'free');
  for(const c of chapters.slice(0,4))grant(c.id,'pick',boxState(v,journey,c.id).missing[0].id);
  for(const it of boxState(v,journey,region).pool.slice(3))grant(region,'points',it.id);
  grant(chapters[4].id,'pick',boxState(v,journey,chapters[4].id).missing[0].id);
  assert.equal(boxLedger(v).ribbons,1);seed();
  await p.setViewportSize({width:320,height:568});
  await p.goto(origin+'/?lang=ko&daily=1#play');
  await p.tap('#play [data-fair=daily]');
  for(let turn=0;turn<10;turn++){
   await p.tap('#star-body .gold-btn');
   const pair=await p.locator('.festival-board .suggest').evaluateAll(nodes=>nodes.map(el=>el.dataset.puzzleIndex));
   assert.equal(pair.length,2);
   for(const index of pair)await p.tap('.festival-board [data-puzzle-index="'+index+'"]');
  }
  await p.waitForSelector('.fair-milestone progress[value="1"]');
  assert.match(await p.innerText('.fair-milestone'),/리본 교환까지 별 토큰 4개/);
  await shot('daily');
  await show('ko');await layout('pair');
  assert.match(await p.innerText('.bx-costs'),/100%/);
  await tap('.bx-costs');
  assert.match(await p.innerText('.ribbon-body'),/최대 120 P/);
  assert.match(await p.innerText('.ribbon-body'),/내 모델 새 옷 0% · 다른 모델 100%/);
  await p.tap('#ribbon-routes .bx-close');
  await tap('.bx-open');await layout('pair-confirm');
  assert.match(await p.innerText('.bx-note'),/숲지기 후디 확정/);
  // Include the automatic daily attendance posted on page entry.
  const beforePayment=(await member()).value;
  assert.equal(await p.innerText('.bx-balance'),avatarBalance(beforePayment)+' P');
  let sent=0,offline=true;
  await p.route('**/api/wallet',async route=>{
   if(route.request().postDataJSON().action!=='openThemeBox')return route.continue();
   sent++;
   const r=await route.fetch();
   assert.ok((await r.json()).ok);
   await route.abort('internetdisconnected');
  });
  await p.route('**/api/profile?box=*',route=>offline?route.abort('internetdisconnected'):route.continue());
  await p.evaluate(()=>{const b=document.querySelector('.bx-confirm');b.click();b.click()});
  await p.waitForSelector('.bx-check');await shot('lost');
  assert.equal(await p.locator('#theme-box .bx-open,#theme-box .bx-confirm').count(),0);
  const after=(await member()).value;
  assert.equal(avatarBalance(after),avatarBalance(beforePayment)-120);
  assert.equal(boxLedger(after).ribbons,2);assert.ok(after.owned.includes(id));
  await p.reload();await p.waitForSelector('.bx-check');
  offline=false;
  await tap('.bx-check');await p.waitForSelector('.bx-try');
  await shot('verified');
  assert.equal(await p.innerText('.bx-caption strong'),'숲지기 후디');
  assert.equal(await p.innerText('.bx-balance'),avatarBalance(after)+' P');
  assert.match(await p.innerText('.bx-meter'),/리본 2/);
  assert.equal(sent,1);assert.deepEqual(errors,[]);
  console.log('PASS mobile free route, cancel, 0P pick, 2× goal, final pair, lost response and reload without recharging');
 }finally{await browser?.close();db.close();await new Promise(ok=>app.close(ok));dir.remove()}
})().catch(err=>{console.error(err);process.exitCode=1});
