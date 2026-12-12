// Shared screen-space compositor for exact Forge Canvas art renderers generated at build.
import * as THREE from 'three';
import {GY} from './util.js';
let native=null;
try{native=await import('../assets/forge-live/native-art.mjs');}catch(e){console.warn('Native Forge canvas art unavailable',e);}
const layers=new Set(),buffer=new THREE.Vector2(),world=new THREE.Vector3(),camPos=new THREE.Vector3(),view=new THREE.Vector3(),size=new THREE.Vector3();
let surfaces=null;
const auraGeometry=new THREE.CircleGeometry(1,80);
const auraPosition=new THREE.Vector3();
function makeAura(root){
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{strength:{value:0}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 p;uniform float strength;void main(){float r=length(p);float rim=exp(-pow((r-.865)*52.0,2.0));float glow=exp(-pow((r-.84)*10.0,2.0));float fill=(1.0-smoothstep(.72,1.0,r))*smoothstep(.15,.55,r);vec3 c=mix(vec3(.12,.77,.53),vec3(1.,.76,.28),rim);gl_FragColor=vec4(c,strength*(rim*.96+glow*.19+fill*.11));}'});
 const m=new THREE.Mesh(auraGeometry,mat);m.rotation.x=-Math.PI/2;m.renderOrder=3;m.visible=false;root.add(m);return m;
}
function placeAura(e){
 if(!e.aura)return;
 const a=e.auraCommand,m=e.aura;m.visible=!!a&&visible(e.root)&&e.u.alive!==false;
 if(!m.visible)return;
 // The actual board surface and unit position, never the pose's preview root
 // or a target-stretched Canvas projection. Symmetric, depth-tested world art.
 e.root.updateWorldMatrix(true,false);e.root.worldToLocal(auraPosition.set(e.u.px,GY+.045,e.u.pz));
 m.position.copy(auraPosition);m.scale.setScalar(Math.max(.01,a[5].r*1.14));
 m.material.uniforms.strength.value=Math.min(1,Math.max(0,a[2]*2.2));
}
function surface(){const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return {canvas,ctx,texture};}
export function nativeArtLayer(root,u){const entry={root,u,commands:[],point:p=>p,cache:{},aura:null,auraCommand:null};layers.add(entry);return {update(commands,point){const art=commands.filter(o=>o[0]===6);entry.auraCommand=u.key==='sirko'?art.find(o=>o[5]?.kind==='seal'&&o[5]?.mode==='aura'):null;if(entry.auraCommand&&!entry.aura)entry.aura=makeAura(root);entry.commands=art.filter(o=>!(u.key==='sirko'&&o[5]?.kind==='seal'&&o[5]?.mode==='aura'));entry.point=point;placeAura(entry);},dispose(){if(entry.aura){root.remove(entry.aura);entry.aura.material.dispose();}layers.delete(entry);}};}
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
export function syncNativeWorldArt(){for(const e of layers)placeAura(e);}
export function prepareNativeArt(renderer,camera){
 const active=native?[...layers].filter(e=>e.commands.length&&visible(e.root)):[];
 if(!active.length)return null;
 surfaces??={ground:surface(),air:surface()};renderer.getDrawingBufferSize(buffer);
 const w=Math.max(1,buffer.x),h=Math.max(1,buffer.y);
 camera.updateMatrixWorld(true);camera.getWorldPosition(camPos);
 for(const {canvas,ctx} of Object.values(surfaces)){if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}ctx.clearRect(0,0,w,h);}
 for(const e of active){
  const {root,cache,point}=e;root.updateWorldMatrix(true,false);root.getWorldScale(size);const scale=size.x,eye=root.worldToLocal(camPos.clone()).toArray(),f=h/(2*Math.tan(camera.fov*Math.PI/360))*scale;
  const project=(p,ground=false)=>{world.fromArray(ground?p:point(p));root.localToWorld(world);if(ground)world.y=GY+.045;view.copy(world).applyMatrix4(camera.matrixWorldInverse);const depth=-view.z;if(depth<.12)return null;world.project(camera);return [(world.x+1)*w/2,(1-world.y)*h/2,depth];};
  const pr=p=>project(p);
  const particles=e.commands.map(o=>({p:o[4],em:o[2],art:o[5]}));const draw=e.u.key==='ramrider'?native.ramArt:native.sirkoArt;
  for(const [pass,{ctx}] of Object.entries(surfaces)){ctx.save();try{
   if(e.u.key==='sirko'&&pass==='ground'){
    const ground=particles.filter(p=>['seal','ripple','dust'].includes(p.art.kind)).map(p=>({...p,p:point(p.p)}));
    draw(ctx,p=>project(p,true),f,cache,ground,eye,pass);
   }else draw(ctx,pr,f,cache,particles,eye,pass);
  }catch(err){console.warn('Native Forge art render failed',e.u.key,err);}finally{ctx.restore();}}
 }
 for(const s of Object.values(surfaces))s.texture.needsUpdate=true;
 return {ground:surfaces.ground.texture,air:surfaces.air.texture};
}
