// Actual mobile controls, with a box and two models in a disposable DB.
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
 const dir=mkdtempDisposableSync(join(tmpdir(),'rp-styled-'));
 const path=join(dir.path,'check.sqlite'),origin='http://127.0.0.1:29935';
 const app=createApp({path,origin,login:{},cloud:true,env:{MEMBER_MODE:'fixture',COMMUNITY:'on',ANALYTICS:'off'}});
 const db=new DatabaseSync(path);
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29935,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:390,height:680},hasTouch:true,isMobile:true,locale:'ko-KR',reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(26000);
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
  for(const c of [region,...chapters.slice(0,4).map(c=>c.id)])grant(c,'free');
  grant(region,'pick',id);
  v.dyes={top:5,hair:0};
  seed();
  const tap=selector=>p.locator(selector).first().tap();
  const shot=async name=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'style-'+name+'.png')});
  };
  const wait=selector=>p.waitForSelector(selector);
  const savePanel=async()=>{
   await tap('#rack-studio-open');await tap('.studio-tools button:nth-of-type(3)');
   if(!await p.isVisible('#collection-look-name'))await tap('[data-look-mode=save]');
   await wait('#look-summary canvas');
  };
  const close=async()=>tap('#fitting-sheet [data-dismiss]');
  await p.goto(origin+'/?lang=ko#avatar?boxGoal='+id);
  await wait('.bx-try');const first=await member();
  await tap('.bx-try');await wait('#avatar-preview-cancel:visible');
  await wait('#avatar-item-action:enabled');await wait('#avatar-stage canvas');
  await shot('man');
  assert.deepEqual((await member()).value,first.value);
  await tap('#avatar-preview-cancel');
  await wait('[data-avatar-item=top-stripe]');assert.deepEqual((await member()).value,first.value);
  assert.equal(new URL(p.url()).hash,'#avatar');
  await p.goto(origin+'/?lang=ko#avatar?boxGoal='+id);
  await tap('.bx-try');await wait('#avatar-item-action:enabled');
  await tap('#mix-dye');await tap('.mix-parts [data-part=top]');
  await tap('.mix-swatches [aria-label=라일락]');await tap('#mix-room .mix-primary');
  await wait('#rack-save-look:enabled');await shot('shortcut');
  await tap('#rack-save-look');await wait('#look-summary canvas');
  // Simulate a reduced visual area with a focused name field.
  await p.setViewportSize({width:320,height:355});
  await p.fill('#collection-look-name','숲의 무대');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>document.activeElement.id==='collection-look-name'),false);
  await p.locator('[data-save-look="0"]').scrollIntoViewIfNeeded();
  assert(await p.locator('[data-save-look="0"]').evaluate(b=>{
   const r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;
  }));
  await p.setViewportSize({width:390,height:680});
  await tap('[data-save-look="0"]');await wait('#shoot-saved:visible');
  const after=(await member()).value;
  assert.deepEqual(after.equipped,first.value.equipped);assert.deepEqual(after.dyes,first.value.dyes);
  assert.equal(after.body,first.value.body);
  assert.equal(after.partner.looks[0].dyes.top,6);assert.equal(after.partner.looks[0].equipped.top,id);
  assert.equal(avatarBalance(after),avatarBalance(first.value));assert.deepEqual(boxLedger(after),boxLedger(first.value));
  await shot('save');await tap('#shoot-saved');await wait('#photo-source');
  assert.equal(await p.inputValue('#photo-source'),'male-1');
  await close();await tap('#avatar-preview-cancel');await wait('[data-avatar-item=top-stripe]');
  await p.goto(origin+'/?lang=ko#avatar?item=evergreen-couture');
  await wait('#rack-color');await tap('#rack-color');await savePanel();
  await p.fill('#collection-look-name','숲길');
  await tap('[data-save-look="0"]');await wait('#shoot-saved:visible');
  const current=(await member()).value;
  assert.equal(current.collection.looks[0].dyes.top,undefined);
  assert.equal(current.collection.looks[0].dyes.hair,0);
  assert.equal(current.collection.looks[0].equipped.top,'evergreen-couture');
  assert.deepEqual(current.dyes,first.value.dyes);
  assert.deepEqual(current.partner,after.partner);
  await p.fill('#collection-look-name','나의 숲길');await tap('#look-rename');
  await p.waitForFunction(()=>runway.value.collection.looks[0].name==='나의 숲길');
  assert.equal((await member()).value.collection.looks.filter(Boolean).length,1);
  await tap('#look-color');await tap('[data-save-look="0"]');
  await wait('#look-pair canvas');await p.waitForFunction(()=>document.querySelectorAll('#look-pair canvas').length===2);
  await shot('confirm');await tap('#look-pair+form [value=cancel]');
  assert.equal((await member()).value.collection.looks[0].dyes.top,undefined);
  await close();
  await p.evaluate(async()=>{
   const {saveLook}=await import('./avatar-store.mjs');
   for(let i=1;i<6;i++)if(!(await saveLook(i,'겨울 카페로 떠나는 기차 여행 '+i,{})).ok)throw Error('slot');
  });
  await savePanel();
  for(const [width,height] of [[320,568],[360,640],[390,680],[430,932],[667,315]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(170);await shot('six'+width);
   const info=await p.evaluate(()=>{
    const field=document.querySelector('#fitting-sheet .sheet-content');
    const targets=[...document.querySelectorAll('[data-save-look]')];
    return [targets.length,document.documentElement.scrollWidth<=innerWidth,targets.every(b=>b.offsetHeight>=44&&b.offsetWidth>=44),field.scrollHeight-field.clientHeight];
   });
   assert.deepEqual(info.slice(0,3),[6,true,true]);
   if(height>=568)assert(info[3]<=1,'slot overflow '+width+': '+info[3]);
  }
  await p.setViewportSize({width:390,height:680});
  // An independent device commits while the replacement dialog is open.
  await tap('[data-save-look="1"]');await wait('#look-pair canvas');
  const before=await member();
  const second=await p.request.post(origin+'/api/wallet',{headers:{origin},data:{
   action:'saveLook',owner,rev:before.rev,args:[1,'새로 바꾼 코디',{}]
  }});
  assert.ok((await second.json()).ok);
  await tap('#look-pair+form [value=ok]');
  await p.waitForFunction(()=>runway.rev>0&&runway.value.collection.looks[1].name==='새로 바꾼 코디');
  const final=await member();
  assert.equal(final.rev,before.rev+1);
  assert.equal(final.value.collection.looks[1].name,'새로 바꾼 코디');
  assert.deepEqual(final.value.dyes,first.value.dyes);
  assert.deepEqual(boxLedger(final.value),boxLedger(first.value));
  await tap('[data-look-mode=load]');assert.equal(await p.locator('[data-load-look][aria-current]').count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS opposite-model preview, cancel, new dyes only in slot, photo, rename, original color, overwrite cancellation, six slots');
 }finally{db.close();await browser?.close();app.close();dir.remove()}
})().catch(e=>{console.error(e);process.exitCode=1});
