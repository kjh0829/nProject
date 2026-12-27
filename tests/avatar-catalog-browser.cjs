const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');

async function inspect(page,test){
 const result={id:test.id,outfit:test.outfit,look:test.look,groups:test.groups,isolate:test.isolate,
  renderers:{},timingMs:{},failures:[]};
 // A failure in one renderer must never suppress the other one.
 for(const renderer of ['svg','canvas']){
  const start=performance.now();
  try{
   const check=await page.evaluate(async({test,renderer})=>{
    const {inspectAvatarCase}=await import('/avatar-qa-render.mjs');
    return inspectAvatarCase(test,renderer);
   },{test,renderer});
   assert.equal(check.id,test.id);
   for(const f of check.failures)result.failures.push({...f,rule:(renderer==='svg'?'':'canvas:')+f.rule});
   result.renderers[renderer]=check.passed===true&&!check.failures.length;
  }catch(error){
   result.renderers[renderer]=false;
   result.failures.push({rule:renderer+':render-error',message:String(error)});
  }
  result.timingMs[renderer]=Math.round(performance.now()-start);
 }
 result.passed=result.renderers.svg&&result.renderers.canvas;
 return result;
}

// Guard the SVG optimization independently of the seam probes. Check every
// channel against the original embedding for a full outfit and both markers.
async function compareReference(page,sample){
 await page.evaluate(async sample=>{
  const {avatarQaPixels}=await import('/avatar-qa-render.mjs');
  for(const slot of [null,'top','bottom']){
   const value={...sample,isolate:slot?sample.outfit[slot]:null};
   const options={waistMarkers:slot};
   const compact=await avatarQaPixels(value,!!slot,options);
   const original=await avatarQaPixels(value,!!slot,{...options,reference:true});
   if(compact.data.length!==original.data.length)throw Error('SVG size changed');
   for(let i=0;i<compact.data.length;i++){
    if(compact.data[i]!==original.data[i])throw Error('SVG mismatch '+sample.id+' '+(slot||'full')+' byte '+i);
   }
  }
 },sample);
}

async function sheet(page,cases,path){
 await page.evaluate(async tests=>{
  const {avatarArt}=await import('/avatar-art.mjs');
  const grid=document.createElement('div');
  grid.style.cssText='display:grid;grid-template-columns:repeat(3,360px);background:#edf4f4';
  for(const test of tests){
   const frame=document.createElement('figure');
   frame.style.cssText='margin:0;height:560px;position:relative';
   const label=document.createElement('figcaption');
   label.textContent=test.id+' · '+test.groups.join(', ');
   label.style.cssText='position:absolute;font:11px sans-serif';
   frame.innerHTML=avatarArt(test.look,{outfit:test.outfit});
   frame.prepend(label);
   grid.append(frame);
  }
  document.body.replaceChildren(grid);
  document.body.style.cssText='margin:0';
 },cases);
 await page.screenshot({path,fullPage:true});
}

(async()=>{
 const {buildAvatarQaPlan,avatarQaRanges}=await import('../docs/avatar-qa.mjs');
 const job=Number(process.env.AVATAR_QA_SHARD??-1);
 let full,cases,total,planHash,index=job,suite='atlas';
 if(process.env.AVATAR_QA_PLAN){
  const {workerPlan}=await import('../scripts/avatar-qa-plan.mjs');
  const manifest=JSON.parse(fs.readFileSync(process.env.AVATAR_QA_PLAN));
  const assignment=workerPlan(manifest,job,process.env.GITHUB_SHA);
  ({full,cases,total,planHash}=assignment);
  ({index,suite}=assignment.shard);
 }else{
  full=buildAvatarQaPlan();
  const ranges=avatarQaRanges(full);
  if(!Number.isInteger(job)||job< -1||job>=ranges.length)throw Error('Invalid QA shard');
  const range=ranges[job]||{start:0,end:full.cases.length};
  cases=full.cases.slice(range.start,range.end);
  total=full.cases.length;
 }
 const dir='test-results/avatar-qa/shard-'+(job<0?'all':job);
 fs.mkdirSync(dir,{recursive:true});
 const started=performance.now();let results=[];
 // CI uploads this directory even on cancellation. An incomplete checkpoint
 // is diagnostic only, including when every pixel check ran but a sheet failed.
 function checkpoint(phase,current=null,rows=results){
  results=rows;
  const report={job,suite,planHash,version:full.version,commit:process.env.GITHUB_SHA||null,shard:index,
   totalPlanned:total,checked:results.length,passed:results.filter(r=>r.passed).length,
   complete:phase==='done',phase,current,elapsedMs:Math.round(performance.now()-started),results};
  fs.writeFileSync(dir+'/results.tmp',JSON.stringify(report));
  fs.renameSync(dir+'/results.tmp',dir+'/results.json');
  if(phase!=='render'||results.length%8===0)console.log(
   `Shard ${index} · ${phase} ${current||''} · ${results.length}/${cases.length} · ${report.elapsedMs} ms`);
 }
 checkpoint('launch');
 const executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
 const b=await chromium.launch({headless:true,...(executablePath?{executablePath,args:['--no-sandbox']}:{})});
 try{
  const page=await b.newPage({viewport:{width:1080,height:900}});
  await page.goto(new URL('/avatar-review/',process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/').href);
  const before=await page.evaluate(()=>JSON.stringify(localStorage));
  if(suite==='studio'){
   results=await require('./avatar-studio-catalog.cjs')(page,cases,checkpoint);
  }else{
   if(index<=0){
    const sample=full.cases.find(c=>c.groups.includes('top-bottom'));
    checkpoint('reference',sample.id);
    await compareReference(page,sample);
   }
   for(const test of cases){
    if(index>=0||results.length%8===0)checkpoint('render',test.id);
    const result=await inspect(page,test);
    results.push(result);
    if(!result.passed)console.error(result.id,JSON.stringify(result.failures));
   }
   for(let offset=0;offset<cases.length;offset+=12){
    const name='sheet-'+(offset/12+1)+'.png';
    checkpoint('sheet',name);
    await sheet(page,cases.slice(offset,offset+12),dir+'/'+name);
   }
  }
  checkpoint('storage');
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),before,'Review tooling wrote personal storage');
 }finally{await b.close();}
 checkpoint('done');
 assert.equal(results.length,cases.length);
 assert(results.every(r=>r.passed),'Wardrobe fitting cases failed; inspect results.json and the matching review case');
 console.log(`${suite} job ${job}: ${results.length}/${total} planned cases PASS`);
})().catch(e=>{console.error(e);process.exitCode=1});
