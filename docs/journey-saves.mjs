import {allowSave} from './backup-guard.mjs';
import {tourDesigns as designs} from './journey-designs.mjs';
import {validSnapshot,starsFor,configFor} from './puzzle-core.mjs';
import {journeyLevels as classic} from './journey-data.mjs';
import {journeyLevels,campaignV4,currentLevel,stageNumber} from './campaign.mjs';
export const JOURNEY_KEY='teum-journey-v1';
export const emptyJourney=()=>({version:1,records:{},slots:{}});
const validState=(s,id)=>s?.mode==='journey'&&s.level===id&&validSnapshot(s);
export function validJourneySlot(slot,id){if(!slot||!validState(slot.state,id))return false;const s=slot.state;if(slot.undo!=null&&(!validState(slot.undo,id)||slot.undo.seed!==s.seed||slot.undo.status!=='playing'||slot.undo.moves!==s.moves+1))return false;if(slot.restart!=null&&(s.turns.length||!slot.restart.state?.turns?.length||!validJourneySlot(slot.restart,id)))return false;return true;}
export function readJourney(storage){try{storage??=globalThis.localStorage;const raw=storage.getItem(JOURNEY_KEY);if(raw===null)return {value:emptyJourney(),writable:true};const v=JSON.parse(raw);if(!v||v.version!==1||!v.records||!v.slots||Array.isArray(v.records)||Array.isArray(v.slots))throw Error();for(const [k,r]of Object.entries(v.records))if(!journeyLevels[Number(k)-1]||!Number.isInteger(r.stars)||r.stars<1||r.stars>3||!Number.isInteger(r.score)||r.score<0||!Number.isInteger(r.moves)||r.moves<1||r.moves>Math.max(journeyLevels[k-1].moves,campaignV4[k-1]?.moves||0,designs[k-1]?.moves||0,classic[k-1]?.moves||0))throw Error();for(const [k,s]of Object.entries(v.slots))if(!validJourneySlot(s,Number(k)))throw Error();return {value:v,writable:true};}catch{return {value:emptyJourney(),writable:false};}}
export const unlockedLevel=currentLevel;
export function saveJourney(slot,storage){try{storage??=globalThis.localStorage;const current=readJourney(storage),id=slot.state?.level;if(!allowSave(storage)||!current.writable||!validJourneySlot(slot,id)||stageNumber(id)>stageNumber(unlockedLevel(current.value)))return false;const v=current.value;v.slots[id]=slot;if(slot.state.status==='won'){const s=slot.state,old=v.records[id];v.records[id]={score:Math.max(old?.score||0,s.score),stars:Math.max(old?.stars||0,starsFor(s)),moves:Math.min(old?.moves||Infinity,configFor(s).moves-s.moves)};}storage.setItem(JOURNEY_KEY,JSON.stringify(v));return true;}catch{return false;}}
