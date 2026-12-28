import test from 'node:test';
import assert from 'node:assert/strict';
import { vary, page, WANTED } from './batch-lab.mjs';
import { check } from './landmarks.mjs';

test('every random variation is one the map rules accept', () => {
  for (const kind of WANTED) for (let n = 1; n < 30; n++) check(vary(kind, n));
});
test('the sign-off page shows what failed', () => {
  assert.match(page([{ n: 1, preset: vary('waterfall', 1), faults: ['HOLES FAIL'] }]), /FAILED: HOLES FAIL/);
});
