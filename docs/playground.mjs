import {msg, formatLocale} from './locale.mjs';
import {dayKey} from './daily-core.mjs';
import {stages,recordStars} from './puzzle-core.mjs';
import {readRuns,continueRun} from './puzzle-saves.mjs';
import {challengeHistory,dailyAction} from './challenge-history.mjs';
const $=id=>document.getElementById(id);let renderedDay='';
function render(){let progress={stages:{}};try{const raw=JSON.parse(localStorage.getItem('teum-puzzle-progress-v1')||'null');if(raw?.version===1&&raw.stages&&typeof raw.stages==='object')progress=raw;}catch{}
 $('home-daily-start').href='#challenge?daily='+dayKey();$('home-continue').hidden=true;const vault=readRuns().vault,run=continueRun(vault),days=challengeHistory(dayKey(),progress,vault),today=days[0];renderedDay=dayKey();$('home-daily-start').textContent=dailyAction(today);$('home-daily-status').textContent=today.status==='active'?msg("오늘 진행 중 · {0}번 이동 남음", today.moves):today.completed?msg("오늘 통과 기록 · {0}{1} · 최고 {2}점", '★'.repeat(today.stars), '☆'.repeat(3-today.stars), today.score??0):msg('한국 날짜별 공통 도전 · 내 속도로, 언제든 재도전');renderHistory(days);if(run){$('home-continue').hidden=false;$('home-continue').href=run.key.startsWith('daily-')?'#challenge?daily='+encodeURIComponent(run.key.slice(6)):'#challenge?stage='+run.state.stage;$('home-continue').textContent=msg('진행 중인 판 이어하기 · 남은 ')+run.state.moves+msg('회 →');}$('home-stage-list').replaceChildren(...stages.map(stage=>{const a=document.createElement('a');a.className='home-stage';a.href='#challenge?stage='+stage.id;const name=document.createElement('span');name.textContent=String(stage.id).padStart(2,'0')+' / '+stage.name;const marker=document.createElement('span');const record=progress.stages[stage.id],slot=vault.slots['stage-'+stage.id];const stars=record?recordStars(record,stage.id):0;marker.textContent=record?'★'.repeat(stars)+'☆'.repeat(3-stars):slot?.state.status==='playing'&&slot.state.turns.length?msg('이어하기 →'):msg('시작 →');a.append(name,marker);return a;}));$('home-puzzle-progress').textContent=msg("내가 통과한 정거장 {0} / 5 · 순서대로 하지 않아도 괜찮아요.", stages.filter(s=>progress.stages[s.id]).length);
}
function renderHistory(days){
 $('challenge-history').replaceChildren(...days.map(entry=>{
  const a=document.createElement('a');a.className='history-day'+(entry.date===dayKey()?' today':'');a.href=entry.href;a.dataset.date=entry.date;a.dataset.status=entry.status;
  const date=document.createElement('strong');date.textContent=entry.date===dayKey()?msg('오늘'):`${Number(entry.date.slice(5,7))}/${Number(entry.date.slice(8))}`;
  const weekday=document.createElement('span');weekday.textContent=new Intl.DateTimeFormat(formatLocale,{weekday:'short',timeZone:'Asia/Seoul'}).format(new Date(entry.date+'T03:00:00Z'));
  const state=document.createElement('span');state.className=entry.completed?'history-stars':'history-state';state.textContent=entry.status==='active'?msg("이어하기 · {0}회", entry.moves):entry.completed?'★'.repeat(entry.stars)+'☆'.repeat(3-entry.stars):entry.status==='retry'?msg('다시 도전'):msg('시작 →');
  a.setAttribute('aria-label',entry.date+msg(' 퍼즐 · ')+state.textContent);a.append(date,weekday,state);return a;
 }));
 $('challenge-history-summary').textContent=msg("최근 7일 도전 중 내 통과 기록 {0} / 7 · 진행과 기록은 이 기기에 저장돼요.", days.filter(d=>d.completed).length);
}
window.addEventListener('teum-progress',render);window.addEventListener('teum-run-saved',render);window.addEventListener('storage',render);window.addEventListener('hashchange',render);document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});setInterval(()=>{if(dayKey()!==renderedDay)render();},60000);render();
