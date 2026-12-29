// Main wardrobe, not the retired SVG catalogue. Use --matrix for the full
// adjacent-slot cross product. Every job has its own isolated database.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');

async function compare({body,matrix}){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {wearables,setsFor,designPatch}=await import('/wardrobe-core.mjs');
 const {starterOutfit,maleStarter,owns,itemById,designId,studioSkins}=await import('/avatar-data.mjs');
 const {tailoredParts}=await import('/studio-capsules.mjs');
 const {capsuleFit}=await import('/capsule-fit.mjs');
 const {isFor,garmentSlots}=await import('/menswear.mjs');
 const base=body==='male'?maleStarter:starterOutfit;
 const catalog=wearables.filter(i=>isFor(i,body)&&garmentSlots.includes(i.slot));
 const slots=Object.fromEntries(garmentSlots.map(slot=>[slot,catalog.filter(i=>i.slot===slot)]));
 const counts={cards:0,sets:0,skin:0,joints:0};
 const check=(ok,note)=>{if(!ok)throw Error(body+' '+note)};
 const paint=async (patch,dyes,options={},skin='peach')=>{
  const equipped={...base,...patch};
  const c=await renderAvatarCanvas({body,skin,equipped,dyes},{width:152,height:356,...options});
  for(const id of Object.values(patch))check(c.querySelector('[data-item="'+id+'"]'),'lost '+id);
  return c;
 };
 const pixels=c=>{
  const {width:w,height:h}=c;
  const data=c.getContext('2d').getImageData(0,0,w,h).data;
  c.width=c.height=0;
  return {data,w,h};
 };
 const signature=async d=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d))).join(',');
 const bespoke=i=>tailoredParts({[i.slot]:i},body==='male')[i.slot];
 const issues=[];
 if(matrix){
  // Check skin through the centre of the waist and both ankle sockets.
  // Sample in the original studio camera, not screenshot CSS coordinates.
  for(const [a,b] of [['top','bottom'],['bottom','shoes']]){
   for(const upper of slots[a])for(const lower of slots[b]){
    const sample={[a]:upper.id,[b]:lower.id};
    const {data,w,h}=pixels(await paint(sample,null,{width:106,height:248}));
    const solid=(x,y)=>{
     const i=Math.floor((x-112.4656)*w/(700*.6183)),j=Math.floor((y-20.7736)*h/(1640*.6183));
     return data[(j*w+i)*4+3]>110;
    };
    const points=a==='top'?[[339,430],[339,463],[339,485],[330,508]]:
      [[230,852],[385,852],[222,926],[383,926],[222,965],[388,965]];
    const hole=points.find(([x,y])=>!solid(x,y));
    if(hole&&issues.length<12)issues.push([upper.id,lower.id,hole]);
    counts.joints++;
   }
  }
  check(counts.joints===slots.bottom.length*(slots.top.length+slots.shoes.length),'incomplete matrix');
  return {body,counts,issues};
 }
 const edited=catalog.filter(bespoke);
 const garments=new Map();
 for(const item of catalog){
  const part=bespoke(item);
  check(!capsuleFit(item)||part?.draw,'missing cut '+item.id);
  const id=item.regular||item.id;
  check(owns([id],item.id)&&designId(id,!!item.regular)===item.id,'ownership '+id);
  check(itemById(id).price===item.price,'price '+id);
  const slot=item.slot;
  const card=async dyes=>pixels(await paint({[slot]:item.id},dyes,{width:170,height:170,framing:'slot',focusSlot:slot,thumbnail:true}));
  const dyed=await card({[slot]:7});
  const key=slot+!!item.regular+await signature(dyed.data);
  if(garments.has(key)&&(part||bespoke(garments.get(key))))issues.push(['duplicate',item.id,garments.get(key).id]);
  garments.set(key,item);
  counts.cards++;
  if(!part)continue;
  const {data,w,h}=await card({});
  let coloured=0,solid=0,clipped=0;
  for(let i=0;i<data.length;i+=4){
   if(data[i+3]<120)continue;
   const x=(i/4)%w,y=Math.floor(i/4/w);
   if(x===0||x===w-1||y===0||y===h-1)clipped++;
   if(data[i]!==dyed.data[i]||data[i+2]!==dyed.data[i+2])coloured++;
   solid++;
  }
  if(solid<250||coloured<100||clipped)issues.push(['card',item.id,solid,coloured,clipped]);
 }
 for(const themed of [false,true]){
  const groups=new Map();
  for(const set of setsFor({body})){
   const patch=designPatch(set.patch,themed);
   const {data}=pixels(await paint(patch,{top:7,bottom:7,shoes:7}));
   const sig=await signature(data);
   if(groups.has(sig))issues.push(['set',themed,groups.get(sig),set.id]);
   groups.set(sig,set.id);
   counts.sets++;
  }
 }
 for(const item of edited)for(const {id:skin} of studioSkins){
  const {data}=pixels(await paint({[item.slot]:item.id},{[item.slot]:4},{},skin));
  check(data.some((n,j)=>j%4===3&&n>230),'empty '+item.id);
  counts.skin++;
 }
 return {body,counts,edited:edited.length,issues};
}

async function main(){
 const {createApp}=await import('../server/main.mjs');
 const port=process.argv.includes('--matrix')?39868:39867;
 const origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 const matrix=process.argv.includes('--matrix');
 let browser;
 try{
  await new Promise((resolve,reject)=>app.once('error',reject).listen(port,'127.0.0.1',resolve));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const results=await Promise.all(['female','male'].map(async(body,i)=>{
   const page=await browser.newPage({viewport:i?{width:390,height:844}:{width:360,height:740},hasTouch:true,isMobile:true});
   await page.goto(origin+'/');
   const r=await page.evaluate(compare,{body,matrix});
   console.log(JSON.stringify(r));
   return r;
  }));
  for(const r of results)assert.deepEqual(r.issues,[]);
 }finally{await browser?.close();app.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports=compare;
