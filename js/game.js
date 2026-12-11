import {bflies,cancelEnd,clearProjs} from './battle.js';
import {isMelee} from './collision.js';
import {assets} from './forge-assets.js';
import {prefetchMotion} from './forge-baked.js';
import {createUnit,destroyMesh,resetPose} from './heroes.js';
import {clearTimers} from './fx.js';
import {scene} from './scene.js';
import {allUnits,checkMerges,rollShop,snap,state} from './state.js';
import {refreshAll,setShop} from './ui.js';
import {initMatch,match,human,alive,prepBots,pairRound,botBoard,income,gainXP,advanceBots} from './match.js';
import {$,toast} from './util.js';

function prefetchOpponent(){if(match.opponent)for(const u of botBoard(match.opponent))prefetchMotion(assets[u.key]);}
function clearEnemies(){for(const u of [...state.enemies,...state.summons])destroyMesh(u);state.enemies=[];state.summons=[];state.zones=[];state.battleUnits=[];clearProjs();clearTimers();for(const b of bflies)scene.remove(b.g);bflies.length=0;}
export function nextRound(){
 clearEnemies();const p=human();if(p.hp<=0){showEnd(false);return;}if(alive().length===1){showEnd(true);return;}
 state.gold=Math.min(100,state.gold+income(p));p.gold=state.gold;gainXP(p,1);advanceBots();state.round++;
 for(const u of state.units){u.alive=true;u.mesh.visible=true;u.bar.group.visible=true;u.moving=0;u.stun=0;u.jump=null;u.kb=null;u.dot=null;u.flash=0;u.lock=0;u.banish=0;u.rooted=0;u.poison=[];u.caustic=null;u.slowT=0;resetPose(u);snap(u);u.face=Math.PI;u.mesh.rotation.y=Math.PI;}
 state.phase='prep';state.prepT=30;state.freeRoll=p.last==='loss';checkMerges();if(!state.shopLocked)rollShop();else state.shopLocked=false;prepBots(state.round);pairRound();prefetchOpponent();setShop(true);refreshAll();toast('Раунд '+state.round);
}
export function spawnEnemies(){
 state.enemyMult=1;const o=match.opponent;if(!o)return;
 const roster=botBoard(o);let front=0,back=0;
 for(const entry of roster){const ranged=!isMelee(entry),i=ranged?back++:front++,x=(i+2+o.id)%8,z=ranged?Math.floor(i/8):3-Math.floor(i/8);const u=createUnit(entry.key,entry.star,'e');u.slot={kind:'board',x,z};snap(u);u.face=0;u.mesh.rotation.y=0;
 const slots=[];for(let row=0;row<4;row++)for(let col=0;col<8;col++)slots.push({kind:'board',x:col,z:row});slots.sort((a,b)=>Math.abs(a.z-z)*2+Math.abs(a.x-x)-Math.abs(b.z-z)*2-Math.abs(b.x-x));const spot=slots.find(t=>!state.enemies.some(e=>e.slot.x===t.x&&e.slot.z===t.z));if(spot){u.slot=spot;snap(u);}state.enemies.push(u);}
}
export function showEnd(win){
 state.phase='over';setShop(false);$('endT').textContent=win?'Перемога!':'Гру завершено';
 $('endP').textContent=(win?'1':human().place||alive().length+1)+' місце · раунд '+state.round;
 $('end').hidden=false;refreshAll();
}
export function newGame(){
 cancelEnd();clearTimers();for(const u of state.units)destroyMesh(u);clearEnemies();
 state.units=[];state.shop=[];state.bench=Array(8).fill(null);state.board=Array.from({length:8},()=>Array(8).fill(null));
 initMatch();Object.assign(state,{gold:5,hp:100,round:1,selected:null,inspect:null,streak:0,prepT:30,shopLocked:false,freeRoll:false,phase:'prep'});
 rollShop();prepBots(1);pairRound();prefetchOpponent();$('end').hidden=true;setShop(true);refreshAll();
}
$('bAgain').onclick=newGame;
