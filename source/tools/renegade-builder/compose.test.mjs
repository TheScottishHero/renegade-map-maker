// compose.test.mjs: AI plans are held to real parts and nothing ends up standing inside anything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import { separate, footprint, readPlan, score } from './compose.mjs';

test('overlapping parts are pushed apart with room to walk', () => {
  const out = separate([{ at: [0, 0], yaw: 0, size: [10, 6, 4] }, { at: [1, 0], yaw: 1, size: [10, 6, 4] }, { at: [0, 1], yaw: 0, size: [4, 4, 4] }]);
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const A = footprint(out[i].size, out[i].yaw), B = footprint(out[j].size, out[j].yaw);
    assert.ok([0, 1].some((k) => Math.abs(out[i].at[k] - out[j].at[k]) >= (A[k] + B[k]) / 2 + 1.9));
  }
});

test('a plan keeps only known parts and sane numbers', () => {
  const parts = readPlan('{"parts":[{"id":"a","x":999,"y":0,"yaw":5},{"id":"b","x":0,"y":0},{"id":"nope","x":0,"y":0}]}', { a: { size: [1, 1, 1] }, b: { size: [2, 2, 2] } });
  assert.deepEqual(parts.map((p) => [p.id, p.at[0], p.yaw]), [['a', 40, 1], ['b', 0, 0]]);
  assert.throws(() => readPlan('{"parts":[]}', {}));
});

test('score is read from the viewer reply', () => assert.equal(score('Looks like a farm. SCORE 7/10'), 7));
