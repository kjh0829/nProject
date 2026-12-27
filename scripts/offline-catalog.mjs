// Run after adding an import, stylesheet or a studio sprite sheet.
// Only the active game and wardrobe are supported offline.
import {readFileSync,statSync,writeFileSync} from 'node:fs';
const url=path=>new URL('../docs/'+path,import.meta.url);
const source=path=>readFileSync(url(path),'utf8');
const files=new Set(['index.html','app.webmanifest','updates.json','online.mjs','icons/runway-logo.webp']);
const add=path=>files.add(path.replace(/^\.\//,'').split('?')[0]);
for(const match of source('index.html').matchAll(/<(?:link|script) [^>]*?(?:href|src)="(\.\/[^"]+)"/g))add(match[1]);
for(const icon of JSON.parse(source('app.webmanifest')).icons)add(icon.src);
for(const path of files){
 if(!path.endsWith('.mjs')&&path!=='language-start.js')continue;
 for(const [,dep] of source(path).matchAll(/['"](\.\.?\/[^'"\s]+\.mjs(?:\?[^'"\s]*)?)['"]/g)){
  if(path==='navigation.mjs'&&!['./locale.mjs','./navigation-core.mjs'].includes(dep))continue;
  add(new URL(dep,url(path)).pathname.slice(url('').pathname.length));
 }
}
const studio='assets/studio-wardrobe/';
for(const json of ['manifest.json','outfits-v1.json','long-hair-v2.json']){
 add(studio+json);
 for(const [sheet] of Object.values(JSON.parse(source(studio+json))))add(studio+sheet);
}
const bytes=[...files].reduce((s,f)=>s+statSync(url(f)).size,0);
const result=JSON.stringify({files:[...files].sort()},null,2)+'\n';
if(process.argv.includes('--check')){
 if(result!==source('offline-assets.json'))throw Error('Regenerate with node scripts/offline-catalog.mjs');
}else writeFileSync(url('offline-assets.json'),result);
console.log(files.size+' files, '+bytes+' bytes');
