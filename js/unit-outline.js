import * as THREE from 'three';
import {prepareNativeArt,syncNativeWorldArt} from './native-art-layer.js';
// Screen-space silhouette from actual unit geometry. No per-voxel edges or cloned rigs.
// Units share a mask draw pass; VFX, health bars, terrain and shadows remain in the main pass.
const LAYER=7, size=new THREE.Vector2(), clear=new THREE.Color();
let pipeline=null, disabled=false;
const materials=[];
function idMaterial(index){
 if(!materials[index]){
  const n=index+1;
  // Ignore the per-instance palette: the mask must encode the owning unit, not voxel colors.
  materials[index]=new THREE.ShaderMaterial({
   uniforms:{maskId:{value:new THREE.Vector3((n&255)/255,((n>>>8)&255)/255,((n>>>16)&255)/255)}},
   fog:false,toneMapped:false,depthTest:true,depthWrite:true,
   vertexShader:`void main(){
    vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
     p=instanceMatrix*p;
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*p;
   }`,
   fragmentShader:`uniform vec3 maskId;void main(){gl_FragColor=vec4(maskId,1.);}`
  });
 }
 return materials[index];
}
function target(w,h,filter){
 const t=new THREE.WebGLRenderTarget(w,h,{minFilter:filter,magFilter:filter,depthBuffer:true,stencilBuffer:false});
 t.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
 t.depthTexture.minFilter=t.depthTexture.magFilter=THREE.NearestFilter;
 return t;
}
function make(w,h){
 const color=target(w,h,THREE.LinearFilter),mask=target(w,h,THREE.NearestFilter);
 const uniforms={mainColor:{value:color.texture},mainDepth:{value:color.depthTexture},unitMask:{value:mask.texture},unitDepth:{value:mask.depthTexture},stepPx:{value:new THREE.Vector2()},nearPlane:{value:.1},farPlane:{value:300},artGround:{value:null},artAir:{value:null},artEnabled:{value:0}};
 const material=new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D mainColor,mainDepth,unitMask,unitDepth,artGround,artAir;uniform float artEnabled;
 uniform vec2 stepPx;uniform float nearPlane,farPlane;varying vec2 vUv;
 float distanceAt(float d){return nearPlane*farPlane/(farPlane-(farPlane-nearPlane)*d);}
 bool hasId(vec3 c){return dot(c,vec3(1.))>.001;}
 bool sameId(vec3 a,vec3 b){return distance(a,b)<.001;}
 void main(){
  vec4 base=texture2D(mainColor,vUv);
  vec3 center=texture2D(unitMask,vUv).rgb;
  float surface=distanceAt(texture2D(mainDepth,vUv).r);
  float maskCenter=distanceAt(texture2D(unitDepth,vUv).r);
  bool visibleCenter=hasId(center)&&maskCenter<=surface+.045;
  float edge=0.;
  for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){
   if(x==0&&y==0)continue;
   vec2 uv=clamp(vUv+vec2(float(x),float(y))*stepPx,vec2(0.),vec2(1.));
   vec3 other=texture2D(unitMask,uv).rgb;
   if(!hasId(other)||visibleCenter&&sameId(center,other))continue;
   float z=distanceAt(texture2D(unitDepth,uv).r);
   float otherSurface=distanceAt(texture2D(mainDepth,uv).r);
   if(z<=otherSurface+.045&&z<=surface+.045&&(!visibleCenter||z<maskCenter+.015))edge=1.;
  }}
  if(artEnabled>.5&&!visibleCenter){vec4 ground=texture2D(artGround,vUv);base.rgb=mix(base.rgb,ground.rgb,ground.a);}
  base.rgb=mix(base.rgb,vec3(.018,.014,.023),edge*.88);
  if(artEnabled>.5){vec4 air=texture2D(artAir,vUv);base.rgb=mix(base.rgb,air.rgb,air.a);}
  gl_FragColor=base;
  #include <colorspace_fragment>
 }`});
 const stage=new THREE.Scene(),camera=new THREE.Camera(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
 quad.frustumCulled=false;stage.add(quad);
 return {color,mask,uniforms,stage,camera,material,w,h};
}
export function renderOutlined(renderer,scene,camera){
 syncNativeWorldArt();
 if(disabled||(!renderer.capabilities.isWebGL2&&!renderer.extensions.has('WEBGL_depth_texture'))){renderer.render(scene,camera);return;}
 renderer.getDrawingBufferSize(size);const w=Math.max(1,size.x),h=Math.max(1,size.y);
 const marked=[],ids=new Map();
 scene.traverseVisible(o=>{if(o.isMesh&&o.userData.outlineId>0&&o.layers.isEnabled(LAYER)){if(!ids.has(o.userData.outlineId))ids.set(o.userData.outlineId,ids.size);marked.push(o);}});
 if(!marked.length){renderer.render(scene,camera);return;}
 if(!pipeline)pipeline=make(w,h);
 const p=pipeline;
 if(p.w!==w||p.h!==h){p.color.setSize(w,h);p.mask.setSize(w,h);p.w=w;p.h=h;}
 p.uniforms.stepPx.value.set(Math.max(1,1.35*renderer.getPixelRatio())/w,Math.max(1,1.35*renderer.getPixelRatio())/h);
 p.uniforms.nearPlane.value=camera.near;p.uniforms.farPlane.value=camera.far;
 const bg=scene.background,layerMask=camera.layers.mask,oldTarget=renderer.getRenderTarget(),shadowAuto=renderer.shadowMap.autoUpdate,autoReset=renderer.info.autoReset;
 renderer.getClearColor(clear);const alpha=renderer.getClearAlpha(),original=[];
 try{
  renderer.info.autoReset=false;renderer.info.reset();
  renderer.setRenderTarget(p.color);renderer.render(scene,camera);
  for(const o of marked){original.push([o,o.material]);o.material=idMaterial(ids.get(o.userData.outlineId));}
  camera.layers.set(LAYER);scene.background=null;renderer.shadowMap.autoUpdate=false;
  renderer.setClearColor(0,0);renderer.setRenderTarget(p.mask);renderer.render(scene,camera);
  for(const [o,m] of original)o.material=m;original.length=0;
  camera.layers.mask=layerMask;scene.background=bg;renderer.setClearColor(clear,alpha);
  const art=prepareNativeArt(renderer,camera);p.uniforms.artEnabled.value=art?1:0;if(art){p.uniforms.artGround.value=art.ground;p.uniforms.artAir.value=art.air;}
  renderer.setRenderTarget(oldTarget);renderer.render(p.stage,p.camera);
 }catch(e){disabled=true;console.warn('Unit outline disabled after rendering error',e);}
 finally{
  for(const [o,m] of original)o.material=m;
  camera.layers.mask=layerMask;scene.background=bg;renderer.setClearColor(clear,alpha);
  renderer.shadowMap.autoUpdate=shadowAuto;renderer.info.autoReset=autoReset;renderer.setRenderTarget(oldTarget);
 }
 if(disabled)renderer.render(scene,camera);
}
