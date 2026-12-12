// Ground navigation uses rotation-invariant circular footprints. One tile is one world unit.
// Dynamic obstacles are indexed per route search; destination cells are reserved softly.
export const isMelee=u=>u.T.melee??u.T.rng<2;
export const active=u=>u.alive&&!u.banish&&(!u.jump||(u.jy||0)<.45);
const EPS=1e-6,EDGE=4,GAP=.025;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const radius=u=>clamp(u.collisionRadius??Math.hypot(u.footprint?.x??.28,u.footprint?.z??.28),.18,.36);
const centerDist=(a,b)=>Math.hypot(a.px-b.px,a.pz-b.pz);
export function overlap(a,b,ax=a.px,az=a.pz,af=0,bx=b.px,bz=b.pz,bf=0){
 const dx=bx-ax,dz=bz-az,d=Math.hypot(dx,dz),depth=radius(a)+radius(b)+GAP-d;
 if(depth<=EPS)return null;
 if(d<EPS){const angle=((a.id||0)*2.399963+(b.id||0)*.618)%6.283;return {depth,nx:Math.cos(angle),nz:Math.sin(angle)};}
 return {depth,nx:dx/d,nz:dz/d};
}
export const surfaceDistance=(a,b)=>Math.max(0,centerDist(a,b)-radius(a)-radius(b));
export const attackReach=u=>isMelee(u)?clamp(u.meleeReach??u.T.rng*.27,.10,.46):u.T.rng;
export const attackDistance=(u,t)=>isMelee(u)?radius(u)+radius(t)+attackReach(u):Math.max(radius(u)+radius(t)+GAP,u.T.rng);
export const inRange=(u,t,tolerance=0)=>centerDist(u,t)<=attackDistance(u,t)+tolerance;
function bounded(u,x,z){const r=radius(u);return [clamp(x,-EDGE+r,EDGE-r),clamp(z,-EDGE+r,EDGE-r)];}
export function freeAt(u,x,z,units,face=0,ignore=null){
 return units.every(v=>v===u||v===ignore||!active(v)||!overlap(u,v,x,z));
}
function penalty(u,x,z,units){
 let p=0;for(const v of units){if(v===u||!active(v))continue;const o=overlap(u,v,x,z);if(o)p+=o.depth*o.depth;}return p;
}
// Segment-circle distance, no tunneling, and no diagonal corner cutting.
function segmentClear(u,ax,az,bx,bz,units){
 const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz;
 for(const v of units){if(v===u||!active(v))continue;const t=l>EPS?clamp(((v.px-ax)*dx+(v.pz-az)*dz)/l,0,1):0,rr=radius(u)+radius(v)+GAP;
  const start=(ax-v.px)**2+(az-v.pz)**2,end=(bx-v.px)**2+(bz-v.pz)**2;
  if(start<rr*rr&&end>start+EPS&&t<=EPS)continue;
  if((ax+dx*t-v.px)**2+(az+dz*t-v.pz)**2<rr*rr-EPS)return false;
 }return true;
}
export function move(u,dx,dz,units){
 const length=Math.hypot(dx,dz);if(length<EPS)return 0;const n=Math.max(1,Math.ceil(length/.045));let moved=0;
 for(let i=0;i<n;i++){const [x,z]=bounded(u,u.px+dx/n,u.pz+dz/n);
  if(!segmentClear(u,u.px,u.pz,x,z,units)){const old=penalty(u,u.px,u.pz,units),next=penalty(u,x,z,units);if(old<EPS||next>=old-EPS)break;}
  moved+=Math.hypot(x-u.px,z-u.pz);u.px=x;u.pz=z;
 }return moved;
}
export function faceToward(u,angle){u.face=angle;}
const STEP=.14,N=58,dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
class Heap{
 a=[];
 push(v){const a=this.a;a.push(v);let i=a.length-1;while(i){const p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p;}a[i]=v;}
 pop(){const a=this.a,v=a[0],x=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let k=i*2+1;if(k+1<a.length&&a[k+1].f<a[k].f)k++;if(a[k].f>=x.f)break;a[i]=a[k];i=k;}a[i]=x;}return v;}
}
// Multi-goal A*: search actual attack positions of every available enemy. Local grid is
// anchored at the moving unit; target cells are never entered. Reuse path until invalidated.
export function planRoute(u,targets,units){
 const list=targets.filter(t=>t&&t.alive&&!t.banish);if(!list.length)return null;
 const sx=u.px,sz=u.pz,r=radius(u),obstacles=units.filter(v=>v!==u&&active(v));
 const distances=list.map(t=>attackDistance(u,t));
 // Immutable local broadphase for this search only. Every circle is indexed into all
 // buckets its expanded collision bounds touch, so exact segment tests are unchanged.
 const grid=new Map(),cell=1,gridKey=(x,z)=>(x+16)*32+z+16;
 for(const v of obstacles){const rr=r+radius(v)+GAP,o={x:v.px,z:v.pz,rr2:rr*rr};for(let ix=Math.floor(v.px-rr);ix<=Math.floor(v.px+rr);ix++)for(let iz=Math.floor(v.pz-rr);iz<=Math.floor(v.pz+rr);iz++){const id=gridKey(ix,iz);let bucket=grid.get(id);if(!bucket)grid.set(id,bucket=[]);bucket.push(o);}}
 let stamp=0;
 const clear=(ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz,mark=++stamp;
 for(let ix=Math.floor(Math.min(ax,bx)/cell);ix<=Math.floor(Math.max(ax,bx)/cell);ix++)for(let iz=Math.floor(Math.min(az,bz)/cell);iz<=Math.floor(Math.max(az,bz)/cell);iz++){const bucket=grid.get(gridKey(ix,iz));if(!bucket)continue;for(const o of bucket){if(o.stamp===mark)continue;o.stamp=mark;const t=l>EPS?clamp(((o.x-ax)*dx+(o.z-az)*dz)/l,0,1):0,start=(ax-o.x)**2+(az-o.z)**2,end=(bx-o.x)**2+(bz-o.z)**2;if(start<o.rr2&&end>start+EPS&&t<=EPS)continue;if((ax+dx*t-o.x)**2+(az+dz*t-o.z)**2<o.rr2-EPS)return false;}}return true;};
 const reservations=u.relaxReservation?[]:units.filter(v=>v!==u&&active(v)&&v.team===u.team&&v.route?.points?.length).map(v=>({p:v.route.points.at(-1),r2:(r+radius(v)+GAP)**2}));
 const point=(i,j)=>[sx+i*STEP,sz+j*STEP],key=(i,j)=>(i+N)* (N*2+1)+j+N;
 const within=(x,z)=>Math.abs(x)<=EDGE-r+EPS&&Math.abs(z)<=EDGE-r+EPS;
 const h=(x,z)=>{let d=Infinity;for(let i=0;i<list.length;i++)d=Math.min(d,Math.max(0,Math.hypot(x-list[i].px,z-list[i].pz)-distances[i]));return d;};
 const reserved=(x,z)=>reservations.some(v=>(x-v.p.x)**2+(z-v.p.z)**2<v.r2);
 const goal=(x,z)=>{if(reserved(x,z))return null;let best=null,score=Infinity;for(let i=0;i<list.length;i++){const t=list[i],d=Math.hypot(x-t.px,z-t.pz);if(d>distances[i]-.006)continue;
  const s=d+(t===u.target?-.08:0);if(s<score){score=s;best=t;}}return best;};
 const direct=list.map(t=>{const dx=t.px-sx,dz=t.pz-sz,d=Math.hypot(dx,dz)||1,rr=attackDistance(u,t)-.025;return {t,d,x:t.px-dx/d*rr,z:t.pz-dz/d*rr};}).sort((a,b)=>a.d-b.d);
 for(const q of direct){if(q.d<=attackDistance(u,q.t))return {target:q.t,points:[],tx:q.t.px,tz:q.t.pz};if(!reserved(q.x,q.z)&&within(q.x,q.z)&&clear(sx,sz,q.x,q.z))return {target:q.t,points:[{x:q.x,z:q.z}],tx:q.t.px,tz:q.t.pz};}
 const open=new Heap(),seen=new Map(),start={i:0,j:0,g:0,f:h(sx,sz),prev:null};open.push(start);seen.set(key(0,0),0);
 let count=0;
 while(open.a.length&&count++<4500){
   const cur=open.pop();if(cur.g>seen.get(key(cur.i,cur.j))+EPS)continue;
   const [x,z]=point(cur.i,cur.j),t=goal(x,z);
   if(t&&cur.prev){const raw=[];let p=cur;while(p.prev){const [x,z]=point(p.i,p.j);raw.push({x,z});p=p.prev;}raw.reverse();
    const points=[];let ax=sx,az=sz;for(let i=0;i<raw.length;){let j=raw.length-1;while(j>i&&!clear(ax,az,raw[j].x,raw[j].z))j--;const p=raw[j];points.push(p);ax=p.x;az=p.z;i=j+1;}
    return {target:t,points,tx:t.px,tz:t.pz};
   }
   for(const [di,dj] of dirs){const i=cur.i+di,j=cur.j+dj,id=key(i,j),[nx,nz]=point(i,j);if(Math.abs(i)>N||Math.abs(j)>N||!within(nx,nz))continue;
    const g=cur.g+STEP*Math.hypot(di,dj);if(g>=(seen.get(id)??Infinity)-EPS)continue;
    if(!clear(x,z,nx,nz))continue;
    seen.set(id,g);open.push({i,j,g,f:g+h(nx,nz),prev:cur});
   }
 }return null;
}
export function chooseTarget(u,enemies,units,dt){
 u.replan=Math.max(0,(u.replan||0)-dt);
 const valid=t=>t&&t.alive&&!t.banish&&t.team!==u.team;
 if(u.forceTargetT>0){u.forceTargetT-=dt;if(valid(u.preferredTarget)&&inRange(u,u.preferredTarget)){u.target=u.preferredTarget;u.route=null;return u.target;}}
 if(!valid(u.target)){u.target=null;u.route=null;u.replan=0;}
 if(valid(u.target)&&inRange(u,u.target)){u.route=null;u.blockedT=0;u.routeFailures=0;return u.target;}
 const close=enemies.filter(t=>inRange(u,t)).sort((a,b)=>centerDist(u,a)-centerDist(u,b))[0];if(close){u.route=null;u.target=close;u.blockedT=0;return close;}
 if(u.route&&(!valid(u.route.target)||Math.hypot(u.route.target.px-u.route.tx,u.route.target.pz-u.route.tz)>.28||!u.route.points.length))u.route=null;
 if(u.route?.points.length&&(u.blockedT||0)>.18&&!segmentClear(u,u.px,u.pz,u.route.points[0].x,u.route.points[0].z,units)){u.route=null;u.replan=0;}
 if(!u.route&&u.replan<=0){u.relaxReservation=(u.routeFailures||0)>=1;const plan=planRoute(u,enemies,units);u.relaxReservation=false;u.routeFailures=plan?0:(u.routeFailures||0)+1;u.replan=.45+((Number(u.id)||0)%7)*.055;if(plan){u.route=plan;u.target=plan.target;u.blockedT=0;}else{u.target=enemies.sort((a,b)=>centerDist(u,a)-centerDist(u,b))[0]||null;}}
 if(!valid(u.target))u.target=enemies.sort((a,b)=>centerDist(u,a)-centerDist(u,b))[0]||null;
 return u.target;
}
export function approach(u,t,dt,units){
 if(inRange(u,t))return 0;
 let goal=u.route?.points[0];
 if(goal&&Math.hypot(goal.x-u.px,goal.z-u.pz)<.035){u.route.points.shift();goal=u.route.points[0];}
 if(!goal){const dx=t.px-u.px,dz=t.pz-u.pz,d=Math.hypot(dx,dz)||1,rr=attackDistance(u,t)-.018;goal={x:t.px-dx/d*rr,z:t.pz-dz/d*rr};}
 const dx=goal.x-u.px,dz=goal.z-u.pz,d=Math.hypot(dx,dz);if(d<EPS)return 0;
 const step=Math.min(d,u.T.spd*dt*(u.slowT>0?.72:1)),mx=dx/d*step,mz=dz/d*step;
 const oldX=u.px,oldZ=u.pz;let moved=move(u,mx,mz,units);
 if(moved<step*.30){
  // Move around a transient blocker instead of endlessly pushing into it.
  if(u.key==='goats'){
  const sign=u.detourSide||((u.id||0)%2?1:-1);let best=null;
  for(const a of [0,sign*Math.PI/6,sign*Math.PI/3,sign*Math.PI/2,-sign*Math.PI/6,-sign*Math.PI/3,-sign*Math.PI/2]){
   const c=Math.cos(a),s=Math.sin(a),x=mx*c+mz*s,z=mz*c-mx*s;
   if(!segmentClear(u,u.px,u.pz,u.px+x,u.pz+z,units))continue;
   const prior=u.steerX===undefined?0:(x*u.steerX+z*u.steerZ)/(Math.hypot(x,z)||1);
   if(prior<-.2&&(u.blockedT||0)<.24)continue;
   const score=(dx*x+dz*z)/(d*step)+.65*prior+.10*Math.sign(a)*sign;
   if(!best||score>best.score)best={x,z,a,score};
  }
  if(best){moved+=move(u,best.x,best.z,units);if(best.a)u.detourSide=Math.sign(best.a);}
  else{u.route=null;u.replan=Math.min(u.replan||0,.07);}
 }else{for(const a of [Math.PI/5,-Math.PI/5,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2,Math.PI*2/3,-Math.PI*2/3,Math.PI]){const c=Math.cos(a),s=Math.sin(a),x=mx*c+mz*s,z=mz*c-mx*s;if(segmentClear(u,u.px,u.pz,u.px+x,u.pz+z,units)){moved+=move(u,x,z,units);break;}}}
 }
 const progress=d-Math.hypot(goal.x-u.px,goal.z-u.pz);u.blockedT=progress<step*.18?(u.blockedT||0)+dt:0;
 if(u.blockedT>.35){u.route=null;u.replan=0;u.routeFailures=(u.routeFailures||0)+1;u.blockedT=0;}
 if(moved>EPS){const dx=u.px-oldX,dz=u.pz-oldZ,l=Math.hypot(dx,dz)||1;if(u.key==='goats'){u.steerX=dx/l;u.steerZ=dz/l;}u.face=Math.atan2(dx,dz);}
 return moved;
}
export function separate(units,passes=6){
 const live=units.filter(active);for(let pass=0;pass<passes;pass++){let changed=false;
  for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){const a=live[i],b=live[j],o=overlap(a,b);if(!o||o.depth<.001)continue;changed=true;
   const wa=a.rooted||a.stun>0?.15:a.wind?.35:1,wb=b.rooted||b.stun>0?.15:b.wind?.35:1,k=(o.depth+.002)/(wa+wb);
   [a.px,a.pz]=bounded(a,a.px-o.nx*k*wa,a.pz-o.nz*k*wa);[b.px,b.pz]=bounded(b,b.px+o.nx*k*wb,b.pz+o.nz*k*wb);
  }if(!changed)break;
 }
}
export function landing(u,t,units,preferredAngle){
 const start=preferredAngle??Math.atan2(t.px-u.px,t.pz-u.pz);
 for(const extra of [.015,.12,.25,.5,.8,1.1])for(const offset of [0,.45,-.45,.9,-.9,1.5,-1.5,2.2,-2.2,Math.PI]){
   const a=start+offset,s=Math.sin(a),c=Math.cos(a),d=radius(u)+radius(t)+GAP+extra,[x,z]=bounded(u,t.px+s*d,t.pz+c*d);
   if(freeAt(u,x,z,units))return {x,z,face:Math.atan2(t.px-x,t.pz-z)};
 }return null;
}
