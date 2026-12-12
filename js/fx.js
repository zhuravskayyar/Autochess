import * as THREE from 'three';
import {BOX,camera,fxLight,scene} from './scene.js';
import {$,GY,pick,rnd} from './util.js';

export const MAXP=1600;
const glowGeometry=new THREE.SphereGeometry(1,6,4);
export const pmesh=new THREE.InstancedMesh(glowGeometry,new THREE.MeshBasicMaterial({color:0xffffff}),MAXP);
const debris=new THREE.InstancedMesh(BOX,new THREE.MeshBasicMaterial({color:0xffffff}),MAXP);debris.instanceMatrix.setUsage(THREE.DynamicDrawUsage);debris.frustumCulled=false;debris.count=0;scene.add(debris);
pmesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);pmesh.frustumCulled=false;pmesh.count=0;
pmesh.setColorAt(0,new THREE.Color());scene.add(pmesh);
export const parts=[],colMap={},dummy=new THREE.Object3D();
export const colOf=c=>c&&c.isColor?c:(colMap[c]||(colMap[c]=new THREE.Color(c)));
export function P(x,y,z,vx,vy,vz,life,size,color,g=-14,o){
  if(parts.length>=MAXP)return;
  parts.push({x,y,z,vx,vy,vz,life,max:life,size,c:colOf(color),g,bounce:o&&o.bounce!=null?o.bounce:.35,drag:o&&o.drag||0,voxel:!!o?.voxel,rx:rnd(0,6.28),ry:rnd(0,6.28),rz:rnd(0,6.28)});
}
export function updateParticles(dt){
  updateRings(dt);
  let n=0;
  for(let i=0;i<parts.length;i++){
    const p=parts[i];p.life-=dt;if(p.life<=0)continue;
    p.vy+=p.g*dt;
    if(p.drag){const k=Math.max(0,1-p.drag*dt);p.vx*=k;p.vy*=k;p.vz*=k;}
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    if(p.g<0&&p.x>-6.5&&p.x<6.5&&p.z>-7&&p.z<9&&p.y<GY){p.y=GY;p.vy*=-p.bounce;p.vx*=.72;p.vz*=.72;if(Math.abs(p.vy)<.6)p.vy=0;}
    parts[n++]=p;
  }
  parts.length=n;
  let smoothN=0,voxelN=0;for(let i=0;i<n;i++){
    const p=parts[i],k=p.life/p.max,s=p.size*Math.min(1,k*2.4),mesh=p.voxel?debris:pmesh,index=p.voxel?voxelN++:smoothN++;
    dummy.position.set(p.x,p.y,p.z);dummy.scale.setScalar(s);if(p.voxel){p.rx+=dt*4;p.ry+=dt*6;p.rz+=dt*3;dummy.rotation.set(p.rx,p.ry,p.rz);}else dummy.rotation.set(0,0,0);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,p.c);
  }
  pmesh.count=smoothN;debris.count=voxelN;for(const m of [pmesh,debris]){if(!m.count)continue;for(const a of [m.instanceMatrix,m.instanceColor])if(a){a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true;}}
}
export const timers=[];
export const later=(t,fn)=>timers.push({t,fn});
export function clearTimers(){timers.length=0;}
export function runTimers(dt){for(let i=timers.length-1;i>=0;i--){const T=timers[i];T.t-=dt;if(T.t<=0){timers.splice(i,1);T.fn();}}}
export function burst(p,cols,n,speed,size,life,up=3,g=-14){const cs=Array.isArray(cols)?cols:[cols];
  for(let i=0;i<n;i++){const a=rnd(0,6.283),s=speed*rnd(.35,1);P(p.x,p.y,p.z,Math.cos(a)*s,up*rnd(.4,1.3)+rnd(0,speed*.4),Math.sin(a)*s,life*rnd(.6,1.2),size*rnd(.6,1.4),pick(cs),g);}}
const ringGeo=new THREE.RingGeometry(.82,1,64),rings=[];
export function ring(p,cols,radius,n=28,life=.5,size=.14){const cs=Array.isArray(cols)?cols:[cols];if(rings.length>=48)return;const m=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:cs[0],transparent:true,opacity:.7,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.position.set(p.x,(p.y??GY)+.035,p.z);m.scale.setScalar(.05);scene.add(m);rings.push({m,t:0,life,radius});}
function updateRings(dt){for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.t+=dt;const k=r.t/r.life;if(k>=1){scene.remove(r.m);r.m.material.dispose();rings.splice(i,1);continue;}r.m.scale.setScalar(Math.max(.05,r.radius*(.15+.85*k)));r.m.material.opacity=.65*(1-k);}}
export function rise(p,cols,n,spread=.5,vy=2.2,life=.9,size=.1){const cs=Array.isArray(cols)?cols:[cols];
  for(let i=0;i<n;i++)P(p.x+rnd(-spread,spread),p.y+rnd(0,.4),p.z+rnd(-spread,spread),rnd(-.3,.3),vy*rnd(.6,1.3),rnd(-.3,.3),life*rnd(.7,1.3),size*rnd(.7,1.3),pick(cs),0,{drag:.5});}
let shakeAmt=0;
export const shake=a=>{shakeAmt=Math.max(shakeAmt,a);};
const camOff=new THREE.Vector3();
export function shakeOff(camera){camera.position.sub(camOff);}
export function shakeOn(dt,camera){
  shakeAmt*=Math.pow(.02,dt);if(shakeAmt<.003)shakeAmt=0;
  camOff.set(rnd(-1,1)*shakeAmt,rnd(-1,1)*shakeAmt,rnd(-1,1)*shakeAmt);camera.position.add(camOff);
}
export function flashLight(x,z,col,power){fxLight.position.set(x,GY+2,z);fxLight.color.set(col);fxLight.intensity=power;}
export function ftext(p,txt,col='#fff'){
  const v=new THREE.Vector3(p.x,p.y,p.z).project(camera);
  if(v.z>1)return;
  const d=document.createElement('div');d.className='ft';d.textContent=txt;d.style.color=col;
  d.style.left=((v.x*.5+.5)*innerWidth)+'px';d.style.top=((-v.y*.5+.5)*innerHeight)+'px';
  $('fx').appendChild(d);setTimeout(()=>d.remove(),950);
}
