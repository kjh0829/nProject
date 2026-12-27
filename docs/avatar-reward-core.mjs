import {gameReceipt} from './game-receipt.mjs';
import {validLab} from './puzzle-lab.mjs';

// Synchronous compatibility API for the archived lab and its fixtures.
export function avatarGameReceipt(game){
 if(game?.kind!=='lab')return gameReceipt(game);
 const s=game.state;
 return s?.status==='won'&&validLab(s)&&s.moves===0&&s.bonusDone?
  {id:'lab:'+s.seed,kind:'lab',amount:50}:null;
}
