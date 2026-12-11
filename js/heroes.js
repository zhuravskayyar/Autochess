import {forgeRig} from './forge-render.js';
import {updateStatusFX,STATUS_COLORS} from './status-fx.js';
import * as THREE from 'three';
import {unitScale,cornerRadiusSquared} from './unit-size.mjs';
import {TYPES} from './data.js';
import {BOX,PL,bx,camera,scene} from './scene.js';
import {allUnits,state} from './state.js';
import {GY,angDiff,clamp,pick,rnd} from './util.js';
import {P,ring,rise,shake} from './fx.js';

/* Мавка — скелетний герой в окремому модулі; якщо він не завантажився, лишається проста блокова модель */
export let MV=null;
let uid=0;
try{const mod=await import('./mavka.js');MV=mod.createMavkaRig(THREE,{scale:.15});}catch(err){console.warn('Мавка: ріг не завантажився',err);}

/* ─────────── скелет блокового героя ───────────
   Раніше в блокових героїв було п'ять груп: тулуб, два плеча, два стегна — нога й рука
   лишались прямими, через що хода читалась як лялька. Тепер є ще груди, шия, коліна
   й локті, тому кінцівки згинаються, корпус підкручується, а голова веде поворот.
   Координати нижче — у системі тулуба: стегно .30, груди .30, плече .62, шия .70.
   add(armX, …) лишилось для того, що росте з плеча; addH(armX, …) — для того, що
   герой тримає в руці: воно переїхало на локоть, тому рухається разом із кистю. */
const CHY=.30,HDY=.70,SHY=.62,ELY=.18,KNY=.15;
const ss=v=>{v=v<0?0:v>1?1:v;return v*v*(3-2*v);};
/* ключові пози дії: час 0..1 → зсув кута. Між ключами — плавний вхід і вихід,
   тому замах починається неспішно, удар іде швидко, а повернення має перелітний рух. */
