import {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {playLog} from './play.mjs';
import {createClub} from './club.mjs';
import {readPage,pageIndex} from './pages.mjs';
import {cloudBackups} from './cloud-backups.mjs';
import {privateDaily} from './account.mjs';
import {authAdmission} from './member-access.mjs';
import {transaction} from './database.mjs';

import {saveStudioLook,loadStudioLook,fittingModel} from '../docs/studio-look.mjs';
import * as store from '../docs/avatar-store.mjs';
import {emptyAvatar,avatarBalance,validAvatar} from '../docs/avatar-core.mjs';
import {emptyJourney,saveJourney,JOURNEY_KEY} from '../docs/journey-saves.mjs';
import {createPuzzle,createCampaignPuzzle,createQuestPuzzle,createScorePuzzle,applyMove,dailySeed} from '../docs/puzzle-core.mjs';
import {journeyLevels} from '../docs/campaign.mjs';
import {questHour} from '../docs/quest-data.mjs';
import {styleCode} from '../docs/style-code.mjs';

const hash=s=>createHash('sha256').update(s).digest('hex');
const derive=(password,salt)=>promisify(scrypt)(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
function check(ok,status=400){if(!ok)throw Object.assign(Error('Invalid request'),{status});}
const actions={
 ensureAvatar:0,openThemeBox:1,purchaseAvatar:1,equipAvatar:2,setDyes:1,setAvatarLook:2,
 claimAvatarGame:1,claimWardrobeRewards:1,wearPrize:1,purchaseAndWearAvatar:1,toggleFavorite:1,
 setAvatarWish:1,setOutfitTarget:1,saveLook:3,loadLook:1,setAvatarBackground:1,
 saveFirstLook:1,skipFirstLook:0,claimWeek:1,saveFair:1,claimVisit:0,switchModel:1,earnStamp:1
};

// Only initial board parameters and ordered swaps cross the trust boundary.
function replayGame(game,seed,lost=false){
 const {kind,state:s,date}=game,now=Date.now();
 check(Array.isArray(s?.swaps)&&s.swaps.length>0&&s.swaps.length<=100);
 let board;
 if(kind==='journey'){
  check(Number.isInteger(s.level)&&s.level>0&&s.level<=journeyLevels.length);
  const level=journeyLevels[s.level-1];
  // A pending v4 claim still belongs to its original board. Rebuild either
  // version from the fixed catalog and replay all moves before awarding it.
  const old=level.revision===5&&s.seed==='score-journey-v4-'+s.level;
  board=createCampaignPuzzle(s.level,old?4:undefined);
 }else if(kind==='stage'){
  check(Number.isInteger(s.stage)&&s.stage>=1&&s.stage<=5);
  board=createPuzzle(s.stage);
 }else if(kind==='score'){
  check(s.seed===seed,409);
  board=createScorePuzzle(seed,'free-v2');
 }else if(kind==='daily'){
  check(date===new Date(now+9*3600000).toISOString().slice(0,10));
  board=createPuzzle(3,dailySeed(date));
 }else if(kind==='quest'){
  check(Number.isInteger(s.hour)&&s.hour<=questHour(now)&&Number.isInteger(s.variant)&&s.variant>=0&&s.variant<=32);
  board=createQuestPuzzle(s.quest,s.hour,s.variant);
 }else check(false);
 for(const pair of s.swaps){
  check(Array.isArray(pair)&&pair.length===2&&pair.every(Number.isInteger));
  const move=applyMove(board,...pair);
  check(move.valid);
  board=move.state;
 }
 check(board.status===(lost?'lost':'won')&&board.seed===s.seed&&board.score===s.score);
 return {kind,state:board,date,completedAt:now};
}

export function members(db,path,cookie,env={}){
 const production=env.NODE_ENV==='production'||env.MEMBER_MODE==='live';
 // Never infer privilege from an empty persistent store. Existing development
 // fixtures use a transient DB or an explicitly marked disposable file.
 const automaticAdmin=!production&&(env.MEMBER_MODE==='fixture'||(!env.MEMBER_MODE&&path===':memory:'));
 db.exec(`CREATE TABLE IF NOT EXISTS members(
  owner TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  name TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,verifier BLOB NOT NULL,
  admin INTEGER NOT NULL, wallet TEXT NOT NULL,journey TEXT NOT NULL,seed TEXT NOT NULL,rev INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS activity(
  id INTEGER PRIMARY KEY,owner TEXT REFERENCES members(owner) ON DELETE CASCADE,
  at INTEGER,action TEXT,detail TEXT,delta INTEGER,balance INTEGER,rev INTEGER,UNIQUE(owner,rev));
 CREATE TABLE IF NOT EXISTS box_receipts(
  owner TEXT NOT NULL,request TEXT NOT NULL,rev INTEGER NOT NULL,item TEXT NOT NULL,ribbons INTEGER NOT NULL,
  PRIMARY KEY(owner,request),FOREIGN KEY(owner,rev) REFERENCES activity(owner,rev) ON DELETE CASCADE);`);
 const one=(sql,...args)=>db.prepare(sql).get(...args);
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 let deriving=0;
 const club=createClub(db,find,async(password,salt)=>{
  check(deriving<2,429);
  deriving++;
  try{return await derive(password,salt);}finally{deriving--;}
 });
 const play=playLog(db,find);
 const backups=cloudBackups(path,production||env.MEMBER_MODE==='preview');
 const tick=()=>{club.purge();if(one('SELECT 1 FROM members'))backups.automatic().catch(()=>{});};
 tick();
 const timer=setInterval(tick,300000);
 timer.unref();
 function find(id){return one('SELECT owner,name,admin,wallet,journey,seed,rev FROM members WHERE owner=?',id);}
 const acquired=db.prepare('SELECT sku,acquired FROM closet WHERE owner=?');
 const view=(m,p=club.profile(m.owner),now=Date.now(),value=JSON.parse(m.wallet))=>({production,serverTime:now,
  acquired:Object.fromEntries(acquired.all(m.owner).map(row=>[row.sku,row.acquired])),
  replayWeek:club.replayWeek(m.owner,now),ranksHidden:!!one('SELECT 1 FROM hidden_scores WHERE owner=?',m.owner),pricing:club.prices(now,m.owner,value),nick:p.nick,title:p.title,testing:!!p.test,testEpoch:p.epoch,owner:m.owner,name:m.name,admin:!!m.admin,value,records:JSON.parse(m.journey).records,seed:m.seed,rev:m.rev});
 const seed=()=>'score-'+randomUUID();
 let backing=false;
 const admit=authAdmission();
 function verifyOperator(id,headers){
  // Live traffic reaches loopback only through the mTLS-verifying proxy.
  const fingerprint=headers['x-runway-certificate'];
  check(id===env.MEMBER_OPERATOR&&typeof fingerprint==='string'&&/^[a-f0-9]{64}$/i.test(fingerprint)
   &&fingerprint.toLowerCase()===env.MEMBER_CERT_SHA256,403);
 }
 function authorize(uid,headers,route){
  if(!production||route==='logout')return;
  const account=one('SELECT admin,test FROM members JOIN profiles USING(owner) WHERE owner=?',uid);
  check(account&&!account.test,403);
  if(account.admin)verifyOperator(uid,headers);
 }
 async function auth(route,{name,password,code,confirmLeaveAt},sid,agent,headers={}){
  check(typeof name==='string'&&typeof password==='string');
  name=name.trim().toLowerCase();
  check(/^[a-z0-9가-힣_]{3,24}$/.test(name)&&password.length>=8&&password.length<=128);
  return admit(route,name,async()=>{
   club.purge();
   const old=one('SELECT owner,salt,verifier,admin FROM members WHERE name=?',name);
   const salt=(route!=='reset'&&old?.salt)||randomBytes(16).toString('hex');
   const verifier=await derive(password,salt);
   const result=transaction(db,()=>{
    let id=old?.owner;
    if(production&&old?.admin)verifyOperator(id,headers);
    if(production&&id)check(!club.profile(id)?.test,403);
    if(route==='reset'){
     club.reset(name,code,salt,verifier);
     return {body:{ok:true},headers:{'Set-Cookie':cookie('session','',0)}};
    }
    if(route==='register'){
     check(!one('SELECT 1 FROM members WHERE name=?',name),409);
     id=randomBytes(8).toString('hex');
     const admin=Number(automaticAdmin&&!one('SELECT 1 FROM members'));
     const wallet={...emptyAvatar(),welcomeLook:true};
     run('INSERT INTO players(id,identity) VALUES(?,?)',id,hash('member|'+id));
     run('INSERT INTO members VALUES(?,?,?,?,?,?,?,?,0)',id,name,salt,verifier,admin,JSON.stringify(wallet),JSON.stringify(emptyJourney()),seed());
     run("INSERT INTO activity VALUES(NULL,?,?,'register','',?,?,0)",id,Date.now(),avatarBalance(wallet),avatarBalance(wallet));
     club.init(id,Date.now());
    }else{
     check(old&&timingSafeEqual(verifier,old.verifier)&&one('SELECT 1 FROM members WHERE owner=? AND salt=?',id,salt),401);
     check(!one('SELECT 1 FROM barred WHERE owner=?',id),403);
     const leaveAt=club.profile(id).leaveAt;
     if(leaveAt!==null){
      check(leaveAt>Date.now(),403);
      if(confirmLeaveAt!==leaveAt)return {status:409,body:{leaveAt}};
      run('UPDATE profiles SET leaveAt=NULL WHERE owner=?',id);
     }
    }
    const token=randomBytes(32).toString('hex');
    run('DELETE FROM sessions WHERE hash=? OR expires<=?',sid,Date.now());
    const seconds=production&&old?.admin?900:604800;
    run('INSERT INTO sessions VALUES(?,?,?)',hash(token),id,Date.now()+seconds*1000);
    club.login(id,hash(token),agent);
    return {body:{ok:true},headers:{'Set-Cookie':cookie('session',token,seconds)}};
   });
   if(route==='register')backups.signup();
   return result;
  });
 }
 async function mutate(uid,sid,{action,args,rev,owner,quote,quoteWeek,quoteWish,styling}){
  check(owner===uid,403);
  check(typeof action==='string'&&Object.hasOwn(actions,action)&&Array.isArray(args)&&args.length===actions[action]);
  const m=find(uid),before=JSON.parse(m.wallet);
  if(rev!==m.rev)return {body:{...view(m),ok:false,reason:'stale'}};
  const boxId=action==='openThemeBox'?args[0]?.requestId:undefined;
  if(boxId!==undefined){
   check(typeof boxId==='string'&&/^[a-f0-9]{32}$/.test(boxId));
   if(one('SELECT 1 FROM box_receipts WHERE owner=? AND request=?',uid,boxId))
    return {body:{...view(m),ok:false,reason:'stale'}};
  }
  const data=new Map([[store.AVATAR_KEY,m.wallet],[JOURNEY_KEY,m.journey]]);
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  if(action==='claimAvatarGame'){
   const s=args[0]?.state;
   if(args[0]?.kind==='score'&&s?.seed!==m.seed&&Object.hasOwn(before.claims,'score:'+s?.seed))
    return {body:{...view(m),ok:true,duplicate:true,receipt:before.claims['score:'+s.seed]}};
   const game=replayGame(args[0],m.seed);
   if(game.kind==='journey'){
    play.complete(uid,s,game.state);
    check(saveJourney({state:game.state},storage),403);
   }
   args=[game];
  }
  const shopping=['purchaseAvatar','purchaseAndWearAvatar'].includes(action);
  let result;
  if(styling!==undefined)check(styling&&['saveLook','loadLook','purchaseAndWearAvatar'].includes(action));
  if(shopping){
   const model=styling?fittingModel(before,styling):before;
   check(!!model);
   result=club.purchase(model,action,args[0],quote,uid,quoteWeek,quoteWish);
  }else if(styling){
   result=action==='saveLook'?saveStudioLook(before,...args,styling):loadStudioLook(before,args[0],styling.body);
  }else result=await store[action](...args,storage);
  if((shopping||styling)&&result.ok){
   check(validAvatar(result.value));
   storage.setItem(store.AVATAR_KEY,JSON.stringify(result.value));
  }
  if(!result.ok)return {body:{...view(m),ok:false,reason:result.reason}};
  const next=data.get(store.AVATAR_KEY);
  const journey=JSON.stringify({...JSON.parse(data.get(JOURNEY_KEY)),slots:{}});
  if(next!==m.wallet||journey!==m.journey){
   const after=JSON.parse(next),bal=avatarBalance(after);
   const added=after.owned.filter(id=>!before.owned.includes(id));
   // Only validated event inputs reach the transaction. Keep legacy receipts intact.
   const fair=action==='saveFair'?args[0]:null;
   const eventType=fair?.type==='round'?fair.mode:fair&&['pass','return'].includes(fair.type)?fair.type:null;
   const detail=[eventType?'fair:'+eventType:result.receipt?.id||(action==='claimAvatarGame'?args[0].kind:''),...added].filter(Boolean).join(', ');
   const nextSeed=action==='claimAvatarGame'&&args[0].kind==='score'?seed():m.seed;
   transaction(db,()=>{
    check(one('SELECT 1 FROM sessions WHERE hash=? AND owner=? AND expires>?',sid,uid,Date.now()),401);
    check(run('UPDATE members SET wallet=?,journey=?,seed=?,rev=rev+1 WHERE owner=? AND rev=?',next,journey,nextSeed,uid,rev).changes,409);
    const game=action==='claimAvatarGame'?args[0]:null;
    const event=action==='saveFair'?args[0]:null;
    club.record(uid,action,before,after,game,result,event);
    if(event?.type==='round'&&event.mode==='daily'&&!club.profile(uid).test&&privateDaily(db,uid,event.key)===1)result.dailyToken=1;
    if(['purchaseAndWearAvatar','equipAvatar','loadLook','claimWardrobeRewards','wearPrize'].includes(action)
       &&Object.keys(after.equipped).some(k=>before.equipped[k]!==after.equipped[k]))play.wear(uid);
    run('INSERT INTO activity VALUES(NULL,?,?,?,?,?,?,?)',uid,Date.now(),action,detail,bal-avatarBalance(before),bal,rev+1);
    // Correlate a lost reply to this particular opening, even if the next
    // device also opened a box. Old activity and wallet entries stay intact.
    if(boxId)run('INSERT INTO box_receipts(owner,request,rev,item,ribbons) VALUES(?,?,?,?,?)',
     uid,boxId,rev+1,result.item.id,result.delta);
   });
  }
  return {body:{...result,...view(find(uid))}};
 }
 async function admin(uid,body,query){
  check(find(uid)?.admin,403);
  if(body){
   check(body.action==='backup'&&body.owner===uid);
   check(!backing,409);backing=true;
   try{return {body:{file:await backups.manual()}};}finally{backing=false;}
  }
  const users=readPage(db,query,'users',5,'name,admin,wallet','FROM members','rowid DESC');
  const history=readPage(db,query,'history',10,'at,name,action,detail,delta,balance,unit',
   `FROM (SELECT at,name,action,detail,delta,balance,'P' unit,id seq FROM activity JOIN members USING(owner)
   UNION ALL SELECT at,name,ref,'',delta,NULL,unit,ledger.rowid FROM ledger JOIN members USING(owner))`,
   'at DESC,unit,seq DESC');
  const files=await backups.list(pageIndex(query,'files'),5);
  const meta=({index,total})=>({index,total});
  return {body:{users:users.rows.map(({name,admin,wallet})=>{
   const v=JSON.parse(wallet);
   return {name,admin,points:avatarBalance(v),owned:v.owned.length};
  }),history:history.rows,backups:files.rows,backupStatus:files.status,backupFailure:backups.failure,
   pages:{users:meta(users),history:meta(history),files:meta(files)}}};
 }
 function loss(id,b){
  check(b.owner===id&&b.kind==='journey'&&typeof b.run==='string'&&b.run.length===36);
  const {state:s}=replayGame(b,null,true);
  play.complete(id,b.state,s);
  transaction(db,()=>{
   if(run('INSERT OR IGNORE INTO club_actions VALUES(?,?,?)',b.run,id,Date.now()).changes)
   run('INSERT INTO rounds VALUES(NULL,?,?,?,?,?,?,?,?,?)',id,b.kind,s.level,s.seed,s.score,Math.max(0,...s.turns),0,Date.now(),0);
  });
  return {body:{ok:true}};
 }
 const guarded=production?{...club,call(id,sid,body){
  check(!['tester','reset','unlock','attendance','allitems'].includes(body?.action),403);
  if(['points','give','take','bar','allow','mail','offer','endoffer','event','end'].includes(body?.action)){
   const {password,...command}=body;
   check(id===env.MEMBER_OPERATOR&&body.owner===id&&typeof password==='string'&&password.length>=8&&password.length<=128,403);
   const operator=one('SELECT name,salt,verifier FROM members WHERE owner=? AND admin=1',id);
   check(operator,403);
   return admit('login',operator.name,async()=>{
    check(timingSafeEqual(await derive(password,operator.salt),operator.verifier),403);
    // The club transaction checks session, privileges and request ID again.
    return club.call(id,sid,command);
   });
  }
  return club.call(id,sid,body);
 }}:club;
 return {club:guarded,authorize,loss,play:play.notify,auth,mutate,admin,close:()=>clearInterval(timer),profile:uid=>uid?view(find(uid)):null,
  publish:(uid,style)=>check(!style||style===styleCode(JSON.parse(find(uid).wallet)),403)};
}
