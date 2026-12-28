// 28 Dec 2026: a bush in one piece looks the same as the bush in ten.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { oneMesh } from './one-mesh.mjs'; import { meshesOf } from './draw-work.mjs'; import { drawnMeshes } from './drawn-meshes.mjs';
const file = (m) => fs.readFileSync(new URL('../game-data/Archive/always/' + m + '.w3d', import.meta.url));
test('a bush is one piece with every corner where it was', () => {
  for (const m of ['dsp_large_bush', 'dsp_small_bush']) {
    const old = file(m), now = oneMesh(old), sum = (b) => meshesOf(b).reduce((s, q) => s + q.tris, 0); assert.ok(now, m); assert.equal(meshesOf(now).length, 1); assert.equal(sum(now), sum(old));
    const box = (b) => { const M = drawnMeshes(b); return [...[0, 1, 2].map((k) => Math.min(...M.map((q) => q.min[k]))), ...[0, 1, 2].map((k) => Math.max(...M.map((q) => q.max[k])))]; };
    box(now).forEach((v, k) => assert.ok(Math.abs(v - box(old)[k]) < 0.002, m + ' ' + k + ' ' + v + ' ' + box(old)[k]));
  }
});
test('a model with different pictures or one piece stays as it was', () => { assert.equal(oneMesh(file('dsp_mtibtriple')), null); assert.equal(oneMesh(file('dsp_rock1')), null); });