function key(ks,k){
  let i=0;while(i<ks.length-2&&k>ks[i+1][0])i++;
  const a=ks[i],b=ks[i+1],w=(b[0]-a[0])||1;
  return a[1]+(b[1]-a[1])*ss((k-a[0])/w);
}
const ACT={
  melee:{
    armR:[[0,0],[.32,.62],[.5,-1.95],[.66,-1.5],[1,0]],
    armL:[[0,0],[.32,-.3],[.5,.45],[.66,.3],[1,0]],
    elR:[[0,0],[.32,-.75],[.5,-.15],[.66,-.4],[1,0]],
    elL:[[0,0],[.32,-.2],[.5,-.45],[1,0]],
    chest:[[0,0],[.32,.3],[.5,-.4],[.66,-.24],[1,0]],
    lean:[[0,0],[.32,-.09],[.5,.19],[.7,.06],[1,0]],
    push:[[0,0],[.32,-.05],[.5,.2],[.7,.07],[1,0]],
    knee:[[0,0],[.32,.3],[.5,.08],[.7,.17],[1,0]],
    rise:[[0,0],[.32,-.05],[.5,.03],[.7,-.02],[1,0]]
  },
  /* лук: ліва рука тримає лук майже нерухомо, права тягне тятиву й зривається з неї */
  bow:{
    armR:[[0,0],[.3,-.55],[.46,-.62],[.52,-.3],[.68,-.1],[1,0]],
    armL:[[0,0],[.3,-1.15],[.48,-1.2],[.62,-1.08],[1,0]],
    elR:[[0,0],[.3,-1.5],[.46,-1.78],[.52,-.5],[.68,-.2],[1,0]],
    elL:[[0,0],[.3,.25],[.48,.3],[.62,.22],[1,0]],
    chest:[[0,0],[.3,.3],[.46,.34],[.54,-.12],[.7,-.04],[1,0]],
    lean:[[0,0],[.3,-.05],[.46,-.07],[.54,.07],[.72,.02],[1,0]],
    push:[[0,0],[.46,-.03],[.54,.05],[1,0]],
    knee:[[0,0],[.3,.14],[.5,.1],[1,0]],
    rise:[[0,0],[.3,-.02],[1,0]]
  },
  staff:{
    armR:[[0,0],[.34,-.5],[.5,-1.5],[.68,-1.18],[1,0]],
    armL:[[0,0],[.34,-.2],[.5,-.5],[.68,-.35],[1,0]],
    elR:[[0,0],[.34,-.6],[.5,-.15],[.68,-.3],[1,0]],
    elL:[[0,0],[.34,-.3],[.5,-.2],[1,0]],
    chest:[[0,0],[.34,.16],[.5,-.2],[.68,-.1],[1,0]],
    lean:[[0,0],[.34,-.07],[.5,.12],[.72,.03],[1,0]],
    push:[[0,0],[.34,-.03],[.5,.07],[1,0]],
    knee:[[0,0],[.34,.2],[.5,.05],[1,0]],
    rise:[[0,0],[.34,-.04],[.5,.02],[1,0]]
  },
  /* каст: закляття вилітає одразу, тому це не замах, а зрив і повільне повернення */
  cast:{
    armR:[[0,-1.2],[.14,-2.45],[.5,-1.3],[1,0]],
    armL:[[0,-1.2],[.14,-2.45],[.5,-1.3],[1,0]],
    elR:[[0,-.3],[.14,-.05],[.5,-.3],[1,-.1]],
    elL:[[0,-.3],[.14,-.05],[.5,-.3],[1,-.1]],
    lean:[[0,-.18],[.18,-.3],[.55,.06],[1,0]],
    rise:[[0,.08],[.18,.15],[.55,-.03],[1,0]],
    knee:[[0,.12],[.18,.05],[.5,.32],[1,0]],
    head:[[0,-.18],[.18,-.26],[.55,.05],[1,0]]
  }
};
/* ★2 / ★3 блокових героїв: домальовані частини, а не той самий герой під множником */
const STARX={
  strilets(p,star){
    const {add,chest,head,armL}=p;
    if(star>=2){
      add(chest,.09,.5,.3,.1,.18,0,'#6a4d2e',{rz:.3});          // ремінь через груди
      add(chest,.42,.26,.1,0,.34,-.17,'#2f6b34');               // плащ на плечах
      add(armL.el,.15,.12,.17,0,-.05,0,'#6a4d2e');              // наруч на руці з луком
      add(chest,.02,.13,.02,.02,.46,-.19,'#cfd6dc');
      add(chest,.02,.11,.02,.1,.45,-.19,'#cfd6dc');
    }
    if(star>=3){
      add(chest,.4,.5,.07,0,.06,-.2,'#245728');                 // довгий плащ
      add(head,.36,.13,.36,0,.33,0,'#245728');                  // відлога
      add(head,.04,.22,.04,-.12,.42,0,'#ffd23f');               // друге перо
      add(armL.el,.07,.08,.07,0,-.45,.1,'#ffd23f');             // золоті наконечники лука
      add(armL.el,.07,.08,.07,0,.21,.1,'#ffd23f');
      add(armL.el,.02,.02,.3,0,-.12,.15,'#ffe46b',{basic:true}); // стріла на тятиві світиться
      add(chest,.14,.36,.12,-.1,.5,-.2,'#6a4d2e');              // другий сагайдак
    }
  }
};

