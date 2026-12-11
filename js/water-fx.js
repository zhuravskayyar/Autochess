// Port of Character Forge IVA_WATER_V6: original geometry, texture stops and physical material.
import * as THREE from 'three';
const geos={orb:new THREE.SphereGeometry(.5,12,8),drop:new THREE.SphereGeometry(.5,8,6),ring:new THREE.RingGeometry(.84,1,48),foam:new THREE.PlaneGeometry(1,1),pool:new THREE.PlaneGeometry(1,1)};
const textures={};
function texture(kind){if(textures[kind])return textures[kind];const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d'),g=x.createRadialGradient(64,64,5,64,64,62);
 const stops=kind==='foam'?[[0,.92],[.38,.68],[.72,.16],[1,0]]:[[0,.65],[.42,.42],[.8,.07],[1,0]];
 for(const [a,b] of stops)g.addColorStop(a,'rgba(255,255,255,'+b+')');x.fillStyle=g;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return textures[kind]=t;}
function object(kind){let o;
 if(kind==='mist')o=new THREE.Sprite(new THREE.SpriteMaterial({map:texture('mist'),color:0xffffff,transparent:true,depthWrite:false,opacity:1}));
 else if(['foam','pool','ring'].includes(kind)){o=new THREE.Mesh(geos[kind],new THREE.MeshBasicMaterial({map:kind==='ring'?null:texture('foam'),transparent:true,depthWrite:false,side:THREE.DoubleSide,color:0xffffff}));o.rotation.x=-Math.PI/2;}
 else o=new THREE.Mesh(geos[kind]||geos.orb,new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.18,metalness:.04,clearcoat:1,clearcoatRoughness:.14,emissive:0x0d3345,emissiveIntensity:.35,transparent:true,depthWrite:false,opacity:.9}));
 o.frustumCulled=false;o.visible=false;return o;}
export function waterFX(root){const pool=new Map();
 return {update(commands,point){const counts={};for(const list of pool.values())for(const o of list)o.visible=false;
 for(const [kind,col,alpha,smoke,type,pos,s,rot] of commands){if(kind!==4)continue;const n=counts[type]||0;counts[type]=n+1;let list=pool.get(type);if(!list)pool.set(type,list=[]);let o=list[n];if(!o){o=object(type);root.add(o);list[n]=o;}o.visible=true;o.position.fromArray(point(pos));if(['pool','foam','ring'].includes(type))o.position.y=Math.max(o.position.y,(-root.position.y+.025)/(root.scale.y||1));o.material.color.set(col);o.material.opacity=alpha;
 if(['foam','pool','ring'].includes(type))o.scale.set(s[0],s[2],1);else if(type==='mist')o.scale.set(s[0],s[1],1);else{o.scale.fromArray(s);o.quaternion.fromArray(rot||[0,0,0,1]);}
 }},dispose(){for(const list of pool.values())for(const o of list){root.remove(o);o.material.dispose();}pool.clear();}};}
