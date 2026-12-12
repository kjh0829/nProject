import {msg} from './locale.mjs';

export const HOUR = 3600000;
export const questHour = time => Math.floor(time / HOUR);
export const nextHour = time => (questHour(time) + 1) * HOUR;
export const questIds = [1, 2, 3];
export const questPoints = id => [20, 30, 40][id - 1];
export const validHour = hour => Number.isSafeInteger(hour) && hour >= 0 && hour < 2400000000;
export const validClear = (hour, time) => validHour(hour) && Number.isSafeInteger(time) &&
  validHour(questHour(time)) && questHour(time) >= hour;
export const questSeed = (id, hour, variant) => 'quest-v1-' + id + '-' + hour + '-' + variant;

const frost = [[8, 9, 26, 27], [7, 16, 19, 28], [13, 16, 20, 21], [8, 15, 20, 27]];
const names = [msg('조각 모으기'), msg('얼음 깨기'), msg('특수 조각 발동')];
// Derive goals from the original issue hour, never from the clock during play.
export function questConfig(id, hour) {
  if (!questIds.includes(id) || !validHour(hour)) throw Error('Invalid quest');
  const color = (hour + id - 1) % 4;
  const config = {
    id, name:names[id - 1], color, points:questPoints(id),
    target:[10, 12, 16][id - 1] + (Math.floor(hour / 4) % 3) * 2,
    moves:[9, 13, 16][id - 1], ice:id === 2 ? frost[hour % 4] : []
  };
  if (id === 3) config.mission = {kind:'activate', target:3, label:names[2]};
  return config;
}

// One cumulative receipt per slot keeps the wallet bounded, even after years of play.
export function validQuestClaim(key, entry) {
  return questIds.some(id => key === 'quest:' + id && entry.amount === questPoints(id)) &&
    validClear(entry.hour, entry.completedAt) && Number.isSafeInteger(entry.count) &&
    entry.count > 0 && entry.count <= entry.hour + 1;
}
