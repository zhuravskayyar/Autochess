// Battle chick geometry follows Forge Ryaba chick() dimensions and palette.
import * as THREE from 'three';
import {P} from './fx.js';
const cube=new THREE.BoxGeometry(1,1,1),mat=new THREE.MeshLambertMaterial({color:0xffffff}),tmp=new THREE.Object3D(),color=new THREE.Color();
export function chickRig(u){
 const root=new THREE.Group(),rank=u.star,col=rank===3?'#e4a126':'#edb940',pale=rank===3?'#ffce55':'#ffe071',gold='#e4a126',parts=[];
 const b=(p,s,c,role='body')=>parts.push({p,s,c,role});
 b([0,.27,0],[.36,.34,.40],col);b([0,.27,.11],[.31,.27,.26],pale);b([0,.46,.12],[.29,.29,.29],pale,'head');b([0,.41,.29],[.13,.088,.14],gold,'head');
 for(const sg of [-1,1]){b([sg*.104,.49,.247],[.052,.085,.027],'#34241b','head');b([sg*.115,.515,.258],[.018,.021,.012],'#fff4d2','head');b([sg*.185,.28,-.015],[.09,.18,.24],col);b([sg*.092,.045,0],[.09,.09,.16],gold,sg<0?'footL':'footR');b([sg*.185,.24,-.11],[.085,.10,.15],rank===3?'#ffce55':'#d99c27');}
 b([0,.30,-.24],[.18,.15,.17],col);b([0,.36,-.245],[.13,.10,.13],pale);b([0,.24,.17],[.24,.10,.10],pale);b([0,.625,.08],[.10,.095,.13],rank>=2?'#bc3528':pale,'head');if(rank>=2)b([0,.30,.245],[.27,.064,.035],'#bc3528');if(rank===3){b([0,.65,.08],[.16,.045,.15],'#ffce55','head');b([0,.685,.08],[.05,.058,.06],'#fff4ae','head');}
 const mesh=new THREE.InstancedMesh(cube,mat,parts.length);mesh.frustumCulled=false;mesh.userData.unit=u;mesh.userData.outlineId=u.id;mesh.layers.enable(7);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(mesh);let t=0;
 const scale=rank===3?.85:rank===2?.8:.76;root.scale.setScalar(scale);
 function update(dt){t+=dt;const walk=u.moving?1:0,a=t*11,peck=Math.sin(Math.PI*Math.min(1,1-(u.atkT||0)))*(u.atkT>0?1:0);for(let i=0;i<parts.length;i++){const p=parts[i],step=p.role==='footL'?Math.sin(a):p.role==='footR'?-Math.sin(a):0;tmp.position.set(p.p[0],p.p[1]+(p.role.startsWith('foot')?.065*Math.max(0,step)*walk:.036*Math.abs(Math.sin(a))*walk),p.p[2]+(p.role==='head'?.12*peck:.08*step*walk));tmp.scale.fromArray(p.s);tmp.rotation.set(0,0,0);tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,color.set(p.c));}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;u.atkT=Math.max(0,(u.atkT||0)-dt*3);}
 function shatter(){for(const p of parts)P(u.px+p.p[0]*scale,u.mesh.position.y+p.p[1]*scale,u.pz+p.p[2]*scale,(Math.random()-.5)*1.5,1.4, (Math.random()-.5)*1.5,.9,.06,p.c,-12,{voxel:true});}
 update(0);return {root,update,reset(){t=0;update(0);},shatter,dispose(){mesh.dispose();root.clear();},height:.76*scale,footprint:{x:.21,z:.25,cx:0,cz:0},radius:.25,reach:.19,attackHit:.42,attackDuration:.7,castDuration:0,native:true};
}
