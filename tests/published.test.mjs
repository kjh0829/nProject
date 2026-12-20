// Published identifiers are also local save keys. Append new groups to this fixture
// after reviewing them. Existing entries require a migration before any change.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {studioItems as avatarItems,mensItems} from '../docs/avatar-data.mjs';
import {themePieces} from '../docs/theme-pieces.mjs';
import {editionItems} from '../docs/editions.mjs';
import {journeyLevels} from '../docs/journey-data.mjs';
import {designs} from '../docs/journey-designs.mjs';
import {createClassicJourneyPuzzle,createJourneyPuzzle} from '../docs/puzzle-core.mjs';
import {createHash} from 'node:crypto';
const hash=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex');
const levels=Object.fromEntries(journeyLevels.map(({id,chapterId,color,target,ice,layout,moves,mission})=>
 [id,hash([chapterId,color,target,ice,layout,moves,mission?.kind,mission?.target,createClassicJourneyPuzzle(id)])]));
const revision2=Object.fromEntries(designs.filter(d=>d.revision===2).map(({id,chapterId,color,target,ice,layout,moves,mission})=>
 [id,hash([chapterId,color,target,ice,layout,moves,mission?.kind,mission?.target,createJourneyPuzzle(id)])]));
const items=Object.fromEntries([...avatarItems,...editionItems,...mensItems,...themePieces].map(i=>
 [i.id,[i.slot,i.price,i.reward||null,i.box?[i.box,i.plate||i.base||i.id,i.trim||null]:i.plate||i.base||null]]));
const actual={levels,items,revision2};
const published=JSON.parse(readFileSync(new URL('published.json',import.meta.url)));
for(const group of Object.keys(actual)){
 for(const [id,expected] of Object.entries(published[group])){
  assert.deepEqual(actual[group][id],expected,'Check compatibility for '+group+' '+id);
 }
 assert.deepEqual(Object.keys(actual[group]).sort(),Object.keys(published[group]).sort(),'Register new '+group+' in published.json');
}
console.log('Published stages, initial boards, clothing IDs and prices PASS');
