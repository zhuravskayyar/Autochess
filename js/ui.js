import * as THREE from 'three';
import {tileMeshes} from './board.js';
import {fitView} from './camera.js';
import {CLSCOL,COSTCOL,SYNDESC,TYPES,sellValue,stats,synCalc} from './data.js';
import {camera,canvas,controls} from './scene.js';
import {allUnits,boardCount,buy,cap,rollShop,sell,snap,state,swapOrMove} from './state.js';
import {$,GY} from './util.js';

export const avStyle=T=>`--skin:${T.skin};--shirt:${T.shirt};--pants:${T.pants}`;
export function renderShop(){
  $('shop').innerHTML=state.shop.map((k,i)=>{
    if(!k)return'<div class="card empty">—</div>';
    const T=TYPES[k];
    return`<button class="card${state.gold<T.cost?' poor':''}" data-i="${i}" style="--c:${COSTCOL[T.cost]}"><i class="av" style="${avStyle(T)}"></i><b>${T.n}</b><small>${T.cls.join('·')}</small><span>💰${T.cost}</span></button>`;
  }).join('');
}
export function renderSyn(){
  const res=synCalc(state.units.filter(u=>u.slot.kind==='board'));
  $('syn').innerHTML=Object.keys(res).map(c=>{const r=res[c],nx=r.n<2?2:3;
    return`<span class="sc${r.lvl?' on':''}" style="--c:${CLSCOL[c]}" title="${SYNDESC[c]}">${c} ${r.n}/${nx} ${r.lvl?SYNDESC[c]:''}</span>`;}).join('');
}
export function renderInfo(){
  const u=state.selected||state.inspect,el=$('info');
  if(!u){el.hidden=true;return;}
  const s=stats(u,u.team==='e'?state.enemyMult:1);
  el.hidden=false;
  el.innerHTML=`<div class="hd"><i class="av" style="${avStyle(u.T)}"></i><div><b>${u.T.n} ${'★'.repeat(u.star)}</b><br><span style="color:${CLSCOL[u.T.cls[0]]}">${u.T.cls.join(' · ')}</span></div></div><div>❤ ${s.hp} · ⚔ ${s.atk} · дальність ${u.T.rng}<div class="ab"><b>${u.T.ab}</b> — ${u.T.abd}</div></div>`+
    (u.team==='p'&&state.phase==='prep'?`<button class="sell" id="bSell">Продати<br>+${sellValue(u)}💰</button>`:'');
  const b=$('bSell');if(b)b.onclick=()=>sell(u);
}
const D={ptr:null,u:null,x:0,y:0,t:0,on:false,tile:null};   // стан натискання / перетягування
const sameSlot=(s,t)=>s.kind===t.kind&&(t.kind==='board'?s.x===t.x&&s.z===t.z:s.i===t.i);
const canDrag=u=>state.phase==='prep'||(state.phase!=='over'&&u.slot.kind==='bench');
const legalSlot=t=>state.phase==='prep'?(t.kind==='bench'||t.z>=4):t.kind==='bench';
export function paintTiles(){
  if(D.on&&!canDrag(D.u)){cancelDrag();return;}   // героя з поля посеред бою не тягають
  const sel=D.on?D.u:state.selected;
  for(const m of tileMeshes){const t=m.userData.tile;let e=0;
    if(sel&&state.phase!=='over'){
      if(sameSlot(sel.slot,t))e=0x6b5a10;
      else if(D.on&&legalSlot(t))e=D.tile===t?0x2a8a40:0x1d5a2a;
    }
    m.material.emissive.setHex(e);}
}
export function roundText(){
  const base=`Раунд ${state.round}/12`;
  if(state.phase!=='prep')return base;
  const s=Math.max(0,Math.ceil(state.prepT));
  return `${base} · 0:${s<10?'0'+s:s}`;
}
/* оновлює тільки чіп раунду (таймер), без перебудови HUD */
export function updateRoundChip(){$('cRound').textContent=roundText();}
/** Відкритий/закритий магазин: клас на body, бейдж і переміряна вільна ділянка. */
export function setShop(open){
  if(state.shopOpen===open)return;
  state.shopOpen=open;
  document.body.classList.toggle('shop-open',open);
  $('bShop').setAttribute('aria-expanded',open);
  syncShopOffset();   // дошку не чіпаємо: магазин лише накриває сцену
}
export function refreshHUD(){
  $('cGold').textContent=`💰 ${state.gold}`;$('gBadge').textContent=state.gold;$('cHp').textContent=`❤ ${state.hp}`;
  updateRoundChip();$('cBoard').textContent=`Поле ${boardCount()}/${cap()}`;
  $('bRoll').disabled=state.phase==='over'||state.gold<2;
}
/** У портреті магазин висувається над нижніми панелями, а не поверх них. */
export function syncShopOffset(){
  const apply=()=>{
    const info=$('info'),low=Math.max($('pstat').offsetHeight,info.hidden?0:info.offsetHeight);
    document.body.style.setProperty('--shopbot',(innerWidth/innerHeight>=1.05?0:low+10)+'px');
  };
  apply();requestAnimationFrame(apply);   // ще раз, коли картка героя вже має остаточну висоту
}
export function refreshAll(){refreshHUD();renderShop();renderSyn();renderInfo();syncShopOffset();paintTiles();fitView();}
addEventListener('resize',()=>{syncShopOffset();});
$('shop').addEventListener('click',e=>{const c=e.target.closest('.card');if(c&&c.dataset.i!=null)buy(+c.dataset.i);});
$('bShop').onclick=()=>{if(state.phase!=='over'||state.shopOpen)setShop(!state.shopOpen);};
$('bRoll').onclick=()=>{if(state.phase==='over'||state.gold<2)return;state.gold-=2;rollShop();refreshAll();};

