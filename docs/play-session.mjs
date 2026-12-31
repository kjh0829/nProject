import {language} from './locale.mjs';
import {memberNow} from './week-core.mjs';
import {guardDialog} from './dialog-back.mjs';
import {order} from './campaign.mjs';

const t=(ko,en)=>language==='en'?en:ko;
const labels={tour:t('여행','Tour'),daily:t('오늘의 퍼즐','Daily puzzle'),play:t('기타 퍼즐','Other puzzles'),
 style:t('꾸미기','Dress up'),effects:t('연출 대기','Effects'),other:t('메뉴 등','Menus etc.')};
const reasons=[t('선택 안 함','Skip'),t('목표 달성','Goal reached'),t('시간이 부족해서','Out of time'),
 t('반복돼서','Repetitive'),t('어려워서','Too difficult'),t('연출이 길어서','Long effects'),t('기타','Other')];
const storageKey='playtime-v1';
// Only in the optional local diary after a tour. Do not store item IDs,
// snapshots, member names or a persistent date of campaign completion.
const intentions=[t('선택 안 함','Skip'),t('의상 모으기','Collect clothing'),
 t('기록 도전','Beat a record'),t('코디·화보','Style a look or cover'),
 t('보상만 받기','Just claim rewards'),t('자유롭게 한 판','Play for fun'),t('기타','Other')];
const duplicate=t('상자에서 중복이 나와서','Duplicate box item');

// Count only the preceding visible interval. A wake or the first input after
// a break starts a new interval without charging time spent away.
export function stopwatch(start){
 let last=start,until=start+60000,current='other',first='';
 const times=Object.fromEntries(Object.keys(labels).map(k=>[k,0]));
 return function sample(now,view,active=false){
  if(current){
   const elapsed=Math.max(0,Math.min(until,now)-last);
   times[current]+=elapsed;
   if(!first&&current!=='effects'&&current!=='other'&&elapsed>0)first=current;
  }
  if(active||!current&&view)until=now+60000;
  current=view;
  last=now;
  return {times:{...times},first};
 };
}

function activity(){
 const fair=document.querySelector('#star-fair[open] .festival-board');
 if(fair)return fair.getAttribute('aria-busy')==='true'?'effects':fair.dataset.activity;
 if(document.querySelector('#dress-code[open],#solo-album[open],#tour-outfit-goal[open],#theme-box[open]'))return 'style';
 if(document.querySelector('dialog[open]'))return 'other';
 if(document.body.dataset.view==='avatar')return 'style';
 if(document.body.dataset.view!=='challenge'||!document.querySelector('#puzzle-result[hidden]'))return 'other';
 if(document.querySelector('#puzzle-board[aria-busy=true]'))return 'effects';
 return /[?&]journey=/.test(location.hash)?'tour':'play';
}

let finish;
function startSession(opener){
 const stop=el('button',t('■ 종료','■ End'));
 stop.id='rp-stop-time';
 stop.setAttribute('aria-label',t('시간 측정 종료','End playtime measurement'));
 stop.onclick=()=>openSession(opener);
 document.getElementById('rp-level').after(stop);
 const day=new Date(memberNow()+9*3600000).toISOString().slice(0,10);
 const sample=stopwatch(performance.now());
 const events=new AbortController();
 const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:events.signal,capture:true,passive:true});
 const update=()=>sample(performance.now(),document.hidden?null:activity());
 const wake=()=>sample(performance.now(),document.hidden?null:activity(),true);
 listen(document,'visibilitychange',update);
 listen(window,'pagehide',()=>sample(performance.now(),null));
 listen(window,'pageshow',update);
 listen(window,'hashchange',update);
 for(const type of ['pointerdown','keydown','wheel','touchmove'])listen(window,type,wake);
 const observer=new MutationObserver(update);
 observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['aria-busy','open','data-view']});
 for(const id of ['star-body','puzzle-result']){
  const node=document.getElementById(id);
  if(node)observer.observe(node,id==='star-body'?{childList:true}:{attributes:true,attributeFilter:['hidden']});
 }
 update();
 finish=()=>{
  const {first,times}=sample(performance.now(),null);
  observer.disconnect();
  events.abort();
  stop.remove();
  finish=null;
  return {day,first,times:Object.fromEntries(Object.entries(times).map(([k,v])=>[k,Math.round(v)]))};
 };
}

