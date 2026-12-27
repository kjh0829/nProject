// Only CI reads original files. No user data or browser storage enters the index.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {avatarItems,itemById,starterOutfit,maleStarter,skins,studioSkins,faces} from '../docs/avatar-data.mjs';
import {avatarAtlases,avatarAssetsRoot,avatarLayers} from '../docs/avatar-layers.mjs';
import {avatarProfiles} from '../docs/avatar-profiles.mjs';
import {wearables} from '../docs/wardrobe-core.mjs';
import {collectionCut} from '../docs/collection-cuts.mjs';
const root=new URL('../',import.meta.url);
export const hash=value=>createHash('sha256').update(Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex');
const read=path=>readFileSync(new URL(path,root));

// Only mask the evaluated item tables. Changes to executable logic, imports,
// shared rigs, starters or a new declaration format invalidate the entire suite.
const tables={
 'avatar-data.mjs':['avatarItems','longHair','nocturne','runwayHair','avatarThemes'],
 'avatar-layers.mjs':['avatarLayers'],
 'avatar-profiles.mjs':['avatarProfiles'],
 'avatar-shoe-fit.mjs':['avatarShoeFits'],
 'collection-cuts.mjs':['styles','finale'],
 'editions.mjs':['starters','boutiques','sets'],
 'theme-pieces.mjs':['designs'],
 'menswear.mjs':['mensHair','themes','plain'],
};
export function engineKey(entries){
 const files=new Map();
 function visit(path){
  if(files.has(path))return;
  let code=read(path).toString();
  for(const name of tables[path.slice(5)]||[]){
   const block=new RegExp('(^[^\\n]*?const '+name+'=)(?:\\[\\n[\\s\\S]*?^\\]|\\{\\n[\\s\\S]*?^\\})','m');
   code=code.replace(block,'$1<evaluated>');
  }
  files.set(path,hash(code));
  for(const [,ref] of code.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"?]+\.mjs)(?:\?[^'"]*)?['"]/g)){
   const resolved=new URL(ref,new URL(path,root));
   visit(resolved.href.slice(root.href.length));
  }
 }
 for(const path of entries)visit(path);
 return hash([...files].sort());
}

export function appearance({name,price,...item}){
 if(!name||!Number.isFinite(price)||price<0)throw Error('Invalid item name or price: '+item.id);
 return item;
}
export function atlasInputs(){
 const dir='docs/'+avatarAssetsRoot.replace(/^\.\//,''),assets={},owners={};
 for(const [name,expected] of Object.entries(avatarAtlases)){
  const data=read(dir+name+'.png');
  if(data.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||data.toString('ascii',12,16)!=='IHDR'||
   data.readUInt32BE(16)!==expected.width||data.readUInt32BE(20)!==expected.height||data[25]!==6)
   throw Error(name+': invalid atlas size or format');
  assets[name]={...expected,sha256:hash(data),bytes:data.length};
  owners[name]={};
 }
 for(const [id,layer] of Object.entries(avatarLayers)){
  owners[layer.atlas][id]=[layer.source,...(layer.segments||[]).map(s=>s.source)];
 }
 const pixels=JSON.parse(execFileSync('python3',[fileURLToPath(new URL('./avatar-qa-pixels.py',import.meta.url)),
  fileURLToPath(new URL(dir,root))],{input:JSON.stringify(owners)}));
 const items={},shared={};
 for(const [name,{meta,unused}] of Object.entries(pixels)){
  shared[name]=Object.keys(owners[name]).length?{meta,unused}:assets[name].sha256;
 }
 for(const item of avatarItems){
  const layer=avatarLayers[item.id],region=pixels[layer.atlas].items[item.id];
  if(!region?.length)throw Error('Missing region: '+item.id);
  items[item.id]=hash([appearance(item),layer,avatarProfiles[layer.profile],region]);
 }
 const extras=readdirSync(new URL(dir,root)).sort().filter(file=>!Object.hasOwn(assets,file.replace(/\.png$/,'')));
 return {assets,items,shared:hash([shared,skins,faces,starterOutfit,extras.map(file=>[file,hash(read(dir+file))])])};
}

export function studioInputs(){
 const dir='docs/assets/studio-wardrobe/',files={},plates={},items={},registered=new Set();
 for(const file of readdirSync(new URL(dir,root)).sort())files[file]=hash(read(dir+file));
 for(const name of ['manifest','outfits-v1','long-hair-v2']){
  const json=name+'.json';
  registered.add(json);
  for(const [key,plate] of Object.entries(JSON.parse(read(dir+json)))){
   const [file,...coords]=plate;
   if(!file.endsWith('.webp')||!files[file]||coords.length!==6||!coords.every(Number.isFinite)||coords[4]<=0||coords[5]<=0)
    throw Error('Invalid or missing studio texture: '+key);
   registered.add(file);
   (plates[key]??=[]).push(hash([name,plate,files[file]]));
  }
 }
 for(const {id} of wearables){
  const item=itemById(id);
  if(!item||items[id])throw Error('Unknown/duplicate wearable: '+id);
  items[id]=hash([appearance(item),collectionCut(item)]);
 }
 // Hash every resolution and the fitted male alias. A read of a missing key
 // is a dependency too (optional plates can start existing on the next push).
 const textures={};
 for(const [key,value] of Object.entries(plates)){
  const family=key.replace(/^male-(?=hair-)/,'').replace(/@\d+$/,'');
  (textures[family]??=[]).push([key,value]);
 }
 for(const family of Object.keys(textures))textures[family]=hash(textures[family].sort());
 const unused=Object.entries(files).filter(([file])=>!registered.has(file));
 return {textures,items,shared:hash([studioSkins,faces,starterOutfit,maleStarter,unused])};
}
