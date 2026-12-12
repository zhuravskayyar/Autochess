import {fetchJSON} from './forge-baked.js';
// Latest studio bake is generated at Pages deployment; versioned exports remain the local fallback.
export let FORGE_IDS=['bull','crayfish','duckhealer','fox','frog','goats','hare','ivasyk','kolobok','masha','mouse','ramrider','sirko','vovkulaka','zmey'];
export const assets={};
const root=new URL('../assets/forge/',import.meta.url),live=new URL('../assets/forge-live/',import.meta.url);
const get=async (base,path,revision)=>{const url=new URL(path,base);if(revision)url.searchParams.set('v',revision+'-boot13');return fetchJSON(url,path==='catalog.json'?{cache:'no-store'}:{});};
let catalog=null;
try{catalog=await get(live,'catalog.json');}catch{}
export const forgeRevision=catalog?.source||'c95744eb23fe-r3';
if(catalog?.heroes?.length){
 FORGE_IDS=catalog.heroes.map(x=>x.id);
 let done=0;const entries=catalog.heroes.slice();const workers=Array.from({length:Math.min(4,entries.length)},async()=>{while(entries.length){const entry=entries.shift();const a=await get(live,entry.id+'.json',catalog.source);if(!a.model?.parts?.length||!a.idle?.[1]||!entry.meta?.name)throw Error('Некоректна модель '+entry.id);const motionUrl=new URL(entry.id+'.motion.json',live);motionUrl.searchParams.set('v',catalog.source+'-boot13');assets[entry.id]={...a,meta:entry.meta,motionUrl,live:true};globalThis.__cheesBoot?.('Моделі героїв: '+(++done)+' / '+catalog.heroes.length);}});await Promise.all(workers);
}else{
 await Promise.all(FORGE_IDS.map(async id=>{try{const [model,meta]=await Promise.all([get(root,id+'.json'),get(root,id+'.abilities.json')]);assets[id]={model,meta};}catch(e){console.error('Forge import',id,e);}}));
}

// Initial scene needs only idle poses; full original motion is streamed per selected hero.
// A battle cannot start until every participating hero's motion is available.
