import {soloCollection} from './covers.mjs';
import {pageIndex} from './pages.mjs';
import {members} from './member.mjs';
import {seasonView,participate,settle} from './season.mjs';
import {recordScore,balance,exchangeFrame,tradeRibbon,weekBoard,scoreBoard,claimMail} from './account.mjs';
import {metric} from './analytics.mjs';
import {openDatabase,transaction} from './database.mjs';
import {createHash,randomBytes} from 'node:crypto';
import {calendar,replay} from '../docs/fair-core.mjs';
import {decodeStyle} from '../docs/style-code.mjs';
import {verify} from '../docs/backup-core.mjs';
import {providers,shop,signedEvent} from './providers.mjs';
export const random=()=>randomBytes(24).toString('hex');
const digest=value=>createHash('sha256').update(value).digest('hex');
const requireOk=(ok,status=400)=>{if(!ok)throw Object.assign(Error('Rejected'),{status});};
export function service({path,origin,cloud=false,env=process.env,login=providers(env,origin),store=shop(env,origin)}){
 const db=openDatabase(path);
 const one=(sql,...args)=>db.prepare(sql).get(...args);
 const rows=(sql,...args)=>db.prepare(sql).all(...args);
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const clean=()=>{
  run('DELETE FROM metrics WHERE day<?',calendar().day-30);
  if(env.COMMUNITY!=='off')settle(db,calendar().season);
  run('DELETE FROM presence WHERE day<?',calendar().day-29);
  run('DELETE FROM counts WHERE day<?',calendar().day-29);
  run('DELETE FROM challenges WHERE expires<?',Date.now());
  run('DELETE FROM sessions WHERE expires<?',Date.now());
 };
 clean();
 const cleanup=setInterval(clean,3600000);
 cleanup.unref();
 const secure=origin.startsWith('https:');
 const cookie=(name,val,age)=>(cloud&&name==='session'?'rp_session':name)+'='+val+'; Path='+(cloud?'/':'/api')+'; HttpOnly; Max-Age='+age+(secure?'; Secure':'')+'; SameSite='+(secure&&name==='oidc'?'None':'Lax');
 const member=cloud?members(db,path,cookie,env):null;
 const collection=member?soloCollection(db,requireOk):null;
 const redirect=(url,cookies)=>({status:303,headers:{Location:url,'Set-Cookie':cookies}});
 const hasFrame=id=>!!one('SELECT 1 FROM orders WHERE owner=? AND refunded=0',id);
 async function call({path,method,headers,raw=Buffer.alloc(0),query=new URLSearchParams()}){
  requireOk(/^(?:(?:auth|callback)\/(?:apple|google|trial[ab])|[a-z]+)$/.test(path),404);
  const [route,provider]=path.split('/');
  if(env.COMMUNITY==='off'&&['season','community','publish','connect','report','score','exchange'].includes(route))requireOk(false,404);

  const now=Date.now(),{day,week,season}=calendar(now);
  const cookies=Object.fromEntries((headers.cookie||'').split(';').map(k=>k.trim().split('=')));
  const sid=digest((cloud?cookies.rp_session:cookies.session)||'');
  const user=one('SELECT p.id,p.style,p.revision FROM sessions s JOIN players p ON p.id=s.owner WHERE s.hash=? AND s.expires>?',sid,now);
  const uid=user?.id;
  if(member&&uid)member.authorize(uid,headers,route);
  const suspended=!!uid&&!!one('SELECT 1 FROM barred WHERE owner=?',uid);
  if(suspended)requireOk(['status','logout','delete','metrics'].includes(route),403);
  if(method==='GET'&&route==='status')return {body:{login:Object.keys(login),user:user?{...user,suspended,frame:hasFrame(uid),stars:balance(db,uid),
    unread:one('SELECT count(*) n FROM mail WHERE owner=? AND claimed IS NULL',uid).n,
    items:rows('SELECT sku FROM inventory WHERE owner=?',uid).map(x=>x.sku)}:null,price:store?.amount,
    community:env.COMMUNITY!=='off',analytics:env.ANALYTICS!=='off',
    notices:rows('SELECT ko,en,bonus FROM notices WHERE starts<=? AND ends>? ORDER BY starts DESC LIMIT 5',now,now)}};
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
   return redirect(provider.startsWith('trial')?'/?account=1#read':'/#read',[cookie('session',token,604800),cookie('oidc','',0)]);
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
  if(method==='POST')requireOk(body&&typeof body==='object'&&!Array.isArray(body));
  if(member&&body&&['register','login','reset'].includes(route))return member.auth(route,body,sid,headers['user-agent'],headers);
  if(member&&route==='profile'&&!body){
   const profile={member:member.profile(uid)};
   if(uid&&query.has('box')){
    const request=query.get('box');
    requireOk(/^[a-f0-9]{32}$/.test(request));
    profile.box=one('SELECT rev,item,ribbons FROM box_receipts WHERE owner=? AND request=?',uid,request)??null;
   }
   return {body:profile};
  }
  if(member&&body&&headers['x-player'])requireOk(headers['x-player']===uid,403);
  if(route==='metrics'&&body){
   requireOk(typeof body.id==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(body.id));
   requireOk(env.ANALYTICS!=='off'||body.event==='remove',404);
   metric(db,digest(body.id),day,body);
   return {body:{ok:true}};
  }
  requireOk(user,401);
  // Parallel reads from an older tab must not display the next signed-in member's records.
  if(member&&!body&&headers['x-player'])requireOk(headers['x-player']===uid,403);
  if(member&&route==='wallet'&&body)return member.mutate(uid,sid,body);
  if(member&&route==='admin')return member.admin(uid,body,query);
  if(member){
   if(route==='delete')requireOk(false,403);
   if(route==='ribbon'&&body){
    requireOk(body.owner===uid&&!member.club.profile(uid).test,403);
    return {body:tradeRibbon(db,uid,body,requireOk)};
   }
   if(route==='covers'&&body)return {body:collection(uid,body)};
   if(route==='club')return member.club.call(uid,sid,body);
   if(route==='show'&&!body)return {body:member.club.show(uid)};
   if(route==='records'&&!body)return {body:member.club.records(uid,sid,query)};
   if(route==='manage'&&!body)return {body:member.club.manage(uid,query)};
   if(route==='play'&&body)return member.play(uid,body);
   if(route==='loss'&&body)return member.loss(uid,body);
   if(body&&['score','season','publish','connect','report'].includes(route))requireOk(!member.club.profile(uid).test,403);
  }
  if(route==='mail'){
   if(body){
    requireOk(body.owner===uid,403);
    requireOk(typeof body.id==='string'&&body.id.length===36);
    requireOk(claimMail(db,uid,body.id),409);
   }
   return {body:{stars:balance(db,uid),letters:rows(`SELECT id,ko,en,stars,sent,claimed FROM mail
    WHERE owner=? ORDER BY (claimed IS NULL) DESC,sent DESC,id LIMIT 50`,uid)}};
  }
  if(route==='season'){
   settle(db,season);
   if(member&&body?.action==='join')requireOk(!one('SELECT 1 FROM hidden_scores WHERE owner=?',uid),403);
   if(body)participate(db,user,season,body,requireOk);
   const result=seasonView(db,uid,season);
   if(member)for(const row of [...result.score,...result.style])row.nick=member.club.label(row.owner);
   return {body:result};
  }
  if(route==='save'&&!body){
   const row=one('SELECT revision,save FROM players WHERE id=?',uid);
   return {body:{id:uid,revision:row.revision,copy:JSON.parse(row.save)}};
  }
  if(route==='community'&&!body){
   const compact=member&&query.has('section');
   const section=query.get('section');
   const start=week*7-3;
   function gallery(list,extra={}){
    const size=section==='ranks'?10:query.get('size')==='6'?6:4;
    const total=Math.max(1,Math.ceil(list.length/size));
    const locate=query.get('locate');
    const found=locate?list.findIndex(r=>(r.owner||r.id)===locate):-1;
    const index=found>=0?Math.floor(found/size):Math.min(pageIndex(query),total-1);
    const rows=list.slice(index*size,(index+1)*size);
    for(const r of rows)r.nick=member.club.label(r.id||r.owner);
    const incoming=one(`SELECT count(*) n FROM connections c WHERE c.other=? AND c.kind='friend'
     AND NOT EXISTS(SELECT 1 FROM connections WHERE owner=? AND other=c.owner AND kind='friend')
     AND c.owner NOT IN (SELECT owner FROM barred)
     AND NOT EXISTS(SELECT 1 FROM connections WHERE kind='block' AND ((owner=c.owner AND other=?) OR (owner=? AND other=c.owner)))`,uid,uid,uid,uid).n;
    return {body:{...extra,rows,index,total,count:list.length,incoming}};
   }
   if(compact){
    requireOk(!member.club.profile(uid).test,403);
    if(section==='ranks'){
     const mode=query.get('period');
     if(mode==='season')settle(db,season);
     const board=mode==='season'?seasonView(db,uid,season,Number.MAX_SAFE_INTEGER).score:
      scoreBoard(db,mode==='week'?start:day,mode==='week'?start+7:day+1,uid,Number.MAX_SAFE_INTEGER,cloud);
     return gallery(board,{mine:board.find(r=>r.owner===uid)});
    }
    if(section==='week'){
     const {rows,...meta}=member.club.show(uid,false);
     return gallery(rows,{...meta,voted:rows.some(r=>r.voted),entered:rows.some(r=>r.owner===uid)});
    }
    if(section==='season'){
     settle(db,season);
     const {style,ends,entered,joined}=seasonView(db,uid,season,Number.MAX_SAFE_INTEGER);
     return gallery(style,{season,ends,entered,joined,voted:style.some(r=>r.voted)});
    }
    requireOk(section==='friends'||section==='looks');
   }
   // A private outfit is never part of the public gallery. Pending requests
   // and mutual friends still need an identity even after unpublishing.
   const group=compact&&query.get('group');
   const contacts=['friends','sent','received'].includes(group);
   const list=rows(`SELECT p.id,p.style,
    (SELECT count(*) FROM connections WHERE other=p.id AND kind='vote' AND owner NOT IN (SELECT owner FROM barred)) votes,
    EXISTS(SELECT 1 FROM connections WHERE owner=? AND other=p.id AND kind='vote') voted,
    EXISTS(SELECT 1 FROM connections WHERE owner=p.id AND other=? AND kind='friend') received,
    EXISTS(SELECT 1 FROM connections WHERE owner=? AND other=p.id AND kind='friend') sent
    FROM players p WHERE (p.style IS NOT NULL OR (? AND (received OR sent))) AND p.id<>? AND NOT EXISTS(SELECT 1 FROM barred WHERE owner=p.id)
    AND NOT EXISTS(SELECT 1 FROM connections WHERE kind='block' AND ((owner=? AND other=p.id) OR (owner=p.id AND other=?)))
    ORDER BY (sent AND received) DESC,received DESC,votes DESC,p.id LIMIT ?`,uid,uid,uid,Number(contacts),uid,uid,uid,compact?-1:50);
   if(compact){
    const filtered=list.filter(r=>group==='friends'?r.sent&&r.received:group==='sent'?r.sent&&!r.received:group==='received'?r.received&&!r.sent:true);
    const blocked=rows("SELECT other FROM connections WHERE owner=? AND kind='block'",uid)
     .map(({other})=>({other,nick:member.club.label(other)}));
    return gallery(filtered.map(r=>r.style?r:{id:r.id,style:null,sent:r.sent,received:r.received}),{blocked});
   }
   const board=scoreBoard(db,day,day+1,uid,50,cloud);
   const blocked=rows("SELECT other FROM connections WHERE owner=? AND kind='block'",uid);
   const ranks=weekBoard(db,week,uid,cloud);
   if(member)for(const row of [...list,...board,...ranks.rows])row.nick=member.club.label(row.id||row.owner);
   return {body:{list,board,blocked,week:ranks}};
  }
  requireOk(body,404);
  if(route==='save'){
   requireOk(Number.isSafeInteger(body.revision));
   requireOk(body.id===uid,403);
   await verify(body.copy,member?uid:undefined);
   requireOk(one('SELECT 1 FROM sessions WHERE hash=? AND owner=? AND expires>?',sid,uid,Date.now()),401);
   const next=one('UPDATE players SET revision=revision+1,save=? WHERE id=? AND revision=? RETURNING revision',JSON.stringify(body.copy),uid,body.revision);
   requireOk(next,409);return {body:next};
  }
  if(route==='publish'){
   requireOk(body.style===null||decodeStyle(body.style));
   member?.publish(uid,body.style);
   transaction(db,()=>{
    run('UPDATE players SET style=? WHERE id=?',body.style,uid);
    if(body.style)return;
    if(member){
     run('DELETE FROM shows WHERE owner=?',uid);
     run('DELETE FROM ballots WHERE candidate=?',uid);
     run('UPDATE entries SET style=NULL WHERE owner=?',uid);
    }else run('DELETE FROM entries WHERE style IS NOT NULL AND owner=?',uid);
    run("DELETE FROM connections WHERE other=? AND kind='vote'",uid);
   });
  }else if(route==='connect'){
   requireOk(['vote','friend','block'].includes(body.kind)&&body.other!==uid&&typeof body.on==='boolean');
   const {other,kind,on,intent}=body;
   requireOk(typeof other==='string');
   if(member&&body.owner!==undefined)requireOk(body.owner===uid,403);
   transaction(db,()=>{
    const target=one('SELECT style FROM players WHERE id=?',other);
    const friend=(a,b)=>!!one("SELECT 1 FROM connections WHERE owner=? AND other=? AND kind='friend'",a,b);
    const sent=friend(uid,other),received=friend(other,uid);
    const known=member&&(sent||received);
    requireOk(target&&(target.style!==null||(kind==='block'&&!on)||(known&&(kind==='friend'||kind==='block'))));
    if(kind!=='block')requireOk(!one("SELECT 1 FROM connections WHERE kind='block' AND ((owner=? AND other=?) OR (owner=? AND other=?))",uid,other,other,uid),403);
    if(kind==='friend'&&member){
     // Validate the displayed relationship before changing it. A stale
     // decline/withdraw action must never break an accepted friendship.
     if(intent!==undefined){
      const expected=on?(received?'accept':'request'):sent?(received?'remove':'withdraw'):'decline';
      requireOk(intent===expected&&(on?!sent:sent||received),409);
     }
     if(on)requireOk(!one('SELECT 1 FROM barred WHERE owner=?',other),403);
     if(!on){
      if(intent==='decline'||(sent&&received))
       run("DELETE FROM connections WHERE owner=? AND other=? AND kind='friend'",other,uid);
      if(sent)run("DELETE FROM connections WHERE owner=? AND other=? AND kind='friend'",uid,other);
      return;
     }
    }
    if(kind==='block'&&on){
     if(member)run('DELETE FROM likes WHERE (voter=? AND candidate=?) OR (candidate=? AND voter=?)',uid,other,uid,other);
     run('DELETE FROM ballots WHERE (voter=? AND candidate=?) OR (candidate=? AND voter=?)',uid,other,uid,other);
     run("DELETE FROM connections WHERE kind IN ('friend','vote') AND ((owner=? AND other=?) OR (owner=? AND other=?))",uid,other,other,uid);
    }
    if(on)run('INSERT OR IGNORE INTO connections VALUES(?,?,?)',uid,other,kind);
    else run('DELETE FROM connections WHERE owner=? AND other=? AND kind=?',uid,other,kind);
   });
  }else if(route==='score'){
   requireOk(body.key===day);
   const round=replay('daily',day,body.path);
   requireOk(round);
   if(member)requireOk(!one('SELECT 1 FROM hidden_scores WHERE owner=?',uid),403);
   const before=balance(db,uid);
   recordScore(db,uid,day,round.progress);
   if(member)return {body:{ok:true,stars:balance(db,uid),added:balance(db,uid)-before}};
  }else if(route==='exchange'){
   if(member&&body.owner!==undefined)requireOk(body.owner===uid,403);
   requireOk(balance(db,uid)>=5,409);
   requireOk(exchangeFrame(db,uid),409);
  }else if(route==='report'){
   if(member)return member.club.report(uid,body.other,body.category);
   requireOk(['style','conduct','other'].includes(body.category)&&body.other!==uid&&one('SELECT 1 FROM players WHERE id=? AND style IS NOT NULL',body.other));
   run('INSERT OR IGNORE INTO reports(owner,other,category,at) VALUES(?,?,?,?)',uid,body.other,body.category,now);
  }else if(route==='logout'||route==='delete'){
   if(route==='delete'){
    transaction(db,()=>{
     run("UPDATE audit SET target='deleted' WHERE target=?",uid);
     run('DELETE FROM players WHERE id=?',uid);
    });
   }
   else run('DELETE FROM sessions WHERE hash=?',sid);
   return {body:{ok:true},headers:{'Set-Cookie':cookie('session','',0)}};
  }else if(route==='checkout'&&store){
   if(hasFrame(uid))return {body:{owned:true}};
   return {body:{url:await store.checkout(uid)}};
  }else requireOk(false,404);
  return {body:{ok:true}};
 }
 return {call,ready:()=>!!one('SELECT 1'),close:()=>{clearInterval(cleanup);member?.close();db.close();}};
}
