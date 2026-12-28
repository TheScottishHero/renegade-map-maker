import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { databasePath, descriptor, textureName } from './blend-pairs.mjs';
import { loadDesign } from './check-models.mjs';
import { floorD, terrainMeshes, usesSoftTransitions } from './terrain-field.mjs';

const rateLimit = 16;
export const transitionScore = rate => Math.round(100 * Math.min(1, rateLimit / (rate || 1)));

export function scoreDesign(design, database = JSON.parse(readFileSync(databasePath, 'utf8'))) {
  const vectors = new Map();
  const missing = new Set();
  let samples = 0, hard = 0;
  let worst = { rate: 0 };
  for (const mesh of terrainMeshes(design)) {
    if (!/^(PW_T\d|PW_TUN\d+_LID)/.test(mesh.name) || !mesh.passes?.length) continue;
    const passes = mesh.passes.map(pass => {
      const name = textureName(pass.texture);
      if (!vectors.has(name)) {
        const stats = database.textures[name];
        if (stats) vectors.set(name, descriptor(stats));
        else { missing.add(name); vectors.set(name, Array(11).fill(0)); }
      }
      return vectors.get(name);
    });
    const visible = mesh.verts.map(([x, y]) => floorD(design, x, y) < 12);
    const colours = visible.map((near, vertex) => {
      if (!near) return null;
      const values = [...passes[0]];
      for (let p = 1; p < passes.length; p++) {
        const alpha = Math.max(0, Math.min(1, mesh.passes[p].alpha?.[vertex] ?? 1));
        for (let k = 0; k < values.length; k++) values[k] += alpha * (passes[p][k] - values[k]);
      }
      return values;
    });
    for (const triangle of mesh.tris) for (let i = 0; i < 3; i++) {
      const a = triangle[i], b = triangle[(i + 1) % 3];
      if (!visible[a] || !visible[b]) continue;
      const p = mesh.verts[a], q = mesh.verts[b];
      const meters = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      if (meters < 0.25) continue;
      const rate = Math.hypot(...colours[a].map((value, index) => value - colours[b][index])) / meters;
      samples++;
      if (rate > rateLimit) hard++;
      if (rate > worst.rate) worst = { rate, mesh: mesh.name, at: p.map((value, index) => (value + q[index]) / 2) };
    }
  }
  const terrain = design.terrain;
  const cell = terrain.cell || 4;
  const radius = terrain.blend_blur === false ? 0 : terrain.blend_blur_m === undefined
    ? (terrain.blend_blur_r ?? (usesSoftTransitions(terrain) ? Math.ceil(8 / cell) : 2)) * cell
    : Math.ceil(terrain.blend_blur_m / cell) * cell;
  return { score: samples && !missing.size ? transitionScore(worst.rate) : 0, pass: samples > 0 && !missing.size && hard === 0,
    samples, hard, worst, missing: [...missing], kernelRadiusMeters: radius };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(scoreDesign(loadDesign(process.argv[2]))));
}