/* ───────── вибір на сцені ───────── */
export const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
export function pickAt(cx,cy){
  const r=canvas.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height*2-1));
  ray.setFromCamera(ndc,camera);
  const roots=allUnits().filter(u=>u.mesh.visible).map(u=>u.mesh).concat(tileMeshes);
  for(const h of ray.intersectObjects(roots,true)){
    if(h.object.userData.unit)return{unit:h.object.userData.unit};
    if(h.object.userData.tile)return{tile:h.object.userData.tile};
  }
  return null;
}
export function onTap(h){
  if(!h){state.selected=null;state.inspect=null;refreshAll();return;}
  if(h.unit){
    const u=h.unit;
    if(u.team==='e'||state.phase!=='prep'){state.selected=null;state.inspect=u;refreshAll();return;}
    state.selected=state.selected===u?null:u;state.inspect=null;refreshAll();return;
  }
  state.selected=null;state.inspect=null;refreshAll();
}
/* ───────── перетягування героїв ───────── */
const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-GY),gp=new THREE.Vector3();
function aim(cx,cy){const r=canvas.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height*2-1));ray.setFromCamera(ndc,camera);}
function hoverTile(cx,cy){aim(cx,cy);const h=ray.intersectObjects(tileMeshes,false)[0];return h?h.object.userData.tile:null;}
function dragMove(cx,cy){
  const u=D.u,t=hoverTile(cx,cy);D.tile=t&&legalSlot(t)?t:null;
  if(D.tile){u.px=D.tile.kind==='board'?D.tile.x-3.5:D.tile.i-3.5;u.pz=D.tile.kind==='board'?D.tile.z-3.5:5.5;}
  else if(ray.ray.intersectPlane(plane,gp)){u.px=gp.x;u.pz=gp.z;}
  u.jy=.7;paintTiles();
}
function endPress(){
  if(D.u){controls.enabled=true;if(D.ptr!=null&&canvas.hasPointerCapture(D.ptr))canvas.releasePointerCapture(D.ptr);}
  D.ptr=null;D.u=null;D.on=false;D.tile=null;
}
function cancelDrag(){const u=D.u,was=D.on;endPress();if(was&&u){snap(u);refreshAll();}}
function watchPhase(){if(!D.on)return;if(!canDrag(D.u)){cancelDrag();return;}requestAnimationFrame(watchPhase);}
/* слухач у фазі capture, щоб вимкнути камеру раніше за OrbitControls */
addEventListener('pointerdown',e=>{
  if(e.target!==canvas||!e.isPrimary||e.button!==0)return;
  D.ptr=e.pointerId;D.x=e.clientX;D.y=e.clientY;D.t=performance.now();D.on=false;D.tile=null;D.u=null;
  const h=pickAt(e.clientX,e.clientY);
  if(h&&h.unit&&h.unit.team==='p'&&canDrag(h.unit)){
    D.u=h.unit;controls.enabled=false;try{canvas.setPointerCapture(e.pointerId);}catch{}
  }
},true);
canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==D.ptr||!D.u)return;
  if(!canDrag(D.u)){cancelDrag();return;}
  if(!D.on){
    if(Math.hypot(e.clientX-D.x,e.clientY-D.y)<10)return;
    D.on=true;state.selected=null;state.inspect=null;renderInfo();requestAnimationFrame(watchPhase);
  }
  dragMove(e.clientX,e.clientY);
});
canvas.addEventListener('pointerup',e=>{
  if(e.pointerId!==D.ptr)return;
  const u=D.u,on=D.on,t=D.tile,x=D.x,y=D.y,t0=D.t;
  endPress();
  if(on&&u){
    if(t){
      swapOrMove(u,t);
      // гравець сам зняв героя на лавку — автодобір не тягне його назад до кінця раунду
      u.benched=u.slot.kind==='bench';
    }
    snap(u);state.selected=null;refreshAll();return;
  }
  if(Math.hypot(e.clientX-x,e.clientY-y)<14&&performance.now()-t0<500)onTap(pickAt(e.clientX,e.clientY));
});
canvas.addEventListener('pointercancel',e=>{if(e.pointerId===D.ptr)cancelDrag();});
canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===D.ptr&&D.u)cancelDrag();});
