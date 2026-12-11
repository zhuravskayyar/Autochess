// Immutable snapshot of the exported Character Forge library.
// Source: character-forge@49e98e523bcbf37a942ec9703647ddd66f723ab2, c95744eb23fe-r3.
export const FORGE_IDS=['bull','crayfish','duckhealer','fox','frog','goats','hare','ivasyk','kolobok','masha','mouse','ramrider','sirko','vovkulaka','zmey'];
export const assets={};
const root=new URL('../assets/forge/',import.meta.url);
await Promise.all(FORGE_IDS.map(async id=>{
  const get=async path=>{const r=await fetch(new URL(path,root));if(!r.ok)throw Error(path+': '+r.status);return r.json();};
  try{const [model,meta]=await Promise.all([get(id+'.json'),get(id+'.abilities.json')]);assets[id]={model,meta};}catch(e){console.error('Forge import',id,e);}
}));
