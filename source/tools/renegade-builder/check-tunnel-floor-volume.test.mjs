import assert from 'node:assert/strict';
import { test } from 'node:test';
import { floorOverlap } from './check-tunnel-floor-volume.mjs';

const ramp = [[0, 0, 0], [4, 0, 1], [0, 4, 0]];
const thinPatch = [[0.2, 0.2, 0.2], [0.25, 0.2, 0.2], [0.2, 0.25, 0.2]];

test('ground below the ramp is outside the clearance volume', () => {
  assert.equal(floorOverlap([[0, 0, -1], [4, 0, -1], [0, 4, -1]], ramp, 3), null);
});

test('terrain over the ceiling is outside the clearance volume', () => {
  assert.equal(floorOverlap([[0, 0, 5], [4, 0, 6], [0, 4, 5]], ramp, 3), null);
});

test('contact at the floor tolerance and touches at an edge do not count', () => {
  assert.equal(floorOverlap([[0, 0, 0.025], [4, 0, 1.025], [0, 4, 0.025]], ramp, 3), null);
  assert.equal(floorOverlap([[4, 0, 1.1], [5, 0, 1.1], [4, 1, 1.1]], ramp, 3), null);
});

test('a patch smaller than the old sample grid is detected in either winding', () => {
  const forward = floorOverlap(thinPatch, ramp, 3);
  const reverse = floorOverlap(thinPatch, ramp.slice().reverse(), 3);
  assert.ok(forward.area > 0.001);
  assert.ok(Math.abs(forward.area - reverse.area) < 1e-9);
  assert.ok(reverse.aboveFloor > 0.14);
});

test('degenerate exported floors fail clearly', () => {
  assert.throws(() => floorOverlap(thinPatch, [[0, 0, 0], [1, 1, 1], [2, 2, 3]], 3), /Degenerate/);
});
