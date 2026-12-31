import {confirmAction} from './confirm-action.mjs';
import {stageDrape,dressSample,rememberStop,stitchGoal} from './atelier.mjs';
import {outfitLink,freeBadge,nextOutfit} from './runway-progress.mjs';
import {forecast,arenaLabel,arenaTip,arenaKind} from './arena.mjs';
import {attemptData,markAttempt} from './journey-play.mjs';
import {trackResult,offerHelp,helping,stopHelping,arrangeRetry} from './star-assist.mjs';
import {installMusic} from './puzzle-music.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';
import {runwayTrim} from './runway-motifs.mjs';
import {outfitEffect} from './editions.mjs';
import {readAvatar} from './avatar-store.mjs';
import {regularId} from './avatar-data.mjs';
import {activeItem} from './wardrobe-core.mjs';
import {movable,terrainLabels,weakPoints} from './puzzle-terrain.mjs';
import {milestones} from './stage-prizes.mjs';
import {stageEntry,stageMapLink} from './stage-entry.mjs';
import {resultGap} from './solo-goals.mjs';
import {questIds,questConfig} from './quest-data.mjs';
import {readQuest,saveQuest,newQuestBoard} from './quest-saves.mjs';
import {setupQuests,questResult} from './quest-ui.mjs';
import {navigateTo} from './navigation.mjs';
import {msg, formatLocale, language} from './locale.mjs';
import {openingTip,createObjectiveFeedback,objectiveHint,puzzleObjectives,failureTitle,deliveryNote} from './puzzle-objectives.mjs';
import {stageEstimate} from './playtime.mjs';
import {updateScoreChase} from './score-journal.mjs';
import {createPuzzleDrag} from './puzzle-drag.mjs?v=4';
import {createPuzzleGuide} from './puzzle-guide.mjs?v=2';
import {chapterOffers,quickChoice,syncAvatarReward,refreshAvatarBadges} from './avatar-rewards.mjs?canvas=studio-wrap-v21';
import {stageNumber,journeyLevels,chapters,nextJourneyLevel,isJourneyChapterEnd} from './campaign.mjs';
import {readJourney,saveJourney,unlockedLevel} from './journey-saves.mjs';
import {specialNames} from './puzzle-specials.mjs';
import {readScore,saveScore} from './score-saves.mjs';
import {pieceArt} from './soft-graphics.mjs';
import {createPuzzleFX,cascadeFrames,cascadeTiming} from './puzzle-fx.mjs?v=4';
import {createPuzzleFinale} from './puzzle-finale.mjs';
import {grid} from './puzzle-grid.mjs';
import {decorateTile} from './tile-art.mjs';
import {adjacent,configFor,stages,pieces,createPuzzle,createScorePuzzle,createCampaignPuzzle,createQuestPuzzle,applyMove,dailySeed,bestHint,starsFor,useHint,hintCounts,recordStars} from './puzzle-core.mjs';
import {dayKey} from './daily-core.mjs';
import {readRuns,saveRun} from './puzzle-saves.mjs';
import {shareResult} from './share-result.mjs';
const $=id=>document.getElementById(id),PROGRESS='teum-puzzle-progress-v1';
const fx=createPuzzleFX($('puzzle-board'));
const finale=createPuzzleFinale($('challenge'));
const guide=createPuzzleGuide($('puzzle-board'));
const objectives=createObjectiveFeedback($('challenge'));
let drag=null;
let questCompletedAt=null, questSaved=true;
setupQuests();
installMusic();
let state,config,key='',selected=-1,hints=[],busy=false,generation=0,focusIndex=0,mode='stage',dailyDate='',undoState=null,restartBackup=null,scoreBaseline=0;
function readProgress(){try{const p=JSON.parse(localStorage.getItem(PROGRESS)||'null');if(p&&p.version===1&&p.stages&&p.daily&&typeof p.stages==='object'&&typeof p.daily==='object')return p;}catch{}return {version:1,stages:{},daily:{}};}
function storeRun(beforeWin=null){
 $('puzzle-save-status').removeAttribute('data-error');
 if(mode==='quest'){
  const restart=restartBackup?.key===key?{state:restartBackup.state,undo:restartBackup.undo}:null;
  const ok=saveQuest({state,undo:undoState,restart},questCompletedAt);
  $('puzzle-save-status').toggleAttribute('data-error',!ok);$('puzzle-save-status').textContent=ok?msg('이 퀘스트는 완료할 때까지 이 브라우저에 남아요.'):msg('퀘스트를 저장하지 못했어요. 저장 공간과 다른 탭의 진행을 확인해 주세요.');
  if(ok||state.status!=='won')void syncAvatarReward({kind:mode,state,completedAt:questCompletedAt},'puzzle-avatar-reward');
  questSaved=ok;
  return;
 }
 void syncAvatarReward({kind:mode,state,date:dailyDate},'puzzle-avatar-reward',beforeWin);if(mode==='journey'){const ok=saveJourney({state,undo:undoState,restart:restartBackup?.key===key?{state:restartBackup.state,undo:restartBackup.undo}:null});$('puzzle-save-status').toggleAttribute('data-error',!ok);$('puzzle-save-status').textContent=ok?'':msg('스테이지를 저장하지 못했어요. 기존 기록은 유지됩니다.');window.dispatchEvent(new Event('teum-journey-saved'));return;}if(mode==='score'){const ok=saveScore({state,undo:undoState,restart:restartBackup?.key===key?{state:restartBackup.state,undo:restartBackup.undo}:null,baseline:scoreBaseline});$('puzzle-save-status').toggleAttribute('data-error',!ok);$('puzzle-save-status').textContent=ok?msg('자유 플레이 진행·이전 한 수·내 최고 기록을 이 브라우저에 저장해요.'):msg('점수 모드를 저장하지 못했어요. 기존 데이터는 덮어쓰지 않았습니다.');window.dispatchEvent(new Event('teum-run-saved'));return;}if(saveRun({key,state,undo:undoState,restart:restartBackup?.key===key?{state:restartBackup.state,undo:restartBackup.undo}:null})){window.dispatchEvent(new Event('teum-run-saved'));$('puzzle-save-status').textContent=msg('스테이지별 진행과 최근 14개 날짜 도전을 이 브라우저에 저장해요.');}else{$('puzzle-save-status').setAttribute('data-error','');$('puzzle-save-status').textContent=msg('진행을 저장하지 못했어요. 기존 저장은 덮어쓰지 않았습니다. 브라우저 저장 공간과 설정을 확인해주세요.');}}
