// Aggregate the opt-in browser sample. Do not export visitor IDs.
import {DatabaseSync} from 'node:sqlite';
const db=new DatabaseSync(process.env.DB_PATH||'./festival.sqlite',{readOnly:true});
const today=Math.floor(Date.now()/86400000);
const rows=db.prepare(`
 WITH days AS (
  SELECT visitor,day,max(event='visit') visit,max(event='round') played
  FROM metrics WHERE day>=? GROUP BY visitor,day
 )
 SELECT date(a.day*86400,'unixepoch') day,count(*) AS activeBrowsers,
 sum(a.played) AS finishedAtLeastOnce,
 CASE WHEN a.day<? THEN count(b.visitor) END AS returnedNextDay
 FROM days a LEFT JOIN days b ON b.day=a.day+1 AND a.visitor=b.visitor
 GROUP BY a.day ORDER BY a.day`).all(today-29,today);
console.table(rows);
db.close();
