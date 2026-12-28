// walk-in.test.mjs (7 Dec 2026): a floor a step up is walkable, a 1 m ledge is not, and a pit you can drop into is a trap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { walkIn } from './walk-in.mjs';

const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
const floor = (x0, x1, z) => quad([x0, 0, z], [x1, 0, z], [x1, 4, z], [x0, 4, z]);

test('floor 0.3 m up under a roof is walked onto', () => {
  const r = walkIn([...floor(0, 4, 0.3), ...floor(0, 4, 3)], 0);
  assert.ok(r.insideM2 >= 12, JSON.stringify(r));
  assert.equal(r.trapM2, 0);
});

test('floor 1 m up with no ramp cannot be reached', () => {
  const r = walkIn([...floor(0, 4, 1), ...floor(0, 4, 4)], 0);
  assert.equal(r.insideM2, 0, JSON.stringify(r));
});

test('a roofed pit 1 m deep with no way up is a trap', () => {
  const walls = [...quad([0, 0, -1], [4, 0, -1], [4, 0, 0], [0, 0, 0]), ...quad([0, 4, -1], [4, 4, -1], [4, 4, 0], [0, 4, 0])];
  const r = walkIn([...floor(0, 4, -1), ...walls, ...floor(0, 4, 3)], 0);
  assert.ok(r.trapM2 > 4, JSON.stringify(r));
});

test('a thing with nothing solid has no inside and no traps', () => {
  const w = walkIn([], 0);
  assert.deepEqual([w.insideM2, w.trapM2], [0, 0]);
});
