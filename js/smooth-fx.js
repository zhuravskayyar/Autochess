// Camera-facing soft glows, ribbons and ground rings in two bounded draw calls.
import * as THREE from 'three';
import {camera} from './scene.js';
import {GY} from './util.js';
import {waterFX} from './water-fx.js';
import {nativeArtLayer} from './native-art-layer.js';
const CAP=72000;
const color=new THREE.Color(),view=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3(),v0=new THREE.Vector3(),v1=new THREE.Vector3(),side=new THREE.Vector3(),mid=new THREE.Vector3(),look=new THREE.Vector3(),q=new THREE.Quaternion(),ux=new THREE.Vector3(1,0,0),uz=new THREE.Vector3(0,0,1);
const make=smoke=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,blending:smoke?THREE.NormalBlending:THREE.AdditiveBlending,toneMapped:false,
 vertexShader:'attribute vec4 rgba;attribute vec3 shape;varying vec4 vColor;varying vec3 vShape;void main(){vColor=rgba;vShape=shape;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'varying vec4 vColor;varying vec3 vShape;void main(){float f=vShape.z<0.5?pow(max(0.0,1.0-length(vShape.xy)),1.6):pow(max(0.0,1.0-abs(vShape.y)),0.85);gl_FragColor=vec4(vColor.rgb,vColor.a*f);}'});
