import {transaction} from './database.mjs';
import {calendar} from '../docs/fair-core.mjs';
import {migrateShared} from '../docs/outfit-choices.mjs';
import {restyledCover,canPhotograph} from '../docs/tour-keepsakes.mjs';
import {runwayLooks} from '../docs/runway-core.mjs';
import {regionPrizes,unlockedPrizes} from '../docs/collection-core.mjs';

const routines=['fair-daily','score','quest','fair-boss'];
const weekMs=7*86400000;

// A style stamp and a completed game may arrive in either order. Derive
// earned weekly seals from existing receipts, never grant a second currency.
export function weeklyStyle(db,owner,now=Date.now()){
 const {week}=calendar(now),start=(week*7-3)*86400000,end=start+weekMs;
 const kind=routines[week%routines.length];
 const played=!!db.prepare('SELECT 1 FROM rounds WHERE owner=? AND kind=? AND won=1 AND at>=? AND at<? LIMIT 1').get(owner,kind,start,end);
 const stamped=!!db.prepare("SELECT 1 FROM activity WHERE owner=? AND action='earnStamp' AND at>=? AND at<? LIMIT 1").get(owner,start,end);
 // Up to twelve weeks of souvenir stamps. A skipped week never resets them.
 const history=[];
 const first=start-11*weekMs;
 const games=new Set(db.prepare('SELECT DISTINCT kind,CAST((at-?)/? AS INTEGER) AS n FROM rounds WHERE owner=? AND won=1 AND at>=? AND at<?')
   .all(first,weekMs,owner,first,end).map(r=>r.kind+':'+r.n));
 const days=db.prepare("SELECT DISTINCT CAST((at-?)/? AS INTEGER) AS n FROM activity WHERE owner=? AND action='earnStamp' AND at>=? AND at<? ORDER BY n DESC")
   .all(first,weekMs,owner,first,end);
 for(const {n} of days){
  const id=week-11+n;
  if(games.has(routines[id%routines.length]+':'+n))history.push(id);
 }
 return {kind,week,end,played,stamped,history};
}

export function soloCollection(db,check){
 db.exec(`CREATE TABLE IF NOT EXISTS private_covers(
   owner TEXT NOT NULL REFERENCES members(owner) ON DELETE CASCADE,
   region TEXT NOT NULL, pose TEXT NOT NULL, look TEXT NOT NULL, at INTEGER NOT NULL,
   PRIMARY KEY(owner,region));
   CREATE INDEX IF NOT EXISTS style_activity ON activity(owner,action,at);
   CREATE INDEX IF NOT EXISTS style_rounds ON rounds(owner,at,kind);`);
 const list=id=>db.prepare('SELECT region,pose,look,at FROM private_covers WHERE owner=? ORDER BY at DESC,region').all(id)
  .map(r=>({...r,look:JSON.parse(r.look)}));
 return (id,{owner,action,region,pose,index,rev,previous,restyle,source})=>{
  check(owner===id,403);
  if(action==='list')return {covers:list(id)};
  if(action==='weekly')return weeklyStyle(db,id);
  check(['save','delete'].includes(action)&&regionPrizes.some(p=>p.id===region));
  return transaction(db,()=>{
   const old=db.prepare('SELECT at,look FROM private_covers WHERE owner=? AND region=?').get(id,region);
   check(previous===(old?.at??0),409);
   if(action==='delete'){
    check(old,409);
    db.prepare('DELETE FROM private_covers WHERE owner=? AND region=?').run(id,region);
   }else{
    const member=db.prepare('SELECT wallet,journey,rev FROM members WHERE owner=?').get(id);
    check(member.rev===rev,409);
    check(['wave','victory','runway'].includes(pose));
    check(unlockedPrizes(JSON.parse(member.journey)).some(p=>p.id===region),403);
    const wallet=migrateShared(JSON.parse(member.wallet));
    if(source==='cover'){
     // Changing only a pose must never re-resolve a mutable wardrobe slot.
     // Keep the exact stored look, even if the active model has changed.
     check(old,409);
     check(index===undefined&&restyle===undefined);
     check(canPhotograph(wallet,JSON.parse(old.look)),403);
     db.prepare('UPDATE private_covers SET pose=?,at=? WHERE owner=? AND region=?')
      .run(pose,Math.max(Date.now(),previous+1),id,region);
     return {covers:list(id)};
    }
    check(source===undefined&&Number.isInteger(index)&&index>=0);
    // The client selects a slot and can request an owned outfit and a
    // standard top dye for an existing cover. Rebuild the snapshot here.
    // Never write a patch, client-supplied name or art data into the wallet.
    const looks=runwayLooks(wallet);
    if(restyle!==undefined)check(old,409);
    const look=restyle===undefined?looks[index]:restyledCover(wallet,looks,index,restyle);
    check(look);
    const {body,skin,face,eyeShape,equipped,dyes,fabric}=look;
    const snapshot=JSON.stringify({body,skin,face,eyeShape,equipped,dyes,fabric});
    db.prepare(`INSERT INTO private_covers VALUES(?,?,?,?,?) ON CONFLICT(owner,region)
      DO UPDATE SET pose=excluded.pose,look=excluded.look,at=excluded.at`)
      .run(id,region,pose,snapshot,Math.max(Date.now(),previous+1));
   }
   return {covers:list(id)};
  });
 };
}
