import * as THREE from 'three';
import {bonfireLight,camera,controls,hemi,renderer,scene,sun} from './scene.js';
import {state} from './state.js';
import {$} from './util.js';
import {water} from './world.js';

export const isLand=()=>innerWidth/innerHeight>=1.05;
export const camFov=()=>isLand()?38:58;
// вільна від інтерфейсу ділянка екрана (у пікселях): у неї вписується дошка
export function freeRect(){
  const W=innerWidth,H=innerHeight;
  let top=$('top').offsetHeight||44,l=0,r=0,b=0;
  if(isLand()){
    // стовпці по краях: праворуч магазин/синергії/стат, ліворуч картка героя (резервуємо тієї ж ширини, щоб поле лишалось по центру)
    r=Math.max($('rcol').offsetWidth,$('pstat').offsetWidth)+14;l=r;b=16;
  }else{
    const info=$('info');
    r=$('rcol').offsetWidth+8;   // права колонка непрозора: інакше накриває кут дошки
    b=Math.max($('pstat').offsetHeight,info.hidden?0:info.offsetHeight)+12;
  }
  // магазин сюди не входить: він накриває сцену, поки відкритий, і не стискає дошку —
  // інакше в ландшафті на місце поля з лавкою лишалося менше двохсот пікселів
  return {l,r,t:top,b,w:Math.max(160,W-l-r),h:Math.max(140,H-top-b)};
}
export function viewPose(wide){
  if(wide)return{p:new THREE.Vector3(0,27,31),t:new THREE.Vector3(0,2,0)};
  const W=innerWidth,H=innerHeight,f=freeRect(),th=Math.tan(camFov()*Math.PI/360),pit=isLand()?1.02:1.08;
  const need=10*Math.sin(pit)+1.6*Math.cos(pit);      // скільки світу по вертикалі займає дошка з лавкою
  const dv=need/(f.h/H)/(2*th),dh=10.8/(f.w/W)/(2*th*(W/H));
  const d=Math.max(dv,dh)*1.04;
  return{p:new THREE.Vector3(0,3+d*Math.sin(pit),1+d*Math.cos(pit)),t:new THREE.Vector3(0,3,1)};
}
let tween=null;
export function updateTween(dt){
  if(!tween)return;
  tween.t+=dt/tween.dur;const k=Math.min(1,tween.t),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
  camera.position.lerpVectors(tween.fp,tween.tp,e);controls.target.lerpVectors(tween.ft,tween.tt,e);if(k>=1)tween=null;
}
export function flyTo(wide,dur=1.6){wideView=wide;const to=viewPose(wide);tween={t:0,dur,fp:camera.position.clone(),ft:controls.target.clone(),tp:to.p,tt:to.t};controls.autoRotate=false;}
export function fitView(){
  const W=innerWidth,H=innerHeight,f=freeRect();
  camera.fov=camFov();camera.aspect=W/H;
  // зсуваємо картинку так, щоб дошка стала по центру вільної від інтерфейсу ділянки
  camera.setViewOffset(W,H,(f.r-f.l)/2,(f.b-f.t)/2,W,H);
  camera.updateProjectionMatrix();
}
let lastLand=null;
export function onResize(){
  renderer.setSize(innerWidth,innerHeight,false);fitView();
  const l=isLand();
  // не чіпаємо тут state: onResize може спрацювати ще до того, як state.js домодулився
  if(lastLand!==null&&l!==lastLand&&!wideView)flyTo(false,.7);   // поворот екрана
  lastLand=l;
}
addEventListener('resize',onResize);
let wideView=false;
$('bCam').onclick=()=>{wideView=false;flyTo(false,.7);};
$('bWorld').onclick=()=>{wideView=!wideView;flyTo(wideView);};
export function setNight(b){
  state.night=b;$('bTime').textContent=b?'☀️':'🌙';
  const sky=b?0x0d1230:0x9fd0ee;scene.background.set(sky);scene.fog.color.set(sky);
  hemi.color.set(b?0x7080d8:0xcfe8ff);hemi.groundColor.set(b?0x1a1f3a:0x6b5a3a);hemi.intensity=b?.7:1.05;
  sun.color.set(b?0x8fa6ff:0xfff0d0);sun.intensity=b?.9:2.1;water.material.color.set(b?0x1d4a86:0x3f95d6);
  bonfireLight.intensity=b?70:28;
}
$('bTime').onclick=()=>setNight(!state.night);

