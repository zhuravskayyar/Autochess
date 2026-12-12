// Decode each hero's compact motion only on demand; instances share read-only animation buffers.
const clips=['idle','walk','attack','cast','hit','stun','knock','jump','victory','death'];
const decode=x=>{if(!x._buffer){const s=atob(x.frames),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);x._buffer=new Int16Array(b.buffer);delete x.frames;}return x._buffer;};
export async function fetchJSON(url,options={}){
 let last;for(let attempt=0;attempt<2;attempt++){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
  try{const response=await fetch(url,{...options,signal:controller.signal,cache:attempt?'reload':options.cache||'default'});if(!response.ok)throw Error(response.status+' '+url);return await response.json();}
  catch(e){last=e;}finally{clearTimeout(timer);}
 }throw last;
}
const queue=[];let active=0;
function pump(){while(active<2&&queue.length){const job=queue.shift(),asset=job.asset;active++;
 fetchJSON(asset.motionUrl).then(m=>{if(!m?.[1]?.attack0||!m?.[3]?.cast)throw Error('Incomplete Forge motion '+asset.motionUrl);asset.motion=m;job.resolve(true);}).catch(e=>{asset.loading=null;console.error('Forge motion unavailable',asset.motionUrl,e);job.resolve(false);}).finally(()=>{active--;pump();});
}}
export function prefetchMotion(asset,priority=false){
 if(!asset?.live||asset.motion)return Promise.resolve(true);
 if(asset.loading){if(priority){const i=queue.findIndex(j=>j.asset===asset);if(i>0)queue.unshift(queue.splice(i,1)[0]);}return asset.loading;}
 asset.loading=new Promise(resolve=>{const job={asset,resolve};if(priority)queue.unshift(job);else queue.push(job);});pump();return asset.loading;
}
export function bakedCharacter(asset){
 prefetchMotion(asset);
 const names=asset.model.joints.map(j=>j.n),indexed=names.map((name,i)=>({name,i,matrix:new Array(16)})),actorJoints=Array.from({length:7},(_,i)=>indexed.filter(j=>j.name.startsWith('G'+i)));
 const ranks=new Map();const parts=star=>{if(!ranks.has(star))ranks.set(star,asset.model.parts.filter(p=>star>=p.st[0]&&star<=p.st[1]));return ranks.get(star);};
 const record=(star,c,variant=0)=>{const tracks=asset.motion?.[star],n=tracks?.attack3?4:3;return tracks?.[c==='attack'?'attack'+(((variant%n)+n)%n):c]||asset.idle[star];};
 const duration=(c,star)=>asset.metrics?.[star]?.durations?.[c==='attack'?'attack0':c]||asset.motion?.[star]?.[c==='attack'?'attack0':c]?.duration||asset.idle[star].duration;
 const sample=({star,clip,time,loop=false,attackVariant=0,actorIndex=null})=>{
  const r=record(star,clip,attackVariant),a=decode(r),span=names.length*12,t=loop?((time%r.duration)+r.duration)%r.duration:Math.max(0,Math.min(time,r.duration)),phase=t/r.duration*(r.n-1),lo=Math.floor(phase),hi=Math.min(r.n-1,lo+1),k=phase-lo;
  const joints=actorIndex===null?indexed:actorJoints[actorIndex]||indexed;for(const joint of joints){const i=joint.i,m=joint.matrix,off=lo*span+i*12,next=hi*span+i*12;for(let j=0;j<12;j++){const x=a[off+j],y=a[next+j];m[j+Math.floor(j/3)]=(x+(y-x)*k)/(j<9?8192:512);}m[3]=m[7]=m[11]=0;m[15]=1;}
  const index=Math.min(r.n-1,Math.round(phase));return {joints,particles:r.vfx?.[index]||[],art:actorIndex===null?r.art?.[index]||[]:r.actorArt?.[actorIndex]?.[index]||[],reference:r.reference||0,events:[]};
 };
 return {clips,parts,duration,sample};
}
