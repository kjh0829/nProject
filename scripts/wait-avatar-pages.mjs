import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base=process.argv[2];
if(!base?.startsWith('https://kjh0829.github.io/nProject/'))throw Error('Expected the project Pages URL');
const studio='assets/avatar-studio/';
const studioImages=(await readdir('docs/'+studio)).filter(path=>path.endsWith('.webp')).map(path=>studio+path);
const wardrobe='assets/studio-wardrobe/';
const catalogs=['manifest.json','outfits-v1.json','long-hair-v2.json'];
const activeFiles=new Set(catalogs);
for(const catalog of catalogs){
 const entries=JSON.parse(await readFile('docs/'+wardrobe+catalog,'utf8'));
 for(const [file] of Object.values(entries)) activeFiles.add(file);
}
const wardrobeImages=[...activeFiles].map(path=>wardrobe+path);
const questFiles=['quest-data.mjs','quest-saves.mjs','quest-ui.mjs','navigation.mjs','quests.css','puzzle.mjs','puzzle-core.mjs','puzzle-saves.mjs','avatar-core.mjs','avatar-reward-core.mjs'];
const languageFiles=['wardrobe-core.mjs','wardrobe.css','collection-core.mjs','core-ui.css','puzzle-guide.mjs','avatar-rewards.mjs','avatar.mjs','language-ui.mjs','language.css','locale.mjs','locales/en.mjs','journal/index.html'];
const boardFiles=['arena.mjs','runway-progress.mjs','lookbook.mjs','lookbook.css','score-journal.mjs','star-assist.mjs','stage-preview.mjs','tile-art.mjs','campaign.mjs','journey-content/chapter-packs.mjs','journey-content/pace.mjs','journey-content/board-tuning.mjs','journey-content/shapes.mjs','journey-designs.mjs',
 'journey-designs.css','journey-routes.mjs','journey-saves.mjs','guardian.mjs','puzzle-grid.mjs',
 'puzzle-drag.mjs','puzzle-missions.mjs'];
const stageFiles=[...boardFiles,'orchard.css','puzzle-fx.mjs','puzzle-terrain.mjs','puzzle-specials.mjs','journey-content/expansion.mjs','journey-content/tuning.mjs','journey-data.mjs','stage-prizes.mjs','editions.mjs','wardrobe-fabric.mjs','avatar-data.mjs','avatar-store.mjs','journey.css','journey.mjs','lobby.css','menu-focus.mjs','landscape.mjs','stage-entry.mjs','navigation-core.mjs','collection-ui.mjs','collection.css'];
const weekFiles=['week.mjs','week-core.mjs','week.css','updates.json'];
// Include current runtime dependencies (including the dye studio) and the
// standalone reference files that are intentionally absent from offline play.
const {files:runtime}=JSON.parse(await readFile('docs/offline-assets.json','utf8'));
const paths=[...new Set([...runtime,'phone.mjs','phone.css','phone.gestures.mjs','about/index.html','app.webmanifest','offline-assets.json',...weekFiles,...stageFiles,'access.css','earn.mjs','studio-palette.mjs','fitting-tools.mjs','puzzle-objectives.mjs','avatar-wardrobe-renderer.mjs',...wardrobeImages,'index.html','avatar-runtime.mjs','avatar-canvas.mjs','avatar-shoe-fit.mjs','avatar-head-fit.mjs','avatar-layers.mjs','avatar-dressing.mjs','avatar-mesh.mjs','avatar-neckline.mjs','avatar-waist.mjs','avatar-art.mjs','avatar-qa.mjs','avatar-qa-render.mjs','avatar-3d.html','avatar-3d.mjs',...studioImages,...languageFiles,...questFiles])];
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const expected=await Promise.all(paths.map(async path=>digest(await readFile('docs/'+path))));
const revision=process.env.GITHUB_SHA||digest(expected.join(''));
const deadline=Date.now()+180_000;const matches=paths.map(()=>false);
// A Pages check can start while the previous build is still public. Only
// re-request outstanding assets, with a fresh URL for stale edge responses.
let attempt=0;
while(Date.now()<deadline){
 attempt++;
 const pending=paths.map((_,i)=>i).filter(i=>!matches[i]);
 // Check the selected commit's many small outfit photos in bounded batches.
 for(let start=0;start<pending.length;start+=8){
  await Promise.all(pending.slice(start,start+8).map(async i=>{
   try{
    const url=new URL(paths[i]+'?deployment='+revision+'&attempt='+attempt,base);
    const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10_000)});
    matches[i]=response.ok&&digest(Buffer.from(await response.arrayBuffer()))===expected[i];
   }catch{matches[i]=false;}
  }));
 }
 if(matches.every(Boolean)){console.log('Public Pages wardrobe and language assets match this checkout PASS');process.exit(0);}
 await new Promise(resolve=>setTimeout(resolve,5000));
}
console.error('Public Pages assets did not match this checkout:',paths.filter((_,i)=>!matches[i]).join(', '));process.exitCode=1;
