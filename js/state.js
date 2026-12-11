import {human,shopFor,release,copies,gainXP} from './match.js';
import {overlap} from './collision.js';
import {KEYS,TYPES,sellValue} from './data.js';
import {P,burst,flashLight,ring,shake} from './fx.js';
import {buildMesh,createUnit,destroyMesh} from './heroes.js';
import {refreshAll,renderShop} from './ui.js';
import {$,GY,pick,rnd,toast} from './util.js';

export const state={phase:'prep',enemies:[],summons:[],zones:[],battleUnits:[],enemyMult:1,night:false,gold:5,hp:100,shopLocked:false,freeRoll:false,round:1,shop:[],bench:Array(8).fill(null),board:Array.from({length:8},()=>Array(8).fill(null)),selected:null,inspect:null,units:[],prepT:30,shopOpen:false};
export const allUnits=()=>state.units.concat(state.enemies,state.summons);
export const cap=()=>human()?.level||1;
export const boardCount=()=>state.units.filter(u=>u.slot.kind==='board').length;
export const occ=t=>t.kind==='board'?state.board[t.x][t.z]:state.bench[t.i];
export function setOcc(t,u){if(t.kind==='board')state.board[t.x][t.z]=u;else state.bench[t.i]=u;if(u){u.slot=t;snap(u);}}
export function snap(u){const s=u.slot;u.px=s.kind==='board'?s.x-3.5:s.i-3.5;u.pz=s.kind==='board'?s.z-3.5:5.5;u.jy=0;}
export function swapOrMove(u,t){
  const from=u.slot;if(t.kind===from.kind&&(t.kind==='board'?(t.x===from.x&&t.z===from.z):t.i===from.i))return;
  if(state.phase!=='prep'&&(t.kind==='board'||from.kind==='board'))return;   // у бою рухаємо тільки лавку
  if(t.kind==='board'&&t.z<4)return;
  const o=occ(t);
  if(t.kind==='board'&&from.kind==='bench'&&!o&&boardCount()>=cap()){toast(`На полі максимум ${cap()} героїв`);return;}
  if(state.phase==='prep'){
    const pos=s=>[s.kind==='board'?s.x-3.5:s.i-3.5,s.kind==='board'?s.z-3.5:5.5];
    const [x,z]=pos(t),[ox,oz]=pos(from),others=state.units.filter(v=>v!==u&&v!==o&&v.slot.kind==='board');
    if((t.kind==='board'&&others.some(v=>overlap(u,v,x,z,Math.PI)))||(o&&from.kind==='board'&&others.some(v=>overlap(o,v,ox,oz,Math.PI)))||(o&&t.kind==='board'&&from.kind==='board'&&overlap(u,o,x,z,Math.PI,ox,oz,Math.PI))){toast('Недостатньо місця для героя');return;}
  }
  setOcc(from,o);setOcc(t,u);
  burst({x:u.px,y:GY+.1,z:u.pz},['#e8d49a','#ffffff'],6,1.4,.07,.4,1.5);
}
/* слабший герой — той, у кого менша ціна продажу, потім менше зірок, потім менша вартість */
const weaker=(a,b)=>sellValue(a)-sellValue(b)||a.star-b.star||a.T.cost-b.T.cost;
function moveTo(u,t){const f=u.slot;if(f)(f.kind==='board'?state.board[f.x][f.z]=null:state.bench[f.i]=null);setOcc(t,u);}
/** Лавка добирає поле до ліміту (найсильніші першими), а зайвий найслабший іде назад на лавку. Завжди завершується. */
export function autoArrange(){
  if(state.phase!=='prep')return;
  while(boardCount()>cap()){
    const bi=state.bench.findIndex(x=>!x);if(bi<0)break;
    const w=state.units.filter(u=>u.slot.kind==='board').sort(weaker)[0];
    moveTo(w,{kind:'bench',i:bi});toast(`${w.T.n} → на лавку`);
  }
  while(boardCount()<cap()){
    const b=state.units.filter(u=>u.slot.kind==='bench'&&!u.benched).sort((a,c)=>weaker(c,a))[0];if(!b)break;
    let t=null;for(let z=4;z<8&&!t;z++)for(let x=0;x<8;x++)if(!state.board[x][z]){t={kind:'board',x,z};break;}
    if(!t)break;
    moveTo(b,t);
  }
}
export function removeUnit(u){
  if(u.slot)(u.slot.kind==='board'?state.board[u.slot.x][u.slot.z]=null:state.bench[u.slot.i]=null);
  state.units=state.units.filter(x=>x!==u);destroyMesh(u);
  if(state.selected===u)state.selected=null;if(state.inspect===u)state.inspect=null;
}
export function checkMerges(){
  let again=true;
  while(again){again=false;const gs={};
    for(const u of state.units)(gs[u.key+u.star]||(gs[u.key+u.star]=[])).push(u);
    for(const k in gs){const g=gs[k];
      if(g.length>=3&&g[0].star<3){
        g.sort((a,b)=>(a.slot.kind==='board'?0:1)-(b.slot.kind==='board'?0:1));
        const keep=g[0],slot=keep.slot;
        for(const r of[g[1],g[2]]){const p={x:r.px,y:GY+.7,z:r.pz};burst(p,['#ffd23f','#fff3a0'],16,3,.1,.7,4);removeUnit(r);}
        destroyMesh(keep);keep.star++;buildMesh(keep);setOcc(slot,keep);
        const p={x:keep.px,y:GY,z:keep.pz};
        ring(p,['#ffd23f','#fff3a0'],1.8,36,.55,.16);
        for(let i=0;i<26;i++)P(p.x+rnd(-.3,.3),GY+.1,p.z+rnd(-.3,.3),rnd(-.4,.4),rnd(5,9),rnd(-.4,.4),rnd(.7,1.2),rnd(.1,.2),pick(['#ffd23f','#fff3a0','#ffffff']),-9);
        flashLight(p.x,p.z,'#ffd23f',60);shake(.1);toast(`${keep.T.n} → ${'★'.repeat(keep.star)}`);
        again=true;break;
      }}}
}
export function rollShop(){state.shop=shopFor(human(),state.shop);renderShop();}
export function buyXP(){if(state.phase==='over'||state.gold<5||human().level>=10)return;state.gold-=5;gainXP(human(),5);refreshAll();}
export function buy(i){
  if(state.phase==='over')return;const k=state.shop[i];if(!k)return;const T=TYPES[k];
  if(state.gold<T.cost){toast('Не вистачає золота');return;}
  const free=state.bench.findIndex(x=>!x);if(free<0){toast('Лавка заповнена');return;}
  state.gold-=T.cost;state.shop[i]=null;
  const u=createUnit(k,1,'p');state.units.push(u);setOcc({kind:'bench',i:free},u);
  burst({x:u.px,y:GY+.2,z:u.pz},['#ffd23f','#fff3a0'],12,2,.08,.5,3);
  // куплений герой лишається на лавці; на поле його виводить автодобір на початку раунду
  // у бою не зливаємо: злиття знищує героїв, які саме б'ються — злиття чекає підготовки
  if(state.phase==='prep')checkMerges();
  refreshAll();
}
export function sell(u){if(state.phase!=='prep')return;state.gold+=sellValue(u);release(u.key,copies(u));burst({x:u.px,y:GY+.6,z:u.pz},['#ffd23f','#ffffff'],18,3,.09,.7,4);removeUnit(u);refreshAll();}
