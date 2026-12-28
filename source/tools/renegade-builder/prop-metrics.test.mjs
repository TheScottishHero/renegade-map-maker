import test from 'node:test';
import assert from 'node:assert/strict';
import { baseDistanceWarning } from './prop-metrics.mjs';

test('measured prop base-distance outlier warns without failing', () => {
  const norm = { maps: 3, toBaseM: { high: 100 } };
  assert.match(baseDistanceWarning({ model: 'Tree', at: [101, 0] }, norm), /exceeds measured base-distance high 100 m/);
  assert.equal(baseDistanceWarning({ model: 'Tree', at: [100, 0] }, norm), null);
  assert.equal(baseDistanceWarning({ model: 'Tree', at: [200, 0] }, { maps: 2, toBaseM: { high: 100 } }), null);
  assert.equal(baseDistanceWarning({ model: 'Tree', at: [200, 0] }, { maps: 4, toBaseM: { high: null } }), null);
});
