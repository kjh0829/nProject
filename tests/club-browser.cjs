const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:37920';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off'}});
 await new Promise(resolve=>app.listen(37920,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
 try{
  const p=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true,locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultTimeout(7000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url());});
  p.on('dialog',d=>d.accept());
  const capture=async name=>{
   await p.waitForTimeout(500);
   if(process.env.RUNWAY_SHOTS)await p.screenshot({path:join(process.env.RUNWAY_SHOTS,name+'.png')});
  };
  const check=async name=>{
   await capture(name);
   for(const [width,height] of [[320,568],[375,812],[430,932],[667,315]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(140);
    if(name==='home'){
     if(width!==375)await capture('home-'+width);
     const aligned=await p.evaluate(()=>Math.abs(document.querySelector('#star-open').getBoundingClientRect().top-document.querySelector('#open-club').getBoundingClientRect().top)<2);
     assert(aligned,'club and events share a row '+width);
    }
    if(name==='buy'){
     const visible=await p.evaluate(()=>[...document.querySelectorAll('dialog footer button')].every(b=>{
      const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;
     }));
     assert(visible,'dialog controls '+width);
    }
    const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    if(overflow>0)await capture('overflow-'+name);
    assert(overflow<=1,name+' '+width+' overflow '+overflow);
   }
   await p.setViewportSize({width:375,height:812});
  };
  const tap=name=>p.getByRole('button',{name,exact:true}).first().tap();
  const tab=async(name,title,id)=>{
   await p.getByRole('link',{name,exact:true}).tap();
   await p.getByText(title,{exact:false}).first().waitFor();
   await check(id);
  };
  await p.goto(origin);
  await p.fill('#user','실험모델');await p.fill('#pass','trial-12345');
  await p.tap('[value=register]');await p.waitForSelector('#open-club');
  await check('home');
  await p.tap('#open-club');
  await p.waitForSelector('.hero canvas');
  await check('growth');
  await tab('상점','이번 주 ·','store');
  await p.locator('.tile button').first().tap();
  await p.waitForSelector('dialog[open]');await check('buy');
  await p.tap('#cancel');
  await tab('계정','최근 로그인','account');
  await tap('닉네임 변경');
  await p.fill('#fields input','보라별');await p.tap('footer .solid');
  await p.getByText('보라별',{exact:true}).waitFor();
  await tap('복구 코드 발급');await p.fill('#fields input','trial-12345');await p.tap('footer .solid');
  const code=await p.locator('code').textContent();assert.equal(code.length,36);
  await p.tap('#cancel');
  await tab('광장','주간 런웨이','social');
  await tap('코디 공개');await p.tap('footer .solid');await tap('대표 코디 출품');
  await p.getByText('출품 취소').waitFor();
  await tab('운영','운영 대시보드','manage');
  await p.locator('summary').first().tap();
  await tap('포인트 조정');
  await p.fill('#fields input[type=number]','125');
  await p.fill('#fields input[type=text]','모바일 확인');
  await p.tap('footer .solid');
  await p.waitForFunction(()=>document.querySelector('#funds').innerText.includes('235 P'));
  await p.getByRole('link',{name:'상점',exact:true}).tap();await p.waitForSelector('.tile button');
  await p.locator('.tile button').first().tap();await p.tap('footer .solid');
  await p.waitForFunction(()=>!document.querySelector('#funds').innerText.includes('235 P'));
  await p.getByRole('link',{name:'계정',exact:true}).tap();await tap('전체 로그아웃');await p.tap('footer .solid');
  await p.waitForSelector('#switch');
  await p.goto(origin+'/club#manage');
  await p.tap('#switch');await p.fill('#user','실험모델');await p.fill('#pass','updated-1234');await p.fill('#code',code);
  await p.tap('button[value=reset]');await p.waitForSelector('button[value=login]');
  await p.fill('#pass','updated-1234');await p.tap('[value=login]');
  await p.getByText('운영 대시보드').waitFor();assert.deepEqual(errors,[]);
  console.log('Mobile club screens, nickname, recovery, publish, voting entry, management, purchase PASS');
 }finally{await browser.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
