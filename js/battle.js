import {match,human,settle,damage,botBoard} from './match.js';
import {prefetchMotion} from './forge-baked.js';
import {isMelee,inRange,approach,faceToward,move,separate,landing,surfaceDistance,chooseTarget,freeAt,radius} from './collision.js';
import * as THREE from 'three';
import {CLSCOL,TYPES,modsFrom,stats,synCalc} from './data.js';
import {P,burst,flashLight,ftext,later,ring,rise,shake} from './fx.js';
import {nextRound,spawnEnemies} from './game.js';
import {DIE_T,MV,resetPose,createUnit,destroyMesh} from './heroes.js';
import {BOX,scene} from './scene.js';
import {state} from './state.js';
import {refreshAll,refreshHUD,setShop} from './ui.js';
import {$,GY,clamp,pick,rnd,toast} from './util.js';
import {flameCols} from './world.js';
import {chooseMavkaHealTarget,MAVKA_HEAL_ARRIVAL} from './mavka-heal.mjs';
import {assets} from './forge-assets.js';
import {smoothFX} from './smooth-fx.js';
import {WORLD_CASTS,castAnchor,startWorldCast,groundZone,updateWorldCastFX,clearWorldCastFX} from './world-cast-fx.js';

let battleT=0;
let endTimer=null;
/* таймер переходу до наступного раунду; скасовуємо, якщо гру перезапустили */
export function cancelEnd(){if(endTimer){clearTimeout(endTimer);endTimer=null;}}
export const CAST={};
export const projs=[];
const PROJ_GEOM=new THREE.SphereGeometry(1,8,6);
function applyPoison(src,t){if(!t.alive||t.banish)return;t.poison??=[];if(t.poison.length>=5)t.poison.shift();t.poison.push({src,left:src.key==='masha'?4:3.5,tick:0});t.statusVisual='poison';}
export function clearProjs(){for(const p of projs)dropProj(p.m);projs.length=0;clearPieImpacts();clearWorldCastFX();}
export const foes=u=>state.battleUnits.filter(o=>o.alive&&!o.banish&&o.team!==u.team);
export const friends=u=>state.battleUnits.filter(o=>o.alive&&!o.banish&&o.team===u.team);
export const dist=(a,b)=>Math.hypot(a.px-b.px,a.pz-b.pz);
export const nearest=(u,l)=>{let b=null,bd=1e9;for(const o of l){const d=dist(u,o);if(d<bd){bd=d;b=o;}}return b;};
export const here=u=>({x:u.px,y:GY+.05,z:u.pz});
export function hit(src,t,dmg,o={}){
  if(!t.alive||t.banish||state.phase!=='battle')return;
  let d=Math.round(dmg*(!o.spell&&!o.periodic?1-fearWeakness(src):1));
  if(t.shield>0){const a=Math.min(t.shield,d);t.shield-=a;d-=a;}
  if(t.key==='hedgehog'){const toward=Math.atan2(src.px-t.px,src.pz-t.pz),delta=Math.abs(Math.atan2(Math.sin(toward-t.face),Math.cos(toward-t.face))),i=t.star-1;if(delta>Math.PI*2/3){d=Math.round(d*(1-[.2,.3,.4][i]));t.backDamage=(t.backDamage||0)+d;if(t.backDamage>=t.maxhp*.2){t.backDamage-=t.maxhp*.2;later(0,()=>{if(t.alive&&state.phase==='battle')CAST.hedgehog(t);});}}else if(delta>Math.PI/3)d=Math.round(d*(1-[.1,.15,.2][i]));}
  if(t.lifeUntil>battleT)d=Math.min(d,Math.max(0,t.hp-1));else if(d>=t.hp){const saver=friends(t).find(v=>v.key==='magpie'&&!v.lifeUsed);if(saver){saver.lifeUsed=true;t.lifeUntil=battleT+5;d=Math.max(0,t.hp-1);ring(here(t),['#f5d378','#60f5aa'],.7,30,.8,.06);ftext({x:t.px,y:GY+t.hgt+.4,z:t.pz},'Хрест життя','#aaffc8');}}
  if(d>=t.hp&&t.key==='goats'&&!t.summoned&&t.star>=2&&!t.goatSaved){const guard=state.summons.find(v=>v.alive&&v.summonType==='goat'&&v.owner===t);if(guard){t.goatSaved=true;die(guard);d=Math.max(0,t.hp-1);}}
  if(d>0&&!o.periodic&&!o.spell&&!src.summoned&&src.mods.poison&&src.key!=='masha')applyPoison(src,t);
  t.hp-=d;t.flash=1;t.mana=Math.min(t.T.mana,t.mana+4*t.mods.mana);
  if(d>0&&!o.spell&&!o.periodic&&src.key==='greywolf'&&!src.summoned){src.wolfStacks=(src.wolfStacks||0)+1;src.atk=src.baseAtk+src.wolfStacks*[3,4,5][src.star-1];}
  if(d>0){t.hurt=1;if(t.rig)MV.play(t,'hit',1.6,true);}
  const c=CLSCOL[src.T.cls[0]];
  if(!src.forge?.native)burst({x:t.px,y:GY+.7,z:t.pz},[c,'#ffffff'],o.spell?14:7,2.4,.09,.45,3);
  ftext({x:t.px,y:GY+1.6*t.sc,z:t.pz},d>0?String(d):'🛡',o.spell?'#ffd23f':'#ffffff');
  if(t.hp<=0){if(src.key==='kotsky'&&src.star>=2&&!src.summoned){src.fearKills=Math.min(3,(src.fearKillsUntil>battleT?src.fearKills||0:0)+1);src.fearKillsUntil=battleT+5;}die(t,!!o.noCaustic);}
}
/* Смерть не вибух, а падіння: тіло складається DIE_T секунд, і лише потім
   розсипається на кубики (shatterUnit у heroes.js, звідти ж і сама поза падіння). */
