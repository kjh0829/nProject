import {rewardKey} from './journey-play.mjs';
import {salePrice,collectionOf} from './collection-core.mjs';
import {targetFor} from './debut.mjs';
import {chosenPiece} from './outfit-choices.mjs';
import {activeItem,catalog} from './wardrobe-core.mjs';
import {journeyLevels,chapters} from './campaign.mjs';
import {readJourney} from './journey-saves.mjs';
import {prizeLabels,milestones} from './stage-prizes.mjs';
import {recalledPreview,recalledBox} from './earn.mjs';
import {replayReceipt} from './replay-goals.mjs';
import {boxReturnLabel,previewReturnLabel,resultMissions} from './result-missions.mjs';
import {language,msg, formatLocale} from './locale.mjs';
import {claimAvatarGame,readAvatar} from './avatar-store.mjs';
import {avatarBalance} from './avatar-core.mjs';
import {owns,itemById} from './avatar-data.mjs';
import {isFor} from './menswear.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v20';

const epochs = new Map();
// A fast server can confirm the reward before the final board animation
// finishes. Reapply only this round’s summary after the result card resets.
let affordableSummary;
function announceWish(){
  if(affordableSummary)affordableSummary.label.textContent=affordableSummary.text;
}

export function refreshAvatarBadges() {
  const {value,writable} = readAvatar();
  for (const target of document.querySelectorAll('[data-avatar-mini]')) {
    if (target.closest('[hidden]')) {
      releaseAvatar(target);
      continue;
    }
    renderAvatar(target, value, {decorative:true, framing:'portrait'});
  }
  for (const container of document.querySelectorAll('.avatar-reward-offers')) paintOffers(container, value);
  for (const badge of document.querySelectorAll('[data-avatar-balance]')) {
    badge.textContent = writable ? avatarBalance(value).toLocaleString(formatLocale) + ' P' : msg('저장 확인');
  }
}

// Check the exact wearable first. A themed cut shares its regular price and
// ownership, but the fitting-room link must keep the cut the player chose.
export function suggestedItems(value) {
  const balance=avatarBalance(value);
  const available=item=>item&&isFor(item,value.body)&&!item.box&&!item.reward&&
    !owns(value.owned,item.id)&&salePrice(item)!==null&&salePrice(item)<=balance;
  const target=targetFor(value);
  const ids=target?Object.values(target.outfit):[collectionOf(value).wish];
  const suggestions=ids.map(itemById).filter(available).slice(0,3);
  if(suggestions.length===3)return suggestions;
  const affordable=catalog.filter(available);
  for (const slot of ['top', 'bottom', 'hat', 'shoes', 'hair', 'accessory']) {
    if (suggestions.some(item => item.slot === slot)) continue;
    const item = affordable.find(item => item.slot === slot);
    if (item) suggestions.push(item);
    if (suggestions.length === 3) break;
  }
  return suggestions;
}

export function chapterOffers(game,value){
  if(game.kind!=='journey')return [];
  const level=journeyLevels[game.state.level-1];
  const progress=readJourney().value;
  if(!level||!progress.records[level.id])return [];
  const chapter=chapters[level.chapter],ready=milestones(chapter.id,progress);
  return Object.keys(prizeLabels(chapter)).reverse()
    .filter(key=>ready[key]).map(key=>activeItem(itemById(chapter.id+'-'+key),value))
    .filter(item=>item&&!chosenPiece(value,item));
}

function offerLocation(item){
  return '#avatar?item='+item.id+(item.reward?'&choose=1':'');
}

// Use the same chooser and return-to-stage route as the full details. This
// shortcut never claims an item, selects a model, or changes the wallet.
export function quickChoice(item,level){
  const link=document.createElement('a');
  link.id='round-choose';
  link.href=offerLocation(item)+'&fromStage='+level;
  const labels=language==='en'?{shoes:'Choose shoes',top:'Choose a top',bottom:'Choose bottoms'}:
    {shoes:'신발 고르기',top:'상의 고르기',bottom:'하의 고르기'};
  link.textContent=labels[item.slot]+' ›';
  link.setAttribute('aria-label',labels[item.slot]+' · '+item.name);
  return link;
}

function offerCard(item) {
  const link = document.createElement('a');
  link.className = 'avatar-reward-offer';
  link.href=offerLocation(item);
  link.dataset.rewardItem = item.id;
  const art = document.createElement('span');
  art.className = 'avatar-reward-art';
  const name = document.createElement('strong');
  name.textContent = item.name;
  const price = document.createElement('small');
  price.textContent = item.reward?(language==='en'?'Choose reward':'보상 선택'):salePrice(item).toLocaleString(formatLocale) + ' P';
  link.append(art, name, price);
  return link;
}

