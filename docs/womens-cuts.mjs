// Keep fitting and comparisons independent of the optional Canvas renderer.
// Keys in each table are original receipt IDs, including in the theme table.
const regular={
 'shell-bay-couture':['shell','jacket'],
 'evergreen-couture':['fir','jacket'],
 'lemon-fair-spotlight':['maestro','jacket'],
 'kite-field-spotlight':['kite','tee'],
 'meteor-spotlight':['comet','jacket'],
 'lemon-fair-couture':['sorbet','tee'],
 'rose-gate-couture':['gardenia','jacket'],
 'apple-pier-runway':['pomme','midi-skirt'],
 'lemon-fair-runway':['bermuda-pleats','shorts'],
 'meteor-runway':['orbit','midi-skirt'],
 'kite-field-runway':['windmill','midi-skirt'],
 'rose-gate-runway':['rosette','midi-skirt'],
 'evergreen-runway':['hike','midi-skirt'],
 'cocoa-hill-runway':['cacao','long-skirt'],
 'shell-bay-runway':['tide','midi-skirt'],
 'coral-reef-runway':['coral','midi-skirt'],
 'aurora-skirt':['polar','long-skirt'],
 'aurora-shoe':['zip-ankle','boots']
};
const theme={
 'shell-bay-couture':['pearl-fan','jacket'],
 'lemon-fair-couture':['cascade','tee'],
 'apple-pier-runway':['gathered','midi-skirt'],
 'moon-bridge-runway':['crescent','long-skirt'],
 'lemon-fair-runway':['citrus','midi-skirt'],
 'aurora-runway':['north','long-skirt'],
 'glass-garden-shoe':['dew','boots'],
 'deep-sea-shoe':['scallop','heels'],
 'night-sky-shoe':['constellation','boots'],
 'aurora-shoe':['glacier','boots'],
 'rose-silk-shoe':['satin','heels'],
 'evergreen-shoe':['hiking','boots']
};
export function womensCut(item){
 if(!item||item.body==='male')return;
 const spec=item.regular?theme[item.regular]:regular[item.id];
 if(!Array.isArray(spec))return;
 const [cut,family]=spec;
 return {cut,family};
}
