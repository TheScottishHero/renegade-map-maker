import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { decodeMix } from './mix-to-code.mjs';

const round=n=>+n.toFixed(2);
export function compareBreakdowns(rows) {
 return rows.map(({name,data})=>{
  const pts=data.models.map(m=>m.position).filter(p=>p?.length>=2&&p.every(Number.isFinite));
  const ds=pts.map((p,i)=>Math.min(...pts.filter((_,j)=>i!==j).map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])))).filter(Number.isFinite).sort((a,b)=>a-b);
  const buildings=data.map.buildings.map(b=>b.position).filter(p=>p?.every(Number.isFinite)), sides={};
  for(const p of buildings){const k=p[0]<0?'negative-x':'positive-x';(sides[k]??=[]).push(p);}
  const bases=Object.entries(sides).map(([team,p])=>({team,count:p.length,center:[0,1].map(i=>round(p.reduce((s,v)=>s+v[i],0)/p.length))}));
  return {map:name,staticCount:pts.length,medianNearestM:ds.length?round(ds[ds.length>>1]):null,within5mPct:ds.length?round(100*ds.filter(x=>x<5).length/ds.length):null,baseLayout:bases,baseCenterDistanceM:bases.length===2?round(Math.hypot(bases[0].center[0]-bases[1].center[0],bases[0].center[1]-bases[1].center[1])):null};
 });
}
if(process.argv[1]?.replace(/\\/g,'/').endsWith('/mix-to-code-batch.mjs')) {
 const [list,out]=process.argv.slice(2);if(!list||!out){console.error('Usage: node mix-to-code-batch.mjs <mix-paths.txt> <report.json>');process.exit(2);}
 const rows=readFileSync(list,'utf8').split(/\r?\n/).filter(Boolean).map(p=>({name:basename(p),data:decodeMix(p)}));writeFileSync(out,JSON.stringify(compareBreakdowns(rows),null,2)+'\n');
}
