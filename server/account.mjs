import {transaction} from './database.mjs';
import {itemById} from '../docs/avatar-data.mjs';
import {avatarBalance,validAvatar} from '../docs/avatar-core.mjs';
import {boxLedger,ribbonTokenPrice} from '../docs/theme-boxes.mjs';
import {calendar} from '../docs/fair-core.mjs';

// Never derive server entitlements from an imported browser save.
export function balance(db,owner,unit='star'){
 return db.prepare('SELECT coalesce(sum(delta),0) total FROM ledger WHERE owner=? AND unit=?').get(owner,unit).total;
}
export function post(db,owner,ref,delta,unit='star'){
 if(!Number.isSafeInteger(delta)||!delta||Math.abs(delta)>10000||!['star','test-credit'].includes(unit))throw Error('Invalid adjustment');
 const added=db.prepare('INSERT OR IGNORE INTO ledger VALUES(?,?,?,?,?)').run(owner,ref,unit,delta,Date.now()).changes;
 if(balance(db,owner,unit)<0)throw Error('Insufficient funds');
 return added;
}
export function grant(db,owner,ref,sku){
 if(!['moon-frame','season-pass'].includes(sku)&&!itemById(sku))throw Error('Unknown item');
 return db.prepare('INSERT OR IGNORE INTO inventory VALUES(?,?,?,?)').run(owner,sku,ref,Date.now()).changes;
}
// A claim is a single transaction, including the ledger receipt. No client amount is trusted.
export function claimMail(db,owner,id){
 return transaction(db,()=>redeemMail(db,owner,id));
}
// Caller already owns the transaction when collecting a batch.
export function redeemMail(db,owner,id){
  const mail=db.prepare('UPDATE mail SET claimed=? WHERE id=? AND owner=? AND claimed IS NULL RETURNING stars')
   .get(Date.now(),id,owner);
  if(!mail)return false;
  if(!post(db,owner,'mail:'+id,mail.stars))throw Error('Duplicate mail receipt');
  return true;
}
// Compute positions before viewer-specific filtering so the same score has the same global rank.
export function scoreBoard(db,start,end,viewer,limit=50,cloud=false){
 return db.prepare(`WITH totals AS (
  SELECT owner,sum(points) AS points FROM scores WHERE day>=? AND day<? AND owner NOT IN (SELECT owner FROM barred)
  ${cloud?"AND owner NOT IN (SELECT owner FROM hidden_scores)":""}
  GROUP BY owner
 ), ranked AS (SELECT owner,points,rank() OVER(ORDER BY points DESC) AS placement FROM totals)
 , visible AS (SELECT *,row_number() OVER(ORDER BY points DESC,owner) AS pos FROM ranked r WHERE NOT EXISTS(SELECT 1 FROM connections WHERE kind='block'
 AND ((owner=? AND other=r.owner) OR (owner=r.owner AND other=?))))
 SELECT owner,points,placement FROM visible WHERE pos<=? OR owner=? ORDER BY pos`).all(start,end,viewer,viewer,limit,viewer);
}
export function weekBoard(db,week,viewer,cloud=false){
 const start=week*7-3;
 return {ends:(start+7)*86400000,rows:scoreBoard(db,start,start+7,viewer,50,cloud)};
}
// Both routes use the same immutable daily receipt. No score or public
// profile is created when a private player finishes a verified puzzle.
export function privateDaily(db,owner,day){
 return post(db,owner,'daily:'+day,1);
}
export function recordScore(db,owner,day,score){
 transaction(db,()=>{
  db.prepare('INSERT INTO scores VALUES(?,?,?) ON CONFLICT(day,owner) DO UPDATE SET points=max(points,excluded.points)').run(day,owner,score);
  privateDaily(db,owner,day);
  const now=Date.now();
  for(const event of db.prepare('SELECT id,bonus FROM notices WHERE starts<=? AND ends>? AND bonus>0').all(now,now))
   post(db,owner,'event:'+event.id,event.bonus);
 });
}
export function exchangeFrame(db,owner){
 return transaction(db,()=>{
  if(!grant(db,owner,'shop:moon-frame','moon-frame'))return false;
  post(db,owner,'shop:moon-frame',-5);
  return true;
 });
}

