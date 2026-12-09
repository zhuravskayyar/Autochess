import * as THREE from 'three';
import {BOX,bx,scene} from './scene.js';
import {GY} from './util.js';

/* Дошка 8×8 і лавка в дусі Underlords: темна кам’яна плита, дві половини різного відтінку,
   золота лінія фронту, підсвічена зона розстановки, окремі слоти лавки. */
export const tileMeshes=[],tileGrid=[],benchTiles=[];

const TILE={
  mineA:'#566073',mineB:'#4b5567',      // своя половина: холодний сланець
  foeA:'#5a4650',foeB:'#503e48',        // ворожа: тепліший, темніший
  bench:'#3a4152',benchRim:'#b8913a'
};
function mkTile(kind,a,b,col){
  const m=new THREE.Mesh(BOX,new THREE.MeshLambertMaterial({color:col}));
  const bench=kind==='bench';
  m.scale.set(bench?.84:.95,bench?.12:.1,bench?.84:.95);m.receiveShadow=true;
  const t=bench?{kind,i:a}:{kind,x:a,z:b};
  m.position.set(a-3.5,GY-.05,bench?5.5:b-3.5);
  m.userData.tile=t;m.userData.base=col;scene.add(m);tileMeshes.push(m);return m;
}

/* основа: масивна плита з рамкою */
bx(scene,9.5,.5,11.0,0,2.85,1,'#262b36');
bx(scene,9.3,.12,10.8,0,3.1,1,'#323847');
for(const [w,h,d,x,z] of [[9.7,.3,.3,0,-4.4],[9.7,.3,.3,0,6.4],[.3,.3,10.8,-4.7,1],[.3,.3,10.8,4.7,1]])bx(scene,w,h,d,x,3.18,z,'#1d2129');
// золотий кант по внутрішньому краю
for(const [w,d,x,z] of [[9.1,.06,0,-4.22],[9.1,.06,0,6.22],[.06,10.5,-4.52,1],[.06,10.5,4.52,1]])bx(scene,w,.03,d,x,GY-.03,z,TILE.benchRim,{noShadow:true});

/* клітинки поля */
for(let x=0;x<8;x++){tileGrid[x]=[];for(let z=0;z<8;z++){
  const mine=z>=4,chk=(x+z)%2===0;
  tileGrid[x][z]=mkTile('board',x,z,mine?(chk?TILE.mineA:TILE.mineB):(chk?TILE.foeA:TILE.foeB));
}}
/* лінія фронту й підсвітка зони гравця */
bx(scene,8.1,.02,.07,0,GY+.012,0,'#ffd23f',{basic:true,noShadow:true});
for(const [w,d,x,z] of [[8.1,.05,0,4.02],[.05,4.1,-4.02,2],[.05,4.1,4.02,2]])bx(scene,w,.02,d,x,GY+.012,z,'#58d6ff',{basic:true,noShadow:true});
for(const [w,d,x,z] of [[8.1,.05,0,-4.02],[.05,4.1,-4.02,-2],[.05,4.1,4.02,-2]])bx(scene,w,.02,d,x,GY+.012,z,'#ff6b6b',{basic:true,noShadow:true});

/* лавка: окрема плита під полем, слоти в золотих рамках */
bx(scene,9.1,.2,1.3,0,3.02,5.5,'#232833');
for(let i=0;i<8;i++){
  bx(scene,.98,.05,.98,i-3.5,GY-.1,5.5,TILE.benchRim,{noShadow:true});
  benchTiles[i]=mkTile('bench',i,0,TILE.bench);
}
