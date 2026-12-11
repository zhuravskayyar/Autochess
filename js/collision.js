// Deterministic ground-plane collision, independent of Three.js.
// Footprints are derived from visible physical geometry. Weapons can swing outside the body.
// All distances are world units (one board cell = one unit).
export const isMelee=u=>u.T.melee??u.T.rng<2;
const gap=.055,edge=4,EPS=1e-6;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const active=u=>u.alive&&!u.banish&&(!u.jump||(u.jy||0)<.45);
function box(u,x=u.px,z=u.pz,angle=u.face||0){
 const f=u.footprint||{x:.34,z:.34,cx:0,cz:0};
 const s=Math.sin(angle),c=Math.cos(angle);
 return {x:x+c*(f.cx||0)+s*(f.cz||0),z:z-s*(f.cx||0)+c*(f.cz||0),a:[c,-s],b:[s,c],w:f.x+gap/2,h:f.z+gap/2};
}
const proj=(b,x,z)=>b.w*Math.abs(x*b.a[0]+z*b.a[1])+b.h*Math.abs(x*b.b[0]+z*b.b[1]);
export function overlap(a,b,ax=a.px,az=a.pz,af=a.face||0,bx=b.px,bz=b.pz,bf=b.face||0){
 const A=box(a,ax,az,af),B=box(b,bx,bz,bf),dx=B.x-A.x,dz=B.z-A.z;
 let depth=Infinity,nx=0,nz=0;
 for(const [x,z] of [A.a,A.b,B.a,B.b]){
   const d=dx*x+dz*z,pen=proj(A,x,z)+proj(B,x,z)-Math.abs(d);
   if(pen<=EPS)return null;
   if(pen<depth){depth=pen;const sign=d<0?-1:d>0?1:(a.id||0)<(b.id||0)?1:-1;nx=x*sign;nz=z*sign;}
 }
 return {depth,nx,nz};
}
export function surfaceDistance(a,b){
 const A=box(a),B=box(b),dx=B.x-A.x,dz=B.z-A.z,d=Math.hypot(dx,dz);if(d<EPS)return 0;
 // Projected support distance gives an edge-based reach check, not a center-to-center radius.
 return Math.max(0,d-proj(A,dx/d,dz/d)-proj(B,dx/d,dz/d)+gap);
}
export function attackReach(u){return isMelee(u)?(u.meleeReach??Math.max(.18,Math.min(.62,u.T.rng*.34))):u.T.rng;}
export const inRange=(u,t,tolerance=0)=>isMelee(u)?surfaceDistance(u,t)<=attackReach(u)+tolerance:Math.hypot(u.px-t.px,u.pz-t.pz)<=attackReach(u)+tolerance;
function bounded(u,x,z,face=u.face||0){
 const b=box(u,x,z,face),ex=proj(b,1,0),ez=proj(b,0,1);
 return [x+clamp(b.x,-edge+ex,edge-ex)-b.x,z+clamp(b.z,-edge+ez,edge-ez)-b.z];
}
export function freeAt(u,x,z,units,face=u.face||0,ignore=null){
 return !units.some(v=>v!==u&&v!==ignore&&active(v)&&overlap(u,v,x,z,face));
}
function penalty(u,x,z,units,face){
 let p=0;for(const v of units){if(v===u||!active(v))continue;const o=overlap(u,v,x,z,face);if(o)p+=o.depth*o.depth;}return p;
}
// Swept movement: substeps cannot tunnel through bodies, and an existing overlap may only decrease.
export function move(u,dx,dz,units,face=u.face||0){
 const length=Math.hypot(dx,dz);if(length<EPS)return 0;const n=Math.max(1,Math.ceil(length/.075));let moved=0;
 for(let i=0;i<n;i++){
   const [x,z]=bounded(u,u.px+dx/n,u.pz+dz/n,face),old=penalty(u,u.px,u.pz,units,face),next=penalty(u,x,z,units,face);
   if(next>EPS&&next>=old-EPS)break;
   moved+=Math.hypot(x-u.px,z-u.pz);u.px=x;u.pz=z;
 }return moved;
}
export function faceToward(u,angle,units){
 const old=u.face||0,delta=Math.atan2(Math.sin(angle-old),Math.cos(angle-old));
 for(const k of [1,.5,.25]){const next=old+delta*k;if(penalty(u,u.px,u.pz,units,next)<=penalty(u,u.px,u.pz,units,old)+EPS){u.face=next;return;}}
}
const angles=[0,Math.PI/7,-Math.PI/7,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2,2*Math.PI/3,-2*Math.PI/3];
// Seek the contact ring. Side steps are scored by progress and persistent side preference.
export function approach(u,t,dt,units){
 const dx=t.px-u.px,dz=t.pz-u.pz,d=Math.hypot(dx,dz);if(d<EPS)return 0;
 const base=Math.atan2(dx,dz),remaining=isMelee(u)?surfaceDistance(u,t)-attackReach(u):d-attackReach(u);
 const step=Math.min(Math.max(0,remaining)+.012,u.T.spd*dt);if(step<=EPS)return 0;
 let best=null,old=penalty(u,u.px,u.pz,units,u.face||0);
 for(const offset of angles){
   const angle=base+offset,face=u.face||0,[x,z]=bounded(u,u.px+Math.sin(angle)*step,u.pz+Math.cos(angle)*step,face);
   const p=penalty(u,x,z,units,face);if(p>EPS&&p>=old-EPS)continue;
   const moved=Math.hypot(x-u.px,z-u.pz);if(moved<step*.15)continue;
   const progress=d-Math.hypot(t.px-x,t.pz-z),side=u.avoidSide||((u.id||0)%2?1:-1);
   const score=progress-step*Math.abs(offset)*.12+(offset&&Math.sign(offset)===side?step*.08:0);
   if(!best||score>best.score)best={x,z,score,offset};
 }
 if(!best)return 0;
 if(best.offset)u.avoidSide=Math.sign(best.offset);
 return move(u,best.x-u.px,best.z-u.pz,units);
}
export function separate(units,passes=8){
 const live=units.filter(active);
 for(let pass=0;pass<passes;pass++){
   let changed=false;
   for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
     const a=live[i],b=live[j],o=overlap(a,b);if(!o||o.depth<.001)continue;
     changed=true;const wa=a.rooted||a.stun>0?.08:a.wind?.18:1,wb=b.rooted||b.stun>0?.08:b.wind?.18:1,den=wa+wb;
     const push=o.depth+.002;
     [a.px,a.pz]=bounded(a,a.px-o.nx*push*wa/den,a.pz-o.nz*push*wa/den);
     [b.px,b.pz]=bounded(b,b.px+o.nx*push*wb/den,b.pz+o.nz*push*wb/den);
   }
   if(!changed)break;
 }
}
export function landing(u,t,units,preferredAngle){
 const start=preferredAngle??Math.atan2(t.px-u.px,t.pz-u.pz);
 // Search behind target first, then other sides, at progressively larger distances.
 for(const extra of [.015,.12,.25,.5,.8,1.1])for(const offset of [0,.45,-.45,.9,-.9,1.5,-1.5,2.2,-2.2,Math.PI]){
   const a=start+offset,s=Math.sin(a),c=Math.cos(a),face=Math.atan2(-s,-c);
   const A=box(u,0,0,face),B=box(t),distance=proj(A,s,c)+proj(B,s,c)+extra;
   const [x,z]=bounded(u,B.x+s*distance-A.x,B.z+c*distance-A.z,face);
   if(freeAt(u,x,z,units,face))return {x,z,face};
 }return null;
}
