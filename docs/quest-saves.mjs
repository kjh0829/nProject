import {allowSave} from './backup-guard.mjs';
import {applyMove, bestHint, createQuestPuzzle, validSnapshot} from './puzzle-core.mjs';
import {questHour, validHour, validClear, questIds} from './quest-data.mjs';
import {readAvatar} from './avatar-store.mjs';

export const questKey = id => 'teum-quest-v1-' + id;

// Only simulate a route when the player first opens this board. The chosen
// variant is saved, so a later change to hint scoring won't alter a retry.
export function newQuestBoard(id, hour) {
  for (let variant = 0; variant < 32; variant++) {
    const initial = createQuestPuzzle(id, hour, variant);
    let s = initial;
    while (s.status === 'playing') s = applyMove(s, ...bestHint(s).pair).state;
    if (s.status === 'won' && s.turns.length >= id + 1) return initial;
  }
  return createQuestPuzzle(id, hour, 32);
}

function validRun(run, id, hour, allowRestart = true) {
  if (!run) return false;
  const {state, undo, restart} = run;
  const matches = s => s?.mode === 'quest' && s.quest === id && s.hour === hour &&
    s.seed === state.seed && validSnapshot(s);
  if (!matches(state)) return false;
  if (undo && (!matches(undo) || undo.status !== 'playing' || undo.moves !== state.moves + 1)) return false;
  if (restart && !(allowRestart && !state.turns.length && restart.state?.turns?.length &&
    restart.state.status !== 'won' && matches(restart.state) && validRun(restart, id, hour, false))) return false;
  return true;
}

export function parseQuest(raw, id) {
  const slot = JSON.parse(raw);
  if (slot?.id !== id || !validHour(slot.hour) ||
    (slot.run !== null && !validRun(slot.run, id, slot.hour)) ||
    (slot.run?.state.status === 'won' ? !validClear(slot.hour, slot.completedAt) : slot.completedAt !== null)) {
    throw Error('Invalid quest slot');
  }
  return slot;
}

const fresh = (id, hour) => ({id, hour, run:null, completedAt:null});

// Assign all three on first visit. A cleared quest rolls forward exactly once,
// even when the player comes back days later. Unplayed slots never expire.
export function readQuest(id, time = Date.now(), storage) {
  if (!questIds.includes(id)) throw Error('Invalid quest id');
  const key = questKey(id);
  const fallback = fresh(id, questHour(time));
  try {
    storage ??= globalThis.localStorage;
    const raw = storage.getItem(key);
    const wallet = readAvatar(storage);
    const receipt = wallet.value.claims['quest:' + id];
    const previous = raw === null ? null : parseQuest(raw, id);
    let slot = previous ?? fallback;
    if (receipt && (raw === null || slot.hour <= questHour(receipt.completedAt))) {
      const next = questHour(receipt.completedAt) + 1;
      if (questHour(time) >= next) slot = fresh(id, next);
      else if (raw === null || slot.hour !== receipt.hour || !slot.completedAt) {
        // Never replay a paid board if its separate puzzle data is missing.
        return {...fresh(id, receipt.hour), completedAt:receipt.completedAt, paid:true, writable:false};
      }
    }
    if (slot !== previous) {
      if (!allowSave(storage)) return {...fallback, paid:false, writable:false};
      storage.setItem(key, JSON.stringify(slot));
      globalThis.window?.dispatchEvent(new Event('teum-quest-saved'));
    }
    return {...slot, paid:!!receipt && receipt.hour === slot.hour, writable:wallet.writable};
  } catch {
    return {...fallback, paid:false, writable:false};
  }
}

export function saveQuest(run, completedAt, storage) {
  try {
    storage ??= globalThis.localStorage;
    const {quest:id, hour} = run.state;
    if (!questIds.includes(id)) return false;
    const key = questKey(id);
    const old = parseQuest(storage.getItem(key), id);
    if (old.hour !== hour || old.completedAt !== null ||
      (old.run && old.run.state.seed !== run.state.seed)) return false;
    const raw = JSON.stringify({id, hour, run, completedAt});
    parseQuest(raw, id);
    if (!allowSave(storage)) return false;
    storage.setItem(key, raw);
    globalThis.window?.dispatchEvent(new Event('teum-quest-saved'));
    return true;
  } catch { return false; }
}
