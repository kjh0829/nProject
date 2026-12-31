// Local civil days, so a daylight saving transition still counts as one day.
export const dailyPoints=10, seventhBonus=40, goalPoints=30;
export const goals=[{key:'days',target:3},{key:'quest',target:3},{key:'score',target:2}];
const themes=['blossom','coast','starlit','forest','cafe'];

// A phone can be in a different time zone or have a fast clock. Keep the
// server anchor out of saves. Local-only games still use local civil days.
let anchor;
export function syncServerClock(time){
 if(Number.isSafeInteger(time)&&globalThis.runway)anchor={time,at:performance.now()};
}
syncServerClock(globalThis.runway?.serverTime);
export function memberNow(){
 return anchor?Math.floor(anchor.time+performance.now()-anchor.at):Date.now();
}
export function period(now=memberNow()){
 if(anchor){
  const day=Math.floor((now+32400000)/86400000);
  return {day,week:day-(day+3)%7};
 }
 const d=new Date(now);
 const day=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
 return {day,week:day-(d.getDay()+6)%7};
}

export function trialOutfit(week,selected){
 const theme=themes.includes(selected)?selected:themes[Math.floor(week/7)%themes.length];
 return {top:'top-'+theme,bottom:'bottom-'+theme};
}
export function trialThemeAt(now=memberNow()){
 return themes[Math.floor((Math.floor(now/86400000)+3)/7)%themes.length];
}

export function currentWeek(wallet,now=memberNow()){
 const {week}=period(now),old=wallet.routine;
 if(old&&old.week>=week)return old;
 return {week,last:old?.last??-1,total:old?.total??0,counts:[0,0,0],paid:0,bonuses:old?.bonuses??0,trial:false};
}

export function routinePoints(r){
 return dailyPoints*r.total+seventhBonus*Math.floor(r.total/7)+goalPoints*r.bonuses;
}
export function validRoutine(r){
 const int=(n,max,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 return r!==null&&typeof r==='object'&&int(r.week,1000000)&&r.week%7===4&&
  int(r.last,r.week+6,-1)&&int(r.total,r.last+1)&&(r.total===0)===(r.last===-1)&&
  Array.isArray(r.counts)&&r.counts.length===goals.length&&int(r.paid,7)&&
  int(r.bonuses,r.week+3)&&typeof r.trial==='boolean'&&
  (r.trialTheme===undefined||themes.includes(r.trialTheme))&&
  r.counts[0]<=r.total&&(r.last<r.week?r.counts[0]===0:r.counts[0]>0&&r.counts[0]<=r.last-r.week+1)&&
  goals.every(({target},i)=>int(r.counts[i],target)&&(!(r.paid&(1<<i))||r.counts[i]===target))&&
  r.bonuses>=goals.filter((_,i)=>r.paid&(1<<i)).length;
}

// Only a newly accepted receipt may advance a weekly game goal.
export function countGame(result,now=Date.now()){
 if(!result.ok||result.duplicate)return result;
 const {kind,completedAt}=result.receipt;
 const index=goals.findIndex(g=>g.key===kind);
 if(index<1)return result;
 const r=currentWeek(result.value,now);
 if(period(completedAt??now).week!==r.week)return result;
 const counts=r.counts.slice();
 counts[index]=Math.min(goals[index].target,counts[index]+1);
 return {...result,value:{...result.value,routine:{...r,counts}}};
}

export function updateWeek(wallet,action,now=Date.now()){
 const r=currentWeek(wallet,now),{day,week}=period(now);
 const fail={ok:false,value:wallet,reason:'stale'};
 if(r.week!==week||action.week!==week)return fail;
 const next={...r,counts:r.counts.slice()};
 if(action.key==='checkin'){
  if(day<=r.last||day!==action.day)return fail;
  next.total++;
  next.last=day;
  next.counts[0]=Math.min(goals[0].target,r.counts[0]+1);
 }else if(action.key==='trial'){
  if(typeof action.enable!=='boolean')return fail;
  // Snapshot the shop's Monday 09:00 KST rotation only on opt-in. An
  // existing trial (including a legacy one without a theme) keeps its look.
  if(action.enable&&!r.trial)next.trialTheme=trialThemeAt(now);
  if(!action.enable)delete next.trialTheme;
  next.trial=action.enable;
 }else{
  const i=goals.findIndex(g=>g.key===action.key);
  if(i<0||r.counts[i]!==goals[i].target||r.paid&(1<<i))return fail;
  next.paid|=1<<i;
  next.bonuses++;
 }
 const points=routinePoints(next)-routinePoints(r);
 return {ok:true,points,value:{...wallet,routine:next,earned:wallet.earned+points}};
}
