const assert=require('node:assert/strict');
const fs=require('node:fs');
const engines=require('playwright');
const engine=process.env.AVATAR_BROWSER||'chromium';
const base=new URL(process.env.AVATAR_BASE_URL||'http://127.0.0.1:8000/');
const keys=['teum-avatar-v1','teum-journey-v1','teum-puzzle-score-v1','teum-profile-v1',
 'teum-quest-v1-1','teum-quest-v1-2','teum-quest-v1-3'];
const saves=p=>p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),keys);
const errors=[];
async function open(browser,width,lang){
 const p=await browser.newPage({viewport:{width,height:720},isMobile:true,hasTouch:true,reducedMotion:'reduce',acceptDownloads:true});
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(15000);
 const url=new URL(base);
 url.hash='home';url.searchParams.set('lang',lang);
 await p.goto(url.href);
 await p.waitForSelector('#backup-open[data-state=saved]',{state:'attached'});
 await p.evaluate(()=>localStorage.setItem('unrelated','private-'+document.documentElement.lang));
 await p.click('header .profile-link');
 await p.waitForSelector('#pass-name');
 return p;
}
const upload=async(p,contents)=>{
 const [chooser]=await Promise.all([p.waitForEvent('filechooser'),p.click('#backup-import')]);
 await chooser.setFiles({name:'alchankki.json',mimeType:'application/json',buffer:Buffer.from(contents)});
};
async function check(p,lang){
 await p.waitForSelector('#backup-dialog[open]');
 assert(await p.evaluate(()=>{
  const d=document.querySelector('#backup-dialog');
  return document.documentElement.scrollWidth<=innerWidth&&d.scrollWidth<=d.clientWidth;
 }));
 if(lang==='en')assert.doesNotMatch(await p.innerText('#backup-dialog'),/[가-힣]/);
}
async function apply(p){
 const previous=await p.evaluate(()=>localStorage.getItem('teum-restore-epoch-v1'));
 await p.click('#backup-confirm');
 await p.waitForSelector('#backup-review',{state:'hidden'});
 assert.notEqual(await p.evaluate(()=>localStorage.getItem('teum-restore-epoch-v1')),previous);
 await p.waitForSelector('#backup-dialog[open] #backup-message:not([hidden])');
 assert.match(await p.innerText('#backup-message'),/restored|복원했어요/);
}
(async()=>{
 const b=await engines[engine].launch({headless:true});
 try{
  const p=await open(b,360,'ko');
  await p.click('#pass-name');await p.fill('#pass-input','Nova');
  await p.click('#pass-edit [type=submit]');
  await p.waitForSelector('#pass-edit',{state:'hidden'});
  await p.click('#open-settings');
  await p.click('#backup-open');
  await p.waitForSelector('[data-copy=previous]');
  await check(p,'ko');
  const original=await saves(p);
  await p.click('[data-copy=previous]');
  await p.waitForSelector('#backup-review');await check(p,'ko');
  await p.click('#backup-cancel');
  assert.deepEqual(await saves(p),original);
  const [download]=await Promise.all([p.waitForEvent('download'),p.click('#backup-export')]);
  const contents=fs.readFileSync(await download.path(),'utf8');
  const file=JSON.parse(contents);
  assert.deepEqual(file.slots,original);
  assert(!contents.includes('private-ko'));
  await p.close();

  const q=await open(b,320,'en');
  // Keep a different free-play board in memory before importing.
  await q.click('header nav a[href="#home"]');await q.click('#home [data-menu-score-action]');
  await q.waitForSelector('.puzzle-tile');
  await q.click('#puzzle-settings summary');
  await q.click('#play-menu a[href="#read?profile=1"]');
  const initial=await saves(q);
  const oldSeed=JSON.parse(initial['teum-puzzle-score-v1']).run.state.seed;
  await q.click('#open-settings');await q.click('#backup-open');await check(q,'en');
  await upload(q,JSON.stringify({...file,checksum:'bad'}));
  await q.waitForSelector('#backup-message:not([hidden])');
  assert(await q.locator('#backup-review').isHidden());
  assert.deepEqual(await saves(q),initial);
  await upload(q,contents);await q.waitForSelector('#backup-review');
  await check(q,'en');
  assert.match(await q.innerText('#backup-review'),/Nova/);
  // An edit from another tab must invalidate the comparison, even if the
  // replacement file is still valid.
  await q.evaluate(()=>localStorage.setItem('teum-profile-v1',JSON.stringify({version:1,nickname:'Changed',title:null,chain:0,turnBest:0})));
  const changed=await saves(q);
  await q.click('#backup-confirm');
  await q.waitForFunction(()=>document.querySelector('#backup-message').textContent.includes('compare again'));
  assert.deepEqual(await saves(q),changed);
  await q.click('#backup-cancel');
  await upload(q,contents);await q.waitForSelector('#backup-review');
  await apply(q);await check(q,'en');
  assert.deepEqual(await saves(q),original);
  assert.equal(JSON.parse((await saves(q))['teum-profile-v1']).nickname,'Nova');
  assert.equal(await q.evaluate(()=>localStorage.getItem('unrelated')),'private-en');
  await q.click('#backup-close');
  await q.click('#open-pass');assert.equal(await q.innerText('#pass-name strong'),'Nova');
  await q.click('header nav a[href="#home"]');await q.click('#home [data-menu-score-action]');
  await q.waitForSelector('.puzzle-tile');
  assert.notEqual(JSON.parse((await saves(q))['teum-puzzle-score-v1']).run.state.seed,oldSeed);
  await q.click('#puzzle-settings summary');
  await q.click('#play-menu a[href="#read?profile=1"]');await q.click('#open-settings');await q.click('#backup-open');
  await q.click('[data-copy=undo]');await apply(q);
  assert.deepEqual(await saves(q),changed);
  await q.click('#backup-close');
  await q.click('#open-pass');await q.waitForSelector('#pass-name');assert.equal(await q.innerText('#pass-name strong'),'Changed');await q.reload();await q.waitForSelector('#pass-name');
  assert.deepEqual(await saves(q),changed);
  assert.equal(await q.textContent('#pass-name strong'),'Changed');
  await q.close();
  const r=await open(b,390,'ko');
  await r.evaluate(()=>localStorage.setItem('teum-profile-v1','{invalid'));
  await r.reload();
  await r.click('#open-settings');await r.waitForSelector('#backup-open[data-state=damaged]');
  await r.click('#backup-open');await check(r,'ko');
  assert(await r.locator('#backup-export').isDisabled());
  await r.click('[data-copy=latest]');await apply(r);
  assert.equal((await saves(r))['teum-profile-v1'],null);
  assert.equal(await r.locator('[data-copy=undo]').count(),0);
  assert.deepEqual(errors,[]);
  console.log(engine,'automatic recovery, file download, browser transfer, invalid checksum, stale preview, undo and private storage preservation PASS');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
