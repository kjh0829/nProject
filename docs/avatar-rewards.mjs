import {msg, formatLocale} from './locale.mjs';
import {claimAvatarGame,readAvatar} from './avatar-store.mjs';
import {avatarBalance} from './avatar-core.mjs';
import {avatarItems,itemById} from './avatar-data.mjs';
import {collectionOf} from './collection-core.mjs';
import {renderAvatar,releaseAvatar} from './avatar-runtime.mjs?canvas=studio-wrap-v10';

const epochs = new Map();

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

function suggestedItems(value) {
  const affordable = avatarItems.filter(item => !value.owned.includes(item.id) && item.price <= avatarBalance(value));
  const wish = affordable.find(item => item.id === collectionOf(value).wish);
  const suggestions = wish ? [wish] : [];
  for (const slot of ['top', 'bottom', 'hat', 'shoes', 'hair', 'accessory']) {
    if (suggestions.some(item => item.slot === slot)) continue;
    const item = affordable.find(item => item.slot === slot);
    if (item) suggestions.push(item);
    if (suggestions.length === 3) break;
  }
  return suggestions;
}

function offerCard(item) {
  const link = document.createElement('a');
  link.className = 'avatar-reward-offer';
  link.href = '#avatar?item=' + item.id;
  link.dataset.rewardItem = item.id;
  const art = document.createElement('span');
  art.className = 'avatar-reward-art';
  const name = document.createElement('strong');
  name.textContent = item.name;
  const price = document.createElement('small');
  price.textContent = item.price.toLocaleString(formatLocale) + ' P';
  link.append(art, name, price);
  return link;
}

const pendingOffers = new WeakMap();
function paintOffers(container, value) {
  clearTimeout(pendingOffers.get(container));
  if (container.closest('[hidden]')) return;
  // Points and links are immediately available. Only decode thumbnails if
  // the result is still visible after the player has had a chance to exit.
  pendingOffers.set(container, setTimeout(() => {
    if (container.isConnected && !container.closest('[hidden]')) drawOffers(container, value);
  }, 180));
}

function drawOffers(container, value) {
  for (const link of container.children) {
    const item = itemById(link.dataset.rewardItem);
    renderAvatar(link.firstElementChild, value, {
      decorative:true, framing:'slot', focusSlot:item.slot,
      outfit:{...value.equipped, [item.slot]:item.id}
    });
  }
}

export async function syncAvatarReward(game, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const epoch = (epochs.get(containerId) || 0) + 1;
  epochs.set(containerId, epoch);
  if (game.state?.status !== 'won') {
    container.hidden = true;
    return;
  }
  const result = await claimAvatarGame(game);
  if (epochs.get(containerId) !== epoch) return;
  container.hidden = result.reason === 'ineligible';
  if (container.hidden) return;

  const title = document.createElement('strong');
  title.textContent = result.ok
    ? result.duplicate ? msg('이미 받은 꾸미기 보상') : msg('꾸미기 포인트 +{0} P', result.receipt.amount)
    : msg('꾸미기 보상을 저장하지 못했어요');
  const shop = document.createElement('a');
  shop.href = '#avatar?view=wardrobe';
  shop.textContent = msg('상점 열기 →');

  const header = document.createElement('div');
  header.className = 'avatar-reward-header';
  header.append(title, shop);
  container.replaceChildren(header);
  if (!result.ok) {
    const notice = document.createElement('p');
    notice.textContent = msg('결과를 다시 열면 보상 저장을 다시 시도해요.');
    container.append(notice);
    return;
  }
  const {value,writable} = readAvatar();
  const items = writable ? suggestedItems(value) : [];
  if (!items.length) return;

  const caption = document.createElement('p');
  caption.textContent = msg('지금 입어볼 수 있는 의상');
  const offers = document.createElement('div');
  offers.className = 'avatar-reward-offers';
  container.append(caption, offers);
  for (const item of items) offers.append(offerCard(item));
  paintOffers(offers, value);
}

if (typeof window !== 'undefined') {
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
