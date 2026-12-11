// Shared sizing for runtime and offline Forge export. Units are board-cell units.
export const UNIT_DIAMETER=.96;
export const UNIT_HEIGHT=1.02;
export function unitScale(height,diameter,star=1){
 const rank=1+.025*(Math.max(1,Math.min(3,star))-1);
 return Math.min(UNIT_HEIGHT*rank/Math.max(.01,height),UNIT_DIAMETER/Math.max(.01,diameter));
}
// The farthest XZ corner of a part AABB relative to the envelope center.
// This is tighter than taking the diagonal of the union AABB.
export function cornerRadiusSquared(minX,maxX,minZ,maxZ,cx,cz){
 const x=Math.max(Math.abs(minX-cx),Math.abs(maxX-cx));
 const z=Math.max(Math.abs(minZ-cz),Math.abs(maxZ-cz));
 return x*x+z*z;
}
