// Only the explicit "download" action installs this worker. Cache names,
// metadata and fetches are scoped to this Pages project, not the host.
const root=self.registration.scope;
const key=root+'offline-pack';
const meta=key+'-meta';
const active=async()=> (await (await caches.open(meta)).match(key))?.json();
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||!request.url.startsWith(root))return;
 event.respondWith(fetch(request).catch(async error=>{
  const pack=await active();
  if(pack){
   const url=request.url.split('?')[0];
   const hit=await caches.match(url===root?root+'index.html':url,{cacheName:pack.name});
   if(hit)return hit;
  }
  throw error;
 }));
});
async function get(url){
 const response=await fetch(url,{cache:'reload',credentials:'omit',redirect:'error'});
 if(!response.ok)throw Error('Unavailable file');
 return response;
}
async function download(port){
 const {files}=await (await get(root+'offline-assets.json')).json();
 if(!files.length||!files.includes('index.html'))throw Error('Incomplete catalog');
 const old=await active(),name=key+'-'+Date.now();
 const pack=await caches.open(name);
 let next=0,done=0,failed=false;
 async function copy(){
  while(!failed&&next<files.length){
   const file=files[next++],url=new URL(file,root);
   if(!url.href.startsWith(root)||url.search||url.hash)throw Error('Invalid scope');
   try{
    await pack.put(url,await get(url));
    if(++done%8===0)port.postMessage({progress:Math.floor(100*done/files.length)});
   }catch{failed=true;}
  }
 }
 // Publish only a complete snapshot. A failed refresh keeps the old one.
 try{
  await Promise.all(Array.from({length:5},copy));
  if(failed||done!==files.length)throw Error('Incomplete pack');
  const data={name,at:Date.now()};
  await (await caches.open(meta)).put(key,Response.json(data));
  if(old)await caches.delete(old.name).catch(()=>{});
  return data;
 }catch(error){await caches.delete(name);throw error;}
}
let busy=false;
self.addEventListener('message',event=>{
 const port=event.ports[0];
 if(!port||!event.source?.url.startsWith(root))return;
 if(busy){port.postMessage({error:true});return;}
 busy=true;
 event.waitUntil((async()=>{
  try{
   if(event.data==='download')await download(port);
   if(event.data==='remove'){
    const pack=await active();
    if(pack)await caches.delete(pack.name);
    await caches.delete(meta);
    await self.registration.unregister();
   }
   const pack=event.data==='remove'?null:await active();
   port.postMessage({at:pack?.at||0});
  }catch{port.postMessage({error:true});}
  finally{busy=false;}
 })());
});
