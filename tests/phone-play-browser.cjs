// Exercise the private member UI with a fresh, in-memory account.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:29052';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 let browser;
 try{
  await new Promise((ok,no)=>app.once('error',no).listen(29052,'127.0.0.1',ok));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:393,height:648},locale:'ko-KR',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',dialog=>dialog.accept());
  page.setDefaultTimeout(10000);
  await page.goto(origin+'/?lang=ko');
  await page.tap('#open-register');
  await page.fill('#user','여행회원');
  await page.fill('#pass','test-journey-2026');
  await page.tap('[value=register]');await page.tap('#join-accept');
  await page.waitForFunction(()=>window.runway?.summary?.level>0);
  await page.tap('#rp-dock [href="#play"]');
  await page.waitForSelector('#play-stage:not(:empty)');

  async function audit(view){
   for(const [width,height,zoom=1] of [[393,648],[320,568],[375,540],[667,315],[667,315,1.3],[844,390],[390,844]]){
    await page.setViewportSize({width,height});
    const problems=await page.evaluate(async({view,zoom})=>{
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     const one=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
     const root=one(view==='quest'?'#quest-dialog':'#'+view);
     // Enlarge visible text, including words with an explicit px size. Leave icons alone.
     const enlarged=[];
     if(zoom>1){
      for(const e of root.querySelectorAll('*')){
       if(e.offsetWidth&&Array.from(e.childNodes).some(n=>n.nodeType===3&&n.textContent.trim())){
        enlarged.push([e,e.style.cssText,parseFloat(getComputedStyle(e).fontSize)]);
       }
      }
      for(const [e,,size] of enlarged)e.style.setProperty('font-size',size*zoom+'px','important');
     }
     const bad=[];
     function fits(e){
      if(e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1)bad.push((e.id||e.className||e.tagName)+' scroll');
     }
     function visible(e,tappable=true){
      const r=e.getBoundingClientRect();
      if(!r.width||r.top<0||r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1||
         (tappable&&(r.width<44||r.height<44))||!e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))){
       bad.push((e.id||e.className||e.tagName)+' obscured');
      }
     }
     fits(document.documentElement);
     if(view==='play'){
      const cards=all('#play .rp-games>[data-art]').filter(e=>e.offsetWidth);
      if(cards.length!==5)bad.push('missing games');
      for(const card of cards){visible(card);fits(card)}
     }else if(view==='quest'){
      fits(root);fits(one('#quest-dialog .lobby-tasks'));
      const rows=all('#quest-dialog a[data-quest]');
      if(rows.length!==3)bad.push('missing quests');
      for(const row of rows)visible(row);
      visible(one('#quest-dialog .quest-rule'),false);
      visible(one('#quest-dialog .sheet-head button'));
     }else{
      // The short first route fits. Longer chapters and expanded rewards may scroll.
      fits(one('#journey-map'));fits(one('#journey .map-info'));
      for(const q of ['#journey-region-select','.journey-play','.region-gift summary','#journey-current'])visible(one(q));
      for(const link of all('#rp-dock a'))visible(link);
     }
     for(const [e,css] of enlarged)e.style.cssText=css;
     return bad;
    },{view,zoom});
    assert.deepEqual(problems,[],[view,width,height,zoom,...problems].join(' '));
   }
  }
  await audit('play');
  await page.tap('#play [data-art=quest]');
  await page.waitForSelector('#quest-dialog[open] a[data-quest]');
  await audit('quest');
  await page.tap('#quest-dialog button');
  await page.waitForURL('**#play');
  await page.tap('#play-map');
  await page.waitForSelector('#journey .journey-play');
  await audit('journey');
  await page.setViewportSize({width:667,height:315});
  await page.tap('#journey .region-gift summary');
  await page.waitForSelector('#journey-region-prize');
  await page.tap('#journey .region-gift summary');
  await page.tap('#journey .journey-play');
  await page.waitForSelector('#puzzle-hint:enabled');
  assert.deepEqual(errors,[]);
  console.log('PASS mobile play, hourly quests, first route and stage entry including 130% landscape text');
 }finally{await browser?.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
