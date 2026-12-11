// Shared screen-space compositor for exact Forge Canvas art renderers generated at build.
import * as THREE from 'three';
let native=null;
try{native=await import('../assets/forge-live/native-art.mjs');}catch(e){console.warn('Native Forge canvas art unavailable',e);}
const layers=new Set(),buffer=new THREE.Vector2(),world=new THREE.Vector3(),camPos=new THREE.Vector3(),view=new THREE.Vector3(),size=new THREE.Vector3();
let surfaces=null;
function surface(){const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return {canvas,ctx,texture};}
export function nativeArtLayer(root,u){const entry={root,u,commands:[],point:p=>p,cache:{}};layers.add(entry);return {update(commands,point){entry.commands=commands.filter(o=>o[0]===6);entry.point=point;},dispose(){layers.delete(entry);}};}
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
export function prepareNativeArt(renderer,camera){
 const active=native?[...layers].filter(e=>e.commands.length&&visible(e.root)):[];
 if(!active.length)return null;
 surfaces??={ground:surface(),air:surface()};renderer.getDrawingBufferSize(buffer);
 const w=Math.max(1,buffer.x),h=Math.max(1,buffer.y);
 camera.updateMatrixWorld(true);camera.getWorldPosition(camPos);
 for(const {canvas,ctx} of Object.values(surfaces)){if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}ctx.clearRect(0,0,w,h);}
 for(const e of active){
  const {root,cache,point}=e;root.updateWorldMatrix(true,false);root.getWorldScale(size);const scale=size.x,eye=root.worldToLocal(camPos.clone()).toArray(),f=h/(2*Math.tan(camera.fov*Math.PI/360))*scale;
  const pr=p=>{world.fromArray(point(p));root.localToWorld(world);view.copy(world).applyMatrix4(camera.matrixWorldInverse);const depth=-view.z;if(depth<.12)return null;world.project(camera);return [(world.x+1)*w/2,(1-world.y)*h/2,depth];};
  const particles=e.commands.map(o=>({p:o[4],em:o[2],art:o[5]}));const draw=e.u.key==='ramrider'?native.ramArt:native.sirkoArt;
  for(const [pass,{ctx}] of Object.entries(surfaces)){ctx.save();try{draw(ctx,pr,f,cache,particles,eye,pass);}catch(err){console.warn('Native Forge art render failed',e.u.key,err);}finally{ctx.restore();}}
 }
 for(const s of Object.values(surfaces))s.texture.needsUpdate=true;
 return {ground:surfaces.ground.texture,air:surfaces.air.texture};
}
