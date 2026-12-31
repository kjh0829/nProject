import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {soloCollection} from '../server/covers.mjs';
import {restyledCover,restyleOptions,tourMilestones,weeklyCover} from '../docs/tour-keepsakes.mjs';
import {order} from '../docs/campaign.mjs';
import {setsFor} from '../docs/wardrobe-core.mjs';
import {emptyAvatar} from '../docs/avatar-core.mjs';
import {runwayLooks} from '../docs/runway-core.mjs';
import {albumFor} from '../docs/lookbook-core.mjs';

const complete=stars=>Object.fromEntries(order.map(id=>[id,{stars}]));
const sets=(body,count)=>setsFor({body}).slice(0,count).flatMap(s=>s.pieces.map(i=>i.id));
test('tour keepsakes are retroactive and require one whole model without replacing an old frame',()=>{
 const records=complete(3),w=emptyAvatar();
 const old={...w,owned:[...w.owned,...sets('female',30),...sets('male',30)]};
 const frame=albumFor(old).tier;
 assert.equal(frame,4);
 assert.equal(tourMilestones(old,records).closet,false);
 for(const body of ['female','male']){
  const full={...old,owned:[...new Set([...old.owned,...sets(body,31)])]};
  const a=tourMilestones(full,records);
  assert(a.tour&&a.perfect&&a.closet);
  assert.equal(a[body],31);
  assert.equal(albumFor(full).tier,frame);
 }
 records[order.at(-1)].stars=2;
 assert(!tourMilestones(old,records).perfect);
 assert(tourMilestones(old,records).tour);
 delete records[order[0]];
 assert(!tourMilestones(old,records).tour);
});

test('private weekly suggestion follows Monday 09:00 KST and does not rotate on replacement',()=>{
 const covers=[{region:'lemon-fair',at:1},{region:'evergreen',at:3}];
 const monday=Date.UTC(2026,11,28);
 assert.equal(weeklyCover([]),null);
 assert.notEqual(weeklyCover(covers,monday-1).id,weeklyCover(covers,monday).id);
 assert.equal(weeklyCover(covers,monday).id,weeklyCover([...covers].reverse(),monday+1).id);
 assert.equal(weeklyCover(covers,monday).id,weeklyCover(covers,monday+14*86400000).id);
});

test('only owned sets or tops for the selected model and standard cover dyes can be used',()=>{
 const wallet=emptyAvatar(),looks=runwayLooks(wallet),before=structuredClone(wallet);
 const choices=restyleOptions(wallet,looks);
 assert.equal(choices.sets.length,0);
 const outfit={id:'top:top-stripe',tone:9};
 assert.equal(restyledCover(wallet,looks,0,outfit).dyes.top,9);
 assert.equal(restyledCover(wallet,looks,1,outfit),null);
 assert.equal(restyledCover(wallet,looks,0,{id:'top:evergreen-top',tone:0}),null);
 assert.equal(restyledCover(wallet,looks,0,{id:'set:evergreen',tone:null}),null);
 assert.equal(restyledCover(wallet,looks,0,{...outfit,tone:12}),null);
 assert.equal(restyledCover(wallet,looks,3,outfit),null);
 assert.deepEqual(wallet,before);
});

test('cover replacement verifies member, prior snapshot, outfit and wallet revision and never writes the wardrobe',t=>{
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 db.exec('CREATE TABLE members(owner TEXT PRIMARY KEY,wallet TEXT,journey TEXT,rev INTEGER); CREATE TABLE activity(owner TEXT, action TEXT, at INTEGER); CREATE TABLE rounds(owner TEXT,kind TEXT,won INTEGER,at INTEGER)');
 const wallet=emptyAvatar();
 wallet.dyes={top:4,bottom:8};
 const forest=setsFor(wallet).find(s=>s.id==='evergreen');
 wallet.owned.push(...Object.values(forest.patch));
 db.prepare('INSERT INTO members VALUES(?,?,?,1)').run('owner',JSON.stringify(wallet),JSON.stringify({records:complete(3)}));
 const api=soloCollection(db,(ok,status=400)=>{if(!ok)throw Error(String(status));});
 const action={owner:'owner',action:'save',region:'lemon-fair',pose:'wave',index:0,rev:1,previous:0};
 const restyle={id:'set:evergreen',tone:9};
 const write=patch=>api('owner',{...action,...patch}).covers[0];
 assert.throws(()=>write({restyle}),/409/);
 const original=write({});
 const previous=original.at;
 assert.equal(original.look.dyes.top,4);
 assert.throws(()=>write({previous,owner:'other',restyle}),/403/);
 assert.throws(()=>write({previous,rev:2,restyle}),/409/);
 assert.throws(()=>write({previous,restyle:{id:'set:lemon-fair',tone:8}}),/400/);
 assert.throws(()=>write({previous,restyle:{...restyle,tone:12}}),/400/);
 assert.throws(()=>write({previous,index:1,restyle}),/400/);
 const list=()=>api('owner',{owner:'owner',action:'list'}).covers;
 assert.deepEqual(list(),[original]);
 const saved=write({previous,restyle,look:{body:'male'},dyes:{hair:1}});
 assert.equal(saved.region,original.region);
 assert.equal(saved.pose,original.pose);
 assert.equal(saved.look.body,'female');
 assert.equal(saved.look.equipped.top,'evergreen-top');
 assert.deepEqual(saved.look.dyes,{top:9,bottom:8});
 assert.throws(()=>write({previous,restyle}),/409/);
 assert.deepEqual(list(),[saved]);
 assert.deepEqual(JSON.parse(db.prepare('SELECT wallet FROM members').get().wallet),wallet);
});
