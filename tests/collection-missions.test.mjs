import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {service} from '../server/service.mjs';
import {avatarBalance,validAvatar} from '../docs/avatar-core.mjs';
import {avatarThemes,itemById} from '../docs/avatar-data.mjs';
import {albumFor} from '../docs/lookbook-core.mjs';
import {collectionMission,visibleItems} from '../docs/wardrobe-core.mjs';

const hair={blossom:'hair-cloud',coast:'hair-dandy',starlit:'hair-shadow',forest:'hair-wolf',cafe:'hair-comma'};
const origin='https://test.example',api=service({path:':memory:',origin,env:{},cloud:true,login:{}});
function client(){
 let cookie='';
 return async(path,data)=>{
  const r=await api.call({path,method:data?'POST':'GET',headers:{origin,cookie,'content-type':'application/json'},raw:Buffer.from(JSON.stringify(data||{}))});
  if(r.headers?.['Set-Cookie'])cookie=r.headers['Set-Cookie'].split(';')[0];
  return r.body;
 };
}
try{
 const admin=client(),user=client();
 await admin('register',{name:'themeowner',password:randomUUID()});
 await user('register',{name:'stylist',password:randomUUID()});
 const profile=async()=>(await user('profile')).member;
 const {owner}=await profile(),operator=(await admin('profile')).member.owner;
 const act=(action,opts)=>user('club',{owner,action,request:randomUUID(),...opts});
 const wallet=async(action,...args)=>user('wallet',{owner,rev:(await profile()).rev,action,args});
 const mission=async ref=>(await user('club')).missions.find(m=>m.ref===ref);
 await admin('club',{owner:operator,request:randomUUID(),action:'points',target:owner,rev:(await profile()).rev,amount:4000,reason:'테마 수집 검사'});
 assert((await wallet('switchModel','male')).ok);
 const {pricing}=await profile();
 const buy=sku=>act('buy',{sku,price:pricing.list[sku]??itemById(sku).price});
 for(const {id} of avatarThemes){
  const ref='set:'+id;
  const parts=['m-top-','m-bottom-','m-shoes-','hat-','acc-'].map(prefix=>prefix+id);
  for(const sku of parts)await buy(sku);
  const {value}=await profile();
  assert.equal(value.body,'male');
  assert.equal(albumFor(value).rows.find(row=>row.set.id===id).count,3);
  assert.equal((await mission(ref)).n,5);
  assert.deepEqual(collectionMission(id,value),{goal:6,n:5,missing:[hair[id]]});
  const listed=visibleItems({value,tab:'shop',slot:'hair',group:id,query:''});
  assert.deepEqual(listed.map(i=>i.id),[hair[id]]);
  if(pricing.themeId===id)assert.equal(pricing.list[hair[id]],Math.floor(listed[0].price*.8));
  await assert.rejects(act('claim',{ref}),{status:409});
  await assert.rejects(buy('hair-'+id),{status:409});
  await buy(hair[id]);
  const ready=await mission(ref);
  assert.deepEqual([ready.n,ready.goal,ready.amount,ready.claimed],[6,6,50,false]);
  const before=avatarBalance((await profile()).value);
  await act('collect',{refs:[ref]});
  assert.equal(avatarBalance((await profile()).value),before+50);
  await assert.rejects(act('claim',{ref}),{status:409});
  const legacy=['hair-','top-','bottom-','shoes-','hat-','acc-'].map(prefix=>prefix+id);
  assert.equal(collectionMission(id,{owned:legacy,body:'male'}).n,6);
  assert.equal(collectionMission(id,{owned:[hair[id],legacy[0],parts[0],legacy[1]]}).n,2);
  assert.deepEqual(collectionMission(id,{owned:parts}).missing,['hair-'+id]);
 }
 assert((await wallet('switchModel','female')).ok);
 await buy('hair-blossom');
 const kept=await mission('set:blossom');
 assert.deepEqual([kept.n,kept.goal,kept.claimed],[6,6,true]);
 await assert.rejects(act('collect',{refs:[kept.ref]}),{status:409});
 assert(validAvatar((await profile()).value));
 console.log('PASS five male theme missions, shared parts and single 50 P receipts, sale and legacy cuts');
}finally{api.close();}
