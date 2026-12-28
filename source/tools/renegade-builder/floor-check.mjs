// floor-check.mjs (8 Dec 2026, the owner: "ensure the textures it's on match. Don't build it if the floor doesn't look right,
// but you can get away with it if the floor is hidden or outside"). A piece that stands level with the ground replaces
// the ground with its own floor. This lists that floor: which picture it uses, how much of it there is, and how much of
// it is open to the sky (so it is seen against the map's ground).
//   node floor-check.mjs            every piece build mode can use
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';
import { meshes } from './house-view.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

// pictures that look right as a floor; anything else on a walked surface keeps the piece out
export const GOOD_FLOOR = /^(gd_flor|gd_metl|gd_top|l01-cement|l05_wood|l01-woodplanks|l01-rugweav|l01-carpet|l01-bedspread|l01-balus|l01-flar|hpad_|qht_|ref_cemnt)/;

const measure = ([a, b, c]) => {
  const u = [0, 1, 2].map((k) => b[k] - a[k]), w = [0, 1, 2].map((k) => c[k] - a[k]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], len = Math.hypot(...n);
  return { up: len > 1e-9 ? n[2] / len : 0, area: len / 2 };
};

// the surfaces walked on at ground level, by picture. A face that lies under the ground is hidden and not counted.
export function floorOf(list, anchorZ, sink = 0) {
  const by = new Map();
  for (const m of list) m.t.forEach((t, i) => {
    const v = t.map((k) => m.v[k]);
    if (!v.every(Boolean) || (m.attr ?? 0) & 0x1000) return;
    const z = v.map((p) => p[2] - anchorZ - sink), lo = Math.min(...z), hi = Math.max(...z), { up, area } = measure(v);
    if (up < 0.85 || lo < -0.45 || hi > 0.35 || hi < -0.05 || (lo < -0.1 && hi < 0.02)) return;
    const tex = (m.names[m.texIds?.[i] ?? m.texIds?.[0] ?? 0] ?? '(paint)').replace(/\.(tga|dds)$/, '');
    by.set(tex, (by.get(tex) ?? 0) + area);
  });
  return [...by].map(([tex, area]) => ({ tex, area: +area.toFixed(1) })).sort((x, y) => y.area - x.area);
}

// a few square metres of an odd picture (a doorstep) does not show; more does
export const wrongFloor = (rows) => rows.filter((r) => r.area > 3 && !GOOD_FLOOR.test(r.tex));

export function floorOfPart(part) {
  const lib = loadMissionModels([{ from: part.from, model: part.model, at: [0, 0], solid: true }], here('../game-data'));
  const p = lib.placements[0], data = lib.files.find((f) => f.name.toLowerCase() === p.stem + '.w3d').data;
  return floorOf(meshes(data), p.anchor[2], p.sink);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // read the saved places here: build-mode.mjs itself uses this file
  const seen = new Map(), dir = here('preset-library/');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const p = JSON.parse(fs.readFileSync(dir + f, 'utf8').replace(/^﻿/, ''));
    for (const h of Array.isArray(p.parts) ? p.parts : []) if (!h.below && !seen.has(h.model)) seen.set(h.model, h);
  }
  for (const [name, part] of seen) {
    try {
      const rows = floorOfPart(part);
      if (rows.length) console.log(name.padEnd(18) + rows.map((r) => r.tex + ' ' + r.area).join(', ') + (wrongFloor(rows).length ? '   <- NOT USED, floor looks wrong' : ''));
    } catch (e) { console.log(name.padEnd(18) + 'FAILED ' + e.message); }
  }
}
