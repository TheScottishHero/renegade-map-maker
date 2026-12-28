// rim-gap.mjs (7 Dec 2026): does any SIDE of an object hang in the air? The lowest-point test passes a rock that touches with one tip.
// Takes the part of the real mesh that meets the ground (its base ring) and compares every point of it with the ground below that point.
// Pines use the trunk mesh only (branches are meant to be in the air).
// Usage: node rim-gap.mjs <built mix> [--tol 0.25] [--json out.json]     Exit: 0 none, 1 gaps listed.
import fs from 'node:fs';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';
import { loadGround } from './ground-height.mjs';
import { assetBuffer, BUILDING_PART } from './object-ground-check.mjs';
import { underEntry, allUnder, missionPiece } from './under-props.mjs';

export const modelVertices = (buf, wantMesh = () => true) => drawnMeshes(buf).filter((m) => wantMesh(m.name)).flatMap((m) => m.verts);

// The part of the model that meets the ground, chosen in MODEL space. Flat-based models (most): the ring of vertices at the bottom.
// Models that taper to a point (the bottom ring covers under half the width): the lowest vertex in each of 12 directions, lower half only.
export function underside(local, { ringOnly = false } = {}) {
  const zs = local.map((v) => v[2]), lo = Math.min(...zs), h = Math.max(...zs) - lo;
  const span = (V) => Math.max(...[0, 1].map((a) => Math.max(...V.map((v) => v[a])) - Math.min(...V.map((v) => v[a]))));
  const ring = local.filter((v) => v[2] <= lo + 0.1);
  const low = local.filter((v) => v[2] <= lo + h * 0.5);
  if (ringOnly || span(ring) >= span(low) * 0.5) return ring;   // ringOnly: pine trunks curve higher up, only the foot matters
  const cx = low.reduce((t, v) => t + v[0], 0) / low.length, cy = low.reduce((t, v) => t + v[1], 0) / low.length;
  const best = new Map();
  for (const v of low) { const k = Math.floor((Math.atan2(v[1] - cy, v[0] - cx) + Math.PI) / (2 * Math.PI) * 12) % 12; if (!best.has(k) || v[2] < best.get(k)[2]) best.set(k, v); }
  return [...best.values()];
}

// points in world space; ground(x, y) -> height or null. The largest air gap under any of them (negative = all bedded).
export function rimGap(points, ground) {
  let worst = -1e9;
  for (const p of points) { const g = ground(p[0], p[1]); if (Number.isFinite(g)) worst = Math.max(worst, p[2] - g); }
  return +worst.toFixed(2);
}

export const place = (v, at, rot) => [0, 1, 2].map((r) => rot[r * 3] * v[0] + rot[r * 3 + 1] * v[1] + rot[r * 3 + 2] * v[2] + at[r]);

// designModels: an object the design stands on its own floor (a bridge deck, a cave floor) is judged against that floor
export function checkRims(mix, { tol = 0.25, designModels = [], pieces = {} } = {}) {
  const m = readMix(mix);
  const ground0 = loadGround(Buffer.from(m.entries.find((e) => /^c&c_.*\.w3d$/i.test(e.name)).data), { meshFilter: (n) => !/WATER/i.test(n) });
  const ground = (x, y) => ground0.height(x, y, 'top');
  const objs = listStaticObjects(Buffer.from(m.entries.find((e) => /\.lsd$/i.test(e.name)).data));
  const cache = new Map(), flags = [];
  let checked = 0;
  for (const o of objs) {
    if (BUILDING_PART.test(o.model) || missionPiece(pieces, o.model)) continue;
    const key = o.model.toUpperCase();
    if (!cache.has(key)) {
      const b = assetBuffer(o.model, m);
      const V = b ? modelVertices(b, /^PINE/.test(key) ? (n) => /TRUNK/i.test(n) : undefined) : [];
      // only rocks are judged by their sides; made objects (flags, tanks, signs, AC units) stand on their lowest ring and may overhang
      cache.set(key, V.length ? underside(V, { ringOnly: !/ROCK/.test(key) }) : []);
    }
    if (!cache.get(key).length) continue;
    checked++;
    const own = underEntry(designModels, o.model, o.at);
    const gap = rimGap(cache.get(key).map((v) => place(v, o.at, o.rot)), own ? () => own.under : ground);
    if (gap > tol) flags.push({ model: key, at: o.at, gap });
  }
  return { checked, flags };
}

if (process.argv[1] && /rim-gap\.mjs$/.test(process.argv[1])) {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf(k); return i < 0 ? null : a[i + 1]; };
  const named = a[1] && !a[1].startsWith('--') ? a[1] : null;
  const pieces = named ? (JSON.parse(fs.readFileSync(new URL('designs/' + named + '.design.json', import.meta.url), 'utf8').replace(/^﻿/, ''))) : {}, designModels = allUnder(pieces);
  const r = checkRims(a[0], { tol: Number(opt('--tol') ?? 0.25), designModels, pieces });
  console.log(`UNDERSIDE CHECK: ${r.checked} objects, ${r.flags.length} hanging`);
  const by = {};
  for (const f of r.flags) (by[f.model] ??= []).push(f);
  for (const [k, v] of Object.entries(by)) console.log(`  ${k}: ${v.length}, worst ${Math.max(...v.map((x) => x.gap))} m, e.g. ${v.slice(0, 3).map((x) => `(${x.at[0]},${x.at[1]}) ${x.gap}`).join(' ')}`);
  if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(r.flags, null, 1));
  process.exit(r.flags.length ? 1 : 0);
}
