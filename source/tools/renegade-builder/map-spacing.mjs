// Shared deterministic 8 m top-surface proxy, not engine collision or visibility.
import { layout } from './network-map.mjs';
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const rounded=n=>Number.isFinite(n)?+n.toFixed(4):null;
export function spacing({min,max,height,objects=[],bases=[],players=null,step=8,near=24}) {
  const nx=Math.floor((max[0]-min[0])/step)+1,ny=Math.floor((max[1]-min[1])/step)+1;
  if(nx*ny>1000000||nx<1||ny<1)throw Error('unbounded spacing grid');
  const cells=new Map();
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++) {
    const p=[min[0]+x*step,min[1]+y*step],z=height(...p);
    if(Number.isFinite(z)&&Math.hypot(height(p[0]+1,p[1])-z,height(p[0],p[1]+1)-z)<=.62)cells.set(y*nx+x,{p,z});
  }
  const neighbours=i=>[i%nx?i-1:-1,i%nx<nx-1?i+1:-1,i>=nx?i-nx:-1,i+nx<nx*ny?i+nx:-1].filter(j=>cells.has(j)&&Math.abs(cells.get(j).z-cells.get(i).z)<=step*.62);
  const nearest=p=>{let id=null,d=Infinity;for(const [k,c] of cells){const n=dist(c.p,p);if(n<d){d=n;id=k;}}return id;};
  // Only count the surface connected to a base (roofs and isolated prop tops excluded).
  const usable=new Set(),todo=bases.map(nearest).filter(k=>k!==null);
  for(const k of todo)usable.add(k);
  for(let i=0;i<todo.length;i++)for(const j of neighbours(todo[i]))if(!usable.has(j)){usable.add(j);todo.push(j);}
  if(!bases.length)for(const k of cells.keys())usable.add(k);
  const points=[...usable].map(k=>cells.get(k).p);
  const useful=objects.filter(o=>Array.isArray(o.at)&&o.at.slice(0,2).every(Number.isFinite)&&points.some(p=>dist(p,o.at)<=step*1.5)&&(!Number.isFinite(o.z)||Math.abs(height(...o.at)-o.z)<=3));
  const ds=points.map(p=>useful.length?Math.min(...useful.map(o=>Math.max(0,dist(p,o.at)-(o.radius||0)))):Infinity);
  const empty=new Set([...usable].filter((k,i)=>ds[i]>near)),patches=[];
  while(empty.size){const first=empty.values().next().value,q=[first];empty.delete(first);for(let i=0;i<q.length;i++)for(const j of neighbours(q[i]))if(empty.delete(j))q.push(j);patches.push({areaM2:q.length*step*step,at:cells.get(q[Math.floor(q.length/2)]).p});}
  patches.sort((a,b)=>b.areaM2-a.areaM2);
  // Longest empty cardinal run is a reproducible lower bound, not a longest path claim.
  let run=0,runAt=null;const emptyCells=new Set([...usable].filter((k,i)=>ds[i]>near));
  for(const axis of [1,nx])for(const k of emptyCells){if(emptyCells.has(k-axis)&&(axis!==1||Math.floor((k-axis)/nx)===Math.floor(k/nx)))continue;let n=1,j=k;while(emptyCells.has(j+axis)&&neighbours(j).includes(j+axis)){j+=axis;n++;}if(n*step>run){run=n*step;runAt=cells.get(k).p;}}
  const area=points.length*step*step,baseDistance=bases.length>=2?dist(bases[0],bases[1]):null;
  const poi=useful.filter(o=>o.poi),gaps=poi.map((o,i)=>Math.min(...poi.filter((_,j)=>j!==i).map(q=>dist(o.at,q.at))));
  return {stepM:step,nearM:near,playableAreaM2:area,baseDistanceM:rounded(baseDistance),areaPerBaseDistanceM:rounded(baseDistance?area/baseDistance:null),objects:useful.length,objectsPer10000M2:rounded(area?useful.length*10000/area:null),coverPer10000M2:rounded(area?useful.filter(o=>o.cover).length*10000/area:null),emptyShare:rounded(points.length?ds.filter(v=>v>near).length/points.length:null),meanDistanceM:rounded(ds.length?ds.reduce((a,b)=>a+b,0)/ds.length:null),largestEmptyPatches:patches.slice(0,5),longestEmptyRunM:run,longestEmptyRunAt:runAt,poiNearestMeanM:rounded(gaps.length>1?gaps.reduce((a,b)=>a+b,0)/gaps.length:null),players,areaPerPlayerM2:rounded(players?area/players:null),objectsUsed:useful,limitations:['8 m top-surface grid; underground floors and engine reachability are unresolved.','Object proximity measures interest/cover opportunities, not actual concealment or sight lines.','Longest empty cardinal run is a lower bound; not the longest possible walk.']};
}
export function designSpacing(d,{players=null}={}) {
  const L=layout(d),N=d.terrain.network;
  const objects=[...(d.models||[]).map(m=>({at:m.at,z:m.at[2],cover:/rock|tree|pine/i.test(m.model),poi:!/bush/i.test(m.model),source:m.model})),...(d.props||[]).map(p=>({at:p.at,cover:true,poi:true,source:p.group})),...(N.rocks||[]).flatMap(r=>[-1,1].map(s=>({at:[s*Math.abs(r.c[0]),r.c[1]],radius:r.r,cover:true,poi:true,source:'terrain-rock'})))];
  return spacing({min:[-d.extent.x,-d.extent.y],max:[d.extent.x,d.extent.y],height:L.height,objects,bases:[d.pads.GDI_Barracks,d.pads.Hand_of_Nod],players});
}
export function calibrate(rows) {
  const keys=['emptyShare','meanDistanceM','areaPerBaseDistanceM','objectsPer10000M2','longestEmptyRunM','poiNearestMeanM','areaPerPlayerM2'];
  return Object.fromEntries(keys.map(key=>{const v=rows.map(r=>r.metrics?.[key]).filter(Number.isFinite).sort((a,b)=>a-b);return [key,{min:v[0]??null,max:v.at(-1)??null,samples:v.length,source:'measured stock top-surface proxy envelope; provisional until owner review'}];}));
}
