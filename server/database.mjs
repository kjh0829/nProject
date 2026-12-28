import {DatabaseSync} from 'node:sqlite';

// Migrations must remain readable by the immediately previous release.
const steps=[`
 CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, identity TEXT NOT NULL UNIQUE, style TEXT, revision INTEGER DEFAULT 0, save TEXT);
 CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, owner TEXT REFERENCES players(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS challenges(state TEXT PRIMARY KEY, provider TEXT, nonce TEXT, expires INTEGER);
 CREATE TABLE IF NOT EXISTS scores(day INTEGER,owner TEXT REFERENCES players(id) ON DELETE CASCADE, points INTEGER,PRIMARY KEY(day,owner));
 CREATE TABLE IF NOT EXISTS connections(owner TEXT REFERENCES players(id) ON DELETE CASCADE, other TEXT REFERENCES players(id) ON DELETE CASCADE, kind TEXT,PRIMARY KEY(owner,other,kind));
 CREATE TABLE IF NOT EXISTS orders(payment TEXT PRIMARY KEY,owner TEXT REFERENCES players(id) ON DELETE SET NULL,refunded INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS metrics(visitor TEXT,day INTEGER,event TEXT,PRIMARY KEY(visitor,day,event));
`,`
 CREATE INDEX IF NOT EXISTS votes_by_target ON connections(other,kind);
 CREATE INDEX IF NOT EXISTS ranking_by_day ON scores(day,points DESC);
 CREATE INDEX IF NOT EXISTS visitors_by_day ON metrics(day);
 CREATE TABLE IF NOT EXISTS barred(owner TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS ledger(
   owner TEXT REFERENCES players(id) ON DELETE CASCADE, ref TEXT, unit TEXT, delta INTEGER,
   at INTEGER, PRIMARY KEY(owner,ref));
 CREATE TABLE IF NOT EXISTS inventory(
   owner TEXT REFERENCES players(id) ON DELETE CASCADE, sku TEXT, ref TEXT, at INTEGER,
   PRIMARY KEY(owner,sku), UNIQUE(owner,ref));
 CREATE TABLE IF NOT EXISTS notices(id TEXT PRIMARY KEY,ko TEXT,en TEXT,starts INTEGER,ends INTEGER,bonus INTEGER);
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,at INTEGER,actor TEXT,action TEXT,target TEXT,reason TEXT);
 CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY,owner TEXT REFERENCES players(id) ON DELETE CASCADE,
   other TEXT REFERENCES players(id) ON DELETE CASCADE,category TEXT,at INTEGER,resolved INTEGER DEFAULT 0,UNIQUE(owner,other));
 CREATE TABLE IF NOT EXISTS counts(visitor TEXT,day INTEGER,kind TEXT,label TEXT,n INTEGER,PRIMARY KEY(visitor,day,kind,label));
 CREATE INDEX IF NOT EXISTS counts_by_day ON counts(day);
`,`
 CREATE TABLE IF NOT EXISTS presence(visitor TEXT, day INTEGER, hour INTEGER, region TEXT, seen INTEGER, PRIMARY KEY(visitor,day,hour));
 CREATE INDEX IF NOT EXISTS presence_time ON presence(seen);
 CREATE INDEX IF NOT EXISTS presence_day ON presence(day,hour);
 CREATE TABLE IF NOT EXISTS entries(season INTEGER, owner TEXT REFERENCES players(id) ON DELETE CASCADE, style TEXT, entered INTEGER, PRIMARY KEY(season,owner));
 CREATE TABLE IF NOT EXISTS ballots(season INTEGER, voter TEXT REFERENCES players(id) ON DELETE CASCADE, candidate TEXT, PRIMARY KEY(season,voter),
 FOREIGN KEY(season,candidate) REFERENCES entries(season,owner) ON DELETE CASCADE, CHECK(voter<>candidate));
 CREATE INDEX IF NOT EXISTS ballot_counts ON ballots(season,candidate);
 CREATE TABLE IF NOT EXISTS settled(season INTEGER PRIMARY KEY);
`,`
 CREATE TABLE mail(id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  ko TEXT NOT NULL, en TEXT NOT NULL, stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 10),
  sent INTEGER NOT NULL, claimed INTEGER);
 CREATE INDEX mailbox ON mail(owner,claimed,sent DESC);
`];
export const schema=steps.length;
export function transaction(db,fn){
 db.exec('BEGIN IMMEDIATE');
 try{const value=fn();db.exec('COMMIT');return value;}
 catch(error){db.exec('ROLLBACK');throw error;}
}
export function openDatabase(path){
 const db=new DatabaseSync(path);
 try{
  db.exec('PRAGMA busy_timeout=3000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA journal_size_limit=16777216');
  transaction(db,()=>{
   const version=db.prepare('PRAGMA user_version').get().user_version;
   if(version>schema)throw Error('A newer release is required');
   for(let i=version;i<schema;i++)db.exec(steps[i]+'; PRAGMA user_version='+(i+1));
  });
  return db;
 }catch(error){db.close();throw error;}
}
