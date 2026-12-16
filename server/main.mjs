import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {service} from './service.mjs';

const publicDir=fileURLToPath(new URL('../docs/',import.meta.url));
const types={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css',
 '.webp':'image/webp','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'};
export function createApp(options){
 const api=service(options);
 const app=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Cache-Control','no-store');
  try{
   const url=new URL(req.url,options.origin);
   if(url.pathname.startsWith('/api/')){
    if(!['POST','GET'].includes(req.method)){res.writeHead(405).end();return;}
    let size=0;const chunks=[];
    for await(const chunk of req){
     size+=chunk.length;if(size>8388608){res.writeHead(413).end();return;}chunks.push(chunk);
    }
    const result=await api.call({method:req.method,path:url.pathname.slice(5),query:url.searchParams,
     headers:req.headers,raw:Buffer.concat(chunks)});
    res.writeHead(result.status||200,{'Content-Type':'application/json',...result.headers});
    res.end(JSON.stringify(result.body||{}));return;
   }
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
   const path=resolve(publicDir,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
   const type=types[extname(path)];
   if(!path.startsWith(publicDir)||!type||path.split(sep).some(part=>part.startsWith('.'))){res.writeHead(404).end();return;}
   let data=await readFile(path).catch(()=>null);
   if(!data){res.writeHead(404).end();return;}
   if(path===publicDir+'index.html'){
    data=data.toString().replace('</body>','<script type="module" src="./online.mjs"></script></body>');
   }
   res.writeHead(200,{'Content-Type':type,'Cache-Control':path.endsWith('.webp')?'public, max-age=86400':'no-cache'});res.end(data);
  }catch(e){res.writeHead(e.status||400,{'Content-Type':'application/json'});res.end('{"error":"Request rejected"}');}
 });
 app.on('close',api.close);
 return app;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||8080),host=process.env.HOST||'127.0.0.1';
 const origin=new URL(process.env.ORIGIN||'http://127.0.0.1:'+port).origin;
 if(!origin.startsWith('https://')&&!origin.startsWith('http://127.0.0.1:'))throw Error('Set an HTTPS origin');
 createApp({origin,path:process.env.DB_PATH||'./festival.sqlite'}).listen(port,host,()=>console.log(origin));
}
