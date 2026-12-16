import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes} from 'node:crypto';
import {calendar,replay} from '../docs/fair-core.mjs';
import {decodeStyle} from '../docs/style-code.mjs';
import {verify} from '../docs/backup-core.mjs';
import {providers,shop,signedEvent} from './providers.mjs';
export const random=()=>randomBytes(24).toString('hex');
const digest=value=>createHash('sha256').update(value).digest('hex');
const requireOk=(ok,status=400)=>{if(!ok)throw Object.assign(Error('Rejected'),{status});};
export function service({path,origin,env=process.env,login=providers(env,origin),store=shop(env,origin)}){
 const db=new DatabaseSync(path);
 db.exec(`
 PRAGMA foreign_keys=ON;
 PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, identity TEXT NOT NULL UNIQUE, style TEXT, revision INTEGER DEFAULT 0, save TEXT);
 CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, owner TEXT REFERENCES players(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS challenges(state TEXT PRIMARY KEY, provider TEXT, nonce TEXT, expires INTEGER);
 CREATE TABLE IF NOT EXISTS scores(day INTEGER,owner TEXT REFERENCES players(id) ON DELETE CASCADE, points INTEGER,PRIMARY KEY(day,owner));
 CREATE TABLE IF NOT EXISTS connections(owner TEXT REFERENCES players(id) ON DELETE CASCADE, other TEXT REFERENCES players(id) ON DELETE CASCADE, kind TEXT,PRIMARY KEY(owner,other,kind));
 CREATE TABLE IF NOT EXISTS orders(payment TEXT PRIMARY KEY,owner TEXT REFERENCES players(id) ON DELETE SET NULL,refunded INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS metrics(visitor TEXT,day INTEGER,event TEXT,PRIMARY KEY(visitor,day,event));
 `);
 const one=(sql,...args)=>db.prepare(sql).get(...args);
 const rows=(sql,...args)=>db.prepare(sql).all(...args);
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const clean=()=>{
  run('DELETE FROM metrics WHERE day<?',calendar().day-29);
  run('DELETE FROM challenges WHERE expires<?',Date.now());
  run('DELETE FROM sessions WHERE expires<?',Date.now());
 };
 clean();
 const cleanup=setInterval(clean,3600000);
 cleanup.unref();
 const secure=origin.startsWith('https:');
 const cookie=(name,val,age)=>name+'='+val+'; Path=/api; HttpOnly; Max-Age='+age+(secure?'; Secure':'')+'; SameSite='+(secure&&name==='oidc'?'None':'Lax');
 const redirect=(url,cookies)=>({status:303,headers:{Location:url,'Set-Cookie':cookies}});
 const hasFrame=id=>!!one('SELECT 1 FROM orders WHERE owner=? AND refunded=0',id);
 async function call({path,method,headers,raw=Buffer.alloc(0),query=new URLSearchParams()}){
  const [route,provider]=path.split('/');
  const now=Date.now(),{day}=calendar(now);
  const cookies=Object.fromEntries((headers.cookie||'').split(';').map(k=>k.trim().split('=')));
  const sid=digest(cookies.session||'');
  const user=one('SELECT p.id,p.style,p.revision FROM sessions s JOIN players p ON p.id=s.owner WHERE s.hash=? AND s.expires>?',sid,now);
  const uid=user?.id;
  if(method==='GET'&&route==='status')return {body:{login:Object.keys(login),user:user?{...user,frame:hasFrame(uid)}:null,price:store?.amount}};
  if(route==='auth'&&method==='GET'){
   requireOk(Object.hasOwn(login,provider),404);
   const state=random(),nonce=random();
   run('DELETE FROM challenges WHERE expires<?',now);
   run('INSERT INTO challenges VALUES (?,?,?,?)',state,provider,nonce,now+600000);
   return redirect(login[provider].start(state,nonce),[cookie('oidc',state,600)]);
  }
  if(route==='callback'){
   const data=method==='POST'?new URLSearchParams(raw.toString()):query;
   const state=data.get('state');
   requireOk(state&&state===cookies.oidc&&data.get('code')&&Object.hasOwn(login,provider),403);
   const pending=one('DELETE FROM challenges WHERE state=? AND provider=? AND expires>? RETURNING nonce',state,provider,now);
   requireOk(pending,403);
   const sub=await login[provider].exchange(data.get('code'),pending.nonce);
   const identity=digest(provider+'|'+sub);
   run('INSERT OR IGNORE INTO players(id,identity) VALUES(?,?)',random().slice(0,16),identity);
   const player=one('SELECT id FROM players WHERE identity=?',identity);
   const token=random();
   run('DELETE FROM sessions WHERE expires<=? OR hash=?',now,sid);
   run('INSERT INTO sessions VALUES(?,?,?)',digest(token),player.id,now+604800000);
   return redirect('/#read',[cookie('session',token,604800),cookie('oidc','',0)]);
  }
  if(route==='payment'&&method==='POST'&&store){
   let event;
   try{event=signedEvent(raw,headers['stripe-signature'],store.hook);}catch{requireOk(false);}
   const o=event.data.object;
   requireOk(!event.livemode);
   if(event.type==='charge.refunded'&&o.payment_intent){
    run('INSERT INTO orders(payment,refunded) VALUES(?,1) ON CONFLICT(payment) DO UPDATE SET refunded=1',o.payment_intent);
   }
   if(['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)&&o.payment_status==='paid'){
    requireOk(o.mode==='payment'&&o.metadata?.sku==='aurora'&&o.payment_intent&&o.amount_total===store.amount&&o.currency==='krw');
    run('INSERT OR IGNORE INTO orders(payment,owner) SELECT ?,id FROM players WHERE id=?',o.payment_intent,o.client_reference_id);
   }
   return {body:{ok:true}};
  }
  if(method==='POST')requireOk(headers.origin===origin&&headers['content-type']==='application/json',403);
  const body=method==='POST'?JSON.parse(raw.toString()):null;
  if(route==='metrics'&&body){
   requireOk(/^[0-9a-f-]{36}$/.test(body.id)&&['visit','round','remove'].includes(body.event));
   const anon=digest(body.id);
   run('DELETE FROM metrics WHERE day<?',day-29);
   if(body.event==='remove')run('DELETE FROM metrics WHERE visitor=?',anon);
   else run('INSERT OR IGNORE INTO metrics VALUES(?,?,?)',anon,day,body.event);
   return {body:{ok:true}};
  }
  requireOk(user,401);
  if(route==='save'&&!body){
   const row=one('SELECT revision,save FROM players WHERE id=?',uid);
   return {body:{revision:row.revision,copy:JSON.parse(row.save)}};
  }
  if(route==='community'&&!body){
   const list=rows(`SELECT p.id,p.style,
    (SELECT count(*) FROM connections WHERE other=p.id AND kind='vote') votes,
    EXISTS(SELECT 1 FROM connections WHERE owner=? AND other=p.id AND kind='vote') voted,
    EXISTS(SELECT 1 FROM connections WHERE owner=? AND other=p.id AND kind='friend') sent,
    EXISTS(SELECT 1 FROM connections WHERE owner=p.id AND other=? AND kind='friend') received
    FROM players p WHERE p.style IS NOT NULL AND p.id<>?
    AND NOT EXISTS(SELECT 1 FROM connections WHERE kind='block' AND ((owner=? AND other=p.id) OR (owner=p.id AND other=?)))
    ORDER BY (sent AND received) DESC,received DESC,votes DESC,p.id LIMIT 50`,uid,uid,uid,uid,uid,uid);
   const board=rows('SELECT owner,points FROM scores WHERE day=? ORDER BY points DESC,owner LIMIT 50',day);
   return {body:{list,board}};
  }
  requireOk(body,404);
  if(route==='save'){
   requireOk(Number.isSafeInteger(body.revision));
   requireOk(body.id===uid,403);
   await verify(body.copy);
   const next=one('UPDATE players SET revision=revision+1,save=? WHERE id=? AND revision=? RETURNING revision',JSON.stringify(body.copy),uid,body.revision);
   requireOk(next,409);return {body:next};
  }
  if(route==='publish'){
   requireOk(body.style===null||decodeStyle(body.style));
   run('UPDATE players SET style=? WHERE id=?',body.style,uid);
   if(!body.style)run("DELETE FROM connections WHERE other=? AND kind='vote'",uid);
  }else if(route==='connect'){
   requireOk(['vote','friend','block'].includes(body.kind)&&body.other!==uid&&typeof body.on==='boolean');
   requireOk(one('SELECT 1 FROM players WHERE id=? AND style IS NOT NULL',body.other));
   if(body.kind!=='block')requireOk(!one("SELECT 1 FROM connections WHERE kind='block' AND ((owner=? AND other=?) OR (owner=? AND other=?))",uid,body.other,body.other,uid),403);
   if(body.on)run('INSERT OR IGNORE INTO connections VALUES(?,?,?)',uid,body.other,body.kind);
   else run('DELETE FROM connections WHERE owner=? AND other=? AND kind=?',uid,body.other,body.kind);
  }else if(route==='score'){
   requireOk(body.key===day);
   const round=replay('daily',day,body.path);
   requireOk(round);
   run('INSERT INTO scores VALUES(?,?,?) ON CONFLICT(day,owner) DO UPDATE SET points=max(points,excluded.points)',day,uid,round.progress);
  }else if(route==='logout'||route==='delete'){
   if(route==='delete')run('DELETE FROM players WHERE id=?',uid);
   else run('DELETE FROM sessions WHERE hash=?',sid);
   return {body:{ok:true},headers:{'Set-Cookie':cookie('session','',0)}};
  }else if(route==='checkout'&&store){
   if(hasFrame(uid))return {body:{owned:true}};
   return {body:{url:await store.checkout(uid)}};
  }else requireOk(false,404);
  return {body:{ok:true}};
 }
 return {call,close:()=>{clearInterval(cleanup);db.close();}};
}