function el(tag,text,parent){
 const node=document.createElement(tag);
 node.textContent=text;
 parent?.append(node);
 return node;
}
function duration(ms){
 const s=Math.floor(ms/1000);
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
}
function past(){
 try{
  const rows=JSON.parse(localStorage.getItem(storageKey)||'[]');
  return rows.filter(row=>row&&typeof row.day==='string'&&Number.isInteger(row.reason)&&row.reason>=0&&row.reason<=reasons.length&&
   (!row.first||Object.hasOwn(labels,row.first))&&Object.keys(labels).every(k=>Number.isSafeInteger(row.times?.[k])&&row.times[k]>=0)).slice(0,14);
 }catch{return [];}
}
function summary(parent,row){
 const total=Object.keys(labels).reduce((n,key)=>n+row.times[key],0);
 const title=el('strong',row.day+' · '+duration(total),parent);
 if(row.first)el('span',t('시작 ','First ')+labels[row.first],title);
 const items=el('dl','',parent);
 for(const [key,label] of Object.entries(labels)){
  const cell=el('div','',items);
  el('dt',label,cell);
  el('dd',duration(row.times[key]),cell);
 }
}

export function openSession(opener){
 const result=finish?.();
 const dialog=el('dialog','',document.body);
 dialog.id='rp-time';
 dialog.setAttribute('aria-labelledby','rp-time-title');
 const heading=el('h2',t('내 플레이 시간','My playtime'),dialog);
 heading.id='rp-time-title';
 const close=el('button','×',heading);
 close.setAttribute('aria-label',t('닫기','Close'));
 close.onclick=()=>dialog.close();
 const content=el('div','',dialog);content.className='time-content';
 const status=el('p','',dialog);
 status.setAttribute('role','status');
 const actions=el('div','',dialog);actions.className='time-actions';
 const failure=()=>{status.textContent=t('저장 공간을 확인해 주세요.','Please check device storage.');};
 function historyView(){
  actions.replaceChildren();
  content.replaceChildren();
  el('p',t('홈에서 시작해 상단의 ■ 종료로 마쳐요. 화면을 떠난 시간과 입력 없이 1분이 지난 구간은 빼요.',
   'Start on Home and tap ■ End to finish. Time away and idle time after 1 minute are excluded.'),content);
  el('p',t('저장한 최근 14회만 이 기기에 남아요. 새로고침하면 측정 중인 기록은 사라져요.',
   'Only the last 14 saved sessions stay on this device. Reloading discards unfinished sessions.'),content);
  const rows=past();
  if(rows.length){
   const history=el('details','',content);
   el('summary',t('내 기록 보기','View history')+' · '+rows.length,history);
   for(const row of rows){
    const card=el('article','',history);
    summary(card,row);
    if(Number.isInteger(row.intent)&&row.intent>0&&row.intent<intentions.length)
     el('small',t('방문 목적 · ','Visit · ')+intentions[row.intent],card);
    el('small',reasons[row.reason]||duplicate,card);
   }
   const remove=el('button',t('시간 기록 삭제','Delete history'),history);
   remove.onclick=()=>{
    remove.textContent=t('전부 삭제할까요?','Delete all?');
    remove.onclick=()=>{
     try{
      localStorage.removeItem(storageKey);
      status.textContent=t('시간 기록을 삭제했어요.','Playtime history deleted.');
      historyView();
     }catch{failure();}
    };
   };
  }
  const start=el('button',t('시간 재기','Start timing'),actions);
  start.onclick=()=>{
   startSession(opener);
   if(history.state?.runwayDialog)location.replace('#home');
   else location.hash='home';
   dialog.close();
  };
 }
 if(result){
  summary(content,result);
  const prompt=el('label',t('여기서 멈춘 이유 (선택)','Reason for stopping (optional)'),content);
  const choice=el('select','',prompt);
  reasons.forEach(reason=>el('option',reason,choice));
  let intent;
  if(order.every(id=>globalThis.runway?.records?.[id])){
   el('option',duplicate,choice);
   const label=el('label',t('오늘 다시 온 이유 (선택)','Reason for returning (optional)'),content);
   intent=el('select','',label);
   intentions.forEach(value=>el('option',value,intent));
  }
  close.hidden=true;
  el('button',t('저장 안 함','Discard'),actions).onclick=()=>dialog.close();
  el('button',t('이 기기에 저장','Save locally'),actions).onclick=()=>{
   try{
    const row={...result,reason:choice.selectedIndex};
    if(intent?.selectedIndex>0)row.intent=intent.selectedIndex;
    const rows=[row,...past()].slice(0,14);
    localStorage.setItem(storageKey,JSON.stringify(rows));
    status.textContent=t('이 기기에 저장했어요.','Saved on this device.');
    close.hidden=false;
    historyView();
    close.focus();
   }catch{failure();}
  };
 }else historyView();
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 dialog.showModal();
 guardDialog(dialog,()=>opener.offsetWidth?opener:document.getElementById('rp-level'));
}
