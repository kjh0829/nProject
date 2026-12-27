import {ensureAvatar} from '../docs/avatar-store.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {english} from '../docs/locales/en.mjs';
import {pieces} from '../docs/puzzle-core.mjs';
import {pieceArt} from '../docs/soft-graphics.mjs';
import {pack,verify} from '../docs/backup-core.mjs';
import {readSlots} from '../docs/backup-guard.mjs';

const read=file=>readFileSync(new URL('../docs/'+file,import.meta.url));
const manifest=JSON.parse(read('app.webmanifest'));
const offline=new Set(JSON.parse(read('offline-assets.json')).files);
assert.equal(manifest.id,'./');
assert.equal(manifest.start_url,'./#home');
assert.equal(manifest.name,'런웨이팝 · Runway Pop');
assert.equal(english['런웨이팝'],'Runway Pop');
assert.deepEqual(manifest.icons.map(i=>i.sizes),['192x192','512x512']);
function checkPng(path,width,height){
 const png=read(path);
 assert.equal(png.readUInt32BE(16),width);
 assert.equal(png.readUInt32BE(20),height);
}
for(const width of [64,180,192,512]){
 const file='icons/runway-'+width+'.png';
 checkPng(file,width,width);
 assert.ok(offline.has(file));
 if(width>=192)assert.ok(manifest.icons.some(i=>i.src==='./'+file));
}
for(const file of ['runway.css','icons/runway-logo.webp','buttons.css','buttons.mjs','icons/controls.svg'])assert.ok(offline.has(file)&&read(file).length>0);
checkPng('icons/runway-share.png',1200,630);
for(const file of ['index.html','about/index.html']){
 const html=read(file).toString();
 assert.match(html,/icons\/runway-share\.png/);
 assert.match(html,/icons\/runway-logo\.webp/);
 assert.doesNotMatch(html,/알찬끼|alchankki/i);
}
assert.deepEqual(pieces.map(p=>english[p.name]),['Star button','Clover','Heart','Diamond','Flower']);
const art=pieces.map((_,index)=>pieceArt(index));
assert.equal(new Set(art).size,pieces.length);
for(const svg of art){
 assert.match(svg,/^<svg class="piece-art".*aria-hidden="true"/);
 assert.doesNotMatch(svg,/undefined|\sid=|<script|href=/);
}
const data=new Map();
const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
await ensureAvatar(store);
const backup=await pack(readSlots(store));
assert.equal(backup.format,'alchankki.game');
await verify(backup);
console.log('Runway Pop identity, install assets, share card, puzzle art and original backup format PASS');
