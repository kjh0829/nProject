import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyAvatar,validAvatar} from '../docs/avatar-core.mjs';
import {avatarThemes} from '../docs/avatar-data.mjs';
import {calendar} from '../docs/fair-core.mjs';
import {period,updateWeek,currentWeek,trialOutfit,validRoutine} from '../docs/week-core.mjs';
import {dressCode,changeModel,stampOutfit} from '../docs/runway-core.mjs';
import {validDyes} from '../docs/atelier-color.mjs';

// This fixture spans Monday 08:59 to 09:00 KST. A local test running
// in UTC would instead pass Sunday 23:59 to a wallet created on Monday.
process.env.TZ='Asia/Seoul';
const day=86400000;
const start=Date.parse('2027-01-11T12:00:00+09:00');
const dyesOf=pair=>Object.fromEntries(pair.map(({slot,index})=>[slot,index]));
const claim=(code,index)=>({day:code.day,palette:index,colors:dyesOf(code.palettes[index])});
function checkedIn(count){
 let v=emptyAvatar();
 for(let i=0;i<count;i++){
  const now=start+day*i;
  const result=updateWeek(v,{...period(now),key:'checkin'},now);
  assert(result.ok);
  v=result.value;
 }
 assert(validAvatar(v));
 return v;
}

test('D8 unlocks alternate weekly palettes without replacing dyes, either choice earns once per day',()=>{
 const v7=checkedIn(7),v8=checkedIn(8),now=start+7*day;
 assert.equal(dressCode(v7,now).palettes.length,1);
 assert(!stampOutfit(v7,claim(dressCode(v8,now),1),now).ok);
 for(const body of ['male','female']){
  const v={...changeModel(v8,body).value,dyes:{top:2,hair:8,tips:10,fade:1}};
  const copy=structuredClone(v);
  for(let n=0;n<35;n++){
   const time=now+n*day,code=dressCode(v,time);
   const next=dressCode(v,time+day*7);
   assert.equal(code.palettes.length,2);
   assert.deepEqual(code.rules,next.rules);
   assert.notDeepEqual(code.palettes[1],next.palettes[1]);
   for(const i of [0,1]){
    const data=claim(code,i);
    assert(validDyes(data.colors));
    const after=stampOutfit(v,data,time);
    assert(after.ok&&validAvatar(after.value));
    assert.equal(after.value.earned-v.earned,10);
    assert.equal(after.value.stamps.total,1);
    assert.equal(after.value.stamps.palette,i);
    for(const k of ['dyes','owned','partner','collection','equipped'])assert.deepEqual(after.value[k],v[k]);
    assert(!stampOutfit(after.value,claim(code,1-i),time).ok);
    assert(!stampOutfit(after.value,code.day,time).ok);
    assert(!stampOutfit(v,{...data,palette:1-i},time).ok);
    assert(!stampOutfit(v,{...data,colors:{...data.colors,extra:0}},time).ok);
    assert(!stampOutfit(v,data,(code.day+1)*day).ok);
   }
   const original={...v,dyes:dyesOf(code.rules)};
   assert(stampOutfit(original,code.day,time).ok);
  }
  assert.deepEqual(v,copy);
 }
});

test('trial opts into the actual sale, preserves choices across 09:00 and keeps legacy trials',()=>{
 const wallet=checkedIn(1);
 const toggle=(v,at,enable=true)=>updateWeek(v,{...period(at),key:'trial',enable},at).value;
 const current=v=>trialOutfit(v.routine.week,v.routine.trialTheme);
 const all=new Set();
 for(let n=0;n<5;n++){
  const at=start+n*7*day;
  const before=at-3*3600000-1; // Monday 08:59:59.999 KST
  const prior=toggle(wallet,before),after=toggle(wallet,at);
  for(const [v,t] of [[prior,before],[after,at]]){
   const theme=avatarThemes[calendar(t).week%avatarThemes.length].id;
   assert(v.routine.trial&&validAvatar(v));
   assert.equal(v.routine.trialTheme,theme);
   assert.equal(current(v).top,'top-'+theme);
   assert.equal(current(v).bottom,'bottom-'+theme);
   assert.deepEqual(v.owned,wallet.owned);
   assert.deepEqual(v.equipped,wallet.equipped);
   all.add(theme);
  }
  assert.notDeepEqual(current(prior),current(after));
  assert.deepEqual(current(toggle(prior,at)),current(prior));
  const legacy=structuredClone(prior);
  delete legacy.routine.trialTheme;
  assert(validAvatar(legacy));
  assert.deepEqual(current(toggle(legacy,at)),current(legacy));
  assert.deepEqual(current(toggle(toggle(prior,at,false),at)),current(after));
  assert.equal(currentWeek(after,at+7*day).trial,false);
  assert(!validRoutine({...after.routine,trialTheme:'invalid'}));
 }
 assert.equal(all.size,5);
});