function paintOffers(container, value) {
  if (container.closest('[hidden]')) return;
  for (const link of container.children) {
    const item = itemById(link.dataset.rewardItem);
    renderAvatar(link.firstElementChild, value, {
      decorative:true, framing:'slot', focusSlot:item.slot,
      outfit:{...value.equipped, [item.slot]:item.id}
    });
  }
}

export async function syncAvatarReward(game, containerId, beforeWin=null) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const stars=container.closest('#puzzle-result')?.querySelector('#puzzle-stars');
  if(stars)delete stars.dataset.points;
  const epoch = (epochs.get(containerId) || 0) + 1;
  epochs.set(containerId, epoch);
  container.closest('#puzzle-result')?.querySelector('.result-mission')?.remove();
  affordableSummary=null;
  if (game.state?.status !== 'won') {
    if(window.runway)for(const id of ['puzzle-next','puzzle-retry','puzzle-new-round'])document.getElementById(id)?.removeAttribute('aria-disabled');
    container.hidden = true;
    return;
  }
  const key=rewardKey(game.kind,game.state);
  const display=document.getElementById('round-payment');
  const update=result=>{
    if(epochs.get(containerId)!==epoch||!display)return;
    const en=language==='en';
    const pending=result?.reason==='pending';
    display.textContent=!result?(en?'Saving…':'지급 확인 중'):
      pending?(result.volatile?(en?'Stay on this page':'연결까지 화면 유지'):(en?'Auto-retry':'자동 지급 대기')):
      !result.ok?(en?'Check reward':'보상 확인 필요'):
      result.duplicate?(en?'Already paid':'이미 지급됨'):'+'+result.receipt.amount+' P';
    display.dataset.status=pending?'pending':result?.ok?'paid':'check';
    if(result?.replayCredit){
      const credit=document.createElement('small');
      credit.textContent=en?'Mission +1':'완주 미션 +1';
      display.append(credit);
    }
    if(game.kind==='journey')replayReceipt(display,game.state,result);
    if(result?.ok)resultMissions(display.closest('.round-sheet[open]')?.querySelector('.result-dismiss'));
    const box=result?.ok&&recalledBox();
    if(box){
      const back=document.createElement('a');
      back.className='round-box-return';
      back.href=box.href;
      back.textContent=boxReturnLabel(box);
      back.setAttribute('aria-label',box.item.name+' · '+(en?'Back to box':'상자로 돌아가기'));
      display.append(back);
    }
    if(game.kind==='score'){
      const waiting=!result||pending;
      for(const id of ['puzzle-next','puzzle-retry','puzzle-new-round']){
        const control=document.getElementById(id);
        if(waiting)control.setAttribute('aria-disabled','true');else control.removeAttribute('aria-disabled');
      }
    }
  };
  update();
  const result = await claimAvatarGame(game);
  update(result);
  if (epochs.get(containerId) !== epoch) return;
  container.hidden = result.reason === 'ineligible';
  if (container.hidden) return;

  // A replay may show the original receipt. Announce points on a fresh grant only.
  if(stars&&game.kind==='journey'&&result.ok&&!result.duplicate){
    stars.dataset.points='+'+result.receipt.amount.toLocaleString(formatLocale)+' P';
  }
  const title = document.createElement('strong');
  title.textContent = result.ok
    ? result.replayCredit ? (language==='en'?'Personal best · Counts once per stage this week':'기록 경신 · 이번 주 이 판의 완주 미션 인정')
    : result.duplicate ? msg('이미 받은 꾸미기 보상') : msg('꾸미기 포인트 +{0} P', result.receipt.amount)
    : msg('꾸미기 보상을 저장하지 못했어요');
  const shop = document.createElement('a');
  shop.href = '#avatar?view=shop';
  shop.textContent = msg('상점 열기 →');

  const header = document.createElement('div');
  header.className = 'avatar-reward-header';
  header.append(title, shop);
  container.replaceChildren(header);
  // Keep the immediately playable next stage above optional purchases.
  // A late payment response must not move a visible try-on link below the fold.
  const prize=document.querySelector('#result-prize:not(.round-main *)');
  if(game.kind==='journey'&&prize)container.before(prize);
  if (!result.ok) {
    const notice = document.createElement('p');
    if(result.reason==='pending'){
      title.textContent=language==='en'?'Pending reward':'보상 지급 대기 중';
      notice.textContent=language==='en'?'Retrying automatically when connected.':'연결이 복구되면 자동으로 다시 요청해요.';
      const done=event=>{
        if(event.detail.key!==key)return;
        window.removeEventListener('runway-reward',done);
        if(epochs.get(containerId)!==epoch)return;
        const paid=event.detail.result;
        update(paid);
        title.textContent=paid.ok?(language==='en'?'Reward saved':'보상 지급 완료'):(language==='en'?'Check reward':'보상 확인 필요');
        notice.remove();
        if(paid.ok)showOffers(game,container,prize,title,stars,paid,beforeWin);
      };
      window.addEventListener('runway-reward',done);
    }else notice.textContent = msg('결과를 다시 열면 보상 저장을 다시 시도해요.');
    container.append(notice);
    return;
  }
  showOffers(game,container,prize,title,stars,result,beforeWin);
}

