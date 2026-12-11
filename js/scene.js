import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {$} from './util.js';

export const canvas=$('c');
export const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
export const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9fd0ee);
scene.fog=new THREE.Fog(0x9fd0ee,55,130);
export const camera=new THREE.PerspectiveCamera(42,1,0.1,300);
export const controls=new OrbitControls(camera,canvas);
controls.enablePan=false;controls.enableRotate=true;controls.enableZoom=true;controls.enableDamping=true;controls.dampingFactor=.08;
controls.minDistance=8;controls.maxDistance=44;controls.minPolarAngle=.08;controls.maxPolarAngle=1.28;controls.minAzimuthAngle=0;controls.maxAzimuthAngle=0;controls.rotateSpeed=.75;controls.zoomSpeed=.85;
controls.autoRotate=false;

export const hemi=new THREE.HemisphereLight(0xcfe8ff,0x6b5a3a,1.05);
export const sun=new THREE.DirectionalLight(0xfff0d0,2.1);
sun.position.set(10,20,8);sun.target.position.set(0,3,0);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:60});
sun.shadow.bias=-0.0006;
scene.add(hemi,sun,sun.target);
export const bonfireLight=new THREE.PointLight(0xff8a3a,28,11,2);scene.add(bonfireLight);
export const fxLight=new THREE.PointLight(0xffffff,0,14,2);scene.add(fxLight);

export const BOX=new THREE.BoxGeometry(1,1,1);
export const PL=new THREE.PlaneGeometry(1,1);
const matCache={};
export const LM=c=>matCache[c]||(matCache[c]=new THREE.MeshLambertMaterial({color:c}));
export const BM=c=>matCache['b'+c]||(matCache['b'+c]=new THREE.MeshBasicMaterial({color:c}));
export function bx(par,w,h,d,x,y,z,c,o={}){
  const m=new THREE.Mesh(BOX,o.basic?BM(c):LM(c));
  m.scale.set(w,h,d);m.position.set(x,y,z);
  m.castShadow=o.noShadow?false:true;m.receiveShadow=true;
  if(o.rx)m.rotation.x=o.rx;if(o.rz)m.rotation.z=o.rz;
  par.add(m);return m;
}
