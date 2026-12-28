import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { saved, kindOf, SHAPE_PIECES } from './shapes.mjs';
import { loadMissionModels } from './mission-models.mjs';

test('every saved idea can be built into a map: a model name the game keeps, and meshes that load', () => {
  const spec = saved().map((s) => kindOf(s.name, s.recipe).make().pieces[0]);
  for (const p of spec) { assert.ok(p.model.length <= 15, p.model); assert.ok(SHAPE_PIECES[p.model], p.model); }
  assert.equal(new Set(spec.map((p) => p.model)).size, spec.length);
  loadMissionModels(spec, fileURLToPath(new URL('../game-data', import.meta.url)));
});
