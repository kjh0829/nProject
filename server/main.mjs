import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {config,limitRequests,maintenance,healthWindow} from './runtime.mjs';
import {memberAssets} from './member-assets.mjs';
import {service} from './service.mjs';

const publicDir=fileURLToPath(new URL('../docs/',import.meta.url));
const types={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css',
 '.webp':'image/webp','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'};
export function createApp(options){
 const assets=options.cloud?memberAssets(options.origin,options.env||process.env):null;
 const api=service(options);
 const env=options.env||process.env,allow=limitRequests(env);
 const version=env.RELEASE_ID||'development';
 // Cache only representations of static assets. HTML embeds the member.
 const encoded=new Map();
 let inflight=0,uploads=0;
 const counter=env.MEMBER_MODE==='live'?healthWindow():null;
 const app=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Cache-Control','no-store');
  try{
   if(env.TRUST_LOCAL_PROXY!=='1'||req.socket.remoteAddress!=='127.0.0.1')delete req.headers['x-runway-certificate'];
   const url=new URL(req.url,options.origin);
   if(counter&&url.pathname==='/ops/health'){
    if(req.socket.remoteAddress!=='127.0.0.1'||req.headers['x-forwarded-for']){
     res.writeHead(404).end();return;
    }
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({
     ok:api.ready(),version,maintenance:maintenance(env),...counter.totals()
    }));return;
   }
   if(url.pathname==='/healthz'&&req.method==='GET'){
    const ok=api.ready();
    res.writeHead(ok?200:503,{'Content-Type':'application/json'}).end(JSON.stringify({ok,version,maintenance:maintenance(env)}));return;
   }
   if(counter)res.once('finish',()=>counter.add(res.statusCode));
   if(maintenance(env)){
    res.writeHead(503,{'Content-Type':'text/html; charset=utf-8','Retry-After':'60'});
    res.end('<!doctype html><meta name="viewport" content="width=device-width"><title>런웨이팝</title><main style="margin:16vh auto;max-width:28em;padding:1em;font:18px/1.7 system-ui;color:#203e34"><h1>잠시 점검 중이에요</h1>잠시 후 다시 접속해 주세요.<p>Maintenance in progress. Please try again shortly.</p><a href="/">다시 시도 · Retry</a></main>');return;
   }
   if(url.pathname.startsWith('/api/')){
    if(!allow(req,url.pathname)){res.writeHead(429,{'Retry-After':'60'}).end();return;}
    const upload=url.pathname==='/api/save';
    if(inflight>=32||(upload&&uploads>=2)){res.writeHead(503).end();return;}
    inflight++;if(upload)uploads++;res.once('close',()=>{inflight--;if(upload)uploads--;});
    const max=url.pathname==='/api/save'?8388608+4096:65536;
    if(Number(req.headers['content-length'])>max){res.writeHead(413).end();return;}
    if(!['POST','GET'].includes(req.method)){res.writeHead(405).end();return;}
    let size=0;const chunks=[];
    for await(const chunk of req){
     size+=chunk.length;if(size>max){res.writeHead(413).end();return;}chunks.push(chunk);
    }
    const result=await api.call({method:req.method,path:url.pathname.slice(5),query:url.searchParams,
     headers:req.headers,raw:Buffer.concat(chunks)});
    res.writeHead(result.status||200,{'Content-Type':'application/json',...result.headers});
    res.end(JSON.stringify(result.body||{}));return;
   }
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
   const fixed=assets?.files.get(url.pathname+url.search);
   if(options.cloud){
    if(url.pathname==='/sw.js'){res.writeHead(404).end();return;}
    if(['/','/index.html','/admin','/admin/','/club','/club/'].includes(url.pathname)){
     const member=(await api.call({path:'profile',method:'GET',headers:req.headers})).body.member;
     const admin=url.pathname.startsWith('/admin');
     if(member&&url.pathname.startsWith('/club')){
      // Browsers carry the old section fragment across the redirect.
      res.writeHead(302,{Location:'/?club=1'}).end();return;
     }
     if(!member||admin){
      if(member&&!member.admin){res.writeHead(403).end('Forbidden');return;}
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
      res.end(assets.guest);return;
     }
     res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store'});
     res.end(assets.game(member));return;
    }
    if(url.pathname==='/avatar-store.mjs')url.pathname='/member-store.mjs';
   }
   const path=resolve(publicDir,'.'+decodeURIComponent(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
   const type=types[extname(path)];
   if(!path.startsWith(publicDir)||!type||path.split(sep).some(part=>part.startsWith('.'))){res.writeHead(404).end();return;}
   let data=fixed||await readFile(path).catch(()=>null);
   if(!data){res.writeHead(404).end();return;}
   if(options.cloud&&path===publicDir+'index.html'){res.writeHead(404).end();return;}
   if(path===publicDir+'index.html'){
    data=data.toString().replace('https://kjh0829.github.io/nProject/icons/',options.origin+'/icons/').replace('</body>','<script type="module" src="./online.mjs"></script></body>');
   }
   if(options.cloud&&/\.(?:m?js|css|svg|json|webmanifest)$/.test(path)){
    const etag='W/"'+createHash('sha256').update(data).digest('base64url')+'"';
    const headers={'Content-Type':type,'Cache-Control':fixed?'private, max-age=31536000, immutable':'private, no-cache',ETag:etag,Vary:'Accept-Encoding'};
    if(req.headers['if-none-match']===etag){res.writeHead(304,headers).end();return;}
    if(data.length>600&&/(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding']||'')){
     const cached=encoded.get(path);
     if(cached?.etag===etag)data=cached.data;
     else{
      data=gzipSync(data,{level:4});
      if(encoded.size>=300)encoded.clear();
      if(data.length<256*1024)encoded.set(path,{etag,data});
     }
     headers['Content-Encoding']='gzip';
    }
    res.writeHead(200,headers).end(data);return;
   }
   const immutable=/-[0-9a-f]{10,}\.webp$/.test(path);
   res.writeHead(200,{'Content-Type':type,'Cache-Control':fixed?'private, max-age=31536000, immutable':immutable?'public, max-age=31536000, immutable':'no-cache'});res.end(data);
  }catch(e){
   const status=e.status||(e.code?.startsWith('ERR_SQLITE')?503:400);
   if(status>=500)console.error(JSON.stringify({status,at:Date.now()}));
   res.writeHead(status,{'Content-Type':'application/json',...(status===429?{'Retry-After':'60'}:{})});res.end('{"error":"Request rejected"}');}
 });
 app.requestTimeout=30000;app.headersTimeout=15000;
 app.maxHeadersCount=60;
 app.on('close',api.close);
 return app;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 process.umask(0o077);
 if(process.env.MEMBER_MODE)throw Error('Use the dedicated member entry point');
 const options=config(process.env);
 const app=createApp(options);
 app.listen(options.port,'127.0.0.1',()=>console.log('Listening',options.port));
 process.once('SIGTERM',()=>app.close());
}
