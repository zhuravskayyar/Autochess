import * as THREE from 'three';
import {P} from './fx.js';
import {BOX,bonfireLight,bx,scene} from './scene.js';
import {clamp,pick,rnd,rr,rs} from './util.js';

export const N=48,HALF=24;
export const hash=(x,z)=>{const h=Math.sin(x*127.1+z*311.7)*43758.5453;return h-Math.floor(h);};
export const vnoise=(x,z)=>{const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  const a=hash(xi,zi),b=hash(xi+1,zi),c=hash(xi,zi+1),d=hash(xi+1,zi+1);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;};
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const HUTS=[{x:-10,z:-2.5,r:Math.PI/2},{x:-10.5,z:5.5,r:Math.PI/2},{x:-4.5,z:-11,r:0},{x:5,z:-11.5,r:0}];
export const riverX=z=>12+2*Math.sin(z*.3);
export function height(x,z){
  const d=Math.hypot(x*.85,z-1.5);
  const n=vnoise(x*.18+3,z*.18+7)*.7+vnoise(x*.45,z*.45)*.3;
  const edge=19-n*4;
  if(d>edge)return 1;
  let h=3+Math.round(n*4*smooth(8,15,d));
  if(d>edge-2.2)h=Math.min(h,3);
  for(const k of HUTS)if(Math.hypot(x-k.x,z-k.z)<2.8)h=3;
  const rx=riverX(z),dx=Math.abs(x-rx);
  if(Math.abs(z-3)<1.7&&dx<4)h=dx<1.5?1:3;
  else if(dx<1.5)h=1;
  if(Math.abs(x)<=6.5&&z>=-7&&z<=9)h=3;
  return h;
}
export const hs=[];
for(let i=0;i<N;i++){hs[i]=[];for(let j=0;j<N;j++)hs[i][j]=height(i-HALF,j-HALF);}
export const H=(x,z)=>{const i=Math.round(x)+HALF,j=Math.round(z)+HALF;return(hs[i]&&hs[i][j])||1;};
export const GRASS=['#6fb34a','#78bd52','#67a944','#82c65a'];
export const cubes=[];
export const tmpCol=new THREE.Color();
for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const h=hs[i][j],x=i-HALF,z=j-HALF;
  const nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>(hs[i+a]&&hs[i+a][j+b])||0);
  const low=Math.max(0,Math.min(h-1,Math.min(...nb)));
  const nearWater=nb.some(v=>v<=2);
  for(let y=low;y<h;y++){
    let c;
    if(y===h-1){
      if(h<=1)c='#cdb985';
      else if(h===3&&nearWater)c=pick(['#e8d49a','#dcc78c']);
      else if(h>=7)c='#eef3f7';
      else if(h>=6)c=pick(['#8f9399','#9aa0a6','#7e8389']);
      else if(Math.abs(x)<=6.5&&z>=-7&&z<=9&&h===3)c=['#4a505c','#454b57','#505662'][Math.floor(hash(x*2.3,z*1.9)*3)];
      else c=GRASS[Math.floor(hash(x*3.1,z*1.7)*GRASS.length)];
    }else c=h>=6?'#6d6f73':'#7a5a3a';
    tmpCol.set(c);const hsl={};tmpCol.getHSL(hsl);tmpCol.setHSL(hsl.h,hsl.s,clamp(hsl.l+(hash(x+y,z*2)-.5)*.06,0,1));
    cubes.push([x,y+.5,z,tmpCol.r,tmpCol.g,tmpCol.b]);
  }
}
export const terrain=new THREE.InstancedMesh(BOX,new THREE.MeshLambertMaterial({color:0xffffff}),cubes.length);
{const d=new THREE.Object3D(),c=new THREE.Color();cubes.forEach((q,i)=>{d.position.set(q[0],q[1],q[2]);d.updateMatrix();terrain.setMatrixAt(i,d.matrix);c.setRGB(q[3],q[4],q[5]);terrain.setColorAt(i,c);});}
terrain.receiveShadow=true;scene.add(terrain);
export const water=new THREE.Mesh(new THREE.PlaneGeometry(500,500),new THREE.MeshLambertMaterial({color:0x3f95d6,transparent:true,opacity:.8}));
water.rotation.x=-Math.PI/2;water.position.y=2.55;scene.add(water);

