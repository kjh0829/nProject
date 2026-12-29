// Kept separate from the immutable grant ledger. One attempt can be retried
// over the network, or rescued with undo after reaching the loss screen.
import {journeyLevels,stageNumber,currentLevel} from '../docs/campaign.mjs';
import {configFor,hintCounts} from '../docs/puzzle-core.mjs';

const check=condition=>{if(!condition)throw Object.assign(Error('Invalid attempt'),{status:400});};
export function playLog(db,find){
 db.exec(`CREATE TABLE IF NOT EXISTS journey_runs(
   owner TEXT REFERENCES members(owner) ON DELETE CASCADE,
   run TEXT NOT NULL,level INTEGER NOT NULL,started INTEGER NOT NULL,
   firstHint INTEGER,assisted INTEGER DEFAULT 0,finished INTEGER,won INTEGER,phase TEXT,
   PRIMARY KEY(owner,run));
   CREATE INDEX IF NOT EXISTS runs_level ON journey_runs(owner,level,started);
   CREATE TABLE IF NOT EXISTS styling_steps(
    owner TEXT PRIMARY KEY REFERENCES members(owner) ON DELETE CASCADE,preview INTEGER,wear INTEGER);`);
 const get=db.prepare('SELECT * FROM journey_runs WHERE owner=? AND run=?');
 function remember(id,s){
  check(typeof s.run==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s.run));
  const cfg=journeyLevels[s.level-1];
  check(Number.isInteger(s.level)&&cfg);
  const hints=s.hints??[];
  check(Array.isArray(hints)&&hints.length<=2&&hints.every(n=>Number.isInteger(n)&&n>=0&&n<cfg.moves));
  check(s.auto===undefined||typeof s.auto==='boolean');
  // A hint can refer to a discarded move after undo. Combine distinct turns
  // recorded live and any offline turns, never trusting the submitted rating.
  const row=get.get(id,s.run);
  if(row)check(row.level===s.level);
  else check(stageNumber(s.level)<=stageNumber(currentLevel(JSON.parse(find(id).journey))));
  const turns=new Set([row?.firstHint,...hints].filter(x=>x!=null));
  const assisted=Number(!!(row?.assisted||s.auto||turns.size>1));
  db.prepare(`INSERT INTO journey_runs(owner,run,level,started,firstHint,assisted)
   VALUES(?,?,?,?,?,?) ON CONFLICT(owner,run) DO UPDATE SET
   firstHint=excluded.firstHint,assisted=excluded.assisted`)
   .run(id,s.run,s.level,Date.now(),turns.values().next().value??null,assisted);
  return assisted;
 }
 function notify(id,b){
  check(id===b.owner);
  if(b.preview===true){
   db.prepare(`INSERT INTO styling_steps(owner,preview) VALUES(?,?)
    ON CONFLICT(owner) DO UPDATE SET preview=coalesce(preview,excluded.preview)`).run(id,Date.now());
  }else remember(id,b);
  return {body:{ok:true}};
 }
 function complete(id,input,board){
  if(!input.run)return; // Pre-update saves and queued receipts.
  if(remember(id,input)&&hintCounts(board))board.assisted=true;
  const cfg=configFor(board);
  const phase=cfg.delivery?(board.cleared<cfg.ice.length?'ice':'gift'):
    cfg.phaseAt?(board.missionCount<cfg.phaseAt?'guard':'weak'):null;
  db.prepare(`UPDATE journey_runs SET finished=?,won=?,phase=?
    WHERE owner=? AND run=? AND (finished IS NULL OR (won=0 AND ?=1))`)
   .run(Date.now(),Number(board.status==='won'),phase,id,input.run,Number(board.status==='won'));
 }
 function wear(id){
  db.prepare(`INSERT INTO styling_steps(owner,wear) VALUES(?,?)
    ON CONFLICT(owner) DO UPDATE SET wear=coalesce(wear,excluded.wear)`).run(id,Date.now());
 }
 return {notify,complete,wear};
}

export function playSummary(db,exclude=false){
 const filter=exclude?' AND owner NOT IN (SELECT owner FROM members WHERE admin=1)':'';
 const cutoff=Date.now()-86400000;
 const runs=db.prepare(`WITH plays AS (
  SELECT r.*,row_number() OVER(PARTITION BY r.owner,r.level ORDER BY started,r.rowid) AS n
  FROM journey_runs r JOIN profiles USING(owner) WHERE test=0${filter})
  SELECT level,min(started) since,count(finished) completed,sum(coalesce(won,0)) wins,count(*) starts,sum(n=1) firsts,sum(n>1) retries,
   sum(CASE WHEN n=1 AND won=1 THEN 1 ELSE 0 END) firstWins,
   sum(CASE WHEN n>1 AND won=1 THEN 1 ELSE 0 END) retryWins,
   sum(finished IS NULL AND started<?) idle,
   sum(CASE WHEN won=0 AND phase IN ('ice','guard') THEN 1 ELSE 0 END) early,
   sum(CASE WHEN won=0 AND phase IN ('gift','weak') THEN 1 ELSE 0 END) late
  FROM plays GROUP BY level`).all(cutoff).map(r=>({...r,level:stageNumber(r.level)}));
 const style=db.prepare(`SELECT count(preview) previews,count(wear) wears
  FROM styling_steps JOIN profiles USING(owner) WHERE test=0${filter}`).get();
 return {runs,style};
}
