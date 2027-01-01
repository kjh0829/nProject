// The first photo is taken from a saved slot. Change both the slot and the
// active model before retaking it, then check the actual exported pixels' source.
const {chromium,webkit}=require('playwright');
const {randomUUID}=require('node:crypto');
const assert=require('node:assert/strict');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29931';
 const app=createApp({path:':memory:',origin,cloud:true,login:{},env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29931,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const p=await browser.newPage({viewport:{width:390,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ko-KR'});
  p.setDefaultTimeout(14000);
  const errors=[];
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  await p.addInitScript(()=>{
   const draw=CanvasRenderingContext2D.prototype.drawImage;
   window.shots=[];
   CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    if(image.src?.includes('print-region'))this.regional=true;
    if(image.dataset?.avatarRenderer){
     shots.push({width:this.canvas.width,pose:image.dataset.pose,region:!!this.regional,
      top:image.querySelector('[data-item^="top-"],[data-item^="m-top-"]')?.dataset.item});
    }
    return draw.call(this,image,...args);
   };
  });
  const post=(route,data)=>p.request.post(origin+'/api/'+route,{headers:{origin},data});
  const profile=async()=>(await (await p.request.get(origin+'/api/profile')).json()).member;
  const shot=async name=>{
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'studio-'+name+'.png')});
  };
  const tap=s=>p.tap(s),wait=s=>p.waitForSelector(s);
  const studio=async()=>{
   await tap('#rack-studio-open');await p.getByRole('button',{name:/사진 내보내기/}).tap();await ready();
  };
  const ready=()=>wait('.photo-live[aria-busy=false] canvas');
  const close=async()=>{
   await tap('#fitting-sheet [data-dismiss]');
   await p.waitForFunction(()=>!history.state?.runwayDialog);
  };
  const fits=async()=>{
   const bad=await p.locator('#fitting-sheet').evaluate(sheet=>{
    const scroll=sheet.querySelector('.sheet-content');
    const list=['#duo-toggle','#photo-source','#outfit-export-button'];
    const missed=list.filter(s=>{
     const button=sheet.querySelector(s),r=button.getBoundingClientRect();
     return r.width<44||r.height<44||r.bottom>innerHeight+1||!button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    });
    if(scroll.scrollWidth>scroll.clientWidth+1)missed.push('width');
    return missed;
   });
   assert.deepEqual(bad,[]);
  };
  const print=async()=>{
   await tap('#outfit-export-button');await wait('#outfit-export-preview img');
   await p.waitForSelector('#photo-edit');
   return p.evaluate(()=>shots.filter(x=>x.width===900).at(-1));
  };
  assert.ok((await post('register',{name:'화보모델',password:randomUUID()})).ok());
  await p.goto(origin+'/?lang=ko#home');
  await tap('#first-skip:enabled');
  await p.waitForFunction(()=>window.runway?.value.routine&&!runway.value.welcomeLook);
  await p.evaluate(async()=>{
   const api=await import('/avatar-store.mjs');
   const {createCampaignPuzzle,bestHint,applyMove}=await import('/puzzle-core.mjs');
   for(let i=1;i<=5;i++){
    let state=createCampaignPuzzle(i);
    while(state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
    if(!(await api.claimAvatarGame({kind:'journey',state})).ok)throw Error('claim '+i);
   }
   if(!(await api.purchaseAvatar('top-mint')).ok||!(await api.setDyes({top:9})).ok||
      !(await api.saveLook(0,'봄나들이',{top:'top-mint'})).ok)throw Error('save');
  });
  const region='citrus-lane';
  const original=await profile(),owner=original.owner;
  assert.deepEqual(await p.evaluate(async()=>{
   const {canPhotograph}=await import('/tour-keepsakes.mjs');
   const {currentModel,otherModel}=await import('/runway-core.mjs');
   const wallet=window.runway.value,trial=currentModel(wallet);
   trial.equipped.top='top-night';
   return [canPhotograph(wallet,otherModel(wallet)),canPhotograph(wallet,trial)];
  }),[true,false]);
  const covers=data=>post('covers',{owner,region,action:'save',...data});
  const first=await covers({pose:'wave',previous:0,index:1,rev:original.rev});
  assert.equal(first.status(),200);
  const saved=(await first.json()).covers[0];
  assert.equal(saved.look.equipped.top,'top-mint');
  assert.equal(saved.look.dyes.top,9);
  await p.evaluate(async()=>{
   const api=await import('/avatar-store.mjs');
   if(!(await api.setDyes({top:5})).ok||!(await api.saveLook(0,'도시로',{})).ok||
      !(await api.switchModel('male')).ok)throw Error('change');
  });
  const before=await profile();
  const change={source:'cover',pose:'runway',previous:saved.at,rev:before.rev};
  for(const [patch,status] of [[{owner:'other'},403],[{rev:original.rev},409],[{index:0},400],[{pose:'unknown'},400]]){
   assert.equal((await covers({...change,...patch})).status(),status);
  }
  const open=()=>p.evaluate(async id=>(await import('/solo-studio.mjs')).openAlbum(id),region);
  await open();
  await p.getByRole('button',{name:'다시 찍기',exact:true}).tap();
  assert.equal(await p.inputValue('.solo-looks'),'cover');
  await tap('[data-pose=runway]');await tap('#solo-album .solo-primary:enabled');
  await tap('.action-confirm [value=ok]');await wait('.solo-try');
  const list=async()=>(await (await covers({action:'list'})).json()).covers;
  const [retake]=await list();
  assert.equal(retake.pose,'runway');assert.deepEqual(retake.look,saved.look);
  assert.equal((await covers(change)).status(),409);
  await shot('retake');
  await tap('.solo-export');await ready();
  assert.equal(await p.inputValue('#photo-source'),'cover');
  assert.equal(await p.inputValue('#photo-scene'),'region');
  assert.equal(await p.inputValue('#photo-pose'),'runway');
  for(const [width,height] of [[320,568],[360,640],[667,315],[390,680]]){
   await p.setViewportSize({width,height});await fits();await shot('cover'+width);
  }
  assert.deepEqual(await print(),{width:900,pose:'runway',region:true,top:'top-mint'});
  const [download]=await Promise.all([p.waitForEvent('download'),tap('#outfit-export-preview a[download]')]);
  assert.equal(download.suggestedFilename(),'runway-pop-outfit.png');
  const png=await require('node:fs/promises').readFile(await download.path());
  assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[900,1200]);
  await shot('print');await close();
  await open();await tap('.solo-try');
  await p.waitForSelector('#avatar-stage canvas [data-item=top-mint]',{state:'attached'});
  await studio();
  assert.equal(await p.inputValue('#photo-source'),'preview');
  assert.deepEqual(await print(),{width:900,pose:'idle',region:false,top:'top-mint'});
  await tap('#photo-edit');
  await p.selectOption('#photo-source','current');await ready();
  assert.equal((await print()).top,'m-top-stripe');
  await tap('#photo-edit');
  await p.selectOption('#photo-source','female-1');await ready();
  assert.equal((await print()).top,'top-stripe');
  await close();
  assert.deepEqual((await profile()).value,before.value);
  // Saving the preview must launch the intended slot, even on the other
  // model. A new personal photo does not change the private cover.
  await tap('#rack-studio-open');await tap('.studio-tools button:nth-of-type(3)');
  await tap('[data-look-mode=save]');
  await p.fill('#collection-look-name','다시 만난 봄');
  await tap('[data-save-look="1"]:enabled');await tap('#shoot-saved');await ready();
  assert.equal(await p.inputValue('#photo-source'),'female-2');
  assert.equal(await p.inputValue('#outfit-card-name'),'다시 만난 봄');
  assert.equal((await print()).top,'top-mint');
  await close();
  const after=(await profile()).value;
  assert.equal(after.body,'male');assert.deepEqual(after.equipped,before.value.equipped);
  assert.deepEqual(after.owned,before.value.owned);
  assert.deepEqual(after.partner.looks[1].dyes,saved.look.dyes);
  assert.deepEqual(await list(),[retake]);assert.deepEqual(errors,[]);
  console.log('PASS private pose-only update, revision checks, region PNG, owned opposite-model try-on and saved slot.');
 }finally{await browser?.close();app.closeAllConnections();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
