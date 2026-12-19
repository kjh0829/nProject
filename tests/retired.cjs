const assert=require('node:assert/strict');
const {chromium}=require('playwright');

module.exports=async function retired(routes,key){
 const browser=await chromium.launch();
 try{
  for(const width of [320,390,1200]){
   const p=await browser.newPage({viewport:{width,height:720},hasTouch:width<600,reducedMotion:'reduce'});
   const errors=[],requests=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>requests.push(new URL(r.url()).pathname));
   await p.addInitScript(key=>{
    localStorage.setItem(key,'legacy value');
    const read=Storage.prototype.getItem;
    window.oldValue=()=>read.call(localStorage,key);
    Storage.prototype.getItem=function(name){
     if(name===key)window.readRetiredData=true;
     return read.call(this,name);
    };
   },key);
   for(const route of routes){
    await p.goto('http://127.0.0.1:8000/#'+route);
    await p.waitForSelector('#home [data-menu-journey-action]');
    assert.equal(new URL(p.url()).hash,'#home');
    assert.equal(await p.locator('header nav a').count(),3);
    assert.equal(await p.locator('#'+route.split('?')[0]).count(),0);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&!window.readRetiredData&&window.oldValue()==='legacy value'));
    await p.click('header nav a[href="#avatar"]');
    await p.waitForSelector('#avatar-stage canvas');
    await p.goBack();await p.waitForSelector('#home');
   }
   assert(!requests.some(path=>/\/(cart|meals|meal-solo|story|community|quick-match|lab|hub)\.(mjs|css)$/.test(path)));
   assert.deepEqual(errors,[]);
   await p.close();
  }
  console.log(routes.join(', '),'retired links, no legacy reads, navigation and saves PASS');
 }finally{await browser.close();}
};