// Server week, not a device timestamp, is the idempotency key. Keep the
// entitlement and its debit together, even if the acknowledgement is lost.
export function tradeRibbon(db,owner,body,check){
 return transaction(db,()=>{
  const {week}=calendar(),ref='ribbon:'+week;
  const row=db.prepare('SELECT wallet,rev FROM members WHERE owner=?').get(owner);
  const value=JSON.parse(row.wallet),weeks=value.ribbonWeeks||[];
  const entries=db.prepare("SELECT ref,delta FROM ledger WHERE owner=? AND unit='star' AND ref LIKE 'ribbon:%' ORDER BY rowid").all(owner);
  check(validAvatar(value)&&weeks.length===entries.length&&entries.every((r,i)=>
   r.ref==='ribbon:'+weeks[i]&&r.delta===-ribbonTokenPrice),409);
  const stars=balance(db,owner),ribbons=boxLedger(value).ribbons,used=weeks.includes(week);
  const quote={week,rev:row.rev,stars,ribbons,used};
  if(body.action==='quote')return quote;
  check(body.action==='exchange');
  check(body.week===week,409);
  if(used)return {...quote,duplicate:true};
  check(body.rev===row.rev&&body.stars===stars&&stars>=ribbonTokenPrice,409);
  const next={...value,ribbonWeeks:[...weeks,week]};
  check(validAvatar(next)&&boxLedger(next).ribbons===ribbons+1,409);
  check(post(db,owner,ref,-ribbonTokenPrice)===1,409);
  check(db.prepare('UPDATE members SET wallet=?,rev=rev+1 WHERE owner=? AND rev=?')
   .run(JSON.stringify(next),owner,row.rev).changes===1,409);
  db.prepare('INSERT INTO activity VALUES(NULL,?,?,?,?,?,?,?)')
   .run(owner,Date.now(),'tradeRibbon',ref,0,avatarBalance(next),row.rev+1);
  return {week,rev:row.rev+1,stars:stars-ribbonTokenPrice,ribbons:ribbons+1,used:true};
 });
}
// Offline exercises only. No HTTP route and no live receipts.
export function simulate(db,owner,action,id,now,season){
 if(!/^[a-z0-9-]{1,40}$/.test(id)||!Number.isSafeInteger(now))throw Error('Invalid simulation');
 return transaction(db,()=>{
  if(action==='rewarded-view'){
   const start=Math.floor(now/86400000)*86400000;
   const count=db.prepare("SELECT count(*) n FROM ledger WHERE owner=? AND ref LIKE 'demo-ad:%' AND at>=? AND at<?").get(owner,start,start+86400000).n;
   if(count>=3)return 0;
   const ref='demo-ad:'+id;
   if(!post(db,owner,ref,1))return 0;
   db.prepare('UPDATE ledger SET at=? WHERE owner=? AND ref=?').run(now,owner,ref);
   return 1;
  }
  if(action==='credit')return post(db,owner,'demo-charge:'+id,10,'test-credit');
  if(action==='refund'){
   if(!db.prepare("SELECT 1 FROM ledger WHERE owner=? AND ref=?").get(owner,'demo-charge:'+id))throw Error('Missing charge');
   return post(db,owner,'demo-refund:'+id,-10,'test-credit');
  }
  if(!Number.isSafeInteger(season?.start)||!Number.isSafeInteger(season.end)||now<season.start||now>=season.end||!['season-pass',season.item].includes(action))throw Error('Offer unavailable');
  const ref='demo-buy:'+id;
  // One demo pass per season, permanent ownership for the garment.
  const added=action==='season-pass'?
   db.prepare('INSERT OR IGNORE INTO inventory VALUES(?,?,?,?)').run(owner,'demo-pass:'+season.start,ref,now).changes:
   grant(db,owner,ref,action);
  if(!added)return 0;
  if(!post(db,owner,ref,-5,'test-credit'))throw Error('Duplicate order');
  return 1;
 });
}
