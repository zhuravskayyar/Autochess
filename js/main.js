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

const clock=new THREE.Clock();
let idolT=2,ffAcc=0,lastSec=-1;
function frame(){
  requestAnimationFrame(frame);
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  runTimers(dt);if(state.phase==='battle')battleStep(dt);
  if(state.phase==='prep'){
    state.prepT-=dt;
    if(state.prepT<=0){state.prepT=30;startBattle();}
  }
  const sec=state.phase==='prep'?Math.max(0,Math.ceil(state.prepT)):-1;
  if(sec!==lastSec){lastSec=sec;updateRoundChip();}
  updateProjs(dt);animUnits(dt,t);updateFx(dt,t);updateParticles(dt);
  for(const e of emit){e.acc+=dt*e.rate;while(e.acc>=1){e.acc-=1;e.f(e);}}
  ffAcc+=dt*(state.night?14:1.2);while(ffAcc>=1){ffAcc-=1;P(rnd(-14,14),rnd(3.5,6),rnd(-14,14),rnd(-.4,.4),rnd(-.2,.3),rnd(-.4,.4),rnd(3,5),.07,'#e8ff7a',0);}
  idolT-=dt;if(idolT<=0){idolT=rnd(2,4);burst(idol.top,['#bfe9ff','#ffffff'],8,1.5,.07,.5,2,-3);}
  bonfireLight.position.y=4.3+Math.sin(t*17)*.08;
  if(fxLight.intensity>0)fxLight.intensity=Math.max(0,fxLight.intensity-dt*260);
  water.position.y=2.55+Math.sin(t*1.2)*.03;
  updateTween(dt);
  shakeOff(camera);controls.update();shakeOn(dt,camera);
  renderer.render(scene,camera);tickPortraits(dt);
}
{const p=viewPose(false);camera.position.copy(p.p);controls.target.copy(p.t);}
onResize();newGame();frame();
window.__ac={state,camera,controls};
