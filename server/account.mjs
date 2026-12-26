import {transaction} from './database.mjs';
import {itemById} from '../docs/avatar-data.mjs';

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
export function recordScore(db,owner,day,score){
 transaction(db,()=>{
  db.prepare('INSERT INTO scores VALUES(?,?,?) ON CONFLICT(day,owner) DO UPDATE SET points=max(points,excluded.points)').run(day,owner,score);
  post(db,owner,'daily:'+day,1);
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
