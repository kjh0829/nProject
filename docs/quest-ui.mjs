import {msg, formatLocale} from './locale.mjs';
import {questIds, questConfig, nextHour, HOUR} from './quest-data.mjs';
import {readQuest, questKey} from './quest-saves.mjs';
import {pieces} from './puzzle-core.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {AVATAR_KEY} from './avatar-store.mjs';

const clock = new Intl.DateTimeFormat(formatLocale, {hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
const node = (tag, text, style) => {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (style) n.className = style;
  return n;
};

function questRow(slot) {
  const {id, hour, run, paid, completedAt} = slot;
  const config = questConfig(id, hour);
  const s = run?.state;
  const row = node(paid ? 'div' : 'a', '', 'quest-row');
  row.dataset.quest = id;
  row.dataset.status = paid ? 'paid' : s?.turns.length ? s.status : 'new';
  if (!paid) row.href = '#challenge?quest=' + id + (s?.status === 'lost' ? '&retry=1' : '');
  const icon = node('span', '', 'quest-icon');
  icon.innerHTML = pieceArt(config.color);
  const goal = node('span', '', 'quest-goal');
  const count = Math.min(s?.collected ?? 0, config.target);
  const name = pieces[config.color].name;
  goal.append(node('strong', msg('{0} {1}/{2}', name, paid ? config.target : count, config.target)));
  let extra = '';
  if (id === 2) extra = msg('얼음 {0}/{1}', s?.cleared ?? 0, config.ice.length);
  if (id === 3) extra = msg('특수 발동 {0}/{1}', Math.min(s?.missionCount ?? 0, config.mission.target), config.mission.target);
  const moves = msg('{0}수', s?.moves ?? config.moves);
  goal.append(node('small', paid ? msg('{0} 완료', clock.format(completedAt)) :
    [extra, s?.turns.length ? msg('{0}수 남음', s.moves) : moves].filter(Boolean).join(' · ')));
  const reward = node('span', '+' + config.points + ' P', 'quest-pay');
  const action = paid ? msg('✓ 지급 완료') : completedAt ? msg('보상 받기') :
    s?.status === 'lost' ? msg('재도전') : s?.turns.length ? msg('이어하기') : msg('도전 →');
  const start = row.dataset.status==='new'&&!completedAt;
  const button = node('span', start && !globalThis.runway ? '›' : action, 'quest-action');
  if(start){
    button.setAttribute('aria-hidden','true');
    row.setAttribute('aria-label',[msg('퀘스트 {0}', id), goal.firstChild.textContent, goal.lastChild.textContent, reward.textContent, msg('도전 →')].join(' · '));
  }
  row.append(icon, goal, reward, button);
  return row;
}

let timer;
function refresh() {
  clearTimeout(timer);
  if (document.hidden) return;
  const panel = document.querySelector(globalThis.runway?'[data-quests]':'#home:not([hidden]) [data-quests]');
  if (!panel) return;
  const now = Date.now();
  const slots = questIds.map(id => readQuest(id, now));
  const count = slots.filter(slot => slot.paid).length;
  const heading = node('div', '', 'quest-heading');
  const title = node('h2', msg('퀘스트'));
  const progress=node('span', count+'/3');
  progress.setAttribute('aria-label', msg('{0}/3 완료', count));
  title.append(progress);
  const countdown = node('span', '', 'quest-timer');
  heading.append(title, countdown);
  const list = node('div', '', 'quest-list');
  list.append(...slots.map(questRow));
  const rule = slots.some(s => !s.writable)
    ? msg('저장을 확인할 수 없어요. 브라우저 저장 공간과 설정을 확인해 주세요.')
    : msg('매시 정각에 완료한 퀘스트만 바뀌어요. 나머지는 그대로 이어가세요.');
  const focused = panel.contains(document.activeElement) && document.activeElement.dataset.quest;
  const note=node('p',rule,'quest-rule');
  if(slots.every(s=>s.writable))note.classList.add('visually-muted');
  panel.replaceChildren(heading,list,note);
  if (focused) panel.querySelector('a[data-quest="' + focused + '"]')?.focus({preventScroll:true});
  const due = nextHour(now);
  function tick() {
    const remaining = due - Date.now();
    if (remaining <= 0 || remaining > HOUR) return refresh();
    const seconds = Math.ceil(remaining / 1000);
    const pad = n => String(n).padStart(2, '0');
    countdown.textContent = msg('완료한 칸만 갱신  {0}', pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60));
    timer = setTimeout(tick, remaining % 1000 || 1000);
  }
  tick();
}

export function setupQuests() {
  for (const type of ['hashchange', 'pageshow', 'teum-avatar-changed']) window.addEventListener(type, refresh);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('storage', e => {
    if (e.key === null || e.key === AVATAR_KEY || questIds.some(id => questKey(id) === e.key)) refresh();
  });
  refresh();
}

export function questResult(state, completedAt, finale, saved) {
  const el = id => document.getElementById(id);
  const won = state.status === 'won';
  el('puzzle-result').hidden = state.status === 'playing';
  if (el('puzzle-result').hidden) return;
  el('puzzle-result-title').textContent = won ? msg('퀘스트 완료!') : msg('다시 도전해 볼까요?');
  finale.setStars('', '');
  el('puzzle-best').textContent = '';
  el('puzzle-result-copy').textContent = won
    ? msg('{0} 완료 · {1}에 새 퀘스트', clock.format(completedAt), clock.format(nextHour(completedAt)))
    : msg('정각이 지나도 이 퀘스트는 그대로 남아요.');
  if (!saved) el('puzzle-result-copy').textContent = el('puzzle-save-status').textContent;
  const next = el('puzzle-next');
  next.hidden = false;
  next.href = globalThis.runway?'#play?quests=1':'#home';
  next.textContent = msg('퀘스트 목록 →');
}
