import {language} from './locale.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {readJourney} from './journey-saves.mjs';
import {readScore} from './score-saves.mjs';
import {freePlayLink} from './earn.mjs';
import {stageMapLink} from './stage-entry.mjs';
import {stageNumber,journeyLevels} from './campaign.mjs';
import {currentFair,bossHP} from './fair-core.mjs';
import {unlockedPrizes} from './collection-core.mjs';
import {personalRoute,regionalGoals} from './solo-goals.mjs';

const en=language==='en',t=(ko,english)=>en?english:ko;
function el(tag,text,style=''){
 const n=document.createElement(tag);
 n.className=style;n.textContent=text;return n;
}
function action(text,href,style=''){
 const n=el(typeof href==='string'?'a':'button',text,style);
 if(typeof href==='string')n.href=href;
 else{n.type='button';n.onclick=href;}
 return n;
}
const weekTitles=[
 t('햇살 한 스푼','A little sunshine'),t('한밤의 무도회','Midnight ball'),
 t('숲속 피크닉','Forest picnic'),t('보석빛 무대','Jewel stage')
];
function date(time){
 return new Date(time).toLocaleDateString(en?'en-US':'ko-KR',{timeZone:'Asia/Seoul',month:'short',day:'numeric'});
}
function seal(id){
 const n=el('span','','weekly-seal');
 n.innerHTML=pieceArt(id%4);
 n.style.setProperty('--turn',(id%2?5:-5)+'deg');return n;
}
function weekly(content,{kind,week,end,played,stamped,history}){
 const choices={
  'fair-daily':[t('오늘의 퍼즐 완주','Finish the daily puzzle'),()=>runway.openEvent('daily')],
  'fair-boss':[t('주간 보스 한 번 공격','Finish one boss attack'),()=>runway.openEvent('boss')],
  score:[t('자유 플레이 완주','Finish free play'),freePlayLink(readScore().value.run?.state)],
  quest:[t('시간별 퀘스트 성공','Clear a quest'),'#play?quests=1']
 };
 const [task,target]=choices[kind];
 const info=el('div','','style-postcard');
 const label=el('div','');
 label.append(el('b',weekTitles[week%4]),el('small',date(end)+t(' 오전 9시 마감 (한국)',' · 9 AM KST')));
 info.append(seal(week),label);
 content.replaceChildren(info,el('p',played&&stamped?t('이번 주 도장을 모았어요!','You earned this week’s seal!'):
  t('두 과제를 마치면 주간 도장 1개를 받아요.','Complete both goals for one weekly seal.')));
 for(const [met,copy,link] of [[played,task,target],[stamped,t('오늘의 코디 · 두 색 맞추기','Daily look · Match two colors'),'#avatar?daily=1']]){
  const row=met?el('div',copy,'style-item achieved'):action(copy,link,'style-item');
  row.append(el('b',met?t('✓ 완료','✓ Done'):'›'));content.append(row);
 }
 const ribbon=el('div','','week-seals');
 for(const id of history){
  const badge=seal(id);
  const start=(id*7-3)*86400000;
  badge.setAttribute('role','img');badge.title=date(start)+' · '+weekTitles[id%4];badge.setAttribute('aria-label',badge.title);
  ribbon.append(badge);
 }
 content.append(el('small',t('최근 12주 · 주간 도장 ','Past 12 weeks · Seals ')+history.length+t('개 · 연속 출석 없이 도전해요.',' · No streak needed.')));
 if(history.length)content.append(ribbon);
}
async function covers(action,signal){
 const controller=new AbortController(),stop=()=>controller.abort(),owner=runway.owner;
 const timer=setTimeout(stop,action==='list'?3000:10000);
 signal.addEventListener('abort',stop,{once:true});
 try{
  const response=await fetch('/api/covers',{method:'POST',headers:{'Content-Type':'application/json','X-Player':owner},
   body:JSON.stringify({owner,action}),signal:controller.signal});
  if(!response.ok||owner!==runway.owner)throw Error();
  return await response.json();
 }finally{clearTimeout(timer);signal.removeEventListener('abort',stop);}
}
function goalRow(goal,open){
 const style='style-item goal-next';
 if(goal.cover){
  const row=action(goal.cover.name+t(' · 첫 화보 찍기 ›',' · Create cover ›'),()=>open(goal.cover.id),style);
  row.setAttribute('aria-haspopup','dialog');
  return row;
 }
 if(goal.claim){
  return action(goal.claim.name+t(' · 선택하기 ›',' · Choose ›'),'#avatar?item='+goal.claim.id+'&choose=1',style);
 }
 const {id,from,to,item,contract}=goal;
 const stage=t('스테이지 ','Stage ')+stageNumber(id);
 const link=action('',stageMapLink(id),style),copy=el('span','');
 let heading=goal.resume?t('여행 이어하기','Resume tour'):t('여행 계속하기','Continue tour');
 let line=stage;
 if(contract){
  const {goal:target,metric}=contract;
  heading=en?contract.en:contract.ko;
  if(metric==='score')line+=' · '+target.toLocaleString(en?'en':'ko')+t('점 이상','+ pts');
  if(metric==='moves')line+=' · '+target+t('수 이내',' moves or less');
  if(metric==='stars')line+=' · ★ '+target;
 }else if(goal.score!==undefined){
  heading=t('개인 최고 기록 도전','Beat your best');
  line+=' · '+goal.score.toLocaleString(en?'en':'ko')+t('점 넘기','+ pts');
 }else if(item){
  heading=item.name;
  if(goal.target)heading+=' · ★ '+goal.stars+'/'+goal.target;
 }else if(from)heading=t('지역 별 모으기','Find missing stars');
 copy.append(el('strong',heading));
 if(from){
  line+=' · ★'+from+' → ★'+to;
  const cap=to===3&&journeyLevels[id-1].chapter>0?t(' · 힌트 한 수까지',' · one hint turn max'):'';
  copy.append(el('small',line),el('small',t('다시 도전 · ','Retry · ')+goal.limit+t('수 이내',' moves or less')+cap));
 }else copy.append(el('small',line));
 link.append(copy,el('b','›'));
 return link;
}

