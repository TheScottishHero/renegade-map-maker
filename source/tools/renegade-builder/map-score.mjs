import { overlapsBox, propBounds } from './prop-bounds.mjs';
import { emptyShare, grounding, groundSampler, placementQuality } from './placement-quality.mjs';
import { readModelNorms } from '../map-lab/metrics.mjs';
import { checkRules } from './check-map-rules.mjs';
import { sight } from './sight.mjs';
import { layout, networkMeshes } from './network-map.mjs';
import { surfaceGrid, surfaceRoute } from './travel.mjs';
const clamp = n => Math.max(0,Math.min(25,n));
const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);

// Same closed-surface and walkable-hillside rules as network-map.test.mjs.
// Meshes exist only in memory; this never invokes a builder or exports game files.
export function geometryFailures(d) {
  const L=layout(d), edges=new Map(), fail=new Set();
  const key=p=>p.map(v=>v.toFixed(3)).join(',');
  // m.decor: standalone cave-dress props (crystals, lamp glass, pipes, rubble fans) with open rims by design,
  // the same class as dsp props which were never counted here. Every terrain group stays fully checked.
  for(const m of networkMeshes(d).filter(m=>!m.name.startsWith('PW_TIBFIELD') && !m.decor)) for(const t of m.tris) {
    const pts=t.map(i=>m.verts[i]);
    for(let k=0;k<3;k++) {
      const e=[pts[k],pts[(k+1)%3]], [a,b]=e.map(key), id=a<b?a+'|'+b:b+'|'+a;
      const v=edges.get(id)??{net:0,n:0,e}; v.net+=a<b?1:-1; v.n++; edges.set(id,v);
    }
    if(!m.name.startsWith('PW_FG')) continue;
    const [a,b,c]=pts,u=b.map((v,k)=>v-a[k]),w=c.map((v,k)=>v-a[k]);
    const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]], len=Math.hypot(...n);
    const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3;
    if(Math.abs(n[2])/len>Math.cos(42*Math.PI/180) || Math.min(d.extent.x-Math.abs(x),d.extent.y-Math.abs(y))<48 || Math.min(a[2],b[2],c[2])<-.01) continue;
    if(L.mouths.some(q=>x>q.min[0]-6 && x<q.max[0]+6 && y>q.min[1]-6 && y<q.max[1]+6)) continue;
    if(d.terrain.network.rocks.some(k=>Math.hypot(-Math.abs(x)-k.c[0],y-k.c[1])<k.r+6)) continue;
    if(L.entrances.some(e=>x>e.front.min[0]-4 && x<e.front.max[0]+4 && y>e.body.min[1]-24 && y<e.body.max[1]+24)) continue;
    fail.add('walkable-slope: hillside exceeds 42 degrees');
  }
  for(const v of edges.values()) {
    const border=[0,1].some(ax=>[-1,1].some(s=>v.e.every(p=>p[ax]===s*(ax?d.extent.y:d.extent.x))));
    if((v.n%2 || v.net!==0) && !border) { fail.add('closed-surface: unmatched terrain edge'); break; }
  }
  return [...fail];
}

function coverShare(d) {
  const occupied=new Set(), total=8*5;
  const put=p=> { const [x,y]=p; if(x>=-240&&x<240&&y>=-150&&y<150) occupied.add(`${Math.floor((x+240)/60)},${Math.floor((y+150)/60)}`); };
  for(const m of d.models??[]) if(/pine|tree|bush|rock/i.test(m.model)) put(m.at);
  const N=d.terrain.network;
  for(const p of [...N.rocks.map(r=>r.c),...N.lookouts.map(r=>r.c),...N.ridges.flatMap(r=>r.path),...(N.snow_piles??[]).map(r=>r.c)]) { put(p); put([-p[0],p[1]]); }
  // Entrance and cave hills count as terrain cover too.
  for(const e of layout(d).entrances) put([(e.body.min[0]+e.body.max[0])/2,(e.body.min[1]+e.body.max[1])/2]);
  for(const c of layout(d).caves) put([(c.min[0]+c.max[0])/2,(c.min[1]+c.max[1])/2]);
  return occupied.size/total;
}

