import * as THREE from 'three';
import {TYPES} from './data.js';
import {BOX,PL,bx,camera,scene} from './scene.js';
import {allUnits,state} from './state.js';
import {GY,angDiff,clamp,pick} from './util.js';

/* Мавка — скелетний герой в окремому модулі; якщо він не завантажився, лишається проста блокова модель */
export let MV=null;
let uid=0;
try{const mod=await import('./mavka.js');MV=mod.createMavkaRig(THREE,{scale:.15});}catch(err){console.warn('Мавка: ріг не завантажився',err);}

export function buildMesh(u){
  const T=u.T,g=new THREE.Group(),body=new THREE.Group();g.add(body);
  u.parts=[];
  const rigged=u.key==='mavka'&&!!MV;   // скелетна модель замість блокової
  const add=(par,w,h,d,x,y,z,c,o={})=>{if(rigged)return null;const m=bx(par,w,h,d,x,y,z,c,o);m.userData.unit=u;u.parts.push(m);return m;};
  const piv=(x,y,z)=>{const p=new THREE.Group();p.position.set(x,y,z);body.add(p);return p;};
  const legL=piv(-.11,.3,0),legR=piv(.11,.3,0),armL=piv(-.31,.62,0),armR=piv(.31,.62,0);
  for(const l of[legL,legR]){add(l,.17,.3,.19,0,-.15,0,T.pants);add(l,.18,.08,.22,0,-.27,.02,'#2b2118');}
  add(body,.46,.36,.27,0,.48,0,T.shirt);add(body,.48,.06,.29,0,.34,0,'#3a2a1a');
  add(body,.32,.3,.3,0,.82,0,T.skin);
  add(body,.05,.05,.02,-.07,.84,.151,'#1a1a1a');add(body,.05,.05,.02,.07,.84,.151,'#1a1a1a');
  for(const a of[armL,armR]){add(a,.13,.34,.15,0,-.15,0,T.shirt);add(a,.12,.1,.13,0,-.33,0,T.skin);}
  switch(u.key){
   case'bogatyr':
    add(body,.36,.12,.36,0,.99,0,'#b8c0c8');add(body,.06,.14,.06,0,1.1,0,'#d4af37');add(body,.3,.12,.06,0,.7,.16,'#7a4a24');
    add(armL,.06,.36,.3,-.1,-.22,.08,'#b23a2e');add(armL,.08,.12,.12,-.14,-.22,.08,'#d4af37');
    add(armR,.06,.62,.1,0,-.62,.08,'#cfd6dc');add(armR,.2,.05,.07,0,-.36,.08,'#8a6a2a');break;
   case'strilets':
    add(body,.36,.1,.36,0,.99,0,'#2f6b34');add(body,.04,.2,.04,.12,1.1,0,'#ffd23f');
    add(body,.12,.34,.1,.08,.52,-.19,'#6a4d2e');add(body,.03,.1,.03,.06,.74,-.19,'#cfd6dc');
    add(armL,.05,.62,.05,0,-.3,.14,'#8a5a2b');add(armL,.05,.2,.05,0,-.62,.1,'#8a5a2b',{rx:.5});add(armL,.05,.2,.05,0,.02,.1,'#8a5a2b',{rx:-.5});add(armL,.015,.6,.015,0,-.3,.06,'#ffffff',{basic:true});break;
   case'domovyk':
    add(body,.36,.3,.08,0,.68,.16,'#c9a36a');add(body,.36,.12,.36,0,.99,0,'#c0392b');add(body,.2,.14,.2,0,1.1,0,'#c0392b');
    add(armR,.04,.7,.04,0,-.45,.1,'#6b4a2b');add(armR,.2,.2,.2,0,-.85,.1,'#d8b64a');break;
   case'mavka':
    add(body,.34,.42,.1,0,.72,-.17,'#1f7a4a');add(body,.34,.1,.34,0,.99,0,'#1f7a4a');
    for(const[a,b]of[[.13,0],[-.13,0],[0,.13],[0,-.13]])add(body,.07,.07,.07,a,1.05,b,pick(['#ff7aa8','#ffd23f']));
    add(body,.5,.28,.34,0,.22,0,'#7fe0a0');add(armR,.13,.13,.13,0,-.42,.1,'#9bffb0',{basic:true});
    add(body,.16,.06,.16,.3,.8,0,'#4ed07a');add(body,.16,.06,.16,-.3,.8,0,'#4ed07a');break;
   case'vovkulaka':
    add(body,.14,.12,.2,0,.78,.2,'#5d6068');add(body,.06,.05,.04,0,.8,.31,'#111');
    add(body,.09,.15,.07,.1,1,0,'#6f727b');add(body,.09,.15,.07,-.1,1,0,'#6f727b');
    add(body,.06,.05,.02,-.07,.86,.153,'#ff3030',{basic:true});add(body,.06,.05,.02,.07,.86,.153,'#ff3030',{basic:true});
    add(body,.1,.1,.38,0,.36,-.3,'#8a8d96');add(body,.12,.12,.12,0,.4,-.52,'#ffffff');
    add(body,.2,.1,.2,.3,.74,0,'#8a8d96');add(body,.2,.1,.2,-.3,.74,0,'#8a8d96');
    add(armL,.1,.08,.05,0,-.4,.07,'#e8e8e8');add(armR,.1,.08,.05,0,-.4,.07,'#e8e8e8');break;
   case'vodyanyk':
    add(body,.5,.05,.5,0,.99,0,'#3f9a4b');add(body,.2,.1,.2,0,1.05,0,'#ff9fc0');
    add(body,.06,.3,.06,.17,.72,0,'#2e7d4f');add(body,.06,.3,.06,-.17,.72,0,'#2e7d4f');add(body,.06,.3,.06,0,.7,-.16,'#2e7d4f');
    add(body,.04,.12,.12,.18,.84,0,'#8fe0d0');add(body,.04,.12,.12,-.18,.84,0,'#8fe0d0');
    add(armR,.05,1,.05,0,-.2,.12,'#bfa04a');add(armR,.24,.04,.04,0,.32,.12,'#d9d9d9');
    for(const x of[-.1,0,.1])add(armR,.04,.2,.04,x,.42,.12,'#d9d9d9');break;
   case'volkhv':
    add(body,.26,.34,.07,0,.68,.16,'#f2f2f2');
    add(body,.36,.1,.36,0,.99,0,'#2c3f8f');add(body,.26,.12,.26,0,1.1,0,'#2c3f8f');add(body,.14,.12,.14,0,1.21,0,'#e6c14d');
    add(body,.52,.3,.34,0,.22,0,'#e9e4d0');add(body,.48,.06,.29,0,.34,0,'#c0392b');
    add(armR,.05,1.1,.05,0,-.2,.12,'#7a4a24');add(armR,.14,.14,.14,0,.42,.12,'#ffe46b',{basic:true});break;
   case'zmey':
    add(body,.2,.14,.26,0,.78,.2,'#6bb36e');add(body,.06,.2,.06,.1,1.05,-.05,'#e8e0c8');add(body,.06,.2,.06,-.1,1.05,-.05,'#e8e0c8');
    add(body,.06,.05,.02,-.07,.86,.153,'#ffcc00',{basic:true});add(body,.06,.05,.02,.07,.86,.153,'#ffcc00',{basic:true});
    for(const[y,z]of[[.75,-.16],[.6,-.16],[.45,-.16]])add(body,.08,.12,.08,0,y,z,'#c0392b');
    add(body,.9,.04,.45,.62,.84,-.2,'#2e6b36',{rz:.45});add(body,.9,.04,.45,-.62,.84,-.2,'#2e6b36',{rz:-.45});
    add(body,.8,.03,.4,.6,.78,-.18,'#c0392b',{rz:.45});add(body,.8,.03,.4,-.6,.78,-.18,'#c0392b',{rz:-.45});
    add(body,.16,.16,.3,0,.3,-.3,'#3d8a45');add(body,.12,.12,.3,0,.28,-.55,'#3d8a45');add(body,.08,.08,.3,0,.28,-.8,'#3d8a45');
    add(body,.3,.3,.05,0,.48,.15,'#d8d27a');break;
  }
  if(rigged){u.rig=MV.build(u,body);u.parts=u.rig.parts;}
  const base=T.n==='Домовик'?.88:T.n==='Змій Горинич'?1.45:1;
  const sc=base*(1+.14*(u.star-1));g.scale.setScalar(sc);u.hgt=((rigged?1.5:1.3)*sc);u.sc=sc;
  Object.assign(u,{body,armL,armR,legL,legR});
  u.mats=rigged?u.rig.mats:[...new Set(u.parts.map(p=>p.material).filter(m=>m.emissive))];
  // індикатори над головою
  const b=new THREE.Group(),mk=(w,h,c,y,ro)=>{const m=new THREE.Mesh(PL,new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:c===0?.6:1}));m.scale.set(w,h,1);m.position.y=y;m.renderOrder=ro;b.add(m);return m;};
  u.bar={group:b,hpBg:mk(.84,.1,0x000000,.18,20),hp:mk(.8,.07,u.team==='p'?'#4ade80':'#f87171',.18,21),mBg:mk(.84,.07,0x000000,.08,20),m:mk(.8,.04,'#60a5fa',.08,21)};
  u.bar.hpBg.material.color.set(0);u.bar.mBg.material.color.set(0);
  u.bar.stars=[];for(let i=0;i<u.star;i++){const s=mk(.14,.14,'#ffd23f',.36,22);s.position.x=(i-(u.star-1)/2)*.2;u.bar.stars.push(s);}
  // матеріали, створені саме для цього героя: їх можна звільняти, кешовані з scene.js — ні
  u.own=[u.bar.hpBg.material,u.bar.hp.material,u.bar.mBg.material,u.bar.m.material,
    ...u.bar.stars.map(s=>s.material)];
  if(rigged)u.own.push(...u.rig.mats);
  g.rotation.y=u.team==='p'?Math.PI:0;
  u.mesh=g;scene.add(g);scene.add(b);
}
export function createUnit(key,star,team){
  const u={id:++uid,key,T:TYPES[key],star,team,px:0,pz:0,face:team==='p'?Math.PI:0,alive:true,flash:0,mods:{hp:1,atk:1,aspd:1,mana:1,spell:1},slot:null};
  buildMesh(u);return u;
}
export function destroyMesh(u){
  scene.remove(u.mesh);scene.remove(u.bar.group);
  if(u.own){for(const m of u.own)m.dispose();u.own=null;}
}
export function animUnits(dt,t){
  const inB=state.phase==='battle'||state.phase==='result';
  for(const u of allUnits()){
    if(!u.mesh.visible)continue;
    const sel=state.selected===u;
    u.mesh.position.set(u.px,GY+(u.jy||0)+(sel?.12+Math.sin(t*6)*.03:0),u.pz);
    u.mesh.rotation.y+=angDiff(u.mesh.rotation.y,u.face)*Math.min(1,dt*12);
    if(u.rig)MV.animate(u,dt,t);else{
    const mv=u.moving?1:0;u.walk=(u.walk||0)+dt*11*mv;const sw=Math.sin(u.walk)*.7*mv;
    u.legL.rotation.x=sw;u.legR.rotation.x=-sw;
    let aR=-.15-sw*.6,aL=-.15+sw*.6;
    if(u.atkT>0){u.atkT=Math.max(0,u.atkT-dt*3.4);const s=Math.sin((1-u.atkT)*Math.PI);aR=-.2-s*1.9;u.body.position.z=s*(u.T.rng<2?.22:-.05);}else u.body.position.z=0;
    if(u.castT>0){u.castT=Math.max(0,u.castT-dt*1.5);const s=Math.sin(Math.min(1,(1-u.castT)*1.3)*Math.PI);aR=aL=-2.6*s;u.body.position.y=s*.15;}
    else u.body.position.y=u.moving?Math.abs(Math.sin(u.walk))*.04:Math.sin(t*2.5+u.id)*.012;
    u.armR.rotation.x=aR;u.armL.rotation.x=aL;}
    if(u.flash>0)u.flash=Math.max(0,u.flash-dt*5);
    for(const m of u.mats)m.emissive.setScalar(u.flash*.8);
    const b=u.bar;b.group.position.set(u.px,GY+u.hgt+.2+(u.jy||0),u.pz);b.group.quaternion.copy(camera.quaternion);
    // смужки лише в тих, хто б'ється: у купленого під час бою ще немає hp/mana
    const bar=inB&&u.maxhp>0;
    for(const m of[b.hpBg,b.hp,b.mBg,b.m])m.visible=bar;
    if(bar){const r=clamp(u.hp/u.maxhp,0,1);b.hp.scale.x=.8*r;b.hp.position.x=-(.8-.8*r)/2;
      b.hp.material.color.set(u.shield>0?'#ffd23f':(u.team==='p'?'#4ade80':'#f87171'));
      const mr=clamp(u.mana/u.T.mana,0,1);b.m.scale.x=.8*mr;b.m.position.x=-(.8-.8*mr)/2;}
  }
}
