import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyAvatar} from '../docs/avatar-core.mjs';
import {wardrobeSummary} from '../docs/wardrobe-core.mjs';
import {boxTarget,rememberBox,recalledBox} from '../docs/earn.mjs';
import {boxState,boxGoal,openBox} from '../docs/theme-boxes.mjs';

const region='citrus-lane',target='m-citrus-lane-shoe';
const progress={records:Object.fromEntries([1,2,3,4,5].map(id=>[id,{stars:3}]))};
function chosen(){
 const v=emptyAvatar();
 v.owned.push(...['shoe','skirt','top','gold'].map(slot=>region+'-'+slot));
 return v;
}
function open(v,index=0){
 const {draw,key,free}=boxState(v,progress,region);
 const result=openBox(v,progress,{region,key,id:draw[index].id,kind:free?'free':'points'},()=>(index+.1)/draw.length);
 assert.ok(result.ok);
 return result;
}
test('one regional choice is independent from ownership of the two cuts',()=>{
 const w=emptyAvatar();
 assert.deepEqual(wardrobeSummary(w,progress),{total:227,owned:4,choices:102,picked:0,ready:4});
 assert.equal(wardrobeSummary({...w,body:'male'},progress).total,215);
 assert.equal(boxTarget(w,progress,target),null);
 const v=chosen();
 assert.deepEqual(wardrobeSummary(v,progress,true),{total:404,owned:8,choices:102,picked:4,ready:0});
 v.earned=120;
 const free=open(v).value;
 const other=open(free,boxState(free,progress,region).draw.findIndex(i=>i.id===target)).value;
 assert.equal(wardrobeSummary(other,progress,true).owned,10);
 assert.equal(wardrobeSummary(other,progress,true).picked,4);
 assert.equal(wardrobeSummary(other,progress).owned,wardrobeSummary(free,progress).owned);
 assert.equal(wardrobeSummary({...other,body:'male'},progress).owned,wardrobeSummary({...free,body:'male'},progress).owned+1);
});
test('free exclusions, repeat credit, last guaranteed draw and completed pool',()=>{
 const v=chosen();
 v.earned=1500;
 assert.equal(boxGoal(v,progress,target).chance,0);
 assert.equal(boxTarget(v,progress,target).cost,0);
 const free=open(v);
 assert.equal(free.delta,1);
 assert.equal(boxGoal(free.value,progress,target).chance,7);
 const repeat=open(free.value);
 assert.equal(repeat.delta,3);
 let value=repeat.value;
 for(;;){
  const s=boxState(value,progress,region);
  if(s.missing.length===1)break;
  value=open(value,s.draw.indexOf(s.missing[0])).value;
 }
 const {key,missing:[{id}]}=boxState(value,progress,region);
 const goal=boxGoal(value,progress,id);
 assert.equal(goal.chance,1);
 assert.equal(goal.canPick,true);
 for(const kind of ['pick','points']){
  const result=openBox(value,progress,{region,key,id,kind});
  assert.ok(result.ok);
  assert.equal(result.cost,kind==='pick'?0:120);
  assert.equal(result.delta,kind==='pick'?-5:1);
  assert.equal(boxState(result.value,progress,region).draw.length,0);
  assert.equal(boxGoal(result.value,progress,id),null);
  assert.equal(boxTarget(result.value,progress,id).owned,true);
  assert.equal(boxTarget(result.value,progress,id).cost,0);
  assert.equal(openBox(result.value,progress,{region,key,id,kind}).reason,'locked');
 }
});
test('return ticket keeps the destination only and recomputes against the live wallet',t=>{
 globalThis.location={hash:'#challenge?mode=score'};
 const value=open(chosen()).value;
 value.spent=10;
 globalThis.runway={value,...progress};
 t.after(()=>{rememberBox(null);delete globalThis.location;delete globalThis.runway;});
 rememberBox(target,'#challenge?mode=score&round=new');
 assert.equal(recalledBox().shortage,30);
 value.earned=40;
 assert.equal(recalledBox().shortage,0);
 assert.equal(recalledBox().href,'#avatar?boxGoal='+target+'&boxReturn=1');
 assert.equal(value.spent,10);
 location.hash='#challenge?journey=6';
 assert.equal(recalledBox(),null);
 rememberBox(target,'#challenge?journey=6');
 assert.equal(recalledBox().item.id,target);
 rememberBox(null);
 assert.equal(recalledBox(),null);
});
