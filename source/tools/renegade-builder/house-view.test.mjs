// house-view.test.mjs (7 Dec 2026): a mesh can use a different texture on each face; drawing it all with the first one showed the wrong walls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';
import { meshes } from './house-view.mjs';

test('the tower walls keep one texture id per face', () => {
  const r = loadMissionModels([{ from: 'M06', model: 'gdi-tower', at: [0, 0], solid: true }], fileURLToPath(new URL('../game-data', import.meta.url)));
  const m = meshes(r.files.find((f) => f.name.toLowerCase() === 'gdi-tower.w3d').data).find((q) => q.name === 'GD_TOWER_EXT');
  assert.equal(m.texIds.length, m.t.length);
  assert.ok(new Set(m.texIds).size >= 3);
});
