// Exercise the studio output independently of the original pattern/mesh QA.
const {chromium, webkit} = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const engine = process.env.AVATAR_BROWSER || 'chromium';
  const browser = await ({chromium, webkit}[engine]).launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  try {
    const page = await browser.newPage();
    await page.goto((process.env.AVATAR_BASE_URL || 'http://127.0.0.1:8000/')+'#read');
    const report = await page.evaluate(async () => {
      const {buildAvatarQaPlan} = await import('./avatar-qa.mjs');
      const {avatarItems, runwayHair, skins, studioSkins, longHair, faces, starterOutfit} = await import('./avatar-data.mjs');
      const {renderAvatarCanvas} = await import('./avatar-wardrobe-renderer.mjs?v=42');
      const {drawHat}=await import('./studio-hats.mjs');
      const recut=hair=>['hair-blossom','hair-starlit','hair-coast','hair-forest','hair-cafe','hair-bob',
        'hair-ribbon','hair-aurora','hair-plait','hair-princess','hair-part','hair-comma','hair-frost','hair-cloud'].includes(hair);
      const independent=(hair,hat)=>recut(hair)||['hat-starlit','hat-blossom','hat-coast'].includes(hat);
      const {finishHat}=await import('./hat-details.mjs');
      const assets=new URL('./assets/studio-wardrobe/',location.href);
      const atlas=await (await fetch(new URL('manifest.json?v=38',assets))).json();
      const lengths=await (await fetch(new URL('long-hair-v2.json?v=10',assets))).json();
      Object.assign(atlas,lengths);
      const plan = buildAvatarQaPlan();
      const slots = new Map(), headshots = new Set(), capped = new Set();
      async function pixels(look, outfit, extra) {
        const c = await renderAvatarCanvas(look, {outfit, width:176, height:390, ...extra});
        try {
          if (c.dataset.avatarRenderer !== 'studio-canvas-v1') throw Error('Unexpected renderer');
          if (outfit.hat && (extra?.framing==='portrait' || extra?.focusSlot==='hat' || extra?.focusSlot==='hair')) {
            const pair=atlas[(look.body==='male'?'male-':'')+c.querySelector('[data-layer=hair]').dataset.item+'_'+outfit.hat];
            const [,y,,h]=c.dataset.avatarFrame.split(' ').map(Number);
            const top=1015+(y-1508)*.6183;
            if(top>pair[2]-3 || top+h*.6183<226) throw Error('Hat crown or chin cropped: '+outfit.hat);
          }
          if(extra?.focusSlot==='hair' && lengths[outfit.hair]){
            const [,y,,h]=c.dataset.avatarFrame.split(' ').map(Number);
            const back=lengths[outfit.hair+'-back'];
            if(1015+(y+h-1508)*.6183 < back[2]+back[6]+3) throw Error('Clipped ends '+outfit.hair);
          }
          const p = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          let visible = 0;
          for (let i=3;i<p.length;i+=4) if (p[i]>128) visible++;
          if (visible < 400) throw Error('Empty render '+JSON.stringify(outfit));
          return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',p))).join('.');
        } finally { c.width = c.height = 0; }
      }
      for (const sample of plan.cases) {
        const item = avatarItems.find(i => i.id === sample.isolate);
        const hash = await pixels(sample.look, sample.outfit, item ? {framing:'slot',focusSlot:item.slot} : {});
        if (item) {
          if (!slots.has(item.slot)) slots.set(item.slot,new Set());
          slots.get(item.slot).add(hash);
        }
      }
      for (const skin of skins) for (const face of faces)
        headshots.add(await pixels({skin:skin.id,face:face.id},starterOutfit,{framing:'portrait'}));
      const cuts = [...avatarItems.filter(i => i.slot === 'hair'),...longHair,...runwayHair];
      const fitted=runwayHair.filter(cut=>cut.body==='male').map(cut=>cut.id);
      const hats = [null,...avatarItems.filter(i => i.slot === 'hat').map(i=>i.id)];
      for (const hair of cuts) for (const hat of hats) capped.add(await pixels({body:hair.body},
        {...starterOutfit,hair:hair.id,hat},{framing:'portrait'}));
      const tones=new Set();
      for(const hair of longHair) for(const hat of hats){
        const outfit={...starterOutfit,hair:hair.id,hat};
        const id=hat?hair.id+'_'+hat:hair.id;
        if(!lengths[id]||!lengths[hair.id+'-back'])throw Error('Missing studio photo '+id);
        await pixels({},outfit,{framing:'slot',focusSlot:'hair'});
        if(hat)await pixels({},outfit,{framing:'slot',focusSlot:'hat'});
      }
      for(const skin of studioSkins) for(const face of faces){
        tones.add(await pixels({skin:skin.id,face:face.id},starterOutfit,{framing:'portrait'}));
      }
      // Look through the coat opening. Changing the jeans below the coat hem
      // would also change a full-body hash without ever revealing the waist.
      async function patch(outfit, box, picker=false, skin='peach', face='smile', highResolution=false, dyes) {
        const [x,y,w,h] = box, scale=.6183;
        const body=fitted.includes(outfit.hair)?'male':'female';
        const c=await renderAvatarCanvas({skin,face,body,dyes},{outfit, frame:[528+(x-340)/scale,
          1508+(y-1015)/scale,w/scale,h/scale],width:w,height:h,highResolution,
          ...(picker ? {framing:'slot',focusSlot:'bottom'} : {})});
        try { return c.getContext('2d').getImageData(0,0,c.width,c.height).data; }
        finally { c.width=c.height=0; }
      }
      function distance(a,b) {
        let total=0;
        for(let i=0;i<a.length;i+=4) {
          if(a[i+3]<240 || b[i+3]<240) throw Error('Unexpected hole in garment sample');
          total+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
        }
        return total/(a.length*.75);
      }
      const sheets=new Map();
      async function layerPatch(box,ids) {
        const c=document.createElement('canvas');
        c.width=box[2]; c.height=box[3];
        const ctx=c.getContext('2d');
        for(const id of ids.filter(Boolean)) {
          const [file,x,y,sx,sy,w,h]=atlas[id];
          if(!sheets.has(file)) {
            const image=new Image();
            image.src=new URL(file,assets);
            await image.decode();
            sheets.set(file,image);
          }
          if(id.includes('_hat-')&&!id.endsWith('-dye')){
            // Compare against the *fitted* exposure with the same lining.
            // The dye stencil can be packed on a different sheet and origin.
            const [hair,hat]=id.replace(/^male-/,'').split('_');
            const mask=await layerPatch([x,y,w,h],[id+'-dye']);
            const tile=document.createElement('canvas');
            tile.width=w;tile.height=h;
            const art=tile.getContext('2d',{willReadFrequently:true});
            art.drawImage(sheets.get(file),sx,sy,w,h,0,0,w,h);
            finishHat(art,hat,hair,atlas[id],1,mask,id.startsWith('male-'));
            ctx.drawImage(tile,x-box[0],y-box[1]);
            tile.width=tile.height=0;
          }else ctx.drawImage(sheets.get(file),sx,sy,w,h,x-box[0],y-box[1],w,h);
        }
        return ctx.getImageData(0,0,c.width,c.height).data;
      }
      for(const [body,wrong,expected] of [['male','hair-lilac','hair-part'],['female','hair-shadow','hair-cocoa']]){
        const bad={...starterOutfit,hair:wrong,hat:'hat-beret'};
        const good={...bad,hair:expected};
        const opt={framing:'portrait',zoom:true};
        if(await pixels({body},bad,opt)!==await pixels({body},good,opt))throw Error('Wrong model hair '+body);
      }
      // Measure the cloth before hands, hair or coat tails cover its outline.
      // The gap at the thigh is now centred at 344. The leg on the right
      // carries the weight while the near knee relaxes towards the viewer.
      // Each style is measured on both legs. Boot cuffs below the knee
      // (rider, watch) are part of the selected garment's silhouette.
      const {lowerFit,outfitFit}=await import('./avatar-garment-fit.mjs?v=2');
      const {wearables}=await import('./wardrobe-core.mjs');
      const {collectionCut}=await import('./collection-cuts.mjs');
      const silhouettes=new Map(wearables.filter(i=>i.body==='male'&&i.slot==='bottom')
        .map(i=>[i.regular?collectionCut(i).part:i.plate,lowerFit(i).silhouette]));
      // Knee and calf ranges in the 680 x 1060 camera, including ink.
      const bounds={slim:[51,59,41,50],tapered:[56,67,46,57],regular:[56,69,49,60],wide:[60,75,53,66]};
      const trousers=Object.keys(atlas).filter(k=>/^(mens-pants|look-trouser-)/.test(k)&&!k.includes('@'));
      for(const id of trousers){
        const width=300,split=344-170;
        const data=await layerPatch([170,585,width,325],[id]);
        for(const [from,to] of [[0,split],[split,width]]){
          function span(y){
            const row=(y-585)*width;
            let l=from,r=to-1;
            while(l<to && data[4*(row+l)+3]<128)l++;
            while(r>=from && data[4*(row+r)+3]<128)r--;
            if(l>=r)throw Error('Missing leg '+id+' at '+y);
            return {centre:170+(l+r)/2,width:r-l+1};
          }
          const centre=y=>span(y).centre;
          const fit=silhouettes.get(id), [minK,maxK,minC,maxC]=bounds[fit];
          const k=span(689).width,c=span(820).width;
          if(k<minK||k>maxK||c<minC||c>maxC||(fit==='tapered'&&k-c<6))
            throw Error('Wrong '+fit+' silhouette '+id+' knee='+k+' calf='+c);
          const thigh=centre(585),ankle=centre(909);
          if(from===0 ? Math.abs(centre(689)-ankle-50)>6 : Math.abs(thigh-386)>6)
            throw Error('Reversed or frontal stance '+id);
          for(const y of [689,709,737]){
            const axis=thigh+(ankle-thigh)*(y-585)/(909-585);
            if(Math.abs(centre(y)-axis)>8)throw Error('Knee out of line '+id+' at '+y);
          }
        }
      }
      // Gold uniform: compare the dyeable side panels and contact band to
      // the isolated trouser card. Check both densities, including the vent.
      let exposures=0;
      for(const bottom of ['m-bottom-denim','m-bottom-lilac','m-bottom-overall','m-bottom-check',
                           'm-moon-bridge-skirt-theme'])for(const hd of [false,true]){
        const outfit={hair:'hair-part',top:'m-citrus-lane-gold',bottom};
        const box=[252,461,180,102];
        const dressed=await patch(outfit,box,false,'peach','smile',hd);
        const dyed=await patch(outfit,box,false,'peach','smile',hd,{bottom:5});
        const bare=await patch(outfit,box,true,'peach','smile',hd);
        const at=(x,y)=>4*((y-box[1])*box[2]+x-box[0]);
        for(let y=466;y<=510;y++)for(let x=254;x<427;x++){
          if(y>=490 && x>347 && x<394)continue; // The walking vent exposes the fly.
          const k=at(x,y);
          if(dressed[k+3]>150 && Math.abs(dressed[k]-dyed[k])>3)
            throw Error('Exposed trouser through uniform '+[bottom,hd,x,y]);
        }
        // A covered waistband, two continuous upper thighs and a clear vent.
        let shade=0,slit=0;
        for(let y=497;y<=535;y++)for(let x=288;x<=407;x++){
          const k=at(x,y);
          if(dressed[k+3]<230)throw Error('Unseated hip '+[bottom,hd,x,y]);
          if(y>525&&y<531&&x>302&&x<333&&bare[k+1]-dressed[k+1]>=4)shade++;
          if(y>=510&&y<521&&x>356&&x<392&&Math.abs(dressed[k]-dyed[k])>6)slit++;
        }
        if(shade<24||slit<30)throw Error('Missing contact shade or slit '+[bottom,hd,shade,slit]);
        exposures++;
      }
      // A raised sleeve cap creates a step as the shoulder slopes outwards.
      for(const id of Object.keys(atlas).filter(k=>/^(mens-jacket|look-jacket-)\d+$/.test(k))){
        const data=await layerPatch([240,220,180,100],[id]);
        let drop=0;
        for(const side of [-1,1]){
          let last=0;
          for(let offset=45;offset<=85;offset++){
            const x=90+side*offset;
            let y=0;
            while(y<100 && data[4*(180*y+x)+3]<128)y++;
            if(y===100 || last-y>1)throw Error('Broken shoulder slope '+id+' at '+(240+x));
            if(offset===75)drop-=side*y;
            last=y;
          }
        }
        if(drop<3||drop>15)throw Error('Incorrect shoulder turn '+id);
        // The far sleeve used to make one continuous silhouette with the
        // hoodie and varsity body, even when the shoulder turn was correct.
        const arm=await layerPatch([380,411,70,21],[id]);
        for(const [row,min] of [[0,3],[20,5]]){
          const opaque=x=>arm[4*(70*row+x)+3]>=128;
          let end=0;
          while(end<70&&opaque(end))end++;
          let start=end;
          while(start<70&&!opaque(start))start++;
          if(!end||start===70||start-end<min)throw Error('Missing sleeve clearance '+id+' at '+(411+row));
        }
      }
      // Compare the two dyes in the final composite, including a fitted hat.
      // Eye colour must stay within the two irises and off closed eyelids.
      const portraitsHD=new Set(),gazeReference=new Map();
      for(const body of ['female','male'])for(const {id:face} of faces){
        const outfit={...starterOutfit,hair:body==='male'?'hair-part':'hair-lilac',hat:'hat-beret'};
        for(const {id:skin} of studioSkins)
          portraitsHD.add(await pixels({body,skin,face},outfit,{framing:'portrait',zoom:true,width:400,height:620}));
        for(const scale of [1,3]){
          const width=72*scale,height=50*scale;
          async function iris(eyes){
            const c=await renderAvatarCanvas({body,face,dyes:{eyes}},{outfit,width,height,
              frame:[528-32/.6183,1508-865/.6183,72/.6183,50/.6183]});
            try{return c.getContext('2d').getImageData(0,0,width,height).data;}
            finally{c.width=c.height=0;}
          }
          const red=await iris(5),blue=await iris(8);
          let near=0,far=0,nearX=0,farX=0,nearY=0,farY=0;
          for(let i=0;i<red.length;i+=4){
            if(Math.abs(red[i]-blue[i])<12)continue;
            const x=308+(i/4%width+.5)/scale, y=150+(Math.floor(i/4/width)+.5)/scale;
            if(face==='calm')throw Error('Dyed closed eyes '+body);
            // The shorter male lids leave less room for dye near the skin.
            if(body==='male'){
              if(x>=321.5&&x<=331.5&&y>=167&&y<=177){near++;nearX+=x;nearY+=y;}
              else if(x>=361&&x<=368.5&&y>=170.5&&y<=178.5){far++;farX+=x;farY+=y;}
              else throw Error('Male iris dye outside the eyes '+[face,scale,x,y]);
            }else if(x>=320&&x<=334&&y>=163&&y<=179){near++;nearX+=x;}
            else if(x>=360&&x<=371&&y>=169&&y<=184){far++;farX+=x;}
            else throw Error('Iris dye outside the eyes '+[body,face,scale,x,y]);
          }
          if(face!=='calm'&&Math.min(near,far)<8*scale*scale)
            throw Error('Missing iris '+[body,face,scale,near,far]);
          if(face==='calm')continue;
          // Compare horizontal sightlines on the shared studio camera. The
          // eyelid heights differ by design, so check the male tilt separately.
          const gaze=[nearX/near,farX/far],key=face+'@'+scale;
          if(body==='female')gazeReference.set(key,gaze);
          else{
            const ref=gazeReference.get(key);
            if(gaze.some((x,i)=>Math.abs(x-ref[i])>1.5))
              throw Error('Divergent gaze '+[key,...gaze,...ref]);
            const tilt=farY/far-nearY/near;
            if(tilt<.4 || tilt>3)throw Error('Uneven eye line '+[face,scale,tilt]);
            // A correctly placed dye mask can still sit over the wrong artwork.
            // Locate the undyed teal irises independently on the enlarged plate.
            if(scale===3){
              const original=await iris(undefined);
              const sums=[0,0],counts=[0,0];
              for(let i=0;i<original.length;i+=4){
                const x=308+(i/4%width+.5)/scale,y=150+(Math.floor(i/4/width)+.5)/scale;
                if(y<=165||y>=179||original[i+2]-original[i]<=27||original[i+1]-original[i]<=12)continue;
                const side=x<350?0:1;
                sums[side]+=x;counts[side]++;
              }
              if(gaze.some((x,i)=>!counts[i]||Math.abs(x-sums[i]/counts[i])>1))
                throw Error('Iris artwork and dye disagree '+key);
            }
          }
        }
      }
      // An @3 key in the catalog alone doesn't prove the zoomed renderer used it.
      for(const body of ['male','female']){
        // The original nose is retained at 3x. Eyes and lips are now dynamic.
        const id='peach-face-calm'+(body==='male'?'-male':'')+'@3';
        const [file,x,y,sx,sy]=atlas[id];
        const ref=new Image();
        ref.src=new URL(file,assets);
        await ref.decode();
        const c=await renderAvatarCanvas({body},{outfit:{...starterOutfit,hair:'hair-part',hat:'hat-beret'},
          frame:[528+9/.6183,1508-829/.6183,7/.6183,8/.6183],width:21,height:24,zoom:true});
        const ctx=c.getContext('2d');
        const nose=ctx.getImageData(0,0,21,24).data;
        ctx.drawImage(ref,sx+(349-x)*3,sy+(186-y)*3,21,24,0,0,21,24);
        if(distance(nose,ctx.getImageData(0,0,21,24).data)>2)throw Error('Lost portrait resolution '+id);
        c.width=c.height=0;
      }
      // Verify each active cut on the model it was photographed for.
      const female=['hair-lilac','hair-chocolate','hair-peach','hair-silver'];
      for(const [body,styles] of [['female',female],['male',fitted]])for(const hair of styles){
        const id=body==='male'?'male-'+hair:hair;
        const boxes=body==='male'?[[327,109,17,8],[293,140,6,10]]:[[340,109,17,10],[290,162,7,18]];
        for(const box of boxes){
          const patch=await layerPatch(box,[id]);
          if(patch.some((v,i)=>i%4===3 && v<220))throw Error('Gap at part or temple: '+id);
        }
        if(body==='male'){
          const box=[313,recut(hair)?98:109,35,11];
          const actual=await renderAvatarCanvas({body},{outfit:{...starterOutfit,hair},
            frame:[528-27/.6183,1508+(box[1]-1015)/.6183,35/.6183,11/.6183],width:35,height:11});
          const pixels=actual.getContext('2d').getImageData(0,0,35,11).data;
          if(distance(pixels,await layerPatch(box,[id]))>3)throw Error('Shared cut on male head '+hair);
          actual.width=actual.height=0;
        }
        for(const hat of hats.filter(Boolean)){
          const key=id+'_'+hat;
          const [file,x,y,sx,sy,w,h]=atlas[key+'@2'];
          const render=async dyes=>{
            const c=await renderAvatarCanvas({dyes,body},{
              outfit:{...starterOutfit,hair,hat},zoom:true,width:w,height:h,
              frame:[528+(x-340)/.6183,1508+(y-1015)/.6183,w/(2*.6183),h/(2*.6183)]});
            try{return c.getContext('2d').getImageData(0,0,w,h).data;}
            finally{c.width=c.height=0;}
          };
          const plain=await render(), dyed=await render({hair:9,tips:4});
          // Recut styles have no baked fringe in the crown. Compare their
          // opaque fabric against the standalone crown at exactly 2x, and
          // require a real dye response in the opening below the band.
          if(independent(hair,hat)){
            const cap=document.createElement('canvas');
            cap.width=w;cap.height=h;
            const c=cap.getContext('2d');
            c.setTransform(2,0,0,2,-2*x,-2*y);
            const layers=Object.create(atlas);
            for(const suffix of ['','@2','-dye','-dye@2'])layers[hair+'_'+hat+suffix]=atlas[key+suffix];
            await drawHat(c,hat,hair,body==='male',layers,async file=>{
              const image=new Image();image.src=new URL(file,assets);await image.decode();return image;
            },true);
            const reference=c.getImageData(0,0,w,h).data;
            let cloth=0,locks=0;
            for(let i=0;i<plain.length;i+=4){
              const delta=Math.abs(plain[i]-dyed[i])+Math.abs(plain[i+1]-dyed[i+1])+Math.abs(plain[i+2]-dyed[i+2]);
              if(reference[i+3]>=250){
                cloth++;
                if(delta>3*(256-reference[i+3])||Math.abs(plain[i]-reference[i])>256-reference[i+3])throw Error('Dyed crown '+key);
              }else if(delta>40)locks++;
            }
            if(cloth<3000||locks<650)throw Error('Missing fabric or fringe '+[key,cloth,locks]);
            cap.width=cap.height=0;
            continue;
          }
          const img=new Image();
          img.src=new URL(file,assets);
          await img.decode();
          const canvas=document.createElement('canvas');
          canvas.width=w;canvas.height=h;
          const ctx=canvas.getContext('2d',{willReadFrequently:true});
          const read=(u,v)=>{
            ctx.clearRect(0,0,w,h);
            ctx.drawImage(img,u,v,w,h,0,0,w,h);
            return ctx.getImageData(0,0,w,h).data;
          };
          const mask=read(...atlas[key+'-dye@2'].slice(3,5)),original=read(sx,sy);
          finishHat(ctx,hat,hair,atlas[key+'@2'],2,mask,body==='male');
          const colour=ctx.getImageData(0,0,w,h).data;
          let altered=0;
          for(let i=0;i<colour.length;i+=4){
           if(colour[i+3]!==original[i+3])throw Error('Alpha mismatch: '+key);
           const delta=Math.abs(colour[i]-original[i])+Math.abs(colour[i+1]-original[i+1])+Math.abs(colour[i+2]-original[i+2]);
           if(delta>8){
             if(mask[i+3]>12)throw Error('Exposed hair mismatch: '+key);
             altered++;
           }
          }
          if(altered<1000)throw Error('Insufficient details: '+key);
          let cloth=0,changed=0,visibleHair=0;
          for(let i=0;i<plain.length;i+=4){
            if((body==='male'||hat==='hat-sprout'||hat==='hat-wizard') && y+Math.floor(i/4/w)/2<124 && mask[i+3]>12)
              throw Error('Hair above the hat crown: '+key);
            // The fabric artwork has alpha 252–254 even in its solid panels.
            if(colour[i+3]<250)continue;
            const difference=Math.abs(plain[i]-dyed[i])+Math.abs(plain[i+1]-dyed[i+1])+Math.abs(plain[i+2]-dyed[i+2]);
            if(!mask[i+3]){
              cloth++;
              if(difference>6||Math.abs(plain[i]-colour[i])>5)throw Error('Hat paint or density mismatch: '+key);
            }else if(mask[i+3]>250){
              visibleHair++;
              if(difference>40)changed++;
            }
          }
          canvas.width=canvas.height=0;
          // Tapered sides expose the ear. Check coverage against the hair
          // actually visible under this brim, keeping the original floor for longer sides.
          const missing=body==='male'?visibleHair<800||changed<visibleHair*.85:changed<1800;
          if(cloth<3000||missing)throw Error('Insufficient hat or dyed hair: '+key+' '+cloth+'/'+changed);
        }
      }

      // A root colour and a tip colour must reach both sides of the coat.
      // The bow on the uncovered ponytail has its own undyed ribbon mask.
      for(const density of [1,2])for(const hair of ['hair-chocolate','hair-silver']){
        const long=hair==='hair-chocolate';
        const outfit={...starterOutfit,hair,hat:long?'hat-beret':null};
        const read=async dyes=>{
          const c=await renderAvatarCanvas({dyes},{outfit,zoom:density===2,
            frame:[528-155/.6183,1508-935/.6183,265/.6183,400/.6183],
            width:265*density,height:400*density});
          try{return c.getContext('2d').getImageData(0,0,c.width,c.height).data;}
          finally{c.width=c.height=0;}
        };
        const base=await read(),root=await read({hair:0}),tips=await read({hair:0,tips:9});
        function change(source,x,y,w,h){
          let sum=0;
          for(let u=x;u<x+w;u++)for(let v=y;v<y+h;v++){
            const k=4*((v-80)*density*265+(u-185))*density;
            sum+=Math.abs(tips[k+1]-source[k+1]);
          }
          return sum/(w*h);
        }
        if(long){
          if(change(root,202,330,44,100)<15 || change(root,264,185,55,110)<15)
            throw Error('Missing two-tone waves at '+density+'x');
        }else if(change(base,284,124,4,5)>3 || change(base,270,120,8,4)>3 || change(root,235,228,60,80)<20){
          throw Error('Ponytail or ribbon dye mask lost at '+density+'x');
        }
      }
      // Compare emitted pixels to the two real camera passes. This catches
      // a generic tinted cut or a length painted over the arm and neck.
      for(const {id:hair} of longHair) {
        const outfit={...starterOutfit,hair};
        const near=[292,156,8,11];
        const cropped=await layerPatch(near,[hair]);
        if(distance(cropped,await patch(outfit,near))>4)throw Error('Lost the near temple '+hair);
        const start=Math.max(330,lengths[hair][2]+lengths[hair][6]+2);
        const box=[186,start,296,486-start];
        const back=await layerPatch(box,[hair+'-back']);
        const shirt=await patch(starterOutfit,box);
        const dressed=await patch(outfit,box);
        let visible=0,behind=0;
        for(let i=0;i<back.length;i+=4){
          if(back[i+3]<248)continue;
          const exposed=shirt[i+3]===0;
          if(!exposed&&shirt[i+3]<254)continue;
          const ref=exposed?back:shirt;
          if(distance(ref.subarray(i,i+4),dressed.subarray(i,i+4))>5)
            throw Error('Incorrect depth at lower lock '+hair);
          if(exposed)visible++;else behind++;
        }
        if(visible<300||behind<400)throw Error('Missing shoulder overlap '+hair);
      }
      // A new hat can occupy space outside the original cap. Test the
      // actual boundary for this cut rather than a different hat's alpha.
      async function crown(hair,hat,[x,y,w,h]){
        const tile=document.createElement('canvas');
        tile.width=w;tile.height=h;
        const c=tile.getContext('2d');
        c.translate(-x,-y);
        await drawHat(c,hat,hair,false,atlas,async file=>{
          const image=new Image();image.src=new URL(file,assets);await image.decode();return image;
        },false);
        const pixels=c.getImageData(0,0,w,h).data;
        tile.width=tile.height=0;
        return pixels;
      }
      const cheek=[365,173,9,22], fringe=[314,132,9,9];
      // Compare the assembled outfit with a separate bare face, free of any
      // hat or hair. Its painted lashes are absent from the raw skin plate.
      const {studioSkin}=await import('./studio-palette.mjs?v=10');
      async function bareFace([x,y,w,h],skin,male){
        const rect=atlas[skin+'-face-calm'+(male?'-male':'')];
        if(!sheets.has(rect[0])){
          const image=new Image();
          image.src=new URL(rect[0],assets);
          await image.decode();
          sheets.set(rect[0],image);
        }
        const c=document.createElement('canvas');
        c.width=w;c.height=h;
        const ctx=c.getContext('2d');
        ctx.translate(-x,-y);
        studioSkin(ctx,sheets.get(rect[0]),rect,skin,'smile',undefined,1,male);
        const pixels=ctx.getImageData(0,0,w,h).data;
        c.width=c.height=0;
        return pixels;
      }
      const forehead=await layerPatch(fringe,['peach-face-calm']);
      const band=[307,121,32,19];
      let cheekFits=0, hatFits=0;

      for(const skin of ['peach','cocoa']) for(const hat of hats) {
        for(const {id:hair,body} of cuts) {
          const male=body==='male';
          const exposed=await bareFace(cheek,skin,male);
          const outfit={...starterOutfit,hair,hat};
          const error=distance(exposed,await patch(outfit,cheek,false,skin));
          if(error>5) throw Error(hair+'/'+hat+'/'+skin+' covered the far eye or cheek: '+error);
          if(!hat && skin==='peach' && recut(hair)){
            const temple=[298,116,24,19];
            const plain=await patch(outfit,temple);
            const tint=await patch(outfit,temple,false,skin,'smile',false,{hair:9});
            if(distance(plain,tint)<10)throw Error(hair+' lost the dyeable temple');
          }else if(!hat && skin==='peach' && (male
            ? distance(await layerPatch([298,139,6,10],['male-'+hair]),await patch(outfit,[298,139,6,10]))>5
            : distance(forehead,await patch(outfit,fringe))<15))
            throw Error(hair+' lost the foreground fringe');
          if(hat && skin==='peach') {
            // The decorated crown and fringe meet here. A hole exposes skin
            // and a loose hat drawn over a generic capped cut has different pixels.
            const actualBand=await patch(outfit,band);
            if(independent(hair,hat)){
              if(actualBand.some((v,i)=>i%4===3&&v<240))throw Error('Gap below band '+hair+'/'+hat);
              const bandSkin=await patch(outfit,band,false,'cocoa');
              const exposed=actualBand.filter((v,i)=>i%4===0&&Math.abs(v-bandSkin[i])>40).length;
              if(exposed>band[2]*band[3]*.15)throw Error('Exposed scalp under '+hair+'/'+hat);
            }else{
              const reference=await layerPatch(band,male?['peach-face-calm-male','male-'+hair+'_'+hat]:[hair+'_'+hat]);
              if(distance(reference,actualBand)>3)throw Error(hair+'/'+hat+' lost its fitted band');
            }
            if(hat==='hat-starlit'){
              const pupil=[323,169,8,5];
              const eye=await bareFace(pupil,skin,male);
              if(distance(eye,await patch(outfit,pupil))>3)throw Error('Star over eye '+hair);
            }
            if(hat==='hat-sprout'){
              const crown=[314,100,44,9];
              const cloth=await layerPatch(crown,[(male?'male-':'')+hair+'_'+hat]);
              const worn=await patch(outfit,crown);
              if(worn.some((v,i)=>i%4===3 && v>cloth[i]+12))throw Error('Scalp above bonnet '+hair);
            }
            if(hair==='hair-ribbon'||hair==='hair-moon'){
              const knot=[231,106,53,32];
              const cover=independent(hair,hat)?await crown(hair,hat,knot):await layerPatch(knot,[hair+'_'+hat]);
              const actual=await patch(outfit,knot);
              if(actual.some((v,i)=>i%4===3 && v>=120 && cover[i]<=16))throw Error('Exposed knot '+hair+'/'+hat);
            }
            if(hair==='hair-silver' && ['hat-sprout','hat-coast','hat-wizard','hat-cafe'].includes(hat)) {
              const air=await patch(outfit,[256,106,14,12]);
              const cap=independent(hair,hat)?await crown(hair,hat,[256,106,14,12]):null;
              if(air.some((v,i)=>i%4===3 && v>12 && (!cap||cap[i]<12))) throw Error('Ponytail protrudes above '+hat);
            }
            hatFits++;
          }
          cheekFits++;
        }
      }
      const tops=avatarItems.filter(i=>i.slot==='top');
      const bottoms=avatarItems.filter(i=>i.slot==='bottom');
      function sample(data,box,x,y) {
        const offset=4*((y-box[1])*box[2]+x-box[0]);
        return data.subarray(offset,offset+4);
      }
      const eyewear=[301,165,71,26], birdHead=[276,232,8,7];
      const plumage=await layerPatch(birdHead,['acc-bird']);
      let portraits=0, strapFits=0;
      for(const {id:hair} of cuts) for(const hat of hats) {
        const outfit={...starterOutfit,hair,hat};
        const skin=skins[portraits%skins.length].id, face=faces[portraits%faces.length].id;
        const bare=await patch(outfit,eyewear,false,skin,face);
        const worn=await patch({...outfit,accessory:'acc-glasses'},eyewear,false,skin,face);
        const change=(x,y)=>distance(sample(bare,eyewear,x,y),sample(worn,eyewear,x,y));
        if(change(327,171)>2 || change(366,176)>2 ||
           change(350,170)<9 || change(354,176)<9 || change(327,187)<9)
          throw Error(hair+'/'+hat+' lost the bridge, eyewire or clear view of a pupil');
        if(!hat && ((hair==='hair-cocoa' && change(304,168)>3) ||
                    (hair==='hair-silver' && change(304,168)<12)))
          throw Error(hair+' did not seat the visible temple arm against the side of the head');
        if(distance(plumage,await patch({...outfit,accessory:'acc-bird'},birdHead))>7)
          throw Error(hair+'/'+hat+' obscured the perched bird');
        portraits++;
      }
      const shoulder=[370,234,22,46], feet=[264,265,22,15];
      const toes=await layerPatch(feet,['acc-bird']);
      for(const {id:top} of tops) {
        const outfit={...starterOutfit,top};
        const sleeve=await patch(outfit,feet);
        const bird=await patch({...outfit,accessory:'acc-bird'},feet);
        for(const [x,y] of [[272,275],[281,272]]) {
          if(sample(sleeve,feet,x,y)[3]<245 ||
             distance(sample(toes,feet,x,y),sample(bird,feet,x,y))>12)
            throw Error('Bird feet lost contact with '+top);
        }
        for(const bottom of ['bottom-denim','bottom-overall']) {
          const look={...outfit,bottom}, bare=await patch(look,shoulder);
          for(const bag of avatarItems.filter(i=>i.slot==='accessory' && i.style==='bag')) {
            const worn=await patch({...look,accessory:bag.id},shoulder);
            let seated=0;
            for(let x=377;x<=383;x++) {
              let edge;
              for(let y=shoulder[1];y<shoulder[1]+shoulder[3];y++) {
                const shirt=sample(bare,shoulder,x,y), strap=sample(worn,shoulder,x,y);
                if(shirt[3]<8 && strap[3]>16) throw Error(bag.id+' floated above '+top);
                if(edge===undefined && shirt[3]>246) edge=y;
              }
              if(edge===undefined) throw Error('Missing shoulder on '+top);
              if(distance(sample(bare,shoulder,x,edge+1),sample(worn,shoulder,x,edge+1))>8) seated++;
            }
            if(seated<3) throw Error(bag.id+' stopped short of the shoulder on '+top);
            strapFits++;
          }
        }
      }
      // Inspect shape independently of dye. The rear panels must stay under
      // the hands and bottoms, including at thumbnail and portrait densities.
      let station=0;
      for(const body of ['female','male'])for(const density of [1,2]){
        const male=body==='male',prefix=(male?'m-':'')+'starlight-station-';
        const outfit={...starterOutfit,hair:'hair-dandy',hat:'hat-beret',
          top:prefix+'couture',bottom:prefix+'skirt',shoes:prefix+'shoe'};
        async function look(top,color){
          const c=await renderAvatarCanvas({body,dyes:{top:color}},{
            outfit:{...outfit,top},width:440*density,height:540*density,
            frame:[528-228/.6183,1508-805/.6183,440/.6183,540/.6183],zoom:density===2});
          try{
            const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            return (x,y)=>{
              const index=4*((y-210)*440*density+x-112)*density;
              return data.subarray(index,index+4);
            };
          }finally{c.width=c.height=0;}
        }
        const ordinary=await look(prefix+'top',5);
        const warm=await look(outfit.top,5),cool=await look(outfit.top,8);
        // Sample the open part of the train, clear of the turned gold welt.
        const tail=male?[249,535]:[203,604],front=male?[307,384]:[278,302];
        if(ordinary(...tail)[3]>5 || distance(warm(...tail),cool(...tail))<18 ||
            distance(warm(...front),cool(...front))<18)throw Error('Station cut or dye '+[body,density]);
        for(const [x,y] of [[182,518],[465,515],[332,231],[309,553],male?[333,375]:[334,283]]){
          if(distance(warm(x,y),cool(x,y))>7)throw Error('Station dye spilled '+[body,density,x,y]);
        }
        const card=await renderAvatarCanvas({body,dyes:{top:5}},{outfit,width:176,height:176,framing:'slot',focusSlot:'top',thumbnail:true});
        try{
          const {width:w,height:h}=card;
          const pixels=card.getContext('2d').getImageData(0,0,w,h).data;
          // Even the knit visible between the two cape panels follows the dye.
          const centre=4*(Math.floor(h*.41)*w+Math.floor(w/2));
          if(!male && pixels[centre]-pixels[centre+2]<16)throw Error('Undyed station card knit');
          let atHem=0;
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            if(pixels[4*(y*w+x)+3]<128)continue;
            if(Math.min(x,y,w-x-1,h-y-1)<2)throw Error('Clipped station card '+body);
            if(y>h*.82)atHem++;
          }
          if(atHem<30)throw Error('Missing tails in top card '+body);
        }finally{card.width=card.height=0;}
        station++;
      }

      // Locate the actual skin/cloth seam by changing only skin. A flat bar
      // over the neck used to pass the opacity and dye checks at both scales.
      const collars=['m-top-stripe','m-top-coral','m-top-mint','m-top-nocturne',
        'm-top-night','m-starlight-station-couture'];
      for(const top of collars)for(const scale of [1,2]){
        const frame=[528-55/.6183,1508-801/.6183,90/.6183,88/.6183];
        async function throat(skin){
          const c=await renderAvatarCanvas({body:'male',skin},
            {outfit:{...starterOutfit,top,hair:'hair-part'},frame,width:90*scale,height:88*scale,zoom:scale===2});
          try{return c.getContext('2d').getImageData(0,0,c.width,c.height).data;}
          finally{c.width=c.height=0;}
        }
        const a=await throat('peach'),b=await throat('cocoa');
        function rim(x){
          let edge;
          for(let y=230;y<=278;y++){
            const i=4*scale*((y-214)*90*scale+x-285);
            if(a[i+3]<238||b[i+3]<238)throw Error('Neck gap '+[top,scale,x,y]);
            const skin=Math.abs(a[i]-b[i])>26;
            if(!skin && !edge)edge=y;
            if(skin && edge)throw Error('Skin below collar '+[top,scale,x,y]);
          }
          if(!edge||edge<234||edge>268)throw Error('Missing collar '+[top,scale,x]);
          return edge;
        }
        const left=rim(319),front=rim(335),right=rim(344);
        if(front-left<5 || right-left<3 || front<=right)
          throw Error('Flat or reversed collar '+[top,scale,left,front,right]);
      }
      // Both dress forms use the same hand cast. Check at actual camera
      // density, with the fitted hat on so it cannot disable the HD suit.
      let tailoring=0;
      for(const body of ['male','female'])for(const scale of [1,2]){
        const outfit={...starterOutfit,top:'top-night',hair:'hair-part',hat:'hat-beret'};
        const frame=[528-172/.6183,1508-792/.6183,310/.6183,322/.6183];
        async function suit(skin,dyes,accessory=null,bottom='bottom-denim'){
          const c=await renderAvatarCanvas({body,skin,dyes},{frame,width:310*scale,height:322*scale,
            zoom:scale===2,outfit:{...outfit,bottom,accessory}});
          try{
            const stride=c.width;
            const data=c.getContext('2d').getImageData(0,0,stride,c.height).data;
            return (x,y)=>{
              const k=((y-223)*scale*stride+(x-168)*scale)*4;
              return data.subarray(k,k+4);
            };
          }finally{c.width=c.height=0;}
        }
        const base=await suit('peach'),dark=await suit('cocoa');
        const rim=body==='male'?260:241;
        for(const x of [319,330,344]){
          if(distance(base(x,231),dark(x,231))<15||distance(base(x,rim),dark(x,rim))>3)
            throw Error('Collar depth '+[body,scale,x]);
        }
        for(const [x,y,slope] of [[193,490,-.48],[451,484,.39]]){
          for(let i=-20;i<=22;i++){
            if(base(x+Math.round(i*slope),y+i)[3]<245)throw Error('Open cuff '+[body,scale,x,i]);
          }
        }
        const warm=await suit('peach',{top:5,bottom:8});
        const cool=await suit('peach',{top:8,bottom:5});
        // The turned lapel now puts the fixed champagne piping at (311,325).
        // Check both cloth panels and protect the trim from the dye.
        const panels=body==='male'?[304,317]:[298];
        if(body==='male'&&distance(warm(311,325),cool(311,325))>=distance(warm(304,325),cool(304,325)))
          throw Error('Missing lapel piping '+scale);
        if(panels.some(x=>distance(warm(x,325),cool(x,325))<18) || distance(warm(350,536),cool(350,536))<18)
          throw Error('Lost tailoring dye '+[body,scale]);
        const bag=await suit('peach',undefined,'acc-bag');
        for(let x=377;x<=383;x++)for(let y=234;y<270;y++){
          if(base(x,y)[3]<5&&bag(x,y)[3]>35)throw Error('Floating strap '+[body,scale,x,y]);
        }
        if(body==='female'){
          // Hold the denim dye fixed. Only the wool changes colour, leaving
          // the star, exposed ribbing, shirt and jeans in the opening intact.
          const blue=await suit('peach',{top:8,bottom:8});
          for(const [x,y] of [[327,304],[322,245],[330,253],[365,410],[360,528],[337,404],[297,514]]){
            if(distance(warm(x,y),blue(x,y))>3)
              throw Error('Coat dye crossed the facing '+[scale,x,y]);
          }
          // Cloth bends at the waist, the six metal settings keep their
          // diameter. Allow foreshortening on the far side of the coat.
          for(const [cx,cy] of [[337,404],[335,458],[330,513],[403,408],[417,461],[418,514]]){
            let left=9,right=-9,top=10,bottom=-10;
            for(let dy=-10;dy<=10;dy+=1/scale)for(let dx=-8;dx<=8;dx+=1/scale){
              const [r,g,b]=base(cx+dx,cy+dy);
              if(r<160 || r-b<40 || g-b<15)continue;
              left=Math.min(left,dx); right=Math.max(right,dx);
              top=Math.min(top,dy); bottom=Math.max(bottom,dy);
            }
            const width=right-left+1/scale,height=bottom-top+1/scale;
            if(width<(cx<370?10:6) || width>14 || height<10 || height>14)
              throw Error('Distorted coat button '+[scale,cx,cy,width,height]);
          }
          // Follow each roll towards the knit at native density. A detached
          // lapel produces a second island of wool after the first cream gap.
          for(let y=343;y<=371;y+=1/scale){
            for(const [start,step] of [[335,1],[400,-1]]){
              let edge;
              for(let x=start;(370-x)*step>=0;x+=step/scale){
                const green=base(x,y)[1];
                if(green>168)edge??=x;
                else if(green<125 && edge!==undefined)
                  throw Error('Detached coat lapel '+[scale,x,y]);
              }
              if(edge===undefined || (y===350 && (step===1 ? edge<346 || edge>351 : edge<=385)))
                throw Error('Misplaced coat opening '+[scale,start,y,edge]);
            }
          }
          const skirt=await suit('peach',{bottom:8},null,'bottom-overall');
          const bib=await suit('peach',{bottom:5},null,'bottom-overall');
          // Both straps disappear under the lapels. Changing the lower dye
          // must leave even the antialiased piping alone at native density.
          for(const [left,right,start,limit] of [[296,326,260,309],[380,396,260,291]]){
            for(let y=start;y<limit;y+=1/scale)for(let x=left;x<right;x+=1/scale){
              const other=bib(x,y);
              if(skirt(x,y).some((channel,k)=>Math.abs(channel-other[k])>3))
                throw Error('Bib dye on coat lapel '+[scale,x,y]);
            }
          }
          // The near roll climbs diagonally across the ribbing. A second
          // exposure leaves a level shelf at y=248 or two trim lines.
          for(const look of [base,bib]){
            if(look(314,245)[0]>165 || look(322,245)[0]<195 || look(330,253)[0]<195)
              throw Error('Coat collar lost the turn around the neck at scale '+scale);
            for(const [y,left,right,edge] of [[271,294,316,299],[277,366,384,372]]){
              let peaks=0, bright=false;
              for(let x=left;x<=right;x+=1/scale){
                const red=look(x,y)[0];
                if(red>140 && !bright){
                  if(Math.abs(x-edge)>2)throw Error('Detached lapel trim '+[scale,x,y]);
                  peaks++;
                }
                bright=red>140;
              }
              if(peaks!==1)throw Error('Expected one lapel edge '+[scale,y,peaks]);
            }
          }
          if(distance(skirt(375,349),bib(375,349))<15||distance(skirt(328,304),bib(328,304))>3)
            throw Error('Overalls crossed the facing at scale '+scale);
        }
        tailoring++;
      }

      // Exercise the same three light channels used by both theme collections.
      // Changing pigment should leave gold in shadow and in direct light intact.
      {
        const {paintMenswear}=await import('./menswear-paint.mjs?v=5');
        const {materialPass}=await import('./wardrobe-materials.mjs?v=11');
        const swatch=document.createElement('canvas');
        swatch.width=3;swatch.height=1;
        const c=swatch.getContext('2d',{willReadFrequently:true});
        const source=new ImageData(new Uint8ClampedArray([192,0,0,255, 0,0,128,255, 0,0,255,255]),3,1);
        function hardware(color){
          c.putImageData(source,0,0);
          paintMenswear(c,swatch,[null,0,0,0,0,3,1],{slot:'top',color});
          return c.getImageData(0,0,3,1).data;
        }
        const warm=hardware('#d06030'),cool=hardware('#3060d0');
        if(warm[0]-cool[0]<80 || warm.slice(4).some((v,i)=>v!==cool[i+4]) || warm[4]>=125 || warm[10]<170)
          throw Error('Metal in shadow or direct light lost its separation from dye');
        // Moving a tile inside an atlas must not restart the print. The
        // orientation comes from the sleeve, front or trouser leg in camera space.
        for(const density of [1,2])for(const [slot,left,top] of [['top',300,331],['bottom',252,614]]){
          function textile(pattern,x,y,w,h){
            swatch.width=w*density;swatch.height=h*density;
            c.fillStyle='#b50000';c.fillRect(0,0,swatch.width,swatch.height);
            const item={body:'male',slot,color:'#304a81',pattern};
            c.setTransform(density,0,0,density,-x*density,-y*density);
            paintMenswear(c,swatch,[null,x,y,0,0,swatch.width,swatch.height],item,null,density);
            return c.getImageData((left-x)*density,(top-y)*density,52*density,49*density).data;
          }
          for(const pattern of [0,1,2,3,4]){
            const cloth=textile(pattern,left-24,top-31,100,96);
            const crop=textile(pattern,left,top,52,49);
            if(cloth.some((n,i)=>n!==crop[i]))throw Error('Print shifted on crop '+[slot,pattern,density]);
            const red=cloth.filter((_,i)=>i%4===0);
            if(Math.max(...red)-Math.min(...red)<12)throw Error('Missing print '+[slot,pattern,density]);
          }
        }
        // A printed pullover and a pleated skirt share a 680 x 1060
        // camera. Moving an atlas crop must not restart the print.
        const {drawFabric}=await import('./wardrobe-fabric.mjs?v=9');
        for(const density of [1,2])for(const [slot,block,left,top] of [
          ['top','top-coral',231,350],['bottom','bottom-check',313,531]
        ]){
          async function sampleCloth(pattern,pad){
            const w=(48+pad)*density;
            const h=(42+pad)*density;
            swatch.width=w;swatch.height=h;
            const x=left-pad,y=top-pad;
            c.fillStyle='#878797';c.fillRect(0,0,w,h);
            c.setTransform(density,0,0,density,-x*density,-y*density);
            const item={slot,pattern,color:'#354574'};
            await drawFabric(c,swatch,['',x,y,0,0,w,h],item,null,{upperBlock:block,density});
            return c.getImageData(pad*density,pad*density,48*density,42*density).data;
          }
          for(const pattern of [0,1,2,3,4,5]){
            const a=await sampleCloth(pattern,0),b=await sampleCloth(pattern,13);
            const red=a.filter((_,i)=>i%4===0);
            if(a.some((n,i)=>n!==b[i])||Math.max(...red)-Math.min(...red)<12)
              throw Error('Missing or shifted print on '+[block,pattern,density]);
          }
        }
        // Body folds stop behind a bib. The raglan sleeve still receives the
        // same broad light on a paired photo with either lower garment.
        for(const density of [1,2]){
          swatch.width=300*density;swatch.height=240*density;
          function jersey(bib){
            c.fillStyle='#595959';c.fillRect(110*density,0,180*density,swatch.height);
            const top='top-mint',bottom=bib?'bottom-overall':'bottom-check';
            materialPass(top+'_'+bottom,{top,bottom},{top:{},bottom:{}},1,{lower:{bib}})(c,145,230,density);
            const read=(x,y,k=0)=>c.getImageData(x*density,y*density,1,1).data[k];
            return [read(128,95),read(170,150),read(104,116,3)];
          }
          const plain=jersey(false),tucked=jersey(true);
          if(plain[0]<108 || plain[0]!==tucked[0] || plain[1]>=tucked[1] || tucked[1]!==89 || plain[2] || tucked[2])
            throw Error('Cotton finish crossed the silhouette or bib at '+density+'x');
        }
        swatch.width=swatch.height=0;
      }

      // Identical violet dye should leave ribs, rivets, the short toe
      // reflection and the long satin fold visible on both dress forms.
      let textiles=0;
      for(const body of ['female','male'])for(const scale of [1,2]){
        const male=body==='male';
        const look={top:male?'top-mint':'top-coral',bottom:'bottom-denim',shoes:'shoes-red'};
        const dyes={top:7,bottom:7,shoes:7};
        async function materialSample(equipped,[x,y,w,h]){
          const c=await renderAvatarCanvas({body,dyes,equipped},{width:w*scale,height:h*scale,
            frame:[528+(x-340)/.6183,1508+(y-1015)/.6183,w/.6183,h/.6183],zoom:scale===2});
          try{
            const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            let peak=0,contrast=0,sum=0;
            for(let i=0;i<data.length;i+=4){
              peak=Math.max(peak,data[i]);
              sum+=data[i];
              if(i%(c.width*4)>=8*scale)contrast+=Math.abs(data[i]-data[i-8*scale]);
            }
            const area=c.width*c.height;
            return {peak,contrast:contrast/area,mean:sum/area};
          }finally{c.width=c.height=0;}
        }
        const rib=await materialSample(look,male?[289,455,106,9]:[310,461,54,13]);
        const rivet=await materialSample(look,male?[287,493,11,11]:[293,492,11,11]);
        // The men's lace-up toe is centered at x=225. Its short reflection
        // curves from x=203 toward x=234 above the stitched edge of the toe.
        const toe=await materialSample(look,male?[207,975,17,7]:[205,982,36,16]);
        const silk={...look,bottom:male?'rose-silk-skirt':'bottom-nocturne'};
        const bright=await materialSample(silk,male?[276,570,23,37]:[339,575,36,60]);
        const dim=await materialSample(silk,male?[310,570,8,37]:[336,575,8,60]);
        if(rib.contrast<6 || rivet.peak<180 || toe.mean<(male?148:55) || bright.mean-dim.mean<33)
          throw Error('Material lost after dye '+JSON.stringify({body,scale,rib,rivet,toe,bright,dim}));
        textiles++;
      }
      let shoulderFits=0;
      const capBox=[256,248,140,48];
      for (const {id:top} of tops) for (const {id:bottom} of bottoms) {
        const silhouette=await patch({...starterOutfit,top,bottom},capBox);
        // Trace each outer seam away from the neck. A detached sleeve cap
        // rises again past the inset, even if the total shoulder width fits.
        for (const columns of [[279,275,270,265,260],[374,379,385,392]]) {
          const crest=columns.map(x=>{
            for(let y=248;y<296;y++) if(sample(silhouette,capBox,x,y)[3]>220) return y;
            throw Error('Open shoulder on '+top+'/'+bottom);
          });
          if(crest.some((y,i)=>i && y<crest[i-1]-1) || crest.at(-1)-crest[0]<9)
            throw Error('Sleeve rises away from its armhole on '+top+'/'+bottom);
        }
        shoulderFits++;
      }
      const tee={...starterOutfit,top:'top-stripe'};
      const hem=[257,340,5,3];
      const cloth=await patch(tee,hem);
      for(const {id:skin} of skins) {
        if(distance(cloth,await patch(tee,hem,false,skin))>2 || cloth[0]<200)
          throw Error('Empty lining or skin painted on the short sleeve');
        for(const opening of [[255,352,4,3],[417,374,4,3]]) {
          if(distance(await patch(tee,opening,false,skin),await layerPatch(opening,[skin+'-arms']))>5)
            throw Error('Sleeve holdout tinted the exposed '+skin+' arm');
        }
      }
      // The original gesture has two separate fingertips beside each open
      // space. Exercise the actual wardrobe composition with every sleeve.
      const palms=[[158,567,3,2],[173,567,3,2],[464,562,3,2],[484,562,3,2]];
      const fingerGaps=[[166,567,2,2],[475,562,3,2]];
      const joins=[[193,490],[451,484]];
      let handFits=0;
      for(const {id:skin} of skins) for(const {id:top} of tops) {
        const outfit={...starterOutfit,top,bottom:'bottom-denim'};
        for(const box of palms) {
          if(distance(await patch(outfit,box,false,skin),await layerPatch(box,[skin+'-hands']))>4)
            throw Error(top+'/'+skin+' lost a visible fingertip at '+box);
        }
        for(const box of fingerGaps) {
          if((await patch(outfit,box,false,skin)).some((v,i)=>i%4===3 && v>35))
            throw Error(top+' joined the relaxed fingers at '+box);
        }
        for(const [i,[x,y]] of joins.entries()) {
          const box=[x-10,y-9,22,26];
          const joined=await patch(outfit,box,false,skin);
          let previous;
          for(let row=0;row<26;row++) {
            const col=10+Math.round((row-9)*(i===0 ? -.54 : .39));
            const offset=(row*22+col)*4;
            if(joined[offset+3]<240) throw Error(top+' gap at wrist '+i);
            if(top==='top-stripe' && previous!==undefined && Math.abs(joined[offset]-previous)>29)
              throw Error('Ink crosses the bare wrist on side '+i);
            previous=joined[offset];
          }
        }
        handFits++;
      }
      const waist=[355,510,25,36], lapel=[290,510,14,20];
      const coat={...starterOutfit,top:'top-night',bottom:'bottom-denim'};
      async function originalStudy(name,box) {
        const image=new Image();
        image.src=new URL('./assets/avatar-studio/'+name+'.webp',location.href);
        await image.decode();
        const canvas=document.createElement('canvas');
        canvas.width=box[2]; canvas.height=box[3];
        const ctx=canvas.getContext('2d');
        ctx.drawImage(image,...box,0,0,canvas.width,canvas.height);
        return ctx.getImageData(0,0,canvas.width,canvas.height).data;
      }
      // The original studies include the body and whole outfit in one exposure.
      if(distance(await originalStudy('coat',waist),await patch(coat,waist))>12)
        throw Error('The assembled coat opening no longer shows the reference denim');
      // Compare the original skin seat. Below y=244 the coat now has
      // a different folded lapel and ribbing, checked at both scales above.
      for(const [top,study,tolerance,height] of [['top-mint','hoodie',9,27],['top-night','coat',7,16]]) {
        const throat=[316,228,30,height];
        const error=distance(await originalStudy(study,throat),await patch({...coat,top},throat));
        if(error>tolerance) throw Error(top+' neckline differs from the dressed model by '+error);
      }
      // Approved front rims in the studio camera at x=316, 328 and 344.
      // Compare the same pixel across skin selections on each side of the rim.
      const rims={
        'top-stripe':[263,262,258], 'top-coral':[265,266,265],
        'top-coast':[256,258,258], 'top-blossom':[258,260,259],
        'top-forest':[248,251,251], 'top-starlit':[246,249,249],
        'top-cafe':[249,251,250], 'top-mint':[244,247,247], 'top-night':[235,236,235]
      };
      const neckBox=[314,224,33,51];
      function neckPixel(data,x,y) {
        const index=((y-neckBox[1])*neckBox[2]+x-neckBox[0])*4;
        return data.subarray(index,index+4);
      }
      let necklines=0;
      for(const {id:top} of tops) for(const bottom of ['bottom-denim','bottom-overall']) {
        const outfit={...starterOutfit,top,bottom};
        const baseline=await patch(outfit,neckBox);
        for(const {id:skin} of skins) {
          const actual=skin==='peach' ? baseline : await patch(outfit,neckBox,false,skin);
          for(const [i,x] of [316,328,344].entries()) {
            const edge=rims[top][i];
            const compare=y=>distance(neckPixel(actual,x,y),neckPixel(baseline,x,y));
            if((skin!=='peach' && compare(edge-4)<3) || compare(edge+4)>2)
              throw Error([top,bottom,skin].join('/')+' lost the neck or front collar at x='+x);
          }
          necklines++;
        }
      }
      // The raised denim corner used to punch through the near seam of
      // seven shirts. A different bottom should change the thigh only.
      for(const top of ['top-stripe','top-coral','top-blossom','top-cafe','top-coast','top-starlit','top-forest']){
        const jeans={...starterOutfit,top,bottom:'bottom-denim'},skirt={...jeans,bottom:'bottom-check'};
        const diff=async box=>distance(await patch(jeans,box),await patch(skirt,box));
        const hem=[289,471,4,5];
        const stain=distance(await patch(jeans,hem),await patch(jeans,hem,false,'peach','smile',false,{bottom:5}));
        if(stain>1)throw Error('Jeans dye reached the lower corner of '+top);
        if(await diff([288,461,7,8])>6 || await diff([334,538,10,10])<35)
          throw Error('Denim crossed the left shirt seam or disappeared under '+top);
      }
      for(const [top,trim,cloth] of [
        ['top-blossom',[381,361,3,3],[352,376,10,8]],
        ['top-cafe',[329,335,4,4],[354,336,6,5]],
        ['top-starlit',[361,289,3,4],[350,352,10,7]]
      ]){
        const sample=(box,dyes)=>patch({...starterOutfit,top},box,false,'peach','smile',false,dyes);
        const delta=async box=>distance(await sample(box),await sample(box,{top:8}));
        if(await delta(trim)>5 || await delta(cloth)<9)throw Error('Lost trim separation on '+top);
      }
      // A change of trouser dye must be invisible below the boot rim.
      // Check opacity separately so an erased ankle cannot pass.
      for(const bottom of ['bottom-denim','bottom-overall'])for(const hd of [false,true]){
        const worn={...starterOutfit,bottom,shoes:'shoes-forest-theme'};
        const sample=(box,dyes)=>patch(worn,box,false,'peach','smile',hd,dyes);
        const foot=[340,880,80,50],original=await sample(foot),dyed=await sample(foot,{bottom:5});
        if(original.some((v,i)=>v!==dyed[i]))throw Error(bottom+' protrudes past the boot');
        for(const leg of [[371,786,17,145],[212,816,21,100]]){
          if((await sample(leg)).some((v,i)=>i%4===3&&v<245))throw Error(bottom+' has a gap in the boot');
        }
      }
      const coatFront=await patch(coat,lapel);
      let garments=0;
      for(const bottom of bottoms) {
        const outfit={...coat,bottom:bottom.id};
        const print=await patch(outfit,waist,true);
        for(const top of tops) {
          const difference=distance(print,await patch({...outfit,top:top.id},waist));
          if(difference>15) throw Error(top.id+' hid '+bottom.id+' at the waist: '+difference);
          garments++;
        }
        if(distance(coatFront,await patch(outfit,lapel))>6) throw Error('Bottom obscured coat front');
      }
      // For each open hem, check the fabric just above and the actual bare leg
      // just below it. Sample both thighs in the normal dressed view.
      const hemHeights = {
        'bottom-check':[599,599], 'bottom-blossom':[613,608], 'bottom-coast':[596,594],
        'bottom-starlit':[619,616], 'bottom-forest':[623,621], 'bottom-cafe':[600,597],
        'bottom-lilac':[612,606]
      };
      let hemFits=0;
      for(const [bottom,edges] of Object.entries(hemHeights)) {
        const outfit={...starterOutfit,top:'top-stripe',bottom};
        for(const [i,x] of [310,383].entries()) {
          const y=edges[i], inside=[x-1,y-5,3,2], outside=[x-1,y+5,3,2];
          const peach=await patch(outfit,inside);
          for(const {id:skin} of skins) {
            if(distance(peach,await patch(outfit,inside,false,skin))>2)
              throw Error(bottom+' thigh breaks through its hem at '+x);
            if(distance(await layerPatch(outside,[skin+'-legs']),await patch(outfit,outside,false,skin))>5)
              throw Error(bottom+' hem hides the exposed '+skin+' thigh at '+x);
            hemFits++;
          }
        }
      }
      const shorts={...starterOutfit,top:'top-stripe',bottom:'bottom-lilac'};
      if((await patch(shorts,[345,603,2,2])).some((v,i)=>i%4===3 && v>20))
        throw Error('Rolled cuffs are joined across the gap between the thighs');
      // Follow both straps from the shoulder to the buckles on the dressed
      // model. The isolated card supplies the original print at these points.
      const bibBox=[277,263,159,118];
      const overalls={...starterOutfit,bottom:'bottom-overall'};
      const bibPrint=await patch(overalls,bibBox,true);
      // On the widest part of the torso the old bib was only 85 pixels wide.
      // Require a continuous front, then follow it onto both sides when worn.
      for(const [y,minWidth] of [[332,126],[345,136],[365,124]]) {
        let width=0, longest=0;
        for(let x=bibBox[0];x<bibBox[0]+bibBox[2];x++) {
          width=sample(bibPrint,bibBox,x,y)[3]>=230 ? width+1 : 0;
          longest=Math.max(longest,width);
        }
        if(longest<minWidth) throw Error('Overall side panels stop short at '+y);
      }
      let bibFits=0;
      for(const {id:top,style} of tops) {
        const worn=await patch({...overalls,top},bibBox);
        // Probe inside the re-fitted far edge (x=413/414/408 at the
        // three heights). The previous x=422 is now sleeve or open air.
        const anchors=[[375,349],[386,332]];
        if(style!=='coat') anchors.push([286,270],[296,280],[299,295],[305,319],
          [379,266],[391,282],[396,291],[401,307],
          [297,332],[411,332],[292,345],[304,345],[405,345],[412,345],
          [300,365],[406,365]);
        for(const [x,y] of anchors) {
          if(distance(sample(worn,bibBox,x,y),sample(bibPrint,bibBox,x,y))>26)
            throw Error(top+' lost the bib print or its fastening at '+x+','+y);
        }
        if(style==='coat') {
          const outer=[306,270,5,5];
          if(distance(await patch({...overalls,top},outer),await patch({...starterOutfit,top},outer))>6)
            throw Error('Overall strap broke through the near coat lapel');
        }
        bibFits++;
      }
      // The original bib extends behind a knitted sleeve. Changing its
      // dye should affect the pocket but never the cream or pink sleeve.
      for(const top of ['top-cafe','top-blossom','top-coral','top-forest','top-coast','top-starlit']){
        const sampleDye=(bottom,box)=>patch({...overalls,top},box,false,'peach','smile',false,{top:6,bottom});
        const arm=[411,372,7,7],pocket=[377,342,8,14];
        if(distance(await sampleDye(5,arm),await sampleDye(8,arm))>1||
           distance(await sampleDye(5,pocket),await sampleDye(8,pocket))<20)
          throw Error('Bib coverage crossed the far sleeve or lost the pocket on '+top);
      }
      // Follow the outer seam from the bib over the hip. A cut-off bib on top
      // of the seat produced a four-pixel inward ledge at the waistband.
      const bib=await patch({...starterOutfit,top:'top-stripe',bottom:'bottom-overall'},[402,451,29,18]);
      let widest=0;
      for(let y=0;y<18;y++) {
        // Trace outward from the garment. The exposed arm can enter the
        // same crop across a transparent gap on the far side of the hip.
        let edge=-1;
        while(edge+1<29 && bib[(y*29+edge+1)*4+3]>=160) edge++;
        if(edge<0 || edge===28 || widest-edge>2) throw Error('Dungaree waistband breaks the outer hip seam');
        widest=Math.max(widest,edge);
      }
      // Theme cuts can extend past the photographed shirt. A split tail
      // must not appear below the bib, even when the shirt changes colour.
      const {upperFit}=await import('./avatar-garment-fit.mjs?v=2');
      const {themedItems}=await import('./avatar-data.mjs');
      const split=themedItems.filter(i=>i.slot==='top'&&upperFit(i).type==='split-jacket');
      for(const hd of [false,true]){
        for(const {id:top,base} of split){
          const front=(id,color)=>patch({...overalls,top:id},[301,431,92,85],false,'peach','smile',hd,{top:color});
          const worn=await front(top,5);
          if(distance(worn,await front(base,5))>1||distance(worn,await front(top,8))>1)
            throw Error('Exposed jacket tail or dye on the bib '+top+' hd='+hd);
        }
        // The ribbed hem should stay in front of both hip trim and a new skirt.
        const hem=bottom=>patch({...starterOutfit,top:'top-mint',bottom},[361,491,39,5],false,'peach','smile',hd);
        const original=await hem('bottom-starlit');
        for(const id of ['bottom-starlit-theme','glass-garden-skirt-theme','starlight-station-skirt-theme']){
          if(distance(original,await hem(id))>1)throw Error('Belt covers the hoodie '+id+' hd='+hd);
        }
      }
      // Skirts use separately photographed open fronts. Compare the dressed
      // silhouette with the actual panels at both sides, not a fixed-width box.
      const coatSkirts=new Map();
      const coatItem=tops.find(i=>i.id===coat.top);
      const flares=new Set();
      for(const item of themedItems){
        if(item.slot!=='bottom'||item.body==='male')continue;
        const part=collectionCut(item)?.part;
        if(part?.startsWith('look-skirt-')&&!coatSkirts.has(part))coatSkirts.set(part,item.id);
      }
      const seams=[[246,587,8,12],[416,580,6,10]], gap=[355,527,20,14];
      const shortSkirts=bottoms.filter(item=>item.style==='skirt').map(item=>item.id);
      const trims=themedItems.filter(item=>shortSkirts.includes(item.regular)&&
        collectionCut(item)?.part?.startsWith('look-hip-')).map(item=>item.id);
      // Render each hem once per density. Check the fronts, the centre
      // opening and the transparent exterior on that same composite.
      async function hemSample(bottom,hd,dyes,picker=false){
        const pixels=await patch({...coat,bottom},[210,510,260,106],picker,'peach','smile',hd,dyes);
        return ([x,y,w,h])=>{
          const data=new Uint8ClampedArray(4*w*h);
          for(let row=0;row<h;row++){
            const i=((y-510+row)*260+x-210)*4;
            data.set(pixels.subarray(i,i+4*w),row*w*4);
          }
          return data;
        };
      }
      for(const hd of [false,true]){
        for(const bottom of new Set([...shortSkirts,...trims,...coatSkirts.values(),
                                  'bottom-nocturne','bottom-nocturne-theme','night-sky-skirt-theme'])){
          const item=wearables.find(i=>i.id===bottom);
          const fit=outfitFit({top:coatItem,bottom:item},{bottom:item.regular?collectionCut(item):null});
          const front=fit.coatFront;
          flares.add(front);
          const sample=await hemSample(bottom,hd);
          for(const box of [...seams,[439,593,6,11]]){
            if(distance(sample(box),await layerPatch(box,[front]))>6)
              throw Error('Missing coat panel '+[bottom,hd]);
          }
          if(!trims.includes(bottom)){
            const reference=await patch({...coat,bottom},gap,true);
            if(distance(sample(gap),reference)>18)throw Error('Skirt hidden behind coat '+[bottom,hd]);
          }
          // The hands stop at row 578. Check the actual silhouette from
          // there to just above the hem, including the formerly pinched side.
          // The opera overskirt flares past the coat. Sample its standalone
          // tails at the same crop so subpixel edge coverage stays comparable.
          const opera=bottom==='bottom-nocturne-theme' && await hemSample(bottom,hd,undefined,true);
          for(const box of [[210,580,56,36],[426,580,44,36]]){
            const side=sample(box),reference=await layerPatch(box,[front]);
            const tails=opera&&opera(box);
            for(let i=3;i<side.length;i+=4){
              const edge=tails?Math.max(reference[i],tails[i]):reference[i];
              if((edge<8&&side[i]>65)||(edge>246&&side[i]<190))
                throw Error('Coat edge mismatch '+[bottom,hd,box[0]+(i>>2)%box[2],box[1]+Math.floor(i/4/box[2])]);
              if(tails&&reference[i]<8&&tails[i]>65&&Math.abs(tails[i]-side[i])>2)
                throw Error('Clipped opera overskirt '+[hd,i]);
            }
          }
          // Below the coat there is no reason for even one pleat, piping
          // line or sequin to move between the card and the dressed view.
          if(fit.replaceSkirt&&fit.lower.type!=='short-skirt'){
            const box=[206,646,274,86];
            const view=picker=>patch({...coat,bottom},box,picker,'peach','smile',hd);
            const free=await view(true),worn=await view(false);
            let count=0;
            for(let i=0;i<free.length;i+=4){
              if(free[i+3]!==255)continue;
              count++;
              for(let k=0;k<4;k++)if(Math.abs(free[i+k]-worn[i+k])>2)
                throw Error('Coat changed the skirt '+[bottom,hd,i]);
            }
            if(!count)throw Error('Expected a visible hem '+bottom);
          }
        }
        if(flares.size!==2)throw Error('Both coat cuts must be exercised');
        // The far fold must reach under the opening. Skin once showed
        // between the belt and the right button in this narrow band.
        for(const bottom of ['prism-workshop-skirt-theme','starlight-station-skirt-theme','night-sky-skirt-theme']){
          const edge=skin=>patch({...coat,bottom},[402,510,7,10],false,skin,'smile',hd);
          if(distance(await edge('peach'),await edge('cocoa'))>1)
            throw Error('Skin visible between skirt and coat '+[bottom,hd]);
          const within=[342,607,13,5];
          if(distance(await patch({...coat,bottom},within,false,'peach','smile',hd),
                      await patch({...coat,bottom},within,true,'peach','smile',hd))>5)
            throw Error('Lining shows through the replacement skirt '+[bottom,hd]);
        }
        // Both long skirts share the same opaque coat panel, but the opera
        // version has its own tails outside it, checked independently above.
        const panel=[425,540,30,75],wool=await layerPatch(panel,['top-night-flare']);
        const outer=async bottom=>patch({...coat,bottom},panel,false,'peach','smile',hd);
        const long=await outer('bottom-nocturne'),opera=await outer('bottom-nocturne-theme');
        // A rectangular crop of the coat plate used to erase this wedge
        // of the long skirt, creating a step just above the hem.
        for(let y=563;y<615;y++){
          const x=435+Math.floor((y-563)/8);
          const alpha=((y-540)*30+x-425)*4+3;
          if(long[alpha]<235||opera[alpha]<235)
            throw Error('Clipped far edge of long skirt '+[hd,x,y]);
        }
        if(long.some((a,i)=>wool[i|3]===255&&Math.abs(a-opera[i])>2))
          throw Error('Skirt visible over the coat panel '+hd);
        // Changing only the bottom dye must not recolour either coat panel.
        for(const bottom of [...shortSkirts,'bottom-nocturne','bottom-denim','bottom-lilac',
          'bottom-starlit-theme','prism-workshop-skirt-theme']){
          const red=await hemSample(bottom,hd,{top:8,bottom:5});
          const mint=await hemSample(bottom,hd,{top:8,bottom:9});
          for(const box of seams){
            if(distance(red(box),mint(box))>1)
              throw Error('Bottom dye on coat '+[bottom,hd,box]);
          }
          if(distance(red(gap),mint(gap))<10)
            throw Error('Missing skirt dye in opening '+[bottom,hd]);
        }
        for(const bottom of ['bottom-nocturne','starlight-station-skirt-theme']){
          const band=[280,692,120,9];
          if(distance(await patch({...coat,bottom},band,false,'peach','smile',hd),
            await patch({...coat,bottom},band,false,'peach','smile',hd,{bottom:5}))<5)
            throw Error('Missing skirt below coat '+[bottom,hd]);
        }
      }
      const opening=[373,606,6,8], skirt={...coat,bottom:'bottom-check'};
      if(distance(await patch(skirt,opening),await patch(skirt,opening,false,'cocoa'))<20)
        throw Error('Coat back covered the visible leg below the skirt');
      return {exposures,coatSkirts:coatSkirts.size,station,textiles,tailoring,portraitsHD:portraitsHD.size,tones:tones.size,checked:plan.cases.length, hatFits, shoulderFits, bibFits, handFits, hemFits, accessoryPortraits:portraits, strapFits, cheekFits, necklines, expectedNecklines:tops.length*2*skins.length, garments, expectedTops:tops.length, expectedGarments:tops.length*bottoms.length, distinct:[...slots.values()].reduce((sum,s)=>sum+s.size,0),
        bareCuts:cuts.length, items:avatarItems.length, faces:headshots.size, hats:capped.size, expectedHats:cuts.length*hats.length};
    });
    assert.equal(report.exposures,10);
    assert(report.coatSkirts>=16);
    assert.equal(report.textiles,4);
    assert.equal(report.tailoring,4);
    assert.equal(report.station,4);
    assert.equal(report.portraitsHD,42);
    assert.equal(report.bareCuts,32);
    assert.equal(report.hats,288);
    assert.equal(report.tones,21);
    assert.equal(report.hatFits, report.expectedHats-report.bareCuts);
    assert.equal(report.shoulderFits,report.expectedGarments);
    assert.equal(report.bibFits,report.expectedTops);
    assert.equal(report.handFits,36);
    assert.equal(report.hemFits,56);
    assert.equal(report.garments,report.expectedGarments);
    assert.equal(report.necklines,report.expectedNecklines);
    assert.equal(report.cheekFits,2*report.expectedHats);
    assert.equal(report.distinct,report.items);
    assert.equal(report.faces,12);
    assert.equal(report.hats,report.expectedHats);
    console.log(engine+' studio wardrobe PASS',report);

    // Compare contours with the same pose, hair and dye. Ignore RGB entirely.
    const silhouettes=await page.evaluate(async()=>{
      const {setsFor,designPatch}=await import('./wardrobe-core.mjs');
      const {renderAvatarCanvas,avatarCanvasStats}=await import('./avatar-wardrobe-renderer.mjs?v=42');
      const result={};
      for(const body of ['female','male']){
        const seen=new Map();
        for(const {id,patch} of setsFor({body})){
          const canvas=await renderAvatarCanvas({body,equipped:designPatch(patch,true),dyes:{top:7,bottom:7,shoes:7}},
            {width:168,height:400});
          try{
            const {width,height}=canvas;
            const pixels=canvas.getContext('2d').getImageData(0,0,width,height).data;
            const mask=new Uint8Array(width*height);
            let visible=0;
            for(let i=0;i<mask.length;i++)visible+=(mask[i]=Number(pixels[4*i+3]>128));
            if(visible<mask.length*.05)throw Error('Empty outfit '+body+' '+id);
            const signature=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',mask))).join('.');
            if(seen.has(signature))throw Error(body+' identical silhouettes '+id+' and '+seen.get(signature));
            seen.set(signature,id);
            const stats=avatarCanvasStats();
            if(stats.texturePixels>stats.limits.texturePixels)throw Error('Texture limit '+body+' '+id);
          }finally{canvas.width=canvas.height=0;}
        }
        result[body]=seen.size;
      }
      return result;
    });

    assert(silhouettes.female>=31 && silhouettes.female===silhouettes.male);
    console.log(engine,'distinct same-dye silhouettes PASS',silhouettes);
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});