export function die(u,noCaustic=false){
  if(!u.alive)return;u.alive=false;u.bar.group.visible=false;u.route=null;
  if(u.summonType==='illusion'&&u.owner?.star===3){for(const e of foes(u))if(dist(u,e)<1.2){e.route=null;e.target=null;e.replan=0;}ring(here(u),['#a78bfa','#d8b4fe'],1.2,18,.5,.065);}
  if(u.caustic&&u.caustic.until>battleT&&!noCaustic){const owner=u.caustic.owner;u.caustic=null;ring(here(u),['#c8d86a','#e9c789'],1,24,.5,.08);for(const v of foes(owner))if(v!==u&&dist(u,v)<=1)hit(owner,v,owner.atk*1.2,{spell:true,noCaustic:true});}
  u.poison=[];u.caustic=null;u.statusVisual='';u.dying=DIE_T;u.dyingK=0;u.wind=null;u.jump=null;u.kb=null;u.dot=null;u.moving=0;
  if(u.rig)MV.play(u,'hit',1.3);
  shake(.08);
}
function fearWeakness(u){if(!u?.alive||u.banish)return 0;let reduction=0;for(const cat of state.battleUnits){if(cat.key!=='kotsky'||!cat.alive||cat.banish||cat.summoned||cat.team===u.team)continue;const i=cat.star-1;if(dist(cat,u)>[2,2,2.8][i])continue;reduction=Math.max(reduction,[.10,.15,.20][i]+(cat.fearKillsUntil>battleT?(cat.fearKills||0)*.05:0));}return reduction;}
const PIE_GEOM=new THREE.CylinderGeometry(1,1,1,20),pieImpacts=[];
function originalPieImpact(p,pos){const track=assets.masha?.impactArt?.[p.src.star]?.[p.spell?'cast':'attack'];if(!track?.art?.length)return false;
 const root=new THREE.Group();root.position.set(pos.x,GY,pos.z);root.scale.set(.88,Math.max(.25,(pos.y-GY)/1.28),.88);scene.add(root);
 const layer=smoothFX(root,p.src);pieImpacts.push({root,layer,track,age:0});layer.update(track.art[0],0,'impact');return true;
}
function clearPieImpacts(){for(const x of pieImpacts){x.layer.dispose();scene.remove(x.root);}pieImpacts.length=0;}
function firePie(src,t,dmg,spell,release){
 if(!t?.alive||t.banish||state.phase!=='battle')return;
 const m=new THREE.Group(),size=spell?.19:.125;
 for(const [y,r,h,c] of [[-.055,.78,.045,'#945224'],[-.018,1,.04,'#c27b36'],[.020,.94,.037,'#e6a14c'],[.052,.78,.028,'#ffd181']]){const layer=new THREE.Mesh(PIE_GEOM,new THREE.MeshStandardMaterial({color:c,roughness:.8}));layer.position.y=y;layer.scale.set(size*r,h,size*r*.86);m.add(layer);}
 const socket=src.forge?.socketAt?.('Pie',spell?'cast':'attack',Math.max(0,release-.025));
 const start=socket&&socket.y>GY?socket:new THREE.Vector3(src.px+Math.sin(src.face)*.23,GY+src.hgt*.66,src.pz+Math.cos(src.face)*.23);
 m.position.copy(start);scene.add(m);projs.push({m,src,t,dmg,kind:'pie',color:'#f8cb7d',spell,age:0,flight:spell?.48:.35,start:start.clone(),end:new THREE.Vector3(t.px,GY+t.hgt*.58,t.pz)});
}
function impactPie(p){
 const pos={x:p.end.x,y:p.end.y,z:p.end.z},ground={x:pos.x,y:GY+.035,z:pos.z};
 const native=originalPieImpact(p,pos),cols=['#fff5cf','#ffd98c','#ffad43','#e46c29'];
 flashLight(pos.x,pos.z,'#ffb56a',p.spell?75:24);if(!native){burst(pos,cols,p.spell?36:14,p.spell?3:1.55,p.spell?.12:.065,p.spell?.75:.34,p.spell?2.5:1.1,-5);
 if(p.spell){rise(ground,['#a975b3','#e5b27a'],16,.40,1.05,.75,.11);flashLight(pos.x,pos.z,'#ffb56a',75);}}
 const victims=p.spell?foes(p.src).filter(v=>Math.hypot(v.px-pos.x,v.pz-pos.z)<=1.15):[p.t].filter(v=>v.alive&&!v.banish);
 for(const v of victims){hit(p.src,v,p.dmg,{spell:p.spell});if(v.alive&&!p.src.summoned)applyPoison(p.src,v);if(p.spell&&p.src.star>=2)v.slowT=1.5;}
}
export function fireProj(src,t,dmg,kind,color,spell){
  const m=new THREE.Mesh(PROJ_GEOM,new THREE.MeshBasicMaterial({color}));
  if(kind==='arrow')m.scale.set(.06,.06,.42);else if(kind==='pie')m.scale.set(.23,.095,.23);else m.scale.setScalar(.2);
  m.position.set(src.px,GY+.9*src.sc,src.pz);scene.add(m);
  projs.push({m,src,t,dmg,kind,color,spell,sp:11});
}
export function fireMavkaBolt(src,t){
  const g=new THREE.Group(),col='#9dffc4';
  const core=new THREE.Mesh(PROJ_GEOM,new THREE.MeshBasicMaterial({color:'#e8fff0'}));core.scale.setScalar(.16);g.add(core);
  const halo=new THREE.Mesh(PROJ_GEOM,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.45}));halo.scale.setScalar(.3);g.add(halo);
  const h=(src.rig&&MV)?MV.hand(src):null;
  const hp=h||{x:src.px+Math.sin(src.face)*.3,y:GY+1.0*src.sc,z:src.pz+Math.cos(src.face)*.3};
  g.position.set(hp.x,hp.y,hp.z);scene.add(g);
  burst({x:hp.x,y:hp.y,z:hp.z},[col,'#ffffff'],8,1.6,.07,.35,2);
  projs.push({m:g,src,t,dmg:src.atk,kind:'bolt',color:col,spell:false,sp:12,bolt:true});
}
function dropProj(m){scene.remove(m);m.traverse(o=>{if(o.material)o.material.dispose();});}
export function updateProjs(dt){
  for(let i=pieImpacts.length-1;i>=0;i--){const x=pieImpacts[i];x.age+=dt;if(x.age>=x.track.duration||state.phase==='prep'){x.layer.dispose();scene.remove(x.root);pieImpacts.splice(i,1);}else x.layer.update(x.track.art[Math.min(x.track.n-1,Math.floor(x.age/x.track.duration*(x.track.n-1)))],0,'impact');}
  for(let i=projs.length-1;i>=0;i--){
    const p=projs[i];
    if(p.kind==='pie'&&p.flight){if(state.phase!=='battle'){dropProj(p.m);projs.splice(i,1);continue;}p.age+=dt;const k=Math.min(1,p.age/p.flight);if(p.t.alive&&!p.t.banish)p.end.set(p.t.px,GY+p.t.hgt*.58,p.t.pz);p.m.position.lerpVectors(p.start,p.end,k);p.m.position.y+=Math.sin(Math.PI*k)*(p.spell?.55:.29);p.m.rotation.set(k*7,k*4,Math.sin(k*6)*.24);if(k>=1){impactPie(p);dropProj(p.m);projs.splice(i,1);}else P(p.m.position.x,p.m.position.y,p.m.position.z,0,-.12,0,.2,.04,p.color,0);continue;}
    if(!p.t.alive||state.phase==='prep'){scene.remove(p.m);dropProj(p.m);projs.splice(i,1);continue;}
    const tx=p.t.px,ty=GY+.8,tz=p.t.pz,dx=tx-p.m.position.x,dy=ty-p.m.position.y,dz=tz-p.m.position.z,d=Math.hypot(dx,dy,dz),st=p.sp*dt;
    if(d<=st+.12){if(p.kind==='pie'){p.end=new THREE.Vector3(p.t.px,GY+p.t.hgt*.58,p.t.pz);impactPie(p);}else hit(p.src,p.t,p.dmg,{spell:p.spell});scene.remove(p.m);dropProj(p.m);projs.splice(i,1);continue;}
    p.m.position.x+=dx/d*st;p.m.position.y+=dy/d*st;p.m.position.z+=dz/d*st;p.m.lookAt(tx,ty,tz);if(p.bolt){p.m.rotation.z+=dt*14;p.m.children[1].scale.setScalar(.26+Math.sin(performance.now()*.03)*.05);}
    P(p.m.position.x,p.m.position.y,p.m.position.z,rnd(-.3,.3),rnd(-.2,.4),rnd(-.3,.3),.3,.07,p.color,0);
  }
}
CAST.bogatyr=u=>{
  const p=here(u);ring(p,['#c9a24a','#8a6a3a','#e8e0c8'],1.7,36,.5,.16);burst({x:p.x,y:GY+.2,z:p.z},['#8a6a3a','#6b5030','#c9a24a'],20,3,.12,.7,5);shake(.16);
  for(const o of foes(u))if(dist(u,o)<=1.8){hit(u,o,u.atk*2*u.mods.spell,{spell:true});o.stun=Math.max(o.stun||0,1.3);}
};
CAST.strilets=u=>{const t=u.target;if(!t)return;for(let i=0;i<3;i++)later(i*.14,()=>{if(u.alive&&t.alive)fireProj(u,t,u.atk*1.35*u.mods.spell,'arrow','#ffd23f',true);});};
CAST.domovyk=u=>{
  u.shield=(120+u.atk*4)*u.mods.spell;u.shieldT=5;const p=here(u);
  if(!u.forge?.native){ring(p,['#ffd23f','#fff3a0'],1.1,24,.5,.1);rise({x:p.x,y:GY+.2,z:p.z},['#ffd23f','#fff3a0','#ffffff'],26,.55,3,1,.1);}
  ftext({x:p.x,y:GY+1.8*u.sc,z:p.z},'Щит','#ffd23f');
};
export const bflies=[];
export function healAlly(o,heal,nativeVisual=false){
  if(!o.alive)return;
  o.hp=Math.min(o.maxhp,o.hp+heal*Math.max(.5,1-(o.poison?.length||0)*.10));o.healFX=.7;
  if(!nativeVisual)rise({x:o.px,y:GY+.2,z:o.pz},['#4ed07a','#9bffb0','#ffffff','#ff9fc0'],MV?6:16,.4,2.4,1.1,.1);
  ftext({x:o.px,y:GY+1.6*o.sc,z:o.pz},'+'+Math.round(heal),'#7dff9a');
}
CAST.mavka=u=>{
 const target=chooseMavkaHealTarget(u,friends(u));
 if(!target)return false;
 const heal=(60+u.atk*3)*u.mods.spell,cast={target,arrived:false,failed:false};
 u.mavkaHeal=cast;u.fxTarget=target;u.lock=MAVKA_HEAL_ARRIVAL;
 if(target!==u)u.face=Math.atan2(target.px-u.px,target.pz-u.pz);
 if(u.rig)MV.play(u,'skill2',2.4);
 later(MAVKA_HEAL_ARRIVAL,()=>{
  if(state.phase!=='battle'||!u.alive||u.banish||!target.alive||target.banish||target.hp>=target.maxhp){cast.failed=true;return;}
  healAlly(target,heal,!!u.forge?.singleHealArt);cast.arrived=true;
  if(!u.forge?.singleHealArt)ring(here(target),['#9dffd9','#5af5c0'],.55,64,.55,.045);
 });
};
export function updateFx(dt,t){
  updateWorldCastFX(dt,state.phase==='battle');
  for(let i=bflies.length-1;i>=0;i--){
    const b=bflies[i],o=b.to,g=b.g;b.t+=dt/b.dur;
    const k=Math.min(1,b.t),e=k*k*(3-2*k);
    const ex=o.px,ey=GY+.9*o.sc,ez=o.pz;
    const dx=ex-b.sx,dz=ez-b.sz,l=Math.hypot(dx,dz)||1,ux=-dz/l,uz=dx/l;
    const amp=.32*Math.sin(Math.PI*k),ph=k*7+b.k*1.05;
    const px=b.sx+dx*e+ux*Math.cos(ph)*amp,pz=b.sz+dz*e+uz*Math.cos(ph)*amp;
    const py=b.sy+(ey-b.sy)*e+.3*Math.sin(Math.PI*k)+Math.sin(ph)*amp*.6;
    const fy=Math.atan2(px-g.position.x,pz-g.position.z);
    if(k>0&&(px!==g.position.x||pz!==g.position.z))g.rotation.y=fy;
    g.position.set(px,py,pz);
    MV.flapButterfly(g,t*32+b.k);
    if(Math.random()<dt*22)P(px+rnd(-.05,.05),py,pz+rnd(-.05,.05),rnd(-.15,.15),rnd(-.3,.1),rnd(-.15,.15),.55,.07,pick(['#9dffd9','#5af5c0','#c8ffe8']),0);
    if(k>=1){
      scene.remove(g);bflies.splice(i,1);
      healAlly(o,b.heal);
      if(o.alive){
        burst({x:o.px,y:GY+.8*o.sc,z:o.pz},['#9dffd9','#c8ffe8','#5af5c0'],6,1.8,.08,.6,2.5,-4);
        ring({x:o.px,y:GY+.2,z:o.pz},['#9dffd9','#5af5c0'],.9,10,.5,.08);
      }
    }
  }
}
CAST.vovkulaka=u=>{
  const t=foes(u).sort((a,b)=>dist(u,b)-dist(u,a))[0];if(!t)return;
  const dst=landing(u,t,state.battleUnits);if(!dst)return;
  u.jump={t:0,dur:.5,sx:u.px,sz:u.pz,ex:dst.x,ez:dst.z,tg:t};
  burst(here(u),['#8a8d96','#ffffff'],12,2.5,.1,.5,3);
};
export function landWolf(u){
  const t=u.jump.tg;u.jump=null;u.jy=0;separate(state.battleUnits,16);
  ring(here(u),['#c9b27c','#8a8d96','#ff4a4a'],1.5,30,.45,.14);burst({x:u.px,y:GY+.3,z:u.pz},['#ff4a4a','#ffffff'],16,3,.1,.6,4);shake(.12);
  if(t.alive&&!t.banish&&surfaceDistance(u,t)<=.85){hit(u,t,u.atk*2.2*u.mods.spell,{spell:true});t.dot={kind:'bleed',src:u,dps:u.atk*.5*u.mods.spell,t:3,acc:0};}
}
CAST.vodyanyk=u=>{
  const t=u.target;if(!t)return;const c={x:t.px,y:GY+.05,z:t.pz};
  ring(c,['#4cc2ff','#a8e8ff','#ffffff'],2.5,44,.6,.16);burst({x:c.x,y:GY+.3,z:c.z},['#4cc2ff','#a8e8ff','#ffffff'],26,3.2,.12,.8,6);
  for(const o of foes(u)){const d=dist(t,o);if(d<=2.5){hit(u,o,u.atk*1.8*u.mods.spell,{spell:true});const dx=o.px-t.px,dz=o.pz-t.pz,l=Math.hypot(dx,dz)||1;o.kb={vx:dx/l*4,vz:dz/l*4,t:.25};}}
  shake(.1);
};
export function lightning(x,z){
  for(let k=0;k<26;k++)P(x+rnd(-.12,.12),GY+k*.5,z+rnd(-.12,.12),rnd(-.3,.3),0,rnd(-.3,.3),rnd(.25,.5),rnd(.16,.3),pick(['#ffffff','#fff3a0','#9fd8ff']),0);
  burst({x,y:GY+.2,z},['#ffffff','#fff3a0','#9fd8ff'],22,4,.11,.6,5);ring({x,z},['#9fd8ff','#ffffff'],1.2,22,.35,.1);
  flashLight(x,z,'#bfe3ff',160);shake(.14);
}
CAST.volkhv=u=>{
  const ts=foes(u).sort((a,b)=>dist(u,a)-dist(u,b)).slice(0,3);
  ts.forEach((t,i)=>later(i*.16,()=>{if(!t.alive)return;lightning(t.px,t.pz);hit(u,t,u.atk*2.6*u.mods.spell,{spell:true});}));
  rise({x:u.px,y:GY+1.4,z:u.pz},['#ffe46b','#ffffff'],14,.3,2,.7,.08);
};
CAST.zmey=u=>{
  const t=u.target;if(!t)return;const dx=t.px-u.px,dz=t.pz-u.pz,l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l;
  const ox=u.px+nx*.7,oy=GY+1.2*u.sc,oz=u.pz+nz*.7;
  if(!u.forge?.native)for(let i=0;i<110;i++){const a=rnd(-.4,.4),s=rnd(5,10),c=Math.cos(a),sn=Math.sin(a),vx=(nx*c-nz*sn)*s,vz=(nx*sn+nz*c)*s;
    P(ox,oy+rnd(-.1,.1),oz,vx,rnd(-.4,1.2),vz,rnd(.4,.85),rnd(.2,.36),pick(flameCols),1.5,{drag:1.1});}
  for(const o of foes(u)){const ex=o.px-u.px,ez=o.pz-u.pz,d=Math.hypot(ex,ez);if(d>4.4||d<.01)continue;
    if((ex*nx+ez*nz)/d>.78){hit(u,o,u.atk*2.2*u.mods.spell,{spell:true});if(!u.forge?.native)rise({x:o.px,y:GY+.3,z:o.pz},flameCols,12,.3,3,.9,.14);}}
  flashLight(u.px+nx*2,u.pz+nz*2,'#ff9a3a',70);shake(.12);
};
// Exact mechanics available in the versioned export metadata. Others remain pending.
CAST.bull=u=>{
 const t=u.target;if(!t?.alive||t.banish)return false;const i=u.star-1,a=u.castAnchor||castAnchor(u,t);
 const impact=.85+.34+.47*Math.min(5.8,Math.hypot(a.tx-a.x,a.tz-a.z))/5.8;u.face=a.face;u.lock=impact;
 later(impact,()=>{if(state.phase!=='battle'||!u.alive||u.banish)return;
 const zone={x:a.tx,z:a.tz,r:[1,1.25,1.5][i],t:[2.6,2.9,3.2][i],team:u.team};state.zones.push(zone);
 groundZone('resin',zone.x,zone.z,zone.r,zone.t);
 if(t.alive&&!t.banish&&Math.hypot(t.px-zone.x,t.pz-zone.z)<=zone.r)t.stun=Math.max(t.stun||0,[.8,1,1.2][i]);
 });
 return true;
};
// Summons are real combat actors, not geometry attached to the caster.
function spawnCombat(owner,source,type,hp,atk){
 const used=new Set(state.summons.filter(v=>v.alive&&v.owner===owner&&v.summonType==='goat').map(v=>v.goatIndex));
 const goatIndex=type==='goat'?Array.from({length:2*owner.star},(_,i)=>i+1).find(i=>!used.has(i)):0;
 if(type==='goat'&&!goatIndex)return null;
 const unit=createUnit(type==='chick'?owner.key:source.key,type==='chick'?owner.star:source.star,owner.team,false,{summonType:type,goatIndex});
 const min=radius(unit)+radius(source)+.04;let spot=null;
 for(const extra of [0,.16,.34,.58,.86,1.18,1.6,2.1,2.7]){for(let i=0;i<24;i++){const a=i*Math.PI/12+owner.id*.73,d=min+extra,x=source.px+Math.sin(a)*d,z=source.pz+Math.cos(a)*d;if(Math.abs(x)>4-radius(unit)||Math.abs(z)>4-radius(unit)||!freeAt(unit,x,z,state.battleUnits))continue;spot={x,z};break;}if(spot)break;}
 if(!spot){destroyMesh(unit);return null;}
 Object.assign(unit,{slot:{kind:'board',x:0,z:0},px:spot.x,pz:spot.z,owner,summoned:true,illusion:type==='illusion',expires:type==='illusion'?8:Infinity,alive:true,mods:{...source.mods},maxhp:Math.max(1,Math.round(hp)),hp:Math.max(1,Math.round(hp)),atk,baseAtk:atk,mana:0,cd:.05,face:source.face,retarget:0,shield:0,shieldT:0,lock:0,stun:0,rooted:false,banish:0,wind:null,jump:null,kb:null,dot:null,route:null,replan:0,blockedT:0,target:null});
 unit.mesh.position.set(unit.px,GY,unit.pz);unit.mesh.rotation.y=unit.face;
 state.summons.push(unit);state.battleUnits.push(unit);
 for(const enemy of foes(unit)){if(dist(enemy,unit)<=dist(enemy,enemy.target||enemy)+.35||!enemy.target?.alive||enemy.target.banish){enemy.target=null;enemy.route=null;enemy.replan=0;}}
 const cols=type==='illusion'?['#a78bfa','#c4b5fd','#f5e9ff']:['#a7d9ff','#f1faff'];if(type!=='chick'){if(type==='illusion')ring(here(unit),cols,.55,16,.55,.055);rise(here(unit),cols,type==='goat'?15:9,.25,1.3,.65,.065);}
 return unit;
}
CAST.fox=u=>{
 const t=u.target;if(!t?.alive||t.banish||t.summoned)return false;
 const a=u.castAnchor||castAnchor(u,t);u.face=a.face;u.lock=.72;t.lock=Math.max(t.lock||0,.72);
 later(.72,()=>{if(state.phase!=='battle'||!u.alive||u.banish||!t.alive||t.banish)return;
 // Banish at the actual target position on application; this position never follows another unit.
 const x=a.tx,z=a.tz;if(Math.hypot(t.px-x,t.pz-z)>.65)return;t.px=x;t.pz=z;t.astralAnchor={x,z};t.banish=2.5;t.mesh.visible=false;t.bar.group.visible=false;t.wind=null;t.target=null;t.route=null;t.moving=0;
 groundZone('astral',x,z,.56,2.5);
 for(const v of state.battleUnits)if(v.target===t){v.target=null;v.route=null;v.replan=0;if(v.wind?.t2===t)v.wind=null;}
 rise({x,y:GY+.05,z},['#7c3aed','#c084fc'],18,.35,1.6,1.1,.07);
 later(2.5,()=>{if(state.phase!=='battle'||!t.alive)return;t.px=x;t.pz=z;t.astralAnchor=null;t.banish=0;t.mesh.visible=true;t.bar.group.visible=true;t.replan=0;t.cd=Math.max(0,t.cd||0);
 const copy=spawnCombat(u,t,'illusion',t.maxhp*.5,t.atk*.5);if(copy){copy.target=t;copy.preferredTarget=t;copy.forceTargetT=1.1;ftext({x:copy.px,y:GY+copy.hgt+.4,z:copy.pz},'ІЛЮЗІЯ','#d8b4fe');}
 ring({x,y:GY+.05,z},['#a78bfa','#e9d5ff'],.75,22,.55,.07);});
 });return true;
};
const livingKids=u=>state.summons.filter(v=>v.alive&&v.summonType==='goat'&&v.owner===u);
function summonKids(u,count,revive=false){const i=u.star-1;let made=0;for(let k=0;k<count;k++){const kid=spawnCombat(u,u,'goat',u.maxhp*(revive?.3:.5),u.baseAtk*[.33,.36,.4][i]);if(kid)made++;else break;}return made;}
CAST.masha=u=>{const t=u.target;if(!t?.alive||t.banish)return false;const targets=[t,...foes(u).filter(v=>v!==t).sort((a,b)=>dist(u,a)-dist(u,b))].slice(0,u.star===3?3:1),cycle=u.star===3?1.25:1.55;u.lock=(targets.length-1)*cycle+cycle*.56+.48+.12;targets.forEach((v,i)=>{const release=(i+ .56)*cycle;later(release,()=>{if(u.alive&&!u.banish&&state.phase==='battle'){const aim=v.alive&&!v.banish?v:nearest(u,foes(u));if(aim)firePie(u,aim,u.atk*1.65*u.mods.spell,true,release);}});});};
CAST.goats=u=>{const n=[2,4,6][u.star-1]-livingKids(u).length;if(n<=0)return false;u.goatCastSeq=(u.goatCastSeq||0)+1;u.lock=.72+(n-1)*.13+.14;for(let i=0;i<n;i++)later(.72+i*.13,()=>{if(state.phase==='battle'&&u.alive&&!u.banish)summonKids(u,1);});return true;};

