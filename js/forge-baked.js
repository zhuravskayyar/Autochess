// Decode each hero's compact motion only on demand; instances share read-only animation buffers.
const clips=['idle','walk','attack','cast','hit','stun','knock','jump','victory','death'];
const decode=x=>{if(!x._buffer){const s=atob(x.frames),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);x._buffer=new Int16Array(b.buffer);delete x.frames;}return x._buffer;};
export function prefetchMotion(asset){
 if(!asset?.live)return;
 if(!asset.loading){asset.loading=fetch(asset.motionUrl).then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(a=>{asset.motion=a;}).catch(e=>{asset.loading=null;console.error('Forge motion unavailable',asset.motionUrl,e);});}return asset.loading;
}
export function bakedCharacter(asset){
 prefetchMotion(asset);
 const names=asset.model.joints.map(j=>j.n);
 const ranks=new Map();const parts=star=>{if(!ranks.has(star))ranks.set(star,asset.model.parts.filter(p=>star>=p.st[0]&&star<=p.st[1]));return ranks.get(star);};
 const record=(star,c,variant=0)=>{const tracks=asset.motion?.[star],n=tracks?.attack3?4:3;return tracks?.[c==='attack'?'attack'+(((variant%n)+n)%n):c]||asset.idle[star];};
 const duration=(c,star)=>asset.metrics?.[star]?.durations?.[c==='attack'?'attack0':c]||asset.motion?.[star]?.[c==='attack'?'attack0':c]?.duration||asset.idle[star].duration;
 const sample=({star,clip,time,loop=false,attackVariant=0,actorIndex=null})=>{
  const r=record(star,clip,attackVariant),a=decode(r),span=names.length*12,t=loop?((time%r.duration)+r.duration)%r.duration:Math.max(0,Math.min(time,r.duration)),phase=t/r.duration*(r.n-1),lo=Math.floor(phase),hi=Math.min(r.n-1,lo+1),k=phase-lo;
  const joints=names.map((name,i)=>{const v=[];for(let j=0;j<12;j++){const x=a[lo*span+i*12+j],y=a[hi*span+i*12+j];v.push((x+(y-x)*k)/(j<9?8192:512));}return {name,matrix:[v[0],v[1],v[2],0,v[3],v[4],v[5],0,v[6],v[7],v[8],0,v[9],v[10],v[11],1]};});
  const index=Math.min(r.n-1,Math.round(phase));return {joints,particles:r.vfx?.[index]||[],art:actorIndex===null?r.art?.[index]||[]:r.actorArt?.[actorIndex]?.[index]||[],reference:r.reference||0,events:[]};
 };
 return {clips,parts,duration,sample};
}
