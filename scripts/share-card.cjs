// Render the same typographic lockup and tile art as the bilingual introduction.
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:1200,height:630}});
  const fs=require('node:fs');
  const inline='data:image/png;base64,'+fs.readFileSync('docs/icons/star-192.png').toString('base64');
  await p.setContent(fs.readFileSync('docs/about/index.html','utf8').replace('../icons/star-192.png" width',inline+'" width'));
  await p.evaluate(()=>{document.documentElement.lang='en';});
  await p.addStyleTag({content:'header a[lang],footer,aside,.play{display:none!important}header{padding-top:60px}article{padding-top:22px}h1{font-size:78px}figure{width:390px}header a:first-child{font-size:30px}'});
  await p.screenshot({path:'docs/icons/share-card.png'});
 }finally{await browser.close();}
})();
