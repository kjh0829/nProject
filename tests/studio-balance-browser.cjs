// The shadow can follow a floating shoe. Compare the actual rear toe to
// its own resting level, with no shadow, all the way through heel roll.
const path=require('node:path');
const {chromium}=require('playwright');

async function check(matrix){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit,maleStarter}=await import('/avatar-data.mjs');
 const {gestureSample}=await import('/studio-movement.mjs');
 const {wearables}=await import('/wardrobe-core.mjs');
 const {isFor}=await import('/menswear.mjs');
 const width=440,height=420,top=620;
 const frame=[528-230/.6183,1508+(top-1015)/.6183,width/.6183,height/.6183];
 let shoesTested=0,skirtsTested=0,samples=0,maxSlip=0;
 async function take(body,equipped,inspect){
  let rig;
  const c=await renderAvatarCanvas({body,equipped},{frame,width,height,pose:'runway',fitting:true,onPoseRig:r=>rig=r});
  try{
   const ctx=c.getContext('2d');
   const read=()=>ctx.getImageData(0,0,width,height).data;
   inspect(t=>{
    rig.draw(gestureSample('runway',t));samples++;
    return read();
   },read());
  }finally{rig?.close();c.width=c.height=0}
 }
 function contact(pixels){
  for(let y=1037;y>=961;y--)for(let x=355;x<535;x++){
   if(pixels[((y-top)*width+x-110)*4+3]>128)return y;
  }
  throw Error('Missing rear shoe');
 }
 for(const [body,base] of [['female',starterOutfit],['male',maleStarter]]){
  const shoes=matrix?wearables.filter(i=>i.slot==='shoes'&&isFor(i,body)).map(i=>i.id):
   [base.shoes,body==='female'?'starlight-station-shoe':'m-shell-bay-shoe'];
  for(const id of shoes){
   await take(body,{...base,shoes:id},sample=>{
    const floor=contact(sample(0));
    for(const t of [.38,.42,.46,.50,.54,.58,.62,.68,.76,1]){
     const slip=Math.abs(contact(sample(t))-floor);
     maxSlip=Math.max(maxSlip,slip);
     if(slip>2)throw Error('Support foot left the floor '+[id,t,slip]);
    }
    shoesTested++;
   });
  }
 }
 // Inspect the lower lining after the shoes stop, clear of the neckline
 // and any hair, sleeves or moving hands. Exports must match the final pose.
 function changes(a,b){
  let n=0;
  for(let y=725;y<938;y++)for(let x=150;x<535;x++){
   const k=((y-top)*width+x-110)*4;
   if(Math.abs(a[k+3]-b[k+3])>90||Math.abs(a[k]-b[k])>38)n++;
  }
  return n;
 }
 for(const bottom of ['deep-sea-skirt','bottom-nocturne-theme','brass-tower-runway-theme','rose-silk-skirt']){
  const equipped={...starterOutfit,bottom,shoes:'starlight-station-shoe'};
  await take('female',equipped,(sample,still)=>{
   const first=sample(0),swing=sample(.4),land=sample(.76),last=sample(1);
   if(changes(first,swing)<500||changes(land,last)<15)throw Error('Frozen cloth '+bottom);
   if(changes(last,still)>5)throw Error('Cloth moved after the final frame '+bottom);
   skirtsTested++;
  });
 }
 return {shoesTested,skirtsTested,samples,maxSlip};
}

async function main(){
 const root=path.resolve(__dirname,'../docs');
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'});
 try{
  const page=await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='https://runway.test')return route.abort();
   if(url.pathname==='/')return route.fulfill({body:'<!doctype html>',contentType:'text/html'});
   const file=path.resolve(root,'.'+url.pathname);
   if(!file.startsWith(root+path.sep))return route.abort();
   return route.fulfill({path:file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
  });
  await page.goto('https://runway.test/');
  console.log('Studio balance',await page.evaluate(check,process.argv.includes('--matrix')));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