export function buildMesh(u){
  const T=u.T,g=new THREE.Group(),anchor=new THREE.Group(),body=new THREE.Group();g.add(anchor);anchor.add(body);
  u.parts=[];u.forge=null;
  if(T.forge){try{u.forge=forgeRig(u);if(u.forge)body.add(u.forge.root);}catch(e){console.error('Forge rig fallback',u.key,e);}}
  const rigged=u.key==='mavka'&&!!MV&&!u.forge;   // скелетна модель замість блокової
  const add=(par,w,h,d,x,y,z,c,o={})=>{if(rigged||u.forge)return null;const m=bx(par,w,h,d,x,y,z,c,o);m.userData.unit=u;u.parts.push(m);return m;};
  const piv=(par,x,y,z)=>{const p=new THREE.Group();p.position.set(x,y,z);par.add(p);return p;};
  const chest=piv(body,0,CHY,0),head=piv(chest,0,HDY-CHY,0);
  const legL=piv(body,-.11,KNY*2,0),legR=piv(body,.11,KNY*2,0);
  legL.kn=piv(legL,0,-KNY,0);legR.kn=piv(legR,0,-KNY,0);
  const armL=piv(chest,-.31,SHY-CHY,0),armR=piv(chest,.31,SHY-CHY,0);
  armL.el=piv(armL,0,-ELY,0);armR.el=piv(armR,0,-ELY,0);
  const addH=(a,w,h,d,x,y,z,c,o)=>add(a.el,w,h,d,x,y+ELY,z,c,o);   // те, що в руці — на локоть
  for(const l of[legL,legR]){
    add(l,.17,.16,.19,0,-.075,0,T.pants);add(l.kn,.15,.16,.18,0,-.075,0,T.pants);
    add(l.kn,.18,.08,.22,0,-.12,.02,'#2b2118');
  }
  add(chest,.46,.36,.27,0,.18,0,T.shirt);add(chest,.48,.06,.29,0,.04,0,'#3a2a1a');
  add(head,.32,.3,.3,0,.12,0,T.skin);
  add(head,.05,.05,.02,-.07,.14,.151,'#1a1a1a');add(head,.05,.05,.02,.07,.14,.151,'#1a1a1a');
  for(const a of[armL,armR]){
    add(a,.13,.19,.15,0,-.09,0,T.shirt);
    add(a.el,.115,.17,.14,0,-.075,0,T.shirt);add(a.el,.12,.1,.13,0,-.15,0,T.skin);
  }
  switch(u.key){
   case'bogatyr':
    add(head,.36,.12,.36,0,.29,0,'#b8c0c8');add(head,.06,.14,.06,0,.4,0,'#d4af37');add(chest,.3,.12,.06,0,.4,.16,'#7a4a24');
    addH(armL,.06,.36,.3,-.1,-.22,.08,'#b23a2e');addH(armL,.08,.12,.12,-.14,-.22,.08,'#d4af37');
    addH(armR,.06,.62,.1,0,-.62,.08,'#cfd6dc');addH(armR,.2,.05,.07,0,-.36,.08,'#8a6a2a');break;
   case'strilets':
    add(head,.36,.1,.36,0,.29,0,'#2f6b34');add(head,.04,.2,.04,.12,.4,0,'#ffd23f');
    add(chest,.12,.34,.1,.08,.22,-.19,'#6a4d2e');add(chest,.03,.1,.03,.06,.44,-.19,'#cfd6dc');
    addH(armL,.05,.62,.05,0,-.3,.14,'#8a5a2b');addH(armL,.05,.2,.05,0,-.62,.1,'#8a5a2b',{rx:.5});addH(armL,.05,.2,.05,0,.02,.1,'#8a5a2b',{rx:-.5});addH(armL,.015,.6,.015,0,-.3,.06,'#ffffff',{basic:true});break;
   case'domovyk':
    add(head,.36,.3,.08,0,-.02,.16,'#c9a36a');add(head,.36,.12,.36,0,.29,0,'#c0392b');add(head,.2,.14,.2,0,.4,0,'#c0392b');
    addH(armR,.04,.7,.04,0,-.45,.1,'#6b4a2b');addH(armR,.2,.2,.2,0,-.85,.1,'#d8b64a');break;
   case'mavka':
    add(head,.34,.42,.1,0,.02,-.17,'#1f7a4a');add(head,.34,.1,.34,0,.29,0,'#1f7a4a');
    for(const[a,b]of[[.13,0],[-.13,0],[0,.13],[0,-.13]])add(head,.07,.07,.07,a,.35,b,pick(['#ff7aa8','#ffd23f']));
    add(body,.5,.28,.34,0,.22,0,'#7fe0a0');addH(armR,.13,.13,.13,0,-.42,.1,'#9bffb0',{basic:true});
    add(chest,.16,.06,.16,.3,.5,0,'#4ed07a');add(chest,.16,.06,.16,-.3,.5,0,'#4ed07a');break;
   case'vovkulaka':
    add(head,.14,.12,.2,0,.08,.2,'#5d6068');add(head,.06,.05,.04,0,.1,.31,'#111');
    add(head,.09,.15,.07,.1,.3,0,'#6f727b');add(head,.09,.15,.07,-.1,.3,0,'#6f727b');
    add(head,.06,.05,.02,-.07,.16,.153,'#ff3030',{basic:true});add(head,.06,.05,.02,.07,.16,.153,'#ff3030',{basic:true});
    add(body,.1,.1,.38,0,.36,-.3,'#8a8d96');add(body,.12,.12,.12,0,.4,-.52,'#ffffff');
    add(chest,.2,.1,.2,.3,.44,0,'#8a8d96');add(chest,.2,.1,.2,-.3,.44,0,'#8a8d96');
    addH(armL,.1,.08,.05,0,-.4,.07,'#e8e8e8');addH(armR,.1,.08,.05,0,-.4,.07,'#e8e8e8');break;
   case'vodyanyk':
    add(head,.5,.05,.5,0,.29,0,'#3f9a4b');add(head,.2,.1,.2,0,.35,0,'#ff9fc0');
    add(head,.06,.3,.06,.17,.02,0,'#2e7d4f');add(head,.06,.3,.06,-.17,.02,0,'#2e7d4f');add(head,.06,.3,.06,0,0,-.16,'#2e7d4f');
    add(head,.04,.12,.12,.18,.14,0,'#8fe0d0');add(head,.04,.12,.12,-.18,.14,0,'#8fe0d0');
    addH(armR,.05,1,.05,0,-.2,.12,'#bfa04a');addH(armR,.24,.04,.04,0,.32,.12,'#d9d9d9');
    for(const x of[-.1,0,.1])addH(armR,.04,.2,.04,x,.42,.12,'#d9d9d9');break;
   case'volkhv':
    add(head,.26,.34,.07,0,-.02,.16,'#f2f2f2');
    add(head,.36,.1,.36,0,.29,0,'#2c3f8f');add(head,.26,.12,.26,0,.4,0,'#2c3f8f');add(head,.14,.12,.14,0,.51,0,'#e6c14d');
    add(body,.52,.3,.34,0,.22,0,'#e9e4d0');add(chest,.48,.06,.29,0,.04,0,'#c0392b');
    addH(armR,.05,1.1,.05,0,-.2,.12,'#7a4a24');addH(armR,.14,.14,.14,0,.42,.12,'#ffe46b',{basic:true});break;
   case'zmey':
    add(head,.2,.14,.26,0,.08,.2,'#6bb36e');add(head,.06,.2,.06,.1,.35,-.05,'#e8e0c8');add(head,.06,.2,.06,-.1,.35,-.05,'#e8e0c8');
    add(head,.06,.05,.02,-.07,.16,.153,'#ffcc00',{basic:true});add(head,.06,.05,.02,.07,.16,.153,'#ffcc00',{basic:true});
    for(const y of[.45,.3,.15])add(chest,.08,.12,.08,0,y,-.16,'#c0392b');
    add(chest,.9,.04,.45,.62,.54,-.2,'#2e6b36',{rz:.45});add(chest,.9,.04,.45,-.62,.54,-.2,'#2e6b36',{rz:-.45});
    add(chest,.8,.03,.4,.6,.48,-.18,'#c0392b',{rz:.45});add(chest,.8,.03,.4,-.6,.48,-.18,'#c0392b',{rz:-.45});
    add(body,.16,.16,.3,0,.3,-.3,'#3d8a45');add(body,.12,.12,.3,0,.28,-.55,'#3d8a45');add(body,.08,.08,.3,0,.28,-.8,'#3d8a45');
    add(chest,.3,.3,.05,0,.18,.15,'#d8d27a');break;
  }
  if(STARX[u.key]&&u.star>1&&!rigged)STARX[u.key]({add,addH,body,chest,head,armL,armR,legL,legR},u.star);
  if(rigged){u.rig=MV.build(u,body);u.parts=u.rig.parts;}
  // Forge rigs already use world-unit normalization. Legacy rigs receive the same size envelope.
  const bounds=new THREE.Box3().setFromObject(body),sz=bounds.getSize(new THREE.Vector3());
  const center=bounds.getCenter(new THREE.Vector3()),partBox=new THREE.Box3();
  let diameter=0;
  if(!u.forge){for(const p of u.parts){if(!p.isMesh)continue;partBox.setFromObject(p);diameter=Math.max(diameter,2*Math.sqrt(cornerRadiusSquared(partBox.min.x,partBox.max.x,partBox.min.z,partBox.max.z,center.x,center.z)));p.layers.enable(7);p.userData.outlineId=u.id;}}
  const sc=u.forge?1:unitScale(sz.y,diameter||Math.hypot(sz.x,sz.z),u.star);
  g.scale.setScalar(sc);if(!u.forge){anchor.position.set(-center.x,-bounds.min.y,-center.z);}
  u.hgt=u.forge?u.forge.height:sz.y*sc;u.sc=sc;
  u.footprint=u.forge?.footprint||{x:Math.max(.13,sz.x*sc*.5),z:Math.max(.13,sz.z*sc*.5),cx:0,cz:0};
  u.collisionRadius=u.forge?.radius??Math.min(.48,(diameter||Math.hypot(sz.x,sz.z))*sc/2);
  u.meleeReach=u.forge?.reach??Math.max(.12,Math.min(.42,T.rng*.27));
  Object.assign(u,{body,chest,head,armL,armR,legL,legR});
  u.role=u.key==='strilets'?'bow':(T.rng<2?'melee':'staff');
  if(!u.forge&&!rigged){const clones=new Map();for(const p of u.parts){const old=p.material;if(!clones.has(old)){const m=old.clone();m.userData.baseColor=m.color.clone();clones.set(old,m);}p.material=clones.get(old);}u.statusMaterials=[...clones.values()];}else u.statusMaterials=[];
  u.mats=rigged?u.rig.mats:[...new Set(u.parts.map(p=>p.material).filter(m=>m.emissive))];
  // індикатори над головою
  const b=new THREE.Group(),mk=(w,h,c,y,ro)=>{const m=new THREE.Mesh(PL,new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:c===0?.6:1}));m.scale.set(w,h,1);m.position.y=y;m.renderOrder=ro;b.add(m);return m;};
  u.bar={group:b,hpBg:mk(.84,.1,0x000000,.18,20),hp:mk(.8,.07,u.team==='p'?'#4ade80':'#f87171',.18,21),mBg:mk(.84,.07,0x000000,.08,20),m:mk(.8,.04,'#60a5fa',.08,21)};
  u.bar.hpBg.material.color.set(0);u.bar.mBg.material.color.set(0);
  u.bar.stars=[];for(let i=0;i<u.star;i++){const s=mk(.14,.14,'#ffd23f',.36,22);s.position.x=(i-(u.star-1)/2)*.2;u.bar.stars.push(s);}
  // матеріали, створені саме для цього героя: їх можна звільняти, кешовані з scene.js — ні
  u.own=[u.bar.hpBg.material,u.bar.hp.material,u.bar.mBg.material,u.bar.m.material,
    ...u.bar.stars.map(s=>s.material)];
  u.own.push(...u.statusMaterials);if(u.forge)u.hgt=u.forge.height;
  if(rigged)u.own.push(...u.rig.mats);
  if(u.summonType&&u.summonType!=='chick'){const mat=new THREE.MeshBasicMaterial({color:u.summonType==='illusion'?'#bc96ff':'#b5ddff',transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide});const geo=new THREE.RingGeometry(.28,.34,40);const mark=new THREE.Mesh(geo,mat);mark.rotation.x=-Math.PI/2;mark.position.y=.045;g.add(mark);u.own.push(mat);u.summonMark=mark;}
  g.rotation.y=u.team==='p'?Math.PI:0;
  u.mesh=g;if(!u.preview){scene.add(g);scene.add(b);}
  resetPose(u);
}
export function createUnit(key,star,team,preview=false,extra={}){
  const u={id:preview?0:++uid,preview,key,T:TYPES[key],star,team,px:0,pz:0,face:team==='p'?Math.PI:0,alive:true,flash:0,mods:{hp:1,atk:1,aspd:1,mana:1,spell:1},slot:null,...extra};
  buildMesh(u);return u;
}
export function destroyMesh(u){
  if(u.forge){u.forge.dispose();u.forge=null;}
  u.summonMark?.geometry.dispose();scene.remove(u.mesh);scene.remove(u.bar.group);
  if(u.own){for(const m of u.own)m.dispose();u.own=null;}
}
/* стан процедурної анімації: пружини повороту, нахилу й віддачі живуть між кадрами */
const AN=u=>u.an||(u.an={yawV:0,lagY:0,ph:u.id*1.9,spd:0,lean:0,leanV:0,hurt:0,hurtV:0,off:u.id*.73});
/** Повертає героя в спокійну позу: після раунду, після смерті, після злиття. */
export function resetPose(u){
  u.statusVisual='';u.statusEmit=0;u.healFX=0;u.dying=0;u.dyingK=0;u.hurt=0;u.cheer=0;u.atkT=0;u.castT=0;
  const a=AN(u);a.yawV=0;a.lagY=0;a.spd=0;a.lean=0;a.leanV=0;a.hurt=0;a.hurtV=0;
  if(u.forge)u.forge.reset();
  if(u.rig&&MV)MV.reset(u);
}
export const DIE_T=.34;   // скільки тіло падає, перш ніж розсипатись на кубики
/** Розсипає героя на кубики за місцем, де його частини опинились у кадрі смерті. */
export function shatterUnit(u){
  if(u.forge)u.forge.shatter();
  u.mesh.updateMatrixWorld(true);
  const v=new THREE.Vector3();
  for(const m of u.parts){
    m.getWorldPosition(v);
    const s=(m.scale.x+m.scale.y+m.scale.z)/3*u.sc,a=Math.atan2(v.z-u.pz,v.x-u.px)+rnd(-.6,.6),sp=rnd(.6,2.6);
    P(v.x,v.y,v.z,Math.cos(a)*sp,rnd(.3,3),Math.sin(a)*sp,rnd(1.3,2.2),Math.max(.07,s*.6),m.material.color,-20,{bounce:.28,voxel:true});
  }
  rise({x:u.px,y:GY+.3,z:u.pz},['#d6d6d6','#9a9a9a'],10,.3,1.2,.9,.2);
  ring({x:u.px,y:GY+.05,z:u.pz},['#b9a98c','#8a8d96'],.9,14,.4,.1);
  shake(.1);
  u.mesh.visible=false;u.bar.group.visible=false;u.dyingK=0;
}

