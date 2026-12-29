// Exercise the production compositor, including the hidden wrist, visible
// elbow and ankle joins. Never write to a wallet to select a pose.
const {chromium,webkit}=require('playwright');
const path=require('node:path');

async function check(matrix){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit,maleStarter}=await import('/avatar-data.mjs');
 const frame=[528-240/.6183,1508-1015/.6183,460/.6183,1060/.6183];
 const width=460,height=1060;
 async function shot(value,pose,options={}){
  const c=await renderAvatarCanvas(value,{pose,width,height,frame,...options});
  try{
   const expected=options.framing==='slot'?'idle':pose;
   if(c.dataset.pose!==expected)throw Error('Unreported pose '+pose);
   if(!c.querySelector('[data-item="'+value.equipped.top+'"]'))throw Error('Changed outfit '+pose);
   return c.getContext('2d').getImageData(0,0,c.width,c.height);
  }finally{c.width=c.height=0}
 }
 function density(data,x,y,w,h){
  let n=0;
  for(let u=x-100;u<x+w-100;u++)for(let v=y;v<y+h;v++)if(data[4*(v*width+u)+3]>127)n++;
  return n;
 }
 function checkLeg(data,from,to){
  let previous;
  for(let y=from;y<=to;y++){
   let first=0,n=0;
   for(let x=120;x<309;x++){
    if(data[4*(y*width+x-100)+3]<140)continue;
    if(!first)first=x;
    n++;
   }
   if(n<12)throw Error('Open shin at '+y);
   if(previous&&Math.abs(first-previous)>2)throw Error('Stepped calf edge at '+y);
   previous=first;
  }
 }
 let models=0,renders=0;
 for(const body of ['female','male']){
  const male=body==='male',base=male?maleStarter:starterOutfit;
  const samples=[{},
   {hair:male?'hair-ronin':'hair-mist',hat:'hat-beret',accessory:'acc-forest',top:male?'m-top-mint':'top-night'},
   {top:male?'m-deep-sea-top':'top-blossom',accessory:'acc-bird',...(!male?{bottom:'bottom-check'}:{})},
   {top:male?'m-prism-light-top':'kite-field-couture',accessory:'rose-gate-jewel'},
   {top:male?'m-rose-gate-top-theme':'rose-gate-top-theme',accessory:'acc-glasses'}];
  for(const [j,patch] of samples.entries()){
   const value={body,equipped:{...base,...patch},skin:['peach','porcelain','honey','cocoa','rose'][j],
     dyes:j===1?{top:4,bottom:9}:undefined};
   const idle=await shot(value,'idle');renders++;
   for(const pose of ['wave','victory','runway']){
    const actual=await shot(value,pose);renders++;
    const {data}=actual;
    if(actual.width!==width||actual.height!==height)throw Error('Unexpected framing');
    if(pose==='wave'&&density(data,445,146,77,136)<2200)throw Error('Missing open hand '+body);
    if(pose==='victory'&&density(data,142,150,76,138)<2500)throw Error('Missing fist '+body);
    if(pose==='runway'&&density(data,298,952,78,69)<1400)throw Error('Missing leading foot '+body);
    if(!j&&pose==='wave'&&density(data,445,527,50,60)>4)throw Error('Resting fingers remained '+body);
    if(!j&&pose==='victory'&&density(data,134,516,85,69)>4)throw Error('Duplicate fist '+body);
    if(!male&&j===2&&pose==='victory'){
     // The lifted sneaker cuff starts at y=884. Trace the bare shin
     // down to the cuff, then check that sock and shoe stay connected.
     checkLeg(data,780,883);
     for(let y=884;y<=905;y++){
      if(density(data,140,y,123,1)<30)throw Error('Open cuff at '+y);
     }
    }
    // Sample the same face and fabric in the tilted shoulder camera.
    // Ignore edge resampling and the moving cross-body strap, but reject
    // a shift of the face or damage to the chest graphic independently.
    const angle={wave:-.035,victory:.071,runway:-.029}[pose];
    for(const [from,to] of [[124,218],[286,416]]){
     let error=0,count=0;
     for(let y=from;y<to;y+=2)for(let x=308;x<371;x+=2){
      const dx=x+.5-335,dy=y+.5-516;
      const u=Math.floor(335+Math.cos(angle)*dx-Math.sin(angle)*dy);
      const v=Math.floor(516+Math.sin(angle)*dx+Math.cos(angle)*dy);
      const ref=4*(y*width+x-100),moved=4*(v*width+u-100);
      for(let k=0;k<4;k++)error+=Math.abs(data[moved+k]-idle.data[ref+k]);
      count+=4;
     }
     if(error/count>(from===124?10:16))
      throw Error('Altered portrait or costume '+[body,j,pose,from,error/count]);
    }
   }
   if(!j){
    for(const pose of ['wave','victory','runway']){
     await shot(value,pose,{width:152,height:280,frame:undefined,mini:true});
     await shot(value,pose,{width:760,height:950,frame:undefined,framing:'portrait',highResolution:true});
     renders+=2;
    }
    const slot={width:192,height:192,framing:'slot',frame:undefined,focusSlot:'top',thumbnail:true};
    const a=await shot(value,'idle',slot),b=await shot(value,'victory',slot);
    if(a.data.some((p,i)=>p!==b.data[i]))throw Error('Posed garment on a rack card');
    renders+=2;
   }
   models++;
  }
 }
 const report={models,renders};
 if(matrix){
  const {wearables}=await import('/wardrobe-core.mjs');
  const {isFor}=await import('/menswear.mjs');
  // Look for detached hands, sleeves, cuffs and feet after compositing.
  // This is an alpha continuity check, independent of the colour checks.
  function connected({data,width,height},minimum){
   const stack=new Int32Array(width*height);
   let groups=0;
   for(let j=0;j<stack.length;j++){
    if(data[j*4+3]<85)continue;
    data[j*4+3]=0;
    let pending=1,size=0;
    stack[0]=j;
    while(pending){
     const k=stack[--pending],x=k%width;
     size++;
     for(let row=k-width;row<=k+width;row+=width){
      if(row<0||row>=stack.length)continue;
      const end=row+Number(x!==width-1);
      for(let i=row-Number(x!==0);i<=end;i++){
       if(data[4*i+3]<85)continue;
       data[4*i+3]=0;stack[pending++]=i;
      }
     }
    }
    if(size>=minimum&&++groups>1)return false;
   }
   return groups===1;
  }
  const options={width:216,height:492,frame:[528-232/.6183,1508-990/.6183,438/.6183,1003/.6183]};
  for(const body of ['female','male']){
   const base=body==='male'?maleStarter:starterOutfit;
   const items=slot=>wearables.filter(it=>it.slot===slot&&isFor(it,body));
   const tops=items('top'),bottoms=items('bottom'),shoes=items('shoes');
   for(const top of tops)for(const pose of ['wave','victory']){
    const view=await shot({body,equipped:{...base,top:top.id}},pose,options);
    if(!connected(view,3))throw Error('Detached sleeve or hand '+[body,pose,top.id]);
   }
   for(const [i,{id}] of bottoms.entries()){
    const equipped={...base,bottom:id,shoes:shoes[i%shoes.length].id};
    const view=await shot({body,equipped},'runway',options);
    if(!connected(view,11))throw Error('Disconnected runway look '+[body,id,equipped.shoes]);
   }
   report[body]={tops:tops.length,bottoms:bottoms.length,renders:2*tops.length+bottoms.length};
  }
 }
 return report;
}
async function main(){
 const root=path.resolve(__dirname,'../docs');
 const browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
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
  console.log(JSON.stringify(await page.evaluate(check,process.argv.includes('--matrix'))));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
