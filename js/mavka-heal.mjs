// Mavka Q contract shared by combat and the native Forge VFX adapter.
export const MAVKA_HEAL_ARRIVAL=1.60;
export const MAVKA_HEAL_REFERENCE=2.2;
export function chooseMavkaHealTarget(caster,allies){
 return allies.filter(o=>o.alive&&!o.banish&&o.team===caster.team&&o.maxhp>0&&o.hp<o.maxhp&&Math.hypot(o.px-caster.px,o.pz-caster.pz)<=2.8+1e-8).sort((a,b)=>a.hp/a.maxhp-b.hp/b.maxhp||(a.id??0)-(b.id??0))[0]||null;
}
export function mapMavkaHealArt(commands,localTarget,cast){
 if(!cast||cast.failed||!cast.target?.alive||cast.target.banish)return [];
 const delta=[localTarget[0],localTarget[1],localTarget[2]-MAVKA_HEAL_REFERENCE];
 const map=(p,scope)=>{const weight=scope==='target'?1:Math.max(0,Math.min(1,(p[2]-.30)/(MAVKA_HEAL_REFERENCE-.30)));return p.map((v,i)=>v+delta[i]*weight);};
 const out=[];
 for(const raw of commands||[]){
  const scope=typeof raw.at(-1)==='string'&&['flight','target','caster'].includes(raw.at(-1))?raw.at(-1):null;
  // Old multi-target bakes are intentionally not played.
  if(!scope||scope==='target'&&!cast.arrived||scope==='flight'&&cast.arrived)continue;
  const o=raw.slice(0,-1);
  if(scope!=='caster'){
   if(o[0]===0)o[5]=map(o[5],scope);
   else if(o[0]===1)o[5]=o[5].map(p=>map(p,scope));
   else if(o[0]===2||o[0]===3)o[6]=map(o[6],scope);
   else continue;
  }
  out.push(o);
 }
 return out;
}
