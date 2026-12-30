// A shoe change can alter a visible calf, but not the closed panel above
// it. Compare the V-cut shaft to a low canvas shoe in the same pose.
const path=require('node:path');
const {chromium}=require('playwright');

async function check(){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit}=await import('/avatar-data.mjs');
 const options={width:300,height:170,fitting:true,
  frame:[528-170/.6183,1508-275/.6183,300/.6183,170/.6183]};
 const both=['deep-sea-skirt','cocoa-hill-runway','starlight-station-skirt-theme',
  'moon-bridge-skirt-theme','rose-gate-skirt-theme','rose-silk-skirt-theme',
  'night-sky-skirt-theme','snow-lake-runway-theme'];
 const near=['brass-tower-skirt-theme','aurora-runway-theme','evergreen-runway-theme'];
 const far=['aurora-skirt','moon-bridge-runway-theme'];
 const boot='starlight-station-shoe';
 let pairs=0;
 for(const bottom of [...both,...near,...far]){
  for(const pose of ['idle','runway','victory']){
   async function render(shoes){
    const equipped={...starterOutfit,bottom,shoes};
    const dyes=pose==='victory'?{bottom:9,shoes:6}:{};
    const c=await renderAvatarCanvas({body:'female',equipped,dyes},{pose,...options});
    try{return c.getContext('2d').getImageData(0,0,c.width,c.height).data}
    finally{c.width=c.height=0}
   }
   const a=await render('shoes-canvas'),b=await render(boot);
   function changed(x,y,w,h){
    let count=0;
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
     const k=4*((j-740)*options.width+i-170);
     for(let ch=k;ch<k+4;ch++)if(Math.abs(a[ch]-b[ch])>30){count++;break}
    }
    return count;
   }
   const left=changed(205,769,16,16),right=changed(370,779,20,14);
   if(far.includes(bottom)?left<60:left>3)throw Error('Near cuff '+[bottom,pose,left]);
   if(near.includes(bottom)?right<10:right>3)throw Error('Far cuff '+[bottom,pose,right]);
   if(both.includes(bottom)&&changed(240,780,36,12)>8)throw Error('Boot over front '+[bottom,pose]);
   if(changed(370,867,22,25)<120)throw Error('Missing boot shaft '+[bottom,pose]);
   pairs++;
  }
 }
 const cards=[];
 for(const bottom of ['cocoa-hill-runway','bottom-lilac']){
  const equipped={...starterOutfit,bottom,shoes:boot};
  const c=await renderAvatarCanvas({body:'female',equipped},{framing:'slot',focusSlot:'shoes',width:160,height:160});
  cards.push(c.toDataURL());c.width=c.height=0;
 }
 if(cards[0]!==cards[1])throw Error('Skirt affected the boot card');
 return {pairs,cards:cards.length};
}
async function main(){
 const root=path.resolve(__dirname,'../docs');
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  // No network or account data are needed to exercise the production renderer.
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='https://runway.test')return route.abort();
   if(url.pathname==='/')return route.fulfill({body:'<!doctype html>',contentType:'text/html'});
   const file=path.resolve(root,'.'+url.pathname);
   if(!file.startsWith(root+path.sep))return route.abort();
   return route.fulfill({path:file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
  });
  await page.goto('https://runway.test/');
  console.log('Studio hem layers',await page.evaluate(check));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
