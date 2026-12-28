const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const options={origin:'http://127.0.0.1',path:':memory:',login:{google:{
  start:state=>'/api/callback/google?code=fixture&state='+state,
  exchange:async code=>'fixture-'+code
 }}};
 const listener=require('node:net').createServer();
 await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 options.origin+=':'+port;
 const app=createApp(options);
 await new Promise(resolve=>app.listen(port,'127.0.0.1',resolve));
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  const url=options.origin+'/?lang=en#read';
  await p.goto(url);
  const action=text=>p.locator('.online button').filter({hasText:text}).first().click();
  const open=()=>p.click('.online summary');
  await open();
  await Promise.all([p.waitForURL('**/#read'),action('Google')]);
  await open();
  await action('Compare');await action('Replace cloud');
  await p.waitForSelector('.online h3');
  await action('Publish outfit');
  await p.waitForSelector('.online button:has-text("Hide outfit")');
  await p.selectOption('#star-region','KR');
  await action('Allow analytics');
  await p.waitForSelector('.online button:has-text("Remove analytics")');
  await action('Season · Style contest');
  await action('Join season');await action('Enter public look');
  await p.waitForSelector('.online button:has-text("You")');
  await action('You');
  await p.waitForSelector('.online .star-model canvas');
  await p.click('.online details summary');
  assert.match(await p.inputValue('.online input[readonly]'),/^AK[123]\./);
  await action('Back');await action('Remove analytics');
  await p.waitForSelector('#star-region');
  assert.equal(await p.evaluate(()=>localStorage.getItem('star-region')),null);
  await action('Friends');
  await p.waitForSelector('.online h3');
  await action('Back');
  await action('Compare');
  p.once('dialog',d=>d.dismiss());
  await action('Replace device');
  assert(await p.isVisible('.online button:has-text("Replace device")'));
  p.once('dialog',d=>d.accept());
  await action('Replace device');
  await p.waitForSelector('.online h3');
  await action('Sign out');await p.waitForSelector('.online button:has-text("Google")');
  assert.deepEqual(errors,[]);
  console.log('Online host, simulated provider, cloud save, publish, visit, restore and sign-out PASS');
 }finally{await browser.close();app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
