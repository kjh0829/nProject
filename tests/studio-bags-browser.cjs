// The card must show a complete, connected object. Check the attachment on
// both bodies separately, because the shoulder return only appears when worn.
const {chromium,webkit}=require('playwright');
const path=require('node:path');

async function check(){
 const {accessoryCuts,drawAccessory}=await import('/studio-accessories.mjs');
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {starterOutfit,maleStarter,itemById}=await import('/avatar-data.mjs');

 // Count opaque islands in a padded native crop. A loose clasp, dangling
 // stud or clipped handle can be easy to miss in the 72px product card.
 function inspect(id,worn,male){
  const [x,y,w,h]=accessoryCuts[id][worn?'frame':'card'];
  const c=document.createElement('canvas');
  c.width=w+10;c.height=h+10;
  const ctx=c.getContext('2d');
  ctx.translate(5-x,5-y);
  drawAccessory(ctx,id,male,!worn);
  const width=c.width,data=ctx.getImageData(0,0,width,c.height).data;
  c.width=c.height=0;
  const neighbours=[-4,4,-4*width,4*width,4*(1-width),4*(width-1),-4*(width+1),4*(width+1)];
  let islands=0;
  for(let i=3;i<data.length;i+=4)if(data[i]>=72){
   const stack=[i];
   let n=0;
   while(stack.length){
    const j=stack.pop();
    if(data[j]<72)continue;
    data[j]=0;n++;
    const u=(j>>2)%width,v=Math.floor(j/(4*width));
    if(u<5||v<5||u>=w+5||v>=h+5)throw Error('Outside frame: '+id);
    for(const d of neighbours)if(data[j+d]>=72)stack.push(j+d);
   }
   if(n>3)islands++;
  }
  if(islands!==1)throw Error('Disconnected hardware: '+id+' '+islands);
 }

 async function pixels(body,accessory,options){
  const outfit={...(body==='male'?maleStarter:starterOutfit),accessory};
  const c=await renderAvatarCanvas({body,skin:'peach'},{outfit,...options});
  try{return c.getContext('2d').getImageData(0,0,c.width,c.height)}
  finally{c.width=c.height=0}
 }
 const card={width:72,height:72,framing:'slot',focusSlot:'accessory',thumbnail:true};
 const ids=Object.keys(accessoryCuts);
 if(ids.length!==13)throw Error('Expected five bags and eight new pins');
 const silhouettes=new Set();
 for(const id of ids){
  inspect(id,false,false);
  const {data:a,width,height}=await pixels('female',id,card),b=await pixels('male',id,card);
  if(width!==b.width||height!==b.height||a.some((v,i)=>Math.abs(v-b.data[i])>2))throw Error('Clothing leaked onto card: '+id);
  let silhouette='',coverage=0;
  for(let i=3;i<a.length;i+=4){
   const visible=a[i]>128;
   silhouette+=visible?'1':'0';
   if(!visible)continue;
   const x=(i>>2)%width,y=Math.floor(i/(4*width));
   if(x<2||x>=width-2||y<2||y>=height-2)throw Error('Clipped thumbnail: '+id);
   coverage++;
  }
  if(coverage<540||silhouettes.has(silhouette))throw Error('Missing or repeated silhouette: '+id);
  silhouettes.add(silhouette);
 }
 const bags=ids.filter(id=>itemById(id).style==='bag');
 if(bags.length!==5)throw Error('Unexpected bag registration');
 const scale=.6183,width=241,height=355;
 const box={width,height,frame:[528-155/scale,1508-785/scale,width/scale,height/scale]};
 let fittings=0;
 for(const body of ['female','male']){
  const {data:bare}=await pixels(body,null,box);
  for(const id of bags){
   inspect(id,true,body==='male');
   const {data:dressed}=await pixels(body,id,box);
   for(const y of [276,309,367,406,431,455,477,500,538]){
    let altered=0;
    for(let x=0;x<width;x++){
     const i=4*((y-230)*width+x);
     if([0,1,2,3].some(k=>Math.abs(bare[i+k]-dressed[i+k])>12))altered++;
    }
    if(altered<(y>475?55:7))throw Error('Lost strap or bag: '+body+' '+id+' at '+y);
   }
   fittings++;
  }
 }
 return {silhouettes:silhouettes.size,fittings};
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
  console.log(JSON.stringify(await page.evaluate(check)));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
