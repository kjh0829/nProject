// Three-month UTC seasons starting in December, same boundary as the offline festival. Only verified daily scores qualify.
import {transaction} from './database.mjs';
import {post} from './account.mjs';
const firstDay=s=>Date.UTC(Math.floor(s/4),s%4*3-1,1)/86400000;
const competitions=['score','style'];
const blocked="SELECT 1 FROM connections WHERE kind='block' AND ((owner=? AND other=?) OR (other=? AND owner=?))";
function standings(db,s,kind){
 const points=kind==='score'?
  '(SELECT sum(points) FROM scores WHERE owner=e.owner AND day>=? AND day<?)':
  '(SELECT count(*) FROM ballots b WHERE season=e.season AND candidate=e.owner AND voter NOT IN (SELECT owner FROM barred))';
 return db.prepare(`SELECT owner,style,${points} points FROM entries e
  WHERE season=? AND owner NOT IN (SELECT owner FROM barred) AND ${kind==='style'?'style IS NOT NULL':'1'}
  ORDER BY points DESC,entered,owner`).all(...(kind==='score'?[firstDay(s),firstDay(s+1)]:[]),s);
}
export function settle(db,current){
 const seasons=db.prepare('SELECT DISTINCT season FROM entries WHERE season<? AND season NOT IN (SELECT season FROM settled)').all(current);
 for(const {season} of seasons)transaction(db,()=>{
  if(!db.prepare('INSERT OR IGNORE INTO settled VALUES(?)').run(season).changes)return;
  for(const kind of competitions){
   for(const [i,row] of standings(db,season,kind).slice(0,3).entries())
    if(row.points>0)post(db,row.owner,'season:'+season+':'+kind,[5,3,1][i]);
  }
  db.prepare('DELETE FROM entries WHERE season=?').run(season);
 });
}
export function seasonView(db,uid,season,limit=50){
 const hide=new Set(db.prepare("SELECT CASE WHEN owner=? THEN other ELSE owner END id FROM connections WHERE kind='block' AND (owner=? OR other=?)").all(uid,uid,uid).map(x=>x.id));
 const me=db.prepare('SELECT style FROM entries WHERE season=? AND owner=?').get(season,uid);
 const vote=db.prepare('SELECT candidate FROM ballots WHERE season=? AND voter=?').get(season,uid)?.candidate;
 const result={season,ends:firstDay(season+1)*86400000,joined:!!me,entered:!!me?.style,
  rewards:db.prepare("SELECT ref,delta FROM ledger WHERE owner=? AND ref LIKE 'season:%' ORDER BY at DESC LIMIT 6").all(uid)};
 for(const kind of competitions){
  const rows=standings(db,season,kind).filter(r=>kind==='style'||r.points>0)
   .map((r,i)=>({owner:r.owner,rank:i+1,points:r.points,...(kind==='style'?{style:r.style,voted:vote===r.owner}:{})}))
   .filter(r=>!hide.has(r.owner));
  result[kind]=rows.filter((r,i)=>i<limit||r.owner===uid||r.owner===vote);
 }
 return result;
}
export function participate(db,user,season,body,check){
 const id=user.id,target=body.other;
 check(body.season===season,409);
 switch(body.action){
  case 'join':
   db.prepare('INSERT OR IGNORE INTO entries VALUES(?,?,NULL,?)').run(season,id,Date.now());break;
  case 'enter':
   check(!!user.style);
   if(body.style!==undefined)check(body.style===user.style,409);
   check(db.prepare('UPDATE entries SET style=? WHERE season=? AND owner=? AND style IS NULL').run(user.style,season,id).changes,409);break;
  case 'withdraw':
   db.prepare('DELETE FROM entries WHERE season=? AND owner=?').run(season,id);break;
  case 'vote':
   check(typeof target==='string'&&id!==target);
   check(!db.prepare(blocked).get(id,target,id,target),403);
   check(db.prepare('SELECT 1 FROM entries WHERE season=? AND owner=? AND style IS NOT NULL AND owner NOT IN (SELECT owner FROM barred)').get(season,target));
   db.prepare('INSERT INTO ballots VALUES(?,?,?) ON CONFLICT(season,voter) DO UPDATE SET candidate=excluded.candidate').run(season,id,target);break;
  case 'undo':
   db.prepare('DELETE FROM ballots WHERE season=? AND voter=?').run(season,id);break;
  default:check(false);
 }
}
