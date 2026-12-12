// Shared by the game and offline exporter; no rendering dependencies.
export function mashaArtCommand(o){
 if([2,3,9].includes(o[0]))return false;
 if(o[0]===0&&o[5]?.[1]<.14&&!o[3])return false;
 if(o[0]===1&&o[5]?.length>1){
  const ys=o[5].map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys);
  if(hi<.25&&hi-lo<.035)return false;
  const a=o[5][0],b=o[5].at(-1);
  if(o[5].length>5&&hi-lo<.035&&Math.hypot(a[0]-b[0],a[2]-b[2])<.045)return false;
 }
 return true;
}
