import {period} from './week-core.mjs';
import {language} from './locale.mjs';
const key='teum-playtest-v1';
const modes=['journey','quest','score'];
const t=(ko,en)=>language==='en'?en:ko;
const empty=()=>({moves:0,won:0,lost:0});
export function recent(days,today){
 return Object.fromEntries(Object.entries(days).filter(([d])=>Number.isInteger(+d)&&d<=today&&d>today-7));
}
function read(){
 const text=localStorage.getItem(key);
 return text?recent(JSON.parse(text),period().day):null;
}
let target;
export function record({mode,status,level}){
 if(!modes.includes(mode))return;
 const days=read();
 if(!days)return;
 const day=days[period().day]??={};
 const row=day[mode]??=empty();
 row.moves++;
 if(status==='won'||status==='lost')row[status]++;
 if(mode==='journey'&&status==='lost'&&Number.isInteger(level)&&level>0){
  day.failed??={};
  day.failed[level]=(day.failed[level]||0)+1;
 }
 localStorage.setItem(key,JSON.stringify(days));
}
export function display(root){
 target=root;
 while(root.children.length>1)root.lastElementChild.remove();
 const add=(tag,text)=>{
  const el=document.createElement(tag);
  el.textContent=text;root.append(el);return el;
 };
 const fail=()=>add('p',t('저장 공간을 확인해 주세요.','Please check browser storage.'));
 try{
  const days=read();
  add('p',t('켜면 이 브라우저에만 최근 7일간의 이동 수와 판별 결과를 기록합니다. 되돌린 이동도 포함돼요. 끄면 통계만 삭제됩니다.',
   'Counts moves (including undos) and stage results over the last 7 days in this browser only. Turning this off deletes just these stats.'));
  if(days){
   const lines=[t('최근 7일 중 플레이한 날 ','Days played in the last week · ')+Object.keys(days).length+t('일','')];
   modes.forEach((mode,i)=>{
    const sum=empty();
    for(const d of Object.values(days))for(const k of Object.keys(sum))sum[k]+=d[mode]?.[k]||0;
    const result=i===2?t(sum.won+'판 완주',sum.won+' finished'):t(sum.won+'승 '+sum.lost+'패',sum.won+' won, '+sum.lost+' lost');
    lines.push([t('스테이지','Stages'),t('퀘스트','Quests'),t('자유','Free play')][i]+' · '+sum.moves+t('수',' moves')+' · '+result);
   });
   const failed={};
   for(const d of Object.values(days))for(const [id,count] of Object.entries(d.failed||{}))failed[id]=(failed[id]||0)+count;
   const hard=Object.entries(failed).sort((a,b)=>b[1]-a[1]).slice(0,3);
   if(hard.length)lines.push(t('많이 실패한 판 · ','Most losses · ')+hard.map(([id,count])=>'#'+id+' × '+count).join(', '));
   add('output',lines.join('\n'));
  }
  const button=add('button',days?t('통계 끄고 삭제','Turn off & erase stats'):t('통계 켜기','Turn on stats'));
  button.className=days?'secondary':'';
  button.onclick=()=>{
   try{
    if(days)localStorage.removeItem(key);else localStorage.setItem(key,'{}');
    display(root);root.querySelector('button').focus();
   }catch{fail();}
  };
 }catch{fail();}
}
function refresh(){if(target?.open&&document.body.dataset.view==='read')display(target);}
for(const name of ['hashchange','teum-local-day'])globalThis.window?.addEventListener(name,refresh);
globalThis.window?.addEventListener('storage',event=>{if(!event.key||event.key===key)refresh();});
