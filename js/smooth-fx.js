// Camera-facing soft glows, ribbons and ground rings in two bounded draw calls.
import * as THREE from 'three';
import {camera} from './scene.js';
const CAP=18432;
const color=new THREE.Color(),view=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3(),v0=new THREE.Vector3(),v1=new THREE.Vector3(),side=new THREE.Vector3(),mid=new THREE.Vector3(),look=new THREE.Vector3(),q=new THREE.Quaternion(),ux=new THREE.Vector3(1,0,0),uz=new THREE.Vector3(0,0,1);
const make=smoke=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,blending:smoke?THREE.NormalBlending:THREE.AdditiveBlending,toneMapped:false,
 vertexShader:'attribute vec4 rgba;attribute vec3 shape;varying vec4 vColor;varying vec3 vShape;void main(){vColor=rgba;vShape=shape;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'varying vec4 vColor;varying vec3 vShape;void main(){float f=vShape.z<0.5?pow(max(0.0,1.0-length(vShape.xy)),1.6):pow(max(0.0,1.0-abs(vShape.y)),0.85);gl_FragColor=vec4(vColor.rgb,vColor.a*f);}'});
const mats=[make(false),make(true)];
function batch(smoke){
 const pos=new Float32Array(CAP*3),rgba=new Float32Array(CAP*4),uv=new Float32Array(CAP*3),g=new THREE.BufferGeometry();
 for(const [name,data,size] of [['position',pos,3],['rgba',rgba,4],['shape',uv,3]])g.setAttribute(name,new THREE.BufferAttribute(data,size).setUsage(THREE.DynamicDrawUsage));
 const mesh=new THREE.Mesh(g,mats[smoke]);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=smoke?4:5;
 return {mesh,g,pos,rgba,uv,n:0};
}
export function smoothFX(root,u){
 const bs=[batch(0),batch(1)];for(const b of bs)root.add(b.mesh);
 function update(commands,reference,clip,explicitTarget=null){
  for(const b of bs)b.n=0;
  if(!commands?.length){for(const b of bs)b.mesh.visible=false;return;}
  root.updateWorldMatrix(true,false);root.getWorldQuaternion(q).invert();camera.getWorldPosition(view);root.worldToLocal(view);right.set(1,0,0).applyQuaternion(camera.quaternion).applyQuaternion(q);up.set(0,1,0).applyQuaternion(camera.quaternion).applyQuaternion(q);
  const target=explicitTarget||u.fxTarget||u.target,scale=root.scale.x||1,dist=target?Math.hypot(target.px-u.px,target.pz-u.pz):0;
  const ranged=!(u.T.melee??u.T.rng<2),directed=target&&(ranged||clip==='cast'&&['fox','crayfish','hare','mouse','ramrider','bull','vovkulaka','greywolf'].includes(u.key))&&reference>.5;
  const point=p=>{let z=p[2];if(directed){const start=Math.min(reference*.45,.45/scale),dest=Math.max(start+.01,dist/scale-root.position.z/scale);if(z>start)z=start+(z-start)*(dest-start)/Math.max(.1,reference-start);}return [p[0],p[1],z];};
  function vertex(b,p,a,s,t,k){if(b.n>=CAP)return;let i=b.n++;b.pos.set(p,i*3);b.rgba.set([color.r,color.g,color.b,a],i*4);b.uv.set([s,t,k],i*3);}
  function quad(b,a,c,d,e,alpha,kind=1){if(b.n+6>CAP)return;vertex(b,a,alpha,-1,-1,kind);vertex(b,c,alpha,1,-1,kind);vertex(b,d,alpha,1,1,kind);vertex(b,a,alpha,-1,-1,kind);vertex(b,d,alpha,1,1,kind);vertex(b,e,alpha,-1,1,kind);}
  const offset=(p,a,x,b,y)=>[p[0]+a.x*x+b.x*y,p[1]+a.y*x+b.y*y,p[2]+a.z*x+b.z*y];
  function stroke(b,pts,w,alpha){
   for(let i=1;i<pts.length;i++){const a=point(pts[i-1]),c=point(pts[i]);v0.fromArray(a);v1.fromArray(c);mid.copy(v0).add(v1).multiplyScalar(.5);side.copy(v1).sub(v0).cross(look.copy(view).sub(mid));if(side.lengthSq()<1e-8)side.copy(right);side.normalize().multiplyScalar(w);
    const x=side.x,y=side.y,z=side.z;quad(b,[a[0]-x,a[1]-y,a[2]-z],[c[0]-x,c[1]-y,c[2]-z],[c[0]+x,c[1]+y,c[2]+z],[a[0]+x,a[1]+y,a[2]+z],alpha,1);
   }
  }
  for(const o of commands){
   const [kind,col,rawAlpha,smoke]=o,b=bs[smoke?1:0],alpha=Math.min(1,rawAlpha*(clip==='cast'?1.42:1.15)),minWidth=(clip==='cast'?.035:.018)/scale;if(b.n>=CAP-6)continue;color.set(col);
   if(kind===0||kind===3){const p=point(kind===0?o[5]:o[6]),x=Math.max(minWidth,o[4]),y=kind===0?x:Math.max(minWidth,o[5]),a=kind===0?right:ux,d=kind===0?up:uz;
    quad(b,offset(p,a,-x,d,-y),offset(p,a,x,d,-y),offset(p,a,x,d,y),offset(p,a,-x,d,y),alpha,0);
   }else if(kind===1){stroke(b,o[5],Math.max(minWidth,o[4]),alpha);}
   else if(kind===2){const p=point(o[6]),r=o[4],w=Math.max(minWidth,o[5]),n=32;
    for(let i=0;i<n;i++){const a=i*6.283185/n,c=(i+1)*6.283185/n,at=(t,d)=>[p[0]+Math.cos(t)*d,p[1],p[2]+Math.sin(t)*d];quad(b,at(a,Math.max(0,r-w)),at(c,Math.max(0,r-w)),at(c,r+w),at(a,r+w),alpha,1);}
   }
  }
  for(const b of bs){b.mesh.visible=b.n>0;b.g.setDrawRange(0,b.n);if(b.n){for(const k of ['position','rgba','shape'])b.g.attributes[k].needsUpdate=true;}}
 }
 return {update,dispose(){for(const b of bs){root.remove(b.mesh);b.g.dispose();}}};
}
