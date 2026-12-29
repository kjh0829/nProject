import assert from 'node:assert/strict';
import {itemById,regularId} from '../docs/avatar-data.mjs';
import {closestOwned} from '../docs/garment-match.mjs';

function match(id,owned,body='female'){
 const piece=itemById(id);
 const model={body,equipped:{[piece.slot]:owned[0]}};
 const value={owned:Object.freeze(owned)};
 return closestOwned(value,model,piece)?.id;
}

// Matching the garment takes priority over using the equipped piece.
assert.equal(match('acc-coast',['acc-glasses','acc-bag']),'acc-bag');
assert.equal(match('hat-starlit',['hat-sprout','hat-beret'],'male'),'hat-beret');
assert.equal(match('shoes-blossom',['shoes-red','shoes-lilac']),'shoes-lilac');
// Neither the other model's clothing nor the same purchase is an alternative.
assert.equal(match('rose-silk-top-theme',['rose-silk-top','m-top-coast','acc-bag']),undefined);
assert.equal(match('hair-cocoa',['hair-part','hair-comma']),undefined);
assert.equal(match('m-top-coast',['top-coast','m-top-starlit'],'male')?.startsWith('m-'),true);
assert.equal(match('hat-wizard',[]),undefined);
// Theme variants are included with regular IDs even if not currently worn.
const theme=match('rose-silk-top-theme',['top-coast']);
assert.equal(regularId(theme),'top-coast');
assert.notEqual(theme,regularId(theme));
console.log('PASS garment comparison respects model, ownership, cut and shared unlocks');
