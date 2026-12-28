import { KIT_ROOT } from './kit-root.mjs';
// check-alignment.mjs - do a building's parts sit where stock Under puts them, relative to the building's shell?
// For each building prefix (MNHND ...): shell box centre (x, y) and floor (min z) from the terrain meshes "<PRE>^..."; every static part named
// "<PRE>_..." (interior, MCT, lights, damage states) as an offset from that point. Our offsets are turned by the best quarter turn and compared,
// part by part (same name, nearest match), with stock Under. Reports the largest error per building.
// Usage: node check-alignment.mjs <our map.mix>
import { readFileSync } from 'node:fs';
import { listMeshes } from './w3d-move.mjs';
import { readMix } from './mix-lib.mjs';
import { readStatics } from './lsd-statics-survey.mjs';

const T = (KIT_ROOT + '/tools');
const PRE = { MNPWR: 'Nod_Power_Plant', MNREF: 'Nod_Refinery', MNHND: 'Hand_of_Nod', MNATR: 'Nod_Airstrip', MNOBL: 'Nod_Obelisk', MGPWR: 'GDI_Power_Plant', MGREF: 'GDI_Refinery', MGBAR: 'GDI_Barracks', MGWEP: 'GDI_War_Factory', MGAGD: 'GDI_Advanced_Guard_Tower' };
function layout(terr, statics, pre) {
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; let n = 0;
  for (const m of listMeshes(terr)) if (m.name.toUpperCase().includes(pre + '^') && !/PAD|LIFT/.test(m.name.toUpperCase())) { for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], m.min[a]); mx[a] = Math.max(mx[a], m.max[a]); } n++; }
  if (!n) return null;
  const c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, mn[2]];
  // parts within 80 m of the shell centre (a map can have only one of each building type)
  const parts = statics.filter((s) => s.name.toUpperCase().startsWith(pre + '_') && Math.hypot(s.t[3] - c[0], s.t[7] - c[1]) < 80).map((s) => ({ name: s.name.split('.').pop().toUpperCase(), rel: [s.t[3] - c[0], s.t[7] - c[1], s.t[11] - c[2]] }));
  return { c, size: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]], parts };
}
const rot = (k, v) => [[v[0], v[1]], [-v[1], v[0]], [-v[0], -v[1]], [v[1], -v[0]]][k].concat(v[2]);
const under = layout.bind(null, readFileSync(T + '/game-data/Archive/always/mp_under.w3d'), readStatics(readFileSync(T + '/map-system/stock/C&C_Under/c&c_under.lsd')));
const mix = readMix(process.argv[2]).entries;
const ours = layout.bind(null, mix.find((e) => /\.w3d$/i.test(e.name) && /peniswar/i.test(e.name)).data, readStatics(mix.find((e) => /\.lsd$/i.test(e.name)).data));
for (const [pre, type] of Object.entries(PRE)) {
  const u = under(pre), o = ours(pre); if (!u || !o) continue;
  let best = null;
  for (let k = 0; k < 4; k++) {
    let worst = 0, matched = 0;
    for (const p of o.parts) { const r = rot(k, p.rel); let d = 1e9; for (const q of u.parts) if (q.name === p.name) d = Math.min(d, Math.hypot(r[0] - q.rel[0], r[1] - q.rel[1], r[2] - q.rel[2])); if (d < 1e9) { worst = Math.max(worst, d); matched++; } }
    if (!best || worst < best.worst) best = { k, worst, matched };
  }
  const sizeOk = [0, 1, 2].every((a) => Math.abs([...u.size].sort((x, y) => x - y)[a] - [...o.size].sort((x, y) => x - y)[a]) < 1);
  console.log(`${type.padEnd(26)} ${best.worst < 1 ? 'OK ' : 'OFF'}  worst part error ${best.worst.toFixed(2)} m over ${best.matched} parts (turn ${best.k * 90})  shell size ours ${o.size.map((v) => v.toFixed(0)).join('x')} vs Under ${u.size.map((v) => v.toFixed(0)).join('x')}${sizeOk ? '' : '  SIZE DIFFERS'}`);
}
