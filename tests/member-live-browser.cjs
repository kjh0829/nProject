// Loopback-only live configuration rehearsal. A temporary TLS proxy stands
// in for Caddy. Credentials, certificates and members exist for this test only.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const {randomUUID,X509Certificate}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {mkdtempDisposableSync,readFileSync}=require('node:fs');
const http=require('node:http'),https=require('node:https');

(async()=>{
 const {createApp}=await import('../server/main.mjs');
 const {provision,liveOptions}=await import('../server/live-members.mjs');
 const tmp=mkdtempDisposableSync(join(tmpdir(),'rp-tls-'));
 const listen=server=>new Promise((yes,no)=>server.once('error',no).listen(0,'127.0.0.1',yes));
 const stop=server=>server?.listening?new Promise(done=>server.close(done)):Promise.resolve();
 const certificate=name=>{
  const path=join(tmp.path,name);
  execFileSync('openssl',['req','-x509','-newkey','ec','-pkeyopt','ec_paramgen_curve:prime256v1',
   '-days','1','-nodes','-subj','/CN='+name,'-addext','subjectAltName=IP:127.0.0.1',
   '-keyout',path+'.key','-out',path+'.pem'],{stdio:'ignore'});
  return {cert:readFileSync(path+'.pem'),key:readFileSync(path+'.key')};
 };
 const pin=cert=>new X509Certificate(cert).fingerprint256.replaceAll(':','').toLowerCase();
 let b,proxy,app;
 try{
  const admin=certificate('operator');
  proxy=https.createServer({...certificate('loopback'),ca:admin.cert,requestCert:true,rejectUnauthorized:false},(req,res)=>{
   const headers={...req.headers,'x-forwarded-for':'127.0.0.1'};
   delete headers['x-runway-certificate'];
   if(req.socket.authorized)headers['x-runway-certificate']=pin(req.socket.getPeerCertificate().raw);
   const upstream=http.request({host:'127.0.0.1',port:app.address().port,method:req.method,path:req.url,headers},r=>{
    res.writeHead(r.statusCode,r.headers);r.pipe(res);
   });
   upstream.on('error',()=>res.destroy());
   req.pipe(upstream);
  });
  await listen(proxy);
  const origin='https://127.0.0.1:'+proxy.address().port,path=join(tmp.path,'members.sqlite');
  const password='test-'+randomUUID(),operator=await provision(path,'studio',password);
  const env={NODE_ENV:'production',MEMBER_MODE:'live',TRUST_LOCAL_PROXY:'1',DB_PATH:path,
   ORIGIN:origin,PORT:'3092',MAINTENANCE_FILE:join(tmp.path,'maintenance'),MEMBER_OPERATOR:operator,
   MEMBER_CERT_SHA256:pin(admin.cert),ANALYTICS:'off',COMMUNITY:'on',RELEASE_ID:'f'.repeat(40),
   PUBLIC_OPERATOR:'Fixture',PUBLIC_PRIVACY:'Fixture privacy',PUBLIC_SUPPORT_EMAIL:'contact@example.invalid'};
  app=createApp(liveOptions(env));
  await listen(app);
  b=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const opts={ignoreHTTPSErrors:true,hasTouch:true,isMobile:true,viewport:{width:393,height:648},
   locale:'ko-KR',timezoneId:'Asia/Seoul',reducedMotion:'reduce'};
  const guest=await b.newPage(opts);
  guest.setDefaultTimeout(30000);
  await guest.goto(origin);
  assert.equal((await guest.request.get(origin+'/ops/health')).status(),404);
  assert.equal((await guest.request.post(origin+'/api/login',{headers:{origin,'x-runway-certificate':pin(admin.cert)},data:{name:'studio',password}})).status(),403);
  await guest.tap('#open-register');
  await guest.fill('#user','일반사용자');await guest.fill('#pass','test-'+randomUUID());
  await guest.tap('[value=register]');await guest.tap('#join-accept');
  await guest.tap('#first-skip');
  assert.ok(await guest.evaluate(()=>runway.production&&!runway.admin&&document.documentElement.scrollWidth<=innerWidth));
  await guest.reload();
  assert.equal(await guest.evaluate(()=>runway.name),'일반사용자');
  assert.equal((await guest.request.get(origin+'/api/manage')).status(),403);
  const staff=await b.newPage({...opts,clientCertificates:[{origin,...admin}]});
  staff.setDefaultTimeout(30000);
  await staff.goto(origin+'/admin');
  await staff.fill('#user','studio');await staff.fill('#pass',password);await staff.tap('[value=login]');
  await staff.waitForSelector('#backup');
  assert.equal((await staff.request.get(origin+'/api/admin')).status(),200);
  assert.equal((await staff.request.get(origin+'/api/manage')).status(),200);
  assert.ok((await staff.context().cookies()).some(c=>c.name==='rp_session'&&c.secure&&c.httpOnly));
  await staff.goto(origin+'/#hub?tab=manage');
  await staff.locator('#hub').getByText('운영 대시보드',{exact:true}).waitFor();
  assert.doesNotMatch(await staff.textContent('#hub'),/시험 계정 생성/);
  const offers=staff.locator('#hub summary').filter({hasText:'상점 · 이벤트'});
  if(!await staff.getByRole('button',{name:'전체 회원 선물'}).isVisible())await offers.tap();
  await staff.getByRole('button',{name:'전체 회원 선물'}).tap();
  await staff.locator('dialog input[type=password]').fill(password);
  await staff.locator('dialog input[type=text]').first().fill('시험');
  await staff.locator('dialog input[type=text]').last().fill('지급 확인');
  const sent=staff.waitForResponse(r=>r.url().endsWith('/api/club')&&r.request().method()==='POST');
  await staff.locator('dialog footer .solid').tap();
  assert.equal((await sent).status(),200);
  await staff.locator('dialog:has(footer .solid)').waitFor({state:'hidden'});
  console.log('PASS mobile HTTPS signup, reload, proxy isolation, operator TLS client certificate and password, restricted tools');
 }finally{await b?.close();await stop(proxy);await stop(app);tmp.remove();}
})().catch(error=>{console.error(error);process.exitCode=1;});