function laneCount(d,grid,norms) {
  const L=grid.L, obstacles=[...(d.models??[]),...(d.props??[])].map(p=>propBounds(p,norms));
  const clear=new Map(), previous=[];
  const a=d.pads.GDI_Barracks,b=d.pads.Hand_of_Nod;
  const allowed = p => {
    if(distance(p,a)<16 || distance(p,b)<16) return true;
    const id=p.join(',');
    if(!clear.has(id)) {
      const corridor = { min: [p[0] - 6, p[1] - 6], max: [p[0] + 6, p[1] + 6] };
      let ok=!obstacles.some(o=>overlapsBox(o,corridor));
      // Entire 12 m corridor, with slopes under 20 degrees in both axes.
      for(let x=-6;x<=6&&ok;x+=4) for(let y=-6;y<=6&&ok;y+=4) {
        const q=[p[0]+x,p[1]+y], h=L.height(...q);
        ok=Math.hypot(L.height(q[0]+1,q[1])-h,L.height(q[0],q[1]+1)-h)<Math.tan(20*Math.PI/180);
      }
      clear.set(id,ok);
    }
    return clear.get(id) && !previous.some(q=>distance(q,p)<12);
  };
  let count=0;
  for(let i=0;i<2;i++) {
    const r=surfaceRoute(d,a,b,{grid,slope:Math.tan(20*Math.PI/180),allowed});
    if(!Number.isFinite(r.distance)) break;
    count++;
    previous.push(...r.path.filter(p=>distance(p,a)>=28 && distance(p,b)>=28));
  }
  return count;
}

export function scoreDesign(d, norms = readModelNorms()) {
  const fail=[...checkRules(d).fail];
  if((d.models?.length??0)>250) fail.push('model count exceeds 250');
  if(!d.terrain?.network || !d.extent || !d.pads?.GDI_Barracks || !d.pads?.Hand_of_Nod)
    return {pass:false,fail:[...fail,'missing surface or base pads'],score:0,parts:{view:0,lanes:0,cover:0,travel:0}};
  fail.push(...geometryFailures(d));
  // A build's placement check inspects every ordinary model against its full
  // underside. The map-maker's former aesthetic placement score did not gate
  // these build-time floating/sunk/uneven failures.
  if (d.mapMakerCandidate === true) {
    const ground=groundSampler(d);
    for (const p of [...(d.models??[]), ...(d.props??[]).filter(p=>p.model)]) {
      if (/^(cht_fire|e_19)/i.test(p.model??'')) continue;
      // Unraised wrecks use the build check's fitted 4.4 x 2.6 m ground
      // plane (including their intentional sink), not the full mesh AABB.
      if (/^VDX_/i.test(p.model??'') && p.z === undefined) continue;
      const result=grounding(p,ground,norms);
      if (['floating','sunk','uneven'].includes(result.status)) fail.push(`placement: ${p.model} at (${p.at.join(',')}): ${result.status}`);
    }
  }
  const grid=surfaceGrid(d), a=d.pads.GDI_Barracks,b=d.pads.Hand_of_Nod;
  const ab=surfaceRoute(d,a,b,{grid}).distance,ba=surfaceRoute(d,b,a,{grid}).distance;
  const difference=Math.abs(ab-ba)/Math.max(ab,ba);
  if(!Number.isFinite(ab+ba)) fail.push('base travel is unreachable');
  else if(difference>.05) fail.push('base travel differs by more than 5%');
  if(d.mapMaker?.backDoor) {
    for(const sign of [-1,1]) {
      const towers=d.turrets.map(([x,y])=>[sign*Math.abs(x),y]);
      const allowed=p=>towers.every(t=>distance(t,p)>60);
      const waypoints=[[0,0],[0,180],[sign*300,180],[sign*300,50],[sign*272,50]];
      if(waypoints.slice(1).some((to,i)=>!Number.isFinite(surfaceRoute(d,waypoints[i],to,{grid,allowed}).distance))) {
        fail.push('backDoor: rear route is not walkable outside the 60 m tower radii'); break;
      }
    }
  }
  const placement=placementQuality(d,norms);
  const parts={view:clamp(25*(1-Math.abs(sight(d)-12)/88)),lanes:10*laneCount(d,grid,norms),cover:20*coverShare(d),travel:Number.isFinite(ab+ba)?clamp(20*(1-difference/.05)):0};
  for(const k of Object.keys(parts)) parts[k]*=.8;
  const emptiness=emptyShare(d), density=clamp(25*(1-emptiness));
  parts.density=density;
  parts.placement=15*placement.score;
  parts.anchors=10*(placement.measures.anchorShare ?? 0);
  for(const k of Object.keys(parts)) parts[k]=+parts[k].toFixed(2);
  return {pass:fail.length===0,fail,score:+Object.values(parts).reduce((a,b)=>a+b,0).toFixed(2),parts,evidence:placement.evidence,
    measures: { ...placement.measures, emptyShare: +emptiness.toFixed(3) }};
}