/* ─────────── процедурна анімація блокового героя ───────────
   Вага тіла: таз зсувається над опорною ногою, корпус перекочується, на контакті
   стопи тіло просідає. Запізнення: руки йдуть за ногами із затримкою в частину
   циклу, груди відстають від повороту, голова веде його. Дихання: у спокої груди
   піднімаються, голова й руки відповідають пізніше. Жодного лінійного повороту:
   поворот, нахил і віддача від удару — пружини з м'яким входом і виходом. */
function animBox(u,dt,t,an){
  const sp=u.T.spd;
  an.spd+=((u.moving?1:0)-an.spd)*Math.min(1,dt*(u.moving?7:5.5));
  const w=ss(an.spd),st=1-w;
  an.ph+=dt*(4.6+sp*2.4)*(.5+.5*w);
  const ph=an.ph,s1=Math.sin(ph),c1=Math.cos(ph);
  let hipL=-s1*.62*w,hipR=s1*.62*w;
  let knL=Math.max(0,Math.sin(ph-.85))*.95*w,knR=Math.max(0,Math.sin(ph+2.29))*.95*w;
  const ap=ph-.5,as1=Math.sin(ap);
  let aR=as1*.52*w,aL=-as1*.52*w;
  let eR=-(.18+.3*Math.max(0,as1))*w-.1,eL=-(.18+.3*Math.max(0,-as1))*w-.1;
  const br=Math.sin(t*1.55+an.off);
  let by=st*.012*br+w*(.026*c1-.012);
  let bx=st*.013*Math.sin(t*.62+an.off)+w*.045*s1;
  let bz=0,rz=st*.022*Math.sin(t*.58+an.off)-w*.085*s1;
  let cx=-.045*br*st,hx=.03*br*st,hrz=0;
  an.leanV+=((.15*w-an.lean)*120-an.leanV*17)*dt;an.lean+=an.leanV*dt;
  let rx=an.lean;
  an.lagY+=(an.yawV-an.lagY)*Math.min(1,dt*8);
  const lg=clamp(an.lagY*.055,-.34,.34);
  let cry=-lg,hry=lg*1.5;
  if(u.atkT>0){
    const A=ACT[u.role]||ACT.melee;
    u.atkT=Math.max(0,u.atkT-dt*(u.role==='melee'?2.9:2.4));
    const k=1-u.atkT;
    aR+=key(A.armR,k);aL+=key(A.armL,k);eR+=key(A.elR,k);eL+=key(A.elL,k);
    cry+=key(A.chest,k);rx+=key(A.lean,k);bz+=key(A.push,k);by+=key(A.rise,k);
    knL+=key(A.knee,k);knR+=key(A.knee,k);
  }
  if(u.castT>0){
    const C=ACT.cast;u.castT=Math.max(0,u.castT-dt*1.5);
    const k=1-u.castT;
    aR+=key(C.armR,k);aL+=key(C.armL,k);eR+=key(C.elR,k);eL+=key(C.elL,k);
    rx+=key(C.lean,k);by+=key(C.rise,k);hx+=key(C.head,k);
    knL+=key(C.knee,k);knR+=key(C.knee,k);
  }
  if(u.cheer>0){
    u.cheer=Math.max(0,u.cheer-dt*.95);
    const k=1-u.cheer,up=ss(Math.min(1,k*5))*(1-ss(Math.max(0,(k-.72)/.28)));
    const hop=Math.abs(Math.sin(k*6.283))*up*.2;
    by+=hop;aR-=2.4*up;aL-=2.4*up;eR-=.3*up;eL-=.3*up;hx-=.2*up;
    knL+=(1-Math.abs(Math.sin(k*6.283)))*up*.4;knR+=(1-Math.abs(Math.sin(k*6.283)))*up*.4;
  }
  if(u.hurt){an.hurtV+=5.5*u.hurt;u.hurt=0;}
  an.hurtV+=(-an.hurt*300-an.hurtV*19)*dt;an.hurt+=an.hurtV*dt;
  const hu=clamp(an.hurt,-.5,.5);
  cx-=hu*.8;hx-=hu*.5;bz-=hu*.07;
  if(u.stun>0){const q=Math.min(1,u.stun*3);hx+=.5*q;cx+=.18*q;hrz+=.22*q*Math.sin(t*5);rz+=.07*q*Math.sin(t*3.3);}
  if(u.kb)rx-=.3;
  if(u.jy>.05){const q=clamp(u.jy/2.2,0,1);hipL-=.45*q;hipR-=.45*q;knL+=1.1*q;knR+=1.1*q;rx+=.18*q;}
  const dk=u.dyingK||0;
  if(dk>0){
    const e=ss(dk);
    by-=.22*e;rx+=.95*e;cx+=.5*e;hx+=.35*e;aR+=.7*e;aL-=.7*e;
    knL=knL*(1-e)+1.7*e;knR=knR*(1-e)+1.7*e;
    hipL=hipL*(1-e)-.5*e;hipR=hipR*(1-e)-.5*e;
  }
  u.legL.rotation.x=hipL;u.legR.rotation.x=hipR;
  u.legL.kn.rotation.x=knL;u.legR.kn.rotation.x=knR;
  u.armR.rotation.x=aR;u.armL.rotation.x=aL;
  u.armR.el.rotation.x=eR;u.armL.el.rotation.x=eL;
  u.body.position.set(bx,by,bz);u.body.rotation.set(rx,0,rz);
  u.chest.rotation.set(cx,cry,0);u.head.rotation.set(hx,hry,hrz);
}

