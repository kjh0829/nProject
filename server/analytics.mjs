import {regions} from '../docs/regions.mjs';
import {stageNumber,journeyLevels} from '../docs/campaign.mjs';
import {itemById} from '../docs/avatar-data.mjs';
import {transaction} from './database.mjs';

const stage=label=>/^[1-9]\d*$/.test(label)&&journeyLevels[Number(label)-1]?.id===Number(label);
export function metric(db,visitor,day,{event,kind,label='',amount=1,region=''},now=Date.now()){
 if(event==='remove')return transaction(db,()=>{
  for(const table of ['metrics','counts','presence'])db.prepare('DELETE FROM '+table+' WHERE visitor=?').run(visitor);
 });
 if(event==='pulse'){
  if(region!==''&&!regions.includes(region))throw Error('Invalid region');
  return transaction(db,()=>{
   db.prepare("INSERT OR IGNORE INTO metrics VALUES(?,?,'visit')").run(visitor,day);
   db.prepare(`INSERT INTO presence VALUES(?,?,?,?,?) ON CONFLICT(visitor,day,hour)
    DO UPDATE SET seen=excluded.seen,region=excluded.region`).run(visitor,day,new Date(now).getUTCHours(),region,now);
  });
 }
 if(['visit','round'].includes(event))return db.prepare('INSERT OR IGNORE INTO metrics VALUES(?,?,?)').run(visitor,day,event);
 if(event!=='count'||!Number.isInteger(amount)||amount<1||amount>100000||typeof label!=='string'||label.length>60)throw Error('Invalid sample');
 const valid={
  play:()=>/^(journey|quest|score|daily|season|boss|endless)$/.test(label),
  leave:()=>stage(label),won:()=>stage(label),lost:()=>stage(label),
  start:()=>stage(label),retry:()=>stage(label),questStart:()=>/^[123]$/.test(label),questWin:()=>/^[123]$/.test(label),
  buy:()=>itemById(label),wear:()=>itemById(label),
  earned:()=>!label,spent:()=>!label,seconds:()=>!label,
  firstBuySeconds:()=>!label,error:()=>/^(ios|android|other)-(webkit|chromium|other)$/.test(label)
 };
 if(!Object.hasOwn(valid,kind)||!valid[kind]())throw Error('Invalid category');
 db.prepare(`INSERT INTO counts VALUES(?,?,?,?,?) ON CONFLICT(visitor,day,kind,label)
 DO UPDATE SET n=min(1000000,counts.n+excluded.n)`).run(visitor,day,kind,label,amount);
}
export function stats(db,today=Math.floor(Date.now()/86400000)){
 const rows=(q,...args)=>db.prepare(q).all(...args);
 const active=[1,7,30].map(days=>rows("SELECT count(distinct visitor) n FROM metrics WHERE day BETWEEN ? AND ?",today-days+1,today)[0].n);
 const cohort=[1,7,30].map(span=>rows(`WITH base AS (SELECT visitor FROM metrics WHERE day=? AND event='visit')
 SELECT count(*) sample, sum(EXISTS(SELECT 1 FROM metrics m WHERE m.visitor=b.visitor AND event='visit' AND day=?)) returned FROM base b`,today-span,today)[0]);
 const counts=rows('SELECT kind,label,sum(n) total, count(distinct visitor) sample FROM counts WHERE day>=? GROUP BY kind,label ORDER BY kind,total DESC',today-29);
 const economy=rows('SELECT unit,sum(max(delta,0)) issued,sum(max(-delta,0)) used FROM ledger WHERE at>=? GROUP BY unit',(today-29)*86400000);
 for(const row of counts)if(['won','lost','leave','start','retry'].includes(row.kind))row.stage=stageNumber(Number(row.label));
 const live=rows('SELECT count(DISTINCT visitor) n FROM presence WHERE seen>=?',Date.now()-120000)[0].n;
 const hours=rows('SELECT hour,count(*) n FROM presence WHERE day BETWEEN ? AND ? GROUP BY hour ORDER BY hour',today-29,today);
 const countries=rows(`WITH recent AS (SELECT visitor,region,row_number() OVER(PARTITION BY visitor ORDER BY seen DESC) pos FROM presence WHERE day BETWEEN ? AND ?)
 SELECT region,count(*) n FROM recent WHERE pos=1 GROUP BY region ORDER BY n DESC`,today-29,today);
 const days=rows("SELECT day,count(*) n FROM metrics WHERE event='visit' AND day BETWEEN ? AND ? GROUP BY day ORDER BY day",today-29,today);
 const buyers=rows(`SELECT count(DISTINCT visitor) n FROM counts WHERE kind='buy' AND day BETWEEN ? AND ?
  AND visitor IN (SELECT visitor FROM metrics WHERE day BETWEEN ? AND ?)`,today-29,today,today-29,today)[0].n;
 return {active,cohort,counts,economy,live,hours,countries,days,today,buyers};
}
