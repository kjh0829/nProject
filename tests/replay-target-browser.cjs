// Two legal solutions to stage 145 from the individual record audit.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {join}=require('node:path');
const {chromium,webkit}=require('playwright');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const {order}=await import('../docs/campaign.mjs');
 const {createCampaignPuzzle,legalMoves,applyMove}=await import('../docs/puzzle-core.mjs');
 const origin='http://127.0.0.1:29763';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{COMMUNITY:'on',MEMBER_MODE:'fixture',ANALYTICS:'off'}});
 let browser;
 try{
  await new Promise((go,fail)=>app.once('error',fail).listen(29763,'127.0.0.1',go));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const errors=[];
  const make=async()=>{
   const p=await browser.newPage({viewport:{width:390,height:680},hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'ko-KR'});
   p.setDefaultTimeout(30000);
   p.on('pageerror',e=>errors.push(e.message));
   return p;
  };
  const post=async(p,route,data)=>{
   const r=await p.request.post(origin+'/api/'+route,{headers:{origin},data});
   assert(r.ok(),route+' '+r.status());return r.json();
  };
  const profile=async p=>(await (await p.request.get(origin+'/api/profile')).json()).member;
  const a=await make();
  await post(a,'register',{name:'ReplayTester',password:randomUUID()});
  const {owner}=await profile(a);
  const admin=(action,extra={})=>post(a,'club',{owner,action,reason:'개인 재도전 시험',request:randomUUID(),...extra});
  const {name,password}=await admin('tester');
  const p=await make();
  const shot=async name=>{if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,'retry-'+name+'.png')});};
  await post(p,'login',{name,password});
  const player=await profile(p);
  assert(player.testing);
  const stage=145,id=order[stage-1];
  await admin('unlock',{target:player.owner,amount:stage,rev:player.rev});
  const previous=await profile(p);
  const swaps=[[18,19],[38,45],[40,47],[16,17],[10,11],[39,40],[23,24],[52,53],[40,47],[30,37],[22,23],[1,2],[52,53],[46,53]];
  const state={level:id,run:randomUUID(),seed:createCampaignPuzzle(id).seed,score:20650,swaps};
  const first=await post(p,'wallet',{action:'claimAvatarGame',args:[{kind:'journey',state}],owner:player.owner,rev:previous.rev});
  assert(first.ok);assert.equal(first.receipt.amount,80);
  assert.deepEqual(first.records[id],{score:20650,moves:14,stars:3});
  assert.deepEqual(first.replayWeek.ids,[]);
  const route='#challenge?journey='+id+'&retry=1';
  await p.goto(origin+'/?lang=ko'+route);
  const inspect=async(selector,label)=>{
   for(const [width,height] of [[320,568],[360,640],[667,315],[390,680]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(160);
    await shot(label+width);
    const sizes=await p.locator(selector).evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,
     ...[...el.querySelectorAll('#replay-again,#replay-target,#replay-chooser button,#puzzle-retry')].filter(b=>b.offsetWidth).flatMap(b=>[44-b.offsetHeight,44-b.offsetWidth,b.scrollWidth-b.clientWidth])]);
    assert(sizes.every(n=>n<=1),label+' '+width+' '+sizes);
   }
  };
  try{
   await p.tap('#replay-target');
   assert.match(await p.innerText('#replay-chooser'),/20,660점 이상/);
   assert.match(await p.innerText('#replay-chooser'),/13수 이내/);
   assert.match(await p.innerText('#replay-chooser'),/첫 경신/);
   await inspect('#replay-chooser','pick');
   await p.tap('#replay-chooser [data-metric=score]');
   await p.waitForSelector('#replay-chooser',{state:'detached'});
   assert.match(await p.innerText('#replay-target'),/20,660/);
   await inspect('#challenge .puzzle-top','board');
   const play=async(pairs,won=true)=>{
    for(const pair of pairs){
     await p.waitForSelector('#puzzle-hint:enabled');
     await p.evaluate(pair=>pair.forEach(i=>document.getElementById('puzzle-board').children[i].click()),pair);
    }
    await p.waitForSelector(won?'.round-sheet[open] #round-payment[data-status=paid]':'.round-sheet[open] #puzzle-retry');
   };
   const replay=[[18,19],[38,45],[40,47],[16,17],[11,18],[33,34],[17,24],[2,9],[24,25],[16,23],[47,54]];
   await play(replay);
   assert.match(await p.innerText('#round-score'),/3수 단축/);
   assert.doesNotMatch(await p.innerText('#round-score'),/1점$/);
   assert.match(await p.innerText('#round-payment'),/완주 미션 \+1/);
   const saved=await profile(p);
   assert.deepEqual(saved.records[id],{score:20650,moves:11,stars:3});
   assert.deepEqual(saved.replayWeek.ids,[id]);
   assert.equal(saved.value.claims['journey:'+id].amount,80);
   assert.deepEqual((await profile(a)).replayWeek.ids,[]);
   assert.match(await p.innerText('#puzzle-next'),/146/);
   await p.waitForSelector('#result-player canvas');
   await inspect('.round-sheet[open]','won');
   await p.tap('.round-details summary');
   await p.waitForSelector('#puzzle-best.replay-comparison:visible');
   const details=await p.innerText('#puzzle-best');
   assert.match(details,/20,650/);assert.match(details,/14수/);
   assert.match(details,/17,010/);assert.match(details,/11수/);
   assert.match(details,/목표까지 3,650점/);
   await shot('details');
   await p.tap('.round-details summary');
   await p.tap('#replay-again');
   assert.match(await p.innerText('#replay-chooser'),/반영 완료/);
   assert.match(await p.innerText('#replay-chooser'),/10수 이내/);
   await p.tap('#replay-chooser [data-metric=moves]');
   await p.waitForSelector('#puzzle-hint:enabled');
   await p.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.runwayDialog);
   assert.match(await p.innerText('#replay-target'),/10수 이내/);
   await p.tap('#replay-target');
   await p.tap('#replay-chooser [data-metric=practice]');
   assert.match(await p.innerText('#replay-target'),/개인 연습/);
   await p.goto(origin+'/?lang=en'+route);
   await p.tap('#replay-target');
   assert.match(await p.innerText('#replay-chooser'),/Counted this week/);
   await inspect('#replay-chooser','en');
   // Give this isolated tester access to the finale. Only an actual win
   // should change the result link from a stage number to the home goal.
   await admin('unlock',{target:player.owner,amount:order.length,rev:(await profile(p)).rev});
   await p.goto(origin+'/?lang=ko#challenge?journey='+order.at(-1));
   await play([[21,22],[37,45],[12,20],[52,53],[11,12],[53,61],[34,42],[12,13],[37,45],[39,47],[32,33],[44,52]]);
   assert.equal(await p.getAttribute('#puzzle-next','href'),'#play?style=regions');
   await p.goto(origin+'/?lang=en'+route);
   await play(replay);
   assert.equal(await p.getAttribute('#puzzle-next','href'),'#play?style=regions');
   assert.match(await p.innerText('#replay-pocket'),/Counted this week/);
   assert.doesNotMatch(await p.innerText('#round-payment'),/Mission \+1/);
   await inspect('.round-sheet[open]','complete');
   const completed=await profile(p);
   await p.tap('#puzzle-retry');
   const pairs=[];
   let attempt=createCampaignPuzzle(id);
   while(attempt.status==='playing'){
    const pair=legalMoves(attempt.board)[0];
    pairs.push(pair);
    attempt=applyMove(attempt,...pair).state;
   }
   assert.equal(attempt.status,'lost');
   await play(pairs,false);
   await p.tap('.round-details summary');
   await p.waitForSelector('#puzzle-best.replay-comparison:visible');
   assert.match(await p.innerText('#puzzle-best'),/personal records unchanged/);
   assert.deepEqual((await profile(p)).records[id],completed.records[id]);
   assert.equal(await p.locator('#replay-pocket').count(),0);
   await shot('lost');
   assert.deepEqual(errors,[]);
   console.log('PASS stage 145, −3 moves vs lower score, practice, week, 156th clear, replay loss, 320–667 KO/EN');
  }catch(error){console.error(p.url(),errors);await shot('fail');throw error;}
 }finally{await browser?.close();app.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
