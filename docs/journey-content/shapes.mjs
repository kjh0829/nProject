// # is playable, . is sky. Mirror only asymmetric coasts.
export const silhouettes={
 square:'######/######/######/######/######/######',
 pocket:'#####/#####/#####/#####/#####',
 plaza:'#######/#######/#######/#######/#######/#######/#######',
 tower:'######/######/######/######/######/######/######/######',
 jewel:'..###../.#####./#######/#######/#######/.#####./..###..',
 heart:'.##.##./#######/#######/#######/.#####./..###../...#...',
 hourglass:'######/.####./..##../..##../.####./######',
 stairs:'....##/...###/..####/.#####/######/######',
 islands:'######/######/....../######/######/######',
 cross:'..###../..###../#######/#######/#######/..###../..###..',
 ring:'######/######/##..##/##..##/######/######',
 pyramid:'..##../.####./.####./######/######/######',
 gate:'##..##/##..##/######/######/##..##/##..##',
 bridge:'###.###/###.###/#######/#######/#######/###.###/###.###',
 crown:'#..#..#/##.#.##/#######/#######/#######/.#####./.#####.',
 shield:'######/######/######/######/######/.####./.####./..##..',
 lantern:'..##../.####./######/######/######/######/.####./..##..',
 bay:'###.../####../#####./######/######/.#####',
 petals:'.#####./#######/##.#.##/#######/##.#.##/#######/.#####.',
 arch:'.####./######/######/######/######/.####.'
};
export function outline(key,flip=false){
 const lines=silhouettes[key].split('/'),cols=lines[0].length;
 if(lines.some(line=>line.length!==cols))throw Error('Invalid outline '+key);
 const cells=lines.flatMap(line=>flip?[...line].reverse():[...line]);
 return {cols,size:cells.length,gap:cells.flatMap((ch,i)=>ch==='.'?[i]:[])};
}
// One hand-selected sequence per region. Last position must have a 2×2 core.
export const routes=[
 'square pocket arch pyramid square',
 'bay jewel hourglass heart arch',
 'plaza bridge cross ring tower',
 'pocket crown tower petals gate',
 'stairs islands ring jewel lantern',
 'gate pyramid bridge bay square',
 'hourglass shield petals cross tower',
 'stairs tower arch plaza shield',
 'jewel bridge pocket crown gate',
 'islands lantern plaza arch tower',
 'pyramid bay cross shield square',
 'ring heart jewel bridge lantern',
 'arch stairs islands petals shield',
 'bay gate pyramid crown arch',
 'shield cross hourglass jewel tower',
 'arch stairs plaza pyramid lantern',
 'pocket heart arch bay gate',
 'islands bridge jewel ring shield',
 'pyramid cross tower petals square',
 'plaza heart lantern crown arch'
].map(line=>line.split(' '));
