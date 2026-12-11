// Gameplay status presentation: the victim owns its effect, independent of the caster clip.
import * as THREE from 'three';
import {P} from './fx.js';
import {GY} from './util.js';
const sphere=new THREE.SphereGeometry(1,10,7);
const bubbleMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tint:{value:new THREE.Color('#a0ff57')}},vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.0);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 tint;varying vec3 n;varying vec3 v;void main(){float edge=pow(1.0-max(0.0,dot(normalize(n),normalize(v))),2.2);float gleam=pow(max(0.0,dot(normalize(n),normalize(vec3(-0.4,0.6,1.0)))),20.0);gl_FragColor=vec4(mix(tint,vec3(1.0),gleam),0.08+0.68*edge+0.2*gleam);}' });
export const STATUS_COLORS={poison:'#75ec32',bleed:'#dc254b',burn:'#ff831f',root:'#ad783d',stun:'#ffd75a',slow:'#7dcfff',shield:'#ffe487',heal:'#68ffad'};
export function statusKind(u){if(!u.alive||u.banish)return '';if(u.poison?.length||u.caustic)return 'poison';if(u.dot)return u.dot.kind||'bleed';if(u.rooted)return 'root';if(u.stun>0)return 'stun';if(u.slowT>0)return 'slow';if(u.shield>0)return 'shield';if(u.healFX>0)return 'heal';return '';}
export function updateStatusFX(u,dt,t,enabled){
 const kind=enabled?statusKind(u):'';u.statusVisual=kind;u.healFX=Math.max(0,(u.healFX||0)-dt);
 if(kind==='poison'&&!u.poisonBubbles){const group=new THREE.Group();for(let i=0;i<5;i++){const m=new THREE.Mesh(sphere,bubbleMaterial);group.add(m);}u.mesh.add(group);u.poisonBubbles=group;}
 if(u.poisonBubbles){u.poisonBubbles.visible=kind==='poison';if(kind==='poison'){const sc=u.sc||1,h=u.hgt/sc,r=Math.max(.15,(u.collisionRadius||.25)/sc);u.poisonBubbles.children.forEach((m,i)=>{const a=t*2.1+i*2.399+u.id,phase=(t*.85+i*.21)%1;m.position.set(Math.cos(a)*r*(.8+phase*.6),h*(.2+.85*phase),Math.sin(a)*r*(.8+phase*.6));m.scale.setScalar((.045+.05*Math.sin(Math.PI*phase))/sc);});}}
 if(enabled&&u.alive&&u.summonType==='goat'){u.spiritEmit=(u.spiritEmit||0)+dt;if(u.spiritEmit>.13){u.spiritEmit=0;P(u.px+Math.sin(t*5+u.id)*.15,GY+.1,u.pz+Math.cos(t*5+u.id)*.15,0,.4,0,.52,.06,'#cbe8ff',0);}}
 if(!kind){u.statusEmit=0;return;}
 u.statusEmit=(u.statusEmit||0)+dt;if(u.statusEmit<.11)return;u.statusEmit%=.11;
 const col=STATUS_COLORS[kind]||'#fff',a=t*5+u.id*2.4,r=Math.max(.15,u.collisionRadius||.25),x=u.px+Math.cos(a)*r,z=u.pz+Math.sin(a)*r,y=GY+(u.jy||0)+u.hgt*(kind==='stun'?1.08:kind==='root'?.08:.35+Math.random()*.55);
 P(x,y,z,Math.cos(a)*.13,kind==='bleed'?-.45:.5,Math.sin(a)*.13,.45,kind==='poison'?.075:.055,col,0);
}
