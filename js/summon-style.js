import * as THREE from 'three';
export const SUMMON_PALETTE={illusion:{base:'#a679ff',rim:'#e6c6ff',alpha:.72},goat:{base:'#a7d9ff',rim:'#f1faff',alpha:.48}};
export function spectralMaterial(material,type){
 const style=SUMMON_PALETTE[type];if(!style)return material;
 const m=material.clone();m.color.set('#ffffff');m.opacity=style.alpha;m.alphaHash=true;m.transparent=false;m.depthWrite=true;
 if(m.emissive){m.emissive.set(style.base);m.emissiveIntensity=.3;}
 m.onBeforeCompile=shader=>{
  shader.uniforms.spectralBase={value:new THREE.Color(style.base)};
  shader.uniforms.spectralRim={value:new THREE.Color(style.rim)};
  shader.fragmentShader='uniform vec3 spectralBase; uniform vec3 spectralRim;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', 'float spectralEdge=pow(1.0-clamp(dot(normalize(normal),normalize(vViewPosition)),0.0,1.0),2.0); outgoingLight=mix(outgoingLight,spectralBase,0.42)+spectralRim*(0.12+0.65*spectralEdge);\n#include <opaque_fragment>');
 };
 m.customProgramCacheKey=()=> 'chees-spectral-'+type;
 return m;
}
