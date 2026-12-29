import {DatabaseSync} from 'node:sqlite';
import {existsSync,mkdirSync,readdirSync,statSync,statfsSync} from 'node:fs';
import {basename,dirname,join} from 'node:path';
import {snapshot,verifySnapshot} from './snapshot.mjs';

export function cloudBackups(path){
 const dir=join(dirname(path),'backups');
 let queue=Promise.resolve(),failure=null;
 const memory=path===':memory:';
 if(!memory)mkdirSync(dir,{recursive:true,mode:0o700});
 function schedule(job){
  const work=queue.then(job);
  queue=work.catch(()=>{
   failure=Date.now();
   console.error('Member backup failed',failure);
  });
  return work;
 }
 async function write(kind,date){
  const file=await snapshot(path,dir,kind,date,{hourly:24,daily:30,weekly:13,signup:5});
  await verifySnapshot(file);
  failure=null;
  return basename(file);
 }
 function automatic(now=new Date(),signup=false){
  if(memory)return Promise.resolve();
  return schedule(async()=>{
   const iso=now.toISOString();
   const monday=new Date(now);
   monday.setUTCDate(now.getUTCDate()-(now.getUTCDay()+6)%7);
   if(signup)await write('signup',now);
   for(const [kind,key,date] of [['hourly',iso.slice(0,13),now],['daily',iso.slice(0,10),now],
      ['weekly',monday.toISOString().slice(0,10),monday]]){
    const file=join(dir,kind+'-'+key+'.sqlite');
    if(!existsSync(file)||!existsSync(file+'.sha256'))await write(kind,date);
   }
  });
 }
 async function list(page=0,size=Infinity){
  if(memory)return Number.isFinite(size)?{rows:[],index:0,total:1}:[];
  return schedule(async()=>{
   const entries=[];
   const files=readdirSync(dir).filter(f=>f.endsWith('.sqlite'))
    .map(file=>({file,at:statSync(join(dir,file)).mtimeMs})).sort((a,b)=>b.at-a.at||a.file.localeCompare(b.file));
   const total=Math.max(1,Math.ceil(files.length/size)),index=Math.min(page,total-1);
   const visible=Number.isFinite(size)?files.slice(index*size,(index+1)*size):files;
   for(const {file,at} of visible){
    const src=join(dir,file);
    try{
     await verifySnapshot(src);
     const db=new DatabaseSync(src,{readOnly:true});
     try{
      const counts=db.prepare('SELECT (SELECT count(*) FROM members) members,(SELECT count(*) FROM activity) activities,(SELECT count(*) FROM ledger) stars').get();
      entries.push({file,at,ok:true,...counts});
     }finally{db.close();}
    }catch{entries.push({file,at,ok:false});}
   }
   let last=entries.find(e=>e.ok)?.at;
   if(page||!last){
    for(const {file,at} of files){
     if(last&&last>=at)break;
     try{await verifySnapshot(join(dir,file));last=at;break;}catch{}
    }
   }
   const disk=statfsSync(dir);
   return Number.isFinite(size)?{rows:entries,index,total,status:{last,freeMB:Math.floor(disk.bavail*disk.bsize/1048576)}}:entries;
  });
 }
 return {automatic,list,manual:()=>schedule(()=>write('release',new Date())),get failure(){return failure;}};
}
