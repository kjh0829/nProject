const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const origin='http://127.0.0.1:27920';
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off'}});
 await new Promise(resolve=>app.listen(27920,'127.0.0.1',resolve));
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
   for(const [width,height] of [[320,568],[360,640],[375,812],[390,844],[430,932],[667,315]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(140);
    if(['home','play'].includes(name)){
     const issues=await p.evaluate(name=>{
      const selector=name==='home'?'#home-prize,.play-mode-grid>a':'.rp-games>*';
      const bad=[];
      if(document.documentElement.scrollHeight>innerHeight+1)bad.push('overflow');
      const el=[...document.querySelectorAll(selector+', #rp-dock a')].filter(el=>el.offsetWidth);
      if(el.length!==(name==='home'?8:10))bad.push('missing buttons');
      for(const b of el){
       const r=b.getBoundingClientRect();
       if(r.y<0||r.bottom>innerHeight||r.width<42||r.height<44||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(b.innerText);
      }
      return bad;
     },name);
     assert.deepEqual(issues,[],name+' '+width+' '+issues.join(','));
    }
    if(name==='buy'){
     const visible=await p.evaluate(()=>[...document.querySelectorAll('#hub dialog footer button')].every(b=>{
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
  const dock=label=>p.locator('#rp-dock').getByRole('link',{name:label,exact:true}).tap();
  const hub=label=>p.locator('#hub nav').getByRole('link',{name:label,exact:true}).tap();
  const mine=async name=>{await dock('마이');await p.locator('#rp-profile').getByText(name).tap()};
  await p.goto(origin);
  await p.tap('#open-register');
  await p.fill('#user','실험모델');await p.fill('#pass','trial-12345');
  await p.tap('[value=register]');await p.tap('#join-accept');await p.waitForSelector('#rp-gift');
  await check('home');
  await dock('플레이');await p.waitForSelector('#play');await check('play');
  await p.tap('#play [data-art=quest]');await p.waitForSelector('#quest-dialog[open] a[data-quest]');
  await p.tap('#quest-dialog button');
  await p.waitForURL('**/#play');
  await dock('꾸미기');await p.tap('#runway-day');await p.waitForSelector('#dress-code[open]');
  await p.evaluate(()=>document.querySelector('#dress-code').close());
  await p.tap('#rp-gift');await p.waitForSelector('#hub .reward-top');await check('rewards');
  await hub('수집');await p.getByRole('heading',{name:'수집 보상 · 남녀 합산',exact:true}).waitFor();
  await mine('계정·보안');await p.getByText('최근 로그인').waitFor();await check('account');
  await tap('닉네임 변경');
  await p.fill('#fields input','보라별');await p.tap('footer .solid');
  await p.getByText('보라별',{exact:true}).waitFor();
  await tap('복구 코드 발급');await p.fill('#fields input','trial-12345');await p.tap('footer .solid');
  const code=await p.locator('#hub code').textContent();assert.equal(code.length,36);
  await p.tap('#cancel');
  await dock('광장');await p.getByText('주간 런웨이',{exact:false}).waitFor();await check('social');
  await tap('코디 공개');await p.tap('footer .solid');await tap('대표 코디 출품');await p.waitForSelector('.entry-selected canvas');await tap('이 코디로 출품');
  await p.getByText('출품 취소').waitFor();
  await hub('시즌 대회');await p.getByText('시즌 코디 대회').waitFor();
  await hub('순위');await p.getByText('퍼즐 순위').waitFor();
  await mine('운영실');await p.getByText('운영 대시보드').waitFor();await check('manage');
  await p.locator('#hub summary').first().tap();
  await tap('포인트 조정');await check('buy');
  await p.fill('#fields input[type=number]','125');
  await p.fill('#fields input[type=text]','모바일 확인');
  await p.tap('footer .solid');
  await p.waitForFunction(()=>runway.value.earned===135);
  await dock('꾸미기');await p.tap('[data-avatar-tab=shop]');await p.tap('#sale-link');
  const tile=p.locator('.garment.on-sale .avatar-item').first();
  await tile.waitFor();await check('store');
  const sku=await tile.getAttribute('data-avatar-item');
  const price=await p.evaluate(id=>runway.pricing.list[id],sku);
  assert((await tile.innerText()).includes(price+' P'));
  await tile.tap();await p.tap('#avatar-item-action');
  await p.tap('#wear-confirm');
  await p.waitForFunction(id=>runway.value.owned.includes(id),sku);
  assert.equal(await p.evaluate(()=>runway.value.spent),price);
  await mine('계정·보안');await tap('전체 로그아웃');await p.tap('footer .solid');
  await p.waitForSelector('#switch');
  await p.goto(origin+'/club#manage');
  await p.tap('#switch');await p.fill('#user','실험모델');await p.fill('#pass','updated-1234');await p.fill('#code',code);
  await p.tap('button[value=reset]');await p.waitForSelector('button[value=login]');
  await p.fill('#pass','updated-1234');await p.tap('[value=login]');
  await p.getByText('운영 대시보드').waitFor();assert.deepEqual(errors,[]);
  console.log('Mobile navigation, reward tabs, account, nickname, recovery, publish, voting entry, management, purchase PASS');
 }finally{await browser.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
