// Ground and aimed spells live under the scene, never under a moving hero.
// Source and destination are immutable snapshots. Only an explicitly unit-bound effect may track.
import * as THREE from 'three';
import {scene} from './scene.js';
import {GY} from './util.js';
import {smoothFX} from './smooth-fx.js';
import {assets} from './forge-assets.js';
export const WORLD_CASTS=new Set(['fox','bull','frog','crayfish','zmey','kotsky']);
const tracks=[],zones=[];
export function castAnchor(u,t){const x=u.px,z=u.pz,tx=t?.px??x,tz=t?.pz??z;return Object.freeze({x,z,tx,tz,face:Math.hypot(tx-x,tz-z)>.001?Math.atan2(tx-x,tz-z):u.face});}
export function startWorldCast(u,anchor){
 const track=assets[u.key]?.motion?.[u.star]?.cast,model=u.forge?.root;
 if(!track?.art?.length||!model||!anchor)return false;
 const group=new THREE.Group(),root=new THREE.Group();group.position.set(anchor.x,GY,anchor.z);group.rotation.y=anchor.face;
 root.position.copy(model.position);root.scale.copy(model.scale);group.add(root);scene.add(group);
 const target={px:anchor.tx,pz:anchor.tz},actor={key:u.key,T:u.T,star:u.star,px:anchor.x,pz:anchor.z,fxTarget:target,target};
 const layer=smoothFX(root,actor);tracks.push({group,layer,track,target,age:0});layer.update(track.art[0],track.reference,'cast',target);return true;
}
const disc=new THREE.CircleGeometry(1,64);
const portalRing=new THREE.RingGeometry(.87,1,64);
export function groundZone(kind,x,z,r,duration){
 const group=new THREE.Group();group.position.set(x,GY+.035,z);scene.add(group);
 const astral=kind==='astral',color=new THREE.Color(astral?'#9842ed':'#78370e');
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:{value:0},fade:{value:1},tint:{value:color},astral:{value:astral?1:0}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 p;uniform float t;uniform float fade;uniform vec3 tint;uniform int astral;void main(){float r=length(p),a=atan(p.y,p.x);float wave=sin(a*4.0-r*13.0+t*3.0)*0.5+0.5;float rim=smoothstep(.72,.91,r)*(1.0-smoothstep(.95,1.0,r));float body=(1.0-smoothstep(.72,1.0,r))*(.36+.24*wave);float alpha=astral==1?body*.65+rim*.85:body*.95+rim*.35;gl_FragColor=vec4(tint*(.65+wave*.5+rim*.8),alpha*fade);}'});
 const m=new THREE.Mesh(disc,mat);m.rotation.x=-Math.PI/2;m.scale.setScalar(r);group.add(m);
 if(astral){const edge=new THREE.Mesh(portalRing,new THREE.MeshBasicMaterial({color:'#d39aff',transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}));edge.rotation.x=-Math.PI/2;edge.position.y=.006;edge.scale.setScalar(r);group.add(edge);}
 const zone={group,mat,age:0,duration};zones.push(zone);return zone;
}
function disposeZone(z){z.group.traverse(o=>{if(o.material)o.material.dispose();});scene.remove(z.group);}
export function updateWorldCastFX(dt,active){
 if(!active){clearWorldCastFX();return;}
 for(let i=tracks.length-1;i>=0;i--){const x=tracks[i];x.age+=dt;if(x.age>=x.track.duration){x.layer.dispose();scene.remove(x.group);tracks.splice(i,1);continue;}const n=x.track.art.length,index=Math.min(n-1,Math.floor(x.age/x.track.duration*(n-1)));x.layer.update(x.track.art[index],x.track.reference,'cast',x.target);}
 for(let i=zones.length-1;i>=0;i--){const z=zones[i];z.age+=dt;if(z.age>=z.duration){disposeZone(z);zones.splice(i,1);continue;}z.mat.uniforms.t.value=z.age;z.mat.uniforms.fade.value=Math.min(1,(z.duration-z.age)/.16);}
}
export function clearWorldCastFX(){for(const x of tracks){x.layer.dispose();scene.remove(x.group);}tracks.length=0;for(const z of zones)disposeZone(z);zones.length=0;}
