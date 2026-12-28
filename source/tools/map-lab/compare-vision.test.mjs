import test from 'node:test';
import assert from 'node:assert/strict';
import { truth, sampleNames, comparisonReport } from './compare-vision.mjs';

test('named sample labels only plainly identified categories and caps each at five', () => {
  assert.equal(truth('vdx_nod_buggy'), 'wreck or vehicle');
  assert.equal(truth('dsp_fusebox'), null);
  const names = Array.from({ length: 7 }, (_, i) => `model-dsp_rock${i}.json`);
  assert.equal(sampleNames(names).length, 5);
});

test('comparison report preserves historical table and marks sample supersession', () => {
  const report = comparisonReport([{ model: 'gemma4:12b', right: 2, of: 3, failed: 0, seconds: 1, wrong: [] }], 3,
    '# old\n\n## Historical comparison (superseded sample)\nOld score: 7/10.\n');
  assert.match(report, /2 of 3/);
  assert.match(report, /Old score: 7\/10/);
  assert.match(report, /Per-item journals remain unchanged/);
});
