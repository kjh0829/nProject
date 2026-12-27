// Use isolated profiles and legal turns for both the short rack and the boss.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/';
const snap=async (p,id)=>{
 if(process.env.RUNWAY_SHOTS)await p.screenshot({path:process.env.RUNWAY_SHOTS+'/'+id+'.png'});
};
(async()=>{
 const {applyMove,createCampaignPuzzle,createScorePuzzle,bestHint,configFor}=await import('../docs/puzzle-core.mjs');
 const browser=await chromium.launch({headless:true});
 const errors=[];
 const open=async(width,height,options={})=>{
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,...options});
  p.on('pageerror',err=>errors.push(err.message));
  return p;
 };
 try{
  for(const [width,height,lang] of [[320,568,'en'],[360,640,'ko'],[390,844,'ko']]){
   const p=await open(width,height);
   await p.goto(base+'?lang='+lang+'#avatar?view=shop');
   await p.waitForSelector('#avatar-stage canvas');
   await p.tap('[data-avatar-slot=hair]');
   await p.tap('[data-avatar-item=hair-milktea]');
   await p.waitForSelector('#avatar-stage [data-item=hair-milktea]',{state:'attached'});
   await p.tap('[data-avatar-slot=top]');
   await p.waitForSelector('[data-avatar-item=top-mint] canvas');
   await snap(p,'rack-'+width);
   const result=await p.evaluate(()=>{
    const box=id=>document.getElementById(id).getBoundingClientRect();
    const item=document.querySelector('[data-avatar-item=top-mint]');
    const r=item.getBoundingClientRect();
    const parts=box('avatar-slots');
    return {visible:parts.top>=item.closest('.avatar-shopping').getBoundingClientRect().top-1&&
      r.top>=parts.bottom-1&&r.bottom<=box('avatar-item-detail').top+1,
      tap:item.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
      width:document.documentElement.scrollWidth};
   });
   assert.deepEqual(result,{visible:true,tap:true,width});
   await p.tap('#avatar-preview-cancel');
   await p.tap('#avatar .model-picker [data-body=male]');
   assert(await p.isHidden('#star-banner'));
   await p.waitForSelector('#avatar-stage canvas[data-body=male]');
   await snap(p,'switch-'+width);
   await p.close();
   console.log(width,'rack clear and no starter acquisition overlay');
  }
  for(const compact of [true,false]){
   const p=await open(390,844);
   const state=createScorePuzzle('visual-bomb-bomb');
   state.board=Array.from({length:36},(_,i)=>({color:((i/6|0)*2+i%6)%5,special:null}));
   state.board[14].special=state.board[15].special='bomb';
   const expected=applyMove(state,14,15);
   assert.equal(expected.frames[0].clear.length,25);
   await p.addInitScript(({state,compact})=>{
    Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>compact?2:8});
    Object.defineProperty(navigator,'deviceMemory',{get:()=>8});
    localStorage.setItem('teum-puzzle-score-v1',JSON.stringify({version:1,best:0,history:[],run:{state,undo:null,restart:null,baseline:0}}));
   },{state,compact});
   await p.goto(base+'#challenge?mode=score');
   await p.waitForSelector('#puzzle-board button:enabled');
   await p.evaluate(()=>{
    const observer=new MutationObserver(()=>{
     const dots=document.querySelectorAll('.puzzle-particle');
     if(!dots.length)return;
     window.sample=Array.from(dots,d=>[d.style.left,d.style.top].join('/'));
     observer.disconnect();
    });
    observer.observe(document.querySelector('.puzzle-fx'),{childList:true});
   });
   for(const i of [14,15])await p.tap('[data-puzzle-index="'+i+'"]');
   await p.waitForFunction(()=>window.sample);
   assert.equal(await p.evaluate(()=>new Set(window.sample).size),compact?16:25);
   await p.waitForFunction(()=>!document.querySelector('#puzzle-hint').disabled);
   assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('teum-puzzle-score-v1')).run.state),expected.state);
   assert.equal(await p.locator('.puzzle-color-beam,.puzzle-energy,.puzzle-laser').count(),0);
   await p.close();
   console.log(compact?'Compact':'Standard','blast coverage and identical engine state');
  }
  let state=createCampaignPuzzle(15);
  const config=configFor(state);
  while(state.missionCount<config.mission.target&&state.status==='playing')state=applyMove(state,...bestHint(state).pair).state;
  assert(state.status==='playing'&&state.collected<config.target);
  for(const lang of ['ko','en']){
   const p=await open(360,640);
   await p.addInitScript(state=>{
    const records=Object.fromEntries(Array.from({length:14},(_,i)=>[i+1,{stars:3,score:430,moves:4}]));
    localStorage.setItem('teum-journey-v1',JSON.stringify({version:1,records,slots:{15:{state,undo:null,restart:null}}}));
   },state);
   await p.goto(base+'?lang='+lang+'#challenge?journey=15');
   await p.waitForSelector('#puzzle-mission.defeated');
   const text=await p.innerText('#puzzle-mission');
   assert(text.includes(String(config.target-state.collected))&&text.includes(lang==='en'?'left':'개 더'),text);
   assert(!(await p.locator('#puzzle-mission.enraged').count()));
   assert.equal(await p.locator('#puzzle-mission').evaluate(el=>getComputedStyle(el,'::after').content),'none');
   await snap(p,'boss-'+lang);
   await p.close();
  }
  assert.deepEqual(errors,[]);
  console.log('Restored defeated guardian shows outstanding objective in both languages');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
