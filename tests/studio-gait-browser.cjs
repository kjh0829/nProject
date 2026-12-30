// Read the composite that a player sees, including the soft contact shadows.
// Camera coordinates are 1:1 here so a small gap below a sole is detectable.
const path=require('node:path');
const {chromium}=require('playwright');

async function check(matrix){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit,maleStarter}=await import('/avatar-data.mjs');
 const {gestureSample}=await import('/studio-movement.mjs');
 const {wearables}=await import('/wardrobe-core.mjs');
 const {isFor}=await import('/menswear.mjs');
 const top=740,width=450,height=1040-top;
 const frame=[528-240/.6183,1508+(top-1015)/.6183,width/.6183,height/.6183];
 const ensure=(ok,why)=>{if(!ok)throw Error(why)};
 let frames=0,renders=0;

 async function sample(bottom,shoes,kind='runway'){
  const male=bottom.startsWith('m-'),body=male?'male':'female';
  const equipped={...(male?maleStarter:starterOutfit),bottom,shoes};
  const pose=kind==='shoes'?'idle':kind;
  const label=[bottom,shoes,kind].join(' ');
  let rig;
  const c=await renderAvatarCanvas({body,equipped},{frame,width,height,
   pose,fitting:true,floor:true,onPoseRig:r=>rig=r});
  renders++;
  try{
   const ctx=c.getContext('2d');
   const middle=kind==='runway'?.33:kind==='victory'?.59:.5;
   const points=[0,middle,1].map(t=>{
    rig.draw(gestureSample(kind,t));
    frames++;
    const {data}=ctx.getImageData(0,0,c.width,c.height);
    const alpha=(x,y)=>data[4*((y-top)*c.width+x-100)+3];
    if(shoes==='m-brass-tower-shoe'&&kind==='victory'&&t===middle){
     // The raised riding boot should still tilt, but must not bow like a
     // bare calf. Average across the rim and instep to smooth the outline.
     function centre(row){
      let sum=0;
      for(let y=row-7;y<row+7;y++){
       let l=320,r=100;
       while(l>100&&alpha(l,y)<135)l--;
       while(r<320&&alpha(r,y)<135)r++;
       ensure(l>r,'Missing boot at '+y);
       sum+=(l+r)/2;
      }
      return sum/14;
     }
     const slope=(centre(765)-centre(945))/180;
     ensure(slope>.20&&slope<.32,'Riding boot tilt '+slope);
    }
    // The two shoes cross near the centre. Look at the tips on either side.
    // A shadow has alpha <= 102. Leave room for antialiasing at the sole.
    let lead=0,rear=0,left=550,right=0;
    for(let y=928;y<1035;y++)for(let x=100;x<550;x++){
     if(alpha(x,y)<135)continue;
     if(x<315)lead=y;
     if(x>=355)rear=y;
     left=Math.min(left,x);
     right=Math.max(right,x);
    }
    ensure(lead>940&&rear>940&&left>112&&right<545,'Lost sole '+label+' '+t);
    let contact=0;
    for(let x=355;x<500;x++)
     if(alpha(x,rear+3)>30&&[0,1,2,3].some(k=>alpha(x,rear-k)>135))contact++;
    // Measure the visible outline across both cuffs, above the feet.
    let low=550,high=0;
    for(let y=860;y<=924;y++)for(let x=100;x<550;x++)if(alpha(x,y)>135){
     low=Math.min(low,x);high=Math.max(high,x);
    }
    return {lead,rear,left,right,contact,span:high-low};
   });
   const [start,mid,end]=points;
   const lift=start.lead-mid.lead,closing=start.span-end.span;
   if(kind==='runway'){
    ensure(Math.abs(start.lead-end.lead)<=2,'Missed landing '+label);
    ensure(Math.abs(start.rear-mid.rear)<=2&&Math.abs(start.right-mid.right)<=3,
     'Support foot moved before transfer '+label);
   }else if(kind==='shoes'){
    ensure(lift>=7&&Math.abs(start.rear-mid.rear)<=3,'Shoe preview skipped lift '+label);
    ensure(start.lead===end.lead&&start.left===end.left&&start.right===end.right,
     'Preview did not settle '+label);
   }else{
    ensure(lift>18&&points.every(p=>Math.abs(p.rear-start.rear)<=2),'Unbalanced victory '+label);
   }
   return {lift,closing,contact:end.contact,travel:end.left-start.left};
  }finally{rig?.close();c.width=c.height=0}
 }

 const walk={};
 for(const [body,base] of [['female',starterOutfit],['male',maleStarter]]){
  const shoes=matrix?wearables.filter(it=>it.slot==='shoes'&&isFor(it,body)).map(it=>it.id):[base.shoes];
  for(const id of shoes){
   const take=await sample(base.bottom,id);
   ensure(take.lift>10&&take.travel>15,'Sliding step '+id);
   if(id===base.shoes)walk[body]=take;
   await sample(base.bottom,id,'victory');
   await sample(base.bottom,id,'shoes');
  }
 }
 for(const id of ['m-shell-bay-shoe','m-melon-market-shoe'])for(const suffix of ['','-theme']){
  const landing=await sample(maleStarter.bottom,id+suffix);
  ensure(landing.contact>=5,'Clear air under the rear toe '+id+suffix);
 }
 await sample('m-prism-light-skirt','m-brass-tower-shoe','victory');
 const mini=await sample('bottom-check','shoes-canvas');
 const gown=await sample('rose-silk-skirt','starlight-station-shoe');
 ensure(mini.lift>10&&gown.lift>0&&gown.lift<mini.lift*.65,'Lift must respect the hem');

 // Wide cuffs should still converge. Apply a gentler adjustment to padded
 // trousers, or the little touching seam between the legs opens too far.
 for(const [bottom,shoes] of [['evergreen-skirt','moon-bridge-shoe'],
    ['m-night-sky-skirt','m-shoes-canvas'],['m-aurora-skirt-theme','m-shoes-canvas']]){
  const wide=await sample(bottom,shoes);
  const plain=walk[bottom.startsWith('m-')?'male':'female'];
  ensure(wide.closing>plain.closing*.35&&wide.closing<plain.closing*.88,
   'Wide cuff closure '+bottom+' '+wide.closing+' vs '+plain.closing);
 }
 const padded=await sample('m-snow-lake-skirt','m-shoes-lilac');
 ensure(padded.closing>=walk.male.closing*.78,'Padded legs spread apart');
 return {renders,frames};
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
  console.log('Studio gait',await page.evaluate(check,process.argv.includes('--matrix')));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