export function animUnits(dt,t){
  const inB=state.phase==='battle'||state.phase==='result';
  for(const u of allUnits()){
    if(u.dying>0){
      u.dying-=dt;u.dyingK=clamp(1-u.dying/DIE_T,0,1);
      if(u.dying<=0){u.dying=0;if(u.summonType==='goat'){rise({x:u.px,y:GY+.2,z:u.pz},['#a7d9ff','#f1faff'],10,.22,1.3,.65,.065);u.mesh.visible=false;u.bar.group.visible=false;}else shatterUnit(u);continue;}
    }
    if(!u.mesh.visible)continue;
    const an=AN(u),sel=state.selected===u;
    u.mesh.position.set(u.px,GY+(u.jy||0)+(sel?.12+Math.sin(t*6)*.03:0),u.pz);
    // поворот пружиною: рушає й зупиняється м'яко, з легким перелітом, а не лінійно
    an.yawV+=(angDiff(u.mesh.rotation.y,u.face)*110-an.yawV*18)*dt;
    an.yawV=clamp(an.yawV,-14,14);
    u.mesh.rotation.y+=an.yawV*dt;
    updateStatusFX(u,dt,t,state.phase==='battle');for(const m of u.statusMaterials||[]){m.color.copy(m.userData.baseColor);if(u.statusVisual)m.color.lerp(new THREE.Color(STATUS_COLORS[u.statusVisual]||'#fff'),.60);}
    if(u.forge)u.forge.update(dt);else if(u.rig)MV.animate(u,dt,t);else animBox(u,dt,t,an);
    if(u.flash>0)u.flash=Math.max(0,u.flash-dt*5);
    for(const m of u.mats)m.emissive.setScalar(u.flash*.8);
    const b=u.bar;b.group.position.set(u.px,GY+u.hgt+.2+(u.jy||0),u.pz);b.group.quaternion.copy(camera.quaternion);
    // смужки лише в тих, хто б'ється: у купленого під час бою ще немає hp/mana
    const bar=inB&&u.maxhp>0;
    for(const m of[b.hpBg,b.hp,b.mBg,b.m])m.visible=bar;
    if(u.summonType==='goat'){b.m.visible=false;b.mBg.visible=false;for(const s of b.stars)s.visible=false;}
    if(bar){const r=clamp(u.hp/u.maxhp,0,1);b.hp.scale.x=.8*r;b.hp.position.x=-(.8-.8*r)/2;
      if(u.summonMark)u.summonMark.material.opacity=.62+.24*Math.sin(t*5+u.id);b.hp.material.color.set(u.summonType==='illusion'?'#c4a0ff':u.summonType==='goat'?'#b5ddff':u.shield>0?'#ffd23f':(u.team==='p'?'#4ade80':'#f87171'));
      const mr=u.T.mana>0?clamp(u.mana/u.T.mana,0,1):0;b.m.scale.x=.8*mr;b.m.position.x=-(.8-.8*mr)/2;}
  }
}
