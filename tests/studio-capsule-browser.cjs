// Main wardrobe, not the retired SVG catalogue. Use --matrix for the full
// adjacent-slot cross product, --palette for all women's dyes. Every job
// has its own isolated database.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');

async function compare({body,matrix,palette}){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {wearables,setsFor,designPatch}=await import('/wardrobe-core.mjs');
 const {starterOutfit,maleStarter,owns,itemById,designId,studioSkins}=await import('/avatar-data.mjs');
 const {tailoredParts}=await import('/studio-capsules.mjs');
 const {capsuleFit}=await import('/capsule-fit.mjs');
 const {isFor,garmentSlots}=await import('/menswear.mjs');
 const base=body==='male'?maleStarter:starterOutfit;
 const catalog=wearables.filter(i=>isFor(i,body)&&garmentSlots.includes(i.slot));
 const slots=Object.fromEntries(garmentSlots.map(slot=>[slot,catalog.filter(i=>i.slot===slot)]));
 const counts={cards:0,sets:0,skin:0,joints:0,ankles:0,full:0,cardPairs:0};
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
  // Visit related camera plates together to avoid evicting the same
  // textures repeatedly under the phone's memory budget.
  const plate=i=>i.plate||i.base||i.regular||i.id;
  for(const items of Object.values(slots))items.sort((a,b)=>plate(a).localeCompare(plate(b)));
  // Check skin through the centre of the waist and both ankle sockets.
  // Sample in the original studio camera, not screenshot CSS coordinates.
  for(const [a,b] of [['top','bottom'],['bottom','shoes']]){
   for(const upper of slots[a])for(const lower of slots[b]){
    const sample={[a]:upper.id,[b]:lower.id};
    // Preserve studio pixels at the trouser / shoe join. Downscaling a
    // single transparent row to a phone card can hide a detached ankle.
    const ankles=a==='bottom';
    const crop={width:315,height:274,frame:[528+(163-340)/.6183,1508+(749-1015)/.6183,315/.6183,274/.6183]};
    const {data,w,h}=pixels(await paint(sample,null,ankles?crop:{width:106,height:248}));
    const solid=(x,y)=>{
     if(ankles)return data[4*((y-749)*w+x-163)+3]>=180;
     const i=Math.floor((x-112.4656)*w/(700*.6183)),j=Math.floor((y-20.7736)*h/(1640*.6183));
     return data[(j*w+i)*4+3]>110;
    };
    const points=a==='top'?[[339,430],[339,463],[339,485],[330,508]]:
      [[230,852],[385,852],[222,926],[383,926],[222,965],[388,965]];
    const hole=points.find(([x,y])=>!solid(x,y));
    if(hole&&issues.length<12)issues.push([upper.id,lower.id,hole]);
    if(ankles){
     // The near leg slopes towards the knee. Probe both sides of the
     // lining as well as its centre between the calf and the instep.
     for(let y=760;y<980;y++){
      // The women's camera has a stronger bend on the near leg.
      const x=body==='male'?Math.round(225+Math.max(0,903-y)*.15):
        Math.round(221+Math.max(0,920-y)**2*.00136);
      // The far foot turns right at the instep. A vertical probe
      // below it would pass through air between a high heel and toe.
      const far=body==='male'?386:381+Math.max(0,y-959);
      const gap=[x-9,x,x+9,far-9,far,far+9].find(px=>!solid(px,y));
      if(gap){
       if(issues.length<12)issues.push(['seam',upper.id,lower.id,gap,y]);
       break;
      }
     }
     counts.ankles++;
    }
    counts.joints++;
   }
  }
  check(counts.joints===slots.bottom.length*(slots.top.length+slots.shoes.length),'incomplete matrix');
  check(counts.ankles===slots.bottom.length*slots.shoes.length,'incomplete ankle checks');
  return {body,counts,issues};
 }
 const edited=catalog.filter(bespoke);
 // Compare actual pixels in each wardrobe. Distinct tags and prices do
 // not make identical clothes distinguishable after applying the same dye.
 // Compare the graphic alone at rack scale, without a price or title.
 // Ignore empty background, then measure changes against a white card.
 const mini=document.createElement('canvas');
 mini.width=mini.height=64;
 const cx=mini.getContext('2d',{willReadFrequently:true});
 cx.imageSmoothingQuality='high';
 const groups=new Map();
 function checkMini(c,item,dye){
  cx.clearRect(0,0,64,64);
  // object-fit:contain at rack scale. Stretching a pair of shoes to a
  // square makes tiny differences appear much larger than on the phone.
  const scale=64/Math.max(c.width,c.height);
  const w=c.width*scale,h=c.height*scale;
  cx.drawImage(c,(64-w)/2,(64-h)/2,w,h);
  const p=cx.getImageData(0,0,64,64).data;
  const key=[item.slot,body==='male'&&!!item.regular,dye].join(':');
  if(!groups.has(key))groups.set(key,[]);
  const group=groups.get(key);
  for(const [id,q] of group){
   let area=0,changed=0,outline=0;
   for(let j=0;j<p.length;j+=4){
    const a=p[j+3],b=q[j+3];
    if(a<128&&b<128)continue;
    area++;
    if((a>=128)!==(b>=128))outline++;
    for(let k=j;k<j+3;k++){
     if(Math.abs(a*(255-p[k])-b*(255-q[k]))>=16*255){changed++;break;}
    }
   }
   counts.cardPairs++;
   if(changed<=.03*area&&outline<=.01*area)
    issues.push(['similar at 64px',item.id,id,dye,area,changed,outline]);
  }
  group.push([item.id,p]);
 }
 const rack=(item,dyes={},patch={},skin)=>paint({...patch,[item.slot]:item.id},dyes,
   {width:192,height:192,framing:'slot',focusSlot:item.slot,thumbnail:true},skin);
 if(palette){
  // All female receipts and their wearable themes, including comparisons
  // between the two. Rose gold is available only for tops.
  const {palette:colors}=await import('/atelier-color.mjs');
  for(const dye of [undefined,...colors.keys(),12]){
   groups.clear();
   for(const item of catalog){
    if(dye===12&&item.slot!=='top')continue;
    const c=await rack(item,{[item.slot]:dye});
    checkMini(c,item,dye);
    c.width=c.height=0;
    counts.cards++;
   }
  }
  const pairs=n=>n*(n-1)/2;
  const perColor=Object.values(slots).reduce((n,items)=>n+pairs(items.length),0);
  check(counts.cardPairs===perColor*(1+colors.length)+pairs(slots.top.length),'incomplete palette');
  return {body,counts,issues};
 }
 const garments=new Map();
 async function distinct(item,view,data){
  const key=[item.slot,!!item.regular,view,await signature(data)].join(':');
  if(garments.has(key))issues.push(['duplicate',view,item.id,garments.get(key)]);
  garments.set(key,item.id);
 }
 for(const item of catalog){
  const part=bespoke(item);
  check(!capsuleFit(item)||part?.draw,'missing cut '+item.id);
  const id=item.regular||item.id;
  check(owns([id],item.id)&&designId(id,!!item.regular)===item.id,'ownership '+id);
  check(itemById(id).price===item.price,'price '+id);
  const slot=item.slot;
  const card=async dyes=>{
   const c=await rack(item,dyes);
   checkMini(c,item,dyes[slot]);
   return pixels(c);
  };
  const dyed=await card({[slot]:7});
  await distinct(item,'dyed card',dyed.data);
  for(const tone of [undefined,7]){
   const {data}=pixels(await paint({[slot]:item.id},{[slot]:tone}));
   await distinct(item,tone?'dyed outfit':'original outfit',data);
   counts.full++;
  }
  counts.cards++;
  const {data,w,h}=await card({});
  if(body==='female'){
   const sig=await signature(data);
   for(const patch of [
     {top:'top-night',bottom:'bottom-lilac',shoes:'shoes-star',hair:'hair-forest',accessory:'acc-starlit'},
     {top:'top-forest',bottom:'bottom-overall',shoes:'shoes-red'}
   ]){
    const alt=pixels(await rack(item,{},patch,'rosy'));
    if(alt.w!==w||alt.h!==h||sig!==await signature(alt.data))issues.push(['contaminated card',item.id,patch]);
   }
  }
  if(!part&&body!=='female')continue;
  let coloured=0,solid=0,clipped=0,first=h,last=0;
  for(let i=0;i<data.length;i+=4){
   if(data[i+3]<120)continue;
   const x=(i/4)%w,y=Math.floor(i/4/w);
   first=Math.min(first,y);last=Math.max(last,y);
   if(x===0||x===w-1||y===0||y===h-1)clipped++;
   if(data[i]!==dyed.data[i]||data[i+2]!==dyed.data[i+2])coloured++;
   solid++;
  }
  if(item.box&&body==='female'&&last-first<108)issues.push(['small cape',item.id,last-first]);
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
 const port=process.argv.includes('--palette')?29869:process.argv.includes('--matrix')?29868:29867;
 const origin='http://127.0.0.1:'+port;
 const app=createApp({path:':memory:',origin,login:{},cloud:true,env:{ANALYTICS:'off',COMMUNITY:'on'}});
 const matrix=process.argv.includes('--matrix'),palette=process.argv.includes('--palette');
 let browser;
 try{
  await new Promise((resolve,reject)=>app.once('error',reject).listen(port,'127.0.0.1',resolve));
  browser=await (process.env.BROWSER==='webkit'?webkit.launch():chromium.launch({executablePath:process.env.BROWSER_PATH||'/usr/bin/chromium'}));
  const results=await Promise.all((palette?['female']:['female','male']).map(async(body,i)=>{
   const page=await browser.newPage({viewport:i?{width:390,height:844}:{width:360,height:740},hasTouch:true,isMobile:true});
   await page.goto(origin+'/');
   const r=await page.evaluate(compare,{body,matrix,palette});
   console.log(JSON.stringify(r));
   return r;
  }));
  for(const r of results)assert.deepEqual(r.issues,[]);
 }finally{await browser?.close();app.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports=compare;
