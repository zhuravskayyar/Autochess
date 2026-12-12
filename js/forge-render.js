import * as THREE from 'three';
import {unitScale,cornerRadiusSquared} from './unit-size.mjs';
import {assets} from './forge-assets.js';
import {createCharacter} from '../assets/forge/runtime.mjs';
import {P} from './fx.js';
import {GY} from './util.js';
import {mapMavkaHealArt} from './mavka-heal.mjs';
import {bakedCharacter} from './forge-baked.js';
import {smoothFX} from './smooth-fx.js';
import {chickRig} from './chick-rig.js';
import {STATUS_COLORS} from './status-fx.js';
import {spectralMaterial,SUMMON_PALETTE} from './summon-style.js';
const reachCache=new Map(),materials=new Map(),poisonMaterials=new WeakMap();
function poisonMaterial(base){
 let m=poisonMaterials.get(base);if(m)return m;
 m=base.clone();const previous=base.onBeforeCompile,key=base.customProgramCacheKey();
 m.onBeforeCompile=(shader,renderer)=>{previous.call(base,shader,renderer);shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', 'float venomRim=pow(1.0-clamp(dot(normalize(normal),normalize(vViewPosition)),0.0,1.0),2.0); outgoingLight=mix(outgoingLight,vec3(0.055,0.68,0.013),0.64)+vec3(0.12,0.45,0.025)*(0.18+0.55*venomRim);\n#include <opaque_fragment>');};
 m.customProgramCacheKey=()=>key+'-venom-v2';poisonMaterials.set(base,m);return m;
}
function material(em){if(!materials.has(em))materials.set(em,new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:em,roughness:.8}));return materials.get(em);}
const cube=new THREE.BoxGeometry(1,1,1),sphere=new THREE.SphereGeometry(1,6,4);
const tmp=new THREE.Matrix4(),local=new THREE.Matrix4(),p=new THREE.Vector3(),v=new THREE.Vector3(),q=new THREE.Quaternion(),color=new THREE.Color();
export function forgeRig(u){
 if(u.summonType==='chick')return chickRig(u);
 const asset=assets[u.key];if(!asset)return null;
 const rt=asset.live?bakedCharacter(asset):createCharacter(u.key,asset.model,asset.meta),root=new THREE.Group(),groups=new Map();
 const goat=u.key==='goats',goatIndex=goat?(u.goatIndex||0):null,goatPrefix='G'+goatIndex;
 const selectedParts=rt.parts(u.star).filter(part=>!goat||part.j.startsWith(goatPrefix));
 for(const part of selectedParts){const k=Math.round(Math.min(2,Math.max(0,part.em||0))*4)/4;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(part);}
 const ghost=u.summonType==='goat';const ghostMaterials=[];
 const batches=[];for(const [em,parts] of groups){const mat=u.summonType?spectralMaterial(material(em),u.summonType):material(em);if(u.summonType)ghostMaterials.push(mat);const mesh=new THREE.InstancedMesh(cube,mat,parts.length);mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.userData.unit=u;mesh.userData.outlineId=u.id;mesh.layers.enable(7);root.add(mesh);const spiritColor=u.summonType?new THREE.Color(SUMMON_PALETTE[u.summonType].base):null;const transforms=parts.map((part,i)=>{color.set(part.col);if(spiritColor)color.lerp(spiritColor,.58);mesh.setColorAt(i,color);return part;});batches.push({parts,mesh,transforms,baseMaterial:mat});}
 const fx=new THREE.InstancedMesh(sphere,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}),96);fx.count=0;fx.frustumCulled=false;root.add(fx);
 const smooth=asset.live&&!u.preview?smoothFX(root,u):null;
 const cleanArt=art=>['masha','kotsky'].includes(u.key)?(art||[]).filter(o=>o[0]!==2&&o[0]!==9):art;
 let castLayer=null,castClock=-1,castTarget=null,healCast=null,detachedCast=false;
 const singleHealArt=u.key==='mavka'&&asset.live&&asset.model.meta?.skills?.q?.maxTargets===1;
 const healPoint=new THREE.Vector3();
 let clip='idle',clock=0,acc=0,fxAcc=0,variant=-1,prevAtk=0,prevCast=0,prevSeq=0,death=false;
 const durations=Object.fromEntries(rt.clips.map(c=>[c,rt.duration(c,u.star)]));
 let motionReady=!!asset.motion;
 function refreshDurations(){if(asset.live&&!motionReady&&asset.motion){motionReady=true;for(const c of rt.clips)durations[c]=rt.duration(c,u.star);}}
 const idleBounds=new THREE.Box3(),partBounds=new THREE.Box3(),unitBox=new THREE.Box3(new THREE.Vector3(-.5,-.5,-.5),new THREE.Vector3(.5,.5,.5));
 const hidden=(part,j)=>!j||(part.j==='Pie'&&(j.elements[13]<-1||u.key==='masha'&&!pieHeld()));
 function pieHeld(){if(!['attack','cast'].includes(clip))return false;const cycle=clip==='attack'?1.24:u.star===3?1.25:1.55,n=clip==='cast'&&u.star===3?3:1,idx=Math.min(n-1,Math.floor(clock/cycle)),v=(clock-idx*cycle)/cycle;return v>=.24&&v<.56;}
 const physicalBounds=new THREE.Box3(),idleBoxes=[],world=new Map(asset.model.joints.map(j=>[j.n,new THREE.Matrix4()]));
 const goatPrevious=new Map();let goatBlend=1,goatTravel=0,goatPrevTravel=0,goatLastAlpha=0,goatLastX=u.px,goatLastZ=u.pz,goatMoveHold=0,prevGoatCast=0;
 const blendP=new THREE.Vector3(),blendS=new THREE.Vector3(),blendQ=new THREE.Quaternion(),fromP=new THREE.Vector3(),fromS=new THREE.Vector3(),fromQ=new THREE.Quaternion();
 function goatNormalize(joints){if(!goat)return;const base=joints.find(j=>j.name===goatPrefix+'Base')?.matrix;if(!base)return;const x=base[12],z=base[14];for(const j of joints)if(j.name.startsWith(goatPrefix)){j.matrix[12]-=x;j.matrix[14]-=z;}}
 const handGear=p=>/blade|sword|axe|hammer|weapon|club|staff|bow|dagger|rapier|shield|quiver|spear|pie|projectile/i.test(p.j+' '+p.n);
 function sample(showFx=true,measure=false,fxStep=true){const d=durations[clip]||1;const s=rt.sample({star:u.star,clip,time:clip==='idle'||clip==='walk'?clock:Math.min(clock,d),loop:clip==='idle'||clip==='walk',attackVariant:variant,actorIndex:goatIndex,training:false});goatNormalize(s.joints);for(const j of s.joints){const m=world.get(j.name);if(!m)continue;m.fromArray(j.matrix);const old=goatPrevious.get(j.name);if(goat&&old&&goatBlend<1){old.decompose(fromP,fromQ,fromS);m.decompose(blendP,blendQ,blendS);const a=goatBlend*goatBlend*(3-2*goatBlend);m.compose(fromP.lerp(blendP,a),fromQ.slerp(blendQ,a),fromS.lerp(blendS,a));}}
  for(const {mesh,parts} of batches){const out=mesh.instanceMatrix.array;for(let i=0;i<parts.length;i++){const part=parts[i],j=world.get(part.j),o=i*16;if(hidden(part,j)){out.fill(0,o,o+16);out[o+15]=1;continue;}const e=j.elements,[sx,sy,sz]=part.s,[cx,cy,cz]=part.c;for(let k=0;k<4;k++){out[o+k]=e[k]*sx;out[o+4+k]=e[4+k]*sy;out[o+8+k]=e[8+k]*sz;out[o+12+k]=e[k]*cx+e[4+k]*cy+e[8+k]*cz+e[12+k];}if(measure){tmp.fromArray(out,o);partBounds.copy(unitBox).applyMatrix4(tmp);idleBounds.union(partBounds);idleBoxes.push(partBounds.clone());if(!handGear(part))physicalBounds.union(partBounds);}}mesh.instanceMatrix.needsUpdate=true;}
  if(smooth&&fxStep)smooth.update(showFx&&clip!=='cast'?cleanArt(s.art):[],goat?0:s.reference,clip);
  if(smooth&&fxStep&&showFx&&!detachedCast&&castClock>=0&&castClock<durations.cast){castLayer??=smoothFX(root,u);const cs=clip==='cast'&&Math.abs(clock-castClock)<.001?s:rt.sample({star:u.star,clip:'cast',time:castClock,actorIndex:goatIndex,training:false});if(u.key==='mavka'){let art=[];if(singleHealArt&&healCast?.target){const t=healCast.target;root.updateWorldMatrix(true,false);root.worldToLocal(healPoint.set(t.px,GY,t.pz));const pos=healPoint.toArray();pos[1]=0;art=mapMavkaHealArt(cs.art,pos,healCast);}castLayer.update(art,0,'cast',null);}else castLayer.update(u.key==='sirko'&&clip!=='cast'?(cleanArt(cs.art)||[]).filter(o=>!(o[0]===6&&o[5]?.kind==='seal'&&o[5]?.mode==='aura')):cleanArt(cs.art),goat?0:cs.reference,'cast',castTarget);}else if(fxStep)castLayer?.update([],0,'cast');
  if(fxStep){const particles=showFx&&!goat&&!asset.live&&!s.art?.length&&['attack','cast','hit','victory'].includes(clip)?s.particles.slice(0,96):[];fx.count=particles.length;particles.forEach((f,i)=>{tmp.compose(p.fromArray(f.p),q.fromArray(f.rot||[0,0,0,1]),v.fromArray(f.scale||[f.s,f.s,f.s]).multiplyScalar(.5));fx.setMatrixAt(i,tmp);fx.setColorAt(i,color.set(f.col));});if(particles.length){fx.instanceMatrix.needsUpdate=true;if(fx.instanceColor)fx.instanceColor.needsUpdate=true;}}
 }
 sample(false,true);
 // All sizes are measured from visible idle geometry, not stowed props or effects.
 // One cell is one world unit. The circumscribed horizontal idle diameter must fit even when rotated.
 const baked=asset.metrics?.[u.star];
 const safeBaked=goat?null:baked;
 const envelope=safeBaked?new THREE.Box3(new THREE.Vector3().fromArray(safeBaked.min),new THREE.Vector3().fromArray(safeBaked.max)):idleBounds;
 const size=envelope.getSize(new THREE.Vector3()),center=envelope.getCenter(new THREE.Vector3());
 const idleDiameter=2*Math.sqrt(idleBoxes.reduce((r,b)=>Math.max(r,cornerRadiusSquared(b.min.x,b.max.x,b.min.z,b.max.z,center.x,center.z)),0));
 const diameter=safeBaked?(safeBaked.rawDiameter??Math.hypot(size.x,size.z)):idleDiameter;
 const scale=unitScale(size.y,diameter,u.star,u.key)*(ghost?.68:1);
 root.scale.setScalar(scale);root.position.set(-center.x*scale,-(safeBaked?.ground??idleBounds.min.y)*scale,-center.z*scale);
 const height=size.y*scale;
 const physical=physicalBounds.isEmpty()?idleBounds:physicalBounds,cs=physical.getSize(new THREE.Vector3()),cc=physical.getCenter(new THREE.Vector3());
 const footprint={x:Math.max(.13,cs.x*scale/2),z:Math.max(.13,cs.z*scale/2),cx:(cc.x-center.x)*scale,cz:(cc.z-center.z)*scale};
 // Measure forward extension in the strike pose. Do not count offstage props or VFX.
 let attackHit=.42,reach=.24;
 const reachKey=u.key+':'+u.star+':'+(ghost?'spirit':'normal')+':'+(goatIndex??'');const cached=reachCache.get(reachKey);
 if(safeBaked&&(u.T.melee??u.T.rng<2)){attackHit=safeBaked.attackHit;reach=Math.max(.12,Math.min(.85,u.T.rng*.48,safeBaked.peak*scale-center.z*scale-(footprint.cz+footprint.z)+.065));}else if(cached){({attackHit,reach}=cached);}else if(u.T.melee??u.T.rng<2){let peak=-Infinity;for(const fraction of [.18,.27,.36,.45,.54,.63,.72]){const pose=rt.sample({star:u.star,clip:'attack',time:durations.attack*fraction,attackVariant:1,actorIndex:goatIndex,training:false});goatNormalize(pose.joints);const joints=new Map(pose.joints.map(j=>[j.name,new THREE.Matrix4().fromArray(j.matrix)]));let front=-Infinity;for(const part of selectedParts){const j=joints.get(part.j);if(hidden(part,j))continue;local.compose(p.fromArray(part.c),q.identity(),v.fromArray(part.s));tmp.multiplyMatrices(j,local);front=Math.max(front,partBounds.copy(unitBox).applyMatrix4(tmp).max.z*scale);}if(front>peak){peak=front;attackHit=fraction;}}
 reach=Math.max(.12,Math.min(.85,u.T.rng*.48,peak-center.z*scale-(footprint.cz+footprint.z)+.065));reachCache.set(reachKey,{attackHit,reach});}
 function set(c){if(clip!==c){if(goat){goatPrevious.clear();for(const [name,m] of world)if(name.startsWith(goatPrefix))goatPrevious.set(name,m.clone());goatBlend=0;}clip=c;clock=c==='walk'&&goat?goatTravel:0;acc=1;}}
 let previousStatus=null;const tint=new THREE.Color();
 function updateTint(){const kind=u.statusVisual||'';if(kind===previousStatus)return;previousStatus=kind;for(const {mesh,parts,baseMaterial} of batches){mesh.material=kind==='poison'?poisonMaterial(baseMaterial):baseMaterial;parts.forEach((part,i)=>{color.set(part.col);if(u.summonType)color.lerp(tint.set(SUMMON_PALETTE[u.summonType].base),ghost?.78:.58);if(kind&&STATUS_COLORS[kind])color.lerp(tint.set(STATUS_COLORS[kind]),kind==='poison'?.78:.43);mesh.setColorAt(i,color);});if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}}
 function update(dt,alpha=1){updateTint();refreshDurations();if(goat){updateGoat(dt,alpha);return;}if(!u.alive){if(!death){death=true;set('death');}clock+=dt;}else{if(death){death=false;clip='idle';clock=0;acc=1;}const atk=u.atkT||0,cast=u.castT||0;
   if(cast>prevCast+.2){set('cast');clock=0;castClock=0;castTarget=u.fxTarget||u.target;healCast=u.mavkaHeal;detachedCast=!!u.worldCast;}else if((u.attackSeq||0)!==prevSeq||atk>prevAtk+.2){variant++;set('attack');clock=0;}else if(u.hurt>.8&&clip!=='attack'&&clip!=='cast'&&u.stun<=0){set('hit');clock=0;u.hurt=.5;}else if(u.cheer>0)set('victory');else if(u.stun>0)set('stun');else if(u.jump)set('jump');else if(u.moving&&!u.wind&&!(u.lock>0))set('walk');else if(!['attack','cast','hit','victory'].includes(clip)||clock>=durations[clip])set(u.moving?'walk':'idle');
   u.hurt=Math.max(0,(u.hurt||0)-dt*4);prevAtk=atk;prevCast=cast;prevSeq=u.attackSeq||0;clock+=dt*(clip==='attack'?Math.max(1,(durations.attack||1)/Math.max(.05,u.attackCycle||1/u.T.as)):1);u.atkT=Math.max(0,atk-dt*3.4);u.castT=Math.max(0,cast-dt*1.5);
  }if(castClock>=0){castClock+=dt;if(!u.alive||castClock>=durations.cast){castClock=-1;castTarget=null;healCast=null;}}acc+=dt;fxAcc+=dt;if(acc<1/60)return;acc%=1/60;const fxStep=fxAcc>=1/30;if(fxStep)fxAcc%=1/30;sample(true,false,fxStep);}
 function updateGoat(dt,alpha=1){
   const dx=u.px-goatLastX,dz=u.pz-goatLastZ,travel=Math.hypot(dx,dz);goatLastX=u.px;goatLastZ=u.pz;
   goatMoveHold=u.moving&&travel>.0005?.12:Math.max(0,goatMoveHold-dt);
   const moving=goatMoveHold>0&&!u.wind&&!(u.lock>0),seq=u.attackSeq||0,castSeq=u.goatCastSeq||0;
   if(!u.alive){if(!death){death=true;set('death');}}
   else{
     if(death){death=false;set('idle');}
     if(u.stun>0){set('stun');castClock=-1;}
     else if(u.jump)set('jump');
     else if(!u.summoned&&castSeq!==prevGoatCast){set('cast');clock=0;castClock=0;castTarget=null;detachedCast=false;}
     else if(seq!==prevSeq){variant++;set('attack');clock=0;}
     else if(u.cheer>0)set('victory');
     else if(clip==='cast'&&clock<durations.cast&&u.lock>0){}
     else if(clip==='attack'&&(u.wind||clock<durations.attack&&!moving)){}
     else if(moving)set('walk');
     else if(u.hurt>.8&&clip!=='hit'){set('hit');u.hurt=.5;}
     else if(clip!=='hit'||clock>=durations.hit)set('idle');
     u.hurt=Math.max(0,(u.hurt||0)-dt*4);u.atkT=Math.max(0,(u.atkT||0)-dt*3.4);u.castT=Math.max(0,(u.castT||0)-dt*1.5);
   }
   prevSeq=seq;prevGoatCast=castSeq;
   if(clip==='walk'){if(alpha<goatLastAlpha||travel>.0005)goatPrevTravel=goatTravel;const step=Math.min(travel,.12)/1.02*(durations.walk||1);goatTravel+=step;clock=goatPrevTravel+(goatTravel-goatPrevTravel)*alpha;}else clock+=dt*(clip==='attack'?Math.max(1,(durations.attack||1)/Math.max(.05,u.attackCycle||1/u.T.as)):1);
   if(castClock>=0){castClock+=dt;if(!u.alive||castClock>=durations.cast){castClock=-1;castTarget=null;}}
   goatLastAlpha=alpha;goatBlend=Math.min(1,goatBlend+dt/.10);acc+=dt;fxAcc+=dt;if(acc>=1/60){acc%=1/60;const fxStep=fxAcc>=1/30;if(fxStep)fxAcc%=1/30;sample(true,false,fxStep);}
 }
 function socketAt(name,action,time){const pose=rt.sample({star:u.star,clip:action,time,attackVariant:Math.max(0,variant),training:false});const joint=pose.joints.find(j=>j.name===name);if(!joint)return null;root.updateWorldMatrix(true,false);const mat=new THREE.Matrix4().fromArray(joint.matrix);return new THREE.Vector3().setFromMatrixPosition(mat).applyMatrix4(root.matrixWorld);}
 function reset(){goatPrevious.clear();goatBlend=1;goatTravel=0;goatPrevTravel=0;goatLastAlpha=0;fxAcc=0;goatLastX=u.px;goatLastZ=u.pz;goatMoveHold=0;prevGoatCast=u.goatCastSeq||0;detachedCast=false;castClock=-1;castTarget=null;healCast=null;clip='idle';clock=0;acc=1;prevAtk=0;prevCast=0;prevSeq=u.attackSeq||0;variant=-1;death=false;sample(false);}
 function shatter(){root.updateWorldMatrix(true,true);const count=batches.reduce((n,b)=>n+b.parts.length,0),step=Math.max(1,Math.ceil(count/140));let k=0;for(const {mesh,parts} of batches)for(let i=0;i<parts.length;i++){if(k++%step)continue;mesh.getMatrixAt(i,tmp);tmp.premultiply(mesh.matrixWorld);tmp.decompose(p,q,v);if(v.lengthSq()<1e-8)continue;const dx=p.x-u.px,dz=p.z-u.pz,angle=Math.atan2(dz,dx);P(p.x,p.y,p.z,Math.cos(angle)*2,1.3+Math.random()*2,Math.sin(angle)*2,1.3+Math.random()*.5,Math.min(.13,Math.max(.035,(v.x+v.y+v.z)/3)),parts[i].col,-14,{bounce:.4,voxel:true});}}
 function dispose(){smooth?.dispose();castLayer?.dispose();for(const m of ghostMaterials){poisonMaterials.get(m)?.dispose();m.dispose();}for(const {mesh} of batches){mesh.dispose();}fx.material.dispose();fx.dispose();root.clear();}
 return {root,update,reset,shatter,dispose,socketAt,height,footprint,radius:Math.min(.48,diameter*scale/2),reach,attackHit,get attackDuration(){return durations.attack},get castDuration(){return durations.cast},native:!!asset.live,singleHealArt};
}
