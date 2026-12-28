// proving-ground.test.mjs: each flag is counted against the section it stands in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spotOf, bySection, strip } from './proving-ground.mjs';

test('spots are read from both check formats', () => {
  assert.deepEqual(spotOf('  {"kind":"sunk","what":"x","at":[-49,65.5]}'), [-49, 65.5]);
  assert.deepEqual(spotOf('  SUNK CHT_FIRE at -52.3, 123.7, 2.5 (float -0.5)'), [-52.3, 123.7]);
  assert.equal(spotOf('FLAGGED: 2'), null);
});

test('flags go to their own section', () => {
  const [a, b] = bySection([{ id: 'a', c: [0, 0], r: 10 }, { id: 'b', c: [100, 0], r: 10 }], [{ spot: [3, 3] }, { spot: [101, 0] }, { spot: [50, 50] }]);
  assert.equal(a.flags.length, 1);
  assert.equal(b.flags.length, 1);
});

test('stripping keeps the map and drops the loose scenery', () => {
  const d = strip({ name: 'x', props: [1], models: [1], extra_models: [1], terrain: { cell: 4, scatter: [1] } });
  assert.deepEqual([d.props, d.models, d.extra_models, d.terrain.scatter, d.terrain.cell], [[], [], [], [], 4]);
});