CAST.magpie=u=>{
 const i=u.star-1,all=friends(u),first=all.filter(v=>dist(u,v)<=u.T.rng).sort((a,b)=>a.hp/a.maxhp-b.hp/b.maxhp)[0]||u,chain=[first],seen=new Set(),max=[3,4,5][i];u.fxTarget=first;
 if(first!==u)u.face=Math.atan2(first.px-u.px,first.pz-u.pz);
 while(chain.length<max){const last=chain.at(-1),next=all.filter(v=>!chain.includes(v)&&dist(last,v)<=2.4).sort((a,b)=>a.hp/a.maxhp-b.hp/b.maxhp)[0];if(!next)break;chain.push(next);}
 u.lock=1.05;chain.forEach((v,k)=>later(.42+k*.15,()=>{if(!v.alive||state.phase!=='battle')return;healAlly(v,[150,270,486][i]*u.mods.spell);for(const e of foes(u))if(!seen.has(e)&&dist(v,e)<=1.1){seen.add(e);hit(u,e,[75,135,243][i],{spell:true});}}));
};
CAST.hedgehog=u=>{
 const i=u.star-1;u.quillStacks??=new Map();u.castT=1;u.fxTarget=null;
 for(const v of foes(u))if(dist(u,v)<=2){let n=u.quillStacks.get(v.id)||0;u.quillStacks.set(v.id,Math.min(5,n+1));hit(u,v,[25,45,80][i]+[15,25,40][i]*n,{spell:true});}
};
function caustic(u,t){if(t.alive)t.caustic={owner:u,until:battleT+3.5,slow:[.15,.20,.25][u.star-1]};}
CAST.crayfish=u=>{
 const t=u.target;if(!t||!t.alive)return;const dst=landing(u,t,state.battleUnits,Math.atan2(t.px-u.px,t.pz-u.pz));if(!dst)return;
 const sx=u.px,sz=u.pz,dx=dst.x-sx,dz=dst.z-sz,l=dx*dx+dz*dz||1,i=u.star-1;u.fxTarget=t;u.lock=.55;
 later(.34,()=>{if(!u.alive||state.phase!=='battle')return;for(const v of foes(u)){const a=clamp(((v.px-sx)*dx+(v.pz-sz)*dz)/l,0,1);if(Math.hypot(v.px-sx-a*dx,v.pz-sz-a*dz)<=.65){caustic(u,v);hit(u,v,u.atk*1.8*u.mods.spell,{spell:true});v.stun=Math.max(v.stun||0,[1.1,1.3,1.5][i]);}}
 const free=landing(u,t,state.battleUnits,Math.atan2(dx,dz));if(free){u.px=free.x;u.pz=free.z;u.face=free.face;}separate(state.battleUnits,12);
 if(u.star===3)for(let k=0;k<3;k++)later(k*.32,()=>{if(u.alive&&state.phase==='battle'){if(!u.forge?.native)ring(here(u),['#d5a56a','#8e6d44'],2,36,.48,.07);for(const v of foes(u))if(dist(u,v)<=2)hit(u,v,u.atk*.45*u.mods.spell,{spell:true});}});
 });
};