/* дошка */
export const emit=[],scenery=[];
export const flameCols=['#ff5a1f','#ff9d1f','#ffd23f','#ff7a1f'];
export function addFlame(x,y,z,rate){emit.push({x,y,z,rate,acc:0,f:e=>P(e.x+rnd(-.1,.1),e.y,e.z+rnd(-.1,.1),rnd(-.2,.2),rnd(1.2,2.4),rnd(-.2,.2),rnd(.5,.9),rnd(.1,.2),pick(flameCols),0,{drag:.6})});}
export function addSmoke(x,y,z,rate){emit.push({x,y,z,rate,acc:0,f:e=>P(e.x+rnd(-.05,.05),e.y,e.z+rnd(-.05,.05),rnd(.1,.4),rnd(.6,1),rnd(-.1,.1),rnd(1.8,2.6),rnd(.16,.26),pick(['#bdbdbd','#d6d6d6','#a8a8a8']),0,{drag:.1})});}

export function birch(x,y,z,s=1){
  const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);scenery.push(g);
  bx(g,.22,1.5*s,.22,0,.75*s,0,'#efeee6');
  for(const k of[.45,.9,1.2])bx(g,.235,.07,.235,0,k*s,0,'#2b2b2b');
  const gr=pick(['#6fae45','#78b84c','#65a33f']);
  bx(g,1,.6*s,1,0,1.65*s,0,gr);bx(g,.75,.5*s,.75,0,2.1*s,0,'#7fc04f');bx(g,.45,.35*s,.45,0,2.45*s,0,'#8fd05f');
}
export function spruce(x,y,z,s=1){
  const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);scenery.push(g);
  bx(g,.25,.6*s,.25,0,.3*s,0,'#6b4a2b');
  [[1.35,.8,'#2f6b3a'],[1.05,1.15,'#357a42'],[.75,1.5,'#3d8a4a'],[.45,1.85,'#47995a']].forEach(([w,yy,c])=>bx(g,w,.4*s,w,0,yy*s,0,c));
}
export function mushroom(x,y,z){const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);scenery.push(g);bx(g,.08,.16,.08,0,.08,0,'#efe6d0');bx(g,.24,.1,.24,0,.2,0,'#d6362b');bx(g,.05,.03,.05,.05,.26,.04,'#fff');}
export function hay(x,y,z){const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);scenery.push(g);bx(g,1,.5,1,0,.25,0,'#d8b64a');bx(g,.8,.4,.8,0,.7,0,'#e2c25a');bx(g,.5,.3,.5,0,1.05,0,'#ecd06a');}
export function hut(x,y,z,rot){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rot;scene.add(g);scenery.push(g);
  bx(g,2.4,1,1.9,0,.5,0,'#8a5a2e');
  for(const k of[.2,.45,.7,.95])bx(g,2.43,.07,1.93,0,k,0,'#6e4521');
  [[1.7,1.1],[1.2,1.3],[.7,1.5],[.3,1.7]].forEach(([w,yy])=>{bx(g,.08,.2,w,1.16,yy,0,'#8a5a2e');bx(g,.08,.2,w,-1.16,yy,0,'#8a5a2e');});
  bx(g,2.8,.14,1.3,0,1.42,.45,'#c9a24a',{rx:.75});bx(g,2.8,.14,1.3,0,1.42,-.45,'#b8923e',{rx:-.75});
  bx(g,2.85,.12,.14,0,1.86,0,'#8a6a2a');
  bx(g,.5,.8,.06,0,.4,.96,'#4a2c14');
  bx(g,.42,.36,.06,.75,.62,.96,'#ffd88a',{basic:true});bx(g,.5,.06,.08,.75,.82,.97,'#6e4521');
  bx(g,.3,.75,.3,-.7,1.9,-.3,'#8d9096');
  const c=Math.cos(rot),s=Math.sin(rot),lx=-.7,lz=-.3;
  addSmoke(x+lx*c+lz*s,y+2.3,z-lx*s+lz*c,2.2);
}
export function idol(x,y,z){
  const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);scenery.push(g);
  bx(g,1.3,.2,1.3,0,.1,0,'#8d9096');bx(g,.95,.2,.95,0,.3,0,'#9aa0a6');
  bx(g,.5,2.2,.5,0,1.5,0,'#7b4a25');bx(g,.64,.72,.64,0,2.75,0,'#8c5a2e');
  bx(g,.1,.1,.04,-.15,2.85,.33,'#ff3b1f',{basic:true});bx(g,.1,.1,.04,.15,2.85,.33,'#ff3b1f',{basic:true});
  bx(g,.4,.07,.04,0,2.62,.33,'#ffd23f');bx(g,.54,.16,.54,0,3.2,0,'#d4af37');
  idol.top={x,y:y+3.4,z};
}
export function torch(x,y,z){const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);scenery.push(g);bx(g,.3,1.1,.3,0,.55,0,'#7b7f86');bx(g,.44,.14,.44,0,1.15,0,'#5f646b');addFlame(x,y+1.3,z,26);}
export function bonfire(x,y,z){const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);scenery.push(g);
  for(let i=0;i<8;i++){const a=i/8*6.283;bx(g,.3,.2,.3,Math.cos(a)*.7,.1,Math.sin(a)*.7,'#8d9096');}
  bx(g,.9,.14,.14,0,.2,0,'#6b4a2b',{rx:0});bx(g,.14,.14,.9,0,.2,0,'#5a3c20');bx(g,.14,.14,.8,0,.34,0,'#7b5430',{rz:0});
  bonfireLight.position.set(x,y+1.2,z);addFlame(x,y+.4,z,60);}
