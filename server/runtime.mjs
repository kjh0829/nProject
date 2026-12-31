import {freemem,totalmem,loadavg} from 'node:os';
import {existsSync,statfsSync,readFileSync} from 'node:fs';
import {isAbsolute} from 'node:path';
import {isIP} from 'node:net';

export function config(env){
 const production=env.NODE_ENV==='production';
 const port=Number(env.PORT||3090);
 const origin=env.ORIGIN||'http://127.0.0.1:'+port;
 const path=env.DB_PATH||'./festival.sqlite';
 const url=new URL(origin);
 if(!['production','development','test'].includes(env.NODE_ENV||'development')||
    url.origin!==origin||!Number.isInteger(port)||port<1||port>65535||
    !(url.protocol==='https:'||(!production&&url.hostname==='127.0.0.1'&&url.protocol==='http:'))||
    (production&&(!isAbsolute(path)||!existsSync(path)||!env.MAINTENANCE_FILE||env.STRIPE_SECRET_KEY)))throw Error('Check deployment environment');
 return {path,origin,port,env};
}
export const maintenance=env=>env.MAINTENANCE==='1'||Boolean(env.MAINTENANCE_FILE&&existsSync(env.MAINTENANCE_FILE));
export function limitRequests(env){
 const buckets=new Map();
 let next=0;
 return (req,path)=>{
  const now=Date.now();
  if(now>=next){
   for(const [key,val] of buckets)if(now>=val.until)buckets.delete(key);
   next=now+60000;
  }
  const address=req.socket.remoteAddress;
  const real=req.headers['x-real-ip'];
  const ip=env.TRUST_LOCAL_PROXY==='1'&&address==='127.0.0.1'&&isIP(real)?real:address;
  const group=path.startsWith('/api/auth/')?'auth':
   ['/api/login','/api/register','/api/reset'].includes(path)?path.slice(5):'api';
  const key=ip+'/'+group;
  let item=buckets.get(key);
  if(!item||now>=item.until){
   if(!item&&buckets.size>=12000)return false;
   item={until:now+60000,n:0};buckets.set(key,item);
  }
  return ++item.n<=({auth:12,login:24,register:12,reset:8,api:180})[group];
 };
}
export function sample(path){
 const {bavail,blocks,bsize}=statfsSync(path);
 if(process.platform!=='linux'){
  const memory=freemem(),cpu=loadavg()[0];
  return {freeMB:Math.round(bavail*bsize/1048576),availableMB:Math.round(memory/1048576),load1:cpu,
   warning:bavail/blocks<0.15||memory/totalmem()<0.1||cpu>3};
 }
 const info=readFileSync('/proc/meminfo','utf8');
 const kb=key=>Number(info.match(new RegExp(key+':\\s+(\\d+)'))[1]);
 const memoryFree=kb('MemAvailable')/kb('MemTotal');
 const cpu=Number(readFileSync('/proc/loadavg','utf8').split(' ')[0]);
 const diskFree=bavail/blocks;
 return {freeMB:Math.round(bavail*bsize/1048576),availableMB:Math.round(kb('MemAvailable')/1024),load1:cpu,
  warning:diskFree<0.15||memoryFree<0.1||cpu>3};
}

// Minute buckets store counts only. Public health checks are excluded.
export function healthWindow(){
 const buckets=[];
 const minute=now=>Math.floor(now/60000);
 function add(status,now=Date.now()){
  const at=minute(now),slot=at%5;
  if(buckets[slot]?.at!==at)buckets[slot]={at,requests:0,errors:0};
  buckets[slot].requests++;
  if(status>=500)buckets[slot].errors++;
 }
 function totals(now=Date.now()){
  const at=minute(now);
  let requests=0,errors=0;
  for(const b of buckets)if(b&&b.at>at-5&&b.at<=at){
   requests+=b.requests;errors+=b.errors;
  }
  return {requests,errors};
 }
 return {add,totals};
}
