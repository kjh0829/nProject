// Isolated browser saves only. A comparison build is optional locally.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const out=process.env.UI_OUTPUT||'test-results/mobile-ui';
const current=process.env.AVATAR_BASE_URL||'http://127.0.0.1:3891/';
const previous=process.env.UI_PREVIOUS_URL;
const sizes=[[360,640],[390,844]];
const errors=[],report=[];
fs.mkdirSync(out,{recursive:true});

// Validate the current UI independently of visual differences. A redesign may
// change every pixel, but must not hide an action or clip a localized label.
function audit({touch,labels,contrast}){
 const failures=[];
 const root=document.documentElement;
 if(root.scrollWidth>innerWidth+1||root.scrollHeight>innerHeight+1)failures.push('page overflow');
 const targets=[];
 for(const selector of touch){
  const nodes=document.querySelectorAll(selector);
  if(!nodes.length)failures.push('missing '+selector);
  for(const el of nodes){
   const r=el.getBoundingClientRect();
   const center=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   if(r.width<43.9||r.height<43.9||r.left<-.5||r.top<-.5||r.right>innerWidth+.5||
      r.bottom>innerHeight+.5||!el.contains(center))
    failures.push('tap '+selector+' '+[r.x,r.y,r.width,r.height].map(Math.round));
   if(!el.innerText.trim()&&!el.getAttribute('aria-label'))failures.push('unnamed '+selector);
   for(const other of targets){
    if(Math.min(r.right,other.right)>Math.max(r.x,other.x)+1&&
       Math.min(r.bottom,other.bottom)>Math.max(r.y,other.y)+1)failures.push('overlap '+selector);
   }
   targets.push(r);
  }
 }
 for(const selector of labels){
  const all=document.querySelectorAll(selector);
  if(!all.length)failures.push('missing '+selector);
  for(const el of all){
   const r=el.getBoundingClientRect();
   if(!el.innerText.trim()||!r.width||r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
      (el.clientWidth&&el.scrollWidth>el.clientWidth+1)||(el.clientHeight&&el.scrollHeight>el.clientHeight+1))
    failures.push('label '+selector+' '+el.innerText);
   for(let parent=el.parentElement;parent;parent=parent.parentElement){
    const css=getComputedStyle(parent),box=parent.getBoundingClientRect();
    if((css.overflowX!=='visible'&&(r.left<box.left-1||r.right>box.right+1))||
       (css.overflowY!=='visible'&&(r.top<box.top-1||r.bottom>box.bottom+1))){
     failures.push('clipped '+selector+' by '+(parent.id||parent.className));break;
    }
   }
  }
 }
 const luminance=css=>{
  const values=css.match(/[\d.]+/g).map(Number);
  if(values.length!==3)throw Error('Expected opaque RGB, got '+css);
  const [r,g,b]=values.map(x=>x/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
 };
 const ratios={};
 for(const selector of contrast){
  const el=document.querySelector(selector);
  if(!el||!el.offsetHeight){failures.push('missing contrast target '+selector);continue;}
  const css=getComputedStyle(el);
  const [dark,light]=[luminance(css.color),luminance(css.backgroundColor)].sort((a,b)=>a-b);
  const ratio=(light+.05)/(dark+.05);
  ratios[selector]=ratio.toFixed(2);
  if(ratio<4.5)failures.push('low contrast '+selector+' '+ratio);
 }
 return {failures,ratios};
}
async function capture(browser,url,side,lang,width,height){
 const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,locale:lang,
  deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block',timezoneId:'UTC'});
 page.setDefaultTimeout(30000);
 const tag=lang+'-'+width;
 const shots={};
 if(side==='after')page.on('pageerror',e=>errors.push(tag+' '+e.message));
 const ready=async selector=>page.waitForSelector(selector);
 async function snap(name,touch,labels,contrast=[]){
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  const file=side+'-'+tag+'-'+name+'.png';
  shots[name]=file;
  await page.screenshot({path:path.join(out,file),animations:'disabled'});
  if(side==='before')return;
  const {failures,ratios}=await page.evaluate(audit,{touch,labels,contrast});
  errors.push(...failures.map(f=>tag+' '+name+' '+f));
  console.log(tag,name,ratios,failures);
 }
 try{
  await page.addInitScript(()=>{Date.now=()=>Date.parse('2026-12-31T12:30:00Z');});
  const base=new URL(url);
  base.searchParams.set('lang',lang);
  const visit=async route=>{base.hash=route;await page.goto(base.href);};
  await visit('home');
  await ready('[data-home-avatar] canvas');
  await ready('.quest-list');
  await snap('home',['#first-open','.play-mode-card','a.quest-row'],['.quest-timer','.quest-goal strong','.quest-goal small','.quest-pay','.play-mode-card small']);
  await page.click('#first-open');
  await ready('#first-art canvas');
  if(side==='after')await page.waitForFunction(()=>document.querySelectorAll('#first-hair canvas').length===3);
  await snap('first',['#first-hair button','#first-save','#first-play'],['#first-state','#first-title']);
  await page.click('[aria-controls=first-skin]');
  if(side==='after'){
   assert(await page.locator('#first-skin button').evaluateAll(nodes=>nodes.length>=6&&nodes.every(b=>b.ariaLabel&&getComputedStyle(b,'::before').backgroundColor!=='rgba(0, 0, 0, 0)')));
  }
  await page.click('#first-dialog [data-dismiss]');
  await visit('journey');
  await ready('.map-player canvas');
  await snap('map',['#journey-current','#journey-continue','.board-preview'],['#journey-continue']);
  await visit('avatar?view=shop');
  await ready('#avatar-stage canvas');
  await ready('[data-avatar-item=top-night] canvas');
  await snap('shop',['#avatar .avatar-title-row .model-picker button','#runway-day','.rack-designs button','.fitting-tools button','#avatar-preview-label','#avatar-zoom','#favorite-filter','#avatar-slots button','#filter-toggle'],
   ['.fitting-tools button','#avatar-owned-count','#avatar-slots [aria-pressed=true] span','.garment:nth-child(-n+3) .avatar-item small']);
  if(side==='after'){
   assert.equal(await page.locator('#avatar-slots button').count(),6);
   assert.equal(await page.locator('#avatar-slots').evaluate(el=>new Set([...el.children].map(b=>b.offsetTop)).size),1);
   assert(await page.locator('#avatar-availability').isHidden());
   assert(await page.locator('.avatar-wallet strong').isHidden());
   if(width===360)assert(await page.locator('.avatar-room').evaluate(el=>el.offsetHeight>=230));
  }
  await page.click('[data-avatar-item=top-night]');
  await ready('#avatar-stage.detail canvas');
  await ready('#avatar-go');
  await snap('short',['#avatar-item-name button','#avatar-go','#avatar-undo','#avatar-before','#avatar-preview-cancel'],['#avatar-go','#avatar-item-description'],['#avatar-go']);
  if(side==='after'){
   const balance=parseInt(await page.innerText('[data-avatar-balance]'));
   const price=parseInt(await page.innerText('[data-avatar-item=top-night] small'));
   assert((await page.innerText('#avatar-item-description')).includes((price-balance)+' P'));
   await page.click('#avatar-go');
   await ready('#earn-dialog[open] .earn-option[href*="quest="]');
   await page.keyboard.press('Escape');
  }
  await visit('challenge?quest=3');
  await ready('.puzzle-tile');
  await snap('quest',['#puzzle-hint','#puzzle-undo'],['#puzzle-title','#puzzle-mission','.puzzle-guide span'],['#puzzle-mission']);
  // Exercise the same legal moves in both builds. Use the browser's own engine.
  await visit('challenge?journey=1');
  await ready('.puzzle-tile');
  async function move(pair){
   for(const i of pair)await page.click('[data-puzzle-index="'+i+'"]');
   await page.waitForFunction(()=>!document.querySelector('#puzzle-hint').disabled||!document.querySelector('#puzzle-result').hidden);
  }
  for(let turn=0;turn<12&&!await page.isVisible('#puzzle-result');turn++){
   await move(await page.evaluate(async()=>{
    const {bestHint}=await import('./puzzle-core.mjs');
    return bestHint(JSON.parse(localStorage.getItem('teum-journey-v1')).slots[1].state).pair;
   }));
  }
  await ready('.puzzle-finale[open] #result-player canvas');
  await ready('.avatar-reward-offer canvas');
  await snap('clear',['#puzzle-next'],['#puzzle-result-title','#puzzle-next','.avatar-reward-offer small']);
  const pair=await page.evaluate(async()=>{
   const {createClassicJourneyPuzzle,legalMoves,applyMove}=await import('./puzzle-core.mjs');
   let state=createClassicJourneyPuzzle(16),last;
   while(state.status==='playing'){
    const turns=legalMoves(state.board).map(pair=>({pair,next:applyMove(state,...pair).state}));
    turns.sort((a,b)=>a.next.collected-b.next.collected||a.next.cleared-b.next.cleared||a.next.missionCount-b.next.missionCount);
    last={state,pair:turns[0].pair};state=turns[0].next;
   }
   const records=Object.fromEntries(Array.from({length:15},(_,i)=>[i+1,{stars:1,score:300,moves:8}]));
   localStorage.setItem('teum-journey-v1',JSON.stringify({version:1,records,slots:{16:{state:last.state,undo:null,restart:null}}}));
   return last.pair;
  });
  await visit('challenge?journey=16');
  await ready('.puzzle-tile:enabled');
  await move(pair);
  await ready('.puzzle-finale[open] #result-player canvas');
  const short='#puzzle-result-objectives li[data-complete=false] strong';
  await snap('fail',['#puzzle-result-undo','#puzzle-retry'],['#puzzle-result-title',short],[short]);
  if(side==='after')assert.match(await page.innerText('#puzzle-result-title'),lang==='ko'?/번개 1개 부족/:/Lightning.*1/);
  return shots;
 }finally{await page.close();}
}

// Report the amount of change for review, not a brittle pass/fail threshold.
async function changedPixels(page,files){
 return page.evaluate(async urls=>{
  const images=await Promise.all(urls.map(async src=>{
   const image=new Image();image.src=src;await image.decode();
   const canvas=document.createElement('canvas');
   canvas.width=image.width;canvas.height=image.height;
   const ctx=canvas.getContext('2d');
   ctx.drawImage(image,0,0);
   return ctx.getImageData(0,0,image.width,image.height).data;
  }));
  const [a,b]=images;
  if(a.length!==b.length)throw Error('Different screenshot sizes');
  let changed=0;
  for(let i=0;i<a.length;i+=4){
   if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>12)changed++;
  }
  return (changed*400/a.length).toFixed(1)+'%';
 },files.map(f=>'data:image/png;base64,'+fs.readFileSync(path.join(out,f),'base64')));
}

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 try{
  await require("./button-flow.cjs")(browser,current,out);
  await require("./goal-flow.cjs")(browser,current,out);
  await require("./guardian-flow.cjs")(browser,current,out);
  const comparison=previous?await browser.newPage():null;
  for(const [w,h] of sizes)for(const lang of ['ko','en']){
   const after=await capture(browser,current,'after',lang,w,h);
   const before=previous?await capture(browser,previous,'before',lang,w,h):{};
   for(const name of Object.keys(after)){
    const diff=previous?' · '+await changedPixels(comparison,[before[name],after[name]])+' changed':'';
    report.push('<section><h2>'+lang+' · '+w+' × '+h+' · '+name+diff+'</h2>'+
      [before[name],after[name]].filter(Boolean).map(file=>'<figure><figcaption>'+file.split('-')[0]+'</figcaption><img src="'+file+'"></figure>').join('')+'</section>');
   }
  }
 }finally{
  await browser.close();
  fs.writeFileSync(path.join(out,'index.html'),'<!doctype html><meta charset="utf-8"><title>Runway Pop UI</title><style>body{font:16px system-ui;text-align:center;background:#f9f3ee}figure{display:inline-grid;margin:8px}figcaption{margin:6px}section{break-after:page}</style>'+report.join('\n'));
 }
 assert.deepEqual(errors,[]);
 console.log('Mobile UI and visual comparison checks passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
