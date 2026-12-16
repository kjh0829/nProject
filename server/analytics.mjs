import {itemById} from '../docs/avatar-data.mjs';
import {transaction} from './database.mjs';

export function metric(db,visitor,day,{event,kind,label='',amount=1}){
 if(event==='remove')return transaction(db,()=>{
  for(const table of ['metrics','counts'])db.prepare('DELETE FROM '+table+' WHERE visitor=?').run(visitor);
 });
 if(['visit','round'].includes(event))return db.prepare('INSERT OR IGNORE INTO metrics VALUES(?,?,?)').run(visitor,day,event);
 if(event!=='count'||!Number.isInteger(amount)||amount<1||amount>100000||typeof label!=='string'||label.length>60)throw Error('Invalid sample');
 const valid={
  play:()=>/^(journey|quest|score|daily|season|boss|endless)$/.test(label),
  leave:()=>/^([1-9]\d?|100)$/.test(label),won:()=>/^([1-9]\d?|100)$/.test(label),lost:()=>/^([1-9]\d?|100)$/.test(label),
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
 return {active,cohort,counts,economy};
}
