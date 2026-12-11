// Export the actual patched studio in headless Chrome; no npm or bundled studio in game.
// Usage: node tools/sync-forge.mjs /path/to/character-forge/docs assets/forge-live COMMIT
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import {spawn} from 'node:child_process';
const [src,dest,revision]=process.argv.slice(2);
if(!src||!dest||!revision)throw Error('Usage: sync-forge.mjs DOCS DEST REVISION');
const root=path.resolve(src),out=path.resolve(dest),profile=await fs.mkdtemp(path.join(os.tmpdir(),'chees-export-'));
const server=http.createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep))throw Error('path');
  let body=await fs.readFile(file);
  if(pathname==='/'||pathname.endsWith('.html')){body=Buffer.from(body.toString('utf8').replace('document.head.appendChild(script);','/* optional Three renderer omitted by offline export */'));}
  res.setHeader('content-type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'application/octet-stream');res.end(body);
 }catch(e){res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const chrome=spawn(process.env.CHROME_BIN||'google-chrome',['--headless=new','--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+profile,url],{stdio:['ignore','ignore','pipe']});
chrome.stderr.on('data',x=>{if(/FATAL|ERROR.*DevTools/.test(String(x)))console.error(String(x));});
const sleep=n=>new Promise(r=>setTimeout(r,n));
let ws;
try{
 let port;for(let i=0;i<100&&!port;i++){try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]}catch{}if(!port)await sleep(100);}
 if(!port)throw Error('Chrome debug port unavailable');
 let tab;for(let i=0;i<100&&!tab;i++){try{tab=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'&&x.url.startsWith(url));}catch{}if(!tab)await sleep(100);}
 if(!tab)throw Error('Studio tab missing');
 ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',no,{once:true});});
 let seq=0,pending=new Map();ws.addEventListener('message',e=>{const x=JSON.parse(e.data);if(x.id&&pending.has(x.id)){pending.get(x.id)(x);pending.delete(x.id);}});
 async function call(method,params={}){const id=++seq;const r=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},120000);pending.set(id,x=>{clearTimeout(timer);resolve(x);});ws.send(JSON.stringify({id,method,params}));});if(r.error)throw Error(JSON.stringify(r.error));return r.result;}
 async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
 let ready=false;for(let i=0;i<150&&!ready;i++){try{ready=await evaluate("document.readyState==='complete' && typeof MODELS!=='undefined' && !!window.forgeDeathQA && !!viewer");}catch{}if(!ready)await sleep(100);}
 if(!ready)throw Error('Patched studio did not initialize');
 const ids=await evaluate("cancelAnimationFrame(raf); paused=true; Object.keys(MODELS).filter(k=>info[k])");
 if(ids.length<21||!['hedgehog','magpie','ryaba','kotsky','greywolf','mavka','masha'].every(k=>ids.includes(k)))throw Error('Incomplete studio roster: '+ids.join(','));
 await fs.mkdir(out,{recursive:true});
 const catalog=[];
 const capture=function(hero){
   cancelAnimationFrame(raf);paused=true;load(hero);cancelAnimationFrame(raf);paused=true;
   const model=JSON.parse(JSON.stringify(MODELS[hero]));const meta={};for(const k of ['name','no','price','role','class','origin','hp','atk','range','as','move','mana','colors','q','qt','p','pt','e2','e3','notes'])meta[k]=info[hero][k];
   if(!Array.isArray(meta.hp)||!Array.isArray(meta.atk)||!Number.isFinite(meta.price)||!Number.isFinite(meta.range)||!Number.isFinite(meta.as)||!Number.isFinite(meta.move)||!Number.isFinite(meta.mana)||!Array.isArray(meta.colors)||typeof meta.class!=='string')throw Error('Bad stats '+hero);
   const names=model.joints.map(j=>j.n),slots=[0,1,2,4,5,6,8,9,10,12,13,14],ranks={},idle={};
   const clips=['idle','walk','attack','cast','hit','stun','knock','jump','victory','death'];
   const quant=(x,i)=>Math.round(Math.max(-32767,Math.min(32767,x*(i<9?8192:512))));
   function pack(values){const bytes=new Uint8Array(new Int16Array(values).buffer);let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
   for(let rank=1;rank<=3;rank++){
     star=rank;viewer.star=rank;viewer._forgeTransition=null;viewer._forgeDisplayed=null;training.enabled=false;training.cache='';
     const records={};ranks[rank]=records;
     let anchor=null;
     for(const c of clips)for(let variant=0;variant<(c==='attack'?3:1);variant++){
       star=rank;viewer.star=rank;training.enabled=false;training.cache='';setClip(c);training.enabled=false;training.cache='';paused=true;attackIndex=variant;viewer._forgeTransition=null;viewer._forgeAutoVariant=false;
       // The current game does not implement the rank-three duck transformation state.
       if(hero==='duckhealer'&&rank===3){viewer._duckRound={girl:true,transforming:false};viewer.star=3;}
       const duration=clipDuration();if(!Number.isFinite(duration)||duration<=0||duration>30)throw Error(hero+' invalid duration '+c+' '+duration);
       const n=Math.max(2,Math.ceil(duration*15)+1),values=[],vfx=[];
       for(let i=0;i<n;i++){
         const t=duration*i/(n-1);clock=t;forgeSamplePose(t,duration,false);
         const matrices=names.map(name=>viewer.W[viewer.jidx[name]]);
         if(matrices.some(m=>!m||Array.from(m).some(x=>!Number.isFinite(x))))throw Error(hero+' invalid pose '+rank+' '+c+' '+i);
         const root=matrices[0];if(!anchor)anchor=[root[12],root[14]];
         // Gameplay owns locomotion. Retain the local pose, not preview movement across the stage.
         const dx=c==='idle'?0:root[12]-anchor[0],dz=c==='idle'?0:root[14]-anchor[1];
         for(const m of matrices)for(let j=0;j<slots.length;j++){let v=m[slots[j]];if(j===9)v-=dx;if(j===11)v-=dz;values.push(quant(v,j));}
         if(c==='attack'||c==='cast'||c==='hit'){
           // Capture compatible particle descriptors only. Native studio overlay/shader art is not baked.
           particles=[];flash=0;
           try{effects(0);const ps=particles.filter(p=>Array.isArray(p.p)&&p.p.every(Number.isFinite)&&typeof p.col==='string'&&Number.isFinite(p.s)&&p.s>0);const stride=Math.max(1,Math.ceil(ps.length/48));vfx.push(ps.filter((_,k)=>k%stride===0).slice(0,48).map(p=>({p:[p.p[0]-dx,p.p[1],p.p[2]-dz],s:p.s,col:p.col,scale:p.scale||[p.s,p.s,p.s],rot:p.rot||null})));}catch{vfx.push([]);}
         }
       }
       const key=c==='attack'?c+variant:c;records[key]={duration,n,frames:pack(values),vfx};
       if(c==='idle')idle[rank]={duration,n:1,frames:pack(values.slice(0,names.length*12))};
     }
   }
   return {model,meta,idle,ranks};
 };

 // Compute size envelopes and contact frames offline, before gameplay ever constructs a rig.
 // A 0.94 tile circumscribed diameter fits the idle and walk geometry at every sampled frame and yaw.
 function measure(a,rank){
  const joints=new Map(a.model.joints.map((j,i)=>[j.n,i])),parts=a.model.parts.filter(p=>rank>=p.st[0]&&rank<=p.st[1]);
  const tracks=a.ranks[rank],span=joints.size*12;
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],firstMin=min.slice(),firstMax=max.slice();
  function bounds(track,frame,lo,hi){
   const b=Buffer.from(track.frames,'base64'),off=frame*span*2;
   for(const p of parts){
    const j=joints.get(p.j);if(j===undefined)throw Error('Missing joint '+p.j);
    const start=off+j*24,read=k=>b.readInt16LE(start+k*2)/(k<9?8192:512);
    if(p.j==='Pie'&&read(10)<-1)continue;
    for(let k=0;k<3;k++){
     const x=read(k),y=read(k+3),z=read(k+6),c=x*p.c[0]+y*p.c[1]+z*p.c[2]+read(k+9),h=(Math.abs(x)*p.s[0]+Math.abs(y)*p.s[1]+Math.abs(z)*p.s[2])*.5;
     lo[k]=Math.min(lo[k],c-h);hi[k]=Math.max(hi[k],c+h);
    }
   }
  }
  bounds(tracks.idle,0,firstMin,firstMax);
  for(const key of ['idle','walk']){const t=tracks[key];for(let i=0;i<t.n;i++)bounds(t,i,min,max);}
  const dims=max.map((v,i)=>v-min[i]),scale=Math.min(1.34*(1+.035*(rank-1))/Math.max(.1,dims[1]),.94/Math.max(.1,Math.hypot(dims[0],dims[2])));
  if(!Number.isFinite(scale)||scale<=0||Math.hypot(dims[0],dims[2])*scale>.940001)throw Error('Cell fit failed '+rank);
  let peak=-Infinity,attackHit=.42;const t=tracks.attack1;
  for(let i=0;i<t.n;i++){const fraction=i/(t.n-1);if(fraction<.16||fraction>.74)continue;const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];bounds(t,i,lo,hi);if(hi[2]>peak){peak=hi[2];attackHit=fraction;}}
  if(!Number.isFinite(peak))peak=firstMax[2];
  return {min,max,ground:firstMin[1],peak,attackHit,durations:Object.fromEntries(Object.entries(tracks).map(([k,v])=>[k,v.duration])),diameter:Math.hypot(dims[0],dims[2])*scale};
 }
 for(const hero of ids){
  const a=await evaluate('('+capture.toString()+')('+JSON.stringify(hero)+')');
  if(!a?.model?.parts?.length||!a.ranks?.[3]?.death)throw Error('Incomplete export '+hero);
  const old=a.meta;catalog.push({id:hero,meta:old,modelVersion:a.model.meta?.version||null});
  const metrics=Object.fromEntries([1,2,3].map(rank=>[rank,measure(a,rank)]));
  await fs.writeFile(path.join(out,hero+'.json'),JSON.stringify({model:a.model,idle:a.idle,metrics}));
  await fs.writeFile(path.join(out,hero+'.motion.json'),JSON.stringify(a.ranks));
  console.log('Exported',hero,a.model.parts.length,'parts',a.model.joints.length,'joints');
 }
 await fs.writeFile(path.join(out,'catalog.json'),JSON.stringify({source:revision,heroes:catalog}));
 console.log('Synchronized',catalog.length,'heroes from',revision,'; cell-fit passed for',catalog.length*3,'rank models across idle and walk samples');
}finally{ws?.close();chrome.kill();server.close();await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
