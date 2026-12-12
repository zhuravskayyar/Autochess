import * as THREE from 'three';
import {renderer,scene,camera,controls,bonfireLight,fxLight} from './scene.js';
import {water,emit,idol} from './world.js';
import {P,burst,runTimers,updateParticles,shakeOff,shakeOn} from './fx.js';
import {state} from './state.js';
import {battleStep,updateProjs,updateFx,startBattle} from './battle.js';
import {animUnits} from './heroes.js';
import {newGame} from './game.js';
import {viewPose,onResize} from './camera.js';
import {updateTween} from './camera.js';
import {rnd} from './util.js';
import './board.js';
import {updateRoundChip} from './ui.js';
import {tickPortraits} from './portraits.js';
import {renderOutlined} from './unit-outline.js';

const clock=new THREE.Clock();
const maxQuality=Math.min(devicePixelRatio||1,1.35);let idolT=2,ffAcc=0,lastSec=-1,perfT=0,perfFrames=0,quality=maxQuality,fps=60,physics=0,goodWindows=0,perfCost={simulation:0,animation:0,render:0};
const metrics={fps:60,drawCalls:0,pixelRatio:quality,frameMs:0,simulationMs:0,animationMs:0,renderSubmitMs:0};
function frame(){
  requestAnimationFrame(frame);
  const raw=clock.getDelta(),dt=Math.min(raw,.1),t=clock.elapsedTime;
  perfT+=raw;perfFrames++;if(perfT>=2){fps=perfFrames/perfT;metrics.fps=Math.round(fps);metrics.frameMs=1000/fps;metrics.drawCalls=renderer.info.render.calls;metrics.simulationMs=perfCost.simulation/perfFrames;metrics.animationMs=perfCost.animation/perfFrames;metrics.renderSubmitMs=perfCost.render/perfFrames;let next=quality;if(fps<47){goodWindows=0;next=Math.max(.65,quality-.10);}else if(fps>=58){if(++goodWindows>=3){next=Math.min(maxQuality,quality+.05);goodWindows=0;}}else goodWindows=0;if(Math.abs(next-quality)>.001){quality=next;renderer.setPixelRatio(quality);metrics.pixelRatio=quality;}perfT=0;perfFrames=0;perfCost.simulation=perfCost.animation=perfCost.render=0;}
  const simStart=performance.now();
  runTimers(dt);if(state.phase==='battle'){physics+=dt;while(physics>=1/30&&state.phase==='battle'){battleStep(1/30);physics-=1/30;}}else physics=0;
  if(state.phase==='prep'){
    state.prepT-=dt;
    if(state.prepT<=0){state.prepT=30;startBattle();}
  }
  const sec=state.phase==='prep'?Math.max(0,Math.ceil(state.prepT)):-1;
  if(sec!==lastSec){lastSec=sec;updateRoundChip();}
  perfCost.simulation+=performance.now()-simStart;const animStart=performance.now();
  updateProjs(dt);animUnits(dt,t,state.phase==='battle'?physics/(1/30):1);updateFx(dt,t);updateParticles(dt);
  for(const e of emit){e.acc+=dt*e.rate;while(e.acc>=1){e.acc-=1;e.f(e);}}
  ffAcc+=dt*(state.night?14:1.2);while(ffAcc>=1){ffAcc-=1;P(rnd(-14,14),rnd(3.5,6),rnd(-14,14),rnd(-.4,.4),rnd(-.2,.3),rnd(-.4,.4),rnd(3,5),.07,'#e8ff7a',0);}
  idolT-=dt;if(idolT<=0){idolT=rnd(2,4);burst(idol.top,['#bfe9ff','#ffffff'],8,1.5,.07,.5,2,-3);}
  bonfireLight.position.y=4.3+Math.sin(t*17)*.08;
  if(fxLight.intensity>0)fxLight.intensity=Math.max(0,fxLight.intensity-dt*260);
  water.position.y=2.55+Math.sin(t*1.2)*.03;
  updateTween(dt);
  shakeOff(camera);controls.update();shakeOn(dt,camera);
  perfCost.animation+=performance.now()-animStart;const renderStart=performance.now();renderOutlined(renderer,scene,camera);tickPortraits(dt);perfCost.render+=performance.now()-renderStart;if(window.__ac)window.__ac.frames++;
}
{const p=viewPose(false);camera.position.copy(p.p);controls.target.copy(p.t);}
onResize();renderer.render(scene,camera);newGame();
window.__ac={state,camera,controls,metrics,ready:false,frames:0};frame();window.__ac.ready=true;globalThis.__cheesBoot?.(null);
