import {assets} from './forge-assets.js';
import {HEROES} from './defs/heroes.js';


export const CLSCOL={'Воїн':'#ff6b4a','Мисливець':'#7bd34a','Дух':'#58e0b0','Чаклун':'#a98bff','Звір':'#ff9d3a'};
export const COSTCOL={1:'#9aa4b2',2:'#58c46a',3:'#4c8dff',4:'#c76bff',5:'#ffd23f'};
// Archived prototype definitions remain available for migration/validation, never for the pool.
export const LEGACY_TYPES={
 bogatyr:{n:'Богатир',cls:['Воїн'],cost:1,hp:700,atk:48,rng:1.3,as:.9,spd:1.8,mana:70,skin:'#e8b88a',shirt:'#b23a2e',pants:'#4a3a2a',ab:'Удар щитом',abd:'б’є по площі навколо себе й оглушує ворогів'},
 strilets:{n:'Стрілець',cls:['Мисливець'],cost:1,hp:430,atk:42,rng:4.2,as:.85,spd:1.6,mana:60,skin:'#e8b88a',shirt:'#3f7d3a',pants:'#6a4d2e',ab:'Рій стріл',abd:'випускає три потужні стріли по цілі'},
 domovyk:{n:'Домовик',cls:['Воїн','Дух'],cost:2,hp:650,atk:32,rng:1.3,as:.8,spd:1.6,mana:60,skin:'#d9a37a',shirt:'#8b5a2b',pants:'#5a3b1e',ab:'Хатній оберіг',abd:'золотий щит поглинає шкоду'},
 mavka:{n:'Мавка',cls:['Дух'],cost:2,hp:420,atk:30,rng:3.2,as:.8,spd:1.7,mana:55,skin:'#e6b99b',shirt:'#1e4630',pants:'#5d9a2e',ab:'Лісове цілення',abd:'метелики-духи летять до союзників поруч і зцілюють їх'},
 vovkulaka:{n:'Вовкулака',cls:['Звір','Мисливець'],cost:2,hp:520,atk:58,rng:1.3,as:1.1,spd:2.4,mana:50,skin:'#8a8d96',shirt:'#6f727b',pants:'#4a4c55',ab:'Стрибок вовка',abd:'стрибає на найдальшого ворога й кусає до крові'},
 vodyanyk:{n:'Водяник',cls:['Дух','Чаклун'],cost:3,hp:560,atk:40,rng:2.8,as:.8,spd:1.6,mana:65,skin:'#4fa89a',shirt:'#2c6e8f',pants:'#214f6b',ab:'Водяна хвиля',abd:'відкидає й шкодить ворогам навколо цілі'},
 volkhv:{n:'Волхв',cls:['Чаклун'],cost:3,hp:440,atk:45,rng:3.6,as:.75,spd:1.6,mana:70,skin:'#e8b88a',shirt:'#e9e4d0',pants:'#2c3f8f',ab:'Грім Перуна',abd:'три удари блискавки по ворогах'},
 zmey:{n:'Змій Горинич',cls:['Звір','Чаклун'],cost:4,hp:950,atk:62,rng:3.2,as:.7,spd:1.5,mana:80,skin:'#4a9a52',shirt:'#3d8a45',pants:'#2e6b36',ab:'Вогняне дихання',abd:'випалює все полум’ям перед собою'}
};
// The GDD amendment supersedes the older draft slots 14–16.
const retiredNames=['Братик Іванко','Сестриця Оленка','Гуси-лебеді'];
const normalize=name=>String(name||'').normalize('NFC').toLocaleLowerCase('uk').replace(/[’ʼ`]/g,"'").replace(/[–—]/g,'-').replace(/\s+/g,' ').trim();
const approvedNames=new Set(Object.values(HEROES).map(h=>normalize(h.n)));
for(const name of retiredNames)approvedNames.delete(normalize(name));
for(const name of ['Їжачок-хитрячок','Сорока-білобока','Курочка Ряба'])approvedNames.add(normalize(name));
export const isBibleHero=name=>approvedNames.has(normalize(name));
const retiredIds=new Set(['bogatyr','strilets','vodyanyk','volkhv']);
export const TYPES=Object.fromEntries(Object.entries(LEGACY_TYPES).filter(([id,t])=>!retiredIds.has(id)&&isBibleHero(t.n)));
// Imported stats are provisional values from Forge exports, not approved GDD balance.
const nativeSkills=new Set(['vovkulaka','zmey','bull','fox','mavka','magpie','crayfish','hedgehog','goats','masha','domovyk','ivasyk','mouse','hare','frog','kolobok','ramrider','sirko','duckhealer','kotsky','ryaba','greywolf']);
for(const [id,{meta:m}] of Object.entries(assets)){
 if(retiredIds.has(id)||!isBibleHero(m.name)){console.warn('Forge asset not in active Bible; excluded from pool:',id,m.name);continue;}
 const cls=m.class.split(' / ');for(const c of cls)if(!CLSCOL[c])CLSCOL[c]='#b8a47a';
 TYPES[id]={n:m.name,cls,cost:m.price,hp:m.hp[0],atk:m.atk[0],hpStars:m.hp,atkStars:m.atk,rng:m.range,as:m.as,spd:m.move,mana:m.mana,skin:m.colors[0],shirt:m.colors[1],pants:m.colors[2],ab:m.q,abd:m.qt,forge:true,melee:m.role==='melee'||m.role==='assassin',origin:m.origin,passive:m.p,passiveText:m.pt,qReady:nativeSkills.has(id)};
 // Domovyk retains legacy combat scaling exactly; Forge is a presentation migration.
 if(id==='domovyk'){const old=LEGACY_TYPES.domovyk;for(const k of ['hp','atk','rng','as','spd','mana','cost','cls'])TYPES[id][k]=old[k];delete TYPES[id].hpStars;delete TYPES[id].atkStars;}
}
export const KEYS=Object.keys(TYPES);
export const stats=(u,m=1)=>({hp:Math.round((u.T.hpStars?.[u.star-1]??u.T.hp*Math.pow(1.8,u.star-1))*m),atk:Math.round((u.T.atkStars?.[u.star-1]??u.T.atk*Math.pow(1.65,u.star-1))*m)});
export const sellValue=u=>u.T.cost*(u.star===1?1:u.star===2?3:9);
export const synCalc=list=>{const sets={};for(const u of list)for(const c of u.T.cls)(sets[c]||(sets[c]=new Set())).add(u.key);
  const res={};for(const c in sets){const n=sets[c].size;res[c]={n,lvl:n>=3?2:n>=2?1:0};}return res;};
export function modsFrom(res,u){
  const m={hp:1,atk:1,aspd:1,mana:1,spell:1};
  for(const c of u.T.cls){const l=(res[c]&&res[c].lvl)||0;if(!l)continue;const k=l-1;
    if(c==='Воїн')m.hp*=[1.25,1.6][k];else if(c==='Мисливець')m.aspd*=[1.25,1.55][k];
    else if(c==='Дух')m.mana*=[1.4,1.9][k];else if(c==='Чаклун')m.spell*=[1.3,1.7][k];else if(c==='Звір')m.atk*=[1.2,1.45][k];else if(c==='Отруювач'||c==='Отруйник')m.poison=true;}
  return m;
}
export const SYNDESC={'Воїн':'+здоров’я','Мисливець':'+швидкість атаки','Дух':'+мана','Чаклун':'+сила заклять','Звір':'+шкода'};