// Native Forge gameplay bindings. Numbers absent from the source are explicit prototype
// coefficients, not a claim of approved balance. All hits are real simulation events.
const combatActive=u=>u.alive&&state.phase==='battle';
const spellHit=(u,v,m=1.65)=>hit(u,v,u.atk*m*u.mods.spell,{spell:true});
const healAmount=u=>60+u.atk*3*u.mods.spell;
const castLater=(u,t,fn)=>later(t,()=>{if(combatActive(u))fn();});
const faceTarget=(u,t)=>{u.fxTarget=t;if(t!==u)u.face=Math.atan2(t.px-u.px,t.pz-u.pz);};
function lineVictims(u,sx,sz,ex,ez,width){let dx=ex-sx,dz=ez-sz,l=dx*dx+dz*dz||1;return foes(u).map(v=>({v,k:clamp(((v.px-sx)*dx+(v.pz-sz)*dz)/l,0,1)})).filter(({v,k})=>Math.hypot(v.px-sx-k*dx,v.pz-sz-k*dz)<=width+radius(v)).sort((a,b)=>a.k-b.k).map(x=>x.v);}
function safeRetreat(u,t){const a=Math.atan2(u.px-t.px,u.pz-t.pz);for(const d of [1.1,.8,.55])for(const offset of [0,.5,-.5,1,-1]){const x=u.px+Math.sin(a+offset)*d,z=u.pz+Math.cos(a+offset)*d;if(Math.abs(x)<=4-radius(u)&&Math.abs(z)<=4-radius(u)&&freeAt(u,x,z,state.battleUnits)){u.px=x;u.pz=z;u.route=null;return true;}}return false;}
CAST.ivasyk=u=>{
 const t=u.target;if(!t?.alive)return false;faceTarget(u,t);const sx=u.px,sz=u.pz;u.lock=2.1;
 let victims=[];castLater(u,1.38,()=>{victims=lineVictims(u,sx,sz,t.px,t.pz,.31);for(const v of victims)spellHit(u,v);});
 if(u.star>=2)castLater(u,2.03,()=>{for(const v of lineVictims(u,sx,sz,t.px,t.pz,.31))spellHit(u,v);});
 if(u.star===3)castLater(u,2.08,()=>safeRetreat(u,t));
};
CAST.mouse=u=>{
 const t=u.target;if(!t?.alive)return false;faceTarget(u,t);u.lock=1.08;
 const strike=v=>{if(!v.alive||v.banish)return;spellHit(u,v);if(u.star>=2)v.mana=Math.max(0,v.mana-15);};
 castLater(u,1.06,()=>{strike(t);if(!t.alive&&u.star===3){const v=nearest(u,foes(u));if(v)castLater(u,1.42,()=>strike(v));}});
};
CAST.hare=u=>{
 const t=u.target;if(!t?.alive)return false;const dest=landing(u,t,state.battleUnits);if(!dest)return false;faceTarget(u,t);u.lock=1.43;
 castLater(u,.78,()=>{const spot=landing(u,t,state.battleUnits);if(!spot)return;u.px=spot.x;u.pz=spot.z;u.face=spot.face;u.route=null;});
 for(const time of [.94,1.24])castLater(u,time,()=>{if(t.alive&&inRange(u,t,.15))spellHit(u,t,.85);});
 if(u.star>=2)castLater(u,.78,()=>{u.hasteT=2;});
};
CAST.frog=u=>{
 const t=u.target;if(!t?.alive)return false;faceTarget(u,t);const sx=u.px,sz=u.pz,anchor=u.castAnchor||castAnchor(u,t);u.lock=1.40;
 castLater(u,1.34,()=>{const tx=anchor.tx,tz=anchor.tz,dx=tx-sx,dz=tz-sz,l=Math.hypot(dx,dz)||1,ex=tx+dx/l*.55,ez=tz+dz/l*.55,seen=new Set(lineVictims(u,sx,sz,ex,ez,.32));for(const v of foes(u))if(Math.hypot(v.px-ex,v.pz-ez)<=1.65)seen.add(v);for(const v of seen){spellHit(u,v);if(u.star===3)v.silenceT=Math.max(v.silenceT||0,1.5);}
 if(u.star>=2&&t.alive){const spot=landing(u,t,state.battleUnits,Math.atan2(sx-t.px,sz-t.pz));if(spot){u.px=spot.x;u.pz=spot.z;u.face=spot.face;}}
 if(u.star===3&&!u.firstFrogCast){u.firstFrogCast=true;u.mana=Math.min(u.T.mana,u.mana+15);}});
};
CAST.kolobok=u=>{
 const t=u.target;if(!t?.alive)return false;faceTarget(u,t);const sx=u.px,sz=u.pz,seen=new Set();u.lock=u.star===1?1.58:2.53;
 castLater(u,.85,()=>{for(const v of lineVictims(u,sx,sz,t.px,t.pz,.45)){seen.add(v);spellHit(u,v);const dx=v.px-sx,dz=v.pz-sz,d=Math.hypot(dx,dz)||1;v.kb={vx:dx/d*2.6,vz:dz/d*2.6,t:.23};}const spot=landing(u,t,state.battleUnits);if(spot){u.px=spot.x;u.pz=spot.z;u.face=spot.face;}});
 if(u.star>=2)castLater(u,1.9,()=>{const v=nearest(u,foes(u).filter(v=>!seen.has(v)));if(v){for(const e of lineVictims(u,u.px,u.pz,v.px,v.pz,.45))if(!seen.has(e)){seen.add(e);spellHit(u,e);}const spot=landing(u,v,state.battleUnits);if(spot){u.px=spot.x;u.pz=spot.z;u.face=spot.face;}}});
};
CAST.ramrider=u=>{
 const t=u.target;if(!t?.alive)return false;faceTarget(u,t);const sx=u.px,sz=u.pz;u.lock=1.48;
 castLater(u,.96,()=>{if(u.star===3){for(const v of lineVictims(u,sx,sz,t.px,t.pz,.4))spellHit(u,v,1);}else spellHit(u,t,1);const spot=landing(u,t,state.battleUnits,Math.atan2(sx-t.px,sz-t.pz));if(spot){u.px=spot.x;u.pz=spot.z;u.face=spot.face;}});
 castLater(u,1.26,()=>{if(t.alive){spellHit(u,t,1);if(u.star>=2)t.stun=Math.max(t.stun||0,u.star===3?1.5:1);}});
};
CAST.sirko=u=>{
 const t=friends(u).sort((a,b)=>a.hp/a.maxhp-b.hp/b.maxhp)[0];if(!t||t.hp>=t.maxhp)return false;u.fxTarget=t;faceTarget(u,t);u.lock=1.4;
 castLater(u,1.30,()=>{healAlly(t,healAmount(u));if(u.star>=2)for(const v of friends(u))if(v!==t&&dist(t,v)<=1.25)healAlly(v,healAmount(u));if(u.star===3){t.shield=Math.max(t.shield||0,Math.round(u.atk*2));t.shieldT=3;}});
};
CAST.duckhealer=u=>{
 const targets=friends(u).filter(v=>v.hp<v.maxhp).sort((a,b)=>a.hp/a.maxhp-b.hp/b.maxhp).slice(0,u.star>=2?2:1);if(!targets.length)return false;faceTarget(u,targets[0]);u.lock=1.55;
 castLater(u,1.46,()=>{for(const t of targets)healAlly(t,healAmount(u)*(u.star===3?1.25:1));});
};
CAST.kotsky=u=>{
 const t=u.target;if(!t?.alive||t.banish||dist(u,t)>4.2)return false;faceTarget(u,t);
 const n=u.star===3&&!u.fearCast?3:1;u.fearCast=true;u.lock=1.1;
 const origin={px:u.px,pz:u.pz},targets=[t,...foes(u).filter(v=>v!==t&&dist(u,v)<=4.2).sort((a,b)=>dist(u,a)-dist(u,b))].slice(0,n);
 for(const v of targets){const arrival=.73+dist(origin,v)*.085;castLater(u,arrival,()=>{if(!v.alive||v.banish||dist(origin,v)>4.2)return;v.fearT=1.7;v.fearFrom=origin;v.wind=null;v.route=null;v.replan=0;burst({x:v.px,y:GY+v.hgt*.72,z:v.pz},['#a34cff','#f3caff','#54228e'],12,1.3,.055,.55,.7,-2);});}return true;
};
CAST.ryaba=u=>{
 if((u.nextEgg||0)>battleT)return false;u.nextEgg=battleT+6;u.lock=.9;
 castLater(u,.85,()=>{const src=u.star===3?foes(u).sort((a,b)=>dist(u,b)-dist(u,a))[0]||u:u;const i=u.star-1,kid=spawnCombat(u,src,'chick',[300,550,830][i],[20,33,55][i]);if(kid){kid.T={...u.T,n:'Курча',rng:.48,as:.85,spd:1.75,melee:true,mana:0};kid.expires=Infinity;}});
};
CAST.greywolf=u=>{
 const t=u.target;if(!t?.alive)return false;const spot=landing(u,t,state.battleUnits);if(!spot)return false;faceTarget(u,t);u.castT=1;u.lock=.55;
 castLater(u,.5,()=>{if(!t.alive)return;const s=landing(u,t,state.battleUnits);if(s){u.px=s.x;u.pz=s.z;u.face=s.face;t.disarmT=Math.max(t.disarmT||0,3);}});return true;
};
export const CASTNAME=k=>TYPES[k].ab;

