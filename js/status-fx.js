// Gameplay status presentation: the victim owns its effect, independent of the caster clip.
import * as THREE from 'three';
import {P} from './fx.js';
import {GY} from './util.js';
const sphere=new THREE.SphereGeometry(1,12,8),bubblePose=new THREE.Object3D(),BUBBLE_COUNT=8;
const bubbleMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tint:{value:new THREE.Color('#a0ff57')}},vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.0);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 tint;varying vec3 n;varying vec3 v;void main(){float edge=pow(1.0-max(0.0,dot(normalize(n),normalize(v))),2.2);float gleam=pow(max(0.0,dot(normalize(n),normalize(vec3(-0.4,0.6,1.0)))),20.0);gl_FragColor=vec4(mix(tint,vec3(1.0),gleam),0.12+0.74*edge+0.22*gleam);}' });
// A shared translucent Fresnel shell persists for the real shield lifetime, independent of clip playback.
const hearthShield=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n;varying vec3 v;varying vec3 p;void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.0);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec3 n;varying vec3 v;varying vec3 p;void main(){float rim=pow(1.0-max(0.0,dot(normalize(n),normalize(v))),2.1);float belt=exp(-pow((p.y+.64)*14.0,2.0));float glint=pow(max(0.0,dot(normalize(n),normalize(vec3(-.6,.7,1.0)))),16.0);gl_FragColor=vec4(mix(vec3(1.,.53,.10),vec3(1.,.94,.65),rim*.8+glint*.2),.035+.45*rim+.18*belt+.09*glint);}' });
export const STATUS_COLORS={poison:'#75ec32',bleed:'#dc254b',burn:'#ff831f',root:'#ad783d',stun:'#ffd75a',slow:'#7dcfff',shield:'#ffe487',heal:'#68ffad',fear:'#a34cff',weakness:'#8954b3'};
export function statusKind(u){if(!u.alive||u.banish)return '';if(u.poison?.some(s=>s.left>0)||u.caustic||u.dot?.kind==='poison')return 'poison';if(u.dot)return u.dot.kind||'bleed';if(u.rooted)return 'root';if(u.stun>0)return 'stun';if(u.fearT>0)return 'fear';if(u.fearWeak>0)return 'weakness';if(u.slowT>0)return 'slow';if(u.shield>0)return 'shield';if(u.healFX>0)return 'heal';return '';}
export function updateStatusFX(u,dt,t,enabled){
 const kind=enabled?statusKind(u):'';u.statusVisual=kind;u.healFX=Math.max(0,(u.healFX||0)-dt);
 const guard=enabled&&u.alive&&!u.banish&&u.key==='domovyk'&&u.shield>0;
 if(guard&&u.hearthShield?.parent!==u.mesh){u.hearthShield=new THREE.Mesh(sphere,hearthShield);u.hearthShield.renderOrder=8;u.mesh.add(u.hearthShield);}
 if(u.hearthShield?.parent===u.mesh){u.hearthShield.visible=guard;if(guard){const sc=u.sc||1,h=u.hgt/sc,r=Math.max(.29,(u.collisionRadius||.25)/sc+.085);u.hearthShield.position.y=h*.50;u.hearthShield.scale.set(r,h*.58,r);}}

 if(kind==='poison'&&!u.poisonBubbles){const bubbles=new THREE.InstancedMesh(sphere,bubbleMaterial,BUBBLE_COUNT);bubbles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);bubbles.frustumCulled=false;bubbles.renderOrder=8;u.mesh.add(bubbles);u.poisonBubbles=bubbles;}
 if(u.poisonBubbles){const b=u.poisonBubbles;b.visible=kind==='poison';if(b.visible){const sc=u.sc||1,h=u.hgt/sc,r=Math.max(.18,(u.collisionRadius||.25)/sc);for(let i=0;i<BUBBLE_COUNT;i++){const a=t*2.35+i*2.399+u.id,phase=(t*.77+i/BUBBLE_COUNT)%1;bubblePose.position.set(Math.cos(a)*r*(1.12+phase*.6),h*(.09+1.02*phase),Math.sin(a)*r*(1.12+phase*.6));bubblePose.scale.setScalar((.052+.065*Math.sin(Math.PI*phase))/sc);bubblePose.updateMatrix();b.setMatrixAt(i,bubblePose.matrix);}b.instanceMatrix.needsUpdate=true;}}
 if(enabled&&u.alive&&u.summonType==='goat'){u.spiritEmit=(u.spiritEmit||0)+dt;if(u.spiritEmit>.13){u.spiritEmit=0;P(u.px+Math.sin(t*5+u.id)*.15,GY+.1,u.pz+Math.cos(t*5+u.id)*.15,0,.4,0,.52,.06,'#cbe8ff',0);}}
 if(enabled&&u.alive&&(u.fearT>0||u.fearWeak>0)){u.fearEmit=(u.fearEmit||0)+dt;if(u.fearEmit>=.15){u.fearEmit=0;const a=t*4+u.id,r=.16;P(u.px+Math.cos(a)*r,GY+u.hgt*(u.fearT>0?.95:.70),u.pz+Math.sin(a)*r,0,.33,0,.42,.045,u.fearT>0?'#d9b0ff':'#8954b3',0);}}
 if(!kind){u.statusEmit=0;return;}
 u.statusEmit=(u.statusEmit||0)+dt;if(u.statusEmit<.11)return;u.statusEmit%=.11;
 const col=STATUS_COLORS[kind]||'#fff',a=t*5+u.id*2.4,r=Math.max(.15,u.collisionRadius||.25),x=u.px+Math.cos(a)*r,z=u.pz+Math.sin(a)*r,y=GY+(u.jy||0)+u.hgt*(kind==='stun'?1.08:kind==='root'?.08:.35+Math.random()*.55);
 P(x,y,z,Math.cos(a)*.13,kind==='bleed'?-.45:.5,Math.sin(a)*.13,.45,kind==='poison'?.075:.055,col,0);
}