function recordResult(){if(mode==='quest'||state.status==='playing'||mode==='score'||mode==='journey')return;const p=readProgress(),record={score:state.score,moves:config.moves-state.moves,won:state.status==='won',stars:starsFor(state)};
 if(mode==='daily'){const old=p.daily[dailyDate];p.daily[dailyDate]={...record,score:Math.max(Number(old?.score)||0,record.score),won:!!old?.won||record.won,stars:Math.max(recordStars(old?.won?old:null,config.id),record.stars),moves:record.won?Math.min(old?.won?(Number(old.moves)||Infinity):Infinity,record.moves):old?.won?old.moves:record.moves};const keys=Object.keys(p.daily).sort().slice(-90);p.daily=Object.fromEntries(keys.map(k=>[k,p.daily[k]]));}
 else if(state.status==='won'){const old=p.stages[config.id];p.stages[config.id]={score:Math.max(Number(old?.score)||0,record.score),moves:Math.min(Number(old?.moves)||Infinity,record.moves),stars:Math.max(recordStars(old,config.id),record.stars)};}
 try{localStorage.setItem(PROGRESS,JSON.stringify(p));window.dispatchEvent(new Event('teum-progress'));}catch{$('puzzle-save-status').setAttribute('data-error','');$('puzzle-save-status').textContent=msg('결과를 저장하지 못했어요. 현재 화면의 공유 버튼으로 결과를 복사할 수 있어요.');}
}
function routeConfig(){const [route,query='']=location.hash.slice(1).split('?');if(route!=='challenge')return null;const params=new URLSearchParams(query),date=params.get('daily');if(params.has('quest')){
 const id=Number(params.get('quest'));
 if(!questIds.includes(id)){navigateTo('#home');return null;}
 const slot=readQuest(id);
 if(slot.paid&&!slot.run){navigateTo('#home');return null;}
 const retry=params.get('retry')==='1'&&slot.run?.state.status==='lost';
 if(params.has('retry'))history.replaceState(null,'','#challenge?quest='+id);
 return {id,mode:'quest',retry,key:'quest-'+id+'-'+slot.hour,slot};
}
if(params.has('journey')){
 const progress=readJourney().value,request=Number(params.get('journey')),unlocked=unlockedLevel(progress);const id=Number.isInteger(request)&&request>=1&&stageNumber(request)<=stageNumber(unlocked)?request:unlocked;
 const previous=progress.slots[id];
 const retry=params.get('retry')==='1'&&id===request&&previous&&previous.state.status!=='playing';
 if(params.has('retry'))history.replaceState(null,'','#challenge?journey='+id);
 return {id,mode:'journey',retry,previous,date:'',key:'journey-'+id,seed:'score-journey-v1-'+id};}if(params.get('mode')==='score')return {id:1,mode:'score',date:'',key:'score',seed:null,fresh:params.get('round')==='new'};let validDate=false;if(date&&/^\d{4}-\d{2}-\d{2}$/.test(date)){const parsed=new Date(date+'T00:00:00Z');validDate=Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===date;}
 if(validDate)return {id:3,mode:'daily',date,key:'daily-'+date,seed:dailySeed(date)};const requested=Number(params.get('stage'));const id=Number.isInteger(requested)&&requested>=1&&requested<=5?requested:1;return {id,mode:'stage',date:'',key:'stage-'+id,seed:'teum-stage-'+id};}
function stageLinks(){
 if(mode==='quest'||mode==='score'){
  const back=document.createElement('a');
  back.href='#home';
  back.textContent=mode==='score'?msg('← 홈'):msg('퀘스트 목록 →');
  $('puzzle-stages').replaceChildren(back);
  return;
 }
 if(mode==='journey'){$('puzzle-stages').replaceChildren();const a=document.createElement('a');a.href=state.status==='won'?'#journey':stageMapLink(config.id);a.textContent=msg('← 스테이지 지도');$('puzzle-stages').append(a);const label=document.createElement('span');label.className='journey-level-label';label.textContent=chapters[config.chapter].name+' · '+stageNumber(config.id)+' / '+journeyLevels.length;$('puzzle-stages').append(label);return;}const p=readProgress();$('puzzle-stages').replaceChildren();const score=document.createElement('a');score.href='#challenge?mode=score';score.textContent=msg('자유 플레이');if(mode==='score')score.setAttribute('aria-current','page');$('puzzle-stages').append(score);const daily=document.createElement('a');daily.href='#challenge?daily='+dayKey();daily.textContent=msg('오늘의 도전');if(mode==='daily'&&dailyDate===dayKey())daily.setAttribute('aria-current','page');$('puzzle-stages').append(daily);for(const stage of stages){const a=document.createElement('a');a.href='#challenge?stage='+stage.id;a.textContent=(p.stages[stage.id]?'✓ ':'')+String(stage.id).padStart(2,'0');a.setAttribute('aria-label',msg("{0}번 {1}{2}", stage.id, stage.name, p.stages[stage.id]?msg(' 완료'):''));if(mode==='stage'&&stage.id===config.id)a.setAttribute('aria-current','page');$('puzzle-stages').append(a);}}
