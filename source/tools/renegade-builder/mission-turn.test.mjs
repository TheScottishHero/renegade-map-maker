import test from 'node:test';
import assert from 'node:assert/strict';
import { missionObjects } from './mission-models.mjs';

const piece = (yaw) => ({ key: 't', anchor: [0, 0, 0], at: [10, 20], yaw, z: 0, meshes: [{ container: 'a', name: 'b', min: [-4, -1, 0], max: [4, 1, 2] }] });

test('quarter turns are exact as before, any part of one turns that angle and its box holds all four corners', () => {
  assert.deepEqual(missionObjects([piece(1)], null)[0].transform, [0, -1, 0, 10, 1, 0, 0, 20, 0, 0, 1, 0]);
  const o = missionObjects([piece(0.5)], null)[0], r = Math.SQRT1_2;
  assert.ok(Math.abs(o.transform[0] - r) < 1e-9 && Math.abs(o.transform[4] - r) < 1e-9);
  assert.ok(Math.abs(o.box.max[0] - (10 + 5 * r)) < 1e-9 && Math.abs(o.box.min[1] - (20 - 5 * r)) < 1e-9);
});
