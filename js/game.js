import {bflies,cancelEnd,clearProjs} from './battle.js';
import {KEYS,TYPES} from './data.js';
import {MV,createUnit,destroyMesh} from './heroes.js';
import {clearTimers} from './fx.js';
import {scene} from './scene.js';
import {allUnits,autoArrange,checkMerges,rollShop,snap,state} from './state.js';
import {refreshAll} from './ui.js';
import {$,pick,toast} from './util.js';

export function nextRound(win){
  for(const u of state.enemies)destroyMesh(u);state.enemies=[];state.battleUnits=[];clearProjs();
  for(const b of bflies)scene.remove(b.g);bflies.length=0;
  if(state.hp<=0){showEnd(false);return;}
  if(win&&state.round>=12){showEnd(true);return;}
  state.gold+=5+(win?1:0)+Math.min(3,Math.floor(state.gold/10));
  state.round++;
  for(const u of state.units){u.alive=true;u.mesh.visible=true;u.bar.group.visible=true;u.castT=0;u.atkT=0;u.moving=0;u.stun=0;u.jump=null;u.kb=null;u.dot=null;u.flash=0;u.lock=0;if(u.rig)MV.reset(u);snap(u);u.face=Math.PI;u.mesh.rotation.y=Math.PI;}
  state.phase='prep';state.prepT=30;for(const u of state.units)u.benched=false;checkMerges();autoArrange();spawnEnemies();rollShop();refreshAll();toast(`Раунд ${state.round}`);
}
export function spawnEnemies(){
  const r=state.round;state.enemyMult=1+.07*(r-1);
  const n=Math.min(10,1+Math.ceil(r*.9)+(r>6?1:0)),mc=Math.min(4,1+Math.floor((r+1)/3));
  const pool=KEYS.filter(k=>TYPES[k].cost<=mc),cells=[];
  for(let x=0;x<8;x++)for(let z=0;z<4;z++)cells.push([x,z]);
  cells.sort(()=>Math.random()-.5);
  for(let i=0;i<n;i++){
    const star=r>=8&&Math.random()<.25?3:r>=4&&Math.random()<.3?2:1;
    const u=createUnit(pick(pool),star,'e');u.slot={kind:'board',x:cells[i][0],z:cells[i][1]};snap(u);u.face=0;u.mesh.rotation.y=0;state.enemies.push(u);
  }
}
export function showEnd(win){
  state.phase='over';$('endT').textContent=win?'Перемога! 🏆':'Гру завершено';
  $('endP').textContent=win?'Ти пройшов усі 12 раундів. Слов’янські землі врятовано.':`Ти дійшов до раунду ${state.round}. Спробуєш ще раз?`;
  $('end').hidden=false;
}
export function newGame(){
  cancelEnd();clearTimers();
  for(const u of allUnits())destroyMesh(u);
  state.units=[];state.enemies=[];state.battleUnits=[];clearProjs();
  state.bench=Array(8).fill(null);state.board=Array.from({length:8},()=>Array(8).fill(null));
  Object.assign(state,{gold:12,hp:30,round:1,selected:null,inspect:null,streak:0,prepT:30});
  for(const b of bflies)scene.remove(b.g);bflies.length=0;
  state.phase='prep';for(const u of state.units)u.benched=false;autoArrange();spawnEnemies();rollShop();$('end').hidden=true;refreshAll();
}
$('bAgain').onclick=newGame;
