// Build the member-only shell once per server start. Never put a member profile,
// an API response or the public site's local wallet into this asset cache.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {posix} from 'node:path';
import {avatarBalance} from '../docs/avatar-core.mjs';
import {firstGiftAvailable} from '../docs/debut.mjs';

const docs=path=>readFileSync(new URL('../docs'+path,import.meta.url));
const server=name=>readFileSync(new URL('./'+name,import.meta.url),'utf8');
const stylesheet=/<link rel="stylesheet" href="([^"]+\.css(?:\?[^"]*)?)">/g;
const source=/<(?:link|script|img) [^>]*?(?:href|src)="((?:\.\/|\/)[^"]+)"/g;
const pathname=url=>url.replace(/^\.\//,'/').split('?')[0];
const digest=data=>createHash('sha256').update(data).digest('hex').slice(0,20);

export function memberAssets(origin){
 const files=new Map(),urls=new Map(),imports={},art={};
 function add(path,data){
  const url=path+'?rp='+digest(data);
  files.set(url,data);
  urls.set(path,url);
  return url;
 }
 // Existing module specifiers include legacy ?v and ?canvas variants.
 // Canonicalize all of them, including late imports, to the same instance.
 function module(id){
  if(imports[id])return;
  const path=pathname(id);
  if(urls.has(path)){imports[id]=urls.get(path);return;}
  const data=docs(path==='/avatar-store.mjs'?'/member-store.mjs':path);
  imports[id]=imports[path]=add(path,data);
  for(const [,spec] of data.toString().matchAll(/['"](\.\.?\/[^'"\s]+\.mjs(?:\?[^'"\s]*)?)['"]/g)){
   module(posix.join(posix.dirname(path),spec));
  }
 }
 for(const icon of ['controls.svg','tools.svg','runway-logo.webp','runway-64.png']){
  const path='/icons/'+icon;
  art[path]=add(path,docs(path));
 }
 for(const file of ['manifest.json','outfits-v1.json','long-hair-v2.json']){
  const path='/assets/studio-wardrobe/'+file;
  art[path]=add(path,docs(path));
 }
 // The last sheet imports the two mobile touch sheets. Inline them exactly
 // there: an @import after a normal CSS rule is ignored by browsers.
 const sheet=path=>docs(path).toString()
  .replace(/^@import "\.\/([\w-]+\.css)";/gm,(_,name)=>sheet('/'+name))
  .replace(/url\(["']?(?:\.\/)?(icons\/[\w.-]+)["']?\)/g,(tag,name)=>art['/'+name]?'url("'+art['/'+name]+'")':tag);
 let html=docs('/index.html').toString()
  .replace('https://kjh0829.github.io/nProject/icons/',origin+'/icons/')
  .replace('</head>',['round-sheet','club','member','member-pages','member-theme']
   .map(name=>'<link rel="stylesheet" href="/'+name+'.css">').join('')+'</head>')
  .replace('<div class="play-mode-grid"','<div class="play-mode-grid" inert')
  .replace('<div class="lobby-tasks">',()=>server('home.html')+'<div class="lobby-tasks">')
  .replace('</main>',()=>server('mobile.html')+'</main>')
  .replace('</body>','<script type="module" src="./online.mjs"></script><script type="module" src="/member-ui.mjs"></script></body>');
 const styles=[...html.matchAll(stylesheet)].map(([,url])=>sheet(pathname(url)));
 const bundle=add('/member-game.css',Buffer.from(styles.join('\n')));
 let linked=false;
 html=html.replace(stylesheet,()=>{
  if(linked)return '';
  linked=true;
  return '<link rel="stylesheet" href="'+bundle+'">';
 });
 for(const [,url] of html.matchAll(source))if(pathname(url).endsWith('.mjs'))module(url.replace(/^\.\//,'/'));
 module('/locales/ko.mjs');
 // Keep language selection and the import map ahead of modulepreload, in
 // one cacheable script. This script contains only public asset addresses.
 const boot=add('/member-init.js',Buffer.from([
  docs('/member-init.js'), 'window.runway.art='+JSON.stringify(art)+';',
  'window.runway.imports='+JSON.stringify(imports)+';', docs('/language-start.js')
 ].join('\n')));
 const rewrite=text=>text.replace(source,(tag,url)=>tag.replace(url,urls.get(pathname(url))||url));
 html=rewrite(html.replace('<script src="./language-start.js"></script>',''))
  .replace('<body class="soft-theme" data-view="home">',tag=>tag+'<script>if(window.runway.phone)document.body.classList.add("phone")</script>');
 add('/member-theme.css',Buffer.from(sheet('/member-theme.css')));
 const guest=rewrite(server('member.html'));
 return {files,guest,game(member){
  const json=JSON.stringify(member).replaceAll('<','\\u003c');
  const invited=member.value.welcomeLook&&firstGiftAvailable(member.value);
  const page=invited?html.replace('id="welcome-look" hidden','id="welcome-look" inert'):html;
  return page.replace('data-avatar-balance>100 P','data-avatar-balance>'+avatarBalance(member.value).toLocaleString('ko-KR')+' P')
   .replace('<meta charset="utf-8">',tag=>tag+'<script>window.runway='+json+'</script><script src="'+boot+'"></script>');
 }};
}
