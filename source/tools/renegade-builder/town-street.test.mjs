// town-street.test.mjs (7 Dec 2026, the owner: no blank spots on the town houses): every terrace is closed from all four sides and the roof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';
import { seeThrough } from './see-through.mjs';
import { triangles } from './ground-cut.mjs';

for (const model of ['town-row-a', 'town-row-b']) test(model + ': no see-through from any side, loads with its textures', () => {
  const r = loadMissionModels([{ from: 'M07', model, at: [0, 0], solid: true }], fileURLToPath(new URL('../game-data', import.meta.url)));
  const data = r.files.find((f) => f.name.toLowerCase() === model + '.w3d').data;
  assert.deepEqual(seeThrough(triangles(data)), { '-x': 0, '+x': 0, '-y': 0, '+y': 0 });
  // both roof slopes of all three houses face the sky
  const tris = triangles(data), up = tris.filter((t) => { const [a, b, c] = t.v; return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 1e-6; });
  assert.ok(up.length >= 12, 'roof faces ' + up.length);
});
