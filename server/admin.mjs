import {createServer} from 'node:http';
import {readFileSync,readdirSync,statSync,existsSync} from 'node:fs';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {openDatabase,transaction} from './database.mjs';
import {stats} from './analytics.mjs';
import {post,grant} from './account.mjs';
import {sample} from './runtime.mjs';

function check(ok){if(!ok)throw Error('Check input');}
export function change(db,actor,{action,target,reason,ref,amount,sku,ko,en,starts,ends}){
 check(typeof reason==='string'&&reason.trim()&&reason.length<=100&&/^[a-f0-9-]{36}$/.test(ref));
 return transaction(db,()=>{
  const run=(text,...args)=>db.prepare(text).run(...args).changes;
  if(action==='notice'){
   check([ko,en].every(x=>typeof x==='string'&&x.trim()&&x.length<=140)&&Number.isSafeInteger(starts)&&Number.isSafeInteger(ends)&&ends>starts&&ends> Date.now()&&ends-starts<=90*86400000);
   check(Number.isInteger(amount)&&amount>=0&&amount<=10);
   target=ref;
   run('INSERT INTO notices VALUES(?,?,?,?,?,?)',target,ko,en,starts,ends,amount);
  }else if(action==='end'){
   check(run('UPDATE notices SET ends=? WHERE id=?',Date.now(),target));
  }else if(action==='resolve'){
   check(run('UPDATE reports SET resolved=1 WHERE id=? AND resolved=0',Number(target)));
  }else{
   check(db.prepare('SELECT 1 FROM players WHERE id=?').get(target));
   switch(action){
    case 'mail':
     check([ko,en].every(s=>typeof s==='string'&&s.trim()&&s.length<=140));
     check(Number.isInteger(amount)&&amount>=1&&amount<=10);
     run('INSERT INTO mail(id,owner,ko,en,stars,sent) VALUES(?,?,?,?,?,?)',ref,target,ko,en,amount,Date.now());break;
    case 'bar':
     check(run('INSERT OR IGNORE INTO barred VALUES(?)',target));
     run('DELETE FROM sessions WHERE owner=?',target);break;
    case 'allow':check(run('DELETE FROM barred WHERE owner=?',target));break;
    case 'adjust':check(post(db,target,'admin:'+ref,amount));break;
    case 'grant':check(grant(db,target,'admin:'+ref,sku));break;
    default:throw Error('Invalid operation');
   }
  }
  run('INSERT INTO audit(at,actor,action,target,reason) VALUES(?,?,?,?,?)',Date.now(),actor,action,target,reason);
 });
}

export function dashboard(db,path,dir,search=''){
 check(/^[0-9a-f]{0,16}$/.test(search));
 const rows=(q,...args)=>db.prepare(q).all(...args);
 const backups=existsSync(dir)?readdirSync(dir).filter(f=>f.endsWith('.sqlite')&&existsSync(join(dir,f+'.sha256'))).map(f=>({name:f,at:statSync(join(dir,f)).mtimeMs})).sort((a,b)=>b.at-a.at).slice(0,5):[];
 return {system:sample(dirname(path)),backups,stats:stats(db),
  players:rows(`SELECT id,revision,EXISTS(SELECT 1 FROM barred WHERE owner=id) barred,
   coalesce((SELECT sum(delta) FROM ledger WHERE owner=id AND unit='star'),0) stars,
   (SELECT count(*) FROM inventory WHERE owner=id) items FROM players WHERE id LIKE ? ORDER BY rowid DESC LIMIT 50`,search+'%'),
  mail:rows("SELECT id,owner,ko,stars,sent,claimed FROM mail WHERE owner LIKE ? ORDER BY sent DESC LIMIT 30",search+'%'),
  notices:rows('SELECT * FROM notices ORDER BY starts DESC LIMIT 20'),
  audit:rows('SELECT * FROM audit ORDER BY id DESC LIMIT 25'),
  ledger:rows("SELECT owner,ref,delta,unit,at FROM ledger WHERE owner LIKE ? ORDER BY at DESC LIMIT 25",search+'%'),
  reports:rows('SELECT * FROM reports WHERE resolved=0 ORDER BY at LIMIT 50'),
  orders:rows('SELECT refunded,count(*) n FROM orders GROUP BY refunded')};
}

export function adminApp({path,dir,token,readOnly=true,actor='operator'}){
 if(!existsSync(path)||!token||token.length<32)throw Error('Existing database and temporary key required');
 const db=readOnly?new DatabaseSync(path,{readOnly:true}):openDatabase(path);
 const expiry=Date.now()+1800000;
 let failed=0;
 const app=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'none'; connect-src 'self'; script-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  const send=(data,code=200,type='application/json')=>res.writeHead(code,{'Content-Type':type+'; charset=utf-8'}).end(data);
  try{
   const host='127.0.0.1:'+app.address().port;
   if(req.headers.host!==host||Date.now()>=expiry||failed>=12)return send('{}',403);
   if(req.method==='GET'&&['/','/admin.js'].includes(req.url)){
    const js=req.url!=='/';
    return send(readFileSync(new URL(js?'./admin.js':'./admin.html',import.meta.url)),200,js?'text/javascript':'text/html');
   }
   if(req.method!=='POST'||req.url!=='/ops'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return send('{}',403);
   const auth=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bearer '+token);
   if(auth.length!==expected.length||!timingSafeEqual(auth,expected)){failed++;return send('{}',403);}
   let raw='';
   req.setEncoding('utf8');
   for await(const chunk of req){raw+=chunk;check(raw.length<=4096);}
   const data=JSON.parse(raw);
   if(data.action){
    if(readOnly)return send('{}',403);
    change(db,actor,data);
   }
   send(JSON.stringify({...dashboard(db,path,dir,data.search),readOnly}));
  }catch{send('{}',400);}
 });
 app.on('close',()=>db.close());
 return app;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 if(!process.stdout.isTTY)throw Error('Interactive console required');
 const token=randomBytes(32).toString('hex');
 const path=process.env.DB_PATH||'./festival.sqlite';
 const app=adminApp({path,dir:process.env.BACKUP_DIR||join(dirname(path),'snapshots'),token,readOnly:!process.argv.includes('--write'),actor:process.env.SUDO_USER||process.env.USER||'operator'});
 app.listen(3091,'127.0.0.1',()=>console.log('http://127.0.0.1:3091  ·  30 min\n'+token));
 setTimeout(()=>app.close(),1800000).unref();
}