function showOffers(game,container,prize,title,stars,result,beforeWin){
  const {value,writable} = readAvatar();
  if(stars?.dataset.points&&writable){
    const balance=document.createElement('span');balance.dataset.avatarBalance='';
    balance.textContent=avatarBalance(value).toLocaleString(formatLocale)+' P';
    title.replaceChildren(language==='en'?'Balance ':'보유 포인트 ',balance);
  }
  const box=recalledBox();
  const preview=box?null:recalledPreview(value);
  if(box){
    const back=document.createElement('a');
    back.className='return-look';
    back.href=box.href;
    back.textContent=box.item.name+(language==='en'?' · Back to box ›':' · 상자로 돌아가기 ›');
    container.append(back);
  }
  if(preview){
    const back=document.createElement('a');
    back.className='return-look';
    back.href='#avatar?resume=1';
    back.textContent=previewReturnLabel(preview);
    container.append(back);
  }
  const prizes=writable?chapterOffers(game,value):[];
  const items = prizes.length ? prizes : writable ? suggestedItems(value) : [];
  if(window.runway&&game.kind==='journey'&&!prizes.length&&result.ok&&!result.duplicate){
    const wish=items.find(it=>it.id===collectionOf(value).wish);
    const amount=avatarBalance(value);
    if(wish&&salePrice(wish)>amount-result.receipt.amount){
      const label=container.closest('#puzzle-result')?.querySelector('.round-details summary');
      if(label){
        affordableSummary={label,text:wish.name+(language==='en'?' · Affordable now':' · 지금 구매 가능')};
        announceWish();
      }
    }
  }
  if (!items.length) return;

  const caption = document.createElement('p');
  if(prizes.length){
    if(prize)container.after(prize);
    caption.className='stage-prize-count';
    caption.textContent=language==='en'?'Choose a women’s or men’s piece · '+prizes.length:'여성복·남성복 중 선택 · '+prizes.length+'개';
  }else caption.textContent=msg('바로 입어보기');
  const offers = document.createElement('div');
  offers.className = 'avatar-reward-offers';
  if(prizes.length>3)offers.classList.add('prize-scroll');
  container.append(caption, offers);
  // Only highlight a newly crossed threshold. Existing unclaimed looks
  // keep their usual links and never earn a second receipt.
  const previous=beforeWin&&prizes.length?milestones(chapters[journeyLevels[game.state.level-1].chapter].id,beforeWin):null;
  const fresh=item=>previous&&previous[item.reward]===false;
  for (const item of [...items].sort((a,b)=>Number(fresh(b))-Number(fresh(a)))) {
    const card=offerCard(item);
    if(window.runway&&game.kind==='journey')card.href+='&fromStage='+game.state.level;
    if(fresh(item)){
      card.classList.add('just-unlocked');
      card.querySelector('small').textContent=language==='en'?'New · Choose':'신규 · 선택';
    }
    offers.append(card);
  }
  paintOffers(offers, value);
}

if (typeof window !== 'undefined') {
  window.addEventListener('teum-game-finished',announceWish);
  window.addEventListener('teum-avatar-changed', refreshAvatarBadges);
  window.addEventListener('hashchange', refreshAvatarBadges);
  window.addEventListener('teum-avatar-art-ready', event => {
    if (!event.detail?.target) refreshAvatarBadges();
  });
  window.addEventListener('storage', event => {
    if (event.key === 'teum-avatar-v1') refreshAvatarBadges();
  });
  refreshAvatarBadges();
}
