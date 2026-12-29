// look.mjs (25 Dec 2026): pictures of a FINISHED map with everything in it: ground, buildings, rooms, props, each where the level
// file puts it. Lighting and sky are not the game's; use it to judge shape, detail and texture joins.
//   node look.mjs <design> <built mix> <out.png> eyex,eyey,eyez lookx,looky,lookz [--no-roof]
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readMix } from './mix-lib.mjs';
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
  if (!ground) for (const m of meshes(get(/^c&c_.*\.w3d$/i))) if (!/^PW_/i.test(m.name) && !/#|VIS/i.test(m.name)) all.push(m);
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
export function shot({ all, own, particles = [] }, out, eye, look, { roof = true, reach = 170, size = [1100, 700] } = {}) {
  const near = all.filter((m) => m.v.length && m.v.some((p) => Math.hypot(p[0] - look[0], p[1] - look[1]) < reach) && (roof || !/^PW_(CC|FC)/.test(m.name)))
    .map((m) => (roof || !m.ground ? m : { ...m, t: m.t.filter((t) => t.every((i) => m.v[i][2] < 5.5)) }));
  return renderSheet([{ meshes: near, eye, look, particles: particles.filter((q) => Math.hypot(q.p[0] - look[0], q.p[1] - look[1]) < reach) }], own, out, ...size, [0], 1, 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [design, mix, out, eye, look, flag] = process.argv.slice(2);
  shot(sceneOf(design, mix), out, eye.split(',').map(Number), look.split(',').map(Number), { roof: flag !== '--no-roof' });
}
