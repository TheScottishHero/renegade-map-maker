// map-verify-3d.test.mjs (7 Dec 2026): the 3D model must have the right vertex and index counts and valid glTF 2.0 structure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildModel, toGltf } from './map-verify-3d.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

test('glTF counts: terrain grid plus 8 vertices and 36 indices per object block', () => {
  const d = loadDesignFile('mb-round-snow-single-1-1');
  const objs = [{ model: 'DSP_ROCK1', at: [0, 0, 1], offset: 1 }, { model: 'DSP_PEDISTAL', at: [271.97, 31.65, 4.08], offset: 2 }];
  const m = buildModel(d, objs, [{ kind: 'floating', offset: 2 }], 8);
  const g = toGltf(m);
  assert.equal(g.asset.version, '2.0');
  assert.equal(m.blocks, 2);
  assert.equal(g.accessors[0].count, m.grid.cols * m.grid.rows + 2 * 8);
  assert.equal(g.accessors[2].count, (m.grid.cols - 1) * (m.grid.rows - 1) * 6 + 2 * 36);
  assert.ok(g.accessors[0].min.length === 3 && g.accessors[0].max.length === 3);
});
