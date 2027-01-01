import {randomUUID,randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {playSummary} from './play.mjs';
import {readPage} from './pages.mjs';
import {transaction} from './database.mjs';
import {summarize} from '../docs/profile-core.mjs';
import {validNickname} from '../docs/profile-store.mjs';
import {avatarBalance,validAvatar,emptyAvatar,dressAvatar} from '../docs/avatar-core.mjs';
import {emptyJourney} from '../docs/journey-saves.mjs';
import {period,updateWeek,routinePoints,currentWeek,goals,goalPoints} from '../docs/week-core.mjs';
import {stageNumber,order} from '../docs/campaign.mjs';
import {itemById,regularId,avatarThemes} from '../docs/avatar-data.mjs';
import {catalog,collectionMission,matchesShopTheme} from '../docs/wardrobe-core.mjs';
import {isFor} from '../docs/menswear.mjs';
import {weeklyWishPrice} from '../docs/collection-core.mjs';
import {styleCode} from '../docs/style-code.mjs';
import {calendar,targets,passRewards,currentFair,updateFair} from '../docs/fair-core.mjs';
import {balance,redeemMail} from './account.mjs';

const dayMs=86400000;
const hash=x=>createHash('sha256').update(x).digest('hex');
const passwordOK=x=>typeof x==='string'&&x.length>=8&&x.length<=128;
const items=catalog.filter(i=>i.price&&!i.reward&&!i.box&&i.id===regularId(i.id));
function check(ok,status=400){if(!ok)throw Object.assign(Error('Rejected'),{status});}
const text=(v,max=80)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[\x00-\x1f]/.test(v);
const memberRef='TEXT REFERENCES members(owner) ON DELETE CASCADE';
const schema=`
 CREATE TABLE IF NOT EXISTS profiles(owner ${memberRef} PRIMARY KEY,nick TEXT UNIQUE,title TEXT,recovery TEXT,leaveAt INTEGER,test INTEGER DEFAULT 0,joined INTEGER,epoch INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS hidden_scores(owner ${memberRef} PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS report_tickets(id INTEGER PRIMARY KEY AUTOINCREMENT,owner ${memberRef},other ${memberRef},category TEXT,at INTEGER,resolved INTEGER DEFAULT 0,closed INTEGER);
 CREATE UNIQUE INDEX IF NOT EXISTS active_ticket ON report_tickets(owner,other) WHERE resolved=0;
 CREATE TABLE IF NOT EXISTS report_names(ticket INTEGER PRIMARY KEY REFERENCES report_tickets(id) ON DELETE CASCADE,nick TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS support_cases(
  ref TEXT PRIMARY KEY,owner ${memberRef} NOT NULL,request TEXT NOT NULL,category TEXT NOT NULL,question TEXT NOT NULL,
  opened INTEGER NOT NULL,answer TEXT,closed INTEGER,UNIQUE(owner,request));
 CREATE INDEX IF NOT EXISTS support_owner ON support_cases(owner,opened);
 CREATE INDEX IF NOT EXISTS support_closed ON support_cases(closed);
 CREATE TABLE IF NOT EXISTS held_rewards(owner ${memberRef},ref TEXT,name TEXT,amount INTEGER,expires INTEGER,PRIMARY KEY(owner,ref));
 CREATE TABLE IF NOT EXISTS season_progress(owner ${memberRef},season INTEGER,mode TEXT,plays INTEGER,firstAt INTEGER,finished INTEGER,PRIMARY KEY(owner,season,mode));
 CREATE TABLE IF NOT EXISTS logins(id TEXT PRIMARY KEY,owner ${memberRef},session TEXT,at INTEGER,device TEXT);
 CREATE INDEX IF NOT EXISTS login_owner ON logins(owner,at);
 CREATE TABLE IF NOT EXISTS closet(owner ${memberRef},sku TEXT,acquired INTEGER,source TEXT,PRIMARY KEY(owner,sku));
 CREATE TABLE IF NOT EXISTS progress(owner ${memberRef},level INTEGER,stars INTEGER,points INTEGER,moves INTEGER,PRIMARY KEY(owner,level));
 CREATE TABLE IF NOT EXISTS rounds(id INTEGER PRIMARY KEY,owner ${memberRef},kind TEXT,level INTEGER,seed TEXT,points INTEGER,chain INTEGER,won INTEGER,at INTEGER,paid INTEGER);
 CREATE INDEX IF NOT EXISTS rounds_time ON rounds(owner,at);
 CREATE TABLE IF NOT EXISTS prizes(owner ${memberRef},ref TEXT,at INTEGER,delta INTEGER,PRIMARY KEY(owner,ref));
 CREATE TABLE IF NOT EXISTS offers(sku TEXT PRIMARY KEY,price INTEGER,enabled INTEGER,untilAt INTEGER);
 CREATE TABLE IF NOT EXISTS festivals(id TEXT PRIMARY KEY,label TEXT,points INTEGER,starts INTEGER,ends INTEGER);
 CREATE TABLE IF NOT EXISTS shows(week INTEGER,owner ${memberRef},style TEXT,entered INTEGER,PRIMARY KEY(week,owner));
 CREATE TABLE IF NOT EXISTS likes(week INTEGER,voter ${memberRef},candidate TEXT,PRIMARY KEY(week,voter),
   FOREIGN KEY(week,candidate) REFERENCES shows(week,owner) ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS club_actions(id TEXT PRIMARY KEY,actor ${memberRef},at INTEGER);
 CREATE INDEX IF NOT EXISTS activity_owner_time ON activity(owner,at);
`;
export function createClub(db,find,derive){
 const run=(sql,...p)=>db.prepare(sql).run(...p);
 const one=(sql,...p)=>db.prepare(sql).get(...p);
 const all=(sql,...p)=>db.prepare(sql).all(...p);
 function init(id,at){
  run('INSERT INTO profiles(owner,joined) VALUES(?,?)',id,at);
  const m=find(id);
  sync(id,JSON.parse(m.wallet),JSON.parse(m.journey),'initial',at);
 }
 function sync(id,v,j,source,at=Date.now(),before){
  for(const sku of v.owned)if(!before?.owned.includes(sku))run('INSERT OR IGNORE INTO closet VALUES(?,?,?,?)',id,sku,at,source);
  for(const sku of before?.owned||[])if(!v.owned.includes(sku))run('DELETE FROM closet WHERE owner=? AND sku=?',id,sku);
  if(j)for(const [level,r] of Object.entries(j.records))run('INSERT OR REPLACE INTO progress VALUES(?,?,?,?,?)',id,+level,r.stars,r.score,r.moves);
 }
 transaction(db,()=>{
  const initial=!one("SELECT 1 FROM sqlite_master WHERE type='table' AND name='report_tickets'");
  db.exec(schema);
  if(initial)run('INSERT INTO report_tickets(id,owner,other,category,at,resolved) SELECT id,owner,other,category,at,resolved FROM reports');
  run('INSERT OR IGNORE INTO hidden_scores SELECT owner FROM profiles WHERE leaveAt IS NOT NULL');
  run(`INSERT INTO logins SELECT lower(hex(randomblob(16))),s.owner,s.hash,s.expires-604800000,'기존 로그인'
    FROM sessions s JOIN members USING(owner) WHERE s.expires>? AND NOT EXISTS(SELECT 1 FROM logins WHERE session=s.hash)`,Date.now());
  for(const m of all('SELECT owner FROM members WHERE owner NOT IN (SELECT owner FROM profiles)'))init(m.owner,one('SELECT min(at) at FROM activity WHERE owner=?',m.owner).at);
 });
 const profile=id=>one('SELECT * FROM profiles WHERE owner=?',id);
 // The unique open ticket handles double taps. Closing it frees the pair for a new incident.
 function report(id,other,category){
  check(typeof other==='string'&&other!==id&&['style','conduct','nickname','other'].includes(category));
  return transaction(db,()=>{
   // A public ranking is visible even without a public outfit. A previously seen
   // ID alone must not let someone probe private profiles or report a stranger.
   const {day,week,season}=calendar(),since=Date.UTC(Math.floor(season/4),season%4*3-1,1)/dayMs;
   check(!one("SELECT 1 FROM connections WHERE kind='block' AND ((owner=? AND other=?) OR (owner=? AND other=?))",id,other,other,id),403);
   const person=one('SELECT style FROM players WHERE id=? AND id NOT IN (SELECT owner FROM barred)',other);
   check(person);
   if(!person.style){
    const contact=one("SELECT 1 FROM connections WHERE kind='friend' AND ((owner=? AND other=?) OR (owner=? AND other=?))",id,other,other,id);
    const ranked=!one('SELECT 1 FROM hidden_scores WHERE owner=?',other)&&(
     one('SELECT 1 FROM scores WHERE owner=? AND day BETWEEN ? AND ?',other,week*7-3,day)||
     one('SELECT 1 FROM entries JOIN scores USING(owner) WHERE owner=? AND season=? AND day BETWEEN ? AND ? AND points>0',other,season,since,day));
    check(category!=='style'&&(contact||ranked&&category==='nickname'));
   }
   run('INSERT OR IGNORE INTO report_tickets(owner,other,category,at) VALUES(?,?,?,?)',id,other,category,Date.now());
   const ticket=one('SELECT id,category FROM report_tickets WHERE owner=? AND other=? AND resolved=0',id,other);
   if(!ticket.category.split(',').includes(category))
    run("UPDATE report_tickets SET category=category||','||? WHERE id=?",category,ticket.id);
   run('INSERT OR IGNORE INTO report_names VALUES(?,?)',ticket.id,label(other));
   return {body:{ok:true,ticket:ticket.id}};
  });
 }
 // A ticket reference identifies a conversation, never the authority to read it.
 function validNote(value){
  return typeof value==='string'&&value.trim().length>=3&&value.length<=500&&
   !/[\x00-\x09\x0b-\x1f\u202a-\u202e\u2066-\u2069]|[0-9a-f]{36}/i.test(value);
 }
 function contact(id,{request,category,question},now){
  check(typeof request==='string'&&/^[a-f0-9-]{36}$/.test(request)&&validNote(question));
  check(['account','privacy','abuse','problem','appeal'].includes(category));
  const old=one('SELECT ref,category,question FROM support_cases WHERE owner=? AND request=?',id,request);
  if(old){
   check(old.category===category&&old.question===question.trim(),409);
   return {ok:true,ref:old.ref};
  }
  check(one('SELECT count(*) n FROM support_cases WHERE owner=? AND opened>?',id,now-dayMs).n<5,429);
  const ref='RP-'+randomBytes(6).toString('hex').toUpperCase();
  run('INSERT INTO support_cases(ref,owner,request,category,question,opened) VALUES(?,?,?,?,?,?)',ref,id,request,category,question.trim(),now);
  return {ok:true,ref};
 }
 function purge(){
  transaction(db,()=>{
   run('DELETE FROM players WHERE id IN (SELECT owner FROM profiles WHERE leaveAt<=?)',Date.now());
   const limit=Date.now()-90*dayMs;
   run('DELETE FROM logins WHERE at<?',limit);
   run('DELETE FROM support_cases WHERE closed<?',limit);
   run('DELETE FROM report_names WHERE ticket IN (SELECT id FROM report_tickets WHERE closed<?)',limit);
  });
 }
 function login(id,sid,agent=''){
  const os=/iPhone|iPad/.test(agent)?'iOS':/Android/.test(agent)?'Android':/Windows/.test(agent)?'Windows':/Macintosh/.test(agent)?'Mac':'기타';
  const browser=/Edg/.test(agent)?'Edge':/Chrome|CriOS/.test(agent)?'Chrome':/Firefox/.test(agent)?'Firefox':/Safari/.test(agent)?'Safari':'브라우저';
  run('INSERT INTO logins VALUES(?,?,?,?,?)',randomUUID(),id,sid,Date.now(),os+' · '+browser);
 }
 function record(id,action,before,after,game,result,event){
  if(action==='purchaseAvatar'||action==='purchaseAndWearAvatar')recordWishSale(id,result);
  sync(id,after,null,action,Date.now(),before);
  if(action==='saveFair'&&after.fair.serial!==(before.fair?.serial||0)){
   // updateFair validated this specific path and incremented the serial once.
   const {mode,key}=event;
   if(mode==='daily'||after.fair.clears>(before.fair?.clears||0))
    run('INSERT INTO rounds VALUES(NULL,?,?,?,?,?,?,?,?,?)',id,'fair-'+mode,null,String(key),0,0,1,Date.now(),result.pay);
  }
  recordRound(id,game,result);
  if(action==='saveFair'&&event.type==='round'&&after.fair.serial!==(before.fair?.serial||0)){
   const {season,xp}=after.fair,at=Date.now();
   run(`INSERT INTO season_progress VALUES(?,?,?,1,?,?) ON CONFLICT(owner,season,mode)
     DO UPDATE SET plays=plays+1, finished=coalesce(finished,excluded.finished)`,
     id,season,event.mode,at,xp>=targets.at(-1)?at:null);
  }
  if(['claimAvatarGame','claimWeek','claimVisit','saveFair'].includes(action))protect(id,Date.now());
 }
 function replayWeek(id,now=Date.now()){
  const {week}=calendar(now);
  const start=(week*7-3)*dayMs;
  const rows=all("SELECT level FROM rounds WHERE owner=? AND at>=? AND at<? AND kind='journey-improvement' ORDER BY level",id,start,start+7*dayMs);
  return {week,ids:rows.map(row=>row.level)};
 }
 function recordRound(id,game,result){
  if(!game)return;
  const s=game.state;
  if(game.kind==='journey'){
   // Only the server's merged record can improve a personal best. Read the
   // previous validated row before replacing it in this same wallet transaction.
   const old=result.duplicate&&one('SELECT stars,moves,points FROM progress WHERE owner=? AND level=?',id,s.level);
   const next=syncProgress(id,s.level);
   if(old&&next&&(next.stars>old.stars||next.moves<old.moves||next.score>old.points)){
    const now=Date.now(),week=calendar(now).week;
    // A zero-value completion is separate from both the lifetime 80 P
    // receipt and retry analytics. One slot per stable ID across v4 and v5.
    const added=run(`INSERT INTO rounds(owner,kind,level,seed,points,chain,won,at,paid)
      SELECT ?,'journey-improvement',?,?,0,0,1,?,0
      WHERE NOT EXISTS (SELECT 1 FROM rounds WHERE owner=? AND kind='journey-improvement' AND level=? AND at>=?)`,
     id,s.level,s.seed,now,id,s.level,(week*7-3)*dayMs);
    if(added.changes)result.replayCredit=true;
   }
  }
  if(result.duplicate)return;
  run('INSERT INTO rounds VALUES(NULL,?,?,?,?,?,?,?,?,?)',id,game.kind,s.level??null,s.seed,s.score,Math.max(0,...s.turns),1,Date.now(),result.receipt.amount);
 }
 function syncProgress(id,level){
  const r=JSON.parse(find(id).journey).records[level];
  if(r)run('INSERT OR REPLACE INTO progress VALUES(?,?,?,?,?)',id,level,r.stars,r.score,r.moves);
  return r;
 }
 function change(id,action,detail,update){
  const m=find(id);
  check(m,404);
  const prev=JSON.parse(m.wallet),v=structuredClone(prev);
  update(v);
  check(validAvatar(v),409);
  const bal=avatarBalance(v);
  run('UPDATE members SET wallet=?,rev=rev+1 WHERE owner=?',JSON.stringify(v),id);
  run('INSERT INTO activity VALUES(NULL,?,?,?,?,?,?,?)',id,Date.now(),action,detail,bal-avatarBalance(prev),bal,m.rev+1);
  sync(id,v,null,action,Date.now(),prev);
 }
 function adjust(v,delta){
  v.club??={credit:0,debit:0,items:[]};
  check(Number.isSafeInteger(delta)&&Math.abs(delta)<=100000&&avatarBalance(v)+delta>=0,409);
  if(delta>=0){v.club.credit+=delta;v.earned+=delta;}
  else{v.club.debit-=delta;v.spent-=delta;}
 }
 function grant(v,sku,cost=0){
  check(items.some(i=>i.id===sku)&&!v.owned.includes(sku),409);
  adjust(v,-cost);v.club.items.push(sku);v.owned.push(sku);
 }
 const label=id=>profile(id)?.nick||'모델 '+id.slice(0,6);
 const admin=id=>check(find(id)?.admin,403);
 const audit=(id,action,target,reason)=>run('INSERT INTO audit VALUES(NULL,?,?,?,?,?)',Date.now(),id,action,target,reason);
 const active=(id,sid)=>check(one('SELECT 1 FROM sessions WHERE hash=? AND owner=? AND expires>?',sid,id,Date.now()),401);
 function stats(id){
  const m=find(id),p=profile(id);
  const {best,chain}=one("SELECT coalesce(max(CASE WHEN kind='score' THEN points END),0) best,coalesce(max(chain),0) chain FROM rounds WHERE owner=? AND won=1",id);
  return summarize({title:p.title,chain},JSON.parse(m.journey),{best},JSON.parse(m.wallet));
 }
 function missions(id,summary,now){
  const {week}=calendar(now),day=Math.floor((now+32400000)/dayMs);
  const fromDay=day*dayMs-32400000,fromWeek=(week*7-3)*dayMs;
  const total=(from,includeImprovements=true)=>one("SELECT count(*) n FROM rounds WHERE owner=? AND won=1 AND at>=? AND (?=1 OR kind<>'journey-improvement')",id,from,Number(includeImprovements)).n;
  const prizes=new Set(all('SELECT ref FROM prizes WHERE owner=?',id).map(r=>r.ref));
  const list=[];
  const add=(ref,name,n,goal,amount,ends)=>list.push({ref,name,n,goal,amount,ends,claimed:prizes.has(ref)});
  add('day:'+day,'오늘 퍼즐 완주',total(fromDay),1,15,fromDay+dayMs);
  add('week:'+week,'주간 퍼즐 완주',total(fromWeek),5,60,fromWeek+7*dayMs);
  add('stars:3','별 세 개로 첫 클리어',summary.stats.triples,1,20);
  for(let n=2;n<=Math.min(50,summary.level+1);n++){
   add('level:'+n,'레벨 '+n+' 달성',summary.level,n,20);
  }
  for(const f of all('SELECT * FROM festivals WHERE starts<=? AND ends>?',now,now))
   add('event:'+f.id,f.label,total(f.starts,false),1,f.points,f.ends);
  const wallet=JSON.parse(find(id).wallet);
  for(const theme of avatarThemes){
   const {n,goal}=collectionMission(theme.id,wallet);
   add('set:'+theme.id,theme.name+' 컬렉션',n,goal,50);
  }
  return list;
 }
 function prices(now,owner,wallet){
  const {week}=calendar(now);
  const theme=avatarThemes[week%avatarThemes.length];
  const list={};
  for(const i of items)if(matchesShopTheme(i,theme.id))list[i.id]=Math.floor(i.price*.8);
  for(const row of all('SELECT * FROM offers WHERE untilAt>?',now))list[row.sku]=row.enabled?row.price:null;
  const used=!!one('SELECT 1 FROM prizes WHERE owner=? AND ref=?',owner,'wish-sale:'+week);
  const pricing={list,theme:theme.name,themeId:theme.id,week,wishSale:{id:null,used}};
  const item=itemById(regularId(wallet.collection?.wish));
  const amount=weeklyWishPrice(item,pricing);
  if(amount!==null&&!wallet.owned.includes(item.id)&&isFor(item,wallet.body)){
   pricing.wishSale.id=item.id;
   list[item.id]=amount;
  }
  return pricing;
 }
 // One zero-value entitlement per member and week. Both checkout paths call
 // this inside the transaction that writes the wallet and actual paid amount.
 function recordWishSale(owner,result){
  if(result.wishWeek===undefined)return;
  const now=Date.now();
  check(calendar(now).week===result.wishWeek,409);
  check(run('INSERT OR IGNORE INTO prizes VALUES(?,?,?,0)',owner,'wish-sale:'+result.wishWeek,now).changes,409);
 }
 function purchase(before,action,input,quote,owner,quoteWeek,quoteWish){
  const wear=action==='purchaseAndWearAvatar';
  check(!wear||input&&typeof input==='object'&&!Array.isArray(input));
  const v=structuredClone(before),{list:rates,week,wishSale}=prices(Date.now(),owner,before);
  let total=0,changed=false,useWish=false;
  for(const id of new Set((wear?Object.values(input):[input]).filter(x=>x!==null).map(regularId))){
   if(v.owned.includes(id)){
    if(!wear)return {ok:false,reason:'owned'};
    continue;
   }
   const item=items.find(i=>i.id===id);
   if(!item||!isFor(item,v.body)||rates[id]===null)return {ok:false,reason:'locked'};
   if(wishSale.id===id||quoteWish===id){
    // An operator offer with the same price must not silently use a new week.
    if(week!==quoteWeek||quoteWish!==wishSale.id)return {ok:false,reason:'price'};
    useWish=true;
   }
   const price=rates[id]??item.price;
   total+=price;changed||=price!==item.price;
   if(avatarBalance(v)<price)return {ok:false,reason:'funds'};
   grant(v,id,price);
  }
  if(!wear&&typeof input!=='string')return {ok:false,reason:'invalid'};
  if((changed||quote!==undefined)&&total!==quote)return {ok:false,reason:'price'};
  const result=wear?dressAvatar(v,input):{ok:true,value:v};
  if(result.ok&&useWish)result.wishWeek=week;
  return result;
 }
 function activeRewards(id,summary,now){
  const v=JSON.parse(find(id).wallet),routine=currentWeek(v,now),fair=currentFair(v,now);
  const list=missions(id,summary,now);
  for(const [i,g] of goals.entries())list.push({
   ref:'routine:'+routine.week+':'+g.key,name:['3일 출석','시간별 퀘스트','자유 플레이'][i],
   n:routine.counts[i],goal:g.target,amount:goalPoints,claimed:!!(routine.paid&(1<<i)),routine:g.key,ends:(routine.week+7)*dayMs-32400000
  });
  for(const [i,goal] of targets.entries())list.push({
   ref:'pass:'+fair.season+':'+i,name:'시즌 보상 '+(i+1)+'단계',n:fair.xp,goal,amount:passRewards[i],claimed:i<fair.pass,step:i,ends:Date.UTC(Math.floor((fair.season+1)/4),((fair.season+1)%4)*3-1,1)
  });
  for(const m of all('SELECT * FROM mail WHERE owner=? AND claimed IS NULL ORDER BY sent DESC',id))
   list.push({ref:'mail:'+m.id,name:m.ko,n:1,goal:1,amount:m.stars,mail:m.id,claimed:false});
  return list;
 }
 // Earned entitlements outlive the rotation. Current claims still use the
 // original wallet rules. Carry-over credits can be redeemed exactly once.
 function protect(id,now){
  for(const q of activeRewards(id,stats(id),now)){
   if(!q.ends)continue;
   if(q.claimed)run('DELETE FROM held_rewards WHERE owner=? AND ref=?',id,q.ref);
   else if(q.n>=q.goal)run('INSERT OR IGNORE INTO held_rewards VALUES(?,?,?,?,?)',id,q.ref,q.name,q.amount,q.ends);
  }
 }
 function rewards(id,summary,now){
  const list=activeRewards(id,summary,now);
  const active=new Set(list.map(q=>q.ref));
  for(const q of all('SELECT ref,name,amount,expires FROM held_rewards WHERE owner=? ORDER BY expires,ref',id)){
   if(!active.has(q.ref))list.push({...q,held:true,n:1,goal:1,claimed:false});
  }
  return list;
 }
 function collect(id,refs,now,partial=false){
  check(Array.isArray(refs)&&refs.length>0&&new Set(refs).size===refs.length);
  const selected=new Set(refs);
  const batch=rewards(id,stats(id),now).filter(q=>selected.has(q.ref)&&!q.claimed&&q.n>=q.goal);
  check(batch.length&&(partial||batch.length===refs.length),409);
  let points=0,stars=0;
  for(const q of batch){
   if(q.mail){check(redeemMail(db,id,q.mail),409);stars+=q.amount;continue;}
   change(id,'mission',q.name,v=>{
    if(q.routine||q.step!==undefined){
     const res=q.routine?updateWeek(v,{...period(now),key:q.routine},now):
      updateFair(v,{type:'pass',step:q.step},JSON.parse(find(id).journey).records,now);
     check(res.ok,409);
     Object.assign(v,res.value);
    }else{
     run('INSERT INTO prizes VALUES(?,?,?,?)',id,q.ref,now,q.amount);
     adjust(v,q.amount);
    }
   });
   run('DELETE FROM held_rewards WHERE owner=? AND ref=?',id,q.ref);
   points+=q.amount;
  }
  return {ok:true,points,stars,skipped:refs.length-batch.length,
   received:batch.map(({ref,name,amount})=>({ref,name,amount}))};
 }
 function records(id,sid,query){
  const kind=query.get('kind');
  const read=(...args)=>readPage(db,query,'page',kind==='logins'||kind==='members'?5:10,...args);
  if(kind==='logins')return read('l.id,l.at,l.device,l.session=? current,s.expires',
   'FROM logins l LEFT JOIN sessions s ON s.hash=l.session AND s.expires>? WHERE l.owner=?','l.at DESC,l.rowid DESC',[Date.now(),id],[sid]);
  const caseFields='c.ref,c.category,c.question,c.opened,c.answer,c.closed';
  if(kind==='support')return read(caseFields,'FROM support_cases c WHERE c.owner=?','c.opened DESC,c.rowid DESC',[id]);
  if(kind==='tickets')return read('id,at,category,resolved,closed','FROM report_tickets WHERE owner=?','id DESC',[id]);
  if(kind==='points')return read('at,action,detail,delta,balance',"FROM activity WHERE owner=? AND (delta<>0 OR detail<>'')",'id DESC',[id]);
  if(kind==='stars')return read('l.ref,l.at,l.delta,m.ko AS gift,m.en AS giftEn',
   `FROM ledger l LEFT JOIN mail m ON m.owner=l.owner AND m.id=substr(l.ref,6) AND l.ref LIKE 'mail:%'
    WHERE l.owner=? AND l.unit='star'`,'l.at DESC,l.rowid DESC',[id]);
  if(kind==='closet')return read('sku,acquired,source','FROM closet WHERE owner=?','acquired DESC,sku',[id]);
  admin(id);
  if(kind==='inbox'||kind==='answered')return read(caseFields+',m.name',
   'FROM support_cases c JOIN members m ON m.owner=c.owner WHERE c.closed IS '+(kind==='inbox'?'NULL':'NOT NULL'),
   kind==='inbox'?'c.opened,c.rowid':'c.closed DESC,c.rowid DESC');
  const term=(query.get('q')||'').trim();
  const days=Number(query.get('days')||0);
  check(term.length<=60&&[0,1,7,30,90].includes(days));
  const since=days?Date.now()-days*dayMs:0;
  const search="instr(lower(m.name||' '||coalesce(p.nick,'')),lower(?))>0";
  if(kind==='transactions')return read('a.*,m.name','FROM activity a JOIN members m USING(owner) JOIN profiles p USING(owner) WHERE a.at>=? AND '+search,'a.id DESC',[since,term]);
  if(kind==='audit')return read('a.*,s.name actorName,m.name targetName',`FROM audit a LEFT JOIN members s ON s.owner=a.actor
   LEFT JOIN members m ON m.owner=a.target LEFT JOIN profiles p ON p.owner=a.target
   WHERE a.at>=? AND (instr(lower(coalesce(s.name,'')||' '||a.action||' '||a.reason),lower(?))>0 OR ${search})`,'a.id DESC',[since,term,term]);
  if(kind==='reports'||kind==='resolved')return read('r.*,m.name,n.nick','FROM report_tickets r JOIN members m ON m.owner=r.other LEFT JOIN report_names n ON n.ticket=r.id WHERE resolved=?','r.at DESC,r.id DESC',[Number(kind==='resolved')]);
  check(kind==='members');
  const page=read(`m.owner,m.name,m.admin,m.rev,m.wallet,p.test,p.nick,p.leaveAt,
    EXISTS(SELECT 1 FROM barred WHERE owner=m.owner) blocked,
    (SELECT max(at) FROM logins WHERE owner=m.owner) last,
    (SELECT count(*) FROM sessions WHERE owner=m.owner AND expires>?) sessions`,
    'FROM members m JOIN profiles p USING(owner) WHERE '+search,'m.rowid DESC',[term],[Date.now()]);
  page.rows=page.rows.map(({wallet,...row})=>{
   const v=JSON.parse(wallet);
   return {...row,points:avatarBalance(v),owned:v.owned,gifts:all("SELECT sku FROM closet WHERE owner=? AND source='give'",row.owner).map(i=>i.sku).filter(s=>!Object.values(v.equipped).includes(s)&&!Object.values(v.partner?.equipped||{}).includes(s))};
  });
  return page;
 }
 function home(id){
  const p=profile(id),summary=stats(id),now=Date.now(),m=find(id),{week}=calendar(now);
  return {owner:id,serverTime:now,replayWeek:replayWeek(id,now),ranksHidden:!!one('SELECT 1 FROM hidden_scores WHERE owner=?',id),frame:!!one("SELECT 1 FROM inventory WHERE owner=? AND sku='moon-frame'",id),nick:p.nick,display:label(id),title:p.title,summary,missions:rewards(id,summary,now),pricing:prices(now,id,JSON.parse(m.wallet)),rev:m.rev,
   theme:avatarThemes[week%avatarThemes.length].name,week,stars:balance(db,id),
   style:one('SELECT style FROM players WHERE id=?',id).style,currentStyle:styleCode(JSON.parse(m.wallet)),
   recovery:!!p.recovery,joined:p.joined,testing:!!p.test};
 }
 function show(id,names=true){
  const {week}=calendar(),rows=all(`SELECT s.owner,s.style,count(l.voter) votes,max(l.voter=?) voted FROM shows s
   LEFT JOIN likes l ON l.week=s.week AND l.candidate=s.owner AND l.voter NOT IN (SELECT owner FROM barred)
   WHERE s.week=? AND s.owner NOT IN (SELECT owner FROM barred)
   AND s.owner NOT IN (SELECT owner FROM profiles WHERE test=1)
   AND NOT EXISTS(SELECT 1 FROM connections WHERE kind='block' AND ((owner=? AND other=s.owner) OR (other=? AND owner=s.owner)))
   GROUP BY s.owner ORDER BY votes DESC,s.entered,s.owner`,id,week,id,id);
  return {week,ends:(week*7+4)*dayMs,theme:avatarThemes[week%avatarThemes.length].name,rows:names?rows.map(r=>({...r,nick:label(r.owner)})):rows};
 }
 function erasePublic(id){
  run('UPDATE players SET style=NULL WHERE id=?',id);
  for(const table of ['entries','shows'])run('DELETE FROM '+table+' WHERE owner=?',id);
  run("DELETE FROM connections WHERE other=? AND kind='vote'",id);
 }
 function weekly(id,b){
  const {week}=calendar();
  check(week===b.week&&!profile(id).test,409);
  if(b.action==='entry'){
   const style=one('SELECT style FROM players WHERE id=?',id).style;
   check(style&&style===styleCode(JSON.parse(find(id).wallet)),409);
   if(b.style!==undefined)check(style===b.style&&!one('SELECT 1 FROM shows WHERE week=? AND owner=?',week,id),409);
   run('INSERT INTO shows VALUES(?,?,?,?) ON CONFLICT(week,owner) DO UPDATE SET style=excluded.style,entered=excluded.entered',week,id,style,Date.now());
   run('DELETE FROM likes WHERE week=? AND candidate=?',week,id);
  }else if(b.action==='withdraw')run('DELETE FROM shows WHERE week=? AND owner=?',week,id);
  else if(b.action==='unvote')run('DELETE FROM likes WHERE week=? AND voter=?',week,id);
  else{
   check(id!==b.target&&show(id,false).rows.some(row=>row.owner===b.target),403);
   run('INSERT INTO likes VALUES(?,?,?) ON CONFLICT(week,voter) DO UPDATE SET candidate=excluded.candidate',week,id,b.target);
  }
 }
 // Preserve rewards already earned at the moment this version first starts.
 if(!one("SELECT 1 FROM sqlite_master WHERE name='held_by_deadline'"))transaction(db,()=>{
  for(const {owner} of all('SELECT owner FROM profiles'))protect(owner,Date.now());
  db.exec('CREATE INDEX held_by_deadline ON held_rewards(owner,expires)');
 });
 function manage(id,query){
  admin(id);
  const first=records(id,null,new URLSearchParams({kind:'members'}));
  const totals=one(`SELECT (SELECT count(*) FROM sessions WHERE expires>?) sessions,
   (SELECT count(*) FROM support_cases WHERE closed IS NULL) inbox,
   (SELECT count(*) FROM report_tickets WHERE resolved=0) reports`,Date.now());
  const exclude=query?.get('staff')==='0';
  const filter=exclude?' AND owner NOT IN (SELECT owner FROM members WHERE admin=1)':'';
  const season=calendar().season;
  const modes=all('SELECT mode,sum(plays) plays,count(*) users FROM season_progress JOIN profiles USING(owner) WHERE test=0 AND season=?'+filter+' GROUP BY mode',season);
  const pace=one(`SELECT count(*) users,count(done) completed,round(avg((done-start)/3600000.0),1) hours,min(start) since FROM
   (SELECT owner,min(firstAt) start,min(finished) done FROM season_progress JOIN profiles USING(owner)
    WHERE test=0 AND season=?${filter} GROUP BY owner)`,season);
  const economy=one(`SELECT sum(max(delta,0)) income,sum(max(-delta,0)) spend,
   sum(CASE WHEN action='mission' AND delta>0 THEN 1 ELSE 0 END) claims,
   sum(CASE WHEN action='mission' AND delta>0 THEN delta ELSE 0 END) missionPoints
   FROM activity JOIN profiles USING(owner)
   WHERE test=0 AND at>=?${filter}`,Date.now()-7*dayMs);
  return {play:playSummary(db,exclude),modes,pace,economy,members:first.rows,totals:{...totals,members:first.count},items:items.map(({id,name,price})=>({id,name,price})),
   offers:all('SELECT * FROM offers WHERE untilAt>?',Date.now()),events:all('SELECT * FROM festivals ORDER BY starts DESC LIMIT 30'),
   stages:all(`SELECT level,count(*) attempts,sum(won) wins,round(avg(points)) score
    FROM rounds JOIN profiles USING(owner) WHERE kind='journey' AND test=0${filter} GROUP BY level ORDER BY attempts DESC`)
    .map(r=>({...r,level:stageNumber(r.level)})),
   failures:all('SELECT owner,sum(delta) total,wallet FROM activity JOIN members USING(owner) GROUP BY owner')
    .filter(r=>avatarBalance(JSON.parse(r.wallet))!==r.total).map(({owner,total})=>({owner,total})),
   max:order.length};
 }
 function operate(id,b){
  admin(id);
  const {action,target,reason,amount,sku}=b,now=Date.now();
  check(text(reason));
  check(!target||typeof target==='string');
  const targetMember=target?find(target):null;
  if(['points','give','take','bar','allow','reset','unlock','attendance','allitems'].includes(action)){
   check(targetMember&&targetMember.rev===b.rev,409);
  }
  if(action==='points'){
   check(Number.isSafeInteger(amount)&&amount&&Math.abs(amount)<=10000);
   change(target,action,reason,v=>adjust(v,amount));
  }else if(action==='give')change(target,action,sku+' · '+reason,v=>grant(v,sku));
  else if(action==='take'){
   change(target,action,sku+' · '+reason,v=>{
    check(v.club?.items.includes(sku)&&one('SELECT source FROM closet WHERE owner=? AND sku=?',target,sku)?.source==='give',409);
    check(!Object.values(v.equipped).includes(sku)&&!Object.values(v.partner?.equipped||{}).includes(sku),409);
    v.club.items=v.club.items.filter(x=>x!==sku);v.owned=v.owned.filter(x=>x!==sku);
   });
   erasePublic(target);
  }else if(action==='bar'||action==='allow'){
   check(!targetMember.admin,403);
   if(action==='bar'){
    run('INSERT OR IGNORE INTO barred VALUES(?)',target);
    run('DELETE FROM sessions WHERE owner=?',target);
   }else run('DELETE FROM barred WHERE owner=?',target);
  }else if(action==='mail'){
   check(Number.isInteger(amount)&&amount>=1&&amount<=10&&text(b.message,120));
   const recipients=target==='all'?all('SELECT owner FROM profiles WHERE leaveAt IS NULL AND test=0'):targetMember?[targetMember]:[];
   check(recipients.length);
   for(const r of recipients)run('INSERT INTO mail VALUES(?,?,?,?,?,?,NULL)',randomUUID(),r.owner,b.message,b.message,amount,now);
  }else if(action==='offer'){
   const item=items.find(i=>i.id===sku);
   check(item&&Number.isInteger(amount)&&amount>=0&&amount<=item.price&&typeof b.enabled==='boolean');
   check(Number.isInteger(b.days)&&b.days>=1&&b.days<=90);
   run('INSERT OR REPLACE INTO offers VALUES(?,?,?,?)',sku,amount,+b.enabled,now+b.days*dayMs);
  }else if(action==='endoffer'){
   run('DELETE FROM offers WHERE sku=?',sku);
  }else if(action==='event'){
   check(text(b.message,40)&&Number.isInteger(amount)&&amount>0&&amount<=1000);
   check(Number.isInteger(b.days)&&b.days>=1&&b.days<=90);
   run('INSERT INTO festivals VALUES(?,?,?,?,?)',randomUUID(),b.message,amount,now,now+b.days*dayMs);
  }else if(action==='end'){
   run('UPDATE festivals SET ends=? WHERE id=? AND ends>?',now,target,now);
   run('UPDATE held_rewards SET expires=? WHERE ref=? AND expires>?',now,'event:'+target,now);
  }
  else if(action==='answer'){
   check(validNote(b.answer));
   check(run('UPDATE support_cases SET answer=?,closed=? WHERE ref=? AND closed IS NULL',b.answer.trim(),now,target).changes,409);
   // Never copy private correspondence into the administrator log.
   audit(id,action,target,'비공개 답변 완료');return;
  }
  else if(action==='resolve')check(run('UPDATE report_tickets SET resolved=1,closed=? WHERE id=? AND resolved=0',now,target).changes,409);
  else if(['reset','unlock','attendance','allitems'].includes(action)){
   check(profile(target).test&&!targetMember.admin,403);
   if(action==='reset'){
    for(const table of ['private_covers','sessions','prizes','closet','progress','rounds','season_progress','held_rewards','journey_runs','styling_steps','mail','scores','ledger','inventory','entries','shows'])run('DELETE FROM '+table+' WHERE owner=?',target);
    run('DELETE FROM connections WHERE owner=? OR other=?',target,target);
    run('UPDATE players SET style=NULL,save=NULL,revision=revision+1 WHERE id=?',target);
    run('UPDATE members SET journey=?,seed=? WHERE owner=?',JSON.stringify(emptyJourney()),'score-'+randomUUID(),target);
    run('UPDATE profiles SET title=NULL,nick=NULL,epoch=epoch+1 WHERE owner=?',target);
    change(target,action,reason,v=>{for(const k of Object.keys(v))delete v[k];Object.assign(v,emptyAvatar(),{welcomeLook:true});});
   }else if(action==='attendance'){
    change(target,action,reason,v=>{
     check((v.routine?.total||0)<=1,409);
     const past={...v,routine:undefined,earned:v.earned-(v.routine?routinePoints(v.routine):0)};
     for(let i=6;i>=0;i--){
      const at=now-i*dayMs;
      const day=updateWeek(past,{key:'checkin',...period(at)},at);
      check(day.ok,409);
      Object.assign(past,day.value);
     }
     Object.assign(v,past);
    });
   }else if(action==='unlock'){
    check(Number.isInteger(amount)&&amount>=1&&amount<=order.length);
    const journey=emptyJourney();
    for(const level of order.slice(0,amount-1))journey.records[level]={score:100,stars:1,moves:1};
    run('UPDATE members SET journey=?,rev=rev+1 WHERE owner=?',JSON.stringify(journey),target);
    run('DELETE FROM progress WHERE owner=?',target);
    sync(target,JSON.parse(targetMember.wallet),journey,'test');
    run('INSERT INTO activity VALUES(NULL,?,?,?,?,?,?,?)',target,now,action,String(amount),0,avatarBalance(JSON.parse(targetMember.wallet)),b.rev+1);
   }else change(target,action,reason,v=>{for(const i of items)if(!v.owned.includes(i.id))grant(v,i.id);});
  }else check(false);
  audit(id,action,String(target||sku||'club'),JSON.stringify({reason,amount,sku,days:b.days,enabled:b.enabled,message:b.message}));
 }
 async function security(id,sid,b){
  const {action,password,next}=b;
  check(passwordOK(password));
  const saved=one('SELECT salt,verifier FROM members WHERE owner=?',id);
  check(timingSafeEqual(await derive(password,saved.salt),saved.verifier),403);
  const salt=randomBytes(16).toString('hex');
  let verifier;
  if(action==='password'){check(passwordOK(next)&&next!==password);verifier=await derive(next,salt);}
  return transaction(db,()=>{
   active(id,sid);
   check(one('SELECT 1 FROM members WHERE owner=? AND salt=?',id,saved.salt),409);
   if(action==='recovery'){
    const code=randomBytes(18).toString('hex');
    run('UPDATE profiles SET recovery=? WHERE owner=?',hash(code),id);
    return {code};
   }
   if(action==='leave'){
    check(!find(id).admin,403);
    run('UPDATE profiles SET leaveAt=? WHERE owner=?',Date.now()+7*dayMs,id);
    erasePublic(id);
    run('INSERT OR IGNORE INTO hidden_scores VALUES(?)',id);
    run('DELETE FROM sessions WHERE owner=?',id);
   }else{
    check(action==='password');
    run('UPDATE members SET salt=?,verifier=? WHERE owner=?',salt,verifier,id);
    run('UPDATE profiles SET recovery=NULL WHERE owner=?',id);
    run('DELETE FROM sessions WHERE owner=? AND hash<>?',id,sid);
   }
   return {ok:true};
  });
 }
 async function createTest(id,sid,b){
  admin(id);check(text(b.reason));
  const target=randomBytes(8).toString('hex'),name='test_'+target.slice(0,10),password=randomBytes(12).toString('hex');
  const salt=randomBytes(16).toString('hex'),verifier=await derive(password,salt);
  return transaction(db,()=>{
   active(id,sid);
   run('INSERT INTO players(id,identity) VALUES(?,?)',target,hash('member|'+target));
   const v={...emptyAvatar(),welcomeLook:true};
   run('INSERT INTO members VALUES(?,?,?,?,0,?,?,?,0)',target,name,salt,verifier,JSON.stringify(v),JSON.stringify(emptyJourney()),'score-'+randomUUID());
   run("INSERT INTO activity VALUES(NULL,?,?,'register','',?,?,0)",target,Date.now(),v.welcome,v.welcome);
   init(target,Date.now());
   run('UPDATE profiles SET test=1 WHERE owner=?',target);
   audit(id,'tester',target,b.reason);
   return {name,password};
  });
 }
 async function call(id,sid,b){
  if(!b)return {body:home(id)};
  check(b.owner===id,403);
  const {action}=b;
  if(['recovery','password','leave'].includes(action))return {body:await security(id,sid,b)};
  if(action==='tester')return {body:await createTest(id,sid,b)};
  const now=Date.now();
  return transaction(db,()=>{
   active(id,sid);
   if(action==='support')return {body:contact(id,b,now)};
   if(action==='restoreRanks'){
    check(!profile(id).test,403);
    run('DELETE FROM hidden_scores WHERE owner=?',id);
   }else if(action==='nick'){
    check(validNickname(b.nick));
    check(!one('SELECT 1 FROM profiles WHERE nick=? AND owner<>?',b.nick,id),409);
    run('UPDATE profiles SET nick=? WHERE owner=?',b.nick,id);
   }else if(action==='title'){
    check(b.title===null||stats(id).earned.some(a=>a.title&&a.id===b.title));
    run('UPDATE profiles SET title=? WHERE owner=?',b.title,id);
   }else if(action==='revoke'){
    const row=one('SELECT session FROM logins WHERE owner=? AND id=?',id,b.target);
    check(row&&row.session!==sid);
    run('DELETE FROM sessions WHERE owner=? AND hash=?',id,row.session);
   }else if(action==='others'||action==='logoutall'){
    if(action==='others')run('DELETE FROM sessions WHERE owner=? AND hash<>?',id,sid);
    else run('DELETE FROM sessions WHERE owner=?',id);
   }else if(action==='collect'){
    return {body:collect(id,b.refs,now,b.partial===true)};
   }else if(action==='claim'){
    const mission=missions(id,stats(id),now).find(m=>m.ref===b.ref);
    check(mission&&mission.n>=mission.goal&&!mission.claimed,409);
    run('INSERT INTO prizes VALUES(?,?,?,?)',id,b.ref,now,mission.amount);
    run('DELETE FROM held_rewards WHERE owner=? AND ref=?',id,b.ref);
    change(id,'mission',mission.name,v=>adjust(v,mission.amount));
   }else if(action==='buy'){
    change(id,'boutique',b.sku,v=>{
     check(Number.isInteger(b.price));
     const result=purchase(v,'purchaseAvatar',b.sku,b.price,id,b.quoteWeek,b.quoteWish);
     check(result.ok,409);
     if(result.wishWeek!==undefined)check(b.rev===find(id).rev,409);
     recordWishSale(id,result);
     Object.assign(v,result.value);
    });
   }else if(['entry','withdraw','vote','unvote'].includes(action))weekly(id,b);
   else{
    admin(id);
    check(typeof b.request==='string'&&b.request.length===36);
    check(run('INSERT OR IGNORE INTO club_actions VALUES(?,?,?)',b.request,id,now).changes,409);
    operate(id,b);
   }
   return {body:{ok:true}};
  });
 }
 function reset(name,code,salt,verifier){
  check(typeof code==='string'&&code.length===36);
  const id=one('SELECT owner FROM members WHERE name=?',name)?.owner;
  check(id&&run('UPDATE profiles SET recovery=NULL WHERE owner=? AND recovery=?',id,hash(code)).changes,401);
  run('UPDATE members SET salt=?,verifier=? WHERE owner=?',salt,verifier,id);
  run('DELETE FROM sessions WHERE owner=?',id);
 }
 return {init,report,prices,purchase,profile,replayWeek,record,call,records,manage,show,login,label,purge,reset};
}