const mats=[make(false),make(true)];
// Masha has no decorative perimeter VFX. Guard every playback path, including
// separately spawned pie impacts and older exported ribbon/ground commands.
export function mashaArtCommand(o){
 if([2,3,9].includes(o[0]))return false;
 if(o[0]===0&&o[5]?.[1]<.14&&!o[3])return false;
 if(o[0]===1&&o[5]?.length>1){
  const ys=o[5].map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys);
  if(hi<.25&&hi-lo<.035)return false;
  const a=o[5][0],b=o[5].at(-1);
  if(o[5].length>5&&hi-lo<.035&&Math.hypot(a[0]-b[0],a[2]-b[2])<.045)return false;
 }
 return true;
}
function batch(smoke){
 const capacity=768,pos=new Float32Array(capacity*3),rgba=new Float32Array(capacity*4),uv=new Float32Array(capacity*3),g=new THREE.BufferGeometry();
 for(const [name,data,size] of [['position',pos,3],['rgba',rgba,4],['shape',uv,3]])g.setAttribute(name,new THREE.BufferAttribute(data,size).setUsage(THREE.DynamicDrawUsage));
 const mesh=new THREE.Mesh(g,mats[smoke]);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=smoke?4:5;
 return {mesh,g,pos,rgba,uv,n:0,capacity};
}
function reserve(b,n){if(n<=b.capacity)return;const capacity=Math.min(CAP,Math.max(n,b.capacity*2));const old=b.g;const g=new THREE.BufferGeometry();b.pos=new Float32Array(capacity*3);b.rgba=new Float32Array(capacity*4);b.uv=new Float32Array(capacity*3);for(const [name,data,size] of [['position',b.pos,3],['rgba',b.rgba,4],['shape',b.uv,3]])g.setAttribute(name,new THREE.BufferAttribute(data,size).setUsage(THREE.DynamicDrawUsage));b.g=g;b.mesh.geometry=g;b.capacity=capacity;old.dispose();}
export function smoothFX(root,u){
 const bs=[batch(0),batch(1)];let water=null,native=null;for(const b of bs)root.add(b.mesh);
 function update(commands,reference,clip,explicitTarget=null){
  for(const b of bs)b.n=0;
  if(u.key==='masha'&&commands?.length)commands=commands.filter(mashaArtCommand);
  if(commands?.length)commands=commands.filter(o=>!(['#71806f','#9caa92','#9e7f48','#b35b36','#416f61'].includes(String(o[1]).toLowerCase())&&((o[0]===0&&o[5]?.[1]<.16)||(o[0]===1&&o[5]?.every(p=>p[1]<.16))||([2,3].includes(o[0])&&o[6]?.[1]<.16))));
  if(!commands?.length){for(const b of bs)b.mesh.visible=false;water?.update([],p=>p);native?.update([],p=>p);return;}
  root.updateWorldMatrix(true,false);root.getWorldQuaternion(q).invert();camera.getWorldPosition(view);root.worldToLocal(view);right.set(1,0,0).applyQuaternion(camera.quaternion).applyQuaternion(q);up.set(0,1,0).applyQuaternion(camera.quaternion).applyQuaternion(q);
  const target=explicitTarget||u.fxTarget||u.target,scale=root.scale.x||1,dist=target?Math.hypot(target.px-u.px,target.pz-u.pz):0;
  const ranged=!(u.T.melee??u.T.rng<2),directed=target&&(clip==='attack'&&ranged||clip==='cast'&&(ranged||['fox','crayfish','hare','mouse','ramrider','bull','vovkulaka','greywolf','sirko','kotsky','kolobok'].includes(u.key)))&&reference>.5;
  const groundPoint=p=>{const out=point(p);v0.set(out[0],out[1],out[2]);root.localToWorld(v0);v0.y=GY+.045;root.worldToLocal(v0);return v0.toArray();};
  const point=p=>{let z=p[2];if(directed){const start=Math.min(reference*.45,.45/scale),dest=Math.max(start+.01,dist/scale-root.position.z/scale);if(z>start)z=start+(z-start)*(dest-start)/Math.max(.1,reference-start);}return [p[0],p[1],z];};
  if(commands.some(o=>o[0]===4))water??=waterFX(root);water?.update(commands,point);
  if(commands.some(o=>o[0]===6))native??=nativeArtLayer(root,u);native?.update(commands,point);
  const cost=o=>o[0]===1?Math.max(0,o[5].length-1)*6:o[0]===2?Math.max(48,o[7]||64)*6:o[0]===5?Math.max(0,o[4].length-1)*6:o[0]===7?Math.max(0,o[4].length-1)*12:o[0]===8?12:o[0]===9?18:o[0]===0||o[0]===3?6:0;
  for(let i=0;i<2;i++)reserve(bs[i],Math.min(CAP,commands.filter(o=>(o[3]?1:0)===i).reduce((n,o)=>n+cost(o),0)));
  function vertex(b,p,a,s,t,k){if(b.n>=b.capacity)return;let i=b.n++;let j=i*3,h=i*4;b.pos[j]=p[0];b.pos[j+1]=p[1];b.pos[j+2]=p[2];b.rgba[h]=color.r;b.rgba[h+1]=color.g;b.rgba[h+2]=color.b;b.rgba[h+3]=a;b.uv[j]=s;b.uv[j+1]=t;b.uv[j+2]=k;}
  function quad(b,a,c,d,e,alpha,kind=1){if(b.n+6>b.capacity)return;vertex(b,a,alpha,-1,-1,kind);vertex(b,c,alpha,1,-1,kind);vertex(b,d,alpha,1,1,kind);vertex(b,a,alpha,-1,-1,kind);vertex(b,d,alpha,1,1,kind);vertex(b,e,alpha,-1,1,kind);}
  const offset=(p,a,x,b,y)=>[p[0]+a.x*x+b.x*y,p[1]+a.y*x+b.y*y,p[2]+a.z*x+b.z*y];
  function stroke(b,pts,w,alpha){
   for(let i=1;i<pts.length;i++){const a=point(pts[i-1]),c=point(pts[i]);v0.fromArray(a);v1.fromArray(c);mid.copy(v0).add(v1).multiplyScalar(.5);side.copy(v1).sub(v0).cross(look.copy(view).sub(mid));if(side.lengthSq()<1e-8)side.copy(right);side.normalize().multiplyScalar(w);
    const x=side.x,y=side.y,z=side.z;quad(b,[a[0]-x,a[1]-y,a[2]-z],[c[0]-x,c[1]-y,c[2]-z],[c[0]+x,c[1]+y,c[2]+z],[a[0]+x,a[1]+y,a[2]+z],alpha,1);
   }
  }
  for(const o of commands){
   const [kind,col,rawAlpha,smoke]=o,b=bs[smoke?1:0],alpha=rawAlpha,minWidth=.006;if(kind===4||kind===6||b.n>=b.capacity)continue;color.set(col);
   if(kind===0||kind===3){const p=kind===3?groundPoint(o[6]):point(o[5]);const x=Math.max(minWidth,o[4]),y=kind===0?x:Math.max(minWidth,o[5]),a=kind===0?right:ux,d=kind===0?up:uz;
    quad(b,offset(p,a,-x,d,-y),offset(p,a,x,d,-y),offset(p,a,x,d,y),offset(p,a,-x,d,y),alpha,0);
   }else if(kind===1){stroke(b,o[5],Math.max(minWidth,o[4]),alpha);}
   else if(kind===2){const p=o[6][1]<.25?groundPoint(o[6]):point(o[6]);const r=o[4],w=Math.max(minWidth,o[5]),n=Math.max(48,o[7]||64);
    // UVs run radially, never along the circumference: no per-segment fade or seams.
    for(let i=0;i<n;i++){const a=i*2*Math.PI/n,c=(i+1)*2*Math.PI/n,at=(t,d)=>[p[0]+Math.cos(t)*d,p[1],p[2]+Math.sin(t)*d],A=at(a,Math.max(0,r-w)),B=at(c,Math.max(0,r-w)),C=at(c,r+w),D=at(a,r+w);if(b.n+6>b.capacity)break;vertex(b,A,alpha,0,-1,1);vertex(b,B,alpha,0,-1,1);vertex(b,C,alpha,0,1,1);vertex(b,A,alpha,0,-1,1);vertex(b,C,alpha,0,1,1);vertex(b,D,alpha,0,1,1);}
   }else if(kind===5){const edges=o[4];for(let i=1;i<edges.length;i++){quad(b,point(edges[i-1][0]),point(edges[i][0]),point(edges[i][1]),point(edges[i-1][1]),alpha,1);}}
   else if(kind===7){const edges=o[4];for(let i=1;i<edges.length;i++){const a=edges[i-1],z=edges[i],A=point(a.inner),B=point(z.inner),C=point(z.tip),D=point(a.tip),mid=(x,y)=>x.map((v,k)=>v+(y[k]-v)*.68),M=mid(A,D),N=mid(B,C);quad(b,A,B,N,M,alpha*.50,1);quad(b,M,N,C,D,alpha*Math.min(a.a,z.a),1);}}
   else if(kind===8){const p=o[5],r=o[4],w=r*.22;stroke(b,[[p[0],p[1]-r,p[2]],[p[0],p[1]+r,p[2]]],w,alpha);stroke(b,[[p[0]-r*.7,p[1],p[2]],[p[0]+r*.7,p[1],p[2]]],w,alpha);}
   else if(kind===9){const p=groundPoint(o[5]),r=o[4];for(let i=0;i<6;i++){const a=i*Math.PI/3+.18,at=(rad,ang)=>[p[0]+Math.cos(ang)*rad,p[1],p[2]+Math.sin(ang)*rad];vertex(b,at(r*.73,a),alpha*.6,0,0,1);vertex(b,at(r*.94,a-.12),alpha,0,0,1);vertex(b,at(r*.94,a+.12),alpha,0,0,1);}}
  }
  for(const b of bs){b.mesh.visible=b.n>0;b.g.setDrawRange(0,b.n);if(b.n){for(const k of ['position','rgba','shape']){const a=b.g.attributes[k];a.clearUpdateRanges();a.addUpdateRange(0,b.n*a.itemSize);a.needsUpdate=true;}}}
 }
 return {update,dispose(){water?.dispose();native?.dispose();for(const b of bs){root.remove(b.mesh);b.g.dispose();}}};
}
