import {journeyLevels,stageNumber} from './campaign.mjs';
import {language} from './locale.mjs';
import {currentFair} from './fair-core.mjs';
import {memberNow} from './week-core.mjs';

// Single-attempt bands from the 156-stage rehearsal. Resuming a nearly
// finished board should never suggest starting from the full turn budget.
export function stageEstimate(id,remaining=null){
 const level=journeyLevels[id-1];
 const short=stageNumber(id)<=20||remaining!==null&&remaining<=8;
 const long=level.delivery||level.phaseAt;
 const minutes=short?'1':long?'2~3':'2';
 return language==='en'?'~'+minutes.replace('~','–')+' min':'약 '+minutes+'분';
}

// The two activities roll over at 09:00 KST, independently of check-in.
export function dailyStatus(wallet,now=memberNow()){
 const fair=currentFair(wallet,now);
 const puzzle=fair.daily>0,look=wallet.stamps?.last===fair.day;
 const en=language==='en';
 if(puzzle&&look)return en?'Both done ✓':'퍼즐·코디 완료 ✓';
 if(puzzle)return en?'Puzzle ✓':'오늘의 퍼즐 ✓';
 if(look)return en?'Look ✓':'오늘의 코디 ✓';
 return '';
}
