const {chromium}=require('playwright');
const {mkdtempSync,rmSync}=require('node:fs');
const assert=require('node:assert/strict');
const dir=mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'admin-test-'));
const path=dir+'/game.sqlite';
(async()=>{
 const {openDatabase}=await import('../server/database.mjs');
 const {adminApp}=await import('../server/admin.mjs');
 const db=openDatabase(path);
 const {metric}=await import('../server/analytics.mjs');
 const today=Math.floor(Date.now()/86400000);
 metric(db,'fixture',today,{event:'pulse',region:'KR'});
 metric(db,'fixture',today,{event:'count',kind:'lost',label:'101'});
 db.exec("INSERT INTO players(id,identity) VALUES('abc','fixture')");db.close();
 const token=crypto.randomUUID();
 const browser=await chromium.launch();
 try{
  for(const readOnly of [true,false]){
   const server=adminApp({token,path,dir,readOnly});
   await new Promise(r=>server.listen(0,'127.0.0.1',r));
   const url='http://127.0.0.1:'+server.address().port;
   const p=await browser.newPage({viewport:{width:360,height:780}});
   try{
    p.setDefaultTimeout(6000);
    await p.goto(url);
    await p.fill('#key',token);await p.click('#login button');
    await p.waitForSelector('button[aria-label="스테이지 25 · 1"]');
    assert.equal(await p.locator('.plot').count(),3);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await p.click('text=계정·재화');await p.waitForSelector('td:text("abc")');
    assert.equal(await p.isVisible('#manage'),!readOnly);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const post=async value=>fetch(url+'/ops',{method:'POST',body:JSON.stringify({action:'adjust',target:'abc',reason:'fixture',amount:1,ref:crypto.randomUUID()}),headers:{origin:url,authorization:'Bearer '+value,'content-type':'application/json'}});
    assert.equal((await post('wrong')).status,403);
    if(readOnly)assert.equal((await post(token)).status,403);
    else{
     p.on('dialog',d=>d.accept());
     await p.fill('[name=target]','abc');await p.fill('[name=amount]','5');await p.fill('[name=reason]','fixture');
     await p.click('#edit button');await p.waitForSelector('text=작업을 기록했습니다.');
     assert.equal(await p.locator('table').first().locator('td').nth(3).textContent(),'5');
     await p.selectOption('#edit [name=action]','mail');
     await p.fill('[name=target]','abc');await p.fill('[name=amount]','2');await p.fill('[name=reason]','trial');
     await p.fill('[name=ko]','환영 선물');await p.fill('[name=en]','Welcome');
     await Promise.all([p.waitForResponse(r=>r.url()===url+'/ops'&&r.request().method()==='POST'),p.click('#edit button')]);
     await p.click('text=공지·신고');await p.waitForSelector('td:text("환영 선물")');
     assert(await p.isVisible('td:text("대기")'));
    }
   }finally{await p.close();server.close();}
  }
  console.log('Admin isolation, read-only and write permissions, transaction and mobile layout PASS');
 }finally{await browser.close();rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
