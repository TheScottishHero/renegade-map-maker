// look.mjs (25 Dec 2026): pictures of a FINISHED map with everything in it: ground, buildings, rooms, props, each where the level
// file puts it. Lighting and sky are not the game's; use it to judge shape, detail and texture joins.
//   node look.mjs <design> <built mix> <out.png> eyex,eyey,eyez lookx,looky,lookz [--no-roof]
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readMix } from './mix-lib.mjs'; import { OVER } from '../renegade-tools/ground-layers.mjs';   // the loose fades are in the design's ground already; drawn once more they were hard rock
import { listStaticObjects } from './list-static-objects.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';
import { assetBuffer } from './object-ground-check.mjs';
import { meshes, renderSheet } from './house-view.mjs';
import { networkMeshes } from './network-map.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { HELPER } from './sound-check.mjs';
import { particlesOf, readEffect } from './effects.mjs';
import { outdoorPieces, hueOf, isGlass } from './tint-names.mjs';

// ground = the meshes of the ground of a map that has no design here (a .mix somebody dropped in)
export function sceneOf(design, mixFile, ground = null) {
  const d = ground ? {} : loadDesignFile(design), mix = readMix(mixFile), get = (re) => Buffer.from(mix.entries.find((e) => re.test(e.name)).data);
  const all = ground ? ground.map((m) => ({ ...m })) : networkMeshes(d).map((m) => ({ name: m.name, v: m.verts, t: m.tris, names: [], layers: m.passes, light: m.light, ground: true }));
  if (!ground) for (const m of meshes(get(/^c&c_.*\.w3d$/i))) if (!/^PW_(?!TUFT)/i.test(m.name) && !OVER.test(m.name) && !/#|VIS/i.test(m.name)) all.push(/^PW_TUFT/.test(m.name) && m.dcg ? { ...m, layers: [{ texture: m.names[0], uvs: m.uv }], light: m.v.map((_, i) => [m.dcg[i], m.dcg[i], m.dcg[i]]) } : m);   // grass stands in the light of its own ground
  const cache = new Map(), outside = outdoorPieces(d);
  const particles = [], once = new Set();   // a model of several meshes has a record for each: draw it once
  for (const o of listStaticObjects(get(/\.lsd$/i))) {
    if (/^e_/i.test(o.model) && readEffect(o.model)) { particles.push(...particlesOf(o.model, o.at)); continue; }
    const spot = o.model + '@' + o.at + '@' + o.rot; if (HELPER.test(o.model) || once.has(spot)) continue; once.add(spot); const shown = o.drawn ?? o.model;
    if (!cache.has(shown)) { const b = assetBuffer(shown, mix), pos = b && new Map(drawnMeshes(b).map((m) => [m.name, m.verts])); cache.set(shown, b ? meshes(b).filter((m) => pos.has(m.name)).map((m) => ({ ...m, v: pos.get(m.name) })) : []); }
    const dim = o.drawn ? d.hour_light ?? 1 : outside.get(o.model.toLowerCase()) ?? 1;
    for (const m of cache.get(shown)) all.push({ ...m, ...(dim < 1 && !(outside.has(o.model.toLowerCase()) && isGlass((m.layers ?? []).map((q) => q.texture).concat(m.names ?? []))) && { layers: m.layers ?? [], light: m.v.map(() => hueOf(d).map((c) => c * dim)) }), at: o.at, v: m.v.map((v) => [0, 1, 2].map((r) => o.rot[r * 3] * v[0] + o.rot[r * 3 + 1] * v[1] + o.rot[r * 3 + 2] * v[2] + o.at[r])) });
  }
  const own = (name) => { const e = mix.entries.find((x) => x.name.toLowerCase() === name.toLowerCase()); return e ? Buffer.from(e.data) : null; };
  return { d, all, own, particles };
}
// 29 Dec, the owner: "lines everywhere this can't happen". A camera had been put inside a hill: from in there one sees the edges of the hill's skin as bright lines across the picture.
// What lies straight above and below the eye tells it: no ground that faces up underneath, and ground overhead. Such a camera climbs out through the ground, and stands 4 m over it
export function outside(all, eye) {
  const [x, y, z] = eye, L = []; for (const m of all) if (m.ground || /^PW_/.test(m.name)) for (const t of m.t) { const [a, b, c] = t.map((i) => m.v[i]); if (!a || !b || !c) continue; const d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(d) < 1e-9) continue; const i = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d, j = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d; if (i >= 0 && j >= 0 && i + j <= 1) L.push({ z: a[2] + i * (b[2] - a[2]) + j * (c[2] - a[2]), up: d > 0 }); }
  L.sort((p, q) => q.z - p.z); const over = L.filter((l) => l.z >= z), under = L.find((l) => l.z < z); return !over.some((l) => l.up) || under?.up ? eye : [x, y, over.filter((l) => l.up).at(-1).z + 4];
}
export function shot({ all, own, particles = [], d }, out, eye, look, { roof = true, reach = 170, size = [1100, 700], sky = d?.look?.time ?? 'day', info } = {}) {
  eye = outside(all, eye); const near = all.filter((m) => m.v.length && m.v.some((p) => Math.hypot(p[0] - look[0], p[1] - look[1]) < reach) && (roof || !/^PW_(CC|FC)/.test(m.name)))
    .map((m) => (roof || !m.ground ? m : { ...m, t: m.t.filter((t) => t.every((i) => m.v[i][2] < 5.5)) }));
  return renderSheet([{ meshes: near, eye, look, sky, info, particles: particles.filter((q) => Math.hypot(q.p[0] - look[0], q.p[1] - look[1]) < reach) }], own, out, ...size, [0], 1, 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [design, mix, out, eye, look, flag] = process.argv.slice(2);
  shot(sceneOf(design, mix), out, eye.split(',').map(Number), look.split(',').map(Number), { roof: flag !== '--no-roof' });
}
