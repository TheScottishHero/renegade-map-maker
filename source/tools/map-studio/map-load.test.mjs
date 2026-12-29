// the count of what a map holds, and what happens when it is too full
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadOf, countIn, LIMIT } from '../renegade-builder/draw-work.mjs';
import { lighterDesign } from './repair.mjs';
test('the count of a map in words', () => {
  assert.deepEqual([0.3, 0.7, 0.95, 1.02].map((k) => loadOf({ objects: 9, meshes: 5, triangles: 7, layers: LIMIT.layers * k, water: 0 }).says), ['light', 'well filled', 'nearly full', 'too full']);
  assert.equal(loadOf({ meshes: LIMIT.meshes, layers: 1, water: 1 }).percent, 100, 'the fullest of the three counts');
  assert.equal(countIn('DRAW WORK FAIL too heavy: layers 489660 of at most 480000 C&C_Streetcity.mix {"objects":4146,"meshes":4579,"triangles":466167,"layers":489660,"water":2732,"unknown":108}').percent, 102);
  assert.equal(countIn('no count here'), null);
});
test('a map that is too full loses tufts and every second plant with its twin, and nothing else', () => {
  const both = (model, x, y) => [{ model, at: [x, y] }, { model, at: [-x, y] }], d = { terrain: {}, models: [...both('dsp_dead_bush', -40, 5), ...both('dsp_dead_bush', -50, 25), ...both('dsp_sandbags', -20, 0), ...both('dsp_rock4', -30, 9)] };
  const { design, done } = lighterDesign(d); assert.equal(design.terrain.tufts, false); assert.equal(done.length, 2);
  assert.equal(design.models.filter((m) => /bush/.test(m.model)).length, 2); assert.equal(design.models.filter((m) => !/bush/.test(m.model)).length, 4);
  for (const m of design.models) assert.ok(design.models.some((t) => t.model === m.model && t.at[0] === -m.at[0] && t.at[1] === m.at[1]), 'both sides stay the same');
  assert.equal(d.models.length, 8, 'the design that came in is untouched');
});
