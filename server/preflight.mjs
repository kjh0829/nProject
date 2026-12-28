// Local, read-only preflight for the single-host deployment. Never print env values.
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {realpathSync,statSync} from 'node:fs';
import {isAbsolute,sep,resolve} from 'node:path';
import {config,maintenance} from './runtime.mjs';
import {schema} from './database.mjs';
import {providers} from './providers.mjs';

export function preflight(env){
 const results=[];
 function check(label,test){
  let ok=false;
  try{ok=Boolean(test());}catch{}
  results.push({label,ok});
 }
 check('Node.js 24+',()=>Number(process.versions.node.split('.')[0])>=24);
 check('HTTPS 운영 주소와 서버 환경',()=>{
  const {origin}=config(env);
  return env.NODE_ENV==='production'&&new URL(origin).protocol==='https:'&&env.TRUST_LOCAL_PROXY==='1';
 });
 check('서비스 점검 해제',()=>isAbsolute(env.MAINTENANCE_FILE)&&!maintenance(env));
 check('공개 폴더 외부의 SQLite와 현재 스키마',()=>{
  const path=realpathSync(env.DB_PATH);
  const docs=realpathSync(fileURLToPath(new URL('../docs/',import.meta.url)))+sep;
  if(!isAbsolute(env.DB_PATH)||path.startsWith(docs)||!statSync(path).isFile())return false;
  const db=new DatabaseSync(path,{readOnly:true});
  try{return db.prepare('PRAGMA user_version').get().user_version===schema&&
    db.prepare('PRAGMA quick_check').get().quick_check==='ok'&&!db.prepare('PRAGMA foreign_key_check').get()&&
    ['mail','players','sessions','scores','ledger','entries'].every(name=>db.prepare('SELECT 1 FROM '+name+' LIMIT 1'));}
  finally{db.close();}
 });
 check('Google 또는 Apple 설정 쌍',()=>Object.keys(providers(env,env.ORIGIN)).length>0);
 check('통계와 커뮤니티 공개 설정 명시',()=>[env.ANALYTICS,env.COMMUNITY].every(v=>['on','off'].includes(v)));
 check('시험 결제와 시험 호스트 비활성화',()=>!env.STRIPE_SECRET_KEY&&!env.CODEX_PREVIEW_HOST);
 check('외부 백업 경로 형식',()=>/^s3:\/\/[a-z0-9.-]+\/[\w/-]*\/$/.test(env.BACKUP_S3));
 return results;
}
if(resolve(process.argv[1]||'.')===fileURLToPath(import.meta.url)){
 const rows=preflight(process.env);
 for(const row of rows)console.log(row.ok?'[확인]':'[대기]',row.label);
 console.log('로컬 설정만 검사했습니다. DNS, 인증 콜백, 외부 백업과 새 파일 복구는 별도 확인이 필요합니다.');
 if(rows.some(row=>!row.ok))process.exitCode=1;
}
