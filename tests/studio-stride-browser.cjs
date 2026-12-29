// Real dressed silhouettes, including the in-between frames of a live pose.
// No API, account, fixture wallet or network connection is required.
const path=require('node:path');
const {chromium}=require('playwright');

async function check(matrix){
 const {renderAvatarCanvas}=await import('/avatar-wardrobe-renderer.mjs');
 const {poseFrame}=await import('/studio-movement.mjs');
 const {starterOutfit,maleStarter}=await import('/avatar-data.mjs');
 const {wearables}=await import('/wardrobe-core.mjs');
 const {isFor}=await import('/menswear.mjs');
 const frame=[528-240/.6183,1508-1015/.6183,460/.6183,1060/.6183];
 let renders=0,frames=0;
 const width=230,height=530;
 const pixels=c=>c.getContext('2d').getImageData(0,0,width,height).data;
 const ok=(value,what)=>{if(!value)throw Error(what)};
 // Count unanchored fragments below the hands. There can be two separate
 // legs but both must be connected to the skirt or trousers at the top.
 function feet(data,description){
  const begin=296*width,seen=new Uint8Array(width*height);
  const stack=new Int32Array(width*height);
  let left=width,right=0,toe=0;
  const solid=i=>data[4*i+3]>84;
  for(let i=begin;i<seen.length;i++){
   if(!solid(i))continue;
   const y=Math.floor(i/width),x=i%width;
   if(y>=464){
    left=Math.min(left,x);right=Math.max(right,x);
    if(x<99)toe=y;
   }
   if(seen[i])continue;
   let pending=1,count=0;
   stack[0]=i;seen[i]=1;
   while(pending){
    const k=stack[--pending],col=k%width;
    count++;
    for(let row=k-width;row<=k+width;row+=width){
     if(row<begin||row>=seen.length)continue;
     const last=row+Number(col!==width-1);
     for(let j=row-Number(col!==0);j<=last;j++){
      if(!seen[j]&&solid(j)){stack[pending++]=j;seen[j]=1}
     }
    }
   }
   ok(i<begin+width||count<3,'Detached leg or shoe '+description+' '+[count,x,y]);
  }
  // The production camera spans x=112..545 in source coordinates.
  ok(left>6&&right<222&&right-left>25,'Cropped shoes '+description+' '+[left,right]);
  return {left,right,toe};
 }

 for(const male of [false,true]){
  const base=male?maleStarter:starterOutfit,body=male?'male':'female';
  const items=slot=>wearables.filter(it=>it.slot===slot&&isFor(it,body));
  const pairs=male?[
    ['m-bottom-coast','m-shoes-coast'],['m-prism-light-skirt','m-shoes-red'],
    ['m-bottom-blossom-theme','m-brass-tower-shoe']
   ]:[
    ['bottom-check','shoes-red'],['night-sky-skirt','starlight-station-shoe'],
    ['rose-silk-skirt','starlight-station-shoe']
   ];
  if(matrix){
   const shoes=items('shoes');
   items('bottom').forEach(({id},j)=>pairs.push([id,shoes[j%shoes.length].id]));
  }
  const sets=[base,...pairs.map(([bottom,shoes])=>({...base,bottom,shoes}))];
  for(const [i,equipped] of sets.entries()){
   const animate=i<=3;
   let idle;
   for(const pose of ['idle','victory','runway']){
    let rig;
    const canvas=await renderAvatarCanvas({body,equipped},{width,height,frame,pose,
     onPoseRig:animate?r=>rig=r:undefined});
    try{
     const ref=equipped.bottom+' '+equipped.shoes+' '+pose;
     const image=pixels(canvas),end=feet(image,ref);
     renders++;
     if(!animate)continue;
     if(pose==='idle')idle={...end,image};
     if(i===0){
      if(pose==='idle')ok(end.left>49&&end.left<73,'Excessive stance '+body);
      if(pose==='victory')ok(end.toe<idle.toe-12&&end.right<idle.right-2,'Victory balance '+body);
      if(pose==='runway')ok(end.left>idle.left+12&&end.right<idle.right-6,'Stride '+body);
     }
     if(equipped.bottom==='rose-silk-skirt'&&pose==='runway'){
      let changed=0;
      for(let k=402*width;k<456*width;k++)
       if(Math.abs(image[k*4+3]-idle.image[k*4+3])>110)changed++;
      ok(changed>250,'Stationary satin hem');
     }
     if(pose==='idle')continue;
     ok(rig,'Missing live pose '+ref);
     for(const t of [0,.25,.5,.75]){
      rig.draw(poseFrame(pose,{step:t,joy:t}));
      const sample=pixels(canvas);
      const position=feet(sample,ref+' '+t);
      if(!t&&equipped.bottom==='rose-silk-skirt'&&pose==='runway'){
       let changed=0;
       // Watch the satin directly over the boot, clear of both soles.
       for(let y=434;y<454;y++)for(let x=67;x<109;x++){
        const k=4*(y*width+x);
        if(Math.abs(image[k]-sample[k])>14)changed++;
       }
       ok(changed>80,'Frozen front fold');
      }
      if(!i&&!t)ok(Math.abs(position.left-idle.left)<2,'Moving start '+ref);
      frames++;
     }
     rig.draw();
     const still=pixels(canvas);
     ok(still.every((n,j)=>Math.abs(n-image[j])<2),'Pose did not settle '+ref);
    }finally{rig?.close();canvas.width=canvas.height=0}
   }
  }
 }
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
  console.log('Studio stride',await page.evaluate(check,process.argv.includes('--matrix')));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
