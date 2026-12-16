// Render the launch artwork from the same logo and actual puzzle pieces as the game.
const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 const {pieceArt}=await import('../docs/soft-graphics.mjs');
 const logo=fs.readFileSync('docs/icons/runway-logo.webp').toString('base64');
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:1200,height:630}});
  await p.setContent(`<!doctype html><style>
  body{margin:0;background:radial-gradient(ellipse at 50% 26%,#ed86db,#932e9a 52%,#4d185b 90%);height:630px;overflow:hidden}
  body::before{content:"";position:absolute;inset:0;background:repeating-conic-gradient(from 0deg at 50% 44%,#fff2cc12 0deg 11deg,transparent 12deg 24deg)}
  img{position:absolute;width:750px;left:225px;top:4px;transform:rotate(-5deg);filter:drop-shadow(0 12px 6px #46155d85)}
  b{font:900 39px system-ui;letter-spacing:3px;color:#581434;position:absolute;bottom:42px;left:50%;transform:translateX(-50%);padding:13px 45px;border-radius:60px;background:#fff1cb;white-space:nowrap;box-shadow:0 7px #b64162;outline:2px dashed #cf7d76;outline-offset:-7px}
  svg{position:absolute;width:172px;filter:drop-shadow(0 10px 4px #31114485)}
  svg:nth-child(1){left:63px;top:74px;transform:rotate(-21deg)}
  svg:nth-child(2){left:38px;bottom:98px;transform:rotate(16deg)}
  svg:nth-child(3){right:93px;top:61px;transform:rotate(19deg)}
  svg:nth-child(4){right:65px;bottom:113px;transform:rotate(-12deg)}
  </style><body>${[0,1,2,3].map(pieceArt).join('')}<img src="data:image/webp;base64,${logo}"><b>MATCH 3 &nbsp; ✦ &nbsp; DRESS UP</b></body>`);
  await p.locator('img').evaluate(el=>el.decode());
  await p.screenshot({path:'docs/icons/runway-share.png'});
 }finally{await browser.close();}
})();
