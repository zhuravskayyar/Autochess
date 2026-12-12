// Export the actual patched studio in headless Chrome; no npm or bundled studio in game.
// Usage: node tools/sync-forge.mjs /path/to/character-forge/docs assets/forge-live COMMIT
import fs from 'node:fs/promises';
import {unitScale,UNIT_DIAMETER,cornerRadiusSquared} from '../js/unit-size.mjs';
import {mashaArtCommand} from '../js/forge-art-policy.mjs';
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
  if(pathname.endsWith('/studio-ui.js')){
   let code=body.toString('utf8');
   const ringSource='function groundBand(x,z,y,r,width,col,em,n=48,phase=0){';
   if(!code.includes(ringSource))throw Error('Kotsky ring source changed: review game export');
   code=code.replace(ringSource,ringSource+'return;\n // game export: preserve shadow currents and saber trails, not perimeter rings');
   code=code.replace("if(clip!=='death')shadowAura(t,lite);","if(clip!=='death'&&clip!=='cast')shadowAura(t,lite);");
   code=code.replace('window.magpieNativeDraw=magpieNativeDraw;','window.__gameMagpieArt=magpieArt;window.magpieNativeDraw=magpieNativeDraw;');
   body=Buffer.from(code);
  }
  res.setHeader('content-type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'application/octet-stream');res.end(body);
 }catch(e){res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const chrome=spawn(process.env.CHROME_BIN||'google-chrome',['--headless=new','--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--remote-debugging-port=9222','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-features=Translate,MediaRouter','--user-data-dir='+profile,url],{stdio:['ignore','ignore','pipe']});
let chromeLog='';chrome.stderr.on('data',x=>{chromeLog=(chromeLog+String(x)).slice(-16000);});chrome.on('error',e=>console.error('Chrome spawn:',e));
const sleep=n=>new Promise(r=>setTimeout(r,n));
let ws;
try{
 let port;for(let i=0;i<240&&!port;i++){try{const v=await fetch('http://127.0.0.1:9222/json/version',{signal:AbortSignal.timeout(600)});if(v.ok)port=9222;}catch{}if(chrome.exitCode!==null)break;if(!port)await sleep(250);}
 if(!port)throw Error('Chrome debug port unavailable: '+chromeLog);
 let tab;for(let i=0;i<240&&!tab;i++){try{tab=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'&&x.url.startsWith(url));}catch{}if(!tab)await sleep(250);}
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
 // These are the studio's own Canvas art functions, not approximations.
 // Replace only the viewport/projector and silhouette masking; the game provides both.
 const html=await fs.readFile(path.join(root,'index.html'),'utf8');
 function sourceFunction(name){const start=html.lastIndexOf('function '+name+'('),end=html.indexOf('\nfunction ',start+10);if(start<0||end<0)throw Error('Missing native renderer '+name);return html.slice(start,end).trim();}
 const ram=sourceFunction('ramArtDraw'),sirko=sourceFunction('sirkoArtDraw');
 const body=(s)=>s.slice(s.indexOf(' const c=(s,a)=>'));
 const ramBody=body(ram).replace('const arts=particles.filter(p=>p.art&&p.em>.008);',"const arts=particles.filter(p=>p.art&&p.em>.008&&(pass==='ground')===(['ring','crack','charge','hoof','wave'].includes(p.art.kind)&&p.p[1]<.28));");
 const sBody=body(sirko),split=sBody.indexOf(' for(let p of ground)paint(p);');
 if(split<0||!ramBody.includes('function slash')||!sBody.includes('function dome'))throw Error('Native renderer source changed; audit required');
 const sirkoBody=sBody.slice(0,split)+" for(let p of (pass==='ground'?ground:air))paint(p);\n}";
 const helper="const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));const vfxNorm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};const sirkoCross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const ramMobile=()=>typeof matchMedia==='function'&&matchMedia('(max-width:760px)').matches;const F={amber:'#ffb13c',white:'#fff2bd',orange:'#f16b25',red:'#9c3920',dust:'#9a7151',coal:'#4f3628'};\n";
 const artSource=helper+"export function ramArt(ctx,pr,f,viewer,particles,eye,pass){\n"+ramBody+"\nexport function sirkoArt(ctx,pr,f,viewer,particles,eye,pass){\n"+sirkoBody;
 // Continuous primary aura in both game and native rendering; decorative runes remain.
 await fs.writeFile(path.join(out,'native-art.mjs'),artSource.replace('for(let i=0;i<6;i++)line(ring(p,r,phase*.045+i*Math.PI/3,.66,18),s*.022,col,a*.95,s*.045);','line(ring(p,r),s*.022,col,a*.95,s*.045);'));
 const catalog=[];
 const capture=function(hero){
   cancelAnimationFrame(raf);paused=true;load(hero);cancelAnimationFrame(raf);paused=true;
   if(hero==='mavka')window.mavkaQA?.setHealPreview('ally');
   const model=JSON.parse(JSON.stringify(MODELS[hero]));const meta={};for(const k of ['name','no','price','role','class','origin','hp','atk','range','as','move','mana','colors','q','qt','p','pt','e2','e3','notes'])meta[k]=info[hero][k];
   if(!Array.isArray(meta.hp)||!Array.isArray(meta.atk)||!Number.isFinite(meta.price)||!Number.isFinite(meta.range)||!Number.isFinite(meta.as)||!Number.isFinite(meta.move)||!Number.isFinite(meta.mana)||!Array.isArray(meta.colors)||typeof meta.class!=='string')throw Error('Bad stats '+hero);
   const names=model.joints.map(j=>j.n),slots=[0,1,2,4,5,6,8,9,10,12,13,14],ranks={},idle={};
   const clips=['idle','walk','attack','cast','hit','stun','knock','jump','victory','death'];const fxErrors=[],impactArt={};
   const quant=(x,i)=>Math.round(Math.max(-32767,Math.min(32767,x*(i<9?8192:512))));
   function pack(values){const bytes=new Uint8Array(new Int16Array(values).buffer);let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
   for(let rank=1;rank<=3;rank++){
     star=rank;viewer.star=rank;viewer._forgeTransition=null;viewer._forgeDisplayed=null;training.enabled=false;training.cache='';
     const records={};ranks[rank]=records;
     let anchor=null;
     for(const c of clips)for(let variant=0;variant<(c==='attack'?(hero==='kotsky'?4:3):1);variant++){
       star=rank;viewer.star=rank;training.enabled=false;training.cache='';setClip(c);training.enabled=false;training.cache='';paused=true;attackIndex=variant+(hero==='kotsky'?1:0);viewer._forgeTransition=null;viewer._forgeAutoVariant=false;
       // The current game does not implement the rank-three duck transformation state.
       if(hero==='duckhealer'&&rank===3){viewer._duckRound={girl:true,transforming:false};viewer.star=3;}
       if(hero==='masha')mashaPoisonTier=0;
       if(hero==='goats')training.enabled=false;
       const duration=clipDuration();if(!Number.isFinite(duration)||duration<=0||duration>30)throw Error(hero+' invalid duration '+c+' '+duration);
       const n=Math.max(2,Math.ceil(duration*24)+1),values=[],art=[],actorArt=hero==='goats'?Array.from({length:1+2*rank},()=>[]):null;let reference=0;
       for(let i=0;i<n;i++){
         const t=duration*i/(n-1);clock=t;training.enabled=hero!=='goats'&&['attack','cast','hit'].includes(c);training.preset='auto';if(hero==='goats')goatsPoseBase(t);else forgeSamplePose(t,duration,false);
         const matrices=names.map(name=>viewer.W[viewer.jidx[name]]);
         if(matrices.some(m=>!m||Array.from(m).some(x=>!Number.isFinite(x))))throw Error(hero+' invalid pose '+rank+' '+c+' '+i);
         const root=matrices[0];if(!anchor)anchor=[root[12],root[14]];
         // Gameplay owns locomotion. Retain the local pose, not preview movement across the stage.
         const dx=c==='idle'?0:root[12]-anchor[0],dz=c==='idle'?0:root[14]-anchor[1];
         for(let mi=0;mi<matrices.length;mi++){const m=matrices[mi],actor=hero==='goats'?names[mi].match(/^G([0-6])/):null,base=actor?viewer.W[viewer.jidx['G'+actor[1]+'Base']]:null;for(let j=0;j<slots.length;j++){let v=m[slots[j]];if(hero==='masha'&&names[mi]==='Pie'&&j===10&&!viewer._mashaPieHeld)v=-30;if(j===9)v-=base?base[12]:dx;if(j===11)v-=base?base[14]:dz;values.push(quant(v,j));}}
         if(actorArt){
           // Original individual weapon/hand bursts and foot dust, without the lab formation,
           // dummy markers or fictitious spawn circles. Actual summons emit at their real spawn.
           for(let gi=0;gi<actorArt.length;gi++){
             particles=[];const pre='G'+gi,base=viewer.W[viewer.jidx[pre+'Base']],g=gi?'#a7d9ff':'#f5c46a',w=gi?'#f1faff':'#fbe6ae';
             if(c==='attack'&&t>.40&&t<.78){
               const u=(t-.40)/.38,m=viewer.W[viewer.jidx[pre+'HandR']],p=vfxPoint(m,0,[.62,.42,.16,.40,.78,.12,-.22][gi],.05);
               fxBurst(p,u,41+gi,[w,g,gi?'#629aca':'#ba513b'],gi?12:19);
               for(let z=0;z<8;z++){const th=z*.19+u*1.1;vfxP([p[0]+Math.cos(th)*.35,p[1]+Math.sin(th)*.19,p[2]+Math.sin(th)*.28],.036,w,1);}
             }else if(c==='cast'&&gi===0&&t>.42&&t<1.38){
               const p=vfxPoint(viewer.W[viewer.jidx.G0HandL],0,0,.48);fxBurst(p,(t-.42)/.92,55,[w,g,'#ba513b'],18);
             }else if(c==='walk'){
               const phase=(t%.5)/.5,foot=viewer.W[viewer.jidx[pre+'Foot'+(t<.5?'L':'R')]],p=vfxPoint(foot,0,-.04,0);
               fxBurst([p[0],.045,p[2]],phase,21+gi,['#bca181','#c6ab83'],3);
             }
             const cmds=[];for(const p of particles)if(!p.forgeSolid&&p.p?.every(Number.isFinite))window.forgeSmoothQA.convert(p,cmds);
             const pt=p=>[p[0]-base[12],p[1],p[2]-base[14]].map(v=>Math.round(v*1000)/1000),frame=[];
             for(const o of cmds){const alpha=Math.max(0,Math.min(1,o.a??.6)),sm=o.smoke?1:0,col=o.col||'#fff';if(alpha<.015)continue;if(o.kind==='glow')frame.push([0,col,alpha,sm,o.r,pt(o.p)]);else if(o.kind==='ground')frame.push([3,col,alpha,sm,o.rx,o.rz,pt(o.p)]);else if(o.kind==='ribbon'&&o.pts?.length>1)frame.push([1,col,alpha,sm,o.w,o.pts.map(pt)]);}
             actorArt[gi].push(frame);
           }art.push(actorArt[0].at(-1));continue;
         }
         if(c!=='death'){
           particles=[];flash=0;
           try{
            training.enabled=hero!=='goats'&&hero!=='kotsky'&&['attack','cast','hit'].includes(c);training.preset='auto';training.cache='';
            reference=Number(trainingDistance())||reference||3.6;
            // The runtime owns projectile flight, impact and poison, not the training dummy.
            const savedPie=hero==='masha'?[mashaPieV5,mashaExplosionV6,mashaPoisonFX,mashaV5Ring]:null;
            try{if(savedPie){mashaPieV5=mashaExplosionV6=mashaPoisonFX=mashaV5Ring=()=>{};}forgeSampleEffects(0,t,duration,false);}
            finally{if(savedPie)[mashaPieV5,mashaExplosionV6,mashaPoisonFX,mashaV5Ring]=savedPie;}
            let cmd=[],native=[];
            if(hero==='greywolf'&&window.greyWolfQA)cmd.push(...window.greyWolfQA.fxCommands());
            else if(hero==='mavka'&&window.mavkaQA)cmd.push(...window.mavkaQA.commands());
            else if(hero==='magpie'&&window.__gameMagpieArt)cmd.push(...window.__gameMagpieArt(t));
            else for(const p of particles){
             if(p.forgeSolid||p.debug||p.guide||p.trainingGuide||!Array.isArray(p.p)||!p.p.every(Number.isFinite))continue;
             if(p.waterFX){native.push({kind:'water',type:p.waterFX,p:p.p,scale:p.scale||[p.s,p.s,p.s],rot:p.rot||[0,0,0,1],col:p.col,a:p.em});continue;}
             if(p.art&&typeof p.art==='object'&&['ramrider','sirko'].includes(hero)){native.push({kind:'nativeArt',p:p.p,a:p.em,art:p.art});continue;}
             if(p.art&&typeof p.art==='object'){
              const d=p.art,a=Math.max(.06,Math.min(1,p.em||.5)),col=d.col||(d.mode==='heal'?'#50f7ab':p.col||'#ffc95f'),pos=p.p,r=d.r||.25;
              if(['seal','ripple','ring','dome'].includes(d.kind))cmd.push({kind:'ring',p:pos,r,w:.055,col,a});
              else if(d.kind==='column')cmd.push({kind:'ribbon',pts:[pos,[pos[0],pos[1]+r*2.7,pos[2]]],w:r*.35,col,a:a*.7});
              else if(d.kind==='stream'&&d.src&&d.dst)cmd.push({kind:'ribbon',pts:[d.src,d.dst],w:.065,col,a});
              else if(d.kind==='cross')cmd.push({kind:'ribbon',pts:[[pos[0]-r,pos[1],pos[2]],[pos[0]+r,pos[1],pos[2]]],w:.075,col,a},{kind:'ribbon',pts:[[pos[0],pos[1]-r,pos[2]],[pos[0],pos[1]+r,pos[2]]],w:.075,col,a});
              else if(d.kind==='burst')cmd.push({kind:'ring',p:pos,r,w:.07,col,a},{kind:'glow',p:pos,r:r*.45,col,a});
              else if((d.strips||d.edges)?.length>1)cmd.push({kind:'surface',edges:d.strips||d.edges,col,a});
              else if((d.pts||d.points)?.length>1)cmd.push({kind:'ribbon',pts:d.pts||d.points,w:d.w||d.width||.08,col,a});
              else cmd.push({kind:'glow',p:pos,r:Math.max(.06,r),col,a});
             }else window.forgeSmoothQA?.convert(p,cmd);
            }
            // Merge actual studio smooth commands with explicit art descriptors.
            if(!['greywolf','mavka','magpie','ivasyk'].includes(hero)&&window.forgeSmoothQA){
             const savedVisuals=[trainingVisuals,dragonTrainingVisuals,duckTrainingVisuals,mashaTrainingVisuals];
             let smooth;try{trainingVisuals=dragonTrainingVisuals=duckTrainingVisuals=mashaTrainingVisuals=()=>[];window.forgeSmoothQA.capture();smooth=window.forgeSmoothQA.commands();}finally{[trainingVisuals,dragonTrainingVisuals,duckTrainingVisuals,mashaTrainingVisuals]=savedVisuals;}
             // Common commands are already processed by the studio; keep only explicit native art from the fallback conversion.
             if(!particles.some(p=>p.art))cmd=smooth;else cmd.push(...smooth);
            }
            cmd.push(...native);
            const n3=x=>Math.round(x*1000)/1000,pt=p=>p&&p.length>=3&&p.every(Number.isFinite)?[n3(p[0]-dx),n3(p[1]),n3(p[2]-dz)]:null;
            const valid=[];
            for(const o of cmd){
             if(o.debug||o.guide||o.trainingGuide)continue;
             if(['#71806f','#9caa92','#9e7f48','#b35b36','#416f61'].includes(String(o.col).toLowerCase())&&(o.p?.[1]<.16||o.pts?.every(p=>p[1]<.16)))continue;
             const startIndex=valid.length;
             const col=typeof o.col==='string'?o.col:'#ffffff',a=n3(Math.max(0,Math.min(1,o.a??.6))),smoke=o.smoke?1:0;if(a<.015)continue;
             if(o.kind==='nativeArt'){const pos=pt(o.p),d={...o.art};if(pos){for(const k of ['tail','src','dst'])if(Array.isArray(d[k]))d[k]=pt(d[k]);for(const k of ['points','pts'])if(Array.isArray(d[k]))d[k]=d[k].map(pt).filter(Boolean);if(d.strips)d.strips=d.strips.map(s=>s.map(pt)).filter(s=>s.every(Boolean));valid.push([6,hero,a,0,pos,d]);}}
             else if(o.kind==='water'){const pos=pt(o.p);if(pos)valid.push([4,col,a,0,o.type,pos,o.scale.map(n3),o.rot.map(n3)]);}
             else if(o.kind==='surface'&&o.edges){const edges=o.edges.map(e=>e.map(pt)).filter(e=>e.length===2&&e.every(Boolean));if(edges.length>1)valid.push([5,col,a,smoke,edges]);}
             else if(o.kind==='ribbon'&&o.edges?.[0]?.inner){const edges=o.edges.map(e=>({inner:pt(e.inner),tip:pt(e.tip),a:e.a??1})).filter(e=>e.inner&&e.tip);if(edges.length>1)valid.push([7,col,a,smoke,edges]);}
             else if(o.kind==='cross'){const pos=pt(o.p);if(pos)valid.push([8,col,a,smoke,n3(o.r||.2),pos]);}
             else if((o.kind==='ribbon'||o.kind==='beam')&&(o.pts||o.edges)){
              const src=o.pts||o.edges.map(e=>Array.isArray(e[0])?e[0].map((x,i)=>(x+e[1][i])*.5):e);
              const pts=src.map(pt).filter(Boolean);if(pts.length<2)continue;
              const small=pts;
              if(o.kind==='beam'){valid.push([1,col,n3(a*.16),smoke,n3((o.w||.065)*1.75),small],[1,col,n3(a*.67),smoke,n3((o.w||.065)*.73),small]);if(o.core)valid.push([1,o.core,n3(a*.98),smoke,n3((o.w||.065)*.27),small]);}
              else{valid.push([1,col,a,smoke,n3(Math.max(.008,o.w||.065)),small]);if(o.core)valid.push([1,o.core,a,smoke,n3(Math.max(.004,(o.w||.065)*.28)),small]);}
             }else{const p=pt(o.p);if(!p)continue;
              if(o.kind==='ring'||o.kind==='rune'){valid.push([2,col,a,smoke,n3(o.r||.3),n3(o.w||.025),p,o.n||64]);if(o.kind==='rune')valid.push([9,col,a,smoke,n3(o.r||.3),p]);}
              else if(o.kind==='ground')valid.push([3,col,a,smoke,n3(o.rx||.1),n3(o.rz||.1),p]);
              else if(o.kind==='glow')valid.push([0,col,a,smoke,n3(o.r||.04),p]);
             }
             if(hero==='mavka'&&c==='cast')for(let j=startIndex;j<valid.length;j++)valid[j].push(o.healScope||'caster');
            }
            const unique=Array.from(new Map(valid.filter(o=>!['masha','kotsky'].includes(hero)||![2,9].includes(o[0])).map(o=>[JSON.stringify(o),o])).values());
            art.push(unique);
           }catch(e){fxErrors.push({rank,clip:c,variant,frame:i,error:String(e)});art.push([]);}
           finally{training.enabled=false;training.cache='';}
         }
       }
       const key=c==='attack'?c+variant:c;records[key]={duration,n,frames:pack(values),art,reference,...(actorArt?{actorArt}: {})};
       if(c==='idle')idle[rank]={duration,n:1,frames:pack(values.slice(0,names.length*12))};
     }
   }
   if(hero==='masha'){
     for(let rank=1;rank<=3;rank++){star=rank;viewer.star=rank;impactArt[rank]={};
       for(const spell of [false,true]){const duration=spell?1.38:.32,n=Math.ceil(duration*30)+1,art=[];
         for(let i=0;i<n;i++){particles=[];const shock=mashaShock;try{mashaShock=()=>{};mashaExplosionV6([0,1.28,0],duration*i/(n-1),spell,0);}finally{mashaShock=shock;}
           const commands=[];for(const p of particles){if(!p.forgeSolid&&Array.isArray(p.p)&&p.p.every(Number.isFinite))window.forgeSmoothQA.convert(p,commands);}
           const frame=[];for(const o of commands){const a=Math.max(0,Math.min(1,o.a??.6)),s=o.smoke?1:0,c=o.col||'#fff';if(a<.015)continue;
             if(o.kind==='glow')frame.push([0,c,a,s,o.r,o.p]);
             else if(o.kind==='ground')frame.push([3,c,a,s,o.rx,o.rz,o.p]);
             else if(o.kind==='ring')frame.push([2,c,a,s,o.r,o.w||.025,o.p,o.n||64]);
             else if(o.kind==='ribbon'&&o.pts?.length>1)frame.push([1,c,a,s,o.w||.04,o.pts]);
           }art.push(frame);
         }if(!art.some(frame=>frame.length))throw Error('Missing Masha impact art '+rank+' '+spell);
         impactArt[rank][spell?'cast':'attack']={duration,n,art};
       }
     }
   }
   return {model,meta,idle,ranks,fxErrors,impactArt};
 };

 // Compute size envelopes and contact frames offline, before gameplay ever constructs a rig.
 // Use the same one-cell sizing rule as the browser and measure the actual part envelope.
 function measure(a,rank,hero){
  const leaderOnly=hero==='goats';
  const joints=new Map(a.model.joints.map((j,i)=>[j.n,i])),parts=a.model.parts.filter(p=>rank>=p.st[0]&&rank<=p.st[1]&&(!leaderOnly||/^G0/.test(p.j)));
  const tracks=a.ranks[rank],span=joints.size*12;
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],firstMin=min.slice(),firstMax=max.slice();
  const decoded=new Map();let maxR2=0;
  function bounds(track,frame,lo,hi,center=null){
   if(!decoded.has(track))decoded.set(track,Buffer.from(track.frames,'base64'));
   const b=decoded.get(track),off=frame*span*2;
   for(const p of parts){
    const j=joints.get(p.j);if(j===undefined)throw Error('Missing joint '+p.j);
    const start=off+j*24,read=k=>b.readInt16LE(start+k*2)/(k<9?8192:512);
    if(p.j==='Pie'&&read(10)<-1)continue;
    const partLo=[],partHi=[];
    for(let k=0;k<3;k++){
     const x=read(k),y=read(k+3),z=read(k+6),c=x*p.c[0]+y*p.c[1]+z*p.c[2]+read(k+9),h=(Math.abs(x)*p.s[0]+Math.abs(y)*p.s[1]+Math.abs(z)*p.s[2])*.5;
     partLo[k]=c-h;partHi[k]=c+h;lo[k]=Math.min(lo[k],c-h);hi[k]=Math.max(hi[k],c+h);
    }
    if(center)maxR2=Math.max(maxR2,cornerRadiusSquared(partLo[0],partHi[0],partLo[2],partHi[2],center[0],center[2]));
   }
  }
  bounds(tracks.idle,0,firstMin,firstMax);
  for(const key of ['idle','walk']){const t=tracks[key];for(let i=0;i<t.n;i++)bounds(t,i,min,max);}
  const dims=max.map((v,i)=>v-min[i]),center=max.map((v,i)=>(v+min[i])*.5);
  for(const key of ['idle','walk']){const t=tracks[key];for(let i=0;i<t.n;i++)bounds(t,i,min,max,center);}
  const rawDiameter=2*Math.sqrt(maxR2),scale=unitScale(dims[1],rawDiameter,rank,hero);
  if(!Number.isFinite(rawDiameter)||rawDiameter<=0||!Number.isFinite(scale)||scale<=0||rawDiameter*scale>UNIT_DIAMETER+1e-6)throw Error('Cell fit failed '+hero+' '+rank);
  let peak=-Infinity,attackHit=.42;const t=tracks.attack1;
  for(let i=0;i<t.n;i++){const fraction=i/(t.n-1);if(fraction<.16||fraction>.74)continue;const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];bounds(t,i,lo,hi);if(hi[2]>peak){peak=hi[2];attackHit=fraction;}}
  if(!Number.isFinite(peak))peak=firstMax[2];
  return {min,max,ground:firstMin[1],peak,attackHit,leaderOnly,rawDiameter,durations:Object.fromEntries(Object.entries(tracks).map(([k,v])=>[k,v.duration])),diameter:rawDiameter*scale};
 }
 for(const hero of ids){
  const a=await evaluate('('+capture.toString()+')('+JSON.stringify(hero)+')');
  if(!a?.model?.parts?.length||!a.ranks?.[3]?.death)throw Error('Incomplete export '+hero);
  if(hero==='masha')for(const rank of [1,2,3]){
    for(const track of [...Object.values(a.ranks[rank]),...Object.values(a.impactArt[rank])]){
      track.art=track.art.map(frame=>frame.filter(mashaArtCommand));
      if(track.art.some(frame=>frame.some(o=>!mashaArtCommand(o))))throw Error('Masha perimeter leaked '+rank);
    }
  }
  const old=a.meta;const fxCoverage=Object.fromEntries(Object.entries(a.ranks).map(([rank,tracks])=>[rank,Object.fromEntries(Object.entries(tracks).map(([clip,t])=>[clip,{frames:t.n,nonEmpty:(t.art||[]).filter(f=>f.length>0).length,commands:(t.art||[]).reduce((n,f)=>n+f.length,0)}]))]));
  if(hero==='masha'||hero==='kotsky')for(const rank of [1,2,3]){const tracks=a.ranks[rank];for(const [clip,track] of Object.entries(tracks)){if(track.art.some(frame=>frame.some(o=>o[0]===2||o[0]===9)))throw Error('Decorative ring leaked '+hero+' '+rank+' '+clip);}if(hero==='masha'){const track=tracks.attack0,names=a.model.joints.map(j=>j.n),span=names.length*24,offset=names.indexOf('Pie')*24+20,bytes=Buffer.from(track.frames,'base64');if(offset<20||bytes.readInt16LE(offset)>-512||!Array.from({length:track.n},(_,i)=>bytes.readInt16LE(i*span+offset)).some(v=>v>0))throw Error('Masha held pie visibility not exported '+rank);if(!a.impactArt[rank].cast.art.some(frame=>frame.some(o=>o[0]===0)))throw Error('Missing Masha explosion bloom '+rank);}else if(!tracks.attack3?.art.some(frame=>frame.length))throw Error('Missing fourth Kotsky attack '+rank);}
  if(hero==='mavka')for(const rank of [1,2,3]){const art=a.ranks[rank].cast.art;let found=false;for(const frame of art){const rings=frame.filter(o=>o[0]===2);if(rings.length>1||rings.some(o=>o.at(-1)!=='target'||Math.abs(o[6][0])>.01||Math.abs(o[6][2]-2.2)>.15))throw Error('Mavka heal ring must belong to one target');if(rings.length)found=true;}if(!found)throw Error('Missing Mavka heal ring '+rank);}
  if(hero==='goats')for(const rank of [1,2,3]){
    const tracks=a.ranks[rank],names=a.model.joints.map(j=>j.n),span=names.length*24;
    for(const [name,track] of Object.entries(tracks)){
      if(track.actorArt?.length!==1+rank*2||track.actorArt.some(frames=>frames.length!==track.n||frames.some(frame=>frame.some(o=>o[0]===2||o[0]===9))))throw Error('Goat actor VFX isolation failed '+rank+' '+name);
      const data=Buffer.from(track.frames,'base64');
      for(let gi=0;gi<1+rank*2;gi++){const offset=names.indexOf('G'+gi+'Base')*24;if(offset<0)throw Error('Missing goat actor');for(let i=0;i<track.n;i++)if(data.readInt16LE(i*span+offset+18)!==0||data.readInt16LE(i*span+offset+22)!==0)throw Error('Goat animation root drift '+rank+' '+name+' '+gi);}
    }
    if(Math.abs(tracks.attack0.duration-1.04)>.001||Math.abs(tracks.walk.duration-1)>.001||Math.abs(tracks.cast.duration-2.25)>.001)throw Error('Goat training duration leaked '+rank);
    if(tracks.attack0.actorArt.some(frames=>!frames.some(frame=>frame.length)))throw Error('Missing individual goat attack FX '+rank);
  }
  if(a.fxErrors.length)throw Error('VFX capture errors '+hero+' '+JSON.stringify(a.fxErrors.slice(0,5))+' total '+a.fxErrors.length);
  if(['ramrider','sirko'].includes(hero)&&!a.ranks[1].cast.art.some(frame=>frame.some(c=>c[0]===6)))throw Error('Native art missing '+hero);
  if(hero==='ivasyk')for(const rank of [1,2,3])for(const clip of ['idle','walk','attack0','attack1','attack2','cast'])if(!a.ranks[rank][clip].art.some(frame=>frame.some(c=>c[0]===4)))throw Error('Native water missing '+rank+' '+clip);
  catalog.push({id:hero,meta:old,modelVersion:a.model.meta?.version||null,fxCoverage,fxErrors:a.fxErrors.length});
  const metrics=Object.fromEntries([1,2,3].map(rank=>[rank,measure(a,rank,hero)]));
  await fs.writeFile(path.join(out,hero+'.json'),JSON.stringify({model:a.model,idle:a.idle,metrics,impactArt:a.impactArt}));
  await fs.writeFile(path.join(out,hero+'.motion.json'),JSON.stringify(a.ranks));
  const artCount=Object.values(a.ranks).flatMap(r=>Object.values(r)).reduce((n,t)=>n+(t.art||[]).reduce((s,x)=>s+x.length,0),0);console.log('Exported',hero,a.model.parts.length,'parts',a.model.joints.length,'joints',artCount,'VFX commands');
 }
 await fs.writeFile(path.join(out,'catalog.json'),JSON.stringify({source:revision,fxSchema:8,heroes:catalog}));
 console.log('Synchronized',catalog.length,'heroes from',revision,'; cell-fit passed for',catalog.length*3,'rank models across idle and walk samples');
}finally{ws?.close();chrome.kill();server.close();await new Promise(r=>{if(chrome.exitCode!==null)r();else{chrome.once('exit',r);setTimeout(r,1500);}});await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
