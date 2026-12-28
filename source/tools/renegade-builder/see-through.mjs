// see-through.mjs (7 Dec 2026, the owner: "textures vanish side to side"): can you look THROUGH a building's near wall from outside?
// Rays come in level from the four sides. The game does not draw a face seen from behind (unless the mesh is two-sided), so a ray that
// passes an undrawn back face before it meets any drawn face is looking through a wall. Also reports each model's main floor height.
// Usage: node see-through.mjs     (all mission buildings in preset-library/building-models.json)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';
import { triangles } from './ground-cut.mjs';

export { triangles };
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];

export function seeThrough(tris, step = 0.5) {
  const lo = [0, 1, 2].map((a) => Math.min(...tris.flatMap((t) => t.v.map((p) => p[a])))), hi = [0, 1, 2].map((a) => Math.max(...tris.flatMap((t) => t.v.map((p) => p[a]))));
  const sides = {};
  for (const [side, axis, sign] of [['-x', 0, 1], ['+x', 0, -1], ['-y', 1, 1], ['+y', 1, -1]]) {
    const other = 1 - axis; let rays = 0, through = 0;
    for (let u = lo[other] + 0.25; u < hi[other]; u += step) for (let z = lo[2] + 1; z < hi[2]; z += step) {
      const o = [0, 0, z]; o[other] = u; o[axis] = sign > 0 ? lo[axis] - 5 : hi[axis] + 5;
      const d = [0, 0, 0]; d[axis] = sign;
      let drawn = Infinity, hidden = Infinity;
      for (const t of tris) {
        const [a, b, c] = t.v, e1 = sub(b, a), e2 = sub(c, a), P = cross(d, e2), det = dot(e1, P);
        if (Math.abs(det) < 1e-9) continue;
        const T = sub(o, a), x = dot(T, P) / det; if (x < 0 || x > 1) continue;
        const Q = cross(T, e1), y = dot(d, Q) / det; if (y < 0 || x + y > 1) continue;
        const dist = dot(e2, Q) / det; if (dist <= 0) continue;
        if (t.two || det > 0) drawn = Math.min(drawn, dist); else hidden = Math.min(hidden, dist);
      }
      if (drawn === Infinity && hidden === Infinity) continue;
      rays++; if (hidden < drawn - 0.3) through++;
    }
    sides[side] = rays ? Math.round(100 * through / rays) : 0;
  }
  return sides;
}

// height of the largest area of upward faces in the bottom 2 m, above the model's lowest point
export function floorAbove(tris) {
  const lo = Math.min(...tris.flatMap((t) => t.v.map((p) => p[2]))), area = new Map();
  for (const { v: [a, b, c] } of tris) {
    const n = cross(sub(b, a), sub(c, a)), len = Math.hypot(...n), z = (a[2] + b[2] + c[2]) / 3;
    if (!len || n[2] / len < 0.95 || z - lo > 2) continue;
    const k = Math.round((z - lo) * 10) / 10; area.set(k, (area.get(k) ?? 0) + len / 2);
  }
  return [...area].sort((x, y) => y[1] - x[1])[0]?.[0] ?? 0;
}

if (process.argv[1] && /see-through\.mjs$/.test(process.argv[1])) {
  const gameData = fileURLToPath(new URL('../game-data', import.meta.url));
  for (const m of JSON.parse(fs.readFileSync(new URL('preset-library/building-models.json', import.meta.url), 'utf8').replace(/^﻿/, ''))) {
    const r = loadMissionModels([{ from: m.from, model: m.model, at: [0, 0] }], gameData);
    const t = triangles(r.files.find((f) => f.name.toLowerCase() === m.model + '.w3d').data);
    console.log(m.model.padEnd(14), 'see-through % by side', JSON.stringify(seeThrough(t)), 'floor above lowest point', floorAbove(t.filter(() => true)), 'm');
  }
}
