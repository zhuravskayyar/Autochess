// A single offscreen WebGL context renders genuine game meshes into compact UI canvases.
// No preview units enter the match, the battlefield scene, or the shared pool.
import * as THREE from 'three';
import {createUnit,destroyMesh} from './heroes.js';
import {state} from './state.js';
let renderer,stage,camera,disabled=false,cursor=0,elapsed=0;
const cache=new Map(),W=208,H=176;
function boot(){
 if(renderer||disabled)return !disabled;
 try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});renderer.setPixelRatio(1);renderer.setSize(W,H,false);renderer.setClearColor(0,0);stage=new THREE.Scene();camera=new THREE.PerspectiveCamera(33,W/H,.01,50);
 const sky=new THREE.HemisphereLight(0xffefd7,0x596c86,2.1),key=new THREE.DirectionalLight(0xffe6bf,2.5),rim=new THREE.DirectionalLight(0xb8d7ff,1.4);key.position.set(3,5,4);rim.position.set(-4,3,-3);stage.add(sky,key,rim);return true;}catch(e){disabled=true;console.warn('3D portraits unavailable',e);return false;}
}
function acquire(key,star){
 const id=key+':'+star;if(cache.has(id))return cache.get(id);
 const u=createUnit(key,star,'e',true);u.mesh.rotation.y=.23;u.mesh.updateMatrixWorld(true);
 // Fit the visible normalized body, excluding the offstage props hidden by Forge.
 const bounds=new THREE.Box3().setFromObject(u.mesh),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());const radius=Math.max(size.y,size.x*.8,size.z*.8,.3);
 const entry={u,center,radius,last:0};cache.set(id,entry);return entry;
}
export function tickPortraits(dt){
 elapsed+=dt;if(elapsed<(state.phase==='battle'?.5:.16))return;const step=elapsed;elapsed=0;
 const nodes=[...document.querySelectorAll('canvas[data-hero]')].filter(c=>c.getClientRects().length&&c.closest('#shopwrap')?.getAttribute('aria-hidden')!=='true');
 if(!nodes.length)return;
 if(!boot()){for(const c of nodes){c.hidden=true;c.parentElement.classList.add('portrait-unavailable');}return;}
 const waiting=nodes.filter(c=>!c.parentElement.classList.contains('portrait-ready'));if(state.phase==='battle'&&!waiting.length)return;const c=waiting[0]||nodes[cursor++%nodes.length];try{const e=acquire(c.dataset.hero,+c.dataset.star||1),u=e.u;
 // Idle animation only: previews cannot attack, cast, or celebrate a match result.
 if(u.forge)u.forge.update(Math.min(.35,step*nodes.length));u.mesh.rotation.y=.23;
 stage.add(u.mesh);camera.position.copy(e.center).add(new THREE.Vector3(2.4,1.35,4.0).normalize().multiplyScalar(e.radius*2.35));camera.lookAt(e.center);renderer.render(stage,camera);stage.remove(u.mesh);
 if(c.width!==W||c.height!==H){c.width=W;c.height=H;}const ctx=c.getContext('2d');ctx.clearRect(0,0,W,H);ctx.drawImage(renderer.domElement,0,0);c.parentElement.classList.add('portrait-ready');
 }catch(e){console.warn('Portrait failed',c.dataset.hero,e);c.hidden=true;c.parentElement.classList.add('portrait-unavailable');}
 // Bound lifetime even with repeated rerolls and star changes.
 if(cache.size>24){const active=new Set(nodes.map(n=>n.dataset.hero+':'+(n.dataset.star||1)));for(const [id,e] of cache){if(!active.has(id)){destroyMesh(e.u);cache.delete(id);break;}}}
}