// One suggestion in the existing goal slot. Cover and boss eligibility use
// server receipts. Keep the map reachable even if the album cannot be read.
function suggest(content,route,open,signal){
 const f=currentFair(runway.value),style='style-item goal-next';
 if(f.damage>0&&f.damage<bossHP){
  content.append(action(t('주간 보스 · 남은 체력 ','Weekly boss · HP ')+(bossHP-f.damage)+' / '+bossHP+' ›',()=>runway.openEvent('boss'),style));
  return;
 }
 const unlocked=unlockedPrizes({records:runway.records});
 const initial=route();
 if(!unlocked.length||initial.goal.claim||initial.goal.resume){
  content.append(goalRow(initial.goal,open));return;
 }
 let slot=el('div',t('여행 기록 확인 중…','Checking your tour…'),'style-item');
 content.append(slot);
 function show(ids){
  if(signal.aborted||!slot.isConnected)return;
  const missing=ids?unlocked.filter(p=>!ids.has(p.id)):[];
  const next=goalRow(route(missing).goal,open);
  slot.replaceWith(next);slot=next;
 }
 const request=covers('list',signal);
 let changed=false;
 window.addEventListener('runway-covers',e=>{changed=true;show(e.detail);},{signal});
 request.then(data=>{if(!changed)show(new Set(data.covers.map(c=>c.region)));})
  .catch(()=>{if(!changed)show();});
}
function dailyRoute(progress){
 const day=Math.floor(Date.now()/86400000);
 return missing=>personalRoute(progress,runway.value,day,missing,runway.records);
}
function regions(content,open,signal){
 const p=readJourney();
 if(!p.writable){content.append(el('p',t('먼저 저장 기록을 확인해 주세요.','Check your save first.')));return;}
 const route=dailyRoute(p.value);
 const goals=regionalGoals(p.value);
 suggest(content,route,open,signal);
 if(route().pending)content.append(action(t('아직 고르지 않은 의상 ›','Pick unclaimed outfits ›'),'#avatar?gifts=1','style-item'));
 const openGoals=goals.filter(g=>g.accessible);
 if(openGoals.length)content.append(el('p',t('후반 지역 도전','Regional challenges')+' · '+goals.filter(g=>g.done).length+' / '+goals.length));
 for(const {id,stage,chapter,goal,ko,en:english,metric,current,done} of openGoals){
  const unit=n=>metric==='stars'?'★ '+n:metric==='moves'?n+t('수',' moves'):n.toLocaleString(en?'en':'ko')+t('점',' pts');
  const rule=unit(goal)+(metric==='moves'?t(' 이내',' or less'):metric==='stars'?'':t(' 이상',' or more'));
  const caption=chapter.name+' · '+t(ko,english);
  const row=action('',stageMapLink(id),'style-item');
  const group=el('span','');
  group.append(el('strong',caption),el('small',t('스테이지 ','Stage ')+stage+' · '+rule+(current===null?'':t(' · 최고 ',' · Best ')+unit(current))));
  row.append(group,el('b',done?'✓':'›'));
  if(done){row.classList.add('achieved');row.setAttribute('aria-label',caption+' · '+rule+t(' 완료',' Done'));}
  content.append(row);
 }
 const next=goals.find(g=>!g.accessible);
 if(next)content.append(el('small',t('스테이지 '+next.stage+'에서 '+(openGoals.length?'다음':'첫')+' 지역 도전이 열려요.','The '+(openGoals.length?'next':'first')+' regional goal opens at stage '+next.stage+'.'),'goal-unlock'));
}
export async function showStyle(panel,selected,signal){
 const tabs=el('div','','style-tabs');
 for(const [id,text] of [['1',t('이번 주','This week')],['regions',t('지역별 도전','Regions')]]){
  const tab=action(text,'#play?style='+id);
  if(selected===id)tab.setAttribute('aria-current','page');
  tabs.append(tab);
 }
 async function open(region){
  if(album.disabled)return;
  album.disabled=true;
  try{
   const {openAlbum}=await import('./solo-studio.mjs');
   if(!signal.aborted)openAlbum(region);
  }catch{
   if(!signal.aborted)content.textContent=t('연결을 확인하고 내 화보를 다시 열어 주세요.','Check your connection and reopen Covers.');
  }finally{album.disabled=false;}
 }
 const album=action(t('여행 앨범','Travel album'),()=>open());
 album.setAttribute('aria-haspopup','dialog');
 tabs.append(album);
 const content=el('div','','style-feed');
 panel.replaceChildren(tabs,content);
 if(selected==='regions'){regions(content,open,signal);return;}
 content.textContent=t('도장 확인 중…','Loading seals…');
 try{
  const data=await covers('weekly',signal);
  if(signal.aborted)return;
  weekly(content,data);
  if(data.played&&data.stamped){
   const p=readJourney();
   if(p.writable)suggest(content,dailyRoute(p.value),open,signal);
  }
 }catch{
  if(!signal.aborted)content.replaceChildren(action(t('다시 불러오기','Retry'),()=>showStyle(panel,selected,signal),'style-item'));
 }
}
