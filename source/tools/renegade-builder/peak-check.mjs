// peak-check.mjs (7 Dec 2026, the owner: "so that we don't have these peaks"). A ground point where EVERY edge falls away steeply is a pointed
// tip (a pyramid in game). Checks the open play area (not the border mountains). Usage: node peak-check.mjs <design>   (exit 1 on any tip)
import { networkMeshes, layout } from './network-map.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

import { openness } from './outline.mjs';

export function peaks(d, steep = 20, meshes = networkMeshes({ ...d, extra_models: [] })) {
  const near = new Map(), ex = d.extent;
  for (const m of meshes.filter((q) => /^PW_FG/.test(q.name))) for (const t of m.tris) for (let i = 0; i < 3; i++) {
    const a = m.verts[t[i]], id = a[0] + ',' + a[1];
    if (!near.has(id)) near.set(id, { p: a, z: new Map() });
    for (const b of [m.verts[t[(i + 1) % 3]], m.verts[t[(i + 2) % 3]]]) near.get(id).z.set(b.join(','), b);
  }
  const t = Math.tan(steep * Math.PI / 180);
  const O = d.terrain?.network?.outline, inPlay = (p) => !O || openness(O, p[0], p[1]) > 0;   // a shaped map's mountains are meant to have tops
  return [...near.values()].filter(({ p, z }) => inPlay(p) && Math.min(ex.x - Math.abs(p[0]), ex.y - Math.abs(p[1])) >= 44 && p[2] > 1 && z.size >= 4
    && [...z.values()].every((q) => { const run = Math.hypot(q[0] - p[0], q[1] - p[1]); return run > 0.5 && (p[2] - q[2]) / run > t; })).map(({ p }) => p);
}

if (process.argv[1] && /peak-check\.mjs$/.test(process.argv[1])) {
  const d = loadDesignFile(process.argv[2]), found = peaks(d);
  const N = layout(d).N;
  console.log(found.length ? `POINTED TIPS: ${found.length}` : 'POINTED TIPS: none');
  for (const p of found.slice(0, 40)) console.log('  ', p.join(','), (N.rocks ?? []).some((k) => Math.hypot(-Math.abs(p[0]) - k.c[0], p[1] - k.c[1]) < k.r + 2) ? 'rock feature' : 'other');
  process.exit(found.length ? 1 : 0);
}