const learnedTerrain=new Set();
function attackHint(){
 const attack=state.status==='playing'&&forecast(state,config);
 if(!attack)return;
 guide.clear();
 $('puzzle-live').textContent=attack.hint;
}
function paintBoard(board=state.board,ice=state.ice,damage=state.missionCount){
 if(!busy&&helping(state)&&state.status==='playing'){
  const pair=bestHint(state)?.pair||[];
  hints=selected<0?pair:pair.includes(selected)?pair.filter(i=>i!==selected):[];
 }
 const {cols,rows,size}=grid(board.length);
 const weak=damage<config.mission?.target?weakPoints(config,Math.max(0,state.turns.length-(busy?1:0)),damage,state.arena):[];
 const danger=!busy&&state.status==='playing'?forecast(state,config):null;
 const deliveryRows=new Map();
 if(config.delivery)board.forEach((tile,i)=>{
  if(tile.terrain==='gift')deliveryRows.set(i%cols,i);
 });
 const teaching=!busy&&state.status==='playing'&&!state.turns.length&&config.mission?.kind;
 const example=teaching&&!learnedTerrain.has(teaching)?board.findIndex(tile=>tile.terrain===teaching):-1;
 const root=$('puzzle-board'),active=document.activeElement?.dataset?.puzzleIndex;
 root.dataset.cols=cols;
 root.dataset.rows=rows;
 root.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';
 root.parentElement.classList.toggle('tall-puzzle',rows>cols);
 root.classList.toggle('shaped',!!state.revision);
 if(active!==undefined)focusIndex=Number(active);
 if(!movable(board[focusIndex]))focusIndex=board.findIndex(movable);
 root.replaceChildren(...board.map((t,i)=>{
  const b=document.createElement('button');
  b.type='button';
  b.className='puzzle-tile'+(ice[i]?' frosted':'')+(i===selected?' selected':'')+(hints.includes(i)?' hinted':'');
  b.dataset.color=t.color;b.dataset.special=t.special||'';b.dataset.ice=String(ice[i]);b.dataset.puzzleIndex=i;
  decorateTile(b,t,i,config,ice,weak,damage);
  if(deliveryRows.has(i%cols)&&deliveryRows.get(i%cols)<i){
   b.classList.add('gift-path');
   if(i>=size-cols){
    const arrow=b.querySelector('.lane-mark');
    if(arrow){arrow.classList.add('delivery-exit');arrow.textContent='↓';}
    b.setAttribute('aria-description',language==='en'?'Gift exit':'선물 출구');
   }
  }
  if(config.phaseAt&&damage>=config.phaseAt&&weak.includes(i))b.classList.add('phase-weak');
  if(i===example&&teaching!=='boss')b.classList.add('lesson-cell');
  if(danger?.cells.includes(i)){
   b.dataset.danger=['❄','','✦','→'][danger.kind];
   b.setAttribute('aria-description',danger.hint);
  }
  b.disabled=busy||state.status!=='playing'||!movable(t);
  b.tabIndex=i===focusIndex?0:-1;
  b.setAttribute('aria-pressed',String(selected===i));
  const name=[pieces[t.color]?.name,terrainLabels[t.terrain],weak.includes(i)?msg('약점 · 피해 2'):''].filter(Boolean).join(' ');
  b.setAttribute('aria-label',msg("{0}행 {1}열 {2}{3}{4}", (i/cols|0)+1,i%cols+1,name,t.special?', '+specialNames[t.special]:'',ice[i]===2?msg(', 두 겹 얼음'):ice[i]?msg(', 얼음'):''));
  if(hints.length===2&&hints.includes(i)){
   const other=hints[0]===i?hints[1]:hints[0];
   const direction=other-i;
   const label=language==='en'?{1:'right','-1':'left',down:'down',up:'up'}:{1:'오른쪽으로','-1':'왼쪽으로',down:'아래로',up:'위로'};
   const where=label[direction]||label[direction>0?'down':'up'];
   b.setAttribute('aria-label',b.getAttribute('aria-label')+(language==='en'?', swap '+where:', '+where+' 교환'));
   if(direction>0){
    const arrow=document.createElement('span');
    arrow.className='swap-direction';arrow.setAttribute('aria-hidden','true');
    arrow.dataset.axis=direction===1?'row':'column';
    arrow.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M3 12h18M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg>';
    b.append(arrow);
   }
  }
  b.addEventListener('click',()=>choose(i));
  b.addEventListener('keydown',e=>{
   const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key];
   if(!offset)return;
   e.preventDefault();
   for(let next=i+offset;next>=0&&next<size;next+=offset){
    if(Math.abs(offset)===1&&(next/cols|0)!==(i/cols|0))break;
    if(!movable(board[next]))continue;
    focusIndex=next;b.tabIndex=-1;const target=root.children[next];target.tabIndex=0;target.focus();break;
   }
  });
  return b;
 }));
 if(active!==undefined&&!busy&&state.status==='playing')root.children[focusIndex]?.focus({preventScroll:true});
}
function updateGuardianGoal(meter,snapshot,animate){
 const boss=config.mission?.kind==='boss';
 const down=boss&&snapshot.missionCount>=config.mission.target;
 const remaining=down?puzzleObjectives(snapshot,config).find(g=>!g.complete):null;
 const last=remaining?.remaining===1;
 const pulse=last&&!meter.classList.contains('last-target')&&animate;
 meter.classList.toggle('last-target',last);
 meter.classList.toggle('defeated',down);
 meter.classList.toggle('last-guardian',boss&&!down&&snapshot.collected>=config.target&&snapshot.cleared>=config.ice.length);
 if(!down)return;
 meter.classList.remove('enraged','imminent');
 const seal=document.createElement('span');
 seal.textContent=language==='en'?'✓ Guardian':'✓ 수호자';
 meter.replaceChildren(seal);
 if(!remaining)return;
 const target=document.createElement('strong');
 const name=remaining.id==='ice'?(language==='en'?'Ice':'얼음'):pieces[config.color].name;
 target.textContent=language==='en'?name+' × '+remaining.remaining+' left':name+' '+msg('{0}개 더',remaining.remaining);
 meter.append(target);
 if(pulse&&!document.body.classList.contains('gentle')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  target.animate([{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:320});
}
function paintStats(snapshot=state,animate=false){$('puzzle-score').hidden=mode==='score';objectives.update(snapshot,config,{animate,mode,status:state.status,moves:state.moves});updateScoreChase(snapshot.score,scoreBaseline,mode==='score');const mission=$('puzzle-mission');mission.hidden=!config.mission;mission.classList.toggle('guardian-meter',!!config.layout?.boss);
 if(config.mission)mission.textContent=config.mission.kind==='boss'?msg('수호자 체력 {0} / {1}',config.mission.target-snapshot.missionCount,config.mission.target):config.mission.kind==='vine'?msg('남은 덩굴 {0}개',(snapshot.board||state.board).filter(t=>t.terrain==='vine').length):config.mission.label+' '+Math.min(snapshot.missionCount??state.missionCount,config.mission.target)+' / '+config.mission.target;
 if(config.phaseAt){
  const second=snapshot.missionCount>=config.phaseAt;
  mission.textContent=msg('{0}단계 · 수호자 ♥ {1}',second?2:1,config.mission.target-snapshot.missionCount);
  const turn=state.turns.length;
  const imminent=turn<16&&turn%4===3&&arenaKind(config,turn)!==1;
  const active=!!state.arena&&snapshot.missionCount<config.mission.target&&
   (!imminent||state.arena!==2||!!forecast(state,config));
  if(active){
   const label=arenaLabel(config,turn);
   if(label)mission.textContent+=' · '+label;
  }
  mission.classList.toggle('enraged',second);
  mission.style.setProperty('--hp',Math.max(0,100-100*snapshot.missionCount/config.mission.target)+'%');
  mission.classList.toggle('imminent',active&&imminent);
 }else{
  mission.classList.remove('enraged','imminent');
  if(config.delivery)mission.textContent=snapshot.cleared<config.ice.length?msg('1단계 · 얼음을 모두 깨세요'):msg('2단계 · 선물 배달 {0}/{1}',snapshot.missionCount,config.mission.target);
 }
 updateGuardianGoal(mission,snapshot,animate);
 if(mode==='score'){$('puzzle-target-icon').textContent=msg('이번 점수 · 시작 전 최고 ')+scoreBaseline.toLocaleString(formatLocale);$('puzzle-collected').textContent=snapshot.score.toLocaleString(formatLocale)+msg('점');$('puzzle-ice-wrap').hidden=true;$('puzzle-goals').style.gridTemplateColumns='1fr auto';$('puzzle-moves').textContent=state.moves;$('puzzle-score').textContent=snapshot.score+msg('점');$('puzzle-goal-fill').style.width=(20-state.moves)*5+'%';return;}$('puzzle-collected').textContent=`${Math.min(snapshot.collected,config.target)} / ${config.target}`;$('puzzle-target-icon').innerHTML=pieceArt(config.color)+pieces[config.color].name;$('puzzle-ice').textContent=`${snapshot.cleared} / ${config.ice.length}`;$('puzzle-ice-wrap').hidden=!config.ice.length;$('puzzle-goals').style.gridTemplateColumns=config.ice.length?'1fr 1fr auto':'1fr auto';$('puzzle-moves').textContent=state.moves;$('puzzle-score').textContent=snapshot.score+msg('점');$('puzzle-goal-fill').style.width=Math.min(100,snapshot.collected/config.target*100)+'%';}
// The portrait stays above the board. Do not wait for optional art in the turn loop.
let cheer;
function clearCheer(){
 if(!cheer)return;
 releaseAvatar(cheer);
 cheer.remove();
 cheer=null;
}
function react(frame){
 if(!(frame.bossDown||frame.combination||frame.combo===5)||cheer&&!frame.bossDown||
  document.body.matches('.gentle,.game-focused')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const board=$('puzzle-board').getBoundingClientRect();
 if(board.top<76||document.hidden)return;
 clearCheer();
 const el=cheer=document.createElement('span');
 el.className='player-cheer'+(frame.bossDown?' boss':'');
 el.setAttribute('aria-hidden','true');
 el.style.top='8px';
 el.style.left=Math.max(6,board.left+4)+'px';
 $('challenge').append(el);
 const done=()=>{if(cheer===el)clearCheer();};
 setTimeout(done,1450);
 renderAvatar(el,{...readAvatar().value,face:'sparkle'},{decorative:true,framing:'portrait',mini:true,
  onReady:()=>{el.classList.add('arrive');el.addEventListener('animationend',done,{once:true});}});
}
window.addEventListener('hashchange',clearCheer);
window.addEventListener('pagehide',clearCheer);
let newClear=false,firstShoes=false,previousBest=null;
function recordedStarGain(before,after,id){
 if(!before)return 0;
 return Math.max(0,(after.records[id]?.stars||0)-(before.records[id]?.stars||0));
}
function offersFor(value){
 const choices=chapterOffers({kind:mode,state},value);
 const wanted=regularId(value.collection?.wish);
 const at=choices.findIndex(i=>i.id===wanted);
 if(at>0)choices.unshift(...choices.splice(at,1));
 return choices;
}
function resultPlayer(){
 const el=$('result-player');
 const show=mode==='journey'&&['won','lost'].includes(state?.status)&&document.body.dataset.view==='challenge'&&!document.body.classList.contains('game-focused');
 el.hidden=!show;
 el.classList.toggle('victory',show&&state.status==='won');
 const stage=el.parentElement;
 stage.querySelector('.prize-caption')?.remove();
 stage.querySelector('.runway-trim')?.remove();
 stage.style.removeProperty('--look-dye');
 if(!show){releaseAvatar(el);return;}
 const value=readAvatar().value;
 if(state.status==='won'){
  const look=outfitEffect(value.equipped);
  const region=chapters[journeyLevels[state.level-1].chapter];
  const trim=runwayTrim(look?.full?look.edition:region.id,look?.full?look.color:region.color);
  trim.classList.add('final-weave');
  stage.style.setProperty('--look-dye',trim.style.color||'var(--region-tone,#a35564)');
  stage.append(trim);
 }
 // Try on a single piece on intermediate wins. This preview never writes
 // equipment or consumes the choice of which cut to receive.
 const options={decorative:true,mini:true,pose:state.status==='won'?'victory':'idle'};
 if(state.status==='won'&&mode==='journey'){
  const prizes=offersFor(value);
  const sample=!prizes.length&&window.runway&&config.chapter>0&&!isJourneyChapterEnd(config.id)?
   nextOutfit(readJourney().value,config.id,value):null;
  if(prizes.length||sample){
   const patch={};
   const preview=sample?activeItem(sample.item,value):prizes[0];
   patch[preview.slot]=preview.id;
   if(config.mission?.kind==='boss'){
    for(const item of prizes)patch[item.slot]??=item.id;
   }
   options.outfit={...value.equipped,...patch};
   const caption=document.createElement('span');
   caption.className='prize-caption';
   caption.dataset.preview=preview.id;
   caption.textContent=sample?(language==='en'?'Try-on preview':'다음 옷 미리보기'):(language==='en'?'Reward preview':'보상 미리보기');
   stage.append(caption);
  }
 }
 renderAvatar(el,{...value,face:state.status==='won'?'sparkle':'calm'},options);
}
window.addEventListener('hashchange',()=>{if(document.body.dataset.view!=='challenge')resultPlayer();});
window.addEventListener('teum-avatar-art-ready',e=>{if(!e.detail?.target)resultPlayer();});
window.addEventListener('teum-local-day',resultPlayer);
window.addEventListener('teum-avatar-changed',()=>{
 if(mode==='score'&&state?.status==='won'&&document.body.dataset.view==='challenge')result();
});
function result(){
 finale.updateSummary(state);
 $('round-cover')?.remove();
 const seal=$('chapter-seal'),prize=$('result-prize');
 seal.hidden=true;prize.hidden=true;prize.removeAttribute('aria-label');
 resultPlayer();$('stage-unlock').hidden=true;$('puzzle-reopen-result').hidden=state.status==='playing';if(mode==='quest'){questResult(state,questCompletedAt,finale,questSaved);return;}
 if(mode==='journey'){
  const done=state.status!=='playing';
  $('puzzle-result').hidden=!done;
  if(!done)return;
  const won=state.status==='won',progress=readJourney().value,record=progress.records[config.id];
  const id=nextJourneyLevel(config.id),canContinue=won&&id&&stageNumber(unlockedLevel(progress))>=stageNumber(id);
  $('puzzle-result-title').textContent=won?(!id&&journeyLevels.every(l=>progress.records[l.id])?msg('모든 스테이지 클리어!'):isJourneyChapterEnd(config.id)?msg('지역 클리어!'):msg('스테이지 {0} 클리어!',stageNumber(config.id))):msg('다시 도전해 볼까요?');
  finale.setStars(won?'★'.repeat(starsFor(state))+'☆'.repeat(3-starsFor(state)):msg('다시 도전할 수 있어요'),msg('별 {0}개',starsFor(state)));
  $('puzzle-best').textContent=record?msg('★ {0} / 3 · 내 최고 {1}점',record.stars,record.score.toLocaleString(formatLocale)):'';
  $('puzzle-result-copy').textContent=won&&state.assisted?msg('힌트 도움 · 이번 판은 별 2개까지'):'';
  if(won&&record){
   const chapter=chapters[config.chapter],end=isJourneyChapterEnd(config.id);
   $('puzzle-result').style.setProperty('--region-tone',chapter.color);
   outfitLink(prize,progress,end&&id?id:config.id);
   const {value:wallet,writable}=readAvatar();
   if(!prize.hidden)dressSample(prize,wallet);
   if(window.runway){
    const en=language==='en';
    const score=$('round-score');
    const objective=resultGap(progress,config.id,previousBest);
    if(objective){
     const {metric,gap}=objective;
     const record=document.createElement('small');
     record.textContent=!gap?(en?'Goal reached!':'목표 달성!'):
      metric==='score'?(en?'':'목표까지 ')+gap.toLocaleString(formatLocale)+(en?' pts to go':'점'):
      metric==='moves'?(en?'Cut '+gap+' moves':gap+'수 더 단축'):
      (en?'Need ★':'목표까지 ★')+gap;
     score.append(record);
    }else if(previousBest){
     const gain=starsFor(state)-previousBest.stars;
     const savedMoves=previousBest.moves-state.turns.length;
     const points=state.score-previousBest.score;
     const improvement=gain>0?(en?'Region stars +':'지역 별 +')+gain:
      savedMoves>0?(en?savedMoves+' fewer moves':savedMoves+'수 단축'):
      points>0?(en?'Best +':'최고점 +')+points.toLocaleString(formatLocale):'';
     if(improvement){
      const record=document.createElement('small');
      record.textContent=improvement;
      score.append(record);
     }
    }
    if(config.chapter===0){
     const copy=$('puzzle-result-copy');
     copy.textContent=en?'Star buttons are tiles. Region stars add up your best ratings per stage. Trade star tokens separately.':
      '별 단추는 조각, 지역 별은 단계별 최고 별점의 합이에요. 별 토큰은 교환에 써요.';
    }
    const ready=writable?offersFor(wallet):[];
    if(!prize.hidden)prize.href+='&fromStage='+config.id;
    const summary=$('puzzle-result').querySelector('.round-details summary');
    const shoe=firstShoes&&ready.find(item=>item.reward==='shoe');
    if(shoe){
     const choose=quickChoice(shoe,config.id);
     choose.className='first-shoes';
     choose.textContent=language==='en'?'Choose my shoes ›':'내 신발 고르기 ›';
     $('puzzle-result').querySelector('.round-main').after(choose);
    }
    if(end){
     // Five one-star finishes can unlock the shoes and first cover together.
     // Keep the extra shortcut in details so the summary never grows taller.
     const cover=document.createElement('button');
     cover.id=shoe?'round-cover':'round-choose';
     cover.type='button';
     cover.textContent=language==='en'?'Make my cover ›':'내 화보 만들기 ›';
     cover.setAttribute('aria-haspopup','dialog');
     cover.onclick=async()=>{
      const region=chapter.id;
      try{
       const {openAlbum}=await import('./solo-studio.mjs');
       if(cover.isConnected&&cover.closest('dialog[open]'))openAlbum(region);
      }catch{
       cover.textContent=language==='en'?'Retry cover ›':'화보 다시 열기 ›';
      }
     };
     if(shoe){
      summary.parentElement.querySelector('.round-more').prepend(cover);
      summary.textContent=language==='en'?'Cover & rewards · '+ready.length:'화보와 보상 · '+ready.length+'개';
     }else{
      summary.parentElement.before(cover);
      if(ready.length)summary.textContent=language==='en'?'Choose rewards · '+ready.length:'보상 선택 · '+ready.length+'개';
     }
    }else if(ready.length===1){
     if(!shoe)summary.parentElement.before(quickChoice(ready[0],config.id));
     summary.textContent=ready[0].name+(language==='en'?' · Claim details':' · 받기 안내');
    }else if(ready.length){
     if(!shoe)summary.parentElement.before(quickChoice(ready[0],config.id));
     summary.textContent=language==='en'?'Choose rewards · '+ready.length:'보상 선택 · '+ready.length+'개';
    }
    else if(!prize.hidden){
     const goal=nextOutfit(progress,config.id,wallet);
     finale.showProgress(goal,config.chapter===0&&goal?.item.reward==='shoe');
    }
   }
   if(end){
    const total=chapter.levelIds.reduce((sum,n)=>sum+(progress.records[n]?.stars||0),0);
    seal.textContent='✦  '+chapter.name+'   ·   ★ '+total+'/'+chapter.levelIds.length*3+'  ✦';
    seal.style.setProperty('--chapter',chapter.color);
    seal.hidden=false;
   }
  }
  const next=$('puzzle-next');
  next.hidden=false;
  next.href=canContinue?stageEntry(progress,id).href:'#journey';
  next.textContent=canContinue?msg('스테이지 {0} 시작 →',stageNumber(id)):msg('스테이지 지도 →');
  if(window.runway&&canContinue){
   const eta=stageEstimate(id,stageEntry(progress,id).remaining);
   next.textContent=(language==='en'?'Stage ':'스테이지 ')+stageNumber(id)+' · '+eta+' →';
  }
  if(canContinue&&newClear&&isJourneyChapterEnd(config.id)){
   const unlock=$('stage-unlock');
   unlock.hidden=false;
   unlock.textContent='✦ '+msg('{0} 열림',chapters[journeyLevels[id-1].chapter].name);
  }
  return;
 }
 if(mode==='score'){const done=state.status!=='playing';$('puzzle-result').hidden=!done;if(!done)return;const best=readScore().value.best;$('puzzle-result-title').textContent=state.score>scoreBaseline?msg('내 최고 기록을 넘었어요!'):msg('자유 플레이, 이번 기록');finale.setStars('',msg('점수 모드는 별 평가 없음'));$('puzzle-best').textContent=msg('내 최고 ')+Math.max(best,state.score).toLocaleString(formatLocale)+msg('점 · 다른 사람과 비교하지 않는 개인 기록');$('puzzle-result-copy').textContent='✦ '+freeBadge(readAvatar().value)+' · '+state.score.toLocaleString(formatLocale)+msg('점 · 20번 이동 · 최고 ')+Math.max(0,...state.turns)+msg('연쇄')+(scoreBaseline?msg(' · 시작 전 최고 ')+scoreBaseline.toLocaleString(formatLocale)+msg('점'):msg(' · 첫 점수 도전'));$('puzzle-next').hidden=false;$('puzzle-next').href='#challenge?mode=score';$('puzzle-next').textContent=msg('다음 자유 플레이 →');return;}const finished=state.status!=='playing';$('puzzle-result').hidden=!finished;if(!finished)return;const win=state.status==='won',stars=starsFor(state);finale.setStars(win?'★'.repeat(stars)+'☆'.repeat(3-stars):msg('다음 한 수를 찾아봐요'),win?msg("이번 판 별 {0}개 / 3개", stars):msg('미완료'));const p=readProgress(),best=mode==='daily'?p.daily[dailyDate]:p.stages[config.id];$('puzzle-best').textContent=best?(mode==='daily'?msg('이 날짜 내 기록'):msg('이 스테이지 내 기록'))+msg(" · 최고 {0}점", Number(best.score)||0)+(best.won||mode==='stage'?msg(" · 최소 {0}번 이동", best.moves):''):msg('첫 기록에 도전 중이에요.');$('puzzle-result-title').textContent=win?msg('한 정거장, 가뿐하게 통과!'):msg('이번엔 여기까지. 한 번 더?');$('puzzle-result-copy').textContent=msg("{0}점 · {1}번 이동 · 최고 {2}연쇄. {3}", state.score.toLocaleString(formatLocale), config.moves-state.moves, Math.max(0,...state.turns), win?msg('잘 맞는 한 수를 찾았어요.'):msg('같은 시작 보드로 다른 수를 찾아보세요.'));const next=$('puzzle-next');next.hidden=!win;next.href=mode==='stage'?(config.id<5?'#challenge?stage='+nextJourneyLevel(config.id):'#challenge?daily='+dayKey()):'#challenge?stage=1';next.textContent=mode==='stage'?(config.id<5?msg('다음 정거장 →'):msg('오늘의 도전으로 →')):msg('스테이지 도전하기 →');}
function restartNotice(){$('puzzle-restart-notice').hidden=!restartBackup||restartBackup.key!==key;}
function render(){
 if(mode==='quest'&&state.status==='playing'&&!questCompletedAt)$('puzzle-title').dataset.payout='+'+config.points+' P';
 else delete $('puzzle-title').dataset.payout;
 stageDrape($('challenge'),mode==='journey'?chapters[config.chapter].id:mode==='score'?'meteor':'glass-garden',!!config.phaseAt);
 const hint=$('puzzle-hint');
 const limited=hintCounts(state);
 const warning=limited&&!state.assisted&&state.hintTurn!==undefined&&state.hintTurn!==state.turns.length;
 hint.classList.toggle('hint-cost',!!(warning||state.assisted));
 hint.title=hint.textContent=warning||state.assisted?(language==='en'?'Hint · max ★2':'힌트 · 최대 ★2'):msg('힌트');
 if(limited)$('puzzle-subtitle').textContent=[config.subtitle,state.arena?arenaTip(config,state.turns.length):'',msg('★3 · 절반 이상 남기기, 힌트 한 수까지')].filter(Boolean).join(' · ');
 const questWon=mode==='quest'&&state.status==='won';
 $('puzzle-retry').hidden=$('puzzle-restart').hidden=questWon;
 $('puzzle-share').hidden=mode==='quest';
 drag?.cancel();$('puzzle-result').toggleAttribute('data-cleared',state.status==='won'&&mode==='journey');objectives.result(state,config);$('puzzle-result-undo').hidden=busy||state.status!=='lost'||!undoState;const recoverable=state.status==='lost'&&!!undoState;$('puzzle-next').classList.toggle('primary',state.status==='won');$('puzzle-next').classList.toggle('secondary',state.status!=='won');$('puzzle-retry').classList.toggle('primary',state.status==='lost'&&!recoverable);$('puzzle-retry').classList.toggle('secondary',state.status!=='lost'||recoverable);$('puzzle-new-round').hidden=mode!=='score';restartNotice();paintBoard();paintStats();stageLinks();result();
 if(state.status==='lost'){
  $('puzzle-result-title').textContent=failureTitle(state,config);
  finale.setStars('', '');
  $('puzzle-share').hidden=true;
 }
 offerHelp(state,config,requestRestart);
 if(window.runway&&state.status==='lost')arrangeRetry(state,undoState,config);
 if(window.runway&&state.status==='lost'&&mode==='journey'&&$('puzzle-retry').parentElement.classList.contains('guided-retry')){
  const goals=puzzleObjectives(state,config).filter(goal=>!goal.complete);
  if(goals.length===1&&goals[0].id==='collection'){
   const title=$('puzzle-result-title'),remaining=goals[0].remaining;
   if(language!=='en')title.textContent=pieces[config.color].name+' '+remaining+'개만 더 모으면 돼요';
   title.insertAdjacentHTML('afterbegin',pieceArt(config.color));
  }
 }
 if(state.status==='won')refreshAvatarBadges();$('puzzle-hint').disabled=busy||state.status!=='playing';$('puzzle-undo').disabled=busy||state.status==='won'||!undoState;guide.update(state,selected);}
function initialize(force=false,freshScore=false){newClear=firstShoes=false;previousBest=null;drag?.cancel();guide.clear();const route=routeConfig();
const wallet=route&&readAvatar().value;
 stitchGoal($('puzzle-board').parentElement,route?.mode==='journey'?nextOutfit(readJourney().value,route.id,wallet):null,wallet);
if(route)fx.setLook(outfitEffect(wallet.equipped));
if(route?.mode==='journey'&&route.retry){
 force=true;
 restartBackup=null;
 if(route.previous.state.status==='lost')restartBackup={key:route.key,state:route.previous.state,undo:route.previous.undo};
}
if(route?.fresh&&!window.runway?.pendingScore?.()){history.replaceState(null,'','#challenge?mode=score');if(readScore().value.run?.state.status==='won'){force=true;freshScore=true;}}if(!route){if(busy){generation++;setBusy(false);fx.clear();}return;}if(route.mode!=='quest'&&route.mode!=='journey'&&!force&&route.key===key&&state){if(busy){generation++;setBusy(false);fx.clear();}render();void syncAvatarReward({kind:mode,state,date:dailyDate},'puzzle-avatar-reward');return;}if(route.key!==key&&!(route.mode==='journey'&&route.retry))restartBackup=null;finale.dismiss();objectives.reset();fx.clear();generation++;setBusy(false);selected=-1;hints=[];focusIndex=0;key=route.key;mode=route.mode;dailyDate=route.date;
 if(mode==='quest'){
  const {slot,id}=route;
  config=questConfig(id,slot.hour);
  const run=slot.run;
  questCompletedAt=slot.completedAt;
  questSaved=true;
  if(route.retry){
   restartBackup={key,state:run.state,undo:run.undo};
   force=true;
  }
  if(force&&run?.state.status!=='won'){
   state=run?createQuestPuzzle(id,slot.hour,run.state.variant):newQuestBoard(id,slot.hour);
   undoState=null;
  }else{
   state=run?.state??newQuestBoard(id,slot.hour);
   undoState=run?.undo??null;
   restartBackup=run?.restart?{key,...run.restart}:null;
  }
  $('puzzle-title').textContent=msg('퀘스트 {0}',id);
  $('puzzle-subtitle').textContent=msg('완료 보상 +{0} P · 시간 제한 없음',config.points);

  $('puzzle-share-copy').hidden=true;
  $('puzzle-share-status').textContent='';
  $('puzzle-live').textContent=run&&!force?(state.status==='playing'?(state.moves<=3?'':msg('이전에 하던 판을 이어서 열었어요.')):msg('저장된 결과를 다시 열었어요.')):
   config.mission?msg('번개·폭탄·무지개를 옆 조각과 바꿔 발동해보세요.'):
   config.ice.length?msg('목표 조각을 모으고, 얼음이 있는 자리에서 매치해 주세요.'):msg('같은 조각 3개를 이어봐요. 매치가 안 되면 이동은 그대로!');
  render();
  if(!run||force&&state.status!=='won')storeRun();
  else{
   $('puzzle-save-status').textContent=msg('이 퀘스트는 완료할 때까지 이 브라우저에 남아요.');
   void syncAvatarReward({kind:mode,state,completedAt:questCompletedAt},'puzzle-avatar-reward');
  }
  return;
 }
 config=mode==='journey'?journeyLevels[route.id-1]:mode==='score'?{...stages[0],name:msg('자유 플레이'),moves:20}:stages[route.id-1];const scoreSaved=mode==='score'?readScore().value:null;const seed=mode==='score'?(!freshScore&&(state?.mode==='score'?state.seed:scoreSaved.run?.state.seed)||globalThis.runway?.seed||'score-'+crypto.randomUUID()):route.seed;scoreBaseline=mode==='score'?(force?scoreSaved.best:!freshScore&&scoreSaved.run?.state.seed===seed?scoreSaved.run.baseline:scoreSaved.best):0;const profile=!freshScore?(state?.mode==='score'&&state.seed===seed?state:scoreSaved?.run?.state.seed===seed?scoreSaved.run.state:null):null;state=mode==='journey'?createCampaignPuzzle(route.id):mode==='score'?createScorePuzzle(seed,profile?profile.feel||false:'free-v2'):createPuzzle(route.id,seed);undoState=null;let restored=false;if(!force){const slot=mode==='journey'?readJourney().value.slots[route.id]:mode==='score'?scoreSaved.run:readRuns().vault.slots[key];if(slot&&(mode==='journey'?slot.state.level===route.id:slot.state.seed===seed&&slot.state.stage===route.id)){state=slot.state;undoState=slot.undo||null;restartBackup=slot.restart?{key,state:slot.restart.state,undo:slot.restart.undo||null}:null;restored=true;}}
 if(mode==='journey'){
  config=configFor(state);
  if(!restored&&force)state.replaying=true;
  if(helping(state))useHint(state,true);
  markAttempt(state,helping(state));
 }
 $('puzzle-title').textContent=mode==='journey'?msg('스테이지 {0}',stageNumber(config.id)):mode==='score'?msg('자유 플레이'):mode==='daily'?msg('오늘의 도전 · 얼음 정류장'):`${String(config.id).padStart(2,'0')} / ${config.name}`;$('puzzle-subtitle').textContent=mode==='journey'?(config.layout?config.subtitle:chapters[config.chapter].name):mode==='score'?(state.feel?msg('20수 완주 · 실패 없이 매판 +40~80 P'):msg('20번 교환 · 저장된 이전 규칙의 판 · 시간 제한 없음')):mode==='daily'?msg("{0} · 같은 시작 보드와 채움 순서 · 재도전 가능", dailyDate):config.subtitle+msg(' · 시간 제한 없이 천천히');$('puzzle-share-copy').hidden=true;$('puzzle-share-status').textContent='';$('puzzle-live').textContent=restored?(state.status==='playing'?(state.moves<=3?'':msg('이전에 하던 판을 이어서 열었어요.')):msg('저장된 결과를 다시 열었어요.')):config.ice.length?msg('목표 조각을 모으고, 얼음이 있는 자리에서 매치해 주세요.'):msg('같은 조각 3개를 이어봐요. 매치가 안 되면 이동은 그대로!');if(mode==='journey'&&(!state.turns.length||config.delivery&&state.status==='playing')){
  const tip=openingTip(state,config);
  if(tip)$('puzzle-live').textContent=tip;
 }
 render();attackHint();storeRun();if(state.status!=='playing'){recordResult();result();}}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function requestRestart(){if(mode==='score'&&window.runway?.pendingScore?.())return;if(mode==='quest'&&state.status==='won')return;if(state?.turns.length)restartBackup={key,state,undo:undoState};initialize(true);if(restartBackup)$('puzzle-live').textContent=msg('새 판을 열었어요. 위의 다시 시작 취소 버튼으로 이전 판을 복원할 수 있어요.');}
$('puzzle-cancel-restart').addEventListener('click',()=>{if(!restartBackup||restartBackup.key!==key)return;fx.clear();generation++;setBusy(false);state=restartBackup.state;
 if(mode==='journey'){
  config=configFor(state);
  $('puzzle-subtitle').textContent=config.layout?config.subtitle:chapters[config.chapter].name;
 }
 undoState=restartBackup.undo||null;restartBackup=null;selected=-1;hints=[];storeRun();render();if(state.status!=='playing'){recordResult();result();}else $('puzzle-board').children[focusIndex]?.focus({preventScroll:true});$('puzzle-live').textContent=msg('다시 시작을 취소하고 방금 전 판으로 돌아왔어요.');attackHint();});
function describeSelection(i){const descriptions={row:msg('가로 번개: 옆 조각과 바꾸면 한 행을 지워요.'),col:msg('세로 번개: 옆 조각과 바꾸면 한 열을 지워요.'),bomb:msg('주변 폭탄: 3×3 범위를 지워요. 다른 특수 조각과 합쳐보세요.'),rainbow:msg('무지개 구슬: 옆 일반 조각의 색을 모두 지워요. 특수 조각과 바꾸면 더 강해져요.')};const type=state.board[i]?.special;if(type)$('puzzle-live').textContent=descriptions[type];}
function setBusy(value){
 busy=value;
 const board=$('puzzle-board');
 if(value)board.setAttribute('aria-busy','true');
 else board.removeAttribute('aria-busy');
}
async function choose(i) {
 if (busy || state.status !== 'playing'||!movable(state.board[i])) return;
 const hadHints=hints.length>0;
 hints = [];
 if (selected < 0 || selected === i || !adjacent(selected,i,state.board.length)) {
  const previous=selected;
  selected = selected === i ? -1 : i;
  if (selected >= 0) describeSelection(i);
  // Explicit and assisted hints also change arrows and accessible labels.
  // An ordinary tap only needs the two selection states and the tutorial.
  if(hadHints||helping(state)){render();return;}
  drag?.cancel();
  const cells=$('puzzle-board').children;
  for(const index of [previous,selected]){
   if(index<0)continue;
   cells[index].classList.toggle('selected',index===selected);
   cells[index].setAttribute('aria-pressed',String(index===selected));
  }
  const active=document.activeElement?.dataset?.puzzleIndex;
  if(active!==undefined&&Number(active)!==focusIndex){
   cells[focusIndex].tabIndex=-1;
   focusIndex=Number(active);
   cells[focusIndex].tabIndex=0;
  }
  guide.update(state,selected);
  return;
 }
 const first = selected;
 selected = -1;
 const turn = applyMove(state, first, i);
 // Timestamp the winning move, before animation, persistence or wallet locks.
 if (mode === 'quest' && turn.state.status === 'won') questCompletedAt = Date.now();
 guide.clear();
 fx.clear();
 const restoreFocus = document.activeElement?.dataset?.puzzleIndex !== undefined;
 focusIndex = i;
 const token = generation;
 setBusy(true);
 for (const tile of $('puzzle-board').children) tile.disabled = true;
 $('puzzle-hint').disabled = true;
 $('puzzle-undo').disabled = true;
 if (!turn.valid) {
  $('puzzle-live').textContent = msg('매치가 없어요. 남은 이동은 그대로!');
  await fx.swap(first, i, false);
  if (token !== generation) return;
  setBusy(false);
  render();
  if (restoreFocus && document.activeElement === document.body) {
   $('puzzle-board').children[focusIndex]?.focus({preventScroll: true});
  }
  return;
 }

 guide.used(state,first,i,turn.state);
 guide.moved();
 if(config.mission&&turn.state.missionCount>state.missionCount)learnedTerrain.add(config.mission.kind);
 undoState = state;
 restartBackup = null;
 state = turn.state;
 const beforeWin=mode==='journey'&&state.status==='won'?readJourney().value:null;
 newClear=!!beforeWin&&!beforeWin.records[config.id];
 previousBest=beforeWin?.records[config.id]||null;
 firstShoes=!!beforeWin&&config.chapter===0&&!milestones(chapters[0].id,beforeWin).shoe;
 storeRun(beforeWin);
 if(beforeWin){
  const wallet=readAvatar().value;
  stitchGoal($('puzzle-board').parentElement,nextOutfit(readJourney().value,config.id,wallet),wallet);
 }
 if(newClear)rememberStop(config.id);
 if(['journey','score','quest'].includes(mode)){
  window.dispatchEvent(new CustomEvent('teum-played-turn',{detail:{
   first:state.turns.length===1,quest:state.quest,retry:!!state.replaying,
   mode,level:state.level,status:state.status,chain:state.turns.at(-1),points:state.score-undoState.score
  }}));
 }
 if (state.status !== 'playing'){trackResult(state);recordResult();}
 restartNotice();
 fx.impact(state.moves,state.status==='won');
 await fx.swap(first, i);
 const quiet=()=>document.hidden||document.body.classList.contains('gentle')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 let previous = undoState;
 for (const frame of cascadeFrames(turn.frames,quiet())) {
  if (token !== generation) return;
  const {hold}=cascadeTiming(frame);
  if(!quiet()){
   paintBoard(frame.board, frame.ice,frame.missionCount);
   // Drop origins only match the very next board. Between sampled beats,
   // let the chain accent carry the cut rather than animating a false path.
   if(previous.combo===frame.combo-1){
    await fx.drop(previous);
    if(token!==generation)return;
   }
   await fx.anticipate(frame);
   if (token !== generation) return;
   paintStats(frame,true);
   const tiles=$('puzzle-board').children;
   for(const index of frame.clear){
    const tile=tiles[index];
    tile.classList.add('clearing');
    if(hold<120)tile.style.animationDuration=hold+'ms';
   }
  }
  fx.frame(frame, previous);
  react(frame);
  previous = frame;
  $('puzzle-live').textContent = frame.combo > 1 ? msg("{0}연쇄!", frame.combo) :
   frame.combination || (frame.created ? msg('특수 조각이 생겼어요!') : frame.fired ? msg('특수 조각 발동!') : msg('매치 성공!'));
  if(!quiet())await pause(hold);
 }
 if (token !== generation) return;
 if(!quiet()){
  paintBoard();
  await fx.drop(previous);
  if (token !== generation) return;
 }

 if(state.status==='lost'&&!quiet()){
  objectives.spotlight(state,config);
  await pause(620);
  if(token!==generation)return;
 }
 if(mode==='journey'&&state.status==='won'){
  await fx.encore(state.moves,starsFor(state));
  if(token!==generation)return;
 }
 setBusy(false);
 render();
 if (state.status === 'playing') {
  if(!turn.reshuffled&&!document.body.classList.contains('gentle')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   for(const cell of turn.frames.at(-1).affected||[])$('puzzle-board').children[cell].animate(
    [{boxShadow:'inset 0 0 0 3px #ffe5a0',filter:'brightness(1.6)'},{filter:'brightness(1)'}],{duration:650});
  if (restoreFocus && document.body.dataset.view === 'challenge' &&
      [document.body, document.documentElement].includes(document.activeElement)) {
   $('puzzle-board').children[focusIndex]?.focus({preventScroll: true});
  }
  const phaseChange=config.phaseAt&&undoState.missionCount<config.phaseAt&&state.missionCount>=config.phaseAt;
  const giftDrop=config.delivery&&undoState.cleared<config.ice.length&&state.cleared===config.ice.length;
  if(phaseChange||giftDrop)fx.phase();
  const defeated=config.phaseAt&&undoState.missionCount<config.mission.target&&state.missionCount>=config.mission.target;
  const shortage=config.target-state.collected;
  const delivery=deliveryNote(state,config);
  $('puzzle-live').textContent = delivery?delivery:defeated&&shortage>0?
   (language==='en'?'Guardian down! '+pieces[config.color].name+' × '+shortage+' left':
    '수호자 격파! '+pieces[config.color].name+' '+shortage+'개 남음'):phaseChange?
   (language==='en'?'Break boxes and hit the outlined weak spots':'상자를 깨고 테두리가 빛나는 약점을 노려요'):
   giftDrop?
   (language==='en'?'Clear below each gift toward ↓':'선물 아래 조각을 지워 ↓ 출구로 보내요'):turn.reshuffled ? msg('가능한 매치가 없어 새 배치로 바꿨어요. 남은 이동은 그대로!') :
   turn.frames.at(-1).blocked?(language==='en'?'Attack blocked!':'공격 방어 성공!'):
   turn.frames.length > 1 ? msg("{0}연쇄!", turn.frames.length) : '';
  if(!phaseChange&&!giftDrop&&!defeated)attackHint();
  return;
 }

 const won = state.status === 'won';
 if (won) fx.win(mode === 'score' ? msg('20번 교환 완료') : msg('클리어!'));
 $('puzzle-live').textContent = mode === 'score' ? msg('자유 플레이를 마쳤어요.') : won ? msg('목표 달성!') : msg('이동을 모두 썼어요.');
 if(!won&&mode==='journey'&&window.runway&&state.swaps?.length){
  const {swaps,score,level,seed}=state;
  fetch('/api/loss',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
   body:JSON.stringify({owner:runway.owner,kind:mode,run:crypto.randomUUID(),state:{swaps,score,level,seed,...attemptData(state)}})}).catch(()=>{});
 }
 finale.open(won);
 if(won&&mode==='journey'){
  const gained=recordedStarGain(beforeWin,readJourney().value,config.id);
  finale.flyStars(gained);
  fx.chime(starsFor(state),newClear);
 }
 window.dispatchEvent(new CustomEvent('teum-game-finished', {detail: {score: state.score,mode,level:config.id,quest:state.quest,won}}));
}
drag=createPuzzleDrag($('puzzle-board'),{canPlay:()=>document.body.dataset.view==='challenge'&&!document.hidden&&!busy&&state?.status==='playing',onTap:choose,onSwap:(first,second)=>{if(!movable(state.board[first])||!movable(state.board[second]))return;selected=first;void choose(second);}});
function undoLastMove(fromResult=false){if(busy||state.status==='won'||!undoState)return;finale.dismiss();objectives.reset();generation++;if(state.hintTurn!==undefined)undoState.hintTurn=state.hintTurn;if(state.assisted)undoState.assisted=true;Object.assign(undoState,attemptData(state));state=undoState;undoState=null;selected=-1;hints=[];storeRun();render();if(document.body.dataset.view==='challenge'){if(fromResult)$('puzzle-board').scrollIntoView({block:'center',behavior:'instant'});$('puzzle-board').children[focusIndex]?.focus({preventScroll:true});}$('puzzle-live').textContent=fromResult&&config.layout?.belt?
 (language==='en'?'One move left · Arrow row shifts right →':'마지막 한 수 · 화살표 줄은 오른쪽으로 한 칸 →'):
 msg('한 수 전으로 돌아왔어요. 조각·얼음·점수·이동이 함께 복원됩니다.');attackHint();}
$('puzzle-undo').addEventListener('click',()=>undoLastMove());
$('puzzle-result-undo').addEventListener('click',()=>undoLastMove(true));
$('puzzle-restart').addEventListener('click',requestRestart);$('puzzle-retry').addEventListener('click',()=>{
 if(window.runway&&mode==='journey')stopHelping(state);
 requestRestart();$('puzzle-board').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});$('puzzle-hint').addEventListener('click',()=>{if(busy||state.status!=='playing')return;const suggestion=bestHint(state);
 if(suggestion&&hintCounts(state)){useHint(state);markAttempt(state);storeRun();}
 hints=suggestion?.pair||[];selected=-1;render();
 $('puzzle-live').textContent=(hintCounts(state)?(state.assisted?msg('힌트 도움 · 이번 판은 별 2개까지'):msg('다음 수부터 힌트를 쓰면 최대 ★2'))+' · ':'')+objectiveHint(state,suggestion);});
async function newScoreRound(){
 if(window.runway?.pendingScore?.())return;
 if(mode!=='score')return;
 const round=state;
 if(state.status==='playing'&&state.turns.length&&!await confirmAction(msg('진행 중인 판 대신 새 판을 시작할까요?'),language==='en'?'New board':'새 판 시작'))return;
 if(mode!=='score'||state!==round)return;
 $('puzzle-new-round').dispatchEvent(new Event('teum-score-start'));
 restartBackup=null;initialize(true,true);
 $('puzzle-board').scrollIntoView({block:'center',behavior:'instant'});
}
$('puzzle-new-round').addEventListener('click',newScoreRound);
$('puzzle-next').addEventListener('click',e=>{if(mode==='score'){e.preventDefault();newScoreRound();}});
$('puzzle-share').addEventListener('click',()=>{if(mode==='score'){const url=new URL(location.href);url.hash='challenge?mode=score';shareResult({title:msg('런웨이팝 자유 플레이'),text:msg('런웨이팝 · 자유 플레이\n')+state.score+msg('점 · ')+(20-state.moves)+msg('번 이동 · 최고 ')+Math.max(0,...state.turns)+msg('연쇄\n나만의 새로운 판으로 도전해보세요.'),url:url.href,container:$('puzzle-share-copy'),status:$('puzzle-share-status')});return;}const url=new URL(location.href);url.hash=mode==='journey'?'challenge?journey='+config.id:mode==='daily'?'challenge?daily='+dailyDate:'challenge?stage='+config.id;const text=msg("런웨이팝 · {0}\n{1} · {2}점 · {3}번 이동{4}\n{5}\n같은 퍼즐에 도전해볼래요?", mode==='daily'?dailyDate+msg(' 오늘의 도전'):mode==='journey'?msg('스테이지 {0}',stageNumber(config.id)):config.name, state.status==='won'?msg('🎉 통과'):msg('🍊 다시 도전'), state.score, config.moves-state.moves, state.status==='won'?' · '+'★'.repeat(starsFor(state)):'', state.turns.map(n=>n>1?'🟧':'🟩').join(''));shareResult({title:msg('런웨이팝 퍼즐'),text,url:url.href,container:$('puzzle-share-copy'),status:$('puzzle-share-status')});});
window.addEventListener('teum-game-restored',()=>{
 // The profile owns the restore dialog. Discard the hidden board, including
 // its seed, so a later free-play visit reads the newly restored slot.
 generation++;setBusy(false);key='';state=null;restartBackup=null;undoState=null;
 questCompletedAt=null;selected=-1;hints=[];drag?.cancel();fx.clear();
});
window.addEventListener('hashchange',()=>initialize());initialize();
