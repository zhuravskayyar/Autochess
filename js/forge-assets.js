import {prefetchMotion} from './forge-baked.js';
// Latest studio bake is generated at Pages deployment; versioned exports remain the local fallback.
export let FORGE_IDS=['bull','crayfish','duckhealer','fox','frog','goats','hare','ivasyk','kolobok','masha','mouse','ramrider','sirko','vovkulaka','zmey'];
export const assets={};
const root=new URL('../assets/forge/',import.meta.url),live=new URL('../assets/forge-live/',import.meta.url);
const get=async (base,path,revision)=>{const url=new URL(path,base);if(revision)url.searchParams.set('v',revision+'-masha-cat12');const r=await fetch(url,path==='catalog.json'?{cache:'no-store'}:{});if(!r.ok)throw Error(path+': '+r.status);return r.json();};
let catalog=null;
try{catalog=await get(live,'catalog.json');}catch{}
export const forgeRevision=catalog?.source||'c95744eb23fe-r3';
if(catalog?.heroes?.length){
 FORGE_IDS=catalog.heroes.map(x=>x.id);
 await Promise.all(catalog.heroes.map(async entry=>{const a=await get(live,entry.id+'.json',catalog.source);const motionUrl=new URL(entry.id+'.motion.json',live);motionUrl.searchParams.set('v',catalog.source+'-masha-cat12');assets[entry.id]={...a,meta:entry.meta,motionUrl,live:true};}));
}else{
 await Promise.all(FORGE_IDS.map(async id=>{try{const [model,meta]=await Promise.all([get(root,id+'.json'),get(root,id+'.abilities.json')]);assets[id]={model,meta};}catch(e){console.error('Forge import',id,e);}}));
}

// Load motion and VFX before gameplay; never silently start a cast using idle data.
await Promise.all(Object.values(assets).filter(a=>a.live).map(a=>prefetchMotion(a)));
