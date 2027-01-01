// A fitting is transient. Accept only the appearance the renderer needs, never
// balances, unlocks, equipped items or ownership supplied by a client.
import {validAppearance} from './avatar-data.mjs';
import {validDyes} from './atelier-color.mjs';
import {validAvatar,saveAvatarLook,loadAvatarLook} from './avatar-core.mjs';
import {changeModel,modelOf,currentModel} from './runway-core.mjs';

export function studioAppearance(v){
 return {body:modelOf(v),skin:v.skin,face:v.face,eyeShape:v.eyeShape||'classic',dyes:{...v.dyes},fabric:v.fair?.style||0};
}
// Changing a garment while experimenting must not silently transfer its
// temporary shade to a different piece. Hair and tips form one channel group.
export function previewDyes(base,trial,targets,outfit){
 if(!trial||!targets)return trial??base;
 const dyes={...trial};
 for(const [key,slot] of Object.entries({top:'top',bottom:'bottom',shoes:'shoes',hair:'hair',tips:'hair',fade:'hair'})){
  if(targets[slot]===outfit[slot])continue;
  if(base?.[key]===undefined)delete dyes[key];else dyes[key]=base[key];
 }
 return dyes;
}
export function fittingModel(value,style){
 if(!style||!validAppearance(style)||!style.dyes||!validDyes(style.dyes))return null;
 const {body,skin,face,eyeShape,dyes,fabric}=style;
 const model=changeModel(value,body);
 if(!model.ok||![0,1,2,3].includes(fabric)||fabric&&!(value.fair?.unlocked&(1<<(5+fabric))))return null;
 const v={...model.value,skin,face,eyeShape:eyeShape||'classic',dyes:{...dyes}};
 if(v.fair)v.fair={...v.fair,style:fabric};
 return validAvatar(v)?v:null;
}
// Save the snapshot, leaving the model, its current outfit/dyes and the other
// five looks untouched. A first visit to the other model unlocks only its
// built-in starter pieces, just as the permanent model switch would.
export function saveStudioLook(value,index,name,patch,style){
 const projected=fittingModel(value,style);
 if(!projected)return {ok:false,reason:'invalid',value};
 const result=saveAvatarLook(projected,index,name,patch);
 if(!result.ok)return {...result,value};
 const {looks}=result.value.collection;
 if(modelOf(value)===style.body)return {ok:true,value:{...value,collection:result.value.collection}};
 const original=changeModel(value,style.body).value;
 const next={...value,owned:original.owned,partner:{...currentModel(original),looks},separate:true};
 return validAvatar(next)?{ok:true,value:next}:{ok:false,reason:'invalid',value};
}
export function loadStudioLook(value,index,body){
 const switched=changeModel(value,body);
 if(!switched.ok)return switched;
 const result=loadAvatarLook(switched.value,index);
 if(!result.ok)return {...result,value};
 if(result.value.routine?.trial)result.value.routine={...result.value.routine,trial:false};
 return result;
}