export async function startBattle(){
  if(state.phase!=='prep')return;
  const required=[...new Set([...state.units.filter(u=>u.slot.kind==='board'),...(match.opponent?botBoard(match.opponent):[])].map(u=>u.key))].map(k=>assets[k]).filter(a=>a?.live&&!a.motion);
  if(required.length){state.phase='loading';setShop(false);refreshAll();toast('Завантаження бойових анімацій…');const ok=await Promise.all(required.map(a=>prefetchMotion(a,true)));if(state.phase!=='loading')return;if(ok.some(v=>!v)){state.phase='prep';state.prepT=30;setShop(true);refreshAll();toast('Не вдалося завантажити анімації. Натисни «Готовий» ще раз.');return;}state.phase='prep';}

  // Порожнє поле більше не блокує раунд: бій іде, гравець його програє — як у референсі.
  setShop(false);state.selected=null;state.inspect=null;spawnEnemies();state.phase='battle';battleT=0;state.zones=[];human().interest=Math.min(3,Math.floor(state.gold/10));
  const mine=state.units.filter(u=>u.slot.kind==='board');
  state.battleUnits=mine.concat(state.enemies);
  const sp=synCalc(mine),se=synCalc(state.enemies);
  for(const u of state.battleUnits){
    u.mods=modsFrom(u.team==='p'?sp:se,u);
    const st=stats(u,u.team==='e'?state.enemyMult:1);
    u.banish=0;u.astralAnchor=null;u.castAnchor=null;u.worldCast=false;u.rooted=0;u.lifeUsed=false;u.lifeUntil=0;u.caustic=null;u.poison=[];u.slowT=0;u.backDamage=0;u.quillStacks=new Map();u.fxTarget=null;u.mavkaHeal=null;u.blockedT=0;u.route=null;u.replan=0;u.maxhp=Math.round(st.hp*u.mods.hp);u.hp=u.maxhp;u.atk=st.atk*u.mods.atk;
    u.baseAtk=u.atk;u.steerX=undefined;u.steerZ=undefined;u.detourSide=0;u.goatCastSeq=0;u.attackSeq=0;u.attackCycle=0;u.routeFailures=0;u.silenceT=0;u.disarmT=0;u.fearT=0;u.fearFrom=null;u.fearWeak=0;u.fearKills=0;u.fearKillsUntil=0;u.hasteT=0;u.fearCast=false;u.firstFrogCast=false;u.nextEgg=0;u.nextPact=7;u.wolfStacks=0;u.goatSaved=false;u.goatRevived=false;u.mana=15;u.cd=rnd(0,.5);u.alive=true;u.stun=0;u.lock=0;u.wind=null;u.shield=0;u.target=null;u.retarget=0;u.jump=null;u.kb=null;u.dot=null;
    resetPose(u);
    u.mesh.visible=true;u.bar.group.visible=true;
  }
  separate(state.battleUnits,32);for(const u of state.battleUnits)if(u.key==='greywolf'){u.target=foes(u).sort((a,b)=>dist(u,b)-dist(u,a))[0];CAST.greywolf(u);}refreshAll();toast('Бій!');
}
export function battleStep(dt){
  for(const u of state.battleUnits){u.prevPx=u.px;u.prevPz=u.pz;u.prevJy=u.jy||0;}
  battleT+=dt;
  for(const z of state.zones)z.t-=dt;state.zones=state.zones.filter(z=>z.t>0);
  for(const u of state.battleUnits){
    if(!u.alive)continue;
    u.fearWeak=fearWeakness(u);
    u.cd=Math.max(0,(u.cd||0)-dt);u.lock=Math.max(0,(u.lock||0)-dt);
    u.silenceT=Math.max(0,(u.silenceT||0)-dt);u.disarmT=Math.max(0,(u.disarmT||0)-dt);u.hasteT=Math.max(0,(u.hasteT||0)-dt);
    if(u.key==='greywolf'&&u.star===3&&!u.summoned&&battleT>=(u.nextPact||7)){u.nextPact=battleT+7;u.castT=1;u.fxTarget=null;castLater(u,.55,()=>{u.poison=[];u.dot=null;u.caustic=null;u.silenceT=u.disarmT=u.fearT=u.stun=u.slowT=0;for(const v of foes(u))if(dist(u,v)<=2)hit(u,v,300,{spell:true});u.hp=Math.max(1,u.hp-150);});}
    if(u.banish){if(u.astralAnchor){u.px=u.astralAnchor.x;u.pz=u.astralAnchor.z;}continue;}
    if(u.key==='goats'&&!u.summoned){const kids=livingKids(u);u.atk=u.baseAtk*(1+kids.length*[.06,.08,.10][u.star-1]);if(u.star===3&&!u.goatRevived&&state.summons.filter(v=>v.owner===u&&v.summonType==='goat'&&!v.alive).length>=2){if(summonKids(u,Math.min(2,6-kids.length),true)>0)u.goatRevived=true;}}
    if(u.illusion&&(u.expires-=dt)<=0){die(u);continue;}
    u.rooted=state.zones.some(z=>z.team!==u.team&&Math.hypot(u.px-z.x,u.pz-z.z)<=z.r);u.moving=0;
    if(u.caustic&&u.caustic.until<=battleT)u.caustic=null;
    u.slowT=Math.max(0,(u.slowT||0)-dt);
    if(u.poison?.length){for(const stack of u.poison){stack.left-=dt;stack.tick+=dt;if(stack.tick>=.5&&stack.left>=-1e-6&&u.alive){stack.tick-=.5;hit(stack.src,u,4,{spell:true,periodic:true});}}u.poison=u.poison.filter(s=>s.left>0);if(!u.alive)continue;}
    if(u.lifeUntil>battleT&&Math.random()<dt*12)P(u.px+rnd(-.22,.22),GY+.15,u.pz+rnd(-.22,.22),0,.65,0,.4,.06,'#69f4a6',0);
    if(u.shield>0){u.shieldT-=dt;if(u.shieldT<=0)u.shield=0;else if(Math.random()<dt*10)P(u.px+rnd(-.35,.35),GY+rnd(.3,1.2),u.pz+rnd(-.35,.35),0,.6,0,.5,.08,'#ffd23f',0);}
    if(u.dot){u.dot.t-=dt;u.dot.acc+=dt;if(u.dot.acc>=.5){u.dot.acc=0;hit(u.dot.src,u,u.dot.dps*.5,{periodic:true});if(!u.alive)continue;}if(u.dot.t<=0)u.dot=null;
      if(u.dot&&Math.random()<dt*12)P(u.px,GY+.9,u.pz,rnd(-.4,.4),rnd(.5,1.5),rnd(-.4,.4),.5,.08,'#ff3b3b',-6);}
    if(u.kb){move(u,u.kb.vx*dt,u.kb.vz*dt,state.battleUnits);u.kb.t-=dt;if(u.kb.t<=0)u.kb=null;continue;}
    if(u.stun>0){u.wind=null;u.stun=Math.max(0,u.stun-dt);if(Math.random()<dt*9)P(u.px+rnd(-.2,.2),GY+1.5*u.sc,u.pz+rnd(-.2,.2),0,1,0,.4,.08,'#ffe46b',0);continue;}
    if(u.fearT>0&&u.fearFrom){u.fearT-=dt;const a=Math.atan2(u.px-u.fearFrom.px,u.pz-u.fearFrom.pz);u.moving=move(u,Math.sin(a)*u.T.spd*dt,Math.cos(a)*u.T.spd*dt,state.battleUnits)>0?1:0;u.face=a;continue;}
    if(u.lock>0)continue;
    if(u.jump){const j=u.jump;j.t+=dt/j.dur;const k=Math.min(1,j.t);u.px=j.sx+(j.ex-j.sx)*k;u.pz=j.sz+(j.ez-j.sz)*k;u.jy=Math.sin(k*Math.PI)*2.2;u.face=Math.atan2(j.ex-j.sx,j.ez-j.sz);
      P(u.px,GY+u.jy+.4,u.pz,0,0,0,.35,.12,'#ffffff',0);if(k>=1)landWolf(u);continue;}
    if(u.wind&&(u.disarmT>0||!u.wind.t2.alive||u.wind.t2.banish||u.wind.t2.team===u.team)){u.wind=null;u.route=null;u.replan=0;}
    const t=u.wind?.t2||chooseTarget(u,foes(u),state.battleUnits,dt);if(!t)continue;
    const dx=t.px-u.px,dz=t.pz-u.pz;if(inRange(u,t)||u.wind)faceToward(u,Math.atan2(dx,dz));
    if(!u.wind&&!u.summoned&&!u.silenceT&&!(u.key==='fox'&&t.summoned)&&!(u.key==='goats'&&livingKids(u).length>=[2,4,6][u.star-1])&&CAST[u.key]&&u.T.mana>0&&u.mana>=u.T.mana&&(['vovkulaka','mavka','domovyk','magpie','hedgehog','goats','sirko','duckhealer','ryaba'].includes(u.key)||(u.key==='crayfish'&&dist(u,t)<=5.2)||(u.key==='kotsky'&&dist(u,t)<=4.2)||inRange(u,t))){u.fxTarget=t;u.castAnchor=WORLD_CASTS.has(u.key)?castAnchor(u,t):null;const result=CAST[u.key](u);if(result!==false){u.worldCast=!!u.castAnchor&&startWorldCast(u,u.castAnchor);u.mana=0;u.castT=1;u.lock=Math.max(u.lock||0,.25);ftext({x:u.px,y:GY+u.hgt+.3,z:u.pz},u.T.ab,CLSCOL[u.T.cls[0]]);continue;}}
    if(u.wind){ // замах: стоїмо, дивимось на ціль, у момент удару — шкода/снаряд
      u.wind.t-=dt;
      if(u.wind.t<=0){const w=u.wind;u.wind=null;
        if(u.alive&&w.t2.alive&&!w.t2.banish&&state.phase==='battle'){
          if(inRange(u,w.t2,.085)){
            if(isMelee(u)){if(u.key==='crayfish')caustic(u,w.t2);hit(u,w.t2,u.atk);if(u.key==='kotsky')burst({x:w.t2.px,y:GY+w.t2.hgt*.58,z:w.t2.pz},['#f3caff','#a34cff','#c5ccd3'],10,1.6,.045,.36,.8,-3);if(u.key==='goats')burst({x:w.t2.px,y:GY+w.t2.hgt*.58,z:w.t2.pz},u.summonType==='goat'?['#b9deff','#f0faff']:['#f5c46a','#fbe6ae'],7,1.2,.045,.30,.6,-3);}
            else if(u.key==='masha'){firePie(u,w.t2,u.atk,false,1.24*.56);}
            else if(u.forge?.native){const t=w.t2,delay=u.key==='ivasyk'?Math.max(.05,(.82-.43)*Math.min(1,1/(u.T.as*(u.mods.aspd||1)*(u.forge.attackDuration||1)))):.22;later(delay,()=>{if(state.phase==='battle'&&t.alive&&!t.banish)hit(u,t,u.atk);});}
            else if(u.key==='mavka')fireMavkaBolt(u,w.t2);
            else fireProj(u,w.t2,u.atk,u.key==='strilets'?'arrow':'orb',u.key==='strilets'?'#ffd23f':CLSCOL[u.T.cls[0]],false);
            u.mana=Math.min(u.T.mana,u.mana+10*u.mods.mana);
          }}}
      continue;}
    if(inRange(u,t)){
      u.blockedT=0;u.route=null;
      if(u.cd<=0&&!u.disarmT){u.cd=1/(u.T.as*u.mods.aspd*(u.hasteT>0?1.25:1)*(u.key==='greywolf'?1+(u.wolfStacks||0)*[.03,.04,.05][u.star-1]:1)*(u.caustic?.until>battleT?1-u.caustic.slow:1)*Math.max(.5,1-(u.poison?.length||0)*.06));u.attackCycle=u.cd;u.attackSeq=(u.attackSeq||0)+1;u.atkT=1;u.fxTarget=t;
        const sp=1.7;if(u.rig)MV.play(u,'attack',sp);
        const hitTime=u.key==='goats'?.48/1.04*Math.min(1.04,u.attackCycle):u.key==='masha'?1.24*.56/1.48*Math.min(1.48,u.attackCycle):u.forge?(u.key==='ivasyk'?.43/(u.forge.attackDuration||1):u.forge.attackHit||.42)*Math.min(u.forge.attackDuration||1,u.attackCycle):u.rig?.4/sp:(isMelee(u)?.23:.2);
        u.wind={t:hitTime,t2:t};}
    }else if(!u.rooted){const moved=approach(u,t,dt,state.battleUnits);u.moving=moved>1e-4?1:0;}
  }
  separate(state.battleUnits);
  const pa=state.battleUnits.filter(u=>u.alive&&u.team==='p').length,ea=state.battleUnits.filter(u=>u.alive&&u.team==='e').length;
  if(pa===0||ea===0||battleT>45)endBattle(pa,ea);
}
export function endBattle(pa,ea){
  if(state.phase!=='battle')return;setShop(false);state.phase='result';
  const winner=pa>0&&ea===0?0:ea>0&&pa===0?1:null;
  const survivors=team=>state.battleUnits.filter(u=>u.alive&&u.team===team&&!u.summoned);
  const mine=survivors('p'),theirs=survivors('e'),loss=winner===1?damage(theirs,state.round):0;
  settle(winner,mine,theirs,state.round);state.hp=human().hp;state.streak=human().streak;
  toast(winner===0?'Перемога!':winner===1?'Поразка · −'+loss+' HP':'Нічия');
  for(const u of state.battleUnits)if(u.alive&&winner!==null&&(u.team==='p')===(winner===0)){if(u.rig)MV.play(u,'jump',.85);else u.cheer=1;}
  refreshHUD();endTimer=setTimeout(()=>{endTimer=null;nextRound();},2200);
}