export function bridge(z){
  const rx=riverX(z),g=new THREE.Group();g.position.set(rx,3,z);scene.add(g);scenery.push(g);
  for(let k=-2.4;k<=2.4;k+=.4)bx(g,.34,.1,1.4,k,.05,0,'#9a6a36');
  for(const sz of[-.68,.68]){bx(g,5,.1,.1,0,.55,sz,'#7b5430');for(const k of[-2.3,0,2.3])bx(g,.12,.6,.12,k,.3,sz,'#6e4521');}
}
HUTS.forEach(k=>hut(k.x,3,k.z,k.r));
bridge(3);
idol(-5.9,3,-5.9);
bonfire(5.9,3,7.2);
[[-4.9,-4.6],[4.9,-4.6],[-4.9,6.6],[4.9,6.6]].forEach(([x,z])=>torch(x,3,z));
{let n=0,t=0;
 while(n<85&&t<1200){t++;const x=rr(-22,22),z=rr(-22,22),h=H(x,z);
  if(h<3)continue;if(Math.abs(x)<8.4&&z>-8.8&&z<10.8)continue;
  if(HUTS.some(k=>Math.hypot(x-k.x,z-k.z)<3.8))continue;if(Math.abs(x-riverX(z))<3.2)continue;
  const s=rr(.85,1.3);(rs()<.45?birch:spruce)(x,h,z,s);n++;}
 for(let i=0,m=0;m<28&&i<600;i++){const x=rr(-20,20),z=rr(-20,20),h=H(x,z);if(h<3||h>5)continue;if(Math.abs(x)<7&&z>-8&&z<10)continue;mushroom(x,h,z);m++;}
 [[-8.2,-6],[-8,8.4],[8.4,-5]].forEach(([x,z])=>hay(x,H(x,z),z));
}
{const fl=new THREE.InstancedMesh(BOX,new THREE.MeshBasicMaterial({color:0xffffff}),320),d=new THREE.Object3D(),c=new THREE.Color();let m=0;
 for(let i=0;i<2000&&m<320;i++){const x=rr(-21,21),z=rr(-21,21),h=H(x,z);if(h<3||h>5)continue;if(Math.abs(x)<4.9&&z>-4.7&&z<6.9)continue;if(Math.abs(x-riverX(z))<2.6)continue;
  d.position.set(x,h+.06,z);d.scale.setScalar(.1);d.updateMatrix();fl.setMatrixAt(m,d.matrix);c.set(pick(['#ff6b81','#ffd93d','#ffffff','#9b8cff','#ff9f43']));fl.setColorAt(m,c);m++;}
 fl.count=m;scene.add(fl);}

// Batch static decorations by material, preserving exact transforms and appearance.
{const byMaterial=new Map();for(const g of scenery){g.updateMatrixWorld(true);g.traverse(m=>{if(!m.isMesh||m.geometry!==BOX)return;const key=m.material.uuid+'|'+m.castShadow+'|'+m.receiveShadow;let b=byMaterial.get(key);if(!b)byMaterial.set(key,b={material:m.material,cast:m.castShadow,receive:m.receiveShadow,matrices:[]});b.matrices.push(m.matrixWorld.clone());});scene.remove(g);}for(const b of byMaterial.values()){const m=new THREE.InstancedMesh(BOX,b.material,b.matrices.length);b.matrices.forEach((x,i)=>m.setMatrixAt(i,x));m.castShadow=b.cast;m.receiveShadow=b.receive;m.computeBoundingSphere();scene.add(m);}scenery.length=0;}
